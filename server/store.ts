import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { ColiseumDuelState, RoleSlot } from '../src/arenaEngine.ts';
import {
  DEFAULT_GAME_CONFIG,
  DEFAULT_DYNAMIC_SKILLS,
  DEFAULT_PACK_CONFIG,
  INITIAL_PLAYER_STATE,
  SEASON_LENGTH_DAYS,
  STORE_CATALOG,
  applyStoreUnlockToState,
  getCardCurrentHp,
  getCardDisplayHp,
  getCardElement,
  getCardMaxHp,
  getCardRepairCost,
  getCardRole,
  getEstimatedLadderRank,
  getRankOrderIndex,
  getS_RankLeaderboard,
  isPlayerAscensionEligible,
  isStoreItemOwned,
  resolveCardEffectInfo,
  type ArenaMode,
  type CardEffectRegistryEntry,
  type CardFoilId,
  type DivinePantheonRank,
  type DynamicPackConfig,
  type DynamicSkillDef,
  type GlobalGameConfig,
  type LeaderboardEntry,
  isLivingCardArtActive,
  type MailboxNotification,
  type MatchmakingOpponentInfo,
  type PlayerRank,
  type PlayerState,
  type RecentRivalEntry,
  type ShadowCard,
  type StoreItemDef,
  type StoreItemId,
} from '../src/gameState.ts';
import type { ArenaCard, DynamicEffectDef } from '../src/arenaEngine.ts';
import type {
  AntiCheatLogRecord,
  CardInventoryRecord,
  LedgerEntryRecord,
  PlayerRecordForScan,
} from './anticheat.ts';
import {
  createDefaultEffectRegistry,
  createDefaultGlobalCards,
  createDefaultScenarios,
  type GlobalCardRecord,
  type ScenarioRecord,
} from './registry.ts';

export interface PlayerRecord extends PlayerRecordForScan {
  username: string;
  avatar_url?: string | null;
  rank: PlayerState['rank'];
  peak_rank: PlayerState['rank'];
  peak_rp: number;
  streak: number;
  season_id: number;
  season_day: number;
  season_total_days: number;
  season_new_gods_ascended: number;
  ascension_status: PlayerState['ascensionStatus'];
  ascension_eligible: boolean;
  divine_rank: DivinePantheonRank | null;
  last_rank_transition: PlayerState['lastRankTransition'];
  atk: number;
  def: number;
  watchers: number;
  scenario_day: number;
  scenario_total_days: number;
  scenario_title: string;
  hidden_rule_revealed: boolean;
  hidden_rule_text: string;
  last_duel_result: string | null;
  scanlines_enabled: boolean;
  particles_enabled: boolean;
  deck_slots: (string | null)[];
  unlocked_foils: CardFoilId[];
  equipped_foil: CardFoilId;
  equipped_skill_ids: string[];
  skill_levels: Record<string, number>;
  owned_skill_ids?: string[];
  skill_cooldowns?: Record<string, number>;
  rank_skill_choices?: Record<string, string>;
  living_card_art?: boolean;
  living_card_art_expires_at?: string | null;
  unlocked_living_art?: boolean;
  store_unlocks?: string[];
  store_gifted_items?: string[];
  elite_aura_unlocked?: boolean;
  emote_pack_unlocked?: boolean;
  founder_bundle_unlocked?: boolean;
  banned?: boolean;
  ban_reason?: string | null;
  banned_at?: string | null;
  banned_by?: string | null;
  updated_at: string;
}

export interface ShadowCardRecord {
  id: string;
  player_id: string;
  original_card_id: string;
  monochrome_copy_data: ShadowCard;
  frozen_stats: { atk: number; def: number; hp: number };
  extracted_at: string;
}

export interface BattleRecord {
  battle_id: string;
  mode: ArenaMode;
  seed: string;
  nonce: string;
  player_ids: string[];
  from_scenario: boolean;
  is_final_trial: boolean;
  is_practice?: boolean;
  balance_config_snapshot?: GlobalGameConfig;
  deploy_state: Record<string, unknown> | null;
  resolved_state: ColiseumDuelState | null;
  duel_state: ColiseumDuelState;
  outcome_hash: string | null;
  used_outcome_hashes: string[];
  status: 'PLANNING' | 'FINISHED' | 'CANCELLED' | 'FORCE_ENDED';
  created_at: string;
  updated_at: string;
}

export interface GraveyardRecord {
  id: string;
  player_id: string;
  card_id: string;
  template_id?: string;
  serial?: string;
  serial_number?: number;
  card_name: string;
  rarity: ShadowCard['rarity'];
  role: string;
  location?: 'GRAVEYARD';
  cause_of_death: string;
  cause_code?: string;
  killed_by?: Record<string, unknown>;
  round?: number;
  turn?: number;
  destroyed_at: string;
  battle_id: string;
}

export interface SupplyAuditLogRecord {
  id: string;
  template_id: string;
  instance_id: string;
  serial_number?: number;
  serial?: string;
  player_id?: string;
  battle_id?: string;
  action: 'MINT' | 'BURN' | 'DESTROY_COMBAT' | 'RETIRE' | 'OVERDRAW_BURN';
  delta: number;
  existing_before: number;
  existing_after: number;
  reason: string;
  timestamp: string;
}

export interface LeaderboardSeasonRecord {
  season_id: number;
  player_id: string;
  username: string;
  rp: number;
  rank: PlayerState['rank'];
  wins: number;
  losses: number;
  streak: number;
  position: number;
  ascension_eligible: boolean;
  updated_at: string;
}

export interface PackOpeningRecord {
  id: string;
  player_id: string;
  pack_id: string;
  seed: number;
  cards_dropped: { cardId: string; name: string; rarity: string; isDuplicate: boolean }[];
  duplicate_cores: number;
  holo_unlock: CardFoilId | null;
  timestamp: string;
}

export interface AdminAuditLogRecord {
  id: string;
  admin_id: string;
  action: string;
  target: string;
  payload: Record<string, unknown>;
  timestamp: string;
  ip: string;
  result: 'SUCCESS' | 'REJECTED' | 'FAILED';
  details?: string;
}

export interface ScenarioParticipationRecord {
  id: string;
  scenario_id: string;
  day: number;
  player_id: string;
  telegram_id: string;
  cleared: boolean;
  battle_id?: string;
  timestamp: string;
}

export interface SeasonConfigRecord {
  season_id: number;
  season_day: number;
  season_total_days: number;
  season_new_gods_ascended: number;
  updated_at: string;
}

export interface ArchivedLeaderboardRecord {
  archive_id: string;
  season_id: number;
  archived_at: string;
  archived_by: string;
  entries: LeaderboardSeasonRecord[];
}

export interface DbBackupRecord {
  backup_id: string;
  created_at: string;
  created_by: string;
  reason: string;
  file_path: string | null;
  player_count: number;
  ledger_count: number;
}

export interface BotWizardSession {
  admin_id: string;
  chat_id: string;
  flow:
    | 'createcard'
    | 'createeffect'
    | 'editcard'
    | 'packconfig'
    | 'scenario'
    | 'gift'
    | 'ban'
    | 'season'
    | 'ascend'
    | 'resetdb'
    | 'gamestats'
    | 'player'
    | 'bot'
    | 'store'
    | 'skill';
  step: number;
  draft: Record<string, unknown>;
  updated_at: string;
}

