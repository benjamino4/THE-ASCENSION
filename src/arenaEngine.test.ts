import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACTIVE_HAND_LIMIT,
  MATCH_DECK_POOL_SIZE,
  activateSkillInDuel,
  advanceAfterClash,
  assignCardToRole,
  buildPlayerArenaHand,
  calculateShadowExtractionChance,
  canEndPhase,
  clearTemporaryPhaseSkillModifiers,
  completeAriseExtraction,
  createInitialColiseumState,
  declarePlayerPairing,
  doesCardMatchRole,
  endPlanningPhase,
  resolveFormationClash,
  selectMageTargetSlot,
  swapBoardSlots,
  triggerAriseShatter,
  tryAssignCardToRole,
  unassignRoleSlot,
} from './arenaEngine';
import {
  DEFAULT_DYNAMIC_SKILLS,
  DEFAULT_GAME_CONFIG,
  INITIAL_DECK,
  INITIAL_PLAYER_STATE,
  applyCardDamageAndDestruction,
  getCardCurrentHp,
  getCardElement,
  getCardMaxHp,
  getCardRepairCost,
  getHapticPolicy,
  repairDeckCard,
  setHapticPolicy,
} from './gameState';
import { autoAssignTimeoutFormation } from './gameCore';
import { STATIC_TEAR_VARIANTS } from './components/TornPaperRip';

test('buildPlayerArenaHand provides strictly 3 active hand cards from a balanced 6-card pool', () => {
  const hand = buildPlayerArenaHand(INITIAL_DECK);
  assert.equal(hand.length, ACTIVE_HAND_LIMIT);
  assert.equal(hand.length, 3);
  assert.ok(hand.some((c) => c.special === 'Double Attack' || c.special === 'Pierce'));
  assert.ok(hand.some((c) => c.special === 'Shield'));
  assert.ok(
    hand.some((c) => c.special === 'Drain' || c.special === 'Heal' || c.special === 'Steal'),
  );
  for (const card of hand) {
    assert.ok(card.maxHp > 0);
    assert.equal(card.currentHp, card.maxHp);
  }
});

test('1v1 starts with strictly 3 active hand cards + 3 reserve cards (6 total) and auto-draws reserve after clash', () => {
  let state = createInitialColiseumState(INITIAL_DECK, {
    shadowMonarchLevel: 2,
    mode: '1v1',
    playerRank: 'E',
  });
  assert.equal(state.playerHp, 15);
  assert.equal(state.opponentHp, 15);
  assert.equal(state.unlimitedTurns, true);
  assert.equal(state.maxTurns, 999);
  assert.equal(state.phase, 'PLANNING');
  assert.equal(state.playerHand.length, ACTIVE_HAND_LIMIT);
  assert.equal(state.playerHand.length, 3);
  assert.equal(state.playerReserve.length, 3);
  assert.equal(canEndPhase(state), true);

  const wCard = state.playerHand.find((c) => c.special === 'Double Attack' || c.special === 'Pierce')!;
  const sCard = state.playerHand.find((c) => c.special === 'Shield')!;
  const mCard = state.playerHand.find(
    (c) => c.special === 'Drain' || c.special === 'Heal' || c.special === 'Steal',
  )!;

  state = assignCardToRole(state, wCard.id, 'WARRIOR');
  assert.equal(state.playerSlots.WARRIOR?.id, wCard.id);
  assert.equal(canEndPhase(state), true);

  // Unassign works before phase lock
  state = unassignRoleSlot(state, 'WARRIOR');
  assert.equal(state.playerSlots.WARRIOR, null);
  state = assignCardToRole(state, wCard.id, 'WARRIOR');
  state = assignCardToRole(state, sCard.id, 'SENTINEL');
  state = assignCardToRole(state, mCard.id, 'MAGE');
  assert.equal(canEndPhase(state), true);

  const locked = endPlanningPhase(state);
  assert.equal(locked.phase, 'REVEAL');
  assert.ok(locked.pendingPlayerFormation);
  assert.ok(locked.pendingOpponentFormation);
  // Active hand emptied on lock; reserve still holds remaining 3 cards
  assert.equal(locked.playerHand.length, 0);
  assert.equal(locked.playerReserve.length, 3);

  const clashed = resolveFormationClash(locked);
  const next = advanceAfterClash(clashed);
  assert.equal(next.turn, 2);
  assert.equal(next.phase, 'PLANNING');
  // Deployed card NEVER returns to hand
  assert.equal(next.playerHand.some((c) => c.id === wCard.id), false);
  // Auto-drawn from Reserve back up to strictly <= 3 cards in active hand!
  assert.ok(next.playerHand.length <= 3);
  assert.equal(next.playerHand.length, Math.min(3, 6 - next.playerGraveyard.length));
});

test('1v1 clash math enforces aligned Front Left/Right pairing, Guard Hold, and full sequential overkill Front -> Mage -> Player HP', () => {
  let state = createInitialColiseumState(INITIAL_DECK, { mode: '1v1', unlimitedTurns: true });
  state = endPlanningPhase(state, { allowAutoFill: true });

  // Case A: Attacker (< floor(DEF/2)) vs high-DEF DEF-major yields 0 damage & triggers Guard Hold
  const blockedForm = {
    ...state.pendingPlayerFormation!,
    WARRIOR: { ...state.pendingPlayerFormation!.WARRIOR!, atk: 2, special: 'Double Attack' as const, penaltyTag: undefined },
    SENTINEL: { ...state.pendingPlayerFormation!.SENTINEL!, currentHp: 8, atk: 1, def: 8, special: 'Shield' as const, penaltyTag: undefined },
    MAGE: null,
  };
  const highDefOppForm = {
    ...state.pendingOpponentFormation!,
    WARRIOR: { ...state.pendingOpponentFormation!.WARRIOR!, currentHp: 9, atk: 2, def: 12, special: 'Shield' as const, penaltyTag: undefined },
    SENTINEL: { ...state.pendingOpponentFormation!.SENTINEL!, atk: 2, def: 4, special: 'Double Attack' as const, penaltyTag: undefined },
    MAGE: null,
  };
  const zeroDmgClash = resolveFormationClash({
    ...state,
    playerPairing: 'ALIGNED',
    opponentPairing: 'ALIGNED',
    pendingPlayerFormation: blockedForm,
    pendingOpponentFormation: highDefOppForm,
  });
  const pLeftAtk = zeroDmgClash.lastClash?.attacks?.find((a) => a.attackerSide === 'PLAYER' && a.attackerSlot === 'WARRIOR');
  assert.equal(pLeftAtk?.totalAttackDamage, 0);
  assert.equal(pLeftAtk?.guardHoldTriggered, true);

  // Case B: Overkill shatters Front-Left and overflows full remainder -> Mage HP -> Player HP
  const pForm = {
    WARRIOR: { ...state.pendingPlayerFormation!.WARRIOR!, atk: 8, def: 1, currentHp: 6, maxHp: 6, special: 'Double Attack' as const, penaltyTag: undefined, element: undefined },
    SENTINEL: null,
    MAGE: null,
  };
  const oForm = {
    WARRIOR: { ...state.pendingOpponentFormation!.WARRIOR!, atk: 2, def: 1, currentHp: 2, maxHp: 2, special: 'Double Attack' as const, penaltyTag: undefined, element: undefined },
    SENTINEL: null,
    MAGE: { ...state.pendingOpponentFormation!.MAGE!, atk: 1, def: 1, currentHp: 3, maxHp: 3, special: 'Heal' as const, rarity: 'COMMON' as const, penaltyTag: undefined, element: undefined },
  };
  const clashed = resolveFormationClash({
    ...state,
    playerPairing: 'ALIGNED',
    opponentPairing: 'ALIGNED',
    pendingPlayerFormation: pForm,
    pendingOpponentFormation: oForm,
  });
  const att = clashed.lastClash!.attacks!.find((a) => a.attackerSide === 'PLAYER' && a.attackerSlot === 'WARRIOR')!;
  // 8 ATK vs 1 DEF -> 7 base + (+2 BREACH + +1 DUELIST_EDGE) = 10 total DMG -> 2 Front + 3 Mage (dead) + 5 Player HP
  assert.equal(att.totalAttackDamage, 10);
  assert.equal(att.defenderDestroyed, true);
  assert.equal(att.overkillDamage, 8);
  assert.equal(att.overflowToMage, 3);
  assert.equal(att.overflowToPlayerHp, 5);
  assert.equal(att.mageDestroyed, true);
  assert.equal(clashed.opponentSlots.WARRIOR, null);
  assert.equal(clashed.opponentSlots.MAGE, null);
  assert.ok(clashed.opponentGraveyard.length >= 2);
  assert.match(clashed.opponentGraveyard[0]!.causeOfDeath, /Shattered in|Overflow breached/);

  const next = advanceAfterClash(clashed);
  assert.equal(next.opponentSlotsLocked.WARRIOR, false);
  assert.equal(next.opponentSlots.WARRIOR, null);
});

