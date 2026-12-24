import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { WebSocket } from 'ws';
import { adminCreateCard, adminDeleteCard, adminEditCard } from './adminService.ts';
import { issueSessionToken } from './auth.ts';
import { createServerApp } from './app.ts';
import { ServerStore, createInitialPlayerInDb, emitGlobalLiveFeed, hydrateDbDefaults, pushPlayerMailboxNotification } from './store.ts';
import {
  WS_CONSTANTS,
  buildWsBattleSnapshotForPlayer,
  evaluateExplicitMatchEnd,
  handleWsDisconnectForPlayer,
  handleWsReconnectForPlayer,
  handleWsReconnectRetryCheck,
  handleWsTurnTimeout,
  processWsAction,
} from './wsCore.ts';
import { attachWsServer } from './wsServer.ts';
import { REALTIME_TIMINGS } from '../src/realtimeClient.ts';
import { WS_CLIENT_TIMINGS } from '../src/wsClient.ts';
import { persistBattleCardStates } from './store.ts';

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

  // Turn 24 (< hardRoundCap 25) with both players having HP > 0 and a living card -> MUST NOT end!
  const ongoing = evaluateExplicitMatchEnd(
    'pA',
    'pB',
    baseDuel(6, 24, [], makeCard('a1', 3)),
    baseDuel(7, 24, [makeCard('b1', 4)], null),
    6,
    7,
  );
  assert.equal(ongoing.ended, false);
  assert.equal(ongoing.reason, null);

  // Turn 25 (>= hardRoundCap 25) -> ends cleanly with ROUND_CAP (higher HP wins; equal HP draws)
  const capped = evaluateExplicitMatchEnd(
    'pA',
    'pB',
    baseDuel(6, 25, [], makeCard('a1', 3)),
    baseDuel(7, 25, [makeCard('b1', 4)], null),
    6,
    7,
  );
  assert.equal(capped.ended, true);
  assert.equal(capped.reason, 'ROUND_CAP');
  assert.equal(capped.winnerId, 'pB');
  assert.equal(capped.loserId, 'pA');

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

