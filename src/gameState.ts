export type NavTab = 'base' | 'arena' | 'store' | 'deck' | 'profile';
export type WindowTheme = 'system' | 'scenario' | 'ascended' | 'danger';
export type ArenaMode = '1v1';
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
export type CardElement = 'EMBER' | 'FROST' | 'VOID' | 'ARCANE' | 'NATURE' | 'STEEL';

export const CARD_ELEMENTS: readonly CardElement[] = [
  'EMBER',
  'FROST',
  'VOID',
  'ARCANE',
  'STEEL',
  'NATURE',
] as const;

export const ELEMENT_ADVANTAGE_MAP: Record<CardElement, CardElement> = {
  EMBER: 'FROST',
  FROST: 'VOID',
  VOID: 'ARCANE',
  ARCANE: 'STEEL',
  STEEL: 'NATURE',
  NATURE: 'EMBER',
};

export const ELEMENT_META: Record<
  CardElement,
  { label: string; color: string; bg: string; border: string; beats: CardElement }
> = {
  EMBER: {
    label: 'Ember',
    color: '#FB7185',
    bg: 'rgba(225,29,72,0.18)',
    border: 'rgba(251,113,133,0.48)',
    beats: 'FROST',
  },
  FROST: {
    label: 'Frost',
    color: '#38BDF8',
    bg: 'rgba(14,165,233,0.18)',
    border: 'rgba(56,189,248,0.48)',
    beats: 'VOID',
  },
  VOID: {
    label: 'Void',
    color: '#A78BFA',
    bg: 'rgba(139,92,246,0.2)',
    border: 'rgba(167,139,250,0.48)',
    beats: 'ARCANE',
  },
  ARCANE: {
    label: 'Arcane',
    color: '#E879F9',
    bg: 'rgba(192,38,211,0.18)',
    border: 'rgba(232,121,249,0.48)',
    beats: 'STEEL',
  },
  STEEL: {
    label: 'Steel',
    color: '#CBD5E1',
    bg: 'rgba(148,163,184,0.2)',
    border: 'rgba(203,213,225,0.48)',
    beats: 'NATURE',
  },
  NATURE: {
    label: 'Nature',
    color: '#34D399',
    bg: 'rgba(16,185,129,0.18)',
    border: 'rgba(52,211,153,0.48)',
    beats: 'EMBER',
  },
};

export function getCardElement(card: {
  element?: CardElement | null;
  artMotifKey?: string | null;
  id?: string;
  name?: string;
  special?: string | null;
}): CardElement | undefined {
  // Fix 16: Untagged cards remain neutral (0 Edge bonus either direction).
  if (card.element && (CARD_ELEMENTS as readonly string[]).includes(card.element)) {
    return card.element;
  }
  return undefined;
}

export function getElementAdvantageEdge(
  attackerEl?: CardElement | null,
  defenderEl?: CardElement | null,
  bonus = 1,
): number {
  if (!attackerEl || !defenderEl) return 0;
  return ELEMENT_ADVANTAGE_MAP[attackerEl] === defenderEl ? Math.max(0, Math.round(bonus)) : 0;
}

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

export interface MailboxCardPreview {
  id: string;
  name: string;
  classType?: DynamicCardClass;
  rarity: CardRarity;
  starTier?: CardStarTier;
  atk: number;
  def: number;
  hp: number;
  special: CardSpecial;
  element?: CardElement;
  effectName?: string;
  effectSummary?: string;
  artMotifKey?: string;
  visualColor?: string;
  mythicPenalty?: string;
  existingCount?: number;
  maxSupply?: number | null;
}

export interface MailboxNotification {
  id: string;
  player_id: string;
  category: 'GIFT' | 'STORE' | 'ADJUSTMENT' | 'RANK' | 'SYSTEM' | 'NEW_CARD' | 'REWARD';
  title: string;
  message: string;
  details?: string;
  cardPreview?: MailboxCardPreview;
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

export interface ClashAdvantageResult {
  side: 'player' | 'opponent' | 'even';
  playerPct: number;
  opponentPct: number;
  reason: string;
}

export function computeClashAdvantage(
  player: { rank: PlayerRank; wins: number; rp: number },
  opponent: { rank: PlayerRank; wins: number; rp: number },
): ClashAdvantageResult {
  const pRank = getRankOrderIndex(player.rank);
  const oRank = getRankOrderIndex(opponent.rank);
  if (pRank !== oRank) {
    return pRank > oRank
      ? { side: 'player', playerPct: 65, opponentPct: 35, reason: `${player.rank}-Rank Edge` }
      : { side: 'opponent', playerPct: 35, opponentPct: 65, reason: `${opponent.rank}-Rank Edge` };
  }
  if (player.wins !== opponent.wins) {
    return player.wins > opponent.wins
      ? { side: 'player', playerPct: 65, opponentPct: 35, reason: `${player.wins}W vs ${opponent.wins}W` }
      : { side: 'opponent', playerPct: 35, opponentPct: 65, reason: `${opponent.wins}W vs ${player.wins}W` };
  }
  if (player.rp !== opponent.rp) {
    return player.rp > opponent.rp
      ? { side: 'player', playerPct: 65, opponentPct: 35, reason: `${player.rp} RP Lead` }
      : { side: 'opponent', playerPct: 35, opponentPct: 65, reason: `${opponent.rp} RP Lead` };
  }
  return { side: 'even', playerPct: 50, opponentPct: 50, reason: 'Evenly Matched' };
}

export type ActiveWindow =
  | null
  | { type: 'scenario' }
  | { type: 'arena'; fromScenario?: boolean; mode?: ArenaMode }
  | {
      type: 'coliseum';
      fromScenario?: boolean;
      isPractice?: boolean;
      practiceDifficulty?: 'PASSIVE' | 'EASY' | 'MEDIUM';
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
  subscriptionDays?: number;
  expiresAt?: string | null;
  subscriptionActive?: boolean;
  cosmeticOnly: true;
}

export type FeatureFlagKey =
  | 'quests'
  | 'feeds'
  | 'spectate'
  | 'friends'
  | 'rematch'
  | 'gifting'
  | 'codes'
  | 'foilPreview'
  | 'livingArt'
  | 'practice'
  | 'album'
  | 'trophyHall'
  | 'titles'
  | 'repairKit'
  | 'autoBuilder'
  | 'replay'
  | 'notificationTabs'
  | 'pingIntervalDisplay'
  | 'liteDefaults';

export const DEFAULT_FEATURE_FLAGS: Record<FeatureFlagKey, boolean> = {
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
  liteDefaults: false,
};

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
  elementsEnabled?: boolean;
  practiceBotDifficulty?: 'PASSIVE' | 'EASY' | 'MEDIUM';
  // Timers & Reconnect (Section 2 & 10)
  activationTimerSeconds?: number;
  battleDeclareTimerSeconds?: number;
  clashRevealTimerSeconds?: number;
  botFallbackSeconds?: number;
  pauseTimerOnReconnect?: boolean;
  maxReconnectRetries?: number;
  // Penalties (Section 2 & Fix 14)
  timeoutPenaltyHp?: number;
  stage2TimeoutPenalty?: number;
  perRoundPenaltyCap?: number;
  maxPenaltyHpPerRound?: number;
  exemptTimeoutPenaltyIfNoCards?: boolean;
  // Palace-Openings Rules (Section 1, 3, Fix 1, 2, 3, 20)
  mageSupportOnly?: boolean;
  allowSlotSwaps?: boolean;
  defaultPairing?: 'ALIGNED' | 'SWAPPED';
  emptyOpeningOverflow?: boolean;
  twoVsOneAttackOrder?: 'LEFT_FIRST' | 'RIGHT_FIRST';
  mageBuffSurvivesClash?: boolean;
  maxBuffPerStatPerClash?: number;
  maxHandSize?: number;
  burnOnOverdraw?: boolean;
  // Deterministic Tactical Bonuses (Section 4 & Fix 16)
  breachBonusEnabled?: boolean;
  breachBonusValue?: number;
  breachBonusCap?: number;
  directBreachEnabled?: boolean;
  directBreachValue?: number;
  directBreachCap?: number;
  duelistEdgeEnabled?: boolean;
  duelistEdgeValue?: number;
  duelistEdgeCap?: number;
  guardHoldEnabled?: boolean;
  guardHoldDefBonus?: number;
  guardHoldCap?: number;
  flankBonusEnabled?: boolean;
  flankBonusValue?: number;
  flankBonusCap?: number;
  elementEdgeEnabled?: boolean;
  elementEdgeBonus?: number;
  elementEdgeValue?: number;
  elementEdgeCap?: number;
  totalTacticalBonusCap?: number;
  // Anti-Stalemate & Hard Round Cap (Section 4, Fix 5, 13, 15)
  antiStalemateChipEnabled?: boolean;
  antiStalemateChipDamage?: number;
  antiStalemateDefDecayEnabled?: boolean;
  antiStalemateDefDecayValue?: number;
  stalemateGuardEnabled?: boolean;
  stalemateConsecutiveRounds?: number;
  stalemateRpRewardWin?: number;
  hardRoundCapEnabled?: boolean;
  hardRoundCap?: number;
  roundCapRpRewardWin?: number;
  compareRawHpOnMutualZero?: boolean;
  // Match-End & Draw (Section 5)
  drawRpDelta?: number;
  drawPreserveStreak?: boolean;
  unlimitedRounds?: boolean;
  // Realtime Keepalive, Polling & Performance Guardrails (Fixes 8, 9, 10, 21, 22, 24)
  fallbackPollingEnabled?: boolean;
  fallbackPollingThreshold?: number;
  fallbackPollingIntervalMs?: number;
  pingIntervalMs?: number;
  pongTimeoutMs?: number;
  litePingIntervalMs?: number;
  litePongTimeoutMs?: number;
  instabilityPingIntervalMs?: number;
  opponentMoveMaxPerSec?: number;
  revealDurationMs?: number;
  maxAnimatedNodesNormal?: number;
  maxAnimatedNodesLite?: number;
  hapticsEnabled?: boolean;
  hapticsOnLite?: boolean;
  // Feature Flags (Section 10)
  featureFlags?: Partial<Record<FeatureFlagKey, boolean>>;
}

