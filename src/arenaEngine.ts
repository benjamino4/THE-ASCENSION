import {
  DEFAULT_GAME_CONFIG,
  calculateRpChange,
  getCardElement,
  getElementAdvantageEdge,
  type ArenaMode,
  type CardElement,
  type CardRarity,
  type CardSpecial,
  type DynamicSkillDef,
  type GlobalGameConfig,
  type PlayerRank,
  type PlayerState,
  type ShadowCard,
  type SkillBoostStat,
  type SkillEffectType,
  type SkillIconKey,
} from './gameState.ts';

export type RoleSlot = 'WARRIOR' | 'SENTINEL' | 'MAGE';

export const ROLE_SLOTS: RoleSlot[] = ['WARRIOR', 'SENTINEL', 'MAGE'];

export type PalaceSlotKey = 'FRONT_LEFT' | 'FRONT_RIGHT' | 'MAGE';
export type PalaceRole = 'ATK_MAJOR' | 'DEF_MAJOR' | 'SUPPORT';
export type PairingDeclaration = 'ALIGNED' | 'SWAPPED' | 'SINGLE_LEFT' | 'SINGLE_RIGHT';
export type TacticalBonusCode =
  | 'BREACH'
  | 'DIRECT_BREACH'
  | 'DUELIST_EDGE'
  | 'GUARD_HOLD'
  | 'FLANK'
  | 'ELEMENT_EDGE'
  | 'CHIP_1'
  | 'DEF_DECAY';

export type DuelPhase =
  | 'PLANNING'
  | 'REVEAL'
  | 'CLASH_RESOLVE'
  | 'DUEL_END'
  | 'ARISE_SHATTER'
  | 'ARISE_EXTRACTED';

export type EffectTriggerPhase =
  | 'PHASE_1_AUTO_CLASH'
  | 'PHASE_2_FLEX'
  | 'POST_CLASH'
  | 'ON_DEATH'
  | 'ON_EXTRACT';

export type EffectTarget =
  | 'SELF_WARRIOR'
  | 'SELF_SENTINEL'
  | 'SELF_MAGE'
  | 'ENEMY'
  | 'BOTH';