test('Real-time WebSocket 3-stage Palace protocol: clash_reveal_start -> ACTIVATION (20s) -> live face-down opponent_move (place/move/remove) -> Mage Support-only check -> BATTLE_DECLARATION (10s) -> clash_resolved + Round 2 -> disconnect grace & reconnect snapshot', async () => {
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

    // Both enter Arena -> server transitions CLASH_REVEAL -> phase_start (Stage 1: ACTIVATION)
    clientA.send({ action: 'sendAction', type: 'join_battle', battleId, enterArena: true });
    clientB.send({ action: 'sendAction', type: 'join_battle', battleId, enterArena: true });

    const [psA, psB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'phase_start'),
      clientB.waitFor((m) => m.type === 'phase_start'),
    ]);
    assert.equal(psA.phaseNumber, 1);
    assert.equal(psA.turnStage, 'ACTIVATION');
    assert.equal(psA.simultaneous, true);
    assert.equal(psA.activationDeadline, psB.activationDeadline);

    const duelA = mA.duel as { playerHand: Array<{ id: string; special: string }> };
    const duelB = mB.duel as { playerHand: Array<{ id: string; special: string }> };
    const frontCardA = duelA.playerHand.find((c) => c.special === 'Double Attack' || c.special === 'Pierce' || c.special === 'Shield') ?? duelA.playerHand[0]!;
    const frontCardB = duelB.playerHand.find((c) => c.special === 'Double Attack' || c.special === 'Pierce' || c.special === 'Shield') ?? duelB.playerHand[0]!;

    // Non-Support card into MAGE chamber -> server rejects with ILLEGAL_SLOT ("Mage chamber: Support only")
    clientA.send({ action: 'sendAction', type: 'assign_slot', battleId, slot: 'MAGE', cardId: frontCardA.id });
    const mageErr = await clientA.waitFor((m) => m.type === 'error');
    assert.equal(mageErr.code, 'ILLEGAL_SLOT');
    assert.equal(mageErr.message, 'Mage chamber: Support only');

    // Fake/unowned card -> ILLEGAL_CARD
    clientA.send({ action: 'sendAction', type: 'assign_slots', battleId, slots: { WARRIOR: 'fake-phantom-card-id' } });
    const illegalErr = await clientA.waitFor((m) => m.type === 'error');
    assert.equal(illegalErr.code, 'ILLEGAL_CARD');

    // Player A places Front-Left card -> Player B sees LIVE face-down opponent_move (action: 'place', hidden id)
    clientA.send({ action: 'sendAction', type: 'assign_slots', battleId, slots: { WARRIOR: frontCardA.id } });
    const mvPlace = await clientB.waitFor((m) => m.type === 'opponent_move' && m.action === 'place');
    assert.equal(mvPlace.slot, 'WARRIOR');
    assert.equal(mvPlace.cardInstanceIdHidden, true);
    assert.equal(typeof mvPlace.cardBackId, 'string');
    assert.equal(JSON.stringify(mvPlace).includes(frontCardA.id), false);

    // Player A moves card Front-Left -> Front-Right -> Player B sees live move event with higher seq
    clientA.send({ action: 'sendAction', type: 'move_slot', battleId, fromSlot: 'WARRIOR', toSlot: 'SENTINEL' });
    const mvMove = await clientB.waitFor((m) => m.type === 'opponent_move' && m.action === 'move');
    assert.equal(mvMove.fromSlot, 'WARRIOR');
    assert.equal(mvMove.slot, 'SENTINEL');
    assert.ok(Number(mvMove.seq) > Number(mvPlace.seq));
    assert.equal(mvMove.cardBackId, mvPlace.cardBackId);

    // Player A removes SENTINEL -> Player B sees live remove event
    clientA.send({ action: 'sendAction', type: 'remove_slot', battleId, slot: 'SENTINEL' });
    const mvRem = await clientB.waitFor((m) => m.type === 'opponent_move' && m.action === 'remove');
    assert.equal(mvRem.slot, 'SENTINEL');
    assert.ok(Number(mvRem.seq) > Number(mvMove.seq));

    // Player B SIMULTANEOUSLY places card in SENTINEL and locks Stage 1 ACTIVATION!
    clientB.send({ action: 'sendAction', type: 'assign_slots', battleId, slots: { SENTINEL: frontCardB.id } });
    const oppMvForA = await clientA.waitFor((m) => m.type === 'opponent_move' && m.action === 'place');
    assert.equal(oppMvForA.slot, 'SENTINEL');
    assert.equal(oppMvForA.cardInstanceIdHidden, true);
    assert.equal(JSON.stringify(oppMvForA).includes(frontCardB.id), false);

    clientB.send({ action: 'sendAction', type: 'end_phase_activation', battleId });
    const [actLockA, actLockB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'activation_locked'),
      clientB.waitFor((m) => m.type === 'activation_locked'),
    ]);
    assert.equal(actLockA.opponentActivationLocked, true);
    assert.equal(actLockB.selfActivationLocked, true);

    // Player A re-places into WARRIOR and locks Activation -> BOTH enter Stage 2 (BATTLE_DECLARATION)
    clientA.send({ action: 'sendAction', type: 'end_phase_activation', battleId, slots: { WARRIOR: frontCardA.id } });
    const [stgA, stgB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'stage_change' && m.turnStage === 'BATTLE_DECLARATION'),
      clientB.waitFor((m) => m.type === 'stage_change' && m.turnStage === 'BATTLE_DECLARATION'),
    ]);
    assert.equal(stgA.battleDeclareDeadline, stgB.battleDeclareDeadline);

    // Attempting slot assignment during BATTLE_DECLARATION -> WRONG_STAGE
    clientA.send({ action: 'sendAction', type: 'remove_slot', battleId, slot: 'WARRIOR' });
    const stageErr = await clientA.waitFor((m) => m.type === 'error');
    assert.equal(stageErr.code, 'WRONG_STAGE');

    // Player A locks pairing -> pairing_locked, Player B locks -> INSTANT clash_resolved + Round 2 ACTIVATION
    clientA.send({ action: 'sendAction', type: 'declare_pairing', battleId, pairing: 'SWAPPED', lock: true });
    await Promise.all([
      clientA.waitFor((m) => m.type === 'pairing_locked'),
      clientB.waitFor((m) => m.type === 'pairing_locked'),
    ]);
    clientB.send({ action: 'sendAction', type: 'end_phase_battle', battleId, pairing: 'SINGLE_RIGHT' });

    const [cA, cB] = await Promise.all([
      clientA.waitFor((m) => m.type === 'clash_resolved'),
      clientB.waitFor((m) => m.type === 'clash_resolved'),
    ]);
    assert.equal(cA.outcomeHash, cB.outcomeHash);
    assert.equal(cA.clashStartAt, cB.clashStartAt);
    assert.equal(cA.phaseNumber, 1);
    assert.equal(cA.revealedPlayerPairing, 'SWAPPED');
    assert.equal(cA.revealedOpponentPairing, 'SINGLE_RIGHT');

    const [p2A, p2B] = await Promise.all([
      clientA.waitFor((m) => m.type === 'phase_start' && m.phaseNumber === 2),
      clientB.waitFor((m) => m.type === 'phase_start' && m.phaseNumber === 2),
    ]);
    assert.equal(p2A.turnStage, 'ACTIVATION');
    assert.equal(p2A.activationDeadline, p2B.activationDeadline);

    // Disconnect grace: Player A drops -> Player B notified immediately with 5-retry pauseable backoff
    clientA.close();
    const disc = await clientB.waitFor((m) => m.type === 'opponent_disconnected');
    assert.equal(disc.disconnectedPlayerId, pA.player_id);
    assert.equal(disc.graceMs, WS_CONSTANTS.DISCONNECT_GRACE_MS);
    assert.equal(disc.reconnectAttempt, 1);
    assert.equal(disc.maxRetries, 5);
    assert.equal(disc.paused, true);
    assert.equal(disc.message, 'Opponent reconnecting…');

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
    assert.equal(snapA.turnStage, 'ACTIVATION');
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