export interface BotProfileRecord {
  bot_id: string;
  name: string;
  rank: PlayerRank;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'ELITE';
  rp: number;
  wins: number;
  losses: number;
  deckCardIds: string[];
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MatchmakingQueueEntry {
  queue_id: string;
  player_id: string;
  telegram_id: string;
  username: string;
  rank: PlayerRank;
  rp: number;
  wins: number;
  losses: number;
  mode: ArenaMode;
  from_scenario: boolean;
  joined_at: string;
  last_heartbeat: string;
  matched_battle_id?: string;
  matched_seed?: string;
  matched_nonce?: string;
  matched_opponent?: MatchmakingOpponentInfo;
}

export interface AiRankProfile {
  rank: PlayerRank;
  title: string;
  aggression: number;
  guardPriority: number;
  magePriority: number;
  counterWeight: number;
  metaWeightScale: number;
  randomness: number;
  statScale: number;
}

export const AI_RANK_PROFILES: Record<PlayerRank, AiRankProfile> = {
  E: { rank: 'E', title: 'Novice Striker', aggression: 1.0, guardPriority: 0.9, magePriority: 0.85, counterWeight: 0.25, metaWeightScale: 0.2, randomness: 2.2, statScale: 0.85 },
  D: { rank: 'D', title: 'Awakened Tactician', aggression: 1.1, guardPriority: 1.0, magePriority: 0.95, counterWeight: 0.45, metaWeightScale: 0.4, randomness: 1.6, statScale: 0.92 },
  C: { rank: 'C', title: 'Rift Warden', aggression: 1.15, guardPriority: 1.15, magePriority: 1.05, counterWeight: 0.65, metaWeightScale: 0.6, randomness: 1.1, statScale: 1.0 },
  B: { rank: 'B', title: 'Coliseum Duelist', aggression: 1.25, guardPriority: 1.2, magePriority: 1.15, counterWeight: 0.85, metaWeightScale: 0.8, randomness: 0.7, statScale: 1.05 },
  A: { rank: 'A', title: 'Vanguard Commander', aggression: 1.35, guardPriority: 1.3, magePriority: 1.25, counterWeight: 1.1, metaWeightScale: 1.0, randomness: 0.4, statScale: 1.12 },
  S: { rank: 'S', title: 'Monarch Contender', aggression: 1.45, guardPriority: 1.35, magePriority: 1.35, counterWeight: 1.35, metaWeightScale: 1.25, randomness: 0.15, statScale: 1.2 },
  ASCENDED: { rank: 'ASCENDED', title: 'Astral Sovereign', aggression: 1.55, guardPriority: 1.45, magePriority: 1.45, counterWeight: 1.6, metaWeightScale: 1.5, randomness: 0.05, statScale: 1.28 },
};

export function getAiRankProfile(rank: string | undefined): AiRankProfile {
  const normalized = String(rank ?? 'B').toUpperCase() as PlayerRank;
  return AI_RANK_PROFILES[normalized] ?? AI_RANK_PROFILES.B;
}

export interface AiMetaSnapshotRecord {
  updated_at: string;
  battles_simulated: number;
  card_win_rates: Record<string, { name: string; rarity: string; wins: number; games: number; winRate: number; deltaWeight: number }>;
  role_win_rates: Record<string, { wins: number; games: number; winRate: number }>;
  rank_profile_stats: Record<string, { wins: number; games: number; avgTurns: number }>;
  top_meta_cards: { cardId: string; name: string; winRate: number; games: number }[];
}

export interface StorePendingInvoiceRecord {
  invoiceId: string;
  playerId: string;
  telegramId: string;
  itemId: StoreItemId;
  amountStars: number;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'FAILED' | 'REFUNDED';
  createdAt: string;
  paidAt?: string;
  telegramPaymentChargeId?: string;
}

export interface StoreCatalogCustomItem {
  id: string;
  title: string;
  subtitle: string;
  defaultStars: number;
  category: 'COSMETIC' | 'BUNDLE' | 'FEATURE';
  active: boolean;
  badge?: string;
}

export interface StoreConfigRecord {
  priceOverrides: Record<string, number>;
  playerPriceOverrides: Record<string, Record<string, number>>;
  playerFreeGrants: Record<string, string[]>;
  pendingInvoices: Record<string, StorePendingInvoiceRecord>;
  disabledItemIds?: string[];
  customItems?: StoreCatalogCustomItem[];
  itemOverrides?: Record<string, { title?: string; subtitle?: string; defaultStars?: number }>;
}

export interface DatabaseState {
  players: Record<string, PlayerRecord>; // keyed by player_id
  telegramIndex: Record<string, string>; // telegram_id -> player_id (unique 1:1 constraint)
  cards_inventory: Record<string, CardInventoryRecord[]>; // keyed by player_id
  shadow_cards: Record<string, ShadowCardRecord[]>; // keyed by player_id; unique(player_id, original_card_id)
  battles: Record<string, BattleRecord>; // keyed by battle_id
  ledger: LedgerEntryRecord[]; // append-only
  graveyard: GraveyardRecord[];
  leaderboard_season: Record<string, LeaderboardSeasonRecord>; // keyed by `${season_id}:${player_id}`
  anticheat_logs: AntiCheatLogRecord[];
  packs_openings: PackOpeningRecord[];
  global_cards: Record<string, GlobalCardRecord>;
  global_cards_initialized?: boolean;
  effect_registry: Record<string, DynamicEffectDef>;
  pack_config: DynamicPackConfig;
  scenarios: Record<string, ScenarioRecord>;
  scenario_participation: ScenarioParticipationRecord[];
  season_config: SeasonConfigRecord;
  archived_leaderboards: ArchivedLeaderboardRecord[];
  admin_audit_logs: AdminAuditLogRecord[]; // append-only
  supply_audit_logs?: SupplyAuditLogRecord[]; // append-only (Fix 11 / Fix 18)
  db_backups: DbBackupRecord[];
  bot_sessions: Record<string, BotWizardSession>;
  ai_meta_snapshot?: AiMetaSnapshotRecord;
  store_config?: StoreConfigRecord;
  game_config?: GlobalGameConfig;
  matchmaking_queue: Record<string, MatchmakingQueueEntry>;
  player_mailboxes: Record<string, MailboxNotification[]>;
  bots_registry: Record<string, BotProfileRecord>;
  skill_registry?: Record<string, DynamicSkillDef>;
  realtime_version?: number;
  realtime_events?: RealtimeEventRecord[];
  live_feed_throttle?: Record<string, number>;
}

export interface RealtimeEventRecord {
  eventId: string;
  version: number;
  channel: 'GLOBAL' | 'PERSONAL' | 'BATTLE';
  targetPlayerId?: string;
  battleId?: string;
  event: Record<string, unknown>;
  createdAt: number;
}

export function createDefaultSkillRegistry(): Record<string, DynamicSkillDef> {
  return {};
}

export function createDefaultBotsRegistry(
  globalCards: Record<string, GlobalCardRecord>,
): Record<string, BotProfileRecord> {
  const active = Object.values(globalCards).filter((c) => c.active && c.deleted !== true);
  const lowAtkIds = [...active]
    .filter((c) => c.atk <= 7)
    .sort((a, b) => a.atk - b.atk || a.name.localeCompare(b.name))
    .slice(0, 5)
    .map((c) => c.id);
  const midIds = [...active]
    .sort((a, b) => a.atk + a.def - (b.atk + b.def))
    .slice(0, 5)
    .map((c) => c.id);
  const highIds = [...active]
    .sort((a, b) => b.atk + b.def - (a.atk + a.def))
    .slice(0, 5)
    .map((c) => c.id);
  const nowIso = new Date().toISOString();

  const specs: Array<{
    bot_id: string;
    name: string;
    rank: PlayerRank;
    difficulty: BotProfileRecord['difficulty'];
    rp: number;
    wins: number;
    losses: number;
    deckCardIds: string[];
  }> = [
    { bot_id: 'bot-e-ember', name: '@EmberInitiate', rank: 'E', difficulty: 'EASY', rp: 110, wins: 6, losses: 7, deckCardIds: lowAtkIds.length >= 3 ? lowAtkIds : midIds },
    { bot_id: 'bot-d-ash', name: '@AshSentry', rank: 'D', difficulty: 'EASY', rp: 165, wins: 11, losses: 9, deckCardIds: lowAtkIds.length >= 3 ? lowAtkIds : midIds },
    { bot_id: 'bot-c-rune', name: '@Runewarden', rank: 'C', difficulty: 'MEDIUM', rp: 240, wins: 16, losses: 11, deckCardIds: midIds },
    { bot_id: 'bot-b-vex', name: '@Vex', rank: 'B', difficulty: 'MEDIUM', rp: 340, wins: 24, losses: 12, deckCardIds: midIds },
    { bot_id: 'bot-a-night', name: '@Nightblade', rank: 'A', difficulty: 'HARD', rp: 470, wins: 33, losses: 14, deckCardIds: highIds },
    { bot_id: 'bot-s-sovereign', name: '@SovereignEcho', rank: 'S', difficulty: 'ELITE', rp: 680, wins: 45, losses: 13, deckCardIds: highIds },
    { bot_id: 'bot-asc-first', name: '@FirstShadow', rank: 'ASCENDED', difficulty: 'ELITE', rp: 920, wins: 64, losses: 12, deckCardIds: highIds },
  ];

  const registry: Record<string, BotProfileRecord> = {};
  for (const s of specs) {
    registry[s.bot_id] = {
      ...s,
      active: true,
      created_at: nowIso,
      updated_at: nowIso,
    };
  }
  return registry;
}

export function hydrateDbDefaults(db: DatabaseState): DatabaseState {
  if (!db.players || typeof db.players !== 'object') db.players = {};
  if (!db.telegramIndex || typeof db.telegramIndex !== 'object') db.telegramIndex = {};
  if (!db.cards_inventory || typeof db.cards_inventory !== 'object') db.cards_inventory = {};
  if (!db.shadow_cards || typeof db.shadow_cards !== 'object') db.shadow_cards = {};
  if (!db.battles || typeof db.battles !== 'object') db.battles = {};
  if (!Array.isArray(db.ledger)) db.ledger = [];
  if (!Array.isArray(db.graveyard)) db.graveyard = [];
  if (!db.leaderboard_season || typeof db.leaderboard_season !== 'object') db.leaderboard_season = {};
  if (!Array.isArray(db.anticheat_logs)) db.anticheat_logs = [];
  if (!Array.isArray(db.packs_openings)) db.packs_openings = [];
  if ('lobbies_2v2' in db) {
    delete (db as unknown as Record<string, unknown>).lobbies_2v2;
  }
  if (!db.global_cards || typeof db.global_cards !== 'object') {
    db.global_cards = {};
  }
  if (!db.global_cards_initialized) {
    if (Object.keys(db.global_cards).length === 0) {
      db.global_cards = createDefaultGlobalCards();
    }
    db.global_cards_initialized = true;
  }
  if (!db.effect_registry || typeof db.effect_registry !== 'object' || Object.keys(db.effect_registry).length === 0) {
    db.effect_registry = createDefaultEffectRegistry();
  }
  const defaultPack = structuredClone(DEFAULT_PACK_CONFIG);
  db.pack_config = {
    ...defaultPack,
    ...(db.pack_config ?? {}),
    cardWeightMode: db.pack_config?.cardWeightMode === 'percentage' ? 'percentage' : 'relative',
    rarityWeights: {
      ...defaultPack.rarityWeights,
      ...(db.pack_config?.rarityWeights ?? {}),
    },
    cardWeightOverrides: {
      ...(db.pack_config?.cardWeightOverrides ?? {}),
    },
  };
  if (!db.scenarios || typeof db.scenarios !== 'object' || Object.keys(db.scenarios).length === 0) {
    db.scenarios = createDefaultScenarios();
  }
  if (!Array.isArray(db.scenario_participation)) db.scenario_participation = [];
  if (!db.season_config || typeof db.season_config !== 'object') {
    db.season_config = {
      season_id: 1,
      season_day: INITIAL_PLAYER_STATE.seasonDay,
      season_total_days: SEASON_LENGTH_DAYS,
      season_new_gods_ascended: INITIAL_PLAYER_STATE.seasonNewGodsAscended,
      updated_at: new Date().toISOString(),
    };
  }
  if (!Array.isArray(db.archived_leaderboards)) db.archived_leaderboards = [];
  if (!Array.isArray(db.admin_audit_logs)) db.admin_audit_logs = [];
  if (!Array.isArray(db.supply_audit_logs)) db.supply_audit_logs = [];
  if (!Array.isArray(db.db_backups)) db.db_backups = [];
  if (!db.bot_sessions || typeof db.bot_sessions !== 'object') db.bot_sessions = {};
  if (!db.matchmaking_queue || typeof db.matchmaking_queue !== 'object') {
    db.matchmaking_queue = {};
  }
  if (!db.player_mailboxes || typeof db.player_mailboxes !== 'object') {
    db.player_mailboxes = {};
  }
  if (!db.bots_registry || typeof db.bots_registry !== 'object' || Object.keys(db.bots_registry).length === 0) {
    db.bots_registry = createDefaultBotsRegistry(db.global_cards ?? {});
  }
  if (!db.skill_registry || typeof db.skill_registry !== 'object') {
    db.skill_registry = {};
  }
  if (typeof db.realtime_version !== 'number' || !Number.isFinite(db.realtime_version)) {
    db.realtime_version = 0;
  }
  if (!Array.isArray(db.realtime_events)) {
    db.realtime_events = [];
  }
  if (!db.live_feed_throttle || typeof db.live_feed_throttle !== 'object') {
    db.live_feed_throttle = {};
  }
  // Safely strip any orphaned/removed default skill IDs from player records
  const activeSkillIds = new Set(Object.keys(db.skill_registry));
  for (const p of Object.values(db.players)) {
    if (Array.isArray(p.equipped_skill_ids)) {
      p.equipped_skill_ids = p.equipped_skill_ids.filter((id) => activeSkillIds.has(id));
    }
    if (Array.isArray(p.owned_skill_ids)) {
      p.owned_skill_ids = p.owned_skill_ids.filter((id) => activeSkillIds.has(id));
    }
    if (p.rank_skill_choices && typeof p.rank_skill_choices === 'object') {
      for (const [rankKey, skId] of Object.entries(p.rank_skill_choices)) {
        if (!activeSkillIds.has(skId)) {
          delete p.rank_skill_choices[rankKey];
        }
      }
    }
    if (p.skill_levels && typeof p.skill_levels === 'object') {
      for (const skId of Object.keys(p.skill_levels)) {
        if (!activeSkillIds.has(skId)) {
          delete p.skill_levels[skId];
        }
      }
    }
  }
  // Ensure global_cards track existingCount (defaulting to mintedCount if unset) & soft-delete/version metadata
  for (const gc of Object.values(db.global_cards)) {
    if (typeof gc.existingCount !== 'number' || !Number.isFinite(gc.existingCount)) {
      gc.existingCount = typeof gc.mintedCount === 'number' && Number.isFinite(gc.mintedCount) ? Math.max(0, gc.mintedCount) : 0;
    }
    if (typeof gc.version !== 'number' || !Number.isFinite(gc.version)) {
      gc.version = 1;
    }
    if (gc.deleted === true) {
      gc.active = false;
    }
  }
  ensureStoreConfig(db);
  db.game_config = {
    ...DEFAULT_GAME_CONFIG,
    ...(db.game_config ?? {}),
  };
  return db;
}

export function pickRankMatchedBot(
  db: DatabaseState,
  rank: PlayerRank,
  preferredBotId?: string,
): BotProfileRecord | null {
  hydrateDbDefaults(db);
  if (preferredBotId) {
    const preferred = db.bots_registry[preferredBotId];
    if (preferred && preferred.active) return preferred;
  }
  const activeBots = Object.values(db.bots_registry).filter((b) => b.active);
  if (activeBots.length === 0) return null;
  const exact = activeBots.find((b) => b.rank === rank);
  if (exact) return exact;
  const targetIdx = getRankOrderIndex(rank);
  const sorted = [...activeBots].sort(
    (a, b) => Math.abs(getRankOrderIndex(a.rank) - targetIdx) - Math.abs(getRankOrderIndex(b.rank) - targetIdx),
  );
  return sorted[0] ?? null;
}

export type LiveFeedEventType =
  | 'rank_up'
  | 'rank_down'
  | 'achievement_unlocked'
  | 'rare_shadow_extraction'
  | 'card_max_burned'
  | 'upset_win'
  | 'streak_milestone'
  | 'new_card_released'
  | 'supply_milestone'
  | 'season_end_top50'
  | 'ascension_trial_passed'
  | 'god_promoted'
  | 'admin_broadcast';

type RealtimeLiveListener = (rec: RealtimeEventRecord) => void;
const realtimeLiveListeners = new Set<RealtimeLiveListener>();

export function subscribeRealtimeEvents(listener: RealtimeLiveListener): () => void {
  realtimeLiveListeners.add(listener);
  return () => {
    realtimeLiveListeners.delete(listener);
  };
}

export function appendRealtimeEvent(
  db: DatabaseState,
  channel: 'GLOBAL' | 'PERSONAL' | 'BATTLE',
  event: Record<string, unknown>,
  opts?: { targetPlayerId?: string; battleId?: string; nowMs?: number },
): RealtimeEventRecord {
  hydrateDbDefaults(db);
  const nowMs = opts?.nowMs ?? Date.now();
  const version = (db.realtime_version ?? 0) + 1;
  db.realtime_version = version;
  const eventId = `ev-${version}-${crypto.randomBytes(3).toString('hex')}`;
  const enrichedEvent: Record<string, unknown> = {
    ...event,
    eventId,
    eventVersion: version,
    serverNowMs: nowMs,
  };
  const rec: RealtimeEventRecord = {
    eventId,
    version,
    channel,
    ...(opts?.targetPlayerId ? { targetPlayerId: opts.targetPlayerId } : {}),
    ...(opts?.battleId ? { battleId: opts.battleId } : {}),
    event: enrichedEvent,
    createdAt: nowMs,
  };
  const list = db.realtime_events ?? [];
  list.push(rec);
  if (list.length > 500) {
    list.splice(0, list.length - 500);
  }
  db.realtime_events = list;
  for (const listener of realtimeLiveListeners) {
    try {
      listener(rec);
    } catch {
      // Never break transactional DB commits due to live listener errors
    }
  }
  return rec;
}

/**
 * Throttled/coalesced global live feed emitter (<= 1 event per second per feedType).
 */
export function emitGlobalLiveFeed(
  db: DatabaseState,
  feedType: LiveFeedEventType,
  message: string,
  meta?: Record<string, unknown>,
  nowMs = Date.now(),
): RealtimeEventRecord | null {
  hydrateDbDefaults(db);
  const throttle = db.live_feed_throttle ?? (db.live_feed_throttle = {});
  const lastAt = throttle[feedType] ?? 0;
  if (feedType !== 'admin_broadcast' && nowMs - lastAt < 1_000) {
    return null;
  }
  throttle[feedType] = nowMs;
  const evType = feedType === 'admin_broadcast' ? 'admin_broadcast' : 'live_feed';
  return appendRealtimeEvent(
    db,
    'GLOBAL',
    {
      type: evType,
      feedType,
      message,
      ...(meta ? { meta } : {}),
      timestamp: new Date(nowMs).toISOString(),
    },
    { nowMs },
  );
}

export function pushPlayerMailboxNotification(
  db: DatabaseState,
  playerId: string,
  notif: Omit<MailboxNotification, 'id' | 'player_id' | 'created_at' | 'read'> & {
    id?: string;
    created_at?: string;
    read?: boolean;
  },
): MailboxNotification {
  hydrateDbDefaults(db);
  const entry: MailboxNotification = {
    id: notif.id ?? `mail-${crypto.randomBytes(6).toString('hex')}`,
    player_id: playerId,
    category: notif.category,
    title: notif.title,
    message: notif.message,
    ...(notif.details ? { details: notif.details } : {}),
    ...(notif.cardPreview ? { cardPreview: notif.cardPreview } : {}),
    created_at: notif.created_at ?? new Date().toISOString(),
    read: notif.read ?? false,
  };
  const list = db.player_mailboxes[playerId] ?? [];
  list.unshift(entry);
  db.player_mailboxes[playerId] = list.slice(0, 50);
  const unreadCount = db.player_mailboxes[playerId]!.filter((m) => !m.read).length;
  appendRealtimeEvent(
    db,
    'PERSONAL',
    {
      type: 'mailbox_push',
      unreadCount,
      latestSummary: {
        id: entry.id,
        category: entry.category,
        title: entry.title,
        message: entry.message,
        created_at: entry.created_at,
      },
    },
    { targetPlayerId: playerId },
  );
  return entry;
}

export function buildAiOpponentPoolForRank(
  db: DatabaseState,
  rank: PlayerRank,
  botId?: string,
): (Omit<ArenaCard, 'maxHp' | 'currentHp'> & { hp?: number })[] {
  hydrateDbDefaults(db);
  const profile = getAiRankProfile(rank);
  const active = Object.values(db.global_cards).filter((c) => c.active && c.deleted !== true);
  const metaRates = db.ai_meta_snapshot?.card_win_rates ?? {};
  const sorted = [...active].sort((a, b) => {
    const aScore = (metaRates[a.id]?.deltaWeight ?? 0) + a.atk + a.def;
    const bScore = (metaRates[b.id]?.deltaWeight ?? 0) + b.atk + b.def;
    return profile.counterWeight >= 1.0 ? bScore - aScore : aScore - bScore;
  });

  const bot = botId ? db.bots_registry[botId] : undefined;
  const chosen: GlobalCardRecord[] = [];
  const usedIds = new Set<string>();
  if (bot && bot.deckCardIds.length > 0) {
    for (const cid of bot.deckCardIds) {
      const card = db.global_cards[cid];
      if (card && card.active && card.deleted !== true && !usedIds.has(card.id)) {
        chosen.push(card);
        usedIds.add(card.id);
      }
    }
  }
  for (const c of sorted) {
    if (chosen.length >= 6) break;
    if (!usedIds.has(c.id)) {
      chosen.push(c);
      usedIds.add(c.id);
    }
  }

  return chosen.slice(0, 6).map((c) => {
    const rawAtk = Math.max(1, Math.round(c.atk * profile.statScale));
    const atk = rank === 'E' ? Math.min(7, rawAtk) : rawAtk;
    const el = getCardElement(c);
    return {
      id: c.id,
      name: c.name,
      rarity: c.rarity,
      atk,
      def: Math.max(1, Math.round(c.def * profile.statScale)),
      hp: c.hp,
      special: c.special,
      penaltyTag: c.penaltyTag,
      mythicPenalty: c.mythicPenalty,
      upgradeLevel: c.upgradeLevel,
      sourceCardId: c.sourceCardId ?? c.id,
      artSourceName: c.artSourceName,
      effectId: c.effectId,
      ...(c.effectParams ? { effectParams: c.effectParams } : {}),
      starTier: c.starTier,
      ...(el ? { element: el } : {}),
      artMotifKey: c.artMotifKey,
      visualColor: c.visualColor,
      shadowExtractable: c.shadowExtractable,
    };
  });
}

export function createEmptyDb(preserveAuditLogs: AdminAuditLogRecord[] = [], preserveBackups: DbBackupRecord[] = []): DatabaseState {
  const globalCards = createDefaultGlobalCards();
  return {
    players: {},
    telegramIndex: {},
    cards_inventory: {},
    shadow_cards: {},
    battles: {},
    ledger: [],
    graveyard: [],
    leaderboard_season: {},
    anticheat_logs: [],
    packs_openings: [],
    global_cards: globalCards,
    effect_registry: createDefaultEffectRegistry(),
    pack_config: structuredClone(DEFAULT_PACK_CONFIG),
    scenarios: createDefaultScenarios(),
    scenario_participation: [],
    season_config: {
      season_id: 1,
      season_day: INITIAL_PLAYER_STATE.seasonDay,
      season_total_days: SEASON_LENGTH_DAYS,
      season_new_gods_ascended: INITIAL_PLAYER_STATE.seasonNewGodsAscended,
      updated_at: new Date().toISOString(),
    },
    archived_leaderboards: [],
    admin_audit_logs: preserveAuditLogs,
    supply_audit_logs: [],
    db_backups: preserveBackups,
    bot_sessions: {},
    store_config: {
      priceOverrides: {},
      playerPriceOverrides: {},
      playerFreeGrants: {},
      pendingInvoices: {},
    },
    game_config: { ...DEFAULT_GAME_CONFIG },
    matchmaking_queue: {},
    player_mailboxes: {},
    bots_registry: createDefaultBotsRegistry(globalCards),
    skill_registry: createDefaultSkillRegistry(),
    realtime_version: 0,
    realtime_events: [],
    live_feed_throttle: {},
  };
}

export function cardRoleToInventoryClass(card: Pick<ShadowCard, 'special' | 'classType'>): 'WARRIOR' | 'SENTINEL' | 'MAGE' | 'SHADOW' {
  if (card.classType) return card.classType;
  const role = getCardRole(card.special);
  if (role === 'STRIKE') return 'WARRIOR';
  if (role === 'GUARD') return 'SENTINEL';
  return 'MAGE';
}

export function shadowCardToInventoryRecord(playerId: string, card: ShadowCard): CardInventoryRecord {
  const hp = getCardDisplayHp(card);
  const el = getCardElement(card);
  return {
    player_id: playerId,
    card_id: card.id,
    name: card.name,
    rarity: card.rarity,
    class: cardRoleToInventoryClass(card),
    stats: {
      atk: card.atk,
      def: card.def,
      hp,
      baseAtk: card.baseAtk ?? card.atk,
      baseDef: card.baseDef ?? card.def,
      baseHp: card.baseHp ?? hp,
    },
    current_hp: getCardCurrentHp(card),
    max_hp: getCardMaxHp(card),
    location: card.location ?? (card.equipped ? 'HAND' : 'INVENTORY'),
    ...(card.battleId ? { battle_id: card.battleId } : {}),
    version: card.version ?? 1,
    acquired_at: card.acquiredAt ?? new Date().toISOString(),
    mastery: 0,
    level: card.upgradeLevel ?? 0,
    burned_from: [],
    equipped: card.equipped,
    special: card.special,
    mythic_penalty: card.mythicPenalty,
    penalty_tag: card.penaltyTag,
    art_source_name: card.artSourceName,
    effect_id: card.effectId,
    ...(card.effectParams ? { effect_params: card.effectParams } : {}),
    source_card_id: card.sourceCardId,
    star_tier: card.starTier,
    ...(el ? { element: el } : {}),
    art_motif_key: card.artMotifKey,
    visual_color: card.visualColor,
    max_upgrade_cap: card.maxUpgradeCap,
    burn_value: card.burnValue,
    shadow_extractable: card.shadowExtractable,
    serial_number: card.serialNumber,
    existing_count: card.existingCount,
    max_supply: card.maxSupply,
  };
}

export function inventoryRecordToShadowCard(rec: CardInventoryRecord): ShadowCard {
  const rawStats = rec.stats && typeof rec.stats === 'object' ? rec.stats : ({} as Partial<CardInventoryRecord['stats']>);
  const atk = typeof rawStats.atk === 'number' && Number.isFinite(rawStats.atk) ? rawStats.atk : 4;
  const def = typeof rawStats.def === 'number' && Number.isFinite(rawStats.def) ? rawStats.def : 2;
  const hp = typeof rawStats.hp === 'number' && Number.isFinite(rawStats.hp) ? rawStats.hp : 10;
  const maxHp =
    typeof rec.max_hp === 'number' && Number.isFinite(rec.max_hp) && rec.max_hp > 0
      ? Math.round(rec.max_hp)
      : Math.min(18, Math.max(5, Math.round(hp - 3)));
  const currentHp =
    typeof rec.current_hp === 'number' && Number.isFinite(rec.current_hp)
      ? Math.max(0, Math.min(maxHp, Math.round(rec.current_hp)))
      : maxHp;
  const rarity = rec.rarity ?? 'COMMON';
  const el = rec.element ? getCardElement({ element: rec.element }) : undefined;
  return {
    id: rec.card_id,
    name: rec.name || 'Unknown Card',
    rarity,
    cost: rarity === 'SHADOW' ? 4 : rarity === 'LEGENDARY' ? 4 : rarity === 'MYTHIC' ? 3 : 2,
    power: `ATK ${atk}`,
    atk,
    def,
    hp,
    currentHp,
    maxHp,
    baseAtk: typeof rawStats.baseAtk === 'number' && Number.isFinite(rawStats.baseAtk) ? rawStats.baseAtk : atk,
    baseDef: typeof rawStats.baseDef === 'number' && Number.isFinite(rawStats.baseDef) ? rawStats.baseDef : def,
    baseHp: typeof rawStats.baseHp === 'number' && Number.isFinite(rawStats.baseHp) ? rawStats.baseHp : hp,
    special: rec.special ?? 'Pierce',
    penaltyTag: rec.penalty_tag,
    mythicPenalty: rec.mythic_penalty,
    upgradeLevel: typeof rec.level === 'number' && Number.isFinite(rec.level) ? rec.level : 0,
    sourceCardId: rec.source_card_id,
    artSourceName: rec.art_source_name,
    classType: rec.class,
    starTier: rec.star_tier,
    ...(el ? { element: el } : {}),
    effectId: rec.effect_id,
    ...(rec.effect_params ? { effectParams: rec.effect_params } : {}),
    artMotifKey: rec.art_motif_key,
    visualColor: rec.visual_color,
    maxUpgradeCap: rec.max_upgrade_cap,
    burnValue: rec.burn_value,
    shadowExtractable: rec.shadow_extractable,
    serialNumber: rec.serial_number,
    existingCount: rec.existing_count,
    maxSupply: rec.max_supply,
    location: rec.location ?? (rec.equipped ? 'HAND' : 'INVENTORY'),
    ...(rec.battle_id ? { battleId: rec.battle_id } : {}),
    version: rec.version ?? 1,
    ...(rec.acquired_at ? { acquiredAt: rec.acquired_at } : {}),
    equipped: Boolean(rec.equipped),
  };
}

export class ServerStore {
  private db: DatabaseState = createEmptyDb();
  private loaded = false;
  private mutex: Promise<void> = Promise.resolve();
  private readonly filePath: string | null;

