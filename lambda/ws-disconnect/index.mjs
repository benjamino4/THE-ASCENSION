import { handleWsDisconnectForPlayer } from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import { WsConnectionRepository, resolveWsEndpoint } from '../shared/wsManager.mjs';

export function createWsDisconnectHandler({
  store = createLambdaStore(),
  wsRepo = new WsConnectionRepository(),
} = {}) {
  return async (event) => {
    const connectionId = event?.requestContext?.connectionId;
    if (!connectionId) {
      return { statusCode: 200, body: 'OK' };
    }

    const conn = await wsRepo.getConnection(connectionId);
    await wsRepo.deleteConnection(connectionId);

    if (conn?.playerId) {
      const remaining = await wsRepo.findConnectionsByPlayerId(conn.playerId);
      const hasOther = remaining.some((r) => r?.connectionId && r.connectionId !== connectionId);
      if (!hasOther) {
        const endpoint = resolveWsEndpoint(event);
        const nowMs = Date.now();
        const { discRes, battleSummaries } = await store.runTransaction((db) => {
          const out = handleWsDisconnectForPlayer(db, String(conn.playerId), nowMs);
          const summaries = (out?.outbound ?? [])
            .map((env) => env?.event?.battleId)
            .filter(Boolean)
            .map((bid) => db.battles?.[bid])
            .filter(Boolean)
            .map((b) => ({ ...b }));
          return { discRes: out, battleSummaries: summaries };
        });
        for (const summary of battleSummaries) {
          if (typeof wsRepo.putBattleSummary === 'function') {
            await wsRepo.putBattleSummary(summary, summary.deploy_state?.pvp?.countdown_ends_at ?? nowMs + 60_000, nowMs).catch(() => {});
          }
        }
        const outbound = Array.isArray(discRes) ? discRes : (discRes?.outbound ?? []);
        for (const env of outbound) {
          if (typeof wsRepo.putEvent === 'function' && env.event?.eventVersion) {
            await wsRepo.putEvent({
              channel: env.event.battleId ? 'BATTLE' : 'PERSONAL',
              version: Number(env.event.eventVersion),
              eventId: env.event.eventId,
              targetPlayerId: env.targetPlayerId,
              battleId: env.event.battleId,
              event: env.event,
              nowMs,
            }).catch(() => {});
          }
          await wsRepo.broadcastToPlayer(env.targetPlayerId, env.event, endpoint);
        }
      }
    }

    return { statusCode: 200, body: 'OK' };
  };
}

export const handler = createWsDisconnectHandler();