export interface EffectParams {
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

export interface DynamicEffectDef {
  effect_id: string;
  name: string;
  description_template: string;
  trigger_phase: EffectTriggerPhase;
  target: EffectTarget;
  params: EffectParams;
  mythic_penalty_params?: {
    recoilCore?: number;
    exposeDef?: number;
  };
  enabled: boolean;
  is_builtin?: boolean;
  template_key?: string;
  created_at?: string;
}

export interface ScenarioRuleModifier {
  scenario_id: string;
  title: string;
  hidden_rule_text: string;
  warriorAtkDelta?: number;
  sentinelDefDelta?: number;
  mageBoostMultiplier?: number;
  shadowEscalationDelta?: number;
  extractionChanceBonus?: number;
}

export interface ArenaCard {
  id: string;
  name: string;
  rarity: CardRarity;
  atk: number;
  def: number;
  maxHp: number;
  currentHp: number;
  special: CardSpecial;
  element?: CardElement;
  penaltyTag?: string;
  mythicPenalty?: string;
  upgradeLevel?: number;
  sourceCardId?: string;
  artSourceName?: string;
  effectId?: string;
  effectName?: string;
  effectSummary?: string;
  effectParams?: EffectParams;
  starTier?: number;
  artMotifKey?: string;
  visualColor?: string;
  shadowExtractable?: boolean;
  statusTags?: string[];
  defeated?: boolean;
  serialNumber?: number;
  existingCount?: number;
  maxSupply?: number | null;
}

export interface ArenaBalanceConfig extends Partial<GlobalGameConfig> {
  baseCoreHp: number;
  perfectFitWarriorAtk: number;
  perfectFitSentinelDef: number;
  perfectFitMageSpecial: number;
  liquidHpScale: number;
  awakeningHpThreshold?: number;
  elementsEnabled?: boolean;
}

export const DEFAULT_ARENA_BALANCE_CONFIG: ArenaBalanceConfig = {
  ...DEFAULT_GAME_CONFIG,
  baseCoreHp: 12,
  perfectFitWarriorAtk: 1,
  perfectFitSentinelDef: 1,
  perfectFitMageSpecial: 1,
  liquidHpScale: 1,
  awakeningHpThreshold: 3,
  elementsEnabled: true,
};

export type FormationSlots = Record<RoleSlot, ArenaCard | null>;
export type LockedSlotsMap = Record<RoleSlot, boolean>;

export interface GraveyardEntry {
  card: ArenaCard;
  role: RoleSlot;
  turnLost: number;
  causeOfDeath: string;
}

export interface ClashStatModifier {
  label: string;
  delta: number;
}

export interface TriggeredEffectBadge {
  side: 'PLAYER' | 'OPPONENT';
  badge: string;
  text: string;
  tone: 'crimson' | 'cyan' | 'violet' | 'emerald' | 'amber';
}

export interface WarriorVsSentinelBreakdown {
  attackerSide: 'PLAYER' | 'OPPONENT';
  attackerName: string;
  baseAtk: number;
  atkModifiers: ClashStatModifier[];
  finalAtk: number;
  defenderName: string;
  baseDef: number;
  defModifiers: ClashStatModifier[];
  finalDef: number;
  effectiveDef: number;
  pierceIgnoredDef: number;
  damageToSentinel: number;
  sentinelHpBefore: number;
  sentinelHpAfter: number;
  sentinelShattered: boolean;
  breakthroughToMage: number;
  breakthroughToCore: number;
  attackerElement?: CardElement;
  defenderElement?: CardElement;
  elementAtkEdge?: number;
  elementDefEdge?: number;
  formulaLine: string;
}

export interface MageClashBreakdown {
  playerMageName: string;
  playerSpecial: CardSpecial;
  playerPower: number;
  oppMageName: string;
  oppSpecial: CardSpecial;
  oppPower: number;
  damageToOppMage: number;
  damageToPlayerMage: number;
  playerElement?: CardElement;
  oppElement?: CardElement;
  playerElementEdge?: number;
  oppElementEdge?: number;
  summaryLine: string;
}

export interface RoleOutcome {
  role: RoleSlot;
  playerCard: ArenaCard | null;
  opponentCard: ArenaCard | null;
  playerPower: number;
  opponentPower: number;
  damageToOpponentCard: number;
  damageToPlayerCard: number;
  opponentCardDefeated: boolean;
  playerCardDefeated: boolean;
  coreDamageToOpponent: number;
  coreDamageToPlayer: number;
  effectLabel: string;
}

export interface MageBuffAction {
  side: 'PLAYER' | 'OPPONENT';
  targetRole: 'WARRIOR' | 'SENTINEL';
  buffKind: 'EMPOWER' | 'SHIELD';
  amount: number;
  plaqueText: string;
}

export interface TacticalBonusPlaque {
  code: TacticalBonusCode;
  label: string;
  delta: number;
  cappedDelta: number;
  targetStat: 'ATK' | 'DEF' | 'DMG';
  attackerSlot?: RoleSlot;
  defenderSlot?: RoleSlot;
  side: 'PLAYER' | 'OPPONENT';
}

export interface PalaceAttackBreakdown {
  attackerSide: 'PLAYER' | 'OPPONENT';
  attackerSlot: RoleSlot;
  attackerPalaceSlot: PalaceSlotKey;
  attackerName: string;
  attackerRole: PalaceRole;
  targetSlot: RoleSlot;
  targetPalaceSlot: PalaceSlotKey;
  targetWasEmpty: boolean;
  defenderName: string;
  defenderRole: PalaceRole | null;
  baseAtk: number;
  atkModifiers: ClashStatModifier[];
  finalAtk: number;
  baseDef: number;
  defModifiers: ClashStatModifier[];
  finalDef: number;
  effectiveDef: number;
  pierceIgnoredDef: number;
  baseDamage: number;
  bonusPlaques: TacticalBonusPlaque[];
  uncappedBonusDamage: number;
  appliedBonusDamage: number;
  totalBonusCap: number;
  antiStalemateChipApplied: boolean;
  totalAttackDamage: number;
  defenderHpBefore: number;
  defenderHpAfter: number;
  defenderDestroyed: boolean;
  overkillDamage: number;
  overflowToMage: number;
  overflowToPlayerHp: number;
  mageHpBefore: number;
  mageHpAfter: number;
  mageDestroyed: boolean;
  guardHoldTriggered: boolean;
  duelistEdgeTriggered: boolean;
  defDecayApplied: boolean;
  attackerElement?: CardElement;
  defenderElement?: CardElement;
  elementAtkEdge?: number;
  formulaLine: string;
}

export interface PalaceOverflowChain {
  attackerSide: 'PLAYER' | 'OPPONENT';
  targetSlot: RoleSlot;
  targetPalaceSlot: PalaceSlotKey;
  totalOverflow: number;
  toMage: number;
  toPlayerHp: number;
  mageDestroyed: boolean;
}

export interface PalaceCarryOverMods {
  atkBuffs: Partial<Record<RoleSlot, number>>;
  defBuffs: Partial<Record<RoleSlot, number>>;
  defDecay: Partial<Record<RoleSlot, number>>;
}

export interface ClashSummary {
  turn: number;
  prePlayerFormation: FormationSlots;
  preOpponentFormation: FormationSlots;
  prePlayerCoreHp: number;
  preOpponentCoreHp: number;
  playerMageBuff: MageBuffAction;
  opponentMageBuff: MageBuffAction;
  playerFormation: FormationSlots;
  opponentFormation: FormationSlots;
  roles: Record<RoleSlot, RoleOutcome>;
  playerWarriorVsOppSentinel: WarriorVsSentinelBreakdown;
  oppWarriorVsPlayerSentinel: WarriorVsSentinelBreakdown;
  mageBreakdown: MageClashBreakdown;
  triggeredEffects: TriggeredEffectBadge[];
  clashWinner: 'PLAYER' | 'OPPONENT' | 'DRAW';
  totalCoreDamageToOpponent: number;
  totalCoreDamageToPlayer: number;
  playerHeal: number;
  opponentHeal: number;
  playerShieldGranted: number;
  opponentShieldGranted: number;
  warriorEmpowered: boolean;
  enemyShieldStolen: boolean;
  escalationActive: boolean;
  playerAwakened: boolean;
  opponentAwakened: boolean;
  playerDefeatedIds: string[];
  opponentDefeatedIds: string[];
  logLines: [string, string];
  // Palace-Openings literal fields
  playerPairing?: PairingDeclaration;
  opponentPairing?: PairingDeclaration;
  attacks?: PalaceAttackBreakdown[];
  allBonusPlaques?: TacticalBonusPlaque[];
  overflowChains?: PalaceOverflowChain[];
  playerMageHpBefore?: number;
  playerMageHpAfter?: number;
  opponentMageHpBefore?: number;
  opponentMageHpAfter?: number;
  nextCarryOver?: {
    player: PalaceCarryOverMods;
    opponent: PalaceCarryOverMods;
  };
}

export interface ColiseumDuelState {
  mode: ArenaMode;
  turn: number;
  maxTurns: number;
  unlimitedTurns?: boolean;
  playerShadowPerfectFitUsed?: boolean;
  opponentShadowPerfectFitUsed?: boolean;
  phase: DuelPhase;
  playerName: string;
  playerRank: PlayerRank;
  playerWinStreak: number;
  opponentName: string;
  opponentRank: PlayerRank;
  opponentRankLabel: string;
  isFinalTrial?: boolean;
  playerHp: number;
  playerMaxHp: number;
  opponentHp: number;
  opponentMaxHp: number;
  playerShield: number;
  opponentShield: number;
  playerHand: ArenaCard[];
  playerReserve: ArenaCard[];
  playerSlots: FormationSlots;
  playerSlotsLocked: LockedSlotsMap;
  opponentSlots: FormationSlots;
  opponentSlotsLocked: LockedSlotsMap;
  selectedHandCardId: string | null;
  opponentPool: ArenaCard[];
  pendingPlayerFormation: FormationSlots | null;
  pendingOpponentFormation: FormationSlots | null;
  lastClash: ClashSummary | null;
  combatLog: [string, string];
  winner: 'PLAYER' | 'OPPONENT' | 'DRAW' | null;
  defeatReason?: string;
  coresReward: number;
  rpReward: number;
  rpBreakdown?: {
    baseDelta: number;
    upsetBonus: boolean;
    streakBonus: number;
    teamBonus: number;
  };
  mvpBonusCores: number;
  upsetBonus: boolean;
  extractionChancePct: number;
  extractedShadow: ShadowCard | null;
  totalDamageDealt: number;
  totalDamageTaken: number;
  bestMatchCard: ArenaCard | null;
  bestMatchDamage: number;
  lostCards: ArenaCard[];
  playerGraveyard: GraveyardEntry[];
  opponentGraveyard: GraveyardEntry[];
  playedCards: ArenaCard[];
  fromScenario?: boolean;
  activeScenarioTitle?: string;
  activeScenarioRuleText?: string;
  perfectFitWarriorAtk?: number;
  perfectFitSentinelDef?: number;
  perfectFitMageSpecial?: number;
  awakeningHpThreshold?: number;
  strictEquippedDeck?: boolean;
  isPractice?: boolean;
  practiceBotDifficulty?: 'PASSIVE' | 'EASY' | 'MEDIUM';
  elementsEnabled?: boolean;
  damagedCards?: Array<{ id: string; name: string; rarity: CardRarity; currentHp: number; maxHp: number }>;
  usedSkillIdsDuel?: string[];
  usedSkillIdsPhase?: string[];
  tempStatBuffs?: TempSkillStatBuff[];
  effectRegistry?: Record<string, DynamicEffectDef>;
  lastSkillActivation?: DuelSkillActivationRecord | null;
  playerLivingArt?: boolean;
  opponentLivingArt?: boolean;
  // Palace-Openings duel state
  playerPairing?: PairingDeclaration;
  opponentPairing?: PairingDeclaration;
  playerFrontTargets?: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>>;
  opponentFrontTargets?: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>>;
  playerMageTarget?: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL';
  opponentMageTarget?: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL';
  playerCarryOverMods?: PalaceCarryOverMods;
  opponentCarryOverMods?: PalaceCarryOverMods;
  playerRoundPenaltyHp?: number;
  opponentRoundPenaltyHp?: number;
  balanceConfigSnapshot?: GlobalGameConfig;
  lastPlacementError?: string | null;
}

export interface TempSkillStatBuff {
  cardId: string;
  side: 'PLAYER' | 'OPPONENT';
  stat: SkillBoostStat;
  delta: number;
  duration: 'PHASE' | 'DUEL';
  skillId: string;
  skillName: string;
}

export interface DuelSkillActivationRecord {
  id: string;
  skillId: string;
  skillName: string;
  effectType: SkillEffectType;
  iconKey: SkillIconKey;
  plaque: string;
  tone: 'emerald' | 'amber' | 'violet' | 'crimson';
  targetCardIds: string[];
  cooldownStartedSec: number;
  summary: string;
  timestamp: number;
}

const RAW_FALLBACK_CARDS: Omit<ArenaCard, 'maxHp' | 'currentHp'>[] = [
  {
    id: 'h-ember',
    name: 'Ember Striker',
    rarity: 'RARE',
    atk: 5,
    def: 3,
    special: 'Double Attack',
    artSourceName: 'Fang Wolf in a Tie',
  },
  {
    id: 'h-fang',
    name: 'Brick-Back Yama',
    rarity: 'MYTHIC',
    atk: 6,
    def: 2,
    special: 'Pierce',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'h-aegis',
    name: 'Goldfish Tank Guard',
    rarity: 'RARE',
    atk: 2,
    def: 4,
    special: 'Shield',
  },
  {
    id: 'h-bulwark',
    name: 'Sleepy Chain Turtle',
    rarity: 'COMMON',
    atk: 2,
    def: 4,
    special: 'Shield',
  },
  {
    id: 'h-siphon',
    name: 'Static TV Ghost',
    rarity: 'MYTHIC',
    atk: 4,
    def: 3,
    special: 'Drain',
    mythicPenalty: 'Expose -1 DEF',
  },
  {
    id: 'h-remedy',
    name: 'Three-Eyed Jelly',
    rarity: 'LEGENDARY',
    atk: 3,
    def: 4,
    special: 'Heal',
  },
  {
    id: 'h-vanguard',
    name: 'Tin-Can Ronin',
    rarity: 'RARE',
    atk: 5,
    def: 3,
    special: 'Pierce',
  },
  {
    id: 'h-ward',
    name: 'Two-Headed Door Golem',
    rarity: 'MYTHIC',
    atk: 3,
    def: 5,
    special: 'Shield',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'h-eclipse',
    name: 'Mask-Selling Owl',
    rarity: 'MYTHIC',
    atk: 4,
    def: 3,
    special: 'Steal',
    mythicPenalty: 'Expose -1 DEF',
  },
  {
    id: 'h-glaive',
    name: 'Grinning Ember Imp',
    rarity: 'RARE',
    atk: 5,
    def: 2,
    special: 'Double Attack',
  },
  {
    id: 'h-wall',
    name: 'Bubble-Helm Diver',
    rarity: 'COMMON',
    atk: 2,
    def: 4,
    special: 'Shield',
  },
  {
    id: 'h-oracle',
    name: 'Screaming Teapot Wizard',
    rarity: 'MYTHIC',
    atk: 3,
    def: 4,
    special: 'Heal',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'h-donut-monk',
    name: 'Sprinkles Donut Monk',
    rarity: 'RARE',
    atk: 3,
    def: 4,
    special: 'Heal',
  },
  {
    id: 'h-cactus-cowboy',
    name: 'Pocket Cactus Cowboy',
    rarity: 'RARE',
    atk: 5,
    def: 3,
    special: 'Double Attack',
  },
  {
    id: 'h-vending-mimic',
    name: 'Vending-Machine Mimic',
    rarity: 'LEGENDARY',
    atk: 4,
    def: 5,
    special: 'Shield',
  },
  {
    id: 'h-clock-demon',
    name: 'Alarm-Clock Demon',
    rarity: 'MYTHIC',
    atk: 6,
    def: 3,
    special: 'Double Attack',
    mythicPenalty: 'Recoil -1 Core',
  },
];

const RAW_KAEL_POOL: Omit<ArenaCard, 'maxHp' | 'currentHp'>[] = [
  {
    id: 'kael-w1',
    name: 'Tin-Can Ronin',
    rarity: 'MYTHIC',
    atk: 6,
    def: 3,
    special: 'Pierce',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'kael-s1',
    name: 'Bubble-Helm Diver',
    rarity: 'RARE',
    atk: 2,
    def: 5,
    special: 'Shield',
  },
  {
    id: 'kael-m1',
    name: 'Three-Eyed Jelly',
    rarity: 'MYTHIC',
    atk: 4,
    def: 3,
    special: 'Heal',
    mythicPenalty: 'Expose -1 DEF',
  },
  {
    id: 'kael-w2',
    name: 'Blindfolded Axe Cat',
    rarity: 'RARE',
    atk: 5,
    def: 2,
    special: 'Double Attack',
  },
  {
    id: 'kael-s2',
    name: 'Two-Headed Door Golem',
    rarity: 'MYTHIC',
    atk: 3,
    def: 4,
    special: 'Shield',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'kael-m2',
    name: 'Mask-Selling Owl',
    rarity: 'MYTHIC',
    atk: 4,
    def: 3,
    special: 'Drain',
    mythicPenalty: 'Expose -1 DEF',
  },
  {
    id: 'kael-w3',
    name: 'Brick-Back Yama',
    rarity: 'MYTHIC',
    atk: 6,
    def: 3,
    special: 'Pierce',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'kael-s3',
    name: 'Goldfish Tank Guard',
    rarity: 'RARE',
    atk: 2,
    def: 4,
    special: 'Shield',
  },
  {
    id: 'kael-m3',
    name: 'Static TV Ghost',
    rarity: 'LEGENDARY',
    atk: 4,
    def: 4,
    special: 'Steal',
  },
  {
    id: 'kael-m4',
    name: 'Screaming Teapot Wizard',
    rarity: 'RARE',
    atk: 3,
    def: 3,
    special: 'Heal',
  },
  {
    id: 'kael-w4',
    name: 'Pocket Cactus Cowboy',
    rarity: 'RARE',
    atk: 5,
    def: 3,
    special: 'Double Attack',
  },
  {
    id: 'kael-s4',
    name: 'Traffic-Cone Knight',
    rarity: 'RARE',
    atk: 3,
    def: 5,
    special: 'Shield',
  },
  {
    id: 'kael-m5',
    name: 'Bubble Tea Cyclops',
    rarity: 'MYTHIC',
    atk: 4,
    def: 4,
    special: 'Drain',
    mythicPenalty: 'Expose -1 DEF',
  },
  {
    id: 'kael-w5',
    name: 'Paperclip Crab',
    rarity: 'COMMON',
    atk: 4,
    def: 2,
    special: 'Pierce',
  },
  {
    id: 'kael-s5',
    name: 'Toilet-Paper Mummy',
    rarity: 'COMMON',
    atk: 2,
    def: 4,
    special: 'Shield',
  },
];

const RAW_VEX_POOL: Omit<ArenaCard, 'maxHp' | 'currentHp'>[] = [
  {
    id: 'vex-w1',
    name: 'Fang Wolf in a Tie',
    rarity: 'MYTHIC',
    atk: 5,
    def: 2,
    special: 'Pierce',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'vex-s1',
    name: 'Fridge-Box Paladin',
    rarity: 'RARE',
    atk: 2,
    def: 4,
    special: 'Shield',
  },
  {
    id: 'vex-m1',
    name: 'Static TV Ghost',
    rarity: 'MYTHIC',
    atk: 4,
    def: 3,
    special: 'Steal',
    mythicPenalty: 'Expose -1 DEF',
  },
  {
    id: 'vex-w2',
    name: 'Blindfolded Axe Cat',
    rarity: 'RARE',
    atk: 5,
    def: 3,
    special: 'Double Attack',
  },
  {
    id: 'vex-s2',
    name: 'Sleepy Chain Turtle',
    rarity: 'COMMON',
    atk: 2,
    def: 4,
    special: 'Shield',
  },
  {
    id: 'vex-m2',
    name: 'Hoodie Void Kid',
    rarity: 'LEGENDARY',
    atk: 5,
    def: 3,
    special: 'Drain',
  },
  {
    id: 'vex-w3',
    name: 'Brick-Back Yama',
    rarity: 'MYTHIC',
    atk: 6,
    def: 3,
    special: 'Pierce',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'vex-s3',
    name: 'Two-Headed Door Golem',
    rarity: 'MYTHIC',
    atk: 3,
    def: 4,
    special: 'Shield',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'vex-m3',
    name: 'Three-Eyed Jelly',
    rarity: 'RARE',
    atk: 3,
    def: 4,
    special: 'Heal',
  },
  {
    id: 'vex-w4',
    name: 'Grinning Ember Imp',
    rarity: 'MYTHIC',
    atk: 5,
    def: 2,
    special: 'Double Attack',
    mythicPenalty: 'Expose -1 DEF',
  },
  {
    id: 'vex-s4',
    name: 'Goldfish Tank Guard',
    rarity: 'RARE',
    atk: 2,
    def: 4,
    special: 'Shield',
  },
  {
    id: 'vex-m4',
    name: 'Mask-Selling Owl',
    rarity: 'MYTHIC',
    atk: 4,
    def: 3,
    special: 'Steal',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'vex-w5',
    name: 'Alarm-Clock Demon',
    rarity: 'MYTHIC',
    atk: 6,
    def: 3,
    special: 'Double Attack',
    mythicPenalty: 'Recoil -1 Core',
  },
  {
    id: 'vex-s5',
    name: 'Vending-Machine Mimic',
    rarity: 'LEGENDARY',
    atk: 4,
    def: 5,
    special: 'Shield',
  },
  {
    id: 'vex-m5',
    name: 'Sock Puppet Sorcerer',
    rarity: 'COMMON',
    atk: 3,
    def: 3,
    special: 'Steal',
  },
  {
    id: 'vex-m6',
    name: 'Sprinkles Donut Monk',
    rarity: 'RARE',
    atk: 3,
    def: 4,
    special: 'Heal',
  },
  {
    id: 'vex-sh1',
    name: 'Rubber Duck Reaper',
    rarity: 'SHADOW',
    atk: 5,
    def: 4,
    special: 'Drain',
    penaltyTag: 'FROZEN -20%',
    artSourceName: 'Rubber Duck Reaper',
  },
];

function computeArenaCardHp(raw: { atk: number; def: number; hp?: number }, liquidHpScale = 1): number {
  const scale = Number.isFinite(liquidHpScale) && liquidHpScale > 0 ? liquidHpScale : 1;
  const rawBase = typeof raw.hp === 'number' ? raw.hp - 3 : 4 + raw.def + Math.floor(raw.atk / 2);
  const scaled = Math.round(rawBase * scale);
  return Math.min(18, Math.max(5, scaled));
}

function hydrateCard(
  raw: {
    id: string;
    name: string;
    rarity: CardRarity;
    atk: number;
    def: number;
    hp?: number;
    currentHp?: number;
    maxHp?: number;
    special: CardSpecial;
    element?: CardElement;
    penaltyTag?: string;
    mythicPenalty?: string;
    upgradeLevel?: number;
    sourceCardId?: string;
    artSourceName?: string;
    effectId?: string;
    effectName?: string;
    effectSummary?: string;
    effectParams?: EffectParams;
    starTier?: number;
    artMotifKey?: string;
    visualColor?: string;
    shadowExtractable?: boolean;
    serialNumber?: number;
    existingCount?: number;
    maxSupply?: number | null;
  },
  liquidHpScale = 1,
): ArenaCard {
  const maxHp =
    typeof raw.maxHp === 'number' && Number.isFinite(raw.maxHp) && raw.maxHp > 0
      ? Math.round(raw.maxHp)
      : computeArenaCardHp(raw, liquidHpScale);
  const currentHp =
    typeof raw.currentHp === 'number' && Number.isFinite(raw.currentHp)
      ? Math.max(0, Math.min(maxHp, Math.round(raw.currentHp)))
      : maxHp;
  const element = getCardElement({
    element: raw.element,
    artMotifKey: raw.artMotifKey,
    id: raw.sourceCardId ?? raw.id,
    name: raw.name,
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
    effectParams: raw.effectParams ? { ...raw.effectParams } : undefined,
    starTier: raw.starTier,
    artMotifKey: raw.artMotifKey,
    visualColor: raw.visualColor,
    shadowExtractable: raw.shadowExtractable,
    serialNumber: raw.serialNumber,
    existingCount: raw.existingCount,
    maxSupply: raw.maxSupply,
    statusTags: raw.penaltyTag ? [raw.penaltyTag] : [],
    defeated: currentHp <= 0,
  };
}

export function cardHasActiveEffect(card: Pick<ArenaCard, 'rarity'>): boolean {
  return card.rarity !== 'COMMON' && card.rarity !== 'RARE';
}

export function getPalaceCardRole(card: Pick<ArenaCard, 'special' | 'rarity'>): PalaceRole {
  if (card.special === 'Heal' || card.special === 'Drain' || card.special === 'Steal') {
    return 'SUPPORT';
  }
  if (card.special === 'Shield') {
    return 'DEF_MAJOR';
  }
  return 'ATK_MAJOR';
}

export function isSupportCard(card: Pick<ArenaCard, 'special' | 'rarity'>): boolean {
  return getPalaceCardRole(card) === 'SUPPORT';
}

export function normalizePalaceSlot(slot: string | null | undefined): RoleSlot | null {
  const key = String(slot ?? '').trim().toUpperCase();
  if (key === 'FRONT_LEFT' || key === 'WARRIOR' || key === 'LEFT' || key === 'S1') return 'WARRIOR';
  if (key === 'FRONT_RIGHT' || key === 'SENTINEL' || key === 'RIGHT' || key === 'S2') return 'SENTINEL';
  if (key === 'MAGE' || key === 'SUPPORT' || key === 'S3') return 'MAGE';
  return null;
}

export function roleSlotToPalaceSlot(role: RoleSlot): PalaceSlotKey {
  if (role === 'WARRIOR') return 'FRONT_LEFT';
  if (role === 'SENTINEL') return 'FRONT_RIGHT';
  return 'MAGE';
}

export function getPalaceSlotLabel(role: RoleSlot): string {
  if (role === 'WARRIOR') return 'FRONT-LEFT';
  if (role === 'SENTINEL') return 'FRONT-RIGHT';
  return 'MAGE';
}

export function validatePalaceSlotPlacement(
  card: Pick<ArenaCard, 'special' | 'rarity'>,
  role: RoleSlot,
  mageSupportOnly = true,
): { ok: true } | { ok: false; reason: string } {
  if (role === 'MAGE' && mageSupportOnly && !isSupportCard(card)) {
    return { ok: false, reason: 'Mage chamber: Support only' };
  }
  return { ok: true };
}

export function getNativeRoleSlot(card: Pick<ArenaCard, 'special' | 'rarity'>): RoleSlot {
  if (card.special === 'Pierce' || card.special === 'Double Attack') return 'WARRIOR';
  if (card.special === 'Shield') return 'SENTINEL';
  return 'MAGE';
}

export function doesCardMatchRole(
  card: Pick<ArenaCard, 'special' | 'rarity'>,
  role: RoleSlot,
): boolean {
  if (card.rarity === 'SHADOW') return true;
  if (role === 'MAGE') return isSupportCard(card);
  return getPalaceCardRole(card) === 'ATK_MAJOR' || getPalaceCardRole(card) === 'DEF_MAJOR';
}

export function getCardRoleLabel(role: RoleSlot): string {
  return getPalaceSlotLabel(role);
}

export const ACTIVE_HAND_LIMIT = 3;
export const MATCH_DECK_POOL_SIZE = 6;

export function buildPlayerArenaHand(deck: ShadowCard[]): ArenaCard[] {
  const { hand } = buildBalancedPool(
    deck.map((c) => hydrateCard(c)),
    RAW_FALLBACK_CARDS.map((r) => hydrateCard(r)),
  );
  return hand;
}

export function buildBalancedPool(
  primary: ArenaCard[],
  fallbacks: ArenaCard[],
): { hand: ArenaCard[]; reserve: ArenaCard[] } {
  const candidates: ArenaCard[] = [...primary];
  for (const fb of fallbacks) {
    if (candidates.length >= 12) break;
    if (!candidates.some((c) => c.name === fb.name)) {
      candidates.push(fb);
    }
  }

  // Build a strictly 6-card match pool (2 WARRIOR, 2 SENTINEL, 2 MAGE)
  const pool6: ArenaCard[] = [];
  const usedIds = new Set<string>();
  const quotas: [RoleSlot, number][] = [
    ['WARRIOR', 2],
    ['SENTINEL', 2],
    ['MAGE', 2],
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

  // Split 6-card pool cleanly into 3-card Active Hand (1 ATK-major, 1 DEF-major, 1 Support) + 3 Reserve
  const hand: ArenaCard[] = [];
  const handIds = new Set<string>();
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

export function calculateShadowExtractionChance(opts: {
  upsetBonus: boolean;
  shadowMonarchLevel?: number;
  turn?: number;
}): number {
  const base = Math.min(22, Math.max(8, 12 + ((opts.turn ?? 1) - 1) * 2));
  const upsetMult = opts.upsetBonus ? 1.5 : 1;
  const skillBonus = (opts.shadowMonarchLevel ?? 0) * 5;
  return Math.min(85, Math.round(base * upsetMult + skillBonus));
}

export function createEmptySlots(): FormationSlots {
  return { WARRIOR: null, SENTINEL: null, MAGE: null };
}

export function createUnlockedMap(): LockedSlotsMap {
  return { WARRIOR: false, SENTINEL: false, MAGE: false };
}

export function buildEquippedArenaPool(
  deck: ShadowCard[],
  deckSlots: (string | null)[],
  liquidHpScale = 1,
): { hand: ArenaCard[]; reserve: ArenaCard[]; exactEquipped: ArenaCard[] } {
  const deckById = new Map(deck.map((c) => [c.id, c]));
  const seenIds = new Set<string>();
  const exactEquipped: ArenaCard[] = [];

  for (const slotId of deckSlots.slice(0, 5)) {
    if (!slotId || seenIds.has(slotId)) continue;
    const raw = deckById.get(slotId);
    if (!raw || raw.destroyed) continue;
    const hydrated = hydrateCard(raw, liquidHpScale);
    if (hydrated.currentHp <= 0) continue;
    seenIds.add(slotId);
    exactEquipped.push(hydrated);
  }

  const hand: ArenaCard[] = [];
  const handIds = new Set<string>();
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

export function createInitialColiseumState(
  deck: ShadowCard[],
  opts?: {
    deckSlots?: (string | null)[];
    shadowMonarchLevel?: number;
    mode?: ArenaMode;
    playerName?: string;
    playerRank?: PlayerRank;
    playerWinStreak?: number;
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
    effectRegistry?: Record<string, DynamicEffectDef>;
    isPractice?: boolean;
    practiceBotDifficulty?: 'PASSIVE' | 'EASY' | 'MEDIUM';
    elementsEnabled?: boolean;
  },
): ColiseumDuelState {
  const isPractice = Boolean(opts?.isPractice);
  const cfgSnapshot: GlobalGameConfig = {
    ...DEFAULT_GAME_CONFIG,
    ...(opts?.balanceConfig ?? {}),
    ...(opts?.elementsEnabled !== undefined ? { elementsEnabled: opts.elementsEnabled } : {}),
    ...(opts?.practiceBotDifficulty !== undefined ? { practiceBotDifficulty: opts.practiceBotDifficulty } : {}),
  };
  const practiceBotDifficulty = cfgSnapshot.practiceBotDifficulty ?? 'PASSIVE';
  const elementsEnabled = cfgSnapshot.elementsEnabled !== false;
  const playerName = opts?.playerName ?? '@SungJin';
  const playerRank: PlayerRank = opts?.playerRank ?? 'E';
  const playerWinStreak = opts?.playerWinStreak ?? 0;
  const isFinalTrial = !isPractice && Boolean(opts?.isFinalTrial);
  const baseCoreHp = Math.max(6, Math.min(30, Math.round(cfgSnapshot.baseCoreHp)));
  const pfWarrior = Math.max(0, Math.min(5, Math.round(cfgSnapshot.perfectFitWarriorAtk)));
  const pfSentinel = Math.max(0, Math.min(5, Math.round(cfgSnapshot.perfectFitSentinelDef)));
  const pfMage = Math.max(0, Math.min(5, Math.round(cfgSnapshot.perfectFitMageSpecial)));
  const liquidHpScale = Math.max(0.6, Math.min(1.5, Number(cfgSnapshot.liquidHpScale) || 1));
  const awakeningHpThreshold = Math.max(
    1,
    Math.min(8, Math.round(cfgSnapshot.awakeningHpThreshold ?? 3)),
  );
  const unlimitedTurns = opts?.unlimitedTurns ?? (cfgSnapshot.unlimitedRounds !== false || isPractice);

  const strictEquippedDeck = Array.isArray(opts?.deckSlots);
  let playerHand: ArenaCard[];
  let playerReserve: ArenaCard[];

  if (strictEquippedDeck) {
    const equippedPool = buildEquippedArenaPool(deck, opts!.deckSlots!, liquidHpScale);
    playerHand = equippedPool.hand;
    playerReserve = equippedPool.reserve;
  } else {
    const equippedFirst = [
      ...deck.filter((c) => c.equipped),
      ...deck.filter((c) => !c.equipped),
    ];
    const balanced = buildBalancedPool(
      equippedFirst.map((c) => hydrateCard(c, liquidHpScale)),
      RAW_FALLBACK_CARDS.map((r) => hydrateCard(r, liquidHpScale)),
    );
    playerHand = balanced.hand;
    playerReserve = balanced.reserve;
  }

  // Practice Room allows testing any owned/equipped cards including damaged cards cleanly
  if (isPractice && playerHand.length === 0 && deck.length > 0) {
    const nonDestroyed = deck.filter((c) => !c.destroyed).slice(0, 5);
    const fallbackPractice = (nonDestroyed.length > 0 ? nonDestroyed : deck.slice(0, 5)).map((c) => {
      const hydrated = hydrateCard(c, liquidHpScale);
      return hydrated.currentHp > 0 ? hydrated : { ...hydrated, currentHp: Math.max(1, Math.round(hydrated.maxHp * 0.5)), defeated: false };
    });
    playerHand = fallbackPractice.slice(0, ACTIVE_HAND_LIMIT);
    playerReserve = fallbackPractice.slice(ACTIVE_HAND_LIMIT, 5);
  }

  const oppSource =
    opts?.customOpponentPool && opts.customOpponentPool.length >= 3
      ? opts.customOpponentPool.slice(0, 12)
      : RAW_VEX_POOL.slice(0, 6);
  const opponentPool = oppSource.slice(0, 6).map((raw) => hydrateCard(raw, liquidHpScale));
  const opponentRank: PlayerRank = isFinalTrial ? 'ASCENDED' : (opts?.opponentRank ?? (isPractice ? playerRank : 'B'));
  const opponentName =
    opts?.opponentName ?? (isFinalTrial ? '@FirstShadow' : isPractice ? '@TrainingDummy' : '@Vex');
  const opponentRankLabel =
    opts?.opponentRankLabel ??
    (isFinalTrial ? 'PANTHEON TRIAL' : isPractice ? `PRACTICE · ${practiceBotDifficulty}` : `${opponentRank}-RANK`);
  const upsetBonus = !isPractice && opponentRank !== playerRank;
  const extractionChancePct = isPractice
    ? 0
    : calculateShadowExtractionChance({
        upsetBonus,
        shadowMonarchLevel: opts?.shadowMonarchLevel ?? 0,
        turn: 1,
      });
  const defaultPairing: PairingDeclaration = cfgSnapshot.defaultPairing === 'SWAPPED' ? 'SWAPPED' : 'ALIGNED';

  return {
    mode: '1v1',
    turn: 1,
    maxTurns: unlimitedTurns ? (opts?.maxTurns ?? 999) : (opts?.maxTurns ?? 4),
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
    phase: 'PLANNING',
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
    combatLog: isPractice
      ? [
          `Practice Room · No Rewards, No Rank Change, No Supply Loss.`,
          `Place cards into Front-Left, Front-Right & Mage (Support only) to inspect full math.`,
        ]
      : [
          `Round 1 · Boards start empty. Assign Front-Left, Front-Right & Mage (Support only).`,
          `${opponentName} is placing face-down cards behind the Palace curtain.`,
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
    playerMageTarget: 'ALL',
    opponentMageTarget: 'ALL',
    playerCarryOverMods: { atkBuffs: {}, defBuffs: {}, defDecay: {} },
    opponentCarryOverMods: { atkBuffs: {}, defBuffs: {}, defDecay: {} },
    playerRoundPenaltyHp: 0,
    opponentRoundPenaltyHp: 0,
    balanceConfigSnapshot: cfgSnapshot,
    lastPlacementError: null,
  };
}

export function isCardAssignedToSlot(slots: FormationSlots, cardId: string): RoleSlot | null {
  for (const role of ROLE_SLOTS) {
    if (slots[role]?.id === cardId) return role;
  }
  return null;
}

export function getUnassignedHandCards(state: ColiseumDuelState): ArenaCard[] {
  return state.playerHand.filter((card) => isCardAssignedToSlot(state.playerSlots, card.id) === null);
}

export function canEndPhase(state: ColiseumDuelState): boolean {
  return state.phase === 'PLANNING';
}

export function tryAssignCardToRole(
  state: ColiseumDuelState,
  cardId: string,
  role: RoleSlot,
): { ok: boolean; error?: string; state: ColiseumDuelState } {
  if (state.phase !== 'PLANNING') {
    return { ok: false, error: 'Cannot place cards outside Activation phase.', state };
  }

  const card = state.playerHand.find((c) => c.id === cardId);
  if (!card) {
    return { ok: false, error: 'Card is not in your active hand.', state };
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
        combatLog: [placementCheck.reason, state.combatLog[1]],
      },
    };
  }

  // Shadow cards are 1x per duel wildcard vessels
  if (card.rarity === 'SHADOW') {
    const otherShadowInSlots = ROLE_SLOTS.some(
      (r) => state.playerSlots[r]?.rarity === 'SHADOW' && state.playerSlots[r]?.id !== card.id,
    );
    const otherShadowPlayed = state.playedCards.some(
      (c) => c.rarity === 'SHADOW' && c.id !== card.id,
    );
    if (otherShadowInSlots || otherShadowPlayed) {
      const msg = 'Shadow wildcard limit reached: only 1 Shadow card may enter each duel.';
      return {
        ok: false,
        error: msg,
        state: {
          ...state,
          selectedHandCardId: null,
          lastPlacementError: msg,
          combatLog: [msg, state.combatLog[1]],
        },
      };
    }
  }

  let nextPlayerHand = [...state.playerHand];
  const nextLocks: LockedSlotsMap = { ...state.playerSlotsLocked };
  const nextSlots: FormationSlots = { ...state.playerSlots };

  // Swap surviving card or displaced slot card cleanly back into hand retaining persistent HP/tears!
  const prevRole = isCardAssignedToSlot(nextSlots, cardId);
  const displacedCard = nextSlots[role];
  const isLockedSurvivor = nextLocks[role];

  if (prevRole && prevRole !== role) {
    // If card came from another slot and target slot is occupied, swap Left<->Right cleanly (preserving Mage support-only rule)
    if (displacedCard) {
      const backCheck = validatePalaceSlotPlacement(displacedCard, prevRole, mageSupportOnly);
      if (!backCheck.ok) {
        return {
          ok: false,
          error: backCheck.reason,
          state: {
            ...state,
            lastPlacementError: backCheck.reason,
            combatLog: [backCheck.reason, state.combatLog[1]],
          },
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
      // Returning survivor to hand keeps persistent HP & tears
      if (!nextPlayerHand.some((c) => c.id === displacedCard.id)) {
        nextPlayerHand = nextPlayerHand.map((c) => (c.id === card.id ? displacedCard : c));
      }
      nextLocks[role] = false;
    } else if (isLockedSurvivor) {
      nextLocks[role] = false;
    }
    nextSlots[role] = card;
  }

  const slotLabel = getPalaceSlotLabel(role);
  const cardRole = getPalaceCardRole(card);
  const roleDesc =
    cardRole === 'SUPPORT' ? 'Support' : cardRole === 'DEF_MAJOR' ? 'DEF-Major' : 'ATK-Major';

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
        isLockedSurvivor && displacedCard
          ? `Swapped ${slotLabel} with ${card.name} (${roleDesc}); ${displacedCard.name} returned to hand (${displacedCard.currentHp} HP).`
          : `Placed ${card.name} (${roleDesc}) into ${slotLabel} face-down.`,
        ROLE_SLOTS.every((r) => nextSlots[r] !== null)
          ? 'All 3 Palace openings armed — tap END PHASE when ready!'
          : 'Assign remaining Palace openings or tap END PHASE.',
      ],
    },
  };
}

export function assignCardToRole(
  state: ColiseumDuelState,
  cardId: string,
  role: RoleSlot,
): ColiseumDuelState {
  return tryAssignCardToRole(state, cardId, role).state;
}

export function swapBoardSlots(
  state: ColiseumDuelState,
  slotA: RoleSlot,
  slotB: RoleSlot,
): { ok: boolean; error?: string; state: ColiseumDuelState } {
  if (state.phase !== 'PLANNING') {
    return { ok: false, error: 'Cannot swap slots outside Activation phase.', state };
  }
  if (slotA === slotB) return { ok: true, state };
  if (state.balanceConfigSnapshot?.allowSlotSwaps === false) {
    return { ok: false, error: 'Slot swapping is disabled by Global Rules.', state };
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
        state: { ...state, lastPlacementError: chkA.reason, combatLog: [chkA.reason, state.combatLog[1]] },
      };
    }
  }
  if (cardB) {
    const chkB = validatePalaceSlotPlacement(cardB, slotA, mageSupportOnly);
    if (!chkB.ok) {
      return {
        ok: false,
        error: chkB.reason,
        state: { ...state, lastPlacementError: chkB.reason, combatLog: [chkB.reason, state.combatLog[1]] },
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
        [slotB]: cardA,
      },
      playerSlotsLocked: {
        ...state.playerSlotsLocked,
        [slotA]: state.playerSlotsLocked[slotB],
        [slotB]: state.playerSlotsLocked[slotA],
      },
      selectedHandCardId: null,
      lastPlacementError: null,
      combatLog: [
        `Swapped ${getPalaceSlotLabel(slotA)} ↔ ${getPalaceSlotLabel(slotB)} face-down.`,
        state.combatLog[1],
      ],
    },
  };
}

export function declarePlayerPairing(
  state: ColiseumDuelState,
  pairing: PairingDeclaration,
): ColiseumDuelState {
  const normalized: PairingDeclaration =
    pairing === 'SWAPPED' || pairing === 'SINGLE_LEFT' || pairing === 'SINGLE_RIGHT'
      ? pairing
      : 'ALIGNED';
  return {
    ...state,
    playerPairing: normalized,
    combatLog: [
      normalized === 'SWAPPED'
        ? 'Pairing declared: SWAPPED (Left→EnemyRight, Right→EnemyLeft).'
        : normalized === 'SINGLE_LEFT'
          ? 'Pairing declared: Target Enemy FRONT-LEFT opening.'
          : normalized === 'SINGLE_RIGHT'
            ? 'Pairing declared: Target Enemy FRONT-RIGHT opening.'
            : 'Pairing declared: ALIGNED (Left→EnemyLeft, Right→EnemyRight).',
      state.combatLog[1],
    ],
  };
}

export function selectMageTargetSlot(
  state: ColiseumDuelState,
  target: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL',
): ColiseumDuelState {
  return {
    ...state,
    playerMageTarget: target,
    combatLog: [
      target === 'ALL'
        ? 'Mage support targeting both front openings.'
        : `Mage support focused on ${target.replace('_', '-')}.`,
      state.combatLog[1],
    ],
  };
}

export function unassignRoleSlot(
  state: ColiseumDuelState,
  role: RoleSlot,
): ColiseumDuelState {
  if (state.phase !== 'PLANNING') return state;
  const existing = state.playerSlots[role];
  if (!existing) return state;

  const wasLockedSurvivor = Boolean(state.playerSlotsLocked[role]);
  const nextSlots: FormationSlots = {
    ...state.playerSlots,
    [role]: null,
  };
  const nextLocks: LockedSlotsMap = {
    ...state.playerSlotsLocked,
    [role]: false,
  };

  let nextPlayerHand = state.playerHand;
  if (wasLockedSurvivor && !nextPlayerHand.some((c) => c.id === existing.id)) {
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
      wasLockedSurvivor
        ? `Returned surviving ${existing.name} (${existing.currentHp} HP) from ${getPalaceSlotLabel(role)} to hand.`
        : `Removed ${existing.name} from ${getPalaceSlotLabel(role)}.`,
      'Select another card or tap END PHASE.',
    ],
  };
}

