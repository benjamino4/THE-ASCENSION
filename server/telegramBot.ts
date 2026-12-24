import {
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
  buildEconomyReport,
  buildPlayerReport,
  buildSeasonReport,
  getAdminGroupChatId,
  getAdminSummary,
  isAdminTelegramId,
  type AdminActorContext,
} from './adminService.ts';
import { createAntiCheatLog } from './anticheat.ts';
import { getTelegramBotToken } from './auth.ts';
import { CARD_STAT_BUDGETS, EFFECT_TEMPLATES } from './registry.ts';
import {
  appendAdminAuditLog,
  applyStoreUnlockToPlayerRecord,
  ensureStoreConfig,
  getEffectiveStoreCatalog,
  hydrateDbDefaults,
  type BotWizardSession,
  type DatabaseState,
  type ServerStore,
} from './store.ts';
import {
  ALL_CARD_ART_MOTIF_KEYS,
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_GAME_CONFIG,
  DEFAULT_PACK_CONFIG,
  PANTHEON_DIVINE_RANKS,
  RANK_TIERS,
  SKILL_ICON_MOTIFS,
  STORE_CATALOG,
  computeNormalizedPackOdds,
  formatSkillCooldownDuration,
  getSkillEffectSummary,
  resolveCardEffectInfo,
  type CardRarity,
  type CardStarTier,
  type DynamicSkillDef,
  type FeatureFlagKey,
  type GlobalGameConfig,
  type SkillEffectType,
  type SkillIconKey,
  type StoreItemId,
} from '../src/gameState.ts';

export interface TelegramInlineButton {
  text: string;
  callback_data: string;
}

export interface TelegramReplyPayload {
  chatId: string;
  text: string;
  replyMarkup?: {
    inline_keyboard: TelegramInlineButton[][];
  };
}

export interface TelegramUpdateUser {
  id: number | string;
  username?: string;
  first_name?: string;
}

export interface TelegramUpdateChat {
  id: number | string;
  type: 'private' | 'group' | 'supergroup' | 'channel' | string;
  title?: string;
}

export interface TelegramPreCheckoutQuery {
  id: string;
  from?: TelegramUpdateUser;
  currency?: string;
  total_amount?: number;
  invoice_payload?: string;
}

export interface TelegramSuccessfulPayment {
  currency?: string;
  total_amount?: number;
  invoice_payload?: string;
  telegram_payment_charge_id?: string;
  provider_payment_charge_id?: string;
}

export interface TelegramWebhookUpdate {
  update_id?: number;
  pre_checkout_query?: TelegramPreCheckoutQuery;
  message?: {
    message_id?: number;
    from?: TelegramUpdateUser;
    chat?: TelegramUpdateChat;
    text?: string;
    successful_payment?: TelegramSuccessfulPayment;
  };
  callback_query?: {
    id: string;
    from?: TelegramUpdateUser;
    data?: string;
    message?: {
      message_id?: number;
      chat?: TelegramUpdateChat;
    };
  };
}

export interface TelegramWebhookResult {
  ok: boolean;
  handled: boolean;
  ignoredReason?: string;
  replies: TelegramReplyPayload[];
}

function assertCallbackLen(code: string): string {
  return Buffer.byteLength(code, 'utf8') <= 64 ? code : code.slice(0, 64);
}

function btn(text: string, callback_data: string): TelegramInlineButton {
  return { text, callback_data: assertCallbackLen(callback_data) };
}

function withNav(
  rows: TelegramInlineButton[][],
  opts: {
    back?: string;
    page?: number;
    totalPages?: number;
    pagePrefix?: string;
    includeCancel?: boolean;
  } = {},
): { inline_keyboard: TelegramInlineButton[][] } {
  const out = [...rows];
  if (opts.pagePrefix && opts.page && opts.totalPages && opts.totalPages > 1) {
    const pRow: TelegramInlineButton[] = [];
    if (opts.page > 1) {
      pRow.push(btn('← Prev', `${opts.pagePrefix}${opts.page - 1}`));
    }
    pRow.push(btn(`Page ${opts.page}/${opts.totalPages}`, 'm:noop'));
    if (opts.page < opts.totalPages) {
      pRow.push(btn('Next →', `${opts.pagePrefix}${opts.page + 1}`));
    }
    out.push(pRow);
  }
  const navRow: TelegramInlineButton[] = [];
  if (opts.back) navRow.push(btn('↩ Back', opts.back));
  if (opts.includeCancel !== false) navRow.push(btn('❌ Cancel', 'menu:cancel'));
  navRow.push(btn('🏠 Home', 'menu:admin'));
  out.push(navRow);
  return { inline_keyboard: out };
}

function buildAdminMainMenu(): { inline_keyboard: TelegramInlineButton[][] } {
  return {
    inline_keyboard: [
      [btn('📊 Summary', 'menu:admin'), btn('📘 Help Guide', 'menu:help'), btn('🃏 Cards', 'menu:cards:1')],
      [btn('👥 Players', 'pl:p:1'), btn('🤖 Bots', 'bt:p:1'), btn('⚖️ Global Stats', 'menu:stats')],
      [btn('💰 Economy', 'menu:economy'), btn('🏆 Season', 'menu:season'), btn('🎒 Packs', 'menu:packconfig')],
      [btn('🌑 Scenarios', 'menu:scenario'), btn('⭐ Store Items', 'st:m'), btn('📜 Audit Logs', 'au:p:1')],
      [btn('✨ Effects', 'ef:p:1'), btn('⚡ Skills', 'menu:skills:1'), btn('⚔️ Battles', 'ba:p:1')],
      [btn('🛡️ Anti-Cheat', 'ac:p:1'), btn('✨ Create Effect', 'menu:createeffect'), btn('➕ Create Card', 'menu:createcard')],
      [btn('❌ Cancel Wizard', 'menu:cancel')],
    ],
  };
}

function formatSkillsPage(db: DatabaseState, page = 1) {
  const data = adminGetSkillsPage(db, page, 6);
  const lines = data.skills.map(
    (s, idx) =>
      `${(data.page - 1) * data.pageSize + idx + 1}. ${s.active === false ? '🚫' : '⚡'} ${s.name} [${s.effect_type}] · ${s.type} · CD ${formatSkillCooldownDuration(s.cooldown_seconds)} · Owners: ${s.ownerCount}`,
  );
  const rows = data.skills.map((s, idx) => [
    btn(`${s.active === false ? '🚫' : '⚡'} ${s.name.slice(0, 18)} (${s.effect_type.replace('STANCE_', '')})`, `sk:s:${data.page}:${idx}`),
  ]);
  rows.push([btn('➕ Create New Skill', 'sk:new'), btn('🗑 DELETE ALL', 'da:skills:1')]);
  return {
    text: `PASSIVE SKILLS (${data.totalSkills} total)\n${lines.join('\n') || 'None'}`,
    replyMarkup: withNav(rows, {
      back: 'menu:admin',
      page: data.page,
      totalPages: data.totalPages,
      pagePrefix: 'sk:p:',
    }),
  };
}

function formatSkillDetail(db: DatabaseState, skillId: string) {
  const skill = db.skill_registry?.[skillId];
  if (!skill) {
    return {
      text: `Skill '${skillId}' not found.`,
      replyMarkup: withNav([], { back: 'menu:skills:1' }),
    };
  }
  const owners = Object.values(db.players).filter(
    (p) => (p.owned_skill_ids ?? []).includes(skillId) || (p.equipped_skill_ids ?? []).includes(skillId),
  ).length;
  const text = [
    `SKILL DETAIL · ${skill.name}`,
    `ID: ${skill.skill_id} · Active: ${skill.active === false ? 'NO' : 'YES'}`,
    `Category: ${skill.type} · Effect: ${skill.effect_type}`,
    `Summary: ${getSkillEffectSummary(skill)}`,
    `Icon: ${skill.icon_key} · Scope: ${skill.target_count}× ${skill.target_scope}`,
    `Trigger: ${skill.trigger_phase} · Freq: ${skill.frequency}`,
    `Cooldown: ${formatSkillCooldownDuration(skill.cooldown_seconds)} (${skill.cooldown_seconds}s)`,
    `Unlock: ${skill.unlock_source?.kind ?? 'RANK'}${skill.unlock_source?.rank ? ` (${skill.unlock_source.rank})` : ''}`,
    `Players owning/equipped: ${owners}`,
  ].join('\n');
  const replyMarkup = withNav(
    [
      [btn('✏️ Edit Name', 'sk:en'), btn('🏷 Edit Type', 'sk:et')],
      [btn('⚙️ Edit Effect', 'sk:ee'), btn('🔢 Edit Params', 'sk:ep')],
      [btn('🎨 Edit Icon', 'sk:ei:1'), btn('⏱ Edit Cooldown', 'sk:ecd')],
      [btn('🎯 Edit Trigger', 'sk:etr'), btn(skill.active === false ? '✅ Activate' : '🚫 Disable', 'sk:tg')],
      [btn('🎁 Gift to Player', 'sk:g:1'), btn('🗑 Delete Skill', 'sk:dl')],
    ],
    { back: 'menu:skills:1' },
  );
  return { text, replyMarkup };
}

function buildSkillIconPickerRows(page: number, prefix: string, backCb: string) {
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(SKILL_ICON_MOTIFS.length / pageSize));
  const safePage = Math.max(1, Math.min(totalPages, page));
  const startIdx = (safePage - 1) * pageSize;
  const slice = SKILL_ICON_MOTIFS.slice(startIdx, startIdx + pageSize);
  const rows: TelegramInlineButton[][] = [];
  const iconEmoji = (ef: SkillEffectType) =>
    ef === 'HEALING' ? '💚' : ef === 'BOOSTER' ? '🔥' : ef === 'STANCE_SWAP' ? '🔄' : '💀';
  for (let i = 0; i < slice.length; i += 2) {
    const chunk = slice.slice(i, i + 2);
    rows.push(
      chunk.map((m, offset) => btn(`${iconEmoji(m.effectType)} ${m.label}`, `${prefix}${startIdx + i + offset}`)),
    );
  }
  return {
    page: safePage,
    totalPages,
    replyMarkup: withNav(rows, {
      back: backCb,
      page: safePage,
      totalPages,
      pagePrefix: prefix === 'sk:cik:' ? 'sk:ci:' : 'sk:ei:',
    }),
  };
}

function parseInlineKeyValues(tokens: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const tok of tokens) {
    const eq = tok.indexOf('=');
    if (eq > 0) {
      const k = tok.slice(0, eq).trim();
      const v = tok.slice(eq + 1).trim();
      if (k) out[k] = v;
    }
  }
  return out;
}

function tryParseJsonTail(text: string): Record<string, unknown> | null {
  const idx = text.indexOf('{');
  if (idx < 0) return null;
  try {
    const parsed = JSON.parse(text.slice(idx));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function parseEffectParamsText(raw: string): Record<string, number> | null {
  const trimmed = raw.trim();
  const json = tryParseJsonTail(trimmed);
  if (json) {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(json)) {
      const n = Number(v);
      if (Number.isInteger(n) && n >= 0) out[k] = n;
    }
    return Object.keys(out).length > 0 ? out : null;
  }
  const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(kvs)) {
    const n = Number(v);
    if (Number.isInteger(n) && n >= 0) out[k] = n;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function formatSummaryText(db: DatabaseState): string {
  const s = getAdminSummary(db);
  return [
    `THE ASCENDED · ADMIN CONSOLE`,
    `Season ${s.season.season_id} · Day ${s.season.season_day}/${s.season.season_total_days} · New Gods: ${s.season.season_new_gods_ascended}/${db.game_config?.seasonNewGodsCap ?? 12}`,
    `Players: ${s.totalPlayers} (Banned: ${s.bannedPlayers}, Flagged: ${s.flaggedPlayers})`,
    `Global Cards: ${s.activeGlobalCards}/${s.totalGlobalCards} active · Effects: ${s.enabledEffects}/${s.totalEffects}`,
    `Active Bots: ${s.activeBots}/${s.totalBots} · Matchmaking Queue: ${s.queuedMatchmaking}`,
    `Active Scenarios: ${s.activeScenarios}`,
    `Pack Price: ${s.packConfig.packPrice} Cores (C ${s.packConfig.rarityWeights.COMMON}% / R ${s.packConfig.rarityWeights.RARE}% / M ${s.packConfig.rarityWeights.MYTHIC}% / S ${s.packConfig.rarityWeights.SHADOW}% / L ${s.packConfig.rarityWeights.LEGENDARY}%)`,
    `Pack Opens: ${s.totalPackOpens} · Battles: ${s.totalBattles}`,
    `Anti-Cheat Events: ${s.antiCheatEvents} · Audit Logs: ${s.auditLogCount}`,
    ``,
    `Tap a button below or use slash commands (/help for CLI reference).`,
  ].join('\n');
}

function formatAdminHelpText(): string {
  const itemIds = STORE_CATALOG.map((it) => it.id).join(', ');
  return [
    `THE ASCENDED · ADMIN COMMAND GUIDE`,
    ``,
    `GUIDED MENUS (BUTTON-FIRST)`,
    `• /admin — Main Console with Cards, Players, Bots, Global Stats, Store, Season & Audit Logs`,
    `• Tap any Card, Player, Bot, or Store Item to open actions + Confirmation summary (no manual ID typing needed!)`,
    ``,
    `SLASH COMMAND SHORTCUTS (CLI POWER TOOLS)`,
    `• /help or /adminhelp — This complete command reference`,
    `• /report <tg_id|season|economy> — Detailed player ledger or global report`,
    `• /economy — Cores flow, pack drop rates & drift audit`,
    `• /cards [page] — Paginated global cards with stars, ATK/DEF/HP, motif, supply & weight`,
    `• /createcard — 8-step guided card builder (buttons or text)`,
    `• /editcard <id> key=val — Edit stats/stars/motif/supply/effect`,
    `• /createeffect — Guided effect creator or /createeffect template=empower_atk`,
    `• /stats [key=val] — Adjust Core HP, Liquid HP, Perfect Fit bonuses, Awakening HP, Star/Stat Caps & Season Days`,
    `• /packconfig price=40 COMMON=38 RARE=30 MYTHIC=19 SHADOW=9 LEGENDARY=4 holo=25`,
    `• /setprice <item_id> <stars|free|priceless> [tg_id] — Set Telegram Stars price (0 = PRICELESS)`,
    `• /giftitem <tg_id> <item_id> — Instantly grant Store item (${itemIds})`,
    `• /gift <tg_id> cores=100 rp=50 card=<id> shadow=<id>`,
    `• /scenario list | toggle <id> on|off | /season day=<N> | reset | reset_leaderboard`,
    `• /ban <tg_id> [reason] | /unban <tg_id> | /ascend <tg_id> [rank] | /resetdb`,
    `• /cancel — Abort any active wizard`,
  ].join('\n');
}

function formatCardsPage(db: DatabaseState, page = 1): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  const res = adminGetCardsPage(db, page, 8);
  const lines = res.cards.map((c, idx) => {
    const supply = c.maxSupply ? `${c.mintedCount ?? 0}/${c.maxSupply}` : `${c.mintedCount ?? 0}/∞`;
    return `${idx + 1}. ${c.name} • ${c.classType} • ${c.rarity} • ${c.starTier}★ • ${c.atk}/${c.def}/${c.hp ?? 10} • ${c.effectId ?? 'none'} • ${c.artMotifKey} • Sup ${supply}${c.active ? '' : ' [OFF]'}`;
  });
  const rows: TelegramInlineButton[][] = [];
  for (let i = 0; i < res.cards.length; i += 2) {
    const row: TelegramInlineButton[] = [];
    const c1 = res.cards[i]!;
    row.push(btn(`${i + 1}. ${c1.name.slice(0, 14)} (${c1.starTier}★)`, `cd:s:${res.page}:${i}`));
    const c2 = res.cards[i + 1];
    if (c2) {
      row.push(btn(`${i + 2}. ${c2.name.slice(0, 14)} (${c2.starTier}★)`, `cd:s:${res.page}:${i + 1}`));
    }
    rows.push(row);
  }
  rows.push([btn('➕ Create New Card', 'menu:createcard'), btn('🗑 DELETE ALL', 'da:cards:1')]);
  const text = [
    `GLOBAL CARDS REGISTRY (Page ${res.page}/${res.totalPages} · Total ${res.totalCards})`,
    `Tap a card to inspect or edit:`,
    ...lines,
  ].join('\n');
  return {
    text,
    replyMarkup: withNav(rows, {
      back: 'menu:admin',
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: 'menu:cards:',
    }),
  };
}

function formatCardDetail(db: DatabaseState, cardId: string): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  const c = db.global_cards[cardId];
  if (!c) {
    return {
      text: `Card '${cardId}' no longer exists.`,
      replyMarkup: withNav([], { back: 'menu:cards:1' }),
    };
  }
  const existingVal = c.existingCount ?? c.mintedCount ?? 0;
  const supply = c.maxSupply ? `${existingVal}/${c.maxSupply} (Minted ${c.mintedCount ?? 0})` : `${existingVal}/Unlimited`;
  const inst = adminGetCardInstances(db, cardId);
  const odds = computeNormalizedPackOdds(Object.values(db.global_cards), db.pack_config);
  const cardOdds = odds.cards.find((entry) => entry.id === cardId);
  const effInfo = resolveCardEffectInfo(
    { effectId: c.effectId, effectParams: c.effectParams },
    db.effect_registry,
  );
  const paramOverrideLine =
    c.effectParams && Object.keys(c.effectParams).length > 0
      ? `\nEffect Params Override: ${JSON.stringify(c.effectParams)} (${effInfo.effectSummary})`
      : '';
  const text = [
    `CARD DETAIL · ${c.name}`,
    `ID: ${c.id}`,
    `Class: ${c.classType} · Rarity: ${c.rarity} · Stars: ${c.starTier}★`,
    `Stats: ATK ${c.atk} / DEF ${c.def} / HP ${c.hp ?? 10}`,
    `Effect: ${c.effectId ?? 'None'}${effInfo.hasEffect ? ` (${effInfo.effectName})` : ''} · Art Motif: ${c.artMotifKey}${paramOverrideLine}`,
    `Weight: ${c.packWeight} (${cardOdds ? `${cardOdds.overallPct}% pull` : '0% pull'}) · Supply: ${supply} · Active: ${c.active ? 'YES' : 'NO'} · Starter: ${c.isStarter ? 'YES' : 'NO'}`,
    `Live Player Copies: ${inst.instances.length} (Edits sync automatically)`,
  ].join('\n');
  return {
    text,
    replyMarkup: withNav(
      [
        [btn('⚔️ Edit Stats', 'cd:st'), btn('⭐ Edit Stars', 'cd:sr')],
        [btn('🏷 Edit Rarity', 'cd:rr'), btn('⚖️ Pull Weight / %', 'cd:wt')],
        [btn('🎨 Edit Art', 'cd:at:1'), btn('✨ Edit Effect', 'cd:ef:1')],
        [btn('⚙️ Effect Params', 'cd:ep'), btn('📦 Edit Supply', 'cd:su')],
        [btn(c.active ? '🚫 Disable Card' : '✅ Enable Card', 'cd:tg'), btn(c.isStarter ? '⭐ Unset Starter' : '🌟 Mark Starter', 'cd:str')],
        [btn(`👥 Instances (${inst.instances.length})`, 'cd:vi'), btn('🧬 Duplicate Variant', 'cd:dv')],
        [btn('🗑️ Delete Card', 'cd:dl')],
      ],
      { back: 'menu:cards:1' },
    ),
  };
}

type GameStatsCategory = 'cor' | 'tim' | 'pen' | 'pal' | 'bon' | 'end' | 'flg';

const GAME_STAT_FIELDS: Array<{
  key: keyof GlobalGameConfig;
  label: string;
  step: number;
  min: number;
  max: number;
  category: GameStatsCategory;
  desc?: string;
}> = [
  // 0..11 preserved at exact indices for backwards compatibility
  { key: 'baseCoreHp', label: 'Player HP (Vessel)', step: 1, min: 6, max: 30, category: 'cor', desc: 'Starting Player Vessel HP (e.g. 20 = 20 max HP).' },
  { key: 'liquidHpScale', label: 'Liquid HP', step: 0.1, min: 0.6, max: 1.5, category: 'cor', desc: 'Multiplier on base card HP pools (e.g. 1.0 = 100%).' },
  { key: 'perfectFitWarriorAtk', label: 'PF Warrior', step: 1, min: 0, max: 5, category: 'cor', desc: 'Warrior Native Slot ATK bonus (e.g. +2 ATK).' },
  { key: 'perfectFitSentinelDef', label: 'PF Sentinel', step: 1, min: 0, max: 5, category: 'cor', desc: 'Sentinel Native Slot DEF bonus (e.g. +2 DEF).' },
  { key: 'perfectFitMageSpecial', label: 'PF Mage', step: 1, min: 0, max: 5, category: 'cor', desc: 'Mage Native Slot buff/special boost (e.g. +2).' },
  { key: 'packPrice', label: 'Pack Price', step: 5, min: 10, max: 500, category: 'cor', desc: 'Cores cost per Obsidian Pack (e.g. 40 Cores).' },
  { key: 'seasonTotalDays', label: 'Season Days', step: 5, min: 15, max: 180, category: 'cor', desc: 'Length of one competitive Season in days (e.g. 90d).' },
  { key: 'awakeningHpThreshold', label: 'Awaken Player HP', step: 1, min: 1, max: 8, category: 'cor', desc: 'Final Trial awakens when Player HP <= threshold (e.g. 4 HP).' },
  { key: 'starScalingFactor', label: 'Star Scale', step: 0.1, min: 0.5, max: 2.0, category: 'cor', desc: 'Stat multiplier per Star Tier step (e.g. 1.0x).' },
  { key: 'statCapMultiplier', label: 'Stat Cap', step: 0.1, min: 0.7, max: 1.5, category: 'cor', desc: 'Ceiling multiplier for boosted combat stats (e.g. 1.0x).' },
  { key: 'ascensionTopCap', label: 'Ascend Cap', step: 5, min: 5, max: 200, category: 'cor', desc: 'Top ladder slots eligible for Ascension (e.g. Top 50).' },
  { key: 'seasonNewGodsCap', label: 'New Gods Cap', step: 1, min: 1, max: 50, category: 'cor', desc: 'Max players newly crowned Ascended per Season (e.g. 10).' },
  // 12.. Timers & Reconnect
  { key: 'activationTimerSeconds', label: 'Activation Secs', step: 5, min: 10, max: 45, category: 'tim', desc: 'Stage 1 planning timer per round (e.g. 30s).' },
  { key: 'battleDeclareTimerSeconds', label: 'Battle Declare Secs', step: 2, min: 5, max: 30, category: 'tim', desc: 'Stage 2 pairing declaration timer (e.g. 15s).' },
  { key: 'clashRevealTimerSeconds', label: 'Clash Reveal Secs', step: 5, min: 5, max: 45, category: 'tim', desc: 'Max clash result pause window in secs (e.g. 15s).' },
  { key: 'botFallbackSeconds', label: 'Bot Fallback Secs', step: 2, min: 5, max: 30, category: 'tim', desc: 'Queue seconds before offering Bot match (e.g. 10s).' },
  { key: 'maxReconnectRetries', label: 'Reconnect Retries', step: 1, min: 2, max: 10, category: 'tim', desc: 'WS reconnect attempts before forfeit (e.g. 5 retries).' },
  // 17.. Timeout Penalties
  { key: 'timeoutPenaltyHp', label: 'Timeout HP Loss', step: 1, min: 0, max: 8, category: 'pen', desc: 'Stage 1 timeout Player HP penalty (e.g. 3 = -3 HP).' },
  { key: 'maxPenaltyHpPerRound', label: 'Max Penalty/Rnd', step: 1, min: 0, max: 10, category: 'pen', desc: 'Legacy alias for max HP lost to timeouts per round (e.g. 3).' },
  // 19.. Tactical Bonuses & Caps
  { key: 'totalTacticalBonusCap', label: 'Total Bonus Cap', step: 1, min: 0, max: 8, category: 'bon', desc: 'Max sum of tactical + Element Edge ATK bonuses per swing (e.g. 4).' },
  { key: 'breachBonusValue', label: 'Breach Val', step: 1, min: 0, max: 5, category: 'bon', desc: 'ATK bonus vs Mage when opposing Front opening is empty.' },
  { key: 'breachBonusCap', label: 'Breach Cap', step: 1, min: 0, max: 5, category: 'bon', desc: 'Max Breach Bonus per attack (e.g. 2).' },
  { key: 'directBreachValue', label: 'Direct Breach Val', step: 1, min: 0, max: 5, category: 'bon', desc: 'ATK bonus when attacking Player HP directly with empty lane.' },
  { key: 'directBreachCap', label: 'Direct Breach Cap', step: 1, min: 0, max: 5, category: 'bon', desc: 'Max Direct Breach Bonus per attack (e.g. 2).' },
  { key: 'duelistEdgeValue', label: 'Duelist Edge Val', step: 1, min: 0, max: 5, category: 'bon', desc: 'ATK bonus in isolated 1v1 lane duel (e.g. +1 ATK).' },
  { key: 'duelistEdgeCap', label: 'Duelist Edge Cap', step: 1, min: 0, max: 5, category: 'bon', desc: 'Max Duelist Edge per attack (e.g. 1).' },
  { key: 'guardHoldDefBonus', label: 'Guard Hold DEF', step: 1, min: 0, max: 5, category: 'bon', desc: 'Sentinel DEF bonus when holding Aligned lane (e.g. +1 DEF).' },
  { key: 'guardHoldCap', label: 'Guard Hold Cap', step: 1, min: 0, max: 5, category: 'bon', desc: 'Max Guard Hold DEF bonus (e.g. 1).' },
  { key: 'flankBonusValue', label: 'Flank Val', step: 1, min: 0, max: 5, category: 'bon', desc: 'ATK bonus when 2 attackers strike same target slot (e.g. +1).' },
  { key: 'flankBonusCap', label: 'Flank Cap', step: 1, min: 0, max: 5, category: 'bon', desc: 'Max Flank Bonus per attack (e.g. 1).' },
  { key: 'elementEdgeValue', label: 'Element Edge Val', step: 1, min: 0, max: 3, category: 'bon', desc: 'Legacy Element Edge ATK bonus value (e.g. 1).' },
  { key: 'elementEdgeCap', label: 'Element Edge Cap', step: 1, min: 0, max: 3, category: 'bon', desc: 'Max Element Edge contribution per attack (e.g. 1).' },
  // 32..34 Draw & Anti-Stalemate (preserved indices)
  { key: 'antiStalemateChipDamage', label: 'Chip Damage', step: 1, min: 0, max: 3, category: 'end', desc: 'Passive HP chip per round during endless stall (e.g. 1 HP).' },
  { key: 'antiStalemateDefDecayValue', label: 'DEF Decay', step: 1, min: 0, max: 3, category: 'end', desc: 'DEF reduction on stagnant holds when enabled (e.g. -1 DEF).' },
  { key: 'drawRpDelta', label: 'Draw RP Delta', step: 1, min: -20, max: 20, category: 'end', desc: 'RP change awarded to both sides on a Draw (e.g. 0 RP).' },
  // 35.. Fix 26 Extended Admin Controls
  { key: 'stage2TimeoutPenalty', label: 'Stage 2 HP Loss', step: 1, min: 0, max: 5, category: 'pen', desc: 'Player HP lost if Stage 2 pairing timer expires (e.g. 1 = -1 HP).' },
  { key: 'perRoundPenaltyCap', label: 'Round Pen Cap', step: 1, min: 0, max: 10, category: 'pen', desc: 'Max total timeout HP lost in a single round (e.g. 3 -> max -3 HP/rnd).' },
  { key: 'maxBuffPerStatPerClash', label: 'Max Buff/Stat', step: 1, min: 1, max: 10, category: 'bon', desc: 'Hard cap on per-stat (+ATK/+DEF/+HP) Mage/Skill buff per clash (e.g. 4).' },
  { key: 'elementEdgeBonus', label: 'Elem Edge Bonus', step: 1, min: 0, max: 5, category: 'bon', desc: 'ATK bonus on elemental advantage (Fire>Frost>Shadow>Earth>Air>Fire).' },
  { key: 'maxHandSize', label: 'Max Hand Size', step: 1, min: 3, max: 8, category: 'pal', desc: 'Max unplaced cards held in battle hand (e.g. 5; shows 3 + scroll).' },
  { key: 'stalemateConsecutiveRounds', label: 'Stalemate Rnds', step: 1, min: 1, max: 6, category: 'end', desc: 'Consecutive 0-front-card rounds before Stalemate Draw/Resolve (e.g. 2).' },
  { key: 'stalemateRpRewardWin', label: 'Stalemate RP', step: 2, min: 0, max: 50, category: 'end', desc: 'RP awarded to higher-HP winner on Stalemate resolution (e.g. 10 RP).' },
  { key: 'hardRoundCap', label: 'Hard Round Cap', step: 5, min: 10, max: 100, category: 'end', desc: 'Max round count before forced Round Cap end (e.g. 25).' },
  { key: 'roundCapRpRewardWin', label: 'Round Cap RP', step: 2, min: 0, max: 50, category: 'end', desc: 'RP awarded to higher-HP winner at Hard Round Cap (e.g. 10 RP).' },
  { key: 'fallbackPollingThreshold', label: 'Poll Threshold', step: 1, min: 1, max: 5, category: 'tim', desc: 'Failed WS reconnect attempts before HTTP polling starts (e.g. 2).' },
  { key: 'fallbackPollingIntervalMs', label: 'Poll Interval ms', step: 250, min: 500, max: 5000, category: 'tim', desc: 'Fallback GET /battle/:id/snapshot poll interval (e.g. 1000ms).' },
  { key: 'pingIntervalMs', label: 'WS Ping ms', step: 250, min: 500, max: 5000, category: 'tim', desc: 'Normal WS heartbeat ping cadence in ms (e.g. 1000ms).' },
  { key: 'pongTimeoutMs', label: 'WS Pong ms', step: 500, min: 1500, max: 10000, category: 'tim', desc: 'Max wait for WS pong before reconnect (e.g. 3000ms).' },
  { key: 'litePingIntervalMs', label: 'Lite Ping ms', step: 250, min: 1000, max: 5000, category: 'tim', desc: 'Lite-mode WS heartbeat ping cadence in ms (e.g. 1500ms).' },
  { key: 'litePongTimeoutMs', label: 'Lite Pong ms', step: 500, min: 2000, max: 12000, category: 'tim', desc: 'Lite-mode max wait for WS pong in ms (e.g. 4500ms).' },
  { key: 'instabilityPingIntervalMs', label: 'Instab Ping ms', step: 100, min: 250, max: 2000, category: 'tim', desc: 'Elevated ping cadence after 2 late pongs (e.g. 500ms for 30s).' },
  { key: 'opponentMoveMaxPerSec', label: 'Opp Move/s Cap', step: 1, min: 1, max: 10, category: 'tim', desc: 'Max coalesced opponent_move broadcasts per sec (e.g. 4/sec).' },
  { key: 'revealDurationMs', label: 'Reveal Dur ms', step: 100, min: 1000, max: 5000, category: 'tim', desc: 'Total sequenced Clash Reveal phase budget in ms (e.g. 2100ms).' },
  { key: 'maxAnimatedNodesNormal', label: 'Anim Nodes Norm', step: 2, min: 4, max: 24, category: 'cor', desc: 'Concurrent clash FX node cap in Normal mode (e.g. 12).' },
  { key: 'maxAnimatedNodesLite', label: 'Anim Nodes Lite', step: 1, min: 2, max: 12, category: 'cor', desc: 'Concurrent clash FX node cap in Lite mode (e.g. 6).' },
];

const GAME_BOOL_RULES: Array<{
  key: keyof GlobalGameConfig;
  label: string;
  category: GameStatsCategory;
  desc?: string;
}> = [
  // 0..16 preserved at exact indices
  { key: 'pauseTimerOnReconnect', label: 'Pause Timer on Reconnect', category: 'tim' },
  { key: 'exemptTimeoutPenaltyIfNoCards', label: 'Exempt Penalty If No Cards', category: 'pen' },
  { key: 'mageSupportOnly', label: 'Mage Support Only', category: 'pal' },
  { key: 'allowSlotSwaps', label: 'Allow Front Swaps', category: 'pal' },
  { key: 'emptyOpeningOverflow', label: 'Empty Opening Overflow', category: 'pal' },
  { key: 'mageBuffSurvivesClash', label: 'Mage Buff Survives Clash', category: 'pal' },
  { key: 'elementsEnabled', label: 'Elements Enabled', category: 'bon' },
  { key: 'breachBonusEnabled', label: 'Breach Bonus', category: 'bon' },
  { key: 'directBreachEnabled', label: 'Direct Breach', category: 'bon' },
  { key: 'duelistEdgeEnabled', label: 'Duelist Edge', category: 'bon' },
  { key: 'guardHoldEnabled', label: 'Guard Hold DEF', category: 'bon' },
  { key: 'flankBonusEnabled', label: 'Flank Bonus', category: 'bon' },
  { key: 'elementEdgeEnabled', label: 'Element Edge', category: 'bon' },
  { key: 'antiStalemateChipEnabled', label: 'Anti-Stalemate Chip', category: 'end' },
  { key: 'antiStalemateDefDecayEnabled', label: 'Anti-Stalemate DEF Decay', category: 'end' },
  { key: 'drawPreserveStreak', label: 'Draw Preserves Streak', category: 'end' },
  { key: 'unlimitedRounds', label: 'Unlimited Rounds', category: 'end' },
  // 17.. Fix 26 Extended Boolean Toggles
  { key: 'burnOnOverdraw', label: 'Burn On Overdraw', category: 'pal', desc: 'Discard newly drawn card if hand already at Max Hand Size.' },
  { key: 'stalemateGuardEnabled', label: 'Stalemate Guard', category: 'end', desc: 'Resolve as STALEMATE after N rounds with zero living front cards.' },
  { key: 'hardRoundCapEnabled', label: 'Hard Round Cap', category: 'end', desc: 'Force ROUND_CAP resolution at Hard Round Cap round limit.' },
  { key: 'compareRawHpOnMutualZero', label: 'Compare Raw HP on 0-0', category: 'end', desc: 'Break 0-0 simultaneous KO ties using underlying negative raw HP.' },
  { key: 'fallbackPollingEnabled', label: 'Fallback Polling', category: 'tim', desc: 'Allow HTTP snapshot polling after >=2 failed WS reconnects in battle.' },
  { key: 'hapticsEnabled', label: 'Haptics Enabled', category: 'cor', desc: 'Enable subtle Telegram WebApp haptic feedback on turn actions.' },
  { key: 'hapticsOnLite', label: 'Haptics on Lite', category: 'cor', desc: 'Keep haptics enabled even on low-RAM Lite devices.' },
];

