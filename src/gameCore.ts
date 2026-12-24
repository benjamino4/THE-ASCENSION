import {
  ROLE_SLOTS,
  advanceAfterClash,
  applyFlexCardSwap,
  applyFlexCardTribute,
  createInitialColiseumState,
  declarePlayerPairing,
  doesCardMatchRole,
  getPalaceCardRole,
  isCardAssignedToSlot,
  isSupportCard,
  normalizePalaceSlot,
  resolveFormationClash,
  selectMageTargetSlot,
  swapBoardSlots,
  tryAssignCardToRole,
  unassignRoleSlot,
  validatePalaceSlotPlacement,
  type ArenaBalanceConfig,
  type ArenaCard,
  type ColiseumDuelState,
  type DynamicEffectDef,
  type FormationSlots,
  type PairingDeclaration,
  type PalaceRole,
  type PalaceSlotKey,
  type RoleSlot,
  type ScenarioRuleModifier,
} from './arenaEngine.ts';
import type { ArenaMode, PlayerRank, ShadowCard } from './gameState.ts';

export {
  applyFlexCardSwap,
  applyFlexCardTribute,
  declarePlayerPairing,
  getPalaceCardRole,
  isSupportCard,
  normalizePalaceSlot,
  selectMageTargetSlot,
  swapBoardSlots,
  tryAssignCardToRole,
  validatePalaceSlotPlacement,
};
export type { PairingDeclaration, PalaceRole, PalaceSlotKey };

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
  isPractice?: boolean;
  practiceBotDifficulty?: 'PASSIVE' | 'EASY' | 'MEDIUM';
  elementsEnabled?: boolean;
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
    isPractice: opts.isPractice,
    practiceBotDifficulty: opts.practiceBotDifficulty,
    elementsEnabled: opts.elementsEnabled,
  });
}

function scoreCardRoleFit(card: ArenaCard, role: RoleSlot): number {
  const palaceRole = getPalaceCardRole(card);
  if (role === 'WARRIOR') {
    const bonus = card.special === 'Double Attack' ? 2.5 : card.special === 'Pierce' ? 2.2 : 0;
    const roleBoost = palaceRole === 'ATK_MAJOR' ? 8 : palaceRole === 'DEF_MAJOR' ? 1 : -5;
    return card.atk * 2 + card.currentHp * 0.25 + bonus + roleBoost;
  }
  if (role === 'SENTINEL') {
    const bonus = card.special === 'Shield' ? 2.5 : 0;
    const roleBoost = palaceRole === 'DEF_MAJOR' ? 8 : palaceRole === 'ATK_MAJOR' ? 1 : -5;
    return card.def * 2 + card.currentHp * 0.5 + bonus + roleBoost;
  }
  const bonus =
    card.special === 'Steal'
      ? 2.6
      : card.special === 'Heal'
        ? 2.4
        : card.special === 'Drain'
          ? 2.2
          : 0;
  const roleBoost = palaceRole === 'SUPPORT' ? 20 : -50;
  return (card.atk + card.def) * 0.8 + card.currentHp * 0.4 + bonus + roleBoost;
}

/**
 * Fix 4 & Fix 17: Strictly deterministic timeout auto-assign (zero RNG, zero swaps).
 * - Support cards can fill an empty MAGE slot (highest buff score, tie-break cardId lex).
 * - Remaining Supports stay in hand; Supports NEVER enter front slots.
 * - Empty front slots fill with Front-capable cards sorted by (ATK+DEF) desc, ATK desc, cardId lex.
 *   2 open slots -> ATK/DEF majority puts highest ATK Left (WARRIOR) and highest DEF Right (SENTINEL).
 *   1 card when both open -> placed Left (WARRIOR).
 */
