import crypto from 'node:crypto';
import {
  EFFECT_TEMPLATES,
  adminAdjustPlayerResources,
  adminAscendPlayer,
  adminBanPlayer,
  adminCreateBot,
  adminCreateCard,
  adminCreateEffect,
  adminDeleteAllBots,
  adminDeleteAllCards,
  adminDeleteAllEffects,
  adminDeleteAllScenarios,
  adminDeleteAllSkills,
  adminDeleteAllStoreItems,
  adminDeleteBot,
  adminDeleteCard,
  adminDeleteEffect,
  adminDeleteScenario,
  adminDeleteStoreItem,
  adminEditBot,
  adminEditCard,
  adminEditEffect,
  adminFlagPlayer,
  adminForceEndBattle,
  adminGetAntiCheatLogsPage,
  adminGetAuditLogsPage,
  adminGetBotsPage,
  adminGetCardInstances,
  adminGetCardsPage,
  adminGetEffectsPage,
  adminGetPlayersPage,
  adminGetStoreItems,
  adminGiftPlayer,
  adminGiftStoreItem,
  adminListActiveBattles,
  adminResetDatabase,
  adminResetLeaderboard,
  adminResetPlayerSeasonRank,
  adminResetSeason,
  adminSetStorePrice,
  adminToggleScenario,
  adminToggleStoreItem,
  adminUnbanPlayer,
  adminUpdateGameConfig,
  adminUpdatePackConfig,
  adminUpdateSeason,
  adminUpsertScenario,
  adminUpsertStoreItem,
  adminWipePlayer,
  appendAdminAuditLog,
  buildEconomyReport,
  buildPlayerReport,
  buildSeasonReport,
  createAntiCheatLog,
  getAdminSummary,
  getTelegramBotToken,
  getTelegramWebhookSecret,
  handleTelegramWebhookUpdate,
  hydrateDbDefaults,
  isAdminTelegramId,
  validateTelegramInitData,
} from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import {
  getClientIp,
  getHeader,
  jsonResponse,
  logLambdaError,
  parseEventBody,
  sanitizeErrorDetail,
  withErrorBoundary,
} from '../shared/http.mjs';

function isWebhookPayload(body) {
  return Boolean(
    body &&
      (body.message ||
        body.edited_message ||
        body.callback_query ||
        body.pre_checkout_query ||
        typeof body.update_id === 'number'),
  );
}

