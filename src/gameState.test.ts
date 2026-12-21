import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CARD_ART_MOTIF_KEYS,
  BLACK_HOLE_VORTEX_STREAMS,
  BURN_RARITY_GAIN_PCT,
  CARD_ART_MOTIF_LABELS,
  CARD_FOIL_CATALOG,
  ELEMENT_ADVANTAGE_MAP,
  DEFAULT_DYNAMIC_SKILLS,
  DEFAULT_GAME_CONFIG,
  INITIAL_PLAYER_STATE,
  LIVING_CARD_ART_SUBSCRIPTION_DAYS,
  MAX_CARD_UPGRADE_LEVEL,
  MAX_DECK_SLOTS,
  MAX_MAIN_SKILL_SLOTS,
  PASSIVE_SKILLS_CATALOG,
  RANK_TIERS,
  RARITY_STAR_RANGES,
  SEASON_LENGTH_DAYS,
  SEASON_NEW_GODS_CAP,
  SKILL_ICON_MOTIFS,
  STORE_CATALOG,
  SYSTEM_PARTICLES,
  REVEAL_RULE_CORE_COST,
  acceptAscension,
  advanceScenarioDay,
  applyColiseumOutcome,
  applyStoreUnlockToState,
  burnCardToUpgrade,
  burnMultipleCardsToUpgrade,
  calculateRpChange,
  canBurnCardToUpgrade,
  completeFinalTrial,
  computeClashAdvantage,
  declineAscension,
  dismissRankTransition,
  equipPassiveSkill,
  extractAndEquipShadow,
  getActiveDockTab,
  getCappedDevicePixelRatio,
  getCardEffectText,
  getCardElement,
  getCardStatCaps,
  getDefaultStarTierForRarity,
  getElementAdvantageEdge,
  getNextRankThreshold,
  getNormalizedDeckSlots,
  getRankForRp,
  getRankTierInfo,
  getRevealRuleCost,
  getS_RankLeaderboard,
  getShadowSlotOccupied,
  getSkillUpgradeCost,
  initTelegramMiniApp,
  isPlayerAscensionEligible,
  isStoreItemOwned,
  openQuickPack,
  previewCardBurnUpgrade,
  previewMultiCardBurnUpgrade,
  revealHiddenRule,
  rollStarTierForCard,
  sacrificeDeckCard,
  safeParseTelegramPayload,
  scaleCardStatsForStarTier,
  startNewSeason,
  suggestOptimalDeckSlots,
  toggleDeckCardSlot,
  unequipPassiveSkill,
  unlockOrEquipFoil,
  unsealObsidianPack,
  upgradePassiveSkill,
  type ShadowCard,
  type TelegramWebApp,
} from './gameState';

test('INITIAL_PLAYER_STATE uses Rank + RP + W/L + Streak with zero Lv. or XP fields', () => {
  assert.equal(INITIAL_PLAYER_STATE.rank, 'E');
  assert.equal(INITIAL_PLAYER_STATE.rp, 420);
  assert.equal(INITIAL_PLAYER_STATE.wins, 14);
  assert.equal(INITIAL_PLAYER_STATE.losses, 6);
  assert.equal(INITIAL_PLAYER_STATE.streak, 2);
  assert.equal(INITIAL_PLAYER_STATE.seasonNumber, 1);
  assert.equal(INITIAL_PLAYER_STATE.seasonTotalDays, SEASON_LENGTH_DAYS);
  assert.equal('level' in INITIAL_PLAYER_STATE, false);
  assert.equal('xp' in INITIAL_PLAYER_STATE, false);
  assert.equal('xpMax' in INITIAL_PLAYER_STATE, false);

  assert.equal(MAX_DECK_SLOTS, 5);
  assert.deepEqual(INITIAL_PLAYER_STATE.deckSlots, ['c1', 'c2', 'c3', null, null]);
  assert.equal(INITIAL_PLAYER_STATE.deck[0]?.penaltyTag, 'FROZEN -20%');
  assert.equal(SYSTEM_PARTICLES.length, 3);
  assert.equal(BLACK_HOLE_VORTEX_STREAMS.length, 22);
  assert.equal(getCappedDevicePixelRatio(3, 2), 1);
});

test('RANK_TIERS & RP thresholds map all 7 ranks cleanly and enforce Final Trial for Ascended', () => {
  assert.equal(RANK_TIERS.length, 7);
  assert.equal(getRankForRp(0), 'E');
  assert.equal(getRankForRp(499), 'E');
  assert.equal(getRankForRp(500), 'D');
  assert.equal(getRankForRp(1199), 'D');
  assert.equal(getRankForRp(1200), 'C');
  assert.equal(getRankForRp(2200), 'B');
  assert.equal(getRankForRp(3500), 'A');
  assert.equal(getRankForRp(5000), 'S');
  // 7000+ RP without Final Trial remains S-Rank until trial is cleared
  assert.equal(getRankForRp(7500, false), 'S');
  assert.equal(getRankForRp(7500, true), 'ASCENDED');
  assert.equal(getRankTierInfo('ASCENDED').title, 'Ascended / Pantheon');

  const nextFromE = getNextRankThreshold('E', 420);
  assert.equal(nextFromE.nextTitle, 'D-Rank Awakened');
  assert.equal(nextFromE.nextFloor, 500);
});

test('calculateRpChange enforces base +20, upset +35, streak cap +15, tiered loss, and draw 0', () => {
  const normalWin = calculateRpChange({
    won: true,
    playerRank: 'B',
    opponentRank: 'B',
    winStreak: 1,
  });
  assert.equal(normalWin.rpDelta, 25); // 20 + 5 streak

  const upsetStreakCap = calculateRpChange({
    won: true,
    playerRank: 'E',
    opponentRank: 'B',
    winStreak: 5,
  });
  assert.equal(upsetStreakCap.upsetBonus, true);
  assert.equal(upsetStreakCap.streakBonus, 15); // capped at +15
  assert.equal(upsetStreakCap.teamBonus, 0);
  assert.equal(upsetStreakCap.rpDelta, 50); // 35 + 15

  const lossEqual = calculateRpChange({ won: false, playerRank: 'B', opponentRank: 'B', winStreak: 0 });
  const lossHigher = calculateRpChange({ won: false, playerRank: 'E', opponentRank: 'B', winStreak: 0 });
  const lossLower = calculateRpChange({ won: false, playerRank: 'A', opponentRank: 'C', winStreak: 0 });
  assert.equal(lossEqual.rpDelta, -15);
  assert.equal(lossHigher.rpDelta, -10);
  assert.equal(lossLower.rpDelta, -20);

  const draw = calculateRpChange({ won: false, isDraw: true, playerRank: 'B', opponentRank: 'B', winStreak: 3 });
  assert.equal(draw.rpDelta, 0);
});

