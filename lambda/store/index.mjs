import crypto from 'node:crypto';
import {
  applyStoreUnlockToPlayerRecord,
  buildPlayerStoreCatalog,
  createInitialPlayerInDb,
  ensureStoreConfig,
  getTelegramBotToken,
  hydrateDbDefaults,
  toClientPlayerState,
  validateTelegramInitData,
  verifySessionToken,
} from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import { getClientIp, getHeader, jsonResponse, logLambdaError, parseEventBody, withErrorBoundary } from '../shared/http.mjs';

function resolvePathAndMethod(event, body) {
  const rawMethod =
    event?.requestContext?.http?.method ||
    event?.httpMethod ||
    (body && typeof body.method === 'string' ? body.method : 'POST');
  const method = String(rawMethod).toUpperCase();
  const rawPath =
    event?.rawPath ||
    event?.path ||
    event?.requestContext?.http?.path ||
    '';
  const action =
    typeof body?.action === 'string'
      ? body.action
      : rawPath.endsWith('/store/catalog') || method === 'GET'
        ? 'catalog'
        : rawPath.endsWith('/store/verify-stars') || rawPath.endsWith('/store/confirm-purchase')
          ? 'verify-stars'
          : 'star-invoice';
  return { method, rawPath, action };
}

async function resolveCallerIdentity(event, body, store) {
  const botToken = getTelegramBotToken();
  const rawInitData =
    getHeader(event, 'x-telegram-init-data') ||
    (() => {
      const auth = getHeader(event, 'authorization');
      return auth && auth.startsWith('tma ') ? auth.slice(4).trim() : null;
    })() ||
    (typeof body?.initData === 'string' ? body.initData.trim() : null);
  const authHeader = getHeader(event, 'authorization');
  const bearer = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const ip = getClientIp(event);

  if (rawInitData) {
    if (!botToken) return { ok: false, status: 503, error: 'TELEGRAM_BOT_TOKEN not configured.' };
    const verified = validateTelegramInitData(rawInitData, botToken);
    if (!verified.ok) return { ok: false, status: 401, error: verified.reason };
    const out = await store.runTransaction((db) => {
      const existingPid = db.telegramIndex[verified.data.telegramId];
      const player = existingPid
        ? db.players[existingPid]
        : createInitialPlayerInDb(db, {
            telegramId: verified.data.telegramId,
            username: verified.data.username,
            ip,
            deviceFingerprint: 'lambda-store',
            accountAgeDaysEstimate: verified.data.accountAgeDaysEstimate,
          });
      if (!player) return { ok: false, status: 404, error: 'Player not found.' };
      if (player.banned) return { ok: false, status: 403, error: `Account banned: ${player.ban_reason ?? 'Admin enforcement'}` };
      return { ok: true, playerId: player.player_id, telegramId: player.telegram_id };
    });
    return out;
  }

  if (bearer) {
    const session = verifySessionToken(bearer);
    if (!session.ok) return { ok: false, status: 401, error: session.reason };
    if (botToken && session.payload.isPreview) {
      return { ok: false, status: 401, error: 'Telegram WebApp initData session required.' };
    }
    return store.readOnly((db) => {
      const player = db.players[session.payload.sub];
      if (!player) return { ok: false, status: 401, error: 'Account not found.' };
      if (player.banned) return { ok: false, status: 403, error: `Account banned: ${player.ban_reason ?? 'Admin enforcement'}` };
      return { ok: true, playerId: player.player_id, telegramId: player.telegram_id };
    });
  }

  return { ok: false, status: 401, error: 'Authentication required (Telegram initData or Bearer session).' };
}

