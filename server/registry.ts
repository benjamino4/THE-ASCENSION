import crypto from 'node:crypto';
import type {
  DynamicEffectDef,
  EffectParams,
  EffectTarget,
  EffectTriggerPhase,
  ScenarioRuleModifier,
} from '../src/arenaEngine.ts';
import {
  ALL_CARD_ART_MOTIF_KEYS,
  CARD_ELEMENTS,
  DEFAULT_GAME_CONFIG,
  DEFAULT_PACK_CONFIG,
  PACK_CARD_POOL,
  getCardElement,
  getDefaultStarTierForRarity,
  type CardElement,
  type CardRarity,
  type CardSpecial,
  type CardStarTier,
  type DynamicCardClass,
  type DynamicPackConfig,
  type GlobalGameConfig,
  type ShadowCard,
} from '../src/gameState.ts';

export interface GlobalCardRecord extends Omit<ShadowCard, 'equipped'> {
  classType: DynamicCardClass;
  starTier: CardStarTier;
  element?: CardElement;
  artMotifKey: string;
  visualColor: string;
  packWeight: number;
  maxUpgradeCap: number;
  burnValue: number;
  maxSupply?: number | null;
  mintedCount?: number;
  existingCount?: number;
  effectParams?: EffectParams;
  shadowExtractable: boolean;
  isStarter?: boolean;
  active: boolean;
  deleted?: boolean;
  version?: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ScenarioRecord {
  scenario_id: string;
  title: string;
  day_start: number;
  day_end: number;
  hidden_rule_text: string;
  rule_modifier: {
    warriorAtkDelta?: number;
    sentinelDefDelta?: number;
    mageBoostMultiplier?: number;
    shadowEscalationDelta?: number;
    extractionChanceBonus?: number;
  };
  rewards: {
    cores: number;
    rp: number;
    packBonus: boolean;
    shadowExtractionChanceBonus: number;
  };
  season_id: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EffectTemplateDef {
  key: string;
  name: string;
  description_template: string;
  trigger_phase: EffectTriggerPhase;
  target: EffectTarget;
  params: EffectParams;
}

export const EFFECT_TEMPLATES: EffectTemplateDef[] = [
  {
    key: 'empower_atk',
    name: 'Empower ATK',
    description_template: 'Grants +2 Warrior ATK in Phase 1.',
    trigger_phase: 'PHASE_1_AUTO_CLASH',
    target: 'SELF_WARRIOR',
    params: { atkBoost: 2 },
  },
  {
    key: 'shield_def',
    name: 'Shield DEF',
    description_template: 'Grants +2 Sentinel DEF and +2 Ward.',
    trigger_phase: 'PHASE_1_AUTO_CLASH',
    target: 'SELF_SENTINEL',
    params: { defBoost: 2, shield: 2 },
  },
  {
    key: 'heal_core',
    name: 'Heal Player HP',
    description_template: 'Restores +2 Player HP (Vessel) post-clash.',
    trigger_phase: 'POST_CLASH',
    target: 'SELF_MAGE',
    params: { coreHeal: 2 },
  },
  {
    key: 'heal_card',
    name: 'Heal Card HP',
    description_template: 'Restores +2 Card HP (per card) post-clash.',
    trigger_phase: 'POST_CLASH',
    target: 'SELF_MAGE',
    params: { cardHeal: 2 },
  },
  {
    key: 'drain_atk',
    name: 'Drain ATK',
    description_template: 'Siphons +1 ATK from enemy Warrior.',
    trigger_phase: 'PHASE_1_AUTO_CLASH',
    target: 'ENEMY',
    params: { hpDrain: 1 },
  },
  {
    key: 'steal_def',
    name: 'Steal DEF',
    description_template: 'Steals 2 DEF from enemy Sentinel.',
    trigger_phase: 'PHASE_1_AUTO_CLASH',
    target: 'ENEMY',
    params: { stealDef: 2 },
  },
  {
    key: 'pierce_pct',
    name: 'Pierce %',
    description_template: 'Ignores 60% of enemy Guard DEF.',
    trigger_phase: 'PHASE_1_AUTO_CLASH',
    target: 'SELF_WARRIOR',
    params: { piercePct: 60 },
  },
  {
    key: 'recoil',
    name: 'Recoil',
    description_template: 'Deals +2 ATK surge at the cost of 1 Core recoil.',
    trigger_phase: 'POST_CLASH',
    target: 'SELF_WARRIOR',
    params: { atkBoost: 2, recoil: 1 },
  },
  {
    key: 'expose',
    name: 'Expose',
    description_template: 'Reduces enemy Sentinel DEF by 2.',
    trigger_phase: 'PHASE_1_AUTO_CLASH',
    target: 'ENEMY',
    params: { exposeDef: 2 },
  },
  {
    key: 'chain_bonus',
    name: 'Chain Bonus',
    description_template: 'Grants +2 ATK in Flex / Combined Vessel chain.',
    trigger_phase: 'PHASE_2_FLEX',
    target: 'BOTH',
    params: { chainBonus: 2 },
  },
  {
    key: 'extraction_boost',
    name: 'Extraction Boost',
    description_template: 'Increases Shadow Extraction rate by +15%.',
    trigger_phase: 'ON_EXTRACT',
    target: 'SELF_MAGE',
    params: { extractionBoost: 15 },
  },
  {
    key: 'on_death_shard',
    name: 'On-Death Shard',
    description_template: 'On Sentinel shatter, deals +1 ATK shard strike.',
    trigger_phase: 'ON_DEATH',
    target: 'SELF_SENTINEL',
    params: { onDeathAtkShard: 1 },
  },
];

export const EFFECT_BOUNDS = {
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
  onDeathAtkShard: { min: 0, max: 2 },
} as const;

export const CARD_STAT_BUDGETS: Record<CardRarity, Record<CardStarTier, { minTotal: number; maxTotal: number; maxAtk: number; maxDef: number; maxHp: number }>> = {
  COMMON: {
    0: { minTotal: 9, maxTotal: 17, maxAtk: 5, maxDef: 5, maxHp: 11 },
    1: { minTotal: 10, maxTotal: 18, maxAtk: 5, maxDef: 5, maxHp: 12 },
    2: { minTotal: 12, maxTotal: 20, maxAtk: 6, maxDef: 5, maxHp: 13 },
    3: { minTotal: 12, maxTotal: 21, maxAtk: 6, maxDef: 6, maxHp: 13 },
    4: { minTotal: 13, maxTotal: 22, maxAtk: 6, maxDef: 6, maxHp: 14 },
    5: { minTotal: 14, maxTotal: 23, maxAtk: 7, maxDef: 6, maxHp: 14 },
  },
  RARE: {
    0: { minTotal: 12, maxTotal: 20, maxAtk: 5, maxDef: 5, maxHp: 12 },
    1: { minTotal: 13, maxTotal: 21, maxAtk: 6, maxDef: 6, maxHp: 13 },
    2: { minTotal: 14, maxTotal: 23, maxAtk: 6, maxDef: 6, maxHp: 14 },
    3: { minTotal: 15, maxTotal: 24, maxAtk: 7, maxDef: 6, maxHp: 14 },
    4: { minTotal: 16, maxTotal: 25, maxAtk: 7, maxDef: 7, maxHp: 15 },
    5: { minTotal: 16, maxTotal: 26, maxAtk: 7, maxDef: 7, maxHp: 15 },
  },
  MYTHIC: {
    0: { minTotal: 14, maxTotal: 24, maxAtk: 6, maxDef: 6, maxHp: 14 },
    1: { minTotal: 16, maxTotal: 25, maxAtk: 7, maxDef: 6, maxHp: 15 },
    2: { minTotal: 17, maxTotal: 26, maxAtk: 7, maxDef: 6, maxHp: 15 },
    3: { minTotal: 18, maxTotal: 28, maxAtk: 8, maxDef: 7, maxHp: 16 },
    4: { minTotal: 19, maxTotal: 29, maxAtk: 8, maxDef: 7, maxHp: 16 },
    5: { minTotal: 20, maxTotal: 30, maxAtk: 8, maxDef: 7, maxHp: 17 },
  },
  EPIC: {
    0: { minTotal: 14, maxTotal: 24, maxAtk: 6, maxDef: 6, maxHp: 14 },
    1: { minTotal: 16, maxTotal: 25, maxAtk: 7, maxDef: 6, maxHp: 15 },
    2: { minTotal: 17, maxTotal: 26, maxAtk: 7, maxDef: 6, maxHp: 15 },
    3: { minTotal: 18, maxTotal: 28, maxAtk: 8, maxDef: 7, maxHp: 16 },
    4: { minTotal: 19, maxTotal: 29, maxAtk: 8, maxDef: 7, maxHp: 16 },
    5: { minTotal: 20, maxTotal: 30, maxAtk: 8, maxDef: 7, maxHp: 17 },
  },
  LEGENDARY: {
    0: { minTotal: 16, maxTotal: 26, maxAtk: 7, maxDef: 6, maxHp: 15 },
    1: { minTotal: 18, maxTotal: 28, maxAtk: 8, maxDef: 7, maxHp: 16 },
    2: { minTotal: 19, maxTotal: 29, maxAtk: 8, maxDef: 7, maxHp: 16 },
    3: { minTotal: 20, maxTotal: 31, maxAtk: 9, maxDef: 7, maxHp: 17 },
    4: { minTotal: 21, maxTotal: 32, maxAtk: 9, maxDef: 8, maxHp: 17 },
    5: { minTotal: 22, maxTotal: 34, maxAtk: 10, maxDef: 8, maxHp: 18 },
  },
  SHADOW: {
    0: { minTotal: 15, maxTotal: 25, maxAtk: 7, maxDef: 6, maxHp: 15 },
    1: { minTotal: 16, maxTotal: 26, maxAtk: 7, maxDef: 6, maxHp: 16 },
    2: { minTotal: 17, maxTotal: 28, maxAtk: 7, maxDef: 7, maxHp: 16 },
    3: { minTotal: 18, maxTotal: 29, maxAtk: 8, maxDef: 7, maxHp: 17 },
    4: { minTotal: 19, maxTotal: 31, maxAtk: 8, maxDef: 7, maxHp: 17 },
    5: { minTotal: 20, maxTotal: 32, maxAtk: 9, maxDef: 8, maxHp: 18 },
  },
};

export function createDefaultEffectRegistry(): Record<string, DynamicEffectDef> {
  const now = new Date().toISOString();
  const out: Record<string, DynamicEffectDef> = {};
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
      created_at: now,
    };
  }
  return out;
}