test('1v1 Coliseum starts immediately in PLANNING with 3-hand + 3-reserve and calculates 1v1 RP rewards', () => {
  const state = createInitialColiseumState(INITIAL_DECK, {
    mode: '1v1',
    playerRank: 'E',
    playerWinStreak: 0,
    opponentRank: 'B',
  });
  assert.equal(state.mode, '1v1');
  assert.equal(state.phase, 'PLANNING');
  assert.equal(state.playerHp, 15);
  assert.equal(state.opponentHp, 15);
  assert.equal(state.playerHand.length, 3);
  assert.equal(state.playerReserve.length, 3);

  const warrior = state.playerHand.find((c) => c.special === 'Double Attack' || c.special === 'Pierce') ?? state.playerHand[0]!;
  const assigned = assignCardToRole(state, warrior.id, 'WARRIOR');
  assert.equal(assigned.playerSlots.WARRIOR?.id, warrior.id);

  const endedPlan = endPlanningPhase(assigned, { allowAutoFill: true });
  assert.equal(endedPlan.phase, 'REVEAL');
  const clashed = resolveFormationClash(endedPlan);

  // Victory as E-Rank vs B-Rank in 1v1: +35 Upset RP
  const won = advanceAfterClash({
    ...clashed,
    opponentHp: 0,
    playerHp: 8,
  });
  assert.equal(won.phase, 'DUEL_END');
  assert.equal(won.winner, 'PLAYER');
  assert.equal(won.rpReward, 35);

  // Loss vs higher-rank B-Rank opponent deducts -10 RP
  const lost = advanceAfterClash({
    ...clashed,
    playerHp: 0,
    opponentHp: 6,
  });
  assert.equal(lost.phase, 'DUEL_END');
  assert.equal(lost.winner, 'OPPONENT');
  assert.equal(lost.rpReward, -10);

  // Finite round cap Draw yields 0 RP & 0 Cores
  const drawMatch = advanceAfterClash({
    ...clashed,
    unlimitedTurns: false,
    maxTurns: 4,
    turn: 4,
    playerHp: 5,
    opponentHp: 5,
  });
  assert.equal(drawMatch.phase, 'DUEL_END');
  assert.equal(drawMatch.winner, 'DRAW');
  assert.equal(drawMatch.rpReward, 0);
});

test('Arena resolveFormationClash wires effectRegistry and card effectParams into combat output', () => {
  const base = createInitialColiseumState(INITIAL_DECK, {
    mode: '1v1',
    playerRank: 'D',
    effectRegistry: {
      eff_mage_siphon: {
        effect_id: 'eff_mage_siphon',
        name: 'Astral Siphon',
        description_template: 'Deals +2 direct enemy Player HP damage.',
        trigger_phase: 'PHASE_2_FLEX',
        target: 'SELF_MAGE',
        params: { playerHpDamage: 2 },
        enabled: true,
      },
    },
  });
  const mageCard = base.playerHand[0]!;
  const boostedState = {
    ...base,
    playerSlots: {
      WARRIOR: null,
      SENTINEL: null,
      MAGE: {
        ...mageCard,
        effectId: 'eff_mage_siphon',
        effectName: 'Astral Siphon',
        effectParams: { playerHpDamage: 3 },
      },
    },
    opponentSlots: {
      WARRIOR: null,
      SENTINEL: null,
      MAGE: null,
    },
  };
  const revealed = endPlanningPhase(boostedState, { allowAutoFill: false });
  const clashed = resolveFormationClash(revealed);
  assert.ok(clashed.opponentHp <= base.opponentMaxHp - 3);
  assert.ok(
    clashed.lastClash?.triggeredEffects.some(
      (ef) => ef.text.includes('3') || ef.badge.toUpperCase().includes('ASTRAL'),
    ),
  );
});

test('Final Ascension Trial pits player vs @FirstShadow and ARISE extraction works cleanly', () => {
  const trialState = createInitialColiseumState(INITIAL_DECK, {
    mode: '1v1',
    playerRank: 'S',
    isFinalTrial: true,
  });
  assert.equal(trialState.opponentName, '@FirstShadow');
  assert.equal(trialState.opponentRank, 'ASCENDED');

  let state = createInitialColiseumState(INITIAL_DECK, { shadowMonarchLevel: 1 });
  state = { ...state, turn: 3, playerHp: 3, opponentHp: 2 };
  state = endPlanningPhase(state, { allowAutoFill: true });
  const clashed = resolveFormationClash(state);
  assert.equal(clashed.lastClash?.escalationActive, false);
  assert.equal(clashed.lastClash?.playerAwakened, true);
  assert.equal(clashed.lastClash?.opponentAwakened, true);
  assert.ok(clashed.lastClash?.prePlayerFormation.SENTINEL!.currentHp! > 0);
  assert.ok(['EMPOWER', 'SHIELD'].includes(clashed.lastClash!.playerMageBuff.buffKind));
  assert.match(clashed.lastClash!.playerMageBuff.plaqueText, /(EMPOWER \+\d+ ATK|WARD \+\d+ DEF|HEAL \+\d+ HP|SHIELD \+\d+ DEF)/);

  // Without destroyed enemy cards, Sovereign's Echo yields null
  const noKillEnd = advanceAfterClash(
    { ...clashed, opponentHp: 0, playerHp: 5, opponentGraveyard: [] },
    { sovereignsEchoEquipped: true },
  );
  assert.equal(noKillEnd.extractedShadow, null);

  // With a destroyed non-Shadow enemy in opponentGraveyard + Sovereign's Echo equipped -> extracts 0.8x monochrome shadow
  const defeatedEnemy = clashed.lastClash!.opponentFormation.SENTINEL!;
  const ended = advanceAfterClash(
    {
      ...clashed,
      opponentHp: 0,
      playerHp: 5,
      opponentGraveyard: [
        {
          card: defeatedEnemy,
          role: 'SENTINEL',
          turnLost: 3,
          causeOfDeath: 'Shattered',
        },
      ],
    },
    { sovereignsEchoEquipped: true, randomRoll: 0.2 },
  );
  assert.equal(ended.phase, 'DUEL_END');
  assert.equal(ended.winner, 'PLAYER');
  assert.ok(ended.extractedShadow);
  assert.equal(ended.extractedShadow.rarity, 'SHADOW');
  assert.equal(ended.extractedShadow.penaltyTag, 'FROZEN -20%');
  assert.equal(ended.extractedShadow.sourceCardId, defeatedEnemy.id);
  assert.equal(ended.extractedShadow.atk, Math.max(1, Math.floor(defeatedEnemy.atk * 0.8)));
  assert.equal(ended.extractedShadow.def, Math.max(1, Math.floor(defeatedEnemy.def * 0.8)));
  assert.equal(ended.extractedShadow.hp, Math.max(1, Math.floor(defeatedEnemy.maxHp * 0.8)));

  // Unique per original card ID: cannot extract the same source card again
  const duplicateGuardEnd = advanceAfterClash(
    {
      ...clashed,
      opponentHp: 0,
      playerHp: 5,
      opponentGraveyard: [
        { card: defeatedEnemy, role: 'SENTINEL', turnLost: 3, causeOfDeath: 'Shattered' },
      ],
    },
    { sovereignsEchoEquipped: true, existingShadowSourceIds: [defeatedEnemy.id] },
  );
  assert.equal(duplicateGuardEnd.extractedShadow, null);

  const shatter = triggerAriseShatter(ended);
  assert.equal(shatter.phase, 'ARISE_SHATTER');
  const extracted = completeAriseExtraction(shatter);
  assert.equal(extracted.phase, 'ARISE_EXTRACTED');
});