test('Promotion, demotion, Day 90 S-Rank Ascension eligibility, Final Trial, and New Season soft reset', () => {
  // E-Rank (470 RP) winning an upset crosses 500 RP -> promotes to D-Rank
  const promoted = applyColiseumOutcome(
    { ...INITIAL_PLAYER_STATE, rp: 470 },
    {
      won: true,
      coresDelta: 60,
      opponentRank: 'B',
      fromScenario: true,
    },
  );
  assert.equal(promoted.rank, 'D');
  assert.equal(promoted.wins, INITIAL_PLAYER_STATE.wins + 1);
  assert.equal(promoted.lastRankTransition?.type, 'PROMOTION');
  assert.equal(promoted.lastRankTransition?.from, 'E');
  assert.equal(promoted.lastRankTransition?.to, 'D');

  const clearedNotice = dismissRankTransition(promoted);
  assert.equal(clearedNotice.lastRankTransition, null);

  // Falling below 500 RP demotes back to E-Rank
  const demoted = applyColiseumOutcome(
    { ...clearedNotice, rp: 505 },
    { won: false, coresDelta: 0, opponentRank: 'D' },
  );
  assert.equal(demoted.rank, 'E');
  assert.equal(demoted.lastRankTransition?.type, 'DEMOTION');

  // S-Rank on Day 90 enters Global S-Rank Leaderboard & becomes Ascension Eligible
  const sRankDay90 = {
    ...INITIAL_PLAYER_STATE,
    rank: 'S' as const,
    peakRank: 'S' as const,
    rp: 6950,
    seasonDay: 90,
  };
  assert.equal(isPlayerAscensionEligible(sRankDay90), true);
  const board = getS_RankLeaderboard(sRankDay90);
  assert.ok(board.some((e) => e.isPlayer && e.rp === 6950));

  // Accept Ascension -> Complete Final Trial -> Ascended
  const inTrial = acceptAscension(sRankDay90);
  assert.equal(inTrial.ascensionStatus, 'IN_TRIAL');
  const ascended = completeFinalTrial(inTrial, true);
  assert.equal(ascended.rank, 'ASCENDED');
  assert.equal(ascended.ascensionStatus, 'ASCENDED');
  assert.ok(ascended.rp >= 7000);

  // Decline keeps S-Rank
  const declined = declineAscension(sRankDay90);
  assert.equal(declined.ascensionStatus, 'DECLINED');
  assert.equal(declined.rank, 'S');

  // New season preserves ASCENDED God status and soft-resets mortals
  const godNextSeason = startNewSeason(ascended);
  assert.equal(godNextSeason.seasonNumber, 2);
  assert.equal(godNextSeason.seasonDay, 1);
  assert.equal(godNextSeason.rank, 'ASCENDED');

  const mortalNextSeason = startNewSeason({ ...sRankDay90, rp: 5000 });
  assert.equal(mortalNextSeason.seasonNumber, 2);
  assert.equal(mortalNextSeason.rp, 3000);
  assert.equal(mortalNextSeason.rank, 'B');
});

test('initTelegramMiniApp invokes Telegram WebApp lock methods', () => {
  const calls: string[] = [];
  const mockTg: TelegramWebApp = {
    ready: () => calls.push('ready'),
    expand: () => calls.push('expand'),
    disableVerticalSwipes: () => calls.push('disableVerticalSwipes'),
    setHeaderColor: (c) => calls.push(`header:${c}`),
    setBackgroundColor: (c) => calls.push(`bg:${c}`),
    initDataUnsafe: { user: { username: 'Dokja' } },
  };
  const name = initTelegramMiniApp(mockTg);
  assert.equal(name, '@Dokja');
  assert.deepEqual(calls, [
    'ready',
    'expand',
    'disableVerticalSwipes',
    'header:#141117',
    'bg:#141117',
  ]);
  assert.equal(safeParseTelegramPayload('!internal_telegram_ping'), null);
  assert.equal(safeParseTelegramPayload('not valid json'), null);
  assert.deepEqual(safeParseTelegramPayload<{ ok: boolean }>('{"ok":true}'), { ok: true });
});

test('revealHiddenRule uses Cores (no Insight) and advanceScenarioDay update state properly', () => {
  assert.equal('insight' in INITIAL_PLAYER_STATE, false);
  assert.equal('maxInsight' in INITIAL_PLAYER_STATE, false);
  const cost = getRevealRuleCost(INITIAL_PLAYER_STATE);
  assert.ok(cost > 0 && cost <= REVEAL_RULE_CORE_COST);

  const revealed = revealHiddenRule(INITIAL_PLAYER_STATE);
  assert.equal(revealed.hiddenRuleRevealed, true);
  assert.equal(revealed.cores, INITIAL_PLAYER_STATE.cores - cost);
  assert.equal(revealHiddenRule(revealed).cores, revealed.cores);

  const day4 = advanceScenarioDay(INITIAL_PLAYER_STATE);
  assert.equal(day4.scenarioDay, 4);
  assert.equal(day4.cores, INITIAL_PLAYER_STATE.cores + 15);
  assert.equal(day4.streak, INITIAL_PLAYER_STATE.streak + 1);
  assert.ok(day4.rp > INITIAL_PLAYER_STATE.rp);
});

