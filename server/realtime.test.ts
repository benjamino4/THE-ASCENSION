import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { WebSocket } from 'ws';
import { adminCreateCard, adminDeleteCard, adminEditCard } from './adminService.ts';
import { issueSessionToken } from './auth.ts';
import { ServerStore, createInitialPlayerInDb, hydrateDbDefaults } from './store.ts';
import { evaluateExplicitMatchEnd, handleWsTurnTimeout, processWsAction } from './wsCore.ts';
import { attachWsServer } from './wsServer.ts';

const ADMIN_ACTOR = { adminId: 'test-admin', ip: '127.0.0.1', source: 'api' as const };

test('New-player starter cards: strictly from active live registry, respects deleted cards, isStarter, maxSupply, and idempotency', async () => {
  const store = new ServerStore(null);

  await store.runTransaction((db) => {
    hydrateDbDefaults(db);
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
      maxSupply: 10,
      adminOverride: true,
    });
    assert.equal(c3.ok, true);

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

    const del = adminDeleteCard(db, ADMIN_ACTOR, 'st-gamma', { force: true, mode: 'remove' });
    assert.equal(del.ok, true);
    assert.equal(db.global_cards['st-gamma'], undefined);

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
    assert.equal(p1.deck_slots.filter(Boolean).length, 2);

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

    db.global_cards = {};
    hydrateDbDefaults(db);
    assert.equal(Object.keys(db.global_cards).length, 0);
  });
});

test('Explicit match end rule: ends ONLY on HP_ZERO or EXHAUSTION, never on turn/phase count', () => {
  const makeCard = (id: string, hp: number) => ({
    id,
    name: id,
    rarity: 'COMMON' as const,
    atk: 2,
    def: 2,
    hp,
    currentHp: hp,
    maxHp: hp,
    special: 'Strike' as const,
    defeated: hp <= 0,
  });

  const baseDuel = (hp: number, turn: number, hand: ReturnType<typeof makeCard>[], slotCard: ReturnType<typeof makeCard> | null) =>
    ({
      turn,
      maxTurns: 4,
      unlimitedTurns: true,
      playerHp: hp,
      opponentHp: hp,
      playerHand: hand,
      playerReserve: [],
      playerGraveyard: [],
      playerSlots: { WARRIOR: slotCard, SENTINEL: null, MAGE: null },
    }) as unknown as Parameters<typeof evaluateExplicitMatchEnd>[2];

  // Turn 25 with both players having HP > 0 and a living card -> MUST NOT end!
  const ongoing = evaluateExplicitMatchEnd(
    'pA',
    'pB',
    baseDuel(6, 25, [], makeCard('a1', 3)),
    baseDuel(7, 25, [makeCard('b1', 4)], null),
    6,
    7,
  );
  assert.equal(ongoing.ended, false);
  assert.equal(ongoing.reason, null);

  // Player B HP hits 0 -> HP_ZERO, A wins
  const ko = evaluateExplicitMatchEnd(
    'pA',
    'pB',
    baseDuel(4, 12, [], makeCard('a1', 2)),
    baseDuel(0, 12, [makeCard('b1', 5)], makeCard('b2', 5)),
    4,
    0,
  );
  assert.equal(ko.ended, true);
  assert.equal(ko.reason, 'HP_ZERO');
  assert.equal(ko.winnerId, 'pA');
  assert.equal(ko.loserId, 'pB');

  // Both HP > 0, Player A has 0 cards in hand/reserve AND 0 living cards in slots -> EXHAUSTION, B wins
  const exhausted = evaluateExplicitMatchEnd(
    'pA',
    'pB',
    baseDuel(9, 14, [], null),
    baseDuel(2, 14, [makeCard('b1', 1)], null),
    9,
    2,
  );
  assert.equal(exhausted.ended, true);
  assert.equal(exhausted.reason, 'EXHAUSTION');
  assert.equal(exhausted.winnerId, 'pB');
  assert.equal(exhausted.loserId, 'pA');
});