test('Shadow cards match any role once per duel, Common/Rare suppress specials, and Mythic penalties trigger', () => {
  const shadowWildcard = {
    ...buildPlayerArenaHand(INITIAL_DECK)[0]!,
    id: 'shadow-wild-1',
    rarity: 'SHADOW' as const,
    special: 'Double Attack' as const,
  };
  assert.equal(doesCardMatchRole(shadowWildcard, 'WARRIOR'), true);
  assert.equal(doesCardMatchRole(shadowWildcard, 'SENTINEL'), true);
  assert.equal(doesCardMatchRole(shadowWildcard, 'MAGE'), true);

  // Common Sentinel has no special shield bonus; Mythic Drain triggers Recoil -1 Core penalty
  let state = createInitialColiseumState(INITIAL_DECK, { mode: '1v1' });
  state = endPlanningPhase(state, { allowAutoFill: true });
  const basePlayerForm = state.pendingPlayerFormation!;
  const baseOppForm = state.pendingOpponentFormation!;

  const clashed = resolveFormationClash({
    ...state,
    pendingPlayerFormation: {
      WARRIOR: { ...basePlayerForm.WARRIOR!, rarity: 'COMMON', special: 'Double Attack', penaltyTag: undefined },
      SENTINEL: { ...basePlayerForm.SENTINEL!, rarity: 'RARE', special: 'Shield', penaltyTag: undefined },
      MAGE: {
        ...basePlayerForm.MAGE!,
        rarity: 'MYTHIC',
        special: 'Drain',
        mythicPenalty: 'Recoil -1 Core',
        penaltyTag: undefined,
      },
    },
    pendingOpponentFormation: {
      WARRIOR: { ...baseOppForm.WARRIOR!, rarity: 'COMMON', special: 'Pierce', penaltyTag: undefined },
      SENTINEL: { ...baseOppForm.SENTINEL!, rarity: 'RARE', special: 'Shield', penaltyTag: undefined },
      MAGE: { ...baseOppForm.MAGE!, rarity: 'COMMON', special: 'Heal', penaltyTag: undefined },
    },
  });

  // Rare Shield did NOT grant shield; Mythic Recoil badge fired
  assert.equal(clashed.lastClash?.playerShieldGranted, 0);
  assert.ok(clashed.lastClash?.triggeredEffects.some((e) => e.badge === 'MYTHIC TOLL'));
});

test('Shadow extraction chance honors upset multiplier and Shadow Monarch skill bonus', () => {
  assert.equal(calculateShadowExtractionChance({ upsetBonus: false, shadowMonarchLevel: 0, turn: 1 }), 12);
  assert.equal(calculateShadowExtractionChance({ upsetBonus: true, shadowMonarchLevel: 0, turn: 1 }), 18);
  assert.equal(calculateShadowExtractionChance({ upsetBonus: true, shadowMonarchLevel: 3, turn: 1 }), 33);
});

test('Palace Openings place any Front card in Left/Right, restrict MAGE to Support only, overflow empty openings directly, and run unlimited rounds past Turn 4', () => {
  let state = createInitialColiseumState(INITIAL_DECK, {
    mode: '1v1',
    unlimitedTurns: true,
  });

  const sentinelCard = state.playerHand.find((c) => c.special === 'Shield')!;
  const warriorCard = state.playerHand.find((c) => c.special === 'Double Attack' || c.special === 'Pierce')!;

  // Placing non-Support card in MAGE chamber is rejected cleanly
  const illegalMage = tryAssignCardToRole(state, warriorCard.id, 'MAGE');
  assert.equal(illegalMage.ok, false);
  assert.equal(illegalMage.error, 'Mage chamber: Support only');

  // Front openings allow ATK-major or DEF-major interchangeably
  state = assignCardToRole(state, sentinelCard.id, 'WARRIOR');
  state = assignCardToRole(state, warriorCard.id, 'SENTINEL');
  assert.equal(state.playerSlots.WARRIOR?.id, sentinelCard.id);
  assert.equal(state.playerSlots.SENTINEL?.id, warriorCard.id);

  // Removing or replacing a slot works cleanly
  state = unassignRoleSlot(state, 'SENTINEL');
  assert.equal(state.playerSlots.SENTINEL, null);

  // End phase allowed even with only WARRIOR (Front-Left) assigned
  assert.equal(canEndPhase(state), true);
  const locked = endPlanningPhase(state);
  assert.equal(locked.phase, 'REVEAL');
  assert.equal(locked.pendingPlayerFormation?.SENTINEL, null);
  assert.equal(locked.pendingPlayerFormation?.MAGE, null);

  // Empty opponent Front-Left opening skips defender and sends full ATK + DIRECT_BREACH (+1) -> Player HP
  const basePlayerWar = {
    ...locked.pendingPlayerFormation!.WARRIOR!,
    atk: 4,
    rarity: 'COMMON' as const,
    special: 'Pierce' as const,
    effectId: undefined,
    effectParams: undefined,
    penaltyTag: undefined,
    element: undefined,
  };
  const oppWar = {
    ...locked.pendingOpponentFormation!.WARRIOR!,
    atk: 5,
    rarity: 'COMMON' as const,
    special: 'Double Attack' as const,
    effectId: undefined,
    effectParams: undefined,
    penaltyTag: undefined,
    element: undefined,
  };
  const emptySlotClash = resolveFormationClash({
    ...locked,
    playerPairing: 'ALIGNED',
    opponentPairing: 'ALIGNED',
    pendingPlayerFormation: {
      WARRIOR: basePlayerWar,
      SENTINEL: null,
      MAGE: null,
    },
    pendingOpponentFormation: {
      WARRIOR: null,
      SENTINEL: oppWar,
      MAGE: null,
    },
  });
  const directAtt = emptySlotClash.lastClash?.attacks?.find((a) => a.attackerSide === 'PLAYER' && a.attackerSlot === 'WARRIOR');
  assert.equal(directAtt?.targetWasEmpty, true);
  assert.equal(directAtt?.overflowToPlayerHp, 5); // 4 ATK + 1 DIRECT BREACH
  assert.equal(emptySlotClash.lastClash?.totalCoreDamageToOpponent, 5);
  assert.equal(emptySlotClash.lastClash?.playerMageBuff.amount, 0);

  // Shadow card marks playerShadowPerfectFitUsed on deployment
  const shadowCard = {
    ...basePlayerWar,
    id: 'shadow-test-once',
    rarity: 'SHADOW' as const,
    atk: 4,
    def: 4,
    special: 'Shield' as const,
  };
  const firstShadowClash = resolveFormationClash({
    ...locked,
    playerShadowPerfectFitUsed: false,
    pendingPlayerFormation: {
      WARRIOR: shadowCard,
      SENTINEL: null,
      MAGE: null,
    },
    pendingOpponentFormation: {
      WARRIOR: oppWar,
      SENTINEL: null,
      MAGE: null,
    },
  });
  assert.equal(firstShadowClash.playerShadowPerfectFitUsed, true);

  // Unlimited turns continues past Turn 4 while both Cores are > 0
  const turn5 = advanceAfterClash({
    ...emptySlotClash,
    unlimitedTurns: true,
    turn: 4,
    playerHp: 6,
    opponentHp: 5,
  });
  assert.equal(turn5.phase, 'PLANNING');
  assert.equal(turn5.turn, 5);
});

test('Exact equipped deck sync deploys exact 5 instances (and exact 3 when partial), preserves HP/stars/stats, and never recycles destroyed cards', () => {
  const baseSix = [...INITIAL_DECK, { ...INITIAL_DECK[0]!, rarity: 'COMMON' as const, name: 'Spare Test Vessel' }];
  const customDeck = baseSix.map((c, idx) => ({
    ...c,
    id: `exact-card-${idx + 1}`,
    atk: 4 + idx,
    def: 3 + idx,
    hp: 10 + idx,
    maxHp: 10 + idx,
    currentHp: idx === 0 ? 4 : 10 + idx,
    starTier: ((idx % 4) + 1) as 1 | 2 | 3 | 4 | 5,
  }));

  // 1. Equip exact 5 cards (skip index 2)
  const equipped5 = ['exact-card-1', 'exact-card-2', 'exact-card-4', 'exact-card-5', 'exact-card-6'];
  const state5 = createInitialColiseumState(customDeck, {
    deckSlots: equipped5,
    unlimitedTurns: true,
  });
  assert.equal(state5.strictEquippedDeck, true);
  const deployed5 = [...state5.playerHand, ...state5.playerReserve];
  assert.equal(deployed5.length, 5);
  assert.deepEqual(
    deployed5.map((c) => c.id).sort(),
    [...equipped5].sort(),
  );
  const damagedHero = deployed5.find((c) => c.id === 'exact-card-1')!;
  assert.equal(damagedHero.currentHp, 4);
  assert.equal(damagedHero.maxHp, 10);
  assert.equal(damagedHero.atk, 4);
  assert.equal(damagedHero.def, 3);
  assert.equal(damagedHero.starTier, 1);
  assert.ok(!deployed5.some((c) => c.id === 'exact-card-3'));

  // 2. Partial deck (3 cards equipped) deploys ONLY those 3 with ZERO random fill
  const equipped3 = ['exact-card-1', 'exact-card-2', 'exact-card-4', null, null];
  const state3 = createInitialColiseumState(customDeck, {
    deckSlots: equipped3,
    unlimitedTurns: true,
  });
  const deployed3 = [...state3.playerHand, ...state3.playerReserve];
  assert.equal(deployed3.length, 3);
  assert.deepEqual(
    deployed3.map((c) => c.id).sort(),
    ['exact-card-1', 'exact-card-2', 'exact-card-4'].sort(),
  );

  // 3. Strict deck never recycles destroyed cards from graveyard into hand/reserve
  let clashState = endPlanningPhase(state5);
  clashState = resolveFormationClash(clashState);
  const killedCard = state5.playerHand[0]!;
  const afterKill = advanceAfterClash({
    ...clashState,
    playerHand: [],
    playerReserve: [],
    playerSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
    playerGraveyard: [
      { card: killedCard, role: 'WARRIOR', turnLost: 1, causeOfDeath: 'Shattered' },
    ],
    playerHp: 8,
    opponentHp: 8,
  });
  assert.equal(afterKill.playerHand.some((c) => c.id === killedCard.id), false);
  assert.equal(afterKill.playerReserve.some((c) => c.id === killedCard.id), false);

  // 4. DUEL_END records damaged surviving cards summary
  const survivedDamaged = { ...customDeck[1]!, currentHp: 3, maxHp: 11, defeated: false };
  const endWithDmg = advanceAfterClash({
    ...clashState,
    playerHand: [survivedDamaged as any],
    playerReserve: [],
    playerSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
    playerHp: 5,
    opponentHp: 0,
  });
  assert.equal(endWithDmg.phase, 'DUEL_END');
  assert.equal(endWithDmg.damagedCards?.length, 1);
  assert.equal(endWithDmg.damagedCards?.[0]?.id, 'exact-card-2');
  assert.equal(endWithDmg.damagedCards?.[0]?.currentHp, 3);
});

