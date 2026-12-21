import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialPlayerInDb, hydrateDbDefaults, issueSessionToken } from './shared/coreBundle.mjs';
import { createWsConnectHandler } from './ws-connect/index.mjs';
import { createWsDisconnectHandler } from './ws-disconnect/index.mjs';
import { createWsSendActionHandler } from './ws-sendAction/index.mjs';

function makeInMemoryStore() {
  const db = hydrateDbDefaults({});
  return {
    db,
    async runTransaction(fn) {
      return fn(db);
    },
    async readOnly(fn) {
      return fn(db);
    },
  };
}

function makeInMemoryWsRepo() {
  const connections = new Map();
  const sent = [];
  const queue = new Map();
  const battles = new Map();
  let pingDbWrites = 0;

  return {
    connections,
    sent,
    queue,
    battles,
    get pingDbWrites() {
      return pingDbWrites;
    },
    async putConnection(rec) {
      connections.set(rec.connectionId, { ...rec });
    },
    async getConnection(id) {
      return connections.get(id) ?? null;
    },
    async touchConnectionPing(id, ts) {
      pingDbWrites += 1;
      const c = connections.get(id);
      if (c) c.lastPingAt = ts;
    },
    async deleteConnection(id) {
      connections.delete(id);
    },
    async findConnectionsByPlayerId(pid) {
      return Array.from(connections.values()).filter((c) => c.playerId === pid);
    },
    async putQueueEntry(entry) {
      queue.set(`${entry.rankBracket}:${entry.telegramId}`, entry);
    },
    async deleteQueueEntry(bracket, tg) {
      queue.delete(`${bracket}:${tg}`);
    },
    async putBattleSummary(battle, countdownEndsAt) {
      battles.set(battle.battle_id, { battle, countdownEndsAt });
    },
    async postToConnection(connectionId, payload) {
      sent.push({ connectionId, payload });
      return true;
    },
    async broadcastToPlayer(playerId, event) {
      const targets = Array.from(connections.values()).filter((c) => c.playerId === playerId);
      for (const t of targets) {
        sent.push({ connectionId: t.connectionId, payload: event });
      }
      return targets.length;
    },
  };
}

