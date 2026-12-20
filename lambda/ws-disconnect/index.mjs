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
        const discRes = await store.runTransaction((db) =>
          handleWsDisconnectForPlayer(db, String(conn.playerId), Date.now()),
        );
        const outbound = Array.isArray(discRes) ? discRes : (discRes?.outbound ?? []);
        for (const env of outbound) {
          await wsRepo.broadcastToPlayer(env.targetPlayerId, env.event, endpoint);
        }
      }
    }

    return { statusCode: 200, body: 'OK' };
  };
}

export const handler = createWsDisconnectHandler();