test('Persistent card damage, permanent destruction, and repairDeckCard economy rules', () => {
  const basePlayer = {
    ...INITIAL_PLAYER_STATE,
    cores: 100,
    deck: INITIAL_DECK.slice(0, 5).map((c, idx) => ({
      ...c,
      id: `persist-${idx + 1}`,
      hp: 10,
      maxHp: 10,
      currentHp: 10,
    })),
    deckSlots: ['persist-1', 'persist-2', 'persist-3', 'persist-4', 'persist-5'],
  };

  // Damage persist-1 to 4/10 and destroy persist-2
  const postBattle = applyCardDamageAndDestruction(
    basePlayer,
    [{ id: 'persist-1', currentHp: 4, maxHp: 10 }],
    ['persist-2'],
  );
  assert.equal(postBattle.deck.some((c) => c.id === 'persist-2'), false);
  assert.equal(postBattle.deckSlots?.[1], null);
  const dmgCard = postBattle.deck.find((c) => c.id === 'persist-1')!;
  assert.equal(getCardCurrentHp(dmgCard), 4);
  assert.equal(getCardMaxHp(dmgCard), 10);

  // Repair persist-1 restores full HP and deducts exact cost
  const expectedCost = getCardRepairCost(dmgCard);
  assert.ok(expectedCost > 0);
  const repaired = repairDeckCard(postBattle, 'persist-1');
  assert.equal(repaired.ok, true);
  if (!repaired.ok) return;
  assert.equal(repaired.cost, expectedCost);
  assert.equal(repaired.nextState.cores, 100 - expectedCost);
  const restoredCard = repaired.nextState.deck.find((c) => c.id === 'persist-1')!;
  assert.equal(getCardCurrentHp(restoredCard), 10);

  // Rejects repairing undamaged card
  const alreadyFull = repairDeckCard(repaired.nextState, 'persist-1');
  assert.equal(alreadyFull.ok, false);

  // Rejects insufficient Cores
  const noCores = repairDeckCard({ ...postBattle, cores: 0 }, 'persist-1');
  assert.equal(noCores.ok, false);
});

test('Passive Skill Effect engine: HEALING, BOOSTER, STANCE_SWAP, STANCE_NERF, cooldowns, frequency limits, and phase revert', () => {
  const nowMs = 1_700_000_000_000;
  const adminSkills = [
    {
      skill_id: 'admin-heal-1',
      name: 'Emerald Chalice',
      type: 'NORMAL' as const,
      effect_type: 'HEALING' as const,
      category: 'oracle' as const,
      icon_key: 'heal-chalice' as const,
      rarity: 'COMMON' as const,
      shortDesc: 'Restore card & core HP',
      cooldown_seconds: 0,
      frequency: 'ONCE_PER_DUEL' as const,
      duration: 'DUEL' as const,
      trigger_phase: 'PHASE_1_AUTO_CLASH' as const,
      target_scope: 'ALL' as const,
      target_count: 2 as const,
      heal_per_card: 3,
      core_heal: 2,
      unlock_source: { kind: 'RANK' as const, refId: 'E' },
      maxLevel: 3,
      baseCost: 20,
      active: true,
    },
    {
      skill_id: 'admin-boost-1',
      name: 'Iron Surge',
      type: 'NORMAL' as const,
      effect_type: 'BOOSTER' as const,
      category: 'combat' as const,
      icon_key: 'boost-chevron' as const,
      rarity: 'COMMON' as const,
      shortDesc: 'Boost ATK for phase',
      cooldown_seconds: 0,
      frequency: 'ONCE_PER_PHASE' as const,
      duration: 'PHASE' as const,
      trigger_phase: 'PHASE_1_AUTO_CLASH' as const,
      target_scope: 'ALL' as const,
      stat_type: 'ATK' as const,
      boost_amount: 2,
      target_count: 1 as const,
      unlock_source: { kind: 'RANK' as const, refId: 'E' },
      maxLevel: 3,
      baseCost: 20,
      active: true,
    },
    {
      skill_id: 'admin-swap-1',
      name: 'Astral Swap',
      type: 'SPECIAL' as const,
      effect_type: 'STANCE_SWAP' as const,
      category: 'shadow' as const,
      icon_key: 'swap-twin-arrows' as const,
      rarity: 'LEGENDARY' as const,
      shortDesc: 'Swap slot cards',
      cooldown_seconds: 7200,
      frequency: 'ONCE_PER_DUEL' as const,
      duration: 'DUEL' as const,
      trigger_phase: 'PHASE_1_AUTO_CLASH' as const,
      target_scope: 'ALL' as const,
      target_count: 1 as const,
      unlock_source: { kind: 'ADMIN_GIFT' as const, refId: 'admin-event' },
      maxLevel: 1,
      baseCost: 50,
      active: true,
    },
    {
      skill_id: 'admin-nerf-1',
      name: 'Shatter Curse',
      type: 'NORMAL' as const,
      effect_type: 'STANCE_NERF' as const,
      category: 'combat' as const,
      icon_key: 'nerf-shard' as const,
      rarity: 'MYTHIC' as const,
      shortDesc: 'Reduce enemy DEF',
      cooldown_seconds: 0,
      frequency: 'ONCE_PER_PHASE' as const,
      duration: 'PHASE' as const,
      trigger_phase: 'PHASE_1_AUTO_CLASH' as const,
      target_scope: 'ALL' as const,
      target_count: 1 as const,
      stat_type: 'DEF' as const,
      reduction_amount: 2,
      unlock_source: { kind: 'QUEST' as const, refId: 'quest-1' },
      maxLevel: 3,
      baseCost: 40,
      active: true,
    },
  ];
  const byId = (id: string) => adminSkills.find((s) => s.skill_id === id)!;

  let duel = createInitialColiseumState(INITIAL_DECK.slice(0, 5), {
    playerRank: 'E',
    opponentName: 'Skill Dummy',
    mode: '1v1',
    playerLivingArt: true,
    opponentLivingArt: true,
  });
  assert.equal(duel.playerLivingArt, true);
  assert.equal(duel.opponentLivingArt, true);

  // Populate all 3 player and opponent slots deterministically
  const pCardW = { ...duel.playerHand[0]!, id: 'pw-1', role: 'WARRIOR' as const, atk: 5, def: 3, currentHp: 4, maxHp: 10 };
  const pCardS = { ...duel.playerHand[1]!, id: 'ps-1', role: 'SENTINEL' as const, atk: 3, def: 6, currentHp: 9, maxHp: 10 };
  const pCardM = { ...duel.playerHand[2]!, id: 'pm-1', role: 'MAGE' as const, atk: 4, def: 2, currentHp: 5, maxHp: 8 };
  const eCardW = { ...duel.opponentPool[0]!, id: 'ew-1', role: 'WARRIOR' as const, atk: 6, def: 4, currentHp: 8, maxHp: 8 };
  const eCardS = { ...duel.opponentPool[1]!, id: 'es-1', role: 'SENTINEL' as const, atk: 2, def: 5, currentHp: 10, maxHp: 10 };
  duel = {
    ...duel,
    playerHp: 14,
    playerMaxHp: 20,
    playerSlots: { WARRIOR: pCardW, SENTINEL: pCardS, MAGE: pCardM },
    playerHand: [pCardW, pCardS, pCardM],
    opponentSlots: { WARRIOR: eCardW, SENTINEL: eCardS, MAGE: null },
  };

  // A. HEALING: temp HP capped at maxHp + optional Core heal + once-per-duel block
  const healSkill = byId('admin-heal-1');
  const healRes = activateSkillInDuel(duel, {
    skill: healSkill,
    friendlyCardIds: ['pw-1', 'ps-1'],
    nowMs,
  });
  assert.equal(healRes.ok, true);
  assert.equal(healRes.nextDuel.playerSlots.WARRIOR?.currentHp, 7); // 4 + 3
  assert.equal(healRes.nextDuel.playerSlots.SENTINEL?.currentHp, 10); // capped at maxHp 10
  assert.equal(healRes.nextDuel.playerHp, 16); // 14 + 2 core heal

  const healRepeat = activateSkillInDuel(healRes.nextDuel, {
    skill: healSkill,
    friendlyCardIds: ['pw-1'],
    nowMs,
  });
  assert.equal(healRepeat.ok, false);
  assert.match(healRepeat.error ?? '', /once per duel/i);

  // B. BOOSTER: temp ATK boost + reverts on clearTemporaryPhaseSkillModifiers + once-per-phase block
  const boostSkill = byId('admin-boost-1');
  const boostRes = activateSkillInDuel(healRes.nextDuel, {
    skill: boostSkill,
    friendlyCardIds: ['pw-1'],
    nowMs,
  });
  assert.equal(boostRes.ok, true);
  assert.equal(boostRes.nextDuel.playerSlots.WARRIOR?.atk, 7); // 5 + 2
  const boostRepeat = activateSkillInDuel(boostRes.nextDuel, {
    skill: boostSkill,
    friendlyCardIds: ['pw-1'],
    nowMs,
  });
  assert.equal(boostRepeat.ok, false);
  assert.match(boostRepeat.error ?? '', /this phase/i);
  const afterPhaseClear = clearTemporaryPhaseSkillModifiers(boostRes.nextDuel);
  assert.equal(afterPhaseClear.playerSlots.WARRIOR?.atk, 5);
  assert.deepEqual(afterPhaseClear.usedSkillIdsPhase, []);

  // C1. STANCE_SWAP: swaps friendly slot card with opponent slot card + starts 2h (7200s) cooldown
  const swapSkill = byId('admin-swap-1');
  const swapRes = activateSkillInDuel(afterPhaseClear, {
    skill: swapSkill,
    playerSlotRole: 'WARRIOR',
    enemySlotRole: 'SENTINEL',
    nowMs,
  });
  assert.equal(swapRes.ok, true);
  assert.equal(swapRes.nextDuel.playerSlots.WARRIOR?.id, 'es-1');
  assert.equal(swapRes.nextDuel.opponentSlots.SENTINEL?.id, 'pw-1');
  assert.equal(swapRes.activation?.cooldownStartedSec, 7200);
  assert.equal(swapRes.cooldownUntilMs, nowMs + 7200 * 1000);

  // Cooldown gate blocks immediate re-activation
  const swapBlocked = activateSkillInDuel(afterPhaseClear, {
    skill: swapSkill,
    playerSlotRole: 'WARRIOR',
    enemySlotRole: 'SENTINEL',
    cooldownReadyAtMs: swapRes.cooldownUntilMs,
    nowMs: nowMs + 1000,
  });
  assert.equal(swapBlocked.ok, false);
  assert.match(swapBlocked.error ?? '', /cooldown/i);

  // C2. STANCE_NERF: reduces enemy DEF + reverts on clearTemporaryPhaseSkillModifiers
  const nerfSkill = byId('admin-nerf-1');
  const nerfRes = activateSkillInDuel(afterPhaseClear, {
    skill: nerfSkill,
    enemyCardId: 'ew-1',
    nerfStat: 'DEF',
    nowMs,
  });
  assert.equal(nerfRes.ok, true);
  assert.equal(nerfRes.nextDuel.opponentSlots.WARRIOR?.def, 2); // 4 - 2
  const nerfCleared = clearTemporaryPhaseSkillModifiers(nerfRes.nextDuel);
  assert.equal(nerfCleared.opponentSlots.WARRIOR?.def, 4);
});