  constructor(filePath: string | null = path.resolve(process.cwd(), '.data', 'ascended-db.json')) {
    this.filePath = filePath;
  }

  getFilePath(): string | null {
    return this.filePath;
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    if (!this.filePath) {
      hydrateDbDefaults(this.db);
      return;
    }
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      const defaults = createEmptyDb();
      this.db = hydrateDbDefaults({
        ...defaults,
        ...parsed,
        global_cards:
          parsed.global_cards_initialized
            ? (parsed.global_cards ?? {})
            : parsed.global_cards && Object.keys(parsed.global_cards).length > 0
              ? parsed.global_cards
              : defaults.global_cards,
        global_cards_initialized: Boolean(
          parsed.global_cards_initialized || (parsed.global_cards && Object.keys(parsed.global_cards).length > 0),
        ),
        effect_registry: parsed.effect_registry && Object.keys(parsed.effect_registry).length > 0 ? parsed.effect_registry : defaults.effect_registry,
        pack_config: parsed.pack_config ?? defaults.pack_config,
        scenarios: parsed.scenarios && Object.keys(parsed.scenarios).length > 0 ? parsed.scenarios : defaults.scenarios,
        season_config: parsed.season_config ?? defaults.season_config,
        store_config: {
          priceOverrides: parsed.store_config?.priceOverrides ?? {},
          playerPriceOverrides: parsed.store_config?.playerPriceOverrides ?? {},
          playerFreeGrants: parsed.store_config?.playerFreeGrants ?? {},
          pendingInvoices: parsed.store_config?.pendingInvoices ?? {},
        },
        game_config: {
          ...DEFAULT_GAME_CONFIG,
          ...(parsed.game_config ?? {}),
        },
        matchmaking_queue: parsed.matchmaking_queue ?? {},
        player_mailboxes: parsed.player_mailboxes ?? {},
        bots_registry: parsed.bots_registry && Object.keys(parsed.bots_registry).length > 0 ? parsed.bots_registry : defaults.bots_registry,
      });
    } catch {
      hydrateDbDefaults(this.db);
      await this.flushToDisk();
    }
  }