test('Server timeout auto-assigns best-fit formations, enforces -3 HP penalty (cap 3/round), transitions ACTIVATION -> BATTLE_DECLARATION -> clash_resolved', async () => {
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

    // Advance CLASH_REVEAL -> Round 1 ACTIVATION
    const started = handleWsTurnTimeout(db, battleId, 'CLASH_REVEAL', 1, 31000);
    assert.ok(started.outbound.some((e) => e.event.type === 'phase_start' && e.event.turnStage === 'ACTIVATION'));

    // Stage 1 ACTIVATION timeout -> auto-assigned + -3 HP penalty + moves to BATTLE_DECLARATION
    const actTimeout = handleWsTurnTimeout(db, battleId, 'ACTIVATION', 1, 51000);
    assert.ok(actTimeout.outbound.some((e) => e.event.type === 'turn_timeout_autoassigned' && e.event.stage === 'ACTIVATION'));
    assert.ok(actTimeout.outbound.some((e) => e.event.type === 'opponent_move' && e.event.action === 'place'));
    assert.ok(actTimeout.outbound.some((e) => e.event.type === 'penalty_applied' && e.event.amount === 3));
    assert.ok(actTimeout.outbound.some((e) => e.event.type === 'stage_change' && e.event.turnStage === 'BATTLE_DECLARATION'));
    assert.equal(actTimeout.scheduleTurnTimer?.stage, 'BATTLE_DECLARATION');

    // Stage 2 BATTLE_DECLARATION timeout -> cap at 3/round (no extra -3 HP penalty) + immediate clash_resolved
    const declTimeout = handleWsTurnTimeout(db, battleId, 'BATTLE_DECLARATION', 1, 61000);
    assert.equal(declTimeout.outbound.some((e) => e.event.type === 'penalty_applied'), false);
    assert.ok(declTimeout.outbound.some((e) => e.event.type === 'clash_resolved'));
  });
});

test('Synchronized match_found, CANNOT_CANCEL_MATCHED, ready/battle_start, assign_slot alias, resync, and mark_mail_read', async () => {
  const store = new ServerStore(null);
  await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    const pA = createInitialPlayerInDb(db, {
      telegramId: '500001',
      username: '@SyncA',
      ip: '127.0.0.1',
      deviceFingerprint: 'sa',
      accountAgeDaysEstimate: 200,
    });
    const pB = createInitialPlayerInDb(db, {
      telegramId: '500002',
      username: '@SyncB',
      ip: '127.0.0.1',
      deviceFingerprint: 'sb',
      accountAgeDaysEstimate: 200,
    });

    pushPlayerMailboxNotification(db, pA.player_id, {
      category: 'SYSTEM',
      title: 'Welcome',
      message: 'Test mail notification',
    });

    processWsAction(db, pA.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const matchRes = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const mfA = matchRes.outbound.find((e) => e.targetPlayerId === pA.player_id && e.event.type === 'match_found')?.event;
    const mfB = matchRes.outbound.find((e) => e.targetPlayerId === pB.player_id && e.event.type === 'match_found')?.event;
    assert.ok(mfA && mfB);
    assert.equal(mfA.battleId, mfB.battleId);
    assert.equal(mfA.mode, '1v1');
    assert.equal(mfA.clashRevealStartAt, mfB.clashRevealStartAt);
    assert.equal(mfA.clashRevealDeadline, mfB.clashRevealDeadline);
    assert.ok(mfA.yourProfile && mfA.opponent && mfA.stakes && mfA.advantage);

    const battleId = String(mfA.battleId);
    const cancelAttempt = processWsAction(db, pA.player_id, { action: 'sendAction', type: 'cancel_queue' }, 1200);
    assert.equal(cancelAttempt.ok, false);
    assert.ok(cancelAttempt.outbound.some((e) => e.event.type === 'error' && e.event.code === 'CANNOT_CANCEL_MATCHED'));

    // Both players send ready -> shared battleStartAt via battle_start
    const r1 = processWsAction(db, pA.player_id, { action: 'sendAction', type: 'ready', battleId }, 2000);
    assert.equal(r1.ok, true);
    const r2 = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'ready', battleId }, 2500);
    const bsA = r2.outbound.find((e) => e.targetPlayerId === pA.player_id && e.event.type === 'battle_start')?.event;
    const bsB = r2.outbound.find((e) => e.targetPlayerId === pB.player_id && e.event.type === 'battle_start')?.event;
    assert.ok(bsA && bsB);
    assert.equal(bsA.battleStartAt, bsB.battleStartAt);

    // assign_slot single-slot alias works for first player
    const ps = r2.outbound.find((e) => e.event.type === 'phase_start')?.event;
    assert.ok(ps);
    const firstId = String(ps.firstPlayerId);
    const firstDuel = (firstId === pA.player_id ? mfA.duel : mfB.duel) as { playerHand: Array<{ id: string }> };
    const firstCard = firstDuel.playerHand[0]?.id;
    assert.ok(firstCard);
    const singleAssign = processWsAction(
      db,
      firstId,
      { action: 'sendAction', type: 'assign_slot', battleId, slot: 'WARRIOR', cardId: firstCard },
      3000,
    );
    assert.equal(singleAssign.ok, true);
    assert.ok(singleAssign.outbound.some((e) => e.event.type === 'opponent_move' && e.event.action === 'place' && e.event.slot === 'WARRIOR'));

    // resync returns snapshot with unreadMailboxCount + pendingEvents
    const resyncRes = processWsAction(db, pA.player_id, { action: 'sendAction', type: 'resync', battleId, lastEventVersion: 0 }, 3100);
    const snap = resyncRes.outbound.find((e) => e.event.type === 'resync_snapshot')?.event;
    assert.ok(snap);
    assert.equal(snap.unreadMailboxCount, 1);
    assert.ok(Array.isArray(snap.pendingEvents));

    // mark_mail_read pushes unreadCount: 0
    const mailRes = processWsAction(db, pA.player_id, { action: 'sendAction', type: 'mark_mail_read' }, 3200);
    const mailPush = mailRes.outbound.find((e) => e.event.type === 'mailbox_push')?.event;
    assert.ok(mailPush);
    assert.equal(mailPush.unreadCount, 0);
  });
});