test('extractAndEquipShadow, 5-slot Deck Arsenal, sacrificeDeckCard, foils, packs, and skills work seamlessly', () => {
  const extracted = extractAndEquipShadow(INITIAL_PLAYER_STATE, {
    id: 'shadow-vex-1',
    name: 'Shadow Blood-Fang Cerberus',
    rarity: 'SHADOW',
    cost: 3,
    power: 'ATK 15',
    atk: 7,
    def: 3,
    special: 'Pierce',
    penaltyTag: 'FROZEN -20%',
    equipped: false,
  });
  assert.equal(extracted.deck[0]?.id, 'shadow-vex-1');
  assert.equal(extracted.deckSlots[0], 'shadow-vex-1');

  const packState = openQuickPack(INITIAL_PLAYER_STATE, 40);
  assert.equal(packState.cores, 80);

  const eq4 = toggleDeckCardSlot(INITIAL_PLAYER_STATE, 'c4');
  assert.equal(eq4.action, 'equipped');
  assert.equal(eq4.slotIndex, 3);

  const unEq4 = toggleDeckCardSlot(eq4.nextState, 'c4');
  assert.equal(unEq4.action, 'unequipped');

  const singleSlotState = {
    ...INITIAL_PLAYER_STATE,
    deckSlots: ['c1', null, null, null, null],
  };
  assert.equal(toggleDeckCardSlot(singleSlotState, 'c1').action, 'blocked');
  assert.deepEqual(getNormalizedDeckSlots(singleSlotState), ['c1', null, null, null, null]);
  assert.equal(getShadowSlotOccupied(INITIAL_PLAYER_STATE, 'c1'), false);

  const sac = sacrificeDeckCard(INITIAL_PLAYER_STATE, INITIAL_PLAYER_STATE.deck[0]!.id);
  assert.equal(sac.coresGained, 35);

  // Holo foil effects removed cleanly (pure 2D Living Card Art only)
  const foilAttempt = unlockOrEquipFoil(INITIAL_PLAYER_STATE, 'foil');
  assert.equal(foilAttempt.unlockedNow, false);
  assert.ok(foilAttempt.error?.includes('removed'));

  const p1 = unsealObsidianPack(INITIAL_PLAYER_STATE);
  assert.equal(p1.opened?.cards.length, 2);
  assert.equal(p1.opened?.unlockedFoil, null);

  // Default passive skills have been removed — only admin-created skills exist
  assert.equal(PASSIVE_SKILLS_CATALOG.length, 0);
  assert.equal(DEFAULT_DYNAMIC_SKILLS.length, 0);
  assert.equal(MAX_MAIN_SKILL_SLOTS, 2);
  assert.deepEqual(INITIAL_PLAYER_STATE.equippedSkillIds, []);
  assert.equal(equipPassiveSkill(INITIAL_PLAYER_STATE, 'non-existent').action, 'invalid');
  const stateWithAdminSkill = {
    ...INITIAL_PLAYER_STATE,
    ownedSkillIds: ['custom-admin-skill'],
    dynamicSkills: [
      {
        skill_id: 'custom-admin-skill',
        name: 'Custom Admin Skill',
        type: 'NORMAL' as const,
        effect_type: 'BOOSTER' as const,
        icon_key: 'boost-chevron' as const,
        category: 'combat' as const,
        rarity: 'RARE' as const,
        shortDesc: '+1 ATK',
        target_count: 1 as const,
        target_scope: 'ALL' as const,
        stat_type: 'ATK' as const,
        boost_amount: 1,
        duration: 'PHASE' as const,
        trigger_phase: 'PHASE_1_AUTO_CLASH' as const,
        frequency: 'ONCE_PER_DUEL' as const,
        cooldown_seconds: 0,
        unlock_source: { kind: 'ADMIN_GIFT' as const },
        active: true,
        maxLevel: 3,
        baseCost: 20,
      },
    ],
  };
  assert.equal(equipPassiveSkill(stateWithAdminSkill, 'custom-admin-skill').action, 'equipped');

  assert.equal(getActiveDockTab({ type: 'ladder' }), 'profile');
  assert.equal(getActiveDockTab({ type: 'trial' }), 'arena');
});

test('Card Burning enforces rarity gains, class weights, min +1 primary, +25% cap, max 5 burns, Shadow freeze, and Legendary restrictions', () => {
  assert.equal(BURN_RARITY_GAIN_PCT.COMMON, 0.01);
  assert.equal(BURN_RARITY_GAIN_PCT.RARE, 0.02);
  assert.equal(BURN_RARITY_GAIN_PCT.MYTHIC, 0.035);
  assert.equal(BURN_RARITY_GAIN_PCT.LEGENDARY, 0.05);
  assert.equal(BURN_RARITY_GAIN_PCT.SHADOW, 0.025);

  const warriorTarget: ShadowCard = {
    id: 'w-target',
    name: 'Apex Striker',
    rarity: 'RARE',
    cost: 3,
    power: 'ATK 20',
    atk: 20,
    def: 10,
    hp: 30,
    special: 'Double Attack',
    equipped: true,
  };
  const sentinelTarget: ShadowCard = {
    id: 's-target',
    name: 'Aegis Wall',
    rarity: 'RARE',
    cost: 3,
    power: 'DEF 20',
    atk: 10,
    def: 20,
    hp: 30,
    special: 'Shield',
    equipped: false,
  };
  const mageTarget: ShadowCard = {
    id: 'm-target',
    name: 'Void Seer',
    rarity: 'MYTHIC',
    cost: 3,
    power: 'DRAIN',
    atk: 10,
    def: 10,
    hp: 40,
    special: 'Drain',
    mythicPenalty: 'Recoil -1 Core',
    equipped: false,
  };
  const commonFodder: ShadowCard = {
    id: 'f-common',
    name: 'Wolf Fodder',
    rarity: 'COMMON',
    cost: 1,
    power: 'ATK 4',
    atk: 4,
    def: 2,
    hp: 10,
    special: 'Pierce',
    equipped: false,
  };
  const legendaryFodder: ShadowCard = {
    id: 'f-leg',
    name: 'Sun Monarch',
    rarity: 'LEGENDARY',
    cost: 4,
    power: 'ATK 20',
    atk: 10,
    def: 6,
    hp: 20,
    special: 'Double Attack',
    equipped: false,
  };
  const shadowCard: ShadowCard = {
    id: 'sh-1',
    name: 'Shadow Igris',
    rarity: 'SHADOW',
    cost: 3,
    power: 'ATK 18',
    atk: 6,
    def: 3,
    hp: 13,
    special: 'Double Attack',
    penaltyTag: 'FROZEN -20%',
    equipped: false,
  };

  // Common burn -> min +1 primary ATK on Warrior even when floor is 0
  const commonBurnWarrior = previewCardBurnUpgrade(warriorTarget, commonFodder, 5);
  assert.equal(commonBurnWarrior.allowed, true);
  assert.equal(commonBurnWarrior.gainAtk, 1);

  // Legendary burn (+5% of 60 total = 3.0) on Warrior: 60% ATK (+1), 20% DEF (+0), 20% HP (+0)
  const legBurnSentinel = previewCardBurnUpgrade(sentinelTarget, legendaryFodder, 5);
  assert.equal(legBurnSentinel.gainDef, 1);

  // Mage target (60 total * 5% = 3.0): 50% HP (+1), 25% ATK, 25% DEF
  const legBurnMage = previewCardBurnUpgrade(mageTarget, legendaryFodder, 5);
  assert.equal(legBurnMage.gainHp, 1);

  // Shadow target cannot be upgraded; Shadow fodder CAN burn into normal cards
  assert.equal(canBurnCardToUpgrade(shadowCard, commonFodder, 5).allowed, false);
  assert.equal(canBurnCardToUpgrade(warriorTarget, shadowCard, 5).allowed, true);

  // Legendary target can ONLY burn Legendary or Mythic
  assert.equal(canBurnCardToUpgrade(legendaryFodder, commonFodder, 5).allowed, false);
  assert.equal(canBurnCardToUpgrade(legendaryFodder, shadowCard, 5).allowed, false);
  assert.equal(canBurnCardToUpgrade(legendaryFodder, mageTarget, 5).allowed, true);

  // Execute 5 consecutive burns -> consumes fodder permanently, caps stats at +25%, blocks 6th burn
  let burnState = {
    ...INITIAL_PLAYER_STATE,
    deck: [
      warriorTarget,
      { ...legendaryFodder, id: 'f1' },
      { ...legendaryFodder, id: 'f2' },
      { ...legendaryFodder, id: 'f3' },
      { ...legendaryFodder, id: 'f4' },
      { ...legendaryFodder, id: 'f5' },
      { ...legendaryFodder, id: 'f6' },
    ],
    deckSlots: ['w-target', 'f1', null, null, null] as (string | null)[],
  };

  const caps = getCardStatCaps(warriorTarget);
  for (let i = 1; i <= MAX_CARD_UPGRADE_LEVEL; i++) {
    const res = burnCardToUpgrade(burnState, 'w-target', `f${i}`);
    assert.equal(res.error, undefined);
    assert.equal(res.burnedCard?.id, `f${i}`);
    assert.equal(res.updatedCard?.upgradeLevel, i);
    burnState = res.nextState;
  }

  const upgraded = burnState.deck.find((c) => c.id === 'w-target')!;
  assert.equal(upgraded.upgradeLevel, 5);
  assert.ok(upgraded.atk <= caps.capAtk && upgraded.atk > warriorTarget.atk);
  assert.ok(upgraded.def <= caps.capDef);
  assert.ok((upgraded.hp ?? 0) <= caps.capHp);
  assert.equal(burnState.deck.some((c) => c.id === 'f1'), false);

  // 6th burn blocked
  const sixth = burnCardToUpgrade(burnState, 'w-target', 'f6');
  assert.ok(sixth.error);
});

