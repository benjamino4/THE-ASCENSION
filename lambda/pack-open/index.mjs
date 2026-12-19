import crypto from 'node:crypto';
import {
  appendLedgerEntry,
  createInitialPlayerInDb,
  getTelegramBotToken,
  hydrateDbDefaults,
  runAnomalyScan,
  syncPlayerFromClientDeckMutation,
  toClientPlayerState,
  unsealObsidianPack,
  upsertPlayerLeaderboardEntry,
  validateTelegramInitData,
  verifySessionToken,
} from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import { getClientIp, getHeader, jsonResponse, parseEventBody, withErrorBoundary } from '../shared/http.mjs';

export function createPackOpenHandler(store = createLambdaStore()) {
  return withErrorBoundary('pack-open', async (event) => {
    const parsed = parseEventBody(event);
    if (!parsed.ok) {
      return jsonResponse(400, { error: parsed.error });
    }
    const body = parsed.data;
    const packId = typeof body.packId === 'string' && /^[a-zA-Z0-9_-]{2,64}$/.test(body.packId)
      ? body.packId
      : 'obsidian-rune-pack';

    const botToken = getTelegramBotToken();
    const rawInitData =
      getHeader(event, 'x-telegram-init-data') ||
      (typeof body.initData === 'string' ? body.initData.trim() : null);
    const authHeader = getHeader(event, 'authorization');
    const bearer = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const ip = getClientIp(event);

    let telegramId = null;
    let username = '@Hunter';
    let accountAgeDaysEstimate = 180;

    if (rawInitData) {
      if (!botToken) {
        return jsonResponse(503, { error: 'Server TELEGRAM_BOT_TOKEN is not configured.' });
      }
      const verified = validateTelegramInitData(rawInitData, botToken);
      if (!verified.ok) {
        return jsonResponse(401, { error: verified.reason });
      }
      telegramId = verified.data.telegramId;
      username = verified.data.username;
      accountAgeDaysEstimate = verified.data.accountAgeDaysEstimate;
    } else if (bearer) {
      const session = verifySessionToken(bearer);
      if (!session.ok) {
        return jsonResponse(401, { error: session.reason });
      }
      if (botToken && session.payload.isPreview) {
        return jsonResponse(401, { error: 'Telegram WebApp initData session required.' });
      }
      telegramId = session.payload.tgId;
    } else {
      return jsonResponse(401, { error: 'Authentication required (Telegram initData or Bearer session).' });
    }

    const outcome = await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      const existingPid = db.telegramIndex[telegramId];
      const player = existingPid
        ? db.players[existingPid]
        : createInitialPlayerInDb(db, {
            telegramId,
            username,
            ip,
            deviceFingerprint: 'lambda-pack-open',
            accountAgeDaysEstimate,
          });

      if (!player) {
        return { status: 404, error: 'Player not found.' };
      }
      if (player.banned) {
        return { status: 403, error: `Account banned: ${player.ban_reason ?? 'Admin enforcement'}` };
      }

      const clientPlayer = toClientPlayerState(db, player.player_id);
      const serverSeed = crypto.randomInt(10_000, 9_999_999);
      const activeCardPool = Object.values(db.global_cards).filter((c) => c.active);
      const effectivePackPrice = db.game_config?.packPrice ?? db.pack_config?.packPrice ?? 40;
      if (player.cores < effectivePackPrice) {
        return {
          status: 400,
          error: `Not enough Cores — need ${effectivePackPrice}`,
        };
      }
      const hasCustomPackOrCards =
        effectivePackPrice !== 40 ||
        Object.keys(db.pack_config?.cardWeightOverrides ?? {}).length > 0 ||
        Boolean(db.pack_config?.updatedAt) ||
        activeCardPool.some((c) => c.created_by !== 'SYSTEM');

      const packRes = unsealObsidianPack(clientPlayer, {
        cost: effectivePackPrice,
        seed: !hasCustomPackOrCards && clientPlayer.packOpenCount < 2 ? undefined : serverSeed,
        packConfig: db.pack_config,
        cardPool: activeCardPool,
        effectRegistry: db.effect_registry,
      });

      if (!packRes.opened) {
        return {
          status: 400,
          error: packRes.error ?? `Not enough Cores — need ${effectivePackPrice}`,
        };
      }

      for (const drop of packRes.opened.cards) {
        const templateId = drop.card.sourceCardId ?? drop.card.id;
        const gc = db.global_cards[templateId];
        if (!drop.isDuplicate && gc) {
          const nextMinted = (gc.mintedCount ?? 0) + 1;
          const nextExisting = (gc.existingCount ?? gc.mintedCount ?? 0) + 1;
          gc.mintedCount = nextMinted;
          gc.existingCount = nextExisting;
          drop.card.serialNumber = nextMinted;
          drop.card.existingCount = nextExisting;
          drop.card.maxSupply = gc.maxSupply ?? null;
          const deckCopy = packRes.nextState.deck.find((c) => c.id === drop.card.id);
          if (deckCopy) {
            deckCopy.serialNumber = nextMinted;
            deckCopy.existingCount = nextExisting;
            deckCopy.maxSupply = gc.maxSupply ?? null;
          }
        } else if (gc) {
          drop.card.existingCount = typeof gc.existingCount === 'number' ? gc.existingCount : (gc.mintedCount ?? 0);
          drop.card.maxSupply = gc.maxSupply ?? null;
        }
        const effectDef = drop.card.effectId ? db.effect_registry?.[drop.card.effectId] : undefined;
        if (!drop.card.effectParams && gc?.effectParams) {
          drop.card.effectParams = { ...gc.effectParams };
        } else if (!drop.card.effectParams && effectDef?.params) {
          drop.card.effectParams = { ...effectDef.params };
        }
        const deckCopy = packRes.nextState.deck.find((c) => c.id === drop.card.id);
        if (deckCopy && !deckCopy.effectParams && drop.card.effectParams) {
          deckCopy.effectParams = { ...drop.card.effectParams };
        }
        if (drop.card.rarity === 'SHADOW' || drop.card.penaltyTag?.includes('FROZEN')) {
          drop.card.frozen = true;
        }
      }

      const coreDelta = packRes.nextState.cores - player.cores;
      player.cores = packRes.nextState.cores;
      player.pack_open_count = packRes.nextState.packOpenCount;
      player.equipped_foil = 'none';
      player.deck_slots = Array.isArray(packRes.nextState.deckSlots)
        ? [...packRes.nextState.deckSlots]
        : [null, null, null, null, null];
      player.updated_at = new Date().toISOString();

      syncPlayerFromClientDeckMutation(db, player.player_id, packRes.nextState);
      if (coreDelta !== 0) {
        appendLedgerEntry(db, {
          player_id: player.player_id,
          delta_type: 'CORES',
          delta_amount: coreDelta,
          balance_after: player.cores,
          reason: `PACK_OPEN:${packId}`,
        });
      }
      upsertPlayerLeaderboardEntry(db, player);

      db.packs_openings.push({
        id: `pck-${crypto.randomBytes(8).toString('hex')}`,
        player_id: player.player_id,
        pack_id: packId,
        seed: serverSeed,
        cards_dropped: packRes.opened.cards.map((drop) => ({
          cardId: drop.card.id,
          name: drop.card.name,
          rarity: drop.card.rarity,
          isDuplicate: drop.isDuplicate,
        })),
        duplicate_cores: packRes.opened.totalDuplicateCores,
        holo_unlock: null,
        timestamp: new Date().toISOString(),
      });

      const anomalies = runAnomalyScan({
        player,
        cards: db.cards_inventory[player.player_id] ?? [],
        ledger: db.ledger,
        ip,
      });
      if (anomalies.length > 0) db.anticheat_logs.push(...anomalies);

      return {
        status: 200,
        opened: packRes.opened,
        weightMode: db.pack_config.cardWeightMode ?? 'relative',
        rarityWeights: db.pack_config.rarityWeights,
        player: toClientPlayerState(db, player.player_id),
      };
    });

    return jsonResponse(outcome.status, outcome.error ? { error: outcome.error } : outcome);
  });
}

export const handler = createPackOpenHandler();
