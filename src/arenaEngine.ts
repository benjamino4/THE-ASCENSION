import {
  calculateRpChange,
  type ArenaMode,
  type CardRarity,
  type CardSpecial,
  type DynamicSkillDef,
  type PlayerRank,
  type PlayerState,
  type ShadowCard,
  type SkillBoostStat,
  type SkillEffectType,
  type SkillIconKey,
} from './gameState.ts';

export type RoleSlot = 'WARRIOR' | 'SENTINEL' | 'MAGE';

export const ROLE_SLOTS: RoleSlot[] = ['WARRIOR', 'SENTINEL', 'MAGE'];

export type DuelPhase =
  | 'PRE_MATCH'
  | 'PLANNING'
  | 'REVEAL'
  | 'CLASH_RESOLVE'
  | 'DUEL_END'
  | 'ARISE_SHATTER'
  | 'ARISE_EXTRACTED';

export type TeamCommanderSide = 'PLAYER' | 'PARTNER';

export type StrategyPingId = 'ALL_IN_WARRIOR' | 'GUARD_UP' | 'MAGE_BUFF';

export const STRATEGY_PINGS: {
  id: StrategyPingId;
  label: string;
  shortLabel: string;
  role: RoleSlot;
}[] = [
  { id: 'ALL_IN_WARRIOR', label: 'ALL-IN WARRIOR', shortLabel: 'ALL-IN WAR', role: 'WARRIOR' },
  { id: 'GUARD_UP', label: 'GUARD UP', shortLabel: 'GUARD UP', role: 'SENTINEL' },
  { id: 'MAGE_BUFF', label: 'MAGE BUFF', shortLabel: 'MAGE BUFF', role: 'MAGE' },
];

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
  defBoost?: number;
  hpDrain?: number;
  coreHeal?: number;
  cardHeal?: number;
  shield?: number;
  piercePct?: number;
  stealDef?: number;
  recoil?: number;
  exposeDef?: number;
  chainBonus?: number;
  extractionBoost?: number;
  onDeathAtkShard?: number;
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
  penaltyTag?: string;
  mythicPenalty?: string;
  upgradeLevel?: number;
  sourceCardId?: string;
  artSourceName?: string;
  effectId?: string;
  starTier?: number;
  artMotifKey?: string;
  visualColor?: string;
  shadowExtractable?: boolean;
  statusTags?: string[];
  defeated?: boolean;
  ownerSide?: TeamCommanderSide;
  resonanceBonus?: number;
}

export interface ArenaBalanceConfig {
  baseCoreHp: number;
  perfectFitWarriorAtk: number;
  perfectFitSentinelDef: number;
  perfectFitMageSpecial: number;
  liquidHpScale: number;
  awakeningHpThreshold?: number;
}

export const DEFAULT_ARENA_BALANCE_CONFIG: ArenaBalanceConfig = {
  baseCoreHp: 12,
  perfectFitWarriorAtk: 1,
  perfectFitSentinelDef: 1,
  perfectFitMageSpecial: 1,
  liquidHpScale: 1,
  awakeningHpThreshold: 3,
};

export type FormationSlots = Record<RoleSlot, ArenaCard | null>;
export type LockedSlotsMap = Record<RoleSlot, boolean>;

export interface GraveyardEntry {
  card: ArenaCard;
  role: RoleSlot;
  turnLost: number;
  causeOfDeath: string;
}

export interface PartnerCardOffer {
  card: ArenaCard;
  fromSide: TeamCommanderSide;
  targetRole: RoleSlot;
  accepted: boolean;
}

export type CoinFace = 'HEADS' | 'TAILS';

export interface LeaderDecisionInfo {
  method: 'COIN_FLIP' | 'CLAIM_CLASH' | 'AUTO_CHOOSE';
  winner: TeamCommanderSide;
  coinCall?: CoinFace;
  coinResult?: CoinFace;
  playerCard?: ArenaCard;
  partnerCard?: ArenaCard;
  summary: string;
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
  resonanceTriggered: boolean;
  playerDefeatedIds: string[];
  opponentDefeatedIds: string[];
  logLines: [string, string];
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
  partnerName: string;
  opponentName: string;
  opponentRank: PlayerRank;
  opponentRankLabel: string;
  isFinalTrial?: boolean;
  leaderSide: TeamCommanderSide;
  leaderDecision: LeaderDecisionInfo | null;
  canSwapLeader: boolean;
  leaderSwappedAfterTurn2: boolean;
  playerHp: number;
  playerMaxHp: number;
  opponentHp: number;
  opponentMaxHp: number;
  playerShield: number;
  opponentShield: number;
  playerHand: ArenaCard[];
  playerReserve: ArenaCard[];
  partnerHand: ArenaCard[];
  partnerReserve: ArenaCard[];
  partnerOffer: PartnerCardOffer | null;
  activePings: StrategyPingId[];
  resonanceSlotsThisTurn: Partial<Record<RoleSlot, boolean>>;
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
  damagedCards?: Array<{ id: string; name: string; rarity: CardRarity; currentHp: number; maxHp: number }>;
  usedSkillIdsDuel?: string[];
  usedSkillIdsPhase?: string[];
  tempStatBuffs?: TempSkillStatBuff[];
  lastSkillActivation?: DuelSkillActivationRecord | null;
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
    id: 'h-igris',
    name: 'No-Color Dog',
    rarity: 'SHADOW',
    atk: 6,
    def: 3,
    special: 'Double Attack',
    penaltyTag: 'FROZEN -20%',
    artSourceName: 'No-Color Dog',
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
    penaltyTag?: string;
    mythicPenalty?: string;
    upgradeLevel?: number;
    sourceCardId?: string;
    artSourceName?: string;
    effectId?: string;
    starTier?: number;
    artMotifKey?: string;
    visualColor?: string;
    shadowExtractable?: boolean;
  },
  ownerSide: TeamCommanderSide = 'PLAYER',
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
  return {
    id: raw.id,
    name: raw.name,
    rarity: raw.rarity,
    atk: raw.atk,
    def: raw.def,
    maxHp,
    currentHp,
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
    defeated: currentHp <= 0,
    ownerSide,
    resonanceBonus: 0,
  };
}

export function cardHasActiveEffect(card: Pick<ArenaCard, 'rarity'>): boolean {
  return card.rarity !== 'COMMON' && card.rarity !== 'RARE';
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
  if (getNativeRoleSlot(card) === role) return true;
  return false;
}

export function getCardRoleLabel(role: RoleSlot): string {
  return role;
}

export const ACTIVE_HAND_LIMIT = 3;
export const MATCH_DECK_POOL_SIZE = 6;