test('Card Exhaustion Loss Rule ends duel immediately with zero graveyard recycling even when Core HP > 0', () => {
  const base = createInitialColiseumState(INITIAL_DECK, { mode: '1v1', unlimitedTurns: true });
  const clash = resolveFormationClash(endPlanningPhase(base));

  // 1. All player cards destroyed/gone while playerHp = 10 -> immediate DEFEAT
  const exhaustedPlayer = advanceAfterClash({
    ...clash,
    unlimitedTurns: true,
    playerHp: 10,
    opponentHp: 10,
    playerHand: [],
    playerReserve: [],
    playerSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
    playerGraveyard: base.playerHand.map((c) => ({
      card: { ...c, currentHp: 0, defeated: true },
      role: 'WARRIOR' as const,
      turnLost: 1,
      causeOfDeath: 'Destroyed',
    })),
  });
  assert.equal(exhaustedPlayer.phase, 'DUEL_END');
  assert.equal(exhaustedPlayer.winner, 'OPPONENT');
  assert.equal(exhaustedPlayer.defeatReason, 'Vessel Exhausted — no cards left in hand or slots');
  assert.equal(exhaustedPlayer.playerHand.length, 0);
  assert.equal(exhaustedPlayer.playerReserve.length, 0);

  // 2. Living card in slot + 0 hand/reserve keeps duel alive (no exhaustion loss)
  const survivor = { ...base.playerHand[0]!, currentHp: 5, defeated: false };
  const survivingState = advanceAfterClash({
    ...clash,
    unlimitedTurns: true,
    playerHp: 10,
    opponentHp: 10,
    playerHand: [],
    playerReserve: [],
    playerSlots: { WARRIOR: survivor, SENTINEL: null, MAGE: null },
    opponentSlots: { WARRIOR: { ...base.opponentPool[0]!, currentHp: 5, defeated: false }, SENTINEL: null, MAGE: null },
    playerGraveyard: base.playerHand.slice(1).map((c) => ({
      card: { ...c, currentHp: 0, defeated: true },
      role: 'SENTINEL' as const,
      turnLost: 1,
      causeOfDeath: 'Destroyed',
    })),
  });
  assert.equal(survivingState.phase, 'PLANNING');
  assert.equal(survivingState.playerHand.length, 0);
  assert.equal(survivingState.playerSlots.WARRIOR?.id, survivor.id);

  // 3. Opponent exhaustion -> immediate VICTORY even if opponentHp > 0
  const exhaustedOpp = advanceAfterClash({
    ...clash,
    unlimitedTurns: true,
    playerHp: 6,
    opponentHp: 10,
    opponentPool: [],
    opponentSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
    opponentGraveyard: base.opponentPool.slice(0, 3).map((c) => ({
      card: { ...c, currentHp: 0, defeated: true },
      role: 'MAGE' as const,
      turnLost: 1,
      causeOfDeath: 'Destroyed',
    })),
  });
  assert.equal(exhaustedOpp.phase, 'DUEL_END');
  assert.equal(exhaustedOpp.winner, 'PLAYER');
});

test('autoAssignTimeoutFormation prioritizes global Perfect Fit matches before off-role fallback', async () => {
  const { autoAssignTimeoutFormation } = await import('./gameCore.ts');
  const base = createInitialColiseumState(INITIAL_DECK, { mode: '1v1', unlimitedTurns: true });
  const warCard = { ...base.playerHand[0]!, id: 'fit-war', special: 'Double Attack' as const, rarity: 'COMMON' as const, atk: 6, def: 2, currentHp: 8, maxHp: 8, defeated: false };
  const senCard = { ...base.playerHand[1]!, id: 'fit-sen', special: 'Shield' as const, rarity: 'COMMON' as const, atk: 2, def: 6, currentHp: 10, maxHp: 10, defeated: false };
  const magCard = { ...base.playerHand[2]!, id: 'fit-mag', special: 'Heal' as const, rarity: 'COMMON' as const, atk: 3, def: 3, currentHp: 8, maxHp: 8, defeated: false };

  const assigned = autoAssignTimeoutFormation(
    {
      ...base,
      phase: 'PLANNING',
      playerSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
      playerHand: [magCard, senCard, warCard],
    },
    'seed-timeout',
    'nonce-1',
  );
  assert.equal(assigned.playerSlots.WARRIOR?.id, 'fit-war');
  assert.equal(assigned.playerSlots.SENTINEL?.id, 'fit-sen');
  assert.equal(assigned.playerSlots.MAGE?.id, 'fit-mag');
});

