export type NavTab = 'base' | 'arena' | 'store' | 'deck' | 'profile';
export type WindowTheme = 'system' | 'scenario' | 'ascended' | 'danger';
export type ArenaMode = '1v1' | '2v2';
export type CardRarity = 'COMMON' | 'RARE' | 'MYTHIC' | 'EPIC' | 'LEGENDARY' | 'SHADOW';
export type CardRole = 'STRIKE' | 'GUARD' | 'CHANNEL';
export type CardSpecial =
  | 'Heal'
  | 'Shield'
  | 'Double Attack'
  | 'Steal'
  | 'Pierce'
  | 'Drain';
export type CardFoilId = 'none' | 'foil' | 'etched' | 'galaxy' | 'oil-slick';

export const MAX_DECK_SLOTS = 5;

export interface CardFoilOption {
  id: CardFoilId;
  label: string;
  cost: number;
  premium: boolean;
}

export const CARD_FOIL_CATALOG: CardFoilOption[] = [
  { id: 'none', label: 'Standard Glare', cost: 0, premium: false },
  { id: 'foil', label: 'Prism Foil', cost: 60, premium: true },
  { id: 'etched', label: 'Etched Crystal', cost: 90, premium: true },
  { id: 'galaxy', label: 'Galaxy Holo', cost: 120, premium: true },
  { id: 'oil-slick', label: 'Oil-Slick Foil', cost: 150, premium: true },
];

export type PlayerRank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'ASCENDED';

export type DivinePantheonRank =
  | 'The Absolute'
  | 'Sovereigns'
  | 'Grand Watchers'
  | 'High Lords'
  | 'Patrons'
  | 'Watchers'
  | 'Dormant';

export type AscensionStatus = 'NONE' | 'ELIGIBLE' | 'IN_TRIAL' | 'DECLINED' | 'ASCENDED';

export interface RankTierInfo {
  rank: PlayerRank;
  title: string;
  shortLabel: string;
  minRp: number;
  maxRp: number | null;
  requiresTrial?: boolean;
  unlockPerk: string;
}

export const RANK_TIERS: RankTierInfo[] = [
  {
    rank: 'E',
    title: 'E-Rank Mortal',
    shortLabel: 'E-RANK',
    minRp: 0,
    maxRp: 499,
    unlockPerk: '1 Main Skill Slot · Astral Coliseum Access',
  },
  {
    rank: 'D',
    title: 'D-Rank Awakened',
    shortLabel: 'D-RANK',
    minRp: 500,
    maxRp: 1199,
    unlockPerk: '2 Main Skill Slots & Shadow Domain Unlocked',
  },
  {
    rank: 'C',
    title: 'C-Rank Vanguard',
    shortLabel: 'C-RANK',
    minRp: 1200,
    maxRp: 2199,
    unlockPerk: 'Vanguard Deck Perk (+15 Core Bonus)',
  },
  {
    rank: 'B',
    title: 'B-Rank Elite',
    shortLabel: 'B-RANK',
    minRp: 2200,
    maxRp: 3499,
    unlockPerk: "Monarch's Aura Skill Slot & Elite Arena",
  },
  {
    rank: 'A',
    title: 'A-Rank Sovereign',
    shortLabel: 'A-RANK',
    minRp: 3500,
    maxRp: 4999,
    unlockPerk: 'Sovereign Foil & Shadow Reservoir',
  },
  {
    rank: 'S',
    title: 'S-Rank Monarch',
    shortLabel: 'S-RANK',
    minRp: 5000,
    maxRp: 6999,
    unlockPerk: 'Global S-Rank Ladder & Season Ascension Gate',
  },
  {
    rank: 'ASCENDED',
    title: 'Ascended / Pantheon',
    shortLabel: 'PANTHEON',
    minRp: 7000,
    maxRp: null,
    requiresTrial: true,
    unlockPerk: 'Eternal Pantheon Seat & Cosmic Monarch Crown',
  },
];

export const PANTHEON_DIVINE_RANKS: DivinePantheonRank[] = [
  'The Absolute',
  'Sovereigns',
  'Grand Watchers',
  'High Lords',
  'Patrons',
  'Watchers',
  'Dormant',
];

export interface LeaderboardEntry {
  username: string;
  rank: PlayerRank;
  rp: number;
  wins: number;
  losses: number;
  streak: number;
  isPlayer?: boolean;
}

export interface PantheonGodEntry {
  username: string;
  divineRank: DivinePantheonRank;
  seasonAscended: number;
  rp: number;
  isPlayer?: boolean;
}

export const SEASON_LENGTH_DAYS = 90;
export const SEASON_NEW_GODS_CAP = 12;

export const GLOBAL_S_RANK_LADDER: LeaderboardEntry[] = [
  { username: '@Ashborn', rank: 'S', rp: 7180, wins: 194, losses: 38, streak: 9 },
  { username: '@Antares', rank: 'S', rp: 6840, wins: 178, losses: 44, streak: 6 },
  { username: '@Bellion', rank: 'S', rp: 6410, wins: 162, losses: 49, streak: 4 },
  { username: '@ThomasAndre', rank: 'S', rp: 5980, wins: 149, losses: 53, streak: 3 },
  { username: '@LiuZhigang', rank: 'S', rp: 5640, wins: 138, losses: 57, streak: 5 },
  { username: '@ChaHaeIn', rank: 'S', rp: 5320, wins: 129, losses: 48, streak: 4 },
  { username: '@GoGunhee', rank: 'S', rp: 5090, wins: 118, losses: 51, streak: 2 },
];

export const INITIAL_PANTHEON_GODS: PantheonGodEntry[] = [
  { username: '@FirstShadow', divineRank: 'The Absolute', seasonAscended: 0, rp: 9420 },
  { username: '@MonarchOfDestruction', divineRank: 'Sovereigns', seasonAscended: 0, rp: 8740 },
  { username: '@FrostSovereign', divineRank: 'Grand Watchers', seasonAscended: 0, rp: 8120 },
  { username: '@PlagueQueen', divineRank: 'High Lords', seasonAscended: 0, rp: 7780 },
  { username: '@IronMonarch', divineRank: 'Patrons', seasonAscended: 0, rp: 7490 },
  { username: '@Transfiguration', divineRank: 'Watchers', seasonAscended: 0, rp: 7260 },
  { username: '@SlumberingStar', divineRank: 'Dormant', seasonAscended: 0, rp: 7020 },
];

export interface MailboxNotification {
  id: string;
  player_id: string;
  category: 'GIFT' | 'STORE' | 'ADJUSTMENT' | 'RANK' | 'SYSTEM';
  title: string;
  message: string;
  details?: string;
  created_at: string;
  read: boolean;
}

export interface MatchmakingOpponentInfo {
  type: 'BOT' | 'PLAYER';
  id?: string;
  botId?: string;
  playerId?: string;
  name: string;
  rank: PlayerRank;
  rp: number;
  wins: number;
  losses: number;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'ELITE';
}

export type ActiveWindow =
  | null
  | { type: 'scenario' }
  | { type: 'arena'; fromScenario?: boolean; mode?: ArenaMode }
  | {
      type: 'coliseum';
      fromScenario?: boolean;
      mode?: ArenaMode;
      botId?: string;
      opponent?: MatchmakingOpponentInfo;
      matchedBattle?: {
        battleId: string;
        seed: string;
        nonce: string;
        duel: unknown;
        lobbyId?: string;
      };
    }
  | { type: 'deck' }
  | { type: 'store' }
  | { type: 'status' }
  | { type: 'ladder' }
  | { type: 'trial' }
  | { type: 'packs' }
  | { type: 'skills' }
  | { type: 'quests' }
  | { type: 'alert' }
  | { type: 'settings' };

export type StoreItemId =
  | 'living-card-art'
  | 'elite-aura'
  | 'extra-emotes'
  | 'founder-bundle';

export interface StoreItemDef {
  id: StoreItemId;
  title: string;
  subtitle: string;
  badge?: string;
  category: 'ART' | 'FOILS' | 'AURA' | 'EMOTES' | 'BUNDLE';
  defaultStars: number;
  effectiveStars?: number;
  isGiftedFree?: boolean;
  isPriceless?: boolean;
  gifted?: boolean;
  owned?: boolean;
  cosmeticOnly: true;
}

export interface GlobalGameConfig {
  baseCoreHp: number;
  packPrice: number;
  perfectFitWarriorAtk: number;
  perfectFitSentinelDef: number;
  perfectFitMageSpecial: number;
  liquidHpScale: number;
  seasonTotalDays: number;
  awakeningHpThreshold: number;
  starScalingFactor: number;
  statCapMultiplier: number;
  ascensionTopCap: number;
  seasonNewGodsCap: number;
}

export const DEFAULT_GAME_CONFIG: GlobalGameConfig = {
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
};

export const ALL_CARD_ART_MOTIF_KEYS = [
  'sprinkles-donut-monk',
  'rubber-duck-reaper',
  'pocket-cactus-cowboy',
  'sock-puppet-sorcerer',
  'bubble-tea-cyclops',
  'paperclip-crab',
  'vending-machine-mimic',
  'toilet-paper-mummy',
  'traffic-cone-knight',
  'alarm-clock-demon',
  'brick-back-yama',
  'fang-wolf-tie',
  'tin-can-ronin',
  'grinning-ember-imp',
  'blindfolded-axe-cat',
  'fridge-box-paladin',
  'sleepy-chain-turtle',
  'bubble-helm-diver',
  'goldfish-tank-guard',
  'two-headed-door-golem',
  'hoodie-void-kid',
  'mask-selling-owl',
  'screaming-teapot-wizard',
  'three-eyed-jelly',
  'static-tv-ghost',
  'no-color-dog',
  'paper-bag-phantom',
  'inverted-cat',
  'spiral-eye-mask',
  'cracked-statue',
] as const;

export type CardArtMotifKey = (typeof ALL_CARD_ART_MOTIF_KEYS)[number];

export const STORE_CATALOG: StoreItemDef[] = [
  {
    id: 'living-card-art',
    title: 'Living Card Art Pack',
    subtitle: 'Animates card eyes, expressions, orbs & shadow smoke.',
    badge: 'PREMIUM',
    category: 'ART',
    defaultStars: 150,
    cosmeticOnly: true,
  },
  {
    id: 'elite-aura',
    title: 'Elite Rank Aura',
    subtitle: 'Forges an animated crest aura ring around your Rank Shield.',
    badge: 'AURA',
    category: 'AURA',
    defaultStars: 90,
    cosmeticOnly: true,
  },
  {
    id: 'extra-emotes',
    title: 'Extra Emote Pack',
    subtitle: 'Unlocks extra tactical Arena pings & expression seals.',
    badge: 'ARENA',
    category: 'EMOTES',
    defaultStars: 50,
    cosmeticOnly: true,
  },
  {
    id: 'founder-bundle',
    title: 'Season Pass · Founder Bundle',
    subtitle: 'Living Card Art + Holo Foils + Elite Aura + Founder Seal.',
    badge: 'BUNDLE',
    category: 'BUNDLE',
    defaultStars: 240,
    cosmeticOnly: true,
  },
];

export type DynamicCardClass = 'WARRIOR' | 'SENTINEL' | 'MAGE' | 'SHADOW';

export type CardStarTier = 0 | 1 | 2 | 3 | 4 | 5;

export function getDefaultStarTierForRarity(rarity: CardRarity): CardStarTier {
  switch (rarity) {
    case 'COMMON':
      return 0;
    case 'RARE':
      return 1;
    case 'MYTHIC':
    case 'EPIC':
      return 3;
    case 'SHADOW':
      return 4;
    case 'LEGENDARY':
      return 5;
  }
}

export const RARITY_STAR_RANGES: Record<CardRarity, readonly CardStarTier[]> = {
  COMMON: [0, 1, 2],
  RARE: [0, 1, 2, 3],
  MYTHIC: [2, 3, 4],
  EPIC: [2, 3, 4],
  SHADOW: [3, 4, 5],
  LEGENDARY: [3, 4, 5],
};

export function rollStarTierForCard(rarity: CardRarity, seed: number, baseTier?: CardStarTier): CardStarTier {
  const allowed = RARITY_STAR_RANGES[rarity] ?? [0, 1, 2];
  const roll = seededUnit(seed);
  const picked = allowed[Math.min(allowed.length - 1, Math.floor(roll * allowed.length))]!;
  if (typeof baseTier === 'number' && roll > 0.72) {
    return baseTier;
  }
  return picked;
}

export function scaleCardStatsForStarTier<
  T extends { atk: number; def: number; hp?: number; rarity: CardRarity; special: CardSpecial; starTier?: CardStarTier },
>(card: T, targetStarTier: CardStarTier): T & { atk: number; def: number; hp: number; starTier: CardStarTier } {
  const baseline = card.starTier ?? getDefaultStarTierForRarity(card.rarity);
  const delta = targetStarTier - baseline;
  const baseHp = getCardDisplayHp(card);
  const role = getCardRole(card.special);
  const maxStatByRarity: Record<CardRarity, { atk: number; def: number; hp: number }> = {
    COMMON: { atk: 7, def: 6, hp: 14 },
    RARE: { atk: 7, def: 7, hp: 15 },
    MYTHIC: { atk: 8, def: 7, hp: 17 },
    EPIC: { atk: 8, def: 7, hp: 17 },
    SHADOW: { atk: 9, def: 8, hp: 18 },
    LEGENDARY: { atk: 10, def: 8, hp: 18 },
  };
  const cap = maxStatByRarity[card.rarity];

  let nextAtk = card.atk;
  let nextDef = card.def;
  let nextHp = baseHp;

  if (delta !== 0) {
    const atkShift = role === 'STRIKE' ? delta : Math.trunc(delta / 2);
    const defShift = role === 'GUARD' ? delta : Math.trunc(delta / 2);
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
    starTier: targetStarTier,
  };
}

export interface ShadowCard {
  id: string;
  name: string;
  rarity: CardRarity;
  cost: number;
  power: string;
  atk: number;
  def: number;
  hp?: number;
  currentHp?: number;
  maxHp?: number;
  destroyed?: boolean;
  special: CardSpecial;
  penaltyTag?: string;
  mythicPenalty?: string;
  upgradeLevel?: number;
  baseAtk?: number;
  baseDef?: number;
  baseHp?: number;
  sourceCardId?: string;
  artSourceName?: string;
  classType?: DynamicCardClass;
  starTier?: CardStarTier;
  effectId?: string;
  artMotifKey?: string;
  visualColor?: string;
  packWeight?: number;
  maxUpgradeCap?: number;
  burnValue?: number;
  maxSupply?: number | null;
  mintedCount?: number;
  shadowExtractable?: boolean;
  equipped: boolean;
}