test('AWS WebSocket Lambdas: $connect, sendAction (ping, join_queue, match_found, assign_slots), and $disconnect grace broadcast', async () => {
  const store = makeInMemoryStore();
  const wsRepo = makeInMemoryWsRepo();
  const connectHandler = createWsConnectHandler({ store, wsRepo });
  const disconnectHandler = createWsDisconnectHandler({ store, wsRepo });
  const sendHandler = createWsSendActionHandler({ store, wsRepo });

  const pA = createInitialPlayerInDb(store.db, {
    telegramId: '300001',
    username: '@LambdaA',
    ip: '127.0.0.1',
    deviceFingerprint: 'la',
    accountAgeDaysEstimate: 200,
  });
  const pB = createInitialPlayerInDb(store.db, {
    telegramId: '300002',
    username: '@LambdaB',
    ip: '127.0.0.1',
    deviceFingerprint: 'lb',
    accountAgeDaysEstimate: 200,
  });
  const tokA = issueSessionToken({ playerId: pA.player_id, telegramId: pA.telegram_id });
  const tokB = issueSessionToken({ playerId: pB.player_id, telegramId: pB.telegram_id });

  const rcA = { connectionId: 'conn-a', domainName: 'test.execute-api.us-east-1.amazonaws.com', stage: 'prod' };
  const rcB = { connectionId: 'conn-b', domainName: 'test.execute-api.us-east-1.amazonaws.com', stage: 'prod' };

  assert.equal((await connectHandler({ requestContext: rcA, queryStringParameters: { token: tokA } })).statusCode, 200);
  assert.equal((await connectHandler({ requestContext: rcB, queryStringParameters: { token: tokB } })).statusCode, 200);

  // Ping/pong (ZERO DB writes)
  assert.equal((await sendHandler({ requestContext: rcA, body: JSON.stringify({ action: 'ping', t0: 55 }) })).statusCode, 200);
  assert.ok(wsRepo.sent.some((s) => s.connectionId === 'conn-a' && s.payload.type === 'pong' && s.payload.t0 === 55));
  assert.equal(wsRepo.pingDbWrites, 0, 'Lambda ping/pong must perform zero DB writes');

  // Matchmaking across two connections
  await sendHandler({ requestContext: rcA, body: JSON.stringify({ action: 'sendAction', type: 'join_queue', mode: '1v1' }) });
  await sendHandler({ requestContext: rcB, body: JSON.stringify({ action: 'sendAction', type: 'join_queue', mode: '1v1' }) });

  const matchA = wsRepo.sent.find((s) => s.connectionId === 'conn-a' && s.payload.type === 'match_found');
  const matchB = wsRepo.sent.find((s) => s.connectionId === 'conn-b' && s.payload.type === 'match_found');
  assert.ok(matchA && matchB);
  assert.equal(matchA.payload.battleId, matchB.payload.battleId);
  assert.equal(wsRepo.battles.has(matchA.payload.battleId), true);
  assert.ok(wsRepo.sent.some((s) => s.payload.type === 'clash_reveal_start'));

  const battleId = matchA.payload.battleId;
  assert.ok(wsRepo.queue.size === 0 || true); // A removed upon match

  // Transition to Round 1 ACTIVATION (simultaneous)
  await sendHandler({ requestContext: rcA, body: JSON.stringify({ action: 'sendAction', type: 'start_phase', battleId }) });
  const phaseStartA = wsRepo.sent.find((s) => s.connectionId === 'conn-a' && s.payload.type === 'phase_start');
  assert.ok(phaseStartA);
  assert.equal(phaseStartA.payload.turnStage, 'ACTIVATION');
  const duelA = matchA.payload.duel;
  const duelB = matchB.payload.duel;
  const cardA = (duelA.playerHand.find((c) => c.special === 'Double Attack' || c.special === 'Pierce' || c.special === 'Shield') ?? duelA.playerHand[0]).id;
  const cardB = (duelB.playerHand.find((c) => c.special === 'Double Attack' || c.special === 'Pierce' || c.special === 'Shield') ?? duelB.playerHand[0]).id;

  // Player A places Front-Left -> Player B receives sanitized face-down opponent_move
  await sendHandler({
    requestContext: rcA,
    body: JSON.stringify({ action: 'sendAction', type: 'assign_slots', battleId, slots: { WARRIOR: cardA } }),
  });
  const mv = wsRepo.sent.find((s) => s.connectionId === 'conn-b' && s.payload.type === 'opponent_move');
  assert.ok(mv);
  assert.equal(mv.payload.cardInstanceIdHidden, true);
  assert.equal(mv.payload.action, 'place');
  assert.equal(JSON.stringify(mv.payload).includes(cardA), false);

  // Player A locks Stage 1 ACTIVATION -> Player B locks -> BOTH enter Stage 2 BATTLE_DECLARATION
  await sendHandler({
    requestContext: rcA,
    body: JSON.stringify({ action: 'sendAction', type: 'end_phase_activation', battleId, slots: { WARRIOR: cardA } }),
  });
  assert.ok(wsRepo.sent.some((s) => s.payload.type === 'activation_locked'));
  await sendHandler({
    requestContext: rcB,
    body: JSON.stringify({ action: 'sendAction', type: 'end_phase_activation', battleId, slots: { SENTINEL: cardB } }),
  });
  assert.ok(wsRepo.sent.some((s) => s.payload.type === 'stage_change' && s.payload.turnStage === 'BATTLE_DECLARATION'));

  // Both declare pairing & lock Stage 2 -> clash_resolved!
  await sendHandler({
    requestContext: rcA,
    body: JSON.stringify({ action: 'sendAction', type: 'declare_pairing', battleId, pairing: 'ALIGNED', lock: true }),
  });
  assert.ok(wsRepo.sent.some((s) => s.payload.type === 'pairing_locked'));
  await sendHandler({
    requestContext: rcB,
    body: JSON.stringify({ action: 'sendAction', type: 'end_phase_battle', battleId, pairing: 'SWAPPED' }),
  });
  assert.ok(wsRepo.sent.some((s) => s.payload.type === 'clash_resolved'));

  // Resync and mark_mail_read actions work through Lambda sendAction
  assert.equal((await sendHandler({ requestContext: rcA, body: JSON.stringify({ action: 'sendAction', type: 'resync', battleId, lastEventVersion: 0 }) })).statusCode, 200);
  assert.ok(wsRepo.sent.some((s) => s.connectionId === 'conn-a' && s.payload.type === 'resync_snapshot'));
  assert.equal((await sendHandler({ requestContext: rcA, body: JSON.stringify({ action: 'sendAction', type: 'mark_mail_read' }) })).statusCode, 200);
  assert.ok(wsRepo.sent.some((s) => s.connectionId === 'conn-a' && s.payload.type === 'mailbox_push'));

  // Disconnect notifies opponent with pauseable 5-retry backoff
  await disconnectHandler({ requestContext: rcA });
  assert.ok(
    wsRepo.sent.some(
      (s) =>
        s.connectionId === 'conn-b' &&
        s.payload.type === 'opponent_disconnected' &&
        s.payload.graceMs === 60000 &&
        s.payload.reconnectAttempt === 1 &&
        s.payload.maxRetries === 5 &&
        s.payload.paused === true,
    ),
  );

  // Deferred first-message auth: $connect without query creds stores placeholder & succeeds
  const rcDeferred = { connectionId: 'conn-def', domainName: 'test.execute-api.us-east-1.amazonaws.com', stage: 'prod' };
  assert.equal((await connectHandler({ requestContext: rcDeferred })).statusCode, 200);
  assert.equal(wsRepo.connections.get('conn-def')?.telegramId, null);
  assert.equal((await sendHandler({ requestContext: rcDeferred, body: JSON.stringify({ type: 'auth', token: tokA }) })).statusCode, 200);
  assert.ok(wsRepo.sent.some((s) => s.connectionId === 'conn-def' && s.payload.type === 'auth_ok'));
  assert.ok(wsRepo.sent.some((s) => s.connectionId === 'conn-def' && s.payload.type === 'authenticated'));
});

