// Auto-generated ESM bundle from src/*.ts + server/*.ts via scripts/build-lambdas.mjs

// src/gameState.ts
var MAX_DECK_SLOTS = 5;
var CARD_FOIL_CATALOG = [
  { id: "none", label: "Standard Glare", cost: 0, premium: false },
  { id: "foil", label: "Prism Foil", cost: 60, premium: true },
  { id: "etched", label: "Etched Crystal", cost: 90, premium: true },
  { id: "galaxy", label: "Galaxy Holo", cost: 120, premium: true },
  { id: "oil-slick", label: "Oil-Slick Foil", cost: 150, premium: true }
];
var RANK_TIERS = [
  {
    rank: "E",
    title: "E-Rank Mortal",
    shortLabel: "E-RANK",
    minRp: 0,
    maxRp: 499,
    unlockPerk: "1 Main Skill Slot \xB7 Astral Coliseum Access"
  },
  {
    rank: "D",
    title: "D-Rank Awakened",
    shortLabel: "D-RANK",
    minRp: 500,
    maxRp: 1199,
    unlockPerk: "2 Main Skill Slots & Shadow Domain Unlocked"
  },
  {
    rank: "C",
    title: "C-Rank Vanguard",
    shortLabel: "C-RANK",
    minRp: 1200,
    maxRp: 2199,
    unlockPerk: "Vanguard Deck Perk (+15 Core Bonus)"
  },
  {
    rank: "B",
    title: "B-Rank Elite",
    shortLabel: "B-RANK",
    minRp: 2200,
    maxRp: 3499,
    unlockPerk: "Monarch's Aura Skill Slot & Elite Arena"
  },
  {
    rank: "A",
    title: "A-Rank Sovereign",
    shortLabel: "A-RANK",
    minRp: 3500,
    maxRp: 4999,
    unlockPerk: "Sovereign Foil & Shadow Reservoir"
  },
  {
    rank: "S",
    title: "S-Rank Monarch",
    shortLabel: "S-RANK",
    minRp: 5e3,
    maxRp: 6999,
    unlockPerk: "Global S-Rank Ladder & Season Ascension Gate"
  },
  {
    rank: "ASCENDED",
    title: "Ascended / Pantheon",
    shortLabel: "PANTHEON",
    minRp: 7e3,
    maxRp: null,
    requiresTrial: true,
    unlockPerk: "Eternal Pantheon Seat & Cosmic Monarch Crown"
  }
];
var PANTHEON_DIVINE_RANKS = [
  "The Absolute",
  "Sovereigns",
  "Grand Watchers",
  "High Lords",
  "Patrons",
  "Watchers",
  "Dormant"
];
var SEASON_LENGTH_DAYS = 90;
var SEASON_NEW_GODS_CAP = 12;
var GLOBAL_S_RANK_LADDER = [
  { username: "@Ashborn", rank: "S", rp: 7180, wins: 194, losses: 38, streak: 9 },
  { username: "@Antares", rank: "S", rp: 6840, wins: 178, losses: 44, streak: 6 },
  { username: "@Bellion", rank: "S", rp: 6410, wins: 162, losses: 49, streak: 4 },
  { username: "@ThomasAndre", rank: "S", rp: 5980, wins: 149, losses: 53, streak: 3 },
  { username: "@LiuZhigang", rank: "S", rp: 5640, wins: 138, losses: 57, streak: 5 },
  { username: "@ChaHaeIn", rank: "S", rp: 5320, wins: 129, losses: 48, streak: 4 },
  { username: "@GoGunhee", rank: "S", rp: 5090, wins: 118, losses: 51, streak: 2 }
];
var DEFAULT_GAME_CONFIG = {
  baseCoreHp: 12,
  packPrice: 40,
  perfectFitWarriorAtk: 1,
  perfectFitSentinelDef: 1,
  perfectFitMageSpecial: 1,
  liquidHpScale: 1,
  seasonTotalDays: SEASON_LENGTH_DAYS
};
var ALL_CARD_ART_MOTIF_KEYS = [
  "sprinkles-donut-monk",
  "rubber-duck-reaper",
  "pocket-cactus-cowboy",
  "sock-puppet-sorcerer",
  "bubble-tea-cyclops",
  "paperclip-crab",
  "vending-machine-mimic",
  "toilet-paper-mummy",
  "traffic-cone-knight",
  "alarm-clock-demon",
  "brick-back-yama",
  "fang-wolf-tie",
  "tin-can-ronin",
  "grinning-ember-imp",
  "blindfolded-axe-cat",
  "fridge-box-paladin",
  "sleepy-chain-turtle",
  "bubble-helm-diver",
  "goldfish-tank-guard",
  "two-headed-door-golem",
  "hoodie-void-kid",
  "mask-selling-owl",
  "screaming-teapot-wizard",
  "three-eyed-jelly",
  "static-tv-ghost",
  "no-color-dog",
  "paper-bag-phantom",
  "inverted-cat",
  "spiral-eye-mask",
  "cracked-statue"
];
var STORE_CATALOG = [
  {
    id: "living-card-art",
    title: "Living Card Art Pack",
    subtitle: "Animates card eyes, expressions, orbs & shadow smoke.",
    badge: "PREMIUM",
    category: "ART",
    defaultStars: 150,
    cosmeticOnly: true
  },
  {
    id: "holo-foil-bundle",
    title: "Holo Foil Collection",
    subtitle: "Unlocks Prism, Etched, Galaxy & Oil-Slick card foils.",
    badge: "COSMETIC",
    category: "FOILS",
    defaultStars: 120,
    cosmeticOnly: true
  },
  {
    id: "elite-aura",
    title: "Elite Rank Aura",
    subtitle: "Forges an animated crest aura ring around your Rank Shield.",
    badge: "AURA",
    category: "AURA",
    defaultStars: 90,
    cosmeticOnly: true
  },
  {
    id: "extra-emotes",
    title: "Extra Emote Pack",
    subtitle: "Unlocks extra tactical Arena pings & expression seals.",
    badge: "ARENA",
    category: "EMOTES",
    defaultStars: 50,
    cosmeticOnly: true
  },
  {
    id: "founder-bundle",
    title: "Season Pass \xB7 Founder Bundle",
    subtitle: "Living Card Art + Holo Foils + Elite Aura + Founder Seal.",
    badge: "BUNDLE",
    category: "BUNDLE",
    defaultStars: 240,
    cosmeticOnly: true
  }
];
function getDefaultStarTierForRarity(rarity) {
  switch (rarity) {
    case "COMMON":
      return 0;
    case "RARE":
      return 1;
    case "MYTHIC":
    case "EPIC":
      return 3;
    case "SHADOW":
      return 4;
    case "LEGENDARY":
      return 5;
  }
}
var RARITY_STAR_RANGES = {
  COMMON: [0, 1, 2],
  RARE: [0, 1, 2, 3],
  MYTHIC: [2, 3, 4],
  EPIC: [2, 3, 4],
  SHADOW: [3, 4, 5],
  LEGENDARY: [3, 4, 5]
};
function rollStarTierForCard(rarity, seed, baseTier) {
  const allowed = RARITY_STAR_RANGES[rarity] ?? [0, 1, 2];
  const roll = seededUnit(seed);
  const picked = allowed[Math.min(allowed.length - 1, Math.floor(roll * allowed.length))];
  if (typeof baseTier === "number" && roll > 0.72) {
    return baseTier;
  }
  return picked;
}
function scaleCardStatsForStarTier(card, targetStarTier) {
  const baseline = card.starTier ?? getDefaultStarTierForRarity(card.rarity);
  const delta = targetStarTier - baseline;
  const baseHp = getCardDisplayHp(card);
  const role = getCardRole(card.special);
  const maxStatByRarity = {
    COMMON: { atk: 7, def: 6, hp: 14 },
    RARE: { atk: 7, def: 7, hp: 15 },
    MYTHIC: { atk: 8, def: 7, hp: 17 },
    EPIC: { atk: 8, def: 7, hp: 17 },
    SHADOW: { atk: 9, def: 8, hp: 18 },
    LEGENDARY: { atk: 10, def: 8, hp: 18 }
  };
  const cap = maxStatByRarity[card.rarity];
  let nextAtk = card.atk;
  let nextDef = card.def;
  let nextHp = baseHp;
  if (delta !== 0) {
    const atkShift = role === "STRIKE" ? delta : Math.trunc(delta / 2);
    const defShift = role === "GUARD" ? delta : Math.trunc(delta / 2);
    const hpShift = delta;
    nextAtk = Math.max(1, Math.min(cap.atk, card.atk + atkShift));
    nextDef = Math.max(1, Math.min(cap.def, card.def + defShift));
    nextHp = Math.max(7, Math.min(cap.hp, baseHp + hpShift));
  }
  return {
    ...card,
    atk: nextAtk,
    def: nextDef,
    hp: nextHp,
    starTier: targetStarTier
  };
}
function getCardRole(special) {
  if (special === "Pierce" || special === "Double Attack") return "STRIKE";
  if (special === "Shield") return "GUARD";
  return "CHANNEL";
}
function getCardDisplayHp(card) {
  if (typeof card.hp === "number") return card.hp;
  return 6 + card.def * 2 + Math.floor(card.atk / 2);
}
var INITIAL_DECK = [
  {
    id: "c1",
    name: "No-Color Dog",
    rarity: "SHADOW",
    cost: 4,
    power: "ATK 18",
    atk: 6,
    def: 3,
    hp: 13,
    special: "Double Attack",
    penaltyTag: "FROZEN -20%",
    artSourceName: "No-Color Dog",
    starTier: 4,
    upgradeLevel: 0,
    equipped: true
  },
  {
    id: "c2",
    name: "Hoodie Void Kid",
    rarity: "MYTHIC",
    cost: 3,
    power: "DRAIN",
    atk: 5,
    def: 3,
    hp: 12,
    special: "Drain",
    mythicPenalty: "Recoil -1 Core",
    starTier: 3,
    upgradeLevel: 0,
    equipped: true
  },
  {
    id: "c3",
    name: "Fridge-Box Paladin",
    rarity: "RARE",
    cost: 3,
    power: "GUARD",
    atk: 3,
    def: 5,
    hp: 14,
    special: "Shield",
    starTier: 2,
    upgradeLevel: 0,
    equipped: true
  },
  {
    id: "c4",
    name: "Fang Wolf in a Tie",
    rarity: "COMMON",
    cost: 1,
    power: "ATK 7",
    atk: 4,
    def: 2,
    hp: 10,
    special: "Pierce",
    starTier: 0,
    upgradeLevel: 0,
    equipped: false
  },
  {
    id: "c5",
    name: "Screaming Teapot Wizard",
    rarity: "RARE",
    cost: 2,
    power: "BASE",
    atk: 2,
    def: 4,
    hp: 12,
    special: "Heal",
    starTier: 1,
    upgradeLevel: 0,
    equipped: false
  }
];
var INITIAL_PLAYER_STATE = {
  username: "@SungJin",
  rank: "E",
  ladderRank: "#8,912",
  rp: 420,
  wins: 14,
  losses: 6,
  peakRank: "E",
  peakRp: 420,
  seasonNumber: 1,
  seasonDay: 42,
  seasonTotalDays: SEASON_LENGTH_DAYS,
  seasonNewGodsAscended: 4,
  ascensionStatus: "NONE",
  godTier: null,
  lastRankTransition: null,
  atk: 14,
  def: 11,
  cores: 120,
  insight: 2,
  maxInsight: 3,
  streak: 2,
  watchers: 3,
  scenarioDay: 3,
  scenarioTotalDays: 7,
  scenarioTitle: "THE CRIMSON GATE",
  hiddenRuleRevealed: false,
  hiddenRuleText: "Shadow & Turn 3 strikes deal +2 escalation damage.",
  lastDuelResult: null,
  scanlinesEnabled: true,
  particlesEnabled: true,
  deck: INITIAL_DECK,
  deckSlots: ["c1", "c2", "c3", null, null],
  unlockedFoils: ["none"],
  equippedFoil: "none",
  equippedSkillIds: ["sovereigns-echo", "prophets-eye"],
  skillLevels: {
    "shadow-affinity": 1,
    "prophets-eye": 1,
    "blade-resonance": 1,
    "aegis-ward": 1,
    "chain-weaver": 1,
    "sovereigns-echo": 1,
    "collectors-focus": 1,
    gatebreaker: 1
  },
  packOpenCount: 0,
  livingCardArt: false,
  storeUnlocks: [],
  storeGiftedItems: [],
  eliteAuraUnlocked: false,
  emotePackUnlocked: false,
  founderBundleUnlocked: false
};
var SYSTEM_PARTICLES = Array.from({ length: 3 }, (_, idx) => ({
  id: idx,
  leftPct: 16 + idx * 23 % 68,
  topPct: 20 + idx * 21 % 60,
  durationSec: 10 + idx % 3 * 2.5,
  delaySec: -(idx * 2.1 % 9),
  sizePx: 2 + idx % 2,
  tint: idx % 3 === 0 ? "amber" : idx % 2 === 0 ? "cyan" : "purple",
  angleDeg: Math.round(idx * 360 / 3 + idx % 2 * 18),
  radiusPx: 118 + idx % 3 * 22
}));
function seededUnit(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
var BLACK_HOLE_VORTEX_STREAMS = Array.from(
  { length: 22 },
  (_, idx) => {
    const cx = 200;
    const cy = 220;
    const r1 = seededUnit(idx * 3 + 1);
    const r2 = seededUnit(idx * 3 + 2);
    const r3 = seededUnit(idx * 3 + 3);
    const angle = idx / 22 * Math.PI * 2 + (r1 - 0.5) * 0.22;
    const outerRadius = 136 + r2 * 82;
    const startX = cx + Math.cos(angle) * outerRadius;
    const startY = cy + Math.sin(angle) * (outerRadius * 1.06);
    const cp1Angle = angle - (1.3 + r3 * 0.45);
    const cp1Radius = outerRadius * (0.7 + r1 * 0.12);
    const cp1x = cx + Math.cos(cp1Angle) * cp1Radius;
    const cp1y = cy + Math.sin(cp1Angle) * (cp1Radius * 1.03);
    const cp2Angle = angle - (0.52 + r2 * 0.3);
    const cp2Radius = outerRadius * (0.28 + r3 * 0.1);
    const cp2x = cx + Math.cos(cp2Angle) * cp2Radius;
    const cp2y = cy + Math.sin(cp2Angle) * (cp2Radius * 1.02);
    const perpX = -Math.sin(angle) * (3.2 + r1 * 2.5);
    const perpY = Math.cos(angle) * (3.2 + r1 * 2.5);
    const sx2 = startX + perpX;
    const sy2 = startY + perpY;
    const palette = idx % 4 === 0 ? "crimson" : idx % 2 === 0 ? "cyan" : "violet";
    return {
      id: idx,
      d: `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${cx} ${cy}`,
      ribbonPath: `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${cx} ${cy} C ${(cp2x + perpX * 0.25).toFixed(1)} ${(cp2y + perpY * 0.25).toFixed(1)}, ${(cp1x + perpX * 0.6).toFixed(1)} ${(cp1y + perpY * 0.6).toFixed(1)}, ${sx2.toFixed(1)} ${sy2.toFixed(1)} Z`,
      palette,
      strokeWidth: Number((1.1 + r1 * 0.85).toFixed(2)),
      opacity: Number((0.28 + r2 * 0.36).toFixed(2)),
      durationSec: Number((12 + r3 * 6).toFixed(2)),
      delaySec: Number((-(r1 * 8)).toFixed(2))
    };
  }
);
function getRankOrderIndex(rank) {
  return RANK_TIERS.findIndex((t) => t.rank === rank);
}
function getRankForRp(rp, ascensionCleared = false) {
  if (ascensionCleared && rp >= 7e3) return "ASCENDED";
  if (rp >= 5e3) return "S";
  if (rp >= 3500) return "A";
  if (rp >= 2200) return "B";
  if (rp >= 1200) return "C";
  if (rp >= 500) return "D";
  return "E";
}
function calculateRpChange(opts) {
  if (opts.isDraw) {
    return { rpDelta: 0, baseDelta: 0, upsetBonus: false, streakBonus: 0, teamBonus: 0 };
  }
  const pIdx = getRankOrderIndex(opts.playerRank);
  const oIdx = getRankOrderIndex(opts.opponentRank);
  if (opts.won) {
    const upsetBonus = oIdx > pIdx;
    const baseDelta = upsetBonus ? 35 : 20;
    const streakBonus = Math.min(15, Math.max(0, opts.winStreak) * 5);
    const teamBonus = opts.is2v2 ? 10 : 0;
    return {
      rpDelta: baseDelta + streakBonus + teamBonus,
      baseDelta,
      upsetBonus,
      streakBonus,
      teamBonus
    };
  }
  const lossDelta = oIdx < pIdx ? -20 : oIdx > pIdx ? -10 : -15;
  return {
    rpDelta: lossDelta,
    baseDelta: lossDelta,
    upsetBonus: false,
    streakBonus: 0,
    teamBonus: 0
  };
}
function getS_RankLeaderboard(player) {
  const entries = GLOBAL_S_RANK_LADDER.map((e) => ({ ...e, isPlayer: false }));
  if (player.rp >= 5e3 || player.rank === "S" || player.rank === "ASCENDED") {
    entries.push({
      username: player.username,
      rank: player.rank,
      rp: player.rp,
      wins: player.wins,
      losses: player.losses,
      streak: player.streak,
      isPlayer: true
    });
  }
  return entries.sort((a, b) => b.rp - a.rp);
}
function isPlayerAscensionEligible(player) {
  if (player.ascensionStatus === "ASCENDED" || player.ascensionStatus === "DECLINED") return false;
  if ((player.seasonNewGodsAscended ?? 0) >= SEASON_NEW_GODS_CAP) return false;
  const isSRank = player.rank === "S" || player.rp >= 5e3;
  return isSRank && player.seasonDay >= player.seasonTotalDays;
}
function getEstimatedLadderRank(rp, rank) {
  if (rank === "ASCENDED") return "#1\u201315 PANTHEON";
  if (rp >= 5e3) {
    const pos = Math.max(1, 50 - Math.floor((rp - 5e3) / 45));
    return `#${pos} S-RANK`;
  }
  const est = Math.max(51, Math.round(9800 - rp * 1.85));
  return `#${est.toLocaleString("en-US")}`;
}
function withUpdatedRpAndRank(state, nextRpRaw, ascensionCleared = state.rank === "ASCENDED") {
  const nextRp = Math.max(0, nextRpRaw);
  const nextRank = getRankForRp(nextRp, ascensionCleared);
  const prevIdx = getRankOrderIndex(state.rank);
  const nextIdx = getRankOrderIndex(nextRank);
  const peakIdx = getRankOrderIndex(state.peakRank);
  const transition = nextIdx > prevIdx ? { from: state.rank, to: nextRank, type: "PROMOTION" } : nextIdx < prevIdx ? { from: state.rank, to: nextRank, type: "DEMOTION" } : state.lastRankTransition;
  const nextPeakRp = Math.max(state.peakRp ?? state.rp, nextRp);
  const nextPeakRank = nextIdx > peakIdx ? nextRank : state.peakRank;
  const nextEligible = nextRank === "S" && state.seasonDay >= state.seasonTotalDays && state.ascensionStatus === "NONE" ? "ELIGIBLE" : state.ascensionStatus;
  return {
    ...state,
    rp: nextRp,
    rank: nextRank,
    peakRp: nextPeakRp,
    peakRank: nextPeakRank,
    ladderRank: getEstimatedLadderRank(nextRp, nextRank),
    ascensionStatus: nextEligible,
    lastRankTransition: transition
  };
}
function applyColiseumOutcome(state, opts) {
  const nextDay = opts.won && opts.fromScenario ? state.scenarioDay >= state.scenarioTotalDays ? 1 : state.scenarioDay + 1 : state.scenarioDay;
  const nextSeasonDay = Math.min(state.seasonTotalDays, (state.seasonDay ?? 1) + 1);
  const rpCalc = typeof opts.rpDelta === "number" ? { rpDelta: opts.rpDelta } : calculateRpChange({
    won: opts.won,
    isDraw: opts.isDraw,
    playerRank: state.rank,
    opponentRank: opts.opponentRank ?? "B",
    winStreak: state.streak,
    is2v2: opts.mode === "2v2"
  });
  const rpDelta = rpCalc.rpDelta;
  const modeLabel = opts.mode === "2v2" ? "2v2 Twin Vessel" : "@Vex";
  const rpText = `${rpDelta >= 0 ? "+" : ""}${rpDelta} RP`;
  const updated = withUpdatedRpAndRank(
    {
      ...state,
      cores: Math.max(0, state.cores + opts.coresDelta),
      wins: opts.isDraw ? state.wins : opts.won ? state.wins + 1 : state.wins,
      losses: opts.isDraw ? state.losses : opts.won ? state.losses : state.losses + 1,
      streak: opts.isDraw ? state.streak : opts.won ? state.streak + 1 : 0,
      scenarioDay: nextDay,
      seasonDay: nextSeasonDay,
      lastDuelResult: opts.isDraw ? `Draw vs ${modeLabel} \xB7 0 RP` : opts.won ? `Victory vs ${modeLabel}! +${opts.coresDelta} Cores \xB7 ${rpText}` : `Defeated by ${modeLabel} \xB7 ${rpText}`
    },
    state.rp + rpDelta
  );
  return updated;
}
function completeFinalTrial(state, won) {
  if (!won) {
    return {
      ...state,
      ascensionStatus: "ELIGIBLE",
      losses: state.losses + 1,
      streak: 0,
      lastDuelResult: "Final Ascension Trial failed \u2014 regroup before re-entering."
    };
  }
  const ascendedRp = Math.max(7e3, state.rp + 250);
  const nextGodsCount = Math.min(SEASON_NEW_GODS_CAP, (state.seasonNewGodsAscended ?? 0) + 1);
  return withUpdatedRpAndRank(
    {
      ...state,
      wins: state.wins + 1,
      streak: state.streak + 1,
      cores: state.cores + 250,
      ascensionStatus: "ASCENDED",
      seasonNewGodsAscended: nextGodsCount,
      godTier: "Watchers",
      lastDuelResult: "ASCENDED! Cosmic Monarch Crown bound in the Pantheon."
    },
    ascendedRp,
    true
  );
}
function syncDeckEquippedFlags(deck, slots) {
  const equippedSet = new Set(slots.filter((id) => id !== null));
  return deck.map((c) => ({ ...c, equipped: equippedSet.has(c.id) }));
}
function getNormalizedDeckSlots(state) {
  const deckIds = new Set(state.deck.map((c) => c.id));
  const raw = Array.from({ length: MAX_DECK_SLOTS }, (_, i) => {
    const id = state.deckSlots?.[i] ?? null;
    return id && deckIds.has(id) ? id : null;
  });
  return raw;
}
function extractAndEquipShadow(state, extracted) {
  const withoutDup = state.deck.filter((c) => c.id !== extracted.id);
  const currentSlots = getNormalizedDeckSlots(state).map(
    (id) => id === extracted.id ? null : id
  );
  const existingShadowIdx = currentSlots.findIndex((id) => {
    if (!id) return false;
    const card = withoutDup.find((c) => c.id === id);
    return card?.rarity === "SHADOW";
  });
  const targetSlot = existingShadowIdx >= 0 ? existingShadowIdx : currentSlots.findIndex((id) => id === null) >= 0 ? currentSlots.findIndex((id) => id === null) : 0;
  const nextSlots = [...currentSlots];
  nextSlots[targetSlot] = extracted.id;
  const nextDeck = syncDeckEquippedFlags(
    [{ ...extracted, equipped: true }, ...withoutDup],
    nextSlots
  );
  return {
    ...state,
    deck: nextDeck,
    deckSlots: nextSlots
  };
}
var MAX_CARD_UPGRADE_LEVEL = 5;
function getCardBaseStats(card) {
  return {
    baseAtk: card.baseAtk ?? card.atk,
    baseDef: card.baseDef ?? card.def,
    baseHp: card.baseHp ?? getCardDisplayHp(card)
  };
}
function getCardStatCaps(card) {
  const { baseAtk, baseDef, baseHp } = getCardBaseStats(card);
  return {
    capAtk: Math.floor(baseAtk * 1.25),
    capDef: Math.floor(baseDef * 1.25),
    capHp: Math.floor(baseHp * 1.25)
  };
}
var PACK_CARD_POOL = [
  {
    id: "c4",
    name: "Fang Wolf in a Tie",
    rarity: "COMMON",
    cost: 1,
    power: "ATK 7",
    atk: 4,
    def: 2,
    hp: 10,
    special: "Pierce",
    starTier: 0
  },
  {
    id: "pack-common-sentinel",
    name: "Sleepy Chain Turtle",
    rarity: "COMMON",
    cost: 1,
    power: "DEF 6",
    atk: 2,
    def: 4,
    hp: 11,
    special: "Shield",
    starTier: 0
  },
  {
    id: "pack-rare-lancer",
    name: "Tin-Can Ronin",
    rarity: "RARE",
    cost: 2,
    power: "ATK 12",
    atk: 5,
    def: 3,
    hp: 12,
    special: "Pierce",
    starTier: 2
  },
  {
    id: "pack-rare-oracle",
    name: "Bubble-Helm Diver",
    rarity: "RARE",
    cost: 2,
    power: "CTRL",
    atk: 3,
    def: 5,
    hp: 13,
    special: "Shield",
    starTier: 1
  },
  {
    id: "pack-mythic-blade",
    name: "Blindfolded Axe Cat",
    rarity: "MYTHIC",
    cost: 3,
    power: "ATK 17",
    atk: 6,
    def: 4,
    hp: 14,
    special: "Double Attack",
    mythicPenalty: "Recoil -1 Core",
    starTier: 3
  },
  {
    id: "pack-mythic-syphon",
    name: "Mask-Selling Owl",
    rarity: "MYTHIC",
    cost: 3,
    power: "DRAIN",
    atk: 5,
    def: 4,
    hp: 13,
    special: "Drain",
    mythicPenalty: "Expose -1 DEF",
    starTier: 3
  },
  {
    id: "pack-shadow-tank",
    name: "Paper-Bag Phantom",
    rarity: "SHADOW",
    cost: 4,
    power: "DEF 18",
    atk: 5,
    def: 6,
    hp: 16,
    special: "Shield",
    penaltyTag: "FROZEN -20%",
    artSourceName: "Paper-Bag Phantom",
    starTier: 4
  },
  {
    id: "pack-legendary-monarch",
    name: "Grinning Ember Imp",
    rarity: "LEGENDARY",
    cost: 4,
    power: "ATK 20",
    atk: 7,
    def: 5,
    hp: 15,
    special: "Double Attack",
    starTier: 5
  },
  {
    id: "pack-warrior-yama",
    name: "Brick-Back Yama",
    rarity: "RARE",
    cost: 2,
    power: "ATK 11",
    atk: 5,
    def: 3,
    hp: 12,
    special: "Pierce",
    starTier: 2
  },
  {
    id: "pack-sentinel-goldfish",
    name: "Goldfish Tank Guard",
    rarity: "RARE",
    cost: 2,
    power: "DEF 10",
    atk: 3,
    def: 4,
    hp: 12,
    special: "Shield",
    starTier: 1
  },
  {
    id: "pack-sentinel-door",
    name: "Two-Headed Door Golem",
    rarity: "MYTHIC",
    cost: 3,
    power: "DEF 15",
    atk: 3,
    def: 5,
    hp: 14,
    special: "Shield",
    mythicPenalty: "Recoil -1 Core",
    starTier: 3
  },
  {
    id: "pack-mage-jelly",
    name: "Three-Eyed Jelly",
    rarity: "LEGENDARY",
    cost: 4,
    power: "HEAL",
    atk: 4,
    def: 4,
    hp: 14,
    special: "Heal",
    starTier: 5
  },
  {
    id: "pack-mage-tv",
    name: "Static TV Ghost",
    rarity: "MYTHIC",
    cost: 3,
    power: "STEAL",
    atk: 4,
    def: 3,
    hp: 13,
    special: "Steal",
    mythicPenalty: "Expose -1 DEF",
    starTier: 3
  },
  {
    id: "pack-shadow-cat",
    name: "Inverted Cat",
    rarity: "SHADOW",
    cost: 4,
    power: "ATK 16",
    atk: 6,
    def: 3,
    hp: 13,
    special: "Pierce",
    penaltyTag: "FROZEN -20%",
    artSourceName: "Inverted Cat",
    starTier: 4
  },
  {
    id: "pack-shadow-spiral",
    name: "Spiral-Eye Mask",
    rarity: "SHADOW",
    cost: 4,
    power: "DRAIN",
    atk: 5,
    def: 4,
    hp: 14,
    special: "Drain",
    penaltyTag: "FROZEN -20%",
    artSourceName: "Spiral-Eye Mask",
    starTier: 4
  },
  {
    id: "pack-shadow-statue",
    name: "Cracked Statue",
    rarity: "SHADOW",
    cost: 4,
    power: "HEAL",
    atk: 4,
    def: 5,
    hp: 15,
    special: "Heal",
    penaltyTag: "FROZEN -20%",
    artSourceName: "Cracked Statue",
    starTier: 3
  },
  {
    id: "pack-donut-monk",
    name: "Sprinkles Donut Monk",
    rarity: "RARE",
    cost: 2,
    power: "HEAL",
    atk: 3,
    def: 4,
    hp: 13,
    special: "Heal",
    starTier: 2
  },
  {
    id: "pack-duck-reaper",
    name: "Rubber Duck Reaper",
    rarity: "SHADOW",
    cost: 4,
    power: "DRAIN",
    atk: 5,
    def: 4,
    hp: 14,
    special: "Drain",
    penaltyTag: "FROZEN -20%",
    artSourceName: "Rubber Duck Reaper",
    starTier: 4
  },
  {
    id: "pack-cactus-cowboy",
    name: "Pocket Cactus Cowboy",
    rarity: "RARE",
    cost: 2,
    power: "ATK 12",
    atk: 5,
    def: 3,
    hp: 12,
    special: "Double Attack",
    starTier: 2
  },
  {
    id: "pack-sock-sorcerer",
    name: "Sock Puppet Sorcerer",
    rarity: "COMMON",
    cost: 1,
    power: "STEAL",
    atk: 3,
    def: 3,
    hp: 11,
    special: "Steal",
    starTier: 1
  },
  {
    id: "pack-boba-cyclops",
    name: "Bubble Tea Cyclops",
    rarity: "MYTHIC",
    cost: 3,
    power: "DRAIN",
    atk: 4,
    def: 4,
    hp: 14,
    special: "Drain",
    mythicPenalty: "Expose -1 DEF",
    starTier: 3
  },
  {
    id: "pack-paperclip-crab",
    name: "Paperclip Crab",
    rarity: "COMMON",
    cost: 1,
    power: "PIERCE",
    atk: 4,
    def: 2,
    hp: 10,
    special: "Pierce",
    starTier: 0
  },
  {
    id: "pack-vending-mimic",
    name: "Vending-Machine Mimic",
    rarity: "LEGENDARY",
    cost: 4,
    power: "DEF 18",
    atk: 4,
    def: 6,
    hp: 15,
    special: "Shield",
    starTier: 5
  },
  {
    id: "pack-tp-mummy",
    name: "Toilet-Paper Mummy",
    rarity: "COMMON",
    cost: 1,
    power: "DEF 7",
    atk: 2,
    def: 4,
    hp: 11,
    special: "Shield",
    starTier: 0
  },
  {
    id: "pack-cone-knight",
    name: "Traffic-Cone Knight",
    rarity: "RARE",
    cost: 2,
    power: "DEF 11",
    atk: 3,
    def: 5,
    hp: 13,
    special: "Shield",
    starTier: 1
  },
  {
    id: "pack-clock-demon",
    name: "Alarm-Clock Demon",
    rarity: "MYTHIC",
    cost: 3,
    power: "ATK 18",
    atk: 6,
    def: 3,
    hp: 13,
    special: "Double Attack",
    mythicPenalty: "Recoil -1 Core",
    starTier: 4
  }
];
var DEFAULT_PACK_CONFIG = {
  packPrice: 40,
  cardsPerPack: 2,
  rarityWeights: {
    COMMON: 38,
    RARE: 30,
    MYTHIC: 19,
    SHADOW: 9,
    LEGENDARY: 4
  },
  cardWeightOverrides: {},
  duplicateCoreValues: {
    COMMON: 15,
    RARE: 20,
    MYTHIC: 25,
    EPIC: 25,
    SHADOW: 30,
    LEGENDARY: 30
  },
  holoUnlockOddsPct: 25
};
function getDuplicateBaseCores(rarity, cfg) {
  if (cfg?.duplicateCoreValues?.[rarity] !== void 0) {
    return cfg.duplicateCoreValues[rarity];
  }
  switch (rarity) {
    case "COMMON":
      return 15;
    case "RARE":
      return 20;
    case "MYTHIC":
    case "EPIC":
      return 25;
    case "SHADOW":
    case "LEGENDARY":
      return 30;
  }
}
function pickCardFromPoolByRarity(rarity, pickSeed, pool = PACK_CARD_POOL, weightOverrides = {}) {
  const candidates = pool.filter((c) => c.rarity === rarity);
  const source = candidates.length > 0 ? candidates : pool.length > 0 ? pool : PACK_CARD_POOL;
  const weighted = source.map((c) => ({
    card: c,
    weight: Math.max(1, Math.round(weightOverrides[c.id] ?? c.packWeight ?? 10))
  }));
  const totalWeight = weighted.reduce((acc, w) => acc + w.weight, 0);
  if (totalWeight <= 0) return source[0];
  let roll = Math.floor(seededUnit(pickSeed) * totalWeight);
  for (const item of weighted) {
    if (roll < item.weight) return item.card;
    roll -= item.weight;
  }
  return source[Math.abs(pickSeed) % source.length];
}
function unsealObsidianPack(state, opts) {
  const cfg = opts?.packConfig;
  const cost = opts?.cost ?? cfg?.packPrice ?? 40;
  if (state.cores < cost) {
    return { nextState: state, opened: null, error: `Need ${cost} Cores to unseal pack.` };
  }
  const supplyFiltered = opts?.cardPool && opts.cardPool.length >= 2 ? opts.cardPool.filter(
    (c) => typeof c.maxSupply !== "number" || c.maxSupply <= 0 || (c.mintedCount ?? 0) < c.maxSupply
  ) : PACK_CARD_POOL;
  const activePool = supplyFiltered.length >= 2 ? supplyFiltered : PACK_CARD_POOL;
  const packIdx = state.packOpenCount ?? 0;
  const hasSeed = typeof opts?.seed === "number";
  let rawDrops;
  if (!hasSeed && packIdx === 0) {
    rawDrops = [
      activePool.find((c) => c.id === "pack-mythic-blade") ?? activePool[0],
      activePool.find((c) => c.id === "pack-shadow-tank") ?? activePool[1 % activePool.length]
    ];
  } else if (!hasSeed && packIdx === 1) {
    rawDrops = [
      activePool.find((c) => c.id === "pack-rare-lancer") ?? activePool[0],
      activePool.find((c) => c.id === "c4") ?? activePool[1 % activePool.length]
    ];
  } else {
    const baseSeed2 = hasSeed ? Math.abs(Math.floor(opts.seed)) : packIdx * 37 + state.deck.length * 13;
    const weights = cfg?.rarityWeights ?? DEFAULT_PACK_CONFIG.rarityWeights;
    const rollRarity = (offset) => {
      const total = weights.COMMON + weights.RARE + weights.MYTHIC + weights.SHADOW + weights.LEGENDARY;
      const n = seededUnit(baseSeed2 + offset) * (total > 0 ? total : 100);
      let cursor = weights.COMMON;
      if (n < cursor) return "COMMON";
      cursor += weights.RARE;
      if (n < cursor) return "RARE";
      cursor += weights.MYTHIC;
      if (n < cursor) return "MYTHIC";
      cursor += weights.SHADOW;
      if (n < cursor) return "SHADOW";
      return "LEGENDARY";
    };
    const overrides = cfg?.cardWeightOverrides ?? {};
    const first = pickCardFromPoolByRarity(rollRarity(1), baseSeed2 + 3, activePool, overrides);
    let second = pickCardFromPoolByRarity(rollRarity(2), baseSeed2 + 11, activePool, overrides);
    if (second.id === first.id && activePool.length > 1) {
      const fallbackIdx = (activePool.findIndex((c) => c.id === first.id) + 1) % activePool.length;
      second = activePool[fallbackIdx];
    }
    rawDrops = [first, second];
  }
  const equippedSkills = state.equippedSkillIds ?? [];
  const collectorEquipped = equippedSkills.includes("collectors-focus");
  const collectorLv = state.skillLevels?.["collectors-focus"] ?? 1;
  const dupMultiplier = collectorEquipped ? 1 + (25 + (collectorLv - 1) * 10) / 100 : 1;
  let workingDeck = [...state.deck];
  let totalDuplicateCores = 0;
  const baseSeed = hasSeed ? Math.abs(Math.floor(opts.seed)) : packIdx * 37 + state.deck.length * 13;
  const dropResults = rawDrops.map((template, idx) => {
    const rolledStarTier = hasSeed || packIdx >= 2 ? rollStarTierForCard(template.rarity, baseSeed + idx * 17 + 5, template.starTier) : template.starTier ?? getDefaultStarTierForRarity(template.rarity);
    const scaled = scaleCardStatsForStarTier(template, rolledStarTier);
    const existing = workingDeck.find(
      (c) => c.id === template.id || c.name.toLowerCase() === template.name.toLowerCase()
    );
    if (existing) {
      const baseDup = getDuplicateBaseCores(template.rarity, cfg);
      const dupCores = Math.round(baseDup * dupMultiplier);
      totalDuplicateCores += dupCores;
      return {
        card: {
          ...existing,
          starTier: existing.starTier ?? rolledStarTier
        },
        isDuplicate: true,
        duplicateCores: dupCores
      };
    }
    const newCard = {
      ...scaled,
      id: `${template.id}-${packIdx + 1}-${idx + 1}`,
      sourceCardId: template.sourceCardId ?? template.id,
      baseAtk: scaled.atk,
      baseDef: scaled.def,
      baseHp: scaled.hp,
      starTier: rolledStarTier,
      equipped: false
    };
    workingDeck = [...workingDeck, newCard];
    return {
      card: newCard,
      isDuplicate: false,
      duplicateCores: 0
    };
  });
  const currentUnlocked = state.unlockedFoils ?? ["none"];
  const lockedPremium = CARD_FOIL_CATALOG.filter(
    (f) => f.premium && !currentUnlocked.includes(f.id)
  );
  let unlockedFoil = null;
  const holoOdds = cfg?.holoUnlockOddsPct ?? 25;
  const holoTriggered = !hasSeed ? packIdx === 0 || packIdx % 3 === 2 : seededUnit(opts.seed + 99) * 100 < holoOdds;
  if (lockedPremium.length > 0 && holoTriggered) {
    unlockedFoil = lockedPremium[0];
  }
  const nextUnlockedFoils = unlockedFoil ? [...currentUnlocked, unlockedFoil.id] : currentUnlocked;
  const nextState = {
    ...state,
    cores: state.cores - cost + totalDuplicateCores,
    insight: Math.min(state.maxInsight, state.insight + 1),
    deck: workingDeck,
    unlockedFoils: nextUnlockedFoils,
    packOpenCount: packIdx + 1
  };
  return {
    nextState,
    opened: {
      cards: [dropResults[0], dropResults[1]],
      totalDuplicateCores,
      unlockedFoil,
      packCost: cost
    }
  };
}
function isStoreItemOwned(state, itemId) {
  const unlocks = new Set(state.storeUnlocks ?? []);
  if (unlocks.has(itemId)) return true;
  if (itemId === "living-card-art") return Boolean(state.livingCardArt);
  if (itemId === "elite-aura") return Boolean(state.eliteAuraUnlocked);
  if (itemId === "extra-emotes") return Boolean(state.emotePackUnlocked);
  if (itemId === "founder-bundle") return Boolean(state.founderBundleUnlocked);
  if (itemId === "holo-foil-bundle") {
    const owned = new Set(state.unlockedFoils);
    return owned.has("foil") && owned.has("etched") && owned.has("galaxy") && owned.has("oil-slick");
  }
  return false;
}
function applyStoreUnlockToState(state, itemId) {
  const unlocks = new Set(state.storeUnlocks ?? []);
  unlocks.add(itemId);
  let livingCardArt = Boolean(state.livingCardArt);
  let eliteAuraUnlocked = Boolean(state.eliteAuraUnlocked);
  let emotePackUnlocked = Boolean(state.emotePackUnlocked);
  let founderBundleUnlocked = Boolean(state.founderBundleUnlocked);
  const foils = new Set(state.unlockedFoils);
  let equippedFoil = state.equippedFoil;
  if (itemId === "living-card-art") {
    livingCardArt = true;
  } else if (itemId === "holo-foil-bundle") {
    foils.add("foil");
    foils.add("etched");
    foils.add("galaxy");
    foils.add("oil-slick");
    if (equippedFoil === "none") equippedFoil = "galaxy";
  } else if (itemId === "elite-aura") {
    eliteAuraUnlocked = true;
  } else if (itemId === "extra-emotes") {
    emotePackUnlocked = true;
  } else if (itemId === "founder-bundle") {
    founderBundleUnlocked = true;
    livingCardArt = true;
    eliteAuraUnlocked = true;
    emotePackUnlocked = true;
    foils.add("foil");
    foils.add("etched");
    foils.add("galaxy");
    foils.add("oil-slick");
    unlocks.add("living-card-art");
    unlocks.add("holo-foil-bundle");
    unlocks.add("elite-aura");
    unlocks.add("extra-emotes");
    if (equippedFoil === "none") equippedFoil = "oil-slick";
  }
  return {
    ...state,
    livingCardArt,
    eliteAuraUnlocked,
    emotePackUnlocked,
    founderBundleUnlocked,
    storeUnlocks: Array.from(unlocks),
    unlockedFoils: Array.from(foils),
    equippedFoil
  };
}

// src/arenaEngine.ts
var ROLE_SLOTS = ["WARRIOR", "SENTINEL", "MAGE"];
var DEFAULT_ARENA_BALANCE_CONFIG = {
  baseCoreHp: 12,
  perfectFitWarriorAtk: 1,
  perfectFitSentinelDef: 1,
  perfectFitMageSpecial: 1,
  liquidHpScale: 1
};
var RAW_FALLBACK_CARDS = [
  {
    id: "h-igris",
    name: "No-Color Dog",
    rarity: "SHADOW",
    atk: 6,
    def: 3,
    special: "Double Attack",
    penaltyTag: "FROZEN -20%",
    artSourceName: "No-Color Dog"
  },
  {
    id: "h-fang",
    name: "Brick-Back Yama",
    rarity: "MYTHIC",
    atk: 6,
    def: 2,
    special: "Pierce",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "h-aegis",
    name: "Goldfish Tank Guard",
    rarity: "RARE",
    atk: 2,
    def: 4,
    special: "Shield"
  },
  {
    id: "h-bulwark",
    name: "Sleepy Chain Turtle",
    rarity: "COMMON",
    atk: 2,
    def: 4,
    special: "Shield"
  },
  {
    id: "h-siphon",
    name: "Static TV Ghost",
    rarity: "MYTHIC",
    atk: 4,
    def: 3,
    special: "Drain",
    mythicPenalty: "Expose -1 DEF"
  },
  {
    id: "h-remedy",
    name: "Three-Eyed Jelly",
    rarity: "LEGENDARY",
    atk: 3,
    def: 4,
    special: "Heal"
  },
  {
    id: "h-vanguard",
    name: "Tin-Can Ronin",
    rarity: "RARE",
    atk: 5,
    def: 3,
    special: "Pierce"
  },
  {
    id: "h-ward",
    name: "Two-Headed Door Golem",
    rarity: "MYTHIC",
    atk: 3,
    def: 5,
    special: "Shield",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "h-eclipse",
    name: "Mask-Selling Owl",
    rarity: "MYTHIC",
    atk: 4,
    def: 3,
    special: "Steal",
    mythicPenalty: "Expose -1 DEF"
  },
  {
    id: "h-glaive",
    name: "Grinning Ember Imp",
    rarity: "RARE",
    atk: 5,
    def: 2,
    special: "Double Attack"
  },
  {
    id: "h-wall",
    name: "Bubble-Helm Diver",
    rarity: "COMMON",
    atk: 2,
    def: 4,
    special: "Shield"
  },
  {
    id: "h-oracle",
    name: "Screaming Teapot Wizard",
    rarity: "MYTHIC",
    atk: 3,
    def: 4,
    special: "Heal",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "h-donut-monk",
    name: "Sprinkles Donut Monk",
    rarity: "RARE",
    atk: 3,
    def: 4,
    special: "Heal"
  },
  {
    id: "h-cactus-cowboy",
    name: "Pocket Cactus Cowboy",
    rarity: "RARE",
    atk: 5,
    def: 3,
    special: "Double Attack"
  },
  {
    id: "h-vending-mimic",
    name: "Vending-Machine Mimic",
    rarity: "LEGENDARY",
    atk: 4,
    def: 5,
    special: "Shield"
  },
  {
    id: "h-clock-demon",
    name: "Alarm-Clock Demon",
    rarity: "MYTHIC",
    atk: 6,
    def: 3,
    special: "Double Attack",
    mythicPenalty: "Recoil -1 Core"
  }
];
var RAW_KAEL_POOL = [
  {
    id: "kael-w1",
    name: "Tin-Can Ronin",
    rarity: "MYTHIC",
    atk: 6,
    def: 3,
    special: "Pierce",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "kael-s1",
    name: "Bubble-Helm Diver",
    rarity: "RARE",
    atk: 2,
    def: 5,
    special: "Shield"
  },
  {
    id: "kael-m1",
    name: "Three-Eyed Jelly",
    rarity: "MYTHIC",
    atk: 4,
    def: 3,
    special: "Heal",
    mythicPenalty: "Expose -1 DEF"
  },
  {
    id: "kael-w2",
    name: "Blindfolded Axe Cat",
    rarity: "RARE",
    atk: 5,
    def: 2,
    special: "Double Attack"
  },
  {
    id: "kael-s2",
    name: "Two-Headed Door Golem",
    rarity: "MYTHIC",
    atk: 3,
    def: 4,
    special: "Shield",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "kael-m2",
    name: "Mask-Selling Owl",
    rarity: "MYTHIC",
    atk: 4,
    def: 3,
    special: "Drain",
    mythicPenalty: "Expose -1 DEF"
  },
  {
    id: "kael-w3",
    name: "Brick-Back Yama",
    rarity: "MYTHIC",
    atk: 6,
    def: 3,
    special: "Pierce",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "kael-s3",
    name: "Goldfish Tank Guard",
    rarity: "RARE",
    atk: 2,
    def: 4,
    special: "Shield"
  },
  {
    id: "kael-m3",
    name: "Static TV Ghost",
    rarity: "LEGENDARY",
    atk: 4,
    def: 4,
    special: "Steal"
  },
  {
    id: "kael-m4",
    name: "Screaming Teapot Wizard",
    rarity: "RARE",
    atk: 3,
    def: 3,
    special: "Heal"
  },
  {
    id: "kael-w4",
    name: "Pocket Cactus Cowboy",
    rarity: "RARE",
    atk: 5,
    def: 3,
    special: "Double Attack"
  },
  {
    id: "kael-s4",
    name: "Traffic-Cone Knight",
    rarity: "RARE",
    atk: 3,
    def: 5,
    special: "Shield"
  },
  {
    id: "kael-m5",
    name: "Bubble Tea Cyclops",
    rarity: "MYTHIC",
    atk: 4,
    def: 4,
    special: "Drain",
    mythicPenalty: "Expose -1 DEF"
  },
  {
    id: "kael-w5",
    name: "Paperclip Crab",
    rarity: "COMMON",
    atk: 4,
    def: 2,
    special: "Pierce"
  },
  {
    id: "kael-s5",
    name: "Toilet-Paper Mummy",
    rarity: "COMMON",
    atk: 2,
    def: 4,
    special: "Shield"
  }
];
var RAW_VEX_POOL = [
  {
    id: "vex-w1",
    name: "Fang Wolf in a Tie",
    rarity: "MYTHIC",
    atk: 5,
    def: 2,
    special: "Pierce",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "vex-s1",
    name: "Fridge-Box Paladin",
    rarity: "RARE",
    atk: 2,
    def: 4,
    special: "Shield"
  },
  {
    id: "vex-m1",
    name: "Static TV Ghost",
    rarity: "MYTHIC",
    atk: 4,
    def: 3,
    special: "Steal",
    mythicPenalty: "Expose -1 DEF"
  },
  {
    id: "vex-w2",
    name: "Blindfolded Axe Cat",
    rarity: "RARE",
    atk: 5,
    def: 3,
    special: "Double Attack"
  },
  {
    id: "vex-s2",
    name: "Sleepy Chain Turtle",
    rarity: "COMMON",
    atk: 2,
    def: 4,
    special: "Shield"
  },
  {
    id: "vex-m2",
    name: "Hoodie Void Kid",
    rarity: "LEGENDARY",
    atk: 5,
    def: 3,
    special: "Drain"
  },
  {
    id: "vex-w3",
    name: "Brick-Back Yama",
    rarity: "MYTHIC",
    atk: 6,
    def: 3,
    special: "Pierce",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "vex-s3",
    name: "Two-Headed Door Golem",
    rarity: "MYTHIC",
    atk: 3,
    def: 4,
    special: "Shield",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "vex-m3",
    name: "Three-Eyed Jelly",
    rarity: "RARE",
    atk: 3,
    def: 4,
    special: "Heal"
  },
  {
    id: "vex-w4",
    name: "Grinning Ember Imp",
    rarity: "MYTHIC",
    atk: 5,
    def: 2,
    special: "Double Attack",
    mythicPenalty: "Expose -1 DEF"
  },
  {
    id: "vex-s4",
    name: "Goldfish Tank Guard",
    rarity: "RARE",
    atk: 2,
    def: 4,
    special: "Shield"
  },
  {
    id: "vex-m4",
    name: "Mask-Selling Owl",
    rarity: "MYTHIC",
    atk: 4,
    def: 3,
    special: "Steal",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "vex-w5",
    name: "Alarm-Clock Demon",
    rarity: "MYTHIC",
    atk: 6,
    def: 3,
    special: "Double Attack",
    mythicPenalty: "Recoil -1 Core"
  },
  {
    id: "vex-s5",
    name: "Vending-Machine Mimic",
    rarity: "LEGENDARY",
    atk: 4,
    def: 5,
    special: "Shield"
  },
  {
    id: "vex-m5",
    name: "Sock Puppet Sorcerer",
    rarity: "COMMON",
    atk: 3,
    def: 3,
    special: "Steal"
  },
  {
    id: "vex-m6",
    name: "Sprinkles Donut Monk",
    rarity: "RARE",
    atk: 3,
    def: 4,
    special: "Heal"
  },
  {
    id: "vex-sh1",
    name: "Rubber Duck Reaper",
    rarity: "SHADOW",
    atk: 5,
    def: 4,
    special: "Drain",
    penaltyTag: "FROZEN -20%",
    artSourceName: "Rubber Duck Reaper"
  }
];
function computeArenaCardHp(raw, liquidHpScale = 1) {
  const scale = Number.isFinite(liquidHpScale) && liquidHpScale > 0 ? liquidHpScale : 1;
  const rawBase = typeof raw.hp === "number" ? raw.hp - 3 : 4 + raw.def + Math.floor(raw.atk / 2);
  const scaled = Math.round(rawBase * scale);
  return Math.min(18, Math.max(5, scaled));
}
function hydrateCard(raw, ownerSide = "PLAYER", liquidHpScale = 1) {
  const maxHp = computeArenaCardHp(raw, liquidHpScale);
  return {
    id: raw.id,
    name: raw.name,
    rarity: raw.rarity,
    atk: raw.atk,
    def: raw.def,
    maxHp,
    currentHp: maxHp,
    special: raw.special,
    penaltyTag: raw.penaltyTag,
    mythicPenalty: raw.mythicPenalty,
    upgradeLevel: raw.upgradeLevel,
    sourceCardId: raw.sourceCardId,
    artSourceName: raw.artSourceName,
    effectId: raw.effectId,
    starTier: raw.starTier,
    artMotifKey: raw.artMotifKey,
    visualColor: raw.visualColor,
    shadowExtractable: raw.shadowExtractable,
    statusTags: raw.penaltyTag ? [raw.penaltyTag] : [],
    defeated: false,
    ownerSide,
    resonanceBonus: 0
  };
}
function cardHasActiveEffect(card) {
  return card.rarity !== "COMMON" && card.rarity !== "RARE";
}
function getNativeRoleSlot(card) {
  if (card.special === "Pierce" || card.special === "Double Attack") return "WARRIOR";
  if (card.special === "Shield") return "SENTINEL";
  return "MAGE";
}
function doesCardMatchRole(card, role) {
  if (card.rarity === "SHADOW") return true;
  if (getNativeRoleSlot(card) === role) return true;
  return false;
}
var ACTIVE_HAND_LIMIT = 3;
var MATCH_DECK_POOL_SIZE = 6;
function buildBalancedPool(primary, fallbacks) {
  const candidates = [...primary];
  for (const fb of fallbacks) {
    if (candidates.length >= 12) break;
    if (!candidates.some((c) => c.name === fb.name)) {
      candidates.push(fb);
    }
  }
  const pool6 = [];
  const usedIds = /* @__PURE__ */ new Set();
  const quotas = [
    ["WARRIOR", 2],
    ["SENTINEL", 2],
    ["MAGE", 2]
  ];
  for (const [role, count] of quotas) {
    let added = 0;
    for (const card of candidates) {
      if (added >= count) break;
      if (!usedIds.has(card.id) && getNativeRoleSlot(card) === role) {
        pool6.push(card);
        usedIds.add(card.id);
        added += 1;
      }
    }
  }
  for (const card of candidates) {
    if (pool6.length >= MATCH_DECK_POOL_SIZE) break;
    if (!usedIds.has(card.id)) {
      pool6.push(card);
      usedIds.add(card.id);
    }
  }
  const hand = [];
  const handIds = /* @__PURE__ */ new Set();
  for (const role of ROLE_SLOTS) {
    const match = pool6.find((c) => !handIds.has(c.id) && getNativeRoleSlot(c) === role);
    if (match) {
      hand.push(match);
      handIds.add(match.id);
    }
  }
  for (const card of pool6) {
    if (hand.length >= ACTIVE_HAND_LIMIT) break;
    if (!handIds.has(card.id)) {
      hand.push(card);
      handIds.add(card.id);
    }
  }
  const reserve = pool6.filter((c) => !handIds.has(c.id)).slice(0, MATCH_DECK_POOL_SIZE - hand.length);
  return { hand: hand.slice(0, ACTIVE_HAND_LIMIT), reserve };
}
function calculateShadowExtractionChance(opts) {
  const base = Math.min(22, Math.max(8, 12 + ((opts.turn ?? 1) - 1) * 2));
  const upsetMult = opts.upsetBonus ? 1.5 : 1;
  const skillBonus = (opts.shadowMonarchLevel ?? 0) * 5;
  return Math.min(85, Math.round(base * upsetMult + skillBonus));
}
function createEmptySlots() {
  return { WARRIOR: null, SENTINEL: null, MAGE: null };
}
function createUnlockedMap() {
  return { WARRIOR: false, SENTINEL: false, MAGE: false };
}
function createInitialColiseumState(deck, opts) {
  const mode = opts?.mode ?? "1v1";
  const playerName = opts?.playerName ?? "@SungJin";
  const playerRank = opts?.playerRank ?? "E";
  const playerWinStreak = opts?.playerWinStreak ?? 0;
  const isFinalTrial = Boolean(opts?.isFinalTrial);
  const baseCoreHp = Math.max(6, Math.min(30, Math.round(opts?.balanceConfig?.baseCoreHp ?? DEFAULT_ARENA_BALANCE_CONFIG.baseCoreHp)));
  const pfWarrior = Math.max(0, Math.min(5, Math.round(opts?.balanceConfig?.perfectFitWarriorAtk ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitWarriorAtk)));
  const pfSentinel = Math.max(0, Math.min(5, Math.round(opts?.balanceConfig?.perfectFitSentinelDef ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitSentinelDef)));
  const pfMage = Math.max(0, Math.min(5, Math.round(opts?.balanceConfig?.perfectFitMageSpecial ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitMageSpecial)));
  const liquidHpScale = Math.max(0.6, Math.min(1.5, Number(opts?.balanceConfig?.liquidHpScale ?? DEFAULT_ARENA_BALANCE_CONFIG.liquidHpScale) || 1));
  const equippedFirst = [
    ...deck.filter((c) => c.equipped),
    ...deck.filter((c) => !c.equipped)
  ];
  const { hand: playerHand, reserve: playerReserve } = buildBalancedPool(
    equippedFirst.map((c) => hydrateCard(c, "PLAYER", liquidHpScale)),
    RAW_FALLBACK_CARDS.map((r) => hydrateCard(r, "PLAYER", liquidHpScale))
  );
  const { hand: partnerHand, reserve: partnerReserve } = mode === "2v2" ? buildBalancedPool(
    RAW_KAEL_POOL.map((r) => hydrateCard(r, "PARTNER", liquidHpScale)),
    []
  ) : { hand: [], reserve: [] };
  const oppSource = opts?.customOpponentPool && opts.customOpponentPool.length >= 6 ? opts.customOpponentPool.slice(0, 12) : RAW_VEX_POOL.slice(0, 6);
  const opponentPool = oppSource.slice(0, 6).map((raw) => hydrateCard(raw, "PLAYER", liquidHpScale));
  const opponentRank = isFinalTrial ? "ASCENDED" : "B";
  const upsetBonus = opponentRank !== playerRank;
  const extractionChancePct = calculateShadowExtractionChance({
    upsetBonus,
    shadowMonarchLevel: opts?.shadowMonarchLevel ?? 0,
    turn: 1
  });
  const is2v2 = mode === "2v2";
  return {
    mode,
    turn: 1,
    maxTurns: opts?.unlimitedTurns ? opts.maxTurns ?? 999 : opts?.maxTurns ?? 4,
    unlimitedTurns: Boolean(opts?.unlimitedTurns),
    playerShadowPerfectFitUsed: false,
    opponentShadowPerfectFitUsed: false,
    perfectFitWarriorAtk: pfWarrior,
    perfectFitSentinelDef: pfSentinel,
    perfectFitMageSpecial: pfMage,
    phase: is2v2 ? "PRE_MATCH" : "PLANNING",
    playerName,
    playerRank,
    playerWinStreak,
    partnerName: "@Kael",
    opponentName: isFinalTrial ? "@FirstShadow" : is2v2 ? "@Vex & @Riven" : "@Vex",
    opponentRank,
    opponentRankLabel: isFinalTrial ? "PANTHEON TRIAL" : is2v2 ? "B-RANK DUO" : "B-RANK",
    isFinalTrial,
    leaderSide: "PLAYER",
    leaderDecision: null,
    canSwapLeader: false,
    leaderSwappedAfterTurn2: false,
    playerHp: baseCoreHp,
    playerMaxHp: baseCoreHp,
    opponentHp: baseCoreHp,
    opponentMaxHp: baseCoreHp,
    playerShield: 0,
    opponentShield: 0,
    playerHand,
    playerReserve,
    partnerHand,
    partnerReserve,
    partnerOffer: null,
    activePings: [],
    resonanceSlotsThisTurn: {},
    playerSlots: createEmptySlots(),
    playerSlotsLocked: createUnlockedMap(),
    opponentSlots: createEmptySlots(),
    opponentSlotsLocked: createUnlockedMap(),
    selectedHandCardId: null,
    opponentPool,
    pendingPlayerFormation: null,
    pendingOpponentFormation: null,
    lastClash: null,
    combatLog: is2v2 ? [
      `PRE-MATCH (15s) \xB7 Flip Gate Rune Coin (Heads/Tails) or Auto-Choose Leader!`,
      `${playerName} & @Kael face B-Rank @Vex & @Riven (Shared 12 HP).`
    ] : [
      `${opts?.unlimitedTurns ? "Turn 1" : "Turn 1/4"} \xB7 Place cards into WARRIOR, SENTINEL & MAGE (class match = Perfect Fit).`,
      `${isFinalTrial ? "@FirstShadow" : "@Vex"} is planning a hidden 3-card formation.`
    ],
    winner: null,
    coresReward: 0,
    rpReward: 0,
    mvpBonusCores: 0,
    upsetBonus,
    extractionChancePct,
    extractedShadow: null,
    totalDamageDealt: 0,
    totalDamageTaken: 0,
    bestMatchCard: playerHand[0] ?? null,
    bestMatchDamage: -1,
    lostCards: [],
    playerGraveyard: [],
    opponentGraveyard: [],
    playedCards: [],
    fromScenario: Boolean(opts?.fromScenario),
    activeScenarioTitle: opts?.activeScenario?.title,
    activeScenarioRuleText: opts?.activeScenario?.hidden_rule_text
  };
}
function resolvePreMatchCoinFlip(state, opts) {
  if (state.phase !== "PRE_MATCH") return state;
  const call = opts?.call ?? "HEADS";
  const coinResult = opts?.coinResult ?? (opts?.forceWinner === "PARTNER" ? call === "HEADS" ? "TAILS" : "HEADS" : call);
  const winner = opts?.forceWinner ?? (call === coinResult ? "PLAYER" : "PARTNER");
  const leaderName = winner === "PLAYER" ? state.playerName : state.partnerName;
  const partnerName = winner === "PLAYER" ? state.partnerName : state.playerName;
  const method = opts?.autoChoose ? "AUTO_CHOOSE" : "COIN_FLIP";
  const base = {
    ...state,
    phase: "PLANNING",
    leaderSide: winner,
    leaderDecision: {
      method,
      winner,
      coinCall: call,
      coinResult,
      summary: opts?.autoChoose ? `Auto-Choose flipped ${coinResult} \u2192 ${leaderName} leads!` : `Called ${call} \xB7 Coin landed ${coinResult} \u2192 ${leaderName} leads!`
    },
    combatLog: [
      `LEADER: ${leaderName} \u2014 COMMANDER \xB7 PARTNER: ${partnerName} \u2014 TACTICIAN`,
      winner === "PLAYER" ? "Assign 3 cards face-down or accept @Kael offer (+1 Resonance)!" : "@Kael commands board \xB7 Offer a card from your hand for +1 Resonance!"
    ]
  };
  return seedAiPartnerTurnAssist(base);
}
function resolveClaimLeadershipClash(state, opts) {
  if (state.phase !== "PRE_MATCH") return state;
  const bothClaim = opts?.bothClaim ?? true;
  if (!bothClaim) {
    return {
      ...state,
      phase: "PLANNING",
      leaderSide: "PLAYER",
      leaderDecision: {
        method: "CLAIM_CLASH",
        winner: "PLAYER",
        summary: `${state.playerName} claimed uncontested Leadership.`
      },
      combatLog: [
        `LEADER: ${state.playerName} \u2014 COMMANDER \xB7 PARTNER: ${state.partnerName} \u2014 TACTICIAN`,
        "Assign 3 cards face-down or accept @Kael offer (+1 Resonance)!"
      ]
    };
  }
  const pCard = [...state.playerHand].sort((a, b) => b.atk + b.def - (a.atk + a.def))[0];
  const kCard = [...state.partnerHand].sort((a, b) => b.atk + b.def - (a.atk + a.def))[0];
  const pScore = (pCard?.atk ?? 0) + (pCard?.def ?? 0);
  const kScore = (kCard?.atk ?? 0) + (kCard?.def ?? 0);
  const winner = pScore >= kScore ? "PLAYER" : "PARTNER";
  const leaderName = winner === "PLAYER" ? state.playerName : state.partnerName;
  const base = {
    ...state,
    phase: "PLANNING",
    leaderSide: winner,
    leaderDecision: {
      method: "CLAIM_CLASH",
      winner,
      playerCard: pCard,
      partnerCard: kCard,
      summary: `1-Card Clash: ${pCard?.name ?? "Vanguard"} (${pScore}) vs ${kCard?.name ?? "Partner"} (${kScore}) \u2192 ${leaderName} leads!`
    },
    combatLog: [
      `CLAIM CLASH: ${leaderName} wins Leadership (${pScore} vs ${kScore})!`,
      winner === "PLAYER" ? "Deploy 3 cards or accept @Kael offer for +1 Tactician Resonance!" : "@Kael leads the board \xB7 Tap a card to OFFER TO LEADER!"
    ]
  };
  return seedAiPartnerTurnAssist(base);
}
function seedAiPartnerTurnAssist(state) {
  if (state.mode !== "2v2" || state.phase !== "PLANNING") return state;
  if (state.leaderSide !== "PLAYER") return state;
  if (state.partnerOffer) return state;
  const openOrWoundedRole = ROLE_SLOTS.find((r) => state.playerSlots[r] === null) ?? ROLE_SLOTS.find((r) => {
    const c = state.playerSlots[r];
    return c !== null && c.currentHp < c.maxHp;
  }) ?? "MAGE";
  const offerCard = state.partnerHand.find(
    (c) => isCardAssignedToSlot(state.playerSlots, c.id) === null && doesCardMatchRole(c, openOrWoundedRole)
  ) ?? state.partnerHand.find((c) => isCardAssignedToSlot(state.playerSlots, c.id) === null);
  if (!offerCard) return state;
  const ping = openOrWoundedRole === "WARRIOR" ? "ALL_IN_WARRIOR" : openOrWoundedRole === "SENTINEL" ? "GUARD_UP" : "MAGE_BUFF";
  return {
    ...state,
    partnerOffer: {
      card: offerCard,
      fromSide: "PARTNER",
      targetRole: openOrWoundedRole,
      accepted: false
    },
    activePings: state.activePings.includes(ping) ? state.activePings : [...state.activePings, ping]
  };
}
function acceptPartnerOffer(state) {
  if (state.mode !== "2v2" || state.phase !== "PLANNING" || !state.partnerOffer) return state;
  const { card, targetRole, accepted } = state.partnerOffer;
  if (accepted) return state;
  const existing = state.playerSlots[targetRole];
  let nextPlayerReserve = state.playerReserve;
  let nextPartnerReserve = state.partnerReserve;
  if (existing && state.playerSlotsLocked[targetRole]) {
    if (existing.ownerSide === "PARTNER") {
      nextPartnerReserve = [...nextPartnerReserve, existing];
    } else {
      nextPlayerReserve = [...nextPlayerReserve, existing];
    }
  }
  const resonantCard = {
    ...card,
    resonanceBonus: 1,
    statusTags: Array.from(/* @__PURE__ */ new Set([...card.statusTags ?? [], "RESONANCE +1"]))
  };
  const nextSlots = {
    ...state.playerSlots,
    [targetRole]: resonantCard
  };
  const nextLocks = {
    ...state.playerSlotsLocked,
    [targetRole]: false
  };
  return {
    ...state,
    playerSlots: nextSlots,
    playerSlotsLocked: nextLocks,
    playerReserve: nextPlayerReserve,
    partnerReserve: nextPartnerReserve,
    partnerOffer: { ...state.partnerOffer, accepted: true },
    resonanceSlotsThisTurn: {
      ...state.resonanceSlotsThisTurn,
      [targetRole]: true
    },
    combatLog: [
      `RESONANCE ACTIVE! Accepted ${card.name} into ${targetRole} (+1 Special)!`,
      ROLE_SLOTS.every((r) => nextSlots[r] !== null) ? "All 3 sockets armed \u2014 tap LOCK & CLASH!" : `Assign remaining ${ROLE_SLOTS.filter((r) => nextSlots[r] === null).join(" & ")}.`
    ]
  };
}
function isCardAssignedToSlot(slots, cardId) {
  for (const role of ROLE_SLOTS) {
    if (slots[role]?.id === cardId) return role;
  }
  return null;
}
function assignCardToRole(state, cardId, role) {
  if (state.phase !== "PLANNING") return state;
  const isLockedSurvivor = state.playerSlotsLocked[role];
  const card = state.playerHand.find((c) => c.id === cardId) ?? (state.mode === "2v2" ? state.partnerHand.find((c) => c.id === cardId) : void 0);
  if (!card) return state;
  if (card.rarity === "SHADOW") {
    const otherShadowInSlots = ROLE_SLOTS.some(
      (r) => state.playerSlots[r]?.rarity === "SHADOW" && state.playerSlots[r]?.id !== card.id
    );
    const otherShadowPlayed = state.playedCards.some(
      (c) => c.rarity === "SHADOW" && c.id !== card.id
    );
    if (otherShadowInSlots || otherShadowPlayed) {
      return {
        ...state,
        selectedHandCardId: null,
        combatLog: [
          `Shadow wildcard limit reached: only 1 Shadow card may enter each duel.`,
          state.combatLog[1]
        ]
      };
    }
  }
  let nextPlayerReserve = state.playerReserve;
  let nextPartnerReserve = state.partnerReserve;
  const nextLocks = { ...state.playerSlotsLocked };
  const nextSlots = { ...state.playerSlots };
  if (isLockedSurvivor && nextSlots[role]) {
    const replaced = nextSlots[role];
    if (replaced.ownerSide === "PARTNER") {
      nextPartnerReserve = [...nextPartnerReserve, replaced];
    } else {
      nextPlayerReserve = [...nextPlayerReserve, replaced];
    }
    nextLocks[role] = false;
  }
  const prevRole = isCardAssignedToSlot(nextSlots, cardId);
  if (prevRole && !nextLocks[prevRole]) {
    nextSlots[prevRole] = null;
  }
  const isPartnerCard = card.ownerSide === "PARTNER";
  const placedCard = isPartnerCard ? {
    ...card,
    resonanceBonus: 1,
    statusTags: Array.from(/* @__PURE__ */ new Set([...card.statusTags ?? [], "RESONANCE +1"]))
  } : card;
  nextSlots[role] = placedCard;
  const isNativeFit = getNativeRoleSlot(card) === role;
  const isShadowFit = card.rarity === "SHADOW" && !state.playerShadowPerfectFitUsed;
  const fitLabel = isNativeFit || isShadowFit ? "Perfect Fit" : card.rarity === "SHADOW" ? "Wildcard" : "Off-Role";
  return {
    ...state,
    playerSlots: nextSlots,
    playerSlotsLocked: nextLocks,
    playerReserve: nextPlayerReserve,
    partnerReserve: nextPartnerReserve,
    resonanceSlotsThisTurn: isPartnerCard ? { ...state.resonanceSlotsThisTurn, [role]: true } : state.resonanceSlotsThisTurn,
    selectedHandCardId: null,
    combatLog: [
      isLockedSurvivor ? `Replaced ${role} with ${card.name} (${fitLabel}) face-down.` : `Placed ${card.name} in ${role} (${fitLabel}) face-down.`,
      ROLE_SLOTS.every((r) => nextSlots[r] !== null) ? "All 3 sockets armed \u2014 tap END TURN to clash!" : `Place remaining sockets or press END TURN anytime.`
    ]
  };
}
function unassignRoleSlot(state, role) {
  if (state.phase !== "PLANNING") return state;
  const existing = state.playerSlots[role];
  if (!existing) return state;
  const wasLockedSurvivor = Boolean(state.playerSlotsLocked[role]);
  const nextSlots = {
    ...state.playerSlots,
    [role]: null
  };
  const nextLocks = {
    ...state.playerSlotsLocked,
    [role]: false
  };
  let nextPlayerReserve = state.playerReserve;
  let nextPartnerReserve = state.partnerReserve;
  if (wasLockedSurvivor) {
    if (existing.ownerSide === "PARTNER") {
      nextPartnerReserve = [...nextPartnerReserve, existing];
    } else {
      nextPlayerReserve = [...nextPlayerReserve, existing];
    }
  }
  return {
    ...state,
    playerSlots: nextSlots,
    playerSlotsLocked: nextLocks,
    playerReserve: nextPlayerReserve,
    partnerReserve: nextPartnerReserve,
    selectedHandCardId: wasLockedSurvivor ? null : existing.id,
    combatLog: [
      wasLockedSurvivor ? `Retreated ${existing.name} from ${role} slot to reserve.` : `Removed ${existing.name} from ${role} slot.`,
      "Select another card or press END TURN anytime."
    ]
  };
}
function getEffectiveCardAtk(card) {
  return card.penaltyTag && !card.sourceCardId ? Math.max(1, Math.floor(card.atk * 0.8)) : card.atk;
}
function getEffectiveCardDef(card) {
  return card.penaltyTag && !card.sourceCardId ? Math.max(1, Math.floor(card.def * 0.8)) : card.def;
}
function formatModList(mods) {
  return mods.filter((m) => m.delta !== 0).map((m) => `${m.delta > 0 ? "+" : ""}${m.delta} ${m.label}`).join(", ");
}
function resolveFormationClash(state, opts) {
  if (state.phase !== "REVEAL" || !state.pendingPlayerFormation || !state.pendingOpponentFormation) {
    return state;
  }
  const pForm = state.pendingPlayerFormation;
  const oForm = state.pendingOpponentFormation;
  const registry = opts?.effectRegistry;
  const scenarioMod = state.fromScenario ? opts?.activeScenario ?? null : null;
  const escalationActive = state.turn >= 3;
  const playerAwakened = state.playerHp <= 3;
  const opponentAwakened = state.opponentHp <= 3;
  const mageEscBonus = escalationActive ? 1 : 0;
  let nextPShadowFitUsed = Boolean(state.playerShadowPerfectFitUsed);
  let nextOShadowFitUsed = Boolean(state.opponentShadowPerfectFitUsed);
  const evalSlotFit = (card, role, shadowUsed) => {
    if (!card) return { perfectFit: false, offRole: false, consumedShadowFit: false };
    if (getNativeRoleSlot(card) === role) {
      return { perfectFit: true, offRole: false, consumedShadowFit: false };
    }
    if (card.rarity === "SHADOW") {
      if (!shadowUsed) {
        return { perfectFit: true, offRole: false, consumedShadowFit: true };
      }
      return { perfectFit: false, offRole: false, consumedShadowFit: false };
    }
    return { perfectFit: false, offRole: true, consumedShadowFit: false };
  };
  const pWarFit = evalSlotFit(pForm.WARRIOR, "WARRIOR", nextPShadowFitUsed);
  if (pWarFit.consumedShadowFit) nextPShadowFitUsed = true;
  const pSenFit = evalSlotFit(pForm.SENTINEL, "SENTINEL", nextPShadowFitUsed);
  if (pSenFit.consumedShadowFit) nextPShadowFitUsed = true;
  const pMageFit = evalSlotFit(pForm.MAGE, "MAGE", nextPShadowFitUsed);
  if (pMageFit.consumedShadowFit) nextPShadowFitUsed = true;
  const oWarFit = evalSlotFit(oForm.WARRIOR, "WARRIOR", nextOShadowFitUsed);
  if (oWarFit.consumedShadowFit) nextOShadowFitUsed = true;
  const oSenFit = evalSlotFit(oForm.SENTINEL, "SENTINEL", nextOShadowFitUsed);
  if (oSenFit.consumedShadowFit) nextOShadowFitUsed = true;
  const oMageFit = evalSlotFit(oForm.MAGE, "MAGE", nextOShadowFitUsed);
  if (oMageFit.consumedShadowFit) nextOShadowFitUsed = true;
  const warResonance = state.mode === "2v2" && Boolean(state.resonanceSlotsThisTurn.WARRIOR || pForm.WARRIOR?.resonanceBonus) ? 1 : 0;
  const senResonance = state.mode === "2v2" && Boolean(state.resonanceSlotsThisTurn.SENTINEL || pForm.SENTINEL?.resonanceBonus) ? 1 : 0;
  const mageResonance = state.mode === "2v2" && Boolean(state.resonanceSlotsThisTurn.MAGE || pForm.MAGE?.resonanceBonus) ? 1 : 0;
  const resonanceTriggered = warResonance > 0 || senResonance > 0 || mageResonance > 0;
  const pMage = pForm.MAGE;
  const oMage = oForm.MAGE;
  const pfMageBonus = state.perfectFitMageSpecial ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitMageSpecial;
  const pMageFitBonus = pMageFit.perfectFit ? pfMageBonus : 0;
  const oMageFitBonus = oMageFit.perfectFit ? pfMageBonus : 0;
  let pHeal = 0;
  let oHeal = 0;
  let pShieldGrant = 0;
  let oShieldGrant = 0;
  let pWarriorBuff = 0;
  let oWarriorBuff = 0;
  let pSentinelBuff = 0;
  let oSentinelBuff = 0;
  let enemyGuardStolen = false;
  let playerGuardStolen = false;
  let pWarriorEmpowered = false;
  let oWarriorEmpowered = false;
  const triggeredEffects = [];
  if (resonanceTriggered) {
    triggeredEffects.push({
      side: "PLAYER",
      badge: "RESONANCE +1",
      text: `Tactician Partner offer boosted Special (+1)!`,
      tone: "cyan"
    });
  }
  if (pMage && cardHasActiveEffect(pMage)) {
    if (pMage.special === "Heal") {
      pHeal += 2 + mageEscBonus + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: "PLAYER",
        badge: "HEAL",
        text: `+${pHeal} Core HP & +${2 + mageResonance + pMageFitBonus} Card HP`,
        tone: "emerald"
      });
    } else if (pMage.special === "Shield") {
      pSentinelBuff += 2 + mageEscBonus + mageResonance + pMageFitBonus;
      pShieldGrant += 2 + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: "PLAYER",
        badge: "SHIELD",
        text: `+${pSentinelBuff} Guard DEF & +${pShieldGrant} Ward`,
        tone: "cyan"
      });
    } else if (pMage.special === "Drain") {
      pWarriorBuff += 1 + mageEscBonus + mageResonance + pMageFitBonus;
      oWarriorBuff -= 1;
      pHeal += 1 + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: "PLAYER",
        badge: "DRAIN",
        text: `+${1 + mageEscBonus + mageResonance + pMageFitBonus} ATK, -1 foe ATK, +${1 + mageResonance + pMageFitBonus} HP`,
        tone: "violet"
      });
    } else if (pMage.special === "Steal") {
      enemyGuardStolen = true;
      pWarriorBuff += 1 + mageEscBonus + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: "PLAYER",
        badge: "STEAL",
        text: `Stole enemy Guard DEF bonus (+${1 + mageEscBonus + mageResonance + pMageFitBonus} ATK)`,
        tone: "amber"
      });
    } else {
      pWarriorEmpowered = true;
      pWarriorBuff += 2 + mageEscBonus + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: "PLAYER",
        badge: "EMPOWER",
        text: `+${2 + mageEscBonus + mageResonance + pMageFitBonus} Warrior ATK surge`,
        tone: "crimson"
      });
    }
  }
  if (oMage && cardHasActiveEffect(oMage)) {
    if (oMage.special === "Heal") {
      oHeal += 2 + mageEscBonus + oMageFitBonus;
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE HEAL",
        text: `${state.opponentName} restored +${oHeal} HP`,
        tone: "emerald"
      });
    } else if (oMage.special === "Shield") {
      oSentinelBuff += 2 + mageEscBonus + oMageFitBonus;
      oShieldGrant += 2 + oMageFitBonus;
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE SHIELD",
        text: `${state.opponentName} gained +${oSentinelBuff} Guard DEF`,
        tone: "cyan"
      });
    } else if (oMage.special === "Drain") {
      oWarriorBuff += 1 + mageEscBonus + oMageFitBonus;
      pWarriorBuff -= 1;
      oHeal += 1 + oMageFitBonus;
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE DRAIN",
        text: `Siphoned -1 ATK & +${1 + oMageFitBonus} HP`,
        tone: "violet"
      });
    } else if (oMage.special === "Steal") {
      playerGuardStolen = true;
      oWarriorBuff += 1 + mageEscBonus + oMageFitBonus;
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE STEAL",
        text: `Stripped player Guard DEF bonus`,
        tone: "amber"
      });
    } else {
      oWarriorEmpowered = true;
      oWarriorBuff += 2 + mageEscBonus + oMageFitBonus;
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE EMPOWER",
        text: `+${2 + mageEscBonus + oMageFitBonus} foe Warrior ATK`,
        tone: "crimson"
      });
    }
  }
  let pCustomPiercePct = null;
  let oCustomPiercePct = null;
  let pCustomCardHeal = 0;
  let oCustomCardHeal = 0;
  let pOnDeathAtkShard = 0;
  let oOnDeathAtkShard = 0;
  let pMythicRecoil = 0;
  let oMythicRecoil = 0;
  if (scenarioMod) {
    if (scenarioMod.warriorAtkDelta) {
      pWarriorBuff += scenarioMod.warriorAtkDelta;
    }
    if (scenarioMod.sentinelDefDelta) {
      pSentinelBuff += scenarioMod.sentinelDefDelta;
    }
    if (scenarioMod.mageBoostMultiplier && scenarioMod.mageBoostMultiplier > 1) {
      const mult = Math.min(2, scenarioMod.mageBoostMultiplier);
      pWarriorBuff = Math.round(pWarriorBuff * mult);
      pSentinelBuff = Math.round(pSentinelBuff * mult);
      pHeal = Math.round(pHeal * mult);
    }
    if (scenarioMod.shadowEscalationDelta && (escalationActive || [pForm.WARRIOR, pForm.SENTINEL, pForm.MAGE].some((c) => c?.rarity === "SHADOW"))) {
      pWarriorBuff += scenarioMod.shadowEscalationDelta;
    }
    triggeredEffects.push({
      side: "PLAYER",
      badge: "SCENARIO",
      text: `${scenarioMod.title}: ${scenarioMod.hidden_rule_text}`,
      tone: "amber"
    });
  }
  const applyRegistryEffectForSide = (card, side) => {
    if (!card.effectId || !registry) return;
    const eff = registry[card.effectId];
    if (!eff || !eff.enabled) return;
    if (eff.trigger_phase !== "PHASE_1_AUTO_CLASH" && eff.trigger_phase !== "PHASE_2_FLEX" && eff.trigger_phase !== "POST_CLASH" && eff.trigger_phase !== "ON_DEATH") {
      return;
    }
    const p = eff.params ?? {};
    const sign = side === "PLAYER" ? 1 : -1;
    if (eff.trigger_phase === "ON_DEATH") {
      const shard = Math.max(0, Math.min(3, Math.round(p.onDeathAtkShard ?? p.atkBoost ?? 1)));
      if (side === "PLAYER") pOnDeathAtkShard += shard;
      else oOnDeathAtkShard += shard;
      return;
    }
    if (p.atkBoost) {
      if (eff.target === "ENEMY") {
        if (side === "PLAYER") oWarriorBuff += p.atkBoost;
        else pWarriorBuff += p.atkBoost;
      } else {
        if (side === "PLAYER") pWarriorBuff += p.atkBoost;
        else oWarriorBuff += p.atkBoost;
      }
    }
    if (p.defBoost) {
      if (eff.target === "ENEMY") {
        if (side === "PLAYER") oSentinelBuff += p.defBoost;
        else pSentinelBuff += p.defBoost;
      } else {
        if (side === "PLAYER") pSentinelBuff += p.defBoost;
        else oSentinelBuff += p.defBoost;
      }
    }
    if (p.shield) {
      if (side === "PLAYER") {
        pSentinelBuff += p.shield;
        pShieldGrant += p.shield;
      } else {
        oSentinelBuff += p.shield;
        oShieldGrant += p.shield;
      }
    }
    if (p.coreHeal) {
      if (side === "PLAYER") pHeal += p.coreHeal;
      else oHeal += p.coreHeal;
    }
    if (p.cardHeal) {
      if (side === "PLAYER") pCustomCardHeal += p.cardHeal;
      else oCustomCardHeal += p.cardHeal;
    }
    if (p.hpDrain) {
      if (side === "PLAYER") {
        pWarriorBuff += p.hpDrain;
        oWarriorBuff -= p.hpDrain;
        pHeal += Math.min(2, p.hpDrain);
      } else {
        oWarriorBuff += p.hpDrain;
        pWarriorBuff -= p.hpDrain;
        oHeal += Math.min(2, p.hpDrain);
      }
    }
    if (p.stealDef) {
      if (side === "PLAYER") {
        oSentinelBuff -= p.stealDef;
        pSentinelBuff += p.stealDef;
      } else {
        pSentinelBuff -= p.stealDef;
        oSentinelBuff += p.stealDef;
      }
    }
    if (p.exposeDef) {
      if (side === "PLAYER") oSentinelBuff -= p.exposeDef;
      else pSentinelBuff -= p.exposeDef;
    }
    if (p.chainBonus && (state.mode === "2v2" || state.turn >= 2)) {
      if (side === "PLAYER") pWarriorBuff += p.chainBonus;
      else oWarriorBuff += p.chainBonus;
    }
    if (p.piercePct && p.piercePct > 0) {
      if (side === "PLAYER") pCustomPiercePct = Math.max(pCustomPiercePct ?? 0, Math.min(75, p.piercePct));
      else oCustomPiercePct = Math.max(oCustomPiercePct ?? 0, Math.min(75, p.piercePct));
    }
    if (p.recoil) {
      if (side === "PLAYER") pMythicRecoil += p.recoil;
      else oMythicRecoil += p.recoil;
    }
    void sign;
    triggeredEffects.push({
      side,
      badge: eff.name.toUpperCase().slice(0, 18),
      text: `${card.name}: ${eff.description_template}`,
      tone: side === "PLAYER" ? "violet" : "amber"
    });
  };
  for (const card of [pForm.WARRIOR, pForm.SENTINEL, pForm.MAGE]) {
    if (card) applyRegistryEffectForSide(card, "PLAYER");
  }
  for (const card of [oForm.WARRIOR, oForm.SENTINEL, oForm.MAGE]) {
    if (card) applyRegistryEffectForSide(card, "OPPONENT");
  }
  for (const card of [pForm.WARRIOR, pForm.SENTINEL, pForm.MAGE]) {
    if (card && (card.rarity === "MYTHIC" || card.rarity === "EPIC")) {
      const pen = card.mythicPenalty ?? "Recoil -1 Core";
      if (pen.includes("Expose")) {
        pSentinelBuff -= 1;
      } else {
        pMythicRecoil += 1;
      }
      triggeredEffects.push({
        side: "PLAYER",
        badge: "MYTHIC TOLL",
        text: `${card.name}: ${pen}`,
        tone: "amber"
      });
    }
  }
  for (const card of [oForm.WARRIOR, oForm.SENTINEL, oForm.MAGE]) {
    if (card && (card.rarity === "MYTHIC" || card.rarity === "EPIC")) {
      const pen = card.mythicPenalty ?? "Recoil -1 Core";
      if (pen.includes("Expose")) {
        oSentinelBuff -= 1;
      } else {
        oMythicRecoil += 1;
      }
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE TOLL",
        text: `${card.name}: ${pen}`,
        tone: "amber"
      });
    }
  }
  const pWar = pForm.WARRIOR;
  const oWar = oForm.WARRIOR;
  const pSen = pForm.SENTINEL;
  const oSen = oForm.SENTINEL;
  const pfWarAtk = state.perfectFitWarriorAtk ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitWarriorAtk;
  const pfSenDef = state.perfectFitSentinelDef ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitSentinelDef;
  const pWarFrozenDelta = pWar?.penaltyTag ? getEffectiveCardAtk(pWar) - pWar.atk : 0;
  const pWarRoleDelta = pWarFit.perfectFit ? pfWarAtk : 0;
  const pWarEscDelta = pWar && escalationActive ? 2 : 0;
  const pWarAwakeDelta = pWar && playerAwakened ? 2 : 0;
  const pWarDoubleDelta = pWar ? (cardHasActiveEffect(pWar) && pWar.special === "Double Attack" ? 2 : 0) + warResonance : 0;
  const pWarEmpowerDelta = pWar && pWarriorEmpowered ? 2 : 0;
  const pWarMods = pWar ? [
    ...pWarFrozenDelta !== 0 ? [{ label: "Frozen", delta: pWarFrozenDelta }] : [],
    ...pWarRoleDelta !== 0 ? [{ label: "Perfect Fit", delta: pWarRoleDelta }] : [],
    ...pWarDoubleDelta !== 0 ? [{ label: cardHasActiveEffect(pWar) && pWar.special === "Double Attack" ? "2x Strike" : "Resonance", delta: pWarDoubleDelta }] : [],
    ...pWarriorBuff !== 0 ? [{ label: "Mage", delta: pWarriorBuff }] : [],
    ...pWarEmpowerDelta !== 0 ? [{ label: "Empower", delta: pWarEmpowerDelta }] : [],
    ...pWarEscDelta !== 0 ? [{ label: "T3 Esc", delta: pWarEscDelta }] : [],
    ...pWarAwakeDelta !== 0 ? [{ label: "Awake", delta: pWarAwakeDelta }] : []
  ] : [];
  const pWarAtk = pWar ? Math.max(1, pWar.atk + pWarMods.reduce((sum, m) => sum + m.delta, 0)) : 0;
  const oWarFrozenDelta = oWar?.penaltyTag ? getEffectiveCardAtk(oWar) - oWar.atk : 0;
  const oWarRoleDelta = oWarFit.perfectFit ? pfWarAtk : 0;
  const oWarEscDelta = oWar && escalationActive ? 2 : 0;
  const oWarAwakeDelta = oWar && opponentAwakened ? 2 : 0;
  const oWarDoubleDelta = oWar && cardHasActiveEffect(oWar) && oWar.special === "Double Attack" ? 2 : 0;
  const oWarEmpowerDelta = oWar && oWarriorEmpowered ? 2 : 0;
  const oWarMods = oWar ? [
    ...oWarFrozenDelta !== 0 ? [{ label: "Frozen", delta: oWarFrozenDelta }] : [],
    ...oWarRoleDelta !== 0 ? [{ label: "Perfect Fit", delta: oWarRoleDelta }] : [],
    ...oWarDoubleDelta !== 0 ? [{ label: "2x Strike", delta: oWarDoubleDelta }] : [],
    ...oWarriorBuff !== 0 ? [{ label: "Mage", delta: oWarriorBuff }] : [],
    ...oWarEmpowerDelta !== 0 ? [{ label: "Empower", delta: oWarEmpowerDelta }] : [],
    ...oWarEscDelta !== 0 ? [{ label: "T3 Esc", delta: oWarEscDelta }] : [],
    ...oWarAwakeDelta !== 0 ? [{ label: "Awake", delta: oWarAwakeDelta }] : []
  ] : [];
  const oWarAtk = oWar ? Math.max(1, oWar.atk + oWarMods.reduce((sum, m) => sum + m.delta, 0)) : 0;
  const pSenFrozenDelta = pSen?.penaltyTag ? getEffectiveCardDef(pSen) - pSen.def : 0;
  const pSenGuardDelta = !playerGuardStolen && pSenFit.perfectFit ? pfSenDef : 0;
  const pSenEscDelta = pSen && escalationActive ? 2 : 0;
  const pSenAwakeDelta = pSen && playerAwakened ? 2 : 0;
  const pSenResDelta = pSen && cardHasActiveEffect(pSen) && pSen.special === "Shield" ? senResonance : 0;
  const pSenMods = pSen ? [
    ...pSenFrozenDelta !== 0 ? [{ label: "Frozen", delta: pSenFrozenDelta }] : [],
    ...pSenGuardDelta !== 0 ? [{ label: "Perfect Fit", delta: pSenGuardDelta }] : [],
    ...pSentinelBuff !== 0 ? [{ label: "Shield", delta: pSentinelBuff }] : [],
    ...pSenResDelta !== 0 ? [{ label: "Resonance", delta: pSenResDelta }] : [],
    ...state.playerShield !== 0 ? [{ label: "Ward", delta: state.playerShield }] : [],
    ...pSenEscDelta !== 0 ? [{ label: "T3 Esc", delta: pSenEscDelta }] : [],
    ...pSenAwakeDelta !== 0 ? [{ label: "Awake", delta: pSenAwakeDelta }] : []
  ] : [];
  const pSenDef = pSen ? Math.max(1, pSen.def + pSenMods.reduce((sum, m) => sum + m.delta, 0)) : 0;
  const oSenFrozenDelta = oSen?.penaltyTag ? getEffectiveCardDef(oSen) - oSen.def : 0;
  const oSenGuardDelta = !enemyGuardStolen && oSenFit.perfectFit ? pfSenDef : 0;
  const oSenEscDelta = oSen && escalationActive ? 2 : 0;
  const oSenAwakeDelta = oSen && opponentAwakened ? 2 : 0;
  const oSenMods = oSen ? [
    ...oSenFrozenDelta !== 0 ? [{ label: "Frozen", delta: oSenFrozenDelta }] : [],
    ...oSenGuardDelta !== 0 ? [{ label: "Perfect Fit", delta: oSenGuardDelta }] : [],
    ...oSentinelBuff !== 0 ? [{ label: "Shield", delta: oSentinelBuff }] : [],
    ...state.opponentShield !== 0 ? [{ label: "Ward", delta: state.opponentShield }] : [],
    ...oSenEscDelta !== 0 ? [{ label: "T3 Esc", delta: oSenEscDelta }] : [],
    ...oSenAwakeDelta !== 0 ? [{ label: "Awake", delta: oSenAwakeDelta }] : []
  ] : [];
  const oSenDef = oSen ? Math.max(1, oSen.def + oSenMods.reduce((sum, m) => sum + m.delta, 0)) : 0;
  const pWarPierces = Boolean(pWar && (cardHasActiveEffect(pWar) && pWar.special === "Pierce" || pCustomPiercePct !== null));
  const oWarPierces = Boolean(oWar && (cardHasActiveEffect(oWar) && oWar.special === "Pierce" || oCustomPiercePct !== null));
  const pPierceKeepRatio = pCustomPiercePct !== null ? Math.max(0.25, 1 - pCustomPiercePct / 100) : 0.4;
  const oPierceKeepRatio = oCustomPiercePct !== null ? Math.max(0.25, 1 - oCustomPiercePct / 100) : 0.4;
  const effectiveOSenDef = oSen ? pWarPierces ? Math.floor(oSenDef * pPierceKeepRatio) : oSenDef : 0;
  const effectivePSenDef = pSen ? oWarPierces ? Math.floor(pSenDef * oPierceKeepRatio) : pSenDef : 0;
  const pPierceIgnored = pWarPierces && oSen ? oSenDef - effectiveOSenDef : 0;
  const oPierceIgnored = oWarPierces && pSen ? pSenDef - effectivePSenDef : 0;
  if (pWarPierces && oSen) {
    triggeredEffects.push({
      side: "PLAYER",
      badge: "PIERCE",
      text: `Ignored ${Math.round((1 - pPierceKeepRatio) * 100)}% Guard DEF (-${pPierceIgnored} DEF)`,
      tone: "crimson"
    });
  }
  if (oWarPierces && pSen) {
    triggeredEffects.push({
      side: "OPPONENT",
      badge: "FOE PIERCE",
      text: `Ignored ${Math.round((1 - oPierceKeepRatio) * 100)}% Player DEF (-${oPierceIgnored} DEF)`,
      tone: "amber"
    });
  }
  const dmgToOppSentinelCard = pWar && oSen ? Math.max(0, pWarAtk - effectiveOSenDef) : 0;
  const dmgToPlayerSentinelCard = oWar && pSen ? Math.max(0, oWarAtk - effectivePSenDef) : 0;
  const oSenAfterHp = oSen ? Math.max(0, oSen.currentHp - dmgToOppSentinelCard) : 0;
  const pSenAfterHp = pSen ? Math.max(0, pSen.currentHp - dmgToPlayerSentinelCard) : 0;
  const oSenFell = oSen ? oSenAfterHp <= 0 : true;
  const pSenFell = pSen ? pSenAfterHp <= 0 : true;
  let pOnDeathCoreBonus = 0;
  let oOnDeathCoreBonus = 0;
  if (pSen && pSenFell && pOnDeathAtkShard > 0) {
    pOnDeathCoreBonus = pOnDeathAtkShard;
    triggeredEffects.push({
      side: "PLAYER",
      badge: "ON-DEATH SHARD",
      text: `Shattered Sentinel released +${pOnDeathAtkShard} ATK shard counter!`,
      tone: "crimson"
    });
  }
  if (oSen && oSenFell && oOnDeathAtkShard > 0) {
    oOnDeathCoreBonus = oOnDeathAtkShard;
    triggeredEffects.push({
      side: "OPPONENT",
      badge: "FOE SHARD",
      text: `Shattered Foe Sentinel released +${oOnDeathAtkShard} shard counter!`,
      tone: "amber"
    });
  }
  const pBreakthroughAmount = pWar && oSenFell ? Math.floor(pWarAtk / 2) : 0;
  const oBreakthroughAmount = oWar && pSenFell ? Math.floor(oWarAtk / 2) : 0;
  const pBreakthroughToMage = pBreakthroughAmount;
  const oBreakthroughToMage = oBreakthroughAmount;
  const pCoreBreakthrough = pWar ? oSenFell ? Math.max(1, Math.floor(pWarAtk / 2)) : dmgToOppSentinelCard >= 4 ? 1 : 0 : 0;
  const oCoreBreakthrough = oWar ? pSenFell ? Math.max(1, Math.floor(oWarAtk / 2)) : dmgToPlayerSentinelCard >= 4 ? 1 : 0 : 0;
  const pWarTakesDmg = pWar && oWar ? Math.max(1, Math.floor(oWarAtk * 0.5) - Math.floor(getEffectiveCardDef(pWar) * 0.5)) : 0;
  const oWarTakesDmg = oWar && pWar ? Math.max(1, Math.floor(pWarAtk * 0.5) - Math.floor(getEffectiveCardDef(oWar) * 0.5)) : 0;
  const pWarAfterHp = pWar ? Math.max(0, pWar.currentHp - pWarTakesDmg) : 0;
  const oWarAfterHp = oWar ? Math.max(0, oWar.currentHp - oWarTakesDmg) : 0;
  const pMagePower = pMage ? getEffectiveCardAtk(pMage) + getEffectiveCardDef(pMage) + pMageFitBonus + mageEscBonus + mageResonance : 0;
  const oMagePower = oMage ? getEffectiveCardAtk(oMage) + getEffectiveCardDef(oMage) + oMageFitBonus + mageEscBonus : 0;
  const dmgToOppMageCard = oMage ? (pMage ? Math.max(1, Math.floor(pMagePower * 0.35)) : 0) + pBreakthroughToMage : 0;
  const dmgToPlayerMageCard = pMage ? (oMage ? Math.max(1, Math.floor(oMagePower * 0.35)) : 0) + oBreakthroughToMage : 0;
  const oMageAfterHp = oMage ? Math.max(0, oMage.currentHp - dmgToOppMageCard) : 0;
  const pMageAfterHp = pMage ? Math.max(0, pMage.currentHp - dmgToPlayerMageCard) : 0;
  const pMageCoreDmg = pMagePower > oMagePower ? 1 : 0;
  const oMageCoreDmg = oMagePower > pMagePower ? 1 : 0;
  const pUnabsorbedMageOverflow = !oMage && pBreakthroughToMage > 0 ? Math.max(1, Math.floor(pBreakthroughToMage / 2)) : 0;
  const oUnabsorbedMageOverflow = !pMage && oBreakthroughToMage > 0 ? Math.max(1, Math.floor(oBreakthroughToMage / 2)) : 0;
  const totalCoreDamageToOpponent = pCoreBreakthrough + pMageCoreDmg + pUnabsorbedMageOverflow + oMythicRecoil + pOnDeathCoreBonus;
  const totalCoreDamageToPlayer = oCoreBreakthrough + oMageCoreDmg + oUnabsorbedMageOverflow + pMythicRecoil + oOnDeathCoreBonus;
  const playerRemainingScore = pWarAfterHp + pSenAfterHp + pMageAfterHp + totalCoreDamageToOpponent * 4;
  const opponentRemainingScore = oWarAfterHp + oSenAfterHp + oMageAfterHp + totalCoreDamageToPlayer * 4;
  const clashWinner = playerRemainingScore > opponentRemainingScore ? "PLAYER" : opponentRemainingScore > playerRemainingScore ? "OPPONENT" : "DRAW";
  const pHealCardBonus = (pMage && cardHasActiveEffect(pMage) && pMage.special === "Heal" ? 2 + mageResonance + pMageFitBonus : 0) + pCustomCardHeal;
  const oHealCardBonus = (oMage && cardHasActiveEffect(oMage) && oMage.special === "Heal" ? 2 + oMageFitBonus : 0) + oCustomCardHeal;
  const buildPostClashCard = (card, role, rawAfterHp, healBonus, side, isExposed) => {
    if (!card) return null;
    const healedHp = rawAfterHp <= 0 ? 0 : Math.min(card.maxHp, rawAfterHp + healBonus);
    const defeated = healedHp <= 0;
    const tags = [];
    if (card.penaltyTag) tags.push(card.penaltyTag);
    if (!defeated) {
      if (healedHp <= 3) tags.push("WOUNDED");
      if (isExposed) tags.push("EXPOSED");
      if (card.resonanceBonus && state.mode === "2v2") tags.push("RESONANCE +1");
      if (role === "WARRIOR") {
        if (side === "PLAYER" && pWarriorEmpowered || side === "OPPONENT" && oWarriorEmpowered) {
          tags.push("EMPOWER +2");
        }
        if (side === "PLAYER" && pMage?.special === "Drain" || side === "OPPONENT" && oMage?.special === "Drain") {
          tags.push("DRAIN +1");
        }
      }
      if (role === "SENTINEL") {
        if (side === "PLAYER" && pShieldGrant > 0) tags.push(`SHIELD +${pShieldGrant}`);
        if (side === "OPPONENT" && oShieldGrant > 0) tags.push(`SHIELD +${oShieldGrant}`);
      }
    }
    return {
      ...card,
      currentHp: healedHp,
      defeated,
      statusTags: tags
    };
  };
  const updatedPlayerCards = {
    WARRIOR: buildPostClashCard(pWar, "WARRIOR", pWarAfterHp, pHealCardBonus, "PLAYER", false),
    SENTINEL: buildPostClashCard(pSen, "SENTINEL", pSenAfterHp, pHealCardBonus, "PLAYER", false),
    MAGE: buildPostClashCard(pMage, "MAGE", pMageAfterHp, pHealCardBonus, "PLAYER", pSenFell)
  };
  const updatedOpponentCards = {
    WARRIOR: buildPostClashCard(oWar, "WARRIOR", oWarAfterHp, oHealCardBonus, "OPPONENT", false),
    SENTINEL: buildPostClashCard(oSen, "SENTINEL", oSenAfterHp, oHealCardBonus, "OPPONENT", false),
    MAGE: buildPostClashCard(oMage, "MAGE", oMageAfterHp, oHealCardBonus, "OPPONENT", oSenFell)
  };
  const playerDefeatedIds = ROLE_SLOTS.filter((r) => Boolean(updatedPlayerCards[r]?.defeated)).map(
    (r) => updatedPlayerCards[r].id
  );
  const opponentDefeatedIds = ROLE_SLOTS.filter((r) => Boolean(updatedOpponentCards[r]?.defeated)).map(
    (r) => updatedOpponentCards[r].id
  );
  const newPlayerGraveEntries = [];
  for (const role of ROLE_SLOTS) {
    const c = updatedPlayerCards[role];
    if (!c || !c.defeated) continue;
    const killer = role === "SENTINEL" ? `${oWar?.name ?? "Foe Vanguard"} (${dmgToPlayerSentinelCard} DMG)` : role === "WARRIOR" ? `${oWar?.name ?? "Foe Vanguard"} (${pWarTakesDmg} DMG)` : pSenFell ? `${oMage?.name ?? oWar?.name ?? "Breakthrough"} + Breakthrough (${dmgToPlayerMageCard} DMG)` : `${oMage?.name ?? "Foe Mage"} (${dmgToPlayerMageCard} DMG)`;
    newPlayerGraveEntries.push({
      card: c,
      role,
      turnLost: state.turn,
      causeOfDeath: `Shattered by ${killer}`
    });
  }
  const newOppGraveEntries = [];
  for (const role of ROLE_SLOTS) {
    const c = updatedOpponentCards[role];
    if (!c || !c.defeated) continue;
    const killer = role === "SENTINEL" ? `${pWar?.name ?? "Player Vanguard"} (${dmgToOppSentinelCard} DMG)` : role === "WARRIOR" ? `${pWar?.name ?? "Player Vanguard"} (${oWarTakesDmg} DMG)` : oSenFell ? `${pMage?.name ?? pWar?.name ?? "Breakthrough"} + Breakthrough (${dmgToOppMageCard} DMG)` : `${pMage?.name ?? "Player Mage"} (${dmgToOppMageCard} DMG)`;
    newOppGraveEntries.push({
      card: c,
      role,
      turnLost: state.turn,
      causeOfDeath: `Shattered by ${killer}`
    });
  }
  const nextPlayerSlots = {
    WARRIOR: updatedPlayerCards.WARRIOR && !updatedPlayerCards.WARRIOR.defeated ? updatedPlayerCards.WARRIOR : null,
    SENTINEL: updatedPlayerCards.SENTINEL && !updatedPlayerCards.SENTINEL.defeated ? updatedPlayerCards.SENTINEL : null,
    MAGE: updatedPlayerCards.MAGE && !updatedPlayerCards.MAGE.defeated ? updatedPlayerCards.MAGE : null
  };
  const nextOppSlots = {
    WARRIOR: updatedOpponentCards.WARRIOR && !updatedOpponentCards.WARRIOR.defeated ? updatedOpponentCards.WARRIOR : null,
    SENTINEL: updatedOpponentCards.SENTINEL && !updatedOpponentCards.SENTINEL.defeated ? updatedOpponentCards.SENTINEL : null,
    MAGE: updatedOpponentCards.MAGE && !updatedOpponentCards.MAGE.defeated ? updatedOpponentCards.MAGE : null
  };
  const nextPlayerHp = Math.min(
    state.playerMaxHp,
    Math.max(0, state.playerHp - totalCoreDamageToPlayer + pHeal)
  );
  const nextOpponentHp = Math.min(
    state.opponentMaxHp,
    Math.max(0, state.opponentHp - totalCoreDamageToOpponent + oHeal)
  );
  const pWarModStr = formatModList(pWarMods);
  const oSenModStr = formatModList(oSenMods);
  const pFormulaLine = pWar ? oSen ? `WARRIOR: ${pWar.atk} Base${pWarModStr ? ` (${pWarModStr})` : ""} = ${pWarAtk} ATK vs SENTINEL: ${oSen.def} Base${oSenModStr ? ` (${oSenModStr})` : ""} = ${oSenDef}${pPierceIgnored > 0 ? ` [Pierce Eff ${effectiveOSenDef}]` : ""} \u2192 ${dmgToOppSentinelCard} DMG${pCoreBreakthrough > 0 ? ` \xB7 -${pCoreBreakthrough} Core` : ""}` : `WARRIOR: ${pWarAtk} ATK vs OPEN GUARD \u2192 Direct Breakthrough -${pCoreBreakthrough} Core` : "WARRIOR: Empty Slot (0 ATK)";
  const oWarModStr = formatModList(oWarMods);
  const pSenModStr = formatModList(pSenMods);
  const oFormulaLine = oWar ? pSen ? `FOE WARRIOR: ${oWar.atk} Base${oWarModStr ? ` (${oWarModStr})` : ""} = ${oWarAtk} ATK vs SENTINEL: ${pSen.def} Base${pSenModStr ? ` (${pSenModStr})` : ""} = ${pSenDef}${oPierceIgnored > 0 ? ` [Pierce Eff ${effectivePSenDef}]` : ""} \u2192 ${dmgToPlayerSentinelCard} DMG${oCoreBreakthrough > 0 ? ` \xB7 -${oCoreBreakthrough} Core` : ""}` : `FOE WARRIOR: ${oWarAtk} ATK vs OPEN GUARD \u2192 Direct Breakthrough -${oCoreBreakthrough} Core` : "FOE WARRIOR: Empty Slot (0 ATK)";
  const playerWarriorVsOppSentinel = {
    attackerSide: "PLAYER",
    attackerName: pWar?.name ?? "Open Slot",
    baseAtk: pWar?.atk ?? 0,
    atkModifiers: pWarMods,
    finalAtk: pWarAtk,
    defenderName: oSen?.name ?? "Open Slot",
    baseDef: oSen?.def ?? 0,
    defModifiers: oSenMods,
    finalDef: oSenDef,
    effectiveDef: effectiveOSenDef,
    pierceIgnoredDef: pPierceIgnored,
    damageToSentinel: dmgToOppSentinelCard,
    sentinelHpBefore: oSen?.currentHp ?? 0,
    sentinelHpAfter: updatedOpponentCards.SENTINEL?.currentHp ?? 0,
    sentinelShattered: Boolean(oSen && oSenFell),
    breakthroughToMage: pBreakthroughToMage,
    breakthroughToCore: pCoreBreakthrough,
    formulaLine: pFormulaLine
  };
  const oppWarriorVsPlayerSentinel = {
    attackerSide: "OPPONENT",
    attackerName: oWar?.name ?? "Open Slot",
    baseAtk: oWar?.atk ?? 0,
    atkModifiers: oWarMods,
    finalAtk: oWarAtk,
    defenderName: pSen?.name ?? "Open Slot",
    baseDef: pSen?.def ?? 0,
    defModifiers: pSenMods,
    finalDef: pSenDef,
    effectiveDef: effectivePSenDef,
    pierceIgnoredDef: oPierceIgnored,
    damageToSentinel: dmgToPlayerSentinelCard,
    sentinelHpBefore: pSen?.currentHp ?? 0,
    sentinelHpAfter: updatedPlayerCards.SENTINEL?.currentHp ?? 0,
    sentinelShattered: Boolean(pSen && pSenFell),
    breakthroughToMage: oBreakthroughToMage,
    breakthroughToCore: oCoreBreakthrough,
    formulaLine: oFormulaLine
  };
  const mageBreakdown = {
    playerMageName: pMage?.name ?? "Open Slot",
    playerSpecial: pMage?.special ?? "Heal",
    playerPower: pMagePower,
    oppMageName: oMage?.name ?? "Open Slot",
    oppSpecial: oMage?.special ?? "Heal",
    oppPower: oMagePower,
    damageToOppMage: dmgToOppMageCard,
    damageToPlayerMage: dmgToPlayerMageCard,
    summaryLine: `MAGE: ${pMage ? pMage.special.toUpperCase() : "EMPTY"} (${pMagePower} PWR) vs ${oMage ? oMage.special.toUpperCase() : "EMPTY"} (${oMagePower} PWR) \u2192 -${dmgToOppMageCard} / -${dmgToPlayerMageCard} HP`
  };
  const roles = {
    WARRIOR: {
      role: "WARRIOR",
      playerCard: updatedPlayerCards.WARRIOR,
      opponentCard: updatedOpponentCards.WARRIOR,
      playerPower: pWarAtk,
      opponentPower: oWarAtk,
      damageToOpponentCard: dmgToOppSentinelCard,
      damageToPlayerCard: dmgToPlayerSentinelCard,
      opponentCardDefeated: Boolean(updatedOpponentCards.WARRIOR?.defeated),
      playerCardDefeated: Boolean(updatedPlayerCards.WARRIOR?.defeated),
      coreDamageToOpponent: pCoreBreakthrough,
      coreDamageToPlayer: oCoreBreakthrough,
      effectLabel: !pWar ? "OPEN SLOT" : pWar.special === "Pierce" ? "PIERCE STRIKE" : `${pWarAtk} ATK CLASH`
    },
    SENTINEL: {
      role: "SENTINEL",
      playerCard: updatedPlayerCards.SENTINEL,
      opponentCard: updatedOpponentCards.SENTINEL,
      playerPower: pSenDef,
      opponentPower: oSenDef,
      damageToOpponentCard: dmgToOppSentinelCard,
      damageToPlayerCard: dmgToPlayerSentinelCard,
      opponentCardDefeated: Boolean(oSen && oSenFell),
      playerCardDefeated: Boolean(pSen && pSenFell),
      coreDamageToOpponent: 0,
      coreDamageToPlayer: 0,
      effectLabel: !pSen ? "OPEN GUARD" : enemyGuardStolen ? "GUARD SIPHONED" : pSenFell ? "WARD SHATTERED" : `${pSenDef} GUARD`
    },
    MAGE: {
      role: "MAGE",
      playerCard: updatedPlayerCards.MAGE,
      opponentCard: updatedOpponentCards.MAGE,
      playerPower: pMagePower,
      opponentPower: oMagePower,
      damageToOpponentCard: dmgToOppMageCard,
      damageToPlayerCard: dmgToPlayerMageCard,
      opponentCardDefeated: Boolean(updatedOpponentCards.MAGE?.defeated),
      playerCardDefeated: Boolean(updatedPlayerCards.MAGE?.defeated),
      coreDamageToOpponent: pMageCoreDmg + pUnabsorbedMageOverflow,
      coreDamageToPlayer: oMageCoreDmg + oUnabsorbedMageOverflow,
      effectLabel: !pMage ? "OPEN SLOT" : pMage.special === "Heal" ? `+${pHeal} HEAL` : pMage.special === "Steal" ? "STEAL GUARD" : pWarriorEmpowered ? "2x EMPOWER" : `${pMage.special.toUpperCase()}`
    }
  };
  const newlyLost = newPlayerGraveEntries.map((g) => g.card);
  const deployedList = [
    updatedPlayerCards.WARRIOR,
    updatedPlayerCards.SENTINEL,
    updatedPlayerCards.MAGE
  ].filter((c) => c !== null);
  const mergedPlayed = [...state.playedCards];
  for (const card of deployedList) {
    const idx = mergedPlayed.findIndex((p) => p.id === card.id);
    if (idx >= 0) mergedPlayed[idx] = card;
    else mergedPlayed.push(card);
  }
  const nextBestDmg = totalCoreDamageToOpponent >= state.bestMatchDamage ? totalCoreDamageToOpponent : state.bestMatchDamage;
  const nextBestCard = totalCoreDamageToOpponent >= state.bestMatchDamage && updatedPlayerCards.WARRIOR ? updatedPlayerCards.WARRIOR : state.bestMatchCard;
  const line1 = pFormulaLine;
  const line2 = clashWinner === "PLAYER" ? `Survivors hold board! ${newOppGraveEntries.length > 0 ? `${state.opponentName} lost ${newOppGraveEntries.length} card(s).` : `${state.opponentName} took -${totalCoreDamageToOpponent} Core HP.`}` : clashWinner === "OPPONENT" ? `Formation battered (${newPlayerGraveEntries.length} shattered to Graveyard). Took -${totalCoreDamageToPlayer} Core.` : `Deadlocked Clash! Surviving cards remain on board.`;
  const prePlayerFormation = {
    WARRIOR: pWar ? { ...pWar } : null,
    SENTINEL: pSen ? { ...pSen } : null,
    MAGE: pMage ? { ...pMage } : null
  };
  const preOpponentFormation = {
    WARRIOR: oWar ? { ...oWar } : null,
    SENTINEL: oSen ? { ...oSen } : null,
    MAGE: oMage ? { ...oMage } : null
  };
  const buildMageBuffAction = (side, mageCard, warBuff, senBuff, healAmt) => {
    if (!mageCard) {
      return {
        side,
        targetRole: "WARRIOR",
        buffKind: "EMPOWER",
        amount: 0,
        plaqueText: ""
      };
    }
    if (mageCard.special === "Shield" || mageCard.special === "Heal") {
      const amt2 = Math.max(2, senBuff || healAmt || 2);
      return {
        side,
        targetRole: "SENTINEL",
        buffKind: "SHIELD",
        amount: amt2,
        plaqueText: `SHIELD +${amt2} DEF`
      };
    }
    const amt = Math.max(2, Math.abs(warBuff) || 2);
    return {
      side,
      targetRole: "WARRIOR",
      buffKind: "EMPOWER",
      amount: amt,
      plaqueText: `EMPOWER +${amt} ATK`
    };
  };
  const summary = {
    turn: state.turn,
    prePlayerFormation,
    preOpponentFormation,
    prePlayerCoreHp: state.playerHp,
    preOpponentCoreHp: state.opponentHp,
    playerMageBuff: buildMageBuffAction("PLAYER", pMage, pWarriorBuff, pSentinelBuff, pHeal),
    opponentMageBuff: buildMageBuffAction("OPPONENT", oMage, oWarriorBuff, oSentinelBuff, oHeal),
    playerFormation: updatedPlayerCards,
    opponentFormation: updatedOpponentCards,
    roles,
    playerWarriorVsOppSentinel,
    oppWarriorVsPlayerSentinel,
    mageBreakdown,
    triggeredEffects,
    clashWinner,
    totalCoreDamageToOpponent,
    totalCoreDamageToPlayer,
    playerHeal: pHeal,
    opponentHeal: oHeal,
    playerShieldGranted: pShieldGrant,
    opponentShieldGranted: oShieldGrant,
    warriorEmpowered: pWarriorEmpowered,
    enemyShieldStolen: enemyGuardStolen,
    escalationActive,
    playerAwakened,
    opponentAwakened,
    resonanceTriggered,
    playerDefeatedIds,
    opponentDefeatedIds,
    logLines: [line1, line2]
  };
  return {
    ...state,
    phase: "CLASH_RESOLVE",
    playerShadowPerfectFitUsed: nextPShadowFitUsed,
    opponentShadowPerfectFitUsed: nextOShadowFitUsed,
    playerHp: nextPlayerHp,
    opponentHp: nextOpponentHp,
    playerShield: pShieldGrant,
    opponentShield: oShieldGrant,
    playerSlots: nextPlayerSlots,
    opponentSlots: nextOppSlots,
    lastClash: summary,
    combatLog: [line1, line2],
    totalDamageDealt: state.totalDamageDealt + totalCoreDamageToOpponent,
    totalDamageTaken: state.totalDamageTaken + totalCoreDamageToPlayer,
    bestMatchCard: nextBestCard,
    bestMatchDamage: nextBestDmg,
    lostCards: [...state.lostCards, ...newlyLost],
    playerGraveyard: [...state.playerGraveyard, ...newPlayerGraveEntries],
    opponentGraveyard: [...state.opponentGraveyard, ...newOppGraveEntries],
    playedCards: mergedPlayed
  };
}
function advanceAfterClash(state, opts) {
  if (state.phase !== "CLASH_RESOLVE") return state;
  const koReached = state.playerHp <= 0 || state.opponentHp <= 0;
  const maxTurnsReached = !state.unlimitedTurns && state.turn >= state.maxTurns;
  const emptySlotsNeeded = ROLE_SLOTS.filter((r) => state.playerSlots[r] === null).length;
  const totalAvailableToTeam = state.playerHand.length + state.playerReserve.length + (state.mode === "2v2" ? state.partnerHand.length + state.partnerReserve.length : 0);
  const insufficientCards = !state.unlimitedTurns && totalAvailableToTeam < emptySlotsNeeded;
  if (koReached || maxTurnsReached || insufficientCards) {
    const isDraw = !insufficientCards && (state.playerHp <= 0 && state.opponentHp <= 0 || state.playerHp > 0 && state.playerHp === state.opponentHp);
    const playerWon = !isDraw && (state.opponentHp <= 0 || state.playerHp > 0 && !insufficientCards && state.playerHp > state.opponentHp);
    const is2v2 = state.mode === "2v2";
    const coresReward = isDraw ? 20 : is2v2 ? playerWon ? 70 : 18 : playerWon ? 60 : 12;
    const mvpBonusCores = is2v2 && playerWon ? 10 : 0;
    const rpCalc = calculateRpChange({
      won: playerWon,
      isDraw,
      playerRank: state.playerRank,
      opponentRank: state.opponentRank,
      winStreak: state.playerWinStreak,
      is2v2
    });
    const rpReward = rpCalc.rpDelta;
    const echoEquipped = opts?.sovereignsEchoEquipped ?? (opts?.shadowMonarchLevel ?? 0) > 0;
    const existingSourceSet = new Set(opts?.existingShadowSourceIds ?? []);
    const eligibleDestroyed = state.opponentGraveyard.filter(
      (entry) => entry.card.rarity !== "SHADOW" && entry.card.shadowExtractable !== false && !existingSourceSet.has(entry.card.id)
    );
    const pickSeed = typeof opts?.randomRoll === "number" ? Math.max(0, Math.min(0.9999, opts.randomRoll)) : Math.random();
    const defeatedFoe = eligibleDestroyed.length > 0 ? eligibleDestroyed[Math.floor(pickSeed * eligibleDestroyed.length)].card : null;
    let extractBoostFromRegistry = 0;
    if (opts?.effectRegistry) {
      for (const c of state.playedCards) {
        if (c.effectId && opts.effectRegistry[c.effectId]?.enabled) {
          const eff = opts.effectRegistry[c.effectId];
          if (eff.trigger_phase === "ON_EXTRACT" && eff.params?.extractionBoost) {
            extractBoostFromRegistry += eff.params.extractionBoost;
          }
        }
      }
    }
    const scenarioExtractBonus = state.fromScenario ? opts?.activeScenario?.extractionChanceBonus ?? 0 : 0;
    const extractionChancePct = echoEquipped ? defeatedFoe ? 100 : 0 : Math.min(
      95,
      calculateShadowExtractionChance({
        upsetBonus: rpCalc.upsetBonus,
        shadowMonarchLevel: opts?.shadowMonarchLevel ?? 0,
        turn: state.turn
      }) + extractBoostFromRegistry + scenarioExtractBonus
    );
    const extractedShadow = playerWon && echoEquipped && defeatedFoe ? {
      id: `shadow-${defeatedFoe.id}`,
      sourceCardId: defeatedFoe.id,
      artSourceName: defeatedFoe.artSourceName ?? defeatedFoe.name,
      name: defeatedFoe.name.startsWith("Shadow ") ? defeatedFoe.name : `Shadow ${defeatedFoe.name}`,
      rarity: "SHADOW",
      cost: 3,
      power: `ATK ${Math.max(1, Math.floor(defeatedFoe.atk * 0.8))}`,
      atk: Math.max(1, Math.floor(defeatedFoe.atk * 0.8)),
      def: Math.max(1, Math.floor(defeatedFoe.def * 0.8)),
      hp: Math.max(1, Math.floor(defeatedFoe.maxHp * 0.8)),
      special: defeatedFoe.special,
      penaltyTag: "FROZEN -20%",
      upgradeLevel: 0,
      equipped: false
    } : null;
    return {
      ...state,
      phase: "DUEL_END",
      winner: isDraw ? "DRAW" : playerWon ? "PLAYER" : "OPPONENT",
      coresReward,
      rpReward,
      rpBreakdown: {
        baseDelta: rpCalc.baseDelta,
        upsetBonus: rpCalc.upsetBonus,
        streakBonus: rpCalc.streakBonus,
        teamBonus: rpCalc.teamBonus
      },
      mvpBonusCores,
      upsetBonus: rpCalc.upsetBonus,
      extractionChancePct,
      extractedShadow,
      combatLog: [
        isDraw ? `DRAW \xB7 Even stalemate vs ${state.opponentName}. 0 RP` : playerWon ? is2v2 ? `2v2 VICTORY \xB7 ${state.playerName} & ${state.partnerName} win! +${rpReward} RP (+${mvpBonusCores} MVP Cores)` : `VICTORY \xB7 ${state.playerName} defeated ${state.opponentName}! +${rpReward} RP \xB7 +${coresReward} Cores` : `DEFEAT \xB7 ${state.opponentName} broke the formation (${rpReward} RP).`,
        playerWon ? extractedShadow ? `Sovereign's Echo ready: extract ${defeatedFoe.name} (-20% Frozen)` : echoEquipped ? "No unextracted enemy card destroyed this duel." : "Equip Sovereign's Echo in Passive Skills to extract defeated foes." : "Retreat & reinforce your Shadow Arsenal."
      ]
    };
  }
  let sourcePlayerReserve = [...state.playerReserve];
  if (state.unlimitedTurns && state.playerHand.length + sourcePlayerReserve.length < 3 && state.playerGraveyard.length > 0) {
    const recycled = state.playerGraveyard.map((g) => ({
      ...g.card,
      currentHp: g.card.maxHp,
      defeated: false
    }));
    sourcePlayerReserve = [...sourcePlayerReserve, ...recycled];
  }
  let sourceOpponentPool = [...state.opponentPool];
  if (state.unlimitedTurns && sourceOpponentPool.length < 3 && state.opponentGraveyard.length > 0) {
    const recycledOpp = state.opponentGraveyard.map((g) => ({
      ...g.card,
      currentHp: g.card.maxHp,
      defeated: false
    }));
    sourceOpponentPool = [...sourceOpponentPool, ...recycledOpp];
  }
  const playerNeed = Math.max(0, ACTIVE_HAND_LIMIT - state.playerHand.length);
  const playerDrawn = sourcePlayerReserve.slice(0, playerNeed);
  const nextPlayerReserve = sourcePlayerReserve.slice(playerNeed);
  const nextHand = [...state.playerHand, ...playerDrawn].slice(0, ACTIVE_HAND_LIMIT);
  const partnerNeed = state.mode === "2v2" ? Math.max(0, ACTIVE_HAND_LIMIT - state.partnerHand.length) : 0;
  const partnerDrawn = state.partnerReserve.slice(0, partnerNeed);
  const nextPartnerReserve = state.partnerReserve.slice(partnerNeed);
  const nextPartnerHand = [...state.partnerHand, ...partnerDrawn].slice(0, ACTIVE_HAND_LIMIT);
  const nextTurn = state.turn + 1;
  const nextPlayerLocks = {
    WARRIOR: state.playerSlots.WARRIOR !== null,
    SENTINEL: state.playerSlots.SENTINEL !== null,
    MAGE: state.playerSlots.MAGE !== null
  };
  const nextOppLocks = {
    WARRIOR: state.opponentSlots.WARRIOR !== null,
    SENTINEL: state.opponentSlots.SENTINEL !== null,
    MAGE: state.opponentSlots.MAGE !== null
  };
  const openSlots = ROLE_SLOTS.filter((r) => state.playerSlots[r] === null);
  const enableSwapAfterTurn2 = state.mode === "2v2" && nextTurn >= 3 && !state.leaderSwappedAfterTurn2;
  const nextState = {
    ...state,
    turn: nextTurn,
    phase: "PLANNING",
    canSwapLeader: enableSwapAfterTurn2,
    playerHand: nextHand,
    playerReserve: nextPlayerReserve,
    partnerHand: nextPartnerHand,
    partnerReserve: nextPartnerReserve,
    opponentPool: sourceOpponentPool,
    partnerOffer: null,
    activePings: [],
    resonanceSlotsThisTurn: {},
    playerSlotsLocked: nextPlayerLocks,
    opponentSlotsLocked: nextOppLocks,
    selectedHandCardId: null,
    pendingPlayerFormation: null,
    pendingOpponentFormation: null,
    combatLog: [
      nextTurn === 3 ? state.mode === "2v2" ? `TURN 3 ESCALATION \xB7 SWAP LEADER UNLOCKED (+2 WAR \xB7 +1 MAG \xB7 +2 SEN)` : `TURN 3 ESCALATION \xB7 WARRIOR +2 ATK \xB7 MAGE +1 BUFF \xB7 SENTINEL +2 DEF` : openSlots.length > 0 ? `Fill destroyed slot(s): ${openSlots.join(", ")}` : `Survivors hold! Tap LOCK & CLASH or swap wounded`,
      state.playerHp <= 3 ? `AWAKENING ACTIVE! +2 ATK / +2 DEF surge on ${state.playerName}.` : state.lastClash?.logLines[0] ?? "Surviving cards stay on the board."
    ]
  };
  return seedAiPartnerTurnAssist(nextState);
}
function getPlayerSkillMonarchLevel(player) {
  const equipped = player.equippedSkillIds ?? [];
  if (equipped.includes("sovereigns-echo")) {
    return player.skillLevels?.["sovereigns-echo"] ?? 1;
  }
  if (equipped.includes("shadow-monarch")) {
    return player.skillLevels?.["shadow-monarch"] ?? 1;
  }
  return 0;
}
function hasSovereignsEchoEquipped(player) {
  const equipped = player.equippedSkillIds ?? [];
  return equipped.includes("sovereigns-echo") || equipped.includes("shadow-monarch");
}