export function classToDefaultSpecial(classType: DynamicCardClass): CardSpecial {
  switch (classType) {
    case 'WARRIOR':
      return 'Pierce';
    case 'SENTINEL':
      return 'Shield';
    case 'MAGE':
      return 'Heal';
    case 'SHADOW':
      return 'Double Attack';
  }
}

export function inferCardClassFromSpecial(special: CardSpecial, rarity: CardRarity): DynamicCardClass {
  if (rarity === 'SHADOW') return 'SHADOW';
  if (special === 'Pierce' || special === 'Double Attack') return 'WARRIOR';
  if (special === 'Shield') return 'SENTINEL';
  return 'MAGE';
}

export function createDefaultGlobalCards(): Record<string, GlobalCardRecord> {
  const now = new Date().toISOString();
  const out: Record<string, GlobalCardRecord> = {};
  for (const card of PACK_CARD_POOL) {
    const classType = inferCardClassFromSpecial(card.special, card.rarity);
    const starTier: CardStarTier = card.starTier ?? getDefaultStarTierForRarity(card.rarity);
    const el = getCardElement(card);
    out[card.id] = {
      ...card,
      classType,
      starTier,
      ...(el ? { element: el } : {}),
      artMotifKey: card.artMotifKey ?? card.id,
      visualColor: card.visualColor ?? (classType === 'WARRIOR' ? '#DC2626' : classType === 'SENTINEL' ? '#0284C7' : classType === 'SHADOW' ? '#71717A' : '#7C3AED'),
      packWeight: card.packWeight ?? 10,
      maxUpgradeCap: card.maxUpgradeCap ?? (card.rarity === 'SHADOW' ? 0 : 5),
      burnValue: card.burnValue ?? (card.rarity === 'LEGENDARY' ? 30 : card.rarity === 'MYTHIC' ? 25 : card.rarity === 'RARE' ? 20 : 15),
      maxSupply: card.maxSupply ?? null,
      mintedCount: card.mintedCount ?? 0,
      shadowExtractable: card.shadowExtractable ?? card.rarity !== 'SHADOW',
      isStarter: false,
      active: true,
      deleted: false,
      version: 1,
      created_by: 'SYSTEM',
      created_at: now,
      updated_at: now,
    };
  }
  return out;
}

export function createDefaultScenarios(): Record<string, ScenarioRecord> {
  const now = new Date().toISOString();
  return {
    'scen-crimson-gate': {
      scenario_id: 'scen-crimson-gate',
      title: 'THE CRIMSON GATE',
      day_start: 1,
      day_end: 7,
      hidden_rule_text: 'Shadow & Turn 3 strikes deal +2 escalation damage.',
      rule_modifier: {
        shadowEscalationDelta: 2,
      },
      rewards: {
        cores: 25,
        rp: 20,
        packBonus: false,
        shadowExtractionChanceBonus: 5,
      },
      season_id: 1,
      active: true,
      created_at: now,
      updated_at: now,
    },
  };
}

export function computeScenarioRuleModifier(scenario: ScenarioRecord | null | undefined): ScenarioRuleModifier | null {
  if (!scenario || !scenario.active) return null;
  return {
    scenario_id: scenario.scenario_id,
    title: scenario.title,
    hidden_rule_text: scenario.hidden_rule_text,
    ...scenario.rule_modifier,
  };
}

