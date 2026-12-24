import crypto from 'node:crypto';
import {
  ROLE_SLOTS,
  activateSkillInDuel,
  advanceAfterClash,
  applyFlexCardSwap,
  applyFlexCardTribute,
  createInitialColiseumState,
  declarePlayerPairing,
  getPlayerSkillMonarchLevel,
  hasSovereignsEchoEquipped,
  isCardAssignedToSlot,
  isSupportCard,
  normalizePalaceSlot,
  resolveFormationClash,
  selectMageTargetSlot,
  swapBoardSlots,
  tryAssignCardToRole,
  validatePalaceSlotPlacement,
  type ArenaCard,
  type ColiseumDuelState,
  type DuelSkillActivationRecord,
  type FormationSlots,
  type PairingDeclaration,
  type RoleSlot,
} from '../src/arenaEngine.ts';
import {
  applyRequestedFormationSlots,
  autoAssignTimeoutFormation,
  computeOutcomeHash,
  createBattleStateFromPlayer,
  sanitizeDuelForClient,
  simulateDeterministicTurn,
} from '../src/gameCore.ts';
import {
  DEFAULT_GAME_CONFIG,
  applyColiseumOutcome,
  calculateRpChange,
  computeClashAdvantage,
  getRankOrderIndex,
  isLivingCardArtActive,
  type ArenaMode,
  type GlobalGameConfig,
  type MatchmakingOpponentInfo,
  type PlayerRank,
  type PlayerState,
  type ShadowCard,
  type SkillBoostStat,
} from '../src/gameState.ts';
import { createAntiCheatLog } from './anticheat.ts';
import {
  AUTO_BOT_FALLBACK_MS,
  buildAutoBotFallbackNotice,
  getRankTierDistance,
  pruneStaleQueue,
  toSuggestedBotInfo,
} from './matchmaking.ts';
import { computeScenarioRuleModifier } from './registry.ts';
import {
  appendLedgerEntry,
  appendRealtimeEvent,
  buildAiOpponentPoolForRank,
  emitGlobalLiveFeed,
  getActiveScenarioForPlayer,
  getPlayerCombinedDeck,
  hydrateDbDefaults,
  persistBattleCardStates,
  pickRankMatchedBot,
  toClientPlayerState,
  upsertPlayerLeaderboardEntry,
  verifyBattleCardOwnership,
  type BattleRecord,
  type DatabaseState,
  type MatchmakingQueueEntry,
} from './store.ts';

export const WS_CONSTANTS = {
  AUTO_BOT_FALLBACK_MS,
  CLASH_REVEAL_MS: 30_000,
  CLASH_REVEAL_SYNC_DELAY_MS: 600,
  BATTLE_START_SYNC_DELAY_MS: 350,
  ACTIVATION_MS: 20_000,
  BATTLE_DECLARE_MS: 10_000,
  TURN_PLANNING_MS: 20_000,
  FIRST_TURN_MS: 20_000,
  SECOND_TURN_MS: 10_000,
  CLASH_ANIM_MS: 2_100,
  RECONNECT_BACKOFF_MS: [5_000, 8_000, 12_000, 15_000, 20_000] as readonly number[],
  CLIENT_RECONNECT_BACKOFF_MS: [300, 600, 1_200, 2_400, 4_800] as readonly number[],
  PING_INTERVAL_MS: 1_000,
  PONG_TIMEOUT_MS: 3_000,
  LITE_PING_INTERVAL_MS: 1_500,
  LITE_PONG_TIMEOUT_MS: 4_500,
  INSTABILITY_PING_INTERVAL_MS: 500,
  FALLBACK_POLL_INTERVAL_MS: 1_000,
  FALLBACK_POLL_THRESHOLD: 2,
  MAX_RECONNECT_RETRIES: 5,
  DISCONNECT_GRACE_MS: 60_000, // sum of 5 server retries (5+8+12+15+20s)
  QUEUE_TTL_MS: 30_000,
  MAX_RANK_BRACKET_DIST: 1,
} as const;

export type BattleEndReason =
  | 'HP_ZERO'
  | 'EXHAUSTION'
  | 'DRAW'
  | 'FORFEIT'
  | 'OPPONENT_DISCONNECTED'
  | 'STALEMATE'
  | 'ROUND_CAP';

export type PvpTurnStage =
  | 'CLASH_REVEAL'
  | 'ACTIVATION'
  | 'BATTLE_DECLARATION'
  | 'FIRST_PLAYER_TURN'
  | 'SECOND_PLAYER_TURN'
  | 'CLASH_ANIM'
  | 'FINISHED';

export type OpponentMoveAction = 'place' | 'move' | 'remove' | 'skill_select';

export interface SlotBackEntry {
  occupied: boolean;
  cardBackId: string | null;
  lockedSurvivor?: boolean;
}

export type SlotBackState = Record<RoleSlot, SlotBackEntry>;

export interface PendingSkillEntry {
  skillId: string;
  target?: string;
  playerSlotRole?: RoleSlot;
  enemySlotRole?: RoleSlot;
  friendlyCardIds?: string[];
  enemyCardId?: string;
  nerfStat?: SkillBoostStat;
  activatedAt: number;
}

export interface WsClientMessage {
  type?: string;
  action?: string;
  token?: string;
  initData?: string;
  mode?: ArenaMode;
  fromScenario?: boolean;
  battleId?: string;
  turn?: number;
  slots?: Partial<Record<RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT', string | null>>;
  slot?: RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT' | string;
  cardId?: string | null;
  fromSlot?: RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT' | string;
  toSlot?: RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT' | string;
  pairing?: PairingDeclaration | string;
  frontTargets?: Partial<Record<'WARRIOR' | 'SENTINEL' | 'FRONT_LEFT' | 'FRONT_RIGHT', 'WARRIOR' | 'SENTINEL' | 'FRONT_LEFT' | 'FRONT_RIGHT'>>;
  mageTarget?: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL';
  lock?: boolean;
  reserveCardId?: string;
  handCardId?: string | null;
  skillId?: string;
  target?: string;
  friendlyCardIds?: string[];
  playerSlotRole?: RoleSlot;
  enemySlotRole?: RoleSlot;
  enemyCardId?: string;
  nerfStat?: SkillBoostStat;
  timeoutAutoAssign?: boolean;
  enterArena?: boolean;
  readyForPhase?: boolean;
  ready?: boolean;
  ids?: string[];
  lastEventVersion?: number;
  lastEventId?: string;
  botId?: string;
  t0?: number;
}

export interface WsOutgoingEvent {
  type:
    | 'authenticated'
    | 'auth_ok'
    | 'resync_snapshot'
    | 'queue_joined'
    | 'queue_status'
    | 'queue_cancelled'
    | 'match_found'
    | 'bot_fallback'
    | 'clash_reveal_start'
    | 'battle_start'
    | 'phase_start'
    | 'stage_change'
    | 'opponent_move'
    | 'activation_locked'
    | 'pairing_locked'
    | 'first_player_locked'
    | 'penalty_applied'
    | 'turn_timeout_autoassigned'
    | 'state_update'
    | 'clash_resolved'
    | 'supply_updated'
    | 'player_updated'
    | 'mailbox_push'
    | 'live_feed'
    | 'admin_broadcast'
    | 'battle_end'
    | 'opponent_disconnected'
    | 'opponent_reconnected'
    | 'pong'
    | 'error';
  [key: string]: unknown;
}

export interface WsOutboundEnvelope {
  targetPlayerId: string;
  event: WsOutgoingEvent;
}

export type WsTimerStage =
  | 'CLASH_REVEAL'
  | 'ACTIVATION'
  | 'BATTLE_DECLARATION'
  | 'FIRST_PLAYER_TURN'
  | 'SECOND_PLAYER_TURN';

export interface WsTurnTimerSchedule {
  battleId: string;
  stage: WsTimerStage;
  deadlineMs: number;
  phaseNumber: number;
}

export interface WsReconnectRetrySchedule {
  battleId: string;
  disconnectedPlayerId: string;
  attempt: number;
  delayMs: number;
}

export interface WsActionResult {
  ok: boolean;
  outbound: WsOutboundEnvelope[];
  battleId?: string;
  scheduleBotFallback?: {
    playerId: string;
    delayMs: number;
    fromScenario: boolean;
  };
  cancelBotFallbackPlayerIds?: string[];
  scheduleTurnTimer?: WsTurnTimerSchedule | null;
  clearTurnTimerBattleId?: string;
  scheduleReconnectRetry?: WsReconnectRetrySchedule | null;
  cancelReconnectRetryBattleId?: string;
  error?: { code: string; message: string };
}

export interface PvpBattleMeta {
  is_pvp: true;
  player_a_id: string;
  player_b_id: string;
  balanceConfigSnapshot: GlobalGameConfig;
  duels_by_player: Record<string, ColiseumDuelState>;
  slots_by_player: Record<string, Partial<Record<RoleSlot, string | null>>>;
  locked_by_player: Record<string, boolean>;
  activationLockedByPlayer: Record<string, boolean>;
  pairingLockedByPlayer: Record<string, boolean>;
  pairingByPlayer: Record<string, PairingDeclaration>;
  frontTargetsByPlayer: Record<string, Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>>>;
  mageTargetByPlayer: Record<string, 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL'>;
  roundPenaltyHpByPlayer: Record<string, number>;
  ready_by_player: Record<string, boolean>;
  entered_arena_by_player: Record<string, boolean>;
  countdown_ends_at: number;
  clash_reveal_start_at?: number;
  clash_reveal_ends_at: number;
  battle_start_at?: number | null;
  phaseNumber: number;
  turnStage: PvpTurnStage;
  firstPlayerId: string;
  secondPlayerId: string;
  firstLockedAt: number | null;
  activationDeadline: number | null;
  battleDeclareDeadline: number | null;
  firstDeadline: number | null;
  secondDeadline: number | null;
  clashStartAt: number | null;
  firstFormation: Partial<Record<RoleSlot, string | null>> | null;
  secondFormation: Partial<Record<RoleSlot, string | null>> | null;
  pendingSkills: Record<string, PendingSkillEntry[]>;
  activatedSkillsThisPhase: Record<string, DuelSkillActivationRecord[]>;
  slotStateByPlayer: Record<string, SlotBackState>;
  moveSeqByPlayer: Record<string, number>;
  autoAssignedByPlayer: Record<string, boolean>;
  endReason: BattleEndReason | null;
  disconnected_at: Record<string, number | null>;
  disconnect_grace_ends_at: Record<string, number | null>;
  reconnect_attempt?: Record<string, number>;
  next_retry_at?: Record<string, number | null>;
  paused_stage?: WsTimerStage | null;
  paused_remaining_ms?: number | null;
  paused_by_player?: string | null;
  last_clash_by_player?: Record<string, ColiseumDuelState>;
  consecutiveStalemateRounds?: number;
  pendingPenaltyEvents?: WsOutgoingEvent[];
}

export function getRankBracket(rank: string | undefined): string {
  const idx = getRankOrderIndex((rank ?? 'E').toUpperCase() as PlayerRank);
  return String(Math.max(0, idx));
}

function getPvpMeta(battle: BattleRecord): PvpBattleMeta | null {
  const ds = battle.deploy_state as { pvp?: PvpBattleMeta } | null;
  if (!ds || !ds.pvp || !ds.pvp.is_pvp) return null;
  return ds.pvp;
}

function setPvpMeta(battle: BattleRecord, meta: PvpBattleMeta): void {
  const existing = battle.deploy_state && typeof battle.deploy_state === 'object' ? battle.deploy_state : {};
  battle.deploy_state = {
    ...existing,
    pvp: meta,
  };
}

function getOpponentId(meta: PvpBattleMeta, playerId: string): string {
  return meta.player_a_id === playerId ? meta.player_b_id : meta.player_a_id;
}

function pickRandomFirstPlayerId(
  seed: string,
  nonce: string,
  phaseNumber: number,
  playerAId: string,
  playerBId: string,
): string {
  const digest = crypto
    .createHmac('sha256', seed)
    .update(`first:${nonce}:${phaseNumber}:${playerAId}:${playerBId}`)
    .digest();
  return (digest[0]! & 1) === 0 ? playerAId : playerBId;
}

function mintOpaqueCardBackId(
  seed: string,
  playerId: string,
  role: RoleSlot,
  phaseNumber: number,
  seq: number,
): string {
  const hex = crypto
    .createHmac('sha256', seed)
    .update(`back:${playerId}:${role}:${phaseNumber}:${seq}`)
    .digest('hex')
    .slice(0, 8);
  return `bk-${hex}`;
}

function emptySlotBackState(): SlotBackState {
  return {
    WARRIOR: { occupied: false, cardBackId: null },
    SENTINEL: { occupied: false, cardBackId: null },
    MAGE: { occupied: false, cardBackId: null },
  };
}

function countOccupiedSlots(slotState: SlotBackState | undefined): number {
  if (!slotState) return 0;
  return ROLE_SLOTS.filter((r) => slotState[r]?.occupied).length;
}

function nextMoveSeq(meta: PvpBattleMeta, playerId: string): number {
  const next = (meta.moveSeqByPlayer[playerId] ?? 0) + 1;
  meta.moveSeqByPlayer[playerId] = next;
  return next;
}

function isRoleSlot(raw: unknown): raw is RoleSlot {
  return raw === 'WARRIOR' || raw === 'SENTINEL' || raw === 'MAGE';
}

function livingSlotCardsCount(duel: ColiseumDuelState): number {
  return ROLE_SLOTS.filter((r) => {
    const c = duel.playerSlots[r];
    return c !== null && !c.defeated && c.currentHp > 0;
  }).length;
}

function livingHandAndReserveCount(duel: ColiseumDuelState): number {
  const graveIds = new Set(duel.playerGraveyard.map((g) => g.card.id));
  const slotIds = new Set(
    ROLE_SLOTS.map((r) => duel.playerSlots[r]?.id).filter((id): id is string => Boolean(id)),
  );
  const seen = new Set<string>();
  let count = 0;
  for (const c of [...duel.playerHand, ...duel.playerReserve]) {
    if (c.defeated || c.currentHp <= 0 || graveIds.has(c.id) || slotIds.has(c.id) || seen.has(c.id)) {
      continue;
    }
    seen.add(c.id);
    count += 1;
  }
  return count;
}

function hasLivingFrontOrFrontCapableInHand(duel: ColiseumDuelState): boolean {
  const hasLivingFront = (['WARRIOR', 'SENTINEL'] as const).some((r) => {
    const c = duel.playerSlots[r];
    return c !== null && !c.defeated && c.currentHp > 0;
  });
  if (hasLivingFront) return true;
  const graveIds = new Set(duel.playerGraveyard.map((g) => g.card.id));
  const slotIds = new Set(
    ROLE_SLOTS.map((r) => duel.playerSlots[r]?.id).filter((id): id is string => Boolean(id)),
  );
  return [...duel.playerHand, ...duel.playerReserve].some(
    (c) => !c.defeated && c.currentHp > 0 && !graveIds.has(c.id) && !slotIds.has(c.id) && !isSupportCard(c),
  );
}

/**
 * Explicit server-enforced Match End Rule (Fixes 5, 13, 15):
 * A battle ends when:
 *   1) Either player's display HP <= 0 -> HP_ZERO (or DRAW if compareRawHpOnMutualZero=false; rawHp tie-break if true)
 *   2) Either player has ZERO cards left in hand/reserve AND ZERO living cards in any of their 3 slots -> EXHAUSTION
 *   3) Both players have 0 living Front cards + 0 front-capable cards in hand/reserve for N consecutive rounds -> STALEMATE
 *   4) Round reaches hardRoundCap (default 25, toggleable) -> ROUND_CAP
 */
export function evaluateExplicitMatchEnd(
  playerAId: string,
  playerBId: string,
  duelA: ColiseumDuelState,
  duelB: ColiseumDuelState,
  canonicalAHp: number,
  canonicalBHp: number,
  tieBreak?: {
    rawAHp?: number;
    rawBHp?: number;
    preAHp?: number;
    preBHp?: number;
    config?: Partial<GlobalGameConfig>;
    consecutiveStalemateRounds?: number;
  },
): {
  ended: boolean;
  winnerId: string | null;
  loserId: string | null;
  isDraw: boolean;
  reason: BattleEndReason | null;
} {
  const cfg = tieBreak?.config ?? duelA.balanceConfigSnapshot ?? {};
  const hpZeroA = canonicalAHp <= 0;
  const hpZeroB = canonicalBHp <= 0;
  if (hpZeroA || hpZeroB) {
    if (hpZeroA && hpZeroB) {
      const compareRaw = cfg.compareRawHpOnMutualZero !== false;
      if (!compareRaw) {
        return { ended: true, winnerId: null, loserId: null, isDraw: true, reason: 'DRAW' };
      }
      const rawA = tieBreak?.rawAHp ?? canonicalAHp;
      const rawB = tieBreak?.rawBHp ?? canonicalBHp;
      if (rawA !== rawB) {
        const winnerId = rawA > rawB ? playerAId : playerBId;
        const loserId = winnerId === playerAId ? playerBId : playerAId;
        return { ended: true, winnerId, loserId, isDraw: false, reason: 'HP_ZERO' };
      }
      const preA = tieBreak?.preAHp ?? 0;
      const preB = tieBreak?.preBHp ?? 0;
      if (preA !== preB) {
        const winnerId = preA > preB ? playerAId : playerBId;
        const loserId = winnerId === playerAId ? playerBId : playerAId;
        return { ended: true, winnerId, loserId, isDraw: false, reason: 'HP_ZERO' };
      }
      return { ended: true, winnerId: null, loserId: null, isDraw: true, reason: 'HP_ZERO' };
    }
    const winnerId = hpZeroB ? playerAId : playerBId;
    const loserId = hpZeroB ? playerBId : playerAId;
    return { ended: true, winnerId, loserId, isDraw: false, reason: 'HP_ZERO' };
  }

  const exhaustedA = livingSlotCardsCount(duelA) === 0 && livingHandAndReserveCount(duelA) === 0;
  const exhaustedB = livingSlotCardsCount(duelB) === 0 && livingHandAndReserveCount(duelB) === 0;
  if (exhaustedA || exhaustedB) {
    if (exhaustedA && exhaustedB) {
      if (canonicalAHp !== canonicalBHp) {
        const winnerId = canonicalAHp > canonicalBHp ? playerAId : playerBId;
        const loserId = winnerId === playerAId ? playerBId : playerAId;
        return { ended: true, winnerId, loserId, isDraw: false, reason: 'EXHAUSTION' };
      }
      return { ended: true, winnerId: null, loserId: null, isDraw: true, reason: 'EXHAUSTION' };
    }
    const winnerId = exhaustedB ? playerAId : playerBId;
    const loserId = exhaustedB ? playerBId : playerAId;
    return { ended: true, winnerId, loserId, isDraw: false, reason: 'EXHAUSTION' };
  }

  const stalemateEnabled = cfg.stalemateGuardEnabled !== false;
  const stalemateTarget = Math.max(1, Math.round(cfg.stalemateConsecutiveRounds ?? 2));
  const staleRounds =
    tieBreak?.consecutiveStalemateRounds ??
    Math.max(duelA.consecutiveStalemateRounds ?? 0, duelB.consecutiveStalemateRounds ?? 0);
  if (stalemateEnabled && staleRounds >= stalemateTarget) {
    if (canonicalAHp !== canonicalBHp) {
      const winnerId = canonicalAHp > canonicalBHp ? playerAId : playerBId;
      const loserId = winnerId === playerAId ? playerBId : playerAId;
      return { ended: true, winnerId, loserId, isDraw: false, reason: 'STALEMATE' };
    }
    return { ended: true, winnerId: null, loserId: null, isDraw: true, reason: 'STALEMATE' };
  }

  const hardCapEnabled = cfg.hardRoundCapEnabled !== false;
  const hardRoundCap = Math.max(5, Math.round(cfg.hardRoundCap ?? 25));
  const currentRound = Math.max(duelA.turn ?? 1, duelB.turn ?? 1);
  if (hardCapEnabled && currentRound >= hardRoundCap) {
    if (canonicalAHp !== canonicalBHp) {
      const winnerId = canonicalAHp > canonicalBHp ? playerAId : playerBId;
      const loserId = winnerId === playerAId ? playerBId : playerAId;
      return { ended: true, winnerId, loserId, isDraw: false, reason: 'ROUND_CAP' };
    }
    return { ended: true, winnerId: null, loserId: null, isDraw: true, reason: 'ROUND_CAP' };
  }

  return { ended: false, winnerId: null, loserId: null, isDraw: false, reason: null };
}

function buildPvpPoolFromPlayer(db: DatabaseState, targetPlayerId: string) {
  const deck = getPlayerCombinedDeck(db, targetPlayerId);
  const equipped = deck.filter((c) => c.equipped);
  const source = equipped.length >= 3 ? equipped : deck;
  return source.slice(0, 6).map((c) => ({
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
    classType: c.classType,
    effectId: c.effectId,
    ...(c.effectParams ? { effectParams: c.effectParams } : {}),
    starTier: c.starTier,
    ...(c.element ? { element: c.element } : {}),
    artMotifKey: c.artMotifKey,
    visualColor: c.visualColor,
    shadowExtractable: c.shadowExtractable,
    existingCount: c.existingCount,
    maxSupply: c.maxSupply,
  }));
}

function buildSupplyUpdatesForPlayers(
  db: DatabaseState,
  playerIds: string[],
): Array<{ cardId: string; existingCount: number; maxSupply: number | null }> {
  const cardIds = new Set<string>();
  for (const pid of playerIds) {
    for (const rec of db.cards_inventory[pid] ?? []) {
      cardIds.add(rec.source_card_id ?? rec.card_id);
    }
  }
  const updates: Array<{ cardId: string; existingCount: number; maxSupply: number | null }> = [];
  for (const cid of cardIds) {
    const gc = db.global_cards[cid];
    if (!gc) continue;
    updates.push({
      cardId: cid,
      existingCount: Math.max(0, gc.existingCount ?? gc.mintedCount ?? 0),
      maxSupply: gc.maxSupply ?? null,
    });
  }
  return updates;
}

function getAssignedRoleSummary(slots: Partial<Record<RoleSlot, string | null>> | undefined): {
  opponentAssignedCount: number;
  opponentAssignedRoles: RoleSlot[];
} {
  const roles: RoleSlot[] = [];
  for (const role of ROLE_SLOTS) {
    if (slots?.[role]) roles.push(role);
  }
  return {
    opponentAssignedCount: roles.length,
    opponentAssignedRoles: roles,
  };
}

function sanitizeSlotsMap(raw: unknown): Partial<Record<RoleSlot, string | null>> {
  const out: Partial<Record<RoleSlot, string | null>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const rec = raw as Record<string, unknown>;
  for (const [k, val] of Object.entries(rec)) {
    const role = normalizePalaceSlot(k);
    if (role) {
      out[role] = typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
    }
  }
  return out;
}