// src/gameCore.ts
function fnv1a32(input, seedOffset = 2166136261) {
  let hash = seedOffset >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}
function deterministicDigestHex(input) {
  const h1 = fnv1a32(input, 2166136261).toString(16).padStart(8, "0");
  const h2 = fnv1a32(`s2:${input}`, 2654435769).toString(16).padStart(8, "0");
  const h3 = fnv1a32(`s3:${input}`, 2246822507).toString(16).padStart(8, "0");
  const h4 = fnv1a32(`s4:${input}`, 3266489909).toString(16).padStart(8, "0");
  return `${h1}${h2}${h3}${h4}`;
}
function canonicalStringify(value) {
  if (value === null || value === void 0) return "null";
  if (typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(",")}]`;
  }
  const record = value;
  const keys = Object.keys(record).sort();
  const entries = keys.filter((k) => record[k] !== void 0).map((k) => `${JSON.stringify(k)}:${canonicalStringify(record[k])}`);
  return `{${entries.join(",")}}`;
}
function createSeededRng(seed, nonce, step = 0) {
  let state = fnv1a32(`${seed}:${nonce}:${step}`, 1831565813) || 439041101;
  const next = () => {
    state = state + 1831565813 >>> 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const nextInt = (maxExclusive) => {
    if (maxExclusive <= 1) return 0;
    return Math.floor(next() * maxExclusive);
  };
  const pick = (items) => {
    return items[nextInt(items.length)];
  };
  const shuffle = (items) => {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = nextInt(i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };
  return { next, nextInt, pick, shuffle };
}
function createBattleStateFromPlayer(opts) {
  return createInitialColiseumState(opts.deck, {
    shadowMonarchLevel: opts.shadowMonarchLevel,
    mode: opts.mode,
    playerName: opts.playerName,
    playerRank: opts.playerRank,
    playerWinStreak: opts.playerWinStreak,
    isFinalTrial: opts.isFinalTrial,
    fromScenario: opts.fromScenario,
    customOpponentPool: opts.customOpponentPool,
    activeScenario: opts.activeScenario,
    maxTurns: opts.maxTurns,
    unlimitedTurns: opts.unlimitedTurns,
    balanceConfig: opts.balanceConfig
  });
}
function resolveSeededPreMatchLeader(state, seed, nonce, opts) {
  if (state.phase !== "PRE_MATCH") return state;
  if (opts.method === "CLAIM_CLASH") {
    return resolveClaimLeadershipClash(state, { bothClaim: true });
  }
  const rng = createSeededRng(seed, nonce, 10);
  const coinResult = rng.next() < 0.5 ? "HEADS" : "TAILS";
  if (opts.method === "AUTO_CHOOSE") {
    const forceWinner = rng.next() < 0.5 ? "PLAYER" : "PARTNER";
    return resolvePreMatchCoinFlip(state, {
      call: opts.call ?? "HEADS",
      coinResult,
      autoChoose: true,
      forceWinner
    });
  }
  return resolvePreMatchCoinFlip(state, {
    call: opts.call ?? "HEADS",
    coinResult,
    autoChoose: false
  });
}
function autoAssignTimeoutFormation(state, seed, nonce) {
  if (state.phase !== "PLANNING") return state;
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 7);
  let working = state;
  if (working.mode === "2v2" && working.partnerOffer && !working.partnerOffer.accepted) {
    const targetRole = working.partnerOffer.targetRole;
    if (working.playerSlots[targetRole] === null) {
      working = acceptPartnerOffer(working);
    }
  }
  for (const role of ROLE_SLOTS) {
    if (working.playerSlots[role]) continue;
    const playerAvail = working.playerHand.filter(
      (c) => isCardAssignedToSlot(working.playerSlots, c.id) === null
    );
    const partnerAvail = working.mode === "2v2" ? working.partnerHand.filter((c) => isCardAssignedToSlot(working.playerSlots, c.id) === null) : [];
    const primaryPool = working.mode === "2v2" && working.leaderSide === "PARTNER" ? [...partnerAvail, ...playerAvail] : [...playerAvail, ...partnerAvail];
    if (primaryPool.length === 0) continue;
    const roleMatches = primaryPool.filter((c) => doesCardMatchRole(c, role));
    const candidates = roleMatches.length > 0 ? roleMatches : primaryPool;
    const picked = rng.pick(candidates);
    working = assignCardToRole(working, picked.id, role);
  }
  return working;
}
function chooseSeededOpponentFormation(state, seed, nonce) {
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 31);
  const lockedSurvivors = state.opponentSlots;
  const alivePool = state.opponentPool.filter((c) => !c.defeated && c.currentHp > 0);
  const sourcePool = alivePool.length >= 3 ? alivePool : [...alivePool, ...state.opponentPool];
  const shuffled = rng.shuffle(sourcePool);
  const used = /* @__PURE__ */ new Set();
  for (const role of ROLE_SLOTS) {
    if (state.opponentSlotsLocked[role] && lockedSurvivors[role]) {
      used.add(lockedSurvivors[role].id);
    }
  }
  const pickForRole = (role) => {
    if (state.opponentSlotsLocked[role] && lockedSurvivors[role]) {
      return lockedSurvivors[role];
    }
    const exact = shuffled.find((c) => !used.has(c.id) && doesCardMatchRole(c, role));
    const fallback = shuffled.find((c) => !used.has(c.id)) ?? sourcePool[0];
    const picked = exact ?? fallback;
    used.add(picked.id);
    return picked;
  };
  return {
    WARRIOR: pickForRole("WARRIOR"),
    SENTINEL: pickForRole("SENTINEL"),
    MAGE: pickForRole("MAGE")
  };
}
function selectAiFormationWithProfile(opts) {
  const { state, profile, metaCardWeights = {}, seed, nonce } = opts;
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 53);
  const alivePool = state.opponentPool.filter((c) => !c.defeated && c.currentHp > 0);
  const sourcePool = alivePool.length >= 3 ? alivePool : [...alivePool, ...state.opponentPool];
  const used = /* @__PURE__ */ new Set();
  const locked = state.opponentSlots;
  for (const role of ROLE_SLOTS) {
    if (state.opponentSlotsLocked[role] && locked[role]) {
      used.add(locked[role].id);
    }
  }
  const playerWarAtk = state.playerSlots.WARRIOR?.atk ?? 5;
  const playerSenDef = state.playerSlots.SENTINEL?.def ?? 4;
  const scoreCardForRole = (card, role) => {
    const roleMatchBonus = doesCardMatchRole(card, role) ? 4 : -1.5;
    const metaDelta = (metaCardWeights[card.id] ?? 0) * profile.metaWeightScale;
    const noise = (rng.next() - 0.5) * 2 * profile.randomness;
    if (role === "WARRIOR") {
      const pierceBonus = card.special === "Pierce" ? 2.5 * profile.counterWeight : 0;
      const doubleBonus = card.special === "Double Attack" ? 2.2 * profile.aggression : 0;
      const counterGap = Math.max(0, card.atk - playerSenDef) * 0.8 * profile.counterWeight;
      return card.atk * profile.aggression + roleMatchBonus + pierceBonus + doubleBonus + counterGap + metaDelta + noise;
    }
    if (role === "SENTINEL") {
      const shieldBonus = card.special === "Shield" ? 2.4 * profile.guardPriority : 0;
      const survivalScore = Math.max(0, card.def + card.currentHp * 0.35 - playerWarAtk * 0.4) * profile.guardPriority;
      return survivalScore + roleMatchBonus + shieldBonus + metaDelta + noise;
    }
    const supportBonus = (card.special === "Heal" ? 1.8 : card.special === "Steal" ? 2.2 : 1.9) * profile.magePriority;
    const effectBonus = card.effectId ? 1.5 * profile.counterWeight : 0;
    return (card.atk + card.def) * 0.5 * profile.magePriority + roleMatchBonus + supportBonus + effectBonus + metaDelta + noise;
  };
  const chosen = {};
  const breakdown = {};
  for (const role of ROLE_SLOTS) {
    if (state.opponentSlotsLocked[role] && locked[role]) {
      const card = locked[role];
      chosen[role] = card;
      breakdown[role] = { cardId: card.id, cardName: card.name, score: 999 };
      continue;
    }
    const candidates = sourcePool.filter((c) => !used.has(c.id));
    const poolToScore = candidates.length > 0 ? candidates : sourcePool;
    let bestCard = poolToScore[0];
    let bestScore = -Infinity;
    for (const c of poolToScore) {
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
      score: Number(bestScore.toFixed(2))
    };
  }
  return {
    formation: {
      WARRIOR: chosen.WARRIOR,
      SENTINEL: chosen.SENTINEL,
      MAGE: chosen.MAGE
    },
    scoreBreakdown: breakdown,
    rationale: `${profile.rank}-Rank AI selected ${chosen.WARRIOR.name} / ${chosen.SENTINEL.name} / ${chosen.MAGE.name} (Turn ${state.turn})`
  };
}
function computePlanChecksum(params) {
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
      nonce: params.nonce
    })
  );
}
function computeOutcomeHash(duel, seed, nonce) {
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
      extractedSourceId: duel.extractedShadow?.sourceCardId ?? null
    })
  );
}
function applyRequestedFormationSlots(state, requestedSlots) {
  if (state.phase !== "PLANNING") {
    return { nextState: state, error: "Battle is not in PLANNING phase." };
  }
  let working = {
    ...state,
    playerSlots: {
      WARRIOR: state.playerSlotsLocked.WARRIOR ? state.playerSlots.WARRIOR : null,
      SENTINEL: state.playerSlotsLocked.SENTINEL ? state.playerSlots.SENTINEL : null,
      MAGE: state.playerSlotsLocked.MAGE ? state.playerSlots.MAGE : null
    }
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
    if (working.playerSlotsLocked[role] && working.playerSlots[role]?.id === requestedId) {
      continue;
    }
    const availableInHand = working.playerHand.some((c) => c.id === requestedId) || working.mode === "2v2" && working.partnerHand.some((c) => c.id === requestedId);
    if (!availableInHand) {
      return {
        nextState: state,
        error: `Card ${requestedId} is not available in your active hand.`
      };
    }
    working = assignCardToRole(working, requestedId, role);
    if (working.playerSlots[role]?.id !== requestedId) {
      return {
        nextState: state,
        error: working.combatLog[0] || `Invalid assignment for ${role}.`
      };
    }
  }
  return { nextState: working };
}
function simulateDeterministicTurn(state, opts) {
  let working = state;
  if (opts.slots) {
    const applied = applyRequestedFormationSlots(working, opts.slots);
    if (applied.error) {
      return {
        lockedState: state,
        clashedState: state,
        finalState: state,
        outcomeHash: "",
        error: applied.error
      };
    }
    working = applied.nextState;
  }
  const shouldAutoFill = Boolean(opts.allowAutoFill) || working.mode === "2v2" && working.leaderSide === "PARTNER";
  if (shouldAutoFill) {
    working = autoAssignTimeoutFormation(working, opts.seed, opts.nonce);
  }
  const playerFormation = {
    WARRIOR: working.playerSlots.WARRIOR,
    SENTINEL: working.playerSlots.SENTINEL,
    MAGE: working.playerSlots.MAGE
  };
  const opponentFormation = chooseSeededOpponentFormation(working, opts.seed, opts.nonce);
  const newlyDeployedIds = new Set(
    ROLE_SLOTS.filter((r) => playerFormation[r] !== null && !working.playerSlotsLocked[r]).map(
      (r) => playerFormation[r].id
    )
  );
  const nextPlayerHand = working.playerHand.filter((c) => !newlyDeployedIds.has(c.id)).slice(0, ACTIVE_HAND_LIMIT);
  const nextPartnerHand = working.partnerHand.filter((c) => !newlyDeployedIds.has(c.id)).slice(0, ACTIVE_HAND_LIMIT);
  const newlyDeployedOppIds = new Set(
    ROLE_SLOTS.filter((r) => !working.opponentSlotsLocked[r]).map((r) => opponentFormation[r].id)
  );
  const nextOppPool = working.opponentPool.filter((c) => !newlyDeployedOppIds.has(c.id));
  const lockedState = {
    ...working,
    phase: "REVEAL",
    playerHand: nextPlayerHand,
    partnerHand: nextPartnerHand,
    opponentPool: nextOppPool,
    pendingPlayerFormation: playerFormation,
    pendingOpponentFormation: opponentFormation,
    combatLog: [
      `Both commanders lock formations \u2014 REVEALING...`,
      `WARRIOR \xB7 SENTINEL \xB7 MAGE prepare simultaneous clash!`
    ]
  };
  const clashedState = resolveFormationClash(lockedState, {
    effectRegistry: opts.effectRegistry,
    activeScenario: opts.activeScenario
  });
  const shadowRng = createSeededRng(opts.seed, opts.nonce, working.turn * 100 + 77);
  const finalState = advanceAfterClash(clashedState, {
    shadowMonarchLevel: opts.shadowMonarchLevel,
    sovereignsEchoEquipped: opts.sovereignsEchoEquipped,
    existingShadowSourceIds: opts.existingShadowSourceIds,
    randomRoll: shadowRng.next(),
    effectRegistry: opts.effectRegistry,
    activeScenario: opts.activeScenario
  });
  const outcomeHash = computeOutcomeHash(finalState, opts.seed, opts.nonce);
  return {
    lockedState,
    clashedState,
    finalState,
    outcomeHash
  };
}
function sanitizeDuelForClient(duel) {
  return {
    ...duel,
    opponentPool: duel.opponentPool.map((c, idx) => ({
      id: `hidden-opp-${idx + 1}`,
      name: "Hidden Vessel",
      rarity: "COMMON",
      atk: 0,
      def: 0,
      maxHp: 1,
      currentHp: 1,
      special: c.special,
      defeated: c.defeated
    }))
  };
}

// server/adminService.ts
import crypto4 from "node:crypto";
import fs2 from "node:fs/promises";
import path2 from "node:path";

// server/anticheat.ts
import crypto from "node:crypto";
function createAntiCheatLog(params) {
  return {
    id: `ac-${crypto.randomBytes(8).toString("hex")}`,
    player_id: params.player_id,
    telegram_id: params.telegram_id,
    ip: params.ip,
    device_fingerprint: params.device_fingerprint,
    event_type: params.event_type,
    severity: params.severity,
    details: params.details.slice(0, 400),
    timestamp: params.nowIso ?? (/* @__PURE__ */ new Date()).toISOString()
  };
}
function checkLedgerDrift(player, ledgerEntries) {
  const playerEntries = ledgerEntries.filter((e) => e.player_id === player.player_id);
  const sumCores = playerEntries.filter((e) => e.delta_type === "CORES").reduce((acc, e) => acc + e.delta_amount, 0);
  const sumRp = playerEntries.filter((e) => e.delta_type === "RP").reduce((acc, e) => acc + e.delta_amount, 0);
  const coreDrift = player.cores - sumCores;
  const rpDrift = player.rp - Math.max(0, sumRp);
  return {
    hasDrift: coreDrift !== 0 || rpDrift !== 0,
    coreDrift,
    rpDrift
  };
}
function detectImpossibleCards(cards) {
  const issues = [];
  for (const card of cards) {
    const cap = Math.max(0, Math.min(MAX_CARD_UPGRADE_LEVEL, card.max_upgrade_cap ?? MAX_CARD_UPGRADE_LEVEL));
    if (card.level < 0 || card.level > cap) {
      issues.push(`Card ${card.card_id} has invalid upgrade level ${card.level}`);
    }
    if (card.rarity === "SHADOW" && card.level > 0) {
      issues.push(`Shadow card ${card.card_id} cannot have upgrade level > 0`);
    }
    const synthetic = {
      id: card.card_id,
      name: card.name,
      rarity: card.rarity,
      cost: 1,
      power: "",
      atk: card.stats.atk,
      def: card.stats.def,
      hp: card.stats.hp,
      baseAtk: card.stats.baseAtk,
      baseDef: card.stats.baseDef,
      baseHp: card.stats.baseHp,
      special: card.special,
      equipped: card.equipped
    };
    const base = getCardBaseStats(synthetic);
    const caps = getCardStatCaps(synthetic);
    if (card.stats.atk < base.baseAtk || card.stats.def < base.baseDef || card.stats.hp < base.baseHp || card.stats.atk > caps.capAtk || card.stats.def > caps.capDef || card.stats.hp > caps.capHp) {
      issues.push(`Card ${card.card_id} stats exceed +25% cap or below base`);
    }
  }
  return issues;
}
function runAnomalyScan(params) {
  const logs = [];
  const { player, cards, ledger, recentRpDelta, ip } = params;
  const drift = checkLedgerDrift(player, ledger);
  if (drift.hasDrift) {
    logs.push(
      createAntiCheatLog({
        player_id: player.player_id,
        telegram_id: player.telegram_id,
        ip,
        device_fingerprint: player.device_fingerprint,
        event_type: "LEDGER_DRIFT",
        severity: "CRITICAL",
        details: `Balance mismatch vs append-only ledger (coreDrift=${drift.coreDrift}, rpDrift=${drift.rpDrift})`
      })
    );
  }
  if (typeof recentRpDelta === "number" && Math.abs(recentRpDelta) > 120) {
    logs.push(
      createAntiCheatLog({
        player_id: player.player_id,
        telegram_id: player.telegram_id,
        ip,
        device_fingerprint: player.device_fingerprint,
        event_type: "SUDDEN_RP_JUMP",
        severity: "HIGH",
        details: `Single-event RP jump ${recentRpDelta} exceeded bounds`
      })
    );
  }
  const totalMatches = player.wins + player.losses;
  if (player.telegram_account_age_days <= 14 && (player.cores > 2500 || player.rp > 2e3 && totalMatches < 10)) {
    logs.push(
      createAntiCheatLog({
        player_id: player.player_id,
        telegram_id: player.telegram_id,
        ip,
        device_fingerprint: player.device_fingerprint,
        event_type: "ANOMALOUS_PROGRESSION_VS_AGE",
        severity: "HIGH",
        details: `High balance/RP (cores=${player.cores}, rp=${player.rp}) on new account (${player.telegram_account_age_days}d, matches=${totalMatches})`
      })
    );
  }
  const cardIssues = detectImpossibleCards(cards);
  for (const issue of cardIssues) {
    logs.push(
      createAntiCheatLog({
        player_id: player.player_id,
        telegram_id: player.telegram_id,
        ip,
        device_fingerprint: player.device_fingerprint,
        event_type: "IMPOSSIBLE_CARD_INVENTORY",
        severity: "CRITICAL",
        details: issue
      })
    );
  }
  return logs;
}

// server/registry.ts
import crypto2 from "node:crypto";
var EFFECT_TEMPLATES = [
  {
    key: "empower_atk",
    name: "Empower ATK",
    description_template: "Grants +2 Warrior ATK in Phase 1.",
    trigger_phase: "PHASE_1_AUTO_CLASH",
    target: "SELF_WARRIOR",
    params: { atkBoost: 2 }
  },
  {
    key: "shield_def",
    name: "Shield DEF",
    description_template: "Grants +2 Sentinel DEF and +2 Ward.",
    trigger_phase: "PHASE_1_AUTO_CLASH",
    target: "SELF_SENTINEL",
    params: { defBoost: 2, shield: 2 }
  },
  {
    key: "heal_core",
    name: "Heal Core",
    description_template: "Restores +2 Core HP post-clash.",
    trigger_phase: "POST_CLASH",
    target: "SELF_MAGE",
    params: { coreHeal: 2 }
  },
  {
    key: "heal_card",
    name: "Heal Card",
    description_template: "Restores +2 Card HP post-clash.",
    trigger_phase: "POST_CLASH",
    target: "SELF_MAGE",
    params: { cardHeal: 2 }
  },
  {
    key: "drain_atk",
    name: "Drain ATK",
    description_template: "Siphons +1 ATK from enemy Warrior.",
    trigger_phase: "PHASE_1_AUTO_CLASH",
    target: "ENEMY",
    params: { hpDrain: 1 }
  },
  {
    key: "steal_def",
    name: "Steal DEF",
    description_template: "Steals 2 DEF from enemy Sentinel.",
    trigger_phase: "PHASE_1_AUTO_CLASH",
    target: "ENEMY",
    params: { stealDef: 2 }
  },
  {
    key: "pierce_pct",
    name: "Pierce %",
    description_template: "Ignores 60% of enemy Guard DEF.",
    trigger_phase: "PHASE_1_AUTO_CLASH",
    target: "SELF_WARRIOR",
    params: { piercePct: 60 }
  },
  {
    key: "recoil",
    name: "Recoil",
    description_template: "Deals +2 ATK surge at the cost of 1 Core recoil.",
    trigger_phase: "POST_CLASH",
    target: "SELF_WARRIOR",
    params: { atkBoost: 2, recoil: 1 }
  },
  {
    key: "expose",
    name: "Expose",
    description_template: "Reduces enemy Sentinel DEF by 2.",
    trigger_phase: "PHASE_1_AUTO_CLASH",
    target: "ENEMY",
    params: { exposeDef: 2 }
  },
  {
    key: "chain_bonus",
    name: "Chain Bonus",
    description_template: "Grants +2 ATK in Flex / Twin Vessel chain.",
    trigger_phase: "PHASE_2_FLEX",
    target: "BOTH",
    params: { chainBonus: 2 }
  },
  {
    key: "extraction_boost",
    name: "Extraction Boost",
    description_template: "Increases Shadow Extraction rate by +15%.",
    trigger_phase: "ON_EXTRACT",
    target: "SELF_MAGE",
    params: { extractionBoost: 15 }
  },
  {
    key: "on_death_shard",
    name: "On-Death Shard",
    description_template: "On Sentinel shatter, deals +1 ATK shard strike.",
    trigger_phase: "ON_DEATH",
    target: "SELF_SENTINEL",
    params: { onDeathAtkShard: 1 }
  }
];
var EFFECT_BOUNDS = {
  atkBoost: { min: 0, max: 4 },
  defBoost: { min: 0, max: 4 },
  hpDrain: { min: 0, max: 2 },
  coreHeal: { min: 0, max: 3 },
  cardHeal: { min: 0, max: 3 },
  shield: { min: 0, max: 3 },
  piercePct: { min: 0, max: 75 },
  stealDef: { min: 0, max: 3 },
  recoil: { min: 0, max: 3 },
  exposeDef: { min: 0, max: 3 },
  chainBonus: { min: 0, max: 3 },
  extractionBoost: { min: 0, max: 25 },
  onDeathAtkShard: { min: 0, max: 2 }
};
var CARD_STAT_BUDGETS = {
  COMMON: {
    0: { minTotal: 9, maxTotal: 17, maxAtk: 5, maxDef: 5, maxHp: 11 },
    1: { minTotal: 10, maxTotal: 18, maxAtk: 5, maxDef: 5, maxHp: 12 },
    2: { minTotal: 12, maxTotal: 20, maxAtk: 6, maxDef: 5, maxHp: 13 },
    3: { minTotal: 12, maxTotal: 21, maxAtk: 6, maxDef: 6, maxHp: 13 },
    4: { minTotal: 13, maxTotal: 22, maxAtk: 6, maxDef: 6, maxHp: 14 },
    5: { minTotal: 14, maxTotal: 23, maxAtk: 7, maxDef: 6, maxHp: 14 }
  },
  RARE: {
    0: { minTotal: 12, maxTotal: 20, maxAtk: 5, maxDef: 5, maxHp: 12 },
    1: { minTotal: 13, maxTotal: 21, maxAtk: 6, maxDef: 6, maxHp: 13 },
    2: { minTotal: 14, maxTotal: 23, maxAtk: 6, maxDef: 6, maxHp: 14 },
    3: { minTotal: 15, maxTotal: 24, maxAtk: 7, maxDef: 6, maxHp: 14 },
    4: { minTotal: 16, maxTotal: 25, maxAtk: 7, maxDef: 7, maxHp: 15 },
    5: { minTotal: 16, maxTotal: 26, maxAtk: 7, maxDef: 7, maxHp: 15 }
  },
  MYTHIC: {
    0: { minTotal: 14, maxTotal: 24, maxAtk: 6, maxDef: 6, maxHp: 14 },
    1: { minTotal: 16, maxTotal: 25, maxAtk: 7, maxDef: 6, maxHp: 15 },
    2: { minTotal: 17, maxTotal: 26, maxAtk: 7, maxDef: 6, maxHp: 15 },
    3: { minTotal: 18, maxTotal: 28, maxAtk: 8, maxDef: 7, maxHp: 16 },
    4: { minTotal: 19, maxTotal: 29, maxAtk: 8, maxDef: 7, maxHp: 16 },
    5: { minTotal: 20, maxTotal: 30, maxAtk: 8, maxDef: 7, maxHp: 17 }
  },
  EPIC: {
    0: { minTotal: 14, maxTotal: 24, maxAtk: 6, maxDef: 6, maxHp: 14 },
    1: { minTotal: 16, maxTotal: 25, maxAtk: 7, maxDef: 6, maxHp: 15 },
    2: { minTotal: 17, maxTotal: 26, maxAtk: 7, maxDef: 6, maxHp: 15 },
    3: { minTotal: 18, maxTotal: 28, maxAtk: 8, maxDef: 7, maxHp: 16 },
    4: { minTotal: 19, maxTotal: 29, maxAtk: 8, maxDef: 7, maxHp: 16 },
    5: { minTotal: 20, maxTotal: 30, maxAtk: 8, maxDef: 7, maxHp: 17 }
  },
  LEGENDARY: {
    0: { minTotal: 16, maxTotal: 26, maxAtk: 7, maxDef: 6, maxHp: 15 },
    1: { minTotal: 18, maxTotal: 28, maxAtk: 8, maxDef: 7, maxHp: 16 },
    2: { minTotal: 19, maxTotal: 29, maxAtk: 8, maxDef: 7, maxHp: 16 },
    3: { minTotal: 20, maxTotal: 31, maxAtk: 9, maxDef: 7, maxHp: 17 },
    4: { minTotal: 21, maxTotal: 32, maxAtk: 9, maxDef: 8, maxHp: 17 },
    5: { minTotal: 22, maxTotal: 34, maxAtk: 10, maxDef: 8, maxHp: 18 }
  },
  SHADOW: {
    0: { minTotal: 15, maxTotal: 25, maxAtk: 7, maxDef: 6, maxHp: 15 },
    1: { minTotal: 16, maxTotal: 26, maxAtk: 7, maxDef: 6, maxHp: 16 },
    2: { minTotal: 17, maxTotal: 28, maxAtk: 7, maxDef: 7, maxHp: 16 },
    3: { minTotal: 18, maxTotal: 29, maxAtk: 8, maxDef: 7, maxHp: 17 },
    4: { minTotal: 19, maxTotal: 31, maxAtk: 8, maxDef: 7, maxHp: 17 },
    5: { minTotal: 20, maxTotal: 32, maxAtk: 9, maxDef: 8, maxHp: 18 }
  }
};
function createDefaultEffectRegistry() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const out = {};
  for (const tpl of EFFECT_TEMPLATES) {
    const id = `eff-${tpl.key}`;
    out[id] = {
      effect_id: id,
      name: tpl.name,
      description_template: tpl.description_template,
      trigger_phase: tpl.trigger_phase,
      target: tpl.target,
      params: { ...tpl.params },
      enabled: true,
      is_builtin: true,
      template_key: tpl.key,
      created_at: now
    };
  }
  return out;
}
function classToDefaultSpecial(classType) {
  switch (classType) {
    case "WARRIOR":
      return "Pierce";
    case "SENTINEL":
      return "Shield";
    case "MAGE":
      return "Heal";
    case "SHADOW":
      return "Double Attack";
  }
}
function inferCardClassFromSpecial(special, rarity) {
  if (rarity === "SHADOW") return "SHADOW";
  if (special === "Pierce" || special === "Double Attack") return "WARRIOR";
  if (special === "Shield") return "SENTINEL";
  return "MAGE";
}
function createDefaultGlobalCards() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const out = {};
  for (const card of PACK_CARD_POOL) {
    const classType = inferCardClassFromSpecial(card.special, card.rarity);
    const starTier = card.starTier ?? getDefaultStarTierForRarity(card.rarity);
    out[card.id] = {
      ...card,
      classType,
      starTier,
      artMotifKey: card.artMotifKey ?? card.id,
      visualColor: card.visualColor ?? (classType === "WARRIOR" ? "#DC2626" : classType === "SENTINEL" ? "#0284C7" : classType === "SHADOW" ? "#71717A" : "#7C3AED"),
      packWeight: card.packWeight ?? 10,
      maxUpgradeCap: card.maxUpgradeCap ?? (card.rarity === "SHADOW" ? 0 : 5),
      burnValue: card.burnValue ?? (card.rarity === "LEGENDARY" ? 30 : card.rarity === "MYTHIC" ? 25 : card.rarity === "RARE" ? 20 : 15),
      maxSupply: card.maxSupply ?? null,
      mintedCount: card.mintedCount ?? 0,
      shadowExtractable: card.shadowExtractable ?? card.rarity !== "SHADOW",
      active: true,
      created_by: "SYSTEM",
      created_at: now,
      updated_at: now
    };
  }
  return out;
}
function createDefaultScenarios() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    "scen-crimson-gate": {
      scenario_id: "scen-crimson-gate",
      title: "THE CRIMSON GATE",
      day_start: 1,
      day_end: 7,
      hidden_rule_text: "Shadow & Turn 3 strikes deal +2 escalation damage.",
      rule_modifier: {
        shadowEscalationDelta: 2
      },
      rewards: {
        cores: 25,
        rp: 20,
        packBonus: false,
        shadowExtractionChanceBonus: 5
      },
      season_id: 1,
      active: true,
      created_at: now,
      updated_at: now
    }
  };
}
function computeScenarioRuleModifier(scenario) {
  if (!scenario || !scenario.active) return null;
  return {
    scenario_id: scenario.scenario_id,
    title: scenario.title,
    hidden_rule_text: scenario.hidden_rule_text,
    ...scenario.rule_modifier
  };
}
function validateAndBuildEffect(raw, existingRegistry) {
  let baseTemplate;
  const tplKey = typeof raw.templateKey === "string" ? raw.templateKey.trim() : "";
  if (tplKey) {
    baseTemplate = EFFECT_TEMPLATES.find((t) => t.key === tplKey);
    if (!baseTemplate) {
      return { ok: false, error: `Unknown effect template '${tplKey}'.` };
    }
  }
  const name = typeof raw.name === "string" && raw.name.trim().length >= 2 && raw.name.trim().length <= 48 ? raw.name.trim() : baseTemplate?.name;
  if (!name) {
    return { ok: false, error: "Effect name must be 2\u201348 characters." };
  }
  const description_template = typeof raw.description_template === "string" && raw.description_template.trim().length >= 4 ? raw.description_template.trim().slice(0, 160) : baseTemplate?.description_template;
  if (!description_template) {
    return { ok: false, error: "Effect description_template is required." };
  }
  const validPhases = [
    "PHASE_1_AUTO_CLASH",
    "PHASE_2_FLEX",
    "POST_CLASH",
    "ON_DEATH",
    "ON_EXTRACT"
  ];
  const trigger_phase = typeof raw.trigger_phase === "string" ? raw.trigger_phase : baseTemplate?.trigger_phase;
  if (!validPhases.includes(trigger_phase)) {
    return { ok: false, error: `Invalid trigger_phase. Must be one of: ${validPhases.join(", ")}.` };
  }
  const validTargets = [
    "SELF_WARRIOR",
    "SELF_SENTINEL",
    "SELF_MAGE",
    "ENEMY",
    "BOTH"
  ];
  const target = typeof raw.target === "string" ? raw.target : baseTemplate?.target;
  if (!validTargets.includes(target)) {
    return { ok: false, error: `Invalid target. Must be one of: ${validTargets.join(", ")}.` };
  }
  const rawParams = raw.params && typeof raw.params === "object" ? raw.params : baseTemplate?.params ?? {};
  const validatedParams = {};
  for (const [k, bound] of Object.entries(EFFECT_BOUNDS)) {
    const val = rawParams[k];
    if (val === void 0 || val === null) continue;
    if (typeof val !== "number" || !Number.isFinite(val) || !Number.isInteger(val)) {
      return { ok: false, error: `Effect parameter '${k}' must be an integer.` };
    }
    if (val < bound.min || val > bound.max) {
      return {
        ok: false,
        error: `Effect parameter '${k}'=${val} violates fairness bounds [${bound.min}..${bound.max}] (prevents infinite scaling / Turn-1 KO / uncapped DEF).`
      };
    }
    if (val > 0) {
      validatedParams[k] = val;
    }
  }
  const totalDefWall = (validatedParams.defBoost ?? 0) + (validatedParams.shield ?? 0);
  if (totalDefWall > 6) {
    return {
      ok: false,
      error: `Combined defBoost + shield (${totalDefWall}) exceeds fairness cap of 6 (prevents uncapped DEF wall).`
    };
  }
  const totalBurst = (validatedParams.atkBoost ?? 0) + (validatedParams.hpDrain ?? 0) + (validatedParams.chainBonus ?? 0) + (validatedParams.onDeathAtkShard ?? 0);
  if (totalBurst > 6) {
    return {
      ok: false,
      error: `Combined offensive burst (${totalBurst}) exceeds fairness cap of 6 (prevents Turn-1 instant KO).`
    };
  }
  if (Object.keys(validatedParams).length === 0) {
    return { ok: false, error: "Effect must include at least one positive numeric parameter." };
  }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28);
  let effect_id = typeof raw.effect_id === "string" && /^[a-z0-9_-]{3,48}$/.test(raw.effect_id) ? raw.effect_id : `eff-${slug || "custom"}-${crypto2.randomBytes(2).toString("hex")}`;
  if (existingRegistry[effect_id]) {
    effect_id = `${effect_id}-${crypto2.randomBytes(2).toString("hex")}`;
  }
  let mythic_penalty_params;
  if (raw.mythic_penalty_params && typeof raw.mythic_penalty_params === "object") {
    const mp = raw.mythic_penalty_params;
    const recoilCore = typeof mp.recoilCore === "number" ? Math.max(0, Math.min(3, Math.round(mp.recoilCore))) : void 0;
    const exposeDef = typeof mp.exposeDef === "number" ? Math.max(0, Math.min(3, Math.round(mp.exposeDef))) : void 0;
    mythic_penalty_params = { recoilCore, exposeDef };
  }
  return {
    ok: true,
    effect: {
      effect_id,
      name,
      description_template,
      trigger_phase,
      target,
      params: validatedParams,
      ...mythic_penalty_params ? { mythic_penalty_params } : {},
      enabled: raw.enabled !== false,
      is_builtin: false,
      template_key: baseTemplate?.key,
      created_at: (/* @__PURE__ */ new Date()).toISOString()
    }
  };
}
function validateAndBuildCard(raw, effectRegistry, adminId) {
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (name.length < 2 || name.length > 48) {
    return { ok: false, error: "Card name must be 2\u201348 characters." };
  }
  const validClasses = ["WARRIOR", "SENTINEL", "MAGE", "SHADOW"];
  const classType = String(raw.classType ?? raw.class ?? "").toUpperCase();
  if (!validClasses.includes(classType)) {
    return { ok: false, error: "Invalid class. Must be WARRIOR, SENTINEL, MAGE, or SHADOW." };
  }
  const validRarities = ["COMMON", "RARE", "MYTHIC", "LEGENDARY", "SHADOW"];
  const rarity = String(raw.rarity ?? "").toUpperCase();
  if (!validRarities.includes(rarity)) {
    return { ok: false, error: "Invalid rarity. Must be COMMON, RARE, MYTHIC, LEGENDARY, or SHADOW." };
  }
  const starTierRaw = Number(raw.starTier ?? raw.stars ?? getDefaultStarTierForRarity(rarity));
  if (!Number.isInteger(starTierRaw) || starTierRaw < 0 || starTierRaw > 5) {
    return { ok: false, error: "Star tier must be an integer between 0 and 5." };
  }
  const starTier = starTierRaw;
  const atk = Number(raw.atk);
  const def = Number(raw.def);
  const hp = Number(raw.hp ?? raw.cardHp);
  if (!Number.isInteger(atk) || !Number.isInteger(def) || !Number.isInteger(hp) || atk < 1 || def < 1 || hp < 6) {
    return { ok: false, error: "ATK (>=1), DEF (>=1), and Card HP (>=6) must be valid integers." };
  }
  const budget = CARD_STAT_BUDGETS[rarity][starTier];
  const totalStats = atk + def + hp;
  if (atk > budget.maxAtk || def > budget.maxDef || hp > budget.maxHp) {
    return {
      ok: false,
      error: `Stats exceed ${rarity} ${starTier}\u2605 caps (max ATK ${budget.maxAtk}, DEF ${budget.maxDef}, HP ${budget.maxHp}).`
    };
  }
  if (totalStats < budget.minTotal || totalStats > budget.maxTotal) {
    return {
      ok: false,
      error: `Total stat budget (${totalStats}) outside ${rarity} ${starTier}\u2605 allowed range [${budget.minTotal}..${budget.maxTotal}].`
    };
  }
  let effectId;
  if (typeof raw.effectId === "string" && raw.effectId.trim().length > 0 && raw.effectId.trim().toLowerCase() !== "none") {
    const candidateId = raw.effectId.trim();
    const eff = effectRegistry[candidateId];
    if (!eff) {
      return { ok: false, error: `Undefined effect '${candidateId}'. Register the effect in Effect Registry first.` };
    }
    if (!eff.enabled) {
      return { ok: false, error: `Effect '${candidateId}' is currently disabled.` };
    }
    effectId = candidateId;
  }
  const mythicPenalty = typeof raw.mythicPenalty === "string" && raw.mythicPenalty.trim().length > 0 ? raw.mythicPenalty.trim().slice(0, 64) : void 0;
  if (rarity === "MYTHIC" && effectId && !mythicPenalty) {
    return {
      ok: false,
      error: 'MYTHIC cards with an attached effect require a mythicPenalty (e.g. "Recoil -1 Core" or "Expose -1 DEF").'
    };
  }
  const validSpecials = ["Heal", "Shield", "Double Attack", "Steal", "Pierce", "Drain"];
  const special = typeof raw.special === "string" && validSpecials.includes(raw.special) ? raw.special : classToDefaultSpecial(classType);
  const packWeight = raw.packWeight !== void 0 ? Number(raw.packWeight) : 10;
  if (!Number.isFinite(packWeight) || packWeight < 1 || packWeight > 100) {
    return { ok: false, error: "packWeight must be between 1 and 100." };
  }
  const maxUpgradeCap = raw.maxUpgradeCap !== void 0 ? Number(raw.maxUpgradeCap) : rarity === "SHADOW" ? 0 : 5;
  if (!Number.isInteger(maxUpgradeCap) || maxUpgradeCap < 0 || maxUpgradeCap > 5) {
    return { ok: false, error: "maxUpgradeCap must be an integer between 0 and 5." };
  }
  const burnValue = raw.burnValue !== void 0 ? Number(raw.burnValue) : rarity === "LEGENDARY" ? 30 : rarity === "MYTHIC" ? 25 : rarity === "RARE" ? 20 : 15;
  if (!Number.isInteger(burnValue) || burnValue < 5 || burnValue > 100) {
    return { ok: false, error: "burnValue must be an integer between 5 and 100." };
  }
  const shadowExtractable = raw.shadowExtractable !== void 0 ? Boolean(raw.shadowExtractable) : rarity !== "SHADOW";
  let maxSupply = null;
  if (raw.maxSupply !== void 0 && raw.maxSupply !== null && raw.maxSupply !== "" && String(raw.maxSupply).toLowerCase() !== "unlimited") {
    const parsedSupply = Number(raw.maxSupply);
    if (!Number.isInteger(parsedSupply) || parsedSupply < 1 || parsedSupply > 1e5) {
      return { ok: false, error: "maxSupply must be null/unlimited or an integer between 1 and 100000." };
    }
    maxSupply = parsedSupply;
  }
  const mintedCount = raw.mintedCount !== void 0 && Number.isInteger(Number(raw.mintedCount)) ? Math.max(0, Number(raw.mintedCount)) : 0;
  const rawMotif = typeof raw.artMotifKey === "string" && raw.artMotifKey.trim() ? raw.artMotifKey.trim().toLowerCase().slice(0, 48) : "";
  const artMotifKey = ALL_CARD_ART_MOTIF_KEYS.includes(rawMotif) ? rawMotif : rawMotif || name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const visualColor = typeof raw.visualColor === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.visualColor.trim()) ? raw.visualColor.trim() : classType === "WARRIOR" ? "#DC2626" : classType === "SENTINEL" ? "#0284C7" : classType === "SHADOW" ? "#71717A" : "#7C3AED";
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
  const id = typeof raw.id === "string" && /^[a-zA-Z0-9_-]{3,48}$/.test(raw.id) ? raw.id : `card-${slug || "vessel"}-${crypto2.randomBytes(3).toString("hex")}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const cost = rarity === "LEGENDARY" || rarity === "SHADOW" ? 4 : rarity === "MYTHIC" ? 3 : rarity === "RARE" ? 2 : 1;
  return {
    ok: true,
    card: {
      id,
      name,
      rarity,
      cost,
      power: `${classType === "SENTINEL" ? "DEF" : "ATK"} ${classType === "SENTINEL" ? def : atk}`,
      atk,
      def,
      hp,
      baseAtk: atk,
      baseDef: def,
      baseHp: hp,
      special,
      ...mythicPenalty ? { mythicPenalty } : {},
      ...rarity === "SHADOW" ? { penaltyTag: "FROZEN -20%" } : {},
      upgradeLevel: 0,
      classType,
      starTier,
      effectId,
      artMotifKey,
      visualColor,
      packWeight,
      maxUpgradeCap,
      burnValue,
      maxSupply,
      mintedCount,
      shadowExtractable,
      active: true,
      created_by: adminId,
      created_at: now,
      updated_at: now
    }
  };
}
function validateGameConfig(raw, current = DEFAULT_GAME_CONFIG) {
  const baseCoreHp = raw.baseCoreHp !== void 0 ? Number(raw.baseCoreHp) : current.baseCoreHp;
  if (!Number.isInteger(baseCoreHp) || baseCoreHp < 6 || baseCoreHp > 30) {
    return { ok: false, error: "baseCoreHp must be an integer between 6 and 30." };
  }
  const packPrice = raw.packPrice !== void 0 ? Number(raw.packPrice) : current.packPrice;
  if (!Number.isInteger(packPrice) || packPrice < 10 || packPrice > 500) {
    return { ok: false, error: "packPrice must be an integer between 10 and 500." };
  }
  const perfectFitWarriorAtk = raw.perfectFitWarriorAtk !== void 0 ? Number(raw.perfectFitWarriorAtk) : current.perfectFitWarriorAtk;
  if (!Number.isInteger(perfectFitWarriorAtk) || perfectFitWarriorAtk < 0 || perfectFitWarriorAtk > 5) {
    return { ok: false, error: "perfectFitWarriorAtk must be 0..5." };
  }
  const perfectFitSentinelDef = raw.perfectFitSentinelDef !== void 0 ? Number(raw.perfectFitSentinelDef) : current.perfectFitSentinelDef;
  if (!Number.isInteger(perfectFitSentinelDef) || perfectFitSentinelDef < 0 || perfectFitSentinelDef > 5) {
    return { ok: false, error: "perfectFitSentinelDef must be 0..5." };
  }
  const perfectFitMageSpecial = raw.perfectFitMageSpecial !== void 0 ? Number(raw.perfectFitMageSpecial) : current.perfectFitMageSpecial;
  if (!Number.isInteger(perfectFitMageSpecial) || perfectFitMageSpecial < 0 || perfectFitMageSpecial > 5) {
    return { ok: false, error: "perfectFitMageSpecial must be 0..5." };
  }
  const liquidHpScale = raw.liquidHpScale !== void 0 ? Number(raw.liquidHpScale) : current.liquidHpScale;
  if (!Number.isFinite(liquidHpScale) || liquidHpScale < 0.6 || liquidHpScale > 1.5) {
    return { ok: false, error: "liquidHpScale must be between 0.6 and 1.5." };
  }
  const seasonTotalDays = raw.seasonTotalDays !== void 0 ? Number(raw.seasonTotalDays) : current.seasonTotalDays;
  if (!Number.isInteger(seasonTotalDays) || seasonTotalDays < 15 || seasonTotalDays > 180) {
    return { ok: false, error: "seasonTotalDays must be an integer between 15 and 180." };
  }
  return {
    ok: true,
    config: {
      baseCoreHp,
      packPrice,
      perfectFitWarriorAtk,
      perfectFitSentinelDef,
      perfectFitMageSpecial,
      liquidHpScale: Number(liquidHpScale.toFixed(2)),
      seasonTotalDays
    }
  };
}
function validatePackConfig(raw, current = DEFAULT_PACK_CONFIG) {
  const packPrice = raw.packPrice !== void 0 ? Number(raw.packPrice) : current.packPrice;
  if (!Number.isInteger(packPrice) || packPrice < 10 || packPrice > 500) {
    return { ok: false, error: "packPrice must be an integer between 10 and 500 Cores." };
  }
  const cardsPerPack = raw.cardsPerPack !== void 0 ? Number(raw.cardsPerPack) : current.cardsPerPack;
  if (cardsPerPack !== 2) {
    return { ok: false, error: "cardsPerPack must remain 2 per Obsidian Pack spec." };
  }
  const rwRaw = raw.rarityWeights ?? current.rarityWeights;
  const rarityWeights = {
    COMMON: Number(rwRaw.COMMON),
    RARE: Number(rwRaw.RARE),
    MYTHIC: Number(rwRaw.MYTHIC),
    SHADOW: Number(rwRaw.SHADOW),
    LEGENDARY: Number(rwRaw.LEGENDARY)
  };
  for (const [k, v] of Object.entries(rarityWeights)) {
    if (!Number.isFinite(v) || v < 0) {
      return { ok: false, error: `Invalid rarity weight for ${k}.` };
    }
  }
  const sum = rarityWeights.COMMON + rarityWeights.RARE + rarityWeights.MYTHIC + rarityWeights.SHADOW + rarityWeights.LEGENDARY;
  if (Math.abs(sum - 100) > 1e-3) {
    return { ok: false, error: `Rarity probabilities must sum to 100% (got ${sum}%).` };
  }
  if (rarityWeights.COMMON < 5 || rarityWeights.RARE < 5) {
    return { ok: false, error: "COMMON and RARE weights must each be >= 5% to prevent zero-odds lockouts." };
  }
  if (rarityWeights.MYTHIC < 1 || rarityWeights.SHADOW < 1 || rarityWeights.LEGENDARY < 1) {
    return { ok: false, error: "MYTHIC, SHADOW, and LEGENDARY weights must each be >= 1%." };
  }
  if (rarityWeights.LEGENDARY > 25 || rarityWeights.SHADOW > 25) {
    return { ok: false, error: "LEGENDARY and SHADOW odds cannot exceed 25% (anti-exploit cap)." };
  }
  const holoUnlockOddsPct = raw.holoUnlockOddsPct !== void 0 ? Number(raw.holoUnlockOddsPct) : current.holoUnlockOddsPct;
  if (!Number.isFinite(holoUnlockOddsPct) || holoUnlockOddsPct < 0 || holoUnlockOddsPct > 50) {
    return { ok: false, error: "holoUnlockOddsPct must be between 0 and 50." };
  }
  const cardWeightOverrides = { ...current.cardWeightOverrides };
  if (raw.cardWeightOverrides && typeof raw.cardWeightOverrides === "object") {
    for (const [cid, w] of Object.entries(raw.cardWeightOverrides)) {
      const num = Number(w);
      if (!Number.isFinite(num) || num < 1 || num > 100) {
        return { ok: false, error: `Invalid draw weight override for card '${cid}' (must be 1..100).` };
      }
      cardWeightOverrides[cid] = Math.round(num);
    }
  }
  const duplicateCoreValues = { ...current.duplicateCoreValues };
  if (raw.duplicateCoreValues && typeof raw.duplicateCoreValues === "object") {
    for (const r of ["COMMON", "RARE", "MYTHIC", "EPIC", "SHADOW", "LEGENDARY"]) {
      const v = raw.duplicateCoreValues[r];
      if (v !== void 0) {
        const num = Number(v);
        if (!Number.isInteger(num) || num < 5 || num > 100) {
          return { ok: false, error: `Invalid duplicateCoreValues[${r}] (must be 5..100).` };
        }
        duplicateCoreValues[r] = num;
      }
    }
  }
  return {
    ok: true,
    config: {
      packPrice,
      cardsPerPack,
      rarityWeights,
      cardWeightOverrides,
      duplicateCoreValues,
      holoUnlockOddsPct,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  };
}
function validateScenarioInput(raw, seasonId) {
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (title.length < 3 || title.length > 64) {
    return { ok: false, error: "Scenario title must be 3\u201364 characters." };
  }
  const day_start = Number(raw.day_start ?? 1);
  const day_end = Number(raw.day_end ?? 7);
  if (!Number.isInteger(day_start) || !Number.isInteger(day_end) || day_start < 1 || day_end < day_start || day_end > 90) {
    return { ok: false, error: "Scenario day range invalid (1 <= day_start <= day_end <= 90)." };
  }
  const hidden_rule_text = typeof raw.hidden_rule_text === "string" ? raw.hidden_rule_text.trim().slice(0, 160) : "";
  if (hidden_rule_text.length < 4) {
    return { ok: false, error: "hidden_rule_text is required." };
  }
  const rmRaw = raw.rule_modifier && typeof raw.rule_modifier === "object" ? raw.rule_modifier : {};
  const rule_modifier = {};
  if (rmRaw.warriorAtkDelta !== void 0) {
    const v = Number(rmRaw.warriorAtkDelta);
    if (!Number.isInteger(v) || v < -3 || v > 4) return { ok: false, error: "warriorAtkDelta must be -3..4." };
    rule_modifier.warriorAtkDelta = v;
  }
  if (rmRaw.sentinelDefDelta !== void 0) {
    const v = Number(rmRaw.sentinelDefDelta);
    if (!Number.isInteger(v) || v < -3 || v > 4) return { ok: false, error: "sentinelDefDelta must be -3..4." };
    rule_modifier.sentinelDefDelta = v;
  }
  if (rmRaw.mageBoostMultiplier !== void 0) {
    const v = Number(rmRaw.mageBoostMultiplier);
    if (!Number.isFinite(v) || v < 1 || v > 2) return { ok: false, error: "mageBoostMultiplier must be 1..2." };
    rule_modifier.mageBoostMultiplier = v;
  }
  if (rmRaw.shadowEscalationDelta !== void 0) {
    const v = Number(rmRaw.shadowEscalationDelta);
    if (!Number.isInteger(v) || v < 0 || v > 4) return { ok: false, error: "shadowEscalationDelta must be 0..4." };
    rule_modifier.shadowEscalationDelta = v;
  }
  if (rmRaw.extractionChanceBonus !== void 0) {
    const v = Number(rmRaw.extractionChanceBonus);
    if (!Number.isInteger(v) || v < 0 || v > 25) return { ok: false, error: "extractionChanceBonus must be 0..25." };
    rule_modifier.extractionChanceBonus = v;
  }
  const rwRaw = raw.rewards && typeof raw.rewards === "object" ? raw.rewards : {};
  const rewards = {
    cores: Math.max(0, Math.min(200, Number.isInteger(Number(rwRaw.cores)) ? Number(rwRaw.cores) : 20)),
    rp: Math.max(0, Math.min(100, Number.isInteger(Number(rwRaw.rp)) ? Number(rwRaw.rp) : 15)),
    packBonus: Boolean(rwRaw.packBonus),
    shadowExtractionChanceBonus: Math.max(
      0,
      Math.min(25, Number.isInteger(Number(rwRaw.shadowExtractionChanceBonus)) ? Number(rwRaw.shadowExtractionChanceBonus) : 0)
    )
  };
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
  const scenario_id = typeof raw.scenario_id === "string" && /^[a-z0-9_-]{3,48}$/.test(raw.scenario_id) ? raw.scenario_id : `scen-${slug || "gate"}-${crypto2.randomBytes(2).toString("hex")}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    ok: true,
    scenario: {
      scenario_id,
      title,
      day_start,
      day_end,
      hidden_rule_text,
      rule_modifier,
      rewards,
      season_id: Number.isInteger(Number(raw.season_id)) ? Number(raw.season_id) : seasonId,
      active: raw.active !== false,
      created_at: now,
      updated_at: now
    }
  };
}

// server/store.ts
import crypto3 from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
var AI_RANK_PROFILES = {
  E: { rank: "E", title: "Novice Striker", aggression: 1, guardPriority: 0.9, magePriority: 0.85, counterWeight: 0.25, metaWeightScale: 0.2, randomness: 2.2, statScale: 0.85 },
  D: { rank: "D", title: "Awakened Tactician", aggression: 1.1, guardPriority: 1, magePriority: 0.95, counterWeight: 0.45, metaWeightScale: 0.4, randomness: 1.6, statScale: 0.92 },
  C: { rank: "C", title: "Rift Warden", aggression: 1.15, guardPriority: 1.15, magePriority: 1.05, counterWeight: 0.65, metaWeightScale: 0.6, randomness: 1.1, statScale: 1 },
  B: { rank: "B", title: "Coliseum Duelist", aggression: 1.25, guardPriority: 1.2, magePriority: 1.15, counterWeight: 0.85, metaWeightScale: 0.8, randomness: 0.7, statScale: 1.05 },
  A: { rank: "A", title: "Vanguard Commander", aggression: 1.35, guardPriority: 1.3, magePriority: 1.25, counterWeight: 1.1, metaWeightScale: 1, randomness: 0.4, statScale: 1.12 },
  S: { rank: "S", title: "Monarch Contender", aggression: 1.45, guardPriority: 1.35, magePriority: 1.35, counterWeight: 1.35, metaWeightScale: 1.25, randomness: 0.15, statScale: 1.2 },
  ASCENDED: { rank: "ASCENDED", title: "Astral Sovereign", aggression: 1.55, guardPriority: 1.45, magePriority: 1.45, counterWeight: 1.6, metaWeightScale: 1.5, randomness: 0.05, statScale: 1.28 }
};
function getAiRankProfile(rank) {
  const normalized = String(rank ?? "B").toUpperCase();
  return AI_RANK_PROFILES[normalized] ?? AI_RANK_PROFILES.B;
}
function buildAiOpponentPoolForRank(db, rank) {
  const profile = getAiRankProfile(rank);
  const active = Object.values(db.global_cards).filter((c) => c.active);
  const metaRates = db.ai_meta_snapshot?.card_win_rates ?? {};
  const sorted = [...active].sort((a, b) => {
    const aScore = (metaRates[a.id]?.deltaWeight ?? 0) + a.atk + a.def;
    const bScore = (metaRates[b.id]?.deltaWeight ?? 0) + b.atk + b.def;
    return profile.counterWeight >= 1 ? bScore - aScore : aScore - bScore;
  });
  return sorted.slice(0, 6).map((c) => ({
    id: c.id,
    name: c.name,
    rarity: c.rarity,
    atk: Math.max(1, Math.round(c.atk * profile.statScale)),
    def: Math.max(1, Math.round(c.def * profile.statScale)),
    hp: c.hp,
    special: c.special,
    penaltyTag: c.penaltyTag,
    mythicPenalty: c.mythicPenalty,
    upgradeLevel: c.upgradeLevel,
    sourceCardId: c.sourceCardId,
    artSourceName: c.artSourceName,
    effectId: c.effectId,
    starTier: c.starTier,
    artMotifKey: c.artMotifKey,
    visualColor: c.visualColor,
    shadowExtractable: c.shadowExtractable
  }));
}
function createEmptyDb(preserveAuditLogs = [], preserveBackups = []) {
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
    lobbies_2v2: {},
    global_cards: createDefaultGlobalCards(),
    effect_registry: createDefaultEffectRegistry(),
    pack_config: structuredClone(DEFAULT_PACK_CONFIG),
    scenarios: createDefaultScenarios(),
    scenario_participation: [],
    season_config: {
      season_id: 1,
      season_day: INITIAL_PLAYER_STATE.seasonDay,
      season_total_days: SEASON_LENGTH_DAYS,
      season_new_gods_ascended: INITIAL_PLAYER_STATE.seasonNewGodsAscended,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    },
    archived_leaderboards: [],
    admin_audit_logs: preserveAuditLogs,
    db_backups: preserveBackups,
    bot_sessions: {},
    store_config: {
      priceOverrides: {},
      playerPriceOverrides: {},
      playerFreeGrants: {},
      pendingInvoices: {}
    },
    game_config: { ...DEFAULT_GAME_CONFIG }
  };
}
function cardRoleToInventoryClass(card) {
  if (card.classType) return card.classType;
  const role = getCardRole(card.special);
  if (role === "STRIKE") return "WARRIOR";
  if (role === "GUARD") return "SENTINEL";
  return "MAGE";
}
function shadowCardToInventoryRecord(playerId, card) {
  const hp = getCardDisplayHp(card);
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
      baseHp: card.baseHp ?? hp
    },
    mastery: 0,
    level: card.upgradeLevel ?? 0,
    burned_from: [],
    equipped: card.equipped,
    special: card.special,
    mythic_penalty: card.mythicPenalty,
    penalty_tag: card.penaltyTag,
    art_source_name: card.artSourceName,
    effect_id: card.effectId,
    star_tier: card.starTier,
    art_motif_key: card.artMotifKey,
    visual_color: card.visualColor,
    max_upgrade_cap: card.maxUpgradeCap,
    burn_value: card.burnValue,
    shadow_extractable: card.shadowExtractable
  };
}
function inventoryRecordToShadowCard(rec) {
  return {
    id: rec.card_id,
    name: rec.name,
    rarity: rec.rarity,
    cost: rec.rarity === "SHADOW" ? 4 : rec.rarity === "LEGENDARY" ? 4 : rec.rarity === "MYTHIC" ? 3 : 2,
    power: `ATK ${rec.stats.atk}`,
    atk: rec.stats.atk,
    def: rec.stats.def,
    hp: rec.stats.hp,
    baseAtk: rec.stats.baseAtk,
    baseDef: rec.stats.baseDef,
    baseHp: rec.stats.baseHp,
    special: rec.special,
    penaltyTag: rec.penalty_tag,
    mythicPenalty: rec.mythic_penalty,
    upgradeLevel: rec.level,
    artSourceName: rec.art_source_name,
    classType: rec.class,
    starTier: rec.star_tier,
    effectId: rec.effect_id,
    artMotifKey: rec.art_motif_key,
    visualColor: rec.visual_color,
    maxUpgradeCap: rec.max_upgrade_cap,
    burnValue: rec.burn_value,
    shadowExtractable: rec.shadow_extractable,
    equipped: rec.equipped
  };
}
var ServerStore = class {
  constructor(filePath = path.resolve(process.cwd(), ".data", "ascended-db.json")) {
    this.db = createEmptyDb();
    this.loaded = false;
    this.mutex = Promise.resolve();
    this.filePath = filePath;
  }
  getFilePath() {
    return this.filePath;
  }
  async ensureLoaded() {
    if (this.loaded) return;
    this.loaded = true;
    if (!this.filePath) return;
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      const defaults = createEmptyDb();
      this.db = {
        ...defaults,
        ...parsed,
        global_cards: parsed.global_cards && Object.keys(parsed.global_cards).length > 0 ? parsed.global_cards : defaults.global_cards,
        effect_registry: parsed.effect_registry && Object.keys(parsed.effect_registry).length > 0 ? parsed.effect_registry : defaults.effect_registry,
        pack_config: parsed.pack_config ?? defaults.pack_config,
        scenarios: parsed.scenarios && Object.keys(parsed.scenarios).length > 0 ? parsed.scenarios : defaults.scenarios,
        season_config: parsed.season_config ?? defaults.season_config,
        store_config: {
          priceOverrides: parsed.store_config?.priceOverrides ?? {},
          playerPriceOverrides: parsed.store_config?.playerPriceOverrides ?? {},
          playerFreeGrants: parsed.store_config?.playerFreeGrants ?? {},
          pendingInvoices: parsed.store_config?.pendingInvoices ?? {}
        },
        game_config: {
          ...DEFAULT_GAME_CONFIG,
          ...parsed.game_config ?? {}
        }
      };
    } catch {
      await this.flushToDisk();
    }
  }
  async flushToDisk() {
    if (!this.filePath) return;
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(this.db), "utf8");
    await fs.rename(tmpPath, this.filePath);
  }
  /**
   * Serialized atomic transaction wrapper (prevents concurrent race conditions / double spend).
   */
  async runTransaction(fn) {
    let release;
    const prev = this.mutex;
    this.mutex = new Promise((resolve) => {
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
        this.db = snapshot;
        throw err;
      }
    } finally {
      release();
    }
  }
  async readOnly(fn) {
    await this.mutex;
    await this.ensureLoaded();
    return fn(this.db);
  }
};
function appendLedgerEntry(db, params) {
  const entry = {
    id: `led-${crypto3.randomBytes(8).toString("hex")}`,
    player_id: params.player_id,
    delta_type: params.delta_type,
    delta_amount: params.delta_amount,
    balance_after: params.balance_after,
    reason: params.reason,
    battle_id: params.battle_id,
    timestamp: params.nowIso ?? (/* @__PURE__ */ new Date()).toISOString()
  };
  db.ledger.push(entry);
  return entry;
}
function appendAdminAuditLog(db, params) {
  const rec = {
    id: `aud-${crypto3.randomBytes(8).toString("hex")}`,
    admin_id: params.admin_id,
    action: params.action,
    target: params.target,
    payload: params.payload,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    ip: params.ip,
    result: params.result,
    ...params.details ? { details: params.details.slice(0, 300) } : {}
  };
  db.admin_audit_logs.push(rec);
  return rec;
}
function getActiveScenarioForPlayer(db, player) {
  const candidates = Object.values(db.scenarios).filter((s) => s.active);
  if (candidates.length === 0) return null;
  const exact = candidates.find(
    (s) => s.season_id === player.season_id && player.scenario_day >= s.day_start && player.scenario_day <= s.day_end
  );
  return exact ?? candidates.find(
    (s) => player.scenario_day >= s.day_start && player.scenario_day <= s.day_end
  ) ?? candidates[0] ?? null;
}
function upsertPlayerLeaderboardEntry(db, player) {
  const key = `${player.season_id}:${player.player_id}`;
  const eligible = isPlayerAscensionEligible({
    rank: player.rank,
    rp: player.rp,
    seasonDay: player.season_day,
    seasonTotalDays: player.season_total_days,
    ascensionStatus: player.ascension_status,
    seasonNewGodsAscended: player.season_new_gods_ascended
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
    updated_at: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function createInitialPlayerInDb(db, params) {
  const existingPlayerId = db.telegramIndex[params.telegramId];
  if (existingPlayerId && db.players[existingPlayerId]) {
    const existing = db.players[existingPlayerId];
    if (params.username && params.username !== existing.username && params.telegramId !== "preview-user") {
      existing.username = params.username;
      existing.updated_at = (/* @__PURE__ */ new Date()).toISOString();
    }
    return existing;
  }
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const playerId = `plr-${crypto3.createHash("sha256").update(params.telegramId).digest("hex").slice(0, 16)}`;
  const player = {
    player_id: playerId,
    telegram_id: params.telegramId,
    username: params.username || INITIAL_PLAYER_STATE.username,
    rp: INITIAL_PLAYER_STATE.rp,
    rank: INITIAL_PLAYER_STATE.rank,
    peak_rank: INITIAL_PLAYER_STATE.peakRank,
    peak_rp: INITIAL_PLAYER_STATE.peakRp,
    wins: INITIAL_PLAYER_STATE.wins,
    losses: INITIAL_PLAYER_STATE.losses,
    streak: INITIAL_PLAYER_STATE.streak,
    cores: INITIAL_PLAYER_STATE.cores,
    insight: INITIAL_PLAYER_STATE.insight,
    max_insight: INITIAL_PLAYER_STATE.maxInsight,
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
    deck_slots: [...INITIAL_PLAYER_STATE.deckSlots],
    unlocked_foils: [...INITIAL_PLAYER_STATE.unlockedFoils],
    equipped_foil: INITIAL_PLAYER_STATE.equippedFoil,
    equipped_skill_ids: [...INITIAL_PLAYER_STATE.equippedSkillIds],
    skill_levels: { ...INITIAL_PLAYER_STATE.skillLevels },
    pack_open_count: INITIAL_PLAYER_STATE.packOpenCount,
    living_card_art: false,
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
    updated_at: nowIso
  };
  db.telegramIndex[params.telegramId] = playerId;
  db.players[playerId] = player;
  const invRecords = [];
  const shadowRecords = [];
  for (const card of INITIAL_DECK) {
    if (card.rarity === "SHADOW") {
      const originalId = card.sourceCardId ?? card.id;
      shadowRecords.push({
        id: `shd-${playerId}-${originalId}`,
        player_id: playerId,
        original_card_id: originalId,
        monochrome_copy_data: { ...card, sourceCardId: originalId },
        frozen_stats: {
          atk: card.atk,
          def: card.def,
          hp: getCardDisplayHp(card)
        },
        extracted_at: nowIso
      });
    } else {
      invRecords.push(shadowCardToInventoryRecord(playerId, card));
    }
  }
  db.cards_inventory[playerId] = invRecords;
  db.shadow_cards[playerId] = shadowRecords;
  appendLedgerEntry(db, {
    player_id: playerId,
    delta_type: "CORES",
    delta_amount: player.cores,
    balance_after: player.cores,
    reason: "INITIAL_GRANT",
    nowIso
  });
  appendLedgerEntry(db, {
    player_id: playerId,
    delta_type: "RP",
    delta_amount: player.rp,
    balance_after: player.rp,
    reason: "INITIAL_RANK_POINTS",
    nowIso
  });
  appendLedgerEntry(db, {
    player_id: playerId,
    delta_type: "INSIGHT",
    delta_amount: player.insight,
    balance_after: player.insight,
    reason: "INITIAL_INSIGHT",
    nowIso
  });
  upsertPlayerLeaderboardEntry(db, player);
  return player;
}
function getPlayerCombinedDeck(db, playerId) {
  const shadows = (db.shadow_cards[playerId] ?? []).map((s) => ({
    ...s.monochrome_copy_data
  }));
  const normal = (db.cards_inventory[playerId] ?? []).map(inventoryRecordToShadowCard);
  const player = db.players[playerId];
  const equippedSet = new Set((player?.deck_slots ?? []).filter((id) => id !== null));
  const combined = [...shadows, ...normal].map((c) => ({
    ...c,
    equipped: equippedSet.has(c.id)
  }));
  return combined;
}
function syncPlayerFromClientDeckMutation(db, playerId, nextState) {
  const player = db.players[playerId];
  if (!player) return;
  const existingShadows = new Map(
    (db.shadow_cards[playerId] ?? []).map((s) => [s.monochrome_copy_data.id, s])
  );
  const nextShadows = [];
  const nextInventory = [];
  for (const card of nextState.deck) {
    if (card.rarity === "SHADOW") {
      const existing = existingShadows.get(card.id);
      if (existing) {
        nextShadows.push({
          ...existing,
          monochrome_copy_data: {
            ...existing.monochrome_copy_data,
            equipped: card.equipped
          }
        });
      } else {
        const origId = card.sourceCardId ?? card.id;
        if (!nextShadows.some((s) => s.original_card_id === origId)) {
          nextShadows.push({
            id: `shd-${playerId}-${origId}`,
            player_id: playerId,
            original_card_id: origId,
            monochrome_copy_data: { ...card, sourceCardId: origId },
            frozen_stats: {
              atk: card.atk,
              def: card.def,
              hp: getCardDisplayHp(card)
            },
            extracted_at: (/* @__PURE__ */ new Date()).toISOString()
          });
        }
      }
    } else {
      const existingInv = (db.cards_inventory[playerId] ?? []).find((r) => r.card_id === card.id);
      const rec = shadowCardToInventoryRecord(playerId, card);
      if (existingInv) {
        rec.burned_from = [...existingInv.burned_from];
        rec.mastery = existingInv.mastery;
      }
      nextInventory.push(rec);
    }
  }
  db.shadow_cards[playerId] = nextShadows;
  db.cards_inventory[playerId] = nextInventory;
  player.deck_slots = [...nextState.deckSlots];
  player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
}
function toClientPlayerState(db, playerId) {
  const p = db.players[playerId];
  if (!p) return INITIAL_PLAYER_STATE;
  const deck = getPlayerCombinedDeck(db, playerId);
  const deckIds = new Set(deck.map((c) => c.id));
  const deckSlots = Array.from({ length: 5 }, (_, i) => {
    const id = p.deck_slots[i] ?? null;
    return id && deckIds.has(id) ? id : null;
  });
  return {
    username: p.username,
    rank: p.rank,
    ladderRank: getEstimatedLadderRank(p.rp, p.rank),
    rp: p.rp,
    wins: p.wins,
    losses: p.losses,
    peakRank: p.peak_rank,
    peakRp: p.peak_rp,
    seasonNumber: p.season_id,
    seasonDay: p.season_day,
    seasonTotalDays: p.season_total_days,
    seasonNewGodsAscended: p.season_new_gods_ascended,
    ascensionStatus: p.ascension_status,
    godTier: p.divine_rank,
    lastRankTransition: p.last_rank_transition,
    atk: p.atk,
    def: p.def,
    cores: p.cores,
    insight: p.insight,
    maxInsight: p.max_insight,
    streak: p.streak,
    watchers: p.watchers,
    scenarioDay: p.scenario_day,
    scenarioTotalDays: p.scenario_total_days,
    scenarioTitle: p.scenario_title,
    hiddenRuleRevealed: p.hidden_rule_revealed,
    hiddenRuleText: p.hidden_rule_text,
    lastDuelResult: p.last_duel_result,
    scanlinesEnabled: p.scanlines_enabled,
    particlesEnabled: p.particles_enabled,
    deck,
    deckSlots,
    unlockedFoils: [...p.unlocked_foils],
    equippedFoil: p.equipped_foil,
    equippedSkillIds: [...p.equipped_skill_ids],
    skillLevels: { ...p.skill_levels },
    packOpenCount: p.pack_open_count,
    livingCardArt: Boolean(p.living_card_art || p.unlocked_living_art),
    storeUnlocks: [...p.store_unlocks ?? []],
    storeGiftedItems: [...p.store_gifted_items ?? []],
    eliteAuraUnlocked: Boolean(p.elite_aura_unlocked),
    emotePackUnlocked: Boolean(p.emote_pack_unlocked),
    founderBundleUnlocked: Boolean(p.founder_bundle_unlocked)
  };
}
function ensureStoreConfig(db) {
  if (!db.store_config) {
    db.store_config = {
      priceOverrides: {},
      playerPriceOverrides: {},
      playerFreeGrants: {},
      pendingInvoices: {}
    };
  }
  return db.store_config;
}
function buildPlayerStoreCatalog(db, playerId) {
  const player = db.players[playerId];
  const cfg = ensureStoreConfig(db);
  const tgId = player?.telegram_id ?? "";
  const clientState = toClientPlayerState(db, playerId);
  const freeGrants = new Set(cfg.playerFreeGrants[tgId] ?? []);
  const playerPrices = cfg.playerPriceOverrides[tgId] ?? {};
  return STORE_CATALOG.map((item) => {
    const owned = isStoreItemOwned(clientState, item.id);
    const playerOverride = playerPrices[item.id];
    const globalOverride = cfg.priceOverrides[item.id];
    const isFreeGranted = freeGrants.has(item.id) || (player?.store_gifted_items ?? []).includes(item.id);
    const rawStars = isFreeGranted ? 0 : playerOverride !== void 0 ? playerOverride : globalOverride !== void 0 ? globalOverride : item.defaultStars;
    const effectiveStars = Math.max(0, Math.round(rawStars));
    const isGiftedFree = !owned && effectiveStars === 0;
    const isPriceless = !owned && effectiveStars === 0 && !isFreeGranted;
    return {
      ...item,
      effectiveStars,
      isGiftedFree,
      isPriceless,
      gifted: isFreeGranted && owned ? true : isFreeGranted,
      owned
    };
  });
}
function applyStoreUnlockToPlayerRecord(db, playerId, itemId, opts) {
  const p = db.players[playerId];
  if (!p) return null;
  const current = toClientPlayerState(db, playerId);
  const next = applyStoreUnlockToState(current, itemId);
  p.living_card_art = Boolean(next.livingCardArt);
  p.unlocked_living_art = Boolean(next.livingCardArt);
  p.elite_aura_unlocked = Boolean(next.eliteAuraUnlocked);
  p.emote_pack_unlocked = Boolean(next.emotePackUnlocked);
  p.founder_bundle_unlocked = Boolean(next.founderBundleUnlocked);
  p.store_unlocks = [...next.storeUnlocks ?? []];
  if (opts?.gifted) {
    const giftedSet = new Set(p.store_gifted_items ?? []);
    giftedSet.add(itemId);
    p.store_gifted_items = Array.from(giftedSet);
  }
  p.unlocked_foils = [...next.unlockedFoils];
  p.equipped_foil = next.equippedFoil;
  p.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  return toClientPlayerState(db, playerId);
}
function buildServerSRankLeaderboard(db, playerId) {
  const player = db.players[playerId];
  const clientPlayer = toClientPlayerState(db, playerId);
  const baseEntries = getS_RankLeaderboard(clientPlayer);
  const realSRankEntries = Object.values(db.leaderboard_season).filter(
    (entry) => entry.season_id === (player?.season_id ?? 1) && entry.player_id !== playerId && (entry.rp >= 5e3 || entry.rank === "S" || entry.rank === "ASCENDED")
  ).map((entry) => ({
    username: entry.username,
    rank: entry.rank,
    rp: entry.rp,
    wins: entry.wins,
    losses: entry.losses,
    streak: entry.streak,
    isPlayer: false
  }));
  const merged = [...baseEntries, ...realSRankEntries].sort((a, b) => b.rp - a.rp);
  const idx = merged.findIndex((e) => e.isPlayer);
  return {
    entries: merged,
    position: idx >= 0 ? idx + 1 : null,
    seasonId: player?.season_id ?? 1,
    ascensionEligible: player?.ascension_eligible ?? false
  };
}

// server/adminService.ts
function getAdminTelegramIds() {
  const raw = process.env.ADMIN_TELEGRAM_IDS ?? "";
  const ids = raw.split(",").map((s) => s.trim()).filter((s) => /^\d{3,20}$/.test(s));
  return new Set(ids);
}
function isAdminTelegramId(telegramId) {
  if (telegramId === null || telegramId === void 0) return false;
  const normalized = String(telegramId).trim();
  if (!/^\d{3,20}$/.test(normalized)) return false;
  return getAdminTelegramIds().has(normalized);
}
function getAdminGroupChatId() {
  const raw = process.env.ADMIN_GROUP_CHAT_ID?.trim();
  if (!raw || !/^-?\d{4,24}$/.test(raw)) return null;
  return raw;
}
function getTelegramWebhookSecret() {
  const raw = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  return raw && raw.length >= 8 ? raw : null;
}
function getAdminSummary(db) {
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
    auditLogCount: db.admin_audit_logs.length
  };
}
function adminCreateEffect(db, actor, rawPayload) {
  const res = validateAndBuildEffect(rawPayload, db.effect_registry);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "CREATE_EFFECT",
      target: String(rawPayload.name ?? "unknown"),
      payload: rawPayload,
      ip: actor.ip,
      result: "REJECTED",
      details: res.error
    });
    return { ok: false, status: 400, error: res.error };
  }
  db.effect_registry[res.effect.effect_id] = res.effect;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "CREATE_EFFECT",
    target: res.effect.effect_id,
    payload: rawPayload,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 201,
    data: {
      effect: res.effect,
      totalEffects: Object.keys(db.effect_registry).length
    }
  };
}
function adminCreateCard(db, actor, rawPayload) {
  const res = validateAndBuildCard(rawPayload, db.effect_registry, actor.adminId);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "CREATE_CARD",
      target: String(rawPayload.name ?? "unknown"),
      payload: rawPayload,
      ip: actor.ip,
      result: "REJECTED",
      details: res.error
    });
    return { ok: false, status: 400, error: res.error };
  }
  if (db.global_cards[res.card.id]) {
    const err = `Card ID '${res.card.id}' already exists.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "CREATE_CARD",
      target: res.card.id,
      payload: rawPayload,
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 409, error: err };
  }
  db.global_cards[res.card.id] = res.card;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "CREATE_CARD",
    target: res.card.id,
    payload: rawPayload,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 201,
    data: {
      card: res.card,
      totalCards: Object.keys(db.global_cards).length
    }
  };
}
function adminEditCard(db, actor, cardId, updates) {
  const existing = db.global_cards[cardId];
  if (!existing) {
    const err = `Card '${cardId}' not found in global registry.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "EDIT_CARD",
      target: cardId,
      payload: updates,
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const mergedPayload = {
    id: existing.id,
    name: updates.name ?? existing.name,
    classType: updates.classType ?? updates.class ?? existing.classType,
    rarity: updates.rarity ?? existing.rarity,
    starTier: updates.starTier ?? updates.stars ?? existing.starTier,
    atk: updates.atk ?? existing.atk,
    def: updates.def ?? existing.def,
    hp: updates.hp ?? existing.hp ?? getCardDisplayHp(existing),
    special: updates.special ?? existing.special,
    effectId: updates.effectId !== void 0 ? updates.effectId : existing.effectId,
    mythicPenalty: updates.mythicPenalty !== void 0 ? updates.mythicPenalty : existing.mythicPenalty,
    packWeight: updates.packWeight ?? existing.packWeight,
    maxUpgradeCap: updates.maxUpgradeCap ?? existing.maxUpgradeCap,
    burnValue: updates.burnValue ?? existing.burnValue,
    maxSupply: updates.maxSupply !== void 0 ? updates.maxSupply : existing.maxSupply,
    mintedCount: updates.mintedCount !== void 0 ? updates.mintedCount : existing.mintedCount,
    shadowExtractable: updates.shadowExtractable ?? existing.shadowExtractable,
    artMotifKey: updates.artMotifKey ?? existing.artMotifKey,
    visualColor: updates.visualColor ?? existing.visualColor
  };
  const validated = validateAndBuildCard(mergedPayload, db.effect_registry, actor.adminId);
  if (!validated.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "EDIT_CARD",
      target: cardId,
      payload: updates,
      ip: actor.ip,
      result: "REJECTED",
      details: validated.error
    });
    return { ok: false, status: 400, error: validated.error };
  }
  const updatedCard = {
    ...validated.card,
    active: updates.active !== void 0 ? Boolean(updates.active) : existing.active,
    created_by: existing.created_by,
    created_at: existing.created_at,
    updated_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.global_cards[cardId] = updatedCard;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "EDIT_CARD",
    target: cardId,
    payload: updates,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { card: updatedCard } };
}
function adminGetCardsPage(db, page = 1, pageSize = 8) {
  const all = Object.values(db.global_cards).sort((a, b) => {
    if (a.created_by !== b.created_by) return a.created_by === "SYSTEM" ? 1 : -1;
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
    cards: all.slice(start, start + safeSize)
  };
}
function adminUpdateGameConfig(db, actor, rawPayload) {
  const current = db.game_config ?? { ...DEFAULT_GAME_CONFIG };
  const res = validateGameConfig(rawPayload, current);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "UPDATE_GAME_CONFIG",
      target: "game_config",
      payload: rawPayload,
      ip: actor.ip,
      result: "REJECTED",
      details: res.error
    });
    return { ok: false, status: 400, error: res.error };
  }
  db.game_config = res.config;
  if (rawPayload.packPrice !== void 0) {
    db.pack_config.packPrice = res.config.packPrice;
    db.pack_config.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  }
  if (rawPayload.seasonTotalDays !== void 0) {
    db.season_config.season_total_days = res.config.seasonTotalDays;
    db.season_config.updated_at = (/* @__PURE__ */ new Date()).toISOString();
    for (const p of Object.values(db.players)) {
      p.season_total_days = res.config.seasonTotalDays;
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "UPDATE_GAME_CONFIG",
    target: "game_config",
    payload: rawPayload,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { gameConfig: db.game_config } };
}
function adminUpdatePackConfig(db, actor, rawPayload) {
  const res = validatePackConfig(rawPayload, db.pack_config);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "UPDATE_PACK_CONFIG",
      target: "pack_config",
      payload: rawPayload,
      ip: actor.ip,
      result: "REJECTED",
      details: res.error
    });
    return { ok: false, status: 400, error: res.error };
  }
  db.pack_config = res.config;
  if (db.game_config && rawPayload.packPrice !== void 0) {
    db.game_config = {
      ...db.game_config,
      packPrice: res.config.packPrice
    };
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "UPDATE_PACK_CONFIG",
    target: "pack_config",
    payload: rawPayload,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { packConfig: db.pack_config } };
}
function adminUpsertScenario(db, actor, rawPayload) {
  const res = validateScenarioInput(rawPayload, db.season_config.season_id);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "UPSERT_SCENARIO",
      target: String(rawPayload.scenario_id ?? rawPayload.title ?? "unknown"),
      payload: rawPayload,
      ip: actor.ip,
      result: "REJECTED",
      details: res.error
    });
    return { ok: false, status: 400, error: res.error };
  }
  const prev = db.scenarios[res.scenario.scenario_id];
  const saved = prev ? { ...res.scenario, created_at: prev.created_at } : res.scenario;
  db.scenarios[saved.scenario_id] = saved;
  if (saved.active) {
    for (const p of Object.values(db.players)) {
      p.scenario_title = saved.title;
      p.hidden_rule_text = saved.hidden_rule_text;
      p.scenario_total_days = saved.day_end;
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "UPSERT_SCENARIO",
    target: saved.scenario_id,
    payload: rawPayload,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: prev ? 200 : 201, data: { scenario: saved } };
}
function adminToggleScenario(db, actor, scenarioId, active) {
  const scen = db.scenarios[scenarioId];
  if (!scen) {
    const err = `Scenario '${scenarioId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "TOGGLE_SCENARIO",
      target: scenarioId,
      payload: { active },
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  scen.active = active;
  scen.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "TOGGLE_SCENARIO",
    target: scenarioId,
    payload: { active },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { scenario: scen } };
}
function findPlayerByTelegramId(db, telegramId) {
  const pid = db.telegramIndex[telegramId.trim()];
  if (!pid) return null;
  return db.players[pid] ?? null;
}
function adminGiftPlayer(db, actor, payload) {
  const tgId = String(payload.telegramId ?? "").trim();
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player with telegram_id '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "GIFT_PLAYER",
      target: tgId,
      payload,
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const cores = payload.cores !== void 0 ? Math.round(Number(payload.cores)) : 0;
  const insight = payload.insight !== void 0 ? Math.round(Number(payload.insight)) : 0;
  const rp = payload.rp !== void 0 ? Math.round(Number(payload.rp)) : 0;
  if (!Number.isFinite(cores) || cores < 0 || cores > 5e4 || !Number.isFinite(insight) || insight < 0 || insight > 50 || !Number.isFinite(rp) || rp < 0 || rp > 5e3) {
    const err = "Gift quantities out of bounds (cores 0..50000, insight 0..50, rp 0..5000).";
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "GIFT_PLAYER",
      target: tgId,
      payload,
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  const granted = {};
  const auditReason = `ADMIN_GIFT:${actor.adminId}${payload.reason ? `:${payload.reason.slice(0, 40)}` : ""}`;
  if (cores > 0) {
    player.cores += cores;
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: "CORES",
      delta_amount: cores,
      balance_after: player.cores,
      reason: auditReason
    });
    granted.cores = cores;
  }
  if (insight > 0) {
    player.insight += insight;
    player.max_insight = Math.max(player.max_insight, player.insight);
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: "INSIGHT",
      delta_amount: insight,
      balance_after: player.insight,
      reason: auditReason
    });
    granted.insight = insight;
  }
  if (rp > 0) {
    player.rp += rp;
    player.rank = getRankForRp(player.rp, player.ascension_status === "ASCENDED");
    player.peak_rp = Math.max(player.peak_rp, player.rp);
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: "RP",
      delta_amount: rp,
      balance_after: player.rp,
      reason: auditReason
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
        action: "GIFT_PLAYER",
        target: tgId,
        payload,
        ip: actor.ip,
        result: "FAILED",
        details: err
      });
      return { ok: false, status: 404, error: err };
    }
    const newCard = {
      ...template,
      id: `${template.id}-gift-${crypto4.randomBytes(3).toString("hex")}`,
      equipped: false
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
        action: "GIFT_PLAYER",
        target: tgId,
        payload,
        ip: actor.ip,
        result: "FAILED",
        details: err
      });
      return { ok: false, status: 404, error: err };
    }
    const shadows = db.shadow_cards[player.player_id] ?? [];
    const existing = shadows.some((s) => s.original_card_id === template.id);
    if (existing) {
      const err = `Player already owns Shadow extraction of '${template.id}'.`;
      appendAdminAuditLog(db, {
        admin_id: actor.adminId,
        action: "GIFT_PLAYER",
        target: tgId,
        payload,
        ip: actor.ip,
        result: "REJECTED",
        details: err
      });
      return { ok: false, status: 409, error: err };
    }
    const frozenAtk = Math.max(1, Math.floor(template.atk * 0.8));
    const frozenDef = Math.max(1, Math.floor(template.def * 0.8));
    const frozenHp = Math.max(1, Math.floor(getCardDisplayHp(template) * 0.8));
    const shadowCard = {
      ...template,
      id: `shadow-${template.id}-${crypto4.randomBytes(2).toString("hex")}`,
      sourceCardId: template.id,
      artSourceName: template.artSourceName ?? template.name,
      name: template.name.startsWith("Shadow ") ? template.name : `Shadow ${template.name}`,
      rarity: "SHADOW",
      atk: frozenAtk,
      def: frozenDef,
      hp: frozenHp,
      penaltyTag: "FROZEN -20%",
      upgradeLevel: 0,
      equipped: false
    };
    shadows.push({
      id: `shd-${player.player_id}-${template.id}`,
      player_id: player.player_id,
      original_card_id: template.id,
      monochrome_copy_data: shadowCard,
      frozen_stats: { atk: frozenAtk, def: frozenDef, hp: frozenHp },
      extracted_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    db.shadow_cards[player.player_id] = shadows;
    granted.shadowCardId = shadowCard.id;
    granted.shadowCardName = shadowCard.name;
  }
  if (Object.keys(granted).length === 0) {
    const err = "Specify at least one gift item (cores, insight, rp, cardId, or shadowCardId).";
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "GIFT_PLAYER",
      target: tgId,
      payload,
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "GIFT_PLAYER",
    target: tgId,
    payload: { ...payload, granted },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { playerId: player.player_id, telegramId: tgId, granted }
  };
}
function adminBanPlayer(db, actor, telegramId, reason, confirmationPhrase) {
  const tgId = telegramId.trim();
  const expectedPhrase = `CONFIRM BAN ${tgId}`;
  if (confirmationPhrase.trim() !== expectedPhrase) {
    const err = `Confirmation required. Provide exact phrase: "${expectedPhrase}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "BAN_PLAYER",
      target: tgId,
      payload: { reason, confirmationPhrase },
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "BAN_PLAYER",
      target: tgId,
      payload: { reason },
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const cleanReason = (reason || "Admin enforcement ban").trim().slice(0, 160);
  player.banned = true;
  player.ban_reason = cleanReason;
  player.banned_at = (/* @__PURE__ */ new Date()).toISOString();
  player.banned_by = actor.adminId;
  player.updated_at = player.banned_at;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "BAN_PLAYER",
    target: tgId,
    payload: { reason: cleanReason },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { telegramId: tgId, banned: true, reason: cleanReason } };
}
function adminUnbanPlayer(db, actor, telegramId) {
  const tgId = telegramId.trim();
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "UNBAN_PLAYER",
      target: tgId,
      payload: {},
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  player.banned = false;
  player.ban_reason = null;
  player.banned_at = null;
  player.banned_by = null;
  player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "UNBAN_PLAYER",
    target: tgId,
    payload: {},
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { telegramId: tgId, banned: false } };
}
function adminAscendPlayer(db, actor, telegramId, divineRankInput, confirmationPhrase) {
  const tgId = telegramId.trim();
  const expectedPhrase = `CONFIRM ASCEND ${tgId}`;
  if (confirmationPhrase.trim() !== expectedPhrase) {
    const err = `Confirmation required. Provide exact phrase: "${expectedPhrase}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "ASCEND_PLAYER",
      target: tgId,
      payload: { divineRankInput, confirmationPhrase },
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "ASCEND_PLAYER",
      target: tgId,
      payload: { divineRankInput },
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const divineRank = PANTHEON_DIVINE_RANKS.includes(divineRankInput) ? divineRankInput : "Watchers";
  const targetRp = Math.max(7e3, player.rp);
  const rpDelta = targetRp - player.rp;
  player.rp = targetRp;
  player.peak_rp = Math.max(player.peak_rp, targetRp);
  player.rank = "ASCENDED";
  player.peak_rank = "ASCENDED";
  player.ascension_status = "ASCENDED";
  player.divine_rank = divineRank;
  player.last_duel_result = `Admin Ascended to Pantheon (${divineRank}) by Commander.`;
  player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  if (rpDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: "RP",
      delta_amount: rpDelta,
      balance_after: player.rp,
      reason: `ADMIN_ASCEND:${actor.adminId}`
    });
  }
  upsertPlayerLeaderboardEntry(db, player);
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "ASCEND_PLAYER",
    target: tgId,
    payload: { divineRank, rpDelta },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: {
      telegramId: tgId,
      rank: player.rank,
      divineRank,
      rp: player.rp
    }
  };
}
function adminUpdateSeason(db, actor, payload) {
  const nextTotal = payload.seasonTotalDays !== void 0 ? Number(payload.seasonTotalDays) : db.season_config.season_total_days;
  const nextDay = payload.seasonDay !== void 0 ? Number(payload.seasonDay) : db.season_config.season_day;
  if (!Number.isInteger(nextTotal) || nextTotal < 7 || nextTotal > 365) {
    const err = "seasonTotalDays must be an integer between 7 and 365.";
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "UPDATE_SEASON",
      target: "season_config",
      payload,
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  if (!Number.isInteger(nextDay) || nextDay < 1 || nextDay > nextTotal) {
    const err = `seasonDay must be an integer between 1 and ${nextTotal}.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "UPDATE_SEASON",
      target: "season_config",
      payload,
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  db.season_config.season_day = nextDay;
  db.season_config.season_total_days = nextTotal;
  db.season_config.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  for (const player of Object.values(db.players)) {
    player.season_day = nextDay;
    player.season_total_days = nextTotal;
    upsertPlayerLeaderboardEntry(db, player);
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "UPDATE_SEASON",
    target: "season_config",
    payload: { seasonDay: nextDay, seasonTotalDays: nextTotal },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { season: db.season_config } };
}
function adminResetSeason(db, actor, confirmationPhrase) {
  const expected = "CONFIRM RESET SEASON";
  if (confirmationPhrase.trim() !== expected) {
    const err = `Confirmation required. Provide exact phrase: "${expected}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "RESET_SEASON",
      target: `season:${db.season_config.season_id}`,
      payload: { confirmationPhrase },
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  const prevSeasonId = db.season_config.season_id;
  const sRankEntries = Object.values(db.leaderboard_season).filter((e) => e.season_id === prevSeasonId && (e.rp >= 5e3 || e.rank === "S" || e.rank === "ASCENDED")).sort((a, b) => b.rp - a.rp);
  db.archived_leaderboards.push({
    archive_id: `arch-${prevSeasonId}-${crypto4.randomBytes(4).toString("hex")}`,
    season_id: prevSeasonId,
    archived_at: (/* @__PURE__ */ new Date()).toISOString(),
    archived_by: actor.adminId,
    entries: sRankEntries
  });
  const nextSeasonId = prevSeasonId + 1;
  db.season_config = {
    season_id: nextSeasonId,
    season_day: 1,
    season_total_days: db.season_config.season_total_days,
    season_new_gods_ascended: 0,
    updated_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  let mortalsReset = 0;
  let godsPreserved = 0;
  for (const player of Object.values(db.players)) {
    player.season_id = nextSeasonId;
    player.season_day = 1;
    player.season_new_gods_ascended = 0;
    player.streak = 0;
    if (player.rank === "ASCENDED" || player.ascension_status === "ASCENDED") {
      godsPreserved += 1;
      player.last_duel_result = `Season ${nextSeasonId} opened \xB7 Pantheon seat preserved.`;
    } else {
      mortalsReset += 1;
      const nextRp = Math.max(0, Math.round(player.rp * 0.6));
      const rpDelta = nextRp - player.rp;
      player.rp = nextRp;
      player.rank = getRankForRp(nextRp, false);
      player.ascension_status = "NONE";
      player.ascension_eligible = false;
      player.last_duel_result = `Season ${nextSeasonId} opened (${nextRp} RP soft-reset).`;
      if (rpDelta !== 0) {
        appendLedgerEntry(db, {
          player_id: player.player_id,
          delta_type: "RP",
          delta_amount: rpDelta,
          balance_after: player.rp,
          reason: `SEASON_${nextSeasonId}_SOFT_RESET`
        });
      }
    }
    player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
    upsertPlayerLeaderboardEntry(db, player);
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "RESET_SEASON",
    target: `season:${nextSeasonId}`,
    payload: { prevSeasonId, nextSeasonId, archivedEntries: sRankEntries.length, mortalsReset, godsPreserved },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: {
      newSeasonId: nextSeasonId,
      archivedEntries: sRankEntries.length,
      mortalsReset,
      godsPreserved
    }
  };
}
function adminResetLeaderboard(db, actor, confirmationPhrase) {
  const expected = "CONFIRM RESET LEADERBOARD";
  if (confirmationPhrase.trim() !== expected) {
    const err = `Confirmation required. Provide exact phrase: "${expected}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "RESET_LEADERBOARD",
      target: `leaderboard:${db.season_config.season_id}`,
      payload: { confirmationPhrase },
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  const seasonId = db.season_config.season_id;
  const currentEntries = Object.values(db.leaderboard_season).filter((e) => e.season_id === seasonId);
  db.archived_leaderboards.push({
    archive_id: `arch-lb-${seasonId}-${crypto4.randomBytes(4).toString("hex")}`,
    season_id: seasonId,
    archived_at: (/* @__PURE__ */ new Date()).toISOString(),
    archived_by: actor.adminId,
    entries: currentEntries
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
    action: "RESET_LEADERBOARD",
    target: `leaderboard:${seasonId}`,
    payload: { seasonId, archivedEntries: currentEntries.length, clearedEntries },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { seasonId, archivedEntries: currentEntries.length, clearedEntries }
  };
}
async function adminResetDatabase(db, storeFilePath, actor, confirmationPhrase, secondConfirmationPhrase) {
  const expected = "CONFIRM FULL DB RESET";
  if (confirmationPhrase.trim() !== expected || secondConfirmationPhrase.trim() !== expected) {
    const err = `Double confirmation required. Provide exact phrase "${expected}" for both confirmationPhrase and secondConfirmationPhrase.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "RESET_DATABASE",
      target: "GLOBAL_DB",
      payload: { confirmationPhrase, secondConfirmationPhrase },
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  const backupId = `bak-${Date.now()}-${crypto4.randomBytes(4).toString("hex")}`;
  let backupPath = null;
  if (storeFilePath) {
    const backupDir = path2.join(path2.dirname(storeFilePath), "backups");
    await fs2.mkdir(backupDir, { recursive: true });
    backupPath = path2.join(backupDir, `${backupId}.json`);
    await fs2.writeFile(backupPath, JSON.stringify(db), "utf8");
  }
  const backupRecord = {
    backup_id: backupId,
    created_at: (/* @__PURE__ */ new Date()).toISOString(),
    created_by: actor.adminId,
    reason: "PRE_FULL_DB_RESET_SAFETY_BACKUP",
    file_path: backupPath,
    player_count: Object.keys(db.players).length,
    ledger_count: db.ledger.length
  };
  const preservedAudits = [...db.admin_audit_logs];
  const preservedBackups = [...db.db_backups, backupRecord];
  const fresh = createEmptyDb(preservedAudits, preservedBackups);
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
    action: "RESET_DATABASE",
    target: "GLOBAL_DB",
    payload: { backupId, backupPath },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { backup: backupRecord } };
}
function buildPlayerReport(db, telegramId) {
  const player = findPlayerByTelegramId(db, telegramId);
  if (!player) return null;
  const cards = db.cards_inventory[player.player_id] ?? [];
  const shadowCards = db.shadow_cards[player.player_id] ?? [];
  const ledgerHistory = db.ledger.filter((e) => e.player_id === player.player_id);
  const battles = Object.values(db.battles).filter((b) => b.player_ids.includes(player.player_id)).slice(-15).map((b) => ({
    battle_id: b.battle_id,
    mode: b.mode,
    status: b.status,
    turn: b.duel_state.turn,
    winner: b.duel_state.winner,
    created_at: b.created_at
  }));
  const anomalies = db.anticheat_logs.filter(
    (a) => a.player_id === player.player_id || a.telegram_id === player.telegram_id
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
      flag_reason: player.flag_reason
    },
    cardsCount: cards.length,
    shadowCardsCount: shadowCards.length,
    cards,
    shadowCards,
    battles,
    ledgerCount: ledgerHistory.length,
    recentLedger: ledgerHistory.slice(-25),
    ledgerDrift: drift,
    anomalies
  };
}
function buildSeasonReport(db) {
  const players = Object.values(db.players);
  const gods = players.filter((p) => p.rank === "ASCENDED");
  const sRank = players.filter((p) => p.rank === "S" || p.rp >= 5e3).sort((a, b) => b.rp - a.rp).slice(0, 50).map((p, i) => ({
    position: i + 1,
    telegram_id: p.telegram_id,
    username: p.username,
    rank: p.rank,
    rp: p.rp,
    wins: p.wins,
    losses: p.losses
  }));
  const scenarioReports = Object.values(db.scenarios).map((s) => {
    const parts = db.scenario_participation.filter((r) => r.scenario_id === s.scenario_id);
    const byDay = {};
    for (const r of parts) {
      byDay[r.day] = byDay[r.day] ?? { attempts: 0, clears: 0 };
      byDay[r.day].attempts += 1;
      if (r.cleared) byDay[r.day].clears += 1;
    }
    return {
      scenario_id: s.scenario_id,
      title: s.title,
      active: s.active,
      day_range: `${s.day_start}-${s.day_end}`,
      hidden_rule_text: s.hidden_rule_text,
      totalAttempts: parts.length,
      totalClears: parts.filter((p) => p.cleared).length,
      byDay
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
      entriesCount: a.entries.length
    }))
  };
}
function buildEconomyReport(db) {
  const players = Object.values(db.players);
  const totalCoresInCirculation = players.reduce((acc, p) => acc + p.cores, 0);
  let coresMinted = 0;
  let coresSpent = 0;
  for (const entry of db.ledger) {
    if (entry.delta_type === "CORES") {
      if (entry.delta_amount > 0) coresMinted += entry.delta_amount;
      else coresSpent += Math.abs(entry.delta_amount);
    }
  }
  const rarityDistribution = {};
  const cardDropDistribution = {};
  for (const open of db.packs_openings) {
    for (const drop of open.cards_dropped) {
      rarityDistribution[drop.rarity] = (rarityDistribution[drop.rarity] ?? 0) + 1;
      cardDropDistribution[drop.name] = (cardDropDistribution[drop.name] ?? 0) + 1;
    }
  }
  const driftPlayers = players.map((p) => ({
    telegram_id: p.telegram_id,
    username: p.username,
    ...checkLedgerDrift(p, db.ledger)
  })).filter((d) => d.hasDrift);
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
      playersWithDrift: driftPlayers
    },
    recentAntiCheatLogs: db.anticheat_logs.slice(-25),
    effectTemplatesCount: EFFECT_TEMPLATES.length
  };
}
function adminSetStorePrice(db, actor, payload) {
  const item = STORE_CATALOG.find((it) => it.id === payload.itemId);
  if (!item) {
    const err = `Unknown store item '${String(payload.itemId)}'.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "SET_STORE_PRICE",
      target: String(payload.itemId),
      payload,
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  const stars = Number(payload.stars);
  if (!Number.isFinite(stars) || !Number.isInteger(stars) || stars < 0 || stars > 5e4) {
    const err = "stars price must be an integer between 0 and 50000.";
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "SET_STORE_PRICE",
      target: item.id,
      payload,
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  const cfg = ensureStoreConfig(db);
  const tgId = payload.telegramId?.trim();
  if (tgId) {
    cfg.playerPriceOverrides[tgId] = cfg.playerPriceOverrides[tgId] ?? {};
    cfg.playerPriceOverrides[tgId][item.id] = stars;
    if (stars > 0 && cfg.playerFreeGrants[tgId]) {
      cfg.playerFreeGrants[tgId] = cfg.playerFreeGrants[tgId].filter((id) => id !== item.id);
    }
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "SET_STORE_PRICE",
      target: `${tgId}:${item.id}`,
      payload: { itemId: item.id, stars, telegramId: tgId },
      ip: actor.ip,
      result: "SUCCESS"
    });
    return {
      ok: true,
      status: 200,
      data: { itemId: item.id, stars, scope: "player", telegramId: tgId }
    };
  }
  cfg.priceOverrides[item.id] = stars;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "SET_STORE_PRICE",
    target: item.id,
    payload: { itemId: item.id, stars },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { itemId: item.id, stars, scope: "global" }
  };
}
function adminGiftStoreItem(db, actor, payload) {
  const tgId = String(payload.telegramId ?? "").trim();
  if (!tgId) {
    return { ok: false, status: 400, error: "telegramId is required." };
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
  cfg.playerPriceOverrides[tgId][item.id] = 0;
  let unlockedDirectly = false;
  const playerId = db.telegramIndex[tgId];
  if (!payload.freeOfferOnly && playerId && db.players[playerId]) {
    applyStoreUnlockToPlayerRecord(db, playerId, item.id);
    unlockedDirectly = true;
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "GIFT_STORE_ITEM",
    target: `${tgId}:${item.id}`,
    payload: { telegramId: tgId, itemId: item.id, freeOfferOnly: Boolean(payload.freeOfferOnly), unlockedDirectly },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: {
      telegramId: tgId,
      itemId: item.id,
      unlockedDirectly,
      freeForUser: true
    }
  };
}

// server/auth.ts
import crypto5 from "node:crypto";
var MAX_INIT_DATA_BYTES = 4096;
var MAX_AUTH_AGE_SEC = 24 * 60 * 60;
var MAX_FUTURE_SKEW_SEC = 5 * 60;
var SESSION_TTL_SEC = 24 * 60 * 60;
var EPHEMERAL_SESSION_SECRET = crypto5.randomBytes(32).toString("hex");
function getSessionSecret() {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SESSION_SECRET;
}
function getTelegramBotToken() {
  const raw = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!raw || raw === "MY_TELEGRAM_BOT_TOKEN") return null;
  return raw;
}
function estimateTelegramAccountAgeDays(numericTgId) {
  if (!Number.isFinite(numericTgId) || numericTgId <= 0) return 0;
  if (numericTgId < 5e8) return 2200;
  if (numericTgId < 15e8) return 1400;
  if (numericTgId < 5e9) return 720;
  if (numericTgId < 68e8) return 320;
  if (numericTgId < 74e8) return 90;
  return 14;
}
function validateTelegramInitData(rawInitData, botToken, nowMs = Date.now()) {
  if (typeof rawInitData !== "string" || rawInitData.trim().length === 0) {
    return { ok: false, reason: "Missing Telegram initData." };
  }
  if (Buffer.byteLength(rawInitData, "utf8") > MAX_INIT_DATA_BYTES) {
    return { ok: false, reason: "initData payload too large." };
  }
  if (!botToken) {
    return { ok: false, reason: "Telegram bot token is not configured on server." };
  }
  let params;
  try {
    params = new URLSearchParams(rawInitData);
  } catch {
    return { ok: false, reason: "Malformed initData query string." };
  }
  const receivedHash = params.get("hash");
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) {
    return { ok: false, reason: "Invalid or missing initData hash." };
  }
  const authDateRaw = params.get("auth_date");
  const authDateSec = authDateRaw ? Number(authDateRaw) : NaN;
  if (!Number.isInteger(authDateSec) || authDateSec <= 0) {
    return { ok: false, reason: "Invalid or missing auth_date." };
  }
  const nowSec = Math.floor(nowMs / 1e3);
  if (nowSec - authDateSec > MAX_AUTH_AGE_SEC) {
    return { ok: false, reason: "Telegram initData expired (older than 24h)." };
  }
  if (authDateSec - nowSec > MAX_FUTURE_SKEW_SEC) {
    return { ok: false, reason: "Telegram auth_date is in the future." };
  }
  const pairs = [];
  for (const [key, value] of params.entries()) {
    if (key === "hash") continue;
    pairs.push([key, value]);
  }
  if (pairs.length === 0) {
    return { ok: false, reason: "Empty initData payload." };
  }
  pairs.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const dataCheckString = pairs.map(([k, v]) => `${k}=${v}`).join("\n");
  const secretKey = crypto5.createHmac("sha256", "WebAppData").update(botToken).digest();
  const expectedHashHex = crypto5.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHashHex.toLowerCase(), "hex");
  if (receivedBuf.length !== expectedBuf.length || !crypto5.timingSafeEqual(receivedBuf, expectedBuf)) {
    return { ok: false, reason: "Telegram initData HMAC verification failed." };
  }
  const userRaw = params.get("user");
  if (!userRaw) {
    return { ok: false, reason: "Missing user object in initData." };
  }
  let parsedUser;
  try {
    parsedUser = JSON.parse(userRaw);
  } catch {
    return { ok: false, reason: "Malformed user JSON in initData." };
  }
  if (!parsedUser || typeof parsedUser.id !== "number" || !Number.isSafeInteger(parsedUser.id) || parsedUser.id <= 0) {
    return { ok: false, reason: "Invalid Telegram user ID." };
  }
  const rawHandle = parsedUser.username?.trim() || parsedUser.first_name?.trim() || `Hunter${parsedUser.id}`;
  const cleanHandle = rawHandle.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 24) || `Hunter${parsedUser.id}`;
  const username = `@${cleanHandle}`;
  return {
    ok: true,
    data: {
      telegramId: String(parsedUser.id),
      username,
      authDateSec,
      queryId: params.get("query_id") ?? void 0,
      accountAgeDaysEstimate: estimateTelegramAccountAgeDays(parsedUser.id),
      user: parsedUser
    }
  };
}
function toBase64Url(input) {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromBase64Url(input) {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  return Buffer.from(padded, "base64");
}
function issueSessionToken(params) {
  const nowSec = Math.floor((params.nowMs ?? Date.now()) / 1e3);
  const payload = {
    sub: params.playerId,
    tgId: params.telegramId,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SEC,
    jti: crypto5.randomBytes(12).toString("hex"),
    ...params.isPreview ? { isPreview: true } : {}
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const sig = crypto5.createHmac("sha256", getSessionSecret()).update(encodedPayload).digest();
  return `${encodedPayload}.${toBase64Url(sig)}`;
}
function verifySessionToken(token, nowMs = Date.now()) {
  if (typeof token !== "string" || !token.includes(".")) {
    return { ok: false, reason: "Invalid session token format." };
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { ok: false, reason: "Invalid session token structure." };
  }
  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) {
    return { ok: false, reason: "Empty token segment." };
  }
  const expectedSig = crypto5.createHmac("sha256", getSessionSecret()).update(encodedPayload).digest();
  let providedSig;
  try {
    providedSig = fromBase64Url(encodedSig);
  } catch {
    return { ok: false, reason: "Malformed signature encoding." };
  }
  if (providedSig.length !== expectedSig.length || !crypto5.timingSafeEqual(providedSig, expectedSig)) {
    return { ok: false, reason: "Invalid session token signature." };
  }
  let parsed;
  try {
    parsed = JSON.parse(fromBase64Url(encodedPayload).toString("utf8"));
  } catch {
    return { ok: false, reason: "Corrupt session payload." };
  }
  const nowSec = Math.floor(nowMs / 1e3);
  if (!parsed || typeof parsed.sub !== "string" || typeof parsed.tgId !== "string" || typeof parsed.exp !== "number" || parsed.exp <= nowSec) {
    return { ok: false, reason: "Session token expired." };
  }
  return { ok: true, payload: parsed };
}
function buildSignedTelegramInitDataForTest(fields, botToken) {
  const entries = Object.entries(fields).filter(([k]) => k !== "hash");
  entries.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join("\n");
  const secretKey = crypto5.createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = crypto5.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  const params = new URLSearchParams();
  for (const [k, v] of entries) {
    params.set(k, v);
  }
  params.set("hash", hash);
  return params.toString();
}

// server/telegramBot.ts
function buildAdminMainMenu() {
  return {
    inline_keyboard: [
      [
        { text: "Summary", callback_data: "menu:admin" },
        { text: "Help Guide", callback_data: "menu:help" },
        { text: "Cards", callback_data: "menu:cards:1" }
      ],
      [
        { text: "Global Stats", callback_data: "menu:stats" },
        { text: "Economy", callback_data: "menu:economy" },
        { text: "Season", callback_data: "menu:season" }
      ],
      [
        { text: "Create Effect", callback_data: "menu:createeffect" },
        { text: "Create Card", callback_data: "menu:createcard" }
      ],
      [
        { text: "Pack Config", callback_data: "menu:packconfig" },
        { text: "Scenarios", callback_data: "menu:scenario" }
      ],
      [
        { text: "Cancel Active Wizard", callback_data: "menu:cancel" }
      ]
    ]
  };
}
function parseInlineKeyValues(tokens) {
  const out = {};
  for (const tok of tokens) {
    const eq = tok.indexOf("=");
    if (eq > 0) {
      const k = tok.slice(0, eq).trim();
      const v = tok.slice(eq + 1).trim();
      if (k) out[k] = v;
    }
  }
  return out;
}
function tryParseJsonTail(text) {
  const idx = text.indexOf("{");
  if (idx < 0) return null;
  try {
    const parsed = JSON.parse(text.slice(idx));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}
function formatSummaryText(db) {
  const s = getAdminSummary(db);
  return [
    `THE ASCENDED \xB7 ADMIN CONSOLE`,
    `Season ${s.season.season_id} \xB7 Day ${s.season.season_day}/${s.season.season_total_days} \xB7 New Gods: ${s.season.season_new_gods_ascended}/10`,
    `Players: ${s.totalPlayers} (Banned: ${s.bannedPlayers}, Flagged: ${s.flaggedPlayers})`,
    `Global Cards: ${s.activeGlobalCards}/${s.totalGlobalCards} active`,
    `Effect Registry: ${s.enabledEffects}/${s.totalEffects} enabled`,
    `Active Scenarios: ${s.activeScenarios}`,
    `Pack Price: ${s.packConfig.packPrice} Cores (C ${s.packConfig.rarityWeights.COMMON}% / R ${s.packConfig.rarityWeights.RARE}% / M ${s.packConfig.rarityWeights.MYTHIC}% / S ${s.packConfig.rarityWeights.SHADOW}% / L ${s.packConfig.rarityWeights.LEGENDARY}%)`,
    `Pack Opens: ${s.totalPackOpens} \xB7 Battles: ${s.totalBattles}`,
    `Anti-Cheat Events: ${s.antiCheatEvents} \xB7 Audit Logs: ${s.auditLogCount}`,
    ``,
    `Commands: /help /cards /stats /createeffect /createcard /editcard /packconfig /scenario /gift /giftitem /setprice /report /ban /unban /season /ascend /resetdb /economy`
  ].join("\n");
}
function formatAdminHelpText() {
  const itemIds = STORE_CATALOG.map((it) => it.id).join(", ");
  return [
    `THE ASCENDED \xB7 ADMIN COMMAND GUIDE`,
    ``,
    `1. OVERVIEW & REPORTS`,
    `\u2022 /admin \u2014 Dashboard summary & interactive menu`,
    `\u2022 /help or /adminhelp \u2014 This complete command reference`,
    `\u2022 /report <tg_id|season|economy> \u2014 Detailed player ledger or global report`,
    `\u2022 /economy \u2014 Cores flow, pack drop rates & drift audit`,
    ``,
    `2. CARDS & EFFECTS (0\u20135\u2605, 30 MOTIFS)`,
    `\u2022 /cards [page] \u2014 Paginated global cards with stars, ATK/DEF/HP, motif, supply & weight`,
    `\u2022 /createcard \u2014 8-step guided card builder (or /createcard {JSON})`,
    `\u2022 /editcard <id> key=val \u2014 Edit card: atk=6 def=4 hp=14 stars=0..5 weight=20 supply=100 motif=<key> effectId=<id> active=true|false`,
    `\u2022 /createeffect \u2014 Guided effect creator or /createeffect template=empower_atk`,
    ``,
    `3. BALANCE & STORE PRICING`,
    `\u2022 /stats \u2014 View Core HP, Perfect Fit bonuses, Pack price, Season days & Store prices`,
    `\u2022 /stats baseCoreHp=14 packPrice=35 perfectFitWarriorAtk=2 liquidHpScale=1.1 \u2014 Adjust live balance`,
    `\u2022 /packconfig price=40 COMMON=38 RARE=30 MYTHIC=19 SHADOW=9 LEGENDARY=4 holo=25`,
    `\u2022 /setprice <item_id> <stars|free|priceless> [tg_id] \u2014 Set Telegram Stars price (0 = PRICELESS)`,
    `\u2022 /giftitem <tg_id> <item_id> \u2014 Instantly grant Store item (${itemIds})`,
    ``,
    `4. PLAYERS, SCENARIOS & SEASON`,
    `\u2022 /gift <tg_id> cores=100 insight=2 rp=50 card=<id> shadow=<id>`,
    `\u2022 /scenario list | /scenario toggle <id> on|off | /scenario {JSON}`,
    `\u2022 /season day=<N> days=<N> | /season reset | /season reset_leaderboard`,
    `\u2022 /ban <tg_id> [reason] | /unban <tg_id> | /ascend <tg_id> [rank] | /resetdb`,
    `\u2022 /cancel \u2014 Abort any active wizard`
  ].join("\n");
}
function formatCardsPageText(db, page = 1) {
  const res = adminGetCardsPage(db, page, 8);
  const lines = res.cards.map((c) => {
    const supply = c.maxSupply ? `${c.mintedCount ?? 0}/${c.maxSupply}` : `${c.mintedCount ?? 0}/\u221E`;
    return `\u2022 ${c.id} | ${c.name} [${c.classType}\xB7${c.rarity}\xB7${c.starTier}\u2605] ATK:${c.atk} DEF:${c.def} HP:${c.hp ?? "?"} Mot:${c.artMotifKey} Eff:${c.effectId ?? "none"} Wt:${c.packWeight} Sup:${supply}${c.active ? "" : " [OFF]"}`;
  });
  const text = [
    `GLOBAL CARDS REGISTRY (Page ${res.page}/${res.totalPages} \xB7 Total ${res.totalCards})`,
    ...lines,
    ``,
    `Usage: /cards <page> | /editcard <id> atk=6 def=4 hp=14 stars=3 motif=<key> weight=20 supply=50`,
    `Available 30 Motifs: ${ALL_CARD_ART_MOTIF_KEYS.slice(0, 10).join(", ")} (+20 more)`
  ].join("\n");
  return { text, totalPages: res.totalPages, page: res.page };
}
function formatGlobalStatsText(db) {
  const gc = db.game_config ?? DEFAULT_GAME_CONFIG;
  const pc = db.pack_config;
  const sc = ensureStoreConfig(db);
  const storeLines = STORE_CATALOG.map((it) => {
    const price = sc.priceOverrides[it.id] ?? it.defaultStars;
    return `${it.id}: ${price === 0 ? "PRICELESS (0\u2605)" : `${price}\u2605`}`;
  }).join(" | ");
  return [
    `GLOBAL GAME STATS & BALANCE CONFIG`,
    `Core HP: ${gc.baseCoreHp} \xB7 Liquid HP Scale: ${gc.liquidHpScale}x`,
    `Perfect Fit Bonuses: Warrior +${gc.perfectFitWarriorAtk} ATK \xB7 Sentinel +${gc.perfectFitSentinelDef} DEF \xB7 Mage +${gc.perfectFitMageSpecial}`,
    `Pack Price: ${gc.packPrice} Cores \xB7 Holo Odds: ${pc.holoUnlockOddsPct}%`,
    `Rarity Odds: C ${pc.rarityWeights.COMMON}% / R ${pc.rarityWeights.RARE}% / M ${pc.rarityWeights.MYTHIC}% / S ${pc.rarityWeights.SHADOW}% / L ${pc.rarityWeights.LEGENDARY}%`,
    `Season Length: ${gc.seasonTotalDays} days (Season ${db.season_config.season_id} Day ${db.season_config.season_day})`,
    `Store Stars: ${storeLines}`,
    ``,
    `Adjust: /stats baseCoreHp=14 packPrice=35 perfectFitWarriorAtk=2 perfectFitSentinelDef=2 perfectFitMageSpecial=2 liquidHpScale=1.1 seasonTotalDays=90`
  ].join("\n");
}
function formatEconomyText(db) {
  const r = buildEconomyReport(db);
  const topDrops = Object.entries(r.cardDropDistribution).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, cnt]) => `${name}: ${cnt}`).join(", ");
  return [
    `ECONOMY REPORT`,
    `Players: ${r.totalPlayers} \xB7 Cores In Circulation: ${r.totalCoresInCirculation}`,
    `Cores Minted: +${r.coresMinted} \xB7 Spent: -${r.coresSpent} \xB7 Net Flow: ${r.netCoresFlow}`,
    `Pack Opens: ${r.totalPackOpens} \xB7 Price: ${r.packConfig.packPrice} Cores \xB7 Holo Odds: ${r.packConfig.holoUnlockOddsPct}%`,
    `Rarity Drops: ${JSON.stringify(r.rarityDistribution)}`,
    `Top Dropped Cards: ${topDrops || "None yet"}`,
    `Ledger Drift Check: ${r.ledgerDriftReport.clean ? "CLEAN (0 drift)" : `ALERT (${r.ledgerDriftReport.playersWithDriftCount} players)`}`
  ].join("\n");
}
function formatSeasonText(db) {
  const r = buildSeasonReport(db);
  const topList = r.topSRank.slice(0, 5).map((e) => `#${e.position} ${e.username} (${e.telegram_id}) ${e.rp} RP`).join("\n");
  return [
    `SEASON ${r.season.season_id} REPORT`,
    `Day: ${r.season.season_day}/${r.season.season_total_days} \xB7 Players: ${r.totalPlayers} \xB7 Ascended Gods: ${r.ascendedCount}`,
    `Archived Seasons: ${r.archivedSeasons.length}`,
    `Top S-Rank Contenders:
${topList || "None yet"}`,
    ``,
    `Usage: /season day=<N> | /season days=<N> | /season reset | /season reset_leaderboard`
  ].join("\n");
}
function isAuthorizedAdminChat(chat, senderId) {
  if (!isAdminTelegramId(senderId)) {
    return { allowed: false, reason: "Sender telegram_id not in ADMIN_TELEGRAM_IDS" };
  }
  if (!chat) {
    return { allowed: false, reason: "Missing chat context" };
  }
  if (chat.type === "private") {
    return { allowed: true, reason: "private-admin-chat" };
  }
  if (chat.type === "group" || chat.type === "supergroup") {
    const adminGroup = getAdminGroupChatId();
    if (adminGroup && String(chat.id) === adminGroup) {
      return { allowed: true, reason: "secret-admin-group" };
    }
    return { allowed: false, reason: `Public or non-whitelisted group chat ${String(chat.id)}` };
  }
  return { allowed: false, reason: `Unsupported chat type ${String(chat.type)}` };
}
async function sendTelegramApiReply(botToken, reply, callbackQueryId) {
  const base = `https://api.telegram.org/bot${botToken}`;
  if (callbackQueryId) {
    try {
      await fetch(`${base}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: callbackQueryId })
      });
    } catch {
    }
  }
  try {
    await fetch(`${base}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: reply.chatId,
        text: reply.text.slice(0, 4e3),
        ...reply.replyMarkup ? { reply_markup: reply.replyMarkup } : {}
      })
    });
  } catch {
  }
}
async function handleTelegramWebhookUpdate(opts) {
  const { store, update, ip } = opts;
  if (update.pre_checkout_query) {
    const pq = update.pre_checkout_query;
    let valid = false;
    let errorMessage = "Invalid payment invoice.";
    await store.readOnly((db) => {
      try {
        const parsed = JSON.parse(String(pq.invoice_payload ?? "{}"));
        const cfg = ensureStoreConfig(db);
        const inv = parsed.invoiceId ? cfg.pendingInvoices[parsed.invoiceId] : void 0;
        const ownerMatches = Boolean(
          inv && (parsed.playerId && inv.playerId === parsed.playerId || parsed.telegramId && inv.telegramId === parsed.telegramId)
        );
        if (inv && ownerMatches && pq.currency === "XTR" && Number(pq.total_amount) === inv.amountStars) {
          valid = true;
        } else {
          errorMessage = "Invoice amount or session mismatch.";
        }
      } catch {
        errorMessage = "Malformed invoice payload.";
      }
    });
    if (opts.sendToTelegramApi) {
      const token = getTelegramBotToken();
      if (token) {
        try {
          await fetch(`https://api.telegram.org/bot${token}/answerPreCheckoutQuery`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              pre_checkout_query_id: pq.id,
              ok: valid,
              ...valid ? {} : { error_message: errorMessage }
            })
          });
        } catch {
        }
      }
    }
    return {
      ok: true,
      handled: true,
      replies: [
        {
          chatId: String(pq.from?.id ?? ""),
          text: valid ? `PRE_CHECKOUT_OK:${pq.id}` : `PRE_CHECKOUT_REJECTED:${errorMessage}`
        }
      ]
    };
  }
  if (update.message?.successful_payment) {
    const sp = update.message.successful_payment;
    const payerChatId = String(update.message.chat?.id ?? update.message.from?.id ?? "");
    let grantText = "Payment verified, but item could not be matched.";
    let grantedOk = false;
    await store.runTransaction((db) => {
      try {
        const parsed = JSON.parse(String(sp.invoice_payload ?? "{}"));
        const cfg = ensureStoreConfig(db);
        const inv = parsed.invoiceId ? cfg.pendingInvoices[parsed.invoiceId] : void 0;
        const resolvedPlayerId = inv?.playerId ?? parsed.playerId ?? (parsed.telegramId ? db.telegramIndex[parsed.telegramId] : void 0);
        if (inv && sp.currency === "XTR" && Number(sp.total_amount) >= inv.amountStars) {
          inv.status = "PAID";
          inv.paidAt = (/* @__PURE__ */ new Date()).toISOString();
          inv.telegramPaymentChargeId = sp.telegram_payment_charge_id;
          applyStoreUnlockToPlayerRecord(db, inv.playerId, inv.itemId);
          grantedOk = true;
          grantText = `Unlocked ${inv.itemId} via Telegram Stars!`;
        } else if (resolvedPlayerId && parsed.itemId && db.players[resolvedPlayerId]) {
          applyStoreUnlockToPlayerRecord(db, resolvedPlayerId, parsed.itemId);
          grantedOk = true;
          grantText = `Unlocked ${parsed.itemId} via Telegram Stars!`;
        }
      } catch {
      }
    });
    const payReplies = payerChatId ? [{ chatId: payerChatId, text: grantText }] : [];
    if (opts.sendToTelegramApi && payReplies.length > 0) {
      const token = getTelegramBotToken();
      if (token) {
        await sendTelegramApiReply(token, payReplies[0]);
      }
    }
    return { ok: true, handled: grantedOk, replies: payReplies };
  }
  const callbackQuery = update.callback_query;
  const msg = update.message;
  const rawFrom = callbackQuery?.from ?? msg?.from;
  const chat = callbackQuery?.message?.chat ?? msg?.chat;
  const senderId = rawFrom?.id !== void 0 ? String(rawFrom.id) : "";
  const chatId = chat?.id !== void 0 ? String(chat.id) : "";
  const rawText = callbackQuery?.data ?? msg?.text ?? "";
  if (!senderId || !chatId || !rawText) {
    return { ok: true, handled: false, ignoredReason: "Empty update payload", replies: [] };
  }
  const authCheck = isAuthorizedAdminChat(chat, senderId);
  if (!authCheck.allowed) {
    await store.runTransaction((db) => {
      db.anticheat_logs.push(
        createAntiCheatLog({
          player_id: db.telegramIndex[senderId] ?? `unknown-${senderId}`,
          telegram_id: senderId,
          ip,
          device_fingerprint: "telegram-bot-webhook",
          event_type: "UNAUTHORIZED_ADMIN_BOT_COMMAND",
          severity: "HIGH",
          details: `Rejected bot input in chat ${chatId} (${chat?.type ?? "unknown"}): ${authCheck.reason}`
        })
      );
    });
    return { ok: true, handled: false, ignoredReason: authCheck.reason, replies: [] };
  }
  const actor = {
    adminId: senderId,
    ip,
    source: "telegram-bot"
  };
  const sessionKey = `${senderId}:${chatId}`;
  const replies = [];
  await store.runTransaction(async (db) => {
    const reply = (text, replyMarkup) => {
      replies.push({ chatId, text, replyMarkup });
    };
    const setWizard = (flow, step, draft) => {
      db.bot_sessions[sessionKey] = {
        admin_id: senderId,
        chat_id: chatId,
        flow,
        step,
        draft,
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      };
    };
    const clearWizard = () => {
      delete db.bot_sessions[sessionKey];
    };
    const trimmed = rawText.trim();
    if (callbackQuery?.data) {
      const data = callbackQuery.data;
      if (data === "menu:admin") {
        reply(formatSummaryText(db), buildAdminMainMenu());
        return;
      }
      if (data === "menu:help") {
        reply(formatAdminHelpText(), buildAdminMainMenu());
        return;
      }
      if (data.startsWith("menu:cards:")) {
        const pageNum = Math.max(1, Number(data.slice("menu:cards:".length)) || 1);
        const pageView = formatCardsPageText(db, pageNum);
        const navRow = [];
        if (pageView.page > 1) {
          navRow.push({ text: "\u2190 Prev", callback_data: `menu:cards:${pageView.page - 1}` });
        }
        if (pageView.page < pageView.totalPages) {
          navRow.push({ text: "Next \u2192", callback_data: `menu:cards:${pageView.page + 1}` });
        }
        navRow.push({ text: "Admin Menu", callback_data: "menu:admin" });
        reply(pageView.text, { inline_keyboard: [navRow] });
        return;
      }
      if (data === "menu:stats") {
        reply(formatGlobalStatsText(db), buildAdminMainMenu());
        return;
      }
      if (data === "menu:economy") {
        reply(formatEconomyText(db), buildAdminMainMenu());
        return;
      }
      if (data === "menu:season") {
        reply(formatSeasonText(db), {
          inline_keyboard: [
            [
              { text: "Reset Season (Confirm)", callback_data: "season:prompt_reset" },
              { text: "Reset Leaderboard", callback_data: "season:prompt_lb" }
            ],
            [{ text: "Back to Admin", callback_data: "menu:admin" }]
          ]
        });
        return;
      }
      if (data === "season:prompt_reset") {
        setWizard("season", 1, { action: "reset_season" });
        reply("DESTRUCTIVE ACTION: Reply with exact phrase:\nCONFIRM RESET SEASON");
        return;
      }
      if (data === "season:prompt_lb") {
        setWizard("season", 1, { action: "reset_leaderboard" });
        reply("DESTRUCTIVE ACTION: Reply with exact phrase:\nCONFIRM RESET LEADERBOARD");
        return;
      }
      if (data === "menu:cancel") {
        clearWizard();
        reply("Active wizard cancelled.", buildAdminMainMenu());
        return;
      }
      if (data === "menu:createeffect") {
        const rows = [];
        for (let i = 0; i < EFFECT_TEMPLATES.length; i += 2) {
          const row = [];
          row.push({
            text: `Clone: ${EFFECT_TEMPLATES[i].name}`,
            callback_data: `tpl:${EFFECT_TEMPLATES[i].key}`
          });
          if (EFFECT_TEMPLATES[i + 1]) {
            row.push({
              text: `Clone: ${EFFECT_TEMPLATES[i + 1].name}`,
              callback_data: `tpl:${EFFECT_TEMPLATES[i + 1].key}`
            });
          }
          rows.push(row);
        }
        setWizard("createeffect", 1, {});
        reply(
          "CREATE EFFECT \xB7 Choose a safe template below to clone or send effect Name (step 1 of guided flow):",
          { inline_keyboard: rows }
        );
        return;
      }
      if (data.startsWith("tpl:")) {
        const key = data.slice(4);
        const res = adminCreateEffect(db, actor, { templateKey: key });
        clearWizard();
        if (!res.ok) {
          reply(`Effect creation rejected: ${res.error}`);
        } else {
          reply(
            `Effect Registered!
ID: ${res.data.effect.effect_id}
Name: ${res.data.effect.name}
Phase: ${res.data.effect.trigger_phase}
Total Effects: ${res.data.totalEffects}`,
            buildAdminMainMenu()
          );
        }
        return;
      }
      if (data === "menu:createcard") {
        setWizard("createcard", 1, {});
        reply("CREATE CARD (Step 1/8) \xB7 Enter the new card Name (2\u201348 chars):");
        return;
      }
      if (data === "menu:packconfig") {
        const p = db.pack_config;
        reply(
          `PACK CONFIG
Price: ${p.packPrice} Cores
Odds: ${JSON.stringify(p.rarityWeights)}
Holo Odds: ${p.holoUnlockOddsPct}%
Overrides: ${JSON.stringify(p.cardWeightOverrides)}

Update via /packconfig price=40 COMMON=45 RARE=30 MYTHIC=13 SHADOW=7 LEGENDARY=5 holo=10`,
          buildAdminMainMenu()
        );
        return;
      }
      if (data === "menu:scenario") {
        const lines = Object.values(db.scenarios).map(
          (sc) => `\u2022 ${sc.scenario_id} | ${sc.title} (Days ${sc.day_start}-${sc.day_end}) [${sc.active ? "ACTIVE" : "OFF"}]`
        );
        setWizard("scenario", 1, {});
        reply(
          `SCENARIOS
${lines.join("\n") || "None"}

To create a Scenario, enter Title (or /scenario toggle <id> on|off):`
        );
        return;
      }
    }
    if (trimmed.startsWith("/")) {
      const [rawCmd, ...restTokens] = trimmed.split(/\s+/);
      const cmd = (rawCmd ?? "").split("@")[0].toLowerCase();
      const restStr = trimmed.slice(rawCmd.length).trim();
      if (cmd === "/cancel") {
        clearWizard();
        reply("Cancelled active operation.", buildAdminMainMenu());
        return;
      }
      if (cmd === "/admin" || cmd === "/start") {
        clearWizard();
        reply(formatSummaryText(db), buildAdminMainMenu());
        return;
      }
      if (cmd === "/help" || cmd === "/adminhelp") {
        clearWizard();
        reply(formatAdminHelpText(), buildAdminMainMenu());
        return;
      }
      if (cmd === "/cards") {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const pageView = formatCardsPageText(db, pageNum);
        const navRow = [];
        if (pageView.page > 1) {
          navRow.push({ text: "\u2190 Prev", callback_data: `menu:cards:${pageView.page - 1}` });
        }
        if (pageView.page < pageView.totalPages) {
          navRow.push({ text: "Next \u2192", callback_data: `menu:cards:${pageView.page + 1}` });
        }
        navRow.push({ text: "Admin Menu", callback_data: "menu:admin" });
        reply(pageView.text, { inline_keyboard: [navRow] });
        return;
      }
      if (cmd === "/stats") {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminUpdateGameConfig(db, actor, jsonPayload);
          reply(
            res.ok ? `Global Stats Updated!
${formatGlobalStatsText(db)}` : `Stats update rejected: ${res.error}`
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens);
        if (Object.keys(kvs).length > 0) {
          const patch = {};
          if (kvs.baseCoreHp) patch.baseCoreHp = Number(kvs.baseCoreHp);
          if (kvs.packPrice) patch.packPrice = Number(kvs.packPrice);
          if (kvs.perfectFitWarriorAtk) patch.perfectFitWarriorAtk = Number(kvs.perfectFitWarriorAtk);
          if (kvs.perfectFitSentinelDef) patch.perfectFitSentinelDef = Number(kvs.perfectFitSentinelDef);
          if (kvs.perfectFitMageSpecial) patch.perfectFitMageSpecial = Number(kvs.perfectFitMageSpecial);
          if (kvs.liquidHpScale) patch.liquidHpScale = Number(kvs.liquidHpScale);
          if (kvs.seasonTotalDays) patch.seasonTotalDays = Number(kvs.seasonTotalDays);
          const res = adminUpdateGameConfig(db, actor, patch);
          reply(
            res.ok ? `Global Stats Updated!
${formatGlobalStatsText(db)}` : `Stats update rejected: ${res.error}`
          );
          return;
        }
        reply(formatGlobalStatsText(db), buildAdminMainMenu());
        return;
      }
      if (cmd === "/economy") {
        reply(formatEconomyText(db), buildAdminMainMenu());
        return;
      }
      if (cmd === "/report") {
        const target = restTokens[0]?.trim() || "season";
        if (target.toLowerCase() === "economy") {
          reply(formatEconomyText(db));
          return;
        }
        if (target.toLowerCase() === "season") {
          reply(formatSeasonText(db));
          return;
        }
        const pr = buildPlayerReport(db, target);
        if (!pr) {
          reply(`Player report not found for '${target}'.`);
          return;
        }
        reply(
          [
            `PLAYER REPORT: ${pr.player.username} (${pr.player.telegram_id})`,
            `Rank: ${pr.player.rank} (${pr.player.rp} RP) \xB7 W/L: ${pr.player.wins}/${pr.player.losses} \xB7 Streak: ${pr.player.streak}`,
            `Cores: ${pr.player.cores} \xB7 Insight: ${pr.player.insight} \xB7 Ascension: ${pr.player.ascension_status}`,
            `Banned: ${pr.player.banned ? `YES (${pr.player.ban_reason})` : "NO"} \xB7 Flagged: ${pr.player.flagged_review ? pr.player.flag_reason : "NO"}`,
            `Cards: ${pr.cardsCount} \xB7 Shadow Cards: ${pr.shadowCardsCount} \xB7 Battles: ${pr.battles.length}`,
            `Ledger Entries: ${pr.ledgerCount} \xB7 Drift: ${pr.ledgerDrift.hasDrift ? "YES" : "CLEAN"} \xB7 Anomalies: ${pr.anomalies.length}`
          ].join("\n")
        );
        return;
      }
      if (cmd === "/createeffect") {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminCreateEffect(db, actor, jsonPayload);
          reply(
            res.ok ? `Effect Created: ${res.data.effect.effect_id} (${res.data.effect.name})` : `Effect rejected: ${res.error}`
          );
          return;
        }
        if (restTokens[0] && restTokens[0].startsWith("template=")) {
          const key = restTokens[0].slice("template=".length);
          const res = adminCreateEffect(db, actor, { templateKey: key });
          reply(
            res.ok ? `Effect Cloned: ${res.data.effect.effect_id} (${res.data.effect.name})` : `Effect rejected: ${res.error}`
          );
          return;
        }
        setWizard("createeffect", 1, {});
        const rows = EFFECT_TEMPLATES.slice(0, 6).map((t) => [
          { text: `Clone: ${t.name}`, callback_data: `tpl:${t.key}` }
        ]);
        reply(
          "CREATE EFFECT (Step 1/4) \xB7 Enter custom Effect Name (or tap a safe template to clone):",
          { inline_keyboard: rows }
        );
        return;
      }
      if (cmd === "/createcard") {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminCreateCard(db, actor, jsonPayload);
          reply(
            res.ok ? `Card Registered: ${res.data.card.id} (${res.data.card.name}) \xB7 Global Pool: ${res.data.totalCards}` : `Card creation rejected: ${res.error}`
          );
          return;
        }
        setWizard("createcard", 1, {});
        reply("CREATE CARD (Step 1/8) \xB7 Enter the new card Name (2\u201348 chars):");
        return;
      }
      if (cmd === "/editcard") {
        const cardId = restTokens[0];
        if (!cardId) {
          const sample = Object.values(db.global_cards).slice(-6).map((c) => `${c.id} (${c.name})`).join(", ");
          reply(`Usage: /editcard <card_id> [JSON or key=value]
Recent cards: ${sample}`);
          return;
        }
        const card = db.global_cards[cardId];
        if (!card) {
          reply(`Card '${cardId}' not found.`);
          return;
        }
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminEditCard(db, actor, cardId, jsonPayload);
          reply(
            res.ok ? `Updated card '${res.data.card.id}' (${res.data.card.name} ATK ${res.data.card.atk} DEF ${res.data.card.def} HP ${res.data.card.hp ?? ""})` : `Edit rejected: ${res.error}`
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens.slice(1));
        if (Object.keys(kvs).length > 0) {
          const patch = {};
          if (kvs.name) patch.name = kvs.name;
          if (kvs.class) patch.classType = kvs.class.toUpperCase();
          if (kvs.rarity) patch.rarity = kvs.rarity.toUpperCase();
          if (kvs.stars) patch.starTier = Number(kvs.stars);
          if (kvs.atk) patch.atk = Number(kvs.atk);
          if (kvs.def) patch.def = Number(kvs.def);
          if (kvs.hp) patch.hp = Number(kvs.hp);
          if (kvs.effectId !== void 0) patch.effectId = kvs.effectId === "none" ? void 0 : kvs.effectId;
          if (kvs.motif) patch.artMotifKey = kvs.motif;
          if (kvs.color) patch.visualColor = kvs.color;
          if (kvs.weight) patch.packWeight = Number(kvs.weight);
          if (kvs.supply !== void 0 || kvs.maxSupply !== void 0) {
            const rawSup = kvs.supply ?? kvs.maxSupply;
            patch.maxSupply = rawSup === "unlimited" || rawSup === "null" ? null : Number(rawSup);
          }
          if (kvs.cap) patch.maxUpgradeCap = Number(kvs.cap);
          if (kvs.burn) patch.burnValue = Number(kvs.burn);
          if (kvs.penalty) patch.mythicPenalty = kvs.penalty;
          if (kvs.active !== void 0) patch.active = kvs.active === "true";
          const res = adminEditCard(db, actor, cardId, patch);
          reply(
            res.ok ? `Updated card '${res.data.card.id}' (${res.data.card.rarity} ${res.data.card.starTier}\u2605 ATK ${res.data.card.atk} DEF ${res.data.card.def} HP ${res.data.card.hp ?? ""})` : `Edit rejected: ${res.error}`
          );
          return;
        }
        setWizard("editcard", 1, { cardId });
        reply(
          `EDITING ${card.id} (${card.name}, ${card.classType}, ${card.rarity} ${card.starTier}\u2605, ATK ${card.atk}/DEF ${card.def}/HP ${card.hp ?? 10}, Motif: ${card.artMotifKey}, Effect: ${card.effectId ?? "none"}, Weight: ${card.packWeight}, Supply: ${card.maxSupply ?? "\u221E"}).
Send JSON patch or key=value pairs (e.g. atk=6 def=4 stars=3 motif=hoodie-void-kid weight=20 supply=100):`
        );
        return;
      }
      if (cmd === "/packconfig") {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminUpdatePackConfig(db, actor, jsonPayload);
          reply(
            res.ok ? `Pack Config updated: Price ${res.data.packConfig.packPrice} Cores \xB7 Odds ${JSON.stringify(res.data.packConfig.rarityWeights)}` : `Pack Config rejected: ${res.error}`
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens);
        if (Object.keys(kvs).length > 0) {
          const rw = { ...db.pack_config.rarityWeights };
          if (kvs.COMMON) rw.COMMON = Number(kvs.COMMON);
          if (kvs.RARE) rw.RARE = Number(kvs.RARE);
          if (kvs.MYTHIC) rw.MYTHIC = Number(kvs.MYTHIC);
          if (kvs.SHADOW) rw.SHADOW = Number(kvs.SHADOW);
          if (kvs.LEGENDARY) rw.LEGENDARY = Number(kvs.LEGENDARY);
          const overrides = {};
          if (kvs.cardId && kvs.weight) overrides[kvs.cardId] = Number(kvs.weight);
          const res = adminUpdatePackConfig(db, actor, {
            ...kvs.price ? { packPrice: Number(kvs.price) } : {},
            ...kvs.holo ? { holoUnlockOddsPct: Number(kvs.holo) } : {},
            rarityWeights: rw,
            ...Object.keys(overrides).length > 0 ? { cardWeightOverrides: overrides } : {}
          });
          reply(
            res.ok ? `Pack Config updated: Price ${res.data.packConfig.packPrice} Cores \xB7 Odds ${JSON.stringify(res.data.packConfig.rarityWeights)}` : `Pack Config rejected: ${res.error}`
          );
          return;
        }
        const p = db.pack_config;
        reply(
          `PACK CONFIG
Price: ${p.packPrice} Cores \xB7 Cards/Pack: ${p.cardsPerPack} \xB7 Holo Odds: ${p.holoUnlockOddsPct}%
Rarity Weights: ${JSON.stringify(p.rarityWeights)}
Usage: /packconfig price=50 COMMON=45 RARE=30 MYTHIC=13 SHADOW=7 LEGENDARY=5 holo=12`
        );
        return;
      }
      if (cmd === "/scenario") {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminUpsertScenario(db, actor, jsonPayload);
          reply(
            res.ok ? `Scenario Saved: ${res.data.scenario.scenario_id} (${res.data.scenario.title})` : `Scenario rejected: ${res.error}`
          );
          return;
        }
        if (restTokens[0] === "toggle" && restTokens[1]) {
          const on = restTokens[2] !== "off" && restTokens[2] !== "false";
          const res = adminToggleScenario(db, actor, restTokens[1], on);
          reply(res.ok ? `Scenario '${restTokens[1]}' active=${on}` : `Toggle failed: ${res.error}`);
          return;
        }
        if (restTokens[0] === "list" || restTokens.length === 0) {
          const list = Object.values(db.scenarios).map(
            (s) => `\u2022 ${s.scenario_id}: ${s.title} (Days ${s.day_start}-${s.day_end}) [${s.active ? "ACTIVE" : "OFF"}] \u2014 ${s.hidden_rule_text}`
          );
          reply(
            `SCENARIOS
${list.join("\n") || "None"}

Create via JSON: /scenario {"title":"...","day_start":1,"day_end":7,"hidden_rule_text":"...","rule_modifier":{"warriorAtkDelta":1},"rewards":{"cores":30,"rp":20}}
Or toggle: /scenario toggle <id> on|off`
          );
          return;
        }
        setWizard("scenario", 1, {});
        reply("CREATE SCENARIO (Step 1/4) \xB7 Enter Scenario Title (3\u201364 chars):");
        return;
      }
      if (cmd === "/gift") {
        const targetTg = restTokens[0];
        if (!targetTg) {
          reply("Usage: /gift <telegram_id> cores=100 insight=2 rp=50 card=<card_id> shadow=<card_id> reason=event");
          return;
        }
        const kvs = parseInlineKeyValues(restTokens.slice(1));
        if (Object.keys(kvs).length === 0) {
          setWizard("gift", 1, { telegramId: targetTg });
          reply(
            `GIFT TO ${targetTg} \xB7 Send items as key=value (e.g. cores=100 insight=2 rp=50 card=<id> shadow=<id>):`
          );
          return;
        }
        const res = adminGiftPlayer(db, actor, {
          telegramId: targetTg,
          cores: kvs.cores ? Number(kvs.cores) : void 0,
          insight: kvs.insight ? Number(kvs.insight) : void 0,
          rp: kvs.rp ? Number(kvs.rp) : void 0,
          cardId: kvs.card ?? kvs.cardId,
          shadowCardId: kvs.shadow ?? kvs.shadowCardId,
          reason: kvs.reason
        });
        reply(
          res.ok ? `Gift delivered to ${targetTg}: ${JSON.stringify(res.data.granted)}` : `Gift rejected: ${res.error}`
        );
        return;
      }
      if (cmd === "/ban") {
        const targetTg = restTokens[0];
        if (!targetTg) {
          reply("Usage: /ban <telegram_id> [reason]");
          return;
        }
        const reason = restTokens.slice(1).join(" ").trim() || "Admin policy violation";
        setWizard("ban", 1, { telegramId: targetTg, reason });
        reply(
          `BAN CONFIRMATION REQUIRED
Target: ${targetTg}
Reason: ${reason}
Reply with exact phrase:
CONFIRM BAN ${targetTg}`
        );
        return;
      }
      if (cmd === "/unban") {
        const targetTg = restTokens[0];
        if (!targetTg) {
          reply("Usage: /unban <telegram_id>");
          return;
        }
        const res = adminUnbanPlayer(db, actor, targetTg);
        reply(res.ok ? `Player ${targetTg} unbanned.` : `Unban failed: ${res.error}`);
        return;
      }
      if (cmd === "/ascend") {
        const targetTg = restTokens[0];
        if (!targetTg) {
          reply("Usage: /ascend <telegram_id> [Watchers|Lords|Sovereigns|Supreme]");
          return;
        }
        const divineRank = restTokens[1] || "Watchers";
        setWizard("ascend", 1, { telegramId: targetTg, divineRank });
        reply(
          `ASCENSION CONFIRMATION REQUIRED
Promote ${targetTg} to Ascended God (${divineRank}, bypassing Day 90/Top 50).
Reply with exact phrase:
CONFIRM ASCEND ${targetTg}`
        );
        return;
      }
      if (cmd === "/season") {
        const sub = restTokens[0]?.toLowerCase();
        if (sub === "reset") {
          setWizard("season", 1, { action: "reset_season" });
          reply("SEASON RESET CONFIRMATION REQUIRED\nReply with exact phrase:\nCONFIRM RESET SEASON");
          return;
        }
        if (sub === "reset_leaderboard") {
          setWizard("season", 1, { action: "reset_leaderboard" });
          reply(
            "LEADERBOARD RESET CONFIRMATION REQUIRED\nReply with exact phrase:\nCONFIRM RESET LEADERBOARD"
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens);
        if (kvs.day || kvs.days) {
          const res = adminUpdateSeason(db, actor, {
            ...kvs.day ? { seasonDay: Number(kvs.day) } : {},
            ...kvs.days ? { seasonTotalDays: Number(kvs.days) } : {}
          });
          reply(
            res.ok ? `Season updated: Day ${res.data.season.season_day}/${res.data.season.season_total_days}` : `Season update rejected: ${res.error}`
          );
          return;
        }
        reply(formatSeasonText(db));
        return;
      }
      if (cmd === "/giftstore" || cmd === "/giftitem") {
        const targetTg = restTokens[0];
        const itemId = restTokens[1] || "living-card-art";
        const freeOfferOnly = restTokens.includes("free");
        if (!targetTg) {
          reply("Usage: /giftitem <telegram_id> <item_id> [free]\nItems: living-card-art, holo-foil-bundle, elite-aura, extra-emotes, founder-bundle");
          return;
        }
        const res = adminGiftStoreItem(db, actor, {
          telegramId: targetTg,
          itemId,
          freeOfferOnly
        });
        if (!freeOfferOnly && res.ok) {
          const pid = db.telegramIndex[targetTg.trim()];
          if (pid && db.players[pid]) {
            applyStoreUnlockToPlayerRecord(db, pid, itemId, { gifted: true });
          }
        }
        reply(
          res.ok ? `Store gift applied for ${targetTg}: ${res.data.itemId} (${res.data.unlockedDirectly ? "GIFTED & unlocked" : "FREE FOR YOU in Store"})` : `Store gift rejected: ${res.error}`
        );
        return;
      }
      if (cmd === "/livingart") {
        const targetTg = restTokens[0];
        const freeOfferOnly = restTokens.includes("free");
        if (!targetTg) {
          reply("Usage: /livingart <telegram_id> [free]");
          return;
        }
        const res = adminGiftStoreItem(db, actor, {
          telegramId: targetTg,
          itemId: "living-card-art",
          freeOfferOnly
        });
        reply(
          res.ok ? `Living Card Art ${res.data.unlockedDirectly ? "unlocked directly" : "set FREE FOR YOU"} for ${targetTg}.` : `Living Art grant failed: ${res.error}`
        );
        return;
      }
      if (cmd === "/setstarprice" || cmd === "/setprice") {
        const itemId = restTokens[0];
        const rawPrice = restTokens[1]?.toLowerCase();
        const stars = rawPrice === "free" || rawPrice === "priceless" ? 0 : restTokens[1] !== void 0 ? Number(restTokens[1]) : NaN;
        const targetTg = restTokens[2];
        if (!itemId || !Number.isFinite(stars)) {
          reply("Usage: /setprice <item_id> <stars|free|priceless> [telegram_id]");
          return;
        }
        const res = adminSetStorePrice(db, actor, {
          itemId,
          stars,
          ...targetTg ? { telegramId: targetTg } : {}
        });
        reply(
          res.ok ? `Store price updated (${res.data.scope}): ${res.data.itemId} = ${res.data.stars === 0 ? "PRICELESS (0\u2605)" : `${res.data.stars} Stars`}${res.data.telegramId ? ` for ${res.data.telegramId}` : ""}` : `Store price rejected: ${res.error}`
        );
        return;
      }
      if (cmd === "/resetdb") {
        setWizard("resetdb", 1, {});
        reply(
          `WARNING \xB7 FULL DATABASE RESET (Step 1/2)
This backs up the database, preserves append-only admin audit logs, and wipes all players/cards/battles.
Reply with exact phrase:
CONFIRM FULL DB RESET`
        );
        return;
      }
      reply(`Unknown admin command '${cmd}'. Use /admin for menu.`);
      return;
    }
    const wiz = db.bot_sessions[sessionKey];
    if (!wiz) {
      reply("Use /admin to open the Admin Console.", buildAdminMainMenu());
      return;
    }
    if (wiz.flow === "createeffect") {
      if (wiz.step === 1) {
        wiz.draft.name = trimmed;
        wiz.step = 2;
        reply('CREATE EFFECT (Step 2/4) \xB7 Enter description template (e.g. "Grants +2 ATK"):');
        return;
      }
      if (wiz.step === 2) {
        wiz.draft.description_template = trimmed;
        wiz.step = 3;
        reply(
          'CREATE EFFECT (Step 3/4) \xB7 Enter phase and target (e.g. "PHASE_1_AUTO_CLASH SELF_WARRIOR" or "ON_DEATH SELF_SENTINEL" or "POST_CLASH SELF_MAGE"):'
        );
        return;
      }
      if (wiz.step === 3) {
        const [phase, target] = trimmed.split(/\s+/);
        wiz.draft.trigger_phase = phase;
        wiz.draft.target = target;
        wiz.step = 4;
        reply(
          'CREATE EFFECT (Step 4/4) \xB7 Enter numeric params JSON (e.g. {"atkBoost":2} or {"defBoost":2,"shield":2} or {"onDeathAtkShard":1}):'
        );
        return;
      }
      if (wiz.step === 4) {
        let params = {};
        try {
          params = JSON.parse(trimmed);
        } catch {
          reply('Invalid JSON. Send params JSON like {"atkBoost":2} or /cancel:');
          return;
        }
        const res = adminCreateEffect(db, actor, { ...wiz.draft, params });
        clearWizard();
        reply(
          res.ok ? `Effect Registered!
ID: ${res.data.effect.effect_id}
Name: ${res.data.effect.name}
Total Effects: ${res.data.totalEffects}` : `Effect rejected: ${res.error}`
        );
        return;
      }
    }
    if (wiz.flow === "createcard") {
      if (wiz.step === 1) {
        wiz.draft.name = trimmed;
        wiz.step = 2;
        reply("CREATE CARD (Step 2/8) \xB7 Choose Class: WARRIOR, SENTINEL, MAGE, or SHADOW");
        return;
      }
      if (wiz.step === 2) {
        wiz.draft.classType = trimmed.toUpperCase();
        wiz.step = 3;
        reply("CREATE CARD (Step 3/8) \xB7 Choose Rarity: COMMON, RARE, MYTHIC, LEGENDARY, or SHADOW");
        return;
      }
      if (wiz.step === 3) {
        wiz.draft.rarity = trimmed.toUpperCase();
        wiz.step = 4;
        reply("CREATE CARD (Step 4/8) \xB7 Enter Star Tier (0 to 5):");
        return;
      }
      if (wiz.step === 4) {
        wiz.draft.starTier = Number(trimmed);
        wiz.step = 5;
        reply('CREATE CARD (Step 5/8) \xB7 Enter ATK DEF HP (space-separated, e.g. "6 4 13"):');
        return;
      }
      if (wiz.step === 5) {
        const [a, d, h] = trimmed.split(/\s+/).map(Number);
        wiz.draft.atk = a;
        wiz.draft.def = d;
        wiz.draft.hp = h;
        wiz.step = 6;
        reply(
          `CREATE CARD (Step 6/8) \xB7 Enter art motif & #hex color (e.g. "hoodie-void-kid #7C3AED" or "auto").
Motifs: ${ALL_CARD_ART_MOTIF_KEYS.slice(0, 12).join(", ")} (+18 more)`
        );
        return;
      }
      if (wiz.step === 6) {
        if (trimmed.toLowerCase() !== "auto") {
          const [motif, color] = trimmed.split(/\s+/);
          if (motif) wiz.draft.artMotifKey = motif;
          if (color) wiz.draft.visualColor = color;
        }
        wiz.step = 7;
        const effList = Object.values(db.effect_registry).filter((e) => e.enabled).slice(0, 8).map((e) => e.effect_id).join(", ");
        reply(`CREATE CARD (Step 7/8) \xB7 Enter effect_id from Effect Registry (or "none").
Available: ${effList}`);
        return;
      }
      if (wiz.step === 7) {
        if (trimmed.toLowerCase() !== "none") {
          wiz.draft.effectId = trimmed;
        }
        wiz.step = 8;
        reply(
          'CREATE CARD (Step 8/8) \xB7 Enter packWeight maxUpgradeCap burnValue shadowExtractable [mythicPenalty] [supply=N] (e.g. "12 5 25 true" or "12 5 25 true Recoil -1 Core"):'
        );
        return;
      }
      if (wiz.step === 8) {
        const parts = trimmed.split(/\s+/);
        if (parts[0]) wiz.draft.packWeight = Number(parts[0]);
        if (parts[1]) wiz.draft.maxUpgradeCap = Number(parts[1]);
        if (parts[2]) wiz.draft.burnValue = Number(parts[2]);
        if (parts[3]) wiz.draft.shadowExtractable = parts[3] === "true";
        const remaining = parts.slice(4);
        const penaltyTokens = [];
        for (const tok of remaining) {
          if (tok.startsWith("supply=")) {
            const val = tok.slice("supply=".length);
            wiz.draft.maxSupply = val === "unlimited" ? null : Number(val);
          } else {
            penaltyTokens.push(tok);
          }
        }
        if (penaltyTokens.length > 0) wiz.draft.mythicPenalty = penaltyTokens.join(" ");
        const res = adminCreateCard(db, actor, wiz.draft);
        clearWizard();
        reply(
          res.ok ? `Card Registered!
ID: ${res.data.card.id}
Name: ${res.data.card.name} (${res.data.card.rarity} ${res.data.card.starTier}\u2605)
Stats: ATK ${res.data.card.atk} DEF ${res.data.card.def} HP ${res.data.card.hp}
Motif: ${res.data.card.artMotifKey} \xB7 Supply: ${res.data.card.maxSupply ?? "\u221E"}
Effect: ${res.data.card.effectId ?? "None"}
Global Pool Count: ${res.data.totalCards}` : `Card validation failed: ${res.error}`
        );
        return;
      }
    }
    if (wiz.flow === "editcard") {
      const cardId = String(wiz.draft.cardId);
      const jsonPayload = tryParseJsonTail(trimmed);
      const patch = jsonPayload ?? (() => {
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        const out = {};
        if (kvs.atk) out.atk = Number(kvs.atk);
        if (kvs.def) out.def = Number(kvs.def);
        if (kvs.hp) out.hp = Number(kvs.hp);
        if (kvs.weight) out.packWeight = Number(kvs.weight);
        if (kvs.rarity) out.rarity = kvs.rarity.toUpperCase();
        if (kvs.stars) out.starTier = Number(kvs.stars);
        if (kvs.motif) out.artMotifKey = kvs.motif;
        if (kvs.supply !== void 0 || kvs.maxSupply !== void 0) {
          const rawSup = kvs.supply ?? kvs.maxSupply;
          out.maxSupply = rawSup === "unlimited" || rawSup === "null" ? null : Number(rawSup);
        }
        if (kvs.effectId !== void 0) out.effectId = kvs.effectId === "none" ? void 0 : kvs.effectId;
        return out;
      })();
      const res = adminEditCard(db, actor, cardId, patch);
      clearWizard();
      reply(res.ok ? `Card '${cardId}' updated.` : `Edit failed: ${res.error}`);
      return;
    }
    if (wiz.flow === "scenario") {
      if (wiz.step === 1) {
        wiz.draft.title = trimmed;
        wiz.step = 2;
        reply('CREATE SCENARIO (Step 2/4) \xB7 Enter day range "day_start day_end" (e.g. "1 7"):');
        return;
      }
      if (wiz.step === 2) {
        const [ds, de] = trimmed.split(/\s+/).map(Number);
        wiz.draft.day_start = ds;
        wiz.draft.day_end = de;
        wiz.step = 3;
        reply("CREATE SCENARIO (Step 3/4) \xB7 Enter hidden rule text:");
        return;
      }
      if (wiz.step === 3) {
        wiz.draft.hidden_rule_text = trimmed;
        wiz.step = 4;
        reply('CREATE SCENARIO (Step 4/4) \xB7 Enter rule_modifier & rewards JSON (e.g. {"rule_modifier":{"warriorAtkDelta":1},"rewards":{"cores":30,"rp":20}}):');
        return;
      }
      if (wiz.step === 4) {
        let extra = {};
        try {
          extra = JSON.parse(trimmed);
        } catch {
          reply("Invalid JSON. Retry or /cancel:");
          return;
        }
        const res = adminUpsertScenario(db, actor, { ...wiz.draft, ...extra });
        clearWizard();
        reply(
          res.ok ? `Scenario Registered: ${res.data.scenario.scenario_id} (${res.data.scenario.title})` : `Scenario rejected: ${res.error}`
        );
        return;
      }
    }
    if (wiz.flow === "gift") {
      const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
      const res = adminGiftPlayer(db, actor, {
        telegramId: String(wiz.draft.telegramId),
        cores: kvs.cores ? Number(kvs.cores) : void 0,
        insight: kvs.insight ? Number(kvs.insight) : void 0,
        rp: kvs.rp ? Number(kvs.rp) : void 0,
        cardId: kvs.card ?? kvs.cardId,
        shadowCardId: kvs.shadow ?? kvs.shadowCardId,
        reason: kvs.reason
      });
      clearWizard();
      reply(res.ok ? `Gift sent: ${JSON.stringify(res.data.granted)}` : `Gift failed: ${res.error}`);
      return;
    }
    if (wiz.flow === "ban") {
      const tgId = String(wiz.draft.telegramId);
      const reason = String(wiz.draft.reason ?? "Admin ban");
      const res = adminBanPlayer(db, actor, tgId, reason, trimmed);
      clearWizard();
      reply(res.ok ? `Banned player ${tgId} (${reason}).` : `Ban aborted: ${res.error}`);
      return;
    }
    if (wiz.flow === "ascend") {
      const tgId = String(wiz.draft.telegramId);
      const divineRank = String(wiz.draft.divineRank ?? "Watchers");
      const res = adminAscendPlayer(db, actor, tgId, divineRank, trimmed);
      clearWizard();
      reply(
        res.ok ? `Player ${tgId} manually promoted to ASCENDED (${res.data.divineRank}, ${res.data.rp} RP)!` : `Ascension aborted: ${res.error}`
      );
      return;
    }
    if (wiz.flow === "season") {
      const act = String(wiz.draft.action);
      if (act === "reset_season") {
        const res = adminResetSeason(db, actor, trimmed);
        clearWizard();
        reply(
          res.ok ? `Season Reset Complete! New Season ${res.data.newSeasonId} \xB7 Archived: ${res.data.archivedEntries} \xB7 Mortals reset: ${res.data.mortalsReset} \xB7 Gods preserved: ${res.data.godsPreserved}` : `Season reset aborted: ${res.error}`
        );
        return;
      }
      if (act === "reset_leaderboard") {
        const res = adminResetLeaderboard(db, actor, trimmed);
        clearWizard();
        reply(
          res.ok ? `Leaderboard Reset! Archived: ${res.data.archivedEntries} \xB7 Cleared: ${res.data.clearedEntries}` : `Leaderboard reset aborted: ${res.error}`
        );
        return;
      }
    }
    if (wiz.flow === "resetdb") {
      if (wiz.step === 1) {
        if (trimmed !== "CONFIRM FULL DB RESET") {
          clearWizard();
          reply("Full DB reset aborted (first confirmation phrase did not match).");
          return;
        }
        wiz.draft.firstPhrase = trimmed;
        wiz.step = 2;
        reply(
          "FULL DB RESET (Step 2/2 \xB7 FINAL CHECK)\nRe-enter exact phrase to create safety backup and wipe database:\nCONFIRM FULL DB RESET"
        );
        return;
      }
      if (wiz.step === 2) {
        const first = String(wiz.draft.firstPhrase ?? "");
        const res = await adminResetDatabase(db, store.getFilePath(), actor, first, trimmed);
        clearWizard();
        reply(
          res.ok ? `Full Database Reset Complete.
Backup ID: ${res.data.backup.backup_id}
Backed Up Players: ${res.data.backup.player_count}
Audit logs preserved.` : `Full DB reset aborted: ${res.error}`
        );
        return;
      }
    }
  });
  if (opts.sendToTelegramApi && replies.length > 0) {
    const token = getTelegramBotToken();
    if (token) {
      for (const r of replies) {
        await sendTelegramApiReply(token, r, callbackQuery?.id);
      }
    }
  }
  return { ok: true, handled: true, replies };
}
export {
  ACTIVE_HAND_LIMIT,
  AI_RANK_PROFILES,
  DEFAULT_GAME_CONFIG,
  DEFAULT_PACK_CONFIG,
  EFFECT_TEMPLATES,
  INITIAL_DECK,
  INITIAL_PLAYER_STATE,
  PACK_CARD_POOL,
  RANK_TIERS,
  ROLE_SLOTS,
  ServerStore,
  adminAscendPlayer,
  adminBanPlayer,
  adminCreateCard,
  adminCreateEffect,
  adminEditCard,
  adminGetCardsPage,
  adminGiftPlayer,
  adminGiftStoreItem,
  adminResetDatabase,
  adminResetLeaderboard,
  adminResetSeason,
  adminSetStorePrice,
  adminToggleScenario,
  adminUnbanPlayer,
  adminUpdateGameConfig,
  adminUpdatePackConfig,
  adminUpdateSeason,
  adminUpsertScenario,
  advanceAfterClash,
  appendAdminAuditLog,
  appendLedgerEntry,
  applyColiseumOutcome,
  applyRequestedFormationSlots,
  applyStoreUnlockToPlayerRecord,
  autoAssignTimeoutFormation,
  buildAiOpponentPoolForRank,
  buildEconomyReport,
  buildPlayerReport,
  buildPlayerStoreCatalog,
  buildSeasonReport,
  buildServerSRankLeaderboard,
  buildSignedTelegramInitDataForTest,
  checkLedgerDrift,
  chooseSeededOpponentFormation,
  completeFinalTrial,
  computeOutcomeHash,
  computePlanChecksum,
  computeScenarioRuleModifier,
  createAntiCheatLog,
  createBattleStateFromPlayer,
  createEmptyDb,
  createInitialColiseumState,
  createInitialPlayerInDb,
  createSeededRng,
  doesCardMatchRole,
  ensureStoreConfig,
  extractAndEquipShadow,
  getActiveScenarioForPlayer,
  getAdminGroupChatId,
  getAdminSummary,
  getAiRankProfile,
  getCardDisplayHp,
  getNativeRoleSlot,
  getPlayerCombinedDeck,
  getPlayerSkillMonarchLevel,
  getRankForRp,
  getTelegramBotToken,
  getTelegramWebhookSecret,
  handleTelegramWebhookUpdate,
  hasSovereignsEchoEquipped,
  isAdminTelegramId,
  issueSessionToken,
  resolveFormationClash,
  resolveSeededPreMatchLeader,
  runAnomalyScan,
  sanitizeDuelForClient,
  selectAiFormationWithProfile,
  simulateDeterministicTurn,
  syncPlayerFromClientDeckMutation,
  toClientPlayerState,
  unsealObsidianPack,
  upsertPlayerLeaderboardEntry,
  validateTelegramInitData,
  verifySessionToken
};