export function validateAndBuildEffect(
  raw: Record<string, unknown>,
  existingRegistry: Record<string, DynamicEffectDef>,
): { ok: true; effect: DynamicEffectDef } | { ok: false; error: string } {
  let baseTemplate: EffectTemplateDef | undefined;
  const tplKey = typeof raw.templateKey === 'string' ? raw.templateKey.trim() : '';
  if (tplKey) {
    baseTemplate = EFFECT_TEMPLATES.find((t) => t.key === tplKey);
    if (!baseTemplate) {
      return { ok: false, error: `Unknown effect template '${tplKey}'.` };
    }
  }

  const name =
    typeof raw.name === 'string' && raw.name.trim().length >= 2 && raw.name.trim().length <= 48
      ? raw.name.trim()
      : baseTemplate?.name;
  if (!name) {
    return { ok: false, error: 'Effect name must be 2–48 characters.' };
  }

  const description_template =
    typeof raw.description_template === 'string' && raw.description_template.trim().length >= 4
      ? raw.description_template.trim().slice(0, 160)
      : baseTemplate?.description_template;
  if (!description_template) {
    return { ok: false, error: 'Effect description_template is required.' };
  }

  const validPhases: EffectTriggerPhase[] = [
    'PHASE_1_AUTO_CLASH',
    'PHASE_2_FLEX',
    'POST_CLASH',
    'ON_DEATH',
    'ON_EXTRACT',
  ];
  const trigger_phase = (typeof raw.trigger_phase === 'string'
    ? raw.trigger_phase
    : baseTemplate?.trigger_phase) as EffectTriggerPhase;
  if (!validPhases.includes(trigger_phase)) {
    return { ok: false, error: `Invalid trigger_phase. Must be one of: ${validPhases.join(', ')}.` };
  }

  const validTargets: EffectTarget[] = [
    'SELF_WARRIOR',
    'SELF_SENTINEL',
    'SELF_MAGE',
    'ENEMY',
    'BOTH',
  ];
  const target = (typeof raw.target === 'string' ? raw.target : baseTemplate?.target) as EffectTarget;
  if (!validTargets.includes(target)) {
    return { ok: false, error: `Invalid target. Must be one of: ${validTargets.join(', ')}.` };
  }

  const rawParamsInput =
    raw.params && typeof raw.params === 'object'
      ? (raw.params as Record<string, unknown>)
      : (baseTemplate?.params ?? {});
  const rawParams: Record<string, unknown> = { ...(rawParamsInput as Record<string, unknown>) };
  if (rawParams.atkBoost === undefined && rawParams.atkDelta !== undefined) rawParams.atkBoost = rawParams.atkDelta;
  if (rawParams.defBoost === undefined && rawParams.defDelta !== undefined) rawParams.defBoost = rawParams.defDelta;
  if (rawParams.hpDrain === undefined && rawParams.drainAtk !== undefined) rawParams.hpDrain = rawParams.drainAtk;
  if (rawParams.coreHeal === undefined && (rawParams.playerHpHeal !== undefined || rawParams.playerHpDelta !== undefined || rawParams.coreHpDelta !== undefined)) {
    rawParams.coreHeal = rawParams.playerHpHeal ?? rawParams.playerHpDelta ?? rawParams.coreHpDelta;
  }
  if (rawParams.cardHeal === undefined && (rawParams.cardHpDelta !== undefined || rawParams.hpDelta !== undefined)) {
    rawParams.cardHeal = rawParams.cardHpDelta ?? rawParams.hpDelta;
  }

  const adminOverride = Boolean(raw.adminOverride);
  const validatedParams: EffectParams = {};
  for (const [k, bound] of Object.entries(EFFECT_BOUNDS)) {
    const val = rawParams[k];
    if (val === undefined || val === null) continue;
    if (typeof val !== 'number' || !Number.isFinite(val) || !Number.isInteger(val)) {
      return { ok: false, error: `Effect parameter '${k}' must be an integer.` };
    }
    if (!adminOverride && (val < bound.min || val > bound.max)) {
      return {
        ok: false,
        error: `Effect parameter '${k}'=${val} violates fairness bounds [${bound.min}..${bound.max}] (prevents infinite scaling / Turn-1 KO / uncapped DEF).`,
      };
    }
    if (adminOverride && val < 0) {
      return { ok: false, error: `Effect parameter '${k}' must be a non-negative integer.` };
    }
    if (val > 0) {
      (validatedParams as Record<string, number>)[k] = val;
    }
  }

  // Prevent uncapped DEF wall / Turn-1 KO burst for non-admin overrides
  if (!adminOverride) {
    const totalDefWall = (validatedParams.defBoost ?? 0) + (validatedParams.shield ?? 0);
    if (totalDefWall > 6) {
      return {
        ok: false,
        error: `Combined defBoost + shield (${totalDefWall}) exceeds fairness cap of 6 (prevents uncapped DEF wall).`,
      };
    }

    const totalBurst =
      (validatedParams.atkBoost ?? 0) +
      (validatedParams.hpDrain ?? 0) +
      (validatedParams.chainBonus ?? 0) +
      (validatedParams.onDeathAtkShard ?? 0);
    if (totalBurst > 6) {
      return {
        ok: false,
        error: `Combined offensive burst (${totalBurst}) exceeds fairness cap of 6 (prevents Turn-1 instant KO).`,
      };
    }
  }

  if (Object.keys(validatedParams).length === 0) {
    return { ok: false, error: 'Effect must include at least one positive numeric parameter.' };
  }

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  let effect_id =
    typeof raw.effect_id === 'string' && /^[a-z0-9_-]{3,48}$/.test(raw.effect_id)
      ? raw.effect_id
      : `eff-${slug || 'custom'}-${crypto.randomBytes(2).toString('hex')}`;
  if (existingRegistry[effect_id]) {
    effect_id = `${effect_id}-${crypto.randomBytes(2).toString('hex')}`;
  }

  let mythic_penalty_params: DynamicEffectDef['mythic_penalty_params'];
  if (raw.mythic_penalty_params && typeof raw.mythic_penalty_params === 'object') {
    const mp = raw.mythic_penalty_params as Record<string, unknown>;
    const recoilCore = typeof mp.recoilCore === 'number' ? Math.max(0, Math.min(3, Math.round(mp.recoilCore))) : undefined;
    const exposeDef = typeof mp.exposeDef === 'number' ? Math.max(0, Math.min(3, Math.round(mp.exposeDef))) : undefined;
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
      ...(mythic_penalty_params ? { mythic_penalty_params } : {}),
      enabled: raw.enabled !== false,
      is_builtin: false,
      template_key: baseTemplate?.key,
      created_at: new Date().toISOString(),
    },
  };
}