export type SkillCategory = 'shadow' | 'oracle' | 'combat' | 'utility';

export const MAX_MAIN_SKILL_SLOTS = 2;

export type SkillEffectType = 'HEALING' | 'BOOSTER' | 'STANCE_SWAP' | 'STANCE_NERF';
export type SkillOriginType = 'NORMAL' | 'SPECIAL';
export type SkillTriggerPhase =
  | 'PHASE_1_AUTO_CLASH'
  | 'PHASE_2_FLEX'
  | 'POST_CLASH'
  | 'ON_CORE_DAMAGE';
export type SkillTargetScope = 'WARRIOR' | 'SENTINEL' | 'MAGE' | 'ALL';
export type SkillFrequency = 'ONCE_PER_DUEL' | 'ONCE_PER_PHASE';
export type SkillBoostStat = 'ATK' | 'DEF' | 'HP';
export type SkillDuration = 'PHASE' | 'DUEL';

export type SkillIconKey =
  | 'heal-chalice'
  | 'heal-hands'
  | 'heal-bloom'
  | 'heal-vial'
  | 'boost-chevron'
  | 'boost-anvil'
  | 'boost-fang'
  | 'boost-banner'
  | 'swap-twin-arrows'
  | 'swap-mirror'
  | 'swap-portal'
  | 'swap-scales'
  | 'nerf-shard'
  | 'nerf-meteor'
  | 'nerf-chain'
  | 'nerf-crack';

export interface SkillIconMotifDef {
  key: SkillIconKey;
  label: string;
  effectType: SkillEffectType;
}

export const SKILL_ICON_MOTIFS: SkillIconMotifDef[] = [
  { key: 'heal-chalice', label: 'Emerald Chalice', effectType: 'HEALING' },
  { key: 'heal-hands', label: 'Sanctum Hands', effectType: 'HEALING' },
  { key: 'heal-bloom', label: 'Lotus Mend', effectType: 'HEALING' },
  { key: 'heal-vial', label: 'Elixir Vial', effectType: 'HEALING' },
  { key: 'boost-chevron', label: 'Blade Chevron', effectType: 'BOOSTER' },
  { key: 'boost-anvil', label: 'Anvil Flame', effectType: 'BOOSTER' },
  { key: 'boost-fang', label: 'Warlord Fang', effectType: 'BOOSTER' },
  { key: 'boost-banner', label: 'Vanguard Banner', effectType: 'BOOSTER' },
  { key: 'swap-twin-arrows', label: 'Twin Arrows', effectType: 'STANCE_SWAP' },
  { key: 'swap-mirror', label: 'Mirror Rift', effectType: 'STANCE_SWAP' },
  { key: 'swap-portal', label: 'Void Gate', effectType: 'STANCE_SWAP' },
  { key: 'swap-scales', label: 'Fate Scales', effectType: 'STANCE_SWAP' },
  { key: 'nerf-shard', label: 'Cracked Shard', effectType: 'STANCE_NERF' },
  { key: 'nerf-meteor', label: 'Ruin Meteor', effectType: 'STANCE_NERF' },
  { key: 'nerf-chain', label: 'Iron Shackle', effectType: 'STANCE_NERF' },
  { key: 'nerf-crack', label: 'Shatter Sigil', effectType: 'STANCE_NERF' },
];

export interface SkillUnlockSource {
  kind: 'RANK' | 'QUEST' | 'SCENARIO' | 'ADMIN_GIFT';
  rank?: PlayerRank;
  refId?: string;
}

export interface DynamicSkillDef {
  skill_id: string;
  name: string;
  type: SkillOriginType;
  effect_type: SkillEffectType;
  icon_key: SkillIconKey;
  category: SkillCategory;
  rarity: 'COMMON' | 'RARE' | 'MYTHIC' | 'LEGENDARY';
  shortDesc: string;
  target_count: 1 | 2 | 3;
  target_scope: SkillTargetScope;
  heal_per_card?: number;
  core_heal?: number;
  stat_type?: SkillBoostStat;
  boost_amount?: number;
  reduction_amount?: number;
  duration: SkillDuration;
  trigger_phase: SkillTriggerPhase;
  frequency: SkillFrequency;
  cooldown_seconds: number;
  unlock_source: SkillUnlockSource;
  active: boolean;
  maxLevel: number;
  baseCost: number;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_DYNAMIC_SKILLS: DynamicSkillDef[] = [
  {
    skill_id: 'emerald-chalice',
    name: 'Emerald Chalice',
    type: 'NORMAL',
    effect_type: 'HEALING',
    icon_key: 'heal-chalice',
    category: 'oracle',
    rarity: 'RARE',
    shortDesc: 'Restore +3 temp HP to 2 allies & +1 Core HP.',
    target_count: 2,
    target_scope: 'ALL',
    heal_per_card: 3,
    core_heal: 1,
    duration: 'DUEL',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_DUEL',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'E' },
    active: true,
    maxLevel: 5,
    baseCost: 30,
  },
  {
    skill_id: 'iron-surge',
    name: 'Iron Surge',
    type: 'NORMAL',
    effect_type: 'BOOSTER',
    icon_key: 'boost-chevron',
    category: 'combat',
    rarity: 'RARE',
    shortDesc: 'Boost 2 allies +2 ATK for this phase.',
    target_count: 2,
    target_scope: 'ALL',
    stat_type: 'ATK',
    boost_amount: 2,
    duration: 'PHASE',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'E' },
    active: true,
    maxLevel: 5,
    baseCost: 30,
  },
  {
    skill_id: 'bastion-anvil',
    name: 'Bastion Anvil',
    type: 'NORMAL',
    effect_type: 'BOOSTER',
    icon_key: 'boost-anvil',
    category: 'utility',
    rarity: 'COMMON',
    shortDesc: 'Fortify Sentinel with +3 DEF this phase.',
    target_count: 1,
    target_scope: 'SENTINEL',
    stat_type: 'DEF',
    boost_amount: 3,
    duration: 'PHASE',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'E' },
    active: true,
    maxLevel: 5,
    baseCost: 25,
  },
  {
    skill_id: 'astral-swap',
    name: 'Astral Swap',
    type: 'SPECIAL',
    effect_type: 'STANCE_SWAP',
    icon_key: 'swap-twin-arrows',
    category: 'shadow',
    rarity: 'LEGENDARY',
    shortDesc: 'Stance I: Swap 1 enemy card with your slot card. 2h CD.',
    target_count: 1,
    target_scope: 'ALL',
    duration: 'DUEL',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 7200,
    unlock_source: { kind: 'SCENARIO', refId: 'crimson-gate' },
    active: true,
    maxLevel: 5,
    baseCost: 50,
  },
  {
    skill_id: 'shatter-curse',
    name: 'Shatter Curse',
    type: 'SPECIAL',
    effect_type: 'STANCE_NERF',
    icon_key: 'nerf-shard',
    category: 'combat',
    rarity: 'MYTHIC',
    shortDesc: 'Stance II: Reduce 1 enemy DEF by 2 for this phase.',
    target_count: 1,
    target_scope: 'ALL',
    stat_type: 'DEF',
    reduction_amount: 2,
    duration: 'PHASE',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 1800,
    unlock_source: { kind: 'QUEST', refId: 'q-crimson-trial' },
    active: true,
    maxLevel: 5,
    baseCost: 40,
  },
  {
    skill_id: 'lotus-sanctum',
    name: 'Lotus Sanctum',
    type: 'NORMAL',
    effect_type: 'HEALING',
    icon_key: 'heal-bloom',
    category: 'oracle',
    rarity: 'MYTHIC',
    shortDesc: 'Restore +4 temp HP to 1 Warrior & +2 Core HP.',
    target_count: 1,
    target_scope: 'WARRIOR',
    heal_per_card: 4,
    core_heal: 2,
    duration: 'DUEL',
    trigger_phase: 'POST_CLASH',
    frequency: 'ONCE_PER_DUEL',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'D' },
    active: true,
    maxLevel: 5,
    baseCost: 35,
  },
  {
    skill_id: 'warlord-banner',
    name: 'Warlord Banner',
    type: 'NORMAL',
    effect_type: 'BOOSTER',
    icon_key: 'boost-banner',
    category: 'combat',
    rarity: 'MYTHIC',
    shortDesc: 'Boost 3 allies +1 ATK for the entire duel.',
    target_count: 3,
    target_scope: 'ALL',
    stat_type: 'ATK',
    boost_amount: 1,
    duration: 'DUEL',
    trigger_phase: 'PHASE_1_AUTO_CLASH',
    frequency: 'ONCE_PER_DUEL',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'D' },
    active: true,
    maxLevel: 5,
    baseCost: 35,
  },
  {
    skill_id: 'ruin-meteor',
    name: 'Ruin Meteor',
    type: 'NORMAL',
    effect_type: 'STANCE_NERF',
    icon_key: 'nerf-meteor',
    category: 'shadow',
    rarity: 'MYTHIC',
    shortDesc: 'Stance II: Reduce 1 enemy ATK by 3 this phase.',
    target_count: 1,
    target_scope: 'ALL',
    stat_type: 'ATK',
    reduction_amount: 3,
    duration: 'PHASE',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 900,
    unlock_source: { kind: 'RANK', refId: 'D' },
    active: true,
    maxLevel: 5,
    baseCost: 40,
  },
];

export function getSkillEffectSummary(skill: DynamicSkillDef): string {
  if (skill.effect_type === 'HEALING') {
    const h = skill.heal_per_card ?? 0;
    const c = skill.core_heal ?? 0;
    return `+${h} HP ×${skill.target_count} ${skill.target_scope}${c > 0 ? ` · +${c} Core` : ''}`;
  }
  if (skill.effect_type === 'BOOSTER') {
    const amt = skill.boost_amount ?? 1;
    const st = skill.stat_type ?? 'ATK';
    return `+${amt} ${st} ×${skill.target_count} ${skill.target_scope} (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})`;
  }
  if (skill.effect_type === 'STANCE_SWAP') {
    const cd = formatSkillCooldownDuration(skill.cooldown_seconds);
    return `Swap 1 Enemy ↔ 1 Slot${cd ? ` · CD ${cd}` : ''}`;
  }
  const st = skill.stat_type ?? 'DEF';
  const red = skill.reduction_amount ?? 1;
  const cd = formatSkillCooldownDuration(skill.cooldown_seconds);
  return `-${red} Enemy ${st} (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})${cd ? ` · CD ${cd}` : ''}`;
}

export function formatSkillCooldownDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  if (s === 0) return '';
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  if (s >= 60) {
    return `${Math.ceil(s / 60)}m`;
  }
  return `${s}s`;
}

export function formatSkillCooldownRemaining(readyAtMs: number | undefined, nowMs = Date.now()): {
  onCooldown: boolean;
  remainingSec: number;
  label: string;
} {
  if (!readyAtMs || readyAtMs <= nowMs) {
    return { onCooldown: false, remainingSec: 0, label: '' };
  }
  const remainingSec = Math.ceil((readyAtMs - nowMs) / 1000);
  if (remainingSec >= 3600) {
    const h = Math.floor(remainingSec / 3600);
    const m = Math.floor((remainingSec % 3600) / 60);
    return {
      onCooldown: true,
      remainingSec,
      label: `${h}:${String(m).padStart(2, '0')}`,
    };
  }
  if (remainingSec >= 60) {
    const m = Math.floor(remainingSec / 60);
    const s = remainingSec % 60;
    return {
      onCooldown: true,
      remainingSec,
      label: `${m}:${String(s).padStart(2, '0')}`,
    };
  }
  return { onCooldown: true, remainingSec, label: `${remainingSec}s` };
}

export function getAllDynamicSkillsForPlayer(
  player: Pick<PlayerState, 'dynamicSkills'>,
): DynamicSkillDef[] {
  const list = Array.isArray(player.dynamicSkills) && player.dynamicSkills.length > 0
    ? player.dynamicSkills
    : DEFAULT_DYNAMIC_SKILLS;
  return list.filter((s) => s.active !== false);
}

export function getRankSkillChoicesForTier(
  skills: DynamicSkillDef[],
  rank: PlayerRank,
): DynamicSkillDef[] {
  return skills
    .filter((s) => s.active !== false && s.type === 'NORMAL' && s.unlock_source.kind === 'RANK' && s.unlock_source.refId === rank)
    .slice(0, 3);
}

export type SkillEffectType = 'HEALING' | 'BOOSTER' | 'STANCE_SWAP' | 'STANCE_NERF';
export type SkillOriginType = 'NORMAL' | 'SPECIAL';
export type SkillTriggerPhase =
  | 'PHASE_1_AUTO_CLASH'
  | 'PHASE_2_FLEX'
  | 'POST_CLASH'
  | 'ON_CORE_DAMAGE';
export type SkillTargetScope = 'WARRIOR' | 'SENTINEL' | 'MAGE' | 'ALL';
export type SkillFrequency = 'ONCE_PER_DUEL' | 'ONCE_PER_PHASE';
export type SkillBoostStat = 'ATK' | 'DEF' | 'HP';
export type SkillDuration = 'PHASE' | 'DUEL';

export type SkillIconKey =
  | 'heal-chalice'
  | 'heal-hands'
  | 'heal-bloom'
  | 'heal-vial'
  | 'boost-chevron'
  | 'boost-anvil'
  | 'boost-fang'
  | 'boost-banner'
  | 'swap-twin-arrows'
  | 'swap-mirror'
  | 'swap-portal'
  | 'swap-scales'
  | 'nerf-shard'
  | 'nerf-meteor'
  | 'nerf-chain'
  | 'nerf-crack';

export interface SkillIconMotifDef {
  key: SkillIconKey;
  label: string;
  effectType: SkillEffectType;
}