export function autoAssignTimeoutFormation(
  state: ColiseumDuelState,
  _seed: string,
  _nonce: string,
): ColiseumDuelState {
  if (state.phase !== 'PLANNING') return state;
  let working = state;
  const mageSupportOnly = working.balanceConfigSnapshot?.mageSupportOnly !== false;

  const getAvailablePool = (cur: ColiseumDuelState): ArenaCard[] =>
    cur.playerHand.filter(
      (c) => !c.defeated && c.currentHp > 0 && isCardAssignedToSlot(cur.playerSlots, c.id) === null,
    );

  // Pass 1: Fill MAGE chamber deterministically with highest-buff Support (never force non-Support into MAGE)
  if (!working.playerSlots.MAGE) {
    const supportPool = getAvailablePool(working).filter(
      (c) => isSupportCard(c) && validatePalaceSlotPlacement(c, 'MAGE', mageSupportOnly).ok,
    );
    if (supportPool.length > 0) {
      const sortedSupport = [...supportPool].sort((a, b) => {
        const diff = scoreCardRoleFit(b, 'MAGE') - scoreCardRoleFit(a, 'MAGE');
        if (diff !== 0) return diff;
        return a.id.localeCompare(b.id);
      });
      const tried = tryAssignCardToRole(working, sortedSupport[0]!.id, 'MAGE');
      if (tried.ok) working = tried.state;
    }
  }

  // Pass 2: Deterministic front placement (Front-capable cards only, no swaps)
  const frontPool = getAvailablePool(working)
    .filter((c) => !isSupportCard(c))
    .sort((a, b) => {
      const sumDiff = b.atk + b.def - (a.atk + a.def);
      if (sumDiff !== 0) return sumDiff;
      const atkDiff = b.atk - a.atk;
      if (atkDiff !== 0) return atkDiff;
      return a.id.localeCompare(b.id);
    });

  const leftEmpty = !working.playerSlots.WARRIOR;
  const rightEmpty = !working.playerSlots.SENTINEL;

  if (leftEmpty && rightEmpty) {
    if (frontPool.length >= 2) {
      const [c0, c1] = [frontPool[0]!, frontPool[1]!];
      // Assign Left = higher ATK / ATK-major, Right = higher DEF / DEF-major
      const c0Lean = c0.atk - c0.def;
      const c1Lean = c1.atk - c1.def;
      let leftCard = c0;
      let rightCard = c1;
      if (c1Lean > c0Lean || (c1Lean === c0Lean && (c1.atk > c0.atk || (c1.atk === c0.atk && c1.id.localeCompare(c0.id) < 0)))) {
        leftCard = c1;
        rightCard = c0;
      }
      const tryL = tryAssignCardToRole(working, leftCard.id, 'WARRIOR');
      if (tryL.ok) working = tryL.state;
      const tryR = tryAssignCardToRole(working, rightCard.id, 'SENTINEL');
      if (tryR.ok) working = tryR.state;
    } else if (frontPool.length === 1) {
      const tryL = tryAssignCardToRole(working, frontPool[0]!.id, 'WARRIOR');
      if (tryL.ok) working = tryL.state;
    }
  } else if (leftEmpty && frontPool.length > 0) {
    const byBestLeft = [...frontPool].sort((a, b) => {
      const atkDiff = b.atk - a.atk;
      if (atkDiff !== 0) return atkDiff;
      const sumDiff = b.atk + b.def - (a.atk + a.def);
      if (sumDiff !== 0) return sumDiff;
      return a.id.localeCompare(b.id);
    });
    const tryL = tryAssignCardToRole(working, byBestLeft[0]!.id, 'WARRIOR');
    if (tryL.ok) working = tryL.state;
  } else if (rightEmpty && frontPool.length > 0) {
    const byBestRight = [...frontPool].sort((a, b) => {
      const defDiff = b.def - a.def;
      if (defDiff !== 0) return defDiff;
      const sumDiff = b.atk + b.def - (a.atk + a.def);
      if (sumDiff !== 0) return sumDiff;
      return a.id.localeCompare(b.id);
    });
    const tryR = tryAssignCardToRole(working, byBestRight[0]!.id, 'SENTINEL');
    if (tryR.ok) working = tryR.state;
  }

  return working;
}

