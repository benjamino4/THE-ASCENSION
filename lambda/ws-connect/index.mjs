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
      }).catch(() => {});
      return { statusCode: 200, body: 'OK' };
    }

    if (token) {
      const check = verifySessionToken(token);
      if (!check.ok) {
        return { statusCode: 401, body: JSON.stringify({ error: check.reason }) };
      }
      await wsRepo.putConnection({
        connectionId,
        telegramId: check.payload.tgId,
        playerId: check.payload.sub,
        battleId,
        role: 'PLAYER',
      });
      return { statusCode: 200, body: 'OK' };
    }

    const botToken = getTelegramBotToken();
    if (!botToken) {
      return { statusCode: 503, body: JSON.stringify({ error: 'Telegram bot token not configured.' }) };
    }
    const verified = validateTelegramInitData(initData, botToken);
    if (!verified.ok) {
      return { statusCode: 401, body: JSON.stringify({ error: verified.reason }) };
    }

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
  };
}

export const handler = createWsConnectHandler();
