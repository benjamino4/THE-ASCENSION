import crypto from 'node:crypto';
import {
  ROLE_SLOTS,
  activateSkillInDuel,
  advanceAfterClash,
  applyFlexCardSwap,
  applyFlexCardTribute,
  assignCardToRole,
  createInitialColiseumState,
  getPlayerSkillMonarchLevel,
  hasSovereignsEchoEquipped,
  resolveFormationClash,
  type ArenaCard,
  type ColiseumDuelState,
  type FormationSlots,
  type RoleSlot,
} from '../src/arenaEngine.ts';
import {
  applyRequestedFormationSlots,
  autoAssignTimeoutFormation,
  chooseSeededOpponentFormation,
  computeOutcomeHash,
  createBattleStateFromPlayer,
  sanitizeDuelForClient,
  simulateDeterministicTurn,
} from '../src/gameCore.ts';
import {
  applyColiseumOutcome,
  applyCardDamageAndDestruction,
  getRankOrderIndex,
  isLivingCardArtActive,
  type ArenaMode,
  type MatchmakingOpponentInfo,
  type PlayerRank,
  type PlayerState,
  type ShadowCard,
} from '../src/gameState.ts';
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
  buildAiOpponentPoolForRank,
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
  TURN_PLANNING_MS: 40_000,
  DISCONNECT_GRACE_MS: 20_000,
  QUEUE_TTL_MS: 30_000,
  MAX_RANK_BRACKET_DIST: 1,
} as const;

export interface WsClientMessage {
  type?: string;
  action?: string;
  token?: string;
  initData?: string;
  mode?: ArenaMode;
  fromScenario?: boolean;
  battleId?: string;
  turn?: number;
  slots?: Partial<Record<RoleSlot, string | null>>;
  reserveCardId?: string;
  handCardId?: string | null;
  skillId?: string;
  timeoutAutoAssign?: boolean;
  botId?: string;
  t0?: number;
}

export interface WsOutgoingEvent {
  type:
    | 'authenticated'
    | 'queue_joined'
    | 'queue_cancelled'
    | 'match_found'
    | 'bot_fallback'
    | 'state_update'
    | 'clash_resolved'
    | 'supply_updated'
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
  error?: { code: string; message: string };
}

export interface PvpBattleMeta {
  is_pvp: true;
  player_a_id: string;
  player_b_id: string;
  duels_by_player: Record<string, ColiseumDuelState>;
  slots_by_player: Record<string, Partial<Record<RoleSlot, string | null>>>;
  locked_by_player: Record<string, boolean>;
  ready_by_player: Record<string, boolean>;
  countdown_ends_at: number;
  disconnected_at: Record<string, number | null>;
  disconnect_grace_ends_at: Record<string, number | null>;
  last_clash_by_player?: Record<string, ColiseumDuelState>;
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
  for (const role of ROLE_SLOTS) {
    if (role in rec) {
      const val = rec[role];
      out[role] = typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
    }
  }
  return out;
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
    balanceConfig: db.game_config,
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
    balanceConfig: db.game_config,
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
  const countdownEndsAt = nowMs + WS_CONSTANTS.CLASH_REVEAL_MS;

  const meta: PvpBattleMeta = {
    is_pvp: true,
    player_a_id: playerAId,
    player_b_id: playerBId,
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
    ready_by_player: {
      [playerAId]: false,
      [playerBId]: false,
    },
    countdown_ends_at: countdownEndsAt,
    disconnected_at: {
      [playerAId]: null,
      [playerBId]: null,
    },
    disconnect_grace_ends_at: {
      [playerAId]: null,
      [playerBId]: null,
    },
  };

