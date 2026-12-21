import {
  WS_CONSTANTS,
  createInitialPlayerInDb,
  getRankBracket,
  getTelegramBotToken,
  handleWsReconnectForPlayer,
  hydrateDbDefaults,
  processWsAction,
  validateTelegramInitData,
  verifySessionToken,
} from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import { WsConnectionRepository, resolveWsEndpoint } from '../shared/wsManager.mjs';

export function createWsSendActionHandler({
  store = createLambdaStore(),
  wsRepo = new WsConnectionRepository(),
} = {}) {
  return async (event) => {
    const connectionId = event?.requestContext?.connectionId;
    if (!connectionId) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing connectionId.' }) };
    }
    const endpoint = resolveWsEndpoint(event);

    let msg;
    try {
      msg = typeof event.body === 'string' ? JSON.parse(event.body) : (event.body ?? {});
    } catch {
      await wsRepo.postToConnection(connectionId, { type: 'error', code: 'BAD_JSON', message: 'Invalid JSON body.' }, endpoint);
      return { statusCode: 400, body: 'Bad JSON' };
    }

    const rawKind = String(msg?.action ?? '').trim();
    const kind = rawKind && rawKind !== 'sendAction' ? rawKind : String(msg?.type ?? '').trim();

    // Fast-path ping/pong: ZERO DB writes and ZERO logging
    if (kind === 'ping') {
      const nowMs = Date.now();
      await wsRepo.postToConnection(
        connectionId,
        { type: 'pong', t0: typeof msg.t0 === 'number' ? msg.t0 : 0, serverTs: nowMs },
        endpoint,
      );
      return { statusCode: 200, body: 'OK' };
    }

    // First-message auth support
    if (kind === 'auth') {
      const token = typeof msg.token === 'string' ? msg.token.trim() : '';
      const initData = typeof msg.initData === 'string' ? msg.initData.trim() : '';
      const battleId = typeof msg.battleId === 'string' && msg.battleId.trim() ? msg.battleId.trim() : null;
      const botToken = getTelegramBotToken();
      let playerId = null;
      let telegramId = null;
      let username = null;

      if (initData && botToken) {
        const verified = validateTelegramInitData(initData, botToken);
        if (verified.ok) {
          const rec = await store.runTransaction((db) => {
            hydrateDbDefaults(db);
            return createInitialPlayerInDb(db, {
              telegramId: verified.data.telegramId,
              username: verified.data.username,
              avatarUrl: verified.data.photoUrl ?? null,
              ip: event?.requestContext?.identity?.sourceIp || 'ws',
              deviceFingerprint: 'ws-auth',
              accountAgeDaysEstimate: verified.data.accountAgeDaysEstimate,
            });
          });
          if (rec.banned) {
            await wsRepo.postToConnection(connectionId, { type: 'error', code: 'BANNED', message: 'Account is banned.' }, endpoint);
            return { statusCode: 403, body: 'Banned' };
          }
          playerId = rec.player_id;
          telegramId = rec.telegram_id;
          username = rec.username;
        }
      }

      if (!playerId && token) {
        const verified = verifySessionToken(token);
        if (verified.ok && (!botToken || !verified.payload.isPreview)) {
          const candidateId = verified.payload.sub;
          const rec = await store.readOnly((db) => db.players?.[candidateId] ?? null);
          if (!rec || rec.banned) {
            await wsRepo.postToConnection(connectionId, { type: 'error', code: 'UNAUTHORIZED', message: 'Invalid or banned session.' }, endpoint);
            return { statusCode: 401, body: 'Unauthorized' };
          }
          playerId = candidateId;
          telegramId = verified.payload.tgId;
          username = rec.username;
        }
      }

      if (!playerId || !telegramId) {
        await wsRepo.postToConnection(connectionId, { type: 'error', code: 'AUTH_REQUIRED', message: 'Authentication failed.' }, endpoint);
        return { statusCode: 401, body: 'Unauthorized' };
      }

      await wsRepo.putConnection({ connectionId, telegramId, playerId, battleId, role: 'PLAYER' });
      await wsRepo.postToConnection(
        connectionId,
        {
          type: 'authenticated',
          ok: true,
          connectionId,
          playerId,
          telegramId,
          username,
          serverNowMs: Date.now(),
          disconnectGraceMs: WS_CONSTANTS.DISCONNECT_GRACE_MS,
        },
        endpoint,
      );
      await wsRepo.postToConnection(
        connectionId,
        {
          type: 'auth_ok',
          connectionId,
          playerId,
          telegramId,
          username,
          serverNowMs: Date.now(),
        },
        endpoint,
      );

      const reconnectNowMs = Date.now();
      const { reconnectRes, battleSummaries } = await store.runTransaction((db) => {
        const out = handleWsReconnectForPlayer(db, playerId, typeof msg.battleId === 'string' ? msg.battleId : undefined, reconnectNowMs);
        const outList = Array.isArray(out) ? out : (out?.outbound ?? []);
        const summaries = outList
          .map((env) => env?.event?.battleId)
          .filter(Boolean)
          .map((bid) => db.battles?.[bid])
          .filter(Boolean)
          .map((b) => ({ ...b }));
        return { reconnectRes: out, battleSummaries: summaries };
      });
      for (const summary of battleSummaries) {
        if (typeof wsRepo.putBattleSummary === 'function') {
          await wsRepo.putBattleSummary(summary, summary.deploy_state?.pvp?.countdown_ends_at ?? reconnectNowMs + WS_CONSTANTS.CLASH_REVEAL_MS, reconnectNowMs).catch(() => {});
        }
      }
      const reconnectEvents = Array.isArray(reconnectRes) ? reconnectRes : (reconnectRes?.outbound ?? []);
      for (const env of reconnectEvents) {
        if (typeof wsRepo.putEvent === 'function' && env.event?.eventVersion) {
          await wsRepo.putEvent({
            channel: env.event.battleId ? 'BATTLE' : 'PERSONAL',
            version: Number(env.event.eventVersion),
            eventId: env.event.eventId,
            targetPlayerId: env.targetPlayerId,
            battleId: env.event.battleId ?? null,
            event: env.event,
            nowMs: reconnectNowMs,
          }).catch(() => {});
        }
        if (env.targetPlayerId === playerId) {
          const sent = await wsRepo.broadcastToPlayer(playerId, env.event, endpoint);
          if (sent === 0) {
            await wsRepo.postToConnection(connectionId, env.event, endpoint);
          }
        } else {
          await wsRepo.broadcastToPlayer(env.targetPlayerId, env.event, endpoint);
        }
      }
      return { statusCode: 200, body: 'OK' };
    }

    const conn = await wsRepo.getConnection(connectionId);
    if (!conn?.playerId) {
      await wsRepo.postToConnection(connectionId, { type: 'error', code: 'UNAUTHENTICATED', message: 'Authenticate before sending actions.' }, endpoint);
      return { statusCode: 401, body: 'Unauthenticated' };
    }

    const playerId = String(conn.playerId);
    const nowMs = Date.now();

    const { result, battleSummary, playerMeta } = await store.runTransaction((db) => {
      const actionRes = processWsAction(db, playerId, msg, nowMs);
      const b = actionRes.battleId ? db.battles?.[actionRes.battleId] : null;
      const p = db.players?.[playerId];
      return {
        result: actionRes,
        battleSummary: b ? { ...b } : null,
        playerMeta: p ? { telegramId: p.telegram_id, rank: p.rank, rp: p.rp } : null,
      };
    });

    if (kind === 'join_queue' && playerMeta) {
      const bracket = getRankBracket(playerMeta.rank);
      if (result.battleId) {
        await wsRepo.deleteQueueEntry(bracket, playerMeta.telegramId).catch(() => {});
      } else {
        await wsRepo.putQueueEntry({
          rankBracket: bracket,
          telegramId: playerMeta.telegramId,
          playerId,
          rp: playerMeta.rp,
          rank: playerMeta.rank,
          connectionId,
          nowMs,
        }).catch(() => {});
      }
    } else if (kind === 'cancel_queue' && playerMeta) {
      await wsRepo.deleteQueueEntry(getRankBracket(playerMeta.rank), playerMeta.telegramId).catch(() => {});
    }

    if (battleSummary) {
      await wsRepo.putBattleSummary(battleSummary, battleSummary.deploy_state?.pvp?.countdown_ends_at ?? nowMs + WS_CONSTANTS.CLASH_REVEAL_MS, nowMs).catch(() => {});
    }

    for (const env of result.outbound) {
      if (typeof wsRepo.putEvent === 'function' && env.event?.eventVersion) {
        await wsRepo.putEvent({
          channel: env.event.type === 'live_feed' || env.event.type === 'admin_broadcast' ? 'GLOBAL' : (result.battleId ? 'BATTLE' : 'PERSONAL'),
          version: Number(env.event.eventVersion),
          eventId: env.event.eventId,
          targetPlayerId: env.targetPlayerId,
          battleId: result.battleId,
          event: env.event,
          nowMs,
        }).catch(() => {});
      }
      if (env.targetPlayerId === playerId) {
        const sent = await wsRepo.broadcastToPlayer(playerId, env.event, endpoint);
        if (sent === 0) {
          await wsRepo.postToConnection(connectionId, env.event, endpoint);
        }
      } else {
        await wsRepo.broadcastToPlayer(env.targetPlayerId, env.event, endpoint);
      }
    }

    return { statusCode: result.ok ? 200 : 400, body: 'OK' };
  };
}

export const handler = createWsSendActionHandler();