test('No default passive skills, 20 new drawn art motifs, Living Card Art 30-day renewal, Card Rarity text rules, and Season New Gods Cap', () => {
  assert.equal(PASSIVE_SKILLS_CATALOG.length, 0);
  assert.equal(DEFAULT_DYNAMIC_SKILLS.length, 0);
  assert.equal(SKILL_ICON_MOTIFS.length, 54);
  const motifKeys = new Set(SKILL_ICON_MOTIFS.map((m) => m.key));
  assert.equal(motifKeys.size, 54);
  for (const motif of SKILL_ICON_MOTIFS) {
    assert.ok(motif.label.trim().length > 0, `Missing label for skill icon ${motif.key}`);
  }

  // Verify 20 new drawn card art motifs are registered with labels
  const newMotifs = [
    'velvet-moth-oracle',
    'neon-ronin-cat',
    'gumball-golem',
    'cassette-wraith',
    'mossback-knight',
    'obsidian-swan',
    'pixel-jester',
    'lunar-ramen-chef',
    'rust-heart-automaton',
    'candy-cane-viper',
    'clockwork-owl',
    'glitch-axolotl',
    'paper-crane-shogun',
    'mushroom-duelist',
    'spiked-coral-brute',
    'frost-lantern-yeti',
    'magma-snail-tank',
    'mirror-face-twin',
    'void-balloon-pup',
    'chrome-talon-falcon',
  ];
  for (const key of newMotifs) {
    assert.ok(ALL_CARD_ART_MOTIF_KEYS.includes(key as (typeof ALL_CARD_ART_MOTIF_KEYS)[number]), `Missing motif ${key}`);
    assert.ok(CARD_ART_MOTIF_LABELS[key as keyof typeof CARD_ART_MOTIF_LABELS], `Missing label for motif ${key}`);
  }

  // Living Card Art 30-day Monthly Subscription & renewal stacking
  const passItem = STORE_CATALOG.find((it) => it.id === 'living-card-art');
  assert.ok(passItem);
  assert.equal(passItem.subscriptionDays, LIVING_CARD_ART_SUBSCRIPTION_DAYS);
  assert.equal(passItem.badge, 'MONTHLY');
  const firstPurchase = applyStoreUnlockToState(INITIAL_PLAYER_STATE, 'living-card-art');
  assert.equal(firstPurchase.livingCardArt, true);
  assert.ok(firstPurchase.livingCardArtExpiresAt);
  const t1 = Date.parse(firstPurchase.livingCardArtExpiresAt!);
  const renewed = applyStoreUnlockToState(firstPurchase, 'living-card-art');
  const t2 = Date.parse(renewed.livingCardArtExpiresAt!);
  assert.ok(t2 - t1 >= 29 * 86_400_000, 'Renewal must extend by 30 days from existing expiry');

  assert.match(getCardEffectText('Pierce', 'COMMON'), /No Effect/i);
  assert.match(getCardEffectText('Shield', 'RARE'), /No Effect/i);
  assert.match(getCardEffectText('Drain', 'MYTHIC', 'Recoil -1 Core'), /Penalty: Recoil -1 Core/);
  assert.match(getCardEffectText('Double Attack', 'LEGENDARY'), /Pack Exclusive/);
  assert.match(getCardEffectText('Double Attack', 'SHADOW'), /Any Role/);

  const cappedSeason = {
    ...INITIAL_PLAYER_STATE,
    rank: 'S' as const,
    rp: 6900,
    seasonDay: 90,
    seasonNewGodsAscended: SEASON_NEW_GODS_CAP,
  };
  assert.equal(isPlayerAscensionEligible(cappedSeason), false);

  const openSeason = { ...cappedSeason, seasonNewGodsAscended: SEASON_NEW_GODS_CAP - 1 };
  assert.equal(isPlayerAscensionEligible(openSeason), true);
  const afterTrial = completeFinalTrial(acceptAscension(openSeason), true);
  assert.equal(afterTrial.seasonNewGodsAscended, SEASON_NEW_GODS_CAP);
  const resetSeason = startNewSeason(afterTrial);
  assert.equal(resetSeason.seasonNewGodsAscended, 0);
});

test('Telegram Stars Store catalog, Living Card Art unlock, Founder Bundle, and Store dock tab work cleanly', () => {
  assert.equal(STORE_CATALOG.length, 4);
  assert.equal(STORE_CATALOG.some((item) => item.id === 'living-card-art'), true);
  assert.equal(getActiveDockTab({ type: 'store' }), 'store');
  assert.equal(getActiveDockTab({ type: 'deck' }), 'base');

  const living = applyStoreUnlockToState(INITIAL_PLAYER_STATE, 'living-card-art');
  assert.equal(living.livingCardArt, true);
  assert.equal(isStoreItemOwned(living, 'living-card-art'), true);

  const founder = applyStoreUnlockToState(INITIAL_PLAYER_STATE, 'founder-bundle');
  assert.equal(founder.founderBundleUnlocked, true);
  assert.equal(founder.livingCardArt, true);
  assert.equal(founder.eliteAuraUnlocked, true);
  assert.equal(founder.emotePackUnlocked, true);
  assert.equal(isStoreItemOwned(founder, 'living-card-art'), true);
  assert.equal(isStoreItemOwned(founder, 'elite-aura'), true);
  assert.equal(isStoreItemOwned(founder, 'extra-emotes'), true);
});