  const battle: BattleRecord = {
    battle_id: battleId,
    mode: '1v1',
    seed,
    nonce,
    player_ids: [playerAId, playerBId],
    from_scenario: fromScenarioA || fromScenarioB,
    is_final_trial: false,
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

function buildFormationFromSlots(
  duel: ColiseumDuelState,
  requestedSlots: Partial<Record<RoleSlot, string | null>>,
  seed: string,
  nonce: string,
): { duel: ColiseumDuelState; formation: FormationSlots } {
  const applied = applyRequestedFormationSlots(duel, requestedSlots);
  const autoFilled = autoAssignTimeoutFormation(applied.nextState, seed, nonce);
  return {
    duel: autoFilled,
    formation: {
      WARRIOR: autoFilled.playerSlots.WARRIOR,
      SENTINEL: autoFilled.playerSlots.SENTINEL,
      MAGE: autoFilled.playerSlots.MAGE,
    },
  };
}

function swapFormationPerspectives(
  duel: ColiseumDuelState,
  oppFormation: FormationSlots,
  _shadowMonarchLevel: number,
  _sovereignsEchoEquipped: boolean,
  effectRegistry?: Record<string, unknown>,
): { clashedDuel: ColiseumDuelState; nextDuel: ColiseumDuelState } {
  const revealState: ColiseumDuelState = {
    ...duel,
    phase: 'REVEAL',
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
  const next = advanceAfterClash(clashed);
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
): PlayerState {
  const rec = db.players[playerId]!;
  const beforeClient = toClientPlayerState(db, playerId);
  const totalCores = won ? duel.coresReward + duel.mvpBonusCores : 0;
  const rpDelta = isDraw ? 0 : duel.rpReward;

  const nextClient = applyColiseumOutcome(beforeClient, {
    won,
    isDraw,
    coresDelta: totalCores,
    rpDelta,
    mode: '1v1',
    fromScenario: duel.fromScenario,
  });

  if (nextClient.cores !== rec.cores) {
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: 'CORES',
      delta_amount: nextClient.cores - rec.cores,
      balance_after: nextClient.cores,
      reason: won ? 'PVP_WIN' : isDraw ? 'PVP_DRAW' : 'PVP_LOSS',
      battle_id: battleId,
      nowIso,
    });
  }
  if (nextClient.rp !== rec.rp) {
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: 'RP',
      delta_amount: nextClient.rp - rec.rp,
      balance_after: nextClient.rp,
      reason: won ? 'PVP_WIN' : isDraw ? 'PVP_DRAW' : 'PVP_LOSS',
      battle_id: battleId,
      nowIso,
    });
  }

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
  return toClientPlayerState(db, playerId);
}