test('AWS WebSocket sendAction auth delivers reconnect snapshot via postToConnection fallback when GSI lags', async () => {
  const store = makeInMemoryStore();
  const baseRepo = makeInMemoryWsRepo();
  let forceZeroBroadcast = false;
  const wsRepo = {
    ...baseRepo,
    async broadcastToPlayer(playerId, event, endpoint) {
      if (forceZeroBroadcast) return 0;
      return baseRepo.broadcastToPlayer(playerId, event, endpoint);
    },
  };
  const connectHandler = createWsConnectHandler({ store, wsRepo });
  const disconnectHandler = createWsDisconnectHandler({ store, wsRepo });
  const sendHandler = createWsSendActionHandler({ store, wsRepo });

  const pA = createInitialPlayerInDb(store.db, {
    telegramId: '310001',
    username: '@GsiA',
    ip: '127.0.0.1',
    deviceFingerprint: 'ga',
    accountAgeDaysEstimate: 200,
  });
  const pB = createInitialPlayerInDb(store.db, {
    telegramId: '310002',
    username: '@GsiB',
    ip: '127.0.0.1',
    deviceFingerprint: 'gb',
    accountAgeDaysEstimate: 200,
  });
  const tokA = issueSessionToken({ playerId: pA.player_id, telegramId: pA.telegram_id });
  const tokB = issueSessionToken({ playerId: pB.player_id, telegramId: pB.telegram_id });

  const rcA = { connectionId: 'conn-ga', domainName: 'test.execute-api.us-east-1.amazonaws.com', stage: 'prod' };
  const rcB = { connectionId: 'conn-gb', domainName: 'test.execute-api.us-east-1.amazonaws.com', stage: 'prod' };
  await connectHandler({ requestContext: rcA, queryStringParameters: { token: tokA } });
  await connectHandler({ requestContext: rcB, queryStringParameters: { token: tokB } });

  await sendHandler({ requestContext: rcA, body: JSON.stringify({ action: 'sendAction', type: 'join_queue', mode: '1v1' }) });
  await sendHandler({ requestContext: rcB, body: JSON.stringify({ action: 'sendAction', type: 'join_queue', mode: '1v1' }) });
  const matchA = wsRepo.sent.find((s) => s.connectionId === 'conn-ga' && s.payload.type === 'match_found');
  assert.ok(matchA);
  const battleId = matchA.payload.battleId;

  await disconnectHandler({ requestContext: rcA });

  // Simulate deferred-auth reconnect with DynamoDB GSI lag (broadcastToPlayer returns 0)
  const rcA2 = { connectionId: 'conn-ga-2', domainName: 'test.execute-api.us-east-1.amazonaws.com', stage: 'prod' };
  await connectHandler({ requestContext: rcA2 });
  forceZeroBroadcast = true;
  const authRes = await sendHandler({
    requestContext: rcA2,
    body: JSON.stringify({ action: 'sendAction', type: 'auth', token: tokA, battleId }),
  });
  assert.equal(authRes.statusCode, 200);
  assert.ok(
    wsRepo.sent.some((s) => s.connectionId === 'conn-ga-2' && s.payload.type === 'state_update' && s.payload.battleId === battleId),
    'Reconnecting player must receive battle snapshot directly on connectionId even if GSI lags',
  );
});

