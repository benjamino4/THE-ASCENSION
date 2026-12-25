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
  artUrl?: string;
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
  baseCoreHp: 15,
  perfectFitWarriorAtk: 1,
  perfectFitSentinelDef: 1,
  perfectFitMageSpecial: 1,
  liquidHpScale: 1,
  awakeningHpThreshold: 3,
  elementsEnabled: true,
};

export type FormationSlots = Record<RoleSlot, ArenaCard | null>;
export type LockedSlotsMap = Record<RoleSlot, boolean>;

export type MatchEndReason =
  | 'HP_ZERO'
  | 'EXHAUSTION'
  | 'DRAW'
  | 'OPPONENT_DISCONNECTED'
  | 'STALEMATE'
  | 'ROUND_CAP'
  | 'FORFEIT';

export type DestroyedCause =
  | 'COMBAT'
  | 'OVERFLOW_MAGE'
  | 'OVERFLOW_PLAYER'
  | 'STALEMATE'
  | 'ROUND_CAP';

export interface DestroyedCardKilledBy {
  attackerInstanceId: string | null;
  attackerCardId: string | null;
  attackerSide: 'PLAYER' | 'OPPONENT' | null;
  attackerSlot: RoleSlot | null;
  targetOpening: RoleSlot;
  incoming: number;
  tacticalPlaques: string[];
  overkill: number;
}

export interface DestroyedCardRecord {
  cardId: string;
  templateId: string;
  serial?: string;
  serialNumber?: number;
  ownerId: 'PLAYER' | 'OPPONENT';
  slotAtDeath: RoleSlot;
  killedBy: DestroyedCardKilledBy;
  turn: number;
  round: number;
  cause: DestroyedCause;
}

export interface SnapshotFrontCard {
  id: string;
  name: string;
  slot: FrontSlotKey;
  baseAtk: number;
  baseDef: number;
  finalAtk: number;
  finalDef: number;
  currentHp: number;
  maxHp: number;
  element?: CardElement;
}

export interface ClashStartSnapshot {
  snapshotUsed: true;
  turn: number;
  round: number;
  frontCards: {
    PLAYER: Record<FrontSlotKey, SnapshotFrontCard | null>;
    OPPONENT: Record<FrontSlotKey, SnapshotFrontCard | null>;
  };
  mageBuffs: {
    PLAYER: {
      active: boolean;
      mageId?: string;
      mageName?: string;
      atkBuffLeft: number;
      atkBuffRight: number;
      defBuffLeft: number;
      defBuffRight: number;
      healAmount: number;
    };
    OPPONENT: {
      active: boolean;
      mageId?: string;
      mageName?: string;
      atkBuffLeft: number;
      atkBuffRight: number;
      defBuffLeft: number;
      defBuffRight: number;
      healAmount: number;
    };
  };
}

export interface MatchEndEvaluation {
  reason: MatchEndReason;
  winnerId: 'PLAYER' | 'OPPONENT' | null;
  isDraw: boolean;
  rawHpComparison?: {
    playerRawHp: number;
    opponentRawHp: number;
    playerDisplayHp: number;
    opponentDisplayHp: number;
    decidedByRawHp: boolean;
  };
}