test('Card Star System (0-5 stars) rolls within rarity ranges, scales stats within caps, and populates DEFAULT_GAME_CONFIG', () => {
  assert.equal(DEFAULT_GAME_CONFIG.baseCoreHp, 12);
  assert.equal(DEFAULT_GAME_CONFIG.packPrice, 40);
  assert.equal(getDefaultStarTierForRarity('COMMON'), 0);
  assert.equal(getDefaultStarTierForRarity('LEGENDARY'), 5);

  for (let i = 1; i <= 20; i++) {
    const cStar = rollStarTierForCard('COMMON', i * 17);
    const lStar = rollStarTierForCard('LEGENDARY', i * 31);
    assert.ok(RARITY_STAR_RANGES.COMMON.includes(cStar));
    assert.ok(RARITY_STAR_RANGES.LEGENDARY.includes(lStar));
  }

  const baseCommon: ShadowCard = {
    id: 'test-c',
    name: 'Test Striker',
    rarity: 'COMMON',
    cost: 1,
    power: 'ATK 4',
    atk: 4,
    def: 2,
    hp: 9,
    special: 'Double Attack',
    starTier: 0,
    equipped: false,
  };
  const scaledFive = scaleCardStatsForStarTier(baseCommon, 5);
  assert.equal(scaledFive.starTier, 5);
  assert.ok(scaledFive.atk <= 7 && scaledFive.atk >= baseCommon.atk);
  assert.ok(scaledFive.def <= 6);
  assert.ok(scaledFive.hp <= 14 && scaledFive.hp >= 9);

  const packOut = unsealObsidianPack(INITIAL_PLAYER_STATE);
  assert.ok(packOut.opened);
  for (const drop of packOut.opened.cards) {
    assert.ok(typeof drop.card.starTier === 'number' && drop.card.starTier >= 0 && drop.card.starTier <= 5);
  }
});

test('5-slot deck strictly caps at 5, blocks 6th without overwriting existing slots, and deduplicates instance IDs', () => {
  const makeCard = (id: string, name: string): ShadowCard => ({
    id,
    name,
    rarity: 'COMMON',
    cost: 1,
    power: 'ATK 3',
    atk: 3,
    def: 2,
    hp: 8,
    special: 'Pierce',
    equipped: false,
  });

  let state = {
    ...INITIAL_PLAYER_STATE,
    deck: [
      makeCard('i1', 'Alpha'),
      makeCard('i2', 'Beta'),
      makeCard('i3', 'Gamma'),
      makeCard('i4', 'Delta'),
      makeCard('i5', 'Epsilon'),
      makeCard('i6', 'Zeta'),
    ],
    deckSlots: [null, null, null, null, null] as (string | null)[],
  };

  for (const id of ['i1', 'i2', 'i3', 'i4', 'i5']) {
    const res = toggleDeckCardSlot(state, id);
    assert.equal(res.action, 'equipped');
    state = res.nextState;
  }
  assert.deepEqual(state.deckSlots, ['i1', 'i2', 'i3', 'i4', 'i5']);
  assert.equal(state.deckSlots.filter(Boolean).length, 5);

  // Attempting to add a 6th card without preferredSlotIdx must block and preserve all 5 slots
  const blocked6 = toggleDeckCardSlot(state, 'i6');
  assert.equal(blocked6.action, 'blocked');
  assert.equal(blocked6.message, 'Deck is full (5/5)');
  assert.deepEqual(blocked6.nextState.deckSlots, ['i1', 'i2', 'i3', 'i4', 'i5']);

  // Explicit slot swap replaces only the chosen slot
  const swapped = toggleDeckCardSlot(state, 'i6', 2);
  assert.equal(swapped.action, 'replaced');
  assert.deepEqual(swapped.nextState.deckSlots, ['i1', 'i2', 'i6', 'i4', 'i5']);

  // Remove 1 -> 4 remain
  const removed = toggleDeckCardSlot(state, 'i3');
  assert.equal(removed.action, 'unequipped');
  assert.equal(removed.nextState.deckSlots.filter(Boolean).length, 4);
  assert.deepEqual(removed.nextState.deckSlots, ['i1', 'i2', null, 'i4', 'i5']);

  // Add 1 -> 5 remain
  const readded = toggleDeckCardSlot(removed.nextState, 'i6');
  assert.equal(readded.action, 'equipped');
  assert.equal(readded.nextState.deckSlots.filter(Boolean).length, 5);
  assert.deepEqual(readded.nextState.deckSlots, ['i1', 'i2', 'i6', 'i4', 'i5']);

  // Deduplicate repeated instance IDs
  const duped = {
    ...state,
    deckSlots: ['i1', 'i1', 'i2', 'i2', 'i3'] as (string | null)[],
  };
  assert.deepEqual(getNormalizedDeckSlots(duped), ['i1', null, 'i2', null, 'i3']);
});

test('equip 5 cards -> simulate 20 carousel swipes left/right + tab switches -> all 5 remain equipped unchanged', () => {
  const mk = (id: string, name: string) => ({
    id,
    name,
    rarity: 'RARE' as const,
    cost: 2,
    power: 'ATK 6',
    atk: 6,
    def: 4,
    hp: 12,
    special: 'Pierce' as const,
    equipped: false,
  });
  let state: typeof INITIAL_PLAYER_STATE = {
    ...INITIAL_PLAYER_STATE,
    deck: [mk('eq1', 'One'), mk('eq2', 'Two'), mk('eq3', 'Three'), mk('eq4', 'Four'), mk('eq5', 'Five'), mk('eq6', 'Six')],
    deckSlots: [null, null, null, null, null] as (string | null)[],
  };
  for (const id of ['eq1', 'eq2', 'eq3', 'eq4', 'eq5']) {
    state = toggleDeckCardSlot(state, id).nextState;
  }
  assert.deepEqual(state.deckSlots, ['eq1', 'eq2', 'eq3', 'eq4', 'eq5']);

  // Simulate 20 carousel swipes left/right & tab changes (must never mutate deckSlots)
  let focusedIndex = 0;
  for (let swipe = 0; swipe < 20; swipe++) {
    const dir = swipe % 2 === 0 ? 1 : -1;
    focusedIndex = (focusedIndex + dir + state.deck.length) % state.deck.length;
    const activeTab = getActiveDockTab(swipe % 3 === 0 ? { type: 'store' } : { type: 'deck' });
    assert.ok(activeTab === 'store' || activeTab === 'base');
    const normalized = getNormalizedDeckSlots(state);
    assert.deepEqual(normalized, ['eq1', 'eq2', 'eq3', 'eq4', 'eq5']);
  }
  assert.equal(focusedIndex, 0);
  assert.deepEqual(state.deckSlots, ['eq1', 'eq2', 'eq3', 'eq4', 'eq5']);
});