function resolveSharedPvpClash(
  db: DatabaseState,
  battle: BattleRecord,
  meta: PvpBattleMeta,
  nowMs: number,
): WsOutboundEnvelope[] {
  const pAId = meta.player_a_id;
  const pBId = meta.player_b_id;
  const clientA = toClientPlayerState(db, pAId);
  const clientB = toClientPlayerState(db, pBId);

  const builtA = buildFormationFromSlots(
    meta.duels_by_player[pAId]!,
    meta.slots_by_player[pAId] ?? {},
    battle.seed,
    `${battle.nonce}:A:${meta.duels_by_player[pAId]!.turn}`,
  );
  const builtB = buildFormationFromSlots(
    meta.duels_by_player[pBId]!,
    meta.slots_by_player[pBId] ?? {},
    battle.seed,
    `${battle.nonce}:B:${meta.duels_by_player[pBId]!.turn}`,
  );

  // Align opponent HP & shield strictly before simultaneous resolution
  const syncA: ColiseumDuelState = {
    ...builtA.duel,
    opponentHp: builtB.duel.playerHp,
    opponentMaxHp: builtB.duel.playerMaxHp,
    opponentShield: builtB.duel.playerShield,
  };
  const syncB: ColiseumDuelState = {
    ...builtB.duel,
    opponentHp: builtA.duel.playerHp,
    opponentMaxHp: builtA.duel.playerMaxHp,
    opponentShield: builtA.duel.playerShield,
  };

  const resA = swapFormationPerspectives(
    syncA,
    builtB.formation,
    getPlayerSkillMonarchLevel(clientA),
    hasSovereignsEchoEquipped(clientA),
    clientA.dynamicEffects,
  );
  const resB = swapFormationPerspectives(
    syncB,
    builtA.formation,
    getPlayerSkillMonarchLevel(clientB),
    hasSovereignsEchoEquipped(clientB),
    clientB.dynamicEffects,
  );

  // Enforce identical HP outcomes across both perspectives using A's deterministic clash numbers as canonical truth
  const canonicalAHp = resA.nextDuel.playerHp;
  const canonicalBHp = resA.nextDuel.opponentHp;
  const sharedWinner =
    canonicalAHp <= 0 && canonicalBHp <= 0
      ? 'DRAW'
      : canonicalBHp <= 0
        ? pAId
        : canonicalAHp <= 0
          ? pBId
          : null;

  resA.nextDuel = {
    ...resA.nextDuel,
    playerHp: canonicalAHp,
    opponentHp: canonicalBHp,
    phase: sharedWinner ? 'DUEL_END' : resA.nextDuel.phase,
    winner: sharedWinner === pAId ? 'PLAYER' : sharedWinner === pBId ? 'OPPONENT' : sharedWinner === 'DRAW' ? 'DRAW' : resA.nextDuel.winner,
  };
  resB.nextDuel = {
    ...resB.nextDuel,
    playerHp: canonicalBHp,
    opponentHp: canonicalAHp,
    phase: sharedWinner ? 'DUEL_END' : resB.nextDuel.phase,
    winner: sharedWinner === pBId ? 'PLAYER' : sharedWinner === pAId ? 'OPPONENT' : sharedWinner === 'DRAW' ? 'DRAW' : resB.nextDuel.winner,
  };

  const nowIso = new Date(nowMs).toISOString();
  const nextCountdown = sharedWinner ? nowMs : nowMs + WS_CONSTANTS.TURN_PLANNING_MS;

  meta.duels_by_player[pAId] = resA.nextDuel;
  meta.duels_by_player[pBId] = resB.nextDuel;
  meta.last_clash_by_player = {
    [pAId]: resA.clashedDuel,
    [pBId]: resB.clashedDuel,
  };
  meta.locked_by_player[pAId] = false;
  meta.locked_by_player[pBId] = false;
  meta.slots_by_player[pAId] = { WARRIOR: null, SENTINEL: null, MAGE: null };
  meta.slots_by_player[pBId] = { WARRIOR: null, SENTINEL: null, MAGE: null };
  meta.countdown_ends_at = nextCountdown;

  battle.duel_state = resA.nextDuel;
  battle.updated_at = nowIso;

  const outcomeHash = computeOutcomeHash(resA.nextDuel, battle.seed, battle.nonce);

  let updatedPlayerA = clientA;
  let updatedPlayerB = clientB;
  if (sharedWinner) {
    battle.status = 'FINISHED';
    battle.outcome_hash = outcomeHash;
    battle.used_outcome_hashes.push(outcomeHash);
    const aWon = sharedWinner === pAId;
    const bWon = sharedWinner === pBId;
    const isDraw = sharedWinner === 'DRAW';
    updatedPlayerA = persistEndOfDuelForPlayer(db, pAId, battle.battle_id, resA.nextDuel, aWon, isDraw, nowIso);
    updatedPlayerB = persistEndOfDuelForPlayer(db, pBId, battle.battle_id, resB.nextDuel, bWon, isDraw, nowIso);
  }

  setPvpMeta(battle, meta);
  const supplyUpdates = buildSupplyUpdatesForPlayers(db, [pAId, pBId]);

  const outbound: WsOutboundEnvelope[] = [
    {
      targetPlayerId: pAId,
      event: {
        type: 'clash_resolved',
        battleId: battle.battle_id,
        turn: resA.clashedDuel.turn,
        clashedDuel: resA.clashedDuel,
        nextDuel: sanitizeDuelForClient(resA.nextDuel),
        player: updatedPlayerA,
        countdownEndsAt: nextCountdown,
        rewardsBlocked: false,
        supplyUpdates,
        outcomeHash,
      },
    },
    {
      targetPlayerId: pBId,
      event: {
        type: 'clash_resolved',
        battleId: battle.battle_id,
        turn: resB.clashedDuel.turn,
        clashedDuel: resB.clashedDuel,
        nextDuel: sanitizeDuelForClient(resB.nextDuel),
        player: updatedPlayerB,
        countdownEndsAt: nextCountdown,
        rewardsBlocked: false,
        supplyUpdates,
        outcomeHash,
      },
    },
  ];

  if (sharedWinner) {
    outbound.push(
      {
        targetPlayerId: pAId,
        event: {
          type: 'battle_end',
          battleId: battle.battle_id,
          winner: sharedWinner === pAId ? 'PLAYER' : sharedWinner === pBId ? 'OPPONENT' : 'DRAW',
          outcomeHash,
          nextDuel: resA.nextDuel,
          player: updatedPlayerA,
        },
      },
      {
        targetPlayerId: pBId,
        event: {
          type: 'battle_end',
          battleId: battle.battle_id,
          winner: sharedWinner === pBId ? 'PLAYER' : sharedWinner === pAId ? 'OPPONENT' : 'DRAW',
          outcomeHash,
          nextDuel: resB.nextDuel,
          player: updatedPlayerB,
        },
      },
    );
  }

  return outbound;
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
    return {
      type: 'state_update',
      battleId: battle.battle_id,
      phase: battle.status === 'FINISHED' ? 'DUEL_END' : myDuel.phase,
      turn: myDuel.turn,
      countdownEndsAt: meta.countdown_ends_at,
      opponentAssignedCount: oppSummary.opponentAssignedCount,
      opponentAssignedRoles: oppSummary.opponentAssignedRoles,
      opponentLocked: Boolean(meta.locked_by_player[oppId]),
      opponentDisconnected: Boolean(meta.disconnected_at[oppId]),
      disconnectGraceEndsAt: meta.disconnect_grace_ends_at[oppId] ?? null,
      duel: sanitizeDuelForClient(myDuel),
      isPvp: true,
      serverNowMs: nowMs,
      updatedAt: battle.updated_at,
    };
  }
  return {
    type: 'state_update',
    battleId: battle.battle_id,
    phase: battle.status === 'FINISHED' ? 'DUEL_END' : battle.duel_state.phase,
    turn: battle.duel_state.turn,
    countdownEndsAt: nowMs + WS_CONSTANTS.TURN_PLANNING_MS,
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

export function handleWsDisconnectForPlayer(
  db: DatabaseState,
  playerId: string,
  nowMs = Date.now(),
): WsOutboundEnvelope[] {
  hydrateDbDefaults(db);
  const outbound: WsOutboundEnvelope[] = [];
  // Remove from matchmaking queue if still waiting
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
    const graceEndsAt = nowMs + WS_CONSTANTS.DISCONNECT_GRACE_MS;
    meta.disconnected_at[playerId] = nowMs;
    meta.disconnect_grace_ends_at[playerId] = graceEndsAt;
    setPvpMeta(battle, meta);
    battle.updated_at = new Date(nowMs).toISOString();

    outbound.push({
      targetPlayerId: oppId,
      event: {
        type: 'opponent_disconnected',
        battleId: battle.battle_id,
        disconnectedPlayerId: playerId,
        graceEndsAt,
        graceMs: WS_CONSTANTS.DISCONNECT_GRACE_MS,
        message: 'Opponent reconnecting...',
      },
    });
  }
  return outbound;
}