export const SKILL_ICON_MOTIFS: SkillIconMotifDef[] = [
  { key: 'heal-chalice', label: 'Emerald Chalice', effectType: 'HEALING' },
  { key: 'heal-hands', label: 'Sanctum Hands', effectType: 'HEALING' },
  { key: 'heal-bloom', label: 'Lotus Mend', effectType: 'HEALING' },
  { key: 'heal-vial', label: 'Elixir Vial', effectType: 'HEALING' },
  { key: 'boost-chevron', label: 'Blade Chevron', effectType: 'BOOSTER' },
  { key: 'boost-anvil', label: 'Anvil Flame', effectType: 'BOOSTER' },
  { key: 'boost-fang', label: 'Warlord Fang', effectType: 'BOOSTER' },
  { key: 'boost-banner', label: 'Vanguard Banner', effectType: 'BOOSTER' },
  { key: 'swap-twin-arrows', label: 'Twin Arrows', effectType: 'STANCE_SWAP' },
  { key: 'swap-mirror', label: 'Mirror Rift', effectType: 'STANCE_SWAP' },
  { key: 'swap-portal', label: 'Void Gate', effectType: 'STANCE_SWAP' },
  { key: 'swap-scales', label: 'Fate Scales', effectType: 'STANCE_SWAP' },
  { key: 'nerf-shard', label: 'Cracked Shard', effectType: 'STANCE_NERF' },
  { key: 'nerf-meteor', label: 'Ruin Meteor', effectType: 'STANCE_NERF' },
  { key: 'nerf-chain', label: 'Iron Shackle', effectType: 'STANCE_NERF' },
  { key: 'nerf-crack', label: 'Shatter Sigil', effectType: 'STANCE_NERF' },
];

export interface SkillUnlockSource {
  kind: 'RANK' | 'QUEST' | 'SCENARIO' | 'ADMIN_GIFT';
  rank?: PlayerRank;
  refId?: string;
}

export interface DynamicSkillDef {
  skill_id: string;
  name: string;
  type: SkillOriginType;
  effect_type: SkillEffectType;
  icon_key: SkillIconKey;
  category: SkillCategory;
  rarity: 'COMMON' | 'RARE' | 'MYTHIC' | 'LEGENDARY';
  shortDesc: string;
  target_count: 1 | 2 | 3;
  target_scope: SkillTargetScope;
  heal_per_card?: number;
  core_heal?: number;
  stat_type?: SkillBoostStat;
  boost_amount?: number;
  reduction_amount?: number;
  duration: SkillDuration;
  trigger_phase: SkillTriggerPhase;
  frequency: SkillFrequency;
  cooldown_seconds: number;
  unlock_source: SkillUnlockSource;
  active: boolean;
  maxLevel: number;
  baseCost: number;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_DYNAMIC_SKILLS: DynamicSkillDef[] = [
  {
    skill_id: 'emerald-chalice',
    name: 'Emerald Chalice',
    type: 'NORMAL',
    effect_type: 'HEALING',
    icon_key: 'heal-chalice',
    category: 'oracle',
    rarity: 'RARE',
    shortDesc: 'Restore +3 temp HP to 2 allies & +1 Core HP.',
    target_count: 2,
    target_scope: 'ALL',
    heal_per_card: 3,
    core_heal: 1,
    duration: 'DUEL',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_DUEL',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'E' },
    active: true,
    maxLevel: 5,
    baseCost: 30,
  },
  {
    skill_id: 'iron-surge',
    name: 'Iron Surge',
    type: 'NORMAL',
    effect_type: 'BOOSTER',
    icon_key: 'boost-chevron',
    category: 'combat',
    rarity: 'RARE',
    shortDesc: 'Boost 2 allies +2 ATK for this phase.',
    target_count: 2,
    target_scope: 'ALL',
    stat_type: 'ATK',
    boost_amount: 2,
    duration: 'PHASE',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'E' },
    active: true,
    maxLevel: 5,
    baseCost: 30,
  },
  {
    skill_id: 'bastion-anvil',
    name: 'Bastion Anvil',
    type: 'NORMAL',
    effect_type: 'BOOSTER',
    icon_key: 'boost-anvil',
    category: 'utility',
    rarity: 'COMMON',
    shortDesc: 'Fortify Sentinel with +3 DEF this phase.',
    target_count: 1,
    target_scope: 'SENTINEL',
    stat_type: 'DEF',
    boost_amount: 3,
    duration: 'PHASE',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'E' },
    active: true,
    maxLevel: 5,
    baseCost: 25,
  },
  {
    skill_id: 'astral-swap',
    name: 'Astral Swap',
    type: 'SPECIAL',
    effect_type: 'STANCE_SWAP',
    icon_key: 'swap-twin-arrows',
    category: 'shadow',
    rarity: 'LEGENDARY',
    shortDesc: 'Stance I: Swap 1 enemy card with your slot card. 2h CD.',
    target_count: 1,
    target_scope: 'ALL',
    duration: 'DUEL',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 7200,
    unlock_source: { kind: 'SCENARIO', refId: 'crimson-gate' },
    active: true,
    maxLevel: 5,
    baseCost: 50,
  },
  {
    skill_id: 'shatter-curse',
    name: 'Shatter Curse',
    type: 'SPECIAL',
    effect_type: 'STANCE_NERF',
    icon_key: 'nerf-shard',
    category: 'combat',
    rarity: 'MYTHIC',
    shortDesc: 'Stance II: Reduce 1 enemy DEF by 2 for this phase.',
    target_count: 1,
    target_scope: 'ALL',
    stat_type: 'DEF',
    reduction_amount: 2,
    duration: 'PHASE',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 1800,
    unlock_source: { kind: 'QUEST', refId: 'q-crimson-trial' },
    active: true,
    maxLevel: 5,
    baseCost: 40,
  },
  {
    skill_id: 'lotus-sanctum',
    name: 'Lotus Sanctum',
    type: 'NORMAL',
    effect_type: 'HEALING',
    icon_key: 'heal-bloom',
    category: 'oracle',
    rarity: 'MYTHIC',
    shortDesc: 'Restore +4 temp HP to 1 Warrior & +2 Core HP.',
    target_count: 1,
    target_scope: 'WARRIOR',
    heal_per_card: 4,
    core_heal: 2,
    duration: 'DUEL',
    trigger_phase: 'POST_CLASH',
    frequency: 'ONCE_PER_DUEL',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'D' },
    active: true,
    maxLevel: 5,
    baseCost: 35,
  },
  {
    skill_id: 'warlord-banner',
    name: 'Warlord Banner',
    type: 'NORMAL',
    effect_type: 'BOOSTER',
    icon_key: 'boost-banner',
    category: 'combat',
    rarity: 'MYTHIC',
    shortDesc: 'Boost 3 allies +1 ATK for the entire duel.',
    target_count: 3,
    target_scope: 'ALL',
    stat_type: 'ATK',
    boost_amount: 1,
    duration: 'DUEL',
    trigger_phase: 'PHASE_1_AUTO_CLASH',
    frequency: 'ONCE_PER_DUEL',
    cooldown_seconds: 0,
    unlock_source: { kind: 'RANK', refId: 'D' },
    active: true,
    maxLevel: 5,
    baseCost: 35,
  },
  {
    skill_id: 'ruin-meteor',
    name: 'Ruin Meteor',
    type: 'NORMAL',
    effect_type: 'STANCE_NERF',
    icon_key: 'nerf-meteor',
    category: 'shadow',
    rarity: 'MYTHIC',
    shortDesc: 'Stance II: Reduce 1 enemy ATK by 3 this phase.',
    target_count: 1,
    target_scope: 'ALL',
    stat_type: 'ATK',
    reduction_amount: 3,
    duration: 'PHASE',
    trigger_phase: 'PHASE_2_FLEX',
    frequency: 'ONCE_PER_PHASE',
    cooldown_seconds: 900,
    unlock_source: { kind: 'RANK', refId: 'D' },
    active: true,
    maxLevel: 5,
    baseCost: 40,
  },
];

export function getSkillEffectSummary(skill: DynamicSkillDef): string {
  if (skill.effect_type === 'HEALING') {
    const h = skill.heal_per_card ?? 0;
    const c = skill.core_heal ?? 0;
    return `+${h} HP ×${skill.target_count} ${skill.target_scope}${c > 0 ? ` · +${c} Core` : ''}`;
  }
  if (skill.effect_type === 'BOOSTER') {
    const amt = skill.boost_amount ?? 1;
    const st = skill.stat_type ?? 'ATK';
    return `+${amt} ${st} ×${skill.target_count} ${skill.target_scope} (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})`;
  }
  if (skill.effect_type === 'STANCE_SWAP') {
    const cd = formatSkillCooldownDuration(skill.cooldown_seconds);
    return `Swap 1 Enemy ↔ 1 Slot${cd ? ` · CD ${cd}` : ''}`;
  }
  const st = skill.stat_type ?? 'DEF';
  const red = skill.reduction_amount ?? 1;
  const cd = formatSkillCooldownDuration(skill.cooldown_seconds);
  return `-${red} Enemy ${st} (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})${cd ? ` · CD ${cd}` : ''}`;
}

export function formatSkillCooldownDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  if (s === 0) return '';
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  if (s >= 60) {
    return `${Math.ceil(s / 60)}m`;
  }
  return `${s}s`;
}

export function formatSkillCooldownRemaining(readyAtMs: number | undefined, nowMs = Date.now()): {
  onCooldown: boolean;
  remainingSec: number;
  label: string;
} {
  if (!readyAtMs || readyAtMs <= nowMs) {
    return { onCooldown: false, remainingSec: 0, label: '' };
  }
  const remainingSec = Math.ceil((readyAtMs - nowMs) / 1000);
  if (remainingSec >= 3600) {
    const h = Math.floor(remainingSec / 3600);
    const m = Math.floor((remainingSec % 3600) / 60);
    return {
      onCooldown: true,
      remainingSec,
      label: `${h}:${String(m).padStart(2, '0')}`,
    };
  }
  if (remainingSec >= 60) {
    const m = Math.floor(remainingSec / 60);
    const s = remainingSec % 60;
    return {
      onCooldown: true,
      remainingSec,
      label: `${m}:${String(s).padStart(2, '0')}`,
    };
  }
  return { onCooldown: true, remainingSec, label: `${remainingSec}s` };
}

export function getAllDynamicSkillsForPlayer(
  player: Pick<PlayerState, 'dynamicSkills'>,
): DynamicSkillDef[] {
  const list = Array.isArray(player.dynamicSkills) && player.dynamicSkills.length > 0
    ? player.dynamicSkills
    : DEFAULT_DYNAMIC_SKILLS;
  return list.filter((s) => s.active !== false);
}

export function getRankSkillChoicesForTier(
  skills: DynamicSkillDef[],
  rank: PlayerRank,
): DynamicSkillDef[] {
  return skills
    .filter((s) => s.active !== false && s.type === 'NORMAL' && s.unlock_source.kind === 'RANK' && s.unlock_source.refId === rank)
    .slice(0, 3);
}

export interface PassiveSkillDef {
  id: string;
  name: string;
  rarity?: 'COMMON' | 'RARE' | 'MYTHIC' | 'LEGENDARY';
  category: SkillCategory;
  shortDesc: string;
  effectValue: (level: number) => string;
  baseCost: number;
  maxLevel: number;
}

export const PASSIVE_SKILLS_CATALOG: PassiveSkillDef[] = [
  {
    id: 'shadow-affinity',
    name: 'Shadow Affinity',
    rarity: 'RARE',
    category: 'shadow',
    shortDesc: '+10% Core yield on Coliseum upsets & Gate clears.',
    effectValue: (lv) => `+${10 + (lv - 1) * 5}% Core yield`,
    baseCost: 30,
    maxLevel: 5,
  },
  {
    id: 'prophets-eye',
    name: "Prophet's Eye",
    rarity: 'RARE',
    category: 'oracle',
    shortDesc: 'Discounts Hidden Rule deciphering & reveals Stage 1 hints on entry.',
    effectValue: (lv) => (lv <= 1 ? 'Rule Peek Discount' : `-${Math.min(10, lv * 2)} Core Peek Cost`),
    baseCost: 30,
    maxLevel: 5,
  },
  {
    id: 'blade-resonance',
    name: 'Blade Resonance',
    rarity: 'COMMON',
    category: 'combat',
    shortDesc: '+1 ATK when playing Strike on Turn 1.',
    effectValue: (lv) => `+${lv} Turn-1 Strike ATK`,
    baseCost: 30,
    maxLevel: 5,
  },
  {
    id: 'aegis-ward',
    name: 'Aegis Ward',
    rarity: 'COMMON',
    category: 'combat',
    shortDesc: '+2 DEF when playing Guard in Awakening (HP <= 3).',
    effectValue: (lv) => `+${2 + (lv - 1)} Awakening DEF`,
    baseCost: 30,
    maxLevel: 5,
  },
  {
    id: 'chain-weaver',
    name: 'Chain Weaver',
    rarity: 'MYTHIC',
    category: 'combat',
    shortDesc: 'Chain x2 bonus increases from +2 to +3.',
    effectValue: (lv) => `+${3 + (lv - 1)} Chain x2`,
    baseCost: 30,
    maxLevel: 5,
  },
  {
    id: 'sovereigns-echo',
    name: "Sovereign's Echo",
    rarity: 'LEGENDARY',
    category: 'shadow',
    shortDesc: 'Once per battle on win: extract 1 destroyed foe as a -20% monochrome Shadow.',
    effectValue: (tier) => `Extract 1x/Battle (-20% Frozen)${tier >= 5 ? ' · 2 Slots' : ''}`,
    baseCost: 50,
    maxLevel: 5,
  },
  {
    id: 'collectors-focus',
    name: "Collector's Focus",
    rarity: 'RARE',
    category: 'utility',
    shortDesc: 'Duplicate card conversion yields +25% extra Cores.',
    effectValue: (tier) => `+${25 + (tier - 1) * 10}% Dup Cores`,
    baseCost: 30,
    maxLevel: 5,
  },
  {
    id: 'gatebreaker',
    name: 'Gatebreaker',
    rarity: 'MYTHIC',
    category: 'utility',
    shortDesc: '+5 Bonus RP & +10% Core yield from Scenario stages.',
    effectValue: (tier) => `+${5 + (tier - 1) * 2} RP · +${10 + (tier - 1) * 5}% Cores`,
    baseCost: 30,
    maxLevel: 5,
  },
];

export interface RankTransitionNotice {
  from: PlayerRank;
  to: PlayerRank;
  type: 'PROMOTION' | 'DEMOTION';
}