export function chooseSeededOpponentFormation(
  state: ColiseumDuelState,
  seed: string,
  nonce: string,
): FormationSlots {
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 31);
  const mageSupportOnly = state.balanceConfigSnapshot?.mageSupportOnly !== false;
  const lockedSurvivors = state.opponentSlots;
  const oppGraveIds = new Set(state.opponentGraveyard.map((g) => g.card.id));
  const used = new Set<string>();
  for (const role of ROLE_SLOTS) {
    const lockedCard = state.opponentSlotsLocked[role] ? lockedSurvivors[role] : null;
    if (
      lockedCard &&
      !lockedCard.defeated &&
      lockedCard.currentHp > 0 &&
      !oppGraveIds.has(lockedCard.id) &&
      validatePalaceSlotPlacement(lockedCard, role, mageSupportOnly).ok
    ) {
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
    if (
      lockedCard &&
      !lockedCard.defeated &&
      lockedCard.currentHp > 0 &&
      !oppGraveIds.has(lockedCard.id) &&
      validatePalaceSlotPlacement(lockedCard, role, mageSupportOnly).ok
    ) {
      chosen[role] = lockedCard;
    }
  }

  // Practice Room Passive / Easy Bot: predictable, gentle dummy placement for testing damage & element math
  if (state.isPractice && (state.practiceBotDifficulty ?? 'PASSIVE') !== 'MEDIUM') {
    const passiveMode = (state.practiceBotDifficulty ?? 'PASSIVE') === 'PASSIVE';
    const byLowestAtk = [...alivePool].sort((a, b) => a.atk + a.def - (b.atk + b.def));
    const targetRoles: RoleSlot[] = passiveMode ? ['SENTINEL'] : ['SENTINEL', 'WARRIOR'];
    for (const role of targetRoles) {
      if (chosen[role]) continue;
      const pick =
        byLowestAtk.find(
          (c) => !used.has(c.id) && !isSupportCard(c) && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok,
        ) ?? null;
      if (pick) {
        used.add(pick.id);
        chosen[role] = pick;
      }
    }
    return chosen;
  }

  // Pass 1: Assign MAGE legally (Support-only when enabled)
  if (!chosen.MAGE) {
    const exactSupport = shuffled.find(
      (c) => !used.has(c.id) && validatePalaceSlotPlacement(c, 'MAGE', mageSupportOnly).ok,
    );
    if (exactSupport) {
      used.add(exactSupport.id);
      chosen.MAGE = exactSupport;
    }
  }

  // Pass 2: Perfect Fit native-role matches for front openings
  for (const role of ['WARRIOR', 'SENTINEL'] as const) {
    if (chosen[role]) continue;
    const exact = shuffled.find(
      (c) =>
        !used.has(c.id) &&
        doesCardMatchRole(c, role) &&
        validatePalaceSlotPlacement(c, role, mageSupportOnly).ok,
    );
    if (exact) {
      used.add(exact.id);
      chosen[role] = exact;
    }
  }

  // Pass 3: Best remaining Front-capable (non-Support) living cards for empty front openings
  for (const role of ['WARRIOR', 'SENTINEL'] as const) {
    if (chosen[role]) continue;
    const fallback =
      shuffled.find(
        (c) =>
          !used.has(c.id) &&
          !isSupportCard(c) &&
          validatePalaceSlotPlacement(c, role, mageSupportOnly).ok,
      ) ?? null;
    if (fallback) {
      used.add(fallback.id);
      chosen[role] = fallback;
    }
  }

  return chosen;
}