test('Equipped deck without any Shadow card yields zero Shadow cards in Phase 1 hand & Phase 2 reserve, with empty slots unfilled', () => {
  const nonShadowCards = INITIAL_DECK.filter((c) => c.rarity !== 'SHADOW');
  const shadowOwnedButUnequipped = INITIAL_DECK.find((c) => c.rarity === 'SHADOW')!;
  assert.ok(shadowOwnedButUnequipped);

  // Only 4 non-shadow cards equipped out of 5 slots
  const deckSlots = [nonShadowCards[0]!.id, nonShadowCards[1]!.id, nonShadowCards[2]!.id, nonShadowCards[3]!.id, null];
  let state = createInitialColiseumState(INITIAL_DECK, {
    deckSlots,
    mode: '1v1',
    unlimitedTurns: true,
  });

  // Strictly 4 cards total (3 hand + 1 flex reserve), zero phantom fills, zero Shadow cards
  assert.equal(state.playerHand.length, 3);
  assert.equal(state.playerReserve.length, 1);
  assert.equal([...state.playerHand, ...state.playerReserve].some((c) => c.rarity === 'SHADOW'), false);
  assert.equal([...state.playerHand, ...state.playerReserve].some((c) => c.id === shadowOwnedButUnequipped.id), false);

  // Advance to Turn 2 (Phase 2 Flex) -> still zero Shadow cards
  state = endPlanningPhase(state, { allowAutoFill: true });
  const clashed = resolveFormationClash(state);
  const turn2 = advanceAfterClash(clashed);
  assert.equal(turn2.phase, 'PLANNING');
  assert.equal(turn2.turn, 2);
  assert.equal([...turn2.playerHand, ...turn2.playerReserve].some((c) => c.rarity === 'SHADOW'), false);

  // Even when deckSlots is omitted in legacy fallback calls, RAW_FALLBACK_CARDS never injects any SHADOW card
  const fallbackState = createInitialColiseumState(nonShadowCards.slice(0, 2), { mode: '1v1' });
  assert.equal([...fallbackState.playerHand, ...fallbackState.playerReserve].some((c) => c.rarity === 'SHADOW'), false);
});

test('Expanded SkillTargetScope (WARRIOR_SENTINEL, ENEMY_ALL) & separated player_hp_heal / player_hp_damage / card_damage / atk_reduce', () => {
  const nowMs = 1_700_000_050_000;
  let duel = createInitialColiseumState(INITIAL_DECK.slice(0, 5), {
    playerRank: 'E',
    opponentName: 'Target Scope Dummy',
    mode: '1v1',
  });
  const pw = { ...duel.playerHand[0]!, id: 'pw-sc', role: 'WARRIOR' as const, atk: 5, def: 3, currentHp: 4, maxHp: 10 };
  const ps = { ...duel.playerHand[1]!, id: 'ps-sc', role: 'SENTINEL' as const, atk: 3, def: 5, currentHp: 6, maxHp: 10 };
  const pm = { ...duel.playerHand[2]!, id: 'pm-sc', role: 'MAGE' as const, atk: 4, def: 2, currentHp: 5, maxHp: 8 };
  const ew = { ...duel.opponentPool[0]!, id: 'ew-sc', role: 'WARRIOR' as const, atk: 7, def: 4, currentHp: 9, maxHp: 9 };
  const es = { ...duel.opponentPool[1]!, id: 'es-sc', role: 'SENTINEL' as const, atk: 3, def: 6, currentHp: 8, maxHp: 10 };

  duel = {
    ...duel,
    playerHp: 9,
    playerMaxHp: 12,
    opponentHp: 11,
    opponentMaxHp: 12,
    playerSlots: { WARRIOR: pw, SENTINEL: ps, MAGE: pm },
    playerHand: [pw, ps, pm],
    opponentSlots: { WARRIOR: ew, SENTINEL: es, MAGE: null },
  };

  // WARRIOR_SENTINEL scope targets only Warrior & Sentinel, leaves Mage untouched, and heals Player HP (Vessel) separately
  const wsSkill = {
    skill_id: 'ws-heal-test',
    name: 'Frontline Hymn',
    type: 'SPECIAL' as const,
    effect_type: 'HEALING' as const,
    category: 'oracle' as const,
    icon_key: 'heal-chalice' as const,
    rarity: 'RARE' as const,
    shortDesc: 'Heal frontline & Player HP',
    cooldown_seconds: 0,
    frequency: 'ONCE_PER_DUEL' as const,
    duration: 'PHASE' as const,
    trigger_phase: 'PHASE_1_AUTO_CLASH' as const,
    target_scope: 'WARRIOR_SENTINEL' as const,
    target_count: 3 as const,
    heal_per_card: 2,
    player_hp_heal: 3,
    unlock_source: { kind: 'RANK' as const, refId: 'E' },
    maxLevel: 1,
    baseCost: 10,
    active: true,
  };
  const wsRes = activateSkillInDuel(duel, {
    skill: wsSkill,
    friendlyCardIds: ['pw-sc', 'ps-sc', 'pm-sc'],
    nowMs,
  });
  assert.equal(wsRes.ok, true);
  assert.equal(wsRes.nextDuel.playerSlots.WARRIOR?.currentHp, 6);
  assert.equal(wsRes.nextDuel.playerSlots.SENTINEL?.currentHp, 8);
  assert.equal(wsRes.nextDuel.playerSlots.MAGE?.currentHp, 5);
  assert.equal(wsRes.nextDuel.playerHp, 12);

  // ENEMY_ALL damages both Player HP (Vessel) and Card HP & reduces enemy ATK
  const hexSkill = {
    skill_id: 'enemy-all-hex',
    name: 'Abyssal Pressure',
    type: 'SPECIAL' as const,
    effect_type: 'STANCE_NERF' as const,
    category: 'shadow' as const,
    icon_key: 'nerf-hex-eye' as const,
    rarity: 'LEGENDARY' as const,
    shortDesc: 'Damage enemy cards + vessel + reduce ATK',
    cooldown_seconds: 0,
    frequency: 'ONCE_PER_DUEL' as const,
    duration: 'PHASE' as const,
    trigger_phase: 'PHASE_1_AUTO_CLASH' as const,
    target_scope: 'ENEMY_ALL' as const,
    target_count: 3 as const,
    card_damage: 2,
    player_hp_damage: 2,
    atk_reduce: 3,
    unlock_source: { kind: 'ADMIN_GIFT' as const, refId: 'event' },
    maxLevel: 1,
    baseCost: 20,
    active: true,
  };
  const hexRes = activateSkillInDuel(wsRes.nextDuel, {
    skill: hexSkill,
    nowMs,
  });
  assert.equal(hexRes.ok, true);
  assert.equal(hexRes.nextDuel.opponentHp, 9);
  assert.equal(hexRes.nextDuel.opponentSlots.WARRIOR?.currentHp, 7);
  assert.equal(hexRes.nextDuel.opponentSlots.WARRIOR?.currentHp, 7);
  assert.equal(hexRes.nextDuel.opponentSlots.WARRIOR?.atk, 4);
  assert.equal(hexRes.nextDuel.opponentSlots.SENTINEL?.currentHp, 6);
});