export interface PlayerState {
  username: string;
  rank: PlayerRank;
  ladderRank: string;
  rp: number;
  wins: number;
  losses: number;
  peakRank: PlayerRank;
  peakRp: number;
  seasonNumber: number;
  seasonDay: number;
  seasonTotalDays: number;
  seasonNewGodsAscended: number;
  ascensionStatus: AscensionStatus;
  godTier: DivinePantheonRank | null;
  lastRankTransition: RankTransitionNotice | null;
  atk: number;
  def: number;
  cores: number;
  streak: number;
  watchers: number;
  scenarioDay: number;
  scenarioTotalDays: number;
  scenarioTitle: string;
  hiddenRuleRevealed: boolean;
  hiddenRuleText: string;
  lastDuelResult: string | null;
  scanlinesEnabled: boolean;
  particlesEnabled: boolean;
  deck: ShadowCard[];
  deckSlots: (string | null)[];
  unlockedFoils: CardFoilId[];
  equippedFoil: CardFoilId;
  equippedSkillIds: string[];
  skillLevels: Record<string, number>;
  ownedSkillIds?: string[];
  skillCooldowns?: Record<string, number>;
  rankSkillChoices?: Record<string, string>;
  dynamicSkills?: DynamicSkillDef[];
  packOpenCount: number;
  livingCardArt?: boolean;
  storeUnlocks?: string[];
  storeGiftedItems?: string[];
  eliteAuraUnlocked?: boolean;
  emotePackUnlocked?: boolean;
  founderBundleUnlocked?: boolean;
}

export interface TelegramWebApp {
  initData?: string;
  ready: () => void;
  expand: () => void;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openInvoice?: (
    url: string,
    callback?: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void,
  ) => void;
  initDataUnsafe?: {
    user?: {
      username?: string;
      first_name?: string;
    };
  };
}

export function getCardRole(special: CardSpecial): CardRole {
  if (special === 'Pierce' || special === 'Double Attack') return 'STRIKE';
  if (special === 'Shield') return 'GUARD';
  return 'CHANNEL';
}

export function getCardEffectText(
  special: CardSpecial,
  rarity?: CardRarity,
  mythicPenalty?: string,
): string {
  if (rarity === 'COMMON' || rarity === 'RARE') {
    return 'No Effect · Base stats only';
  }
  let base: string;
  switch (special) {
    case 'Double Attack':
      base = '+2 ATK strike and +2 Empower';
      break;
    case 'Pierce':
      base = 'Ignores 60% enemy Guard DEF';
      break;
    case 'Shield':
      base = 'Grants +2 Ward & +2 Guard DEF';
      break;
    case 'Drain':
      base = '+1 ATK and siphons 1 Core HP';
      break;
    case 'Heal':
      base = 'Restores +2 Core & Card HP';
      break;
    case 'Steal':
      base = 'Steals enemy Guard DEF bonus';
      break;
  }
  if (rarity === 'MYTHIC' || rarity === 'EPIC') {
    return `${base} · Penalty: ${mythicPenalty ?? 'Recoil -1 Core'}`;
  }
  if (rarity === 'SHADOW') {
    return `${base} · Any Role (1x/Duel)`;
  }
  if (rarity === 'LEGENDARY') {
    return `${base} · Pack Exclusive`;
  }
  return base;
}

export function getCardDisplayHp(card: { atk: number; def: number; hp?: number }): number {
  if (typeof card.hp === 'number') return card.hp;
  return 6 + card.def * 2 + Math.floor(card.atk / 2);
}

export const INITIAL_DECK: ShadowCard[] = [
  {
    id: 'c1',
    name: 'No-Color Dog',
    rarity: 'SHADOW',
    cost: 4,
    power: 'ATK 18',
    atk: 6,
    def: 3,
    hp: 13,
    special: 'Double Attack',
    penaltyTag: 'FROZEN -20%',
    artSourceName: 'No-Color Dog',
    starTier: 4,
    upgradeLevel: 0,
    equipped: true,
  },
  {
    id: 'c2',
    name: 'Hoodie Void Kid',
    rarity: 'MYTHIC',
    cost: 3,
    power: 'DRAIN',
    atk: 5,
    def: 3,
    hp: 12,
    special: 'Drain',
    mythicPenalty: 'Recoil -1 Core',
    starTier: 3,
    upgradeLevel: 0,
    equipped: true,
  },
  {
    id: 'c3',
    name: 'Fridge-Box Paladin',
    rarity: 'RARE',
    cost: 3,
    power: 'GUARD',
    atk: 3,
    def: 5,
    hp: 14,
    special: 'Shield',
    starTier: 2,
    upgradeLevel: 0,
    equipped: true,
  },
  {
    id: 'c4',
    name: 'Fang Wolf in a Tie',
    rarity: 'COMMON',
    cost: 1,
    power: 'ATK 7',
    atk: 4,
    def: 2,
    hp: 10,
    special: 'Pierce',
    starTier: 0,
    upgradeLevel: 0,
    equipped: false,
  },
  {
    id: 'c5',
    name: 'Screaming Teapot Wizard',
    rarity: 'RARE',
    cost: 2,
    power: 'BASE',
    atk: 2,
    def: 4,
    hp: 12,
    special: 'Heal',
    starTier: 1,
    upgradeLevel: 0,
    equipped: false,
  },
];

export const INITIAL_PLAYER_STATE: PlayerState = {
  username: '@SungJin',
  rank: 'E',
  ladderRank: '#8,912',
  rp: 420,
  wins: 14,
  losses: 6,
  peakRank: 'E',
  peakRp: 420,
  seasonNumber: 1,
  seasonDay: 42,
  seasonTotalDays: SEASON_LENGTH_DAYS,
  seasonNewGodsAscended: 4,
  ascensionStatus: 'NONE',
  godTier: null,
  lastRankTransition: null,
  atk: 14,
  def: 11,
  cores: 120,
  streak: 2,
  watchers: 3,
  scenarioDay: 3,
  scenarioTotalDays: 7,
  scenarioTitle: 'THE CRIMSON GATE',
  hiddenRuleRevealed: false,
  hiddenRuleText: 'Shadow & Turn 3 strikes deal +2 escalation damage.',
  lastDuelResult: null,
  scanlinesEnabled: true,
  particlesEnabled: true,
  deck: INITIAL_DECK,
  deckSlots: ['c1', 'c2', 'c3', null, null],
  unlockedFoils: ['none'],
  equippedFoil: 'none',
  equippedSkillIds: ['emerald-chalice', 'iron-surge'],
  skillLevels: {
    'shadow-affinity': 1,
    'prophets-eye': 1,
    'blade-resonance': 1,
    'aegis-ward': 1,
    'chain-weaver': 1,
    'sovereigns-echo': 1,
    'collectors-focus': 1,
    gatebreaker: 1,
    'emerald-chalice': 1,
    'iron-surge': 1,
    'astral-swap': 1,
    'shatter-curse': 1,
  },
  ownedSkillIds: [
    'shadow-affinity',
    'prophets-eye',
    'blade-resonance',
    'aegis-ward',
    'chain-weaver',
    'sovereigns-echo',
    'collectors-focus',
    'gatebreaker',
    'emerald-chalice',
    'iron-surge',
    'astral-swap',
    'shatter-curse',
  ],
  skillCooldowns: {},
  rankSkillChoices: {},
  packOpenCount: 0,
  livingCardArt: false,
  storeUnlocks: [],
  storeGiftedItems: [],
  eliteAuraUnlocked: false,
  emotePackUnlocked: false,
  founderBundleUnlocked: false,
};

export interface ParticleSeed {
  id: number;
  leftPct: number;
  topPct: number;
  durationSec: number;
  delaySec: number;
  sizePx: number;
  tint: 'purple' | 'cyan' | 'amber';
  angleDeg: number;
  radiusPx: number;
}

export const SYSTEM_PARTICLES: ParticleSeed[] = Array.from({ length: 3 }, (_, idx) => ({
  id: idx,
  leftPct: 16 + ((idx * 23) % 68),
  topPct: 20 + ((idx * 21) % 60),
  durationSec: 10 + (idx % 3) * 2.5,
  delaySec: -((idx * 2.1) % 9),
  sizePx: 2 + (idx % 2),
  tint: idx % 3 === 0 ? 'amber' : idx % 2 === 0 ? 'cyan' : 'purple',
  angleDeg: Math.round((idx * 360) / 3 + (idx % 2) * 18),
  radiusPx: 118 + (idx % 3) * 22,
}));

export interface VortexStreamSeed {
  id: number;
  d: string;
  ribbonPath: string;
  palette: 'cyan' | 'violet' | 'crimson';
  strokeWidth: number;
  opacity: number;
  durationSec: number;
  delaySec: number;
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export const BLACK_HOLE_VORTEX_STREAMS: VortexStreamSeed[] = Array.from(
  { length: 22 },
  (_, idx) => {
    const cx = 200;
    const cy = 220;
    const r1 = seededUnit(idx * 3 + 1);
    const r2 = seededUnit(idx * 3 + 2);
    const r3 = seededUnit(idx * 3 + 3);
    const angle = (idx / 22) * Math.PI * 2 + (r1 - 0.5) * 0.22;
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

    // Tapered filled ribbon polygon that widens on outer rim and narrows into singularity
    const perpX = -Math.sin(angle) * (3.2 + r1 * 2.5);
    const perpY = Math.cos(angle) * (3.2 + r1 * 2.5);
    const sx2 = startX + perpX;
    const sy2 = startY + perpY;

    const palette: VortexStreamSeed['palette'] =
      idx % 4 === 0 ? 'crimson' : idx % 2 === 0 ? 'cyan' : 'violet';

    return {
      id: idx,
      d: `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${cx} ${cy}`,
      ribbonPath: `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${cx} ${cy} C ${(cp2x + perpX * 0.25).toFixed(1)} ${(cp2y + perpY * 0.25).toFixed(1)}, ${(cp1x + perpX * 0.6).toFixed(1)} ${(cp1y + perpY * 0.6).toFixed(1)}, ${sx2.toFixed(1)} ${sy2.toFixed(1)} Z`,
      palette,
      strokeWidth: Number((1.1 + r1 * 0.85).toFixed(2)),
      opacity: Number((0.28 + r2 * 0.36).toFixed(2)),
      durationSec: Number((12 + r3 * 6).toFixed(2)),
      delaySec: Number((-(r1 * 8)).toFixed(2)),
    };
  },
);

export function getCappedDevicePixelRatio(rawDpr = 1, deviceMemoryGb?: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= 1) return 1;
  if (typeof deviceMemoryGb === 'number' && deviceMemoryGb <= 4) return 1;
  return Math.min(1, rawDpr);
}

export function safeParseTelegramPayload<T = unknown>(raw: unknown): T | null {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('!')) {
      return null;
    }
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return null;
    }
  }
  if (raw && typeof raw === 'object') {
    return raw as T;
  }
  return null;
}

export function installTelegramWebViewGuard(): () => void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => {};
  }
  const onMessageGuard = (ev: MessageEvent) => {
    if (typeof ev.data === 'string' && ev.data.trimStart().startsWith('!')) {
      try {
        JSON.parse(ev.data);
      } catch {
        ev.stopImmediatePropagation?.();
      }
    }
  };
  window.addEventListener('message', onMessageGuard, true);
  return () => {
    window.removeEventListener?.('message', onMessageGuard, true);
  };
}

export function initTelegramMiniApp(tg?: TelegramWebApp): string | null {
  if (!tg) return null;
  try {
    tg.ready();
    tg.expand();
    if (tg.disableVerticalSwipes) {
      tg.disableVerticalSwipes();
    }
    tg.setHeaderColor?.('#080516');
    tg.setBackgroundColor?.('#080516');
  } catch {
    // Ignore malformed WebView bridge calls
  }
  const user = tg.initDataUnsafe?.user;
  if (user?.username) return `@${user.username}`;
  if (user?.first_name) return user.first_name;
  return null;
}

export function getRankOrderIndex(rank: PlayerRank): number {
  return RANK_TIERS.findIndex((t) => t.rank === rank);
}

export function getRankTierInfo(rank: PlayerRank): RankTierInfo {
  return RANK_TIERS.find((t) => t.rank === rank) ?? RANK_TIERS[0]!;
}

export function getRankForRp(rp: number, ascensionCleared = false): PlayerRank {
  if (ascensionCleared && rp >= 7000) return 'ASCENDED';
  if (rp >= 5000) return 'S';
  if (rp >= 3500) return 'A';
  if (rp >= 2200) return 'B';
  if (rp >= 1200) return 'C';
  if (rp >= 500) return 'D';
  return 'E';
}

export function getNextRankThreshold(rank: PlayerRank, rp: number): {
  currentFloor: number;
  nextFloor: number;
  nextTitle: string;
  progressRatio: number;
} {
  if (rank === 'ASCENDED') {
    return {
      currentFloor: 7000,
      nextFloor: 9000,
      nextTitle: 'Pantheon Absolute',
      progressRatio: Math.max(0.12, Math.min(1, (rp - 7000) / 2000)),
    };
  }
  const idx = getRankOrderIndex(rank);
  const current = RANK_TIERS[idx]!;
  const next = RANK_TIERS[Math.min(RANK_TIERS.length - 1, idx + 1)]!;
  const span = Math.max(1, next.minRp - current.minRp);
  const ratio = Math.max(0.04, Math.min(1, (rp - current.minRp) / span));
  return {
    currentFloor: current.minRp,
    nextFloor: next.minRp,
    nextTitle: next.title,
    progressRatio: ratio,
  };
}

export function calculateRpChange(opts: {
  won: boolean;
  isDraw?: boolean;
  playerRank: PlayerRank;
  opponentRank: PlayerRank;
  winStreak: number;
  is2v2?: boolean;
}): {
  rpDelta: number;
  baseDelta: number;
  upsetBonus: boolean;
  streakBonus: number;
  teamBonus: number;
} {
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
      teamBonus,
    };
  }

  // Loss: -15 base, -20 vs lower rank, -10 vs higher rank
  const lossDelta = oIdx < pIdx ? -20 : oIdx > pIdx ? -10 : -15;
  return {
    rpDelta: lossDelta,
    baseDelta: lossDelta,
    upsetBonus: false,
    streakBonus: 0,
    teamBonus: 0,
  };
}