export const DEFAULT_GAME_CONFIG: GlobalGameConfig = {
  baseCoreHp: 15,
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
  practiceBotDifficulty: 'PASSIVE',
  activationTimerSeconds: 20,
  battleDeclareTimerSeconds: 10,
  clashRevealTimerSeconds: 30,
  botFallbackSeconds: 10,
  pauseTimerOnReconnect: true,
  maxReconnectRetries: 5,
  timeoutPenaltyHp: 3,
  stage2TimeoutPenalty: 1,
  perRoundPenaltyCap: 3,
  maxPenaltyHpPerRound: 3,
  exemptTimeoutPenaltyIfNoCards: true,
  mageSupportOnly: true,
  allowSlotSwaps: true,
  defaultPairing: 'ALIGNED',
  emptyOpeningOverflow: true,
  twoVsOneAttackOrder: 'LEFT_FIRST',
  mageBuffSurvivesClash: true,
  maxBuffPerStatPerClash: 4,
  maxHandSize: 5,
  burnOnOverdraw: false,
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
  elementEdgeBonus: 1,
  elementEdgeValue: 1,
  elementEdgeCap: 1,
  totalTacticalBonusCap: 3,
  antiStalemateChipEnabled: true,
  antiStalemateChipDamage: 1,
  antiStalemateDefDecayEnabled: true,
  antiStalemateDefDecayValue: 1,
  stalemateGuardEnabled: true,
  stalemateConsecutiveRounds: 2,
  stalemateRpRewardWin: 0,
  hardRoundCapEnabled: true,
  hardRoundCap: 25,
  roundCapRpRewardWin: 0,
  compareRawHpOnMutualZero: true,
  drawRpDelta: 0,
  drawPreserveStreak: true,
  unlimitedRounds: true,
  fallbackPollingEnabled: true,
  fallbackPollingThreshold: 2,
  fallbackPollingIntervalMs: 1000,
  pingIntervalMs: 1000,
  pongTimeoutMs: 3000,
  litePingIntervalMs: 1500,
  litePongTimeoutMs: 4500,
  instabilityPingIntervalMs: 500,
  opponentMoveMaxPerSec: 4,
  revealDurationMs: 2100,
  maxAnimatedNodesNormal: 12,
  maxAnimatedNodesLite: 6,
  hapticsEnabled: true,
  hapticsOnLite: false,
  featureFlags: { ...DEFAULT_FEATURE_FLAGS },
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
] as const;

export type CardArtMotifKey = (typeof ALL_CARD_ART_MOTIF_KEYS)[number];

export const CARD_ART_MOTIF_LABELS: Record<CardArtMotifKey, string> = {
  'sprinkles-donut-monk': 'Donut Monk',
  'rubber-duck-reaper': 'Duck Reaper',
  'pocket-cactus-cowboy': 'Cactus Cowboy',
  'sock-puppet-sorcerer': 'Sock Sorcerer',
  'bubble-tea-cyclops': 'Boba Cyclops',
  'paperclip-crab': 'Paperclip Crab',
  'vending-machine-mimic': 'Vending Mimic',
  'toilet-paper-mummy': 'TP Mummy',
  'traffic-cone-knight': 'Cone Knight',
  'alarm-clock-demon': 'Clock Demon',
  'brick-back-yama': 'Brick Yama',
  'fang-wolf-tie': 'Wolf in Tie',
  'tin-can-ronin': 'Tin Ronin',
  'grinning-ember-imp': 'Ember Imp',
  'blindfolded-axe-cat': 'Axe Cat',
  'fridge-box-paladin': 'Fridge Paladin',
  'sleepy-chain-turtle': 'Chain Turtle',
  'bubble-helm-diver': 'Bubble Diver',
  'goldfish-tank-guard': 'Goldfish Guard',
  'two-headed-door-golem': 'Door Golem',
  'hoodie-void-kid': 'Hoodie Void',
  'mask-selling-owl': 'Mask Owl',
  'screaming-teapot-wizard': 'Teapot Wizard',
  'three-eyed-jelly': '3-Eyed Jelly',
  'static-tv-ghost': 'TV Ghost',
  'no-color-dog': 'No-Color Dog',
  'paper-bag-phantom': 'Bag Phantom',
  'inverted-cat': 'Inverted Cat',
  'spiral-eye-mask': 'Spiral Mask',
  'cracked-statue': 'Cracked Statue',
  'velvet-moth-oracle': 'Velvet Moth Oracle',
  'neon-ronin-cat': 'Neon Ronin Cat',
  'gumball-golem': 'Gumball Golem',
  'cassette-wraith': 'Cassette Wraith',
  'mossback-knight': 'Mossback Knight',
  'obsidian-swan': 'Obsidian Swan',
  'pixel-jester': 'Pixel Jester',
  'lunar-ramen-chef': 'Lunar Ramen Chef',
  'rust-heart-automaton': 'Rust-Heart Automaton',
  'candy-cane-viper': 'Candy-Cane Viper',
  'clockwork-owl': 'Clockwork Owl',
  'glitch-axolotl': 'Glitch Axolotl',
  'paper-crane-shogun': 'Paper-Crane Shogun',
  'mushroom-duelist': 'Mushroom Duelist',
  'spiked-coral-brute': 'Spiked Coral Brute',
  'frost-lantern-yeti': 'Frost-Lantern Yeti',
  'magma-snail-tank': 'Magma Snail Tank',
  'mirror-face-twin': 'Mirror-Face Twin',
  'void-balloon-pup': 'Void-Balloon Pup',
  'chrome-talon-falcon': 'Chrome Talon Falcon',
};