  private async flushToDisk(): Promise<void> {
    if (!this.filePath) return;
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(this.db), 'utf8');
    await fs.rename(tmpPath, this.filePath);
  }

  /**
   * Serialized atomic transaction wrapper (prevents concurrent race conditions / double spend).
   */
  async runTransaction<T>(fn: (db: DatabaseState) => T | Promise<T>): Promise<T> {
    let release!: () => void;
    const prev = this.mutex;
    this.mutex = new Promise<void>((resolve) => {
      release = resolve;
    });
    await prev;
    try {
      await this.ensureLoaded();
      const snapshot = structuredClone(this.db);
      try {
        const result = await fn(this.db);
        await this.flushToDisk();
        return result;
      } catch (err) {
        // Roll back in-memory state if transaction threw
        this.db = snapshot;
        throw err;
      }
    } finally {
      release();
    }
  }

  async readOnly<T>(fn: (db: DatabaseState) => T | Promise<T>): Promise<T> {
    await this.mutex;
    await this.ensureLoaded();
    return fn(this.db);
  }
}

export function appendLedgerEntry(
  db: DatabaseState,
  params: {
    player_id: string;
    delta_type: 'CORES' | 'RP';
    delta_amount: number;
    balance_after: number;
    reason: string;
    battle_id?: string;
    nowIso?: string;
  },
): LedgerEntryRecord {
  const entry: LedgerEntryRecord = {
    id: `led-${crypto.randomBytes(8).toString('hex')}`,
    player_id: params.player_id,
    delta_type: params.delta_type,
    delta_amount: params.delta_amount,
    balance_after: params.balance_after,
    reason: params.reason,
    battle_id: params.battle_id,
    timestamp: params.nowIso ?? new Date().toISOString(),
  };
  db.ledger.push(entry);
  return entry;
}

export function appendAdminAuditLog(
  db: DatabaseState,
  params: {
    admin_id: string;
    action: string;
    target: string;
    payload: Record<string, unknown>;
    ip: string;
    result: 'SUCCESS' | 'REJECTED' | 'FAILED';
    details?: string;
  },
): AdminAuditLogRecord {
  const rec: AdminAuditLogRecord = {
    id: `aud-${crypto.randomBytes(8).toString('hex')}`,
    admin_id: params.admin_id,
    action: params.action,
    target: params.target,
    payload: params.payload,
    timestamp: new Date().toISOString(),
    ip: params.ip,
    result: params.result,
    ...(params.details ? { details: params.details.slice(0, 300) } : {}),
  };
  db.admin_audit_logs.push(rec);
  return rec;
}

export function appendSupplyAuditLog(
  db: DatabaseState,
  params: {
    template_id: string;
    instance_id: string;
    serial_number?: number;
    player_id?: string;
    battle_id?: string;
    action: SupplyAuditLogRecord['action'];
    delta: number;
    existing_before: number;
    existing_after: number;
    reason: string;
    nowIso?: string;
  },
): SupplyAuditLogRecord {
  if (!Array.isArray(db.supply_audit_logs)) {
    db.supply_audit_logs = [];
  }
  const rec: SupplyAuditLogRecord = {
    id: `sup-${crypto.randomBytes(8).toString('hex')}`,
    template_id: params.template_id,
    instance_id: params.instance_id,
    ...(typeof params.serial_number === 'number' ? {
      serial_number: params.serial_number,
      serial: `ASC-${params.serial_number}`,
    } : {}),
    ...(params.player_id ? { player_id: params.player_id } : {}),
    ...(params.battle_id ? { battle_id: params.battle_id } : {}),
    action: params.action,
    delta: params.delta,
    existing_before: params.existing_before,
    existing_after: params.existing_after,
    reason: String(params.reason ?? params.action ?? 'SUPPLY_CHANGE').slice(0, 160),
    timestamp: params.nowIso ?? new Date().toISOString(),
  };
  db.supply_audit_logs.push(rec);
  return rec;
}

