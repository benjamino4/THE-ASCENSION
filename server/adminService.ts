import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { DynamicEffectDef } from '../src/arenaEngine.ts';
import {
  DEFAULT_GAME_CONFIG,
  DEFAULT_DYNAMIC_SKILLS,
  PANTHEON_DIVINE_RANKS,
  RANK_TIERS,
  SKILL_ICON_MOTIFS,
  STORE_CATALOG,
  formatCardSerial,
  getCardDisplayHp,
  getEstimatedLadderRank,
  getRankForRp,
  getRankOrderIndex,
  getSkillEffectSummary,
  resolveCardEffectInfo,
  type DivinePantheonRank,
  type DynamicPackConfig,
  type DynamicSkillDef,
  type GlobalGameConfig,
  type PlayerRank,
  type ShadowCard,
  type SkillBoostStat,
  type SkillCategory,
  type SkillDuration,
  type SkillEffectType,
  type SkillFrequency,
  type SkillIconKey,
  type SkillOriginType,
  type SkillTargetScope,
  type SkillTriggerPhase,
  type SkillUnlockSource,
  type StoreItemId,
} from '../src/gameState.ts';
import { checkLedgerDrift } from './anticheat.ts';
import {
  EFFECT_TEMPLATES,
  validateAndBuildCard,
  validateAndBuildEffect,
  validateGameConfig,
  validatePackConfig,
  validateScenarioInput,
  type GlobalCardRecord,
  type ScenarioRecord,
} from './registry.ts';
import type { AntiCheatLogRecord } from './anticheat.ts';
import {
  appendAdminAuditLog,
  appendLedgerEntry,
  appendSupplyAuditLog,
  applyStoreUnlockToPlayerRecord,
  createEmptyDb,
  emitGlobalLiveFeed,
  ensureStoreConfig,
  getEffectiveStoreCatalog,
  hydrateDbDefaults,
  pushPlayerMailboxNotification,
  shadowCardToInventoryRecord,
  upsertPlayerLeaderboardEntry,
  type AdminAuditLogRecord,
  type BotProfileRecord,
  type DatabaseState,
  type DbBackupRecord,
  type PlayerRecord,
  type StoreCatalogCustomItem,
} from './store.ts';

export interface AdminActorContext {
  adminId: string;
  ip: string;
  source: 'api' | 'telegram-bot';
}

export interface AdminOpResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  error?: string;
  data?: T;
}

export function getAdminTelegramIds(): Set<string> {
  const raw = process.env.ADMIN_TELEGRAM_IDS ?? '';
  const ids = raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^\d{3,20}$/.test(s));
  return new Set(ids);
}

export function isAdminTelegramId(telegramId: string | number | null | undefined): boolean {
  if (telegramId === null || telegramId === undefined) return false;
  const normalized = String(telegramId).trim();
  if (!/^\d{3,20}$/.test(normalized)) return false;
  return getAdminTelegramIds().has(normalized);
}

export function getAdminGroupChatId(): string | null {
  const raw = process.env.ADMIN_GROUP_CHAT_ID?.trim();
  if (!raw || !/^-?\d{4,24}$/.test(raw)) return null;
  return raw;
}

export function getTelegramWebhookSecret(): string | null {
  const raw = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  return raw && raw.length >= 8 ? raw : null;
}

export function getAdminSummary(db: DatabaseState) {
  hydrateDbDefaults(db);
  const players = Object.values(db.players);
  const bannedCount = players.filter((p) => p.banned).length;
  const flaggedCount = players.filter((p) => p.flagged_review).length;
  const liveCards = Object.values(db.global_cards).filter((c) => c.deleted !== true);
  const activeCards = liveCards.filter((c) => c.active);
  const enabledEffects = Object.values(db.effect_registry).filter((e) => e.enabled);
  const activeScenarios = Object.values(db.scenarios).filter((s) => s.active);
  const allBots = Object.values(db.bots_registry ?? {});
  const activeBots = allBots.filter((b) => b.active).length;
  const queuedMatchmaking = Object.values(db.matchmaking_queue ?? {}).filter((e) => !e.matched_battle_id).length;

  return {
    totalPlayers: players.length,
    bannedPlayers: bannedCount,
    flaggedPlayers: flaggedCount,
    totalGlobalCards: liveCards.length,
    activeGlobalCards: activeCards.length,
    totalEffects: Object.keys(db.effect_registry).length,
    enabledEffects: enabledEffects.length,
    activeScenarios: activeScenarios.length,
    activeBots,
    totalBots: allBots.length,
    queuedMatchmaking,
    season: db.season_config,
    packConfig: db.pack_config,
    totalPackOpens: db.packs_openings.length,
    totalBattles: Object.keys(db.battles).length,
    antiCheatEvents: db.anticheat_logs.length,
    auditLogCount: db.admin_audit_logs.length,
  };
}

export function adminCreateEffect(
  db: DatabaseState,
  actor: AdminActorContext,
  rawPayload: Record<string, unknown>,
): AdminOpResult<{ effect: DynamicEffectDef; totalEffects: number }> {
  const res = validateAndBuildEffect(rawPayload, db.effect_registry);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'CREATE_EFFECT',
      target: String(rawPayload.name ?? 'unknown'),
      payload: rawPayload,
      ip: actor.ip,
      result: 'REJECTED',
      details: res.error,
    });
    return { ok: false, status: 400, error: res.error };
  }

  db.effect_registry[res.effect.effect_id] = res.effect;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'CREATE_EFFECT',
    target: res.effect.effect_id,
    payload: rawPayload,
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 201,
    data: {
      effect: res.effect,
      totalEffects: Object.keys(db.effect_registry).length,
    },
  };
}

export function adminCreateCard(
  db: DatabaseState,
  actor: AdminActorContext,
  rawPayload: Record<string, unknown>,
): AdminOpResult<{ card: GlobalCardRecord; totalCards: number; notifiedPlayers: number }> {
  const effectivePayload: Record<string, unknown> = {
    ...rawPayload,
    adminOverride: rawPayload.adminOverride !== false,
  };
  const res = validateAndBuildCard(effectivePayload, db.effect_registry, actor.adminId);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'CREATE_CARD',
      target: String(rawPayload.name ?? 'unknown'),
      payload: rawPayload,
      ip: actor.ip,
      result: 'REJECTED',
      details: res.error,
    });
    return { ok: false, status: 400, error: res.error };
  }

  if (db.global_cards[res.card.id]) {
    const err = `Card ID '${res.card.id}' already exists.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'CREATE_CARD',
      target: res.card.id,
      payload: rawPayload,
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 409, error: err };
  }

  res.card.existingCount = res.card.existingCount ?? 0;
  db.global_cards[res.card.id] = res.card;

  // Broadcast NEW_CARD Mailbox notification with preview to ALL players
  const attachedEff = res.card.effectId ? db.effect_registry[res.card.effectId] : undefined;
  const resolvedEff = resolveCardEffectInfo(
    { effectId: res.card.effectId, effectParams: res.card.effectParams },
    db.effect_registry,
  );
  const supplyLabel = res.card.maxSupply ? `${res.card.existingCount ?? 0} / ${res.card.maxSupply}` : 'Unlimited';
  let notifiedPlayers = 0;
  for (const player of Object.values(db.players)) {
    pushPlayerMailboxNotification(db, player.player_id, {
      category: 'NEW_CARD',
      title: `New Card: ${res.card.name}`,
      message: `${res.card.rarity} ${res.card.classType} (${res.card.starTier}★) added to Summon Packs! ATK ${res.card.atk} · DEF ${res.card.def} · HP ${res.card.hp}.`,
      details: `Supply: ${supplyLabel}${attachedEff ? ` · Effect: ${attachedEff.name}` : ''}`,
      cardPreview: {
        id: res.card.id,
        name: res.card.name,
        classType: res.card.classType,
        rarity: res.card.rarity,
        starTier: res.card.starTier,
        element: res.card.element,
        atk: res.card.atk,
        def: res.card.def,
        hp: res.card.hp ?? 10,
        special: res.card.special,
        effectName: resolvedEff.hasEffect ? resolvedEff.effectName : attachedEff?.name,
        effectSummary: resolvedEff.hasEffect ? resolvedEff.effectSummary : attachedEff?.description_template,
        artMotifKey: res.card.artMotifKey,
        visualColor: res.card.visualColor,
        mythicPenalty: res.card.mythicPenalty,
        existingCount: res.card.existingCount ?? 0,
        maxSupply: res.card.maxSupply ?? null,
      },
    });
    notifiedPlayers += 1;
  }
  emitGlobalLiveFeed(
    db,
    'new_card_released',
    `New ${res.card.rarity} card released: ${res.card.name} (${res.card.starTier}★)!`,
    { cardId: res.card.id, name: res.card.name, rarity: res.card.rarity, maxSupply: res.card.maxSupply ?? null },
  );

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'CREATE_CARD',
    target: res.card.id,
    payload: { ...rawPayload, notifiedPlayers },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 201,
    data: {
      card: res.card,
      totalCards: Object.keys(db.global_cards).length,
      notifiedPlayers,
    },
  };
}

export function adminEditCard(
  db: DatabaseState,
  actor: AdminActorContext,
  cardId: string,
  updates: Record<string, unknown>,
): AdminOpResult<{ card: GlobalCardRecord; syncedInstances: number }> {
  const existing = db.global_cards[cardId];
  if (!existing) {
    const err = `Card '${cardId}' not found in global registry.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'EDIT_CARD',
      target: cardId,
      payload: updates,
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const mergedPayload: Record<string, unknown> = {
    id: existing.id,
    name: updates.name ?? existing.name,
    classType: updates.classType ?? updates.class ?? existing.classType,
    rarity: updates.rarity ?? existing.rarity,
    starTier: updates.starTier ?? updates.stars ?? existing.starTier,
    element: updates.element !== undefined ? updates.element : existing.element,
    atk: updates.atk ?? existing.atk,
    def: updates.def ?? existing.def,
    hp: updates.hp ?? existing.hp ?? getCardDisplayHp(existing),
    special: updates.special ?? existing.special,
    effectId: updates.effectId !== undefined ? updates.effectId : existing.effectId,
    effectParams:
      updates.effectParams !== undefined
        ? updates.effectParams
        : updates.effectId !== undefined && updates.effectId !== existing.effectId
          ? undefined
          : existing.effectParams,
    mythicPenalty: updates.mythicPenalty !== undefined ? updates.mythicPenalty : existing.mythicPenalty,
    packWeight: updates.packWeight ?? existing.packWeight,
    maxUpgradeCap: updates.maxUpgradeCap ?? existing.maxUpgradeCap,
    burnValue: updates.burnValue ?? existing.burnValue,
    maxSupply: updates.maxSupply !== undefined ? updates.maxSupply : existing.maxSupply,
    mintedCount: updates.mintedCount !== undefined ? updates.mintedCount : existing.mintedCount,
    shadowExtractable: updates.shadowExtractable ?? existing.shadowExtractable,
    isStarter:
      updates.isStarter !== undefined
        ? Boolean(updates.isStarter)
        : updates.starter !== undefined
          ? Boolean(updates.starter)
          : existing.isStarter,
    artMotifKey: updates.artMotifKey ?? existing.artMotifKey,
    visualColor: updates.visualColor ?? existing.visualColor,
    existingCount: updates.existingCount !== undefined ? updates.existingCount : existing.existingCount,
    adminOverride: updates.adminOverride !== false,
  };

  const validated = validateAndBuildCard(mergedPayload, db.effect_registry, actor.adminId);
  if (!validated.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'EDIT_CARD',
      target: cardId,
      payload: updates,
      ip: actor.ip,
      result: 'REJECTED',
      details: validated.error,
    });
    return { ok: false, status: 400, error: validated.error };
  }

  const updatedCard: GlobalCardRecord = {
    ...validated.card,
    active: updates.active !== undefined ? Boolean(updates.active) : existing.active,
    deleted: existing.deleted,
    version: (existing.version ?? 1) + 1,
    created_by: existing.created_by,
    created_at: existing.created_at,
    updated_at: new Date().toISOString(),
  };
  db.global_cards[cardId] = updatedCard;

  // Sync edits across all live player inventory copies linked to this global card template
  let syncedInstances = 0;
  for (const invList of Object.values(db.cards_inventory)) {
    for (const rec of invList) {
      if (
        rec.source_card_id === cardId ||
        rec.card_id === cardId ||
        rec.card_id.startsWith(`${cardId}-gift-`)
      ) {
        const lvl = rec.level ?? 0;
        const baseHp = updatedCard.hp ?? getCardDisplayHp(updatedCard);
        rec.name = updatedCard.name;
        rec.rarity = updatedCard.rarity;
        rec.class = updatedCard.classType;
        rec.stats = {
          atk: updatedCard.atk + lvl,
          def: updatedCard.def + lvl,
          hp: baseHp + lvl,
          baseAtk: updatedCard.atk,
          baseDef: updatedCard.def,
          baseHp,
        };
        rec.special = updatedCard.special;
        rec.star_tier = updatedCard.starTier;
        if (updatedCard.element) {
          rec.element = updatedCard.element;
        } else {
          delete rec.element;
        }
        rec.effect_id = updatedCard.effectId;
        if (updatedCard.effectParams && Object.keys(updatedCard.effectParams).length > 0) {
          rec.effect_params = { ...updatedCard.effectParams };
        } else {
          delete rec.effect_params;
        }
        rec.source_card_id = updatedCard.id;
        rec.art_motif_key = updatedCard.artMotifKey;
        rec.visual_color = updatedCard.visualColor;
        rec.mythic_penalty = updatedCard.mythicPenalty;
        rec.penalty_tag = updatedCard.penaltyTag;
        rec.max_upgrade_cap = updatedCard.maxUpgradeCap;
        rec.burn_value = updatedCard.burnValue;
        rec.shadow_extractable = updatedCard.shadowExtractable;
        rec.version = (rec.version ?? 1) + 1;
        syncedInstances += 1;
      }
    }
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'EDIT_CARD',
    target: cardId,
    payload: { ...updates, syncedInstances },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { card: updatedCard, syncedInstances } };
}

export function adminGetCardsPage(
  db: DatabaseState,
  page = 1,
  pageSize = 8,
): {
  page: number;
  pageSize: number;
  totalPages: number;
  totalCards: number;
  cards: GlobalCardRecord[];
} {
  const all = Object.values(db.global_cards)
    .filter((c) => c.deleted !== true)
    .sort((a, b) => {
      if (a.created_by !== b.created_by) return a.created_by === 'SYSTEM' ? 1 : -1;
      return a.name.localeCompare(b.name);
    });
  const safeSize = Math.max(1, Math.min(20, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalCards: all.length,
    cards: all.slice(start, start + safeSize),
  };
}

export function adminUpdateGameConfig(
  db: DatabaseState,
  actor: AdminActorContext,
  rawPayload: Record<string, unknown>,
): AdminOpResult<{ gameConfig: GlobalGameConfig }> {
  const current = db.game_config ?? { ...DEFAULT_GAME_CONFIG };
  const res = validateGameConfig(rawPayload, current);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'UPDATE_GAME_CONFIG',
      target: 'game_config',
      payload: rawPayload,
      ip: actor.ip,
      result: 'REJECTED',
      details: res.error,
    });
    return { ok: false, status: 400, error: res.error };
  }

  db.game_config = res.config;
  if (rawPayload.packPrice !== undefined) {
    db.pack_config.packPrice = res.config.packPrice;
    db.pack_config.updatedAt = new Date().toISOString();
  }
  if (rawPayload.seasonTotalDays !== undefined) {
    db.season_config.season_total_days = res.config.seasonTotalDays;
    db.season_config.updated_at = new Date().toISOString();
    for (const p of Object.values(db.players)) {
      p.season_total_days = res.config.seasonTotalDays;
    }
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'UPDATE_GAME_CONFIG',
    target: 'game_config',
    payload: rawPayload,
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { gameConfig: db.game_config } };
}