export function createStoreHandler(store = createLambdaStore()) {
  return withErrorBoundary('store', async (event) => {
    const hasBody = event?.body !== undefined && event?.body !== null && String(event.body).trim() !== '';
    const parsed = hasBody ? parseEventBody(event) : { ok: true, data: {} };
    if (!parsed.ok) {
      return jsonResponse(400, { error: parsed.error });
    }
    const body = parsed.data || {};
    const { action } = resolvePathAndMethod(event, body);

    const auth = await resolveCallerIdentity(event, body, store);
    if (!auth.ok) {
      return jsonResponse(auth.status, { error: auth.error });
    }
    const { playerId, telegramId } = auth;

    if (action === 'catalog') {
      const catalogOut = await store.readOnly((db) => {
        if (!db.players[playerId]) return null;
        return {
          items: buildPlayerStoreCatalog(db, playerId),
          player: toClientPlayerState(db, playerId),
        };
      });
      if (!catalogOut) {
        return jsonResponse(404, { error: 'Player not found.' });
      }
      return jsonResponse(200, catalogOut);
    }

    if (action === 'star-invoice') {
      const itemId = String(body.item_id ?? body.itemId ?? '').trim();
      const tx = await store.runTransaction((db) => {
        const player = db.players[playerId];
        if (!player) return { status: 404, error: 'Player not found.' };
        const catalog = buildPlayerStoreCatalog(db, playerId);
        const item = catalog.find((it) => it.id === itemId);
        if (!item) return { status: 400, error: 'Unknown Store item.' };

        const allowRenew = item.id === 'living-card-art' && Boolean(body.renew);
        if (item.owned && !allowRenew) {
          return {
            status: 200,
            alreadyOwned: true,
            item,
            player: toClientPlayerState(db, playerId),
          };
        }

        const effectiveStars = item.effectiveStars ?? item.defaultStars;
        if (effectiveStars <= 0 || item.isGiftedFree) {
          const nextPlayer = applyStoreUnlockToPlayerRecord(db, playerId, item.id, {
            gifted: Boolean(item.isGiftedFree),
          });
          return {
            status: 200,
            unlockedImmediately: true,
            isGiftedFree: Boolean(item.isGiftedFree),
            isPriceless: Boolean(item.isPriceless),
            itemId: item.id,
            itemTitle: item.title,
            player: nextPlayer ?? toClientPlayerState(db, playerId),
          };
        }

        const invoiceId = `inv-${crypto.randomBytes(6).toString('hex')}`;
        const payload = JSON.stringify({
          invoiceId,
          telegramId,
          itemId: item.id,
        });
        const cfg = ensureStoreConfig(db);
        cfg.pendingInvoices[invoiceId] = {
          invoiceId,
          playerId,
          telegramId,
          itemId: item.id,
          amountStars: effectiveStars,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        };

        return {
          status: 200,
          invoiceId,
          payload,
          item,
          amountStars: effectiveStars,
        };
      });

      if (tx.status !== 200) {
        return jsonResponse(tx.status, { error: tx.error });
      }
      if (tx.alreadyOwned) {
        return jsonResponse(200, { alreadyOwned: true, itemId, player: tx.player });
      }
      if (tx.unlockedImmediately) {
        return jsonResponse(200, {
          unlockedImmediately: true,
          isGiftedFree: tx.isGiftedFree,
          isPriceless: tx.isPriceless,
          itemId: tx.itemId,
          itemTitle: tx.itemTitle,
          player: tx.player,
        });
      }

      const botToken = getTelegramBotToken();
      const shouldCallTelegram = Boolean(botToken) && process.env.NODE_ENV !== 'test';
      if (shouldCallTelegram && botToken) {
        try {
          const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/createInvoiceLink`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: tx.item.title.slice(0, 32),
              description: tx.item.subtitle.slice(0, 255),
              payload: tx.payload,
              provider_token: '',
              currency: 'XTR',
              prices: [{ label: tx.item.title.slice(0, 32), amount: tx.amountStars }],
            }),
          });
          const tgJson = await tgRes.json().catch(() => ({}));
          if (tgJson.ok && typeof tgJson.result === 'string' && tgJson.result.startsWith('https://')) {
            return jsonResponse(200, {
              invoiceId: tx.invoiceId,
              invoiceUrl: tgJson.result,
              payload: tx.payload,
              amountStars: tx.amountStars,
              itemId: tx.item.id,
              currency: 'XTR',
            });
          }
          logLambdaError('store:createInvoiceLink', new Error(`Telegram API status ${tgRes.status}: ${tgJson.description ?? 'unexpected response'}`), { itemId: tx.item.id });
        } catch (err) {
          logLambdaError('store:createInvoiceLink', err, { itemId: tx.item.id });
        }
      }

      return jsonResponse(200, {
        invoiceId: tx.invoiceId,
        payload: tx.payload,
        previewCheckout: true,
        previewToken: `preview-${tx.invoiceId}`,
        amountStars: tx.amountStars,
        itemId: tx.item.id,
        currency: 'XTR',
      });
    }

    if (action === 'verify-stars') {
      let invoiceId = String(body.invoiceId ?? '').trim();
      let payloadTelegramId;
      const rawPayload = body.payload;
      if (typeof rawPayload === 'string' && rawPayload.trim().startsWith('{')) {
        try {
          const parsedPayload = JSON.parse(rawPayload);
          if (!invoiceId && typeof parsedPayload.invoiceId === 'string') {
            invoiceId = parsedPayload.invoiceId.trim();
          }
          if (typeof parsedPayload.telegramId === 'string') {
            payloadTelegramId = parsedPayload.telegramId;
          }
        } catch {
          return jsonResponse(400, { error: 'Malformed Telegram Stars payload.' });
        }
      } else if (rawPayload && typeof rawPayload === 'object') {
        if (!invoiceId && typeof rawPayload.invoiceId === 'string') {
          invoiceId = rawPayload.invoiceId.trim();
        }
        if (typeof rawPayload.telegramId === 'string') {
          payloadTelegramId = rawPayload.telegramId;
        }
      }

      if (!invoiceId) {
        return jsonResponse(400, { error: 'invoiceId or valid payload is required.' });
      }
      if (payloadTelegramId && payloadTelegramId !== telegramId) {
        return jsonResponse(403, { error: 'Stars invoice payload does not match authenticated player.' });
      }

      const rawStatus = typeof body.status === 'string' ? body.status.trim().toLowerCase() : 'paid';
      const normalizedStatus =
        rawStatus === 'cancelled' || rawStatus === 'canceled'
          ? 'cancelled'
          : rawStatus === 'failed'
            ? 'failed'
            : rawStatus === 'refunded'
              ? 'refunded'
              : 'paid';

      const out = await store.runTransaction((db) => {
        const cfg = ensureStoreConfig(db);
        const inv = cfg.pendingInvoices[invoiceId];
        if (!inv || inv.playerId !== playerId) {
          return { status: 404, error: 'Invoice not found for current player.' };
        }

        if (normalizedStatus === 'cancelled' || normalizedStatus === 'failed') {
          if (inv.status === 'PENDING') {
            inv.status = normalizedStatus === 'cancelled' ? 'CANCELLED' : 'FAILED';
          }
          return {
            status: 200,
            unlocked: false,
            paymentStatus: normalizedStatus,
            itemId: inv.itemId,
            player: toClientPlayerState(db, playerId),
          };
        }

        if (normalizedStatus === 'refunded') {
          inv.status = 'REFUNDED';
          return {
            status: 200,
            unlocked: false,
            refunded: true,
            paymentStatus: 'refunded',
            itemId: inv.itemId,
            player: toClientPlayerState(db, playerId),
          };
        }

        if (inv.status === 'PAID') {
          return {
            status: 200,
            unlocked: true,
            paymentStatus: 'paid',
            itemId: inv.itemId,
            player: toClientPlayerState(db, playerId),
          };
        }

        inv.status = 'PAID';
        inv.paidAt = new Date().toISOString();
        const nextPlayer = applyStoreUnlockToPlayerRecord(db, playerId, inv.itemId);
        return {
          status: 200,
          unlocked: true,
          paymentStatus: 'paid',
          itemId: inv.itemId,
          player: nextPlayer ?? toClientPlayerState(db, playerId),
        };
      });

      return jsonResponse(out.status, out.error ? { error: out.error } : out);
    }

    return jsonResponse(400, { error: `Unknown store action '${action}'.` });
  });
}

export const handler = createStoreHandler();
