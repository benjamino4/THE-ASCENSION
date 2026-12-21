import crypto from 'node:crypto';
import { getPlayerSkillMonarchLevel } from '../src/arenaEngine.ts';
import {
  createBattleStateFromPlayer,
  sanitizeDuelForClient,
} from '../src/gameCore.ts';
import {
  DEFAULT_GAME_CONFIG,
  getRankOrderIndex,
  isLivingCardArtActive,
  type ArenaMode,
  type GlobalGameConfig,
  type MatchmakingOpponentInfo,
} from '../src/gameState.ts';
import { computeScenarioRuleModifier } from './registry.ts';
import {
  buildAiOpponentPoolForRank,
  getActiveScenarioForPlayer,
  getPlayerCombinedDeck,
  hydrateDbDefaults,
  pickRankMatchedBot,
  toClientPlayerState,
  type BotProfileRecord,
  type DatabaseState,
  type MatchmakingQueueEntry,
} from './store.ts';

export const QUEUE_STALE_MS = 35_000;
export const QUEUE_MATCHED_TTL_MS = 120_000;
export const RANK_WIDEN_AFTER_MS = 10_000;
export const AUTO_BOT_FALLBACK_MS = 10_000;

export function buildAutoBotFallbackNotice(botName: string): string {
  return `No real opponents nearby — matching you with an equal-rank Gate Bot (${botName} • Same Rank).`;
}

export function toSuggestedBotInfo(bot: BotProfileRecord | null): MatchmakingOpponentInfo | null {
  if (!bot) return null;
  return {
    type: 'BOT',
    id: bot.bot_id,
    botId: bot.bot_id,
    name: bot.name,
    rank: bot.rank,
    rp: bot.rp ?? 100,
    wins: bot.wins,
    losses: bot.losses,
    difficulty: bot.difficulty,
  };
}

export function pruneStaleQueue(db: DatabaseState, nowMs = Date.now()): number {
  hydrateDbDefaults(db);
  const q = db.matchmaking_queue ?? {};
  let removed = 0;
  for (const [pid, entry] of Object.entries(q)) {
    const hb = Date.parse(entry.last_heartbeat || entry.joined_at);
    const age = Number.isFinite(hb) ? nowMs - hb : QUEUE_STALE_MS + 1;
    if (entry.matched_battle_id) {
      if (age > QUEUE_MATCHED_TTL_MS) {
        delete q[pid];
        removed += 1;
      }
    } else if (age > QUEUE_STALE_MS) {
      delete q[pid];
      removed += 1;
    }
  }
  return removed;
}

export function getRankTierDistance(rankA: string, rankB: string): number {
  return Math.abs(getRankOrderIndex(rankA as never) - getRankOrderIndex(rankB as never));
}

function buildPvpOpponentPool(db: DatabaseState, targetPlayerId: string) {
  const deck = getPlayerCombinedDeck(db, targetPlayerId);
  const equipped = deck.filter((c) => c.equipped);
  const source = equipped.length >= 3 ? equipped : deck;
  if (source.length < 3) return undefined;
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
    effectId: c.effectId,
    ...(c.effectParams ? { effectParams: c.effectParams } : {}),
    starTier: c.starTier,
    artMotifKey: c.artMotifKey,
    visualColor: c.visualColor,
    shadowExtractable: c.shadowExtractable,
  }));
}

