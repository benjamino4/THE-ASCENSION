import {
  ACTIVE_HAND_LIMIT,
  ROLE_SLOTS,
  acceptPartnerOffer,
  advanceAfterClash,
  applyFlexCardSwap,
  applyFlexCardTribute,
  assignCardToRole,
  createInitialColiseumState,
  doesCardMatchRole,
  isCardAssignedToSlot,
  resolveClaimLeadershipClash,
  resolveFormationClash,
  resolvePreMatchCoinFlip,
  unassignRoleSlot,
  type ArenaBalanceConfig,
  type ArenaCard,
  type CoinFace,
  type ColiseumDuelState,
  type DynamicEffectDef,
  type FormationSlots,
  type RoleSlot,
  type ScenarioRuleModifier,
} from './arenaEngine.ts';
import type { ArenaMode, PlayerRank, ShadowCard } from './gameState.ts';

export { applyFlexCardSwap, applyFlexCardTribute };

export interface SeededRng {
  next: () => number;
  nextInt: (maxExclusive: number) => number;
  pick: <T>(items: readonly T[]) => T;
  shuffle: <T>(items: readonly T[]) => T[];
}

export function fnv1a32(input: string, seedOffset = 0x811c9dc5): number {
  let hash = seedOffset >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function deterministicDigestHex(input: string): string {
  const h1 = fnv1a32(input, 0x811c9dc5).toString(16).padStart(8, '0');
  const h2 = fnv1a32(`s2:${input}`, 0x9e3779b9).toString(16).padStart(8, '0');
  const h3 = fnv1a32(`s3:${input}`, 0x85ebca6b).toString(16).padStart(8, '0');
  const h4 = fnv1a32(`s4:${input}`, 0xc2b2ae35).toString(16).padStart(8, '0');
  return `${h1}${h2}${h3}${h4}`;
}

export function canonicalStringify(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  const entries = keys
    .filter((k) => record[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalStringify(record[k])}`);
  return `{${entries.join(',')}}`;
}

export function createSeededRng(seed: string, nonce: string, step = 0): SeededRng {
  let state = fnv1a32(`${seed}:${nonce}:${step}`, 0x6d2b79f5) || 0x1a2b3c4d;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const nextInt = (maxExclusive: number): number => {
    if (maxExclusive <= 1) return 0;
    return Math.floor(next() * maxExclusive);
  };

  const pick = <T>(items: readonly T[]): T => {
    return items[nextInt(items.length)]!;
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = nextInt(i + 1);
      const tmp = arr[i]!;
      arr[i] = arr[j]!;
      arr[j] = tmp;
    }
    return arr;
  };

  return { next, nextInt, pick, shuffle };
}

export function createBattleStateFromPlayer(opts: {
  deck: ShadowCard[];
  deckSlots?: (string | null)[];
  shadowMonarchLevel: number;
  mode: ArenaMode;
  playerName: string;
  playerRank: PlayerRank;
  playerWinStreak: number;
  isFinalTrial?: boolean;
  fromScenario?: boolean;
  customOpponentPool?: (Omit<ArenaCard, 'maxHp' | 'currentHp'> & { hp?: number })[];
  opponentName?: string;
  opponentRank?: PlayerRank;
  opponentRankLabel?: string;
  activeScenario?: ScenarioRuleModifier | null;
  maxTurns?: number;
  unlimitedTurns?: boolean;
  balanceConfig?: Partial<ArenaBalanceConfig>;
  playerLivingArt?: boolean;
  opponentLivingArt?: boolean;
}): ColiseumDuelState {
  return createInitialColiseumState(opts.deck, {
    deckSlots: opts.deckSlots,
    shadowMonarchLevel: opts.shadowMonarchLevel,
    mode: opts.mode,
    playerName: opts.playerName,
    playerRank: opts.playerRank,
    playerWinStreak: opts.playerWinStreak,
    isFinalTrial: opts.isFinalTrial,
    fromScenario: opts.fromScenario,
    customOpponentPool: opts.customOpponentPool,
    opponentName: opts.opponentName,
    opponentRank: opts.opponentRank,
    opponentRankLabel: opts.opponentRankLabel,
    activeScenario: opts.activeScenario,
    maxTurns: opts.maxTurns,
    unlimitedTurns: opts.unlimitedTurns,
    balanceConfig: opts.balanceConfig,
    playerLivingArt: opts.playerLivingArt,
    opponentLivingArt: opts.opponentLivingArt,
  });
}

export function resolveSeededPreMatchLeader(
  state: ColiseumDuelState,
  seed: string,
  nonce: string,
  opts: {
    method: 'COIN_FLIP' | 'AUTO_CHOOSE' | 'CLAIM_CLASH';
    call?: CoinFace;
  },
): ColiseumDuelState {
  if (state.phase !== 'PRE_MATCH') return state;
  if (opts.method === 'CLAIM_CLASH') {
    return resolveClaimLeadershipClash(state, { bothClaim: true });
  }
  const rng = createSeededRng(seed, nonce, 10);
  const coinResult: CoinFace = rng.next() < 0.5 ? 'HEADS' : 'TAILS';
  if (opts.method === 'AUTO_CHOOSE') {
    const forceWinner = rng.next() < 0.5 ? 'PLAYER' : 'PARTNER';
    return resolvePreMatchCoinFlip(state, {
      call: opts.call ?? 'HEADS',
      coinResult,
      autoChoose: true,
      forceWinner,
    });
  }
  return resolvePreMatchCoinFlip(state, {
    call: opts.call ?? 'HEADS',
    coinResult,
    autoChoose: false,
  });
}

function scoreCardRoleFit(card: ArenaCard, role: RoleSlot): number {
  if (role === 'WARRIOR') {
    const bonus = card.special === 'Double Attack' ? 2.5 : card.special === 'Pierce' ? 2.2 : 0;
    return card.atk * 2 + card.currentHp * 0.25 + bonus;
  }
  if (role === 'SENTINEL') {
    const bonus = card.special === 'Shield' ? 2.5 : 0;
    return card.def * 2 + card.currentHp * 0.5 + bonus;
  }
  const bonus = card.special === 'Steal' ? 2.2 : card.special === 'Heal' ? 1.8 : card.special === 'Drain' ? 1.8 : 0;
  return (card.atk + card.def) * 0.8 + card.currentHp * 0.4 + bonus;
}

export function autoAssignTimeoutFormation(
  state: ColiseumDuelState,
  _seed: string,
  _nonce: string,
): ColiseumDuelState {
  if (state.phase !== 'PLANNING') return state;
  let working = state;

  if (working.mode === '2v2' && working.partnerOffer && !working.partnerOffer.accepted) {
    const targetRole = working.partnerOffer.targetRole;
    if (working.playerSlots[targetRole] === null) {
      working = acceptPartnerOffer(working);
    }
  }

  const getAvailablePool = (cur: ColiseumDuelState): ArenaCard[] => {
    const playerAvail = cur.playerHand.filter(
      (c) => !c.defeated && c.currentHp > 0 && isCardAssignedToSlot(cur.playerSlots, c.id) === null,
    );
    const partnerAvail =
      cur.mode === '2v2'
        ? cur.partnerHand.filter(
            (c) => !c.defeated && c.currentHp > 0 && isCardAssignedToSlot(cur.playerSlots, c.id) === null,
          )
        : [];
    return cur.mode === '2v2' && cur.leaderSide === 'PARTNER'
      ? [...partnerAvail, ...playerAvail]
      : [...playerAvail, ...partnerAvail];
  };

  // Pass 1: Globally lock exact native-role matches (Perfect Fit) first.
  for (const role of ROLE_SLOTS) {
    if (working.playerSlots[role]) continue;
    const pool = getAvailablePool(working);
    const exactMatches = pool
      .filter((c) => c.rarity !== 'SHADOW' && doesCardMatchRole(c, role))
      .sort((a, b) => scoreCardRoleFit(b, role) - scoreCardRoleFit(a, role));
    if (exactMatches.length > 0) {
      working = assignCardToRole(working, exactMatches[0]!.id, role);
    }
  }

  // Pass 2: Assign remaining cards (including Shadow) by highest stat-fit score into open slots.
  for (const role of ROLE_SLOTS) {
    if (working.playerSlots[role]) continue;
    const pool = getAvailablePool(working);
    if (pool.length === 0) continue;
    const ranked = [...pool].sort((a, b) => {
      const aShadowNative = a.rarity === 'SHADOW' && doesCardMatchRole(a, role) ? 3 : 0;
      const bShadowNative = b.rarity === 'SHADOW' && doesCardMatchRole(b, role) ? 3 : 0;
      return scoreCardRoleFit(b, role) + bShadowNative - (scoreCardRoleFit(a, role) + aShadowNative);
    });
    working = assignCardToRole(working, ranked[0]!.id, role);
  }

  return working;
}

export function chooseSeededOpponentFormation(
  state: ColiseumDuelState,
  seed: string,
  nonce: string,
): FormationSlots {
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 31);
  const lockedSurvivors = state.opponentSlots;
  const oppGraveIds = new Set(state.opponentGraveyard.map((g) => g.card.id));
  const used = new Set<string>();
  for (const role of ROLE_SLOTS) {
    const lockedCard = state.opponentSlotsLocked[role] ? lockedSurvivors[role] : null;
    if (lockedCard && !lockedCard.defeated && lockedCard.currentHp > 0 && !oppGraveIds.has(lockedCard.id)) {
      used.add(lockedCard.id);
    }
  }

  const alivePool = state.opponentPool.filter(
    (c) => !c.defeated && c.currentHp > 0 && !oppGraveIds.has(c.id) && !used.has(c.id),
  );
  const shuffled = rng.shuffle(alivePool);

  const chosen: FormationSlots = {
    WARRIOR: null,
    SENTINEL: null,
    MAGE: null,
  };

  // Preserve locked living survivors first
  for (const role of ROLE_SLOTS) {
    const lockedCard = state.opponentSlotsLocked[role] ? lockedSurvivors[role] : null;
    if (lockedCard && !lockedCard.defeated && lockedCard.currentHp > 0 && !oppGraveIds.has(lockedCard.id)) {
      chosen[role] = lockedCard;
    }
  }

  // Pass 1: Perfect Fit native-role matches
  for (const role of ROLE_SLOTS) {
    if (chosen[role]) continue;
    const exact = shuffled.find((c) => !used.has(c.id) && doesCardMatchRole(c, role));
    if (exact) {
      used.add(exact.id);
      chosen[role] = exact;
    }
  }

  // Pass 2: Best remaining living cards; leave slot null if exhausted (never reuse dead cards)
  for (const role of ROLE_SLOTS) {
    if (chosen[role]) continue;
    const fallback = shuffled.find((c) => !used.has(c.id)) ?? null;
    if (fallback) {
      used.add(fallback.id);
      chosen[role] = fallback;
    }
  }

  return chosen;
}

export interface AiRankProfileWeights {
  rank: PlayerRank;
  aggression: number;
  guardPriority: number;
  magePriority: number;
  counterWeight: number;
  metaWeightScale: number;
  randomness: number;
}

export function selectAiFormationWithProfile(opts: {
  state: ColiseumDuelState;
  profile: AiRankProfileWeights;
  metaCardWeights?: Record<string, number>;
  seed: string;
  nonce: string;
}): {
  formation: FormationSlots;
  scoreBreakdown: Partial<Record<RoleSlot, { cardId: string; cardName: string; score: number }>>;
  rationale: string;
} {
  const { state, profile, metaCardWeights = {}, seed, nonce } = opts;
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 53);
  const oppGraveIds = new Set(state.opponentGraveyard.map((g) => g.card.id));
  const used = new Set<string>();
  const locked = state.opponentSlots;

  for (const role of ROLE_SLOTS) {
    const lockedCard = state.opponentSlotsLocked[role] ? locked[role] : null;
    if (lockedCard && !lockedCard.defeated && lockedCard.currentHp > 0 && !oppGraveIds.has(lockedCard.id)) {
      used.add(lockedCard.id);
    }
  }
  const sourcePool = state.opponentPool.filter(
    (c) => !c.defeated && c.currentHp > 0 && !oppGraveIds.has(c.id),
  );

  const playerWarAtk = state.playerSlots.WARRIOR?.atk ?? 5;
  const playerSenDef = state.playerSlots.SENTINEL?.def ?? 4;

  const scoreCardForRole = (card: ArenaCard, role: RoleSlot): number => {
    const roleMatchBonus = doesCardMatchRole(card, role) ? 4 : -1.5;
    const metaDelta = (metaCardWeights[card.id] ?? 0) * profile.metaWeightScale;
    const noise = (rng.next() - 0.5) * 2 * profile.randomness;

    if (role === 'WARRIOR') {
      const pierceBonus = card.special === 'Pierce' ? 2.5 * profile.counterWeight : 0;
      const doubleBonus = card.special === 'Double Attack' ? 2.2 * profile.aggression : 0;
      const counterGap = Math.max(0, card.atk - playerSenDef) * 0.8 * profile.counterWeight;
      return card.atk * profile.aggression + roleMatchBonus + pierceBonus + doubleBonus + counterGap + metaDelta + noise;
    }
    if (role === 'SENTINEL') {
      const shieldBonus = card.special === 'Shield' ? 2.4 * profile.guardPriority : 0;
      const survivalScore = Math.max(0, card.def + card.currentHp * 0.35 - playerWarAtk * 0.4) * profile.guardPriority;
      return survivalScore + roleMatchBonus + shieldBonus + metaDelta + noise;
    }
    // MAGE
    const supportBonus =
      (card.special === 'Heal' ? 1.8 : card.special === 'Steal' ? 2.2 : 1.9) * profile.magePriority;
    const effectBonus = card.effectId ? 1.5 * profile.counterWeight : 0;
    return (card.atk + card.def) * 0.5 * profile.magePriority + roleMatchBonus + supportBonus + effectBonus + metaDelta + noise;
  };

  const chosen: FormationSlots = { WARRIOR: null, SENTINEL: null, MAGE: null };
  const breakdown: Partial<Record<RoleSlot, { cardId: string; cardName: string; score: number }>> = {};

  for (const role of ROLE_SLOTS) {
    const lockedCard = state.opponentSlotsLocked[role] ? locked[role] : null;
    if (lockedCard && !lockedCard.defeated && lockedCard.currentHp > 0 && !oppGraveIds.has(lockedCard.id)) {
      chosen[role] = lockedCard;
      breakdown[role] = { cardId: lockedCard.id, cardName: lockedCard.name, score: 999 };
      continue;
    }
    const candidates = sourcePool.filter((c) => !used.has(c.id));
    if (candidates.length === 0) continue;
    let bestCard = candidates[0]!;
    let bestScore = -Infinity;
    for (const c of candidates) {
      const s = scoreCardForRole(c, role);
      if (s > bestScore) {
        bestScore = s;
        bestCard = c;
      }
    }
    used.add(bestCard.id);
    chosen[role] = bestCard;
    breakdown[role] = {
      cardId: bestCard.id,
      cardName: bestCard.name,
      score: Number(bestScore.toFixed(2)),
    };
  }

  return {
    formation: chosen,
    scoreBreakdown: breakdown,
    rationale: `${profile.rank}-Rank AI selected ${chosen.WARRIOR?.name ?? 'EMPTY'} / ${chosen.SENTINEL?.name ?? 'EMPTY'} / ${chosen.MAGE?.name ?? 'EMPTY'} (Turn ${state.turn})`,
  };
}

export function computePlanChecksum(params: {
  battleId: string;
  turn: number;
  slots: Partial<Record<RoleSlot, string | null>>;
  playerHp: number;
  opponentHp: number;
  seed: string;
  nonce: string;
}): string {
  return deterministicDigestHex(
    canonicalStringify({
      battleId: params.battleId,
      turn: params.turn,
      warrior: params.slots.WARRIOR ?? null,
      sentinel: params.slots.SENTINEL ?? null,
      mage: params.slots.MAGE ?? null,
      playerHp: params.playerHp,
      opponentHp: params.opponentHp,
      seed: params.seed,
      nonce: params.nonce,
    }),
  );
}

export function computeOutcomeHash(
  duel: ColiseumDuelState,
  seed: string,
  nonce: string,
): string {
  return deterministicDigestHex(
    canonicalStringify({
      seed,
      nonce,
      turn: duel.turn,
      phase: duel.phase,
      winner: duel.winner,
      playerHp: duel.playerHp,
      opponentHp: duel.opponentHp,
      playerShield: duel.playerShield,
      opponentShield: duel.opponentShield,
      coresReward: duel.coresReward,
      rpReward: duel.rpReward,
      mvpBonusCores: duel.mvpBonusCores,
      lastClashWinner: duel.lastClash?.clashWinner ?? null,
      dmgToOpp: duel.lastClash?.totalCoreDamageToOpponent ?? 0,
      dmgToPlayer: duel.lastClash?.totalCoreDamageToPlayer ?? 0,
      playerGraveIds: duel.playerGraveyard.map((g) => g.card.id),
      oppGraveIds: duel.opponentGraveyard.map((g) => g.card.id),
      extractedSourceId: duel.extractedShadow?.sourceCardId ?? null,
    }),
  );
}

export function applyRequestedFormationSlots(
  state: ColiseumDuelState,
  requestedSlots: Partial<Record<RoleSlot, string | null>>,
): { nextState: ColiseumDuelState; error?: string } {
  if (state.phase !== 'PLANNING') {
    return { nextState: state, error: 'Battle is not in PLANNING phase.' };
  }

  let working: ColiseumDuelState = {
    ...state,
    playerSlots: {
      WARRIOR: state.playerSlotsLocked.WARRIOR ? state.playerSlots.WARRIOR : null,
      SENTINEL: state.playerSlotsLocked.SENTINEL ? state.playerSlots.SENTINEL : null,
      MAGE: state.playerSlotsLocked.MAGE ? state.playerSlots.MAGE : null,
    },
  };

  for (const role of ROLE_SLOTS) {
    const requestedId = requestedSlots[role];
    if (requestedId === null) {
      if (working.playerSlots[role]) {
        working = unassignRoleSlot(working, role);
      }
      continue;
    }
    if (!requestedId) continue;

    // Keep surviving locked card if unchanged
    if (working.playerSlotsLocked[role] && working.playerSlots[role]?.id === requestedId) {
      continue;
    }

    const availableInHand =
      working.playerHand.some((c) => c.id === requestedId) ||
      (working.mode === '2v2' && working.partnerHand.some((c) => c.id === requestedId));

    if (!availableInHand) {
      return {
        nextState: state,
        error: `Card ${requestedId} is not available in your active hand.`,
      };
    }

    working = assignCardToRole(working, requestedId, role);
    if (working.playerSlots[role]?.id !== requestedId) {
      return {
        nextState: state,
        error: working.combatLog[0] || `Invalid assignment for ${role}.`,
      };
    }
  }

  return { nextState: working };
}

export function simulateDeterministicTurn(
  state: ColiseumDuelState,
  opts: {
    seed: string;
    nonce: string;
    slots?: Partial<Record<RoleSlot, string | null>>;
    allowAutoFill?: boolean;
    shadowMonarchLevel?: number;
    sovereignsEchoEquipped?: boolean;
    existingShadowSourceIds?: string[];
    effectRegistry?: Record<string, DynamicEffectDef>;
    activeScenario?: ScenarioRuleModifier | null;
  },
): {
  lockedState: ColiseumDuelState;
  clashedState: ColiseumDuelState;
  finalState: ColiseumDuelState;
  outcomeHash: string;
  error?: string;
} {
  let working = state;

  if (opts.slots) {
    const applied = applyRequestedFormationSlots(working, opts.slots);
    if (applied.error) {
      return {
        lockedState: state,
        clashedState: state,
        finalState: state,
        outcomeHash: '',
        error: applied.error,
      };
    }
    working = applied.nextState;
  }

  const shouldAutoFill =
    Boolean(opts.allowAutoFill) || (working.mode === '2v2' && working.leaderSide === 'PARTNER');
  if (shouldAutoFill) {
    working = autoAssignTimeoutFormation(working, opts.seed, opts.nonce);
  }

  const playerFormation: FormationSlots = {
    WARRIOR: working.playerSlots.WARRIOR,
    SENTINEL: working.playerSlots.SENTINEL,
    MAGE: working.playerSlots.MAGE,
  };
  const opponentFormation = chooseSeededOpponentFormation(working, opts.seed, opts.nonce);

  const newlyDeployedIds = new Set(
    ROLE_SLOTS.filter((r) => playerFormation[r] !== null && !working.playerSlotsLocked[r]).map(
      (r) => playerFormation[r]!.id,
    ),
  );
  const nextPlayerHand = working.playerHand
    .filter((c) => !newlyDeployedIds.has(c.id))
    .slice(0, ACTIVE_HAND_LIMIT);
  const nextPartnerHand = working.partnerHand
    .filter((c) => !newlyDeployedIds.has(c.id))
    .slice(0, ACTIVE_HAND_LIMIT);

  const newlyDeployedOppIds = new Set(
    ROLE_SLOTS.filter((r) => opponentFormation[r] !== null && !working.opponentSlotsLocked[r]).map(
      (r) => opponentFormation[r]!.id,
    ),
  );
  const nextOppPool = working.opponentPool.filter((c) => !newlyDeployedOppIds.has(c.id));

  const lockedState: ColiseumDuelState = {
    ...working,
    phase: 'REVEAL',
    playerHand: nextPlayerHand,
    partnerHand: nextPartnerHand,
    opponentPool: nextOppPool,
    pendingPlayerFormation: playerFormation,
    pendingOpponentFormation: opponentFormation,
    combatLog: [
      `Both commanders lock formations — REVEALING...`,
      `WARRIOR · SENTINEL · MAGE prepare simultaneous clash!`,
    ],
  };

  const clashedState = resolveFormationClash(lockedState, {
    effectRegistry: opts.effectRegistry,
    activeScenario: opts.activeScenario,
  });
  const shadowRng = createSeededRng(opts.seed, opts.nonce, working.turn * 100 + 77);

  const finalState = advanceAfterClash(clashedState, {
    shadowMonarchLevel: opts.shadowMonarchLevel,
    sovereignsEchoEquipped: opts.sovereignsEchoEquipped,
    existingShadowSourceIds: opts.existingShadowSourceIds,
    randomRoll: shadowRng.next(),
    effectRegistry: opts.effectRegistry,
    activeScenario: opts.activeScenario,
  });

  const outcomeHash = computeOutcomeHash(finalState, opts.seed, opts.nonce);

  return {
    lockedState,
    clashedState,
    finalState,
    outcomeHash,
  };
}

export function sanitizeDuelForClient(duel: ColiseumDuelState): ColiseumDuelState {
  // Never leak the opponent's unplayed pool card details while planning; expose only count/minimal hidden placeholders
  return {
    ...duel,
    opponentPool: duel.opponentPool.map((c, idx) => ({
      id: `hidden-opp-${idx + 1}`,
      name: 'Hidden Vessel',
      rarity: 'COMMON',
      atk: 0,
      def: 0,
      maxHp: 1,
      currentHp: 1,
      special: c.special,
      defeated: c.defeated,
    })),
  };
}
