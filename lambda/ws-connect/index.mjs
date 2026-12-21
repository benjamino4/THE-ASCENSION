import {
  createInitialPlayerInDb,
  getTelegramBotToken,
  hydrateDbDefaults,
  validateTelegramInitData,
  verifySessionToken,
} from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import { WsConnectionRepository } from '../shared/wsManager.mjs';

export function createWsConnectHandler({
  store = createLambdaStore(),
  wsRepo = new WsConnectionRepository(),
} = {}) {
  return async (event) => {
    const connectionId = event?.requestContext?.connectionId;
    if (!connectionId) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing connectionId.' }) };
    }

    const qs = event?.queryStringParameters ?? {};
    const token = typeof qs.token === 'string' ? qs.token.trim() : '';
    const initData = typeof qs.initData === 'string' ? qs.initData.trim() : '';
    const battleId = typeof qs.battleId === 'string' ? qs.battleId.trim() || null : null;

    if (!token && !initData) {
      // Allow socket to connect and send { type: 'auth', initData/token } as its first message.
      await wsRepo.putConnection({
        connectionId,
        telegramId: null,
        playerId: null,
        battleId,
        role: 'PENDING',
      }).catch((err) => {
        console.error(JSON.stringify({ level: 'ERROR', source: 'ws-connect', op: 'putPending', connectionId, message: err?.message || String(err) }));
      });
      return { statusCode: 200, body: 'OK' };
    }

    if (token) {
      const check = verifySessionToken(token);
      const botToken = getTelegramBotToken();
      if (check.ok && (!botToken || !check.payload.isPreview)) {
        await wsRepo.putConnection({
          connectionId,
          telegramId: check.payload.tgId,
          playerId: check.payload.sub,
          battleId,
          role: 'PLAYER',
        });
        return { statusCode: 200, body: 'OK' };
      }
    }

    if (initData) {
      const botToken = getTelegramBotToken();
      if (botToken) {
        const verified = validateTelegramInitData(initData, botToken);
        if (verified.ok) {
          const player = await store.runTransaction((db) => {
            hydrateDbDefaults(db);
            return createInitialPlayerInDb(db, {
              telegramId: verified.data.telegramId,
              username: verified.data.username,
              avatarUrl: verified.data.photoUrl ?? null,
              ip: event?.requestContext?.identity?.sourceIp || 'ws',
              deviceFingerprint: 'ws-api-gateway',
              accountAgeDaysEstimate: verified.data.accountAgeDaysEstimate,
            });
          });

          if (player.banned) {
            return { statusCode: 403, body: JSON.stringify({ error: 'Account is banned.' }) };
          }

          await wsRepo.putConnection({
            connectionId,
            telegramId: player.telegram_id,
            playerId: player.player_id,
            battleId,
            role: 'PLAYER',
          });
          return { statusCode: 200, body: 'OK' };
        }
      }
    }

    // Store connectionId as PENDING so client can authenticate via first { type: 'auth', initData } frame
    await wsRepo.putConnection({
      connectionId,
      telegramId: null,
      playerId: null,
      battleId,
      role: 'PENDING',
    }).catch((err) => {
      console.error(JSON.stringify({ level: 'ERROR', source: 'ws-connect', op: 'putPendingFallback', connectionId, message: err?.message || String(err) }));
    });

    return { statusCode: 200, body: 'OK' };
  };
}

export const handler = createWsConnectHandler();