function getBattleConfigSnapshot(battle: BattleRecord, meta?: PvpBattleMeta | null): GlobalGameConfig {
  return {
    ...DEFAULT_GAME_CONFIG,
    ...(battle.balance_config_snapshot ?? {}),
    ...(meta?.balanceConfigSnapshot ?? {}),
  };
}

function getDefaultPairing(cfg: GlobalGameConfig): PairingDeclaration {
  return cfg.defaultPairing === 'SWAPPED' ? 'SWAPPED' : 'ALIGNED';
}

function getLivingFrontCount(duel: ColiseumDuelState): {
  hasLeft: boolean;
  hasRight: boolean;
  frontCount: number;
} {
  const hasLeft = Boolean(
    duel.playerSlots.WARRIOR && !duel.playerSlots.WARRIOR.defeated && duel.playerSlots.WARRIOR.currentHp > 0,
  );
  const hasRight = Boolean(
    duel.playerSlots.SENTINEL && !duel.playerSlots.SENTINEL.defeated && duel.playerSlots.SENTINEL.currentHp > 0,
  );
  return {
    hasLeft,
    hasRight,
    frontCount: (hasLeft ? 1 : 0) + (hasRight ? 1 : 0),
  };
}

function hasPlaceableHandCards(duel: ColiseumDuelState, mageSupportOnly: boolean): boolean {
  return duel.playerHand.some((c) => {
    if (c.defeated || c.currentHp <= 0) return false;
    if (isCardAssignedToSlot(duel.playerSlots, c.id) !== null) return false;
    return ROLE_SLOTS.some((role) => !duel.playerSlots[role] && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok);
  });
}

function toOpponentInfo(player: {
  player_id: string;
  username: string;
  rank: PlayerRank;
  rp: number;
  wins: number;
  losses: number;
  avatar_url?: string | null;
}): MatchmakingOpponentInfo {
  return {
    type: 'PLAYER',
    playerId: player.player_id,
    name: player.username,
    rank: player.rank,
    rp: player.rp,
    wins: player.wins,
    losses: player.losses,
  };
}

function buildHpSnapshot(db: DatabaseState, meta: PvpBattleMeta) {
  const pA = db.players[meta.player_a_id];
  const pB = db.players[meta.player_b_id];
  const dA = meta.duels_by_player[meta.player_a_id];
  const dB = meta.duels_by_player[meta.player_b_id];
  return {
    [meta.player_a_id]: {
      username: pA?.username ?? 'Player',
      hp: dA?.playerHp ?? 15,
      maxHp: dA?.playerMaxHp ?? 15,
      shield: dA?.playerShield ?? 0,
      handCount: dA?.playerHand.length ?? 0,
      reserveCount: dA?.playerReserve.length ?? 0,
      graveyardCount: dA?.playerGraveyard.length ?? 0,
    },
    [meta.player_b_id]: {
      username: pB?.username ?? 'Opponent',
      hp: dB?.playerHp ?? 15,
      maxHp: dB?.playerMaxHp ?? 15,
      shield: dB?.playerShield ?? 0,
      handCount: dB?.playerHand.length ?? 0,
      reserveCount: dB?.playerReserve.length ?? 0,
      graveyardCount: dB?.playerGraveyard.length ?? 0,
    },
  };
}

function buildSanitizedSlotStateMap(meta: PvpBattleMeta): Record<string, SlotBackState> {
  return {
    [meta.player_a_id]: {
      WARRIOR: { ...(meta.slotStateByPlayer[meta.player_a_id]?.WARRIOR ?? { occupied: false, cardBackId: null }) },
      SENTINEL: { ...(meta.slotStateByPlayer[meta.player_a_id]?.SENTINEL ?? { occupied: false, cardBackId: null }) },
      MAGE: { ...(meta.slotStateByPlayer[meta.player_a_id]?.MAGE ?? { occupied: false, cardBackId: null }) },
    },
    [meta.player_b_id]: {
      WARRIOR: { ...(meta.slotStateByPlayer[meta.player_b_id]?.WARRIOR ?? { occupied: false, cardBackId: null }) },
      SENTINEL: { ...(meta.slotStateByPlayer[meta.player_b_id]?.SENTINEL ?? { occupied: false, cardBackId: null }) },
      MAGE: { ...(meta.slotStateByPlayer[meta.player_b_id]?.MAGE ?? { occupied: false, cardBackId: null }) },
    },
  };
}

function buildPhaseStartOutbound(
  db: DatabaseState,
  battle: BattleRecord,
  meta: PvpBattleMeta,
  nowMs: number,
): WsOutboundEnvelope[] {
  const firstPlayer = db.players[meta.firstPlayerId];
  const hpSnapshot = buildHpSnapshot(db, meta);
  const slotStateByPlayer = buildSanitizedSlotStateMap(meta);
  const stage = meta.turnStage;
  const activeDeadline =
    stage === 'BATTLE_DECLARATION' ? meta.battleDeclareDeadline : meta.activationDeadline;
  const eventBase = {
    type: 'phase_start' as const,
    battleId: battle.battle_id,
    phaseNumber: meta.phaseNumber,
    firstPlayerId: meta.firstPlayerId,
    firstPlayerName: firstPlayer?.username ?? 'Commander',
    secondPlayerId: meta.secondPlayerId,
    firstDeadline: meta.activationDeadline,
    secondDeadline: meta.battleDeclareDeadline,
    activationDeadline: meta.activationDeadline,
    battleDeclareDeadline: meta.battleDeclareDeadline,
    countdownEndsAt: activeDeadline,
    clashStartAt: meta.clashStartAt ?? null,
    turnStage: stage,
    simultaneous: true,
    serverNowMs: nowMs,
    hpSnapshot,
    slotStateByPlayer,
  };
  return [
    {
      targetPlayerId: meta.player_a_id,
      event: {
        ...eventBase,
        isFirstPlayer: meta.firstPlayerId === meta.player_a_id,
        selfLocked: Boolean(meta.locked_by_player[meta.player_a_id]),
        opponentLocked: Boolean(meta.locked_by_player[meta.player_b_id]),
      },
    },
    {
      targetPlayerId: meta.player_b_id,
      event: {
        ...eventBase,
        isFirstPlayer: meta.firstPlayerId === meta.player_b_id,
        selfLocked: Boolean(meta.locked_by_player[meta.player_b_id]),
        opponentLocked: Boolean(meta.locked_by_player[meta.player_a_id]),
      },
    },
  ];
}

function transitionToPhaseStart(
  db: DatabaseState,
  battle: BattleRecord,
  meta: PvpBattleMeta,
  phaseNumber: number,
  deadlineBaseMs: number,
  nowMs: number,
): { outbound: WsOutboundEnvelope[]; timer: WsTurnTimerSchedule } {
  const cfg = getBattleConfigSnapshot(battle, meta);
  const activationMs = Math.max(5_000, (cfg.activationTimerSeconds ?? 20) * 1000);
  const defaultPairing = getDefaultPairing(cfg);
  const firstPlayerId = pickRandomFirstPlayerId(
    battle.seed,
    battle.nonce,
    phaseNumber,
    meta.player_a_id,
    meta.player_b_id,
  );
  const secondPlayerId = firstPlayerId === meta.player_a_id ? meta.player_b_id : meta.player_a_id;
  const activationDeadline = deadlineBaseMs + activationMs;

  meta.phaseNumber = phaseNumber;
  meta.turnStage = 'ACTIVATION';
  meta.firstPlayerId = firstPlayerId;
  meta.secondPlayerId = secondPlayerId;
  meta.firstLockedAt = null;
  meta.activationDeadline = activationDeadline;
  meta.battleDeclareDeadline = null;
  meta.firstDeadline = activationDeadline;
  meta.secondDeadline = null;
  meta.countdown_ends_at = activationDeadline;
  meta.firstFormation = null;
  meta.secondFormation = null;
  meta.locked_by_player = { [meta.player_a_id]: false, [meta.player_b_id]: false };
  meta.activationLockedByPlayer = { [meta.player_a_id]: false, [meta.player_b_id]: false };
  meta.pairingLockedByPlayer = { [meta.player_a_id]: false, [meta.player_b_id]: false };
  meta.pairingByPlayer = { [meta.player_a_id]: defaultPairing, [meta.player_b_id]: defaultPairing };
  meta.frontTargetsByPlayer = { [meta.player_a_id]: {}, [meta.player_b_id]: {} };
  meta.roundPenaltyHpByPlayer = { [meta.player_a_id]: 0, [meta.player_b_id]: 0 };
  meta.pendingPenaltyEvents = [];
  meta.pendingSkills = { [meta.player_a_id]: [], [meta.player_b_id]: [] };
  meta.activatedSkillsThisPhase = { [meta.player_a_id]: [], [meta.player_b_id]: [] };
  meta.autoAssignedByPlayer = { [meta.player_a_id]: false, [meta.player_b_id]: false };

  // Preserve locked survivor card backs while clearing empty/destroyed slots
  for (const pid of [meta.player_a_id, meta.player_b_id]) {
    const duel = meta.duels_by_player[pid]!;
    const prevSlots = meta.slotStateByPlayer[pid] ?? emptySlotBackState();
    const nextBackState = emptySlotBackState();
    const nextSlotMap: Partial<Record<RoleSlot, string | null>> = {
      WARRIOR: null,
      SENTINEL: null,
      MAGE: null,
    };
    for (const role of ROLE_SLOTS) {
      const survivor = duel.playerSlots[role];
      if (duel.playerSlotsLocked[role] && survivor && !survivor.defeated && survivor.currentHp > 0) {
        nextSlotMap[role] = survivor.id;
        nextBackState[role] = {
          occupied: true,
          cardBackId:
            prevSlots[role]?.cardBackId ??
            mintOpaqueCardBackId(battle.seed, pid, role, phaseNumber, nextMoveSeq(meta, pid)),
          lockedSurvivor: true,
        };
      }
    }
    meta.slots_by_player[pid] = nextSlotMap;
    meta.slotStateByPlayer[pid] = nextBackState;
    meta.mageTargetByPlayer[pid] = duel.playerMageTarget ?? 'ALL';
  }

  setPvpMeta(battle, meta);
  battle.status = 'PLANNING';
  battle.updated_at = new Date(nowMs).toISOString();

  return {
    outbound: buildPhaseStartOutbound(db, battle, meta, nowMs),
    timer: {
      battleId: battle.battle_id,
      stage: 'ACTIVATION',
      deadlineMs: activationDeadline,
      phaseNumber,
    },
  };
}

export function createSharedPvpBattleRecord(
  db: DatabaseState,
  playerAId: string,
  playerBId: string,
  fromScenarioA: boolean,
  fromScenarioB: boolean,
  nowMs = Date.now(),
): {
  battle: BattleRecord;
  meta: PvpBattleMeta;
  countdownEndsAt: number;
  duelA: ColiseumDuelState;
  duelB: ColiseumDuelState;
} {
  const pA = db.players[playerAId]!;
  const pB = db.players[playerBId]!;
  const clientA = toClientPlayerState(db, playerAId);
  const clientB = toClientPlayerState(db, playerBId);
  const cfgSnapshot: GlobalGameConfig = {
    ...DEFAULT_GAME_CONFIG,
    ...db.game_config,
  };
  const defaultPairing = getDefaultPairing(cfgSnapshot);

  const scenarioA = fromScenarioA ? computeScenarioRuleModifier(getActiveScenarioForPlayer(db, pA)) : null;
  const scenarioB = fromScenarioB ? computeScenarioRuleModifier(getActiveScenarioForPlayer(db, pB)) : null;

  const duelA = createInitialColiseumState(getPlayerCombinedDeck(db, playerAId), {
    deckSlots: clientA.deckSlots,
    shadowMonarchLevel: getPlayerSkillMonarchLevel(clientA),
    mode: '1v1',
    playerName: clientA.username,
    playerRank: clientA.rank,
    playerWinStreak: clientA.streak,
    fromScenario: fromScenarioA,
    customOpponentPool: buildPvpPoolFromPlayer(db, playerBId),
    opponentName: pB.username,
    opponentRank: pB.rank,
    opponentRankLabel: `${pB.rank}-RANK CHALLENGER`,
    activeScenario: scenarioA,
    unlimitedTurns: true,
    maxTurns: 999,
    balanceConfig: cfgSnapshot,
    playerLivingArt: Boolean(clientA.livingCardArt),
    opponentLivingArt: isLivingCardArtActive({
      livingCardArt: Boolean(pB.living_card_art || pB.unlocked_living_art),
      livingCardArtExpiresAt: pB.living_card_art_expires_at ?? null,
    }),
    effectRegistry: clientA.dynamicEffects,
  });

  const duelB = createInitialColiseumState(getPlayerCombinedDeck(db, playerBId), {
    deckSlots: clientB.deckSlots,
    shadowMonarchLevel: getPlayerSkillMonarchLevel(clientB),
    mode: '1v1',
    playerName: clientB.username,
    playerRank: clientB.rank,
    playerWinStreak: clientB.streak,
    fromScenario: fromScenarioB,
    customOpponentPool: buildPvpPoolFromPlayer(db, playerAId),
    opponentName: pA.username,
    opponentRank: pA.rank,
    opponentRankLabel: `${pA.rank}-RANK CHALLENGER`,
    activeScenario: scenarioB,
    unlimitedTurns: true,
    maxTurns: 999,
    balanceConfig: cfgSnapshot,
    playerLivingArt: Boolean(clientB.livingCardArt),
    opponentLivingArt: isLivingCardArtActive({
      livingCardArt: Boolean(pA.living_card_art || pA.unlocked_living_art),
      livingCardArtExpiresAt: pA.living_card_art_expires_at ?? null,
    }),
    effectRegistry: clientB.dynamicEffects,
  });

  const battleId = `btl-pvp-${crypto.randomBytes(8).toString('hex')}`;
  const seed = crypto.randomBytes(16).toString('hex');
  const nonce = crypto.randomBytes(8).toString('hex');
  const nowIso = new Date(nowMs).toISOString();
  const revealMs = Math.max(5_000, (cfgSnapshot.clashRevealTimerSeconds ?? 30) * 1000);
  const countdownEndsAt = nowMs + revealMs;
  const firstPlayerId = pickRandomFirstPlayerId(seed, nonce, 1, playerAId, playerBId);
  const secondPlayerId = firstPlayerId === playerAId ? playerBId : playerAId;

  const meta: PvpBattleMeta = {
    is_pvp: true,
    player_a_id: playerAId,
    player_b_id: playerBId,
    balanceConfigSnapshot: cfgSnapshot,
    duels_by_player: {
      [playerAId]: duelA,
      [playerBId]: duelB,
    },
    slots_by_player: {
      [playerAId]: { WARRIOR: null, SENTINEL: null, MAGE: null },
      [playerBId]: { WARRIOR: null, SENTINEL: null, MAGE: null },
    },
    locked_by_player: {
      [playerAId]: false,
      [playerBId]: false,
    },
    activationLockedByPlayer: {
      [playerAId]: false,
      [playerBId]: false,
    },
    pairingLockedByPlayer: {
      [playerAId]: false,
      [playerBId]: false,
    },
    pairingByPlayer: {
      [playerAId]: defaultPairing,
      [playerBId]: defaultPairing,
    },
    frontTargetsByPlayer: {
      [playerAId]: {},
      [playerBId]: {},
    },
    mageTargetByPlayer: {
      [playerAId]: 'ALL',
      [playerBId]: 'ALL',
    },
    roundPenaltyHpByPlayer: {
      [playerAId]: 0,
      [playerBId]: 0,
    },
    ready_by_player: {
      [playerAId]: false,
      [playerBId]: false,
    },
    entered_arena_by_player: {
      [playerAId]: false,
      [playerBId]: false,
    },
    countdown_ends_at: countdownEndsAt,
    clash_reveal_start_at: nowMs,
    clash_reveal_ends_at: countdownEndsAt,
    battle_start_at: null,
    phaseNumber: 1,
    turnStage: 'CLASH_REVEAL',
    firstPlayerId,
    secondPlayerId,
    firstLockedAt: null,
    activationDeadline: null,
    battleDeclareDeadline: null,
    firstDeadline: null,
    secondDeadline: null,
    clashStartAt: null,
    firstFormation: null,
    secondFormation: null,
    pendingSkills: { [playerAId]: [], [playerBId]: [] },
    activatedSkillsThisPhase: { [playerAId]: [], [playerBId]: [] },
    slotStateByPlayer: {
      [playerAId]: emptySlotBackState(),
      [playerBId]: emptySlotBackState(),
    },
    moveSeqByPlayer: { [playerAId]: 0, [playerBId]: 0 },
    autoAssignedByPlayer: { [playerAId]: false, [playerBId]: false },
    endReason: null,
    disconnected_at: { [playerAId]: null, [playerBId]: null },
    disconnect_grace_ends_at: { [playerAId]: null, [playerBId]: null },
    reconnect_attempt: { [playerAId]: 0, [playerBId]: 0 },
    next_retry_at: { [playerAId]: null, [playerBId]: null },
    paused_stage: null,
    paused_remaining_ms: null,
    paused_by_player: null,
  };

  const battle: BattleRecord = {
    battle_id: battleId,
    mode: '1v1',
    seed,
    nonce,
    player_ids: [playerAId, playerBId],
    from_scenario: fromScenarioA || fromScenarioB,
    is_final_trial: false,
    balance_config_snapshot: cfgSnapshot,
    deploy_state: { pvp: meta },
    resolved_state: null,
    duel_state: duelA,
    outcome_hash: null,
    used_outcome_hashes: [],
    status: 'PLANNING',
    created_at: nowIso,
    updated_at: nowIso,
  };

  db.battles[battleId] = battle;
  return { battle, meta, countdownEndsAt, duelA, duelB };
}

function verifySlotsOwnership(
  db: DatabaseState,
  playerId: string,
  duel: ColiseumDuelState,
  requestedSlots: Partial<Record<RoleSlot, string | null>>,
): { ok: true } | { ok: false; cardId: string; reason: 'NOT_OWNED' | 'NOT_EQUIPPED'; error: string } {
  for (const role of ROLE_SLOTS) {
    const cardId = requestedSlots[role];
    if (typeof cardId === 'string' && cardId.length > 0) {
      const check = verifyBattleCardOwnership(db, playerId, duel, cardId);
      if (!check.ok) return check;
    }
  }
  return { ok: true };
}

function assertTurnWindowForPlayer(
  meta: PvpBattleMeta,
  playerId: string,
  intent: 'ACTIVATION' | 'BATTLE_DECLARATION' | 'ANY' = 'ACTIVATION',
): { ok: true; stage: 'ACTIVATION' | 'BATTLE_DECLARATION' } | { ok: false; code: string; message: string } {
  if (meta.turnStage === 'CLASH_REVEAL') {
    return {
      ok: false,
      code: 'NOT_YOUR_TURN',
      message: 'Clash Reveal in progress — Activation will begin shortly.',
    };
  }
  if (meta.turnStage === 'ACTIVATION' || meta.turnStage === 'FIRST_PLAYER_TURN') {
    if (meta.activationLockedByPlayer?.[playerId] || meta.locked_by_player[playerId]) {
      return {
        ok: false,
        code: 'ALREADY_LOCKED',
        message: 'Activation already locked — waiting for opponent.',
      };
    }
    if (intent === 'BATTLE_DECLARATION') {
      return {
        ok: false,
        code: 'WRONG_STAGE',
        message: 'Battle Declaration starts after both commanders lock Activation.',
      };
    }
    return { ok: true, stage: 'ACTIVATION' };
  }
  if (meta.turnStage === 'BATTLE_DECLARATION' || meta.turnStage === 'SECOND_PLAYER_TURN') {
    if (meta.pairingLockedByPlayer?.[playerId] || meta.locked_by_player[playerId]) {
      return {
        ok: false,
        code: 'ALREADY_LOCKED',
        message: 'Pairing already locked — waiting for clash.',
      };
    }
    if (intent === 'ACTIVATION') {
      return {
        ok: false,
        code: 'WRONG_STAGE',
        message: 'Card placement is locked during Battle Declaration.',
      };
    }
    return { ok: true, stage: 'BATTLE_DECLARATION' };
  }
  return {
    ok: false,
    code: 'BATTLE_NOT_ACCEPTING_MOVES',
    message: 'Battle is not currently in an active turn window.',
  };
}

function emitSlotDiffMoves(
  battle: BattleRecord,
  meta: PvpBattleMeta,
  playerId: string,
  prevSlots: Partial<Record<RoleSlot, string | null>>,
  nextSlots: Partial<Record<RoleSlot, string | null>>,
): WsOutboundEnvelope[] {
  const oppId = getOpponentId(meta, playerId);
  const backState = meta.slotStateByPlayer[playerId] ?? (meta.slotStateByPlayer[playerId] = emptySlotBackState());
  const moves: WsOutboundEnvelope[] = [];

  const prevCardToRole = new Map<string, RoleSlot>();
  for (const role of ROLE_SLOTS) {
    const id = prevSlots[role];
    if (id) prevCardToRole.set(id, role);
  }
  const nextCardToRole = new Map<string, RoleSlot>();
  for (const role of ROLE_SLOTS) {
    const id = nextSlots[role];
    if (id) nextCardToRole.set(id, role);
  }

  // Detect pure card moves first (same card changed slot)
  const handledPrev = new Set<RoleSlot>();
  const handledNext = new Set<RoleSlot>();
  for (const [cardId, nextRole] of nextCardToRole.entries()) {
    const prevRole = prevCardToRole.get(cardId);
    if (prevRole && prevRole !== nextRole) {
      const seq = nextMoveSeq(meta, playerId);
      const preservedBack =
        backState[prevRole]?.cardBackId ??
        mintOpaqueCardBackId(battle.seed, playerId, nextRole, meta.phaseNumber, seq);
      backState[prevRole] = { occupied: false, cardBackId: null };
      backState[nextRole] = { occupied: true, cardBackId: preservedBack };
      handledPrev.add(prevRole);
      handledNext.add(nextRole);
      moves.push({
        targetPlayerId: oppId,
        event: {
          type: 'opponent_move',
          battleId: battle.battle_id,
          playerId,
          action: 'move' satisfies OpponentMoveAction,
          fromSlot: prevRole,
          slot: nextRole,
          cardInstanceIdHidden: true,
          cardBackId: preservedBack,
          seq,
          occupiedCount: countOccupiedSlots(backState),
        },
      });
    }
  }

  // Removals
  for (const role of ROLE_SLOTS) {
    if (handledPrev.has(role)) continue;
    const prevId = prevSlots[role] ?? null;
    const nextId = nextSlots[role] ?? null;
    if (prevId && !nextId) {
      const seq = nextMoveSeq(meta, playerId);
      backState[role] = { occupied: false, cardBackId: null };
      moves.push({
        targetPlayerId: oppId,
        event: {
          type: 'opponent_move',
          battleId: battle.battle_id,
          playerId,
          action: 'remove' satisfies OpponentMoveAction,
          slot: role,
          cardInstanceIdHidden: true,
          cardBackId: null,
          seq,
          occupiedCount: countOccupiedSlots(backState),
        },
      });
    }
  }

  // Placements / replacements
  for (const role of ROLE_SLOTS) {
    if (handledNext.has(role)) continue;
    const prevId = prevSlots[role] ?? null;
    const nextId = nextSlots[role] ?? null;
    if (nextId && nextId !== prevId) {
      const seq = nextMoveSeq(meta, playerId);
      const cardBackId = mintOpaqueCardBackId(battle.seed, playerId, role, meta.phaseNumber, seq);
      backState[role] = { occupied: true, cardBackId };
      moves.push({
        targetPlayerId: oppId,
        event: {
          type: 'opponent_move',
          battleId: battle.battle_id,
          playerId,
          action: 'place' satisfies OpponentMoveAction,
          slot: role,
          cardInstanceIdHidden: true,
          cardBackId,
          seq,
          occupiedCount: countOccupiedSlots(backState),
        },
      });
    }
  }

  return moves;
}