export function applyFlexCardSwap(
  state: ColiseumDuelState,
  opts: { reserveCardId: string; handCardId?: string | null },
): { nextState: ColiseumDuelState; occupiedSlot: RoleSlot | null; error?: string } {
  if (state.phase !== 'PLANNING') {
    return { nextState: state, occupiedSlot: null, error: 'Cannot swap outside PLANNING phase.' };
  }
  const chosenFlex = state.playerReserve.find((c) => c.id === opts.reserveCardId);
  if (!chosenFlex) {
    return { nextState: state, occupiedSlot: null, error: 'Requested flex reserve card is not available.' };
  }
  const swapOutHandCard =
    (opts.handCardId ? state.playerHand.find((c) => c.id === opts.handCardId) : undefined) ??
    state.playerHand.find((c) => isCardAssignedToSlot(state.playerSlots, c.id) === null) ??
    state.playerHand[0];

  if (!swapOutHandCard) {
    if (state.playerHand.length >= ACTIVE_HAND_LIMIT) {
      return { nextState: state, occupiedSlot: null, error: 'No active hand card to swap with.' };
    }
    return {
      nextState: {
        ...state,
        playerHand: [...state.playerHand, chosenFlex],
        playerReserve: state.playerReserve.filter((c) => c.id !== chosenFlex.id),
        selectedHandCardId: chosenFlex.id,
        combatLog: [
          `FLEX DRAW: ${chosenFlex.name.split(',')[0]} entered Active Hand!`,
          state.combatLog[1],
        ],
      },
      occupiedSlot: null,
    };
  }

  const occupiedSlot = isCardAssignedToSlot(state.playerSlots, swapOutHandCard.id);
  const mageSupportOnly = state.balanceConfigSnapshot?.mageSupportOnly !== false;
  if (occupiedSlot === 'MAGE' && mageSupportOnly && !isSupportCard(chosenFlex)) {
    return { nextState: state, occupiedSlot: null, error: 'Mage chamber: Support only' };
  }

  const nextSlots: FormationSlots = { ...state.playerSlots };
  if (occupiedSlot) {
    nextSlots[occupiedSlot] = chosenFlex;
  }

  return {
    nextState: {
      ...state,
      playerSlots: nextSlots,
      playerHand: state.playerHand.map((c) => (c.id === swapOutHandCard.id ? chosenFlex : c)),
      playerReserve: [
        ...state.playerReserve.filter((c) => c.id !== chosenFlex.id),
        swapOutHandCard,
      ],
      selectedHandCardId: chosenFlex.id,
      combatLog: [
        occupiedSlot
          ? `FLEX SWAP: ${chosenFlex.name.split(',')[0]} replaced ${swapOutHandCard.name.split(',')[0]} in ${getPalaceSlotLabel(occupiedSlot)}!`
          : `FLEX SWAP: ${chosenFlex.name.split(',')[0]} entered Active Hand!`,
        state.combatLog[1],
      ],
    },
    occupiedSlot,
  };
}

export function applyFlexCardTribute(
  state: ColiseumDuelState,
  opts: { reserveCardId: string },
): { nextState: ColiseumDuelState; healedPlayerHp: boolean; error?: string } {
  if (state.phase !== 'PLANNING') {
    return { nextState: state, healedPlayerHp: false, error: 'Cannot tribute outside PLANNING phase.' };
  }
  const chosenFlex = state.playerReserve.find((c) => c.id === opts.reserveCardId);
  if (!chosenFlex) {
    return { nextState: state, healedPlayerHp: false, error: 'Requested flex reserve card is not available.' };
  }
  const healedPlayerHp = state.playerHp < state.playerMaxHp;
  return {
    nextState: {
      ...state,
      playerHp: healedPlayerHp ? Math.min(state.playerMaxHp, state.playerHp + 1) : state.playerHp,
      playerShield: healedPlayerHp ? state.playerShield : state.playerShield + 1,
      playerReserve: state.playerReserve.filter((c) => c.id !== chosenFlex.id),
      combatLog: [
        healedPlayerHp
          ? `FLEX TRIBUTE: ${chosenFlex.name.split(',')[0]} restored +1 Player HP!`
          : `FLEX TRIBUTE: ${chosenFlex.name.split(',')[0]} granted +1 Guard Ward!`,
        state.combatLog[1],
      ],
    },
    healedPlayerHp,
  };
}

export function autoFillFormation(state: ColiseumDuelState): ColiseumDuelState {
  if (state.phase !== 'PLANNING') return state;
  let working = state;
  const mageSupportOnly = working.balanceConfigSnapshot?.mageSupportOnly !== false;

  // Assign MAGE first strictly with Support cards
  if (!working.playerSlots.MAGE) {
    const pool = getUnassignedHandCards(working);
    const supportCard = pool.find((c) => isSupportCard(c));
    if (supportCard) {
      working = assignCardToRole(working, supportCard.id, 'MAGE');
    } else if (!mageSupportOnly && pool[0]) {
      working = assignCardToRole(working, pool[0].id, 'MAGE');
    }
  }

  // Assign FRONT_LEFT (prefer strongest ATK-major) and FRONT_RIGHT (prefer strongest DEF-major)
  if (!working.playerSlots.WARRIOR) {
    const pool = getUnassignedHandCards(working);
    const atkSorted = [...pool].sort((a, b) => {
      const aAtkRole = getPalaceCardRole(a) === 'ATK_MAJOR' ? 10 : getPalaceCardRole(a) === 'DEF_MAJOR' ? 2 : -10;
      const bAtkRole = getPalaceCardRole(b) === 'ATK_MAJOR' ? 10 : getPalaceCardRole(b) === 'DEF_MAJOR' ? 2 : -10;
      return (bAtkRole + b.atk) - (aAtkRole + a.atk);
    });
    if (atkSorted[0]) working = assignCardToRole(working, atkSorted[0].id, 'WARRIOR');
  }
  if (!working.playerSlots.SENTINEL) {
    const pool = getUnassignedHandCards(working);
    const defSorted = [...pool].sort((a, b) => {
      const aDefRole = getPalaceCardRole(a) === 'DEF_MAJOR' ? 10 : getPalaceCardRole(a) === 'ATK_MAJOR' ? 2 : -10;
      const bDefRole = getPalaceCardRole(b) === 'DEF_MAJOR' ? 10 : getPalaceCardRole(b) === 'ATK_MAJOR' ? 2 : -10;
      return (bDefRole + b.def) - (aDefRole + a.def);
    });
    if (defSorted[0]) working = assignCardToRole(working, defSorted[0].id, 'SENTINEL');
  }

  return working;
}