const GAME_ENUM_RULES: Array<{
  key: keyof GlobalGameConfig;
  label: string;
  options: readonly string[];
  category: GameStatsCategory;
}> = [
  { key: 'defaultPairing', label: 'Default Pairing', options: ['ALIGNED', 'SWAPPED'], category: 'pal' },
  { key: 'twoVsOneAttackOrder', label: '2v1 Order', options: ['LEFT_FIRST', 'RIGHT_FIRST'], category: 'pal' },
  { key: 'practiceBotDifficulty', label: 'Practice Bot', options: ['PASSIVE', 'EASY', 'MEDIUM'], category: 'pal' },
];

const FEATURE_FLAG_KEYS = Object.keys(DEFAULT_FEATURE_FLAGS) as FeatureFlagKey[];

function resolveMergedGameConfig(db: DatabaseState): GlobalGameConfig {
  return {
    ...DEFAULT_GAME_CONFIG,
    ...(db.game_config ?? {}),
    featureFlags: {
      ...DEFAULT_FEATURE_FLAGS,
      ...(db.game_config?.featureFlags ?? {}),
    },
  };
}

function formatGlobalStatsText(db: DatabaseState, category?: GameStatsCategory): string {
  const gc = resolveMergedGameConfig(db);
  const pc = db.pack_config;
  const sc = ensureStoreConfig(db);
  const onOff = (b: boolean | undefined) => (b ? 'ON' : 'OFF');
  const flags = gc.featureFlags ?? DEFAULT_FEATURE_FLAGS;
  const enabledFlagsCount = FEATURE_FLAG_KEYS.filter((k) => flags[k] !== false).length;

  if (category === 'tim') {
    return [
      `GLOBAL RULES · TIMERS, WS HEARTBEAT & REVEAL`,
      `• Activation / Declare / Reveal: ${gc.activationTimerSeconds}s / ${gc.battleDeclareTimerSeconds}s / ${gc.revealDurationMs ?? 2100}ms`,
      `• WS Ping/Pong (Normal): ${gc.pingIntervalMs ?? 1000}ms / ${gc.pongTimeoutMs ?? 3000}ms (Instab: ${gc.instabilityPingIntervalMs ?? 500}ms)`,
      `• WS Ping/Pong (Lite): ${gc.litePingIntervalMs ?? 1500}ms / ${gc.litePongTimeoutMs ?? 4500}ms`,
      `• Reconnect Retries: ${gc.maxReconnectRetries} (Backoff 300..4800ms) · Opp Move Cap: ${gc.opponentMoveMaxPerSec ?? 4}/s`,
      `• HTTP Fallback Polling: ${onOff(gc.fallbackPollingEnabled ?? true)} (after >=${gc.fallbackPollingThreshold ?? 2} failed reconnects @ ${gc.fallbackPollingIntervalMs ?? 1000}ms)`,
      `Tap a setting below to adjust or type a number when editing:`,
    ].join('\n');
  }
  if (category === 'pen') {
    return [
      `GLOBAL RULES · TIMEOUT PENALTIES`,
      `• Stage 1 Timeout: -${gc.timeoutPenaltyHp} HP (Planning expires -> auto-assign)`,
      `• Stage 2 Timeout: -${gc.stage2TimeoutPenalty ?? 1} HP (Declare expires -> default pairing)`,
      `• Per-Round Penalty Cap: max -${gc.perRoundPenaltyCap ?? gc.maxPenaltyHpPerRound} HP per round`,
      `• Exempt If 0 Hand & 0 Slotted Cards (and 0-front skips Stage 2): ${onOff(gc.exemptTimeoutPenaltyIfNoCards)}`,
    ].join('\n');
  }
  if (category === 'pal') {
    return [
      `GLOBAL RULES · PALACE-OPENINGS BOARD & HAND`,
      `• Max Hand Size: ${gc.maxHandSize ?? 5} cards · Burn On Overdraw: ${onOff(gc.burnOnOverdraw ?? false)}`,
      `• Mage Chamber Support-Only: ${onOff(gc.mageSupportOnly)} (Warriors/Sentinels only in Front)`,
      `• Allow Front Slot Swaps: ${onOff(gc.allowSlotSwaps)} · Overflow Mage->Player: ${onOff(gc.emptyOpeningOverflow)}`,
      `• Mage Buff Survives Clash: ${onOff(gc.mageBuffSurvivesClash)} · 2v1 Order: Fixed P1L->P1R->P2L->P2R`,
      `• Practice Bot Difficulty: ${gc.practiceBotDifficulty}`,
    ].join('\n');
  }
  if (category === 'bon') {
    return [
      `GLOBAL RULES · TACTICAL BONUSES & CAPS`,
      `• Total Tactical Bonus Cap: +${gc.totalTacticalBonusCap} per attack · Max Buff/Stat/Clash: +${gc.maxBuffPerStatPerClash ?? 4}`,
      `• Elements Enabled: ${onOff(gc.elementsEnabled)} · Element Edge Bonus: +${gc.elementEdgeBonus ?? gc.elementEdgeValue ?? 1}`,
      `• Breach: ${onOff(gc.breachBonusEnabled)} (+${gc.breachBonusValue}/cap ${gc.breachBonusCap}) · Direct: ${onOff(gc.directBreachEnabled)} (+${gc.directBreachValue}/cap ${gc.directBreachCap})`,
      `• Duelist Edge: ${onOff(gc.duelistEdgeEnabled)} (+${gc.duelistEdgeValue}/cap ${gc.duelistEdgeCap}) · Flank: ${onOff(gc.flankBonusEnabled)} (+${gc.flankBonusValue}/cap ${gc.flankBonusCap})`,
      `• Guard Hold DEF: ${onOff(gc.guardHoldEnabled)} (+${gc.guardHoldDefBonus}/cap ${gc.guardHoldCap})`,
    ].join('\n');
  }
  if (category === 'end') {
    return [
      `GLOBAL RULES · STALEMATE GUARD, ROUND CAP & DRAW`,
      `• Stalemate Guard: ${onOff(gc.stalemateGuardEnabled ?? true)} (${gc.stalemateConsecutiveRounds ?? 2} consecutive 0-front rounds · Win +${gc.stalemateRpRewardWin ?? 10} RP)`,
      `• Hard Round Cap: ${onOff(gc.hardRoundCapEnabled ?? true)} (Round ${gc.hardRoundCap ?? 25} limit · Win +${gc.roundCapRpRewardWin ?? 10} RP)`,
      `• Mutual 0-HP Tiebreak (Compare Raw HP): ${onOff(gc.compareRawHpOnMutualZero ?? true)} · Draw RP: ${gc.drawRpDelta} · Streak: ${onOff(gc.drawPreserveStreak)}`,
      `• Chip Damage: ${onOff(gc.antiStalemateChipEnabled)} (${gc.antiStalemateChipDamage} dmg) · DEF Decay: ${onOff(gc.antiStalemateDefDecayEnabled)}`,
    ].join('\n');
  }
  if (category === 'flg') {
    return [
      `GLOBAL RULES · FEATURE FLAGS (${enabledFlagsCount}/${FEATURE_FLAG_KEYS.length} ON)`,
      ...FEATURE_FLAG_KEYS.map((k) => `• ${k}: ${onOff(flags[k] !== false)}`),
    ].join('\n');
  }

  const storeLines = STORE_CATALOG.map((it) => {
    const price = sc.priceOverrides[it.id] ?? it.defaultStars;
    return `${it.id}: ${price === 0 ? 'PRICELESS (0★)' : `${price}★`}`;
  }).join(' | ');
  return [
    `GLOBAL GAME STATS & BALANCE CONFIG`,
    `1. Player HP (Vessel): ${gc.baseCoreHp} · 2. Liquid HP Scale: ${gc.liquidHpScale}x`,
    `3. PF Warrior: +${gc.perfectFitWarriorAtk} · 4. PF Sentinel: +${gc.perfectFitSentinelDef} · 5. PF Mage: +${gc.perfectFitMageSpecial}`,
    `6. Pack Price: ${gc.packPrice} Cores · 7. Season Days: ${gc.seasonTotalDays}d`,
    `8. Awakening Player HP Threshold: <=${gc.awakeningHpThreshold} HP`,
    `9. Star Scale: ${gc.starScalingFactor}x · 10. Stat Cap Mult: ${gc.statCapMultiplier}x`,
    `11. Ascension Top Cap: Top ${gc.ascensionTopCap} · 12. New Gods Cap: ${gc.seasonNewGodsCap}`,
    `Palace Timers: Act ${gc.activationTimerSeconds}s / Decl ${gc.battleDeclareTimerSeconds}s · Timeout -${gc.timeoutPenaltyHp} HP (Cap ${gc.maxPenaltyHpPerRound}) · Bot ${gc.botFallbackSeconds}s`,
    `Palace Rules: MageSupportOnly=${onOff(gc.mageSupportOnly)} · Default=${gc.defaultPairing} · 2v1=${gc.twoVsOneAttackOrder} · BonusCap=+${gc.totalTacticalBonusCap} · Unlimited=${onOff(gc.unlimitedRounds)}`,
    `Feature Flags Active: ${enabledFlagsCount}/${FEATURE_FLAG_KEYS.length}`,
    `Pack Odds: C ${pc.rarityWeights.COMMON}% / R ${pc.rarityWeights.RARE}% / M ${pc.rarityWeights.MYTHIC}% / S ${pc.rarityWeights.SHADOW}% / L ${pc.rarityWeights.LEGENDARY}%`,
    `Store Stars: ${storeLines}`,
  ].join('\n');
}

function buildGlobalStatsMenu(db?: DatabaseState, category?: GameStatsCategory): { inline_keyboard: TelegramInlineButton[][] } {
  const rows: TelegramInlineButton[][] = [];
  if (!category) {
    rows.push([btn('⏱ Timers & Reconnect', 'gs:c:tim'), btn('⚠️ Timeouts & -3 HP', 'gs:c:pen')]);
    rows.push([btn('🏰 Palace Board Rules', 'gs:c:pal'), btn('⚔️ Tactical Bonuses', 'gs:c:bon')]);
    rows.push([btn('♾️ Draw & Endless', 'gs:c:end'), btn('🚩 Feature Flags', 'gs:c:flg')]);
    rows.push([btn('💎 Core Economy & Season Stats', 'gs:c:cor')]);
    rows.push([btn('🗑️ Reset All Stats to Defaults', 'gs:rst')]);
    return withNav(rows, { back: 'menu:admin' });
  }

  const gc = db ? resolveMergedGameConfig(db) : DEFAULT_GAME_CONFIG;

  if (category === 'flg') {
    const flags = gc.featureFlags ?? DEFAULT_FEATURE_FLAGS;
    for (let i = 0; i < FEATURE_FLAG_KEYS.length; i += 2) {
      const row: TelegramInlineButton[] = [];
      for (let j = 0; j < 2 && i + j < FEATURE_FLAG_KEYS.length; j += 1) {
        const fk = FEATURE_FLAG_KEYS[i + j]!;
        const isOn = flags[fk] !== false;
        row.push(btn(`${isOn ? '🟢' : '🔴'} ${fk}`, `gs:fl:${i + j}`));
      }
      rows.push(row);
    }
    return withNav(rows, { back: 'menu:stats' });
  }

  const bools = GAME_BOOL_RULES.map((b, idx) => ({ ...b, idx })).filter((b) => b.category === category);
  for (let i = 0; i < bools.length; i += 2) {
    const row: TelegramInlineButton[] = [];
    for (let j = 0; j < 2 && i + j < bools.length; j += 1) {
      const b = bools[i + j]!;
      const cur = Boolean(gc[b.key]);
      row.push(btn(`${cur ? '✅' : '❌'} ${b.label}`, `gs:tb:${b.idx}`));
    }
    rows.push(row);
  }

  const enums = GAME_ENUM_RULES.map((e, idx) => ({ ...e, idx })).filter((e) => e.category === category);
  for (const e of enums) {
    rows.push([btn(`🔁 ${e.label}: ${String(gc[e.key] ?? e.options[0])}`, `gs:ce:${e.idx}`)]);
  }

  const nums = GAME_STAT_FIELDS.map((f, idx) => ({ ...f, idx })).filter((f) => f.category === category);
  for (let i = 0; i < nums.length; i += 2) {
    const row: TelegramInlineButton[] = [];
    for (let j = 0; j < 2 && i + j < nums.length; j += 1) {
      const f = nums[i + j]!;
      row.push(btn(`${f.label} (${String(gc[f.key] ?? '')})`, `gs:f:${f.idx}`));
    }
    rows.push(row);
  }

  return withNav(rows, { back: 'menu:stats' });
}

function formatPlayersPage(db: DatabaseState, page = 1): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  const res = adminGetPlayersPage(db, page, 8);
  const lines = res.players.map(
    (p, idx) =>
      `${idx + 1}. ${p.username} (${p.telegram_id}) • ${p.rank} (${p.rp} RP) • ${p.wins}W/${p.losses}L • ${p.cores} Cores${p.banned ? ' [BANNED]' : p.flagged_review ? ' [FLAG]' : ''}`,
  );
  const rows: TelegramInlineButton[][] = [];
  for (let i = 0; i < res.players.length; i += 2) {
    const row: TelegramInlineButton[] = [];
    const p1 = res.players[i]!;
    row.push(btn(`${i + 1}. ${p1.username.slice(0, 12)} (${p1.rank})`, `pl:s:${res.page}:${i}`));
    const p2 = res.players[i + 1];
    if (p2) {
      row.push(btn(`${i + 2}. ${p2.username.slice(0, 12)} (${p2.rank})`, `pl:s:${res.page}:${i + 1}`));
    }
    rows.push(row);
  }
  return {
    text: [
      `PLAYERS DIRECTORY (Page ${res.page}/${res.totalPages} · Total ${res.totalPlayers})`,
      res.players.length > 0 ? 'Select a player to view profile & actions:' : 'No registered players yet.',
      ...lines,
    ].join('\n'),
    replyMarkup: withNav(rows, {
      back: 'menu:admin',
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: 'pl:p:',
    }),
  };
}

function formatPlayerDetail(db: DatabaseState, tgId: string): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  const pr = buildPlayerReport(db, tgId);
  if (!pr) {
    return {
      text: `Player ${tgId} not found.`,
      replyMarkup: withNav([], { back: 'pl:p:1' }),
    };
  }
  const p = pr.player;
  const text = [
    `PLAYER PROFILE · ${p.username} (${p.telegram_id})`,
    `Rank: ${p.rank} (${p.rp} RP · Ladder #${p.ladderRank}) · W/L: ${p.wins}/${p.losses} · Streak: ${p.streak}`,
    `Cores: ${p.cores} · Ascension: ${p.ascension_status}${p.divine_rank ? ` (${p.divine_rank})` : ''}`,
    `Inventory: ${pr.cardsCount} Cards · ${pr.shadowCardsCount} Shadows · Battles: ${pr.battles.length}`,
    `Status: ${p.banned ? `BANNED (${p.ban_reason})` : 'ACTIVE'} · Flagged: ${p.flagged_review ? p.flag_reason : 'NO'}`,
    `Ledger Drift: ${pr.ledgerDrift.hasDrift ? 'ALERT' : 'CLEAN'}`,
  ].join('\n');

  return {
    text,
    replyMarkup: withNav(
      [
        [btn('💎 Edit RP / Cores', 'pl:ed'), btn('🎁 Gift Card', 'pl:gc:1')],
        [btn('🌑 Gift Shadow Card', 'pl:gs:1'), btn('⭐ Gift Store Item', 'pl:gi')],
        [
          btn(p.flagged_review ? '🏳️ Unflag' : '🚩 Flag Review', 'pl:fl'),
          btn(p.banned ? '🔓 Unban Player' : '⛔ Ban Player', p.banned ? 'pl:ub' : 'pl:bn'),
        ],
        [btn('👑 Ascend God', 'pl:as'), btn('🔄 Reset Season Rank', 'pl:rs')],
        [btn('🗑️ Wipe Player Data', 'pl:wp')],
      ],
      { back: 'pl:p:1' },
    ),
  };
}

function formatBotsPage(db: DatabaseState, page = 1): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  const res = adminGetBotsPage(db, page, 8);
  const lines = res.bots.map(
    (b, idx) =>
      `${idx + 1}. ${b.name} • ${b.rank} • ${b.difficulty} • Deck ${b.deckCardIds.length}/5 • ${b.wins}W/${b.losses}L • ${b.active ? 'ACTIVE' : 'OFF'}`,
  );
  const rows: TelegramInlineButton[][] = [];
  for (let i = 0; i < res.bots.length; i += 2) {
    const row: TelegramInlineButton[] = [];
    const b1 = res.bots[i]!;
    row.push(btn(`${i + 1}. ${b1.name.slice(0, 12)} (${b1.rank})`, `bt:s:${res.page}:${i}`));
    const b2 = res.bots[i + 1];
    if (b2) {
      row.push(btn(`${i + 2}. ${b2.name.slice(0, 12)} (${b2.rank})`, `bt:s:${res.page}:${i + 1}`));
    }
    rows.push(row);
  }
  rows.push([btn('➕ Create New Bot', 'bt:new'), btn('🗑 DELETE ALL', 'da:bots:1')]);
  return {
    text: [
      `ARENA BOTS ROSTER (Page ${res.page}/${res.totalPages} · Total ${res.totalBots})`,
      `Active bots serve Matchmaking 10s fallback & rank-scaled duels:`,
      ...lines,
    ].join('\n'),
    replyMarkup: withNav(rows, {
      back: 'menu:admin',
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: 'bt:p:',
    }),
  };
}

function formatBotDetail(db: DatabaseState, botId: string): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  hydrateDbDefaults(db);
  const b = db.bots_registry?.[botId];
  if (!b) {
    return { text: `Bot '${botId}' not found.`, replyMarkup: withNav([], { back: 'bt:p:1' }) };
  }
  const deckNames = b.deckCardIds.map((id) => db.global_cards[id]?.name ?? id).join(', ');
  return {
    text: [
      `BOT PROFILE · ${b.name}`,
      `ID: ${b.bot_id}`,
      `Rank: ${b.rank} · Difficulty: ${b.difficulty} · Active: ${b.active ? 'YES' : 'NO'}`,
      `Record: ${b.wins}W / ${b.losses}L`,
      `5-Card Deck: ${deckNames}`,
    ].join('\n'),
    replyMarkup: withNav(
      [
        [btn('🏅 Edit Rank', 'bt:er'), btn('⚙️ Edit Difficulty', 'bt:ed')],
        [btn('🃏 Edit 5-Card Deck', 'bt:dk:1'), btn(b.active ? '🚫 Disable Bot' : '✅ Enable Bot', 'bt:tg')],
        [btn('🔄 Reset W/L', 'bt:rw'), btn('🗑️ Delete Bot', 'bt:dl')],
      ],
      { back: 'bt:p:1' },
    ),
  };
}

function formatEconomyText(db: DatabaseState): string {
  const r = buildEconomyReport(db);
  const topDrops = Object.entries(r.cardDropDistribution)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, cnt]) => `${name}: ${cnt}`)
    .join(', ');
  return [
    `ECONOMY REPORT`,
    `Players: ${r.totalPlayers} · Cores In Circulation: ${r.totalCoresInCirculation}`,
    `Cores Minted: +${r.coresMinted} · Spent: -${r.coresSpent} · Net Flow: ${r.netCoresFlow}`,
    `Pack Opens: ${r.totalPackOpens} · Price: ${r.packConfig.packPrice} Cores · Holo Odds: ${r.packConfig.holoUnlockOddsPct}%`,
    `Rarity Drops: ${JSON.stringify(r.rarityDistribution)}`,
    `Top Dropped Cards: ${topDrops || 'None yet'}`,
    `Ledger Drift Check: ${r.ledgerDriftReport.clean ? 'CLEAN (0 drift)' : `ALERT (${r.ledgerDriftReport.playersWithDriftCount} players)`}`,
  ].join('\n');
}

function formatSeasonText(db: DatabaseState): string {
  const r = buildSeasonReport(db);
  const topList = r.topSRank
    .slice(0, 5)
    .map((e) => `#${e.position} ${e.username} (${e.telegram_id}) ${e.rp} RP`)
    .join('\n');
  return [
    `SEASON ${r.season.season_id} REPORT`,
    `Day: ${r.season.season_day}/${r.season.season_total_days} · Players: ${r.totalPlayers} · Ascended Gods: ${r.ascendedCount}`,
    `Archived Seasons: ${r.archivedSeasons.length}`,
    `Top S-Rank Contenders:\n${topList || 'None yet'}`,
    ``,
    `Usage: /season day=<N> | /season days=<N> | /season reset | /season reset_leaderboard`,
  ].join('\n');
}

function formatAuditLogsPage(
  db: DatabaseState,
  page = 1,
  actionFilter?: string,
): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  const cleanFilter = actionFilter && actionFilter !== 'ALL' ? actionFilter.toUpperCase() : undefined;
  const res = adminGetAuditLogsPage(db, page, 8, cleanFilter ? { action: cleanFilter } : undefined);
  const lines = res.logs.map(
    (l, i) =>
      `${i + 1}. [${l.result}] ${l.action} -> ${l.target} by ${l.admin_id} (${l.timestamp.slice(0, 16).replace('T', ' ')})`,
  );
  const filterRow = [
    btn(cleanFilter ? 'ALL' : '• ALL', 'au:f:ALL:1'),
    btn('CARD', 'au:f:CARD:1'),
    btn('EFFECT', 'au:f:EFFECT:1'),
    btn('STORE', 'au:f:STORE:1'),
    btn('BATTLE', 'au:f:BATTLE:1'),
  ];
  return {
    text: [
      `ADMIN AUDIT LOGS (${cleanFilter ?? 'ALL'} · Page ${res.page}/${res.totalPages} · Total ${res.totalLogs})`,
      ...(lines.length > 0 ? lines : ['No matching audit logs.']),
    ].join('\n'),
    replyMarkup: withNav([filterRow], {
      back: 'menu:admin',
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: cleanFilter ? `au:f:${cleanFilter}:` : 'au:p:',
    }),
  };
}

function formatEffectsPage(db: DatabaseState, page = 1): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  const res = adminGetEffectsPage(db, page, 8);
  const lines = res.effects.map(
    (e, i) =>
      `${i + 1}. ${e.enabled ? '✅' : '🚫'} ${e.name} · ${e.trigger_phase} · ${e.target} (used by ${e.usedCount})`,
  );
  const rows: TelegramInlineButton[][] = res.effects.map((e, i) => [
    btn(`${e.enabled ? '✅' : '🚫'} ${e.name.slice(0, 20)} (${e.usedCount} cards)`, `ef:i:${res.page}:${i}`),
  ]);
  rows.push([btn('➕ Create Custom Effect', 'menu:createeffect'), btn('🗑 DELETE ALL', 'da:effects:1')]);
  return {
    text: [
      `EFFECTS REGISTRY (Page ${res.page}/${res.totalPages} · Total ${res.totalEffects})`,
      ...(lines.length > 0 ? lines : ['No effects registered.']),
    ].join('\n'),
    replyMarkup: withNav(rows, {
      back: 'menu:admin',
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: 'ef:p:',
    }),
  };
}

function formatActiveBattlesPage(db: DatabaseState, page = 1): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  const res = adminListActiveBattles(db, page, 8);
  const lines = res.battles.map(
    (b, i) => `${i + 1}. ${b.battle_id.slice(0, 12)} · ${b.mode} · T${b.turn} · ${b.status} (${b.usernames.join(' vs ')})`,
  );
  const rows: TelegramInlineButton[][] = res.battles.map((b, i) => [
    btn(`⚔️ End: ${b.battle_id.slice(0, 10)} (${b.mode})`, `ba:i:${res.page}:${i}`),
  ]);
  return {
    text: [
      `ACTIVE / STUCK BATTLES (Page ${res.page}/${res.totalPages} · Total ${res.totalActive})`,
      ...(lines.length > 0 ? lines : ['No active or stuck battles right now.']),
    ].join('\n'),
    replyMarkup: withNav(rows, {
      back: 'menu:admin',
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: 'ba:p:',
    }),
  };
}

function formatAntiCheatLogsPage(db: DatabaseState, page = 1, severity?: string): {
  text: string;
  replyMarkup: { inline_keyboard: TelegramInlineButton[][] };
} {
  const cleanSev = severity && severity !== 'ALL' ? severity.toUpperCase() : undefined;
  const res = adminGetAntiCheatLogsPage(db, page, 8, cleanSev ? { severity: cleanSev } : undefined);
  const lines = res.logs.map(
    (l, i) => `${i + 1}. [${l.severity}] ${l.event_type} · tg:${l.telegram_id} · ${l.details.slice(0, 50)}`,
  );
  const filterRow = [
    btn(cleanSev ? 'ALL' : '• ALL', 'ac:s:ALL:1'),
    btn('HIGH', 'ac:s:HIGH:1'),
    btn('MEDIUM', 'ac:s:MEDIUM:1'),
    btn('LOW', 'ac:s:LOW:1'),
  ];
  return {
    text: [
      `ANTI-CHEAT LOGS (${cleanSev ?? 'ALL'} · Page ${res.page}/${res.totalPages} · Total ${res.totalLogs})`,
      ...(lines.length > 0 ? lines : ['No anti-cheat events recorded.']),
    ].join('\n'),
    replyMarkup: withNav([filterRow], {
      back: 'menu:admin',
      page: res.page,
      totalPages: res.totalPages,
      pagePrefix: cleanSev ? `ac:s:${cleanSev}:` : 'ac:p:',
    }),
  };
}

function buildCreateCardPreviewText(draft: Record<string, unknown>): string {
  const rarity = String(draft.rarity ?? 'COMMON') as CardRarity;
  const stars = Math.max(0, Math.min(5, Number(draft.starTier ?? 0))) as CardStarTier;
  const b = CARD_STAT_BUDGETS[rarity]?.[stars] ?? CARD_STAT_BUDGETS.COMMON[0];
  const atk = Number(draft.atk ?? 0);
  const def = Number(draft.def ?? 0);
  const hp = Number(draft.hp ?? 0);
  const overCap = atk > b.maxAtk || def > b.maxDef || hp > b.maxHp || atk + def + hp > b.maxTotal;
  return [
    `CREATE CARD · REVIEW SUMMARY`,
    `Name: ${String(draft.name ?? 'Unnamed')}`,
    `Class: ${String(draft.classType ?? 'WARRIOR')} · Rarity: ${rarity} · Stars: ${stars}★`,
    `Stats: ATK ${atk} / DEF ${def} / HP ${hp}${overCap ? ' ⚡ (Admin Override)' : ''}`,
    `Art Motif: ${String(draft.artMotifKey ?? 'auto')} · Color: ${String(draft.visualColor ?? 'Auto')}`,
    `Effect: ${String(draft.effectId ?? 'None')}${draft.effectParams ? ` · Params: ${JSON.stringify(draft.effectParams)}` : ''}`,
    `Pack Weight: ${String(draft.packWeight ?? 10)} · Max Upgrade: ${String(draft.maxUpgradeCap ?? 5)} · Burn Value: ${String(draft.burnValue ?? 15)}`,
    `Shadow Extractable: ${draft.shadowExtractable === false ? 'No' : 'Yes'} · Starter: ${draft.isStarter ? 'YES' : 'No'} · Supply: ${draft.maxSupply ? String(draft.maxSupply) : 'Unlimited'}`,
    draft.mythicPenalty ? `Mythic Penalty: ${String(draft.mythicPenalty)}` : `Mythic Penalty: None`,
  ]
    .filter(Boolean)
    .join('\n');
}

function isAuthorizedAdminChat(chat: TelegramUpdateChat | undefined, senderId: string): {
  allowed: boolean;
  reason: string;
} {
  if (!isAdminTelegramId(senderId)) {
    return { allowed: false, reason: 'Sender telegram_id not in ADMIN_TELEGRAM_IDS' };
  }
  if (!chat) {
    return { allowed: false, reason: 'Missing chat context' };
  }
  if (chat.type === 'private') {
    return { allowed: true, reason: 'private-admin-chat' };
  }
  if (chat.type === 'group' || chat.type === 'supergroup') {
    const adminGroup = getAdminGroupChatId();
    if (adminGroup && String(chat.id) === adminGroup) {
      return { allowed: true, reason: 'secret-admin-group' };
    }
    return { allowed: false, reason: `Public or non-whitelisted group chat ${String(chat.id)}` };
  }
  return { allowed: false, reason: `Unsupported chat type ${String(chat.type)}` };
}

async function sendTelegramApiReply(
  botToken: string,
  reply: TelegramReplyPayload,
  callbackQueryId?: string,
): Promise<void> {
  const base = `https://api.telegram.org/bot${botToken}`;
  if (callbackQueryId) {
    try {
      const cbRes = await fetch(`${base}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callback_query_id: callbackQueryId }),
      });
      if (!cbRes.ok) {
        const bodyText = await cbRes.text().catch(() => '');
        console.error(JSON.stringify({ level: 'ERROR', source: 'telegram-bot', op: 'answerCallbackQuery', status: cbRes.status, detail: bodyText.slice(0, 300) }));
      }
    } catch (err) {
      console.error(JSON.stringify({ level: 'ERROR', source: 'telegram-bot', op: 'answerCallbackQuery', message: err instanceof Error ? err.message : String(err) }));
    }
  }
  try {
    const sendRes = await fetch(`${base}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: reply.chatId,
        text: reply.text.slice(0, 4000),
        ...(reply.replyMarkup ? { reply_markup: reply.replyMarkup } : {}),
      }),
    });
    if (!sendRes.ok) {
      const bodyText = await sendRes.text().catch(() => '');
      console.error(JSON.stringify({ level: 'ERROR', source: 'telegram-bot', op: 'sendMessage', chatId: reply.chatId, status: sendRes.status, detail: bodyText.slice(0, 300) }));
    }
  } catch (err) {
    console.error(JSON.stringify({ level: 'ERROR', source: 'telegram-bot', op: 'sendMessage', chatId: reply.chatId, message: err instanceof Error ? err.message : String(err) }));
  }
}