function buildFormationFromSlots(
  duel: ColiseumDuelState,
  requestedSlots: Partial<Record<RoleSlot, string | null>>,
  seed: string,
  nonce: string,
  allowAutoFill: boolean,
): { duel: ColiseumDuelState; formation: FormationSlots } {
  const applied = applyRequestedFormationSlots(duel, requestedSlots);
  const ready = allowAutoFill ? autoAssignTimeoutFormation(applied.nextState, seed, nonce) : applied.nextState;
  return {
    duel: ready,
    formation: {
      WARRIOR: ready.playerSlots.WARRIOR,
      SENTINEL: ready.playerSlots.SENTINEL,
      MAGE: ready.playerSlots.MAGE,
    },
  };
}

function swapFormationPerspectives(
  duel: ColiseumDuelState,
  oppFormation: FormationSlots,
  oppOpts: {
    pairing?: PairingDeclaration;
    frontTargets?: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>>;
    mageTarget?: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL';
    roundPenaltyHp?: number;
  },
  effectRegistry?: Record<string, unknown>,
): { clashedDuel: ColiseumDuelState; nextDuel: ColiseumDuelState } {
  const revealState: ColiseumDuelState = {
    ...duel,
    phase: 'REVEAL',
    unlimitedTurns: true,
    opponentPairing: oppOpts.pairing ?? duel.opponentPairing ?? 'ALIGNED',
    ...(oppOpts.frontTargets ? { opponentFrontTargets: oppOpts.frontTargets } : {}),
    opponentMageTarget: oppOpts.mageTarget ?? duel.opponentMageTarget ?? 'ALL',
    opponentRoundPenaltyHp: oppOpts.roundPenaltyHp ?? duel.opponentRoundPenaltyHp ?? 0,
    pendingPlayerFormation: {
      WARRIOR: duel.playerSlots.WARRIOR,
      SENTINEL: duel.playerSlots.SENTINEL,
      MAGE: duel.playerSlots.MAGE,
    },
    pendingOpponentFormation: oppFormation,
  };
  const clashed = resolveFormationClash(revealState, {
    effectRegistry: effectRegistry as never,
  });
  const next = advanceAfterClash({ ...clashed, unlimitedTurns: true });
  return { clashedDuel: clashed, nextDuel: next };
}

function persistEndOfDuelForPlayer(
  db: DatabaseState,
  playerId: string,
  battleId: string,
  duel: ColiseumDuelState,
  won: boolean,
  isDraw: boolean,
  nowIso: string,
): { updatedPlayer: PlayerState; coresDelta: number; rpDelta: number } {
  const rec = db.players[playerId]!;
  const beforeClient = toClientPlayerState(db, playerId);
  const totalCores = isDraw ? 0 : won ? duel.coresReward + duel.mvpBonusCores : 0;
  const rawRpDelta = isDraw ? (duel.balanceConfigSnapshot?.drawRpDelta ?? duel.rpReward ?? 0) : duel.rpReward;

  const nextClient = applyColiseumOutcome(beforeClient, {
    won,
    isDraw,
    coresDelta: totalCores,
    rpDelta: rawRpDelta,
    mode: '1v1',
    fromScenario: duel.fromScenario,
  });

  const coresDelta = nextClient.cores - rec.cores;
  const rpDelta = nextClient.rp - rec.rp;

  if (coresDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: 'CORES',
      delta_amount: coresDelta,
      balance_after: nextClient.cores,
      reason: won ? 'PVP_WIN' : isDraw ? 'PVP_DRAW' : 'PVP_LOSS',
      battle_id: battleId,
      nowIso,
    });
  }
  if (rpDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: 'RP',
      delta_amount: rpDelta,
      balance_after: nextClient.rp,
      reason: won ? 'PVP_WIN' : isDraw ? 'PVP_DRAW' : 'PVP_LOSS',
      battle_id: battleId,
      nowIso,
    });
  }

  const prevRank = rec.rank;
  const prevRankIdx = getRankOrderIndex(prevRank);
  rec.cores = nextClient.cores;
  rec.rp = nextClient.rp;
  rec.rank = nextClient.rank;
  rec.peak_rank = nextClient.peakRank;
  rec.peak_rp = nextClient.peakRp;
  rec.wins = nextClient.wins;
  rec.losses = nextClient.losses;
  rec.streak = nextClient.streak;
  rec.last_rank_transition = nextClient.lastRankTransition;
  rec.updated_at = nowIso;

  persistBattleCardStates(db, playerId, duel, battleId);
  upsertPlayerLeaderboardEntry(db, rec);

  const nextRankIdx = getRankOrderIndex(rec.rank);
  const clientAfter = toClientPlayerState(db, playerId);
  appendRealtimeEvent(
    db,
    'PERSONAL',
    {
      type: 'player_updated',
      playerId,
      rank: clientAfter.rank,
      rp: clientAfter.rp,
      cores: clientAfter.cores,
      wins: clientAfter.wins,
      losses: clientAfter.losses,
      streak: clientAfter.streak,
      player: clientAfter,
    },
    { targetPlayerId: playerId },
  );

  if (nextRankIdx > prevRankIdx) {
    emitGlobalLiveFeed(db, 'rank_up', `${rec.username} ascended from ${prevRank} to ${rec.rank}!`, {
      playerId,
      fromRank: prevRank,
      toRank: rec.rank,
    });
  } else if (nextRankIdx < prevRankIdx) {
    emitGlobalLiveFeed(db, 'rank_down', `${rec.username} dropped from ${prevRank} to ${rec.rank}`, {
      playerId,
      fromRank: prevRank,
      toRank: rec.rank,
    });
  }
  if (won && rec.streak >= 3 && (rec.streak === 3 || rec.streak === 5 || rec.streak % 5 === 0)) {
    emitGlobalLiveFeed(db, 'streak_milestone', `${rec.username} is on a ${rec.streak}-win streak!`, {
      playerId,
      streak: rec.streak,
    });
  }
  if (won && getRankOrderIndex(duel.opponentRank) > prevRankIdx) {
    emitGlobalLiveFeed(db, 'upset_win', `${rec.username} (${prevRank}) upset a ${duel.opponentRank}-Rank opponent!`, {
      playerId,
      playerRank: prevRank,
      opponentRank: duel.opponentRank,
    });
  }

  return {
    updatedPlayer: clientAfter,
    coresDelta,
    rpDelta,
  };
}

function settlePenaltyHpZeroEnd(
  db: DatabaseState,
  battle: BattleRecord,
  meta: PvpBattleMeta,
  nowMs: number,
): WsOutboundEnvelope[] {
  const pAId = meta.player_a_id;
  const pBId = meta.player_b_id;
  const dA = meta.duels_by_player[pAId]!;
  const dB = meta.duels_by_player[pBId]!;
  const endCheck = evaluateExplicitMatchEnd(pAId, pBId, dA, dB, dA.playerHp, dB.playerHp);
  const nowIso = new Date(nowMs).toISOString();

  const wonA = endCheck.winnerId === pAId;
  const wonB = endCheck.winnerId === pBId;
  const nextA: ColiseumDuelState = {
    ...dA,
    phase: 'DUEL_END',
    winner: endCheck.isDraw ? 'DRAW' : wonA ? 'PLAYER' : 'OPPONENT',
    defeatReason: endCheck.isDraw
      ? 'Double KO from stage timeout penalty.'
      : wonA
        ? 'Opponent fell to stage timeout penalty!'
        : 'Defeat — Vessel HP reached 0 from stage timeout penalty.',
  };
  const nextB: ColiseumDuelState = {
    ...dB,
    phase: 'DUEL_END',
    winner: endCheck.isDraw ? 'DRAW' : wonB ? 'PLAYER' : 'OPPONENT',
    defeatReason: endCheck.isDraw
      ? 'Double KO from stage timeout penalty.'
      : wonB
        ? 'Opponent fell to stage timeout penalty!'
        : 'Defeat — Vessel HP reached 0 from stage timeout penalty.',
  };

  meta.duels_by_player[pAId] = nextA;
  meta.duels_by_player[pBId] = nextB;
  meta.turnStage = 'FINISHED';
  meta.endReason = 'HP_ZERO';
  meta.activationDeadline = null;
  meta.battleDeclareDeadline = null;
  meta.firstDeadline = null;
  meta.secondDeadline = null;
  const outcomeHash = computeOutcomeHash(nextA, battle.seed, battle.nonce);
  battle.status = 'FINISHED';
  battle.duel_state = nextA;
  battle.outcome_hash = outcomeHash;
  battle.used_outcome_hashes.push(outcomeHash);
  battle.updated_at = nowIso;
  setPvpMeta(battle, meta);

  const settleA = persistEndOfDuelForPlayer(db, pAId, battle.battle_id, nextA, wonA, endCheck.isDraw, nowIso);
  const settleB = persistEndOfDuelForPlayer(db, pBId, battle.battle_id, nextB, wonB, endCheck.isDraw, nowIso);
  const supplyUpdates = buildSupplyUpdatesForPlayers(db, [pAId, pBId]);
  const finalStats = {
    phaseNumber: meta.phaseNumber,
    playerHpById: { [pAId]: nextA.playerHp, [pBId]: nextB.playerHp },
    graveyardCountById: {
      [pAId]: nextA.playerGraveyard.length,
      [pBId]: nextB.playerGraveyard.length,
    },
  };

  return [
    {
      targetPlayerId: pAId,
      event: {
        type: 'battle_end',
        battleId: battle.battle_id,
        reason: 'HP_ZERO',
        winnerId: endCheck.winnerId,
        loserId: endCheck.loserId,
        winner: endCheck.isDraw ? 'DRAW' : wonA ? 'PLAYER' : 'OPPONENT',
        isDraw: endCheck.isDraw,
        phaseNumber: meta.phaseNumber,
        finalStats,
        rpDelta: settleA.rpDelta,
        coresDelta: settleA.coresDelta,
        supplyUpdates,
        graveyardPlayer: nextA.playerGraveyard,
        graveyardOpponent: nextB.playerGraveyard,
        outcomeHash,
        nextDuel: nextA,
        player: settleA.updatedPlayer,
        serverNowMs: nowMs,
      },
    },
    {
      targetPlayerId: pBId,
      event: {
        type: 'battle_end',
        battleId: battle.battle_id,
        reason: 'HP_ZERO',
        winnerId: endCheck.winnerId,
        loserId: endCheck.loserId,
        winner: endCheck.isDraw ? 'DRAW' : wonB ? 'PLAYER' : 'OPPONENT',
        isDraw: endCheck.isDraw,
        phaseNumber: meta.phaseNumber,
        finalStats,
        rpDelta: settleB.rpDelta,
        coresDelta: settleB.coresDelta,
        supplyUpdates,
        graveyardPlayer: nextB.playerGraveyard,
        graveyardOpponent: nextA.playerGraveyard,
        outcomeHash,
        nextDuel: nextB,
        player: settleB.updatedPlayer,
        serverNowMs: nowMs,
      },
    },
  ];
}

function resolveSharedPvpClash(
  db: DatabaseState,
  battle: BattleRecord,
  meta: PvpBattleMeta,
  nowMs: number,
): { outbound: WsOutboundEnvelope[]; nextTimer: WsTurnTimerSchedule | null; clearTimer: boolean } {
  const cfg = getBattleConfigSnapshot(battle, meta);
  const defaultPairing = getDefaultPairing(cfg);
  const pAId = meta.player_a_id;
  const pBId = meta.player_b_id;
  const clientA = toClientPlayerState(db, pAId);
  const clientB = toClientPlayerState(db, pBId);
  const currentPhase = meta.phaseNumber;

  const builtA = buildFormationFromSlots(
    meta.duels_by_player[pAId]!,
    meta.slots_by_player[pAId] ?? {},
    battle.seed,
    `${battle.nonce}:A:${currentPhase}`,
    Boolean(meta.autoAssignedByPlayer[pAId]),
  );
  const builtB = buildFormationFromSlots(
    meta.duels_by_player[pBId]!,
    meta.slots_by_player[pBId] ?? {},
    battle.seed,
    `${battle.nonce}:B:${currentPhase}`,
    Boolean(meta.autoAssignedByPlayer[pBId]),
  );

  const pairingA: PairingDeclaration = meta.pairingByPlayer?.[pAId] ?? builtA.duel.playerPairing ?? defaultPairing;
  const pairingB: PairingDeclaration = meta.pairingByPlayer?.[pBId] ?? builtB.duel.playerPairing ?? defaultPairing;
  const frontTargetsA = meta.frontTargetsByPlayer?.[pAId] ?? builtA.duel.playerFrontTargets ?? {};
  const frontTargetsB = meta.frontTargetsByPlayer?.[pBId] ?? builtB.duel.playerFrontTargets ?? {};
  const mageTargetA = meta.mageTargetByPlayer?.[pAId] ?? builtA.duel.playerMageTarget ?? 'ALL';
  const mageTargetB = meta.mageTargetByPlayer?.[pBId] ?? builtB.duel.playerMageTarget ?? 'ALL';
  const penaltyA = meta.roundPenaltyHpByPlayer?.[pAId] ?? 0;
  const penaltyB = meta.roundPenaltyHpByPlayer?.[pBId] ?? 0;

  // Align opponent HP & shield strictly before simultaneous resolution
  const syncA: ColiseumDuelState = {
    ...builtA.duel,
    unlimitedTurns: true,
    playerPairing: pairingA,
    playerFrontTargets: frontTargetsA,
    playerMageTarget: mageTargetA,
    playerRoundPenaltyHp: penaltyA,
    opponentHp: builtB.duel.playerHp,
    opponentMaxHp: builtB.duel.playerMaxHp,
    opponentShield: builtB.duel.playerShield,
  };
  const syncB: ColiseumDuelState = {
    ...builtB.duel,
    unlimitedTurns: true,
    playerPairing: pairingB,
    playerFrontTargets: frontTargetsB,
    playerMageTarget: mageTargetB,
    playerRoundPenaltyHp: penaltyB,
    opponentHp: builtA.duel.playerHp,
    opponentMaxHp: builtA.duel.playerMaxHp,
    opponentShield: builtA.duel.playerShield,
  };

  const resA = swapFormationPerspectives(
    syncA,
    builtB.formation,
    { pairing: pairingB, frontTargets: frontTargetsB, mageTarget: mageTargetB, roundPenaltyHp: penaltyB },
    clientA.dynamicEffects,
  );
  const resB = swapFormationPerspectives(
    syncB,
    builtA.formation,
    { pairing: pairingA, frontTargets: frontTargetsA, mageTarget: mageTargetA, roundPenaltyHp: penaltyA },
    clientB.dynamicEffects,
  );

  // Canonical HP truth from A's deterministic clash resolution (Fix 15: preserve rawHp before clamping at 0)
  const rawHpBeforeA = syncA.playerRawHp ?? syncA.playerHp;
  const rawHpBeforeB = syncB.playerRawHp ?? syncB.playerHp;
  const canonicalAHp = Math.max(0, resA.nextDuel.playerHp);
  const canonicalBHp = Math.max(0, resA.nextDuel.opponentHp);
  const rawAHp =
    resA.clashedDuel.playerRawHp ??
    (rawHpBeforeA - (resA.clashedDuel.lastClash?.totalCoreDamageToPlayer ?? 0));
  const rawBHp =
    resA.clashedDuel.opponentRawHp ??
    (rawHpBeforeB - (resA.clashedDuel.lastClash?.totalCoreDamageToOpponent ?? 0));

  const bothSupportOrEmptyOnly =
    !hasLivingFrontOrFrontCapableInHand(resA.nextDuel) &&
    !hasLivingFrontOrFrontCapableInHand(resB.nextDuel);
  meta.consecutiveStalemateRounds = bothSupportOrEmptyOnly ? (meta.consecutiveStalemateRounds ?? 0) + 1 : 0;

  // Match End Rule (Fixes 5, 13, 15): HP_ZERO / DRAW / EXHAUSTION / STALEMATE / ROUND_CAP
  const endCheck = evaluateExplicitMatchEnd(
    pAId,
    pBId,
    resA.nextDuel,
    resB.nextDuel,
    canonicalAHp,
    canonicalBHp,
    {
      rawAHp,
      rawBHp,
      preAHp: syncA.playerHp,
      preBHp: syncB.playerHp,
      config: cfg,
      consecutiveStalemateRounds: meta.consecutiveStalemateRounds,
    },
  );

  const formatEndReasonText = (playerIdCheck: string): string | undefined => {
    if (!endCheck.ended || !endCheck.reason) return undefined;
    if (endCheck.reason === 'EXHAUSTION') {
      return endCheck.isDraw
        ? 'Mutual Vessel Exhaustion — equal HP stalemate.'
        : endCheck.winnerId === playerIdCheck
          ? 'Victory — enemy vessels exhausted or lower HP tiebreak!'
          : 'Vessel Exhausted — no cards left in hand or slots.';
    }
    if (endCheck.reason === 'STALEMATE') {
      return endCheck.isDraw
        ? 'Draw — 2 consecutive rounds with no Front cards on either side.'
        : endCheck.winnerId === playerIdCheck
          ? 'Victory by Stalemate — higher remaining Vessel HP!'
          : 'Defeat by Stalemate — lower remaining Vessel HP.';
    }
    if (endCheck.reason === 'ROUND_CAP') {
      return endCheck.isDraw
        ? `Draw — Round Cap (${cfg.hardRoundCap ?? 25}) reached with equal Vessel HP.`
        : endCheck.winnerId === playerIdCheck
          ? `Victory at Round Cap (${cfg.hardRoundCap ?? 25}) — higher Vessel HP!`
          : `Defeat at Round Cap (${cfg.hardRoundCap ?? 25}) — lower Vessel HP.`;
    }
    if (endCheck.reason === 'DRAW' || (endCheck.reason === 'HP_ZERO' && endCheck.isDraw)) {
      return 'Draw — Double KO with equal Palace HP.';
    }
    return endCheck.winnerId === playerIdCheck ? 'Opponent Palace HP reached 0!' : 'Palace HP reached 0.';
  };
  const endReasonTextA = formatEndReasonText(pAId);
  const endReasonTextB = formatEndReasonText(pBId);

  resA.nextDuel = {
    ...resA.nextDuel,
    unlimitedTurns: cfg.hardRoundCapEnabled === false,
    playerHp: canonicalAHp,
    opponentHp: canonicalBHp,
    playerRawHp: rawAHp,
    opponentRawHp: rawBHp,
    consecutiveStalemateRounds: meta.consecutiveStalemateRounds,
    phase: endCheck.ended ? 'DUEL_END' : 'PLANNING',
    winner: endCheck.ended
      ? endCheck.winnerId === pAId
        ? 'PLAYER'
        : endCheck.winnerId === pBId
          ? 'OPPONENT'
          : 'DRAW'
      : null,
    ...(endCheck.ended && endCheck.reason ? { matchEndReason: endCheck.reason } : {}),
    ...(endCheck.isDraw ? { coresReward: 0, rpReward: cfg.drawRpDelta ?? 0 } : {}),
    ...(endReasonTextA ? { defeatReason: endReasonTextA } : {}),
  };
  resB.nextDuel = {
    ...resB.nextDuel,
    unlimitedTurns: cfg.hardRoundCapEnabled === false,
    playerHp: canonicalBHp,
    opponentHp: canonicalAHp,
    playerRawHp: rawBHp,
    opponentRawHp: rawAHp,
    consecutiveStalemateRounds: meta.consecutiveStalemateRounds,
    phase: endCheck.ended ? 'DUEL_END' : 'PLANNING',
    winner: endCheck.ended
      ? endCheck.winnerId === pBId
        ? 'PLAYER'
        : endCheck.winnerId === pAId
          ? 'OPPONENT'
          : 'DRAW'
      : null,
    ...(endCheck.ended && endCheck.reason ? { matchEndReason: endCheck.reason } : {}),
    ...(endCheck.isDraw ? { coresReward: 0, rpReward: cfg.drawRpDelta ?? 0 } : {}),
    ...(endReasonTextB ? { defeatReason: endReasonTextB } : {}),
  };

  const nowIso = new Date(nowMs).toISOString();
  const clashStartAt = nowMs;
  meta.clashStartAt = clashStartAt;
  meta.duels_by_player[pAId] = resA.nextDuel;
  meta.duels_by_player[pBId] = resB.nextDuel;
  meta.last_clash_by_player = {
    [pAId]: resA.clashedDuel,
    [pBId]: resB.clashedDuel,
  };
  battle.duel_state = resA.nextDuel;
  battle.resolved_state = resA.clashedDuel;
  battle.updated_at = nowIso;

  const activatedA = meta.activatedSkillsThisPhase[pAId] ?? [];
  const activatedB = meta.activatedSkillsThisPhase[pBId] ?? [];
  const outcomeHash = computeOutcomeHash(resA.nextDuel, battle.seed, battle.nonce);

  let settleA: { updatedPlayer: PlayerState; coresDelta: number; rpDelta: number } = {
    updatedPlayer: clientA,
    coresDelta: 0,
    rpDelta: 0,
  };
  let settleB: { updatedPlayer: PlayerState; coresDelta: number; rpDelta: number } = {
    updatedPlayer: clientB,
    coresDelta: 0,
    rpDelta: 0,
  };

  if (endCheck.ended) {
    meta.turnStage = 'FINISHED';
    meta.endReason = endCheck.reason;
    meta.activationDeadline = null;
    meta.battleDeclareDeadline = null;
    meta.firstDeadline = null;
    meta.secondDeadline = null;
    battle.status = 'FINISHED';
    battle.outcome_hash = outcomeHash;
    battle.used_outcome_hashes.push(outcomeHash);
    settleA = persistEndOfDuelForPlayer(
      db,
      pAId,
      battle.battle_id,
      resA.nextDuel,
      endCheck.winnerId === pAId,
      endCheck.isDraw,
      nowIso,
    );
    settleB = persistEndOfDuelForPlayer(
      db,
      pBId,
      battle.battle_id,
      resB.nextDuel,
      endCheck.winnerId === pBId,
      endCheck.isDraw,
      nowIso,
    );
  }

  setPvpMeta(battle, meta);
  const supplyUpdates = buildSupplyUpdatesForPlayers(db, [pAId, pBId]);
  const revealDurationMs = Math.max(1_500, Math.min(3_000, Math.round(cfg.revealDurationMs ?? WS_CONSTANTS.CLASH_ANIM_MS)));
  const activationMs = Math.max(5_000, (cfg.activationTimerSeconds ?? 20) * 1000);
  const nextCountdown = endCheck.ended
    ? nowMs
    : clashStartAt + revealDurationMs + activationMs;
  const matchEndPayload = endCheck.ended
    ? {
        reason: endCheck.reason,
        winnerId: endCheck.winnerId,
        isDraw: endCheck.isDraw,
        rawHpComparison: {
          [pAId]: rawAHp,
          [pBId]: rawBHp,
          decidedByRawHp: canonicalAHp <= 0 && canonicalBHp <= 0 && rawAHp !== rawBHp && cfg.compareRawHpOnMutualZero !== false,
        },
      }
    : null;

  const outbound: WsOutboundEnvelope[] = [
    {
      targetPlayerId: pAId,
      event: {
        type: 'clash_resolved',
        battleId: battle.battle_id,
        phaseNumber: currentPhase,
        turn: resA.clashedDuel.turn,
        clashStartAt,
        revealDurationMs,
        rawHpBefore: { [pAId]: rawHpBeforeA, [pBId]: rawHpBeforeB },
        rawHpAfter: { [pAId]: rawAHp, [pBId]: rawBHp },
        displayHp: { [pAId]: canonicalAHp, [pBId]: canonicalBHp },
        snapshotUsed: resA.clashedDuel.lastClash?.snapshotUsed ?? null,
        destroyed: resA.clashedDuel.lastClash?.destroyed ?? [],
        clashedDuel: resA.clashedDuel,
        nextDuel: sanitizeDuelForClient(resA.nextDuel),
        revealedPlayerFormation: resA.clashedDuel.lastClash?.playerFormation ?? null,
        revealedOpponentFormation: resA.clashedDuel.lastClash?.opponentFormation ?? null,
        revealedPlayerPairing: pairingA,
        revealedOpponentPairing: pairingB,
        playerRoundPenaltyHp: penaltyA,
        opponentRoundPenaltyHp: penaltyB,
        activatedSkillsPlayer: activatedA,
        activatedSkillsOpponent: activatedB,
        damageMath: resA.clashedDuel.lastClash ?? null,
        player: settleA.updatedPlayer,
        countdownEndsAt: nextCountdown,
        rewardsBlocked: false,
        supplyUpdates,
        battleEnded: endCheck.ended,
        endReason: endCheck.reason,
        matchEnd: matchEndPayload,
        outcomeHash,
        serverNowMs: nowMs,
      },
    },
    {
      targetPlayerId: pBId,
      event: {
        type: 'clash_resolved',
        battleId: battle.battle_id,
        phaseNumber: currentPhase,
        turn: resB.clashedDuel.turn,
        clashStartAt,
        revealDurationMs,
        rawHpBefore: { [pAId]: rawHpBeforeA, [pBId]: rawHpBeforeB },
        rawHpAfter: { [pAId]: rawAHp, [pBId]: rawBHp },
        displayHp: { [pAId]: canonicalAHp, [pBId]: canonicalBHp },
        snapshotUsed: resB.clashedDuel.lastClash?.snapshotUsed ?? null,
        destroyed: resB.clashedDuel.lastClash?.destroyed ?? [],
        clashedDuel: resB.clashedDuel,
        nextDuel: sanitizeDuelForClient(resB.nextDuel),
        revealedPlayerFormation: resB.clashedDuel.lastClash?.playerFormation ?? null,
        revealedOpponentFormation: resB.clashedDuel.lastClash?.opponentFormation ?? null,
        revealedPlayerPairing: pairingB,
        revealedOpponentPairing: pairingA,
        playerRoundPenaltyHp: penaltyB,
        opponentRoundPenaltyHp: penaltyA,
        activatedSkillsPlayer: activatedB,
        activatedSkillsOpponent: activatedA,
        damageMath: resB.clashedDuel.lastClash ?? null,
        player: settleB.updatedPlayer,
        countdownEndsAt: nextCountdown,
        rewardsBlocked: false,
        supplyUpdates,
        battleEnded: endCheck.ended,
        endReason: endCheck.reason,
        matchEnd: matchEndPayload,
        outcomeHash,
        serverNowMs: nowMs,
      },
    },
  ];

  if (endCheck.ended) {
    const finalStats = {
      phaseNumber: currentPhase,
      playerHpById: { [pAId]: canonicalAHp, [pBId]: canonicalBHp },
      graveyardCountById: {
        [pAId]: resA.nextDuel.playerGraveyard.length,
        [pBId]: resB.nextDuel.playerGraveyard.length,
      },
    };
    outbound.push(
      {
        targetPlayerId: pAId,
        event: {
          type: 'supply_updated',
          battleId: battle.battle_id,
          updates: supplyUpdates,
        },
      },
      {
        targetPlayerId: pBId,
        event: {
          type: 'supply_updated',
          battleId: battle.battle_id,
          updates: supplyUpdates,
        },
      },
      {
        targetPlayerId: pAId,
        event: {
          type: 'battle_end',
          battleId: battle.battle_id,
          reason: endCheck.reason,
          winnerId: endCheck.winnerId,
          loserId: endCheck.loserId,
          winner: endCheck.winnerId === pAId ? 'PLAYER' : endCheck.winnerId === pBId ? 'OPPONENT' : 'DRAW',
          isDraw: endCheck.isDraw,
          phaseNumber: currentPhase,
          finalStats,
          rpDelta: settleA.rpDelta,
          coresDelta: settleA.coresDelta,
          supplyUpdates,
          graveyardPlayer: resA.nextDuel.playerGraveyard,
          graveyardOpponent: resB.nextDuel.playerGraveyard,
          outcomeHash,
          nextDuel: resA.nextDuel,
          player: settleA.updatedPlayer,
          serverNowMs: nowMs,
        },
      },
      {
        targetPlayerId: pBId,
        event: {
          type: 'battle_end',
          battleId: battle.battle_id,
          reason: endCheck.reason,
          winnerId: endCheck.winnerId,
          loserId: endCheck.loserId,
          winner: endCheck.winnerId === pBId ? 'PLAYER' : endCheck.winnerId === pAId ? 'OPPONENT' : 'DRAW',
          isDraw: endCheck.isDraw,
          phaseNumber: currentPhase,
          finalStats,
          rpDelta: settleB.rpDelta,
          coresDelta: settleB.coresDelta,
          supplyUpdates,
          graveyardPlayer: resB.nextDuel.playerGraveyard,
          graveyardOpponent: resA.nextDuel.playerGraveyard,
          outcomeHash,
          nextDuel: resB.nextDuel,
          player: settleB.updatedPlayer,
          serverNowMs: nowMs,
        },
      },
    );
    return { outbound, nextTimer: null, clearTimer: true };
  }

  // Advance directly to Round N+1 ACTIVATION
  const nextPhase = transitionToPhaseStart(
    db,
    battle,
    meta,
    currentPhase + 1,
    clashStartAt + revealDurationMs,
    nowMs,
  );
  outbound.push(...nextPhase.outbound);
  return { outbound, nextTimer: nextPhase.timer, clearTimer: false };
}

