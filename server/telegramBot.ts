import {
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
import { EFFECT_TEMPLATES } from './registry.ts';
import {
  applyStoreUnlockToPlayerRecord,
  ensureStoreConfig,
  type BotWizardSession,
  type DatabaseState,
  type ServerStore,
} from './store.ts';
import {
  ALL_CARD_ART_MOTIF_KEYS,
  DEFAULT_GAME_CONFIG,
  STORE_CATALOG,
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

function buildAdminMainMenu(): { inline_keyboard: TelegramInlineButton[][] } {
  return {
    inline_keyboard: [
      [
        { text: 'Summary', callback_data: 'menu:admin' },
        { text: 'Help Guide', callback_data: 'menu:help' },
        { text: 'Cards', callback_data: 'menu:cards:1' },
      ],
      [
        { text: 'Global Stats', callback_data: 'menu:stats' },
        { text: 'Economy', callback_data: 'menu:economy' },
        { text: 'Season', callback_data: 'menu:season' },
      ],
      [
        { text: 'Create Effect', callback_data: 'menu:createeffect' },
        { text: 'Create Card', callback_data: 'menu:createcard' },
      ],
      [
        { text: 'Pack Config', callback_data: 'menu:packconfig' },
        { text: 'Scenarios', callback_data: 'menu:scenario' },
      ],
      [
        { text: 'Cancel Active Wizard', callback_data: 'menu:cancel' },
      ],
    ],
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

function formatSummaryText(db: DatabaseState): string {
  const s = getAdminSummary(db);
  return [
    `THE ASCENDED · ADMIN CONSOLE`,
    `Season ${s.season.season_id} · Day ${s.season.season_day}/${s.season.season_total_days} · New Gods: ${s.season.season_new_gods_ascended}/10`,
    `Players: ${s.totalPlayers} (Banned: ${s.bannedPlayers}, Flagged: ${s.flaggedPlayers})`,
    `Global Cards: ${s.activeGlobalCards}/${s.totalGlobalCards} active`,
    `Effect Registry: ${s.enabledEffects}/${s.totalEffects} enabled`,
    `Active Scenarios: ${s.activeScenarios}`,
    `Pack Price: ${s.packConfig.packPrice} Cores (C ${s.packConfig.rarityWeights.COMMON}% / R ${s.packConfig.rarityWeights.RARE}% / M ${s.packConfig.rarityWeights.MYTHIC}% / S ${s.packConfig.rarityWeights.SHADOW}% / L ${s.packConfig.rarityWeights.LEGENDARY}%)`,
    `Pack Opens: ${s.totalPackOpens} · Battles: ${s.totalBattles}`,
    `Anti-Cheat Events: ${s.antiCheatEvents} · Audit Logs: ${s.auditLogCount}`,
    ``,
    `Commands: /help /cards /stats /createeffect /createcard /editcard /packconfig /scenario /gift /giftitem /setprice /report /ban /unban /season /ascend /resetdb /economy`,
  ].join('\n');
}

function formatAdminHelpText(): string {
  const itemIds = STORE_CATALOG.map((it) => it.id).join(', ');
  return [
    `THE ASCENDED · ADMIN COMMAND GUIDE`,
    ``,
    `1. OVERVIEW & REPORTS`,
    `• /admin — Dashboard summary & interactive menu`,
    `• /help or /adminhelp — This complete command reference`,
    `• /report <tg_id|season|economy> — Detailed player ledger or global report`,
    `• /economy — Cores flow, pack drop rates & drift audit`,
    ``,
    `2. CARDS & EFFECTS (0–5★, 30 MOTIFS)`,
    `• /cards [page] — Paginated global cards with stars, ATK/DEF/HP, motif, supply & weight`,
    `• /createcard — 8-step guided card builder (or /createcard {JSON})`,
    `• /editcard <id> key=val — Edit card: atk=6 def=4 hp=14 stars=0..5 weight=20 supply=100 motif=<key> effectId=<id> active=true|false`,
    `• /createeffect — Guided effect creator or /createeffect template=empower_atk`,
    ``,
    `3. BALANCE & STORE PRICING`,
    `• /stats — View Core HP, Perfect Fit bonuses, Pack price, Season days & Store prices`,
    `• /stats baseCoreHp=14 packPrice=35 perfectFitWarriorAtk=2 liquidHpScale=1.1 — Adjust live balance`,
    `• /packconfig price=40 COMMON=38 RARE=30 MYTHIC=19 SHADOW=9 LEGENDARY=4 holo=25`,
    `• /setprice <item_id> <stars|free|priceless> [tg_id] — Set Telegram Stars price (0 = PRICELESS)`,
    `• /giftitem <tg_id> <item_id> — Instantly grant Store item (${itemIds})`,
    ``,
    `4. PLAYERS, SCENARIOS & SEASON`,
    `• /gift <tg_id> cores=100 insight=2 rp=50 card=<id> shadow=<id>`,
    `• /scenario list | /scenario toggle <id> on|off | /scenario {JSON}`,
    `• /season day=<N> days=<N> | /season reset | /season reset_leaderboard`,
    `• /ban <tg_id> [reason] | /unban <tg_id> | /ascend <tg_id> [rank] | /resetdb`,
    `• /cancel — Abort any active wizard`,
  ].join('\n');
}

function formatCardsPageText(db: DatabaseState, page = 1): { text: string; totalPages: number; page: number } {
  const res = adminGetCardsPage(db, page, 8);
  const lines = res.cards.map((c) => {
    const supply = c.maxSupply ? `${c.mintedCount ?? 0}/${c.maxSupply}` : `${c.mintedCount ?? 0}/∞`;
    return `• ${c.id} | ${c.name} [${c.classType}·${c.rarity}·${c.starTier}★] ATK:${c.atk} DEF:${c.def} HP:${c.hp ?? '?'} Mot:${c.artMotifKey} Eff:${c.effectId ?? 'none'} Wt:${c.packWeight} Sup:${supply}${c.active ? '' : ' [OFF]'}`;
  });
  const text = [
    `GLOBAL CARDS REGISTRY (Page ${res.page}/${res.totalPages} · Total ${res.totalCards})`,
    ...lines,
    ``,
    `Usage: /cards <page> | /editcard <id> atk=6 def=4 hp=14 stars=3 motif=<key> weight=20 supply=50`,
    `Available 30 Motifs: ${ALL_CARD_ART_MOTIF_KEYS.slice(0, 10).join(', ')} (+20 more)`,
  ].join('\n');
  return { text, totalPages: res.totalPages, page: res.page };
}

function formatGlobalStatsText(db: DatabaseState): string {
  const gc = db.game_config ?? DEFAULT_GAME_CONFIG;
  const pc = db.pack_config;
  const sc = ensureStoreConfig(db);
  const storeLines = STORE_CATALOG.map((it) => {
    const price = sc.priceOverrides[it.id] ?? it.defaultStars;
    return `${it.id}: ${price === 0 ? 'PRICELESS (0★)' : `${price}★`}`;
  }).join(' | ');
  return [
    `GLOBAL GAME STATS & BALANCE CONFIG`,
    `Core HP: ${gc.baseCoreHp} · Liquid HP Scale: ${gc.liquidHpScale}x`,
    `Perfect Fit Bonuses: Warrior +${gc.perfectFitWarriorAtk} ATK · Sentinel +${gc.perfectFitSentinelDef} DEF · Mage +${gc.perfectFitMageSpecial}`,
    `Pack Price: ${gc.packPrice} Cores · Holo Odds: ${pc.holoUnlockOddsPct}%`,
    `Rarity Odds: C ${pc.rarityWeights.COMMON}% / R ${pc.rarityWeights.RARE}% / M ${pc.rarityWeights.MYTHIC}% / S ${pc.rarityWeights.SHADOW}% / L ${pc.rarityWeights.LEGENDARY}%`,
    `Season Length: ${gc.seasonTotalDays} days (Season ${db.season_config.season_id} Day ${db.season_config.season_day})`,
    `Store Stars: ${storeLines}`,
    ``,
    `Adjust: /stats baseCoreHp=14 packPrice=35 perfectFitWarriorAtk=2 perfectFitSentinelDef=2 perfectFitMageSpecial=2 liquidHpScale=1.1 seasonTotalDays=90`,
  ].join('\n');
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
      await fetch(`${base}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callback_query_id: callbackQueryId }),
      });
    } catch {
      // ignore outbound network issues in offline/sandbox runs
    }
  }
  try {
    await fetch(`${base}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: reply.chatId,
        text: reply.text.slice(0, 4000),
        ...(reply.replyMarkup ? { reply_markup: reply.replyMarkup } : {}),
      }),
    });
  } catch {
    // ignore outbound network issues
  }
}