export function chooseOpponentFormation(
  state: ColiseumDuelState,
): FormationSlots {
  const lockedSurvivors = state.opponentSlots;
  const alivePool = state.opponentPool.filter((c) => !c.defeated && c.currentHp > 0);
  const sourcePool = alivePool.length >= 3 ? alivePool : [...alivePool, ...state.opponentPool];
  const offset = (state.turn - 1) % Math.max(1, sourcePool.length);
  const rotated = [...sourcePool.slice(offset), ...sourcePool.slice(0, offset)];
  const mageSupportOnly = state.balanceConfigSnapshot?.mageSupportOnly !== false;

  const used = new Set<string>();
  for (const role of ROLE_SLOTS) {
    if (state.opponentSlotsLocked[role] && lockedSurvivors[role]) {
      used.add(lockedSurvivors[role]!.id);
    }
  }

  const pickForRole = (role: RoleSlot): ArenaCard | null => {
    if (state.opponentSlotsLocked[role] && lockedSurvivors[role]) {
      return lockedSurvivors[role]!;
    }
    if (role === 'MAGE') {
      const sup = rotated.find((c) => !used.has(c.id) && isSupportCard(c));
      if (sup) {
        used.add(sup.id);
        return sup;
      }
      if (mageSupportOnly) return null;
    }
    const preferredRole = role === 'WARRIOR' ? 'ATK_MAJOR' : 'DEF_MAJOR';
    const exact = rotated.find((c) => !used.has(c.id) && getPalaceCardRole(c) === preferredRole);
    const frontAlt = rotated.find((c) => !used.has(c.id) && !isSupportCard(c));
    const fallback = rotated.find((c) => !used.has(c.id)) ?? null;
    const picked = exact ?? frontAlt ?? fallback;
    if (picked) used.add(picked.id);
    return picked;
  };

  return {
    MAGE: pickForRole('MAGE'),
    WARRIOR: pickForRole('WARRIOR'),
    SENTINEL: pickForRole('SENTINEL'),
  };
}

export function endPlanningPhase(
  state: ColiseumDuelState,
  opts?: { allowAutoFill?: boolean },
): ColiseumDuelState {
  if (state.phase !== 'PLANNING') return state;
  const filledState = opts?.allowAutoFill ? autoFillFormation(state) : state;

  const playerFormation: FormationSlots = {
    WARRIOR: filledState.playerSlots.WARRIOR,
    SENTINEL: filledState.playerSlots.SENTINEL,
    MAGE: filledState.playerSlots.MAGE,
  };
  const opponentFormation = chooseOpponentFormation(filledState);

  // Deployed cards leave hand upon locking
  const newlyDeployedIds = new Set(
    ROLE_SLOTS.filter((r) => playerFormation[r] !== null && !filledState.playerSlotsLocked[r]).map(
      (r) => playerFormation[r]!.id,
    ),
  );
  const nextPlayerHand = filledState.playerHand.filter((c) => !newlyDeployedIds.has(c.id));

  const newlyDeployedOppIds = new Set(
    ROLE_SLOTS.filter((r) => opponentFormation[r] !== null && !filledState.opponentSlotsLocked[r]).map(
      (r) => opponentFormation[r]!.id,
    ),
  );
  const nextOppPool = filledState.opponentPool.filter((c) => !newlyDeployedOppIds.has(c.id));

  return {
    ...filledState,
    phase: 'REVEAL',
    playerHand: nextPlayerHand,
    opponentPool: nextOppPool,
    pendingPlayerFormation: playerFormation,
    pendingOpponentFormation: opponentFormation,
    combatLog: [
      `Both commanders lock formations & pairings — REVEALING...`,
      `Front-Left · Front-Right · Mage Chamber prepare simultaneous clash!`,
    ],
  };
}

function getEffectiveCardAtk(card: ArenaCard): number {
  return card.penaltyTag && !card.sourceCardId
    ? Math.max(1, Math.floor(card.atk * 0.8))
    : card.atk;
}

function getEffectiveCardDef(card: ArenaCard): number {
  return card.penaltyTag && !card.sourceCardId
    ? Math.max(1, Math.floor(card.def * 0.8))
    : card.def;
}

function formatModList(mods: ClashStatModifier[]): string {
  return mods
    .filter((m) => m.delta !== 0)
    .map((m) => `${m.delta > 0 ? '+' : ''}${m.delta} ${m.label}`)
    .join(', ');
}

export interface ClashSimulationOptions {
  effectRegistry?: Record<string, DynamicEffectDef>;
  activeScenario?: ScenarioRuleModifier | null;
}