export function handleWsReconnectForPlayer(
  db: DatabaseState,
  playerId: string,
  battleId?: string,
  nowMs = Date.now(),
): WsOutboundEnvelope[] {
  hydrateDbDefaults(db);
  const outbound: WsOutboundEnvelope[] = [];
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
      setPvpMeta(battle, meta);
      battle.updated_at = new Date(nowMs).toISOString();
      if (wasDisconnected) {
        const oppId = getOpponentId(meta, playerId);
        outbound.push({
          targetPlayerId: oppId,
          event: {
            type: 'opponent_reconnected',
            battleId: battle.battle_id,
            reconnectedPlayerId: playerId,
            message: 'Opponent reconnected.',
          },
        });
      }
    }
    outbound.push({
      targetPlayerId: playerId,
      event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs),
    });
  }
  return outbound;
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

    // Prefer waiting real player within ±1 rank bracket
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
      const { battle, countdownEndsAt, duelA, duelB } = createSharedPvpBattleRecord(
        db,
        playerId,
        partner.player_id,
        fromScenario,
        partner.from_scenario,
        nowMs,
      );
      delete q[partner.player_id];

      return {
        ok: true,
        battleId: battle.battle_id,
        cancelBotFallbackPlayerIds: [playerId, partner.player_id],
        outbound: [
          {
            targetPlayerId: playerId,
            event: {
              type: 'match_found',
              battleId: battle.battle_id,
              seed: battle.seed,
              nonce: battle.nonce,
              duel: sanitizeDuelForClient(duelA),
              opponent: toOpponentInfo(oppPlayer),
              countdownEndsAt,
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
              seed: battle.seed,
              nonce: battle.nonce,
              duel: sanitizeDuelForClient(duelB),
              opponent: toOpponentInfo(player),
              countdownEndsAt,
              serverNowMs: nowMs,
              isPvp: true,
              autoMatchedBot: false,
            },
          },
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
            queueDepth: Object.values(q).filter((e) => !e.matched_battle_id && e.mode === '1v1').length,
            suggestedBot,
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

  /* ---- MATCHMAKING: CANCEL QUEUE ---- */
  if (action === 'cancel_queue') {
    const q = db.matchmaking_queue ?? {};
    const existed = Boolean(q[playerId]);
    delete q[playerId];
    return {
      ok: true,
      cancelBotFallbackPlayerIds: [playerId],
      outbound: [{ targetPlayerId: playerId, event: { type: 'queue_cancelled', cancelled: existed } }],
    };
  }

  /* ---- MATCHMAKING: BOT FALLBACK ---- */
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

    const battleId = `btl-bot-${crypto.randomBytes(8).toString('hex')}`;
    const seed = crypto.randomBytes(16).toString('hex');
    const nonce = crypto.randomBytes(8).toString('hex');
    const nowIso = new Date(nowMs).toISOString();
    const countdownEndsAt = nowMs + WS_CONSTANTS.CLASH_REVEAL_MS;

    db.battles[battleId] = {
      battle_id: battleId,
      mode: '1v1',
      seed,
      nonce,
      player_ids: [playerId],
      from_scenario: fromScenario,
      is_final_trial: false,
      deploy_state: { countdownEndsAt },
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
            opponent: opponentInfo,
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

  /* ---- BATTLE ACTIONS (REQUIRE battleId + OWNERSHIP) ---- */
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

  if (action === 'match_found_ack' || action === 'match_found') {
    const meta = getPvpMeta(battle);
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

  if (action === 'join_battle' || action === 'request_snapshot') {
    return {
      ok: true,
      battleId,
      outbound: handleWsReconnectForPlayer(db, playerId, battleId, nowMs),
    };
  }

  const meta = getPvpMeta(battle);

  /* ---- CLAIM FORFEIT AFTER 20s DISCONNECT GRACE ---- */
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
    };
    const oppDuel: ColiseumDuelState = {
      ...meta.duels_by_player[oppId]!,
      phase: 'DUEL_END',
      winner: 'OPPONENT',
      playerHp: 0,
    };
    meta.duels_by_player[playerId] = myDuel;
    meta.duels_by_player[oppId] = oppDuel;
    const outcomeHash = computeOutcomeHash(myDuel, battle.seed, battle.nonce);
    battle.status = 'FINISHED';
    battle.outcome_hash = outcomeHash;
    battle.used_outcome_hashes.push(outcomeHash);
    battle.updated_at = nowIso;
    setPvpMeta(battle, meta);

    const updatedMe = persistEndOfDuelForPlayer(db, playerId, battleId, myDuel, true, false, nowIso);
    const updatedOpp = persistEndOfDuelForPlayer(db, oppId, battleId, oppDuel, false, false, nowIso);

    return {
      ok: true,
      battleId,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: 'battle_end',
            battleId,
            winner: 'PLAYER',
            outcomeHash,
            nextDuel: myDuel,
            player: updatedMe,
            forfeit: true,
            reason: 'Opponent disconnected beyond 20s grace window.',
          },
        },
        {
          targetPlayerId: oppId,
          event: {
            type: 'battle_end',
            battleId,
            winner: 'OPPONENT',
            outcomeHash,
            nextDuel: oppDuel,
            player: updatedOpp,
            forfeit: true,
            reason: 'Forfeited due to disconnect timeout.',
          },
        },
      ],
    };
  }

  /* ---- ASSIGN SLOTS (LIVE SANITIZED OPPONENT PUSH) ---- */
  if (action === 'assign_slots') {
    const requestedSlots = sanitizeSlotsMap(msg.slots);
    const ownership = verifySlotsOwnership(db, playerId, meta ? meta.duels_by_player[playerId]! : battle.duel_state, requestedSlots);
    if (!ownership.ok) {
      return {
        ok: false,
        outbound: [
          { targetPlayerId: playerId, event: { type: 'error', code: 'ILLEGAL_CARD', message: ownership.error } },
        ],
        error: { code: 'ILLEGAL_CARD', message: ownership.error },
      };
    }

    if (meta) {
      if (meta.locked_by_player[playerId]) {
        return { ok: true, battleId, outbound: [] };
      }
      const prevSlots = meta.slots_by_player[playerId] ?? {};
      const mergedSlots: Partial<Record<RoleSlot, string | null>> = {
        ...prevSlots,
        ...requestedSlots,
      };
      meta.slots_by_player[playerId] = mergedSlots;
      const applied = applyRequestedFormationSlots(meta.duels_by_player[playerId]!, mergedSlots);
      meta.duels_by_player[playerId] = applied.nextState;
      setPvpMeta(battle, meta);
      battle.updated_at = new Date(nowMs).toISOString();

      const oppId = getOpponentId(meta, playerId);
      const mySummary = getAssignedRoleSummary(mergedSlots);
      return {
        ok: true,
        battleId,
        outbound: [
          {
            targetPlayerId: oppId,
            event: {
              type: 'state_update',
              battleId,
              phase: applied.nextState.phase,
              turn: applied.nextState.turn,
              countdownEndsAt: meta.countdown_ends_at,
              opponentAssignedCount: mySummary.opponentAssignedCount,
              opponentAssignedRoles: mySummary.opponentAssignedRoles,
              opponentLocked: Boolean(meta.locked_by_player[playerId]),
              serverNowMs: nowMs,
              updatedAt: battle.updated_at,
            },
          },
        ],
      };
    }

    const applied = applyRequestedFormationSlots(battle.duel_state, requestedSlots);
    battle.duel_state = applied.nextState;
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

  /* ---- PHASE 2 FLEX ACTIONS (SWAP / TRIBUTE / HOLD) ---- */
  if (action === 'phase2_swap' || action === 'phase2_tribute' || action === 'phase2_hold') {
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

  /* ---- ACTIVATE SKILL ---- */
  if (action === 'activate_skill') {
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
    const activeDuel = meta ? meta.duels_by_player[playerId]! : battle.duel_state;
    const activated = activateSkillInDuel(activeDuel, {
      skill,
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
    if (meta) {
      meta.duels_by_player[playerId] = activated.nextDuel;
      setPvpMeta(battle, meta);
    } else {
      battle.duel_state = activated.nextDuel;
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

  /* ---- END PHASE / END TURN (SERVER-AUTHORITATIVE CLASH RESOLUTION) ---- */
  if (action === 'end_phase' || action === 'end_turn') {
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

    const requestedSlots = sanitizeSlotsMap(msg.slots);
    const activeDuel = meta ? meta.duels_by_player[playerId]! : battle.duel_state;
    const ownership = verifySlotsOwnership(db, playerId, activeDuel, requestedSlots);
    if (!ownership.ok) {
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'ILLEGAL_CARD', message: ownership.error } }],
        error: { code: 'ILLEGAL_CARD', message: ownership.error },
      };
    }

    if (meta) {
      const mergedSlots: Partial<Record<RoleSlot, string | null>> = {
        ...(meta.slots_by_player[playerId] ?? {}),
        ...requestedSlots,
      };
      meta.slots_by_player[playerId] = mergedSlots;
      meta.locked_by_player[playerId] = true;
      setPvpMeta(battle, meta);
      battle.updated_at = new Date(nowMs).toISOString();

      const oppId = getOpponentId(meta, playerId);
      const bothLocked = Boolean(meta.locked_by_player[playerId] && meta.locked_by_player[oppId]);
      const timedOut = Boolean(msg.timeoutAutoAssign) && nowMs >= meta.countdown_ends_at - 1500;

      if (bothLocked || timedOut) {
        return {
          ok: true,
          battleId,
          outbound: resolveSharedPvpClash(db, battle, meta, nowMs),
        };
      }

      const mySummary = getAssignedRoleSummary(mergedSlots);
      return {
        ok: true,
        battleId,
        outbound: [
          {
            targetPlayerId: oppId,
            event: {
              type: 'state_update',
              battleId,
              phase: activeDuel.phase,
              turn: activeDuel.turn,
              countdownEndsAt: meta.countdown_ends_at,
              opponentAssignedCount: mySummary.opponentAssignedCount,
              opponentAssignedRoles: mySummary.opponentAssignedRoles,
              opponentLocked: true,
              serverNowMs: nowMs,
              updatedAt: battle.updated_at,
            },
          },
          {
            targetPlayerId: playerId,
            event: {
              type: 'state_update',
              battleId,
              phase: activeDuel.phase,
              turn: activeDuel.turn,
              countdownEndsAt: meta.countdown_ends_at,
              opponentAssignedCount: getAssignedRoleSummary(meta.slots_by_player[oppId]).opponentAssignedCount,
              opponentAssignedRoles: getAssignedRoleSummary(meta.slots_by_player[oppId]).opponentAssignedRoles,
              opponentLocked: Boolean(meta.locked_by_player[oppId]),
              selfLocked: true,
              serverNowMs: nowMs,
              updatedAt: battle.updated_at,
            },
          },
        ],
      };
    }

    // Bot battle: resolve immediately against deterministic bot AI and push clash_resolved
    const clientPlayer = toClientPlayerState(db, playerId);
    const sim = simulateDeterministicTurn(battle.duel_state, {
      seed: battle.seed,
      nonce: battle.nonce,
      slots: requestedSlots,
      allowAutoFill: Boolean(msg.timeoutAutoAssign),
      shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
      sovereignsEchoEquipped: hasSovereignsEchoEquipped(clientPlayer),
      effectRegistry: clientPlayer.dynamicEffects,
    });
    if (sim.error) {
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: 'error', code: 'TURN_ERROR', message: sim.error } }],
        error: { code: 'TURN_ERROR', message: sim.error },
      };
    }

    const nowIso = new Date(nowMs).toISOString();
    battle.duel_state = sim.finalState;
    battle.resolved_state = sim.clashedState;
    battle.updated_at = nowIso;
    let updatedPlayer = clientPlayer;
    const outcomeHash = computeOutcomeHash(sim.finalState, battle.seed, battle.nonce);

    if (sim.finalState.phase === 'DUEL_END') {
      battle.status = 'FINISHED';
      battle.outcome_hash = outcomeHash;
      battle.used_outcome_hashes.push(outcomeHash);
      const won = sim.finalState.winner === 'PLAYER';
      const isDraw = sim.finalState.winner === 'DRAW';
      updatedPlayer = persistEndOfDuelForPlayer(db, playerId, battleId, sim.finalState, won, isDraw, nowIso);
    }

    const nextCountdown = sim.finalState.phase === 'DUEL_END' ? nowMs : nowMs + WS_CONSTANTS.TURN_PLANNING_MS;
    const supplyUpdates = buildSupplyUpdatesForPlayers(db, [playerId]);
    const outbound: WsOutboundEnvelope[] = [
      {
        targetPlayerId: playerId,
        event: {
          type: 'clash_resolved',
          battleId,
          turn: sim.clashedState.turn,
          clashedDuel: sim.clashedState,
          nextDuel: sanitizeDuelForClient(sim.finalState),
          player: updatedPlayer,
          countdownEndsAt: nextCountdown,
          rewardsBlocked: false,
          supplyUpdates,
          outcomeHash,
        },
      },
    ];
    if (sim.finalState.phase === 'DUEL_END') {
      outbound.push({
        targetPlayerId: playerId,
        event: {
          type: 'battle_end',
          battleId,
          winner: sim.finalState.winner ?? 'DRAW',
          outcomeHash,
          nextDuel: sim.finalState,
          player: updatedPlayer,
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
