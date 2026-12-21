// Auto-generated ESM bundle from src/*.ts + server/*.ts via scripts/build-lambdas.mjs

// src/gameState.ts
var CARD_ELEMENTS = [
  "EMBER",
  "FROST",
  "VOID",
  "ARCANE",
  "STEEL",
  "NATURE"
];
var ELEMENT_ADVANTAGE_MAP = {
  EMBER: "FROST",
  FROST: "VOID",
  VOID: "ARCANE",
  ARCANE: "STEEL",
  STEEL: "NATURE",
  NATURE: "EMBER"
};
function getCardElement(card) {
  if (card.element && CARD_ELEMENTS.includes(card.element)) {
    return card.element;
  }
  const key = (card.artMotifKey || card.id || card.name || "vessel").toLowerCase();
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return CARD_ELEMENTS[h % CARD_ELEMENTS.length];
}
function getElementAdvantageEdge(attackerEl, defenderEl) {
  if (!attackerEl || !defenderEl) return 0;
  return ELEMENT_ADVANTAGE_MAP[attackerEl] === defenderEl ? 1 : 0;
}
var MAX_DECK_SLOTS = 5;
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
function computeClashAdvantage(player, opponent) {
  const pRank = getRankOrderIndex(player.rank);
  const oRank = getRankOrderIndex(opponent.rank);
  if (pRank !== oRank) {
    return pRank > oRank ? { side: "player", playerPct: 65, opponentPct: 35, reason: `${player.rank}-Rank Edge` } : { side: "opponent", playerPct: 35, opponentPct: 65, reason: `${opponent.rank}-Rank Edge` };
  }
  if (player.wins !== opponent.wins) {
    return player.wins > opponent.wins ? { side: "player", playerPct: 65, opponentPct: 35, reason: `${player.wins}W vs ${opponent.wins}W` } : { side: "opponent", playerPct: 35, opponentPct: 65, reason: `${opponent.wins}W vs ${player.wins}W` };
  }
  if (player.rp !== opponent.rp) {
    return player.rp > opponent.rp ? { side: "player", playerPct: 65, opponentPct: 35, reason: `${player.rp} RP Lead` } : { side: "opponent", playerPct: 35, opponentPct: 65, reason: `${opponent.rp} RP Lead` };
  }
  return { side: "even", playerPct: 50, opponentPct: 50, reason: "Evenly Matched" };
}
var DEFAULT_FEATURE_FLAGS = {
  quests: true,
  feeds: true,
  spectate: true,
  friends: true,
  rematch: true,
  gifting: true,
  codes: true,
  foilPreview: true,
  livingArt: true,
  practice: true,
  album: true,
  trophyHall: true,
  titles: true,
  repairKit: true,
  autoBuilder: true,
  replay: true,
  notificationTabs: true,
  pingIntervalDisplay: true,
  liteDefaults: false
};
var DEFAULT_GAME_CONFIG = {
  baseCoreHp: 12,
  packPrice: 40,
  perfectFitWarriorAtk: 1,
  perfectFitSentinelDef: 1,
  perfectFitMageSpecial: 1,
  liquidHpScale: 1,
  seasonTotalDays: SEASON_LENGTH_DAYS,
  awakeningHpThreshold: 3,
  starScalingFactor: 1,
  statCapMultiplier: 1,
  ascensionTopCap: 50,
  seasonNewGodsCap: SEASON_NEW_GODS_CAP,
  elementsEnabled: true,
  practiceBotDifficulty: "PASSIVE",
  activationTimerSeconds: 20,
  battleDeclareTimerSeconds: 10,
  clashRevealTimerSeconds: 30,
  botFallbackSeconds: 10,
  pauseTimerOnReconnect: true,
  maxReconnectRetries: 5,
  timeoutPenaltyHp: 3,
  maxPenaltyHpPerRound: 3,
  exemptTimeoutPenaltyIfNoCards: true,
  mageSupportOnly: true,
  allowSlotSwaps: true,
  defaultPairing: "ALIGNED",
  emptyOpeningOverflow: true,
  twoVsOneAttackOrder: "LEFT_FIRST",
  mageBuffSurvivesClash: true,
  breachBonusEnabled: true,
  breachBonusValue: 2,
  breachBonusCap: 2,
  directBreachEnabled: true,
  directBreachValue: 1,
  directBreachCap: 1,
  duelistEdgeEnabled: true,
  duelistEdgeValue: 1,
  duelistEdgeCap: 1,
  guardHoldEnabled: true,
  guardHoldDefBonus: 1,
  guardHoldCap: 1,
  flankBonusEnabled: true,
  flankBonusValue: 1,
  flankBonusCap: 1,
  elementEdgeEnabled: true,
  elementEdgeValue: 1,
  elementEdgeCap: 1,
  totalTacticalBonusCap: 3,
  antiStalemateChipEnabled: true,
  antiStalemateChipDamage: 1,
  antiStalemateDefDecayEnabled: true,
  antiStalemateDefDecayValue: 1,
  drawRpDelta: 0,
  drawPreserveStreak: true,
  unlimitedRounds: true,
  featureFlags: { ...DEFAULT_FEATURE_FLAGS }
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
  "cracked-statue",
  "velvet-moth-oracle",
  "neon-ronin-cat",
  "gumball-golem",
  "cassette-wraith",
  "mossback-knight",
  "obsidian-swan",
  "pixel-jester",
  "lunar-ramen-chef",
  "rust-heart-automaton",
  "candy-cane-viper",
  "clockwork-owl",
  "glitch-axolotl",
  "paper-crane-shogun",
  "mushroom-duelist",
  "spiked-coral-brute",
  "frost-lantern-yeti",
  "magma-snail-tank",
  "mirror-face-twin",
  "void-balloon-pup",
  "chrome-talon-falcon"
];
var LIVING_CARD_ART_SUBSCRIPTION_DAYS = 30;
var STORE_CATALOG = [
  {
    id: "living-card-art",
    title: "Living Card Art Pass",
    subtitle: "30-day monthly pass: animates card art & visible to opponents in Arena.",
    badge: "MONTHLY",
    category: "ART",
    defaultStars: 150,
    subscriptionDays: LIVING_CARD_ART_SUBSCRIPTION_DAYS,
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
var MAX_MAIN_SKILL_SLOTS = 2;
var SKILL_ICON_MOTIFS = [
  { key: "heal-chalice", label: "Emerald Chalice", effectType: "HEALING" },
  { key: "heal-hands", label: "Sanctum Hands", effectType: "HEALING" },
  { key: "heal-bloom", label: "Lotus Mend", effectType: "HEALING" },
  { key: "heal-vial", label: "Elixir Vial", effectType: "HEALING" },
  { key: "boost-chevron", label: "Blade Chevron", effectType: "BOOSTER" },
  { key: "boost-anvil", label: "Anvil Flame", effectType: "BOOSTER" },
  { key: "boost-fang", label: "Warlord Fang", effectType: "BOOSTER" },
  { key: "boost-banner", label: "Vanguard Banner", effectType: "BOOSTER" },
  { key: "swap-twin-arrows", label: "Twin Arrows", effectType: "STANCE_SWAP" },
  { key: "swap-mirror", label: "Mirror Rift", effectType: "STANCE_SWAP" },
  { key: "swap-portal", label: "Void Gate", effectType: "STANCE_SWAP" },
  { key: "swap-scales", label: "Fate Scales", effectType: "STANCE_SWAP" },
  { key: "nerf-shard", label: "Cracked Shard", effectType: "STANCE_NERF" },
  { key: "nerf-meteor", label: "Ruin Meteor", effectType: "STANCE_NERF" },
  { key: "nerf-chain", label: "Iron Shackle", effectType: "STANCE_NERF" },
  { key: "nerf-crack", label: "Shatter Sigil", effectType: "STANCE_NERF" },
  { key: "heal-potion-ruby", label: "Ruby Potion", effectType: "HEALING" },
  { key: "heal-sun-halo", label: "Sun Halo", effectType: "HEALING" },
  { key: "heal-feather", label: "Seraph Feather", effectType: "HEALING" },
  { key: "heal-spring-drop", label: "Spring Dew", effectType: "HEALING" },
  { key: "heal-scroll-mend", label: "Mend Scroll", effectType: "HEALING" },
  { key: "heal-phoenix-ash", label: "Phoenix Ember", effectType: "HEALING" },
  { key: "heal-lanternglow", label: "Lantern Balm", effectType: "HEALING" },
  { key: "heal-sacred-bell", label: "Grace Bell", effectType: "HEALING" },
  { key: "heal-honey-jar", label: "Ambrosia Jar", effectType: "HEALING" },
  { key: "heal-heart-gem", label: "Vital Heart", effectType: "HEALING" },
  { key: "boost-greatsword", label: "Colossus Blade", effectType: "BOOSTER" },
  { key: "boost-twin-axes", label: "Fury Axes", effectType: "BOOSTER" },
  { key: "boost-war-drum", label: "War Drum", effectType: "BOOSTER" },
  { key: "boost-crown-flare", label: "Monarch Crown", effectType: "BOOSTER" },
  { key: "boost-lion-crest", label: "Lion Crest", effectType: "BOOSTER" },
  { key: "boost-bolt-spear", label: "Storm Spear", effectType: "BOOSTER" },
  { key: "boost-sun-shield", label: "Aegis Sun", effectType: "BOOSTER" },
  { key: "boost-gauntlet", label: "Titan Fist", effectType: "BOOSTER" },
  { key: "boost-dragon-horn", label: "Dragon Horn", effectType: "BOOSTER" },
  { key: "boost-rage-eye", label: "Frenzy Eye", effectType: "BOOSTER" },
  { key: "swap-hourglass", label: "Chrono Glass", effectType: "STANCE_SWAP" },
  { key: "swap-twin-masks", label: "Janus Masks", effectType: "STANCE_SWAP" },
  { key: "swap-compass", label: "Astral Compass", effectType: "STANCE_SWAP" },
  { key: "swap-portal-ring", label: "Slipstream Ring", effectType: "STANCE_SWAP" },
  { key: "swap-astral-key", label: "Gate Key", effectType: "STANCE_SWAP" },
  { key: "swap-pendulum", label: "Fate Pendulum", effectType: "STANCE_SWAP" },
  { key: "swap-dice-twin", label: "Gamble Dice", effectType: "STANCE_SWAP" },
  { key: "swap-moon-phase", label: "Eclipse Dial", effectType: "STANCE_SWAP" },
  { key: "swap-card-flip", label: "Sleight Flip", effectType: "STANCE_SWAP" },
  { key: "nerf-skull-curse", label: "Bane Skull", effectType: "STANCE_NERF" },
  { key: "nerf-venom-drop", label: "Venom Fang", effectType: "STANCE_NERF" },
  { key: "nerf-thorn-snare", label: "Briar Snare", effectType: "STANCE_NERF" },
  { key: "nerf-frost-lock", label: "Glacial Lock", effectType: "STANCE_NERF" },
  { key: "nerf-hex-eye", label: "Evil Eye", effectType: "STANCE_NERF" },
  { key: "nerf-broken-blade", label: "Sundering Hit", effectType: "STANCE_NERF" },
  { key: "nerf-void-claw", label: "Rift Claw", effectType: "STANCE_NERF" },
  { key: "nerf-ash-timer", label: "Cinder Toll", effectType: "STANCE_NERF" },
  { key: "nerf-soul-leech", label: "Soul Siphon", effectType: "STANCE_NERF" }
];
var DEFAULT_DYNAMIC_SKILLS = [];
function getSkillEffectSummary(skill) {
  const parts = [];
  const pHeal = skill.player_hp_heal ?? skill.core_heal ?? 0;
  const pDmg = skill.player_hp_damage ?? 0;
  const cHeal = skill.heal_per_card ?? 0;
  if (skill.effect_type === "HEALING") {
    if (cHeal > 0) parts.push(`+${cHeal} Card HP \xD7${skill.target_count} ${skill.target_scope}`);
    if (pHeal > 0) parts.push(`+${pHeal} Player HP`);
    if (pDmg > 0) parts.push(`-${pDmg} Enemy Player HP`);
    if (parts.length === 0) parts.push(`Mend \xD7${skill.target_count} ${skill.target_scope}`);
    return parts.join(" \xB7 ");
  }
  if (skill.effect_type === "BOOSTER") {
    const atkB = skill.atk_boost ?? (skill.stat_type === "ATK" || !skill.stat_type ? skill.boost_amount ?? 1 : 0);
    const defB = skill.def_boost ?? (skill.stat_type === "DEF" ? skill.boost_amount ?? 1 : 0);
    const hpB = skill.stat_type === "HP" ? skill.boost_amount ?? 1 : 0;
    if (atkB > 0) parts.push(`+${atkB} ATK`);
    if (defB > 0) parts.push(`+${defB} DEF`);
    if (hpB > 0) parts.push(`+${hpB} Card HP`);
    if (cHeal > 0) parts.push(`+${cHeal} Card HP`);
    if (pHeal > 0) parts.push(`+${pHeal} Player HP`);
    if ((skill.pierce_pct ?? 0) > 0) parts.push(`${skill.pierce_pct}% Pierce`);
    const dur = skill.duration === "DUEL" ? "Duel" : "Phase";
    return `${parts.join(" / ") || "+1 ATK"} \xD7${skill.target_count} ${skill.target_scope} (${dur})`;
  }
  if (skill.effect_type === "STANCE_SWAP") {
    const cd2 = formatSkillCooldownDuration(skill.cooldown_seconds);
    return `Swap 1 Enemy \u2194 1 Slot${cd2 ? ` \xB7 CD ${cd2}` : ""}`;
  }
  const atkR = skill.atk_reduce ?? (skill.stat_type === "ATK" ? skill.reduction_amount ?? 1 : 0);
  const defR = skill.def_reduce ?? (skill.stat_type === "DEF" || !skill.stat_type ? skill.reduction_amount ?? 1 : 0);
  const hpR = skill.card_damage ?? (skill.stat_type === "HP" ? skill.reduction_amount ?? 1 : 0);
  if (atkR > 0) parts.push(`-${atkR} Enemy ATK`);
  if (defR > 0) parts.push(`-${defR} Enemy DEF`);
  if (hpR > 0) parts.push(`-${hpR} Enemy Card HP`);
  if (pDmg > 0) parts.push(`-${pDmg} Enemy Player HP`);
  if ((skill.drain_atk ?? 0) > 0) parts.push(`Drain ${skill.drain_atk} ATK`);
  if ((skill.steal_def ?? 0) > 0) parts.push(`Steal ${skill.steal_def} DEF`);
  const cd = formatSkillCooldownDuration(skill.cooldown_seconds);
  return `${parts.join(" \xB7 ") || "-1 Enemy DEF"} (${skill.duration === "DUEL" ? "Duel" : "Phase"})${cd ? ` \xB7 CD ${cd}` : ""}`;
}
function formatSkillCooldownDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  if (s === 0) return "";
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    const m = Math.floor(s % 3600 / 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  if (s >= 60) {
    return `${Math.ceil(s / 60)}m`;
  }
  return `${s}s`;
}
function getAllDynamicSkillsForPlayer(player) {
  const list = Array.isArray(player.dynamicSkills) ? player.dynamicSkills : [];
  return list.filter((s) => s.active !== false);
}
function getRankSkillChoicesForTier(skills, rank) {
  return skills.filter(
    (s) => s.active !== false && s.type === "NORMAL" && s.unlock_source.kind === "RANK" && (s.unlock_source.rank ?? s.unlock_source.refId) === rank
  ).slice(0, 3);
}
function getCardRole(special) {
  if (special === "Pierce" || special === "Double Attack") return "STRIKE";
  if (special === "Shield") return "GUARD";
  return "CHANNEL";
}
function getCardEffectText(special, rarity, mythicPenalty) {
  if (rarity === "COMMON" || rarity === "RARE") {
    return "No Effect \xB7 Base stats only";
  }
  let base;
  switch (special) {
    case "Double Attack":
      base = "+2 ATK strike and +2 Empower";
      break;
    case "Pierce":
      base = "Ignores 60% enemy Guard DEF";
      break;
    case "Shield":
      base = "Grants +2 Ward & +2 Guard DEF";
      break;
    case "Drain":
      base = "+1 ATK and siphons 1 Core HP";
      break;
    case "Heal":
      base = "Restores +2 Core & Card HP";
      break;
    case "Steal":
      base = "Steals enemy Guard DEF bonus";
      break;
  }
  if (rarity === "MYTHIC" || rarity === "EPIC") {
    return `${base} \xB7 Penalty: ${mythicPenalty ?? "Recoil -1 Core"}`;
  }
  if (rarity === "SHADOW") {
    return `${base} \xB7 Any Role (1x/Duel)`;
  }
  if (rarity === "LEGENDARY") {
    return `${base} \xB7 Pack Exclusive`;
  }
  return base;
}
function formatEffectParamsSummary(params) {
  if (!params) return "";
  const parts = [];
  if (params.atkBoost) parts.push(`+${params.atkBoost} ATK`);
  if (params.defBoost) parts.push(`+${params.defBoost} DEF`);
  if (params.shield) parts.push(`+${params.shield} Shield`);
  if (params.piercePct) parts.push(`${params.piercePct}% Pierce`);
  if (params.atkReduce) parts.push(`-${params.atkReduce} Enemy ATK`);
  if (params.defReduce) parts.push(`-${params.defReduce} Enemy DEF`);
  if (params.cardHeal ?? params.healCard) parts.push(`+${params.cardHeal ?? params.healCard} Card HP`);
  if (params.cardDamage) parts.push(`-${params.cardDamage} Enemy Card HP`);
  if (params.coreHeal ?? params.healPlayerHp) parts.push(`+${params.coreHeal ?? params.healPlayerHp} Player HP`);
  if (params.playerHpDamage ?? params.damagePlayerHp) parts.push(`-${params.playerHpDamage ?? params.damagePlayerHp} Enemy HP`);
  if (params.hpDrain) parts.push(`Drain ${params.hpDrain} ATK`);
  if (params.stealDef) parts.push(`Steal ${params.stealDef} DEF`);
  if (params.chainBonus) parts.push(`+${params.chainBonus} Chain ATK`);
  if (params.onDeathAtkShard) parts.push(`On Death +${params.onDeathAtkShard} ATK`);
  if (params.extractionBoost) parts.push(`+${params.extractionBoost}% Extract`);
  return parts.join(" \xB7 ");
}
function resolveCardEffectInfo(card, effectRegistry) {
  const rarity = card.rarity ?? "COMMON";
  const special = card.special ?? "Double Attack";
  const regEntry = card.effectId ? effectRegistry?.[card.effectId] : void 0;
  if (card.effectId && (regEntry || card.effectName || card.effectSummary || card.effectParams)) {
    const mergedParams = {
      ...regEntry?.params ?? {},
      ...card.effectParams ?? {}
    };
    const customSummary = formatEffectParamsSummary(card.effectParams);
    const baseSummary = customSummary || card.effectSummary || regEntry?.description_template || formatEffectParamsSummary(mergedParams) || "Custom Rune Effect";
    const triggerLabel = regEntry?.trigger_phase ? regEntry.trigger_phase.replace(/_/g, " ") : "COMBAT TRIGGER";
    return {
      hasEffect: true,
      effectId: card.effectId,
      effectName: regEntry?.name || card.effectName || card.effectId,
      effectSummary: rarity === "MYTHIC" || rarity === "EPIC" ? `${baseSummary} \xB7 Toll: ${card.mythicPenalty ?? "Recoil -1 HP"}` : baseSummary,
      triggerLabel,
      isRegistryEffect: true,
      params: mergedParams
    };
  }
  if (rarity === "COMMON" || rarity === "RARE") {
    return {
      hasEffect: false,
      effectName: "No Effect",
      effectSummary: "No Effect \xB7 Base combat stats only",
      isRegistryEffect: false
    };
  }
  return {
    hasEffect: true,
    effectName: special,
    effectSummary: getCardEffectText(special, rarity, card.mythicPenalty),
    triggerLabel: "INNATE RUNE",
    isRegistryEffect: false
  };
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
  performanceMode: "auto",
  deck: INITIAL_DECK,
  deckSlots: ["c1", "c2", "c3", null, null],
  unlockedFoils: ["none"],
  equippedFoil: "none",
  equippedSkillIds: [],
  skillLevels: {},
  ownedSkillIds: [],
  skillCooldowns: {},
  rankSkillChoices: {},
  dynamicSkills: [],
  packOpenCount: 0,
  livingCardArt: false,
  livingCardArtExpiresAt: null,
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
    const drawDelta = Math.round(opts.drawRpDelta ?? 0);
    return { rpDelta: drawDelta, baseDelta: drawDelta, upsetBonus: false, streakBonus: 0, teamBonus: 0 };
  }
  const pIdx = getRankOrderIndex(opts.playerRank);
  const oIdx = getRankOrderIndex(opts.opponentRank);
  if (opts.won) {
    const upsetBonus = oIdx > pIdx;
    const baseDelta = upsetBonus ? 35 : 20;
    const streakBonus = Math.min(15, Math.max(0, opts.winStreak) * 5);
    return {
      rpDelta: baseDelta + streakBonus,
      baseDelta,
      upsetBonus,
      streakBonus,
      teamBonus: 0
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
    winStreak: state.streak
  });
  const rpDelta = rpCalc.rpDelta;
  const modeLabel = "@Vex";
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
  const seen = /* @__PURE__ */ new Set();
  const raw = Array.from({ length: MAX_DECK_SLOTS }, (_, i) => {
    const id = state.deckSlots?.[i] ?? null;
    if (!id || !deckIds.has(id) || seen.has(id)) return null;
    seen.add(id);
    return id;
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
  const firstEmptyIdx = currentSlots.findIndex((id) => id === null);
  const targetSlot = existingShadowIdx >= 0 ? existingShadowIdx : firstEmptyIdx;
  const nextSlots = [...currentSlots];
  if (targetSlot >= 0) {
    nextSlots[targetSlot] = extracted.id;
  }
  const nextDeck = syncDeckEquippedFlags(
    [{ ...extracted, equipped: targetSlot >= 0 }, ...withoutDup],
    nextSlots
  );
  return {
    ...state,
    deck: nextDeck,
    deckSlots: nextSlots
  };
}
function toggleDeckCardSlot(state, cardId, preferredSlotIdx) {
  const card = state.deck.find((c) => c.id === cardId);
  if (!card) {
    return { nextState: state, action: "blocked", slotIndex: -1, message: "Card not found." };
  }
  const slots = getNormalizedDeckSlots(state);
  const currentSlotIdx = slots.indexOf(cardId);
  if (currentSlotIdx >= 0) {
    const filledCount = slots.filter((s) => s !== null).length;
    if (filledCount <= 1) {
      return {
        nextState: state,
        action: "blocked",
        slotIndex: currentSlotIdx,
        message: "At least 1 vessel must remain equipped."
      };
    }
    const nextSlots2 = [...slots];
    nextSlots2[currentSlotIdx] = null;
    return {
      nextState: {
        ...state,
        deckSlots: nextSlots2,
        deck: syncDeckEquippedFlags(state.deck, nextSlots2)
      },
      action: "unequipped",
      slotIndex: currentSlotIdx,
      message: `Unequipped ${card.name}`
    };
  }
  if (card.rarity === "SHADOW") {
    const occupiedShadowIdx = slots.findIndex((id) => {
      if (!id) return false;
      const c = state.deck.find((d) => d.id === id);
      return c?.rarity === "SHADOW";
    });
    if (occupiedShadowIdx >= 0) {
      const nextSlots2 = [...slots];
      nextSlots2[occupiedShadowIdx] = cardId;
      return {
        nextState: {
          ...state,
          deckSlots: nextSlots2,
          deck: syncDeckEquippedFlags(state.deck, nextSlots2)
        },
        action: "replaced",
        slotIndex: occupiedShadowIdx,
        message: `Shadow Slot replaced with ${card.name}`
      };
    }
  }
  if (typeof preferredSlotIdx === "number" && preferredSlotIdx >= 0 && preferredSlotIdx < MAX_DECK_SLOTS && slots[preferredSlotIdx] === null) {
    const nextSlots2 = [...slots];
    nextSlots2[preferredSlotIdx] = cardId;
    return {
      nextState: {
        ...state,
        deckSlots: nextSlots2,
        deck: syncDeckEquippedFlags(state.deck, nextSlots2)
      },
      action: "equipped",
      slotIndex: preferredSlotIdx,
      message: `Equipped ${card.name} in Slot ${preferredSlotIdx + 1}`
    };
  }
  const firstEmptyIdx = slots.findIndex((id) => id === null);
  if (firstEmptyIdx >= 0) {
    const nextSlots2 = [...slots];
    nextSlots2[firstEmptyIdx] = cardId;
    return {
      nextState: {
        ...state,
        deckSlots: nextSlots2,
        deck: syncDeckEquippedFlags(state.deck, nextSlots2)
      },
      action: "equipped",
      slotIndex: firstEmptyIdx,
      message: `Equipped ${card.name} in Slot ${firstEmptyIdx + 1}`
    };
  }
  if (typeof preferredSlotIdx !== "number" || preferredSlotIdx < 0 || preferredSlotIdx >= MAX_DECK_SLOTS) {
    return {
      nextState: {
        ...state,
        deckSlots: slots,
        deck: syncDeckEquippedFlags(state.deck, slots)
      },
      action: "blocked",
      slotIndex: -1,
      message: "Deck is full (5/5)"
    };
  }
  const nextSlots = [...slots];
  nextSlots[preferredSlotIdx] = cardId;
  return {
    nextState: {
      ...state,
      deckSlots: nextSlots,
      deck: syncDeckEquippedFlags(state.deck, nextSlots)
    },
    action: "replaced",
    slotIndex: preferredSlotIdx,
    message: `Replaced Slot ${preferredSlotIdx + 1} with ${card.name}`
  };
}
function sacrificeDeckCard(state, cardId) {
  if (state.deck.length <= 1) {
    return { nextState: state, sacrificed: null, coresGained: 0 };
  }
  const target = state.deck.find((c) => c.id === cardId);
  if (!target) {
    return { nextState: state, sacrificed: null, coresGained: 0 };
  }
  const coresGained = target.rarity === "SHADOW" ? 35 : 25;
  const targetSourceId = target.sourceCardId ?? target.id;
  const remaining = state.deck.filter((c) => c.id !== cardId).map((c) => {
    if ((c.sourceCardId ?? c.id) !== targetSourceId) return c;
    if (typeof c.existingCount !== "number") return c;
    return { ...c, existingCount: Math.max(0, c.existingCount - 1) };
  });
  const clearedSlots = getNormalizedDeckSlots(state).map(
    (id) => id === cardId ? null : id
  );
  const nextSlots = clearedSlots.every((id) => id === null) && remaining[0] ? [remaining[0].id, ...clearedSlots.slice(1)] : clearedSlots;
  const normalized = syncDeckEquippedFlags(remaining, nextSlots);
  return {
    nextState: {
      ...state,
      cores: state.cores + coresGained,
      deck: normalized,
      deckSlots: nextSlots
    },
    sacrificed: target,
    coresGained
  };
}
var MAX_CARD_UPGRADE_LEVEL = 5;
var BURN_RARITY_GAIN_PCT = {
  COMMON: 0.01,
  RARE: 0.02,
  MYTHIC: 0.035,
  EPIC: 0.035,
  SHADOW: 0.025,
  LEGENDARY: 0.05
};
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
function canBurnCardToUpgrade(target, fodder, deckLength) {
  if (deckLength <= 1) {
    return { allowed: false, reason: "Cannot burn your last remaining card." };
  }
  if (target.id === fodder.id) {
    return { allowed: false, reason: "Cannot burn a card into itself." };
  }
  if (target.rarity === "SHADOW") {
    return { allowed: false, reason: "Shadow cards are FROZEN -20% and cannot be upgraded." };
  }
  const effectiveMaxCap = Math.max(0, Math.min(MAX_CARD_UPGRADE_LEVEL, target.maxUpgradeCap ?? MAX_CARD_UPGRADE_LEVEL));
  if ((target.upgradeLevel ?? 0) >= effectiveMaxCap) {
    return { allowed: false, reason: `Max upgrade level (${effectiveMaxCap}/${effectiveMaxCap}) reached.` };
  }
  if (target.rarity === "LEGENDARY" && fodder.rarity !== "LEGENDARY" && fodder.rarity !== "MYTHIC" && fodder.rarity !== "EPIC") {
    return { allowed: false, reason: "Legendary cards require Legendary or Mythic fodder." };
  }
  const { capAtk, capDef, capHp } = getCardStatCaps(target);
  const curHp = getCardDisplayHp(target);
  if (target.atk >= capAtk && target.def >= capDef && curHp >= capHp) {
    return { allowed: false, reason: "All stats are already at the +25% upgrade cap." };
  }
  return { allowed: true };
}
function previewCardBurnUpgrade(target, fodder, deckLength = 2) {
  const curHp = getCardDisplayHp(target);
  const curLevel = target.upgradeLevel ?? 0;
  const check = canBurnCardToUpgrade(target, fodder, deckLength);
  if (!check.allowed) {
    return {
      allowed: false,
      reason: check.reason,
      gainAtk: 0,
      gainDef: 0,
      gainHp: 0,
      nextAtk: target.atk,
      nextDef: target.def,
      nextHp: curHp,
      nextLevel: curLevel
    };
  }
  const { baseAtk, baseDef, baseHp } = getCardBaseStats(target);
  const { capAtk, capDef, capHp } = getCardStatCaps(target);
  const rate = BURN_RARITY_GAIN_PCT[fodder.rarity] ?? 0.01;
  const baseTotal = baseAtk + baseDef + baseHp;
  const totalGain = baseTotal * rate;
  const role = getCardRole(target.special);
  const weights = role === "STRIKE" ? { atk: 0.6, def: 0.2, hp: 0.2, primary: "atk" } : role === "GUARD" ? { atk: 0.2, def: 0.6, hp: 0.2, primary: "def" } : { atk: 0.25, def: 0.25, hp: 0.5, primary: "hp" };
  let rawAtkGain = Math.floor(totalGain * weights.atk);
  let rawDefGain = Math.floor(totalGain * weights.def);
  let rawHpGain = Math.floor(totalGain * weights.hp);
  if (weights.primary === "atk" && rawAtkGain < 1) rawAtkGain = 1;
  if (weights.primary === "def" && rawDefGain < 1) rawDefGain = 1;
  if (weights.primary === "hp" && rawHpGain < 1) rawHpGain = 1;
  let nextAtk = Math.min(capAtk, target.atk + rawAtkGain);
  let nextDef = Math.min(capDef, target.def + rawDefGain);
  let nextHp = Math.min(capHp, curHp + rawHpGain);
  if (nextAtk === target.atk && nextDef === target.def && nextHp === curHp) {
    const order = role === "STRIKE" ? ["hp", "def", "atk"] : role === "GUARD" ? ["hp", "atk", "def"] : ["atk", "def", "hp"];
    for (const stat of order) {
      if (stat === "atk" && nextAtk < capAtk) {
        nextAtk += 1;
        break;
      }
      if (stat === "def" && nextDef < capDef) {
        nextDef += 1;
        break;
      }
      if (stat === "hp" && nextHp < capHp) {
        nextHp += 1;
        break;
      }
    }
  }
  const targetCap = Math.max(0, Math.min(MAX_CARD_UPGRADE_LEVEL, target.maxUpgradeCap ?? MAX_CARD_UPGRADE_LEVEL));
  return {
    allowed: true,
    gainAtk: nextAtk - target.atk,
    gainDef: nextDef - target.def,
    gainHp: nextHp - curHp,
    nextAtk,
    nextDef,
    nextHp,
    nextLevel: Math.min(targetCap, curLevel + 1)
  };
}
function burnCardToUpgrade(state, targetCardId, fodderCardId) {
  const target = state.deck.find((c) => c.id === targetCardId);
  const fodder = state.deck.find((c) => c.id === fodderCardId);
  if (!target || !fodder) {
    return {
      nextState: state,
      burnedCard: null,
      updatedCard: null,
      gainAtk: 0,
      gainDef: 0,
      gainHp: 0,
      error: "Selected cards not found in collection."
    };
  }
  const preview = previewCardBurnUpgrade(target, fodder, state.deck.length);
  if (!preview.allowed) {
    return {
      nextState: state,
      burnedCard: null,
      updatedCard: null,
      gainAtk: 0,
      gainDef: 0,
      gainHp: 0,
      error: preview.reason ?? "Upgrade blocked."
    };
  }
  const { baseAtk, baseDef, baseHp } = getCardBaseStats(target);
  const nextMaxHp = typeof target.maxHp === "number" && Number.isFinite(target.maxHp) && target.maxHp > 0 ? Math.max(target.maxHp + preview.gainHp, preview.nextHp) : void 0;
  const nextCurrentHp = typeof target.currentHp === "number" && Number.isFinite(target.currentHp) && nextMaxHp !== void 0 ? Math.max(0, Math.min(nextMaxHp, target.currentHp + preview.gainHp)) : target.currentHp;
  const updatedCard = {
    ...target,
    baseAtk,
    baseDef,
    baseHp,
    atk: preview.nextAtk,
    def: preview.nextDef,
    hp: preview.nextHp,
    ...nextMaxHp !== void 0 ? { maxHp: nextMaxHp } : {},
    ...nextCurrentHp !== void 0 ? { currentHp: nextCurrentHp } : {},
    upgradeLevel: preview.nextLevel
  };
  const fodderSourceId = fodder.sourceCardId ?? fodder.id;
  const remainingDeck = state.deck.filter((c) => c.id !== fodder.id).map((c) => {
    const base = c.id === target.id ? updatedCard : c;
    if ((base.sourceCardId ?? base.id) !== fodderSourceId) return base;
    if (typeof base.existingCount !== "number") return base;
    return { ...base, existingCount: Math.max(0, base.existingCount - 1) };
  });
  const clearedSlots = getNormalizedDeckSlots(state).map(
    (id) => id === fodder.id ? null : id
  );
  const nextSlots = clearedSlots.every((id) => id === null) && remainingDeck[0] ? [remainingDeck[0].id, ...clearedSlots.slice(1)] : clearedSlots;
  const normalizedDeck = syncDeckEquippedFlags(remainingDeck, nextSlots);
  return {
    nextState: {
      ...state,
      deck: normalizedDeck,
      deckSlots: nextSlots
    },
    burnedCard: fodder,
    updatedCard: normalizedDeck.find((c) => c.id === updatedCard.id) ?? updatedCard,
    gainAtk: preview.gainAtk,
    gainDef: preview.gainDef,
    gainHp: preview.gainHp
  };
}
function burnMultipleCardsToUpgrade(state, targetCardId, fodderCardIds) {
  const uniqueIds = Array.from(new Set(fodderCardIds.filter((id) => id && id !== targetCardId)));
  if (uniqueIds.length === 0) {
    return {
      nextState: state,
      burnedCards: [],
      updatedCard: null,
      gainAtk: 0,
      gainDef: 0,
      gainHp: 0,
      error: "Select at least 1 fuel card to burn."
    };
  }
  let working = state;
  const burnedCards = [];
  let gainAtk = 0;
  let gainDef = 0;
  let gainHp = 0;
  let updatedCard = null;
  for (const fodderId of uniqueIds) {
    const step = burnCardToUpgrade(working, targetCardId, fodderId);
    if (step.error || !step.burnedCard || !step.updatedCard) {
      return {
        nextState: state,
        burnedCards: [],
        updatedCard: null,
        gainAtk: 0,
        gainDef: 0,
        gainHp: 0,
        error: step.error ?? "Upgrade blocked."
      };
    }
    working = step.nextState;
    burnedCards.push(step.burnedCard);
    updatedCard = step.updatedCard;
    gainAtk += step.gainAtk;
    gainDef += step.gainDef;
    gainHp += step.gainHp;
  }
  return {
    nextState: working,
    burnedCards,
    updatedCard,
    gainAtk,
    gainDef,
    gainHp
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
  cardWeightMode: "relative",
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
function packPrngUnit(seed) {
  let t = (Math.floor(seed) ^ 1831565813) >>> 0;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function isCardPackEligible(card, weightOverrides = {}) {
  if (card.active === false) return false;
  if (typeof card.maxSupply === "number" && card.maxSupply > 0) {
    const current = typeof card.existingCount === "number" ? card.existingCount : card.mintedCount ?? 0;
    if (current >= card.maxSupply) return false;
  }
  const rawW = weightOverrides[card.id] ?? card.packWeight ?? 10;
  return Number.isFinite(rawW) && rawW > 0;
}
function getEffectiveCardWeight(card, weightOverrides = {}, mode = "relative") {
  const raw = Number(weightOverrides[card.id] ?? card.packWeight ?? 10);
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  if (mode === "percentage") {
    return Math.min(100, raw);
  }
  return raw;
}
var RARITY_FALLBACK_ORDER = [
  "COMMON",
  "RARE",
  "MYTHIC",
  "SHADOW",
  "LEGENDARY"
];
function computeNormalizedPackOdds(cardPool = PACK_CARD_POOL, packConfig) {
  const mode = packConfig?.cardWeightMode === "percentage" ? "percentage" : "relative";
  const overrides = packConfig?.cardWeightOverrides ?? {};
  const rw = {
    ...DEFAULT_PACK_CONFIG.rarityWeights,
    ...packConfig?.rarityWeights ?? {}
  };
  const eligiblePool = cardPool.filter((c) => isCardPackEligible(c, overrides));
  const eligibleCounts = {
    COMMON: 0,
    RARE: 0,
    MYTHIC: 0,
    SHADOW: 0,
    LEGENDARY: 0
  };
  for (const c of eligiblePool) {
    const bucket = c.rarity === "EPIC" ? "MYTHIC" : c.rarity;
    eligibleCounts[bucket] = (eligibleCounts[bucket] ?? 0) + 1;
  }
  const raritySumRaw = RARITY_FALLBACK_ORDER.reduce((acc, r) => acc + Math.max(0, Number(rw[r] ?? 0)), 0);
  const effectiveRarityRaw = {
    COMMON: eligibleCounts.COMMON > 0 ? Math.max(0, Number(rw.COMMON ?? 0)) : 0,
    RARE: eligibleCounts.RARE > 0 ? Math.max(0, Number(rw.RARE ?? 0)) : 0,
    MYTHIC: eligibleCounts.MYTHIC > 0 ? Math.max(0, Number(rw.MYTHIC ?? 0)) : 0,
    SHADOW: eligibleCounts.SHADOW > 0 ? Math.max(0, Number(rw.SHADOW ?? 0)) : 0,
    LEGENDARY: eligibleCounts.LEGENDARY > 0 ? Math.max(0, Number(rw.LEGENDARY ?? 0)) : 0
  };
  const effectiveSum = RARITY_FALLBACK_ORDER.reduce((acc, r) => acc + effectiveRarityRaw[r], 0);
  const denom = effectiveSum > 0 ? effectiveSum : eligiblePool.length > 0 ? 1 : 0;
  const rarityPct = {
    COMMON: denom > 0 ? Number((effectiveRarityRaw.COMMON / denom * 100).toFixed(2)) : 0,
    RARE: denom > 0 ? Number((effectiveRarityRaw.RARE / denom * 100).toFixed(2)) : 0,
    MYTHIC: denom > 0 ? Number((effectiveRarityRaw.MYTHIC / denom * 100).toFixed(2)) : 0,
    SHADOW: denom > 0 ? Number((effectiveRarityRaw.SHADOW / denom * 100).toFixed(2)) : 0,
    LEGENDARY: denom > 0 ? Number((effectiveRarityRaw.LEGENDARY / denom * 100).toFixed(2)) : 0
  };
  const warnings = [];
  if (Math.abs(raritySumRaw - 100) > 0.05) {
    warnings.push(`Rarity weights sum to ${Number(raritySumRaw.toFixed(2))} (auto-normalized to 100%).`);
  }
  for (const r of RARITY_FALLBACK_ORDER) {
    if (Number(rw[r] ?? 0) > 0 && eligibleCounts[r] === 0) {
      warnings.push(`No eligible active cards in ${r}; rolls fall back to next available rarity.`);
    }
  }
  const cardsOut = [];
  for (const r of RARITY_FALLBACK_ORDER) {
    const bucketCards = eligiblePool.filter((c) => (c.rarity === "EPIC" ? "MYTHIC" : c.rarity) === r);
    const weightSum = bucketCards.reduce((acc, c) => acc + getEffectiveCardWeight(c, overrides, mode), 0);
    if (mode === "percentage" && bucketCards.length > 0 && Math.abs(weightSum - 100) > 0.1) {
      warnings.push(`${r} card percentages sum to ${Number(weightSum.toFixed(1))}% (normalized internally).`);
    }
    for (const c of bucketCards) {
      const w = getEffectiveCardWeight(c, overrides, mode);
      const withinRarityPct = weightSum > 0 ? w / weightSum * 100 : 0;
      const overallPct = rarityPct[r] * withinRarityPct / 100;
      cardsOut.push({
        id: c.id,
        name: c.name,
        rarity: c.rarity,
        rawWeight: w,
        withinRarityPct: Number(withinRarityPct.toFixed(2)),
        overallPct: Number(overallPct.toFixed(3))
      });
    }
  }
  return {
    weightMode: mode,
    rarityPct,
    raritySumRaw,
    eligibleCounts,
    cards: cardsOut,
    warnings
  };
}
function rollCardFromProbabilityTable(opts) {
  const mode = opts.packConfig?.cardWeightMode === "percentage" ? "percentage" : "relative";
  const overrides = opts.packConfig?.cardWeightOverrides ?? {};
  const rw = {
    ...DEFAULT_PACK_CONFIG.rarityWeights,
    ...opts.packConfig?.rarityWeights ?? {}
  };
  let eligiblePool = opts.cardPool.filter((c) => isCardPackEligible(c, overrides));
  if (eligiblePool.length === 0) return null;
  if (opts.excludeTemplateIds && opts.excludeTemplateIds.size > 0) {
    const deduped = eligiblePool.filter((c) => !opts.excludeTemplateIds.has(c.id));
    if (deduped.length > 0) {
      eligiblePool = deduped;
    }
  }
  const byRarity = {
    COMMON: [],
    RARE: [],
    MYTHIC: [],
    SHADOW: [],
    LEGENDARY: []
  };
  for (const c of eligiblePool) {
    const bucket = c.rarity === "EPIC" ? "MYTHIC" : c.rarity;
    byRarity[bucket].push(c);
  }
  const weightedBuckets = RARITY_FALLBACK_ORDER.map((r) => ({
    rarity: r,
    weight: Math.max(0, Number(rw[r] ?? 0))
  })).filter((b) => b.weight > 0);
  const bucketTotal = weightedBuckets.reduce((acc, b) => acc + b.weight, 0);
  let targetRarity = "COMMON";
  if (bucketTotal > 0 && weightedBuckets.length > 0) {
    let rCursor = packPrngUnit(opts.seed) * bucketTotal;
    targetRarity = weightedBuckets[weightedBuckets.length - 1].rarity;
    for (const b of weightedBuckets) {
      if (rCursor < b.weight) {
        targetRarity = b.rarity;
        break;
      }
      rCursor -= b.weight;
    }
  }
  let candidates = byRarity[targetRarity];
  if (candidates.length === 0) {
    const targetIdx = RARITY_FALLBACK_ORDER.indexOf(targetRarity);
    const orderedFallbacks = [...RARITY_FALLBACK_ORDER].sort((a, b) => {
      const da = Math.abs(RARITY_FALLBACK_ORDER.indexOf(a) - targetIdx);
      const db = Math.abs(RARITY_FALLBACK_ORDER.indexOf(b) - targetIdx);
      return da !== db ? da - db : RARITY_FALLBACK_ORDER.indexOf(a) - RARITY_FALLBACK_ORDER.indexOf(b);
    });
    for (const fb of orderedFallbacks) {
      if (byRarity[fb].length > 0) {
        candidates = byRarity[fb];
        break;
      }
    }
  }
  if (candidates.length === 0) return null;
  const weightedCards = candidates.map((c) => ({
    card: c,
    weight: getEffectiveCardWeight(c, overrides, mode)
  })).filter((item) => item.weight > 0);
  if (weightedCards.length === 0) return null;
  const totalWeight = weightedCards.reduce((acc, item) => acc + item.weight, 0);
  if (totalWeight <= 0) return weightedCards[0].card;
  let cursor = packPrngUnit(opts.seed + 1013904223) * totalWeight;
  for (const item of weightedCards) {
    if (cursor < item.weight) return item.card;
    cursor -= item.weight;
  }
  return weightedCards[weightedCards.length - 1].card;
}
function unsealObsidianPack(state, opts) {
  const cfg = opts?.packConfig;
  const cost = opts?.cost ?? cfg?.packPrice ?? 40;
  if (state.cores < cost) {
    return { nextState: state, opened: null, error: `Not enough Cores \u2014 need ${cost}` };
  }
  const overrides = cfg?.cardWeightOverrides ?? {};
  const sourcePool = opts?.cardPool ?? PACK_CARD_POOL;
  const eligiblePool = sourcePool.filter((c) => isCardPackEligible(c, overrides));
  if (eligiblePool.length === 0) {
    return {
      nextState: state,
      opened: null,
      error: "Pack supply exhausted \u2014 no active vessels available."
    };
  }
  const packIdx = state.packOpenCount ?? 0;
  const hasSeed = typeof opts?.seed === "number";
  const baseSeed = hasSeed ? Math.abs(Math.floor(opts.seed)) : packIdx * 7919 + state.deck.length * 104729 + 17;
  let rawDrops;
  if (!hasSeed && packIdx === 0) {
    const first = eligiblePool.find((c) => c.id === "pack-mythic-blade") ?? eligiblePool[0];
    const second = eligiblePool.find((c) => c.id === "pack-shadow-tank" && c.id !== first.id) ?? eligiblePool.find((c) => c.id !== first.id) ?? first;
    rawDrops = [first, second];
  } else if (!hasSeed && packIdx === 1) {
    const first = eligiblePool.find((c) => c.id === "pack-rare-lancer") ?? eligiblePool[0];
    const second = eligiblePool.find((c) => c.id === "c4" && c.id !== first.id) ?? eligiblePool.find((c) => c.id !== first.id) ?? first;
    rawDrops = [first, second];
  } else {
    const first = rollCardFromProbabilityTable({
      seed: baseSeed + 101,
      cardPool: eligiblePool,
      packConfig: cfg
    });
    const pickedIds = new Set(first ? [first.id] : []);
    const second = rollCardFromProbabilityTable({
      seed: baseSeed + 9973,
      cardPool: eligiblePool,
      packConfig: cfg,
      excludeTemplateIds: pickedIds
    });
    if (!first || !second) {
      return {
        nextState: state,
        opened: null,
        error: "Pack supply exhausted \u2014 no active vessels available."
      };
    }
    rawDrops = [first, second];
  }
  const equippedSkills = state.equippedSkillIds ?? [];
  const collectorEquipped = equippedSkills.includes("collectors-focus");
  const collectorLv = state.skillLevels?.["collectors-focus"] ?? 1;
  const dupMultiplier = collectorEquipped ? 1 + (25 + (collectorLv - 1) * 10) / 100 : 1;
  let workingDeck = [...state.deck];
  let totalDuplicateCores = 0;
  const dropResults = rawDrops.map((template, idx) => {
    const rolledStarTier = hasSeed || packIdx >= 2 ? rollStarTierForCard(template.rarity, baseSeed + idx * 31 + 5, template.starTier) : template.starTier ?? getDefaultStarTierForRarity(template.rarity);
    const scaled = scaleCardStatsForStarTier(template, rolledStarTier);
    const regParamsRaw = template.effectId ? opts?.effectRegistry?.[template.effectId]?.params : void 0;
    const regParams = regParamsRaw ? Object.fromEntries(
      Object.entries(regParamsRaw).filter(([, v]) => typeof v === "number" && Number.isFinite(v))
    ) : void 0;
    const resolvedEffectParams = template.effectParams ?? (regParams && Object.keys(regParams).length > 0 ? regParams : void 0);
    const isFrozen = Boolean(template.frozen || template.rarity === "SHADOW" || template.penaltyTag?.includes("FROZEN"));
    const existing = workingDeck.find(
      (c) => c.sourceCardId && c.sourceCardId === template.id || c.id === template.id || c.name.toLowerCase() === template.name.toLowerCase()
    );
    if (existing) {
      const baseDup = getDuplicateBaseCores(template.rarity, cfg);
      const dupCores = Math.round(baseDup * dupMultiplier);
      totalDuplicateCores += dupCores;
      return {
        card: {
          ...existing,
          sourceCardId: existing.sourceCardId ?? template.id,
          starTier: existing.starTier ?? rolledStarTier,
          frozen: existing.frozen ?? isFrozen,
          ...resolvedEffectParams ? { effectParams: existing.effectParams ?? resolvedEffectParams } : {},
          existingCount: template.existingCount ?? existing.existingCount,
          maxSupply: template.maxSupply ?? existing.maxSupply ?? null
        },
        isDuplicate: true,
        duplicateCores: dupCores
      };
    }
    const nextSerial = (template.mintedCount ?? 0) + 1;
    const nextExisting = typeof template.existingCount === "number" ? template.existingCount + 1 : nextSerial;
    const newCard = {
      ...scaled,
      id: `${template.id}-${packIdx + 1}-${idx + 1}`,
      sourceCardId: template.sourceCardId ?? template.id,
      baseAtk: scaled.atk,
      baseDef: scaled.def,
      baseHp: scaled.hp,
      starTier: rolledStarTier,
      serialNumber: nextSerial,
      existingCount: nextExisting,
      maxSupply: template.maxSupply ?? null,
      frozen: isFrozen,
      ...resolvedEffectParams ? { effectParams: resolvedEffectParams } : {},
      equipped: false
    };
    workingDeck = [...workingDeck, newCard];
    return {
      card: newCard,
      isDuplicate: false,
      duplicateCores: 0
    };
  });
  const unlockedFoil = null;
  const nextState = {
    ...state,
    cores: state.cores - cost + totalDuplicateCores,
    deck: workingDeck,
    unlockedFoils: state.unlockedFoils ?? ["none"],
    equippedFoil: "none",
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
function resolveSkillMeta(state, skillId) {
  const dynPool = getAllDynamicSkillsForPlayer(state);
  const dyn = dynPool.find((s) => s.skill_id === skillId);
  if (dyn) {
    return { id: dyn.skill_id, name: dyn.name, baseCost: dyn.baseCost, maxLevel: dyn.maxLevel };
  }
  return void 0;
}
function getSkillUpgradeCost(skillId, level, dynamicSkills) {
  const dyn = (dynamicSkills ?? []).find((s) => s.skill_id === skillId);
  const base = dyn?.baseCost ?? 30;
  return base + Math.max(0, level - 1) * 20;
}
function equipPassiveSkill(state, skillId, replaceSlotIdx) {
  const def = resolveSkillMeta(state, skillId);
  if (!def) {
    return { nextState: state, action: "invalid", slotIndex: -1, message: "Skill not found." };
  }
  const current = [...state.equippedSkillIds ?? []].slice(0, MAX_MAIN_SKILL_SLOTS);
  const existingIdx = current.indexOf(skillId);
  if (existingIdx >= 0) {
    return {
      nextState: state,
      action: "already_equipped",
      slotIndex: existingIdx,
      message: `${def.name} active in Main Slot ${existingIdx + 1}`
    };
  }
  if (current.length < MAX_MAIN_SKILL_SLOTS) {
    const nextEquipped = [...current, skillId];
    return {
      nextState: { ...state, equippedSkillIds: nextEquipped },
      action: "equipped",
      slotIndex: nextEquipped.length - 1,
      message: `Equipped ${def.name} in Main Slot ${nextEquipped.length}`
    };
  }
  if (typeof replaceSlotIdx === "number" && replaceSlotIdx >= 0 && replaceSlotIdx < MAX_MAIN_SKILL_SLOTS) {
    const nextEquipped = [...current];
    nextEquipped[replaceSlotIdx] = skillId;
    return {
      nextState: { ...state, equippedSkillIds: nextEquipped },
      action: "swapped",
      slotIndex: replaceSlotIdx,
      message: `Swapped Main Slot ${replaceSlotIdx + 1} to ${def.name}`
    };
  }
  return {
    nextState: state,
    action: "slots_full",
    slotIndex: -1,
    message: "Main slots full (2/2). Choose a slot to swap."
  };
}
function unequipPassiveSkill(state, skillId) {
  const current = state.equippedSkillIds ?? [];
  if (!current.includes(skillId)) {
    return { nextState: state, removed: false, message: "Skill not equipped." };
  }
  const def = resolveSkillMeta(state, skillId);
  return {
    nextState: {
      ...state,
      equippedSkillIds: current.filter((id) => id !== skillId)
    },
    removed: true,
    message: `Removed ${def?.name ?? skillId} from Main Loadout`
  };
}
function upgradePassiveSkill(state, skillId) {
  const def = resolveSkillMeta(state, skillId);
  if (!def) {
    return { nextState: state, upgraded: false, newLevel: 1, cost: 0, error: "Skill not found." };
  }
  const currentLevel = state.skillLevels?.[skillId] ?? 1;
  if (currentLevel >= def.maxLevel) {
    return {
      nextState: state,
      upgraded: false,
      newLevel: currentLevel,
      cost: 0,
      error: `${def.name} is already Max Level.`
    };
  }
  const cost = getSkillUpgradeCost(skillId, currentLevel, state.dynamicSkills);
  if (state.cores < cost) {
    return {
      nextState: state,
      upgraded: false,
      newLevel: currentLevel,
      cost,
      error: `Need ${cost} Cores to upgrade ${def.name}.`
    };
  }
  const nextLevel = currentLevel + 1;
  return {
    nextState: {
      ...state,
      cores: state.cores - cost,
      skillLevels: {
        ...state.skillLevels ?? {},
        [skillId]: nextLevel
      }
    },
    upgraded: true,
    newLevel: nextLevel,
    cost
  };
}
function isLivingCardArtActive(state, nowMs = Date.now()) {
  const expiresAt = state.livingCardArtExpiresAt;
  if (expiresAt) {
    const expMs = Date.parse(expiresAt);
    if (Number.isFinite(expMs)) {
      return expMs > nowMs;
    }
  }
  return Boolean(state.livingCardArt);
}
function isStoreItemOwned(state, itemId) {
  if (itemId === "living-card-art") return isLivingCardArtActive(state);
  const unlocks = new Set(state.storeUnlocks ?? []);
  if (unlocks.has(itemId)) return true;
  if (itemId === "elite-aura") return Boolean(state.eliteAuraUnlocked);
  if (itemId === "extra-emotes") return Boolean(state.emotePackUnlocked);
  if (itemId === "founder-bundle") return Boolean(state.founderBundleUnlocked);
  return false;
}
function applyStoreUnlockToState(state, itemId, opts) {
  const nowMs = opts?.nowMs ?? Date.now();
  const subDays = opts?.subscriptionDays ?? LIVING_CARD_ART_SUBSCRIPTION_DAYS;
  const extendLivingArt = () => {
    const existingMs = state.livingCardArtExpiresAt ? Date.parse(state.livingCardArtExpiresAt) : NaN;
    const baseMs = Number.isFinite(existingMs) && existingMs > nowMs ? existingMs : nowMs;
    return new Date(baseMs + subDays * 24 * 60 * 60 * 1e3).toISOString();
  };
  const unlocks = new Set(state.storeUnlocks ?? []);
  unlocks.add(itemId);
  let livingCardArt = isLivingCardArtActive(state, nowMs);
  let livingCardArtExpiresAt = state.livingCardArtExpiresAt ?? null;
  let eliteAuraUnlocked = Boolean(state.eliteAuraUnlocked);
  let emotePackUnlocked = Boolean(state.emotePackUnlocked);
  let founderBundleUnlocked = Boolean(state.founderBundleUnlocked);
  if (itemId === "living-card-art") {
    livingCardArt = true;
    livingCardArtExpiresAt = extendLivingArt();
  } else if (itemId === "elite-aura") {
    eliteAuraUnlocked = true;
  } else if (itemId === "extra-emotes") {
    emotePackUnlocked = true;
  } else if (itemId === "founder-bundle") {
    founderBundleUnlocked = true;
    livingCardArt = true;
    livingCardArtExpiresAt = extendLivingArt();
    eliteAuraUnlocked = true;
    emotePackUnlocked = true;
    unlocks.add("living-card-art");
    unlocks.add("elite-aura");
    unlocks.add("extra-emotes");
  }
  return {
    ...state,
    livingCardArt,
    livingCardArtExpiresAt,
    eliteAuraUnlocked,
    emotePackUnlocked,
    founderBundleUnlocked,
    storeUnlocks: Array.from(unlocks)
  };
}
function getCardMaxHp(card) {
  if (typeof card.maxHp === "number" && Number.isFinite(card.maxHp) && card.maxHp > 0) {
    return Math.round(card.maxHp);
  }
  const base = getCardDisplayHp(card);
  return Math.min(18, Math.max(5, Math.round(base - 3)));
}
function getCardCurrentHp(card) {
  const maxHp = getCardMaxHp(card);
  if (typeof card.currentHp === "number" && Number.isFinite(card.currentHp)) {
    return Math.max(0, Math.min(maxHp, Math.round(card.currentHp)));
  }
  return maxHp;
}
function getCardRepairCost(card) {
  const maxHp = getCardMaxHp(card);
  const currentHp = getCardCurrentHp(card);
  const missing = Math.max(0, maxHp - currentHp);
  if (missing <= 0) return 0;
  const perHp = card.rarity === "LEGENDARY" ? 6 : card.rarity === "MYTHIC" || card.rarity === "EPIC" ? 5 : card.rarity === "SHADOW" ? 5 : card.rarity === "RARE" ? 3 : 2;
  return Math.max(5, missing * perHp);
}

// src/arenaEngine.ts
var ROLE_SLOTS = ["WARRIOR", "SENTINEL", "MAGE"];
var DEFAULT_ARENA_BALANCE_CONFIG = {
  ...DEFAULT_GAME_CONFIG,
  baseCoreHp: 12,
  perfectFitWarriorAtk: 1,
  perfectFitSentinelDef: 1,
  perfectFitMageSpecial: 1,
  liquidHpScale: 1,
  awakeningHpThreshold: 3,
  elementsEnabled: true
};
var RAW_FALLBACK_CARDS = [
  {
    id: "h-ember",
    name: "Ember Striker",
    rarity: "RARE",
    atk: 5,
    def: 3,
    special: "Double Attack",
    artSourceName: "Fang Wolf in a Tie"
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
function hydrateCard(raw, liquidHpScale = 1) {
  const maxHp = typeof raw.maxHp === "number" && Number.isFinite(raw.maxHp) && raw.maxHp > 0 ? Math.round(raw.maxHp) : computeArenaCardHp(raw, liquidHpScale);
  const currentHp = typeof raw.currentHp === "number" && Number.isFinite(raw.currentHp) ? Math.max(0, Math.min(maxHp, Math.round(raw.currentHp))) : maxHp;
  const element = getCardElement({
    element: raw.element,
    artMotifKey: raw.artMotifKey,
    id: raw.sourceCardId ?? raw.id,
    name: raw.name
  });
  return {
    id: raw.id,
    name: raw.name,
    rarity: raw.rarity,
    atk: raw.atk,
    def: raw.def,
    maxHp,
    currentHp,
    special: raw.special,
    element,
    penaltyTag: raw.penaltyTag,
    mythicPenalty: raw.mythicPenalty,
    upgradeLevel: raw.upgradeLevel,
    sourceCardId: raw.sourceCardId,
    artSourceName: raw.artSourceName,
    effectId: raw.effectId,
    effectName: raw.effectName,
    effectSummary: raw.effectSummary,
    effectParams: raw.effectParams ? { ...raw.effectParams } : void 0,
    starTier: raw.starTier,
    artMotifKey: raw.artMotifKey,
    visualColor: raw.visualColor,
    shadowExtractable: raw.shadowExtractable,
    serialNumber: raw.serialNumber,
    existingCount: raw.existingCount,
    maxSupply: raw.maxSupply,
    statusTags: raw.penaltyTag ? [raw.penaltyTag] : [],
    defeated: currentHp <= 0
  };
}
function cardHasActiveEffect(card) {
  return card.rarity !== "COMMON" && card.rarity !== "RARE";
}
function getPalaceCardRole(card) {
  if (card.special === "Heal" || card.special === "Drain" || card.special === "Steal") {
    return "SUPPORT";
  }
  if (card.special === "Shield") {
    return "DEF_MAJOR";
  }
  return "ATK_MAJOR";
}
function isSupportCard(card) {
  return getPalaceCardRole(card) === "SUPPORT";
}
function normalizePalaceSlot(slot) {
  const key = String(slot ?? "").trim().toUpperCase();
  if (key === "FRONT_LEFT" || key === "WARRIOR" || key === "LEFT" || key === "S1") return "WARRIOR";
  if (key === "FRONT_RIGHT" || key === "SENTINEL" || key === "RIGHT" || key === "S2") return "SENTINEL";
  if (key === "MAGE" || key === "SUPPORT" || key === "S3") return "MAGE";
  return null;
}
function roleSlotToPalaceSlot(role) {
  if (role === "WARRIOR") return "FRONT_LEFT";
  if (role === "SENTINEL") return "FRONT_RIGHT";
  return "MAGE";
}
function getPalaceSlotLabel(role) {
  if (role === "WARRIOR") return "FRONT-LEFT";
  if (role === "SENTINEL") return "FRONT-RIGHT";
  return "MAGE";
}
function validatePalaceSlotPlacement(card, role, mageSupportOnly = true) {
  if (role === "MAGE" && mageSupportOnly && !isSupportCard(card)) {
    return { ok: false, reason: "Mage chamber: Support only" };
  }
  return { ok: true };
}
function getNativeRoleSlot(card) {
  if (card.special === "Pierce" || card.special === "Double Attack") return "WARRIOR";
  if (card.special === "Shield") return "SENTINEL";
  return "MAGE";
}
function doesCardMatchRole(card, role) {
  if (card.rarity === "SHADOW") return true;
  if (role === "MAGE") return isSupportCard(card);
  return getPalaceCardRole(card) === "ATK_MAJOR" || getPalaceCardRole(card) === "DEF_MAJOR";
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
function buildEquippedArenaPool(deck, deckSlots, liquidHpScale = 1) {
  const deckById = new Map(deck.map((c) => [c.id, c]));
  const seenIds = /* @__PURE__ */ new Set();
  const exactEquipped = [];
  for (const slotId of deckSlots.slice(0, 5)) {
    if (!slotId || seenIds.has(slotId)) continue;
    const raw = deckById.get(slotId);
    if (!raw || raw.destroyed) continue;
    const hydrated = hydrateCard(raw, liquidHpScale);
    if (hydrated.currentHp <= 0) continue;
    seenIds.add(slotId);
    exactEquipped.push(hydrated);
  }
  const hand = [];
  const handIds = /* @__PURE__ */ new Set();
  for (const role of ROLE_SLOTS) {
    const match = exactEquipped.find((c) => !handIds.has(c.id) && getNativeRoleSlot(c) === role);
    if (match) {
      hand.push(match);
      handIds.add(match.id);
    }
  }
  for (const card of exactEquipped) {
    if (hand.length >= ACTIVE_HAND_LIMIT) break;
    if (!handIds.has(card.id)) {
      hand.push(card);
      handIds.add(card.id);
    }
  }
  const reserve = exactEquipped.filter((c) => !handIds.has(c.id)).slice(0, 2);
  return { hand, reserve, exactEquipped };
}
function createInitialColiseumState(deck, opts) {
  const isPractice = Boolean(opts?.isPractice);
  const cfgSnapshot = {
    ...DEFAULT_GAME_CONFIG,
    ...opts?.balanceConfig ?? {},
    ...opts?.elementsEnabled !== void 0 ? { elementsEnabled: opts.elementsEnabled } : {},
    ...opts?.practiceBotDifficulty !== void 0 ? { practiceBotDifficulty: opts.practiceBotDifficulty } : {}
  };
  const practiceBotDifficulty = cfgSnapshot.practiceBotDifficulty ?? "PASSIVE";
  const elementsEnabled = cfgSnapshot.elementsEnabled !== false;
  const playerName = opts?.playerName ?? "@SungJin";
  const playerRank = opts?.playerRank ?? "E";
  const playerWinStreak = opts?.playerWinStreak ?? 0;
  const isFinalTrial = !isPractice && Boolean(opts?.isFinalTrial);
  const baseCoreHp = Math.max(6, Math.min(30, Math.round(cfgSnapshot.baseCoreHp)));
  const pfWarrior = Math.max(0, Math.min(5, Math.round(cfgSnapshot.perfectFitWarriorAtk)));
  const pfSentinel = Math.max(0, Math.min(5, Math.round(cfgSnapshot.perfectFitSentinelDef)));
  const pfMage = Math.max(0, Math.min(5, Math.round(cfgSnapshot.perfectFitMageSpecial)));
  const liquidHpScale = Math.max(0.6, Math.min(1.5, Number(cfgSnapshot.liquidHpScale) || 1));
  const awakeningHpThreshold = Math.max(
    1,
    Math.min(8, Math.round(cfgSnapshot.awakeningHpThreshold ?? 3))
  );
  const unlimitedTurns = opts?.unlimitedTurns ?? (cfgSnapshot.unlimitedRounds !== false || isPractice);
  const strictEquippedDeck = Array.isArray(opts?.deckSlots);
  let playerHand;
  let playerReserve;
  if (strictEquippedDeck) {
    const equippedPool = buildEquippedArenaPool(deck, opts.deckSlots, liquidHpScale);
    playerHand = equippedPool.hand;
    playerReserve = equippedPool.reserve;
  } else {
    const equippedFirst = [
      ...deck.filter((c) => c.equipped),
      ...deck.filter((c) => !c.equipped)
    ];
    const balanced = buildBalancedPool(
      equippedFirst.map((c) => hydrateCard(c, liquidHpScale)),
      RAW_FALLBACK_CARDS.map((r) => hydrateCard(r, liquidHpScale))
    );
    playerHand = balanced.hand;
    playerReserve = balanced.reserve;
  }
  if (isPractice && playerHand.length === 0 && deck.length > 0) {
    const nonDestroyed = deck.filter((c) => !c.destroyed).slice(0, 5);
    const fallbackPractice = (nonDestroyed.length > 0 ? nonDestroyed : deck.slice(0, 5)).map((c) => {
      const hydrated = hydrateCard(c, liquidHpScale);
      return hydrated.currentHp > 0 ? hydrated : { ...hydrated, currentHp: Math.max(1, Math.round(hydrated.maxHp * 0.5)), defeated: false };
    });
    playerHand = fallbackPractice.slice(0, ACTIVE_HAND_LIMIT);
    playerReserve = fallbackPractice.slice(ACTIVE_HAND_LIMIT, 5);
  }
  const oppSource = opts?.customOpponentPool && opts.customOpponentPool.length >= 3 ? opts.customOpponentPool.slice(0, 12) : RAW_VEX_POOL.slice(0, 6);
  const opponentPool = oppSource.slice(0, 6).map((raw) => hydrateCard(raw, liquidHpScale));
  const opponentRank = isFinalTrial ? "ASCENDED" : opts?.opponentRank ?? (isPractice ? playerRank : "B");
  const opponentName = opts?.opponentName ?? (isFinalTrial ? "@FirstShadow" : isPractice ? "@TrainingDummy" : "@Vex");
  const opponentRankLabel = opts?.opponentRankLabel ?? (isFinalTrial ? "PANTHEON TRIAL" : isPractice ? `PRACTICE \xB7 ${practiceBotDifficulty}` : `${opponentRank}-RANK`);
  const upsetBonus = !isPractice && opponentRank !== playerRank;
  const extractionChancePct = isPractice ? 0 : calculateShadowExtractionChance({
    upsetBonus,
    shadowMonarchLevel: opts?.shadowMonarchLevel ?? 0,
    turn: 1
  });
  const defaultPairing = cfgSnapshot.defaultPairing === "SWAPPED" ? "SWAPPED" : "ALIGNED";
  return {
    mode: "1v1",
    turn: 1,
    maxTurns: unlimitedTurns ? opts?.maxTurns ?? 999 : opts?.maxTurns ?? 4,
    unlimitedTurns,
    isPractice,
    practiceBotDifficulty,
    elementsEnabled,
    playerShadowPerfectFitUsed: false,
    opponentShadowPerfectFitUsed: false,
    perfectFitWarriorAtk: pfWarrior,
    perfectFitSentinelDef: pfSentinel,
    perfectFitMageSpecial: pfMage,
    awakeningHpThreshold,
    playerLivingArt: Boolean(opts?.playerLivingArt),
    opponentLivingArt: Boolean(opts?.opponentLivingArt),
    effectRegistry: opts?.effectRegistry,
    phase: "PLANNING",
    playerName,
    playerRank,
    playerWinStreak,
    opponentName,
    opponentRank,
    opponentRankLabel,
    isFinalTrial,
    playerHp: baseCoreHp,
    playerMaxHp: baseCoreHp,
    opponentHp: baseCoreHp,
    opponentMaxHp: baseCoreHp,
    playerShield: 0,
    opponentShield: 0,
    playerHand,
    playerReserve,
    playerSlots: createEmptySlots(),
    playerSlotsLocked: createUnlockedMap(),
    opponentSlots: createEmptySlots(),
    opponentSlotsLocked: createUnlockedMap(),
    selectedHandCardId: null,
    opponentPool,
    pendingPlayerFormation: null,
    pendingOpponentFormation: null,
    lastClash: null,
    combatLog: isPractice ? [
      `Practice Room \xB7 No Rewards, No Rank Change, No Supply Loss.`,
      `Place cards into Front-Left, Front-Right & Mage (Support only) to inspect full math.`
    ] : [
      `Round 1 \xB7 Boards start empty. Assign Front-Left, Front-Right & Mage (Support only).`,
      `${opponentName} is placing face-down cards behind the Palace curtain.`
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
    fromScenario: !isPractice && Boolean(opts?.fromScenario),
    activeScenarioTitle: opts?.activeScenario?.title,
    activeScenarioRuleText: opts?.activeScenario?.hidden_rule_text,
    strictEquippedDeck,
    damagedCards: [],
    playerPairing: defaultPairing,
    opponentPairing: defaultPairing,
    playerMageTarget: "ALL",
    opponentMageTarget: "ALL",
    playerCarryOverMods: { atkBuffs: {}, defBuffs: {}, defDecay: {} },
    opponentCarryOverMods: { atkBuffs: {}, defBuffs: {}, defDecay: {} },
    playerRoundPenaltyHp: 0,
    opponentRoundPenaltyHp: 0,
    balanceConfigSnapshot: cfgSnapshot,
    lastPlacementError: null
  };
}
function isCardAssignedToSlot(slots, cardId) {
  for (const role of ROLE_SLOTS) {
    if (slots[role]?.id === cardId) return role;
  }
  return null;
}
function tryAssignCardToRole(state, cardId, role) {
  if (state.phase !== "PLANNING") {
    return { ok: false, error: "Cannot place cards outside Activation phase.", state };
  }
  const card = state.playerHand.find((c) => c.id === cardId);
  if (!card) {
    return { ok: false, error: "Card is not in your active hand.", state };
  }
  const mageSupportOnly = state.balanceConfigSnapshot?.mageSupportOnly !== false;
  const placementCheck = validatePalaceSlotPlacement(card, role, mageSupportOnly);
  if (!placementCheck.ok) {
    return {
      ok: false,
      error: placementCheck.reason,
      state: {
        ...state,
        selectedHandCardId: card.id,
        lastPlacementError: placementCheck.reason,
        combatLog: [placementCheck.reason, state.combatLog[1]]
      }
    };
  }
  if (card.rarity === "SHADOW") {
    const otherShadowInSlots = ROLE_SLOTS.some(
      (r) => state.playerSlots[r]?.rarity === "SHADOW" && state.playerSlots[r]?.id !== card.id
    );
    const otherShadowPlayed = state.playedCards.some(
      (c) => c.rarity === "SHADOW" && c.id !== card.id
    );
    if (otherShadowInSlots || otherShadowPlayed) {
      const msg = "Shadow wildcard limit reached: only 1 Shadow card may enter each duel.";
      return {
        ok: false,
        error: msg,
        state: {
          ...state,
          selectedHandCardId: null,
          lastPlacementError: msg,
          combatLog: [msg, state.combatLog[1]]
        }
      };
    }
  }
  let nextPlayerHand = [...state.playerHand];
  const nextLocks = { ...state.playerSlotsLocked };
  const nextSlots = { ...state.playerSlots };
  const prevRole = isCardAssignedToSlot(nextSlots, cardId);
  const displacedCard = nextSlots[role];
  const isLockedSurvivor = nextLocks[role];
  if (prevRole && prevRole !== role) {
    if (displacedCard) {
      const backCheck = validatePalaceSlotPlacement(displacedCard, prevRole, mageSupportOnly);
      if (!backCheck.ok) {
        return {
          ok: false,
          error: backCheck.reason,
          state: {
            ...state,
            lastPlacementError: backCheck.reason,
            combatLog: [backCheck.reason, state.combatLog[1]]
          }
        };
      }
      nextSlots[prevRole] = displacedCard;
      const prevLock = nextLocks[prevRole];
      nextLocks[prevRole] = nextLocks[role];
      nextLocks[role] = prevLock;
      nextSlots[role] = card;
    } else {
      nextSlots[prevRole] = null;
      nextLocks[role] = nextLocks[prevRole];
      nextLocks[prevRole] = false;
      nextSlots[role] = card;
    }
  } else {
    if (displacedCard && displacedCard.id !== card.id && isLockedSurvivor) {
      if (!nextPlayerHand.some((c) => c.id === displacedCard.id)) {
        nextPlayerHand = [...nextPlayerHand, displacedCard];
      }
      nextLocks[role] = false;
    } else if (isLockedSurvivor) {
      nextLocks[role] = false;
    }
    nextSlots[role] = card;
  }
  const slotLabel = getPalaceSlotLabel(role);
  const cardRole = getPalaceCardRole(card);
  const roleDesc = cardRole === "SUPPORT" ? "Support" : cardRole === "DEF_MAJOR" ? "DEF-Major" : "ATK-Major";
  return {
    ok: true,
    state: {
      ...state,
      playerSlots: nextSlots,
      playerSlotsLocked: nextLocks,
      playerHand: nextPlayerHand,
      selectedHandCardId: null,
      lastPlacementError: null,
      combatLog: [
        isLockedSurvivor && displacedCard ? `Swapped ${slotLabel} with ${card.name} (${roleDesc}); ${displacedCard.name} returned to hand (${displacedCard.currentHp} HP).` : `Placed ${card.name} (${roleDesc}) into ${slotLabel} face-down.`,
        ROLE_SLOTS.every((r) => nextSlots[r] !== null) ? "All 3 Palace openings armed \u2014 tap END PHASE when ready!" : "Assign remaining Palace openings or tap END PHASE."
      ]
    }
  };
}
function swapBoardSlots(state, slotA, slotB) {
  if (state.phase !== "PLANNING") {
    return { ok: false, error: "Cannot swap slots outside Activation phase.", state };
  }
  if (slotA === slotB) return { ok: true, state };
  if (state.balanceConfigSnapshot?.allowSlotSwaps === false) {
    return { ok: false, error: "Slot swapping is disabled by Global Rules.", state };
  }
  const cardA = state.playerSlots[slotA];
  const cardB = state.playerSlots[slotB];
  if (!cardA && !cardB) return { ok: true, state };
  const mageSupportOnly = state.balanceConfigSnapshot?.mageSupportOnly !== false;
  if (cardA) {
    const chkA = validatePalaceSlotPlacement(cardA, slotB, mageSupportOnly);
    if (!chkA.ok) {
      return {
        ok: false,
        error: chkA.reason,
        state: { ...state, lastPlacementError: chkA.reason, combatLog: [chkA.reason, state.combatLog[1]] }
      };
    }
  }
  if (cardB) {
    const chkB = validatePalaceSlotPlacement(cardB, slotA, mageSupportOnly);
    if (!chkB.ok) {
      return {
        ok: false,
        error: chkB.reason,
        state: { ...state, lastPlacementError: chkB.reason, combatLog: [chkB.reason, state.combatLog[1]] }
      };
    }
  }
  return {
    ok: true,
    state: {
      ...state,
      playerSlots: {
        ...state.playerSlots,
        [slotA]: cardB,
        [slotB]: cardA
      },
      playerSlotsLocked: {
        ...state.playerSlotsLocked,
        [slotA]: state.playerSlotsLocked[slotB],
        [slotB]: state.playerSlotsLocked[slotA]
      },
      selectedHandCardId: null,
      lastPlacementError: null,
      combatLog: [
        `Swapped ${getPalaceSlotLabel(slotA)} \u2194 ${getPalaceSlotLabel(slotB)} face-down.`,
        state.combatLog[1]
      ]
    }
  };
}
function declarePlayerPairing(state, pairing) {
  const normalized = pairing === "SWAPPED" || pairing === "SINGLE_LEFT" || pairing === "SINGLE_RIGHT" ? pairing : "ALIGNED";
  return {
    ...state,
    playerPairing: normalized,
    combatLog: [
      normalized === "SWAPPED" ? "Pairing declared: SWAPPED (Left\u2192EnemyRight, Right\u2192EnemyLeft)." : normalized === "SINGLE_LEFT" ? "Pairing declared: Target Enemy FRONT-LEFT opening." : normalized === "SINGLE_RIGHT" ? "Pairing declared: Target Enemy FRONT-RIGHT opening." : "Pairing declared: ALIGNED (Left\u2192EnemyLeft, Right\u2192EnemyRight).",
      state.combatLog[1]
    ]
  };
}
function selectMageTargetSlot(state, target) {
  return {
    ...state,
    playerMageTarget: target,
    combatLog: [
      target === "ALL" ? "Mage support targeting both front openings." : `Mage support focused on ${target.replace("_", "-")}.`,
      state.combatLog[1]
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
  let nextPlayerHand = state.playerHand;
  if (!nextPlayerHand.some((c) => c.id === existing.id)) {
    nextPlayerHand = [...nextPlayerHand, existing];
  }
  return {
    ...state,
    playerSlots: nextSlots,
    playerSlotsLocked: nextLocks,
    playerHand: nextPlayerHand,
    selectedHandCardId: existing.id,
    lastPlacementError: null,
    combatLog: [
      wasLockedSurvivor ? `Returned surviving ${existing.name} (${existing.currentHp} HP) from ${getPalaceSlotLabel(role)} to hand.` : `Removed ${existing.name} from ${getPalaceSlotLabel(role)}.`,
      "Select another card or tap END PHASE."
    ]
  };
}
function applyFlexCardSwap(state, opts) {
  if (state.phase !== "PLANNING") {
    return { nextState: state, occupiedSlot: null, error: "Cannot swap outside PLANNING phase." };
  }
  const chosenFlex = state.playerReserve.find((c) => c.id === opts.reserveCardId);
  if (!chosenFlex) {
    return { nextState: state, occupiedSlot: null, error: "Requested flex reserve card is not available." };
  }
  const swapOutHandCard = (opts.handCardId ? state.playerHand.find((c) => c.id === opts.handCardId) : void 0) ?? state.playerHand.find((c) => isCardAssignedToSlot(state.playerSlots, c.id) === null) ?? state.playerHand[0];
  if (!swapOutHandCard) {
    if (state.playerHand.length >= ACTIVE_HAND_LIMIT) {
      return { nextState: state, occupiedSlot: null, error: "No active hand card to swap with." };
    }
    return {
      nextState: {
        ...state,
        playerHand: [...state.playerHand, chosenFlex],
        playerReserve: state.playerReserve.filter((c) => c.id !== chosenFlex.id),
        selectedHandCardId: chosenFlex.id,
        combatLog: [
          `FLEX DRAW: ${chosenFlex.name.split(",")[0]} entered Active Hand!`,
          state.combatLog[1]
        ]
      },
      occupiedSlot: null
    };
  }
  const occupiedSlot = isCardAssignedToSlot(state.playerSlots, swapOutHandCard.id);
  const mageSupportOnly = state.balanceConfigSnapshot?.mageSupportOnly !== false;
  if (occupiedSlot === "MAGE" && mageSupportOnly && !isSupportCard(chosenFlex)) {
    return { nextState: state, occupiedSlot: null, error: "Mage chamber: Support only" };
  }
  const nextSlots = { ...state.playerSlots };
  if (occupiedSlot) {
    nextSlots[occupiedSlot] = chosenFlex;
  }
  return {
    nextState: {
      ...state,
      playerSlots: nextSlots,
      playerHand: state.playerHand.map((c) => c.id === swapOutHandCard.id ? chosenFlex : c),
      playerReserve: [
        ...state.playerReserve.filter((c) => c.id !== chosenFlex.id),
        swapOutHandCard
      ],
      selectedHandCardId: chosenFlex.id,
      combatLog: [
        occupiedSlot ? `FLEX SWAP: ${chosenFlex.name.split(",")[0]} replaced ${swapOutHandCard.name.split(",")[0]} in ${getPalaceSlotLabel(occupiedSlot)}!` : `FLEX SWAP: ${chosenFlex.name.split(",")[0]} entered Active Hand!`,
        state.combatLog[1]
      ]
    },
    occupiedSlot
  };
}
function applyFlexCardTribute(state, opts) {
  if (state.phase !== "PLANNING") {
    return { nextState: state, healedPlayerHp: false, error: "Cannot tribute outside PLANNING phase." };
  }
  const chosenFlex = state.playerReserve.find((c) => c.id === opts.reserveCardId);
  if (!chosenFlex) {
    return { nextState: state, healedPlayerHp: false, error: "Requested flex reserve card is not available." };
  }
  const healedPlayerHp = state.playerHp < state.playerMaxHp;
  return {
    nextState: {
      ...state,
      playerHp: healedPlayerHp ? Math.min(state.playerMaxHp, state.playerHp + 1) : state.playerHp,
      playerShield: healedPlayerHp ? state.playerShield : state.playerShield + 1,
      playerReserve: state.playerReserve.filter((c) => c.id !== chosenFlex.id),
      combatLog: [
        healedPlayerHp ? `FLEX TRIBUTE: ${chosenFlex.name.split(",")[0]} restored +1 Player HP!` : `FLEX TRIBUTE: ${chosenFlex.name.split(",")[0]} granted +1 Guard Ward!`,
        state.combatLog[1]
      ]
    },
    healedPlayerHp
  };
}
function getEffectiveCardAtk(card) {
  return card.penaltyTag && !card.sourceCardId ? Math.max(1, Math.floor(card.atk * 0.8)) : card.atk;
}
function getEffectiveCardDef(card) {
  return card.penaltyTag && !card.sourceCardId ? Math.max(0, Math.floor(card.def * 0.8)) : card.def;
}
var FRONT_SLOTS_LEFT_FIRST = ["WARRIOR", "SENTINEL"];
var FRONT_SLOTS_RIGHT_FIRST = ["SENTINEL", "WARRIOR"];
function resolveFrontSlotTargets(form, pairing, explicitTargets) {
  const hasLeft = Boolean(form.WARRIOR && !form.WARRIOR.defeated && form.WARRIOR.currentHp > 0);
  const hasRight = Boolean(form.SENTINEL && !form.SENTINEL.defeated && form.SENTINEL.currentHp > 0);
  const pickDefault = (slot) => {
    if (slot === "WARRIOR" && !hasLeft) return null;
    if (slot === "SENTINEL" && !hasRight) return null;
    if (explicitTargets?.[slot]) return explicitTargets[slot];
    if (pairing === "SINGLE_LEFT") return "WARRIOR";
    if (pairing === "SINGLE_RIGHT") return "SENTINEL";
    if (pairing === "SWAPPED") return slot === "WARRIOR" ? "SENTINEL" : "WARRIOR";
    return slot;
  };
  return {
    WARRIOR: pickDefault("WARRIOR"),
    SENTINEL: pickDefault("SENTINEL")
  };
}
function resolveFormationClash(state, opts) {
  if (state.phase !== "REVEAL" || !state.pendingPlayerFormation || !state.pendingOpponentFormation) {
    return state;
  }
  const cfg = {
    ...DEFAULT_GAME_CONFIG,
    ...state.balanceConfigSnapshot ?? {},
    ...state.elementsEnabled !== void 0 ? { elementsEnabled: state.elementsEnabled } : {},
    ...state.practiceBotDifficulty !== void 0 ? { practiceBotDifficulty: state.practiceBotDifficulty } : {}
  };
  const pForm = state.pendingPlayerFormation;
  const oForm = state.pendingOpponentFormation;
  const registry = opts?.effectRegistry ?? state.effectRegistry;
  const scenarioMod = state.fromScenario ? opts?.activeScenario ?? null : null;
  const pPairing = state.playerPairing ?? (cfg.defaultPairing === "SWAPPED" ? "SWAPPED" : "ALIGNED");
  const oPairing = state.opponentPairing ?? (cfg.defaultPairing === "SWAPPED" ? "SWAPPED" : "ALIGNED");
  const escalationActive = false;
  const awakenThresh = state.awakeningHpThreshold ?? DEFAULT_ARENA_BALANCE_CONFIG.awakeningHpThreshold ?? 3;
  const playerAwakened = state.playerHp <= awakenThresh;
  const opponentAwakened = state.opponentHp <= awakenThresh;
  let nextPShadowFitUsed = Boolean(state.playerShadowPerfectFitUsed);
  let nextOShadowFitUsed = Boolean(state.opponentShadowPerfectFitUsed);
  if (pForm.WARRIOR?.rarity === "SHADOW" || pForm.SENTINEL?.rarity === "SHADOW" || pForm.MAGE?.rarity === "SHADOW") {
    nextPShadowFitUsed = true;
  }
  if (oForm.WARRIOR?.rarity === "SHADOW" || oForm.SENTINEL?.rarity === "SHADOW" || oForm.MAGE?.rarity === "SHADOW") {
    nextOShadowFitUsed = true;
  }
  const pMage = pForm.MAGE;
  const oMage = oForm.MAGE;
  const pMageTarget = state.playerMageTarget ?? "ALL";
  const oMageTarget = state.opponentMageTarget ?? "ALL";
  const pAtkBuffSlot = { WARRIOR: 0, SENTINEL: 0 };
  const oAtkBuffSlot = { WARRIOR: 0, SENTINEL: 0 };
  const pDefBuffSlot = { WARRIOR: 0, SENTINEL: 0 };
  const oDefBuffSlot = { WARRIOR: 0, SENTINEL: 0 };
  let pHeal = 0;
  let oHeal = 0;
  let pCardHealAll = 0;
  let oCardHealAll = 0;
  let pCardHealLeft = 0;
  let pCardHealRight = 0;
  let oCardHealLeft = 0;
  let oCardHealRight = 0;
  let pShieldGrant = 0;
  let oShieldGrant = 0;
  let enemyGuardStolen = false;
  let playerGuardStolen = false;
  let pWarriorEmpowered = false;
  let oWarriorEmpowered = false;
  const triggeredEffects = [];
  const applyToTargetFront = (map, target, amount) => {
    if (target === "FRONT_LEFT" || target === "ALL") map.WARRIOR += amount;
    if (target === "FRONT_RIGHT" || target === "ALL") map.SENTINEL += amount;
  };
  if (pMage && cardHasActiveEffect(pMage) && (cfg.mageSupportOnly === false || isSupportCard(pMage))) {
    const tgtLabel = pMageTarget === "ALL" ? "Front Line" : pMageTarget === "FRONT_LEFT" ? "Front-Left" : "Front-Right";
    if (pMage.special === "Heal") {
      pHeal += 2;
      if (pMageTarget === "FRONT_LEFT") pCardHealLeft += 2;
      else if (pMageTarget === "FRONT_RIGHT") pCardHealRight += 2;
      else {
        pCardHealLeft += 2;
        pCardHealRight += 2;
      }
      triggeredEffects.push({
        side: "PLAYER",
        badge: "HEAL",
        text: `${pMage.name}: +2 Player HP & +2 Card HP (${tgtLabel})`,
        tone: "emerald"
      });
    } else if (pMage.special === "Drain") {
      applyToTargetFront(pAtkBuffSlot, pMageTarget, 1);
      applyToTargetFront(oAtkBuffSlot, "ALL", -1);
      pHeal += 1;
      triggeredEffects.push({
        side: "PLAYER",
        badge: "DRAIN",
        text: `${pMage.name}: +1 ATK (${tgtLabel}), -1 enemy ATK, +1 Player HP`,
        tone: "violet"
      });
    } else if (pMage.special === "Steal") {
      enemyGuardStolen = true;
      applyToTargetFront(pAtkBuffSlot, pMageTarget, 1);
      applyToTargetFront(pDefBuffSlot, pMageTarget, 1);
      triggeredEffects.push({
        side: "PLAYER",
        badge: "STEAL",
        text: `${pMage.name}: Stole Ward (+1 ATK / +1 DEF to ${tgtLabel})`,
        tone: "amber"
      });
    } else {
      pWarriorEmpowered = true;
      applyToTargetFront(pAtkBuffSlot, pMageTarget, 2);
      triggeredEffects.push({
        side: "PLAYER",
        badge: "EMPOWER",
        text: `${pMage.name}: +2 ATK surge (${tgtLabel})`,
        tone: "crimson"
      });
    }
  }
  if (oMage && cardHasActiveEffect(oMage) && (cfg.mageSupportOnly === false || isSupportCard(oMage))) {
    const tgtLabel = oMageTarget === "ALL" ? "Front Line" : oMageTarget === "FRONT_LEFT" ? "Front-Left" : "Front-Right";
    if (oMage.special === "Heal") {
      oHeal += 2;
      if (oMageTarget === "FRONT_LEFT") oCardHealLeft += 2;
      else if (oMageTarget === "FRONT_RIGHT") oCardHealRight += 2;
      else {
        oCardHealLeft += 2;
        oCardHealRight += 2;
      }
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE HEAL",
        text: `${oMage.name}: +2 Foe HP & +2 Card HP (${tgtLabel})`,
        tone: "emerald"
      });
    } else if (oMage.special === "Drain") {
      applyToTargetFront(oAtkBuffSlot, oMageTarget, 1);
      applyToTargetFront(pAtkBuffSlot, "ALL", -1);
      oHeal += 1;
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE DRAIN",
        text: `${oMage.name}: +1 ATK (${tgtLabel}), -1 Player ATK, +1 Foe HP`,
        tone: "violet"
      });
    } else if (oMage.special === "Steal") {
      playerGuardStolen = true;
      applyToTargetFront(oAtkBuffSlot, oMageTarget, 1);
      applyToTargetFront(oDefBuffSlot, oMageTarget, 1);
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE STEAL",
        text: `${oMage.name}: Stole Ward (+1 ATK / +1 DEF to ${tgtLabel})`,
        tone: "amber"
      });
    } else {
      oWarriorEmpowered = true;
      applyToTargetFront(oAtkBuffSlot, oMageTarget, 2);
      triggeredEffects.push({
        side: "OPPONENT",
        badge: "FOE EMPOWER",
        text: `${oMage.name}: +2 ATK surge (${tgtLabel})`,
        tone: "crimson"
      });
    }
  }
  const pCarry = state.playerCarryOverMods ?? { atkBuffs: {}, defBuffs: {}, defDecay: {} };
  const oCarry = state.opponentCarryOverMods ?? { atkBuffs: {}, defBuffs: {}, defDecay: {} };
  for (const fs3 of FRONT_SLOTS_LEFT_FIRST) {
    if (pCarry.atkBuffs[fs3]) pAtkBuffSlot[fs3] += pCarry.atkBuffs[fs3];
    if (pCarry.defBuffs[fs3]) pDefBuffSlot[fs3] += pCarry.defBuffs[fs3];
    if (pCarry.defDecay[fs3]) pDefBuffSlot[fs3] -= pCarry.defDecay[fs3];
    if (oCarry.atkBuffs[fs3]) oAtkBuffSlot[fs3] += oCarry.atkBuffs[fs3];
    if (oCarry.defBuffs[fs3]) oDefBuffSlot[fs3] += oCarry.defBuffs[fs3];
    if (oCarry.defDecay[fs3]) oDefBuffSlot[fs3] -= oCarry.defDecay[fs3];
  }
  let pCustomPiercePct = null;
  let oCustomPiercePct = null;
  let pCustomCardHeal = 0;
  let oCustomCardHeal = 0;
  let pCustomCardDamage = 0;
  let oCustomCardDamage = 0;
  let pDirectPlayerDmgToOpp = 0;
  let oDirectPlayerDmgToPlayer = 0;
  let pOnDeathAtkShard = 0;
  let oOnDeathAtkShard = 0;
  let pMythicRecoil = 0;
  let oMythicRecoil = 0;
  if (scenarioMod) {
    if (scenarioMod.warriorAtkDelta) pAtkBuffSlot.WARRIOR += scenarioMod.warriorAtkDelta;
    if (scenarioMod.sentinelDefDelta) pDefBuffSlot.SENTINEL += scenarioMod.sentinelDefDelta;
    if (scenarioMod.mageBoostMultiplier && scenarioMod.mageBoostMultiplier > 1) {
      const mult = Math.min(2, scenarioMod.mageBoostMultiplier);
      pAtkBuffSlot.WARRIOR = Math.round(pAtkBuffSlot.WARRIOR * mult);
      pDefBuffSlot.SENTINEL = Math.round(pDefBuffSlot.SENTINEL * mult);
      pHeal = Math.round(pHeal * mult);
    }
    if (scenarioMod.shadowEscalationDelta && [pForm.WARRIOR, pForm.SENTINEL, pForm.MAGE].some((c) => c?.rarity === "SHADOW")) {
      applyToTargetFront(pAtkBuffSlot, "ALL", scenarioMod.shadowEscalationDelta);
    }
    triggeredEffects.push({
      side: "PLAYER",
      badge: "SCENARIO",
      text: `${scenarioMod.title}: ${scenarioMod.hidden_rule_text}`,
      tone: "amber"
    });
  }
  const playerOnDeathEffects = [];
  const oppOnDeathEffects = [];
  const applyRegistryEffectForSide = (card, role, side) => {
    if (!card.effectId) return;
    const eff = registry?.[card.effectId];
    if (eff && !eff.enabled) return;
    const rawParams = {
      ...eff?.params ?? {},
      ...card.effectParams ?? {}
    };
    const p = {
      ...rawParams,
      coreHeal: rawParams.coreHeal ?? rawParams.healPlayerHp,
      playerHpDamage: rawParams.playerHpDamage ?? rawParams.damagePlayerHp,
      cardHeal: rawParams.cardHeal ?? rawParams.healCard
    };
    const phase = eff?.trigger_phase ?? "PHASE_1_AUTO_CLASH";
    const target = eff?.target ?? "SELF_WARRIOR";
    const effName = eff?.name ?? card.effectName ?? card.effectId;
    const effDesc = card.effectSummary || eff?.description_template || "Custom effect triggered";
    if (phase === "ON_DEATH") {
      const shard = Math.max(0, Math.min(5, Math.round(p.onDeathAtkShard ?? p.atkBoost ?? p.playerHpDamage ?? 1)));
      const deathHeal = Math.max(0, Math.round(p.coreHeal ?? 0));
      if (side === "PLAYER") {
        playerOnDeathEffects.push({ role, cardName: card.name, effName, shard, coreHeal: deathHeal });
        if (role !== "MAGE") pOnDeathAtkShard += shard;
      } else {
        oppOnDeathEffects.push({ role, cardName: card.name, effName, shard, coreHeal: deathHeal });
        if (role !== "MAGE") oOnDeathAtkShard += shard;
      }
      return;
    }
    if (phase !== "PHASE_1_AUTO_CLASH" && phase !== "PHASE_2_FLEX" && phase !== "POST_CLASH") {
      return;
    }
    const ownAtk = side === "PLAYER" ? pAtkBuffSlot : oAtkBuffSlot;
    const enemyAtk = side === "PLAYER" ? oAtkBuffSlot : pAtkBuffSlot;
    const ownDef = side === "PLAYER" ? pDefBuffSlot : oDefBuffSlot;
    const enemyDef = side === "PLAYER" ? oDefBuffSlot : pDefBuffSlot;
    const tgtFront = target === "SELF_WARRIOR" ? "WARRIOR" : target === "SELF_SENTINEL" ? "SENTINEL" : null;
    if (p.atkBoost) {
      if (target === "ENEMY") applyToTargetFront(enemyAtk, "ALL", p.atkBoost);
      else if (target === "BOTH") {
        applyToTargetFront(ownAtk, "ALL", p.atkBoost);
        applyToTargetFront(enemyAtk, "ALL", p.atkBoost);
      } else if (tgtFront) ownAtk[tgtFront] += p.atkBoost;
      else applyToTargetFront(ownAtk, "ALL", p.atkBoost);
    }
    if (p.atkReduce) {
      if (target === "BOTH") {
        applyToTargetFront(ownAtk, "ALL", -p.atkReduce);
        applyToTargetFront(enemyAtk, "ALL", -p.atkReduce);
      } else applyToTargetFront(enemyAtk, "ALL", -p.atkReduce);
    }
    if (p.defBoost) {
      if (target === "ENEMY") applyToTargetFront(enemyDef, "ALL", p.defBoost);
      else if (target === "BOTH") {
        applyToTargetFront(ownDef, "ALL", p.defBoost);
        applyToTargetFront(enemyDef, "ALL", p.defBoost);
      } else if (tgtFront) ownDef[tgtFront] += p.defBoost;
      else applyToTargetFront(ownDef, "ALL", p.defBoost);
    }
    if (p.defReduce) {
      if (target === "BOTH") {
        applyToTargetFront(ownDef, "ALL", -p.defReduce);
        applyToTargetFront(enemyDef, "ALL", -p.defReduce);
      } else applyToTargetFront(enemyDef, "ALL", -p.defReduce);
    }
    if (p.shield) {
      if (tgtFront) ownDef[tgtFront] += p.shield;
      else applyToTargetFront(ownDef, "ALL", p.shield);
      if (side === "PLAYER") pShieldGrant += p.shield;
      else oShieldGrant += p.shield;
    }
    if (p.coreHeal) {
      if (side === "PLAYER") pHeal += p.coreHeal;
      else oHeal += p.coreHeal;
    }
    if (p.playerHpDamage) {
      if (side === "PLAYER") pDirectPlayerDmgToOpp += p.playerHpDamage;
      else oDirectPlayerDmgToPlayer += p.playerHpDamage;
    }
    if (p.cardHeal) {
      if (side === "PLAYER") pCustomCardHeal += p.cardHeal;
      else oCustomCardHeal += p.cardHeal;
    }
    if (p.cardDamage) {
      if (side === "PLAYER") oCustomCardDamage += p.cardDamage;
      else pCustomCardDamage += p.cardDamage;
    }
    if (p.hpDrain) {
      applyToTargetFront(ownAtk, "ALL", p.hpDrain);
      applyToTargetFront(enemyAtk, "ALL", -p.hpDrain);
      if (side === "PLAYER") pHeal += Math.min(2, p.hpDrain);
      else oHeal += Math.min(2, p.hpDrain);
    }
    if (p.stealDef) {
      applyToTargetFront(enemyDef, "ALL", -p.stealDef);
      applyToTargetFront(ownDef, "ALL", p.stealDef);
    }
    if (p.exposeDef) {
      applyToTargetFront(enemyDef, "ALL", -p.exposeDef);
    }
    if (p.chainBonus && state.turn >= 2) {
      applyToTargetFront(ownAtk, "ALL", p.chainBonus);
    }
    if (p.piercePct && p.piercePct > 0) {
      if (side === "PLAYER") pCustomPiercePct = Math.max(pCustomPiercePct ?? 0, Math.min(90, p.piercePct));
      else oCustomPiercePct = Math.max(oCustomPiercePct ?? 0, Math.min(90, p.piercePct));
    }
    if (p.recoil) {
      if (side === "PLAYER") pMythicRecoil += p.recoil;
      else oMythicRecoil += p.recoil;
    }
    triggeredEffects.push({
      side,
      badge: effName.toUpperCase().slice(0, 18),
      text: `${card.name}: ${effDesc}`,
      tone: side === "PLAYER" ? "violet" : "amber"
    });
  };
  for (const role of ROLE_SLOTS) {
    const pCard = pForm[role];
    if (pCard) applyRegistryEffectForSide(pCard, role, "PLAYER");
    const oCard = oForm[role];
    if (oCard) applyRegistryEffectForSide(oCard, role, "OPPONENT");
  }
  for (const fs3 of FRONT_SLOTS_LEFT_FIRST) {
    const pc = pForm[fs3];
    if (pc && (pc.rarity === "MYTHIC" || pc.rarity === "EPIC")) {
      const pen = pc.mythicPenalty ?? "Recoil -1 Core";
      if (pen.includes("Expose")) pDefBuffSlot[fs3] -= 1;
      else pMythicRecoil += 1;
      triggeredEffects.push({ side: "PLAYER", badge: "MYTHIC TOLL", text: `${pc.name}: ${pen}`, tone: "amber" });
    }
    const oc = oForm[fs3];
    if (oc && (oc.rarity === "MYTHIC" || oc.rarity === "EPIC")) {
      const pen = oc.mythicPenalty ?? "Recoil -1 Core";
      if (pen.includes("Expose")) oDefBuffSlot[fs3] -= 1;
      else oMythicRecoil += 1;
      triggeredEffects.push({ side: "OPPONENT", badge: "FOE TOLL", text: `${oc.name}: ${pen}`, tone: "amber" });
    }
  }
  if (pMage && (pMage.rarity === "MYTHIC" || pMage.rarity === "EPIC")) {
    const pen = pMage.mythicPenalty ?? "Recoil -1 Core";
    if (pen.includes("Expose")) applyToTargetFront(pDefBuffSlot, "ALL", -1);
    else pMythicRecoil += 1;
    triggeredEffects.push({ side: "PLAYER", badge: "MYTHIC TOLL", text: `${pMage.name}: ${pen}`, tone: "amber" });
  }
  if (oMage && (oMage.rarity === "MYTHIC" || oMage.rarity === "EPIC")) {
    const pen = oMage.mythicPenalty ?? "Recoil -1 Core";
    if (pen.includes("Expose")) applyToTargetFront(oDefBuffSlot, "ALL", -1);
    else oMythicRecoil += 1;
    triggeredEffects.push({ side: "OPPONENT", badge: "FOE TOLL", text: `${oMage.name}: ${pen}`, tone: "amber" });
  }
  if (!playerGuardStolen && state.playerShield > 0) {
    applyToTargetFront(pDefBuffSlot, "ALL", state.playerShield);
  }
  if (!enemyGuardStolen && state.opponentShield > 0) {
    applyToTargetFront(oDefBuffSlot, "ALL", state.opponentShield);
  }
  const healPreCard = (card, healDelta) => {
    if (!card) return null;
    if (healDelta === 0) return { ...card };
    const nextHp = Math.max(0, Math.min(card.maxHp, card.currentHp + healDelta));
    return { ...card, currentHp: nextHp };
  };
  const prePCard = {
    WARRIOR: healPreCard(pForm.WARRIOR, pCardHealLeft + pCardHealAll + pCustomCardHeal - pCustomCardDamage),
    SENTINEL: healPreCard(pForm.SENTINEL, pCardHealRight + pCardHealAll + pCustomCardHeal - pCustomCardDamage),
    MAGE: healPreCard(pMage, pCustomCardHeal - pCustomCardDamage)
  };
  const preOCard = {
    WARRIOR: healPreCard(oForm.WARRIOR, oCardHealLeft + oCardHealAll + oCustomCardHeal - oCustomCardDamage),
    SENTINEL: healPreCard(oForm.SENTINEL, oCardHealRight + oCardHealAll + oCustomCardHeal - oCustomCardDamage),
    MAGE: healPreCard(oMage, oCustomCardHeal - oCustomCardDamage)
  };
  const computePreSlotStats = (card, atkDelta, defDelta) => {
    if (!card) return { atkMods: [], defMods: [], finalAtk: 0, finalDef: 0 };
    const frozenAtk = card.penaltyTag ? getEffectiveCardAtk(card) - card.atk : 0;
    const frozenDef = card.penaltyTag ? getEffectiveCardDef(card) - card.def : 0;
    const atkMods = [
      ...frozenAtk !== 0 ? [{ label: "Frozen", delta: frozenAtk }] : [],
      ...atkDelta !== 0 ? [{ label: atkDelta > 0 ? "Mage/Skill" : "Drain", delta: atkDelta }] : []
    ];
    const defMods = [
      ...frozenDef !== 0 ? [{ label: "Frozen", delta: frozenDef }] : [],
      ...defDelta !== 0 ? [{ label: defDelta > 0 ? "Mage/Guard" : "Decay/Toll", delta: defDelta }] : []
    ];
    return {
      atkMods,
      defMods,
      finalAtk: Math.max(0, card.atk + atkMods.reduce((s, m) => s + m.delta, 0)),
      finalDef: Math.max(0, card.def + defMods.reduce((s, m) => s + m.delta, 0))
    };
  };
  const pStats = {
    WARRIOR: computePreSlotStats(prePCard.WARRIOR, pAtkBuffSlot.WARRIOR, pDefBuffSlot.WARRIOR),
    SENTINEL: computePreSlotStats(prePCard.SENTINEL, pAtkBuffSlot.SENTINEL, pDefBuffSlot.SENTINEL)
  };
  const oStats = {
    WARRIOR: computePreSlotStats(preOCard.WARRIOR, oAtkBuffSlot.WARRIOR, oDefBuffSlot.WARRIOR),
    SENTINEL: computePreSlotStats(preOCard.SENTINEL, oAtkBuffSlot.SENTINEL, oDefBuffSlot.SENTINEL)
  };
  const remFrontHp = {
    PLAYER: {
      WARRIOR: prePCard.WARRIOR?.currentHp ?? 0,
      SENTINEL: prePCard.SENTINEL?.currentHp ?? 0
    },
    OPPONENT: {
      WARRIOR: preOCard.WARRIOR?.currentHp ?? 0,
      SENTINEL: preOCard.SENTINEL?.currentHp ?? 0
    }
  };
  const remMageHp = {
    PLAYER: prePCard.MAGE?.currentHp ?? 0,
    OPPONENT: preOCard.MAGE?.currentHp ?? 0
  };
  const mageHpStart = {
    PLAYER: remMageHp.PLAYER,
    OPPONENT: remMageHp.OPPONENT
  };
  const remPlayerHp = {
    PLAYER: Math.min(state.playerMaxHp, Math.max(0, state.playerHp + pHeal - pMythicRecoil)),
    OPPONENT: Math.min(state.opponentMaxHp, Math.max(0, state.opponentHp + oHeal - oMythicRecoil))
  };
  const attackOrder = cfg.twoVsOneAttackOrder === "RIGHT_FIRST" ? FRONT_SLOTS_RIGHT_FIRST : FRONT_SLOTS_LEFT_FIRST;
  const pTargets = resolveFrontSlotTargets(prePCard, pPairing, state.playerFrontTargets);
  const oTargets = resolveFrontSlotTargets(preOCard, oPairing, state.opponentFrontTargets);
  const attacks = [];
  const allBonusPlaques = [];
  const overflowChains = [];
  const nextCarryOver = {
    player: {
      atkBuffs: {},
      defBuffs: {},
      defDecay: {
        ...state.playerSlotsLocked.WARRIOR && pCarry.defDecay.WARRIOR ? { WARRIOR: pCarry.defDecay.WARRIOR } : {},
        ...state.playerSlotsLocked.SENTINEL && pCarry.defDecay.SENTINEL ? { SENTINEL: pCarry.defDecay.SENTINEL } : {}
      }
    },
    opponent: {
      atkBuffs: {},
      defBuffs: {},
      defDecay: {
        ...state.opponentSlotsLocked.WARRIOR && oCarry.defDecay.WARRIOR ? { WARRIOR: oCarry.defDecay.WARRIOR } : {},
        ...state.opponentSlotsLocked.SENTINEL && oCarry.defDecay.SENTINEL ? { SENTINEL: oCarry.defDecay.SENTINEL } : {}
      }
    }
  };
  const elementsOn = cfg.elementsEnabled !== false;
  const totalBonusCap = Math.max(0, cfg.totalTacticalBonusCap ?? 3);
  const pendingOverflows = [];
  const executeSideFrontAttacks = (attSide) => {
    const defSide = attSide === "PLAYER" ? "OPPONENT" : "PLAYER";
    const attForm = attSide === "PLAYER" ? prePCard : preOCard;
    const defForm = defSide === "PLAYER" ? prePCard : preOCard;
    const attStatsMap = attSide === "PLAYER" ? pStats : oStats;
    const defStatsMap = defSide === "PLAYER" ? pStats : oStats;
    const targetsMap = attSide === "PLAYER" ? pTargets : oTargets;
    const customPiercePct = attSide === "PLAYER" ? pCustomPiercePct : oCustomPiercePct;
    const targetHitCount = { WARRIOR: 0, SENTINEL: 0 };
    for (const attSlot of attackOrder) {
      const attCard = attForm[attSlot];
      const targetSlot = targetsMap[attSlot];
      if (!attCard || attCard.defeated || attCard.currentHp <= 0 || !targetSlot) continue;
      targetHitCount[targetSlot] += 1;
      const isFlankHit = targetHitCount[targetSlot] >= 2;
      const defCard = defForm[targetSlot];
      const defAliveAtStart = Boolean(defCard && !defCard.defeated && defCard.currentHp > 0);
      const targetWasEmpty = !defAliveAtStart;
      const attRole = getPalaceCardRole(attCard);
      const defRole = defAliveAtStart && defCard ? getPalaceCardRole(defCard) : null;
      const attPre = attStatsMap[attSlot];
      const defPre = defStatsMap[targetSlot];
      const finalAtk = attPre.finalAtk;
      const finalDef = defAliveAtStart ? defPre.finalDef : 0;
      const isPierce = Boolean(cardHasActiveEffect(attCard) && attCard.special === "Pierce" || customPiercePct !== null);
      const keepRatio = customPiercePct !== null ? Math.max(0.25, 1 - customPiercePct / 100) : 0.4;
      const effectiveDef = defAliveAtStart ? isPierce ? Math.floor(finalDef * keepRatio) : finalDef : 0;
      const pierceIgnoredDef = defAliveAtStart ? finalDef - effectiveDef : 0;
      const attEl = getCardElement(attCard);
      const defEl = defAliveAtStart && defCard ? getCardElement(defCard) : void 0;
      const elAdvantage = elementsOn && attEl && defEl ? getElementAdvantageEdge(attEl, defEl) : 0;
      let baseDamage = defAliveAtStart ? Math.max(0, finalAtk - effectiveDef) : finalAtk;
      let antiStalemateChipApplied = false;
      const bonusPlaques = [];
      let bonusBudgetRemaining = totalBonusCap;
      let uncappedBonusDamage = 0;
      let appliedBonusDamage = 0;
      const pushCappedBonus = (code, label, rawVal, capVal) => {
        const clamped = Math.max(0, Math.min(capVal, rawVal));
        if (clamped <= 0) return;
        uncappedBonusDamage += clamped;
        const applied = Math.min(clamped, bonusBudgetRemaining);
        bonusBudgetRemaining = Math.max(0, bonusBudgetRemaining - applied);
        appliedBonusDamage += applied;
        const plaque = {
          code,
          label: applied < clamped ? `${label} (cap +${applied})` : label,
          delta: clamped,
          cappedDelta: applied,
          targetStat: "DMG",
          attackerSlot: attSlot,
          defenderSlot: targetSlot,
          side: attSide
        };
        bonusPlaques.push(plaque);
        allBonusPlaques.push(plaque);
      };
      if (cfg.antiStalemateChipEnabled !== false && defAliveAtStart && attRole === "ATK_MAJOR" && finalAtk < effectiveDef && finalAtk >= Math.floor(effectiveDef / 2)) {
        const chipVal = Math.max(1, cfg.antiStalemateChipDamage ?? 1);
        if (baseDamage < chipVal) {
          baseDamage = chipVal;
          antiStalemateChipApplied = true;
          const chipPlaque = {
            code: "CHIP_1",
            label: `CHIP ${chipVal}`,
            delta: chipVal,
            cappedDelta: chipVal,
            targetStat: "DMG",
            attackerSlot: attSlot,
            defenderSlot: targetSlot,
            side: attSide
          };
          bonusPlaques.push(chipPlaque);
          allBonusPlaques.push(chipPlaque);
        }
      }
      if (cfg.breachBonusEnabled !== false && defAliveAtStart && attRole === "ATK_MAJOR" && effectiveDef <= Math.floor(finalAtk / 2)) {
        const val = cfg.breachBonusValue ?? 2;
        const cap = cfg.breachBonusCap ?? 2;
        pushCappedBonus("BREACH", `BREACH +${Math.min(cap, val)}`, val, cap);
      }
      if (cfg.directBreachEnabled !== false && targetWasEmpty) {
        const val = cfg.directBreachValue ?? 1;
        const cap = cfg.directBreachCap ?? 1;
        pushCappedBonus("DIRECT_BREACH", "DIRECT BREACH", val, cap);
      }
      let duelistEdgeTriggered = false;
      if (cfg.duelistEdgeEnabled !== false && defAliveAtStart && attRole === "ATK_MAJOR" && defRole === "ATK_MAJOR" && baseDamage > 0) {
        duelistEdgeTriggered = true;
        const val = cfg.duelistEdgeValue ?? 1;
        const cap = cfg.duelistEdgeCap ?? 1;
        pushCappedBonus("DUELIST_EDGE", `DUELIST EDGE +${Math.min(cap, val)}`, val, cap);
      }
      if (cfg.flankBonusEnabled !== false && isFlankHit) {
        const val = cfg.flankBonusValue ?? 1;
        const cap = cfg.flankBonusCap ?? 1;
        pushCappedBonus("FLANK", `FLANK +${Math.min(cap, val)}`, val, cap);
      }
      if (cfg.elementEdgeEnabled !== false && elementsOn && elAdvantage > 0) {
        const val = cfg.elementEdgeValue ?? 1;
        const cap = cfg.elementEdgeCap ?? 1;
        pushCappedBonus("ELEMENT_EDGE", `ELEMENT EDGE +${Math.min(cap, val)}`, val, cap);
      }
      const totalAttackDamage = baseDamage + appliedBonusDamage;
      const defHpBefore = remFrontHp[defSide][targetSlot];
      let defHpAfter = defHpBefore;
      let overkill = 0;
      if (defHpBefore > 0) {
        overkill = Math.max(0, totalAttackDamage - defHpBefore);
        defHpAfter = Math.max(0, defHpBefore - totalAttackDamage);
        remFrontHp[defSide][targetSlot] = defHpAfter;
      } else {
        overkill = totalAttackDamage;
      }
      const defenderDestroyed = Boolean(defAliveAtStart && defHpAfter <= 0);
      let guardHoldTriggered = false;
      let defDecayApplied = false;
      const defCarryTarget = defSide === "PLAYER" ? nextCarryOver.player : nextCarryOver.opponent;
      if (defHpAfter <= 0) {
        delete defCarryTarget.defBuffs[targetSlot];
        delete defCarryTarget.defDecay[targetSlot];
      } else if (defAliveAtStart && defCard && defHpBefore > 0 && defRole === "DEF_MAJOR") {
        if (totalAttackDamage === 0 && cfg.guardHoldEnabled !== false) {
          guardHoldTriggered = true;
          const holdBonus = Math.min(cfg.guardHoldCap ?? 1, cfg.guardHoldDefBonus ?? 1);
          if (holdBonus > 0 && defHpAfter > 0) {
            defCarryTarget.defBuffs[targetSlot] = Math.min(
              cfg.guardHoldCap ?? 1,
              (defCarryTarget.defBuffs[targetSlot] ?? 0) + holdBonus
            );
          }
          const ghPlaque = {
            code: "GUARD_HOLD",
            label: "GUARD HOLD",
            delta: holdBonus,
            cappedDelta: holdBonus,
            targetStat: "DEF",
            attackerSlot: attSlot,
            defenderSlot: targetSlot,
            side: defSide
          };
          bonusPlaques.push(ghPlaque);
          allBonusPlaques.push(ghPlaque);
        }
        if (cfg.antiStalemateDefDecayEnabled !== false && defHpAfter > 0 && finalDef > 0) {
          defDecayApplied = true;
          const decayAmt = Math.max(0, cfg.antiStalemateDefDecayValue ?? 1);
          if (decayAmt > 0) {
            defCarryTarget.defDecay[targetSlot] = (defCarryTarget.defDecay[targetSlot] ?? 0) + decayAmt;
            const decPlaque = {
              code: "DEF_DECAY",
              label: `DEF \u2212${decayAmt}`,
              delta: -decayAmt,
              cappedDelta: -decayAmt,
              targetStat: "DEF",
              attackerSlot: attSlot,
              defenderSlot: targetSlot,
              side: defSide
            };
            bonusPlaques.push(decPlaque);
            allBonusPlaques.push(decPlaque);
          }
        }
      }
      const bonusStr = bonusPlaques.map((b) => b.label).join(" \xB7 ");
      const formulaLine = targetWasEmpty ? `${getPalaceSlotLabel(attSlot)} (${attCard.name}): ${finalAtk} ATK vs EMPTY ${getPalaceSlotLabel(targetSlot)}${bonusStr ? ` \xB7 ${bonusStr}` : ""} \u2192 ${totalAttackDamage} DMG overflow` : `${getPalaceSlotLabel(attSlot)} (${attCard.name}): ${finalAtk} ATK vs ${defCard.name} ${effectiveDef} DEF${bonusStr ? ` \xB7 ${bonusStr}` : ""} \u2192 ${totalAttackDamage} DMG${overkill > 0 ? ` (${overkill} overflow)` : ""}`;
      const breakdown = {
        attackerSide: attSide,
        attackerSlot: attSlot,
        attackerPalaceSlot: roleSlotToPalaceSlot(attSlot),
        attackerName: attCard.name,
        attackerRole: attRole,
        targetSlot,
        targetPalaceSlot: roleSlotToPalaceSlot(targetSlot),
        targetWasEmpty,
        defenderName: defCard?.name ?? "Open Opening",
        defenderRole: defRole,
        baseAtk: attCard.atk,
        atkModifiers: attPre.atkMods,
        finalAtk,
        baseDef: defCard?.def ?? 0,
        defModifiers: defPre.defMods,
        finalDef,
        effectiveDef,
        pierceIgnoredDef,
        baseDamage,
        bonusPlaques,
        uncappedBonusDamage,
        appliedBonusDamage,
        totalBonusCap,
        antiStalemateChipApplied,
        totalAttackDamage,
        defenderHpBefore: defHpBefore,
        defenderHpAfter: defHpAfter,
        defenderDestroyed,
        overkillDamage: overkill,
        overflowToMage: 0,
        overflowToPlayerHp: 0,
        mageHpBefore: mageHpStart[defSide],
        mageHpAfter: mageHpStart[defSide],
        mageDestroyed: false,
        guardHoldTriggered,
        duelistEdgeTriggered,
        defDecayApplied,
        attackerElement: attEl,
        defenderElement: defEl,
        elementAtkEdge: elAdvantage,
        formulaLine
      };
      attacks.push(breakdown);
      pendingOverflows.push({ breakdown, defSide, overkill });
    }
  };
  executeSideFrontAttacks("PLAYER");
  executeSideFrontAttacks("OPPONENT");
  let totalCoreDamageToOpponent = pDirectPlayerDmgToOpp + oMythicRecoil;
  let totalCoreDamageToPlayer = oDirectPlayerDmgToPlayer + pMythicRecoil;
  for (const item of pendingOverflows) {
    const { breakdown, defSide, overkill } = item;
    const mageBefore = remMageHp[defSide];
    breakdown.mageHpBefore = mageBefore;
    if (overkill > 0) {
      let remaining = overkill;
      let toMage = 0;
      if (mageBefore > 0 && cfg.emptyOpeningOverflow !== false) {
        toMage = Math.min(mageBefore, remaining);
        remMageHp[defSide] = Math.max(0, mageBefore - toMage);
        remaining -= toMage;
      }
      const toPlayerHp = remaining;
      if (toPlayerHp > 0) {
        remPlayerHp[defSide] = Math.max(0, remPlayerHp[defSide] - toPlayerHp);
        if (defSide === "OPPONENT") totalCoreDamageToOpponent += toPlayerHp;
        else totalCoreDamageToPlayer += toPlayerHp;
      }
      breakdown.overflowToMage = toMage;
      breakdown.overflowToPlayerHp = toPlayerHp;
      breakdown.mageHpAfter = remMageHp[defSide];
      breakdown.mageDestroyed = Boolean((defSide === "PLAYER" ? prePCard.MAGE : preOCard.MAGE) && mageBefore > 0 && remMageHp[defSide] <= 0);
      overflowChains.push({
        attackerSide: breakdown.attackerSide,
        targetSlot: breakdown.targetSlot,
        targetPalaceSlot: breakdown.targetPalaceSlot,
        totalOverflow: overkill,
        toMage,
        toPlayerHp,
        mageDestroyed: breakdown.mageDestroyed
      });
    } else {
      breakdown.mageHpAfter = mageBefore;
      breakdown.mageDestroyed = Boolean((defSide === "PLAYER" ? prePCard.MAGE : preOCard.MAGE) && mageBefore <= 0);
    }
  }
  if (pDirectPlayerDmgToOpp > 0) {
    remPlayerHp.OPPONENT = Math.max(0, remPlayerHp.OPPONENT - pDirectPlayerDmgToOpp);
  }
  if (oDirectPlayerDmgToPlayer > 0) {
    remPlayerHp.PLAYER = Math.max(0, remPlayerHp.PLAYER - oDirectPlayerDmgToPlayer);
  }
  for (const d of playerOnDeathEffects) {
    const fell = d.role === "WARRIOR" ? remFrontHp.PLAYER.WARRIOR <= 0 : d.role === "SENTINEL" ? remFrontHp.PLAYER.SENTINEL <= 0 : remMageHp.PLAYER <= 0;
    if (fell) {
      if (d.shard > 0) {
        totalCoreDamageToOpponent += d.shard;
        remPlayerHp.OPPONENT = Math.max(0, remPlayerHp.OPPONENT - d.shard);
      }
      if (d.coreHeal > 0) {
        pHeal += d.coreHeal;
        remPlayerHp.PLAYER = Math.min(state.playerMaxHp, remPlayerHp.PLAYER + d.coreHeal);
      }
      if (d.shard > 0 || d.coreHeal > 0) {
        triggeredEffects.push({
          side: "PLAYER",
          badge: d.effName.toUpperCase().slice(0, 18),
          text: `${d.cardName} On-Death: ${d.shard > 0 ? `-${d.shard} Enemy HP` : ""}${d.coreHeal > 0 ? ` +${d.coreHeal} Player HP` : ""}`,
          tone: "violet"
        });
      }
    }
  }
  for (const d of oppOnDeathEffects) {
    const fell = d.role === "WARRIOR" ? remFrontHp.OPPONENT.WARRIOR <= 0 : d.role === "SENTINEL" ? remFrontHp.OPPONENT.SENTINEL <= 0 : remMageHp.OPPONENT <= 0;
    if (fell) {
      if (d.shard > 0) {
        totalCoreDamageToPlayer += d.shard;
        remPlayerHp.PLAYER = Math.max(0, remPlayerHp.PLAYER - d.shard);
      }
      if (d.coreHeal > 0) {
        oHeal += d.coreHeal;
        remPlayerHp.OPPONENT = Math.min(state.opponentMaxHp, remPlayerHp.OPPONENT + d.coreHeal);
      }
      if (d.shard > 0 || d.coreHeal > 0) {
        triggeredEffects.push({
          side: "OPPONENT",
          badge: d.effName.toUpperCase().slice(0, 18),
          text: `${d.cardName} On-Death: ${d.shard > 0 ? `-${d.shard} Player HP` : ""}${d.coreHeal > 0 ? ` +${d.coreHeal} Foe HP` : ""}`,
          tone: "amber"
        });
      }
    }
  }
  const buildPostClashCard = (card, afterHp, tagsInput) => {
    if (!card) return null;
    const clampedHp = Math.max(0, Math.min(card.maxHp, afterHp));
    const defeated = clampedHp <= 0;
    const tags = [...tagsInput];
    if (card.penaltyTag && !tags.includes(card.penaltyTag)) tags.push(card.penaltyTag);
    if (!defeated && clampedHp <= 3) tags.push("WOUNDED");
    return {
      ...card,
      currentHp: clampedHp,
      defeated,
      statusTags: tags
    };
  };
  const pWarHit = attacks.filter((a) => a.attackerSide === "OPPONENT" && a.targetSlot === "WARRIOR");
  const pSenHit = attacks.filter((a) => a.attackerSide === "OPPONENT" && a.targetSlot === "SENTINEL");
  const oWarHit = attacks.filter((a) => a.attackerSide === "PLAYER" && a.targetSlot === "WARRIOR");
  const oSenHit = attacks.filter((a) => a.attackerSide === "PLAYER" && a.targetSlot === "SENTINEL");
  const updatedPlayerCards = {
    WARRIOR: buildPostClashCard(
      prePCard.WARRIOR,
      remFrontHp.PLAYER.WARRIOR,
      pWarHit.some((a) => a.guardHoldTriggered) ? ["GUARD HOLD"] : []
    ),
    SENTINEL: buildPostClashCard(
      prePCard.SENTINEL,
      remFrontHp.PLAYER.SENTINEL,
      pSenHit.some((a) => a.guardHoldTriggered) ? ["GUARD HOLD"] : []
    ),
    MAGE: buildPostClashCard(prePCard.MAGE, remMageHp.PLAYER, [])
  };
  const updatedOpponentCards = {
    WARRIOR: buildPostClashCard(
      preOCard.WARRIOR,
      remFrontHp.OPPONENT.WARRIOR,
      oWarHit.some((a) => a.guardHoldTriggered) ? ["GUARD HOLD"] : []
    ),
    SENTINEL: buildPostClashCard(
      preOCard.SENTINEL,
      remFrontHp.OPPONENT.SENTINEL,
      oSenHit.some((a) => a.guardHoldTriggered) ? ["GUARD HOLD"] : []
    ),
    MAGE: buildPostClashCard(preOCard.MAGE, remMageHp.OPPONENT, [])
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
    const hitNames = attacks.filter((a) => a.attackerSide === "OPPONENT" && (role === "MAGE" ? a.overflowToMage > 0 : a.targetSlot === role)).map((a) => `${a.attackerName} (${role === "MAGE" ? a.overflowToMage : a.totalAttackDamage} DMG)`);
    newPlayerGraveEntries.push({
      card: c,
      role,
      turnLost: state.turn,
      causeOfDeath: role === "MAGE" ? `Overflow breached Mage chamber${hitNames.length ? `: ${hitNames.join(" + ")}` : ""}` : `Shattered in ${getPalaceSlotLabel(role)}${hitNames.length ? ` by ${hitNames.join(" + ")}` : ""}`
    });
  }
  const newOppGraveEntries = [];
  for (const role of ROLE_SLOTS) {
    const c = updatedOpponentCards[role];
    if (!c || !c.defeated) continue;
    const hitNames = attacks.filter((a) => a.attackerSide === "PLAYER" && (role === "MAGE" ? a.overflowToMage > 0 : a.targetSlot === role)).map((a) => `${a.attackerName} (${role === "MAGE" ? a.overflowToMage : a.totalAttackDamage} DMG)`);
    newOppGraveEntries.push({
      card: c,
      role,
      turnLost: state.turn,
      causeOfDeath: role === "MAGE" ? `Overflow breached Mage chamber${hitNames.length ? `: ${hitNames.join(" + ")}` : ""}` : `Shattered in ${getPalaceSlotLabel(role)}${hitNames.length ? ` by ${hitNames.join(" + ")}` : ""}`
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
  const nextPlayerHp = remPlayerHp.PLAYER;
  const nextOpponentHp = remPlayerHp.OPPONENT;
  const pTotalCardHp = remFrontHp.PLAYER.WARRIOR + remFrontHp.PLAYER.SENTINEL + remMageHp.PLAYER;
  const oTotalCardHp = remFrontHp.OPPONENT.WARRIOR + remFrontHp.OPPONENT.SENTINEL + remMageHp.OPPONENT;
  const playerRemainingScore = pTotalCardHp + totalCoreDamageToOpponent * 4;
  const opponentRemainingScore = oTotalCardHp + totalCoreDamageToPlayer * 4;
  const clashWinner = playerRemainingScore > opponentRemainingScore ? "PLAYER" : opponentRemainingScore > playerRemainingScore ? "OPPONENT" : "DRAW";
  const primaryPlayerAttack = attacks.find((a) => a.attackerSide === "PLAYER" && a.attackerSlot === "WARRIOR") ?? attacks.find((a) => a.attackerSide === "PLAYER");
  const primaryOppAttack = attacks.find((a) => a.attackerSide === "OPPONENT" && a.attackerSlot === "WARRIOR") ?? attacks.find((a) => a.attackerSide === "OPPONENT");
  const pFormulaLine = attacks.filter((a) => a.attackerSide === "PLAYER").map((a) => a.formulaLine).join(" | ") || "Player Front Openings: No active attackers";
  const oFormulaLine = attacks.filter((a) => a.attackerSide === "OPPONENT").map((a) => a.formulaLine).join(" | ") || "Opponent Front Openings: No active attackers";
  const toLegacyBreakdown = (att, side, fallbackLine) => ({
    attackerSide: side,
    attackerName: att?.attackerName ?? "Open Slot",
    baseAtk: att?.baseAtk ?? 0,
    atkModifiers: att?.atkModifiers ?? [],
    finalAtk: att?.finalAtk ?? 0,
    defenderName: att?.defenderName ?? "Open Opening",
    baseDef: att?.baseDef ?? 0,
    defModifiers: att?.defModifiers ?? [],
    finalDef: att?.finalDef ?? 0,
    effectiveDef: att?.effectiveDef ?? 0,
    pierceIgnoredDef: att?.pierceIgnoredDef ?? 0,
    damageToSentinel: att ? att.targetWasEmpty ? att.totalAttackDamage : Math.min(att.defenderHpBefore, att.totalAttackDamage) : 0,
    sentinelHpBefore: att?.defenderHpBefore ?? 0,
    sentinelHpAfter: att?.defenderHpAfter ?? 0,
    sentinelShattered: Boolean(att?.defenderDestroyed || att?.targetWasEmpty),
    breakthroughToMage: att?.overflowToMage ?? 0,
    breakthroughToCore: att?.overflowToPlayerHp ?? 0,
    attackerElement: att?.attackerElement,
    defenderElement: att?.defenderElement,
    elementAtkEdge: att?.elementAtkEdge,
    elementDefEdge: 0,
    formulaLine: att?.formulaLine ?? fallbackLine
  });
  const playerWarriorVsOppSentinel = toLegacyBreakdown(primaryPlayerAttack, "PLAYER", pFormulaLine);
  const oppWarriorVsPlayerSentinel = toLegacyBreakdown(primaryOppAttack, "OPPONENT", oFormulaLine);
  const pOverflowToMageTotal = attacks.filter((a) => a.attackerSide === "PLAYER").reduce((s, a) => s + a.overflowToMage, 0);
  const oOverflowToMageTotal = attacks.filter((a) => a.attackerSide === "OPPONENT").reduce((s, a) => s + a.overflowToMage, 0);
  const mageBreakdown = {
    playerMageName: pMage?.name ?? "Open Chamber",
    playerSpecial: pMage?.special ?? "Heal",
    playerPower: pMage ? pMage.atk + pMage.def : 0,
    oppMageName: oMage?.name ?? "Open Chamber",
    oppSpecial: oMage?.special ?? "Heal",
    oppPower: oMage ? oMage.atk + oMage.def : 0,
    damageToOppMage: pOverflowToMageTotal,
    damageToPlayerMage: oOverflowToMageTotal,
    playerElement: pMage ? getCardElement(pMage) : void 0,
    oppElement: oMage ? getCardElement(oMage) : void 0,
    summaryLine: `MAGE OVERFLOW: Opp Mage -${pOverflowToMageTotal} HP (${remMageHp.OPPONENT} left) \xB7 Player Mage -${oOverflowToMageTotal} HP (${remMageHp.PLAYER} left)`
  };
  const roles = {
    WARRIOR: {
      role: "WARRIOR",
      playerCard: updatedPlayerCards.WARRIOR,
      opponentCard: updatedOpponentCards.WARRIOR,
      playerPower: pStats.WARRIOR.finalAtk,
      opponentPower: oStats.WARRIOR.finalAtk,
      damageToOpponentCard: oWarHit.reduce((s, a) => s + a.totalAttackDamage, 0),
      damageToPlayerCard: pWarHit.reduce((s, a) => s + a.totalAttackDamage, 0),
      opponentCardDefeated: Boolean(updatedOpponentCards.WARRIOR?.defeated),
      playerCardDefeated: Boolean(updatedPlayerCards.WARRIOR?.defeated),
      coreDamageToOpponent: attacks.filter((a) => a.attackerSide === "PLAYER" && a.attackerSlot === "WARRIOR").reduce((s, a) => s + a.overflowToPlayerHp, 0),
      coreDamageToPlayer: attacks.filter((a) => a.attackerSide === "OPPONENT" && a.attackerSlot === "WARRIOR").reduce((s, a) => s + a.overflowToPlayerHp, 0),
      effectLabel: !prePCard.WARRIOR ? "EMPTY LEFT" : `${pStats.WARRIOR.finalAtk} ATK / ${pStats.WARRIOR.finalDef} DEF`
    },
    SENTINEL: {
      role: "SENTINEL",
      playerCard: updatedPlayerCards.SENTINEL,
      opponentCard: updatedOpponentCards.SENTINEL,
      playerPower: pStats.SENTINEL.finalDef,
      opponentPower: oStats.SENTINEL.finalDef,
      damageToOpponentCard: oSenHit.reduce((s, a) => s + a.totalAttackDamage, 0),
      damageToPlayerCard: pSenHit.reduce((s, a) => s + a.totalAttackDamage, 0),
      opponentCardDefeated: Boolean(updatedOpponentCards.SENTINEL?.defeated),
      playerCardDefeated: Boolean(updatedPlayerCards.SENTINEL?.defeated),
      coreDamageToOpponent: attacks.filter((a) => a.attackerSide === "PLAYER" && a.attackerSlot === "SENTINEL").reduce((s, a) => s + a.overflowToPlayerHp, 0),
      coreDamageToPlayer: attacks.filter((a) => a.attackerSide === "OPPONENT" && a.attackerSlot === "SENTINEL").reduce((s, a) => s + a.overflowToPlayerHp, 0),
      effectLabel: !prePCard.SENTINEL ? "EMPTY RIGHT" : `${pStats.SENTINEL.finalAtk} ATK / ${pStats.SENTINEL.finalDef} DEF`
    },
    MAGE: {
      role: "MAGE",
      playerCard: updatedPlayerCards.MAGE,
      opponentCard: updatedOpponentCards.MAGE,
      playerPower: pMage ? pMage.atk + pMage.def : 0,
      opponentPower: oMage ? oMage.atk + oMage.def : 0,
      damageToOpponentCard: pOverflowToMageTotal,
      damageToPlayerCard: oOverflowToMageTotal,
      opponentCardDefeated: Boolean(updatedOpponentCards.MAGE?.defeated),
      playerCardDefeated: Boolean(updatedPlayerCards.MAGE?.defeated),
      coreDamageToOpponent: 0,
      coreDamageToPlayer: 0,
      effectLabel: !pMage ? "EMPTY MAGE" : `${pMage.special.toUpperCase()} (${remMageHp.PLAYER} HP)`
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
  const nextBestCard = totalCoreDamageToOpponent >= state.bestMatchDamage && (updatedPlayerCards.WARRIOR ?? updatedPlayerCards.SENTINEL) ? updatedPlayerCards.WARRIOR ?? updatedPlayerCards.SENTINEL : state.bestMatchCard;
  const line1 = pFormulaLine;
  const line2 = clashWinner === "PLAYER" ? `Palace Push! Dealt -${totalCoreDamageToOpponent} Player HP \xB7 Foe lost ${newOppGraveEntries.length} card(s).` : clashWinner === "OPPONENT" ? `Palace Breached! Took -${totalCoreDamageToPlayer} Player HP \xB7 Lost ${newPlayerGraveEntries.length} card(s).` : `Even Palace Clash! (${oOverflowToMageTotal} / ${pOverflowToMageTotal} Mage overflow).`;
  const prePlayerFormation = {
    WARRIOR: pForm.WARRIOR ? { ...pForm.WARRIOR } : null,
    SENTINEL: pForm.SENTINEL ? { ...pForm.SENTINEL } : null,
    MAGE: pForm.MAGE ? { ...pForm.MAGE } : null
  };
  const preOpponentFormation = {
    WARRIOR: oForm.WARRIOR ? { ...oForm.WARRIOR } : null,
    SENTINEL: oForm.SENTINEL ? { ...oForm.SENTINEL } : null,
    MAGE: oForm.MAGE ? { ...oForm.MAGE } : null
  };
  const buildMageBuffAction = (side, mageCard, atkMap, defMap, healAmt) => {
    if (!mageCard) {
      return { side, targetRole: "WARRIOR", buffKind: "EMPOWER", amount: 0, plaqueText: "" };
    }
    const maxDef = Math.max(defMap.WARRIOR, defMap.SENTINEL);
    const maxAtk = Math.max(atkMap.WARRIOR, atkMap.SENTINEL);
    if (mageCard.special === "Heal") {
      const amt2 = Math.max(2, healAmt);
      return { side, targetRole: "SENTINEL", buffKind: "SHIELD", amount: amt2, plaqueText: `HEAL +${amt2} HP` };
    }
    if (maxDef > maxAtk) {
      return { side, targetRole: "SENTINEL", buffKind: "SHIELD", amount: maxDef, plaqueText: `WARD +${maxDef} DEF` };
    }
    const amt = Math.max(1, maxAtk);
    return { side, targetRole: "WARRIOR", buffKind: "EMPOWER", amount: amt, plaqueText: `EMPOWER +${amt} ATK` };
  };
  const summary = {
    turn: state.turn,
    prePlayerFormation,
    preOpponentFormation,
    prePlayerCoreHp: state.playerHp,
    preOpponentCoreHp: state.opponentHp,
    playerMageBuff: buildMageBuffAction("PLAYER", pMage, pAtkBuffSlot, pDefBuffSlot, pHeal),
    opponentMageBuff: buildMageBuffAction("OPPONENT", oMage, oAtkBuffSlot, oDefBuffSlot, oHeal),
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
    playerDefeatedIds,
    opponentDefeatedIds,
    logLines: [line1, line2],
    playerPairing: pPairing,
    opponentPairing: oPairing,
    attacks,
    allBonusPlaques,
    overflowChains,
    playerMageHpBefore: mageHpStart.PLAYER,
    playerMageHpAfter: remMageHp.PLAYER,
    opponentMageHpBefore: mageHpStart.OPPONENT,
    opponentMageHpAfter: remMageHp.OPPONENT,
    nextCarryOver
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
    playerCarryOverMods: nextCarryOver.player,
    opponentCarryOverMods: nextCarryOver.opponent,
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
  const cfg = {
    ...DEFAULT_GAME_CONFIG,
    ...state.balanceConfigSnapshot ?? {}
  };
  const koReached = state.playerHp <= 0 || state.opponentHp <= 0;
  const unlimited = cfg.unlimitedRounds !== false && state.unlimitedTurns !== false;
  const maxTurnsReached = !unlimited && state.turn >= state.maxTurns;
  const playerAliveInSlots = ROLE_SLOTS.filter((r) => {
    const c = state.playerSlots[r];
    return c !== null && !c.defeated && c.currentHp > 0;
  }).length;
  const oppAliveInSlots = ROLE_SLOTS.filter((r) => {
    const c = state.opponentSlots[r];
    return c !== null && !c.defeated && c.currentHp > 0;
  }).length;
  const playerGraveIds = new Set(state.playerGraveyard.map((g) => g.card.id));
  const oppGraveIds = new Set(state.opponentGraveyard.map((g) => g.card.id));
  const playerSlotIds = new Set(
    ROLE_SLOTS.map((r) => state.playerSlots[r]?.id).filter((id) => Boolean(id))
  );
  const oppSlotIds = new Set(
    ROLE_SLOTS.map((r) => state.opponentSlots[r]?.id).filter((id) => Boolean(id))
  );
  const cleanPlayerHand = state.playerHand.filter(
    (c) => !c.defeated && c.currentHp > 0 && !playerGraveIds.has(c.id) && !playerSlotIds.has(c.id)
  );
  const seenPlayerIds = /* @__PURE__ */ new Set([...playerGraveIds, ...playerSlotIds, ...cleanPlayerHand.map((c) => c.id)]);
  const cleanPlayerReserve = state.playerReserve.filter((c) => {
    if (c.defeated || c.currentHp <= 0 || seenPlayerIds.has(c.id)) return false;
    seenPlayerIds.add(c.id);
    return true;
  });
  const seenOppIds = /* @__PURE__ */ new Set([...oppGraveIds, ...oppSlotIds]);
  const cleanOpponentPool = state.opponentPool.filter((c) => {
    if (c.defeated || c.currentHp <= 0 || seenOppIds.has(c.id)) return false;
    seenOppIds.add(c.id);
    return true;
  });
  const totalAvailableToTeam = cleanPlayerHand.length + cleanPlayerReserve.length;
  const playerExhausted = playerAliveInSlots === 0 && totalAvailableToTeam === 0;
  const opponentExhausted = oppAliveInSlots === 0 && cleanOpponentPool.length === 0;
  if (koReached || maxTurnsReached || playerExhausted || opponentExhausted) {
    const bothKo = state.playerHp <= 0 && state.opponentHp <= 0;
    const bothExhausted = playerExhausted && opponentExhausted;
    let isDraw = false;
    let playerWon = false;
    if (bothKo || bothExhausted) {
      if (state.playerHp === state.opponentHp) isDraw = true;
      else playerWon = state.playerHp > state.opponentHp;
    } else if (state.opponentHp <= 0) {
      playerWon = true;
    } else if (state.playerHp <= 0) {
      playerWon = false;
    } else if (opponentExhausted) {
      playerWon = true;
    } else if (playerExhausted) {
      playerWon = false;
    } else if (maxTurnsReached) {
      if (state.playerHp === state.opponentHp) isDraw = true;
      else playerWon = state.playerHp > state.opponentHp;
    }
    const defeatReason = bothExhausted ? "Mutual Vessel Exhaustion" : playerExhausted ? "Vessel Exhausted \u2014 no cards left in hand or slots" : opponentExhausted ? "Opponent Exhausted \u2014 no cards left in hand or slots" : bothKo ? "Simultaneous KO" : void 0;
    const coresReward = state.isPractice ? 0 : isDraw ? 0 : playerWon ? 60 : 12;
    const mvpBonusCores = 0;
    const rpCalc = calculateRpChange({
      won: playerWon,
      isDraw,
      playerRank: state.playerRank,
      opponentRank: state.opponentRank,
      winStreak: state.playerWinStreak,
      drawRpDelta: cfg.drawRpDelta ?? 0
    });
    const rpReward = state.isPractice ? 0 : rpCalc.rpDelta;
    const echoEquipped = opts?.sovereignsEchoEquipped ?? (opts?.shadowMonarchLevel ?? 0) > 0;
    const existingSourceSet = new Set(opts?.existingShadowSourceIds ?? []);
    const eligibleDestroyed = state.opponentGraveyard.filter(
      (entry) => entry.card.rarity !== "SHADOW" && entry.card.shadowExtractable !== false && !existingSourceSet.has(entry.card.id)
    );
    const pickSeed = typeof opts?.randomRoll === "number" ? Math.max(0, Math.min(0.9999, opts.randomRoll)) : Math.random();
    const defeatedFoe = eligibleDestroyed.length > 0 ? eligibleDestroyed[Math.floor(pickSeed * eligibleDestroyed.length)].card : null;
    let extractBoostFromRegistry = 0;
    for (const c of state.playedCards) {
      if (c.effectId) {
        const eff = opts?.effectRegistry?.[c.effectId];
        if (!eff || eff.enabled) {
          const mergedBoost = c.effectParams?.extractionBoost ?? eff?.params?.extractionBoost ?? 0;
          if ((eff?.trigger_phase === "ON_EXTRACT" || !eff) && mergedBoost > 0) {
            extractBoostFromRegistry += mergedBoost;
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
    const survivingById = /* @__PURE__ */ new Map();
    for (const c of [...cleanPlayerHand, ...cleanPlayerReserve]) {
      if (!c.defeated && c.currentHp > 0) survivingById.set(c.id, c);
    }
    for (const role of ROLE_SLOTS) {
      const slotCard = state.playerSlots[role];
      if (slotCard && !slotCard.defeated && slotCard.currentHp > 0) {
        survivingById.set(slotCard.id, slotCard);
      }
    }
    const damagedCards = Array.from(survivingById.values()).filter((c) => c.currentHp < c.maxHp).map((c) => ({
      id: c.id,
      name: c.name,
      rarity: c.rarity,
      currentHp: c.currentHp,
      maxHp: c.maxHp
    }));
    return {
      ...state,
      phase: "DUEL_END",
      winner: isDraw ? "DRAW" : playerWon ? "PLAYER" : "OPPONENT",
      defeatReason,
      playerHand: cleanPlayerHand,
      playerReserve: cleanPlayerReserve,
      opponentPool: cleanOpponentPool,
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
      damagedCards,
      combatLog: [
        isDraw ? `DRAW \xB7 ${bothExhausted ? "Mutual Vessel Exhaustion" : `Balanced stalemate vs ${state.opponentName}`}. ${rpReward >= 0 ? `+${rpReward}` : rpReward} RP` : playerWon ? opponentExhausted ? `VICTORY \xB7 Enemy vessels exhausted! +${rpReward} RP \xB7 +${coresReward} Cores` : `VICTORY \xB7 ${state.playerName} defeated ${state.opponentName}! +${rpReward} RP \xB7 +${coresReward} Cores` : defeatReason ? `DEFEAT \xB7 ${defeatReason} (${rpReward} RP).` : `DEFEAT \xB7 ${state.opponentName} broke the palace (${rpReward} RP).`,
        playerWon ? extractedShadow ? `Sovereign's Echo ready: extract ${defeatedFoe.name} (-20% Frozen)` : echoEquipped ? "No unextracted enemy card destroyed this duel." : "Equip Sovereign's Echo in Passive Skills to extract defeated foes." : isDraw ? "Rank, Streak, Wins & Losses unchanged on Draw." : "Retreat & reinforce your Shadow Arsenal."
      ]
    };
  }
  const playerNeed = Math.max(0, ACTIVE_HAND_LIMIT - cleanPlayerHand.length);
  const playerDrawn = cleanPlayerReserve.slice(0, playerNeed);
  const nextPlayerReserve = cleanPlayerReserve.slice(playerNeed);
  const nextHand = [...cleanPlayerHand, ...playerDrawn].slice(0, ACTIVE_HAND_LIMIT);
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
  const openSlots = ROLE_SLOTS.filter((r) => state.playerSlots[r] === null).map((r) => getPalaceSlotLabel(r));
  const defaultPairing = cfg.defaultPairing === "SWAPPED" ? "SWAPPED" : "ALIGNED";
  const nextState = {
    ...state,
    turn: nextTurn,
    phase: "PLANNING",
    playerHand: nextHand,
    playerReserve: nextPlayerReserve,
    opponentPool: cleanOpponentPool,
    playerSlotsLocked: nextPlayerLocks,
    opponentSlotsLocked: nextOppLocks,
    playerPairing: defaultPairing,
    opponentPairing: defaultPairing,
    playerFrontTargets: void 0,
    opponentFrontTargets: void 0,
    playerRoundPenaltyHp: 0,
    opponentRoundPenaltyHp: 0,
    selectedHandCardId: null,
    pendingPlayerFormation: null,
    pendingOpponentFormation: null,
    combatLog: [
      openSlots.length > 0 ? `Round ${nextTurn} Activation \xB7 Open slots: ${openSlots.join(", ")}` : `Round ${nextTurn} Activation \xB7 Swap slots/hand or tap END PHASE`,
      state.lastClash?.logLines[0] ?? "Surviving cards hold their Palace openings."
    ]
  };
  return clearTemporaryPhaseSkillModifiers(nextState);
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
function clearTemporaryPhaseSkillModifiers(state) {
  const buffs = state.tempStatBuffs ?? [];
  const phaseBuffs = buffs.filter((b) => b.duration === "PHASE");
  const remaining = buffs.filter((b) => b.duration !== "PHASE");
  if (phaseBuffs.length === 0 && (state.usedSkillIdsPhase?.length ?? 0) === 0) {
    return state;
  }
  const reverseCard = (card, side) => {
    if (!card) return null;
    const matched = phaseBuffs.filter((b) => b.cardId === card.id && b.side === side);
    if (matched.length === 0) return card;
    let nextAtk = card.atk;
    let nextDef = card.def;
    let nextHp = card.currentHp;
    for (const b of matched) {
      if (b.stat === "ATK") nextAtk = Math.max(1, nextAtk - b.delta);
      if (b.stat === "DEF") nextDef = Math.max(0, nextDef - b.delta);
      if (b.stat === "HP") nextHp = Math.max(1, Math.min(card.maxHp, nextHp - b.delta));
    }
    return { ...card, atk: nextAtk, def: nextDef, currentHp: nextHp };
  };
  return {
    ...state,
    usedSkillIdsPhase: [],
    tempStatBuffs: remaining,
    playerSlots: {
      WARRIOR: reverseCard(state.playerSlots.WARRIOR, "PLAYER"),
      SENTINEL: reverseCard(state.playerSlots.SENTINEL, "PLAYER"),
      MAGE: reverseCard(state.playerSlots.MAGE, "PLAYER")
    },
    playerHand: state.playerHand.map((c) => reverseCard(c, "PLAYER")),
    opponentSlots: {
      WARRIOR: reverseCard(state.opponentSlots.WARRIOR, "OPPONENT"),
      SENTINEL: reverseCard(state.opponentSlots.SENTINEL, "OPPONENT"),
      MAGE: reverseCard(state.opponentSlots.MAGE, "OPPONENT")
    },
    opponentPool: state.opponentPool.map((c) => reverseCard(c, "OPPONENT"))
  };
}
function activateSkillInDuel(state, input) {
  const { skill, nowMs = Date.now(), cooldownReadyAtMs } = input;
  if (!skill.active) {
    return { ok: false, error: `${skill.name} is currently disabled.`, nextDuel: state };
  }
  if (cooldownReadyAtMs && cooldownReadyAtMs > nowMs) {
    const mins = Math.max(1, Math.ceil((cooldownReadyAtMs - nowMs) / 6e4));
    return { ok: false, error: `On cooldown \u2014 ready in ${mins}m`, nextDuel: state };
  }
  const usedDuel = state.usedSkillIdsDuel ?? [];
  const usedPhase = state.usedSkillIdsPhase ?? [];
  if (skill.frequency === "ONCE_PER_DUEL" && usedDuel.includes(skill.skill_id)) {
    return { ok: false, error: `${skill.name} can only be used once per duel.`, nextDuel: state };
  }
  if (skill.frequency === "ONCE_PER_PHASE" && usedPhase.includes(skill.skill_id)) {
    return { ok: false, error: `${skill.name} already used this phase.`, nextDuel: state };
  }
  const maxTargets = Math.max(1, Math.min(3, skill.target_count || 1));
  const matchesFriendlyScope = (card, slotRole) => {
    if (skill.target_scope === "ALL" || skill.target_scope === "SELF") return true;
    if (skill.target_scope === "WARRIOR_SENTINEL") {
      return slotRole === "WARRIOR" || slotRole === "SENTINEL" || getNativeRoleSlot(card) === "WARRIOR" || getNativeRoleSlot(card) === "SENTINEL";
    }
    if (skill.target_scope === "WARRIOR" || skill.target_scope === "SENTINEL" || skill.target_scope === "MAGE") {
      return slotRole === skill.target_scope || getNativeRoleSlot(card) === skill.target_scope;
    }
    return true;
  };
  const matchesEnemyScope = (card, slotRole) => {
    if (skill.target_scope === "ENEMY_ALL" || skill.target_scope === "ALL") return true;
    if (skill.target_scope === "ENEMY_WARRIOR") return slotRole === "WARRIOR" || getNativeRoleSlot(card) === "WARRIOR";
    if (skill.target_scope === "ENEMY_SENTINEL") return slotRole === "SENTINEL" || getNativeRoleSlot(card) === "SENTINEL";
    if (skill.target_scope === "ENEMY_MAGE") return slotRole === "MAGE" || getNativeRoleSlot(card) === "MAGE";
    return true;
  };
  const collectFriendlyCandidates = () => {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const r of ROLE_SLOTS) {
      const c = state.playerSlots[r];
      if (c && !seen.has(c.id) && matchesFriendlyScope(c, r)) {
        seen.add(c.id);
        out.push(c);
      }
    }
    for (const c of state.playerHand) {
      if (!seen.has(c.id) && matchesFriendlyScope(c)) {
        seen.add(c.id);
        out.push(c);
      }
    }
    return out;
  };
  const pickFriendlyTargets = () => {
    const pool = collectFriendlyCandidates();
    const limit = skill.target_scope === "SELF" ? 1 : maxTargets;
    const reqIds = (input.friendlyCardIds ?? []).filter((id) => pool.some((c) => c.id === id));
    if (reqIds.length > 0) {
      return reqIds.slice(0, limit).map((id) => pool.find((c) => c.id === id));
    }
    return pool.slice(0, limit);
  };
  const collectEnemyCandidates = () => {
    const out = [];
    for (const r of ROLE_SLOTS) {
      const c = state.opponentSlots[r];
      if (c && matchesEnemyScope(c, r)) out.push(c);
    }
    return out;
  };
  const pickEnemyTargets = () => {
    const pool = collectEnemyCandidates();
    if (input.enemyCardId) {
      const exact = pool.find((c) => c.id === input.enemyCardId);
      if (exact) return [exact];
    }
    if (input.enemySlotRole && state.opponentSlots[input.enemySlotRole]) {
      return [state.opponentSlots[input.enemySlotRole]];
    }
    return pool.slice(0, maxTargets);
  };
  const mapPlayerCards = (fn) => ({
    playerSlots: {
      WARRIOR: state.playerSlots.WARRIOR ? fn(state.playerSlots.WARRIOR) : null,
      SENTINEL: state.playerSlots.SENTINEL ? fn(state.playerSlots.SENTINEL) : null,
      MAGE: state.playerSlots.MAGE ? fn(state.playerSlots.MAGE) : null
    },
    playerHand: state.playerHand.map(fn)
  });
  const cooldownStartedSec = Math.max(0, Math.floor(skill.cooldown_seconds || 0));
  const cooldownUntilMs = cooldownStartedSec > 0 ? nowMs + cooldownStartedSec * 1e3 : void 0;
  const nextUsedDuel = usedDuel.includes(skill.skill_id) ? usedDuel : [...usedDuel, skill.skill_id];
  const nextUsedPhase = usedPhase.includes(skill.skill_id) ? usedPhase : [...usedPhase, skill.skill_id];
  if (skill.effect_type === "HEALING") {
    const targets = pickFriendlyTargets();
    const playerHpHeal = Math.max(0, Math.floor(skill.player_hp_heal ?? skill.core_heal ?? 0));
    const healAmt = Math.max(0, Math.floor(skill.heal_per_card ?? 0));
    const oppPlayerDmg = Math.max(0, Math.floor(skill.player_hp_damage ?? 0));
    if (targets.length === 0 && playerHpHeal === 0 && oppPlayerDmg === 0) {
      return { ok: false, error: "No eligible friendly target to heal.", nextDuel: state };
    }
    const targetSet = new Set(targets.map((t) => t.id));
    let healedCount = 0;
    const mapped = mapPlayerCards((c) => {
      if (!targetSet.has(c.id)) return c;
      const nextHp = Math.min(c.maxHp, c.currentHp + healAmt);
      if (nextHp > c.currentHp) healedCount += 1;
      return { ...c, currentHp: nextHp };
    });
    const nextPlayerHp = Math.min(state.playerMaxHp, state.playerHp + playerHpHeal);
    const nextOppHp = Math.max(0, state.opponentHp - oppPlayerDmg);
    const plaque2 = healAmt > 0 ? `+${healAmt} CARD HP` : `+${playerHpHeal} PLAYER HP`;
    const activation2 = {
      id: `skact-${nowMs}-${skill.skill_id}`,
      skillId: skill.skill_id,
      skillName: skill.name,
      effectType: "HEALING",
      iconKey: skill.icon_key,
      plaque: plaque2,
      tone: "emerald",
      targetCardIds: Array.from(targetSet),
      cooldownStartedSec,
      summary: `Healed ${healedCount || targets.length} card (+${healAmt} Card HP)${playerHpHeal > 0 ? ` \xB7 +${playerHpHeal} Player HP` : ""}${oppPlayerDmg > 0 ? ` \xB7 -${oppPlayerDmg} Enemy Player HP` : ""}`,
      timestamp: nowMs
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation: activation2,
      nextDuel: {
        ...state,
        ...mapped,
        playerHp: nextPlayerHp,
        opponentHp: nextOppHp,
        usedSkillIdsDuel: nextUsedDuel,
        usedSkillIdsPhase: nextUsedPhase,
        lastSkillActivation: activation2,
        combatLog: [`${skill.name}: ${activation2.summary}`, state.combatLog[0]]
      }
    };
  }
  if (skill.effect_type === "BOOSTER") {
    const targets = pickFriendlyTargets();
    const playerHpHeal = Math.max(0, Math.floor(skill.player_hp_heal ?? skill.core_heal ?? 0));
    if (targets.length === 0 && playerHpHeal === 0) {
      return { ok: false, error: "No eligible friendly target to boost.", nextDuel: state };
    }
    const stat2 = skill.stat_type ?? "ATK";
    const atkDelta = Math.max(0, Math.floor(skill.atk_boost ?? (stat2 === "ATK" ? skill.boost_amount ?? 1 : 0)));
    const defDelta = Math.max(0, Math.floor(skill.def_boost ?? (stat2 === "DEF" ? skill.boost_amount ?? 1 : 0)));
    const hpDelta = Math.max(0, Math.floor((stat2 === "HP" ? skill.boost_amount ?? 1 : 0) + (skill.heal_per_card ?? 0)));
    const targetSet = new Set(targets.map((t) => t.id));
    const newBuffs = [];
    const recordedBuffIds = /* @__PURE__ */ new Set();
    const mapped = mapPlayerCards((c) => {
      if (!targetSet.has(c.id)) return c;
      if (!recordedBuffIds.has(c.id)) {
        recordedBuffIds.add(c.id);
        if (atkDelta > 0) newBuffs.push({ cardId: c.id, side: "PLAYER", stat: "ATK", delta: atkDelta, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
        if (defDelta > 0) newBuffs.push({ cardId: c.id, side: "PLAYER", stat: "DEF", delta: defDelta, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
        if (hpDelta > 0) newBuffs.push({ cardId: c.id, side: "PLAYER", stat: "HP", delta: hpDelta, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
      }
      return {
        ...c,
        atk: c.atk + atkDelta,
        def: c.def + defDelta,
        currentHp: hpDelta > 0 ? Math.min(c.maxHp + hpDelta, c.currentHp + hpDelta) : c.currentHp
      };
    });
    const plaqueParts2 = [];
    if (atkDelta > 0) plaqueParts2.push(`+${atkDelta} ATK`);
    if (defDelta > 0) plaqueParts2.push(`+${defDelta} DEF`);
    if (hpDelta > 0) plaqueParts2.push(`+${hpDelta} HP`);
    const plaque2 = plaqueParts2.join(" ") || `+${skill.boost_amount ?? 1} ${stat2}`;
    const activation2 = {
      id: `skact-${nowMs}-${skill.skill_id}`,
      skillId: skill.skill_id,
      skillName: skill.name,
      effectType: "BOOSTER",
      iconKey: skill.icon_key,
      plaque: plaque2,
      tone: "amber",
      targetCardIds: Array.from(targetSet),
      cooldownStartedSec,
      summary: `${plaque2} on ${targets.length} card (${skill.duration === "DUEL" ? "Duel" : "Phase"})${playerHpHeal > 0 ? ` \xB7 +${playerHpHeal} Player HP` : ""}`,
      timestamp: nowMs
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation: activation2,
      nextDuel: {
        ...state,
        ...mapped,
        playerHp: Math.min(state.playerMaxHp, state.playerHp + playerHpHeal),
        usedSkillIdsDuel: nextUsedDuel,
        usedSkillIdsPhase: nextUsedPhase,
        tempStatBuffs: [...state.tempStatBuffs ?? [], ...newBuffs],
        lastSkillActivation: activation2,
        combatLog: [`${skill.name}: ${activation2.summary}`, state.combatLog[0]]
      }
    };
  }
  if (skill.effect_type === "STANCE_SWAP") {
    const pRole = input.playerSlotRole ?? ROLE_SLOTS.find((r) => state.playerSlots[r] !== null) ?? "WARRIOR";
    const eRole = input.enemySlotRole ?? ROLE_SLOTS.find((r) => state.opponentSlots[r] !== null) ?? "WARRIOR";
    const pCard = state.playerSlots[pRole];
    const eCard = state.opponentSlots[eRole];
    if (!pCard || !eCard) {
      return { ok: false, error: "Select one occupied friendly slot and one occupied enemy slot to swap.", nextDuel: state };
    }
    const nextPlayerSlots2 = { ...state.playerSlots, [pRole]: { ...eCard } };
    const nextOppSlots = { ...state.opponentSlots, [eRole]: { ...pCard } };
    const activation2 = {
      id: `skact-${nowMs}-${skill.skill_id}`,
      skillId: skill.skill_id,
      skillName: skill.name,
      effectType: "STANCE_SWAP",
      iconKey: skill.icon_key,
      plaque: "SWAP!",
      tone: "violet",
      targetCardIds: [pCard.id, eCard.id],
      cooldownStartedSec,
      summary: `Swapped ${pCard.name} (${pRole}) \u2194 ${eCard.name} (${eRole})`,
      timestamp: nowMs
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation: activation2,
      nextDuel: {
        ...state,
        playerSlots: nextPlayerSlots2,
        opponentSlots: nextOppSlots,
        usedSkillIdsDuel: nextUsedDuel,
        usedSkillIdsPhase: nextUsedPhase,
        lastSkillActivation: activation2,
        combatLog: [`${skill.name}: ${activation2.summary}`, state.combatLog[0]]
      }
    };
  }
  const enemyTargets = pickEnemyTargets();
  const enemyPlayerDmg = Math.max(0, Math.floor(skill.player_hp_damage ?? 0));
  if (enemyTargets.length === 0 && enemyPlayerDmg === 0) {
    return { ok: false, error: "No enemy card on the board to nerf.", nextDuel: state };
  }
  const enemyTargetIds = new Set(enemyTargets.map((t) => t.id));
  const stat = input.nerfStat ?? skill.stat_type ?? "DEF";
  const atkRed = Math.max(0, Math.floor(skill.atk_reduce ?? (input.nerfStat === "ATK" || !skill.atk_reduce && !skill.def_reduce && !skill.card_damage && stat === "ATK" ? skill.reduction_amount ?? 2 : 0)));
  const defRed = Math.max(0, Math.floor(skill.def_reduce ?? (input.nerfStat === "DEF" || !skill.atk_reduce && !skill.def_reduce && !skill.card_damage && stat === "DEF" ? skill.reduction_amount ?? 2 : 0)));
  const cardDmg = Math.max(0, Math.floor(skill.card_damage ?? (input.nerfStat === "HP" || !skill.atk_reduce && !skill.def_reduce && !skill.card_damage && stat === "HP" ? skill.reduction_amount ?? 2 : 0)));
  const drainAtk = Math.max(0, Math.floor(skill.drain_atk ?? 0));
  const stealDef = Math.max(0, Math.floor(skill.steal_def ?? 0));
  const recordedBuffs = [];
  const applyNerf = (c) => {
    if (!c || !enemyTargetIds.has(c.id)) return c;
    const totalAtkDrop = atkRed + drainAtk;
    const totalDefDrop = defRed + stealDef;
    const actualAtkDrop = Math.min(Math.max(0, c.atk - 1), totalAtkDrop);
    const actualDefDrop = Math.min(c.def, totalDefDrop);
    const nextHp = cardDmg > 0 ? Math.max(1, c.currentHp - cardDmg) : c.currentHp;
    const actualCardHpDrop = c.currentHp - nextHp;
    if (actualAtkDrop > 0) recordedBuffs.push({ cardId: c.id, side: "OPPONENT", stat: "ATK", delta: -actualAtkDrop, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
    if (actualDefDrop > 0) recordedBuffs.push({ cardId: c.id, side: "OPPONENT", stat: "DEF", delta: -actualDefDrop, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
    if (actualCardHpDrop > 0) recordedBuffs.push({ cardId: c.id, side: "OPPONENT", stat: "HP", delta: -actualCardHpDrop, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
    return {
      ...c,
      atk: Math.max(1, c.atk - actualAtkDrop),
      def: Math.max(0, c.def - actualDefDrop),
      currentHp: nextHp
    };
  };
  let nextPlayerSlots = { ...state.playerSlots };
  const playerWarrior = nextPlayerSlots.WARRIOR;
  if (drainAtk > 0 && playerWarrior) {
    nextPlayerSlots = { ...nextPlayerSlots, WARRIOR: { ...playerWarrior, atk: playerWarrior.atk + drainAtk } };
    recordedBuffs.push({ cardId: playerWarrior.id, side: "PLAYER", stat: "ATK", delta: drainAtk, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
  }
  const playerSentinel = nextPlayerSlots.SENTINEL;
  if (stealDef > 0 && playerSentinel) {
    nextPlayerSlots = { ...nextPlayerSlots, SENTINEL: { ...playerSentinel, def: playerSentinel.def + stealDef } };
    recordedBuffs.push({ cardId: playerSentinel.id, side: "PLAYER", stat: "DEF", delta: stealDef, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
  }
  const plaqueParts = [];
  if (atkRed > 0) plaqueParts.push(`-${atkRed} ATK`);
  if (defRed > 0) plaqueParts.push(`-${defRed} DEF`);
  if (cardDmg > 0) plaqueParts.push(`-${cardDmg} Card HP`);
  if (enemyPlayerDmg > 0) plaqueParts.push(`-${enemyPlayerDmg} Player HP`);
  const plaque = plaqueParts.join(" ") || `-${skill.reduction_amount ?? 2} ${stat}`;
  const activation = {
    id: `skact-${nowMs}-${skill.skill_id}`,
    skillId: skill.skill_id,
    skillName: skill.name,
    effectType: "STANCE_NERF",
    iconKey: skill.icon_key,
    plaque,
    tone: "crimson",
    targetCardIds: Array.from(enemyTargetIds),
    cooldownStartedSec,
    summary: `${enemyTargets.map((t) => t.name).join(", ") || "Enemy"} ${plaque} (${skill.duration === "DUEL" ? "Duel" : "Phase"})`,
    timestamp: nowMs
  };
  return {
    ok: true,
    cooldownUntilMs,
    activation,
    nextDuel: {
      ...state,
      playerSlots: nextPlayerSlots,
      opponentSlots: {
        WARRIOR: applyNerf(state.opponentSlots.WARRIOR),
        SENTINEL: applyNerf(state.opponentSlots.SENTINEL),
        MAGE: applyNerf(state.opponentSlots.MAGE)
      },
      opponentHp: Math.max(0, state.opponentHp - enemyPlayerDmg),
      usedSkillIdsDuel: nextUsedDuel,
      usedSkillIdsPhase: nextUsedPhase,
      tempStatBuffs: [...state.tempStatBuffs ?? [], ...recordedBuffs],
      lastSkillActivation: activation,
      combatLog: [`${skill.name}: ${activation.summary}`, state.combatLog[0]]
    }
  };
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
    elementsEnabled: opts.elementsEnabled
  });
}
function scoreCardRoleFit(card, role) {
  const palaceRole = getPalaceCardRole(card);
  if (role === "WARRIOR") {
    const bonus2 = card.special === "Double Attack" ? 2.5 : card.special === "Pierce" ? 2.2 : 0;
    const roleBoost2 = palaceRole === "ATK_MAJOR" ? 8 : palaceRole === "DEF_MAJOR" ? 1 : -5;
    return card.atk * 2 + card.currentHp * 0.25 + bonus2 + roleBoost2;
  }
  if (role === "SENTINEL") {
    const bonus2 = card.special === "Shield" ? 2.5 : 0;
    const roleBoost2 = palaceRole === "DEF_MAJOR" ? 8 : palaceRole === "ATK_MAJOR" ? 1 : -5;
    return card.def * 2 + card.currentHp * 0.5 + bonus2 + roleBoost2;
  }
  const bonus = card.special === "Steal" ? 2.6 : card.special === "Heal" ? 2.4 : card.special === "Drain" ? 2.2 : 0;
  const roleBoost = palaceRole === "SUPPORT" ? 20 : -50;
  return (card.atk + card.def) * 0.8 + card.currentHp * 0.4 + bonus + roleBoost;
}
function autoAssignTimeoutFormation(state, seed, nonce) {
  if (state.phase !== "PLANNING") return state;
  let working = state;
  const mageSupportOnly = working.balanceConfigSnapshot?.mageSupportOnly !== false;
  const rng = createSeededRng(seed || "auto", nonce || "timeout", working.turn * 17 + 9);
  const getAvailablePool = (cur) => cur.playerHand.filter(
    (c) => !c.defeated && c.currentHp > 0 && isCardAssignedToSlot(cur.playerSlots, c.id) === null
  );
  if (!working.playerSlots.MAGE) {
    const supportPool = getAvailablePool(working).filter(
      (c) => validatePalaceSlotPlacement(c, "MAGE", mageSupportOnly).ok
    );
    if (supportPool.length > 0) {
      const shuffledSupport = rng.shuffle(supportPool).sort(
        (a, b) => scoreCardRoleFit(b, "MAGE") - scoreCardRoleFit(a, "MAGE")
      );
      const tried = tryAssignCardToRole(working, shuffledSupport[0].id, "MAGE");
      if (tried.ok) working = tried.state;
    }
  }
  const frontOrder = ["WARRIOR", "SENTINEL"];
  for (const role of frontOrder) {
    if (working.playerSlots[role]) continue;
    const pool = getAvailablePool(working).filter(
      (c) => validatePalaceSlotPlacement(c, role, mageSupportOnly).ok
    );
    const nativeMatches = pool.filter((c) => doesCardMatchRole(c, role));
    if (nativeMatches.length > 0) {
      const picked = rng.shuffle(nativeMatches).sort(
        (a, b) => scoreCardRoleFit(b, role) - scoreCardRoleFit(a, role)
      )[0];
      const tried = tryAssignCardToRole(working, picked.id, role);
      if (tried.ok) working = tried.state;
    }
  }
  for (const role of frontOrder) {
    if (working.playerSlots[role]) continue;
    const pool = getAvailablePool(working).filter(
      (c) => validatePalaceSlotPlacement(c, role, mageSupportOnly).ok
    );
    if (pool.length === 0) continue;
    const nonSupport = pool.filter((c) => !isSupportCard(c));
    const candidates = nonSupport.length > 0 ? nonSupport : pool;
    const picked = rng.pick(candidates);
    const tried = tryAssignCardToRole(working, picked.id, role);
    if (tried.ok) working = tried.state;
  }
  return working;
}
function chooseSeededOpponentFormation(state, seed, nonce) {
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 31);
  const mageSupportOnly = state.balanceConfigSnapshot?.mageSupportOnly !== false;
  const lockedSurvivors = state.opponentSlots;
  const oppGraveIds = new Set(state.opponentGraveyard.map((g) => g.card.id));
  const used = /* @__PURE__ */ new Set();
  for (const role of ROLE_SLOTS) {
    const lockedCard = state.opponentSlotsLocked[role] ? lockedSurvivors[role] : null;
    if (lockedCard && !lockedCard.defeated && lockedCard.currentHp > 0 && !oppGraveIds.has(lockedCard.id) && validatePalaceSlotPlacement(lockedCard, role, mageSupportOnly).ok) {
      used.add(lockedCard.id);
    }
  }
  const alivePool = state.opponentPool.filter(
    (c) => !c.defeated && c.currentHp > 0 && !oppGraveIds.has(c.id) && !used.has(c.id)
  );
  const shuffled = rng.shuffle(alivePool);
  const chosen = {
    WARRIOR: null,
    SENTINEL: null,
    MAGE: null
  };
  for (const role of ROLE_SLOTS) {
    const lockedCard = state.opponentSlotsLocked[role] ? lockedSurvivors[role] : null;
    if (lockedCard && !lockedCard.defeated && lockedCard.currentHp > 0 && !oppGraveIds.has(lockedCard.id) && validatePalaceSlotPlacement(lockedCard, role, mageSupportOnly).ok) {
      chosen[role] = lockedCard;
    }
  }
  if (state.isPractice && (state.practiceBotDifficulty ?? "PASSIVE") !== "MEDIUM") {
    const passiveMode = (state.practiceBotDifficulty ?? "PASSIVE") === "PASSIVE";
    const byLowestAtk = [...alivePool].sort((a, b) => a.atk + a.def - (b.atk + b.def));
    const targetRoles = passiveMode ? ["SENTINEL"] : ["SENTINEL", "WARRIOR"];
    for (const role of targetRoles) {
      if (chosen[role]) continue;
      const pick = byLowestAtk.find(
        (c) => !used.has(c.id) && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok && !isSupportCard(c)
      ) ?? byLowestAtk.find(
        (c) => !used.has(c.id) && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok
      ) ?? null;
      if (pick) {
        used.add(pick.id);
        chosen[role] = pick;
      }
    }
    return chosen;
  }
  if (!chosen.MAGE) {
    const exactSupport = shuffled.find(
      (c) => !used.has(c.id) && validatePalaceSlotPlacement(c, "MAGE", mageSupportOnly).ok
    );
    if (exactSupport) {
      used.add(exactSupport.id);
      chosen.MAGE = exactSupport;
    }
  }
  for (const role of ["WARRIOR", "SENTINEL"]) {
    if (chosen[role]) continue;
    const exact = shuffled.find(
      (c) => !used.has(c.id) && doesCardMatchRole(c, role) && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok
    );
    if (exact) {
      used.add(exact.id);
      chosen[role] = exact;
    }
  }
  for (const role of ["WARRIOR", "SENTINEL"]) {
    if (chosen[role]) continue;
    const fallback = shuffled.find(
      (c) => !used.has(c.id) && !isSupportCard(c) && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok
    ) ?? shuffled.find(
      (c) => !used.has(c.id) && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok
    ) ?? null;
    if (fallback) {
      used.add(fallback.id);
      chosen[role] = fallback;
    }
  }
  return chosen;
}
function chooseSeededOpponentPairing(state, formation, seed, nonce) {
  const defaultPairing = state.balanceConfigSnapshot?.defaultPairing === "SWAPPED" ? "SWAPPED" : "ALIGNED";
  if (state.isPractice && (state.practiceBotDifficulty ?? "PASSIVE") !== "MEDIUM") {
    return defaultPairing;
  }
  const hasLeft = Boolean(formation.WARRIOR && !formation.WARRIOR.defeated && formation.WARRIOR.currentHp > 0);
  const hasRight = Boolean(formation.SENTINEL && !formation.SENTINEL.defeated && formation.SENTINEL.currentHp > 0);
  if (!hasLeft && !hasRight) return defaultPairing;
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 67);
  if (hasLeft !== hasRight) {
    const roll = rng.next();
    return roll < 0.5 ? "SINGLE_LEFT" : "SINGLE_RIGHT";
  }
  return rng.next() < 0.55 ? "ALIGNED" : "SWAPPED";
}
function selectAiFormationWithProfile(opts) {
  const { state, profile, metaCardWeights = {}, seed, nonce } = opts;
  const rng = createSeededRng(seed, nonce, state.turn * 100 + 53);
  const mageSupportOnly = state.balanceConfigSnapshot?.mageSupportOnly !== false;
  const oppGraveIds = new Set(state.opponentGraveyard.map((g) => g.card.id));
  const used = /* @__PURE__ */ new Set();
  const locked = state.opponentSlots;
  for (const role of ROLE_SLOTS) {
    const lockedCard = state.opponentSlotsLocked[role] ? locked[role] : null;
    if (lockedCard && !lockedCard.defeated && lockedCard.currentHp > 0 && !oppGraveIds.has(lockedCard.id) && validatePalaceSlotPlacement(lockedCard, role, mageSupportOnly).ok) {
      used.add(lockedCard.id);
    }
  }
  const sourcePool = state.opponentPool.filter(
    (c) => !c.defeated && c.currentHp > 0 && !oppGraveIds.has(c.id)
  );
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
      const supportPenalty = isSupportCard(card) ? -8 : 0;
      return card.atk * profile.aggression + roleMatchBonus + pierceBonus + doubleBonus + counterGap + supportPenalty + metaDelta + noise;
    }
    if (role === "SENTINEL") {
      const shieldBonus = card.special === "Shield" ? 2.4 * profile.guardPriority : 0;
      const survivalScore = Math.max(0, card.def + card.currentHp * 0.35 - playerWarAtk * 0.4) * profile.guardPriority;
      const supportPenalty = isSupportCard(card) ? -8 : 0;
      return survivalScore + roleMatchBonus + shieldBonus + supportPenalty + metaDelta + noise;
    }
    const supportBonus = (card.special === "Heal" ? 1.8 : card.special === "Steal" ? 2.2 : 1.9) * profile.magePriority;
    const effectBonus = card.effectId ? 1.5 * profile.counterWeight : 0;
    return (card.atk + card.def) * 0.5 * profile.magePriority + roleMatchBonus + supportBonus + effectBonus + metaDelta + noise;
  };
  const chosen = { WARRIOR: null, SENTINEL: null, MAGE: null };
  const breakdown = {};
  for (const role of ["MAGE", "WARRIOR", "SENTINEL"]) {
    const lockedCard = state.opponentSlotsLocked[role] ? locked[role] : null;
    if (lockedCard && !lockedCard.defeated && lockedCard.currentHp > 0 && !oppGraveIds.has(lockedCard.id) && validatePalaceSlotPlacement(lockedCard, role, mageSupportOnly).ok) {
      chosen[role] = lockedCard;
      breakdown[role] = { cardId: lockedCard.id, cardName: lockedCard.name, score: 999 };
      continue;
    }
    const candidates = sourcePool.filter(
      (c) => !used.has(c.id) && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok
    );
    if (candidates.length === 0) continue;
    let bestCard = candidates[0];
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
      score: Number(bestScore.toFixed(2))
    };
  }
  const pairing = chooseSeededOpponentPairing(state, chosen, seed, nonce);
  return {
    formation: chosen,
    pairing,
    scoreBreakdown: breakdown,
    rationale: `${profile.rank}-Rank AI selected L:${chosen.WARRIOR?.name ?? "EMPTY"} / R:${chosen.SENTINEL?.name ?? "EMPTY"} / M:${chosen.MAGE?.name ?? "EMPTY"} (${pairing}, Round ${state.turn})`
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
      nonce: params.nonce,
      ...params.pairing ? { pairing: params.pairing } : {}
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
  const normalizedReq = {};
  for (const [k, v] of Object.entries(requestedSlots)) {
    const norm = normalizePalaceSlot(k);
    if (norm && v !== void 0) {
      normalizedReq[norm] = v;
    }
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
    const requestedId = normalizedReq[role];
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
    const availableCard = working.playerHand.find((c) => c.id === requestedId);
    if (!availableCard) {
      return {
        nextState: state,
        error: `Card ${requestedId} is not available in your active hand.`
      };
    }
    const tried = tryAssignCardToRole(working, requestedId, role);
    if (!tried.ok) {
      return {
        nextState: state,
        error: tried.error || `Invalid assignment for ${role}.`
      };
    }
    working = tried.state;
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
  const playerFormation = {
    WARRIOR: working.playerSlots.WARRIOR,
    SENTINEL: working.playerSlots.SENTINEL,
    MAGE: working.playerSlots.MAGE
  };
  const opponentFormation = chooseSeededOpponentFormation(working, opts.seed, opts.nonce);
  const opponentPairing = opts.opponentPairing ?? chooseSeededOpponentPairing(working, opponentFormation, opts.seed, opts.nonce);
  const newlyDeployedIds = new Set(
    ROLE_SLOTS.filter((r) => playerFormation[r] !== null && !working.playerSlotsLocked[r]).map(
      (r) => playerFormation[r].id
    )
  );
  const nextPlayerHand = working.playerHand.filter((c) => !newlyDeployedIds.has(c.id)).slice(0, ACTIVE_HAND_LIMIT);
  const newlyDeployedOppIds = new Set(
    ROLE_SLOTS.filter((r) => opponentFormation[r] !== null && !working.opponentSlotsLocked[r]).map(
      (r) => opponentFormation[r].id
    )
  );
  const nextOppPool = working.opponentPool.filter((c) => !newlyDeployedOppIds.has(c.id));
  const lockedState = {
    ...working,
    phase: "REVEAL",
    playerHand: nextPlayerHand,
    opponentPool: nextOppPool,
    pendingPlayerFormation: playerFormation,
    pendingOpponentFormation: opponentFormation,
    opponentPairing,
    ...opts.opponentFrontTargets ? { opponentFrontTargets: opts.opponentFrontTargets } : {},
    combatLog: [
      `Both commanders lock formations & pairings \u2014 REVEALING...`,
      `Front-Left \xB7 Front-Right \xB7 Mage Chamber prepare simultaneous clash!`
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
      ...card.element ? { element: card.element } : {},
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
    name: "Heal Player HP",
    description_template: "Restores +2 Player HP (Vessel) post-clash.",
    trigger_phase: "POST_CLASH",
    target: "SELF_MAGE",
    params: { coreHeal: 2 }
  },
  {
    key: "heal_card",
    name: "Heal Card HP",
    description_template: "Restores +2 Card HP (per card) post-clash.",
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
    description_template: "Grants +2 ATK in Flex / Combined Vessel chain.",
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
  atkReduce: { min: 0, max: 4 },
  defBoost: { min: 0, max: 4 },
  defReduce: { min: 0, max: 4 },
  hpDrain: { min: 0, max: 2 },
  coreHeal: { min: 0, max: 3 },
  playerHpDamage: { min: 0, max: 5 },
  cardHeal: { min: 0, max: 3 },
  cardDamage: { min: 0, max: 5 },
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
      element: getCardElement({ ...card, classType }),
      artMotifKey: card.artMotifKey ?? card.id,
      visualColor: card.visualColor ?? (classType === "WARRIOR" ? "#DC2626" : classType === "SENTINEL" ? "#0284C7" : classType === "SHADOW" ? "#71717A" : "#7C3AED"),
      packWeight: card.packWeight ?? 10,
      maxUpgradeCap: card.maxUpgradeCap ?? (card.rarity === "SHADOW" ? 0 : 5),
      burnValue: card.burnValue ?? (card.rarity === "LEGENDARY" ? 30 : card.rarity === "MYTHIC" ? 25 : card.rarity === "RARE" ? 20 : 15),
      maxSupply: card.maxSupply ?? null,
      mintedCount: card.mintedCount ?? 0,
      shadowExtractable: card.shadowExtractable ?? card.rarity !== "SHADOW",
      isStarter: false,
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
  const rawParamsInput = raw.params && typeof raw.params === "object" ? raw.params : baseTemplate?.params ?? {};
  const rawParams = { ...rawParamsInput };
  if (rawParams.atkBoost === void 0 && rawParams.atkDelta !== void 0) rawParams.atkBoost = rawParams.atkDelta;
  if (rawParams.defBoost === void 0 && rawParams.defDelta !== void 0) rawParams.defBoost = rawParams.defDelta;
  if (rawParams.hpDrain === void 0 && rawParams.drainAtk !== void 0) rawParams.hpDrain = rawParams.drainAtk;
  if (rawParams.coreHeal === void 0 && (rawParams.playerHpHeal !== void 0 || rawParams.playerHpDelta !== void 0 || rawParams.coreHpDelta !== void 0)) {
    rawParams.coreHeal = rawParams.playerHpHeal ?? rawParams.playerHpDelta ?? rawParams.coreHpDelta;
  }
  if (rawParams.cardHeal === void 0 && (rawParams.cardHpDelta !== void 0 || rawParams.hpDelta !== void 0)) {
    rawParams.cardHeal = rawParams.cardHpDelta ?? rawParams.hpDelta;
  }
  const adminOverride = Boolean(raw.adminOverride);
  const validatedParams = {};
  for (const [k, bound] of Object.entries(EFFECT_BOUNDS)) {
    const val = rawParams[k];
    if (val === void 0 || val === null) continue;
    if (typeof val !== "number" || !Number.isFinite(val) || !Number.isInteger(val)) {
      return { ok: false, error: `Effect parameter '${k}' must be an integer.` };
    }
    if (!adminOverride && (val < bound.min || val > bound.max)) {
      return {
        ok: false,
        error: `Effect parameter '${k}'=${val} violates fairness bounds [${bound.min}..${bound.max}] (prevents infinite scaling / Turn-1 KO / uncapped DEF).`
      };
    }
    if (adminOverride && val < 0) {
      return { ok: false, error: `Effect parameter '${k}' must be a non-negative integer.` };
    }
    if (val > 0) {
      validatedParams[k] = val;
    }
  }
  if (!adminOverride) {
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
  const adminOverride = Boolean(raw.adminOverride);
  const atk = Number(raw.atk);
  const def = Number(raw.def);
  const hp = Number(raw.hp ?? raw.cardHp);
  const minHp = adminOverride ? 1 : 6;
  if (!Number.isInteger(atk) || !Number.isInteger(def) || !Number.isInteger(hp) || atk < 1 || def < 1 || hp < minHp) {
    return {
      ok: false,
      error: `ATK (>=1), DEF (>=1), and Card HP (>=${minHp}) must be valid integers.`
    };
  }
  if (!adminOverride) {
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
  }
  let effectId;
  let effectParams;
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
    if (raw.effectParams && typeof raw.effectParams === "object" && !Array.isArray(raw.effectParams)) {
      const parsedParams = {};
      for (const [k, rawVal] of Object.entries(raw.effectParams)) {
        if (!(k in EFFECT_BOUNDS)) continue;
        if (rawVal === void 0 || rawVal === null || rawVal === "") continue;
        const num = Number(rawVal);
        if (!Number.isInteger(num) || num < 0) {
          return { ok: false, error: `Effect parameter '${k}' must be a non-negative integer.` };
        }
        const bound = EFFECT_BOUNDS[k];
        if (!adminOverride && (num < bound.min || num > bound.max)) {
          return {
            ok: false,
            error: `Effect parameter '${k}' (${num}) outside allowed bounds [${bound.min}..${bound.max}].`
          };
        }
        if (num > 0) {
          parsedParams[k] = num;
        }
      }
      if (Object.keys(parsedParams).length > 0) {
        effectParams = parsedParams;
      }
    }
  }
  const mythicPenalty = typeof raw.mythicPenalty === "string" && raw.mythicPenalty.trim().length > 0 && raw.mythicPenalty.trim().toLowerCase() !== "none" ? raw.mythicPenalty.trim().slice(0, 64) : void 0;
  if (!adminOverride && rarity === "MYTHIC" && effectId && !mythicPenalty) {
    return {
      ok: false,
      error: 'MYTHIC cards with an attached effect require a mythicPenalty (e.g. "Recoil -1 Core" or "Expose -1 DEF").'
    };
  }
  const validSpecials = ["Heal", "Shield", "Double Attack", "Steal", "Pierce", "Drain"];
  const special = typeof raw.special === "string" && validSpecials.includes(raw.special) ? raw.special : classToDefaultSpecial(classType);
  const packWeight = raw.packWeight !== void 0 ? Number(raw.packWeight) : 10;
  if (!Number.isFinite(packWeight) || packWeight < (adminOverride ? 0 : 1) || !adminOverride && packWeight > 100) {
    return {
      ok: false,
      error: adminOverride ? "packWeight must be a non-negative number (>= 0)." : "packWeight must be between 1 and 100."
    };
  }
  const maxUpgradeCap = raw.maxUpgradeCap !== void 0 ? Number(raw.maxUpgradeCap) : rarity === "SHADOW" ? 0 : 5;
  if (!Number.isInteger(maxUpgradeCap) || maxUpgradeCap < 0 || !adminOverride && maxUpgradeCap > 5) {
    return {
      ok: false,
      error: adminOverride ? "maxUpgradeCap must be an integer >= 0." : "maxUpgradeCap must be an integer between 0 and 5."
    };
  }
  const burnValue = raw.burnValue !== void 0 ? Number(raw.burnValue) : rarity === "LEGENDARY" ? 30 : rarity === "MYTHIC" ? 25 : rarity === "RARE" ? 20 : 15;
  if (!Number.isInteger(burnValue) || burnValue < (adminOverride ? 0 : 5) || !adminOverride && burnValue > 100) {
    return {
      ok: false,
      error: adminOverride ? "burnValue must be an integer >= 0." : "burnValue must be an integer between 5 and 100."
    };
  }
  const shadowExtractable = raw.shadowExtractable !== void 0 ? Boolean(raw.shadowExtractable) : rarity !== "SHADOW";
  const isStarter = Boolean(raw.isStarter ?? raw.starter);
  let maxSupply = null;
  if (raw.maxSupply !== void 0 && raw.maxSupply !== null && raw.maxSupply !== "" && String(raw.maxSupply).toLowerCase() !== "unlimited") {
    const parsedSupply = Number(raw.maxSupply);
    if (!Number.isInteger(parsedSupply) || parsedSupply < 1 || !adminOverride && parsedSupply > 1e5) {
      return {
        ok: false,
        error: adminOverride ? "maxSupply must be null/unlimited or an integer >= 1." : "maxSupply must be null/unlimited or an integer between 1 and 100000."
      };
    }
    maxSupply = parsedSupply;
  }
  const mintedCount = raw.mintedCount !== void 0 && Number.isInteger(Number(raw.mintedCount)) ? Math.max(0, Number(raw.mintedCount)) : 0;
  const existingCount = raw.existingCount !== void 0 && Number.isInteger(Number(raw.existingCount)) ? Math.max(0, Number(raw.existingCount)) : mintedCount;
  const rawMotif = typeof raw.artMotifKey === "string" && raw.artMotifKey.trim() ? raw.artMotifKey.trim().toLowerCase().slice(0, 48) : "";
  const artMotifKey = ALL_CARD_ART_MOTIF_KEYS.includes(rawMotif) ? rawMotif : rawMotif || name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const visualColor = typeof raw.visualColor === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.visualColor.trim()) ? raw.visualColor.trim() : classType === "WARRIOR" ? "#DC2626" : classType === "SENTINEL" ? "#0284C7" : classType === "SHADOW" ? "#71717A" : "#7C3AED";
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
  const rawElement = typeof raw.element === "string" ? raw.element.trim().toUpperCase() : "";
  const element = CARD_ELEMENTS.includes(rawElement) ? rawElement : getCardElement({ id: name, name, classType, special });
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
      element,
      effectId,
      ...effectParams ? { effectParams } : {},
      artMotifKey,
      visualColor,
      packWeight,
      maxUpgradeCap,
      burnValue,
      maxSupply,
      mintedCount,
      existingCount,
      shadowExtractable,
      isStarter,
      active: true,
      created_by: adminId,
      created_at: now,
      updated_at: now
    }
  };
}
function validateGameConfig(raw, current = DEFAULT_GAME_CONFIG) {
  const numInt = (key, min, max, fallback) => {
    const val = raw[key] !== void 0 ? Number(raw[key]) : Number(current[key] ?? fallback);
    if (!Number.isInteger(val) || val < min || val > max) {
      return { ok: false, error: `${String(key)} must be an integer between ${min} and ${max}.` };
    }
    return { ok: true, value: val };
  };
  const baseCoreHpR = numInt("baseCoreHp", 6, 30, DEFAULT_GAME_CONFIG.baseCoreHp);
  if (!baseCoreHpR.ok) return baseCoreHpR;
  const packPriceR = numInt("packPrice", 10, 500, DEFAULT_GAME_CONFIG.packPrice);
  if (!packPriceR.ok) return packPriceR;
  const pfWarR = numInt("perfectFitWarriorAtk", 0, 5, DEFAULT_GAME_CONFIG.perfectFitWarriorAtk);
  if (!pfWarR.ok) return pfWarR;
  const pfSenR = numInt("perfectFitSentinelDef", 0, 5, DEFAULT_GAME_CONFIG.perfectFitSentinelDef);
  if (!pfSenR.ok) return pfSenR;
  const pfMagR = numInt("perfectFitMageSpecial", 0, 5, DEFAULT_GAME_CONFIG.perfectFitMageSpecial);
  if (!pfMagR.ok) return pfMagR;
  const liquidHpScale = raw.liquidHpScale !== void 0 ? Number(raw.liquidHpScale) : current.liquidHpScale;
  if (!Number.isFinite(liquidHpScale) || liquidHpScale < 0.6 || liquidHpScale > 1.5) {
    return { ok: false, error: "liquidHpScale must be between 0.6 and 1.5." };
  }
  const seasonDaysR = numInt("seasonTotalDays", 15, 180, DEFAULT_GAME_CONFIG.seasonTotalDays);
  if (!seasonDaysR.ok) return seasonDaysR;
  const awakeR = numInt("awakeningHpThreshold", 1, 8, DEFAULT_GAME_CONFIG.awakeningHpThreshold);
  if (!awakeR.ok) return awakeR;
  const starScalingFactor = raw.starScalingFactor !== void 0 ? Number(raw.starScalingFactor) : current.starScalingFactor;
  if (!Number.isFinite(starScalingFactor) || starScalingFactor < 0.5 || starScalingFactor > 2) {
    return { ok: false, error: "starScalingFactor must be between 0.5 and 2.0." };
  }
  const statCapMultiplier = raw.statCapMultiplier !== void 0 ? Number(raw.statCapMultiplier) : current.statCapMultiplier;
  if (!Number.isFinite(statCapMultiplier) || statCapMultiplier < 0.7 || statCapMultiplier > 1.5) {
    return { ok: false, error: "statCapMultiplier must be between 0.7 and 1.5." };
  }
  const ascendR = numInt("ascensionTopCap", 5, 200, DEFAULT_GAME_CONFIG.ascensionTopCap);
  if (!ascendR.ok) return ascendR;
  const newGodsR = numInt("seasonNewGodsCap", 1, 50, DEFAULT_GAME_CONFIG.seasonNewGodsCap);
  if (!newGodsR.ok) return newGodsR;
  const elementsEnabled = raw.elementsEnabled !== void 0 ? Boolean(raw.elementsEnabled) : current.elementsEnabled ?? true;
  const rawPracticeDiff = raw.practiceBotDifficulty !== void 0 ? String(raw.practiceBotDifficulty).toUpperCase() : current.practiceBotDifficulty ?? "PASSIVE";
  if (rawPracticeDiff !== "PASSIVE" && rawPracticeDiff !== "EASY" && rawPracticeDiff !== "MEDIUM") {
    return { ok: false, error: "practiceBotDifficulty must be PASSIVE, EASY, or MEDIUM." };
  }
  const activationTimerR = numInt("activationTimerSeconds", 10, 45, DEFAULT_GAME_CONFIG.activationTimerSeconds ?? 20);
  if (!activationTimerR.ok) return activationTimerR;
  const battleDeclareTimerR = numInt("battleDeclareTimerSeconds", 5, 30, DEFAULT_GAME_CONFIG.battleDeclareTimerSeconds ?? 10);
  if (!battleDeclareTimerR.ok) return battleDeclareTimerR;
  const clashRevealTimerR = numInt("clashRevealTimerSeconds", 5, 45, DEFAULT_GAME_CONFIG.clashRevealTimerSeconds ?? 30);
  if (!clashRevealTimerR.ok) return clashRevealTimerR;
  const botFallbackR = numInt("botFallbackSeconds", 5, 30, DEFAULT_GAME_CONFIG.botFallbackSeconds ?? 10);
  if (!botFallbackR.ok) return botFallbackR;
  const maxRetriesR = numInt("maxReconnectRetries", 2, 10, DEFAULT_GAME_CONFIG.maxReconnectRetries ?? 5);
  if (!maxRetriesR.ok) return maxRetriesR;
  const timeoutPenR = numInt("timeoutPenaltyHp", 0, 8, DEFAULT_GAME_CONFIG.timeoutPenaltyHp ?? 3);
  if (!timeoutPenR.ok) return timeoutPenR;
  const maxPenR = numInt("maxPenaltyHpPerRound", 0, 10, DEFAULT_GAME_CONFIG.maxPenaltyHpPerRound ?? 3);
  if (!maxPenR.ok) return maxPenR;
  const breachValR = numInt("breachBonusValue", 0, 5, DEFAULT_GAME_CONFIG.breachBonusValue ?? 2);
  if (!breachValR.ok) return breachValR;
  const breachCapR = numInt("breachBonusCap", 0, 5, DEFAULT_GAME_CONFIG.breachBonusCap ?? 2);
  if (!breachCapR.ok) return breachCapR;
  const directBreachValR = numInt("directBreachValue", 0, 5, DEFAULT_GAME_CONFIG.directBreachValue ?? 1);
  if (!directBreachValR.ok) return directBreachValR;
  const directBreachCapR = numInt("directBreachCap", 0, 5, DEFAULT_GAME_CONFIG.directBreachCap ?? 1);
  if (!directBreachCapR.ok) return directBreachCapR;
  const duelistValR = numInt("duelistEdgeValue", 0, 5, DEFAULT_GAME_CONFIG.duelistEdgeValue ?? 1);
  if (!duelistValR.ok) return duelistValR;
  const duelistCapR = numInt("duelistEdgeCap", 0, 5, DEFAULT_GAME_CONFIG.duelistEdgeCap ?? 1);
  if (!duelistCapR.ok) return duelistCapR;
  const guardValR = numInt("guardHoldDefBonus", 0, 5, DEFAULT_GAME_CONFIG.guardHoldDefBonus ?? 1);
  if (!guardValR.ok) return guardValR;
  const guardCapR = numInt("guardHoldCap", 0, 5, DEFAULT_GAME_CONFIG.guardHoldCap ?? 1);
  if (!guardCapR.ok) return guardCapR;
  const flankValR = numInt("flankBonusValue", 0, 5, DEFAULT_GAME_CONFIG.flankBonusValue ?? 1);
  if (!flankValR.ok) return flankValR;
  const flankCapR = numInt("flankBonusCap", 0, 5, DEFAULT_GAME_CONFIG.flankBonusCap ?? 1);
  if (!flankCapR.ok) return flankCapR;
  const elemValR = numInt("elementEdgeValue", 0, 3, DEFAULT_GAME_CONFIG.elementEdgeValue ?? 1);
  if (!elemValR.ok) return elemValR;
  const elemCapR = numInt("elementEdgeCap", 0, 3, DEFAULT_GAME_CONFIG.elementEdgeCap ?? 1);
  if (!elemCapR.ok) return elemCapR;
  const totalCapR = numInt("totalTacticalBonusCap", 0, 8, DEFAULT_GAME_CONFIG.totalTacticalBonusCap ?? 3);
  if (!totalCapR.ok) return totalCapR;
  const chipDmgR = numInt("antiStalemateChipDamage", 0, 3, DEFAULT_GAME_CONFIG.antiStalemateChipDamage ?? 1);
  if (!chipDmgR.ok) return chipDmgR;
  const defDecayR = numInt("antiStalemateDefDecayValue", 0, 3, DEFAULT_GAME_CONFIG.antiStalemateDefDecayValue ?? 1);
  if (!defDecayR.ok) return defDecayR;
  const drawRpR = numInt("drawRpDelta", -20, 20, DEFAULT_GAME_CONFIG.drawRpDelta ?? 0);
  if (!drawRpR.ok) return drawRpR;
  const defaultPairingRaw = raw.defaultPairing !== void 0 ? String(raw.defaultPairing).toUpperCase() : current.defaultPairing ?? "ALIGNED";
  if (defaultPairingRaw !== "ALIGNED" && defaultPairingRaw !== "SWAPPED") {
    return { ok: false, error: "defaultPairing must be ALIGNED or SWAPPED." };
  }
  const twoVsOneRaw = raw.twoVsOneAttackOrder !== void 0 ? String(raw.twoVsOneAttackOrder).toUpperCase() : current.twoVsOneAttackOrder ?? "LEFT_FIRST";
  if (twoVsOneRaw !== "LEFT_FIRST" && twoVsOneRaw !== "RIGHT_FIRST") {
    return { ok: false, error: "twoVsOneAttackOrder must be LEFT_FIRST or RIGHT_FIRST." };
  }
  const boolVal = (k, def) => raw[k] !== void 0 ? Boolean(raw[k]) : Boolean(current[k] ?? def);
  const mergedFlags = {
    ...DEFAULT_GAME_CONFIG.featureFlags ?? {},
    ...current.featureFlags ?? {}
  };
  if (raw.featureFlags && typeof raw.featureFlags === "object" && !Array.isArray(raw.featureFlags)) {
    for (const [k, v] of Object.entries(raw.featureFlags)) {
      if (k in mergedFlags && typeof v === "boolean") {
        mergedFlags[k] = v;
      }
    }
  }
  return {
    ok: true,
    config: {
      baseCoreHp: baseCoreHpR.value,
      packPrice: packPriceR.value,
      perfectFitWarriorAtk: pfWarR.value,
      perfectFitSentinelDef: pfSenR.value,
      perfectFitMageSpecial: pfMagR.value,
      liquidHpScale: Number(liquidHpScale.toFixed(2)),
      seasonTotalDays: seasonDaysR.value,
      awakeningHpThreshold: awakeR.value,
      starScalingFactor: Number(starScalingFactor.toFixed(2)),
      statCapMultiplier: Number(statCapMultiplier.toFixed(2)),
      ascensionTopCap: ascendR.value,
      seasonNewGodsCap: newGodsR.value,
      elementsEnabled,
      practiceBotDifficulty: rawPracticeDiff,
      activationTimerSeconds: activationTimerR.value,
      battleDeclareTimerSeconds: battleDeclareTimerR.value,
      clashRevealTimerSeconds: clashRevealTimerR.value,
      botFallbackSeconds: botFallbackR.value,
      pauseTimerOnReconnect: boolVal("pauseTimerOnReconnect", true),
      maxReconnectRetries: maxRetriesR.value,
      timeoutPenaltyHp: timeoutPenR.value,
      maxPenaltyHpPerRound: maxPenR.value,
      exemptTimeoutPenaltyIfNoCards: boolVal("exemptTimeoutPenaltyIfNoCards", true),
      mageSupportOnly: boolVal("mageSupportOnly", true),
      allowSlotSwaps: boolVal("allowSlotSwaps", true),
      defaultPairing: defaultPairingRaw,
      emptyOpeningOverflow: boolVal("emptyOpeningOverflow", true),
      twoVsOneAttackOrder: twoVsOneRaw,
      mageBuffSurvivesClash: boolVal("mageBuffSurvivesClash", true),
      breachBonusEnabled: boolVal("breachBonusEnabled", true),
      breachBonusValue: breachValR.value,
      breachBonusCap: breachCapR.value,
      directBreachEnabled: boolVal("directBreachEnabled", true),
      directBreachValue: directBreachValR.value,
      directBreachCap: directBreachCapR.value,
      duelistEdgeEnabled: boolVal("duelistEdgeEnabled", true),
      duelistEdgeValue: duelistValR.value,
      duelistEdgeCap: duelistCapR.value,
      guardHoldEnabled: boolVal("guardHoldEnabled", true),
      guardHoldDefBonus: guardValR.value,
      guardHoldCap: guardCapR.value,
      flankBonusEnabled: boolVal("flankBonusEnabled", true),
      flankBonusValue: flankValR.value,
      flankBonusCap: flankCapR.value,
      elementEdgeEnabled: boolVal("elementEdgeEnabled", true),
      elementEdgeValue: elemValR.value,
      elementEdgeCap: elemCapR.value,
      totalTacticalBonusCap: totalCapR.value,
      antiStalemateChipEnabled: boolVal("antiStalemateChipEnabled", true),
      antiStalemateChipDamage: chipDmgR.value,
      antiStalemateDefDecayEnabled: boolVal("antiStalemateDefDecayEnabled", true),
      antiStalemateDefDecayValue: defDecayR.value,
      drawRpDelta: drawRpR.value,
      drawPreserveStreak: boolVal("drawPreserveStreak", true),
      unlimitedRounds: boolVal("unlimitedRounds", true),
      featureFlags: mergedFlags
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
  const cardWeightMode = raw.cardWeightMode === "percentage" || raw.cardWeightMode === "relative" ? raw.cardWeightMode : current.cardWeightMode ?? "relative";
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
      return { ok: false, error: `Invalid rarity weight for ${k} (must be non-negative).` };
    }
  }
  const sum = rarityWeights.COMMON + rarityWeights.RARE + rarityWeights.MYTHIC + rarityWeights.SHADOW + rarityWeights.LEGENDARY;
  if (sum <= 0) {
    return { ok: false, error: "Sum of rarityWeights must be > 0." };
  }
  const warnings = [];
  const normPct = (w) => w / sum * 100;
  const adminOverride = Boolean(raw.adminOverride);
  const normalizeSum = Boolean(raw.normalizeRarityWeights) || cardWeightMode === "relative";
  if (!normalizeSum && !adminOverride && Math.abs(sum - 100) > 1e-3) {
    return { ok: false, error: `Rarity probabilities must sum to 100% (got ${sum}%).` };
  }
  if (Math.abs(sum - 100) > 0.05) {
    warnings.push(`Rarity weights sum to ${Number(sum.toFixed(2))} (auto-normalized to 100%).`);
  }
  if (!adminOverride) {
    if (normPct(rarityWeights.COMMON) < 5 || normPct(rarityWeights.RARE) < 5) {
      return { ok: false, error: "COMMON and RARE normalized weights must each be >= 5% to prevent zero-odds lockouts." };
    }
    if (normPct(rarityWeights.MYTHIC) < 0.1 || normPct(rarityWeights.SHADOW) < 0.1 || normPct(rarityWeights.LEGENDARY) < 0.1) {
      return { ok: false, error: "MYTHIC, SHADOW, and LEGENDARY normalized weights must each be >= 0.1%." };
    }
    if (normPct(rarityWeights.LEGENDARY) > 25 || normPct(rarityWeights.SHADOW) > 25) {
      return { ok: false, error: "LEGENDARY and SHADOW normalized odds cannot exceed 25% (anti-exploit cap)." };
    }
  }
  const holoUnlockOddsPct = raw.holoUnlockOddsPct !== void 0 ? Number(raw.holoUnlockOddsPct) : current.holoUnlockOddsPct;
  if (!Number.isFinite(holoUnlockOddsPct) || holoUnlockOddsPct < 0 || holoUnlockOddsPct > 50) {
    return { ok: false, error: "holoUnlockOddsPct must be between 0 and 50." };
  }
  const cardWeightOverrides = { ...current.cardWeightOverrides };
  if (raw.cardWeightOverrides && typeof raw.cardWeightOverrides === "object") {
    for (const [cid, w] of Object.entries(raw.cardWeightOverrides)) {
      const num = Number(w);
      const maxCardW = cardWeightMode === "percentage" ? 100 : 1e4;
      if (!Number.isFinite(num) || num < 0 || num > maxCardW) {
        return { ok: false, error: `Invalid draw weight override for card '${cid}' (must be 0..${maxCardW}).` };
      }
      cardWeightOverrides[cid] = Number(num.toFixed(3));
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
    warnings,
    config: {
      packPrice,
      cardsPerPack,
      cardWeightMode,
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
function createDefaultSkillRegistry() {
  return {};
}
function createDefaultBotsRegistry(globalCards) {
  const active = Object.values(globalCards).filter((c) => c.active);
  const lowAtkIds = [...active].filter((c) => c.atk <= 7).sort((a, b) => a.atk - b.atk || a.name.localeCompare(b.name)).slice(0, 5).map((c) => c.id);
  const midIds = [...active].sort((a, b) => a.atk + a.def - (b.atk + b.def)).slice(0, 5).map((c) => c.id);
  const highIds = [...active].sort((a, b) => b.atk + b.def - (a.atk + a.def)).slice(0, 5).map((c) => c.id);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const specs = [
    { bot_id: "bot-e-ember", name: "@EmberInitiate", rank: "E", difficulty: "EASY", rp: 110, wins: 6, losses: 7, deckCardIds: lowAtkIds.length >= 3 ? lowAtkIds : midIds },
    { bot_id: "bot-d-ash", name: "@AshSentry", rank: "D", difficulty: "EASY", rp: 165, wins: 11, losses: 9, deckCardIds: lowAtkIds.length >= 3 ? lowAtkIds : midIds },
    { bot_id: "bot-c-rune", name: "@Runewarden", rank: "C", difficulty: "MEDIUM", rp: 240, wins: 16, losses: 11, deckCardIds: midIds },
    { bot_id: "bot-b-vex", name: "@Vex", rank: "B", difficulty: "MEDIUM", rp: 340, wins: 24, losses: 12, deckCardIds: midIds },
    { bot_id: "bot-a-night", name: "@Nightblade", rank: "A", difficulty: "HARD", rp: 470, wins: 33, losses: 14, deckCardIds: highIds },
    { bot_id: "bot-s-sovereign", name: "@SovereignEcho", rank: "S", difficulty: "ELITE", rp: 680, wins: 45, losses: 13, deckCardIds: highIds },
    { bot_id: "bot-asc-first", name: "@FirstShadow", rank: "ASCENDED", difficulty: "ELITE", rp: 920, wins: 64, losses: 12, deckCardIds: highIds }
  ];
  const registry = {};
  for (const s of specs) {
    registry[s.bot_id] = {
      ...s,
      active: true,
      created_at: nowIso,
      updated_at: nowIso
    };
  }
  return registry;
}
function hydrateDbDefaults(db) {
  if (!db.players || typeof db.players !== "object") db.players = {};
  if (!db.telegramIndex || typeof db.telegramIndex !== "object") db.telegramIndex = {};
  if (!db.cards_inventory || typeof db.cards_inventory !== "object") db.cards_inventory = {};
  if (!db.shadow_cards || typeof db.shadow_cards !== "object") db.shadow_cards = {};
  if (!db.battles || typeof db.battles !== "object") db.battles = {};
  if (!Array.isArray(db.ledger)) db.ledger = [];
  if (!Array.isArray(db.graveyard)) db.graveyard = [];
  if (!db.leaderboard_season || typeof db.leaderboard_season !== "object") db.leaderboard_season = {};
  if (!Array.isArray(db.anticheat_logs)) db.anticheat_logs = [];
  if (!Array.isArray(db.packs_openings)) db.packs_openings = [];
  if ("lobbies_2v2" in db) {
    delete db.lobbies_2v2;
  }
  if (!db.global_cards || typeof db.global_cards !== "object") {
    db.global_cards = {};
  }
  if (!db.global_cards_initialized) {
    if (Object.keys(db.global_cards).length === 0) {
      db.global_cards = createDefaultGlobalCards();
    }
    db.global_cards_initialized = true;
  }
  if (!db.effect_registry || typeof db.effect_registry !== "object" || Object.keys(db.effect_registry).length === 0) {
    db.effect_registry = createDefaultEffectRegistry();
  }
  const defaultPack = structuredClone(DEFAULT_PACK_CONFIG);
  db.pack_config = {
    ...defaultPack,
    ...db.pack_config ?? {},
    cardWeightMode: db.pack_config?.cardWeightMode === "percentage" ? "percentage" : "relative",
    rarityWeights: {
      ...defaultPack.rarityWeights,
      ...db.pack_config?.rarityWeights ?? {}
    },
    cardWeightOverrides: {
      ...db.pack_config?.cardWeightOverrides ?? {}
    }
  };
  if (!db.scenarios || typeof db.scenarios !== "object" || Object.keys(db.scenarios).length === 0) {
    db.scenarios = createDefaultScenarios();
  }
  if (!Array.isArray(db.scenario_participation)) db.scenario_participation = [];
  if (!db.season_config || typeof db.season_config !== "object") {
    db.season_config = {
      season_id: 1,
      season_day: INITIAL_PLAYER_STATE.seasonDay,
      season_total_days: SEASON_LENGTH_DAYS,
      season_new_gods_ascended: INITIAL_PLAYER_STATE.seasonNewGodsAscended,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  if (!Array.isArray(db.archived_leaderboards)) db.archived_leaderboards = [];
  if (!Array.isArray(db.admin_audit_logs)) db.admin_audit_logs = [];
  if (!Array.isArray(db.db_backups)) db.db_backups = [];
  if (!db.bot_sessions || typeof db.bot_sessions !== "object") db.bot_sessions = {};
  if (!db.matchmaking_queue || typeof db.matchmaking_queue !== "object") {
    db.matchmaking_queue = {};
  }
  if (!db.player_mailboxes || typeof db.player_mailboxes !== "object") {
    db.player_mailboxes = {};
  }
  if (!db.bots_registry || typeof db.bots_registry !== "object" || Object.keys(db.bots_registry).length === 0) {
    db.bots_registry = createDefaultBotsRegistry(db.global_cards ?? {});
  }
  if (!db.skill_registry || typeof db.skill_registry !== "object") {
    db.skill_registry = {};
  }
  if (typeof db.realtime_version !== "number" || !Number.isFinite(db.realtime_version)) {
    db.realtime_version = 0;
  }
  if (!Array.isArray(db.realtime_events)) {
    db.realtime_events = [];
  }
  if (!db.live_feed_throttle || typeof db.live_feed_throttle !== "object") {
    db.live_feed_throttle = {};
  }
  const activeSkillIds = new Set(Object.keys(db.skill_registry));
  for (const p of Object.values(db.players)) {
    if (Array.isArray(p.equipped_skill_ids)) {
      p.equipped_skill_ids = p.equipped_skill_ids.filter((id) => activeSkillIds.has(id));
    }
    if (Array.isArray(p.owned_skill_ids)) {
      p.owned_skill_ids = p.owned_skill_ids.filter((id) => activeSkillIds.has(id));
    }
    if (p.rank_skill_choices && typeof p.rank_skill_choices === "object") {
      for (const [rankKey, skId] of Object.entries(p.rank_skill_choices)) {
        if (!activeSkillIds.has(skId)) {
          delete p.rank_skill_choices[rankKey];
        }
      }
    }
    if (p.skill_levels && typeof p.skill_levels === "object") {
      for (const skId of Object.keys(p.skill_levels)) {
        if (!activeSkillIds.has(skId)) {
          delete p.skill_levels[skId];
        }
      }
    }
  }
  for (const gc of Object.values(db.global_cards)) {
    if (typeof gc.existingCount !== "number" || !Number.isFinite(gc.existingCount)) {
      gc.existingCount = typeof gc.mintedCount === "number" && Number.isFinite(gc.mintedCount) ? Math.max(0, gc.mintedCount) : 0;
    }
  }
  ensureStoreConfig(db);
  db.game_config = {
    ...DEFAULT_GAME_CONFIG,
    ...db.game_config ?? {}
  };
  return db;
}
function pickRankMatchedBot(db, rank, preferredBotId) {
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
    (a, b) => Math.abs(getRankOrderIndex(a.rank) - targetIdx) - Math.abs(getRankOrderIndex(b.rank) - targetIdx)
  );
  return sorted[0] ?? null;
}
var realtimeLiveListeners = /* @__PURE__ */ new Set();
function appendRealtimeEvent(db, channel, event, opts) {
  hydrateDbDefaults(db);
  const nowMs = opts?.nowMs ?? Date.now();
  const version = (db.realtime_version ?? 0) + 1;
  db.realtime_version = version;
  const eventId = `ev-${version}-${crypto3.randomBytes(3).toString("hex")}`;
  const enrichedEvent = {
    ...event,
    eventId,
    eventVersion: version,
    serverNowMs: nowMs
  };
  const rec = {
    eventId,
    version,
    channel,
    ...opts?.targetPlayerId ? { targetPlayerId: opts.targetPlayerId } : {},
    ...opts?.battleId ? { battleId: opts.battleId } : {},
    event: enrichedEvent,
    createdAt: nowMs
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
    }
  }
  return rec;
}
function emitGlobalLiveFeed(db, feedType, message, meta, nowMs = Date.now()) {
  hydrateDbDefaults(db);
  const throttle = db.live_feed_throttle ?? (db.live_feed_throttle = {});
  const lastAt = throttle[feedType] ?? 0;
  if (feedType !== "admin_broadcast" && nowMs - lastAt < 1e3) {
    return null;
  }
  throttle[feedType] = nowMs;
  const evType = feedType === "admin_broadcast" ? "admin_broadcast" : "live_feed";
  return appendRealtimeEvent(
    db,
    "GLOBAL",
    {
      type: evType,
      feedType,
      message,
      ...meta ? { meta } : {},
      timestamp: new Date(nowMs).toISOString()
    },
    { nowMs }
  );
}
function pushPlayerMailboxNotification(db, playerId, notif) {
  hydrateDbDefaults(db);
  const entry = {
    id: notif.id ?? `mail-${crypto3.randomBytes(6).toString("hex")}`,
    player_id: playerId,
    category: notif.category,
    title: notif.title,
    message: notif.message,
    ...notif.details ? { details: notif.details } : {},
    ...notif.cardPreview ? { cardPreview: notif.cardPreview } : {},
    created_at: notif.created_at ?? (/* @__PURE__ */ new Date()).toISOString(),
    read: notif.read ?? false
  };
  const list = db.player_mailboxes[playerId] ?? [];
  list.unshift(entry);
  db.player_mailboxes[playerId] = list.slice(0, 50);
  const unreadCount = db.player_mailboxes[playerId].filter((m) => !m.read).length;
  appendRealtimeEvent(
    db,
    "PERSONAL",
    {
      type: "mailbox_push",
      unreadCount,
      latestSummary: {
        id: entry.id,
        category: entry.category,
        title: entry.title,
        message: entry.message,
        created_at: entry.created_at
      }
    },
    { targetPlayerId: playerId }
  );
  return entry;
}
function buildAiOpponentPoolForRank(db, rank, botId) {
  hydrateDbDefaults(db);
  const profile = getAiRankProfile(rank);
  const active = Object.values(db.global_cards).filter((c) => c.active);
  const metaRates = db.ai_meta_snapshot?.card_win_rates ?? {};
  const sorted = [...active].sort((a, b) => {
    const aScore = (metaRates[a.id]?.deltaWeight ?? 0) + a.atk + a.def;
    const bScore = (metaRates[b.id]?.deltaWeight ?? 0) + b.atk + b.def;
    return profile.counterWeight >= 1 ? bScore - aScore : aScore - bScore;
  });
  const bot = botId ? db.bots_registry[botId] : void 0;
  const chosen = [];
  const usedIds = /* @__PURE__ */ new Set();
  if (bot && bot.deckCardIds.length > 0) {
    for (const cid of bot.deckCardIds) {
      const card = db.global_cards[cid];
      if (card && card.active && !usedIds.has(card.id)) {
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
    const atk = rank === "E" ? Math.min(7, rawAtk) : rawAtk;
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
      ...c.effectParams ? { effectParams: c.effectParams } : {},
      starTier: c.starTier,
      element: getCardElement(c),
      artMotifKey: c.artMotifKey,
      visualColor: c.visualColor,
      shadowExtractable: c.shadowExtractable
    };
  });
}
function createEmptyDb(preserveAuditLogs = [], preserveBackups = []) {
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
    game_config: { ...DEFAULT_GAME_CONFIG },
    matchmaking_queue: {},
    player_mailboxes: {},
    bots_registry: createDefaultBotsRegistry(globalCards),
    skill_registry: createDefaultSkillRegistry(),
    realtime_version: 0,
    realtime_events: [],
    live_feed_throttle: {}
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
    current_hp: getCardCurrentHp(card),
    max_hp: getCardMaxHp(card),
    mastery: 0,
    level: card.upgradeLevel ?? 0,
    burned_from: [],
    equipped: card.equipped,
    special: card.special,
    mythic_penalty: card.mythicPenalty,
    penalty_tag: card.penaltyTag,
    art_source_name: card.artSourceName,
    effect_id: card.effectId,
    ...card.effectParams ? { effect_params: card.effectParams } : {},
    source_card_id: card.sourceCardId,
    star_tier: card.starTier,
    element: getCardElement(card),
    art_motif_key: card.artMotifKey,
    visual_color: card.visualColor,
    max_upgrade_cap: card.maxUpgradeCap,
    burn_value: card.burnValue,
    shadow_extractable: card.shadowExtractable,
    serial_number: card.serialNumber,
    existing_count: card.existingCount,
    max_supply: card.maxSupply
  };
}
function inventoryRecordToShadowCard(rec) {
  const rawStats = rec.stats && typeof rec.stats === "object" ? rec.stats : {};
  const atk = typeof rawStats.atk === "number" && Number.isFinite(rawStats.atk) ? rawStats.atk : 4;
  const def = typeof rawStats.def === "number" && Number.isFinite(rawStats.def) ? rawStats.def : 2;
  const hp = typeof rawStats.hp === "number" && Number.isFinite(rawStats.hp) ? rawStats.hp : 10;
  const maxHp = typeof rec.max_hp === "number" && Number.isFinite(rec.max_hp) && rec.max_hp > 0 ? Math.round(rec.max_hp) : Math.min(18, Math.max(5, Math.round(hp - 3)));
  const currentHp = typeof rec.current_hp === "number" && Number.isFinite(rec.current_hp) ? Math.max(0, Math.min(maxHp, Math.round(rec.current_hp))) : maxHp;
  const rarity = rec.rarity ?? "COMMON";
  return {
    id: rec.card_id,
    name: rec.name || "Unknown Card",
    rarity,
    cost: rarity === "SHADOW" ? 4 : rarity === "LEGENDARY" ? 4 : rarity === "MYTHIC" ? 3 : 2,
    power: `ATK ${atk}`,
    atk,
    def,
    hp,
    currentHp,
    maxHp,
    baseAtk: typeof rawStats.baseAtk === "number" && Number.isFinite(rawStats.baseAtk) ? rawStats.baseAtk : atk,
    baseDef: typeof rawStats.baseDef === "number" && Number.isFinite(rawStats.baseDef) ? rawStats.baseDef : def,
    baseHp: typeof rawStats.baseHp === "number" && Number.isFinite(rawStats.baseHp) ? rawStats.baseHp : hp,
    special: rec.special ?? "Pierce",
    penaltyTag: rec.penalty_tag,
    mythicPenalty: rec.mythic_penalty,
    upgradeLevel: typeof rec.level === "number" && Number.isFinite(rec.level) ? rec.level : 0,
    sourceCardId: rec.source_card_id,
    artSourceName: rec.art_source_name,
    classType: rec.class,
    starTier: rec.star_tier,
    element: rec.element ?? getCardElement({ id: rec.source_card_id ?? rec.card_id, name: rec.name, classType: rec.class, special: rec.special }),
    effectId: rec.effect_id,
    ...rec.effect_params ? { effectParams: rec.effect_params } : {},
    artMotifKey: rec.art_motif_key,
    visualColor: rec.visual_color,
    maxUpgradeCap: rec.max_upgrade_cap,
    burnValue: rec.burn_value,
    shadowExtractable: rec.shadow_extractable,
    serialNumber: rec.serial_number,
    existingCount: rec.existing_count,
    maxSupply: rec.max_supply,
    equipped: Boolean(rec.equipped)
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
    if (!this.filePath) {
      hydrateDbDefaults(this.db);
      return;
    }
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      const defaults = createEmptyDb();
      this.db = hydrateDbDefaults({
        ...defaults,
        ...parsed,
        global_cards: parsed.global_cards_initialized ? parsed.global_cards ?? {} : parsed.global_cards && Object.keys(parsed.global_cards).length > 0 ? parsed.global_cards : defaults.global_cards,
        global_cards_initialized: Boolean(
          parsed.global_cards_initialized || parsed.global_cards && Object.keys(parsed.global_cards).length > 0
        ),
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
        },
        matchmaking_queue: parsed.matchmaking_queue ?? {},
        player_mailboxes: parsed.player_mailboxes ?? {},
        bots_registry: parsed.bots_registry && Object.keys(parsed.bots_registry).length > 0 ? parsed.bots_registry : defaults.bots_registry
      });
    } catch {
      hydrateDbDefaults(this.db);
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
var STARTER_RARITY_ORDER = {
  COMMON: 0,
  RARE: 1,
  MYTHIC: 2,
  EPIC: 2,
  LEGENDARY: 3,
  SHADOW: 4
};
function selectStarterCardsFromRegistry(db, count = 5) {
  const available = Object.values(db.global_cards ?? {}).filter((gc) => {
    if (!gc || gc.active !== true) return false;
    if (gc.maxSupply !== null && gc.maxSupply !== void 0) {
      const existing = Math.max(0, gc.existingCount ?? gc.mintedCount ?? 0);
      if (existing >= gc.maxSupply) return false;
    }
    return true;
  });
  if (available.length === 0) return [];
  const sortByStarterPriority = (a, b) => {
    const rA = STARTER_RARITY_ORDER[a.rarity] ?? 9;
    const rB = STARTER_RARITY_ORDER[b.rarity] ?? 9;
    if (rA !== rB) return rA - rB;
    if (a.starTier !== b.starTier) return a.starTier - b.starTier;
    return a.name.localeCompare(b.name);
  };
  const flaggedStarters = available.filter((gc) => gc.isStarter === true).sort(sortByStarterPriority);
  const pool = flaggedStarters.length > 0 ? flaggedStarters : [...available].sort(sortByStarterPriority);
  const picked = [];
  const pickedIds = /* @__PURE__ */ new Set();
  for (const roleClass of ["WARRIOR", "SENTINEL", "MAGE"]) {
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
function createInitialPlayerInDb(db, params) {
  const existingPlayerId = db.telegramIndex[params.telegramId];
  if (existingPlayerId && db.players[existingPlayerId]) {
    const existing = db.players[existingPlayerId];
    let changed = false;
    if (params.username && params.username !== existing.username && params.telegramId !== "preview-user") {
      existing.username = params.username;
      changed = true;
    }
    if (typeof params.avatarUrl === "string" && params.avatarUrl && params.avatarUrl !== existing.avatar_url) {
      existing.avatar_url = params.avatarUrl;
      changed = true;
    }
    if (changed) {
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
    owned_skill_ids: [...INITIAL_PLAYER_STATE.ownedSkillIds ?? []],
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
    updated_at: nowIso
  };
  db.telegramIndex[params.telegramId] = playerId;
  db.players[playerId] = player;
  const invRecords = [];
  const shadowRecords = [];
  const starterSelection = selectStarterCardsFromRegistry(db, 5);
  const grantedIds = [];
  for (let i = 0; i < starterSelection.length; i += 1) {
    const gc = starterSelection[i];
    const currentExisting = Math.max(0, gc.existingCount ?? gc.mintedCount ?? 0);
    if (gc.maxSupply !== null && gc.maxSupply !== void 0 && currentExisting >= gc.maxSupply) {
      continue;
    }
    const nextExisting = currentExisting + 1;
    gc.existingCount = nextExisting;
    gc.mintedCount = Math.max(0, (gc.mintedCount ?? currentExisting) + 1);
    gc.updated_at = nowIso;
    const instanceId = `${gc.id}-st-${playerId.slice(-6)}-${i + 1}`;
    const baseHp = gc.hp ?? gc.baseHp ?? getCardDisplayHp(gc);
    const grantedCard = {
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
      ...gc.penaltyTag ? { penaltyTag: gc.penaltyTag } : {},
      ...gc.mythicPenalty ? { mythicPenalty: gc.mythicPenalty } : {},
      upgradeLevel: 0,
      sourceCardId: gc.id,
      artSourceName: gc.artSourceName ?? gc.name,
      classType: gc.classType,
      starTier: gc.starTier,
      element: getCardElement(gc),
      ...gc.effectId ? { effectId: gc.effectId } : {},
      ...gc.effectParams ? { effectParams: { ...gc.effectParams } } : {},
      artMotifKey: gc.artMotifKey,
      visualColor: gc.visualColor,
      maxUpgradeCap: gc.maxUpgradeCap,
      burnValue: gc.burnValue,
      shadowExtractable: gc.shadowExtractable,
      serialNumber: gc.maxSupply ? nextExisting : void 0,
      existingCount: nextExisting,
      maxSupply: gc.maxSupply ?? null,
      equipped: true
    };
    if (grantedCard.rarity === "SHADOW") {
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
            hp: baseHp
          },
          extracted_at: nowIso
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
  const combined = [...shadows, ...normal].map((c) => {
    const sourceId = c.sourceCardId ?? c.id;
    const gc = db.global_cards?.[sourceId];
    const effectiveEffectId = c.effectId ?? gc?.effectId;
    const effectiveParams = c.effectParams ?? gc?.effectParams;
    const info = resolveCardEffectInfo(
      { ...c, effectId: effectiveEffectId, effectParams: effectiveParams },
      db.effect_registry
    );
    return {
      ...c,
      element: c.element ?? gc?.element ?? getCardElement(c),
      effectId: effectiveEffectId,
      ...effectiveParams ? { effectParams: effectiveParams } : {},
      ...info.hasEffect ? { effectName: info.effectName, effectSummary: info.effectSummary } : {},
      maxSupply: gc ? gc.maxSupply ?? null : c.maxSupply ?? null,
      existingCount: gc ? Math.max(0, gc.existingCount ?? gc.mintedCount ?? 0) : c.existingCount,
      equipped: equippedSet.has(c.id)
    };
  });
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
            equipped: card.equipped,
            currentHp: card.currentHp ?? existing.monochrome_copy_data.currentHp,
            maxHp: card.maxHp ?? existing.monochrome_copy_data.maxHp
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
        rec.burned_from = Array.isArray(existingInv.burned_from) ? [...existingInv.burned_from] : [];
        rec.mastery = typeof existingInv.mastery === "number" ? existingInv.mastery : 0;
      }
      nextInventory.push(rec);
    }
  }
  if (!db.shadow_cards || typeof db.shadow_cards !== "object") db.shadow_cards = {};
  if (!db.cards_inventory || typeof db.cards_inventory !== "object") db.cards_inventory = {};
  db.shadow_cards[playerId] = nextShadows;
  db.cards_inventory[playerId] = nextInventory;
  const validIds = new Set((Array.isArray(nextState.deck) ? nextState.deck : []).map((c) => c.id));
  const rawSlots = Array.isArray(nextState.deckSlots) ? nextState.deckSlots : [];
  const seenSlotIds = /* @__PURE__ */ new Set();
  player.deck_slots = Array.from({ length: 5 }, (_, i) => {
    const id = rawSlots[i] ?? null;
    if (!id || !validIds.has(id) || seenSlotIds.has(id)) return null;
    seenSlotIds.add(id);
    return id;
  });
  player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
}
function toClientPlayerState(db, playerId) {
  const p = db.players[playerId];
  if (!p) return INITIAL_PLAYER_STATE;
  const deck = getPlayerCombinedDeck(db, playerId);
  const deckIds = new Set(deck.map((c) => c.id));
  const rawDeckSlots = Array.isArray(p.deck_slots) ? p.deck_slots : [];
  const seenSlotIds = /* @__PURE__ */ new Set();
  const deckSlots = Array.from({ length: 5 }, (_, i) => {
    const id = rawDeckSlots[i] ?? null;
    if (!id || !deckIds.has(id) || seenSlotIds.has(id)) return null;
    seenSlotIds.add(id);
    return id;
  });
  const recentRivals = Object.values(db.battles ?? {}).filter((b) => b.status === "FINISHED" && Array.isArray(b.player_ids) && b.player_ids.includes(playerId)).sort(
    (a, b) => Date.parse(b.updated_at || b.created_at || "0") - Date.parse(a.updated_at || a.created_at || "0")
  ).slice(0, 8).map((b) => {
    const isHost = b.player_ids[0] === playerId;
    const duel = b.duel_state;
    const won = isHost ? duel?.winner === "PLAYER" : duel?.winner === "OPPONENT";
    const oppRankRaw = duel?.opponentRank;
    const validRank = oppRankRaw === "D" || oppRankRaw === "C" || oppRankRaw === "B" || oppRankRaw === "A" || oppRankRaw === "S" || oppRankRaw === "ASCENDED" ? oppRankRaw : "E";
    return {
      id: b.battle_id,
      name: duel?.opponentName || "@Vex",
      rank: validRank,
      won: Boolean(won),
      isBot: Boolean(
        (duel?.opponentRankLabel ?? "").includes("BOT") || b.player_ids.length <= 1
      ),
      playedAt: b.updated_at || b.created_at
    };
  });
  return {
    username: p.username || "@Hunter",
    avatarUrl: p.avatar_url ?? null,
    rank: p.rank || "E",
    ladderRank: getEstimatedLadderRank(p.rp ?? 0, p.rank || "E"),
    rp: typeof p.rp === "number" && Number.isFinite(p.rp) ? p.rp : 0,
    wins: typeof p.wins === "number" && Number.isFinite(p.wins) ? p.wins : 0,
    losses: typeof p.losses === "number" && Number.isFinite(p.losses) ? p.losses : 0,
    peakRank: p.peak_rank || p.rank || "E",
    peakRp: typeof p.peak_rp === "number" && Number.isFinite(p.peak_rp) ? p.peak_rp : p.rp ?? 0,
    seasonNumber: p.season_id ?? 1,
    seasonDay: p.season_day ?? INITIAL_PLAYER_STATE.seasonDay,
    seasonTotalDays: p.season_total_days ?? SEASON_LENGTH_DAYS,
    seasonNewGodsAscended: p.season_new_gods_ascended ?? 0,
    ascensionStatus: p.ascension_status ?? "MORTAL",
    godTier: p.divine_rank,
    lastRankTransition: p.last_rank_transition,
    atk: p.atk ?? INITIAL_PLAYER_STATE.atk,
    def: p.def ?? INITIAL_PLAYER_STATE.def,
    cores: typeof p.cores === "number" && Number.isFinite(p.cores) ? p.cores : INITIAL_PLAYER_STATE.cores,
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
    unlockedFoils: Array.isArray(p.unlocked_foils) ? [...p.unlocked_foils] : ["none"],
    equippedFoil: p.equipped_foil ?? "none",
    equippedSkillIds: Array.isArray(p.equipped_skill_ids) ? p.equipped_skill_ids.filter((id) => Boolean(db.skill_registry?.[id])) : [],
    skillLevels: p.skill_levels && typeof p.skill_levels === "object" ? { ...p.skill_levels } : {},
    ownedSkillIds: Array.isArray(p.owned_skill_ids) ? p.owned_skill_ids.filter((id) => Boolean(db.skill_registry?.[id])) : [],
    skillCooldowns: p.skill_cooldowns && typeof p.skill_cooldowns === "object" ? { ...p.skill_cooldowns } : {},
    rankSkillChoices: p.rank_skill_choices && typeof p.rank_skill_choices === "object" ? { ...p.rank_skill_choices } : {},
    dynamicSkills: Object.values(db.skill_registry ?? {}).filter((s) => s.active !== false),
    dynamicEffects: Object.fromEntries(
      Object.entries(db.effect_registry ?? {}).filter(([, eff]) => eff && eff.enabled !== false).map(([k, eff]) => [
        k,
        {
          effect_id: eff.effect_id,
          name: eff.name,
          description_template: eff.description_template,
          trigger_phase: eff.trigger_phase,
          target: eff.target,
          params: { ...eff.params ?? {} },
          mythic_penalty_params: eff.mythic_penalty_params ? { ...eff.mythic_penalty_params } : void 0,
          enabled: eff.enabled
        }
      ])
    ),
    packOpenCount: p.pack_open_count ?? 0,
    livingCardArt: isLivingCardArtActive({
      livingCardArt: Boolean(p.living_card_art || p.unlocked_living_art),
      livingCardArtExpiresAt: p.living_card_art_expires_at ?? null
    }),
    livingCardArtExpiresAt: p.living_card_art_expires_at ?? null,
    storeUnlocks: Array.isArray(p.store_unlocks) ? [...p.store_unlocks] : [],
    storeGiftedItems: Array.isArray(p.store_gifted_items) ? [...p.store_gifted_items] : [],
    eliteAuraUnlocked: Boolean(p.elite_aura_unlocked),
    emotePackUnlocked: Boolean(p.emote_pack_unlocked),
    founderBundleUnlocked: Boolean(p.founder_bundle_unlocked),
    recentRivals
  };
}
function ensureStoreConfig(db) {
  if (!db.store_config) {
    db.store_config = {
      priceOverrides: {},
      playerPriceOverrides: {},
      playerFreeGrants: {},
      pendingInvoices: {},
      disabledItemIds: [],
      customItems: [],
      itemOverrides: {}
    };
  }
  if (!Array.isArray(db.store_config.disabledItemIds)) {
    db.store_config.disabledItemIds = [];
  }
  if (!Array.isArray(db.store_config.customItems)) {
    db.store_config.customItems = [];
  }
  if (!db.store_config.itemOverrides || typeof db.store_config.itemOverrides !== "object") {
    db.store_config.itemOverrides = {};
  }
  return db.store_config;
}
function getEffectiveStoreCatalog(db) {
  const cfg = ensureStoreConfig(db);
  const disabled = new Set(cfg.disabledItemIds ?? []);
  const overrides = cfg.itemOverrides ?? {};
  const builtins = STORE_CATALOG.map((item) => {
    const ov = overrides[item.id];
    return {
      id: item.id,
      title: ov?.title ?? item.title,
      subtitle: ov?.subtitle ?? item.subtitle,
      defaultStars: cfg.priceOverrides[item.id] !== void 0 ? cfg.priceOverrides[item.id] : ov?.defaultStars !== void 0 ? ov.defaultStars : item.defaultStars,
      category: "FEATURE",
      badge: item.badge,
      active: !disabled.has(item.id),
      isBuiltin: true
    };
  });
  const customs = (cfg.customItems ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    defaultStars: cfg.priceOverrides[item.id] !== void 0 ? cfg.priceOverrides[item.id] : item.defaultStars,
    category: item.category,
    badge: item.badge,
    active: item.active !== false && !disabled.has(item.id),
    isBuiltin: false
  }));
  return [...builtins, ...customs];
}
function buildPlayerStoreCatalog(db, playerId) {
  const player = db.players[playerId];
  const cfg = ensureStoreConfig(db);
  const tgId = player?.telegram_id ?? "";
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
    const baseDefault = ov?.defaultStars !== void 0 ? ov.defaultStars : item.defaultStars;
    const rawStars = isFreeGranted ? 0 : playerOverride !== void 0 ? playerOverride : globalOverride !== void 0 ? globalOverride : baseDefault;
    const effectiveStars = Math.max(0, Math.round(rawStars));
    const isGiftedFree = !owned && effectiveStars === 0;
    const isPriceless = !owned && effectiveStars === 0 && !isFreeGranted;
    const isLivingSub = item.id === "living-card-art";
    const livingActive = isLivingSub ? isLivingCardArtActive({
      livingCardArt: Boolean(player?.living_card_art || player?.unlocked_living_art),
      livingCardArtExpiresAt: player?.living_card_art_expires_at ?? null
    }) : owned;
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
      ...isLivingSub ? {
        expiresAt: player?.living_card_art_expires_at ?? null,
        subscriptionActive: livingActive
      } : {}
    };
  });
  const customItems = (cfg.customItems ?? []).filter((item) => item.active !== false && !disabled.has(item.id)).map((item) => {
    const owned = (player?.store_unlocks ?? []).includes(item.id);
    const playerOverride = playerPrices[item.id];
    const globalOverride = cfg.priceOverrides[item.id];
    const isFreeGranted = freeGrants.has(item.id) || (player?.store_gifted_items ?? []).includes(item.id);
    const rawStars = isFreeGranted ? 0 : playerOverride !== void 0 ? playerOverride : globalOverride !== void 0 ? globalOverride : item.defaultStars;
    const effectiveStars = Math.max(0, Math.round(rawStars));
    const isGiftedFree = !owned && effectiveStars === 0;
    const isPriceless = !owned && effectiveStars === 0 && !isFreeGranted;
    const mappedCategory = item.category === "BUNDLE" ? "BUNDLE" : item.category === "FEATURE" ? "ART" : "AURA";
    return {
      id: item.id,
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
      cosmeticOnly: true
    };
  });
  return [...builtinItems, ...customItems];
}
function applyStoreUnlockToPlayerRecord(db, playerId, itemId, opts) {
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
  p.store_unlocks = [...next.storeUnlocks ?? []];
  if (opts?.gifted) {
    const giftedSet = new Set(p.store_gifted_items ?? []);
    giftedSet.add(itemId);
    p.store_gifted_items = Array.from(giftedSet);
  }
  p.unlocked_foils = Array.isArray(next.unlockedFoils) ? [...next.unlockedFoils] : ["none"];
  p.equipped_foil = next.equippedFoil ?? "none";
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
function persistBattleCardStates(db, playerId, duel, battleId) {
  hydrateDbDefaults(db);
  const player = db.players[playerId];
  if (!player) return { destroyedIds: [], updatedSurvivors: 0 };
  const destroyedSet = new Set(duel.playerGraveyard.map((g) => g.card.id));
  const survivorMap = /* @__PURE__ */ new Map();
  const registerCard = (card) => {
    if (!card) return;
    if (card.defeated || card.currentHp <= 0) {
      destroyedSet.add(card.id);
      return;
    }
    survivorMap.set(card.id, {
      currentHp: Math.max(1, Math.min(card.maxHp, Math.round(card.currentHp))),
      maxHp: Math.max(1, Math.round(card.maxHp))
    });
  };
  for (const c of duel.playerHand) registerCard(c);
  for (const c of duel.playerReserve) registerCard(c);
  registerCard(duel.playerSlots.WARRIOR);
  registerCard(duel.playerSlots.SENTINEL);
  registerCard(duel.playerSlots.MAGE);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  for (const entry of duel.playerGraveyard) {
    const alreadyLogged = db.graveyard.some(
      (g) => g.battle_id === battleId && g.player_id === playerId && g.card_id === entry.card.id
    );
    if (!alreadyLogged) {
      db.graveyard.push({
        id: `grv-${crypto3.randomBytes(6).toString("hex")}`,
        player_id: playerId,
        card_id: entry.card.id,
        card_name: entry.card.name,
        rarity: entry.card.rarity,
        role: entry.role,
        cause_of_death: entry.causeOfDeath,
        destroyed_at: nowIso,
        battle_id: battleId
      });
    }
  }
  let updatedSurvivors = 0;
  const existingInv = db.cards_inventory[playerId] ?? [];
  db.cards_inventory[playerId] = existingInv.filter((rec) => !destroyedSet.has(rec.card_id)).map((rec) => {
    const surv = survivorMap.get(rec.card_id);
    if (!surv) return rec;
    updatedSurvivors += 1;
    return {
      ...rec,
      current_hp: surv.currentHp,
      max_hp: surv.maxHp
    };
  });
  const existingShadows = db.shadow_cards[playerId] ?? [];
  db.shadow_cards[playerId] = existingShadows.filter((shd) => !destroyedSet.has(shd.monochrome_copy_data.id)).map((shd) => {
    const surv = survivorMap.get(shd.monochrome_copy_data.id);
    if (!surv) return shd;
    updatedSurvivors += 1;
    return {
      ...shd,
      monochrome_copy_data: {
        ...shd.monochrome_copy_data,
        currentHp: surv.currentHp,
        maxHp: surv.maxHp
      }
    };
  });
  if (destroyedSet.size > 0 && db.global_cards) {
    const decrementedIds = /* @__PURE__ */ new Set();
    const decrementGlobal = (sourceId) => {
      if (!sourceId || !db.global_cards[sourceId]) return;
      const gc = db.global_cards[sourceId];
      const cur = typeof gc.existingCount === "number" ? gc.existingCount : gc.mintedCount ?? 0;
      gc.existingCount = Math.max(0, cur - 1);
      gc.updated_at = nowIso;
    };
    for (const rec of existingInv) {
      if (destroyedSet.has(rec.card_id) && !decrementedIds.has(rec.card_id)) {
        decrementedIds.add(rec.card_id);
        decrementGlobal(rec.source_card_id ?? rec.card_id);
      }
    }
    for (const shd of existingShadows) {
      const cid = shd.monochrome_copy_data.id;
      if (destroyedSet.has(cid) && !decrementedIds.has(cid)) {
        decrementedIds.add(cid);
        decrementGlobal(shd.original_card_id ?? shd.monochrome_copy_data.sourceCardId ?? cid);
      }
    }
  }
  if (destroyedSet.size > 0 && Array.isArray(player.deck_slots)) {
    player.deck_slots = player.deck_slots.map(
      (slotId) => slotId && destroyedSet.has(slotId) ? null : slotId
    );
  }
  player.updated_at = nowIso;
  return { destroyedIds: Array.from(destroyedSet), updatedSurvivors };
}
function repairPlayerCardOnServer(db, playerId, cardId) {
  const player = db.players[playerId];
  if (!player) return { ok: false, status: 404, error: "Player not found." };
  const inv = db.cards_inventory[playerId] ?? [];
  const invIdx = inv.findIndex((r) => r.card_id === cardId);
  if (invIdx >= 0) {
    const rec = inv[invIdx];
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
    player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
    inv[invIdx] = { ...rec, current_hp: maxHp, max_hp: maxHp };
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: "CORES",
      delta_amount: -cost,
      balance_after: player.cores,
      reason: `CARD_REPAIR:${cardId}`
    });
    return { ok: true, cost, restoredHp: maxHp - currentHp, player: toClientPlayerState(db, playerId) };
  }
  const shadows = db.shadow_cards[playerId] ?? [];
  const shdIdx = shadows.findIndex((s) => s.monochrome_copy_data.id === cardId);
  if (shdIdx >= 0) {
    const shd = shadows[shdIdx];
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
    player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
    shadows[shdIdx] = {
      ...shd,
      monochrome_copy_data: { ...card, currentHp: maxHp, maxHp }
    };
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: "CORES",
      delta_amount: -cost,
      balance_after: player.cores,
      reason: `CARD_REPAIR:${cardId}`
    });
    return { ok: true, cost, restoredHp: maxHp - currentHp, player: toClientPlayerState(db, playerId) };
  }
  return { ok: false, status: 404, error: "Card not found in collection." };
}
function verifyBattleCardOwnership(db, playerId, _duel, cardId, opts) {
  const player = db.players[playerId];
  if (!player) {
    return { ok: false, cardId, reason: "NOT_OWNED", error: "Player account not found." };
  }
  const ownedNormal = (db.cards_inventory[playerId] ?? []).some((rec) => rec.card_id === cardId);
  const ownedShadow = (db.shadow_cards[playerId] ?? []).some(
    (shd) => shd.monochrome_copy_data.id === cardId
  );
  if (!ownedNormal && !ownedShadow) {
    return {
      ok: false,
      cardId,
      reason: "NOT_OWNED",
      error: `Card '${cardId}' is not owned by this player.`
    };
  }
  if (!opts?.allowUnequipped) {
    const equippedSet = new Set(
      (player.deck_slots ?? []).filter((id) => typeof id === "string" && id.length > 0)
    );
    if (!equippedSet.has(cardId)) {
      return {
        ok: false,
        cardId,
        reason: "NOT_EQUIPPED",
        error: `Card '${cardId}' is not equipped in your active deck.`
      };
    }
  }
  return { ok: true };
}
function verifySubmittedSlotOwnership(db, playerId, duel, slots, opts) {
  if (!slots || typeof slots !== "object") {
    return { ok: true };
  }
  for (const role of ["WARRIOR", "SENTINEL", "MAGE"]) {
    const cid = slots[role];
    if (!cid || typeof cid !== "string") continue;
    const check = verifyBattleCardOwnership(db, playerId, duel, cid, opts);
    if (!check.ok) {
      return check;
    }
  }
  return { ok: true };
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
  hydrateDbDefaults(db);
  const players = Object.values(db.players);
  const bannedCount = players.filter((p) => p.banned).length;
  const flaggedCount = players.filter((p) => p.flagged_review).length;
  const activeCards = Object.values(db.global_cards).filter((c) => c.active);
  const enabledEffects = Object.values(db.effect_registry).filter((e) => e.enabled);
  const activeScenarios = Object.values(db.scenarios).filter((s) => s.active);
  const allBots = Object.values(db.bots_registry ?? {});
  const activeBots = allBots.filter((b) => b.active).length;
  const queuedMatchmaking = Object.values(db.matchmaking_queue ?? {}).filter((e) => !e.matched_battle_id).length;
  return {
    totalPlayers: players.length,
    bannedPlayers: bannedCount,
    flaggedPlayers: flaggedCount,
    totalGlobalCards: Object.keys(db.global_cards).length,
    activeGlobalCards: activeCards.length,
    totalEffects: Object.keys(db.effect_registry).length,
    enabledEffects: enabledEffects.length,
    activeScenarios: activeScenarios.length,
    activeBots,
    totalBots: allBots.length,
    queuedMatchmaking,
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
  const effectivePayload = {
    ...rawPayload,
    adminOverride: rawPayload.adminOverride !== false
  };
  const res = validateAndBuildCard(effectivePayload, db.effect_registry, actor.adminId);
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
  res.card.existingCount = res.card.existingCount ?? 0;
  db.global_cards[res.card.id] = res.card;
  const attachedEff = res.card.effectId ? db.effect_registry[res.card.effectId] : void 0;
  const resolvedEff = resolveCardEffectInfo(
    { effectId: res.card.effectId, effectParams: res.card.effectParams },
    db.effect_registry
  );
  const supplyLabel = res.card.maxSupply ? `${res.card.existingCount ?? 0} / ${res.card.maxSupply}` : "Unlimited";
  let notifiedPlayers = 0;
  for (const player of Object.values(db.players)) {
    pushPlayerMailboxNotification(db, player.player_id, {
      category: "NEW_CARD",
      title: `New Card: ${res.card.name}`,
      message: `${res.card.rarity} ${res.card.classType} (${res.card.starTier}\u2605) added to Summon Packs! ATK ${res.card.atk} \xB7 DEF ${res.card.def} \xB7 HP ${res.card.hp}.`,
      details: `Supply: ${supplyLabel}${attachedEff ? ` \xB7 Effect: ${attachedEff.name}` : ""}`,
      cardPreview: {
        id: res.card.id,
        name: res.card.name,
        classType: res.card.classType,
        rarity: res.card.rarity,
        starTier: res.card.starTier,
        element: res.card.element,
        atk: res.card.atk,
        def: res.card.def,
        hp: res.card.hp ?? 10,
        special: res.card.special,
        effectName: resolvedEff.hasEffect ? resolvedEff.effectName : attachedEff?.name,
        effectSummary: resolvedEff.hasEffect ? resolvedEff.effectSummary : attachedEff?.description_template,
        artMotifKey: res.card.artMotifKey,
        visualColor: res.card.visualColor,
        mythicPenalty: res.card.mythicPenalty,
        existingCount: res.card.existingCount ?? 0,
        maxSupply: res.card.maxSupply ?? null
      }
    });
    notifiedPlayers += 1;
  }
  emitGlobalLiveFeed(
    db,
    "new_card_released",
    `New ${res.card.rarity} card released: ${res.card.name} (${res.card.starTier}\u2605)!`,
    { cardId: res.card.id, name: res.card.name, rarity: res.card.rarity, maxSupply: res.card.maxSupply ?? null }
  );
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "CREATE_CARD",
    target: res.card.id,
    payload: { ...rawPayload, notifiedPlayers },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 201,
    data: {
      card: res.card,
      totalCards: Object.keys(db.global_cards).length,
      notifiedPlayers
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
    element: updates.element !== void 0 ? updates.element : existing.element,
    atk: updates.atk ?? existing.atk,
    def: updates.def ?? existing.def,
    hp: updates.hp ?? existing.hp ?? getCardDisplayHp(existing),
    special: updates.special ?? existing.special,
    effectId: updates.effectId !== void 0 ? updates.effectId : existing.effectId,
    effectParams: updates.effectParams !== void 0 ? updates.effectParams : updates.effectId !== void 0 && updates.effectId !== existing.effectId ? void 0 : existing.effectParams,
    mythicPenalty: updates.mythicPenalty !== void 0 ? updates.mythicPenalty : existing.mythicPenalty,
    packWeight: updates.packWeight ?? existing.packWeight,
    maxUpgradeCap: updates.maxUpgradeCap ?? existing.maxUpgradeCap,
    burnValue: updates.burnValue ?? existing.burnValue,
    maxSupply: updates.maxSupply !== void 0 ? updates.maxSupply : existing.maxSupply,
    mintedCount: updates.mintedCount !== void 0 ? updates.mintedCount : existing.mintedCount,
    shadowExtractable: updates.shadowExtractable ?? existing.shadowExtractable,
    isStarter: updates.isStarter !== void 0 ? Boolean(updates.isStarter) : updates.starter !== void 0 ? Boolean(updates.starter) : existing.isStarter,
    artMotifKey: updates.artMotifKey ?? existing.artMotifKey,
    visualColor: updates.visualColor ?? existing.visualColor,
    existingCount: updates.existingCount !== void 0 ? updates.existingCount : existing.existingCount,
    adminOverride: updates.adminOverride !== false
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
  let syncedInstances = 0;
  for (const invList of Object.values(db.cards_inventory)) {
    for (const rec of invList) {
      if (rec.source_card_id === cardId || rec.card_id === cardId || rec.card_id.startsWith(`${cardId}-gift-`)) {
        const lvl = rec.level ?? 0;
        const baseHp = updatedCard.hp ?? getCardDisplayHp(updatedCard);
        rec.name = updatedCard.name;
        rec.rarity = updatedCard.rarity;
        rec.class = updatedCard.classType;
        rec.stats = {
          atk: updatedCard.atk + lvl,
          def: updatedCard.def + lvl,
          hp: baseHp + lvl,
          baseAtk: updatedCard.atk,
          baseDef: updatedCard.def,
          baseHp
        };
        rec.special = updatedCard.special;
        rec.star_tier = updatedCard.starTier;
        rec.element = updatedCard.element;
        rec.effect_id = updatedCard.effectId;
        if (updatedCard.effectParams && Object.keys(updatedCard.effectParams).length > 0) {
          rec.effect_params = { ...updatedCard.effectParams };
        } else {
          delete rec.effect_params;
        }
        rec.source_card_id = updatedCard.id;
        rec.art_motif_key = updatedCard.artMotifKey;
        rec.visual_color = updatedCard.visualColor;
        rec.mythic_penalty = updatedCard.mythicPenalty;
        rec.penalty_tag = updatedCard.penaltyTag;
        rec.max_upgrade_cap = updatedCard.maxUpgradeCap;
        rec.burn_value = updatedCard.burnValue;
        rec.shadow_extractable = updatedCard.shadowExtractable;
        syncedInstances += 1;
      }
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "EDIT_CARD",
    target: cardId,
    payload: { ...updates, syncedInstances },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { card: updatedCard, syncedInstances } };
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
  return {
    ok: true,
    status: 200,
    data: {
      packConfig: db.pack_config,
      ...res.warnings && res.warnings.length > 0 ? { warnings: res.warnings } : {}
    }
  };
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
  const rp = payload.rp !== void 0 ? Math.round(Number(payload.rp)) : 0;
  if (!Number.isFinite(cores) || cores < 0 || cores > 5e4 || !Number.isFinite(rp) || rp < 0 || rp > 5e3) {
    const err = "Gift quantities out of bounds (cores 0..50000, rp 0..5000).";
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
  if (rp > 0) {
    player.rp += rp;
    player.rank = getRankForRp(player.rp, player.ascension_status === "ASCENDED");
    player.peak_rp = Math.max(player.peak_rp, player.rp);
    if (getRankOrderIndex(player.rank) > getRankOrderIndex(player.peak_rank)) {
      player.peak_rank = player.rank;
    }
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
    const curExisting = typeof template.existingCount === "number" ? template.existingCount : template.mintedCount ?? 0;
    const nextSerial = (template.mintedCount ?? 0) + 1;
    const nextExisting = curExisting + 1;
    template.mintedCount = nextSerial;
    template.existingCount = nextExisting;
    template.updated_at = (/* @__PURE__ */ new Date()).toISOString();
    const newCard = {
      ...template,
      id: `${template.id}-gift-${crypto4.randomBytes(3).toString("hex")}`,
      sourceCardId: template.id,
      serialNumber: nextSerial,
      existingCount: nextExisting,
      maxSupply: template.maxSupply ?? null,
      equipped: false
    };
    const inv = db.cards_inventory[player.player_id] ?? [];
    inv.push(shadowCardToInventoryRecord(player.player_id, newCard));
    db.cards_inventory[player.player_id] = inv;
    granted.cardId = newCard.id;
    granted.cardName = newCard.name;
    granted.serialNumber = nextSerial;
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
    const err = "Specify at least one gift item (cores, rp, cardId, or shadowCardId).";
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
  const giftParts = [];
  if (granted.cores) giftParts.push(`+${String(granted.cores)} Cores`);
  if (granted.rp) giftParts.push(`+${String(granted.rp)} RP`);
  if (granted.cardName) giftParts.push(`Card: ${String(granted.cardName)}`);
  if (granted.shadowCardName) giftParts.push(`Shadow: ${String(granted.shadowCardName)}`);
  pushPlayerMailboxNotification(db, player.player_id, {
    category: "GIFT",
    title: "Commander Gift Received",
    message: giftParts.join(" \xB7 "),
    ...payload.reason ? { details: payload.reason.slice(0, 120) } : {}
  });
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
  pushPlayerMailboxNotification(db, player.player_id, {
    category: "RANK",
    title: "Pantheon Ascension Granted",
    message: `Promoted to ASCENDED (${divineRank}) with ${player.rp} RP.`
  });
  emitGlobalLiveFeed(
    db,
    "god_promoted",
    `${player.username} ascended to the Pantheon as ${divineRank}!`,
    { playerId: player.player_id, divineRank, rp: player.rp }
  );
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
  db.matchmaking_queue = fresh.matchmaking_queue;
  db.player_mailboxes = fresh.player_mailboxes;
  db.bots_registry = fresh.bots_registry;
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
  const effectiveItem = getEffectiveStoreCatalog(db).find((it) => it.id === payload.itemId);
  const item = STORE_CATALOG.find((it) => it.id === payload.itemId) ?? (effectiveItem ? { id: effectiveItem.id, title: effectiveItem.title } : void 0);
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
  const effectiveItem = getEffectiveStoreCatalog(db).find((it) => it.id === payload.itemId);
  const item = STORE_CATALOG.find((it) => it.id === payload.itemId) ?? (effectiveItem ? { id: effectiveItem.id, title: effectiveItem.title } : void 0);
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
    applyStoreUnlockToPlayerRecord(db, playerId, item.id, { gifted: true });
    unlockedDirectly = true;
  }
  if (playerId && db.players[playerId]) {
    pushPlayerMailboxNotification(db, playerId, {
      category: "STORE",
      title: `Store Gift: ${item.title}`,
      message: unlockedDirectly ? `${item.title} was gifted & unlocked directly in your Vault.` : `${item.title} is now FREE FOR YOU in the Telegram Stars Store.`
    });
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
function adminGetPlayersPage(db, page = 1, pageSize = 8) {
  const all = Object.values(db.players).sort(
    (a, b) => b.rp - a.rp || a.username.localeCompare(b.username)
  );
  const safeSize = Math.max(1, Math.min(25, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalPlayers: all.length,
    players: all.slice(start, start + safeSize)
  };
}
function adminAdjustPlayerResources(db, actor, payload) {
  const tgId = String(payload.telegramId ?? "").trim();
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "ADJUST_PLAYER_RESOURCES",
      target: tgId,
      payload,
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const coresDelta = payload.coresDelta !== void 0 ? Math.round(Number(payload.coresDelta)) : payload.cores !== void 0 ? Math.round(Number(payload.cores)) : 0;
  const rpDelta = payload.rpDelta !== void 0 ? Math.round(Number(payload.rpDelta)) : payload.rp !== void 0 ? Math.round(Number(payload.rp)) : 0;
  const starsDelta = payload.starsDelta !== void 0 ? Math.round(Number(payload.starsDelta)) : 0;
  if (!Number.isFinite(coresDelta) || Math.abs(coresDelta) > 5e4 || !Number.isFinite(rpDelta) || Math.abs(rpDelta) > 1e4) {
    const err = "Adjustment deltas out of bounds.";
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "ADJUST_PLAYER_RESOURCES",
      target: tgId,
      payload,
      ip: actor.ip,
      result: "REJECTED",
      details: err
    });
    return { ok: false, status: 400, error: err };
  }
  const reason = `ADMIN_ADJUST:${actor.adminId}${payload.reason ? `:${payload.reason.slice(0, 40)}` : ""}`;
  const parts = [];
  if (coresDelta !== 0) {
    const nextCores = Math.max(0, player.cores + coresDelta);
    const actualDelta = nextCores - player.cores;
    player.cores = nextCores;
    if (actualDelta !== 0) {
      appendLedgerEntry(db, {
        player_id: player.player_id,
        delta_type: "CORES",
        delta_amount: actualDelta,
        balance_after: player.cores,
        reason
      });
      parts.push(`Cores ${actualDelta >= 0 ? "+" : ""}${actualDelta}`);
    }
  }
  if (rpDelta !== 0) {
    const nextRp = Math.max(0, player.rp + rpDelta);
    const actualDelta = nextRp - player.rp;
    player.rp = nextRp;
    player.rank = getRankForRp(player.rp, player.ascension_status === "ASCENDED");
    player.peak_rp = Math.max(player.peak_rp, player.rp);
    if (getRankOrderIndex(player.rank) > getRankOrderIndex(player.peak_rank)) {
      player.peak_rank = player.rank;
    }
    if (actualDelta !== 0) {
      appendLedgerEntry(db, {
        player_id: player.player_id,
        delta_type: "RP",
        delta_amount: actualDelta,
        balance_after: player.rp,
        reason
      });
      parts.push(`RP ${actualDelta >= 0 ? "+" : ""}${actualDelta}`);
    }
    upsertPlayerLeaderboardEntry(db, player);
  }
  if (starsDelta !== 0) {
    parts.push(`Stars Bonus ${starsDelta >= 0 ? "+" : ""}${starsDelta}`);
  }
  player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  pushPlayerMailboxNotification(db, player.player_id, {
    category: "ADJUSTMENT",
    title: "Account Resources Adjusted",
    message: parts.length > 0 ? parts.join(" \xB7 ") : "Commander verified your account ledger.",
    ...payload.reason ? { details: payload.reason.slice(0, 120) } : {}
  });
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "ADJUST_PLAYER_RESOURCES",
    target: tgId,
    payload: { coresDelta, rpDelta, starsDelta },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: {
      playerId: player.player_id,
      telegramId: tgId,
      cores: player.cores,
      rp: player.rp
    }
  };
}
function adminFlagPlayer(db, actor, telegramId, flagged, reason) {
  const tgId = telegramId.trim();
  const player = findPlayerByTelegramId(db, tgId);
  if (!player) {
    const err = `Player '${tgId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "FLAG_PLAYER",
      target: tgId,
      payload: { flagged, reason },
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  player.flagged_review = Boolean(flagged);
  player.flag_reason = flagged ? (reason?.trim() || "Admin manual review").slice(0, 160) : null;
  player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "FLAG_PLAYER",
    target: tgId,
    payload: { flagged: player.flagged_review, reason: player.flag_reason },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: {
      telegramId: tgId,
      flagged: player.flagged_review,
      reason: player.flag_reason
    }
  };
}
function adminResetPlayerSeasonRank(db, actor, telegramId, confirmationPhrase) {
  const tgId = telegramId.trim();
  const expected = `CONFIRM RESET RANK ${tgId}`;
  if (confirmationPhrase.trim() !== expected) {
    const err = `Confirmation required. Provide exact phrase: "${expected}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "RESET_PLAYER_RANK",
      target: tgId,
      payload: { confirmationPhrase },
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
      action: "RESET_PLAYER_RANK",
      target: tgId,
      payload: {},
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const rpDelta = -player.rp;
  player.rp = 0;
  player.rank = "E";
  player.streak = 0;
  player.ascension_status = "NONE";
  player.ascension_eligible = false;
  player.divine_rank = null;
  player.last_duel_result = "Season Rank reset to E-Rank (0 RP) by Commander.";
  player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  if (rpDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: player.player_id,
      delta_type: "RP",
      delta_amount: rpDelta,
      balance_after: 0,
      reason: `ADMIN_RESET_RANK:${actor.adminId}`
    });
  }
  upsertPlayerLeaderboardEntry(db, player);
  pushPlayerMailboxNotification(db, player.player_id, {
    category: "RANK",
    title: "Season Rank Reset",
    message: "Your season rank has been reset to E-Rank (0 RP)."
  });
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "RESET_PLAYER_RANK",
    target: tgId,
    payload: { rpDelta },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { telegramId: tgId, rank: player.rank, rp: player.rp } };
}
function adminWipePlayer(db, actor, telegramId, confirmationPhrase, secondConfirmationPhrase) {
  const tgId = telegramId.trim();
  const expected = `CONFIRM WIPE ${tgId}`;
  if (confirmationPhrase.trim() !== expected || secondConfirmationPhrase.trim() !== expected) {
    const err = `Double confirmation required. Provide exact phrase "${expected}".`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "WIPE_PLAYER",
      target: tgId,
      payload: { confirmationPhrase, secondConfirmationPhrase },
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
      action: "WIPE_PLAYER",
      target: tgId,
      payload: {},
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const pid = player.player_id;
  delete db.players[pid];
  delete db.telegramIndex[tgId];
  delete db.cards_inventory[pid];
  delete db.shadow_cards[pid];
  if (db.matchmaking_queue) delete db.matchmaking_queue[pid];
  if (db.player_mailboxes) delete db.player_mailboxes[pid];
  for (const [k, entry] of Object.entries(db.leaderboard_season)) {
    if (entry.player_id === pid) {
      delete db.leaderboard_season[k];
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "WIPE_PLAYER",
    target: tgId,
    payload: { playerId: pid },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { telegramId: tgId, playerId: pid, wiped: true } };
}
function adminGetCardInstances(db, cardId) {
  const instances = [];
  for (const [pid, inv] of Object.entries(db.cards_inventory)) {
    const player = db.players[pid];
    for (const rec of inv) {
      if (rec.source_card_id === cardId || rec.card_id === cardId || rec.card_id.startsWith(`${cardId}-gift-`)) {
        instances.push({
          card_id: rec.card_id,
          player_id: pid,
          telegram_id: player?.telegram_id ?? "unknown",
          username: player?.username ?? "Unknown",
          level: rec.level ?? 0,
          equipped: Boolean(rec.equipped),
          isShadow: false
        });
      }
    }
  }
  for (const [pid, shadows] of Object.entries(db.shadow_cards)) {
    const player = db.players[pid];
    for (const sh of shadows) {
      if (sh.original_card_id === cardId) {
        instances.push({
          card_id: sh.monochrome_copy_data.id,
          player_id: pid,
          telegram_id: player?.telegram_id ?? "unknown",
          username: player?.username ?? "Unknown",
          level: sh.monochrome_copy_data.upgradeLevel ?? 0,
          equipped: Boolean(sh.monochrome_copy_data.equipped),
          isShadow: true
        });
      }
    }
  }
  return { cardId, instances };
}
function adminGetAuditLogsPage(db, page = 1, pageSize = 8, filters) {
  let all = [...db.admin_audit_logs].reverse();
  const adminFilter = filters?.adminId?.trim().toLowerCase();
  const actionFilter = filters?.action?.trim().toLowerCase();
  const targetFilter = filters?.target?.trim().toLowerCase();
  if (adminFilter) {
    all = all.filter((l) => l.admin_id.toLowerCase().includes(adminFilter));
  }
  if (actionFilter) {
    all = all.filter((l) => l.action.toLowerCase().includes(actionFilter));
  }
  if (targetFilter) {
    all = all.filter((l) => l.target.toLowerCase().includes(targetFilter));
  }
  const safeSize = Math.max(1, Math.min(50, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalLogs: all.length,
    logs: all.slice(start, start + safeSize)
  };
}
var VALID_EFFECT_TYPES = /* @__PURE__ */ new Set(["HEALING", "BOOSTER", "STANCE_SWAP", "STANCE_NERF"]);
var VALID_ORIGIN_TYPES = /* @__PURE__ */ new Set(["NORMAL", "SPECIAL"]);
var VALID_CATEGORIES = /* @__PURE__ */ new Set(["shadow", "oracle", "combat", "utility"]);
var VALID_SCOPES = /* @__PURE__ */ new Set([
  "SELF",
  "WARRIOR",
  "SENTINEL",
  "MAGE",
  "WARRIOR_SENTINEL",
  "ALL",
  "ENEMY_WARRIOR",
  "ENEMY_SENTINEL",
  "ENEMY_MAGE",
  "ENEMY_ALL"
]);
var VALID_STATS = /* @__PURE__ */ new Set(["ATK", "DEF", "HP"]);
var VALID_DURATIONS = /* @__PURE__ */ new Set(["PHASE", "DUEL"]);
var VALID_FREQUENCIES = /* @__PURE__ */ new Set(["ONCE_PER_DUEL", "ONCE_PER_PHASE"]);
var VALID_TRIGGERS = /* @__PURE__ */ new Set([
  "PHASE_1_AUTO_CLASH",
  "PHASE_2_FLEX",
  "POST_CLASH",
  "ON_CORE_DAMAGE"
]);
var VALID_ICON_KEYS = new Set(SKILL_ICON_MOTIFS.map((m) => m.key));
function ensureSkillRegistry(db) {
  if (!db.skill_registry || typeof db.skill_registry !== "object") {
    db.skill_registry = {};
  }
  return db.skill_registry;
}
function slugifySkillId(name) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28);
  return base || `skill-${crypto4.randomBytes(2).toString("hex")}`;
}
function countSkillOwners(db, skillId) {
  let count = 0;
  for (const p of Object.values(db.players)) {
    if ((p.owned_skill_ids ?? []).includes(skillId) || (p.equipped_skill_ids ?? []).includes(skillId)) {
      count += 1;
    }
  }
  return count;
}
function validateSkillInput(raw, existing) {
  const name = String(raw.name ?? existing?.name ?? "").trim().slice(0, 40);
  if (name.length < 2) {
    return { ok: false, error: "Skill name must be at least 2 characters." };
  }
  const adminOverride = raw.adminOverride === true;
  const originRaw = String(raw.type ?? existing?.type ?? "NORMAL").toUpperCase();
  const type = VALID_ORIGIN_TYPES.has(originRaw) ? originRaw : "NORMAL";
  const effectRaw = String(raw.effect_type ?? existing?.effect_type ?? "HEALING").toUpperCase();
  if (!VALID_EFFECT_TYPES.has(effectRaw)) {
    return { ok: false, error: `Invalid effect_type '${effectRaw}'.` };
  }
  const catRaw = String(raw.category ?? existing?.category ?? (effectRaw === "HEALING" ? "oracle" : effectRaw === "BOOSTER" ? "combat" : "shadow")).toLowerCase();
  const category = VALID_CATEGORIES.has(catRaw) ? catRaw : "utility";
  const rawTargetCount = Number(raw.target_count ?? existing?.target_count ?? 1);
  if (!Number.isInteger(rawTargetCount) || rawTargetCount < 1 || rawTargetCount > 3) {
    return { ok: false, error: "target_count must be an integer between 1 and 3." };
  }
  const scopeRaw = String(raw.target_scope ?? existing?.target_scope ?? "ALL").toUpperCase();
  const target_scope = VALID_SCOPES.has(scopeRaw) ? scopeRaw : "ALL";
  const trigRaw = String(raw.trigger_phase ?? existing?.trigger_phase ?? "PHASE_2_FLEX").toUpperCase();
  const trigger_phase = VALID_TRIGGERS.has(trigRaw) ? trigRaw : "PHASE_2_FLEX";
  const freqRaw = String(raw.frequency ?? existing?.frequency ?? "ONCE_PER_DUEL").toUpperCase();
  const frequency = VALID_FREQUENCIES.has(freqRaw) ? freqRaw : "ONCE_PER_DUEL";
  const defaultCooldown = effectRaw === "STANCE_SWAP" ? 7200 : effectRaw === "STANCE_NERF" ? 1800 : 0;
  const rawCooldown = Number(raw.cooldown_seconds ?? existing?.cooldown_seconds ?? defaultCooldown);
  if (!Number.isFinite(rawCooldown) || rawCooldown < 0 || !adminOverride && rawCooldown > 86400) {
    return { ok: false, error: "cooldown_seconds must be between 0 and 86400 (24h)." };
  }
  const cooldown_seconds = Math.round(rawCooldown);
  const defaultIconForEffect = (ef) => ef === "HEALING" ? "heal-chalice" : ef === "BOOSTER" ? "boost-chevron" : ef === "STANCE_SWAP" ? "swap-twin-arrows" : "nerf-shard";
  const rawIcon = String(raw.icon_key ?? existing?.icon_key ?? defaultIconForEffect(effectRaw));
  const icon_key = VALID_ICON_KEYS.has(rawIcon) ? rawIcon : defaultIconForEffect(effectRaw);
  let heal_per_card = existing?.heal_per_card;
  let core_heal = existing?.core_heal;
  let player_hp_heal = existing?.player_hp_heal ?? existing?.core_heal;
  let player_hp_damage = existing?.player_hp_damage;
  let card_damage = existing?.card_damage;
  let atk_boost = existing?.atk_boost;
  let atk_reduce = existing?.atk_reduce;
  let def_boost = existing?.def_boost;
  let def_reduce = existing?.def_reduce;
  let drain_atk = existing?.drain_atk;
  let steal_def = existing?.steal_def;
  let pierce_pct = existing?.pierce_pct;
  let stat_type = existing?.stat_type;
  let boost_amount = existing?.boost_amount;
  let duration = existing?.duration;
  let reduction_amount = existing?.reduction_amount;
  const parseNonNegInt = (v, fallback) => {
    const n = Number(v ?? fallback);
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(Math.round(n))) return null;
    return Math.round(n);
  };
  if (effectRaw === "HEALING") {
    const h = Number(raw.heal_per_card ?? raw.heal_amount ?? existing?.heal_per_card ?? 3);
    if (!Number.isFinite(h) || h < 0 || !adminOverride && h > 20) {
      return { ok: false, error: "heal_per_card must be between 0 and 20." };
    }
    const ch = Number(raw.player_hp_heal ?? raw.core_heal ?? existing?.player_hp_heal ?? existing?.core_heal ?? 0);
    if (!Number.isFinite(ch) || ch < 0 || !adminOverride && ch > 12) {
      return { ok: false, error: "Player HP (Vessel) heal must be between 0 and 12." };
    }
    const pd = Number(raw.player_hp_damage ?? existing?.player_hp_damage ?? 0);
    if (!Number.isFinite(pd) || pd < 0 || !adminOverride && pd > 12) {
      return { ok: false, error: "Player HP (Vessel) damage must be between 0 and 12." };
    }
    heal_per_card = Math.round(h);
    core_heal = Math.round(ch);
    player_hp_heal = Math.round(ch);
    if (pd > 0) player_hp_damage = Math.round(pd);
  } else if (effectRaw === "BOOSTER") {
    const st = String(raw.stat_type ?? existing?.stat_type ?? "ATK").toUpperCase();
    if (!VALID_STATS.has(st)) {
      return { ok: false, error: "stat_type must be ATK, DEF, or HP." };
    }
    const atkB = parseNonNegInt(raw.atk_boost, existing?.atk_boost ?? (st === "ATK" ? Number(raw.boost_amount ?? 2) : 0));
    const defB = parseNonNegInt(raw.def_boost, existing?.def_boost ?? (st === "DEF" ? Number(raw.boost_amount ?? 2) : 0));
    const ba = Number(raw.boost_amount ?? existing?.boost_amount ?? Math.max(atkB ?? 0, defB ?? 0, 2));
    if (!Number.isFinite(ba) || ba < 1 || !adminOverride && ba > 10) {
      return { ok: false, error: "boost_amount must be between 1 and 10." };
    }
    const cHeal = parseNonNegInt(raw.heal_per_card, existing?.heal_per_card ?? 0) ?? 0;
    const pHeal = parseNonNegInt(raw.player_hp_heal ?? raw.core_heal, existing?.player_hp_heal ?? 0) ?? 0;
    const pierce = parseNonNegInt(raw.pierce_pct, existing?.pierce_pct ?? 0) ?? 0;
    const dur = String(raw.duration ?? existing?.duration ?? "PHASE").toUpperCase();
    stat_type = st;
    boost_amount = Math.round(ba);
    if (atkB && atkB > 0) atk_boost = atkB;
    if (defB && defB > 0) def_boost = defB;
    if (cHeal > 0) heal_per_card = cHeal;
    if (pHeal > 0) {
      core_heal = pHeal;
      player_hp_heal = pHeal;
    }
    if (pierce > 0) pierce_pct = Math.min(adminOverride ? 100 : 75, pierce);
    duration = VALID_DURATIONS.has(dur) ? dur : "PHASE";
  } else if (effectRaw === "STANCE_NERF") {
    const st = String(raw.stat_type ?? existing?.stat_type ?? "DEF").toUpperCase();
    if (!VALID_STATS.has(st)) {
      return { ok: false, error: "stat_type must be ATK, DEF, or HP." };
    }
    const atkR = parseNonNegInt(raw.atk_reduce, existing?.atk_reduce ?? (st === "ATK" ? Number(raw.reduction_amount ?? 2) : 0)) ?? 0;
    const defR = parseNonNegInt(raw.def_reduce, existing?.def_reduce ?? (st === "DEF" ? Number(raw.reduction_amount ?? 2) : 0)) ?? 0;
    const cDmg = parseNonNegInt(raw.card_damage, existing?.card_damage ?? (st === "HP" ? Number(raw.reduction_amount ?? 2) : 0)) ?? 0;
    const pDmg = parseNonNegInt(raw.player_hp_damage, existing?.player_hp_damage ?? 0) ?? 0;
    const dAtk = parseNonNegInt(raw.drain_atk, existing?.drain_atk ?? 0) ?? 0;
    const sDef = parseNonNegInt(raw.steal_def, existing?.steal_def ?? 0) ?? 0;
    const ra = Number(raw.reduction_amount ?? existing?.reduction_amount ?? Math.max(atkR, defR, cDmg, 2));
    if (!Number.isFinite(ra) || ra < 1 || !adminOverride && ra > 10) {
      return { ok: false, error: "reduction_amount must be between 1 and 10." };
    }
    const dur = String(raw.duration ?? existing?.duration ?? "PHASE").toUpperCase();
    stat_type = st;
    reduction_amount = Math.round(ra);
    if (atkR > 0) atk_reduce = atkR;
    if (defR > 0) def_reduce = defR;
    if (cDmg > 0) card_damage = cDmg;
    if (pDmg > 0) player_hp_damage = pDmg;
    if (dAtk > 0) drain_atk = dAtk;
    if (sDef > 0) steal_def = sDef;
    duration = VALID_DURATIONS.has(dur) ? dur : "PHASE";
  }
  let unlock_source = existing?.unlock_source ?? (type === "NORMAL" ? { kind: "RANK", rank: "E" } : { kind: "ADMIN_GIFT" });
  if (raw.unlock_source && typeof raw.unlock_source === "object") {
    const us = raw.unlock_source;
    const kindRaw = String(us.kind ?? "RANK").toUpperCase();
    if (kindRaw === "RANK" || kindRaw === "QUEST" || kindRaw === "SCENARIO" || kindRaw === "ADMIN_GIFT") {
      const rankCandidate = String(us.rank ?? "E").toUpperCase();
      unlock_source = {
        kind: kindRaw,
        ...kindRaw === "RANK" ? { rank: RANK_TIERS.some((r) => r.rank === rankCandidate) ? rankCandidate : "E" } : {},
        ...typeof us.refId === "string" && us.refId.trim() ? { refId: us.refId.trim().slice(0, 48) } : {}
      };
    }
  }
  const skill_id = existing?.skill_id ?? (typeof raw.skill_id === "string" && /^[a-z0-9_-]{2,40}$/.test(raw.skill_id.trim()) ? raw.skill_id.trim() : slugifySkillId(name));
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const baseSkill = {
    skill_id,
    name,
    type,
    effect_type: effectRaw,
    category,
    rarity: existing?.rarity ?? (type === "SPECIAL" ? "LEGENDARY" : "RARE"),
    icon_key,
    target_count: rawTargetCount,
    target_scope,
    trigger_phase,
    frequency,
    duration: duration ?? "PHASE",
    cooldown_seconds,
    ...effectRaw === "HEALING" ? {
      heal_per_card,
      core_heal,
      player_hp_heal,
      ...player_hp_damage ? { player_hp_damage } : {}
    } : {},
    ...effectRaw === "BOOSTER" ? {
      stat_type,
      boost_amount,
      ...atk_boost ? { atk_boost } : {},
      ...def_boost ? { def_boost } : {},
      ...heal_per_card ? { heal_per_card } : {},
      ...player_hp_heal ? { core_heal: player_hp_heal, player_hp_heal } : {},
      ...pierce_pct ? { pierce_pct } : {},
      duration: duration ?? "PHASE"
    } : {},
    ...effectRaw === "STANCE_NERF" ? {
      stat_type,
      reduction_amount,
      ...atk_reduce ? { atk_reduce } : {},
      ...def_reduce ? { def_reduce } : {},
      ...card_damage ? { card_damage } : {},
      ...player_hp_damage ? { player_hp_damage } : {},
      ...drain_atk ? { drain_atk } : {},
      ...steal_def ? { steal_def } : {},
      duration: duration ?? "PHASE"
    } : {},
    unlock_source,
    maxLevel: existing?.maxLevel ?? 5,
    baseCost: existing?.baseCost ?? 10,
    shortDesc: "",
    active: raw.active !== void 0 ? Boolean(raw.active) : existing?.active ?? true,
    created_by: existing?.created_by,
    created_at: existing?.created_at ?? nowIso,
    updated_at: nowIso
  };
  baseSkill.shortDesc = typeof raw.shortDesc === "string" && raw.shortDesc.trim().length > 0 ? raw.shortDesc.trim().slice(0, 100) : getSkillEffectSummary(baseSkill);
  return { ok: true, skill: baseSkill };
}
function adminGetSkillsPage(db, page = 1, pageSize = 6) {
  const registry = ensureSkillRegistry(db);
  const all = Object.values(registry).sort((a, b) => {
    if (a.type !== b.type) return a.type === "NORMAL" ? -1 : 1;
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
    totalSkills: all.length,
    skills: all.slice(start, start + safeSize).map((s) => ({
      ...s,
      ownerCount: countSkillOwners(db, s.skill_id)
    }))
  };
}
function adminCreateSkill(db, actor, rawPayload) {
  const registry = ensureSkillRegistry(db);
  const res = validateSkillInput(rawPayload);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "CREATE_SKILL",
      target: String(rawPayload.name ?? "unknown"),
      payload: rawPayload,
      ip: actor.ip,
      result: "REJECTED",
      details: res.error
    });
    return { ok: false, status: 400, error: res.error };
  }
  let skillId = res.skill.skill_id;
  if (registry[skillId]) {
    skillId = `${skillId.slice(0, 32)}-${crypto4.randomBytes(2).toString("hex")}`;
  }
  const saved = {
    ...res.skill,
    skill_id: skillId,
    created_by: actor.adminId
  };
  registry[skillId] = saved;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "CREATE_SKILL",
    target: skillId,
    payload: rawPayload,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 201,
    data: { skill: saved, totalSkills: Object.keys(registry).length }
  };
}
function adminEditSkill(db, actor, skillId, patch) {
  const registry = ensureSkillRegistry(db);
  const existing = registry[skillId];
  if (!existing) {
    return { ok: false, status: 404, error: `Skill '${skillId}' not found.` };
  }
  const res = validateSkillInput({ ...patch, skill_id: existing.skill_id }, existing);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "EDIT_SKILL",
      target: skillId,
      payload: patch,
      ip: actor.ip,
      result: "REJECTED",
      details: res.error
    });
    return { ok: false, status: 400, error: res.error };
  }
  registry[skillId] = res.skill;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "EDIT_SKILL",
    target: skillId,
    payload: patch,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { skill: res.skill } };
}
function adminToggleSkill(db, actor, skillId, active) {
  const registry = ensureSkillRegistry(db);
  const existing = registry[skillId];
  if (!existing) {
    return { ok: false, status: 404, error: `Skill '${skillId}' not found.` };
  }
  const nextActive = active !== void 0 ? active : existing.active === false;
  existing.active = nextActive;
  existing.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "TOGGLE_SKILL",
    target: skillId,
    payload: { active: nextActive },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { skill: existing } };
}
function adminDeleteSkill(db, actor, skillId, force = false) {
  const registry = ensureSkillRegistry(db);
  const existing = registry[skillId];
  if (!existing) {
    return { ok: false, status: 404, error: `Skill '${skillId}' not found.` };
  }
  const ownerCount = countSkillOwners(db, skillId);
  if (ownerCount > 0 && !force) {
    return {
      ok: false,
      status: 409,
      error: `Warning: ${ownerCount} player(s) own or have '${existing.name}' equipped. Pass force=true to delete.`,
      data: { skillId, deleted: false, ownerCount, warning: "PLAYERS_OWN_SKILL" }
    };
  }
  delete registry[skillId];
  if (force && ownerCount > 0) {
    for (const p of Object.values(db.players)) {
      if (Array.isArray(p.owned_skill_ids)) {
        p.owned_skill_ids = p.owned_skill_ids.filter((id) => id !== skillId);
      }
      if (Array.isArray(p.equipped_skill_ids)) {
        p.equipped_skill_ids = p.equipped_skill_ids.filter((id) => id !== skillId);
      }
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_SKILL",
    target: skillId,
    payload: { force, ownerCount },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { skillId, deleted: true, ownerCount } };
}
function adminGiftSkillToPlayer(db, actor, payload) {
  const registry = ensureSkillRegistry(db);
  const skill = registry[payload.skillId];
  if (!skill) {
    return { ok: false, status: 404, error: `Skill '${payload.skillId}' not found.` };
  }
  const player = findPlayerByTelegramId(db, payload.telegramId);
  if (!player) {
    return { ok: false, status: 404, error: `Player '${payload.telegramId}' not found.` };
  }
  const owned = new Set(player.owned_skill_ids ?? []);
  owned.add(skill.skill_id);
  player.owned_skill_ids = Array.from(owned);
  if (player.skill_levels[skill.skill_id] === void 0) {
    player.skill_levels[skill.skill_id] = 1;
  }
  if (payload.adminOverride && skill.unlock_source?.kind === "RANK" && skill.unlock_source.rank) {
    player.rank_skill_choices = {
      ...player.rank_skill_choices ?? {},
      [skill.unlock_source.rank]: skill.skill_id
    };
  }
  player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  pushPlayerMailboxNotification(db, player.player_id, {
    category: "GIFT",
    title: "Passive Skill Gifted",
    message: `Unlocked ${skill.name} \u2014 ${getSkillEffectSummary(skill)}`,
    details: `Source: Admin Gift (${skill.type})`
  });
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "GIFT_SKILL",
    target: `${player.telegram_id}:${skill.skill_id}`,
    payload,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { telegramId: player.telegram_id, skillId: skill.skill_id, skillName: skill.name }
  };
}
function adminGetBotsPage(db, page = 1, pageSize = 8) {
  hydrateDbDefaults(db);
  const all = Object.values(db.bots_registry).sort(
    (a, b) => getRankOrderIndex(a.rank) - getRankOrderIndex(b.rank) || a.name.localeCompare(b.name)
  );
  const safeSize = Math.max(1, Math.min(25, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalBots: all.length,
    bots: all.slice(start, start + safeSize)
  };
}
function normalizeBotDifficulty(raw) {
  const upper = String(raw ?? "MEDIUM").trim().toUpperCase();
  if (upper === "NORMAL") return "MEDIUM";
  if (upper === "EASY" || upper === "MEDIUM" || upper === "HARD" || upper === "ELITE") {
    return upper;
  }
  return null;
}
function adminCreateBot(db, actor, payload) {
  hydrateDbDefaults(db);
  const name = String(payload.name ?? "").trim();
  if (name.length < 2 || name.length > 40) {
    return { ok: false, status: 400, error: "Bot name must be 2..40 characters." };
  }
  const rank = String(payload.rank ?? "E").trim().toUpperCase();
  if (!RANK_TIERS.some((r) => r.rank === rank)) {
    return { ok: false, status: 400, error: `Invalid bot rank '${rank}'.` };
  }
  const difficulty = normalizeBotDifficulty(payload.difficulty);
  if (!difficulty) {
    return { ok: false, status: 400, error: "Invalid bot difficulty (EASY, MEDIUM, HARD, ELITE)." };
  }
  let deckCardIds = Array.isArray(payload.deckCardIds) ? payload.deckCardIds.map(String).filter((id) => Boolean(db.global_cards[id])) : [];
  if (deckCardIds.length === 0) {
    const activeCards = Object.values(db.global_cards).filter((c) => c.active);
    const ordered = rank === "E" ? [...activeCards].sort((a, b) => a.atk - b.atk) : [...activeCards].sort((a, b) => b.atk + b.def - (a.atk + a.def));
    deckCardIds = ordered.slice(0, 5).map((c) => c.id);
  }
  const rp = payload.rp !== void 0 && Number.isFinite(Number(payload.rp)) ? Math.max(0, Math.round(Number(payload.rp))) : (RANK_TIERS.find((r) => r.rank === rank)?.minRp ?? 100) + 50;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 20) || "bot";
  const botId = typeof payload.bot_id === "string" && payload.bot_id.trim() ? payload.bot_id.trim() : `bot-${slug}-${crypto4.randomBytes(2).toString("hex")}`;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const bot = {
    bot_id: botId,
    name,
    rank,
    difficulty,
    rp,
    wins: Math.max(0, Math.round(Number(payload.wins ?? 0))),
    losses: Math.max(0, Math.round(Number(payload.losses ?? 0))),
    deckCardIds: deckCardIds.slice(0, 5),
    active: payload.active !== void 0 ? Boolean(payload.active) : true,
    created_at: nowIso,
    updated_at: nowIso
  };
  db.bots_registry[botId] = bot;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "CREATE_BOT",
    target: botId,
    payload: { name, rank, difficulty, rp },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 201, data: { bot } };
}
function adminEditBot(db, actor, botId, updates) {
  hydrateDbDefaults(db);
  const bot = db.bots_registry[botId];
  if (!bot) {
    return { ok: false, status: 404, error: `Bot '${botId}' not found.` };
  }
  if (updates.name !== void 0) {
    const clean = String(updates.name).trim();
    if (clean.length < 2 || clean.length > 40) {
      return { ok: false, status: 400, error: "Bot name must be 2..40 characters." };
    }
    bot.name = clean;
  }
  if (updates.rank !== void 0) {
    const rank = String(updates.rank).trim().toUpperCase();
    if (!RANK_TIERS.some((r) => r.rank === rank)) {
      return { ok: false, status: 400, error: `Invalid bot rank '${rank}'.` };
    }
    bot.rank = rank;
  }
  if (updates.difficulty !== void 0) {
    const diff = normalizeBotDifficulty(updates.difficulty);
    if (!diff) {
      return { ok: false, status: 400, error: "Invalid bot difficulty." };
    }
    bot.difficulty = diff;
  }
  if (updates.rp !== void 0 && Number.isFinite(Number(updates.rp))) {
    bot.rp = Math.max(0, Math.round(Number(updates.rp)));
  }
  if (updates.active !== void 0) {
    bot.active = Boolean(updates.active);
  }
  if (updates.resetRecord) {
    bot.wins = 0;
    bot.losses = 0;
  }
  if (Array.isArray(updates.deckCardIds)) {
    const valid = updates.deckCardIds.map(String).filter((id) => Boolean(db.global_cards[id]));
    if (valid.length === 0) {
      return { ok: false, status: 400, error: "At least one valid card ID is required." };
    }
    bot.deckCardIds = valid.slice(0, 5);
  }
  bot.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "EDIT_BOT",
    target: botId,
    payload: updates,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { bot } };
}
function adminDeleteBot(db, actor, botId) {
  hydrateDbDefaults(db);
  if (!db.bots_registry[botId]) {
    return { ok: false, status: 404, error: `Bot '${botId}' not found.` };
  }
  delete db.bots_registry[botId];
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_BOT",
    target: botId,
    payload: {},
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { botId, deleted: true } };
}
function adminGetEffectsPage(db, page = 1, pageSize = 8) {
  const usageMap = {};
  for (const card of Object.values(db.global_cards)) {
    if (card.effectId) {
      usageMap[card.effectId] = usageMap[card.effectId] ?? [];
      usageMap[card.effectId].push(card.id);
    }
  }
  const all = Object.values(db.effect_registry).sort((a, b) => Number(Boolean(a.is_builtin)) - Number(Boolean(b.is_builtin)) || a.name.localeCompare(b.name)).map((eff) => ({
    ...eff,
    usedByCardIds: usageMap[eff.effect_id] ?? [],
    usedCount: (usageMap[eff.effect_id] ?? []).length
  }));
  const safeSize = Math.max(1, Math.min(25, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalEffects: all.length,
    effects: all.slice(start, start + safeSize)
  };
}
function adminEditEffect(db, actor, effectId, updates) {
  const existing = db.effect_registry[effectId];
  if (!existing) {
    const err = `Effect '${effectId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "EDIT_EFFECT",
      target: effectId,
      payload: updates,
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const merged = {
    effect_id: existing.effect_id,
    name: updates.name ?? existing.name,
    description_template: updates.description_template ?? existing.description_template,
    trigger_phase: updates.trigger_phase ?? existing.trigger_phase,
    target: updates.target ?? existing.target,
    params: updates.params ?? existing.params,
    mythic_penalty_params: updates.mythic_penalty_params !== void 0 ? updates.mythic_penalty_params : existing.mythic_penalty_params,
    enabled: updates.enabled !== void 0 ? Boolean(updates.enabled) : existing.enabled
  };
  const tempRegistry = { ...db.effect_registry };
  delete tempRegistry[effectId];
  const res = validateAndBuildEffect(merged, tempRegistry);
  if (!res.ok) {
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "EDIT_EFFECT",
      target: effectId,
      payload: updates,
      ip: actor.ip,
      result: "REJECTED",
      details: res.error
    });
    return { ok: false, status: 400, error: res.error };
  }
  const saved = {
    ...res.effect,
    effect_id: existing.effect_id,
    is_builtin: existing.is_builtin,
    template_key: existing.template_key,
    created_at: existing.created_at
  };
  db.effect_registry[effectId] = saved;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "EDIT_EFFECT",
    target: effectId,
    payload: updates,
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { effect: saved } };
}
function adminDeleteEffect(db, actor, effectId, options) {
  const existing = db.effect_registry[effectId];
  if (!existing) {
    const err = `Effect '${effectId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "DELETE_EFFECT",
      target: effectId,
      payload: options ?? {},
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const referencingCards = Object.values(db.global_cards).filter((c) => c.effectId === effectId).map((c) => ({ id: c.id, name: c.name }));
  if (referencingCards.length > 0 && !options?.mode && !options?.force) {
    return {
      ok: false,
      status: 409,
      error: `Effect '${existing.name}' is used by ${referencingCards.length} card(s). Choose mode: 'reassign' or 'remove'.`,
      data: {
        effectId,
        deleted: false,
        requiresConfirmation: true,
        referencingCards
      }
    };
  }
  let reassignedTo = null;
  if (options?.mode === "reassign") {
    const nextId = String(options.reassignEffectId ?? "").trim();
    if (!nextId || nextId === effectId || !db.effect_registry[nextId]) {
      return { ok: false, status: 400, error: `Invalid reassignEffectId '${nextId}'.` };
    }
    reassignedTo = nextId;
  }
  const affectedCardIds = new Set(referencingCards.map((c) => c.id));
  for (const card of Object.values(db.global_cards)) {
    if (card.effectId === effectId) {
      if (reassignedTo) {
        card.effectId = reassignedTo;
      } else {
        delete card.effectId;
      }
      card.updated_at = (/* @__PURE__ */ new Date()).toISOString();
    }
  }
  for (const invList of Object.values(db.cards_inventory)) {
    for (const rec of invList) {
      if (rec.effect_id === effectId || rec.source_card_id && affectedCardIds.has(rec.source_card_id)) {
        if (reassignedTo) {
          rec.effect_id = reassignedTo;
        } else {
          delete rec.effect_id;
        }
      }
    }
  }
  delete db.effect_registry[effectId];
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_EFFECT",
    target: effectId,
    payload: { mode: options?.mode ?? (options?.force ? "remove" : "none"), reassignedTo, affectedCards: referencingCards.length },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: {
      effectId,
      deleted: true,
      affectedCards: referencingCards.length,
      reassignedTo
    }
  };
}
function adminDeleteCard(db, actor, cardId, options) {
  const card = db.global_cards[cardId];
  if (!card) {
    const err = `Card '${cardId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "DELETE_CARD",
      target: cardId,
      payload: options ?? {},
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const inst = adminGetCardInstances(db, cardId);
  if (inst.instances.length > 0 && !options?.mode && !options?.force) {
    return {
      ok: false,
      status: 409,
      error: `Card '${card.name}' has ${inst.instances.length} owned instance(s). Confirm mode: 'convert_cores' or 'remove'.`,
      data: {
        cardId,
        deleted: false,
        requiresConfirmation: true,
        instanceCount: inst.instances.length
      }
    };
  }
  const mode = options?.mode ?? "remove";
  const refundPerCard = Math.max(15, card.burnValue ?? 20);
  let removedInstances = 0;
  let coresRefunded = 0;
  for (const [pid, invList] of Object.entries(db.cards_inventory)) {
    const kept = [];
    let playerRemovedIds = /* @__PURE__ */ new Set();
    let playerRefund = 0;
    for (const rec of invList) {
      const matches = rec.source_card_id === cardId || rec.card_id === cardId || rec.card_id.startsWith(`${cardId}-gift-`);
      if (matches) {
        removedInstances += 1;
        playerRemovedIds.add(rec.card_id);
        if (mode === "convert_cores") {
          playerRefund += refundPerCard;
        }
      } else {
        kept.push(rec);
      }
    }
    if (playerRemovedIds.size > 0) {
      db.cards_inventory[pid] = kept;
      const player = db.players[pid];
      if (player) {
        if (Array.isArray(player.deck_slots)) {
          player.deck_slots = player.deck_slots.map(
            (slotId) => slotId && playerRemovedIds.has(slotId) ? null : slotId
          );
        }
        if (playerRefund > 0) {
          player.cores += playerRefund;
          coresRefunded += playerRefund;
          appendLedgerEntry(db, {
            player_id: pid,
            delta_type: "CORES",
            delta_amount: playerRefund,
            balance_after: player.cores,
            reason: `CARD_RETIRED_REFUND:${cardId}`
          });
          pushPlayerMailboxNotification(db, pid, {
            category: "ADJUSTMENT",
            title: `Card Retired: ${card.name}`,
            message: `Converted ${playerRemovedIds.size} copy/copies to +${playerRefund} Cores.`
          });
        }
        player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
      }
    }
  }
  for (const [pid, shList] of Object.entries(db.shadow_cards)) {
    const nextSh = shList.filter((sh) => sh.original_card_id !== cardId);
    if (nextSh.length !== shList.length) {
      removedInstances += shList.length - nextSh.length;
      db.shadow_cards[pid] = nextSh;
    }
  }
  delete db.global_cards[cardId];
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_CARD",
    target: cardId,
    payload: { cardName: card.name, mode, removedInstances, coresRefunded },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { cardId, deleted: true, mode, removedInstances, coresRefunded }
  };
}
function adminDeleteScenario(db, actor, scenarioId) {
  const scen = db.scenarios[scenarioId];
  if (!scen) {
    const err = `Scenario '${scenarioId}' not found.`;
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "DELETE_SCENARIO",
      target: scenarioId,
      payload: {},
      ip: actor.ip,
      result: "FAILED",
      details: err
    });
    return { ok: false, status: 404, error: err };
  }
  const deletedTitle = scen.title;
  delete db.scenarios[scenarioId];
  const fallback = Object.values(db.scenarios).find((s) => s.active) ?? Object.values(db.scenarios)[0] ?? null;
  for (const p of Object.values(db.players)) {
    if (p.scenario_title === deletedTitle) {
      if (fallback) {
        p.scenario_title = fallback.title;
        p.hidden_rule_text = fallback.hidden_rule_text;
        p.scenario_total_days = fallback.day_end;
      } else {
        p.scenario_title = "THE CRIMSON GATE";
        p.hidden_rule_text = "Awaiting next active scenario directive.";
      }
      p.updated_at = (/* @__PURE__ */ new Date()).toISOString();
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_SCENARIO",
    target: scenarioId,
    payload: { title: deletedTitle, fallbackId: fallback?.scenario_id ?? null },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { scenarioId, deleted: true } };
}
function adminGetStoreItems(db) {
  return { items: getEffectiveStoreCatalog(db) };
}
function adminUpsertStoreItem(db, actor, payload) {
  const cfg = ensureStoreConfig(db);
  const title = String(payload.title ?? "").trim().slice(0, 48);
  const subtitle = String(payload.subtitle ?? "").trim().slice(0, 120);
  const stars = Math.round(Number(payload.defaultStars ?? payload.stars ?? 0));
  if (title.length < 2) {
    return { ok: false, status: 400, error: "Store item title must be at least 2 characters." };
  }
  if (!Number.isInteger(stars) || stars < 0 || stars > 5e4) {
    return { ok: false, status: 400, error: "Store item Stars price must be an integer 0..50000." };
  }
  const categoryRaw = String(payload.category ?? "COSMETIC").toUpperCase();
  const category = categoryRaw === "BUNDLE" || categoryRaw === "FEATURE" ? categoryRaw : "COSMETIC";
  const existingId = typeof payload.id === "string" && payload.id.trim() ? payload.id.trim() : "";
  const isBuiltin = existingId && STORE_CATALOG.some((it) => it.id === existingId);
  if (isBuiltin) {
    cfg.itemOverrides = cfg.itemOverrides ?? {};
    cfg.itemOverrides[existingId] = { title, subtitle: subtitle || STORE_CATALOG.find((it) => it.id === existingId)?.subtitle, defaultStars: stars };
    cfg.priceOverrides[existingId] = stars;
    if (payload.active !== void 0) {
      const set = new Set(cfg.disabledItemIds ?? []);
      if (payload.active) set.delete(existingId);
      else set.add(existingId);
      cfg.disabledItemIds = Array.from(set);
    }
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "UPSERT_STORE_ITEM",
      target: existingId,
      payload: { title, stars, isBuiltin: true },
      ip: actor.ip,
      result: "SUCCESS"
    });
    const updated2 = getEffectiveStoreCatalog(db).find((i) => i.id === existingId);
    return { ok: true, status: 200, data: { item: updated2 } };
  }
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "item";
  const itemId = existingId && /^[a-z0-9_-]{3,40}$/.test(existingId) ? existingId : `shop-${slug}-${crypto4.randomBytes(2).toString("hex")}`;
  cfg.customItems = cfg.customItems ?? [];
  const idx = cfg.customItems.findIndex((c) => c.id === itemId);
  const record = {
    id: itemId,
    title,
    subtitle: subtitle || "Special limited vault item.",
    defaultStars: stars,
    category,
    active: payload.active !== false,
    badge: typeof payload.badge === "string" && payload.badge.trim() ? payload.badge.trim().slice(0, 16) : void 0
  };
  if (idx >= 0) cfg.customItems[idx] = record;
  else cfg.customItems.push(record);
  cfg.priceOverrides[itemId] = stars;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "UPSERT_STORE_ITEM",
    target: itemId,
    payload: { title, stars, category, isBuiltin: false },
    ip: actor.ip,
    result: "SUCCESS"
  });
  const updated = getEffectiveStoreCatalog(db).find((i) => i.id === itemId);
  return { ok: true, status: idx >= 0 ? 200 : 201, data: { item: updated } };
}
function adminToggleStoreItem(db, actor, itemId, active) {
  const cfg = ensureStoreConfig(db);
  const catalog = getEffectiveStoreCatalog(db);
  const found = catalog.find((it) => it.id === itemId);
  if (!found) {
    return { ok: false, status: 404, error: `Store item '${itemId}' not found.` };
  }
  const disabledSet = new Set(cfg.disabledItemIds ?? []);
  if (active) disabledSet.delete(itemId);
  else disabledSet.add(itemId);
  cfg.disabledItemIds = Array.from(disabledSet);
  const custom = (cfg.customItems ?? []).find((c) => c.id === itemId);
  if (custom) custom.active = active;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "TOGGLE_STORE_ITEM",
    target: itemId,
    payload: { active },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { itemId, active } };
}
function adminDeleteStoreItem(db, actor, itemId) {
  const cfg = ensureStoreConfig(db);
  const isBuiltin = STORE_CATALOG.some((it) => it.id === itemId);
  if (isBuiltin) {
    const disabledSet = new Set(cfg.disabledItemIds ?? []);
    disabledSet.add(itemId);
    cfg.disabledItemIds = Array.from(disabledSet);
    appendAdminAuditLog(db, {
      admin_id: actor.adminId,
      action: "DELETE_STORE_ITEM",
      target: itemId,
      payload: { disabledBuiltin: true },
      ip: actor.ip,
      result: "SUCCESS"
    });
    return { ok: true, status: 200, data: { itemId, deleted: true, disabledBuiltin: true } };
  }
  const before = (cfg.customItems ?? []).length;
  cfg.customItems = (cfg.customItems ?? []).filter((c) => c.id !== itemId);
  if (cfg.customItems.length === before) {
    return { ok: false, status: 404, error: `Store item '${itemId}' not found.` };
  }
  delete cfg.priceOverrides[itemId];
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_STORE_ITEM",
    target: itemId,
    payload: { disabledBuiltin: false },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { itemId, deleted: true } };
}
function adminListActiveBattles(db, page = 1, pageSize = 8) {
  const all = Object.values(db.battles).filter((b) => b.status === "PLANNING").sort((a, b) => b.created_at.localeCompare(a.created_at)).map((b) => ({
    battle_id: b.battle_id,
    mode: b.mode,
    status: b.status,
    player_ids: b.player_ids,
    usernames: b.player_ids.map((pid) => db.players[pid]?.username ?? pid),
    turn: b.duel_state?.turn ?? 1,
    created_at: b.created_at
  }));
  const safeSize = Math.max(1, Math.min(25, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalActive: all.length,
    battles: all.slice(start, start + safeSize)
  };
}
function adminForceEndBattle(db, actor, battleId, reason = "Force-ended by Commander (stuck session cleared).") {
  const battle = db.battles[battleId];
  if (!battle) {
    return { ok: false, status: 404, error: `Battle '${battleId}' not found.` };
  }
  const cleanReason = String(reason || "Force-ended by Commander.").slice(0, 140);
  battle.status = "FORCE_ENDED";
  battle.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  let notifiedPlayers = 0;
  for (const pid of battle.player_ids) {
    if (db.players[pid]) {
      pushPlayerMailboxNotification(db, pid, {
        category: "SYSTEM",
        title: "Battle Force-Ended",
        message: cleanReason,
        details: `Battle ${battleId}`
      });
      notifiedPlayers += 1;
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "FORCE_END_BATTLE",
    target: battleId,
    payload: { reason: cleanReason, notifiedPlayers },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { battleId, status: battle.status, notifiedPlayers }
  };
}
function adminGetAntiCheatLogsPage(db, page = 1, pageSize = 8, filters) {
  let all = [...db.anticheat_logs ?? []].reverse();
  const sevFilter = filters?.severity?.trim().toUpperCase();
  const evtFilter = filters?.eventType?.trim().toLowerCase();
  const tgFilter = filters?.telegramId?.trim();
  if (sevFilter) all = all.filter((l) => l.severity.toUpperCase() === sevFilter);
  if (evtFilter) all = all.filter((l) => l.event_type.toLowerCase().includes(evtFilter));
  if (tgFilter) all = all.filter((l) => l.telegram_id === tgFilter);
  const safeSize = Math.max(1, Math.min(50, Math.round(pageSize)));
  const totalPages = Math.max(1, Math.ceil(all.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(page)));
  const start = (safePage - 1) * safeSize;
  return {
    page: safePage,
    pageSize: safeSize,
    totalPages,
    totalLogs: all.length,
    logs: all.slice(start, start + safeSize)
  };
}
function adminDeleteAllCards(db, actor, options) {
  if (!options?.confirm && options?.confirmationPhrase !== "CONFIRM DELETE ALL CARDS") {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL CARDS'."
    };
  }
  const starterIds = new Set(
    Object.values(db.global_cards).filter((c) => c.isStarter === true).map((c) => c.id)
  );
  const toDelete = Object.values(db.global_cards).filter((c) => !starterIds.has(c.id));
  const mode = options?.mode ?? "remove";
  let removedInstances = 0;
  let coresRefunded = 0;
  const fallbackPoolIds = Array.from(starterIds).filter((id) => Boolean(db.global_cards[id]));
  const deleteIdSet = new Set(toDelete.map((c) => c.id));
  for (const card of toDelete) {
    delete db.pack_config.cardWeightOverrides[card.id];
    delete db.global_cards[card.id];
  }
  for (const [pid, invList] of Object.entries(db.cards_inventory)) {
    const kept = [];
    const removedIds = /* @__PURE__ */ new Set();
    let playerRefund = 0;
    for (const rec of invList) {
      const srcId = rec.source_card_id ?? rec.card_id;
      const hit = deleteIdSet.has(srcId) || Array.from(deleteIdSet).some((cid) => rec.card_id.startsWith(`${cid}-gift-`));
      if (hit) {
        removedInstances += 1;
        removedIds.add(rec.card_id);
        if (mode === "convert_cores") {
          playerRefund += Math.max(15, rec.burn_value ?? 20);
        }
      } else {
        kept.push(rec);
      }
    }
    if (removedIds.size > 0) {
      db.cards_inventory[pid] = kept;
      const player = db.players[pid];
      if (player) {
        if (Array.isArray(player.deck_slots)) {
          player.deck_slots = player.deck_slots.map((sid) => sid && removedIds.has(sid) ? null : sid);
        }
        if (playerRefund > 0) {
          player.cores += playerRefund;
          coresRefunded += playerRefund;
          appendLedgerEntry(db, {
            player_id: pid,
            delta_type: "CORES",
            delta_amount: playerRefund,
            balance_after: player.cores,
            reason: "BULK_RETIRE_CARDS_REFUND"
          });
          pushPlayerMailboxNotification(db, pid, {
            category: "ADJUSTMENT",
            title: "Cards Retired \xB7 Core Refund",
            message: `${removedIds.size} retired card(s) converted to +${playerRefund} Cores.`
          });
        }
        player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
      }
    }
  }
  for (const [pid, shList] of Object.entries(db.shadow_cards)) {
    const nextSh = shList.filter((sh) => !deleteIdSet.has(sh.original_card_id));
    if (nextSh.length !== shList.length) {
      removedInstances += shList.length - nextSh.length;
      db.shadow_cards[pid] = nextSh;
    }
  }
  if (fallbackPoolIds.length > 0 && db.bots_registry) {
    for (const bot of Object.values(db.bots_registry)) {
      let changed = false;
      const repaired = bot.deckCardIds.map((cid, idx) => {
        if (db.global_cards[cid]) return cid;
        changed = true;
        return fallbackPoolIds[idx % fallbackPoolIds.length];
      });
      if (changed) {
        bot.deckCardIds = repaired;
        bot.updated_at = (/* @__PURE__ */ new Date()).toISOString();
      }
    }
  }
  const preservedStarterCount = Object.keys(db.global_cards).length;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_ALL_CARDS",
    target: "GLOBAL_CARDS",
    payload: { deletedCards: toDelete.length, preservedStarterCount, removedInstances, coresRefunded, mode },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: {
      deletedCards: toDelete.length,
      preservedStarterCount,
      removedInstances,
      coresRefunded
    }
  };
}
function adminDeleteAllEffects(db, actor, options) {
  if (!options?.confirm && options?.confirmationPhrase !== "CONFIRM DELETE ALL EFFECTS") {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL EFFECTS'."
    };
  }
  const toDelete = Object.values(db.effect_registry).filter((e) => !e.is_builtin);
  const deleteIds = new Set(toDelete.map((e) => e.effect_id));
  for (const eff of toDelete) {
    delete db.effect_registry[eff.effect_id];
  }
  let detachedCards = 0;
  for (const card of Object.values(db.global_cards)) {
    if (card.effectId && deleteIds.has(card.effectId)) {
      delete card.effectId;
      delete card.effectParams;
      card.updated_at = (/* @__PURE__ */ new Date()).toISOString();
      detachedCards += 1;
    }
  }
  for (const invList of Object.values(db.cards_inventory)) {
    for (const rec of invList) {
      if (rec.effect_id && deleteIds.has(rec.effect_id)) {
        delete rec.effect_id;
        delete rec.effect_params;
      }
    }
  }
  const preservedBuiltinCount = Object.keys(db.effect_registry).length;
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_ALL_EFFECTS",
    target: "EFFECT_REGISTRY",
    payload: { deletedEffects: toDelete.length, preservedBuiltinCount, detachedCards },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { deletedEffects: toDelete.length, preservedBuiltinCount, detachedCards }
  };
}
function adminDeleteAllSkills(db, actor, options) {
  if (!options?.confirm && options?.confirmationPhrase !== "CONFIRM DELETE ALL SKILLS") {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL SKILLS'."
    };
  }
  hydrateDbDefaults(db);
  const deletedSkills = Object.keys(db.skill_registry ?? {}).length;
  db.skill_registry = {};
  let cleanedPlayers = 0;
  for (const player of Object.values(db.players)) {
    const hadAny = (player.equipped_skill_ids?.length ?? 0) > 0 || (player.owned_skill_ids?.length ?? 0) > 0 || Object.keys(player.rank_skill_choices ?? {}).length > 0 || Object.keys(player.skill_levels ?? {}).length > 0;
    player.equipped_skill_ids = [];
    player.owned_skill_ids = [];
    player.rank_skill_choices = {};
    player.skill_levels = {};
    player.skill_cooldowns = {};
    if (hadAny) {
      player.updated_at = (/* @__PURE__ */ new Date()).toISOString();
      cleanedPlayers += 1;
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_ALL_SKILLS",
    target: "SKILL_REGISTRY",
    payload: { deletedSkills, cleanedPlayers },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return { ok: true, status: 200, data: { deletedSkills, cleanedPlayers } };
}
function adminDeleteAllBots(db, actor, options) {
  if (!options?.confirm && options?.confirmationPhrase !== "CONFIRM DELETE ALL BOTS") {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL BOTS'."
    };
  }
  hydrateDbDefaults(db);
  const allBots = Object.values(db.bots_registry ?? {});
  const fallback = allBots.find((b) => b.active) ?? allBots[0] ?? null;
  let deletedBots = 0;
  for (const bot of allBots) {
    if (fallback && bot.bot_id === fallback.bot_id) continue;
    delete db.bots_registry[bot.bot_id];
    deletedBots += 1;
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_ALL_BOTS",
    target: "BOTS_REGISTRY",
    payload: { deletedBots, preservedFallbackBotId: fallback?.bot_id ?? null },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { deletedBots, preservedFallbackBotId: fallback?.bot_id ?? null }
  };
}
function adminDeleteAllScenarios(db, actor, options) {
  if (!options?.confirm && options?.confirmationPhrase !== "CONFIRM DELETE ALL SCENARIOS") {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL SCENARIOS'."
    };
  }
  hydrateDbDefaults(db);
  const allScens = Object.values(db.scenarios ?? {});
  const preserved = db.scenarios["scen-crimson-gate"] ?? allScens.find((s) => s.active) ?? allScens[0] ?? null;
  let deletedScenarios = 0;
  for (const sc of allScens) {
    if (preserved && sc.scenario_id === preserved.scenario_id) continue;
    delete db.scenarios[sc.scenario_id];
    deletedScenarios += 1;
  }
  if (preserved) {
    for (const p of Object.values(db.players)) {
      if (p.scenario_title !== preserved.title) {
        p.scenario_title = preserved.title;
        p.hidden_rule_text = preserved.hidden_rule_text;
        p.scenario_total_days = preserved.day_end;
        p.updated_at = (/* @__PURE__ */ new Date()).toISOString();
      }
    }
  }
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_ALL_SCENARIOS",
    target: "SCENARIOS",
    payload: { deletedScenarios, preservedDefaultId: preserved?.scenario_id ?? null },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { deletedScenarios, preservedDefaultId: preserved?.scenario_id ?? null }
  };
}
function adminDeleteAllStoreItems(db, actor, options) {
  if (!options?.confirm && options?.confirmationPhrase !== "CONFIRM DELETE ALL STORE") {
    return {
      ok: false,
      status: 400,
      error: "Bulk delete requires confirm=true or confirmationPhrase 'CONFIRM DELETE ALL STORE'."
    };
  }
  const cfg = ensureStoreConfig(db);
  const deletedCustomItems = (cfg.customItems ?? []).length;
  for (const custom of cfg.customItems ?? []) {
    delete cfg.priceOverrides[custom.id];
  }
  cfg.customItems = [];
  const protectedCoreId = "living-card-art";
  const disabledSet = new Set(cfg.disabledItemIds ?? []);
  let hiddenOptionalBuiltins = 0;
  for (const item of STORE_CATALOG) {
    if (item.id === protectedCoreId) {
      disabledSet.delete(item.id);
    } else if (!disabledSet.has(item.id)) {
      disabledSet.add(item.id);
      hiddenOptionalBuiltins += 1;
    }
  }
  cfg.disabledItemIds = Array.from(disabledSet);
  appendAdminAuditLog(db, {
    admin_id: actor.adminId,
    action: "DELETE_ALL_STORE_ITEMS",
    target: "STORE_CATALOG",
    payload: { deletedCustomItems, hiddenOptionalBuiltins, protectedCoreId },
    ip: actor.ip,
    result: "SUCCESS"
  });
  return {
    ok: true,
    status: 200,
    data: { deletedCustomItems, hiddenOptionalBuiltins }
  };
}

// server/auth.ts
import crypto5 from "node:crypto";
function sanitizeTelegramPhotoUrl(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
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
      photoUrl: sanitizeTelegramPhotoUrl(parsedUser.photo_url),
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

// server/matchmaking.ts
import crypto6 from "node:crypto";
var QUEUE_STALE_MS = 35e3;
var QUEUE_MATCHED_TTL_MS = 12e4;
var RANK_WIDEN_AFTER_MS = 1e4;
var AUTO_BOT_FALLBACK_MS = 1e4;
function buildAutoBotFallbackNotice(botName) {
  return `No real opponents nearby \u2014 matching you with an equal-rank Gate Bot (${botName} \u2022 Same Rank).`;
}
function toSuggestedBotInfo(bot) {
  if (!bot) return null;
  return {
    type: "BOT",
    id: bot.bot_id,
    botId: bot.bot_id,
    name: bot.name,
    rank: bot.rank,
    rp: bot.rp ?? 100,
    wins: bot.wins,
    losses: bot.losses,
    difficulty: bot.difficulty
  };
}
function pruneStaleQueue(db, nowMs = Date.now()) {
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
function getRankTierDistance(rankA, rankB) {
  return Math.abs(getRankOrderIndex(rankA) - getRankOrderIndex(rankB));
}
function buildPvpOpponentPool(db, targetPlayerId) {
  const deck = getPlayerCombinedDeck(db, targetPlayerId);
  const equipped = deck.filter((c) => c.equipped);
  const source = equipped.length >= 3 ? equipped : deck;
  if (source.length < 3) return void 0;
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
    ...c.effectParams ? { effectParams: c.effectParams } : {},
    starTier: c.starTier,
    artMotifKey: c.artMotifKey,
    visualColor: c.visualColor,
    shadowExtractable: c.shadowExtractable
  }));
}
function createMatchedPvpBattle(db, ownerPlayerId, opponentPlayerId, mode, fromScenario) {
  const owner = db.players[ownerPlayerId];
  const opp = db.players[opponentPlayerId];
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
      livingCardArtExpiresAt: opp.living_card_art_expires_at ?? null
    })
  });
  const battleId = `btl-pvp-${crypto6.randomBytes(8).toString("hex")}`;
  const seed = crypto6.randomBytes(16).toString("hex");
  const nonce = crypto6.randomBytes(8).toString("hex");
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const cfgSnapshot = { ...DEFAULT_GAME_CONFIG, ...db.game_config ?? {} };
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
    status: "PLANNING",
    created_at: nowIso,
    updated_at: nowIso
  };
  return {
    battleId,
    seed,
    nonce,
    duel: sanitizeDuelForClient(duel),
    opponent: {
      type: "PLAYER",
      playerId: opp.player_id,
      name: opp.username,
      rank: opp.rank,
      rp: opp.rp,
      wins: opp.wins,
      losses: opp.losses
    }
  };
}
function tryPairQueuedPlayer(db, seeker, nowMs) {
  const q = db.matchmaking_queue ?? {};
  const seekerWaited = Math.max(0, nowMs - Date.parse(seeker.joined_at));
  const seekerTolerance = seekerWaited >= RANK_WIDEN_AFTER_MS ? 2 : 1;
  const candidates = Object.values(q).filter(
    (other) => other.player_id !== seeker.player_id && !other.matched_battle_id && other.mode === seeker.mode && Boolean(db.players[other.player_id]) && !db.players[other.player_id]?.banned
  ).sort((a, b) => {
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
      seeker.from_scenario
    );
    const partnerBattle = createMatchedPvpBattle(
      db,
      partner.player_id,
      seeker.player_id,
      partner.mode,
      partner.from_scenario
    );
    partner.matched_battle_id = partnerBattle.battleId;
    partner.matched_seed = partnerBattle.seed;
    partner.matched_nonce = partnerBattle.nonce;
    partner.matched_opponent = partnerBattle.opponent;
    partner.last_heartbeat = new Date(nowMs).toISOString();
    delete q[seeker.player_id];
    return {
      matchStatus: "MATCHED",
      ...seekerBattle
    };
  }
  return null;
}
function joinServerMatchmaking(db, playerId, opts = {}) {
  hydrateDbDefaults(db);
  const nowMs = opts.nowMs ?? Date.now();
  pruneStaleQueue(db, nowMs);
  const player = db.players[playerId];
  if (!player) {
    return { ok: false, status: 404, error: "Player not found." };
  }
  const mode = "1v1";
  const fromScenario = Boolean(opts.fromScenario);
  const q = db.matchmaking_queue ?? (db.matchmaking_queue = {});
  delete q[playerId];
  const entry = {
    queue_id: `mq-${crypto6.randomBytes(6).toString("hex")}`,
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
    last_heartbeat: new Date(nowMs).toISOString()
  };
  const immediate = tryPairQueuedPlayer(db, entry, nowMs);
  const suggestedBot = toSuggestedBotInfo(pickRankMatchedBot(db, player.rank));
  if (immediate) {
    return {
      ok: true,
      status: 200,
      matchStatus: immediate.matchStatus,
      battleId: immediate.battleId,
      seed: immediate.seed,
      nonce: immediate.nonce,
      duel: immediate.duel,
      opponent: immediate.opponent,
      waitedMs: 0,
      suggestedBot
    };
  }
  q[playerId] = entry;
  return {
    ok: true,
    status: 200,
    matchStatus: "WAITING",
    queueId: entry.queue_id,
    waitedMs: 0,
    queueDepth: Object.values(q).filter((e) => !e.matched_battle_id && e.mode === mode).length,
    suggestedBot
  };
}
function pollServerMatchmaking(db, playerId, nowMs = Date.now()) {
  hydrateDbDefaults(db);
  pruneStaleQueue(db, nowMs);
  const player = db.players[playerId];
  if (!player) {
    return { ok: false, status: 404, error: "Player not found." };
  }
  const q = db.matchmaking_queue ?? {};
  const entry = q[playerId];
  if (!entry) {
    return { ok: false, status: 404, error: "Not currently in matchmaking queue." };
  }
  entry.last_heartbeat = new Date(nowMs).toISOString();
  const suggestedBot = toSuggestedBotInfo(pickRankMatchedBot(db, player.rank));
  const waitedMs = Math.max(0, nowMs - Date.parse(entry.joined_at));
  if (entry.matched_battle_id && db.battles[entry.matched_battle_id]) {
    const battle = db.battles[entry.matched_battle_id];
    const out = {
      ok: true,
      status: 200,
      matchStatus: "MATCHED",
      battleId: battle.battle_id,
      seed: battle.seed,
      nonce: battle.nonce,
      duel: sanitizeDuelForClient(battle.duel_state),
      opponent: entry.matched_opponent ?? null,
      waitedMs,
      suggestedBot
    };
    delete q[playerId];
    return out;
  }
  const matched = tryPairQueuedPlayer(db, entry, nowMs);
  if (matched) {
    return {
      ok: true,
      status: 200,
      matchStatus: "MATCHED",
      battleId: matched.battleId,
      seed: matched.seed,
      nonce: matched.nonce,
      duel: matched.duel,
      opponent: matched.opponent,
      waitedMs,
      suggestedBot,
      autoMatchedBot: false
    };
  }
  if (waitedMs >= AUTO_BOT_FALLBACK_MS) {
    const autoBot = botFallbackServerMatchmaking(db, playerId, {
      mode: entry.mode,
      fromScenario: entry.from_scenario
    });
    if (autoBot.ok) {
      return {
        ...autoBot,
        waitedMs,
        suggestedBot,
        autoMatchedBot: true,
        notice: buildAutoBotFallbackNotice(autoBot.opponent.name)
      };
    }
  }
  return {
    ok: true,
    status: 200,
    matchStatus: "WAITING",
    queueId: entry.queue_id,
    waitedMs,
    autoBotFallbackInMs: Math.max(0, AUTO_BOT_FALLBACK_MS - waitedMs),
    queueDepth: Object.values(q).filter((e) => !e.matched_battle_id && e.mode === entry.mode).length,
    suggestedBot
  };
}
function cancelServerMatchmaking(db, playerId) {
  hydrateDbDefaults(db);
  const q = db.matchmaking_queue ?? {};
  const existed = Boolean(q[playerId]);
  delete q[playerId];
  return { ok: true, status: 200, cancelled: existed };
}
function botFallbackServerMatchmaking(db, playerId, opts = {}) {
  hydrateDbDefaults(db);
  const player = db.players[playerId];
  if (!player) {
    return { ok: false, status: 404, error: "Player not found." };
  }
  const q = db.matchmaking_queue ?? {};
  delete q[playerId];
  const mode = "1v1";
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
    opponentRankLabel: matchedBot ? `${matchedBot.rank}-RANK BOT \xB7 ${matchedBot.difficulty}` : `${effectiveRank}-RANK BOT`,
    activeScenario,
    unlimitedTurns: true,
    maxTurns: 999,
    balanceConfig: db.game_config,
    playerLivingArt: Boolean(clientPlayer.livingCardArt),
    opponentLivingArt: false
  });
  const battleId = `btl-bot-${crypto6.randomBytes(8).toString("hex")}`;
  const seed = crypto6.randomBytes(16).toString("hex");
  const nonce = crypto6.randomBytes(8).toString("hex");
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const cfgSnapshot = { ...DEFAULT_GAME_CONFIG, ...db.game_config ?? {} };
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
    status: "PLANNING",
    created_at: nowIso,
    updated_at: nowIso
  };
  return {
    ok: true,
    status: 200,
    matchStatus: "MATCHED",
    battleId,
    seed,
    nonce,
    duel: sanitizeDuelForClient(duel),
    opponent: toSuggestedBotInfo(matchedBot) ?? {
      type: "BOT",
      name: duel.opponentName,
      rank: duel.opponentRank,
      rp: 100,
      wins: 5,
      losses: 5,
      difficulty: "EASY"
    }
  };
}

// server/telegramBot.ts
function assertCallbackLen(code) {
  return Buffer.byteLength(code, "utf8") <= 64 ? code : code.slice(0, 64);
}
function btn(text, callback_data) {
  return { text, callback_data: assertCallbackLen(callback_data) };
}
function withNav(rows, opts = {}) {
  const out = [...rows];
  if (opts.pagePrefix && opts.page && opts.totalPages && opts.totalPages > 1) {
    const pRow = [];
    if (opts.page > 1) {
      pRow.push(btn("\u2190 Prev", `${opts.pagePrefix}${opts.page - 1}`));
    }
    pRow.push(btn(`Page ${opts.page}/${opts.totalPages}`, "m:noop"));
    if (opts.page < opts.totalPages) {
      pRow.push(btn("Next \u2192", `${opts.pagePrefix}${opts.page + 1}`));
    }
    out.push(pRow);
  }
  const navRow = [];
  if (opts.back) navRow.push(btn("\u21A9 Back", opts.back));
  if (opts.includeCancel !== false) navRow.push(btn("\u274C Cancel", "menu:cancel"));
  navRow.push(btn("\u{1F3E0} Home", "menu:admin"));
  out.push(navRow);
  return { inline_keyboard: out };
}
function buildAdminMainMenu() {
  return {
    inline_keyboard: [
      [btn("\u{1F4CA} Summary", "menu:admin"), btn("\u{1F4D8} Help Guide", "menu:help"), btn("\u{1F0CF} Cards", "menu:cards:1")],
      [btn("\u{1F465} Players", "pl:p:1"), btn("\u{1F916} Bots", "bt:p:1"), btn("\u2696\uFE0F Global Stats", "menu:stats")],
      [btn("\u{1F4B0} Economy", "menu:economy"), btn("\u{1F3C6} Season", "menu:season"), btn("\u{1F392} Packs", "menu:packconfig")],
      [btn("\u{1F311} Scenarios", "menu:scenario"), btn("\u2B50 Store Items", "st:m"), btn("\u{1F4DC} Audit Logs", "au:p:1")],
      [btn("\u2728 Effects", "ef:p:1"), btn("\u26A1 Skills", "menu:skills:1"), btn("\u2694\uFE0F Battles", "ba:p:1")],
      [btn("\u{1F6E1}\uFE0F Anti-Cheat", "ac:p:1"), btn("\u2728 Create Effect", "menu:createeffect"), btn("\u2795 Create Card", "menu:createcard")],
      [btn("\u274C Cancel Wizard", "menu:cancel")]
    ]
  };
}
function formatSkillsPage(db, page = 1) {
  const data = adminGetSkillsPage(db, page, 6);
  const lines = data.skills.map(
    (s, idx) => `${(data.page - 1) * data.pageSize + idx + 1}. ${s.active === false ? "\u{1F6AB}" : "\u26A1"} ${s.name} [${s.effect_type}] \xB7 ${s.type} \xB7 CD ${formatSkillCooldownDuration(s.cooldown_seconds)} \xB7 Owners: ${s.ownerCount}`
  );
  const rows = data.skills.map((s, idx) => [
    btn(`${s.active === false ? "\u{1F6AB}" : "\u26A1"} ${s.name.slice(0, 18)} (${s.effect_type.replace("STANCE_", "")})`, `sk:s:${data.page}:${idx}`)
  ]);
  rows.push([btn("\u2795 Create New Skill", "sk:new"), btn("\u{1F5D1} DELETE ALL", "da:skills:1")]);
  return {
    text: `PASSIVE SKILLS (${data.totalSkills} total)
${lines.join("\n") || "None"}`,
    replyMarkup: withNav(rows, {
      back: "menu:admin",
      page: data.page,
      totalPages: data.totalPages,
      pagePrefix: "sk:p:"
    })
  };
}
function formatSkillDetail(db, skillId) {
  const skill = db.skill_registry?.[skillId];
  if (!skill) {
    return {
      text: `Skill '${skillId}' not found.`,
      replyMarkup: withNav([], { back: "menu:skills:1" })
    };
  }
  const owners = Object.values(db.players).filter(
    (p) => (p.owned_skill_ids ?? []).includes(skillId) || (p.equipped_skill_ids ?? []).includes(skillId)
  ).length;
  const text = [
    `SKILL DETAIL \xB7 ${skill.name}`,
    `ID: ${skill.skill_id} \xB7 Active: ${skill.active === false ? "NO" : "YES"}`,
    `Category: ${skill.type} \xB7 Effect: ${skill.effect_type}`,
    `Summary: ${getSkillEffectSummary(skill)}`,
    `Icon: ${skill.icon_key} \xB7 Scope: ${skill.target_count}\xD7 ${skill.target_scope}`,
    `Trigger: ${skill.trigger_phase} \xB7 Freq: ${skill.frequency}`,
    `Cooldown: ${formatSkillCooldownDuration(skill.cooldown_seconds)} (${skill.cooldown_seconds}s)`,
    `Unlock: ${skill.unlock_source?.kind ?? "RANK"}${skill.unlock_source?.rank ? ` (${skill.unlock_source.rank})` : ""}`,
    `Players owning/equipped: ${owners}`
  ].join("\n");
  const replyMarkup = withNav(
    [
      [btn("\u270F\uFE0F Edit Name", "sk:en"), btn("\u{1F3F7} Edit Type", "sk:et")],
      [btn("\u2699\uFE0F Edit Effect", "sk:ee"), btn("\u{1F522} Edit Params", "sk:ep")],
      [btn("\u{1F3A8} Edit Icon", "sk:ei:1"), btn("\u23F1 Edit Cooldown", "sk:ecd")],
      [btn("\u{1F3AF} Edit Trigger", "sk:etr"), btn(skill.active === false ? "\u2705 Activate" : "\u{1F6AB} Disable", "sk:tg")],
      [btn("\u{1F381} Gift to Player", "sk:g:1"), btn("\u{1F5D1} Delete Skill", "sk:dl")]
    ],
    { back: "menu:skills:1" }
  );
  return { text, replyMarkup };
}
function buildSkillIconPickerRows(page, prefix, backCb) {
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(SKILL_ICON_MOTIFS.length / pageSize));
  const safePage = Math.max(1, Math.min(totalPages, page));
  const startIdx = (safePage - 1) * pageSize;
  const slice = SKILL_ICON_MOTIFS.slice(startIdx, startIdx + pageSize);
  const rows = [];
  const iconEmoji = (ef) => ef === "HEALING" ? "\u{1F49A}" : ef === "BOOSTER" ? "\u{1F525}" : ef === "STANCE_SWAP" ? "\u{1F504}" : "\u{1F480}";
  for (let i = 0; i < slice.length; i += 2) {
    const chunk = slice.slice(i, i + 2);
    rows.push(
      chunk.map((m, offset) => btn(`${iconEmoji(m.effectType)} ${m.label}`, `${prefix}${startIdx + i + offset}`))
    );
  }
  return {
    page: safePage,
    totalPages,
    replyMarkup: withNav(rows, {
      back: backCb,
      page: safePage,
      totalPages,
      pagePrefix: prefix === "sk:cik:" ? "sk:ci:" : "sk:ei:"
    })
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
function parseEffectParamsText(raw) {
  const trimmed = raw.trim();
  const json = tryParseJsonTail(trimmed);
  if (json) {
    const out2 = {};
    for (const [k, v] of Object.entries(json)) {
      const n = Number(v);
      if (Number.isInteger(n) && n >= 0) out2[k] = n;
    }
    return Object.keys(out2).length > 0 ? out2 : null;
  }
  const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
  const out = {};
  for (const [k, v] of Object.entries(kvs)) {
    const n = Number(v);
    if (Number.isInteger(n) && n >= 0) out[k] = n;
  }
  return Object.keys(out).length > 0 ? out : null;
}
function formatSummaryText(db) {
  const s = getAdminSummary(db);
  return [
    `THE ASCENDED \xB7 ADMIN CONSOLE`,
    `Season ${s.season.season_id} \xB7 Day ${s.season.season_day}/${s.season.season_total_days} \xB7 New Gods: ${s.season.season_new_gods_ascended}/${db.game_config?.seasonNewGodsCap ?? 12}`,
    `Players: ${s.totalPlayers} (Banned: ${s.bannedPlayers}, Flagged: ${s.flaggedPlayers})`,
    `Global Cards: ${s.activeGlobalCards}/${s.totalGlobalCards} active \xB7 Effects: ${s.enabledEffects}/${s.totalEffects}`,
    `Active Bots: ${s.activeBots}/${s.totalBots} \xB7 Matchmaking Queue: ${s.queuedMatchmaking}`,
    `Active Scenarios: ${s.activeScenarios}`,
    `Pack Price: ${s.packConfig.packPrice} Cores (C ${s.packConfig.rarityWeights.COMMON}% / R ${s.packConfig.rarityWeights.RARE}% / M ${s.packConfig.rarityWeights.MYTHIC}% / S ${s.packConfig.rarityWeights.SHADOW}% / L ${s.packConfig.rarityWeights.LEGENDARY}%)`,
    `Pack Opens: ${s.totalPackOpens} \xB7 Battles: ${s.totalBattles}`,
    `Anti-Cheat Events: ${s.antiCheatEvents} \xB7 Audit Logs: ${s.auditLogCount}`,
    ``,
    `Tap a button below or use slash commands (/help for CLI reference).`
  ].join("\n");
}
function formatAdminHelpText() {
  const itemIds = STORE_CATALOG.map((it) => it.id).join(", ");
  return [
    `THE ASCENDED \xB7 ADMIN COMMAND GUIDE`,
    ``,
    `GUIDED MENUS (BUTTON-FIRST)`,
    `\u2022 /admin \u2014 Main Console with Cards, Players, Bots, Global Stats, Store, Season & Audit Logs`,
    `\u2022 Tap any Card, Player, Bot, or Store Item to open actions + Confirmation summary (no manual ID typing needed!)`,
    ``,
    `SLASH COMMAND SHORTCUTS (CLI POWER TOOLS)`,
    `\u2022 /help or /adminhelp \u2014 This complete command reference`,
    `\u2022 /report <tg_id|season|economy> \u2014 Detailed player ledger or global report`,
    `\u2022 /economy \u2014 Cores flow, pack drop rates & drift audit`,
    `\u2022 /cards [page] \u2014 Paginated global cards with stars, ATK/DEF/HP, motif, supply & weight`,
    `\u2022 /createcard \u2014 8-step guided card builder (buttons or text)`,
    `\u2022 /editcard <id> key=val \u2014 Edit stats/stars/motif/supply/effect`,
    `\u2022 /createeffect \u2014 Guided effect creator or /createeffect template=empower_atk`,
    `\u2022 /stats [key=val] \u2014 Adjust Core HP, Liquid HP, Perfect Fit bonuses, Awakening HP, Star/Stat Caps & Season Days`,
    `\u2022 /packconfig price=40 COMMON=38 RARE=30 MYTHIC=19 SHADOW=9 LEGENDARY=4 holo=25`,
    `\u2022 /setprice <item_id> <stars|free|priceless> [tg_id] \u2014 Set Telegram Stars price (0 = PRICELESS)`,
    `\u2022 /giftitem <tg_id> <item_id> \u2014 Instantly grant Store item (${itemIds})`,
    `\u2022 /gift <tg_id> cores=100 rp=50 card=<id> shadow=<id>`,
    `\u2022 /scenario list | toggle <id> on|off | /season day=<N> | reset | reset_leaderboard`,
    `\u2022 /ban <tg_id> [reason] | /unban <tg_id> | /ascend <tg_id> [rank] | /resetdb`,
    `\u2022 /cancel \u2014 Abort any active wizard`
  ].join("\n");
}
function formatCardsPage(db, page = 1) {
  const res = adminGetCardsPage(db, page, 8);
  const lines = res.cards.map((c, idx) => {
    const supply = c.maxSupply ? `${c.mintedCount ?? 0}/${c.maxSupply}` : `${c.mintedCount ?? 0}/\u221E`;
    return `${idx + 1}. ${c.name} \u2022 ${c.classType} \u2022 ${c.rarity} \u2022 ${c.starTier}\u2605 \u2022 ${c.atk}/${c.def}/${c.hp ?? 10} \u2022 ${c.effectId ?? "none"} \u2022 ${c.artMotifKey} \u2022 Sup ${supply}${c.active ? "" : " [OFF]"}`;
  });
  const rows = [];
  for (let i = 0; i < res.cards.length; i += 2) {
    const row = [];
    const c1 = res.cards[i];
    row.push(btn(`${i + 1}. ${c1.name.slice(0, 14)} (${c1.starTier}\u2605)`, `cd:s:${res.page}:${i}`));
    const c2 = res.cards[i + 1];
    if (c2) {
      row.push(btn(`${i + 2}. ${c2.name.slice(0, 14)} (${c2.starTier}\u2605)`, `cd:s:${res.page}:${i + 1}`));
    }
    rows.push(row);
  }
  rows.push([btn("\u2795 Create New Card", "menu:createcard"), btn("\u{1F5D1} DELETE ALL", "da:cards:1")]);
  const text = [
    `GLOBAL CARDS REGISTRY (Page ${res.page}/${res.totalPages} \xB7 Total ${res.totalCards})`,
    `Tap a card to inspect or edit:`,
    ...lines
  ].join("\n");
  return {
    text,
    replyMarkup: withNav(rows, {
      back: "menu:admin",
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: "menu:cards:"
    })
  };
}
function formatCardDetail(db, cardId) {
  const c = db.global_cards[cardId];
  if (!c) {
    return {
      text: `Card '${cardId}' no longer exists.`,
      replyMarkup: withNav([], { back: "menu:cards:1" })
    };
  }
  const existingVal = c.existingCount ?? c.mintedCount ?? 0;
  const supply = c.maxSupply ? `${existingVal}/${c.maxSupply} (Minted ${c.mintedCount ?? 0})` : `${existingVal}/Unlimited`;
  const inst = adminGetCardInstances(db, cardId);
  const odds = computeNormalizedPackOdds(Object.values(db.global_cards), db.pack_config);
  const cardOdds = odds.cards.find((entry) => entry.id === cardId);
  const effInfo = resolveCardEffectInfo(
    { effectId: c.effectId, effectParams: c.effectParams },
    db.effect_registry
  );
  const paramOverrideLine = c.effectParams && Object.keys(c.effectParams).length > 0 ? `
Effect Params Override: ${JSON.stringify(c.effectParams)} (${effInfo.effectSummary})` : "";
  const text = [
    `CARD DETAIL \xB7 ${c.name}`,
    `ID: ${c.id}`,
    `Class: ${c.classType} \xB7 Rarity: ${c.rarity} \xB7 Stars: ${c.starTier}\u2605`,
    `Stats: ATK ${c.atk} / DEF ${c.def} / HP ${c.hp ?? 10}`,
    `Effect: ${c.effectId ?? "None"}${effInfo.hasEffect ? ` (${effInfo.effectName})` : ""} \xB7 Art Motif: ${c.artMotifKey}${paramOverrideLine}`,
    `Weight: ${c.packWeight} (${cardOdds ? `${cardOdds.overallPct}% pull` : "0% pull"}) \xB7 Supply: ${supply} \xB7 Active: ${c.active ? "YES" : "NO"} \xB7 Starter: ${c.isStarter ? "YES" : "NO"}`,
    `Live Player Copies: ${inst.instances.length} (Edits sync automatically)`
  ].join("\n");
  return {
    text,
    replyMarkup: withNav(
      [
        [btn("\u2694\uFE0F Edit Stats", "cd:st"), btn("\u2B50 Edit Stars", "cd:sr")],
        [btn("\u{1F3F7} Edit Rarity", "cd:rr"), btn("\u2696\uFE0F Pull Weight / %", "cd:wt")],
        [btn("\u{1F3A8} Edit Art", "cd:at:1"), btn("\u2728 Edit Effect", "cd:ef:1")],
        [btn("\u2699\uFE0F Effect Params", "cd:ep"), btn("\u{1F4E6} Edit Supply", "cd:su")],
        [btn(c.active ? "\u{1F6AB} Disable Card" : "\u2705 Enable Card", "cd:tg"), btn(c.isStarter ? "\u2B50 Unset Starter" : "\u{1F31F} Mark Starter", "cd:str")],
        [btn(`\u{1F465} Instances (${inst.instances.length})`, "cd:vi"), btn("\u{1F9EC} Duplicate Variant", "cd:dv")],
        [btn("\u{1F5D1}\uFE0F Delete Card", "cd:dl")]
      ],
      { back: "menu:cards:1" }
    )
  };
}
var GAME_STAT_FIELDS = [
  // 0..11 preserved at exact indices for backwards compatibility
  { key: "baseCoreHp", label: "Player HP (Vessel)", step: 1, min: 6, max: 30, category: "cor" },
  { key: "liquidHpScale", label: "Liquid HP", step: 0.1, min: 0.6, max: 1.5, category: "cor" },
  { key: "perfectFitWarriorAtk", label: "PF Warrior", step: 1, min: 0, max: 5, category: "cor" },
  { key: "perfectFitSentinelDef", label: "PF Sentinel", step: 1, min: 0, max: 5, category: "cor" },
  { key: "perfectFitMageSpecial", label: "PF Mage", step: 1, min: 0, max: 5, category: "cor" },
  { key: "packPrice", label: "Pack Price", step: 5, min: 10, max: 500, category: "cor" },
  { key: "seasonTotalDays", label: "Season Days", step: 5, min: 15, max: 180, category: "cor" },
  { key: "awakeningHpThreshold", label: "Awaken Player HP", step: 1, min: 1, max: 8, category: "cor" },
  { key: "starScalingFactor", label: "Star Scale", step: 0.1, min: 0.5, max: 2, category: "cor" },
  { key: "statCapMultiplier", label: "Stat Cap", step: 0.1, min: 0.7, max: 1.5, category: "cor" },
  { key: "ascensionTopCap", label: "Ascend Cap", step: 5, min: 5, max: 200, category: "cor" },
  { key: "seasonNewGodsCap", label: "New Gods Cap", step: 1, min: 1, max: 50, category: "cor" },
  // 12.. Timers & Reconnect
  { key: "activationTimerSeconds", label: "Activation Secs", step: 5, min: 10, max: 45, category: "tim" },
  { key: "battleDeclareTimerSeconds", label: "Battle Declare Secs", step: 2, min: 5, max: 30, category: "tim" },
  { key: "clashRevealTimerSeconds", label: "Clash Reveal Secs", step: 5, min: 5, max: 45, category: "tim" },
  { key: "botFallbackSeconds", label: "Bot Fallback Secs", step: 2, min: 5, max: 30, category: "tim" },
  { key: "maxReconnectRetries", label: "Reconnect Retries", step: 1, min: 2, max: 10, category: "tim" },
  // 17.. Timeout Penalties
  { key: "timeoutPenaltyHp", label: "Timeout HP Loss", step: 1, min: 0, max: 8, category: "pen" },
  { key: "maxPenaltyHpPerRound", label: "Max Penalty/Rnd", step: 1, min: 0, max: 10, category: "pen" },
  // 19.. Tactical Bonuses & Caps
  { key: "totalTacticalBonusCap", label: "Total Bonus Cap", step: 1, min: 0, max: 8, category: "bon" },
  { key: "breachBonusValue", label: "Breach Val", step: 1, min: 0, max: 5, category: "bon" },
  { key: "breachBonusCap", label: "Breach Cap", step: 1, min: 0, max: 5, category: "bon" },
  { key: "directBreachValue", label: "Direct Breach Val", step: 1, min: 0, max: 5, category: "bon" },
  { key: "directBreachCap", label: "Direct Breach Cap", step: 1, min: 0, max: 5, category: "bon" },
  { key: "duelistEdgeValue", label: "Duelist Edge Val", step: 1, min: 0, max: 5, category: "bon" },
  { key: "duelistEdgeCap", label: "Duelist Edge Cap", step: 1, min: 0, max: 5, category: "bon" },
  { key: "guardHoldDefBonus", label: "Guard Hold DEF", step: 1, min: 0, max: 5, category: "bon" },
  { key: "guardHoldCap", label: "Guard Hold Cap", step: 1, min: 0, max: 5, category: "bon" },
  { key: "flankBonusValue", label: "Flank Val", step: 1, min: 0, max: 5, category: "bon" },
  { key: "flankBonusCap", label: "Flank Cap", step: 1, min: 0, max: 5, category: "bon" },
  { key: "elementEdgeValue", label: "Element Edge Val", step: 1, min: 0, max: 3, category: "bon" },
  { key: "elementEdgeCap", label: "Element Edge Cap", step: 1, min: 0, max: 3, category: "bon" },
  // 32.. Draw & Anti-Stalemate
  { key: "antiStalemateChipDamage", label: "Chip Damage", step: 1, min: 0, max: 3, category: "end" },
  { key: "antiStalemateDefDecayValue", label: "DEF Decay", step: 1, min: 0, max: 3, category: "end" },
  { key: "drawRpDelta", label: "Draw RP Delta", step: 1, min: -20, max: 20, category: "end" }
];
var GAME_BOOL_RULES = [
  { key: "pauseTimerOnReconnect", label: "Pause Timer on Reconnect", category: "tim" },
  { key: "exemptTimeoutPenaltyIfNoCards", label: "Exempt Penalty If No Cards", category: "pen" },
  { key: "mageSupportOnly", label: "Mage Support Only", category: "pal" },
  { key: "allowSlotSwaps", label: "Allow Front Swaps", category: "pal" },
  { key: "emptyOpeningOverflow", label: "Empty Opening Overflow", category: "pal" },
  { key: "mageBuffSurvivesClash", label: "Mage Buff Survives Clash", category: "pal" },
  { key: "elementsEnabled", label: "Elements Enabled", category: "bon" },
  { key: "breachBonusEnabled", label: "Breach Bonus", category: "bon" },
  { key: "directBreachEnabled", label: "Direct Breach", category: "bon" },
  { key: "duelistEdgeEnabled", label: "Duelist Edge", category: "bon" },
  { key: "guardHoldEnabled", label: "Guard Hold DEF", category: "bon" },
  { key: "flankBonusEnabled", label: "Flank Bonus", category: "bon" },
  { key: "elementEdgeEnabled", label: "Element Edge", category: "bon" },
  { key: "antiStalemateChipEnabled", label: "Anti-Stalemate Chip", category: "end" },
  { key: "antiStalemateDefDecayEnabled", label: "Anti-Stalemate DEF Decay", category: "end" },
  { key: "drawPreserveStreak", label: "Draw Preserves Streak", category: "end" },
  { key: "unlimitedRounds", label: "Unlimited Rounds", category: "end" }
];
var GAME_ENUM_RULES = [
  { key: "defaultPairing", label: "Default Pairing", options: ["ALIGNED", "SWAPPED"], category: "pal" },
  { key: "twoVsOneAttackOrder", label: "2v1 Order", options: ["LEFT_FIRST", "RIGHT_FIRST"], category: "pal" },
  { key: "practiceBotDifficulty", label: "Practice Bot", options: ["PASSIVE", "EASY", "MEDIUM"], category: "pal" }
];
var FEATURE_FLAG_KEYS = Object.keys(DEFAULT_FEATURE_FLAGS);
function resolveMergedGameConfig(db) {
  return {
    ...DEFAULT_GAME_CONFIG,
    ...db.game_config ?? {},
    featureFlags: {
      ...DEFAULT_FEATURE_FLAGS,
      ...db.game_config?.featureFlags ?? {}
    }
  };
}
function formatGlobalStatsText(db, category) {
  const gc = resolveMergedGameConfig(db);
  const pc = db.pack_config;
  const sc = ensureStoreConfig(db);
  const onOff = (b) => b ? "ON" : "OFF";
  const flags = gc.featureFlags ?? DEFAULT_FEATURE_FLAGS;
  const enabledFlagsCount = FEATURE_FLAG_KEYS.filter((k) => flags[k] !== false).length;
  if (category === "tim") {
    return [
      `GLOBAL RULES \xB7 TIMERS & RECONNECT`,
      `\u2022 Activation Timer: ${gc.activationTimerSeconds}s (max 45s total/turn)`,
      `\u2022 Battle Declare Timer: ${gc.battleDeclareTimerSeconds}s`,
      `\u2022 Clash Reveal Window: ${gc.clashRevealTimerSeconds}s`,
      `\u2022 1v1 Bot Fallback: ${gc.botFallbackSeconds}s`,
      `\u2022 Pause Timer on Reconnect: ${onOff(gc.pauseTimerOnReconnect)} \xB7 Retries: ${gc.maxReconnectRetries}`,
      `Tap a setting below to adjust or toggle:`
    ].join("\n");
  }
  if (category === "pen") {
    return [
      `GLOBAL RULES \xB7 TIMEOUT PENALTIES`,
      `\u2022 Timeout Penalty: -${gc.timeoutPenaltyHp} Player HP`,
      `\u2022 Max Penalty Per Round: -${gc.maxPenaltyHpPerRound} HP`,
      `\u2022 Exempt If No Playable Cards: ${onOff(gc.exemptTimeoutPenaltyIfNoCards)}`
    ].join("\n");
  }
  if (category === "pal") {
    return [
      `GLOBAL RULES \xB7 PALACE-OPENINGS BOARD`,
      `\u2022 Mage Chamber Support-Only: ${onOff(gc.mageSupportOnly)}`,
      `\u2022 Allow Front Slot Swaps: ${onOff(gc.allowSlotSwaps)}`,
      `\u2022 Empty Opening Overflow (Mage \u2192 Player HP): ${onOff(gc.emptyOpeningOverflow)}`,
      `\u2022 Mage Buff Survives Clash: ${onOff(gc.mageBuffSurvivesClash)}`,
      `\u2022 Default Pairing: ${gc.defaultPairing} \xB7 2v1 Order: ${gc.twoVsOneAttackOrder}`,
      `\u2022 Practice Bot Difficulty: ${gc.practiceBotDifficulty}`
    ].join("\n");
  }
  if (category === "bon") {
    return [
      `GLOBAL RULES \xB7 TACTICAL BONUSES & CAPS`,
      `\u2022 Total Tactical Bonus Cap: +${gc.totalTacticalBonusCap} per attack`,
      `\u2022 Elements Enabled: ${onOff(gc.elementsEnabled)}`,
      `\u2022 Breach: ${onOff(gc.breachBonusEnabled)} (+${gc.breachBonusValue}/cap ${gc.breachBonusCap})`,
      `\u2022 Direct Breach: ${onOff(gc.directBreachEnabled)} (+${gc.directBreachValue}/cap ${gc.directBreachCap})`,
      `\u2022 Duelist Edge: ${onOff(gc.duelistEdgeEnabled)} (+${gc.duelistEdgeValue}/cap ${gc.duelistEdgeCap})`,
      `\u2022 Guard Hold DEF: ${onOff(gc.guardHoldEnabled)} (+${gc.guardHoldDefBonus}/cap ${gc.guardHoldCap})`,
      `\u2022 Flank Bonus: ${onOff(gc.flankBonusEnabled)} (+${gc.flankBonusValue}/cap ${gc.flankBonusCap})`,
      `\u2022 Element Edge: ${onOff(gc.elementEdgeEnabled)} (+${gc.elementEdgeValue}/cap ${gc.elementEdgeCap})`
    ].join("\n");
  }
  if (category === "end") {
    return [
      `GLOBAL RULES \xB7 ANTI-STALEMATE & DRAW / ENDLESS`,
      `\u2022 Unlimited Rounds Until Winner/Draw: ${onOff(gc.unlimitedRounds)}`,
      `\u2022 Anti-Stalemate Chip Damage: ${onOff(gc.antiStalemateChipEnabled)} (${gc.antiStalemateChipDamage} dmg)`,
      `\u2022 Anti-Stalemate DEF Decay: ${onOff(gc.antiStalemateDefDecayEnabled)} (-${gc.antiStalemateDefDecayValue} DEF on hold)`,
      `\u2022 Simultaneous 0 HP Draw RP Delta: ${gc.drawRpDelta} RP \xB7 Preserve Streak: ${onOff(gc.drawPreserveStreak)}`
    ].join("\n");
  }
  if (category === "flg") {
    return [
      `GLOBAL RULES \xB7 FEATURE FLAGS (${enabledFlagsCount}/${FEATURE_FLAG_KEYS.length} ON)`,
      ...FEATURE_FLAG_KEYS.map((k) => `\u2022 ${k}: ${onOff(flags[k] !== false)}`)
    ].join("\n");
  }
  const storeLines = STORE_CATALOG.map((it) => {
    const price = sc.priceOverrides[it.id] ?? it.defaultStars;
    return `${it.id}: ${price === 0 ? "PRICELESS (0\u2605)" : `${price}\u2605`}`;
  }).join(" | ");
  return [
    `GLOBAL GAME STATS & BALANCE CONFIG`,
    `1. Player HP (Vessel): ${gc.baseCoreHp} \xB7 2. Liquid HP Scale: ${gc.liquidHpScale}x`,
    `3. PF Warrior: +${gc.perfectFitWarriorAtk} \xB7 4. PF Sentinel: +${gc.perfectFitSentinelDef} \xB7 5. PF Mage: +${gc.perfectFitMageSpecial}`,
    `6. Pack Price: ${gc.packPrice} Cores \xB7 7. Season Days: ${gc.seasonTotalDays}d`,
    `8. Awakening Player HP Threshold: <=${gc.awakeningHpThreshold} HP`,
    `9. Star Scale: ${gc.starScalingFactor}x \xB7 10. Stat Cap Mult: ${gc.statCapMultiplier}x`,
    `11. Ascension Top Cap: Top ${gc.ascensionTopCap} \xB7 12. New Gods Cap: ${gc.seasonNewGodsCap}`,
    `Palace Timers: Act ${gc.activationTimerSeconds}s / Decl ${gc.battleDeclareTimerSeconds}s \xB7 Timeout -${gc.timeoutPenaltyHp} HP (Cap ${gc.maxPenaltyHpPerRound}) \xB7 Bot ${gc.botFallbackSeconds}s`,
    `Palace Rules: MageSupportOnly=${onOff(gc.mageSupportOnly)} \xB7 Default=${gc.defaultPairing} \xB7 2v1=${gc.twoVsOneAttackOrder} \xB7 BonusCap=+${gc.totalTacticalBonusCap} \xB7 Unlimited=${onOff(gc.unlimitedRounds)}`,
    `Feature Flags Active: ${enabledFlagsCount}/${FEATURE_FLAG_KEYS.length}`,
    `Pack Odds: C ${pc.rarityWeights.COMMON}% / R ${pc.rarityWeights.RARE}% / M ${pc.rarityWeights.MYTHIC}% / S ${pc.rarityWeights.SHADOW}% / L ${pc.rarityWeights.LEGENDARY}%`,
    `Store Stars: ${storeLines}`
  ].join("\n");
}
function buildGlobalStatsMenu(db, category) {
  const rows = [];
  if (!category) {
    rows.push([btn("\u23F1 Timers & Reconnect", "gs:c:tim"), btn("\u26A0\uFE0F Timeouts & -3 HP", "gs:c:pen")]);
    rows.push([btn("\u{1F3F0} Palace Board Rules", "gs:c:pal"), btn("\u2694\uFE0F Tactical Bonuses", "gs:c:bon")]);
    rows.push([btn("\u267E\uFE0F Draw & Endless", "gs:c:end"), btn("\u{1F6A9} Feature Flags", "gs:c:flg")]);
    rows.push([btn("\u{1F48E} Core Economy & Season Stats", "gs:c:cor")]);
    rows.push([btn("\u{1F5D1}\uFE0F Reset All Stats to Defaults", "gs:rst")]);
    return withNav(rows, { back: "menu:admin" });
  }
  const gc = db ? resolveMergedGameConfig(db) : DEFAULT_GAME_CONFIG;
  if (category === "flg") {
    const flags = gc.featureFlags ?? DEFAULT_FEATURE_FLAGS;
    for (let i = 0; i < FEATURE_FLAG_KEYS.length; i += 2) {
      const row = [];
      for (let j = 0; j < 2 && i + j < FEATURE_FLAG_KEYS.length; j += 1) {
        const fk = FEATURE_FLAG_KEYS[i + j];
        const isOn = flags[fk] !== false;
        row.push(btn(`${isOn ? "\u{1F7E2}" : "\u{1F534}"} ${fk}`, `gs:fl:${i + j}`));
      }
      rows.push(row);
    }
    return withNav(rows, { back: "menu:stats" });
  }
  const bools = GAME_BOOL_RULES.map((b, idx) => ({ ...b, idx })).filter((b) => b.category === category);
  for (let i = 0; i < bools.length; i += 2) {
    const row = [];
    for (let j = 0; j < 2 && i + j < bools.length; j += 1) {
      const b = bools[i + j];
      const cur = Boolean(gc[b.key]);
      row.push(btn(`${cur ? "\u2705" : "\u274C"} ${b.label}`, `gs:tb:${b.idx}`));
    }
    rows.push(row);
  }
  const enums = GAME_ENUM_RULES.map((e, idx) => ({ ...e, idx })).filter((e) => e.category === category);
  for (const e of enums) {
    rows.push([btn(`\u{1F501} ${e.label}: ${String(gc[e.key] ?? e.options[0])}`, `gs:ce:${e.idx}`)]);
  }
  const nums = GAME_STAT_FIELDS.map((f, idx) => ({ ...f, idx })).filter((f) => f.category === category);
  for (let i = 0; i < nums.length; i += 2) {
    const row = [];
    for (let j = 0; j < 2 && i + j < nums.length; j += 1) {
      const f = nums[i + j];
      row.push(btn(`${f.label} (${String(gc[f.key] ?? "")})`, `gs:f:${f.idx}`));
    }
    rows.push(row);
  }
  return withNav(rows, { back: "menu:stats" });
}
function formatPlayersPage(db, page = 1) {
  const res = adminGetPlayersPage(db, page, 8);
  const lines = res.players.map(
    (p, idx) => `${idx + 1}. ${p.username} (${p.telegram_id}) \u2022 ${p.rank} (${p.rp} RP) \u2022 ${p.wins}W/${p.losses}L \u2022 ${p.cores} Cores${p.banned ? " [BANNED]" : p.flagged_review ? " [FLAG]" : ""}`
  );
  const rows = [];
  for (let i = 0; i < res.players.length; i += 2) {
    const row = [];
    const p1 = res.players[i];
    row.push(btn(`${i + 1}. ${p1.username.slice(0, 12)} (${p1.rank})`, `pl:s:${res.page}:${i}`));
    const p2 = res.players[i + 1];
    if (p2) {
      row.push(btn(`${i + 2}. ${p2.username.slice(0, 12)} (${p2.rank})`, `pl:s:${res.page}:${i + 1}`));
    }
    rows.push(row);
  }
  return {
    text: [
      `PLAYERS DIRECTORY (Page ${res.page}/${res.totalPages} \xB7 Total ${res.totalPlayers})`,
      res.players.length > 0 ? "Select a player to view profile & actions:" : "No registered players yet.",
      ...lines
    ].join("\n"),
    replyMarkup: withNav(rows, {
      back: "menu:admin",
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: "pl:p:"
    })
  };
}
function formatPlayerDetail(db, tgId) {
  const pr = buildPlayerReport(db, tgId);
  if (!pr) {
    return {
      text: `Player ${tgId} not found.`,
      replyMarkup: withNav([], { back: "pl:p:1" })
    };
  }
  const p = pr.player;
  const text = [
    `PLAYER PROFILE \xB7 ${p.username} (${p.telegram_id})`,
    `Rank: ${p.rank} (${p.rp} RP \xB7 Ladder #${p.ladderRank}) \xB7 W/L: ${p.wins}/${p.losses} \xB7 Streak: ${p.streak}`,
    `Cores: ${p.cores} \xB7 Ascension: ${p.ascension_status}${p.divine_rank ? ` (${p.divine_rank})` : ""}`,
    `Inventory: ${pr.cardsCount} Cards \xB7 ${pr.shadowCardsCount} Shadows \xB7 Battles: ${pr.battles.length}`,
    `Status: ${p.banned ? `BANNED (${p.ban_reason})` : "ACTIVE"} \xB7 Flagged: ${p.flagged_review ? p.flag_reason : "NO"}`,
    `Ledger Drift: ${pr.ledgerDrift.hasDrift ? "ALERT" : "CLEAN"}`
  ].join("\n");
  return {
    text,
    replyMarkup: withNav(
      [
        [btn("\u{1F48E} Edit RP / Cores", "pl:ed"), btn("\u{1F381} Gift Card", "pl:gc:1")],
        [btn("\u{1F311} Gift Shadow Card", "pl:gs:1"), btn("\u2B50 Gift Store Item", "pl:gi")],
        [
          btn(p.flagged_review ? "\u{1F3F3}\uFE0F Unflag" : "\u{1F6A9} Flag Review", "pl:fl"),
          btn(p.banned ? "\u{1F513} Unban Player" : "\u26D4 Ban Player", p.banned ? "pl:ub" : "pl:bn")
        ],
        [btn("\u{1F451} Ascend God", "pl:as"), btn("\u{1F504} Reset Season Rank", "pl:rs")],
        [btn("\u{1F5D1}\uFE0F Wipe Player Data", "pl:wp")]
      ],
      { back: "pl:p:1" }
    )
  };
}
function formatBotsPage(db, page = 1) {
  const res = adminGetBotsPage(db, page, 8);
  const lines = res.bots.map(
    (b, idx) => `${idx + 1}. ${b.name} \u2022 ${b.rank} \u2022 ${b.difficulty} \u2022 Deck ${b.deckCardIds.length}/5 \u2022 ${b.wins}W/${b.losses}L \u2022 ${b.active ? "ACTIVE" : "OFF"}`
  );
  const rows = [];
  for (let i = 0; i < res.bots.length; i += 2) {
    const row = [];
    const b1 = res.bots[i];
    row.push(btn(`${i + 1}. ${b1.name.slice(0, 12)} (${b1.rank})`, `bt:s:${res.page}:${i}`));
    const b2 = res.bots[i + 1];
    if (b2) {
      row.push(btn(`${i + 2}. ${b2.name.slice(0, 12)} (${b2.rank})`, `bt:s:${res.page}:${i + 1}`));
    }
    rows.push(row);
  }
  rows.push([btn("\u2795 Create New Bot", "bt:new"), btn("\u{1F5D1} DELETE ALL", "da:bots:1")]);
  return {
    text: [
      `ARENA BOTS ROSTER (Page ${res.page}/${res.totalPages} \xB7 Total ${res.totalBots})`,
      `Active bots serve Matchmaking 10s fallback & rank-scaled duels:`,
      ...lines
    ].join("\n"),
    replyMarkup: withNav(rows, {
      back: "menu:admin",
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: "bt:p:"
    })
  };
}
function formatBotDetail(db, botId) {
  hydrateDbDefaults(db);
  const b = db.bots_registry?.[botId];
  if (!b) {
    return { text: `Bot '${botId}' not found.`, replyMarkup: withNav([], { back: "bt:p:1" }) };
  }
  const deckNames = b.deckCardIds.map((id) => db.global_cards[id]?.name ?? id).join(", ");
  return {
    text: [
      `BOT PROFILE \xB7 ${b.name}`,
      `ID: ${b.bot_id}`,
      `Rank: ${b.rank} \xB7 Difficulty: ${b.difficulty} \xB7 Active: ${b.active ? "YES" : "NO"}`,
      `Record: ${b.wins}W / ${b.losses}L`,
      `5-Card Deck: ${deckNames}`
    ].join("\n"),
    replyMarkup: withNav(
      [
        [btn("\u{1F3C5} Edit Rank", "bt:er"), btn("\u2699\uFE0F Edit Difficulty", "bt:ed")],
        [btn("\u{1F0CF} Edit 5-Card Deck", "bt:dk:1"), btn(b.active ? "\u{1F6AB} Disable Bot" : "\u2705 Enable Bot", "bt:tg")],
        [btn("\u{1F504} Reset W/L", "bt:rw"), btn("\u{1F5D1}\uFE0F Delete Bot", "bt:dl")]
      ],
      { back: "bt:p:1" }
    )
  };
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
function formatAuditLogsPage(db, page = 1, actionFilter) {
  const cleanFilter = actionFilter && actionFilter !== "ALL" ? actionFilter.toUpperCase() : void 0;
  const res = adminGetAuditLogsPage(db, page, 8, cleanFilter ? { action: cleanFilter } : void 0);
  const lines = res.logs.map(
    (l, i) => `${i + 1}. [${l.result}] ${l.action} -> ${l.target} by ${l.admin_id} (${l.timestamp.slice(0, 16).replace("T", " ")})`
  );
  const filterRow = [
    btn(cleanFilter ? "ALL" : "\u2022 ALL", "au:f:ALL:1"),
    btn("CARD", "au:f:CARD:1"),
    btn("EFFECT", "au:f:EFFECT:1"),
    btn("STORE", "au:f:STORE:1"),
    btn("BATTLE", "au:f:BATTLE:1")
  ];
  return {
    text: [
      `ADMIN AUDIT LOGS (${cleanFilter ?? "ALL"} \xB7 Page ${res.page}/${res.totalPages} \xB7 Total ${res.totalLogs})`,
      ...lines.length > 0 ? lines : ["No matching audit logs."]
    ].join("\n"),
    replyMarkup: withNav([filterRow], {
      back: "menu:admin",
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: cleanFilter ? `au:f:${cleanFilter}:` : "au:p:"
    })
  };
}
function formatEffectsPage(db, page = 1) {
  const res = adminGetEffectsPage(db, page, 8);
  const lines = res.effects.map(
    (e, i) => `${i + 1}. ${e.enabled ? "\u2705" : "\u{1F6AB}"} ${e.name} \xB7 ${e.trigger_phase} \xB7 ${e.target} (used by ${e.usedCount})`
  );
  const rows = res.effects.map((e, i) => [
    btn(`${e.enabled ? "\u2705" : "\u{1F6AB}"} ${e.name.slice(0, 20)} (${e.usedCount} cards)`, `ef:i:${res.page}:${i}`)
  ]);
  rows.push([btn("\u2795 Create Custom Effect", "menu:createeffect"), btn("\u{1F5D1} DELETE ALL", "da:effects:1")]);
  return {
    text: [
      `EFFECTS REGISTRY (Page ${res.page}/${res.totalPages} \xB7 Total ${res.totalEffects})`,
      ...lines.length > 0 ? lines : ["No effects registered."]
    ].join("\n"),
    replyMarkup: withNav(rows, {
      back: "menu:admin",
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: "ef:p:"
    })
  };
}
function formatActiveBattlesPage(db, page = 1) {
  const res = adminListActiveBattles(db, page, 8);
  const lines = res.battles.map(
    (b, i) => `${i + 1}. ${b.battle_id.slice(0, 12)} \xB7 ${b.mode} \xB7 T${b.turn} \xB7 ${b.status} (${b.usernames.join(" vs ")})`
  );
  const rows = res.battles.map((b, i) => [
    btn(`\u2694\uFE0F End: ${b.battle_id.slice(0, 10)} (${b.mode})`, `ba:i:${res.page}:${i}`)
  ]);
  return {
    text: [
      `ACTIVE / STUCK BATTLES (Page ${res.page}/${res.totalPages} \xB7 Total ${res.totalActive})`,
      ...lines.length > 0 ? lines : ["No active or stuck battles right now."]
    ].join("\n"),
    replyMarkup: withNav(rows, {
      back: "menu:admin",
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: "ba:p:"
    })
  };
}
function formatAntiCheatLogsPage(db, page = 1, severity) {
  const cleanSev = severity && severity !== "ALL" ? severity.toUpperCase() : void 0;
  const res = adminGetAntiCheatLogsPage(db, page, 8, cleanSev ? { severity: cleanSev } : void 0);
  const lines = res.logs.map(
    (l, i) => `${i + 1}. [${l.severity}] ${l.event_type} \xB7 tg:${l.telegram_id} \xB7 ${l.details.slice(0, 50)}`
  );
  const filterRow = [
    btn(cleanSev ? "ALL" : "\u2022 ALL", "ac:s:ALL:1"),
    btn("HIGH", "ac:s:HIGH:1"),
    btn("MEDIUM", "ac:s:MEDIUM:1"),
    btn("LOW", "ac:s:LOW:1")
  ];
  return {
    text: [
      `ANTI-CHEAT LOGS (${cleanSev ?? "ALL"} \xB7 Page ${res.page}/${res.totalPages} \xB7 Total ${res.totalLogs})`,
      ...lines.length > 0 ? lines : ["No anti-cheat events recorded."]
    ].join("\n"),
    replyMarkup: withNav([filterRow], {
      back: "menu:admin",
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: cleanSev ? `ac:s:${cleanSev}:` : "ac:p:"
    })
  };
}
function buildCreateCardPreviewText(draft) {
  const rarity = String(draft.rarity ?? "COMMON");
  const stars = Math.max(0, Math.min(5, Number(draft.starTier ?? 0)));
  const b = CARD_STAT_BUDGETS[rarity]?.[stars] ?? CARD_STAT_BUDGETS.COMMON[0];
  const atk = Number(draft.atk ?? 0);
  const def = Number(draft.def ?? 0);
  const hp = Number(draft.hp ?? 0);
  const overCap = atk > b.maxAtk || def > b.maxDef || hp > b.maxHp || atk + def + hp > b.maxTotal;
  return [
    `CREATE CARD \xB7 REVIEW SUMMARY`,
    `Name: ${String(draft.name ?? "Unnamed")}`,
    `Class: ${String(draft.classType ?? "WARRIOR")} \xB7 Rarity: ${rarity} \xB7 Stars: ${stars}\u2605`,
    `Stats: ATK ${atk} / DEF ${def} / HP ${hp}${overCap ? " \u26A1 (Admin Override)" : ""}`,
    `Art Motif: ${String(draft.artMotifKey ?? "auto")} \xB7 Color: ${String(draft.visualColor ?? "Auto")}`,
    `Effect: ${String(draft.effectId ?? "None")}${draft.effectParams ? ` \xB7 Params: ${JSON.stringify(draft.effectParams)}` : ""}`,
    `Pack Weight: ${String(draft.packWeight ?? 10)} \xB7 Max Upgrade: ${String(draft.maxUpgradeCap ?? 5)} \xB7 Burn Value: ${String(draft.burnValue ?? 15)}`,
    `Shadow Extractable: ${draft.shadowExtractable === false ? "No" : "Yes"} \xB7 Starter: ${draft.isStarter ? "YES" : "No"} \xB7 Supply: ${draft.maxSupply ? String(draft.maxSupply) : "Unlimited"}`,
    draft.mythicPenalty ? `Mythic Penalty: ${String(draft.mythicPenalty)}` : `Mythic Penalty: None`
  ].filter(Boolean).join("\n");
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
      const cbRes = await fetch(`${base}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: callbackQueryId })
      });
      if (!cbRes.ok) {
        const bodyText = await cbRes.text().catch(() => "");
        console.error(JSON.stringify({ level: "ERROR", source: "telegram-bot", op: "answerCallbackQuery", status: cbRes.status, detail: bodyText.slice(0, 300) }));
      }
    } catch (err) {
      console.error(JSON.stringify({ level: "ERROR", source: "telegram-bot", op: "answerCallbackQuery", message: err instanceof Error ? err.message : String(err) }));
    }
  }
  try {
    const sendRes = await fetch(`${base}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: reply.chatId,
        text: reply.text.slice(0, 4e3),
        ...reply.replyMarkup ? { reply_markup: reply.replyMarkup } : {}
      })
    });
    if (!sendRes.ok) {
      const bodyText = await sendRes.text().catch(() => "");
      console.error(JSON.stringify({ level: "ERROR", source: "telegram-bot", op: "sendMessage", chatId: reply.chatId, status: sendRes.status, detail: bodyText.slice(0, 300) }));
    }
  } catch (err) {
    console.error(JSON.stringify({ level: "ERROR", source: "telegram-bot", op: "sendMessage", chatId: reply.chatId, message: err instanceof Error ? err.message : String(err) }));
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
      hydrateDbDefaults(db);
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
    try {
      await store.runTransaction((db) => {
        hydrateDbDefaults(db);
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
    } catch (err) {
      console.error(JSON.stringify({ level: "ERROR", source: "telegram-bot", op: "logUnauthorized", message: err instanceof Error ? err.message : String(err) }));
    }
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
    hydrateDbDefaults(db);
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
      const wiz2 = db.bot_sessions[sessionKey];
      if (data === "m:noop") {
        return;
      }
      if (data === "menu:admin") {
        clearWizard();
        reply(formatSummaryText(db), buildAdminMainMenu());
        return;
      }
      if (data === "menu:help") {
        clearWizard();
        reply(formatAdminHelpText(), withNav([], { back: "menu:admin", includeCancel: false }));
        return;
      }
      if (data === "menu:cancel") {
        clearWizard();
        reply("Active wizard cancelled.", buildAdminMainMenu());
        return;
      }
      if (data.startsWith("menu:cards:")) {
        const pageNum = Math.max(1, Number(data.slice("menu:cards:".length)) || 1);
        const view = formatCardsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("cd:s:")) {
        const [, , pStr, idxStr] = data.split(":");
        const pageRes = adminGetCardsPage(db, Number(pStr) || 1, 8);
        const card = pageRes.cards[Number(idxStr) || 0];
        if (!card) {
          reply("Card no longer on page.", buildAdminMainMenu());
          return;
        }
        setWizard("editcard", 0, { cardId: card.id });
        const detail = formatCardDetail(db, card.id);
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === "cd:d" && wiz2?.draft.cardId) {
        const detail = formatCardDetail(db, String(wiz2.draft.cardId));
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === "cd:st" && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const b = CARD_STAT_BUDGETS[card.rarity]?.[card.starTier] ?? CARD_STAT_BUDGETS.COMMON[0];
        setWizard("editcard", 10, { cardId: card.id });
        reply(
          `EDIT STATS \xB7 ${card.name} (${card.rarity} ${card.starTier}\u2605)
Current: ATK ${card.atk} / DEF ${card.def} / HP ${card.hp ?? 10}
Allowed Budget: Total ${b.minTotal}..${b.maxTotal} (Max ATK ${b.maxAtk}, DEF ${b.maxDef}, HP ${b.maxHp})
Tap a preset or type "ATK DEF HP":`,
          withNav(
            [
              [btn("Low Budget", "cd:sp:low"), btn("Balanced", "cd:sp:mid"), btn("Max Budget", "cd:sp:high")]
            ],
            { back: "cd:d" }
          )
        );
        return;
      }
      if (data.startsWith("cd:sp:") && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const b = CARD_STAT_BUDGETS[card.rarity]?.[card.starTier] ?? CARD_STAT_BUDGETS.COMMON[0];
        const tier = data.slice("cd:sp:".length);
        const atk = tier === "low" ? Math.max(2, b.maxAtk - 2) : tier === "high" ? b.maxAtk : Math.max(2, b.maxAtk - 1);
        const def = tier === "low" ? Math.max(2, b.maxDef - 2) : tier === "high" ? b.maxDef : Math.max(2, b.maxDef - 1);
        const hp = Math.min(b.maxHp, Math.max(6, (tier === "high" ? b.maxTotal : Math.round((b.minTotal + b.maxTotal) / 2)) - atk - def));
        setWizard("editcard", 99, { cardId: card.id, pendingPatch: { atk, def, hp }, summary: `Stats -> ATK ${atk} / DEF ${def} / HP ${hp}` });
        reply(
          `CONFIRM CARD EDIT
Card: ${card.name}
Change: ATK ${atk} / DEF ${def} / HP ${hp}
(Live player instances will sync automatically)`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data === "cd:sr" && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        reply(
          `EDIT STARS \xB7 ${card.name} (Current: ${card.starTier}\u2605)`,
          withNav(
            [
              [btn("0\u2605", "cd:sr:0"), btn("1\u2605", "cd:sr:1"), btn("2\u2605", "cd:sr:2")],
              [btn("3\u2605", "cd:sr:3"), btn("4\u2605", "cd:sr:4"), btn("5\u2605", "cd:sr:5")]
            ],
            { back: "cd:d" }
          )
        );
        return;
      }
      if (data.startsWith("cd:sr:") && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const stars = Number(data.slice("cd:sr:".length));
        setWizard("editcard", 99, { cardId: card.id, pendingPatch: { starTier: stars }, summary: `Star Tier -> ${stars}\u2605` });
        reply(
          `CONFIRM CARD EDIT
Card: ${card.name}
Change: Star Tier -> ${stars}\u2605`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data.startsWith("cd:at:") && wiz2?.draft.cardId) {
        const pageNum = Math.max(1, Number(data.slice("cd:at:".length)) || 1);
        const perPage = 6;
        const totalPages = Math.max(1, Math.ceil(ALL_CARD_ART_MOTIF_KEYS.length / perPage));
        const safeP = Math.min(totalPages, pageNum);
        const slice = ALL_CARD_ART_MOTIF_KEYS.slice((safeP - 1) * perPage, safeP * perPage);
        const rows = [];
        for (let i = 0; i < slice.length; i += 2) {
          const row = [btn(slice[i], `cd:as:${(safeP - 1) * perPage + i}`)];
          if (slice[i + 1]) row.push(btn(slice[i + 1], `cd:as:${(safeP - 1) * perPage + i + 1}`));
          rows.push(row);
        }
        reply(
          `CHOOSE ART MOTIF (Page ${safeP}/${totalPages}):`,
          withNav(rows, { back: "cd:d", page: safeP, totalPages, pagePrefix: "cd:at:" })
        );
        return;
      }
      if (data.startsWith("cd:as:") && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        const motif = ALL_CARD_ART_MOTIF_KEYS[Number(data.slice("cd:as:".length))];
        if (!card || !motif) return;
        setWizard("editcard", 99, { cardId: card.id, pendingPatch: { artMotifKey: motif }, summary: `Art Motif -> ${motif}` });
        reply(
          `CONFIRM CARD EDIT
Card: ${card.name}
Change: Art Motif -> ${motif}`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data.startsWith("cd:ef:") && wiz2?.draft.cardId) {
        const pageNum = Math.max(1, Number(data.slice("cd:ef:".length)) || 1);
        const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
        const perPage = 6;
        const totalPages = Math.max(1, Math.ceil(effs.length / perPage));
        const safeP = Math.min(totalPages, pageNum);
        const slice = effs.slice((safeP - 1) * perPage, safeP * perPage);
        const rows = slice.map((e, i) => [btn(`${e.name} (${e.trigger_phase})`, `cd:es:${(safeP - 1) * perPage + i}`)]);
        rows.push([btn("\u{1F6AB} Remove Effect (None)", "cd:es:none")]);
        reply(
          `CHOOSE EFFECT (Page ${safeP}/${totalPages}):`,
          withNav(rows, { back: "cd:d", page: safeP, totalPages, pagePrefix: "cd:ef:" })
        );
        return;
      }
      if (data.startsWith("cd:es:") && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const sel = data.slice("cd:es:".length);
        const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
        const eff = sel === "none" ? null : effs[Number(sel)];
        const patch = eff ? { effectId: eff.effect_id } : { effectId: void 0 };
        if (card.rarity === "MYTHIC" && eff && !card.mythicPenalty) {
          patch.mythicPenalty = "Recoil -1 Core";
        }
        setWizard("editcard", 99, {
          cardId: card.id,
          pendingPatch: patch,
          summary: `Effect -> ${eff ? eff.name : "None"}`
        });
        reply(
          `CONFIRM CARD EDIT
Card: ${card.name}
Change: Effect -> ${eff ? eff.effect_id : "None"}`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data === "cd:rr" && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        reply(
          `EDIT RARITY \xB7 ${card.name} (Current: ${card.rarity})`,
          withNav(
            [
              [btn("COMMON", "cd:rr:COMMON"), btn("RARE", "cd:rr:RARE")],
              [btn("MYTHIC", "cd:rr:MYTHIC"), btn("LEGENDARY", "cd:rr:LEGENDARY")],
              [btn("SHADOW", "cd:rr:SHADOW")]
            ],
            { back: "cd:d" }
          )
        );
        return;
      }
      if (data.startsWith("cd:rr:") && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const rarity = data.slice("cd:rr:".length);
        setWizard("editcard", 99, { cardId: card.id, pendingPatch: { rarity }, summary: `Rarity -> ${rarity}` });
        reply(
          `CONFIRM CARD EDIT
Card: ${card.name}
Change: Rarity -> ${rarity}`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data === "cd:wt" && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const odds = computeNormalizedPackOdds(Object.values(db.global_cards), db.pack_config);
        const curEntry = odds.cards.find((e) => e.id === card.id);
        setWizard("editcard", 11, { cardId: card.id });
        reply(
          `EDIT PACK WEIGHT / PULL % \xB7 ${card.name}
Current Weight: ${card.packWeight} (Est. Pull: ${curEntry ? `${curEntry.overallPct}%` : "0%"})
Tap a preset or reply with a number >= 0 (0 excludes from packs):`,
          withNav(
            [
              [btn("0 (Exclude)", "cd:wt:0"), btn("5", "cd:wt:5"), btn("10", "cd:wt:10")],
              [btn("25", "cd:wt:25"), btn("50", "cd:wt:50"), btn("100", "cd:wt:100")]
            ],
            { back: "cd:d" }
          )
        );
        return;
      }
      if (data.startsWith("cd:wt:") && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const packWeight = Math.max(0, Number(data.slice("cd:wt:".length)) || 0);
        const previewCards = Object.values(db.global_cards).map(
          (gc) => gc.id === card.id ? { ...gc, packWeight } : gc
        );
        const previewOdds = computeNormalizedPackOdds(previewCards, db.pack_config);
        const nextEntry = previewOdds.cards.find((e) => e.id === card.id);
        setWizard("editcard", 99, {
          cardId: card.id,
          pendingPatch: { packWeight },
          summary: `Pack Weight -> ${packWeight} (~${nextEntry?.overallPct ?? 0}%)`
        });
        reply(
          `CONFIRM CARD EDIT
Card: ${card.name}
Pack Weight -> ${packWeight} (Est. Pull Rate: ${nextEntry?.overallPct ?? 0}%)`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data === "cd:ep" && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        if (!card.effectId) {
          reply(
            `${card.name} currently has No Effect attached. Attach an Effect first!`,
            withNav([[btn("\u2728 Attach Effect", "cd:ef:1")]], { back: "cd:d" })
          );
          return;
        }
        const eff = db.effect_registry[card.effectId];
        setWizard("editcard", 12, { cardId: card.id });
        reply(
          `EDIT EFFECT PARAMS \xB7 ${card.name}
Effect: ${eff?.name ?? card.effectId}
Default Params: ${JSON.stringify(eff?.params ?? {})}
Current Card Override: ${card.effectParams ? JSON.stringify(card.effectParams) : "None (Using defaults)"}
Tap a preset or reply with "atkBoost=3 piercePct=50" or {"atkBoost":3}:`,
          withNav(
            [
              [btn("atkBoost +2", "cd:ep:atkBoost:2"), btn("atkBoost +4", "cd:ep:atkBoost:4")],
              [btn("defBoost +3", "cd:ep:defBoost:3"), btn("coreHeal +2", "cd:ep:coreHeal:2")],
              [btn("cardHeal +3", "cd:ep:cardHeal:3"), btn("\u{1F504} Clear Override", "cd:ep:reset")]
            ],
            { back: "cd:d" }
          )
        );
        return;
      }
      if (data.startsWith("cd:ep:") && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const rest = data.slice("cd:ep:".length);
        let nextParams = null;
        if (rest !== "reset") {
          const [k, v] = rest.split(":");
          nextParams = { ...card.effectParams ?? {}, [k]: Math.max(0, Number(v) || 0) };
        }
        setWizard("editcard", 99, {
          cardId: card.id,
          pendingPatch: { effectParams: nextParams ?? {} },
          summary: nextParams ? `Effect Params -> ${JSON.stringify(nextParams)}` : "Effect Params -> Default"
        });
        reply(
          `CONFIRM CARD EDIT
Card: ${card.name}
Change: ${nextParams ? `Effect Params -> ${JSON.stringify(nextParams)}` : "Clear Effect Params Override (use Effect defaults)"}`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data === "cd:su" && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const ex = card.existingCount ?? card.mintedCount ?? 0;
        reply(
          `EDIT SUPPLY CAP \xB7 ${card.name}
Existing / Max: ${ex} / ${card.maxSupply ?? "\u221E"} (Total Minted: ${card.mintedCount ?? 0})`,
          withNav(
            [
              [btn("Max 25", "cd:su:25"), btn("Max 50", "cd:su:50"), btn("Max 100", "cd:su:100")],
              [btn("Max 250", "cd:su:250"), btn("Unlimited (\u221E)", "cd:su:null")],
              [btn("\u{1F4CA} Edit Existing Count #", "cd:ec")]
            ],
            { back: "cd:d" }
          )
        );
        return;
      }
      if (data === "cd:ec" && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        setWizard("editcard", 13, { cardId: card.id });
        reply(
          `EDIT EXISTING COUNT \xB7 ${card.name}
Current Existing: ${card.existingCount ?? card.mintedCount ?? 0} (Max: ${card.maxSupply ?? "\u221E"})
Send a single integer >= 0:`,
          withNav([[btn("0", "cd:ecv:0"), btn("10", "cd:ecv:10"), btn("50", "cd:ecv:50")]], { back: "cd:d" })
        );
        return;
      }
      if (data.startsWith("cd:ecv:") && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const existingCount = Math.max(0, Math.round(Number(data.slice("cd:ecv:".length)) || 0));
        setWizard("editcard", 99, {
          cardId: card.id,
          pendingPatch: { existingCount },
          summary: `Existing Count -> ${existingCount}`
        });
        reply(
          `CONFIRM CARD EDIT
Card: ${card.name}
Change: Existing Count -> ${existingCount}`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data.startsWith("cd:su:") && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const val = data.slice("cd:su:".length);
        const maxSupply = val === "null" ? null : Number(val);
        setWizard("editcard", 99, { cardId: card.id, pendingPatch: { maxSupply }, summary: `Max Supply -> ${maxSupply ?? "Unlimited"}` });
        reply(
          `CONFIRM CARD EDIT
Card: ${card.name}
Change: Max Supply -> ${maxSupply ?? "Unlimited"}`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data === "cd:dv" && wiz2?.draft.cardId) {
        const orig = db.global_cards[String(wiz2.draft.cardId)];
        if (!orig) return;
        setWizard("createcard", 200, {
          name: orig.name,
          artMotifKey: orig.artMotifKey,
          visualColor: orig.visualColor,
          classType: orig.classType,
          rarity: orig.rarity,
          starTier: orig.starTier,
          atk: orig.atk,
          def: orig.def,
          hp: orig.hp ?? 10,
          packWeight: orig.packWeight,
          maxUpgradeCap: orig.maxUpgradeCap,
          burnValue: orig.burnValue,
          shadowExtractable: orig.shadowExtractable,
          ...orig.effectId ? { effectId: orig.effectId } : {},
          ...orig.effectParams ? { effectParams: { ...orig.effectParams } } : {},
          maxSupply: orig.maxSupply ?? null,
          adminOverride: true
        });
        reply(
          `\u{1F9EC} DUPLICATE VARIANT HUB
Copied Name & Art: ${orig.name} (${orig.artMotifKey})
Current Variant: ${orig.rarity} ${orig.starTier}\u2605 \xB7 ATK ${orig.atk} / DEF ${orig.def} / HP ${orig.hp ?? 10} \xB7 W=${orig.packWeight} \xB7 Supply ${orig.maxSupply ?? "\u221E"}
Tap any field to customize or Create Variant:`,
          withNav(
            [
              [btn("\u{1F3F7} Rarity", "cw:var:rr"), btn("\u2B50 Stars", "cw:var:st"), btn("\u2694\uFE0F Stats", "cw:var:stats")],
              [btn("\u2696\uFE0F Pull Weight", "cw:var:pw"), btn("\u2728 Effect", "cw:var:ef"), btn("\u{1F4E6} Supply", "cw:var:ms")],
              [btn("\u2705 Create Variant Now", "cw:ok")]
            ],
            { back: "cd:d" }
          )
        );
        return;
      }
      if (data === "cd:tg" && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const nextActive = !card.active;
        setWizard("editcard", 99, { cardId: card.id, pendingPatch: { active: nextActive }, summary: `Active -> ${nextActive ? "ON" : "OFF"}` });
        reply(
          `CONFIRM CARD TOGGLE
Card: ${card.name}
New Status: ${nextActive ? "ACTIVE" : "DISABLED"}`,
          withNav([[btn("\u2705 Confirm Toggle", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data === "cd:str" && wiz2?.draft.cardId) {
        const card = db.global_cards[String(wiz2.draft.cardId)];
        if (!card) return;
        const nextStarter = !card.isStarter;
        setWizard("editcard", 99, {
          cardId: card.id,
          pendingPatch: { isStarter: nextStarter },
          summary: `Starter -> ${nextStarter ? "YES" : "NO"}`
        });
        reply(
          `CONFIRM STARTER FLAG
Card: ${card.name}
Starter Grant: ${nextStarter ? "YES (Granted to new players)" : "NO"}`,
          withNav([[btn("\u2705 Confirm Starter", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (data === "cd:vi" && wiz2?.draft.cardId) {
        const cardId = String(wiz2.draft.cardId);
        const inst = adminGetCardInstances(db, cardId);
        const list = inst.instances.slice(0, 15).map((it) => `\u2022 ${it.username} (${it.telegram_id}) Lv.${it.level}${it.equipped ? " [EQUIPPED]" : ""}`);
        reply(
          `LIVE CARD INSTANCES (${inst.instances.length})
Card: ${cardId}
${list.join("\n") || "No player copies owned yet."}`,
          withNav([], { back: "cd:d" })
        );
        return;
      }
      if (data === "cd:dl" && wiz2?.draft.cardId) {
        const cardId = String(wiz2.draft.cardId);
        const c = db.global_cards[cardId];
        if (!c) return;
        const inst = adminGetCardInstances(db, cardId);
        const buttons = inst.instances.length > 0 ? [
          [btn(`\u{1F48E} Convert ${inst.instances.length} to Cores`, "cd:dc")],
          [btn(`\u{1F5D1}\uFE0F Remove All (${inst.instances.length})`, "cd:dr")]
        ] : [[btn("\u{1F5D1}\uFE0F Confirm Delete Card", "cd:dr")]];
        reply(
          `\u26A0\uFE0F CONFIRM DELETE CARD
${c.name} (${cardId})
Owned player copies: ${inst.instances.length}
Refund value if converted: ${Math.max(15, c.burnValue ?? 20)} Cores each`,
          withNav(buttons, { back: "cd:d" })
        );
        return;
      }
      if ((data === "cd:dc" || data === "cd:dr") && wiz2?.draft.cardId) {
        const cardId = String(wiz2.draft.cardId);
        const mode = data === "cd:dc" ? "convert_cores" : "remove";
        const res = adminDeleteCard(db, actor, cardId, { mode, force: true });
        clearWizard();
        reply(
          res.ok ? `Card deleted (${mode}). Removed ${res.data.removedInstances ?? 0} copies, refunded ${res.data.coresRefunded ?? 0} Cores.` : `Delete failed: ${res.error}`,
          buildAdminMainMenu()
        );
        return;
      }
      if (data === "cd:ok" && wiz2?.draft.cardId && wiz2.draft.pendingPatch) {
        const cardId = String(wiz2.draft.cardId);
        const res = adminEditCard(db, actor, cardId, wiz2.draft.pendingPatch);
        if (!res.ok) {
          reply(`Card edit rejected: ${res.error}`, withNav([], { back: "cd:d" }));
          return;
        }
        setWizard("editcard", 0, { cardId });
        const detail = formatCardDetail(db, cardId);
        reply(
          `Card Updated & Synced (${res.data.syncedInstances} live player copies updated)!

${detail.text}`,
          detail.replyMarkup
        );
        return;
      }
      const sendMotifPage = (pageNum) => {
        const perPage = 6;
        const totalPages = Math.max(1, Math.ceil(ALL_CARD_ART_MOTIF_KEYS.length / perPage));
        const safeP = Math.min(totalPages, Math.max(1, pageNum));
        const slice = ALL_CARD_ART_MOTIF_KEYS.slice((safeP - 1) * perPage, safeP * perPage);
        const rows = [];
        for (let i = 0; i < slice.length; i += 2) {
          const idxA = (safeP - 1) * perPage + i;
          const r = [btn(slice[i], `cw:ak:${idxA}`)];
          if (slice[i + 1]) r.push(btn(slice[i + 1], `cw:ak:${idxA + 1}`));
          rows.push(r);
        }
        rows.push([btn("\u2728 Auto Match", "cw:ak:auto")]);
        reply(
          `CREATE CARD (Step 8/16) \xB7 Choose Drawn Art Motif (Page ${safeP}/${totalPages}):`,
          withNav(rows, { back: "menu:createcard", page: safeP, totalPages, pagePrefix: "cw:ap:" })
        );
      };
      const sendColorStep = () => {
        reply(
          `CREATE CARD (Step 9/16) \xB7 Choose accent color hex or send "#RRGGBB":`,
          withNav(
            [
              [btn("Crimson #DC2626", "cw:co:#DC2626"), btn("Cobalt #0284C7", "cw:co:#0284C7")],
              [btn("Violet #7C3AED", "cw:co:#7C3AED"), btn("Gold #F59E0B", "cw:co:#F59E0B")],
              [btn("Emerald #10B981", "cw:co:#10B981"), btn("\u2728 Auto Color", "cw:co:auto")]
            ],
            { back: "menu:createcard" }
          )
        );
      };
      const sendEffectPage = (pageNum) => {
        const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
        const perPage = 6;
        const totalPages = Math.max(1, Math.ceil(effs.length / perPage));
        const safeP = Math.min(totalPages, Math.max(1, pageNum));
        const slice = effs.slice((safeP - 1) * perPage, safeP * perPage);
        const rows = slice.map((e, i) => [btn(`${e.name} (${e.trigger_phase})`, `cw:ek:${(safeP - 1) * perPage + i}`)]);
        rows.push([btn("None (No Effect)", "cw:ek:none")]);
        reply(
          `CREATE CARD (Step 10/16) \xB7 Choose Effect (Page ${safeP}/${totalPages}):`,
          withNav(rows, { back: "menu:createcard", page: safeP, totalPages, pagePrefix: "cw:ep:" })
        );
      };
      const sendPackWeightStep = () => {
        const rows = [
          [btn("0", "cw:pw:0"), btn("5", "cw:pw:5"), btn("12", "cw:pw:12"), btn("25", "cw:pw:25")]
        ];
        if (wiz2?.draft.effectId) {
          rows.push([btn("\u2699\uFE0F Custom Effect Params", "cw:epm:open:11")]);
        }
        reply(
          `CREATE CARD (Step 11/16) \xB7 Enter Pack Weight (single integer >= 0; 0 = excluded from packs):`,
          withNav(rows, { back: "menu:createcard" })
        );
      };
      const sendMaxUpgradeStep = () => {
        reply(
          `CREATE CARD (Step 12/16) \xB7 Enter Max Upgrade Cap (single integer >= 0):`,
          withNav(
            [[btn("0", "cw:mu:0"), btn("3", "cw:mu:3"), btn("5", "cw:mu:5"), btn("10", "cw:mu:10")]],
            { back: "menu:createcard" }
          )
        );
      };
      const sendBurnValueStep = () => {
        reply(
          `CREATE CARD (Step 13/16) \xB7 Enter Burn Value in Cores (single integer >= 0):`,
          withNav(
            [[btn("10", "cw:bv:10"), btn("20", "cw:bv:20"), btn("30", "cw:bv:30"), btn("50", "cw:bv:50")]],
            { back: "menu:createcard" }
          )
        );
      };
      const sendShadowStep = () => {
        reply(
          `CREATE CARD (Step 14/16) \xB7 Shadow Extractable?`,
          withNav(
            [[btn("\u2705 Yes", "cw:se:true"), btn("\u274C No", "cw:se:false")]],
            { back: "menu:createcard" }
          )
        );
      };
      const sendPenaltyStep = () => {
        reply(
          `CREATE CARD (Step 15/16) \xB7 Mythic Penalty (send text or tap None / preset):`,
          withNav(
            [
              [btn("None", "cw:mp:none"), btn("Recoil -1 Core", "cw:mp:Recoil -1 Core")],
              [btn("Expose -1 DEF", "cw:mp:Expose -1 DEF"), btn("Burn -1 HP", "cw:mp:Burn -1 HP")]
            ],
            { back: "menu:createcard" }
          )
        );
      };
      const sendSupplyStep = () => {
        reply(
          `CREATE CARD (Step 16/16) \xB7 Max Supply N (single integer >= 1, or Unlimited):`,
          withNav(
            [
              [btn("25", "cw:ms:25"), btn("100", "cw:ms:100"), btn("1000", "cw:ms:1000")],
              [btn("\u221E Unlimited", "cw:ms:unlimited")]
            ],
            { back: "menu:createcard" }
          )
        );
      };
      const sendReviewStep = () => {
        const isStarter = Boolean(wiz2?.draft.isStarter);
        const rows = [
          [btn(isStarter ? "\u{1F31F} Starter: YES" : "\u2606 Starter: NO", "cw:str:toggle")],
          [btn("\u2705 Confirm Create Card", "cw:ok"), btn("\u274C Cancel", "menu:cards:1")]
        ];
        if (wiz2?.draft.effectId) {
          rows.unshift([btn("\u2699\uFE0F Custom Effect Params", "cw:epm:open:17")]);
        }
        reply(
          buildCreateCardPreviewText(wiz2.draft),
          withNav(rows, { back: "menu:createcard" })
        );
      };
      const sendVariantHub = () => {
        const d = wiz2.draft;
        reply(
          [
            `\u{1F9EC} DUPLICATE VARIANT HUB`,
            `Name: ${String(d.name)} \xB7 Motif: ${String(d.artMotifKey)}`,
            `Rarity: ${String(d.rarity)} \xB7 Stars: ${String(d.starTier)}\u2605 \xB7 Class: ${String(d.classType)}`,
            `Stats: ATK ${String(d.atk)} / DEF ${String(d.def)} / HP ${String(d.hp)}`,
            `Weight: ${String(d.packWeight ?? 10)} \xB7 Supply: ${d.maxSupply ? String(d.maxSupply) : "\u221E"}`,
            `Effect: ${String(d.effectId ?? "None")}${d.effectParams ? ` ${JSON.stringify(d.effectParams)}` : ""}`
          ].join("\n"),
          withNav(
            [
              [btn("\u{1F3F7} Rarity", "cw:var:rr"), btn("\u2B50 Stars", "cw:var:st"), btn("\u2694\uFE0F Stats", "cw:var:stats")],
              [btn("\u2696\uFE0F Pull Weight", "cw:var:pw"), btn("\u2728 Effect", "cw:var:ef"), btn("\u{1F4E6} Supply", "cw:var:ms")],
              ...d.effectId ? [[btn("\u2699\uFE0F Effect Params", "cw:epm:open:200")]] : [],
              [btn("\u2705 Confirm Create Variant", "cw:ok")]
            ],
            { back: "menu:cards:1" }
          )
        );
      };
      if (data === "menu:createcard") {
        setWizard("createcard", 1, { adminOverride: true });
        reply(
          `CREATE CARD (Step 1/16) \xB7 Enter new Card Name (2\u201348 chars), or tap a quick name:`,
          withNav(
            [
              [btn("Obsidian Moth", "cw:nm:0"), btn("Neon Ronin Cat", "cw:nm:1")],
              [btn("Clockwork Owl", "cw:nm:2")]
            ],
            { back: "menu:cards:1" }
          )
        );
        return;
      }
      if (data.startsWith("cw:nm:") && wiz2?.flow === "createcard") {
        const samples = ["Obsidian Moth", "Neon Ronin Cat", "Clockwork Owl"];
        wiz2.draft.name = samples[Number(data.slice("cw:nm:".length))] ?? "Abyssal Vessel";
        wiz2.step = 2;
        reply(
          `CREATE CARD (Step 2/16) \xB7 Name: ${String(wiz2.draft.name)}
Choose Class:`,
          withNav(
            [[btn("\u2694\uFE0F WARRIOR", "cw:cl:WARRIOR"), btn("\u{1F6E1}\uFE0F SENTINEL", "cw:cl:SENTINEL")], [btn("\u2728 MAGE", "cw:cl:MAGE"), btn("\u{1F311} SHADOW", "cw:cl:SHADOW")]],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (data.startsWith("cw:cl:") && wiz2?.flow === "createcard") {
        wiz2.draft.classType = data.slice("cw:cl:".length);
        wiz2.step = 3;
        reply(
          `CREATE CARD (Step 3/16) \xB7 Class: ${String(wiz2.draft.classType)}
Choose Rarity:`,
          withNav(
            [
              [btn("COMMON", "cw:rr:COMMON"), btn("RARE", "cw:rr:RARE")],
              [btn("MYTHIC", "cw:rr:MYTHIC"), btn("LEGENDARY", "cw:rr:LEGENDARY")],
              [btn("SHADOW", "cw:rr:SHADOW")]
            ],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (data.startsWith("cw:rr:") && wiz2?.flow === "createcard") {
        wiz2.draft.rarity = data.slice("cw:rr:".length);
        wiz2.step = 4;
        reply(
          `CREATE CARD (Step 4/16) \xB7 Rarity: ${String(wiz2.draft.rarity)}
Choose Star Tier (0\u2605\u20135\u2605):`,
          withNav(
            [
              [btn("0\u2605", "cw:st:0"), btn("1\u2605", "cw:st:1"), btn("2\u2605", "cw:st:2")],
              [btn("3\u2605", "cw:st:3"), btn("4\u2605", "cw:st:4"), btn("5\u2605", "cw:st:5")]
            ],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (data.startsWith("cw:st:") && wiz2?.flow === "createcard") {
        const stars = Number(data.slice("cw:st:".length));
        wiz2.draft.starTier = stars;
        wiz2.step = 5;
        reply(
          `CREATE CARD (Step 5/16) \xB7 Enter ATK (single integer >= 1, no admin cap):`,
          withNav(
            [[btn("4", "cw:atk:4"), btn("6", "cw:atk:6"), btn("9", "cw:atk:9"), btn("12", "cw:atk:12")]],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (data.startsWith("cw:atk:") && wiz2?.flow === "createcard") {
        wiz2.draft.atk = Math.max(1, Math.round(Number(data.slice("cw:atk:".length)) || 1));
        wiz2.step = 6;
        reply(
          `CREATE CARD (Step 6/16) \xB7 ATK = ${String(wiz2.draft.atk)}
Enter DEF (single integer >= 1, no admin cap):`,
          withNav(
            [[btn("2", "cw:def:2"), btn("4", "cw:def:4"), btn("6", "cw:def:6"), btn("10", "cw:def:10")]],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (data.startsWith("cw:def:") && wiz2?.flow === "createcard") {
        wiz2.draft.def = Math.max(1, Math.round(Number(data.slice("cw:def:".length)) || 1));
        wiz2.step = 7;
        reply(
          `CREATE CARD (Step 7/16) \xB7 DEF = ${String(wiz2.draft.def)}
Enter Card HP (single integer >= 1, no admin cap):`,
          withNav(
            [[btn("10", "cw:hp:10"), btn("14", "cw:hp:14"), btn("20", "cw:hp:20"), btn("30", "cw:hp:30")]],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (data.startsWith("cw:hp:") && wiz2?.flow === "createcard") {
        wiz2.draft.hp = Math.max(1, Math.round(Number(data.slice("cw:hp:".length)) || 10));
        wiz2.step = 8;
        sendMotifPage(1);
        return;
      }
      if (data.startsWith("cw:ap:") && wiz2?.flow === "createcard") {
        const pageNum = Math.max(1, Number(data.slice("cw:ap:".length)) || 1);
        sendMotifPage(pageNum);
        return;
      }
      if (data.startsWith("cw:ak:") && wiz2?.flow === "createcard") {
        const key = data.slice("cw:ak:".length);
        if (key !== "auto") {
          const motif = ALL_CARD_ART_MOTIF_KEYS[Number(key)];
          if (motif) wiz2.draft.artMotifKey = motif;
        }
        wiz2.step = 9;
        sendColorStep();
        return;
      }
      if (data.startsWith("cw:co:") && wiz2?.flow === "createcard") {
        const col = data.slice("cw:co:".length);
        if (col !== "auto") wiz2.draft.visualColor = col;
        wiz2.step = 10;
        sendEffectPage(1);
        return;
      }
      if (data.startsWith("cw:ep:") && wiz2?.flow === "createcard") {
        const pageNum = Math.max(1, Number(data.slice("cw:ep:".length)) || 1);
        sendEffectPage(pageNum);
        return;
      }
      if (data.startsWith("cw:ek:") && wiz2?.flow === "createcard") {
        const sel = data.slice("cw:ek:".length);
        if (sel === "none") {
          delete wiz2.draft.effectId;
        } else {
          const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
          const eff = effs[Number(sel)];
          if (eff) wiz2.draft.effectId = eff.effect_id;
        }
        wiz2.step = 11;
        sendPackWeightStep();
        return;
      }
      if (data.startsWith("cw:pw:") && wiz2?.flow === "createcard") {
        wiz2.draft.packWeight = Math.max(0, Math.round(Number(data.slice("cw:pw:".length)) || 0));
        wiz2.step = 12;
        sendMaxUpgradeStep();
        return;
      }
      if (data.startsWith("cw:mu:") && wiz2?.flow === "createcard") {
        wiz2.draft.maxUpgradeCap = Math.max(0, Math.round(Number(data.slice("cw:mu:".length)) || 0));
        wiz2.step = 13;
        sendBurnValueStep();
        return;
      }
      if (data.startsWith("cw:bv:") && wiz2?.flow === "createcard") {
        wiz2.draft.burnValue = Math.max(0, Math.round(Number(data.slice("cw:bv:".length)) || 0));
        wiz2.step = 14;
        sendShadowStep();
        return;
      }
      if (data.startsWith("cw:se:") && wiz2?.flow === "createcard") {
        wiz2.draft.shadowExtractable = data.slice("cw:se:".length) === "true";
        wiz2.step = 15;
        sendPenaltyStep();
        return;
      }
      if (data.startsWith("cw:mp:") && wiz2?.flow === "createcard") {
        const pen = data.slice("cw:mp:".length);
        if (pen === "none") {
          delete wiz2.draft.mythicPenalty;
        } else {
          wiz2.draft.mythicPenalty = pen;
        }
        wiz2.step = 16;
        sendSupplyStep();
        return;
      }
      if (data.startsWith("cw:ms:") && wiz2?.flow === "createcard") {
        const rawSup = data.slice("cw:ms:".length);
        wiz2.draft.maxSupply = rawSup === "unlimited" ? null : Math.max(1, Math.round(Number(rawSup) || 1));
        wiz2.step = 17;
        sendReviewStep();
        return;
      }
      if (data === "cw:str:toggle" && wiz2?.flow === "createcard") {
        wiz2.draft.isStarter = !wiz2.draft.isStarter;
        sendReviewStep();
        return;
      }
      if (data === "cw:ok" && wiz2?.flow === "createcard") {
        const res = adminCreateCard(db, actor, { ...wiz2.draft, adminOverride: true });
        clearWizard();
        if (!res.ok) {
          reply(`Card creation rejected: ${res.error}`, buildAdminMainMenu());
          return;
        }
        const c = res.data.card;
        reply(
          `\u2705 Card Registered & Broadcast!
ID: ${c.id}
Name: ${c.name} (${c.rarity} ${c.starTier}\u2605)
Stats: ATK ${c.atk} DEF ${c.def} HP ${c.hp}
Motif: ${c.artMotifKey} \xB7 Supply: ${c.maxSupply ? `0 / ${c.maxSupply}` : "\u221E"}
Effect: ${c.effectId ?? "None"}${c.effectParams ? ` ${JSON.stringify(c.effectParams)}` : ""}
Notified Players: ${res.data.notifiedPlayers}
Global Pool Count: ${res.data.totalCards}`,
          withNav([[btn("\u{1F9EC} Create Duplicate Variant", `cw:dup:${c.id.slice(0, 48)}`)]], {
            back: "menu:cards:1",
            includeCancel: false
          })
        );
        return;
      }
      if (data.startsWith("cw:dup:")) {
        const origId = data.slice("cw:dup:".length);
        const orig = db.global_cards[origId];
        if (!orig) {
          reply(`Original card '${origId}' not found.`, buildAdminMainMenu());
          return;
        }
        setWizard("createcard", 200, {
          name: orig.name,
          artMotifKey: orig.artMotifKey,
          visualColor: orig.visualColor,
          classType: orig.classType,
          rarity: orig.rarity,
          starTier: orig.starTier,
          atk: orig.atk,
          def: orig.def,
          hp: orig.hp ?? 10,
          packWeight: orig.packWeight,
          maxUpgradeCap: orig.maxUpgradeCap,
          burnValue: orig.burnValue,
          shadowExtractable: orig.shadowExtractable,
          ...orig.effectId ? { effectId: orig.effectId } : {},
          ...orig.effectParams ? { effectParams: { ...orig.effectParams } } : {},
          maxSupply: orig.maxSupply ?? null,
          adminOverride: true
        });
        sendVariantHub();
        return;
      }
      if (data.startsWith("cw:epm:") && wiz2?.flow === "createcard") {
        const parts = data.split(":");
        const op = parts[2];
        if (op === "open") {
          wiz2.draft.epmReturnStep = Number(parts[3]) || 11;
          wiz2.step = 105;
          const eff = wiz2.draft.effectId ? db.effect_registry[String(wiz2.draft.effectId)] : void 0;
          reply(
            `CUSTOM EFFECT PARAMS \xB7 ${String(wiz2.draft.effectId ?? "None")}
Defaults: ${JSON.stringify(eff?.params ?? {})}
Current Override: ${wiz2.draft.effectParams ? JSON.stringify(wiz2.draft.effectParams) : "None"}
Tap a preset, Clear, or send "atkBoost=3 piercePct=50" / JSON:`,
            withNav(
              [
                [btn("atkBoost +2", "cw:epm:set:atkBoost:2"), btn("atkBoost +4", "cw:epm:set:atkBoost:4")],
                [btn("defBoost +3", "cw:epm:set:defBoost:3"), btn("coreHeal +2", "cw:epm:set:coreHeal:2")],
                [btn("cardHeal +3", "cw:epm:set:cardHeal:3"), btn("\u{1F504} Clear / Defaults", "cw:epm:clear")],
                [btn("\u21A9 Done / Back", "cw:epm:back")]
              ],
              { back: "menu:createcard" }
            )
          );
          return;
        }
        if (op === "set") {
          const k = parts[3];
          const v = Math.max(0, Number(parts[4]) || 0);
          wiz2.draft.effectParams = { ...wiz2.draft.effectParams ?? {}, [k]: v };
        } else if (op === "clear") {
          delete wiz2.draft.effectParams;
        }
        const ret = Number(wiz2.draft.epmReturnStep ?? 11);
        wiz2.step = ret;
        if (ret === 200) sendVariantHub();
        else if (ret === 17) sendReviewStep();
        else sendPackWeightStep();
        return;
      }
      if (data.startsWith("cw:var:") && wiz2?.flow === "createcard") {
        const sub = data.slice("cw:var:".length);
        if (sub === "hub") {
          wiz2.step = 200;
          sendVariantHub();
          return;
        }
        if (sub === "rr") {
          reply(
            "VARIANT RARITY \xB7 Pick Rarity:",
            withNav(
              [
                [btn("COMMON", "cw:vr:COMMON"), btn("RARE", "cw:vr:RARE")],
                [btn("MYTHIC", "cw:vr:MYTHIC"), btn("LEGENDARY", "cw:vr:LEGENDARY")],
                [btn("SHADOW", "cw:vr:SHADOW")]
              ],
              { back: "cw:var:hub" }
            )
          );
          return;
        }
        if (sub === "st") {
          reply(
            "VARIANT STARS \xB7 Pick Star Tier:",
            withNav(
              [
                [btn("0\u2605", "cw:vs:0"), btn("1\u2605", "cw:vs:1"), btn("2\u2605", "cw:vs:2")],
                [btn("3\u2605", "cw:vs:3"), btn("4\u2605", "cw:vs:4"), btn("5\u2605", "cw:vs:5")]
              ],
              { back: "cw:var:hub" }
            )
          );
          return;
        }
        if (sub === "stats") {
          wiz2.step = 201;
          reply('VARIANT STATS \xB7 Reply with "ATK DEF HP" (e.g. "10 5 18"):', withNav([], { back: "cw:var:hub" }));
          return;
        }
        if (sub === "pw") {
          wiz2.step = 202;
          reply(
            "VARIANT PULL WEIGHT \xB7 Reply with integer >= 0 or tap:",
            withNav([[btn("0", "cw:vp:0"), btn("5", "cw:vp:5"), btn("15", "cw:vp:15"), btn("40", "cw:vp:40")]], { back: "cw:var:hub" })
          );
          return;
        }
        if (sub === "ms") {
          wiz2.step = 203;
          reply(
            'VARIANT MAX SUPPLY \xB7 Reply with integer >= 1 or "unlimited", or tap:',
            withNav([[btn("25", "cw:vm:25"), btn("100", "cw:vm:100"), btn("\u221E Unlimited", "cw:vm:unlimited")]], { back: "cw:var:hub" })
          );
          return;
        }
        if (sub === "ef") {
          const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
          const rows = effs.slice(0, 8).map((e, i) => [btn(`${e.name} (${e.trigger_phase})`, `cw:ve:${i}`)]);
          rows.push([btn("None (No Effect)", "cw:ve:none")]);
          reply("VARIANT EFFECT \xB7 Choose Effect:", withNav(rows, { back: "cw:var:hub" }));
          return;
        }
      }
      if ((data.startsWith("cw:vr:") || data.startsWith("cw:vs:") || data.startsWith("cw:vp:") || data.startsWith("cw:vm:") || data.startsWith("cw:ve:")) && wiz2?.flow === "createcard") {
        if (data.startsWith("cw:vr:")) wiz2.draft.rarity = data.slice("cw:vr:".length);
        else if (data.startsWith("cw:vs:")) wiz2.draft.starTier = Number(data.slice("cw:vs:".length));
        else if (data.startsWith("cw:vp:")) wiz2.draft.packWeight = Math.max(0, Number(data.slice("cw:vp:".length)) || 0);
        else if (data.startsWith("cw:vm:")) {
          const v = data.slice("cw:vm:".length);
          wiz2.draft.maxSupply = v === "unlimited" ? null : Math.max(1, Number(v) || 1);
        } else if (data.startsWith("cw:ve:")) {
          const v = data.slice("cw:ve:".length);
          if (v === "none") {
            delete wiz2.draft.effectId;
            delete wiz2.draft.effectParams;
          } else {
            const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
            const eff = effs[Number(v)];
            if (eff) wiz2.draft.effectId = eff.effect_id;
          }
        }
        wiz2.step = 200;
        sendVariantHub();
        return;
      }
      if (data === "menu:stats") {
        const merged = resolveMergedGameConfig(db);
        setWizard("gamestats", 0, { pending: merged });
        reply(formatGlobalStatsText(db), buildGlobalStatsMenu(db));
        return;
      }
      if (data.startsWith("gs:c:")) {
        const cat = data.slice("gs:c:".length);
        const merged = resolveMergedGameConfig(db);
        setWizard("gamestats", 0, { pending: merged, category: cat });
        reply(formatGlobalStatsText(db, cat), buildGlobalStatsMenu(db, cat));
        return;
      }
      if (data.startsWith("gs:tb:")) {
        const idx = Number(data.slice("gs:tb:".length));
        const rule = GAME_BOOL_RULES[idx];
        if (!rule) return;
        const cur = resolveMergedGameConfig(db);
        const nextVal = !Boolean(cur[rule.key]);
        const res = adminUpdateGameConfig(db, actor, { [rule.key]: nextVal });
        reply(
          res.ok ? `${rule.label}: ${nextVal ? "ON" : "OFF"}

${formatGlobalStatsText(db, rule.category)}` : `Rejected: ${res.error}`,
          buildGlobalStatsMenu(db, rule.category)
        );
        return;
      }
      if (data.startsWith("gs:ce:")) {
        const idx = Number(data.slice("gs:ce:".length));
        const rule = GAME_ENUM_RULES[idx];
        if (!rule) return;
        const cur = resolveMergedGameConfig(db);
        const curVal = String(cur[rule.key] ?? rule.options[0]);
        const curPos = Math.max(0, rule.options.indexOf(curVal));
        const nextVal = rule.options[(curPos + 1) % rule.options.length];
        const res = adminUpdateGameConfig(db, actor, { [rule.key]: nextVal });
        reply(
          res.ok ? `${rule.label}: ${nextVal}

${formatGlobalStatsText(db, rule.category)}` : `Rejected: ${res.error}`,
          buildGlobalStatsMenu(db, rule.category)
        );
        return;
      }
      if (data.startsWith("gs:fl:")) {
        const idx = Number(data.slice("gs:fl:".length));
        const fk = FEATURE_FLAG_KEYS[idx];
        if (!fk) return;
        const cur = resolveMergedGameConfig(db);
        const flags = cur.featureFlags ?? DEFAULT_FEATURE_FLAGS;
        const nextVal = flags[fk] === false ? true : false;
        const res = adminUpdateGameConfig(db, actor, {
          featureFlags: { ...flags, [fk]: nextVal }
        });
        reply(
          res.ok ? `Feature '${fk}': ${nextVal ? "ON" : "OFF"}

${formatGlobalStatsText(db, "flg")}` : `Rejected: ${res.error}`,
          buildGlobalStatsMenu(db, "flg")
        );
        return;
      }
      if (data === "gs:rst") {
        reply(
          "\u26A0\uFE0F CONFIRM RESET GLOBAL STATS\nReset all global balance values, Palace rules, and feature flags back to system defaults?",
          withNav([[btn("\u{1F5D1}\uFE0F Confirm Reset Defaults", "gs:rsk")]], { back: "menu:stats" })
        );
        return;
      }
      if (data === "gs:rsk") {
        const res = adminUpdateGameConfig(db, actor, { ...DEFAULT_GAME_CONFIG });
        reply(
          res.ok ? `Global Stats reset to defaults (logged).

${formatGlobalStatsText(db)}` : `Reset failed: ${res.error}`,
          buildGlobalStatsMenu(db)
        );
        return;
      }
      if (data.startsWith("gs:f:")) {
        const idx = Number(data.slice("gs:f:".length));
        const f = GAME_STAT_FIELDS[idx];
        if (!f) return;
        const pending = wiz2?.flow === "gamestats" && wiz2.draft.pending ? wiz2.draft.pending : resolveMergedGameConfig(db);
        setWizard("gamestats", 1, { fieldIdx: idx, category: f.category, pending });
        const curVal = pending[f.key];
        reply(
          `EDIT GLOBAL STAT \xB7 ${f.label}
Current: ${String(curVal)} (Allowed: ${f.min}..${f.max})
Tap +/- to adjust, then Confirm:`,
          withNav(
            [
              [btn(`- ${f.step}`, `gs:d:${idx}:dec`), btn(`+ ${f.step}`, `gs:d:${idx}:inc`)],
              [btn(`Reset Default (${String(DEFAULT_GAME_CONFIG[f.key])})`, `gs:d:${idx}:def`)],
              [btn("\u2705 Confirm Save Config", "gs:ok")]
            ],
            { back: `gs:c:${f.category}` }
          )
        );
        return;
      }
      if (data.startsWith("gs:d:")) {
        const [, , idxStr, dir] = data.split(":");
        const idx = Number(idxStr);
        const f = GAME_STAT_FIELDS[idx];
        if (!f) return;
        const pending = wiz2?.flow === "gamestats" && wiz2.draft.pending ? { ...wiz2.draft.pending } : resolveMergedGameConfig(db);
        const curVal = Number(pending[f.key] ?? DEFAULT_GAME_CONFIG[f.key]);
        const rawNext = dir === "def" ? Number(DEFAULT_GAME_CONFIG[f.key]) : dir === "inc" ? curVal + (f.step ?? 1) : curVal - (f.step ?? 1);
        const clamped = Math.max(f.min ?? 0, Math.min(f.max ?? 99999, Number(rawNext.toFixed(2))));
        pending[f.key] = clamped;
        setWizard("gamestats", 1, { fieldIdx: idx, category: f.category, pending });
        reply(
          `CONFIRM GLOBAL STAT
${f.label}: ${clamped} (Pending Save)`,
          withNav(
            [
              [btn(`- ${f.step}`, `gs:d:${idx}:dec`), btn(`+ ${f.step}`, `gs:d:${idx}:inc`)],
              [btn("\u2705 Confirm Save Config", "gs:ok")]
            ],
            { back: `gs:c:${f.category}` }
          )
        );
        return;
      }
      if (data === "gs:ok" && wiz2?.flow === "gamestats" && wiz2.draft.pending) {
        const cat = wiz2.draft.category ?? void 0;
        const res = adminUpdateGameConfig(db, actor, wiz2.draft.pending);
        clearWizard();
        reply(
          res.ok ? `Global Stats Saved!

${formatGlobalStatsText(db, cat)}` : `Rejected: ${res.error}`,
          buildGlobalStatsMenu(db, cat)
        );
        return;
      }
      if (data.startsWith("pl:p:")) {
        const pageNum = Math.max(1, Number(data.slice("pl:p:".length)) || 1);
        const view = formatPlayersPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("pl:s:")) {
        const [, , pStr, idxStr] = data.split(":");
        const pageRes = adminGetPlayersPage(db, Number(pStr) || 1, 8);
        const target = pageRes.players[Number(idxStr) || 0];
        if (!target) {
          reply("Player no longer on page.", buildAdminMainMenu());
          return;
        }
        setWizard("player", 0, { telegramId: target.telegram_id });
        const detail = formatPlayerDetail(db, target.telegram_id);
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === "pl:d" && wiz2?.draft.telegramId) {
        const detail = formatPlayerDetail(db, String(wiz2.draft.telegramId));
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === "pl:ed" && wiz2?.draft.telegramId) {
        const tgId = String(wiz2.draft.telegramId);
        setWizard("player", 10, { telegramId: tgId });
        reply(
          `ADJUST RESOURCES \xB7 Player ${tgId}
Choose a delta preset or type "cores=100 rp=50":`,
          withNav(
            [
              [btn("+100 Cores", "pl:ad:c:100"), btn("+500 Cores", "pl:ad:c:500"), btn("-100 Cores", "pl:ad:c:-100")],
              [btn("+50 RP", "pl:ad:r:50"), btn("-50 RP", "pl:ad:r:-50")]
            ],
            { back: "pl:d" }
          )
        );
        return;
      }
      if (data.startsWith("pl:ad:") && wiz2?.draft.telegramId) {
        const [, , kind, valStr] = data.split(":");
        const tgId = String(wiz2.draft.telegramId);
        const delta = Number(valStr);
        const payload = kind === "c" ? { coresDelta: delta } : { rpDelta: delta };
        const label = kind === "c" ? `Cores ${delta >= 0 ? "+" : ""}${delta}` : `RP ${delta >= 0 ? "+" : ""}${delta}`;
        setWizard("player", 99, { telegramId: tgId, pendingOp: "adjust", pendingPayload: payload, summary: label });
        reply(
          `CONFIRM RESOURCE ADJUSTMENT
Target: ${tgId}
Change: ${label}
(Player Mailbox will be notified)`,
          withNav([[btn("\u2705 Confirm Adjustment", "pl:ok")]], { back: "pl:d" })
        );
        return;
      }
      if ((data.startsWith("pl:gc:") || data.startsWith("pl:gs:")) && wiz2?.draft.telegramId) {
        const isShadow = data.startsWith("pl:gs:");
        const pageNum = Math.max(1, Number(data.split(":")[2]) || 1);
        const cardsPage = adminGetCardsPage(db, pageNum, 8);
        const rows = [];
        for (let i = 0; i < cardsPage.cards.length; i += 2) {
          const r = [];
          const c1 = cardsPage.cards[i];
          r.push(btn(c1.name.slice(0, 16), `${isShadow ? "pl:gss:" : "pl:gcs:"}${pageNum}:${i}`));
          const c2 = cardsPage.cards[i + 1];
          if (c2) r.push(btn(c2.name.slice(0, 16), `${isShadow ? "pl:gss:" : "pl:gcs:"}${pageNum}:${i + 1}`));
          rows.push(r);
        }
        reply(
          `${isShadow ? "GIFT SHADOW CARD" : "GIFT CARD"} \xB7 Player ${String(wiz2.draft.telegramId)} (Page ${cardsPage.page}/${cardsPage.totalPages})`,
          withNav(rows, {
            back: "pl:d",
            page: cardsPage.page,
            totalPages: cardsPage.totalPages,
            pagePrefix: isShadow ? "pl:gs:" : "pl:gc:"
          })
        );
        return;
      }
      if ((data.startsWith("pl:gcs:") || data.startsWith("pl:gss:")) && wiz2?.draft.telegramId) {
        const isShadow = data.startsWith("pl:gss:");
        const [, , pStr, idxStr] = data.split(":");
        const cardsPage = adminGetCardsPage(db, Number(pStr) || 1, 8);
        const card = cardsPage.cards[Number(idxStr) || 0];
        if (!card) return;
        const tgId = String(wiz2.draft.telegramId);
        setWizard("player", 99, {
          telegramId: tgId,
          pendingOp: "gift",
          pendingPayload: isShadow ? { shadowCardId: card.id } : { cardId: card.id }
        });
        reply(
          `CONFIRM GIFT
Target: ${tgId}
Item: ${isShadow ? "Shadow " : ""}${card.name} (${card.rarity} ${card.starTier}\u2605)`,
          withNav([[btn("\u2705 Confirm Gift", "pl:ok")]], { back: "pl:d" })
        );
        return;
      }
      if (data === "pl:gi" && wiz2?.draft.telegramId) {
        const rows = STORE_CATALOG.map((it, idx) => [btn(`${it.title} (${it.defaultStars}\u2605)`, `pl:gis:${idx}`)]);
        reply(
          `GIFT STORE ITEM \xB7 Player ${String(wiz2.draft.telegramId)}`,
          withNav(rows, { back: "pl:d" })
        );
        return;
      }
      if (data.startsWith("pl:gis:") && wiz2?.draft.telegramId) {
        const item = STORE_CATALOG[Number(data.slice("pl:gis:".length))];
        if (!item) return;
        const tgId = String(wiz2.draft.telegramId);
        setWizard("player", 99, { telegramId: tgId, pendingOp: "giftstore", pendingPayload: { itemId: item.id } });
        reply(
          `CONFIRM STORE GIFT
Target: ${tgId}
Unlock Instantly: ${item.title}`,
          withNav([[btn("\u2705 Confirm Store Gift", "pl:ok")]], { back: "pl:d" })
        );
        return;
      }
      if (data === "pl:fl" && wiz2?.draft.telegramId) {
        const tgId = String(wiz2.draft.telegramId);
        const pid = db.telegramIndex[tgId];
        const nextFlag = !(pid && db.players[pid]?.flagged_review);
        setWizard("player", 99, { telegramId: tgId, pendingOp: "flag", pendingPayload: { flagged: nextFlag } });
        reply(
          `CONFIRM ${nextFlag ? "FLAG" : "UNFLAG"}
Target: ${tgId}`,
          withNav([[btn(`\u2705 Confirm ${nextFlag ? "Flag" : "Unflag"}`, "pl:ok")]], { back: "pl:d" })
        );
        return;
      }
      if ((data === "pl:bn" || data === "pl:ub") && wiz2?.draft.telegramId) {
        const tgId = String(wiz2.draft.telegramId);
        const isUnban = data === "pl:ub";
        setWizard("player", 99, { telegramId: tgId, pendingOp: isUnban ? "unban" : "ban" });
        reply(
          `CONFIRM ${isUnban ? "UNBAN" : "BAN"}
Target: ${tgId}
${isUnban ? "Restore account access." : "Player will be blocked from playing immediately."}`,
          withNav([[btn(`\u2705 Confirm ${isUnban ? "Unban" : "Ban"}`, "pl:ok")]], { back: "pl:d" })
        );
        return;
      }
      if (data === "pl:as" && wiz2?.draft.telegramId) {
        const rows = PANTHEON_DIVINE_RANKS.map((r, i) => [btn(`\u{1F451} ${r}`, `pl:asd:${i}`)]);
        reply(
          `ASCEND PLAYER ${String(wiz2.draft.telegramId)} \xB7 Choose Divine Pantheon Tier:`,
          withNav(rows, { back: "pl:d" })
        );
        return;
      }
      if (data.startsWith("pl:asd:") && wiz2?.draft.telegramId) {
        const divineRank = PANTHEON_DIVINE_RANKS[Number(data.slice("pl:asd:".length))] ?? "Watchers";
        const tgId = String(wiz2.draft.telegramId);
        setWizard("player", 99, { telegramId: tgId, pendingOp: "ascend", pendingPayload: { divineRank } });
        reply(
          `CONFIRM ASCENSION
Target: ${tgId}
Divine Tier: ${divineRank} (Sets ASCENDED & >=7000 RP)`,
          withNav([[btn("\u2705 Confirm Ascend", "pl:ok")]], { back: "pl:d" })
        );
        return;
      }
      if (data === "pl:rs" && wiz2?.draft.telegramId) {
        const tgId = String(wiz2.draft.telegramId);
        setWizard("player", 99, { telegramId: tgId, pendingOp: "resetrank" });
        reply(
          `CONFIRM SEASON RANK RESET
Target: ${tgId}
Resets player to Rank E (0 RP).`,
          withNav([[btn("\u2705 Confirm Reset Rank", "pl:ok")]], { back: "pl:d" })
        );
        return;
      }
      if (data === "pl:wp" && wiz2?.draft.telegramId) {
        const tgId = String(wiz2.draft.telegramId);
        setWizard("player", 98, { telegramId: tgId, pendingOp: "wipe1" });
        reply(
          `\u26A0\uFE0F DANGER: WIPE PLAYER (Step 1/2)
Target: ${tgId}
This permanently deletes their profile, inventory, shadows & leaderboard entry.`,
          withNav([[btn("\u26A0\uFE0F Proceed to Final Confirm", "pl:wp2")]], { back: "pl:d" })
        );
        return;
      }
      if (data === "pl:wp2" && wiz2?.draft.telegramId) {
        const tgId = String(wiz2.draft.telegramId);
        setWizard("player", 99, { telegramId: tgId, pendingOp: "wipe2" });
        reply(
          `\u26A0\uFE0F FINAL WIPE CONFIRMATION (Step 2/2)
Target: ${tgId}
Tap Confirm Wipe below or reply "CONFIRM WIPE ${tgId}":`,
          withNav([[btn("\u{1F5D1}\uFE0F CONFIRM WIPE PLAYER", "pl:ok")]], { back: "pl:d" })
        );
        return;
      }
      if (data === "pl:ok" && wiz2?.draft.telegramId && wiz2.draft.pendingOp) {
        const tgId = String(wiz2.draft.telegramId);
        const op = String(wiz2.draft.pendingOp);
        const pld = wiz2.draft.pendingPayload ?? {};
        let msgOut = "Action completed.";
        if (op === "adjust") {
          const r = adminAdjustPlayerResources(db, actor, { telegramId: tgId, ...pld, reason: "Admin Bot" });
          msgOut = r.ok ? `Adjusted ${tgId}: Cores ${r.data.cores}, RP ${r.data.rp}` : `Failed: ${r.error}`;
        } else if (op === "gift") {
          const r = adminGiftPlayer(db, actor, { telegramId: tgId, ...pld, reason: "Admin Bot" });
          msgOut = r.ok ? `Gift delivered to ${tgId}!` : `Failed: ${r.error}`;
        } else if (op === "giftstore") {
          const r = adminGiftStoreItem(db, actor, { telegramId: tgId, itemId: String(pld.itemId) });
          msgOut = r.ok ? `Store item unlocked for ${tgId}!` : `Failed: ${r.error}`;
        } else if (op === "flag") {
          const r = adminFlagPlayer(db, actor, tgId, Boolean(pld.flagged));
          msgOut = r.ok ? `Player ${tgId} ${r.data.flagged ? "flagged" : "unflagged"}.` : `Failed: ${r.error}`;
        } else if (op === "ban") {
          const r = adminBanPlayer(db, actor, tgId, "Admin Console Ban", `CONFIRM BAN ${tgId}`);
          msgOut = r.ok ? `Player ${tgId} BANNED.` : `Failed: ${r.error}`;
        } else if (op === "unban") {
          const r = adminUnbanPlayer(db, actor, tgId);
          msgOut = r.ok ? `Player ${tgId} unbanned.` : `Failed: ${r.error}`;
        } else if (op === "ascend") {
          const r = adminAscendPlayer(db, actor, tgId, String(pld.divineRank ?? "Watchers"), `CONFIRM ASCEND ${tgId}`);
          msgOut = r.ok ? `Player ${tgId} Ascended (${r.data.divineRank})!` : `Failed: ${r.error}`;
        } else if (op === "resetrank") {
          const r = adminResetPlayerSeasonRank(db, actor, tgId, `CONFIRM RESET RANK ${tgId}`);
          msgOut = r.ok ? `Player ${tgId} Season Rank reset to E (0 RP).` : `Failed: ${r.error}`;
        } else if (op === "wipe2") {
          const phrase = `CONFIRM WIPE ${tgId}`;
          const r = adminWipePlayer(db, actor, tgId, phrase, phrase);
          clearWizard();
          reply(r.ok ? `Player ${tgId} wiped permanently.` : `Failed: ${r.error}`, withNav([], { back: "pl:p:1" }));
          return;
        }
        setWizard("player", 0, { telegramId: tgId });
        const detail = formatPlayerDetail(db, tgId);
        reply(`${msgOut}

${detail.text}`, detail.replyMarkup);
        return;
      }
      if (data.startsWith("bt:p:")) {
        const pageNum = Math.max(1, Number(data.slice("bt:p:".length)) || 1);
        const view = formatBotsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("bt:s:")) {
        const [, , pStr, idxStr] = data.split(":");
        const pageRes = adminGetBotsPage(db, Number(pStr) || 1, 8);
        const bot = pageRes.bots[Number(idxStr) || 0];
        if (!bot) {
          reply("Bot not found.", buildAdminMainMenu());
          return;
        }
        setWizard("bot", 0, { botId: bot.bot_id });
        const detail = formatBotDetail(db, bot.bot_id);
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === "bt:d" && wiz2?.draft.botId) {
        const detail = formatBotDetail(db, String(wiz2.draft.botId));
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === "bt:new") {
        setWizard("bot", 1, { mode: "create", deckCardIds: [] });
        reply(
          `CREATE BOT (Step 1/4) \xB7 Enter Bot Name (or tap a sample name):`,
          withNav([[btn("@CipherBot", "bt:nm:CipherBot"), btn("@ObsidianGuard", "bt:nm:ObsidianGuard")]], { back: "bt:p:1" })
        );
        return;
      }
      if (data.startsWith("bt:nm:") && wiz2?.flow === "bot") {
        wiz2.draft.name = data.slice("bt:nm:".length);
        wiz2.step = 2;
        const rows = [
          RANK_TIERS.slice(0, 4).map((r) => btn(r.rank, `bt:rk:${r.rank}`)),
          RANK_TIERS.slice(4).map((r) => btn(r.rank, `bt:rk:${r.rank}`))
        ];
        reply(`CREATE BOT (Step 2/4) \xB7 Name: ${String(wiz2.draft.name)}
Choose Rank Tier:`, withNav(rows, { back: "bt:p:1" }));
        return;
      }
      if (data === "bt:er" && wiz2?.draft.botId) {
        const rows = [
          RANK_TIERS.slice(0, 4).map((r) => btn(r.rank, `bt:rk:${r.rank}`)),
          RANK_TIERS.slice(4).map((r) => btn(r.rank, `bt:rk:${r.rank}`))
        ];
        reply(`EDIT BOT RANK \xB7 ${String(wiz2.draft.botId)}`, withNav(rows, { back: "bt:d" }));
        return;
      }
      if (data.startsWith("bt:rk:") && wiz2?.flow === "bot") {
        const rank = data.slice("bt:rk:".length);
        if (wiz2.draft.mode === "create") {
          wiz2.draft.rank = rank;
          wiz2.step = 3;
          reply(
            `CREATE BOT (Step 3/4) \xB7 Rank: ${rank}
Choose AI Difficulty:`,
            withNav(
              [[btn("EASY", "bt:df:EASY"), btn("MEDIUM", "bt:df:MEDIUM")], [btn("HARD", "bt:df:HARD"), btn("ELITE", "bt:df:ELITE")]],
              { back: "bt:p:1" }
            )
          );
          return;
        }
        const botId = String(wiz2.draft.botId);
        wiz2.draft.pendingOp = "edit";
        wiz2.draft.pendingUpdates = { rank };
        reply(
          `CONFIRM BOT UPDATE
Bot: ${botId}
Rank -> ${rank}`,
          withNav([[btn("\u2705 Confirm Save", "bt:ok")]], { back: "bt:d" })
        );
        return;
      }
      if (data === "bt:ed" && wiz2?.draft.botId) {
        reply(
          `EDIT BOT DIFFICULTY \xB7 ${String(wiz2.draft.botId)}`,
          withNav(
            [[btn("EASY", "bt:df:EASY"), btn("MEDIUM", "bt:df:MEDIUM")], [btn("HARD", "bt:df:HARD"), btn("ELITE", "bt:df:ELITE")]],
            { back: "bt:d" }
          )
        );
        return;
      }
      if (data.startsWith("bt:df:") && wiz2?.flow === "bot") {
        const difficulty = data.slice("bt:df:".length);
        if (wiz2.draft.mode === "create") {
          wiz2.draft.difficulty = difficulty;
          wiz2.draft.deckCardIds = [];
          wiz2.step = 4;
          const cardsPage = adminGetCardsPage(db, 1, 8);
          const rows = cardsPage.cards.map((c, i) => [btn(`${c.name} (${c.rarity})`, `bt:dkt:${i}`)]);
          reply(
            `CREATE BOT (Step 4/4) \xB7 Pick 5 Cards for Deck (0/5 selected):`,
            withNav(rows, { back: "bt:p:1", page: cardsPage.page, totalPages: cardsPage.totalPages, pagePrefix: "bt:dk:" })
          );
          return;
        }
        const botId = String(wiz2.draft.botId);
        wiz2.draft.pendingOp = "edit";
        wiz2.draft.pendingUpdates = { difficulty };
        reply(
          `CONFIRM BOT UPDATE
Bot: ${botId}
Difficulty -> ${difficulty}`,
          withNav([[btn("\u2705 Confirm Save", "bt:ok")]], { back: "bt:d" })
        );
        return;
      }
      if (data.startsWith("bt:dk:") && wiz2?.flow === "bot") {
        const pageNum = Math.max(1, Number(data.slice("bt:dk:".length)) || 1);
        const existingBot = wiz2.draft.botId ? db.bots_registry?.[String(wiz2.draft.botId)] : null;
        if (!Array.isArray(wiz2.draft.deckCardIds)) {
          wiz2.draft.deckCardIds = existingBot ? [...existingBot.deckCardIds] : [];
        }
        const picked = new Set(wiz2.draft.deckCardIds);
        const cardsPage = adminGetCardsPage(db, pageNum, 8);
        wiz2.draft.dkPage = cardsPage.page;
        const rows = cardsPage.cards.map((c, i) => [
          btn(`${picked.has(c.id) ? "\u2713 " : ""}${c.name} (${c.classType}\xB7${c.rarity})`, `bt:dkt:${i}`)
        ]);
        if (picked.size === 5) {
          rows.push([btn("\u2705 Confirm 5-Card Deck", "bt:dks")]);
        }
        reply(
          `BOT DECK PICKER (${picked.size}/5 selected) \xB7 Tap cards to toggle:`,
          withNav(rows, {
            back: wiz2.draft.botId ? "bt:d" : "bt:p:1",
            page: cardsPage.page,
            totalPages: cardsPage.totalPages,
            pagePrefix: "bt:dk:"
          })
        );
        return;
      }
      if (data.startsWith("bt:dkt:") && wiz2?.flow === "bot") {
        const pageNum = Number(wiz2.draft.dkPage ?? 1);
        const cardsPage = adminGetCardsPage(db, pageNum, 8);
        const card = cardsPage.cards[Number(data.slice("bt:dkt:".length))];
        if (!card) return;
        const picked = new Set(wiz2.draft.deckCardIds ?? []);
        if (picked.has(card.id)) picked.delete(card.id);
        else if (picked.size < 5) picked.add(card.id);
        wiz2.draft.deckCardIds = Array.from(picked);
        const rows = cardsPage.cards.map((c, i) => [
          btn(`${picked.has(c.id) ? "\u2713 " : ""}${c.name} (${c.classType}\xB7${c.rarity})`, `bt:dkt:${i}`)
        ]);
        if (picked.size === 5) {
          rows.push([btn("\u2705 Continue to Confirm (5/5)", "bt:dks")]);
        }
        reply(
          `BOT DECK PICKER (${picked.size}/5 selected)
Selected: ${wiz2.draft.deckCardIds.map((id) => db.global_cards[id]?.name ?? id).join(", ") || "None"}`,
          withNav(rows, {
            back: wiz2.draft.botId ? "bt:d" : "bt:p:1",
            page: cardsPage.page,
            totalPages: cardsPage.totalPages,
            pagePrefix: "bt:dk:"
          })
        );
        return;
      }
      if (data === "bt:dks" && wiz2?.flow === "bot") {
        const deckIds = wiz2.draft.deckCardIds ?? [];
        if (deckIds.length !== 5) return;
        if (wiz2.draft.mode === "create") {
          wiz2.draft.pendingOp = "create";
          reply(
            `CONFIRM CREATE BOT
Name: ${String(wiz2.draft.name)}
Rank: ${String(wiz2.draft.rank)} \xB7 Difficulty: ${String(wiz2.draft.difficulty)}
Deck: ${deckIds.map((id) => db.global_cards[id]?.name ?? id).join(", ")}`,
            withNav([[btn("\u2705 Confirm Create Bot", "bt:ok")]], { back: "bt:p:1" })
          );
        } else {
          wiz2.draft.pendingOp = "edit";
          wiz2.draft.pendingUpdates = { deckCardIds: deckIds };
          reply(
            `CONFIRM BOT DECK UPDATE
Bot: ${String(wiz2.draft.botId)}
Deck: ${deckIds.map((id) => db.global_cards[id]?.name ?? id).join(", ")}`,
            withNav([[btn("\u2705 Confirm Save Deck", "bt:ok")]], { back: "bt:d" })
          );
        }
        return;
      }
      if ((data === "bt:tg" || data === "bt:rw" || data === "bt:dl") && wiz2?.draft.botId) {
        const bot = db.bots_registry?.[String(wiz2.draft.botId)];
        if (!bot) return;
        if (data === "bt:tg") {
          wiz2.draft.pendingOp = "edit";
          wiz2.draft.pendingUpdates = { active: !bot.active };
          reply(`CONFIRM TOGGLE BOT
Bot: ${bot.name}
Active -> ${!bot.active ? "YES" : "NO"}`, withNav([[btn("\u2705 Confirm", "bt:ok")]], { back: "bt:d" }));
        } else if (data === "bt:rw") {
          wiz2.draft.pendingOp = "edit";
          wiz2.draft.pendingUpdates = { resetRecord: true };
          reply(`CONFIRM RESET BOT RECORD
Bot: ${bot.name}
Reset W/L to 0/0.`, withNav([[btn("\u2705 Confirm", "bt:ok")]], { back: "bt:d" }));
        } else {
          wiz2.draft.pendingOp = "delete";
          reply(`\u26A0\uFE0F CONFIRM DELETE BOT
Bot: ${bot.name} (${bot.bot_id})`, withNav([[btn("\u{1F5D1}\uFE0F Confirm Delete", "bt:ok")]], { back: "bt:d" }));
        }
        return;
      }
      if (data === "bt:ok" && wiz2?.flow === "bot") {
        const op = String(wiz2.draft.pendingOp ?? "");
        if (op === "create") {
          const res2 = adminCreateBot(db, actor, {
            name: String(wiz2.draft.name),
            rank: String(wiz2.draft.rank),
            difficulty: String(wiz2.draft.difficulty),
            deckCardIds: wiz2.draft.deckCardIds ?? []
          });
          clearWizard();
          reply(res2.ok ? `Bot Created: ${res2.data.bot.name} (${res2.data.bot.rank} \xB7 ${res2.data.bot.difficulty})` : `Failed: ${res2.error}`, formatBotsPage(db, 1).replyMarkup);
          return;
        }
        const botId = String(wiz2.draft.botId);
        if (op === "delete") {
          const res2 = adminDeleteBot(db, actor, botId);
          clearWizard();
          reply(res2.ok ? `Bot '${botId}' deleted.` : `Failed: ${res2.error}`, formatBotsPage(db, 1).replyMarkup);
          return;
        }
        const res = adminEditBot(db, actor, botId, wiz2.draft.pendingUpdates ?? {});
        setWizard("bot", 0, { botId });
        const detail = formatBotDetail(db, botId);
        reply(res.ok ? `Bot Updated!

${detail.text}` : `Failed: ${res.error}`, detail.replyMarkup);
        return;
      }
      const buildSkillParamsMarkup = (ef) => {
        const numericRow1 = ef === "HEALING" ? [
          btn("\u{1F49A} Card HP Heal #", "sk:np:heal_per_card"),
          btn("\u{1FAC0} Player HP Heal #", "sk:np:player_hp_heal")
        ] : ef === "BOOSTER" ? [
          btn("\u2694\uFE0F ATK Buff #", "sk:np:atk_boost"),
          btn("\u{1F6E1}\uFE0F DEF Buff #", "sk:np:def_boost")
        ] : [
          btn("\u2B07\uFE0F ATK Reduce #", "sk:np:atk_reduce"),
          btn("\u{1F6E1}\uFE0F DEF Reduce #", "sk:np:def_reduce")
        ];
        const numericRow2 = ef === "HEALING" ? [
          btn("\u{1F4A5} Enemy Player HP Dmg #", "sk:np:player_hp_damage"),
          btn("\u23F1 Cooldown (s) #", "sk:np:cooldown_seconds")
        ] : ef === "BOOSTER" ? [
          btn("\u{1F49A} Card HP Heal #", "sk:np:heal_per_card"),
          btn("\u{1FAC0} Player HP Heal #", "sk:np:player_hp_heal")
        ] : [
          btn("\u{1F494} Card HP Dmg #", "sk:np:card_damage"),
          btn("\u{1FAC0} Player HP Dmg #", "sk:np:player_hp_damage")
        ];
        const numericRow3 = ef === "STANCE_NERF" ? [
          btn("\u{1FA78} Drain ATK #", "sk:np:drain_atk"),
          btn("\u{1F6E1} Steal DEF #", "sk:np:steal_def")
        ] : ef === "BOOSTER" ? [
          btn("\u26A1 Pierce % #", "sk:np:pierce_pct"),
          btn("\u23F1 Cooldown (s) #", "sk:np:cooldown_seconds")
        ] : [];
        return withNav(
          [
            [btn("1 Target", "sk:cp:tc:1"), btn("2 Targets", "sk:cp:tc:2"), btn("3 Targets", "sk:cp:tc:3")],
            [btn("Self", "sk:cp:sc:SELF"), btn("Warrior", "sk:cp:sc:WARRIOR"), btn("Sentinel", "sk:cp:sc:SENTINEL"), btn("Mage", "sk:cp:sc:MAGE")],
            [btn("War+Sen", "sk:cp:sc:WARRIOR_SENTINEL"), btn("All Allies", "sk:cp:sc:ALL"), btn("Enemy All", "sk:cp:sc:ENEMY_ALL")],
            [btn("E.War", "sk:cp:sc:ENEMY_WARRIOR"), btn("E.Sen", "sk:cp:sc:ENEMY_SENTINEL"), btn("E.Mage", "sk:cp:sc:ENEMY_MAGE")],
            numericRow1,
            numericRow2,
            ...numericRow3.length > 0 ? [numericRow3] : [],
            ...ef === "BOOSTER" || ef === "STANCE_NERF" ? [[btn("Stat: ATK", "sk:cp:st:ATK"), btn("Stat: DEF", "sk:cp:st:DEF"), btn("Stat: Card HP", "sk:cp:st:HP")]] : [],
            [btn("Dur: Phase", "sk:cp:du:PHASE"), btn("Dur: Duel", "sk:cp:du:DUEL"), btn("1\xD7/Duel", "sk:cp:fr:ONCE_PER_DUEL"), btn("1\xD7/Phase", "sk:cp:fr:ONCE_PER_PHASE")],
            [btn("CD 0s", "sk:cp:cd:0"), btn("CD 30m", "sk:cp:cd:1800"), btn("CD 2h", "sk:cp:cd:7200")],
            [btn("\u27A1\uFE0F Next: Choose Icon", "sk:cp:next")]
          ],
          { back: "menu:skills:1" }
        );
      };
      const formatSkillDraftSummary = (d) => {
        const ef = String(d.effect_type ?? "HEALING");
        const lines = [
          `CREATE SKILL (Step 4/7) \xB7 ${String(d.name ?? "")} [${ef}]`,
          `Targets: ${String(d.target_count ?? 1)}\xD7 ${String(d.target_scope ?? "ALL")} \xB7 ${String(d.frequency ?? "ONCE_PER_DUEL")} \xB7 Dur: ${String(d.duration ?? "PHASE")}`,
          `Cooldown: ${formatSkillCooldownDuration(Number(d.cooldown_seconds ?? 0)) || "0s"}`
        ];
        if (ef === "HEALING") {
          lines.push(`Card HP (per card) Heal: +${String(d.heal_per_card ?? 0)} \xB7 Player HP (Vessel) Heal: +${String(d.player_hp_heal ?? d.core_heal ?? 0)} \xB7 Enemy Player HP Dmg: -${String(d.player_hp_damage ?? 0)}`);
        } else if (ef === "BOOSTER") {
          lines.push(`ATK Buff: +${String(d.atk_boost ?? (d.stat_type === "ATK" ? d.boost_amount ?? 2 : 0))} \xB7 DEF Buff: +${String(d.def_boost ?? (d.stat_type === "DEF" ? d.boost_amount ?? 0 : 0))} \xB7 Pierce: ${String(d.pierce_pct ?? 0)}%`);
          lines.push(`Card HP Heal: +${String(d.heal_per_card ?? 0)} \xB7 Player HP (Vessel) Heal: +${String(d.player_hp_heal ?? 0)}`);
        } else if (ef === "STANCE_NERF") {
          lines.push(`ATK Reduce: -${String(d.atk_reduce ?? 0)} \xB7 DEF Reduce: -${String(d.def_reduce ?? 2)} \xB7 Drain ATK: ${String(d.drain_atk ?? 0)} \xB7 Steal DEF: ${String(d.steal_def ?? 0)}`);
          lines.push(`Card HP (per card) Dmg: -${String(d.card_damage ?? 0)} \xB7 Player HP (Vessel) Dmg: -${String(d.player_hp_damage ?? 0)}`);
        }
        lines.push("Tap any Scope, Stat, or # Number prompt (Admin Override, no caps):");
        return lines.join("\n");
      };
      if (data === "menu:skills:1" || data.startsWith("sk:p:")) {
        const pageNum = data === "menu:skills:1" ? 1 : Math.max(1, Number(data.slice("sk:p:".length)) || 1);
        const view = formatSkillsPage(db, pageNum);
        clearWizard();
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("sk:s:")) {
        const [, , pStr, iStr] = data.split(":");
        const list = adminGetSkillsPage(db, Number(pStr) || 1, 6);
        const picked = list.skills[Number(iStr) || 0];
        if (!picked) return;
        setWizard("skill", 0, { skillId: picked.skill_id, mode: "detail" });
        const detail = formatSkillDetail(db, picked.skill_id);
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === "sk:new") {
        setWizard("skill", 1, {
          mode: "create",
          adminOverride: true,
          target_count: 1,
          target_scope: "ALL",
          trigger_phase: "PHASE_2_FLEX",
          frequency: "ONCE_PER_DUEL",
          cooldown_seconds: 0,
          duration: "PHASE"
        });
        reply(
          "CREATE SKILL (Step 1/7) \xB7 Choose Category:",
          withNav([[btn("\u{1F4D8} Normal (Rank)", "sk:ct:NORMAL"), btn("\u{1F31F} Special (Quest/Gift)", "sk:ct:SPECIAL")]], { back: "menu:skills:1" })
        );
        return;
      }
      if (data.startsWith("sk:ct:") && wiz2?.flow === "skill") {
        wiz2.draft.type = data.slice("sk:ct:".length);
        wiz2.step = 2;
        reply(
          `CREATE SKILL (Step 2/7) \xB7 Type: ${String(wiz2.draft.type)}
Reply with Skill Name (e.g., Astral Chalice):`,
          withNav([], { back: "sk:new" })
        );
        return;
      }
      if (data.startsWith("sk:ce:") && wiz2?.flow === "skill") {
        const ef = data.slice("sk:ce:".length);
        wiz2.draft.effect_type = ef;
        wiz2.draft.cooldown_seconds = ef === "STANCE_SWAP" ? 7200 : ef === "STANCE_NERF" ? 1800 : 0;
        if (ef === "HEALING") {
          wiz2.draft.heal_per_card = 3;
          wiz2.draft.core_heal = 0;
          wiz2.draft.player_hp_heal = 0;
        } else if (ef === "BOOSTER") {
          wiz2.draft.stat_type = "ATK";
          wiz2.draft.boost_amount = 2;
          wiz2.draft.atk_boost = 2;
          wiz2.draft.duration = "PHASE";
        } else if (ef === "STANCE_NERF") {
          wiz2.draft.stat_type = "DEF";
          wiz2.draft.reduction_amount = 2;
          wiz2.draft.def_reduce = 2;
          wiz2.draft.duration = "PHASE";
        }
        wiz2.step = 4;
        reply(formatSkillDraftSummary(wiz2.draft), buildSkillParamsMarkup(ef));
        return;
      }
      if (data.startsWith("sk:np:") && wiz2?.flow === "skill") {
        const field = data.slice("sk:np:".length);
        const labelMap = {
          heal_per_card: "Card HP (per card) Heal",
          player_hp_heal: "Player HP (Vessel) Heal",
          card_damage: "Card HP (per card) Damage",
          player_hp_damage: "Player HP (Vessel) Damage",
          atk_boost: "ATK Buff",
          atk_reduce: "ATK Reduce",
          def_boost: "DEF Buff",
          def_reduce: "DEF Reduce",
          drain_atk: "Drain ATK",
          steal_def: "Steal DEF",
          pierce_pct: "Pierce % (0-100)",
          cooldown_seconds: "Cooldown Seconds"
        };
        wiz2.draft.numericField = field;
        wiz2.step = 41;
        reply(
          `SKILL PARAM \xB7 Enter a SINGLE integer >= 0 for ${labelMap[field] ?? field} (Admin Override \u2014 no caps):`,
          withNav([[btn("Cancel Value Input", "sk:cp:show")]], { back: "menu:skills:1" })
        );
        return;
      }
      if (data.startsWith("sk:cp:") && wiz2?.flow === "skill") {
        const parts = data.split(":");
        const sub = parts[2];
        const val = parts[3] ?? "";
        if (sub === "tc") wiz2.draft.target_count = Number(val);
        else if (sub === "sc") wiz2.draft.target_scope = val;
        else if (sub === "st") wiz2.draft.stat_type = val;
        else if (sub === "du") wiz2.draft.duration = val;
        else if (sub === "fr") wiz2.draft.frequency = val;
        else if (sub === "tr") wiz2.draft.trigger_phase = val;
        else if (sub === "cd") wiz2.draft.cooldown_seconds = Number(val);
        if (sub === "next") {
          wiz2.step = 5;
          const picker = buildSkillIconPickerRows(1, "sk:cik:", "sk:new");
          reply(`CREATE SKILL (Step 5/7) \xB7 Pick Drawn Icon Motif (${picker.page}/${picker.totalPages}):`, picker.replyMarkup);
          return;
        }
        wiz2.step = 4;
        const ef = String(wiz2.draft.effect_type ?? "HEALING");
        reply(formatSkillDraftSummary(wiz2.draft), buildSkillParamsMarkup(ef));
        return;
      }
      if (data.startsWith("sk:ci:") && wiz2?.flow === "skill") {
        const pg = Math.max(1, Number(data.slice("sk:ci:".length)) || 1);
        const picker = buildSkillIconPickerRows(pg, "sk:cik:", "sk:new");
        reply(`CREATE SKILL (Step 5/7) \xB7 Pick Drawn Icon Motif (${picker.page}/${picker.totalPages}):`, picker.replyMarkup);
        return;
      }
      if (data.startsWith("sk:cik:") && wiz2?.flow === "skill") {
        const rawSel = data.slice("sk:cik:".length);
        const idxNum = Number(rawSel);
        const resolvedIcon = /^\d+$/.test(rawSel) && SKILL_ICON_MOTIFS[idxNum] ? SKILL_ICON_MOTIFS[idxNum].key : rawSel;
        wiz2.draft.icon_key = resolvedIcon;
        wiz2.step = 6;
        reply(
          `CREATE SKILL (Step 6/7) \xB7 Icon: ${resolvedIcon}
Choose Unlock Source:`,
          withNav(
            [
              [btn("\u{1F3C5} Rank E\u2013S Tier", "sk:cs:RANK"), btn("\u{1F4DC} Quest Reward", "sk:cs:QUEST")],
              [btn("\u{1F311} Scenario Reward", "sk:cs:SCENARIO"), btn("\u{1F381} Admin Gift Only", "sk:cs:ADMIN_GIFT")]
            ],
            { back: "sk:ci:1" }
          )
        );
        return;
      }
      if (data.startsWith("sk:cs:") && wiz2?.flow === "skill") {
        const kind = data.slice("sk:cs:".length);
        if (kind === "RANK") {
          reply(
            "CREATE SKILL (Step 6/7) \xB7 Pick Rank Tier:",
            withNav(
              [
                ["E", "D", "C"].map((r) => btn(`Rank ${r}`, `sk:cr:${r}`)),
                ["B", "A", "S"].map((r) => btn(`Rank ${r}`, `sk:cr:${r}`))
              ],
              { back: "sk:ci:1" }
            )
          );
          return;
        }
        wiz2.draft.unlock_source = { kind };
        wiz2.step = 7;
        reply(
          `CREATE SKILL \xB7 REVIEW & CONFIRM
Name: ${String(wiz2.draft.name)}
Type: ${String(wiz2.draft.type)} \xB7 Effect: ${String(wiz2.draft.effect_type)}
Icon: ${String(wiz2.draft.icon_key)} \xB7 Targets: ${String(wiz2.draft.target_count)}\xD7 ${String(wiz2.draft.target_scope)}
Cooldown: ${formatSkillCooldownDuration(Number(wiz2.draft.cooldown_seconds ?? 0))}
Unlock: ${kind}`,
          withNav([[btn("\u2705 Confirm Create Skill", "sk:ok")]], { back: "menu:skills:1" })
        );
        return;
      }
      if (data.startsWith("sk:cr:") && wiz2?.flow === "skill") {
        const rk = data.slice("sk:cr:".length);
        wiz2.draft.unlock_source = { kind: "RANK", rank: rk };
        wiz2.step = 7;
        reply(
          `CREATE SKILL \xB7 REVIEW & CONFIRM
Name: ${String(wiz2.draft.name)}
Type: ${String(wiz2.draft.type)} \xB7 Effect: ${String(wiz2.draft.effect_type)}
Icon: ${String(wiz2.draft.icon_key)} \xB7 Targets: ${String(wiz2.draft.target_count)}\xD7 ${String(wiz2.draft.target_scope)}
Cooldown: ${formatSkillCooldownDuration(Number(wiz2.draft.cooldown_seconds ?? 0))}
Unlock: Rank ${rk}`,
          withNav([[btn("\u2705 Confirm Create Skill", "sk:ok")]], { back: "menu:skills:1" })
        );
        return;
      }
      if (data === "sk:ok" && wiz2?.flow === "skill" && wiz2.draft.mode === "create") {
        const res = adminCreateSkill(db, actor, { ...wiz2.draft, adminOverride: true });
        clearWizard();
        const page = formatSkillsPage(db, 1);
        reply(
          res.ok ? `Skill Created: ${res.data.skill.name} (${res.data.skill.skill_id})
${getSkillEffectSummary(res.data.skill)}

${page.text}` : `Create Skill failed: ${res.error}`,
          page.replyMarkup
        );
        return;
      }
      if (wiz2?.flow === "skill" && wiz2.draft.skillId) {
        const skillId = String(wiz2.draft.skillId);
        if (data === "sk:en") {
          setWizard("skill", 20, { skillId, mode: "editName" });
          reply(`EDIT SKILL NAME \xB7 Send new name for '${skillId}':`, withNav([], { back: "menu:skills:1" }));
          return;
        }
        if (data === "sk:ep") {
          setWizard("skill", 21, { skillId, mode: "editParams" });
          reply(
            "EDIT SKILL PARAMS \xB7 Send key=value pairs:\nExample: heal=4 playerHpHeal=2 cardDmg=2 playerHpDmg=1 atkBoost=3 defReduce=2 targets=2 scope=ALL cd=0",
            withNav([], { back: "menu:skills:1" })
          );
          return;
        }
        if (data === "sk:et") {
          const cur = db.skill_registry?.[skillId];
          if (!cur) return;
          adminEditSkill(db, actor, skillId, { type: cur.type === "NORMAL" ? "SPECIAL" : "NORMAL", adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Skill type toggled!

${d.text}`, d.replyMarkup);
          return;
        }
        if (data === "sk:ee") {
          reply(
            `EDIT EFFECT TYPE \xB7 ${skillId}`,
            withNav(
              [
                [btn("\u{1F49A} Healing", "sk:eek:HEALING"), btn("\u{1F525} Booster", "sk:eek:BOOSTER")],
                [btn("\u{1F504} Stance Swap", "sk:eek:STANCE_SWAP"), btn("\u{1F480} Stance Nerf", "sk:eek:STANCE_NERF")]
              ],
              { back: "menu:skills:1" }
            )
          );
          return;
        }
        if (data.startsWith("sk:eek:")) {
          const ef = data.slice("sk:eek:".length);
          adminEditSkill(db, actor, skillId, { effect_type: ef, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Effect updated to ${ef}!

${d.text}`, d.replyMarkup);
          return;
        }
        if (data.startsWith("sk:ei:")) {
          const pg = Math.max(1, Number(data.slice("sk:ei:".length)) || 1);
          const picker = buildSkillIconPickerRows(pg, "sk:eik:", "menu:skills:1");
          reply(`EDIT ICON \xB7 ${skillId} (${picker.page}/${picker.totalPages})`, picker.replyMarkup);
          return;
        }
        if (data.startsWith("sk:eik:")) {
          const rawSel = data.slice("sk:eik:".length);
          const idxNum = Number(rawSel);
          const key = /^\d+$/.test(rawSel) && SKILL_ICON_MOTIFS[idxNum] ? SKILL_ICON_MOTIFS[idxNum].key : rawSel;
          adminEditSkill(db, actor, skillId, { icon_key: key, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Icon updated to ${key}!

${d.text}`, d.replyMarkup);
          return;
        }
        if (data === "sk:ecd") {
          reply(
            `EDIT COOLDOWN \xB7 ${skillId}`,
            withNav(
              [
                [btn("0s (None)", "sk:ecdv:0"), btn("15m", "sk:ecdv:900"), btn("30m", "sk:ecdv:1800")],
                [btn("1h", "sk:ecdv:3600"), btn("2h", "sk:ecdv:7200"), btn("4h", "sk:ecdv:14400")]
              ],
              { back: "menu:skills:1" }
            )
          );
          return;
        }
        if (data.startsWith("sk:ecdv:")) {
          const sec = Number(data.slice("sk:ecdv:".length));
          adminEditSkill(db, actor, skillId, { cooldown_seconds: sec, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Cooldown set to ${formatSkillCooldownDuration(sec)}!

${d.text}`, d.replyMarkup);
          return;
        }
        if (data === "sk:etr") {
          reply(
            `EDIT TRIGGER PHASE \xB7 ${skillId}`,
            withNav(
              [
                [btn("Phase 1 Clash", "sk:etrv:PHASE_1_AUTO_CLASH"), btn("Phase 2 Flex", "sk:etrv:PHASE_2_FLEX")],
                [btn("Post-Clash", "sk:etrv:POST_CLASH"), btn("On Player HP Dmg", "sk:etrv:ON_CORE_DAMAGE")]
              ],
              { back: "menu:skills:1" }
            )
          );
          return;
        }
        if (data.startsWith("sk:etrv:")) {
          const tr = data.slice("sk:etrv:".length);
          adminEditSkill(db, actor, skillId, { trigger_phase: tr, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Trigger phase set to ${tr}!

${d.text}`, d.replyMarkup);
          return;
        }
        if (data === "sk:tg") {
          const r = adminToggleSkill(db, actor, skillId);
          const d = formatSkillDetail(db, skillId);
          reply(r.ok ? `Active toggled!

${d.text}` : `Failed: ${r.error}`, d.replyMarkup);
          return;
        }
        if (data.startsWith("sk:g:")) {
          const pg = Math.max(1, Number(data.slice("sk:g:".length)) || 1);
          const pPage = adminGetPlayersPage(db, pg, 8);
          const rows = pPage.players.map((p, i) => [btn(`${p.username} (${p.telegram_id})`, `sk:gs:${pg}:${i}`)]);
          reply(
            `GIFT SKILL '${skillId}' TO PLAYER`,
            withNav(rows, { back: "menu:skills:1", page: pPage.page, totalPages: pPage.totalPages, pagePrefix: "sk:g:" })
          );
          return;
        }
        if (data.startsWith("sk:gs:")) {
          const [, , pgStr, iStr] = data.split(":");
          const pPage = adminGetPlayersPage(db, Number(pgStr) || 1, 8);
          const p = pPage.players[Number(iStr) || 0];
          if (!p) return;
          const r = adminGiftSkillToPlayer(db, actor, { telegramId: p.telegram_id, skillId, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(r.ok ? `Gifted ${r.data.skillName} to ${p.username} (Mailbox sent)!

${d.text}` : `Gift failed: ${r.error}`, d.replyMarkup);
          return;
        }
        if (data === "sk:dl") {
          const r = adminDeleteSkill(db, actor, skillId, false);
          if (r.ok) {
            clearWizard();
            const page = formatSkillsPage(db, 1);
            reply(`Deleted skill '${skillId}'.

${page.text}`, page.replyMarkup);
          } else {
            reply(`\u26A0\uFE0F ${r.error}`, withNav([[btn("\u{1F5D1} Force Delete Anyway", "sk:dlf")]], { back: "menu:skills:1" }));
          }
          return;
        }
        if (data === "sk:dlf") {
          const r = adminDeleteSkill(db, actor, skillId, true);
          clearWizard();
          const page = formatSkillsPage(db, 1);
          reply(r.ok ? `Deleted skill '${skillId}' (removed from ${r.data.ownerCount ?? 0} player(s)).

${page.text}` : `Failed: ${r.error}`, page.replyMarkup);
          return;
        }
      }
      if (data === "st:m") {
        const catalog = getEffectiveStoreCatalog(db);
        const lines = catalog.map((it, idx) => {
          const status = it.active ? "\u2705" : "\u{1F6AB}";
          return `${idx + 1}. ${status} ${it.title} \u2014 ${it.defaultStars === 0 ? "PRICELESS (0\u2605)" : `${it.defaultStars}\u2605`}${it.isBuiltin ? "" : " [CUSTOM]"}`;
        });
        const rows = catalog.map((it, idx) => [
          btn(`${it.active ? "\u2705" : "\u{1F6AB}"} ${it.title} (${it.defaultStars}\u2605)`, `st:i:${idx}`)
        ]);
        rows.push([btn("\u2795 Add Store Item", "st:new"), btn("\u{1F5D1} DELETE ALL", "da:store:1")]);
        reply(`STORE ITEMS MANAGER
${lines.join("\n")}`, withNav(rows, { back: "menu:admin" }));
        return;
      }
      if (data === "st:new") {
        setWizard("store", 10, { op: "createItem" });
        reply(
          "ADD STORE ITEM \xB7 Reply with:\nTitle | Subtitle | StarsPrice\nExample: Neon Aura | Glowing rift frame | 150",
          withNav([], { back: "st:m" })
        );
        return;
      }
      if (data.startsWith("st:i:")) {
        const catalog = getEffectiveStoreCatalog(db);
        const item = catalog[Number(data.slice("st:i:".length))];
        if (!item) return;
        setWizard("store", 0, { itemId: item.id, active: item.active, isBuiltin: item.isBuiltin });
        reply(
          `STORE ITEM \xB7 ${item.title}
Price: ${item.defaultStars === 0 ? "PRICELESS (0\u2605)" : `${item.defaultStars}\u2605`} \xB7 Active: ${item.active ? "YES" : "NO"}`,
          withNav(
            [
              [btn("0\u2605 (PRICELESS)", "st:gp:0"), btn("50\u2605", "st:gp:50"), btn("100\u2605", "st:gp:100"), btn("250\u2605", "st:gp:250")],
              [btn("\u{1F381} Free Gift to Player", "st:g:1"), btn("\u{1F464} Set Price for Player", "st:pl:1")],
              [btn(item.active ? "\u{1F6AB} Disable Item" : "\u2705 Enable Item", "st:tg"), btn(item.isBuiltin ? "\u{1F6AB} Hide Built-in" : "\u{1F5D1}\uFE0F Delete Item", "st:dl")]
            ],
            { back: "st:m" }
          )
        );
        return;
      }
      if (data === "st:tg" && wiz2?.draft.itemId) {
        const itemId = String(wiz2.draft.itemId);
        const nextActive = !Boolean(wiz2.draft.active);
        const r = adminToggleStoreItem(db, actor, itemId, nextActive);
        clearWizard();
        reply(r.ok ? `Store item '${itemId}' active=${nextActive}` : `Failed: ${r.error}`, buildAdminMainMenu());
        return;
      }
      if (data === "st:dl" && wiz2?.draft.itemId) {
        const itemId = String(wiz2.draft.itemId);
        const r = adminDeleteStoreItem(db, actor, itemId);
        clearWizard();
        reply(
          r.ok ? r.data.disabledBuiltin ? `Built-in store item '${itemId}' hidden from store.` : `Custom store item '${itemId}' deleted.` : `Failed: ${r.error}`,
          buildAdminMainMenu()
        );
        return;
      }
      if (data.startsWith("st:gp:") && wiz2?.draft.itemId) {
        const stars = Number(data.slice("st:gp:".length));
        const itemId = String(wiz2.draft.itemId);
        setWizard("store", 99, { itemId, op: "globalPrice", stars });
        reply(
          `CONFIRM GLOBAL STORE PRICE
Item: ${itemId}
New Price: ${stars === 0 ? "PRICELESS (0\u2605)" : `${stars}\u2605`}`,
          withNav([[btn("\u2705 Confirm Price", "st:ok")]], { back: "st:m" })
        );
        return;
      }
      if ((data.startsWith("st:g:") || data.startsWith("st:pl:")) && wiz2?.draft.itemId) {
        const isGift = data.startsWith("st:g:");
        const pageNum = Math.max(1, Number(data.split(":")[2]) || 1);
        const pPage = adminGetPlayersPage(db, pageNum, 8);
        const rows = pPage.players.map((p, i) => [
          btn(`${p.username} (${p.telegram_id})`, `${isGift ? "st:gs:" : "st:pls:"}${pageNum}:${i}`)
        ]);
        reply(
          `${isGift ? "GIFT STORE ITEM" : "SET 0\u2605 PRICELESS FOR PLAYER"} \xB7 ${String(wiz2.draft.itemId)}`,
          withNav(rows, {
            back: "st:m",
            page: pPage.page,
            totalPages: pPage.totalPages,
            pagePrefix: isGift ? "st:g:" : "st:pl:"
          })
        );
        return;
      }
      if ((data.startsWith("st:gs:") || data.startsWith("st:pls:")) && wiz2?.draft.itemId) {
        const isGift = data.startsWith("st:gs:");
        const [, , pStr, idxStr] = data.split(":");
        const pPage = adminGetPlayersPage(db, Number(pStr) || 1, 8);
        const p = pPage.players[Number(idxStr) || 0];
        if (!p) return;
        const itemId = String(wiz2.draft.itemId);
        setWizard("store", 99, { itemId, telegramId: p.telegram_id, op: isGift ? "gift" : "playerZero" });
        reply(
          `CONFIRM ${isGift ? "STORE GIFT" : "PLAYER 0\u2605 OVERRIDE"}
Player: ${p.username} (${p.telegram_id})
Item: ${itemId}`,
          withNav([[btn("\u2705 Confirm", "st:ok")]], { back: "st:m" })
        );
        return;
      }
      if (data === "st:ok" && wiz2?.flow === "store") {
        const op = String(wiz2.draft.op);
        const itemId = String(wiz2.draft.itemId);
        if (op === "globalPrice") {
          const r = adminSetStorePrice(db, actor, { itemId, stars: Number(wiz2.draft.stars) });
          clearWizard();
          reply(r.ok ? `Global price updated: ${itemId} = ${r.data.stars}\u2605` : `Failed: ${r.error}`, buildAdminMainMenu());
        } else if (op === "playerZero") {
          const r = adminSetStorePrice(db, actor, { itemId, stars: 0, telegramId: String(wiz2.draft.telegramId) });
          clearWizard();
          reply(r.ok ? `Player override set: ${itemId} = PRICELESS (0\u2605)` : `Failed: ${r.error}`, buildAdminMainMenu());
        } else if (op === "gift") {
          const r = adminGiftStoreItem(db, actor, { telegramId: String(wiz2.draft.telegramId), itemId });
          clearWizard();
          reply(r.ok ? `Gifted ${itemId} to ${String(wiz2.draft.telegramId)}!` : `Failed: ${r.error}`, buildAdminMainMenu());
        }
        return;
      }
      const renderPackConfigMenu = () => {
        const p = db.pack_config;
        const odds = computeNormalizedPackOdds(Object.values(db.global_cards), p);
        const modeLabel = odds.weightMode === "percentage" ? "Percentage (0.1%-100%)" : "Relative (Normalized \u2022 Rec.)";
        const sampleCards = odds.cards.slice(0, 6).map(
          (c) => `\u2022 ${c.name.slice(0, 18)} (${c.rarity[0]}): w=${c.rawWeight} \u2192 ${c.overallPct}%`
        );
        const warnText = odds.warnings.length > 0 ? `
\u26A0\uFE0F ${odds.warnings[0]}` : "";
        reply(
          `PACK CONFIG
Price: ${p.packPrice} Cores \xB7 Holo: ${p.holoUnlockOddsPct}%
Weight Mode: ${modeLabel}
Rarity %: C ${odds.rarityPct.COMMON}% (${odds.eligibleCounts.COMMON}) / R ${odds.rarityPct.RARE}% (${odds.eligibleCounts.RARE}) / M ${odds.rarityPct.MYTHIC}% (${odds.eligibleCounts.MYTHIC}) / S ${odds.rarityPct.SHADOW}% (${odds.eligibleCounts.SHADOW}) / L ${odds.rarityPct.LEGENDARY}% (${odds.eligibleCounts.LEGENDARY})${sampleCards.length ? `

Top Pool Odds:
${sampleCards.join("\n")}` : ""}${warnText}`,
          withNav(
            [
              [
                btn(`${odds.weightMode === "relative" ? "\u2705 " : ""}Mode: Relative`, "pk:m:rel"),
                btn(`${odds.weightMode === "percentage" ? "\u2705 " : ""}Mode: % (0.1-100)`, "pk:m:pct")
              ],
              [btn("Price 25", "pk:p:25"), btn("Price 40", "pk:p:40"), btn("Price 60", "pk:p:60")],
              [btn("Holo 15%", "pk:h:15"), btn("Holo 30%", "pk:h:30")],
              [btn("\u{1F4CA} Edit Rarity Pull %", "pk:rw"), btn("\u{1F0CF} Card Weight Overrides", "pk:cw:1")],
              [btn("Standard Odds", "pk:o:std"), btn("Mythic Festival", "pk:o:fest")],
              [btn("\u{1F5D1}\uFE0F Reset Pack Defaults", "pk:rst")]
            ],
            { back: "menu:admin" }
          )
        );
      };
      const renderRarityRatesEditor = (draftRw) => {
        const sum = Math.max(0, Object.values(draftRw).reduce((acc, v) => acc + Number(v || 0), 0));
        const pct = (r) => sum > 0 ? (Number(draftRw[r] || 0) / sum * 100).toFixed(1) : "0.0";
        reply(
          [
            `EDIT RARITY PULL RATES (Raw Sum: ${sum})`,
            `Live Normalized % Preview (sum > 0 required):`,
            `\u2022 COMMON: ${draftRw.COMMON ?? 0} (${pct("COMMON")}%)`,
            `\u2022 RARE: ${draftRw.RARE ?? 0} (${pct("RARE")}%)`,
            `\u2022 MYTHIC: ${draftRw.MYTHIC ?? 0} (${pct("MYTHIC")}%)`,
            `\u2022 SHADOW: ${draftRw.SHADOW ?? 0} (${pct("SHADOW")}%)`,
            `\u2022 LEGENDARY: ${draftRw.LEGENDARY ?? 0} (${pct("LEGENDARY")}%)`,
            `Tap a rarity to edit, or reply "COMMON=45 RARE=30 ...":`
          ].join("\n"),
          withNav(
            [
              [btn(`COMMON (${pct("COMMON")}%)`, "pk:rws:COMMON"), btn(`RARE (${pct("RARE")}%)`, "pk:rws:RARE")],
              [btn(`MYTHIC (${pct("MYTHIC")}%)`, "pk:rws:MYTHIC"), btn(`SHADOW (${pct("SHADOW")}%)`, "pk:rws:SHADOW")],
              [btn(`LEGENDARY (${pct("LEGENDARY")}%)`, "pk:rws:LEGENDARY")],
              [btn("\u2705 Save Pull Rates", "pk:rwok")]
            ],
            { back: "menu:packconfig" }
          )
        );
      };
      if (data === "menu:packconfig") {
        clearWizard();
        renderPackConfigMenu();
        return;
      }
      if (data === "pk:rw") {
        const rw = { ...db.pack_config.rarityWeights };
        setWizard("packconfig", 10, { rw });
        renderRarityRatesEditor(rw);
        return;
      }
      if (data.startsWith("pk:rws:") && wiz2?.flow === "packconfig") {
        const rar = data.slice("pk:rws:".length);
        const rw = { ...wiz2.draft.rw ?? db.pack_config.rarityWeights };
        wiz2.draft.selectedRarity = rar;
        wiz2.step = 11;
        const sum = Math.max(1e-3, Object.values(rw).reduce((acc, v) => acc + Number(v || 0), 0));
        const pct = (Number(rw[rar] || 0) / sum * 100).toFixed(1);
        reply(
          `ADJUST ${rar} PULL WEIGHT
Current Weight: ${rw[rar] ?? 0} (Normalized: ${pct}%)
Tap +/- or send a number >= 0:`,
          withNav(
            [
              [btn("-10", `pk:rwa:${rar}:-10`), btn("-5", `pk:rwa:${rar}:-5`), btn("-1", `pk:rwa:${rar}:-1`)],
              [btn("+1", `pk:rwa:${rar}:1`), btn("+5", `pk:rwa:${rar}:5`), btn("+10", `pk:rwa:${rar}:10`)],
              [btn("\u21A9 Rarity Overview", "pk:rwv"), btn("\u2705 Save Pull Rates", "pk:rwok")]
            ],
            { back: "pk:rwv" }
          )
        );
        return;
      }
      if (data === "pk:rwv" && wiz2?.flow === "packconfig") {
        const rw = { ...wiz2.draft.rw ?? db.pack_config.rarityWeights };
        wiz2.step = 10;
        renderRarityRatesEditor(rw);
        return;
      }
      if (data.startsWith("pk:rwa:") && wiz2?.flow === "packconfig") {
        const [, , rar, deltaStr] = data.split(":");
        const rw = { ...wiz2.draft.rw ?? db.pack_config.rarityWeights };
        rw[rar] = Math.max(0, Number(((rw[rar] ?? 0) + Number(deltaStr)).toFixed(2)));
        wiz2.draft.rw = rw;
        const sum = Math.max(1e-3, Object.values(rw).reduce((acc, v) => acc + Number(v || 0), 0));
        const pct = (Number(rw[rar] || 0) / sum * 100).toFixed(1);
        reply(
          `ADJUST ${rar} PULL WEIGHT
New Weight: ${rw[rar]} (Normalized: ${pct}%)
Sum: ${sum.toFixed(1)}`,
          withNav(
            [
              [btn("-10", `pk:rwa:${rar}:-10`), btn("-5", `pk:rwa:${rar}:-5`), btn("-1", `pk:rwa:${rar}:-1`)],
              [btn("+1", `pk:rwa:${rar}:1`), btn("+5", `pk:rwa:${rar}:5`), btn("+10", `pk:rwa:${rar}:10`)],
              [btn("\u21A9 Rarity Overview", "pk:rwv"), btn("\u2705 Save Pull Rates", "pk:rwok")]
            ],
            { back: "pk:rwv" }
          )
        );
        return;
      }
      if (data === "pk:rwok" && wiz2?.flow === "packconfig") {
        const rw = wiz2.draft.rw ?? db.pack_config.rarityWeights;
        const res = adminUpdatePackConfig(db, actor, {
          rarityWeights: rw,
          normalizeRarityWeights: true,
          adminOverride: true
        });
        clearWizard();
        reply(
          res.ok ? `Pull Rates Updated!
Odds: ${JSON.stringify(res.data.packConfig.rarityWeights)}${res.data?.warnings?.length ? `
\u26A0\uFE0F ${res.data.warnings[0]}` : ""}` : `Pull Rates rejected: ${res.error}`,
          buildAdminMainMenu()
        );
        return;
      }
      if (data.startsWith("pk:cw:")) {
        const pg = Math.max(1, Number(data.slice("pk:cw:".length)) || 1);
        const odds = computeNormalizedPackOdds(Object.values(db.global_cards), db.pack_config);
        const pageRes = adminGetCardsPage(db, pg, 8);
        const lines = pageRes.cards.map((c, i) => {
          const ov = db.pack_config.cardWeightOverrides[c.id];
          const found = odds.cards.find((x) => x.id === c.id);
          return `${i + 1}. ${c.name} (${c.rarity[0]}) \xB7 w=${ov !== void 0 ? `${ov} [OVR]` : c.packWeight} \u2192 ${found ? `${found.overallPct}%` : "0%"}`;
        });
        const rows = pageRes.cards.map((c, i) => [
          btn(`${c.name.slice(0, 18)} (w=${db.pack_config.cardWeightOverrides[c.id] ?? c.packWeight})`, `pk:cws:${pageRes.page}:${i}`)
        ]);
        reply(
          `PER-CARD PACK WEIGHT OVERRIDES (Page ${pageRes.page}/${pageRes.totalPages})
${lines.join("\n")}`,
          withNav(rows, { back: "menu:packconfig", page: pageRes.page, totalPages: pageRes.totalPages, pagePrefix: "pk:cw:" })
        );
        return;
      }
      if (data.startsWith("pk:cws:")) {
        const [, , pStr, iStr] = data.split(":");
        const pageRes = adminGetCardsPage(db, Number(pStr) || 1, 8);
        const card = pageRes.cards[Number(iStr) || 0];
        if (!card) return;
        const curOv = db.pack_config.cardWeightOverrides[card.id];
        setWizard("packconfig", 20, { cardId: card.id });
        reply(
          `CARD WEIGHT OVERRIDE \xB7 ${card.name}
Base Weight: ${card.packWeight} \xB7 Override: ${curOv !== void 0 ? curOv : "None"}
Tap an override weight or reply with a number >= 0:`,
          withNav(
            [
              [btn("0 (Exclude)", "pk:cwk:0"), btn("5", "pk:cwk:5"), btn("10", "pk:cwk:10")],
              [btn("25", "pk:cwk:25"), btn("50", "pk:cwk:50"), btn("Clear Override", "pk:cwk:clear")]
            ],
            { back: "pk:cw:1" }
          )
        );
        return;
      }
      if (data.startsWith("pk:cwk:") && wiz2?.flow === "packconfig" && wiz2.draft.cardId) {
        const cardId = String(wiz2.draft.cardId);
        const raw = data.slice("pk:cwk:".length);
        if (raw === "clear") {
          delete db.pack_config.cardWeightOverrides[cardId];
          db.pack_config.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          appendAdminAuditLog(db, {
            admin_id: actor.adminId,
            action: "UPDATE_PACK_CONFIG",
            target: `cardWeightOverrides.${cardId}`,
            payload: { cleared: true },
            ip: actor.ip,
            result: "SUCCESS"
          });
          clearWizard();
          reply(`Cleared weight override for '${cardId}'.`, buildAdminMainMenu());
          return;
        }
        const weight = Math.max(0, Number(raw) || 0);
        const res = adminUpdatePackConfig(db, actor, { cardWeightOverrides: { [cardId]: weight } });
        clearWizard();
        reply(
          res.ok ? `Set card weight override '${cardId}' = ${weight}` : `Failed: ${res.error}`,
          buildAdminMainMenu()
        );
        return;
      }
      if (data === "pk:rst") {
        reply(
          "\u26A0\uFE0F CONFIRM RESET PACK CONFIG\nRestore default pack price (40 Cores), relative weight mode, holo odds & rarity weights?",
          withNav([[btn("\u{1F5D1}\uFE0F Confirm Reset Pack Defaults", "pk:rsk")]], { back: "menu:packconfig" })
        );
        return;
      }
      if (data === "pk:rsk") {
        const res = adminUpdatePackConfig(db, actor, {
          packPrice: DEFAULT_PACK_CONFIG.packPrice,
          cardWeightMode: DEFAULT_PACK_CONFIG.cardWeightMode,
          holoUnlockOddsPct: DEFAULT_PACK_CONFIG.holoUnlockOddsPct,
          rarityWeights: { ...DEFAULT_PACK_CONFIG.rarityWeights }
        });
        reply(
          res.ok ? `Pack Config reset to defaults (logged)! Price: ${res.data.packConfig.packPrice} Cores \xB7 Mode: ${res.data.packConfig.cardWeightMode}` : `Reset failed: ${res.error}`,
          buildAdminMainMenu()
        );
        return;
      }
      if (data.startsWith("pk:")) {
        const [, kind, val] = data.split(":");
        const patch = kind === "p" ? { packPrice: Number(val) } : kind === "h" ? { holoUnlockOddsPct: Number(val) } : kind === "m" ? { cardWeightMode: val === "pct" ? "percentage" : "relative" } : val === "fest" ? { rarityWeights: { COMMON: 30, RARE: 30, MYTHIC: 20, SHADOW: 10, LEGENDARY: 10 } } : { rarityWeights: { COMMON: 45, RARE: 30, MYTHIC: 13, SHADOW: 7, LEGENDARY: 5 } };
        const res = adminUpdatePackConfig(db, actor, patch);
        const warnLine = res.ok && res.data?.warnings?.length ? `
\u26A0\uFE0F ${res.data.warnings[0]}` : "";
        reply(
          res.ok ? `Pack Config Updated!
Price: ${res.data.packConfig.packPrice} Cores \xB7 Mode: ${res.data.packConfig.cardWeightMode ?? "relative"} \xB7 Holo: ${res.data.packConfig.holoUnlockOddsPct}%${warnLine}` : `Pack Config rejected: ${res.error}`,
          buildAdminMainMenu()
        );
        return;
      }
      if (data.startsWith("da:")) {
        const [, entity, step] = data.split(":");
        const labelMap = {
          cards: {
            title: "CARDS (Non-Starter Pool)",
            back: "menu:cards:1",
            desc: "Deletes all non-starter global cards, cleans shadow copies & weight overrides (starter cards preserved)."
          },
          effects: {
            title: "CUSTOM EFFECTS",
            back: "ef:p:1",
            desc: "Deletes all custom effects and detaches them from cards (built-in seed effects preserved)."
          },
          skills: {
            title: "ALL PASSIVE SKILLS",
            back: "menu:skills:1",
            desc: "Clears entire Skill Registry and un-equips/clears skill slots on all players."
          },
          bots: {
            title: "ARENA BOTS",
            back: "bt:p:1",
            desc: "Deletes all Arena Bots except 1 active fallback bot so 10s matchmaking never breaks."
          },
          scenarios: {
            title: "SCENARIOS",
            back: "menu:scenario",
            desc: "Deletes all custom Scenarios except the default active Scenario."
          },
          store: {
            title: "CUSTOM / OPTIONAL STORE ITEMS",
            back: "st:m",
            desc: "Deletes all custom Store items & hides optional extras (core Living Card Art subscription preserved)."
          }
        };
        const meta = entity ? labelMap[entity] : void 0;
        if (!meta) return;
        if (step === "1") {
          reply(
            `\u26A0\uFE0F DELETE ALL ${meta.title} (Step 1/2)
${meta.desc}

All actions are logged in append-only Admin Audit Logs.`,
            withNav([[btn(`\u26A0\uFE0F Proceed (Step 1/2)`, `da:${entity}:2`)]], { back: meta.back })
          );
          return;
        }
        if (step === "2") {
          const btns = entity === "cards" ? [
            [btn("\u{1F48E} CONFIRM: Refund Cores & Delete All", `da:cards:cores`)],
            [btn("\u{1F5D1} CONFIRM DELETE ALL CARDS", `da:cards:ok`)]
          ] : [[btn(`\u{1F5D1} CONFIRM DELETE ALL ${entity.toUpperCase()}`, `da:${entity}:ok`)]];
          reply(
            `\u{1F6D1} FINAL CONFIRMATION (Step 2/2)
Delete all ${meta.title}? This cannot be undone.`,
            withNav(btns, { back: meta.back })
          );
          return;
        }
        if (step === "ok" || entity === "cards" && step === "cores") {
          clearWizard();
          let outText = "Completed.";
          if (entity === "cards") {
            const res = adminDeleteAllCards(db, actor, {
              confirm: true,
              mode: step === "cores" ? "convert_cores" : "remove"
            });
            outText = res.ok ? `Deleted ${res.data.deletedCards} non-starter cards (preserved ${res.data.preservedStarterCount} starters, removed ${res.data.removedInstances} copies, refunded ${res.data.coresRefunded} Cores).` : `Bulk delete failed: ${res.error}`;
          } else if (entity === "effects") {
            const res = adminDeleteAllEffects(db, actor, { confirm: true });
            outText = res.ok ? `Deleted ${res.data.deletedEffects} custom effects (${res.data.preservedBuiltinCount} built-ins kept, detached ${res.data.detachedCards} cards).` : `Bulk delete failed: ${res.error}`;
          } else if (entity === "skills") {
            const res = adminDeleteAllSkills(db, actor, { confirm: true });
            outText = res.ok ? `Deleted all ${res.data.deletedSkills} skills (cleaned ${res.data.cleanedPlayers} player profiles).` : `Bulk delete failed: ${res.error}`;
          } else if (entity === "bots") {
            const res = adminDeleteAllBots(db, actor, { confirm: true });
            outText = res.ok ? `Deleted ${res.data.deletedBots} bots (preserved fallback ${res.data.preservedFallbackBotId ?? "none"}).` : `Bulk delete failed: ${res.error}`;
          } else if (entity === "scenarios") {
            const res = adminDeleteAllScenarios(db, actor, { confirm: true });
            outText = res.ok ? `Deleted ${res.data.deletedScenarios} scenarios (preserved ${res.data.preservedDefaultId ?? "none"}).` : `Bulk delete failed: ${res.error}`;
          } else if (entity === "store") {
            const res = adminDeleteAllStoreItems(db, actor, { confirm: true });
            outText = res.ok ? `Deleted ${res.data.deletedCustomItems} custom store items (hid ${res.data.hiddenOptionalBuiltins} optional built-ins).` : `Bulk delete failed: ${res.error}`;
          }
          reply(outText, buildAdminMainMenu());
          return;
        }
      }
      if (data === "menu:scenario") {
        const all = Object.values(db.scenarios);
        const lines = all.map(
          (sc, i) => `${i + 1}. ${sc.title} (Days ${sc.day_start}-${sc.day_end}) [${sc.active ? "ACTIVE" : "OFF"}]`
        );
        const rows = all.map((sc, i) => [
          btn(`${sc.active ? "\u2705" : "\u{1F6AB}"} Toggle: ${sc.title.slice(0, 14)}`, `sc:t:${i}`),
          btn("\u{1F5D1}\uFE0F Delete", `sc:d:${i}`)
        ]);
        rows.push([btn("\u{1F5D1} DELETE ALL Scenarios", "da:scenarios:1")]);
        setWizard("scenario", 1, {});
        reply(
          `SCENARIOS
${lines.join("\n") || "None"}

Tap to toggle/delete or enter Title to create a Scenario:`,
          withNav(rows, { back: "menu:admin" })
        );
        return;
      }
      if (data.startsWith("sc:t:")) {
        const all = Object.values(db.scenarios);
        const sc = all[Number(data.slice("sc:t:".length))];
        if (!sc) return;
        const res = adminToggleScenario(db, actor, sc.scenario_id, !sc.active);
        reply(res.ok ? `Scenario '${sc.title}' active=${res.data.scenario.active}` : `Failed: ${res.error}`, buildAdminMainMenu());
        return;
      }
      if (data.startsWith("sc:d:")) {
        const all = Object.values(db.scenarios);
        const idx = Number(data.slice("sc:d:".length));
        const sc = all[idx];
        if (!sc) return;
        reply(
          `\u26A0\uFE0F CONFIRM DELETE SCENARIO
${sc.title} (${sc.scenario_id})`,
          withNav([[btn("\u{1F5D1}\uFE0F Confirm Delete Scenario", `sc:dk:${idx}`)]], { back: "menu:scenario" })
        );
        return;
      }
      if (data.startsWith("sc:dk:")) {
        const all = Object.values(db.scenarios);
        const sc = all[Number(data.slice("sc:dk:".length))];
        if (!sc) return;
        const res = adminDeleteScenario(db, actor, sc.scenario_id);
        reply(res.ok ? `Scenario '${sc.title}' deleted.` : `Failed: ${res.error}`, buildAdminMainMenu());
        return;
      }
      if (data === "menu:economy") {
        reply(formatEconomyText(db), withNav([], { back: "menu:admin", includeCancel: false }));
        return;
      }
      if (data === "menu:season") {
        reply(
          formatSeasonText(db),
          withNav(
            [
              [btn("\u26A0\uFE0F Reset Season", "season:prompt_reset"), btn("\u26A0\uFE0F Reset Leaderboard", "season:prompt_lb")]
            ],
            { back: "menu:admin", includeCancel: false }
          )
        );
        return;
      }
      if (data === "season:prompt_reset") {
        setWizard("season", 1, { action: "reset_season" });
        reply("DESTRUCTIVE ACTION: Reply with exact phrase:\nCONFIRM RESET SEASON", withNav([], { back: "menu:season" }));
        return;
      }
      if (data === "season:prompt_lb") {
        setWizard("season", 1, { action: "reset_leaderboard" });
        reply("DESTRUCTIVE ACTION: Reply with exact phrase:\nCONFIRM RESET LEADERBOARD", withNav([], { back: "menu:season" }));
        return;
      }
      if (data.startsWith("au:p:")) {
        const pageNum = Math.max(1, Number(data.slice("au:p:".length)) || 1);
        const view = formatAuditLogsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("au:f:")) {
        const [, , actionFilter, pageStr] = data.split(":");
        const view = formatAuditLogsPage(db, Number(pageStr) || 1, actionFilter);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("ac:p:")) {
        const view = formatAntiCheatLogsPage(db, Number(data.slice("ac:p:".length)) || 1);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("ac:s:")) {
        const [, , sev, pageStr] = data.split(":");
        const view = formatAntiCheatLogsPage(db, Number(pageStr) || 1, sev);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("ba:p:")) {
        const view = formatActiveBattlesPage(db, Number(data.slice("ba:p:".length)) || 1);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("ba:i:")) {
        const [, , pStr, idxStr] = data.split(":");
        const res = adminListActiveBattles(db, Number(pStr) || 1, 8);
        const b = res.battles[Number(idxStr) || 0];
        if (!b) return;
        setWizard("gamestats", 99, { forceEndBattleId: b.battle_id });
        reply(
          `\u26A0\uFE0F FORCE-END STUCK BATTLE
ID: ${b.battle_id}
Mode: ${b.mode} \xB7 Turn: ${b.turn}
Players: ${b.usernames.join(" vs ")}`,
          withNav([[btn("\u{1F6D1} Confirm Force-End", "ba:ok")]], { back: "ba:p:1" })
        );
        return;
      }
      if (data === "ba:ok" && wiz2?.draft.forceEndBattleId) {
        const bid = String(wiz2.draft.forceEndBattleId);
        const res = adminForceEndBattle(db, actor, bid);
        clearWizard();
        reply(
          res.ok ? `Battle '${bid}' force-ended. Notified ${res.data.notifiedPlayers} player(s).` : `Failed: ${res.error}`,
          formatActiveBattlesPage(db, 1).replyMarkup
        );
        return;
      }
      if (data.startsWith("ef:p:")) {
        const view = formatEffectsPage(db, Number(data.slice("ef:p:".length)) || 1);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith("ef:i:")) {
        const [, , pStr, idxStr] = data.split(":");
        const res = adminGetEffectsPage(db, Number(pStr) || 1, 8);
        const e = res.effects[Number(idxStr) || 0];
        if (!e) return;
        setWizard("createeffect", 90, { effectId: e.effect_id, enabled: e.enabled, usedCount: e.usedCount });
        reply(
          [
            `EFFECT DETAIL \xB7 ${e.name}`,
            `ID: ${e.effect_id}`,
            `Phase: ${e.trigger_phase} \xB7 Target: ${e.target}`,
            `Params: ${JSON.stringify(e.params)}`,
            `Description: ${e.description_template}`,
            `Used by cards: ${e.usedCount} \xB7 Enabled: ${e.enabled ? "YES" : "NO"}`
          ].join("\n"),
          withNav(
            [
              [btn(e.enabled ? "\u{1F6AB} Disable Effect" : "\u2705 Enable Effect", "ef:tg"), btn("\u{1F5D1}\uFE0F Delete Effect", "ef:dl")]
            ],
            { back: "ef:p:1" }
          )
        );
        return;
      }
      if (data === "ef:tg" && wiz2?.draft.effectId) {
        const eid = String(wiz2.draft.effectId);
        const res = adminEditEffect(db, actor, eid, { enabled: !Boolean(wiz2.draft.enabled) });
        clearWizard();
        reply(res.ok ? `Effect '${eid}' enabled=${res.data.effect.enabled}` : `Failed: ${res.error}`, formatEffectsPage(db, 1).replyMarkup);
        return;
      }
      if (data === "ef:dl" && wiz2?.draft.effectId) {
        const eid = String(wiz2.draft.effectId);
        const usedCount = Number(wiz2.draft.usedCount ?? 0);
        if (usedCount > 0) {
          reply(
            `\u26A0\uFE0F EFFECT IN USE
Effect '${eid}' is attached to ${usedCount} card(s).
Choose how to handle referencing cards:`,
            withNav(
              [
                [btn("\u{1F501} Reassign to Another Effect", "ef:ra:1")],
                [btn("\u{1F9F9} Remove From All & Delete", "ef:rm")]
              ],
              { back: "ef:p:1" }
            )
          );
        } else {
          reply(
            `\u26A0\uFE0F CONFIRM DELETE EFFECT
Effect ID: ${eid}`,
            withNav([[btn("\u{1F5D1}\uFE0F Confirm Delete", "ef:rm")]], { back: "ef:p:1" })
          );
        }
        return;
      }
      if (data.startsWith("ef:ra:") && wiz2?.draft.effectId) {
        const pageNum = Math.max(1, Number(data.slice("ef:ra:".length)) || 1);
        const curId = String(wiz2.draft.effectId);
        const res = adminGetEffectsPage(db, pageNum, 8);
        const rows = res.effects.filter((e) => e.effect_id !== curId).map((e, i) => [btn(`\u2192 ${e.name.slice(0, 22)}`, `ef:rp:${pageNum}:${i}`)]);
        reply("Select replacement effect to reassign cards to:", withNav(rows, { back: "ef:dl", page: res.page, totalPages: res.totalPages, pagePrefix: "ef:ra:" }));
        return;
      }
      if (data.startsWith("ef:rp:") && wiz2?.draft.effectId) {
        const [, , pStr, idxStr] = data.split(":");
        const curId = String(wiz2.draft.effectId);
        const resPage = adminGetEffectsPage(db, Number(pStr) || 1, 8);
        const candidates = resPage.effects.filter((e) => e.effect_id !== curId);
        const nextEff = candidates[Number(idxStr) || 0];
        if (!nextEff) return;
        const out = adminDeleteEffect(db, actor, curId, { mode: "reassign", reassignEffectId: nextEff.effect_id });
        clearWizard();
        reply(
          out.ok ? `Effect '${curId}' deleted. Reassigned ${out.data.affectedCards ?? 0} card(s) to '${nextEff.name}'.` : `Delete failed: ${out.error}`,
          formatEffectsPage(db, 1).replyMarkup
        );
        return;
      }
      if (data === "ef:rm" && wiz2?.draft.effectId) {
        const curId = String(wiz2.draft.effectId);
        const out = adminDeleteEffect(db, actor, curId, { mode: "remove", force: true });
        clearWizard();
        reply(
          out.ok ? `Effect '${curId}' deleted (${out.data.affectedCards ?? 0} card(s) cleared).` : `Delete failed: ${out.error}`,
          formatEffectsPage(db, 1).replyMarkup
        );
        return;
      }
      if (data === "menu:createeffect") {
        const rows = [];
        for (let i = 0; i < EFFECT_TEMPLATES.length; i += 2) {
          const row = [];
          row.push(btn(`Clone: ${EFFECT_TEMPLATES[i].name}`, `tpl:${EFFECT_TEMPLATES[i].key}`));
          if (EFFECT_TEMPLATES[i + 1]) {
            row.push(btn(`Clone: ${EFFECT_TEMPLATES[i + 1].name}`, `tpl:${EFFECT_TEMPLATES[i + 1].key}`));
          }
          rows.push(row);
        }
        setWizard("createeffect", 1, {});
        reply(
          "CREATE EFFECT (Step 1/4) \xB7 Enter Effect Name (2\u201348 chars) to launch button-driven wizard, OR tap a template to clone:",
          withNav(rows, { back: "ef:p:1" })
        );
        return;
      }
      if (data.startsWith("ew:ph:") && wiz2?.flow === "createeffect") {
        const phase = data.slice("ew:ph:".length);
        wiz2.draft.trigger_phase = phase;
        wiz2.step = 3;
        reply(
          `CREATE EFFECT (Step 3/4) \xB7 Phase: ${phase}
Choose Target:`,
          withNav(
            [
              [btn("\u2694\uFE0F SELF_WARRIOR", "ew:tg:SELF_WARRIOR"), btn("\u{1F6E1}\uFE0F SELF_SENTINEL", "ew:tg:SELF_SENTINEL")],
              [btn("\u2728 SELF_MAGE", "ew:tg:SELF_MAGE"), btn("\u{1F3AF} ENEMY", "ew:tg:ENEMY")],
              [btn("\u{1F504} BOTH", "ew:tg:BOTH")]
            ],
            { back: "menu:createeffect" }
          )
        );
        return;
      }
      if (data.startsWith("ew:tg:") && wiz2?.flow === "createeffect") {
        const target = data.slice("ew:tg:".length);
        wiz2.draft.target = target;
        wiz2.step = 4;
        reply(
          `CREATE EFFECT (Step 4/4) \xB7 Target: ${target}
Choose a separate Player HP (Vessel) / Card HP (per card) / ATK / DEF modifier (or Custom Value with Admin Override):`,
          withNav(
            [
              [btn("\u{1FAC0} Player HP (Vessel) +2", "ew:pm:coreHeal:2"), btn("\u{1FAC0} Player HP (Vessel) -2", "ew:pm:playerHpDamage:2")],
              [btn("\u{1F49A} Card HP (per card) +2", "ew:pm:cardHeal:2"), btn("\u{1F494} Card HP (per card) -2", "ew:pm:cardDamage:2")],
              [btn("\u2694\uFE0F ATK Buff +2", "ew:pm:atkBoost:2"), btn("\u2B07\uFE0F ATK Reduce -2", "ew:pm:atkReduce:2")],
              [btn("\u{1F6E1}\uFE0F DEF Buff +2", "ew:pm:defBoost:2"), btn("\u2B07\uFE0F DEF Reduce -2", "ew:pm:defReduce:2")],
              [btn("\u{1F6E1}\uFE0F Shield +2", "ew:pm:shield:2"), btn("\u{1FA78} Drain ATK +1", "ew:pm:hpDrain:1")],
              [btn("\u26A1 Pierce 50%", "ew:pm:piercePct:50"), btn("\u{1F9F2} Steal DEF 2", "ew:pm:stealDef:2")],
              [btn("\u{1F480} Shard +1", "ew:pm:onDeathAtkShard:1"), btn("\u270F\uFE0F Custom Player HP #", "ew:cu:coreHeal")],
              [btn("\u270F\uFE0F Custom Card HP #", "ew:cu:cardHeal"), btn("\u270F\uFE0F Custom ATK/DEF #", "ew:cu:atkBoost")]
            ],
            { back: "menu:createeffect" }
          )
        );
        return;
      }
      if (data.startsWith("ew:cu:") && wiz2?.flow === "createeffect") {
        const key = data.slice("ew:cu:".length);
        const labels = {
          coreHeal: "Player HP (Vessel) Heal",
          playerHpDamage: "Player HP (Vessel) Damage",
          cardHeal: "Card HP (per card) Heal",
          cardDamage: "Card HP (per card) Damage",
          atkBoost: "ATK Buff",
          defBoost: "DEF Buff"
        };
        wiz2.draft.customParamKey = key;
        wiz2.step = 41;
        reply(
          `CREATE EFFECT \xB7 Enter a SINGLE integer >= 1 for ${labels[key] ?? key} (Admin Override \u2014 no caps):`,
          withNav([], { back: "menu:createeffect" })
        );
        return;
      }
      if (data.startsWith("ew:pm:") && wiz2?.flow === "createeffect") {
        const [, , pKey, pValStr] = data.split(":");
        const val = Number(pValStr);
        if (!pKey || !Number.isFinite(val)) return;
        const params = { [pKey]: val };
        wiz2.draft.params = params;
        wiz2.draft.adminOverride = true;
        wiz2.draft.description_template = wiz2.draft.description_template ?? `${String(wiz2.draft.name ?? "Custom Effect")}: ${pKey} ${val}`;
        wiz2.step = 5;
        reply(
          [
            `CREATE EFFECT \xB7 CONFIRMATION SUMMARY`,
            `Name: ${String(wiz2.draft.name ?? "Unnamed")}`,
            `Phase: ${String(wiz2.draft.trigger_phase ?? "PHASE_1_AUTO_CLASH")}`,
            `Target: ${String(wiz2.draft.target ?? "SELF_WARRIOR")}`,
            `Params: ${JSON.stringify(params)}`,
            `Description: ${String(wiz2.draft.description_template)}`
          ].join("\n"),
          withNav([[btn("\u2705 Confirm Create Effect", "ew:ok")]], { back: "menu:createeffect" })
        );
        return;
      }
      if (data === "ew:ok" && wiz2?.flow === "createeffect") {
        const res = adminCreateEffect(db, actor, {
          name: wiz2.draft.name,
          description_template: wiz2.draft.description_template,
          trigger_phase: wiz2.draft.trigger_phase,
          target: wiz2.draft.target,
          params: wiz2.draft.params,
          adminOverride: wiz2.draft.adminOverride ?? true
        });
        clearWizard();
        reply(
          res.ok ? `Effect Registered!
ID: ${res.data.effect.effect_id}
Name: ${res.data.effect.name}
Total Effects: ${res.data.totalEffects}` : `Effect rejected: ${res.error}`,
          formatEffectsPage(db, 1).replyMarkup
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
      if (cmd === "/players") {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const view = formatPlayersPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (cmd === "/bots") {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const view = formatBotsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (cmd === "/audit" || cmd === "/logs") {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const view = formatAuditLogsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (cmd === "/cards") {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const view = formatCardsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (cmd === "/stats") {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminUpdateGameConfig(db, actor, jsonPayload);
          reply(
            res.ok ? `Global Stats Updated!
${formatGlobalStatsText(db)}` : `Stats update rejected: ${res.error}`,
            buildGlobalStatsMenu(db)
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens);
        if (Object.keys(kvs).length > 0) {
          const patch = {};
          const numericKeys = new Set(GAME_STAT_FIELDS.map((f) => String(f.key)));
          const boolKeys = new Set(GAME_BOOL_RULES.map((b) => String(b.key)));
          const enumKeys = new Set(GAME_ENUM_RULES.map((e) => String(e.key)));
          const flagPatch = {};
          for (const [k, rawVal] of Object.entries(kvs)) {
            if (numericKeys.has(k)) {
              patch[k] = Number(rawVal);
            } else if (boolKeys.has(k)) {
              patch[k] = ["1", "true", "yes", "on"].includes(rawVal.toLowerCase());
            } else if (enumKeys.has(k)) {
              patch[k] = rawVal.toUpperCase();
            } else if (k.startsWith("flag_") || FEATURE_FLAG_KEYS.includes(k)) {
              const fk = k.startsWith("flag_") ? k.slice("flag_".length) : k;
              if (FEATURE_FLAG_KEYS.includes(fk)) {
                flagPatch[fk] = ["1", "true", "yes", "on"].includes(rawVal.toLowerCase());
              }
            }
          }
          if (Object.keys(flagPatch).length > 0) {
            patch.featureFlags = {
              ...resolveMergedGameConfig(db).featureFlags ?? DEFAULT_FEATURE_FLAGS,
              ...flagPatch
            };
          }
          const res = adminUpdateGameConfig(db, actor, patch);
          reply(
            res.ok ? `Global Stats Updated!
${formatGlobalStatsText(db)}` : `Stats update rejected: ${res.error}`,
            buildGlobalStatsMenu(db)
          );
          return;
        }
        reply(formatGlobalStatsText(db), buildGlobalStatsMenu(db));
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
            `Cores: ${pr.player.cores} \xB7 Ascension: ${pr.player.ascension_status}`,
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
          btn(`Clone: ${t.name}`, `tpl:${t.key}`)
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
          const view = formatCardsPage(db, 1);
          reply(view.text, view.replyMarkup);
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
          if (kvs.weight !== void 0) patch.packWeight = Number(kvs.weight);
          if (kvs.supply !== void 0 || kvs.maxSupply !== void 0) {
            const rawSup = kvs.supply ?? kvs.maxSupply;
            patch.maxSupply = rawSup === "unlimited" || rawSup === "null" ? null : Number(rawSup);
          }
          if (kvs.existing !== void 0 || kvs.existingCount !== void 0) {
            patch.existingCount = Number(kvs.existing ?? kvs.existingCount);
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
        setWizard("editcard", 0, { cardId });
        const detail = formatCardDetail(db, cardId);
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (cmd === "/packconfig") {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminUpdatePackConfig(db, actor, jsonPayload);
          const warnLine = res.ok && res.data?.warnings?.length ? `
\u26A0\uFE0F ${res.data.warnings.join(" | ")}` : "";
          reply(
            res.ok ? `Pack Config updated (${res.data.packConfig.cardWeightMode ?? "relative"}): Price ${res.data.packConfig.packPrice} Cores \xB7 Odds ${JSON.stringify(res.data.packConfig.rarityWeights)}${warnLine}` : `Pack Config rejected: ${res.error}`
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens);
        if (Object.keys(kvs).length > 0) {
          const rw = { ...db.pack_config.rarityWeights };
          if (kvs.COMMON !== void 0) rw.COMMON = Number(kvs.COMMON);
          if (kvs.RARE !== void 0) rw.RARE = Number(kvs.RARE);
          if (kvs.MYTHIC !== void 0) rw.MYTHIC = Number(kvs.MYTHIC);
          if (kvs.SHADOW !== void 0) rw.SHADOW = Number(kvs.SHADOW);
          if (kvs.LEGENDARY !== void 0) rw.LEGENDARY = Number(kvs.LEGENDARY);
          const overrides = {};
          if (kvs.cardId && kvs.weight !== void 0) overrides[kvs.cardId] = Number(kvs.weight);
          const res = adminUpdatePackConfig(db, actor, {
            ...kvs.price ? { packPrice: Number(kvs.price) } : {},
            ...kvs.holo ? { holoUnlockOddsPct: Number(kvs.holo) } : {},
            ...kvs.mode ? { cardWeightMode: kvs.mode === "percentage" || kvs.mode === "pct" ? "percentage" : "relative" } : {},
            ...kvs.adminOverride === "true" ? { adminOverride: true } : {},
            rarityWeights: rw,
            ...Object.keys(overrides).length > 0 ? { cardWeightOverrides: overrides } : {}
          });
          const warnLine = res.ok && res.data?.warnings?.length ? `
\u26A0\uFE0F ${res.data.warnings.join(" | ")}` : "";
          reply(
            res.ok ? `Pack Config updated (${res.data.packConfig.cardWeightMode ?? "relative"}): Price ${res.data.packConfig.packPrice} Cores \xB7 Odds ${JSON.stringify(res.data.packConfig.rarityWeights)}${warnLine}` : `Pack Config rejected: ${res.error}`
          );
          return;
        }
        const p = db.pack_config;
        const odds = computeNormalizedPackOdds(Object.values(db.global_cards), p);
        reply(
          `PACK CONFIG
Price: ${p.packPrice} Cores \xB7 Cards/Pack: ${p.cardsPerPack} \xB7 Mode: ${odds.weightMode}
Normalized Rarity %: ${JSON.stringify(odds.rarityPct)}
Warnings: ${odds.warnings.join("; ") || "None"}`,
          buildAdminMainMenu()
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
          reply(`SCENARIOS
${list.join("\n") || "None"}`, buildAdminMainMenu());
          return;
        }
        setWizard("scenario", 1, {});
        reply("CREATE SCENARIO (Step 1/4) \xB7 Enter Scenario Title (3\u201364 chars):");
        return;
      }
      if (cmd === "/gift") {
        const targetTg = restTokens[0];
        if (!targetTg) {
          const view = formatPlayersPage(db, 1);
          reply(`Select a player to Gift:
${view.text}`, view.replyMarkup);
          return;
        }
        const kvs = parseInlineKeyValues(restTokens.slice(1));
        if (Object.keys(kvs).length === 0) {
          setWizard("gift", 1, { telegramId: targetTg });
          reply(
            `GIFT TO ${targetTg} \xB7 Send items as key=value (e.g. cores=100 rp=50 card=<id> shadow=<id>):`
          );
          return;
        }
        const res = adminGiftPlayer(db, actor, {
          telegramId: targetTg,
          cores: kvs.cores ? Number(kvs.cores) : void 0,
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
          const view = formatPlayersPage(db, 1);
          reply(`Select a player from Players menu:
${view.text}`, view.replyMarkup);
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
          reply("Usage: /giftitem <telegram_id> <item_id> [free]");
          return;
        }
        const res = adminGiftStoreItem(db, actor, {
          telegramId: targetTg,
          itemId,
          freeOfferOnly
        });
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
      reply(`Unknown admin command '${cmd}'. Use /admin for menu.`, buildAdminMainMenu());
      return;
    }
    const wiz = db.bot_sessions[sessionKey];
    if (!wiz) {
      reply("Use /admin to open the Admin Console.", buildAdminMainMenu());
      return;
    }
    if (wiz.flow === "store" && wiz.step === 10 && wiz.draft.op === "createItem") {
      const [rawTitle, rawSub, rawStars] = trimmed.split("|").map((s) => s.trim());
      const res = adminUpsertStoreItem(db, actor, {
        title: rawTitle ?? trimmed,
        subtitle: rawSub || "Limited Vault unlock.",
        defaultStars: Number(rawStars ?? 100)
      });
      clearWizard();
      reply(
        res.ok ? `Store Item Added: ${res.data.item.title} (${res.data.item.defaultStars}\u2605)` : `Failed: ${res.error}`,
        buildAdminMainMenu()
      );
      return;
    }
    if (wiz.flow === "createeffect") {
      if (wiz.step === 1) {
        wiz.draft.name = trimmed;
        wiz.step = 2;
        reply(
          `CREATE EFFECT (Step 2/4) \xB7 Name: ${trimmed}
Choose Trigger Phase:`,
          withNav(
            [
              [btn("\u2694\uFE0F Phase 1 Clash", "ew:ph:PHASE_1_AUTO_CLASH"), btn("\u{1F504} Phase 2 Flex", "ew:ph:PHASE_2_FLEX")],
              [btn("\u2728 Post Clash", "ew:ph:POST_CLASH"), btn("\u{1F480} On Death", "ew:ph:ON_DEATH")],
              [btn("\u{1F311} On Extract", "ew:ph:ON_EXTRACT")]
            ],
            { back: "menu:createeffect" }
          )
        );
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
      if (wiz.step === 41) {
        const pKey = String(wiz.draft.customParamKey ?? "coreHeal");
        if (!/^\d+$/.test(trimmed)) {
          reply('Please send a SINGLE positive integer (e.g. "5"):');
          return;
        }
        const val = Math.max(1, Number(trimmed));
        const params = { [pKey]: val };
        wiz.draft.params = params;
        wiz.draft.adminOverride = true;
        wiz.draft.description_template = wiz.draft.description_template ?? `${String(wiz.draft.name ?? "Custom Effect")}: ${pKey} ${val}`;
        wiz.step = 5;
        reply(
          [
            `CREATE EFFECT \xB7 CONFIRMATION SUMMARY (Admin Override)`,
            `Name: ${String(wiz.draft.name ?? "Unnamed")}`,
            `Phase: ${String(wiz.draft.trigger_phase ?? "PHASE_1_AUTO_CLASH")}`,
            `Target: ${String(wiz.draft.target ?? "SELF_WARRIOR")}`,
            `Params: ${JSON.stringify(params)}`,
            `Description: ${String(wiz.draft.description_template)}`
          ].join("\n"),
          withNav([[btn("\u2705 Confirm Create Effect", "ew:ok")]], { back: "menu:createeffect" })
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
        const res = adminCreateEffect(db, actor, { ...wiz.draft, params, adminOverride: true });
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
      const parseSingleInt = (raw, minVal) => {
        if (!/^-?\d+$/.test(raw.trim())) return null;
        const n = Number(raw.trim());
        if (!Number.isInteger(n) || n < minVal) return null;
        return n;
      };
      if (wiz.step === 1) {
        if (trimmed.length < 2 || trimmed.length > 48) {
          reply("Card name must be 2\u201348 characters. Please enter again:");
          return;
        }
        wiz.draft.name = trimmed;
        wiz.step = 2;
        reply(
          `CREATE CARD (Step 2/16) \xB7 Name: ${trimmed}
Choose Class:`,
          withNav(
            [[btn("\u2694\uFE0F WARRIOR", "cw:cl:WARRIOR"), btn("\u{1F6E1}\uFE0F SENTINEL", "cw:cl:SENTINEL")], [btn("\u2728 MAGE", "cw:cl:MAGE"), btn("\u{1F311} SHADOW", "cw:cl:SHADOW")]],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (wiz.step === 2) {
        const cls = trimmed.toUpperCase();
        if (!["WARRIOR", "SENTINEL", "MAGE", "SHADOW"].includes(cls)) {
          reply("Please pick a class button (WARRIOR, SENTINEL, MAGE, or SHADOW):");
          return;
        }
        wiz.draft.classType = cls;
        wiz.step = 3;
        reply(
          `CREATE CARD (Step 3/16) \xB7 Choose Rarity:`,
          withNav(
            [[btn("COMMON", "cw:rr:COMMON"), btn("RARE", "cw:rr:RARE")], [btn("MYTHIC", "cw:rr:MYTHIC"), btn("LEGENDARY", "cw:rr:LEGENDARY")], [btn("SHADOW", "cw:rr:SHADOW")]],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (wiz.step === 3) {
        const rar = trimmed.toUpperCase();
        if (!["COMMON", "RARE", "MYTHIC", "LEGENDARY", "SHADOW"].includes(rar)) {
          reply("Please pick a rarity button (COMMON, RARE, MYTHIC, LEGENDARY, SHADOW):");
          return;
        }
        wiz.draft.rarity = rar;
        wiz.step = 4;
        reply(
          `CREATE CARD (Step 4/16) \xB7 Choose Star Tier (0\u2605 to 5\u2605):`,
          withNav([[btn("0\u2605", "cw:st:0"), btn("1\u2605", "cw:st:1"), btn("2\u2605", "cw:st:2")], [btn("3\u2605", "cw:st:3"), btn("4\u2605", "cw:st:4"), btn("5\u2605", "cw:st:5")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 4) {
        const st = parseSingleInt(trimmed, 0);
        if (st === null || st > 5) {
          reply("Star tier must be a single integer from 0 to 5:");
          return;
        }
        wiz.draft.starTier = st;
        wiz.step = 5;
        reply(
          "CREATE CARD (Step 5/16) \xB7 Enter ATK (single integer >= 1, no admin cap):",
          withNav([[btn("4", "cw:atk:4"), btn("6", "cw:atk:6"), btn("9", "cw:atk:9"), btn("12", "cw:atk:12")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 5) {
        const atk = parseSingleInt(trimmed, 1);
        if (atk === null) {
          reply('Please send a SINGLE positive integer for ATK (e.g. "12"). Do not combine ATK/DEF/HP in one message.');
          return;
        }
        wiz.draft.atk = atk;
        wiz.step = 6;
        reply(
          `CREATE CARD (Step 6/16) \xB7 ATK = ${atk}
Enter DEF (single integer >= 1, no admin cap):`,
          withNav([[btn("2", "cw:def:2"), btn("4", "cw:def:4"), btn("6", "cw:def:6"), btn("10", "cw:def:10")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 6) {
        const def = parseSingleInt(trimmed, 1);
        if (def === null) {
          reply('Please send a SINGLE positive integer for DEF (e.g. "5").');
          return;
        }
        wiz.draft.def = def;
        wiz.step = 7;
        reply(
          `CREATE CARD (Step 7/16) \xB7 DEF = ${def}
Enter Card HP (single integer >= 1, no admin cap):`,
          withNav([[btn("10", "cw:hp:10"), btn("14", "cw:hp:14"), btn("20", "cw:hp:20"), btn("30", "cw:hp:30")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 7) {
        const hp = parseSingleInt(trimmed, 1);
        if (hp === null) {
          reply('Please send a SINGLE positive integer for Card HP (e.g. "25").');
          return;
        }
        wiz.draft.hp = hp;
        wiz.step = 8;
        const perPage = 6;
        const slice = ALL_CARD_ART_MOTIF_KEYS.slice(0, perPage);
        const rows = [];
        for (let i = 0; i < slice.length; i += 2) {
          const r = [btn(slice[i], `cw:ak:${i}`)];
          if (slice[i + 1]) r.push(btn(slice[i + 1], `cw:ak:${i + 1}`));
          rows.push(r);
        }
        rows.push([btn("\u2728 Auto Match", "cw:ak:auto")]);
        reply(
          `CREATE CARD (Step 8/16) \xB7 HP = ${hp}
Choose Drawn Art Motif (Page 1/${Math.ceil(ALL_CARD_ART_MOTIF_KEYS.length / perPage)}):`,
          withNav(rows, { back: "menu:createcard", page: 1, totalPages: Math.ceil(ALL_CARD_ART_MOTIF_KEYS.length / perPage), pagePrefix: "cw:ap:" })
        );
        return;
      }
      if (wiz.step === 8) {
        if (trimmed.toLowerCase() !== "auto") {
          wiz.draft.artMotifKey = trimmed.toLowerCase();
        }
        wiz.step = 9;
        reply(
          'CREATE CARD (Step 9/16) \xB7 Choose accent color hex or send "#RRGGBB" (or "auto"):',
          withNav(
            [
              [btn("Crimson #DC2626", "cw:co:#DC2626"), btn("Cobalt #0284C7", "cw:co:#0284C7")],
              [btn("Violet #7C3AED", "cw:co:#7C3AED"), btn("Gold #F59E0B", "cw:co:#F59E0B")],
              [btn("Emerald #10B981", "cw:co:#10B981"), btn("\u2728 Auto Color", "cw:co:auto")]
            ],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (wiz.step === 9) {
        if (trimmed.toLowerCase() !== "auto") {
          if (!/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
            reply('Please send a valid #RRGGBB hex color (e.g. "#7C3AED") or tap Auto Color:');
            return;
          }
          wiz.draft.visualColor = trimmed;
        }
        wiz.step = 10;
        const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
        const rows = effs.slice(0, 6).map((e, i) => [btn(`${e.name} (${e.trigger_phase})`, `cw:ek:${i}`)]);
        rows.push([btn("None (No Effect)", "cw:ek:none")]);
        reply(
          "CREATE CARD (Step 10/16) \xB7 Choose Effect:",
          withNav(rows, { back: "menu:createcard", page: 1, totalPages: Math.max(1, Math.ceil(effs.length / 6)), pagePrefix: "cw:ep:" })
        );
        return;
      }
      if (wiz.step === 10) {
        if (trimmed.toLowerCase() === "none") {
          delete wiz.draft.effectId;
        } else {
          wiz.draft.effectId = trimmed;
        }
        wiz.step = 11;
        reply(
          "CREATE CARD (Step 11/16) \xB7 Enter Pack Weight (single integer >= 0; 0 = excluded from packs):",
          withNav([[btn("0", "cw:pw:0"), btn("5", "cw:pw:5"), btn("12", "cw:pw:12"), btn("25", "cw:pw:25")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 11) {
        const pw = parseSingleInt(trimmed, 0);
        if (pw === null) {
          reply('Please send a SINGLE integer >= 0 for Pack Weight (e.g. "12").');
          return;
        }
        wiz.draft.packWeight = pw;
        wiz.step = 12;
        reply(
          "CREATE CARD (Step 12/16) \xB7 Enter Max Upgrade Cap (single integer >= 0):",
          withNav([[btn("0", "cw:mu:0"), btn("3", "cw:mu:3"), btn("5", "cw:mu:5"), btn("10", "cw:mu:10")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 12) {
        const mu = parseSingleInt(trimmed, 0);
        if (mu === null) {
          reply('Please send a SINGLE integer >= 0 for Max Upgrade Cap (e.g. "5").');
          return;
        }
        wiz.draft.maxUpgradeCap = mu;
        wiz.step = 13;
        reply(
          "CREATE CARD (Step 13/16) \xB7 Enter Burn Value in Cores (single integer >= 0):",
          withNav([[btn("10", "cw:bv:10"), btn("20", "cw:bv:20"), btn("30", "cw:bv:30"), btn("50", "cw:bv:50")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 13) {
        const bv = parseSingleInt(trimmed, 0);
        if (bv === null) {
          reply('Please send a SINGLE integer >= 0 for Burn Value (e.g. "25").');
          return;
        }
        wiz.draft.burnValue = bv;
        wiz.step = 14;
        reply(
          "CREATE CARD (Step 14/16) \xB7 Shadow Extractable?",
          withNav([[btn("\u2705 Yes", "cw:se:true"), btn("\u274C No", "cw:se:false")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 14) {
        const low = trimmed.toLowerCase();
        if (low !== "yes" && low !== "no" && low !== "true" && low !== "false") {
          reply('Please tap Yes or No (or reply "yes" / "no").');
          return;
        }
        wiz.draft.shadowExtractable = low === "yes" || low === "true";
        wiz.step = 15;
        reply(
          "CREATE CARD (Step 15/16) \xB7 Mythic Penalty (send text or tap None / preset):",
          withNav(
            [
              [btn("None", "cw:mp:none"), btn("Recoil -1 Core", "cw:mp:Recoil -1 Core")],
              [btn("Expose -1 DEF", "cw:mp:Expose -1 DEF"), btn("Burn -1 HP", "cw:mp:Burn -1 HP")]
            ],
            { back: "menu:createcard" }
          )
        );
        return;
      }
      if (wiz.step === 15) {
        if (trimmed.toLowerCase() === "none") {
          delete wiz.draft.mythicPenalty;
        } else {
          wiz.draft.mythicPenalty = trimmed.slice(0, 64);
        }
        wiz.step = 16;
        reply(
          'CREATE CARD (Step 16/16) \xB7 Max Supply N (single integer >= 1, or "unlimited"):',
          withNav([[btn("25", "cw:ms:25"), btn("100", "cw:ms:100"), btn("1000", "cw:ms:1000")], [btn("\u221E Unlimited", "cw:ms:unlimited")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 16) {
        if (trimmed.toLowerCase() === "unlimited" || trimmed.toLowerCase() === "none" || trimmed === "\u221E") {
          wiz.draft.maxSupply = null;
        } else {
          const ms = parseSingleInt(trimmed, 1);
          if (ms === null) {
            reply('Please send a SINGLE positive integer >= 1 for Max Supply (e.g. "100") or "unlimited".');
            return;
          }
          wiz.draft.maxSupply = ms;
        }
        wiz.step = 17;
        reply(
          buildCreateCardPreviewText(wiz.draft),
          withNav([[btn("\u2705 Confirm Create Card", "cw:ok"), btn("\u274C Cancel", "menu:cards:1")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 17) {
        if (trimmed.toLowerCase() === "cancel") {
          clearWizard();
          reply("Card creation cancelled.", buildAdminMainMenu());
          return;
        }
        reply(
          'Please tap "\u2705 Confirm Create Card" or "\u274C Cancel" below.',
          withNav([[btn("\u2705 Confirm Create Card", "cw:ok"), btn("\u274C Cancel", "menu:cards:1")]], { back: "menu:createcard" })
        );
        return;
      }
      if (wiz.step === 105) {
        const parsed = parseEffectParamsText(trimmed);
        if (!parsed) {
          reply('Send key=value pairs (e.g. "atkBoost=3 piercePct=50") or JSON like {"atkBoost":3}:');
          return;
        }
        wiz.draft.effectParams = parsed;
        const ret = Number(wiz.draft.epmReturnStep ?? 11);
        wiz.step = ret;
        if (ret === 200) {
          reply(
            `Saved effectParams: ${JSON.stringify(parsed)}`,
            withNav([[btn("\u{1F9EC} Back to Variant Hub", "cw:var:hub")], [btn("\u2705 Confirm Create Variant", "cw:ok")]], { back: "cw:var:hub" })
          );
        } else if (ret === 17) {
          reply(
            `Saved effectParams: ${JSON.stringify(parsed)}

${buildCreateCardPreviewText(wiz.draft)}`,
            withNav([[btn("\u2705 Confirm Create Card", "cw:ok"), btn("\u274C Cancel", "menu:cards:1")]], { back: "menu:createcard" })
          );
        } else {
          reply(
            `Saved effectParams: ${JSON.stringify(parsed)}

CREATE CARD (Step 11/16) \xB7 Enter Pack Weight (single integer >= 0):`,
            withNav([[btn("0", "cw:pw:0"), btn("5", "cw:pw:5"), btn("12", "cw:pw:12"), btn("25", "cw:pw:25")]], { back: "menu:createcard" })
          );
        }
        return;
      }
      if (wiz.step === 201) {
        const nums = trimmed.split(/\s+/).map(Number);
        if (nums.length !== 3 || !nums.every((n) => Number.isInteger(n) && n >= 1)) {
          reply('Send three positive integers "ATK DEF HP" (e.g. "10 5 18"):');
          return;
        }
        wiz.draft.atk = nums[0];
        wiz.draft.def = nums[1];
        wiz.draft.hp = nums[2];
        wiz.step = 200;
        reply(
          `Updated Variant Stats -> ATK ${nums[0]} / DEF ${nums[1]} / HP ${nums[2]}`,
          withNav([[btn("\u{1F9EC} Back to Variant Hub", "cw:var:hub")], [btn("\u2705 Confirm Create Variant", "cw:ok")]], { back: "cw:var:hub" })
        );
        return;
      }
      if (wiz.step === 202) {
        const pw = parseSingleInt(trimmed, 0);
        if (pw === null) {
          reply("Send a single integer >= 0 for Pack Weight:");
          return;
        }
        wiz.draft.packWeight = pw;
        wiz.step = 200;
        reply(
          `Updated Variant Pack Weight -> ${pw}`,
          withNav([[btn("\u{1F9EC} Back to Variant Hub", "cw:var:hub")], [btn("\u2705 Confirm Create Variant", "cw:ok")]], { back: "cw:var:hub" })
        );
        return;
      }
      if (wiz.step === 203) {
        wiz.draft.maxSupply = trimmed.toLowerCase() === "unlimited" || trimmed.toLowerCase() === "none" || trimmed === "\u221E" ? null : parseSingleInt(trimmed, 1);
        if (wiz.draft.maxSupply === null && !["unlimited", "none", "\u221E"].includes(trimmed.toLowerCase())) {
          reply('Send a positive integer >= 1 or "unlimited":');
          return;
        }
        wiz.step = 200;
        reply(
          `Updated Variant Max Supply -> ${wiz.draft.maxSupply ?? "\u221E"}`,
          withNav([[btn("\u{1F9EC} Back to Variant Hub", "cw:var:hub")], [btn("\u2705 Confirm Create Variant", "cw:ok")]], { back: "cw:var:hub" })
        );
        return;
      }
    }
    if (wiz.flow === "packconfig") {
      if (wiz.step === 10 || wiz.step === 11) {
        const rw = { ...wiz.draft.rw ?? db.pack_config.rarityWeights };
        const selectedRar = wiz.draft.selectedRarity ? String(wiz.draft.selectedRarity) : "";
        if (wiz.step === 11 && selectedRar && /^\d+(\.\d+)?$/.test(trimmed)) {
          rw[selectedRar] = Math.max(0, Number(trimmed));
        } else {
          const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
          for (const k of ["COMMON", "RARE", "MYTHIC", "SHADOW", "LEGENDARY"]) {
            if (kvs[k] !== void 0 && Number.isFinite(Number(kvs[k]))) {
              rw[k] = Math.max(0, Number(kvs[k]));
            }
          }
        }
        wiz.draft.rw = rw;
        const sum = Math.max(1e-3, Object.values(rw).reduce((acc, v) => acc + Number(v || 0), 0));
        reply(
          `Updated Draft Rarity Weights (Sum: ${sum.toFixed(1)})
C ${(rw.COMMON / sum * 100).toFixed(1)}% / R ${(rw.RARE / sum * 100).toFixed(1)}% / M ${(rw.MYTHIC / sum * 100).toFixed(1)}% / S ${(rw.SHADOW / sum * 100).toFixed(1)}% / L ${(rw.LEGENDARY / sum * 100).toFixed(1)}%`,
          withNav([[btn("\u2705 Save Pull Rates", "pk:rwok")], [btn("\u21A9 Edit Another Rarity", "pk:rwv")]], { back: "menu:packconfig" })
        );
        return;
      }
      if (wiz.step === 20 && wiz.draft.cardId) {
        const cardId = String(wiz.draft.cardId);
        const w = Number(trimmed);
        if (!Number.isFinite(w) || w < 0) {
          reply("Send a number >= 0 for card weight override:");
          return;
        }
        const res = adminUpdatePackConfig(db, actor, { cardWeightOverrides: { [cardId]: w } });
        clearWizard();
        reply(res.ok ? `Set card weight override '${cardId}' = ${w}` : `Failed: ${res.error}`, buildAdminMainMenu());
        return;
      }
    }
    if (wiz.flow === "editcard") {
      const cardId = String(wiz.draft.cardId);
      if (wiz.step === 10) {
        const nums = trimmed.split(/\s+/).map(Number);
        if (nums.length === 3 && nums.every((n) => Number.isInteger(n))) {
          setWizard("editcard", 99, {
            cardId,
            pendingPatch: { atk: nums[0], def: nums[1], hp: nums[2] },
            summary: `Stats -> ATK ${nums[0]} / DEF ${nums[1]} / HP ${nums[2]}`
          });
          reply(
            `CONFIRM CARD EDIT
Card: ${cardId}
Stats -> ATK ${nums[0]} / DEF ${nums[1]} / HP ${nums[2]}`,
            withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
          );
          return;
        }
      }
      if (wiz.step === 11) {
        const w = Number(trimmed);
        if (!Number.isFinite(w) || w < 0) {
          reply("Please send a number >= 0 for Pack Weight:");
          return;
        }
        setWizard("editcard", 99, {
          cardId,
          pendingPatch: { packWeight: w },
          summary: `Pack Weight -> ${w}`
        });
        reply(
          `CONFIRM CARD EDIT
Card: ${cardId}
Pack Weight -> ${w}`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (wiz.step === 12) {
        const parsed = parseEffectParamsText(trimmed);
        if (!parsed) {
          reply('Send key=value pairs (e.g. "atkBoost=3 piercePct=50") or JSON {"atkBoost":3}:');
          return;
        }
        setWizard("editcard", 99, {
          cardId,
          pendingPatch: { effectParams: parsed },
          summary: `Effect Params -> ${JSON.stringify(parsed)}`
        });
        reply(
          `CONFIRM CARD EDIT
Card: ${cardId}
Effect Params -> ${JSON.stringify(parsed)}`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      if (wiz.step === 13) {
        if (!/^\d+$/.test(trimmed)) {
          reply("Please send a single integer >= 0 for Existing Count:");
          return;
        }
        const existingCount = Number(trimmed);
        setWizard("editcard", 99, {
          cardId,
          pendingPatch: { existingCount },
          summary: `Existing Count -> ${existingCount}`
        });
        reply(
          `CONFIRM CARD EDIT
Card: ${cardId}
Existing Count -> ${existingCount}`,
          withNav([[btn("\u2705 Confirm Edit", "cd:ok")]], { back: "cd:d" })
        );
        return;
      }
      const jsonPayload = tryParseJsonTail(trimmed);
      const patch = jsonPayload ?? (() => {
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        const out = {};
        if (kvs.atk) out.atk = Number(kvs.atk);
        if (kvs.def) out.def = Number(kvs.def);
        if (kvs.hp) out.hp = Number(kvs.hp);
        if (kvs.weight !== void 0) out.packWeight = Number(kvs.weight);
        if (kvs.rarity) out.rarity = kvs.rarity.toUpperCase();
        if (kvs.stars) out.starTier = Number(kvs.stars);
        if (kvs.motif) out.artMotifKey = kvs.motif;
        if (kvs.existing !== void 0 || kvs.existingCount !== void 0) {
          out.existingCount = Number(kvs.existing ?? kvs.existingCount);
        }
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
    if (wiz.flow === "player") {
      const tgId = String(wiz.draft.telegramId);
      if (wiz.step === 10) {
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        const res = adminAdjustPlayerResources(db, actor, {
          telegramId: tgId,
          ...kvs.cores !== void 0 ? { cores: Number(kvs.cores) } : {},
          ...kvs.rp !== void 0 ? { rp: Number(kvs.rp) } : {},
          reason: kvs.reason ?? "Admin Bot"
        });
        setWizard("player", 0, { telegramId: tgId });
        const detail = formatPlayerDetail(db, tgId);
        reply(res.ok ? `Adjusted ${tgId}!

${detail.text}` : `Adjust failed: ${res.error}`, detail.replyMarkup);
        return;
      }
      if (wiz.step === 99 && wiz.draft.pendingOp === "wipe2") {
        const res = adminWipePlayer(db, actor, tgId, `CONFIRM WIPE ${tgId}`, trimmed);
        clearWizard();
        reply(res.ok ? `Player ${tgId} wiped permanently.` : `Wipe aborted: ${res.error}`, buildAdminMainMenu());
        return;
      }
    }
    if (wiz.flow === "bot" && wiz.step === 1 && wiz.draft.mode === "create") {
      wiz.draft.name = trimmed;
      wiz.step = 2;
      const rows = [
        RANK_TIERS.slice(0, 4).map((r) => btn(r.rank, `bt:rk:${r.rank}`)),
        RANK_TIERS.slice(4).map((r) => btn(r.rank, `bt:rk:${r.rank}`))
      ];
      reply(`CREATE BOT (Step 2/4) \xB7 Name: ${trimmed}
Choose Rank Tier:`, withNav(rows, { back: "bt:p:1" }));
      return;
    }
    if (wiz.flow === "skill") {
      if (wiz.step === 2 && wiz.draft.mode === "create") {
        wiz.draft.name = trimmed.slice(0, 40);
        wiz.step = 3;
        reply(
          `CREATE SKILL (Step 3/7) \xB7 Name: ${String(wiz.draft.name)}
Choose Effect Type:`,
          withNav(
            [
              [btn("\u{1F49A} Healing", "sk:ce:HEALING"), btn("\u{1F525} Booster", "sk:ce:BOOSTER")],
              [btn("\u{1F504} Stance Swap (2h CD)", "sk:ce:STANCE_SWAP"), btn("\u{1F480} Stance Nerf", "sk:ce:STANCE_NERF")]
            ],
            { back: "sk:new" }
          )
        );
        return;
      }
      if (wiz.step === 41 && wiz.draft.mode === "create") {
        const field = String(wiz.draft.numericField ?? "heal_per_card");
        if (!/^\d+$/.test(trimmed)) {
          reply('Please send a SINGLE integer >= 0 (e.g. "5"):');
          return;
        }
        const num = Number(trimmed);
        wiz.draft[field] = num;
        if (field === "player_hp_heal") wiz.draft.core_heal = num;
        if (field === "atk_boost") {
          wiz.draft.stat_type = "ATK";
          wiz.draft.boost_amount = Math.max(1, num);
        }
        if (field === "def_boost") {
          wiz.draft.stat_type = "DEF";
          wiz.draft.boost_amount = Math.max(1, num);
        }
        if (field === "atk_reduce") {
          wiz.draft.stat_type = "ATK";
          wiz.draft.reduction_amount = Math.max(1, num);
        }
        if (field === "def_reduce") {
          wiz.draft.stat_type = "DEF";
          wiz.draft.reduction_amount = Math.max(1, num);
        }
        wiz.step = 4;
        const ef = String(wiz.draft.effect_type ?? "HEALING");
        reply(
          `Saved ${field} = ${num}!

CREATE SKILL (Step 4/7) \xB7 Tap another param or Next: Choose Icon:`,
          withNav(
            [
              [btn("1 Target", "sk:cp:tc:1"), btn("2 Targets", "sk:cp:tc:2"), btn("3 Targets", "sk:cp:tc:3")],
              [btn("All Allies", "sk:cp:sc:ALL"), btn("Enemy All", "sk:cp:sc:ENEMY_ALL")],
              ...ef === "HEALING" ? [[btn("\u{1F49A} Card HP Heal #", "sk:np:heal_per_card"), btn("\u{1FAC0} Player HP Heal #", "sk:np:player_hp_heal")]] : ef === "BOOSTER" ? [[btn("\u2694\uFE0F ATK Buff #", "sk:np:atk_boost"), btn("\u{1F6E1}\uFE0F DEF Buff #", "sk:np:def_boost")]] : [[btn("\u2B07\uFE0F ATK Reduce #", "sk:np:atk_reduce"), btn("\u{1F6E1}\uFE0F DEF Reduce #", "sk:np:def_reduce")]],
              [btn("\u27A1\uFE0F Next: Choose Icon", "sk:cp:next")]
            ],
            { back: "menu:skills:1" }
          )
        );
        return;
      }
      if (wiz.step === 4 && wiz.draft.mode === "create") {
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        if (kvs.heal !== void 0) wiz.draft.heal_per_card = Number(kvs.heal);
        if (kvs.core !== void 0 || kvs.playerHpHeal !== void 0) {
          const ph = Number(kvs.playerHpHeal ?? kvs.core);
          wiz.draft.core_heal = ph;
          wiz.draft.player_hp_heal = ph;
        }
        if (kvs.playerHpDmg !== void 0) wiz.draft.player_hp_damage = Number(kvs.playerHpDmg);
        if (kvs.cardDmg !== void 0) wiz.draft.card_damage = Number(kvs.cardDmg);
        if (kvs.atkBoost !== void 0) wiz.draft.atk_boost = Number(kvs.atkBoost);
        if (kvs.defBoost !== void 0) wiz.draft.def_boost = Number(kvs.defBoost);
        if (kvs.atkReduce !== void 0) wiz.draft.atk_reduce = Number(kvs.atkReduce);
        if (kvs.defReduce !== void 0) wiz.draft.def_reduce = Number(kvs.defReduce);
        if (kvs.boost !== void 0) wiz.draft.boost_amount = Number(kvs.boost);
        if (kvs.nerf !== void 0) wiz.draft.reduction_amount = Number(kvs.nerf);
        if (kvs.targets !== void 0) wiz.draft.target_count = Number(kvs.targets);
        if (kvs.scope !== void 0) wiz.draft.target_scope = kvs.scope.toUpperCase();
        if (kvs.stat !== void 0) wiz.draft.stat_type = kvs.stat.toUpperCase();
        if (kvs.dur !== void 0) wiz.draft.duration = kvs.dur.toUpperCase();
        if (kvs.cd !== void 0) wiz.draft.cooldown_seconds = Number(kvs.cd);
        const picker = buildSkillIconPickerRows(1, "sk:cik:", "sk:new");
        wiz.step = 5;
        reply(`Params saved! Step 5/7 \xB7 Pick Icon Motif (${picker.page}/${picker.totalPages}):`, picker.replyMarkup);
        return;
      }
      if (wiz.step === 20 && wiz.draft.skillId) {
        const skillId = String(wiz.draft.skillId);
        const res = adminEditSkill(db, actor, skillId, { name: trimmed.slice(0, 40), adminOverride: true });
        setWizard("skill", 0, { skillId, mode: "detail" });
        const d = formatSkillDetail(db, skillId);
        reply(res.ok ? `Name updated!

${d.text}` : `Edit failed: ${res.error}`, d.replyMarkup);
        return;
      }
      if (wiz.step === 21 && wiz.draft.skillId) {
        const skillId = String(wiz.draft.skillId);
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        const patch = { adminOverride: true };
        if (kvs.heal !== void 0) patch.heal_per_card = Number(kvs.heal);
        if (kvs.core !== void 0 || kvs.playerHpHeal !== void 0) {
          const ph = Number(kvs.playerHpHeal ?? kvs.core);
          patch.core_heal = ph;
          patch.player_hp_heal = ph;
        }
        if (kvs.playerHpDmg !== void 0) patch.player_hp_damage = Number(kvs.playerHpDmg);
        if (kvs.cardDmg !== void 0) patch.card_damage = Number(kvs.cardDmg);
        if (kvs.atkBoost !== void 0) patch.atk_boost = Number(kvs.atkBoost);
        if (kvs.defBoost !== void 0) patch.def_boost = Number(kvs.defBoost);
        if (kvs.atkReduce !== void 0) patch.atk_reduce = Number(kvs.atkReduce);
        if (kvs.defReduce !== void 0) patch.def_reduce = Number(kvs.defReduce);
        if (kvs.boost !== void 0) patch.boost_amount = Number(kvs.boost);
        if (kvs.nerf !== void 0) patch.reduction_amount = Number(kvs.nerf);
        if (kvs.targets !== void 0) patch.target_count = Number(kvs.targets);
        if (kvs.scope !== void 0) patch.target_scope = kvs.scope.toUpperCase();
        if (kvs.stat !== void 0) patch.stat_type = kvs.stat.toUpperCase();
        if (kvs.dur !== void 0) patch.duration = kvs.dur.toUpperCase();
        if (kvs.cd !== void 0) patch.cooldown_seconds = Number(kvs.cd);
        const res = adminEditSkill(db, actor, skillId, patch);
        setWizard("skill", 0, { skillId, mode: "detail" });
        const d = formatSkillDetail(db, skillId);
        reply(res.ok ? `Params updated!

${d.text}` : `Edit failed: ${res.error}`, d.replyMarkup);
        return;
      }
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
  if (opts.sendToTelegramApi) {
    const token = getTelegramBotToken();
    if (token) {
      if (replies.length > 0) {
        for (const r of replies) {
          await sendTelegramApiReply(token, r, callbackQuery?.id);
        }
      } else if (callbackQuery?.id) {
        try {
          await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ callback_query_id: callbackQuery.id })
          });
        } catch (err) {
          console.error(JSON.stringify({ level: "ERROR", source: "telegram-bot", op: "answerCallbackQuery-empty", message: err instanceof Error ? err.message : String(err) }));
        }
      }
    }
  }
  return { ok: true, handled: true, replies };
}

// server/wsCore.ts
import crypto7 from "node:crypto";
var WS_CONSTANTS = {
  AUTO_BOT_FALLBACK_MS,
  CLASH_REVEAL_MS: 3e4,
  CLASH_REVEAL_SYNC_DELAY_MS: 600,
  BATTLE_START_SYNC_DELAY_MS: 350,
  ACTIVATION_MS: 2e4,
  BATTLE_DECLARE_MS: 1e4,
  TURN_PLANNING_MS: 2e4,
  FIRST_TURN_MS: 2e4,
  SECOND_TURN_MS: 1e4,
  CLASH_ANIM_MS: 1080,
  RECONNECT_BACKOFF_MS: [5e3, 8e3, 12e3, 15e3, 2e4],
  MAX_RECONNECT_RETRIES: 5,
  DISCONNECT_GRACE_MS: 6e4,
  // sum of 5 retries (5+8+12+15+20s)
  QUEUE_TTL_MS: 3e4,
  MAX_RANK_BRACKET_DIST: 1
};
function getRankBracket(rank) {
  const idx = getRankOrderIndex((rank ?? "E").toUpperCase());
  return String(Math.max(0, idx));
}
function getPvpMeta(battle) {
  const ds = battle.deploy_state;
  if (!ds || !ds.pvp || !ds.pvp.is_pvp) return null;
  return ds.pvp;
}
function setPvpMeta(battle, meta) {
  const existing = battle.deploy_state && typeof battle.deploy_state === "object" ? battle.deploy_state : {};
  battle.deploy_state = {
    ...existing,
    pvp: meta
  };
}
function getOpponentId(meta, playerId) {
  return meta.player_a_id === playerId ? meta.player_b_id : meta.player_a_id;
}
function pickRandomFirstPlayerId(seed, nonce, phaseNumber, playerAId, playerBId) {
  const digest = crypto7.createHmac("sha256", seed).update(`first:${nonce}:${phaseNumber}:${playerAId}:${playerBId}`).digest();
  return (digest[0] & 1) === 0 ? playerAId : playerBId;
}
function mintOpaqueCardBackId(seed, playerId, role, phaseNumber, seq) {
  const hex = crypto7.createHmac("sha256", seed).update(`back:${playerId}:${role}:${phaseNumber}:${seq}`).digest("hex").slice(0, 8);
  return `bk-${hex}`;
}
function emptySlotBackState() {
  return {
    WARRIOR: { occupied: false, cardBackId: null },
    SENTINEL: { occupied: false, cardBackId: null },
    MAGE: { occupied: false, cardBackId: null }
  };
}
function countOccupiedSlots(slotState) {
  if (!slotState) return 0;
  return ROLE_SLOTS.filter((r) => slotState[r]?.occupied).length;
}
function nextMoveSeq(meta, playerId) {
  const next = (meta.moveSeqByPlayer[playerId] ?? 0) + 1;
  meta.moveSeqByPlayer[playerId] = next;
  return next;
}
function livingSlotCardsCount(duel) {
  return ROLE_SLOTS.filter((r) => {
    const c = duel.playerSlots[r];
    return c !== null && !c.defeated && c.currentHp > 0;
  }).length;
}
function livingHandAndReserveCount(duel) {
  const graveIds = new Set(duel.playerGraveyard.map((g) => g.card.id));
  const slotIds = new Set(
    ROLE_SLOTS.map((r) => duel.playerSlots[r]?.id).filter((id) => Boolean(id))
  );
  const seen = /* @__PURE__ */ new Set();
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
function evaluateExplicitMatchEnd(playerAId, playerBId, duelA, duelB, canonicalAHp, canonicalBHp, tieBreak) {
  const hpZeroA = canonicalAHp <= 0;
  const hpZeroB = canonicalBHp <= 0;
  if (hpZeroA || hpZeroB) {
    if (hpZeroA && hpZeroB) {
      const rawA = tieBreak?.rawAHp ?? canonicalAHp;
      const rawB = tieBreak?.rawBHp ?? canonicalBHp;
      if (rawA !== rawB) {
        const winnerId2 = rawA > rawB ? playerAId : playerBId;
        const loserId2 = winnerId2 === playerAId ? playerBId : playerAId;
        return { ended: true, winnerId: winnerId2, loserId: loserId2, isDraw: false, reason: "HP_ZERO" };
      }
      const preA = tieBreak?.preAHp ?? 0;
      const preB = tieBreak?.preBHp ?? 0;
      if (preA !== preB) {
        const winnerId2 = preA > preB ? playerAId : playerBId;
        const loserId2 = winnerId2 === playerAId ? playerBId : playerAId;
        return { ended: true, winnerId: winnerId2, loserId: loserId2, isDraw: false, reason: "HP_ZERO" };
      }
      return { ended: true, winnerId: null, loserId: null, isDraw: true, reason: "HP_ZERO" };
    }
    const winnerId = hpZeroB ? playerAId : playerBId;
    const loserId = hpZeroB ? playerBId : playerAId;
    return { ended: true, winnerId, loserId, isDraw: false, reason: "HP_ZERO" };
  }
  const exhaustedA = livingSlotCardsCount(duelA) === 0 && livingHandAndReserveCount(duelA) === 0;
  const exhaustedB = livingSlotCardsCount(duelB) === 0 && livingHandAndReserveCount(duelB) === 0;
  if (exhaustedA || exhaustedB) {
    if (exhaustedA && exhaustedB) {
      if (canonicalAHp !== canonicalBHp) {
        const winnerId2 = canonicalAHp > canonicalBHp ? playerAId : playerBId;
        const loserId2 = winnerId2 === playerAId ? playerBId : playerAId;
        return { ended: true, winnerId: winnerId2, loserId: loserId2, isDraw: false, reason: "EXHAUSTION" };
      }
      return { ended: true, winnerId: null, loserId: null, isDraw: true, reason: "EXHAUSTION" };
    }
    const winnerId = exhaustedB ? playerAId : playerBId;
    const loserId = exhaustedB ? playerBId : playerAId;
    return { ended: true, winnerId, loserId, isDraw: false, reason: "EXHAUSTION" };
  }
  return { ended: false, winnerId: null, loserId: null, isDraw: false, reason: null };
}
function buildPvpPoolFromPlayer(db, targetPlayerId) {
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
    ...c.effectParams ? { effectParams: c.effectParams } : {},
    starTier: c.starTier,
    ...c.element ? { element: c.element } : {},
    artMotifKey: c.artMotifKey,
    visualColor: c.visualColor,
    shadowExtractable: c.shadowExtractable,
    existingCount: c.existingCount,
    maxSupply: c.maxSupply
  }));
}
function buildSupplyUpdatesForPlayers(db, playerIds) {
  const cardIds = /* @__PURE__ */ new Set();
  for (const pid of playerIds) {
    for (const rec of db.cards_inventory[pid] ?? []) {
      cardIds.add(rec.source_card_id ?? rec.card_id);
    }
  }
  const updates = [];
  for (const cid of cardIds) {
    const gc = db.global_cards[cid];
    if (!gc) continue;
    updates.push({
      cardId: cid,
      existingCount: Math.max(0, gc.existingCount ?? gc.mintedCount ?? 0),
      maxSupply: gc.maxSupply ?? null
    });
  }
  return updates;
}
function getAssignedRoleSummary(slots) {
  const roles = [];
  for (const role of ROLE_SLOTS) {
    if (slots?.[role]) roles.push(role);
  }
  return {
    opponentAssignedCount: roles.length,
    opponentAssignedRoles: roles
  };
}
function sanitizeSlotsMap(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const rec = raw;
  for (const [k, val] of Object.entries(rec)) {
    const role = normalizePalaceSlot(k);
    if (role) {
      out[role] = typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
    }
  }
  return out;
}
function getBattleConfigSnapshot(battle, meta) {
  return {
    ...DEFAULT_GAME_CONFIG,
    ...battle.balance_config_snapshot ?? {},
    ...meta?.balanceConfigSnapshot ?? {}
  };
}
function getDefaultPairing(cfg) {
  return cfg.defaultPairing === "SWAPPED" ? "SWAPPED" : "ALIGNED";
}
function getLivingFrontCount(duel) {
  const hasLeft = Boolean(
    duel.playerSlots.WARRIOR && !duel.playerSlots.WARRIOR.defeated && duel.playerSlots.WARRIOR.currentHp > 0
  );
  const hasRight = Boolean(
    duel.playerSlots.SENTINEL && !duel.playerSlots.SENTINEL.defeated && duel.playerSlots.SENTINEL.currentHp > 0
  );
  return {
    hasLeft,
    hasRight,
    frontCount: (hasLeft ? 1 : 0) + (hasRight ? 1 : 0)
  };
}
function hasPlaceableHandCards(duel, mageSupportOnly) {
  return duel.playerHand.some((c) => {
    if (c.defeated || c.currentHp <= 0) return false;
    if (isCardAssignedToSlot(duel.playerSlots, c.id) !== null) return false;
    return ROLE_SLOTS.some((role) => !duel.playerSlots[role] && validatePalaceSlotPlacement(c, role, mageSupportOnly).ok);
  });
}
function toOpponentInfo(player) {
  return {
    type: "PLAYER",
    playerId: player.player_id,
    name: player.username,
    rank: player.rank,
    rp: player.rp,
    wins: player.wins,
    losses: player.losses
  };
}
function buildHpSnapshot(db, meta) {
  const pA = db.players[meta.player_a_id];
  const pB = db.players[meta.player_b_id];
  const dA = meta.duels_by_player[meta.player_a_id];
  const dB = meta.duels_by_player[meta.player_b_id];
  return {
    [meta.player_a_id]: {
      username: pA?.username ?? "Player",
      hp: dA?.playerHp ?? 12,
      maxHp: dA?.playerMaxHp ?? 12,
      shield: dA?.playerShield ?? 0,
      handCount: dA?.playerHand.length ?? 0,
      reserveCount: dA?.playerReserve.length ?? 0,
      graveyardCount: dA?.playerGraveyard.length ?? 0
    },
    [meta.player_b_id]: {
      username: pB?.username ?? "Opponent",
      hp: dB?.playerHp ?? 12,
      maxHp: dB?.playerMaxHp ?? 12,
      shield: dB?.playerShield ?? 0,
      handCount: dB?.playerHand.length ?? 0,
      reserveCount: dB?.playerReserve.length ?? 0,
      graveyardCount: dB?.playerGraveyard.length ?? 0
    }
  };
}
function buildSanitizedSlotStateMap(meta) {
  return {
    [meta.player_a_id]: {
      WARRIOR: { ...meta.slotStateByPlayer[meta.player_a_id]?.WARRIOR ?? { occupied: false, cardBackId: null } },
      SENTINEL: { ...meta.slotStateByPlayer[meta.player_a_id]?.SENTINEL ?? { occupied: false, cardBackId: null } },
      MAGE: { ...meta.slotStateByPlayer[meta.player_a_id]?.MAGE ?? { occupied: false, cardBackId: null } }
    },
    [meta.player_b_id]: {
      WARRIOR: { ...meta.slotStateByPlayer[meta.player_b_id]?.WARRIOR ?? { occupied: false, cardBackId: null } },
      SENTINEL: { ...meta.slotStateByPlayer[meta.player_b_id]?.SENTINEL ?? { occupied: false, cardBackId: null } },
      MAGE: { ...meta.slotStateByPlayer[meta.player_b_id]?.MAGE ?? { occupied: false, cardBackId: null } }
    }
  };
}
function buildPhaseStartOutbound(db, battle, meta, nowMs) {
  const firstPlayer = db.players[meta.firstPlayerId];
  const hpSnapshot = buildHpSnapshot(db, meta);
  const slotStateByPlayer = buildSanitizedSlotStateMap(meta);
  const stage = meta.turnStage;
  const activeDeadline = stage === "BATTLE_DECLARATION" ? meta.battleDeclareDeadline : meta.activationDeadline;
  const eventBase = {
    type: "phase_start",
    battleId: battle.battle_id,
    phaseNumber: meta.phaseNumber,
    firstPlayerId: meta.firstPlayerId,
    firstPlayerName: firstPlayer?.username ?? "Commander",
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
    slotStateByPlayer
  };
  return [
    {
      targetPlayerId: meta.player_a_id,
      event: {
        ...eventBase,
        isFirstPlayer: meta.firstPlayerId === meta.player_a_id,
        selfLocked: Boolean(meta.locked_by_player[meta.player_a_id]),
        opponentLocked: Boolean(meta.locked_by_player[meta.player_b_id])
      }
    },
    {
      targetPlayerId: meta.player_b_id,
      event: {
        ...eventBase,
        isFirstPlayer: meta.firstPlayerId === meta.player_b_id,
        selfLocked: Boolean(meta.locked_by_player[meta.player_b_id]),
        opponentLocked: Boolean(meta.locked_by_player[meta.player_a_id])
      }
    }
  ];
}
function transitionToPhaseStart(db, battle, meta, phaseNumber, deadlineBaseMs, nowMs) {
  const cfg = getBattleConfigSnapshot(battle, meta);
  const activationMs = Math.max(5e3, (cfg.activationTimerSeconds ?? 20) * 1e3);
  const defaultPairing = getDefaultPairing(cfg);
  const firstPlayerId = pickRandomFirstPlayerId(
    battle.seed,
    battle.nonce,
    phaseNumber,
    meta.player_a_id,
    meta.player_b_id
  );
  const secondPlayerId = firstPlayerId === meta.player_a_id ? meta.player_b_id : meta.player_a_id;
  const activationDeadline = deadlineBaseMs + activationMs;
  meta.phaseNumber = phaseNumber;
  meta.turnStage = "ACTIVATION";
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
  meta.pendingSkills = { [meta.player_a_id]: [], [meta.player_b_id]: [] };
  meta.activatedSkillsThisPhase = { [meta.player_a_id]: [], [meta.player_b_id]: [] };
  meta.autoAssignedByPlayer = { [meta.player_a_id]: false, [meta.player_b_id]: false };
  for (const pid of [meta.player_a_id, meta.player_b_id]) {
    const duel = meta.duels_by_player[pid];
    const prevSlots = meta.slotStateByPlayer[pid] ?? emptySlotBackState();
    const nextBackState = emptySlotBackState();
    const nextSlotMap = {
      WARRIOR: null,
      SENTINEL: null,
      MAGE: null
    };
    for (const role of ROLE_SLOTS) {
      const survivor = duel.playerSlots[role];
      if (duel.playerSlotsLocked[role] && survivor && !survivor.defeated && survivor.currentHp > 0) {
        nextSlotMap[role] = survivor.id;
        nextBackState[role] = {
          occupied: true,
          cardBackId: prevSlots[role]?.cardBackId ?? mintOpaqueCardBackId(battle.seed, pid, role, phaseNumber, nextMoveSeq(meta, pid)),
          lockedSurvivor: true
        };
      }
    }
    meta.slots_by_player[pid] = nextSlotMap;
    meta.slotStateByPlayer[pid] = nextBackState;
    meta.mageTargetByPlayer[pid] = duel.playerMageTarget ?? "ALL";
  }
  setPvpMeta(battle, meta);
  battle.status = "PLANNING";
  battle.updated_at = new Date(nowMs).toISOString();
  return {
    outbound: buildPhaseStartOutbound(db, battle, meta, nowMs),
    timer: {
      battleId: battle.battle_id,
      stage: "ACTIVATION",
      deadlineMs: activationDeadline,
      phaseNumber
    }
  };
}
function createSharedPvpBattleRecord(db, playerAId, playerBId, fromScenarioA, fromScenarioB, nowMs = Date.now()) {
  const pA = db.players[playerAId];
  const pB = db.players[playerBId];
  const clientA = toClientPlayerState(db, playerAId);
  const clientB = toClientPlayerState(db, playerBId);
  const cfgSnapshot = {
    ...DEFAULT_GAME_CONFIG,
    ...db.game_config
  };
  const defaultPairing = getDefaultPairing(cfgSnapshot);
  const scenarioA = fromScenarioA ? computeScenarioRuleModifier(getActiveScenarioForPlayer(db, pA)) : null;
  const scenarioB = fromScenarioB ? computeScenarioRuleModifier(getActiveScenarioForPlayer(db, pB)) : null;
  const duelA = createInitialColiseumState(getPlayerCombinedDeck(db, playerAId), {
    deckSlots: clientA.deckSlots,
    shadowMonarchLevel: getPlayerSkillMonarchLevel(clientA),
    mode: "1v1",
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
      livingCardArtExpiresAt: pB.living_card_art_expires_at ?? null
    }),
    effectRegistry: clientA.dynamicEffects
  });
  const duelB = createInitialColiseumState(getPlayerCombinedDeck(db, playerBId), {
    deckSlots: clientB.deckSlots,
    shadowMonarchLevel: getPlayerSkillMonarchLevel(clientB),
    mode: "1v1",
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
      livingCardArtExpiresAt: pA.living_card_art_expires_at ?? null
    }),
    effectRegistry: clientB.dynamicEffects
  });
  const battleId = `btl-pvp-${crypto7.randomBytes(8).toString("hex")}`;
  const seed = crypto7.randomBytes(16).toString("hex");
  const nonce = crypto7.randomBytes(8).toString("hex");
  const nowIso = new Date(nowMs).toISOString();
  const revealMs = Math.max(5e3, (cfgSnapshot.clashRevealTimerSeconds ?? 30) * 1e3);
  const countdownEndsAt = nowMs + revealMs;
  const firstPlayerId = pickRandomFirstPlayerId(seed, nonce, 1, playerAId, playerBId);
  const secondPlayerId = firstPlayerId === playerAId ? playerBId : playerAId;
  const meta = {
    is_pvp: true,
    player_a_id: playerAId,
    player_b_id: playerBId,
    balanceConfigSnapshot: cfgSnapshot,
    duels_by_player: {
      [playerAId]: duelA,
      [playerBId]: duelB
    },
    slots_by_player: {
      [playerAId]: { WARRIOR: null, SENTINEL: null, MAGE: null },
      [playerBId]: { WARRIOR: null, SENTINEL: null, MAGE: null }
    },
    locked_by_player: {
      [playerAId]: false,
      [playerBId]: false
    },
    activationLockedByPlayer: {
      [playerAId]: false,
      [playerBId]: false
    },
    pairingLockedByPlayer: {
      [playerAId]: false,
      [playerBId]: false
    },
    pairingByPlayer: {
      [playerAId]: defaultPairing,
      [playerBId]: defaultPairing
    },
    frontTargetsByPlayer: {
      [playerAId]: {},
      [playerBId]: {}
    },
    mageTargetByPlayer: {
      [playerAId]: "ALL",
      [playerBId]: "ALL"
    },
    roundPenaltyHpByPlayer: {
      [playerAId]: 0,
      [playerBId]: 0
    },
    ready_by_player: {
      [playerAId]: false,
      [playerBId]: false
    },
    entered_arena_by_player: {
      [playerAId]: false,
      [playerBId]: false
    },
    countdown_ends_at: countdownEndsAt,
    clash_reveal_start_at: nowMs,
    clash_reveal_ends_at: countdownEndsAt,
    battle_start_at: null,
    phaseNumber: 1,
    turnStage: "CLASH_REVEAL",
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
      [playerBId]: emptySlotBackState()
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
    paused_by_player: null
  };
  const battle = {
    battle_id: battleId,
    mode: "1v1",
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
    status: "PLANNING",
    created_at: nowIso,
    updated_at: nowIso
  };
  db.battles[battleId] = battle;
  return { battle, meta, countdownEndsAt, duelA, duelB };
}
function verifySlotsOwnership(db, playerId, duel, requestedSlots) {
  for (const role of ROLE_SLOTS) {
    const cardId = requestedSlots[role];
    if (typeof cardId === "string" && cardId.length > 0) {
      const check = verifyBattleCardOwnership(db, playerId, duel, cardId);
      if (!check.ok) return check;
    }
  }
  return { ok: true };
}
function assertTurnWindowForPlayer(meta, playerId, intent = "ACTIVATION") {
  if (meta.turnStage === "CLASH_REVEAL") {
    return {
      ok: false,
      code: "NOT_YOUR_TURN",
      message: "Clash Reveal in progress \u2014 Activation will begin shortly."
    };
  }
  if (meta.turnStage === "ACTIVATION" || meta.turnStage === "FIRST_PLAYER_TURN") {
    if (meta.activationLockedByPlayer?.[playerId] || meta.locked_by_player[playerId]) {
      return {
        ok: false,
        code: "ALREADY_LOCKED",
        message: "Activation already locked \u2014 waiting for opponent."
      };
    }
    if (intent === "BATTLE_DECLARATION") {
      return {
        ok: false,
        code: "WRONG_STAGE",
        message: "Battle Declaration starts after both commanders lock Activation."
      };
    }
    return { ok: true, stage: "ACTIVATION" };
  }
  if (meta.turnStage === "BATTLE_DECLARATION" || meta.turnStage === "SECOND_PLAYER_TURN") {
    if (meta.pairingLockedByPlayer?.[playerId] || meta.locked_by_player[playerId]) {
      return {
        ok: false,
        code: "ALREADY_LOCKED",
        message: "Pairing already locked \u2014 waiting for clash."
      };
    }
    if (intent === "ACTIVATION") {
      return {
        ok: false,
        code: "WRONG_STAGE",
        message: "Card placement is locked during Battle Declaration."
      };
    }
    return { ok: true, stage: "BATTLE_DECLARATION" };
  }
  return {
    ok: false,
    code: "BATTLE_NOT_ACCEPTING_MOVES",
    message: "Battle is not currently in an active turn window."
  };
}
function emitSlotDiffMoves(battle, meta, playerId, prevSlots, nextSlots) {
  const oppId = getOpponentId(meta, playerId);
  const backState = meta.slotStateByPlayer[playerId] ?? (meta.slotStateByPlayer[playerId] = emptySlotBackState());
  const moves = [];
  const prevCardToRole = /* @__PURE__ */ new Map();
  for (const role of ROLE_SLOTS) {
    const id = prevSlots[role];
    if (id) prevCardToRole.set(id, role);
  }
  const nextCardToRole = /* @__PURE__ */ new Map();
  for (const role of ROLE_SLOTS) {
    const id = nextSlots[role];
    if (id) nextCardToRole.set(id, role);
  }
  const handledPrev = /* @__PURE__ */ new Set();
  const handledNext = /* @__PURE__ */ new Set();
  for (const [cardId, nextRole] of nextCardToRole.entries()) {
    const prevRole = prevCardToRole.get(cardId);
    if (prevRole && prevRole !== nextRole) {
      const seq = nextMoveSeq(meta, playerId);
      const preservedBack = backState[prevRole]?.cardBackId ?? mintOpaqueCardBackId(battle.seed, playerId, nextRole, meta.phaseNumber, seq);
      backState[prevRole] = { occupied: false, cardBackId: null };
      backState[nextRole] = { occupied: true, cardBackId: preservedBack };
      handledPrev.add(prevRole);
      handledNext.add(nextRole);
      moves.push({
        targetPlayerId: oppId,
        event: {
          type: "opponent_move",
          battleId: battle.battle_id,
          playerId,
          action: "move",
          fromSlot: prevRole,
          slot: nextRole,
          cardInstanceIdHidden: true,
          cardBackId: preservedBack,
          seq,
          occupiedCount: countOccupiedSlots(backState)
        }
      });
    }
  }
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
          type: "opponent_move",
          battleId: battle.battle_id,
          playerId,
          action: "remove",
          slot: role,
          cardInstanceIdHidden: true,
          cardBackId: null,
          seq,
          occupiedCount: countOccupiedSlots(backState)
        }
      });
    }
  }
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
          type: "opponent_move",
          battleId: battle.battle_id,
          playerId,
          action: "place",
          slot: role,
          cardInstanceIdHidden: true,
          cardBackId,
          seq,
          occupiedCount: countOccupiedSlots(backState)
        }
      });
    }
  }
  return moves;
}
function buildFormationFromSlots(duel, requestedSlots, seed, nonce, allowAutoFill) {
  const applied = applyRequestedFormationSlots(duel, requestedSlots);
  const ready = allowAutoFill ? autoAssignTimeoutFormation(applied.nextState, seed, nonce) : applied.nextState;
  return {
    duel: ready,
    formation: {
      WARRIOR: ready.playerSlots.WARRIOR,
      SENTINEL: ready.playerSlots.SENTINEL,
      MAGE: ready.playerSlots.MAGE
    }
  };
}
function swapFormationPerspectives(duel, oppFormation, oppOpts, effectRegistry) {
  const revealState = {
    ...duel,
    phase: "REVEAL",
    unlimitedTurns: true,
    opponentPairing: oppOpts.pairing ?? duel.opponentPairing ?? "ALIGNED",
    ...oppOpts.frontTargets ? { opponentFrontTargets: oppOpts.frontTargets } : {},
    opponentMageTarget: oppOpts.mageTarget ?? duel.opponentMageTarget ?? "ALL",
    opponentRoundPenaltyHp: oppOpts.roundPenaltyHp ?? duel.opponentRoundPenaltyHp ?? 0,
    pendingPlayerFormation: {
      WARRIOR: duel.playerSlots.WARRIOR,
      SENTINEL: duel.playerSlots.SENTINEL,
      MAGE: duel.playerSlots.MAGE
    },
    pendingOpponentFormation: oppFormation
  };
  const clashed = resolveFormationClash(revealState, {
    effectRegistry
  });
  const next = advanceAfterClash({ ...clashed, unlimitedTurns: true });
  return { clashedDuel: clashed, nextDuel: next };
}
function persistEndOfDuelForPlayer(db, playerId, battleId, duel, won, isDraw, nowIso) {
  const rec = db.players[playerId];
  const beforeClient = toClientPlayerState(db, playerId);
  const totalCores = isDraw ? 0 : won ? duel.coresReward + duel.mvpBonusCores : 0;
  const rawRpDelta = isDraw ? duel.balanceConfigSnapshot?.drawRpDelta ?? duel.rpReward ?? 0 : duel.rpReward;
  const nextClient = applyColiseumOutcome(beforeClient, {
    won,
    isDraw,
    coresDelta: totalCores,
    rpDelta: rawRpDelta,
    mode: "1v1",
    fromScenario: duel.fromScenario
  });
  const coresDelta = nextClient.cores - rec.cores;
  const rpDelta = nextClient.rp - rec.rp;
  if (coresDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: "CORES",
      delta_amount: coresDelta,
      balance_after: nextClient.cores,
      reason: won ? "PVP_WIN" : isDraw ? "PVP_DRAW" : "PVP_LOSS",
      battle_id: battleId,
      nowIso
    });
  }
  if (rpDelta !== 0) {
    appendLedgerEntry(db, {
      player_id: playerId,
      delta_type: "RP",
      delta_amount: rpDelta,
      balance_after: nextClient.rp,
      reason: won ? "PVP_WIN" : isDraw ? "PVP_DRAW" : "PVP_LOSS",
      battle_id: battleId,
      nowIso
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
    "PERSONAL",
    {
      type: "player_updated",
      playerId,
      rank: clientAfter.rank,
      rp: clientAfter.rp,
      cores: clientAfter.cores,
      wins: clientAfter.wins,
      losses: clientAfter.losses,
      streak: clientAfter.streak,
      player: clientAfter
    },
    { targetPlayerId: playerId }
  );
  if (nextRankIdx > prevRankIdx) {
    emitGlobalLiveFeed(db, "rank_up", `${rec.username} ascended from ${prevRank} to ${rec.rank}!`, {
      playerId,
      fromRank: prevRank,
      toRank: rec.rank
    });
  } else if (nextRankIdx < prevRankIdx) {
    emitGlobalLiveFeed(db, "rank_down", `${rec.username} dropped from ${prevRank} to ${rec.rank}`, {
      playerId,
      fromRank: prevRank,
      toRank: rec.rank
    });
  }
  if (won && rec.streak >= 3 && (rec.streak === 3 || rec.streak === 5 || rec.streak % 5 === 0)) {
    emitGlobalLiveFeed(db, "streak_milestone", `${rec.username} is on a ${rec.streak}-win streak!`, {
      playerId,
      streak: rec.streak
    });
  }
  if (won && getRankOrderIndex(duel.opponentRank) > prevRankIdx) {
    emitGlobalLiveFeed(db, "upset_win", `${rec.username} (${prevRank}) upset a ${duel.opponentRank}-Rank opponent!`, {
      playerId,
      playerRank: prevRank,
      opponentRank: duel.opponentRank
    });
  }
  return {
    updatedPlayer: clientAfter,
    coresDelta,
    rpDelta
  };
}
function settlePenaltyHpZeroEnd(db, battle, meta, nowMs) {
  const pAId = meta.player_a_id;
  const pBId = meta.player_b_id;
  const dA = meta.duels_by_player[pAId];
  const dB = meta.duels_by_player[pBId];
  const endCheck = evaluateExplicitMatchEnd(pAId, pBId, dA, dB, dA.playerHp, dB.playerHp);
  const nowIso = new Date(nowMs).toISOString();
  const wonA = endCheck.winnerId === pAId;
  const wonB = endCheck.winnerId === pBId;
  const nextA = {
    ...dA,
    phase: "DUEL_END",
    winner: endCheck.isDraw ? "DRAW" : wonA ? "PLAYER" : "OPPONENT",
    defeatReason: endCheck.isDraw ? "Double KO from stage timeout penalty." : wonA ? "Opponent fell to stage timeout penalty!" : "Defeat \u2014 Vessel HP reached 0 from stage timeout penalty."
  };
  const nextB = {
    ...dB,
    phase: "DUEL_END",
    winner: endCheck.isDraw ? "DRAW" : wonB ? "PLAYER" : "OPPONENT",
    defeatReason: endCheck.isDraw ? "Double KO from stage timeout penalty." : wonB ? "Opponent fell to stage timeout penalty!" : "Defeat \u2014 Vessel HP reached 0 from stage timeout penalty."
  };
  meta.duels_by_player[pAId] = nextA;
  meta.duels_by_player[pBId] = nextB;
  meta.turnStage = "FINISHED";
  meta.endReason = "HP_ZERO";
  meta.activationDeadline = null;
  meta.battleDeclareDeadline = null;
  meta.firstDeadline = null;
  meta.secondDeadline = null;
  const outcomeHash = computeOutcomeHash(nextA, battle.seed, battle.nonce);
  battle.status = "FINISHED";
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
      [pBId]: nextB.playerGraveyard.length
    }
  };
  return [
    {
      targetPlayerId: pAId,
      event: {
        type: "battle_end",
        battleId: battle.battle_id,
        reason: "HP_ZERO",
        winnerId: endCheck.winnerId,
        loserId: endCheck.loserId,
        winner: endCheck.isDraw ? "DRAW" : wonA ? "PLAYER" : "OPPONENT",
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
        serverNowMs: nowMs
      }
    },
    {
      targetPlayerId: pBId,
      event: {
        type: "battle_end",
        battleId: battle.battle_id,
        reason: "HP_ZERO",
        winnerId: endCheck.winnerId,
        loserId: endCheck.loserId,
        winner: endCheck.isDraw ? "DRAW" : wonB ? "PLAYER" : "OPPONENT",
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
        serverNowMs: nowMs
      }
    }
  ];
}
function resolveSharedPvpClash(db, battle, meta, nowMs) {
  const cfg = getBattleConfigSnapshot(battle, meta);
  const defaultPairing = getDefaultPairing(cfg);
  const pAId = meta.player_a_id;
  const pBId = meta.player_b_id;
  const clientA = toClientPlayerState(db, pAId);
  const clientB = toClientPlayerState(db, pBId);
  const currentPhase = meta.phaseNumber;
  const builtA = buildFormationFromSlots(
    meta.duels_by_player[pAId],
    meta.slots_by_player[pAId] ?? {},
    battle.seed,
    `${battle.nonce}:A:${currentPhase}`,
    Boolean(meta.autoAssignedByPlayer[pAId])
  );
  const builtB = buildFormationFromSlots(
    meta.duels_by_player[pBId],
    meta.slots_by_player[pBId] ?? {},
    battle.seed,
    `${battle.nonce}:B:${currentPhase}`,
    Boolean(meta.autoAssignedByPlayer[pBId])
  );
  const pairingA = meta.pairingByPlayer?.[pAId] ?? builtA.duel.playerPairing ?? defaultPairing;
  const pairingB = meta.pairingByPlayer?.[pBId] ?? builtB.duel.playerPairing ?? defaultPairing;
  const frontTargetsA = meta.frontTargetsByPlayer?.[pAId] ?? builtA.duel.playerFrontTargets ?? {};
  const frontTargetsB = meta.frontTargetsByPlayer?.[pBId] ?? builtB.duel.playerFrontTargets ?? {};
  const mageTargetA = meta.mageTargetByPlayer?.[pAId] ?? builtA.duel.playerMageTarget ?? "ALL";
  const mageTargetB = meta.mageTargetByPlayer?.[pBId] ?? builtB.duel.playerMageTarget ?? "ALL";
  const penaltyA = meta.roundPenaltyHpByPlayer?.[pAId] ?? 0;
  const penaltyB = meta.roundPenaltyHpByPlayer?.[pBId] ?? 0;
  const syncA = {
    ...builtA.duel,
    unlimitedTurns: true,
    playerPairing: pairingA,
    playerFrontTargets: frontTargetsA,
    playerMageTarget: mageTargetA,
    playerRoundPenaltyHp: penaltyA,
    opponentHp: builtB.duel.playerHp,
    opponentMaxHp: builtB.duel.playerMaxHp,
    opponentShield: builtB.duel.playerShield
  };
  const syncB = {
    ...builtB.duel,
    unlimitedTurns: true,
    playerPairing: pairingB,
    playerFrontTargets: frontTargetsB,
    playerMageTarget: mageTargetB,
    playerRoundPenaltyHp: penaltyB,
    opponentHp: builtA.duel.playerHp,
    opponentMaxHp: builtA.duel.playerMaxHp,
    opponentShield: builtA.duel.playerShield
  };
  const resA = swapFormationPerspectives(
    syncA,
    builtB.formation,
    { pairing: pairingB, frontTargets: frontTargetsB, mageTarget: mageTargetB, roundPenaltyHp: penaltyB },
    clientA.dynamicEffects
  );
  const resB = swapFormationPerspectives(
    syncB,
    builtA.formation,
    { pairing: pairingA, frontTargets: frontTargetsA, mageTarget: mageTargetA, roundPenaltyHp: penaltyA },
    clientB.dynamicEffects
  );
  const canonicalAHp = resA.nextDuel.playerHp;
  const canonicalBHp = resA.nextDuel.opponentHp;
  const rawAHp = syncA.playerHp - (resA.clashedDuel.lastClash?.totalCoreDamageToPlayer ?? 0);
  const rawBHp = syncB.playerHp - (resA.clashedDuel.lastClash?.totalCoreDamageToOpponent ?? 0);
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
      preBHp: syncB.playerHp
    }
  );
  const endReasonTextA = endCheck.reason === "EXHAUSTION" ? endCheck.isDraw ? "Mutual Vessel Exhaustion \u2014 equal HP stalemate." : endCheck.winnerId === pAId ? "Victory \u2014 enemy vessels exhausted or lower HP tiebreak!" : "Vessel Exhausted \u2014 no cards left in hand or slots." : endCheck.reason === "HP_ZERO" ? endCheck.isDraw ? "Draw \u2014 Double KO with equal Palace HP." : endCheck.winnerId === pAId ? "Opponent Palace HP reached 0!" : "Palace HP reached 0." : void 0;
  const endReasonTextB = endCheck.reason === "EXHAUSTION" ? endCheck.isDraw ? "Mutual Vessel Exhaustion \u2014 equal HP stalemate." : endCheck.winnerId === pBId ? "Victory \u2014 enemy vessels exhausted or lower HP tiebreak!" : "Vessel Exhausted \u2014 no cards left in hand or slots." : endCheck.reason === "HP_ZERO" ? endCheck.isDraw ? "Draw \u2014 Double KO with equal Palace HP." : endCheck.winnerId === pBId ? "Opponent Palace HP reached 0!" : "Palace HP reached 0." : void 0;
  resA.nextDuel = {
    ...resA.nextDuel,
    unlimitedTurns: true,
    playerHp: canonicalAHp,
    opponentHp: canonicalBHp,
    phase: endCheck.ended ? "DUEL_END" : "PLANNING",
    winner: endCheck.ended ? endCheck.winnerId === pAId ? "PLAYER" : endCheck.winnerId === pBId ? "OPPONENT" : "DRAW" : null,
    ...endCheck.isDraw ? { coresReward: 0, rpReward: cfg.drawRpDelta ?? 0 } : {},
    ...endReasonTextA ? { defeatReason: endReasonTextA } : {}
  };
  resB.nextDuel = {
    ...resB.nextDuel,
    unlimitedTurns: true,
    playerHp: canonicalBHp,
    opponentHp: canonicalAHp,
    phase: endCheck.ended ? "DUEL_END" : "PLANNING",
    winner: endCheck.ended ? endCheck.winnerId === pBId ? "PLAYER" : endCheck.winnerId === pAId ? "OPPONENT" : "DRAW" : null,
    ...endCheck.isDraw ? { coresReward: 0, rpReward: cfg.drawRpDelta ?? 0 } : {},
    ...endReasonTextB ? { defeatReason: endReasonTextB } : {}
  };
  const nowIso = new Date(nowMs).toISOString();
  const clashStartAt = nowMs;
  meta.clashStartAt = clashStartAt;
  meta.duels_by_player[pAId] = resA.nextDuel;
  meta.duels_by_player[pBId] = resB.nextDuel;
  meta.last_clash_by_player = {
    [pAId]: resA.clashedDuel,
    [pBId]: resB.clashedDuel
  };
  battle.duel_state = resA.nextDuel;
  battle.resolved_state = resA.clashedDuel;
  battle.updated_at = nowIso;
  const activatedA = meta.activatedSkillsThisPhase[pAId] ?? [];
  const activatedB = meta.activatedSkillsThisPhase[pBId] ?? [];
  const outcomeHash = computeOutcomeHash(resA.nextDuel, battle.seed, battle.nonce);
  let settleA = {
    updatedPlayer: clientA,
    coresDelta: 0,
    rpDelta: 0
  };
  let settleB = {
    updatedPlayer: clientB,
    coresDelta: 0,
    rpDelta: 0
  };
  if (endCheck.ended) {
    meta.turnStage = "FINISHED";
    meta.endReason = endCheck.reason;
    meta.activationDeadline = null;
    meta.battleDeclareDeadline = null;
    meta.firstDeadline = null;
    meta.secondDeadline = null;
    battle.status = "FINISHED";
    battle.outcome_hash = outcomeHash;
    battle.used_outcome_hashes.push(outcomeHash);
    settleA = persistEndOfDuelForPlayer(
      db,
      pAId,
      battle.battle_id,
      resA.nextDuel,
      endCheck.winnerId === pAId,
      endCheck.isDraw,
      nowIso
    );
    settleB = persistEndOfDuelForPlayer(
      db,
      pBId,
      battle.battle_id,
      resB.nextDuel,
      endCheck.winnerId === pBId,
      endCheck.isDraw,
      nowIso
    );
  }
  setPvpMeta(battle, meta);
  const supplyUpdates = buildSupplyUpdatesForPlayers(db, [pAId, pBId]);
  const activationMs = Math.max(5e3, (cfg.activationTimerSeconds ?? 20) * 1e3);
  const nextCountdown = endCheck.ended ? nowMs : clashStartAt + WS_CONSTANTS.CLASH_ANIM_MS + activationMs;
  const outbound = [
    {
      targetPlayerId: pAId,
      event: {
        type: "clash_resolved",
        battleId: battle.battle_id,
        phaseNumber: currentPhase,
        turn: resA.clashedDuel.turn,
        clashStartAt,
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
        outcomeHash,
        serverNowMs: nowMs
      }
    },
    {
      targetPlayerId: pBId,
      event: {
        type: "clash_resolved",
        battleId: battle.battle_id,
        phaseNumber: currentPhase,
        turn: resB.clashedDuel.turn,
        clashStartAt,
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
        outcomeHash,
        serverNowMs: nowMs
      }
    }
  ];
  if (endCheck.ended) {
    const finalStats = {
      phaseNumber: currentPhase,
      playerHpById: { [pAId]: canonicalAHp, [pBId]: canonicalBHp },
      graveyardCountById: {
        [pAId]: resA.nextDuel.playerGraveyard.length,
        [pBId]: resB.nextDuel.playerGraveyard.length
      }
    };
    outbound.push(
      {
        targetPlayerId: pAId,
        event: {
          type: "supply_updated",
          battleId: battle.battle_id,
          updates: supplyUpdates
        }
      },
      {
        targetPlayerId: pBId,
        event: {
          type: "supply_updated",
          battleId: battle.battle_id,
          updates: supplyUpdates
        }
      },
      {
        targetPlayerId: pAId,
        event: {
          type: "battle_end",
          battleId: battle.battle_id,
          reason: endCheck.reason,
          winnerId: endCheck.winnerId,
          loserId: endCheck.loserId,
          winner: endCheck.winnerId === pAId ? "PLAYER" : endCheck.winnerId === pBId ? "OPPONENT" : "DRAW",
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
          serverNowMs: nowMs
        }
      },
      {
        targetPlayerId: pBId,
        event: {
          type: "battle_end",
          battleId: battle.battle_id,
          reason: endCheck.reason,
          winnerId: endCheck.winnerId,
          loserId: endCheck.loserId,
          winner: endCheck.winnerId === pBId ? "PLAYER" : endCheck.winnerId === pAId ? "OPPONENT" : "DRAW",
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
          serverNowMs: nowMs
        }
      }
    );
    return { outbound, nextTimer: null, clearTimer: true };
  }
  const nextPhase = transitionToPhaseStart(
    db,
    battle,
    meta,
    currentPhase + 1,
    clashStartAt + WS_CONSTANTS.CLASH_ANIM_MS,
    nowMs
  );
  outbound.push(...nextPhase.outbound);
  return { outbound, nextTimer: nextPhase.timer, clearTimer: false };
}
function transitionActivationToBattleDeclaration(db, battle, meta, nowMs) {
  const cfg = getBattleConfigSnapshot(battle, meta);
  const defaultPairing = getDefaultPairing(cfg);
  const pAId = meta.player_a_id;
  const pBId = meta.player_b_id;
  const duelA = meta.duels_by_player[pAId];
  const duelB = meta.duels_by_player[pBId];
  const frontA = getLivingFrontCount(duelA);
  const frontB = getLivingFrontCount(duelB);
  meta.firstFormation = { ...meta.slots_by_player[pAId] ?? {} };
  meta.firstLockedAt = nowMs;
  if (frontA.frontCount === 0 && frontB.frontCount === 0) {
    meta.pairingByPlayer[pAId] = defaultPairing;
    meta.pairingByPlayer[pBId] = defaultPairing;
    meta.pairingLockedByPlayer[pAId] = true;
    meta.pairingLockedByPlayer[pBId] = true;
    meta.locked_by_player = { [pAId]: true, [pBId]: true };
    return resolveSharedPvpClash(db, battle, meta, nowMs);
  }
  const declareMs = Math.max(4e3, (cfg.battleDeclareTimerSeconds ?? 10) * 1e3);
  const battleDeclareDeadline = nowMs + declareMs;
  meta.turnStage = "BATTLE_DECLARATION";
  meta.battleDeclareDeadline = battleDeclareDeadline;
  meta.secondDeadline = battleDeclareDeadline;
  meta.countdown_ends_at = battleDeclareDeadline;
  const autoLockA = frontA.frontCount === 0;
  const autoLockB = frontB.frontCount === 0;
  meta.pairingByPlayer[pAId] = meta.pairingByPlayer[pAId] ?? defaultPairing;
  meta.pairingByPlayer[pBId] = meta.pairingByPlayer[pBId] ?? defaultPairing;
  meta.pairingLockedByPlayer = {
    [pAId]: autoLockA,
    [pBId]: autoLockB
  };
  meta.locked_by_player = {
    [pAId]: autoLockA,
    [pBId]: autoLockB
  };
  setPvpMeta(battle, meta);
  battle.updated_at = new Date(nowMs).toISOString();
  const basePayload = {
    battleId: battle.battle_id,
    phaseNumber: meta.phaseNumber,
    turnStage: "BATTLE_DECLARATION",
    firstLockedAt: nowMs,
    activationDeadline: meta.activationDeadline,
    battleDeclareDeadline,
    firstDeadline: meta.activationDeadline,
    secondDeadline: battleDeclareDeadline,
    countdownEndsAt: battleDeclareDeadline,
    clashStartAt: meta.clashStartAt ?? null,
    simultaneous: true,
    serverNowMs: nowMs
  };
  const outbound = [
    {
      targetPlayerId: pAId,
      event: {
        type: "phase_start",
        ...basePayload,
        selfLocked: autoLockA,
        opponentLocked: autoLockB,
        frontCount: frontA.frontCount
      }
    },
    {
      targetPlayerId: pBId,
      event: {
        type: "phase_start",
        ...basePayload,
        selfLocked: autoLockB,
        opponentLocked: autoLockA,
        frontCount: frontB.frontCount
      }
    },
    {
      targetPlayerId: pAId,
      event: {
        type: "stage_change",
        ...basePayload,
        selfLocked: autoLockA,
        opponentLocked: autoLockB
      }
    },
    {
      targetPlayerId: pBId,
      event: {
        type: "stage_change",
        ...basePayload,
        selfLocked: autoLockB,
        opponentLocked: autoLockA
      }
    }
  ];
  return {
    outbound,
    nextTimer: {
      battleId: battle.battle_id,
      stage: "BATTLE_DECLARATION",
      deadlineMs: battleDeclareDeadline,
      phaseNumber: meta.phaseNumber
    },
    clearTimer: false
  };
}
function buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs = Date.now()) {
  const meta = getPvpMeta(battle);
  if (meta) {
    const oppId = getOpponentId(meta, playerId);
    const myDuel = meta.duels_by_player[playerId] ?? battle.duel_state;
    const oppSlots = meta.slots_by_player[oppId];
    const oppSummary = getAssignedRoleSummary(oppSlots);
    const slotStateByPlayer = buildSanitizedSlotStateMap(meta);
    const activeDeadline = meta.turnStage === "ACTIVATION" || meta.turnStage === "FIRST_PLAYER_TURN" ? meta.activationDeadline ?? meta.firstDeadline : meta.turnStage === "BATTLE_DECLARATION" || meta.turnStage === "SECOND_PLAYER_TURN" ? meta.battleDeclareDeadline ?? meta.secondDeadline : meta.turnStage === "CLASH_REVEAL" ? meta.clash_reveal_ends_at : meta.countdown_ends_at;
    const oppDisconnected = Boolean(meta.disconnected_at[oppId]);
    const oppRetryAttempt = meta.reconnect_attempt?.[oppId] ?? 0;
    const isPaused = Boolean(meta.paused_by_player);
    const revealOppPairing = battle.status === "FINISHED" || meta.turnStage === "CLASH_ANIM" || meta.turnStage === "FINISHED";
    return {
      type: "state_update",
      battleId: battle.battle_id,
      phase: battle.status === "FINISHED" ? "DUEL_END" : myDuel.phase,
      phaseNumber: meta.phaseNumber,
      turn: myDuel.turn,
      turnStage: battle.status === "FINISHED" ? "FINISHED" : meta.turnStage,
      simultaneous: true,
      firstPlayerId: meta.firstPlayerId,
      firstPlayerName: db.players[meta.firstPlayerId]?.username ?? "Commander",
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
      selfPairing: meta.pairingByPlayer?.[playerId] ?? myDuel.playerPairing ?? "ALIGNED",
      ...revealOppPairing ? { opponentPairing: meta.pairingByPlayer?.[oppId] ?? "ALIGNED" } : {},
      selfMageTarget: meta.mageTargetByPlayer?.[playerId] ?? myDuel.playerMageTarget ?? "ALL",
      selfFrontTargets: meta.frontTargetsByPlayer?.[playerId] ?? myDuel.playerFrontTargets ?? {},
      roundPenaltyHpByPlayer: { ...meta.roundPenaltyHpByPlayer ?? {} },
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
      updatedAt: battle.updated_at
    };
  }
  const cfg = getBattleConfigSnapshot(battle);
  return {
    type: "state_update",
    battleId: battle.battle_id,
    phase: battle.status === "FINISHED" ? "DUEL_END" : battle.duel_state.phase,
    phaseNumber: battle.duel_state.turn,
    turn: battle.duel_state.turn,
    turnStage: battle.status === "FINISHED" ? "FINISHED" : "ACTIVATION",
    simultaneous: false,
    activationDeadline: nowMs + Math.max(5e3, (cfg.activationTimerSeconds ?? 20) * 1e3),
    countdownEndsAt: nowMs + Math.max(5e3, (cfg.activationTimerSeconds ?? 20) * 1e3),
    selfPairing: battle.duel_state.playerPairing ?? "ALIGNED",
    selfMageTarget: battle.duel_state.playerMageTarget ?? "ALL",
    balanceConfigSnapshot: cfg,
    opponentAssignedCount: 0,
    opponentAssignedRoles: [],
    opponentLocked: false,
    opponentDisconnected: false,
    disconnectGraceEndsAt: null,
    duel: sanitizeDuelForClient(battle.duel_state),
    isPvp: false,
    serverNowMs: nowMs,
    updatedAt: battle.updated_at
  };
}
function handleWsTurnTimeout(db, battleId, expectedStage, expectedPhase, nowMs = Date.now()) {
  hydrateDbDefaults(db);
  const battle = db.battles[battleId];
  if (!battle || battle.status === "FINISHED" || battle.status === "CANCELLED") {
    return { ok: true, outbound: [], clearTurnTimerBattleId: battleId };
  }
  const meta = getPvpMeta(battle);
  if (!meta) return { ok: true, outbound: [], clearTurnTimerBattleId: battleId };
  if (expectedStage === "CLASH_REVEAL" && meta.turnStage === "CLASH_REVEAL") {
    const started = transitionToPhaseStart(db, battle, meta, 1, nowMs, nowMs);
    return {
      ok: true,
      battleId,
      outbound: started.outbound,
      scheduleTurnTimer: started.timer
    };
  }
  const stageMatches = meta.turnStage === expectedStage || expectedStage === "FIRST_PLAYER_TURN" && meta.turnStage === "ACTIVATION" || expectedStage === "SECOND_PLAYER_TURN" && meta.turnStage === "BATTLE_DECLARATION";
  if (meta.phaseNumber !== expectedPhase || !stageMatches) {
    return { ok: true, outbound: [] };
  }
  const cfg = getBattleConfigSnapshot(battle, meta);
  const mageSupportOnly = cfg.mageSupportOnly !== false;
  const maxPenaltyCap = Math.max(0, cfg.maxPenaltyHpPerRound ?? 3);
  const stagePenalty = Math.max(0, cfg.timeoutPenaltyHp ?? 3);
  const exemptNoCards = cfg.exemptTimeoutPenaltyIfNoCards !== false;
  if (meta.turnStage === "ACTIVATION" || meta.turnStage === "FIRST_PLAYER_TURN") {
    const outbound = [];
    for (const pid of [meta.player_a_id, meta.player_b_id]) {
      if (meta.activationLockedByPlayer?.[pid]) continue;
      const oppId = getOpponentId(meta, pid);
      const prevSlots = { ...meta.slots_by_player[pid] ?? {} };
      const duel = meta.duels_by_player[pid];
      const applied = applyRequestedFormationSlots(duel, prevSlots);
      const hadPlaceable = hasPlaceableHandCards(applied.nextState, mageSupportOnly);
      if (hadPlaceable) {
        const autoFilled = autoAssignTimeoutFormation(
          applied.nextState,
          battle.seed,
          `${battle.nonce}:auto1:${pid}:${meta.phaseNumber}`
        );
        const nextSlots = {
          WARRIOR: autoFilled.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: autoFilled.playerSlots.SENTINEL?.id ?? null,
          MAGE: autoFilled.playerSlots.MAGE?.id ?? null
        };
        const moveEvents = emitSlotDiffMoves(battle, meta, pid, prevSlots, nextSlots);
        meta.slots_by_player[pid] = nextSlots;
        meta.autoAssignedByPlayer[pid] = true;
        const usedPenalty = meta.roundPenaltyHpByPlayer?.[pid] ?? 0;
        const penaltyAmt = Math.min(stagePenalty, Math.max(0, maxPenaltyCap - usedPenalty));
        const nextHp = Math.max(0, autoFilled.playerHp - penaltyAmt);
        meta.duels_by_player[pid] = {
          ...autoFilled,
          playerHp: nextHp,
          playerRoundPenaltyHp: (meta.roundPenaltyHpByPlayer[pid] ?? 0) + penaltyAmt
        };
        meta.duels_by_player[oppId] = {
          ...meta.duels_by_player[oppId],
          opponentHp: nextHp,
          opponentRoundPenaltyHp: (meta.roundPenaltyHpByPlayer[pid] ?? 0) + penaltyAmt
        };
        meta.roundPenaltyHpByPlayer[pid] = usedPenalty + penaltyAmt;
        outbound.push(...moveEvents);
        const autoEv = {
          type: "turn_timeout_autoassigned",
          battleId,
          phaseNumber: meta.phaseNumber,
          playerId: pid,
          stage: "ACTIVATION",
          assignedCount: getAssignedRoleSummary(nextSlots).opponentAssignedCount,
          penaltyApplied: penaltyAmt,
          serverNowMs: nowMs
        };
        outbound.push({ targetPlayerId: pid, event: autoEv }, { targetPlayerId: oppId, event: autoEv });
        if (penaltyAmt > 0) {
          const penEv = {
            type: "penalty_applied",
            battleId,
            phaseNumber: meta.phaseNumber,
            stage: "ACTIVATION",
            victimId: pid,
            amount: penaltyAmt,
            reason: "Activation stage timeout",
            publicNotice: "Opponent missed stage \u22123 HP",
            selfNotice: `Stage timeout: \u2212${penaltyAmt} Player HP`,
            hpAfter: nextHp,
            serverNowMs: nowMs
          };
          outbound.push({ targetPlayerId: pid, event: penEv }, { targetPlayerId: oppId, event: penEv });
        }
      } else {
        meta.duels_by_player[pid] = applied.nextState;
        if (!exemptNoCards && stagePenalty > 0) {
          const usedPenalty = meta.roundPenaltyHpByPlayer?.[pid] ?? 0;
          const penaltyAmt = Math.min(stagePenalty, Math.max(0, maxPenaltyCap - usedPenalty));
          if (penaltyAmt > 0) {
            const nextHp = Math.max(0, applied.nextState.playerHp - penaltyAmt);
            meta.duels_by_player[pid] = {
              ...applied.nextState,
              playerHp: nextHp,
              playerRoundPenaltyHp: usedPenalty + penaltyAmt
            };
            meta.duels_by_player[oppId] = {
              ...meta.duels_by_player[oppId],
              opponentHp: nextHp,
              opponentRoundPenaltyHp: usedPenalty + penaltyAmt
            };
            meta.roundPenaltyHpByPlayer[pid] = usedPenalty + penaltyAmt;
            const penEv = {
              type: "penalty_applied",
              battleId,
              phaseNumber: meta.phaseNumber,
              stage: "ACTIVATION",
              victimId: pid,
              amount: penaltyAmt,
              reason: "Activation stage timeout",
              publicNotice: "Opponent missed stage \u22123 HP",
              selfNotice: `Stage timeout: \u2212${penaltyAmt} Player HP`,
              hpAfter: nextHp,
              serverNowMs: nowMs
            };
            outbound.push({ targetPlayerId: pid, event: penEv }, { targetPlayerId: oppId, event: penEv });
          }
        }
      }
      meta.activationLockedByPlayer[pid] = true;
      meta.locked_by_player[pid] = true;
    }
    if (meta.duels_by_player[meta.player_a_id].playerHp <= 0 || meta.duels_by_player[meta.player_b_id].playerHp <= 0) {
      const endEvents = settlePenaltyHpZeroEnd(db, battle, meta, nowMs);
      return {
        ok: true,
        battleId,
        outbound: [...outbound, ...endEvents],
        clearTurnTimerBattleId: battleId
      };
    }
    const stage2 = transitionActivationToBattleDeclaration(db, battle, meta, nowMs);
    return {
      ok: true,
      battleId,
      outbound: [...outbound, ...stage2.outbound],
      scheduleTurnTimer: stage2.nextTimer,
      clearTurnTimerBattleId: stage2.clearTimer ? battleId : void 0
    };
  }
  if (meta.turnStage === "BATTLE_DECLARATION" || meta.turnStage === "SECOND_PLAYER_TURN") {
    const outbound = [];
    const defaultPairing = getDefaultPairing(cfg);
    for (const pid of [meta.player_a_id, meta.player_b_id]) {
      if (meta.pairingLockedByPlayer?.[pid]) continue;
      const oppId = getOpponentId(meta, pid);
      const duel = meta.duels_by_player[pid];
      const front = getLivingFrontCount(duel);
      meta.pairingByPlayer[pid] = meta.pairingByPlayer[pid] ?? defaultPairing;
      if (front.frontCount > 0) {
        const usedPenalty = meta.roundPenaltyHpByPlayer?.[pid] ?? 0;
        const penaltyAmt = Math.min(stagePenalty, Math.max(0, maxPenaltyCap - usedPenalty));
        if (penaltyAmt > 0) {
          const nextHp = Math.max(0, duel.playerHp - penaltyAmt);
          meta.duels_by_player[pid] = {
            ...duel,
            playerHp: nextHp,
            playerRoundPenaltyHp: usedPenalty + penaltyAmt
          };
          meta.duels_by_player[oppId] = {
            ...meta.duels_by_player[oppId],
            opponentHp: nextHp,
            opponentRoundPenaltyHp: usedPenalty + penaltyAmt
          };
          meta.roundPenaltyHpByPlayer[pid] = usedPenalty + penaltyAmt;
          const penEv = {
            type: "penalty_applied",
            battleId,
            phaseNumber: meta.phaseNumber,
            stage: "BATTLE_DECLARATION",
            victimId: pid,
            amount: penaltyAmt,
            reason: "Battle Declaration stage timeout",
            publicNotice: "Opponent missed stage \u22123 HP",
            selfNotice: `Stage timeout: \u2212${penaltyAmt} Player HP`,
            hpAfter: nextHp,
            serverNowMs: nowMs
          };
          outbound.push({ targetPlayerId: pid, event: penEv }, { targetPlayerId: oppId, event: penEv });
        }
      }
      meta.pairingLockedByPlayer[pid] = true;
      meta.locked_by_player[pid] = true;
    }
    if (meta.duels_by_player[meta.player_a_id].playerHp <= 0 || meta.duels_by_player[meta.player_b_id].playerHp <= 0) {
      const endEvents = settlePenaltyHpZeroEnd(db, battle, meta, nowMs);
      return {
        ok: true,
        battleId,
        outbound: [...outbound, ...endEvents],
        clearTurnTimerBattleId: battleId
      };
    }
    const resolved = resolveSharedPvpClash(db, battle, meta, nowMs);
    return {
      ok: true,
      battleId,
      outbound: [...outbound, ...resolved.outbound],
      scheduleTurnTimer: resolved.nextTimer,
      clearTurnTimerBattleId: resolved.clearTimer ? battleId : void 0
    };
  }
  return { ok: true, outbound: [] };
}
function settleOpponentDisconnectForfeit(db, battle, meta, winnerId, loserId, nowMs) {
  const nowIso = new Date(nowMs).toISOString();
  const winnerDuel = {
    ...meta.duels_by_player[winnerId],
    phase: "DUEL_END",
    winner: "PLAYER",
    opponentHp: 0,
    defeatReason: "Victory \u2014 opponent failed to reconnect after 5 attempts."
  };
  const loserDuel = {
    ...meta.duels_by_player[loserId],
    phase: "DUEL_END",
    winner: "OPPONENT",
    playerHp: 0,
    defeatReason: "Defeat \u2014 disconnected and failed all 5 reconnect attempts."
  };
  meta.duels_by_player[winnerId] = winnerDuel;
  meta.duels_by_player[loserId] = loserDuel;
  meta.turnStage = "FINISHED";
  meta.endReason = "OPPONENT_DISCONNECTED";
  meta.paused_stage = null;
  meta.paused_remaining_ms = null;
  meta.paused_by_player = null;
  meta.firstDeadline = null;
  meta.secondDeadline = null;
  const outcomeHash = computeOutcomeHash(winnerDuel, battle.seed, battle.nonce);
  battle.status = "FINISHED";
  battle.outcome_hash = outcomeHash;
  battle.used_outcome_hashes.push(outcomeHash);
  battle.updated_at = nowIso;
  setPvpMeta(battle, meta);
  const settleWinner = persistEndOfDuelForPlayer(db, winnerId, battle.battle_id, winnerDuel, true, false, nowIso);
  const settleLoser = persistEndOfDuelForPlayer(db, loserId, battle.battle_id, loserDuel, false, false, nowIso);
  const supplyUpdates = buildSupplyUpdatesForPlayers(db, [loserId]);
  const finalStats = {
    phaseNumber: meta.phaseNumber,
    playerHpById: { [winnerId]: winnerDuel.playerHp, [loserId]: loserDuel.playerHp },
    graveyardCountById: {
      [winnerId]: winnerDuel.playerGraveyard.length,
      [loserId]: loserDuel.playerGraveyard.length
    }
  };
  return [
    {
      targetPlayerId: winnerId,
      event: {
        type: "battle_end",
        battleId: battle.battle_id,
        reason: "OPPONENT_DISCONNECTED",
        winnerId,
        loserId,
        winner: "PLAYER",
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
        message: "Victory \u2014 opponent disconnected and failed all 5 reconnect retries.",
        serverNowMs: nowMs
      }
    },
    {
      targetPlayerId: loserId,
      event: {
        type: "battle_end",
        battleId: battle.battle_id,
        reason: "OPPONENT_DISCONNECTED",
        winnerId,
        loserId,
        winner: "OPPONENT",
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
        message: "Defeat \u2014 you failed to reconnect within 5 retries.",
        serverNowMs: nowMs
      }
    }
  ];
}
function handleWsDisconnectForPlayer(db, playerId, nowMs = Date.now()) {
  hydrateDbDefaults(db);
  const outbound = [];
  const clearTurnTimerBattleIds = [];
  const scheduleReconnectRetries = [];
  if (db.matchmaking_queue?.[playerId] && !db.matchmaking_queue[playerId]?.matched_battle_id) {
    delete db.matchmaking_queue[playerId];
  }
  for (const battle of Object.values(db.battles)) {
    if (battle.status === "FINISHED" || battle.status === "CANCELLED" || battle.status === "FORCE_ENDED") {
      continue;
    }
    const meta = getPvpMeta(battle);
    if (!meta || meta.player_a_id !== playerId && meta.player_b_id !== playerId) continue;
    const oppId = getOpponentId(meta, playerId);
    const cfg = getBattleConfigSnapshot(battle, meta);
    if (cfg.pauseTimerOnReconnect !== false && !meta.paused_by_player && (meta.turnStage === "CLASH_REVEAL" || meta.turnStage === "ACTIVATION" || meta.turnStage === "BATTLE_DECLARATION" || meta.turnStage === "FIRST_PLAYER_TURN" || meta.turnStage === "SECOND_PLAYER_TURN")) {
      const currentDeadline = meta.turnStage === "CLASH_REVEAL" ? meta.clash_reveal_ends_at : meta.turnStage === "ACTIVATION" || meta.turnStage === "FIRST_PLAYER_TURN" ? meta.activationDeadline ?? meta.firstDeadline : meta.battleDeclareDeadline ?? meta.secondDeadline;
      const fallbackRemaining = meta.turnStage === "BATTLE_DECLARATION" || meta.turnStage === "SECOND_PLAYER_TURN" ? Math.max(4e3, (cfg.battleDeclareTimerSeconds ?? 10) * 1e3) : Math.max(5e3, (cfg.activationTimerSeconds ?? 20) * 1e3);
      meta.paused_stage = meta.turnStage;
      meta.paused_remaining_ms = currentDeadline ? Math.max(1e3, currentDeadline - nowMs) : fallbackRemaining;
      meta.paused_by_player = playerId;
      clearTurnTimerBattleIds.push(battle.battle_id);
    }
    const totalGraceMs = WS_CONSTANTS.RECONNECT_BACKOFF_MS.reduce((acc, v) => acc + v, 0);
    const graceEndsAt = nowMs + totalGraceMs;
    const firstRetryDelay = WS_CONSTANTS.RECONNECT_BACKOFF_MS[0];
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
      delayMs: firstRetryDelay
    });
    outbound.push({
      targetPlayerId: oppId,
      event: {
        type: "opponent_disconnected",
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
        message: "Opponent reconnecting\u2026",
        serverNowMs: nowMs
      }
    });
  }
  return { outbound, clearTurnTimerBattleIds, scheduleReconnectRetries };
}
function handleWsReconnectRetryCheck(db, battleId, disconnectedPlayerId, expectedAttempt, nowMs = Date.now()) {
  hydrateDbDefaults(db);
  const battle = db.battles[battleId];
  if (!battle || battle.status === "FINISHED" || battle.status === "CANCELLED") {
    return { ok: true, outbound: [], cancelReconnectRetryBattleId: battleId };
  }
  const meta = getPvpMeta(battle);
  if (!meta) return { ok: true, outbound: [], cancelReconnectRetryBattleId: battleId };
  if (!meta.disconnected_at[disconnectedPlayerId]) {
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
      cancelReconnectRetryBattleId: battleId
    };
  }
  const nextAttempt = expectedAttempt + 1;
  const nextDelay = WS_CONSTANTS.RECONNECT_BACKOFF_MS[nextAttempt - 1] ?? WS_CONSTANTS.RECONNECT_BACKOFF_MS[WS_CONSTANTS.RECONNECT_BACKOFF_MS.length - 1];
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
          type: "opponent_disconnected",
          battleId,
          disconnectedPlayerId,
          reconnectAttempt: nextAttempt,
          maxRetries: WS_CONSTANTS.MAX_RECONNECT_RETRIES,
          nextRetryInMs: nextDelay,
          nextRetryAt,
          paused: true,
          pausedRemainingMs: meta.paused_remaining_ms ?? null,
          graceEndsAt: meta.disconnect_grace_ends_at[disconnectedPlayerId] ?? nextRetryAt,
          message: `Opponent reconnecting\u2026 (${nextAttempt}/${WS_CONSTANTS.MAX_RECONNECT_RETRIES})`,
          serverNowMs: nowMs
        }
      }
    ],
    scheduleReconnectRetry: {
      battleId,
      disconnectedPlayerId,
      attempt: nextAttempt,
      delayMs: nextDelay
    }
  };
}
function handleWsReconnectForPlayer(db, playerId, battleId, nowMs = Date.now()) {
  hydrateDbDefaults(db);
  const outbound = [];
  let scheduleTurnTimer = null;
  const cancelReconnectRetryBattleIds = [];
  const battles = battleId ? db.battles[battleId] ? [db.battles[battleId]] : [] : Object.values(db.battles).filter(
    (b) => b.status !== "FINISHED" && b.status !== "CANCELLED" && b.player_ids.includes(playerId)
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
        let resumedDeadline = null;
        if (meta.paused_by_player === playerId && meta.paused_stage && meta.paused_remaining_ms) {
          resumedDeadline = nowMs + meta.paused_remaining_ms;
          if (meta.paused_stage === "CLASH_REVEAL") {
            meta.clash_reveal_ends_at = resumedDeadline;
            meta.countdown_ends_at = resumedDeadline;
          } else if (meta.paused_stage === "ACTIVATION" || meta.paused_stage === "FIRST_PLAYER_TURN") {
            meta.activationDeadline = resumedDeadline;
            meta.firstDeadline = resumedDeadline;
            meta.countdown_ends_at = resumedDeadline;
          } else if (meta.paused_stage === "BATTLE_DECLARATION" || meta.paused_stage === "SECOND_PLAYER_TURN") {
            meta.battleDeclareDeadline = resumedDeadline;
            meta.secondDeadline = resumedDeadline;
            meta.countdown_ends_at = resumedDeadline;
          }
          scheduleTurnTimer = {
            battleId: battle.battle_id,
            stage: meta.paused_stage,
            deadlineMs: resumedDeadline,
            phaseNumber: meta.phaseNumber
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
            type: "opponent_reconnected",
            battleId: battle.battle_id,
            reconnectedPlayerId: playerId,
            paused: false,
            resumedDeadline,
            countdownEndsAt: resumedDeadline ?? meta.countdown_ends_at,
            message: "Opponent reconnected.",
            serverNowMs: nowMs
          }
        });
        outbound.push({
          targetPlayerId: oppId,
          event: buildWsBattleSnapshotForPlayer(db, battle, oppId, nowMs)
        });
      } else {
        setPvpMeta(battle, meta);
      }
    }
    outbound.push({
      targetPlayerId: playerId,
      event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs)
    });
  }
  return { outbound, scheduleTurnTimer, cancelReconnectRetryBattleIds };
}
function processWsAction(db, playerId, msg, nowMs = Date.now()) {
  hydrateDbDefaults(db);
  const rawAction = String(msg.action ?? "").trim();
  const action = rawAction && rawAction !== "sendAction" ? rawAction : String(msg.type ?? "").trim();
  if (action === "ping") {
    return {
      ok: true,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: "pong",
            t0: typeof msg.t0 === "number" ? msg.t0 : 0,
            serverTs: nowMs
          }
        }
      ]
    };
  }
  const player = db.players[playerId];
  if (!player) {
    return {
      ok: false,
      outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "NOT_FOUND", message: "Player not found." } }],
      error: { code: "NOT_FOUND", message: "Player not found." }
    };
  }
  if (action === "join_queue") {
    pruneStaleQueue(db, nowMs);
    const fromScenario = Boolean(msg.fromScenario);
    const q = db.matchmaking_queue ?? (db.matchmaking_queue = {});
    delete q[playerId];
    const candidates = Object.values(q).filter(
      (other) => other.player_id !== playerId && !other.matched_battle_id && other.mode === "1v1" && Boolean(db.players[other.player_id]) && !db.players[other.player_id]?.banned
    ).sort((a, b) => {
      const dA = getRankTierDistance(player.rank, a.rank);
      const dB = getRankTierDistance(player.rank, b.rank);
      if (dA !== dB) return dA - dB;
      return Date.parse(a.joined_at) - Date.parse(b.joined_at);
    });
    const partner = candidates.find(
      (other) => getRankTierDistance(player.rank, other.rank) <= WS_CONSTANTS.MAX_RANK_BRACKET_DIST
    );
    if (partner) {
      const oppPlayer = db.players[partner.player_id];
      const clashRevealStartAt = nowMs + WS_CONSTANTS.CLASH_REVEAL_SYNC_DELAY_MS;
      const { battle: battle2, meta: meta2, duelA, duelB } = createSharedPvpBattleRecord(
        db,
        playerId,
        partner.player_id,
        fromScenario,
        partner.from_scenario,
        clashRevealStartAt
      );
      const clashRevealDeadline = clashRevealStartAt + WS_CONSTANTS.CLASH_REVEAL_MS;
      meta2.clash_reveal_start_at = clashRevealStartAt;
      meta2.clash_reveal_ends_at = clashRevealDeadline;
      meta2.countdown_ends_at = clashRevealDeadline;
      setPvpMeta(battle2, meta2);
      delete q[partner.player_id];
      const profileA = toOpponentInfo(player);
      const profileB = toOpponentInfo(oppPlayer);
      const advA = computeClashAdvantage(
        { rank: player.rank, wins: player.wins, rp: player.rp },
        { rank: oppPlayer.rank, wins: oppPlayer.wins, rp: oppPlayer.rp }
      );
      const advB = computeClashAdvantage(
        { rank: oppPlayer.rank, wins: oppPlayer.wins, rp: oppPlayer.rp },
        { rank: player.rank, wins: player.wins, rp: player.rp }
      );
      const stakesA = {
        winRp: calculateRpChange({ won: true, playerRank: player.rank, opponentRank: oppPlayer.rank, winStreak: player.streak }).rpDelta,
        lossRp: calculateRpChange({ won: false, playerRank: player.rank, opponentRank: oppPlayer.rank, winStreak: 0 }).rpDelta
      };
      const stakesB = {
        winRp: calculateRpChange({ won: true, playerRank: oppPlayer.rank, opponentRank: player.rank, winStreak: oppPlayer.streak }).rpDelta,
        lossRp: calculateRpChange({ won: false, playerRank: oppPlayer.rank, opponentRank: player.rank, winStreak: 0 }).rpDelta
      };
      const revealStartEvent = {
        type: "clash_reveal_start",
        battleId: battle2.battle_id,
        clashRevealStartAt,
        clashRevealDeadline,
        countdownEndsAt: clashRevealDeadline,
        serverNowMs: nowMs,
        firstPlayerId: meta2.firstPlayerId,
        phaseNumber: 1,
        mode: "1v1"
      };
      return {
        ok: true,
        battleId: battle2.battle_id,
        cancelBotFallbackPlayerIds: [playerId, partner.player_id],
        scheduleTurnTimer: {
          battleId: battle2.battle_id,
          stage: "CLASH_REVEAL",
          deadlineMs: clashRevealDeadline,
          phaseNumber: 1
        },
        outbound: [
          {
            targetPlayerId: playerId,
            event: {
              type: "match_found",
              battleId: battle2.battle_id,
              mode: "1v1",
              seed: battle2.seed,
              nonce: battle2.nonce,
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
              autoMatchedBot: false
            }
          },
          {
            targetPlayerId: partner.player_id,
            event: {
              type: "match_found",
              battleId: battle2.battle_id,
              mode: "1v1",
              seed: battle2.seed,
              nonce: battle2.nonce,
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
              autoMatchedBot: false
            }
          },
          { targetPlayerId: playerId, event: revealStartEvent },
          { targetPlayerId: partner.player_id, event: revealStartEvent }
        ]
      };
    }
    const entry = {
      queue_id: `mq-${crypto7.randomBytes(6).toString("hex")}`,
      player_id: player.player_id,
      telegram_id: player.telegram_id,
      username: player.username,
      rank: player.rank,
      rp: player.rp,
      wins: player.wins,
      losses: player.losses,
      mode: "1v1",
      from_scenario: fromScenario,
      joined_at: new Date(nowMs).toISOString(),
      last_heartbeat: new Date(nowMs).toISOString()
    };
    q[playerId] = entry;
    const suggestedBot = toSuggestedBotInfo(pickRankMatchedBot(db, player.rank));
    const queueDepth = Object.values(q).filter((e) => !e.matched_battle_id && e.mode === "1v1").length;
    return {
      ok: true,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: "queue_joined",
            queueId: entry.queue_id,
            rankBracket: getRankBracket(player.rank),
            waitedMs: 0,
            autoBotFallbackInMs: WS_CONSTANTS.AUTO_BOT_FALLBACK_MS,
            queueDepth,
            suggestedBot
          }
        },
        {
          targetPlayerId: playerId,
          event: {
            type: "queue_status",
            status: "QUEUED",
            queueId: entry.queue_id,
            rankBracket: getRankBracket(player.rank),
            queueDepth,
            autoBotFallbackInMs: WS_CONSTANTS.AUTO_BOT_FALLBACK_MS
          }
        }
      ],
      scheduleBotFallback: {
        playerId,
        delayMs: WS_CONSTANTS.AUTO_BOT_FALLBACK_MS,
        fromScenario
      }
    };
  }
  if (action === "resync") {
    const sinceVer = typeof msg.lastEventVersion === "number" && Number.isFinite(msg.lastEventVersion) ? msg.lastEventVersion : 0;
    const requestedBattleId = typeof msg.battleId === "string" && msg.battleId.trim() ? msg.battleId.trim() : void 0;
    const reconnectRes = handleWsReconnectForPlayer(db, playerId, requestedBattleId, nowMs);
    const clientPlayer = toClientPlayerState(db, playerId);
    const mailList = db.player_mailboxes?.[playerId] ?? [];
    const unreadMailboxCount = mailList.filter((m) => !m.read).length;
    const pendingEvents = (db.realtime_events ?? []).filter((ev) => {
      if (ev.version <= sinceVer) return false;
      if (ev.channel === "GLOBAL") return true;
      if (ev.channel === "PERSONAL") return ev.targetPlayerId === playerId;
      if (ev.channel === "BATTLE") return Boolean(requestedBattleId && ev.battleId === requestedBattleId);
      return false;
    }).slice(-50).map((ev) => ev.event);
    const activeBattle = requestedBattleId && db.battles[requestedBattleId]?.player_ids.includes(playerId) ? db.battles[requestedBattleId] : Object.values(db.battles).find(
      (b) => b.status !== "FINISHED" && b.status !== "CANCELLED" && b.player_ids.includes(playerId)
    );
    const battleSnapshot = activeBattle ? buildWsBattleSnapshotForPlayer(db, activeBattle, playerId, nowMs) : null;
    return {
      ok: true,
      battleId: activeBattle?.battle_id,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: "resync_snapshot",
            eventVersion: db.realtime_version ?? 0,
            player: clientPlayer,
            rank: clientPlayer.rank,
            rp: clientPlayer.rp,
            cores: clientPlayer.cores,
            unreadMailboxCount,
            battleSnapshot,
            pendingEvents,
            serverNowMs: nowMs
          }
        },
        ...reconnectRes.outbound
      ],
      scheduleTurnTimer: reconnectRes.scheduleTurnTimer,
      cancelReconnectRetryBattleId: reconnectRes.cancelReconnectRetryBattleIds[0]
    };
  }
  if (action === "mark_mail_read") {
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
      "PERSONAL",
      { type: "mailbox_push", unreadCount, latestSummary: list[0] ?? null },
      { targetPlayerId: playerId, nowMs }
    );
    return {
      ok: true,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: "mailbox_push",
            unreadCount,
            latestSummary: list[0] ? {
              id: list[0].id,
              category: list[0].category,
              title: list[0].title,
              message: list[0].message,
              created_at: list[0].created_at
            } : null,
            serverNowMs: nowMs
          }
        }
      ]
    };
  }
  if (action === "cancel_queue" || action === "leave") {
    const activeMatchedBattle = Object.values(db.battles).find(
      (b) => b.status !== "FINISHED" && b.status !== "CANCELLED" && b.player_ids.includes(playerId) && getPvpMeta(b)?.turnStage === "CLASH_REVEAL"
    );
    if (activeMatchedBattle) {
      return {
        ok: false,
        outbound: [
          {
            targetPlayerId: playerId,
            event: {
              type: "error",
              code: "CANNOT_CANCEL_MATCHED",
              message: "Match already locked \u2014 you cannot leave during Clash Reveal."
            }
          }
        ],
        error: { code: "CANNOT_CANCEL_MATCHED", message: "Cannot cancel once matched." }
      };
    }
    const q = db.matchmaking_queue ?? {};
    const existed = Boolean(q[playerId]);
    delete q[playerId];
    return {
      ok: true,
      cancelBotFallbackPlayerIds: [playerId],
      outbound: [
        { targetPlayerId: playerId, event: { type: "queue_cancelled", cancelled: existed } },
        { targetPlayerId: playerId, event: { type: "queue_status", status: "IDLE" } }
      ]
    };
  }
  if (action === "bot_fallback") {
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
    const activeScenario = fromScenario ? computeScenarioRuleModifier(getActiveScenarioForPlayer(db, player)) : null;
    const duel = createBattleStateFromPlayer({
      deck: getPlayerCombinedDeck(db, playerId),
      deckSlots: clientPlayer.deckSlots,
      shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
      mode: "1v1",
      playerName: clientPlayer.username,
      playerRank: clientPlayer.rank,
      playerWinStreak: clientPlayer.streak,
      fromScenario,
      customOpponentPool,
      opponentName: matchedBot?.name ?? `@${effectiveRank}Bot`,
      opponentRank: effectiveRank,
      opponentRankLabel: matchedBot ? `${matchedBot.rank}-RANK BOT \xB7 ${matchedBot.difficulty}` : `${effectiveRank}-RANK BOT`,
      activeScenario,
      unlimitedTurns: true,
      maxTurns: 999,
      balanceConfig: db.game_config,
      playerLivingArt: Boolean(clientPlayer.livingCardArt),
      opponentLivingArt: false
    });
    const cfgSnapshot = { ...DEFAULT_GAME_CONFIG, ...db.game_config ?? {} };
    const battleId2 = `btl-bot-${crypto7.randomBytes(8).toString("hex")}`;
    const seed = crypto7.randomBytes(16).toString("hex");
    const nonce = crypto7.randomBytes(8).toString("hex");
    const nowIso = new Date(nowMs).toISOString();
    const countdownEndsAt = nowMs + Math.max(5e3, (cfgSnapshot.activationTimerSeconds ?? 20) * 1e3);
    db.battles[battleId2] = {
      battle_id: battleId2,
      mode: "1v1",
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
      status: "PLANNING",
      created_at: nowIso,
      updated_at: nowIso
    };
    const opponentInfo = toSuggestedBotInfo(matchedBot) ?? {
      type: "BOT",
      name: duel.opponentName,
      rank: duel.opponentRank,
      rp: 100,
      wins: 5,
      losses: 5,
      difficulty: "EASY"
    };
    return {
      ok: true,
      battleId: battleId2,
      cancelBotFallbackPlayerIds: [playerId],
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: "bot_fallback",
            battleId: battleId2,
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
            notice: buildAutoBotFallbackNotice(opponentInfo.name)
          }
        }
      ]
    };
  }
  const battleId = typeof msg.battleId === "string" ? msg.battleId.trim() : "";
  const battle = battleId ? db.battles[battleId] : void 0;
  if (!battle || !battle.player_ids.includes(playerId)) {
    return {
      ok: false,
      outbound: [
        {
          targetPlayerId: playerId,
          event: { type: "error", code: "BATTLE_NOT_FOUND", message: "Active battle not found or unauthorized." }
        }
      ],
      error: { code: "BATTLE_NOT_FOUND", message: "Active battle not found or unauthorized." }
    };
  }
  const meta = getPvpMeta(battle);
  if (action === "match_found_ack" || action === "match_found") {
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
          event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs)
        }
      ]
    };
  }
  if (action === "ready") {
    if (meta && meta.turnStage === "CLASH_REVEAL" && battle.status !== "FINISHED") {
      meta.ready_by_player[playerId] = true;
      const bothReady = Boolean(meta.ready_by_player[meta.player_a_id]) && Boolean(meta.ready_by_player[meta.player_b_id]);
      if (bothReady) {
        const battleStartAt2 = nowMs + WS_CONSTANTS.BATTLE_START_SYNC_DELAY_MS;
        meta.battle_start_at = battleStartAt2;
        const started = transitionToPhaseStart(db, battle, meta, 1, battleStartAt2, nowMs);
        const startEvent = {
          type: "battle_start",
          battleId,
          battleStartAt: battleStartAt2,
          phaseNumber: 1,
          firstPlayerId: meta.firstPlayerId,
          serverNowMs: nowMs
        };
        return {
          ok: true,
          battleId,
          outbound: [
            { targetPlayerId: meta.player_a_id, event: startEvent },
            { targetPlayerId: meta.player_b_id, event: startEvent },
            ...started.outbound
          ],
          scheduleTurnTimer: started.timer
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
              type: "state_update",
              battleId,
              selfReady: true,
              opponentReady: Boolean(meta.ready_by_player[oppId]),
              clashRevealDeadline: meta.clash_reveal_ends_at,
              countdownEndsAt: meta.clash_reveal_ends_at,
              serverNowMs: nowMs
            }
          },
          {
            targetPlayerId: oppId,
            event: {
              type: "state_update",
              battleId,
              selfReady: Boolean(meta.ready_by_player[oppId]),
              opponentReady: true,
              clashRevealDeadline: meta.clash_reveal_ends_at,
              countdownEndsAt: meta.clash_reveal_ends_at,
              serverNowMs: nowMs
            }
          }
        ]
      };
    }
    const battleStartAt = nowMs + WS_CONSTANTS.BATTLE_START_SYNC_DELAY_MS;
    return {
      ok: true,
      battleId,
      outbound: [
        {
          targetPlayerId: playerId,
          event: {
            type: "battle_start",
            battleId,
            battleStartAt,
            phaseNumber: 1,
            serverNowMs: nowMs
          }
        }
      ]
    };
  }
  if (action === "join_battle" || action === "request_snapshot") {
    const reconnectRes = handleWsReconnectForPlayer(db, playerId, battleId, nowMs);
    const outbound = [...reconnectRes.outbound];
    let scheduleTurnTimer = reconnectRes.scheduleTurnTimer;
    if (meta && (msg.enterArena || msg.readyForPhase)) {
      meta.entered_arena_by_player[playerId] = true;
      setPvpMeta(battle, meta);
      const bothEntered = Boolean(meta.entered_arena_by_player[meta.player_a_id]) && Boolean(meta.entered_arena_by_player[meta.player_b_id]);
      if (meta.turnStage === "CLASH_REVEAL" && bothEntered) {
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
      cancelReconnectRetryBattleId: reconnectRes.cancelReconnectRetryBattleIds[0]
    };
  }
  if (action === "start_phase") {
    if (!meta || battle.status === "FINISHED") {
      return { ok: true, battleId, outbound: [] };
    }
    if (meta.turnStage === "CLASH_REVEAL") {
      const started = transitionToPhaseStart(db, battle, meta, meta.phaseNumber || 1, nowMs, nowMs);
      return {
        ok: true,
        battleId,
        outbound: started.outbound,
        scheduleTurnTimer: started.timer
      };
    }
    return {
      ok: true,
      battleId,
      outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }]
    };
  }
  if (action === "reconnect_check" && meta && battle.status !== "FINISHED") {
    const oppId = getOpponentId(meta, playerId);
    const attempt = meta.reconnect_attempt?.[oppId] ?? 0;
    if (meta.disconnected_at[oppId] && attempt > 0) {
      return handleWsReconnectRetryCheck(db, battleId, oppId, attempt, nowMs);
    }
    return {
      ok: true,
      battleId,
      outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }]
    };
  }
  if ((action === "turn_timeout_check" || action === "turn_timeout") && meta && battle.status !== "FINISHED") {
    if (!meta.paused_by_player) {
      if (meta.turnStage === "CLASH_REVEAL" && meta.clash_reveal_ends_at && nowMs >= meta.clash_reveal_ends_at) {
        return handleWsTurnTimeout(db, battleId, "CLASH_REVEAL", meta.phaseNumber, nowMs);
      }
      const actDeadline = meta.activationDeadline ?? meta.firstDeadline;
      if ((meta.turnStage === "ACTIVATION" || meta.turnStage === "FIRST_PLAYER_TURN") && actDeadline && nowMs >= actDeadline) {
        return handleWsTurnTimeout(db, battleId, "ACTIVATION", meta.phaseNumber, nowMs);
      }
      const declDeadline = meta.battleDeclareDeadline ?? meta.secondDeadline;
      if ((meta.turnStage === "BATTLE_DECLARATION" || meta.turnStage === "SECOND_PLAYER_TURN") && declDeadline && nowMs >= declDeadline) {
        return handleWsTurnTimeout(db, battleId, "BATTLE_DECLARATION", meta.phaseNumber, nowMs);
      }
    }
    return {
      ok: true,
      battleId,
      outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }]
    };
  }
  if (action === "claim_forfeit" && meta && battle.status !== "FINISHED") {
    const oppId = getOpponentId(meta, playerId);
    const graceEndsAt = meta.disconnect_grace_ends_at[oppId];
    if (!graceEndsAt || nowMs < graceEndsAt) {
      return {
        ok: false,
        outbound: [
          {
            targetPlayerId: playerId,
            event: { type: "error", code: "GRACE_ACTIVE", message: "Opponent disconnect grace window has not expired yet." }
          }
        ],
        error: { code: "GRACE_ACTIVE", message: "Grace window active." }
      };
    }
    const nowIso = new Date(nowMs).toISOString();
    const myDuel = {
      ...meta.duels_by_player[playerId],
      phase: "DUEL_END",
      winner: "PLAYER",
      opponentHp: 0,
      defeatReason: "Victory by opponent disconnect forfeit."
    };
    const oppDuel = {
      ...meta.duels_by_player[oppId],
      phase: "DUEL_END",
      winner: "OPPONENT",
      playerHp: 0,
      defeatReason: "Forfeited due to disconnect timeout."
    };
    meta.duels_by_player[playerId] = myDuel;
    meta.duels_by_player[oppId] = oppDuel;
    meta.turnStage = "FINISHED";
    meta.endReason = "FORFEIT";
    const outcomeHash = computeOutcomeHash(myDuel, battle.seed, battle.nonce);
    battle.status = "FINISHED";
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
            type: "battle_end",
            battleId,
            reason: "FORFEIT",
            winnerId: playerId,
            loserId: oppId,
            winner: "PLAYER",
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
            serverNowMs: nowMs
          }
        },
        {
          targetPlayerId: oppId,
          event: {
            type: "battle_end",
            battleId,
            reason: "FORFEIT",
            winnerId: playerId,
            loserId: oppId,
            winner: "OPPONENT",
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
            serverNowMs: nowMs
          }
        }
      ]
    };
  }
  if (action === "assign_slots" || action === "assign_slot" || action === "move_slot" || action === "swap_slot" || action === "remove_slot" || action === "select_mage_target") {
    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, "ACTIVATION");
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message }
        };
      }
    }
    const activeDuel = meta ? meta.duels_by_player[playerId] : battle.duel_state;
    const prevSlots = meta ? { ...meta.slots_by_player[playerId] ?? {} } : {
      WARRIOR: activeDuel.playerSlots.WARRIOR?.id ?? null,
      SENTINEL: activeDuel.playerSlots.SENTINEL?.id ?? null,
      MAGE: activeDuel.playerSlots.MAGE?.id ?? null
    };
    if (action === "select_mage_target") {
      const rawTarget = String(msg.mageTarget ?? msg.target ?? "ALL").trim().toUpperCase();
      const target = rawTarget === "FRONT_LEFT" || rawTarget === "WARRIOR" || rawTarget === "LEFT" ? "FRONT_LEFT" : rawTarget === "FRONT_RIGHT" || rawTarget === "SENTINEL" || rawTarget === "RIGHT" ? "FRONT_RIGHT" : "ALL";
      const nextDuel2 = selectMageTargetSlot(activeDuel, target);
      if (meta) {
        meta.mageTargetByPlayer[playerId] = target;
        meta.duels_by_player[playerId] = nextDuel2;
        setPvpMeta(battle, meta);
      } else {
        battle.duel_state = nextDuel2;
      }
      battle.updated_at = new Date(nowMs).toISOString();
      return {
        ok: true,
        battleId,
        outbound: [
          { targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }
        ]
      };
    }
    let nextDuel = activeDuel;
    let mergedSlots = { ...prevSlots };
    if (action === "assign_slot") {
      const normSlot = normalizePalaceSlot(msg.slot);
      if (!normSlot) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "INVALID_SLOT", message: "Valid Palace slot (FRONT_LEFT, FRONT_RIGHT, or MAGE) is required." } }],
          error: { code: "INVALID_SLOT", message: "Invalid slot." }
        };
      }
      const nextCardId = typeof msg.cardId === "string" && msg.cardId.trim().length > 0 ? msg.cardId.trim() : null;
      mergedSlots[normSlot] = nextCardId;
      const ownership = verifySlotsOwnership(db, playerId, activeDuel, mergedSlots);
      if (!ownership.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "ILLEGAL_CARD", message: ownership.error } }],
          error: { code: "ILLEGAL_CARD", message: ownership.error }
        };
      }
      if (nextCardId) {
        const tried = tryAssignCardToRole(activeDuel, nextCardId, normSlot);
        if (!tried.ok) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: player.telegram_id,
              ip: "ws",
              device_fingerprint: "ws",
              event_type: "ANTI_CHEAT_ILLEGAL_PALACE_SLOT",
              severity: "MEDIUM",
              details: `${normSlot} rejected ${nextCardId} in ${battleId}: ${tried.error ?? "illegal slot"}`
            })
          );
          const code = tried.error === "Mage chamber: Support only" ? "ILLEGAL_SLOT" : "ILLEGAL_CARD";
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code, message: tried.error ?? "Illegal placement." } }],
            error: { code, message: tried.error ?? "Illegal placement." }
          };
        }
        nextDuel = tried.state;
        mergedSlots = {
          WARRIOR: nextDuel.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: nextDuel.playerSlots.SENTINEL?.id ?? null,
          MAGE: nextDuel.playerSlots.MAGE?.id ?? null
        };
      } else {
        const applied = applyRequestedFormationSlots(activeDuel, mergedSlots);
        nextDuel = applied.nextState;
      }
    } else if (action === "move_slot" || action === "swap_slot") {
      const swapTargetRole = normalizePalaceSlot(msg.slot);
      const handSwapId = typeof msg.handCardId === "string" && msg.handCardId.trim().length > 0 ? msg.handCardId.trim() : null;
      if (action === "swap_slot" && swapTargetRole && handSwapId) {
        const ownership = verifySlotsOwnership(db, playerId, activeDuel, { [swapTargetRole]: handSwapId });
        if (!ownership.ok) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "ILLEGAL_CARD", message: ownership.error } }],
            error: { code: "ILLEGAL_CARD", message: ownership.error }
          };
        }
        const tried = tryAssignCardToRole(activeDuel, handSwapId, swapTargetRole);
        if (!tried.ok) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: player.telegram_id,
              ip: "ws",
              device_fingerprint: "ws",
              event_type: "ANTI_CHEAT_ILLEGAL_PALACE_SLOT",
              severity: "MEDIUM",
              details: `swap_slot ${swapTargetRole} rejected ${handSwapId} in ${battleId}: ${tried.error ?? "illegal slot"}`
            })
          );
          const code = tried.error === "Mage chamber: Support only" ? "ILLEGAL_SLOT" : "ILLEGAL_CARD";
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code, message: tried.error ?? "Illegal swap." } }],
            error: { code, message: tried.error ?? "Illegal swap." }
          };
        }
        nextDuel = tried.state;
        mergedSlots = {
          WARRIOR: nextDuel.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: nextDuel.playerSlots.SENTINEL?.id ?? null,
          MAGE: nextDuel.playerSlots.MAGE?.id ?? null
        };
      } else {
        const fromSlot = normalizePalaceSlot(msg.fromSlot);
        const toSlot = normalizePalaceSlot(msg.toSlot);
        if (!fromSlot || !toSlot || fromSlot === toSlot) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "INVALID_SLOT", message: "Valid fromSlot and toSlot are required." } }],
            error: { code: "INVALID_SLOT", message: "Invalid move slots." }
          };
        }
        if (action === "move_slot" && !prevSlots[fromSlot]) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "EMPTY_SLOT", message: "No card in source slot to move." } }],
            error: { code: "EMPTY_SLOT", message: "Empty source slot." }
          };
        }
        const swapped = swapBoardSlots(activeDuel, fromSlot, toSlot);
        if (!swapped.ok) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: player.telegram_id,
              ip: "ws",
              device_fingerprint: "ws",
              event_type: "ANTI_CHEAT_ILLEGAL_PALACE_SLOT",
              severity: "MEDIUM",
              details: `swap ${fromSlot}<->${toSlot} rejected in ${battleId}: ${swapped.error ?? "illegal"}`
            })
          );
          const code = swapped.error === "Mage chamber: Support only" ? "ILLEGAL_SLOT" : "INVALID_SLOT";
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code, message: swapped.error ?? "Illegal slot swap." } }],
            error: { code, message: swapped.error ?? "Illegal slot swap." }
          };
        }
        nextDuel = swapped.state;
        mergedSlots = {
          WARRIOR: nextDuel.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: nextDuel.playerSlots.SENTINEL?.id ?? null,
          MAGE: nextDuel.playerSlots.MAGE?.id ?? null
        };
      }
    } else if (action === "remove_slot") {
      const normSlot = normalizePalaceSlot(msg.slot);
      if (!normSlot) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "INVALID_SLOT", message: "Valid slot is required." } }],
          error: { code: "INVALID_SLOT", message: "Invalid slot." }
        };
      }
      mergedSlots[normSlot] = null;
      const applied = applyRequestedFormationSlots(activeDuel, mergedSlots);
      if (applied.error) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "ILLEGAL_SLOT", message: applied.error } }],
          error: { code: "ILLEGAL_SLOT", message: applied.error }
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
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "ILLEGAL_CARD", message: ownership.error } }],
          error: { code: "ILLEGAL_CARD", message: ownership.error }
        };
      }
      const applied = applyRequestedFormationSlots(activeDuel, mergedSlots);
      if (applied.error) {
        db.anticheat_logs.push(
          createAntiCheatLog({
            player_id: playerId,
            telegram_id: player.telegram_id,
            ip: "ws",
            device_fingerprint: "ws",
            event_type: "ANTI_CHEAT_ILLEGAL_PALACE_SLOT",
            severity: "MEDIUM",
            details: `assign_slots rejected in ${battleId}: ${applied.error}`
          })
        );
        const code = applied.error === "Mage chamber: Support only" ? "ILLEGAL_SLOT" : "ILLEGAL_CARD";
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code, message: applied.error } }],
          error: { code, message: applied.error }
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
            event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs)
          },
          {
            targetPlayerId: oppId,
            event: {
              type: "state_update",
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
              updatedAt: battle.updated_at
            }
          }
        ]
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
          event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs)
        }
      ]
    };
  }
  if (action === "declare_pairing") {
    const rawPairing = String(msg.pairing ?? "ALIGNED").trim().toUpperCase();
    const validPairings = /* @__PURE__ */ new Set(["ALIGNED", "SWAPPED", "SINGLE_LEFT", "SINGLE_RIGHT"]);
    if (!validPairings.has(rawPairing)) {
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "INVALID_PAIRING", message: "Invalid Palace pairing declaration." } }],
        error: { code: "INVALID_PAIRING", message: "Invalid pairing declaration." }
      };
    }
    const pairing = rawPairing;
    const normFrontTargets = {};
    if (msg.frontTargets && typeof msg.frontTargets === "object") {
      for (const [k, v] of Object.entries(msg.frontTargets)) {
        const nk = normalizePalaceSlot(k);
        const nv = normalizePalaceSlot(v);
        if ((nk === "WARRIOR" || nk === "SENTINEL") && (nv === "WARRIOR" || nv === "SENTINEL")) {
          normFrontTargets[nk] = nv;
        }
      }
    }
    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, "BATTLE_DECLARATION");
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message }
        };
      }
      const myDuel = meta.duels_by_player[playerId];
      const updatedDuel = declarePlayerPairing(
        {
          ...myDuel,
          ...Object.keys(normFrontTargets).length > 0 ? { playerFrontTargets: normFrontTargets } : {}
        },
        pairing
      );
      meta.pairingByPlayer[playerId] = pairing;
      if (Object.keys(normFrontTargets).length > 0) {
        meta.frontTargetsByPlayer[playerId] = normFrontTargets;
      }
      meta.duels_by_player[playerId] = updatedDuel;
      if (msg.lock === true) {
        meta.pairingLockedByPlayer[playerId] = true;
        meta.locked_by_player[playerId] = true;
        const bothLocked = Boolean(meta.pairingLockedByPlayer[meta.player_a_id]) && Boolean(meta.pairingLockedByPlayer[meta.player_b_id]);
        if (bothLocked) {
          const resolved = resolveSharedPvpClash(db, battle, meta, nowMs);
          return {
            ok: true,
            battleId,
            outbound: resolved.outbound,
            scheduleTurnTimer: resolved.nextTimer,
            clearTurnTimerBattleId: resolved.clearTimer ? battleId : void 0
          };
        }
      }
      setPvpMeta(battle, meta);
      battle.updated_at = new Date(nowMs).toISOString();
      const oppId = getOpponentId(meta, playerId);
      const outbound = [
        { targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }
      ];
      if (msg.lock === true) {
        outbound.push(
          {
            targetPlayerId: playerId,
            event: {
              type: "pairing_locked",
              battleId,
              phaseNumber: meta.phaseNumber,
              playerId,
              selfPairingLocked: true,
              opponentPairingLocked: Boolean(meta.pairingLockedByPlayer[oppId]),
              serverNowMs: nowMs
            }
          },
          {
            targetPlayerId: oppId,
            event: {
              type: "pairing_locked",
              battleId,
              phaseNumber: meta.phaseNumber,
              playerId,
              selfPairingLocked: Boolean(meta.pairingLockedByPlayer[oppId]),
              opponentPairingLocked: true,
              publicNotice: "Opponent locked pairing",
              serverNowMs: nowMs
            }
          }
        );
      }
      return { ok: true, battleId, outbound };
    }
    battle.duel_state = declarePlayerPairing(
      {
        ...battle.duel_state,
        ...Object.keys(normFrontTargets).length > 0 ? { playerFrontTargets: normFrontTargets } : {}
      },
      pairing
    );
    battle.updated_at = new Date(nowMs).toISOString();
    return {
      ok: true,
      battleId,
      outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }]
    };
  }
  if (action === "select_skill") {
    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, "ACTIVATION");
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message }
        };
      }
      const skillId = typeof msg.skillId === "string" ? msg.skillId.trim() : "";
      const clientPlayer = toClientPlayerState(db, playerId);
      if (!skillId || !(clientPlayer.equippedSkillIds ?? []).includes(skillId)) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "SKILL_INVALID", message: "Skill not equipped." } }],
          error: { code: "SKILL_INVALID", message: "Skill not equipped." }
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
              type: "opponent_move",
              battleId,
              playerId,
              action: "skill_select",
              slot: normTarget ?? null,
              cardInstanceIdHidden: true,
              cardBackId: null,
              skillId: "hidden",
              target: normTarget ?? null,
              seq,
              occupiedCount: countOccupiedSlots(meta.slotStateByPlayer[playerId])
            }
          }
        ]
      };
    }
    return { ok: true, battleId, outbound: [] };
  }
  if (action === "phase2_swap" || action === "phase2_tribute" || action === "phase2_hold") {
    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, "ACTIVATION");
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message }
        };
      }
    }
    const activeDuel = meta ? meta.duels_by_player[playerId] : battle.duel_state;
    let nextDuel = activeDuel;
    if (action === "phase2_swap") {
      const reserveCardId = String(msg.reserveCardId ?? "");
      const handCardId = String(msg.handCardId ?? "");
      const swapRes = applyFlexCardSwap(activeDuel, { reserveCardId, handCardId });
      if (swapRes.error) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "FLEX_INVALID", message: swapRes.error } }],
          error: { code: "FLEX_INVALID", message: swapRes.error }
        };
      }
      nextDuel = swapRes.nextState;
    } else if (action === "phase2_tribute") {
      const reserveCardId = String(msg.reserveCardId ?? "");
      const tribRes = applyFlexCardTribute(activeDuel, { reserveCardId });
      if (tribRes.error) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "FLEX_INVALID", message: tribRes.error } }],
          error: { code: "FLEX_INVALID", message: tribRes.error }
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
          event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs)
        }
      ]
    };
  }
  if (action === "use_skill" || action === "activate_skill") {
    if (meta) {
      const turnGate = assertTurnWindowForPlayer(meta, playerId, "ACTIVATION");
      if (!turnGate.ok) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: turnGate.code, message: turnGate.message } }],
          error: { code: turnGate.code, message: turnGate.message }
        };
      }
    }
    const skillId = String(msg.skillId ?? "");
    const clientPlayer = toClientPlayerState(db, playerId);
    const skill = (clientPlayer.dynamicSkills ?? []).find((s) => s.skill_id === skillId);
    if (!skill || !(clientPlayer.equippedSkillIds ?? []).includes(skillId)) {
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "SKILL_INVALID", message: "Skill not equipped." } }],
        error: { code: "SKILL_INVALID", message: "Skill not equipped." }
      };
    }
    const normPlayerSlot = normalizePalaceSlot(msg.playerSlotRole) ?? void 0;
    const normEnemySlot = normalizePalaceSlot(msg.enemySlotRole) ?? void 0;
    const activeDuel = meta ? meta.duels_by_player[playerId] : battle.duel_state;
    const activated = activateSkillInDuel(activeDuel, {
      skill,
      friendlyCardIds: Array.isArray(msg.friendlyCardIds) ? msg.friendlyCardIds : void 0,
      playerSlotRole: normPlayerSlot,
      enemySlotRole: normEnemySlot,
      enemyCardId: typeof msg.enemyCardId === "string" ? msg.enemyCardId : void 0,
      nerfStat: msg.nerfStat,
      nowMs,
      cooldownReadyAtMs: clientPlayer.skillCooldowns?.[skillId] ?? 0
    });
    if (!activated.ok) {
      const errMsg = activated.error ?? "Skill rejected.";
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "SKILL_REJECTED", message: errMsg } }],
        error: { code: "SKILL_REJECTED", message: errMsg }
      };
    }
    if (typeof activated.cooldownUntilMs === "number") {
      player.skill_cooldowns = { ...player.skill_cooldowns ?? {}, [skillId]: activated.cooldownUntilMs };
    }
    const outbound = [];
    if (meta) {
      meta.duels_by_player[playerId] = activated.nextDuel;
      if (activated.activation) {
        (meta.activatedSkillsThisPhase[playerId] ??= []).push(activated.activation);
      }
      (meta.pendingSkills[playerId] ??= []).push({
        skillId,
        target: normPlayerSlot ?? normEnemySlot ?? void 0,
        playerSlotRole: normPlayerSlot,
        enemySlotRole: normEnemySlot,
        friendlyCardIds: Array.isArray(msg.friendlyCardIds) ? msg.friendlyCardIds : void 0,
        enemyCardId: typeof msg.enemyCardId === "string" ? msg.enemyCardId : void 0,
        nerfStat: msg.nerfStat,
        activatedAt: nowMs
      });
      const seq = nextMoveSeq(meta, playerId);
      const oppId = getOpponentId(meta, playerId);
      const targetSlot = normPlayerSlot ?? normEnemySlot ?? null;
      outbound.push({
        targetPlayerId: oppId,
        event: {
          type: "opponent_move",
          battleId,
          playerId,
          action: "skill_select",
          slot: targetSlot,
          cardInstanceIdHidden: true,
          cardBackId: null,
          skillId: "hidden",
          target: targetSlot,
          seq,
          occupiedCount: countOccupiedSlots(meta.slotStateByPlayer[playerId])
        }
      });
      setPvpMeta(battle, meta);
    } else {
      battle.duel_state = activated.nextDuel;
    }
    battle.updated_at = new Date(nowMs).toISOString();
    outbound.push({
      targetPlayerId: playerId,
      event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs)
    });
    return {
      ok: true,
      battleId,
      outbound
    };
  }
  if (action === "end_phase" || action === "end_turn" || action === "end_phase_activation" || action === "end_phase_battle") {
    if (battle.status === "FINISHED") {
      return {
        ok: true,
        battleId,
        outbound: [
          {
            targetPlayerId: playerId,
            event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs)
          }
        ]
      };
    }
    if (meta) {
      const isActivationStage = meta.turnStage === "ACTIVATION" || meta.turnStage === "FIRST_PLAYER_TURN";
      const isBattleDeclStage = meta.turnStage === "BATTLE_DECLARATION" || meta.turnStage === "SECOND_PLAYER_TURN";
      if (action === "end_phase_activation" && isBattleDeclStage) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "WRONG_STAGE", message: "Activation already ended \u2014 currently in Battle Declaration." } }],
          error: { code: "WRONG_STAGE", message: "Wrong stage." }
        };
      }
      if (action === "end_phase_battle" && isActivationStage) {
        return {
          ok: false,
          outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "WRONG_STAGE", message: "Lock Activation first before locking Battle Declaration." } }],
          error: { code: "WRONG_STAGE", message: "Wrong stage." }
        };
      }
      if (isActivationStage) {
        if (meta.activationLockedByPlayer?.[playerId]) {
          return {
            ok: true,
            battleId,
            outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }]
          };
        }
        const turnGate = assertTurnWindowForPlayer(meta, playerId, "ACTIVATION");
        if (!turnGate.ok) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code: turnGate.code, message: turnGate.message } }],
            error: { code: turnGate.code, message: turnGate.message }
          };
        }
        const prevSlots = { ...meta.slots_by_player[playerId] ?? {} };
        const requestedSlots2 = sanitizeSlotsMap(msg.slots);
        const mergedSlots = {
          ...prevSlots,
          ...requestedSlots2
        };
        const activeDuel = meta.duels_by_player[playerId];
        const ownership2 = verifySlotsOwnership(db, playerId, activeDuel, mergedSlots);
        if (!ownership2.ok) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "ILLEGAL_CARD", message: ownership2.error } }],
            error: { code: "ILLEGAL_CARD", message: ownership2.error }
          };
        }
        const applied = applyRequestedFormationSlots(activeDuel, mergedSlots);
        if (applied.error) {
          const code = applied.error === "Mage chamber: Support only" ? "ILLEGAL_SLOT" : "ILLEGAL_CARD";
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code, message: applied.error } }],
            error: { code, message: applied.error }
          };
        }
        const moveEvents = emitSlotDiffMoves(battle, meta, playerId, prevSlots, mergedSlots);
        meta.slots_by_player[playerId] = mergedSlots;
        let nextDuel = applied.nextState;
        if (msg.mageTarget === "FRONT_LEFT" || msg.mageTarget === "FRONT_RIGHT" || msg.mageTarget === "ALL") {
          meta.mageTargetByPlayer[playerId] = msg.mageTarget;
          nextDuel = selectMageTargetSlot(nextDuel, msg.mageTarget);
        }
        meta.duels_by_player[playerId] = nextDuel;
        meta.activationLockedByPlayer[playerId] = true;
        meta.locked_by_player[playerId] = true;
        const bothLocked = Boolean(meta.activationLockedByPlayer[meta.player_a_id]) && Boolean(meta.activationLockedByPlayer[meta.player_b_id]);
        if (bothLocked) {
          const stage2 = transitionActivationToBattleDeclaration(db, battle, meta, nowMs);
          return {
            ok: true,
            battleId,
            outbound: [...moveEvents, ...stage2.outbound],
            scheduleTurnTimer: stage2.nextTimer,
            clearTurnTimerBattleId: stage2.clearTimer ? battleId : void 0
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
                type: "activation_locked",
                battleId,
                phaseNumber: meta.phaseNumber,
                playerId,
                selfActivationLocked: true,
                opponentActivationLocked: Boolean(meta.activationLockedByPlayer[oppId]),
                serverNowMs: nowMs
              }
            },
            {
              targetPlayerId: oppId,
              event: {
                type: "activation_locked",
                battleId,
                phaseNumber: meta.phaseNumber,
                playerId,
                selfActivationLocked: Boolean(meta.activationLockedByPlayer[oppId]),
                opponentActivationLocked: true,
                publicNotice: "Opponent locked Activation",
                serverNowMs: nowMs
              }
            },
            { targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) },
            { targetPlayerId: oppId, event: buildWsBattleSnapshotForPlayer(db, battle, oppId, nowMs) }
          ]
        };
      }
      if (isBattleDeclStage) {
        if (meta.pairingLockedByPlayer?.[playerId]) {
          return {
            ok: true,
            battleId,
            outbound: [{ targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) }]
          };
        }
        const turnGate = assertTurnWindowForPlayer(meta, playerId, "BATTLE_DECLARATION");
        if (!turnGate.ok) {
          return {
            ok: false,
            outbound: [{ targetPlayerId: playerId, event: { type: "error", code: turnGate.code, message: turnGate.message } }],
            error: { code: turnGate.code, message: turnGate.message }
          };
        }
        if (typeof msg.pairing === "string" && msg.pairing.trim()) {
          const rawP = msg.pairing.trim().toUpperCase();
          if (rawP === "ALIGNED" || rawP === "SWAPPED" || rawP === "SINGLE_LEFT" || rawP === "SINGLE_RIGHT") {
            meta.pairingByPlayer[playerId] = rawP;
            meta.duels_by_player[playerId] = declarePlayerPairing(meta.duels_by_player[playerId], rawP);
          }
        }
        if (msg.frontTargets && typeof msg.frontTargets === "object") {
          const normTargets2 = {};
          for (const [k, v] of Object.entries(msg.frontTargets)) {
            const nk = normalizePalaceSlot(k);
            const nv = normalizePalaceSlot(v);
            if ((nk === "WARRIOR" || nk === "SENTINEL") && (nv === "WARRIOR" || nv === "SENTINEL")) {
              normTargets2[nk] = nv;
            }
          }
          if (Object.keys(normTargets2).length > 0) {
            meta.frontTargetsByPlayer[playerId] = normTargets2;
            meta.duels_by_player[playerId] = {
              ...meta.duels_by_player[playerId],
              playerFrontTargets: normTargets2
            };
          }
        }
        meta.pairingLockedByPlayer[playerId] = true;
        meta.locked_by_player[playerId] = true;
        meta.secondFormation = { ...meta.slots_by_player[playerId] ?? {} };
        const bothLocked = Boolean(meta.pairingLockedByPlayer[meta.player_a_id]) && Boolean(meta.pairingLockedByPlayer[meta.player_b_id]);
        if (bothLocked) {
          const resolved = resolveSharedPvpClash(db, battle, meta, nowMs);
          return {
            ok: true,
            battleId,
            outbound: resolved.outbound,
            scheduleTurnTimer: resolved.nextTimer,
            clearTurnTimerBattleId: resolved.clearTimer ? battleId : void 0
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
                type: "pairing_locked",
                battleId,
                phaseNumber: meta.phaseNumber,
                playerId,
                selfPairingLocked: true,
                opponentPairingLocked: Boolean(meta.pairingLockedByPlayer[oppId]),
                serverNowMs: nowMs
              }
            },
            {
              targetPlayerId: oppId,
              event: {
                type: "pairing_locked",
                battleId,
                phaseNumber: meta.phaseNumber,
                playerId,
                selfPairingLocked: Boolean(meta.pairingLockedByPlayer[oppId]),
                opponentPairingLocked: true,
                publicNotice: "Opponent locked pairing",
                serverNowMs: nowMs
              }
            },
            { targetPlayerId: playerId, event: buildWsBattleSnapshotForPlayer(db, battle, playerId, nowMs) },
            { targetPlayerId: oppId, event: buildWsBattleSnapshotForPlayer(db, battle, oppId, nowMs) }
          ]
        };
      }
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "BATTLE_NOT_ACCEPTING_MOVES", message: "Battle stage is not currently open." } }],
        error: { code: "BATTLE_NOT_ACCEPTING_MOVES", message: "Invalid battle stage." }
      };
    }
    const requestedSlots = sanitizeSlotsMap(msg.slots);
    const ownership = verifySlotsOwnership(db, playerId, battle.duel_state, requestedSlots);
    if (!ownership.ok) {
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: "error", code: "ILLEGAL_CARD", message: ownership.error } }],
        error: { code: "ILLEGAL_CARD", message: ownership.error }
      };
    }
    const rawPairing = typeof msg.pairing === "string" ? msg.pairing.trim().toUpperCase() : void 0;
    const pairing = rawPairing === "ALIGNED" || rawPairing === "SWAPPED" || rawPairing === "SINGLE_LEFT" || rawPairing === "SINGLE_RIGHT" ? rawPairing : void 0;
    const normTargets = {};
    if (msg.frontTargets && typeof msg.frontTargets === "object") {
      for (const [k, v] of Object.entries(msg.frontTargets)) {
        const nk = normalizePalaceSlot(k);
        const nv = normalizePalaceSlot(v);
        if ((nk === "WARRIOR" || nk === "SENTINEL") && (nv === "WARRIOR" || nv === "SENTINEL")) {
          normTargets[nk] = nv;
        }
      }
    }
    const clientPlayer = toClientPlayerState(db, playerId);
    const sim = simulateDeterministicTurn(
      { ...battle.duel_state, unlimitedTurns: true },
      {
        seed: battle.seed,
        nonce: battle.nonce,
        slots: requestedSlots,
        pairing,
        mageTarget: msg.mageTarget,
        frontTargets: Object.keys(normTargets).length > 0 ? normTargets : void 0,
        allowAutoFill: Boolean(msg.timeoutAutoAssign),
        shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
        sovereignsEchoEquipped: hasSovereignsEchoEquipped(clientPlayer),
        effectRegistry: clientPlayer.dynamicEffects
      }
    );
    if (sim.error) {
      const code = sim.error === "Mage chamber: Support only" ? "ILLEGAL_SLOT" : "TURN_ERROR";
      return {
        ok: false,
        outbound: [{ targetPlayerId: playerId, event: { type: "error", code, message: sim.error } }],
        error: { code, message: sim.error }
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
    const ended = sim.finalState.phase === "DUEL_END";
    const endReason = ended ? sim.finalState.playerHp <= 0 || sim.finalState.opponentHp <= 0 ? "HP_ZERO" : "EXHAUSTION" : null;
    if (ended) {
      battle.status = "FINISHED";
      battle.outcome_hash = outcomeHash;
      battle.used_outcome_hashes.push(outcomeHash);
      const won = sim.finalState.winner === "PLAYER";
      const isDraw = sim.finalState.winner === "DRAW";
      const settled = persistEndOfDuelForPlayer(db, playerId, battleId, sim.finalState, won, isDraw, nowIso);
      updatedPlayer = settled.updatedPlayer;
      rpDelta = settled.rpDelta;
      coresDelta = settled.coresDelta;
    }
    const cfg = getBattleConfigSnapshot(battle);
    const actMs = Math.max(5e3, (cfg.activationTimerSeconds ?? 20) * 1e3);
    const nextCountdown = ended ? nowMs : nowMs + WS_CONSTANTS.CLASH_ANIM_MS + actMs;
    const supplyUpdates = buildSupplyUpdatesForPlayers(db, [playerId]);
    const outbound = [
      {
        targetPlayerId: playerId,
        event: {
          type: "clash_resolved",
          battleId,
          phaseNumber: sim.clashedState.turn,
          turn: sim.clashedState.turn,
          clashStartAt: nowMs,
          clashedDuel: sim.clashedState,
          nextDuel: sanitizeDuelForClient(sim.finalState),
          revealedPlayerPairing: sim.clashedState.playerPairing ?? "ALIGNED",
          revealedOpponentPairing: sim.clashedState.opponentPairing ?? "ALIGNED",
          player: updatedPlayer,
          activationDeadline: ended ? null : nextCountdown,
          countdownEndsAt: nextCountdown,
          rewardsBlocked: false,
          supplyUpdates,
          battleEnded: ended,
          endReason,
          outcomeHash,
          serverNowMs: nowMs
        }
      }
    ];
    if (ended) {
      outbound.push({
        targetPlayerId: playerId,
        event: {
          type: "battle_end",
          battleId,
          reason: endReason,
          winner: sim.finalState.winner ?? "DRAW",
          isDraw: sim.finalState.winner === "DRAW",
          phaseNumber: sim.clashedState.turn,
          rpDelta,
          coresDelta,
          supplyUpdates,
          graveyardPlayer: sim.finalState.playerGraveyard,
          graveyardOpponent: sim.finalState.opponentGraveyard,
          outcomeHash,
          nextDuel: sim.finalState,
          player: updatedPlayer,
          serverNowMs: nowMs
        }
      });
    }
    return { ok: true, battleId, outbound };
  }
  return {
    ok: false,
    outbound: [
      { targetPlayerId: playerId, event: { type: "error", code: "UNKNOWN_ACTION", message: `Unknown WS action '${action}'.` } }
    ],
    error: { code: "UNKNOWN_ACTION", message: `Unknown WS action '${action}'.` }
  };
}
export {
  ACTIVE_HAND_LIMIT,
  AI_RANK_PROFILES,
  DEFAULT_DYNAMIC_SKILLS,
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_GAME_CONFIG,
  DEFAULT_PACK_CONFIG,
  EFFECT_TEMPLATES,
  INITIAL_DECK,
  INITIAL_PLAYER_STATE,
  PACK_CARD_POOL,
  RANK_TIERS,
  ROLE_SLOTS,
  ServerStore,
  WS_CONSTANTS,
  activateSkillInDuel,
  adminAdjustPlayerResources,
  adminAscendPlayer,
  adminBanPlayer,
  adminCreateBot,
  adminCreateCard,
  adminCreateEffect,
  adminCreateSkill,
  adminDeleteAllBots,
  adminDeleteAllCards,
  adminDeleteAllEffects,
  adminDeleteAllScenarios,
  adminDeleteAllSkills,
  adminDeleteAllStoreItems,
  adminDeleteBot,
  adminDeleteCard,
  adminDeleteEffect,
  adminDeleteScenario,
  adminDeleteSkill,
  adminDeleteStoreItem,
  adminEditBot,
  adminEditCard,
  adminEditEffect,
  adminEditSkill,
  adminFlagPlayer,
  adminForceEndBattle,
  adminGetAntiCheatLogsPage,
  adminGetAuditLogsPage,
  adminGetBotsPage,
  adminGetCardInstances,
  adminGetCardsPage,
  adminGetEffectsPage,
  adminGetPlayersPage,
  adminGetSkillsPage,
  adminGetStoreItems,
  adminGiftPlayer,
  adminGiftSkillToPlayer,
  adminGiftStoreItem,
  adminListActiveBattles,
  adminResetDatabase,
  adminResetLeaderboard,
  adminResetPlayerSeasonRank,
  adminResetSeason,
  adminSetStorePrice,
  adminToggleScenario,
  adminToggleSkill,
  adminToggleStoreItem,
  adminUnbanPlayer,
  adminUpdateGameConfig,
  adminUpdatePackConfig,
  adminUpdateSeason,
  adminUpsertScenario,
  adminUpsertStoreItem,
  adminWipePlayer,
  advanceAfterClash,
  appendAdminAuditLog,
  appendLedgerEntry,
  appendRealtimeEvent,
  applyColiseumOutcome,
  applyFlexCardSwap,
  applyFlexCardTribute,
  applyRequestedFormationSlots,
  applyStoreUnlockToPlayerRecord,
  autoAssignTimeoutFormation,
  botFallbackServerMatchmaking,
  buildAiOpponentPoolForRank,
  buildEconomyReport,
  buildPlayerReport,
  buildPlayerStoreCatalog,
  buildSeasonReport,
  buildServerSRankLeaderboard,
  buildSignedTelegramInitDataForTest,
  buildWsBattleSnapshotForPlayer,
  burnMultipleCardsToUpgrade,
  cancelServerMatchmaking,
  checkLedgerDrift,
  chooseSeededOpponentFormation,
  completeFinalTrial,
  computeNormalizedPackOdds,
  computeOutcomeHash,
  computePlanChecksum,
  computeScenarioRuleModifier,
  createAntiCheatLog,
  createBattleStateFromPlayer,
  createEmptyDb,
  createInitialColiseumState,
  createInitialPlayerInDb,
  createSeededRng,
  createSharedPvpBattleRecord,
  declarePlayerPairing,
  doesCardMatchRole,
  emitGlobalLiveFeed,
  ensureStoreConfig,
  equipPassiveSkill,
  evaluateExplicitMatchEnd,
  extractAndEquipShadow,
  getActiveScenarioForPlayer,
  getAdminGroupChatId,
  getAdminSummary,
  getAiRankProfile,
  getCardDisplayHp,
  getEffectiveCardWeight,
  getNativeRoleSlot,
  getPlayerCombinedDeck,
  getPlayerSkillMonarchLevel,
  getRankBracket,
  getRankForRp,
  getRankSkillChoicesForTier,
  getSkillEffectSummary,
  getTelegramBotToken,
  getTelegramWebhookSecret,
  handleTelegramWebhookUpdate,
  handleWsDisconnectForPlayer,
  handleWsReconnectForPlayer,
  handleWsReconnectRetryCheck,
  handleWsTurnTimeout,
  hasSovereignsEchoEquipped,
  hydrateDbDefaults,
  isAdminTelegramId,
  isCardPackEligible,
  issueSessionToken,
  joinServerMatchmaking,
  normalizePalaceSlot,
  packPrngUnit,
  persistBattleCardStates,
  pickRankMatchedBot,
  pollServerMatchmaking,
  processWsAction,
  pushPlayerMailboxNotification,
  repairPlayerCardOnServer,
  resolveFormationClash,
  rollCardFromProbabilityTable,
  runAnomalyScan,
  sacrificeDeckCard,
  sanitizeDuelForClient,
  selectAiFormationWithProfile,
  selectMageTargetSlot,
  selectStarterCardsFromRegistry,
  simulateDeterministicTurn,
  swapBoardSlots,
  syncPlayerFromClientDeckMutation,
  toClientPlayerState,
  toggleDeckCardSlot,
  tryAssignCardToRole,
  unequipPassiveSkill,
  unsealObsidianPack,
  upgradePassiveSkill,
  upsertPlayerLeaderboardEntry,
  validateGameConfig,
  validatePackConfig,
  validatePalaceSlotPlacement,
  validateTelegramInitData,
  verifyBattleCardOwnership,
  verifySessionToken,
  verifySubmittedSlotOwnership
};
