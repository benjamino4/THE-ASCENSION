import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  activateSkillInDuel,
  applyFlexCardSwap,
  applyFlexCardTribute,
  declarePlayerPairing,
  getNativeRoleSlot,
  getPlayerSkillMonarchLevel,
  hasSovereignsEchoEquipped,
  normalizePalaceSlot,
  ROLE_SLOTS,
  selectMageTargetSlot,
  swapBoardSlots,
  tryAssignCardToRole,
  type ArenaCard,
  type ColiseumDuelState,
  type PairingDeclaration,
  type RoleSlot,
} from '../src/arenaEngine.ts';
import {
  applyRequestedFormationSlots,
  computePlanChecksum,
  createBattleStateFromPlayer,
  sanitizeDuelForClient,
  simulateDeterministicTurn,
} from '../src/gameCore.ts';
import {
  DEFAULT_GAME_CONFIG,
  acceptAscension,
  advanceScenarioDay,
  applyColiseumOutcome,
  burnCardToUpgrade,
  burnMultipleCardsToUpgrade,
  completeFinalTrial,
  computeNormalizedPackOdds,
  declineAscension,
  dismissRankTransition,
  equipPassiveSkill,
  extractAndEquipShadow,
  formatCardSerial,
  getRankSkillChoicesForTier,
  getSkillEffectSummary,
  revealHiddenRule,
  sacrificeDeckCard,
  startNewSeason,
  suggestOptimalDeckSlots,
  toggleDeckCardSlot,
  unequipPassiveSkill,
  unsealObsidianPack,
  upgradePassiveSkill,
  type PlayerRank,
  type SkillBoostStat,
  type StoreItemId,
} from '../src/gameState.ts';
import {
  adminAdjustPlayerResources,
  adminAscendPlayer,
  adminBanPlayer,
  adminCreateBot,
  adminCreateCard,
  adminCreateEffect,
  adminCreateSkill,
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
  adminDeleteSkill,
  adminDeleteStoreItem,
  adminEditBot,
  adminEditCard,
  adminEditEffect,
  adminEditSkill,
  adminFlagPlayer,
  adminForceEndBattle,
  adminGetAntiCheatLogsPage,
  adminGetAuditLogsPage,
  adminGetBotsPage,
  adminGetCardInstances,
  adminGetCardsPage,
  adminGetEffectsPage,
  adminGetPlayersPage,
  adminGetSkillsPage,
  adminGetStoreItems,
  adminGiftPlayer,
  adminGiftSkillToPlayer,
  adminGiftStoreItem,
  adminListActiveBattles,
  adminResetDatabase,
  adminResetLeaderboard,
  adminResetPlayerSeasonRank,
  adminResetSeason,
  adminSetStorePrice,
  adminToggleScenario,
  adminToggleSkill,
  adminToggleStoreItem,
  adminUnbanPlayer,
  adminUpdateGameConfig,
  adminUpdatePackConfig,
  adminUpdateSeason,
  adminUpsertScenario,
  adminUpsertStoreItem,
  adminWipePlayer,
  buildEconomyReport,
  buildPlayerReport,
  buildSeasonReport,
  getAdminSummary,
  getTelegramWebhookSecret,
  isAdminTelegramId,
  type AdminActorContext,
} from './adminService.ts';
import {
  createAntiCheatLog,
  detectSharedIpCohort,
  runAnomalyScan,
} from './anticheat.ts';
import {
  getTelegramBotToken,
  issueSessionToken,
  validateTelegramInitData,
  verifySessionToken,
} from './auth.ts';
import {
  botFallbackServerMatchmaking,
  cancelServerMatchmaking,
  joinServerMatchmaking,
  pollServerMatchmaking,
} from './matchmaking.ts';
import { SlidingWindowRateLimiter } from './rateLimit.ts';
import {
  EFFECT_TEMPLATES,
  computeScenarioRuleModifier,
} from './registry.ts';
import {
  appendAdminAuditLog,
  appendLedgerEntry,
  appendRealtimeEvent,
  appendSupplyAuditLog,
  applyStoreUnlockToPlayerRecord,
  buildAiOpponentPoolForRank,
  buildPlayerStoreCatalog,
  buildServerSRankLeaderboard,
  createInitialPlayerInDb,
  emitGlobalLiveFeed,
  ensureStoreConfig,
  getActiveScenarioForPlayer,
  getPlayerCombinedDeck,
  hydrateDbDefaults,
  persistBattleCardStates,
  pickRankMatchedBot,
  pushPlayerMailboxNotification,
  repairPlayerCardOnServer,
  ServerStore,
  syncPlayerFromClientDeckMutation,
  toClientPlayerState,
  upsertPlayerLeaderboardEntry,
  verifyBattleCardOwnership,
  verifySubmittedSlotOwnership,
  type BattleRecord,
  type DatabaseState,
  type PlayerRecord,
} from './store.ts';
import {
  handleTelegramWebhookUpdate,
  type TelegramWebhookUpdate,
} from './telegramBot.ts';
import { buildWsBattleSnapshotForPlayer, processWsAction, type WsClientMessage } from './wsCore.ts';

interface AuthenticatedContext {
  playerId: string;
  telegramId: string;
  ip: string;
  deviceFingerprint: string;
}

type AuthedRequest = Request & {
  authCtx?: AuthenticatedContext;
  adminCtx?: AdminActorContext;
};

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildDynamicOpponentPool(db: DatabaseState): (Omit<ArenaCard, 'maxHp' | 'currentHp'> & { hp?: number })[] | undefined {
  const active = Object.values(db.global_cards).filter((c) => c.active);
  const hasAdminCustomizations = active.some((c) => c.created_by !== 'SYSTEM' || c.updated_at !== c.created_at);
  if (!hasAdminCustomizations || active.length < 6) {
    return undefined;
  }
  // Prioritize newest admin-created/edited cards first while keeping 2 WARRIOR, 2 SENTINEL, 2 MAGE balance
  const prioritized = [...active].sort((a, b) => {
    const aCustom = a.created_by !== 'SYSTEM' ? 1 : 0;
    const bCustom = b.created_by !== 'SYSTEM' ? 1 : 0;
    if (aCustom !== bCustom) return bCustom - aCustom;
    return b.updated_at.localeCompare(a.updated_at);
  });

  const picked: (Omit<ArenaCard, 'maxHp' | 'currentHp'> & { hp?: number })[] = [];
  const used = new Set<string>();
  const quotas: [RoleSlot, number][] = [
    ['WARRIOR', 2],
    ['SENTINEL', 2],
    ['MAGE', 2],
  ];
  for (const [role, limit] of quotas) {
    let count = 0;
    for (const c of prioritized) {
      if (count >= limit) break;
      const arenaShape: Omit<ArenaCard, 'maxHp' | 'currentHp'> & { hp?: number } = {
        id: c.id,
        name: c.name,
        rarity: c.rarity,
        atk: c.atk,
        def: c.def,
        hp: c.hp,
        special: c.special,
        penaltyTag: c.penaltyTag,
        mythicPenalty: c.mythicPenalty,
        upgradeLevel: c.upgradeLevel,
        sourceCardId: c.sourceCardId,
        artSourceName: c.artSourceName,
        effectId: c.effectId,
        starTier: c.starTier,
        element: c.element,
        artMotifKey: c.artMotifKey,
        visualColor: c.visualColor,
        shadowExtractable: c.shadowExtractable,
      };
      if (!used.has(c.id) && getNativeRoleSlot(arenaShape) === role) {
        used.add(c.id);
        picked.push(arenaShape);
        count += 1;
      }
    }
  }
  for (const c of prioritized) {
    if (picked.length >= 6) break;
    if (!used.has(c.id)) {
      used.add(c.id);
      picked.push({
        id: c.id,
        name: c.name,
        rarity: c.rarity,
        atk: c.atk,
        def: c.def,
        hp: c.hp,
        special: c.special,
        penaltyTag: c.penaltyTag,
        mythicPenalty: c.mythicPenalty,
        upgradeLevel: c.upgradeLevel,
        sourceCardId: c.sourceCardId,
        artSourceName: c.artSourceName,
        effectId: c.effectId,
        starTier: c.starTier,
        element: c.element,
        artMotifKey: c.artMotifKey,
        visualColor: c.visualColor,
        shadowExtractable: c.shadowExtractable,
      });
    }
  }
  return picked.length >= 6 ? picked : undefined;
}

function getClientIp(req: Request): string {
  const xff = req.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return (req.ip || req.socket?.remoteAddress || '127.0.0.1').slice(0, 64);
}

function getDeviceFingerprint(req: Request): string {
  const raw =
    req.get('x-device-fingerprint') ||
    (typeof req.body?.deviceFingerprint === 'string' ? req.body.deviceFingerprint : '') ||
    'unknown-device';
  return raw.replace(/[^a-zA-Z0-9_.:-]/g, '').slice(0, 64) || 'unknown-device';
}

function getRawInitDataFromRequest(req: Request): string | null {
  const headerInitData = req.get('x-telegram-init-data');
  if (typeof headerInitData === 'string' && headerInitData.trim().length > 0) {
    return headerInitData.trim();
  }
  const authHeader = req.get('authorization');
  if (typeof authHeader === 'string' && authHeader.startsWith('tma ')) {
    const val = authHeader.slice(4).trim();
    if (val) return val;
  }
  if (req.body && typeof req.body === 'object' && typeof req.body.initData === 'string') {
    const val = req.body.initData.trim();
    if (val) return val;
  }
  if (
    (req.path === '/realtime/events' ||
      req.path === '/api/realtime/events' ||
      /^\/(?:api\/)?battle\/[^/]+\/snapshot$/.test(req.path)) &&
    typeof req.query.initData === 'string'
  ) {
    const val = req.query.initData.trim();
    if (val) return val;
  }
  return null;
}

function getBearerTokenFromRequest(req: Request): string | null {
  const authHeader = req.get('authorization');
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return token || null;
  }
  return null;
}

function isValidIdString(val: unknown, maxLen = 128): val is string {
  return typeof val === 'string' && val.length > 0 && val.length <= maxLen && /^[a-zA-Z0-9_.-]+$/.test(val);
}

function applyLedgerSyncedState(
  db: DatabaseState,
  player: PlayerRecord,
  nextState: ReturnType<typeof toClientPlayerState>,
  reason: string,
  battleId?: string,
): void {
  const coreDelta = nextState.cores - player.cores;
  const rpDelta = nextState.rp - player.rp;

  player.username = nextState.username;
  player.rank = nextState.rank;
  player.rp = nextState.rp;
  player.peak_rank = nextState.peakRank;
  player.peak_rp = nextState.peakRp;
  player.wins = nextState.wins;
  player.losses = nextState.losses;
  player.streak = nextState.streak;
  player.cores = nextState.cores;
  player.season_id = nextState.seasonNumber;
  player.season_day = nextState.seasonDay;
  player.season_total_days = nextState.seasonTotalDays;
  player.season_new_gods_ascended = nextState.seasonNewGodsAscended;
  player.ascension_status = nextState.ascensionStatus;
  player.divine_rank = nextState.godTier;
  player.last_rank_transition = nextState.lastRankTransition;
  player.scenario_day = nextState.scenarioDay;
  player.scenario_total_days = nextState.scenarioTotalDays;
  player.hidden_rule_revealed = nextState.hiddenRuleRevealed;
  player.last_duel_result = nextState.lastDuelResult;
  player.scanlines_enabled = nextState.scanlinesEnabled;
  player.particles_enabled = nextState.particlesEnabled;
  player.deck_slots = [...nextState.deckSlots];
  player.unlocked_foils = [...nextState.unlockedFoils];
  player.equipped_foil = nextState.equippedFoil;
  player.equipped_skill_ids = [...nextState.equippedSkillIds];
  player.skill_levels = { ...nextState.skillLevels };
  if (nextState.ownedSkillIds) player.owned_skill_ids = [...nextState.ownedSkillIds];
  if (nextState.skillCooldowns) player.skill_cooldowns = { ...nextState.skillCooldowns };
  if (nextState.rankSkillChoices) player.rank_skill_choices = { ...nextState.rankSkillChoices };
  player.pack_open_count = nextState.packOpenCount;
  if (nextState.livingCardArtExpiresAt !== undefined) {
    player.living_card_art_expires_at = nextState.livingCardArtExpiresAt;
  }
  player.updated_at = new Date().toISOString();

  syncPlayerFromClientDeckMutation(db, player.player_id, nextState);

  if (coreDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: 'CORES',
      delta_amount: coreDelta,
      balance_after: player.cores,
      reason,
      battle_id: battleId,
    });
  }
  if (rpDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: 'RP',
      delta_amount: rpDelta,
      balance_after: player.rp,
      reason,
      battle_id: battleId,
    });
  }

  upsertPlayerLeaderboardEntry(db, player);
}

