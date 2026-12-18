import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { DynamicEffectDef } from '../src/arenaEngine.ts';
import {
  DEFAULT_GAME_CONFIG,
  PANTHEON_DIVINE_RANKS,
  STORE_CATALOG,
  getCardDisplayHp,
  getEstimatedLadderRank,
  getRankForRp,
  type DivinePantheonRank,
  type DynamicPackConfig,
  type GlobalGameConfig,
  type ShadowCard,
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
import {
  appendAdminAuditLog,
  appendLedgerEntry,
  applyStoreUnlockToPlayerRecord,
  createEmptyDb,
  ensureStoreConfig,
  shadowCardToInventoryRecord,
  upsertPlayerLeaderboardEntry,
  type DatabaseState,
  type DbBackupRecord,
  type PlayerRecord,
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
  const players = Object.values(db.players);
  const bannedCount = players.filter((p) => p.banned).length;
  const flaggedCount = players.filter((p) => p.flagged_review).length;
  const activeCards = Object.values(db.global_cards).filter((c) => c.active);
  const enabledEffects = Object.values(db.effect_registry).filter((e) => e.enabled);
  const activeScenarios = Object.values(db.scenarios).filter((s) => s.active);

  return {
    totalPlayers: players.length,
    bannedPlayers: bannedCount,
    flaggedPlayers: flaggedCount,
    totalGlobalCards: Object.keys(db.global_cards).length,
    activeGlobalCards: activeCards.length,
    totalEffects: Object.keys(db.effect_registry).length,
    enabledEffects: enabledEffects.length,
    activeScenarios: activeScenarios.length,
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
): AdminOpResult<{ card: GlobalCardRecord; totalCards: number }> {
  const res = validateAndBuildCard(rawPayload, db.effect_registry, actor.adminId);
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

  db.global_cards[res.card.id] = res.card;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'CREATE_CARD',
    target: res.card.id,
    payload: rawPayload,
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return {
    ok: true,
    status: 201,
    data: {
      card: res.card,
      totalCards: Object.keys(db.global_cards).length,
    },
  };
}

export function adminEditCard(
  db: DatabaseState,
  actor: AdminActorContext,
  cardId: string,
  updates: Record<string, unknown>,
): AdminOpResult<{ card: GlobalCardRecord }> {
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
    atk: updates.atk ?? existing.atk,
    def: updates.def ?? existing.def,
    hp: updates.hp ?? existing.hp ?? getCardDisplayHp(existing),
    special: updates.special ?? existing.special,
    effectId: updates.effectId !== undefined ? updates.effectId : existing.effectId,
    mythicPenalty: updates.mythicPenalty !== undefined ? updates.mythicPenalty : existing.mythicPenalty,
    packWeight: updates.packWeight ?? existing.packWeight,
    maxUpgradeCap: updates.maxUpgradeCap ?? existing.maxUpgradeCap,
    burnValue: updates.burnValue ?? existing.burnValue,
    maxSupply: updates.maxSupply !== undefined ? updates.maxSupply : existing.maxSupply,
    mintedCount: updates.mintedCount !== undefined ? updates.mintedCount : existing.mintedCount,
    shadowExtractable: updates.shadowExtractable ?? existing.shadowExtractable,
    artMotifKey: updates.artMotifKey ?? existing.artMotifKey,
    visualColor: updates.visualColor ?? existing.visualColor,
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
    created_by: existing.created_by,
    created_at: existing.created_at,
    updated_at: new Date().toISOString(),
  };
  db.global_cards[cardId] = updatedCard;

  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: 'EDIT_CARD',
    target: cardId,
    payload: updates,
    ip: actor.ip,
    result: 'SUCCESS',
  });

  return { ok: true, status: 200, data: { card: updatedCard } };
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
  const all = Object.values(db.global_cards).sort((a, b) => {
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
): AdminOpResult<{ packConfig: DynamicPackConfig }> {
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

  return { ok: true, status: 200, data: { packConfig: db.pack_config } };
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
    insight?: number;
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
  const insight = payload.insight !== undefined ? Math.round(Number(payload.insight)) : 0;
  const rp = payload.rp !== undefined ? Math.round(Number(payload.rp)) : 0;

  if (
    !Number.isFinite(cores) || cores < 0 || cores > 50_000 ||
    !Number.isFinite(insight) || insight < 0 || insight > 50 ||
    !Number.isFinite(rp) || rp < 0 || rp > 5_000
  ) {
    const err = 'Gift quantities out of bounds (cores 0..50000, insight 0..50, rp 0..5000).';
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

  if (insight > 0) {
    player.insight += insight;
    player.max_insight = Math.max(player.max_insight, player.insight);
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: 'INSIGHT',
      delta_amount: insight,
      balance_after: player.insight,
      reason: auditReason,
    });
    granted.insight = insight;
  }

  if (rp > 0) {
    player.rp += rp;
    player.rank = getRankForRp(player.rp, player.ascension_status === 'ASCENDED');
    player.peak_rp = Math.max(player.peak_rp, player.rp);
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
    if (!template) {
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
    const newCard: ShadowCard = {
      ...template,
      id: `${template.id}-gift-${crypto.randomBytes(3).toString('hex')}`,
      equipped: false,
    };
    const inv = db.cards_inventory[player.player_id] ?? [];
    inv.push(shadowCardToInventoryRecord(player.player_id, newCard));
    db.cards_inventory[player.player_id] = inv;
    granted.cardId = newCard.id;
    granted.cardName = newCard.name;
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
    const err = 'Specify at least one gift item (cores, insight, rp, cardId, or shadowCardId).';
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
  db.lobbies_2v2 = fresh.lobbies_2v2;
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
      insight: player.insight,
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
  const item = STORE_CATALOG.find((it) => it.id === payload.itemId);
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
  const item = STORE_CATALOG.find((it) => it.id === payload.itemId);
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
    applyStoreUnlockToPlayerRecord(db, playerId, item.id);
    unlockedDirectly = true;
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