function transitionActivationToBattleDeclaration(
  db: DatabaseState,
  battle: BattleRecord,
  meta: PvpBattleMeta,
  nowMs: number,
): { outbound: WsOutboundEnvelope[]; nextTimer: WsTurnTimerSchedule | null; clearTimer: boolean } {
  const cfg = getBattleConfigSnapshot(battle, meta);
  const defaultPairing = getDefaultPairing(cfg);
  const pAId = meta.player_a_id;
  const pBId = meta.player_b_id;
  const duelA = meta.duels_by_player[pAId]!;
  const duelB = meta.duels_by_player[pBId]!;

  const frontA = getLivingFrontCount(duelA);
  const frontB = getLivingFrontCount(duelB);

  meta.firstFormation = { ...(meta.slots_by_player[pAId] ?? {}) };
  meta.firstLockedAt = nowMs;

  // Auto-skip Stage 2 cleanly when NEITHER player has any surviving front cards
  if (frontA.frontCount === 0 && frontB.frontCount === 0) {
    meta.pairingByPlayer[pAId] = defaultPairing;
    meta.pairingByPlayer[pBId] = defaultPairing;
    meta.pairingLockedByPlayer[pAId] = true;
    meta.pairingLockedByPlayer[pBId] = true;
    meta.locked_by_player = { [pAId]: true, [pBId]: true };
    return resolveSharedPvpClash(db, battle, meta, nowMs);
  }

  const declareMs = Math.max(4_000, (cfg.battleDeclareTimerSeconds ?? 10) * 1000);
  const battleDeclareDeadline = nowMs + declareMs;
  meta.turnStage = 'BATTLE_DECLARATION';
  meta.battleDeclareDeadline = battleDeclareDeadline;
  meta.secondDeadline = battleDeclareDeadline;
  meta.countdown_ends_at = battleDeclareDeadline;

  // Silently auto-lock a player with 0 living front cards (no penalty)
  const autoLockA = frontA.frontCount === 0;
  const autoLockB = frontB.frontCount === 0;
  meta.pairingByPlayer[pAId] = meta.pairingByPlayer[pAId] ?? defaultPairing;
  meta.pairingByPlayer[pBId] = meta.pairingByPlayer[pBId] ?? defaultPairing;
  meta.pairingLockedByPlayer = {
    [pAId]: autoLockA,
    [pBId]: autoLockB,
  };
  meta.locked_by_player = {
    [pAId]: autoLockA,
    [pBId]: autoLockB,
  };

  setPvpMeta(battle, meta);
  battle.updated_at = new Date(nowMs).toISOString();

  const basePayload = {
    battleId: battle.battle_id,
    phaseNumber: meta.phaseNumber,
    turnStage: 'BATTLE_DECLARATION' as const,
    firstLockedAt: nowMs,
    activationDeadline: meta.activationDeadline,
    battleDeclareDeadline,
    firstDeadline: meta.activationDeadline,
    secondDeadline: battleDeclareDeadline,
    countdownEndsAt: battleDeclareDeadline,
    clashStartAt: meta.clashStartAt ?? null,
    simultaneous: true,
    serverNowMs: nowMs,
  };

  const outbound: WsOutboundEnvelope[] = [
    {
      targetPlayerId: pAId,
      event: {
        type: 'phase_start',
        ...basePayload,
        selfLocked: autoLockA,
        opponentLocked: autoLockB,
        frontCount: frontA.frontCount,
      },
    },
    {
      targetPlayerId: pBId,
      event: {
        type: 'phase_start',
        ...basePayload,
        selfLocked: autoLockB,
        opponentLocked: autoLockA,
        frontCount: frontB.frontCount,
      },
    },
    {
      targetPlayerId: pAId,
      event: {
        type: 'stage_change',
        ...basePayload,
        selfLocked: autoLockA,
        opponentLocked: autoLockB,
      },
    },
    {
      targetPlayerId: pBId,
      event: {
        type: 'stage_change',
        ...basePayload,
        selfLocked: autoLockB,
        opponentLocked: autoLockA,
      },
    },
  ];

  return {
    outbound,
    nextTimer: {
      battleId: battle.battle_id,
      stage: 'BATTLE_DECLARATION',
      deadlineMs: battleDeclareDeadline,
      phaseNumber: meta.phaseNumber,
    },
    clearTimer: false,
  };
}

export function buildWsBattleSnapshotForPlayer(
  db: DatabaseState,
  battle: BattleRecord,
  playerId: string,
  nowMs = Date.now(),
): WsOutgoingEvent {
  const meta = getPvpMeta(battle);
  if (meta) {
    const oppId = getOpponentId(meta, playerId);
    const myDuel = meta.duels_by_player[playerId] ?? battle.duel_state;
    const oppSlots = meta.slots_by_player[oppId];
    const oppSummary = getAssignedRoleSummary(oppSlots);
    const slotStateByPlayer = buildSanitizedSlotStateMap(meta);
    const activeDeadline =
      meta.turnStage === 'ACTIVATION' || meta.turnStage === 'FIRST_PLAYER_TURN'
        ? meta.activationDeadline ?? meta.firstDeadline
        : meta.turnStage === 'BATTLE_DECLARATION' || meta.turnStage === 'SECOND_PLAYER_TURN'
          ? meta.battleDeclareDeadline ?? meta.secondDeadline
          : meta.turnStage === 'CLASH_REVEAL'
            ? meta.clash_reveal_ends_at
            : meta.countdown_ends_at;
    const oppDisconnected = Boolean(meta.disconnected_at[oppId]);
    const oppRetryAttempt = meta.reconnect_attempt?.[oppId] ?? 0;
    const isPaused = Boolean(meta.paused_by_player);
    const revealOppPairing =
      battle.status === 'FINISHED' || meta.turnStage === 'CLASH_ANIM' || meta.turnStage === 'FINISHED';
    return {
      type: 'state_update',
      battleId: battle.battle_id,
      phase: battle.status === 'FINISHED' ? 'DUEL_END' : myDuel.phase,
      phaseNumber: meta.phaseNumber,
      turn: myDuel.turn,
      turnStage: battle.status === 'FINISHED' ? 'FINISHED' : meta.turnStage,
      simultaneous: true,
      firstPlayerId: meta.firstPlayerId,
      firstPlayerName: db.players[meta.firstPlayerId]?.username ?? 'Commander',
      secondPlayerId: meta.secondPlayerId,
      firstLockedAt: meta.firstLockedAt,
      firstDeadline: meta.activationDeadline ?? meta.firstDeadline,
      secondDeadline: meta.battleDeclareDeadline ?? meta.secondDeadline,
      activationDeadline: meta.activationDeadline ?? meta.firstDeadline ?? null,
      battleDeclareDeadline: meta.battleDeclareDeadline ?? meta.secondDeadline ?? null,
      clashStartAt: meta.clashStartAt ?? null,
      clashRevealStartAt: meta.clash_reveal_start_at ?? null,
      clashRevealDeadline: meta.clash_reveal_ends_at,
      battleStartAt: meta.battle_start_at ?? null,
      countdownEndsAt: activeDeadline ?? meta.countdown_ends_at,
      opponentAssignedCount: oppSummary.opponentAssignedCount,
      opponentAssignedRoles: oppSummary.opponentAssignedRoles,
      opponentLocked: Boolean(meta.locked_by_player[oppId]),
      selfLocked: Boolean(meta.locked_by_player[playerId]),
      selfActivationLocked: Boolean(meta.activationLockedByPlayer?.[playerId]),
      opponentActivationLocked: Boolean(meta.activationLockedByPlayer?.[oppId]),
      selfPairingLocked: Boolean(meta.pairingLockedByPlayer?.[playerId]),
      opponentPairingLocked: Boolean(meta.pairingLockedByPlayer?.[oppId]),
      selfPairing: meta.pairingByPlayer?.[playerId] ?? myDuel.playerPairing ?? 'ALIGNED',
      ...(revealOppPairing ? { opponentPairing: meta.pairingByPlayer?.[oppId] ?? 'ALIGNED' } : {}),
      selfMageTarget: meta.mageTargetByPlayer?.[playerId] ?? myDuel.playerMageTarget ?? 'ALL',
      selfFrontTargets: meta.frontTargetsByPlayer?.[playerId] ?? myDuel.playerFrontTargets ?? {},
      roundPenaltyHpByPlayer: { ...(meta.roundPenaltyHpByPlayer ?? {}) },
      pendingPenaltyEvents: [...(meta.pendingPenaltyEvents ?? [])],
      balanceConfigSnapshot: meta.balanceConfigSnapshot,
      opponentDisconnected: oppDisconnected,
      paused: isPaused,
      pausedRemainingMs: meta.paused_remaining_ms ?? null,
      reconnectAttempt: oppRetryAttempt,
      maxRetries: WS_CONSTANTS.MAX_RECONNECT_RETRIES,
      nextRetryAt: meta.next_retry_at?.[oppId] ?? null,
      disconnectGraceEndsAt: meta.disconnect_grace_ends_at[oppId] ?? null,
      slotStateByPlayer,
      opponentSlotState: slotStateByPlayer[oppId],
      opponentMoveSeq: meta.moveSeqByPlayer[oppId] ?? 0,
      endReason: meta.endReason,
      duel: sanitizeDuelForClient(myDuel),
      isPvp: true,
      serverNowMs: nowMs,
      updatedAt: battle.updated_at,
    };
  }
  const cfg = getBattleConfigSnapshot(battle);
  return {
    type: 'state_update',
    battleId: battle.battle_id,
    phase: battle.status === 'FINISHED' ? 'DUEL_END' : battle.duel_state.phase,
    phaseNumber: battle.duel_state.turn,
    turn: battle.duel_state.turn,
    turnStage: battle.status === 'FINISHED' ? 'FINISHED' : 'ACTIVATION',
    simultaneous: false,
    activationDeadline: nowMs + Math.max(5_000, (cfg.activationTimerSeconds ?? 20) * 1000),
    countdownEndsAt: nowMs + Math.max(5_000, (cfg.activationTimerSeconds ?? 20) * 1000),
    selfPairing: battle.duel_state.playerPairing ?? 'ALIGNED',
    selfMageTarget: battle.duel_state.playerMageTarget ?? 'ALL',
    balanceConfigSnapshot: cfg,
    opponentAssignedCount: 0,
    opponentAssignedRoles: [],
    opponentLocked: false,
    opponentDisconnected: false,
    disconnectGraceEndsAt: null,
    duel: sanitizeDuelForClient(battle.duel_state),
    isPvp: false,
    serverNowMs: nowMs,
    updatedAt: battle.updated_at,
  };
}

/**
 * Server-side timeout handler for Palace-Openings 3-stage PvP:
 *  - Stage 1 (ACTIVATION, 20s): blind best-effort legal auto-fill + -3 Player HP (unless no placeable hand cards).
 *  - Stage 2 (BATTLE_DECLARATION, 10s): default ALIGNED + -3 Player HP (capped at maxPenaltyHpPerRound = 3 per round).
 */
