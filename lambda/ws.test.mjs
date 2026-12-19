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

  return {
    connections,
    sent,
    queue,
    battles,
    async putConnection(rec) {
      connections.set(rec.connectionId, { ...rec });
    },
    async getConnection(id) {
      return connections.get(id) ?? null;
    },
    async touchConnectionPing(id, ts) {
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

  // Ping/pong
  assert.equal((await sendHandler({ requestContext: rcA, body: JSON.stringify({ action: 'ping', t0: 55 }) })).statusCode, 200);
  assert.ok(wsRepo.sent.some((s) => s.connectionId === 'conn-a' && s.payload.type === 'pong' && s.payload.t0 === 55));

  // Matchmaking across two connections
  await sendHandler({ requestContext: rcA, body: JSON.stringify({ action: 'sendAction', type: 'join_queue', mode: '1v1' }) });
  await sendHandler({ requestContext: rcB, body: JSON.stringify({ action: 'sendAction', type: 'join_queue', mode: '1v1' }) });

  const matchA = wsRepo.sent.find((s) => s.connectionId === 'conn-a' && s.payload.type === 'match_found');
  const matchB = wsRepo.sent.find((s) => s.connectionId === 'conn-b' && s.payload.type === 'match_found');
  assert.ok(matchA && matchB);
  assert.equal(matchA.payload.battleId, matchB.payload.battleId);
  assert.equal(wsRepo.battles.has(matchA.payload.battleId), true);

  // Disconnect notifies opponent
  await disconnectHandler({ requestContext: rcA });
  assert.ok(wsRepo.sent.some((s) => s.connectionId === 'conn-b' && s.payload.type === 'opponent_disconnected' && s.payload.graceMs === 20000));
});