export async function handleTelegramWebhookUpdate(opts: {
  store: ServerStore;
  update: TelegramWebhookUpdate;
  ip: string;
  sendToTelegramApi?: boolean;
}): Promise<TelegramWebhookResult> {
  const { store, update, ip } = opts;

  // 0A. Handle Telegram Stars pre_checkout_query from any paying player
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

  // 0B. Handle Telegram Stars successful_payment webhook
  if (update.message?.successful_payment) {
    const sp = update.message.successful_payment;
    const payerChatId = String(update.message.chat?.id ?? update.message.from?.id ?? '');
    let grantText = 'Payment verified, but item could not be matched.';
    let grantedOk = false;

    await store.runTransaction((db) => {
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
    await store.runTransaction((db) => {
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
    // Silently ignore non-admin or public group commands (zero reply emitted)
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

    // 1. Handle inline callback_query actions
    if (callbackQuery?.data) {
      const data = callbackQuery.data;
      if (data === 'menu:admin') {
        reply(formatSummaryText(db), buildAdminMainMenu());
        return;
      }
      if (data === 'menu:help') {
        reply(formatAdminHelpText(), buildAdminMainMenu());
        return;
      }
      if (data.startsWith('menu:cards:')) {
        const pageNum = Math.max(1, Number(data.slice('menu:cards:'.length)) || 1);
        const pageView = formatCardsPageText(db, pageNum);
        const navRow: TelegramInlineButton[] = [];
        if (pageView.page > 1) {
          navRow.push({ text: '← Prev', callback_data: `menu:cards:${pageView.page - 1}` });
        }
        if (pageView.page < pageView.totalPages) {
          navRow.push({ text: 'Next →', callback_data: `menu:cards:${pageView.page + 1}` });
        }
        navRow.push({ text: 'Admin Menu', callback_data: 'menu:admin' });
        reply(pageView.text, { inline_keyboard: [navRow] });
        return;
      }
      if (data === 'menu:stats') {
        reply(formatGlobalStatsText(db), buildAdminMainMenu());
        return;
      }
      if (data === 'menu:economy') {
        reply(formatEconomyText(db), buildAdminMainMenu());
        return;
      }
      if (data === 'menu:season') {
        reply(formatSeasonText(db), {
          inline_keyboard: [
            [
              { text: 'Reset Season (Confirm)', callback_data: 'season:prompt_reset' },
              { text: 'Reset Leaderboard', callback_data: 'season:prompt_lb' },
            ],
            [{ text: 'Back to Admin', callback_data: 'menu:admin' }],
          ],
        });
        return;
      }
      if (data === 'season:prompt_reset') {
        setWizard('season', 1, { action: 'reset_season' });
        reply('DESTRUCTIVE ACTION: Reply with exact phrase:\nCONFIRM RESET SEASON');
        return;
      }
      if (data === 'season:prompt_lb') {
        setWizard('season', 1, { action: 'reset_leaderboard' });
        reply('DESTRUCTIVE ACTION: Reply with exact phrase:\nCONFIRM RESET LEADERBOARD');
        return;
      }
      if (data === 'menu:cancel') {
        clearWizard();
        reply('Active wizard cancelled.', buildAdminMainMenu());
        return;
      }
      if (data === 'menu:createeffect') {
        const rows: TelegramInlineButton[][] = [];
        for (let i = 0; i < EFFECT_TEMPLATES.length; i += 2) {
          const row: TelegramInlineButton[] = [];
          row.push({
            text: `Clone: ${EFFECT_TEMPLATES[i]!.name}`,
            callback_data: `tpl:${EFFECT_TEMPLATES[i]!.key}`,
          });
          if (EFFECT_TEMPLATES[i + 1]) {
            row.push({
              text: `Clone: ${EFFECT_TEMPLATES[i + 1]!.name}`,
              callback_data: `tpl:${EFFECT_TEMPLATES[i + 1]!.key}`,
            });
          }
          rows.push(row);
        }
        setWizard('createeffect', 1, {});
        reply(
          'CREATE EFFECT · Choose a safe template below to clone or send effect Name (step 1 of guided flow):',
          { inline_keyboard: rows },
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
      if (data === 'menu:createcard') {
        setWizard('createcard', 1, {});
        reply('CREATE CARD (Step 1/8) · Enter the new card Name (2–48 chars):');
        return;
      }
      if (data === 'menu:packconfig') {
        const p = db.pack_config;
        reply(
          `PACK CONFIG\nPrice: ${p.packPrice} Cores\nOdds: ${JSON.stringify(p.rarityWeights)}\nHolo Odds: ${p.holoUnlockOddsPct}%\nOverrides: ${JSON.stringify(p.cardWeightOverrides)}\n\nUpdate via /packconfig price=40 COMMON=45 RARE=30 MYTHIC=13 SHADOW=7 LEGENDARY=5 holo=10`,
          buildAdminMainMenu(),
        );
        return;
      }
      if (data === 'menu:scenario') {
        const lines = Object.values(db.scenarios).map(
          (sc) => `• ${sc.scenario_id} | ${sc.title} (Days ${sc.day_start}-${sc.day_end}) [${sc.active ? 'ACTIVE' : 'OFF'}]`,
        );
        setWizard('scenario', 1, {});
        reply(
          `SCENARIOS\n${lines.join('\n') || 'None'}\n\nTo create a Scenario, enter Title (or /scenario toggle <id> on|off):`,
        );
        return;
      }
    }

    // 2. Commands start with /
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

      if (cmd === '/cards') {
        const pageNum = Math.max(1, Number(restTokens[0] ?? 1) || 1);
        const pageView = formatCardsPageText(db, pageNum);
        const navRow: TelegramInlineButton[] = [];
        if (pageView.page > 1) {
          navRow.push({ text: '← Prev', callback_data: `menu:cards:${pageView.page - 1}` });
        }
        if (pageView.page < pageView.totalPages) {
          navRow.push({ text: 'Next →', callback_data: `menu:cards:${pageView.page + 1}` });
        }
        navRow.push({ text: 'Admin Menu', callback_data: 'menu:admin' });
        reply(pageView.text, { inline_keyboard: [navRow] });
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
          );
          return;
        }
        const kvs = parseInlineKeyValues(restTokens);
        if (Object.keys(kvs).length > 0) {
          const patch: Record<string, unknown> = {};
          if (kvs.baseCoreHp) patch.baseCoreHp = Number(kvs.baseCoreHp);
          if (kvs.packPrice) patch.packPrice = Number(kvs.packPrice);
          if (kvs.perfectFitWarriorAtk) patch.perfectFitWarriorAtk = Number(kvs.perfectFitWarriorAtk);
          if (kvs.perfectFitSentinelDef) patch.perfectFitSentinelDef = Number(kvs.perfectFitSentinelDef);
          if (kvs.perfectFitMageSpecial) patch.perfectFitMageSpecial = Number(kvs.perfectFitMageSpecial);
          if (kvs.liquidHpScale) patch.liquidHpScale = Number(kvs.liquidHpScale);
          if (kvs.seasonTotalDays) patch.seasonTotalDays = Number(kvs.seasonTotalDays);
          const res = adminUpdateGameConfig(db, actor, patch);
          reply(
            res.ok
              ? `Global Stats Updated!\n${formatGlobalStatsText(db)}`
              : `Stats update rejected: ${res.error}`,
          );
          return;
        }
        reply(formatGlobalStatsText(db), buildAdminMainMenu());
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
            `Cores: ${pr.player.cores} · Insight: ${pr.player.insight} · Ascension: ${pr.player.ascension_status}`,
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
          { text: `Clone: ${t.name}`, callback_data: `tpl:${t.key}` },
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
          const sample = Object.values(db.global_cards)
            .slice(-6)
            .map((c) => `${c.id} (${c.name})`)
            .join(', ');
          reply(`Usage: /editcard <card_id> [JSON or key=value]\nRecent cards: ${sample}`);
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
          if (kvs.weight) patch.packWeight = Number(kvs.weight);
          if (kvs.supply !== undefined || kvs.maxSupply !== undefined) {
            const rawSup = kvs.supply ?? kvs.maxSupply;
            patch.maxSupply = rawSup === 'unlimited' || rawSup === 'null' ? null : Number(rawSup);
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
        setWizard('editcard', 1, { cardId });
        reply(
          `EDITING ${card.id} (${card.name}, ${card.classType}, ${card.rarity} ${card.starTier}★, ATK ${card.atk}/DEF ${card.def}/HP ${card.hp ?? 10}, Motif: ${card.artMotifKey}, Effect: ${card.effectId ?? 'none'}, Weight: ${card.packWeight}, Supply: ${card.maxSupply ?? '∞'}).\nSend JSON patch or key=value pairs (e.g. atk=6 def=4 stars=3 motif=hoodie-void-kid weight=20 supply=100):`,
        );
        return;
      }

      if (cmd === '/packconfig') {
        const jsonPayload = tryParseJsonTail(restStr);
        if (jsonPayload) {
          const res = adminUpdatePackConfig(db, actor, jsonPayload);
          reply(
            res.ok
              ? `Pack Config updated: Price ${res.data!.packConfig.packPrice} Cores · Odds ${JSON.stringify(res.data!.packConfig.rarityWeights)}`
              : `Pack Config rejected: ${res.error}`,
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
          const overrides: Record<string, number> = {};
          if (kvs.cardId && kvs.weight) overrides[kvs.cardId] = Number(kvs.weight);
          const res = adminUpdatePackConfig(db, actor, {
            ...(kvs.price ? { packPrice: Number(kvs.price) } : {}),
            ...(kvs.holo ? { holoUnlockOddsPct: Number(kvs.holo) } : {}),
            rarityWeights: rw,
            ...(Object.keys(overrides).length > 0 ? { cardWeightOverrides: overrides } : {}),
          });
          reply(
            res.ok
              ? `Pack Config updated: Price ${res.data!.packConfig.packPrice} Cores · Odds ${JSON.stringify(res.data!.packConfig.rarityWeights)}`
              : `Pack Config rejected: ${res.error}`,
          );
          return;
        }
        const p = db.pack_config;
        reply(
          `PACK CONFIG\nPrice: ${p.packPrice} Cores · Cards/Pack: ${p.cardsPerPack} · Holo Odds: ${p.holoUnlockOddsPct}%\nRarity Weights: ${JSON.stringify(p.rarityWeights)}\nUsage: /packconfig price=50 COMMON=45 RARE=30 MYTHIC=13 SHADOW=7 LEGENDARY=5 holo=12`,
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
          reply(
            `SCENARIOS\n${list.join('\n') || 'None'}\n\nCreate via JSON: /scenario {"title":"...","day_start":1,"day_end":7,"hidden_rule_text":"...","rule_modifier":{"warriorAtkDelta":1},"rewards":{"cores":30,"rp":20}}\nOr toggle: /scenario toggle <id> on|off`,
          );
          return;
        }
        setWizard('scenario', 1, {});
        reply('CREATE SCENARIO (Step 1/4) · Enter Scenario Title (3–64 chars):');
        return;
      }

      if (cmd === '/gift') {
        const targetTg = restTokens[0];
        if (!targetTg) {
          reply('Usage: /gift <telegram_id> cores=100 insight=2 rp=50 card=<card_id> shadow=<card_id> reason=event');
          return;
        }
        const kvs = parseInlineKeyValues(restTokens.slice(1));
        if (Object.keys(kvs).length === 0) {
          setWizard('gift', 1, { telegramId: targetTg });
          reply(
            `GIFT TO ${targetTg} · Send items as key=value (e.g. cores=100 insight=2 rp=50 card=<id> shadow=<id>):`,
          );
          return;
        }
        const res = adminGiftPlayer(db, actor, {
          telegramId: targetTg,
          cores: kvs.cores ? Number(kvs.cores) : undefined,
          insight: kvs.insight ? Number(kvs.insight) : undefined,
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
          reply('Usage: /ban <telegram_id> [reason]');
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
          reply('Usage: /giftitem <telegram_id> <item_id> [free]\nItems: living-card-art, holo-foil-bundle, elite-aura, extra-emotes, founder-bundle');
          return;
        }
        const res = adminGiftStoreItem(db, actor, {
          telegramId: targetTg,
          itemId,
          freeOfferOnly,
        });
        if (!freeOfferOnly && res.ok) {
          const pid = db.telegramIndex[targetTg.trim()];
          if (pid && db.players[pid]) {
            applyStoreUnlockToPlayerRecord(db, pid, itemId as StoreItemId, { gifted: true });
          }
        }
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

      reply(`Unknown admin command '${cmd}'. Use /admin for menu.`);
      return;
    }

    // 3. Active guided wizard continuation
    const wiz = db.bot_sessions[sessionKey];
    if (!wiz) {
      reply('Use /admin to open the Admin Console.', buildAdminMainMenu());
      return;
    }

    if (wiz.flow === 'createeffect') {
      if (wiz.step === 1) {
        wiz.draft.name = trimmed;
        wiz.step = 2;
        reply('CREATE EFFECT (Step 2/4) · Enter description template (e.g. "Grants +2 ATK"):');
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
      if (wiz.step === 4) {
        let params: Record<string, unknown> = {};
        try {
          params = JSON.parse(trimmed);
        } catch {
          reply('Invalid JSON. Send params JSON like {"atkBoost":2} or /cancel:');
          return;
        }
        const res = adminCreateEffect(db, actor, { ...wiz.draft, params });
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
      if (wiz.step === 1) {
        wiz.draft.name = trimmed;
        wiz.step = 2;
        reply('CREATE CARD (Step 2/8) · Choose Class: WARRIOR, SENTINEL, MAGE, or SHADOW');
        return;
      }
      if (wiz.step === 2) {
        wiz.draft.classType = trimmed.toUpperCase();
        wiz.step = 3;
        reply('CREATE CARD (Step 3/8) · Choose Rarity: COMMON, RARE, MYTHIC, LEGENDARY, or SHADOW');
        return;
      }
      if (wiz.step === 3) {
        wiz.draft.rarity = trimmed.toUpperCase();
        wiz.step = 4;
        reply('CREATE CARD (Step 4/8) · Enter Star Tier (0 to 5):');
        return;
      }
      if (wiz.step === 4) {
        wiz.draft.starTier = Number(trimmed);
        wiz.step = 5;
        reply('CREATE CARD (Step 5/8) · Enter ATK DEF HP (space-separated, e.g. "6 4 13"):');
        return;
      }
      if (wiz.step === 5) {
        const [a, d, h] = trimmed.split(/\s+/).map(Number);
        wiz.draft.atk = a;
        wiz.draft.def = d;
        wiz.draft.hp = h;
        wiz.step = 6;
        reply(
          `CREATE CARD (Step 6/8) · Enter art motif & #hex color (e.g. "hoodie-void-kid #7C3AED" or "auto").\nMotifs: ${ALL_CARD_ART_MOTIF_KEYS.slice(0, 12).join(', ')} (+18 more)`,
        );
        return;
      }
      if (wiz.step === 6) {
        if (trimmed.toLowerCase() !== 'auto') {
          const [motif, color] = trimmed.split(/\s+/);
          if (motif) wiz.draft.artMotifKey = motif;
          if (color) wiz.draft.visualColor = color;
        }
        wiz.step = 7;
        const effList = Object.values(db.effect_registry)
          .filter((e) => e.enabled)
          .slice(0, 8)
          .map((e) => e.effect_id)
          .join(', ');
        reply(`CREATE CARD (Step 7/8) · Enter effect_id from Effect Registry (or "none").\nAvailable: ${effList}`);
        return;
      }
      if (wiz.step === 7) {
        if (trimmed.toLowerCase() !== 'none') {
          wiz.draft.effectId = trimmed;
        }
        wiz.step = 8;
        reply(
          'CREATE CARD (Step 8/8) · Enter packWeight maxUpgradeCap burnValue shadowExtractable [mythicPenalty] [supply=N] (e.g. "12 5 25 true" or "12 5 25 true Recoil -1 Core"):',
        );
        return;
      }
      if (wiz.step === 8) {
        const parts = trimmed.split(/\s+/);
        if (parts[0]) wiz.draft.packWeight = Number(parts[0]);
        if (parts[1]) wiz.draft.maxUpgradeCap = Number(parts[1]);
        if (parts[2]) wiz.draft.burnValue = Number(parts[2]);
        if (parts[3]) wiz.draft.shadowExtractable = parts[3] === 'true';
        const remaining = parts.slice(4);
        const penaltyTokens: string[] = [];
        for (const tok of remaining) {
          if (tok.startsWith('supply=')) {
            const val = tok.slice('supply='.length);
            wiz.draft.maxSupply = val === 'unlimited' ? null : Number(val);
          } else {
            penaltyTokens.push(tok);
          }
        }
        if (penaltyTokens.length > 0) wiz.draft.mythicPenalty = penaltyTokens.join(' ');
        const res = adminCreateCard(db, actor, wiz.draft);
        clearWizard();
        reply(
          res.ok
            ? `Card Registered!\nID: ${res.data!.card.id}\nName: ${res.data!.card.name} (${res.data!.card.rarity} ${res.data!.card.starTier}★)\nStats: ATK ${res.data!.card.atk} DEF ${res.data!.card.def} HP ${res.data!.card.hp}\nMotif: ${res.data!.card.artMotifKey} · Supply: ${res.data!.card.maxSupply ?? '∞'}\nEffect: ${res.data!.card.effectId ?? 'None'}\nGlobal Pool Count: ${res.data!.totalCards}`
            : `Card validation failed: ${res.error}`,
        );
        return;
      }
    }

    if (wiz.flow === 'editcard') {
      const cardId = String(wiz.draft.cardId);
      const jsonPayload = tryParseJsonTail(trimmed);
      const patch = jsonPayload ?? (() => {
        const kvs = parseInlineKeyValues(trimmed.split(/\s+/));
        const out: Record<string, unknown> = {};
        if (kvs.atk) out.atk = Number(kvs.atk);
        if (kvs.def) out.def = Number(kvs.def);
        if (kvs.hp) out.hp = Number(kvs.hp);
        if (kvs.weight) out.packWeight = Number(kvs.weight);
        if (kvs.rarity) out.rarity = kvs.rarity.toUpperCase();
        if (kvs.stars) out.starTier = Number(kvs.stars);
        if (kvs.motif) out.artMotifKey = kvs.motif;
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
        insight: kvs.insight ? Number(kvs.insight) : undefined,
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