export function validateAndBuildCard(
  raw: Record<string, unknown>,
  effectRegistry: Record<string, DynamicEffectDef>,
  adminId: string,
): { ok: true; card: GlobalCardRecord } | { ok: false; error: string } {
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (name.length < 2 || name.length > 48) {
    return { ok: false, error: 'Card name must be 2–48 characters.' };
  }

  const validClasses: DynamicCardClass[] = ['WARRIOR', 'SENTINEL', 'MAGE', 'SHADOW'];
  const classType = String(raw.classType ?? raw.class ?? '').toUpperCase() as DynamicCardClass;
  if (!validClasses.includes(classType)) {
    return { ok: false, error: 'Invalid class. Must be WARRIOR, SENTINEL, MAGE, or SHADOW.' };
  }

  const validRarities: CardRarity[] = ['COMMON', 'RARE', 'MYTHIC', 'LEGENDARY', 'SHADOW'];
  const rarity = String(raw.rarity ?? '').toUpperCase() as CardRarity;
  if (!validRarities.includes(rarity)) {
    return { ok: false, error: 'Invalid rarity. Must be COMMON, RARE, MYTHIC, LEGENDARY, or SHADOW.' };
  }

  const starTierRaw = Number(raw.starTier ?? raw.stars ?? getDefaultStarTierForRarity(rarity));
  if (!Number.isInteger(starTierRaw) || starTierRaw < 0 || starTierRaw > 5) {
    return { ok: false, error: 'Star tier must be an integer between 0 and 5.' };
  }
  const starTier = starTierRaw as CardStarTier;

  const adminOverride = Boolean(raw.adminOverride);
  const atk = Number(raw.atk);
  const def = Number(raw.def);
  const hp = Number(raw.hp ?? raw.cardHp);
  const minHp = adminOverride ? 1 : 6;
  if (!Number.isInteger(atk) || !Number.isInteger(def) || !Number.isInteger(hp) || atk < 1 || def < 1 || hp < minHp) {
    return {
      ok: false,
      error: `ATK (>=1), DEF (>=1), and Card HP (>=${minHp}) must be valid integers.`,
    };
  }

  if (!adminOverride) {
    const budget = CARD_STAT_BUDGETS[rarity][starTier];
    const totalStats = atk + def + hp;
    if (atk > budget.maxAtk || def > budget.maxDef || hp > budget.maxHp) {
      return {
        ok: false,
        error: `Stats exceed ${rarity} ${starTier}★ caps (max ATK ${budget.maxAtk}, DEF ${budget.maxDef}, HP ${budget.maxHp}).`,
      };
    }
    if (totalStats < budget.minTotal || totalStats > budget.maxTotal) {
      return {
        ok: false,
        error: `Total stat budget (${totalStats}) outside ${rarity} ${starTier}★ allowed range [${budget.minTotal}..${budget.maxTotal}].`,
      };
    }
  }

  let effectId: string | undefined;
  let effectParams: EffectParams | undefined;
  if (typeof raw.effectId === 'string' && raw.effectId.trim().length > 0 && raw.effectId.trim().toLowerCase() !== 'none') {
    const candidateId = raw.effectId.trim();
    const eff = effectRegistry[candidateId];
    if (!eff) {
      return { ok: false, error: `Undefined effect '${candidateId}'. Register the effect in Effect Registry first.` };
    }
    if (!eff.enabled) {
      return { ok: false, error: `Effect '${candidateId}' is currently disabled.` };
    }
    effectId = candidateId;

    if (raw.effectParams && typeof raw.effectParams === 'object' && !Array.isArray(raw.effectParams)) {
      const parsedParams: EffectParams = {};
      for (const [k, rawVal] of Object.entries(raw.effectParams as Record<string, unknown>)) {
        if (!(k in EFFECT_BOUNDS)) continue;
        if (rawVal === undefined || rawVal === null || rawVal === '') continue;
        const num = Number(rawVal);
        if (!Number.isInteger(num) || num < 0) {
          return { ok: false, error: `Effect parameter '${k}' must be a non-negative integer.` };
        }
        const bound = EFFECT_BOUNDS[k as keyof typeof EFFECT_BOUNDS];
        if (!adminOverride && (num < bound.min || num > bound.max)) {
          return {
            ok: false,
            error: `Effect parameter '${k}' (${num}) outside allowed bounds [${bound.min}..${bound.max}].`,
          };
        }
        if (num > 0) {
          (parsedParams as Record<string, number>)[k] = num;
        }
      }
      if (Object.keys(parsedParams).length > 0) {
        effectParams = parsedParams;
      }
    }
  }

  const mythicPenalty =
    typeof raw.mythicPenalty === 'string' && raw.mythicPenalty.trim().length > 0 && raw.mythicPenalty.trim().toLowerCase() !== 'none'
      ? raw.mythicPenalty.trim().slice(0, 64)
      : undefined;
  if (!adminOverride && rarity === 'MYTHIC' && effectId && !mythicPenalty) {
    return {
      ok: false,
      error: 'MYTHIC cards with an attached effect require a mythicPenalty (e.g. "Recoil -1 Core" or "Expose -1 DEF").',
    };
  }

  const validSpecials: CardSpecial[] = ['Heal', 'Shield', 'Double Attack', 'Steal', 'Pierce', 'Drain'];
  const special: CardSpecial =
    typeof raw.special === 'string' && validSpecials.includes(raw.special as CardSpecial)
      ? (raw.special as CardSpecial)
      : classToDefaultSpecial(classType);

  const packWeight = raw.packWeight !== undefined ? Number(raw.packWeight) : 10;
  if (
    !Number.isFinite(packWeight) ||
    packWeight < (adminOverride ? 0 : 1) ||
    (!adminOverride && packWeight > 100)
  ) {
    return {
      ok: false,
      error: adminOverride
        ? 'packWeight must be a non-negative number (>= 0).'
        : 'packWeight must be between 1 and 100.',
    };
  }

  const maxUpgradeCap =
    raw.maxUpgradeCap !== undefined ? Number(raw.maxUpgradeCap) : rarity === 'SHADOW' ? 0 : 5;
  if (
    !Number.isInteger(maxUpgradeCap) ||
    maxUpgradeCap < 0 ||
    (!adminOverride && maxUpgradeCap > 5)
  ) {
    return {
      ok: false,
      error: adminOverride
        ? 'maxUpgradeCap must be an integer >= 0.'
        : 'maxUpgradeCap must be an integer between 0 and 5.',
    };
  }

  const burnValue =
    raw.burnValue !== undefined
      ? Number(raw.burnValue)
      : rarity === 'LEGENDARY'
        ? 30
        : rarity === 'MYTHIC'
          ? 25
          : rarity === 'RARE'
            ? 20
            : 15;
  if (
    !Number.isInteger(burnValue) ||
    burnValue < (adminOverride ? 0 : 5) ||
    (!adminOverride && burnValue > 100)
  ) {
    return {
      ok: false,
      error: adminOverride
        ? 'burnValue must be an integer >= 0.'
        : 'burnValue must be an integer between 5 and 100.',
    };
  }

  const shadowExtractable =
    raw.shadowExtractable !== undefined ? Boolean(raw.shadowExtractable) : rarity !== 'SHADOW';
  const isStarter = Boolean(raw.isStarter ?? raw.starter);

  let maxSupply: number | null = null;
  if (raw.maxSupply !== undefined && raw.maxSupply !== null && raw.maxSupply !== '' && String(raw.maxSupply).toLowerCase() !== 'unlimited') {
    const parsedSupply = Number(raw.maxSupply);
    if (!Number.isInteger(parsedSupply) || parsedSupply < 1 || (!adminOverride && parsedSupply > 100000)) {
      return {
        ok: false,
        error: adminOverride
          ? 'maxSupply must be null/unlimited or an integer >= 1.'
          : 'maxSupply must be null/unlimited or an integer between 1 and 100000.',
      };
    }
    maxSupply = parsedSupply;
  }

  const mintedCount =
    raw.mintedCount !== undefined && Number.isInteger(Number(raw.mintedCount))
      ? Math.max(0, Number(raw.mintedCount))
      : 0;
  const existingCount =
    raw.existingCount !== undefined && Number.isInteger(Number(raw.existingCount))
      ? Math.max(0, Number(raw.existingCount))
      : mintedCount;

  const rawMotif =
    typeof raw.artMotifKey === 'string' && raw.artMotifKey.trim()
      ? raw.artMotifKey.trim().toLowerCase().slice(0, 48)
      : '';
  const artMotifKey =
    (ALL_CARD_ART_MOTIF_KEYS as readonly string[]).includes(rawMotif)
      ? rawMotif
      : rawMotif || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const visualColor =
    typeof raw.visualColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.visualColor.trim())
      ? raw.visualColor.trim()
      : classType === 'WARRIOR'
        ? '#DC2626'
        : classType === 'SENTINEL'
          ? '#0284C7'
          : classType === 'SHADOW'
            ? '#71717A'
            : '#7C3AED';

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  const rawElement = typeof raw.element === 'string' ? raw.element.trim().toUpperCase() : '';
  const element: CardElement | undefined =
    rawElement === 'NEUTRAL' || rawElement === 'NONE'
      ? undefined
      : (CARD_ELEMENTS as readonly string[]).includes(rawElement)
        ? (rawElement as CardElement)
        : undefined;

  const id =
    typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{3,48}$/.test(raw.id)
      ? raw.id
      : `card-${slug || 'vessel'}-${crypto.randomBytes(3).toString('hex')}`;
  const now = new Date().toISOString();

  const cost = rarity === 'LEGENDARY' || rarity === 'SHADOW' ? 4 : rarity === 'MYTHIC' ? 3 : rarity === 'RARE' ? 2 : 1;

  return {
    ok: true,
    card: {
      id,
      name,
      rarity,
      cost,
      power: `${classType === 'SENTINEL' ? 'DEF' : 'ATK'} ${classType === 'SENTINEL' ? def : atk}`,
      atk,
      def,
      hp,
      baseAtk: atk,
      baseDef: def,
      baseHp: hp,
      special,
      ...(mythicPenalty ? { mythicPenalty } : {}),
      ...(rarity === 'SHADOW' ? { penaltyTag: 'FROZEN -20%' } : {}),
      upgradeLevel: 0,
      classType,
      starTier,
      ...(element ? { element } : {}),
      effectId,
      ...(effectParams ? { effectParams } : {}),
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
      deleted: Boolean(raw.deleted),
      version: typeof raw.version === 'number' && Number.isInteger(raw.version) ? Math.max(1, raw.version) : 1,
      created_by: adminId,
      created_at: now,
      updated_at: now,
    },
  };
}