test('Element Advantage-Only (+1 ATK) applies against advantaged element, never penalizes disadvantage, and respects elementsEnabled flag', () => {
  const baseOn = createInitialColiseumState(INITIAL_DECK, { mode: '1v1', elementsEnabled: true });
  const lockedOn = endPlanningPhase(baseOn, { allowAutoFill: true });
  const emberWarrior = {
    ...lockedOn.pendingPlayerFormation!.WARRIOR!,
    atk: 4,
    def: 2,
    special: 'Double Attack' as const,
    element: 'EMBER' as const,
    penaltyTag: undefined,
  };
  const frostSentinel = {
    ...lockedOn.pendingOpponentFormation!.SENTINEL!,
    atk: 1,
    def: 2,
    currentHp: 10,
    maxHp: 10,
    element: 'FROST' as const,
    penaltyTag: undefined,
  };
  const frostWarrior = {
    ...lockedOn.pendingOpponentFormation!.WARRIOR!,
    atk: 4,
    def: 2,
    special: 'Double Attack' as const,
    element: 'FROST' as const,
    penaltyTag: undefined,
  };
  const emberSentinel = {
    ...lockedOn.pendingPlayerFormation!.SENTINEL!,
    atk: 1,
    def: 2,
    currentHp: 10,
    maxHp: 10,
    element: 'EMBER' as const,
    penaltyTag: undefined,
  };

  const clashedOn = resolveFormationClash({
    ...lockedOn,
    pendingPlayerFormation: { WARRIOR: emberWarrior, SENTINEL: emberSentinel, MAGE: null },
    pendingOpponentFormation: { WARRIOR: frostWarrior, SENTINEL: frostSentinel, MAGE: null },
  });
  // EMBER > FROST grants +1 ATK edge to player Warrior (4 + 1 = 5), while FROST vs EMBER has ZERO penalty (stays 4)
  assert.equal(clashedOn.lastClash?.playerWarriorVsOppSentinel.elementAtkEdge, 1);
  assert.equal(clashedOn.lastClash?.oppWarriorVsPlayerSentinel.elementAtkEdge, 0);
  assert.ok(clashedOn.lastClash?.allBonusPlaques?.some((p) => p.code === 'ELEMENT_EDGE' && p.cappedDelta === 1));

  const clashedOff = resolveFormationClash({
    ...lockedOn,
    elementsEnabled: false,
    pendingPlayerFormation: { WARRIOR: emberWarrior, SENTINEL: emberSentinel, MAGE: null },
    pendingOpponentFormation: { WARRIOR: frostWarrior, SENTINEL: frostSentinel, MAGE: null },
  });
  assert.equal(clashedOff.lastClash?.playerWarriorVsOppSentinel.elementAtkEdge, 0);
});

test('Palace-Openings: swapBoardSlots, SINGLE_LEFT/SWAPPED pairings, 2v1 flank + bonus cap (+3), Mage buff persistence on Mage death, and cumulative DEF Decay breaking Guard Hold', () => {
  let state = createInitialColiseumState(INITIAL_DECK, { mode: '1v1', unlimitedTurns: true });
  const wCard = { ...state.playerHand[0]!, id: 'pal-w', special: 'Double Attack' as const, rarity: 'COMMON' as const, atk: 5, def: 1, currentHp: 8, maxHp: 8, element: 'EMBER' as const, penaltyTag: undefined, effectId: undefined, effectParams: undefined };
  const sCard = { ...state.playerHand[1]!, id: 'pal-s', special: 'Double Attack' as const, rarity: 'COMMON' as const, atk: 5, def: 1, currentHp: 8, maxHp: 8, element: 'EMBER' as const, penaltyTag: undefined, effectId: undefined, effectParams: undefined };
  const mCard = { ...state.playerHand[2]!, id: 'pal-m', special: 'Drain' as const, rarity: 'LEGENDARY' as const, atk: 2, def: 2, currentHp: 2, maxHp: 4, penaltyTag: undefined, effectId: undefined, effectParams: undefined };

  state = {
    ...state,
    playerHand: [wCard, sCard, mCard],
    playerSlots: { WARRIOR: wCard, SENTINEL: sCard, MAGE: mCard },
  };
  // swapBoardSlots between Front-Left & Front-Right works; Front -> MAGE blocked
  const swapped = swapBoardSlots(state, 'WARRIOR', 'SENTINEL');
  assert.equal(swapped.ok, true);
  assert.equal(swapped.state.playerSlots.WARRIOR?.id, 'pal-s');
  assert.equal(swapped.state.playerSlots.SENTINEL?.id, 'pal-w');
  const blockedMageSwap = swapBoardSlots(swapped.state, 'WARRIOR', 'MAGE');
  assert.equal(blockedMageSwap.ok, false);
  assert.equal(blockedMageSwap.error, 'Mage chamber: Support only');

  // Target Mage buff & Single Left pairing -> Both attack Opp Front-Left, triggering 2v1 FLANK + ELEMENT_EDGE + BREACH, capped at +3 total tactical bonus
  let primed = selectMageTargetSlot(swapped.state, 'FRONT_LEFT');
  primed = declarePlayerPairing(primed, 'SINGLE_LEFT');
  primed = endPlanningPhase(primed, { allowAutoFill: false });

  const oppLeft = { ...primed.opponentPool[0]!, id: 'opp-left', special: 'Double Attack' as const, rarity: 'COMMON' as const, atk: 7, def: 1, currentHp: 2, maxHp: 6, element: 'FROST' as const, penaltyTag: undefined, effectId: undefined, effectParams: undefined };
  const clashRes = resolveFormationClash({
    ...primed,
    pendingOpponentFormation: { WARRIOR: oppLeft, SENTINEL: null, MAGE: null },
  });

  // 2v1 right attacker triggers FLANK + BREACH + ELEMENT_EDGE -> uncapped > 3 clamped to capped 3
  const secondHit = clashRes.lastClash!.attacks!.find((a) => a.attackerSide === 'PLAYER' && a.attackerSlot === 'SENTINEL')!;
  assert.ok(secondHit.bonusPlaques.some((p) => p.code === 'FLANK'));
  assert.ok(secondHit.bonusPlaques.some((p) => p.code === 'BREACH'));
  assert.equal(secondHit.appliedBonusDamage, 3);

  // Even when Player Mage takes fatal overflow from oppLeft's attack, Player Mage's Drain (+1 ATK Left / +1 HP) persisted for the clash!
  const firstHit = clashRes.lastClash!.attacks!.find((a) => a.attackerSide === 'PLAYER' && a.attackerSlot === 'WARRIOR')!;
  assert.ok(firstHit.finalAtk >= 6); // 5 base + 1 Drain buff

  // Cumulative DEF Decay breaks Guard Hold turtles across rounds
  let stallState = createInitialColiseumState(INITIAL_DECK, { mode: '1v1', unlimitedTurns: true });
  const weakAtt = { ...wCard, id: 'att-chip', atk: 3, def: 1, currentHp: 10, maxHp: 10, special: 'Double Attack' as const, element: undefined };
  const turtle = { ...sCard, id: 'def-turtle', atk: 1, def: 4, currentHp: 10, maxHp: 10, special: 'Shield' as const, rarity: 'RARE' as const, element: undefined };
  stallState = {
    ...stallState,
    playerSlots: { WARRIOR: weakAtt, SENTINEL: null, MAGE: null },
    opponentSlots: { WARRIOR: turtle, SENTINEL: null, MAGE: null },
    playerSlotsLocked: { WARRIOR: true, SENTINEL: false, MAGE: false },
    opponentSlotsLocked: { WARRIOR: true, SENTINEL: false, MAGE: false },
  };
  let s = resolveFormationClash({
    ...stallState,
    phase: 'REVEAL',
    pendingPlayerFormation: stallState.playerSlots,
    pendingOpponentFormation: stallState.opponentSlots,
  });
  const round1Decay = s.opponentCarryOverMods?.defDecay.WARRIOR ?? 0;
  assert.equal(round1Decay, 1);
  // Round 2 on same locked turtle accumulates decay to 2 (breaking Guard Hold's +1 cap)
  s = resolveFormationClash({
    ...s,
    phase: 'REVEAL',
    playerSlotsLocked: { WARRIOR: true, SENTINEL: false, MAGE: false },
    opponentSlotsLocked: { WARRIOR: true, SENTINEL: false, MAGE: false },
    pendingPlayerFormation: s.playerSlots,
    pendingOpponentFormation: s.opponentSlots,
  });
  assert.equal(s.opponentCarryOverMods?.defDecay.WARRIOR, 2);
});