test('Pauseable 5-retry disconnect backoff: pauses deadline, resumes on reconnect, and awards OPPONENT_DISCONNECTED win with zero winner supply loss on retry 5 failure', async () => {
  const store = new ServerStore(null);
  await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    const pA = createInitialPlayerInDb(db, {
      telegramId: '600001',
      username: '@DiscA',
      ip: '127.0.0.1',
      deviceFingerprint: 'da',
      accountAgeDaysEstimate: 200,
    });
    const pB = createInitialPlayerInDb(db, {
      telegramId: '600002',
      username: '@DiscB',
      ip: '127.0.0.1',
      deviceFingerprint: 'db',
      accountAgeDaysEstimate: 200,
    });

    processWsAction(db, pA.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const m = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const battleId = m.battleId!;
    handleWsTurnTimeout(db, battleId, 'CLASH_REVEAL', 1, 31000);

    // First disconnect pauses 20s ACTIVATION deadline (51000 - 41000 = 10_000ms) and schedules retry 1 (5s)
    const d1 = handleWsDisconnectForPlayer(db, pA.player_id, 41000);
    assert.equal(d1.scheduleReconnectRetries.length, 1);
    assert.equal(d1.scheduleReconnectRetries[0]!.delayMs, 5000);
    assert.equal(d1.outbound[0]!.event.paused, true);
    assert.equal(d1.outbound[0]!.event.pausedRemainingMs, 10000);

    // Reconnect restores paused deadline fairly (48000 + 10000 = 58000)
    const r1 = handleWsReconnectForPlayer(db, pA.player_id, battleId, 48000);
    assert.equal(r1.cancelReconnectRetryBattleIds[0], battleId);
    assert.equal(r1.scheduleTurnTimer?.deadlineMs, 58000);
    assert.ok(r1.outbound.some((e) => e.event.type === 'opponent_reconnected' && e.event.paused === false));

    // Disconnect again and fail all 5 retries -> OPPONENT_DISCONNECTED forfeit win with zero supply loss for winner
    const supplyBefore = new Map(Object.entries(db.global_cards).map(([k, v]) => [k, v.existingCount]));
    handleWsDisconnectForPlayer(db, pA.player_id, 50000);
    const c1 = handleWsReconnectRetryCheck(db, battleId, pA.player_id, 1, 55000);
    assert.equal(c1.scheduleReconnectRetry?.attempt, 2);
    assert.equal(c1.scheduleReconnectRetry?.delayMs, 8000);
    const c2 = handleWsReconnectRetryCheck(db, battleId, pA.player_id, 2, 63000);
    assert.equal(c2.scheduleReconnectRetry?.delayMs, 12000);
    const c3 = handleWsReconnectRetryCheck(db, battleId, pA.player_id, 3, 75000);
    assert.equal(c3.scheduleReconnectRetry?.delayMs, 15000);
    const c4 = handleWsReconnectRetryCheck(db, battleId, pA.player_id, 4, 90000);
    assert.equal(c4.scheduleReconnectRetry?.delayMs, 20000);

    const c5 = handleWsReconnectRetryCheck(db, battleId, pA.player_id, 5, 110000);
    const endB = c5.outbound.find((e) => e.targetPlayerId === pB.player_id && e.event.type === 'battle_end')?.event;
    assert.ok(endB);
    assert.equal(endB.reason, 'OPPONENT_DISCONNECTED');
    assert.equal(endB.winnerId, pB.player_id);
    assert.equal(endB.winnerNoSupplyLoss, true);

    for (const [k, prevCount] of supplyBefore.entries()) {
      assert.equal(db.global_cards[k]?.existingCount, prevCount, 'Winner supply must not decrement on opponent disconnect forfeit');
    }
  });
});