function createMatchedPvpBattle(
  db: DatabaseState,
  ownerPlayerId: string,
  opponentPlayerId: string,
  mode: ArenaMode,
  fromScenario: boolean,
) {
  const owner = db.players[ownerPlayerId]!;
  const opp = db.players[opponentPlayerId]!;
  const clientPlayer = toClientPlayerState(db, ownerPlayerId);
  const activeScenarioRecord = fromScenario ? getActiveScenarioForPlayer(db, owner) : null;
  const activeScenario = computeScenarioRuleModifier(activeScenarioRecord);
  const duel = createBattleStateFromPlayer({
    deck: getPlayerCombinedDeck(db, ownerPlayerId),
    deckSlots: clientPlayer.deckSlots,
    shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
    mode,
    playerName: clientPlayer.username,
    playerRank: clientPlayer.rank,
    playerWinStreak: clientPlayer.streak,
    isFinalTrial: false,
    fromScenario,
    customOpponentPool: buildPvpOpponentPool(db, opponentPlayerId) ?? buildAiOpponentPoolForRank(db, opp.rank),
    opponentName: opp.username,
    opponentRank: opp.rank,
    opponentRankLabel: `${opp.rank}-RANK CHALLENGER`,
    activeScenario,
    unlimitedTurns: true,
    maxTurns: 999,
    balanceConfig: db.game_config,
    playerLivingArt: Boolean(clientPlayer.livingCardArt),
    opponentLivingArt: isLivingCardArtActive({
      livingCardArt: Boolean(opp.living_card_art || opp.unlocked_living_art),
      livingCardArtExpiresAt: opp.living_card_art_expires_at ?? null,
    }),
  });

  const battleId = `btl-pvp-${crypto.randomBytes(8).toString('hex')}`;
  const seed = crypto.randomBytes(16).toString('hex');
  const nonce = crypto.randomBytes(8).toString('hex');
  const nowIso = new Date().toISOString();

  const cfgSnapshot: GlobalGameConfig = { ...DEFAULT_GAME_CONFIG, ...(db.game_config ?? {}) };
  db.battles[battleId] = {
    battle_id: battleId,
    mode,
    seed,
    nonce,
    player_ids: [ownerPlayerId, opponentPlayerId],
    from_scenario: fromScenario,
    is_final_trial: false,
    balance_config_snapshot: cfgSnapshot,
    deploy_state: null,
    resolved_state: null,
    duel_state: duel,
    outcome_hash: null,
    used_outcome_hashes: [],
    status: 'PLANNING',
    created_at: nowIso,
    updated_at: nowIso,
  };

  return {
    battleId,
    seed,
    nonce,
    duel: sanitizeDuelForClient(duel),
    opponent: {
      type: 'PLAYER',
      playerId: opp.player_id,
      name: opp.username,
      rank: opp.rank,
      rp: opp.rp,
      wins: opp.wins,
      losses: opp.losses,
    } satisfies MatchmakingOpponentInfo,
  };
}

function tryPairQueuedPlayer(
  db: DatabaseState,
  seeker: MatchmakingQueueEntry,
  nowMs: number,
) {
  const q = db.matchmaking_queue ?? {};
  const seekerWaited = Math.max(0, nowMs - Date.parse(seeker.joined_at));
  const seekerTolerance = seekerWaited >= RANK_WIDEN_AFTER_MS ? 2 : 1;

  const candidates = Object.values(q)
    .filter(
      (other) =>
        other.player_id !== seeker.player_id &&
        !other.matched_battle_id &&
        other.mode === seeker.mode &&
        Boolean(db.players[other.player_id]) &&
        !db.players[other.player_id]?.banned,
    )
    .sort((a, b) => {
      const distA = getRankTierDistance(seeker.rank, a.rank);
      const distB = getRankTierDistance(seeker.rank, b.rank);
      if (distA !== distB) return distA - distB;
      return Date.parse(a.joined_at) - Date.parse(b.joined_at);
    });

  for (const partner of candidates) {
    const partnerWaited = Math.max(0, nowMs - Date.parse(partner.joined_at));
    const partnerTolerance = partnerWaited >= RANK_WIDEN_AFTER_MS ? 2 : 1;
    const dist = getRankTierDistance(seeker.rank, partner.rank);
    if (dist > Math.max(seekerTolerance, partnerTolerance)) {
      continue;
    }

    const seekerBattle = createMatchedPvpBattle(
      db,
      seeker.player_id,
      partner.player_id,
      seeker.mode,
      seeker.from_scenario,
    );
    const partnerBattle = createMatchedPvpBattle(
      db,
      partner.player_id,
      seeker.player_id,
      partner.mode,
      partner.from_scenario,
    );

    // Record match details on partner entry so their next poll retrieves it
    partner.matched_battle_id = partnerBattle.battleId;
    partner.matched_seed = partnerBattle.seed;
    partner.matched_nonce = partnerBattle.nonce;
    partner.matched_opponent = partnerBattle.opponent;
    partner.last_heartbeat = new Date(nowMs).toISOString();

    // Remove seeker entry now that seeker immediately receives the match
    delete q[seeker.player_id];

    return {
      matchStatus: 'MATCHED' as const,
      ...seekerBattle,
    };
  }

  return null;
}