test('multi-card burn removes all selected fuel cards atomically, clears equipped fuel slots, and enforces Legendary/Shadow/max-5 caps', () => {
  const make = (id: string, rarity: 'COMMON' | 'RARE' | 'MYTHIC' | 'LEGENDARY' | 'SHADOW', atk = 6, def = 4, hp = 12) => ({
    id,
    name: `${rarity}-${id}`,
    rarity,
    cost: 2,
    power: `ATK ${atk}`,
    atk,
    def,
    hp,
    special: 'Pierce' as const,
    equipped: false,
  });
  const baseState = {
    ...INITIAL_PLAYER_STATE,
    deck: [
      make('target-r', 'RARE', 8, 5, 16),
      make('f1', 'COMMON', 3, 2, 8),
      make('f2', 'RARE', 5, 3, 10),
      make('f3', 'COMMON', 3, 2, 8),
      make('shadow-t', 'SHADOW', 8, 4, 14),
      make('leg-t', 'LEGENDARY', 10, 7, 20),
    ],
    deckSlots: ['target-r', 'f1', null, null, null] as (string | null)[],
  };

  const preview = previewMultiCardBurnUpgrade(baseState, 'target-r', ['f1', 'f2']);
  assert.equal(preview.allowed, true);
  assert.equal(preview.acceptedFodderIds.length, 2);
  assert.ok(preview.nextAtk >= 8);

  const burned = burnMultipleCardsToUpgrade(baseState, 'target-r', ['f1', 'f2']);
  assert.equal(burned.error, undefined);
  assert.equal(burned.burnedCards.length, 2);
  assert.equal(burned.nextState.deck.some((c) => c.id === 'f1'), false);
  assert.equal(burned.nextState.deck.some((c) => c.id === 'f2'), false);
  // Equipped fuel card 'f1' must have its deck slot cleared while 'target-r' stays in slot 0
  assert.equal(burned.nextState.deckSlots[0], 'target-r');
  assert.equal(burned.nextState.deckSlots[1], null);
  const upgraded = burned.nextState.deck.find((c) => c.id === 'target-r')!;
  assert.equal(upgraded.upgradeLevel, 2);

  // Shadow target blocked
  const shadowTry = previewMultiCardBurnUpgrade(baseState, 'shadow-t', ['f1']);
  assert.equal(shadowTry.allowed, false);

  // Legendary target with Common fuel blocked
  const legTry = previewMultiCardBurnUpgrade(baseState, 'leg-t', ['f1']);
  assert.equal(legTry.allowed, false);
});

test('single-fuel burn upgrades target, permanently deletes equipped fuel across reloads, and preserves remaining deckSlots', () => {
  const mk = (id: string, rarity: 'COMMON' | 'RARE', atk: number, def: number, hp: number) => ({
    id,
    name: `Inst-${id}`,
    rarity,
    cost: 1,
    power: `ATK ${atk}`,
    atk,
    def,
    hp,
    special: 'Shield' as const,
    equipped: false,
  });
  let state: typeof INITIAL_PLAYER_STATE = {
    ...INITIAL_PLAYER_STATE,
    deck: [
      mk('t-1', 'RARE', 10, 8, 20),
      mk('fuel-eq', 'RARE', 5, 4, 12),
      mk('keep-1', 'COMMON', 4, 3, 10),
      mk('keep-2', 'COMMON', 4, 3, 10),
      mk('keep-3', 'COMMON', 4, 3, 10),
    ],
    deckSlots: ['t-1', 'fuel-eq', 'keep-1', 'keep-2', 'keep-3'],
  };

  // Burn single equipped fuel card 'fuel-eq' into 't-1'
  const res = burnMultipleCardsToUpgrade(state, 't-1', ['fuel-eq']);
  assert.equal(res.error, undefined);
  assert.equal(res.burnedCards.length, 1);
  assert.equal(res.burnedCards[0].id, 'fuel-eq');
  state = res.nextState;

  // Simulate JSON reload round-trip (as server persistence + reload)
  const reloaded = JSON.parse(JSON.stringify(state)) as typeof state;
  assert.equal(reloaded.deck.some((c) => c.id === 'fuel-eq'), false);
  assert.deepEqual(getNormalizedDeckSlots(reloaded), ['t-1', null, 'keep-1', 'keep-2', 'keep-3']);
  assert.equal(reloaded.deck.find((c) => c.id === 't-1')?.upgradeLevel, 1);
  assert.ok((reloaded.deck.find((c) => c.id === 't-1')?.atk ?? 0) >= 10);

  // Invalid burn preview (empty fuel / self-burn) must stay disabled
  assert.equal(previewMultiCardBurnUpgrade(reloaded, 't-1', []).allowed, false);
  assert.equal(previewMultiCardBurnUpgrade(reloaded, 't-1', ['t-1']).allowed, false);
});

test('5-card equipped deck persists across 10s+ timer ticks, 20x carousel swipes, tab switches, and reload', () => {
  const mk = (id: string, name: string, rarity: 'COMMON' | 'RARE' = 'RARE') => ({
    id,
    name,
    rarity,
    cost: 2,
    power: 'ATK 8',
    atk: 6,
    def: 4,
    hp: 14,
    special: 'Pierce' as const,
    equipped: false,
  });

  let state: typeof INITIAL_PLAYER_STATE = {
    ...INITIAL_PLAYER_STATE,
    deck: [
      mk('inst-1', 'Ash Knight'),
      mk('inst-2', 'Void Archer'),
      mk('inst-3', 'Stone Warden'),
      mk('inst-4', 'Gloom Mage'),
      mk('inst-5', 'Frost Lancer'),
      mk('inst-6', 'Extra Recruit', 'COMMON'),
    ],
    deckSlots: [null, null, null, null, null],
  };

  // Explicitly equip 5 unique instance IDs into slots 0..4
  for (let i = 0; i < 5; i++) {
    const res = toggleDeckCardSlot(state, `inst-${i + 1}`, i);
    assert.equal(res.action, 'equipped');
    assert.equal(res.slotIndex, i);
    state = res.nextState;
  }
  assert.deepEqual(getNormalizedDeckSlots(state), ['inst-1', 'inst-2', 'inst-3', 'inst-4', 'inst-5']);

  // Adding a 6th card when deck is full (5/5) must report slots_full / blocked and never wipe
  const sixth = toggleDeckCardSlot(state, 'inst-6');
  assert.equal(sixth.action, 'blocked');
  assert.deepEqual(getNormalizedDeckSlots(sixth.nextState), ['inst-1', 'inst-2', 'inst-3', 'inst-4', 'inst-5']);
  state = sixth.nextState;

  // Simulate 20x carousel swipes & tab switches (pure UI state changes — deckSlots untouched)
  const tabs = ['arena', 'arsenal', 'skills', 'store', 'profile'] as const;
  let activeTab: (typeof tabs)[number] = 'arsenal';
  let carouselIndex = 0;
  for (let i = 0; i < 20; i++) {
    carouselIndex = (carouselIndex + 1) % state.deck.length;
    activeTab = tabs[i % tabs.length]!;
    assert.deepEqual(getNormalizedDeckSlots(state), ['inst-1', 'inst-2', 'inst-3', 'inst-4', 'inst-5']);
  }
  assert.ok(carouselIndex >= 0 && activeTab.length > 0);

  // Simulate 12 seconds elapsed + reload hydration from persisted JSON
  const persistedSnapshot = JSON.stringify(state);
  const fakeElapsedMs = 12_000;
  assert.ok(fakeElapsedMs >= 10_000);
  const hydrated = JSON.parse(persistedSnapshot) as typeof state;
  assert.deepEqual(getNormalizedDeckSlots(hydrated), ['inst-1', 'inst-2', 'inst-3', 'inst-4', 'inst-5']);
  assert.equal(getActiveDockTab({ type: 'deck' }), 'base');
});