export function handleWsTurnTimeout(
  db: DatabaseState,
  battleId: string,
  expectedStage: WsTimerStage,
  expectedPhase: number,
  nowMs = Date.now(),
): WsActionResult {
  hydrateDbDefaults(db);
  const battle = db.battles[battleId];
  if (!battle || battle.status === 'FINISHED' || battle.status === 'CANCELLED') {
    return { ok: true, outbound: [], clearTurnTimerBattleId: battleId };
  }
  const meta = getPvpMeta(battle);
  if (!meta) return { ok: true, outbound: [], clearTurnTimerBattleId: battleId };

  if (expectedStage === 'CLASH_REVEAL' && meta.turnStage === 'CLASH_REVEAL') {
    const started = transitionToPhaseStart(db, battle, meta, 1, nowMs, nowMs);
    return {
      ok: true,
      battleId,
      outbound: started.outbound,
      scheduleTurnTimer: started.timer,
    };
  }

  const stageMatches =
    meta.turnStage === expectedStage ||
    (expectedStage === 'FIRST_PLAYER_TURN' && meta.turnStage === 'ACTIVATION') ||
    (expectedStage === 'SECOND_PLAYER_TURN' && meta.turnStage === 'BATTLE_DECLARATION');
  if (meta.phaseNumber !== expectedPhase || !stageMatches) {
    return { ok: true, outbound: [] };
  }

  const cfg = getBattleConfigSnapshot(battle, meta);
  const mageSupportOnly = cfg.mageSupportOnly !== false;
  const maxPenaltyCap = Math.max(
    0,
    cfg.maxPenaltyHpPerRound !== undefined && cfg.maxPenaltyHpPerRound !== 3 && (cfg.perRoundPenaltyCap === undefined || cfg.perRoundPenaltyCap === 3)
      ? cfg.maxPenaltyHpPerRound
      : (cfg.perRoundPenaltyCap ?? cfg.maxPenaltyHpPerRound ?? 3),
  );
  const stage1Penalty = Math.max(0, cfg.timeoutPenaltyHp ?? 3);
  const stage2Penalty = Math.max(0, cfg.stage2TimeoutPenalty ?? 1);
  const exemptNoCards = cfg.exemptTimeoutPenaltyIfNoCards !== false;
  if (!meta.pendingPenaltyEvents) meta.pendingPenaltyEvents = [];

  if (meta.turnStage === 'ACTIVATION' || meta.turnStage === 'FIRST_PLAYER_TURN') {
    const outbound: WsOutboundEnvelope[] = [];
    for (const pid of [meta.player_a_id, meta.player_b_id]) {
      if (meta.activationLockedByPlayer?.[pid]) continue;
      const oppId = getOpponentId(meta, pid);
      const prevSlots = { ...(meta.slots_by_player[pid] ?? {}) };
      const duel = meta.duels_by_player[pid]!;
      const applied = applyRequestedFormationSlots(duel, prevSlots);
      const hadPlaceable = hasPlaceableHandCards(applied.nextState, mageSupportOnly);

      if (hadPlaceable) {
        const autoFilled = autoAssignTimeoutFormation(
          applied.nextState,
          battle.seed,
          `${battle.nonce}:auto1:${pid}:${meta.phaseNumber}`,
        );
        const nextSlots: Partial<Record<RoleSlot, string | null>> = {
          WARRIOR: autoFilled.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: autoFilled.playerSlots.SENTINEL?.id ?? null,
          MAGE: autoFilled.playerSlots.MAGE?.id ?? null,
        };
        const moveEvents = emitSlotDiffMoves(battle, meta, pid, prevSlots, nextSlots);
        meta.slots_by_player[pid] = nextSlots;
        meta.autoAssignedByPlayer[pid] = true;

        const usedPenalty = meta.roundPenaltyHpByPlayer?.[pid] ?? 0;
        const penaltyAmt = Math.min(stage1Penalty, Math.max(0, maxPenaltyCap - usedPenalty));
        const nextTotal = usedPenalty + penaltyAmt;
        const rawAfter = (autoFilled.playerRawHp ?? autoFilled.playerHp) - penaltyAmt;
        const nextHp = Math.max(0, autoFilled.playerHp - penaltyAmt);
        meta.duels_by_player[pid] = {
          ...autoFilled,
          playerHp: nextHp,
          playerRawHp: rawAfter,
          playerRoundPenaltyHp: nextTotal,
        };
        meta.duels_by_player[oppId] = {
          ...meta.duels_by_player[oppId]!,
          opponentHp: nextHp,
          opponentRawHp: rawAfter,
          opponentRoundPenaltyHp: nextTotal,
        };
        meta.roundPenaltyHpByPlayer[pid] = nextTotal;

        outbound.push(...moveEvents);
        const autoEv: WsOutgoingEvent = {
          type: 'turn_timeout_autoassigned',
          battleId,
          phaseNumber: meta.phaseNumber,
          playerId: pid,
          stage: 'ACTIVATION',
          assignedCount: getAssignedRoleSummary(nextSlots).opponentAssignedCount,
          penaltyApplied: penaltyAmt,
          serverNowMs: nowMs,
        };
        outbound.push({ targetPlayerId: pid, event: autoEv }, { targetPlayerId: oppId, event: autoEv });

        if (penaltyAmt > 0) {
          const penEv: WsOutgoingEvent = {
            type: 'penalty_applied',
            battleId,
            phaseNumber: meta.phaseNumber,
            stage: 'ACTIVATION',
            playerId: pid,
            victimId: pid,
            penaltyApplied: penaltyAmt,
            amount: penaltyAmt,
            breakdown: {
              stage1: penaltyAmt,
              stage2: 0,
              appliedThisStage: penaltyAmt,
              roundUsedBefore: usedPenalty,
            },
            total: nextTotal,
            cap: maxPenaltyCap,
            reason: 'Activation stage timeout',
            publicNotice: `Opponent missed stage −${penaltyAmt} HP`,
            selfNotice: `Stage timeout: −${penaltyAmt} Player HP`,
            hpAfter: nextHp,
            serverNowMs: nowMs,
          };
          meta.pendingPenaltyEvents.push(penEv);
          outbound.push({ targetPlayerId: pid, event: penEv }, { targetPlayerId: oppId, event: penEv });
        }
      } else {
        meta.duels_by_player[pid] = applied.nextState;
        if (!exemptNoCards && stage1Penalty > 0) {
          const usedPenalty = meta.roundPenaltyHpByPlayer?.[pid] ?? 0;
          const penaltyAmt = Math.min(stage1Penalty, Math.max(0, maxPenaltyCap - usedPenalty));
          if (penaltyAmt > 0) {
            const nextTotal = usedPenalty + penaltyAmt;
            const rawAfter = (applied.nextState.playerRawHp ?? applied.nextState.playerHp) - penaltyAmt;
            const nextHp = Math.max(0, applied.nextState.playerHp - penaltyAmt);
            meta.duels_by_player[pid] = {
              ...applied.nextState,
              playerHp: nextHp,
              playerRawHp: rawAfter,
              playerRoundPenaltyHp: nextTotal,
            };
            meta.duels_by_player[oppId] = {
              ...meta.duels_by_player[oppId]!,
              opponentHp: nextHp,
              opponentRawHp: rawAfter,
              opponentRoundPenaltyHp: nextTotal,
            };
            meta.roundPenaltyHpByPlayer[pid] = nextTotal;
            const penEv: WsOutgoingEvent = {
              type: 'penalty_applied',
              battleId,
              phaseNumber: meta.phaseNumber,
              stage: 'ACTIVATION',
              playerId: pid,
              victimId: pid,
              penaltyApplied: penaltyAmt,
              amount: penaltyAmt,
              breakdown: {
                stage1: penaltyAmt,
                stage2: 0,
                appliedThisStage: penaltyAmt,
                roundUsedBefore: usedPenalty,
              },
              total: nextTotal,
              cap: maxPenaltyCap,
              reason: 'Activation stage timeout',
              publicNotice: `Opponent missed stage −${penaltyAmt} HP`,
              selfNotice: `Stage timeout: −${penaltyAmt} Player HP`,
              hpAfter: nextHp,
              serverNowMs: nowMs,
            };
            meta.pendingPenaltyEvents.push(penEv);
            outbound.push({ targetPlayerId: pid, event: penEv }, { targetPlayerId: oppId, event: penEv });
          }
        }
      }

      meta.activationLockedByPlayer[pid] = true;
      meta.locked_by_player[pid] = true;
    }

    // Check if any player hit 0 HP from stage timeout penalty
    if (
      meta.duels_by_player[meta.player_a_id]!.playerHp <= 0 ||
      meta.duels_by_player[meta.player_b_id]!.playerHp <= 0
    ) {
      const endEvents = settlePenaltyHpZeroEnd(db, battle, meta, nowMs);
      return {
        ok: true,
        battleId,
        outbound: [...outbound, ...endEvents],
        clearTurnTimerBattleId: battleId,
      };
    }

    const stage2 = transitionActivationToBattleDeclaration(db, battle, meta, nowMs);
    return {
      ok: true,
      battleId,
      outbound: [...outbound, ...stage2.outbound],
      scheduleTurnTimer: stage2.nextTimer,
      clearTurnTimerBattleId: stage2.clearTimer ? battleId : undefined,
    };
  }

  if (meta.turnStage === 'BATTLE_DECLARATION' || meta.turnStage === 'SECOND_PLAYER_TURN') {
    const outbound: WsOutboundEnvelope[] = [];
    const defaultPairing = getDefaultPairing(cfg);
    for (const pid of [meta.player_a_id, meta.player_b_id]) {
      if (meta.pairingLockedByPlayer?.[pid]) continue;
      const oppId = getOpponentId(meta, pid);
      const duel = meta.duels_by_player[pid]!;
      const oppDuel = meta.duels_by_player[oppId];
      const front = getLivingFrontCount(duel);

      if (front.frontCount === 1) {
        // Fix 4: Single living front card targets enemy opening with higher DEF (tie-break Enemy Left) secretly until reveal
        const enemyLeftDef =
          oppDuel?.playerSlots.WARRIOR && !oppDuel.playerSlots.WARRIOR.defeated && oppDuel.playerSlots.WARRIOR.currentHp > 0
            ? oppDuel.playerSlots.WARRIOR.def
            : 0;
        const enemyRightDef =
          oppDuel?.playerSlots.SENTINEL && !oppDuel.playerSlots.SENTINEL.defeated && oppDuel.playerSlots.SENTINEL.currentHp > 0
            ? oppDuel.playerSlots.SENTINEL.def
            : 0;
        meta.pairingByPlayer[pid] = enemyRightDef > enemyLeftDef ? 'SINGLE_RIGHT' : 'SINGLE_LEFT';
      } else {
        meta.pairingByPlayer[pid] = meta.pairingByPlayer[pid] ?? defaultPairing;
      }

      if (front.frontCount > 0 && stage2Penalty > 0) {
        const usedPenalty = meta.roundPenaltyHpByPlayer?.[pid] ?? 0;
        const penaltyAmt = Math.min(stage2Penalty, Math.max(0, maxPenaltyCap - usedPenalty));
        if (penaltyAmt > 0) {
          const nextTotal = usedPenalty + penaltyAmt;
          const rawAfter = (duel.playerRawHp ?? duel.playerHp) - penaltyAmt;
          const nextHp = Math.max(0, duel.playerHp - penaltyAmt);
          meta.duels_by_player[pid] = {
            ...duel,
            playerHp: nextHp,
            playerRawHp: rawAfter,
            playerRoundPenaltyHp: nextTotal,
          };
          meta.duels_by_player[oppId] = {
            ...meta.duels_by_player[oppId]!,
            opponentHp: nextHp,
            opponentRawHp: rawAfter,
            opponentRoundPenaltyHp: nextTotal,
          };
          meta.roundPenaltyHpByPlayer[pid] = nextTotal;

          const penEv: WsOutgoingEvent = {
            type: 'penalty_applied',
            battleId,
            phaseNumber: meta.phaseNumber,
            stage: 'BATTLE_DECLARATION',
            playerId: pid,
            victimId: pid,
            penaltyApplied: penaltyAmt,
            amount: penaltyAmt,
            breakdown: {
              stage1: usedPenalty,
              stage2: stage2Penalty,
              appliedThisStage: penaltyAmt,
              roundUsedBefore: usedPenalty,
            },
            total: nextTotal,
            cap: maxPenaltyCap,
            reason: 'Battle Declaration stage timeout',
            publicNotice: `Opponent missed stage −${penaltyAmt} HP`,
            selfNotice: `Stage timeout: −${penaltyAmt} Player HP`,
            hpAfter: nextHp,
            serverNowMs: nowMs,
          };
          meta.pendingPenaltyEvents.push(penEv);
          outbound.push({ targetPlayerId: pid, event: penEv }, { targetPlayerId: oppId, event: penEv });
        }
      }
      meta.pairingLockedByPlayer[pid] = true;
      meta.locked_by_player[pid] = true;
    }

    if (
      meta.duels_by_player[meta.player_a_id]!.playerHp <= 0 ||
      meta.duels_by_player[meta.player_b_id]!.playerHp <= 0
    ) {
      const endEvents = settlePenaltyHpZeroEnd(db, battle, meta, nowMs);
      return {
        ok: true,
        battleId,
        outbound: [...outbound, ...endEvents],
        clearTurnTimerBattleId: battleId,
      };
    }

    const resolved = resolveSharedPvpClash(db, battle, meta, nowMs);
    return {
      ok: true,
      battleId,
      outbound: [...outbound, ...resolved.outbound],
      scheduleTurnTimer: resolved.nextTimer,
      clearTurnTimerBattleId: resolved.clearTimer ? battleId : undefined,
    };
  }

  return { ok: true, outbound: [] };
}

function settleOpponentDisconnectForfeit(
  db: DatabaseState,
  battle: BattleRecord,
  meta: PvpBattleMeta,
  winnerId: string,
  loserId: string,
  nowMs: number,
): WsOutboundEnvelope[] {
  const nowIso = new Date(nowMs).toISOString();
  const winnerDuel: ColiseumDuelState = {
    ...meta.duels_by_player[winnerId]!,
    phase: 'DUEL_END',
    winner: 'PLAYER',
    opponentHp: 0,
    defeatReason: 'Victory — opponent failed to reconnect after 5 attempts.',
  };
  const loserDuel: ColiseumDuelState = {
    ...meta.duels_by_player[loserId]!,
    phase: 'DUEL_END',
    winner: 'OPPONENT',
    playerHp: 0,
    defeatReason: 'Defeat — disconnected and failed all 5 reconnect attempts.',
  };
  meta.duels_by_player[winnerId] = winnerDuel;
  meta.duels_by_player[loserId] = loserDuel;
  meta.turnStage = 'FINISHED';
  meta.endReason = 'OPPONENT_DISCONNECTED';
  meta.paused_stage = null;
  meta.paused_remaining_ms = null;
  meta.paused_by_player = null;
  meta.firstDeadline = null;
  meta.secondDeadline = null;
  const outcomeHash = computeOutcomeHash(winnerDuel, battle.seed, battle.nonce);
  battle.status = 'FINISHED';
  battle.outcome_hash = outcomeHash;
  battle.used_outcome_hashes.push(outcomeHash);
  battle.updated_at = nowIso;
  setPvpMeta(battle, meta);

  // Winner incurs NO supply loss on opponent disconnect forfeit
  const settleWinner = persistEndOfDuelForPlayer(db, winnerId, battle.battle_id, winnerDuel, true, false, nowIso);
  const settleLoser = persistEndOfDuelForPlayer(db, loserId, battle.battle_id, loserDuel, false, false, nowIso);
  const supplyUpdates = buildSupplyUpdatesForPlayers(db, [loserId]);

  const finalStats = {
    phaseNumber: meta.phaseNumber,
    playerHpById: { [winnerId]: winnerDuel.playerHp, [loserId]: loserDuel.playerHp },
    graveyardCountById: {
      [winnerId]: winnerDuel.playerGraveyard.length,
      [loserId]: loserDuel.playerGraveyard.length,
    },
  };

  return [
    {
      targetPlayerId: winnerId,
      event: {
        type: 'battle_end',
        battleId: battle.battle_id,
        reason: 'OPPONENT_DISCONNECTED',
        winnerId,
        loserId,
        winner: 'PLAYER',
        isDraw: false,
        phaseNumber: meta.phaseNumber,
        finalStats,
        rpDelta: settleWinner.rpDelta,
        coresDelta: settleWinner.coresDelta,
        supplyUpdates,
        graveyardPlayer: winnerDuel.playerGraveyard,
        graveyardOpponent: loserDuel.playerGraveyard,
        outcomeHash,
        nextDuel: winnerDuel,
        player: settleWinner.updatedPlayer,
        forfeit: true,
        winnerNoSupplyLoss: true,
        message: 'Victory — opponent disconnected and failed all 5 reconnect retries.',
        serverNowMs: nowMs,
      },
    },
    {
      targetPlayerId: loserId,
      event: {
        type: 'battle_end',
        battleId: battle.battle_id,
        reason: 'OPPONENT_DISCONNECTED',
        winnerId,
        loserId,
        winner: 'OPPONENT',
        isDraw: false,
        phaseNumber: meta.phaseNumber,
        finalStats,
        rpDelta: settleLoser.rpDelta,
        coresDelta: settleLoser.coresDelta,
        supplyUpdates,
        graveyardPlayer: loserDuel.playerGraveyard,
        graveyardOpponent: winnerDuel.playerGraveyard,
        outcomeHash,
        nextDuel: loserDuel,
        player: settleLoser.updatedPlayer,
        forfeit: true,
        message: 'Defeat — you failed to reconnect within 5 retries.',
        serverNowMs: nowMs,
      },
    },
  ];
}

export function handleWsDisconnectForPlayer(
  db: DatabaseState,
  playerId: string,
  nowMs = Date.now(),
): {
  outbound: WsOutboundEnvelope[];
  clearTurnTimerBattleIds: string[];
  scheduleReconnectRetries: WsReconnectRetrySchedule[];
} {
  hydrateDbDefaults(db);
  const outbound: WsOutboundEnvelope[] = [];
  const clearTurnTimerBattleIds: string[] = [];
  const scheduleReconnectRetries: WsReconnectRetrySchedule[] = [];

  if (db.matchmaking_queue?.[playerId] && !db.matchmaking_queue[playerId]?.matched_battle_id) {
    delete db.matchmaking_queue[playerId];
  }

  for (const battle of Object.values(db.battles)) {
    if (battle.status === 'FINISHED' || battle.status === 'CANCELLED' || battle.status === 'FORCE_ENDED') {
      continue;
    }
    const meta = getPvpMeta(battle);
    if (!meta || (meta.player_a_id !== playerId && meta.player_b_id !== playerId)) continue;
    const oppId = getOpponentId(meta, playerId);

    const cfg = getBattleConfigSnapshot(battle, meta);
    // Pause active deadline so countdown never runs out unfairly during disconnect (when enabled)
    if (
      cfg.pauseTimerOnReconnect !== false &&
      !meta.paused_by_player &&
      (meta.turnStage === 'CLASH_REVEAL' ||
        meta.turnStage === 'ACTIVATION' ||
        meta.turnStage === 'BATTLE_DECLARATION' ||
        meta.turnStage === 'FIRST_PLAYER_TURN' ||
        meta.turnStage === 'SECOND_PLAYER_TURN')
    ) {
      const currentDeadline =
        meta.turnStage === 'CLASH_REVEAL'
          ? meta.clash_reveal_ends_at
          : meta.turnStage === 'ACTIVATION' || meta.turnStage === 'FIRST_PLAYER_TURN'
            ? (meta.activationDeadline ?? meta.firstDeadline)
            : (meta.battleDeclareDeadline ?? meta.secondDeadline);
      const fallbackRemaining =
        meta.turnStage === 'BATTLE_DECLARATION' || meta.turnStage === 'SECOND_PLAYER_TURN'
          ? Math.max(4_000, (cfg.battleDeclareTimerSeconds ?? 10) * 1000)
          : Math.max(5_000, (cfg.activationTimerSeconds ?? 20) * 1000);
      meta.paused_stage = meta.turnStage;
      meta.paused_remaining_ms = currentDeadline ? Math.max(1_000, currentDeadline - nowMs) : fallbackRemaining;
      meta.paused_by_player = playerId;
      clearTurnTimerBattleIds.push(battle.battle_id);
    }

    const totalGraceMs = WS_CONSTANTS.RECONNECT_BACKOFF_MS.reduce((acc, v) => acc + v, 0);
    const graceEndsAt = nowMs + totalGraceMs;
    const firstRetryDelay = WS_CONSTANTS.RECONNECT_BACKOFF_MS[0]!;
    const nextRetryAt = nowMs + firstRetryDelay;
    if (!meta.reconnect_attempt) meta.reconnect_attempt = { [meta.player_a_id]: 0, [meta.player_b_id]: 0 };
    if (!meta.next_retry_at) meta.next_retry_at = { [meta.player_a_id]: null, [meta.player_b_id]: null };
    meta.reconnect_attempt[playerId] = 1;
    meta.next_retry_at[playerId] = nextRetryAt;
    meta.disconnected_at[playerId] = nowMs;
    meta.disconnect_grace_ends_at[playerId] = graceEndsAt;
    setPvpMeta(battle, meta);
    battle.updated_at = new Date(nowMs).toISOString();

    scheduleReconnectRetries.push({
      battleId: battle.battle_id,
      disconnectedPlayerId: playerId,
      attempt: 1,
      delayMs: firstRetryDelay,
    });

    outbound.push({
      targetPlayerId: oppId,
      event: {
        type: 'opponent_disconnected',
        battleId: battle.battle_id,
        disconnectedPlayerId: playerId,
        reconnectAttempt: 1,
        maxRetries: WS_CONSTANTS.MAX_RECONNECT_RETRIES,
        nextRetryInMs: firstRetryDelay,
        nextRetryAt,
        paused: true,
        pausedRemainingMs: meta.paused_remaining_ms ?? null,
        graceEndsAt,
        graceMs: totalGraceMs,
        message: 'Opponent reconnecting…',
        serverNowMs: nowMs,
      },
    });
  }
  return { outbound, clearTurnTimerBattleIds, scheduleReconnectRetries };
}

/**
 * Checks whether a disconnected player has reconnected after retry backoff (5s, 8s, 12s, 15s, 20s).
 * After 5 failed retries, awards forfeit win (reason: OPPONENT_DISCONNECTED) with no supply loss for winner.
 */
export function handleWsReconnectRetryCheck(
  db: DatabaseState,
  battleId: string,
  disconnectedPlayerId: string,
  expectedAttempt: number,
  nowMs = Date.now(),
): WsActionResult {
  hydrateDbDefaults(db);
  const battle = db.battles[battleId];
  if (!battle || battle.status === 'FINISHED' || battle.status === 'CANCELLED') {
    return { ok: true, outbound: [], cancelReconnectRetryBattleId: battleId };
  }
  const meta = getPvpMeta(battle);
  if (!meta) return { ok: true, outbound: [], cancelReconnectRetryBattleId: battleId };
  if (!meta.disconnected_at[disconnectedPlayerId]) {
    // Player already reconnected!
    return { ok: true, outbound: [], cancelReconnectRetryBattleId: battleId };
  }
  const currentAttempt = meta.reconnect_attempt?.[disconnectedPlayerId] ?? 1;
  if (currentAttempt !== expectedAttempt) {
    return { ok: true, outbound: [] };
  }
  const scheduledRetryAt = meta.next_retry_at?.[disconnectedPlayerId] ?? null;
  if (scheduledRetryAt !== null && nowMs < scheduledRetryAt) {
    return { ok: true, outbound: [] };
  }

  const oppId = getOpponentId(meta, disconnectedPlayerId);
  if (expectedAttempt >= WS_CONSTANTS.MAX_RECONNECT_RETRIES) {
    const forfeitOut = settleOpponentDisconnectForfeit(db, battle, meta, oppId, disconnectedPlayerId, nowMs);
    return {
      ok: true,
      battleId,
      outbound: forfeitOut,
      clearTurnTimerBattleId: battleId,
      cancelReconnectRetryBattleId: battleId,
    };
  }

  const nextAttempt = expectedAttempt + 1;
  const nextDelay =
    WS_CONSTANTS.RECONNECT_BACKOFF_MS[nextAttempt - 1] ??
    WS_CONSTANTS.RECONNECT_BACKOFF_MS[WS_CONSTANTS.RECONNECT_BACKOFF_MS.length - 1]!;
  const nextRetryAt = nowMs + nextDelay;
  if (!meta.reconnect_attempt) meta.reconnect_attempt = { [meta.player_a_id]: 0, [meta.player_b_id]: 0 };
  if (!meta.next_retry_at) meta.next_retry_at = { [meta.player_a_id]: null, [meta.player_b_id]: null };
  meta.reconnect_attempt[disconnectedPlayerId] = nextAttempt;
  meta.next_retry_at[disconnectedPlayerId] = nextRetryAt;
  setPvpMeta(battle, meta);
  battle.updated_at = new Date(nowMs).toISOString();

  return {
    ok: true,
    battleId,
    outbound: [
      {
        targetPlayerId: oppId,
        event: {
          type: 'opponent_disconnected',
          battleId,
          disconnectedPlayerId,
          reconnectAttempt: nextAttempt,
          maxRetries: WS_CONSTANTS.MAX_RECONNECT_RETRIES,
          nextRetryInMs: nextDelay,
          nextRetryAt,
          paused: true,
          pausedRemainingMs: meta.paused_remaining_ms ?? null,
          graceEndsAt: meta.disconnect_grace_ends_at[disconnectedPlayerId] ?? nextRetryAt,
          message: `Opponent reconnecting… (${nextAttempt}/${WS_CONSTANTS.MAX_RECONNECT_RETRIES})`,
          serverNowMs: nowMs,
        },
      },
    ],
    scheduleReconnectRetry: {
      battleId,
      disconnectedPlayerId,
      attempt: nextAttempt,
      delayMs: nextDelay,
    },
  };
}