export function getS_RankLeaderboard(player: Pick<PlayerState, 'username' | 'rank' | 'rp' | 'wins' | 'losses' | 'streak'>): LeaderboardEntry[] {
  const entries = GLOBAL_S_RANK_LADDER.map((e) => ({ ...e, isPlayer: false }));
  if (player.rp >= 5000 || player.rank === 'S' || player.rank === 'ASCENDED') {
    entries.push({
      username: player.username,
      rank: player.rank,
      rp: player.rp,
      wins: player.wins,
      losses: player.losses,
      streak: player.streak,
      isPlayer: true,
    });
  }
  return entries.sort((a, b) => b.rp - a.rp);
}

export function isPlayerAscensionEligible(
  player: Pick<
    PlayerState,
    'rank' | 'rp' | 'seasonDay' | 'seasonTotalDays' | 'ascensionStatus' | 'seasonNewGodsAscended'
  >,
): boolean {
  if (player.ascensionStatus === 'ASCENDED' || player.ascensionStatus === 'DECLINED') return false;
  if ((player.seasonNewGodsAscended ?? 0) >= SEASON_NEW_GODS_CAP) return false;
  const isSRank = player.rank === 'S' || player.rp >= 5000;
  return isSRank && player.seasonDay >= player.seasonTotalDays;
}

export function getEstimatedLadderRank(rp: number, rank: PlayerRank): string {
  if (rank === 'ASCENDED') return '#1–15 PANTHEON';
  if (rp >= 5000) {
    const pos = Math.max(1, 50 - Math.floor((rp - 5000) / 45));
    return `#${pos} S-RANK`;
  }
  const est = Math.max(51, Math.round(9800 - rp * 1.85));
  return `#${est.toLocaleString('en-US')}`;
}

export const REVEAL_RULE_CORE_COST = 15;

export function getRevealRuleCost(state: PlayerState): number {
  const hasProphet = (state.equippedSkillIds ?? []).includes('prophets-eye');
  if (!hasProphet) return REVEAL_RULE_CORE_COST;
  const lv = state.skillLevels?.['prophets-eye'] ?? 1;
  return Math.max(5, REVEAL_RULE_CORE_COST - Math.min(10, lv * 2));
}

export function revealHiddenRule(state: PlayerState): PlayerState {
  const cost = getRevealRuleCost(state);
  if (state.hiddenRuleRevealed || state.cores < cost) {
    return state;
  }
  return {
    ...state,
    cores: state.cores - cost,
    hiddenRuleRevealed: true,
  };
}

function withUpdatedRpAndRank(
  state: PlayerState,
  nextRpRaw: number,
  ascensionCleared = state.rank === 'ASCENDED',
): PlayerState {
  const nextRp = Math.max(0, nextRpRaw);
  const nextRank = getRankForRp(nextRp, ascensionCleared);
  const prevIdx = getRankOrderIndex(state.rank);
  const nextIdx = getRankOrderIndex(nextRank);
  const peakIdx = getRankOrderIndex(state.peakRank);
  const transition: RankTransitionNotice | null =
    nextIdx > prevIdx
      ? { from: state.rank, to: nextRank, type: 'PROMOTION' }
      : nextIdx < prevIdx
        ? { from: state.rank, to: nextRank, type: 'DEMOTION' }
        : state.lastRankTransition;

  const nextPeakRp = Math.max(state.peakRp ?? state.rp, nextRp);
  const nextPeakRank = nextIdx > peakIdx ? nextRank : state.peakRank;
  const nextEligible =
    nextRank === 'S' &&
    state.seasonDay >= state.seasonTotalDays &&
    state.ascensionStatus === 'NONE'
      ? 'ELIGIBLE'
      : state.ascensionStatus;

  return {
    ...state,
    rp: nextRp,
    rank: nextRank,
    peakRp: nextPeakRp,
    peakRank: nextPeakRank,
    ladderRank: getEstimatedLadderRank(nextRp, nextRank),
    ascensionStatus: nextEligible,
    lastRankTransition: transition,
  };
}

export function advanceScenarioDay(state: PlayerState): PlayerState {
  const nextDay =
    state.scenarioDay >= state.scenarioTotalDays ? 1 : state.scenarioDay + 1;
  const nextSeasonDay = Math.min(state.seasonTotalDays, (state.seasonDay ?? 1) + 1);
  const gateEquipped = (state.equippedSkillIds ?? []).includes('gatebreaker');
  const gateTier = state.skillLevels?.['gatebreaker'] ?? 1;
  const rpBonus = 15 + (gateEquipped ? 5 + (gateTier - 1) * 2 : 0);

  const progressed = withUpdatedRpAndRank({
    ...state,
    scenarioDay: nextDay,
    seasonDay: nextSeasonDay,
    cores: state.cores + 15,
    streak: state.streak + 1,
    wins: state.wins + 1,
  }, state.rp + rpBonus);

  return progressed;
}

export function openQuickPack(state: PlayerState, cost = 40): PlayerState {
  if (state.cores < cost) return state;
  return {
    ...state,
    cores: state.cores - cost,
  };
}

export function applyColiseumOutcome(
  state: PlayerState,
  opts: {
    won: boolean;
    isDraw?: boolean;
    coresDelta: number;
    rpDelta?: number;
    opponentRank?: PlayerRank;
    mode?: ArenaMode;
    fromScenario?: boolean;
  },
): PlayerState {
  const nextDay =
    opts.won && opts.fromScenario
      ? state.scenarioDay >= state.scenarioTotalDays
        ? 1
        : state.scenarioDay + 1
      : state.scenarioDay;
  const nextSeasonDay = Math.min(state.seasonTotalDays, (state.seasonDay ?? 1) + 1);
  const rpCalc =
    typeof opts.rpDelta === 'number'
      ? { rpDelta: opts.rpDelta }
      : calculateRpChange({
          won: opts.won,
          isDraw: opts.isDraw,
          playerRank: state.rank,
          opponentRank: opts.opponentRank ?? 'B',
          winStreak: state.streak,
          is2v2: opts.mode === '2v2',
        });

  const rpDelta = rpCalc.rpDelta;
  const modeLabel = opts.mode === '2v2' ? '2v2 Twin Vessel' : '@Vex';
  const rpText = `${rpDelta >= 0 ? '+' : ''}${rpDelta} RP`;

  const updated = withUpdatedRpAndRank(
    {
      ...state,
      cores: Math.max(0, state.cores + opts.coresDelta),
      wins: opts.isDraw ? state.wins : opts.won ? state.wins + 1 : state.wins,
      losses: opts.isDraw ? state.losses : opts.won ? state.losses : state.losses + 1,
      streak: opts.isDraw ? state.streak : opts.won ? state.streak + 1 : 0,
      scenarioDay: nextDay,
      seasonDay: nextSeasonDay,
      lastDuelResult: opts.isDraw
        ? `Draw vs ${modeLabel} · 0 RP`
        : opts.won
          ? `Victory vs ${modeLabel}! +${opts.coresDelta} Cores · ${rpText}`
          : `Defeated by ${modeLabel} · ${rpText}`,
    },
    state.rp + rpDelta,
  );

  return updated;
}

export function acceptAscension(state: PlayerState): PlayerState {
  return {
    ...state,
    ascensionStatus: 'IN_TRIAL',
  };
}

export function declineAscension(state: PlayerState): PlayerState {
  return {
    ...state,
    ascensionStatus: 'DECLINED',
    lastDuelResult: 'Declined Ascension · Remained S-Rank Monarch.',
  };
}

export function completeFinalTrial(state: PlayerState, won: boolean): PlayerState {
  if (!won) {
    return {
      ...state,
      ascensionStatus: 'ELIGIBLE',
      losses: state.losses + 1,
      streak: 0,
      lastDuelResult: 'Final Ascension Trial failed — regroup before re-entering.',
    };
  }
  const ascendedRp = Math.max(7000, state.rp + 250);
  const nextGodsCount = Math.min(SEASON_NEW_GODS_CAP, (state.seasonNewGodsAscended ?? 0) + 1);
  return withUpdatedRpAndRank(
    {
      ...state,
      wins: state.wins + 1,
      streak: state.streak + 1,
      cores: state.cores + 250,
      ascensionStatus: 'ASCENDED',
      seasonNewGodsAscended: nextGodsCount,
      godTier: 'Watchers',
      lastDuelResult: 'ASCENDED! Cosmic Monarch Crown bound in the Pantheon.',
    },
    ascendedRp,
    true,
  );
}

export function startNewSeason(state: PlayerState): PlayerState {
  const nextSeason = (state.seasonNumber ?? 1) + 1;
  if (state.rank === 'ASCENDED') {
    return {
      ...state,
      seasonNumber: nextSeason,
      seasonDay: 1,
      seasonNewGodsAscended: 0,
      streak: 0,
      lastDuelResult: `Season ${nextSeason} dawned · Pantheon seat preserved.`,
    };
  }
  // Soft-reset mortal RP toward seasonal reset floor while preserving Peak Rank & W/L legacy
  const softResetRp = Math.max(0, Math.round(state.rp * 0.6));
  return withUpdatedRpAndRank(
    {
      ...state,
      seasonNumber: nextSeason,
      seasonDay: 1,
      seasonNewGodsAscended: 0,
      streak: 0,
      ascensionStatus: 'NONE',
      lastDuelResult: `Season ${nextSeason} opened (${softResetRp} RP soft-reset).`,
    },
    softResetRp,
    false,
  );
}

export function dismissRankTransition(state: PlayerState): PlayerState {
  if (!state.lastRankTransition) return state;
  return { ...state, lastRankTransition: null };
}

function syncDeckEquippedFlags(
  deck: ShadowCard[],
  slots: (string | null)[],
): ShadowCard[] {
  const equippedSet = new Set(slots.filter((id): id is string => id !== null));
  return deck.map((c) => ({ ...c, equipped: equippedSet.has(c.id) }));
}