export function adminUpdatePackConfig(
  db: DatabaseState,
  actor: AdminActorContext,
  rawPayload: Record<string, unknown>,
): AdminOpResult<{ packConfig: DynamicPackConfig; warnings?: string[] }> {
  const res = validatePackConfig(rawPayload, db.pack_config);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'UPDATE_PACK_CONFIG',
      target: 'pack_config',
      payload: rawPayload,
      ip: actor.ip,
      result: 'REJECTED',
      details: res.error,
    });
    return { ok: false, status: 400, error: res.error };
  }

  db.pack_config = res.config;
  if (db.game_config && rawPayload.packPrice !== undefined) {
    db.game_config = {
      ...db.game_config,
      packPrice: res.config.packPrice,
    };
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'UPDATE_PACK_CONFIG',
    target: 'pack_config',
    payload: rawPayload,
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: {
      packConfig: db.pack_config,
      ...(res.warnings && res.warnings.length > 0 ? { warnings: res.warnings } : {}),
    },
  };
}

export function adminUpsertScenario(
  db: DatabaseState,
  actor: AdminActorContext,
  rawPayload: Record<string, unknown>,
): AdminOpResult<{ scenario: ScenarioRecord }> {
  const res = validateScenarioInput(rawPayload, db.season_config.season_id);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'UPSERT_SCENARIO',
      target: String(rawPayload.scenario_id ?? rawPayload.title ?? 'unknown'),
      payload: rawPayload,
      ip: actor.ip,
      result: 'REJECTED',
      details: res.error,
    });
    return { ok: false, status: 400, error: res.error };
  }

  const prev = db.scenarios[res.scenario.scenario_id];
  const saved: ScenarioRecord = prev
    ? { ...res.scenario, created_at: prev.created_at }
    : res.scenario;
  db.scenarios[saved.scenario_id] = saved;

  // Sync active scenario title/rule onto players if active
  if (saved.active) {
    for (const p of Object.values(db.players)) {
      p.scenario_title = saved.title;
      p.hidden_rule_text = saved.hidden_rule_text;
      p.scenario_total_days = saved.day_end;
    }
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'UPSERT_SCENARIO',
    target: saved.scenario_id,
    payload: rawPayload,
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: prev ? 200 : 201, data: { scenario: saved } };
}

export function adminToggleScenario(
  db: DatabaseState,
  actor: AdminActorContext,
  scenarioId: string,
  active: boolean,
): AdminOpResult<{ scenario: ScenarioRecord }> {
  const scen = db.scenarios[scenarioId];
  if (!scen) {
    const err = `Scenario '${scenarioId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'TOGGLE_SCENARIO',
      target: scenarioId,
      payload: { active },
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }
  scen.active = active;
  scen.updated_at = new Date().toISOString();
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'TOGGLE_SCENARIO',
    target: scenarioId,
    payload: { active },
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return { ok: true, status: 200, data: { scenario: scen } };
}

function findPlayerByTelegramId(db: DatabaseState, telegramId: string): PlayerRecord | null {
  const pid = db.telegramIndex[telegramId.trim()];
  if (!pid) return null;
  return db.players[pid] ?? null;
}

export function adminGiftPlayer(
  db: DatabaseState,
  actor: AdminActorContext,
  payload: {
    telegramId: string;
    cores?: number;
    rp?: number;
    cardId?: string;
    shadowCardId?: string;
    reason?: string;
  },
): AdminOpResult<{ playerId: string; telegramId: string; granted: Record<string, unknown> }> {
  const tgId = String(payload.telegramId ?? '').trim();
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player with telegram_id '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'GIFT_PLAYER',
      target: tgId,
      payload,
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const cores = payload.cores !== undefined ? Math.round(Number(payload.cores)) : 0;
  const rp = payload.rp !== undefined ? Math.round(Number(payload.rp)) : 0;

  if (
    !Number.isFinite(cores) || cores < 0 || cores > 50_000 ||
    !Number.isFinite(rp) || rp < 0 || rp > 5_000
  ) {
    const err = 'Gift quantities out of bounds (cores 0..50000, rp 0..5000).';
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'GIFT_PLAYER',
      target: tgId,
      payload,
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const granted: Record<string, unknown> = {};
  const auditReason = `ADMIN_GIFT:${actor.adminId}${payload.reason ? `:${payload.reason.slice(0, 40)}` : ''}`;

  if (cores > 0) {
    player.cores += cores;
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: 'CORES',
      delta_amount: cores,
      balance_after: player.cores,
      reason: auditReason,
    });
    granted.cores = cores;
  }

  if (rp > 0) {
    player.rp += rp;
    player.rank = getRankForRp(player.rp, player.ascension_status === 'ASCENDED');
    player.peak_rp = Math.max(player.peak_rp, player.rp);
    if (getRankOrderIndex(player.rank) > getRankOrderIndex(player.peak_rank)) {
      player.peak_rank = player.rank;
    }
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: 'RP',
      delta_amount: rp,
      balance_after: player.rp,
      reason: auditReason,
    });
    upsertPlayerLeaderboardEntry(db, player);
    granted.rp = rp;
  }

  if (payload.cardId) {
    const template = db.global_cards[payload.cardId];
    if (!template || template.deleted === true) {
      const err = `Card '${payload.cardId}' not found in global card registry.`;
      appendAdminAuditLog(db, {
        admin_id: actor.adminId,
        action: 'GIFT_PLAYER',
        target: tgId,
        payload,
        ip: actor.ip,
        result: 'FAILED',
        details: err,
      });
      return { ok: false, status: 404, error: err };
    }
    const nowGiftIso = new Date().toISOString();
    const curExisting = typeof template.existingCount === 'number' ? template.existingCount : (template.mintedCount ?? 0);
    const nextSerial = (template.mintedCount ?? 0) + 1;
    const nextExisting = curExisting + 1;
    template.mintedCount = nextSerial;
    template.existingCount = nextExisting;
    template.version = (template.version ?? 1) + 1;
    template.updated_at = nowGiftIso;
    const newCard: ShadowCard = {
      ...template,
      id: `${template.id}-gift-${crypto.randomBytes(3).toString('hex')}`,
      sourceCardId: template.id,
      serialNumber: nextSerial,
      existingCount: nextExisting,
      maxSupply: template.maxSupply ?? null,
      equipped: false,
      location: 'HAND',
      version: 1,
      acquiredAt: nowGiftIso,
    };
    const inv = db.cards_inventory[player.player_id] ?? [];
    inv.push(shadowCardToInventoryRecord(player.player_id, newCard));
    db.cards_inventory[player.player_id] = inv;
    appendSupplyAuditLog(db, {
      template_id: template.id,
      instance_id: newCard.id,
      serial_number: nextSerial,
      player_id: player.player_id,
      action: 'MINT',
      delta: 1,
      existing_before: curExisting,
      existing_after: nextExisting,
      reason: `ADMIN_GIFT:${actor.adminId}`,
      nowIso: nowGiftIso,
    });
    granted.cardId = newCard.id;
    granted.cardName = newCard.name;
    granted.serialNumber = nextSerial;
  }

  if (payload.shadowCardId) {
    const template = db.global_cards[payload.shadowCardId];
    if (!template) {
      const err = `Shadow source card '${payload.shadowCardId}' not found in global card registry.`;
      appendAdminAuditLog(db, {
        admin_id: actor.adminId,
        action: 'GIFT_PLAYER',
        target: tgId,
        payload,
        ip: actor.ip,
        result: 'FAILED',
        details: err,
      });
      return { ok: false, status: 404, error: err };
    }
    const shadows = db.shadow_cards[player.player_id] ?? [];
    const existing = shadows.some((s) => s.original_card_id === template.id);
    if (existing) {
      const err = `Player already owns Shadow extraction of '${template.id}'.`;
      appendAdminAuditLog(db, {
        admin_id: actor.adminId,
        action: 'GIFT_PLAYER',
        target: tgId,
        payload,
        ip: actor.ip,
        result: 'REJECTED',
        details: err,
      });
      return { ok: false, status: 409, error: err };
    }
    const frozenAtk = Math.max(1, Math.floor(template.atk * 0.8));
    const frozenDef = Math.max(1, Math.floor(template.def * 0.8));
    const frozenHp = Math.max(1, Math.floor(getCardDisplayHp(template) * 0.8));
    const shadowCard: ShadowCard = {
      ...template,
      id: `shadow-${template.id}-${crypto.randomBytes(2).toString('hex')}`,
      sourceCardId: template.id,
      artSourceName: template.artSourceName ?? template.name,
      name: template.name.startsWith('Shadow ') ? template.name : `Shadow ${template.name}`,
      rarity: 'SHADOW',
      atk: frozenAtk,
      def: frozenDef,
      hp: frozenHp,
      penaltyTag: 'FROZEN -20%',
      upgradeLevel: 0,
      equipped: false,
    };
    shadows.push({
      id: `shd-${player.player_id}-${template.id}`,
      player_id: player.player_id,
      original_card_id: template.id,
      monochrome_copy_data: shadowCard,
      frozen_stats: { atk: frozenAtk, def: frozenDef, hp: frozenHp },
      extracted_at: new Date().toISOString(),
    });
    db.shadow_cards[player.player_id] = shadows;
    granted.shadowCardId = shadowCard.id;
    granted.shadowCardName = shadowCard.name;
  }

  if (Object.keys(granted).length === 0) {
    const err = 'Specify at least one gift item (cores, rp, cardId, or shadowCardId).';
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'GIFT_PLAYER',
      target: tgId,
      payload,
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  player.updated_at = new Date().toISOString();
  const giftParts: string[] = [];
  if (granted.cores) giftParts.push(`+${String(granted.cores)} Cores`);
  if (granted.rp) giftParts.push(`+${String(granted.rp)} RP`);
  if (granted.cardName) giftParts.push(`Card: ${String(granted.cardName)}`);
  if (granted.shadowCardName) giftParts.push(`Shadow: ${String(granted.shadowCardName)}`);
  pushPlayerMailboxNotification(db, player.player_id, {
    category: 'GIFT',
    title: 'Commander Gift Received',
    message: giftParts.join(' · '),
    ...(payload.reason ? { details: payload.reason.slice(0, 120) } : {}),
  });

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'GIFT_PLAYER',
    target: tgId,
    payload: { ...payload, granted },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: { playerId: player.player_id, telegramId: tgId, granted },
  };
}

export function adminBanPlayer(
  db: DatabaseState,
  actor: AdminActorContext,
  telegramId: string,
  reason: string,
  confirmationPhrase: string,
): AdminOpResult<{ telegramId: string; banned: boolean; reason: string }> {
  const tgId = telegramId.trim();
  const expectedPhrase = `CONFIRM BAN ${tgId}`;
  if (confirmationPhrase.trim() !== expectedPhrase) {
    const err = `Confirmation required. Provide exact phrase: "${expectedPhrase}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'BAN_PLAYER',
      target: tgId,
      payload: { reason, confirmationPhrase },
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'BAN_PLAYER',
      target: tgId,
      payload: { reason },
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const cleanReason = (reason || 'Admin enforcement ban').trim().slice(0, 160);
  player.banned = true;
  player.ban_reason = cleanReason;
  player.banned_at = new Date().toISOString();
  player.banned_by = actor.adminId;
  player.updated_at = player.banned_at;

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'BAN_PLAYER',
    target: tgId,
    payload: { reason: cleanReason },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { telegramId: tgId, banned: true, reason: cleanReason } };
}

export function adminUnbanPlayer(
  db: DatabaseState,
  actor: AdminActorContext,
  telegramId: string,
): AdminOpResult<{ telegramId: string; banned: boolean }> {
  const tgId = telegramId.trim();
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'UNBAN_PLAYER',
      target: tgId,
      payload: {},
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  player.banned = false;
  player.ban_reason = null;
  player.banned_at = null;
  player.banned_by = null;
  player.updated_at = new Date().toISOString();

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'UNBAN_PLAYER',
    target: tgId,
    payload: {},
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { telegramId: tgId, banned: false } };
}