export function buildPlayerArenaHand(deck: ShadowCard[]): ArenaCard[] {
  const { hand } = buildBalancedPool(
    deck.map((c) => hydrateCard(c, 'PLAYER')),
    RAW_FALLBACK_CARDS.map((r) => hydrateCard(r, 'PLAYER')),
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

  // Split 6-card pool cleanly into 3-card Active Hand (1 WARRIOR, 1 SENTINEL, 1 MAGE) + 3 Reserve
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
    const hydrated = hydrateCard(raw, 'PLAYER', liquidHpScale);
    if (hydrated.currentHp <= 0) continue;
    seenIds.add(slotId);
    exactEquipped.push(hydrated);
  }

  // Pick up to 3 native role matches first for Core Hand; keep exactEquipped instances with ZERO fallbacks.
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
  },
): ColiseumDuelState {
  const mode: ArenaMode = opts?.mode ?? '1v1';
  const playerName = opts?.playerName ?? '@SungJin';
  const playerRank: PlayerRank = opts?.playerRank ?? 'E';
  const playerWinStreak = opts?.playerWinStreak ?? 0;
  const isFinalTrial = Boolean(opts?.isFinalTrial);
  const baseCoreHp = Math.max(6, Math.min(30, Math.round(opts?.balanceConfig?.baseCoreHp ?? DEFAULT_ARENA_BALANCE_CONFIG.baseCoreHp)));
  const pfWarrior = Math.max(0, Math.min(5, Math.round(opts?.balanceConfig?.perfectFitWarriorAtk ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitWarriorAtk)));
  const pfSentinel = Math.max(0, Math.min(5, Math.round(opts?.balanceConfig?.perfectFitSentinelDef ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitSentinelDef)));
  const pfMage = Math.max(0, Math.min(5, Math.round(opts?.balanceConfig?.perfectFitMageSpecial ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitMageSpecial)));
  const liquidHpScale = Math.max(0.6, Math.min(1.5, Number(opts?.balanceConfig?.liquidHpScale ?? DEFAULT_ARENA_BALANCE_CONFIG.liquidHpScale) || 1));
  const awakeningHpThreshold = Math.max(
    1,
    Math.min(8, Math.round(opts?.balanceConfig?.awakeningHpThreshold ?? DEFAULT_ARENA_BALANCE_CONFIG.awakeningHpThreshold ?? 3)),
  );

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
      equippedFirst.map((c) => hydrateCard(c, 'PLAYER', liquidHpScale)),
      RAW_FALLBACK_CARDS.map((r) => hydrateCard(r, 'PLAYER', liquidHpScale)),
    );
    playerHand = balanced.hand;
    playerReserve = balanced.reserve;
  }

  const { hand: partnerHand, reserve: partnerReserve } =
    mode === '2v2'
      ? buildBalancedPool(
          RAW_KAEL_POOL.map((r) => hydrateCard(r, 'PARTNER', liquidHpScale)),
          [],
        )
      : { hand: [], reserve: [] };

  const oppSource =
    opts?.customOpponentPool && opts.customOpponentPool.length >= 6
      ? opts.customOpponentPool.slice(0, 12)
      : RAW_VEX_POOL.slice(0, 6);
  const opponentPool = oppSource.slice(0, 6).map((raw) => hydrateCard(raw, 'PLAYER', liquidHpScale));
  const is2v2 = mode === '2v2';
  const opponentRank: PlayerRank = isFinalTrial ? 'ASCENDED' : (opts?.opponentRank ?? 'B');
  const opponentName =
    opts?.opponentName ?? (isFinalTrial ? '@FirstShadow' : is2v2 ? '@Vex & @Riven' : '@Vex');
  const opponentRankLabel =
    opts?.opponentRankLabel ??
    (isFinalTrial ? 'PANTHEON TRIAL' : is2v2 ? `${opponentRank}-RANK DUO` : `${opponentRank}-RANK`);
  const upsetBonus = opponentRank !== playerRank;
  const extractionChancePct = calculateShadowExtractionChance({
    upsetBonus,
    shadowMonarchLevel: opts?.shadowMonarchLevel ?? 0,
    turn: 1,
  });

  return {
    mode,
    turn: 1,
    maxTurns: opts?.unlimitedTurns ? (opts.maxTurns ?? 999) : (opts?.maxTurns ?? 4),
    unlimitedTurns: Boolean(opts?.unlimitedTurns),
    playerShadowPerfectFitUsed: false,
    opponentShadowPerfectFitUsed: false,
    perfectFitWarriorAtk: pfWarrior,
    perfectFitSentinelDef: pfSentinel,
    perfectFitMageSpecial: pfMage,
    awakeningHpThreshold,
    phase: is2v2 ? 'PRE_MATCH' : 'PLANNING',
    playerName,
    playerRank,
    playerWinStreak,
    partnerName: '@Kael',
    opponentName,
    opponentRank,
    opponentRankLabel,
    isFinalTrial,
    leaderSide: 'PLAYER',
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
    combatLog: is2v2
      ? [
          `PRE-MATCH (15s) · Flip Gate Rune Coin (Heads/Tails) or Auto-Choose Leader!`,
          `${playerName} & @Kael face ${opponentRankLabel} ${opponentName} (Shared ${baseCoreHp} HP).`,
        ]
      : [
          `${opts?.unlimitedTurns ? 'Turn 1' : 'Turn 1/4'} · Place cards into WARRIOR, SENTINEL & MAGE (class match = Perfect Fit).`,
          `${opponentName} is planning a hidden 3-card formation.`,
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
    activeScenarioRuleText: opts?.activeScenario?.hidden_rule_text,
    strictEquippedDeck,
    damagedCards: [],
  };
}

export function getLeaderRoleBanner(state: ColiseumDuelState): {
  leaderText: string;
  partnerText: string;
} {
  if (state.leaderSide === 'PLAYER') {
    return {
      leaderText: `LEADER: ${state.playerName} — COMMANDER`,
      partnerText: `PARTNER: ${state.partnerName} — TACTICIAN`,
    };
  }
  return {
    leaderText: `LEADER: ${state.partnerName} — COMMANDER`,
    partnerText: `PARTNER: ${state.playerName} — TACTICIAN`,
  };
}

export function resolvePreMatchCoinFlip(
  state: ColiseumDuelState,
  opts?: {
    call?: CoinFace;
    coinResult?: CoinFace;
    autoChoose?: boolean;
    forceWinner?: TeamCommanderSide;
  },
): ColiseumDuelState {
  if (state.phase !== 'PRE_MATCH') return state;
  const call: CoinFace = opts?.call ?? 'HEADS';
  const coinResult: CoinFace =
    opts?.coinResult ??
    (opts?.forceWinner === 'PARTNER'
      ? call === 'HEADS'
        ? 'TAILS'
        : 'HEADS'
      : call);
  const winner: TeamCommanderSide =
    opts?.forceWinner ?? (call === coinResult ? 'PLAYER' : 'PARTNER');
  const leaderName = winner === 'PLAYER' ? state.playerName : state.partnerName;
  const partnerName = winner === 'PLAYER' ? state.partnerName : state.playerName;
  const method = opts?.autoChoose ? 'AUTO_CHOOSE' : 'COIN_FLIP';

  const base: ColiseumDuelState = {
    ...state,
    phase: 'PLANNING',
    leaderSide: winner,
    leaderDecision: {
      method,
      winner,
      coinCall: call,
      coinResult,
      summary: opts?.autoChoose
        ? `Auto-Choose flipped ${coinResult} → ${leaderName} leads!`
        : `Called ${call} · Coin landed ${coinResult} → ${leaderName} leads!`,
    },
    combatLog: [
      `LEADER: ${leaderName} — COMMANDER · PARTNER: ${partnerName} — TACTICIAN`,
      winner === 'PLAYER'
        ? 'Assign 3 cards face-down or accept @Kael offer (+1 Resonance)!'
        : '@Kael commands board · Offer a card from your hand for +1 Resonance!',
    ],
  };

  return seedAiPartnerTurnAssist(base);
}

