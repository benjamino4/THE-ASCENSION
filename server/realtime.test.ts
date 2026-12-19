import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { WebSocket } from 'ws';
import { adminCreateCard, adminDeleteCard, adminEditCard } from './adminService.ts';
import { issueSessionToken } from './auth.ts';
import { ServerStore, createInitialPlayerInDb, hydrateDbDefaults } from './store.ts';
import { attachWsServer } from './wsServer.ts';

const ADMIN_ACTOR = { adminId: 'test-admin', ip: '127.0.0.1', source: 'api' as const };

test('New-player starter cards: strictly from active live registry, respects deleted cards, isStarter, maxSupply, and idempotency', async () => {
  const store = new ServerStore(null);

  await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    // Start from a clean empty registry inside an initialized DB
    db.global_cards = {};
    db.global_cards_initialized = true;

    const c1 = adminCreateCard(db, ADMIN_ACTOR, {
      id: 'st-alpha',
      name: 'Alpha Striker',
      classType: 'WARRIOR',
      rarity: 'COMMON',
      starTier: 0,
      atk: 4,
      def: 2,
      hp: 10,
      isStarter: true,
      maxSupply: 1,
      adminOverride: true,
    });
    assert.equal(c1.ok, true);

    const c2 = adminCreateCard(db, ADMIN_ACTOR, {
      id: 'st-beta',
      name: 'Beta Sentinel',
      classType: 'SENTINEL',
      rarity: 'COMMON',
      starTier: 0,
      atk: 2,
      def: 4,
      hp: 12,
      isStarter: true,
      maxSupply: 10,
      adminOverride: true,
    });
    assert.equal(c2.ok, true);

    const c3 = adminCreateCard(db, ADMIN_ACTOR, {
      id: 'st-gamma',
      name: 'Gamma Mage',
      classType: 'MAGE',
      rarity: 'COMMON',
      starTier: 0,
      atk: 3,
      def: 3,
      hp: 11,
      isStarter: true,
      adminOverride: true,
    });
    assert.equal(c3.ok, true);

    // Non-starter high-rarity card should NOT be granted when starters exist
    const leg = adminCreateCard(db, ADMIN_ACTOR, {
      id: 'non-st-leg',
      name: 'Dragon Emperor',
      classType: 'WARRIOR',
      rarity: 'LEGENDARY',
      starTier: 5,
      atk: 9,
      def: 8,
      hp: 18,
      isStarter: false,
      adminOverride: true,
    });
    assert.equal(leg.ok, true);

    // Admin deletes st-gamma BEFORE first new player registers
    const del = adminDeleteCard(db, ADMIN_ACTOR, 'st-gamma', { force: true, mode: 'remove' });
    assert.equal(del.ok, true);
    assert.equal(db.global_cards['st-gamma'], undefined);

    // Player 1 registers: should receive ONLY st-alpha and st-beta (NOT deleted st-gamma, NOT non-st-leg)
    const p1 = createInitialPlayerInDb(db, {
      telegramId: '100001',
      username: '@StarterOne',
      ip: '127.0.0.1',
      deviceFingerprint: 'fp-1',
      accountAgeDaysEstimate: 100,
    });
    const p1Sources = (db.cards_inventory[p1.player_id] ?? []).map((c) => c.source_card_id).sort();
    assert.deepEqual(p1Sources, ['st-alpha', 'st-beta']);
    assert.equal(db.global_cards['st-alpha']?.existingCount, 1);
    assert.equal(db.global_cards['st-beta']?.existingCount, 1);
    assert.equal(db.global_cards['st-gamma'], undefined, 'Deleted starter card must not be recreated');
    // Deck slots point to actual granted instance IDs, not hardcoded c1..c5
    assert.equal(p1.deck_slots.filter(Boolean).length, 2);

    // Idempotency: calling createInitialPlayerInDb again does NOT duplicate or increment supply
    const p1Again = createInitialPlayerInDb(db, {
      telegramId: '100001',
      username: '@StarterOne',
      ip: '127.0.0.1',
      deviceFingerprint: 'fp-1',
      accountAgeDaysEstimate: 100,
    });
    assert.equal(p1Again.player_id, p1.player_id);
    assert.equal((db.cards_inventory[p1.player_id] ?? []).length, 2);
    assert.equal(db.global_cards['st-alpha']?.existingCount, 1);
    assert.equal(db.global_cards['st-beta']?.existingCount, 1);

    // Player 2 registers: st-alpha has maxSupply 1 (exhausted!), so Player 2 gets ONLY st-beta
    const p2 = createInitialPlayerInDb(db, {
      telegramId: '100002',
      username: '@StarterTwo',
      ip: '127.0.0.1',
      deviceFingerprint: 'fp-2',
      accountAgeDaysEstimate: 100,
    });
    const p2Sources = (db.cards_inventory[p2.player_id] ?? []).map((c) => c.source_card_id);
    assert.deepEqual(p2Sources, ['st-beta']);
    assert.equal(db.global_cards['st-alpha']?.existingCount, 1, 'Supply must never exceed maxSupply');
    assert.equal(db.global_cards['st-beta']?.existingCount, 2);

    // Admin unsets starter flag on st-beta and disables it; Player 3 falls back to lowest-rarity active card with supply
    adminEditCard(db, ADMIN_ACTOR, 'st-beta', { isStarter: false, active: false });
    const p3 = createInitialPlayerInDb(db, {
      telegramId: '100003',
      username: '@StarterThree',
      ip: '127.0.0.1',
      deviceFingerprint: 'fp-3',
      accountAgeDaysEstimate: 100,
    });
    const p3Sources = (db.cards_inventory[p3.player_id] ?? []).map((c) => c.source_card_id);
    assert.deepEqual(p3Sources, ['non-st-leg']);
    assert.equal(db.global_cards['non-st-leg']?.existingCount, 1);

    // Deleting all cards must NOT re-seed defaults on subsequent hydrateDbDefaults()
    db.global_cards = {};
    hydrateDbDefaults(db);
    assert.equal(Object.keys(db.global_cards).length, 0);
  });
});