export function handleWsReconnectForPlayer(
  db: DatabaseState,
  playerId: string,
  battleId?: string,
  nowMs = Date.now(),
): {
  outbound: WsOutboundEnvelope[];
  scheduleTurnTimer: WsTurnTimerSchedule | null;
  cancelReconnectRetryBattleIds: string[];
} {
  hydrateDbDefaults(db);
  const outbound: WsOutboundEnvelope[] = [];
  let scheduleTurnTimer: WsTurnTimerSchedule | null = null;
  const cancelReconnectRetryBattleIds: string[] = [];

  const battles = battleId
    ? (db.battles[battleId] ? [db.battles[battleId]!] : [])
    : Object.values(db.battles).filter(
        (b) => b.status !== 'FINISHED' && b.status !== 'CANCELLED' && b.player_ids.includes(playerId),
      );

  for (const battle of battles) {
    const meta = getPvpMeta(battle);
    if (meta && (meta.player_a_id === playerId || meta.player_b_id === playerId)) {
      const wasDisconnected = Boolean(meta.disconnected_at[playerId]);
      meta.disconnected_at[playerId] = null;
      meta.disconnect_grace_ends_at[playerId] = null;
      if (meta.reconnect_attempt) meta.reconnect_attempt[playerId] = 0;
      if (meta.next_retry_at) meta.next_retry_at[playerId] = null;

      if (wasDisconnected) {
        cancelReconnectRetryBattleIds.push(battle.battle_id);
        const oppId = getOpponentId(meta, playerId);

        // Restore paused deadline fairly
        let resumedDeadline: number | null = null;
        if (meta.paused_by_player === playerId && meta.paused_stage && meta.paused_remaining_ms) {
          resumedDeadline = nowMs + meta.paused_remaining_ms;
          if (meta.paused_stage === 'CLASH_REVEAL') {
            meta.clash_reveal_ends_at = resumedDeadline;
            meta.countdown_ends_at = resumedDeadline;
          } else if (meta.paused_stage === 'ACTIVATION' || meta.paused_stage === 'FIRST_PLAYER_TURN') {
            meta.activationDeadline = resumedDeadline;
            meta.firstDeadline = resumedDeadline;
            meta.countdown_ends_at = resumedDeadline;
          } else if (meta.paused_stage === 'BATTLE_DECLARATION' || meta.paused_stage === 'SECOND_PLAYER_TURN') {
            meta.battleDeclareDeadline = resumedDeadline;
            meta.secondDeadline = resumedDeadline;
            meta.countdown_ends_at = resumedDeadline;
          }
          scheduleTurnTimer = {
            battleId: battle.battle_id,
            stage: meta.paused_stage,
            deadlineMs: resumedDeadline,
            phaseNumber: meta.phaseNumber,
          };
          meta.paused_stage = null;
          meta.paused_remaining_ms = null;
          meta.paused_by_player = null;
        }

        setPvpMeta(battle, meta);
        battle.updated_at = new Date(nowMs).toISOString();

        outbound.push({
          targetPlayerId: oppId,
          event: {
            type: 'opponent_reconnected',
            battleId: battle.battle_id,
            reconnectedPlayerId: playerId,
            paused: false,
            resumedDeadline,
            countdownEndsAt: resumedDeadline ?? meta.countdown_ends_at,
            message: 'Opponent reconnected.',
            serverNowMs: nowMs,
          },
        });
        outbound.push({
          targetPlayerId: oppId,
          event: buildWsBattleSnapshotForPlayer(db, battle, oppId, nowMs),
        });
      } else {
        setPvpMeta(battle, meta);
      }
    }
    outbound.push({
      targetPlayerId: playerId,
      event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs),
    });
  }
  return { outbound, scheduleTurnTimer, cancelReconnectRetryBattleIds };
}