export function getNormalizedDeckSlots(state: PlayerState): (string | null)[] {
  const deckIds = new Set(state.deck.map((c) => c.id));
  const seen = new Set<string>();
  const raw = Array.from({ length: MAX_DECK_SLOTS }, (_, i) => {
    const id = state.deckSlots?.[i] ?? null;
    if (!id || !deckIds.has(id) || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
  return raw;
}

export function getShadowSlotOccupied(state: PlayerState, candidateCardId: string): boolean {
  const candidate = state.deck.find((c) => c.id === candidateCardId);
  if (!candidate) return false;
  const slots = getNormalizedDeckSlots(state);
  if (candidate.rarity === 'SHADOW') {
    const existingShadowInDeck = state.deck.find(
      (c) => c.id !== candidate.id && c.rarity === 'SHADOW' && slots.includes(c.id),
    );
    if (existingShadowInDeck) return true;
  }
  return slots.every((id) => id !== null);
}

export function extractAndEquipShadow(
  state: PlayerState,
  extracted: ShadowCard,
): PlayerState {
  const withoutDup = state.deck.filter((c) => c.id !== extracted.id);
  const currentSlots = getNormalizedDeckSlots(state).map((id) =>
    id === extracted.id ? null : id,
  );

  const existingShadowIdx = currentSlots.findIndex((id) => {
    if (!id) return false;
    const card = withoutDup.find((c) => c.id === id);
    return card?.rarity === 'SHADOW';
  });

  const firstEmptyIdx = currentSlots.findIndex((id) => id === null);
  const targetSlot = existingShadowIdx >= 0 ? existingShadowIdx : firstEmptyIdx;

  const nextSlots = [...currentSlots];
  if (targetSlot >= 0) {
    nextSlots[targetSlot] = extracted.id;
  }
  const nextDeck = syncDeckEquippedFlags(
    [{ ...extracted, equipped: targetSlot >= 0 }, ...withoutDup],
    nextSlots,
  );

  return {
    ...state,
    deck: nextDeck,
    deckSlots: nextSlots,
  };
}

export function toggleDeckCardSlot(
  state: PlayerState,
  cardId: string,
  preferredSlotIdx?: number,
): {
  nextState: PlayerState;
  action: 'equipped' | 'unequipped' | 'replaced' | 'blocked';
  slotIndex: number;
  message: string;
} {
  const card = state.deck.find((c) => c.id === cardId);
  if (!card) {
    return { nextState: state, action: 'blocked', slotIndex: -1, message: 'Card not found.' };
  }

  const slots = getNormalizedDeckSlots(state);
  const currentSlotIdx = slots.indexOf(cardId);

  if (currentSlotIdx >= 0) {
    const filledCount = slots.filter((s) => s !== null).length;
    if (filledCount <= 1) {
      return {
        nextState: state,
        action: 'blocked',
        slotIndex: currentSlotIdx,
        message: 'At least 1 vessel must remain equipped.',
      };
    }
    const nextSlots = [...slots];
    nextSlots[currentSlotIdx] = null;
    return {
      nextState: {
        ...state,
        deckSlots: nextSlots,
        deck: syncDeckEquippedFlags(state.deck, nextSlots),
      },
      action: 'unequipped',
      slotIndex: currentSlotIdx,
      message: `Unequipped ${card.name}`,
    };
  }

  if (card.rarity === 'SHADOW') {
    const occupiedShadowIdx = slots.findIndex((id) => {
      if (!id) return false;
      const c = state.deck.find((d) => d.id === id);
      return c?.rarity === 'SHADOW';
    });
    if (occupiedShadowIdx >= 0) {
      const nextSlots = [...slots];
      nextSlots[occupiedShadowIdx] = cardId;
      return {
        nextState: {
          ...state,
          deckSlots: nextSlots,
          deck: syncDeckEquippedFlags(state.deck, nextSlots),
        },
        action: 'replaced',
        slotIndex: occupiedShadowIdx,
        message: `Shadow Slot replaced with ${card.name}`,
      };
    }
  }

  if (
    typeof preferredSlotIdx === 'number' &&
    preferredSlotIdx >= 0 &&
    preferredSlotIdx < MAX_DECK_SLOTS &&
    slots[preferredSlotIdx] === null
  ) {
    const nextSlots = [...slots];
    nextSlots[preferredSlotIdx] = cardId;
    return {
      nextState: {
        ...state,
        deckSlots: nextSlots,
        deck: syncDeckEquippedFlags(state.deck, nextSlots),
      },
      action: 'equipped',
      slotIndex: preferredSlotIdx,
      message: `Equipped ${card.name} in Slot ${preferredSlotIdx + 1}`,
    };
  }

  const firstEmptyIdx = slots.findIndex((id) => id === null);
  if (firstEmptyIdx >= 0) {
    const nextSlots = [...slots];
    nextSlots[firstEmptyIdx] = cardId;
    return {
      nextState: {
        ...state,
        deckSlots: nextSlots,
        deck: syncDeckEquippedFlags(state.deck, nextSlots),
      },
      action: 'equipped',
      slotIndex: firstEmptyIdx,
      message: `Equipped ${card.name} in Slot ${firstEmptyIdx + 1}`,
    };
  }

  if (
    typeof preferredSlotIdx !== 'number' ||
    preferredSlotIdx < 0 ||
    preferredSlotIdx >= MAX_DECK_SLOTS
  ) {
    return {
      nextState: {
        ...state,
        deckSlots: slots,
        deck: syncDeckEquippedFlags(state.deck, slots),
      },
      action: 'blocked',
      slotIndex: -1,
      message: 'Deck is full (5/5)',
    };
  }

  const nextSlots = [...slots];
  nextSlots[preferredSlotIdx] = cardId;
  return {
    nextState: {
      ...state,
      deckSlots: nextSlots,
      deck: syncDeckEquippedFlags(state.deck, nextSlots),
    },
    action: 'replaced',
    slotIndex: preferredSlotIdx,
    message: `Replaced Slot ${preferredSlotIdx + 1} with ${card.name}`,
  };
}

export function toggleDeckCard(state: PlayerState, cardId: string): PlayerState {
  return toggleDeckCardSlot(state, cardId).nextState;
}

export function sacrificeDeckCard(
  state: PlayerState,
  cardId: string,
): { nextState: PlayerState; sacrificed: ShadowCard | null; coresGained: number } {
  if (state.deck.length <= 1) {
    return { nextState: state, sacrificed: null, coresGained: 0 };
  }
  const target = state.deck.find((c) => c.id === cardId);
  if (!target) {
    return { nextState: state, sacrificed: null, coresGained: 0 };
  }
  const coresGained = target.rarity === 'SHADOW' ? 35 : 25;
  const remaining = state.deck.filter((c) => c.id !== cardId);
  const clearedSlots: (string | null)[] = getNormalizedDeckSlots(state).map((id) =>
    id === cardId ? null : id,
  );
  const nextSlots: (string | null)[] =
    clearedSlots.every((id) => id === null) && remaining[0]
      ? [remaining[0].id, ...clearedSlots.slice(1)]
      : clearedSlots;
  const normalized = syncDeckEquippedFlags(remaining, nextSlots);

  return {
    nextState: {
      ...state,
      cores: state.cores + coresGained,
      deck: normalized,
      deckSlots: nextSlots,
    },
    sacrificed: target,
    coresGained,
  };
}

export const MAX_CARD_UPGRADE_LEVEL = 5;

export const BURN_RARITY_GAIN_PCT: Record<CardRarity, number> = {
  COMMON: 0.01,
  RARE: 0.02,
  MYTHIC: 0.035,
  EPIC: 0.035,
  SHADOW: 0.025,
  LEGENDARY: 0.05,
};

export function getCardBaseStats(card: ShadowCard): {
  baseAtk: number;
  baseDef: number;
  baseHp: number;
} {
  return {
    baseAtk: card.baseAtk ?? card.atk,
    baseDef: card.baseDef ?? card.def,
    baseHp: card.baseHp ?? getCardDisplayHp(card),
  };
}

export function getCardStatCaps(card: ShadowCard): {
  capAtk: number;
  capDef: number;
  capHp: number;
} {
  const { baseAtk, baseDef, baseHp } = getCardBaseStats(card);
  return {
    capAtk: Math.floor(baseAtk * 1.25),
    capDef: Math.floor(baseDef * 1.25),
    capHp: Math.floor(baseHp * 1.25),
  };
}

export function canBurnCardToUpgrade(
  target: ShadowCard,
  fodder: ShadowCard,
  deckLength: number,
): { allowed: boolean; reason?: string } {
  if (deckLength <= 1) {
    return { allowed: false, reason: 'Cannot burn your last remaining card.' };
  }
  if (target.id === fodder.id) {
    return { allowed: false, reason: 'Cannot burn a card into itself.' };
  }
  if (target.rarity === 'SHADOW') {
    return { allowed: false, reason: 'Shadow cards are FROZEN -20% and cannot be upgraded.' };
  }
  const effectiveMaxCap = Math.max(0, Math.min(MAX_CARD_UPGRADE_LEVEL, target.maxUpgradeCap ?? MAX_CARD_UPGRADE_LEVEL));
  if ((target.upgradeLevel ?? 0) >= effectiveMaxCap) {
    return { allowed: false, reason: `Max upgrade level (${effectiveMaxCap}/${effectiveMaxCap}) reached.` };
  }
  if (
    target.rarity === 'LEGENDARY' &&
    fodder.rarity !== 'LEGENDARY' &&
    fodder.rarity !== 'MYTHIC' &&
    fodder.rarity !== 'EPIC'
  ) {
    return { allowed: false, reason: 'Legendary cards require Legendary or Mythic fodder.' };
  }
  const { capAtk, capDef, capHp } = getCardStatCaps(target);
  const curHp = getCardDisplayHp(target);
  if (target.atk >= capAtk && target.def >= capDef && curHp >= capHp) {
    return { allowed: false, reason: 'All stats are already at the +25% upgrade cap.' };
  }
  return { allowed: true };
}

export interface BurnUpgradePreview {
  allowed: boolean;
  reason?: string;
  gainAtk: number;
  gainDef: number;
  gainHp: number;
  nextAtk: number;
  nextDef: number;
  nextHp: number;
  nextLevel: number;
}

export function previewCardBurnUpgrade(
  target: ShadowCard,
  fodder: ShadowCard,
  deckLength = 2,
): BurnUpgradePreview {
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
      nextLevel: curLevel,
    };
  }

  const { baseAtk, baseDef, baseHp } = getCardBaseStats(target);
  const { capAtk, capDef, capHp } = getCardStatCaps(target);
  const rate = BURN_RARITY_GAIN_PCT[fodder.rarity] ?? 0.01;
  const baseTotal = baseAtk + baseDef + baseHp;
  const totalGain = baseTotal * rate;
  const role = getCardRole(target.special);

  const weights =
    role === 'STRIKE'
      ? { atk: 0.6, def: 0.2, hp: 0.2, primary: 'atk' as const }
      : role === 'GUARD'
        ? { atk: 0.2, def: 0.6, hp: 0.2, primary: 'def' as const }
        : { atk: 0.25, def: 0.25, hp: 0.5, primary: 'hp' as const };

  let rawAtkGain = Math.floor(totalGain * weights.atk);
  let rawDefGain = Math.floor(totalGain * weights.def);
  let rawHpGain = Math.floor(totalGain * weights.hp);

  // Enforce minimum +1 to the primary stat per burn
  if (weights.primary === 'atk' && rawAtkGain < 1) rawAtkGain = 1;
  if (weights.primary === 'def' && rawDefGain < 1) rawDefGain = 1;
  if (weights.primary === 'hp' && rawHpGain < 1) rawHpGain = 1;

  let nextAtk = Math.min(capAtk, target.atk + rawAtkGain);
  let nextDef = Math.min(capDef, target.def + rawDefGain);
  let nextHp = Math.min(capHp, curHp + rawHpGain);

  // If primary stat hit its +25% cap earlier, spill +1 to remaining uncapped stats so every burn visibly increases something
  if (nextAtk === target.atk && nextDef === target.def && nextHp === curHp) {
    const order: ('hp' | 'atk' | 'def')[] =
      role === 'STRIKE'
        ? ['hp', 'def', 'atk']
        : role === 'GUARD'
          ? ['hp', 'atk', 'def']
          : ['atk', 'def', 'hp'];
    for (const stat of order) {
      if (stat === 'atk' && nextAtk < capAtk) {
        nextAtk += 1;
        break;
      }
      if (stat === 'def' && nextDef < capDef) {
        nextDef += 1;
        break;
      }
      if (stat === 'hp' && nextHp < capHp) {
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
    nextLevel: Math.min(targetCap, curLevel + 1),
  };
}

export function burnCardToUpgrade(
  state: PlayerState,
  targetCardId: string,
  fodderCardId: string,
): {
  nextState: PlayerState;
  burnedCard: ShadowCard | null;
  updatedCard: ShadowCard | null;
  gainAtk: number;
  gainDef: number;
  gainHp: number;
  error?: string;
} {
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
      error: 'Selected cards not found in collection.',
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
      error: preview.reason ?? 'Upgrade blocked.',
    };
  }

  const { baseAtk, baseDef, baseHp } = getCardBaseStats(target);
  const updatedCard: ShadowCard = {
    ...target,
    baseAtk,
    baseDef,
    baseHp,
    atk: preview.nextAtk,
    def: preview.nextDef,
    hp: preview.nextHp,
    upgradeLevel: preview.nextLevel,
  };

  const remainingDeck = state.deck
    .filter((c) => c.id !== fodder.id)
    .map((c) => (c.id === target.id ? updatedCard : c));

  const clearedSlots: (string | null)[] = getNormalizedDeckSlots(state).map((id) =>
    id === fodder.id ? null : id,
  );
  const nextSlots: (string | null)[] =
    clearedSlots.every((id) => id === null) && remainingDeck[0]
      ? [remainingDeck[0].id, ...clearedSlots.slice(1)]
      : clearedSlots;
  const normalizedDeck = syncDeckEquippedFlags(remainingDeck, nextSlots);

  return {
    nextState: {
      ...state,
      deck: normalizedDeck,
      deckSlots: nextSlots,
    },
    burnedCard: fodder,
    updatedCard: normalizedDeck.find((c) => c.id === updatedCard.id) ?? updatedCard,
    gainAtk: preview.gainAtk,
    gainDef: preview.gainDef,
    gainHp: preview.gainHp,
  };
}

export interface MultiBurnPreview {
  allowed: boolean;
  reason?: string;
  gainAtk: number;
  gainDef: number;
  gainHp: number;
  nextAtk: number;
  nextDef: number;
  nextHp: number;
  nextLevel: number;
  acceptedFodderIds: string[];
}

export function previewMultiCardBurnUpgrade(
  state: PlayerState,
  targetCardId: string,
  fodderCardIds: string[],
): MultiBurnPreview {
  const target = state.deck.find((c) => c.id === targetCardId);
  if (!target) {
    return {
      allowed: false,
      reason: 'Target card not found.',
      gainAtk: 0,
      gainDef: 0,
      gainHp: 0,
      nextAtk: 0,
      nextDef: 0,
      nextHp: 0,
      nextLevel: 0,
      acceptedFodderIds: [],
    };
  }
  const uniqueIds = Array.from(new Set(fodderCardIds.filter((id) => id && id !== targetCardId)));
  if (uniqueIds.length === 0) {
    return {
      allowed: false,
      reason: 'Select at least 1 fuel card to burn.',
      gainAtk: 0,
      gainDef: 0,
      gainHp: 0,
      nextAtk: target.atk,
      nextDef: target.def,
      nextHp: getCardDisplayHp(target),
      nextLevel: target.upgradeLevel ?? 0,
      acceptedFodderIds: [],
    };
  }
  let working = state;
  let totalAtk = 0;
  let totalDef = 0;
  let totalHp = 0;
  const accepted: string[] = [];
  for (const fodderId of uniqueIds) {
    const step = burnCardToUpgrade(working, targetCardId, fodderId);
    if (step.error || !step.burnedCard || !step.updatedCard) {
      return {
        allowed: false,
        reason: step.error ?? 'Upgrade blocked.',
        gainAtk: totalAtk,
        gainDef: totalDef,
        gainHp: totalHp,
        nextAtk: target.atk + totalAtk,
        nextDef: target.def + totalDef,
        nextHp: getCardDisplayHp(target) + totalHp,
        nextLevel: (target.upgradeLevel ?? 0) + accepted.length,
        acceptedFodderIds: accepted,
      };
    }
    working = step.nextState;
    totalAtk += step.gainAtk;
    totalDef += step.gainDef;
    totalHp += step.gainHp;
    accepted.push(fodderId);
  }
  const finalCard = working.deck.find((c) => c.id === targetCardId) ?? target;
  return {
    allowed: true,
    gainAtk: totalAtk,
    gainDef: totalDef,
    gainHp: totalHp,
    nextAtk: finalCard.atk,
    nextDef: finalCard.def,
    nextHp: getCardDisplayHp(finalCard),
    nextLevel: finalCard.upgradeLevel ?? 0,
    acceptedFodderIds: accepted,
  };
}

export function burnMultipleCardsToUpgrade(
  state: PlayerState,
  targetCardId: string,
  fodderCardIds: string[],
): {
  nextState: PlayerState;
  burnedCards: ShadowCard[];
  updatedCard: ShadowCard | null;
  gainAtk: number;
  gainDef: number;
  gainHp: number;
  error?: string;
} {
  const uniqueIds = Array.from(new Set(fodderCardIds.filter((id) => id && id !== targetCardId)));
  if (uniqueIds.length === 0) {
    return {
      nextState: state,
      burnedCards: [],
      updatedCard: null,
      gainAtk: 0,
      gainDef: 0,
      gainHp: 0,
      error: 'Select at least 1 fuel card to burn.',
    };
  }
  let working = state;
  const burnedCards: ShadowCard[] = [];
  let gainAtk = 0;
  let gainDef = 0;
  let gainHp = 0;
  let updatedCard: ShadowCard | null = null;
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
        error: step.error ?? 'Upgrade blocked.',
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
    gainHp,
  };
}

export function unlockOrEquipFoil(
  state: PlayerState,
  foilId: CardFoilId,
): { nextState: PlayerState; unlockedNow: boolean; error?: string } {
  const catalogEntry = CARD_FOIL_CATALOG.find((f) => f.id === foilId);
  if (!catalogEntry) {
    return { nextState: state, unlockedNow: false, error: 'Unknown foil.' };
  }
  const unlockedList = state.unlockedFoils ?? ['none'];
  if (unlockedList.includes(foilId)) {
    return {
      nextState: { ...state, equippedFoil: foilId },
      unlockedNow: false,
    };
  }
  if (state.cores < catalogEntry.cost) {
    return {
      nextState: state,
      unlockedNow: false,
      error: `Need ${catalogEntry.cost} Cores to unlock ${catalogEntry.label}.`,
    };
  }
  return {
    nextState: {
      ...state,
      cores: state.cores - catalogEntry.cost,
      unlockedFoils: [...unlockedList, foilId],
      equippedFoil: foilId,
    },
    unlockedNow: true,
  };
}