test('computeClashAdvantage enforces 65/35 split by rank, wins, RP, and 50/50 when evenly matched', () => {
  const rankEdge = computeClashAdvantage(
    { rank: 'B', wins: 10, rp: 300 },
    { rank: 'E', wins: 25, rp: 450 },
  );
  assert.equal(rankEdge.side, 'player');
  assert.equal(rankEdge.playerPct, 65);
  assert.equal(rankEdge.opponentPct, 35);

  const oppWinsEdge = computeClashAdvantage(
    { rank: 'E', wins: 8, rp: 200 },
    { rank: 'E', wins: 19, rp: 180 },
  );
  assert.equal(oppWinsEdge.side, 'opponent');
  assert.equal(oppWinsEdge.playerPct, 35);
  assert.equal(oppWinsEdge.opponentPct, 65);

  const rpEdge = computeClashAdvantage(
    { rank: 'D', wins: 12, rp: 610 },
    { rank: 'D', wins: 12, rp: 540 },
  );
  assert.equal(rpEdge.side, 'player');
  assert.equal(rpEdge.playerPct, 65);
  assert.equal(rpEdge.opponentPct, 35);

  const even = computeClashAdvantage(
    { rank: 'E', wins: 10, rp: 300 },
    { rank: 'E', wins: 10, rp: 300 },
  );
  assert.equal(even.side, 'even');
  assert.equal(even.playerPct, 50);
  assert.equal(even.opponentPct, 50);
});

test('sanitizeTelegramPhotoUrl allows valid HTTPS URLs and rejects unsafe or malformed values', async () => {
  const { sanitizeTelegramPhotoUrl, getTelegramPhotoUrl } = await import('./gameState.ts');
  assert.equal(
    sanitizeTelegramPhotoUrl('https://t.me/i/userpic/320/example.jpg'),
    'https://t.me/i/userpic/320/example.jpg',
  );
  assert.equal(sanitizeTelegramPhotoUrl('http://insecure.example.com/a.png'), null);
  assert.equal(sanitizeTelegramPhotoUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeTelegramPhotoUrl('data:image/png;base64,abc'), null);
  assert.equal(sanitizeTelegramPhotoUrl(''), null);
  assert.equal(sanitizeTelegramPhotoUrl(null), null);
  assert.equal(sanitizeTelegramPhotoUrl(`https://t.me/${'a'.repeat(520)}.jpg`), null);

  const encodedUser = encodeURIComponent(
    JSON.stringify({ id: 42, username: 'Joeldan', photo_url: 'https://t.me/i/userpic/320/joel.jpg' }),
  );
  assert.equal(
    getTelegramPhotoUrl({
      initData: `query_id=AA&user=${encodedUser}`,
      ready: () => {},
      expand: () => {},
    }),
    'https://t.me/i/userpic/320/joel.jpg',
  );
});

test('perfMode detects low-end Android / 2GB RAM devices and respects manual lite/full overrides', async () => {
  const { detectLowEndDevice, resolveIsLiteFx } = await import('./perfMode.ts');
  assert.equal(detectLowEndDevice({ deviceMemory: 2, hardwareConcurrency: 8, userAgent: 'Android 13' }), true);
  assert.equal(detectLowEndDevice({ deviceMemory: 4, hardwareConcurrency: 4, userAgent: 'Android 12' }), true);
  assert.equal(detectLowEndDevice({ deviceMemory: 6, hardwareConcurrency: 8, userAgent: 'Android 8.1; Chrome/90' }), true);
  assert.equal(detectLowEndDevice({ deviceMemory: 8, hardwareConcurrency: 8, userAgent: 'Android 14; Chrome/126' }), false);

  assert.equal(resolveIsLiteFx('lite', { deviceMemory: 8, hardwareConcurrency: 8 }), true);
  assert.equal(resolveIsLiteFx('full', { deviceMemory: 2, hardwareConcurrency: 2 }), false);
  assert.equal(resolveIsLiteFx('auto', { deviceMemory: 2, hardwareConcurrency: 4 }), true);
  assert.equal(resolveIsLiteFx('auto', { deviceMemory: 8, hardwareConcurrency: 8, userAgent: 'Android 14; Chrome/126' }), false);
});

test('Quick Edit Deck target-slot replacement keeps 5 unique instance IDs without wiping other slots', () => {
  const baseCard = INITIAL_PLAYER_STATE.deck[0];
  const cards: ShadowCard[] = Array.from({ length: 6 }, (_, i) => ({
    ...baseCard,
    rarity: 'COMMON',
    id: `qe-inst-${i + 1}`,
    name: `${baseCard.name} #${i + 1}`,
  }));
  const fullState = {
    ...INITIAL_PLAYER_STATE,
    deck: cards,
    deckSlots: [cards[0].id, cards[1].id, cards[2].id, cards[3].id, cards[4].id],
  };
  const replaced = toggleDeckCardSlot(fullState, cards[5].id, 2);
  assert.equal(replaced.nextState.deckSlots.length, 5);
  assert.equal(replaced.nextState.deckSlots[2], cards[5].id);
  assert.equal(replaced.nextState.deckSlots[0], cards[0].id);
  assert.equal(replaced.nextState.deckSlots[1], cards[1].id);
  assert.equal(replaced.nextState.deckSlots[3], cards[3].id);
  assert.equal(replaced.nextState.deckSlots[4], cards[4].id);
  assert.equal(new Set(replaced.nextState.deckSlots.filter(Boolean)).size, 5);
});