export function resolveFormationClash(
  state: ColiseumDuelState,
  opts?: ClashSimulationOptions,
): ColiseumDuelState {
  if (
    state.phase !== 'REVEAL' ||
    !state.pendingPlayerFormation ||
    !state.pendingOpponentFormation
  ) {
    return state;
  }

  const pForm = state.pendingPlayerFormation;
  const oForm = state.pendingOpponentFormation;
  const registry = opts?.effectRegistry ?? state.effectRegistry;
  const scenarioMod = state.fromScenario ? opts?.activeScenario ?? null : null;

  const escalationActive = state.turn >= 3;
  const awakenThresh = state.awakeningHpThreshold ?? DEFAULT_ARENA_BALANCE_CONFIG.awakeningHpThreshold ?? 3;
  const playerAwakened = state.playerHp <= awakenThresh;
  const opponentAwakened = state.opponentHp <= awakenThresh;
  const mageEscBonus = escalationActive ? 1 : 0;

  let nextPShadowFitUsed = Boolean(state.playerShadowPerfectFitUsed);
  let nextOShadowFitUsed = Boolean(state.opponentShadowPerfectFitUsed);

  const evalSlotFit = (
    card: ArenaCard | null,
    role: RoleSlot,
    shadowUsed: boolean,
  ): { perfectFit: boolean; offRole: boolean; consumedShadowFit: boolean } => {
    if (!card) return { perfectFit: false, offRole: false, consumedShadowFit: false };
    if (getNativeRoleSlot(card) === role) {
      return { perfectFit: true, offRole: false, consumedShadowFit: false };
    }
    if (card.rarity === 'SHADOW') {
      if (!shadowUsed) {
        return { perfectFit: true, offRole: false, consumedShadowFit: true };
      }
      return { perfectFit: false, offRole: false, consumedShadowFit: false };
    }
    return { perfectFit: false, offRole: true, consumedShadowFit: false };
  };

  const pWarFit = evalSlotFit(pForm.WARRIOR, 'WARRIOR', nextPShadowFitUsed);
  if (pWarFit.consumedShadowFit) nextPShadowFitUsed = true;
  const pSenFit = evalSlotFit(pForm.SENTINEL, 'SENTINEL', nextPShadowFitUsed);
  if (pSenFit.consumedShadowFit) nextPShadowFitUsed = true;
  const pMageFit = evalSlotFit(pForm.MAGE, 'MAGE', nextPShadowFitUsed);
  if (pMageFit.consumedShadowFit) nextPShadowFitUsed = true;

  const oWarFit = evalSlotFit(oForm.WARRIOR, 'WARRIOR', nextOShadowFitUsed);
  if (oWarFit.consumedShadowFit) nextOShadowFitUsed = true;
  const oSenFit = evalSlotFit(oForm.SENTINEL, 'SENTINEL', nextOShadowFitUsed);
  if (oSenFit.consumedShadowFit) nextOShadowFitUsed = true;
  const oMageFit = evalSlotFit(oForm.MAGE, 'MAGE', nextOShadowFitUsed);
  if (oMageFit.consumedShadowFit) nextOShadowFitUsed = true;

  // 1) MAGE PHASE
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

  const triggeredEffects: TriggeredEffectBadge[] = [];

  if (pMage && cardHasActiveEffect(pMage)) {
    if (pMage.special === 'Heal') {
      pHeal += 2 + mageEscBonus + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'HEAL',
        text: `+${pHeal} Player HP & +${2 + pMageFitBonus} Card HP`,
        tone: 'emerald',
      });
    } else if (pMage.special === 'Shield') {
      pSentinelBuff += 2 + mageEscBonus + pMageFitBonus;
      pShieldGrant += 2 + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'SHIELD',
        text: `+${pSentinelBuff} Guard DEF & +${pShieldGrant} Ward`,
        tone: 'cyan',
      });
    } else if (pMage.special === 'Drain') {
      pWarriorBuff += 1 + mageEscBonus + pMageFitBonus;
      oWarriorBuff -= 1;
      pHeal += 1 + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'DRAIN',
        text: `+${1 + mageEscBonus + pMageFitBonus} ATK, -1 foe ATK, +${1 + pMageFitBonus} HP`,
        tone: 'violet',
      });
    } else if (pMage.special === 'Steal') {
      enemyGuardStolen = true;
      pWarriorBuff += 1 + mageEscBonus + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'STEAL',
        text: `Stole enemy Guard DEF bonus (+${1 + mageEscBonus + pMageFitBonus} ATK)`,
        tone: 'amber',
      });
    } else {
      pWarriorEmpowered = true;
      pWarriorBuff += 2 + mageEscBonus + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'EMPOWER',
        text: `+${2 + mageEscBonus + pMageFitBonus} Warrior ATK surge`,
        tone: 'crimson',
      });
    }
  }

  if (oMage && cardHasActiveEffect(oMage)) {
    if (oMage.special === 'Heal') {
      oHeal += 2 + mageEscBonus + oMageFitBonus;
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE HEAL',
        text: `${state.opponentName} restored +${oHeal} HP`,
        tone: 'emerald',
      });
    } else if (oMage.special === 'Shield') {
      oSentinelBuff += 2 + mageEscBonus + oMageFitBonus;
      oShieldGrant += 2 + oMageFitBonus;
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE SHIELD',
        text: `${state.opponentName} gained +${oSentinelBuff} Guard DEF`,
        tone: 'cyan',
      });
    } else if (oMage.special === 'Drain') {
      oWarriorBuff += 1 + mageEscBonus + oMageFitBonus;
      pWarriorBuff -= 1;
      oHeal += 1 + oMageFitBonus;
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE DRAIN',
        text: `Siphoned -1 ATK & +${1 + oMageFitBonus} HP`,
        tone: 'violet',
      });
    } else if (oMage.special === 'Steal') {
      playerGuardStolen = true;
      oWarriorBuff += 1 + mageEscBonus + oMageFitBonus;
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE STEAL',
        text: `Stripped player Guard DEF bonus`,
        tone: 'amber',
      });
    } else {
      oWarriorEmpowered = true;
      oWarriorBuff += 2 + mageEscBonus + oMageFitBonus;
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE EMPOWER',
        text: `+${2 + mageEscBonus + oMageFitBonus} foe Warrior ATK`,
        tone: 'crimson',
      });
    }
  }

  // Dynamic Effect Registry: Phase 1 Auto-Clash & Phase 2 Flex + Active Scenario Modifiers
  let pCustomPiercePct: number | null = null;
  let oCustomPiercePct: number | null = null;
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
    if (
      scenarioMod.shadowEscalationDelta &&
      (escalationActive || [pForm.WARRIOR, pForm.SENTINEL, pForm.MAGE].some((c) => c?.rarity === 'SHADOW'))
    ) {
      pWarriorBuff += scenarioMod.shadowEscalationDelta;
    }
    triggeredEffects.push({
      side: 'PLAYER',
      badge: 'SCENARIO',
      text: `${scenarioMod.title}: ${scenarioMod.hidden_rule_text}`,
      tone: 'amber',
    });
  }

  const playerOnDeathEffects: Array<{ role: RoleSlot; cardName: string; effName: string; shard: number; coreHeal: number }> = [];
  const oppOnDeathEffects: Array<{ role: RoleSlot; cardName: string; effName: string; shard: number; coreHeal: number }> = [];

  const applyRegistryEffectForSide = (card: ArenaCard, role: RoleSlot, side: 'PLAYER' | 'OPPONENT') => {
    if (!card.effectId) return;
    const eff = registry?.[card.effectId];
    if (eff && !eff.enabled) return;
    const rawParams: EffectParams = {
      ...(eff?.params ?? {}),
      ...(card.effectParams ?? {}),
    };
    const p: EffectParams = {
      ...rawParams,
      coreHeal: rawParams.coreHeal ?? rawParams.healPlayerHp,
      playerHpDamage: rawParams.playerHpDamage ?? rawParams.damagePlayerHp,
      cardHeal: rawParams.cardHeal ?? rawParams.healCard,
    };
    const phase = eff?.trigger_phase ?? 'PHASE_1_AUTO_CLASH';
    const target = eff?.target ?? 'SELF_WARRIOR';
    const effName = eff?.name ?? card.effectName ?? card.effectId;
    const effDesc = card.effectSummary || eff?.description_template || 'Custom effect triggered';

    if (phase === 'ON_DEATH') {
      const shard = Math.max(0, Math.min(5, Math.round(p.onDeathAtkShard ?? p.atkBoost ?? p.playerHpDamage ?? 1)));
      const deathHeal = Math.max(0, Math.round(p.coreHeal ?? 0));
      if (side === 'PLAYER') {
        playerOnDeathEffects.push({ role, cardName: card.name, effName, shard, coreHeal: deathHeal });
        if (role === 'SENTINEL') pOnDeathAtkShard += shard;
      } else {
        oppOnDeathEffects.push({ role, cardName: card.name, effName, shard, coreHeal: deathHeal });
        if (role === 'SENTINEL') oOnDeathAtkShard += shard;
      }
      return;
    }

    if (phase !== 'PHASE_1_AUTO_CLASH' && phase !== 'PHASE_2_FLEX' && phase !== 'POST_CLASH') {
      return;
    }

    if (p.atkBoost) {
      if (target === 'ENEMY') {
        if (side === 'PLAYER') oWarriorBuff += p.atkBoost;
        else pWarriorBuff += p.atkBoost;
      } else if (target === 'BOTH') {
        pWarriorBuff += p.atkBoost;
        oWarriorBuff += p.atkBoost;
      } else {
        if (side === 'PLAYER') pWarriorBuff += p.atkBoost;
        else oWarriorBuff += p.atkBoost;
      }
    }
    if (p.atkReduce) {
      if (target === 'BOTH') {
        pWarriorBuff -= p.atkReduce;
        oWarriorBuff -= p.atkReduce;
      } else {
        if (side === 'PLAYER') oWarriorBuff -= p.atkReduce;
        else pWarriorBuff -= p.atkReduce;
      }
    }
    if (p.defBoost) {
      if (target === 'ENEMY') {
        if (side === 'PLAYER') oSentinelBuff += p.defBoost;
        else pSentinelBuff += p.defBoost;
      } else if (target === 'BOTH') {
        pSentinelBuff += p.defBoost;
        oSentinelBuff += p.defBoost;
      } else {
        if (side === 'PLAYER') pSentinelBuff += p.defBoost;
        else oSentinelBuff += p.defBoost;
      }
    }
    if (p.defReduce) {
      if (target === 'BOTH') {
        pSentinelBuff -= p.defReduce;
        oSentinelBuff -= p.defReduce;
      } else {
        if (side === 'PLAYER') oSentinelBuff -= p.defReduce;
        else pSentinelBuff -= p.defReduce;
      }
    }
    if (p.shield) {
      if (side === 'PLAYER') {
        pSentinelBuff += p.shield;
        pShieldGrant += p.shield;
      } else {
        oSentinelBuff += p.shield;
        oShieldGrant += p.shield;
      }
    }
    if (p.coreHeal) {
      if (side === 'PLAYER') pHeal += p.coreHeal;
      else oHeal += p.coreHeal;
    }
    if (p.playerHpDamage) {
      if (side === 'PLAYER') pDirectPlayerDmgToOpp += p.playerHpDamage;
      else oDirectPlayerDmgToPlayer += p.playerHpDamage;
    }
    if (p.cardHeal) {
      if (side === 'PLAYER') pCustomCardHeal += p.cardHeal;
      else oCustomCardHeal += p.cardHeal;
    }
    if (p.cardDamage) {
      if (side === 'PLAYER') oCustomCardDamage += p.cardDamage;
      else pCustomCardDamage += p.cardDamage;
    }
    if (p.hpDrain) {
      if (side === 'PLAYER') {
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
      if (side === 'PLAYER') {
        oSentinelBuff -= p.stealDef;
        pSentinelBuff += p.stealDef;
      } else {
        pSentinelBuff -= p.stealDef;
        oSentinelBuff += p.stealDef;
      }
    }
    if (p.exposeDef) {
      if (side === 'PLAYER') oSentinelBuff -= p.exposeDef;
      else pSentinelBuff -= p.exposeDef;
    }
    if (p.chainBonus && state.turn >= 2) {
      if (side === 'PLAYER') pWarriorBuff += p.chainBonus;
      else oWarriorBuff += p.chainBonus;
    }
    if (p.piercePct && p.piercePct > 0) {
      if (side === 'PLAYER') pCustomPiercePct = Math.max(pCustomPiercePct ?? 0, Math.min(90, p.piercePct));
      else oCustomPiercePct = Math.max(oCustomPiercePct ?? 0, Math.min(90, p.piercePct));
    }
    if (p.recoil) {
      if (side === 'PLAYER') pMythicRecoil += p.recoil;
      else oMythicRecoil += p.recoil;
    }

    triggeredEffects.push({
      side,
      badge: effName.toUpperCase().slice(0, 18),
      text: `${card.name}: ${effDesc}`,
      tone: side === 'PLAYER' ? 'violet' : 'amber',
    });
  };

  for (const role of ROLE_SLOTS) {
    const pCard = pForm[role];
    if (pCard) applyRegistryEffectForSide(pCard, role, 'PLAYER');
    const oCard = oForm[role];
    if (oCard) applyRegistryEffectForSide(oCard, role, 'OPPONENT');
  }

  // Mythic Penalty Enforcement (Mythic cards carry clear drawbacks)
  for (const card of [pForm.WARRIOR, pForm.SENTINEL, pForm.MAGE]) {
    if (card && (card.rarity === 'MYTHIC' || card.rarity === 'EPIC')) {
      const pen = card.mythicPenalty ?? 'Recoil -1 Core';
      if (pen.includes('Expose')) {
        pSentinelBuff -= 1;
      } else {
        pMythicRecoil += 1;
      }
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'MYTHIC TOLL',
        text: `${card.name}: ${pen}`,
        tone: 'amber',
      });
    }
  }
  for (const card of [oForm.WARRIOR, oForm.SENTINEL, oForm.MAGE]) {
    if (card && (card.rarity === 'MYTHIC' || card.rarity === 'EPIC')) {
      const pen = card.mythicPenalty ?? 'Recoil -1 Core';
      if (pen.includes('Expose')) {
        oSentinelBuff -= 1;
      } else {
        oMythicRecoil += 1;
      }
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE TOLL',
        text: `${card.name}: ${pen}`,
        tone: 'amber',
      });
    }
  }

  // 2) WARRIOR vs SENTINEL CLASH BREAKDOWN: Damage = max(0, ATK - DEF)
  const pWar = pForm.WARRIOR;
  const oWar = oForm.WARRIOR;
  const pSen = pForm.SENTINEL;
  const oSen = oForm.SENTINEL;
  const elementsOn = state.elementsEnabled !== false;
  const pWarEl = pWar ? getCardElement(pWar) : undefined;
  const oWarEl = oWar ? getCardElement(oWar) : undefined;
  const pSenEl = pSen ? getCardElement(pSen) : undefined;
  const oSenEl = oSen ? getCardElement(oSen) : undefined;
  const pWarElEdge = elementsOn && pWarEl && oSenEl ? getElementAdvantageEdge(pWarEl, oSenEl) : 0;
  const oSenElEdge = elementsOn && oSenEl && pWarEl ? getElementAdvantageEdge(oSenEl, pWarEl) : 0;
  const oWarElEdge = elementsOn && oWarEl && pSenEl ? getElementAdvantageEdge(oWarEl, pSenEl) : 0;
  const pSenElEdge = elementsOn && pSenEl && oWarEl ? getElementAdvantageEdge(pSenEl, oWarEl) : 0;

  if (pWarElEdge > 0 && pWar && oSen) {
    triggeredEffects.push({
      side: 'PLAYER',
      badge: '▲ ELEMENT EDGE +1',
      text: `${pWarEl} strikes ${oSenEl} (+1 ATK)`,
      tone: 'amber',
    });
  }
  if (pSenElEdge > 0 && pSen && oWar) {
    triggeredEffects.push({
      side: 'PLAYER',
      badge: '▲ ELEMENT EDGE +1',
      text: `${pSenEl} guards ${oWarEl} (+1 DEF)`,
      tone: 'cyan',
    });
  }
  if (oWarElEdge > 0 && oWar && pSen) {
    triggeredEffects.push({
      side: 'OPPONENT',
      badge: '▲ FOE ELEMENT +1',
      text: `${oWarEl} strikes ${pSenEl} (+1 ATK)`,
      tone: 'amber',
    });
  }
  if (oSenElEdge > 0 && oSen && pWar) {
    triggeredEffects.push({
      side: 'OPPONENT',
      badge: '▲ FOE ELEMENT +1',
      text: `${oSenEl} guards ${pWarEl} (+1 DEF)`,
      tone: 'amber',
    });
  }

  const pfWarAtk = state.perfectFitWarriorAtk ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitWarriorAtk;
  const pfSenDef = state.perfectFitSentinelDef ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitSentinelDef;

  const pWarFrozenDelta = pWar?.penaltyTag ? getEffectiveCardAtk(pWar) - pWar.atk : 0;
  const pWarRoleDelta = pWarFit.perfectFit ? pfWarAtk : 0;
  const pWarEscDelta = pWar && escalationActive ? 2 : 0;
  const pWarAwakeDelta = pWar && playerAwakened ? 2 : 0;
  const pWarDoubleDelta = pWar && cardHasActiveEffect(pWar) && pWar.special === 'Double Attack' ? 2 : 0;
  const pWarEmpowerDelta = pWar && pWarriorEmpowered ? 2 : 0;

  const pWarMods: ClashStatModifier[] = pWar
    ? [
        ...(pWarFrozenDelta !== 0 ? [{ label: 'Frozen', delta: pWarFrozenDelta }] : []),
        ...(pWarRoleDelta !== 0 ? [{ label: 'Perfect Fit', delta: pWarRoleDelta }] : []),
        ...(pWarElEdge !== 0 ? [{ label: 'Element', delta: pWarElEdge }] : []),
        ...(pWarDoubleDelta !== 0 ? [{ label: '2x Strike', delta: pWarDoubleDelta }] : []),
        ...(pWarriorBuff !== 0 ? [{ label: 'Mage', delta: pWarriorBuff }] : []),
        ...(pWarEmpowerDelta !== 0 ? [{ label: 'Empower', delta: pWarEmpowerDelta }] : []),
        ...(pWarEscDelta !== 0 ? [{ label: 'T3 Esc', delta: pWarEscDelta }] : []),
        ...(pWarAwakeDelta !== 0 ? [{ label: 'Awake', delta: pWarAwakeDelta }] : []),
      ]
    : [];
  const pWarAtk = pWar
    ? Math.max(1, pWar.atk + pWarMods.reduce((sum, m) => sum + m.delta, 0))
    : 0;

  const oWarFrozenDelta = oWar?.penaltyTag ? getEffectiveCardAtk(oWar) - oWar.atk : 0;
  const oWarRoleDelta = oWarFit.perfectFit ? pfWarAtk : 0;
  const oWarEscDelta = oWar && escalationActive ? 2 : 0;
  const oWarAwakeDelta = oWar && opponentAwakened ? 2 : 0;
  const oWarDoubleDelta = oWar && cardHasActiveEffect(oWar) && oWar.special === 'Double Attack' ? 2 : 0;
  const oWarEmpowerDelta = oWar && oWarriorEmpowered ? 2 : 0;

  const oWarMods: ClashStatModifier[] = oWar
    ? [
        ...(oWarFrozenDelta !== 0 ? [{ label: 'Frozen', delta: oWarFrozenDelta }] : []),
        ...(oWarRoleDelta !== 0 ? [{ label: 'Perfect Fit', delta: oWarRoleDelta }] : []),
        ...(oWarElEdge !== 0 ? [{ label: 'Element', delta: oWarElEdge }] : []),
        ...(oWarDoubleDelta !== 0 ? [{ label: '2x Strike', delta: oWarDoubleDelta }] : []),
        ...(oWarriorBuff !== 0 ? [{ label: 'Mage', delta: oWarriorBuff }] : []),
        ...(oWarEmpowerDelta !== 0 ? [{ label: 'Empower', delta: oWarEmpowerDelta }] : []),
        ...(oWarEscDelta !== 0 ? [{ label: 'T3 Esc', delta: oWarEscDelta }] : []),
        ...(oWarAwakeDelta !== 0 ? [{ label: 'Awake', delta: oWarAwakeDelta }] : []),
      ]
    : [];
  const oWarAtk = oWar
    ? Math.max(1, oWar.atk + oWarMods.reduce((sum, m) => sum + m.delta, 0))
    : 0;

  // Sentinels DEF mods (+1 Perfect Fit)
  const pSenFrozenDelta = pSen?.penaltyTag ? getEffectiveCardDef(pSen) - pSen.def : 0;
  const pSenGuardDelta = !playerGuardStolen && pSenFit.perfectFit ? pfSenDef : 0;
  const pSenEscDelta = pSen && escalationActive ? 2 : 0;
  const pSenAwakeDelta = pSen && playerAwakened ? 2 : 0;
  const pSenMods: ClashStatModifier[] = pSen
    ? [
        ...(pSenFrozenDelta !== 0 ? [{ label: 'Frozen', delta: pSenFrozenDelta }] : []),
        ...(pSenGuardDelta !== 0 ? [{ label: 'Perfect Fit', delta: pSenGuardDelta }] : []),
        ...(pSenElEdge !== 0 ? [{ label: 'Element', delta: pSenElEdge }] : []),
        ...(pSentinelBuff !== 0 ? [{ label: 'Shield', delta: pSentinelBuff }] : []),
        ...(state.playerShield !== 0 ? [{ label: 'Ward', delta: state.playerShield }] : []),
        ...(pSenEscDelta !== 0 ? [{ label: 'T3 Esc', delta: pSenEscDelta }] : []),
        ...(pSenAwakeDelta !== 0 ? [{ label: 'Awake', delta: pSenAwakeDelta }] : []),
      ]
    : [];
  const pSenDef = pSen ? Math.max(1, pSen.def + pSenMods.reduce((sum, m) => sum + m.delta, 0)) : 0;

  const oSenFrozenDelta = oSen?.penaltyTag ? getEffectiveCardDef(oSen) - oSen.def : 0;
  const oSenGuardDelta = !enemyGuardStolen && oSenFit.perfectFit ? pfSenDef : 0;
  const oSenEscDelta = oSen && escalationActive ? 2 : 0;
  const oSenAwakeDelta = oSen && opponentAwakened ? 2 : 0;
  const oSenMods: ClashStatModifier[] = oSen
    ? [
        ...(oSenFrozenDelta !== 0 ? [{ label: 'Frozen', delta: oSenFrozenDelta }] : []),
        ...(oSenGuardDelta !== 0 ? [{ label: 'Perfect Fit', delta: oSenGuardDelta }] : []),
        ...(oSenElEdge !== 0 ? [{ label: 'Element', delta: oSenElEdge }] : []),
        ...(oSentinelBuff !== 0 ? [{ label: 'Shield', delta: oSentinelBuff }] : []),
        ...(state.opponentShield !== 0 ? [{ label: 'Ward', delta: state.opponentShield }] : []),
        ...(oSenEscDelta !== 0 ? [{ label: 'T3 Esc', delta: oSenEscDelta }] : []),
        ...(oSenAwakeDelta !== 0 ? [{ label: 'Awake', delta: oSenAwakeDelta }] : []),
      ]
    : [];
  const oSenDef = oSen ? Math.max(1, oSen.def + oSenMods.reduce((sum, m) => sum + m.delta, 0)) : 0;

  const pWarPierces = Boolean(pWar && ((cardHasActiveEffect(pWar) && pWar.special === 'Pierce') || pCustomPiercePct !== null));
  const oWarPierces = Boolean(oWar && ((cardHasActiveEffect(oWar) && oWar.special === 'Pierce') || oCustomPiercePct !== null));
  const pPierceKeepRatio = pCustomPiercePct !== null ? Math.max(0.25, 1 - pCustomPiercePct / 100) : 0.4;
  const oPierceKeepRatio = oCustomPiercePct !== null ? Math.max(0.25, 1 - oCustomPiercePct / 100) : 0.4;
  const effectiveOSenDef = oSen ? (pWarPierces ? Math.floor(oSenDef * pPierceKeepRatio) : oSenDef) : 0;
  const effectivePSenDef = pSen ? (oWarPierces ? Math.floor(pSenDef * oPierceKeepRatio) : pSenDef) : 0;
  const pPierceIgnored = pWarPierces && oSen ? oSenDef - effectiveOSenDef : 0;
  const oPierceIgnored = oWarPierces && pSen ? pSenDef - effectivePSenDef : 0;

  if (pWarPierces && oSen) {
    triggeredEffects.push({
      side: 'PLAYER',
      badge: 'PIERCE',
      text: `Ignored ${Math.round((1 - pPierceKeepRatio) * 100)}% Guard DEF (-${pPierceIgnored} DEF)`,
      tone: 'crimson',
    });
  }
  if (oWarPierces && pSen) {
    triggeredEffects.push({
      side: 'OPPONENT',
      badge: 'FOE PIERCE',
      text: `Ignored ${Math.round((1 - oPierceKeepRatio) * 100)}% Player DEF (-${oPierceIgnored} DEF)`,
      tone: 'amber',
    });
  }

  // Exact Spec: Damage = max(0, Warrior Final ATK - Enemy Sentinel Final DEF); empty Sentinel skips in chain
  const dmgToOppSentinelCard = pWar && oSen ? Math.max(0, pWarAtk - effectiveOSenDef) : 0;
  const dmgToPlayerSentinelCard = oWar && pSen ? Math.max(0, oWarAtk - effectivePSenDef) : 0;

  const oSenAfterHp = oSen ? Math.max(0, oSen.currentHp - dmgToOppSentinelCard) : 0;
  const pSenAfterHp = pSen ? Math.max(0, pSen.currentHp - dmgToPlayerSentinelCard) : 0;

  const oSenFell = oSen ? oSenAfterHp <= 0 : true;
  const pSenFell = pSen ? pSenAfterHp <= 0 : true;

  // Absorption / On-Death Shard triggers when a Sentinel or frontline card shatters
  let pOnDeathCoreBonus = 0;
  let oOnDeathCoreBonus = 0;
  if (pSen && pSenFell && pOnDeathAtkShard > 0) {
    pOnDeathCoreBonus = pOnDeathAtkShard;
    triggeredEffects.push({
      side: 'PLAYER',
      badge: 'ON-DEATH SHARD',
      text: `Shattered Sentinel released +${pOnDeathAtkShard} ATK shard counter!`,
      tone: 'crimson',
    });
  }
  if (oSen && oSenFell && oOnDeathAtkShard > 0) {
    oOnDeathCoreBonus = oOnDeathAtkShard;
    triggeredEffects.push({
      side: 'OPPONENT',
      badge: 'FOE SHARD',
      text: `Shattered Foe Sentinel released +${oOnDeathAtkShard} shard counter!`,
      tone: 'amber',
    });
  }

  // Exact Spec: Warrior breakthrough = floor(ATK / 2) to exposed Mage or Core HP
  const pBreakthroughAmount = pWar && oSenFell ? Math.floor(pWarAtk / 2) : 0;
  const oBreakthroughAmount = oWar && pSenFell ? Math.floor(oWarAtk / 2) : 0;

  const pBreakthroughToMage = pBreakthroughAmount;
  const oBreakthroughToMage = oBreakthroughAmount;

  const pCoreBreakthrough = pWar
    ? oSenFell
      ? Math.max(1, Math.floor(pWarAtk / 2))
      : dmgToOppSentinelCard >= 4
        ? 1
        : 0
    : 0;

  const oCoreBreakthrough = oWar
    ? pSenFell
      ? Math.max(1, Math.floor(oWarAtk / 2))
      : dmgToPlayerSentinelCard >= 4
        ? 1
        : 0
    : 0;

  // Warrior duel exchange attrition (skips if opposing Warrior slot is empty)
  const pWarTakesDmg = pWar && oWar ? Math.max(1, Math.floor(oWarAtk * 0.5) - Math.floor(getEffectiveCardDef(pWar) * 0.5)) : 0;
  const oWarTakesDmg = oWar && pWar ? Math.max(1, Math.floor(pWarAtk * 0.5) - Math.floor(getEffectiveCardDef(oWar) * 0.5)) : 0;

  const pWarAfterHp = pWar ? Math.max(0, pWar.currentHp - pWarTakesDmg) : 0;
  const oWarAfterHp = oWar ? Math.max(0, oWar.currentHp - oWarTakesDmg) : 0;

  // Mage vs Mage backline pressure + Exposed Sentinel breakthrough damage
  const pMageEl = pMage ? getCardElement(pMage) : undefined;
  const oMageEl = oMage ? getCardElement(oMage) : undefined;
  const pMageElEdge = elementsOn && pMageEl && oMageEl ? getElementAdvantageEdge(pMageEl, oMageEl) : 0;
  const oMageElEdge = elementsOn && oMageEl && pMageEl ? getElementAdvantageEdge(oMageEl, pMageEl) : 0;
  const pMagePower = pMage
    ? getEffectiveCardAtk(pMage) + getEffectiveCardDef(pMage) + pMageFitBonus + mageEscBonus + pMageElEdge
    : 0;
  const oMagePower = oMage
    ? getEffectiveCardAtk(oMage) + getEffectiveCardDef(oMage) + oMageFitBonus + mageEscBonus + oMageElEdge
    : 0;

  const dmgToOppMageCard = oMage ? (pMage ? Math.max(1, Math.floor(pMagePower * 0.35)) : 0) + pBreakthroughToMage : 0;
  const dmgToPlayerMageCard = pMage ? (oMage ? Math.max(1, Math.floor(oMagePower * 0.35)) : 0) + oBreakthroughToMage : 0;

  const oMageAfterHp = oMage ? Math.max(0, oMage.currentHp - dmgToOppMageCard) : 0;
  const pMageAfterHp = pMage ? Math.max(0, pMage.currentHp - dmgToPlayerMageCard) : 0;

  const pMageCoreDmg = pMagePower > oMagePower ? 1 : 0;
  const oMageCoreDmg = oMagePower > pMagePower ? 1 : 0;
  const pUnabsorbedMageOverflow = !oMage && pBreakthroughToMage > 0 ? Math.max(1, Math.floor(pBreakthroughToMage / 2)) : 0;
  const oUnabsorbedMageOverflow = !pMage && oBreakthroughToMage > 0 ? Math.max(1, Math.floor(oBreakthroughToMage / 2)) : 0;

  // Trigger ON_DEATH effects for any defeated role (Warrior, Sentinel, or Mage)
  let extraPlayerOnDeathToOpp = 0;
  let extraOppOnDeathToPlayer = 0;
  for (const d of playerOnDeathEffects) {
    const fell =
      d.role === 'WARRIOR'
        ? pWarAfterHp <= 0
        : d.role === 'SENTINEL'
          ? pSenFell
          : pMageAfterHp <= 0;
    if (fell) {
      if (d.role !== 'SENTINEL') extraPlayerOnDeathToOpp += d.shard;
      if (d.coreHeal > 0) pHeal += d.coreHeal;
      if (d.role !== 'SENTINEL' && (d.shard > 0 || d.coreHeal > 0)) {
        triggeredEffects.push({
          side: 'PLAYER',
          badge: d.effName.toUpperCase().slice(0, 18),
          text: `${d.cardName} On-Death: ${d.shard > 0 ? `-${d.shard} Enemy HP` : ''}${d.coreHeal > 0 ? ` +${d.coreHeal} Player HP` : ''}`,
          tone: 'violet',
        });
      }
    }
  }
  for (const d of oppOnDeathEffects) {
    const fell =
      d.role === 'WARRIOR'
        ? oWarAfterHp <= 0
        : d.role === 'SENTINEL'
          ? oSenFell
          : oMageAfterHp <= 0;
    if (fell) {
      if (d.role !== 'SENTINEL') extraOppOnDeathToPlayer += d.shard;
      if (d.coreHeal > 0) oHeal += d.coreHeal;
      if (d.role !== 'SENTINEL' && (d.shard > 0 || d.coreHeal > 0)) {
        triggeredEffects.push({
          side: 'OPPONENT',
          badge: d.effName.toUpperCase().slice(0, 18),
          text: `${d.cardName} On-Death: ${d.shard > 0 ? `-${d.shard} Player HP` : ''}${d.coreHeal > 0 ? ` +${d.coreHeal} Foe HP` : ''}`,
          tone: 'amber',
        });
      }
    }
  }

  const totalCoreDamageToOpponent = pCoreBreakthrough + pMageCoreDmg + pUnabsorbedMageOverflow + oMythicRecoil + pOnDeathCoreBonus + extraPlayerOnDeathToOpp + pDirectPlayerDmgToOpp;
  const totalCoreDamageToPlayer = oCoreBreakthrough + oMageCoreDmg + oUnabsorbedMageOverflow + pMythicRecoil + oOnDeathCoreBonus + extraOppOnDeathToPlayer + oDirectPlayerDmgToPlayer;

  const playerRemainingScore =
    pWarAfterHp + pSenAfterHp + pMageAfterHp + totalCoreDamageToOpponent * 4;
  const opponentRemainingScore =
    oWarAfterHp + oSenAfterHp + oMageAfterHp + totalCoreDamageToPlayer * 4;

  const clashWinner: 'PLAYER' | 'OPPONENT' | 'DRAW' =
    playerRemainingScore > opponentRemainingScore
      ? 'PLAYER'
      : opponentRemainingScore > playerRemainingScore
        ? 'OPPONENT'
        : 'DRAW';

  const pHealCardBonus = (pMage && cardHasActiveEffect(pMage) && pMage.special === 'Heal' ? 2 + pMageFitBonus : 0) + pCustomCardHeal - pCustomCardDamage;
  const oHealCardBonus = (oMage && cardHasActiveEffect(oMage) && oMage.special === 'Heal' ? 2 + oMageFitBonus : 0) + oCustomCardHeal - oCustomCardDamage;

  const buildPostClashCard = (
    card: ArenaCard | null,
    role: RoleSlot,
    rawAfterHp: number,
    healBonus: number,
    side: 'PLAYER' | 'OPPONENT',
    isExposed: boolean,
  ): ArenaCard | null => {
    if (!card) return null;
    const healedHp = rawAfterHp <= 0 ? 0 : Math.max(0, Math.min(card.maxHp, rawAfterHp + healBonus));
    const defeated = healedHp <= 0;
    const tags: string[] = [];
    if (card.penaltyTag) tags.push(card.penaltyTag);
    if (!defeated) {
      if (healedHp <= 3) tags.push('WOUNDED');
      if (isExposed) tags.push('EXPOSED');
      if (role === 'WARRIOR') {
        if ((side === 'PLAYER' && pWarriorEmpowered) || (side === 'OPPONENT' && oWarriorEmpowered)) {
          tags.push('EMPOWER +2');
        }
        if ((side === 'PLAYER' && pMage?.special === 'Drain') || (side === 'OPPONENT' && oMage?.special === 'Drain')) {
          tags.push('DRAIN +1');
        }
      }
      if (role === 'SENTINEL') {
        if (side === 'PLAYER' && pShieldGrant > 0) tags.push(`SHIELD +${pShieldGrant}`);
        if (side === 'OPPONENT' && oShieldGrant > 0) tags.push(`SHIELD +${oShieldGrant}`);
      }
    }
    return {
      ...card,
      currentHp: healedHp,
      defeated,
      statusTags: tags,
    };
  };

  const updatedPlayerCards: FormationSlots = {
    WARRIOR: buildPostClashCard(pWar, 'WARRIOR', pWarAfterHp, pHealCardBonus, 'PLAYER', false),
    SENTINEL: buildPostClashCard(pSen, 'SENTINEL', pSenAfterHp, pHealCardBonus, 'PLAYER', false),
    MAGE: buildPostClashCard(pMage, 'MAGE', pMageAfterHp, pHealCardBonus, 'PLAYER', pSenFell),
  };

  const updatedOpponentCards: FormationSlots = {
    WARRIOR: buildPostClashCard(oWar, 'WARRIOR', oWarAfterHp, oHealCardBonus, 'OPPONENT', false),
    SENTINEL: buildPostClashCard(oSen, 'SENTINEL', oSenAfterHp, oHealCardBonus, 'OPPONENT', false),
    MAGE: buildPostClashCard(oMage, 'MAGE', oMageAfterHp, oHealCardBonus, 'OPPONENT', oSenFell),
  };

  const playerDefeatedIds = ROLE_SLOTS.filter((r) => Boolean(updatedPlayerCards[r]?.defeated)).map(
    (r) => updatedPlayerCards[r]!.id,
  );
  const opponentDefeatedIds = ROLE_SLOTS.filter((r) => Boolean(updatedOpponentCards[r]?.defeated)).map(
    (r) => updatedOpponentCards[r]!.id,
  );

  const newPlayerGraveEntries: GraveyardEntry[] = [];
  for (const role of ROLE_SLOTS) {
    const c = updatedPlayerCards[role];
    if (!c || !c.defeated) continue;
    const killer =
      role === 'SENTINEL'
        ? `${oWar?.name ?? 'Foe Vanguard'} (${dmgToPlayerSentinelCard} DMG)`
        : role === 'WARRIOR'
          ? `${oWar?.name ?? 'Foe Vanguard'} (${pWarTakesDmg} DMG)`
          : pSenFell
            ? `${oMage?.name ?? oWar?.name ?? 'Breakthrough'} + Breakthrough (${dmgToPlayerMageCard} DMG)`
            : `${oMage?.name ?? 'Foe Mage'} (${dmgToPlayerMageCard} DMG)`;
    newPlayerGraveEntries.push({
      card: c,
      role,
      turnLost: state.turn,
      causeOfDeath: `Shattered by ${killer}`,
    });
  }

  const newOppGraveEntries: GraveyardEntry[] = [];
  for (const role of ROLE_SLOTS) {
    const c = updatedOpponentCards[role];
    if (!c || !c.defeated) continue;
    const killer =
      role === 'SENTINEL'
        ? `${pWar?.name ?? 'Player Vanguard'} (${dmgToOppSentinelCard} DMG)`
        : role === 'WARRIOR'
          ? `${pWar?.name ?? 'Player Vanguard'} (${oWarTakesDmg} DMG)`
          : oSenFell
            ? `${pMage?.name ?? pWar?.name ?? 'Breakthrough'} + Breakthrough (${dmgToOppMageCard} DMG)`
            : `${pMage?.name ?? 'Player Mage'} (${dmgToOppMageCard} DMG)`;
    newOppGraveEntries.push({
      card: c,
      role,
      turnLost: state.turn,
      causeOfDeath: `Shattered by ${killer}`,
    });
  }

  const nextPlayerSlots: FormationSlots = {
    WARRIOR: updatedPlayerCards.WARRIOR && !updatedPlayerCards.WARRIOR.defeated ? updatedPlayerCards.WARRIOR : null,
    SENTINEL: updatedPlayerCards.SENTINEL && !updatedPlayerCards.SENTINEL.defeated ? updatedPlayerCards.SENTINEL : null,
    MAGE: updatedPlayerCards.MAGE && !updatedPlayerCards.MAGE.defeated ? updatedPlayerCards.MAGE : null,
  };
  const nextOppSlots: FormationSlots = {
    WARRIOR: updatedOpponentCards.WARRIOR && !updatedOpponentCards.WARRIOR.defeated ? updatedOpponentCards.WARRIOR : null,
    SENTINEL: updatedOpponentCards.SENTINEL && !updatedOpponentCards.SENTINEL.defeated ? updatedOpponentCards.SENTINEL : null,
    MAGE: updatedOpponentCards.MAGE && !updatedOpponentCards.MAGE.defeated ? updatedOpponentCards.MAGE : null,
  };

  const nextPlayerHp = Math.min(
    state.playerMaxHp,
    Math.max(0, state.playerHp - totalCoreDamageToPlayer + pHeal),
  );
  const nextOpponentHp = Math.min(
    state.opponentMaxHp,
    Math.max(0, state.opponentHp - totalCoreDamageToOpponent + oHeal),
  );

  const pWarModStr = formatModList(pWarMods);
  const oSenModStr = formatModList(oSenMods);
  const pFormulaLine = pWar
    ? oSen
      ? `WARRIOR: ${pWar.atk} Base${pWarModStr ? ` (${pWarModStr})` : ''} = ${pWarAtk} ATK vs SENTINEL: ${oSen.def} Base${oSenModStr ? ` (${oSenModStr})` : ''} = ${oSenDef}${pPierceIgnored > 0 ? ` [Pierce Eff ${effectiveOSenDef}]` : ''} → ${dmgToOppSentinelCard} DMG${pCoreBreakthrough > 0 ? ` · -${pCoreBreakthrough} Core` : ''}`
      : `WARRIOR: ${pWarAtk} ATK vs OPEN GUARD → Direct Breakthrough -${pCoreBreakthrough} Core`
    : 'WARRIOR: Empty Slot (0 ATK)';

  const oWarModStr = formatModList(oWarMods);
  const pSenModStr = formatModList(pSenMods);
  const oFormulaLine = oWar
    ? pSen
      ? `FOE WARRIOR: ${oWar.atk} Base${oWarModStr ? ` (${oWarModStr})` : ''} = ${oWarAtk} ATK vs SENTINEL: ${pSen.def} Base${pSenModStr ? ` (${pSenModStr})` : ''} = ${pSenDef}${oPierceIgnored > 0 ? ` [Pierce Eff ${effectivePSenDef}]` : ''} → ${dmgToPlayerSentinelCard} DMG${oCoreBreakthrough > 0 ? ` · -${oCoreBreakthrough} Core` : ''}`
      : `FOE WARRIOR: ${oWarAtk} ATK vs OPEN GUARD → Direct Breakthrough -${oCoreBreakthrough} Core`
    : 'FOE WARRIOR: Empty Slot (0 ATK)';

  const playerWarriorVsOppSentinel: WarriorVsSentinelBreakdown = {
    attackerSide: 'PLAYER',
    attackerName: pWar?.name ?? 'Open Slot',
    baseAtk: pWar?.atk ?? 0,
    atkModifiers: pWarMods,
    finalAtk: pWarAtk,
    defenderName: oSen?.name ?? 'Open Slot',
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
    attackerElement: pWarEl,
    defenderElement: oSenEl,
    elementAtkEdge: pWarElEdge,
    elementDefEdge: oSenElEdge,
    formulaLine: pFormulaLine,
  };

  const oppWarriorVsPlayerSentinel: WarriorVsSentinelBreakdown = {
    attackerSide: 'OPPONENT',
    attackerName: oWar?.name ?? 'Open Slot',
    baseAtk: oWar?.atk ?? 0,
    atkModifiers: oWarMods,
    finalAtk: oWarAtk,
    defenderName: pSen?.name ?? 'Open Slot',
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
    attackerElement: oWarEl,
    defenderElement: pSenEl,
    elementAtkEdge: oWarElEdge,
    elementDefEdge: pSenElEdge,
    formulaLine: oFormulaLine,
  };

  const mageBreakdown: MageClashBreakdown = {
    playerMageName: pMage?.name ?? 'Open Slot',
    playerSpecial: pMage?.special ?? 'Heal',
    playerPower: pMagePower,
    oppMageName: oMage?.name ?? 'Open Slot',
    oppSpecial: oMage?.special ?? 'Heal',
    oppPower: oMagePower,
    damageToOppMage: dmgToOppMageCard,
    damageToPlayerMage: dmgToPlayerMageCard,
    playerElement: pMageEl,
    oppElement: oMageEl,
    playerElementEdge: pMageElEdge,
    oppElementEdge: oMageElEdge,
    summaryLine: `MAGE: ${pMage ? pMage.special.toUpperCase() : 'EMPTY'} (${pMagePower} PWR) vs ${oMage ? oMage.special.toUpperCase() : 'EMPTY'} (${oMagePower} PWR) → -${dmgToOppMageCard} / -${dmgToPlayerMageCard} HP`,
  };

  const roles: Record<RoleSlot, RoleOutcome> = {
    WARRIOR: {
      role: 'WARRIOR',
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
      effectLabel: !pWar ? 'OPEN SLOT' : pWar.special === 'Pierce' ? 'PIERCE STRIKE' : `${pWarAtk} ATK CLASH`,
    },
    SENTINEL: {
      role: 'SENTINEL',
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
      effectLabel: !pSen
        ? 'OPEN GUARD'
        : enemyGuardStolen
          ? 'GUARD SIPHONED'
          : pSenFell
            ? 'WARD SHATTERED'
            : `${pSenDef} GUARD`,
    },
    MAGE: {
      role: 'MAGE',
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
      effectLabel: !pMage
        ? 'OPEN SLOT'
        : pMage.special === 'Heal'
          ? `+${pHeal} HEAL`
          : pMage.special === 'Steal'
            ? 'STEAL GUARD'
            : pWarriorEmpowered
              ? '2x EMPOWER'
              : `${pMage.special.toUpperCase()}`,
    },
  };

  const newlyLost = newPlayerGraveEntries.map((g) => g.card);
  const deployedList = [
    updatedPlayerCards.WARRIOR,
    updatedPlayerCards.SENTINEL,
    updatedPlayerCards.MAGE,
  ].filter((c): c is ArenaCard => c !== null);
  const mergedPlayed = [...state.playedCards];
  for (const card of deployedList) {
    const idx = mergedPlayed.findIndex((p) => p.id === card.id);
    if (idx >= 0) mergedPlayed[idx] = card;
    else mergedPlayed.push(card);
  }

  const nextBestDmg =
    totalCoreDamageToOpponent >= state.bestMatchDamage
      ? totalCoreDamageToOpponent
      : state.bestMatchDamage;
  const nextBestCard =
    totalCoreDamageToOpponent >= state.bestMatchDamage && updatedPlayerCards.WARRIOR
      ? updatedPlayerCards.WARRIOR
      : state.bestMatchCard;

  const line1 = pFormulaLine;
  const line2 =
    clashWinner === 'PLAYER'
      ? `Survivors hold board! ${newOppGraveEntries.length > 0 ? `${state.opponentName} lost ${newOppGraveEntries.length} card(s).` : `${state.opponentName} took -${totalCoreDamageToOpponent} Player HP.`}`
      : clashWinner === 'OPPONENT'
        ? `Formation battered (${newPlayerGraveEntries.length} shattered to Graveyard). Took -${totalCoreDamageToPlayer} Player HP.`
        : `Deadlocked Clash! Surviving cards remain on board.`;

  const prePlayerFormation: FormationSlots = {
    WARRIOR: pWar ? { ...pWar } : null,
    SENTINEL: pSen ? { ...pSen } : null,
    MAGE: pMage ? { ...pMage } : null,
  };
  const preOpponentFormation: FormationSlots = {
    WARRIOR: oWar ? { ...oWar } : null,
    SENTINEL: oSen ? { ...oSen } : null,
    MAGE: oMage ? { ...oMage } : null,
  };

  const buildMageBuffAction = (
    side: 'PLAYER' | 'OPPONENT',
    mageCard: ArenaCard | null,
    warBuff: number,
    senBuff: number,
    healAmt: number,
  ): MageBuffAction => {
    if (!mageCard) {
      return {
        side,
        targetRole: 'WARRIOR',
        buffKind: 'EMPOWER',
        amount: 0,
        plaqueText: '',
      };
    }
    if (mageCard.special === 'Shield' || mageCard.special === 'Heal') {
      const amt = Math.max(2, senBuff || healAmt || 2);
      return {
        side,
        targetRole: 'SENTINEL',
        buffKind: 'SHIELD',
        amount: amt,
        plaqueText: `SHIELD +${amt} DEF`,
      };
    }
    const amt = Math.max(2, Math.abs(warBuff) || 2);
    return {
      side,
      targetRole: 'WARRIOR',
      buffKind: 'EMPOWER',
      amount: amt,
      plaqueText: `EMPOWER +${amt} ATK`,
    };
  };

  const summary: ClashSummary = {
    turn: state.turn,
    prePlayerFormation,
    preOpponentFormation,
    prePlayerCoreHp: state.playerHp,
    preOpponentCoreHp: state.opponentHp,
    playerMageBuff: buildMageBuffAction('PLAYER', pMage, pWarriorBuff, pSentinelBuff, pHeal),
    opponentMageBuff: buildMageBuffAction('OPPONENT', oMage, oWarriorBuff, oSentinelBuff, oHeal),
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
  };

  return {
    ...state,
    phase: 'CLASH_RESOLVE',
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
    playedCards: mergedPlayed,
  };
}