export function joinServerMatchmaking(
  db: DatabaseState,
  playerId: string,
  opts: { mode?: ArenaMode; fromScenario?: boolean; nowMs?: number } = {},
) {
  hydrateDbDefaults(db);
  const nowMs = opts.nowMs ?? Date.now();
  pruneStaleQueue(db, nowMs);

  const player = db.players[playerId];
  if (!player) {
    return { ok: false as const, status: 404, error: 'Player not found.' };
  }
  const mode: ArenaMode = '1v1';
  const fromScenario = Boolean(opts.fromScenario);
  const q = db.matchmaking_queue ?? (db.matchmaking_queue = {});

  delete q[playerId];

  const entry: MatchmakingQueueEntry = {
    queue_id: `mq-${crypto.randomBytes(6).toString('hex')}`,
    player_id: player.player_id,
    telegram_id: player.telegram_id,
    username: player.username,
    rank: player.rank,
    rp: player.rp,
    wins: player.wins,
    losses: player.losses,
    mode,
    from_scenario: fromScenario,
    joined_at: new Date(nowMs).toISOString(),
    last_heartbeat: new Date(nowMs).toISOString(),
  };

  const immediate = tryPairQueuedPlayer(db, entry, nowMs);
  const suggestedBot = toSuggestedBotInfo(pickRankMatchedBot(db, player.rank));
  if (immediate) {
    return {
      ok: true as const,
      status: 200,
      matchStatus: immediate.matchStatus,
      battleId: immediate.battleId,
      seed: immediate.seed,
      nonce: immediate.nonce,
      duel: immediate.duel,
      opponent: immediate.opponent,
      waitedMs: 0,
      suggestedBot,
    };
  }

  q[playerId] = entry;
  return {
    ok: true as const,
    status: 200,
    matchStatus: 'WAITING' as const,
    queueId: entry.queue_id,
    waitedMs: 0,
    queueDepth: Object.values(q).filter((e) => !e.matched_battle_id && e.mode === mode).length,
    suggestedBot,
  };
}

export function pollServerMatchmaking(
  db: DatabaseState,
  playerId: string,
  nowMs = Date.now(),
) {
  hydrateDbDefaults(db);
  pruneStaleQueue(db, nowMs);

  const player = db.players[playerId];
  if (!player) {
    return { ok: false as const, status: 404, error: 'Player not found.' };
  }
  const q = db.matchmaking_queue ?? {};
  const entry = q[playerId];
  if (!entry) {
    return { ok: false as const, status: 404, error: 'Not currently in matchmaking queue.' };
  }

  entry.last_heartbeat = new Date(nowMs).toISOString();
  const suggestedBot = toSuggestedBotInfo(pickRankMatchedBot(db, player.rank));
  const waitedMs = Math.max(0, nowMs - Date.parse(entry.joined_at));

  if (entry.matched_battle_id && db.battles[entry.matched_battle_id]) {
    const battle = db.battles[entry.matched_battle_id]!;
    const out = {
      ok: true as const,
      status: 200,
      matchStatus: 'MATCHED' as const,
      battleId: battle.battle_id,
      seed: battle.seed,
      nonce: battle.nonce,
      duel: sanitizeDuelForClient(battle.duel_state),
      opponent: entry.matched_opponent ?? null,
      waitedMs,
      suggestedBot,
    };
    delete q[playerId];
    return out;
  }

  const matched = tryPairQueuedPlayer(db, entry, nowMs);
  if (matched) {
    return {
      ok: true as const,
      status: 200,
      matchStatus: 'MATCHED' as const,
      battleId: matched.battleId,
      seed: matched.seed,
      nonce: matched.nonce,
      duel: matched.duel,
      opponent: matched.opponent,
      waitedMs,
      suggestedBot,
      autoMatchedBot: false,
    };
  }

  // Real players are always preferred during the first 10 seconds.
  // Once 10s elapses without a real opponent, auto-match an equal-rank Gate Bot.
  if (waitedMs >= AUTO_BOT_FALLBACK_MS) {
    const autoBot = botFallbackServerMatchmaking(db, playerId, {
      mode: entry.mode,
      fromScenario: entry.from_scenario,
    });
    if (autoBot.ok) {
      return {
        ...autoBot,
        waitedMs,
        suggestedBot,
        autoMatchedBot: true,
        notice: buildAutoBotFallbackNotice(autoBot.opponent.name),
      };
    }
  }

  return {
    ok: true as const,
    status: 200,
    matchStatus: 'WAITING' as const,
    queueId: entry.queue_id,
    waitedMs,
    autoBotFallbackInMs: Math.max(0, AUTO_BOT_FALLBACK_MS - waitedMs),
    queueDepth: Object.values(q).filter((e) => !e.matched_battle_id && e.mode === entry.mode).length,
    suggestedBot,
  };
}