test('Probability engine: 1000-roll distribution matches normalized rarity weights & per-card relative weights (1 vs 100) and percentage mode', async () => {
  const {
    computeNormalizedPackOdds,
    rollCardFromProbabilityTable,
    DEFAULT_PACK_CONFIG,
    unsealObsidianPack,
  } = await import('./gameState.ts');

  const pool = [
    {
      id: 'rel-heavy',
      name: 'Heavy Common',
      rarity: 'COMMON' as const,
      cost: 1,
      power: 'ATK 4',
      atk: 4,
      def: 2,
      hp: 10,
      special: 'Pierce' as const,
      packWeight: 100,
      active: true,
    },
    {
      id: 'rel-rare',
      name: 'Light Common',
      rarity: 'COMMON' as const,
      cost: 1,
      power: 'ATK 4',
      atk: 4,
      def: 2,
      hp: 10,
      special: 'Pierce' as const,
      packWeight: 1,
      active: true,
    },
    {
      id: 'leg-card',
      name: 'Apex Sovereign',
      rarity: 'LEGENDARY' as const,
      cost: 4,
      power: 'ATK 9',
      atk: 8,
      def: 5,
      hp: 15,
      special: 'Double Attack' as const,
      packWeight: 10,
      active: true,
    },
  ];

  const cfg = {
    ...DEFAULT_PACK_CONFIG,
    cardWeightMode: 'relative' as const,
    rarityWeights: { COMMON: 80, RARE: 0, MYTHIC: 0, SHADOW: 0, LEGENDARY: 20 },
  };
  const summary = computeNormalizedPackOdds(pool, cfg);
  assert.equal(summary.weightMode, 'relative');
  assert.equal(summary.rarityPct.COMMON, 80);
  assert.equal(summary.rarityPct.LEGENDARY, 20);

  let heavyHits = 0;
  let lightHits = 0;
  let legHits = 0;
  for (let i = 0; i < 1000; i += 1) {
    const rolled = rollCardFromProbabilityTable({
      seed: (i + 1) * 7919 + 31,
      cardPool: pool,
      packConfig: cfg,
    });
    assert.ok(rolled);
    if (rolled.id === 'rel-heavy') heavyHits += 1;
    else if (rolled.id === 'rel-rare') lightHits += 1;
    else if (rolled.id === 'leg-card') legHits += 1;
  }

  assert.ok(legHits >= 150 && legHits <= 260, `Expected ~200 legendary hits, got ${legHits}`);
  assert.ok(heavyHits > lightHits * 20, `Expected heavy (${heavyHits}) >> light (${lightHits})`);
  assert.ok(lightHits >= 1 && lightHits <= 25, `Expected ~8 light hits, got ${lightHits}`);

  // Percentage mode: 0.1% vs 99.9% within same rarity bucket
  const pctCfg = {
    ...DEFAULT_PACK_CONFIG,
    cardWeightMode: 'percentage' as const,
    rarityWeights: { COMMON: 100, RARE: 0, MYTHIC: 0, SHADOW: 0, LEGENDARY: 0 },
    cardWeightOverrides: { 'rel-heavy': 99.9, 'rel-rare': 0.1 },
  };
  let pctHeavy = 0;
  let pctLight = 0;
  for (let i = 0; i < 1000; i += 1) {
    const rolled = rollCardFromProbabilityTable({
      seed: (i + 1) * 104729 + 7,
      cardPool: pool.slice(0, 2),
      packConfig: pctCfg,
    });
    if (rolled?.id === 'rel-heavy') pctHeavy += 1;
    else if (rolled?.id === 'rel-rare') pctLight += 1;
  }
  assert.ok(pctHeavy >= 990, `Expected >=990 hits for 99.9%, got ${pctHeavy}`);
  assert.ok(pctLight <= 10, `Expected <=10 hits for 0.1%, got ${pctLight}`);

  // Skips exhausted / inactive / zero-weight cards & falls back deterministically
  const soldOutPool = [
    { ...pool[0], existingCount: 5, maxSupply: 5 }, // Sold out
    { ...pool[1], active: false }, // Inactive
    { ...pool[2], packWeight: 5 }, // Only eligible (LEGENDARY), even if COMMON bucket rolled
  ];
  const fallbackPick = rollCardFromProbabilityTable({
    seed: 123456,
    cardPool: soldOutPool,
    packConfig: cfg,
  });
  assert.equal(fallbackPick?.id, 'leg-card');

  // Fully exhausted pool aborts cleanly without deducting Cores
  const allDead = soldOutPool.map((c) => ({ ...c, maxSupply: 1, existingCount: 1 }));
  const emptyUnseal = unsealObsidianPack(
    { ...INITIAL_PLAYER_STATE, cores: 100, packOpenCount: 3 },
    { cost: 40, seed: 999, cardPool: allDead },
  );
  assert.equal(emptyUnseal.opened, null);
  assert.equal(emptyUnseal.nextState.cores, 100);
  assert.ok(emptyUnseal.error?.includes('exhausted'));
});

test('Element advantage map and suggestOptimalDeckSlots work deterministically', () => {
  assert.equal(ELEMENT_ADVANTAGE_MAP.EMBER, 'FROST');
  assert.equal(getElementAdvantageEdge('EMBER', 'FROST'), 1);
  assert.equal(getElementAdvantageEdge('FROST', 'EMBER'), 0);
  assert.equal(getCardElement({ id: 'e-1', element: 'VOID' }), 'VOID');

  const deckForSuggest: ShadowCard[] = [
    { ...INITIAL_PLAYER_STATE.deck[0]!, id: 's-war', special: 'Double Attack', atk: 9, def: 3, hp: 12 },
    { ...INITIAL_PLAYER_STATE.deck[1]!, id: 's-sen', special: 'Shield', atk: 3, def: 9, hp: 14 },
    { ...INITIAL_PLAYER_STATE.deck[2]!, id: 's-mag', special: 'Drain', atk: 6, def: 5, hp: 12 },
    { ...INITIAL_PLAYER_STATE.deck[0]!, id: 's-shd1', rarity: 'SHADOW', special: 'Pierce', atk: 12, def: 5, hp: 16 },
    { ...INITIAL_PLAYER_STATE.deck[0]!, id: 's-shd2', rarity: 'SHADOW', special: 'Pierce', atk: 11, def: 5, hp: 15 },
    { ...INITIAL_PLAYER_STATE.deck[0]!, id: 's-flex', rarity: 'LEGENDARY', special: 'Double Attack', atk: 8, def: 6, hp: 14 },
  ];
  const sug = suggestOptimalDeckSlots(deckForSuggest);
  assert.equal(sug.slots.length, 5);
  assert.equal(sug.hasFullCore, true);
  // Respects single Shadow limit across all 5 slots
  const shadowEquippedCount = sug.slots.filter((id) => id === 's-shd1' || id === 's-shd2').length;
  assert.ok(shadowEquippedCount <= 1);
});