export function advanceAfterClash(
  state: ColiseumDuelState,
  opts?: {
    shadowMonarchLevel?: number;
    sovereignsEchoEquipped?: boolean;
    existingShadowSourceIds?: string[];
    randomRoll?: number;
    effectRegistry?: Record<string, DynamicEffectDef>;
    activeScenario?: ScenarioRuleModifier | null;
  },
): ColiseumDuelState {
  if (state.phase !== 'CLASH_RESOLVE') return state;

  const koReached = state.playerHp <= 0 || state.opponentHp <= 0;
  const maxTurnsReached = !state.unlimitedTurns && state.turn >= state.maxTurns;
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
    ROLE_SLOTS.map((r) => state.playerSlots[r]?.id).filter((id): id is string => Boolean(id)),
  );
  const oppSlotIds = new Set(
    ROLE_SLOTS.map((r) => state.opponentSlots[r]?.id).filter((id): id is string => Boolean(id)),
  );

  // Deduplicate every pool strictly so an instance ID exists in at most one place (hand, slot, reserve, or graveyard).
  const cleanPlayerHand = state.playerHand.filter(
    (c) => !c.defeated && c.currentHp > 0 && !playerGraveIds.has(c.id) && !playerSlotIds.has(c.id),
  );
  const seenPlayerIds = new Set<string>([...playerGraveIds, ...playerSlotIds, ...cleanPlayerHand.map((c) => c.id)]);
  const cleanPlayerReserve = state.playerReserve.filter((c) => {
    if (c.defeated || c.currentHp <= 0 || seenPlayerIds.has(c.id)) return false;
    seenPlayerIds.add(c.id);
    return true;
  });
  const seenOppIds = new Set<string>([...oppGraveIds, ...oppSlotIds]);
  const cleanOpponentPool = state.opponentPool.filter((c) => {
    if (c.defeated || c.currentHp <= 0 || seenOppIds.has(c.id)) return false;
    seenOppIds.add(c.id);
    return true;
  });

  const emptySlotsNeeded = ROLE_SLOTS.filter((r) => state.playerSlots[r] === null).length;
  const totalAvailableToTeam =
    cleanPlayerHand.length + cleanPlayerReserve.length;
  const playerExhausted = playerAliveInSlots === 0 && totalAvailableToTeam === 0;
  const opponentExhausted = oppAliveInSlots === 0 && cleanOpponentPool.length === 0;
  const insufficientCards =
    !state.unlimitedTurns && playerAliveInSlots === 0 && totalAvailableToTeam < emptySlotsNeeded;

  if (koReached || maxTurnsReached || insufficientCards || playerExhausted || opponentExhausted) {
    const bothExhausted = playerExhausted && opponentExhausted;
    const isDraw =
      !insufficientCards &&
      ((state.playerHp <= 0 && state.opponentHp <= 0) ||
        bothExhausted ||
        (!playerExhausted &&
          !opponentExhausted &&
          state.playerHp > 0 &&
          state.playerHp === state.opponentHp));
    const playerWon =
      !isDraw &&
      (opponentExhausted ||
        (!playerExhausted &&
          (state.opponentHp <= 0 ||
            (state.playerHp > 0 && !insufficientCards && state.playerHp > state.opponentHp))));
    const defeatReason = bothExhausted
      ? 'Mutual Vessel Exhaustion'
      : playerExhausted
        ? 'Vessel Exhausted — all cards destroyed'
        : insufficientCards
          ? 'Vessel Exhausted — insufficient cards'
          : undefined;

    const coresReward = state.isPractice ? 0 : (isDraw ? 20 : playerWon ? 60 : 12);
    const mvpBonusCores = 0;
    const rpCalc = calculateRpChange({
      won: playerWon,
      isDraw,
      playerRank: state.playerRank,
      opponentRank: state.opponentRank,
      winStreak: state.playerWinStreak,
    });
    const rpReward = state.isPractice ? 0 : rpCalc.rpDelta;

    const echoEquipped =
      opts?.sovereignsEchoEquipped ?? (opts?.shadowMonarchLevel ?? 0) > 0;
    const existingSourceSet = new Set(opts?.existingShadowSourceIds ?? []);
    const eligibleDestroyed = state.opponentGraveyard.filter(
      (entry) =>
        entry.card.rarity !== 'SHADOW' &&
        entry.card.shadowExtractable !== false &&
        !existingSourceSet.has(entry.card.id),
    );

    const pickSeed =
      typeof opts?.randomRoll === 'number'
        ? Math.max(0, Math.min(0.9999, opts.randomRoll))
        : Math.random();
    const defeatedFoe =
      eligibleDestroyed.length > 0
        ? eligibleDestroyed[Math.floor(pickSeed * eligibleDestroyed.length)]!.card
        : null;

    let extractBoostFromRegistry = 0;
    for (const c of state.playedCards) {
      if (c.effectId) {
        const eff = opts?.effectRegistry?.[c.effectId];
        if (!eff || eff.enabled) {
          const mergedBoost = c.effectParams?.extractionBoost ?? eff?.params?.extractionBoost ?? 0;
          if ((eff?.trigger_phase === 'ON_EXTRACT' || !eff) && mergedBoost > 0) {
            extractBoostFromRegistry += mergedBoost;
          }
        }
      }
    }
    const scenarioExtractBonus = state.fromScenario ? (opts?.activeScenario?.extractionChanceBonus ?? 0) : 0;

    const extractionChancePct = echoEquipped
      ? defeatedFoe
        ? 100
        : 0
      : Math.min(
          95,
          calculateShadowExtractionChance({
            upsetBonus: rpCalc.upsetBonus,
            shadowMonarchLevel: opts?.shadowMonarchLevel ?? 0,
            turn: state.turn,
          }) +
            extractBoostFromRegistry +
            scenarioExtractBonus,
        );

    const extractedShadow: ShadowCard | null =
      playerWon && echoEquipped && defeatedFoe
        ? {
            id: `shadow-${defeatedFoe.id}`,
            sourceCardId: defeatedFoe.id,
            artSourceName: defeatedFoe.artSourceName ?? defeatedFoe.name,
            name: defeatedFoe.name.startsWith('Shadow ')
              ? defeatedFoe.name
              : `Shadow ${defeatedFoe.name}`,
            rarity: 'SHADOW',
            cost: 3,
            power: `ATK ${Math.max(1, Math.floor(defeatedFoe.atk * 0.8))}`,
            atk: Math.max(1, Math.floor(defeatedFoe.atk * 0.8)),
            def: Math.max(1, Math.floor(defeatedFoe.def * 0.8)),
            hp: Math.max(1, Math.floor(defeatedFoe.maxHp * 0.8)),
            special: defeatedFoe.special,
            penaltyTag: 'FROZEN -20%',
            upgradeLevel: 0,
            equipped: false,
          }
        : null;

    const survivingById = new Map<string, ArenaCard>();
    for (const c of [...cleanPlayerHand, ...cleanPlayerReserve]) {
      if (!c.defeated && c.currentHp > 0) survivingById.set(c.id, c);
    }
    for (const role of ROLE_SLOTS) {
      const slotCard = state.playerSlots[role];
      if (slotCard && !slotCard.defeated && slotCard.currentHp > 0) {
        survivingById.set(slotCard.id, slotCard);
      }
    }
    const damagedCards = Array.from(survivingById.values())
      .filter((c) => c.currentHp < c.maxHp)
      .map((c) => ({
        id: c.id,
        name: c.name,
        rarity: c.rarity,
        currentHp: c.currentHp,
        maxHp: c.maxHp,
      }));

    return {
      ...state,
      phase: 'DUEL_END',
      winner: isDraw ? 'DRAW' : playerWon ? 'PLAYER' : 'OPPONENT',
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
        teamBonus: rpCalc.teamBonus,
      },
      mvpBonusCores,
      upsetBonus: rpCalc.upsetBonus,
      extractionChancePct,
      extractedShadow,
      damagedCards,
      combatLog: [
        isDraw
          ? `DRAW · ${bothExhausted ? 'Mutual Vessel Exhaustion' : `Even stalemate vs ${state.opponentName}`}. 0 RP`
          : playerWon
            ? opponentExhausted
              ? `VICTORY · Enemy vessels exhausted! +${rpReward} RP · +${coresReward} Cores`
              : `VICTORY · ${state.playerName} defeated ${state.opponentName}! +${rpReward} RP · +${coresReward} Cores`
            : defeatReason
              ? `DEFEAT · ${defeatReason} (${rpReward} RP).`
              : `DEFEAT · ${state.opponentName} broke the formation (${rpReward} RP).`,
        playerWon
          ? extractedShadow
            ? `Sovereign's Echo ready: extract ${defeatedFoe!.name} (-20% Frozen)`
            : echoEquipped
              ? 'No unextracted enemy card destroyed this duel.'
              : "Equip Sovereign's Echo in Passive Skills to extract defeated foes."
          : defeatReason
            ? 'Repair or replace fallen cards in your deck before re-entering.'
            : 'Retreat & reinforce your Shadow Arsenal.',
      ],
    };
  }

  // Surviving cards stay on board! NEVER recycle destroyed graveyard cards back into play.
  const playerNeed = Math.max(0, ACTIVE_HAND_LIMIT - cleanPlayerHand.length);
  const playerDrawn = cleanPlayerReserve.slice(0, playerNeed);
  const nextPlayerReserve = cleanPlayerReserve.slice(playerNeed);
  const nextHand = [...cleanPlayerHand, ...playerDrawn].slice(0, ACTIVE_HAND_LIMIT);

  const nextTurn = state.turn + 1;

  const nextPlayerLocks: LockedSlotsMap = {
    WARRIOR: state.playerSlots.WARRIOR !== null,
    SENTINEL: state.playerSlots.SENTINEL !== null,
    MAGE: state.playerSlots.MAGE !== null,
  };
  const nextOppLocks: LockedSlotsMap = {
    WARRIOR: state.opponentSlots.WARRIOR !== null,
    SENTINEL: state.opponentSlots.SENTINEL !== null,
    MAGE: state.opponentSlots.MAGE !== null,
  };

  const openSlots = ROLE_SLOTS.filter((r) => state.playerSlots[r] === null);

  const nextState: ColiseumDuelState = {
    ...state,
    turn: nextTurn,
    phase: 'PLANNING',
    playerHand: nextHand,
    playerReserve: nextPlayerReserve,
    opponentPool: cleanOpponentPool,
    playerSlotsLocked: nextPlayerLocks,
    opponentSlotsLocked: nextOppLocks,
    selectedHandCardId: null,
    pendingPlayerFormation: null,
    pendingOpponentFormation: null,
    combatLog: [
      nextTurn === 3
        ? `TURN 3 ESCALATION · WARRIOR +2 ATK · MAGE +1 BUFF · SENTINEL +2 DEF`
        : openSlots.length > 0
          ? `Fill destroyed slot(s): ${openSlots.join(', ')}`
          : `Survivors hold! Tap LOCK & CLASH or swap wounded`,
      state.playerHp <= (state.awakeningHpThreshold ?? DEFAULT_ARENA_BALANCE_CONFIG.awakeningHpThreshold ?? 3)
        ? `AWAKENING ACTIVE! +2 ATK / +2 DEF surge on ${state.playerName}.`
        : state.lastClash?.logLines[0] ?? 'Surviving cards stay on the board.',
    ],
  };

  return clearTemporaryPhaseSkillModifiers(nextState);
}