test('Fix 1-3, 7, 15, 16: CLASH_START_SNAPSHOT simultaneous attacks, P1-L->P1-R->P2-L->P2-R order, neutral elements, rawHp tiebreak, and destroyed[] metadata', () => {
  const base = createInitialColiseumState(INITIAL_DECK, { mode: '1v1', unlimitedTurns: true });
  const pLeft = { ...base.playerHand[0]!, id: 'f1-pl', name: 'P1 Left', atk: 6, def: 1, currentHp: 3, maxHp: 6, special: 'Double Attack' as const, rarity: 'COMMON' as const, element: undefined };
  const oLeft = { ...base.opponentPool[0]!, id: 'f1-ol', name: 'P2 Left', atk: 5, def: 1, currentHp: 3, maxHp: 6, special: 'Double Attack' as const, rarity: 'COMMON' as const, element: undefined };
  const pMage = { ...base.playerHand[1]!, id: 'f1-pm', name: 'P1 Mage', atk: 2, def: 2, currentHp: 2, maxHp: 4, special: 'Drain' as const, rarity: 'LEGENDARY' as const, element: undefined };

  // Fix 16: untagged cards stay neutral (undefined element -> 0 edge)
  assert.equal(getCardElement(pLeft), undefined);

  const clashed = resolveFormationClash({
    ...base,
    phase: 'REVEAL',
    playerHp: 2,
    playerRawHp: 2,
    opponentHp: 1,
    opponentRawHp: 1,
    playerPairing: 'ALIGNED',
    opponentPairing: 'ALIGNED',
    playerMageTarget: 'FRONT_LEFT',
    playerSlots: { WARRIOR: pLeft, SENTINEL: null, MAGE: pMage },
    opponentSlots: { WARRIOR: oLeft, SENTINEL: null, MAGE: null },
    pendingPlayerFormation: { WARRIOR: pLeft, SENTINEL: null, MAGE: pMage },
    pendingOpponentFormation: { WARRIOR: oLeft, SENTINEL: null, MAGE: null },
  });

  // Fix 1: P1 Left kills P2 Left (3 HP), YET P2 Left STILL executes its attack from CLASH_START_SNAPSHOT (killing P1 Left & overflowing!)
  assert.equal(clashed.lastClash?.snapshotUsed?.snapshotUsed, true);
  assert.equal(clashed.lastClash?.attacks?.length, 2);
  assert.equal(clashed.lastClash?.attacks?.[0]?.attackerSide, 'PLAYER');
  assert.equal(clashed.lastClash?.attacks?.[1]?.attackerSide, 'OPPONENT');
  assert.ok(clashed.lastClash!.attacks![1]!.totalAttackDamage >= 4);

  // Fix 7: destroyed[] records non-empty killedBy and cause
  assert.ok((clashed.lastClash?.destroyed?.length ?? 0) >= 2);
  for (const d of clashed.lastClash!.destroyed!) {
    assert.ok(d.killedBy.attackerCardId);
    assert.ok(['COMBAT', 'OVERFLOW_MAGE', 'OVERFLOW_PLAYER'].includes(d.cause));
  }

  // Fix 15: Mutual 0 displayHp compares rawHp (no negative display HP leaked)
  assert.ok(clashed.playerHp >= 0);
  assert.ok(clashed.opponentHp >= 0);
  const mutualWin = advanceAfterClash({
    ...clashed,
    phase: 'CLASH_RESOLVE',
    playerHp: 0,
    opponentHp: 0,
    playerRawHp: -1,
    opponentRawHp: -4,
  });
  assert.equal(mutualWin.matchEnd?.reason, 'HP_ZERO');
  assert.equal(mutualWin.matchEnd?.winnerId, 'PLAYER');
  assert.equal(mutualWin.matchEnd?.isDraw, false);
  assert.equal(mutualWin.matchEnd?.rawHpComparison?.decidedByRawHp, true);

  const mutualDraw = advanceAfterClash({
    ...clashed,
    phase: 'CLASH_RESOLVE',
    playerHp: 0,
    opponentHp: 0,
    playerRawHp: -3,
    opponentRawHp: -3,
  });
  assert.equal(mutualDraw.matchEnd?.reason, 'DRAW');
  assert.equal(mutualDraw.matchEnd?.winnerId, null);
  assert.equal(mutualDraw.matchEnd?.isDraw, true);
});

test('Fix 4, 5, 12, 17, 20, 24: deterministic zero-swap auto-assign, Stalemate 2-round guard, overdraw burn, pre-generated tears, and haptic gating', () => {
  // Fix 12: 4 static pre-generated tear strip frames per direction exist at module init
  assert.equal(STATIC_TEAR_VARIANTS['left-to-right'].length, 4);
  assert.equal(STATIC_TEAR_VARIANTS['right-to-left'].length, 4);

  // Fix 24: Haptics disabled automatically in Lite mode unless hapticsOnLite=true
  setHapticPolicy({ isLiteMode: true, hapticsEnabled: true, hapticsOnLite: false });
  assert.equal(getHapticPolicy().allowed, false);
  setHapticPolicy({ isLiteMode: true, hapticsEnabled: true, hapticsOnLite: true });
  assert.equal(getHapticPolicy().allowed, true);
  setHapticPolicy({ isLiteMode: false, hapticsEnabled: true, hapticsOnLite: false });

  // Fix 4 & Fix 17: 2 Supports + 1 Front -> auto-assign puts 1 Support in Mage, 1 Support stays in hand, 1 Front in WARRIOR (no swaps, determinism across runs)
  const base = createInitialColiseumState(INITIAL_DECK, { mode: '1v1', unlimitedTurns: true });
  const sup1 = { ...base.playerHand[0]!, id: 'aa-s1', atk: 1, def: 3, special: 'Heal' as const, currentHp: 8, maxHp: 8 };
  const sup2 = { ...base.playerHand[1]!, id: 'aa-s2', atk: 2, def: 2, special: 'Drain' as const, currentHp: 8, maxHp: 8 };
  const front1 = { ...base.playerHand[2]!, id: 'aa-f1', atk: 6, def: 2, special: 'Double Attack' as const, currentHp: 8, maxHp: 8 };
  const primedAuto = {
    ...base,
    playerHand: [sup1, sup2, front1],
    playerSlots: { WARRIOR: null, SENTINEL: null, MAGE: null },
  };
  const autoRun1 = autoAssignTimeoutFormation(primedAuto, 'seed-a', 'nonce-a');
  const autoRun2 = autoAssignTimeoutFormation(primedAuto, 'seed-b', 'nonce-b');
  assert.deepEqual(autoRun1.playerSlots, autoRun2.playerSlots);
  assert.equal(autoRun1.playerSlots.MAGE?.special === 'Heal' || autoRun1.playerSlots.MAGE?.special === 'Drain', true);
  assert.equal(autoRun1.playerSlots.WARRIOR?.id, 'aa-f1');
  assert.equal(autoRun1.playerSlots.SENTINEL, null);
  const unassignedHand = autoRun1.playerHand.filter(
    (c) =>
      c.id !== autoRun1.playerSlots.WARRIOR?.id &&
      c.id !== autoRun1.playerSlots.SENTINEL?.id &&
      c.id !== autoRun1.playerSlots.MAGE?.id,
  );
  assert.equal(unassignedHand.length, 1);
  assert.ok(unassignedHand[0]!.special === 'Heal' || unassignedHand[0]!.special === 'Drain');

  // Fix 5: Support-only board + no front-capable hand for 2 consecutive rounds triggers STALEMATE
  const stalematedBase = {
    ...base,
    phase: 'REVEAL' as const,
    consecutiveStalemateRounds: 1,
    playerHand: [sup2],
    playerReserve: [],
    opponentPool: [sup1],
    playerSlots: { WARRIOR: null, SENTINEL: null, MAGE: sup1 },
    opponentSlots: { WARRIOR: null, SENTINEL: null, MAGE: sup2 },
    pendingPlayerFormation: { WARRIOR: null, SENTINEL: null, MAGE: sup1 },
    pendingOpponentFormation: { WARRIOR: null, SENTINEL: null, MAGE: sup2 },
    playerHp: 11,
    playerRawHp: 11,
    opponentHp: 9,
    opponentRawHp: 9,
  };
  const sClashed = resolveFormationClash(stalematedBase);
  const sAdvanced = advanceAfterClash(sClashed);
  assert.equal(sAdvanced.phase, 'DUEL_END');
  assert.equal(sAdvanced.matchEndReason, 'STALEMATE');
  assert.equal(sAdvanced.winner, 'PLAYER');

  // Fix 20: Hand cap 5 + burnOnOverdraw records burned reserve card into overdrawnBurnedIds
  const fullHand = [1, 2, 3, 4, 5].map((n) => ({
    ...front1,
    id: `hand-${n}`,
  }));
  const overdrawExtra = { ...front1, id: 'reserve-burn-1' };
  const overdrawState = advanceAfterClash({
    ...base,
    phase: 'CLASH_RESOLVE',
    balanceConfigSnapshot: {
      ...DEFAULT_GAME_CONFIG,
      ...(base.balanceConfigSnapshot ?? {}),
      maxHandSize: 5,
      burnOnOverdraw: true,
      hardRoundCapEnabled: true,
      hardRoundCap: 25,
    },
    playerHand: fullHand,
    playerReserve: [overdrawExtra],
    playerSlots: { WARRIOR: null, SENTINEL: null, MAGE: sup1 },
    opponentSlots: { WARRIOR: null, SENTINEL: null, MAGE: sup2 },
  });
  assert.equal(overdrawState.playerHand.length, 5);
  assert.ok(overdrawState.overdrawnBurnedIds?.includes('reserve-burn-1'));
});