export function chooseSeededOpponentPairing(
  state: ColiseumDuelState,
  formation: FormationSlots,
  seed: string,
  nonce: string,
): PairingDeclaration {
  const defaultPairing: PairingDeclaration =
    state.balanceConfigSnapshot?.defaultPairing === 'SWAPPED' ? 'SWAPPED' : 'ALIGNED';
  if (state.isPractice && (state.practiceBotDifficulty ?? 'PASSIVE') !== 'MEDIUM') {
    return defaultPairing;
  }
  const hasLeft = Boolean(formation.WARRIOR && !formation.WARRIOR.defeated && formation.WARRIOR.currentHp > 0);
  const hasRight = Boolean(formation.SENTINEL && !formation.SENTINEL.defeated && formation.SENTINEL.currentHp > 0);
  if (!hasLeft && !hasRight) return defaultPairing;

  const rng = createSeededRng(seed, nonce, state.turn * 100 + 67);
  if (hasLeft !== hasRight) {
    // 1v1 or 1v2 single front card: aim at empty/softer enemy opening 50% or use rank intelligence
    const roll = rng.next();
    return roll < 0.5 ? 'SINGLE_LEFT' : 'SINGLE_RIGHT';
  }
  return rng.next() < 0.55 ? 'ALIGNED' : 'SWAPPED';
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
  pairing: PairingDeclaration;
  scoreBreakdown: Partial<Record<RoleSlot, { cardId: string; cardName: string; score: number }>>;
  rationale: string;
} {
  const { state, profile, metaCardWeights = {}, seed, nonce } = opts;
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 53);
  const mageSupportOnly = state.balanceConfigSnapshot?.mageSupportOnly !== false;
  const oppGraveIds = new Set(state.opponentGraveyard.map((g) => g.card.id));
  const used = new Set<string>();
  const locked = state.opponentSlots;

  for (const role of ROLE_SLOTS) {
    const lockedCard = state.opponentSlotsLocked[role] ? locked[role] : null;
    if (
      lockedCard &&
      !lockedCard.defeated &&
      lockedCard.currentHp > 0 &&
      !oppGraveIds.has(lockedCard.id) &&
      validatePalaceSlotPlacement(lockedCard, role, mageSupportOnly).ok
    ) {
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
      const supportPenalty = isSupportCard(card) ? -8 : 0;
      return card.atk * profile.aggression + roleMatchBonus + pierceBonus + doubleBonus + counterGap + supportPenalty + metaDelta + noise;
    }
    if (role === 'SENTINEL') {
      const shieldBonus = card.special === 'Shield' ? 2.4 * profile.guardPriority : 0;
      const survivalScore = Math.max(0, card.def + card.currentHp * 0.35 - playerWarAtk * 0.4) * profile.guardPriority;
      const supportPenalty = isSupportCard(card) ? -8 : 0;
      return survivalScore + roleMatchBonus + shieldBonus + supportPenalty + metaDelta + noise;
    }
    const supportBonus =
      (card.special === 'Heal' ? 1.8 : card.special === 'Steal' ? 2.2 : 1.9) * profile.magePriority;
    const effectBonus = card.effectId ? 1.5 * profile.counterWeight : 0;
    return (card.atk + card.def) * 0.5 * profile.magePriority + roleMatchBonus + supportBonus + effectBonus + metaDelta + noise;
  };

  const chosen: FormationSlots = { WARRIOR: null, SENTINEL: null, MAGE: null };
  const breakdown: Partial<Record<RoleSlot, { cardId: string; cardName: string; score: number }>> = {};

  for (const role of ['MAGE', 'WARRIOR', 'SENTINEL'] as const) {
    const lockedCard = state.opponentSlotsLocked[role] ? locked[role] : null;
    if (
      lockedCard &&
      !lockedCard.defeated &&
      lockedCard.currentHp > 0 &&
      !oppGraveIds.has(lockedCard.id) &&
      validatePalaceSlotPlacement(lockedCard, role, mageSupportOnly).ok
    ) {
      chosen[role] = lockedCard;
      breakdown[role] = { cardId: lockedCard.id, cardName: lockedCard.name, score: 999 };
      continue;
    }
    const candidates = sourcePool.filter(
      (c) => !used.has(c.id) && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok,
    );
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

  const pairing = chooseSeededOpponentPairing(state, chosen, seed, nonce);

  return {
    formation: chosen,
    pairing,
    scoreBreakdown: breakdown,
    rationale: `${profile.rank}-Rank AI selected L:${chosen.WARRIOR?.name ?? 'EMPTY'} / R:${chosen.SENTINEL?.name ?? 'EMPTY'} / M:${chosen.MAGE?.name ?? 'EMPTY'} (${pairing}, Round ${state.turn})`,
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
  pairing?: PairingDeclaration;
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
      ...(params.pairing ? { pairing: params.pairing } : {}),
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
  requestedSlots: Partial<Record<RoleSlot | PalaceSlotKey, string | null>>,
): { nextState: ColiseumDuelState; error?: string } {
  if (state.phase !== 'PLANNING') {
    return { nextState: state, error: 'Battle is not in PLANNING phase.' };
  }

  const normalizedReq: Partial<Record<RoleSlot, string | null>> = {};
  for (const [k, v] of Object.entries(requestedSlots)) {
    const norm = normalizePalaceSlot(k);
    if (norm && v !== undefined) {
      normalizedReq[norm] = v;
    }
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
    const requestedId = normalizedReq[role];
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

    const availableCard = working.playerHand.find((c) => c.id === requestedId);
    if (!availableCard) {
      return {
        nextState: state,
        error: `Card ${requestedId} is not available in your active hand.`,
      };
    }

    const tried = tryAssignCardToRole(working, requestedId, role);
    if (!tried.ok) {
      return {
        nextState: state,
        error: tried.error || `Invalid assignment for ${role}.`,
      };
    }
    working = tried.state;
  }

  return { nextState: working };
}

export function simulateDeterministicTurn(
  state: ColiseumDuelState,
  opts: {
    seed: string;
    nonce: string;
    slots?: Partial<Record<RoleSlot | PalaceSlotKey, string | null>>;
    pairing?: PairingDeclaration;
    opponentPairing?: PairingDeclaration;
    mageTarget?: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL';
    frontTargets?: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>>;
    opponentFrontTargets?: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>>;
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

  if (opts.allowAutoFill) {
    working = autoAssignTimeoutFormation(working, opts.seed, opts.nonce);
  }
  if (opts.pairing) {
    working = declarePlayerPairing(working, opts.pairing);
  }
  if (opts.mageTarget) {
    working = selectMageTargetSlot(working, opts.mageTarget);
  }
  if (opts.frontTargets) {
    working = { ...working, playerFrontTargets: opts.frontTargets };
  }

  const playerFormation: FormationSlots = {
    WARRIOR: working.playerSlots.WARRIOR,
    SENTINEL: working.playerSlots.SENTINEL,
    MAGE: working.playerSlots.MAGE,
  };
  const opponentFormation = chooseSeededOpponentFormation(working, opts.seed, opts.nonce);
  const opponentPairing =
    opts.opponentPairing ?? chooseSeededOpponentPairing(working, opponentFormation, opts.seed, opts.nonce);

  const newlyDeployedIds = new Set(
    ROLE_SLOTS.filter((r) => playerFormation[r] !== null && !working.playerSlotsLocked[r]).map(
      (r) => playerFormation[r]!.id,
    ),
  );
  const maxHandCap = Math.max(3, Math.min(8, working.balanceConfigSnapshot?.maxHandSize ?? 5));
  const nextPlayerHand = working.playerHand
    .filter((c) => !newlyDeployedIds.has(c.id))
    .slice(0, maxHandCap);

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
    opponentPool: nextOppPool,
    pendingPlayerFormation: playerFormation,
    pendingOpponentFormation: opponentFormation,
    opponentPairing,
    ...(opts.opponentFrontTargets ? { opponentFrontTargets: opts.opponentFrontTargets } : {}),
    combatLog: [
      `Both commanders lock formations & pairings — REVEALING...`,
      `Front-Left · Front-Right · Mage Chamber prepare simultaneous clash!`,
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
  // Never leak the opponent's unplayed pool card details, unrevealed pairings, or negative rawHp while planning
  const hideOpponentPlan = duel.phase === 'PLANNING';
  const showRawHp = duel.phase === 'DUEL_END';
  const base: ColiseumDuelState = {
    ...duel,
    playerHp: Math.max(0, duel.playerHp),
    opponentHp: Math.max(0, duel.opponentHp),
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
  if (!showRawHp) {
    delete base.playerRawHp;
    delete base.opponentRawHp;
  }
  if (hideOpponentPlan) {
    delete base.opponentPairing;
    delete base.opponentFrontTargets;
    delete base.opponentMageTarget;
    base.pendingOpponentFormation = null;
  }
  return base;
}