export function triggerAriseShatter(state: ColiseumDuelState): ColiseumDuelState {
  if (state.phase !== 'DUEL_END' || state.winner !== 'PLAYER') return state;
  return {
    ...state,
    phase: 'ARISE_SHATTER',
    combatLog: [
      `ARISE (${state.extractionChancePct}%) · The Astral Coliseum fractures into void shards...`,
      `Binding defeated essence into a Shadow Vessel...`,
    ],
  };
}

export function completeAriseExtraction(state: ColiseumDuelState): ColiseumDuelState {
  if (state.phase !== 'ARISE_SHATTER') return state;
  return {
    ...state,
    phase: 'ARISE_EXTRACTED',
    combatLog: [
      `SHADOW EXTRACTED · ${state.extractedShadow?.name ?? 'Shadow Vassal'} bound!`,
      `System Penalty Applied: FROZEN -20%`,
    ],
  };
}

export function getPlayerSkillMonarchLevel(player: Pick<PlayerState, 'equippedSkillIds' | 'skillLevels'>): number {
  const equipped = player.equippedSkillIds ?? [];
  if (equipped.includes('sovereigns-echo')) {
    return player.skillLevels?.['sovereigns-echo'] ?? 1;
  }
  if (equipped.includes('shadow-monarch')) {
    return player.skillLevels?.['shadow-monarch'] ?? 1;
  }
  return 0;
}

export function hasSovereignsEchoEquipped(player: Pick<PlayerState, 'equippedSkillIds'>): boolean {
  const equipped = player.equippedSkillIds ?? [];
  return equipped.includes('sovereigns-echo') || equipped.includes('shadow-monarch');
}

export function clearTemporaryPhaseSkillModifiers(state: ColiseumDuelState): ColiseumDuelState {
  const buffs = state.tempStatBuffs ?? [];
  const phaseBuffs = buffs.filter((b) => b.duration === 'PHASE');
  const remaining = buffs.filter((b) => b.duration !== 'PHASE');
  if (phaseBuffs.length === 0 && (state.usedSkillIdsPhase?.length ?? 0) === 0) {
    return state;
  }

  const reverseCard = (card: ArenaCard | null, side: 'PLAYER' | 'OPPONENT'): ArenaCard | null => {
    if (!card) return null;
    const matched = phaseBuffs.filter((b) => b.cardId === card.id && b.side === side);
    if (matched.length === 0) return card;
    let nextAtk = card.atk;
    let nextDef = card.def;
    let nextHp = card.currentHp;
    for (const b of matched) {
      if (b.stat === 'ATK') nextAtk = Math.max(1, nextAtk - b.delta);
      if (b.stat === 'DEF') nextDef = Math.max(0, nextDef - b.delta);
      if (b.stat === 'HP') nextHp = Math.max(1, Math.min(card.maxHp, nextHp - b.delta));
    }
    return { ...card, atk: nextAtk, def: nextDef, currentHp: nextHp };
  };

  return {
    ...state,
    usedSkillIdsPhase: [],
    tempStatBuffs: remaining,
    playerSlots: {
      WARRIOR: reverseCard(state.playerSlots.WARRIOR, 'PLAYER'),
      SENTINEL: reverseCard(state.playerSlots.SENTINEL, 'PLAYER'),
      MAGE: reverseCard(state.playerSlots.MAGE, 'PLAYER'),
    },
    playerHand: state.playerHand.map((c) => reverseCard(c, 'PLAYER')!),
    opponentSlots: {
      WARRIOR: reverseCard(state.opponentSlots.WARRIOR, 'OPPONENT'),
      SENTINEL: reverseCard(state.opponentSlots.SENTINEL, 'OPPONENT'),
      MAGE: reverseCard(state.opponentSlots.MAGE, 'OPPONENT'),
    },
    opponentPool: state.opponentPool.map((c) => reverseCard(c, 'OPPONENT')!),
  };
}

export interface ActivateSkillInput {
  skill: DynamicSkillDef;
  friendlyCardIds?: string[];
  playerSlotRole?: RoleSlot;
  enemySlotRole?: RoleSlot;
  enemyCardId?: string;
  nerfStat?: SkillBoostStat;
  nowMs?: number;
  cooldownReadyAtMs?: number;
}

export interface ActivateSkillOutcome {
  ok: boolean;
  error?: string;
  nextDuel: ColiseumDuelState;
  activation?: DuelSkillActivationRecord;
  cooldownUntilMs?: number;
}

