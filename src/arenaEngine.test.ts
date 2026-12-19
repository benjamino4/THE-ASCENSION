import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACTIVE_HAND_LIMIT,
  MATCH_DECK_POOL_SIZE,
  acceptPartnerOffer,
  activateSkillInDuel,
  advanceAfterClash,
  assignCardToRole,
  buildPlayerArenaHand,
  calculateShadowExtractionChance,
  canEndPhase,
  clearTemporaryPhaseSkillModifiers,
  completeAriseExtraction,
  createInitialColiseumState,
  doesCardMatchRole,
  endPlanningPhase,
  getLeaderRoleBanner,
  offerPartnerCard,
  resolveClaimLeadershipClash,
  resolveFormationClash,
  resolvePreMatchCoinFlip,
  sendStrategyPing,
  swapLeaderAfterTurn2,
  triggerAriseShatter,
  unassignRoleSlot,
} from './arenaEngine';
import {
  DEFAULT_DYNAMIC_SKILLS,
  INITIAL_DECK,
  INITIAL_PLAYER_STATE,
  applyCardDamageAndDestruction,
  getCardCurrentHp,
  getCardMaxHp,
  getCardRepairCost,
  repairDeckCard,
} from './gameState';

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
  assert.equal(state.playerHp, 12);
  assert.equal(state.opponentHp, 12);
  assert.equal(state.maxTurns, 4);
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

test('1v1 clash math enforces Damage = max(0, ATK - DEF) and floor(ATK/2) breakthrough on Sentinel death', () => {
  let state = createInitialColiseumState(INITIAL_DECK, { mode: '1v1' });
  state = endPlanningPhase(state, { allowAutoFill: true });

  // Case A: Equal/lower ATK vs Sentinel DEF yields 0 Sentinel damage
  const blockedForm = {
    ...state.pendingPlayerFormation!,
    WARRIOR: { ...state.pendingPlayerFormation!.WARRIOR!, atk: 2, special: 'Double Attack' as const, penaltyTag: undefined },
    SENTINEL: { ...state.pendingPlayerFormation!.SENTINEL!, currentHp: 8, def: 4, penaltyTag: undefined },
  };
  const highDefOppForm = {
    ...state.pendingOpponentFormation!,
    SENTINEL: { ...state.pendingOpponentFormation!.SENTINEL!, currentHp: 9, def: 12, penaltyTag: undefined },
    WARRIOR: { ...state.pendingOpponentFormation!.WARRIOR!, atk: 2, special: 'Double Attack' as const, penaltyTag: undefined },
  };
  const zeroDmgClash = resolveFormationClash({
    ...state,
    pendingPlayerFormation: blockedForm,
    pendingOpponentFormation: highDefOppForm,
  });
  assert.equal(zeroDmgClash.lastClash?.playerWarriorVsOppSentinel.damageToSentinel, 0);

  // Case B: Fragile Sentinel shatters -> floor(ATK/2) breakthrough to exposed Mage & Core
  const pForm = {
    ...state.pendingPlayerFormation!,
    WARRIOR: { ...state.pendingPlayerFormation!.WARRIOR!, atk: 8, special: 'Pierce' as const, penaltyTag: undefined },
    SENTINEL: { ...state.pendingPlayerFormation!.SENTINEL!, currentHp: 2, def: 1 },
  };
  const oForm = {
    ...state.pendingOpponentFormation!,
    WARRIOR: { ...state.pendingOpponentFormation!.WARRIOR!, atk: 8, special: 'Pierce' as const, penaltyTag: undefined },
    SENTINEL: { ...state.pendingOpponentFormation!.SENTINEL!, currentHp: 2, def: 1 },
  };
  const clashed = resolveFormationClash({
    ...state,
    pendingPlayerFormation: pForm,
    pendingOpponentFormation: oForm,
  });
  const breakdown = clashed.lastClash!.playerWarriorVsOppSentinel;
  assert.equal(breakdown.sentinelShattered, true);
  assert.equal(breakdown.breakthroughToMage, Math.floor(breakdown.finalAtk / 2));
  assert.equal(breakdown.breakthroughToCore, Math.floor(breakdown.finalAtk / 2));
  assert.equal(clashed.playerSlots.SENTINEL, null);
  assert.equal(clashed.opponentSlots.SENTINEL, null);
  assert.ok(clashed.playerGraveyard.length >= 1);
  assert.ok(clashed.opponentGraveyard.length >= 1);
  assert.match(clashed.playerGraveyard[0]!.causeOfDeath, /Shattered by/);

  if (!clashed.lastClash?.playerFormation.MAGE?.defeated) {
    assert.ok(clashed.lastClash?.playerFormation.MAGE?.statusTags?.includes('EXPOSED'));
  }

  const next = advanceAfterClash(clashed);
  assert.equal(next.playerSlotsLocked.SENTINEL, false);
  assert.equal(next.playerSlots.SENTINEL, null);
});