export function processWsAction(
  db: DatabaseState,
  playerId: string,
  msg: WsClientMessage,
  nowMs = Date.now(),
): WsActionResult {
  hydrateDbDefaults(db);
  const rawAction = String(msg.action ?? '').trim();
  const action = rawAction && rawAction !== 'sendAction' ? rawAction : String(msg.type ?? '').trim();

  if (action === 'ping') {
    return {
      ok: true,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: 'pong',
            t0: typeof msg.t0 === 'number' ? msg.t0 : 0,
            serverTs: nowMs,
          },
        },
      ],
    };
  }

  const player = db.players[playerId];
  if (!player) {
    return {
      ok: false,
      outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'NOT_FOUND', message: 'Player not found.' } }],
      error: { code: 'NOT_FOUND', message: 'Player not found.' },
    };
  }

  /* ---- MATCHMAKING: JOIN QUEUE ---- */
  if (action === 'join_queue') {
    pruneStaleQueue(db, nowMs);
    const fromScenario = Boolean(msg.fromScenario);
    const q = db.matchmaking_queue ?? (db.matchmaking_queue = {});
    delete q[playerId];

    const candidates = Object.values(q)
      .filter(
        (other) =>
          other.player_id !== playerId &&
          !other.matched_battle_id &&
          other.mode === '1v1' &&
          Boolean(db.players[other.player_id]) &&
          !db.players[other.player_id]?.banned,
      )
      .sort((a, b) => {
        const dA = getRankTierDistance(player.rank, a.rank);
        const dB = getRankTierDistance(player.rank, b.rank);
        if (dA !== dB) return dA - dB;
        return Date.parse(a.joined_at) - Date.parse(b.joined_at);
      });

    const partner = candidates.find(
      (other) => getRankTierDistance(player.rank, other.rank) <= WS_CONSTANTS.MAX_RANK_BRACKET_DIST,
    );

    if (partner) {
      const oppPlayer = db.players[partner.player_id]!;
      const clashRevealStartAt = nowMs + WS_CONSTANTS.CLASH_REVEAL_SYNC_DELAY_MS;
      const { battle, meta, duelA, duelB } = createSharedPvpBattleRecord(
        db,
        playerId,
        partner.player_id,
        fromScenario,
        partner.from_scenario,
        clashRevealStartAt,
      );
      const clashRevealDeadline = clashRevealStartAt + WS_CONSTANTS.CLASH_REVEAL_MS;
      meta.clash_reveal_start_at = clashRevealStartAt;
      meta.clash_reveal_ends_at = clashRevealDeadline;
      meta.countdown_ends_at = clashRevealDeadline;
      setPvpMeta(battle, meta);
      delete q[partner.player_id];

      const profileA = toOpponentInfo(player);
      const profileB = toOpponentInfo(oppPlayer);
      const advA = computeClashAdvantage(
        { rank: player.rank, wins: player.wins, rp: player.rp },
        { rank: oppPlayer.rank, wins: oppPlayer.wins, rp: oppPlayer.rp },
      );
      const advB = computeClashAdvantage(
        { rank: oppPlayer.rank, wins: oppPlayer.wins, rp: oppPlayer.rp },
        { rank: player.rank, wins: player.wins, rp: player.rp },
      );
      const stakesA = {
        winRp: calculateRpChange({ won: true, playerRank: player.rank, opponentRank: oppPlayer.rank, winStreak: player.streak }).rpDelta,
        lossRp: calculateRpChange({ won: false, playerRank: player.rank, opponentRank: oppPlayer.rank, winStreak: 0 }).rpDelta,
      };
      const stakesB = {
        winRp: calculateRpChange({ won: true, playerRank: oppPlayer.rank, opponentRank: player.rank, winStreak: oppPlayer.streak }).rpDelta,
        lossRp: calculateRpChange({ won: false, playerRank: oppPlayer.rank, opponentRank: player.rank, winStreak: 0 }).rpDelta,
      };

      const revealStartEvent = {
        type: 'clash_reveal_start' as const,
        battleId: battle.battle_id,
        clashRevealStartAt,
        clashRevealDeadline,
        countdownEndsAt: clashRevealDeadline,
        serverNowMs: nowMs,
        firstPlayerId: meta.firstPlayerId,
        phaseNumber: 1,
        mode: '1v1' as const,
      };

      return {
        ok: true,
        battleId: battle.battle_id,
        cancelBotFallbackPlayerIds: [playerId, partner.player_id],
        scheduleTurnTimer: {
          battleId: battle.battle_id,
          stage: 'CLASH_REVEAL',
          deadlineMs: clashRevealDeadline,
          phaseNumber: 1,
        },
        outbound: [
          {
            targetPlayerId: playerId,
            event: {
              type: 'match_found',
              battleId: battle.battle_id,
              mode: '1v1',
              seed: battle.seed,
              nonce: battle.nonce,
              duel: sanitizeDuelForClient(duelA),
              yourProfile: profileA,
              opponent: profileB,
              advantage: advA,
              stakes: stakesA,
              clashRevealStartAt,
              clashRevealDeadline,
              countdownEndsAt: clashRevealDeadline,
              serverNowMs: nowMs,
              isPvp: true,
              autoMatchedBot: false,
            },
          },
          {
            targetPlayerId: partner.player_id,
            event: {
              type: 'match_found',
              battleId: battle.battle_id,
              mode: '1v1',
              seed: battle.seed,
              nonce: battle.nonce,
              duel: sanitizeDuelForClient(duelB),
              yourProfile: profileB,
              opponent: profileA,
              advantage: advB,
              stakes: stakesB,
              clashRevealStartAt,
              clashRevealDeadline,
              countdownEndsAt: clashRevealDeadline,
              serverNowMs: nowMs,
              isPvp: true,
              autoMatchedBot: false,
            },
          },
          { targetPlayerId: playerId, event: revealStartEvent },
          { targetPlayerId: partner.player_id, event: revealStartEvent },
        ],
      };
    }

    const entry: MatchmakingQueueEntry = {
      queue_id: `mq-${crypto.randomBytes(6).toString('hex')}`,
      player_id: player.player_id,
      telegram_id: player.telegram_id,
      username: player.username,
      rank: player.rank,
      rp: player.rp,
      wins: player.wins,
      losses: player.losses,
      mode: '1v1',
      from_scenario: fromScenario,
      joined_at: new Date(nowMs).toISOString(),
      last_heartbeat: new Date(nowMs).toISOString(),
    };
    q[playerId] = entry;
    const suggestedBot = toSuggestedBotInfo(pickRankMatchedBot(db, player.rank));
    const queueDepth = Object.values(q).filter((e) => !e.matched_battle_id && e.mode === '1v1').length;

    return {
      ok: true,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: 'queue_joined',
            queueId: entry.queue_id,
            rankBracket: getRankBracket(player.rank),
            waitedMs: 0,
            autoBotFallbackInMs: WS_CONSTANTS.AUTO_BOT_FALLBACK_MS,
            queueDepth,
            suggestedBot,
          },
        },
        {
          targetPlayerId: playerId,
          event: {
            type: 'queue_status',
            status: 'QUEUED',
            queueId: entry.queue_id,
            rankBracket: getRankBracket(player.rank),
            queueDepth,
            autoBotFallbackInMs: WS_CONSTANTS.AUTO_BOT_FALLBACK_MS,
          },
        },
      ],
      scheduleBotFallback: {
        playerId,
        delayMs: WS_CONSTANTS.AUTO_BOT_FALLBACK_MS,
        fromScenario,
      },
    };
  }

  /* ---- RESYNC (GLOBAL + PERSONAL + ACTIVE BATTLE) ---- */
  if (action === 'resync') {
    const sinceVer = typeof msg.lastEventVersion === 'number' && Number.isFinite(msg.lastEventVersion)
      ? msg.lastEventVersion
      : 0;
    const requestedBattleId = typeof msg.battleId === 'string' && msg.battleId.trim() ? msg.battleId.trim() : undefined;
    const reconnectRes = handleWsReconnectForPlayer(db, playerId, requestedBattleId, nowMs);
    const clientPlayer = toClientPlayerState(db, playerId);
    const mailList = db.player_mailboxes?.[playerId] ?? [];
    const unreadMailboxCount = mailList.filter((m) => !m.read).length;
    const pendingEvents = (db.realtime_events ?? [])
      .filter((ev) => {
        if (ev.version <= sinceVer) return false;
        if (ev.channel === 'GLOBAL') return true;
        if (ev.channel === 'PERSONAL') return ev.targetPlayerId === playerId;
        if (ev.channel === 'BATTLE') return Boolean(requestedBattleId && ev.battleId === requestedBattleId);
        return false;
      })
      .slice(-50)
      .map((ev) => ev.event);

    const activeBattle =
      requestedBattleId && db.battles[requestedBattleId]?.player_ids.includes(playerId)
        ? db.battles[requestedBattleId]
        : Object.values(db.battles).find(
            (b) => b.status !== 'FINISHED' && b.status !== 'CANCELLED' && b.player_ids.includes(playerId),
          );

    const battleSnapshot = activeBattle
      ? buildWsBattleSnapshotForPlayer(db, activeBattle, playerId, nowMs)
      : null;

    const activePvpMeta = activeBattle ? getPvpMeta(activeBattle) : null;
    const pendingPenaltyEvents = activePvpMeta?.pendingPenaltyEvents ?? [];

    return {
      ok: true,
      battleId: activeBattle?.battle_id,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: 'resync_snapshot',
            eventVersion: db.realtime_version ?? 0,
            player: clientPlayer,
            rank: clientPlayer.rank,
            rp: clientPlayer.rp,
            cores: clientPlayer.cores,
            unreadMailboxCount,
            battleSnapshot,
            pendingPenaltyEvents,
            pendingEvents,
            serverNowMs: nowMs,
          },
        },
        ...reconnectRes.outbound,
      ],
      scheduleTurnTimer: reconnectRes.scheduleTurnTimer,
      cancelReconnectRetryBattleId: reconnectRes.cancelReconnectRetryBattleIds[0],
    };
  }

  /* ---- MARK MAIL READ (PUSH UPDATED UNREAD COUNT) ---- */
  if (action === 'mark_mail_read') {
    const list = db.player_mailboxes?.[playerId] ?? [];
    const idSet = Array.isArray(msg.ids) && msg.ids.length > 0 ? new Set(msg.ids.map(String)) : null;
    for (const item of list) {
      if (!idSet || idSet.has(item.id)) {
        item.read = true;
      }
    }
    const unreadCount = list.filter((m) => !m.read).length;
    appendRealtimeEvent(
      db,
      'PERSONAL',
      { type: 'mailbox_push', unreadCount, latestSummary: list[0] ?? null },
      { targetPlayerId: playerId, nowMs },
    );
    return {
      ok: true,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: 'mailbox_push',
            unreadCount,
            latestSummary: list[0]
              ? {
                  id: list[0].id,
                  category: list[0].category,
                  title: list[0].title,
                  message: list[0].message,
                  created_at: list[0].created_at,
                }
              : null,
            serverNowMs: nowMs,
          },
        },
      ],
    };
  }

  /* ---- MATCHMAKING: CANCEL QUEUE (REJECTED ONCE MATCHED) ---- */
  if (action === 'cancel_queue' || action === 'leave') {
    const activeMatchedBattle = Object.values(db.battles).find(
      (b) =>
        b.status !== 'FINISHED' &&
        b.status !== 'CANCELLED' &&
        b.player_ids.includes(playerId) &&
        getPvpMeta(b)?.turnStage === 'CLASH_REVEAL',
    );
    if (activeMatchedBattle) {
      return {
        ok: false,
        outbound: [
          {
            targetPlayerId: playerId,
            event: {
              type: 'error',
              code: 'CANNOT_CANCEL_MATCHED',
              message: 'Match already locked — you cannot leave during Clash Reveal.',
            },
          },
        ],
        error: { code: 'CANNOT_CANCEL_MATCHED', message: 'Cannot cancel once matched.' },
      };
    }
    const q = db.matchmaking_queue ?? {};
    const existed = Boolean(q[playerId]);
    delete q[playerId];
    return {
      ok: true,
      cancelBotFallbackPlayerIds: [playerId],
      outbound: [
        { targetPlayerId: playerId, event: { type: 'queue_cancelled', cancelled: existed } },
        { targetPlayerId: playerId, event: { type: 'queue_status', status: 'IDLE' } },
      ],
    };
  }

  /* ---- MATCHMAKING: BOT FALLBACK (10s) ---- */
  if (action === 'bot_fallback') {
    const q = db.matchmaking_queue ?? {};
    if (q[playerId]?.matched_battle_id) {
      return { ok: true, outbound: [] };
    }
    delete q[playerId];
    const fromScenario = Boolean(msg.fromScenario);
    const matchedBot = pickRankMatchedBot(db, player.rank, msg.botId);
    const effectiveRank = matchedBot?.rank ?? player.rank;
    const customOpponentPool = buildAiOpponentPoolForRank(db, effectiveRank, matchedBot?.bot_id);
    const clientPlayer = toClientPlayerState(db, playerId);
    const activeScenario = fromScenario
      ? computeScenarioRuleModifier(getActiveScenarioForPlayer(db, player))
      : null;

    const duel = createBattleStateFromPlayer({
      deck: getPlayerCombinedDeck(db, playerId),
      deckSlots: clientPlayer.deckSlots,
      shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
      mode: '1v1',
      playerName: clientPlayer.username,
      playerRank: clientPlayer.rank,
      playerWinStreak: clientPlayer.streak,
      fromScenario,
      customOpponentPool,
      opponentName: matchedBot?.name ?? `@${effectiveRank}Bot`,
      opponentRank: effectiveRank,
      opponentRankLabel: matchedBot
        ? `${matchedBot.rank}-RANK BOT · ${matchedBot.difficulty}`
        : `${effectiveRank}-RANK BOT`,
      activeScenario,
      unlimitedTurns: true,
      maxTurns: 999,
      balanceConfig: db.game_config,
      playerLivingArt: Boolean(clientPlayer.livingCardArt),
      opponentLivingArt: false,
    });

    const cfgSnapshot: GlobalGameConfig = { ...DEFAULT_GAME_CONFIG, ...(db.game_config ?? {}) };
    const battleId = `btl-bot-${crypto.randomBytes(8).toString('hex')}`;
    const seed = crypto.randomBytes(16).toString('hex');
    const nonce = crypto.randomBytes(8).toString('hex');
    const nowIso = new Date(nowMs).toISOString();
    const countdownEndsAt = nowMs + Math.max(5_000, (cfgSnapshot.activationTimerSeconds ?? 20) * 1000);

    db.battles[battleId] = {
      battle_id: battleId,
      mode: '1v1',
      seed,
      nonce,
      player_ids: [playerId],
      from_scenario: fromScenario,
      is_final_trial: false,
      balance_config_snapshot: cfgSnapshot,
      deploy_state: { countdownEndsAt, activationDeadline: countdownEndsAt },
      resolved_state: null,
      duel_state: duel,
      outcome_hash: null,
      used_outcome_hashes: [],
      status: 'PLANNING',
      created_at: nowIso,
      updated_at: nowIso,
    };

    const opponentInfo: MatchmakingOpponentInfo = toSuggestedBotInfo(matchedBot) ?? {
      type: 'BOT',
      name: duel.opponentName,
      rank: duel.opponentRank,
      rp: 100,
      wins: 5,
      losses: 5,
      difficulty: 'EASY',
    };

    return {
      ok: true,
      battleId,
      cancelBotFallbackPlayerIds: [playerId],
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: 'bot_fallback',
            battleId,
            seed,
            nonce,
            duel: sanitizeDuelForClient(duel),
            balanceConfigSnapshot: cfgSnapshot,
            opponent: opponentInfo,
            activationDeadline: countdownEndsAt,
            countdownEndsAt,
            serverNowMs: nowMs,
            isPvp: false,
            autoMatchedBot: true,
            notice: buildAutoBotFallbackNotice(opponentInfo.name),
          },
        },
      ],
    };
  }

  /* ---- BATTLE ACTIONS (REQUIRE battleId + MEMBERSHIP) ---- */
  const battleId = typeof msg.battleId === 'string' ? msg.battleId.trim() : '';
  const battle = battleId ? db.battles[battleId] : undefined;
  if (!battle || !battle.player_ids.includes(playerId)) {
    return {
      ok: false,
      outbound: [
        {
          targetPlayerId: playerId,
          event: { type: 'error', code: 'BATTLE_NOT_FOUND', message: 'Active battle not found or unauthorized.' },
        },
      ],
      error: { code: 'BATTLE_NOT_FOUND', message: 'Active battle not found or unauthorized.' },
    };
  }

  const meta = getPvpMeta(battle);

  if (action === 'match_found_ack' || action === 'match_found') {
    if (meta) {
      meta.ready_by_player[playerId] = true;
      setPvpMeta(battle, meta);
    }
    return {
      ok: true,
      battleId,
      outbound: [
        {
          targetPlayerId: playerId,
          event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs),
        },
      ],
    };
  }

  if (action === 'ready') {
    if (meta && meta.turnStage === 'CLASH_REVEAL' && battle.status !== 'FINISHED') {
      meta.ready_by_player[playerId] = true;
      const bothReady =
        Boolean(meta.ready_by_player[meta.player_a_id]) &&
        Boolean(meta.ready_by_player[meta.player_b_id]);
      if (bothReady) {
        const battleStartAt = nowMs + WS_CONSTANTS.BATTLE_START_SYNC_DELAY_MS;
        meta.battle_start_at = battleStartAt;
        const started = transitionToPhaseStart(db, battle, meta, 1, battleStartAt, nowMs);
        const startEvent = {
          type: 'battle_start' as const,
          battleId,
          battleStartAt,
          phaseNumber: 1,
          firstPlayerId: meta.firstPlayerId,
          serverNowMs: nowMs,
        };
        return {
          ok: true,
          battleId,
          outbound: [
            { targetPlayerId: meta.player_a_id, event: startEvent },
            { targetPlayerId: meta.player_b_id, event: startEvent },
            ...started.outbound,
          ],
          scheduleTurnTimer: started.timer,
        };
      }
      setPvpMeta(battle, meta);
      const oppId = getOpponentId(meta, playerId);
      return {
        ok: true,
        battleId,
        outbound: [
          {
            targetPlayerId: playerId,
            event: {
              type: 'state_update',
              battleId,
              selfReady: true,
              opponentReady: Boolean(meta.ready_by_player[oppId]),
              clashRevealDeadline: meta.clash_reveal_ends_at,
              countdownEndsAt: meta.clash_reveal_ends_at,
              serverNowMs: nowMs,
            },
          },
          {
            targetPlayerId: oppId,
            event: {
              type: 'state_update',
              battleId,
              selfReady: Boolean(meta.ready_by_player[oppId]),
              opponentReady: true,
              clashRevealDeadline: meta.clash_reveal_ends_at,
              countdownEndsAt: meta.clash_reveal_ends_at,
              serverNowMs: nowMs,
            },
          },
        ],
      };
    }

    // Bot battle: bot ready is handled immediately server-side!
    const battleStartAt = nowMs + WS_CONSTANTS.BATTLE_START_SYNC_DELAY_MS;
    return {
      ok: true,
      battleId,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: 'battle_start',
            battleId,
            battleStartAt,
            phaseNumber: 1,
            serverNowMs: nowMs,
          },
        },
      ],
    };
  }

  if (action === 'join_battle' || action === 'request_snapshot') {
    const reconnectRes = handleWsReconnectForPlayer(db, playerId, battleId, nowMs);
    const outbound = [...reconnectRes.outbound];
    let scheduleTurnTimer: WsTurnTimerSchedule | null = reconnectRes.scheduleTurnTimer;
    if (meta && (msg.enterArena || msg.readyForPhase)) {
      meta.entered_arena_by_player[playerId] = true;
      setPvpMeta(battle, meta);
      const bothEntered =
        Boolean(meta.entered_arena_by_player[meta.player_a_id]) &&
        Boolean(meta.entered_arena_by_player[meta.player_b_id]);
      if (meta.turnStage === 'CLASH_REVEAL' && bothEntered) {
        const battleStartAt = nowMs;
        meta.battle_start_at = battleStartAt;
        const started = transitionToPhaseStart(db, battle, meta, 1, battleStartAt, nowMs);
        outbound.push(...started.outbound);
        scheduleTurnTimer = started.timer;
      }
    }
    return {
      ok: true,
      battleId,
      outbound,
      scheduleTurnTimer,
      cancelReconnectRetryBattleId: reconnectRes.cancelReconnectRetryBattleIds[0],
    };
  }

  if (action === 'start_phase') {
    if (!meta || battle.status === 'FINISHED') {
      return { ok: true, battleId, outbound: [] };
    }
    if (meta.turnStage === 'CLASH_REVEAL') {
      const started = transitionToPhaseStart(db, battle, meta, meta.phaseNumber || 1, nowMs, nowMs);
      return {
        ok: true,
        battleId,
        outbound: started.outbound,
        scheduleTurnTimer: started.timer,
      };
    }
    return {
      ok: true,
      battleId,
      outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }],
    };
  }

  /* ---- CHECK ELAPSED RECONNECT RETRY (5 RETRIES PAUSE/RESUME/FORFEIT IN SERVERLESS WS) ---- */
  if (action === 'reconnect_check' && meta && battle.status !== 'FINISHED') {
    const oppId = getOpponentId(meta, playerId);
    const attempt = meta.reconnect_attempt?.[oppId] ?? 0;
    if (meta.disconnected_at[oppId] && attempt > 0) {
      return handleWsReconnectRetryCheck(db, battleId, oppId, attempt, nowMs);
    }
    return {
      ok: true,
      battleId,
      outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }],
    };
  }

  /* ---- SERVERLESS DEADLINE ENFORCEMENT (CLASH_REVEAL / ACTIVATION / BATTLE_DECLARATION) ---- */
  if ((action === 'turn_timeout_check' || action === 'turn_timeout') && meta && battle.status !== 'FINISHED') {
    if (!meta.paused_by_player) {
      if (meta.turnStage === 'CLASH_REVEAL' && meta.clash_reveal_ends_at && nowMs >= meta.clash_reveal_ends_at) {
        return handleWsTurnTimeout(db, battleId, 'CLASH_REVEAL', meta.phaseNumber, nowMs);
      }
      const actDeadline = meta.activationDeadline ?? meta.firstDeadline;
      if (
        (meta.turnStage === 'ACTIVATION' || meta.turnStage === 'FIRST_PLAYER_TURN') &&
        actDeadline &&
        nowMs >= actDeadline
      ) {
        return handleWsTurnTimeout(db, battleId, 'ACTIVATION', meta.phaseNumber, nowMs);
      }
      const declDeadline = meta.battleDeclareDeadline ?? meta.secondDeadline;
      if (
        (meta.turnStage === 'BATTLE_DECLARATION' || meta.turnStage === 'SECOND_PLAYER_TURN') &&
        declDeadline &&
        nowMs >= declDeadline
      ) {
        return handleWsTurnTimeout(db, battleId, 'BATTLE_DECLARATION', meta.phaseNumber, nowMs);
      }
    }
    return {
      ok: true,
      battleId,
      outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }],
    };
  }

  /* ---- CLAIM FORFEIT AFTER DISCONNECT GRACE ---- */
  if (action === 'claim_forfeit' && meta && battle.status !== 'FINISHED') {
    const oppId = getOpponentId(meta, playerId);
    const graceEndsAt = meta.disconnect_grace_ends_at[oppId];
    if (!graceEndsAt || nowMs < graceEndsAt) {
      return {
        ok: false,
        outbound: [
          {
            targetPlayerId: playerId,
            event: { type: 'error', code: 'GRACE_ACTIVE', message: 'Opponent disconnect grace window has not expired yet.' },
          },
        ],
        error: { code: 'GRACE_ACTIVE', message: 'Grace window active.' },
      };
    }

    const nowIso = new Date(nowMs).toISOString();
    const myDuel: ColiseumDuelState = {
      ...meta.duels_by_player[playerId]!,
      phase: 'DUEL_END',
      winner: 'PLAYER',
      opponentHp: 0,
      defeatReason: 'Victory by opponent disconnect forfeit.',
    };
    const oppDuel: ColiseumDuelState = {
      ...meta.duels_by_player[oppId]!,
      phase: 'DUEL_END',
      winner: 'OPPONENT',
      playerHp: 0,
      defeatReason: 'Forfeited due to disconnect timeout.',
    };
    meta.duels_by_player[playerId] = myDuel;
    meta.duels_by_player[oppId] = oppDuel;
    meta.turnStage = 'FINISHED';
    meta.endReason = 'FORFEIT';
    const outcomeHash = computeOutcomeHash(myDuel, battle.seed, battle.nonce);
    battle.status = 'FINISHED';
    battle.outcome_hash = outcomeHash;
    battle.used_outcome_hashes.push(outcomeHash);
    battle.updated_at = nowIso;
    setPvpMeta(battle, meta);

    const settleMe = persistEndOfDuelForPlayer(db, playerId, battleId, myDuel, true, false, nowIso);
    const settleOpp = persistEndOfDuelForPlayer(db, oppId, battleId, oppDuel, false, false, nowIso);
    const supplyUpdates = buildSupplyUpdatesForPlayers(db, [playerId, oppId]);

    return {
      ok: true,
      battleId,
      clearTurnTimerBattleId: battleId,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: 'battle_end',
            battleId,
            reason: 'FORFEIT',
            winnerId: playerId,
            loserId: oppId,
            winner: 'PLAYER',
            isDraw: false,
            phaseNumber: meta.phaseNumber,
            rpDelta: settleMe.rpDelta,
            coresDelta: settleMe.coresDelta,
            supplyUpdates,
            graveyardPlayer: myDuel.playerGraveyard,
            graveyardOpponent: oppDuel.playerGraveyard,
            outcomeHash,
            nextDuel: myDuel,
            player: settleMe.updatedPlayer,
            forfeit: true,
            serverNowMs: nowMs,
          },
        },
        {
          targetPlayerId: oppId,
          event: {
            type: 'battle_end',
            battleId,
            reason: 'FORFEIT',
            winnerId: playerId,
            loserId: oppId,
            winner: 'OPPONENT',
            isDraw: false,
            phaseNumber: meta.phaseNumber,
            rpDelta: settleOpp.rpDelta,
            coresDelta: settleOpp.coresDelta,
            supplyUpdates,
            graveyardPlayer: oppDuel.playerGraveyard,
            graveyardOpponent: myDuel.playerGraveyard,
            outcomeHash,
            nextDuel: oppDuel,
            player: settleOpp.updatedPlayer,
            forfeit: true,
            serverNowMs: nowMs,
          },
        },
      ],
    };
  }

  /* ---- PALACE MOVE / SWAP / REMOVE / ASSIGN / MAGE TARGET (STAGE 1: ACTIVATION) ---- */
  if (
    action === 'assign_slots' ||
    action === 'assign_slot' ||
    action === 'move_slot' ||
    action === 'swap_slot' ||
    action === 'remove_slot' ||
    action === 'select_mage_target'
  ) {
    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, 'ACTIVATION');
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message },
        };
      }
    }

    const activeDuel = meta ? meta.duels_by_player[playerId]! : battle.duel_state;
    const prevSlots: Partial<Record<RoleSlot, string | null>> = meta
      ? { ...(meta.slots_by_player[playerId] ?? {}) }
      : {
          WARRIOR: activeDuel.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: activeDuel.playerSlots.SENTINEL?.id ?? null,
          MAGE: activeDuel.playerSlots.MAGE?.id ?? null,
        };

    if (action === 'select_mage_target') {
      const rawTarget = String(msg.mageTarget ?? msg.target ?? 'ALL').trim().toUpperCase();
      const target: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL' =
        rawTarget === 'FRONT_LEFT' || rawTarget === 'WARRIOR' || rawTarget === 'LEFT'
          ? 'FRONT_LEFT'
          : rawTarget === 'FRONT_RIGHT' || rawTarget === 'SENTINEL' || rawTarget === 'RIGHT'
            ? 'FRONT_RIGHT'
            : 'ALL';
      const nextDuel = selectMageTargetSlot(activeDuel, target);
      if (meta) {
        meta.mageTargetByPlayer[playerId] = target;
        meta.duels_by_player[playerId] = nextDuel;
        setPvpMeta(battle, meta);
      } else {
        battle.duel_state = nextDuel;
      }
      battle.updated_at = new Date(nowMs).toISOString();
      return {
        ok: true,
        battleId,
        outbound: [
          { targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) },
        ],
      };
    }

    let nextDuel = activeDuel;
    let mergedSlots: Partial<Record<RoleSlot, string | null>> = { ...prevSlots };

    if (action === 'assign_slot') {
      const normSlot = normalizePalaceSlot(msg.slot);
      if (!normSlot) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'INVALID_SLOT', message: 'Valid Palace slot (FRONT_LEFT, FRONT_RIGHT, or MAGE) is required.' } }],
          error: { code: 'INVALID_SLOT', message: 'Invalid slot.' },
        };
      }
      const nextCardId = typeof msg.cardId === 'string' && msg.cardId.trim().length > 0 ? msg.cardId.trim() : null;
      mergedSlots[normSlot] = nextCardId;
      const ownership = verifySlotsOwnership(db, playerId, activeDuel, mergedSlots);
      if (!ownership.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'ILLEGAL_CARD', message: ownership.error } }],
          error: { code: 'ILLEGAL_CARD', message: ownership.error },
        };
      }
      if (nextCardId) {
        const tried = tryAssignCardToRole(activeDuel, nextCardId, normSlot);
        if (!tried.ok) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: player.telegram_id,
              ip: 'ws',
              device_fingerprint: 'ws',
              event_type: 'ANTI_CHEAT_ILLEGAL_PALACE_SLOT',
              severity: 'MEDIUM',
              details: `${normSlot} rejected ${nextCardId} in ${battleId}: ${tried.error ?? 'illegal slot'}`,
            }),
          );
          const code = tried.error === 'Mage chamber: Support only' ? 'ILLEGAL_SLOT' : 'ILLEGAL_CARD';
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code, message: tried.error ?? 'Illegal placement.' } }],
            error: { code, message: tried.error ?? 'Illegal placement.' },
          };
        }
        nextDuel = tried.state;
        mergedSlots = {
          WARRIOR: nextDuel.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: nextDuel.playerSlots.SENTINEL?.id ?? null,
          MAGE: nextDuel.playerSlots.MAGE?.id ?? null,
        };
      } else {
        const applied = applyRequestedFormationSlots(activeDuel, mergedSlots);
        nextDuel = applied.nextState;
      }
    } else if (action === 'move_slot' || action === 'swap_slot') {
      // Hand <-> Board Slot swap (including swapping locked survivor to hand)
      const swapTargetRole = normalizePalaceSlot(msg.slot);
      const handSwapId = typeof msg.handCardId === 'string' && msg.handCardId.trim().length > 0 ? msg.handCardId.trim() : null;
      if (action === 'swap_slot' && swapTargetRole && handSwapId) {
        const ownership = verifySlotsOwnership(db, playerId, activeDuel, { [swapTargetRole]: handSwapId });
        if (!ownership.ok) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'ILLEGAL_CARD', message: ownership.error } }],
            error: { code: 'ILLEGAL_CARD', message: ownership.error },
          };
        }
        const tried = tryAssignCardToRole(activeDuel, handSwapId, swapTargetRole);
        if (!tried.ok) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: player.telegram_id,
              ip: 'ws',
              device_fingerprint: 'ws',
              event_type: 'ANTI_CHEAT_ILLEGAL_PALACE_SLOT',
              severity: 'MEDIUM',
              details: `swap_slot ${swapTargetRole} rejected ${handSwapId} in ${battleId}: ${tried.error ?? 'illegal slot'}`,
            }),
          );
          const code = tried.error === 'Mage chamber: Support only' ? 'ILLEGAL_SLOT' : 'ILLEGAL_CARD';
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code, message: tried.error ?? 'Illegal swap.' } }],
            error: { code, message: tried.error ?? 'Illegal swap.' },
          };
        }
        nextDuel = tried.state;
        mergedSlots = {
          WARRIOR: nextDuel.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: nextDuel.playerSlots.SENTINEL?.id ?? null,
          MAGE: nextDuel.playerSlots.MAGE?.id ?? null,
        };
      } else {
        const fromSlot = normalizePalaceSlot(msg.fromSlot);
        const toSlot = normalizePalaceSlot(msg.toSlot);
        if (!fromSlot || !toSlot || fromSlot === toSlot) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'INVALID_SLOT', message: 'Valid fromSlot and toSlot are required.' } }],
            error: { code: 'INVALID_SLOT', message: 'Invalid move slots.' },
          };
        }
        if (action === 'move_slot' && !prevSlots[fromSlot]) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'EMPTY_SLOT', message: 'No card in source slot to move.' } }],
            error: { code: 'EMPTY_SLOT', message: 'Empty source slot.' },
          };
        }
        const swapped = swapBoardSlots(activeDuel, fromSlot, toSlot);
        if (!swapped.ok) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: player.telegram_id,
              ip: 'ws',
              device_fingerprint: 'ws',
              event_type: 'ANTI_CHEAT_ILLEGAL_PALACE_SLOT',
              severity: 'MEDIUM',
              details: `swap ${fromSlot}<->${toSlot} rejected in ${battleId}: ${swapped.error ?? 'illegal'}`,
            }),
          );
          const code = swapped.error === 'Mage chamber: Support only' ? 'ILLEGAL_SLOT' : 'INVALID_SLOT';
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code, message: swapped.error ?? 'Illegal slot swap.' } }],
            error: { code, message: swapped.error ?? 'Illegal slot swap.' },
          };
        }
        nextDuel = swapped.state;
        mergedSlots = {
          WARRIOR: nextDuel.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: nextDuel.playerSlots.SENTINEL?.id ?? null,
          MAGE: nextDuel.playerSlots.MAGE?.id ?? null,
        };
      }
    } else if (action === 'remove_slot') {
      const normSlot = normalizePalaceSlot(msg.slot);
      if (!normSlot) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'INVALID_SLOT', message: 'Valid slot is required.' } }],
          error: { code: 'INVALID_SLOT', message: 'Invalid slot.' },
        };
      }
      mergedSlots[normSlot] = null;
      const applied = applyRequestedFormationSlots(activeDuel, mergedSlots);
      if (applied.error) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'ILLEGAL_SLOT', message: applied.error } }],
          error: { code: 'ILLEGAL_SLOT', message: applied.error },
        };
      }
      nextDuel = applied.nextState;
    } else {
      const requestedSlots = sanitizeSlotsMap(msg.slots);
      mergedSlots = { ...prevSlots, ...requestedSlots };
      const ownership = verifySlotsOwnership(db, playerId, activeDuel, mergedSlots);
      if (!ownership.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'ILLEGAL_CARD', message: ownership.error } }],
          error: { code: 'ILLEGAL_CARD', message: ownership.error },
        };
      }
      const applied = applyRequestedFormationSlots(activeDuel, mergedSlots);
      if (applied.error) {
        db.anticheat_logs.push(
          createAntiCheatLog({
            player_id: playerId,
            telegram_id: player.telegram_id,
            ip: 'ws',
            device_fingerprint: 'ws',
            event_type: 'ANTI_CHEAT_ILLEGAL_PALACE_SLOT',
            severity: 'MEDIUM',
            details: `assign_slots rejected in ${battleId}: ${applied.error}`,
          }),
        );
        const code = applied.error === 'Mage chamber: Support only' ? 'ILLEGAL_SLOT' : 'ILLEGAL_CARD';
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code, message: applied.error } }],
          error: { code, message: applied.error },
        };
      }
      nextDuel = applied.nextState;
    }

    if (meta) {
      meta.slots_by_player[playerId] = mergedSlots;
      meta.duels_by_player[playerId] = nextDuel;
      const moveEvents = emitSlotDiffMoves(battle, meta, playerId, prevSlots, mergedSlots);
      setPvpMeta(battle, meta);
      battle.updated_at = new Date(nowMs).toISOString();

      const oppId = getOpponentId(meta, playerId);
      const mySummary = getAssignedRoleSummary(mergedSlots);
      const actDeadline = meta.activationDeadline ?? meta.firstDeadline;
      return {
        ok: true,
        battleId,
        outbound: [
          ...moveEvents,
          {
            targetPlayerId: playerId,
            event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs),
          },
          {
            targetPlayerId: oppId,
            event: {
              type: 'state_update',
              battleId,
              phaseNumber: meta.phaseNumber,
              phase: nextDuel.phase,
              turn: nextDuel.turn,
              turnStage: meta.turnStage,
              activationDeadline: actDeadline,
              battleDeclareDeadline: meta.battleDeclareDeadline ?? meta.secondDeadline,
              clashStartAt: meta.clashStartAt ?? null,
              countdownEndsAt: actDeadline,
              opponentAssignedCount: mySummary.opponentAssignedCount,
              opponentAssignedRoles: mySummary.opponentAssignedRoles,
              opponentSlotState: meta.slotStateByPlayer[playerId],
              opponentLocked: Boolean(meta.locked_by_player[playerId]),
              opponentActivationLocked: Boolean(meta.activationLockedByPlayer?.[playerId]),
              serverNowMs: nowMs,
              updatedAt: battle.updated_at,
            },
          },
        ],
      };
    }

    battle.duel_state = nextDuel;
    battle.updated_at = new Date(nowMs).toISOString();
    return {
      ok: true,
      battleId,
      outbound: [
        {
          targetPlayerId: playerId,
          event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs),
        },
      ],
    };
  }

  /* ---- DECLARE SECRET ATTACK PAIRING (STAGE 2: BATTLE DECLARATION) ---- */
  if (action === 'declare_pairing') {
    const rawPairing = String(msg.pairing ?? 'ALIGNED').trim().toUpperCase();
    const validPairings = new Set(['ALIGNED', 'SWAPPED', 'SINGLE_LEFT', 'SINGLE_RIGHT']);
    if (!validPairings.has(rawPairing)) {
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'INVALID_PAIRING', message: 'Invalid Palace pairing declaration.' } }],
        error: { code: 'INVALID_PAIRING', message: 'Invalid pairing declaration.' },
      };
    }
    const pairing = rawPairing as PairingDeclaration;
    const normFrontTargets: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>> = {};
    if (msg.frontTargets && typeof msg.frontTargets === 'object') {
      for (const [k, v] of Object.entries(msg.frontTargets)) {
        const nk = normalizePalaceSlot(k);
        const nv = normalizePalaceSlot(v);
        if ((nk === 'WARRIOR' || nk === 'SENTINEL') && (nv === 'WARRIOR' || nv === 'SENTINEL')) {
          normFrontTargets[nk] = nv;
        }
      }
    }

    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, 'BATTLE_DECLARATION');
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message },
        };
      }
      const myDuel = meta.duels_by_player[playerId]!;
      const updatedDuel = declarePlayerPairing(
        {
          ...myDuel,
          ...(Object.keys(normFrontTargets).length > 0 ? { playerFrontTargets: normFrontTargets } : {}),
        },
        pairing,
      );
      meta.pairingByPlayer[playerId] = pairing;
      if (Object.keys(normFrontTargets).length > 0) {
        meta.frontTargetsByPlayer[playerId] = normFrontTargets;
      }
      meta.duels_by_player[playerId] = updatedDuel;

      if (msg.lock === true) {
        meta.pairingLockedByPlayer[playerId] = true;
        meta.locked_by_player[playerId] = true;
        const bothLocked =
          Boolean(meta.pairingLockedByPlayer[meta.player_a_id]) &&
          Boolean(meta.pairingLockedByPlayer[meta.player_b_id]);
        if (bothLocked) {
          const resolved = resolveSharedPvpClash(db, battle, meta, nowMs);
          return {
            ok: true,
            battleId,
            outbound: resolved.outbound,
            scheduleTurnTimer: resolved.nextTimer,
            clearTurnTimerBattleId: resolved.clearTimer ? battleId : undefined,
          };
        }
      }

      setPvpMeta(battle, meta);
      battle.updated_at = new Date(nowMs).toISOString();
      const oppId = getOpponentId(meta, playerId);
      const outbound: WsOutboundEnvelope[] = [
        { targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) },
      ];
      if (msg.lock === true) {
        outbound.push(
          {
            targetPlayerId: playerId,
            event: {
              type: 'pairing_locked',
              battleId,
              phaseNumber: meta.phaseNumber,
              playerId,
              selfPairingLocked: true,
              opponentPairingLocked: Boolean(meta.pairingLockedByPlayer[oppId]),
              serverNowMs: nowMs,
            },
          },
          {
            targetPlayerId: oppId,
            event: {
              type: 'pairing_locked',
              battleId,
              phaseNumber: meta.phaseNumber,
              playerId,
              selfPairingLocked: Boolean(meta.pairingLockedByPlayer[oppId]),
              opponentPairingLocked: true,
              publicNotice: 'Opponent locked pairing',
              serverNowMs: nowMs,
            },
          },
        );
      }
      return { ok: true, battleId, outbound };
    }

    battle.duel_state = declarePlayerPairing(
      {
        ...battle.duel_state,
        ...(Object.keys(normFrontTargets).length > 0 ? { playerFrontTargets: normFrontTargets } : {}),
      },
      pairing,
    );
    battle.updated_at = new Date(nowMs).toISOString();
    return {
      ok: true,
      battleId,
      outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }],
    };
  }

  /* ---- SELECT SKILL (HIGHLIGHTS LIVE WITHOUT REVEALING EFFECT) ---- */
  if (action === 'select_skill') {
    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, 'ACTIVATION');
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message },
        };
      }
      const skillId = typeof msg.skillId === 'string' ? msg.skillId.trim() : '';
      const clientPlayer = toClientPlayerState(db, playerId);
      if (!skillId || !(clientPlayer.equippedSkillIds ?? []).includes(skillId)) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'SKILL_INVALID', message: 'Skill not equipped.' } }],
          error: { code: 'SKILL_INVALID', message: 'Skill not equipped.' },
        };
      }
      const seq = nextMoveSeq(meta, playerId);
      const normTarget = normalizePalaceSlot(msg.target);
      const oppId = getOpponentId(meta, playerId);
      setPvpMeta(battle, meta);
      return {
        ok: true,
        battleId,
        outbound: [
          {
            targetPlayerId: oppId,
            event: {
              type: 'opponent_move',
              battleId,
              playerId,
              action: 'skill_select' satisfies OpponentMoveAction,
              slot: normTarget ?? null,
              cardInstanceIdHidden: true,
              cardBackId: null,
              skillId: 'hidden',
              target: normTarget ?? null,
              seq,
              occupiedCount: countOccupiedSlots(meta.slotStateByPlayer[playerId]),
            },
          },
        ],
      };
    }
    return { ok: true, battleId, outbound: [] };
  }

  /* ---- PHASE 2 FLEX ACTIONS (SWAP / TRIBUTE / HOLD) ---- */
  if (action === 'phase2_swap' || action === 'phase2_tribute' || action === 'phase2_hold') {
    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, 'ACTIVATION');
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message },
        };
      }
    }
    const activeDuel = meta ? meta.duels_by_player[playerId]! : battle.duel_state;
    let nextDuel = activeDuel;
    if (action === 'phase2_swap') {
      const reserveCardId = String(msg.reserveCardId ?? '');
      const handCardId = String(msg.handCardId ?? '');
      const swapRes = applyFlexCardSwap(activeDuel, { reserveCardId, handCardId });
      if (swapRes.error) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'FLEX_INVALID', message: swapRes.error } }],
          error: { code: 'FLEX_INVALID', message: swapRes.error },
        };
      }
      nextDuel = swapRes.nextState;
    } else if (action === 'phase2_tribute') {
      const reserveCardId = String(msg.reserveCardId ?? '');
      const tribRes = applyFlexCardTribute(activeDuel, { reserveCardId });
      if (tribRes.error) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'FLEX_INVALID', message: tribRes.error } }],
          error: { code: 'FLEX_INVALID', message: tribRes.error },
        };
      }
      nextDuel = tribRes.nextState;
    }

    if (meta) {
      meta.duels_by_player[playerId] = nextDuel;
      setPvpMeta(battle, meta);
    } else {
      battle.duel_state = nextDuel;
    }
    battle.updated_at = new Date(nowMs).toISOString();
    return {
      ok: true,
      battleId,
      outbound: [
        {
          targetPlayerId: playerId,
          event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs),
        },
      ],
    };
  }

  /* ---- USE / ACTIVATE SKILL (STAGE 1 ACTIVATION, HIDDEN UNTIL CLASH) ---- */
  if (action === 'use_skill' || action === 'activate_skill') {
    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, 'ACTIVATION');
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message },
        };
      }
    }
    const skillId = String(msg.skillId ?? '');
    const clientPlayer = toClientPlayerState(db, playerId);
    const skill = (clientPlayer.dynamicSkills ?? []).find((s) => s.skill_id === skillId);
    if (!skill || !(clientPlayer.equippedSkillIds ?? []).includes(skillId)) {
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'SKILL_INVALID', message: 'Skill not equipped.' } }],
        error: { code: 'SKILL_INVALID', message: 'Skill not equipped.' },
      };
    }
    const normPlayerSlot = normalizePalaceSlot(msg.playerSlotRole) ?? undefined;
    const normEnemySlot = normalizePalaceSlot(msg.enemySlotRole) ?? undefined;
    const activeDuel = meta ? meta.duels_by_player[playerId]! : battle.duel_state;
    const activated = activateSkillInDuel(activeDuel, {
      skill,
      friendlyCardIds: Array.isArray(msg.friendlyCardIds) ? msg.friendlyCardIds : undefined,
      playerSlotRole: normPlayerSlot,
      enemySlotRole: normEnemySlot,
      enemyCardId: typeof msg.enemyCardId === 'string' ? msg.enemyCardId : undefined,
      nerfStat: msg.nerfStat,
      nowMs,
      cooldownReadyAtMs: clientPlayer.skillCooldowns?.[skillId] ?? 0,
    });
    if (!activated.ok) {
      const errMsg = activated.error ?? 'Skill rejected.';
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'SKILL_REJECTED', message: errMsg } }],
        error: { code: 'SKILL_REJECTED', message: errMsg },
      };
    }
    if (typeof activated.cooldownUntilMs === 'number') {
      player.skill_cooldowns = { ...(player.skill_cooldowns ?? {}), [skillId]: activated.cooldownUntilMs };
    }
    const outbound: WsOutboundEnvelope[] = [];
    if (meta) {
      meta.duels_by_player[playerId] = activated.nextDuel;
      if (activated.activation) {
        (meta.activatedSkillsThisPhase[playerId] ??= []).push(activated.activation);
      }
      (meta.pendingSkills[playerId] ??= []).push({
        skillId,
        target: normPlayerSlot ?? normEnemySlot ?? undefined,
        playerSlotRole: normPlayerSlot,
        enemySlotRole: normEnemySlot,
        friendlyCardIds: Array.isArray(msg.friendlyCardIds) ? msg.friendlyCardIds : undefined,
        enemyCardId: typeof msg.enemyCardId === 'string' ? msg.enemyCardId : undefined,
        nerfStat: msg.nerfStat,
        activatedAt: nowMs,
      });
      const seq = nextMoveSeq(meta, playerId);
      const oppId = getOpponentId(meta, playerId);
      const targetSlot = normPlayerSlot ?? normEnemySlot ?? null;
      outbound.push({
        targetPlayerId: oppId,
        event: {
          type: 'opponent_move',
          battleId,
          playerId,
          action: 'skill_select' satisfies OpponentMoveAction,
          slot: targetSlot,
          cardInstanceIdHidden: true,
          cardBackId: null,
          skillId: 'hidden',
          target: targetSlot,
          seq,
          occupiedCount: countOccupiedSlots(meta.slotStateByPlayer[playerId]),
        },
      });
      setPvpMeta(battle, meta);
    } else {
      battle.duel_state = activated.nextDuel;
    }
    battle.updated_at = new Date(nowMs).toISOString();
    outbound.push({
      targetPlayerId: playerId,
      event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs),
    });
    return {
      ok: true,
      battleId,
      outbound,
    };
  }

  /* ---- END STAGE 1 ACTIVATION / END STAGE 2 BATTLE DECLARATION ---- */
  if (
    action === 'end_phase' ||
    action === 'end_turn' ||
    action === 'end_phase_activation' ||
    action === 'end_phase_battle'
  ) {
    if (battle.status === 'FINISHED') {
      return {
        ok: true,
        battleId,
        outbound: [
          {
            targetPlayerId: playerId,
            event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs),
          },
        ],
      };
    }

    if (meta) {
      const isActivationStage = meta.turnStage === 'ACTIVATION' || meta.turnStage === 'FIRST_PLAYER_TURN';
      const isBattleDeclStage = meta.turnStage === 'BATTLE_DECLARATION' || meta.turnStage === 'SECOND_PLAYER_TURN';

      // Enforce explicit stage intent mismatch cleanly
      if (action === 'end_phase_activation' && isBattleDeclStage) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'WRONG_STAGE', message: 'Activation already ended — currently in Battle Declaration.' } }],
          error: { code: 'WRONG_STAGE', message: 'Wrong stage.' },
        };
      }
      if (action === 'end_phase_battle' && isActivationStage) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'WRONG_STAGE', message: 'Lock Activation first before locking Battle Declaration.' } }],
          error: { code: 'WRONG_STAGE', message: 'Wrong stage.' },
        };
      }

      if (isActivationStage) {
        // Idempotent repeat press when already locked
        if (meta.activationLockedByPlayer?.[playerId]) {
          return {
            ok: true,
            battleId,
            outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }],
          };
        }
        const turnGate = assertTurnWindowForPlayer(meta, playerId, 'ACTIVATION');
        if (!turnGate.ok) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: turnGate.code, message: turnGate.message } }],
            error: { code: turnGate.code, message: turnGate.message },
          };
        }

        const prevSlots = { ...(meta.slots_by_player[playerId] ?? {}) };
        const requestedSlots = sanitizeSlotsMap(msg.slots);
        const mergedSlots: Partial<Record<RoleSlot, string | null>> = {
          ...prevSlots,
          ...requestedSlots,
        };
        const activeDuel = meta.duels_by_player[playerId]!;
        const ownership = verifySlotsOwnership(db, playerId, activeDuel, mergedSlots);
        if (!ownership.ok) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'ILLEGAL_CARD', message: ownership.error } }],
            error: { code: 'ILLEGAL_CARD', message: ownership.error },
          };
        }
        const applied = applyRequestedFormationSlots(activeDuel, mergedSlots);
        if (applied.error) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: player.telegram_id,
              ip: 'ws',
              device_fingerprint: 'ws',
              event_type: 'ANTI_CHEAT_ILLEGAL_PALACE_SLOT',
              severity: 'MEDIUM',
              details: `end_phase_activation rejected in ${battleId}: ${applied.error}`,
            }),
          );
          const code = applied.error === 'Mage chamber: Support only' ? 'ILLEGAL_SLOT' : 'ILLEGAL_CARD';
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code, message: applied.error } }],
            error: { code, message: applied.error },
          };
        }

        const moveEvents = emitSlotDiffMoves(battle, meta, playerId, prevSlots, mergedSlots);
        meta.slots_by_player[playerId] = mergedSlots;
        let nextDuel = applied.nextState;
        if (msg.mageTarget === 'FRONT_LEFT' || msg.mageTarget === 'FRONT_RIGHT' || msg.mageTarget === 'ALL') {
          meta.mageTargetByPlayer[playerId] = msg.mageTarget;
          nextDuel = selectMageTargetSlot(nextDuel, msg.mageTarget);
        }
        meta.duels_by_player[playerId] = nextDuel;
        meta.activationLockedByPlayer[playerId] = true;
        meta.locked_by_player[playerId] = true;

        const bothLocked =
          Boolean(meta.activationLockedByPlayer[meta.player_a_id]) &&
          Boolean(meta.activationLockedByPlayer[meta.player_b_id]);
        if (bothLocked) {
          const stage2 = transitionActivationToBattleDeclaration(db, battle, meta, nowMs);
          return {
            ok: true,
            battleId,
            outbound: [...moveEvents, ...stage2.outbound],
            scheduleTurnTimer: stage2.nextTimer,
            clearTurnTimerBattleId: stage2.clearTimer ? battleId : undefined,
          };
        }

        setPvpMeta(battle, meta);
        battle.updated_at = new Date(nowMs).toISOString();
        const oppId = getOpponentId(meta, playerId);
        return {
          ok: true,
          battleId,
          outbound: [
            ...moveEvents,
            {
              targetPlayerId: playerId,
              event: {
                type: 'activation_locked',
                battleId,
                phaseNumber: meta.phaseNumber,
                playerId,
                selfActivationLocked: true,
                opponentActivationLocked: Boolean(meta.activationLockedByPlayer[oppId]),
                serverNowMs: nowMs,
              },
            },
            {
              targetPlayerId: oppId,
              event: {
                type: 'activation_locked',
                battleId,
                phaseNumber: meta.phaseNumber,
                playerId,
                selfActivationLocked: Boolean(meta.activationLockedByPlayer[oppId]),
                opponentActivationLocked: true,
                publicNotice: 'Opponent locked Activation',
                serverNowMs: nowMs,
              },
            },
            { targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) },
            { targetPlayerId: oppId, event: buildWsBattleSnapshotForPlayer(db, battle, oppId, nowMs) },
          ],
        };
      }

      if (isBattleDeclStage) {
        if (meta.pairingLockedByPlayer?.[playerId]) {
          return {
            ok: true,
            battleId,
            outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }],
          };
        }
        const turnGate = assertTurnWindowForPlayer(meta, playerId, 'BATTLE_DECLARATION');
        if (!turnGate.ok) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: turnGate.code, message: turnGate.message } }],
            error: { code: turnGate.code, message: turnGate.message },
          };
        }

        if (typeof msg.pairing === 'string' && msg.pairing.trim()) {
          const rawP = msg.pairing.trim().toUpperCase();
          if (rawP === 'ALIGNED' || rawP === 'SWAPPED' || rawP === 'SINGLE_LEFT' || rawP === 'SINGLE_RIGHT') {
            meta.pairingByPlayer[playerId] = rawP;
            meta.duels_by_player[playerId] = declarePlayerPairing(meta.duels_by_player[playerId]!, rawP);
          }
        }
        if (msg.frontTargets && typeof msg.frontTargets === 'object') {
          const normTargets: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>> = {};
          for (const [k, v] of Object.entries(msg.frontTargets)) {
            const nk = normalizePalaceSlot(k);
            const nv = normalizePalaceSlot(v);
            if ((nk === 'WARRIOR' || nk === 'SENTINEL') && (nv === 'WARRIOR' || nv === 'SENTINEL')) {
              normTargets[nk] = nv;
            }
          }
          if (Object.keys(normTargets).length > 0) {
            meta.frontTargetsByPlayer[playerId] = normTargets;
            meta.duels_by_player[playerId] = {
              ...meta.duels_by_player[playerId]!,
              playerFrontTargets: normTargets,
            };
          }
        }

        meta.pairingLockedByPlayer[playerId] = true;
        meta.locked_by_player[playerId] = true;
        meta.secondFormation = { ...(meta.slots_by_player[playerId] ?? {}) };

        const bothLocked =
          Boolean(meta.pairingLockedByPlayer[meta.player_a_id]) &&
          Boolean(meta.pairingLockedByPlayer[meta.player_b_id]);
        if (bothLocked) {
          const resolved = resolveSharedPvpClash(db, battle, meta, nowMs);
          return {
            ok: true,
            battleId,
            outbound: resolved.outbound,
            scheduleTurnTimer: resolved.nextTimer,
            clearTurnTimerBattleId: resolved.clearTimer ? battleId : undefined,
          };
        }

        setPvpMeta(battle, meta);
        battle.updated_at = new Date(nowMs).toISOString();
        const oppId = getOpponentId(meta, playerId);
        return {
          ok: true,
          battleId,
          outbound: [
            {
              targetPlayerId: playerId,
              event: {
                type: 'pairing_locked',
                battleId,
                phaseNumber: meta.phaseNumber,
                playerId,
                selfPairingLocked: true,
                opponentPairingLocked: Boolean(meta.pairingLockedByPlayer[oppId]),
                serverNowMs: nowMs,
              },
            },
            {
              targetPlayerId: oppId,
              event: {
                type: 'pairing_locked',
                battleId,
                phaseNumber: meta.phaseNumber,
                playerId,
                selfPairingLocked: Boolean(meta.pairingLockedByPlayer[oppId]),
                opponentPairingLocked: true,
                publicNotice: 'Opponent locked pairing',
                serverNowMs: nowMs,
              },
            },
            { targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) },
            { targetPlayerId: oppId, event: buildWsBattleSnapshotForPlayer(db, battle, oppId, nowMs) },
          ],
        };
      }

      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'BATTLE_NOT_ACCEPTING_MOVES', message: 'Battle stage is not currently open.' } }],
        error: { code: 'BATTLE_NOT_ACCEPTING_MOVES', message: 'Invalid battle stage.' },
      };
    }

    // Bot battle: resolve immediately against deterministic bot AI
    const requestedSlots = sanitizeSlotsMap(msg.slots);
    const ownership = verifySlotsOwnership(db, playerId, battle.duel_state, requestedSlots);
    if (!ownership.ok) {
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'ILLEGAL_CARD', message: ownership.error } }],
        error: { code: 'ILLEGAL_CARD', message: ownership.error },
      };
    }

    const rawPairing = typeof msg.pairing === 'string' ? msg.pairing.trim().toUpperCase() : undefined;
    const pairing: PairingDeclaration | undefined =
      rawPairing === 'ALIGNED' || rawPairing === 'SWAPPED' || rawPairing === 'SINGLE_LEFT' || rawPairing === 'SINGLE_RIGHT'
        ? rawPairing
        : undefined;
    const normTargets: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>> = {};
    if (msg.frontTargets && typeof msg.frontTargets === 'object') {
      for (const [k, v] of Object.entries(msg.frontTargets)) {
        const nk = normalizePalaceSlot(k);
        const nv = normalizePalaceSlot(v);
        if ((nk === 'WARRIOR' || nk === 'SENTINEL') && (nv === 'WARRIOR' || nv === 'SENTINEL')) {
          normTargets[nk] = nv;
        }
      }
    }

    const cfg = getBattleConfigSnapshot(battle);
    const clientPlayer = toClientPlayerState(db, playerId);
    const prePlayerHp = battle.duel_state.playerRawHp ?? battle.duel_state.playerHp;
    const preOppHp = battle.duel_state.opponentRawHp ?? battle.duel_state.opponentHp;
    const sim = simulateDeterministicTurn(
      { ...battle.duel_state, unlimitedTurns: cfg.hardRoundCapEnabled === false },
      {
        seed: battle.seed,
        nonce: battle.nonce,
        slots: requestedSlots,
        pairing,
        mageTarget: msg.mageTarget,
        frontTargets: Object.keys(normTargets).length > 0 ? normTargets : undefined,
        allowAutoFill: Boolean(msg.timeoutAutoAssign),
        shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
        sovereignsEchoEquipped: hasSovereignsEchoEquipped(clientPlayer),
        effectRegistry: clientPlayer.dynamicEffects,
      },
    );
    if (sim.error) {
      const code = sim.error === 'Mage chamber: Support only' ? 'ILLEGAL_SLOT' : 'TURN_ERROR';
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: 'error', code, message: sim.error } }],
        error: { code, message: sim.error },
      };
    }

    const nowIso = new Date(nowMs).toISOString();
    battle.duel_state = sim.finalState;
    battle.resolved_state = sim.clashedState;
    battle.updated_at = nowIso;
    let updatedPlayer = clientPlayer;
    let rpDelta = 0;
    let coresDelta = 0;
    const outcomeHash = computeOutcomeHash(sim.finalState, battle.seed, battle.nonce);
    const ended = sim.finalState.phase === 'DUEL_END';
    const endReason: BattleEndReason | null = ended
      ? (sim.finalState.matchEndReason ??
        (sim.finalState.playerHp <= 0 || sim.finalState.opponentHp <= 0
          ? sim.finalState.winner === 'DRAW' && cfg.compareRawHpOnMutualZero === false
            ? 'DRAW'
            : 'HP_ZERO'
          : 'EXHAUSTION'))
      : null;

    if (ended) {
      battle.status = 'FINISHED';
      battle.outcome_hash = outcomeHash;
      battle.used_outcome_hashes.push(outcomeHash);
      const won = sim.finalState.winner === 'PLAYER';
      const isDraw = sim.finalState.winner === 'DRAW';
      const settled = persistEndOfDuelForPlayer(db, playerId, battleId, sim.finalState, won, isDraw, nowIso);
      updatedPlayer = settled.updatedPlayer;
      rpDelta = settled.rpDelta;
      coresDelta = settled.coresDelta;
    }

    const revealDurationMs = Math.max(1_500, Math.min(3_000, Math.round(cfg.revealDurationMs ?? WS_CONSTANTS.CLASH_ANIM_MS)));
    const actMs = Math.max(5_000, (cfg.activationTimerSeconds ?? 20) * 1000);
    const nextCountdown = ended ? nowMs : nowMs + revealDurationMs + actMs;
    const supplyUpdates = buildSupplyUpdatesForPlayers(db, [playerId]);
    const rawAfterPlayer = sim.finalState.playerRawHp ?? sim.finalState.playerHp;
    const rawAfterOpp = sim.finalState.opponentRawHp ?? sim.finalState.opponentHp;
    const matchEndPayload = ended
      ? {
          reason: endReason,
          winnerId: sim.finalState.winner === 'PLAYER' ? playerId : sim.finalState.winner === 'OPPONENT' ? 'BOT' : null,
          isDraw: sim.finalState.winner === 'DRAW',
          rawHpComparison: {
            [playerId]: rawAfterPlayer,
            BOT: rawAfterOpp,
            decidedByRawHp: sim.finalState.playerHp <= 0 && sim.finalState.opponentHp <= 0 && rawAfterPlayer !== rawAfterOpp && cfg.compareRawHpOnMutualZero !== false,
          },
        }
      : null;
    const outbound: WsOutboundEnvelope[] = [
      {
        targetPlayerId: playerId,
        event: {
          type: 'clash_resolved',
          battleId,
          phaseNumber: sim.clashedState.turn,
          turn: sim.clashedState.turn,
          clashStartAt: nowMs,
          revealDurationMs,
          rawHpBefore: { [playerId]: prePlayerHp, BOT: preOppHp },
          rawHpAfter: { [playerId]: rawAfterPlayer, BOT: rawAfterOpp },
          displayHp: { [playerId]: Math.max(0, sim.finalState.playerHp), BOT: Math.max(0, sim.finalState.opponentHp) },
          snapshotUsed: sim.clashedState.lastClash?.snapshotUsed ?? null,
          destroyed: sim.clashedState.lastClash?.destroyed ?? [],
          clashedDuel: sim.clashedState,
          nextDuel: sanitizeDuelForClient(sim.finalState),
          revealedPlayerPairing: sim.clashedState.playerPairing ?? 'ALIGNED',
          revealedOpponentPairing: sim.clashedState.opponentPairing ?? 'ALIGNED',
          player: updatedPlayer,
          activationDeadline: ended ? null : nextCountdown,
          countdownEndsAt: nextCountdown,
          rewardsBlocked: false,
          supplyUpdates,
          battleEnded: ended,
          endReason,
          matchEnd: matchEndPayload,
          outcomeHash,
          serverNowMs: nowMs,
        },
      },
    ];
    if (ended) {
      outbound.push({
        targetPlayerId: playerId,
        event: {
          type: 'battle_end',
          battleId,
          reason: endReason,
          winner: sim.finalState.winner ?? 'DRAW',
          isDraw: sim.finalState.winner === 'DRAW',
          phaseNumber: sim.clashedState.turn,
          rpDelta,
          coresDelta,
          supplyUpdates,
          graveyardPlayer: sim.finalState.playerGraveyard,
          graveyardOpponent: sim.finalState.opponentGraveyard,
          outcomeHash,
          nextDuel: sanitizeDuelForClient(sim.finalState),
          player: updatedPlayer,
          serverNowMs: nowMs,
        },
      });
    }
    return { ok: true, battleId, outbound };
  }

  return {
    ok: false,
    outbound: [
      { targetPlayerId: playerId, event: { type: 'error', code: 'UNKNOWN_ACTION', message: `Unknown WS action '${action}'.` } },
    ],
    error: { code: 'UNKNOWN_ACTION', message: `Unknown WS action '${action}'.` },
  };
}

export function getActivePvpOpponentId(battle: BattleRecord, playerId: string): string | null {
  const meta = getPvpMeta(battle);
  if (!meta) return null;
  return getOpponentId(meta, playerId);
}

export function sanitizeCardIdList(cards: ShadowCard[]): string[] {
  return cards.map((c) => c.id);
}