export function resolveClaimLeadershipClash(
  state: ColiseumDuelState,
  opts?: { bothClaim?: boolean },
): ColiseumDuelState {
  if (state.phase !== 'PRE_MATCH') return state;
  const bothClaim = opts?.bothClaim ?? true;
  if (!bothClaim) {
    return {
      ...state,
      phase: 'PLANNING',
      leaderSide: 'PLAYER',
      leaderDecision: {
        method: 'CLAIM_CLASH',
        winner: 'PLAYER',
        summary: `${state.playerName} claimed uncontested Leadership.`,
      },
      combatLog: [
        `LEADER: ${state.playerName} — COMMANDER · PARTNER: ${state.partnerName} — TACTICIAN`,
        'Assign 3 cards face-down or accept @Kael offer (+1 Resonance)!',
      ],
    };
  }

  const pCard = [...state.playerHand].sort((a, b) => b.atk + b.def - (a.atk + a.def))[0];
  const kCard = [...state.partnerHand].sort((a, b) => b.atk + b.def - (a.atk + a.def))[0];
  const pScore = (pCard?.atk ?? 0) + (pCard?.def ?? 0);
  const kScore = (kCard?.atk ?? 0) + (kCard?.def ?? 0);
  const winner: TeamCommanderSide = pScore >= kScore ? 'PLAYER' : 'PARTNER';
  const leaderName = winner === 'PLAYER' ? state.playerName : state.partnerName;

  const base: ColiseumDuelState = {
    ...state,
    phase: 'PLANNING',
    leaderSide: winner,
    leaderDecision: {
      method: 'CLAIM_CLASH',
      winner,
      playerCard: pCard,
      partnerCard: kCard,
      summary: `1-Card Clash: ${pCard?.name ?? 'Vanguard'} (${pScore}) vs ${kCard?.name ?? 'Partner'} (${kScore}) → ${leaderName} leads!`,
    },
    combatLog: [
      `CLAIM CLASH: ${leaderName} wins Leadership (${pScore} vs ${kScore})!`,
      winner === 'PLAYER'
        ? 'Deploy 3 cards or accept @Kael offer for +1 Tactician Resonance!'
        : '@Kael leads the board · Tap a card to OFFER TO LEADER!',
    ],
  };

  return seedAiPartnerTurnAssist(base);
}

export function seedAiPartnerTurnAssist(state: ColiseumDuelState): ColiseumDuelState {
  if (state.mode !== '2v2' || state.phase !== 'PLANNING') return state;
  if (state.leaderSide !== 'PLAYER') return state;
  if (state.partnerOffer) return state;

  // @Kael as Partner proactively offers a high-value unassigned card for an open (or wounded) slot
  const openOrWoundedRole =
    ROLE_SLOTS.find((r) => state.playerSlots[r] === null) ??
    ROLE_SLOTS.find((r) => {
      const c = state.playerSlots[r];
      return c !== null && c.currentHp < c.maxHp;
    }) ??
    'MAGE';

  const offerCard =
    state.partnerHand.find(
      (c) =>
        isCardAssignedToSlot(state.playerSlots, c.id) === null &&
        doesCardMatchRole(c, openOrWoundedRole),
    ) ??
    state.partnerHand.find((c) => isCardAssignedToSlot(state.playerSlots, c.id) === null);

  if (!offerCard) return state;

  const ping: StrategyPingId =
    openOrWoundedRole === 'WARRIOR'
      ? 'ALL_IN_WARRIOR'
      : openOrWoundedRole === 'SENTINEL'
        ? 'GUARD_UP'
        : 'MAGE_BUFF';

  return {
    ...state,
    partnerOffer: {
      card: offerCard,
      fromSide: 'PARTNER',
      targetRole: openOrWoundedRole,
      accepted: false,
    },
    activePings: state.activePings.includes(ping)
      ? state.activePings
      : [...state.activePings, ping],
  };
}

export function sendStrategyPing(
  state: ColiseumDuelState,
  ping: StrategyPingId,
): ColiseumDuelState {
  if (state.mode !== '2v2' || state.phase !== 'PLANNING') return state;
  const meta = STRATEGY_PINGS.find((p) => p.id === ping);
  const without = state.activePings.filter((p) => p !== ping);
  const nextPings = [...without.slice(-2), ping];

  return {
    ...state,
    activePings: nextPings,
    combatLog: [
      `STRATEGY PING: ${meta?.label ?? ping}!`,
      state.combatLog[1],
    ],
  };
}

export function offerPartnerCard(
  state: ColiseumDuelState,
  cardId: string,
  targetRole?: RoleSlot,
): ColiseumDuelState {
  if (state.mode !== '2v2' || state.phase !== 'PLANNING') return state;
  const fromPlayer = state.playerHand.find((c) => c.id === cardId);
  const fromPartner = state.partnerHand.find((c) => c.id === cardId);
  const card = fromPlayer ?? fromPartner;
  if (!card) return state;

  const fromSide: TeamCommanderSide = fromPlayer ? 'PLAYER' : 'PARTNER';
  const role = targetRole ?? getNativeRoleSlot(card);

  return {
    ...state,
    partnerOffer: {
      card,
      fromSide,
      targetRole: role,
      accepted: false,
    },
    selectedHandCardId: null,
    combatLog: [
      `${fromSide === 'PLAYER' ? state.playerName : state.partnerName} offers ${card.name} for ${role} (+1 Resonance)!`,
      state.leaderSide === 'PLAYER'
        ? `Tap ACCEPT OFFER on ${role} to deploy with +1 Special.`
        : `${state.partnerName} sees your offer — ready to deploy!`,
    ],
  };
}

export function acceptPartnerOffer(state: ColiseumDuelState): ColiseumDuelState {
  if (state.mode !== '2v2' || state.phase !== 'PLANNING' || !state.partnerOffer) return state;
  const { card, targetRole, accepted } = state.partnerOffer;
  if (accepted) return state;

  const existing = state.playerSlots[targetRole];
  let nextPlayerReserve = state.playerReserve;
  let nextPartnerReserve = state.partnerReserve;

  // In 2v2, replacing an existing board survivor returns the wounded survivor to its owner's reserve pool
  if (existing && state.playerSlotsLocked[targetRole]) {
    if (existing.ownerSide === 'PARTNER') {
      nextPartnerReserve = [...nextPartnerReserve, existing];
    } else {
      nextPlayerReserve = [...nextPlayerReserve, existing];
    }
  }

  const resonantCard: ArenaCard = {
    ...card,
    resonanceBonus: 1,
    statusTags: Array.from(new Set([...(card.statusTags ?? []), 'RESONANCE +1'])),
  };

  const nextSlots: FormationSlots = {
    ...state.playerSlots,
    [targetRole]: resonantCard,
  };

  // Clear lock flag on replaced slot so it flips face-down or enters freshly this turn
  const nextLocks: LockedSlotsMap = {
    ...state.playerSlotsLocked,
    [targetRole]: false,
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
      [targetRole]: true,
    },
    combatLog: [
      `RESONANCE ACTIVE! Accepted ${card.name} into ${targetRole} (+1 Special)!`,
      ROLE_SLOTS.every((r) => nextSlots[r] !== null)
        ? 'All 3 sockets armed — tap LOCK & CLASH!'
        : `Assign remaining ${ROLE_SLOTS.filter((r) => nextSlots[r] === null).join(' & ')}.`,
    ],
  };
}