export function createServerApp(store = new ServerStore()): express.Express {
  const app = express();
  const rateLimiter = new SlidingWindowRateLimiter();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  // Defensive security headers (no X-Frame-Options because Mini App & preview run in iframes)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const enforceRateLimit = (group: string) => {
    return (req: AuthedRequest, res: Response, next: NextFunction) => {
      const ip = getClientIp(req);
      const actor = req.adminCtx?.adminId ?? req.authCtx?.telegramId ?? 'anon';
      const check = rateLimiter.checkAndConsume(group, `${actor}:${ip}`);
      if (!check.allowed) {
        res.setHeader('Retry-After', String(check.retryAfterSec));
        res.status(429).json({
          error: 'Too many requests. Please slow down.',
          retryAfterSec: check.retryAfterSec,
        });
        return;
      }
      next();
    };
  };

  const requireAdminAuth = async (req: AuthedRequest, res: Response, next: NextFunction) => {
    const botToken = getTelegramBotToken();
    const rawInitData = getRawInitDataFromRequest(req);
    const ip = getClientIp(req);
    const fp = getDeviceFingerprint(req);

    const rejectAndLog = async (telegramId: string, details: string) => {
      await store.runTransaction((db) => {
        db.anticheat_logs.push(
          createAntiCheatLog({
            player_id: db.telegramIndex[telegramId] ?? `unauth-${telegramId}`,
            telegram_id: telegramId,
            ip,
            device_fingerprint: fp,
            event_type: 'UNAUTHORIZED_ADMIN_API_ACCESS',
            severity: 'HIGH',
            details: `${req.method} ${req.originalUrl}: ${details}`,
          }),
        );
      });
      res.status(403).json({ error: 'Forbidden: Admin verification required.' });
    };

    if (!botToken || !rawInitData) {
      await rejectAndLog('unknown', !botToken ? 'TELEGRAM_BOT_TOKEN unset' : 'Missing Telegram initData');
      return;
    }

    const verified = validateTelegramInitData(rawInitData, botToken);
    if (!verified.ok) {
      await rejectAndLog('invalid-hmac', verified.reason);
      return;
    }

    if (!isAdminTelegramId(verified.data.telegramId)) {
      await rejectAndLog(verified.data.telegramId, 'telegram_id not in ADMIN_TELEGRAM_IDS');
      return;
    }

    req.adminCtx = {
      adminId: verified.data.telegramId,
      ip,
      source: 'api',
    };
    next();
  };

  const requireAuth = async (req: AuthedRequest, res: Response, next: NextFunction) => {
    const botToken = getTelegramBotToken();
    const rawInitData = getRawInitDataFromRequest(req);
    const bearer = getBearerTokenFromRequest(req);
    const ip = getClientIp(req);
    const fp = getDeviceFingerprint(req);

    // If raw Telegram initData is attached, always verify it when botToken is configured
    if (rawInitData) {
      if (!botToken) {
        res.status(503).json({
          error: 'Telegram Bot Token is not configured on the server to verify initData.',
        });
        return;
      }
      const verified = validateTelegramInitData(rawInitData, botToken);
      if (!verified.ok) {
        res.status(401).json({ error: verified.reason });
        return;
      }
      // Also ensure bearer token (if provided) belongs to the exact same telegram_id
      if (bearer) {
        const session = verifySessionToken(bearer);
        if (!session.ok || session.payload.tgId !== verified.data.telegramId) {
          res.status(401).json({ error: 'Session token does not match Telegram identity.' });
          return;
        }
      }

      const player = await store.readOnly((db) => {
        const pid = db.telegramIndex[verified.data.telegramId];
        return pid ? db.players[pid] : undefined;
      });
      if (!player) {
        res.status(401).json({ error: 'Player session not initialized. Call /api/auth/telegram first.' });
        return;
      }
      if (player.banned) {
        res.status(403).json({
          error: `Account banned: ${player.ban_reason ?? 'Admin enforcement'}`,
        });
        return;
      }
      req.authCtx = {
        playerId: player.player_id,
        telegramId: player.telegram_id,
        ip,
        deviceFingerprint: fp,
      };
      next();
      return;
    }

    if (!bearer) {
      res.status(401).json({ error: 'Authentication required (Telegram initData or Bearer session).' });
      return;
    }

    const session = verifySessionToken(bearer);
    if (!session.ok) {
      res.status(401).json({ error: session.reason });
      return;
    }

    // Production guard: preview sessions cannot access APIs once TELEGRAM_BOT_TOKEN is configured
    if (botToken && session.payload.isPreview) {
      res.status(401).json({ error: 'Telegram WebApp initData session required.' });
      return;
    }

    const player = await store.readOnly((db) => db.players[session.payload.sub]);
    if (!player) {
      res.status(401).json({ error: 'Account not found for session.' });
      return;
    }
    if (player.banned) {
      res.status(403).json({
        error: `Account banned: ${player.ban_reason ?? 'Admin enforcement'}`,
      });
      return;
    }

    req.authCtx = {
      playerId: session.payload.sub,
      telegramId: session.payload.tgId,
      ip,
      deviceFingerprint: fp,
    };
    next();
  };

  app.get('/api/health', (_req, res) => {
    const botConfigured = Boolean(getTelegramBotToken());
    res.json({
      ok: true,
      authMode: botConfigured ? 'telegram-hmac' : 'preview-session',
      storage: 'transactional-server-store',
    });
  });

  /* ------------------------------------------------------------------ */
  /* 0. REALTIME POLLING FALLBACK (ACTIVE ONLY WHEN WS IS UNHEALTHY)    */
  /* ------------------------------------------------------------------ */
  const handleRealtimeEventsPoll = async (req: AuthedRequest, res: Response) => {
    const playerId = req.authCtx!.playerId;
    const rawSince = Number(req.query.sinceVersion ?? 0);
    const sinceVersion = Number.isFinite(rawSince) && rawSince >= 0 ? Math.floor(rawSince) : 0;
    const battleId = typeof req.query.battleId === 'string' && isValidIdString(req.query.battleId)
      ? req.query.battleId
      : undefined;

    const payload = await store.readOnly((db) => {
      hydrateDbDefaults(db);
      const currentVersion = db.realtime_version ?? 0;
      const allEvents = db.realtime_events ?? [];
      const oldestVersion = allEvents.length > 0 ? allEvents[0]!.version : currentVersion;
      const versionMismatch = sinceVersion > currentVersion || (sinceVersion > 0 && sinceVersion < oldestVersion - 1);

      const events = allEvents
        .filter((ev) => {
          if (ev.version <= sinceVersion) return false;
          if (ev.channel === 'GLOBAL') return true;
          if (ev.channel === 'PERSONAL') return ev.targetPlayerId === playerId;
          if (ev.channel === 'BATTLE') return Boolean(battleId && ev.battleId === battleId);
          return false;
        })
        .slice(-50)
        .map((ev) => ev.event);

      const activeBattle =
        battleId && db.battles[battleId]?.player_ids.includes(playerId)
          ? db.battles[battleId]
          : Object.values(db.battles).find(
              (b) => b.status !== 'FINISHED' && b.status !== 'CANCELLED' && b.player_ids.includes(playerId),
            );

      const snapshot =
        versionMismatch || activeBattle
          ? activeBattle
            ? buildWsBattleSnapshotForPlayer(db, activeBattle, playerId, Date.now())
            : {
                type: 'resync_snapshot',
                eventVersion: currentVersion,
                player: toClientPlayerState(db, playerId),
                unreadMailboxCount: (db.player_mailboxes?.[playerId] ?? []).filter((m) => !m.read).length,
                serverNowMs: Date.now(),
              }
          : undefined;

      return {
        version: currentVersion,
        versionMismatch,
        events,
        ...(snapshot ? { snapshot } : {}),
      };
    });

    res.json(payload);
  };

  app.get('/realtime/events', requireAuth, handleRealtimeEventsPoll);
  app.get('/api/realtime/events', requireAuth, handleRealtimeEventsPoll);

  const handleBattleSnapshotGet = async (req: AuthedRequest, res: Response) => {
    const playerId = req.authCtx!.playerId;
    const battleId = typeof req.params?.id === 'string' ? req.params.id.trim() : '';
    if (!isValidIdString(battleId)) {
      res.status(400).json({ error: 'Invalid battleId.' });
      return;
    }
    const snap = await store.readOnly((db) => {
      hydrateDbDefaults(db);
      const battle = db.battles[battleId];
      if (!battle || !battle.player_ids.includes(playerId)) return null;
      return {
        version: db.realtime_version ?? 0,
        snapshot: buildWsBattleSnapshotForPlayer(db, battle, playerId, Date.now()),
      };
    });
    if (!snap) {
      res.status(404).json({ error: 'Battle not found.' });
      return;
    }
    res.json(snap);
  };

  app.get('/battle/:id/snapshot', requireAuth, handleBattleSnapshotGet);
  app.get('/api/battle/:id/snapshot', requireAuth, handleBattleSnapshotGet);

  const handleRealtimeActionPost = async (req: AuthedRequest, res: Response) => {
    const playerId = req.authCtx!.playerId;
    const rawBody = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    if (!rawBody) {
      res.status(400).json({ error: 'Invalid JSON body.' });
      return;
    }

    const rawKind = String(rawBody.action ?? '').trim();
    const kind = rawKind && rawKind !== 'sendAction' ? rawKind : String(rawBody.type ?? '').trim();
    if (!kind) {
      res.status(400).json({ error: 'Missing action or type.' });
      return;
    }
    if (kind === 'ping') {
      res.json({ type: 'pong', t0: typeof rawBody.t0 === 'number' ? rawBody.t0 : 0, serverTs: Date.now() });
      return;
    }
    if (kind === 'auth') {
      res.json({
        type: 'auth_ok',
        playerId,
        telegramId: req.authCtx!.telegramId,
        serverNowMs: Date.now(),
      });
      return;
    }

    const nowMs = Date.now();
    const result = await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      const actionRes = processWsAction(db, playerId, rawBody as unknown as WsClientMessage, nowMs);
      const selfEvents: Record<string, unknown>[] = [];
      for (const env of actionRes.outbound) {
        const alreadyVersioned = typeof env.event.eventVersion === 'number' && env.event.eventVersion > 0;
        let finalEvent: Record<string, unknown> = env.event as Record<string, unknown>;
        if (!alreadyVersioned) {
          const channel =
            env.event.type === 'live_feed' || env.event.type === 'admin_broadcast'
              ? 'GLOBAL'
              : actionRes.battleId
                ? 'BATTLE'
                : 'PERSONAL';
          const logged = appendRealtimeEvent(
            db,
            channel,
            env.event as Record<string, unknown>,
            {
              ...(channel === 'PERSONAL' ? { targetPlayerId: env.targetPlayerId } : {}),
              ...(actionRes.battleId ? { battleId: actionRes.battleId } : {}),
              nowMs,
            },
          );
          finalEvent = logged.event;
        }
        if (env.targetPlayerId === playerId) {
          selfEvents.push(finalEvent);
        }
      }
      return {
        ok: actionRes.ok,
        version: db.realtime_version ?? 0,
        battleId: actionRes.battleId ?? null,
        events: selfEvents,
      };
    });

    res.status(result.ok ? 200 : 400).json(result);
  };

  app.post('/realtime/action', requireAuth, enforceRateLimit('battle'), handleRealtimeActionPost);
  app.post('/api/realtime/action', requireAuth, enforceRateLimit('battle'), handleRealtimeActionPost);

  /* ------------------------------------------------------------------ */
  /* 1. SECURE TELEGRAM AUTH                                            */
  /* ------------------------------------------------------------------ */
  app.post('/api/auth/telegram', enforceRateLimit('auth'), async (req: AuthedRequest, res: Response) => {
    const botToken = getTelegramBotToken();
    const rawInitData = getRawInitDataFromRequest(req);
    const ip = getClientIp(req);
    const deviceFingerprint = getDeviceFingerprint(req);

    let telegramId: string;
    let username: string;
    let accountAgeDaysEstimate: number;
    let avatarUrl: string | null = null;
    let isPreview = false;

    if (botToken) {
      if (!rawInitData) {
        res.status(401).json({ error: 'Missing Telegram initData.' });
        return;
      }
      const verified = validateTelegramInitData(rawInitData, botToken);
      if (!verified.ok) {
        res.status(401).json({ error: verified.reason });
        return;
      }
      telegramId = verified.data.telegramId;
      username = verified.data.username;
      accountAgeDaysEstimate = verified.data.accountAgeDaysEstimate;
      avatarUrl = verified.data.photoUrl ?? null;
    } else if (rawInitData) {
      res.status(503).json({ error: 'Server TELEGRAM_BOT_TOKEN is not configured.' });
      return;
    } else if (req.body?.previewMode === true) {
      const previewSeed = isValidIdString(req.body?.previewId, 48)
        ? req.body.previewId
        : 'sungjin-preview';
      telegramId = `preview-${previewSeed}`;
      username = '@SungJin';
      accountAgeDaysEstimate = 365;
      isPreview = true;
    } else {
      res.status(401).json({ error: 'Telegram initData required.' });
      return;
    }

    const authResult = await store.runTransaction((db) => {
      const existingPid = db.telegramIndex[telegramId];
      const existingPlayer = existingPid ? db.players[existingPid] : undefined;
      if (existingPlayer?.banned) {
        return {
          banned: true as const,
          reason: existingPlayer.ban_reason ?? 'Admin enforcement ban',
        };
      }

      const existed = Boolean(existingPid);
      const player = createInitialPlayerInDb(db, {
        telegramId,
        username,
        avatarUrl,
        ip,
        deviceFingerprint,
        accountAgeDaysEstimate,
      });

      if (!existed) {
        const cohort = detectSharedIpCohort({
          players: Object.values(db.players),
          ip,
        });
        if (cohort.exceeded) {
          for (const pid of cohort.cohortIds) {
            const target = db.players[pid];
            if (target) {
              target.flagged_review = true;
              target.flag_reason = 'SHARED_IP_COHORT';
            }
          }
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: player.player_id,
              telegram_id: player.telegram_id,
              ip,
              device_fingerprint: deviceFingerprint,
              event_type: 'MULTI_ACCOUNT_IP_COHORT',
              severity: 'HIGH',
              details: `${cohort.cohortIds.length} accounts registered from same IP within 24h`,
            }),
          );
        }
      }

      const anomalies = runAnomalyScan({
        player,
        cards: db.cards_inventory[player.player_id] ?? [],
        ledger: db.ledger,
        ip,
      });
      if (anomalies.length > 0) {
        db.anticheat_logs.push(...anomalies);
        if (anomalies.some((a) => a.severity === 'HIGH' || a.severity === 'CRITICAL')) {
          player.flagged_review = true;
          player.flag_reason = anomalies[0]!.event_type;
        }
      }

      return {
        banned: false as const,
        playerId: player.player_id,
        telegramId: player.telegram_id,
        flaggedReview: player.flagged_review,
        flagReason: player.flag_reason,
        clientPlayer: toClientPlayerState(db, player.player_id),
      };
    });

    if (authResult.banned) {
      res.status(403).json({ error: `Account is banned: ${authResult.reason}` });
      return;
    }

    const sessionToken = issueSessionToken({
      playerId: authResult.playerId,
      telegramId: authResult.telegramId,
      isPreview,
    });

    res.json({
      sessionToken,
      authMode: isPreview ? 'preview' : 'telegram',
      player: authResult.clientPlayer,
      flaggedReview: authResult.flaggedReview,
      flagReason: authResult.flagReason,
    });
  });

  /* ------------------------------------------------------------------ */
  /* 2. PLAYER PROFILE                                                  */
  /* ------------------------------------------------------------------ */
  app.get('/api/player/me', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const data = await store.readOnly((db) => {
      hydrateDbDefaults(db);
      const player = db.players[playerId];
      if (!player) return null;
      const board = buildServerSRankLeaderboard(db, playerId);
      const mailboxUnreadCount = (db.player_mailboxes?.[playerId] ?? []).filter((n) => !n.read).length;
      return {
        player: toClientPlayerState(db, playerId),
        shadowCards: db.shadow_cards[playerId] ?? [],
        ledgerCount: db.ledger.filter((e) => e.player_id === playerId).length,
        leaderboardPosition: board.position,
        flaggedReview: player.flagged_review,
        flagReason: player.flag_reason,
        mailboxUnreadCount,
      };
    });
    if (!data) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }
    res.json(data);
  });

  app.get('/api/player/mailbox', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const out = await store.readOnly((db) => {
      hydrateDbDefaults(db);
      const notifications = db.player_mailboxes[playerId] ?? [];
      return {
        notifications,
        unreadCount: notifications.filter((n) => !n.read).length,
      };
    });
    res.json(out);
  });

  app.post('/api/player/mailbox/read', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const ids = Array.isArray(req.body?.ids) ? new Set(req.body.ids.map(String)) : null;
    const out = await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      const notifications = db.player_mailboxes[playerId] ?? [];
      for (const n of notifications) {
        if (!ids || ids.has(n.id)) {
          n.read = true;
        }
      }
      return {
        notifications,
        unreadCount: notifications.filter((n) => !n.read).length,
      };
    });
    res.json(out);
  });

  /* ------------------------------------------------------------------ */
  /* 2B. MATCHMAKING QUEUE & RANK-MATCHED BOT FALLBACK                  */
  /* ------------------------------------------------------------------ */
  app.post('/api/matchmaking/join', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const fromScenario = Boolean(req.body?.fromScenario);
    const out = await store.runTransaction((db) =>
      joinServerMatchmaking(db, playerId, { mode: '1v1', fromScenario }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json(out);
  });

  app.post('/api/matchmaking/poll', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const out = await store.runTransaction((db) => pollServerMatchmaking(db, playerId));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json(out);
  });

  app.post('/api/matchmaking/cancel', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const out = await store.runTransaction((db) => cancelServerMatchmaking(db, playerId));
    res.json(out);
  });

  app.post('/api/matchmaking/bot-fallback', requireAuth, enforceRateLimit('battle-start'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const fromScenario = Boolean(req.body?.fromScenario);
    const botId = typeof req.body?.botId === 'string' ? req.body.botId : undefined;
    const out = await store.runTransaction((db) =>
      botFallbackServerMatchmaking(db, playerId, { mode: '1v1', fromScenario, botId }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json(out);
  });

  /* ------------------------------------------------------------------ */
  /* 3. BATTLE START / ASSIGN / END-PHASE (ANTI-CHEAT DETERMINISTIC)    */
  /* ------------------------------------------------------------------ */
  app.post('/api/battle/start', requireAuth, enforceRateLimit('battle-start'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const mode = '1v1' as const;
    const fromScenario = Boolean(req.body?.fromScenario);
    const requestedFinalTrial = Boolean(req.body?.isFinalTrial);
    const isPractice = Boolean(req.body?.isPractice) && !requestedFinalTrial;
    const requestedPracticeDiff =
      typeof req.body?.practiceDifficulty === 'string'
        ? req.body.practiceDifficulty.toUpperCase()
        : undefined;
    const requestedCustomSlots = Array.isArray(req.body?.customSlots)
      ? (req.body.customSlots as unknown[]).slice(0, 5).map((v) => (isValidIdString(v) ? v : null))
      : null;
    const requestedBotId = typeof req.body?.botId === 'string' ? req.body.botId : undefined;
    const requestedOpponent =
      req.body?.opponent && typeof req.body.opponent === 'object'
        ? (req.body.opponent as { name?: string; rank?: PlayerRecord['rank']; botId?: string })
        : undefined;

    const created = await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      const player = db.players[playerId];
      if (!player) return { error: 'Player not found.' as const };

      if (
        requestedFinalTrial &&
        player.ascension_status !== 'IN_TRIAL' &&
        player.ascension_status !== 'ELIGIBLE'
      ) {
        return { error: 'Final Ascension Trial is not unlocked yet.' as const };
      }

      const clientPlayer = toClientPlayerState(db, playerId);
      const combinedDeck = getPlayerCombinedDeck(db, playerId);
      const ownedIds = new Set(combinedDeck.map((c) => c.id));
      const validCustomSlots = requestedCustomSlots
        ? requestedCustomSlots.map((id) => (id && ownedIds.has(id) ? id : null))
        : null;
      const practiceBotDifficulty: 'PASSIVE' | 'EASY' | 'MEDIUM' =
        requestedPracticeDiff === 'PASSIVE' || requestedPracticeDiff === 'EASY' || requestedPracticeDiff === 'MEDIUM'
          ? requestedPracticeDiff
          : (db.game_config?.practiceBotDifficulty ?? 'PASSIVE');

      const activeScenarioRecord = !isPractice && fromScenario ? getActiveScenarioForPlayer(db, player) : null;
      const activeScenarioModifier = computeScenarioRuleModifier(activeScenarioRecord);
      const matchedBot =
        !isPractice && !requestedFinalTrial && (requestedBotId || requestedOpponent?.botId)
          ? pickRankMatchedBot(db, clientPlayer.rank, requestedBotId ?? requestedOpponent?.botId)
          : null;
      const customOpponentPool = isPractice
        ? buildAiOpponentPoolForRank(db, 'E')
        : matchedBot
          ? buildAiOpponentPoolForRank(db, matchedBot.rank, matchedBot.bot_id)
          : buildDynamicOpponentPool(db);

      const duel = createBattleStateFromPlayer({
        deck: combinedDeck,
        deckSlots: validCustomSlots && validCustomSlots.some(Boolean) ? validCustomSlots : clientPlayer.deckSlots,
        shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
        mode,
        playerName: clientPlayer.username,
        playerRank: clientPlayer.rank,
        playerWinStreak: clientPlayer.streak,
        isFinalTrial: requestedFinalTrial,
        fromScenario: isPractice ? false : fromScenario,
        isPractice,
        practiceBotDifficulty,
        elementsEnabled: db.game_config?.elementsEnabled ?? true,
        customOpponentPool,
        opponentName: isPractice ? '@TrainingDummy' : (matchedBot?.name ?? requestedOpponent?.name),
        opponentRank: isPractice ? 'E' : (matchedBot?.rank ?? requestedOpponent?.rank),
        opponentRankLabel: isPractice
          ? `PRACTICE · ${practiceBotDifficulty} DUMMY`
          : matchedBot
            ? `${matchedBot.rank}-RANK BOT · ${matchedBot.difficulty}`
            : undefined,
        activeScenario: activeScenarioModifier,
        balanceConfig: db.game_config,
        playerLivingArt: Boolean(clientPlayer.livingCardArt),
        opponentLivingArt: false,
      });

      const battleId = `btl-${isPractice ? 'prac-' : ''}${crypto.randomBytes(8).toString('hex')}`;
      const seed = crypto.randomBytes(16).toString('hex');
      const nonce = crypto.randomBytes(8).toString('hex');
      const nowIso = new Date().toISOString();

      const record: BattleRecord = {
        battle_id: battleId,
        mode,
        seed,
        nonce,
        player_ids: [playerId],
        from_scenario: isPractice ? false : fromScenario,
        is_final_trial: requestedFinalTrial,
        is_practice: isPractice,
        balance_config_snapshot: { ...DEFAULT_GAME_CONFIG, ...(db.game_config ?? {}) },
        deploy_state: null,
        resolved_state: null,
        duel_state: duel,
        outcome_hash: null,
        used_outcome_hashes: [],
        status: 'PLANNING',
        created_at: nowIso,
        updated_at: nowIso,
      };
      db.battles[battleId] = record;

      return {
        battleId,
        seed,
        nonce,
        duel: sanitizeDuelForClient(duel),
      };
    });

    if ('error' in created) {
      res.status(400).json({ error: created.error });
      return;
    }
    res.json(created);
  });

  app.post('/api/battle/assign', requireAuth, enforceRateLimit('battle-assign'), async (req: AuthedRequest, res: Response) => {
    const { playerId, telegramId, ip, deviceFingerprint } = req.authCtx!;
    const { battleId, slots } = req.body ?? {};
    if (!isValidIdString(battleId)) {
      res.status(400).json({ error: 'Invalid battleId.' });
      return;
    }
    if (!slots || typeof slots !== 'object') {
      res.status(400).json({ error: 'slots object required.' });
      return;
    }

    const cleanSlots: Partial<Record<RoleSlot, string | null>> = {};
    for (const [rawKey, val] of Object.entries(slots as Record<string, unknown>)) {
      const role = normalizePalaceSlot(rawKey);
      if (!role) continue;
      if (val === null || val === undefined) {
        cleanSlots[role] = null;
      } else if (isValidIdString(val)) {
        cleanSlots[role] = val;
      } else {
        res.status(400).json({ error: `Invalid card ID in ${role} slot.` });
        return;
      }
    }

    const result = await store.runTransaction((db) => {
      const battle = db.battles[battleId];
      if (!battle || !battle.player_ids.includes(playerId)) {
        return { status: 404 as const, error: 'Battle not found.' };
      }
      if (battle.status === 'FINISHED' || battle.duel_state.phase !== 'PLANNING') {
        return { status: 409 as const, error: 'Battle is not accepting card assignments.' };
      }

      const isPracticeBattle = Boolean(battle.is_practice || battle.duel_state.isPractice);
      const ownCheck = verifySubmittedSlotOwnership(db, playerId, battle.duel_state, cleanSlots, {
        allowUnequipped: isPracticeBattle,
      });
      if (!ownCheck.ok) {
        db.anticheat_logs.push(
          createAntiCheatLog({
            player_id: playerId,
            telegram_id: telegramId,
            ip,
            device_fingerprint: deviceFingerprint,
            event_type: 'ANTI_CHEAT_UNOWNED_CARD_DEPLOY',
            severity: 'HIGH',
            details: `Rejected ${ownCheck.reason} card '${ownCheck.cardId}' on /api/battle/assign in battle ${battleId}`,
          }),
        );
        return { status: 400 as const, error: ownCheck.error };
      }

      const applied = applyRequestedFormationSlots(battle.duel_state, cleanSlots);
      if (applied.error) {
        if (applied.error === 'Mage chamber: Support only') {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: telegramId,
              ip,
              device_fingerprint: deviceFingerprint,
              event_type: 'ANTI_CHEAT_ILLEGAL_PALACE_SLOT',
              severity: 'MEDIUM',
              details: `Rejected illegal Mage chamber drop on /api/battle/assign in battle ${battleId}`,
            }),
          );
        }
        return { status: 400 as const, error: applied.error };
      }

      battle.deploy_state = cleanSlots;
      battle.duel_state = applied.nextState;
      battle.updated_at = new Date().toISOString();

      return {
        status: 200 as const,
        battleId,
        duel: sanitizeDuelForClient(applied.nextState),
      };
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/battle/swap-slot', requireAuth, enforceRateLimit('battle-assign'), async (req: AuthedRequest, res: Response) => {
    const { playerId, telegramId, ip, deviceFingerprint } = req.authCtx!;
    const { battleId, fromSlot, toSlot, slot, handCardId } = req.body ?? {};
    if (!isValidIdString(battleId)) {
      res.status(400).json({ error: 'Invalid battleId.' });
      return;
    }

    const result = await store.runTransaction((db) => {
      const battle = db.battles[battleId];
      if (!battle || !battle.player_ids.includes(playerId)) {
        return { status: 404 as const, error: 'Battle not found.' };
      }
      if (battle.status === 'FINISHED' || battle.duel_state.phase !== 'PLANNING') {
        return { status: 409 as const, error: 'Cannot swap slots outside Activation phase.' };
      }
      const isPracticeBattle = Boolean(battle.is_practice || battle.duel_state.isPractice);

      if (slot && isValidIdString(handCardId)) {
        const normSlot = normalizePalaceSlot(String(slot));
        if (!normSlot) return { status: 400 as const, error: 'Invalid target Palace slot.' };
        const ownCheck = verifySubmittedSlotOwnership(db, playerId, battle.duel_state, { [normSlot]: handCardId }, {
          allowUnequipped: isPracticeBattle,
        });
        if (!ownCheck.ok) return { status: 400 as const, error: ownCheck.error };
        const tried = tryAssignCardToRole(battle.duel_state, handCardId, normSlot);
        if (!tried.ok) {
          if (tried.error === 'Mage chamber: Support only') {
            db.anticheat_logs.push(
              createAntiCheatLog({
                player_id: playerId,
                telegram_id: telegramId,
                ip,
                device_fingerprint: deviceFingerprint,
                event_type: 'ANTI_CHEAT_ILLEGAL_PALACE_SLOT',
                severity: 'MEDIUM',
                details: `Rejected illegal swap into Mage chamber in battle ${battleId}`,
              }),
            );
          }
          return { status: 400 as const, error: tried.error ?? 'Illegal slot swap.' };
        }
        battle.duel_state = tried.state;
      } else {
        const normA = normalizePalaceSlot(typeof fromSlot === 'string' ? fromSlot : '');
        const normB = normalizePalaceSlot(typeof toSlot === 'string' ? toSlot : '');
        if (!normA || !normB) {
          return { status: 400 as const, error: 'Valid fromSlot and toSlot are required.' };
        }
        const swapped = swapBoardSlots(battle.duel_state, normA, normB);
        if (!swapped.ok) {
          if (swapped.error === 'Mage chamber: Support only') {
            db.anticheat_logs.push(
              createAntiCheatLog({
                player_id: playerId,
                telegram_id: telegramId,
                ip,
                device_fingerprint: deviceFingerprint,
                event_type: 'ANTI_CHEAT_ILLEGAL_PALACE_SLOT',
                severity: 'MEDIUM',
                details: `Rejected illegal board swap ${normA}<->${normB} in battle ${battleId}`,
              }),
            );
          }
          return { status: 400 as const, error: swapped.error ?? 'Illegal slot swap.' };
        }
        battle.duel_state = swapped.state;
      }

      battle.deploy_state = {
        WARRIOR: battle.duel_state.playerSlots.WARRIOR?.id ?? null,
        SENTINEL: battle.duel_state.playerSlots.SENTINEL?.id ?? null,
        MAGE: battle.duel_state.playerSlots.MAGE?.id ?? null,
      };
      battle.updated_at = new Date().toISOString();
      return { status: 200 as const, battleId, duel: sanitizeDuelForClient(battle.duel_state) };
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/battle/declare-pairing', requireAuth, enforceRateLimit('battle-assign'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const { battleId, pairing, frontTargets } = req.body ?? {};
    if (!isValidIdString(battleId)) {
      res.status(400).json({ error: 'Invalid battleId.' });
      return;
    }
    const rawPairing = String(pairing ?? 'ALIGNED').trim().toUpperCase();
    if (rawPairing !== 'ALIGNED' && rawPairing !== 'SWAPPED' && rawPairing !== 'SINGLE_LEFT' && rawPairing !== 'SINGLE_RIGHT') {
      res.status(400).json({ error: 'Invalid pairing declaration.' });
      return;
    }
    const result = await store.runTransaction((db) => {
      const battle = db.battles[battleId];
      if (!battle || !battle.player_ids.includes(playerId)) {
        return { status: 404 as const, error: 'Battle not found.' };
      }
      if (battle.status === 'FINISHED') {
        return { status: 409 as const, error: 'Battle already finished.' };
      }
      const normTargets: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>> = {};
      if (frontTargets && typeof frontTargets === 'object') {
        for (const [k, v] of Object.entries(frontTargets as Record<string, unknown>)) {
          const nk = normalizePalaceSlot(k);
          const nv = normalizePalaceSlot(typeof v === 'string' ? v : '');
          if ((nk === 'WARRIOR' || nk === 'SENTINEL') && (nv === 'WARRIOR' || nv === 'SENTINEL')) {
            normTargets[nk] = nv;
          }
        }
      }
      battle.duel_state = declarePlayerPairing(
        {
          ...battle.duel_state,
          ...(Object.keys(normTargets).length > 0 ? { playerFrontTargets: normTargets } : {}),
        },
        rawPairing as PairingDeclaration,
      );
      battle.updated_at = new Date().toISOString();
      return { status: 200 as const, battleId, duel: sanitizeDuelForClient(battle.duel_state) };
    });
    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/battle/select-mage-target', requireAuth, enforceRateLimit('battle-assign'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const { battleId, target } = req.body ?? {};
    if (!isValidIdString(battleId)) {
      res.status(400).json({ error: 'Invalid battleId.' });
      return;
    }
    const rawT = String(target ?? 'ALL').trim().toUpperCase();
    const normTarget: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL' =
      rawT === 'FRONT_LEFT' || rawT === 'WARRIOR' || rawT === 'LEFT'
        ? 'FRONT_LEFT'
        : rawT === 'FRONT_RIGHT' || rawT === 'SENTINEL' || rawT === 'RIGHT'
          ? 'FRONT_RIGHT'
          : 'ALL';
    const result = await store.runTransaction((db) => {
      const battle = db.battles[battleId];
      if (!battle || !battle.player_ids.includes(playerId)) {
        return { status: 404 as const, error: 'Battle not found.' };
      }
      battle.duel_state = selectMageTargetSlot(battle.duel_state, normTarget);
      battle.updated_at = new Date().toISOString();
      return { status: 200 as const, battleId, duel: sanitizeDuelForClient(battle.duel_state) };
    });
    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/battle/flex', requireAuth, enforceRateLimit('battle-assign'), async (req: AuthedRequest, res: Response) => {
    const { playerId, telegramId, ip, deviceFingerprint } = req.authCtx!;
    const { battleId, op, reserveCardId, handCardId } = req.body ?? {};
    if (!isValidIdString(battleId) || !isValidIdString(reserveCardId)) {
      res.status(400).json({ error: 'Valid battleId and reserveCardId are required.' });
      return;
    }
    if (op !== 'swap' && op !== 'tribute') {
      res.status(400).json({ error: 'Flex op must be swap or tribute.' });
      return;
    }
    if (handCardId !== undefined && handCardId !== null && !isValidIdString(handCardId)) {
      res.status(400).json({ error: 'Invalid handCardId.' });
      return;
    }

    const result = await store.runTransaction((db) => {
      const battle = db.battles[battleId];
      if (!battle || !battle.player_ids.includes(playerId)) {
        return { status: 404 as const, error: 'Battle not found.' };
      }
      if (battle.status === 'FINISHED' || battle.duel_state.phase !== 'PLANNING') {
        return { status: 409 as const, error: 'Battle is not in PLANNING phase.' };
      }

      const isPracticeBattle = Boolean(battle.is_practice || battle.duel_state.isPractice);
      const reserveOwn = verifyBattleCardOwnership(db, playerId, battle.duel_state, reserveCardId, {
        allowUnequipped: isPracticeBattle,
      });
      if (!reserveOwn.ok) {
        db.anticheat_logs.push(
          createAntiCheatLog({
            player_id: playerId,
            telegram_id: telegramId,
            ip,
            device_fingerprint: deviceFingerprint,
            event_type: 'ANTI_CHEAT_UNOWNED_CARD_DEPLOY',
            severity: 'HIGH',
            details: `Rejected ${reserveOwn.reason} flex card '${reserveOwn.cardId}' in battle ${battleId}`,
          }),
        );
        return { status: 400 as const, error: reserveOwn.error };
      }

      if (typeof handCardId === 'string') {
        const handOwn = verifyBattleCardOwnership(db, playerId, battle.duel_state, handCardId, {
          allowUnequipped: isPracticeBattle,
        });
        if (!handOwn.ok) {
          return { status: 400 as const, error: handOwn.error };
        }
      }

      const applied =
        op === 'tribute'
          ? applyFlexCardTribute(battle.duel_state, { reserveCardId })
          : applyFlexCardSwap(battle.duel_state, { reserveCardId, handCardId: handCardId ?? null });

      if (applied.error) {
        return { status: 400 as const, error: applied.error };
      }

      battle.duel_state = applied.nextState;
      battle.deploy_state = {
        WARRIOR: applied.nextState.playerSlots.WARRIOR?.id ?? null,
        SENTINEL: applied.nextState.playerSlots.SENTINEL?.id ?? null,
        MAGE: applied.nextState.playerSlots.MAGE?.id ?? null,
      };
      battle.updated_at = new Date().toISOString();

      return {
        status: 200 as const,
        battleId,
        duel: sanitizeDuelForClient(applied.nextState),
      };
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/battle/end-phase', requireAuth, enforceRateLimit('battle-end'), async (req: AuthedRequest, res: Response) => {
    const { playerId, telegramId, ip, deviceFingerprint } = req.authCtx!;
    const { battleId, slots, pairing, mageTarget, frontTargets, timeoutAutoAssign, clientChecksum, reportedOutcome } = req.body ?? {};
    if (!isValidIdString(battleId)) {
      res.status(400).json({ error: 'Invalid battleId.' });
      return;
    }

    const cleanSlots: Partial<Record<RoleSlot, string | null>> | undefined =
      slots && typeof slots === 'object'
        ? (() => {
            const out: Partial<Record<RoleSlot, string | null>> = {};
            for (const [k, v] of Object.entries(slots as Record<string, unknown>)) {
              const role = normalizePalaceSlot(k);
              if (role) {
                out[role] = isValidIdString(v) ? v : null;
              }
            }
            return out;
          })()
        : undefined;

    const rawPairing = typeof pairing === 'string' ? pairing.trim().toUpperCase() : undefined;
    const cleanPairing: PairingDeclaration | undefined =
      rawPairing === 'ALIGNED' || rawPairing === 'SWAPPED' || rawPairing === 'SINGLE_LEFT' || rawPairing === 'SINGLE_RIGHT'
        ? rawPairing
        : undefined;

    const rawMageT = typeof mageTarget === 'string' ? mageTarget.trim().toUpperCase() : undefined;
    const cleanMageTarget: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL' | undefined =
      rawMageT === 'FRONT_LEFT' || rawMageT === 'FRONT_RIGHT' || rawMageT === 'ALL'
        ? rawMageT
        : undefined;

    const cleanFrontTargets: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>> = {};
    if (frontTargets && typeof frontTargets === 'object') {
      for (const [k, v] of Object.entries(frontTargets as Record<string, unknown>)) {
        const nk = normalizePalaceSlot(k);
        const nv = normalizePalaceSlot(typeof v === 'string' ? v : '');
        if ((nk === 'WARRIOR' || nk === 'SENTINEL') && (nv === 'WARRIOR' || nv === 'SENTINEL')) {
          cleanFrontTargets[nk] = nv;
        }
      }
    }

    const outcome = await store.runTransaction((db) => {
      const player = db.players[playerId];
      const battle = db.battles[battleId];
      if (!player || !battle || !battle.player_ids.includes(playerId)) {
        return { status: 404 as const, error: 'Battle not found.' };
      }
      if (battle.status === 'FINISHED' || battle.duel_state.phase !== 'PLANNING') {
        return { status: 409 as const, error: 'Battle phase is already locked or finished.' };
      }

      const isPracticeBattle = Boolean(battle.is_practice || battle.duel_state.isPractice);
      const ownCheck = verifySubmittedSlotOwnership(db, playerId, battle.duel_state, cleanSlots, {
        allowUnequipped: isPracticeBattle,
      });
      if (!ownCheck.ok) {
        db.anticheat_logs.push(
          createAntiCheatLog({
            player_id: playerId,
            telegram_id: telegramId,
            ip,
            device_fingerprint: deviceFingerprint,
            event_type: 'ANTI_CHEAT_UNOWNED_CARD_DEPLOY',
            severity: 'HIGH',
            details: `Rejected ${ownCheck.reason} card '${ownCheck.cardId}' on /api/battle/end-phase in battle ${battleId}`,
          }),
        );
        return { status: 400 as const, error: ownCheck.error };
      }

      // Verify optional clientChecksum against authoritative battle seed/nonce/slots
      if (typeof clientChecksum === 'string' && clientChecksum.length > 0 && !timeoutAutoAssign) {
        const slotsForCheck: Partial<Record<RoleSlot, string | null>> = cleanSlots ?? {
          WARRIOR: battle.duel_state.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: battle.duel_state.playerSlots.SENTINEL?.id ?? null,
          MAGE: battle.duel_state.playerSlots.MAGE?.id ?? null,
        };
        const expectedChecksum = computePlanChecksum({
          battleId,
          turn: battle.duel_state.turn,
          slots: slotsForCheck,
          playerHp: battle.duel_state.playerHp,
          opponentHp: battle.duel_state.opponentHp,
          seed: battle.seed,
          nonce: battle.nonce,
        });
        if (clientChecksum !== expectedChecksum) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: telegramId,
              ip,
              device_fingerprint: deviceFingerprint,
              event_type: 'ANTI_CHEAT_CHECKSUM_MISMATCH',
              severity: 'HIGH',
              details: `Plan checksum mismatch on battle ${battleId} turn ${battle.duel_state.turn}`,
            }),
          );
          return { status: 409 as const, error: 'Client state checksum mismatch rejected.' };
        }
      }

      const clientPlayer = toClientPlayerState(db, playerId);
      const existingShadowSourceIds = (db.shadow_cards[playerId] ?? []).map((s) => s.original_card_id);
      const activeScenarioRecord = battle.from_scenario ? getActiveScenarioForPlayer(db, player) : null;
      const activeScenarioModifier = computeScenarioRuleModifier(activeScenarioRecord);

      const sim = simulateDeterministicTurn(battle.duel_state, {
        seed: battle.seed,
        nonce: battle.nonce,
        slots: cleanSlots,
        pairing: cleanPairing,
        mageTarget: cleanMageTarget,
        frontTargets: Object.keys(cleanFrontTargets).length > 0 ? cleanFrontTargets : undefined,
        allowAutoFill: Boolean(timeoutAutoAssign),
        shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
        sovereignsEchoEquipped: hasSovereignsEchoEquipped(clientPlayer),
        existingShadowSourceIds,
        effectRegistry: db.effect_registry,
        activeScenario: activeScenarioModifier,
      });

      if (sim.error) {
        if (sim.error === 'Mage chamber: Support only') {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: telegramId,
              ip,
              device_fingerprint: deviceFingerprint,
              event_type: 'ANTI_CHEAT_ILLEGAL_PALACE_SLOT',
              severity: 'MEDIUM',
              details: `Rejected illegal Mage chamber drop on /api/battle/end-phase in battle ${battleId}`,
            }),
          );
        }
        return { status: 400 as const, error: sim.error };
      }

      // Anti-cheat: if client reported outcome hash or rewards, compare with deterministic server replay
      if (reportedOutcome && typeof reportedOutcome === 'object') {
        const rep = reportedOutcome as Record<string, unknown>;
        const hashMismatch =
          typeof rep.outcomeHash === 'string' && rep.outcomeHash !== sim.outcomeHash;
        const rpMismatch =
          typeof rep.rpReward === 'number' && rep.rpReward !== sim.finalState.rpReward;
        const coreMismatch =
          typeof rep.coresReward === 'number' && rep.coresReward !== sim.finalState.coresReward;
        const winnerMismatch =
          typeof rep.winner === 'string' && rep.winner !== sim.finalState.winner;

        if (hashMismatch || rpMismatch || coreMismatch || winnerMismatch) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: telegramId,
              ip,
              device_fingerprint: deviceFingerprint,
              event_type: 'ANTI_CHEAT_OUTCOME_MISMATCH',
              severity: 'CRITICAL',
              details: `Client reported tampered outcome on battle ${battleId} (rp=${String(rep.rpReward)} vs ${sim.finalState.rpReward}, cores=${String(rep.coresReward)} vs ${sim.finalState.coresReward})`,
            }),
          );
          player.flagged_review = true;
          player.flag_reason = 'ANTI_CHEAT_OUTCOME_MISMATCH';
          return { status: 409 as const, error: 'Outcome verification mismatch; anti-cheat logged.' };
        }
      }

      // Guard against duplicate outcome hash replay
      if (battle.used_outcome_hashes.includes(sim.outcomeHash)) {
        db.anticheat_logs.push(
          createAntiCheatLog({
            player_id: playerId,
            telegram_id: telegramId,
            ip,
            device_fingerprint: deviceFingerprint,
            event_type: 'DUPLICATE_OUTCOME_REPLAY',
            severity: 'HIGH',
            details: `Repeated outcome hash ${sim.outcomeHash} on battle ${battleId}`,
          }),
        );
        return { status: 409 as const, error: 'Duplicate battle outcome replay rejected.' };
      }

      battle.used_outcome_hashes.push(sim.outcomeHash);
      battle.deploy_state = cleanSlots ?? battle.deploy_state;
      battle.resolved_state = sim.clashedState;
      battle.duel_state = sim.finalState;
      battle.outcome_hash = sim.outcomeHash;
      battle.updated_at = new Date().toISOString();

      let rewardsBlocked = false;

      if (sim.finalState.phase === 'DUEL_END') {
        battle.status = 'FINISHED';

        if (!isPracticeBattle) {
          const won = sim.finalState.winner === 'PLAYER';
          const isDraw = sim.finalState.winner === 'DRAW';
          let nextPlayerState = clientPlayer;

          if (player.flagged_review) {
            rewardsBlocked = true;
            db.anticheat_logs.push(
              createAntiCheatLog({
                player_id: playerId,
                telegram_id: telegramId,
                ip,
                device_fingerprint: deviceFingerprint,
                event_type: 'FLAGGED_REWARD_RESTRICTED',
                severity: 'MEDIUM',
                details: `Restricted positive rewards on battle ${battleId} while account is flagged (${player.flag_reason ?? 'REVIEW'})`,
              }),
            );
            nextPlayerState = applyColiseumOutcome(clientPlayer, {
              won,
              isDraw,
              coresDelta: 0,
              rpDelta: Math.min(0, sim.finalState.rpReward),
              opponentRank: sim.finalState.opponentRank,
              mode: sim.finalState.mode,
              fromScenario: battle.from_scenario,
            });
          } else if (battle.is_final_trial) {
            nextPlayerState = completeFinalTrial(clientPlayer, won);
            if (won) {
              emitGlobalLiveFeed(
                db,
                'ascension_trial_passed',
                `${player.username} passed the Final Ascension Trial!`,
                { playerId, rank: nextPlayerState.rank },
              );
            }
          } else {
            const scenarioBonusCores = battle.from_scenario && won && activeScenarioRecord ? activeScenarioRecord.rewards.cores : 0;
            const scenarioBonusRp = battle.from_scenario && won && activeScenarioRecord ? activeScenarioRecord.rewards.rp : 0;
            nextPlayerState = applyColiseumOutcome(clientPlayer, {
              won,
              isDraw,
              coresDelta: sim.finalState.coresReward + sim.finalState.mvpBonusCores + scenarioBonusCores,
              rpDelta: sim.finalState.rpReward + scenarioBonusRp,
              opponentRank: sim.finalState.opponentRank,
              mode: sim.finalState.mode,
              fromScenario: battle.from_scenario,
            });
          }

          if (battle.from_scenario && activeScenarioRecord) {
            db.scenario_participation.push({
              id: `scp-${crypto.randomBytes(6).toString('hex')}`,
              scenario_id: activeScenarioRecord.scenario_id,
              day: player.scenario_day,
              player_id: playerId,
              telegram_id: telegramId,
              cleared: won,
              battle_id: battleId,
              timestamp: new Date().toISOString(),
            });
          }

          // Apply unique Shadow Extraction if Sovereign's Echo extracted a card and rewards aren't restricted
          if (won && !rewardsBlocked && sim.finalState.extractedShadow) {
            const sourceId =
              sim.finalState.extractedShadow.sourceCardId ?? sim.finalState.extractedShadow.id;
            const hasShadowAlready = (db.shadow_cards[playerId] ?? []).some(
              (s) => s.original_card_id === sourceId,
            );
            if (!hasShadowAlready) {
              nextPlayerState = extractAndEquipShadow(nextPlayerState, sim.finalState.extractedShadow);
              emitGlobalLiveFeed(
                db,
                'rare_shadow_extraction',
                `${player.username} extracted Shadow ${sim.finalState.extractedShadow.name}!`,
                { playerId, cardName: sim.finalState.extractedShadow.name, rarity: sim.finalState.extractedShadow.rarity },
              );
            }
          }

          const rpDeltaApplied = nextPlayerState.rp - player.rp;
          applyLedgerSyncedState(
            db,
            player,
            nextPlayerState,
            battle.is_final_trial ? 'FINAL_ASCENSION_TRIAL' : `BATTLE_${battle.mode}_END`,
            battleId,
          );

          // Persist surviving card HP and permanently destroy 0 HP cards to Graveyard + clear deck slots
          persistBattleCardStates(db, playerId, sim.finalState, battleId);

          const anomalies = runAnomalyScan({
            player,
            cards: db.cards_inventory[playerId] ?? [],
            ledger: db.ledger,
            recentRpDelta: rpDeltaApplied,
            ip,
          });
          if (anomalies.length > 0) {
            db.anticheat_logs.push(...anomalies);
          }
        }
      }

      return {
        status: 200 as const,
        battleId,
        outcomeHash: sim.outcomeHash,
        clashedDuel: sanitizeDuelForClient(sim.clashedState),
        nextDuel: sanitizeDuelForClient(sim.finalState),
        player: toClientPlayerState(db, playerId),
        rewardsBlocked,
      };
    });

    if (outcome.status !== 200) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json(outcome);
  });

  app.post('/api/battle/practice-reset', requireAuth, enforceRateLimit('battle-assign'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const { battleId, op } = req.body ?? {};
    if (!isValidIdString(battleId)) {
      res.status(400).json({ error: 'Invalid battleId.' });
      return;
    }
    const resetOp: 'turn' | 'phase' = op === 'phase' ? 'phase' : 'turn';

    const out = await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      const battle = db.battles[battleId];
      if (!battle || !battle.player_ids.includes(playerId)) {
        return { status: 404 as const, error: 'Battle not found.' };
      }
      if (!battle.is_practice && !battle.duel_state.isPractice) {
        return { status: 400 as const, error: 'Reset is only allowed in Practice Room battles.' };
      }

      if (resetOp === 'turn') {
        const current = battle.duel_state;
        const reclaimed: ArenaCard[] = [];
        const nextSlots = { ...current.playerSlots };
        for (const role of ROLE_SLOTS) {
          const card = nextSlots[role];
          if (card && !current.playerSlotsLocked[role]) {
            reclaimed.push(card);
            nextSlots[role] = null;
          }
        }
        const existingHandIds = new Set(current.playerHand.map((c) => c.id));
        const nextHand = [...current.playerHand, ...reclaimed.filter((c) => !existingHandIds.has(c.id))];
        const nextDuel: ColiseumDuelState = {
          ...current,
          phase: 'PLANNING',
          playerSlots: nextSlots,
          playerHand: nextHand,
          pendingPlayerFormation: null,
          pendingOpponentFormation: null,
          combatLog: ['Practice turn reset — arrange any slots or test math again.', current.combatLog[1]],
        };
        battle.duel_state = nextDuel;
        battle.status = 'PLANNING';
        battle.deploy_state = null;
        battle.updated_at = new Date().toISOString();
        return { status: 200 as const, battleId, duel: sanitizeDuelForClient(nextDuel) };
      }

      // Full Practice battle restart (Phase 1)
      const clientPlayer = toClientPlayerState(db, playerId);
      const practiceBotDifficulty = battle.duel_state.practiceBotDifficulty ?? db.game_config?.practiceBotDifficulty ?? 'PASSIVE';
      const duel = createBattleStateFromPlayer({
        deck: getPlayerCombinedDeck(db, playerId),
        deckSlots: clientPlayer.deckSlots,
        shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
        mode: '1v1',
        playerName: clientPlayer.username,
        playerRank: clientPlayer.rank,
        playerWinStreak: clientPlayer.streak,
        isPractice: true,
        practiceBotDifficulty,
        elementsEnabled: battle.duel_state.elementsEnabled ?? db.game_config?.elementsEnabled ?? true,
        customOpponentPool: buildAiOpponentPoolForRank(db, 'E'),
        opponentName: '@TrainingDummy',
        opponentRank: 'E',
        opponentRankLabel: `PRACTICE · ${practiceBotDifficulty} DUMMY`,
        balanceConfig: db.game_config,
        playerLivingArt: Boolean(clientPlayer.livingCardArt),
        opponentLivingArt: false,
      });
      battle.balance_config_snapshot = { ...DEFAULT_GAME_CONFIG, ...(db.game_config ?? {}) };
      battle.duel_state = duel;
      battle.resolved_state = null;
      battle.deploy_state = null;
      battle.outcome_hash = null;
      battle.used_outcome_hashes = [];
      battle.status = 'PLANNING';
      battle.updated_at = new Date().toISOString();
      return { status: 200 as const, battleId, duel: sanitizeDuelForClient(duel) };
    });

    if (out.status !== 200) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json(out);
  });

  app.get('/api/skills/catalog', requireAuth, enforceRateLimit('default'), async (_req: AuthedRequest, res: Response) => {
    const skills = await store.readOnly((db) => {
      hydrateDbDefaults(db);
      return Object.values(db.skill_registry ?? {}).filter((s) => s.active !== false);
    });
    res.json({ skills });
  });

  app.post('/api/skills/activate', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const { skillId, battleId, duel: clientDuel, friendlyCardIds, playerSlotRole, enemySlotRole, enemyCardId, nerfStat } = req.body ?? {};
    if (!isValidIdString(skillId, 64)) {
      res.status(400).json({ error: 'Invalid skillId.' });
      return;
    }

    const out = await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      const player = db.players[playerId];
      if (!player) return { status: 404 as const, error: 'Player not found.' };

      const skill = db.skill_registry?.[skillId];
      if (!skill || skill.active === false) {
        return { status: 404 as const, error: `Skill '${skillId}' not found or inactive.` };
      }

      const ownedSet = new Set(player.owned_skill_ids ?? []);
      const equippedSet = new Set(player.equipped_skill_ids ?? []);
      if (!equippedSet.has(skillId) && !ownedSet.has(skillId)) {
        return { status: 403 as const, error: `Skill '${skill.name}' is not owned or equipped.` };
      }

      const battle = isValidIdString(battleId) ? db.battles[battleId] : undefined;
      if (battle && !battle.player_ids.includes(playerId)) {
        return { status: 403 as const, error: 'Not authorized for this battle.' };
      }
      const targetDuel = (battle ? battle.duel_state : clientDuel) as ColiseumDuelState | undefined;
      if (!targetDuel || typeof targetDuel !== 'object' || !targetDuel.playerSlots) {
        return { status: 400 as const, error: 'Active duel state required to activate skill.' };
      }

      const nowMs = Date.now();
      const cooldownUntil = player.skill_cooldowns?.[skillId];
      const act = activateSkillInDuel(targetDuel, {
        skill,
        friendlyCardIds: Array.isArray(friendlyCardIds) ? friendlyCardIds.map(String) : undefined,
        playerSlotRole: ROLE_SLOTS.includes(playerSlotRole) ? (playerSlotRole as RoleSlot) : undefined,
        enemySlotRole: ROLE_SLOTS.includes(enemySlotRole) ? (enemySlotRole as RoleSlot) : undefined,
        enemyCardId: typeof enemyCardId === 'string' ? enemyCardId : undefined,
        nerfStat: (nerfStat === 'ATK' || nerfStat === 'DEF' || nerfStat === 'HP'
          ? nerfStat
          : undefined) as SkillBoostStat | undefined,
        cooldownReadyAtMs: cooldownUntil,
        nowMs,
      });

      if (!act.ok || !act.activation) {
        return { status: 400 as const, error: act.error ?? 'Skill activation rejected.' };
      }

      if (battle) {
        battle.duel_state = act.nextDuel;
        battle.updated_at = new Date().toISOString();
      }

      const cooldownStartedSec = act.activation.cooldownStartedSec ?? 0;
      const cooldownUntilMs: number | null =
        act.cooldownUntilMs ?? (cooldownStartedSec > 0 ? nowMs + cooldownStartedSec * 1000 : null);
      if (cooldownUntilMs !== null) {
        player.skill_cooldowns = {
          ...(player.skill_cooldowns ?? {}),
          [skillId]: cooldownUntilMs,
        };
      }
      player.updated_at = new Date().toISOString();

      return {
        status: 200 as const,
        ok: true,
        activation: act.activation,
        duel: battle ? sanitizeDuelForClient(act.nextDuel) : act.nextDuel,
        player: toClientPlayerState(db, playerId),
        cooldownUntilMs,
        cooldownStartedSec,
      };
    });

    if (out.status !== 200) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json(out);
  });

  app.post('/api/skills/pick-rank', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const rank = String(req.body?.rank ?? '').toUpperCase() as PlayerRank;
    const skillId = typeof req.body?.skillId === 'string' ? req.body.skillId.trim() : '';
    if (!isValidIdString(skillId, 64)) {
      res.status(400).json({ error: 'Invalid skillId.' });
      return;
    }
    const out = await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      const player = db.players[playerId];
      if (!player) return { status: 404 as const, error: 'Player not found.' };
      if (player.rank_skill_choices?.[rank]) {
        return { status: 409 as const, error: `Rank ${rank} skill choice is permanent and already selected.` };
      }
      const catalog = Object.values(db.skill_registry ?? {}).filter((s) => s.active !== false);
      const pool = getRankSkillChoicesForTier(catalog, rank);
      const chosen = pool.find((s) => s.skill_id === skillId);
      if (!chosen) {
        return { status: 400 as const, error: `Skill '${skillId}' is not a valid Rank ${rank} choice.` };
      }
      player.rank_skill_choices = { ...(player.rank_skill_choices ?? {}), [rank]: chosen.skill_id };
      const owned = new Set(player.owned_skill_ids ?? []);
      owned.add(chosen.skill_id);
      player.owned_skill_ids = Array.from(owned);
      player.skill_levels[chosen.skill_id] = player.skill_levels[chosen.skill_id] ?? 1;
      player.updated_at = new Date().toISOString();
      return {
        status: 200 as const,
        rank,
        skillId: chosen.skill_id,
        player: toClientPlayerState(db, playerId),
      };
    });
    if (out.status !== 200) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json(out);
  });

  app.post('/api/skills/claim-reward', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const skillId = typeof req.body?.skillId === 'string' ? req.body.skillId.trim() : '';
    const sourceId = typeof req.body?.sourceId === 'string' ? req.body.sourceId.trim().slice(0, 64) : 'quest-reward';
    if (!isValidIdString(skillId, 64)) {
      res.status(400).json({ error: 'Invalid skillId.' });
      return;
    }
    const out = await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      const player = db.players[playerId];
      if (!player) return { status: 404 as const, error: 'Player not found.' };
      const skill = db.skill_registry?.[skillId];
      if (!skill || skill.active === false) {
        return { status: 404 as const, error: `Skill '${skillId}' not found or inactive.` };
      }
      if (skill.type !== 'SPECIAL') {
        return { status: 400 as const, error: 'Only SPECIAL skills can be claimed as quest/scenario rewards.' };
      }
      const owned = new Set(player.owned_skill_ids ?? []);
      const alreadyOwned = owned.has(skill.skill_id);
      if (!alreadyOwned) {
        owned.add(skill.skill_id);
        player.owned_skill_ids = Array.from(owned);
        player.skill_levels[skill.skill_id] = player.skill_levels[skill.skill_id] ?? 1;
        player.updated_at = new Date().toISOString();
        pushPlayerMailboxNotification(db, player.player_id, {
          category: 'GIFT',
          title: 'Special Skill Unlocked',
          message: `${skill.name} — ${getSkillEffectSummary(skill)}`,
          details: `Reward Source: ${sourceId}`,
        });
      }
      return {
        status: 200 as const,
        skillId: skill.skill_id,
        alreadyOwned,
        player: toClientPlayerState(db, playerId),
      };
    });
    if (out.status !== 200) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json(out);
  });

  app.post('/api/card/repair', requireAuth, async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const cardId = typeof req.body?.cardId === 'string' ? req.body.cardId.trim() : '';
    if (!isValidIdString(cardId)) {
      res.status(400).json({ error: 'Invalid cardId.' });
      return;
    }
    const result = await store.runTransaction((db) =>
      repairPlayerCardOnServer(db, playerId, cardId),
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ cost: result.cost, restoredHp: result.restoredHp, player: result.player });
  });

  /* ------------------------------------------------------------------ */
  /* 5. PACK OPENING (SERVER RNG, ATOMIC)                               */
  /* ------------------------------------------------------------------ */
  app.post('/api/packs/open', requireAuth, enforceRateLimit('pack-open'), async (req: AuthedRequest, res: Response) => {
    const { playerId, ip } = req.authCtx!;
    const packId = isValidIdString(req.body?.packId, 64) ? req.body.packId : 'obsidian-rune-pack';

    const outcome = await store.runTransaction((db) => {
      const player = db.players[playerId];
      if (!player) return { status: 404 as const, error: 'Player not found.' };

      const clientPlayer = toClientPlayerState(db, playerId);
      // Use server CSPRNG seed after showcase packs (or always when admin customized pack/card pool)
      const serverSeed = crypto.randomInt(10_000, 9_999_999);
      const activeCardPool = Object.values(db.global_cards).filter((c) => c.active && c.deleted !== true);
      const effectivePackPrice = Math.max(0, Math.round(db.game_config?.packPrice ?? db.pack_config.packPrice ?? 40));

      // Strict authoritative Core balance verification before opening pack
      if (player.cores < effectivePackPrice) {
        return {
          status: 400 as const,
          error: `Not enough Cores — need ${effectivePackPrice}`,
        };
      }

      const hasCustomPackOrCards =
        effectivePackPrice !== 40 ||
        Object.keys(db.pack_config.cardWeightOverrides).length > 0 ||
        Boolean(db.pack_config.updatedAt) ||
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
          status: 400 as const,
          error: packRes.error ?? `Not enough Cores — need ${effectivePackPrice}`,
        };
      }

      // Atomically increment mintedCount & existingCount and assign serial/supply/effect metadata to drops
      const nowPackIso = new Date().toISOString();
      for (const drop of packRes.opened.cards) {
        const templateId = drop.card.sourceCardId ?? drop.card.id;
        const gc = db.global_cards[templateId];
        if (!drop.isDuplicate && gc) {
          const prevExisting = typeof gc.existingCount === 'number' ? gc.existingCount : (gc.mintedCount ?? 0);
          const nextSerial = (gc.mintedCount ?? 0) + 1;
          const nextExisting = prevExisting + 1;
          gc.mintedCount = nextSerial;
          gc.existingCount = nextExisting;
          gc.version = (gc.version ?? 1) + 1;
          gc.updated_at = nowPackIso;
          drop.card.serialNumber = nextSerial;
          drop.card.existingCount = nextExisting;
          drop.card.maxSupply = gc.maxSupply ?? null;
          drop.card.location = 'HAND';
          drop.card.version = 1;
          drop.card.acquiredAt = nowPackIso;
          const stateCard = packRes.nextState.deck.find((c) => c.id === drop.card.id);
          if (stateCard) {
            stateCard.serialNumber = nextSerial;
            stateCard.existingCount = nextExisting;
            stateCard.maxSupply = gc.maxSupply ?? null;
            stateCard.location = 'HAND';
            stateCard.version = 1;
            stateCard.acquiredAt = nowPackIso;
          }
          appendSupplyAuditLog(db, {
            template_id: templateId,
            instance_id: drop.card.id,
            serial_number: nextSerial,
            player_id: playerId,
            action: 'MINT',
            delta: 1,
            existing_before: prevExisting,
            existing_after: nextExisting,
            reason: `PACK_OPEN:${packId}`,
            nowIso: nowPackIso,
          });
        } else if (gc) {
          drop.card.existingCount = typeof gc.existingCount === 'number' ? gc.existingCount : (gc.mintedCount ?? 0);
          drop.card.maxSupply = gc.maxSupply ?? null;
        }
        const effectDef = drop.card.effectId ? db.effect_registry[drop.card.effectId] : undefined;
        if (!drop.card.effectParams && gc?.effectParams) {
          drop.card.effectParams = { ...gc.effectParams };
        } else if (!drop.card.effectParams && effectDef?.params) {
          drop.card.effectParams = { ...effectDef.params };
        }
        const stCard = packRes.nextState.deck.find((c) => c.id === drop.card.id);
        if (stCard && !stCard.effectParams && drop.card.effectParams) {
          stCard.effectParams = { ...drop.card.effectParams };
        }
        if (drop.card.rarity === 'SHADOW' || drop.card.penaltyTag?.includes('FROZEN')) {
          drop.card.frozen = true;
        }
      }

      applyLedgerSyncedState(db, player, packRes.nextState, `PACK_OPEN:${packId}`);
      db.packs_openings.push({
        id: `pck-${crypto.randomBytes(8).toString('hex')}`,
        player_id: playerId,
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
        cards: db.cards_inventory[playerId] ?? [],
        ledger: db.ledger,
        ip,
      });
      if (anomalies.length > 0) db.anticheat_logs.push(...anomalies);

      return {
        status: 200 as const,
        opened: packRes.opened,
        weightMode: db.pack_config.cardWeightMode ?? 'relative',
        player: toClientPlayerState(db, playerId),
      };
    });

    if (outcome.status !== 200) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json(outcome);
  });

  /* ------------------------------------------------------------------ */
  /* 6. CARD BURNING UPGRADE (ATOMIC + STRICT CAPS)                     */
  /* ------------------------------------------------------------------ */
  app.post('/api/cards/burn', requireAuth, enforceRateLimit('card-burn'), async (req: AuthedRequest, res: Response) => {
    const { playerId, ip } = req.authCtx!;
    const { targetCardId, fodderCardId, fodderCardIds } = req.body ?? {};
    const requestedFodderIds: string[] = Array.isArray(fodderCardIds)
      ? fodderCardIds.filter((id): id is string => isValidIdString(id))
      : isValidIdString(fodderCardId)
        ? [fodderCardId]
        : [];
    if (!isValidIdString(targetCardId) || requestedFodderIds.length === 0) {
      res.status(400).json({ error: 'Valid targetCardId and fodderCardId(s) are required.' });
      return;
    }

    const uniqueFodderIds = Array.from(new Set(requestedFodderIds));
    if (uniqueFodderIds.includes(targetCardId)) {
      res.status(400).json({ error: 'Cannot burn a card into itself.' });
      return;
    }

    const outcome = await store.runTransaction((db) => {
      const player = db.players[playerId];
      if (!player) return { status: 404 as const, error: 'Player not found.' };

      const clientPlayer = toClientPlayerState(db, playerId);
      const ownedIds = new Set(clientPlayer.deck.map((c) => c.id));
      if (!ownedIds.has(targetCardId)) {
        return { status: 404 as const, error: 'Target card not owned by player.' };
      }
      const missingFuel = uniqueFodderIds.find((id) => !ownedIds.has(id));
      if (missingFuel) {
        return { status: 404 as const, error: `Fuel card ${missingFuel} not found in inventory.` };
      }

      const multiRes = burnMultipleCardsToUpgrade(clientPlayer, targetCardId, uniqueFodderIds);
      if (multiRes.error || multiRes.burnedCards.length === 0 || !multiRes.updatedCard) {
        return { status: 400 as const, error: multiRes.error ?? 'Card burn rejected.' };
      }

      applyLedgerSyncedState(db, player, multiRes.nextState, 'CARD_BURN_UPGRADE');

      // Decrement global card supply existingCount atomically for permanently burned fuel cards
      const burnedSet = new Set(multiRes.burnedCards.map((bc) => bc.id));
      const nowBurnIso = new Date().toISOString();
      for (const bc of multiRes.burnedCards) {
        const srcId = bc.sourceCardId ?? bc.id;
        const gc = db.global_cards[srcId];
        if (gc) {
          const cur = typeof gc.existingCount === 'number' ? gc.existingCount : (gc.mintedCount ?? 0);
          gc.existingCount = Math.max(0, cur - 1);
          gc.version = (gc.version ?? 1) + 1;
          gc.updated_at = nowBurnIso;
          appendRealtimeEvent(db, 'GLOBAL', {
            type: 'supply_updated',
            templateId: srcId,
            existing: gc.existingCount,
            max: gc.maxSupply ?? null,
          });
          if (gc.existingCount === 0) {
            emitGlobalLiveFeed(db, 'supply_milestone', `${gc.name} supply hit 0 remaining!`, {
              templateId: srcId,
              existing: 0,
              max: gc.maxSupply ?? null,
            });
          }
        }
        const curBefore = gc ? (typeof gc.existingCount === 'number' ? gc.existingCount + 1 : (gc.mintedCount ?? 1)) : 0;
        const nextAfter = gc ? gc.existingCount ?? 0 : 0;
        appendSupplyAuditLog(db, {
          template_id: srcId,
          instance_id: bc.id,
          serial_number: bc.serialNumber,
          player_id: playerId,
          action: 'BURN',
          delta: gc ? nextAfter - curBefore : 0,
          existing_before: curBefore,
          existing_after: nextAfter,
          reason: `CARD_BURN_UPGRADE:${targetCardId}`,
          nowIso: nowBurnIso,
        });
      }
      if ((multiRes.updatedCard.upgradeLevel ?? 0) >= 5) {
        emitGlobalLiveFeed(db, 'card_max_burned', `${player.username} max-burned ${multiRes.updatedCard.name}!`, {
          playerId,
          cardName: multiRes.updatedCard.name,
        });
      }
      // Double-enforce permanent destruction of burned fuel IDs across inventory, shadows, and deck slots
      db.cards_inventory[playerId] = (db.cards_inventory[playerId] ?? []).filter(
        (r) => !burnedSet.has(r.card_id),
      );
      db.shadow_cards[playerId] = (db.shadow_cards[playerId] ?? []).filter(
        (s) => !burnedSet.has(s.monochrome_copy_data.id),
      );
      player.deck_slots = player.deck_slots.map((id) => (id && burnedSet.has(id) ? null : id));

      // Record burned fodder IDs on target card record in cards_inventory
      const invTarget = (db.cards_inventory[playerId] ?? []).find(
        (r) => r.card_id === targetCardId,
      );
      if (invTarget) {
        const existingBurned = new Set(invTarget.burned_from);
        for (const bc of multiRes.burnedCards) {
          if (!existingBurned.has(bc.id)) {
            existingBurned.add(bc.id);
            invTarget.burned_from.push(bc.id);
          }
        }
        invTarget.version = (invTarget.version ?? 1) + 1;
      }

      // Append durable burn ledger log (zero delta keeps checkLedgerDrift exact)
      appendLedgerEntry(db, {
        player_id: player.player_id,
        delta_type: 'CORES',
        delta_amount: 0,
        balance_after: player.cores,
        reason: `CARD_BURN:${targetCardId}:${Array.from(burnedSet).join(',')}`.slice(0, 120),
      });

      const anomalies = runAnomalyScan({
        player,
        cards: db.cards_inventory[playerId] ?? [],
        ledger: db.ledger,
        ip,
      });
      if (anomalies.length > 0) db.anticheat_logs.push(...anomalies);

      return {
        status: 200 as const,
        burnedCard: multiRes.burnedCards[0]!,
        burnedCards: multiRes.burnedCards,
        updatedCard: multiRes.updatedCard,
        gainAtk: multiRes.gainAtk,
        gainDef: multiRes.gainDef,
        gainHp: multiRes.gainHp,
        player: toClientPlayerState(db, playerId),
      };
    });

    if (outcome.status !== 200) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json(outcome);
  });

  /* ------------------------------------------------------------------ */
  /* 7. PASSIVE SKILLS (EQUIP / UNEQUIP / UPGRADE)                      */
  /* ------------------------------------------------------------------ */
  app.post('/api/skills/equip', requireAuth, enforceRateLimit('skills-equip'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const { action, skillId, replaceSlotIdx } = req.body ?? {};
    if (!isValidIdString(skillId, 64)) {
      res.status(400).json({ error: 'Invalid skillId.' });
      return;
    }

    const op = action === 'unequip' || action === 'upgrade' ? action : 'equip';

    const outcome = await store.runTransaction((db) => {
      const player = db.players[playerId];
      if (!player) return { status: 404 as const, error: 'Player not found.' };

      const clientPlayer = toClientPlayerState(db, playerId);

      if (op === 'unequip') {
        const resUnequip = unequipPassiveSkill(clientPlayer, skillId);
        if (!resUnequip.removed) {
          return { status: 400 as const, error: resUnequip.message };
        }
        applyLedgerSyncedState(db, player, resUnequip.nextState, `SKILL_UNEQUIP:${skillId}`);
        return {
          status: 200 as const,
          action: 'unequipped',
          message: resUnequip.message,
          player: toClientPlayerState(db, playerId),
        };
      }

      if (op === 'upgrade') {
        const resUpgrade = upgradePassiveSkill(clientPlayer, skillId);
        if (!resUpgrade.upgraded) {
          return { status: 400 as const, error: resUpgrade.error ?? 'Upgrade failed.' };
        }
        applyLedgerSyncedState(db, player, resUpgrade.nextState, `SKILL_UPGRADE:${skillId}`);
        return {
          status: 200 as const,
          action: 'upgraded',
          newLevel: resUpgrade.newLevel,
          cost: resUpgrade.cost,
          message: `Upgraded to Tier ${resUpgrade.newLevel}`,
          player: toClientPlayerState(db, playerId),
        };
      }

      const slotChoice =
        typeof replaceSlotIdx === 'number' && Number.isInteger(replaceSlotIdx)
          ? replaceSlotIdx
          : undefined;
      const resEquip = equipPassiveSkill(clientPlayer, skillId, slotChoice);
      if (resEquip.action === 'invalid') {
        return { status: 400 as const, error: resEquip.message };
      }
      if (resEquip.action === 'slots_full' || resEquip.action === 'already_equipped') {
        return {
          status: 200 as const,
          action: resEquip.action,
          slotIndex: resEquip.slotIndex,
          message: resEquip.message,
          player: clientPlayer,
        };
      }

      applyLedgerSyncedState(db, player, resEquip.nextState, `SKILL_EQUIP:${skillId}`);
      return {
        status: 200 as const,
        action: resEquip.action,
        slotIndex: resEquip.slotIndex,
        message: resEquip.message,
        player: toClientPlayerState(db, playerId),
      };
    });

    if (outcome.status !== 200) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json(outcome);
  });

  /* ------------------------------------------------------------------ */
  /* 8. S-RANK LEADERBOARD & SEASON ELIGIBILITY                         */
  /* ------------------------------------------------------------------ */
  app.get('/api/leaderboard/s-rank', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const board = await store.readOnly((db) => buildServerSRankLeaderboard(db, playerId));
    res.json(board);
  });

  /* ------------------------------------------------------------------ */
  /* 9. DECK SLOTS, FOILS, STANCE, SCENARIO, ASCENSION, SETTINGS        */
  /* ------------------------------------------------------------------ */
  app.post('/api/player/deck-slot', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const { action, cardId, preferredSlotIdx } = req.body ?? {};
    if (action !== 'suggest' && !isValidIdString(cardId)) {
      res.status(400).json({ error: 'Invalid cardId.' });
      return;
    }

    const result = await store.runTransaction((db) => {
      const player = db.players[playerId];
      if (!player) return { status: 404 as const, error: 'Player not found.' };
      const clientPlayer = toClientPlayerState(db, playerId);

      if (action === 'suggest') {
        const suggestion = suggestOptimalDeckSlots(clientPlayer.deck);
        const equippedSet = new Set(suggestion.slots.filter((id): id is string => id !== null));
        const nextState = {
          ...clientPlayer,
          deckSlots: suggestion.slots,
          deck: clientPlayer.deck.map((c) => ({ ...c, equipped: equippedSet.has(c.id) })),
        };
        applyLedgerSyncedState(db, player, nextState, 'DECK_SUGGEST_AUTOFILL');
        return {
          status: 200 as const,
          action: 'suggest',
          hasFullCore: suggestion.hasFullCore,
          message: suggestion.summary,
          player: toClientPlayerState(db, playerId),
        };
      }

      if (action === 'sacrifice') {
        const sac = sacrificeDeckCard(clientPlayer, cardId);
        if (!sac.sacrificed) {
          return { status: 400 as const, error: 'Cannot sacrifice selected card.' };
        }
        const srcId = sac.sacrificed.sourceCardId ?? sac.sacrificed.id;
        const gc = db.global_cards?.[srcId];
        if (gc) {
          const cur = typeof gc.existingCount === 'number' ? gc.existingCount : (gc.mintedCount ?? 0);
          gc.existingCount = Math.max(0, cur - 1);
          gc.version = (gc.version ?? 1) + 1;
          gc.updated_at = new Date().toISOString();
        }
        const sacCurBefore = gc ? (typeof gc.existingCount === 'number' ? gc.existingCount + 1 : (gc.mintedCount ?? 1)) : 0;
        const sacNextAfter = gc ? gc.existingCount ?? 0 : 0;
        appendSupplyAuditLog(db, {
          template_id: srcId,
          instance_id: sac.sacrificed.id,
          serial_number: sac.sacrificed.serialNumber,
          player_id: playerId,
          action: 'BURN',
          delta: gc ? sacNextAfter - sacCurBefore : 0,
          existing_before: sacCurBefore,
          existing_after: sacNextAfter,
          reason: 'CARD_SACRIFICE',
        });
        applyLedgerSyncedState(db, player, sac.nextState, `CARD_SACRIFICE:${cardId}`);
        return {
          status: 200 as const,
          action: 'sacrificed',
          coresGained: sac.coresGained,
          sacrificedName: sac.sacrificed.name,
          player: toClientPlayerState(db, playerId),
        };
      }

      const slotChoice =
        typeof preferredSlotIdx === 'number' && Number.isInteger(preferredSlotIdx)
          ? preferredSlotIdx
          : undefined;
      const toggled = toggleDeckCardSlot(clientPlayer, cardId, slotChoice);
      if (toggled.action === 'blocked') {
        return { status: 400 as const, error: toggled.message };
      }
      applyLedgerSyncedState(db, player, toggled.nextState, 'DECK_SLOT_UPDATE');
      return {
        status: 200 as const,
        action: toggled.action,
        slotIndex: toggled.slotIndex,
        message: toggled.message,
        player: toClientPlayerState(db, playerId),
      };
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/player/foil', requireAuth, enforceRateLimit('default'), async (_req: AuthedRequest, res: Response) => {
    res.status(410).json({ error: 'Holo foil effects have been removed.' });
  });

  app.post('/api/player/scenario', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const action = req.body?.action;
    if (action !== 'reveal' && action !== 'advance') {
      res.status(400).json({ error: 'Invalid scenario action.' });
      return;
    }
    const result = await store.runTransaction((db) => {
      const player = db.players[playerId];
      if (!player) return null;
      const clientPlayer = toClientPlayerState(db, playerId);
      const next =
        action === 'reveal' ? revealHiddenRule(clientPlayer) : advanceScenarioDay(clientPlayer);
      applyLedgerSyncedState(
        db,
        player,
        next,
        action === 'reveal' ? 'SCENARIO_REVEAL_RULE' : 'SCENARIO_ADVANCE_DAY',
      );
      return { player: toClientPlayerState(db, playerId) };
    });
    if (!result) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }
    res.json(result);
  });

  app.post('/api/player/ascension', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const action = req.body?.action;
    if (
      action !== 'accept' &&
      action !== 'decline' &&
      action !== 'new-season' &&
      action !== 'dismiss-transition'
    ) {
      res.status(400).json({ error: 'Invalid ascension action.' });
      return;
    }
    const result = await store.runTransaction((db) => {
      const player = db.players[playerId];
      if (!player) return null;
      const clientPlayer = toClientPlayerState(db, playerId);
      const next =
        action === 'accept'
          ? acceptAscension(clientPlayer)
          : action === 'decline'
            ? declineAscension(clientPlayer)
            : action === 'new-season'
              ? startNewSeason(clientPlayer)
              : dismissRankTransition(clientPlayer);
      applyLedgerSyncedState(db, player, next, `ASCENSION_${String(action).toUpperCase()}`);
      return { player: toClientPlayerState(db, playerId) };
    });
    if (!result) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }
    res.json(result);
  });

  app.post('/api/player/settings', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const { scanlinesEnabled, particlesEnabled } = req.body ?? {};
    const result = await store.runTransaction((db) => {
      const player = db.players[playerId];
      if (!player) return null;
      if (typeof scanlinesEnabled === 'boolean') player.scanlines_enabled = scanlinesEnabled;
      if (typeof particlesEnabled === 'boolean') player.particles_enabled = particlesEnabled;
      player.updated_at = new Date().toISOString();
      return { player: toClientPlayerState(db, playerId) };
    });
    if (!result) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }
    res.json(result);
  });

  /* ------------------------------------------------------------------ */
  /* 9B. TELEGRAM STARS STORE (COSMETICS & LIVING CARD ART)             */
  /* ------------------------------------------------------------------ */
  app.get('/api/store/catalog', requireAuth, enforceRateLimit('default'), async (req: AuthedRequest, res: Response) => {
    const { playerId } = req.authCtx!;
    const out = await store.readOnly((db) => {
      if (!db.players[playerId]) return null;
      return {
        items: buildPlayerStoreCatalog(db, playerId),
        player: toClientPlayerState(db, playerId),
      };
    });
    if (!out) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }
    res.json(out);
  });

  const handleStarInvoice = async (req: AuthedRequest, res: Response) => {
    const { playerId, telegramId } = req.authCtx!;
    const itemId = String(req.body?.item_id ?? req.body?.itemId ?? '') as StoreItemId;

    const tx = await store.runTransaction((db) => {
      const player = db.players[playerId];
      if (!player) return { status: 404 as const, error: 'Player not found.' };
      const catalog = buildPlayerStoreCatalog(db, playerId);
      const item = catalog.find((it) => it.id === itemId);
      if (!item) return { status: 400 as const, error: 'Unknown Store item.' };

      const allowRenew = item.id === 'living-card-art' && Boolean(req.body?.renew);
      if (item.owned && !allowRenew) {
        return {
          status: 200 as const,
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
          status: 200 as const,
          unlockedImmediately: true,
          isGiftedFree: Boolean(item.isGiftedFree),
          isPriceless: Boolean(item.isPriceless),
          itemId: item.id,
          itemTitle: item.title,
          player: nextPlayer ?? toClientPlayerState(db, playerId),
        };
      }

      const invoiceId = `inv-${crypto.randomBytes(6).toString('hex')}`;
      const cfg = ensureStoreConfig(db);
      const payload = JSON.stringify({
        invoiceId,
        telegramId,
        itemId: item.id,
      });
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
        status: 200 as const,
        invoiceId,
        payload,
        item,
        amountStars: effectiveStars,
      };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }

    if ('alreadyOwned' in tx && tx.alreadyOwned) {
      res.json({ alreadyOwned: true, itemId, player: tx.player });
      return;
    }

    if ('unlockedImmediately' in tx && tx.unlockedImmediately) {
      res.json({
        unlockedImmediately: true,
        isGiftedFree: tx.isGiftedFree,
        isPriceless: tx.isPriceless,
        itemId: tx.itemId,
        itemTitle: tx.itemTitle,
        player: tx.player,
      });
      return;
    }

    const botToken = getTelegramBotToken();
    const shouldCallTelegram = Boolean(botToken) && process.env.NODE_ENV !== 'test';
    if (shouldCallTelegram && botToken) {
      try {
        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/createInvoiceLink`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: tx.item!.title.slice(0, 32),
            description: tx.item!.subtitle.slice(0, 255),
            payload: tx.payload,
            provider_token: '',
            currency: 'XTR',
            prices: [{ label: tx.item!.title.slice(0, 32), amount: tx.amountStars }],
          }),
        });
        const tgJson = (await tgRes.json().catch(() => ({}))) as { ok?: boolean; result?: string };
        if (tgJson.ok && typeof tgJson.result === 'string' && tgJson.result.startsWith('https://')) {
          res.json({
            invoiceId: tx.invoiceId,
            invoiceUrl: tgJson.result,
            payload: tx.payload,
            amountStars: tx.amountStars,
            itemId: tx.item!.id,
            currency: 'XTR',
          });
          return;
        }
      } catch {
        // Fallback cleanly to preview checkout token when Telegram API cannot be reached
      }
    }

    res.json({
      invoiceId: tx.invoiceId,
      payload: tx.payload,
      previewCheckout: true,
      previewToken: `preview-${tx.invoiceId}`,
      amountStars: tx.amountStars,
      itemId: tx.item!.id,
      currency: 'XTR',
    });
  };

  const handleVerifyStars = async (req: AuthedRequest, res: Response) => {
    const { playerId, telegramId } = req.authCtx!;
    let invoiceId = String(req.body?.invoiceId ?? '').trim();
    const rawPayload = req.body?.payload;
    let payloadTelegramId: string | undefined;
    if (typeof rawPayload === 'string' && rawPayload.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(rawPayload) as { invoiceId?: string; telegramId?: string; itemId?: string };
        if (!invoiceId && typeof parsed.invoiceId === 'string') {
          invoiceId = parsed.invoiceId.trim();
        }
        if (typeof parsed.telegramId === 'string') {
          payloadTelegramId = parsed.telegramId;
        }
      } catch {
        res.status(400).json({ error: 'Malformed Telegram Stars payload.' });
        return;
      }
    } else if (rawPayload && typeof rawPayload === 'object') {
      const parsed = rawPayload as { invoiceId?: string; telegramId?: string };
      if (!invoiceId && typeof parsed.invoiceId === 'string') {
        invoiceId = parsed.invoiceId.trim();
      }
      if (typeof parsed.telegramId === 'string') {
        payloadTelegramId = parsed.telegramId;
      }
    }

    if (!invoiceId) {
      res.status(400).json({ error: 'invoiceId or valid payload is required.' });
      return;
    }
    if (payloadTelegramId && payloadTelegramId !== telegramId) {
      res.status(403).json({ error: 'Stars invoice payload does not match authenticated player.' });
      return;
    }

    const rawStatus = typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : 'paid';
    const normalizedStatus: 'paid' | 'cancelled' | 'failed' | 'refunded' =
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
        return { status: 404 as const, error: 'Invoice not found for current player.' };
      }

      if (normalizedStatus === 'cancelled' || normalizedStatus === 'failed') {
        if (inv.status === 'PENDING') {
          inv.status = normalizedStatus === 'cancelled' ? 'CANCELLED' : 'FAILED';
        }
        return {
          status: 200 as const,
          unlocked: false,
          paymentStatus: normalizedStatus,
          itemId: inv.itemId,
          player: toClientPlayerState(db, playerId),
        };
      }

      if (normalizedStatus === 'refunded') {
        inv.status = 'REFUNDED';
        return {
          status: 200 as const,
          unlocked: false,
          refunded: true,
          paymentStatus: 'refunded' as const,
          itemId: inv.itemId,
          player: toClientPlayerState(db, playerId),
        };
      }

      if (inv.status === 'PAID') {
        return {
          status: 200 as const,
          unlocked: true,
          paymentStatus: 'paid' as const,
          itemId: inv.itemId,
          player: toClientPlayerState(db, playerId),
        };
      }

      inv.status = 'PAID';
      inv.paidAt = new Date().toISOString();
      const nextPlayer = applyStoreUnlockToPlayerRecord(db, playerId, inv.itemId);
      return {
        status: 200 as const,
        unlocked: true,
        paymentStatus: 'paid' as const,
        itemId: inv.itemId,
        player: nextPlayer ?? toClientPlayerState(db, playerId),
      };
    });

    if (out.status !== 200) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json(out);
  };

  app.post('/api/store/star-invoice', requireAuth, enforceRateLimit('default'), handleStarInvoice);
  app.post('/api/store/create-invoice', requireAuth, enforceRateLimit('default'), handleStarInvoice);
  app.post('/api/store/verify-stars', requireAuth, enforceRateLimit('default'), handleVerifyStars);
  app.post('/api/store/confirm-purchase', requireAuth, enforceRateLimit('default'), handleVerifyStars);

  /* ------------------------------------------------------------------ */
  /* 10. TELEGRAM BOT WEBHOOK (ADMIN CONSOLE VIA BOT)                   */
  /* ------------------------------------------------------------------ */
  app.post('/api/telegram/webhook', enforceRateLimit('telegram-webhook'), async (req: AuthedRequest, res: Response) => {
    const expectedSecret = getTelegramWebhookSecret();
    if (expectedSecret) {
      const provided = req.get('x-telegram-bot-api-secret-token') ?? '';
      const a = Buffer.from(provided, 'utf8');
      const b = Buffer.from(expectedSecret, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        const ip = getClientIp(req);
        await store.runTransaction((db) => {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: 'webhook-unauthenticated',
              telegram_id: 'webhook',
              ip,
              device_fingerprint: 'telegram-webhook',
              event_type: 'INVALID_WEBHOOK_SECRET',
              severity: 'HIGH',
              details: 'Rejected webhook call with invalid or missing X-Telegram-Bot-Api-Secret-Token',
            }),
          );
        });
        res.status(403).json({ error: 'Forbidden: Invalid webhook secret.' });
        return;
      }
    }

    const update = (req.body && typeof req.body === 'object' ? req.body : {}) as TelegramWebhookUpdate;
    const sendLive =
      process.env.NODE_ENV !== 'test' &&
      req.body?.__dryRun !== true &&
      Boolean(getTelegramBotToken());

    const result = await handleTelegramWebhookUpdate({
      store,
      update,
      ip: getClientIp(req),
      sendToTelegramApi: sendLive,
    });
    res.json(result);
  });

  /* ------------------------------------------------------------------ */
  /* 11. SECURED ADMIN API ENDPOINTS (HMAC + ADMIN_TELEGRAM_IDS)        */
  /* ------------------------------------------------------------------ */
  app.use('/api/admin', enforceRateLimit('admin'), requireAdminAuth);

  app.get('/api/admin/summary', async (_req: AuthedRequest, res: Response) => {
    const summary = await store.readOnly((db) => getAdminSummary(db));
    res.json(summary);
  });

  app.get('/api/admin/effect-templates', (_req: AuthedRequest, res: Response) => {
    res.json({ templates: EFFECT_TEMPLATES });
  });

  app.get('/api/admin/effects', async (_req: AuthedRequest, res: Response) => {
    const effects = await store.readOnly((db) => Object.values(db.effect_registry));
    res.json({ effects });
  });

  app.post('/api/admin/effects', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const out = await store.runTransaction((db) =>
      adminCreateEffect(db, actor, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/skills', async (req: AuthedRequest, res: Response) => {
    const pageNum = Math.max(1, Number.parseInt(String(req.query?.page ?? '1'), 10) || 1);
    const data = await store.readOnly((db) => adminGetSkillsPage(db, pageNum, 12));
    res.json(data);
  });

  app.post('/api/admin/skills', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const out = await store.runTransaction((db) =>
      adminCreateSkill(db, actor, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.patch('/api/admin/skills/:skillId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const skillId = String(req.params.skillId ?? '');
    const out = await store.runTransaction((db) =>
      adminEditSkill(db, actor, skillId, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.patch('/api/admin/skills/:skillId/toggle', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const skillId = String(req.params.skillId ?? '');
    const active = req.body?.active !== undefined ? Boolean(req.body.active) : undefined;
    const out = await store.runTransaction((db) => adminToggleSkill(db, actor, skillId, active));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.delete('/api/admin/skills/:skillId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const skillId = String(req.params.skillId ?? '');
    const force = Boolean(req.body?.force);
    const out = await store.runTransaction((db) => adminDeleteSkill(db, actor, skillId, force));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error, ...(out.data ?? {}) });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/skills/:skillId/gift', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const skillId = String(req.params.skillId ?? '');
    const telegramId = String(req.body?.telegramId ?? '');
    const out = await store.runTransaction((db) =>
      adminGiftSkillToPlayer(db, actor, {
        telegramId,
        skillId,
        adminOverride: Boolean(req.body?.adminOverride),
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/effects/page', async (req: AuthedRequest, res: Response) => {
    const pageNum = Math.max(1, Number.parseInt(String(req.query?.page ?? '1'), 10) || 1);
    const data = await store.readOnly((db) => adminGetEffectsPage(db, pageNum, 10));
    res.json(data);
  });

  app.patch('/api/admin/effects/:effectId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const effectId = String(req.params.effectId ?? '');
    const out = await store.runTransaction((db) =>
      adminEditEffect(db, actor, effectId, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.delete('/api/admin/effects/:effectId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const effectId = String(req.params.effectId ?? '');
    const body = (req.body ?? {}) as Record<string, unknown>;
    const mode = body.mode === 'reassign' || body.mode === 'remove' ? body.mode : undefined;
    const out = await store.runTransaction((db) =>
      adminDeleteEffect(db, actor, effectId, {
        mode,
        reassignEffectId: typeof body.reassignEffectId === 'string' ? body.reassignEffectId : undefined,
        force: Boolean(body.force),
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error, ...(out.data ?? {}) });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/skills', async (req: AuthedRequest, res: Response) => {
    const pageNum = Math.max(1, Number.parseInt(String(req.query?.page ?? '1'), 10) || 1);
    const data = await store.readOnly((db) => adminGetSkillsPage(db, pageNum, 12));
    res.json(data);
  });

  app.post('/api/admin/skills', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const out = await store.runTransaction((db) =>
      adminCreateSkill(db, actor, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.patch('/api/admin/skills/:skillId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const skillId = String(req.params.skillId ?? '');
    const out = await store.runTransaction((db) =>
      adminEditSkill(db, actor, skillId, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.patch('/api/admin/skills/:skillId/toggle', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const skillId = String(req.params.skillId ?? '');
    const active = req.body?.active !== undefined ? Boolean(req.body.active) : undefined;
    const out = await store.runTransaction((db) => adminToggleSkill(db, actor, skillId, active));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.delete('/api/admin/skills/:skillId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const skillId = String(req.params.skillId ?? '');
    const force = Boolean(req.body?.force);
    const out = await store.runTransaction((db) => adminDeleteSkill(db, actor, skillId, force));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error, ...(out.data ?? {}) });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/skills/:skillId/gift', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const skillId = String(req.params.skillId ?? '');
    const telegramId = String(req.body?.telegramId ?? '');
    const out = await store.runTransaction((db) =>
      adminGiftSkillToPlayer(db, actor, {
        telegramId,
        skillId,
        adminOverride: Boolean(req.body?.adminOverride),
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/cards', async (req: AuthedRequest, res: Response) => {
    if (req.query?.page !== undefined) {
      const pageNum = Math.max(1, Number.parseInt(String(req.query.page), 10) || 1);
      const pageData = await store.readOnly((db) => adminGetCardsPage(db, pageNum, 10));
      res.json(pageData);
      return;
    }
    const cards = await store.readOnly((db) => Object.values(db.global_cards));
    res.json({ cards });
  });

  app.post('/api/admin/cards', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const out = await store.runTransaction((db) =>
      adminCreateCard(db, actor, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.patch('/api/admin/cards/:cardId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const cardId = String(req.params.cardId ?? '');
    const out = await store.runTransaction((db) =>
      adminEditCard(db, actor, cardId, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/cards/:cardId/instances', async (req: AuthedRequest, res: Response) => {
    const cardId = String(req.params.cardId ?? '');
    const out = await store.readOnly((db) => adminGetCardInstances(db, cardId));
    res.json(out);
  });

  app.delete('/api/admin/cards/:cardId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const cardId = String(req.params.cardId ?? '');
    const body = (req.body ?? {}) as Record<string, unknown>;
    const mode = body.mode === 'convert_cores' || body.mode === 'remove' ? body.mode : undefined;
    const out = await store.runTransaction((db) =>
      adminDeleteCard(db, actor, cardId, { mode, force: Boolean(body.force) }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error, ...(out.data ?? {}) });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/cards/delete-all', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminDeleteAllCards(db, actor, {
        confirm: Boolean(body.confirm),
        confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
        mode: body.mode === 'convert_cores' || body.mode === 'remove' ? body.mode : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/effects/delete-all', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminDeleteAllEffects(db, actor, {
        confirm: Boolean(body.confirm),
        confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/skills/delete-all', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminDeleteAllSkills(db, actor, {
        confirm: Boolean(body.confirm),
        confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/bots/delete-all', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminDeleteAllBots(db, actor, {
        confirm: Boolean(body.confirm),
        confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/scenarios/delete-all', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminDeleteAllScenarios(db, actor, {
        confirm: Boolean(body.confirm),
        confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/store/items/delete-all', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminDeleteAllStoreItems(db, actor, {
        confirm: Boolean(body.confirm),
        confirmationPhrase: typeof body.confirmationPhrase === 'string' ? body.confirmationPhrase : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/players', async (req: AuthedRequest, res: Response) => {
    const pageNum = Math.max(1, Number.parseInt(String(req.query?.page ?? '1'), 10) || 1);
    const data = await store.readOnly((db) => adminGetPlayersPage(db, pageNum, 20));
    res.json(data);
  });

  app.post('/api/admin/players/:telegramId/adjust', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const telegramId = String(req.params.telegramId ?? '');
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminAdjustPlayerResources(db, actor, {
        telegramId,
        coresDelta: body.coresDelta !== undefined ? Number(body.coresDelta) : undefined,
        rpDelta: body.rpDelta !== undefined ? Number(body.rpDelta) : undefined,
        starsDelta: body.starsDelta !== undefined ? Number(body.starsDelta) : undefined,
        cores: body.cores !== undefined ? Number(body.cores) : undefined,
        rp: body.rp !== undefined ? Number(body.rp) : undefined,
        reason: typeof body.reason === 'string' ? body.reason : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/players/:telegramId/flag', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const telegramId = String(req.params.telegramId ?? '');
    const flagged = req.body?.flagged !== false;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
    const out = await store.runTransaction((db) =>
      adminFlagPlayer(db, actor, telegramId, flagged, reason),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/players/:telegramId/reset-rank', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const telegramId = String(req.params.telegramId ?? '');
    const confirmationPhrase = String(req.body?.confirmationPhrase ?? '');
    const out = await store.runTransaction((db) =>
      adminResetPlayerSeasonRank(db, actor, telegramId, confirmationPhrase),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/players/:telegramId/wipe', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const telegramId = String(req.params.telegramId ?? '');
    const confirmationPhrase = String(req.body?.confirmationPhrase ?? '');
    const secondConfirmationPhrase = String(req.body?.secondConfirmationPhrase ?? '');
    const out = await store.runTransaction((db) =>
      adminWipePlayer(db, actor, telegramId, confirmationPhrase, secondConfirmationPhrase),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/bots', async (req: AuthedRequest, res: Response) => {
    const pageNum = Math.max(1, Number.parseInt(String(req.query?.page ?? '1'), 10) || 1);
    const data = await store.readOnly((db) => adminGetBotsPage(db, pageNum, 20));
    res.json(data);
  });

  app.post('/api/admin/bots', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const out = await store.runTransaction((db) =>
      adminCreateBot(db, actor, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.patch('/api/admin/bots/:botId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const botId = String(req.params.botId ?? '');
    const out = await store.runTransaction((db) =>
      adminEditBot(db, actor, botId, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.delete('/api/admin/bots/:botId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const botId = String(req.params.botId ?? '');
    const out = await store.runTransaction((db) => adminDeleteBot(db, actor, botId));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/pack-config', async (_req: AuthedRequest, res: Response) => {
    const data = await store.readOnly((db) => ({
      packConfig: db.pack_config,
      oddsSummary: computeNormalizedPackOdds(Object.values(db.global_cards), db.pack_config),
    }));
    res.json(data);
  });

  app.put('/api/admin/pack-config', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const out = await store.runTransaction((db) =>
      adminUpdatePackConfig(db, actor, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/game-config', async (_req: AuthedRequest, res: Response) => {
    const gameConfig = await store.readOnly((db) => db.game_config);
    res.json({ gameConfig });
  });

  app.put('/api/admin/game-config', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const out = await store.runTransaction((db) =>
      adminUpdateGameConfig(db, actor, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/scenarios', async (_req: AuthedRequest, res: Response) => {
    const scenarios = await store.readOnly((db) => Object.values(db.scenarios));
    res.json({ scenarios });
  });

  app.post('/api/admin/scenarios', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const out = await store.runTransaction((db) =>
      adminUpsertScenario(db, actor, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.patch('/api/admin/scenarios/:scenarioId/toggle', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const scenarioId = String(req.params.scenarioId ?? '');
    const active = req.body?.active !== false;
    const out = await store.runTransaction((db) =>
      adminToggleScenario(db, actor, scenarioId, active),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.delete('/api/admin/scenarios/:scenarioId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const scenarioId = String(req.params.scenarioId ?? '');
    const out = await store.runTransaction((db) => adminDeleteScenario(db, actor, scenarioId));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/battles/active', async (req: AuthedRequest, res: Response) => {
    const pageNum = Math.max(1, Number.parseInt(String(req.query?.page ?? '1'), 10) || 1);
    const data = await store.readOnly((db) => adminListActiveBattles(db, pageNum, 15));
    res.json(data);
  });

  app.post('/api/admin/battles/:battleId/force-end', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const battleId = String(req.params.battleId ?? '');
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
    const out = await store.runTransaction((db) => adminForceEndBattle(db, actor, battleId, reason));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/gift', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminGiftPlayer(db, actor, {
        telegramId: String(body.telegramId ?? ''),
        cores: body.cores !== undefined ? Number(body.cores) : undefined,
        rp: body.rp !== undefined ? Number(body.rp) : undefined,
        cardId: typeof body.cardId === 'string' ? body.cardId : undefined,
        shadowCardId: typeof body.shadowCardId === 'string' ? body.shadowCardId : undefined,
        reason: typeof body.reason === 'string' ? body.reason : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/store/price', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminSetStorePrice(db, actor, {
        itemId: String(body.itemId ?? ''),
        stars: Number(body.stars),
        telegramId: typeof body.telegramId === 'string' ? body.telegramId : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/store/gift', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminGiftStoreItem(db, actor, {
        telegramId: String(body.telegramId ?? ''),
        itemId: String(body.itemId ?? 'living-card-art'),
        freeOfferOnly: Boolean(body.freeOfferOnly),
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/store/items', async (_req: AuthedRequest, res: Response) => {
    const data = await store.readOnly((db) => adminGetStoreItems(db));
    res.json(data);
  });

  app.post('/api/admin/store/items', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const out = await store.runTransaction((db) =>
      adminUpsertStoreItem(db, actor, (req.body ?? {}) as Record<string, unknown>),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.patch('/api/admin/store/items/:itemId/toggle', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const itemId = String(req.params.itemId ?? '');
    const active = req.body?.active !== false;
    const out = await store.runTransaction((db) => adminToggleStoreItem(db, actor, itemId, active));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.delete('/api/admin/store/items/:itemId', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const itemId = String(req.params.itemId ?? '');
    const out = await store.runTransaction((db) => adminDeleteStoreItem(db, actor, itemId));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/ban', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminBanPlayer(
        db,
        actor,
        String(body.telegramId ?? ''),
        String(body.reason ?? ''),
        String(body.confirmationPhrase ?? ''),
      ),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/unban', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const telegramId = String(req.body?.telegramId ?? '');
    const out = await store.runTransaction((db) => adminUnbanPlayer(db, actor, telegramId));
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/ascend', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminAscendPlayer(
        db,
        actor,
        String(body.telegramId ?? ''),
        typeof body.divineRank === 'string' ? body.divineRank : undefined,
        String(body.confirmationPhrase ?? ''),
      ),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/season', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminUpdateSeason(db, actor, {
        seasonDay: body.seasonDay !== undefined ? Number(body.seasonDay) : undefined,
        seasonTotalDays: body.seasonTotalDays !== undefined ? Number(body.seasonTotalDays) : undefined,
      }),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/season/reset', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const confirmationPhrase = String(req.body?.confirmationPhrase ?? '');
    const out = await store.runTransaction((db) =>
      adminResetSeason(db, actor, confirmationPhrase),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/leaderboard/reset', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const confirmationPhrase = String(req.body?.confirmationPhrase ?? '');
    const out = await store.runTransaction((db) =>
      adminResetLeaderboard(db, actor, confirmationPhrase),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.post('/api/admin/reset-db', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const out = await store.runTransaction((db) =>
      adminResetDatabase(
        db,
        store.getFilePath(),
        actor,
        String(body.confirmationPhrase ?? ''),
        String(body.secondConfirmationPhrase ?? ''),
      ),
    );
    if (!out.ok) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.status(out.status).json(out.data);
  });

  app.get('/api/admin/reports/player/:telegramId', async (req: AuthedRequest, res: Response) => {
    const tgId = String(req.params.telegramId ?? '');
    const report = await store.readOnly((db) => buildPlayerReport(db, tgId));
    if (!report) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }
    res.json(report);
  });

  app.get('/api/admin/reports/season', async (_req: AuthedRequest, res: Response) => {
    const report = await store.readOnly((db) => buildSeasonReport(db));
    res.json(report);
  });

  app.get('/api/admin/reports/economy', async (_req: AuthedRequest, res: Response) => {
    const report = await store.readOnly((db) => buildEconomyReport(db));
    res.json(report);
  });

  app.get('/api/admin/audit-logs', async (req: AuthedRequest, res: Response) => {
    const filters = {
      adminId: typeof req.query?.adminId === 'string' ? req.query.adminId : undefined,
      action: typeof req.query?.action === 'string' ? req.query.action : undefined,
      target: typeof req.query?.target === 'string' ? req.query.target : undefined,
    };
    if (req.query?.page !== undefined || filters.adminId || filters.action || filters.target) {
      const pageNum = Math.max(1, Number.parseInt(String(req.query?.page ?? '1'), 10) || 1);
      const data = await store.readOnly((db) => adminGetAuditLogsPage(db, pageNum, 20, filters));
      res.json(data);
      return;
    }
    const logs = await store.readOnly((db) => db.admin_audit_logs.slice(-200).reverse());
    res.json({ logs });
  });

  app.get('/api/admin/anticheat-logs', async (req: AuthedRequest, res: Response) => {
    const pageNum = Math.max(1, Number.parseInt(String(req.query?.page ?? '1'), 10) || 1);
    const filters = {
      severity: typeof req.query?.severity === 'string' ? req.query.severity : undefined,
      eventType: typeof req.query?.eventType === 'string' ? req.query.eventType : undefined,
      telegramId: typeof req.query?.telegramId === 'string' ? req.query.telegramId : undefined,
    };
    const data = await store.readOnly((db) => adminGetAntiCheatLogsPage(db, pageNum, 20, filters));
    res.json(data);
  });

  app.delete('/api/admin/audit-logs', async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    await store.runTransaction((db) => {
      appendAdminAuditLog(db, {
        admin_id: actor.adminId,
        action: 'ATTEMPT_DELETE_AUDIT_LOGS',
        target: 'admin_audit_logs',
        payload: {},
        ip: actor.ip,
        result: 'REJECTED',
        details: 'admin_audit_logs is strictly append-only and cannot be deleted',
      });
    });
    res.status(403).json({ error: 'admin_audit_logs is strictly append-only and cannot be deleted.' });
  });

  /* ------------------------------------------------------------------ */
  /* 12. HIDDEN SERVER-RENDERED ADMIN CONSOLE (NO PUBLIC LINKS)         */
  /* ------------------------------------------------------------------ */
  app.get('/admin-console', enforceRateLimit('admin'), requireAdminAuth, async (req: AuthedRequest, res: Response) => {
    const actor = req.adminCtx!;
    const snapshot = await store.runTransaction((db) => {
      appendAdminAuditLog(db, {
        admin_id: actor.adminId,
        action: 'VIEW_ADMIN_CONSOLE',
        target: '/admin-console',
        payload: {},
        ip: actor.ip,
        result: 'SUCCESS',
      });
      return {
        summary: getAdminSummary(db),
        economy: buildEconomyReport(db),
        season: buildSeasonReport(db),
        cards: Object.values(db.global_cards).slice(-12),
        effects: Object.values(db.effect_registry).slice(-12),
        logs: db.admin_audit_logs.slice(-15).reverse(),
      };
    });

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>The Ascended · Server Admin Console</title>
  <style>
    body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #09090b; color: #e4e4e7; margin: 24px; }
    h1, h2 { color: #c084fc; margin-bottom: 8px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 20px; }
    .card { background: #18181b; border: 1px solid #27272a; border-radius: 8px; padding: 12px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 12px; }
    th, td { border: 1px solid #27272a; padding: 6px 8px; text-align: left; }
    th { background: #18181b; color: #a1a1aa; }
  </style>
</head>
<body>
  <h1>THE ASCENDED · SERVER ADMIN CONSOLE</h1>
  <p>Authenticated Admin ID: ${escapeHtml(actor.adminId)}</p>
  <div class="grid">
    <div class="card"><strong>Season ${escapeHtml(snapshot.summary.season.season_id)}</strong><br/>Day ${escapeHtml(snapshot.summary.season.season_day)}/${escapeHtml(snapshot.summary.season.season_total_days)}</div>
    <div class="card"><strong>Players</strong><br/>${escapeHtml(snapshot.summary.totalPlayers)} total · ${escapeHtml(snapshot.summary.bannedPlayers)} banned</div>
    <div class="card"><strong>Global Registry</strong><br/>${escapeHtml(snapshot.summary.activeGlobalCards)} cards · ${escapeHtml(snapshot.summary.enabledEffects)} effects</div>
    <div class="card"><strong>Economy</strong><br/>${escapeHtml(snapshot.economy.totalCoresInCirculation)} Cores · Drift: ${escapeHtml(snapshot.economy.ledgerDriftReport.clean ? 'CLEAN' : 'ALERT')}</div>
  </div>
  <h2>Recent Audit Logs (Append-Only)</h2>
  <table>
    <thead><tr><th>Time</th><th>Admin</th><th>Action</th><th>Target</th><th>Result</th></tr></thead>
    <tbody>
      ${snapshot.logs
        .map(
          (l) =>
            `<tr><td>${escapeHtml(l.timestamp)}</td><td>${escapeHtml(l.admin_id)}</td><td>${escapeHtml(l.action)}</td><td>${escapeHtml(l.target)}</td><td>${escapeHtml(l.result)}</td></tr>`,
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  });

  return app;
}