export function adminAscendPlayer(
  db: DatabaseState,
  actor: AdminActorContext,
  telegramId: string,
  divineRankInput: string | undefined,
  confirmationPhrase: string,
): AdminOpResult<{ telegramId: string; rank: string; divineRank: DivinePantheonRank; rp: number }> {
  const tgId = telegramId.trim();
  const expectedPhrase = `CONFIRM ASCEND ${tgId}`;
  if (confirmationPhrase.trim() !== expectedPhrase) {
    const err = `Confirmation required. Provide exact phrase: "${expectedPhrase}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'ASCEND_PLAYER',
      target: tgId,
      payload: { divineRankInput, confirmationPhrase },
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'ASCEND_PLAYER',
      target: tgId,
      payload: { divineRankInput },
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const divineRank: DivinePantheonRank = PANTHEON_DIVINE_RANKS.includes(divineRankInput as DivinePantheonRank)
    ? (divineRankInput as DivinePantheonRank)
    : 'Watchers';

  const targetRp = Math.max(7000, player.rp);
  const rpDelta = targetRp - player.rp;
  player.rp = targetRp;
  player.peak_rp = Math.max(player.peak_rp, targetRp);
  player.rank = 'ASCENDED';
  player.peak_rank = 'ASCENDED';
  player.ascension_status = 'ASCENDED';
  player.divine_rank = divineRank;
  player.last_duel_result = `Admin Ascended to Pantheon (${divineRank}) by Commander.`;
  player.updated_at = new Date().toISOString();

  if (rpDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: 'RP',
      delta_amount: rpDelta,
      balance_after: player.rp,
      reason: `ADMIN_ASCEND:${actor.adminId}`,
    });
  }
  upsertPlayerLeaderboardEntry(db, player);
  pushPlayerMailboxNotification(db, player.player_id, {
    category: 'RANK',
    title: 'Pantheon Ascension Granted',
    message: `Promoted to ASCENDED (${divineRank}) with ${player.rp} RP.`,
  });
  emitGlobalLiveFeed(
    db,
    'god_promoted',
    `${player.username} ascended to the Pantheon as ${divineRank}!`,
    { playerId: player.player_id, divineRank, rp: player.rp },
  );

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'ASCEND_PLAYER',
    target: tgId,
    payload: { divineRank, rpDelta },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: {
      telegramId: tgId,
      rank: player.rank,
      divineRank,
      rp: player.rp,
    },
  };
}

export function adminUpdateSeason(
  db: DatabaseState,
  actor: AdminActorContext,
  payload: { seasonDay?: number; seasonTotalDays?: number },
): AdminOpResult<{ season: DatabaseState['season_config'] }> {
  const nextTotal =
    payload.seasonTotalDays !== undefined ? Number(payload.seasonTotalDays) : db.season_config.season_total_days;
  const nextDay =
    payload.seasonDay !== undefined ? Number(payload.seasonDay) : db.season_config.season_day;

  if (!Number.isInteger(nextTotal) || nextTotal < 7 || nextTotal > 365) {
    const err = 'seasonTotalDays must be an integer between 7 and 365.';
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'UPDATE_SEASON',
      target: 'season_config',
      payload,
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }
  if (!Number.isInteger(nextDay) || nextDay < 1 || nextDay > nextTotal) {
    const err = `seasonDay must be an integer between 1 and ${nextTotal}.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'UPDATE_SEASON',
      target: 'season_config',
      payload,
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  db.season_config.season_day = nextDay;
  db.season_config.season_total_days = nextTotal;
  db.season_config.updated_at = new Date().toISOString();

  for (const player of Object.values(db.players)) {
    player.season_day = nextDay;
    player.season_total_days = nextTotal;
    upsertPlayerLeaderboardEntry(db, player);
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'UPDATE_SEASON',
    target: 'season_config',
    payload: { seasonDay: nextDay, seasonTotalDays: nextTotal },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { season: db.season_config } };
}

export function adminResetSeason(
  db: DatabaseState,
  actor: AdminActorContext,
  confirmationPhrase: string,
): AdminOpResult<{ newSeasonId: number; archivedEntries: number; mortalsReset: number; godsPreserved: number }> {
  const expected = 'CONFIRM RESET SEASON';
  if (confirmationPhrase.trim() !== expected) {
    const err = `Confirmation required. Provide exact phrase: "${expected}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'RESET_SEASON',
      target: `season:${db.season_config.season_id}`,
      payload: { confirmationPhrase },
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const prevSeasonId = db.season_config.season_id;
  const sRankEntries = Object.values(db.leaderboard_season)
    .filter((e) => e.season_id === prevSeasonId && (e.rp >= 5000 || e.rank === 'S' || e.rank === 'ASCENDED'))
    .sort((a, b) => b.rp - a.rp);

  db.archived_leaderboards.push({
    archive_id: `arch-${prevSeasonId}-${crypto.randomBytes(4).toString('hex')}`,
    season_id: prevSeasonId,
    archived_at: new Date().toISOString(),
    archived_by: actor.adminId,
    entries: sRankEntries,
  });

  const nextSeasonId = prevSeasonId + 1;
  db.season_config = {
    season_id: nextSeasonId,
    season_day: 1,
    season_total_days: db.season_config.season_total_days,
    season_new_gods_ascended: 0,
    updated_at: new Date().toISOString(),
  };

  let mortalsReset = 0;
  let godsPreserved = 0;

  for (const player of Object.values(db.players)) {
    player.season_id = nextSeasonId;
    player.season_day = 1;
    player.season_new_gods_ascended = 0;
    player.streak = 0;

    if (player.rank === 'ASCENDED' || player.ascension_status === 'ASCENDED') {
      godsPreserved += 1;
      player.last_duel_result = `Season ${nextSeasonId} opened · Pantheon seat preserved.`;
    } else {
      mortalsReset += 1;
      const nextRp = Math.max(0, Math.round(player.rp * 0.6));
      const rpDelta = nextRp - player.rp;
      player.rp = nextRp;
      player.rank = getRankForRp(nextRp, false);
      player.ascension_status = 'NONE';
      player.ascension_eligible = false;
      player.last_duel_result = `Season ${nextSeasonId} opened (${nextRp} RP soft-reset).`;
      if (rpDelta !== 0) {
        appendLedgerEntry(db, {
          player_id: player.player_id,
          delta_type: 'RP',
          delta_amount: rpDelta,
          balance_after: player.rp,
          reason: `SEASON_${nextSeasonId}_SOFT_RESET`,
        });
      }
    }
    player.updated_at = new Date().toISOString();
    upsertPlayerLeaderboardEntry(db, player);
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'RESET_SEASON',
    target: `season:${nextSeasonId}`,
    payload: { prevSeasonId, nextSeasonId, archivedEntries: sRankEntries.length, mortalsReset, godsPreserved },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: {
      newSeasonId: nextSeasonId,
      archivedEntries: sRankEntries.length,
      mortalsReset,
      godsPreserved,
    },
  };
}

export function adminResetLeaderboard(
  db: DatabaseState,
  actor: AdminActorContext,
  confirmationPhrase: string,
): AdminOpResult<{ seasonId: number; archivedEntries: number; clearedEntries: number }> {
  const expected = 'CONFIRM RESET LEADERBOARD';
  if (confirmationPhrase.trim() !== expected) {
    const err = `Confirmation required. Provide exact phrase: "${expected}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'RESET_LEADERBOARD',
      target: `leaderboard:${db.season_config.season_id}`,
      payload: { confirmationPhrase },
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const seasonId = db.season_config.season_id;
  const currentEntries = Object.values(db.leaderboard_season).filter((e) => e.season_id === seasonId);
  db.archived_leaderboards.push({
    archive_id: `arch-lb-${seasonId}-${crypto.randomBytes(4).toString('hex')}`,
    season_id: seasonId,
    archived_at: new Date().toISOString(),
    archived_by: actor.adminId,
    entries: currentEntries,
  });

  let clearedEntries = 0;
  for (const [k, entry] of Object.entries(db.leaderboard_season)) {
    if (entry.season_id === seasonId) {
      delete db.leaderboard_season[k];
      clearedEntries += 1;
    }
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'RESET_LEADERBOARD',
    target: `leaderboard:${seasonId}`,
    payload: { seasonId, archivedEntries: currentEntries.length, clearedEntries },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: { seasonId, archivedEntries: currentEntries.length, clearedEntries },
  };
}

export async function adminResetDatabase(
  db: DatabaseState,
  storeFilePath: string | null,
  actor: AdminActorContext,
  confirmationPhrase: string,
  secondConfirmationPhrase: string,
): Promise<AdminOpResult<{ backup: DbBackupRecord }>> {
  const expected = 'CONFIRM FULL DB RESET';
  if (confirmationPhrase.trim() !== expected || secondConfirmationPhrase.trim() !== expected) {
    const err = `Double confirmation required. Provide exact phrase "${expected}" for both confirmationPhrase and secondConfirmationPhrase.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'RESET_DATABASE',
      target: 'GLOBAL_DB',
      payload: { confirmationPhrase, secondConfirmationPhrase },
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const backupId = `bak-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  let backupPath: string | null = null;
  if (storeFilePath) {
    const backupDir = path.join(path.dirname(storeFilePath), 'backups');
    await fs.mkdir(backupDir, { recursive: true });
    backupPath = path.join(backupDir, `${backupId}.json`);
    await fs.writeFile(backupPath, JSON.stringify(db), 'utf8');
  }

  const backupRecord: DbBackupRecord = {
    backup_id: backupId,
    created_at: new Date().toISOString(),
    created_by: actor.adminId,
    reason: 'PRE_FULL_DB_RESET_SAFETY_BACKUP',
    file_path: backupPath,
    player_count: Object.keys(db.players).length,
    ledger_count: db.ledger.length,
  };

  // Preserve append-only audit logs and backup records across reset
  const preservedAudits = [...db.admin_audit_logs];
  const preservedBackups = [...db.db_backups, backupRecord];
  const fresh = createEmptyDb(preservedAudits, preservedBackups);

  // Replace fields on db reference in-place so the active transaction flushes the reset DB
  db.players = fresh.players;
  db.telegramIndex = fresh.telegramIndex;
  db.cards_inventory = fresh.cards_inventory;
  db.shadow_cards = fresh.shadow_cards;
  db.battles = fresh.battles;
  db.ledger = fresh.ledger;
  db.graveyard = fresh.graveyard;
  db.leaderboard_season = fresh.leaderboard_season;
  db.anticheat_logs = fresh.anticheat_logs;
  db.packs_openings = fresh.packs_openings;
  db.global_cards = fresh.global_cards;
  db.effect_registry = fresh.effect_registry;
  db.pack_config = fresh.pack_config;
  db.scenarios = fresh.scenarios;
  db.scenario_participation = fresh.scenario_participation;
  db.season_config = fresh.season_config;
  db.archived_leaderboards = fresh.archived_leaderboards;
  db.admin_audit_logs = fresh.admin_audit_logs;
  db.db_backups = fresh.db_backups;
  db.bot_sessions = fresh.bot_sessions;
  db.store_config = fresh.store_config;
  db.game_config = fresh.game_config;
  db.matchmaking_queue = fresh.matchmaking_queue;
  db.player_mailboxes = fresh.player_mailboxes;
  db.bots_registry = fresh.bots_registry;

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'RESET_DATABASE',
    target: 'GLOBAL_DB',
    payload: { backupId, backupPath },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { backup: backupRecord } };
}

export function buildPlayerReport(db: DatabaseState, telegramId: string) {
  const player = findPlayerByTelegramId(db, telegramId);
  if (!player) return null;
  const cards = db.cards_inventory[player.player_id] ?? [];
  const shadowCards = db.shadow_cards[player.player_id] ?? [];
  const ledgerHistory = db.ledger.filter((e) => e.player_id === player.player_id);
  const battles = Object.values(db.battles)
    .filter((b) => b.player_ids.includes(player.player_id))
    .slice(-15)
    .map((b) => ({
      battle_id: b.battle_id,
      mode: b.mode,
      status: b.status,
      turn: b.duel_state.turn,
      winner: b.duel_state.winner,
      created_at: b.created_at,
    }));
  const anomalies = db.anticheat_logs.filter(
    (a) => a.player_id === player.player_id || a.telegram_id === player.telegram_id,
  );
  const drift = checkLedgerDrift(player, db.ledger);

  return {
    player: {
      player_id: player.player_id,
      telegram_id: player.telegram_id,
      username: player.username,
      rank: player.rank,
      ladderRank: getEstimatedLadderRank(player.rp, player.rank),
      rp: player.rp,
      wins: player.wins,
      losses: player.losses,
      streak: player.streak,
      cores: player.cores,
      ascension_status: player.ascension_status,
      divine_rank: player.divine_rank,
      banned: Boolean(player.banned),
      ban_reason: player.ban_reason ?? null,
      flagged_review: player.flagged_review,
      flag_reason: player.flag_reason,
    },
    cardsCount: cards.length,
    shadowCardsCount: shadowCards.length,
    cards,
    shadowCards,
    battles,
    ledgerCount: ledgerHistory.length,
    recentLedger: ledgerHistory.slice(-25),
    ledgerDrift: drift,
    anomalies,
  };
}

export function buildSeasonReport(db: DatabaseState) {
  const players = Object.values(db.players);
  const gods = players.filter((p) => p.rank === 'ASCENDED');
  const sRank = players
    .filter((p) => p.rank === 'S' || p.rp >= 5000)
    .sort((a, b) => b.rp - a.rp)
    .slice(0, 50)
    .map((p, i) => ({
      position: i + 1,
      telegram_id: p.telegram_id,
      username: p.username,
      rank: p.rank,
      rp: p.rp,
      wins: p.wins,
      losses: p.losses,
    }));

  const scenarioReports = Object.values(db.scenarios).map((s) => {
    const parts = db.scenario_participation.filter((r) => r.scenario_id === s.scenario_id);
    const byDay: Record<number, { attempts: number; clears: number }> = {};
    for (const r of parts) {
      byDay[r.day] = byDay[r.day] ?? { attempts: 0, clears: 0 };
      byDay[r.day]!.attempts += 1;
      if (r.cleared) byDay[r.day]!.clears += 1;
    }
    return {
      scenario_id: s.scenario_id,
      title: s.title,
      active: s.active,
      day_range: `${s.day_start}-${s.day_end}`,
      hidden_rule_text: s.hidden_rule_text,
      totalAttempts: parts.length,
      totalClears: parts.filter((p) => p.cleared).length,
      byDay,
    };
  });

  return {
    season: db.season_config,
    totalPlayers: players.length,
    ascendedCount: gods.length,
    topSRank: sRank,
    scenarios: scenarioReports,
    archivedSeasons: db.archived_leaderboards.map((a) => ({
      archive_id: a.archive_id,
      season_id: a.season_id,
      archived_at: a.archived_at,
      entriesCount: a.entries.length,
    })),
  };
}

export function buildEconomyReport(db: DatabaseState) {
  const players = Object.values(db.players);
  const totalCoresInCirculation = players.reduce((acc, p) => acc + p.cores, 0);

  let coresMinted = 0;
  let coresSpent = 0;
  for (const entry of db.ledger) {
    if (entry.delta_type === 'CORES') {
      if (entry.delta_amount > 0) coresMinted += entry.delta_amount;
      else coresSpent += Math.abs(entry.delta_amount);
    }
  }

  const rarityDistribution: Record<string, number> = {};
  const cardDropDistribution: Record<string, number> = {};
  for (const open of db.packs_openings) {
    for (const drop of open.cards_dropped) {
      rarityDistribution[drop.rarity] = (rarityDistribution[drop.rarity] ?? 0) + 1;
      cardDropDistribution[drop.name] = (cardDropDistribution[drop.name] ?? 0) + 1;
    }
  }

  const driftPlayers = players
    .map((p) => ({
      telegram_id: p.telegram_id,
      username: p.username,
      ...checkLedgerDrift(p, db.ledger),
    }))
    .filter((d) => d.hasDrift);

  return {
    totalPlayers: players.length,
    totalCoresInCirculation,
    coresMinted,
    coresSpent,
    netCoresFlow: coresMinted - coresSpent,
    totalPackOpens: db.packs_openings.length,
    packConfig: db.pack_config,
    rarityDistribution,
    cardDropDistribution,
    ledgerDriftReport: {
      clean: driftPlayers.length === 0,
      playersWithDriftCount: driftPlayers.length,
      playersWithDrift: driftPlayers,
    },
    recentAntiCheatLogs: db.anticheat_logs.slice(-25),
    effectTemplatesCount: EFFECT_TEMPLATES.length,
  };
}

export function adminSetStorePrice(
  db: DatabaseState,
  actor: AdminActorContext,
  payload: { itemId: string; stars: number; telegramId?: string },
): AdminOpResult<{
  itemId: StoreItemId;
  stars: number;
  scope: 'global' | 'player';
  telegramId?: string;
}> {
  const effectiveItem = getEffectiveStoreCatalog(db).find((it) => it.id === payload.itemId);
  const item = STORE_CATALOG.find((it) => it.id === payload.itemId) ?? (effectiveItem ? { id: effectiveItem.id as StoreItemId, title: effectiveItem.title } : undefined);
  if (!item) {
    const err = `Unknown store item '${String(payload.itemId)}'.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'SET_STORE_PRICE',
      target: String(payload.itemId),
      payload,
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const stars = Number(payload.stars);
  if (!Number.isFinite(stars) || !Number.isInteger(stars) || stars < 0 || stars > 50000) {
    const err = 'stars price must be an integer between 0 and 50000.';
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'SET_STORE_PRICE',
      target: item.id,
      payload,
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const cfg = ensureStoreConfig(db);
  const tgId = payload.telegramId?.trim();
  if (tgId) {
    cfg.playerPriceOverrides[tgId] = cfg.playerPriceOverrides[tgId] ?? {};
    cfg.playerPriceOverrides[tgId]![item.id] = stars;
    if (stars > 0 && cfg.playerFreeGrants[tgId]) {
      cfg.playerFreeGrants[tgId] = cfg.playerFreeGrants[tgId]!.filter((id) => id !== item.id);
    }
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'SET_STORE_PRICE',
      target: `${tgId}:${item.id}`,
      payload: { itemId: item.id, stars, telegramId: tgId },
      ip: actor.ip,
      result: 'SUCCESS',
    });
    return {
      ok: true,
      status: 200,
      data: { itemId: item.id, stars, scope: 'player', telegramId: tgId },
    };
  }

  cfg.priceOverrides[item.id] = stars;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'SET_STORE_PRICE',
    target: item.id,
    payload: { itemId: item.id, stars },
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return {
    ok: true,
    status: 200,
    data: { itemId: item.id, stars, scope: 'global' },
  };
}

export function adminGiftStoreItem(
  db: DatabaseState,
  actor: AdminActorContext,
  payload: { telegramId: string; itemId: string; freeOfferOnly?: boolean },
): AdminOpResult<{
  telegramId: string;
  itemId: StoreItemId;
  unlockedDirectly: boolean;
  freeForUser: boolean;
}> {
  const tgId = String(payload.telegramId ?? '').trim();
  if (!tgId) {
    return { ok: false, status: 400, error: 'telegramId is required.' };
  }
  const effectiveItem = getEffectiveStoreCatalog(db).find((it) => it.id === payload.itemId);
  const item = STORE_CATALOG.find((it) => it.id === payload.itemId) ?? (effectiveItem ? { id: effectiveItem.id as StoreItemId, title: effectiveItem.title } : undefined);
  if (!item) {
    return { ok: false, status: 400, error: `Unknown store item '${String(payload.itemId)}'.` };
  }

  const cfg = ensureStoreConfig(db);
  const freeList = new Set(cfg.playerFreeGrants[tgId] ?? []);
  freeList.add(item.id);
  cfg.playerFreeGrants[tgId] = Array.from(freeList);
  cfg.playerPriceOverrides[tgId] = cfg.playerPriceOverrides[tgId] ?? {};
  cfg.playerPriceOverrides[tgId]![item.id] = 0;

  let unlockedDirectly = false;
  const playerId = db.telegramIndex[tgId];
  if (!payload.freeOfferOnly && playerId && db.players[playerId]) {
    applyStoreUnlockToPlayerRecord(db, playerId, item.id, { gifted: true });
    unlockedDirectly = true;
  }
  if (playerId && db.players[playerId]) {
    pushPlayerMailboxNotification(db, playerId, {
      category: 'STORE',
      title: `Store Gift: ${item.title}`,
      message: unlockedDirectly
        ? `${item.title} was gifted & unlocked directly in your Vault.`
        : `${item.title} is now FREE FOR YOU in the Telegram Stars Store.`,
    });
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'GIFT_STORE_ITEM',
    target: `${tgId}:${item.id}`,
    payload: { telegramId: tgId, itemId: item.id, freeOfferOnly: Boolean(payload.freeOfferOnly), unlockedDirectly },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: {
      telegramId: tgId,
      itemId: item.id,
      unlockedDirectly,
      freeForUser: true,
    },
  };
}

export function adminGetPlayersPage(
  db: DatabaseState,
  page = 1,
  pageSize = 8,
): {
  page: number;
  pageSize: number;
  totalPages: number;
  totalPlayers: number;
  players: PlayerRecord[];
} {
  const all = Object.values(db.players).sort(
    (a, b) => b.rp - a.rp || a.username.localeCompare(b.username),
  );
  const safeSize = Math.max(1, Math.min(25, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalPlayers: all.length,
    players: all.slice(start, start + safeSize),
  };
}

export function adminAdjustPlayerResources(
  db: DatabaseState,
  actor: AdminActorContext,
  payload: {
    telegramId: string;
    coresDelta?: number;
    rpDelta?: number;
    starsDelta?: number;
    cores?: number;
    rp?: number;
    reason?: string;
  },
): AdminOpResult<{ playerId: string; telegramId: string; cores: number; rp: number }> {
  const tgId = String(payload.telegramId ?? '').trim();
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'ADJUST_PLAYER_RESOURCES',
      target: tgId,
      payload,
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const coresDelta = payload.coresDelta !== undefined
    ? Math.round(Number(payload.coresDelta))
    : payload.cores !== undefined
      ? Math.round(Number(payload.cores))
      : 0;
  const rpDelta = payload.rpDelta !== undefined
    ? Math.round(Number(payload.rpDelta))
    : payload.rp !== undefined
      ? Math.round(Number(payload.rp))
      : 0;
  const starsDelta = payload.starsDelta !== undefined ? Math.round(Number(payload.starsDelta)) : 0;

  if (
    !Number.isFinite(coresDelta) || Math.abs(coresDelta) > 50_000 ||
    !Number.isFinite(rpDelta) || Math.abs(rpDelta) > 10_000
  ) {
    const err = 'Adjustment deltas out of bounds.';
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'ADJUST_PLAYER_RESOURCES',
      target: tgId,
      payload,
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const reason = `ADMIN_ADJUST:${actor.adminId}${payload.reason ? `:${payload.reason.slice(0, 40)}` : ''}`;
  const parts: string[] = [];

  if (coresDelta !== 0) {
    const nextCores = Math.max(0, player.cores + coresDelta);
    const actualDelta = nextCores - player.cores;
    player.cores = nextCores;
    if (actualDelta !== 0) {
      appendLedgerEntry(db, {
        player_id: player.player_id,
        delta_type: 'CORES',
        delta_amount: actualDelta,
        balance_after: player.cores,
        reason,
      });
      parts.push(`Cores ${actualDelta >= 0 ? '+' : ''}${actualDelta}`);
    }
  }

  if (rpDelta !== 0) {
    const nextRp = Math.max(0, player.rp + rpDelta);
    const actualDelta = nextRp - player.rp;
    player.rp = nextRp;
    player.rank = getRankForRp(player.rp, player.ascension_status === 'ASCENDED');
    player.peak_rp = Math.max(player.peak_rp, player.rp);
    if (getRankOrderIndex(player.rank) > getRankOrderIndex(player.peak_rank)) {
      player.peak_rank = player.rank;
    }
    if (actualDelta !== 0) {
      appendLedgerEntry(db, {
        player_id: player.player_id,
        delta_type: 'RP',
        delta_amount: actualDelta,
        balance_after: player.rp,
        reason,
      });
      parts.push(`RP ${actualDelta >= 0 ? '+' : ''}${actualDelta}`);
    }
    upsertPlayerLeaderboardEntry(db, player);
  }

  if (starsDelta !== 0) {
    parts.push(`Stars Bonus ${starsDelta >= 0 ? '+' : ''}${starsDelta}`);
  }

  player.updated_at = new Date().toISOString();
  pushPlayerMailboxNotification(db, player.player_id, {
    category: 'ADJUSTMENT',
    title: 'Account Resources Adjusted',
    message: parts.length > 0 ? parts.join(' · ') : 'Commander verified your account ledger.',
    ...(payload.reason ? { details: payload.reason.slice(0, 120) } : {}),
  });

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'ADJUST_PLAYER_RESOURCES',
    target: tgId,
    payload: { coresDelta, rpDelta, starsDelta },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: {
      playerId: player.player_id,
      telegramId: tgId,
      cores: player.cores,
      rp: player.rp,
    },
  };
}

export function adminFlagPlayer(
  db: DatabaseState,
  actor: AdminActorContext,
  telegramId: string,
  flagged: boolean,
  reason?: string,
): AdminOpResult<{ telegramId: string; flagged: boolean; reason: string | null }> {
  const tgId = telegramId.trim();
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'FLAG_PLAYER',
      target: tgId,
      payload: { flagged, reason },
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  player.flagged_review = Boolean(flagged);
  player.flag_reason = flagged ? (reason?.trim() || 'Admin manual review').slice(0, 160) : null;
  player.updated_at = new Date().toISOString();

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'FLAG_PLAYER',
    target: tgId,
    payload: { flagged: player.flagged_review, reason: player.flag_reason },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: {
      telegramId: tgId,
      flagged: player.flagged_review,
      reason: player.flag_reason,
    },
  };
}

export function adminResetPlayerSeasonRank(
  db: DatabaseState,
  actor: AdminActorContext,
  telegramId: string,
  confirmationPhrase: string,
): AdminOpResult<{ telegramId: string; rank: PlayerRank; rp: number }> {
  const tgId = telegramId.trim();
  const expected = `CONFIRM RESET RANK ${tgId}`;
  if (confirmationPhrase.trim() !== expected) {
    const err = `Confirmation required. Provide exact phrase: "${expected}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'RESET_PLAYER_RANK',
      target: tgId,
      payload: { confirmationPhrase },
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'RESET_PLAYER_RANK',
      target: tgId,
      payload: {},
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const rpDelta = -player.rp;
  player.rp = 0;
  player.rank = 'E';
  player.streak = 0;
  player.ascension_status = 'NONE';
  player.ascension_eligible = false;
  player.divine_rank = null;
  player.last_duel_result = 'Season Rank reset to E-Rank (0 RP) by Commander.';
  player.updated_at = new Date().toISOString();

  if (rpDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: 'RP',
      delta_amount: rpDelta,
      balance_after: 0,
      reason: `ADMIN_RESET_RANK:${actor.adminId}`,
    });
  }
  upsertPlayerLeaderboardEntry(db, player);
  pushPlayerMailboxNotification(db, player.player_id, {
    category: 'RANK',
    title: 'Season Rank Reset',
    message: 'Your season rank has been reset to E-Rank (0 RP).',
  });

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'RESET_PLAYER_RANK',
    target: tgId,
    payload: { rpDelta },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { telegramId: tgId, rank: player.rank, rp: player.rp } };
}