export function cancelServerMatchmaking(db: DatabaseState, playerId: string) {
  hydrateDbDefaults(db);
  const q = db.matchmaking_queue ?? {};
  const existed = Boolean(q[playerId]);
  delete q[playerId];
  return { ok: true as const, status: 200, cancelled: existed };
}

export function botFallbackServerMatchmaking(
  db: DatabaseState,
  playerId: string,
  opts: { mode?: ArenaMode; fromScenario?: boolean; botId?: string } = {},
) {
  hydrateDbDefaults(db);
  const player = db.players[playerId];
  if (!player) {
    return { ok: false as const, status: 404, error: 'Player not found.' };
  }
  const q = db.matchmaking_queue ?? {};
  delete q[playerId];

  const mode: ArenaMode = '1v1';
  const fromScenario = Boolean(opts.fromScenario);
  const matchedBot = pickRankMatchedBot(db, player.rank, opts.botId);
  const effectiveRank = matchedBot?.rank ?? player.rank;
  const customOpponentPool = buildAiOpponentPoolForRank(db, effectiveRank, matchedBot?.bot_id);

  const clientPlayer = toClientPlayerState(db, playerId);
  const activeScenarioRecord = fromScenario ? getActiveScenarioForPlayer(db, player) : null;
  const activeScenario = computeScenarioRuleModifier(activeScenarioRecord);
  const duel = createBattleStateFromPlayer({
    deck: getPlayerCombinedDeck(db, playerId),
    deckSlots: clientPlayer.deckSlots,
    shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
    mode,
    playerName: clientPlayer.username,
    playerRank: clientPlayer.rank,
    playerWinStreak: clientPlayer.streak,
    isFinalTrial: false,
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
  const nowIso = new Date().toISOString();

  const cfgSnapshot: GlobalGameConfig = { ...DEFAULT_GAME_CONFIG, ...(db.game_config ?? {}) };
  db.battles[battleId] = {
    battle_id: battleId,
    mode,
    seed,
    nonce,
    player_ids: [playerId],
    from_scenario: fromScenario,
    is_final_trial: false,
    balance_config_snapshot: cfgSnapshot,
    deploy_state: null,
    resolved_state: null,
    duel_state: duel,
    outcome_hash: null,
    used_outcome_hashes: [],
    status: 'PLANNING',
    created_at: nowIso,
    updated_at: nowIso,
  };

  return {
    ok: true as const,
    status: 200,
    matchStatus: 'MATCHED' as const,
    battleId,
    seed,
    nonce,
    duel: sanitizeDuelForClient(duel),
    opponent: toSuggestedBotInfo(matchedBot) ?? ({
      type: 'BOT',
      name: duel.opponentName,
      rank: duel.opponentRank,
      rp: 100,
      wins: 5,
      losses: 5,
      difficulty: 'EASY',
    } satisfies MatchmakingOpponentInfo),
  };
}