export function createAdminBotHandler(store = createLambdaStore()) {
  return withErrorBoundary('admin-bot', async (event) => {
    const parsed = parseEventBody(event);
    if (!parsed.ok) {
      return jsonResponse(400, { error: parsed.error });
    }
    const body = parsed.data;
    const ip = getClientIp(event);

    // 1. Telegram Bot Webhook flow (uses TELEGRAM_WEBHOOK_SECRET + ADMIN_TELEGRAM_IDS inside handleTelegramWebhookUpdate)
    if (isWebhookPayload(body) || getHeader(event, 'x-telegram-bot-api-secret-token')) {
      const expectedSecret = getTelegramWebhookSecret();
      if (expectedSecret) {
        const provided = getHeader(event, 'x-telegram-bot-api-secret-token') ?? '';
        const a = Buffer.from(provided, 'utf8');
        const b = Buffer.from(expectedSecret, 'utf8');
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          try {
            await store.runTransaction((db) => {
              hydrateDbDefaults(db);
              db.anticheat_logs.push(
                createAntiCheatLog({
                  player_id: 'webhook-unauthenticated',
                  telegram_id: 'webhook',
                  ip,
                  device_fingerprint: 'lambda-telegram-webhook',
                  event_type: 'INVALID_WEBHOOK_SECRET',
                  severity: 'HIGH',
                  details: 'Rejected Lambda webhook call with invalid or missing X-Telegram-Bot-Api-Secret-Token',
                }),
              );
            });
          } catch (auditErr) {
            logLambdaError('admin-bot:webhook-secret-audit', auditErr);
          }
          return jsonResponse(403, { error: 'Forbidden: Invalid webhook secret.' });
        }
      } else if (process.env.NODE_ENV !== 'test') {
        console.warn(JSON.stringify({ level: 'WARN', handler: 'admin-bot', message: 'TELEGRAM_WEBHOOK_SECRET is unset or shorter than 8 chars' }));
      }

      const sendLive =
        process.env.NODE_ENV !== 'test' &&
        body.__dryRun !== true &&
        Boolean(getTelegramBotToken());

      const normalizedUpdate =
        body.edited_message && !body.message
          ? { ...body, message: body.edited_message }
          : body;

      try {
        const result = await handleTelegramWebhookUpdate({
          store,
          update: normalizedUpdate,
          ip,
          sendToTelegramApi: sendLive,
        });
        return jsonResponse(200, result);
      } catch (err) {
        logLambdaError('admin-bot:webhook', err, {
          updateId: typeof body.update_id === 'number' ? body.update_id : undefined,
          hasMessage: Boolean(normalizedUpdate.message),
          hasCallbackQuery: Boolean(normalizedUpdate.callback_query),
        });
        const detail = sanitizeErrorDetail(err);
        const chatId =
          normalizedUpdate.callback_query?.message?.chat?.id ??
          normalizedUpdate.message?.chat?.id;
        const botToken = getTelegramBotToken();
        if (sendLive && botToken && chatId !== undefined) {
          try {
            await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: String(chatId),
                text: `Admin Bot error: ${detail.slice(0, 300)}`,
              }),
            });
          } catch (replyErr) {
            logLambdaError('admin-bot:webhook-error-reply', replyErr);
          }
        }
        return jsonResponse(500, { ok: false, error: 'Admin bot webhook failed', detail });
      }
    }

    // 2. Direct Secured Admin API Invocation (HMAC-SHA256 initData + ADMIN_TELEGRAM_IDS check)
    const botToken = getTelegramBotToken();
    const authHeader = getHeader(event, 'authorization');
    const rawInitData =
      getHeader(event, 'x-telegram-init-data') ||
      (authHeader && authHeader.startsWith('tma ') ? authHeader.slice(4).trim() : null) ||
      (typeof body.initData === 'string' ? body.initData.trim() : null);

    if (!botToken || !rawInitData) {
      try {
        await store.runTransaction((db) => {
          hydrateDbDefaults(db);
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: 'unauth-unknown',
              telegram_id: 'unknown',
              ip,
              device_fingerprint: 'lambda-admin-api',
              event_type: 'UNAUTHORIZED_ADMIN_API_ACCESS',
              severity: 'HIGH',
              details: !botToken ? 'TELEGRAM_BOT_TOKEN unset' : 'Missing Telegram initData',
            }),
          );
        });
      } catch (auditErr) {
        logLambdaError('admin-bot:unauth-audit', auditErr);
      }
      return jsonResponse(403, { error: 'Forbidden: Admin verification required.' });
    }

    const verified = validateTelegramInitData(rawInitData, botToken);
    if (!verified.ok || !isAdminTelegramId(verified.data.telegramId)) {
      const tgId = verified.ok ? verified.data.telegramId : 'invalid-hmac';
      try {
        await store.runTransaction((db) => {
          hydrateDbDefaults(db);
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: db.telegramIndex[tgId] ?? `unauth-${tgId}`,
              telegram_id: tgId,
              ip,
              device_fingerprint: 'lambda-admin-api',
              event_type: 'UNAUTHORIZED_ADMIN_API_ACCESS',
              severity: 'HIGH',
              details: verified.ok ? 'telegram_id not in ADMIN_TELEGRAM_IDS' : verified.reason,
            }),
          );
        });
      } catch (auditErr) {
        logLambdaError('admin-bot:unauth-audit', auditErr);
      }
      return jsonResponse(403, { error: 'Forbidden: Admin verification required.' });
    }

    const actor = { adminId: verified.data.telegramId, ip, source: 'api' };
    const action = String(body.action || 'summary');

    if (action === 'summary') {
      const data = await store.readOnly((db) => getAdminSummary(db));
      return jsonResponse(200, data);
    }
    if (action === 'effect-templates') {
      return jsonResponse(200, { templates: EFFECT_TEMPLATES });
    }
    if (action === 'create-effect') {
      const out = await store.runTransaction((db) => adminCreateEffect(db, actor, body.payload ?? body));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'create-card') {
      const out = await store.runTransaction((db) => adminCreateCard(db, actor, body.payload ?? body));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'cards') {
      const page = Number.parseInt(String(body.page ?? '1'), 10) || 1;
      const pageSize = Number.parseInt(String(body.pageSize ?? '10'), 10) || 10;
      const data = await store.readOnly((db) => adminGetCardsPage(db, page, pageSize));
      return jsonResponse(200, data);
    }
    if (action === 'card-instances') {
      const data = await store.readOnly((db) => adminGetCardInstances(db, String(body.cardId ?? '')));
      return jsonResponse(200, data);
    }
    if (action === 'effects') {
      const page = Number.parseInt(String(body.page ?? '1'), 10) || 1;
      const pageSize = Number.parseInt(String(body.pageSize ?? '10'), 10) || 10;
      const data = await store.readOnly((db) => adminGetEffectsPage(db, page, pageSize));
      return jsonResponse(200, data);
    }
    if (action === 'edit-effect') {
      const out = await store.runTransaction((db) =>
        adminEditEffect(db, actor, String(body.effectId ?? ''), body.updates ?? body),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-effect') {
      const out = await store.runTransaction((db) =>
        adminDeleteEffect(db, actor, String(body.effectId ?? ''), {
          mode: body.mode === 'reassign' || body.mode === 'remove' ? body.mode : undefined,
          reassignEffectId: typeof body.reassignEffectId === 'string' ? body.reassignEffectId : undefined,
          force: Boolean(body.force),
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error, ...(out.data ?? {}) });
    }
    if (action === 'edit-card') {
      const out = await store.runTransaction((db) =>
        adminEditCard(db, actor, String(body.cardId ?? ''), body.updates ?? body),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-card') {
      const out = await store.runTransaction((db) =>
        adminDeleteCard(db, actor, String(body.cardId ?? ''), {
          mode: body.mode === 'convert_cores' || body.mode === 'remove' ? body.mode : undefined,
          force: Boolean(body.force),
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error, ...(out.data ?? {}) });
    }
    if (action === 'players') {
      const page = Number.parseInt(String(body.page ?? '1'), 10) || 1;
      const pageSize = Number.parseInt(String(body.pageSize ?? '20'), 10) || 20;
      const data = await store.readOnly((db) => adminGetPlayersPage(db, page, pageSize));
      return jsonResponse(200, data);
    }
    if (action === 'adjust-player') {
      const payload = body.payload ?? body;
      const out = await store.runTransaction((db) =>
        adminAdjustPlayerResources(db, actor, {
          telegramId: String(payload.telegramId ?? ''),
          coresDelta: payload.coresDelta !== undefined ? Number(payload.coresDelta) : undefined,
          rpDelta: payload.rpDelta !== undefined ? Number(payload.rpDelta) : undefined,
          starsDelta: payload.starsDelta !== undefined ? Number(payload.starsDelta) : undefined,
          cores: payload.cores !== undefined ? Number(payload.cores) : undefined,
          rp: payload.rp !== undefined ? Number(payload.rp) : undefined,
          reason: typeof payload.reason === 'string' ? payload.reason : undefined,
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'flag-player') {
      const out = await store.runTransaction((db) =>
        adminFlagPlayer(
          db,
          actor,
          String(body.telegramId ?? ''),
          body.flagged !== false,
          typeof body.reason === 'string' ? body.reason : undefined,
        ),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'reset-player-rank') {
      const out = await store.runTransaction((db) =>
        adminResetPlayerSeasonRank(db, actor, String(body.telegramId ?? ''), String(body.confirmationPhrase ?? '')),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'wipe-player') {
      const out = await store.runTransaction((db) =>
        adminWipePlayer(
          db,
          actor,
          String(body.telegramId ?? ''),
          String(body.confirmationPhrase ?? ''),
          String(body.secondConfirmationPhrase ?? ''),
        ),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'bots') {
      const page = Number.parseInt(String(body.page ?? '1'), 10) || 1;
      const pageSize = Number.parseInt(String(body.pageSize ?? '20'), 10) || 20;
      const data = await store.readOnly((db) => adminGetBotsPage(db, page, pageSize));
      return jsonResponse(200, data);
    }
    if (action === 'create-bot') {
      const out = await store.runTransaction((db) => adminCreateBot(db, actor, body.payload ?? body));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'edit-bot') {
      const out = await store.runTransaction((db) =>
        adminEditBot(db, actor, String(body.botId ?? ''), body.updates ?? body),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-bot') {
      const out = await store.runTransaction((db) => adminDeleteBot(db, actor, String(body.botId ?? '')));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'pack-config') {
      const out = await store.runTransaction((db) => adminUpdatePackConfig(db, actor, body.payload ?? body));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'update-game-config') {
      const out = await store.runTransaction((db) => adminUpdateGameConfig(db, actor, body.payload ?? body));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'set-store-price') {
      const out = await store.runTransaction((db) =>
        adminSetStorePrice(db, actor, {
          itemId: String(body.itemId ?? ''),
          stars: Number(body.stars),
          telegramId: typeof body.telegramId === 'string' ? body.telegramId : undefined,
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'gift-store-item') {
      const out = await store.runTransaction((db) =>
        adminGiftStoreItem(db, actor, {
          telegramId: String(body.telegramId ?? ''),
          itemId: String(body.itemId ?? 'living-card-art'),
          freeOfferOnly: Boolean(body.freeOfferOnly),
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'store-items') {
      const data = await store.readOnly((db) => adminGetStoreItems(db));
      return jsonResponse(200, data);
    }
    if (action === 'upsert-store-item') {
      const out = await store.runTransaction((db) => adminUpsertStoreItem(db, actor, body.payload ?? body));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'toggle-store-item') {
      const out = await store.runTransaction((db) =>
        adminToggleStoreItem(db, actor, String(body.itemId ?? ''), body.active !== false),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-store-item') {
      const out = await store.runTransaction((db) =>
        adminDeleteStoreItem(db, actor, String(body.itemId ?? '')),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'upsert-scenario') {
      const out = await store.runTransaction((db) => adminUpsertScenario(db, actor, body.payload ?? body));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'toggle-scenario') {
      const out = await store.runTransaction((db) =>
        adminToggleScenario(db, actor, String(body.scenarioId ?? ''), body.active !== false),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-scenario') {
      const out = await store.runTransaction((db) =>
        adminDeleteScenario(db, actor, String(body.scenarioId ?? '')),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-all-cards') {
      const out = await store.runTransaction((db) =>
        adminDeleteAllCards(db, actor, {
          confirm: Boolean(body.confirm),
          confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
          mode: body.mode === 'convert_cores' || body.mode === 'remove' ? body.mode : undefined,
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-all-effects') {
      const out = await store.runTransaction((db) =>
        adminDeleteAllEffects(db, actor, {
          confirm: Boolean(body.confirm),
          confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-all-skills') {
      const out = await store.runTransaction((db) =>
        adminDeleteAllSkills(db, actor, {
          confirm: Boolean(body.confirm),
          confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-all-bots') {
      const out = await store.runTransaction((db) =>
        adminDeleteAllBots(db, actor, {
          confirm: Boolean(body.confirm),
          confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-all-scenarios') {
      const out = await store.runTransaction((db) =>
        adminDeleteAllScenarios(db, actor, {
          confirm: Boolean(body.confirm),
          confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'delete-all-store-items') {
      const out = await store.runTransaction((db) =>
        adminDeleteAllStoreItems(db, actor, {
          confirm: Boolean(body.confirm),
          confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
        }),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'active-battles') {
      const page = Number.parseInt(String(body.page ?? '1'), 10) || 1;
      const pageSize = Number.parseInt(String(body.pageSize ?? '10'), 10) || 10;
      const data = await store.readOnly((db) => adminListActiveBattles(db, page, pageSize));
      return jsonResponse(200, data);
    }
    if (action === 'force-end-battle') {
      const out = await store.runTransaction((db) =>
        adminForceEndBattle(db, actor, String(body.battleId ?? ''), typeof body.reason === 'string' ? body.reason : undefined),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'gift') {
      const out = await store.runTransaction((db) => adminGiftPlayer(db, actor, body));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'ban') {
      const out = await store.runTransaction((db) =>
        adminBanPlayer(db, actor, String(body.telegramId ?? ''), String(body.reason ?? ''), String(body.confirmationPhrase ?? '')),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'unban') {
      const out = await store.runTransaction((db) => adminUnbanPlayer(db, actor, String(body.telegramId ?? '')));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'ascend') {
      const out = await store.runTransaction((db) =>
        adminAscendPlayer(db, actor, String(body.telegramId ?? ''), body.divineRank, String(body.confirmationPhrase ?? '')),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'update-season') {
      const out = await store.runTransaction((db) => adminUpdateSeason(db, actor, body));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'reset-season') {
      const out = await store.runTransaction((db) => adminResetSeason(db, actor, String(body.confirmationPhrase ?? '')));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'reset-leaderboard') {
      const out = await store.runTransaction((db) => adminResetLeaderboard(db, actor, String(body.confirmationPhrase ?? '')));
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'reset-db') {
      const out = await store.runTransaction((db) =>
        adminResetDatabase(db, store.getFilePath(), actor, String(body.confirmationPhrase ?? ''), String(body.secondConfirmationPhrase ?? '')),
      );
      return jsonResponse(out.status, out.ok ? out.data : { error: out.error });
    }
    if (action === 'report-player') {
      const r = await store.readOnly((db) => buildPlayerReport(db, String(body.telegramId ?? '')));
      return r ? jsonResponse(200, r) : jsonResponse(404, { error: 'Player not found.' });
    }
    if (action === 'report-season') {
      return jsonResponse(200, await store.readOnly((db) => buildSeasonReport(db)));
    }
    if (action === 'report-economy') {
      return jsonResponse(200, await store.readOnly((db) => buildEconomyReport(db)));
    }
    if (action === 'audit-logs') {
      const filters = {
        adminId: typeof body.adminId === 'string' ? body.adminId : undefined,
        action: typeof body.filterAction === 'string' ? body.filterAction : undefined,
        target: typeof body.target === 'string' ? body.target : undefined,
      };
      if (body.page !== undefined || filters.adminId || filters.action || filters.target) {
        const page = Number.parseInt(String(body.page ?? '1'), 10) || 1;
        const pageSize = Number.parseInt(String(body.pageSize ?? '20'), 10) || 20;
        const data = await store.readOnly((db) => adminGetAuditLogsPage(db, page, pageSize, filters));
        return jsonResponse(200, data);
      }
      const logs = await store.readOnly((db) => db.admin_audit_logs.slice(-200).reverse());
      return jsonResponse(200, { logs });
    }
    if (action === 'anticheat-logs') {
      const page = Number.parseInt(String(body.page ?? '1'), 10) || 1;
      const pageSize = Number.parseInt(String(body.pageSize ?? '20'), 10) || 20;
      const filters = {
        severity: typeof body.severity === 'string' ? body.severity : undefined,
        eventType: typeof body.eventType === 'string' ? body.eventType : undefined,
        telegramId: typeof body.telegramId === 'string' ? body.telegramId : undefined,
      };
      const data = await store.readOnly((db) => adminGetAntiCheatLogsPage(db, page, pageSize, filters));
      return jsonResponse(200, data);
    }
    if (action === 'delete-audit-logs') {
      await store.runTransaction((db) => {
        appendAdminAuditLog(db, {
          admin_id: actor.adminId,
          action: 'ATTEMPT_DELETE_AUDIT_LOGS',
          target: 'admin_audit_logs',
          payload: {},
          ip: actor.ip,
          result: 'REJECTED',
          details: 'admin_audit_logs is strictly append-only',
        });
      });
      return jsonResponse(403, { error: 'admin_audit_logs is strictly append-only.' });
    }

    return jsonResponse(400, { error: `Unknown admin action '${action}'.` });
  });
}

export const handler = createAdminBotHandler();