export function adminWipePlayer(
  db: DatabaseState,
  actor: AdminActorContext,
  telegramId: string,
  confirmationPhrase: string,
  secondConfirmationPhrase: string,
): AdminOpResult<{ telegramId: string; playerId: string; wiped: boolean }> {
  const tgId = telegramId.trim();
  const expected = `CONFIRM WIPE ${tgId}`;
  if (confirmationPhrase.trim() !== expected || secondConfirmationPhrase.trim() !== expected) {
    const err = `Double confirmation required. Provide exact phrase "${expected}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'WIPE_PLAYER',
      target: tgId,
      payload: { confirmationPhrase, secondConfirmationPhrase },
      ip: actor.ip,
      result: 'REJECTED',
      details: err,
    });
    return { ok: false, status: 400, error: err };
  }

  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'WIPE_PLAYER',
      target: tgId,
      payload: {},
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const pid = player.player_id;
  delete db.players[pid];
  delete db.telegramIndex[tgId];
  delete db.cards_inventory[pid];
  delete db.shadow_cards[pid];
  if (db.matchmaking_queue) delete db.matchmaking_queue[pid];
  if (db.player_mailboxes) delete db.player_mailboxes[pid];
  for (const [k, entry] of Object.entries(db.leaderboard_season)) {
    if (entry.player_id === pid) {
      delete db.leaderboard_season[k];
    }
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'WIPE_PLAYER',
    target: tgId,
    payload: { playerId: pid },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { telegramId: tgId, playerId: pid, wiped: true } };
}

export function adminGetCardInstances(
  db: DatabaseState,
  cardId: string,
): {
  cardId: string;
  instances: Array<{
    card_id: string;
    player_id: string;
    telegram_id: string;
    username: string;
    level: number;
    equipped: boolean;
    isShadow: boolean;
  }>;
} {
  const instances: Array<{
    card_id: string;
    player_id: string;
    telegram_id: string;
    username: string;
    level: number;
    equipped: boolean;
    isShadow: boolean;
  }> = [];

  for (const [pid, inv] of Object.entries(db.cards_inventory)) {
    const player = db.players[pid];
    for (const rec of inv) {
      if (
        rec.source_card_id === cardId ||
        rec.card_id === cardId ||
        rec.card_id.startsWith(`${cardId}-gift-`)
      ) {
        instances.push({
          card_id: rec.card_id,
          player_id: pid,
          telegram_id: player?.telegram_id ?? 'unknown',
          username: player?.username ?? 'Unknown',
          level: rec.level ?? 0,
          equipped: Boolean(rec.equipped),
          isShadow: false,
        });
      }
    }
  }

  for (const [pid, shadows] of Object.entries(db.shadow_cards)) {
    const player = db.players[pid];
    for (const sh of shadows) {
      if (sh.original_card_id === cardId) {
        instances.push({
          card_id: sh.monochrome_copy_data.id,
          player_id: pid,
          telegram_id: player?.telegram_id ?? 'unknown',
          username: player?.username ?? 'Unknown',
          level: sh.monochrome_copy_data.upgradeLevel ?? 0,
          equipped: Boolean(sh.monochrome_copy_data.equipped),
          isShadow: true,
        });
      }
    }
  }

  return { cardId, instances };
}

export function adminGetAuditLogsPage(
  db: DatabaseState,
  page = 1,
  pageSize = 8,
  filters?: { adminId?: string; action?: string; target?: string },
): {
  page: number;
  pageSize: number;
  totalPages: number;
  totalLogs: number;
  logs: AdminAuditLogRecord[];
} {
  let all = [...db.admin_audit_logs].reverse();
  const adminFilter = filters?.adminId?.trim().toLowerCase();
  const actionFilter = filters?.action?.trim().toLowerCase();
  const targetFilter = filters?.target?.trim().toLowerCase();
  if (adminFilter) {
    all = all.filter((l) => l.admin_id.toLowerCase().includes(adminFilter));
  }
  if (actionFilter) {
    all = all.filter((l) => l.action.toLowerCase().includes(actionFilter));
  }
  if (targetFilter) {
    all = all.filter((l) => l.target.toLowerCase().includes(targetFilter));
  }
  const safeSize = Math.max(1, Math.min(50, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalLogs: all.length,
    logs: all.slice(start, start + safeSize),
  };
}

/* ------------------------------------------------------------------ */
/* PASSIVE SKILL EFFECT SYSTEM — ADMIN CRUD                           */
/* ------------------------------------------------------------------ */

const VALID_EFFECT_TYPES = new Set<SkillEffectType>(['HEALING', 'BOOSTER', 'STANCE_SWAP', 'STANCE_NERF']);
const VALID_ORIGIN_TYPES = new Set<SkillOriginType>(['NORMAL', 'SPECIAL']);
const VALID_CATEGORIES = new Set<SkillCategory>(['shadow', 'oracle', 'combat', 'utility']);
const VALID_SCOPES = new Set<SkillTargetScope>([
  'SELF',
  'WARRIOR',
  'SENTINEL',
  'MAGE',
  'WARRIOR_SENTINEL',
  'ALL',
  'ENEMY_WARRIOR',
  'ENEMY_SENTINEL',
  'ENEMY_MAGE',
  'ENEMY_ALL',
]);
const VALID_STATS = new Set<SkillBoostStat>(['ATK', 'DEF', 'HP']);
const VALID_DURATIONS = new Set<SkillDuration>(['PHASE', 'DUEL']);
const VALID_FREQUENCIES = new Set<SkillFrequency>(['ONCE_PER_DUEL', 'ONCE_PER_PHASE']);
const VALID_TRIGGERS = new Set<SkillTriggerPhase>([
  'PHASE_1_AUTO_CLASH',
  'PHASE_2_FLEX',
  'POST_CLASH',
  'ON_CORE_DAMAGE',
]);
const VALID_ICON_KEYS = new Set<SkillIconKey>(SKILL_ICON_MOTIFS.map((m) => m.key));

function ensureSkillRegistry(db: DatabaseState): Record<string, DynamicSkillDef> {
  if (!db.skill_registry || typeof db.skill_registry !== 'object') {
    db.skill_registry = {};
  }
  return db.skill_registry;
}

function slugifySkillId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  return base || `skill-${crypto.randomBytes(2).toString('hex')}`;
}

function countSkillOwners(db: DatabaseState, skillId: string): number {
  let count = 0;
  for (const p of Object.values(db.players)) {
    if (
      (p.owned_skill_ids ?? []).includes(skillId) ||
      (p.equipped_skill_ids ?? []).includes(skillId)
    ) {
      count += 1;
    }
  }
  return count;
}

function validateSkillInput(
  raw: Record<string, unknown>,
  existing?: DynamicSkillDef,
): { ok: true; skill: DynamicSkillDef } | { ok: false; error: string } {
  const name = String(raw.name ?? existing?.name ?? '').trim().slice(0, 40);
  if (name.length < 2) {
    return { ok: false, error: 'Skill name must be at least 2 characters.' };
  }

  const adminOverride = raw.adminOverride === true;

  const originRaw = String(raw.type ?? existing?.type ?? 'NORMAL').toUpperCase() as SkillOriginType;
  const type: SkillOriginType = VALID_ORIGIN_TYPES.has(originRaw) ? originRaw : 'NORMAL';

  const effectRaw = String(raw.effect_type ?? existing?.effect_type ?? 'HEALING').toUpperCase() as SkillEffectType;
  if (!VALID_EFFECT_TYPES.has(effectRaw)) {
    return { ok: false, error: `Invalid effect_type '${effectRaw}'.` };
  }

  const catRaw = String(raw.category ?? existing?.category ?? (effectRaw === 'HEALING' ? 'oracle' : effectRaw === 'BOOSTER' ? 'combat' : 'shadow')).toLowerCase() as SkillCategory;
  const category: SkillCategory = VALID_CATEGORIES.has(catRaw) ? catRaw : 'utility';

  const rawTargetCount = Number(raw.target_count ?? existing?.target_count ?? 1);
  if (!Number.isInteger(rawTargetCount) || rawTargetCount < 1 || rawTargetCount > 3) {
    return { ok: false, error: 'target_count must be an integer between 1 and 3.' };
  }

  const scopeRaw = String(raw.target_scope ?? existing?.target_scope ?? 'ALL').toUpperCase() as SkillTargetScope;
  const target_scope: SkillTargetScope = VALID_SCOPES.has(scopeRaw) ? scopeRaw : 'ALL';

  const trigRaw = String(raw.trigger_phase ?? existing?.trigger_phase ?? 'PHASE_2_FLEX').toUpperCase() as SkillTriggerPhase;
  const trigger_phase: SkillTriggerPhase = VALID_TRIGGERS.has(trigRaw) ? trigRaw : 'PHASE_2_FLEX';

  const freqRaw = String(raw.frequency ?? existing?.frequency ?? 'ONCE_PER_DUEL').toUpperCase() as SkillFrequency;
  const frequency: SkillFrequency = VALID_FREQUENCIES.has(freqRaw) ? freqRaw : 'ONCE_PER_DUEL';

  const defaultCooldown = effectRaw === 'STANCE_SWAP' ? 7200 : effectRaw === 'STANCE_NERF' ? 1800 : 0;
  const rawCooldown = Number(raw.cooldown_seconds ?? existing?.cooldown_seconds ?? defaultCooldown);
  if (!Number.isFinite(rawCooldown) || rawCooldown < 0 || (!adminOverride && rawCooldown > 86400)) {
    return { ok: false, error: 'cooldown_seconds must be between 0 and 86400 (24h).' };
  }
  const cooldown_seconds = Math.round(rawCooldown);

  const defaultIconForEffect = (ef: SkillEffectType): SkillIconKey =>
    ef === 'HEALING'
      ? 'heal-chalice'
      : ef === 'BOOSTER'
        ? 'boost-chevron'
        : ef === 'STANCE_SWAP'
          ? 'swap-twin-arrows'
          : 'nerf-shard';

  const rawIcon = String(raw.icon_key ?? existing?.icon_key ?? defaultIconForEffect(effectRaw)) as SkillIconKey;
  const icon_key: SkillIconKey = VALID_ICON_KEYS.has(rawIcon) ? rawIcon : defaultIconForEffect(effectRaw);

  let heal_per_card = existing?.heal_per_card;
  let core_heal = existing?.core_heal;
  let player_hp_heal = existing?.player_hp_heal ?? existing?.core_heal;
  let player_hp_damage = existing?.player_hp_damage;
  let card_damage = existing?.card_damage;
  let atk_boost = existing?.atk_boost;
  let atk_reduce = existing?.atk_reduce;
  let def_boost = existing?.def_boost;
  let def_reduce = existing?.def_reduce;
  let drain_atk = existing?.drain_atk;
  let steal_def = existing?.steal_def;
  let pierce_pct = existing?.pierce_pct;
  let stat_type = existing?.stat_type;
  let boost_amount = existing?.boost_amount;
  let duration = existing?.duration;
  let reduction_amount = existing?.reduction_amount;

  const parseNonNegInt = (v: unknown, fallback: number): number | null => {
    const n = Number(v ?? fallback);
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(Math.round(n))) return null;
    return Math.round(n);
  };

  if (effectRaw === 'HEALING') {
    const h = Number(raw.heal_per_card ?? raw.heal_amount ?? existing?.heal_per_card ?? 3);
    if (!Number.isFinite(h) || h < 0 || (!adminOverride && h > 20)) {
      return { ok: false, error: 'heal_per_card must be between 0 and 20.' };
    }
    const ch = Number(raw.player_hp_heal ?? raw.core_heal ?? existing?.player_hp_heal ?? existing?.core_heal ?? 0);
    if (!Number.isFinite(ch) || ch < 0 || (!adminOverride && ch > 12)) {
      return { ok: false, error: 'Player HP (Vessel) heal must be between 0 and 12.' };
    }
    const pd = Number(raw.player_hp_damage ?? existing?.player_hp_damage ?? 0);
    if (!Number.isFinite(pd) || pd < 0 || (!adminOverride && pd > 12)) {
      return { ok: false, error: 'Player HP (Vessel) damage must be between 0 and 12.' };
    }
    heal_per_card = Math.round(h);
    core_heal = Math.round(ch);
    player_hp_heal = Math.round(ch);
    if (pd > 0) player_hp_damage = Math.round(pd);
  } else if (effectRaw === 'BOOSTER') {
    const st = String(raw.stat_type ?? existing?.stat_type ?? 'ATK').toUpperCase() as SkillBoostStat;
    if (!VALID_STATS.has(st)) {
      return { ok: false, error: 'stat_type must be ATK, DEF, or HP.' };
    }
    const atkB = parseNonNegInt(raw.atk_boost, existing?.atk_boost ?? (st === 'ATK' ? Number(raw.boost_amount ?? 2) : 0));
    const defB = parseNonNegInt(raw.def_boost, existing?.def_boost ?? (st === 'DEF' ? Number(raw.boost_amount ?? 2) : 0));
    const ba = Number(raw.boost_amount ?? existing?.boost_amount ?? Math.max(atkB ?? 0, defB ?? 0, 2));
    if (!Number.isFinite(ba) || ba < 1 || (!adminOverride && ba > 10)) {
      return { ok: false, error: 'boost_amount must be between 1 and 10.' };
    }
    const cHeal = parseNonNegInt(raw.heal_per_card, existing?.heal_per_card ?? 0) ?? 0;
    const pHeal = parseNonNegInt(raw.player_hp_heal ?? raw.core_heal, existing?.player_hp_heal ?? 0) ?? 0;
    const pierce = parseNonNegInt(raw.pierce_pct, existing?.pierce_pct ?? 0) ?? 0;
    const dur = String(raw.duration ?? existing?.duration ?? 'PHASE').toUpperCase() as SkillDuration;
    stat_type = st;
    boost_amount = Math.round(ba);
    if (atkB && atkB > 0) atk_boost = atkB;
    if (defB && defB > 0) def_boost = defB;
    if (cHeal > 0) heal_per_card = cHeal;
    if (pHeal > 0) {
      core_heal = pHeal;
      player_hp_heal = pHeal;
    }
    if (pierce > 0) pierce_pct = Math.min(adminOverride ? 100 : 75, pierce);
    duration = VALID_DURATIONS.has(dur) ? dur : 'PHASE';
  } else if (effectRaw === 'STANCE_NERF') {
    const st = String(raw.stat_type ?? existing?.stat_type ?? 'DEF').toUpperCase() as SkillBoostStat;
    if (!VALID_STATS.has(st)) {
      return { ok: false, error: 'stat_type must be ATK, DEF, or HP.' };
    }
    const atkR = parseNonNegInt(raw.atk_reduce, existing?.atk_reduce ?? (st === 'ATK' ? Number(raw.reduction_amount ?? 2) : 0)) ?? 0;
    const defR = parseNonNegInt(raw.def_reduce, existing?.def_reduce ?? (st === 'DEF' ? Number(raw.reduction_amount ?? 2) : 0)) ?? 0;
    const cDmg = parseNonNegInt(raw.card_damage, existing?.card_damage ?? (st === 'HP' ? Number(raw.reduction_amount ?? 2) : 0)) ?? 0;
    const pDmg = parseNonNegInt(raw.player_hp_damage, existing?.player_hp_damage ?? 0) ?? 0;
    const dAtk = parseNonNegInt(raw.drain_atk, existing?.drain_atk ?? 0) ?? 0;
    const sDef = parseNonNegInt(raw.steal_def, existing?.steal_def ?? 0) ?? 0;
    const ra = Number(raw.reduction_amount ?? existing?.reduction_amount ?? Math.max(atkR, defR, cDmg, 2));
    if (!Number.isFinite(ra) || ra < 1 || (!adminOverride && ra > 10)) {
      return { ok: false, error: 'reduction_amount must be between 1 and 10.' };
    }
    const dur = String(raw.duration ?? existing?.duration ?? 'PHASE').toUpperCase() as SkillDuration;
    stat_type = st;
    reduction_amount = Math.round(ra);
    if (atkR > 0) atk_reduce = atkR;
    if (defR > 0) def_reduce = defR;
    if (cDmg > 0) card_damage = cDmg;
    if (pDmg > 0) player_hp_damage = pDmg;
    if (dAtk > 0) drain_atk = dAtk;
    if (sDef > 0) steal_def = sDef;
    duration = VALID_DURATIONS.has(dur) ? dur : 'PHASE';
  }

  let unlock_source: SkillUnlockSource = existing?.unlock_source ?? (type === 'NORMAL' ? { kind: 'RANK', rank: 'E' } : { kind: 'ADMIN_GIFT' });
  if (raw.unlock_source && typeof raw.unlock_source === 'object') {
    const us = raw.unlock_source as Record<string, unknown>;
    const kindRaw = String(us.kind ?? 'RANK').toUpperCase();
    if (kindRaw === 'RANK' || kindRaw === 'QUEST' || kindRaw === 'SCENARIO' || kindRaw === 'ADMIN_GIFT') {
      const rankCandidate = String(us.rank ?? 'E').toUpperCase() as PlayerRank;
      unlock_source = {
        kind: kindRaw,
        ...(kindRaw === 'RANK'
          ? { rank: RANK_TIERS.some((r) => r.rank === rankCandidate) ? rankCandidate : 'E' }
          : {}),
        ...(typeof us.refId === 'string' && us.refId.trim() ? { refId: us.refId.trim().slice(0, 48) } : {}),
      };
    }
  }

  const skill_id =
    existing?.skill_id ??
    (typeof raw.skill_id === 'string' && /^[a-z0-9_-]{2,40}$/.test(raw.skill_id.trim())
      ? raw.skill_id.trim()
      : slugifySkillId(name));

  const nowIso = new Date().toISOString();
  const baseSkill: DynamicSkillDef = {
    skill_id,
    name,
    type,
    effect_type: effectRaw,
    category,
    rarity: existing?.rarity ?? (type === 'SPECIAL' ? 'LEGENDARY' : 'RARE'),
    icon_key,
    target_count: rawTargetCount as 1 | 2 | 3,
    target_scope,
    trigger_phase,
    frequency,
    duration: duration ?? 'PHASE',
    cooldown_seconds,
    ...(effectRaw === 'HEALING' ? {
      heal_per_card,
      core_heal,
      player_hp_heal,
      ...(player_hp_damage ? { player_hp_damage } : {}),
    } : {}),
    ...(effectRaw === 'BOOSTER' ? {
      stat_type,
      boost_amount,
      ...(atk_boost ? { atk_boost } : {}),
      ...(def_boost ? { def_boost } : {}),
      ...(heal_per_card ? { heal_per_card } : {}),
      ...(player_hp_heal ? { core_heal: player_hp_heal, player_hp_heal } : {}),
      ...(pierce_pct ? { pierce_pct } : {}),
      duration: duration ?? 'PHASE',
    } : {}),
    ...(effectRaw === 'STANCE_NERF' ? {
      stat_type,
      reduction_amount,
      ...(atk_reduce ? { atk_reduce } : {}),
      ...(def_reduce ? { def_reduce } : {}),
      ...(card_damage ? { card_damage } : {}),
      ...(player_hp_damage ? { player_hp_damage } : {}),
      ...(drain_atk ? { drain_atk } : {}),
      ...(steal_def ? { steal_def } : {}),
      duration: duration ?? 'PHASE',
    } : {}),
    unlock_source,
    maxLevel: existing?.maxLevel ?? 5,
    baseCost: existing?.baseCost ?? 10,
    shortDesc: '',
    active: raw.active !== undefined ? Boolean(raw.active) : existing?.active ?? true,
    created_by: existing?.created_by,
    created_at: existing?.created_at ?? nowIso,
    updated_at: nowIso,
  };
  baseSkill.shortDesc =
    typeof raw.shortDesc === 'string' && raw.shortDesc.trim().length > 0
      ? raw.shortDesc.trim().slice(0, 100)
      : getSkillEffectSummary(baseSkill);

  return { ok: true, skill: baseSkill };
}

export function adminGetSkillsPage(
  db: DatabaseState,
  page = 1,
  pageSize = 6,
): {
  page: number;
  pageSize: number;
  totalPages: number;
  totalSkills: number;
  skills: Array<DynamicSkillDef & { ownerCount: number }>;
} {
  const registry = ensureSkillRegistry(db);
  const all = Object.values(registry).sort((a, b) => {
    if (a.type !== b.type) return a.type === 'NORMAL' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  const safeSize = Math.max(1, Math.min(20, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalSkills: all.length,
    skills: all.slice(start, start + safeSize).map((s) => ({
      ...s,
      ownerCount: countSkillOwners(db, s.skill_id),
    })),
  };
}

export function adminCreateSkill(
  db: DatabaseState,
  actor: AdminActorContext,
  rawPayload: Record<string, unknown>,
): AdminOpResult<{ skill: DynamicSkillDef; totalSkills: number }> {
  const registry = ensureSkillRegistry(db);
  const res = validateSkillInput(rawPayload);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'CREATE_SKILL',
      target: String(rawPayload.name ?? 'unknown'),
      payload: rawPayload,
      ip: actor.ip,
      result: 'REJECTED',
      details: res.error,
    });
    return { ok: false, status: 400, error: res.error };
  }
  let skillId = res.skill.skill_id;
  if (registry[skillId]) {
    skillId = `${skillId.slice(0, 32)}-${crypto.randomBytes(2).toString('hex')}`;
  }
  const saved: DynamicSkillDef = {
    ...res.skill,
    skill_id: skillId,
    created_by: actor.adminId,
  };
  registry[skillId] = saved;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'CREATE_SKILL',
    target: skillId,
    payload: rawPayload,
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return {
    ok: true,
    status: 201,
    data: { skill: saved, totalSkills: Object.keys(registry).length },
  };
}

export function adminEditSkill(
  db: DatabaseState,
  actor: AdminActorContext,
  skillId: string,
  patch: Record<string, unknown>,
): AdminOpResult<{ skill: DynamicSkillDef }> {
  const registry = ensureSkillRegistry(db);
  const existing = registry[skillId];
  if (!existing) {
    return { ok: false, status: 404, error: `Skill '${skillId}' not found.` };
  }
  const res = validateSkillInput({ ...patch, skill_id: existing.skill_id }, existing);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'EDIT_SKILL',
      target: skillId,
      payload: patch,
      ip: actor.ip,
      result: 'REJECTED',
      details: res.error,
    });
    return { ok: false, status: 400, error: res.error };
  }
  registry[skillId] = res.skill;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'EDIT_SKILL',
    target: skillId,
    payload: patch,
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return { ok: true, status: 200, data: { skill: res.skill } };
}

export function adminToggleSkill(
  db: DatabaseState,
  actor: AdminActorContext,
  skillId: string,
  active?: boolean,
): AdminOpResult<{ skill: DynamicSkillDef }> {
  const registry = ensureSkillRegistry(db);
  const existing = registry[skillId];
  if (!existing) {
    return { ok: false, status: 404, error: `Skill '${skillId}' not found.` };
  }
  const nextActive = active !== undefined ? active : existing.active === false;
  existing.active = nextActive;
  existing.updated_at = new Date().toISOString();
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'TOGGLE_SKILL',
    target: skillId,
    payload: { active: nextActive },
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return { ok: true, status: 200, data: { skill: existing } };
}

export function adminDeleteSkill(
  db: DatabaseState,
  actor: AdminActorContext,
  skillId: string,
  force = false,
): AdminOpResult<{ skillId: string; deleted: boolean; ownerCount?: number; warning?: string }> {
  const registry = ensureSkillRegistry(db);
  const existing = registry[skillId];
  if (!existing) {
    return { ok: false, status: 404, error: `Skill '${skillId}' not found.` };
  }
  const ownerCount = countSkillOwners(db, skillId);
  if (ownerCount > 0 && !force) {
    return {
      ok: false,
      status: 409,
      error: `Warning: ${ownerCount} player(s) own or have '${existing.name}' equipped. Pass force=true to delete.`,
      data: { skillId, deleted: false, ownerCount, warning: 'PLAYERS_OWN_SKILL' },
    };
  }
  delete registry[skillId];
  if (force && ownerCount > 0) {
    for (const p of Object.values(db.players)) {
      if (Array.isArray(p.owned_skill_ids)) {
        p.owned_skill_ids = p.owned_skill_ids.filter((id) => id !== skillId);
      }
      if (Array.isArray(p.equipped_skill_ids)) {
        p.equipped_skill_ids = p.equipped_skill_ids.filter((id) => id !== skillId);
      }
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_SKILL',
    target: skillId,
    payload: { force, ownerCount },
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return { ok: true, status: 200, data: { skillId, deleted: true, ownerCount } };
}

export function adminGiftSkillToPlayer(
  db: DatabaseState,
  actor: AdminActorContext,
  payload: { telegramId: string; skillId: string; adminOverride?: boolean },
): AdminOpResult<{ telegramId: string; skillId: string; skillName: string }> {
  const registry = ensureSkillRegistry(db);
  const skill = registry[payload.skillId];
  if (!skill) {
    return { ok: false, status: 404, error: `Skill '${payload.skillId}' not found.` };
  }
  const player = findPlayerByTelegramId(db, payload.telegramId);
  if (!player) {
    return { ok: false, status: 404, error: `Player '${payload.telegramId}' not found.` };
  }
  const owned = new Set(player.owned_skill_ids ?? []);
  owned.add(skill.skill_id);
  player.owned_skill_ids = Array.from(owned);
  if (player.skill_levels[skill.skill_id] === undefined) {
    player.skill_levels[skill.skill_id] = 1;
  }
  if (payload.adminOverride && skill.unlock_source?.kind === 'RANK' && skill.unlock_source.rank) {
    player.rank_skill_choices = {
      ...(player.rank_skill_choices ?? {}),
      [skill.unlock_source.rank]: skill.skill_id,
    };
  }
  player.updated_at = new Date().toISOString();

  pushPlayerMailboxNotification(db, player.player_id, {
    category: 'GIFT',
    title: 'Passive Skill Gifted',
    message: `Unlocked ${skill.name} — ${getSkillEffectSummary(skill)}`,
    details: `Source: Admin Gift (${skill.type})`,
  });

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'GIFT_SKILL',
    target: `${player.telegram_id}:${skill.skill_id}`,
    payload,
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return {
    ok: true,
    status: 200,
    data: { telegramId: player.telegram_id, skillId: skill.skill_id, skillName: skill.name },
  };
}


export function adminGetBotsPage(
  db: DatabaseState,
  page = 1,
  pageSize = 8,
): {
  page: number;
  pageSize: number;
  totalPages: number;
  totalBots: number;
  bots: BotProfileRecord[];
} {
  hydrateDbDefaults(db);
  const all = Object.values(db.bots_registry).sort(
    (a, b) => getRankOrderIndex(a.rank) - getRankOrderIndex(b.rank) || a.name.localeCompare(b.name),
  );
  const safeSize = Math.max(1, Math.min(25, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalBots: all.length,
    bots: all.slice(start, start + safeSize),
  };
}

function normalizeBotDifficulty(raw: unknown): BotProfileRecord['difficulty'] | null {
  const upper = String(raw ?? 'MEDIUM').trim().toUpperCase();
  if (upper === 'NORMAL') return 'MEDIUM';
  if (upper === 'EASY' || upper === 'MEDIUM' || upper === 'HARD' || upper === 'ELITE') {
    return upper;
  }
  return null;
}

export function adminCreateBot(
  db: DatabaseState,
  actor: AdminActorContext,
  payload: Record<string, unknown>,
): AdminOpResult<{ bot: BotProfileRecord }> {
  hydrateDbDefaults(db);
  const name = String(payload.name ?? '').trim();
  if (name.length < 2 || name.length > 40) {
    return { ok: false, status: 400, error: 'Bot name must be 2..40 characters.' };
  }
  const rank = String(payload.rank ?? 'E').trim().toUpperCase() as PlayerRank;
  if (!RANK_TIERS.some((r) => r.rank === rank)) {
    return { ok: false, status: 400, error: `Invalid bot rank '${rank}'.` };
  }
  const difficulty = normalizeBotDifficulty(payload.difficulty);
  if (!difficulty) {
    return { ok: false, status: 400, error: 'Invalid bot difficulty (EASY, MEDIUM, HARD, ELITE).' };
  }

  let deckCardIds: string[] = Array.isArray(payload.deckCardIds)
    ? payload.deckCardIds.map(String).filter((id) => Boolean(db.global_cards[id]))
    : [];
  if (deckCardIds.length === 0) {
    const activeCards = Object.values(db.global_cards).filter((c) => c.active);
    const ordered =
      rank === 'E'
        ? [...activeCards].sort((a, b) => a.atk - b.atk)
        : [...activeCards].sort((a, b) => b.atk + b.def - (a.atk + a.def));
    deckCardIds = ordered.slice(0, 5).map((c) => c.id);
  }

  const rp = payload.rp !== undefined && Number.isFinite(Number(payload.rp))
    ? Math.max(0, Math.round(Number(payload.rp)))
    : (RANK_TIERS.find((r) => r.rank === rank)?.minRp ?? 100) + 50;

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'bot';
  const botId =
    typeof payload.bot_id === 'string' && payload.bot_id.trim()
      ? payload.bot_id.trim()
      : `bot-${slug}-${crypto.randomBytes(2).toString('hex')}`;
  const nowIso = new Date().toISOString();

  const bot: BotProfileRecord = {
    bot_id: botId,
    name,
    rank,
    difficulty,
    rp,
    wins: Math.max(0, Math.round(Number(payload.wins ?? 0))),
    losses: Math.max(0, Math.round(Number(payload.losses ?? 0))),
    deckCardIds: deckCardIds.slice(0, 5),
    active: payload.active !== undefined ? Boolean(payload.active) : true,
    created_at: nowIso,
    updated_at: nowIso,
  };
  db.bots_registry[botId] = bot;

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'CREATE_BOT',
    target: botId,
    payload: { name, rank, difficulty, rp },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 201, data: { bot } };
}

export function adminEditBot(
  db: DatabaseState,
  actor: AdminActorContext,
  botId: string,
  updates: Record<string, unknown>,
): AdminOpResult<{ bot: BotProfileRecord }> {
  hydrateDbDefaults(db);
  const bot = db.bots_registry[botId];
  if (!bot) {
    return { ok: false, status: 404, error: `Bot '${botId}' not found.` };
  }

  if (updates.name !== undefined) {
    const clean = String(updates.name).trim();
    if (clean.length < 2 || clean.length > 40) {
      return { ok: false, status: 400, error: 'Bot name must be 2..40 characters.' };
    }
    bot.name = clean;
  }
  if (updates.rank !== undefined) {
    const rank = String(updates.rank).trim().toUpperCase() as PlayerRank;
    if (!RANK_TIERS.some((r) => r.rank === rank)) {
      return { ok: false, status: 400, error: `Invalid bot rank '${rank}'.` };
    }
    bot.rank = rank;
  }
  if (updates.difficulty !== undefined) {
    const diff = normalizeBotDifficulty(updates.difficulty);
    if (!diff) {
      return { ok: false, status: 400, error: 'Invalid bot difficulty.' };
    }
    bot.difficulty = diff;
  }
  if (updates.rp !== undefined && Number.isFinite(Number(updates.rp))) {
    bot.rp = Math.max(0, Math.round(Number(updates.rp)));
  }
  if (updates.active !== undefined) {
    bot.active = Boolean(updates.active);
  }
  if (updates.resetRecord) {
    bot.wins = 0;
    bot.losses = 0;
  }
  if (Array.isArray(updates.deckCardIds)) {
    const valid = updates.deckCardIds.map(String).filter((id) => Boolean(db.global_cards[id]));
    if (valid.length === 0) {
      return { ok: false, status: 400, error: 'At least one valid card ID is required.' };
    }
    bot.deckCardIds = valid.slice(0, 5);
  }
  bot.updated_at = new Date().toISOString();

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'EDIT_BOT',
    target: botId,
    payload: updates,
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { bot } };
}

export function adminDeleteBot(
  db: DatabaseState,
  actor: AdminActorContext,
  botId: string,
): AdminOpResult<{ botId: string; deleted: boolean }> {
  hydrateDbDefaults(db);
  if (!db.bots_registry[botId]) {
    return { ok: false, status: 404, error: `Bot '${botId}' not found.` };
  }
  delete db.bots_registry[botId];

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_BOT',
    target: botId,
    payload: {},
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { botId, deleted: true } };
}

export function adminGetEffectsPage(
  db: DatabaseState,
  page = 1,
  pageSize = 8,
): {
  page: number;
  pageSize: number;
  totalPages: number;
  totalEffects: number;
  effects: Array<DynamicEffectDef & { usedByCardIds: string[]; usedCount: number }>;
} {
  const usageMap: Record<string, string[]> = {};
  for (const card of Object.values(db.global_cards)) {
    if (card.effectId) {
      usageMap[card.effectId] = usageMap[card.effectId] ?? [];
      usageMap[card.effectId]!.push(card.id);
    }
  }
  const all = Object.values(db.effect_registry)
    .sort((a, b) => Number(Boolean(a.is_builtin)) - Number(Boolean(b.is_builtin)) || a.name.localeCompare(b.name))
    .map((eff) => ({
      ...eff,
      usedByCardIds: usageMap[eff.effect_id] ?? [],
      usedCount: (usageMap[eff.effect_id] ?? []).length,
    }));
  const safeSize = Math.max(1, Math.min(25, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalEffects: all.length,
    effects: all.slice(start, start + safeSize),
  };
}

export function adminEditEffect(
  db: DatabaseState,
  actor: AdminActorContext,
  effectId: string,
  updates: Record<string, unknown>,
): AdminOpResult<{ effect: DynamicEffectDef }> {
  const existing = db.effect_registry[effectId];
  if (!existing) {
    const err = `Effect '${effectId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'EDIT_EFFECT',
      target: effectId,
      payload: updates,
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const merged: Record<string, unknown> = {
    effect_id: existing.effect_id,
    name: updates.name ?? existing.name,
    description_template: updates.description_template ?? existing.description_template,
    trigger_phase: updates.trigger_phase ?? existing.trigger_phase,
    target: updates.target ?? existing.target,
    params: updates.params ?? existing.params,
    mythic_penalty_params:
      updates.mythic_penalty_params !== undefined ? updates.mythic_penalty_params : existing.mythic_penalty_params,
    enabled: updates.enabled !== undefined ? Boolean(updates.enabled) : existing.enabled,
  };
  const tempRegistry = { ...db.effect_registry };
  delete tempRegistry[effectId];
  const res = validateAndBuildEffect(merged, tempRegistry);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'EDIT_EFFECT',
      target: effectId,
      payload: updates,
      ip: actor.ip,
      result: 'REJECTED',
      details: res.error,
    });
    return { ok: false, status: 400, error: res.error };
  }

  const saved: DynamicEffectDef = {
    ...res.effect,
    effect_id: existing.effect_id,
    is_builtin: existing.is_builtin,
    template_key: existing.template_key,
    created_at: existing.created_at,
  };
  db.effect_registry[effectId] = saved;

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'EDIT_EFFECT',
    target: effectId,
    payload: updates,
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return { ok: true, status: 200, data: { effect: saved } };
}