export async function handleTelegramWebhookUpdate(opts: {
  store: ServerStore;
  update: TelegramWebhookUpdate;
  ip: string;
  sendToTelegramApi?: boolean;
}): Promise<TelegramWebhookResult> {
  const { store, update, ip } = opts;

  // 0A. Telegram Stars pre_checkout_query
  if (update.pre_checkout_query) {
    const pq = update.pre_checkout_query;
    let valid = false;
    let errorMessage = 'Invalid payment invoice.';
    await store.readOnly((db) => {
      try {
        const parsed = JSON.parse(String(pq.invoice_payload ?? '{}')) as {
          invoiceId?: string;
          playerId?: string;
          telegramId?: string;
          itemId?: string;
        };
        const cfg = ensureStoreConfig(db);
        const inv = parsed.invoiceId ? cfg.pendingInvoices[parsed.invoiceId] : undefined;
        const ownerMatches = Boolean(
          inv &&
          ((parsed.playerId && inv.playerId === parsed.playerId) ||
            (parsed.telegramId && inv.telegramId === parsed.telegramId)),
        );
        if (
          inv &&
          ownerMatches &&
          pq.currency === 'XTR' &&
          Number(pq.total_amount) === inv.amountStars
        ) {
          valid = true;
        } else {
          errorMessage = 'Invoice amount or session mismatch.';
        }
      } catch {
        errorMessage = 'Malformed invoice payload.';
      }
    });

    if (opts.sendToTelegramApi) {
      const token = getTelegramBotToken();
      if (token) {
        try {
          await fetch(`https://api.telegram.org/bot${token}/answerPreCheckoutQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              pre_checkout_query_id: pq.id,
              ok: valid,
              ...(valid ? {} : { error_message: errorMessage }),
            }),
          });
        } catch {
          // ignore network errors
        }
      }
    }

    return {
      ok: true,
      handled: true,
      replies: [
        {
          chatId: String(pq.from?.id ?? ''),
          text: valid ? `PRE_CHECKOUT_OK:${pq.id}` : `PRE_CHECKOUT_REJECTED:${errorMessage}`,
        },
      ],
    };
  }

  // 0B. Telegram Stars successful_payment webhook
  if (update.message?.successful_payment) {
    const sp = update.message.successful_payment;
    const payerChatId = String(update.message.chat?.id ?? update.message.from?.id ?? '');
    let grantText = 'Payment verified, but item could not be matched.';
    let grantedOk = false;

    await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      try {
        const parsed = JSON.parse(String(sp.invoice_payload ?? '{}')) as {
          invoiceId?: string;
          playerId?: string;
          telegramId?: string;
          itemId?: StoreItemId;
        };
        const cfg = ensureStoreConfig(db);
        const inv = parsed.invoiceId ? cfg.pendingInvoices[parsed.invoiceId] : undefined;
        const resolvedPlayerId =
          inv?.playerId ??
          parsed.playerId ??
          (parsed.telegramId ? db.telegramIndex[parsed.telegramId] : undefined);
        if (
          inv &&
          sp.currency === 'XTR' &&
          Number(sp.total_amount) >= inv.amountStars
        ) {
          inv.status = 'PAID';
          inv.paidAt = new Date().toISOString();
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
        // leave default error
      }
    });

    const payReplies: TelegramReplyPayload[] = payerChatId
      ? [{ chatId: payerChatId, text: grantText }]
      : [];
    if (opts.sendToTelegramApi && payReplies.length > 0) {
      const token = getTelegramBotToken();
      if (token) {
        await sendTelegramApiReply(token, payReplies[0]!);
      }
    }
    return { ok: true, handled: grantedOk, replies: payReplies };
  }

  const callbackQuery = update.callback_query;
  const msg = update.message;

  const rawFrom = callbackQuery?.from ?? msg?.from;
  const chat = callbackQuery?.message?.chat ?? msg?.chat;
  const senderId = rawFrom?.id !== undefined ? String(rawFrom.id) : '';
  const chatId = chat?.id !== undefined ? String(chat.id) : '';
  const rawText = callbackQuery?.data ?? msg?.text ?? '';

  if (!senderId || !chatId || !rawText) {
    return { ok: true, handled: false, ignoredReason: 'Empty update payload', replies: [] };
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
          device_fingerprint: 'telegram-bot-webhook',
          event_type: 'UNAUTHORIZED_ADMIN_BOT_COMMAND',
          severity: 'HIGH',
          details: `Rejected bot input in chat ${chatId} (${chat?.type ?? 'unknown'}): ${authCheck.reason}`,
        }),
      );
    });
    } catch (err) {
      console.error(JSON.stringify({ level: 'ERROR', source: 'telegram-bot', op: 'logUnauthorized', message: err instanceof Error ? err.message : String(err) }));
    }
    return { ok: true, handled: false, ignoredReason: authCheck.reason, replies: [] };
  }

  const actor: AdminActorContext = {
    adminId: senderId,
    ip,
    source: 'telegram-bot',
  };
  const sessionKey = `${senderId}:${chatId}`;
  const replies: TelegramReplyPayload[] = [];

  await store.runTransaction(async (db) => {
    hydrateDbDefaults(db);

    const reply = (text: string, replyMarkup?: TelegramReplyPayload['replyMarkup']) => {
      replies.push({ chatId, text, replyMarkup });
    };

    const setWizard = (
      flow: BotWizardSession['flow'],
      step: number,
      draft: Record<string, unknown>,
    ) => {
      db.bot_sessions[sessionKey] = {
        admin_id: senderId,
        chat_id: chatId,
        flow,
        step,
        draft,
        updated_at: new Date().toISOString(),
      };
    };

    const clearWizard = () => {
      delete db.bot_sessions[sessionKey];
    };

    const trimmed = rawText.trim();

    // =========================================================================
    // 1. INLINE CALLBACK QUERY ROUTER (ALL BUTTON-DRIVEN FLOWS, <=64B PAYLOADS)
    // =========================================================================
    if (callbackQuery?.data) {
      const data = callbackQuery.data;
      const wiz = db.bot_sessions[sessionKey];

      if (data === 'm:noop') {
        return;
      }
      if (data === 'menu:admin') {
        clearWizard();
        reply(formatSummaryText(db), buildAdminMainMenu());
        return;
      }
      if (data === 'menu:help') {
        clearWizard();
        reply(formatAdminHelpText(), withNav([], { back: 'menu:admin', includeCancel: false }));
        return;
      }
      if (data === 'menu:cancel') {
        clearWizard();
        reply('Active wizard cancelled.', buildAdminMainMenu());
        return;
      }

      // ---- CARDS PAGINATED LIST & DETAIL ----
      if (data.startsWith('menu:cards:')) {
        const pageNum = Math.max(1, Number(data.slice('menu:cards:'.length)) || 1);
        const view = formatCardsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('cd:s:')) {
        const [, , pStr, idxStr] = data.split(':');
        const pageRes = adminGetCardsPage(db, Number(pStr) || 1, 8);
        const card = pageRes.cards[Number(idxStr) || 0];
        if (!card) {
          reply('Card no longer on page.', buildAdminMainMenu());
          return;
        }
        setWizard('editcard', 0, { cardId: card.id });
        const detail = formatCardDetail(db, card.id);
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === 'cd:d' && wiz?.draft.cardId) {
        const detail = formatCardDetail(db, String(wiz.draft.cardId));
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === 'cd:st' && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const b = CARD_STAT_BUDGETS[card.rarity]?.[card.starTier] ?? CARD_STAT_BUDGETS.COMMON[0];
        setWizard('editcard', 10, { cardId: card.id });
        reply(
          `EDIT STATS · ${card.name} (${card.rarity} ${card.starTier}★)\nCurrent: ATK ${card.atk} / DEF ${card.def} / HP ${card.hp ?? 10}\nAllowed Budget: Total ${b.minTotal}..${b.maxTotal} (Max ATK ${b.maxAtk}, DEF ${b.maxDef}, HP ${b.maxHp})\nTap a preset or type "ATK DEF HP":`,
          withNav(
            [
              [btn('Low Budget', 'cd:sp:low'), btn('Balanced', 'cd:sp:mid'), btn('Max Budget', 'cd:sp:high')],
            ],
            { back: 'cd:d' },
          ),
        );
        return;
      }
      if (data.startsWith('cd:sp:') && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const b = CARD_STAT_BUDGETS[card.rarity]?.[card.starTier] ?? CARD_STAT_BUDGETS.COMMON[0];
        const tier = data.slice('cd:sp:'.length);
        const atk = tier === 'low' ? Math.max(2, b.maxAtk - 2) : tier === 'high' ? b.maxAtk : Math.max(2, b.maxAtk - 1);
        const def = tier === 'low' ? Math.max(2, b.maxDef - 2) : tier === 'high' ? b.maxDef : Math.max(2, b.maxDef - 1);
        const hp = Math.min(b.maxHp, Math.max(6, (tier === 'high' ? b.maxTotal : Math.round((b.minTotal + b.maxTotal) / 2)) - atk - def));
        setWizard('editcard', 99, { cardId: card.id, pendingPatch: { atk, def, hp }, summary: `Stats -> ATK ${atk} / DEF ${def} / HP ${hp}` });
        reply(
          `CONFIRM CARD EDIT\nCard: ${card.name}\nChange: ATK ${atk} / DEF ${def} / HP ${hp}\n(Live player instances will sync automatically)`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data === 'cd:sr' && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        reply(
          `EDIT STARS · ${card.name} (Current: ${card.starTier}★)`,
          withNav(
            [
              [btn('0★', 'cd:sr:0'), btn('1★', 'cd:sr:1'), btn('2★', 'cd:sr:2')],
              [btn('3★', 'cd:sr:3'), btn('4★', 'cd:sr:4'), btn('5★', 'cd:sr:5')],
            ],
            { back: 'cd:d' },
          ),
        );
        return;
      }
      if (data.startsWith('cd:sr:') && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const stars = Number(data.slice('cd:sr:'.length));
        setWizard('editcard', 99, { cardId: card.id, pendingPatch: { starTier: stars }, summary: `Star Tier -> ${stars}★` });
        reply(
          `CONFIRM CARD EDIT\nCard: ${card.name}\nChange: Star Tier -> ${stars}★`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data.startsWith('cd:at:') && wiz?.draft.cardId) {
        const pageNum = Math.max(1, Number(data.slice('cd:at:'.length)) || 1);
        const perPage = 6;
        const totalPages = Math.max(1, Math.ceil(ALL_CARD_ART_MOTIF_KEYS.length / perPage));
        const safeP = Math.min(totalPages, pageNum);
        const slice = ALL_CARD_ART_MOTIF_KEYS.slice((safeP - 1) * perPage, safeP * perPage);
        const rows: TelegramInlineButton[][] = [];
        for (let i = 0; i < slice.length; i += 2) {
          const row = [btn(slice[i]!, `cd:as:${(safeP - 1) * perPage + i}`)];
          if (slice[i + 1]) row.push(btn(slice[i + 1]!, `cd:as:${(safeP - 1) * perPage + i + 1}`));
          rows.push(row);
        }
        reply(
          `CHOOSE ART MOTIF (Page ${safeP}/${totalPages}):`,
          withNav(rows, { back: 'cd:d', page: safeP, totalPages, pagePrefix: 'cd:at:' }),
        );
        return;
      }
      if (data.startsWith('cd:as:') && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        const motif = ALL_CARD_ART_MOTIF_KEYS[Number(data.slice('cd:as:'.length))];
        if (!card || !motif) return;
        setWizard('editcard', 99, { cardId: card.id, pendingPatch: { artMotifKey: motif }, summary: `Art Motif -> ${motif}` });
        reply(
          `CONFIRM CARD EDIT\nCard: ${card.name}\nChange: Art Motif -> ${motif}`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data.startsWith('cd:ef:') && wiz?.draft.cardId) {
        const pageNum = Math.max(1, Number(data.slice('cd:ef:'.length)) || 1);
        const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
        const perPage = 6;
        const totalPages = Math.max(1, Math.ceil(effs.length / perPage));
        const safeP = Math.min(totalPages, pageNum);
        const slice = effs.slice((safeP - 1) * perPage, safeP * perPage);
        const rows = slice.map((e, i) => [btn(`${e.name} (${e.trigger_phase})`, `cd:es:${(safeP - 1) * perPage + i}`)]);
        rows.push([btn('🚫 Remove Effect (None)', 'cd:es:none')]);
        reply(
          `CHOOSE EFFECT (Page ${safeP}/${totalPages}):`,
          withNav(rows, { back: 'cd:d', page: safeP, totalPages, pagePrefix: 'cd:ef:' }),
        );
        return;
      }
      if (data.startsWith('cd:es:') && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const sel = data.slice('cd:es:'.length);
        const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
        const eff = sel === 'none' ? null : effs[Number(sel)];
        const patch: Record<string, unknown> = eff ? { effectId: eff.effect_id } : { effectId: undefined };
        if (card.rarity === 'MYTHIC' && eff && !card.mythicPenalty) {
          patch.mythicPenalty = 'Recoil -1 Core';
        }
        setWizard('editcard', 99, {
          cardId: card.id,
          pendingPatch: patch,
          summary: `Effect -> ${eff ? eff.name : 'None'}`,
        });
        reply(
          `CONFIRM CARD EDIT\nCard: ${card.name}\nChange: Effect -> ${eff ? eff.effect_id : 'None'}`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data === 'cd:rr' && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        reply(
          `EDIT RARITY · ${card.name} (Current: ${card.rarity})`,
          withNav(
            [
              [btn('COMMON', 'cd:rr:COMMON'), btn('RARE', 'cd:rr:RARE')],
              [btn('MYTHIC', 'cd:rr:MYTHIC'), btn('LEGENDARY', 'cd:rr:LEGENDARY')],
              [btn('SHADOW', 'cd:rr:SHADOW')],
            ],
            { back: 'cd:d' },
          ),
        );
        return;
      }
      if (data.startsWith('cd:rr:') && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const rarity = data.slice('cd:rr:'.length);
        setWizard('editcard', 99, { cardId: card.id, pendingPatch: { rarity }, summary: `Rarity -> ${rarity}` });
        reply(
          `CONFIRM CARD EDIT\nCard: ${card.name}\nChange: Rarity -> ${rarity}`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data === 'cd:wt' && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const odds = computeNormalizedPackOdds(Object.values(db.global_cards), db.pack_config);
        const curEntry = odds.cards.find((e) => e.id === card.id);
        setWizard('editcard', 11, { cardId: card.id });
        reply(
          `EDIT PACK WEIGHT / PULL % · ${card.name}\nCurrent Weight: ${card.packWeight} (Est. Pull: ${curEntry ? `${curEntry.overallPct}%` : '0%'})\nTap a preset or reply with a number >= 0 (0 excludes from packs):`,
          withNav(
            [
              [btn('0 (Exclude)', 'cd:wt:0'), btn('5', 'cd:wt:5'), btn('10', 'cd:wt:10')],
              [btn('25', 'cd:wt:25'), btn('50', 'cd:wt:50'), btn('100', 'cd:wt:100')],
            ],
            { back: 'cd:d' },
          ),
        );
        return;
      }
      if (data.startsWith('cd:wt:') && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const packWeight = Math.max(0, Number(data.slice('cd:wt:'.length)) || 0);
        const previewCards = Object.values(db.global_cards).map((gc) =>
          gc.id === card.id ? { ...gc, packWeight } : gc,
        );
        const previewOdds = computeNormalizedPackOdds(previewCards, db.pack_config);
        const nextEntry = previewOdds.cards.find((e) => e.id === card.id);
        setWizard('editcard', 99, {
          cardId: card.id,
          pendingPatch: { packWeight },
          summary: `Pack Weight -> ${packWeight} (~${nextEntry?.overallPct ?? 0}%)`,
        });
        reply(
          `CONFIRM CARD EDIT\nCard: ${card.name}\nPack Weight -> ${packWeight} (Est. Pull Rate: ${nextEntry?.overallPct ?? 0}%)`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data === 'cd:ep' && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        if (!card.effectId) {
          reply(
            `${card.name} currently has No Effect attached. Attach an Effect first!`,
            withNav([[btn('✨ Attach Effect', 'cd:ef:1')]], { back: 'cd:d' }),
          );
          return;
        }
        const eff = db.effect_registry[card.effectId];
        setWizard('editcard', 12, { cardId: card.id });
        reply(
          `EDIT EFFECT PARAMS · ${card.name}\nEffect: ${eff?.name ?? card.effectId}\nDefault Params: ${JSON.stringify(eff?.params ?? {})}\nCurrent Card Override: ${card.effectParams ? JSON.stringify(card.effectParams) : 'None (Using defaults)'}\nTap a preset or reply with "atkBoost=3 piercePct=50" or {"atkBoost":3}:`,
          withNav(
            [
              [btn('atkBoost +2', 'cd:ep:atkBoost:2'), btn('atkBoost +4', 'cd:ep:atkBoost:4')],
              [btn('defBoost +3', 'cd:ep:defBoost:3'), btn('coreHeal +2', 'cd:ep:coreHeal:2')],
              [btn('cardHeal +3', 'cd:ep:cardHeal:3'), btn('🔄 Clear Override', 'cd:ep:reset')],
            ],
            { back: 'cd:d' },
          ),
        );
        return;
      }
      if (data.startsWith('cd:ep:') && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const rest = data.slice('cd:ep:'.length);
        let nextParams: Record<string, number> | null = null;
        if (rest !== 'reset') {
          const [k, v] = rest.split(':');
          nextParams = { ...(card.effectParams ?? {}), [k!]: Math.max(0, Number(v) || 0) };
        }
        setWizard('editcard', 99, {
          cardId: card.id,
          pendingPatch: { effectParams: nextParams ?? {} },
          summary: nextParams ? `Effect Params -> ${JSON.stringify(nextParams)}` : 'Effect Params -> Default',
        });
        reply(
          `CONFIRM CARD EDIT\nCard: ${card.name}\nChange: ${nextParams ? `Effect Params -> ${JSON.stringify(nextParams)}` : 'Clear Effect Params Override (use Effect defaults)'}`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data === 'cd:su' && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const ex = card.existingCount ?? card.mintedCount ?? 0;
        reply(
          `EDIT SUPPLY CAP · ${card.name}\nExisting / Max: ${ex} / ${card.maxSupply ?? '∞'} (Total Minted: ${card.mintedCount ?? 0})`,
          withNav(
            [
              [btn('Max 25', 'cd:su:25'), btn('Max 50', 'cd:su:50'), btn('Max 100', 'cd:su:100')],
              [btn('Max 250', 'cd:su:250'), btn('Unlimited (∞)', 'cd:su:null')],
              [btn('📊 Edit Existing Count #', 'cd:ec')],
            ],
            { back: 'cd:d' },
          ),
        );
        return;
      }
      if (data === 'cd:ec' && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        setWizard('editcard', 13, { cardId: card.id });
        reply(
          `EDIT EXISTING COUNT · ${card.name}\nCurrent Existing: ${card.existingCount ?? card.mintedCount ?? 0} (Max: ${card.maxSupply ?? '∞'})\nSend a single integer >= 0:`,
          withNav([[btn('0', 'cd:ecv:0'), btn('10', 'cd:ecv:10'), btn('50', 'cd:ecv:50')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data.startsWith('cd:ecv:') && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const existingCount = Math.max(0, Math.round(Number(data.slice('cd:ecv:'.length)) || 0));
        setWizard('editcard', 99, {
          cardId: card.id,
          pendingPatch: { existingCount },
          summary: `Existing Count -> ${existingCount}`,
        });
        reply(
          `CONFIRM CARD EDIT\nCard: ${card.name}\nChange: Existing Count -> ${existingCount}`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data.startsWith('cd:su:') && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const val = data.slice('cd:su:'.length);
        const maxSupply = val === 'null' ? null : Number(val);
        setWizard('editcard', 99, { cardId: card.id, pendingPatch: { maxSupply }, summary: `Max Supply -> ${maxSupply ?? 'Unlimited'}` });
        reply(
          `CONFIRM CARD EDIT\nCard: ${card.name}\nChange: Max Supply -> ${maxSupply ?? 'Unlimited'}`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data === 'cd:dv' && wiz?.draft.cardId) {
        const orig = db.global_cards[String(wiz.draft.cardId)];
        if (!orig) return;
        setWizard('createcard', 200, {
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
          ...(orig.effectId ? { effectId: orig.effectId } : {}),
          ...(orig.effectParams ? { effectParams: { ...orig.effectParams } } : {}),
          maxSupply: orig.maxSupply ?? null,
          adminOverride: true,
        });
        reply(
          `🧬 DUPLICATE VARIANT HUB\nCopied Name & Art: ${orig.name} (${orig.artMotifKey})\nCurrent Variant: ${orig.rarity} ${orig.starTier}★ · ATK ${orig.atk} / DEF ${orig.def} / HP ${orig.hp ?? 10} · W=${orig.packWeight} · Supply ${orig.maxSupply ?? '∞'}\nTap any field to customize or Create Variant:`,
          withNav(
            [
              [btn('🏷 Rarity', 'cw:var:rr'), btn('⭐ Stars', 'cw:var:st'), btn('⚔️ Stats', 'cw:var:stats')],
              [btn('⚖️ Pull Weight', 'cw:var:pw'), btn('✨ Effect', 'cw:var:ef'), btn('📦 Supply', 'cw:var:ms')],
              [btn('✅ Create Variant Now', 'cw:ok')],
            ],
            { back: 'cd:d' },
          ),
        );
        return;
      }
      if (data === 'cd:tg' && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const nextActive = !card.active;
        setWizard('editcard', 99, { cardId: card.id, pendingPatch: { active: nextActive }, summary: `Active -> ${nextActive ? 'ON' : 'OFF'}` });
        reply(
          `CONFIRM CARD TOGGLE\nCard: ${card.name}\nNew Status: ${nextActive ? 'ACTIVE' : 'DISABLED'}`,
          withNav([[btn('✅ Confirm Toggle', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data === 'cd:str' && wiz?.draft.cardId) {
        const card = db.global_cards[String(wiz.draft.cardId)];
        if (!card) return;
        const nextStarter = !card.isStarter;
        setWizard('editcard', 99, {
          cardId: card.id,
          pendingPatch: { isStarter: nextStarter },
          summary: `Starter -> ${nextStarter ? 'YES' : 'NO'}`,
        });
        reply(
          `CONFIRM STARTER FLAG\nCard: ${card.name}\nStarter Grant: ${nextStarter ? 'YES (Granted to new players)' : 'NO'}`,
          withNav([[btn('✅ Confirm Starter', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (data === 'cd:vi' && wiz?.draft.cardId) {
        const cardId = String(wiz.draft.cardId);
        const inst = adminGetCardInstances(db, cardId);
        const list = inst.instances
          .slice(0, 15)
          .map((it) => `• ${it.username} (${it.telegram_id}) Lv.${it.level}${it.equipped ? ' [EQUIPPED]' : ''}`);
        reply(
          `LIVE CARD INSTANCES (${inst.instances.length})\nCard: ${cardId}\n${list.join('\n') || 'No player copies owned yet.'}`,
          withNav([], { back: 'cd:d' }),
        );
        return;
      }
      if (data === 'cd:dl' && wiz?.draft.cardId) {
        const cardId = String(wiz.draft.cardId);
        const c = db.global_cards[cardId];
        if (!c) return;
        const inst = adminGetCardInstances(db, cardId);
        const buttons =
          inst.instances.length > 0
            ? [
                [btn(`💎 Convert ${inst.instances.length} to Cores`, 'cd:dc')],
                [btn(`🗑️ Remove All (${inst.instances.length})`, 'cd:dr')],
              ]
            : [[btn('🗑️ Confirm Delete Card', 'cd:dr')]];
        reply(
          `⚠️ CONFIRM DELETE CARD\n${c.name} (${cardId})\nOwned player copies: ${inst.instances.length}\nRefund value if converted: ${Math.max(15, c.burnValue ?? 20)} Cores each`,
          withNav(buttons, { back: 'cd:d' }),
        );
        return;
      }
      if ((data === 'cd:dc' || data === 'cd:dr') && wiz?.draft.cardId) {
        const cardId = String(wiz.draft.cardId);
        const mode = data === 'cd:dc' ? 'convert_cores' : 'remove';
        const res = adminDeleteCard(db, actor, cardId, { mode, force: true });
        clearWizard();
        reply(
          res.ok
            ? `Card deleted (${mode}). Removed ${res.data!.removedInstances ?? 0} copies, refunded ${res.data!.coresRefunded ?? 0} Cores.`
            : `Delete failed: ${res.error}`,
          buildAdminMainMenu(),
        );
        return;
      }
      if (data === 'cd:ok' && wiz?.draft.cardId && wiz.draft.pendingPatch) {
        const cardId = String(wiz.draft.cardId);
        const res = adminEditCard(db, actor, cardId, wiz.draft.pendingPatch as Record<string, unknown>);
        if (!res.ok) {
          reply(`Card edit rejected: ${res.error}`, withNav([], { back: 'cd:d' }));
          return;
        }
        setWizard('editcard', 0, { cardId });
        const detail = formatCardDetail(db, cardId);
        reply(
          `Card Updated & Synced (${res.data!.syncedInstances} live player copies updated)!\n\n${detail.text}`,
          detail.replyMarkup,
        );
        return;
      }

      // ---- CREATE CARD WIZARD (SINGLE-FIELD STEPS · INLINE BUTTONS · NO LIMITS) ----
      const sendMotifPage = (pageNum: number) => {
        const perPage = 6;
        const totalPages = Math.max(1, Math.ceil(ALL_CARD_ART_MOTIF_KEYS.length / perPage));
        const safeP = Math.min(totalPages, Math.max(1, pageNum));
        const slice = ALL_CARD_ART_MOTIF_KEYS.slice((safeP - 1) * perPage, safeP * perPage);
        const rows: TelegramInlineButton[][] = [];
        for (let i = 0; i < slice.length; i += 2) {
          const idxA = (safeP - 1) * perPage + i;
          const r = [btn(slice[i]!, `cw:ak:${idxA}`)];
          if (slice[i + 1]) r.push(btn(slice[i + 1]!, `cw:ak:${idxA + 1}`));
          rows.push(r);
        }
        rows.push([btn('✨ Auto Match', 'cw:ak:auto')]);
        reply(
          `CREATE CARD (Step 8/16) · Choose Drawn Art Motif (Page ${safeP}/${totalPages}):`,
          withNav(rows, { back: 'menu:createcard', page: safeP, totalPages, pagePrefix: 'cw:ap:' }),
        );
      };

      const sendColorStep = () => {
        reply(
          `CREATE CARD (Step 9/16) · Choose accent color hex or send "#RRGGBB":`,
          withNav(
            [
              [btn('Crimson #DC2626', 'cw:co:#DC2626'), btn('Cobalt #0284C7', 'cw:co:#0284C7')],
              [btn('Violet #7C3AED', 'cw:co:#7C3AED'), btn('Gold #F59E0B', 'cw:co:#F59E0B')],
              [btn('Emerald #10B981', 'cw:co:#10B981'), btn('✨ Auto Color', 'cw:co:auto')],
            ],
            { back: 'menu:createcard' },
          ),
        );
      };

      const sendEffectPage = (pageNum: number) => {
        const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
        const perPage = 6;
        const totalPages = Math.max(1, Math.ceil(effs.length / perPage));
        const safeP = Math.min(totalPages, Math.max(1, pageNum));
        const slice = effs.slice((safeP - 1) * perPage, safeP * perPage);
        const rows = slice.map((e, i) => [btn(`${e.name} (${e.trigger_phase})`, `cw:ek:${(safeP - 1) * perPage + i}`)]);
        rows.push([btn('None (No Effect)', 'cw:ek:none')]);
        reply(
          `CREATE CARD (Step 10/16) · Choose Effect (Page ${safeP}/${totalPages}):`,
          withNav(rows, { back: 'menu:createcard', page: safeP, totalPages, pagePrefix: 'cw:ep:' }),
        );
      };

      const sendPackWeightStep = () => {
        const rows: TelegramInlineButton[][] = [
          [btn('0', 'cw:pw:0'), btn('5', 'cw:pw:5'), btn('12', 'cw:pw:12'), btn('25', 'cw:pw:25')],
        ];
        if (wiz?.draft.effectId) {
          rows.push([btn('⚙️ Custom Effect Params', 'cw:epm:open:11')]);
        }
        reply(
          `CREATE CARD (Step 11/16) · Enter Pack Weight (single integer >= 0; 0 = excluded from packs):`,
          withNav(rows, { back: 'menu:createcard' }),
        );
      };

      const sendMaxUpgradeStep = () => {
        reply(
          `CREATE CARD (Step 12/16) · Enter Max Upgrade Cap (single integer >= 0):`,
          withNav(
            [[btn('0', 'cw:mu:0'), btn('3', 'cw:mu:3'), btn('5', 'cw:mu:5'), btn('10', 'cw:mu:10')]],
            { back: 'menu:createcard' },
          ),
        );
      };

      const sendBurnValueStep = () => {
        reply(
          `CREATE CARD (Step 13/16) · Enter Burn Value in Cores (single integer >= 0):`,
          withNav(
            [[btn('10', 'cw:bv:10'), btn('20', 'cw:bv:20'), btn('30', 'cw:bv:30'), btn('50', 'cw:bv:50')]],
            { back: 'menu:createcard' },
          ),
        );
      };

      const sendShadowStep = () => {
        reply(
          `CREATE CARD (Step 14/16) · Shadow Extractable?`,
          withNav(
            [[btn('✅ Yes', 'cw:se:true'), btn('❌ No', 'cw:se:false')]],
            { back: 'menu:createcard' },
          ),
        );
      };

      const sendPenaltyStep = () => {
        reply(
          `CREATE CARD (Step 15/16) · Mythic Penalty (send text or tap None / preset):`,
          withNav(
            [
              [btn('None', 'cw:mp:none'), btn('Recoil -1 Core', 'cw:mp:Recoil -1 Core')],
              [btn('Expose -1 DEF', 'cw:mp:Expose -1 DEF'), btn('Burn -1 HP', 'cw:mp:Burn -1 HP')],
            ],
            { back: 'menu:createcard' },
          ),
        );
      };

      const sendSupplyStep = () => {
        reply(
          `CREATE CARD (Step 16/16) · Max Supply N (single integer >= 1, or Unlimited):`,
          withNav(
            [
              [btn('25', 'cw:ms:25'), btn('100', 'cw:ms:100'), btn('1000', 'cw:ms:1000')],
              [btn('∞ Unlimited', 'cw:ms:unlimited')],
            ],
            { back: 'menu:createcard' },
          ),
        );
      };

      const sendReviewStep = () => {
        const isStarter = Boolean(wiz?.draft.isStarter);
        const rows: TelegramInlineButton[][] = [
          [btn(isStarter ? '🌟 Starter: YES' : '☆ Starter: NO', 'cw:str:toggle')],
          [btn('✅ Confirm Create Card', 'cw:ok'), btn('❌ Cancel', 'menu:cards:1')],
        ];
        if (wiz?.draft.effectId) {
          rows.unshift([btn('⚙️ Custom Effect Params', 'cw:epm:open:17')]);
        }
        reply(
          buildCreateCardPreviewText(wiz!.draft),
          withNav(rows, { back: 'menu:createcard' }),
        );
      };

      const sendVariantHub = () => {
        const d = wiz!.draft;
        reply(
          [
            `🧬 DUPLICATE VARIANT HUB`,
            `Name: ${String(d.name)} · Motif: ${String(d.artMotifKey)}`,
            `Rarity: ${String(d.rarity)} · Stars: ${String(d.starTier)}★ · Class: ${String(d.classType)}`,
            `Stats: ATK ${String(d.atk)} / DEF ${String(d.def)} / HP ${String(d.hp)}`,
            `Weight: ${String(d.packWeight ?? 10)} · Supply: ${d.maxSupply ? String(d.maxSupply) : '∞'}`,
            `Effect: ${String(d.effectId ?? 'None')}${d.effectParams ? ` ${JSON.stringify(d.effectParams)}` : ''}`,
          ].join('\n'),
          withNav(
            [
              [btn('🏷 Rarity', 'cw:var:rr'), btn('⭐ Stars', 'cw:var:st'), btn('⚔️ Stats', 'cw:var:stats')],
              [btn('⚖️ Pull Weight', 'cw:var:pw'), btn('✨ Effect', 'cw:var:ef'), btn('📦 Supply', 'cw:var:ms')],
              ...(d.effectId ? [[btn('⚙️ Effect Params', 'cw:epm:open:200')]] : []),
              [btn('✅ Confirm Create Variant', 'cw:ok')],
            ],
            { back: 'menu:cards:1' },
          ),
        );
      };

      if (data === 'menu:createcard') {
        setWizard('createcard', 1, { adminOverride: true });
        reply(
          `CREATE CARD (Step 1/16) · Enter new Card Name (2–48 chars), or tap a quick name:`,
          withNav(
            [
              [btn('Obsidian Moth', 'cw:nm:0'), btn('Neon Ronin Cat', 'cw:nm:1')],
              [btn('Clockwork Owl', 'cw:nm:2')],
            ],
            { back: 'menu:cards:1' },
          ),
        );
        return;
      }
      if (data.startsWith('cw:nm:') && wiz?.flow === 'createcard') {
        const samples = ['Obsidian Moth', 'Neon Ronin Cat', 'Clockwork Owl'];
        wiz.draft.name = samples[Number(data.slice('cw:nm:'.length))] ?? 'Abyssal Vessel';
        wiz.step = 2;
        reply(
          `CREATE CARD (Step 2/16) · Name: ${String(wiz.draft.name)}\nChoose Class:`,
          withNav(
            [[btn('⚔️ WARRIOR', 'cw:cl:WARRIOR'), btn('🛡️ SENTINEL', 'cw:cl:SENTINEL')], [btn('✨ MAGE', 'cw:cl:MAGE'), btn('🌑 SHADOW', 'cw:cl:SHADOW')]],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (data.startsWith('cw:cl:') && wiz?.flow === 'createcard') {
        wiz.draft.classType = data.slice('cw:cl:'.length);
        wiz.step = 3;
        reply(
          `CREATE CARD (Step 3/16) · Class: ${String(wiz.draft.classType)}\nChoose Rarity:`,
          withNav(
            [
              [btn('COMMON', 'cw:rr:COMMON'), btn('RARE', 'cw:rr:RARE')],
              [btn('MYTHIC', 'cw:rr:MYTHIC'), btn('LEGENDARY', 'cw:rr:LEGENDARY')],
              [btn('SHADOW', 'cw:rr:SHADOW')],
            ],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (data.startsWith('cw:rr:') && wiz?.flow === 'createcard') {
        wiz.draft.rarity = data.slice('cw:rr:'.length);
        wiz.step = 4;
        reply(
          `CREATE CARD (Step 4/16) · Rarity: ${String(wiz.draft.rarity)}\nChoose Star Tier (0★–5★):`,
          withNav(
            [
              [btn('0★', 'cw:st:0'), btn('1★', 'cw:st:1'), btn('2★', 'cw:st:2')],
              [btn('3★', 'cw:st:3'), btn('4★', 'cw:st:4'), btn('5★', 'cw:st:5')],
            ],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (data.startsWith('cw:st:') && wiz?.flow === 'createcard') {
        const stars = Number(data.slice('cw:st:'.length)) as CardStarTier;
        wiz.draft.starTier = stars;
        wiz.step = 5;
        reply(
          `CREATE CARD (Step 5/16) · Enter ATK (single integer >= 1, no admin cap):`,
          withNav(
            [[btn('4', 'cw:atk:4'), btn('6', 'cw:atk:6'), btn('9', 'cw:atk:9'), btn('12', 'cw:atk:12')]],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (data.startsWith('cw:atk:') && wiz?.flow === 'createcard') {
        wiz.draft.atk = Math.max(1, Math.round(Number(data.slice('cw:atk:'.length)) || 1));
        wiz.step = 6;
        reply(
          `CREATE CARD (Step 6/16) · ATK = ${String(wiz.draft.atk)}\nEnter DEF (single integer >= 1, no admin cap):`,
          withNav(
            [[btn('2', 'cw:def:2'), btn('4', 'cw:def:4'), btn('6', 'cw:def:6'), btn('10', 'cw:def:10')]],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (data.startsWith('cw:def:') && wiz?.flow === 'createcard') {
        wiz.draft.def = Math.max(1, Math.round(Number(data.slice('cw:def:'.length)) || 1));
        wiz.step = 7;
        reply(
          `CREATE CARD (Step 7/16) · DEF = ${String(wiz.draft.def)}\nEnter Card HP (single integer >= 1, no admin cap):`,
          withNav(
            [[btn('10', 'cw:hp:10'), btn('14', 'cw:hp:14'), btn('20', 'cw:hp:20'), btn('30', 'cw:hp:30')]],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (data.startsWith('cw:hp:') && wiz?.flow === 'createcard') {
        wiz.draft.hp = Math.max(1, Math.round(Number(data.slice('cw:hp:'.length)) || 10));
        wiz.step = 8;
        sendMotifPage(1);
        return;
      }
      if (data.startsWith('cw:ap:') && wiz?.flow === 'createcard') {
        const pageNum = Math.max(1, Number(data.slice('cw:ap:'.length)) || 1);
        sendMotifPage(pageNum);
        return;
      }
      if (data.startsWith('cw:ak:') && wiz?.flow === 'createcard') {
        const key = data.slice('cw:ak:'.length);
        if (key !== 'auto') {
          const motif = ALL_CARD_ART_MOTIF_KEYS[Number(key)];
          if (motif) wiz.draft.artMotifKey = motif;
        }
        wiz.step = 9;
        sendColorStep();
        return;
      }
      if (data.startsWith('cw:co:') && wiz?.flow === 'createcard') {
        const col = data.slice('cw:co:'.length);
        if (col !== 'auto') wiz.draft.visualColor = col;
        wiz.step = 10;
        sendEffectPage(1);
        return;
      }
      if (data.startsWith('cw:ep:') && wiz?.flow === 'createcard') {
        const pageNum = Math.max(1, Number(data.slice('cw:ep:'.length)) || 1);
        sendEffectPage(pageNum);
        return;
      }
      if (data.startsWith('cw:ek:') && wiz?.flow === 'createcard') {
        const sel = data.slice('cw:ek:'.length);
        if (sel === 'none') {
          delete wiz.draft.effectId;
        } else {
          const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
          const eff = effs[Number(sel)];
          if (eff) wiz.draft.effectId = eff.effect_id;
        }
        wiz.step = 11;
        sendPackWeightStep();
        return;
      }
      if (data.startsWith('cw:pw:') && wiz?.flow === 'createcard') {
        wiz.draft.packWeight = Math.max(0, Math.round(Number(data.slice('cw:pw:'.length)) || 0));
        wiz.step = 12;
        sendMaxUpgradeStep();
        return;
      }
      if (data.startsWith('cw:mu:') && wiz?.flow === 'createcard') {
        wiz.draft.maxUpgradeCap = Math.max(0, Math.round(Number(data.slice('cw:mu:'.length)) || 0));
        wiz.step = 13;
        sendBurnValueStep();
        return;
      }
      if (data.startsWith('cw:bv:') && wiz?.flow === 'createcard') {
        wiz.draft.burnValue = Math.max(0, Math.round(Number(data.slice('cw:bv:'.length)) || 0));
        wiz.step = 14;
        sendShadowStep();
        return;
      }
      if (data.startsWith('cw:se:') && wiz?.flow === 'createcard') {
        wiz.draft.shadowExtractable = data.slice('cw:se:'.length) === 'true';
        wiz.step = 15;
        sendPenaltyStep();
        return;
      }
      if (data.startsWith('cw:mp:') && wiz?.flow === 'createcard') {
        const pen = data.slice('cw:mp:'.length);
        if (pen === 'none') {
          delete wiz.draft.mythicPenalty;
        } else {
          wiz.draft.mythicPenalty = pen;
        }
        wiz.step = 16;
        sendSupplyStep();
        return;
      }
      if (data.startsWith('cw:ms:') && wiz?.flow === 'createcard') {
        const rawSup = data.slice('cw:ms:'.length);
        wiz.draft.maxSupply = rawSup === 'unlimited' ? null : Math.max(1, Math.round(Number(rawSup) || 1));
        wiz.step = 17;
        sendReviewStep();
        return;
      }
      if (data === 'cw:str:toggle' && wiz?.flow === 'createcard') {
        wiz.draft.isStarter = !wiz.draft.isStarter;
        sendReviewStep();
        return;
      }
      if (data === 'cw:ok' && wiz?.flow === 'createcard') {
        const res = adminCreateCard(db, actor, { ...wiz.draft, adminOverride: true });
        clearWizard();
        if (!res.ok) {
          reply(`Card creation rejected: ${res.error}`, buildAdminMainMenu());
          return;
        }
        const c = res.data!.card;
        reply(
          `✅ Card Registered & Broadcast!\nID: ${c.id}\nName: ${c.name} (${c.rarity} ${c.starTier}★)\nStats: ATK ${c.atk} DEF ${c.def} HP ${c.hp}\nMotif: ${c.artMotifKey} · Supply: ${c.maxSupply ? `0 / ${c.maxSupply}` : '∞'}\nEffect: ${c.effectId ?? 'None'}${c.effectParams ? ` ${JSON.stringify(c.effectParams)}` : ''}\nNotified Players: ${res.data!.notifiedPlayers}\nGlobal Pool Count: ${res.data!.totalCards}`,
          withNav([[btn('🧬 Create Duplicate Variant', `cw:dup:${c.id.slice(0, 48)}`)]], {
            back: 'menu:cards:1',
            includeCancel: false,
          }),
        );
        return;
      }
      if (data.startsWith('cw:dup:')) {
        const origId = data.slice('cw:dup:'.length);
        const orig = db.global_cards[origId];
        if (!orig) {
          reply(`Original card '${origId}' not found.`, buildAdminMainMenu());
          return;
        }
        setWizard('createcard', 200, {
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
          ...(orig.effectId ? { effectId: orig.effectId } : {}),
          ...(orig.effectParams ? { effectParams: { ...orig.effectParams } } : {}),
          maxSupply: orig.maxSupply ?? null,
          adminOverride: true,
        });
        sendVariantHub();
        return;
      }
      if (data.startsWith('cw:epm:') && wiz?.flow === 'createcard') {
        const parts = data.split(':');
        const op = parts[2];
        if (op === 'open') {
          wiz.draft.epmReturnStep = Number(parts[3]) || 11;
          wiz.step = 105;
          const eff = wiz.draft.effectId ? db.effect_registry[String(wiz.draft.effectId)] : undefined;
          reply(
            `CUSTOM EFFECT PARAMS · ${String(wiz.draft.effectId ?? 'None')}\nDefaults: ${JSON.stringify(eff?.params ?? {})}\nCurrent Override: ${wiz.draft.effectParams ? JSON.stringify(wiz.draft.effectParams) : 'None'}\nTap a preset, Clear, or send "atkBoost=3 piercePct=50" / JSON:`,
            withNav(
              [
                [btn('atkBoost +2', 'cw:epm:set:atkBoost:2'), btn('atkBoost +4', 'cw:epm:set:atkBoost:4')],
                [btn('defBoost +3', 'cw:epm:set:defBoost:3'), btn('coreHeal +2', 'cw:epm:set:coreHeal:2')],
                [btn('cardHeal +3', 'cw:epm:set:cardHeal:3'), btn('🔄 Clear / Defaults', 'cw:epm:clear')],
                [btn('↩ Done / Back', 'cw:epm:back')],
              ],
              { back: 'menu:createcard' },
            ),
          );
          return;
        }
        if (op === 'set') {
          const k = parts[3]!;
          const v = Math.max(0, Number(parts[4]) || 0);
          wiz.draft.effectParams = { ...((wiz.draft.effectParams as Record<string, number> | undefined) ?? {}), [k]: v };
        } else if (op === 'clear') {
          delete wiz.draft.effectParams;
        }
        const ret = Number(wiz.draft.epmReturnStep ?? 11);
        wiz.step = ret;
        if (ret === 200) sendVariantHub();
        else if (ret === 17) sendReviewStep();
        else sendPackWeightStep();
        return;
      }
      if (data.startsWith('cw:var:') && wiz?.flow === 'createcard') {
        const sub = data.slice('cw:var:'.length);
        if (sub === 'hub') {
          wiz.step = 200;
          sendVariantHub();
          return;
        }
        if (sub === 'rr') {
          reply(
            'VARIANT RARITY · Pick Rarity:',
            withNav(
              [
                [btn('COMMON', 'cw:vr:COMMON'), btn('RARE', 'cw:vr:RARE')],
                [btn('MYTHIC', 'cw:vr:MYTHIC'), btn('LEGENDARY', 'cw:vr:LEGENDARY')],
                [btn('SHADOW', 'cw:vr:SHADOW')],
              ],
              { back: 'cw:var:hub' },
            ),
          );
          return;
        }
        if (sub === 'st') {
          reply(
            'VARIANT STARS · Pick Star Tier:',
            withNav(
              [
                [btn('0★', 'cw:vs:0'), btn('1★', 'cw:vs:1'), btn('2★', 'cw:vs:2')],
                [btn('3★', 'cw:vs:3'), btn('4★', 'cw:vs:4'), btn('5★', 'cw:vs:5')],
              ],
              { back: 'cw:var:hub' },
            ),
          );
          return;
        }
        if (sub === 'stats') {
          wiz.step = 201;
          reply('VARIANT STATS · Reply with "ATK DEF HP" (e.g. "10 5 18"):', withNav([], { back: 'cw:var:hub' }));
          return;
        }
        if (sub === 'pw') {
          wiz.step = 202;
          reply(
            'VARIANT PULL WEIGHT · Reply with integer >= 0 or tap:',
            withNav([[btn('0', 'cw:vp:0'), btn('5', 'cw:vp:5'), btn('15', 'cw:vp:15'), btn('40', 'cw:vp:40')]], { back: 'cw:var:hub' }),
          );
          return;
        }
        if (sub === 'ms') {
          wiz.step = 203;
          reply(
            'VARIANT MAX SUPPLY · Reply with integer >= 1 or "unlimited", or tap:',
            withNav([[btn('25', 'cw:vm:25'), btn('100', 'cw:vm:100'), btn('∞ Unlimited', 'cw:vm:unlimited')]], { back: 'cw:var:hub' }),
          );
          return;
        }
        if (sub === 'ef') {
          const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
          const rows = effs.slice(0, 8).map((e, i) => [btn(`${e.name} (${e.trigger_phase})`, `cw:ve:${i}`)]);
          rows.push([btn('None (No Effect)', 'cw:ve:none')]);
          reply('VARIANT EFFECT · Choose Effect:', withNav(rows, { back: 'cw:var:hub' }));
          return;
        }
      }
      if ((data.startsWith('cw:vr:') || data.startsWith('cw:vs:') || data.startsWith('cw:vp:') || data.startsWith('cw:vm:') || data.startsWith('cw:ve:')) && wiz?.flow === 'createcard') {
        if (data.startsWith('cw:vr:')) wiz.draft.rarity = data.slice('cw:vr:'.length);
        else if (data.startsWith('cw:vs:')) wiz.draft.starTier = Number(data.slice('cw:vs:'.length));
        else if (data.startsWith('cw:vp:')) wiz.draft.packWeight = Math.max(0, Number(data.slice('cw:vp:'.length)) || 0);
        else if (data.startsWith('cw:vm:')) {
          const v = data.slice('cw:vm:'.length);
          wiz.draft.maxSupply = v === 'unlimited' ? null : Math.max(1, Number(v) || 1);
        } else if (data.startsWith('cw:ve:')) {
          const v = data.slice('cw:ve:'.length);
          if (v === 'none') {
            delete wiz.draft.effectId;
            delete wiz.draft.effectParams;
          } else {
            const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
            const eff = effs[Number(v)];
            if (eff) wiz.draft.effectId = eff.effect_id;
          }
        }
        wiz.step = 200;
        sendVariantHub();
        return;
      }

      // ---- GLOBAL STATS & PALACE RULES INTERACTIVE EDITOR ----
      if (data === 'menu:stats') {
        const merged = resolveMergedGameConfig(db);
        setWizard('gamestats', 0, { pending: merged });
        reply(formatGlobalStatsText(db), buildGlobalStatsMenu(db));
        return;
      }
      if (data.startsWith('gs:c:')) {
        const cat = data.slice('gs:c:'.length) as GameStatsCategory;
        const merged = resolveMergedGameConfig(db);
        setWizard('gamestats', 0, { pending: merged, category: cat });
        reply(formatGlobalStatsText(db, cat), buildGlobalStatsMenu(db, cat));
        return;
      }
      if (data.startsWith('gs:tb:')) {
        const idx = Number(data.slice('gs:tb:'.length));
        const rule = GAME_BOOL_RULES[idx];
        if (!rule) return;
        const cur = resolveMergedGameConfig(db);
        const nextVal = !Boolean(cur[rule.key]);
        const res = adminUpdateGameConfig(db, actor, { [rule.key]: nextVal });
        reply(
          res.ok
            ? `${rule.label}: ${nextVal ? 'ON' : 'OFF'}\n\n${formatGlobalStatsText(db, rule.category)}`
            : `Rejected: ${res.error}`,
          buildGlobalStatsMenu(db, rule.category),
        );
        return;
      }
      if (data.startsWith('gs:ce:')) {
        const idx = Number(data.slice('gs:ce:'.length));
        const rule = GAME_ENUM_RULES[idx];
        if (!rule) return;
        const cur = resolveMergedGameConfig(db);
        const curVal = String(cur[rule.key] ?? rule.options[0]);
        const curPos = Math.max(0, rule.options.indexOf(curVal));
        const nextVal = rule.options[(curPos + 1) % rule.options.length]!;
        const res = adminUpdateGameConfig(db, actor, { [rule.key]: nextVal });
        reply(
          res.ok
            ? `${rule.label}: ${nextVal}\n\n${formatGlobalStatsText(db, rule.category)}`
            : `Rejected: ${res.error}`,
          buildGlobalStatsMenu(db, rule.category),
        );
        return;
      }
      if (data.startsWith('gs:fl:')) {
        const idx = Number(data.slice('gs:fl:'.length));
        const fk = FEATURE_FLAG_KEYS[idx];
        if (!fk) return;
        const cur = resolveMergedGameConfig(db);
        const flags = cur.featureFlags ?? DEFAULT_FEATURE_FLAGS;
        const nextVal = flags[fk] === false ? true : false;
        const res = adminUpdateGameConfig(db, actor, {
          featureFlags: { ...flags, [fk]: nextVal },
        });
        reply(
          res.ok
            ? `Feature '${fk}': ${nextVal ? 'ON' : 'OFF'}\n\n${formatGlobalStatsText(db, 'flg')}`
            : `Rejected: ${res.error}`,
          buildGlobalStatsMenu(db, 'flg'),
        );
        return;
      }
      if (data === 'gs:rst') {
        reply(
          '⚠️ CONFIRM RESET GLOBAL STATS\nReset all global balance values, Palace rules, and feature flags back to system defaults?',
          withNav([[btn('🗑️ Confirm Reset Defaults', 'gs:rsk')]], { back: 'menu:stats' }),
        );
        return;
      }
      if (data === 'gs:rsk') {
        const res = adminUpdateGameConfig(db, actor, { ...DEFAULT_GAME_CONFIG });
        reply(
          res.ok ? `Global Stats reset to defaults (logged).\n\n${formatGlobalStatsText(db)}` : `Reset failed: ${res.error}`,
          buildGlobalStatsMenu(db),
        );
        return;
      }
      if (data.startsWith('gs:f:')) {
        const idx = Number(data.slice('gs:f:'.length));
        const f = GAME_STAT_FIELDS[idx];
        if (!f) return;
        const pending = ((wiz?.flow === 'gamestats' && wiz.draft.pending)
          ? wiz.draft.pending
          : resolveMergedGameConfig(db)) as GlobalGameConfig;
        setWizard('gamestats', 1, { fieldIdx: idx, category: f.category, pending });
        const curVal = pending[f.key];
        reply(
          [
            `EDIT GLOBAL STAT · ${f.label}`,
            ...(f.desc ? [`Rule: ${f.desc}`] : []),
            `Current: ${String(curVal)} (Allowed: ${f.min}..${f.max})`,
            `Tap +/- or reply with a number to preview, then Confirm:`,
          ].join('\n'),
          withNav(
            [
              [btn(`- ${f.step}`, `gs:d:${idx}:dec`), btn(`+ ${f.step}`, `gs:d:${idx}:inc`)],
              [btn(`Reset Default (${String(DEFAULT_GAME_CONFIG[f.key])})`, `gs:d:${idx}:def`)],
              [btn('✅ Confirm Save Config', 'gs:ok')],
            ],
            { back: `gs:c:${f.category}` },
          ),
        );
        return;
      }
      if (data.startsWith('gs:d:')) {
        const [, , idxStr, dir] = data.split(':');
        const idx = Number(idxStr);
        const f = GAME_STAT_FIELDS[idx];
        if (!f) return;
        const pending = ((wiz?.flow === 'gamestats' && wiz.draft.pending)
          ? { ...(wiz.draft.pending as GlobalGameConfig) }
          : resolveMergedGameConfig(db));
        const curVal = Number(pending[f.key] ?? DEFAULT_GAME_CONFIG[f.key]);
        const rawNext =
          dir === 'def'
            ? Number(DEFAULT_GAME_CONFIG[f.key])
            : dir === 'inc'
              ? curVal + (f.step ?? 1)
              : curVal - (f.step ?? 1);
        const clamped = Math.max(f.min ?? 0, Math.min(f.max ?? 99999, Number(rawNext.toFixed(2))));
        (pending as unknown as Record<string, number>)[f.key] = clamped;
        if (f.key === 'perRoundPenaltyCap') pending.maxPenaltyHpPerRound = clamped;
        if (f.key === 'maxPenaltyHpPerRound') pending.perRoundPenaltyCap = clamped;
        if (f.key === 'elementEdgeBonus') pending.elementEdgeValue = clamped;
        if (f.key === 'elementEdgeValue') pending.elementEdgeBonus = clamped;
        setWizard('gamestats', 1, { fieldIdx: idx, category: f.category, pending });
        reply(
          [
            `PREVIEW GLOBAL STAT · ${f.label}`,
            ...(f.desc ? [`Rule: ${f.desc}`] : []),
            `Normalized Value: ${clamped} (Pending Save)`,
          ].join('\n'),
          withNav(
            [
              [btn(`- ${f.step}`, `gs:d:${idx}:dec`), btn(`+ ${f.step}`, `gs:d:${idx}:inc`)],
              [btn('✅ Confirm Save Config', 'gs:ok')],
            ],
            { back: `gs:c:${f.category}` },
          ),
        );
        return;
      }
      if (data === 'gs:ok' && wiz?.flow === 'gamestats' && wiz.draft.pending) {
        const cat = (wiz.draft.category as GameStatsCategory | undefined) ?? undefined;
        const res = adminUpdateGameConfig(db, actor, wiz.draft.pending as Record<string, unknown>);
        clearWizard();
        reply(
          res.ok ? `Global Stats Saved!\n\n${formatGlobalStatsText(db, cat)}` : `Rejected: ${res.error}`,
          buildGlobalStatsMenu(db, cat),
        );
        return;
      }

      // ---- PLAYERS DIRECTORY, PROFILE, GIFTS & SAFETY ACTIONS ----
      if (data.startsWith('pl:p:')) {
        const pageNum = Math.max(1, Number(data.slice('pl:p:'.length)) || 1);
        const view = formatPlayersPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('pl:s:')) {
        const [, , pStr, idxStr] = data.split(':');
        const pageRes = adminGetPlayersPage(db, Number(pStr) || 1, 8);
        const target = pageRes.players[Number(idxStr) || 0];
        if (!target) {
          reply('Player no longer on page.', buildAdminMainMenu());
          return;
        }
        setWizard('player', 0, { telegramId: target.telegram_id });
        const detail = formatPlayerDetail(db, target.telegram_id);
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === 'pl:d' && wiz?.draft.telegramId) {
        const detail = formatPlayerDetail(db, String(wiz.draft.telegramId));
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === 'pl:ed' && wiz?.draft.telegramId) {
        const tgId = String(wiz.draft.telegramId);
        setWizard('player', 10, { telegramId: tgId });
        reply(
          `ADJUST RESOURCES · Player ${tgId}\nChoose a delta preset or type "cores=100 rp=50":`,
          withNav(
            [
              [btn('+100 Cores', 'pl:ad:c:100'), btn('+500 Cores', 'pl:ad:c:500'), btn('-100 Cores', 'pl:ad:c:-100')],
              [btn('+50 RP', 'pl:ad:r:50'), btn('-50 RP', 'pl:ad:r:-50')],
            ],
            { back: 'pl:d' },
          ),
        );
        return;
      }
      if (data.startsWith('pl:ad:') && wiz?.draft.telegramId) {
        const [, , kind, valStr] = data.split(':');
        const tgId = String(wiz.draft.telegramId);
        const delta = Number(valStr);
        const payload = kind === 'c' ? { coresDelta: delta } : { rpDelta: delta };
        const label = kind === 'c' ? `Cores ${delta >= 0 ? '+' : ''}${delta}` : `RP ${delta >= 0 ? '+' : ''}${delta}`;
        setWizard('player', 99, { telegramId: tgId, pendingOp: 'adjust', pendingPayload: payload, summary: label });
        reply(
          `CONFIRM RESOURCE ADJUSTMENT\nTarget: ${tgId}\nChange: ${label}\n(Player Mailbox will be notified)`,
          withNav([[btn('✅ Confirm Adjustment', 'pl:ok')]], { back: 'pl:d' }),
        );
        return;
      }
      if ((data.startsWith('pl:gc:') || data.startsWith('pl:gs:')) && wiz?.draft.telegramId) {
        const isShadow = data.startsWith('pl:gs:');
        const pageNum = Math.max(1, Number(data.split(':')[2]) || 1);
        const cardsPage = adminGetCardsPage(db, pageNum, 8);
        const rows: TelegramInlineButton[][] = [];
        for (let i = 0; i < cardsPage.cards.length; i += 2) {
          const r: TelegramInlineButton[] = [];
          const c1 = cardsPage.cards[i]!;
          r.push(btn(c1.name.slice(0, 16), `${isShadow ? 'pl:gss:' : 'pl:gcs:'}${pageNum}:${i}`));
          const c2 = cardsPage.cards[i + 1];
          if (c2) r.push(btn(c2.name.slice(0, 16), `${isShadow ? 'pl:gss:' : 'pl:gcs:'}${pageNum}:${i + 1}`));
          rows.push(r);
        }
        reply(
          `${isShadow ? 'GIFT SHADOW CARD' : 'GIFT CARD'} · Player ${String(wiz.draft.telegramId)} (Page ${cardsPage.page}/${cardsPage.totalPages})`,
          withNav(rows, {
            back: 'pl:d',
            page: cardsPage.page,
            totalPages: cardsPage.totalPages,
            pagePrefix: isShadow ? 'pl:gs:' : 'pl:gc:',
          }),
        );
        return;
      }
      if ((data.startsWith('pl:gcs:') || data.startsWith('pl:gss:')) && wiz?.draft.telegramId) {
        const isShadow = data.startsWith('pl:gss:');
        const [, , pStr, idxStr] = data.split(':');
        const cardsPage = adminGetCardsPage(db, Number(pStr) || 1, 8);
        const card = cardsPage.cards[Number(idxStr) || 0];
        if (!card) return;
        const tgId = String(wiz.draft.telegramId);
        setWizard('player', 99, {
          telegramId: tgId,
          pendingOp: 'gift',
          pendingPayload: isShadow ? { shadowCardId: card.id } : { cardId: card.id },
        });
        reply(
          `CONFIRM GIFT\nTarget: ${tgId}\nItem: ${isShadow ? 'Shadow ' : ''}${card.name} (${card.rarity} ${card.starTier}★)`,
          withNav([[btn('✅ Confirm Gift', 'pl:ok')]], { back: 'pl:d' }),
        );
        return;
      }
      if (data === 'pl:gi' && wiz?.draft.telegramId) {
        const rows = STORE_CATALOG.map((it, idx) => [btn(`${it.title} (${it.defaultStars}★)`, `pl:gis:${idx}`)]);
        reply(
          `GIFT STORE ITEM · Player ${String(wiz.draft.telegramId)}`,
          withNav(rows, { back: 'pl:d' }),
        );
        return;
      }
      if (data.startsWith('pl:gis:') && wiz?.draft.telegramId) {
        const item = STORE_CATALOG[Number(data.slice('pl:gis:'.length))];
        if (!item) return;
        const tgId = String(wiz.draft.telegramId);
        setWizard('player', 99, { telegramId: tgId, pendingOp: 'giftstore', pendingPayload: { itemId: item.id } });
        reply(
          `CONFIRM STORE GIFT\nTarget: ${tgId}\nUnlock Instantly: ${item.title}`,
          withNav([[btn('✅ Confirm Store Gift', 'pl:ok')]], { back: 'pl:d' }),
        );
        return;
      }
      if (data === 'pl:fl' && wiz?.draft.telegramId) {
        const tgId = String(wiz.draft.telegramId);
        const pid = db.telegramIndex[tgId];
        const nextFlag = !(pid && db.players[pid]?.flagged_review);
        setWizard('player', 99, { telegramId: tgId, pendingOp: 'flag', pendingPayload: { flagged: nextFlag } });
        reply(
          `CONFIRM ${nextFlag ? 'FLAG' : 'UNFLAG'}\nTarget: ${tgId}`,
          withNav([[btn(`✅ Confirm ${nextFlag ? 'Flag' : 'Unflag'}`, 'pl:ok')]], { back: 'pl:d' }),
        );
        return;
      }
      if ((data === 'pl:bn' || data === 'pl:ub') && wiz?.draft.telegramId) {
        const tgId = String(wiz.draft.telegramId);
        const isUnban = data === 'pl:ub';
        setWizard('player', 99, { telegramId: tgId, pendingOp: isUnban ? 'unban' : 'ban' });
        reply(
          `CONFIRM ${isUnban ? 'UNBAN' : 'BAN'}\nTarget: ${tgId}\n${isUnban ? 'Restore account access.' : 'Player will be blocked from playing immediately.'}`,
          withNav([[btn(`✅ Confirm ${isUnban ? 'Unban' : 'Ban'}`, 'pl:ok')]], { back: 'pl:d' }),
        );
        return;
      }
      if (data === 'pl:as' && wiz?.draft.telegramId) {
        const rows = PANTHEON_DIVINE_RANKS.map((r, i) => [btn(`👑 ${r}`, `pl:asd:${i}`)]);
        reply(
          `ASCEND PLAYER ${String(wiz.draft.telegramId)} · Choose Divine Pantheon Tier:`,
          withNav(rows, { back: 'pl:d' }),
        );
        return;
      }
      if (data.startsWith('pl:asd:') && wiz?.draft.telegramId) {
        const divineRank = PANTHEON_DIVINE_RANKS[Number(data.slice('pl:asd:'.length))] ?? 'Watchers';
        const tgId = String(wiz.draft.telegramId);
        setWizard('player', 99, { telegramId: tgId, pendingOp: 'ascend', pendingPayload: { divineRank } });
        reply(
          `CONFIRM ASCENSION\nTarget: ${tgId}\nDivine Tier: ${divineRank} (Sets ASCENDED & >=7000 RP)`,
          withNav([[btn('✅ Confirm Ascend', 'pl:ok')]], { back: 'pl:d' }),
        );
        return;
      }
      if (data === 'pl:rs' && wiz?.draft.telegramId) {
        const tgId = String(wiz.draft.telegramId);
        setWizard('player', 99, { telegramId: tgId, pendingOp: 'resetrank' });
        reply(
          `CONFIRM SEASON RANK RESET\nTarget: ${tgId}\nResets player to Rank E (0 RP).`,
          withNav([[btn('✅ Confirm Reset Rank', 'pl:ok')]], { back: 'pl:d' }),
        );
        return;
      }
      if (data === 'pl:wp' && wiz?.draft.telegramId) {
        const tgId = String(wiz.draft.telegramId);
        setWizard('player', 98, { telegramId: tgId, pendingOp: 'wipe1' });
        reply(
          `⚠️ DANGER: WIPE PLAYER (Step 1/2)\nTarget: ${tgId}\nThis permanently deletes their profile, inventory, shadows & leaderboard entry.`,
          withNav([[btn('⚠️ Proceed to Final Confirm', 'pl:wp2')]], { back: 'pl:d' }),
        );
        return;
      }
      if (data === 'pl:wp2' && wiz?.draft.telegramId) {
        const tgId = String(wiz.draft.telegramId);
        setWizard('player', 99, { telegramId: tgId, pendingOp: 'wipe2' });
        reply(
          `⚠️ FINAL WIPE CONFIRMATION (Step 2/2)\nTarget: ${tgId}\nTap Confirm Wipe below or reply "CONFIRM WIPE ${tgId}":`,
          withNav([[btn('🗑️ CONFIRM WIPE PLAYER', 'pl:ok')]], { back: 'pl:d' }),
        );
        return;
      }
      if (data === 'pl:ok' && wiz?.draft.telegramId && wiz.draft.pendingOp) {
        const tgId = String(wiz.draft.telegramId);
        const op = String(wiz.draft.pendingOp);
        const pld = (wiz.draft.pendingPayload ?? {}) as Record<string, unknown>;
        let msgOut = 'Action completed.';
        if (op === 'adjust') {
          const r = adminAdjustPlayerResources(db, actor, { telegramId: tgId, ...(pld as object), reason: 'Admin Bot' });
          msgOut = r.ok ? `Adjusted ${tgId}: Cores ${r.data!.cores}, RP ${r.data!.rp}` : `Failed: ${r.error}`;
        } else if (op === 'gift') {
          const r = adminGiftPlayer(db, actor, { telegramId: tgId, ...(pld as object), reason: 'Admin Bot' });
          msgOut = r.ok ? `Gift delivered to ${tgId}!` : `Failed: ${r.error}`;
        } else if (op === 'giftstore') {
          const r = adminGiftStoreItem(db, actor, { telegramId: tgId, itemId: String(pld.itemId) });
          msgOut = r.ok ? `Store item unlocked for ${tgId}!` : `Failed: ${r.error}`;
        } else if (op === 'flag') {
          const r = adminFlagPlayer(db, actor, tgId, Boolean(pld.flagged));
          msgOut = r.ok ? `Player ${tgId} ${r.data!.flagged ? 'flagged' : 'unflagged'}.` : `Failed: ${r.error}`;
        } else if (op === 'ban') {
          const r = adminBanPlayer(db, actor, tgId, 'Admin Console Ban', `CONFIRM BAN ${tgId}`);
          msgOut = r.ok ? `Player ${tgId} BANNED.` : `Failed: ${r.error}`;
        } else if (op === 'unban') {
          const r = adminUnbanPlayer(db, actor, tgId);
          msgOut = r.ok ? `Player ${tgId} unbanned.` : `Failed: ${r.error}`;
        } else if (op === 'ascend') {
          const r = adminAscendPlayer(db, actor, tgId, String(pld.divineRank ?? 'Watchers'), `CONFIRM ASCEND ${tgId}`);
          msgOut = r.ok ? `Player ${tgId} Ascended (${r.data!.divineRank})!` : `Failed: ${r.error}`;
        } else if (op === 'resetrank') {
          const r = adminResetPlayerSeasonRank(db, actor, tgId, `CONFIRM RESET RANK ${tgId}`);
          msgOut = r.ok ? `Player ${tgId} Season Rank reset to E (0 RP).` : `Failed: ${r.error}`;
        } else if (op === 'wipe2') {
          const phrase = `CONFIRM WIPE ${tgId}`;
          const r = adminWipePlayer(db, actor, tgId, phrase, phrase);
          clearWizard();
          reply(r.ok ? `Player ${tgId} wiped permanently.` : `Failed: ${r.error}`, withNav([], { back: 'pl:p:1' }));
          return;
        }
        setWizard('player', 0, { telegramId: tgId });
        const detail = formatPlayerDetail(db, tgId);
        reply(`${msgOut}\n\n${detail.text}`, detail.replyMarkup);
        return;
      }

      // ---- BOTS ROSTER, CREATE & EDIT ----
      if (data.startsWith('bt:p:')) {
        const pageNum = Math.max(1, Number(data.slice('bt:p:'.length)) || 1);
        const view = formatBotsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('bt:s:')) {
        const [, , pStr, idxStr] = data.split(':');
        const pageRes = adminGetBotsPage(db, Number(pStr) || 1, 8);
        const bot = pageRes.bots[Number(idxStr) || 0];
        if (!bot) {
          reply('Bot not found.', buildAdminMainMenu());
          return;
        }
        setWizard('bot', 0, { botId: bot.bot_id });
        const detail = formatBotDetail(db, bot.bot_id);
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === 'bt:d' && wiz?.draft.botId) {
        const detail = formatBotDetail(db, String(wiz.draft.botId));
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === 'bt:new') {
        setWizard('bot', 1, { mode: 'create', deckCardIds: [] });
        reply(
          `CREATE BOT (Step 1/4) · Enter Bot Name (or tap a sample name):`,
          withNav([[btn('@CipherBot', 'bt:nm:CipherBot'), btn('@ObsidianGuard', 'bt:nm:ObsidianGuard')]], { back: 'bt:p:1' }),
        );
        return;
      }
      if (data.startsWith('bt:nm:') && wiz?.flow === 'bot') {
        wiz.draft.name = data.slice('bt:nm:'.length);
        wiz.step = 2;
        const rows: TelegramInlineButton[][] = [
          RANK_TIERS.slice(0, 4).map((r) => btn(r.rank, `bt:rk:${r.rank}`)),
          RANK_TIERS.slice(4).map((r) => btn(r.rank, `bt:rk:${r.rank}`)),
        ];
        reply(`CREATE BOT (Step 2/4) · Name: ${String(wiz.draft.name)}\nChoose Rank Tier:`, withNav(rows, { back: 'bt:p:1' }));
        return;
      }
      if (data === 'bt:er' && wiz?.draft.botId) {
        const rows: TelegramInlineButton[][] = [
          RANK_TIERS.slice(0, 4).map((r) => btn(r.rank, `bt:rk:${r.rank}`)),
          RANK_TIERS.slice(4).map((r) => btn(r.rank, `bt:rk:${r.rank}`)),
        ];
        reply(`EDIT BOT RANK · ${String(wiz.draft.botId)}`, withNav(rows, { back: 'bt:d' }));
        return;
      }
      if (data.startsWith('bt:rk:') && wiz?.flow === 'bot') {
        const rank = data.slice('bt:rk:'.length);
        if (wiz.draft.mode === 'create') {
          wiz.draft.rank = rank;
          wiz.step = 3;
          reply(
            `CREATE BOT (Step 3/4) · Rank: ${rank}\nChoose AI Difficulty:`,
            withNav(
              [[btn('EASY', 'bt:df:EASY'), btn('MEDIUM', 'bt:df:MEDIUM')], [btn('HARD', 'bt:df:HARD'), btn('ELITE', 'bt:df:ELITE')]],
              { back: 'bt:p:1' },
            ),
          );
          return;
        }
        const botId = String(wiz.draft.botId);
        wiz.draft.pendingOp = 'edit';
        wiz.draft.pendingUpdates = { rank };
        reply(
          `CONFIRM BOT UPDATE\nBot: ${botId}\nRank -> ${rank}`,
          withNav([[btn('✅ Confirm Save', 'bt:ok')]], { back: 'bt:d' }),
        );
        return;
      }
      if (data === 'bt:ed' && wiz?.draft.botId) {
        reply(
          `EDIT BOT DIFFICULTY · ${String(wiz.draft.botId)}`,
          withNav(
            [[btn('EASY', 'bt:df:EASY'), btn('MEDIUM', 'bt:df:MEDIUM')], [btn('HARD', 'bt:df:HARD'), btn('ELITE', 'bt:df:ELITE')]],
            { back: 'bt:d' },
          ),
        );
        return;
      }
      if (data.startsWith('bt:df:') && wiz?.flow === 'bot') {
        const difficulty = data.slice('bt:df:'.length);
        if (wiz.draft.mode === 'create') {
          wiz.draft.difficulty = difficulty;
          wiz.draft.deckCardIds = [];
          wiz.step = 4;
          const cardsPage = adminGetCardsPage(db, 1, 8);
          const rows = cardsPage.cards.map((c, i) => [btn(`${c.name} (${c.rarity})`, `bt:dkt:${i}`)]);
          reply(
            `CREATE BOT (Step 4/4) · Pick 5 Cards for Deck (0/5 selected):`,
            withNav(rows, { back: 'bt:p:1', page: cardsPage.page, totalPages: cardsPage.totalPages, pagePrefix: 'bt:dk:' }),
          );
          return;
        }
        const botId = String(wiz.draft.botId);
        wiz.draft.pendingOp = 'edit';
        wiz.draft.pendingUpdates = { difficulty };
        reply(
          `CONFIRM BOT UPDATE\nBot: ${botId}\nDifficulty -> ${difficulty}`,
          withNav([[btn('✅ Confirm Save', 'bt:ok')]], { back: 'bt:d' }),
        );
        return;
      }
      if (data.startsWith('bt:dk:') && wiz?.flow === 'bot') {
        const pageNum = Math.max(1, Number(data.slice('bt:dk:'.length)) || 1);
        const existingBot = wiz.draft.botId ? db.bots_registry?.[String(wiz.draft.botId)] : null;
        if (!Array.isArray(wiz.draft.deckCardIds)) {
          wiz.draft.deckCardIds = existingBot ? [...existingBot.deckCardIds] : [];
        }
        const picked = new Set<string>(wiz.draft.deckCardIds as string[]);
        const cardsPage = adminGetCardsPage(db, pageNum, 8);
        wiz.draft.dkPage = cardsPage.page;
        const rows = cardsPage.cards.map((c, i) => [
          btn(`${picked.has(c.id) ? '✓ ' : ''}${c.name} (${c.classType}·${c.rarity})`, `bt:dkt:${i}`),
        ]);
        if (picked.size === 5) {
          rows.push([btn('✅ Confirm 5-Card Deck', 'bt:dks')]);
        }
        reply(
          `BOT DECK PICKER (${picked.size}/5 selected) · Tap cards to toggle:`,
          withNav(rows, {
            back: wiz.draft.botId ? 'bt:d' : 'bt:p:1',
            page: cardsPage.page,
            totalPages: cardsPage.totalPages,
            pagePrefix: 'bt:dk:',
          }),
        );
        return;
      }
      if (data.startsWith('bt:dkt:') && wiz?.flow === 'bot') {
        const pageNum = Number(wiz.draft.dkPage ?? 1);
        const cardsPage = adminGetCardsPage(db, pageNum, 8);
        const card = cardsPage.cards[Number(data.slice('bt:dkt:'.length))];
        if (!card) return;
        const picked = new Set<string>((wiz.draft.deckCardIds as string[] | undefined) ?? []);
        if (picked.has(card.id)) picked.delete(card.id);
        else if (picked.size < 5) picked.add(card.id);
        wiz.draft.deckCardIds = Array.from(picked);
        const rows = cardsPage.cards.map((c, i) => [
          btn(`${picked.has(c.id) ? '✓ ' : ''}${c.name} (${c.classType}·${c.rarity})`, `bt:dkt:${i}`),
        ]);
        if (picked.size === 5) {
          rows.push([btn('✅ Continue to Confirm (5/5)', 'bt:dks')]);
        }
        reply(
          `BOT DECK PICKER (${picked.size}/5 selected)\nSelected: ${(wiz.draft.deckCardIds as string[]).map((id) => db.global_cards[id]?.name ?? id).join(', ') || 'None'}`,
          withNav(rows, {
            back: wiz.draft.botId ? 'bt:d' : 'bt:p:1',
            page: cardsPage.page,
            totalPages: cardsPage.totalPages,
            pagePrefix: 'bt:dk:',
          }),
        );
        return;
      }
      if (data === 'bt:dks' && wiz?.flow === 'bot') {
        const deckIds = (wiz.draft.deckCardIds as string[] | undefined) ?? [];
        if (deckIds.length !== 5) return;
        if (wiz.draft.mode === 'create') {
          wiz.draft.pendingOp = 'create';
          reply(
            `CONFIRM CREATE BOT\nName: ${String(wiz.draft.name)}\nRank: ${String(wiz.draft.rank)} · Difficulty: ${String(wiz.draft.difficulty)}\nDeck: ${deckIds.map((id) => db.global_cards[id]?.name ?? id).join(', ')}`,
            withNav([[btn('✅ Confirm Create Bot', 'bt:ok')]], { back: 'bt:p:1' }),
          );
        } else {
          wiz.draft.pendingOp = 'edit';
          wiz.draft.pendingUpdates = { deckCardIds: deckIds };
          reply(
            `CONFIRM BOT DECK UPDATE\nBot: ${String(wiz.draft.botId)}\nDeck: ${deckIds.map((id) => db.global_cards[id]?.name ?? id).join(', ')}`,
            withNav([[btn('✅ Confirm Save Deck', 'bt:ok')]], { back: 'bt:d' }),
          );
        }
        return;
      }
      if ((data === 'bt:tg' || data === 'bt:rw' || data === 'bt:dl') && wiz?.draft.botId) {
        const bot = db.bots_registry?.[String(wiz.draft.botId)];
        if (!bot) return;
        if (data === 'bt:tg') {
          wiz.draft.pendingOp = 'edit';
          wiz.draft.pendingUpdates = { active: !bot.active };
          reply(`CONFIRM TOGGLE BOT\nBot: ${bot.name}\nActive -> ${!bot.active ? 'YES' : 'NO'}`, withNav([[btn('✅ Confirm', 'bt:ok')]], { back: 'bt:d' }));
        } else if (data === 'bt:rw') {
          wiz.draft.pendingOp = 'edit';
          wiz.draft.pendingUpdates = { resetRecord: true };
          reply(`CONFIRM RESET BOT RECORD\nBot: ${bot.name}\nReset W/L to 0/0.`, withNav([[btn('✅ Confirm', 'bt:ok')]], { back: 'bt:d' }));
        } else {
          wiz.draft.pendingOp = 'delete';
          reply(`⚠️ CONFIRM DELETE BOT\nBot: ${bot.name} (${bot.bot_id})`, withNav([[btn('🗑️ Confirm Delete', 'bt:ok')]], { back: 'bt:d' }));
        }
        return;
      }
      if (data === 'bt:ok' && wiz?.flow === 'bot') {
        const op = String(wiz.draft.pendingOp ?? '');
        if (op === 'create') {
          const res = adminCreateBot(db, actor, {
            name: String(wiz.draft.name),
            rank: String(wiz.draft.rank),
            difficulty: String(wiz.draft.difficulty),
            deckCardIds: (wiz.draft.deckCardIds as string[]) ?? [],
          });
          clearWizard();
          reply(res.ok ? `Bot Created: ${res.data!.bot.name} (${res.data!.bot.rank} · ${res.data!.bot.difficulty})` : `Failed: ${res.error}`, formatBotsPage(db, 1).replyMarkup);
          return;
        }
        const botId = String(wiz.draft.botId);
        if (op === 'delete') {
          const res = adminDeleteBot(db, actor, botId);
          clearWizard();
          reply(res.ok ? `Bot '${botId}' deleted.` : `Failed: ${res.error}`, formatBotsPage(db, 1).replyMarkup);
          return;
        }
        const res = adminEditBot(db, actor, botId, (wiz.draft.pendingUpdates ?? {}) as Record<string, unknown>);
        setWizard('bot', 0, { botId });
        const detail = formatBotDetail(db, botId);
        reply(res.ok ? `Bot Updated!\n\n${detail.text}` : `Failed: ${res.error}`, detail.replyMarkup);
        return;
      }

      // ---- PASSIVE SKILLS MANAGER & INLINE WIZARD (SINGLE UNIFIED ROUTER) ----
      const buildSkillParamsMarkup = (ef: SkillEffectType) => {
        const numericRow1 =
          ef === 'HEALING'
            ? [
                btn('💚 Card HP Heal #', 'sk:np:heal_per_card'),
                btn('🫀 Player HP Heal #', 'sk:np:player_hp_heal'),
              ]
            : ef === 'BOOSTER'
              ? [
                  btn('⚔️ ATK Buff #', 'sk:np:atk_boost'),
                  btn('🛡️ DEF Buff #', 'sk:np:def_boost'),
                ]
              : [
                  btn('⬇️ ATK Reduce #', 'sk:np:atk_reduce'),
                  btn('🛡️ DEF Reduce #', 'sk:np:def_reduce'),
                ];
        const numericRow2 =
          ef === 'HEALING'
            ? [
                btn('💥 Enemy Player HP Dmg #', 'sk:np:player_hp_damage'),
                btn('⏱ Cooldown (s) #', 'sk:np:cooldown_seconds'),
              ]
            : ef === 'BOOSTER'
              ? [
                  btn('💚 Card HP Heal #', 'sk:np:heal_per_card'),
                  btn('🫀 Player HP Heal #', 'sk:np:player_hp_heal'),
                ]
              : [
                  btn('💔 Card HP Dmg #', 'sk:np:card_damage'),
                  btn('🫀 Player HP Dmg #', 'sk:np:player_hp_damage'),
                ];
        const numericRow3 =
          ef === 'STANCE_NERF'
            ? [
                btn('🩸 Drain ATK #', 'sk:np:drain_atk'),
                btn('🛡 Steal DEF #', 'sk:np:steal_def'),
              ]
            : ef === 'BOOSTER'
              ? [
                  btn('⚡ Pierce % #', 'sk:np:pierce_pct'),
                  btn('⏱ Cooldown (s) #', 'sk:np:cooldown_seconds'),
                ]
              : [];
        return withNav(
          [
            [btn('1 Target', 'sk:cp:tc:1'), btn('2 Targets', 'sk:cp:tc:2'), btn('3 Targets', 'sk:cp:tc:3')],
            [btn('Self', 'sk:cp:sc:SELF'), btn('Warrior', 'sk:cp:sc:WARRIOR'), btn('Sentinel', 'sk:cp:sc:SENTINEL'), btn('Mage', 'sk:cp:sc:MAGE')],
            [btn('War+Sen', 'sk:cp:sc:WARRIOR_SENTINEL'), btn('All Allies', 'sk:cp:sc:ALL'), btn('Enemy All', 'sk:cp:sc:ENEMY_ALL')],
            [btn('E.War', 'sk:cp:sc:ENEMY_WARRIOR'), btn('E.Sen', 'sk:cp:sc:ENEMY_SENTINEL'), btn('E.Mage', 'sk:cp:sc:ENEMY_MAGE')],
            numericRow1,
            numericRow2,
            ...(numericRow3.length > 0 ? [numericRow3] : []),
            ...(ef === 'BOOSTER' || ef === 'STANCE_NERF'
              ? [[btn('Stat: ATK', 'sk:cp:st:ATK'), btn('Stat: DEF', 'sk:cp:st:DEF'), btn('Stat: Card HP', 'sk:cp:st:HP')]]
              : []),
            [btn('Dur: Phase', 'sk:cp:du:PHASE'), btn('Dur: Duel', 'sk:cp:du:DUEL'), btn('1×/Duel', 'sk:cp:fr:ONCE_PER_DUEL'), btn('1×/Phase', 'sk:cp:fr:ONCE_PER_PHASE')],
            [btn('CD 0s', 'sk:cp:cd:0'), btn('CD 30m', 'sk:cp:cd:1800'), btn('CD 2h', 'sk:cp:cd:7200')],
            [btn('➡️ Next: Choose Icon', 'sk:cp:next')],
          ],
          { back: 'menu:skills:1' },
        );
      };

      const formatSkillDraftSummary = (d: Record<string, unknown>) => {
        const ef = String(d.effect_type ?? 'HEALING');
        const lines = [
          `CREATE SKILL (Step 4/7) · ${String(d.name ?? '')} [${ef}]`,
          `Targets: ${String(d.target_count ?? 1)}× ${String(d.target_scope ?? 'ALL')} · ${String(d.frequency ?? 'ONCE_PER_DUEL')} · Dur: ${String(d.duration ?? 'PHASE')}`,
          `Cooldown: ${formatSkillCooldownDuration(Number(d.cooldown_seconds ?? 0)) || '0s'}`,
        ];
        if (ef === 'HEALING') {
          lines.push(`Card HP (per card) Heal: +${String(d.heal_per_card ?? 0)} · Player HP (Vessel) Heal: +${String(d.player_hp_heal ?? d.core_heal ?? 0)} · Enemy Player HP Dmg: -${String(d.player_hp_damage ?? 0)}`);
        } else if (ef === 'BOOSTER') {
          lines.push(`ATK Buff: +${String(d.atk_boost ?? (d.stat_type === 'ATK' ? d.boost_amount ?? 2 : 0))} · DEF Buff: +${String(d.def_boost ?? (d.stat_type === 'DEF' ? d.boost_amount ?? 0 : 0))} · Pierce: ${String(d.pierce_pct ?? 0)}%`);
          lines.push(`Card HP Heal: +${String(d.heal_per_card ?? 0)} · Player HP (Vessel) Heal: +${String(d.player_hp_heal ?? 0)}`);
        } else if (ef === 'STANCE_NERF') {
          lines.push(`ATK Reduce: -${String(d.atk_reduce ?? 0)} · DEF Reduce: -${String(d.def_reduce ?? 2)} · Drain ATK: ${String(d.drain_atk ?? 0)} · Steal DEF: ${String(d.steal_def ?? 0)}`);
          lines.push(`Card HP (per card) Dmg: -${String(d.card_damage ?? 0)} · Player HP (Vessel) Dmg: -${String(d.player_hp_damage ?? 0)}`);
        }
        lines.push('Tap any Scope, Stat, or # Number prompt (Admin Override, no caps):');
        return lines.join('\n');
      };

      if (data === 'menu:skills:1' || data.startsWith('sk:p:')) {
        const pageNum = data === 'menu:skills:1' ? 1 : Math.max(1, Number(data.slice('sk:p:'.length)) || 1);
        const view = formatSkillsPage(db, pageNum);
        clearWizard();
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('sk:s:')) {
        const [, , pStr, iStr] = data.split(':');
        const list = adminGetSkillsPage(db, Number(pStr) || 1, 6);
        const picked = list.skills[Number(iStr) || 0];
        if (!picked) return;
        setWizard('skill', 0, { skillId: picked.skill_id, mode: 'detail' });
        const detail = formatSkillDetail(db, picked.skill_id);
        reply(detail.text, detail.replyMarkup);
        return;
      }
      if (data === 'sk:new') {
        setWizard('skill', 1, {
          mode: 'create',
          adminOverride: true,
          target_count: 1,
          target_scope: 'ALL',
          trigger_phase: 'PHASE_2_FLEX',
          frequency: 'ONCE_PER_DUEL',
          cooldown_seconds: 0,
          duration: 'PHASE',
        });
        reply(
          'CREATE SKILL (Step 1/7) · Choose Category:',
          withNav([[btn('📘 Normal (Rank)', 'sk:ct:NORMAL'), btn('🌟 Special (Quest/Gift)', 'sk:ct:SPECIAL')]], { back: 'menu:skills:1' }),
        );
        return;
      }
      if (data.startsWith('sk:ct:') && wiz?.flow === 'skill') {
        wiz.draft.type = data.slice('sk:ct:'.length);
        wiz.step = 2;
        reply(
          `CREATE SKILL (Step 2/7) · Type: ${String(wiz.draft.type)}\nReply with Skill Name (e.g., Astral Chalice):`,
          withNav([], { back: 'sk:new' }),
        );
        return;
      }
      if (data.startsWith('sk:ce:') && wiz?.flow === 'skill') {
        const ef = data.slice('sk:ce:'.length) as SkillEffectType;
        wiz.draft.effect_type = ef;
        wiz.draft.cooldown_seconds = ef === 'STANCE_SWAP' ? 7200 : ef === 'STANCE_NERF' ? 1800 : 0;
        if (ef === 'HEALING') {
          wiz.draft.heal_per_card = 3;
          wiz.draft.core_heal = 0;
          wiz.draft.player_hp_heal = 0;
        } else if (ef === 'BOOSTER') {
          wiz.draft.stat_type = 'ATK';
          wiz.draft.boost_amount = 2;
          wiz.draft.atk_boost = 2;
          wiz.draft.duration = 'PHASE';
        } else if (ef === 'STANCE_NERF') {
          wiz.draft.stat_type = 'DEF';
          wiz.draft.reduction_amount = 2;
          wiz.draft.def_reduce = 2;
          wiz.draft.duration = 'PHASE';
        }
        wiz.step = 4;
        reply(formatSkillDraftSummary(wiz.draft), buildSkillParamsMarkup(ef));
        return;
      }
      if (data.startsWith('sk:np:') && wiz?.flow === 'skill') {
        const field = data.slice('sk:np:'.length);
        const labelMap: Record<string, string> = {
          heal_per_card: 'Card HP (per card) Heal',
          player_hp_heal: 'Player HP (Vessel) Heal',
          card_damage: 'Card HP (per card) Damage',
          player_hp_damage: 'Player HP (Vessel) Damage',
          atk_boost: 'ATK Buff',
          atk_reduce: 'ATK Reduce',
          def_boost: 'DEF Buff',
          def_reduce: 'DEF Reduce',
          drain_atk: 'Drain ATK',
          steal_def: 'Steal DEF',
          pierce_pct: 'Pierce % (0-100)',
          cooldown_seconds: 'Cooldown Seconds',
        };
        wiz.draft.numericField = field;
        wiz.step = 41;
        reply(
          `SKILL PARAM · Enter a SINGLE integer >= 0 for ${labelMap[field] ?? field} (Admin Override — no caps):`,
          withNav([[btn('Cancel Value Input', 'sk:cp:show')]], { back: 'menu:skills:1' }),
        );
        return;
      }
      if (data.startsWith('sk:cp:') && wiz?.flow === 'skill') {
        const parts = data.split(':');
        const sub = parts[2];
        const val = parts[3] ?? '';
        if (sub === 'tc') wiz.draft.target_count = Number(val);
        else if (sub === 'sc') wiz.draft.target_scope = val;
        else if (sub === 'st') wiz.draft.stat_type = val;
        else if (sub === 'du') wiz.draft.duration = val;
        else if (sub === 'fr') wiz.draft.frequency = val;
        else if (sub === 'tr') wiz.draft.trigger_phase = val;
        else if (sub === 'cd') wiz.draft.cooldown_seconds = Number(val);
        if (sub === 'next') {
          wiz.step = 5;
          const picker = buildSkillIconPickerRows(1, 'sk:cik:', 'sk:new');
          reply(`CREATE SKILL (Step 5/7) · Pick Drawn Icon Motif (${picker.page}/${picker.totalPages}):`, picker.replyMarkup);
          return;
        }
        wiz.step = 4;
        const ef = String(wiz.draft.effect_type ?? 'HEALING') as SkillEffectType;
        reply(formatSkillDraftSummary(wiz.draft), buildSkillParamsMarkup(ef));
        return;
      }
      if (data.startsWith('sk:ci:') && wiz?.flow === 'skill') {
        const pg = Math.max(1, Number(data.slice('sk:ci:'.length)) || 1);
        const picker = buildSkillIconPickerRows(pg, 'sk:cik:', 'sk:new');
        reply(`CREATE SKILL (Step 5/7) · Pick Drawn Icon Motif (${picker.page}/${picker.totalPages}):`, picker.replyMarkup);
        return;
      }
      if (data.startsWith('sk:cik:') && wiz?.flow === 'skill') {
        const rawSel = data.slice('sk:cik:'.length);
        const idxNum = Number(rawSel);
        const resolvedIcon =
          /^\d+$/.test(rawSel) && SKILL_ICON_MOTIFS[idxNum]
            ? SKILL_ICON_MOTIFS[idxNum]!.key
            : (rawSel as SkillIconKey);
        wiz.draft.icon_key = resolvedIcon;
        wiz.step = 6;
        reply(
          `CREATE SKILL (Step 6/7) · Icon: ${resolvedIcon}\nChoose Unlock Source:`,
          withNav(
            [
              [btn('🏅 Rank E–S Tier', 'sk:cs:RANK'), btn('📜 Quest Reward', 'sk:cs:QUEST')],
              [btn('🌑 Scenario Reward', 'sk:cs:SCENARIO'), btn('🎁 Admin Gift Only', 'sk:cs:ADMIN_GIFT')],
            ],
            { back: 'sk:ci:1' },
          ),
        );
        return;
      }
      if (data.startsWith('sk:cs:') && wiz?.flow === 'skill') {
        const kind = data.slice('sk:cs:'.length);
        if (kind === 'RANK') {
          reply(
            'CREATE SKILL (Step 6/7) · Pick Rank Tier:',
            withNav(
              [
                ['E', 'D', 'C'].map((r) => btn(`Rank ${r}`, `sk:cr:${r}`)),
                ['B', 'A', 'S'].map((r) => btn(`Rank ${r}`, `sk:cr:${r}`)),
              ],
              { back: 'sk:ci:1' },
            ),
          );
          return;
        }
        wiz.draft.unlock_source = { kind };
        wiz.step = 7;
        reply(
          `CREATE SKILL · REVIEW & CONFIRM\nName: ${String(wiz.draft.name)}\nType: ${String(wiz.draft.type)} · Effect: ${String(wiz.draft.effect_type)}\nIcon: ${String(wiz.draft.icon_key)} · Targets: ${String(wiz.draft.target_count)}× ${String(wiz.draft.target_scope)}\nCooldown: ${formatSkillCooldownDuration(Number(wiz.draft.cooldown_seconds ?? 0))}\nUnlock: ${kind}`,
          withNav([[btn('✅ Confirm Create Skill', 'sk:ok')]], { back: 'menu:skills:1' }),
        );
        return;
      }
      if (data.startsWith('sk:cr:') && wiz?.flow === 'skill') {
        const rk = data.slice('sk:cr:'.length);
        wiz.draft.unlock_source = { kind: 'RANK', rank: rk };
        wiz.step = 7;
        reply(
          `CREATE SKILL · REVIEW & CONFIRM\nName: ${String(wiz.draft.name)}\nType: ${String(wiz.draft.type)} · Effect: ${String(wiz.draft.effect_type)}\nIcon: ${String(wiz.draft.icon_key)} · Targets: ${String(wiz.draft.target_count)}× ${String(wiz.draft.target_scope)}\nCooldown: ${formatSkillCooldownDuration(Number(wiz.draft.cooldown_seconds ?? 0))}\nUnlock: Rank ${rk}`,
          withNav([[btn('✅ Confirm Create Skill', 'sk:ok')]], { back: 'menu:skills:1' }),
        );
        return;
      }
      if (data === 'sk:ok' && wiz?.flow === 'skill' && wiz.draft.mode === 'create') {
        const res = adminCreateSkill(db, actor, { ...wiz.draft, adminOverride: true });
        clearWizard();
        const page = formatSkillsPage(db, 1);
        reply(
          res.ok
            ? `Skill Created: ${res.data!.skill.name} (${res.data!.skill.skill_id})\n${getSkillEffectSummary(res.data!.skill)}\n\n${page.text}`
            : `Create Skill failed: ${res.error}`,
          page.replyMarkup,
        );
        return;
      }
      // Skill Edit / Toggle / Gift / Delete
      if (wiz?.flow === 'skill' && wiz.draft.skillId) {
        const skillId = String(wiz.draft.skillId);
        if (data === 'sk:en') {
          setWizard('skill', 20, { skillId, mode: 'editName' });
          reply(`EDIT SKILL NAME · Send new name for '${skillId}':`, withNav([], { back: 'menu:skills:1' }));
          return;
        }
        if (data === 'sk:ep') {
          setWizard('skill', 21, { skillId, mode: 'editParams' });
          reply(
            'EDIT SKILL PARAMS · Send key=value pairs:\nExample: heal=4 playerHpHeal=2 cardDmg=2 playerHpDmg=1 atkBoost=3 defReduce=2 targets=2 scope=ALL cd=0',
            withNav([], { back: 'menu:skills:1' }),
          );
          return;
        }
        if (data === 'sk:et') {
          const cur = db.skill_registry?.[skillId];
          if (!cur) return;
          adminEditSkill(db, actor, skillId, { type: cur.type === 'NORMAL' ? 'SPECIAL' : 'NORMAL', adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Skill type toggled!\n\n${d.text}`, d.replyMarkup);
          return;
        }
        if (data === 'sk:ee') {
          reply(
            `EDIT EFFECT TYPE · ${skillId}`,
            withNav(
              [
                [btn('💚 Healing', 'sk:eek:HEALING'), btn('🔥 Booster', 'sk:eek:BOOSTER')],
                [btn('🔄 Stance Swap', 'sk:eek:STANCE_SWAP'), btn('💀 Stance Nerf', 'sk:eek:STANCE_NERF')],
              ],
              { back: 'menu:skills:1' },
            ),
          );
          return;
        }
        if (data.startsWith('sk:eek:')) {
          const ef = data.slice('sk:eek:'.length) as SkillEffectType;
          adminEditSkill(db, actor, skillId, { effect_type: ef, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Effect updated to ${ef}!\n\n${d.text}`, d.replyMarkup);
          return;
        }
        if (data.startsWith('sk:ei:')) {
          const pg = Math.max(1, Number(data.slice('sk:ei:'.length)) || 1);
          const picker = buildSkillIconPickerRows(pg, 'sk:eik:', 'menu:skills:1');
          reply(`EDIT ICON · ${skillId} (${picker.page}/${picker.totalPages})`, picker.replyMarkup);
          return;
        }
        if (data.startsWith('sk:eik:')) {
          const rawSel = data.slice('sk:eik:'.length);
          const idxNum = Number(rawSel);
          const key =
            /^\d+$/.test(rawSel) && SKILL_ICON_MOTIFS[idxNum]
              ? SKILL_ICON_MOTIFS[idxNum]!.key
              : rawSel;
          adminEditSkill(db, actor, skillId, { icon_key: key, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Icon updated to ${key}!\n\n${d.text}`, d.replyMarkup);
          return;
        }
        if (data === 'sk:ecd') {
          reply(
            `EDIT COOLDOWN · ${skillId}`,
            withNav(
              [
                [btn('0s (None)', 'sk:ecdv:0'), btn('15m', 'sk:ecdv:900'), btn('30m', 'sk:ecdv:1800')],
                [btn('1h', 'sk:ecdv:3600'), btn('2h', 'sk:ecdv:7200'), btn('4h', 'sk:ecdv:14400')],
              ],
              { back: 'menu:skills:1' },
            ),
          );
          return;
        }
        if (data.startsWith('sk:ecdv:')) {
          const sec = Number(data.slice('sk:ecdv:'.length));
          adminEditSkill(db, actor, skillId, { cooldown_seconds: sec, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Cooldown set to ${formatSkillCooldownDuration(sec)}!\n\n${d.text}`, d.replyMarkup);
          return;
        }
        if (data === 'sk:etr') {
          reply(
            `EDIT TRIGGER PHASE · ${skillId}`,
            withNav(
              [
                [btn('Phase 1 Clash', 'sk:etrv:PHASE_1_AUTO_CLASH'), btn('Phase 2 Flex', 'sk:etrv:PHASE_2_FLEX')],
                [btn('Post-Clash', 'sk:etrv:POST_CLASH'), btn('On Player HP Dmg', 'sk:etrv:ON_CORE_DAMAGE')],
              ],
              { back: 'menu:skills:1' },
            ),
          );
          return;
        }
        if (data.startsWith('sk:etrv:')) {
          const tr = data.slice('sk:etrv:'.length);
          adminEditSkill(db, actor, skillId, { trigger_phase: tr, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(`Trigger phase set to ${tr}!\n\n${d.text}`, d.replyMarkup);
          return;
        }
        if (data === 'sk:tg') {
          const r = adminToggleSkill(db, actor, skillId);
          const d = formatSkillDetail(db, skillId);
          reply(r.ok ? `Active toggled!\n\n${d.text}` : `Failed: ${r.error}`, d.replyMarkup);
          return;
        }
        if (data.startsWith('sk:g:')) {
          const pg = Math.max(1, Number(data.slice('sk:g:'.length)) || 1);
          const pPage = adminGetPlayersPage(db, pg, 8);
          const rows = pPage.players.map((p, i) => [btn(`${p.username} (${p.telegram_id})`, `sk:gs:${pg}:${i}`)]);
          reply(
            `GIFT SKILL '${skillId}' TO PLAYER`,
            withNav(rows, { back: 'menu:skills:1', page: pPage.page, totalPages: pPage.totalPages, pagePrefix: 'sk:g:' }),
          );
          return;
        }
        if (data.startsWith('sk:gs:')) {
          const [, , pgStr, iStr] = data.split(':');
          const pPage = adminGetPlayersPage(db, Number(pgStr) || 1, 8);
          const p = pPage.players[Number(iStr) || 0];
          if (!p) return;
          const r = adminGiftSkillToPlayer(db, actor, { telegramId: p.telegram_id, skillId, adminOverride: true });
          const d = formatSkillDetail(db, skillId);
          reply(r.ok ? `Gifted ${r.data!.skillName} to ${p.username} (Mailbox sent)!\n\n${d.text}` : `Gift failed: ${r.error}`, d.replyMarkup);
          return;
        }
        if (data === 'sk:dl') {
          const r = adminDeleteSkill(db, actor, skillId, false);
          if (r.ok) {
            clearWizard();
            const page = formatSkillsPage(db, 1);
            reply(`Deleted skill '${skillId}'.\n\n${page.text}`, page.replyMarkup);
          } else {
            reply(`⚠️ ${r.error}`, withNav([[btn('🗑 Force Delete Anyway', 'sk:dlf')]], { back: 'menu:skills:1' }));
          }
          return;
        }
        if (data === 'sk:dlf') {
          const r = adminDeleteSkill(db, actor, skillId, true);
          clearWizard();
          const page = formatSkillsPage(db, 1);
          reply(r.ok ? `Deleted skill '${skillId}' (removed from ${r.data!.ownerCount ?? 0} player(s)).\n\n${page.text}` : `Failed: ${r.error}`, page.replyMarkup);
          return;
        }
      }

      // ---- STORE ITEMS MANAGER ----
      if (data === 'st:m') {
        const catalog = getEffectiveStoreCatalog(db);
        const lines = catalog.map((it, idx) => {
          const status = it.active ? '✅' : '🚫';
          return `${idx + 1}. ${status} ${it.title} — ${it.defaultStars === 0 ? 'PRICELESS (0★)' : `${it.defaultStars}★`}${it.isBuiltin ? '' : ' [CUSTOM]'}`;
        });
        const rows = catalog.map((it, idx) => [
          btn(`${it.active ? '✅' : '🚫'} ${it.title} (${it.defaultStars}★)`, `st:i:${idx}`),
        ]);
        rows.push([btn('➕ Add Store Item', 'st:new'), btn('🗑 DELETE ALL', 'da:store:1')]);
        reply(`STORE ITEMS MANAGER\n${lines.join('\n')}`, withNav(rows, { back: 'menu:admin' }));
        return;
      }
      if (data === 'st:new') {
        setWizard('store', 10, { op: 'createItem' });
        reply(
          'ADD STORE ITEM · Reply with:\nTitle | Subtitle | StarsPrice\nExample: Neon Aura | Glowing rift frame | 150',
          withNav([], { back: 'st:m' }),
        );
        return;
      }
      if (data.startsWith('st:i:')) {
        const catalog = getEffectiveStoreCatalog(db);
        const item = catalog[Number(data.slice('st:i:'.length))];
        if (!item) return;
        setWizard('store', 0, { itemId: item.id, active: item.active, isBuiltin: item.isBuiltin });
        reply(
          `STORE ITEM · ${item.title}\nPrice: ${item.defaultStars === 0 ? 'PRICELESS (0★)' : `${item.defaultStars}★`} · Active: ${item.active ? 'YES' : 'NO'}`,
          withNav(
            [
              [btn('0★ (PRICELESS)', 'st:gp:0'), btn('50★', 'st:gp:50'), btn('100★', 'st:gp:100'), btn('250★', 'st:gp:250')],
              [btn('🎁 Free Gift to Player', 'st:g:1'), btn('👤 Set Price for Player', 'st:pl:1')],
              [btn(item.active ? '🚫 Disable Item' : '✅ Enable Item', 'st:tg'), btn(item.isBuiltin ? '🚫 Hide Built-in' : '🗑️ Delete Item', 'st:dl')],
            ],
            { back: 'st:m' },
          ),
        );
        return;
      }
      if (data === 'st:tg' && wiz?.draft.itemId) {
        const itemId = String(wiz.draft.itemId);
        const nextActive = !Boolean(wiz.draft.active);
        const r = adminToggleStoreItem(db, actor, itemId, nextActive);
        clearWizard();
        reply(r.ok ? `Store item '${itemId}' active=${nextActive}` : `Failed: ${r.error}`, buildAdminMainMenu());
        return;
      }
      if (data === 'st:dl' && wiz?.draft.itemId) {
        const itemId = String(wiz.draft.itemId);
        const r = adminDeleteStoreItem(db, actor, itemId);
        clearWizard();
        reply(
          r.ok
            ? r.data!.disabledBuiltin
              ? `Built-in store item '${itemId}' hidden from store.`
              : `Custom store item '${itemId}' deleted.`
            : `Failed: ${r.error}`,
          buildAdminMainMenu(),
        );
        return;
      }
      if (data.startsWith('st:gp:') && wiz?.draft.itemId) {
        const stars = Number(data.slice('st:gp:'.length));
        const itemId = String(wiz.draft.itemId);
        setWizard('store', 99, { itemId, op: 'globalPrice', stars });
        reply(
          `CONFIRM GLOBAL STORE PRICE\nItem: ${itemId}\nNew Price: ${stars === 0 ? 'PRICELESS (0★)' : `${stars}★`}`,
          withNav([[btn('✅ Confirm Price', 'st:ok')]], { back: 'st:m' }),
        );
        return;
      }
      if ((data.startsWith('st:g:') || data.startsWith('st:pl:')) && wiz?.draft.itemId) {
        const isGift = data.startsWith('st:g:');
        const pageNum = Math.max(1, Number(data.split(':')[2]) || 1);
        const pPage = adminGetPlayersPage(db, pageNum, 8);
        const rows = pPage.players.map((p, i) => [
          btn(`${p.username} (${p.telegram_id})`, `${isGift ? 'st:gs:' : 'st:pls:'}${pageNum}:${i}`),
        ]);
        reply(
          `${isGift ? 'GIFT STORE ITEM' : 'SET 0★ PRICELESS FOR PLAYER'} · ${String(wiz.draft.itemId)}`,
          withNav(rows, {
            back: 'st:m',
            page: pPage.page,
            totalPages: pPage.totalPages,
            pagePrefix: isGift ? 'st:g:' : 'st:pl:',
          }),
        );
        return;
      }
      if ((data.startsWith('st:gs:') || data.startsWith('st:pls:')) && wiz?.draft.itemId) {
        const isGift = data.startsWith('st:gs:');
        const [, , pStr, idxStr] = data.split(':');
        const pPage = adminGetPlayersPage(db, Number(pStr) || 1, 8);
        const p = pPage.players[Number(idxStr) || 0];
        if (!p) return;
        const itemId = String(wiz.draft.itemId);
        setWizard('store', 99, { itemId, telegramId: p.telegram_id, op: isGift ? 'gift' : 'playerZero' });
        reply(
          `CONFIRM ${isGift ? 'STORE GIFT' : 'PLAYER 0★ OVERRIDE'}\nPlayer: ${p.username} (${p.telegram_id})\nItem: ${itemId}`,
          withNav([[btn('✅ Confirm', 'st:ok')]], { back: 'st:m' }),
        );
        return;
      }
      if (data === 'st:ok' && wiz?.flow === 'store') {
        const op = String(wiz.draft.op);
        const itemId = String(wiz.draft.itemId);
        if (op === 'globalPrice') {
          const r = adminSetStorePrice(db, actor, { itemId, stars: Number(wiz.draft.stars) });
          clearWizard();
          reply(r.ok ? `Global price updated: ${itemId} = ${r.data!.stars}★` : `Failed: ${r.error}`, buildAdminMainMenu());
        } else if (op === 'playerZero') {
          const r = adminSetStorePrice(db, actor, { itemId, stars: 0, telegramId: String(wiz.draft.telegramId) });
          clearWizard();
          reply(r.ok ? `Player override set: ${itemId} = PRICELESS (0★)` : `Failed: ${r.error}`, buildAdminMainMenu());
        } else if (op === 'gift') {
          const r = adminGiftStoreItem(db, actor, { telegramId: String(wiz.draft.telegramId), itemId });
          clearWizard();
          reply(r.ok ? `Gifted ${itemId} to ${String(wiz.draft.telegramId)}!` : `Failed: ${r.error}`, buildAdminMainMenu());
        }
        return;
      }

      // ---- PACK CONFIG BUTTON PRESETS & EDITORS ----
      const renderPackConfigMenu = () => {
        const p = db.pack_config;
        const odds = computeNormalizedPackOdds(Object.values(db.global_cards), p);
        const modeLabel = odds.weightMode === 'percentage' ? 'Percentage (0.1%-100%)' : 'Relative (Normalized • Rec.)';
        const sampleCards = odds.cards.slice(0, 6).map(
          (c) => `• ${c.name.slice(0, 18)} (${c.rarity[0]}): w=${c.rawWeight} → ${c.overallPct}%`,
        );
        const warnText = odds.warnings.length > 0 ? `\n⚠️ ${odds.warnings[0]}` : '';
        reply(
          `PACK CONFIG\nPrice: ${p.packPrice} Cores · Holo: ${p.holoUnlockOddsPct}%\nWeight Mode: ${modeLabel}\nRarity %: C ${odds.rarityPct.COMMON}% (${odds.eligibleCounts.COMMON}) / R ${odds.rarityPct.RARE}% (${odds.eligibleCounts.RARE}) / M ${odds.rarityPct.MYTHIC}% (${odds.eligibleCounts.MYTHIC}) / S ${odds.rarityPct.SHADOW}% (${odds.eligibleCounts.SHADOW}) / L ${odds.rarityPct.LEGENDARY}% (${odds.eligibleCounts.LEGENDARY})${sampleCards.length ? `\n\nTop Pool Odds:\n${sampleCards.join('\n')}` : ''}${warnText}`,
          withNav(
            [
              [
                btn(`${odds.weightMode === 'relative' ? '✅ ' : ''}Mode: Relative`, 'pk:m:rel'),
                btn(`${odds.weightMode === 'percentage' ? '✅ ' : ''}Mode: % (0.1-100)`, 'pk:m:pct'),
              ],
              [btn('Price 25', 'pk:p:25'), btn('Price 40', 'pk:p:40'), btn('Price 60', 'pk:p:60')],
              [btn('Holo 15%', 'pk:h:15'), btn('Holo 30%', 'pk:h:30')],
              [btn('📊 Edit Rarity Pull %', 'pk:rw'), btn('🃏 Card Weight Overrides', 'pk:cw:1')],
              [btn('Standard Odds', 'pk:o:std'), btn('Mythic Festival', 'pk:o:fest')],
              [btn('🗑️ Reset Pack Defaults', 'pk:rst')],
            ],
            { back: 'menu:admin' },
          ),
        );
      };

      const renderRarityRatesEditor = (draftRw: Record<string, number>) => {
        const sum = Math.max(0, Object.values(draftRw).reduce((acc, v) => acc + Number(v || 0), 0));
        const pct = (r: string) => (sum > 0 ? ((Number(draftRw[r] || 0) / sum) * 100).toFixed(1) : '0.0');
        reply(
          [
            `EDIT RARITY PULL RATES (Raw Sum: ${sum})`,
            `Live Normalized % Preview (sum > 0 required):`,
            `• COMMON: ${draftRw.COMMON ?? 0} (${pct('COMMON')}%)`,
            `• RARE: ${draftRw.RARE ?? 0} (${pct('RARE')}%)`,
            `• MYTHIC: ${draftRw.MYTHIC ?? 0} (${pct('MYTHIC')}%)`,
            `• SHADOW: ${draftRw.SHADOW ?? 0} (${pct('SHADOW')}%)`,
            `• LEGENDARY: ${draftRw.LEGENDARY ?? 0} (${pct('LEGENDARY')}%)`,
            `Tap a rarity to edit, or reply "COMMON=45 RARE=30 ...":`,
          ].join('\n'),
          withNav(
            [
              [btn(`COMMON (${pct('COMMON')}%)`, 'pk:rws:COMMON'), btn(`RARE (${pct('RARE')}%)`, 'pk:rws:RARE')],
              [btn(`MYTHIC (${pct('MYTHIC')}%)`, 'pk:rws:MYTHIC'), btn(`SHADOW (${pct('SHADOW')}%)`, 'pk:rws:SHADOW')],
              [btn(`LEGENDARY (${pct('LEGENDARY')}%)`, 'pk:rws:LEGENDARY')],
              [btn('✅ Save Pull Rates', 'pk:rwok')],
            ],
            { back: 'menu:packconfig' },
          ),
        );
      };

      if (data === 'menu:packconfig') {
        clearWizard();
        renderPackConfigMenu();
        return;
      }
      if (data === 'pk:rw') {
        const rw = { ...db.pack_config.rarityWeights };
        setWizard('packconfig', 10, { rw });
        renderRarityRatesEditor(rw);
        return;
      }
      if (data.startsWith('pk:rws:') && wiz?.flow === 'packconfig') {
        const rar = data.slice('pk:rws:'.length);
        const rw = { ...((wiz.draft.rw as Record<string, number>) ?? db.pack_config.rarityWeights) };
        wiz.draft.selectedRarity = rar;
        wiz.step = 11;
        const sum = Math.max(0.001, Object.values(rw).reduce((acc, v) => acc + Number(v || 0), 0));
        const pct = ((Number(rw[rar] || 0) / sum) * 100).toFixed(1);
        reply(
          `ADJUST ${rar} PULL WEIGHT\nCurrent Weight: ${rw[rar] ?? 0} (Normalized: ${pct}%)\nTap +/- or send a number >= 0:`,
          withNav(
            [
              [btn('-10', `pk:rwa:${rar}:-10`), btn('-5', `pk:rwa:${rar}:-5`), btn('-1', `pk:rwa:${rar}:-1`)],
              [btn('+1', `pk:rwa:${rar}:1`), btn('+5', `pk:rwa:${rar}:5`), btn('+10', `pk:rwa:${rar}:10`)],
              [btn('↩ Rarity Overview', 'pk:rwv'), btn('✅ Save Pull Rates', 'pk:rwok')],
            ],
            { back: 'pk:rwv' },
          ),
        );
        return;
      }
      if (data === 'pk:rwv' && wiz?.flow === 'packconfig') {
        const rw = { ...((wiz.draft.rw as Record<string, number>) ?? db.pack_config.rarityWeights) };
        wiz.step = 10;
        renderRarityRatesEditor(rw);
        return;
      }
      if (data.startsWith('pk:rwa:') && wiz?.flow === 'packconfig') {
        const [, , rar, deltaStr] = data.split(':');
        const rw = { ...((wiz.draft.rw as Record<string, number>) ?? db.pack_config.rarityWeights) };
        rw[rar!] = Math.max(0, Number(((rw[rar!] ?? 0) + Number(deltaStr)).toFixed(2)));
        wiz.draft.rw = rw;
        const sum = Math.max(0.001, Object.values(rw).reduce((acc, v) => acc + Number(v || 0), 0));
        const pct = ((Number(rw[rar!] || 0) / sum) * 100).toFixed(1);
        reply(
          `ADJUST ${rar} PULL WEIGHT\nNew Weight: ${rw[rar!]} (Normalized: ${pct}%)\nSum: ${sum.toFixed(1)}`,
          withNav(
            [
              [btn('-10', `pk:rwa:${rar}:-10`), btn('-5', `pk:rwa:${rar}:-5`), btn('-1', `pk:rwa:${rar}:-1`)],
              [btn('+1', `pk:rwa:${rar}:1`), btn('+5', `pk:rwa:${rar}:5`), btn('+10', `pk:rwa:${rar}:10`)],
              [btn('↩ Rarity Overview', 'pk:rwv'), btn('✅ Save Pull Rates', 'pk:rwok')],
            ],
            { back: 'pk:rwv' },
          ),
        );
        return;
      }
      if (data === 'pk:rwok' && wiz?.flow === 'packconfig') {
        const rw = (wiz.draft.rw as Record<string, number>) ?? db.pack_config.rarityWeights;
        const res = adminUpdatePackConfig(db, actor, {
          rarityWeights: rw,
          normalizeRarityWeights: true,
          adminOverride: true,
        });
        clearWizard();
        reply(
          res.ok
            ? `Pull Rates Updated!\nOdds: ${JSON.stringify(res.data!.packConfig.rarityWeights)}${res.data?.warnings?.length ? `\n⚠️ ${res.data.warnings[0]}` : ''}`
            : `Pull Rates rejected: ${res.error}`,
          buildAdminMainMenu(),
        );
        return;
      }
      if (data.startsWith('pk:cw:')) {
        const pg = Math.max(1, Number(data.slice('pk:cw:'.length)) || 1);
        const odds = computeNormalizedPackOdds(Object.values(db.global_cards), db.pack_config);
        const pageRes = adminGetCardsPage(db, pg, 8);
        const lines = pageRes.cards.map((c, i) => {
          const ov = db.pack_config.cardWeightOverrides[c.id];
          const found = odds.cards.find((x) => x.id === c.id);
          return `${i + 1}. ${c.name} (${c.rarity[0]}) · w=${ov !== undefined ? `${ov} [OVR]` : c.packWeight} → ${found ? `${found.overallPct}%` : '0%'}`;
        });
        const rows = pageRes.cards.map((c, i) => [
          btn(`${c.name.slice(0, 18)} (w=${db.pack_config.cardWeightOverrides[c.id] ?? c.packWeight})`, `pk:cws:${pageRes.page}:${i}`),
        ]);
        reply(
          `PER-CARD PACK WEIGHT OVERRIDES (Page ${pageRes.page}/${pageRes.totalPages})\n${lines.join('\n')}`,
          withNav(rows, { back: 'menu:packconfig', page: pageRes.page, totalPages: pageRes.totalPages, pagePrefix: 'pk:cw:' }),
        );
        return;
      }
      if (data.startsWith('pk:cws:')) {
        const [, , pStr, iStr] = data.split(':');
        const pageRes = adminGetCardsPage(db, Number(pStr) || 1, 8);
        const card = pageRes.cards[Number(iStr) || 0];
        if (!card) return;
        const curOv = db.pack_config.cardWeightOverrides[card.id];
        setWizard('packconfig', 20, { cardId: card.id });
        reply(
          `CARD WEIGHT OVERRIDE · ${card.name}\nBase Weight: ${card.packWeight} · Override: ${curOv !== undefined ? curOv : 'None'}\nTap an override weight or reply with a number >= 0:`,
          withNav(
            [
              [btn('0 (Exclude)', 'pk:cwk:0'), btn('5', 'pk:cwk:5'), btn('10', 'pk:cwk:10')],
              [btn('25', 'pk:cwk:25'), btn('50', 'pk:cwk:50'), btn('Clear Override', 'pk:cwk:clear')],
            ],
            { back: 'pk:cw:1' },
          ),
        );
        return;
      }
      if (data.startsWith('pk:cwk:') && wiz?.flow === 'packconfig' && wiz.draft.cardId) {
        const cardId = String(wiz.draft.cardId);
        const raw = data.slice('pk:cwk:'.length);
        if (raw === 'clear') {
          delete db.pack_config.cardWeightOverrides[cardId];
          db.pack_config.updatedAt = new Date().toISOString();
          appendAdminAuditLog(db, {
            admin_id: actor.adminId,
            action: 'UPDATE_PACK_CONFIG',
            target: `cardWeightOverrides.${cardId}`,
            payload: { cleared: true },
            ip: actor.ip,
            result: 'SUCCESS',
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
          buildAdminMainMenu(),
        );
        return;
      }
      if (data === 'pk:rst') {
        reply(
          '⚠️ CONFIRM RESET PACK CONFIG\nRestore default pack price (40 Cores), relative weight mode, holo odds & rarity weights?',
          withNav([[btn('🗑️ Confirm Reset Pack Defaults', 'pk:rsk')]], { back: 'menu:packconfig' }),
        );
        return;
      }
      if (data === 'pk:rsk') {
        const res = adminUpdatePackConfig(db, actor, {
          packPrice: DEFAULT_PACK_CONFIG.packPrice,
          cardWeightMode: DEFAULT_PACK_CONFIG.cardWeightMode,
          holoUnlockOddsPct: DEFAULT_PACK_CONFIG.holoUnlockOddsPct,
          rarityWeights: { ...DEFAULT_PACK_CONFIG.rarityWeights },
        });
        reply(
          res.ok
            ? `Pack Config reset to defaults (logged)! Price: ${res.data!.packConfig.packPrice} Cores · Mode: ${res.data!.packConfig.cardWeightMode}`
            : `Reset failed: ${res.error}`,
          buildAdminMainMenu(),
        );
        return;
      }
      if (data.startsWith('pk:')) {
        const [, kind, val] = data.split(':');
        const patch: Record<string, unknown> =
          kind === 'p'
            ? { packPrice: Number(val) }
            : kind === 'h'
              ? { holoUnlockOddsPct: Number(val) }
              : kind === 'm'
                ? { cardWeightMode: val === 'pct' ? 'percentage' : 'relative' }
                : val === 'fest'
                  ? { rarityWeights: { COMMON: 30, RARE: 30, MYTHIC: 20, SHADOW: 10, LEGENDARY: 10 } }
                  : { rarityWeights: { COMMON: 45, RARE: 30, MYTHIC: 13, SHADOW: 7, LEGENDARY: 5 } };
        const res = adminUpdatePackConfig(db, actor, patch);
        const warnLine = res.ok && res.data?.warnings?.length ? `\n⚠️ ${res.data.warnings[0]}` : '';
        reply(
          res.ok
            ? `Pack Config Updated!\nPrice: ${res.data!.packConfig.packPrice} Cores · Mode: ${res.data!.packConfig.cardWeightMode ?? 'relative'} · Holo: ${res.data!.packConfig.holoUnlockOddsPct}%${warnLine}`
            : `Pack Config rejected: ${res.error}`,
          buildAdminMainMenu(),
        );
        return;
      }

      // ---- BULK DELETE ALL DOUBLE CONFIRMATION FLOWS (da:<entity>:<step>) ----
      if (data.startsWith('da:')) {
        const [, entity, step] = data.split(':');
        const labelMap: Record<string, { title: string; back: string; desc: string }> = {
          cards: {
            title: 'CARDS (Non-Starter Pool)',
            back: 'menu:cards:1',
            desc: 'Deletes all non-starter global cards, cleans shadow copies & weight overrides (starter cards preserved).',
          },
          effects: {
            title: 'CUSTOM EFFECTS',
            back: 'ef:p:1',
            desc: 'Deletes all custom effects and detaches them from cards (built-in seed effects preserved).',
          },
          skills: {
            title: 'ALL PASSIVE SKILLS',
            back: 'menu:skills:1',
            desc: 'Clears entire Skill Registry and un-equips/clears skill slots on all players.',
          },
          bots: {
            title: 'ARENA BOTS',
            back: 'bt:p:1',
            desc: 'Deletes all Arena Bots except 1 active fallback bot so 10s matchmaking never breaks.',
          },
          scenarios: {
            title: 'SCENARIOS',
            back: 'menu:scenario',
            desc: 'Deletes all custom Scenarios except the default active Scenario.',
          },
          store: {
            title: 'CUSTOM / OPTIONAL STORE ITEMS',
            back: 'st:m',
            desc: 'Deletes all custom Store items & hides optional extras (core Living Card Art subscription preserved).',
          },
        };
        const meta = entity ? labelMap[entity] : undefined;
        if (!meta) return;
        if (step === '1') {
          reply(
            `⚠️ DELETE ALL ${meta.title} (Step 1/2)\n${meta.desc}\n\nAll actions are logged in append-only Admin Audit Logs.`,
            withNav([[btn(`⚠️ Proceed (Step 1/2)`, `da:${entity}:2`)]], { back: meta.back }),
          );
          return;
        }
        if (step === '2') {
          const btns =
            entity === 'cards'
              ? [
                  [btn('💎 CONFIRM: Refund Cores & Soft-Delete Templates', `da:cards:cores`)],
                  [btn('🗑 CONFIRM SOFT-DELETE ALL CARDS', `da:cards:ok`)],
                ]
              : [[btn(`🗑 CONFIRM DELETE ALL ${entity.toUpperCase()}`, `da:${entity}:ok`)]];
          const extraNote =
            entity === 'cards'
              ? '\nNon-starter templates are soft-deleted (active battle / graveyard history preserved).'
              : '';
          reply(
            `🛑 FINAL CONFIRMATION (Step 2/2)\nProceed with bulk retirement of ${meta.title}?${extraNote} This cannot be undone.`,
            withNav(btns, { back: meta.back }),
          );
          return;
        }
        if (step === 'ok' || (entity === 'cards' && step === 'cores')) {
          clearWizard();
          let outText = 'Completed.';
          if (entity === 'cards') {
            const res = adminDeleteAllCards(db, actor, {
              confirm: true,
              mode: step === 'cores' ? 'convert_cores' : 'remove',
            });
            outText = res.ok
              ? `Deleted ${res.data!.deletedCards} non-starter cards (preserved ${res.data!.preservedStarterCount} starters, removed ${res.data!.removedInstances} copies, refunded ${res.data!.coresRefunded} Cores).`
              : `Bulk delete failed: ${res.error}`;
          } else if (entity === 'effects') {
            const res = adminDeleteAllEffects(db, actor, { confirm: true });
            outText = res.ok
              ? `Deleted ${res.data!.deletedEffects} custom effects (${res.data!.preservedBuiltinCount} built-ins kept, detached ${res.data!.detachedCards} cards).`
              : `Bulk delete failed: ${res.error}`;
          } else if (entity === 'skills') {
            const res = adminDeleteAllSkills(db, actor, { confirm: true });
            outText = res.ok
              ? `Deleted all ${res.data!.deletedSkills} skills (cleaned ${res.data!.cleanedPlayers} player profiles).`
              : `Bulk delete failed: ${res.error}`;
          } else if (entity === 'bots') {
            const res = adminDeleteAllBots(db, actor, { confirm: true });
            outText = res.ok
              ? `Deleted ${res.data!.deletedBots} bots (preserved fallback ${res.data!.preservedFallbackBotId ?? 'none'}).`
              : `Bulk delete failed: ${res.error}`;
          } else if (entity === 'scenarios') {
            const res = adminDeleteAllScenarios(db, actor, { confirm: true });
            outText = res.ok
              ? `Deleted ${res.data!.deletedScenarios} scenarios (preserved ${res.data!.preservedDefaultId ?? 'none'}).`
              : `Bulk delete failed: ${res.error}`;
          } else if (entity === 'store') {
            const res = adminDeleteAllStoreItems(db, actor, { confirm: true });
            outText = res.ok
              ? `Deleted ${res.data!.deletedCustomItems} custom store items (hid ${res.data!.hiddenOptionalBuiltins} optional built-ins).`
              : `Bulk delete failed: ${res.error}`;
          }
          reply(outText, buildAdminMainMenu());
          return;
        }
      }

      // ---- SCENARIOS LIST & TOGGLE ----
      if (data === 'menu:scenario') {
        const all = Object.values(db.scenarios);
        const lines = all.map(
          (sc, i) => `${i + 1}. ${sc.title} (Days ${sc.day_start}-${sc.day_end}) [${sc.active ? 'ACTIVE' : 'OFF'}]`,
        );
        const rows = all.map((sc, i) => [
          btn(`${sc.active ? '✅' : '🚫'} Toggle: ${sc.title.slice(0, 14)}`, `sc:t:${i}`),
          btn('🗑️ Delete', `sc:d:${i}`),
        ]);
        rows.push([btn('🗑 DELETE ALL Scenarios', 'da:scenarios:1')]);
        setWizard('scenario', 1, {});
        reply(
          `SCENARIOS\n${lines.join('\n') || 'None'}\n\nTap to toggle/delete or enter Title to create a Scenario:`,
          withNav(rows, { back: 'menu:admin' }),
        );
        return;
      }
      if (data.startsWith('sc:t:')) {
        const all = Object.values(db.scenarios);
        const sc = all[Number(data.slice('sc:t:'.length))];
        if (!sc) return;
        const res = adminToggleScenario(db, actor, sc.scenario_id, !sc.active);
        reply(res.ok ? `Scenario '${sc.title}' active=${res.data!.scenario.active}` : `Failed: ${res.error}`, buildAdminMainMenu());
        return;
      }
      if (data.startsWith('sc:d:')) {
        const all = Object.values(db.scenarios);
        const idx = Number(data.slice('sc:d:'.length));
        const sc = all[idx];
        if (!sc) return;
        reply(
          `⚠️ CONFIRM DELETE SCENARIO\n${sc.title} (${sc.scenario_id})`,
          withNav([[btn('🗑️ Confirm Delete Scenario', `sc:dk:${idx}`)]], { back: 'menu:scenario' }),
        );
        return;
      }
      if (data.startsWith('sc:dk:')) {
        const all = Object.values(db.scenarios);
        const sc = all[Number(data.slice('sc:dk:'.length))];
        if (!sc) return;
        const res = adminDeleteScenario(db, actor, sc.scenario_id);
        reply(res.ok ? `Scenario '${sc.title}' deleted.` : `Failed: ${res.error}`, buildAdminMainMenu());
        return;
      }

      // ---- ECONOMY, SEASON, AUDIT LOGS, ANTI-CHEAT, BATTLES, EFFECTS ----
      if (data === 'menu:economy') {
        reply(formatEconomyText(db), withNav([], { back: 'menu:admin', includeCancel: false }));
        return;
      }
      if (data === 'menu:season') {
        reply(
          formatSeasonText(db),
          withNav(
            [
              [btn('⚠️ Reset Season', 'season:prompt_reset'), btn('⚠️ Reset Leaderboard', 'season:prompt_lb')],
            ],
            { back: 'menu:admin', includeCancel: false },
          ),
        );
        return;
      }
      if (data === 'season:prompt_reset') {
        setWizard('season', 1, { action: 'reset_season' });
        reply('DESTRUCTIVE ACTION: Reply with exact phrase:\nCONFIRM RESET SEASON', withNav([], { back: 'menu:season' }));
        return;
      }
      if (data === 'season:prompt_lb') {
        setWizard('season', 1, { action: 'reset_leaderboard' });
        reply('DESTRUCTIVE ACTION: Reply with exact phrase:\nCONFIRM RESET LEADERBOARD', withNav([], { back: 'menu:season' }));
        return;
      }
      if (data.startsWith('au:p:')) {
        const pageNum = Math.max(1, Number(data.slice('au:p:'.length)) || 1);
        const view = formatAuditLogsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('au:f:')) {
        const [, , actionFilter, pageStr] = data.split(':');
        const view = formatAuditLogsPage(db, Number(pageStr) || 1, actionFilter);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('ac:p:')) {
        const view = formatAntiCheatLogsPage(db, Number(data.slice('ac:p:'.length)) || 1);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('ac:s:')) {
        const [, , sev, pageStr] = data.split(':');
        const view = formatAntiCheatLogsPage(db, Number(pageStr) || 1, sev);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('ba:p:')) {
        const view = formatActiveBattlesPage(db, Number(data.slice('ba:p:'.length)) || 1);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('ba:i:')) {
        const [, , pStr, idxStr] = data.split(':');
        const res = adminListActiveBattles(db, Number(pStr) || 1, 8);
        const b = res.battles[Number(idxStr) || 0];
        if (!b) return;
        setWizard('gamestats', 99, { forceEndBattleId: b.battle_id });
        reply(
          `⚠️ FORCE-END STUCK BATTLE\nID: ${b.battle_id}\nMode: ${b.mode} · Turn: ${b.turn}\nPlayers: ${b.usernames.join(' vs ')}`,
          withNav([[btn('🛑 Confirm Force-End', 'ba:ok')]], { back: 'ba:p:1' }),
        );
        return;
      }
      if (data === 'ba:ok' && wiz?.draft.forceEndBattleId) {
        const bid = String(wiz.draft.forceEndBattleId);
        const res = adminForceEndBattle(db, actor, bid);
        clearWizard();
        reply(
          res.ok ? `Battle '${bid}' force-ended. Notified ${res.data!.notifiedPlayers} player(s).` : `Failed: ${res.error}`,
          formatActiveBattlesPage(db, 1).replyMarkup,
        );
        return;
      }
      if (data.startsWith('ef:p:')) {
        const view = formatEffectsPage(db, Number(data.slice('ef:p:'.length)) || 1);
        reply(view.text, view.replyMarkup);
        return;
      }
      if (data.startsWith('ef:i:')) {
        const [, , pStr, idxStr] = data.split(':');
        const res = adminGetEffectsPage(db, Number(pStr) || 1, 8);
        const e = res.effects[Number(idxStr) || 0];
        if (!e) return;
        setWizard('createeffect', 90, { effectId: e.effect_id, enabled: e.enabled, usedCount: e.usedCount });
        reply(
          [
            `EFFECT DETAIL · ${e.name}`,
            `ID: ${e.effect_id}`,
            `Phase: ${e.trigger_phase} · Target: ${e.target}`,
            `Params: ${JSON.stringify(e.params)}`,
            `Description: ${e.description_template}`,
            `Used by cards: ${e.usedCount} · Enabled: ${e.enabled ? 'YES' : 'NO'}`,
          ].join('\n'),
          withNav(
            [
              [btn(e.enabled ? '🚫 Disable Effect' : '✅ Enable Effect', 'ef:tg'), btn('🗑️ Delete Effect', 'ef:dl')],
            ],
            { back: 'ef:p:1' },
          ),
        );
        return;
      }
      if (data === 'ef:tg' && wiz?.draft.effectId) {
        const eid = String(wiz.draft.effectId);
        const res = adminEditEffect(db, actor, eid, { enabled: !Boolean(wiz.draft.enabled) });
        clearWizard();
        reply(res.ok ? `Effect '${eid}' enabled=${res.data!.effect.enabled}` : `Failed: ${res.error}`, formatEffectsPage(db, 1).replyMarkup);
        return;
      }
      if (data === 'ef:dl' && wiz?.draft.effectId) {
        const eid = String(wiz.draft.effectId);
        const usedCount = Number(wiz.draft.usedCount ?? 0);
        if (usedCount > 0) {
          reply(
            `⚠️ EFFECT IN USE\nEffect '${eid}' is attached to ${usedCount} card(s).\nChoose how to handle referencing cards:`,
            withNav(
              [
                [btn('🔁 Reassign to Another Effect', 'ef:ra:1')],
                [btn('🧹 Remove From All & Delete', 'ef:rm')],
              ],
              { back: 'ef:p:1' },
            ),
          );
        } else {
          reply(
            `⚠️ CONFIRM DELETE EFFECT\nEffect ID: ${eid}`,
            withNav([[btn('🗑️ Confirm Delete', 'ef:rm')]], { back: 'ef:p:1' }),
          );
        }
        return;
      }
      if (data.startsWith('ef:ra:') && wiz?.draft.effectId) {
        const pageNum = Math.max(1, Number(data.slice('ef:ra:'.length)) || 1);
        const curId = String(wiz.draft.effectId);
        const res = adminGetEffectsPage(db, pageNum, 8);
        const rows = res.effects
          .filter((e) => e.effect_id !== curId)
          .map((e, i) => [btn(`→ ${e.name.slice(0, 22)}`, `ef:rp:${pageNum}:${i}`)]);
        reply('Select replacement effect to reassign cards to:', withNav(rows, { back: 'ef:dl', page: res.page, totalPages: res.totalPages, pagePrefix: 'ef:ra:' }));
        return;
      }
      if (data.startsWith('ef:rp:') && wiz?.draft.effectId) {
        const [, , pStr, idxStr] = data.split(':');
        const curId = String(wiz.draft.effectId);
        const resPage = adminGetEffectsPage(db, Number(pStr) || 1, 8);
        const candidates = resPage.effects.filter((e) => e.effect_id !== curId);
        const nextEff = candidates[Number(idxStr) || 0];
        if (!nextEff) return;
        const out = adminDeleteEffect(db, actor, curId, { mode: 'reassign', reassignEffectId: nextEff.effect_id });
        clearWizard();
        reply(
          out.ok
            ? `Effect '${curId}' deleted. Reassigned ${out.data!.affectedCards ?? 0} card(s) to '${nextEff.name}'.`
            : `Delete failed: ${out.error}`,
          formatEffectsPage(db, 1).replyMarkup,
        );
        return;
      }
      if (data === 'ef:rm' && wiz?.draft.effectId) {
        const curId = String(wiz.draft.effectId);
        const out = adminDeleteEffect(db, actor, curId, { mode: 'remove', force: true });
        clearWizard();
        reply(
          out.ok
            ? `Effect '${curId}' deleted (${out.data!.affectedCards ?? 0} card(s) cleared).`
            : `Delete failed: ${out.error}`,
          formatEffectsPage(db, 1).replyMarkup,
        );
        return;
      }
      if (data === 'menu:createeffect') {
        const rows: TelegramInlineButton[][] = [];
        for (let i = 0; i < EFFECT_TEMPLATES.length; i += 2) {
          const row: TelegramInlineButton[] = [];
          row.push(btn(`Clone: ${EFFECT_TEMPLATES[i]!.name}`, `tpl:${EFFECT_TEMPLATES[i]!.key}`));
          if (EFFECT_TEMPLATES[i + 1]) {
            row.push(btn(`Clone: ${EFFECT_TEMPLATES[i + 1]!.name}`, `tpl:${EFFECT_TEMPLATES[i + 1]!.key}`));
          }
          rows.push(row);
        }
        setWizard('createeffect', 1, {});
        reply(
          'CREATE EFFECT (Step 1/4) · Enter Effect Name (2–48 chars) to launch button-driven wizard, OR tap a template to clone:',
          withNav(rows, { back: 'ef:p:1' }),
        );
        return;
      }
      if (data.startsWith('ew:ph:') && wiz?.flow === 'createeffect') {
        const phase = data.slice('ew:ph:'.length);
        wiz.draft.trigger_phase = phase;
        wiz.step = 3;
        reply(
          `CREATE EFFECT (Step 3/4) · Phase: ${phase}\nChoose Target:`,
          withNav(
            [
              [btn('⚔️ SELF_WARRIOR', 'ew:tg:SELF_WARRIOR'), btn('🛡️ SELF_SENTINEL', 'ew:tg:SELF_SENTINEL')],
              [btn('✨ SELF_MAGE', 'ew:tg:SELF_MAGE'), btn('🎯 ENEMY', 'ew:tg:ENEMY')],
              [btn('🔄 BOTH', 'ew:tg:BOTH')],
            ],
            { back: 'menu:createeffect' },
          ),
        );
        return;
      }
      if (data.startsWith('ew:tg:') && wiz?.flow === 'createeffect') {
        const target = data.slice('ew:tg:'.length);
        wiz.draft.target = target;
        wiz.step = 4;
        reply(
          `CREATE EFFECT (Step 4/4) · Target: ${target}\nChoose a separate Player HP (Vessel) / Card HP (per card) / ATK / DEF modifier (or Custom Value with Admin Override):`,
          withNav(
            [
              [btn('🫀 Player HP (Vessel) +2', 'ew:pm:coreHeal:2'), btn('🫀 Player HP (Vessel) -2', 'ew:pm:playerHpDamage:2')],
              [btn('💚 Card HP (per card) +2', 'ew:pm:cardHeal:2'), btn('💔 Card HP (per card) -2', 'ew:pm:cardDamage:2')],
              [btn('⚔️ ATK Buff +2', 'ew:pm:atkBoost:2'), btn('⬇️ ATK Reduce -2', 'ew:pm:atkReduce:2')],
              [btn('🛡️ DEF Buff +2', 'ew:pm:defBoost:2'), btn('⬇️ DEF Reduce -2', 'ew:pm:defReduce:2')],
              [btn('🛡️ Shield +2', 'ew:pm:shield:2'), btn('🩸 Drain ATK +1', 'ew:pm:hpDrain:1')],
              [btn('⚡ Pierce 50%', 'ew:pm:piercePct:50'), btn('🧲 Steal DEF 2', 'ew:pm:stealDef:2')],
              [btn('💀 Shard +1', 'ew:pm:onDeathAtkShard:1'), btn('✏️ Custom Player HP #', 'ew:cu:coreHeal')],
              [btn('✏️ Custom Card HP #', 'ew:cu:cardHeal'), btn('✏️ Custom ATK/DEF #', 'ew:cu:atkBoost')],
            ],
            { back: 'menu:createeffect' },
          ),
        );
        return;
      }
      if (data.startsWith('ew:cu:') && wiz?.flow === 'createeffect') {
        const key = data.slice('ew:cu:'.length);
        const labels: Record<string, string> = {
          coreHeal: 'Player HP (Vessel) Heal',
          playerHpDamage: 'Player HP (Vessel) Damage',
          cardHeal: 'Card HP (per card) Heal',
          cardDamage: 'Card HP (per card) Damage',
          atkBoost: 'ATK Buff',
          defBoost: 'DEF Buff',
        };
        wiz.draft.customParamKey = key;
        wiz.step = 41;
        reply(
          `CREATE EFFECT · Enter a SINGLE integer >= 1 for ${labels[key] ?? key} (Admin Override — no caps):`,
          withNav([], { back: 'menu:createeffect' }),
        );
        return;
      }
      if (data.startsWith('ew:pm:') && wiz?.flow === 'createeffect') {
        const [, , pKey, pValStr] = data.split(':');
        const val = Number(pValStr);
        if (!pKey || !Number.isFinite(val)) return;
        const params = { [pKey]: val };
        wiz.draft.params = params;
        wiz.draft.adminOverride = true;
        wiz.draft.description_template =
          wiz.draft.description_template ?? `${String(wiz.draft.name ?? 'Custom Effect')}: ${pKey} ${val}`;
        wiz.step = 5;
        reply(
          [
            `CREATE EFFECT · CONFIRMATION SUMMARY`,
            `Name: ${String(wiz.draft.name ?? 'Unnamed')}`,
            `Phase: ${String(wiz.draft.trigger_phase ?? 'PHASE_1_AUTO_CLASH')}`,
            `Target: ${String(wiz.draft.target ?? 'SELF_WARRIOR')}`,
            `Params: ${JSON.stringify(params)}`,
            `Description: ${String(wiz.draft.description_template)}`,
          ].join('\n'),
          withNav([[btn('✅ Confirm Create Effect', 'ew:ok')]], { back: 'menu:createeffect' }),
        );
        return;
      }
      if (data === 'ew:ok' && wiz?.flow === 'createeffect') {
        const res = adminCreateEffect(db, actor, {
          name: wiz.draft.name,
          description_template: wiz.draft.description_template,
          trigger_phase: wiz.draft.trigger_phase,
          target: wiz.draft.target,
          params: wiz.draft.params,
          adminOverride: wiz.draft.adminOverride ?? true,
        });
        clearWizard();
        reply(
          res.ok
            ? `Effect Registered!\nID: ${res.data!.effect.effect_id}\nName: ${res.data!.effect.name}\nTotal Effects: ${res.data!.totalEffects}`
            : `Effect rejected: ${res.error}`,
          formatEffectsPage(db, 1).replyMarkup,
        );
        return;
      }
      if (data.startsWith('tpl:')) {
        const key = data.slice(4);
        const res = adminCreateEffect(db, actor, { templateKey: key });
        clearWizard();
        if (!res.ok) {
          reply(`Effect creation rejected: ${res.error}`);
        } else {
          reply(
            `Effect Registered!\nID: ${res.data!.effect.effect_id}\nName: ${res.data!.effect.name}\nPhase: ${res.data!.effect.trigger_phase}\nTotal Effects: ${res.data!.totalEffects}`,
            buildAdminMainMenu(),
          );
        }
        return;
      }
    }

    // =========================================================================
    // 2. SLASH COMMANDS (FULL BACKWARD COMPATIBILITY + POWER CLI)
    // =========================================================================
    if (trimmed.startsWith('/')) {
      const [rawCmd, ...restTokens] = trimmed.split(/\s+/);
      const cmd = (rawCmd ?? '').split('@')[0]!.toLowerCase();
      const restStr = trimmed.slice(rawCmd!.length).trim();

      if (cmd === '/cancel') {
        clearWizard();
        reply('Cancelled active operation.', buildAdminMainMenu());
        return;
      }

      if (cmd === '/admin' || cmd === '/start') {
        clearWizard();
        reply(formatSummaryText(db), buildAdminMainMenu());
        return;
      }

      if (cmd === '/help' || cmd === '/adminhelp') {
        clearWizard();
        reply(formatAdminHelpText(), buildAdminMainMenu());
        return;
      }

      if (cmd === '/players') {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const view = formatPlayersPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }

      if (cmd === '/bots') {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const view = formatBotsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }

      if (cmd === '/audit' || cmd === '/logs') {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const view = formatAuditLogsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }

      if (cmd === '/cards') {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const view = formatCardsPage(db, pageNum);
        reply(view.text, view.replyMarkup);
        return;
      }

      if (cmd === '/stats') {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminUpdateGameConfig(db, actor, jsonPayload);
          reply(
            res.ok
              ? `Global Stats Updated!\n${formatGlobalStatsText(db)}`
              : `Stats update rejected: ${res.error}`,
            buildGlobalStatsMenu(db),
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens);
        if (Object.keys(kvs).length > 0) {
          const patch: Record<string, unknown> = {};
          const numericKeys = new Set(GAME_STAT_FIELDS.map((f) => String(f.key)));
          const boolKeys = new Set(GAME_BOOL_RULES.map((b) => String(b.key)));
          const enumKeys = new Set(GAME_ENUM_RULES.map((e) => String(e.key)));
          const flagPatch: Record<string, boolean> = {};
          for (const [k, rawVal] of Object.entries(kvs)) {
            if (numericKeys.has(k)) {
              patch[k] = Number(rawVal);
            } else if (boolKeys.has(k)) {
              patch[k] = ['1', 'true', 'yes', 'on'].includes(rawVal.toLowerCase());
            } else if (enumKeys.has(k)) {
              patch[k] = rawVal.toUpperCase();
            } else if (k.startsWith('flag_') || (FEATURE_FLAG_KEYS as string[]).includes(k)) {
              const fk = k.startsWith('flag_') ? k.slice('flag_'.length) : k;
              if ((FEATURE_FLAG_KEYS as string[]).includes(fk)) {
                flagPatch[fk] = ['1', 'true', 'yes', 'on'].includes(rawVal.toLowerCase());
              }
            }
          }
          if (Object.keys(flagPatch).length > 0) {
            patch.featureFlags = {
              ...(resolveMergedGameConfig(db).featureFlags ?? DEFAULT_FEATURE_FLAGS),
              ...flagPatch,
            };
          }
          const res = adminUpdateGameConfig(db, actor, patch);
          reply(
            res.ok
              ? `Global Stats Updated!\n${formatGlobalStatsText(db)}`
              : `Stats update rejected: ${res.error}`,
            buildGlobalStatsMenu(db),
          );
          return;
        }
        reply(formatGlobalStatsText(db), buildGlobalStatsMenu(db));
        return;
      }

      if (cmd === '/economy') {
        reply(formatEconomyText(db), buildAdminMainMenu());
        return;
      }

      if (cmd === '/report') {
        const target = restTokens[0]?.trim() || 'season';
        if (target.toLowerCase() === 'economy') {
          reply(formatEconomyText(db));
          return;
        }
        if (target.toLowerCase() === 'season') {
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
            `Rank: ${pr.player.rank} (${pr.player.rp} RP) · W/L: ${pr.player.wins}/${pr.player.losses} · Streak: ${pr.player.streak}`,
            `Cores: ${pr.player.cores} · Ascension: ${pr.player.ascension_status}`,
            `Banned: ${pr.player.banned ? `YES (${pr.player.ban_reason})` : 'NO'} · Flagged: ${pr.player.flagged_review ? pr.player.flag_reason : 'NO'}`,
            `Cards: ${pr.cardsCount} · Shadow Cards: ${pr.shadowCardsCount} · Battles: ${pr.battles.length}`,
            `Ledger Entries: ${pr.ledgerCount} · Drift: ${pr.ledgerDrift.hasDrift ? 'YES' : 'CLEAN'} · Anomalies: ${pr.anomalies.length}`,
          ].join('\n'),
        );
        return;
      }

      if (cmd === '/createeffect') {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminCreateEffect(db, actor, jsonPayload);
          reply(
            res.ok
              ? `Effect Created: ${res.data!.effect.effect_id} (${res.data!.effect.name})`
              : `Effect rejected: ${res.error}`,
          );
          return;
        }
        if (restTokens[0] && restTokens[0].startsWith('template=')) {
          const key = restTokens[0].slice('template='.length);
          const res = adminCreateEffect(db, actor, { templateKey: key });
          reply(
            res.ok
              ? `Effect Cloned: ${res.data!.effect.effect_id} (${res.data!.effect.name})`
              : `Effect rejected: ${res.error}`,
          );
          return;
        }
        setWizard('createeffect', 1, {});
        const rows: TelegramInlineButton[][] = EFFECT_TEMPLATES.slice(0, 6).map((t) => [
          btn(`Clone: ${t.name}`, `tpl:${t.key}`),
        ]);
        reply(
          'CREATE EFFECT (Step 1/4) · Enter custom Effect Name (or tap a safe template to clone):',
          { inline_keyboard: rows },
        );
        return;
      }

      if (cmd === '/createcard') {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminCreateCard(db, actor, jsonPayload);
          reply(
            res.ok
              ? `Card Registered: ${res.data!.card.id} (${res.data!.card.name}) · Global Pool: ${res.data!.totalCards}`
              : `Card creation rejected: ${res.error}`,
          );
          return;
        }
        setWizard('createcard', 1, {});
        reply('CREATE CARD (Step 1/8) · Enter the new card Name (2–48 chars):');
        return;
      }

      if (cmd === '/editcard') {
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
            res.ok
              ? `Updated card '${res.data!.card.id}' (${res.data!.card.name} ATK ${res.data!.card.atk} DEF ${res.data!.card.def} HP ${res.data!.card.hp ?? ''})`
              : `Edit rejected: ${res.error}`,
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens.slice(1));
        if (Object.keys(kvs).length > 0) {
          const patch: Record<string, unknown> = {};
          if (kvs.name) patch.name = kvs.name;
          if (kvs.class) patch.classType = kvs.class.toUpperCase();
          if (kvs.rarity) patch.rarity = kvs.rarity.toUpperCase();
          if (kvs.stars) patch.starTier = Number(kvs.stars);
          if (kvs.atk) patch.atk = Number(kvs.atk);
          if (kvs.def) patch.def = Number(kvs.def);
          if (kvs.hp) patch.hp = Number(kvs.hp);
          if (kvs.effectId !== undefined) patch.effectId = kvs.effectId === 'none' ? undefined : kvs.effectId;
          if (kvs.motif) patch.artMotifKey = kvs.motif;
          if (kvs.color) patch.visualColor = kvs.color;
          if (kvs.weight !== undefined) patch.packWeight = Number(kvs.weight);
          if (kvs.supply !== undefined || kvs.maxSupply !== undefined) {
            const rawSup = kvs.supply ?? kvs.maxSupply;
            patch.maxSupply = rawSup === 'unlimited' || rawSup === 'null' ? null : Number(rawSup);
          }
          if (kvs.existing !== undefined || kvs.existingCount !== undefined) {
            patch.existingCount = Number(kvs.existing ?? kvs.existingCount);
          }
          if (kvs.cap) patch.maxUpgradeCap = Number(kvs.cap);
          if (kvs.burn) patch.burnValue = Number(kvs.burn);
          if (kvs.penalty) patch.mythicPenalty = kvs.penalty;
          if (kvs.active !== undefined) patch.active = kvs.active === 'true';
          const res = adminEditCard(db, actor, cardId, patch);
          reply(
            res.ok
              ? `Updated card '${res.data!.card.id}' (${res.data!.card.rarity} ${res.data!.card.starTier}★ ATK ${res.data!.card.atk} DEF ${res.data!.card.def} HP ${res.data!.card.hp ?? ''})`
              : `Edit rejected: ${res.error}`,
          );
          return;
        }
        setWizard('editcard', 0, { cardId });
        const detail = formatCardDetail(db, cardId);
        reply(detail.text, detail.replyMarkup);
        return;
      }

      if (cmd === '/packconfig') {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminUpdatePackConfig(db, actor, jsonPayload);
          const warnLine = res.ok && res.data?.warnings?.length ? `\n⚠️ ${res.data.warnings.join(' | ')}` : '';
          reply(
            res.ok
              ? `Pack Config updated (${res.data!.packConfig.cardWeightMode ?? 'relative'}): Price ${res.data!.packConfig.packPrice} Cores · Odds ${JSON.stringify(res.data!.packConfig.rarityWeights)}${warnLine}`
              : `Pack Config rejected: ${res.error}`,
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens);
        if (Object.keys(kvs).length > 0) {
          const rw = { ...db.pack_config.rarityWeights };
          if (kvs.COMMON !== undefined) rw.COMMON = Number(kvs.COMMON);
          if (kvs.RARE !== undefined) rw.RARE = Number(kvs.RARE);
          if (kvs.MYTHIC !== undefined) rw.MYTHIC = Number(kvs.MYTHIC);
          if (kvs.SHADOW !== undefined) rw.SHADOW = Number(kvs.SHADOW);
          if (kvs.LEGENDARY !== undefined) rw.LEGENDARY = Number(kvs.LEGENDARY);
          const overrides: Record<string, number> = {};
          if (kvs.cardId && kvs.weight !== undefined) overrides[kvs.cardId] = Number(kvs.weight);
          const res = adminUpdatePackConfig(db, actor, {
            ...(kvs.price ? { packPrice: Number(kvs.price) } : {}),
            ...(kvs.holo ? { holoUnlockOddsPct: Number(kvs.holo) } : {}),
            ...(kvs.mode ? { cardWeightMode: kvs.mode === 'percentage' || kvs.mode === 'pct' ? 'percentage' : 'relative' } : {}),
            ...(kvs.adminOverride === 'true' ? { adminOverride: true } : {}),
            rarityWeights: rw,
            ...(Object.keys(overrides).length > 0 ? { cardWeightOverrides: overrides } : {}),
          });
          const warnLine = res.ok && res.data?.warnings?.length ? `\n⚠️ ${res.data.warnings.join(' | ')}` : '';
          reply(
            res.ok
              ? `Pack Config updated (${res.data!.packConfig.cardWeightMode ?? 'relative'}): Price ${res.data!.packConfig.packPrice} Cores · Odds ${JSON.stringify(res.data!.packConfig.rarityWeights)}${warnLine}`
              : `Pack Config rejected: ${res.error}`,
          );
          return;
        }
        const p = db.pack_config;
        const odds = computeNormalizedPackOdds(Object.values(db.global_cards), p);
        reply(
          `PACK CONFIG\nPrice: ${p.packPrice} Cores · Cards/Pack: ${p.cardsPerPack} · Mode: ${odds.weightMode}\nNormalized Rarity %: ${JSON.stringify(odds.rarityPct)}\nWarnings: ${odds.warnings.join('; ') || 'None'}`,
          buildAdminMainMenu(),
        );
        return;
      }

      if (cmd === '/scenario') {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminUpsertScenario(db, actor, jsonPayload);
          reply(
            res.ok
              ? `Scenario Saved: ${res.data!.scenario.scenario_id} (${res.data!.scenario.title})`
              : `Scenario rejected: ${res.error}`,
          );
          return;
        }
        if (restTokens[0] === 'toggle' && restTokens[1]) {
          const on = restTokens[2] !== 'off' && restTokens[2] !== 'false';
          const res = adminToggleScenario(db, actor, restTokens[1], on);
          reply(res.ok ? `Scenario '${restTokens[1]}' active=${on}` : `Toggle failed: ${res.error}`);
          return;
        }
        if (restTokens[0] === 'list' || restTokens.length === 0) {
          const list = Object.values(db.scenarios).map(
            (s) => `• ${s.scenario_id}: ${s.title} (Days ${s.day_start}-${s.day_end}) [${s.active ? 'ACTIVE' : 'OFF'}] — ${s.hidden_rule_text}`,
          );
          reply(`SCENARIOS\n${list.join('\n') || 'None'}`, buildAdminMainMenu());
          return;
        }
        setWizard('scenario', 1, {});
        reply('CREATE SCENARIO (Step 1/4) · Enter Scenario Title (3–64 chars):');
        return;
      }

      if (cmd === '/gift') {
        const targetTg = restTokens[0];
        if (!targetTg) {
          const view = formatPlayersPage(db, 1);
          reply(`Select a player to Gift:\n${view.text}`, view.replyMarkup);
          return;
        }
        const kvs = parseInlineKeyValues(restTokens.slice(1));
        if (Object.keys(kvs).length === 0) {
          setWizard('gift', 1, { telegramId: targetTg });
          reply(
            `GIFT TO ${targetTg} · Send items as key=value (e.g. cores=100 rp=50 card=<id> shadow=<id>):`,
          );
          return;
        }
        const res = adminGiftPlayer(db, actor, {
          telegramId: targetTg,
          cores: kvs.cores ? Number(kvs.cores) : undefined,
          rp: kvs.rp ? Number(kvs.rp) : undefined,
          cardId: kvs.card ?? kvs.cardId,
          shadowCardId: kvs.shadow ?? kvs.shadowCardId,
          reason: kvs.reason,
        });
        reply(
          res.ok
            ? `Gift delivered to ${targetTg}: ${JSON.stringify(res.data!.granted)}`
            : `Gift rejected: ${res.error}`,
        );
        return;
      }

      if (cmd === '/ban') {
        const targetTg = restTokens[0];
        if (!targetTg) {
          const view = formatPlayersPage(db, 1);
          reply(`Select a player from Players menu:\n${view.text}`, view.replyMarkup);
          return;
        }
        const reason = restTokens.slice(1).join(' ').trim() || 'Admin policy violation';
        setWizard('ban', 1, { telegramId: targetTg, reason });
        reply(
          `BAN CONFIRMATION REQUIRED\nTarget: ${targetTg}\nReason: ${reason}\nReply with exact phrase:\nCONFIRM BAN ${targetTg}`,
        );
        return;
      }

      if (cmd === '/unban') {
        const targetTg = restTokens[0];
        if (!targetTg) {
          reply('Usage: /unban <telegram_id>');
          return;
        }
        const res = adminUnbanPlayer(db, actor, targetTg);
        reply(res.ok ? `Player ${targetTg} unbanned.` : `Unban failed: ${res.error}`);
        return;
      }

      if (cmd === '/ascend') {
        const targetTg = restTokens[0];
        if (!targetTg) {
          reply('Usage: /ascend <telegram_id> [Watchers|Lords|Sovereigns|Supreme]');
          return;
        }
        const divineRank = restTokens[1] || 'Watchers';
        setWizard('ascend', 1, { telegramId: targetTg, divineRank });
        reply(
          `ASCENSION CONFIRMATION REQUIRED\nPromote ${targetTg} to Ascended God (${divineRank}, bypassing Day 90/Top 50).\nReply with exact phrase:\nCONFIRM ASCEND ${targetTg}`,
        );
        return;
      }

      if (cmd === '/season') {
        const sub = restTokens[0]?.toLowerCase();
        if (sub === 'reset') {
          setWizard('season', 1, { action: 'reset_season' });
          reply('SEASON RESET CONFIRMATION REQUIRED\nReply with exact phrase:\nCONFIRM RESET SEASON');
          return;
        }
        if (sub === 'reset_leaderboard') {
          setWizard('season', 1, { action: 'reset_leaderboard' });
          reply(
            'LEADERBOARD RESET CONFIRMATION REQUIRED\nReply with exact phrase:\nCONFIRM RESET LEADERBOARD',
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens);
        if (kvs.day || kvs.days) {
          const res = adminUpdateSeason(db, actor, {
            ...(kvs.day ? { seasonDay: Number(kvs.day) } : {}),
            ...(kvs.days ? { seasonTotalDays: Number(kvs.days) } : {}),
          });
          reply(
            res.ok
              ? `Season updated: Day ${res.data!.season.season_day}/${res.data!.season.season_total_days}`
              : `Season update rejected: ${res.error}`,
          );
          return;
        }
        reply(formatSeasonText(db));
        return;
      }

      if (cmd === '/giftstore' || cmd === '/giftitem') {
        const targetTg = restTokens[0];
        const itemId = restTokens[1] || 'living-card-art';
        const freeOfferOnly = restTokens.includes('free');
        if (!targetTg) {
          reply('Usage: /giftitem <telegram_id> <item_id> [free]');
          return;
        }
        const res = adminGiftStoreItem(db, actor, {
          telegramId: targetTg,
          itemId,
          freeOfferOnly,
        });
        reply(
          res.ok
            ? `Store gift applied for ${targetTg}: ${res.data!.itemId} (${res.data!.unlockedDirectly ? 'GIFTED & unlocked' : 'FREE FOR YOU in Store'})`
            : `Store gift rejected: ${res.error}`,
        );
        return;
      }

      if (cmd === '/livingart') {
        const targetTg = restTokens[0];
        const freeOfferOnly = restTokens.includes('free');
        if (!targetTg) {
          reply('Usage: /livingart <telegram_id> [free]');
          return;
        }
        const res = adminGiftStoreItem(db, actor, {
          telegramId: targetTg,
          itemId: 'living-card-art',
          freeOfferOnly,
        });
        reply(
          res.ok
            ? `Living Card Art ${res.data!.unlockedDirectly ? 'unlocked directly' : 'set FREE FOR YOU'} for ${targetTg}.`
            : `Living Art grant failed: ${res.error}`,
        );
        return;
      }

      if (cmd === '/setstarprice' || cmd === '/setprice') {
        const itemId = restTokens[0];
        const rawPrice = restTokens[1]?.toLowerCase();
        const stars =
          rawPrice === 'free' || rawPrice === 'priceless'
            ? 0
            : restTokens[1] !== undefined
              ? Number(restTokens[1])
              : NaN;
        const targetTg = restTokens[2];
        if (!itemId || !Number.isFinite(stars)) {
          reply('Usage: /setprice <item_id> <stars|free|priceless> [telegram_id]');
          return;
        }
        const res = adminSetStorePrice(db, actor, {
          itemId,
          stars,
          ...(targetTg ? { telegramId: targetTg } : {}),
        });
        reply(
          res.ok
            ? `Store price updated (${res.data!.scope}): ${res.data!.itemId} = ${res.data!.stars === 0 ? 'PRICELESS (0★)' : `${res.data!.stars} Stars`}${res.data!.telegramId ? ` for ${res.data!.telegramId}` : ''}`
            : `Store price rejected: ${res.error}`,
        );
        return;
      }

      if (cmd === '/resetdb') {
        setWizard('resetdb', 1, {});
        reply(
          `WARNING · FULL DATABASE RESET (Step 1/2)\nThis backs up the database, preserves append-only admin audit logs, and wipes all players/cards/battles.\nReply with exact phrase:\nCONFIRM FULL DB RESET`,
        );
        return;
      }

      reply(`Unknown admin command '${cmd}'. Use /admin for menu.`, buildAdminMainMenu());
      return;
    }

    // =========================================================================
    // 3. GUIDED TEXT WIZARD CONTINUATION (BOTH TEXT & NUMERIC INPUT STEPS)
    // =========================================================================
    const wiz = db.bot_sessions[sessionKey];
    if (!wiz) {
      reply('Use /admin to open the Admin Console.', buildAdminMainMenu());
      return;
    }

    if (wiz.flow === 'store' && wiz.step === 10 && wiz.draft.op === 'createItem') {
      const [rawTitle, rawSub, rawStars] = trimmed.split('|').map((s) => s.trim());
      const res = adminUpsertStoreItem(db, actor, {
        title: rawTitle ?? trimmed,
        subtitle: rawSub || 'Limited Vault unlock.',
        defaultStars: Number(rawStars ?? 100),
      });
      clearWizard();
      reply(
        res.ok
          ? `Store Item Added: ${res.data!.item.title} (${res.data!.item.defaultStars}★)`
          : `Failed: ${res.error}`,
        buildAdminMainMenu(),
      );
      return;
    }

    if (wiz.flow === 'createeffect') {
      if (wiz.step === 1) {
        wiz.draft.name = trimmed;
        wiz.step = 2;
        reply(
          `CREATE EFFECT (Step 2/4) · Name: ${trimmed}\nChoose Trigger Phase:`,
          withNav(
            [
              [btn('⚔️ Phase 1 Clash', 'ew:ph:PHASE_1_AUTO_CLASH'), btn('🔄 Phase 2 Flex', 'ew:ph:PHASE_2_FLEX')],
              [btn('✨ Post Clash', 'ew:ph:POST_CLASH'), btn('💀 On Death', 'ew:ph:ON_DEATH')],
              [btn('🌑 On Extract', 'ew:ph:ON_EXTRACT')],
            ],
            { back: 'menu:createeffect' },
          ),
        );
        return;
      }
      if (wiz.step === 2) {
        wiz.draft.description_template = trimmed;
        wiz.step = 3;
        reply(
          'CREATE EFFECT (Step 3/4) · Enter phase and target (e.g. "PHASE_1_AUTO_CLASH SELF_WARRIOR" or "ON_DEATH SELF_SENTINEL" or "POST_CLASH SELF_MAGE"):',
        );
        return;
      }
      if (wiz.step === 3) {
        const [phase, target] = trimmed.split(/\s+/);
        wiz.draft.trigger_phase = phase;
        wiz.draft.target = target;
        wiz.step = 4;
        reply(
          'CREATE EFFECT (Step 4/4) · Enter numeric params JSON (e.g. {"atkBoost":2} or {"defBoost":2,"shield":2} or {"onDeathAtkShard":1}):',
        );
        return;
      }
      if (wiz.step === 41) {
        const pKey = String(wiz.draft.customParamKey ?? 'coreHeal');
        if (!/^\d+$/.test(trimmed)) {
          reply('Please send a SINGLE positive integer (e.g. "5"):');
          return;
        }
        const val = Math.max(1, Number(trimmed));
        const params = { [pKey]: val };
        wiz.draft.params = params;
        wiz.draft.adminOverride = true;
        wiz.draft.description_template =
          wiz.draft.description_template ?? `${String(wiz.draft.name ?? 'Custom Effect')}: ${pKey} ${val}`;
        wiz.step = 5;
        reply(
          [
            `CREATE EFFECT · CONFIRMATION SUMMARY (Admin Override)`,
            `Name: ${String(wiz.draft.name ?? 'Unnamed')}`,
            `Phase: ${String(wiz.draft.trigger_phase ?? 'PHASE_1_AUTO_CLASH')}`,
            `Target: ${String(wiz.draft.target ?? 'SELF_WARRIOR')}`,
            `Params: ${JSON.stringify(params)}`,
            `Description: ${String(wiz.draft.description_template)}`,
          ].join('\n'),
          withNav([[btn('✅ Confirm Create Effect', 'ew:ok')]], { back: 'menu:createeffect' }),
        );
        return;
      }
      if (wiz.step === 4) {
        let params: Record<string, unknown> = {};
        try {
          params = JSON.parse(trimmed);
        } catch {
          reply('Invalid JSON. Send params JSON like {"atkBoost":2} or /cancel:');
          return;
        }
        const res = adminCreateEffect(db, actor, { ...wiz.draft, params, adminOverride: true });
        clearWizard();
        reply(
          res.ok
            ? `Effect Registered!\nID: ${res.data!.effect.effect_id}\nName: ${res.data!.effect.name}\nTotal Effects: ${res.data!.totalEffects}`
            : `Effect rejected: ${res.error}`,
        );
        return;
      }
    }

    if (wiz.flow === 'createcard') {
      const parseSingleInt = (raw: string, minVal: number): number | null => {
        if (!/^-?\d+$/.test(raw.trim())) return null;
        const n = Number(raw.trim());
        if (!Number.isInteger(n) || n < minVal) return null;
        return n;
      };
      if (wiz.step === 1) {
        if (trimmed.length < 2 || trimmed.length > 48) {
          reply('Card name must be 2–48 characters. Please enter again:');
          return;
        }
        wiz.draft.name = trimmed;
        wiz.step = 2;
        reply(
          `CREATE CARD (Step 2/16) · Name: ${trimmed}\nChoose Class:`,
          withNav(
            [[btn('⚔️ WARRIOR', 'cw:cl:WARRIOR'), btn('🛡️ SENTINEL', 'cw:cl:SENTINEL')], [btn('✨ MAGE', 'cw:cl:MAGE'), btn('🌑 SHADOW', 'cw:cl:SHADOW')]],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (wiz.step === 2) {
        const cls = trimmed.toUpperCase();
        if (!['WARRIOR', 'SENTINEL', 'MAGE', 'SHADOW'].includes(cls)) {
          reply('Please pick a class button (WARRIOR, SENTINEL, MAGE, or SHADOW):');
          return;
        }
        wiz.draft.classType = cls;
        wiz.step = 3;
        reply(
          `CREATE CARD (Step 3/16) · Choose Rarity:`,
          withNav(
            [[btn('COMMON', 'cw:rr:COMMON'), btn('RARE', 'cw:rr:RARE')], [btn('MYTHIC', 'cw:rr:MYTHIC'), btn('LEGENDARY', 'cw:rr:LEGENDARY')], [btn('SHADOW', 'cw:rr:SHADOW')]],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (wiz.step === 3) {
        const rar = trimmed.toUpperCase();
        if (!['COMMON', 'RARE', 'MYTHIC', 'LEGENDARY', 'SHADOW'].includes(rar)) {
          reply('Please pick a rarity button (COMMON, RARE, MYTHIC, LEGENDARY, SHADOW):');
          return;
        }
        wiz.draft.rarity = rar;
        wiz.step = 4;
        reply(
          `CREATE CARD (Step 4/16) · Choose Star Tier (0★ to 5★):`,
          withNav([[btn('0★', 'cw:st:0'), btn('1★', 'cw:st:1'), btn('2★', 'cw:st:2')], [btn('3★', 'cw:st:3'), btn('4★', 'cw:st:4'), btn('5★', 'cw:st:5')]], { back: 'menu:createcard' }),
        );
        return;
      }
      if (wiz.step === 4) {
        const st = parseSingleInt(trimmed, 0);
        if (st === null || st > 5) {
          reply('Star tier must be a single integer from 0 to 5:');
          return;
        }
        wiz.draft.starTier = st;
        wiz.step = 5;
        reply(
          'CREATE CARD (Step 5/16) · Enter ATK (single integer >= 1, no admin cap):',
          withNav([[btn('4', 'cw:atk:4'), btn('6', 'cw:atk:6'), btn('9', 'cw:atk:9'), btn('12', 'cw:atk:12')]], { back: 'menu:createcard' }),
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
          `CREATE CARD (Step 6/16) · ATK = ${atk}\nEnter DEF (single integer >= 1, no admin cap):`,
          withNav([[btn('2', 'cw:def:2'), btn('4', 'cw:def:4'), btn('6', 'cw:def:6'), btn('10', 'cw:def:10')]], { back: 'menu:createcard' }),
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
          `CREATE CARD (Step 7/16) · DEF = ${def}\nEnter Card HP (single integer >= 1, no admin cap):`,
          withNav([[btn('10', 'cw:hp:10'), btn('14', 'cw:hp:14'), btn('20', 'cw:hp:20'), btn('30', 'cw:hp:30')]], { back: 'menu:createcard' }),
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
        const rows: TelegramInlineButton[][] = [];
        for (let i = 0; i < slice.length; i += 2) {
          const r = [btn(slice[i]!, `cw:ak:${i}`)];
          if (slice[i + 1]) r.push(btn(slice[i + 1]!, `cw:ak:${i + 1}`));
          rows.push(r);
        }
        rows.push([btn('✨ Auto Match', 'cw:ak:auto')]);
        reply(
          `CREATE CARD (Step 8/16) · HP = ${hp}\nChoose Drawn Art Motif (Page 1/${Math.ceil(ALL_CARD_ART_MOTIF_KEYS.length / perPage)}):`,
          withNav(rows, { back: 'menu:createcard', page: 1, totalPages: Math.ceil(ALL_CARD_ART_MOTIF_KEYS.length / perPage), pagePrefix: 'cw:ap:' }),
        );
        return;
      }
      if (wiz.step === 8) {
        if (trimmed.toLowerCase() !== 'auto') {
          wiz.draft.artMotifKey = trimmed.toLowerCase();
        }
        wiz.step = 9;
        reply(
          'CREATE CARD (Step 9/16) · Choose accent color hex or send "#RRGGBB" (or "auto"):',
          withNav(
            [
              [btn('Crimson #DC2626', 'cw:co:#DC2626'), btn('Cobalt #0284C7', 'cw:co:#0284C7')],
              [btn('Violet #7C3AED', 'cw:co:#7C3AED'), btn('Gold #F59E0B', 'cw:co:#F59E0B')],
              [btn('Emerald #10B981', 'cw:co:#10B981'), btn('✨ Auto Color', 'cw:co:auto')],
            ],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (wiz.step === 9) {
        if (trimmed.toLowerCase() !== 'auto') {
          if (!/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
            reply('Please send a valid #RRGGBB hex color (e.g. "#7C3AED") or tap Auto Color:');
            return;
          }
          wiz.draft.visualColor = trimmed;
        }
        wiz.step = 10;
        const effs = Object.values(db.effect_registry).filter((e) => e.enabled);
        const rows = effs.slice(0, 6).map((e, i) => [btn(`${e.name} (${e.trigger_phase})`, `cw:ek:${i}`)]);
        rows.push([btn('None (No Effect)', 'cw:ek:none')]);
        reply(
          'CREATE CARD (Step 10/16) · Choose Effect:',
          withNav(rows, { back: 'menu:createcard', page: 1, totalPages: Math.max(1, Math.ceil(effs.length / 6)), pagePrefix: 'cw:ep:' }),
        );
        return;
      }
      if (wiz.step === 10) {
        if (trimmed.toLowerCase() === 'none') {
          delete wiz.draft.effectId;
        } else {
          wiz.draft.effectId = trimmed;
        }
        wiz.step = 11;
        reply(
          'CREATE CARD (Step 11/16) · Enter Pack Weight (single integer >= 0; 0 = excluded from packs):',
          withNav([[btn('0', 'cw:pw:0'), btn('5', 'cw:pw:5'), btn('12', 'cw:pw:12'), btn('25', 'cw:pw:25')]], { back: 'menu:createcard' }),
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
          'CREATE CARD (Step 12/16) · Enter Max Upgrade Cap (single integer >= 0):',
          withNav([[btn('0', 'cw:mu:0'), btn('3', 'cw:mu:3'), btn('5', 'cw:mu:5'), btn('10', 'cw:mu:10')]], { back: 'menu:createcard' }),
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
          'CREATE CARD (Step 13/16) · Enter Burn Value in Cores (single integer >= 0):',
          withNav([[btn('10', 'cw:bv:10'), btn('20', 'cw:bv:20'), btn('30', 'cw:bv:30'), btn('50', 'cw:bv:50')]], { back: 'menu:createcard' }),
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
          'CREATE CARD (Step 14/16) · Shadow Extractable?',
          withNav([[btn('✅ Yes', 'cw:se:true'), btn('❌ No', 'cw:se:false')]], { back: 'menu:createcard' }),
        );
        return;
      }
      if (wiz.step === 14) {
        const low = trimmed.toLowerCase();
        if (low !== 'yes' && low !== 'no' && low !== 'true' && low !== 'false') {
          reply('Please tap Yes or No (or reply "yes" / "no").');
          return;
        }
        wiz.draft.shadowExtractable = low === 'yes' || low === 'true';
        wiz.step = 15;
        reply(
          'CREATE CARD (Step 15/16) · Mythic Penalty (send text or tap None / preset):',
          withNav(
            [
              [btn('None', 'cw:mp:none'), btn('Recoil -1 Core', 'cw:mp:Recoil -1 Core')],
              [btn('Expose -1 DEF', 'cw:mp:Expose -1 DEF'), btn('Burn -1 HP', 'cw:mp:Burn -1 HP')],
            ],
            { back: 'menu:createcard' },
          ),
        );
        return;
      }
      if (wiz.step === 15) {
        if (trimmed.toLowerCase() === 'none') {
          delete wiz.draft.mythicPenalty;
        } else {
          wiz.draft.mythicPenalty = trimmed.slice(0, 64);
        }
        wiz.step = 16;
        reply(
          'CREATE CARD (Step 16/16) · Max Supply N (single integer >= 1, or "unlimited"):',
          withNav([[btn('25', 'cw:ms:25'), btn('100', 'cw:ms:100'), btn('1000', 'cw:ms:1000')], [btn('∞ Unlimited', 'cw:ms:unlimited')]], { back: 'menu:createcard' }),
        );
        return;
      }
      if (wiz.step === 16) {
        if (trimmed.toLowerCase() === 'unlimited' || trimmed.toLowerCase() === 'none' || trimmed === '∞') {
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
          withNav([[btn('✅ Confirm Create Card', 'cw:ok'), btn('❌ Cancel', 'menu:cards:1')]], { back: 'menu:createcard' }),
        );
        return;
      }
      if (wiz.step === 17) {
        if (trimmed.toLowerCase() === 'cancel') {
          clearWizard();
          reply('Card creation cancelled.', buildAdminMainMenu());
          return;
        }
        reply(
          'Please tap "✅ Confirm Create Card" or "❌ Cancel" below.',
          withNav([[btn('✅ Confirm Create Card', 'cw:ok'), btn('❌ Cancel', 'menu:cards:1')]], { back: 'menu:createcard' }),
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
            withNav([[btn('🧬 Back to Variant Hub', 'cw:var:hub')], [btn('✅ Confirm Create Variant', 'cw:ok')]], { back: 'cw:var:hub' }),
          );
        } else if (ret === 17) {
          reply(
            `Saved effectParams: ${JSON.stringify(parsed)}\n\n${buildCreateCardPreviewText(wiz.draft)}`,
            withNav([[btn('✅ Confirm Create Card', 'cw:ok'), btn('❌ Cancel', 'menu:cards:1')]], { back: 'menu:createcard' }),
          );
        } else {
          reply(
            `Saved effectParams: ${JSON.stringify(parsed)}\n\nCREATE CARD (Step 11/16) · Enter Pack Weight (single integer >= 0):`,
            withNav([[btn('0', 'cw:pw:0'), btn('5', 'cw:pw:5'), btn('12', 'cw:pw:12'), btn('25', 'cw:pw:25')]], { back: 'menu:createcard' }),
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
          withNav([[btn('🧬 Back to Variant Hub', 'cw:var:hub')], [btn('✅ Confirm Create Variant', 'cw:ok')]], { back: 'cw:var:hub' }),
        );
        return;
      }
      if (wiz.step === 202) {
        const pw = parseSingleInt(trimmed, 0);
        if (pw === null) {
          reply('Send a single integer >= 0 for Pack Weight:');
          return;
        }
        wiz.draft.packWeight = pw;
        wiz.step = 200;
        reply(
          `Updated Variant Pack Weight -> ${pw}`,
          withNav([[btn('🧬 Back to Variant Hub', 'cw:var:hub')], [btn('✅ Confirm Create Variant', 'cw:ok')]], { back: 'cw:var:hub' }),
        );
        return;
      }
      if (wiz.step === 203) {
        wiz.draft.maxSupply =
          trimmed.toLowerCase() === 'unlimited' || trimmed.toLowerCase() === 'none' || trimmed === '∞'
            ? null
            : parseSingleInt(trimmed, 1);
        if (wiz.draft.maxSupply === null && !['unlimited', 'none', '∞'].includes(trimmed.toLowerCase())) {
          reply('Send a positive integer >= 1 or "unlimited":');
          return;
        }
        wiz.step = 200;
        reply(
          `Updated Variant Max Supply -> ${wiz.draft.maxSupply ?? '∞'}`,
          withNav([[btn('🧬 Back to Variant Hub', 'cw:var:hub')], [btn('✅ Confirm Create Variant', 'cw:ok')]], { back: 'cw:var:hub' }),
        );
        return;
      }
    }

    if (wiz.flow === 'packconfig') {
      if (wiz.step === 10 || wiz.step === 11) {
        const rw = { ...((wiz.draft.rw as Record<string, number>) ?? db.pack_config.rarityWeights) };
        const selectedRar = wiz.draft.selectedRarity ? String(wiz.draft.selectedRarity) : '';
        if (wiz.step === 11 && selectedRar && /^\d+(\.\d+)?$/.test(trimmed)) {
          rw[selectedRar] = Math.max(0, Number(trimmed));
        } else {
          const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
          for (const k of ['COMMON', 'RARE', 'MYTHIC', 'SHADOW', 'LEGENDARY']) {
            if (kvs[k] !== undefined && Number.isFinite(Number(kvs[k]))) {
              rw[k] = Math.max(0, Number(kvs[k]));
            }
          }
        }
        wiz.draft.rw = rw;
        const sum = Math.max(0.001, Object.values(rw).reduce((acc, v) => acc + Number(v || 0), 0));
        reply(
          `Updated Draft Rarity Weights (Sum: ${sum.toFixed(1)})\nC ${(rw.COMMON / sum * 100).toFixed(1)}% / R ${(rw.RARE / sum * 100).toFixed(1)}% / M ${(rw.MYTHIC / sum * 100).toFixed(1)}% / S ${(rw.SHADOW / sum * 100).toFixed(1)}% / L ${(rw.LEGENDARY / sum * 100).toFixed(1)}%`,
          withNav([[btn('✅ Save Pull Rates', 'pk:rwok')], [btn('↩ Edit Another Rarity', 'pk:rwv')]], { back: 'menu:packconfig' }),
        );
        return;
      }
      if (wiz.step === 20 && wiz.draft.cardId) {
        const cardId = String(wiz.draft.cardId);
        const w = Number(trimmed);
        if (!Number.isFinite(w) || w < 0) {
          reply('Send a number >= 0 for card weight override:');
          return;
        }
        const res = adminUpdatePackConfig(db, actor, { cardWeightOverrides: { [cardId]: w } });
        clearWizard();
        reply(res.ok ? `Set card weight override '${cardId}' = ${w}` : `Failed: ${res.error}`, buildAdminMainMenu());
        return;
      }
    }

    if (wiz.flow === 'gamestats' && wiz.step === 1) {
      const idx = Number(wiz.draft.fieldIdx);
      const f = GAME_STAT_FIELDS[idx];
      if (f) {
        const parsed = Number(trimmed);
        if (!Number.isFinite(parsed)) {
          reply(`Invalid number. Send a value between ${f.min} and ${f.max} for ${f.label}:`);
          return;
        }
        const normalized = Math.max(f.min, Math.min(f.max, Number(parsed.toFixed(2))));
        const pending = { ...((wiz.draft.pending as GlobalGameConfig | undefined) ?? resolveMergedGameConfig(db)) };
        (pending as unknown as Record<string, number>)[f.key] = normalized;
        if (f.key === 'perRoundPenaltyCap') pending.maxPenaltyHpPerRound = normalized;
        if (f.key === 'maxPenaltyHpPerRound') pending.perRoundPenaltyCap = normalized;
        if (f.key === 'elementEdgeBonus') pending.elementEdgeValue = normalized;
        if (f.key === 'elementEdgeValue') pending.elementEdgeBonus = normalized;
        setWizard('gamestats', 1, { fieldIdx: idx, category: f.category, pending });
        reply(
          [
            `NORMALIZED PREVIEW · ${f.label}`,
            ...(f.desc ? [`Rule: ${f.desc}`] : []),
            `Input: ${trimmed} -> Normalized: ${normalized} (Allowed: ${f.min}..${f.max})`,
            `Tap Confirm Save Config below to apply & log:`,
          ].join('\n'),
          withNav(
            [
              [btn(`- ${f.step}`, `gs:d:${idx}:dec`), btn(`+ ${f.step}`, `gs:d:${idx}:inc`)],
              [btn('✅ Confirm Save Config', 'gs:ok')],
            ],
            { back: `gs:c:${f.category}` },
          ),
        );
        return;
      }
    }

    if (wiz.flow === 'editcard') {
      const cardId = String(wiz.draft.cardId);
      if (wiz.step === 10) {
        const nums = trimmed.split(/\s+/).map(Number);
        if (nums.length === 3 && nums.every((n) => Number.isInteger(n))) {
          setWizard('editcard', 99, {
            cardId,
            pendingPatch: { atk: nums[0], def: nums[1], hp: nums[2] },
            summary: `Stats -> ATK ${nums[0]} / DEF ${nums[1]} / HP ${nums[2]}`,
          });
          reply(
            `CONFIRM CARD EDIT\nCard: ${cardId}\nStats -> ATK ${nums[0]} / DEF ${nums[1]} / HP ${nums[2]}`,
            withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
          );
          return;
        }
      }
      if (wiz.step === 11) {
        const w = Number(trimmed);
        if (!Number.isFinite(w) || w < 0) {
          reply('Please send a number >= 0 for Pack Weight:');
          return;
        }
        setWizard('editcard', 99, {
          cardId,
          pendingPatch: { packWeight: w },
          summary: `Pack Weight -> ${w}`,
        });
        reply(
          `CONFIRM CARD EDIT\nCard: ${cardId}\nPack Weight -> ${w}`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (wiz.step === 12) {
        const parsed = parseEffectParamsText(trimmed);
        if (!parsed) {
          reply('Send key=value pairs (e.g. "atkBoost=3 piercePct=50") or JSON {"atkBoost":3}:');
          return;
        }
        setWizard('editcard', 99, {
          cardId,
          pendingPatch: { effectParams: parsed },
          summary: `Effect Params -> ${JSON.stringify(parsed)}`,
        });
        reply(
          `CONFIRM CARD EDIT\nCard: ${cardId}\nEffect Params -> ${JSON.stringify(parsed)}`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      if (wiz.step === 13) {
        if (!/^\d+$/.test(trimmed)) {
          reply('Please send a single integer >= 0 for Existing Count:');
          return;
        }
        const existingCount = Number(trimmed);
        setWizard('editcard', 99, {
          cardId,
          pendingPatch: { existingCount },
          summary: `Existing Count -> ${existingCount}`,
        });
        reply(
          `CONFIRM CARD EDIT\nCard: ${cardId}\nExisting Count -> ${existingCount}`,
          withNav([[btn('✅ Confirm Edit', 'cd:ok')]], { back: 'cd:d' }),
        );
        return;
      }
      const jsonPayload = tryParseJsonTail(trimmed);
      const patch = jsonPayload ?? (() => {
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        const out: Record<string, unknown> = {};
        if (kvs.atk) out.atk = Number(kvs.atk);
        if (kvs.def) out.def = Number(kvs.def);
        if (kvs.hp) out.hp = Number(kvs.hp);
        if (kvs.weight !== undefined) out.packWeight = Number(kvs.weight);
        if (kvs.rarity) out.rarity = kvs.rarity.toUpperCase();
        if (kvs.stars) out.starTier = Number(kvs.stars);
        if (kvs.motif) out.artMotifKey = kvs.motif;
        if (kvs.existing !== undefined || kvs.existingCount !== undefined) {
          out.existingCount = Number(kvs.existing ?? kvs.existingCount);
        }
        if (kvs.supply !== undefined || kvs.maxSupply !== undefined) {
          const rawSup = kvs.supply ?? kvs.maxSupply;
          out.maxSupply = rawSup === 'unlimited' || rawSup === 'null' ? null : Number(rawSup);
        }
        if (kvs.effectId !== undefined) out.effectId = kvs.effectId === 'none' ? undefined : kvs.effectId;
        return out;
      })();
      const res = adminEditCard(db, actor, cardId, patch);
      clearWizard();
      reply(res.ok ? `Card '${cardId}' updated.` : `Edit failed: ${res.error}`);
      return;
    }

    if (wiz.flow === 'player') {
      const tgId = String(wiz.draft.telegramId);
      if (wiz.step === 10) {
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        const res = adminAdjustPlayerResources(db, actor, {
          telegramId: tgId,
          ...(kvs.cores !== undefined ? { cores: Number(kvs.cores) } : {}),
          ...(kvs.rp !== undefined ? { rp: Number(kvs.rp) } : {}),
          reason: kvs.reason ?? 'Admin Bot',
        });
        setWizard('player', 0, { telegramId: tgId });
        const detail = formatPlayerDetail(db, tgId);
        reply(res.ok ? `Adjusted ${tgId}!\n\n${detail.text}` : `Adjust failed: ${res.error}`, detail.replyMarkup);
        return;
      }
      if (wiz.step === 99 && wiz.draft.pendingOp === 'wipe2') {
        const res = adminWipePlayer(db, actor, tgId, `CONFIRM WIPE ${tgId}`, trimmed);
        clearWizard();
        reply(res.ok ? `Player ${tgId} wiped permanently.` : `Wipe aborted: ${res.error}`, buildAdminMainMenu());
        return;
      }
    }

    if (wiz.flow === 'bot' && wiz.step === 1 && wiz.draft.mode === 'create') {
      wiz.draft.name = trimmed;
      wiz.step = 2;
      const rows: TelegramInlineButton[][] = [
        RANK_TIERS.slice(0, 4).map((r) => btn(r.rank, `bt:rk:${r.rank}`)),
        RANK_TIERS.slice(4).map((r) => btn(r.rank, `bt:rk:${r.rank}`)),
      ];
      reply(`CREATE BOT (Step 2/4) · Name: ${trimmed}\nChoose Rank Tier:`, withNav(rows, { back: 'bt:p:1' }));
      return;
    }

    if (wiz.flow === 'skill') {
      if (wiz.step === 2 && wiz.draft.mode === 'create') {
        wiz.draft.name = trimmed.slice(0, 40);
        wiz.step = 3;
        reply(
          `CREATE SKILL (Step 3/7) · Name: ${String(wiz.draft.name)}\nChoose Effect Type:`,
          withNav(
            [
              [btn('💚 Healing', 'sk:ce:HEALING'), btn('🔥 Booster', 'sk:ce:BOOSTER')],
              [btn('🔄 Stance Swap (2h CD)', 'sk:ce:STANCE_SWAP'), btn('💀 Stance Nerf', 'sk:ce:STANCE_NERF')],
            ],
            { back: 'sk:new' },
          ),
        );
        return;
      }
      if (wiz.step === 41 && wiz.draft.mode === 'create') {
        const field = String(wiz.draft.numericField ?? 'heal_per_card');
        if (!/^\d+$/.test(trimmed)) {
          reply('Please send a SINGLE integer >= 0 (e.g. "5"):');
          return;
        }
        const num = Number(trimmed);
        wiz.draft[field] = num;
        if (field === 'player_hp_heal') wiz.draft.core_heal = num;
        if (field === 'atk_boost') {
          wiz.draft.stat_type = 'ATK';
          wiz.draft.boost_amount = Math.max(1, num);
        }
        if (field === 'def_boost') {
          wiz.draft.stat_type = 'DEF';
          wiz.draft.boost_amount = Math.max(1, num);
        }
        if (field === 'atk_reduce') {
          wiz.draft.stat_type = 'ATK';
          wiz.draft.reduction_amount = Math.max(1, num);
        }
        if (field === 'def_reduce') {
          wiz.draft.stat_type = 'DEF';
          wiz.draft.reduction_amount = Math.max(1, num);
        }
        wiz.step = 4;
        const ef = String(wiz.draft.effect_type ?? 'HEALING') as SkillEffectType;
        reply(
          `Saved ${field} = ${num}!\n\nCREATE SKILL (Step 4/7) · Tap another param or Next: Choose Icon:`,
          withNav(
            [
              [btn('1 Target', 'sk:cp:tc:1'), btn('2 Targets', 'sk:cp:tc:2'), btn('3 Targets', 'sk:cp:tc:3')],
              [btn('All Allies', 'sk:cp:sc:ALL'), btn('Enemy All', 'sk:cp:sc:ENEMY_ALL')],
              ...(ef === 'HEALING'
                ? [[btn('💚 Card HP Heal #', 'sk:np:heal_per_card'), btn('🫀 Player HP Heal #', 'sk:np:player_hp_heal')]]
                : ef === 'BOOSTER'
                  ? [[btn('⚔️ ATK Buff #', 'sk:np:atk_boost'), btn('🛡️ DEF Buff #', 'sk:np:def_boost')]]
                  : [[btn('⬇️ ATK Reduce #', 'sk:np:atk_reduce'), btn('🛡️ DEF Reduce #', 'sk:np:def_reduce')]]),
              [btn('➡️ Next: Choose Icon', 'sk:cp:next')],
            ],
            { back: 'menu:skills:1' },
          ),
        );
        return;
      }
      if (wiz.step === 4 && wiz.draft.mode === 'create') {
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        if (kvs.heal !== undefined) wiz.draft.heal_per_card = Number(kvs.heal);
        if (kvs.core !== undefined || kvs.playerHpHeal !== undefined) {
          const ph = Number(kvs.playerHpHeal ?? kvs.core);
          wiz.draft.core_heal = ph;
          wiz.draft.player_hp_heal = ph;
        }
        if (kvs.playerHpDmg !== undefined) wiz.draft.player_hp_damage = Number(kvs.playerHpDmg);
        if (kvs.cardDmg !== undefined) wiz.draft.card_damage = Number(kvs.cardDmg);
        if (kvs.atkBoost !== undefined) wiz.draft.atk_boost = Number(kvs.atkBoost);
        if (kvs.defBoost !== undefined) wiz.draft.def_boost = Number(kvs.defBoost);
        if (kvs.atkReduce !== undefined) wiz.draft.atk_reduce = Number(kvs.atkReduce);
        if (kvs.defReduce !== undefined) wiz.draft.def_reduce = Number(kvs.defReduce);
        if (kvs.boost !== undefined) wiz.draft.boost_amount = Number(kvs.boost);
        if (kvs.nerf !== undefined) wiz.draft.reduction_amount = Number(kvs.nerf);
        if (kvs.targets !== undefined) wiz.draft.target_count = Number(kvs.targets);
        if (kvs.scope !== undefined) wiz.draft.target_scope = kvs.scope.toUpperCase();
        if (kvs.stat !== undefined) wiz.draft.stat_type = kvs.stat.toUpperCase();
        if (kvs.dur !== undefined) wiz.draft.duration = kvs.dur.toUpperCase();
        if (kvs.cd !== undefined) wiz.draft.cooldown_seconds = Number(kvs.cd);
        const picker = buildSkillIconPickerRows(1, 'sk:cik:', 'sk:new');
        wiz.step = 5;
        reply(`Params saved! Step 5/7 · Pick Icon Motif (${picker.page}/${picker.totalPages}):`, picker.replyMarkup);
        return;
      }
      if (wiz.step === 20 && wiz.draft.skillId) {
        const skillId = String(wiz.draft.skillId);
        const res = adminEditSkill(db, actor, skillId, { name: trimmed.slice(0, 40), adminOverride: true });
        setWizard('skill', 0, { skillId, mode: 'detail' });
        const d = formatSkillDetail(db, skillId);
        reply(res.ok ? `Name updated!\n\n${d.text}` : `Edit failed: ${res.error}`, d.replyMarkup);
        return;
      }
      if (wiz.step === 21 && wiz.draft.skillId) {
        const skillId = String(wiz.draft.skillId);
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        const patch: Record<string, unknown> = { adminOverride: true };
        if (kvs.heal !== undefined) patch.heal_per_card = Number(kvs.heal);
        if (kvs.core !== undefined || kvs.playerHpHeal !== undefined) {
          const ph = Number(kvs.playerHpHeal ?? kvs.core);
          patch.core_heal = ph;
          patch.player_hp_heal = ph;
        }
        if (kvs.playerHpDmg !== undefined) patch.player_hp_damage = Number(kvs.playerHpDmg);
        if (kvs.cardDmg !== undefined) patch.card_damage = Number(kvs.cardDmg);
        if (kvs.atkBoost !== undefined) patch.atk_boost = Number(kvs.atkBoost);
        if (kvs.defBoost !== undefined) patch.def_boost = Number(kvs.defBoost);
        if (kvs.atkReduce !== undefined) patch.atk_reduce = Number(kvs.atkReduce);
        if (kvs.defReduce !== undefined) patch.def_reduce = Number(kvs.defReduce);
        if (kvs.boost !== undefined) patch.boost_amount = Number(kvs.boost);
        if (kvs.nerf !== undefined) patch.reduction_amount = Number(kvs.nerf);
        if (kvs.targets !== undefined) patch.target_count = Number(kvs.targets);
        if (kvs.scope !== undefined) patch.target_scope = kvs.scope.toUpperCase();
        if (kvs.stat !== undefined) patch.stat_type = kvs.stat.toUpperCase();
        if (kvs.dur !== undefined) patch.duration = kvs.dur.toUpperCase();
        if (kvs.cd !== undefined) patch.cooldown_seconds = Number(kvs.cd);
        const res = adminEditSkill(db, actor, skillId, patch);
        setWizard('skill', 0, { skillId, mode: 'detail' });
        const d = formatSkillDetail(db, skillId);
        reply(res.ok ? `Params updated!\n\n${d.text}` : `Edit failed: ${res.error}`, d.replyMarkup);
        return;
      }
    }

    if (wiz.flow === 'scenario') {
      if (wiz.step === 1) {
        wiz.draft.title = trimmed;
        wiz.step = 2;
        reply('CREATE SCENARIO (Step 2/4) · Enter day range "day_start day_end" (e.g. "1 7"):');
        return;
      }
      if (wiz.step === 2) {
        const [ds, de] = trimmed.split(/\s+/).map(Number);
        wiz.draft.day_start = ds;
        wiz.draft.day_end = de;
        wiz.step = 3;
        reply('CREATE SCENARIO (Step 3/4) · Enter hidden rule text:');
        return;
      }
      if (wiz.step === 3) {
        wiz.draft.hidden_rule_text = trimmed;
        wiz.step = 4;
        reply('CREATE SCENARIO (Step 4/4) · Enter rule_modifier & rewards JSON (e.g. {"rule_modifier":{"warriorAtkDelta":1},"rewards":{"cores":30,"rp":20}}):');
        return;
      }
      if (wiz.step === 4) {
        let extra: Record<string, unknown> = {};
        try {
          extra = JSON.parse(trimmed);
        } catch {
          reply('Invalid JSON. Retry or /cancel:');
          return;
        }
        const res = adminUpsertScenario(db, actor, { ...wiz.draft, ...extra });
        clearWizard();
        reply(
          res.ok
            ? `Scenario Registered: ${res.data!.scenario.scenario_id} (${res.data!.scenario.title})`
            : `Scenario rejected: ${res.error}`,
        );
        return;
      }
    }

    if (wiz.flow === 'gift') {
      const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
      const res = adminGiftPlayer(db, actor, {
        telegramId: String(wiz.draft.telegramId),
        cores: kvs.cores ? Number(kvs.cores) : undefined,
        rp: kvs.rp ? Number(kvs.rp) : undefined,
        cardId: kvs.card ?? kvs.cardId,
        shadowCardId: kvs.shadow ?? kvs.shadowCardId,
        reason: kvs.reason,
      });
      clearWizard();
      reply(res.ok ? `Gift sent: ${JSON.stringify(res.data!.granted)}` : `Gift failed: ${res.error}`);
      return;
    }

    if (wiz.flow === 'ban') {
      const tgId = String(wiz.draft.telegramId);
      const reason = String(wiz.draft.reason ?? 'Admin ban');
      const res = adminBanPlayer(db, actor, tgId, reason, trimmed);
      clearWizard();
      reply(res.ok ? `Banned player ${tgId} (${reason}).` : `Ban aborted: ${res.error}`);
      return;
    }

    if (wiz.flow === 'ascend') {
      const tgId = String(wiz.draft.telegramId);
      const divineRank = String(wiz.draft.divineRank ?? 'Watchers');
      const res = adminAscendPlayer(db, actor, tgId, divineRank, trimmed);
      clearWizard();
      reply(
        res.ok
          ? `Player ${tgId} manually promoted to ASCENDED (${res.data!.divineRank}, ${res.data!.rp} RP)!`
          : `Ascension aborted: ${res.error}`,
      );
      return;
    }

    if (wiz.flow === 'season') {
      const act = String(wiz.draft.action);
      if (act === 'reset_season') {
        const res = adminResetSeason(db, actor, trimmed);
        clearWizard();
        reply(
          res.ok
            ? `Season Reset Complete! New Season ${res.data!.newSeasonId} · Archived: ${res.data!.archivedEntries} · Mortals reset: ${res.data!.mortalsReset} · Gods preserved: ${res.data!.godsPreserved}`
            : `Season reset aborted: ${res.error}`,
        );
        return;
      }
      if (act === 'reset_leaderboard') {
        const res = adminResetLeaderboard(db, actor, trimmed);
        clearWizard();
        reply(
          res.ok
            ? `Leaderboard Reset! Archived: ${res.data!.archivedEntries} · Cleared: ${res.data!.clearedEntries}`
            : `Leaderboard reset aborted: ${res.error}`,
        );
        return;
      }
    }

    if (wiz.flow === 'resetdb') {
      if (wiz.step === 1) {
        if (trimmed !== 'CONFIRM FULL DB RESET') {
          clearWizard();
          reply('Full DB reset aborted (first confirmation phrase did not match).');
          return;
        }
        wiz.draft.firstPhrase = trimmed;
        wiz.step = 2;
        reply(
          'FULL DB RESET (Step 2/2 · FINAL CHECK)\nRe-enter exact phrase to create safety backup and wipe database:\nCONFIRM FULL DB RESET',
        );
        return;
      }
      if (wiz.step === 2) {
        const first = String(wiz.draft.firstPhrase ?? '');
        const res = await adminResetDatabase(db, store.getFilePath(), actor, first, trimmed);
        clearWizard();
        reply(
          res.ok
            ? `Full Database Reset Complete.\nBackup ID: ${res.data!.backup.backup_id}\nBacked Up Players: ${res.data!.backup.player_count}\nAudit logs preserved.`
            : `Full DB reset aborted: ${res.error}`,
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
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ callback_query_id: callbackQuery.id }),
          });
        } catch (err) {
          console.error(JSON.stringify({ level: 'ERROR', source: 'telegram-bot', op: 'answerCallbackQuery-empty', message: err instanceof Error ? err.message : String(err) }));
        }
      }
    }
  }

  return { ok: true, handled: true, replies };
}