function createWsClientHelper(url: string) {
  const ws = new WebSocket(url);
  const queue: Record<string, unknown>[] = [];
  const waiters: Array<(msg: Record<string, unknown>) => void> = [];

  ws.on('message', (raw) => {
    const parsed = JSON.parse(String(raw)) as Record<string, unknown>;
    const idx = waiters.length > 0 ? 0 : -1;
    if (idx >= 0) {
      const fn = waiters.shift()!;
      fn(parsed);
    } else {
      queue.push(parsed);
    }
  });

  const openPromise = new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });

  const waitFor = async (predicate: (m: Record<string, unknown>) => boolean, timeoutMs = 4000) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const hitIdx = queue.findIndex(predicate);
      if (hitIdx >= 0) {
        return queue.splice(hitIdx, 1)[0]!;
      }
      const next = await new Promise<Record<string, unknown>>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('WS waitFor timeout')), Math.max(50, timeoutMs - (Date.now() - start)));
        waiters.push((m) => {
          clearTimeout(timer);
          resolve(m);
        });
      });
      if (predicate(next)) return next;
    }
    throw new Error('WS waitFor exceeded timeout');
  };

  return {
    ws,
    ready: openPromise,
    send: (obj: Record<string, unknown>) => ws.send(JSON.stringify(obj)),
    waitFor,
    close: () => ws.close(),
  };
}