export const PACK_CARD_POOL: Omit<ShadowCard, 'equipped'>[] = [
  {
    id: 'c4',
    name: 'Fang Wolf in a Tie',
    rarity: 'COMMON',
    cost: 1,
    power: 'ATK 7',
    atk: 4,
    def: 2,
    hp: 10,
    special: 'Pierce',
    starTier: 0,
  },
  {
    id: 'pack-common-sentinel',
    name: 'Sleepy Chain Turtle',
    rarity: 'COMMON',
    cost: 1,
    power: 'DEF 6',
    atk: 2,
    def: 4,
    hp: 11,
    special: 'Shield',
    starTier: 0,
  },
  {
    id: 'pack-rare-lancer',
    name: 'Tin-Can Ronin',
    rarity: 'RARE',
    cost: 2,
    power: 'ATK 12',
    atk: 5,
    def: 3,
    hp: 12,
    special: 'Pierce',
    starTier: 2,
  },
  {
    id: 'pack-rare-oracle',
    name: 'Bubble-Helm Diver',
    rarity: 'RARE',
    cost: 2,
    power: 'CTRL',
    atk: 3,
    def: 5,
    hp: 13,
    special: 'Shield',
    starTier: 1,
  },
  {
    id: 'pack-mythic-blade',
    name: 'Blindfolded Axe Cat',
    rarity: 'MYTHIC',
    cost: 3,
    power: 'ATK 17',
    atk: 6,
    def: 4,
    hp: 14,
    special: 'Double Attack',
    mythicPenalty: 'Recoil -1 Core',
    starTier: 3,
  },
  {
    id: 'pack-mythic-syphon',
    name: 'Mask-Selling Owl',
    rarity: 'MYTHIC',
    cost: 3,
    power: 'DRAIN',
    atk: 5,
    def: 4,
    hp: 13,
    special: 'Drain',
    mythicPenalty: 'Expose -1 DEF',
    starTier: 3,
  },
  {
    id: 'pack-shadow-tank',
    name: 'Paper-Bag Phantom',
    rarity: 'SHADOW',
    cost: 4,
    power: 'DEF 18',
    atk: 5,
    def: 6,
    hp: 16,
    special: 'Shield',
    penaltyTag: 'FROZEN -20%',
    artSourceName: 'Paper-Bag Phantom',
    starTier: 4,
  },
  {
    id: 'pack-legendary-monarch',
    name: 'Grinning Ember Imp',
    rarity: 'LEGENDARY',
    cost: 4,
    power: 'ATK 20',
    atk: 7,
    def: 5,
    hp: 15,
    special: 'Double Attack',
    starTier: 5,
  },
  {
    id: 'pack-warrior-yama',
    name: 'Brick-Back Yama',
    rarity: 'RARE',
    cost: 2,
    power: 'ATK 11',
    atk: 5,
    def: 3,
    hp: 12,
    special: 'Pierce',
    starTier: 2,
  },
  {
    id: 'pack-sentinel-goldfish',
    name: 'Goldfish Tank Guard',
    rarity: 'RARE',
    cost: 2,
    power: 'DEF 10',
    atk: 3,
    def: 4,
    hp: 12,
    special: 'Shield',
    starTier: 1,
  },
  {
    id: 'pack-sentinel-door',
    name: 'Two-Headed Door Golem',
    rarity: 'MYTHIC',
    cost: 3,
    power: 'DEF 15',
    atk: 3,
    def: 5,
    hp: 14,
    special: 'Shield',
    mythicPenalty: 'Recoil -1 Core',
    starTier: 3,
  },
  {
    id: 'pack-mage-jelly',
    name: 'Three-Eyed Jelly',
    rarity: 'LEGENDARY',
    cost: 4,
    power: 'HEAL',
    atk: 4,
    def: 4,
    hp: 14,
    special: 'Heal',
    starTier: 5,
  },
  {
    id: 'pack-mage-tv',
    name: 'Static TV Ghost',
    rarity: 'MYTHIC',
    cost: 3,
    power: 'STEAL',
    atk: 4,
    def: 3,
    hp: 13,
    special: 'Steal',
    mythicPenalty: 'Expose -1 DEF',
    starTier: 3,
  },
  {
    id: 'pack-shadow-cat',
    name: 'Inverted Cat',
    rarity: 'SHADOW',
    cost: 4,
    power: 'ATK 16',
    atk: 6,
    def: 3,
    hp: 13,
    special: 'Pierce',
    penaltyTag: 'FROZEN -20%',
    artSourceName: 'Inverted Cat',
    starTier: 4,
  },
  {
    id: 'pack-shadow-spiral',
    name: 'Spiral-Eye Mask',
    rarity: 'SHADOW',
    cost: 4,
    power: 'DRAIN',
    atk: 5,
    def: 4,
    hp: 14,
    special: 'Drain',
    penaltyTag: 'FROZEN -20%',
    artSourceName: 'Spiral-Eye Mask',
    starTier: 4,
  },
  {
    id: 'pack-shadow-statue',
    name: 'Cracked Statue',
    rarity: 'SHADOW',
    cost: 4,
    power: 'HEAL',
    atk: 4,
    def: 5,
    hp: 15,
    special: 'Heal',
    penaltyTag: 'FROZEN -20%',
    artSourceName: 'Cracked Statue',
    starTier: 3,
  },
  {
    id: 'pack-donut-monk',
    name: 'Sprinkles Donut Monk',
    rarity: 'RARE',
    cost: 2,
    power: 'HEAL',
    atk: 3,
    def: 4,
    hp: 13,
    special: 'Heal',
    starTier: 2,
  },
  {
    id: 'pack-duck-reaper',
    name: 'Rubber Duck Reaper',
    rarity: 'SHADOW',
    cost: 4,
    power: 'DRAIN',
    atk: 5,
    def: 4,
    hp: 14,
    special: 'Drain',
    penaltyTag: 'FROZEN -20%',
    artSourceName: 'Rubber Duck Reaper',
    starTier: 4,
  },
  {
    id: 'pack-cactus-cowboy',
    name: 'Pocket Cactus Cowboy',
    rarity: 'RARE',
    cost: 2,
    power: 'ATK 12',
    atk: 5,
    def: 3,
    hp: 12,
    special: 'Double Attack',
    starTier: 2,
  },
  {
    id: 'pack-sock-sorcerer',
    name: 'Sock Puppet Sorcerer',
    rarity: 'COMMON',
    cost: 1,
    power: 'STEAL',
    atk: 3,
    def: 3,
    hp: 11,
    special: 'Steal',
    starTier: 1,
  },
  {
    id: 'pack-boba-cyclops',
    name: 'Bubble Tea Cyclops',
    rarity: 'MYTHIC',
    cost: 3,
    power: 'DRAIN',
    atk: 4,
    def: 4,
    hp: 14,
    special: 'Drain',
    mythicPenalty: 'Expose -1 DEF',
    starTier: 3,
  },
  {
    id: 'pack-paperclip-crab',
    name: 'Paperclip Crab',
    rarity: 'COMMON',
    cost: 1,
    power: 'PIERCE',
    atk: 4,
    def: 2,
    hp: 10,
    special: 'Pierce',
    starTier: 0,
  },
  {
    id: 'pack-vending-mimic',
    name: 'Vending-Machine Mimic',
    rarity: 'LEGENDARY',
    cost: 4,
    power: 'DEF 18',
    atk: 4,
    def: 6,
    hp: 15,
    special: 'Shield',
    starTier: 5,
  },
  {
    id: 'pack-tp-mummy',
    name: 'Toilet-Paper Mummy',
    rarity: 'COMMON',
    cost: 1,
    power: 'DEF 7',
    atk: 2,
    def: 4,
    hp: 11,
    special: 'Shield',
    starTier: 0,
  },
  {
    id: 'pack-cone-knight',
    name: 'Traffic-Cone Knight',
    rarity: 'RARE',
    cost: 2,
    power: 'DEF 11',
    atk: 3,
    def: 5,
    hp: 13,
    special: 'Shield',
    starTier: 1,
  },
  {
    id: 'pack-clock-demon',
    name: 'Alarm-Clock Demon',
    rarity: 'MYTHIC',
    cost: 3,
    power: 'ATK 18',
    atk: 6,
    def: 3,
    hp: 13,
    special: 'Double Attack',
    mythicPenalty: 'Recoil -1 Core',
    starTier: 4,
  },
];

export interface PackDropResult {
  card: ShadowCard;
  isDuplicate: boolean;
  duplicateCores: number;
}

export interface OpenedPackResult {
  cards: [PackDropResult, PackDropResult];
  totalDuplicateCores: number;
  unlockedFoil: CardFoilOption | null;
  packCost: number;
}

export interface PackRarityWeights {
  COMMON: number;
  RARE: number;
  MYTHIC: number;
  SHADOW: number;
  LEGENDARY: number;
}

export interface DynamicPackConfig {
  packPrice: number;
  cardsPerPack: number;
  rarityWeights: PackRarityWeights;
  cardWeightOverrides: Record<string, number>;
  duplicateCoreValues: Record<CardRarity, number>;
  holoUnlockOddsPct: number;
  updatedAt?: string;
}

export const DEFAULT_PACK_CONFIG: DynamicPackConfig = {
  packPrice: 40,
  cardsPerPack: 2,
  rarityWeights: {
    COMMON: 38,
    RARE: 30,
    MYTHIC: 19,
    SHADOW: 9,
    LEGENDARY: 4,
  },
  cardWeightOverrides: {},
  duplicateCoreValues: {
    COMMON: 15,
    RARE: 20,
    MYTHIC: 25,
    EPIC: 25,
    SHADOW: 30,
    LEGENDARY: 30,
  },
  holoUnlockOddsPct: 25,
};

function getDuplicateBaseCores(rarity: CardRarity, cfg?: DynamicPackConfig): number {
  if (cfg?.duplicateCoreValues?.[rarity] !== undefined) {
    return cfg.duplicateCoreValues[rarity];
  }
  switch (rarity) {
    case 'COMMON':
      return 15;
    case 'RARE':
      return 20;
    case 'MYTHIC':
    case 'EPIC':
      return 25;
    case 'SHADOW':
    case 'LEGENDARY':
      return 30;
  }
}

function pickCardFromPoolByRarity(
  rarity: CardRarity,
  pickSeed: number,
  pool: Omit<ShadowCard, 'equipped'>[] = PACK_CARD_POOL,
  weightOverrides: Record<string, number> = {},
): Omit<ShadowCard, 'equipped'> {
  const candidates = pool.filter((c) => c.rarity === rarity);
  const source = candidates.length > 0 ? candidates : pool.length > 0 ? pool : PACK_CARD_POOL;
  const weighted = source.map((c) => ({
    card: c,
    weight: Math.max(1, Math.round(weightOverrides[c.id] ?? c.packWeight ?? 10)),
  }));
  const totalWeight = weighted.reduce((acc, w) => acc + w.weight, 0);
  if (totalWeight <= 0) return source[0]!;
  let roll = Math.floor(seededUnit(pickSeed) * totalWeight);
  for (const item of weighted) {
    if (roll < item.weight) return item.card;
    roll -= item.weight;
  }
  return source[Math.abs(pickSeed) % source.length]!;
}