export function activateSkillInDuel(
  state: ColiseumDuelState,
  input: ActivateSkillInput,
): ActivateSkillOutcome {
  const { skill, nowMs = Date.now(), cooldownReadyAtMs } = input;
  if (!skill.active) {
    return { ok: false, error: `${skill.name} is currently disabled.`, nextDuel: state };
  }
  if (cooldownReadyAtMs && cooldownReadyAtMs > nowMs) {
    const mins = Math.max(1, Math.ceil((cooldownReadyAtMs - nowMs) / 60000));
    return { ok: false, error: `On cooldown — ready in ${mins}m`, nextDuel: state };
  }
  const usedDuel = state.usedSkillIdsDuel ?? [];
  const usedPhase = state.usedSkillIdsPhase ?? [];
  if (skill.frequency === 'ONCE_PER_DUEL' && usedDuel.includes(skill.skill_id)) {
    return { ok: false, error: `${skill.name} can only be used once per duel.`, nextDuel: state };
  }
  if (skill.frequency === 'ONCE_PER_PHASE' && usedPhase.includes(skill.skill_id)) {
    return { ok: false, error: `${skill.name} already used this phase.`, nextDuel: state };
  }

  const maxTargets = Math.max(1, Math.min(3, skill.target_count || 1));
  const matchesFriendlyScope = (card: ArenaCard, slotRole?: RoleSlot) => {
    if (skill.target_scope === 'ALL' || skill.target_scope === 'SELF') return true;
    if (skill.target_scope === 'WARRIOR_SENTINEL') {
      return (
        slotRole === 'WARRIOR' ||
        slotRole === 'SENTINEL' ||
        getNativeRoleSlot(card) === 'WARRIOR' ||
        getNativeRoleSlot(card) === 'SENTINEL'
      );
    }
    if (skill.target_scope === 'WARRIOR' || skill.target_scope === 'SENTINEL' || skill.target_scope === 'MAGE') {
      return slotRole === skill.target_scope || getNativeRoleSlot(card) === skill.target_scope;
    }
    return true;
  };
  const matchesEnemyScope = (card: ArenaCard, slotRole?: RoleSlot) => {
    if (skill.target_scope === 'ENEMY_ALL' || skill.target_scope === 'ALL') return true;
    if (skill.target_scope === 'ENEMY_WARRIOR') return slotRole === 'WARRIOR' || getNativeRoleSlot(card) === 'WARRIOR';
    if (skill.target_scope === 'ENEMY_SENTINEL') return slotRole === 'SENTINEL' || getNativeRoleSlot(card) === 'SENTINEL';
    if (skill.target_scope === 'ENEMY_MAGE') return slotRole === 'MAGE' || getNativeRoleSlot(card) === 'MAGE';
    return true;
  };

  const collectFriendlyCandidates = (): ArenaCard[] => {
    const seen = new Set<string>();
    const out: ArenaCard[] = [];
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

  const pickFriendlyTargets = (): ArenaCard[] => {
    const pool = collectFriendlyCandidates();
    const limit = skill.target_scope === 'SELF' ? 1 : maxTargets;
    const reqIds = (input.friendlyCardIds ?? []).filter((id) => pool.some((c) => c.id === id));
    if (reqIds.length > 0) {
      return reqIds.slice(0, limit).map((id) => pool.find((c) => c.id === id)!);
    }
    return pool.slice(0, limit);
  };

  const collectEnemyCandidates = (): ArenaCard[] => {
    const out: ArenaCard[] = [];
    for (const r of ROLE_SLOTS) {
      const c = state.opponentSlots[r];
      if (c && matchesEnemyScope(c, r)) out.push(c);
    }
    return out;
  };

  const pickEnemyTargets = (): ArenaCard[] => {
    const pool = collectEnemyCandidates();
    if (input.enemyCardId) {
      const exact = pool.find((c) => c.id === input.enemyCardId);
      if (exact) return [exact];
    }
    if (input.enemySlotRole && state.opponentSlots[input.enemySlotRole]) {
      return [state.opponentSlots[input.enemySlotRole]!];
    }
    return pool.slice(0, maxTargets);
  };

  const mapPlayerCards = (fn: (c: ArenaCard) => ArenaCard): Pick<ColiseumDuelState, 'playerSlots' | 'playerHand'> => ({
    playerSlots: {
      WARRIOR: state.playerSlots.WARRIOR ? fn(state.playerSlots.WARRIOR) : null,
      SENTINEL: state.playerSlots.SENTINEL ? fn(state.playerSlots.SENTINEL) : null,
      MAGE: state.playerSlots.MAGE ? fn(state.playerSlots.MAGE) : null,
    },
    playerHand: state.playerHand.map(fn),
  });

  const cooldownStartedSec = Math.max(0, Math.floor(skill.cooldown_seconds || 0));
  const cooldownUntilMs = cooldownStartedSec > 0 ? nowMs + cooldownStartedSec * 1000 : undefined;
  const nextUsedDuel = usedDuel.includes(skill.skill_id) ? usedDuel : [...usedDuel, skill.skill_id];
  const nextUsedPhase = usedPhase.includes(skill.skill_id) ? usedPhase : [...usedPhase, skill.skill_id];

  // A. HEALING SKILL (Card HP heal + separate Player HP (Vessel) heal + optional enemy Player HP damage)
  if (skill.effect_type === 'HEALING') {
    const targets = pickFriendlyTargets();
    const playerHpHeal = Math.max(0, Math.floor(skill.player_hp_heal ?? skill.core_heal ?? 0));
    const healAmt = Math.max(0, Math.floor(skill.heal_per_card ?? 0));
    const oppPlayerDmg = Math.max(0, Math.floor(skill.player_hp_damage ?? 0));
    if (targets.length === 0 && playerHpHeal === 0 && oppPlayerDmg === 0) {
      return { ok: false, error: 'No eligible friendly target to heal.', nextDuel: state };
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
    const plaque = healAmt > 0 ? `+${healAmt} CARD HP` : `+${playerHpHeal} PLAYER HP`;
    const activation: DuelSkillActivationRecord = {
      id: `skact-${nowMs}-${skill.skill_id}`,
      skillId: skill.skill_id,
      skillName: skill.name,
      effectType: 'HEALING',
      iconKey: skill.icon_key,
      plaque,
      tone: 'emerald',
      targetCardIds: Array.from(targetSet),
      cooldownStartedSec,
      summary: `Healed ${healedCount || targets.length} card (+${healAmt} Card HP)${playerHpHeal > 0 ? ` · +${playerHpHeal} Player HP` : ''}${oppPlayerDmg > 0 ? ` · -${oppPlayerDmg} Enemy Player HP` : ''}`,
      timestamp: nowMs,
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation,
      nextDuel: {
        ...state,
        ...mapped,
        playerHp: nextPlayerHp,
        opponentHp: nextOppHp,
        usedSkillIdsDuel: nextUsedDuel,
        usedSkillIdsPhase: nextUsedPhase,
        lastSkillActivation: activation,
        combatLog: [`${skill.name}: ${activation.summary}`, state.combatLog[0]],
      },
    };
  }

  // B. BOOSTER SKILL (ATK/DEF/Card HP boosts + optional Player HP heal)
  if (skill.effect_type === 'BOOSTER') {
    const targets = pickFriendlyTargets();
    const playerHpHeal = Math.max(0, Math.floor(skill.player_hp_heal ?? skill.core_heal ?? 0));
    if (targets.length === 0 && playerHpHeal === 0) {
      return { ok: false, error: 'No eligible friendly target to boost.', nextDuel: state };
    }
    const stat: SkillBoostStat = skill.stat_type ?? 'ATK';
    const atkDelta = Math.max(0, Math.floor(skill.atk_boost ?? (stat === 'ATK' ? (skill.boost_amount ?? 1) : 0)));
    const defDelta = Math.max(0, Math.floor(skill.def_boost ?? (stat === 'DEF' ? (skill.boost_amount ?? 1) : 0)));
    const hpDelta = Math.max(0, Math.floor((stat === 'HP' ? (skill.boost_amount ?? 1) : 0) + (skill.heal_per_card ?? 0)));
    const targetSet = new Set(targets.map((t) => t.id));
    const newBuffs: TempSkillStatBuff[] = [];
    const recordedBuffIds = new Set<string>();
    const mapped = mapPlayerCards((c) => {
      if (!targetSet.has(c.id)) return c;
      if (!recordedBuffIds.has(c.id)) {
        recordedBuffIds.add(c.id);
        if (atkDelta > 0) newBuffs.push({ cardId: c.id, side: 'PLAYER', stat: 'ATK', delta: atkDelta, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
        if (defDelta > 0) newBuffs.push({ cardId: c.id, side: 'PLAYER', stat: 'DEF', delta: defDelta, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
        if (hpDelta > 0) newBuffs.push({ cardId: c.id, side: 'PLAYER', stat: 'HP', delta: hpDelta, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
      }
      return {
        ...c,
        atk: c.atk + atkDelta,
        def: c.def + defDelta,
        currentHp: hpDelta > 0 ? Math.min(c.maxHp + hpDelta, c.currentHp + hpDelta) : c.currentHp,
      };
    });
    const plaqueParts: string[] = [];
    if (atkDelta > 0) plaqueParts.push(`+${atkDelta} ATK`);
    if (defDelta > 0) plaqueParts.push(`+${defDelta} DEF`);
    if (hpDelta > 0) plaqueParts.push(`+${hpDelta} HP`);
    const plaque = plaqueParts.join(' ') || `+${skill.boost_amount ?? 1} ${stat}`;
    const activation: DuelSkillActivationRecord = {
      id: `skact-${nowMs}-${skill.skill_id}`,
      skillId: skill.skill_id,
      skillName: skill.name,
      effectType: 'BOOSTER',
      iconKey: skill.icon_key,
      plaque,
      tone: 'amber',
      targetCardIds: Array.from(targetSet),
      cooldownStartedSec,
      summary: `${plaque} on ${targets.length} card (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})${playerHpHeal > 0 ? ` · +${playerHpHeal} Player HP` : ''}`,
      timestamp: nowMs,
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation,
      nextDuel: {
        ...state,
        ...mapped,
        playerHp: Math.min(state.playerMaxHp, state.playerHp + playerHpHeal),
        usedSkillIdsDuel: nextUsedDuel,
        usedSkillIdsPhase: nextUsedPhase,
        tempStatBuffs: [...(state.tempStatBuffs ?? []), ...newBuffs],
        lastSkillActivation: activation,
        combatLog: [`${skill.name}: ${activation.summary}`, state.combatLog[0]],
      },
    };
  }

  // C1. STANCE I — SWAP
  if (skill.effect_type === 'STANCE_SWAP') {
    const pRole: RoleSlot =
      input.playerSlotRole ??
      ROLE_SLOTS.find((r) => state.playerSlots[r] !== null) ??
      'WARRIOR';
    const eRole: RoleSlot =
      input.enemySlotRole ??
      ROLE_SLOTS.find((r) => state.opponentSlots[r] !== null) ??
      'WARRIOR';
    const pCard = state.playerSlots[pRole];
    const eCard = state.opponentSlots[eRole];
    if (!pCard || !eCard) {
      return { ok: false, error: 'Select one occupied friendly slot and one occupied enemy slot to swap.', nextDuel: state };
    }
    const nextPlayerSlots: FormationSlots = { ...state.playerSlots, [pRole]: { ...eCard } };
    const nextOppSlots: FormationSlots = { ...state.opponentSlots, [eRole]: { ...pCard } };
    const activation: DuelSkillActivationRecord = {
      id: `skact-${nowMs}-${skill.skill_id}`,
      skillId: skill.skill_id,
      skillName: skill.name,
      effectType: 'STANCE_SWAP',
      iconKey: skill.icon_key,
      plaque: 'SWAP!',
      tone: 'violet',
      targetCardIds: [pCard.id, eCard.id],
      cooldownStartedSec,
      summary: `Swapped ${pCard.name} (${pRole}) ↔ ${eCard.name} (${eRole})`,
      timestamp: nowMs,
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation,
      nextDuel: {
        ...state,
        playerSlots: nextPlayerSlots,
        opponentSlots: nextOppSlots,
        usedSkillIdsDuel: nextUsedDuel,
        usedSkillIdsPhase: nextUsedPhase,
        lastSkillActivation: activation,
        combatLog: [`${skill.name}: ${activation.summary}`, state.combatLog[0]],
      },
    };
  }

  // C2. STANCE II — NERF / DRAIN / DIRECT PLAYER OR CARD HP DAMAGE
  const enemyTargets = pickEnemyTargets();
  const enemyPlayerDmg = Math.max(0, Math.floor(skill.player_hp_damage ?? 0));
  if (enemyTargets.length === 0 && enemyPlayerDmg === 0) {
    return { ok: false, error: 'No enemy card on the board to nerf.', nextDuel: state };
  }
  const enemyTargetIds = new Set(enemyTargets.map((t) => t.id));
  const stat: SkillBoostStat = input.nerfStat ?? skill.stat_type ?? 'DEF';
  const atkRed = Math.max(0, Math.floor(skill.atk_reduce ?? (input.nerfStat === 'ATK' || (!skill.atk_reduce && !skill.def_reduce && !skill.card_damage && stat === 'ATK') ? (skill.reduction_amount ?? 2) : 0)));
  const defRed = Math.max(0, Math.floor(skill.def_reduce ?? (input.nerfStat === 'DEF' || (!skill.atk_reduce && !skill.def_reduce && !skill.card_damage && stat === 'DEF') ? (skill.reduction_amount ?? 2) : 0)));
  const cardDmg = Math.max(0, Math.floor(skill.card_damage ?? (input.nerfStat === 'HP' || (!skill.atk_reduce && !skill.def_reduce && !skill.card_damage && stat === 'HP') ? (skill.reduction_amount ?? 2) : 0)));
  const drainAtk = Math.max(0, Math.floor(skill.drain_atk ?? 0));
  const stealDef = Math.max(0, Math.floor(skill.steal_def ?? 0));
  const recordedBuffs: TempSkillStatBuff[] = [];

  const applyNerf = (c: ArenaCard | null): ArenaCard | null => {
    if (!c || !enemyTargetIds.has(c.id)) return c;
    const totalAtkDrop = atkRed + drainAtk;
    const totalDefDrop = defRed + stealDef;
    const actualAtkDrop = Math.min(Math.max(0, c.atk - 1), totalAtkDrop);
    const actualDefDrop = Math.min(c.def, totalDefDrop);
    const nextHp = cardDmg > 0 ? Math.max(1, c.currentHp - cardDmg) : c.currentHp;
    const actualCardHpDrop = c.currentHp - nextHp;
    if (actualAtkDrop > 0) recordedBuffs.push({ cardId: c.id, side: 'OPPONENT', stat: 'ATK', delta: -actualAtkDrop, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
    if (actualDefDrop > 0) recordedBuffs.push({ cardId: c.id, side: 'OPPONENT', stat: 'DEF', delta: -actualDefDrop, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
    if (actualCardHpDrop > 0) recordedBuffs.push({ cardId: c.id, side: 'OPPONENT', stat: 'HP', delta: -actualCardHpDrop, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
    return {
      ...c,
      atk: Math.max(1, c.atk - actualAtkDrop),
      def: Math.max(0, c.def - actualDefDrop),
      currentHp: nextHp,
    };
  };

  // Optional Drain ATK / Steal DEF transfer to friendly Warrior/Sentinel
  let nextPlayerSlots = { ...state.playerSlots };
  const playerWarrior = nextPlayerSlots.WARRIOR;
  if (drainAtk > 0 && playerWarrior) {
    nextPlayerSlots = { ...nextPlayerSlots, WARRIOR: { ...playerWarrior, atk: playerWarrior.atk + drainAtk } };
    recordedBuffs.push({ cardId: playerWarrior.id, side: 'PLAYER', stat: 'ATK', delta: drainAtk, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
  }
  const playerSentinel = nextPlayerSlots.SENTINEL;
  if (stealDef > 0 && playerSentinel) {
    nextPlayerSlots = { ...nextPlayerSlots, SENTINEL: { ...playerSentinel, def: playerSentinel.def + stealDef } };
    recordedBuffs.push({ cardId: playerSentinel.id, side: 'PLAYER', stat: 'DEF', delta: stealDef, duration: skill.duration, skillId: skill.skill_id, skillName: skill.name });
  }

  const plaqueParts: string[] = [];
  if (atkRed > 0) plaqueParts.push(`-${atkRed} ATK`);
  if (defRed > 0) plaqueParts.push(`-${defRed} DEF`);
  if (cardDmg > 0) plaqueParts.push(`-${cardDmg} Card HP`);
  if (enemyPlayerDmg > 0) plaqueParts.push(`-${enemyPlayerDmg} Player HP`);
  const plaque = plaqueParts.join(' ') || `-${skill.reduction_amount ?? 2} ${stat}`;
  const activation: DuelSkillActivationRecord = {
    id: `skact-${nowMs}-${skill.skill_id}`,
    skillId: skill.skill_id,
    skillName: skill.name,
    effectType: 'STANCE_NERF',
    iconKey: skill.icon_key,
    plaque,
    tone: 'crimson',
    targetCardIds: Array.from(enemyTargetIds),
    cooldownStartedSec,
    summary: `${enemyTargets.map((t) => t.name).join(', ') || 'Enemy'} ${plaque} (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})`,
    timestamp: nowMs,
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
        MAGE: applyNerf(state.opponentSlots.MAGE),
      },
      opponentHp: Math.max(0, state.opponentHp - enemyPlayerDmg),
      usedSkillIdsDuel: nextUsedDuel,
      usedSkillIdsPhase: nextUsedPhase,
      tempStatBuffs: [...(state.tempStatBuffs ?? []), ...recordedBuffs],
      lastSkillActivation: activation,
      combatLog: [`${skill.name}: ${activation.summary}`, state.combatLog[0]],
    },
  };
}