test('2v2 Twin Vessel Command pre-match coin flip (HEADS/TAILS & Auto-Choose) assigns Leader/Partner with 3-hand + 3-reserve', () => {
  const initial2v2 = createInitialColiseumState(INITIAL_DECK, { mode: '2v2' });
  assert.equal(initial2v2.mode, '2v2');
  assert.equal(initial2v2.phase, 'PRE_MATCH');
  assert.equal(initial2v2.playerHp, 12);
  assert.equal(initial2v2.opponentHp, 12);
  assert.equal(initial2v2.playerHand.length, 3);
  assert.equal(initial2v2.playerReserve.length, 3);
  assert.equal(initial2v2.partnerHand.length, 3);
  assert.equal(initial2v2.partnerReserve.length, 3);

  // Calling HEADS & landing HEADS -> PLAYER leads
  const headsWin = resolvePreMatchCoinFlip(initial2v2, {
    call: 'HEADS',
    coinResult: 'HEADS',
  });
  assert.equal(headsWin.phase, 'PLANNING');
  assert.equal(headsWin.leaderSide, 'PLAYER');
  assert.equal(headsWin.leaderDecision?.coinCall, 'HEADS');
  assert.equal(headsWin.leaderDecision?.coinResult, 'HEADS');

  // Calling HEADS & landing TAILS -> PARTNER leads
  const afterFlip = resolvePreMatchCoinFlip(initial2v2, {
    call: 'HEADS',
    coinResult: 'TAILS',
  });
  assert.equal(afterFlip.phase, 'PLANNING');
  assert.equal(afterFlip.leaderSide, 'PARTNER');
  const bannerPartner = getLeaderRoleBanner(afterFlip);
  assert.equal(bannerPartner.leaderText, 'LEADER: @Kael — COMMANDER');
  assert.equal(bannerPartner.partnerText, 'PARTNER: @SungJin — TACTICIAN');

  // Auto-choose resolves cleanly to PLANNING
  const autoChosen = resolvePreMatchCoinFlip(initial2v2, { autoChoose: true });
  assert.equal(autoChosen.phase, 'PLANNING');
  assert.equal(autoChosen.leaderDecision?.method, 'AUTO_CHOOSE');

  // 1-Card Clash resolves cleanly
  const afterClaim = resolveClaimLeadershipClash(initial2v2, { bothClaim: true });
  assert.equal(afterClaim.phase, 'PLANNING');
  assert.equal(afterClaim.leaderDecision?.method, 'CLAIM_CLASH');
});