export function adminDeleteEffect(
  db: DatabaseState,
  actor: AdminActorContext,
  effectId: string,
  options?: { mode?: 'reassign' | 'remove'; reassignEffectId?: string; force?: boolean },
): AdminOpResult<{
  effectId: string;
  deleted: boolean;
  requiresConfirmation?: boolean;
  referencingCards?: Array<{ id: string; name: string }>;
  affectedCards?: number;
  reassignedTo?: string | null;
}> {
  const existing = db.effect_registry[effectId];
  if (!existing) {
    const err = `Effect '${effectId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'DELETE_EFFECT',
      target: effectId,
      payload: options ?? {},
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const referencingCards = Object.values(db.global_cards)
    .filter((c) => c.effectId === effectId)
    .map((c) => ({ id: c.id, name: c.name }));

  if (referencingCards.length > 0 && !options?.mode && !options?.force) {
    return {
      ok: false,
      status: 409,
      error: `Effect '${existing.name}' is used by ${referencingCards.length} card(s). Choose mode: 'reassign' or 'remove'.`,
      data: {
        effectId,
        deleted: false,
        requiresConfirmation: true,
        referencingCards,
      },
    };
  }

  let reassignedTo: string | null = null;
  if (options?.mode === 'reassign') {
    const nextId = String(options.reassignEffectId ?? '').trim();
    if (!nextId || nextId === effectId || !db.effect_registry[nextId]) {
      return { ok: false, status: 400, error: `Invalid reassignEffectId '${nextId}'.` };
    }
    reassignedTo = nextId;
  }

  const affectedCardIds = new Set(referencingCards.map((c) => c.id));
  for (const card of Object.values(db.global_cards)) {
    if (card.effectId === effectId) {
      if (reassignedTo) {
        card.effectId = reassignedTo;
      } else {
        delete card.effectId;
      }
      card.updated_at = new Date().toISOString();
    }
  }
  for (const invList of Object.values(db.cards_inventory)) {
    for (const rec of invList) {
      if (rec.effect_id === effectId || (rec.source_card_id && affectedCardIds.has(rec.source_card_id))) {
        if (reassignedTo) {
          rec.effect_id = reassignedTo;
        } else {
          delete rec.effect_id;
        }
      }
    }
  }

  delete db.effect_registry[effectId];
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_EFFECT',
    target: effectId,
    payload: { mode: options?.mode ?? (options?.force ? 'remove' : 'none'), reassignedTo, affectedCards: referencingCards.length },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: {
      effectId,
      deleted: true,
      affectedCards: referencingCards.length,
      reassignedTo,
    },
  };
}

function isCardReferencedInActiveBattle(db: DatabaseState, cardId: string): boolean {
  const matchCard = (c: { id?: string; sourceCardId?: string } | null | undefined): boolean =>
    Boolean(c && (c.sourceCardId === cardId || c.id === cardId || (typeof c.id === 'string' && c.id.startsWith(`${cardId}-gift-`))));

  for (const battle of Object.values(db.battles ?? {})) {
    if (battle.status !== 'PLANNING') continue;
    const duel = battle.duel_state;
    if (!duel) continue;
    const pools = [
      ...(duel.playerHand ?? []),
      ...(duel.playerReserve ?? []),
      ...(duel.opponentPool ?? []),
      ...(duel.playedCards ?? []),
      ...Object.values(duel.playerSlots ?? {}),
      ...Object.values(duel.opponentSlots ?? {}),
      ...(duel.playerGraveyard ?? []).map((g) => g.card),
      ...(duel.opponentGraveyard ?? []).map((g) => g.card),
    ];
    if (pools.some((item) => matchCard(item))) return true;
  }
  return false;
}

function isCardReferencedInGraveyard(db: DatabaseState, cardId: string): boolean {
  return Object.values(db.graveyard ?? {}).some(
    (g) => g.template_id === cardId || g.card_id === cardId || g.card_id.startsWith(`${cardId}-gift-`),
  );
}

export function adminDeleteCard(
  db: DatabaseState,
  actor: AdminActorContext,
  cardId: string,
  options?: { mode?: 'convert_cores' | 'remove'; force?: boolean },
): AdminOpResult<{
  cardId: string;
  deleted: boolean;
  softDeleted?: boolean;
  requiresConfirmation?: boolean;
  instanceCount?: number;
  removedInstances?: number;
  coresRefunded?: number;
  mode?: string;
}> {
  const card = db.global_cards[cardId];
  if (!card) {
    const err = `Card '${cardId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'DELETE_CARD',
      target: cardId,
      payload: options ?? {},
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const inst = adminGetCardInstances(db, cardId);
  if (inst.instances.length > 0 && !options?.mode && !options?.force) {
    return {
      ok: false,
      status: 409,
      error: `Card '${card.name}' has ${inst.instances.length} owned instance(s). Confirm mode: 'convert_cores' or 'remove'.`,
      data: {
        cardId,
        deleted: false,
        requiresConfirmation: true,
        instanceCount: inst.instances.length,
      },
    };
  }

  const inActiveBattle = isCardReferencedInActiveBattle(db, cardId);
  const inGraveyard = isCardReferencedInGraveyard(db, cardId);
  const activeBattleOwnerIds = new Set<string>();
  if (inActiveBattle) {
    for (const battle of Object.values(db.battles ?? {})) {
      if (battle.status !== 'PLANNING') continue;
      for (const ownerPid of battle.player_ids ?? []) {
        activeBattleOwnerIds.add(ownerPid);
      }
    }
  }

  const mode = options?.mode ?? 'remove';
  const refundPerCard = Math.max(15, card.burnValue ?? 20);
  let removedInstances = 0;
  let coresRefunded = 0;

  for (const [pid, invList] of Object.entries(db.cards_inventory)) {
    // Fix 11: Never strip instances owned by a player inside an active battle
    if (activeBattleOwnerIds.has(pid)) continue;
    const kept = [];
    const playerRemovedIds = new Set<string>();
    let playerRefund = 0;
    for (const rec of invList) {
      const matches =
        rec.source_card_id === cardId ||
        rec.card_id === cardId ||
        rec.card_id.startsWith(`${cardId}-gift-`);
      if (matches) {
        removedInstances += 1;
        playerRemovedIds.add(rec.card_id);
        const curEx = typeof card.existingCount === 'number' ? card.existingCount : (card.mintedCount ?? 0);
        const nextEx = Math.max(0, curEx - 1);
        card.existingCount = nextEx;
        appendSupplyAuditLog(db, {
          template_id: cardId,
          instance_id: rec.card_id,
          serial_number: rec.serial_number,
          player_id: pid,
          action: 'RETIRE',
          delta: nextEx - curEx,
          existing_before: curEx,
          existing_after: nextEx,
          reason: `ADMIN_DELETE_CARD:${mode}:${actor.adminId}`,
        });
        if (mode === 'convert_cores') {
          playerRefund += refundPerCard;
        }
      } else {
        kept.push(rec);
      }
    }
    if (playerRemovedIds.size > 0) {
      db.cards_inventory[pid] = kept;
      const player = db.players[pid];
      if (player) {
        if (Array.isArray(player.deck_slots)) {
          player.deck_slots = player.deck_slots.map((slotId) =>
            slotId && playerRemovedIds.has(slotId) ? null : slotId,
          );
        }
        if (playerRefund > 0) {
          player.cores += playerRefund;
          coresRefunded += playerRefund;
          appendLedgerEntry(db, {
            player_id: pid,
            delta_type: 'CORES',
            delta_amount: playerRefund,
            balance_after: player.cores,
            reason: `CARD_RETIRED_REFUND:${cardId}`,
          });
          pushPlayerMailboxNotification(db, pid, {
            category: 'ADJUSTMENT',
            title: `Card Retired: ${card.name}`,
            message: `Converted ${playerRemovedIds.size} copy/copies to +${playerRefund} Cores.`,
          });
        }
        player.updated_at = new Date().toISOString();
      }
    }
  }

  for (const [pid, shList] of Object.entries(db.shadow_cards)) {
    if (activeBattleOwnerIds.has(pid)) continue;
    const nextSh = shList.filter((sh) => sh.original_card_id !== cardId);
    if (nextSh.length !== shList.length) {
      removedInstances += shList.length - nextSh.length;
      db.shadow_cards[pid] = nextSh;
    }
  }

  delete db.pack_config.cardWeightOverrides[cardId];
  const shouldSoftDelete = inActiveBattle || inGraveyard;
  if (shouldSoftDelete) {
    // Fix 11: Soft-delete templates referenced by active battles or graveyard logs
    card.deleted = true;
    card.active = false;
    card.existingCount = Math.max(0, (typeof card.existingCount === 'number' ? card.existingCount : (card.mintedCount ?? 0)) - removedInstances);
    card.version = (card.version ?? 1) + 1;
    card.updated_at = new Date().toISOString();
  } else {
    delete db.global_cards[cardId];
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: shouldSoftDelete ? 'SOFT_DELETE_CARD' : 'DELETE_CARD',
    target: cardId,
    payload: { cardName: card.name, mode, softDeleted: shouldSoftDelete, removedInstances, coresRefunded },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: { cardId, deleted: true, softDeleted: shouldSoftDelete, mode, removedInstances, coresRefunded },
  };
}

export function adminDeleteScenario(
  db: DatabaseState,
  actor: AdminActorContext,
  scenarioId: string,
): AdminOpResult<{ scenarioId: string; deleted: boolean }> {
  const scen = db.scenarios[scenarioId];
  if (!scen) {
    const err = `Scenario '${scenarioId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'DELETE_SCENARIO',
      target: scenarioId,
      payload: {},
      ip: actor.ip,
      result: 'FAILED',
      details: err,
    });
    return { ok: false, status: 404, error: err };
  }

  const deletedTitle = scen.title;
  delete db.scenarios[scenarioId];
  const fallback = Object.values(db.scenarios).find((s) => s.active) ?? Object.values(db.scenarios)[0] ?? null;
  for (const p of Object.values(db.players)) {
    if (p.scenario_title === deletedTitle) {
      if (fallback) {
        p.scenario_title = fallback.title;
        p.hidden_rule_text = fallback.hidden_rule_text;
        p.scenario_total_days = fallback.day_end;
      } else {
        p.scenario_title = 'THE CRIMSON GATE';
        p.hidden_rule_text = 'Awaiting next active scenario directive.';
      }
      p.updated_at = new Date().toISOString();
    }
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_SCENARIO',
    target: scenarioId,
    payload: { title: deletedTitle, fallbackId: fallback?.scenario_id ?? null },
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return { ok: true, status: 200, data: { scenarioId, deleted: true } };
}

export function adminGetStoreItems(db: DatabaseState) {
  return { items: getEffectiveStoreCatalog(db) };
}

export function adminUpsertStoreItem(
  db: DatabaseState,
  actor: AdminActorContext,
  payload: Record<string, unknown>,
): AdminOpResult<{ item: ReturnType<typeof getEffectiveStoreCatalog>[number] }> {
  const cfg = ensureStoreConfig(db);
  const title = String(payload.title ?? '').trim().slice(0, 48);
  const subtitle = String(payload.subtitle ?? '').trim().slice(0, 120);
  const stars = Math.round(Number(payload.defaultStars ?? payload.stars ?? 0));
  if (title.length < 2) {
    return { ok: false, status: 400, error: 'Store item title must be at least 2 characters.' };
  }
  if (!Number.isInteger(stars) || stars < 0 || stars > 50000) {
    return { ok: false, status: 400, error: 'Store item Stars price must be an integer 0..50000.' };
  }
  const categoryRaw = String(payload.category ?? 'COSMETIC').toUpperCase();
  const category: StoreCatalogCustomItem['category'] =
    categoryRaw === 'BUNDLE' || categoryRaw === 'FEATURE' ? categoryRaw : 'COSMETIC';

  const existingId = typeof payload.id === 'string' && payload.id.trim() ? payload.id.trim() : '';
  const isBuiltin = existingId && STORE_CATALOG.some((it) => it.id === existingId);

  if (isBuiltin) {
    cfg.itemOverrides = cfg.itemOverrides ?? {};
    cfg.itemOverrides[existingId] = { title, subtitle: subtitle || STORE_CATALOG.find((it) => it.id === existingId)?.subtitle, defaultStars: stars };
    cfg.priceOverrides[existingId] = stars;
    if (payload.active !== undefined) {
      const set = new Set(cfg.disabledItemIds ?? []);
      if (payload.active) set.delete(existingId);
      else set.add(existingId);
      cfg.disabledItemIds = Array.from(set);
    }
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'UPSERT_STORE_ITEM',
      target: existingId,
      payload: { title, stars, isBuiltin: true },
      ip: actor.ip,
      result: 'SUCCESS',
    });
    const updated = getEffectiveStoreCatalog(db).find((i) => i.id === existingId)!;
    return { ok: true, status: 200, data: { item: updated } };
  }

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'item';
  const itemId = existingId && /^[a-z0-9_-]{3,40}$/.test(existingId)
    ? existingId
    : `shop-${slug}-${crypto.randomBytes(2).toString('hex')}`;
  cfg.customItems = cfg.customItems ?? [];
  const idx = cfg.customItems.findIndex((c) => c.id === itemId);
  const record: StoreCatalogCustomItem = {
    id: itemId,
    title,
    subtitle: subtitle || 'Special limited vault item.',
    defaultStars: stars,
    category,
    active: payload.active !== false,
    badge: typeof payload.badge === 'string' && payload.badge.trim() ? payload.badge.trim().slice(0, 16) : undefined,
  };
  if (idx >= 0) cfg.customItems[idx] = record;
  else cfg.customItems.push(record);
  cfg.priceOverrides[itemId] = stars;

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'UPSERT_STORE_ITEM',
    target: itemId,
    payload: { title, stars, category, isBuiltin: false },
    ip: actor.ip,
    result: 'SUCCESS',
  });
  const updated = getEffectiveStoreCatalog(db).find((i) => i.id === itemId)!;
  return { ok: true, status: idx >= 0 ? 200 : 201, data: { item: updated } };
}

export function adminToggleStoreItem(
  db: DatabaseState,
  actor: AdminActorContext,
  itemId: string,
  active: boolean,
): AdminOpResult<{ itemId: string; active: boolean }> {
  const cfg = ensureStoreConfig(db);
  const catalog = getEffectiveStoreCatalog(db);
  const found = catalog.find((it) => it.id === itemId);
  if (!found) {
    return { ok: false, status: 404, error: `Store item '${itemId}' not found.` };
  }
  const disabledSet = new Set(cfg.disabledItemIds ?? []);
  if (active) disabledSet.delete(itemId);
  else disabledSet.add(itemId);
  cfg.disabledItemIds = Array.from(disabledSet);

  const custom = (cfg.customItems ?? []).find((c) => c.id === itemId);
  if (custom) custom.active = active;

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'TOGGLE_STORE_ITEM',
    target: itemId,
    payload: { active },
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return { ok: true, status: 200, data: { itemId, active } };
}

export function adminDeleteStoreItem(
  db: DatabaseState,
  actor: AdminActorContext,
  itemId: string,
): AdminOpResult<{ itemId: string; deleted: boolean; disabledBuiltin?: boolean }> {
  const cfg = ensureStoreConfig(db);
  const isBuiltin = STORE_CATALOG.some((it) => it.id === itemId);
  if (isBuiltin) {
    const disabledSet = new Set(cfg.disabledItemIds ?? []);
    disabledSet.add(itemId);
    cfg.disabledItemIds = Array.from(disabledSet);
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: 'DELETE_STORE_ITEM',
      target: itemId,
      payload: { disabledBuiltin: true },
      ip: actor.ip,
      result: 'SUCCESS',
    });
    return { ok: true, status: 200, data: { itemId, deleted: true, disabledBuiltin: true } };
  }

  const before = (cfg.customItems ?? []).length;
  cfg.customItems = (cfg.customItems ?? []).filter((c) => c.id !== itemId);
  if (cfg.customItems.length === before) {
    return { ok: false, status: 404, error: `Store item '${itemId}' not found.` };
  }
  delete cfg.priceOverrides[itemId];
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_STORE_ITEM',
    target: itemId,
    payload: { disabledBuiltin: false },
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return { ok: true, status: 200, data: { itemId, deleted: true } };
}

export function adminListActiveBattles(
  db: DatabaseState,
  page = 1,
  pageSize = 8,
): {
  page: number;
  pageSize: number;
  totalPages: number;
  totalActive: number;
  battles: Array<{
    battle_id: string;
    mode: string;
    status: string;
    player_ids: string[];
    usernames: string[];
    turn: number;
    created_at: string;
  }>;
} {
  const all = Object.values(db.battles)
    .filter((b) => b.status === 'PLANNING')
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((b) => ({
      battle_id: b.battle_id,
      mode: b.mode,
      status: b.status,
      player_ids: b.player_ids,
      usernames: b.player_ids.map((pid) => db.players[pid]?.username ?? pid),
      turn: b.duel_state?.turn ?? 1,
      created_at: b.created_at,
    }));
  const safeSize = Math.max(1, Math.min(25, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalActive: all.length,
    battles: all.slice(start, start + safeSize),
  };
}

export function adminForceEndBattle(
  db: DatabaseState,
  actor: AdminActorContext,
  battleId: string,
  reason = 'Force-ended by Commander (stuck session cleared).',
): AdminOpResult<{ battleId: string; status: string; notifiedPlayers: number }> {
  const battle = db.battles[battleId];
  if (!battle) {
    return { ok: false, status: 404, error: `Battle '${battleId}' not found.` };
  }
  const cleanReason = String(reason || 'Force-ended by Commander.').slice(0, 140);
  battle.status = 'FORCE_ENDED';
  battle.updated_at = new Date().toISOString();
  let notifiedPlayers = 0;
  for (const pid of battle.player_ids) {
    if (db.players[pid]) {
      pushPlayerMailboxNotification(db, pid, {
        category: 'SYSTEM',
        title: 'Battle Force-Ended',
        message: cleanReason,
        details: `Battle ${battleId}`,
      });
      notifiedPlayers += 1;
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'FORCE_END_BATTLE',
    target: battleId,
    payload: { reason: cleanReason, notifiedPlayers },
    ip: actor.ip,
    result: 'SUCCESS',
  });
  return {
    ok: true,
    status: 200,
    data: { battleId, status: battle.status, notifiedPlayers },
  };
}

export function adminGetAntiCheatLogsPage(
  db: DatabaseState,
  page = 1,
  pageSize = 8,
  filters?: { severity?: string; eventType?: string; telegramId?: string },
): {
  page: number;
  pageSize: number;
  totalPages: number;
  totalLogs: number;
  logs: AntiCheatLogRecord[];
} {
  let all = [...(db.anticheat_logs ?? [])].reverse();
  const sevFilter = filters?.severity?.trim().toUpperCase();
  const evtFilter = filters?.eventType?.trim().toLowerCase();
  const tgFilter = filters?.telegramId?.trim();
  if (sevFilter) all = all.filter((l) => l.severity.toUpperCase() === sevFilter);
  if (evtFilter) all = all.filter((l) => l.event_type.toLowerCase().includes(evtFilter));
  if (tgFilter) all = all.filter((l) => l.telegram_id === tgFilter);
  const safeSize = Math.max(1, Math.min(50, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalLogs: all.length,
    logs: all.slice(start, start + safeSize),
  };
}

export function adminDeleteAllCards(
  db: DatabaseState,
  actor: AdminActorContext,
  options?: { confirm?: boolean; confirmationPhrase?: string; mode?: 'convert_cores' | 'remove' },
): AdminOpResult<{
  deletedCards: number;
  preservedStarterCount: number;
  removedInstances: number;
  coresRefunded: number;
}> {
  if (!options?.confirm && options?.confirmationPhrase !== 'CONFIRM DELETE ALL CARDS') {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL CARDS'.",
    };
  }
  const starterIds = new Set(
    Object.values(db.global_cards)
      .filter((c) => c.isStarter === true && c.deleted !== true)
      .map((c) => c.id),
  );
  const toDelete = Object.values(db.global_cards).filter((c) => !starterIds.has(c.id) && c.deleted !== true);
  const mode = options?.mode ?? 'remove';
  let removedInstances = 0;
  let coresRefunded = 0;
  const fallbackPoolIds = Array.from(starterIds).filter((id) => Boolean(db.global_cards[id] && db.global_cards[id]!.deleted !== true));
  const deleteIdSet = new Set(toDelete.map((c) => c.id));
  const nowBulkIso = new Date().toISOString();

  // Fix 11 / Fix 26: Delete-All sections soft-delete templates only; never hard-delete referenced rows
  for (const card of toDelete) {
    delete db.pack_config.cardWeightOverrides[card.id];
    card.deleted = true;
    card.active = false;
    card.version = (card.version ?? 1) + 1;
    card.updated_at = nowBulkIso;
  }

  const activeBattleOwnerIds = new Set<string>();
  for (const battle of Object.values(db.battles ?? {})) {
    if (battle.status !== 'PLANNING') continue;
    for (const ownerPid of battle.player_ids ?? []) {
      activeBattleOwnerIds.add(ownerPid);
    }
  }

  for (const [pid, invList] of Object.entries(db.cards_inventory)) {
    if (activeBattleOwnerIds.has(pid)) continue;
    const kept = [];
    const removedIds = new Set<string>();
    let playerRefund = 0;
    for (const rec of invList) {
      const srcId = rec.source_card_id ?? rec.card_id;
      const hit = deleteIdSet.has(srcId) || Array.from(deleteIdSet).some((cid) => rec.card_id.startsWith(`${cid}-gift-`));
      if (hit) {
        removedInstances += 1;
        removedIds.add(rec.card_id);
        const gc = db.global_cards[srcId];
        if (gc) {
          const cur = typeof gc.existingCount === 'number' ? gc.existingCount : (gc.mintedCount ?? 0);
          gc.existingCount = Math.max(0, cur - 1);
          gc.version = (gc.version ?? 1) + 1;
        }
        const curBefore = gc ? (typeof gc.existingCount === 'number' ? gc.existingCount + 1 : (gc.mintedCount ?? 1)) : 0;
        const nextAfter = gc ? gc.existingCount ?? 0 : 0;
        appendSupplyAuditLog(db, {
          template_id: srcId,
          instance_id: rec.card_id,
          serial_number: rec.serial_number,
          player_id: pid,
          action: 'RETIRE',
          delta: gc ? nextAfter - curBefore : 0,
          existing_before: curBefore,
          existing_after: nextAfter,
          reason: `BULK_SOFT_DELETE:${mode}:${actor.adminId}`,
        });
        if (mode === 'convert_cores') {
          playerRefund += Math.max(15, rec.burn_value ?? 20);
        }
      } else {
        kept.push(rec);
      }
    }
    if (removedIds.size > 0) {
      db.cards_inventory[pid] = kept;
      const player = db.players[pid];
      if (player) {
        if (Array.isArray(player.deck_slots)) {
          player.deck_slots = player.deck_slots.map((sid) => (sid && removedIds.has(sid) ? null : sid));
        }
        if (playerRefund > 0) {
          player.cores += playerRefund;
          coresRefunded += playerRefund;
          appendLedgerEntry(db, {
            player_id: pid,
            delta_type: 'CORES',
            delta_amount: playerRefund,
            balance_after: player.cores,
            reason: 'BULK_RETIRE_CARDS_REFUND',
          });
          pushPlayerMailboxNotification(db, pid, {
            category: 'ADJUSTMENT',
            title: 'Cards Retired · Core Refund',
            message: `${removedIds.size} retired card(s) converted to +${playerRefund} Cores.`,
          });
        }
        player.updated_at = nowBulkIso;
      }
    }
  }

  for (const [pid, shList] of Object.entries(db.shadow_cards)) {
    if (activeBattleOwnerIds.has(pid)) continue;
    const nextSh = shList.filter((sh) => !deleteIdSet.has(sh.original_card_id));
    if (nextSh.length !== shList.length) {
      removedInstances += shList.length - nextSh.length;
      db.shadow_cards[pid] = nextSh;
    }
  }

  if (fallbackPoolIds.length > 0 && db.bots_registry) {
    for (const bot of Object.values(db.bots_registry)) {
      let changed = false;
      const repaired = bot.deckCardIds.map((cid, idx) => {
        const gc = db.global_cards[cid];
        if (gc && gc.deleted !== true) return cid;
        changed = true;
        return fallbackPoolIds[idx % fallbackPoolIds.length]!;
      });
      if (changed) {
        bot.deckCardIds = repaired;
        bot.updated_at = nowBulkIso;
      }
    }
  }

  const preservedStarterCount = Object.values(db.global_cards).filter((c) => c.deleted !== true).length;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_ALL_CARDS',
    target: 'GLOBAL_CARDS',
    payload: { deletedCards: toDelete.length, softDeleted: true, preservedStarterCount, removedInstances, coresRefunded, mode },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: {
      deletedCards: toDelete.length,
      preservedStarterCount,
      removedInstances,
      coresRefunded,
    },
  };
}

export function adminDeleteAllEffects(
  db: DatabaseState,
  actor: AdminActorContext,
  options?: { confirm?: boolean; confirmationPhrase?: string },
): AdminOpResult<{ deletedEffects: number; preservedBuiltinCount: number; detachedCards: number }> {
  if (!options?.confirm && options?.confirmationPhrase !== 'CONFIRM DELETE ALL EFFECTS') {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL EFFECTS'.",
    };
  }
  const toDelete = Object.values(db.effect_registry).filter((e) => !e.is_builtin);
  const deleteIds = new Set(toDelete.map((e) => e.effect_id));
  for (const eff of toDelete) {
    delete db.effect_registry[eff.effect_id];
  }

  let detachedCards = 0;
  for (const card of Object.values(db.global_cards)) {
    if (card.effectId && deleteIds.has(card.effectId)) {
      delete card.effectId;
      delete card.effectParams;
      card.updated_at = new Date().toISOString();
      detachedCards += 1;
    }
  }
  for (const invList of Object.values(db.cards_inventory)) {
    for (const rec of invList) {
      if (rec.effect_id && deleteIds.has(rec.effect_id)) {
        delete rec.effect_id;
        delete rec.effect_params;
      }
    }
  }

  const preservedBuiltinCount = Object.keys(db.effect_registry).length;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_ALL_EFFECTS',
    target: 'EFFECT_REGISTRY',
    payload: { deletedEffects: toDelete.length, preservedBuiltinCount, detachedCards },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: { deletedEffects: toDelete.length, preservedBuiltinCount, detachedCards },
  };
}

export function adminDeleteAllSkills(
  db: DatabaseState,
  actor: AdminActorContext,
  options?: { confirm?: boolean; confirmationPhrase?: string },
): AdminOpResult<{ deletedSkills: number; cleanedPlayers: number }> {
  if (!options?.confirm && options?.confirmationPhrase !== 'CONFIRM DELETE ALL SKILLS') {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL SKILLS'.",
    };
  }
  hydrateDbDefaults(db);
  const deletedSkills = Object.keys(db.skill_registry ?? {}).length;
  db.skill_registry = {};
  let cleanedPlayers = 0;
  for (const player of Object.values(db.players)) {
    const hadAny =
      (player.equipped_skill_ids?.length ?? 0) > 0 ||
      (player.owned_skill_ids?.length ?? 0) > 0 ||
      Object.keys(player.rank_skill_choices ?? {}).length > 0 ||
      Object.keys(player.skill_levels ?? {}).length > 0;
    player.equipped_skill_ids = [];
    player.owned_skill_ids = [];
    player.rank_skill_choices = {};
    player.skill_levels = {};
    player.skill_cooldowns = {};
    if (hadAny) {
      player.updated_at = new Date().toISOString();
      cleanedPlayers += 1;
    }
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_ALL_SKILLS',
    target: 'SKILL_REGISTRY',
    payload: { deletedSkills, cleanedPlayers },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { deletedSkills, cleanedPlayers } };
}

export function adminDeleteAllBots(
  db: DatabaseState,
  actor: AdminActorContext,
  options?: { confirm?: boolean; confirmationPhrase?: string },
): AdminOpResult<{ deletedBots: number; preservedFallbackBotId: string | null }> {
  if (!options?.confirm && options?.confirmationPhrase !== 'CONFIRM DELETE ALL BOTS') {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL BOTS'.",
    };
  }
  hydrateDbDefaults(db);
  const allBots = Object.values(db.bots_registry ?? {});
  // Preserve 1 fallback bot so 10s matchmaking fallback & default registry seed stay intact
  const fallback =
    allBots.find((b) => b.active) ??
    allBots[0] ??
    null;
  let deletedBots = 0;
  for (const bot of allBots) {
    if (fallback && bot.bot_id === fallback.bot_id) continue;
    delete db.bots_registry[bot.bot_id];
    deletedBots += 1;
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_ALL_BOTS',
    target: 'BOTS_REGISTRY',
    payload: { deletedBots, preservedFallbackBotId: fallback?.bot_id ?? null },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: { deletedBots, preservedFallbackBotId: fallback?.bot_id ?? null },
  };
}

export function adminDeleteAllScenarios(
  db: DatabaseState,
  actor: AdminActorContext,
  options?: { confirm?: boolean; confirmationPhrase?: string },
): AdminOpResult<{ deletedScenarios: number; preservedDefaultId: string | null }> {
  if (!options?.confirm && options?.confirmationPhrase !== 'CONFIRM DELETE ALL SCENARIOS') {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL SCENARIOS'.",
    };
  }
  hydrateDbDefaults(db);
  const allScens = Object.values(db.scenarios ?? {});
  const preserved =
    db.scenarios['scen-crimson-gate'] ??
    allScens.find((s) => s.active) ??
    allScens[0] ??
    null;
  let deletedScenarios = 0;
  for (const sc of allScens) {
    if (preserved && sc.scenario_id === preserved.scenario_id) continue;
    delete db.scenarios[sc.scenario_id];
    deletedScenarios += 1;
  }

  if (preserved) {
    for (const p of Object.values(db.players)) {
      if (p.scenario_title !== preserved.title) {
        p.scenario_title = preserved.title;
        p.hidden_rule_text = preserved.hidden_rule_text;
        p.scenario_total_days = preserved.day_end;
        p.updated_at = new Date().toISOString();
      }
    }
  }

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_ALL_SCENARIOS',
    target: 'SCENARIOS',
    payload: { deletedScenarios, preservedDefaultId: preserved?.scenario_id ?? null },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: { deletedScenarios, preservedDefaultId: preserved?.scenario_id ?? null },
  };
}

export function adminDeleteAllStoreItems(
  db: DatabaseState,
  actor: AdminActorContext,
  options?: { confirm?: boolean; confirmationPhrase?: string },
): AdminOpResult<{ deletedCustomItems: number; hiddenOptionalBuiltins: number }> {
  if (!options?.confirm && options?.confirmationPhrase !== 'CONFIRM DELETE ALL STORE') {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL STORE'.",
    };
  }
  const cfg = ensureStoreConfig(db);
  const deletedCustomItems = (cfg.customItems ?? []).length;
  for (const custom of cfg.customItems ?? []) {
    delete cfg.priceOverrides[custom.id];
  }
  cfg.customItems = [];

  // Preserve core 'living-card-art' subscription; hide optional built-in store extras
  const protectedCoreId = 'living-card-art';
  const disabledSet = new Set(cfg.disabledItemIds ?? []);
  let hiddenOptionalBuiltins = 0;
  for (const item of STORE_CATALOG) {
    if (item.id === protectedCoreId) {
      disabledSet.delete(item.id);
    } else if (!disabledSet.has(item.id)) {
      disabledSet.add(item.id);
      hiddenOptionalBuiltins += 1;
    }
  }
  cfg.disabledItemIds = Array.from(disabledSet);

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'DELETE_ALL_STORE_ITEMS',
    target: 'STORE_CATALOG',
    payload: { deletedCustomItems, hiddenOptionalBuiltins, protectedCoreId },
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 200,
    data: { deletedCustomItems, hiddenOptionalBuiltins },
  };
}