export function unsealObsidianPack(
  state: PlayerState,
  opts?: {
    cost?: number;
    seed?: number;
    packConfig?: DynamicPackConfig;
    cardPool?: Omit<ShadowCard, 'equipped'>[];
  },
): { nextState: PlayerState; opened: OpenedPackResult | null; error?: string } {
  const cfg = opts?.packConfig;
  const cost = opts?.cost ?? cfg?.packPrice ?? 40;
  if (state.cores < cost) {
    return { nextState: state, opened: null, error: `Need ${cost} Cores to unseal pack.` };
  }

  const supplyFiltered =
    opts?.cardPool && opts.cardPool.length >= 2
      ? opts.cardPool.filter(
          (c) => typeof c.maxSupply !== 'number' || c.maxSupply <= 0 || (c.mintedCount ?? 0) < c.maxSupply,
        )
      : PACK_CARD_POOL;
  const activePool = supplyFiltered.length >= 2 ? supplyFiltered : PACK_CARD_POOL;
  const packIdx = state.packOpenCount ?? 0;
  const hasSeed = typeof opts?.seed === 'number';

  let rawDrops: [Omit<ShadowCard, 'equipped'>, Omit<ShadowCard, 'equipped'>];

  if (!hasSeed && packIdx === 0) {
    // First Pack Showcase: Radiant Mythic + Special Shadow
    rawDrops = [
      activePool.find((c) => c.id === 'pack-mythic-blade') ?? activePool[0]!,
      activePool.find((c) => c.id === 'pack-shadow-tank') ?? activePool[1 % activePool.length]!,
    ];
  } else if (!hasSeed && packIdx === 1) {
    // Second Pack Showcase: Electric Rare + Common Duplicate conversion
    rawDrops = [
      activePool.find((c) => c.id === 'pack-rare-lancer') ?? activePool[0]!,
      activePool.find((c) => c.id === 'c4') ?? activePool[1 % activePool.length]!,
    ];
  } else {
    const baseSeed = hasSeed ? Math.abs(Math.floor(opts!.seed!)) : packIdx * 37 + state.deck.length * 13;
    const weights = cfg?.rarityWeights ?? DEFAULT_PACK_CONFIG.rarityWeights;
    const rollRarity = (offset: number): CardRarity => {
      const total =
        weights.COMMON + weights.RARE + weights.MYTHIC + weights.SHADOW + weights.LEGENDARY;
      const n = seededUnit(baseSeed + offset) * (total > 0 ? total : 100);
      let cursor = weights.COMMON;
      if (n < cursor) return 'COMMON';
      cursor += weights.RARE;
      if (n < cursor) return 'RARE';
      cursor += weights.MYTHIC;
      if (n < cursor) return 'MYTHIC';
      cursor += weights.SHADOW;
      if (n < cursor) return 'SHADOW';
      return 'LEGENDARY';
    };
    const overrides = cfg?.cardWeightOverrides ?? {};
    const first = pickCardFromPoolByRarity(rollRarity(1), baseSeed + 3, activePool, overrides);
    let second = pickCardFromPoolByRarity(rollRarity(2), baseSeed + 11, activePool, overrides);
    if (second.id === first.id && activePool.length > 1) {
      const fallbackIdx = (activePool.findIndex((c) => c.id === first.id) + 1) % activePool.length;
      second = activePool[fallbackIdx]!;
    }
    rawDrops = [first, second];
  }

  const equippedSkills = state.equippedSkillIds ?? [];
  const collectorEquipped = equippedSkills.includes('collectors-focus');
  const collectorLv = state.skillLevels?.['collectors-focus'] ?? 1;
  const dupMultiplier = collectorEquipped ? 1 + (25 + (collectorLv - 1) * 10) / 100 : 1;

  let workingDeck = [...state.deck];
  let totalDuplicateCores = 0;

  const baseSeed = hasSeed ? Math.abs(Math.floor(opts!.seed!)) : packIdx * 37 + state.deck.length * 13;
  const dropResults: PackDropResult[] = rawDrops.map((template, idx) => {
    const rolledStarTier = hasSeed || packIdx >= 2
      ? rollStarTierForCard(template.rarity, baseSeed + idx * 17 + 5, template.starTier)
      : (template.starTier ?? getDefaultStarTierForRarity(template.rarity));
    const scaled = scaleCardStatsForStarTier(template, rolledStarTier);

    const existing = workingDeck.find(
      (c) => c.id === template.id || c.name.toLowerCase() === template.name.toLowerCase(),
    );
    if (existing) {
      const baseDup = getDuplicateBaseCores(template.rarity, cfg);
      const dupCores = Math.round(baseDup * dupMultiplier);
      totalDuplicateCores += dupCores;
      return {
        card: {
          ...existing,
          starTier: existing.starTier ?? rolledStarTier,
        },
        isDuplicate: true,
        duplicateCores: dupCores,
      };
    }
    const newCard: ShadowCard = {
      ...scaled,
      id: `${template.id}-${packIdx + 1}-${idx + 1}`,
      sourceCardId: template.sourceCardId ?? template.id,
      baseAtk: scaled.atk,
      baseDef: scaled.def,
      baseHp: scaled.hp,
      starTier: rolledStarTier,
      equipped: false,
    };
    workingDeck = [...workingDeck, newCard];
    return {
      card: newCard,
      isDuplicate: false,
      duplicateCores: 0,
    };
  });

  // Unlock a locked premium Holo Foil on Pack #0 or configurable holoUnlockOddsPct
  const currentUnlocked = state.unlockedFoils ?? ['none'];
  const lockedPremium = CARD_FOIL_CATALOG.filter(
    (f) => f.premium && !currentUnlocked.includes(f.id),
  );
  let unlockedFoil: CardFoilOption | null = null;
  const holoOdds = cfg?.holoUnlockOddsPct ?? 25;
  const holoTriggered = !hasSeed
    ? packIdx === 0 || packIdx % 3 === 2
    : seededUnit(opts!.seed! + 99) * 100 < holoOdds;
  if (lockedPremium.length > 0 && holoTriggered) {
    unlockedFoil = lockedPremium[0]!;
  }

  const nextUnlockedFoils = unlockedFoil
    ? [...currentUnlocked, unlockedFoil.id]
    : currentUnlocked;

  const nextState: PlayerState = {
    ...state,
    cores: state.cores - cost + totalDuplicateCores,
    deck: workingDeck,
    unlockedFoils: nextUnlockedFoils,
    packOpenCount: packIdx + 1,
  };

  return {
    nextState,
    opened: {
      cards: [dropResults[0]!, dropResults[1]!],
      totalDuplicateCores,
      unlockedFoil,
      packCost: cost,
    },
  };
}

function resolveSkillMeta(
  state: Pick<PlayerState, 'dynamicSkills'>,
  skillId: string,
): { id: string; name: string; baseCost: number; maxLevel: number } | undefined {
  const legacy = PASSIVE_SKILLS_CATALOG.find((s) => s.id === skillId);
  if (legacy) return legacy;
  const dynPool = getAllDynamicSkillsForPlayer(state);
  const dyn = dynPool.find((s) => s.skill_id === skillId) ?? DEFAULT_DYNAMIC_SKILLS.find((s) => s.skill_id === skillId);
  if (dyn) {
    return { id: dyn.skill_id, name: dyn.name, baseCost: dyn.baseCost, maxLevel: dyn.maxLevel };
  }
  return undefined;
}

export function getSkillUpgradeCost(skillId: string, level: number, dynamicSkills?: DynamicSkillDef[]): number {
  const def = PASSIVE_SKILLS_CATALOG.find((s) => s.id === skillId);
  const dyn = (dynamicSkills ?? DEFAULT_DYNAMIC_SKILLS).find((s) => s.skill_id === skillId);
  const base = def?.baseCost ?? dyn?.baseCost ?? 30;
  return base + Math.max(0, level - 1) * 20;
}

export function equipPassiveSkill(
  state: PlayerState,
  skillId: string,
  replaceSlotIdx?: number,
): {
  nextState: PlayerState;
  action: 'equipped' | 'swapped' | 'already_equipped' | 'slots_full' | 'invalid';
  slotIndex: number;
  message: string;
} {
  const def = resolveSkillMeta(state, skillId);
  if (!def) {
    return { nextState: state, action: 'invalid', slotIndex: -1, message: 'Skill not found.' };
  }
  const current = [...(state.equippedSkillIds ?? [])].slice(0, MAX_MAIN_SKILL_SLOTS);
  const existingIdx = current.indexOf(skillId);
  if (existingIdx >= 0) {
    return {
      nextState: state,
      action: 'already_equipped',
      slotIndex: existingIdx,
      message: `${def.name} active in Main Slot ${existingIdx + 1}`,
    };
  }
  if (current.length < MAX_MAIN_SKILL_SLOTS) {
    const nextEquipped = [...current, skillId];
    return {
      nextState: { ...state, equippedSkillIds: nextEquipped },
      action: 'equipped',
      slotIndex: nextEquipped.length - 1,
      message: `Equipped ${def.name} in Main Slot ${nextEquipped.length}`,
    };
  }
  if (
    typeof replaceSlotIdx === 'number' &&
    replaceSlotIdx >= 0 &&
    replaceSlotIdx < MAX_MAIN_SKILL_SLOTS
  ) {
    const nextEquipped = [...current];
    nextEquipped[replaceSlotIdx] = skillId;
    return {
      nextState: { ...state, equippedSkillIds: nextEquipped },
      action: 'swapped',
      slotIndex: replaceSlotIdx,
      message: `Swapped Main Slot ${replaceSlotIdx + 1} to ${def.name}`,
    };
  }
  return {
    nextState: state,
    action: 'slots_full',
    slotIndex: -1,
    message: 'Main slots full (2/2). Choose a slot to swap.',
  };
}

export function unequipPassiveSkill(
  state: PlayerState,
  skillId: string,
): { nextState: PlayerState; removed: boolean; message: string } {
  const current = state.equippedSkillIds ?? [];
  if (!current.includes(skillId)) {
    return { nextState: state, removed: false, message: 'Skill not equipped.' };
  }
  const def = resolveSkillMeta(state, skillId);
  return {
    nextState: {
      ...state,
      equippedSkillIds: current.filter((id) => id !== skillId),
    },
    removed: true,
    message: `Removed ${def?.name ?? skillId} from Main Loadout`,
  };
}

export function upgradePassiveSkill(
  state: PlayerState,
  skillId: string,
): { nextState: PlayerState; upgraded: boolean; newLevel: number; cost: number; error?: string } {
  const def = resolveSkillMeta(state, skillId);
  if (!def) {
    return { nextState: state, upgraded: false, newLevel: 1, cost: 0, error: 'Skill not found.' };
  }
  const currentLevel = state.skillLevels?.[skillId] ?? 1;
  if (currentLevel >= def.maxLevel) {
    return {
      nextState: state,
      upgraded: false,
      newLevel: currentLevel,
      cost: 0,
      error: `${def.name} is already Max Level.`,
    };
  }
  const cost = getSkillUpgradeCost(skillId, currentLevel, state.dynamicSkills);
  if (state.cores < cost) {
    return {
      nextState: state,
      upgraded: false,
      newLevel: currentLevel,
      cost,
      error: `Need ${cost} Cores to upgrade ${def.name}.`,
    };
  }
  const nextLevel = currentLevel + 1;
  return {
    nextState: {
      ...state,
      cores: state.cores - cost,
      skillLevels: {
        ...(state.skillLevels ?? {}),
        [skillId]: nextLevel,
      },
    },
    upgraded: true,
    newLevel: nextLevel,
    cost,
  };
}

export function isStoreItemOwned(state: PlayerState, itemId: StoreItemId): boolean {
  const unlocks = new Set(state.storeUnlocks ?? []);
  if (unlocks.has(itemId)) return true;
  if (itemId === 'living-card-art') return Boolean(state.livingCardArt);
  if (itemId === 'elite-aura') return Boolean(state.eliteAuraUnlocked);
  if (itemId === 'extra-emotes') return Boolean(state.emotePackUnlocked);
  if (itemId === 'founder-bundle') return Boolean(state.founderBundleUnlocked);
  return false;
}

export function applyStoreUnlockToState(
  state: PlayerState,
  itemId: StoreItemId,
): PlayerState {
  const unlocks = new Set(state.storeUnlocks ?? []);
  unlocks.add(itemId);

  let livingCardArt = Boolean(state.livingCardArt);
  let eliteAuraUnlocked = Boolean(state.eliteAuraUnlocked);
  let emotePackUnlocked = Boolean(state.emotePackUnlocked);
  let founderBundleUnlocked = Boolean(state.founderBundleUnlocked);

  if (itemId === 'living-card-art') {
    livingCardArt = true;
  } else if (itemId === 'elite-aura') {
    eliteAuraUnlocked = true;
  } else if (itemId === 'extra-emotes') {
    emotePackUnlocked = true;
  } else if (itemId === 'founder-bundle') {
    founderBundleUnlocked = true;
    livingCardArt = true;
    eliteAuraUnlocked = true;
    emotePackUnlocked = true;
    unlocks.add('living-card-art');
    unlocks.add('elite-aura');
    unlocks.add('extra-emotes');
  }

  return {
    ...state,
    livingCardArt,
    eliteAuraUnlocked,
    emotePackUnlocked,
    founderBundleUnlocked,
    storeUnlocks: Array.from(unlocks),
  };
}

export function getActiveDockTab(win: ActiveWindow): NavTab {
  if (!win) return 'base';
  if (win.type === 'arena' || win.type === 'coliseum' || win.type === 'trial') return 'arena';
  if (win.type === 'store') return 'store';
  if (win.type === 'status' || win.type === 'ladder') return 'profile';
  return 'base';
}

export function getCardMaxHp(card: Pick<ShadowCard, 'atk' | 'def' | 'hp' | 'maxHp'>): number {
  if (typeof card.maxHp === 'number' && Number.isFinite(card.maxHp) && card.maxHp > 0) {
    return Math.round(card.maxHp);
  }
  const base = getCardDisplayHp(card);
  return Math.min(18, Math.max(5, Math.round(base - 3)));
}

export function getCardCurrentHp(card: Pick<ShadowCard, 'atk' | 'def' | 'hp' | 'maxHp' | 'currentHp'>): number {
  const maxHp = getCardMaxHp(card);
  if (typeof card.currentHp === 'number' && Number.isFinite(card.currentHp)) {
    return Math.max(0, Math.min(maxHp, Math.round(card.currentHp)));
  }
  return maxHp;
}

export function getCardRepairCost(card: Pick<ShadowCard, 'atk' | 'def' | 'hp' | 'maxHp' | 'currentHp' | 'rarity'>): number {
  const maxHp = getCardMaxHp(card);
  const currentHp = getCardCurrentHp(card);
  const missing = Math.max(0, maxHp - currentHp);
  if (missing <= 0) return 0;
  const perHp =
    card.rarity === 'LEGENDARY'
      ? 6
      : card.rarity === 'MYTHIC' || card.rarity === 'EPIC'
        ? 5
        : card.rarity === 'SHADOW'
          ? 5
          : card.rarity === 'RARE'
            ? 3
            : 2;
  return Math.max(5, missing * perHp);
}

export function applyCardDamageAndDestruction(
  state: PlayerState,
  survivors: Array<{ id: string; currentHp: number; maxHp: number }>,
  destroyedIds: string[],
): PlayerState {
  const survivorMap = new Map(survivors.map((s) => [s.id, s]));
  const destroyedSet = new Set(destroyedIds);
  if (survivorMap.size === 0 && destroyedSet.size === 0) return state;

  const nextDeck = state.deck
    .filter((card) => !destroyedSet.has(card.id))
    .map((card) => {
      const surv = survivorMap.get(card.id);
      if (!surv) return card;
      const maxHp = Math.max(1, Math.round(surv.maxHp));
      const currentHp = Math.max(1, Math.min(maxHp, Math.round(surv.currentHp)));
      return {
        ...card,
        maxHp,
        currentHp,
        destroyed: false,
      };
    });

  const validIds = new Set(nextDeck.map((c) => c.id));
  const nextSlots: (string | null)[] = Array.from({ length: MAX_DECK_SLOTS }, (_, idx) => {
    const id = state.deckSlots?.[idx] ?? null;
    if (!id || destroyedSet.has(id) || !validIds.has(id)) return null;
    return id;
  });

  return {
    ...state,
    deck: syncDeckEquippedFlags(nextDeck, nextSlots),
    deckSlots: nextSlots,
  };
}

export function repairDeckCard(
  state: PlayerState,
  cardId: string,
): { ok: true; nextState: PlayerState; cost: number; restoredHp: number } | { ok: false; error: string } {
  const target = state.deck.find((c) => c.id === cardId);
  if (!target) {
    return { ok: false, error: 'Card not found in collection.' };
  }
  const maxHp = getCardMaxHp(target);
  const currentHp = getCardCurrentHp(target);
  if (currentHp >= maxHp) {
    return { ok: false, error: `${target.name} is already at full HP.` };
  }
  const cost = getCardRepairCost(target);
  if (state.cores < cost) {
    return { ok: false, error: `Need ${cost} Cores to repair ${target.name}.` };
  }
  const nextDeck = state.deck.map((c) =>
    c.id === cardId ? { ...c, currentHp: maxHp, maxHp, destroyed: false } : c,
  );
  return {
    ok: true,
    cost,
    restoredHp: maxHp - currentHp,
    nextState: {
      ...state,
      cores: state.cores - cost,
      deck: nextDeck,
    },
  };
}