function createWsClientHelper(url: string) {
  const ws = new WebSocket(url);
  const queue: Record<string, unknown>[] = [];
  const waiters: Array<(msg: Record<string, unknown>) => void> = [];

  ws.on('message', (raw) => {
    const parsed = JSON.parse(String(raw)) as Record<string, unknown>;
    if (waiters.length > 0) {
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

test('Real-time WebSocket sequential turn model: clash_reveal_start -> phase_start -> live face-down opponent_move (place/move/remove) -> NOT_YOUR_TURN enforcement -> first_player_locked -> instant clash_resolved + Phase 2 -> disconnect grace & reconnect snapshot', async () => {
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

    // Player A joins queue -> queue_joined + queue_status
    clientA.send({ action: 'sendAction', type: 'join_queue', mode: '1v1' });
    const qA = await clientA.waitFor((m) => m.type === 'queue_joined');
    assert.equal(qA.autoBotFallbackInMs, 10000);

    // Player B joins queue -> instant match_found + clash_reveal_start pushed to BOTH
    clientB.send({ action: 'sendAction', type: 'join_queue', mode: '1v1' });
    const [mA, mB, rA, rB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'match_found'),
      clientB.waitFor((m) => m.type === 'match_found'),
      clientA.waitFor((m) => m.type === 'clash_reveal_start'),
      clientB.waitFor((m) => m.type === 'clash_reveal_start'),
    ]);
    assert.equal(mA.battleId, mB.battleId);
    assert.equal(rA.countdownEndsAt, rB.countdownEndsAt);
    const battleId = String(mA.battleId);

    // Both enter Arena -> server transitions CLASH_REVEAL -> phase_start with random firstPlayerId
    clientA.send({ action: 'sendAction', type: 'join_battle', battleId, enterArena: true });
    clientB.send({ action: 'sendAction', type: 'join_battle', battleId, enterArena: true });

    const [psA, psB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'phase_start'),
      clientB.waitFor((m) => m.type === 'phase_start'),
    ]);
    assert.equal(psA.phaseNumber, 1);
    assert.equal(psA.firstPlayerId, psB.firstPlayerId);
    assert.equal(psA.firstDeadline, psB.firstDeadline);

    const aIsFirst = psA.firstPlayerId === pA.player_id;
    const first = aIsFirst ? clientA : clientB;
    const second = aIsFirst ? clientB : clientA;
    const firstDuel = (aIsFirst ? mA.duel : mB.duel) as { playerHand: Array<{ id: string }> };
    const secondDuel = (aIsFirst ? mB.duel : mA.duel) as { playerHand: Array<{ id: string }> };
    const firstCard = firstDuel.playerHand[0]!.id;
    const secondCard = secondDuel.playerHand[0]!.id;

    // Second player attempting to act during first player's turn -> NOT_YOUR_TURN
    second.send({ action: 'sendAction', type: 'assign_slots', battleId, slots: { WARRIOR: secondCard } });
    const turnErr = await second.waitFor((m) => m.type === 'error');
    assert.equal(turnErr.code, 'NOT_YOUR_TURN');

    // First player submitting illegal card -> ILLEGAL_CARD
    first.send({ action: 'sendAction', type: 'assign_slots', battleId, slots: { WARRIOR: 'fake-phantom-card-id' } });
    const illegalErr = await first.waitFor((m) => m.type === 'error');
    assert.equal(illegalErr.code, 'ILLEGAL_CARD');

    // First player places card -> second player sees LIVE face-down opponent_move (action: 'place', hidden id)
    first.send({ action: 'sendAction', type: 'assign_slots', battleId, slots: { WARRIOR: firstCard } });
    const mvPlace = await second.waitFor((m) => m.type === 'opponent_move' && m.action === 'place');
    assert.equal(mvPlace.slot, 'WARRIOR');
    assert.equal(mvPlace.cardInstanceIdHidden, true);
    assert.equal(typeof mvPlace.cardBackId, 'string');
    assert.equal(JSON.stringify(mvPlace).includes(firstCard), false);

    // First player moves card WARRIOR -> MAGE -> second player sees live move event with higher seq
    first.send({ action: 'sendAction', type: 'move_slot', battleId, fromSlot: 'WARRIOR', toSlot: 'MAGE' });
    const mvMove = await second.waitFor((m) => m.type === 'opponent_move' && m.action === 'move');
    assert.equal(mvMove.fromSlot, 'WARRIOR');
    assert.equal(mvMove.slot, 'MAGE');
    assert.ok(Number(mvMove.seq) > Number(mvPlace.seq));
    assert.equal(mvMove.cardBackId, mvPlace.cardBackId);

    // First player removes MAGE -> second sees live remove event
    first.send({ action: 'sendAction', type: 'remove_slot', battleId, slot: 'MAGE' });
    const mvRem = await second.waitFor((m) => m.type === 'opponent_move' && m.action === 'remove');
    assert.equal(mvRem.slot, 'MAGE');
    assert.ok(Number(mvRem.seq) > Number(mvMove.seq));

    // First player re-places into WARRIOR and locks END PHASE
    first.send({ action: 'sendAction', type: 'assign_slots', battleId, slots: { WARRIOR: firstCard } });
    await second.waitFor((m) => m.type === 'opponent_move' && m.action === 'place' && Number(m.seq) > Number(mvRem.seq));

    first.send({ action: 'sendAction', type: 'end_phase', battleId, slots: { WARRIOR: firstCard } });
    const [flFirst, flSecond] = await Promise.all([
      first.waitFor((m) => m.type === 'first_player_locked'),
      second.waitFor((m) => m.type === 'first_player_locked'),
    ]);
    assert.equal(flFirst.secondDeadline, flSecond.secondDeadline);
    assert.equal(flFirst.isSelfFirst, true);
    assert.equal(flSecond.isSelfFirst, false);

    // Second player places card -> first player watches live face-down opponent_move!
    second.send({ action: 'sendAction', type: 'assign_slots', battleId, slots: { SENTINEL: secondCard } });
    const oppMvForFirst = await first.waitFor((m) => m.type === 'opponent_move' && m.action === 'place');
    assert.equal(oppMvForFirst.slot, 'SENTINEL');
    assert.equal(oppMvForFirst.cardInstanceIdHidden, true);
    assert.equal(JSON.stringify(oppMvForFirst).includes(secondCard), false);

    // Second player locks END PHASE -> INSTANT clash_resolved with identical outcomeHash & clashStartAt + Phase 2 phase_start
    second.send({ action: 'sendAction', type: 'end_phase', battleId, slots: { SENTINEL: secondCard } });
    const [cA, cB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'clash_resolved'),
      clientB.waitFor((m) => m.type === 'clash_resolved'),
    ]);
    assert.equal(cA.outcomeHash, cB.outcomeHash);
    assert.equal(cA.clashStartAt, cB.clashStartAt);
    assert.equal(cA.phaseNumber, 1);
    assert.equal(cB.phaseNumber, 1);

    const [p2A, p2B] = await Promise.all([
      clientA.waitFor((m) => m.type === 'phase_start' && m.phaseNumber === 2),
      clientB.waitFor((m) => m.type === 'phase_start' && m.phaseNumber === 2),
    ]);
    assert.equal(p2A.firstPlayerId, p2B.firstPlayerId);

    // Disconnect grace: Player A drops -> Player B notified immediately
    clientA.close();
    const disc = await clientB.waitFor((m) => m.type === 'opponent_disconnected');
    assert.equal(disc.disconnectedPlayerId, pA.player_id);
    assert.equal(disc.graceMs, 20000);
    assert.equal(disc.message, 'Opponent reconnecting...');

    // Reconnect: Player A rejoins -> snapshot includes full slotStateByPlayer + phaseNumber + turnStage
    const clientA2 = createWsClientHelper(`${baseWs}?token=${encodeURIComponent(tokA)}`);
    await clientA2.ready;
    await clientA2.waitFor((m) => m.type === 'authenticated');
    clientA2.send({ action: 'sendAction', type: 'join_battle', battleId });
    const [recB, snapA] = await Promise.all([
      clientB.waitFor((m) => m.type === 'opponent_reconnected'),
      clientA2.waitFor((m) => m.type === 'state_update' && m.battleId === battleId),
    ]);
    assert.equal(recB.reconnectedPlayerId, pA.player_id);
    assert.equal(snapA.phaseNumber, 2);
    assert.equal(snapA.turnStage, 'FIRST_PLAYER_TURN');
    assert.equal(typeof snapA.opponentSlotState, 'object');
    clientA2.close();
    void pB;
  } finally {
    clientA.close();
    clientB.close();
    wsServer.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  }
});