export function getActiveScenarioForPlayer(
  db: DatabaseState,
  player: Pick<PlayerRecord, 'season_id' | 'scenario_day'>,
): ScenarioRecord | null {
  const candidates = Object.values(db.scenarios).filter((s) => s.active);
  if (candidates.length === 0) return null;
  const exact = candidates.find(
    (s) =>
      s.season_id === player.season_id &&
      player.scenario_day >= s.day_start &&
      player.scenario_day <= s.day_end,
  );
  return (
    exact ??
    candidates.find(
      (s) => player.scenario_day >= s.day_start && player.scenario_day <= s.day_end,
    ) ??
    candidates[0] ??
    null
  );
}

export function upsertPlayerLeaderboardEntry(db: DatabaseState, player: PlayerRecord): void {
  const key = `${player.season_id}:${player.player_id}`;
  const eligible = isPlayerAscensionEligible({
    rank: player.rank,
    rp: player.rp,
    seasonDay: player.season_day,
    seasonTotalDays: player.season_total_days,
    ascensionStatus: player.ascension_status,
    seasonNewGodsAscended: player.season_new_gods_ascended,
  });
  player.ascension_eligible = eligible;

  db.leaderboard_season[key] = {
    season_id: player.season_id,
    player_id: player.player_id,
    username: player.username,
    rp: player.rp,
    rank: player.rank,
    wins: player.wins,
    losses: player.losses,
    streak: player.streak,
    position: 0,
    ascension_eligible: eligible,
    updated_at: new Date().toISOString(),
  };
}

const STARTER_RARITY_ORDER: Record<string, number> = {
  COMMON: 0,
  RARE: 1,
  MYTHIC: 2,
  EPIC: 2,
  LEGENDARY: 3,
  SHADOW: 4,
};

export function selectStarterCardsFromRegistry(
  db: DatabaseState,
  count = 5,
): GlobalCardRecord[] {
  const available = Object.values(db.global_cards ?? {}).filter((gc) => {
    if (!gc || gc.active !== true || gc.deleted === true) return false;
    if (gc.maxSupply !== null && gc.maxSupply !== undefined) {
      const existing = Math.max(0, gc.existingCount ?? gc.mintedCount ?? 0);
      if (existing >= gc.maxSupply) return false;
    }
    return true;
  });

  if (available.length === 0) return [];

  const sortByStarterPriority = (a: GlobalCardRecord, b: GlobalCardRecord) => {
    const rA = STARTER_RARITY_ORDER[a.rarity] ?? 9;
    const rB = STARTER_RARITY_ORDER[b.rarity] ?? 9;
    if (rA !== rB) return rA - rB;
    if (a.starTier !== b.starTier) return a.starTier - b.starTier;
    return a.name.localeCompare(b.name);
  };

  const flaggedStarters = available
    .filter((gc) => gc.isStarter === true)
    .sort(sortByStarterPriority);

  const pool = flaggedStarters.length > 0
    ? flaggedStarters
    : [...available].sort(sortByStarterPriority);

  const picked: GlobalCardRecord[] = [];
  const pickedIds = new Set<string>();

  // Prefer one Warrior, one Sentinel, and one Mage first so a brand-new player always gets a balanced formation.
  for (const roleClass of ['WARRIOR', 'SENTINEL', 'MAGE'] as const) {
    if (picked.length >= count) break;
    const match = pool.find((c) => !pickedIds.has(c.id) && c.classType === roleClass);
    if (match) {
      picked.push(match);
      pickedIds.add(match.id);
    }
  }

  for (const card of pool) {
    if (picked.length >= count) break;
    if (!pickedIds.has(card.id)) {
      picked.push(card);
      pickedIds.add(card.id);
    }
  }

  return picked;
}