export function validateGameConfig(
  raw: Record<string, unknown>,
  current: GlobalGameConfig = DEFAULT_GAME_CONFIG,
): { ok: true; config: GlobalGameConfig } | { ok: false; error: string } {
  const numInt = (
    key: keyof GlobalGameConfig,
    min: number,
    max: number,
    fallback: number,
  ): { ok: true; value: number } | { ok: false; error: string } => {
    const val = raw[key] !== undefined ? Number(raw[key]) : Number(current[key] ?? fallback);
    if (!Number.isInteger(val) || val < min || val > max) {
      return { ok: false, error: `${String(key)} must be an integer between ${min} and ${max}.` };
    }
    return { ok: true, value: val };
  };

  const baseCoreHpR = numInt('baseCoreHp', 6, 30, DEFAULT_GAME_CONFIG.baseCoreHp);
  if (!baseCoreHpR.ok) return baseCoreHpR;
  const packPriceR = numInt('packPrice', 10, 500, DEFAULT_GAME_CONFIG.packPrice);
  if (!packPriceR.ok) return packPriceR;
  const pfWarR = numInt('perfectFitWarriorAtk', 0, 5, DEFAULT_GAME_CONFIG.perfectFitWarriorAtk);
  if (!pfWarR.ok) return pfWarR;
  const pfSenR = numInt('perfectFitSentinelDef', 0, 5, DEFAULT_GAME_CONFIG.perfectFitSentinelDef);
  if (!pfSenR.ok) return pfSenR;
  const pfMagR = numInt('perfectFitMageSpecial', 0, 5, DEFAULT_GAME_CONFIG.perfectFitMageSpecial);
  if (!pfMagR.ok) return pfMagR;

  const liquidHpScale = raw.liquidHpScale !== undefined ? Number(raw.liquidHpScale) : current.liquidHpScale;
  if (!Number.isFinite(liquidHpScale) || liquidHpScale < 0.6 || liquidHpScale > 1.5) {
    return { ok: false, error: 'liquidHpScale must be between 0.6 and 1.5.' };
  }
  const seasonDaysR = numInt('seasonTotalDays', 15, 180, DEFAULT_GAME_CONFIG.seasonTotalDays);
  if (!seasonDaysR.ok) return seasonDaysR;
  const awakeR = numInt('awakeningHpThreshold', 1, 8, DEFAULT_GAME_CONFIG.awakeningHpThreshold);
  if (!awakeR.ok) return awakeR;
  const starScalingFactor =
    raw.starScalingFactor !== undefined ? Number(raw.starScalingFactor) : current.starScalingFactor;
  if (!Number.isFinite(starScalingFactor) || starScalingFactor < 0.5 || starScalingFactor > 2.0) {
    return { ok: false, error: 'starScalingFactor must be between 0.5 and 2.0.' };
  }
  const statCapMultiplier =
    raw.statCapMultiplier !== undefined ? Number(raw.statCapMultiplier) : current.statCapMultiplier;
  if (!Number.isFinite(statCapMultiplier) || statCapMultiplier < 0.7 || statCapMultiplier > 1.5) {
    return { ok: false, error: 'statCapMultiplier must be between 0.7 and 1.5.' };
  }
  const ascendR = numInt('ascensionTopCap', 5, 200, DEFAULT_GAME_CONFIG.ascensionTopCap);
  if (!ascendR.ok) return ascendR;
  const newGodsR = numInt('seasonNewGodsCap', 1, 50, DEFAULT_GAME_CONFIG.seasonNewGodsCap);
  if (!newGodsR.ok) return newGodsR;

  const elementsEnabled =
    raw.elementsEnabled !== undefined ? Boolean(raw.elementsEnabled) : (current.elementsEnabled ?? true);
  const rawPracticeDiff =
    raw.practiceBotDifficulty !== undefined
      ? String(raw.practiceBotDifficulty).toUpperCase()
      : (current.practiceBotDifficulty ?? 'PASSIVE');
  if (rawPracticeDiff !== 'PASSIVE' && rawPracticeDiff !== 'EASY' && rawPracticeDiff !== 'MEDIUM') {
    return { ok: false, error: 'practiceBotDifficulty must be PASSIVE, EASY, or MEDIUM.' };
  }

  // Palace-Openings Timers, Penalties, Rules, Tactical Bonuses, Anti-Stalemate, Draw
  const activationTimerR = numInt('activationTimerSeconds', 10, 45, DEFAULT_GAME_CONFIG.activationTimerSeconds ?? 20);
  if (!activationTimerR.ok) return activationTimerR;
  const battleDeclareTimerR = numInt('battleDeclareTimerSeconds', 5, 30, DEFAULT_GAME_CONFIG.battleDeclareTimerSeconds ?? 10);
  if (!battleDeclareTimerR.ok) return battleDeclareTimerR;
  const clashRevealTimerR = numInt('clashRevealTimerSeconds', 5, 45, DEFAULT_GAME_CONFIG.clashRevealTimerSeconds ?? 30);
  if (!clashRevealTimerR.ok) return clashRevealTimerR;
  const botFallbackR = numInt('botFallbackSeconds', 5, 30, DEFAULT_GAME_CONFIG.botFallbackSeconds ?? 10);
  if (!botFallbackR.ok) return botFallbackR;
  const maxRetriesR = numInt('maxReconnectRetries', 2, 10, DEFAULT_GAME_CONFIG.maxReconnectRetries ?? 5);
  if (!maxRetriesR.ok) return maxRetriesR;
  const timeoutPenR = numInt('timeoutPenaltyHp', 0, 8, DEFAULT_GAME_CONFIG.timeoutPenaltyHp ?? 3);
  if (!timeoutPenR.ok) return timeoutPenR;
  const stage2PenR = numInt('stage2TimeoutPenalty', 0, 3, DEFAULT_GAME_CONFIG.stage2TimeoutPenalty ?? 1);
  if (!stage2PenR.ok) return stage2PenR;
  const penCapInput = raw.perRoundPenaltyCap ?? raw.maxPenaltyHpPerRound;
  const perRoundCapVal =
    penCapInput !== undefined
      ? Number(penCapInput)
      : Number(current.perRoundPenaltyCap ?? current.maxPenaltyHpPerRound ?? 3);
  if (!Number.isInteger(perRoundCapVal) || perRoundCapVal < 0 || perRoundCapVal > 6) {
    return { ok: false, error: 'perRoundPenaltyCap must be an integer between 0 and 6.' };
  }

  const maxBuffStatR = numInt('maxBuffPerStatPerClash', 0, 8, DEFAULT_GAME_CONFIG.maxBuffPerStatPerClash ?? 4);
  if (!maxBuffStatR.ok) return maxBuffStatR;
  const maxHandSizeR = numInt('maxHandSize', 3, 8, DEFAULT_GAME_CONFIG.maxHandSize ?? 5);
  if (!maxHandSizeR.ok) return maxHandSizeR;

  const breachValR = numInt('breachBonusValue', 0, 5, DEFAULT_GAME_CONFIG.breachBonusValue ?? 2);
  if (!breachValR.ok) return breachValR;
  const breachCapR = numInt('breachBonusCap', 0, 5, DEFAULT_GAME_CONFIG.breachBonusCap ?? 2);
  if (!breachCapR.ok) return breachCapR;
  const directBreachValR = numInt('directBreachValue', 0, 5, DEFAULT_GAME_CONFIG.directBreachValue ?? 1);
  if (!directBreachValR.ok) return directBreachValR;
  const directBreachCapR = numInt('directBreachCap', 0, 5, DEFAULT_GAME_CONFIG.directBreachCap ?? 1);
  if (!directBreachCapR.ok) return directBreachCapR;
  const duelistValR = numInt('duelistEdgeValue', 0, 5, DEFAULT_GAME_CONFIG.duelistEdgeValue ?? 1);
  if (!duelistValR.ok) return duelistValR;
  const duelistCapR = numInt('duelistEdgeCap', 0, 5, DEFAULT_GAME_CONFIG.duelistEdgeCap ?? 1);
  if (!duelistCapR.ok) return duelistCapR;
  const guardValR = numInt('guardHoldDefBonus', 0, 5, DEFAULT_GAME_CONFIG.guardHoldDefBonus ?? 1);
  if (!guardValR.ok) return guardValR;
  const guardCapR = numInt('guardHoldCap', 0, 5, DEFAULT_GAME_CONFIG.guardHoldCap ?? 1);
  if (!guardCapR.ok) return guardCapR;
  const flankValR = numInt('flankBonusValue', 0, 5, DEFAULT_GAME_CONFIG.flankBonusValue ?? 1);
  if (!flankValR.ok) return flankValR;
  const flankCapR = numInt('flankBonusCap', 0, 5, DEFAULT_GAME_CONFIG.flankBonusCap ?? 1);
  if (!flankCapR.ok) return flankCapR;

  const elemEdgeInput = raw.elementEdgeBonus ?? raw.elementEdgeValue;
  const elemEdgeBonusVal =
    elemEdgeInput !== undefined
      ? Number(elemEdgeInput)
      : Number(current.elementEdgeBonus ?? current.elementEdgeValue ?? 1);
  if (!Number.isInteger(elemEdgeBonusVal) || elemEdgeBonusVal < 0 || elemEdgeBonusVal > 3) {
    return { ok: false, error: 'elementEdgeBonus must be an integer between 0 and 3.' };
  }
  const elemCapR = numInt('elementEdgeCap', 0, 3, elemEdgeBonusVal);
  if (!elemCapR.ok) return elemCapR;
  const totalCapR = numInt('totalTacticalBonusCap', 0, 8, DEFAULT_GAME_CONFIG.totalTacticalBonusCap ?? 3);
  if (!totalCapR.ok) return totalCapR;
  const chipDmgR = numInt('antiStalemateChipDamage', 0, 3, DEFAULT_GAME_CONFIG.antiStalemateChipDamage ?? 1);
  if (!chipDmgR.ok) return chipDmgR;
  const defDecayR = numInt('antiStalemateDefDecayValue', 0, 3, DEFAULT_GAME_CONFIG.antiStalemateDefDecayValue ?? 1);
  if (!defDecayR.ok) return defDecayR;
  const stalemateRoundsR = numInt('stalemateConsecutiveRounds', 1, 10, DEFAULT_GAME_CONFIG.stalemateConsecutiveRounds ?? 2);
  if (!stalemateRoundsR.ok) return stalemateRoundsR;
  const stalemateRpWinR = numInt('stalemateRpRewardWin', 0, 50, DEFAULT_GAME_CONFIG.stalemateRpRewardWin ?? 0);
  if (!stalemateRpWinR.ok) return stalemateRpWinR;
  const hardRoundCapR = numInt('hardRoundCap', 5, 60, DEFAULT_GAME_CONFIG.hardRoundCap ?? 25);
  if (!hardRoundCapR.ok) return hardRoundCapR;
  const roundCapRpWinR = numInt('roundCapRpRewardWin', 0, 50, DEFAULT_GAME_CONFIG.roundCapRpRewardWin ?? 0);
  if (!roundCapRpWinR.ok) return roundCapRpWinR;
  const drawRpR = numInt('drawRpDelta', -20, 20, DEFAULT_GAME_CONFIG.drawRpDelta ?? 0);
  if (!drawRpR.ok) return drawRpR;

  const fallbackThreshR = numInt('fallbackPollingThreshold', 1, 10, DEFAULT_GAME_CONFIG.fallbackPollingThreshold ?? 2);
  if (!fallbackThreshR.ok) return fallbackThreshR;
  const fallbackIntR = numInt('fallbackPollingIntervalMs', 500, 5000, DEFAULT_GAME_CONFIG.fallbackPollingIntervalMs ?? 1000);
  if (!fallbackIntR.ok) return fallbackIntR;
  const pingIntR = numInt('pingIntervalMs', 500, 5000, DEFAULT_GAME_CONFIG.pingIntervalMs ?? 1000);
  if (!pingIntR.ok) return pingIntR;
  const pongTimeoutR = numInt('pongTimeoutMs', 1000, 10000, DEFAULT_GAME_CONFIG.pongTimeoutMs ?? 3000);
  if (!pongTimeoutR.ok) return pongTimeoutR;
  const litePingR = numInt('litePingIntervalMs', 500, 5000, DEFAULT_GAME_CONFIG.litePingIntervalMs ?? 1500);
  if (!litePingR.ok) return litePingR;
  const litePongR = numInt('litePongTimeoutMs', 1000, 15000, DEFAULT_GAME_CONFIG.litePongTimeoutMs ?? 4500);
  if (!litePongR.ok) return litePongR;
  const instabPingR = numInt('instabilityPingIntervalMs', 300, 2000, DEFAULT_GAME_CONFIG.instabilityPingIntervalMs ?? 500);
  if (!instabPingR.ok) return instabPingR;
  const oppMoveCapR = numInt('opponentMoveMaxPerSec', 1, 10, DEFAULT_GAME_CONFIG.opponentMoveMaxPerSec ?? 4);
  if (!oppMoveCapR.ok) return oppMoveCapR;
  const revealMsR = numInt('revealDurationMs', 1500, 3000, DEFAULT_GAME_CONFIG.revealDurationMs ?? 2100);
  if (!revealMsR.ok) return revealMsR;
  const animNormalR = numInt('maxAnimatedNodesNormal', 4, 24, DEFAULT_GAME_CONFIG.maxAnimatedNodesNormal ?? 12);
  if (!animNormalR.ok) return animNormalR;
  const animLiteR = numInt('maxAnimatedNodesLite', 2, 12, DEFAULT_GAME_CONFIG.maxAnimatedNodesLite ?? 6);
  if (!animLiteR.ok) return animLiteR;

  const defaultPairingRaw =
    raw.defaultPairing !== undefined ? String(raw.defaultPairing).toUpperCase() : (current.defaultPairing ?? 'ALIGNED');
  if (defaultPairingRaw !== 'ALIGNED' && defaultPairingRaw !== 'SWAPPED') {
    return { ok: false, error: 'defaultPairing must be ALIGNED or SWAPPED.' };
  }
  const twoVsOneRaw =
    raw.twoVsOneAttackOrder !== undefined ? String(raw.twoVsOneAttackOrder).toUpperCase() : (current.twoVsOneAttackOrder ?? 'LEFT_FIRST');
  if (twoVsOneRaw !== 'LEFT_FIRST' && twoVsOneRaw !== 'RIGHT_FIRST') {
    return { ok: false, error: 'twoVsOneAttackOrder must be LEFT_FIRST or RIGHT_FIRST.' };
  }

  const boolVal = (k: keyof GlobalGameConfig, def: boolean): boolean =>
    raw[k] !== undefined ? Boolean(raw[k]) : Boolean(current[k] ?? def);

  const mergedFlags = {
    ...(DEFAULT_GAME_CONFIG.featureFlags ?? {}),
    ...(current.featureFlags ?? {}),
  };
  if (raw.featureFlags && typeof raw.featureFlags === 'object' && !Array.isArray(raw.featureFlags)) {
    for (const [k, v] of Object.entries(raw.featureFlags as Record<string, unknown>)) {
      if (k in mergedFlags && typeof v === 'boolean') {
        (mergedFlags as Record<string, boolean>)[k] = v;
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
      pauseTimerOnReconnect: boolVal('pauseTimerOnReconnect', true),
      maxReconnectRetries: maxRetriesR.value,
      timeoutPenaltyHp: timeoutPenR.value,
      stage2TimeoutPenalty: stage2PenR.value,
      perRoundPenaltyCap: perRoundCapVal,
      maxPenaltyHpPerRound: perRoundCapVal,
      exemptTimeoutPenaltyIfNoCards: boolVal('exemptTimeoutPenaltyIfNoCards', true),
      mageSupportOnly: boolVal('mageSupportOnly', true),
      allowSlotSwaps: boolVal('allowSlotSwaps', true),
      defaultPairing: defaultPairingRaw as 'ALIGNED' | 'SWAPPED',
      emptyOpeningOverflow: boolVal('emptyOpeningOverflow', true),
      twoVsOneAttackOrder: twoVsOneRaw as 'LEFT_FIRST' | 'RIGHT_FIRST',
      mageBuffSurvivesClash: boolVal('mageBuffSurvivesClash', true),
      maxBuffPerStatPerClash: maxBuffStatR.value,
      maxHandSize: maxHandSizeR.value,
      burnOnOverdraw: boolVal('burnOnOverdraw', false),
      breachBonusEnabled: boolVal('breachBonusEnabled', true),
      breachBonusValue: breachValR.value,
      breachBonusCap: breachCapR.value,
      directBreachEnabled: boolVal('directBreachEnabled', true),
      directBreachValue: directBreachValR.value,
      directBreachCap: directBreachCapR.value,
      duelistEdgeEnabled: boolVal('duelistEdgeEnabled', true),
      duelistEdgeValue: duelistValR.value,
      duelistEdgeCap: duelistCapR.value,
      guardHoldEnabled: boolVal('guardHoldEnabled', true),
      guardHoldDefBonus: guardValR.value,
      guardHoldCap: guardCapR.value,
      flankBonusEnabled: boolVal('flankBonusEnabled', true),
      flankBonusValue: flankValR.value,
      flankBonusCap: flankCapR.value,
      elementEdgeEnabled: boolVal('elementEdgeEnabled', true),
      elementEdgeBonus: elemEdgeBonusVal,
      elementEdgeValue: elemEdgeBonusVal,
      elementEdgeCap: elemCapR.value,
      totalTacticalBonusCap: totalCapR.value,
      antiStalemateChipEnabled: boolVal('antiStalemateChipEnabled', true),
      antiStalemateChipDamage: chipDmgR.value,
      antiStalemateDefDecayEnabled: boolVal('antiStalemateDefDecayEnabled', true),
      antiStalemateDefDecayValue: defDecayR.value,
      stalemateGuardEnabled: boolVal('stalemateGuardEnabled', true),
      stalemateConsecutiveRounds: stalemateRoundsR.value,
      stalemateRpRewardWin: stalemateRpWinR.value,
      hardRoundCapEnabled: boolVal('hardRoundCapEnabled', true),
      hardRoundCap: hardRoundCapR.value,
      roundCapRpRewardWin: roundCapRpWinR.value,
      compareRawHpOnMutualZero: boolVal('compareRawHpOnMutualZero', true),
      drawRpDelta: drawRpR.value,
      drawPreserveStreak: boolVal('drawPreserveStreak', true),
      unlimitedRounds: boolVal('unlimitedRounds', true),
      fallbackPollingEnabled: boolVal('fallbackPollingEnabled', true),
      fallbackPollingThreshold: fallbackThreshR.value,
      fallbackPollingIntervalMs: fallbackIntR.value,
      pingIntervalMs: pingIntR.value,
      pongTimeoutMs: pongTimeoutR.value,
      litePingIntervalMs: litePingR.value,
      litePongTimeoutMs: litePongR.value,
      instabilityPingIntervalMs: instabPingR.value,
      opponentMoveMaxPerSec: oppMoveCapR.value,
      revealDurationMs: revealMsR.value,
      maxAnimatedNodesNormal: animNormalR.value,
      maxAnimatedNodesLite: animLiteR.value,
      hapticsEnabled: boolVal('hapticsEnabled', true),
      hapticsOnLite: boolVal('hapticsOnLite', false),
      featureFlags: mergedFlags,
    },
  };
}

export function validatePackConfig(
  raw: Record<string, unknown>,
  current: DynamicPackConfig = DEFAULT_PACK_CONFIG,
): { ok: true; config: DynamicPackConfig; warnings?: string[] } | { ok: false; error: string } {
  const packPrice = raw.packPrice !== undefined ? Number(raw.packPrice) : current.packPrice;
  if (!Number.isInteger(packPrice) || packPrice < 10 || packPrice > 500) {
    return { ok: false, error: 'packPrice must be an integer between 10 and 500 Cores.' };
  }

  const cardsPerPack = raw.cardsPerPack !== undefined ? Number(raw.cardsPerPack) : current.cardsPerPack;
  if (cardsPerPack !== 2) {
    return { ok: false, error: 'cardsPerPack must remain 2 per Obsidian Pack spec.' };
  }

  const cardWeightMode =
    raw.cardWeightMode === 'percentage' || raw.cardWeightMode === 'relative'
      ? raw.cardWeightMode
      : (current.cardWeightMode ?? 'relative');

  const rwRaw = (raw.rarityWeights ?? current.rarityWeights) as Record<string, unknown>;
  const rarityWeights = {
    COMMON: Number(rwRaw.COMMON),
    RARE: Number(rwRaw.RARE),
    MYTHIC: Number(rwRaw.MYTHIC),
    SHADOW: Number(rwRaw.SHADOW),
    LEGENDARY: Number(rwRaw.LEGENDARY),
  };

  for (const [k, v] of Object.entries(rarityWeights)) {
    if (!Number.isFinite(v) || v < 0) {
      return { ok: false, error: `Invalid rarity weight for ${k} (must be non-negative).` };
    }
  }

  const sum =
    rarityWeights.COMMON +
    rarityWeights.RARE +
    rarityWeights.MYTHIC +
    rarityWeights.SHADOW +
    rarityWeights.LEGENDARY;
  if (sum <= 0) {
    return { ok: false, error: 'Sum of rarityWeights must be > 0.' };
  }

  const warnings: string[] = [];
  const normPct = (w: number) => (w / sum) * 100;
  const adminOverride = Boolean(raw.adminOverride);
  const normalizeSum = Boolean(raw.normalizeRarityWeights) || cardWeightMode === 'relative';

  if (!normalizeSum && !adminOverride && Math.abs(sum - 100) > 0.001) {
    return { ok: false, error: `Rarity probabilities must sum to 100% (got ${sum}%).` };
  }
  if (Math.abs(sum - 100) > 0.05) {
    warnings.push(`Rarity weights sum to ${Number(sum.toFixed(2))} (auto-normalized to 100%).`);
  }

  // Prevent zero-odds lockouts & guaranteed-Legendary exploits on standard updates
  if (!adminOverride) {
    if (normPct(rarityWeights.COMMON) < 5 || normPct(rarityWeights.RARE) < 5) {
      return { ok: false, error: 'COMMON and RARE normalized weights must each be >= 5% to prevent zero-odds lockouts.' };
    }
    if (normPct(rarityWeights.MYTHIC) < 0.1 || normPct(rarityWeights.SHADOW) < 0.1 || normPct(rarityWeights.LEGENDARY) < 0.1) {
      return { ok: false, error: 'MYTHIC, SHADOW, and LEGENDARY normalized weights must each be >= 0.1%.' };
    }
    if (normPct(rarityWeights.LEGENDARY) > 25 || normPct(rarityWeights.SHADOW) > 25) {
      return { ok: false, error: 'LEGENDARY and SHADOW normalized odds cannot exceed 25% (anti-exploit cap).' };
    }
  }

  const holoUnlockOddsPct =
    raw.holoUnlockOddsPct !== undefined ? Number(raw.holoUnlockOddsPct) : current.holoUnlockOddsPct;
  if (!Number.isFinite(holoUnlockOddsPct) || holoUnlockOddsPct < 0 || holoUnlockOddsPct > 50) {
    return { ok: false, error: 'holoUnlockOddsPct must be between 0 and 50.' };
  }

  const cardWeightOverrides: Record<string, number> = { ...current.cardWeightOverrides };
  if (raw.cardWeightOverrides && typeof raw.cardWeightOverrides === 'object') {
    for (const [cid, w] of Object.entries(raw.cardWeightOverrides as Record<string, unknown>)) {
      const num = Number(w);
      const maxCardW = cardWeightMode === 'percentage' ? 100 : 10000;
      if (!Number.isFinite(num) || num < 0 || num > maxCardW) {
        return { ok: false, error: `Invalid draw weight override for card '${cid}' (must be 0..${maxCardW}).` };
      }
      cardWeightOverrides[cid] = Number(num.toFixed(3));
    }
  }

  const duplicateCoreValues = { ...current.duplicateCoreValues };
  if (raw.duplicateCoreValues && typeof raw.duplicateCoreValues === 'object') {
    for (const r of ['COMMON', 'RARE', 'MYTHIC', 'EPIC', 'SHADOW', 'LEGENDARY'] as CardRarity[]) {
      const v = (raw.duplicateCoreValues as Record<string, unknown>)[r];
      if (v !== undefined) {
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
      updatedAt: new Date().toISOString(),
    },
  };
}

export function validateScenarioInput(
  raw: Record<string, unknown>,
  seasonId: number,
): { ok: true; scenario: ScenarioRecord } | { ok: false; error: string } {
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (title.length < 3 || title.length > 64) {
    return { ok: false, error: 'Scenario title must be 3–64 characters.' };
  }
  const day_start = Number(raw.day_start ?? 1);
  const day_end = Number(raw.day_end ?? 7);
  if (!Number.isInteger(day_start) || !Number.isInteger(day_end) || day_start < 1 || day_end < day_start || day_end > 90) {
    return { ok: false, error: 'Scenario day range invalid (1 <= day_start <= day_end <= 90).' };
  }
  const hidden_rule_text =
    typeof raw.hidden_rule_text === 'string' ? raw.hidden_rule_text.trim().slice(0, 160) : '';
  if (hidden_rule_text.length < 4) {
    return { ok: false, error: 'hidden_rule_text is required.' };
  }

  const rmRaw = (raw.rule_modifier && typeof raw.rule_modifier === 'object' ? raw.rule_modifier : {}) as Record<string, unknown>;
  const rule_modifier: ScenarioRecord['rule_modifier'] = {};
  if (rmRaw.warriorAtkDelta !== undefined) {
    const v = Number(rmRaw.warriorAtkDelta);
    if (!Number.isInteger(v) || v < -3 || v > 4) return { ok: false, error: 'warriorAtkDelta must be -3..4.' };
    rule_modifier.warriorAtkDelta = v;
  }
  if (rmRaw.sentinelDefDelta !== undefined) {
    const v = Number(rmRaw.sentinelDefDelta);
    if (!Number.isInteger(v) || v < -3 || v > 4) return { ok: false, error: 'sentinelDefDelta must be -3..4.' };
    rule_modifier.sentinelDefDelta = v;
  }
  if (rmRaw.mageBoostMultiplier !== undefined) {
    const v = Number(rmRaw.mageBoostMultiplier);
    if (!Number.isFinite(v) || v < 1 || v > 2) return { ok: false, error: 'mageBoostMultiplier must be 1..2.' };
    rule_modifier.mageBoostMultiplier = v;
  }
  if (rmRaw.shadowEscalationDelta !== undefined) {
    const v = Number(rmRaw.shadowEscalationDelta);
    if (!Number.isInteger(v) || v < 0 || v > 4) return { ok: false, error: 'shadowEscalationDelta must be 0..4.' };
    rule_modifier.shadowEscalationDelta = v;
  }
  if (rmRaw.extractionChanceBonus !== undefined) {
    const v = Number(rmRaw.extractionChanceBonus);
    if (!Number.isInteger(v) || v < 0 || v > 25) return { ok: false, error: 'extractionChanceBonus must be 0..25.' };
    rule_modifier.extractionChanceBonus = v;
  }

  const rwRaw = (raw.rewards && typeof raw.rewards === 'object' ? raw.rewards : {}) as Record<string, unknown>;
  const rewards = {
    cores: Math.max(0, Math.min(200, Number.isInteger(Number(rwRaw.cores)) ? Number(rwRaw.cores) : 20)),
    rp: Math.max(0, Math.min(100, Number.isInteger(Number(rwRaw.rp)) ? Number(rwRaw.rp) : 15)),
    packBonus: Boolean(rwRaw.packBonus),
    shadowExtractionChanceBonus: Math.max(
      0,
      Math.min(25, Number.isInteger(Number(rwRaw.shadowExtractionChanceBonus)) ? Number(rwRaw.shadowExtractionChanceBonus) : 0),
    ),
  };

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
  const scenario_id =
    typeof raw.scenario_id === 'string' && /^[a-z0-9_-]{3,48}$/.test(raw.scenario_id)
      ? raw.scenario_id
      : `scen-${slug || 'gate'}-${crypto.randomBytes(2).toString('hex')}`;
  const now = new Date().toISOString();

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
      updated_at: now,
    },
  };
}