test('2v2 Partner Offer applies Tactician Resonance, allows Keep/Replace, Swap Leader after Turn 2, and calculates RP rewards', () => {
  let state = createInitialColiseumState(INITIAL_DECK, {
    mode: '2v2',
    playerRank: 'E',
    playerWinStreak: 0,
  });
  state = resolvePreMatchCoinFlip(state, { forceWinner: 'PLAYER' });

  state = sendStrategyPing(state, 'ALL_IN_WARRIOR');
  assert.ok(state.activePings.includes('ALL_IN_WARRIOR'));

  const partnerMage = state.partnerHand.find((c) => c.special === 'Heal') ?? state.partnerHand[0]!;
  state = offerPartnerCard(state, partnerMage.id, 'MAGE');
  assert.equal(state.partnerOffer?.card.id, partnerMage.id);

  state = acceptPartnerOffer(state);
  assert.equal(state.partnerOffer?.accepted, true);
  assert.equal(state.playerSlots.MAGE?.id, partnerMage.id);
  assert.equal(state.resonanceSlotsThisTurn.MAGE, true);

  state = endPlanningPhase(state, { allowAutoFill: true });
  assert.equal(state.phase, 'REVEAL');

  const clashed1 = resolveFormationClash(state);
  assert.equal(clashed1.lastClash?.resonanceTriggered, true);
  assert.ok(clashed1.lastClash?.triggeredEffects.some((e) => e.badge === 'RESONANCE +1'));

  const turn2 = advanceAfterClash(clashed1);
  assert.equal(turn2.turn, 2);
  assert.equal(turn2.canSwapLeader, false);
  const freshCard = turn2.playerHand[0]!;
  const replaced = assignCardToRole(turn2, freshCard.id, 'WARRIOR');
  assert.equal(replaced.playerSlots.WARRIOR?.id, freshCard.id);

  const clashed2 = resolveFormationClash(endPlanningPhase(replaced, { allowAutoFill: true }));
  const turn3 = advanceAfterClash(clashed2);
  assert.equal(turn3.turn, 3);
  assert.equal(turn3.canSwapLeader, true);

  const swapped = swapLeaderAfterTurn2(turn3);
  assert.equal(swapped.leaderSide, 'PARTNER');
  assert.equal(swapped.canSwapLeader, false);

  // Victory as E-Rank vs B-Rank in 2v2: +35 Upset + 10 2v2 bonus = +45 RP
  const ended = advanceAfterClash({
    ...clashed2,
    opponentHp: 0,
    playerHp: 8,
  });
  assert.equal(ended.phase, 'DUEL_END');
  assert.equal(ended.winner, 'PLAYER');
  assert.equal(ended.rpReward, 45);
  assert.equal(ended.mvpBonusCores, 10);

  // Loss vs higher-rank B-Rank duo deducts -10 RP
  const lost = advanceAfterClash({
    ...clashed2,
    playerHp: 0,
    opponentHp: 6,
  });
  assert.equal(lost.phase, 'DUEL_END');
  assert.equal(lost.winner, 'OPPONENT');
  assert.equal(lost.rpReward, -10);

  // Draw yields 0 RP
  const drawMatch = advanceAfterClash({
    ...clashed2,
    turn: 4,
    playerHp: 5,
    opponentHp: 5,
  });
  assert.equal(drawMatch.phase, 'DUEL_END');
  assert.equal(drawMatch.winner, 'DRAW');
  assert.equal(drawMatch.rpReward, 0);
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
  assert.equal(clashed.lastClash?.escalationActive, true);
  assert.equal(clashed.lastClash?.playerAwakened, true);
  assert.equal(clashed.lastClash?.opponentAwakened, true);
  assert.ok(clashed.lastClash?.prePlayerFormation.SENTINEL!.currentHp! > 0);
  assert.ok(['EMPOWER', 'SHIELD'].includes(clashed.lastClash!.playerMageBuff.buffKind));
  assert.match(clashed.lastClash!.playerMageBuff.plaqueText, /(EMPOWER \+\d+ ATK|SHIELD \+\d+ DEF)/);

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

test('Any card fills any slot, Perfect Fit grants +1 class bonus, Shadow Perfect Fit applies 1x per duel, empty slots skip cleanly, and unlimitedTurns runs past Turn 4', () => {
  let state = createInitialColiseumState(INITIAL_DECK, {
    mode: '1v1',
    unlimitedTurns: true,
  });

  const sentinelCard = state.playerHand.find((c) => c.special === 'Shield')!;
  const warriorCard = state.playerHand.find((c) => c.special === 'Double Attack' || c.special === 'Pierce')!;

  // Off-role placement allowed without blocking
  state = assignCardToRole(state, sentinelCard.id, 'WARRIOR');
  state = assignCardToRole(state, warriorCard.id, 'SENTINEL');
  assert.equal(state.playerSlots.WARRIOR?.id, sentinelCard.id);
  assert.equal(state.playerSlots.SENTINEL?.id, warriorCard.id);

  // Removing or replacing a slot works cleanly
  state = unassignRoleSlot(state, 'SENTINEL');
  assert.equal(state.playerSlots.SENTINEL, null);

  // End phase allowed even with only WARRIOR assigned (SENTINEL & MAGE empty)
  assert.equal(canEndPhase(state), true);
  const locked = endPlanningPhase(state);
  assert.equal(locked.phase, 'REVEAL');
  assert.equal(locked.pendingPlayerFormation?.SENTINEL, null);
  assert.equal(locked.pendingPlayerFormation?.MAGE, null);

  // Empty Sentinel slot skips cleanly in absorption chain and Core takes direct damage
  const basePlayerWar = { ...locked.pendingPlayerFormation!.WARRIOR!, atk: 4, special: 'Pierce' as const, penaltyTag: undefined };
  const oppWar = { ...locked.pendingOpponentFormation!.WARRIOR!, atk: 5, special: 'Double Attack' as const, penaltyTag: undefined };
  const emptySlotClash = resolveFormationClash({
    ...locked,
    pendingPlayerFormation: {
      WARRIOR: basePlayerWar,
      SENTINEL: null,
      MAGE: null,
    },
    pendingOpponentFormation: {
      WARRIOR: oppWar,
      SENTINEL: null,
      MAGE: null,
    },
  });
  // Warrior vs empty enemy Sentinel -> Sentinel slot skipped (nothing shattered) and Warrior ATK overflows directly to Core
  assert.equal(emptySlotClash.lastClash?.playerWarriorVsOppSentinel.sentinelShattered, false);
  assert.equal(emptySlotClash.lastClash?.playerWarriorVsOppSentinel.breakthroughToCore, 2);
  assert.ok((emptySlotClash.lastClash?.totalCoreDamageToOpponent ?? 0) >= 3);
  // Player Mage buffer skipped cleanly when Mage is null
  assert.equal(emptySlotClash.lastClash?.playerMageBuff.amount, 0);

  // Shadow Perfect Fit counts once per duel
  const shadowCard = {
    ...basePlayerWar,
    id: 'shadow-test-once',
    rarity: 'SHADOW' as const,
    atk: 4,
    def: 4,
    special: 'Shield' as const, // Native Sentinel placed in WARRIOR slot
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
  assert.ok(
    firstShadowClash.lastClash?.playerWarriorVsOppSentinel.atkModifiers.some(
      (m) => m.label === 'Perfect Fit' && m.delta === 1,
    ),
  );
  assert.equal(firstShadowClash.lastClash?.playerWarriorVsOppSentinel.finalAtk, 5); // 4 + 1 Perfect Fit

  const secondShadowClash = resolveFormationClash({
    ...firstShadowClash,
    phase: 'REVEAL',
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
  assert.equal(
    secondShadowClash.lastClash?.playerWarriorVsOppSentinel.atkModifiers.some(
      (m) => m.label === 'Perfect Fit',
    ),
    false,
  );
  assert.equal(secondShadowClash.lastClash?.playerWarriorVsOppSentinel.finalAtk, 4); // No second Shadow Perfect Fit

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
  const byId = (id: string) => DEFAULT_DYNAMIC_SKILLS.find((s) => s.skill_id === id)!;
  const nowMs = 1_700_000_000_000;

  let duel = createInitialColiseumState(INITIAL_DECK.slice(0, 5), {
    playerRank: 'E',
    opponentName: 'Skill Dummy',
    mode: '1v1',
  });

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
  const healSkill = byId('emerald-chalice');
  assert.ok(healSkill);
  const healRes = activateSkillInDuel(duel, {
    skill: { ...healSkill, frequency: 'ONCE_PER_DUEL', target_count: 2, heal_per_card: 3, core_heal: 2 },
    friendlyCardIds: ['pw-1', 'ps-1'],
    nowMs,
  });
  assert.equal(healRes.ok, true);
  assert.equal(healRes.nextDuel.playerSlots.WARRIOR?.currentHp, 7); // 4 + 3
  assert.equal(healRes.nextDuel.playerSlots.SENTINEL?.currentHp, 10); // capped at maxHp 10
  assert.equal(healRes.nextDuel.playerHp, 16); // 14 + 2 core heal

  const healRepeat = activateSkillInDuel(healRes.nextDuel, {
    skill: { ...healSkill, frequency: 'ONCE_PER_DUEL' },
    friendlyCardIds: ['pw-1'],
    nowMs,
  });
  assert.equal(healRepeat.ok, false);
  assert.match(healRepeat.error ?? '', /once per duel/i);

  // B. BOOSTER: temp ATK boost + reverts on clearTemporaryPhaseSkillModifiers + once-per-phase block
  const boostSkill = byId('iron-surge');
  assert.ok(boostSkill);
  const boostRes = activateSkillInDuel(healRes.nextDuel, {
    skill: { ...boostSkill, duration: 'PHASE', frequency: 'ONCE_PER_PHASE', stat_type: 'ATK', boost_amount: 2, target_count: 1 },
    friendlyCardIds: ['pw-1'],
    nowMs,
  });
  assert.equal(boostRes.ok, true);
  assert.equal(boostRes.nextDuel.playerSlots.WARRIOR?.atk, 7); // 5 + 2
  const boostRepeat = activateSkillInDuel(boostRes.nextDuel, {
    skill: { ...boostSkill, duration: 'PHASE', frequency: 'ONCE_PER_PHASE' },
    friendlyCardIds: ['pw-1'],
    nowMs,
  });
  assert.equal(boostRepeat.ok, false);
  assert.match(boostRepeat.error ?? '', /this phase/i);
  const afterPhaseClear = clearTemporaryPhaseSkillModifiers(boostRes.nextDuel);
  assert.equal(afterPhaseClear.playerSlots.WARRIOR?.atk, 5);
  assert.deepEqual(afterPhaseClear.usedSkillIdsPhase, []);

  // C1. STANCE_SWAP: swaps friendly slot card with opponent slot card + starts 2h (7200s) cooldown
  const swapSkill = byId('astral-swap');
  assert.ok(swapSkill);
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
  const nerfSkill = byId('shatter-curse');
  assert.ok(nerfSkill);
  const nerfRes = activateSkillInDuel(afterPhaseClear, {
    skill: { ...nerfSkill, stat_type: 'DEF', reduction_amount: 2, duration: 'PHASE' },
    enemyCardId: 'ew-1',
    nerfStat: 'DEF',
    nowMs,
  });
  assert.equal(nerfRes.ok, true);
  assert.equal(nerfRes.nextDuel.opponentSlots.WARRIOR?.def, 2); // 4 - 2
  const nerfCleared = clearTemporaryPhaseSkillModifiers(nerfRes.nextDuel);
  assert.equal(nerfCleared.opponentSlots.WARRIOR?.def, 4);
});


test('Passive Skill Effect engine: HEALING, BOOSTER, STANCE_SWAP, STANCE_NERF, cooldowns, frequency limits, and phase revert', () => {
  const byId = (id: string) => DEFAULT_DYNAMIC_SKILLS.find((s) => s.skill_id === id)!;
  const nowMs = 1_700_000_000_000;

  let duel = createInitialColiseumState(INITIAL_DECK.slice(0, 5), {
    playerRank: 'E',
    opponentName: 'Skill Dummy',
    mode: '1v1',
  });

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
  const healSkill = byId('emerald-chalice');
  assert.ok(healSkill);
  const healRes = activateSkillInDuel(duel, {
    skill: { ...healSkill, frequency: 'ONCE_PER_DUEL', target_count: 2, heal_per_card: 3, core_heal: 2 },
    friendlyCardIds: ['pw-1', 'ps-1'],
    nowMs,
  });
  assert.equal(healRes.ok, true);
  assert.equal(healRes.nextDuel.playerSlots.WARRIOR?.currentHp, 7); // 4 + 3
  assert.equal(healRes.nextDuel.playerSlots.SENTINEL?.currentHp, 10); // capped at maxHp 10
  assert.equal(healRes.nextDuel.playerHp, 16); // 14 + 2 core heal

  const healRepeat = activateSkillInDuel(healRes.nextDuel, {
    skill: { ...healSkill, frequency: 'ONCE_PER_DUEL' },
    friendlyCardIds: ['pw-1'],
    nowMs,
  });
  assert.equal(healRepeat.ok, false);
  assert.match(healRepeat.error ?? '', /once per duel/i);

  // B. BOOSTER: temp ATK boost + reverts on clearTemporaryPhaseSkillModifiers + once-per-phase block
  const boostSkill = byId('iron-surge');
  assert.ok(boostSkill);
  const boostRes = activateSkillInDuel(healRes.nextDuel, {
    skill: { ...boostSkill, duration: 'PHASE', frequency: 'ONCE_PER_PHASE', stat_type: 'ATK', boost_amount: 2, target_count: 1 },
    friendlyCardIds: ['pw-1'],
    nowMs,
  });
  assert.equal(boostRes.ok, true);
  assert.equal(boostRes.nextDuel.playerSlots.WARRIOR?.atk, 7); // 5 + 2
  const boostRepeat = activateSkillInDuel(boostRes.nextDuel, {
    skill: { ...boostSkill, duration: 'PHASE', frequency: 'ONCE_PER_PHASE' },
    friendlyCardIds: ['pw-1'],
    nowMs,
  });
  assert.equal(boostRepeat.ok, false);
  assert.match(boostRepeat.error ?? '', /this phase/i);
  const afterPhaseClear = clearTemporaryPhaseSkillModifiers(boostRes.nextDuel);
  assert.equal(afterPhaseClear.playerSlots.WARRIOR?.atk, 5);
  assert.deepEqual(afterPhaseClear.usedSkillIdsPhase, []);

  // C1. STANCE_SWAP: swaps friendly slot card with opponent slot card + starts 2h (7200s) cooldown
  const swapSkill = byId('astral-swap');
  assert.ok(swapSkill);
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
  const nerfSkill = byId('shatter-curse');
  assert.ok(nerfSkill);
  const nerfRes = activateSkillInDuel(afterPhaseClear, {
    skill: { ...nerfSkill, stat_type: 'DEF', reduction_amount: 2, duration: 'PHASE' },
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
  assert.equal(exhaustedPlayer.defeatReason, 'Vessel Exhausted — all cards destroyed');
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