export function createInitialPlayerInDb(
  db: DatabaseState,
  params: {
    telegramId: string;
    username: string;
    avatarUrl?: string | null;
    ip: string;
    deviceFingerprint: string;
    accountAgeDaysEstimate: number;
  },
): PlayerRecord {
  const existingPlayerId = db.telegramIndex[params.telegramId];
  if (existingPlayerId && db.players[existingPlayerId]) {
    const existing = db.players[existingPlayerId]!;
    let changed = false;
    if (params.username && params.username !== existing.username && params.telegramId !== 'preview-user') {
      existing.username = params.username;
      changed = true;
    }
    if (typeof params.avatarUrl === 'string' && params.avatarUrl && params.avatarUrl !== existing.avatar_url) {
      existing.avatar_url = params.avatarUrl;
      changed = true;
    }
    if (changed) {
      existing.updated_at = new Date().toISOString();
    }
    return existing;
  }

  const nowIso = new Date().toISOString();
  const playerId = `plr-${crypto.createHash('sha256').update(params.telegramId).digest('hex').slice(0, 16)}`;

  const player: PlayerRecord = {
    player_id: playerId,
    telegram_id: params.telegramId,
    username: params.username || INITIAL_PLAYER_STATE.username,
    avatar_url: params.avatarUrl ?? null,
    rp: INITIAL_PLAYER_STATE.rp,
    rank: INITIAL_PLAYER_STATE.rank,
    peak_rank: INITIAL_PLAYER_STATE.peakRank,
    peak_rp: INITIAL_PLAYER_STATE.peakRp,
    wins: INITIAL_PLAYER_STATE.wins,
    losses: INITIAL_PLAYER_STATE.losses,
    streak: INITIAL_PLAYER_STATE.streak,
    cores: INITIAL_PLAYER_STATE.cores,
    season_id: db.season_config?.season_id ?? INITIAL_PLAYER_STATE.seasonNumber,
    season_day: db.season_config?.season_day ?? INITIAL_PLAYER_STATE.seasonDay,
    season_total_days: db.season_config?.season_total_days ?? SEASON_LENGTH_DAYS,
    season_new_gods_ascended: db.season_config?.season_new_gods_ascended ?? INITIAL_PLAYER_STATE.seasonNewGodsAscended,
    ascension_status: INITIAL_PLAYER_STATE.ascensionStatus,
    ascension_eligible: false,
    divine_rank: INITIAL_PLAYER_STATE.godTier,
    last_rank_transition: null,
    atk: INITIAL_PLAYER_STATE.atk,
    def: INITIAL_PLAYER_STATE.def,
    watchers: INITIAL_PLAYER_STATE.watchers,
    scenario_day: INITIAL_PLAYER_STATE.scenarioDay,
    scenario_total_days: INITIAL_PLAYER_STATE.scenarioTotalDays,
    scenario_title: INITIAL_PLAYER_STATE.scenarioTitle,
    hidden_rule_revealed: INITIAL_PLAYER_STATE.hiddenRuleRevealed,
    hidden_rule_text: INITIAL_PLAYER_STATE.hiddenRuleText,
    last_duel_result: null,
    scanlines_enabled: true,
    particles_enabled: true,
    banned: false,
    ban_reason: null,
    banned_at: null,
    banned_by: null,
    deck_slots: [null, null, null, null, null],
    unlocked_foils: [...INITIAL_PLAYER_STATE.unlockedFoils],
    equipped_foil: INITIAL_PLAYER_STATE.equippedFoil,
    equipped_skill_ids: [...INITIAL_PLAYER_STATE.equippedSkillIds],
    skill_levels: { ...INITIAL_PLAYER_STATE.skillLevels },
    owned_skill_ids: [...(INITIAL_PLAYER_STATE.ownedSkillIds ?? [])],
    skill_cooldowns: {},
    rank_skill_choices: {},
    pack_open_count: INITIAL_PLAYER_STATE.packOpenCount,
    living_card_art: false,
    living_card_art_expires_at: null,
    unlocked_living_art: false,
    store_unlocks: [],
    store_gifted_items: [],
    elite_aura_unlocked: false,
    emote_pack_unlocked: false,
    founder_bundle_unlocked: false,
    registration_ip: params.ip,
    device_fingerprint: params.deviceFingerprint,
    telegram_account_age_days: params.accountAgeDaysEstimate,
    flagged_review: false,
    flag_reason: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  db.telegramIndex[params.telegramId] = playerId;
  db.players[playerId] = player;

  // Populate normalized cards_inventory + shadow_cards STRICTLY from live active global_cards registry.
  // Never use hardcoded INITIAL_DECK IDs or recreate deleted cards.
  const invRecords: CardInventoryRecord[] = [];
  const shadowRecords: ShadowCardRecord[] = [];
  const starterSelection = selectStarterCardsFromRegistry(db, 5);
  const grantedIds: string[] = [];

  for (let i = 0; i < starterSelection.length; i += 1) {
    const gc = starterSelection[i]!;
    const currentExisting = Math.max(0, gc.existingCount ?? gc.mintedCount ?? 0);
    if (gc.maxSupply !== null && gc.maxSupply !== undefined && currentExisting >= gc.maxSupply) {
      continue;
    }

    const nextExisting = currentExisting + 1;
    const nextSerial = Math.max(1, (gc.mintedCount ?? currentExisting) + 1);
    gc.existingCount = nextExisting;
    gc.mintedCount = nextSerial;
    gc.version = (gc.version ?? 1) + 1;
    gc.updated_at = nowIso;

    const instanceId = `${gc.id}-st-${playerId.slice(-6)}-${i + 1}`;
    const baseHp = gc.hp ?? gc.baseHp ?? getCardDisplayHp(gc);
    const el = getCardElement(gc);
    const grantedCard: ShadowCard = {
      id: instanceId,
      name: gc.name,
      rarity: gc.rarity,
      cost: gc.cost,
      power: gc.power,
      atk: gc.atk,
      def: gc.def,
      hp: baseHp,
      currentHp: baseHp,
      maxHp: baseHp,
      baseAtk: gc.baseAtk ?? gc.atk,
      baseDef: gc.baseDef ?? gc.def,
      baseHp,
      special: gc.special,
      ...(gc.penaltyTag ? { penaltyTag: gc.penaltyTag } : {}),
      ...(gc.mythicPenalty ? { mythicPenalty: gc.mythicPenalty } : {}),
      upgradeLevel: 0,
      sourceCardId: gc.id,
      artSourceName: gc.artSourceName ?? gc.name,
      classType: gc.classType,
      starTier: gc.starTier,
      ...(el ? { element: el } : {}),
      ...(gc.effectId ? { effectId: gc.effectId } : {}),
      ...(gc.effectParams ? { effectParams: { ...gc.effectParams } } : {}),
      artMotifKey: gc.artMotifKey,
      visualColor: gc.visualColor,
      maxUpgradeCap: gc.maxUpgradeCap,
      burnValue: gc.burnValue,
      shadowExtractable: gc.shadowExtractable,
      serialNumber: nextSerial,
      existingCount: nextExisting,
      maxSupply: gc.maxSupply ?? null,
      location: 'HAND',
      version: 1,
      acquiredAt: nowIso,
      equipped: true,
    };

    appendSupplyAuditLog(db, {
      template_id: gc.id,
      instance_id: instanceId,
      serial_number: nextSerial,
      player_id: playerId,
      action: 'MINT',
      delta: 1,
      existing_before: currentExisting,
      existing_after: nextExisting,
      reason: 'STARTER_GRANT',
      nowIso,
    });

    if (grantedCard.rarity === 'SHADOW') {
      const originalId = gc.id;
      if (!shadowRecords.some((s) => s.original_card_id === originalId)) {
        shadowRecords.push({
          id: `shd-${playerId}-${originalId}`,
          player_id: playerId,
          original_card_id: originalId,
          monochrome_copy_data: { ...grantedCard, sourceCardId: originalId },
          frozen_stats: {
            atk: grantedCard.atk,
            def: grantedCard.def,
            hp: baseHp,
          },
          extracted_at: nowIso,
        });
        grantedIds.push(instanceId);
      }
    } else {
      invRecords.push(shadowCardToInventoryRecord(playerId, grantedCard));
      grantedIds.push(instanceId);
    }
  }

  player.deck_slots = Array.from({ length: 5 }, (_, idx) => grantedIds[idx] ?? null);
  db.cards_inventory[playerId] = invRecords;
  db.shadow_cards[playerId] = shadowRecords;

  // Seed initial append-only ledger entries matching initial balances so ledger drift check is exact from birth
  appendLedgerEntry(db, {
    player_id: playerId,
    delta_type: 'CORES',
    delta_amount: player.cores,
    balance_after: player.cores,
    reason: 'INITIAL_GRANT',
    nowIso,
  });
  appendLedgerEntry(db, {
    player_id: playerId,
    delta_type: 'RP',
    delta_amount: player.rp,
    balance_after: player.rp,
    reason: 'INITIAL_RANK_POINTS',
    nowIso,
  });

  upsertPlayerLeaderboardEntry(db, player);
  return player;
}

export function getPlayerCombinedDeck(db: DatabaseState, playerId: string): ShadowCard[] {
  const shadows = (db.shadow_cards[playerId] ?? []).map((s) => ({
    ...s.monochrome_copy_data,
  }));
  const normal = (db.cards_inventory[playerId] ?? []).map(inventoryRecordToShadowCard);
  const player = db.players[playerId];
  const equippedSet = new Set((player?.deck_slots ?? []).filter((id): id is string => id !== null));

  const combined = [...shadows, ...normal].map((c) => {
    const sourceId = c.sourceCardId ?? c.id;
    const gc = db.global_cards?.[sourceId];
    const effectiveEffectId = c.effectId ?? gc?.effectId;
    const effectiveParams = c.effectParams ?? gc?.effectParams;
    const info = resolveCardEffectInfo(
      { ...c, effectId: effectiveEffectId, effectParams: effectiveParams },
      db.effect_registry as unknown as Record<string, CardEffectRegistryEntry>,
    );
    const resolvedEl = c.element ?? gc?.element;
    return {
      ...c,
      ...(resolvedEl ? { element: resolvedEl } : {}),
      ...(gc?.deleted ? { deleted: true } : {}),
      effectId: effectiveEffectId,
      ...(effectiveParams ? { effectParams: effectiveParams } : {}),
      ...(info.hasEffect ? { effectName: info.effectName, effectSummary: info.effectSummary } : {}),
      maxSupply: gc ? (gc.maxSupply ?? null) : (c.maxSupply ?? null),
      existingCount: gc ? Math.max(0, gc.existingCount ?? gc.mintedCount ?? 0) : c.existingCount,
      equipped: equippedSet.has(c.id),
    };
  });
  return combined;
}

export function syncPlayerFromClientDeckMutation(
  db: DatabaseState,
  playerId: string,
  nextState: PlayerState,
): void {
  const player = db.players[playerId];
  if (!player) return;

  const existingShadows = new Map(
    (db.shadow_cards[playerId] ?? []).map((s) => [s.monochrome_copy_data.id, s]),
  );

  const nextShadows: ShadowCardRecord[] = [];
  const nextInventory: CardInventoryRecord[] = [];

  for (const card of nextState.deck) {
    if (card.rarity === 'SHADOW') {
      const existing = existingShadows.get(card.id);
      if (existing) {
        nextShadows.push({
          ...existing,
          monochrome_copy_data: {
            ...existing.monochrome_copy_data,
            equipped: card.equipped,
            currentHp: card.currentHp ?? existing.monochrome_copy_data.currentHp,
            maxHp: card.maxHp ?? existing.monochrome_copy_data.maxHp,
          },
        });
      } else {
        const origId = card.sourceCardId ?? card.id;
        // Enforce unique(player_id, original_card_id)
        if (!nextShadows.some((s) => s.original_card_id === origId)) {
          nextShadows.push({
            id: `shd-${playerId}-${origId}`,
            player_id: playerId,
            original_card_id: origId,
            monochrome_copy_data: { ...card, sourceCardId: origId },
            frozen_stats: {
              atk: card.atk,
              def: card.def,
              hp: getCardDisplayHp(card),
            },
            extracted_at: new Date().toISOString(),
          });
        }
      }
    } else {
      const existingInv = (db.cards_inventory[playerId] ?? []).find((r) => r.card_id === card.id);
      const rec = shadowCardToInventoryRecord(playerId, card);
      if (existingInv) {
        rec.burned_from = Array.isArray(existingInv.burned_from) ? [...existingInv.burned_from] : [];
        rec.mastery = typeof existingInv.mastery === 'number' ? existingInv.mastery : 0;
      }
      nextInventory.push(rec);
    }
  }

  if (!db.shadow_cards || typeof db.shadow_cards !== 'object') db.shadow_cards = {};
  if (!db.cards_inventory || typeof db.cards_inventory !== 'object') db.cards_inventory = {};
  db.shadow_cards[playerId] = nextShadows;
  db.cards_inventory[playerId] = nextInventory;
  const validIds = new Set((Array.isArray(nextState.deck) ? nextState.deck : []).map((c) => c.id));
  const rawSlots = Array.isArray(nextState.deckSlots) ? nextState.deckSlots : [];
  const seenSlotIds = new Set<string>();
  player.deck_slots = Array.from({ length: 5 }, (_, i) => {
    const id = rawSlots[i] ?? null;
    if (!id || !validIds.has(id) || seenSlotIds.has(id)) return null;
    seenSlotIds.add(id);
    return id;
  });
  player.updated_at = new Date().toISOString();
}

export function toClientPlayerState(db: DatabaseState, playerId: string): PlayerState {
  const p = db.players[playerId];
  if (!p) return INITIAL_PLAYER_STATE;

  const deck = getPlayerCombinedDeck(db, playerId);
  const deckIds = new Set(deck.map((c) => c.id));
  const rawDeckSlots = Array.isArray(p.deck_slots) ? p.deck_slots : [];
  const seenSlotIds = new Set<string>();
  const deckSlots = Array.from({ length: 5 }, (_, i) => {
    const id = rawDeckSlots[i] ?? null;
    if (!id || !deckIds.has(id) || seenSlotIds.has(id)) return null;
    seenSlotIds.add(id);
    return id;
  });

  const recentRivals: RecentRivalEntry[] = Object.values(db.battles ?? {})
    .filter((b) => b.status === 'FINISHED' && Array.isArray(b.player_ids) && b.player_ids.includes(playerId))
    .sort(
      (a, b) =>
        Date.parse(b.updated_at || b.created_at || '0') -
        Date.parse(a.updated_at || a.created_at || '0'),
    )
    .slice(0, 8)
    .map((b) => {
      const isHost = b.player_ids[0] === playerId;
      const duel = b.duel_state;
      const won = isHost ? duel?.winner === 'PLAYER' : duel?.winner === 'OPPONENT';
      const oppRankRaw = duel?.opponentRank;
      const validRank: PlayerRank =
        oppRankRaw === 'D' ||
        oppRankRaw === 'C' ||
        oppRankRaw === 'B' ||
        oppRankRaw === 'A' ||
        oppRankRaw === 'S' ||
        oppRankRaw === 'ASCENDED'
          ? oppRankRaw
          : 'E';
      return {
        id: b.battle_id,
        name: duel?.opponentName || '@Vex',
        rank: validRank,
        won: Boolean(won),
        isBot: Boolean(
          (duel?.opponentRankLabel ?? '').includes('BOT') || b.player_ids.length <= 1,
        ),
        playedAt: b.updated_at || b.created_at,
      };
    });

  return {
    username: p.username || '@Hunter',
    avatarUrl: p.avatar_url ?? null,
    rank: p.rank || 'E',
    ladderRank: getEstimatedLadderRank(p.rp ?? 0, p.rank || 'E'),
    rp: typeof p.rp === 'number' && Number.isFinite(p.rp) ? p.rp : 0,
    wins: typeof p.wins === 'number' && Number.isFinite(p.wins) ? p.wins : 0,
    losses: typeof p.losses === 'number' && Number.isFinite(p.losses) ? p.losses : 0,
    peakRank: p.peak_rank || p.rank || 'E',
    peakRp: typeof p.peak_rp === 'number' && Number.isFinite(p.peak_rp) ? p.peak_rp : (p.rp ?? 0),
    seasonNumber: p.season_id ?? 1,
    seasonDay: p.season_day ?? INITIAL_PLAYER_STATE.seasonDay,
    seasonTotalDays: p.season_total_days ?? SEASON_LENGTH_DAYS,
    seasonNewGodsAscended: p.season_new_gods_ascended ?? 0,
    ascensionStatus: p.ascension_status ?? 'MORTAL',
    godTier: p.divine_rank,
    lastRankTransition: p.last_rank_transition,
    atk: p.atk ?? INITIAL_PLAYER_STATE.atk,
    def: p.def ?? INITIAL_PLAYER_STATE.def,
    cores: typeof p.cores === 'number' && Number.isFinite(p.cores) ? p.cores : INITIAL_PLAYER_STATE.cores,
    streak: p.streak ?? 0,
    watchers: p.watchers ?? INITIAL_PLAYER_STATE.watchers,
    scenarioDay: p.scenario_day ?? 1,
    scenarioTotalDays: p.scenario_total_days ?? INITIAL_PLAYER_STATE.scenarioTotalDays,
    scenarioTitle: p.scenario_title ?? INITIAL_PLAYER_STATE.scenarioTitle,
    hiddenRuleRevealed: Boolean(p.hidden_rule_revealed),
    hiddenRuleText: p.hidden_rule_text ?? INITIAL_PLAYER_STATE.hiddenRuleText,
    lastDuelResult: p.last_duel_result ?? null,
    scanlinesEnabled: p.scanlines_enabled !== false,
    particlesEnabled: p.particles_enabled !== false,
    deck,
    deckSlots,
    unlockedFoils: Array.isArray(p.unlocked_foils) ? [...p.unlocked_foils] : ['none'],
    equippedFoil: p.equipped_foil ?? 'none',
    equippedSkillIds: Array.isArray(p.equipped_skill_ids)
      ? p.equipped_skill_ids.filter((id) => Boolean(db.skill_registry?.[id]))
      : [],
    skillLevels: p.skill_levels && typeof p.skill_levels === 'object' ? { ...p.skill_levels } : {},
    ownedSkillIds: Array.isArray(p.owned_skill_ids)
      ? p.owned_skill_ids.filter((id) => Boolean(db.skill_registry?.[id]))
      : [],
    skillCooldowns: p.skill_cooldowns && typeof p.skill_cooldowns === 'object' ? { ...p.skill_cooldowns } : {},
    rankSkillChoices: p.rank_skill_choices && typeof p.rank_skill_choices === 'object' ? { ...p.rank_skill_choices } : {},
    dynamicSkills: Object.values(db.skill_registry ?? {}).filter((s) => s.active !== false),
    dynamicEffects: Object.fromEntries(
      Object.entries(db.effect_registry ?? {})
        .filter(([, eff]) => eff && eff.enabled !== false)
        .map(([k, eff]) => [
          k,
          {
            effect_id: eff.effect_id,
            name: eff.name,
            description_template: eff.description_template,
            trigger_phase: eff.trigger_phase,
            target: eff.target,
            params: { ...(eff.params ?? {}) },
            mythic_penalty_params: eff.mythic_penalty_params ? { ...eff.mythic_penalty_params } : undefined,
            enabled: eff.enabled,
          } satisfies CardEffectRegistryEntry,
        ]),
    ),
    packOpenCount: p.pack_open_count ?? 0,
    livingCardArt: isLivingCardArtActive({
      livingCardArt: Boolean(p.living_card_art || p.unlocked_living_art),
      livingCardArtExpiresAt: p.living_card_art_expires_at ?? null,
    }),
    livingCardArtExpiresAt: p.living_card_art_expires_at ?? null,
    storeUnlocks: Array.isArray(p.store_unlocks) ? [...p.store_unlocks] : [],
    storeGiftedItems: Array.isArray(p.store_gifted_items) ? [...p.store_gifted_items] : [],
    eliteAuraUnlocked: Boolean(p.elite_aura_unlocked),
    emotePackUnlocked: Boolean(p.emote_pack_unlocked),
    founderBundleUnlocked: Boolean(p.founder_bundle_unlocked),
    recentRivals,
  };
}

export function ensureStoreConfig(db: DatabaseState): StoreConfigRecord {
  if (!db.store_config) {
    db.store_config = {
      priceOverrides: {},
      playerPriceOverrides: {},
      playerFreeGrants: {},
      pendingInvoices: {},
      disabledItemIds: [],
      customItems: [],
      itemOverrides: {},
    };
  }
  if (!Array.isArray(db.store_config.disabledItemIds)) {
    db.store_config.disabledItemIds = [];
  }
  if (!Array.isArray(db.store_config.customItems)) {
    db.store_config.customItems = [];
  }
  if (!db.store_config.itemOverrides || typeof db.store_config.itemOverrides !== 'object') {
    db.store_config.itemOverrides = {};
  }
  return db.store_config;
}

export function getEffectiveStoreCatalog(db: DatabaseState): Array<{
  id: string;
  title: string;
  subtitle: string;
  defaultStars: number;
  category: string;
  badge?: string;
  active: boolean;
  isBuiltin: boolean;
}> {
  const cfg = ensureStoreConfig(db);
  const disabled = new Set(cfg.disabledItemIds ?? []);
  const overrides = cfg.itemOverrides ?? {};

  const builtins = STORE_CATALOG.map((item) => {
    const ov = overrides[item.id];
    return {
      id: item.id,
      title: ov?.title ?? item.title,
      subtitle: ov?.subtitle ?? item.subtitle,
      defaultStars:
        cfg.priceOverrides[item.id] !== undefined
          ? cfg.priceOverrides[item.id]!
          : ov?.defaultStars !== undefined
            ? ov.defaultStars
            : item.defaultStars,
      category: 'FEATURE',
      badge: item.badge,
      active: !disabled.has(item.id),
      isBuiltin: true,
    };
  });

  const customs = (cfg.customItems ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    defaultStars:
      cfg.priceOverrides[item.id] !== undefined ? cfg.priceOverrides[item.id]! : item.defaultStars,
    category: item.category,
    badge: item.badge,
    active: item.active !== false && !disabled.has(item.id),
    isBuiltin: false,
  }));

  return [...builtins, ...customs];
}