export const LIVING_CARD_ART_SUBSCRIPTION_DAYS = 30;

export const STORE_CATALOG: StoreItemDef[] = [
  {
    id: 'living-card-art',
    title: 'Living Card Art Pass',
    subtitle: '30-day monthly pass: animates card art & visible to opponents in Arena.',
    badge: 'MONTHLY',
    category: 'ART',
    defaultStars: 150,
    subscriptionDays: LIVING_CARD_ART_SUBSCRIPTION_DAYS,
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

export type CardInstanceLocation =
  | 'HAND'
  | 'FRONT_LEFT'
  | 'FRONT_RIGHT'
  | 'MAGE'
  | 'GRAVEYARD'
  | 'INVENTORY'
  | 'BURNED';

export function formatCardSerial(serialNumber?: number | null): string | undefined {
  if (typeof serialNumber === 'number' && Number.isFinite(serialNumber) && serialNumber > 0) {
    return `ASC-${Math.floor(serialNumber)}`;
  }
  return undefined;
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
  element?: CardElement;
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
  artUrl?: string;
  visualColor?: string;
  packWeight?: number;
  maxUpgradeCap?: number;
  burnValue?: number;
  maxSupply?: number | null;
  mintedCount?: number;
  existingCount?: number;
  serialNumber?: number;
  location?: CardInstanceLocation;
  battleId?: string;
  version?: number;
  acquiredAt?: string;
  deleted?: boolean;
  shadowExtractable?: boolean;
  frozen?: boolean;
  effectName?: string;
  effectSummary?: string;
  effectParams?: CardEffectParams;
  active?: boolean;
  equipped: boolean;
}

export interface CardEffectParams {
  atkBoost?: number;
  atkReduce?: number;
  defBoost?: number;
  defReduce?: number;
  hpDrain?: number;
  coreHeal?: number;
  playerHpDamage?: number;
  cardHeal?: number;
  cardDamage?: number;
  shield?: number;
  piercePct?: number;
  stealDef?: number;
  recoil?: number;
  exposeDef?: number;
  chainBonus?: number;
  extractionBoost?: number;
  onDeathAtkShard?: number;
  healPlayerHp?: number;
  damagePlayerHp?: number;
  healCard?: number;
}

export interface CardEffectRegistryEntry {
  effect_id: string;
  name: string;
  description_template: string;
  trigger_phase: 'PHASE_1_AUTO_CLASH' | 'PHASE_2_FLEX' | 'POST_CLASH' | 'ON_DEATH' | 'ON_EXTRACT';
  target: 'SELF_WARRIOR' | 'SELF_SENTINEL' | 'SELF_MAGE' | 'ENEMY' | 'BOTH';
  params: CardEffectParams;
  mythic_penalty_params?: {
    recoilCore?: number;
    exposeDef?: number;
  };
  enabled: boolean;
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
export type SkillTargetScope =
  | 'SELF'
  | 'WARRIOR'
  | 'SENTINEL'
  | 'MAGE'
  | 'WARRIOR_SENTINEL'
  | 'ALL'
  | 'ENEMY_WARRIOR'
  | 'ENEMY_SENTINEL'
  | 'ENEMY_MAGE'
  | 'ENEMY_ALL';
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
  | 'nerf-crack'
  | 'heal-potion-ruby'
  | 'heal-sun-halo'
  | 'heal-feather'
  | 'heal-spring-drop'
  | 'heal-scroll-mend'
  | 'heal-phoenix-ash'
  | 'heal-lanternglow'
  | 'heal-sacred-bell'
  | 'heal-honey-jar'
  | 'heal-heart-gem'
  | 'boost-greatsword'
  | 'boost-twin-axes'
  | 'boost-war-drum'
  | 'boost-crown-flare'
  | 'boost-lion-crest'
  | 'boost-bolt-spear'
  | 'boost-sun-shield'
  | 'boost-gauntlet'
  | 'boost-dragon-horn'
  | 'boost-rage-eye'
  | 'swap-hourglass'
  | 'swap-twin-masks'
  | 'swap-compass'
  | 'swap-portal-ring'
  | 'swap-astral-key'
  | 'swap-pendulum'
  | 'swap-dice-twin'
  | 'swap-moon-phase'
  | 'swap-card-flip'
  | 'nerf-skull-curse'
  | 'nerf-venom-drop'
  | 'nerf-thorn-snare'
  | 'nerf-frost-lock'
  | 'nerf-hex-eye'
  | 'nerf-broken-blade'
  | 'nerf-void-claw'
  | 'nerf-ash-timer'
  | 'nerf-soul-leech';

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
  { key: 'heal-potion-ruby', label: 'Ruby Potion', effectType: 'HEALING' },
  { key: 'heal-sun-halo', label: 'Sun Halo', effectType: 'HEALING' },
  { key: 'heal-feather', label: 'Seraph Feather', effectType: 'HEALING' },
  { key: 'heal-spring-drop', label: 'Spring Dew', effectType: 'HEALING' },
  { key: 'heal-scroll-mend', label: 'Mend Scroll', effectType: 'HEALING' },
  { key: 'heal-phoenix-ash', label: 'Phoenix Ember', effectType: 'HEALING' },
  { key: 'heal-lanternglow', label: 'Lantern Balm', effectType: 'HEALING' },
  { key: 'heal-sacred-bell', label: 'Grace Bell', effectType: 'HEALING' },
  { key: 'heal-honey-jar', label: 'Ambrosia Jar', effectType: 'HEALING' },
  { key: 'heal-heart-gem', label: 'Vital Heart', effectType: 'HEALING' },
  { key: 'boost-greatsword', label: 'Colossus Blade', effectType: 'BOOSTER' },
  { key: 'boost-twin-axes', label: 'Fury Axes', effectType: 'BOOSTER' },
  { key: 'boost-war-drum', label: 'War Drum', effectType: 'BOOSTER' },
  { key: 'boost-crown-flare', label: 'Monarch Crown', effectType: 'BOOSTER' },
  { key: 'boost-lion-crest', label: 'Lion Crest', effectType: 'BOOSTER' },
  { key: 'boost-bolt-spear', label: 'Storm Spear', effectType: 'BOOSTER' },
  { key: 'boost-sun-shield', label: 'Aegis Sun', effectType: 'BOOSTER' },
  { key: 'boost-gauntlet', label: 'Titan Fist', effectType: 'BOOSTER' },
  { key: 'boost-dragon-horn', label: 'Dragon Horn', effectType: 'BOOSTER' },
  { key: 'boost-rage-eye', label: 'Frenzy Eye', effectType: 'BOOSTER' },
  { key: 'swap-hourglass', label: 'Chrono Glass', effectType: 'STANCE_SWAP' },
  { key: 'swap-twin-masks', label: 'Janus Masks', effectType: 'STANCE_SWAP' },
  { key: 'swap-compass', label: 'Astral Compass', effectType: 'STANCE_SWAP' },
  { key: 'swap-portal-ring', label: 'Slipstream Ring', effectType: 'STANCE_SWAP' },
  { key: 'swap-astral-key', label: 'Gate Key', effectType: 'STANCE_SWAP' },
  { key: 'swap-pendulum', label: 'Fate Pendulum', effectType: 'STANCE_SWAP' },
  { key: 'swap-dice-twin', label: 'Gamble Dice', effectType: 'STANCE_SWAP' },
  { key: 'swap-moon-phase', label: 'Eclipse Dial', effectType: 'STANCE_SWAP' },
  { key: 'swap-card-flip', label: 'Sleight Flip', effectType: 'STANCE_SWAP' },
  { key: 'nerf-skull-curse', label: 'Bane Skull', effectType: 'STANCE_NERF' },
  { key: 'nerf-venom-drop', label: 'Venom Fang', effectType: 'STANCE_NERF' },
  { key: 'nerf-thorn-snare', label: 'Briar Snare', effectType: 'STANCE_NERF' },
  { key: 'nerf-frost-lock', label: 'Glacial Lock', effectType: 'STANCE_NERF' },
  { key: 'nerf-hex-eye', label: 'Evil Eye', effectType: 'STANCE_NERF' },
  { key: 'nerf-broken-blade', label: 'Sundering Hit', effectType: 'STANCE_NERF' },
  { key: 'nerf-void-claw', label: 'Rift Claw', effectType: 'STANCE_NERF' },
  { key: 'nerf-ash-timer', label: 'Cinder Toll', effectType: 'STANCE_NERF' },
  { key: 'nerf-soul-leech', label: 'Soul Siphon', effectType: 'STANCE_NERF' },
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
  player_hp_heal?: number;
  player_hp_damage?: number;
  card_damage?: number;
  atk_boost?: number;
  atk_reduce?: number;
  def_boost?: number;
  def_reduce?: number;
  drain_atk?: number;
  steal_def?: number;
  pierce_pct?: number;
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

// Built-in default passive skills removed: only Admin-created skills exist in the game.
export const DEFAULT_DYNAMIC_SKILLS: DynamicSkillDef[] = [];

export function getSkillEffectSummary(skill: DynamicSkillDef): string {
  const parts: string[] = [];
  const pHeal = skill.player_hp_heal ?? skill.core_heal ?? 0;
  const pDmg = skill.player_hp_damage ?? 0;
  const cHeal = skill.heal_per_card ?? 0;

  if (skill.effect_type === 'HEALING') {
    if (cHeal > 0) parts.push(`+${cHeal} Card HP ×${skill.target_count} ${skill.target_scope}`);
    if (pHeal > 0) parts.push(`+${pHeal} Player HP`);
    if (pDmg > 0) parts.push(`-${pDmg} Enemy Player HP`);
    if (parts.length === 0) parts.push(`Mend ×${skill.target_count} ${skill.target_scope}`);
    return parts.join(' · ');
  }
  if (skill.effect_type === 'BOOSTER') {
    const atkB = skill.atk_boost ?? (skill.stat_type === 'ATK' || !skill.stat_type ? (skill.boost_amount ?? 1) : 0);
    const defB = skill.def_boost ?? (skill.stat_type === 'DEF' ? (skill.boost_amount ?? 1) : 0);
    const hpB = skill.stat_type === 'HP' ? (skill.boost_amount ?? 1) : 0;
    if (atkB > 0) parts.push(`+${atkB} ATK`);
    if (defB > 0) parts.push(`+${defB} DEF`);
    if (hpB > 0) parts.push(`+${hpB} Card HP`);
    if (cHeal > 0) parts.push(`+${cHeal} Card HP`);
    if (pHeal > 0) parts.push(`+${pHeal} Player HP`);
    if ((skill.pierce_pct ?? 0) > 0) parts.push(`${skill.pierce_pct}% Pierce`);
    const dur = skill.duration === 'DUEL' ? 'Duel' : 'Phase';
    return `${parts.join(' / ') || '+1 ATK'} ×${skill.target_count} ${skill.target_scope} (${dur})`;
  }
  if (skill.effect_type === 'STANCE_SWAP') {
    const cd = formatSkillCooldownDuration(skill.cooldown_seconds);
    return `Swap 1 Enemy ↔ 1 Slot${cd ? ` · CD ${cd}` : ''}`;
  }
  const atkR = skill.atk_reduce ?? (skill.stat_type === 'ATK' ? (skill.reduction_amount ?? 1) : 0);
  const defR = skill.def_reduce ?? (skill.stat_type === 'DEF' || !skill.stat_type ? (skill.reduction_amount ?? 1) : 0);
  const hpR = skill.card_damage ?? (skill.stat_type === 'HP' ? (skill.reduction_amount ?? 1) : 0);
  if (atkR > 0) parts.push(`-${atkR} Enemy ATK`);
  if (defR > 0) parts.push(`-${defR} Enemy DEF`);
  if (hpR > 0) parts.push(`-${hpR} Enemy Card HP`);
  if (pDmg > 0) parts.push(`-${pDmg} Enemy Player HP`);
  if ((skill.drain_atk ?? 0) > 0) parts.push(`Drain ${skill.drain_atk} ATK`);
  if ((skill.steal_def ?? 0) > 0) parts.push(`Steal ${skill.steal_def} DEF`);
  const cd = formatSkillCooldownDuration(skill.cooldown_seconds);
  return `${parts.join(' · ') || '-1 Enemy DEF'} (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})${cd ? ` · CD ${cd}` : ''}`;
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
  const list = Array.isArray(player.dynamicSkills) ? player.dynamicSkills : [];
  return list.filter((s) => s.active !== false);
}

export function getRankSkillChoicesForTier(
  skills: DynamicSkillDef[],
  rank: PlayerRank,
): DynamicSkillDef[] {
  return skills
    .filter(
      (s) =>
        s.active !== false &&
        s.type === 'NORMAL' &&
        s.unlock_source.kind === 'RANK' &&
        (s.unlock_source.rank ?? s.unlock_source.refId) === rank,
    )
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

// Built-in passive skill catalog removed: only Admin-created skills exist in the game.
export const PASSIVE_SKILLS_CATALOG: PassiveSkillDef[] = [];

export interface RankTransitionNotice {
  from: PlayerRank;
  to: PlayerRank;
  type: 'PROMOTION' | 'DEMOTION';
}

export interface RecentRivalEntry {
  id: string;
  name: string;
  rank: PlayerRank;
  won: boolean;
  isBot?: boolean;
  playedAt: string;
}

export interface PlayerState {
  username: string;
  avatarUrl?: string | null;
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
  performanceMode?: 'auto' | 'lite' | 'full';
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
  dynamicEffects?: Record<string, CardEffectRegistryEntry>;
  packOpenCount: number;
  livingCardArt?: boolean;
  livingCardArtExpiresAt?: string | null;
  storeUnlocks?: string[];
  storeGiftedItems?: string[];
  eliteAuraUnlocked?: boolean;
  emotePackUnlocked?: boolean;
  founderBundleUnlocked?: boolean;
  recentRivals?: RecentRivalEntry[];
}

export interface TelegramWebApp {
  initData?: string;
  ready: () => void;
  expand: () => void;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  HapticFeedback?: {
    impactOccurred?: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred?: (type: 'error' | 'success' | 'warning') => void;
  };
  openInvoice?: (
    url: string,
    callback?: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void,
  ) => void;
  initDataUnsafe?: {
    user?: {
      username?: string;
      first_name?: string;
      photo_url?: string;
    };
  };
}

// Fix 24: Haptic Feedback Policy (Visual-only default; disabled in Lite mode unless hapticsOnLite=true; no Audio APIs anywhere)
const hapticPolicyState = {
  hapticsEnabled: true,
  hapticsOnLite: false,
  isLiteMode: false,
};

export function setHapticPolicy(policy: Partial<{ hapticsEnabled: boolean; hapticsOnLite: boolean; isLiteMode: boolean }>): void {
  if (typeof policy.hapticsEnabled === 'boolean') hapticPolicyState.hapticsEnabled = policy.hapticsEnabled;
  if (typeof policy.hapticsOnLite === 'boolean') hapticPolicyState.hapticsOnLite = policy.hapticsOnLite;
  if (typeof policy.isLiteMode === 'boolean') hapticPolicyState.isLiteMode = policy.isLiteMode;
}

export function getHapticPolicy(): { hapticsEnabled: boolean; hapticsOnLite: boolean; isLiteMode: boolean; allowed: boolean } {
  const allowed = hapticPolicyState.hapticsEnabled && (!hapticPolicyState.isLiteMode || hapticPolicyState.hapticsOnLite);
  return { ...hapticPolicyState, allowed };
}

export function triggerHaptic(style: 'light' | 'medium' | 'heavy' | 'soft'): void {
  try {
    if (typeof window === 'undefined') return;
    if (!getHapticPolicy().allowed) return;
    const tg = (window as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
    tg?.HapticFeedback?.impactOccurred?.(style);
  } catch {
    // Ignore unsupported WebView haptic environments
  }
}

export function triggerNotificationHaptic(type: 'error' | 'success' | 'warning'): void {
  try {
    if (typeof window === 'undefined') return;
    if (!getHapticPolicy().allowed) return;
    const tg = (window as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
    tg?.HapticFeedback?.notificationOccurred?.(type);
  } catch {
    // Ignore unsupported WebView haptic environments
  }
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

export function formatEffectParamsSummary(params?: CardEffectParams): string {
  if (!params) return '';
  const parts: string[] = [];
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
  return parts.join(' · ');
}

export function resolveCardEffectInfo(
  card: Partial<
    Pick<
      ShadowCard,
      'effectId' | 'effectName' | 'effectSummary' | 'effectParams' | 'special' | 'rarity' | 'mythicPenalty'
    >
  >,
  effectRegistry?: Record<string, CardEffectRegistryEntry>,
): {
  hasEffect: boolean;
  effectId?: string;
  effectName: string;
  effectSummary: string;
  triggerLabel?: string;
  isRegistryEffect: boolean;
  params?: CardEffectParams;
} {
  const rarity = card.rarity ?? 'COMMON';
  const special = card.special ?? 'Double Attack';
  const regEntry = card.effectId ? effectRegistry?.[card.effectId] : undefined;
  if (card.effectId && (regEntry || card.effectName || card.effectSummary || card.effectParams)) {
    const mergedParams: CardEffectParams = {
      ...(regEntry?.params ?? {}),
      ...(card.effectParams ?? {}),
    };
    const customSummary = formatEffectParamsSummary(card.effectParams);
    const baseSummary =
      customSummary ||
      card.effectSummary ||
      regEntry?.description_template ||
      formatEffectParamsSummary(mergedParams) ||
      'Custom Rune Effect';
    const triggerLabel = regEntry?.trigger_phase
      ? regEntry.trigger_phase.replace(/_/g, ' ')
      : 'COMBAT TRIGGER';
    return {
      hasEffect: true,
      effectId: card.effectId,
      effectName: regEntry?.name || card.effectName || card.effectId,
      effectSummary:
        rarity === 'MYTHIC' || rarity === 'EPIC'
          ? `${baseSummary} · Toll: ${card.mythicPenalty ?? 'Recoil -1 HP'}`
          : baseSummary,
      triggerLabel,
      isRegistryEffect: true,
      params: mergedParams,
    };
  }
  if (rarity === 'COMMON' || rarity === 'RARE') {
    return {
      hasEffect: false,
      effectName: 'No Effect',
      effectSummary: 'No Effect · Base combat stats only',
      isRegistryEffect: false,
    };
  }
  return {
    hasEffect: true,
    effectName: special,
    effectSummary: getCardEffectText(special, rarity, card.mythicPenalty),
    triggerLabel: 'INNATE RUNE',
    isRegistryEffect: false,
  };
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
  performanceMode: 'auto',
  deck: INITIAL_DECK,
  deckSlots: ['c1', 'c2', 'c3', null, null],
  unlockedFoils: ['none'],
  equippedFoil: 'none',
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

export function sanitizeTelegramPhotoUrl(raw?: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getTelegramPhotoUrl(tg?: TelegramWebApp): string | null {
  const winTg =
    tg ??
    (typeof window !== 'undefined'
      ? (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp
      : undefined);
  const unsafeUrl = sanitizeTelegramPhotoUrl(winTg?.initDataUnsafe?.user?.photo_url);
  if (unsafeUrl) return unsafeUrl;
  if (typeof winTg?.initData === 'string' && winTg.initData.length > 0) {
    try {
      const params = new URLSearchParams(winTg.initData);
      const userRaw = params.get('user');
      if (userRaw) {
        const parsed = JSON.parse(userRaw) as { photo_url?: unknown };
        const initUrl = sanitizeTelegramPhotoUrl(parsed?.photo_url);
        if (initUrl) return initUrl;
      }
    } catch {
      // Ignore malformed initData strings
    }
  }
  return null;
}

export function initTelegramMiniApp(tg?: TelegramWebApp): string | null {
  if (!tg) return null;
  try {
    tg.ready();
    tg.expand();
    if (tg.disableVerticalSwipes) {
      tg.disableVerticalSwipes();
    }
    tg.setHeaderColor?.('#141117');
    tg.setBackgroundColor?.('#141117');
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
  drawRpDelta?: number;
  playerRank: PlayerRank;
  opponentRank: PlayerRank;
  winStreak: number;
}): {
  rpDelta: number;
  baseDelta: number;
  upsetBonus: boolean;
  streakBonus: number;
  teamBonus: number;
} {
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
      teamBonus: 0,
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
        });

  const rpDelta = rpCalc.rpDelta;
  const modeLabel = '@Vex';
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
  const targetSourceId = target.sourceCardId ?? target.id;
  const remaining = state.deck
    .filter((c) => c.id !== cardId)
    .map((c) => {
      if ((c.sourceCardId ?? c.id) !== targetSourceId) return c;
      if (typeof c.existingCount !== 'number') return c;
      return { ...c, existingCount: Math.max(0, c.existingCount - 1) };
    });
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
  const nextMaxHp =
    typeof target.maxHp === 'number' && Number.isFinite(target.maxHp) && target.maxHp > 0
      ? Math.max(target.maxHp + preview.gainHp, preview.nextHp)
      : undefined;
  const nextCurrentHp =
    typeof target.currentHp === 'number' && Number.isFinite(target.currentHp) && nextMaxHp !== undefined
      ? Math.max(0, Math.min(nextMaxHp, target.currentHp + preview.gainHp))
      : target.currentHp;
  const updatedCard: ShadowCard = {
    ...target,
    baseAtk,
    baseDef,
    baseHp,
    atk: preview.nextAtk,
    def: preview.nextDef,
    hp: preview.nextHp,
    ...(nextMaxHp !== undefined ? { maxHp: nextMaxHp } : {}),
    ...(nextCurrentHp !== undefined ? { currentHp: nextCurrentHp } : {}),
    upgradeLevel: preview.nextLevel,
  };

  const fodderSourceId = fodder.sourceCardId ?? fodder.id;
  const remainingDeck = state.deck
    .filter((c) => c.id !== fodder.id)
    .map((c) => {
      const base = c.id === target.id ? updatedCard : c;
      if ((base.sourceCardId ?? base.id) !== fodderSourceId) return base;
      if (typeof base.existingCount !== 'number') return base;
      return { ...base, existingCount: Math.max(0, base.existingCount - 1) };
    });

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
  _foilId: CardFoilId,
): { nextState: PlayerState; unlockedNow: boolean; error?: string } {
  return {
    nextState: state,
    unlockedNow: false,
    error: 'Holo foil effects have been removed.',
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

export type PackCardWeightMode = 'relative' | 'percentage';

export interface DynamicPackConfig {
  packPrice: number;
  cardsPerPack: number;
  cardWeightMode?: PackCardWeightMode;
  rarityWeights: PackRarityWeights;
  cardWeightOverrides: Record<string, number>;
  duplicateCoreValues: Record<CardRarity, number>;
  holoUnlockOddsPct: number;
  updatedAt?: string;
}

export const DEFAULT_PACK_CONFIG: DynamicPackConfig = {
  packPrice: 40,
  cardsPerPack: 2,
  cardWeightMode: 'relative',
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

export function packPrngUnit(seed: number): number {
  let t = (Math.floor(seed) ^ 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function isCardPackEligible(
  card: Omit<ShadowCard, 'equipped'>,
  weightOverrides: Record<string, number> = {},
): boolean {
  if (card.deleted === true || card.active === false) return false;
  if (typeof card.maxSupply === 'number' && card.maxSupply > 0) {
    const current = typeof card.existingCount === 'number' ? card.existingCount : (card.mintedCount ?? 0);
    if (current >= card.maxSupply) return false;
  }
  const rawW = weightOverrides[card.id] ?? card.packWeight ?? 10;
  return Number.isFinite(rawW) && rawW > 0;
}

export function getEffectiveCardWeight(
  card: Omit<ShadowCard, 'equipped'>,
  weightOverrides: Record<string, number> = {},
  mode: PackCardWeightMode = 'relative',
): number {
  const raw = Number(weightOverrides[card.id] ?? card.packWeight ?? 10);
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  if (mode === 'percentage') {
    return Math.min(100, raw);
  }
  return raw;
}

const RARITY_FALLBACK_ORDER: Array<keyof PackRarityWeights> = [
  'COMMON',
  'RARE',
  'MYTHIC',
  'SHADOW',
  'LEGENDARY',
];

export interface NormalizedPackOddsSummary {
  weightMode: PackCardWeightMode;
  rarityPct: Record<keyof PackRarityWeights, number>;
  raritySumRaw: number;
  eligibleCounts: Record<keyof PackRarityWeights, number>;
  cards: Array<{
    id: string;
    name: string;
    rarity: CardRarity;
    rawWeight: number;
    withinRarityPct: number;
    overallPct: number;
  }>;
  warnings: string[];
}

export function computeNormalizedPackOdds(
  cardPool: Omit<ShadowCard, 'equipped'>[] = PACK_CARD_POOL,
  packConfig?: Partial<DynamicPackConfig>,
): NormalizedPackOddsSummary {
  const mode: PackCardWeightMode = packConfig?.cardWeightMode === 'percentage' ? 'percentage' : 'relative';
  const overrides = packConfig?.cardWeightOverrides ?? {};
  const rw = {
    ...DEFAULT_PACK_CONFIG.rarityWeights,
    ...(packConfig?.rarityWeights ?? {}),
  };

  const eligiblePool = cardPool.filter((c) => isCardPackEligible(c, overrides));
  const eligibleCounts: Record<keyof PackRarityWeights, number> = {
    COMMON: 0,
    RARE: 0,
    MYTHIC: 0,
    SHADOW: 0,
    LEGENDARY: 0,
  };
  for (const c of eligiblePool) {
    const bucket = (c.rarity === 'EPIC' ? 'MYTHIC' : c.rarity) as keyof PackRarityWeights;
    eligibleCounts[bucket] = (eligibleCounts[bucket] ?? 0) + 1;
  }

  const raritySumRaw = RARITY_FALLBACK_ORDER.reduce((acc, r) => acc + Math.max(0, Number(rw[r] ?? 0)), 0);
  const effectiveRarityRaw: Record<keyof PackRarityWeights, number> = {
    COMMON: eligibleCounts.COMMON > 0 ? Math.max(0, Number(rw.COMMON ?? 0)) : 0,
    RARE: eligibleCounts.RARE > 0 ? Math.max(0, Number(rw.RARE ?? 0)) : 0,
    MYTHIC: eligibleCounts.MYTHIC > 0 ? Math.max(0, Number(rw.MYTHIC ?? 0)) : 0,
    SHADOW: eligibleCounts.SHADOW > 0 ? Math.max(0, Number(rw.SHADOW ?? 0)) : 0,
    LEGENDARY: eligibleCounts.LEGENDARY > 0 ? Math.max(0, Number(rw.LEGENDARY ?? 0)) : 0,
  };
  const effectiveSum = RARITY_FALLBACK_ORDER.reduce((acc, r) => acc + effectiveRarityRaw[r], 0);
  const denom = effectiveSum > 0 ? effectiveSum : eligiblePool.length > 0 ? 1 : 0;

  const rarityPct: Record<keyof PackRarityWeights, number> = {
    COMMON: denom > 0 ? Number(((effectiveRarityRaw.COMMON / denom) * 100).toFixed(2)) : 0,
    RARE: denom > 0 ? Number(((effectiveRarityRaw.RARE / denom) * 100).toFixed(2)) : 0,
    MYTHIC: denom > 0 ? Number(((effectiveRarityRaw.MYTHIC / denom) * 100).toFixed(2)) : 0,
    SHADOW: denom > 0 ? Number(((effectiveRarityRaw.SHADOW / denom) * 100).toFixed(2)) : 0,
    LEGENDARY: denom > 0 ? Number(((effectiveRarityRaw.LEGENDARY / denom) * 100).toFixed(2)) : 0,
  };

  const warnings: string[] = [];
  if (Math.abs(raritySumRaw - 100) > 0.05) {
    warnings.push(`Rarity weights sum to ${Number(raritySumRaw.toFixed(2))} (auto-normalized to 100%).`);
  }
  for (const r of RARITY_FALLBACK_ORDER) {
    if (Number(rw[r] ?? 0) > 0 && eligibleCounts[r] === 0) {
      warnings.push(`No eligible active cards in ${r}; rolls fall back to next available rarity.`);
    }
  }

  const cardsOut: NormalizedPackOddsSummary['cards'] = [];
  for (const r of RARITY_FALLBACK_ORDER) {
    const bucketCards = eligiblePool.filter((c) => (c.rarity === 'EPIC' ? 'MYTHIC' : c.rarity) === r);
    const weightSum = bucketCards.reduce((acc, c) => acc + getEffectiveCardWeight(c, overrides, mode), 0);
    if (mode === 'percentage' && bucketCards.length > 0 && Math.abs(weightSum - 100) > 0.1) {
      warnings.push(`${r} card percentages sum to ${Number(weightSum.toFixed(1))}% (normalized internally).`);
    }
    for (const c of bucketCards) {
      const w = getEffectiveCardWeight(c, overrides, mode);
      const withinRarityPct = weightSum > 0 ? (w / weightSum) * 100 : 0;
      const overallPct = (rarityPct[r] * withinRarityPct) / 100;
      cardsOut.push({
        id: c.id,
        name: c.name,
        rarity: c.rarity,
        rawWeight: w,
        withinRarityPct: Number(withinRarityPct.toFixed(2)),
        overallPct: Number(overallPct.toFixed(3)),
      });
    }
  }

  return {
    weightMode: mode,
    rarityPct,
    raritySumRaw,
    eligibleCounts,
    cards: cardsOut,
    warnings,
  };
}

export function rollCardFromProbabilityTable(opts: {
  seed: number;
  cardPool: Omit<ShadowCard, 'equipped'>[];
  packConfig?: Partial<DynamicPackConfig>;
  excludeTemplateIds?: Set<string>;
}): Omit<ShadowCard, 'equipped'> | null {
  const mode: PackCardWeightMode = opts.packConfig?.cardWeightMode === 'percentage' ? 'percentage' : 'relative';
  const overrides = opts.packConfig?.cardWeightOverrides ?? {};
  const rw = {
    ...DEFAULT_PACK_CONFIG.rarityWeights,
    ...(opts.packConfig?.rarityWeights ?? {}),
  };

  let eligiblePool = opts.cardPool.filter((c) => isCardPackEligible(c, overrides));
  if (eligiblePool.length === 0) return null;

  if (opts.excludeTemplateIds && opts.excludeTemplateIds.size > 0) {
    const deduped = eligiblePool.filter((c) => !opts.excludeTemplateIds!.has(c.id));
    if (deduped.length > 0) {
      eligiblePool = deduped;
    }
  }

  const byRarity: Record<keyof PackRarityWeights, Omit<ShadowCard, 'equipped'>[]> = {
    COMMON: [],
    RARE: [],
    MYTHIC: [],
    SHADOW: [],
    LEGENDARY: [],
  };
  for (const c of eligiblePool) {
    const bucket = (c.rarity === 'EPIC' ? 'MYTHIC' : c.rarity) as keyof PackRarityWeights;
    byRarity[bucket].push(c);
  }

  // Step 1: Roll target rarity using normalized rarityWeights across buckets with >0 weight
  const weightedBuckets = RARITY_FALLBACK_ORDER.map((r) => ({
    rarity: r,
    weight: Math.max(0, Number(rw[r] ?? 0)),
  })).filter((b) => b.weight > 0);
  const bucketTotal = weightedBuckets.reduce((acc, b) => acc + b.weight, 0);

  let targetRarity: keyof PackRarityWeights = 'COMMON';
  if (bucketTotal > 0 && weightedBuckets.length > 0) {
    let rCursor = packPrngUnit(opts.seed) * bucketTotal;
    targetRarity = weightedBuckets[weightedBuckets.length - 1]!.rarity;
    for (const b of weightedBuckets) {
      if (rCursor < b.weight) {
        targetRarity = b.rarity;
        break;
      }
      rCursor -= b.weight;
    }
  }

  // Deterministic rarity fallback when rolled rarity has no eligible cards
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

  // Step 2: Roll card inside chosen rarity bucket using normalized relative weight or percentage
  const weightedCards = candidates.map((c) => ({
    card: c,
    weight: getEffectiveCardWeight(c, overrides, mode),
  })).filter((item) => item.weight > 0);

  if (weightedCards.length === 0) return null;
  const totalWeight = weightedCards.reduce((acc, item) => acc + item.weight, 0);
  if (totalWeight <= 0) return weightedCards[0]!.card;

  let cursor = packPrngUnit(opts.seed + 1013904223) * totalWeight;
  for (const item of weightedCards) {
    if (cursor < item.weight) return item.card;
    cursor -= item.weight;
  }
  return weightedCards[weightedCards.length - 1]!.card;
}

export function unsealObsidianPack(
  state: PlayerState,
  opts?: {
    cost?: number;
    seed?: number;
    packConfig?: DynamicPackConfig;
    cardPool?: Omit<ShadowCard, 'equipped'>[];
    effectRegistry?: Record<string, { params?: object }>;
  },
): { nextState: PlayerState; opened: OpenedPackResult | null; error?: string } {
  const cfg = opts?.packConfig;
  const cost = opts?.cost ?? cfg?.packPrice ?? 40;
  if (state.cores < cost) {
    return { nextState: state, opened: null, error: `Not enough Cores — need ${cost}` };
  }

  const overrides = cfg?.cardWeightOverrides ?? {};
  const sourcePool = opts?.cardPool ?? PACK_CARD_POOL;
  const eligiblePool = sourcePool.filter((c) => isCardPackEligible(c, overrides));
  if (eligiblePool.length === 0) {
    return {
      nextState: state,
      opened: null,
      error: 'Pack supply exhausted — no active vessels available.',
    };
  }

  const packIdx = state.packOpenCount ?? 0;
  const hasSeed = typeof opts?.seed === 'number';
  const baseSeed = hasSeed ? Math.abs(Math.floor(opts!.seed!)) : packIdx * 7919 + state.deck.length * 104729 + 17;

  let rawDrops: [Omit<ShadowCard, 'equipped'>, Omit<ShadowCard, 'equipped'>];

  if (!hasSeed && packIdx === 0) {
    // First Pack Showcase: Radiant Mythic + Special Shadow (when available & eligible)
    const first =
      eligiblePool.find((c) => c.id === 'pack-mythic-blade') ??
      eligiblePool[0]!;
    const second =
      eligiblePool.find((c) => c.id === 'pack-shadow-tank' && c.id !== first.id) ??
      eligiblePool.find((c) => c.id !== first.id) ??
      first;
    rawDrops = [first, second];
  } else if (!hasSeed && packIdx === 1) {
    // Second Pack Showcase: Electric Rare + Common Duplicate conversion (when available & eligible)
    const first =
      eligiblePool.find((c) => c.id === 'pack-rare-lancer') ??
      eligiblePool[0]!;
    const second =
      eligiblePool.find((c) => c.id === 'c4' && c.id !== first.id) ??
      eligiblePool.find((c) => c.id !== first.id) ??
      first;
    rawDrops = [first, second];
  } else {
    const first = rollCardFromProbabilityTable({
      seed: baseSeed + 101,
      cardPool: eligiblePool,
      packConfig: cfg,
    });
    const pickedIds = new Set<string>(first ? [first.id] : []);
    const second = rollCardFromProbabilityTable({
      seed: baseSeed + 9973,
      cardPool: eligiblePool,
      packConfig: cfg,
      excludeTemplateIds: pickedIds,
    });
    if (!first || !second) {
      return {
        nextState: state,
        opened: null,
        error: 'Pack supply exhausted — no active vessels available.',
      };
    }
    rawDrops = [first, second];
  }

  const equippedSkills = state.equippedSkillIds ?? [];
  const collectorEquipped = equippedSkills.includes('collectors-focus');
  const collectorLv = state.skillLevels?.['collectors-focus'] ?? 1;
  const dupMultiplier = collectorEquipped ? 1 + (25 + (collectorLv - 1) * 10) / 100 : 1;

  let workingDeck = [...state.deck];
  let totalDuplicateCores = 0;

  const dropResults: PackDropResult[] = rawDrops.map((template, idx) => {
    const rolledStarTier = hasSeed || packIdx >= 2
      ? rollStarTierForCard(template.rarity, baseSeed + idx * 31 + 5, template.starTier)
      : (template.starTier ?? getDefaultStarTierForRarity(template.rarity));
    const scaled = scaleCardStatsForStarTier(template, rolledStarTier);
    const regParamsRaw = template.effectId ? opts?.effectRegistry?.[template.effectId]?.params : undefined;
    const regParams = regParamsRaw
      ? Object.fromEntries(
          Object.entries(regParamsRaw).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)),
        ) as Record<string, number>
      : undefined;
    const resolvedEffectParams =
      template.effectParams ??
      (regParams && Object.keys(regParams).length > 0 ? regParams : undefined);
    const isFrozen = Boolean(template.frozen || template.rarity === 'SHADOW' || template.penaltyTag?.includes('FROZEN'));

    const existing = workingDeck.find(
      (c) =>
        (c.sourceCardId && c.sourceCardId === template.id) ||
        c.id === template.id ||
        c.name.toLowerCase() === template.name.toLowerCase(),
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
          ...(resolvedEffectParams ? { effectParams: existing.effectParams ?? resolvedEffectParams } : {}),
          existingCount: template.existingCount ?? existing.existingCount,
          maxSupply: template.maxSupply ?? existing.maxSupply ?? null,
        },
        isDuplicate: true,
        duplicateCores: dupCores,
      };
    }
    const nextSerial = (template.mintedCount ?? 0) + 1;
    const nextExisting =
      typeof template.existingCount === 'number'
        ? template.existingCount + 1
        : nextSerial;
    const newCard: ShadowCard = {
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
      ...(resolvedEffectParams ? { effectParams: resolvedEffectParams } : {}),
      equipped: false,
    };
    workingDeck = [...workingDeck, newCard];
    return {
      card: newCard,
      isDuplicate: false,
      duplicateCores: 0,
    };
  });

  // Holo foil unlocks removed; cards remain pure 2D Living Card Art
  const unlockedFoil: CardFoilOption | null = null;

  const nextState: PlayerState = {
    ...state,
    cores: state.cores - cost + totalDuplicateCores,
    deck: workingDeck,
    unlockedFoils: state.unlockedFoils ?? ['none'],
    equippedFoil: 'none',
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
  const dynPool = getAllDynamicSkillsForPlayer(state);
  const dyn = dynPool.find((s) => s.skill_id === skillId);
  if (dyn) {
    return { id: dyn.skill_id, name: dyn.name, baseCost: dyn.baseCost, maxLevel: dyn.maxLevel };
  }
  return undefined;
}

export function getSkillUpgradeCost(skillId: string, level: number, dynamicSkills?: DynamicSkillDef[]): number {
  const dyn = (dynamicSkills ?? []).find((s) => s.skill_id === skillId);
  const base = dyn?.baseCost ?? 30;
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

export function isLivingCardArtActive(
  state: Pick<PlayerState, 'livingCardArt' | 'livingCardArtExpiresAt'>,
  nowMs = Date.now(),
): boolean {
  const expiresAt = state.livingCardArtExpiresAt;
  if (expiresAt) {
    const expMs = Date.parse(expiresAt);
    if (Number.isFinite(expMs)) {
      return expMs > nowMs;
    }
  }
  return Boolean(state.livingCardArt);
}

export function formatLivingArtExpiry(
  expiresAt: string | null | undefined,
  nowMs = Date.now(),
): { active: boolean; daysLeft: number; label: string } {
  if (!expiresAt) {
    return { active: false, daysLeft: 0, label: 'Not active' };
  }
  const expMs = Date.parse(expiresAt);
  if (!Number.isFinite(expMs) || expMs <= nowMs) {
    return { active: false, daysLeft: 0, label: 'Expired · Renew' };
  }
  const daysLeft = Math.max(1, Math.ceil((expMs - nowMs) / (24 * 60 * 60 * 1000)));
  const dateStr = new Date(expMs).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return { active: true, daysLeft, label: `${daysLeft}d left · ${dateStr}` };
}

export function isStoreItemOwned(state: PlayerState, itemId: StoreItemId): boolean {
  if (itemId === 'living-card-art') return isLivingCardArtActive(state);
  const unlocks = new Set(state.storeUnlocks ?? []);
  if (unlocks.has(itemId)) return true;
  if (itemId === 'elite-aura') return Boolean(state.eliteAuraUnlocked);
  if (itemId === 'extra-emotes') return Boolean(state.emotePackUnlocked);
  if (itemId === 'founder-bundle') return Boolean(state.founderBundleUnlocked);
  return false;
}

export function applyStoreUnlockToState(
  state: PlayerState,
  itemId: StoreItemId,
  opts?: { nowMs?: number; subscriptionDays?: number },
): PlayerState {
  const nowMs = opts?.nowMs ?? Date.now();
  const subDays = opts?.subscriptionDays ?? LIVING_CARD_ART_SUBSCRIPTION_DAYS;
  const extendLivingArt = (): string => {
    const existingMs = state.livingCardArtExpiresAt ? Date.parse(state.livingCardArtExpiresAt) : NaN;
    const baseMs = Number.isFinite(existingMs) && existingMs > nowMs ? existingMs : nowMs;
    return new Date(baseMs + subDays * 24 * 60 * 60 * 1000).toISOString();
  };

  const unlocks = new Set(state.storeUnlocks ?? []);
  unlocks.add(itemId);

  let livingCardArt = isLivingCardArtActive(state, nowMs);
  let livingCardArtExpiresAt = state.livingCardArtExpiresAt ?? null;
  let eliteAuraUnlocked = Boolean(state.eliteAuraUnlocked);
  let emotePackUnlocked = Boolean(state.emotePackUnlocked);
  let founderBundleUnlocked = Boolean(state.founderBundleUnlocked);

  if (itemId === 'living-card-art') {
    livingCardArt = true;
    livingCardArtExpiresAt = extendLivingArt();
  } else if (itemId === 'elite-aura') {
    eliteAuraUnlocked = true;
  } else if (itemId === 'extra-emotes') {
    emotePackUnlocked = true;
  } else if (itemId === 'founder-bundle') {
    founderBundleUnlocked = true;
    livingCardArt = true;
    livingCardArtExpiresAt = extendLivingArt();
    eliteAuraUnlocked = true;
    emotePackUnlocked = true;
    unlocks.add('living-card-art');
    unlocks.add('elite-aura');
    unlocks.add('extra-emotes');
  }

  return {
    ...state,
    livingCardArt,
    livingCardArtExpiresAt,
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

const SUGGEST_RARITY_WEIGHT: Record<CardRarity, number> = {
  LEGENDARY: 12,
  SHADOW: 10,
  MYTHIC: 8,
  EPIC: 8,
  RARE: 5,
  COMMON: 2,
};

export function suggestOptimalDeckSlots(deck: ShadowCard[]): {
  slots: (string | null)[];
  hasFullCore: boolean;
  summary: string;
} {
  const alive = deck.filter((c) => !c.destroyed && getCardCurrentHp(c) > 0);
  const candidates = alive.length > 0 ? alive : deck;
  const usedIds = new Set<string>();
  let shadowUsed = false;

  const scoreForRole = (c: ShadowCard, targetRole: CardRole | 'FLEX'): number => {
    const maxHp = Math.max(1, getCardMaxHp(c));
    const curHp = getCardCurrentHp(c);
    const hpRatio = curHp / maxHp;
    const rarityScore = SUGGEST_RARITY_WEIGHT[c.rarity] ?? 1;
    const starBonus = (c.starTier ?? 0) * 1.5;
    const role = getCardRole(c.special);
    const statPower =
      targetRole === 'STRIKE'
        ? c.atk * 2.2 + curHp * 0.4 + c.def * 0.5
        : targetRole === 'GUARD'
          ? c.def * 2.2 + curHp * 0.6 + c.atk * 0.4
          : targetRole === 'CHANNEL'
            ? (c.atk + c.def) * 1.1 + curHp * 0.6
            : c.atk + c.def + curHp * 0.7;
    const fitBonus = targetRole !== 'FLEX' && role === targetRole ? 18 : targetRole === 'FLEX' ? 0 : -4;
    return statPower + rarityScore + starBonus + hpRatio * 8 + fitBonus;
  };

  const pickBest = (targetRole: CardRole | 'FLEX', strictSupportOnly = false): ShadowCard | null => {
    const pool = candidates.filter((c) => {
      if (usedIds.has(c.id)) return false;
      if (c.rarity === 'SHADOW' && shadowUsed) return false;
      if (strictSupportOnly && getCardRole(c.special) !== 'CHANNEL') return false;
      return true;
    });
    if (pool.length === 0) return null;
    pool.sort((a, b) => scoreForRole(b, targetRole) - scoreForRole(a, targetRole));
    const picked = pool[0]!;
    usedIds.add(picked.id);
    if (picked.rarity === 'SHADOW') shadowUsed = true;
    return picked;
  };

  // Palace-Openings S1-S3: Front-Left (ATK/DEF), Front-Right (DEF/ATK), Mage (Support-only)
  const s1 = pickBest('STRIKE');
  const s2 = pickBest('GUARD');
  const s3 = pickBest('CHANNEL', true);
  const s4 = pickBest('FLEX');
  const s5 = pickBest('FLEX');

  const slots: (string | null)[] = [
    s1?.id ?? null,
    s2?.id ?? null,
    s3?.id ?? null,
    s4?.id ?? null,
    s5?.id ?? null,
  ];
  const hasFullCore = Boolean(
    s1 &&
    s2 &&
    s3 && getCardRole(s3.special) === 'CHANNEL',
  );
  const count = slots.filter(Boolean).length;
  const summary = hasFullCore
    ? `Palace 3-Core (${s1?.name ?? '—'}, ${s2?.name ?? '—'}, Mage: ${s3?.name ?? '—'}) + ${[s4, s5].filter(Boolean).length} Flex`
    : `Equipped top ${count} vessel(s)${s3 ? ' + Support Mage' : ' (no Support Mage owned)'}`;
  return { slots, hasFullCore, summary };
}