test('Server timeout auto-assigns best-fit formations for both first and second player and resolves clash immediately', async () => {
  const store = new ServerStore(null);
  await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    const pA = createInitialPlayerInDb(db, {
      telegramId: '400001',
      username: '@TimeoutA',
      ip: '127.0.0.1',
      deviceFingerprint: 'ta',
      accountAgeDaysEstimate: 200,
    });
    const pB = createInitialPlayerInDb(db, {
      telegramId: '400002',
      username: '@TimeoutB',
      ip: '127.0.0.1',
      deviceFingerprint: 'tb',
      accountAgeDaysEstimate: 200,
    });

    processWsAction(db, pA.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const matchRes = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const battleId = matchRes.battleId!;

    // Advance CLASH_REVEAL -> Phase 1
    const started = handleWsTurnTimeout(db, battleId, 'CLASH_REVEAL', 1, 31000);
    assert.ok(started.outbound.some((e) => e.event.type === 'phase_start'));

    // First player times out -> auto-assigned + first_player_locked + second timer scheduled
    const firstTimeout = handleWsTurnTimeout(db, battleId, 'FIRST_PLAYER_TURN', 1, 61000);
    assert.ok(firstTimeout.outbound.some((e) => e.event.type === 'turn_timeout_autoassigned' && e.event.role === 'FIRST'));
    assert.ok(firstTimeout.outbound.some((e) => e.event.type === 'opponent_move' && e.event.action === 'place'));
    assert.ok(firstTimeout.outbound.some((e) => e.event.type === 'first_player_locked'));
    assert.equal(firstTimeout.scheduleTurnTimer?.stage, 'SECOND_PLAYER_TURN');

    // Second player times out -> auto-assigned + immediate clash_resolved
    const secondTimeout = handleWsTurnTimeout(db, battleId, 'SECOND_PLAYER_TURN', 1, 91000);
    assert.ok(secondTimeout.outbound.some((e) => e.event.type === 'turn_timeout_autoassigned' && e.event.role === 'SECOND'));
    assert.ok(secondTimeout.outbound.some((e) => e.event.type === 'clash_resolved'));
  });
});