export function buildPlayerStoreCatalog(
  db: DatabaseState,
  playerId: string,
): StoreItemDef[] {
  const player = db.players[playerId];
  const cfg = ensureStoreConfig(db);
  const tgId = player?.telegram_id ?? '';
  const clientState = toClientPlayerState(db, playerId);
  const freeGrants = new Set(cfg.playerFreeGrants[tgId] ?? []);
  const playerPrices = cfg.playerPriceOverrides[tgId] ?? {};
  const disabled = new Set(cfg.disabledItemIds ?? []);
  const overrides = cfg.itemOverrides ?? {};

  const builtinItems = STORE_CATALOG.filter((item) => !disabled.has(item.id)).map((item) => {
    const ov = overrides[item.id];
    const owned = isStoreItemOwned(clientState, item.id);
    const playerOverride = playerPrices[item.id];
    const globalOverride = cfg.priceOverrides[item.id];
    const isFreeGranted = freeGrants.has(item.id) || (player?.store_gifted_items ?? []).includes(item.id);
    const baseDefault = ov?.defaultStars !== undefined ? ov.defaultStars : item.defaultStars;
    const rawStars =
      isFreeGranted
        ? 0
        : playerOverride !== undefined
          ? playerOverride
          : globalOverride !== undefined
            ? globalOverride
            : baseDefault;
    const effectiveStars = Math.max(0, Math.round(rawStars));
    const isGiftedFree = !owned && effectiveStars === 0;
    const isPriceless = !owned && effectiveStars === 0 && !isFreeGranted;
    const isLivingSub = item.id === 'living-card-art';
    const livingActive = isLivingSub
      ? isLivingCardArtActive({
          livingCardArt: Boolean(player?.living_card_art || player?.unlocked_living_art),
          livingCardArtExpiresAt: player?.living_card_art_expires_at ?? null,
        })
      : owned;
    return {
      ...item,
      title: ov?.title ?? item.title,
      subtitle: ov?.subtitle ?? item.subtitle,
      defaultStars: baseDefault,
      effectiveStars,
      isGiftedFree,
      isPriceless,
      gifted: isFreeGranted && livingActive ? true : isFreeGranted,
      owned: isLivingSub ? livingActive : owned,
      ...(isLivingSub
        ? {
            expiresAt: player?.living_card_art_expires_at ?? null,
            subscriptionActive: livingActive,
          }
        : {}),
    };
  });

  const customItems: StoreItemDef[] = (cfg.customItems ?? [])
    .filter((item) => item.active !== false && !disabled.has(item.id))
    .map((item) => {
      const owned = (player?.store_unlocks ?? []).includes(item.id);
      const playerOverride = playerPrices[item.id];
      const globalOverride = cfg.priceOverrides[item.id];
      const isFreeGranted = freeGrants.has(item.id) || (player?.store_gifted_items ?? []).includes(item.id);
      const rawStars =
        isFreeGranted
          ? 0
          : playerOverride !== undefined
            ? playerOverride
            : globalOverride !== undefined
              ? globalOverride
              : item.defaultStars;
      const effectiveStars = Math.max(0, Math.round(rawStars));
      const isGiftedFree = !owned && effectiveStars === 0;
      const isPriceless = !owned && effectiveStars === 0 && !isFreeGranted;
      const mappedCategory: StoreItemDef['category'] =
        item.category === 'BUNDLE' ? 'BUNDLE' : item.category === 'FEATURE' ? 'ART' : 'AURA';
      return {
        id: item.id as StoreItemId,
        title: item.title,
        subtitle: item.subtitle,
        badge: item.badge ?? item.category,
        category: mappedCategory,
        defaultStars: item.defaultStars,
        effectiveStars,
        isGiftedFree,
        isPriceless,
        gifted: isFreeGranted && owned ? true : isFreeGranted,
        owned,
        cosmeticOnly: true,
      };
    });

  return [...builtinItems, ...customItems];
}

export function applyStoreUnlockToPlayerRecord(
  db: DatabaseState,
  playerId: string,
  itemId: StoreItemId,
  opts?: { gifted?: boolean },
): PlayerState | null {
  const p = db.players[playerId];
  if (!p) return null;
  const current = toClientPlayerState(db, playerId);
  const next = applyStoreUnlockToState(current, itemId);
  p.living_card_art = Boolean(next.livingCardArt);
  p.living_card_art_expires_at = next.livingCardArtExpiresAt ?? null;
  p.unlocked_living_art = Boolean(next.livingCardArt);
  p.elite_aura_unlocked = Boolean(next.eliteAuraUnlocked);
  p.emote_pack_unlocked = Boolean(next.emotePackUnlocked);
  p.founder_bundle_unlocked = Boolean(next.founderBundleUnlocked);
  p.store_unlocks = [...(next.storeUnlocks ?? [])];
  if (opts?.gifted) {
    const giftedSet = new Set(p.store_gifted_items ?? []);
    giftedSet.add(itemId);
    p.store_gifted_items = Array.from(giftedSet);
  }
  p.unlocked_foils = Array.isArray(next.unlockedFoils) ? [...next.unlockedFoils] : ['none'];
  p.equipped_foil = next.equippedFoil ?? 'none';
  p.updated_at = new Date().toISOString();
  return toClientPlayerState(db, playerId);
}

export function buildServerSRankLeaderboard(
  db: DatabaseState,
  playerId: string,
): { entries: LeaderboardEntry[]; position: number | null; seasonId: number; ascensionEligible: boolean } {
  const player = db.players[playerId];
  const clientPlayer = toClientPlayerState(db, playerId);
  const baseEntries = getS_RankLeaderboard(clientPlayer);

  // Merge other real S-Rank / Ascended players from leaderboard_season
  const realSRankEntries: LeaderboardEntry[] = Object.values(db.leaderboard_season)
    .filter(
      (entry) =>
        entry.season_id === (player?.season_id ?? 1) &&
        entry.player_id !== playerId &&
        (entry.rp >= 5000 || entry.rank === 'S' || entry.rank === 'ASCENDED'),
    )
    .map((entry) => ({
      username: entry.username,
      rank: entry.rank,
      rp: entry.rp,
      wins: entry.wins,
      losses: entry.losses,
      streak: entry.streak,
      isPlayer: false,
    }));

  const merged = [...baseEntries, ...realSRankEntries].sort((a, b) => b.rp - a.rp);
  const idx = merged.findIndex((e) => e.isPlayer);
  return {
    entries: merged,
    position: idx >= 0 ? idx + 1 : null,
    seasonId: player?.season_id ?? 1,
    ascensionEligible: player?.ascension_eligible ?? false,
  };
}