export function swapLeaderAfterTurn2(state: ColiseumDuelState): ColiseumDuelState {
  if (
    state.mode !== '2v2' ||
    state.phase !== 'PLANNING' ||
    !state.canSwapLeader ||
    state.leaderSwappedAfterTurn2
  ) {
    return state;
  }

  const nextLeader: TeamCommanderSide = state.leaderSide === 'PLAYER' ? 'PARTNER' : 'PLAYER';
  const nextLeaderName = nextLeader === 'PLAYER' ? state.playerName : state.partnerName;
  const nextPartnerName = nextLeader === 'PLAYER' ? state.partnerName : state.playerName;

  const updated: ColiseumDuelState = {
    ...state,
    leaderSide: nextLeader,
    canSwapLeader: false,
    leaderSwappedAfterTurn2: true,
    partnerOffer: null,
    selectedHandCardId: null,
    combatLog: [
      `LEADER SWAPPED! ${nextLeaderName} now commands Turns 3–4!`,
      `${nextPartnerName} supports as Tactician (Card Offer +1 Special).`,
    ],
  };

  return seedAiPartnerTurnAssist(updated);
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

export function assignCardToRole(
  state: ColiseumDuelState,
  cardId: string,
  role: RoleSlot,
): ColiseumDuelState {
  if (state.phase !== 'PLANNING') return state;

  const isLockedSurvivor = state.playerSlotsLocked[role];

  const card =
    state.playerHand.find((c) => c.id === cardId) ??
    (state.mode === '2v2' ? state.partnerHand.find((c) => c.id === cardId) : undefined);
  if (!card) return state;

  // Shadow cards are 1x per duel wildcard vessels
  if (card.rarity === 'SHADOW') {
    const otherShadowInSlots = ROLE_SLOTS.some(
      (r) => state.playerSlots[r]?.rarity === 'SHADOW' && state.playerSlots[r]?.id !== card.id,
    );
    const otherShadowPlayed = state.playedCards.some(
      (c) => c.rarity === 'SHADOW' && c.id !== card.id,
    );
    if (otherShadowInSlots || otherShadowPlayed) {
      return {
        ...state,
        selectedHandCardId: null,
        combatLog: [
          `Shadow wildcard limit reached: only 1 Shadow card may enter each duel.`,
          state.combatLog[1],
        ],
      };
    }
  }

  let nextPlayerReserve = state.playerReserve;
  let nextPartnerReserve = state.partnerReserve;
  const nextLocks: LockedSlotsMap = { ...state.playerSlotsLocked };
  const nextSlots: FormationSlots = { ...state.playerSlots };

  // Replace existing survivor cleanly during any Planning turn (retire replaced survivor to reserve)
  if (isLockedSurvivor && nextSlots[role]) {
    const replaced = nextSlots[role]!;
    if (replaced.ownerSide === 'PARTNER') {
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

  const isPartnerCard = card.ownerSide === 'PARTNER';
  const placedCard: ArenaCard = isPartnerCard
    ? {
        ...card,
        resonanceBonus: 1,
        statusTags: Array.from(new Set([...(card.statusTags ?? []), 'RESONANCE +1'])),
      }
    : card;

  nextSlots[role] = placedCard;

  const isNativeFit = getNativeRoleSlot(card) === role;
  const isShadowFit = card.rarity === 'SHADOW' && !state.playerShadowPerfectFitUsed;
  const fitLabel = isNativeFit || isShadowFit ? 'Perfect Fit' : card.rarity === 'SHADOW' ? 'Wildcard' : 'Off-Role';

  return {
    ...state,
    playerSlots: nextSlots,
    playerSlotsLocked: nextLocks,
    playerReserve: nextPlayerReserve,
    partnerReserve: nextPartnerReserve,
    resonanceSlotsThisTurn: isPartnerCard
      ? { ...state.resonanceSlotsThisTurn, [role]: true }
      : state.resonanceSlotsThisTurn,
    selectedHandCardId: null,
    combatLog: [
      isLockedSurvivor
        ? `Replaced ${role} with ${card.name} (${fitLabel}) face-down.`
        : `Placed ${card.name} in ${role} (${fitLabel}) face-down.`,
      ROLE_SLOTS.every((r) => nextSlots[r] !== null)
        ? 'All 3 sockets armed — tap END TURN to clash!'
        : `Place remaining sockets or press END TURN anytime.`,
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

  let nextPlayerReserve = state.playerReserve;
  let nextPartnerReserve = state.partnerReserve;
  if (wasLockedSurvivor) {
    if (existing.ownerSide === 'PARTNER') {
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
      wasLockedSurvivor
        ? `Retreated ${existing.name} from ${role} slot to reserve.`
        : `Removed ${existing.name} from ${role} slot.`,
      'Select another card or press END TURN anytime.',
    ],
  };
}

export function autoFillFormation(state: ColiseumDuelState): ColiseumDuelState {
  if (state.phase !== 'PLANNING') return state;
  let working = state;

  // In 2v2, if a Partner offer is pending for an open slot, Leader/auto-assign accepts it first
  if (working.mode === '2v2' && working.partnerOffer && !working.partnerOffer.accepted) {
    const targetRole = working.partnerOffer.targetRole;
    if (working.playerSlots[targetRole] === null) {
      working = acceptPartnerOffer(working);
    }
  }

  for (const role of ROLE_SLOTS) {
    if (working.playerSlots[role]) continue;
    const primaryPool =
      working.mode === '2v2' && working.leaderSide === 'PARTNER'
        ? working.partnerHand.filter((c) => isCardAssignedToSlot(working.playerSlots, c.id) === null)
        : getUnassignedHandCards(working);
    const secondaryPool =
      working.mode === '2v2'
        ? working.leaderSide === 'PARTNER'
          ? getUnassignedHandCards(working)
          : working.partnerHand.filter((c) => isCardAssignedToSlot(working.playerSlots, c.id) === null)
        : [];
    const combined = [...primaryPool, ...secondaryPool];
    const match = combined.find((c) => doesCardMatchRole(c, role)) ?? combined[0];
    if (match) {
      working = assignCardToRole(working, match.id, role);
    }
  }
  return working;
}

export function chooseOpponentFormation(
  state: ColiseumDuelState,
): Record<RoleSlot, ArenaCard> {
  const lockedSurvivors = state.opponentSlots;
  const alivePool = state.opponentPool.filter((c) => !c.defeated && c.currentHp > 0);
  const sourcePool = alivePool.length >= 3 ? alivePool : [...alivePool, ...state.opponentPool];
  const offset = (state.turn - 1) % Math.max(1, sourcePool.length);
  const rotated = [...sourcePool.slice(offset), ...sourcePool.slice(0, offset)];

  const used = new Set<string>();
  for (const role of ROLE_SLOTS) {
    if (state.opponentSlotsLocked[role] && lockedSurvivors[role]) {
      used.add(lockedSurvivors[role]!.id);
    }
  }

  const pickForRole = (role: RoleSlot): ArenaCard => {
    if (state.opponentSlotsLocked[role] && lockedSurvivors[role]) {
      return lockedSurvivors[role]!;
    }
    const exact = rotated.find((c) => !used.has(c.id) && doesCardMatchRole(c, role));
    const fallback = rotated.find((c) => !used.has(c.id)) ?? sourcePool[0]!;
    const picked = exact ?? fallback;
    used.add(picked.id);
    return picked;
  };

  return {
    WARRIOR: pickForRole('WARRIOR'),
    SENTINEL: pickForRole('SENTINEL'),
    MAGE: pickForRole('MAGE'),
  };
}

export function endPlanningPhase(
  state: ColiseumDuelState,
  opts?: { allowAutoFill?: boolean },
): ColiseumDuelState {
  if (state.phase !== 'PLANNING') return state;
  const shouldAutoFill =
    Boolean(opts?.allowAutoFill) || (state.mode === '2v2' && state.leaderSide === 'PARTNER');
  const filledState = shouldAutoFill ? autoFillFormation(state) : state;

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
  const nextPartnerHand = filledState.partnerHand.filter((c) => !newlyDeployedIds.has(c.id));

  const newlyDeployedOppIds = new Set(
    ROLE_SLOTS.filter((r) => !filledState.opponentSlotsLocked[r]).map((r) => opponentFormation[r].id),
  );
  const nextOppPool = filledState.opponentPool.filter((c) => !newlyDeployedOppIds.has(c.id));

  return {
    ...filledState,
    phase: 'REVEAL',
    playerHand: nextPlayerHand,
    partnerHand: nextPartnerHand,
    opponentPool: nextOppPool,
    pendingPlayerFormation: playerFormation,
    pendingOpponentFormation: opponentFormation,
    combatLog: [
      `Both commanders lock formations — REVEALING...`,
      `WARRIOR · SENTINEL · MAGE prepare simultaneous clash!`,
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
  const registry = opts?.effectRegistry;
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

  const warResonance = state.mode === '2v2' && Boolean(state.resonanceSlotsThisTurn.WARRIOR || pForm.WARRIOR?.resonanceBonus) ? 1 : 0;
  const senResonance = state.mode === '2v2' && Boolean(state.resonanceSlotsThisTurn.SENTINEL || pForm.SENTINEL?.resonanceBonus) ? 1 : 0;
  const mageResonance = state.mode === '2v2' && Boolean(state.resonanceSlotsThisTurn.MAGE || pForm.MAGE?.resonanceBonus) ? 1 : 0;
  const resonanceTriggered = warResonance > 0 || senResonance > 0 || mageResonance > 0;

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

  if (resonanceTriggered) {
    triggeredEffects.push({
      side: 'PLAYER',
      badge: 'RESONANCE +1',
      text: `Tactician Partner offer boosted Special (+1)!`,
      tone: 'cyan',
    });
  }

  if (pMage && cardHasActiveEffect(pMage)) {
    if (pMage.special === 'Heal') {
      pHeal += 2 + mageEscBonus + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'HEAL',
        text: `+${pHeal} Core HP & +${2 + mageResonance + pMageFitBonus} Card HP`,
        tone: 'emerald',
      });
    } else if (pMage.special === 'Shield') {
      pSentinelBuff += 2 + mageEscBonus + mageResonance + pMageFitBonus;
      pShieldGrant += 2 + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'SHIELD',
        text: `+${pSentinelBuff} Guard DEF & +${pShieldGrant} Ward`,
        tone: 'cyan',
      });
    } else if (pMage.special === 'Drain') {
      pWarriorBuff += 1 + mageEscBonus + mageResonance + pMageFitBonus;
      oWarriorBuff -= 1;
      pHeal += 1 + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'DRAIN',
        text: `+${1 + mageEscBonus + mageResonance + pMageFitBonus} ATK, -1 foe ATK, +${1 + mageResonance + pMageFitBonus} HP`,
        tone: 'violet',
      });
    } else if (pMage.special === 'Steal') {
      enemyGuardStolen = true;
      pWarriorBuff += 1 + mageEscBonus + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'STEAL',
        text: `Stole enemy Guard DEF bonus (+${1 + mageEscBonus + mageResonance + pMageFitBonus} ATK)`,
        tone: 'amber',
      });
    } else {
      pWarriorEmpowered = true;
      pWarriorBuff += 2 + mageEscBonus + mageResonance + pMageFitBonus;
      triggeredEffects.push({
        side: 'PLAYER',
        badge: 'EMPOWER',
        text: `+${2 + mageEscBonus + mageResonance + pMageFitBonus} Warrior ATK surge`,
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

  const applyRegistryEffectForSide = (card: ArenaCard, side: 'PLAYER' | 'OPPONENT') => {
    if (!card.effectId || !registry) return;
    const eff = registry[card.effectId];
    if (!eff || !eff.enabled) return;
    if (eff.trigger_phase !== 'PHASE_1_AUTO_CLASH' && eff.trigger_phase !== 'PHASE_2_FLEX' && eff.trigger_phase !== 'POST_CLASH' && eff.trigger_phase !== 'ON_DEATH') {
      return;
    }
    const p = eff.params ?? {};
    const sign = side === 'PLAYER' ? 1 : -1;

    if (eff.trigger_phase === 'ON_DEATH') {
      const shard = Math.max(0, Math.min(3, Math.round(p.onDeathAtkShard ?? p.atkBoost ?? 1)));
      if (side === 'PLAYER') pOnDeathAtkShard += shard;
      else oOnDeathAtkShard += shard;
      return;
    }

    if (p.atkBoost) {
      if (eff.target === 'ENEMY') {
        if (side === 'PLAYER') oWarriorBuff += p.atkBoost;
        else pWarriorBuff += p.atkBoost;
      } else {
        if (side === 'PLAYER') pWarriorBuff += p.atkBoost;
        else oWarriorBuff += p.atkBoost;
      }
    }
    if (p.defBoost) {
      if (eff.target === 'ENEMY') {
        if (side === 'PLAYER') oSentinelBuff += p.defBoost;
        else pSentinelBuff += p.defBoost;
      } else {
        if (side === 'PLAYER') pSentinelBuff += p.defBoost;
        else oSentinelBuff += p.defBoost;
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
    if (p.cardHeal) {
      if (side === 'PLAYER') pCustomCardHeal += p.cardHeal;
      else oCustomCardHeal += p.cardHeal;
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
    if (p.chainBonus && (state.mode === '2v2' || state.turn >= 2)) {
      if (side === 'PLAYER') pWarriorBuff += p.chainBonus;
      else oWarriorBuff += p.chainBonus;
    }
    if (p.piercePct && p.piercePct > 0) {
      if (side === 'PLAYER') pCustomPiercePct = Math.max(pCustomPiercePct ?? 0, Math.min(75, p.piercePct));
      else oCustomPiercePct = Math.max(oCustomPiercePct ?? 0, Math.min(75, p.piercePct));
    }
    if (p.recoil) {
      if (side === 'PLAYER') pMythicRecoil += p.recoil;
      else oMythicRecoil += p.recoil;
    }

    void sign;
    triggeredEffects.push({
      side,
      badge: eff.name.toUpperCase().slice(0, 18),
      text: `${card.name}: ${eff.description_template}`,
      tone: side === 'PLAYER' ? 'violet' : 'amber',
    });
  };

  for (const card of [pForm.WARRIOR, pForm.SENTINEL, pForm.MAGE]) {
    if (card) applyRegistryEffectForSide(card, 'PLAYER');
  }
  for (const card of [oForm.WARRIOR, oForm.SENTINEL, oForm.MAGE]) {
    if (card) applyRegistryEffectForSide(card, 'OPPONENT');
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

  const pfWarAtk = state.perfectFitWarriorAtk ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitWarriorAtk;
  const pfSenDef = state.perfectFitSentinelDef ?? DEFAULT_ARENA_BALANCE_CONFIG.perfectFitSentinelDef;

  const pWarFrozenDelta = pWar?.penaltyTag ? getEffectiveCardAtk(pWar) - pWar.atk : 0;
  const pWarRoleDelta = pWarFit.perfectFit ? pfWarAtk : 0;
  const pWarEscDelta = pWar && escalationActive ? 2 : 0;
  const pWarAwakeDelta = pWar && playerAwakened ? 2 : 0;
  const pWarDoubleDelta = pWar ? (cardHasActiveEffect(pWar) && pWar.special === 'Double Attack' ? 2 : 0) + warResonance : 0;
  const pWarEmpowerDelta = pWar && pWarriorEmpowered ? 2 : 0;

  const pWarMods: ClashStatModifier[] = pWar
    ? [
        ...(pWarFrozenDelta !== 0 ? [{ label: 'Frozen', delta: pWarFrozenDelta }] : []),
        ...(pWarRoleDelta !== 0 ? [{ label: 'Perfect Fit', delta: pWarRoleDelta }] : []),
        ...(pWarDoubleDelta !== 0 ? [{ label: cardHasActiveEffect(pWar) && pWar.special === 'Double Attack' ? '2x Strike' : 'Resonance', delta: pWarDoubleDelta }] : []),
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

  // Sentinels DEF mods (+1 Perfect Fit, +1 Resonance on Sentinel Special if Partner offered Sentinel)
  const pSenFrozenDelta = pSen?.penaltyTag ? getEffectiveCardDef(pSen) - pSen.def : 0;
  const pSenGuardDelta = !playerGuardStolen && pSenFit.perfectFit ? pfSenDef : 0;
  const pSenEscDelta = pSen && escalationActive ? 2 : 0;
  const pSenAwakeDelta = pSen && playerAwakened ? 2 : 0;
  const pSenResDelta = pSen && cardHasActiveEffect(pSen) && pSen.special === 'Shield' ? senResonance : 0;
  const pSenMods: ClashStatModifier[] = pSen
    ? [
        ...(pSenFrozenDelta !== 0 ? [{ label: 'Frozen', delta: pSenFrozenDelta }] : []),
        ...(pSenGuardDelta !== 0 ? [{ label: 'Perfect Fit', delta: pSenGuardDelta }] : []),
        ...(pSentinelBuff !== 0 ? [{ label: 'Shield', delta: pSentinelBuff }] : []),
        ...(pSenResDelta !== 0 ? [{ label: 'Resonance', delta: pSenResDelta }] : []),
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
  const pMagePower = pMage
    ? getEffectiveCardAtk(pMage) + getEffectiveCardDef(pMage) + pMageFitBonus + mageEscBonus + mageResonance
    : 0;
  const oMagePower = oMage
    ? getEffectiveCardAtk(oMage) + getEffectiveCardDef(oMage) + oMageFitBonus + mageEscBonus
    : 0;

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

  const pHealCardBonus = (pMage && cardHasActiveEffect(pMage) && pMage.special === 'Heal' ? 2 + mageResonance + pMageFitBonus : 0) + pCustomCardHeal;
  const oHealCardBonus = (oMage && cardHasActiveEffect(oMage) && oMage.special === 'Heal' ? 2 + oMageFitBonus : 0) + oCustomCardHeal;

  const buildPostClashCard = (
    card: ArenaCard | null,
    role: RoleSlot,
    rawAfterHp: number,
    healBonus: number,
    side: 'PLAYER' | 'OPPONENT',
    isExposed: boolean,
  ): ArenaCard | null => {
    if (!card) return null;
    const healedHp = rawAfterHp <= 0 ? 0 : Math.min(card.maxHp, rawAfterHp + healBonus);
    const defeated = healedHp <= 0;
    const tags: string[] = [];
    if (card.penaltyTag) tags.push(card.penaltyTag);
    if (!defeated) {
      if (healedHp <= 3) tags.push('WOUNDED');
      if (isExposed) tags.push('EXPOSED');
      if (card.resonanceBonus && state.mode === '2v2') tags.push('RESONANCE +1');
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
      ? `Survivors hold board! ${newOppGraveEntries.length > 0 ? `${state.opponentName} lost ${newOppGraveEntries.length} card(s).` : `${state.opponentName} took -${totalCoreDamageToOpponent} Core HP.`}`
      : clashWinner === 'OPPONENT'
        ? `Formation battered (${newPlayerGraveEntries.length} shattered to Graveyard). Took -${totalCoreDamageToPlayer} Core.`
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
    resonanceTriggered,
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
  const emptySlotsNeeded = ROLE_SLOTS.filter((r) => state.playerSlots[r] === null).length;
  const totalAvailableToTeam =
    state.playerHand.length +
    state.playerReserve.length +
    (state.mode === '2v2' ? state.partnerHand.length + state.partnerReserve.length : 0);
  const insufficientCards = !state.unlimitedTurns && totalAvailableToTeam < emptySlotsNeeded;

  if (koReached || maxTurnsReached || insufficientCards) {
    const isDraw =
      !insufficientCards &&
      ((state.playerHp <= 0 && state.opponentHp <= 0) ||
        (state.playerHp > 0 && state.playerHp === state.opponentHp));
    const playerWon =
      !isDraw &&
      (state.opponentHp <= 0 ||
        (state.playerHp > 0 && !insufficientCards && state.playerHp > state.opponentHp));

    const is2v2 = state.mode === '2v2';
    const coresReward = isDraw ? 20 : is2v2 ? (playerWon ? 70 : 18) : playerWon ? 60 : 12;
    const mvpBonusCores = is2v2 && playerWon ? 10 : 0;
    const rpCalc = calculateRpChange({
      won: playerWon,
      isDraw,
      playerRank: state.playerRank,
      opponentRank: state.opponentRank,
      winStreak: state.playerWinStreak,
      is2v2,
    });
    const rpReward = rpCalc.rpDelta;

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
    if (opts?.effectRegistry) {
      for (const c of state.playedCards) {
        if (c.effectId && opts.effectRegistry[c.effectId]?.enabled) {
          const eff = opts.effectRegistry[c.effectId]!;
          if (eff.trigger_phase === 'ON_EXTRACT' && eff.params?.extractionBoost) {
            extractBoostFromRegistry += eff.params.extractionBoost;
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
    for (const c of [...state.playerHand, ...state.playerReserve]) {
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
          ? `DRAW · Even stalemate vs ${state.opponentName}. 0 RP`
          : playerWon
            ? is2v2
              ? `2v2 VICTORY · ${state.playerName} & ${state.partnerName} win! +${rpReward} RP (+${mvpBonusCores} MVP Cores)`
              : `VICTORY · ${state.playerName} defeated ${state.opponentName}! +${rpReward} RP · +${coresReward} Cores`
            : `DEFEAT · ${state.opponentName} broke the formation (${rpReward} RP).`,
        playerWon
          ? extractedShadow
            ? `Sovereign's Echo ready: extract ${defeatedFoe!.name} (-20% Frozen)`
            : echoEquipped
              ? 'No unextracted enemy card destroyed this duel.'
              : "Equip Sovereign's Echo in Passive Skills to extract defeated foes."
          : 'Retreat & reinforce your Shadow Arsenal.',
      ],
    };
  }

  // Surviving cards stay on board! Auto-draw next cards from reserve so Active Hand stays <= 3 cards max.
  // In non-persistent unlimitedTurns preview/test mode only, recycle graveyard vessels if reserves deplete.
  let sourcePlayerReserve = [...state.playerReserve];
  if (
    state.unlimitedTurns &&
    !state.strictEquippedDeck &&
    state.playerHand.length + sourcePlayerReserve.length < 3 &&
    state.playerGraveyard.length > 0
  ) {
    const recycled = state.playerGraveyard.map((g) => ({
      ...g.card,
      currentHp: g.card.maxHp,
      defeated: false,
    }));
    sourcePlayerReserve = [...sourcePlayerReserve, ...recycled];
  }

  let sourceOpponentPool = [...state.opponentPool];
  if (state.unlimitedTurns && sourceOpponentPool.length < 3 && state.opponentGraveyard.length > 0) {
    const recycledOpp = state.opponentGraveyard.map((g) => ({
      ...g.card,
      currentHp: g.card.maxHp,
      defeated: false,
    }));
    sourceOpponentPool = [...sourceOpponentPool, ...recycledOpp];
  }

  const playerNeed = Math.max(0, ACTIVE_HAND_LIMIT - state.playerHand.length);
  const playerDrawn = sourcePlayerReserve.slice(0, playerNeed);
  const nextPlayerReserve = sourcePlayerReserve.slice(playerNeed);
  const nextHand = [...state.playerHand, ...playerDrawn].slice(0, ACTIVE_HAND_LIMIT);

  const partnerNeed = state.mode === '2v2' ? Math.max(0, ACTIVE_HAND_LIMIT - state.partnerHand.length) : 0;
  const partnerDrawn = state.partnerReserve.slice(0, partnerNeed);
  const nextPartnerReserve = state.partnerReserve.slice(partnerNeed);
  const nextPartnerHand = [...state.partnerHand, ...partnerDrawn].slice(0, ACTIVE_HAND_LIMIT);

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
  const enableSwapAfterTurn2 =
    state.mode === '2v2' && nextTurn >= 3 && !state.leaderSwappedAfterTurn2;

  const nextState: ColiseumDuelState = {
    ...state,
    turn: nextTurn,
    phase: 'PLANNING',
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
      nextTurn === 3
        ? state.mode === '2v2'
          ? `TURN 3 ESCALATION · SWAP LEADER UNLOCKED (+2 WAR · +1 MAG · +2 SEN)`
          : `TURN 3 ESCALATION · WARRIOR +2 ATK · MAGE +1 BUFF · SENTINEL +2 DEF`
        : openSlots.length > 0
          ? `Fill destroyed slot(s): ${openSlots.join(', ')}`
          : `Survivors hold! Tap LOCK & CLASH or swap wounded`,
      state.playerHp <= (state.awakeningHpThreshold ?? DEFAULT_ARENA_BALANCE_CONFIG.awakeningHpThreshold ?? 3)
        ? `AWAKENING ACTIVE! +2 ATK / +2 DEF surge on ${state.playerName}.`
        : state.lastClash?.logLines[0] ?? 'Surviving cards stay on the board.',
    ],
  };

  return seedAiPartnerTurnAssist(clearTemporaryPhaseSkillModifiers(nextState));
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
  const matchesScope = (card: ArenaCard) => {
    if (skill.target_scope === 'ALL') return true;
    return getNativeRoleSlot(card) === skill.target_scope;
  };

  const collectFriendlyCandidates = (): ArenaCard[] => {
    const seen = new Set<string>();
    const out: ArenaCard[] = [];
    for (const r of ROLE_SLOTS) {
      const c = state.playerSlots[r];
      if (c && !seen.has(c.id) && matchesScope(c)) {
        seen.add(c.id);
        out.push(c);
      }
    }
    for (const c of state.playerHand) {
      if (!seen.has(c.id) && matchesScope(c)) {
        seen.add(c.id);
        out.push(c);
      }
    }
    return out;
  };

  const pickFriendlyTargets = (): ArenaCard[] => {
    const pool = collectFriendlyCandidates();
    const reqIds = (input.friendlyCardIds ?? []).filter((id) => pool.some((c) => c.id === id));
    if (reqIds.length > 0) {
      return reqIds.slice(0, maxTargets).map((id) => pool.find((c) => c.id === id)!);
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

  // A. HEALING SKILL
  if (skill.effect_type === 'HEALING') {
    const targets = pickFriendlyTargets();
    const coreHeal = Math.max(0, Math.min(12, Math.floor(skill.core_heal ?? 0)));
    const healAmt = Math.max(0, Math.min(20, Math.floor(skill.heal_per_card ?? 0)));
    if (targets.length === 0 && coreHeal === 0) {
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
    const nextCoreHp = Math.min(state.playerMaxHp, state.playerHp + coreHeal);
    const plaque = healAmt > 0 ? `+${healAmt} HP` : `+${coreHeal} CORE`;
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
      summary: `Healed ${healedCount || targets.length} ally (+${healAmt} HP)${coreHeal > 0 ? ` · +${coreHeal} Core` : ''}`,
      timestamp: nowMs,
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation,
      nextDuel: {
        ...state,
        ...mapped,
        playerHp: nextCoreHp,
        usedSkillIdsDuel: nextUsedDuel,
        usedSkillIdsPhase: nextUsedPhase,
        lastSkillActivation: activation,
        combatLog: [`${skill.name}: ${activation.summary}`, state.combatLog[0]],
      },
    };
  }

  // B. BOOSTER SKILL
  if (skill.effect_type === 'BOOSTER') {
    const targets = pickFriendlyTargets();
    if (targets.length === 0) {
      return { ok: false, error: 'No eligible friendly target to boost.', nextDuel: state };
    }
    const stat: SkillBoostStat = skill.stat_type ?? 'ATK';
    const boostAmt = Math.max(1, Math.min(10, Math.floor(skill.boost_amount ?? 1)));
    const targetSet = new Set(targets.map((t) => t.id));
    const newBuffs: TempSkillStatBuff[] = [];
    const recordedBuffIds = new Set<string>();
    const mapped = mapPlayerCards((c) => {
      if (!targetSet.has(c.id)) return c;
      if (!recordedBuffIds.has(c.id)) {
        recordedBuffIds.add(c.id);
        newBuffs.push({
          cardId: c.id,
          side: 'PLAYER',
          stat,
          delta: boostAmt,
          duration: skill.duration,
          skillId: skill.skill_id,
          skillName: skill.name,
        });
      }
      if (stat === 'ATK') return { ...c, atk: c.atk + boostAmt };
      if (stat === 'DEF') return { ...c, def: c.def + boostAmt };
      return { ...c, currentHp: Math.min(c.maxHp + boostAmt, c.currentHp + boostAmt) };
    });
    const plaque = `+${boostAmt} ${stat}`;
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
      summary: `${plaque} on ${targets.length} ally (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})`,
      timestamp: nowMs,
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation,
      nextDuel: {
        ...state,
        ...mapped,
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

  // C2. STANCE II — NERF
  const enemyCandidates = ROLE_SLOTS.map((r) => state.opponentSlots[r]).filter(
    (c): c is ArenaCard => c !== null,
  );
  const targetEnemy =
    enemyCandidates.find((c) => c.id === input.enemyCardId) ??
    (input.enemySlotRole ? state.opponentSlots[input.enemySlotRole] : null) ??
    enemyCandidates[0] ??
    null;
  if (!targetEnemy) {
    return { ok: false, error: 'No enemy card on the board to nerf.', nextDuel: state };
  }
  const stat: SkillBoostStat = input.nerfStat ?? skill.stat_type ?? 'DEF';
  const reduction = Math.max(1, Math.min(10, Math.floor(skill.reduction_amount ?? 2)));
  const appliedDelta =
    stat === 'ATK'
      ? Math.max(0, targetEnemy.atk - Math.max(1, targetEnemy.atk - reduction))
      : stat === 'DEF'
        ? Math.max(0, targetEnemy.def - Math.max(0, targetEnemy.def - reduction))
        : Math.max(0, targetEnemy.currentHp - Math.max(1, targetEnemy.currentHp - reduction));
  const applyNerf = (c: ArenaCard | null): ArenaCard | null => {
    if (!c || c.id !== targetEnemy.id) return c;
    if (stat === 'ATK') {
      return { ...c, atk: Math.max(1, c.atk - appliedDelta) };
    }
    if (stat === 'DEF') {
      return { ...c, def: Math.max(0, c.def - appliedDelta) };
    }
    return { ...c, currentHp: Math.max(1, c.currentHp - appliedDelta) };
  };
  const plaque = `-${appliedDelta} ${stat}`;
  const activation: DuelSkillActivationRecord = {
    id: `skact-${nowMs}-${skill.skill_id}`,
    skillId: skill.skill_id,
    skillName: skill.name,
    effectType: 'STANCE_NERF',
    iconKey: skill.icon_key,
    plaque,
    tone: 'crimson',
    targetCardIds: [targetEnemy.id],
    cooldownStartedSec,
    summary: `${targetEnemy.name} ${plaque} (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})`,
    timestamp: nowMs,
  };
  return {
    ok: true,
    cooldownUntilMs,
    activation,
    nextDuel: {
      ...state,
      opponentSlots: {
        WARRIOR: applyNerf(state.opponentSlots.WARRIOR),
        SENTINEL: applyNerf(state.opponentSlots.SENTINEL),
        MAGE: applyNerf(state.opponentSlots.MAGE),
      },
      usedSkillIdsDuel: nextUsedDuel,
      usedSkillIdsPhase: nextUsedPhase,
      tempStatBuffs:
        appliedDelta > 0
          ? [
              ...(state.tempStatBuffs ?? []),
              {
                cardId: targetEnemy.id,
                side: 'OPPONENT',
                stat,
                delta: -appliedDelta,
                duration: skill.duration,
                skillId: skill.skill_id,
                skillName: skill.name,
              },
            ]
          : state.tempStatBuffs,
      lastSkillActivation: activation,
      combatLog: [`${skill.name}: ${activation.summary}`, state.combatLog[0]],
    },
  };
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
  const matchesScope = (card: ArenaCard) => {
    if (skill.target_scope === 'ALL') return true;
    return getNativeRoleSlot(card) === skill.target_scope;
  };

  const collectFriendlyCandidates = (): ArenaCard[] => {
    const seen = new Set<string>();
    const out: ArenaCard[] = [];
    for (const r of ROLE_SLOTS) {
      const c = state.playerSlots[r];
      if (c && !seen.has(c.id) && matchesScope(c)) {
        seen.add(c.id);
        out.push(c);
      }
    }
    for (const c of state.playerHand) {
      if (!seen.has(c.id) && matchesScope(c)) {
        seen.add(c.id);
        out.push(c);
      }
    }
    return out;
  };

  const pickFriendlyTargets = (): ArenaCard[] => {
    const pool = collectFriendlyCandidates();
    const reqIds = (input.friendlyCardIds ?? []).filter((id) => pool.some((c) => c.id === id));
    if (reqIds.length > 0) {
      return reqIds.slice(0, maxTargets).map((id) => pool.find((c) => c.id === id)!);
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

  // A. HEALING SKILL
  if (skill.effect_type === 'HEALING') {
    const targets = pickFriendlyTargets();
    const coreHeal = Math.max(0, Math.min(12, Math.floor(skill.core_heal ?? 0)));
    const healAmt = Math.max(0, Math.min(20, Math.floor(skill.heal_per_card ?? 0)));
    if (targets.length === 0 && coreHeal === 0) {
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
    const nextCoreHp = Math.min(state.playerMaxHp, state.playerHp + coreHeal);
    const plaque = healAmt > 0 ? `+${healAmt} HP` : `+${coreHeal} CORE`;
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
      summary: `Healed ${healedCount || targets.length} ally (+${healAmt} HP)${coreHeal > 0 ? ` · +${coreHeal} Core` : ''}`,
      timestamp: nowMs,
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation,
      nextDuel: {
        ...state,
        ...mapped,
        playerHp: nextCoreHp,
        usedSkillIdsDuel: nextUsedDuel,
        usedSkillIdsPhase: nextUsedPhase,
        lastSkillActivation: activation,
        combatLog: [`${skill.name}: ${activation.summary}`, state.combatLog[0]],
      },
    };
  }

  // B. BOOSTER SKILL
  if (skill.effect_type === 'BOOSTER') {
    const targets = pickFriendlyTargets();
    if (targets.length === 0) {
      return { ok: false, error: 'No eligible friendly target to boost.', nextDuel: state };
    }
    const stat: SkillBoostStat = skill.stat_type ?? 'ATK';
    const boostAmt = Math.max(1, Math.min(10, Math.floor(skill.boost_amount ?? 1)));
    const targetSet = new Set(targets.map((t) => t.id));
    const newBuffs: TempSkillStatBuff[] = [];
    const recordedBuffIds = new Set<string>();
    const mapped = mapPlayerCards((c) => {
      if (!targetSet.has(c.id)) return c;
      if (!recordedBuffIds.has(c.id)) {
        recordedBuffIds.add(c.id);
        newBuffs.push({
          cardId: c.id,
          side: 'PLAYER',
          stat,
          delta: boostAmt,
          duration: skill.duration,
          skillId: skill.skill_id,
          skillName: skill.name,
        });
      }
      if (stat === 'ATK') return { ...c, atk: c.atk + boostAmt };
      if (stat === 'DEF') return { ...c, def: c.def + boostAmt };
      return { ...c, currentHp: Math.min(c.maxHp + boostAmt, c.currentHp + boostAmt) };
    });
    const plaque = `+${boostAmt} ${stat}`;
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
      summary: `${plaque} on ${targets.length} ally (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})`,
      timestamp: nowMs,
    };
    return {
      ok: true,
      cooldownUntilMs,
      activation,
      nextDuel: {
        ...state,
        ...mapped,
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

  // C2. STANCE II — NERF
  const enemyCandidates = ROLE_SLOTS.map((r) => state.opponentSlots[r]).filter(
    (c): c is ArenaCard => c !== null,
  );
  const targetEnemy =
    enemyCandidates.find((c) => c.id === input.enemyCardId) ??
    (input.enemySlotRole ? state.opponentSlots[input.enemySlotRole] : null) ??
    enemyCandidates[0] ??
    null;
  if (!targetEnemy) {
    return { ok: false, error: 'No enemy card on the board to nerf.', nextDuel: state };
  }
  const stat: SkillBoostStat = input.nerfStat ?? skill.stat_type ?? 'DEF';
  const reduction = Math.max(1, Math.min(10, Math.floor(skill.reduction_amount ?? 2)));
  const appliedDelta =
    stat === 'ATK'
      ? Math.max(0, targetEnemy.atk - Math.max(1, targetEnemy.atk - reduction))
      : stat === 'DEF'
        ? Math.max(0, targetEnemy.def - Math.max(0, targetEnemy.def - reduction))
        : Math.max(0, targetEnemy.currentHp - Math.max(1, targetEnemy.currentHp - reduction));
  const applyNerf = (c: ArenaCard | null): ArenaCard | null => {
    if (!c || c.id !== targetEnemy.id) return c;
    if (stat === 'ATK') {
      return { ...c, atk: Math.max(1, c.atk - appliedDelta) };
    }
    if (stat === 'DEF') {
      return { ...c, def: Math.max(0, c.def - appliedDelta) };
    }
    return { ...c, currentHp: Math.max(1, c.currentHp - appliedDelta) };
  };
  const plaque = `-${appliedDelta} ${stat}`;
  const activation: DuelSkillActivationRecord = {
    id: `skact-${nowMs}-${skill.skill_id}`,
    skillId: skill.skill_id,
    skillName: skill.name,
    effectType: 'STANCE_NERF',
    iconKey: skill.icon_key,
    plaque,
    tone: 'crimson',
    targetCardIds: [targetEnemy.id],
    cooldownStartedSec,
    summary: `${targetEnemy.name} ${plaque} (${skill.duration === 'DUEL' ? 'Duel' : 'Phase'})`,
    timestamp: nowMs,
  };
  return {
    ok: true,
    cooldownUntilMs,
    activation,
    nextDuel: {
      ...state,
      opponentSlots: {
        WARRIOR: applyNerf(state.opponentSlots.WARRIOR),
        SENTINEL: applyNerf(state.opponentSlots.SENTINEL),
        MAGE: applyNerf(state.opponentSlots.MAGE),
      },
      usedSkillIdsDuel: nextUsedDuel,
      usedSkillIdsPhase: nextUsedPhase,
      tempStatBuffs:
        appliedDelta > 0
          ? [
              ...(state.tempStatBuffs ?? []),
              {
                cardId: targetEnemy.id,
                side: 'OPPONENT',
                stat,
                delta: -appliedDelta,
                duration: skill.duration,
                skillId: skill.skill_id,
                skillName: skill.name,
              },
            ]
          : state.tempStatBuffs,
      lastSkillActivation: activation,
      combatLog: [`${skill.name}: ${activation.summary}`, state.combatLog[0]],
    },
  };
}