test('Real-time WebSocket multiplayer: instant match_found, synced countdown, live opponent slots, illegal card check, identical clash resolution, ping/pong, disconnect grace & reconnect', async () => {
  const store = new ServerStore(null);
  const { pA, pB, tokA, tokB } = await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    const a = createInitialPlayerInDb(db, {
      telegramId: '200001',
      username: '@RealAlice',
      ip: '127.0.0.1',
      deviceFingerprint: 'fp-a',
      accountAgeDaysEstimate: 500,
    });
    const b = createInitialPlayerInDb(db, {
      telegramId: '200002',
      username: '@RealBob',
      ip: '127.0.0.1',
      deviceFingerprint: 'fp-b',
      accountAgeDaysEstimate: 500,
    });
    return {
      pA: a,
      pB: b,
      tokA: issueSessionToken({ playerId: a.player_id, telegramId: a.telegram_id }),
      tokB: issueSessionToken({ playerId: b.player_id, telegramId: b.telegram_id }),
    };
  });

  const httpServer = http.createServer((_req, res) => {
    res.writeHead(200);
    res.end('ok');
  });
  const wsServer = attachWsServer(httpServer, store, { path: '/ws' });
  await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const addr = httpServer.address() as { port: number };
  const baseWs = `ws://127.0.0.1:${addr.port}/ws`;

  const clientA = createWsClientHelper(`${baseWs}?token=${encodeURIComponent(tokA)}`);
  const clientB = createWsClientHelper(`${baseWs}?token=${encodeURIComponent(tokB)}`);

  try {
    await Promise.all([clientA.ready, clientB.ready]);
    await clientA.waitFor((m) => m.type === 'authenticated');
    await clientB.waitFor((m) => m.type === 'authenticated');

    // Ping / Pong RTT check
    clientA.send({ action: 'ping', type: 'ping', t0: 123.45 });
    const pong = await clientA.waitFor((m) => m.type === 'pong');
    assert.equal(pong.t0, 123.45);
    assert.equal(typeof pong.serverTs, 'number');

    // Player A joins queue -> waits
    clientA.send({ action: 'sendAction', type: 'join_queue', mode: '1v1' });
    const qA = await clientA.waitFor((m) => m.type === 'queue_joined');
    assert.equal(qA.autoBotFallbackInMs, 10000);

    // Player B joins queue -> instant match_found pushed to BOTH
    clientB.send({ action: 'sendAction', type: 'join_queue', mode: '1v1' });
    const [mA, mB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'match_found'),
      clientB.waitFor((m) => m.type === 'match_found'),
    ]);
    assert.equal(mA.battleId, mB.battleId);
    assert.equal(mA.seed, mB.seed);
    assert.equal(mA.countdownEndsAt, mB.countdownEndsAt);
    assert.equal(mA.isPvp, true);
    assert.equal(mB.isPvp, true);
    const battleId = String(mA.battleId);

    // Reject illegal card ownership
    clientA.send({
      action: 'sendAction',
      type: 'assign_slots',
      battleId,
      slots: { WARRIOR: 'fake-phantom-card-id' },
    });
    const errMsg = await clientA.waitFor((m) => m.type === 'error');
    assert.equal(errMsg.code, 'ILLEGAL_CARD');

    // Player A assigns a real owned card -> Player B receives sanitized state_update instantly
    const duelA = mA.duel as { playerHand: Array<{ id: string }> };
    const duelB = mB.duel as { playerHand: Array<{ id: string }> };
    const cardA0 = duelA.playerHand[0]!.id;
    const cardB0 = duelB.playerHand[0]!.id;

    clientA.send({
      action: 'sendAction',
      type: 'assign_slots',
      battleId,
      slots: { WARRIOR: cardA0 },
    });
    const liveOpp = await clientB.waitFor((m) => m.type === 'state_update' && m.opponentAssignedCount === 1);
    assert.equal(liveOpp.opponentAssignedCount, 1);
    assert.equal(JSON.stringify(liveOpp).includes(cardA0), false, 'Opponent card identity must stay hidden before clash');

    // Both players lock formation -> server resolves deterministically and pushes identical clash_resolved to BOTH
    clientA.send({ action: 'sendAction', type: 'end_phase', battleId, slots: { WARRIOR: cardA0 } });
    await clientB.waitFor((m) => m.type === 'state_update' && m.opponentLocked === true);
    clientB.send({ action: 'sendAction', type: 'end_phase', battleId, slots: { WARRIOR: cardB0 } });

    const [cA, cB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'clash_resolved'),
      clientB.waitFor((m) => m.type === 'clash_resolved'),
    ]);
    assert.equal(cA.outcomeHash, cB.outcomeHash);
    assert.equal(cA.countdownEndsAt, cB.countdownEndsAt);
    assert.equal(cA.turn, 1);
    assert.equal(cB.turn, 1);

    // Disconnect grace: Player A drops -> Player B notified immediately
    clientA.close();
    const disc = await clientB.waitFor((m) => m.type === 'opponent_disconnected');
    assert.equal(disc.disconnectedPlayerId, pA.player_id);
    assert.equal(disc.graceMs, 20000);
    assert.equal(disc.message, 'Opponent reconnecting...');

    // Reconnect: Player A rejoins -> Player B gets opponent_reconnected & A gets full state_update snapshot
    const clientA2 = createWsClientHelper(`${baseWs}?token=${encodeURIComponent(tokA)}`);
    await clientA2.ready;
    await clientA2.waitFor((m) => m.type === 'authenticated');
    clientA2.send({ action: 'sendAction', type: 'join_battle', battleId });
    const [recB, snapA] = await Promise.all([
      clientB.waitFor((m) => m.type === 'opponent_reconnected'),
      clientA2.waitFor((m) => m.type === 'state_update' && m.battleId === battleId),
    ]);
    assert.equal(recB.reconnectedPlayerId, pA.player_id);
    assert.equal(snapA.battleId, battleId);
    assert.equal(typeof snapA.duel, 'object');
    clientA2.close();
    void pB;
  } finally {
    clientA.close();
    clientB.close();
    wsServer.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  }
});