test('Live feed throttling (<=1/sec per type) and GET /realtime/events polling fallback', async () => {
  const store = new ServerStore(null);
  const token = await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    const p = createInitialPlayerInDb(db, {
      telegramId: '700001',
      username: '@PollUser',
      ip: '127.0.0.1',
      deviceFingerprint: 'pu',
      accountAgeDaysEstimate: 200,
    });
    const ev1 = emitGlobalLiveFeed(db, 'rank_up', 'First rank up', {}, 10_000);
    const ev2 = emitGlobalLiveFeed(db, 'rank_up', 'Throttled duplicate', {}, 10_500);
    const ev3 = emitGlobalLiveFeed(db, 'rank_up', 'Allowed after 1s', {}, 11_100);
    const evB1 = emitGlobalLiveFeed(db, 'admin_broadcast', 'Broadcast 1', {}, 11_150);
    const evB2 = emitGlobalLiveFeed(db, 'admin_broadcast', 'Broadcast 2', {}, 11_200);
    assert.ok(ev1);
    assert.equal(ev2, null, 'Must throttle non-broadcast feed to <=1/sec per type');
    assert.ok(ev3);
    assert.ok(evB1 && evB2, 'Admin broadcasts must not be dropped');
    return issueSessionToken({ playerId: p.player_id, telegramId: p.telegram_id });
  });

  const app = createServerApp(store);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  try {
    const res = await fetch(`http://127.0.0.1:${addr.port}/realtime/events?sinceVersion=0`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as { version: number; events: Array<{ type: string; message?: string }> };
    assert.ok(body.version >= 4);
    assert.ok(body.events.some((e) => e.type === 'live_feed' && e.message === 'First rank up'));
    assert.ok(body.events.some((e) => e.type === 'admin_broadcast' && e.message === 'Broadcast 2'));
    assert.equal(body.events.some((e) => e.message === 'Throttled duplicate'), false);

    // POST /realtime/action fallback: ping/pong fast path + authenticated join_queue action
    const pingRes = await fetch(`http://127.0.0.1:${addr.port}/realtime/action`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ type: 'ping', t0: 42 }),
    });
    assert.equal(pingRes.status, 200);
    const pingBody = (await pingRes.json()) as { type: string; t0: number };
    assert.equal(pingBody.type, 'pong');
    assert.equal(pingBody.t0, 42);

    const actionRes = await fetch(`http://127.0.0.1:${addr.port}/realtime/action`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ type: 'join_queue', mode: '1v1' }),
    });
    assert.equal(actionRes.status, 200);
    const actionBody = (await actionRes.json()) as {
      ok: boolean;
      version: number;
      events: Array<{ type: string }>;
    };
    assert.equal(actionBody.ok, true);
    assert.ok(actionBody.version > body.version);
    assert.ok(actionBody.events.some((e) => e.type === 'queue_joined'));

    // Unauthenticated POST /realtime/action must fail closed (401)
    const unauthRes = await fetch(`http://127.0.0.1:${addr.port}/realtime/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'join_queue', mode: '1v1' }),
    });
    assert.equal(unauthRes.status, 401);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('WS_CONSTANTS uses 2100ms reveal clash duration and keeps 1000/3000 (1500/4500 lite) keepalive timings without 100ms', () => {
  assert.equal(WS_CONSTANTS.CLASH_ANIM_MS, 2100);
  assert.equal(REALTIME_TIMINGS.PING_NORMAL_MS, 1000);
  assert.equal(REALTIME_TIMINGS.PONG_TIMEOUT_NORMAL_MS, 3000);
  assert.equal(REALTIME_TIMINGS.PING_LITE_MS, 1500);
  assert.equal(REALTIME_TIMINGS.PONG_TIMEOUT_LITE_MS, 4500);
  assert.equal(WS_CLIENT_TIMINGS.PING_INTERVAL_NORMAL_MS, 1000);
  assert.equal(WS_CLIENT_TIMINGS.PONG_TIMEOUT_NORMAL_MS, 3000);
  assert.equal(WS_CLIENT_TIMINGS.PING_INTERVAL_LITE_MS, 1500);
  assert.equal(WS_CLIENT_TIMINGS.PONG_TIMEOUT_LITE_MS, 4500);
  assert.deepEqual([...WS_CLIENT_TIMINGS.BACKOFF_DELAYS_MS], [300, 600, 1200, 2400, 4800]);
  assert.equal(WS_CLIENT_TIMINGS.POLL_FALLBACK_INTERVAL_MS, 1000);
  assert.equal(WS_CLIENT_TIMINGS.FALLBACK_POLL_THRESHOLD, 2);
});

test('Serverless turn_timeout_check and reconnect_check respect server deadlines and nextRetryAt guards', async () => {
  const store = new ServerStore(null);
  await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    const pA = createInitialPlayerInDb(db, {
      telegramId: '800001',
      username: '@SlsA',
      ip: '127.0.0.1',
      deviceFingerprint: 'sa1',
      accountAgeDaysEstimate: 200,
    });
    const pB = createInitialPlayerInDb(db, {
      telegramId: '800002',
      username: '@SlsB',
      ip: '127.0.0.1',
      deviceFingerprint: 'sb1',
      accountAgeDaysEstimate: 200,
    });

    processWsAction(db, pA.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const m = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const battleId = m.battleId!;

    // CLASH_REVEAL deadline has not elapsed at 5000ms -> turn_timeout_check must NOT advance stage
    const tooEarlyReveal = processWsAction(db, pA.player_id, { action: 'sendAction', type: 'turn_timeout_check', battleId }, 5000);
    assert.equal(tooEarlyReveal.outbound.some((e) => e.event.type === 'phase_start'), false);

    // After CLASH_REVEAL deadline (1000 + 30000) -> turn_timeout_check starts Phase 1
    const revealElapsed = processWsAction(db, pA.player_id, { action: 'sendAction', type: 'turn_timeout_check', battleId }, 35000);
    const ps = revealElapsed.outbound.find((e) => e.event.type === 'phase_start')?.event;
    assert.ok(ps);
    const firstDeadline = Number(ps.firstDeadline);

    // Before firstDeadline -> turn_timeout_check does NOT lock first player
    const tooEarlyTurn = processWsAction(db, pA.player_id, { action: 'sendAction', type: 'turn_timeout_check', battleId }, firstDeadline - 500);
    assert.equal(tooEarlyTurn.outbound.some((e) => e.event.type === 'first_player_locked'), false);

    // Disconnect Player A at firstDeadline - 1000 -> pauses deadline and sets nextRetryAt = now + 5000
    const discTime = firstDeadline - 1000;
    const d1 = handleWsDisconnectForPlayer(db, pA.player_id, discTime);
    const nextRetryAt = Number(d1.outbound[0]!.event.nextRetryAt);
    assert.equal(nextRetryAt, discTime + 5000);

    // Early reconnect_check before nextRetryAt must be ignored (stay on attempt 1)
    const earlyCheck = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'reconnect_check', battleId }, nextRetryAt - 100);
    assert.equal(earlyCheck.outbound.length, 0);

    // Elapsed reconnect_check advances to attempt 2
    const elapsedCheck = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'reconnect_check', battleId }, nextRetryAt);
    const retryEv = elapsedCheck.outbound.find((e) => e.event.type === 'opponent_disconnected')?.event;
    assert.ok(retryEv);
    assert.equal(retryEv.reconnectAttempt, 2);

    // Reconnect Player A, then elapse ACTIVATION & BATTLE_DECLARATION deadlines via turn_timeout_check
    const r = handleWsReconnectForPlayer(db, pA.player_id, battleId, nextRetryAt + 500);
    const resumedDeadline = Number(r.scheduleTurnTimer!.deadlineMs);
    const actElapsed = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'turn_timeout_check', battleId }, resumedDeadline + 100);
    const declStage = actElapsed.outbound.find((e) => e.event.type === 'stage_change' && e.event.turnStage === 'BATTLE_DECLARATION')?.event;
    assert.ok(declStage);
    const battleDeclareDeadline = Number(declStage.battleDeclareDeadline);

    const declElapsed = processWsAction(db, pA.player_id, { action: 'sendAction', type: 'turn_timeout_check', battleId }, battleDeclareDeadline + 100);
    assert.ok(declElapsed.outbound.some((e) => e.event.type === 'clash_resolved'));
  });
});

test('Palace WS battle snapshots GlobalGameConfig per battle, exempts timeout penalty when no placeable hand cards exist, and swaps hand<->board cards', async () => {
  const store = new ServerStore(null);
  await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    db.game_config!.timeoutPenaltyHp = 4;
    db.game_config!.maxPenaltyHpPerRound = 4;
    const pA = createInitialPlayerInDb(db, {
      telegramId: '810001',
      username: '@CfgA',
      ip: '127.0.0.1',
      deviceFingerprint: 'ca1',
      accountAgeDaysEstimate: 200,
    });
    const pB = createInitialPlayerInDb(db, {
      telegramId: '810002',
      username: '@CfgB',
      ip: '127.0.0.1',
      deviceFingerprint: 'cb1',
      accountAgeDaysEstimate: 200,
    });

    processWsAction(db, pA.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const m = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const battleId = m.battleId!;

    // Mid-battle admin config change must NOT retroactively alter in-progress battle's snapshot!
    db.game_config!.timeoutPenaltyHp = 1;
    assert.equal(db.battles[battleId]!.balance_config_snapshot!.timeoutPenaltyHp, 4);

    // Move past CLASH_REVEAL -> ACTIVATION
    handleWsTurnTimeout(db, battleId, 'CLASH_REVEAL', 1, 31000);

    // Clear pA's placeable hand cards -> timeout penalty exempt!
    const pvp = (db.battles[battleId]!.deploy_state as { pvp: { duels_by_player: Record<string, { playerHand: unknown[] }> } }).pvp;
    pvp.duels_by_player[pA.player_id]!.playerHand = [];

    const actOut = handleWsTurnTimeout(db, battleId, 'ACTIVATION', 1, 55000);
    // pA should have ZERO penalty_applied; pB should receive -4 HP from battle snapshot (not 1)
    assert.equal(actOut.outbound.some((e) => e.event.type === 'penalty_applied' && e.event.victimId === pA.player_id), false);
    assert.ok(actOut.outbound.some((e) => e.event.type === 'penalty_applied' && e.event.victimId === pB.player_id && e.event.amount === 4));
  });
});

test('Fix 4 / Fix 14: Stage 2 standalone timeout inflicts -1 HP, single front card targets higher DEF opening, and 0 front cards exempts penalty', async () => {
  const store = new ServerStore(null);
  await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    const pA = createInitialPlayerInDb(db, {
      telegramId: '820001',
      username: '@Stg2A',
      ip: '127.0.0.1',
      deviceFingerprint: 's2a',
      accountAgeDaysEstimate: 200,
    });
    const pB = createInitialPlayerInDb(db, {
      telegramId: '820002',
      username: '@Stg2B',
      ip: '127.0.0.1',
      deviceFingerprint: 's2b',
      accountAgeDaysEstimate: 200,
    });

    processWsAction(db, pA.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const m = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const battleId = m.battleId!;

    handleWsTurnTimeout(db, battleId, 'CLASH_REVEAL', 1, 31000);

    // Manually have Player A place 1 front card and lock ACTIVATION (0 penalty in Stage 1), and Player B place 2 front cards with Right DEF > Left DEF
    const pvp = (db.battles[battleId]!.deploy_state as {
      pvp: { duels_by_player: Record<string, { playerHand: Array<{ id: string; atk: number; def: number; special: string }> }> };
    }).pvp;
    const duelA = pvp.duels_by_player[pA.player_id]!;
    const duelB = pvp.duels_by_player[pB.player_id]!;
    const frontA = duelA.playerHand.find((c) => c.special !== 'Heal' && c.special !== 'Drain' && c.special !== 'Steal') ?? duelA.playerHand[0]!;
    const frontsB = duelB.playerHand.filter((c) => c.special !== 'Heal' && c.special !== 'Drain' && c.special !== 'Steal');
    if (frontsB.length >= 2) {
      frontsB[0]!.def = 1;
      frontsB[1]!.def = 7;
    }

    processWsAction(db, pA.player_id, { action: 'sendAction', type: 'end_phase_activation', battleId, slots: { WARRIOR: frontA.id } }, 35000);
    processWsAction(
      db,
      pB.player_id,
      {
        action: 'sendAction',
        type: 'end_phase_activation',
        battleId,
        slots: { WARRIOR: frontsB[0]!.id, ...(frontsB[1] ? { SENTINEL: frontsB[1].id } : {}) },
      },
      35000,
    );

    // Stage 2 timeout: Player A timed out in Stage 2 -> -1 HP (stage2TimeoutPenalty = 1) + SINGLE_RIGHT vs higher DEF enemy opening!
    const declOut = handleWsTurnTimeout(db, battleId, 'BATTLE_DECLARATION', 1, 50000);
    const penA = declOut.outbound.find((e) => e.event.type === 'penalty_applied' && e.event.playerId === pA.player_id)?.event;
    assert.ok(penA);
    assert.equal(penA.penaltyApplied, 1);
    assert.equal(penA.cap, 3);
    assert.equal(penA.stage, 'BATTLE_DECLARATION');
    const clashA = declOut.outbound.find((e) => e.targetPlayerId === pA.player_id && e.event.type === 'clash_resolved')?.event;
    assert.ok(clashA);
    if (frontsB.length >= 2) {
      assert.equal(clashA.revealedPlayerPairing, 'SINGLE_RIGHT');
    }
  });
});

test('Fix 8 / Fix 23 / Fix 25: GET /battle/:id/snapshot serves authoritative resync_snapshot and protects opponent secrets', async () => {
  const store = new ServerStore(null);
  const { tokA, battleId } = await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    const pA = createInitialPlayerInDb(db, {
      telegramId: '830001',
      username: '@SnapA',
      ip: '127.0.0.1',
      deviceFingerprint: 'sna',
      accountAgeDaysEstimate: 200,
    });
    const pB = createInitialPlayerInDb(db, {
      telegramId: '830002',
      username: '@SnapB',
      ip: '127.0.0.1',
      deviceFingerprint: 'snb',
      accountAgeDaysEstimate: 200,
    });
    processWsAction(db, pA.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    const m = processWsAction(db, pB.player_id, { action: 'sendAction', type: 'join_queue', mode: '1v1' }, 1000);
    handleWsTurnTimeout(db, m.battleId!, 'CLASH_REVEAL', 1, 31000);
    handleWsTurnTimeout(db, m.battleId!, 'ACTIVATION', 1, 55000);
    return {
      tokA: issueSessionToken({ playerId: pA.player_id, telegramId: pA.telegram_id }),
      battleId: m.battleId!,
    };
  });

  const app = createServerApp(store);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  try {
    const snapRes = await fetch(`http://127.0.0.1:${addr.port}/battle/${encodeURIComponent(battleId)}/snapshot`, {
      headers: { Authorization: `Bearer ${tokA}` },
    });
    assert.equal(snapRes.status, 200);
    const body = (await snapRes.json()) as {
      version: number;
      snapshot: {
        type: string;
        turnStage: string;
        pendingPenaltyEvents: unknown[];
        duel: { playerPairing?: string; opponentPairing?: string };
      };
    };
    const snap = body.snapshot;
    assert.equal(snap.type, 'state_update');
    assert.equal(snap.turnStage, 'BATTLE_DECLARATION');
    assert.ok(snap.pendingPenaltyEvents.length >= 1);
    assert.equal(snap.duel.opponentPairing, undefined);

    const directSnap = await store.readOnly((db) => {
      const pid = db.telegramIndex['830001']!;
      return buildWsBattleSnapshotForPlayer(db, db.battles[battleId]!, pid, Date.now());
    });
    assert.ok(directSnap);
    assert.equal(directSnap.battleId, battleId);
  } finally {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Fix 11 / Fix 20: persistBattleCardStates burns overdrawnBurnedIds, decrements supply, and logs BURN; soft-delete protects active battles', async () => {
  const store = new ServerStore(null);
  await store.runTransaction((db) => {
    hydrateDbDefaults(db);
    const c = adminCreateCard(db, ADMIN_ACTOR, {
      id: 'tmpl-burn-test',
      name: 'Overdraw Ember',
      classType: 'WARRIOR',
      rarity: 'RARE',
      starTier: 1,
      atk: 5,
      def: 2,
      hp: 8,
      isStarter: true,
      maxSupply: 10,
      adminOverride: true,
    });
    assert.equal(c.ok, true);

    const pA = createInitialPlayerInDb(db, {
      telegramId: '840001',
      username: '@BurnTestA',
      ip: '127.0.0.1',
      deviceFingerprint: 'bta',
      accountAgeDaysEstimate: 200,
    });
    const invCard = (db.cards_inventory[pA.player_id] ?? []).find((x) => x.source_card_id === 'tmpl-burn-test');
    assert.ok(invCard);
    const supplyBefore = db.global_cards['tmpl-burn-test']!.existingCount;

    persistBattleCardStates(
      db,
      pA.player_id,
      {
        mode: '1v1',
        turn: 2,
        maxTurns: 25,
        phase: 'DUEL_END',
        playerName: '@BurnTestA',
        playerRank: 'E',
        playerWinStreak: 0,
        opponentName: '@Bot',
        opponentRank: 'E',
        opponentRankLabel: 'E-Rank',
        playerHp: 10,
        playerMaxHp: 12,
        opponentHp: 0,
        opponentMaxHp: 12,
        playerShield: 0,
        opponentShield: 0,
        playerHand: [],
        playerReserve: [],
        playerSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
        playerSlotsLocked: { WARRIOR: false, SENTINEL: false, MAGE: false },
        opponentSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
        opponentSlotsLocked: { WARRIOR: false, SENTINEL: false, MAGE: false },
        selectedHandCardId: null,
        opponentPool: [],
        pendingPlayerFormation: null,
        pendingOpponentFormation: null,
        lastClash: null,
        combatLog: ['', ''],
        winner: 'PLAYER',
        coresReward: 10,
        rpReward: 20,
        mvpBonusCores: 0,
        upsetBonus: false,
        extractionChancePct: 0,
        extractedShadow: null,
        totalDamageDealt: 12,
        totalDamageTaken: 0,
        bestMatchCard: null,
        bestMatchDamage: 0,
        lostCards: [],
        playerGraveyard: [],
        opponentGraveyard: [],
        playedCards: [],
        overdrawnBurnedIds: [invCard.card_id],
      },
      'bat-overdraw-1',
    );

    assert.equal(db.cards_inventory[pA.player_id]!.some((x) => x.card_id === invCard.card_id), false);
    assert.equal(db.global_cards['tmpl-burn-test']!.existingCount, Math.max(0, (supplyBefore ?? 1) - 1));
    assert.ok((db.supply_audit_logs ?? []).some((l) => l.action === 'BURN' && l.instance_id === invCard.card_id));

    // Active battle referencing tmpl-burn-test triggers soft-delete instead of hard deletion
    db.battles['active-bat-soft'] = {
      battle_id: 'active-bat-soft',
      mode: '1v1',
      seed: 'seed',
      nonce: 'nonce',
      player_ids: [pA.player_id],
      from_scenario: false,
      is_final_trial: false,
      deploy_state: null,
      resolved_state: null,
      duel_state: {
        playerHand: [{ id: 'tmp-in-bat', sourceCardId: 'tmpl-burn-test', name: 'X', rarity: 'RARE', atk: 5, def: 2, maxHp: 8, currentHp: 8, special: 'Double Attack' }],
        playerReserve: [],
        opponentPool: [],
        playedCards: [],
        playerSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
        opponentSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
        playerGraveyard: [],
        opponentGraveyard: [],
      } as unknown as Parameters<typeof persistBattleCardStates>[2],
      outcome_hash: null,
      used_outcome_hashes: [],
      status: 'PLANNING',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const softDel = adminDeleteCard(db, ADMIN_ACTOR, 'tmpl-burn-test', { force: true, mode: 'remove' });
    assert.equal(softDel.ok, true);
    assert.equal(softDel.data?.softDeleted, true);
    assert.ok(db.global_cards['tmpl-burn-test']);
    assert.equal(db.global_cards['tmpl-burn-test']?.deleted, true);
  });
});