export function persistBattleCardStates(
  db: DatabaseState,
  playerId: string,
  duel: ColiseumDuelState,
  battleId: string,
): { destroyedIds: string[]; updatedSurvivors: number } {
  hydrateDbDefaults(db);
  const player = db.players[playerId];
  if (!player) return { destroyedIds: [], updatedSurvivors: 0 };

  const graveyardIds = new Set(duel.playerGraveyard.map((g) => g.card.id));
  const overdrawnSet = new Set(duel.overdrawnBurnedIds ?? []);
  const destroyedSet = new Set<string>([...graveyardIds, ...overdrawnSet]);
  const survivorMap = new Map<string, { currentHp: number; maxHp: number }>();

  const registerCard = (card: ArenaCard | null | undefined) => {
    if (!card) return;
    if (card.defeated || card.currentHp <= 0 || overdrawnSet.has(card.id)) {
      destroyedSet.add(card.id);
      return;
    }
    survivorMap.set(card.id, {
      currentHp: Math.max(1, Math.min(card.maxHp, Math.round(card.currentHp))),
      maxHp: Math.max(1, Math.round(card.maxHp)),
    });
  };

  for (const c of duel.playerHand) registerCard(c);
  for (const c of duel.playerReserve) registerCard(c);
  registerCard(duel.playerSlots.WARRIOR);
  registerCard(duel.playerSlots.SENTINEL);
  registerCard(duel.playerSlots.MAGE);

  // Persist Graveyard entries (Fix 7 & Fix 11: carry serial & kill metadata; instance cannot return to hand)
  const nowIso = new Date().toISOString();
  for (const entry of duel.playerGraveyard) {
    const alreadyLogged = db.graveyard.some(
      (g) => g.battle_id === battleId && g.player_id === playerId && g.card_id === entry.card.id,
    );
    if (!alreadyLogged) {
      db.graveyard.push({
        id: `grv-${crypto.randomBytes(6).toString('hex')}`,
        player_id: playerId,
        card_id: entry.card.id,
        template_id: entry.card.sourceCardId ?? entry.card.id,
        ...(typeof entry.card.serialNumber === 'number' ? {
          serial_number: entry.card.serialNumber,
          serial: `ASC-${entry.card.serialNumber}`,
        } : {}),
        card_name: entry.card.name,
        rarity: entry.card.rarity,
        role: entry.role,
        location: 'GRAVEYARD',
        cause_of_death: entry.causeOfDeath,
        ...(entry.causeCode ? { cause_code: entry.causeCode } : {}),
        ...(entry.killedBy ? { killed_by: entry.killedBy as unknown as Record<string, unknown> } : {}),
        ...(typeof entry.round === 'number' ? { round: entry.round } : {}),
        ...(typeof entry.turn === 'number' ? { turn: entry.turn } : {}),
        destroyed_at: nowIso,
        battle_id: battleId,
      });
    }
  }

  let updatedSurvivors = 0;

  // Normal inventory cards: update HP on survivors, permanently remove destroyed/burned cards from active inventory
  const existingInv = db.cards_inventory[playerId] ?? [];
  db.cards_inventory[playerId] = existingInv
    .filter((rec) => !destroyedSet.has(rec.card_id))
    .map((rec) => {
      const surv = survivorMap.get(rec.card_id);
      if (!surv) return rec;
      updatedSurvivors += 1;
      return {
        ...rec,
        current_hp: surv.currentHp,
        max_hp: surv.maxHp,
        version: (rec.version ?? 1) + 1,
      };
    });

  // Shadow cards: update HP on survivors, permanently remove destroyed/burned shadows from active inventory
  const existingShadows = db.shadow_cards[playerId] ?? [];
  db.shadow_cards[playerId] = existingShadows
    .filter((shd) => !destroyedSet.has(shd.monochrome_copy_data.id))
    .map((shd) => {
      const surv = survivorMap.get(shd.monochrome_copy_data.id);
      if (!surv) return shd;
      updatedSurvivors += 1;
      return {
        ...shd,
        monochrome_copy_data: {
          ...shd.monochrome_copy_data,
          currentHp: surv.currentHp,
          maxHp: surv.maxHp,
          version: (shd.monochrome_copy_data.version ?? 1) + 1,
        },
      };
    });

  // Decrement global card supply existingCount atomically & log to append-only supply_audit_logs
  if (destroyedSet.size > 0 && db.global_cards) {
    const decrementedIds = new Set<string>();
    const decrementGlobal = (sourceId: string | undefined, instanceId: string, serialNum?: number) => {
      if (!sourceId || !db.global_cards[sourceId]) return;
      const isOverdrawnBurn = overdrawnSet.has(instanceId) && !graveyardIds.has(instanceId);
      const gc = db.global_cards[sourceId]!;
      const cur = typeof gc.existingCount === 'number' ? gc.existingCount : (gc.mintedCount ?? 0);
      const next = Math.max(0, cur - 1);
      gc.existingCount = next;
      gc.version = (gc.version ?? 1) + 1;
      gc.updated_at = nowIso;
      appendSupplyAuditLog(db, {
        template_id: sourceId,
        instance_id: instanceId,
        serial_number: serialNum,
        player_id: playerId,
        battle_id: battleId,
        action: isOverdrawnBurn ? 'BURN' : 'DESTROY_COMBAT',
        delta: next - cur,
        existing_before: cur,
        existing_after: next,
        reason: isOverdrawnBurn ? `OVERDRAW_BURN:${battleId}` : `BATTLE_DESTROYED:${battleId}`,
        nowIso,
      });
    };
    for (const rec of existingInv) {
      if (destroyedSet.has(rec.card_id) && !decrementedIds.has(rec.card_id)) {
        decrementedIds.add(rec.card_id);
        decrementGlobal(rec.source_card_id ?? rec.card_id, rec.card_id, rec.serial_number);
      }
    }
    for (const shd of existingShadows) {
      const cid = shd.monochrome_copy_data.id;
      if (destroyedSet.has(cid) && !decrementedIds.has(cid)) {
        decrementedIds.add(cid);
        decrementGlobal(
          shd.original_card_id ?? shd.monochrome_copy_data.sourceCardId ?? cid,
          cid,
          shd.monochrome_copy_data.serialNumber,
        );
      }
    }
  }

  // Clear any destroyed/overdrawn-burned card IDs from player deck_slots (slot becomes empty)
  if (destroyedSet.size > 0 && Array.isArray(player.deck_slots)) {
    player.deck_slots = player.deck_slots.map((slotId) =>
      slotId && destroyedSet.has(slotId) ? null : slotId,
    );
  }
  player.updated_at = nowIso;

  return { destroyedIds: Array.from(destroyedSet), updatedSurvivors };
}

export function repairPlayerCardOnServer(
  db: DatabaseState,
  playerId: string,
  cardId: string,
): { ok: true; cost: number; restoredHp: number; player: PlayerState } | { ok: false; status: number; error: string } {
  const player = db.players[playerId];
  if (!player) return { ok: false, status: 404, error: 'Player not found.' };

  const inv = db.cards_inventory[playerId] ?? [];
  const invIdx = inv.findIndex((r) => r.card_id === cardId);
  if (invIdx >= 0) {
    const rec = inv[invIdx]!;
    const card = inventoryRecordToShadowCard(rec);
    const maxHp = getCardMaxHp(card);
    const currentHp = getCardCurrentHp(card);
    if (currentHp >= maxHp) {
      return { ok: false, status: 400, error: `${card.name} is already at full HP.` };
    }
    const cost = getCardRepairCost(card);
    if (player.cores < cost) {
      return { ok: false, status: 400, error: `Need ${cost} Cores to repair ${card.name}.` };
    }
    player.cores -= cost;
    player.updated_at = new Date().toISOString();
    inv[invIdx] = { ...rec, current_hp: maxHp, max_hp: maxHp };
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: 'CORES',
      delta_amount: -cost,
      balance_after: player.cores,
      reason: `CARD_REPAIR:${cardId}`,
    });
    return { ok: true, cost, restoredHp: maxHp - currentHp, player: toClientPlayerState(db, playerId) };
  }

  const shadows = db.shadow_cards[playerId] ?? [];
  const shdIdx = shadows.findIndex((s) => s.monochrome_copy_data.id === cardId);
  if (shdIdx >= 0) {
    const shd = shadows[shdIdx]!;
    const card = shd.monochrome_copy_data;
    const maxHp = getCardMaxHp(card);
    const currentHp = getCardCurrentHp(card);
    if (currentHp >= maxHp) {
      return { ok: false, status: 400, error: `${card.name} is already at full HP.` };
    }
    const cost = getCardRepairCost(card);
    if (player.cores < cost) {
      return { ok: false, status: 400, error: `Need ${cost} Cores to repair ${card.name}.` };
    }
    player.cores -= cost;
    player.updated_at = new Date().toISOString();
    shadows[shdIdx] = {
      ...shd,
      monochrome_copy_data: { ...card, currentHp: maxHp, maxHp },
    };
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: 'CORES',
      delta_amount: -cost,
      balance_after: player.cores,
      reason: `CARD_REPAIR:${cardId}`,
    });
    return { ok: true, cost, restoredHp: maxHp - currentHp, player: toClientPlayerState(db, playerId) };
  }

  return { ok: false, status: 404, error: 'Card not found in collection.' };
}

export function verifyBattleCardOwnership(
  db: DatabaseState,
  playerId: string,
  _duel: ColiseumDuelState,
  cardId: string,
  opts?: { allowUnequipped?: boolean },
): { ok: true } | { ok: false; cardId: string; reason: 'NOT_OWNED' | 'NOT_EQUIPPED'; error: string } {
  const player = db.players[playerId];
  if (!player) {
    return { ok: false, cardId, reason: 'NOT_OWNED', error: 'Player account not found.' };
  }

  const ownedNormal = (db.cards_inventory[playerId] ?? []).some((rec) => rec.card_id === cardId);
  const ownedShadow = (db.shadow_cards[playerId] ?? []).some(
    (shd) => shd.monochrome_copy_data.id === cardId,
  );
  if (!ownedNormal && !ownedShadow) {
    return {
      ok: false,
      cardId,
      reason: 'NOT_OWNED',
      error: `Card '${cardId}' is not owned by this player.`,
    };
  }

  if (!opts?.allowUnequipped) {
    const equippedSet = new Set(
      (player.deck_slots ?? []).filter((id): id is string => typeof id === 'string' && id.length > 0),
    );
    if (!equippedSet.has(cardId)) {
      return {
        ok: false,
        cardId,
        reason: 'NOT_EQUIPPED',
        error: `Card '${cardId}' is not equipped in your active deck.`,
      };
    }
  }

  return { ok: true };
}

export function verifySubmittedSlotOwnership(
  db: DatabaseState,
  playerId: string,
  duel: ColiseumDuelState,
  slots?: Partial<Record<RoleSlot, string | null>> | null,
  opts?: { allowUnequipped?: boolean },
): { ok: true } | { ok: false; cardId: string; reason: 'NOT_OWNED' | 'NOT_EQUIPPED'; error: string } {
  if (!slots || typeof slots !== 'object') {
    return { ok: true };
  }
  for (const role of ['WARRIOR', 'SENTINEL', 'MAGE'] as const) {
    const cid = slots[role];
    if (!cid || typeof cid !== 'string') continue;
    const check = verifyBattleCardOwnership(db, playerId, duel, cid, opts);
    if (!check.ok) {
      return check;
    }
  }
  return { ok: true };
}