export interface GraveyardEntry {
  card: ArenaCard;
  role: RoleSlot;
  turnLost: number;
  causeOfDeath: string;
  cause?: DestroyedCause;
  causeCode?: DestroyedCause;
  round?: number;
  turn?: number;
  killedBy?: DestroyedCardKilledBy;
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
  // Fixes 1, 3, 7, 15 additions
  clashStartAt?: number;
  rawHpBefore?: { player: number; opponent: number };
  rawHpAfter?: { player: number; opponent: number };
  displayHp?: { player: number; opponent: number };
  snapshotUsed?: ClashStartSnapshot;
  destroyed?: DestroyedCardRecord[];
  elementEdgeApplied?: boolean;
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
  playerMageMode?: 'BUFF' | 'NERF';
  opponentMageMode?: 'BUFF' | 'NERF';
  playerCarryOverMods?: PalaceCarryOverMods;
  opponentCarryOverMods?: PalaceCarryOverMods;
  playerRoundPenaltyHp?: number;
  opponentRoundPenaltyHp?: number;
  balanceConfigSnapshot?: GlobalGameConfig;
  lastPlacementError?: string | null;
  // Fixes 5, 13, 15, 20 additions
  playerRawHp?: number;
  opponentRawHp?: number;
  consecutiveStalemateRounds?: number;
  matchEndReason?: MatchEndReason;
  endReason?: MatchEndReason;
  matchEnd?: MatchEndEvaluation;
  overdrawnBurnedIds?: string[];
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
    artUrl?: string;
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
    artUrl: raw.artUrl,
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
  // Fix 17: Support cards are strictly forbidden in front slots
  if ((role === 'WARRIOR' || role === 'SENTINEL') && isSupportCard(card)) {
    return { ok: false, reason: 'Front slots: Warriors/Sentinels only' };
  }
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
    playerRawHp: baseCoreHp,
    opponentRawHp: baseCoreHp,
    consecutiveStalemateRounds: 0,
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
    playerMageMode: 'BUFF',
    opponentMageMode: 'BUFF',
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
      // Returning survivor to hand keeps persistent HP & tears while keeping placed card tracked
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

export function selectMageMode(
  state: ColiseumDuelState,
  mode: 'BUFF' | 'NERF',
): ColiseumDuelState {
  return {
    ...state,
    playerMageMode: mode,
    playerMageTarget: 'ALL',
    combatLog: [
      mode === 'NERF'
        ? 'Mage stance set to NERF (debuffs enemy frontline).'
        : 'Mage stance set to BUFF (empowers allied frontline).',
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

  // Fix 17: Assign MAGE first with best Support card; leftover Supports stay in hand
  if (!working.playerSlots.MAGE) {
    const pool = getUnassignedHandCards(working).filter(
      (c) => validatePalaceSlotPlacement(c, 'MAGE', mageSupportOnly).ok,
    );
    const supportCard = [...pool].sort(
      (a, b) => (b.atk + b.def + (b.special === 'Heal' ? 2 : 1)) - (a.atk + a.def + (a.special === 'Heal' ? 2 : 1)) || a.id.localeCompare(b.id),
    )[0];
    if (supportCard) {
      working = assignCardToRole(working, supportCard.id, 'MAGE');
    }
  }

  // Assign FRONT_LEFT (WARRIOR) & FRONT_RIGHT (SENTINEL) strictly from Front-capable cards (never Support)
  if (!working.playerSlots.WARRIOR) {
    const pool = getUnassignedHandCards(working).filter(
      (c) => !isSupportCard(c) && validatePalaceSlotPlacement(c, 'WARRIOR', mageSupportOnly).ok,
    );
    const atkSorted = [...pool].sort((a, b) => {
      const aAtkRole = getPalaceCardRole(a) === 'ATK_MAJOR' ? 10 : 2;
      const bAtkRole = getPalaceCardRole(b) === 'ATK_MAJOR' ? 10 : 2;
      return (bAtkRole + b.atk + b.def) - (aAtkRole + a.atk + a.def) || b.atk - a.atk || a.id.localeCompare(b.id);
    });
    if (atkSorted[0]) working = assignCardToRole(working, atkSorted[0].id, 'WARRIOR');
  }
  if (!working.playerSlots.SENTINEL) {
    const pool = getUnassignedHandCards(working).filter(
      (c) => !isSupportCard(c) && validatePalaceSlotPlacement(c, 'SENTINEL', mageSupportOnly).ok,
    );
    const defSorted = [...pool].sort((a, b) => {
      const aDefRole = getPalaceCardRole(a) === 'DEF_MAJOR' ? 10 : 2;
      const bDefRole = getPalaceCardRole(b) === 'DEF_MAJOR' ? 10 : 2;
      return (bDefRole + b.def + b.atk) - (aDefRole + a.def + a.atk) || b.def - a.def || a.id.localeCompare(b.id);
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
  const sourcePool = alivePool;
  const offset = sourcePool.length > 0 ? (state.turn - 1) % sourcePool.length : 0;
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
      const nonSup = rotated.find((c) => !used.has(c.id) && validatePalaceSlotPlacement(c, 'MAGE', false).ok) ?? null;
      if (nonSup) used.add(nonSup.id);
      return nonSup;
    }
    const preferredRole = role === 'WARRIOR' ? 'ATK_MAJOR' : 'DEF_MAJOR';
    const exact = rotated.find((c) => !used.has(c.id) && !isSupportCard(c) && getPalaceCardRole(c) === preferredRole);
    const frontAlt = rotated.find((c) => !used.has(c.id) && !isSupportCard(c));
    const picked = exact ?? frontAlt ?? null;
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
    ? Math.max(0, Math.floor(card.def * 0.8))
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
  clashStartAt?: number;
}

type FrontSlotKey = 'WARRIOR' | 'SENTINEL';
const FRONT_SLOTS_LEFT_FIRST: FrontSlotKey[] = ['WARRIOR', 'SENTINEL'];

function resolveFrontSlotTargets(
  form: FormationSlots,
  pairing: PairingDeclaration,
  explicitTargets?: Partial<Record<FrontSlotKey, FrontSlotKey>>,
): Record<FrontSlotKey, FrontSlotKey | null> {
  const hasLeft = Boolean(form.WARRIOR && !form.WARRIOR.defeated && form.WARRIOR.currentHp > 0);
  const hasRight = Boolean(form.SENTINEL && !form.SENTINEL.defeated && form.SENTINEL.currentHp > 0);
  const pickDefault = (slot: FrontSlotKey): FrontSlotKey | null => {
    if (slot === 'WARRIOR' && !hasLeft) return null;
    if (slot === 'SENTINEL' && !hasRight) return null;
    if (explicitTargets?.[slot]) return explicitTargets[slot]!;
    if (pairing === 'SINGLE_LEFT') return 'WARRIOR';
    if (pairing === 'SINGLE_RIGHT') return 'SENTINEL';
    if (pairing === 'SWAPPED') return slot === 'WARRIOR' ? 'SENTINEL' : 'WARRIOR';
    return slot;
  };
  return {
    WARRIOR: pickDefault('WARRIOR'),
    SENTINEL: pickDefault('SENTINEL'),
  };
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

  const cfg: GlobalGameConfig = {
    ...DEFAULT_GAME_CONFIG,
    ...(state.balanceConfigSnapshot ?? {}),
    ...(state.elementsEnabled !== undefined ? { elementsEnabled: state.elementsEnabled } : {}),
    ...(state.practiceBotDifficulty !== undefined ? { practiceBotDifficulty: state.practiceBotDifficulty } : {}),
  };

  const pForm = state.pendingPlayerFormation;
  const oForm = state.pendingOpponentFormation;
  const registry = opts?.effectRegistry ?? state.effectRegistry;
  const scenarioMod = state.fromScenario ? opts?.activeScenario ?? null : null;

  const pPairing: PairingDeclaration = state.playerPairing ?? (cfg.defaultPairing === 'SWAPPED' ? 'SWAPPED' : 'ALIGNED');
  const oPairing: PairingDeclaration = state.opponentPairing ?? (cfg.defaultPairing === 'SWAPPED' ? 'SWAPPED' : 'ALIGNED');

  const escalationActive = false; // No turn escalation overrides in deterministic Palace math
  const awakenThresh = state.awakeningHpThreshold ?? DEFAULT_ARENA_BALANCE_CONFIG.awakeningHpThreshold ?? 3;
  const playerAwakened = state.playerHp <= awakenThresh;
  const opponentAwakened = state.opponentHp <= awakenThresh;

  let nextPShadowFitUsed = Boolean(state.playerShadowPerfectFitUsed);
  let nextOShadowFitUsed = Boolean(state.opponentShadowPerfectFitUsed);
  if (pForm.WARRIOR?.rarity === 'SHADOW' || pForm.SENTINEL?.rarity === 'SHADOW' || pForm.MAGE?.rarity === 'SHADOW') {
    nextPShadowFitUsed = true;
  }
  if (oForm.WARRIOR?.rarity === 'SHADOW' || oForm.SENTINEL?.rarity === 'SHADOW' || oForm.MAGE?.rarity === 'SHADOW') {
    nextOShadowFitUsed = true;
  }

  // 1) MAGE / SUPPORT PHASE FIRST (applies before damage; persists for this clash even if Mage dies)
  const pMage = pForm.MAGE;
  const oMage = oForm.MAGE;
  const pMageTarget = state.playerMageTarget ?? 'ALL';
  const oMageTarget = state.opponentMageTarget ?? 'ALL';

  const pAtkBuffSlot: Record<FrontSlotKey, number> = { WARRIOR: 0, SENTINEL: 0 };
  const oAtkBuffSlot: Record<FrontSlotKey, number> = { WARRIOR: 0, SENTINEL: 0 };
  const pDefBuffSlot: Record<FrontSlotKey, number> = { WARRIOR: 0, SENTINEL: 0 };
  const oDefBuffSlot: Record<FrontSlotKey, number> = { WARRIOR: 0, SENTINEL: 0 };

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

  const triggeredEffects: TriggeredEffectBadge[] = [];

  const applyToTargetFront = (
    map: Record<FrontSlotKey, number>,
    target: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL',
    amount: number,
  ) => {
    if (target === 'FRONT_LEFT' || target === 'ALL') map.WARRIOR += amount;
    if (target === 'FRONT_RIGHT' || target === 'ALL') map.SENTINEL += amount;
  };

  // Fix 3: BUFF_SNAPSHOT phase — activate living Mage buffs & registry effects, cap per stat at maxBuffPerStatPerClash
  const maxBuffCap = Math.max(1, cfg.maxBuffPerStatPerClash ?? 4);
  const clampBuff = (v: number): number => Math.max(-maxBuffCap, Math.min(maxBuffCap, v));

  if (pMage && pMage.currentHp > 0 && !pMage.defeated && cardHasActiveEffect(pMage) && (cfg.mageSupportOnly === false || isSupportCard(pMage))) {
    const pMageMode = state.playerMageMode ?? 'BUFF';
    const tgtLabel = pMageTarget === 'ALL' ? 'Front Line' : pMageTarget === 'FRONT_LEFT' ? 'Front-Left' : 'Front-Right';
    if (pMageMode === 'NERF') {
      if (pMage.special === 'Steal') {
        applyToTargetFront(oAtkBuffSlot, 'ALL', -1);
        applyToTargetFront(oDefBuffSlot, 'ALL', -2);
        triggeredEffects.push({
          side: 'PLAYER',
          badge: 'NERF',
          text: `${pMage.name}: -1 ATK / -2 ARM on enemy frontline`,
          tone: 'violet',
        });
      } else if (pMage.special === 'Heal') {
        applyToTargetFront(oAtkBuffSlot, 'ALL', -1);
        applyToTargetFront(oDefBuffSlot, 'ALL', -1);
        pHeal += 1;
        triggeredEffects.push({
          side: 'PLAYER',
          badge: 'NERF',
          text: `${pMage.name}: -1 ATK / -1 ARM enemy & +1 Palace HP`,
          tone: 'violet',
        });
      } else {
        applyToTargetFront(oAtkBuffSlot, 'ALL', -2);
        triggeredEffects.push({
          side: 'PLAYER',
          badge: 'NERF',
          text: `${pMage.name}: -2 ATK debuff on enemy frontline`,
          tone: 'violet',
        });
      }
    } else if (pMage.special === 'Heal') {
      pHeal += Math.min(maxBuffCap, 2);
      const cHeal = Math.min(maxBuffCap, 2);
      if (pMageTarget === 'FRONT_LEFT') pCardHealLeft += cHeal;
      else if (pMageTarget === 'FRONT_RIGHT') pCardHealRight += cHeal;
      else {
        pCardHealLeft += cHeal;
        pCardHealRight += cHeal;
      }
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'HEAL',
        text: `${pMage.name}: +2 Player HP & +2 Card HP (${tgtLabel})`,
        tone: 'emerald',
      });
    } else if (pMage.special === 'Drain') {
      applyToTargetFront(pAtkBuffSlot, pMageTarget, 1);
      applyToTargetFront(oAtkBuffSlot, 'ALL', -1);
      pHeal += 1;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'DRAIN',
        text: `${pMage.name}: +1 ATK (${tgtLabel}), -1 enemy ATK, +1 Player HP`,
        tone: 'violet',
      });
    } else if (pMage.special === 'Steal') {
      enemyGuardStolen = true;
      applyToTargetFront(pAtkBuffSlot, pMageTarget, 1);
      applyToTargetFront(pDefBuffSlot, pMageTarget, 1);
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'STEAL',
        text: `${pMage.name}: Stole Ward (+1 ATK / +1 DEF to ${tgtLabel})`,
        tone: 'amber',
      });
    } else {
      pWarriorEmpowered = true;
      applyToTargetFront(pAtkBuffSlot, pMageTarget, 2);
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'EMPOWER',
        text: `${pMage.name}: +2 ATK surge (${tgtLabel})`,
        tone: 'crimson',
      });
    }
  }

  if (oMage && oMage.currentHp > 0 && !oMage.defeated && cardHasActiveEffect(oMage) && (cfg.mageSupportOnly === false || isSupportCard(oMage))) {
    const tgtLabel = oMageTarget === 'ALL' ? 'Front Line' : oMageTarget === 'FRONT_LEFT' ? 'Front-Left' : 'Front-Right';
    if (oMage.special === 'Heal') {
      oHeal += Math.min(maxBuffCap, 2);
      const cHeal = Math.min(maxBuffCap, 2);
      if (oMageTarget === 'FRONT_LEFT') oCardHealLeft += cHeal;
      else if (oMageTarget === 'FRONT_RIGHT') oCardHealRight += cHeal;
      else {
        oCardHealLeft += cHeal;
        oCardHealRight += cHeal;
      }
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE HEAL',
        text: `${oMage.name}: +2 Foe HP & +2 Card HP (${tgtLabel})`,
        tone: 'emerald',
      });
    } else if (oMage.special === 'Drain') {
      applyToTargetFront(oAtkBuffSlot, oMageTarget, 1);
      applyToTargetFront(pAtkBuffSlot, 'ALL', -1);
      oHeal += 1;
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE DRAIN',
        text: `${oMage.name}: +1 ATK (${tgtLabel}), -1 Player ATK, +1 Foe HP`,
        tone: 'violet',
      });
    } else if (oMage.special === 'Steal') {
      playerGuardStolen = true;
      applyToTargetFront(oAtkBuffSlot, oMageTarget, 1);
      applyToTargetFront(oDefBuffSlot, oMageTarget, 1);
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE STEAL',
        text: `${oMage.name}: Stole Ward (+1 ATK / +1 DEF to ${tgtLabel})`,
        tone: 'amber',
      });
    } else {
      oWarriorEmpowered = true;
      applyToTargetFront(oAtkBuffSlot, oMageTarget, 2);
      triggeredEffects.push({
        side: 'OPPONENT',
        badge: 'FOE EMPOWER',
        text: `${oMage.name}: +2 ATK surge (${tgtLabel})`,
        tone: 'crimson',
      });
    }
  }

  // Carry-over mods from previous round (Guard Hold +DEF & Anti-Stalemate DEF -1 decay)
  const pCarry = state.playerCarryOverMods ?? { atkBuffs: {}, defBuffs: {}, defDecay: {} };
  const oCarry = state.opponentCarryOverMods ?? { atkBuffs: {}, defBuffs: {}, defDecay: {} };
  for (const fs of FRONT_SLOTS_LEFT_FIRST) {
    if (pCarry.atkBuffs[fs]) pAtkBuffSlot[fs] += pCarry.atkBuffs[fs]!;
    if (pCarry.defBuffs[fs]) pDefBuffSlot[fs] += pCarry.defBuffs[fs]!;
    if (pCarry.defDecay[fs]) pDefBuffSlot[fs] -= pCarry.defDecay[fs]!;
    if (oCarry.atkBuffs[fs]) oAtkBuffSlot[fs] += oCarry.atkBuffs[fs]!;
    if (oCarry.defBuffs[fs]) oDefBuffSlot[fs] += oCarry.defBuffs[fs]!;
    if (oCarry.defDecay[fs]) oDefBuffSlot[fs] -= oCarry.defDecay[fs]!;
  }

  // Dynamic Effect Registry & Active Scenario Modifiers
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
    if (scenarioMod.warriorAtkDelta) pAtkBuffSlot.WARRIOR += scenarioMod.warriorAtkDelta;
    if (scenarioMod.sentinelDefDelta) pDefBuffSlot.SENTINEL += scenarioMod.sentinelDefDelta;
    if (scenarioMod.mageBoostMultiplier && scenarioMod.mageBoostMultiplier > 1) {
      const mult = Math.min(2, scenarioMod.mageBoostMultiplier);
      pAtkBuffSlot.WARRIOR = Math.round(pAtkBuffSlot.WARRIOR * mult);
      pDefBuffSlot.SENTINEL = Math.round(pDefBuffSlot.SENTINEL * mult);
      pHeal = Math.round(pHeal * mult);
    }
    if (
      scenarioMod.shadowEscalationDelta &&
      [pForm.WARRIOR, pForm.SENTINEL, pForm.MAGE].some((c) => c?.rarity === 'SHADOW')
    ) {
      applyToTargetFront(pAtkBuffSlot, 'ALL', scenarioMod.shadowEscalationDelta);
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
        if (role !== 'MAGE') pOnDeathAtkShard += shard;
      } else {
        oppOnDeathEffects.push({ role, cardName: card.name, effName, shard, coreHeal: deathHeal });
        if (role !== 'MAGE') oOnDeathAtkShard += shard;
      }
      return;
    }

    if (phase !== 'PHASE_1_AUTO_CLASH' && phase !== 'PHASE_2_FLEX' && phase !== 'POST_CLASH') {
      return;
    }

    const ownAtk = side === 'PLAYER' ? pAtkBuffSlot : oAtkBuffSlot;
    const enemyAtk = side === 'PLAYER' ? oAtkBuffSlot : pAtkBuffSlot;
    const ownDef = side === 'PLAYER' ? pDefBuffSlot : oDefBuffSlot;
    const enemyDef = side === 'PLAYER' ? oDefBuffSlot : pDefBuffSlot;
    const tgtFront: FrontSlotKey | null =
      target === 'SELF_WARRIOR' ? 'WARRIOR' : target === 'SELF_SENTINEL' ? 'SENTINEL' : null;

    if (p.atkBoost) {
      if (target === 'ENEMY') applyToTargetFront(enemyAtk, 'ALL', p.atkBoost);
      else if (target === 'BOTH') {
        applyToTargetFront(ownAtk, 'ALL', p.atkBoost);
        applyToTargetFront(enemyAtk, 'ALL', p.atkBoost);
      } else if (tgtFront) ownAtk[tgtFront] += p.atkBoost;
      else applyToTargetFront(ownAtk, 'ALL', p.atkBoost);
    }
    if (p.atkReduce) {
      if (target === 'BOTH') {
        applyToTargetFront(ownAtk, 'ALL', -p.atkReduce);
        applyToTargetFront(enemyAtk, 'ALL', -p.atkReduce);
      } else applyToTargetFront(enemyAtk, 'ALL', -p.atkReduce);
    }
    if (p.defBoost) {
      if (target === 'ENEMY') applyToTargetFront(enemyDef, 'ALL', p.defBoost);
      else if (target === 'BOTH') {
        applyToTargetFront(ownDef, 'ALL', p.defBoost);
        applyToTargetFront(enemyDef, 'ALL', p.defBoost);
      } else if (tgtFront) ownDef[tgtFront] += p.defBoost;
      else applyToTargetFront(ownDef, 'ALL', p.defBoost);
    }
    if (p.defReduce) {
      if (target === 'BOTH') {
        applyToTargetFront(ownDef, 'ALL', -p.defReduce);
        applyToTargetFront(enemyDef, 'ALL', -p.defReduce);
      } else applyToTargetFront(enemyDef, 'ALL', -p.defReduce);
    }
    if (p.shield) {
      if (tgtFront) ownDef[tgtFront] += p.shield;
      else applyToTargetFront(ownDef, 'ALL', p.shield);
      if (side === 'PLAYER') pShieldGrant += p.shield;
      else oShieldGrant += p.shield;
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
      applyToTargetFront(ownAtk, 'ALL', p.hpDrain);
      applyToTargetFront(enemyAtk, 'ALL', -p.hpDrain);
      if (side === 'PLAYER') pHeal += Math.min(2, p.hpDrain);
      else oHeal += Math.min(2, p.hpDrain);
    }
    if (p.stealDef) {
      applyToTargetFront(enemyDef, 'ALL', -p.stealDef);
      applyToTargetFront(ownDef, 'ALL', p.stealDef);
    }
    if (p.exposeDef) {
      applyToTargetFront(enemyDef, 'ALL', -p.exposeDef);
    }
    if (p.chainBonus && state.turn >= 2) {
      applyToTargetFront(ownAtk, 'ALL', p.chainBonus);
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

  // Mythic Penalties (explicit drawback)
  for (const fs of FRONT_SLOTS_LEFT_FIRST) {
    const pc = pForm[fs];
    if (pc && (pc.rarity === 'MYTHIC' || pc.rarity === 'EPIC')) {
      const pen = pc.mythicPenalty ?? 'Recoil -1 Core';
      if (pen.includes('Expose')) pDefBuffSlot[fs] -= 1;
      else pMythicRecoil += 1;
      triggeredEffects.push({ side: 'PLAYER', badge: 'MYTHIC TOLL', text: `${pc.name}: ${pen}`, tone: 'amber' });
    }
    const oc = oForm[fs];
    if (oc && (oc.rarity === 'MYTHIC' || oc.rarity === 'EPIC')) {
      const pen = oc.mythicPenalty ?? 'Recoil -1 Core';
      if (pen.includes('Expose')) oDefBuffSlot[fs] -= 1;
      else oMythicRecoil += 1;
      triggeredEffects.push({ side: 'OPPONENT', badge: 'FOE TOLL', text: `${oc.name}: ${pen}`, tone: 'amber' });
    }
  }
  if (pMage && (pMage.rarity === 'MYTHIC' || pMage.rarity === 'EPIC')) {
    const pen = pMage.mythicPenalty ?? 'Recoil -1 Core';
    if (pen.includes('Expose')) applyToTargetFront(pDefBuffSlot, 'ALL', -1);
    else pMythicRecoil += 1;
    triggeredEffects.push({ side: 'PLAYER', badge: 'MYTHIC TOLL', text: `${pMage.name}: ${pen}`, tone: 'amber' });
  }
  if (oMage && (oMage.rarity === 'MYTHIC' || oMage.rarity === 'EPIC')) {
    const pen = oMage.mythicPenalty ?? 'Recoil -1 Core';
    if (pen.includes('Expose')) applyToTargetFront(oDefBuffSlot, 'ALL', -1);
    else oMythicRecoil += 1;
    triggeredEffects.push({ side: 'OPPONENT', badge: 'FOE TOLL', text: `${oMage.name}: ${pen}`, tone: 'amber' });
  }

  // Apply Steal / Ward negation & Player Shield ward
  if (!playerGuardStolen && state.playerShield > 0) {
    applyToTargetFront(pDefBuffSlot, 'ALL', state.playerShield);
  }
  if (!enemyGuardStolen && state.opponentShield > 0) {
    applyToTargetFront(oDefBuffSlot, 'ALL', state.opponentShield);
  }

  // Fix 3: Enforce hard buff cap per stat per card per clash (maxBuffPerStatPerClash, default +4)
  for (const fs of FRONT_SLOTS_LEFT_FIRST) {
    pAtkBuffSlot[fs] = clampBuff(pAtkBuffSlot[fs]);
    oAtkBuffSlot[fs] = clampBuff(oAtkBuffSlot[fs]);
    pDefBuffSlot[fs] = clampBuff(pDefBuffSlot[fs]);
    oDefBuffSlot[fs] = clampBuff(oDefBuffSlot[fs]);
  }
  pHeal = Math.min(maxBuffCap, Math.max(0, pHeal));
  oHeal = Math.min(maxBuffCap, Math.max(0, oHeal));

  // Pre-clash healed Card HP before freezing CLASH_START_SNAPSHOT
  const healPreCard = (card: ArenaCard | null, healDelta: number): ArenaCard | null => {
    if (!card) return null;
    if (healDelta === 0) return { ...card };
    const boundedDelta = healDelta > 0 ? Math.min(maxBuffCap, healDelta) : healDelta;
    const nextHp = Math.max(0, Math.min(card.maxHp, card.currentHp + boundedDelta));
    return { ...card, currentHp: nextHp };
  };

  const prePCard: FormationSlots = {
    WARRIOR: healPreCard(pForm.WARRIOR, pCardHealLeft + pCardHealAll + pCustomCardHeal - pCustomCardDamage),
    SENTINEL: healPreCard(pForm.SENTINEL, pCardHealRight + pCardHealAll + pCustomCardHeal - pCustomCardDamage),
    MAGE: healPreCard(pMage, pCustomCardHeal - pCustomCardDamage),
  };
  const preOCard: FormationSlots = {
    WARRIOR: healPreCard(oForm.WARRIOR, oCardHealLeft + oCardHealAll + oCustomCardHeal - oCustomCardDamage),
    SENTINEL: healPreCard(oForm.SENTINEL, oCardHealRight + oCardHealAll + oCustomCardHeal - oCustomCardDamage),
    MAGE: healPreCard(oMage, oCustomCardHeal - oCustomCardDamage),
  };

  // Pre-clash buffed stats snapshot per front opening
  const computePreSlotStats = (
    card: ArenaCard | null,
    atkDelta: number,
    defDelta: number,
  ): { atkMods: ClashStatModifier[]; defMods: ClashStatModifier[]; finalAtk: number; finalDef: number } => {
    if (!card) return { atkMods: [], defMods: [], finalAtk: 0, finalDef: 0 };
    const frozenAtk = card.penaltyTag ? getEffectiveCardAtk(card) - card.atk : 0;
    const frozenDef = card.penaltyTag ? getEffectiveCardDef(card) - card.def : 0;
    const atkMods: ClashStatModifier[] = [
      ...(frozenAtk !== 0 ? [{ label: 'Frozen', delta: frozenAtk }] : []),
      ...(atkDelta !== 0 ? [{ label: atkDelta > 0 ? 'Mage/Skill' : 'Drain', delta: atkDelta }] : []),
    ];
    const defMods: ClashStatModifier[] = [
      ...(frozenDef !== 0 ? [{ label: 'Frozen', delta: frozenDef }] : []),
      ...(defDelta !== 0 ? [{ label: defDelta > 0 ? 'Mage/Guard' : 'Decay/Toll', delta: defDelta }] : []),
    ];
    return {
      atkMods,
      defMods,
      finalAtk: Math.max(0, card.atk + atkMods.reduce((s, m) => s + m.delta, 0)),
      finalDef: Math.max(0, card.def + defMods.reduce((s, m) => s + m.delta, 0)),
    };
  };

  const pStats: Record<FrontSlotKey, ReturnType<typeof computePreSlotStats>> = {
    WARRIOR: computePreSlotStats(prePCard.WARRIOR, pAtkBuffSlot.WARRIOR, pDefBuffSlot.WARRIOR),
    SENTINEL: computePreSlotStats(prePCard.SENTINEL, pAtkBuffSlot.SENTINEL, pDefBuffSlot.SENTINEL),
  };
  const oStats: Record<FrontSlotKey, ReturnType<typeof computePreSlotStats>> = {
    WARRIOR: computePreSlotStats(preOCard.WARRIOR, oAtkBuffSlot.WARRIOR, oDefBuffSlot.WARRIOR),
    SENTINEL: computePreSlotStats(preOCard.SENTINEL, oAtkBuffSlot.SENTINEL, oDefBuffSlot.SENTINEL),
  };

  const toSnapshotFrontCard = (
    card: ArenaCard | null,
    slot: FrontSlotKey,
    st: { finalAtk: number; finalDef: number },
  ): SnapshotFrontCard | null => {
    if (!card || card.defeated || card.currentHp <= 0) return null;
    return {
      id: card.id,
      name: card.name,
      slot,
      baseAtk: card.atk,
      baseDef: card.def,
      finalAtk: st.finalAtk,
      finalDef: st.finalDef,
      currentHp: card.currentHp,
      maxHp: card.maxHp,
      element: getCardElement(card),
    };
  };

  // Fix 1: CLASH_START_SNAPSHOT frozen post-buff, pre-damage
  const snapshotUsed: ClashStartSnapshot = {
    snapshotUsed: true,
    turn: state.turn,
    round: state.turn,
    frontCards: {
      PLAYER: {
        WARRIOR: toSnapshotFrontCard(prePCard.WARRIOR, 'WARRIOR', pStats.WARRIOR),
        SENTINEL: toSnapshotFrontCard(prePCard.SENTINEL, 'SENTINEL', pStats.SENTINEL),
      },
      OPPONENT: {
        WARRIOR: toSnapshotFrontCard(preOCard.WARRIOR, 'WARRIOR', oStats.WARRIOR),
        SENTINEL: toSnapshotFrontCard(preOCard.SENTINEL, 'SENTINEL', oStats.SENTINEL),
      },
    },
    mageBuffs: {
      PLAYER: {
        active: Boolean(pMage && pMage.currentHp > 0 && !pMage.defeated),
        mageId: pMage?.id,
        mageName: pMage?.name,
        atkBuffLeft: pAtkBuffSlot.WARRIOR,
        atkBuffRight: pAtkBuffSlot.SENTINEL,
        defBuffLeft: pDefBuffSlot.WARRIOR,
        defBuffRight: pDefBuffSlot.SENTINEL,
        healAmount: pHeal,
      },
      OPPONENT: {
        active: Boolean(oMage && oMage.currentHp > 0 && !oMage.defeated),
        mageId: oMage?.id,
        mageName: oMage?.name,
        atkBuffLeft: oAtkBuffSlot.WARRIOR,
        atkBuffRight: oAtkBuffSlot.SENTINEL,
        defBuffLeft: oDefBuffSlot.WARRIOR,
        defBuffRight: oDefBuffSlot.SENTINEL,
        healAmount: oHeal,
      },
    },
  };

  // Fix 15: Track both displayHp (clamped >= 0) and rawHp (can go negative for mutual-0 tiebreaks)
  const rawHpBefore = {
    player: Math.min(state.playerMaxHp, (state.playerRawHp ?? state.playerHp) + pHeal - pMythicRecoil),
    opponent: Math.min(state.opponentMaxHp, (state.opponentRawHp ?? state.opponentHp) + oHeal - oMythicRecoil),
  };
  const remRawPlayerHp: Record<'PLAYER' | 'OPPONENT', number> = {
    PLAYER: rawHpBefore.player,
    OPPONENT: rawHpBefore.opponent,
  };
  const remPlayerHp: Record<'PLAYER' | 'OPPONENT', number> = {
    PLAYER: Math.max(0, remRawPlayerHp.PLAYER),
    OPPONENT: Math.max(0, remRawPlayerHp.OPPONENT),
  };
  const remFrontHp: Record<'PLAYER' | 'OPPONENT', Record<FrontSlotKey, number>> = {
    PLAYER: {
      WARRIOR: prePCard.WARRIOR && !prePCard.WARRIOR.defeated ? Math.max(0, prePCard.WARRIOR.currentHp) : 0,
      SENTINEL: prePCard.SENTINEL && !prePCard.SENTINEL.defeated ? Math.max(0, prePCard.SENTINEL.currentHp) : 0,
    },
    OPPONENT: {
      WARRIOR: preOCard.WARRIOR && !preOCard.WARRIOR.defeated ? Math.max(0, preOCard.WARRIOR.currentHp) : 0,
      SENTINEL: preOCard.SENTINEL && !preOCard.SENTINEL.defeated ? Math.max(0, preOCard.SENTINEL.currentHp) : 0,
    },
  };
  const mageHpStart: Record<'PLAYER' | 'OPPONENT', number> = {
    PLAYER: prePCard.MAGE && !prePCard.MAGE.defeated ? Math.max(0, prePCard.MAGE.currentHp) : 0,
    OPPONENT: preOCard.MAGE && !preOCard.MAGE.defeated ? Math.max(0, preOCard.MAGE.currentHp) : 0,
  };
  const remMageHp: Record<'PLAYER' | 'OPPONENT', number> = {
    PLAYER: mageHpStart.PLAYER,
    OPPONENT: mageHpStart.OPPONENT,
  };

  // Fix 2: SIMULTANEOUS SNAPSHOT COMPUTATION + DETERMINISTIC APPLICATION ORDER (P1 Left, P1 Right, P2 Left, P2 Right)
  const attackOrder: FrontSlotKey[] = FRONT_SLOTS_LEFT_FIRST;
  const pTargets = resolveFrontSlotTargets(prePCard, pPairing, state.playerFrontTargets);
  const oTargets = resolveFrontSlotTargets(preOCard, oPairing, state.opponentFrontTargets);

  const attacks: PalaceAttackBreakdown[] = [];
  const allBonusPlaques: TacticalBonusPlaque[] = [];
  const overflowChains: PalaceOverflowChain[] = [];
  let anyElementEdgeApplied = false;

  const nextCarryOver: { player: PalaceCarryOverMods; opponent: PalaceCarryOverMods } = {
    player: {
      atkBuffs: {},
      defBuffs: {},
      defDecay: {
        ...(state.playerSlotsLocked.WARRIOR && pCarry.defDecay.WARRIOR ? { WARRIOR: pCarry.defDecay.WARRIOR } : {}),
        ...(state.playerSlotsLocked.SENTINEL && pCarry.defDecay.SENTINEL ? { SENTINEL: pCarry.defDecay.SENTINEL } : {}),
      },
    },
    opponent: {
      atkBuffs: {},
      defBuffs: {},
      defDecay: {
        ...(state.opponentSlotsLocked.WARRIOR && oCarry.defDecay.WARRIOR ? { WARRIOR: oCarry.defDecay.WARRIOR } : {}),
        ...(state.opponentSlotsLocked.SENTINEL && oCarry.defDecay.SENTINEL ? { SENTINEL: oCarry.defDecay.SENTINEL } : {}),
      },
    },
  };

  const elementsOn = cfg.elementsEnabled !== false;
  const totalBonusCap = Math.max(0, cfg.totalTacticalBonusCap ?? 3);

  interface ComputedAttackStep {
    attSide: 'PLAYER' | 'OPPONENT';
    defSide: 'PLAYER' | 'OPPONENT';
    attCard: ArenaCard;
    attSlot: FrontSlotKey;
    targetSlot: FrontSlotKey;
    defCard: ArenaCard | null;
    defAliveAtStart: boolean;
    defRole: PalaceRole | null;
    attPre: ReturnType<typeof computePreSlotStats>;
    defPre: ReturnType<typeof computePreSlotStats>;
    attRole: PalaceRole;
    targetWasEmpty: boolean;
    effectiveFinalAtk: number;
    finalDef: number;
    effectiveDef: number;
    pierceIgnoredDef: number;
    baseDamage: number;
    bonusPlaques: TacticalBonusPlaque[];
    uncappedBonusDamage: number;
    appliedBonusDamage: number;
    antiStalemateChipApplied: boolean;
    totalAttackDamage: number;
    attEl?: CardElement;
    defEl?: CardElement;
    appliedElAdvantage: number;
    duelistEdgeTriggered: boolean;
  }

  // Phase 1: Compute ALL attack damage values strictly from CLASH_START_SNAPSHOT (Fix 1)
  const computedSteps: ComputedAttackStep[] = [];
  for (const attSide of ['PLAYER', 'OPPONENT'] as const) {
    const defSide: 'PLAYER' | 'OPPONENT' = attSide === 'PLAYER' ? 'OPPONENT' : 'PLAYER';
    const attForm = attSide === 'PLAYER' ? prePCard : preOCard;
    const defForm = defSide === 'PLAYER' ? prePCard : preOCard;
    const attStatsMap = attSide === 'PLAYER' ? pStats : oStats;
    const defStatsMap = defSide === 'PLAYER' ? pStats : oStats;
    const targetsMap = attSide === 'PLAYER' ? pTargets : oTargets;
    const customPiercePct = attSide === 'PLAYER' ? pCustomPiercePct : oCustomPiercePct;
    const targetHitCount: Record<FrontSlotKey, number> = { WARRIOR: 0, SENTINEL: 0 };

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

      const baseFinalAtk = attPre.finalAtk;
      const finalDef = defAliveAtStart ? defPre.finalDef : 0;
      const isPierce = Boolean((cardHasActiveEffect(attCard) && attCard.special === 'Pierce') || customPiercePct !== null);
      const keepRatio = customPiercePct !== null ? Math.max(0.25, 1 - customPiercePct / 100) : 0.4;
      const effectiveDef = defAliveAtStart ? (isPierce ? Math.floor(finalDef * keepRatio) : finalDef) : 0;
      const pierceIgnoredDef = defAliveAtStart ? finalDef - effectiveDef : 0;

      const attEl = getCardElement(attCard);
      const defEl = defAliveAtStart && defCard ? getCardElement(defCard) : undefined;
      const edgeConfigBonus = Math.max(0, cfg.elementEdgeBonus ?? cfg.elementEdgeValue ?? 1);
      const elAdvantage = elementsOn && attEl && defEl ? getElementAdvantageEdge(attEl, defEl, edgeConfigBonus) : 0;

      const bonusPlaques: TacticalBonusPlaque[] = [];
      let bonusBudgetRemaining = totalBonusCap;
      let uncappedBonusDamage = 0;
      let appliedBonusDamage = 0;
      let appliedEdgeToAtk = 0;

      // Fix 16: Element Edge adds to FinalATK BEFORE max(0, FinalATK - EffectiveDEF), within totalBonusCap
      if (cfg.elementEdgeEnabled !== false && elementsOn && elAdvantage > 0) {
        const cap = Math.max(0, Math.min(cfg.elementEdgeCap ?? edgeConfigBonus, edgeConfigBonus));
        if (cap > 0) {
          uncappedBonusDamage += cap;
          appliedEdgeToAtk = Math.min(cap, bonusBudgetRemaining);
          bonusBudgetRemaining = Math.max(0, bonusBudgetRemaining - appliedEdgeToAtk);
          appliedBonusDamage += appliedEdgeToAtk;
          if (appliedEdgeToAtk > 0) anyElementEdgeApplied = true;
          const plaque: TacticalBonusPlaque = {
            code: 'ELEMENT_EDGE',
            label: appliedEdgeToAtk < cap ? `ELEMENT EDGE +${cap} (cap +${appliedEdgeToAtk})` : `ELEMENT EDGE +${appliedEdgeToAtk}`,
            delta: cap,
            cappedDelta: appliedEdgeToAtk,
            targetStat: 'ATK',
            attackerSlot: attSlot,
            defenderSlot: targetSlot,
            side: attSide,
          };
          bonusPlaques.push(plaque);
          allBonusPlaques.push(plaque);
        }
      }

      const effectiveFinalAtk = baseFinalAtk + appliedEdgeToAtk;
      let baseDamage = defAliveAtStart ? Math.max(0, effectiveFinalAtk - effectiveDef) : effectiveFinalAtk;
      let antiStalemateChipApplied = false;

      const pushCappedBonus = (
        code: TacticalBonusCode,
        label: string,
        rawVal: number,
        capVal: number,
      ): number => {
        const clamped = Math.max(0, Math.min(capVal, rawVal));
        if (clamped <= 0) return 0;
        uncappedBonusDamage += clamped;
        const applied = Math.min(clamped, bonusBudgetRemaining);
        bonusBudgetRemaining = Math.max(0, bonusBudgetRemaining - applied);
        appliedBonusDamage += applied;
        const plaque: TacticalBonusPlaque = {
          code,
          label: applied < clamped ? `${label} (cap +${applied})` : label,
          delta: clamped,
          cappedDelta: applied,
          targetStat: 'DMG',
          attackerSlot: attSlot,
          defenderSlot: targetSlot,
          side: attSide,
        };
        bonusPlaques.push(plaque);
        allBonusPlaques.push(plaque);
        return applied;
      };

      // Anti-Stalemate Chip 1: ATK-major vs DEF when ATK < DEF -> minimum chip 1 if ATK >= floor(DEF/2)
      if (
        cfg.antiStalemateChipEnabled !== false &&
        defAliveAtStart &&
        attRole === 'ATK_MAJOR' &&
        effectiveFinalAtk < effectiveDef &&
        effectiveFinalAtk >= Math.floor(effectiveDef / 2)
      ) {
        const chipVal = Math.max(1, cfg.antiStalemateChipDamage ?? 1);
        if (baseDamage < chipVal) {
          baseDamage = chipVal;
          antiStalemateChipApplied = true;
          const chipPlaque: TacticalBonusPlaque = {
            code: 'CHIP_1',
            label: `CHIP ${chipVal}`,
            delta: chipVal,
            cappedDelta: chipVal,
            targetStat: 'DMG',
            attackerSlot: attSlot,
            defenderSlot: targetSlot,
            side: attSide,
          };
          bonusPlaques.push(chipPlaque);
          allBonusPlaques.push(chipPlaque);
        }
      }

      let extraDmgFromPlaques = 0;
      // 1) BREACH CRIT: ATK-major vs defender with DEF <= floor(FinalATK / 2)
      if (
        cfg.breachBonusEnabled !== false &&
        defAliveAtStart &&
        attRole === 'ATK_MAJOR' &&
        effectiveDef <= Math.floor(effectiveFinalAtk / 2)
      ) {
        const val = cfg.breachBonusValue ?? 2;
        const cap = cfg.breachBonusCap ?? 2;
        extraDmgFromPlaques += pushCappedBonus('BREACH', `BREACH +${Math.min(cap, val)}`, val, cap);
      }

      // 2) DIRECT BREACH: Attack into an empty opening
      if (cfg.directBreachEnabled !== false && targetWasEmpty) {
        const val = cfg.directBreachValue ?? 1;
        const cap = cfg.directBreachCap ?? 1;
        extraDmgFromPlaques += pushCappedBonus('DIRECT_BREACH', 'DIRECT BREACH', val, cap);
      }

      // 3) DUELIST EDGE: ATK-major vs ATK-major dealing >0 damage
      let duelistEdgeTriggered = false;
      if (
        cfg.duelistEdgeEnabled !== false &&
        defAliveAtStart &&
        attRole === 'ATK_MAJOR' &&
        defRole === 'ATK_MAJOR' &&
        baseDamage > 0
      ) {
        duelistEdgeTriggered = true;
        const val = cfg.duelistEdgeValue ?? 1;
        const cap = cfg.duelistEdgeCap ?? 1;
        extraDmgFromPlaques += pushCappedBonus('DUELIST_EDGE', `DUELIST EDGE +${Math.min(cap, val)}`, val, cap);
      }

      // 4) FLANK CRIT: Both front cards attack SAME enemy opening (second hit)
      if (cfg.flankBonusEnabled !== false && isFlankHit) {
        const val = cfg.flankBonusValue ?? 1;
        const cap = cfg.flankBonusCap ?? 1;
        extraDmgFromPlaques += pushCappedBonus('FLANK', `FLANK +${Math.min(cap, val)}`, val, cap);
      }

      // Element Edge already folded into effectiveFinalAtk -> baseDamage (no double count)
      const totalAttackDamage = baseDamage + extraDmgFromPlaques;

      computedSteps.push({
        attSide,
        defSide,
        attCard,
        attSlot,
        targetSlot,
        defCard,
        defAliveAtStart,
        defRole,
        attPre,
        defPre,
        attRole,
        targetWasEmpty,
        effectiveFinalAtk,
        finalDef,
        effectiveDef,
        pierceIgnoredDef,
        baseDamage,
        bonusPlaques,
        uncappedBonusDamage,
        appliedBonusDamage,
        antiStalemateChipApplied,
        totalAttackDamage,
        attEl,
        defEl,
        appliedElAdvantage: appliedEdgeToAtk,
        duelistEdgeTriggered,
      });
    }
  }

  // Phase 2: Apply all computed attacks in strict order: P1 Left, P1 Right, P2 Left, P2 Right (Fix 2)
  let totalCoreDamageToOpponent = pDirectPlayerDmgToOpp + oMythicRecoil;
  let totalCoreDamageToPlayer = oDirectPlayerDmgToPlayer + pMythicRecoil;

  const fatalFrontKiller: Record<'PLAYER' | 'OPPONENT', Partial<Record<FrontSlotKey, { breakdown: PalaceAttackBreakdown; cause: DestroyedCause }>>> = {
    PLAYER: {},
    OPPONENT: {},
  };
  const fatalMageKiller: Record<'PLAYER' | 'OPPONENT', { breakdown: PalaceAttackBreakdown; cause: DestroyedCause } | undefined> = {
    PLAYER: undefined,
    OPPONENT: undefined,
  };

  for (const step of computedSteps) {
    const {
      attSide,
      defSide,
      attCard,
      attSlot,
      targetSlot,
      defCard,
      defAliveAtStart,
      defRole,
      attPre,
      defPre,
      attRole,
      targetWasEmpty,
      effectiveFinalAtk,
      finalDef,
      effectiveDef,
      pierceIgnoredDef,
      baseDamage,
      bonusPlaques,
      uncappedBonusDamage,
      appliedBonusDamage,
      antiStalemateChipApplied,
      totalAttackDamage,
      attEl,
      defEl,
      appliedElAdvantage,
      duelistEdgeTriggered,
    } = step;

    const defHpBefore = remFrontHp[defSide][targetSlot];
    let defHpAfter = defHpBefore;
    let overkill = 0;

    if (defHpBefore > 0) {
      overkill = Math.max(0, totalAttackDamage - defHpBefore);
      defHpAfter = Math.max(0, defHpBefore - totalAttackDamage);
      remFrontHp[defSide][targetSlot] = defHpAfter;
    } else {
      // Fix 2: Defender opening empty or already dead (HP <= 0) -> entire incoming flows to Mage then Player HP
      overkill = totalAttackDamage;
    }

    const defenderDestroyed = Boolean(defAliveAtStart && defHpBefore > 0 && defHpAfter <= 0);

    // GUARD HOLD & DEF DECAY checks on surviving/blocking DEF-major defenders
    let guardHoldTriggered = false;
    let defDecayApplied = false;
    const defCarryTarget = defSide === 'PLAYER' ? nextCarryOver.player : nextCarryOver.opponent;
    if (defHpAfter <= 0) {
      delete defCarryTarget.defBuffs[targetSlot];
      delete defCarryTarget.defDecay[targetSlot];
    } else if (defAliveAtStart && defCard && defHpBefore > 0 && defRole === 'DEF_MAJOR') {
      if (totalAttackDamage === 0 && cfg.guardHoldEnabled !== false) {
        guardHoldTriggered = true;
        const holdBonus = Math.min(cfg.guardHoldCap ?? 1, cfg.guardHoldDefBonus ?? 1);
        if (holdBonus > 0 && defHpAfter > 0) {
          defCarryTarget.defBuffs[targetSlot] = Math.min(
            cfg.guardHoldCap ?? 1,
            (defCarryTarget.defBuffs[targetSlot] ?? 0) + holdBonus,
          );
        }
        const ghPlaque: TacticalBonusPlaque = {
          code: 'GUARD_HOLD',
          label: 'GUARD HOLD',
          delta: holdBonus,
          cappedDelta: holdBonus,
          targetStat: 'DEF',
          attackerSlot: attSlot,
          defenderSlot: targetSlot,
          side: defSide,
        };
        bonusPlaques.push(ghPlaque);
        allBonusPlaques.push(ghPlaque);
      }
      if (cfg.antiStalemateDefDecayEnabled !== false && defHpAfter > 0 && finalDef > 0) {
        defDecayApplied = true;
        const decayAmt = Math.max(0, cfg.antiStalemateDefDecayValue ?? 1);
        if (decayAmt > 0) {
          defCarryTarget.defDecay[targetSlot] = (defCarryTarget.defDecay[targetSlot] ?? 0) + decayAmt;
          const decPlaque: TacticalBonusPlaque = {
            code: 'DEF_DECAY',
            label: `DEF −${decayAmt}`,
            delta: -decayAmt,
            cappedDelta: -decayAmt,
            targetStat: 'DEF',
            attackerSlot: attSlot,
            defenderSlot: targetSlot,
            side: defSide,
          };
          bonusPlaques.push(decPlaque);
          allBonusPlaques.push(decPlaque);
        }
      }
    }

    // Overflow routing immediately per attack (Mage HP first clamped at 0, then Player HP)
    const mageBefore = remMageHp[defSide];
    let toMage = 0;
    let toPlayerHp = 0;
    if (overkill > 0) {
      let remaining = overkill;
      if (mageBefore > 0 && cfg.emptyOpeningOverflow !== false) {
        toMage = Math.min(mageBefore, remaining);
        remMageHp[defSide] = Math.max(0, mageBefore - toMage);
        remaining -= toMage;
      }
      toPlayerHp = remaining;
      if (toPlayerHp > 0) {
        remRawPlayerHp[defSide] -= toPlayerHp;
        remPlayerHp[defSide] = Math.max(0, remRawPlayerHp[defSide]);
        if (defSide === 'OPPONENT') totalCoreDamageToOpponent += toPlayerHp;
        else totalCoreDamageToPlayer += toPlayerHp;
      }
    }
    const mageAfter = remMageHp[defSide];
    const mageDestroyedThisHit = Boolean((defSide === 'PLAYER' ? prePCard.MAGE : preOCard.MAGE) && mageBefore > 0 && mageAfter <= 0);

    const bonusStr = bonusPlaques.map((b) => b.label).join(' · ');
    const formulaLine = targetWasEmpty
      ? `${getPalaceSlotLabel(attSlot)} (${attCard.name}): ${effectiveFinalAtk} ATK vs EMPTY ${getPalaceSlotLabel(targetSlot)}${bonusStr ? ` · ${bonusStr}` : ''} → ${totalAttackDamage} DMG overflow`
      : `${getPalaceSlotLabel(attSlot)} (${attCard.name}): ${effectiveFinalAtk} ATK vs ${defCard!.name} ${effectiveDef} DEF${bonusStr ? ` · ${bonusStr}` : ''} → ${totalAttackDamage} DMG${overkill > 0 ? ` (${overkill} overflow)` : ''}`;

    const atkModsWithEdge: ClashStatModifier[] = [
      ...attPre.atkMods,
      ...(appliedElAdvantage > 0 ? [{ label: 'Element Edge', delta: appliedElAdvantage }] : []),
    ];

    const breakdown: PalaceAttackBreakdown = {
      attackerSide: attSide,
      attackerSlot: attSlot,
      attackerPalaceSlot: roleSlotToPalaceSlot(attSlot),
      attackerName: attCard.name,
      attackerRole: attRole,
      targetSlot,
      targetPalaceSlot: roleSlotToPalaceSlot(targetSlot),
      targetWasEmpty,
      defenderName: defCard?.name ?? 'Open Opening',
      defenderRole: defRole,
      baseAtk: attCard.atk,
      atkModifiers: atkModsWithEdge,
      finalAtk: effectiveFinalAtk,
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
      overflowToMage: toMage,
      overflowToPlayerHp: toPlayerHp,
      mageHpBefore: mageBefore,
      mageHpAfter: mageAfter,
      mageDestroyed: mageDestroyedThisHit,
      guardHoldTriggered,
      duelistEdgeTriggered,
      defDecayApplied,
      attackerElement: attEl,
      defenderElement: defEl,
      elementAtkEdge: appliedElAdvantage,
      formulaLine,
    };
    attacks.push(breakdown);

    if (defenderDestroyed && !fatalFrontKiller[defSide][targetSlot]) {
      fatalFrontKiller[defSide][targetSlot] = { breakdown, cause: 'COMBAT' };
    }
    if (mageDestroyedThisHit && !fatalMageKiller[defSide]) {
      fatalMageKiller[defSide] = { breakdown, cause: 'OVERFLOW_MAGE' };
    }

    if (overkill > 0) {
      overflowChains.push({
        attackerSide: attSide,
        targetSlot,
        targetPalaceSlot: roleSlotToPalaceSlot(targetSlot),
        totalOverflow: overkill,
        toMage,
        toPlayerHp,
        mageDestroyed: mageDestroyedThisHit,
      });
    }
  }

  // Apply direct Player HP damage / On-Death effects to Player HP (updating rawHp and displayHp)
  if (pDirectPlayerDmgToOpp > 0) {
    remRawPlayerHp.OPPONENT -= pDirectPlayerDmgToOpp;
    remPlayerHp.OPPONENT = Math.max(0, remRawPlayerHp.OPPONENT);
  }
  if (oDirectPlayerDmgToPlayer > 0) {
    remRawPlayerHp.PLAYER -= oDirectPlayerDmgToPlayer;
    remPlayerHp.PLAYER = Math.max(0, remRawPlayerHp.PLAYER);
  }

  for (const d of playerOnDeathEffects) {
    const fell =
      d.role === 'WARRIOR'
        ? remFrontHp.PLAYER.WARRIOR <= 0
        : d.role === 'SENTINEL'
          ? remFrontHp.PLAYER.SENTINEL <= 0
          : remMageHp.PLAYER <= 0;
    if (fell) {
      if (d.shard > 0) {
        totalCoreDamageToOpponent += d.shard;
        remRawPlayerHp.OPPONENT -= d.shard;
        remPlayerHp.OPPONENT = Math.max(0, remRawPlayerHp.OPPONENT);
      }
      if (d.coreHeal > 0) {
        pHeal += d.coreHeal;
        remRawPlayerHp.PLAYER = Math.min(state.playerMaxHp, remRawPlayerHp.PLAYER + d.coreHeal);
        remPlayerHp.PLAYER = Math.max(0, remRawPlayerHp.PLAYER);
      }
      if (d.shard > 0 || d.coreHeal > 0) {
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
        ? remFrontHp.OPPONENT.WARRIOR <= 0
        : d.role === 'SENTINEL'
          ? remFrontHp.OPPONENT.SENTINEL <= 0
          : remMageHp.OPPONENT <= 0;
    if (fell) {
      if (d.shard > 0) {
        totalCoreDamageToPlayer += d.shard;
        remRawPlayerHp.PLAYER -= d.shard;
        remPlayerHp.PLAYER = Math.max(0, remRawPlayerHp.PLAYER);
      }
      if (d.coreHeal > 0) {
        oHeal += d.coreHeal;
        remRawPlayerHp.OPPONENT = Math.min(state.opponentMaxHp, remRawPlayerHp.OPPONENT + d.coreHeal);
        remPlayerHp.OPPONENT = Math.max(0, remRawPlayerHp.OPPONENT);
      }
      if (d.shard > 0 || d.coreHeal > 0) {
        triggeredEffects.push({
          side: 'OPPONENT',
          badge: d.effName.toUpperCase().slice(0, 18),
          text: `${d.cardName} On-Death: ${d.shard > 0 ? `-${d.shard} Player HP` : ''}${d.coreHeal > 0 ? ` +${d.coreHeal} Foe HP` : ''}`,
          tone: 'amber',
        });
      }
    }
  }

  // 3) DESTROY CARDS AT <= 0 HP & BUILD GRAVEYARD ENTRIES
  const buildPostClashCard = (
    card: ArenaCard | null,
    afterHp: number,
    tagsInput: string[],
  ): ArenaCard | null => {
    if (!card) return null;
    const clampedHp = Math.max(0, Math.min(card.maxHp, afterHp));
    const defeated = clampedHp <= 0;
    const tags = [...tagsInput];
    if (card.penaltyTag && !tags.includes(card.penaltyTag)) tags.push(card.penaltyTag);
    if (!defeated && clampedHp <= 3) tags.push('WOUNDED');
    return {
      ...card,
      currentHp: clampedHp,
      defeated,
      statusTags: tags,
    };
  };

  const pWarHit = attacks.filter((a) => a.attackerSide === 'OPPONENT' && a.targetSlot === 'WARRIOR');
  const pSenHit = attacks.filter((a) => a.attackerSide === 'OPPONENT' && a.targetSlot === 'SENTINEL');
  const oWarHit = attacks.filter((a) => a.attackerSide === 'PLAYER' && a.targetSlot === 'WARRIOR');
  const oSenHit = attacks.filter((a) => a.attackerSide === 'PLAYER' && a.targetSlot === 'SENTINEL');

  const updatedPlayerCards: FormationSlots = {
    WARRIOR: buildPostClashCard(
      prePCard.WARRIOR,
      remFrontHp.PLAYER.WARRIOR,
      pWarHit.some((a) => a.guardHoldTriggered) ? ['GUARD HOLD'] : [],
    ),
    SENTINEL: buildPostClashCard(
      prePCard.SENTINEL,
      remFrontHp.PLAYER.SENTINEL,
      pSenHit.some((a) => a.guardHoldTriggered) ? ['GUARD HOLD'] : [],
    ),
    MAGE: buildPostClashCard(prePCard.MAGE, remMageHp.PLAYER, []),
  };

  const updatedOpponentCards: FormationSlots = {
    WARRIOR: buildPostClashCard(
      preOCard.WARRIOR,
      remFrontHp.OPPONENT.WARRIOR,
      oWarHit.some((a) => a.guardHoldTriggered) ? ['GUARD HOLD'] : [],
    ),
    SENTINEL: buildPostClashCard(
      preOCard.SENTINEL,
      remFrontHp.OPPONENT.SENTINEL,
      oSenHit.some((a) => a.guardHoldTriggered) ? ['GUARD HOLD'] : [],
    ),
    MAGE: buildPostClashCard(preOCard.MAGE, remMageHp.OPPONENT, []),
  };

  const playerDefeatedIds = ROLE_SLOTS.filter((r) => Boolean(updatedPlayerCards[r]?.defeated)).map(
    (r) => updatedPlayerCards[r]!.id,
  );
  const opponentDefeatedIds = ROLE_SLOTS.filter((r) => Boolean(updatedOpponentCards[r]?.defeated)).map(
    (r) => updatedOpponentCards[r]!.id,
  );

  const destroyed: DestroyedCardRecord[] = [];
  const buildDestroyedEntry = (
    c: ArenaCard,
    ownerId: 'PLAYER' | 'OPPONENT',
    role: RoleSlot,
    killer: { breakdown: PalaceAttackBreakdown; cause: DestroyedCause } | undefined,
  ): DestroyedCardRecord => {
    const bk = killer?.breakdown;
    return {
      cardId: c.id,
      templateId: c.sourceCardId ?? c.id,
      ...(typeof c.serialNumber === 'number' ? { serialNumber: c.serialNumber, serial: `ASC-${c.serialNumber}` } : {}),
      ownerId,
      slotAtDeath: role,
      killedBy: {
        attackerInstanceId: bk ? (bk.attackerSide === 'PLAYER' ? prePCard[bk.attackerSlot]?.id ?? null : preOCard[bk.attackerSlot]?.id ?? null) : null,
        attackerCardId: bk ? (bk.attackerSide === 'PLAYER' ? prePCard[bk.attackerSlot]?.sourceCardId ?? prePCard[bk.attackerSlot]?.id ?? null : preOCard[bk.attackerSlot]?.sourceCardId ?? preOCard[bk.attackerSlot]?.id ?? null) : null,
        attackerSide: bk?.attackerSide ?? null,
        attackerSlot: bk?.attackerSlot ?? null,
        targetOpening: role,
        incoming: bk ? (role === 'MAGE' ? bk.overflowToMage : bk.totalAttackDamage) : 0,
        tacticalPlaques: bk ? bk.bonusPlaques.map((p) => p.label) : [],
        overkill: bk ? bk.overkillDamage : 0,
      },
      turn: state.turn,
      round: state.turn,
      cause: killer?.cause ?? (role === 'MAGE' ? 'OVERFLOW_MAGE' : 'COMBAT'),
    };
  };

  const newPlayerGraveEntries: GraveyardEntry[] = [];
  for (const role of ROLE_SLOTS) {
    const c = updatedPlayerCards[role];
    if (!c || !c.defeated) continue;
    const hitNames = attacks
      .filter((a) => a.attackerSide === 'OPPONENT' && (role === 'MAGE' ? a.overflowToMage > 0 : a.targetSlot === role))
      .map((a) => `${a.attackerName} (${role === 'MAGE' ? a.overflowToMage : a.totalAttackDamage} DMG)`);
    const killer = role === 'MAGE' ? fatalMageKiller.PLAYER : fatalFrontKiller.PLAYER[role];
    const dRec = buildDestroyedEntry(c, 'PLAYER', role, killer);
    destroyed.push(dRec);
    newPlayerGraveEntries.push({
      card: c,
      role,
      turnLost: state.turn,
      cause: dRec.cause,
      killedBy: dRec.killedBy,
      causeOfDeath:
        role === 'MAGE'
          ? `Overflow breached Mage chamber${hitNames.length ? `: ${hitNames.join(' + ')}` : ''}`
          : `Shattered in ${getPalaceSlotLabel(role)}${hitNames.length ? ` by ${hitNames.join(' + ')}` : ''}`,
    });
  }

  const newOppGraveEntries: GraveyardEntry[] = [];
  for (const role of ROLE_SLOTS) {
    const c = updatedOpponentCards[role];
    if (!c || !c.defeated) continue;
    const hitNames = attacks
      .filter((a) => a.attackerSide === 'PLAYER' && (role === 'MAGE' ? a.overflowToMage > 0 : a.targetSlot === role))
      .map((a) => `${a.attackerName} (${role === 'MAGE' ? a.overflowToMage : a.totalAttackDamage} DMG)`);
    const killer = role === 'MAGE' ? fatalMageKiller.OPPONENT : fatalFrontKiller.OPPONENT[role];
    const dRec = buildDestroyedEntry(c, 'OPPONENT', role, killer);
    destroyed.push(dRec);
    newOppGraveEntries.push({
      card: c,
      role,
      turnLost: state.turn,
      cause: dRec.cause,
      killedBy: dRec.killedBy,
      causeOfDeath:
        role === 'MAGE'
          ? `Overflow breached Mage chamber${hitNames.length ? `: ${hitNames.join(' + ')}` : ''}`
          : `Shattered in ${getPalaceSlotLabel(role)}${hitNames.length ? ` by ${hitNames.join(' + ')}` : ''}`,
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

  const nextPlayerHp = remPlayerHp.PLAYER;
  const nextOpponentHp = remPlayerHp.OPPONENT;

  const pTotalCardHp = remFrontHp.PLAYER.WARRIOR + remFrontHp.PLAYER.SENTINEL + remMageHp.PLAYER;
  const oTotalCardHp = remFrontHp.OPPONENT.WARRIOR + remFrontHp.OPPONENT.SENTINEL + remMageHp.OPPONENT;
  const playerRemainingScore = pTotalCardHp + totalCoreDamageToOpponent * 4;
  const opponentRemainingScore = oTotalCardHp + totalCoreDamageToPlayer * 4;
  const clashWinner: 'PLAYER' | 'OPPONENT' | 'DRAW' =
    playerRemainingScore > opponentRemainingScore
      ? 'PLAYER'
      : opponentRemainingScore > playerRemainingScore
        ? 'OPPONENT'
        : 'DRAW';

  // Backward-compatible primary clash summaries mapped from Palace attacks
  const primaryPlayerAttack =
    attacks.find((a) => a.attackerSide === 'PLAYER' && a.attackerSlot === 'WARRIOR') ??
    attacks.find((a) => a.attackerSide === 'PLAYER');
  const primaryOppAttack =
    attacks.find((a) => a.attackerSide === 'OPPONENT' && a.attackerSlot === 'WARRIOR') ??
    attacks.find((a) => a.attackerSide === 'OPPONENT');

  const pFormulaLine =
    attacks.filter((a) => a.attackerSide === 'PLAYER').map((a) => a.formulaLine).join(' | ') ||
    'Player Front Openings: No active attackers';
  const oFormulaLine =
    attacks.filter((a) => a.attackerSide === 'OPPONENT').map((a) => a.formulaLine).join(' | ') ||
    'Opponent Front Openings: No active attackers';

  const toLegacyBreakdown = (
    att: PalaceAttackBreakdown | undefined,
    side: 'PLAYER' | 'OPPONENT',
    fallbackLine: string,
  ): WarriorVsSentinelBreakdown => ({
    attackerSide: side,
    attackerName: att?.attackerName ?? 'Open Slot',
    baseAtk: att?.baseAtk ?? 0,
    atkModifiers: att?.atkModifiers ?? [],
    finalAtk: att?.finalAtk ?? 0,
    defenderName: att?.defenderName ?? 'Open Opening',
    baseDef: att?.baseDef ?? 0,
    defModifiers: att?.defModifiers ?? [],
    finalDef: att?.finalDef ?? 0,
    effectiveDef: att?.effectiveDef ?? 0,
    pierceIgnoredDef: att?.pierceIgnoredDef ?? 0,
    damageToSentinel: att ? (att.targetWasEmpty ? att.totalAttackDamage : Math.min(att.defenderHpBefore, att.totalAttackDamage)) : 0,
    sentinelHpBefore: att?.defenderHpBefore ?? 0,
    sentinelHpAfter: att?.defenderHpAfter ?? 0,
    sentinelShattered: Boolean(att?.defenderDestroyed || att?.targetWasEmpty),
    breakthroughToMage: att?.overflowToMage ?? 0,
    breakthroughToCore: att?.overflowToPlayerHp ?? 0,
    attackerElement: att?.attackerElement,
    defenderElement: att?.defenderElement,
    elementAtkEdge: att?.elementAtkEdge,
    elementDefEdge: 0,
    formulaLine: att?.formulaLine ?? fallbackLine,
  });

  const playerWarriorVsOppSentinel = toLegacyBreakdown(primaryPlayerAttack, 'PLAYER', pFormulaLine);
  const oppWarriorVsPlayerSentinel = toLegacyBreakdown(primaryOppAttack, 'OPPONENT', oFormulaLine);

  const pOverflowToMageTotal = attacks.filter((a) => a.attackerSide === 'PLAYER').reduce((s, a) => s + a.overflowToMage, 0);
  const oOverflowToMageTotal = attacks.filter((a) => a.attackerSide === 'OPPONENT').reduce((s, a) => s + a.overflowToMage, 0);

  const mageBreakdown: MageClashBreakdown = {
    playerMageName: pMage?.name ?? 'Open Chamber',
    playerSpecial: pMage?.special ?? 'Heal',
    playerPower: pMage ? pMage.atk + pMage.def : 0,
    oppMageName: oMage?.name ?? 'Open Chamber',
    oppSpecial: oMage?.special ?? 'Heal',
    oppPower: oMage ? oMage.atk + oMage.def : 0,
    damageToOppMage: pOverflowToMageTotal,
    damageToPlayerMage: oOverflowToMageTotal,
    playerElement: pMage ? getCardElement(pMage) : undefined,
    oppElement: oMage ? getCardElement(oMage) : undefined,
    summaryLine: `MAGE OVERFLOW: Opp Mage -${pOverflowToMageTotal} HP (${remMageHp.OPPONENT} left) · Player Mage -${oOverflowToMageTotal} HP (${remMageHp.PLAYER} left)`,
  };

  const roles: Record<RoleSlot, RoleOutcome> = {
    WARRIOR: {
      role: 'WARRIOR',
      playerCard: updatedPlayerCards.WARRIOR,
      opponentCard: updatedOpponentCards.WARRIOR,
      playerPower: pStats.WARRIOR.finalAtk,
      opponentPower: oStats.WARRIOR.finalAtk,
      damageToOpponentCard: oWarHit.reduce((s, a) => s + a.totalAttackDamage, 0),
      damageToPlayerCard: pWarHit.reduce((s, a) => s + a.totalAttackDamage, 0),
      opponentCardDefeated: Boolean(updatedOpponentCards.WARRIOR?.defeated),
      playerCardDefeated: Boolean(updatedPlayerCards.WARRIOR?.defeated),
      coreDamageToOpponent: attacks.filter((a) => a.attackerSide === 'PLAYER' && a.attackerSlot === 'WARRIOR').reduce((s, a) => s + a.overflowToPlayerHp, 0),
      coreDamageToPlayer: attacks.filter((a) => a.attackerSide === 'OPPONENT' && a.attackerSlot === 'WARRIOR').reduce((s, a) => s + a.overflowToPlayerHp, 0),
      effectLabel: !prePCard.WARRIOR ? 'EMPTY LEFT' : `${pStats.WARRIOR.finalAtk} ATK / ${pStats.WARRIOR.finalDef} DEF`,
    },
    SENTINEL: {
      role: 'SENTINEL',
      playerCard: updatedPlayerCards.SENTINEL,
      opponentCard: updatedOpponentCards.SENTINEL,
      playerPower: pStats.SENTINEL.finalDef,
      opponentPower: oStats.SENTINEL.finalDef,
      damageToOpponentCard: oSenHit.reduce((s, a) => s + a.totalAttackDamage, 0),
      damageToPlayerCard: pSenHit.reduce((s, a) => s + a.totalAttackDamage, 0),
      opponentCardDefeated: Boolean(updatedOpponentCards.SENTINEL?.defeated),
      playerCardDefeated: Boolean(updatedPlayerCards.SENTINEL?.defeated),
      coreDamageToOpponent: attacks.filter((a) => a.attackerSide === 'PLAYER' && a.attackerSlot === 'SENTINEL').reduce((s, a) => s + a.overflowToPlayerHp, 0),
      coreDamageToPlayer: attacks.filter((a) => a.attackerSide === 'OPPONENT' && a.attackerSlot === 'SENTINEL').reduce((s, a) => s + a.overflowToPlayerHp, 0),
      effectLabel: !prePCard.SENTINEL ? 'EMPTY RIGHT' : `${pStats.SENTINEL.finalAtk} ATK / ${pStats.SENTINEL.finalDef} DEF`,
    },
    MAGE: {
      role: 'MAGE',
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
      effectLabel: !pMage ? 'EMPTY MAGE' : `${pMage.special.toUpperCase()} (${remMageHp.PLAYER} HP)`,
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

  const nextBestDmg = totalCoreDamageToOpponent >= state.bestMatchDamage ? totalCoreDamageToOpponent : state.bestMatchDamage;
  const nextBestCard =
    totalCoreDamageToOpponent >= state.bestMatchDamage && (updatedPlayerCards.WARRIOR ?? updatedPlayerCards.SENTINEL)
      ? (updatedPlayerCards.WARRIOR ?? updatedPlayerCards.SENTINEL)
      : state.bestMatchCard;

  const line1 = pFormulaLine;
  const line2 =
    clashWinner === 'PLAYER'
      ? `Palace Push! Dealt -${totalCoreDamageToOpponent} Player HP · Foe lost ${newOppGraveEntries.length} card(s).`
      : clashWinner === 'OPPONENT'
        ? `Palace Breached! Took -${totalCoreDamageToPlayer} Player HP · Lost ${newPlayerGraveEntries.length} card(s).`
        : `Even Palace Clash! (${oOverflowToMageTotal} / ${pOverflowToMageTotal} Mage overflow).`;

  const prePlayerFormation: FormationSlots = {
    WARRIOR: pForm.WARRIOR ? { ...pForm.WARRIOR } : null,
    SENTINEL: pForm.SENTINEL ? { ...pForm.SENTINEL } : null,
    MAGE: pForm.MAGE ? { ...pForm.MAGE } : null,
  };
  const preOpponentFormation: FormationSlots = {
    WARRIOR: oForm.WARRIOR ? { ...oForm.WARRIOR } : null,
    SENTINEL: oForm.SENTINEL ? { ...oForm.SENTINEL } : null,
    MAGE: oForm.MAGE ? { ...oForm.MAGE } : null,
  };

  const buildMageBuffAction = (
    side: 'PLAYER' | 'OPPONENT',
    mageCard: ArenaCard | null,
    atkMap: Record<FrontSlotKey, number>,
    defMap: Record<FrontSlotKey, number>,
    healAmt: number,
  ): MageBuffAction => {
    if (!mageCard) {
      return { side, targetRole: 'WARRIOR', buffKind: 'EMPOWER', amount: 0, plaqueText: '' };
    }
    const maxDef = Math.max(defMap.WARRIOR, defMap.SENTINEL);
    const maxAtk = Math.max(atkMap.WARRIOR, atkMap.SENTINEL);
    if (mageCard.special === 'Heal') {
      const amt = Math.max(2, healAmt);
      return { side, targetRole: 'SENTINEL', buffKind: 'SHIELD', amount: amt, plaqueText: `HEAL +${amt} HP` };
    }
    if (maxDef > maxAtk) {
      return { side, targetRole: 'SENTINEL', buffKind: 'SHIELD', amount: maxDef, plaqueText: `WARD +${maxDef} DEF` };
    }
    const amt = Math.max(1, maxAtk);
    return { side, targetRole: 'WARRIOR', buffKind: 'EMPOWER', amount: amt, plaqueText: `EMPOWER +${amt} ATK` };
  };

  const summary: ClashSummary = {
    turn: state.turn,
    prePlayerFormation,
    preOpponentFormation,
    prePlayerCoreHp: state.playerHp,
    preOpponentCoreHp: state.opponentHp,
    playerMageBuff: buildMageBuffAction('PLAYER', pMage, pAtkBuffSlot, pDefBuffSlot, pHeal),
    opponentMageBuff: buildMageBuffAction('OPPONENT', oMage, oAtkBuffSlot, oDefBuffSlot, oHeal),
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
    clashStartAt: opts?.clashStartAt ?? Date.now(),
    rawHpBefore: { player: state.playerRawHp ?? state.playerHp, opponent: state.opponentRawHp ?? state.opponentHp },
    rawHpAfter: { player: remRawPlayerHp.PLAYER, opponent: remRawPlayerHp.OPPONENT },
    displayHp: { player: remPlayerHp.PLAYER, opponent: remPlayerHp.OPPONENT },
    snapshotUsed,
    destroyed,
    elementEdgeApplied: anyElementEdgeApplied,
    nextCarryOver,
  };

  return {
    ...state,
    phase: 'CLASH_RESOLVE',
    playerShadowPerfectFitUsed: nextPShadowFitUsed,
    opponentShadowPerfectFitUsed: nextOShadowFitUsed,
    playerHp: remPlayerHp.PLAYER,
    opponentHp: remPlayerHp.OPPONENT,
    playerRawHp: remRawPlayerHp.PLAYER,
    opponentRawHp: remRawPlayerHp.OPPONENT,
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

  const cfg: GlobalGameConfig = {
    ...DEFAULT_GAME_CONFIG,
    ...(state.balanceConfigSnapshot ?? {}),
  };

  // Fix 15: Display HP clamped >= 0; rawHp tracked for mutual-0 tiebreaks
  const playerRawHp = state.playerRawHp ?? state.playerHp;
  const opponentRawHp = state.opponentRawHp ?? state.opponentHp;
  const playerDisplayHp = Math.max(0, state.playerHp);
  const opponentDisplayHp = Math.max(0, state.opponentHp);

  const koReached = playerDisplayHp <= 0 || opponentDisplayHp <= 0;
  const unlimited = cfg.unlimitedRounds !== false && state.unlimitedTurns !== false;
  const maxTurnsReached = !unlimited && state.turn >= state.maxTurns;
  const hardCapLimit = Math.max(5, Math.min(100, cfg.hardRoundCap ?? 25));
  const hardRoundCapTriggered = cfg.hardRoundCapEnabled !== false && state.turn >= hardCapLimit;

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

  // Fix 5 & 13: Stalemate Guard — 2 consecutive full rounds where both sides have 0 living front cards AND 0 front-capable cards in hand/reserve/pool
  const hasLivingFront = (slots: FormationSlots) =>
    (['WARRIOR', 'SENTINEL'] as const).some((r) => {
      const c = slots[r];
      return c !== null && !c.defeated && c.currentHp > 0;
    });
  const pHasFrontCapableInHand = [...cleanPlayerHand, ...cleanPlayerReserve].some(
    (c) => !c.defeated && c.currentHp > 0 && !isSupportCard(c),
  );
  const oHasFrontCapableInPool = cleanOpponentPool.some(
    (c) => !c.defeated && c.currentHp > 0 && !isSupportCard(c),
  );
  const bothStalematedThisRound =
    !hasLivingFront(state.playerSlots) &&
    !hasLivingFront(state.opponentSlots) &&
    !pHasFrontCapableInHand &&
    !oHasFrontCapableInPool;
  const nextStalemateRounds = bothStalematedThisRound ? (state.consecutiveStalemateRounds ?? 0) + 1 : 0;
  const stalemateRequired = Math.max(1, cfg.stalemateConsecutiveRounds ?? 2);
  const stalemateTriggered =
    cfg.stalemateGuardEnabled !== false && nextStalemateRounds >= stalemateRequired;

  const totalAvailableToTeam = cleanPlayerHand.length + cleanPlayerReserve.length;
  const playerExhausted = playerAliveInSlots === 0 && totalAvailableToTeam === 0;
  const opponentExhausted = oppAliveInSlots === 0 && cleanOpponentPool.length === 0;

  if (koReached || stalemateTriggered || hardRoundCapTriggered || maxTurnsReached || playerExhausted || opponentExhausted) {
    const bothKo = playerDisplayHp <= 0 && opponentDisplayHp <= 0;
    const bothExhausted = playerExhausted && opponentExhausted;

    let isDraw = false;
    let playerWon = false;
    let endReason: MatchEndReason = 'HP_ZERO';
    let decidedByRawHp = false;

    if (bothKo) {
      if (cfg.compareRawHpOnMutualZero !== false && playerRawHp !== opponentRawHp) {
        decidedByRawHp = true;
        playerWon = playerRawHp > opponentRawHp;
        endReason = 'HP_ZERO';
      } else {
        isDraw = true;
        endReason = 'DRAW';
      }
    } else if (bothExhausted) {
      if (playerDisplayHp === opponentDisplayHp) {
        isDraw = true;
        endReason = 'DRAW';
      } else {
        playerWon = playerDisplayHp > opponentDisplayHp;
        endReason = 'EXHAUSTION';
      }
    } else if (opponentDisplayHp <= 0) {
      playerWon = true;
      endReason = 'HP_ZERO';
    } else if (playerDisplayHp <= 0) {
      playerWon = false;
      endReason = 'HP_ZERO';
    } else if (opponentExhausted) {
      playerWon = true;
      endReason = 'EXHAUSTION';
    } else if (playerExhausted) {
      playerWon = false;
      endReason = 'EXHAUSTION';
    } else if (stalemateTriggered) {
      endReason = 'STALEMATE';
      if (playerDisplayHp === opponentDisplayHp) isDraw = true;
      else playerWon = playerDisplayHp > opponentDisplayHp;
    } else if (hardRoundCapTriggered || maxTurnsReached) {
      endReason = 'ROUND_CAP';
      if (playerDisplayHp === opponentDisplayHp) isDraw = true;
      else playerWon = playerDisplayHp > opponentDisplayHp;
    }

    const defeatReason =
      endReason === 'STALEMATE'
        ? isDraw
          ? 'Stalemate Draw (No Front Cards)'
          : playerWon
            ? 'Stalemate Victory (Higher HP)'
            : 'Stalemate Defeat (Lower HP)'
        : endReason === 'ROUND_CAP'
          ? isDraw
            ? `Round Cap Draw (Round ${state.turn})`
            : playerWon
              ? `Round Cap Victory (Higher HP @ R${state.turn})`
              : `Round Cap Defeat (Lower HP @ R${state.turn})`
          : bothExhausted
            ? 'Mutual Vessel Exhaustion'
            : playerExhausted
              ? 'Vessel Exhausted — no cards left in hand or slots'
              : opponentExhausted
                ? 'Opponent Exhausted — no cards left in hand or slots'
                : bothKo
                  ? decidedByRawHp
                    ? 'Overkill Tiebreak'
                    : 'Simultaneous KO'
                  : undefined;

    const coresReward = state.isPractice ? 0 : (isDraw ? 0 : playerWon ? 60 : 12);
    const mvpBonusCores = 0;
    let rpCalc = calculateRpChange({
      won: playerWon,
      isDraw,
      playerRank: state.playerRank,
      opponentRank: state.opponentRank,
      winStreak: state.playerWinStreak,
      drawRpDelta: cfg.drawRpDelta ?? 0,
    });
    if (!isDraw && (endReason === 'STALEMATE' || endReason === 'ROUND_CAP')) {
      const capWinRp =
        endReason === 'STALEMATE'
          ? Math.max(0, cfg.stalemateRpRewardWin ?? 10)
          : Math.max(0, cfg.roundCapRpRewardWin ?? 10);
      rpCalc = {
        ...rpCalc,
        rpDelta: playerWon ? capWinRp : -Math.max(0, Math.round(capWinRp * 0.6)),
      };
    }
    const rpReward = state.isPractice ? 0 : rpCalc.rpDelta;

    const matchEnd: MatchEndEvaluation = {
      reason: endReason,
      winnerId: isDraw ? null : playerWon ? 'PLAYER' : 'OPPONENT',
      isDraw,
      ...(bothKo
        ? {
            rawHpComparison: {
              playerRawHp,
              opponentRawHp,
              playerDisplayHp,
              opponentDisplayHp,
              decidedByRawHp,
            },
          }
        : {}),
    };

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
      matchEndReason: endReason,
      matchEnd,
      defeatReason,
      consecutiveStalemateRounds: nextStalemateRounds,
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
          ? `DRAW · ${defeatReason ?? `Balanced stalemate vs ${state.opponentName}`}. ${rpReward >= 0 ? `+${rpReward}` : rpReward} RP`
          : playerWon
            ? opponentExhausted
              ? `VICTORY · Enemy vessels exhausted! +${rpReward} RP · +${coresReward} Cores`
              : `VICTORY · ${state.playerName} defeated ${state.opponentName}! +${rpReward} RP · +${coresReward} Cores`
            : defeatReason
              ? `DEFEAT · ${defeatReason} (${rpReward} RP).`
              : `DEFEAT · ${state.opponentName} broke the palace (${rpReward} RP).`,
        playerWon
          ? extractedShadow
            ? `Sovereign's Echo ready: extract ${defeatedFoe!.name} (-20% Frozen)`
            : echoEquipped
              ? 'No unextracted enemy card destroyed this duel.'
              : "Equip Sovereign's Echo in Passive Skills to extract defeated foes."
          : isDraw
            ? 'Rank, Streak, Wins & Losses unchanged on Draw.'
            : 'Retreat & reinforce your Shadow Arsenal.',
      ],
    };
  }

  // Fix 20: Enforce maxHandSize (default 5) and burnOnOverdraw policy
  const maxHandCap = Math.max(3, Math.min(8, cfg.maxHandSize ?? 5));
  const playerNeed = Math.max(0, maxHandCap - cleanPlayerHand.length);
  let playerDrawn: ArenaCard[] = [];
  let nextPlayerReserve = cleanPlayerReserve;
  let overdrawnBurnedIds = state.overdrawnBurnedIds ?? [];

  if (playerNeed > 0) {
    playerDrawn = cleanPlayerReserve.slice(0, playerNeed);
    nextPlayerReserve = cleanPlayerReserve.slice(playerNeed);
  } else if (cfg.burnOnOverdraw === true && cleanPlayerReserve.length > 0) {
    const burned = cleanPlayerReserve[0]!;
    nextPlayerReserve = cleanPlayerReserve.slice(1);
    overdrawnBurnedIds = [...overdrawnBurnedIds, burned.id];
  }
  const nextHand = [...cleanPlayerHand, ...playerDrawn].slice(0, maxHandCap);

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

  const openSlots = ROLE_SLOTS.filter((r) => state.playerSlots[r] === null).map((r) => getPalaceSlotLabel(r));
  const defaultPairing: PairingDeclaration = cfg.defaultPairing === 'SWAPPED' ? 'SWAPPED' : 'ALIGNED';

  const nextState: ColiseumDuelState = {
    ...state,
    turn: nextTurn,
    phase: 'PLANNING',
    consecutiveStalemateRounds: nextStalemateRounds,
    overdrawnBurnedIds,
    playerHand: nextHand,
    playerReserve: nextPlayerReserve,
    opponentPool: cleanOpponentPool,
    playerSlotsLocked: nextPlayerLocks,
    opponentSlotsLocked: nextOppLocks,
    playerPairing: defaultPairing,
    opponentPairing: defaultPairing,
    playerFrontTargets: undefined,
    opponentFrontTargets: undefined,
    playerRoundPenaltyHp: 0,
    opponentRoundPenaltyHp: 0,
    selectedHandCardId: null,
    pendingPlayerFormation: null,
    pendingOpponentFormation: null,
    combatLog: [
      openSlots.length > 0
        ? `Round ${nextTurn} Activation · Open slots: ${openSlots.join(', ')}`
        : `Round ${nextTurn} Activation · Swap slots/hand or tap END PHASE`,
      state.lastClash?.logLines[0] ?? 'Surviving cards hold their Palace openings.',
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


