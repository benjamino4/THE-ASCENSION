import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  createInitialColiseumState,
  resolveFormationClash,
  type ArenaCard,
  type DynamicEffectDef,
} from '../src/arenaEngine.ts';
import { INITIAL_DECK } from '../src/gameState.ts';
import { checkLedgerDrift } from './anticheat.ts';
import { createServerApp } from './app.ts';
import { buildSignedTelegramInitDataForTest } from './auth.ts';
import { ServerStore } from './store.ts';

const TEST_BOT_TOKEN = '999999999:AAFakeTestBotTokenForHmacVerificationOnly';
const ADMIN_TG_ID = 900100100;
const NORMAL_TG_ID = 550099111;
const ADMIN_GROUP_ID = '-100777888999';
const WEBHOOK_SECRET = 'super_secret_webhook_token_123';

function makeSignedInitData(userId: number, username: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  return buildSignedTelegramInitDataForTest(
    {
      auth_date: String(nowSec - 10),
      query_id: `AAHdF6IQAAAAAN0XohD-${userId}`,
      user: JSON.stringify({
        id: userId,
        username,
        first_name: username,
      }),
    },
    TEST_BOT_TOKEN,
  );
}

async function startTestServer(store = new ServerStore(null)) {
  const app = createServerApp(store);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind ephemeral port.');
  }
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    store,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

function withAdminEnv(fn: () => Promise<void>): Promise<void> {
  const prev = {
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    ADMIN_TELEGRAM_IDS: process.env.ADMIN_TELEGRAM_IDS,
    ADMIN_GROUP_CHAT_ID: process.env.ADMIN_GROUP_CHAT_ID,
    TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET,
  };
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  process.env.ADMIN_TELEGRAM_IDS = `${ADMIN_TG_ID},900100200`;
  process.env.ADMIN_GROUP_CHAT_ID = ADMIN_GROUP_ID;
  process.env.TELEGRAM_WEBHOOK_SECRET = WEBHOOK_SECRET;

  return fn().finally(() => {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
}

test('Admin Auth & Security: rejects non-admins with 403, logs anticheat, enforces rate limit and append-only audit logs', async () => {
  await withAdminEnv(async () => {
    const { baseUrl, store, close } = await startTestServer();
    try {
      const normalInit = makeSignedInitData(NORMAL_TG_ID, 'MortalPlayer');
      const adminInit = makeSignedInitData(ADMIN_TG_ID, 'CommanderAdmin');

      // 1. Missing initData -> 403
      const noAuth = await fetch(`${baseUrl}/api/admin/summary`);
      assert.equal(noAuth.status, 403);

      // 2. Non-admin valid Telegram user -> 403
      const nonAdminApi = await fetch(`${baseUrl}/api/admin/summary`, {
        headers: { 'X-Telegram-Init-Data': normalInit },
      });
      assert.equal(nonAdminApi.status, 403);

      // 3. Hidden /admin-console rejects unauthenticated and non-admin with 403
      const consoleUnauth = await fetch(`${baseUrl}/admin-console`);
      assert.equal(consoleUnauth.status, 403);
      const consoleNonAdmin = await fetch(`${baseUrl}/admin-console`, {
        headers: { 'X-Telegram-Init-Data': normalInit },
      });
      assert.equal(consoleNonAdmin.status, 403);

      // 4. Valid admin -> 200 JSON + 200 HTML console
      const adminOk = await fetch(`${baseUrl}/api/admin/summary`, {
        headers: { 'X-Telegram-Init-Data': adminInit },
      });
      assert.equal(adminOk.status, 200);
      const summary = (await adminOk.json()) as { totalGlobalCards: number; totalEffects: number };
      assert.ok(summary.totalGlobalCards >= 8);
      assert.ok(summary.totalEffects >= 12);

      const consoleOk = await fetch(`${baseUrl}/admin-console`, {
        headers: { 'X-Telegram-Init-Data': adminInit },
      });
      assert.equal(consoleOk.status, 200);
      const html = await consoleOk.text();
      assert.ok(html.includes('SERVER ADMIN CONSOLE'));
      assert.ok(html.includes(String(ADMIN_TG_ID)));

      // 5. Append-only audit logs cannot be deleted (403)
      const delAudit = await fetch(`${baseUrl}/api/admin/audit-logs`, {
        method: 'DELETE',
        headers: { 'X-Telegram-Init-Data': adminInit },
      });
      assert.equal(delAudit.status, 403);

      // 6. Verify anticheat_logs captured non-admin attempts
      const logs = await store.readOnly((db) => ({
        anticheat: db.anticheat_logs.filter((l) => l.event_type === 'UNAUTHORIZED_ADMIN_API_ACCESS'),
        audits: db.admin_audit_logs,
      }));
      assert.ok(logs.anticheat.length >= 4);
      assert.ok(logs.audits.some((a) => a.action === 'ATTEMPT_DELETE_AUDIT_LOGS' && a.result === 'REJECTED'));

      // 7. Admin endpoint rate limiting (30/min per IP)
      let hit429 = false;
      for (let i = 0; i < 35; i++) {
        const r = await fetch(`${baseUrl}/api/admin/summary`, {
          headers: {
            'X-Telegram-Init-Data': adminInit,
            'X-Forwarded-For': '198.51.100.77',
          },
        });
        if (r.status === 429) {
          hit429 = true;
          break;
        }
      }
      assert.equal(hit429, true);
    } finally {
      await close();
    }
  });
});

test('Dynamic Effect Registry, Card Creation validation, Pack Config & Battle Engine Phase integration', async () => {
  await withAdminEnv(async () => {
    const { baseUrl, store, close } = await startTestServer();
    try {
      const adminInit = makeSignedInitData(ADMIN_TG_ID, 'CommanderAdmin');
      const playerInit = makeSignedInitData(NORMAL_TG_ID, 'HeroTester');

      // Authenticate normal player first
      const pAuth = await fetch(`${baseUrl}/api/auth/telegram`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': playerInit },
        body: JSON.stringify({}),
      });
      assert.equal(pAuth.status, 200);
      const { sessionToken } = (await pAuth.json()) as { sessionToken: string };
      const playerHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
        'X-Telegram-Init-Data': playerInit,
      };
      const adminHeaders = {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': adminInit,
      };

      // 1. Reject out-of-bounds Effect (infinite scaling / Turn-1 KO / uncapped DEF wall)
      const badEffectKo = await fetch(`${baseUrl}/api/admin/effects`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Broken One-Shot',
          description_template: 'Deals +10 ATK',
          trigger_phase: 'PHASE_1_AUTO_CLASH',
          target: 'SELF_WARRIOR',
          params: { atkBoost: 10 },
        }),
      });
      assert.equal(badEffectKo.status, 400);

      const badEffectWall = await fetch(`${baseUrl}/api/admin/effects`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Uncapped Wall',
          description_template: 'Infinite DEF',
          trigger_phase: 'PHASE_1_AUTO_CLASH',
          target: 'SELF_SENTINEL',
          params: { defBoost: 4, shield: 3 }, // sums to 7 > cap 6
        }),
      });
      assert.equal(badEffectWall.status, 400);

      // 2. Register valid Phase 1 Effect & On-Death Shard Effect
      const effAtkRes = await fetch(`${baseUrl}/api/admin/effects`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          effect_id: 'eff-crimson-surge',
          name: 'Crimson Surge',
          description_template: 'Grants +3 Warrior ATK & 50% Pierce in Phase 1.',
          trigger_phase: 'PHASE_1_AUTO_CLASH',
          target: 'SELF_WARRIOR',
          params: { atkBoost: 3, piercePct: 50 },
        }),
      });
      assert.equal(effAtkRes.status, 201);

      const effDeathRes = await fetch(`${baseUrl}/api/admin/effects`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          effect_id: 'eff-shatter-thorn',
          name: 'Shatter Thorn',
          description_template: 'On death deals +2 ATK shard.',
          trigger_phase: 'ON_DEATH',
          target: 'SELF_SENTINEL',
          params: { onDeathAtkShard: 2 },
        }),
      });
      assert.equal(effDeathRes.status, 201);

      // 3. Reject Card with undefined effect, Mythic+effect missing penalty, or stat budget overflow
      const badCardUndefEff = await fetch(`${baseUrl}/api/admin/cards`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Void Stalker',
          classType: 'WARRIOR',
          rarity: 'RARE',
          starTier: 3,
          atk: 6,
          def: 3,
          hp: 10,
          effectId: 'eff-does-not-exist',
        }),
      });
      assert.equal(badCardUndefEff.status, 400);

      const badMythicNoPenalty = await fetch(`${baseUrl}/api/admin/cards`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Mythic No Penalty',
          classType: 'WARRIOR',
          rarity: 'MYTHIC',
          starTier: 4,
          atk: 7,
          def: 4,
          hp: 13,
          effectId: 'eff-crimson-surge',
        }),
      });
      assert.equal(badMythicNoPenalty.status, 400);

      const badBudget = await fetch(`${baseUrl}/api/admin/cards`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Overstatted God',
          classType: 'WARRIOR',
          rarity: 'COMMON',
          starTier: 1,
          atk: 9,
          def: 9,
          hp: 18,
        }),
      });
      assert.equal(badBudget.status, 400);

      // 4. Create valid Legendary Card bound to eff-crimson-surge + high packWeight
      const createCardRes = await fetch(`${baseUrl}/api/admin/cards`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          id: 'card-abyssal-emperor',
          name: 'Abyssal Emperor',
          classType: 'WARRIOR',
          rarity: 'LEGENDARY',
          starTier: 5,
          atk: 9,
          def: 5,
          hp: 16,
          effectId: 'eff-crimson-surge',
          packWeight: 95,
          maxUpgradeCap: 4,
          burnValue: 40,
          shadowExtractable: true,
          artMotifKey: 'abyssal-emperor',
          visualColor: '#9333EA',
        }),
      });
      assert.equal(createCardRes.status, 201);
      const createdCardJson = (await createCardRes.json()) as { card: { id: string; effectId: string } };
      assert.equal(createdCardJson.card.id, 'card-abyssal-emperor');
      assert.equal(createdCardJson.card.effectId, 'eff-crimson-surge');

      // 5. Reject invalid Pack Config (not summing to 100 or >25% Legendary), then update valid Pack Config
      const badPack = await fetch(`${baseUrl}/api/admin/pack-config`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({
          rarityWeights: { COMMON: 10, RARE: 10, MYTHIC: 10, SHADOW: 10, LEGENDARY: 60 },
        }),
      });
      assert.equal(badPack.status, 400);

      const okPack = await fetch(`${baseUrl}/api/admin/pack-config`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({
          packPrice: 30,
          rarityWeights: { COMMON: 30, RARE: 25, MYTHIC: 15, SHADOW: 5, LEGENDARY: 25 },
          cardWeightOverrides: { 'card-abyssal-emperor': 100 },
          holoUnlockOddsPct: 30,
        }),
      });
      assert.equal(okPack.status, 200);

      // 6. Verify player pack opening uses dynamic price (30 Cores instead of 40)
      const openPack = await fetch(`${baseUrl}/api/packs/open`, {
        method: 'POST',
        headers: playerHeaders,
        body: JSON.stringify({ packId: 'obsidian-rune-pack' }),
      });
      assert.equal(openPack.status, 200);
      const openJson = (await openPack.json()) as {
        opened: { packCost: number };
        player: { cores: number };
      };
      assert.equal(openJson.opened.packCost, 30);

      // 7. Verify new card is immediately eligible in AI opponent pool when starting battle
      const battleStart = await fetch(`${baseUrl}/api/battle/start`, {
        method: 'POST',
        headers: playerHeaders,
        body: JSON.stringify({ mode: '1v1', fromScenario: true }),
      });
      assert.equal(battleStart.status, 200);
      const oppPoolIds = await store.readOnly((db) => {
        const b = Object.values(db.battles)[0]!;
        return b.duel_state.opponentPool.map((c) => c.id);
      });
      assert.ok(oppPoolIds.includes('card-abyssal-emperor'));

      // 8. Verify Effect Registry directly alters deterministic resolveFormationClash & ignores unknown effects safely
      const testEffects: Record<string, DynamicEffectDef> = {
        'eff-crimson-surge': {
          effect_id: 'eff-crimson-surge',
          name: 'Crimson Surge',
          description_template: '+3 ATK & 50% Pierce',
          trigger_phase: 'PHASE_1_AUTO_CLASH',
          target: 'SELF_WARRIOR',
          params: { atkBoost: 3, piercePct: 50 },
          enabled: true,
        },
        'eff-shatter-thorn': {
          effect_id: 'eff-shatter-thorn',
          name: 'Shatter Thorn',
          description_template: '+2 On-Death ATK shard',
          trigger_phase: 'ON_DEATH',
          target: 'SELF_SENTINEL',
          params: { onDeathAtkShard: 2 },
          enabled: true,
        },
      };

      const baseDuel = createInitialColiseumState(INITIAL_DECK, {
        mode: '1v1',
        playerName: '@Tester',
        playerRank: 'E',
        playerWinStreak: 0,
      });

      const mkCard = (overrides: Partial<ArenaCard>): ArenaCard => ({
        id: 'tmp-1',
        name: 'Test Card',
        rarity: 'LEGENDARY',
        atk: 5,
        def: 3,
        maxHp: 10,
        currentHp: 10,
        special: 'Pierce',
        defeated: false,
        ...overrides,
      });

      const pForm: Record<'WARRIOR' | 'SENTINEL' | 'MAGE', ArenaCard> = {
        WARRIOR: mkCard({ id: 'pw', name: 'Empowered Warrior', atk: 5, effectId: 'eff-crimson-surge' }),
        SENTINEL: mkCard({ id: 'ps', name: 'Thorn Sentinel', atk: 2, def: 4, special: 'Shield', currentHp: 1, maxHp: 8, effectId: 'eff-shatter-thorn' }),
        MAGE: mkCard({ id: 'pm', name: 'Unknown Effect Mage', atk: 3, def: 3, special: 'Heal', effectId: 'eff-missing-unknown' }),
      };
      const oForm: Record<'WARRIOR' | 'SENTINEL' | 'MAGE', ArenaCard> = {
        WARRIOR: mkCard({ id: 'ow', name: 'Enemy Striker', atk: 8, def: 2, special: 'Double Attack' }),
        SENTINEL: mkCard({ id: 'os', name: 'Enemy Wall', atk: 2, def: 6, special: 'Shield', currentHp: 10, maxHp: 10 }),
        MAGE: mkCard({ id: 'om', name: 'Enemy Mage', atk: 2, def: 2, special: 'Heal' }),
      };

      const stateReady = {
        ...baseDuel,
        phase: 'REVEAL' as const,
        pendingPlayerFormation: pForm,
        pendingOpponentFormation: oForm,
      };
      const withoutEffects = resolveFormationClash(stateReady);
      const withEffects = resolveFormationClash(stateReady, { effectRegistry: testEffects });
      assert.ok(
        withEffects.opponentHp < withoutEffects.opponentHp ||
          withEffects.lastClash!.playerWarriorVsOppSentinel.damageToSentinel >
            withoutEffects.lastClash!.playerWarriorVsOppSentinel.damageToSentinel,
      );
      assert.ok(
        withEffects.lastClash!.triggeredEffects.some((t) => t.badge === 'CRIMSON SURGE'),
      );
    } finally {
      await close();
    }
  });
});

test('Telegram Bot Webhook: enforces admin/private-group auth, executes guided wizards, ban/unban, ascend, season/leaderboard resets & double-confirmed resetdb with backup', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ascended-admin-test-'));
  const dbFilePath = path.join(tempDir, 'ascended-db.json');

  await withAdminEnv(async () => {
    const store = new ServerStore(dbFilePath);
    const { baseUrl, close } = await startTestServer(store);
    try {
      const sendBot = async (
        fromId: number,
        chatId: number | string,
        chatType: string,
        textOrCallback: { text?: string; callbackData?: string },
        secret = WEBHOOK_SECRET,
      ) => {
        const update = textOrCallback.callbackData
          ? {
              update_id: 1,
              callback_query: {
                id: 'cbq-1',
                from: { id: fromId, username: 'user' },
                data: textOrCallback.callbackData,
                message: { message_id: 10, chat: { id: chatId, type: chatType } },
              },
            }
          : {
              update_id: 1,
              message: {
                message_id: 10,
                from: { id: fromId, username: 'user' },
                chat: { id: chatId, type: chatType },
                text: textOrCallback.text,
              },
            };
        const res = await fetch(`${baseUrl}/api/telegram/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Telegram-Bot-Api-Secret-Token': secret,
          },
          body: JSON.stringify(update),
        });
        return { status: res.status, json: (await res.json()) as { handled?: boolean; replies?: { text: string }[] } };
      };

      // 1. Register a normal player for gifting/ban/ascend tests
      const playerInit = makeSignedInitData(NORMAL_TG_ID, 'VictimHero');
      const pAuth = await fetch(`${baseUrl}/api/auth/telegram`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': playerInit },
        body: JSON.stringify({}),
      });
      assert.equal(pAuth.status, 200);
      const { sessionToken } = (await pAuth.json()) as { sessionToken: string };

      // 2. Reject invalid webhook secret -> 403
      const badSec = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '/admin' }, 'wrong-secret');
      assert.equal(badSec.status, 403);

      // 3. Silently ignore non-admin and public group messages (zero replies + logged to anticheat)
      const nonAdminPrivate = await sendBot(NORMAL_TG_ID, NORMAL_TG_ID, 'private', { text: '/admin' });
      assert.equal(nonAdminPrivate.status, 200);
      assert.equal(nonAdminPrivate.json.handled, false);
      assert.equal(nonAdminPrivate.json.replies?.length, 0);

      const adminPublicGroup = await sendBot(ADMIN_TG_ID, -100111222333, 'supergroup', { text: '/admin' });
      assert.equal(adminPublicGroup.status, 200);
      assert.equal(adminPublicGroup.json.handled, false);
      assert.equal(adminPublicGroup.json.replies?.length, 0);

      // 4. Secret admin group works!
      const secretGroupRes = await sendBot(ADMIN_TG_ID, Number(ADMIN_GROUP_ID), 'supergroup', { text: '/admin' });
      assert.equal(secretGroupRes.json.handled, true);
      assert.ok(secretGroupRes.json.replies?.[0]?.text.includes('ADMIN CONSOLE'));

      // 5. Guided /createeffect (inline clone + custom wizard)
      const cloneEff = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { callbackData: 'tpl:heal_core' });
      assert.ok(cloneEff.json.replies?.[0]?.text.includes('Effect Registered!'));

      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '/createeffect' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'Abyssal Drain' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'Drains +2 ATK from enemy' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'PHASE_1_AUTO_CLASH ENEMY' });
      const customEffEnd = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '{"hpDrain":2}' });
      assert.ok(customEffEnd.json.replies?.[0]?.text.includes('Effect Registered!'));

      // 6. Guided 8-step /createcard wizard
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '/createcard' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'Obsidian Seraph' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'MAGE' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'MYTHIC' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '4' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '5 4 13' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'seraph #7C3AED' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'eff-heal_core' });
      const cardDone = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', {
        text: '15 4 25 true Expose -1 DEF',
      });
      assert.ok(cardDone.json.replies?.[0]?.text.includes('Card Registered!'));

      // 7. Gift resources & check zero ledger drift
      const giftRes = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', {
        text: `/gift ${NORMAL_TG_ID} cores=250 insight=2 rp=150 reason=tournament`,
      });
      assert.ok(giftRes.json.replies?.[0]?.text.includes('Gift delivered'));

      const driftCheck = await store.readOnly((db) => {
        const pid = db.telegramIndex[String(NORMAL_TG_ID)]!;
        return checkLedgerDrift(db.players[pid]!, db.ledger);
      });
      assert.equal(driftCheck.hasDrift, false);

      // 8. Ban with confirmation -> blocks user auth & actions -> Unban restores
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: `/ban ${NORMAL_TG_ID} exploit test` });
      const banDone = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', {
        text: `CONFIRM BAN ${NORMAL_TG_ID}`,
      });
      assert.ok(banDone.json.replies?.[0]?.text.includes('Banned player'));

      const bannedAuth = await fetch(`${baseUrl}/api/player/me`, {
        headers: { Authorization: `Bearer ${sessionToken}`, 'X-Telegram-Init-Data': playerInit },
      });
      assert.equal(bannedAuth.status, 403);

      const unbanDone = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: `/unban ${NORMAL_TG_ID}` });
      assert.ok(unbanDone.json.replies?.[0]?.text.includes('unbanned'));

      const restoredAuth = await fetch(`${baseUrl}/api/player/me`, {
        headers: { Authorization: `Bearer ${sessionToken}`, 'X-Telegram-Init-Data': playerInit },
      });
      assert.equal(restoredAuth.status, 200);

      // 9. Ascend player bypassing Day 90/Top 50
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: `/ascend ${NORMAL_TG_ID} Sovereigns` });
      const ascendDone = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', {
        text: `CONFIRM ASCEND ${NORMAL_TG_ID}`,
      });
      assert.ok(ascendDone.json.replies?.[0]?.text.includes('manually promoted to ASCENDED'));

      // 10. Season Reset archives & preserves Ascended Gods
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '/season reset' });
      const seasonReset = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', {
        text: 'CONFIRM RESET SEASON',
      });
      assert.ok(seasonReset.json.replies?.[0]?.text.includes('Gods preserved: 1'));

      // 11. Double-confirmed /resetdb creates backup on disk, resets players, and preserves audit logs
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '/resetdb' });
      const resetStep1 = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', {
        text: 'CONFIRM FULL DB RESET',
      });
      assert.ok(resetStep1.json.replies?.[0]?.text.includes('Step 2/2'));
      const resetStep2 = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', {
        text: 'CONFIRM FULL DB RESET',
      });
      assert.ok(resetStep2.json.replies?.[0]?.text.includes('Full Database Reset Complete'));

      const postReset = await store.readOnly((db) => ({
        players: Object.keys(db.players).length,
        backups: db.db_backups,
        auditCount: db.admin_audit_logs.length,
        unauthorizedBotLogs: db.anticheat_logs.filter((l) => l.event_type === 'UNAUTHORIZED_ADMIN_BOT_COMMAND').length,
      }));
      assert.equal(postReset.players, 0);
      assert.equal(postReset.backups.length, 1);
      assert.ok(postReset.backups[0]!.file_path);
      const backupExists = await fs.stat(postReset.backups[0]!.file_path!).then(() => true).catch(() => false);
      assert.equal(backupExists, true);
      assert.ok(postReset.auditCount >= 6);
    } finally {
      await close();
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });
});

test('Admin Bot & API Upgrades: /help, /adminhelp, /cards pagination, /stats game config, /setprice PRICELESS, /giftitem, and 0-5★ + supply editing', async () => {
  await withAdminEnv(async () => {
    const { baseUrl, close } = await startTestServer();
    try {
      const adminInit = makeSignedInitData(ADMIN_TG_ID, 'CommanderAdmin');
      const playerInit = makeSignedInitData(NORMAL_TG_ID, 'StoreTarget');

      await fetch(`${baseUrl}/api/auth/telegram`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': playerInit },
        body: JSON.stringify({}),
      });

      const sendBot = async (text: string) => {
        const res = await fetch(`${baseUrl}/api/telegram/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Telegram-Bot-Api-Secret-Token': WEBHOOK_SECRET,
          },
          body: JSON.stringify({
            update_id: 99,
            message: {
              message_id: 99,
              from: { id: ADMIN_TG_ID, username: 'admin' },
              chat: { id: ADMIN_TG_ID, type: 'private' },
              text,
            },
          }),
        });
        return (await res.json()) as { handled?: boolean; replies?: { text: string }[] };
      };

      // 1. /help and /adminhelp
      const helpRes = await sendBot('/help');
      assert.equal(helpRes.handled, true);
      assert.ok(helpRes.replies?.[0]?.text.includes('ADMIN COMMAND GUIDE'));
      assert.ok(helpRes.replies?.[0]?.text.includes('/giftitem'));

      const adminHelpRes = await sendBot('/adminhelp');
      assert.ok(adminHelpRes.replies?.[0]?.text.includes('/setprice'));

      // 2. /cards 1 pagination + GET /api/admin/cards?page=1
      const cardsBot = await sendBot('/cards 1');
      assert.ok(cardsBot.replies?.[0]?.text.includes('GLOBAL CARDS REGISTRY (Page 1/'));

      const cardsApi = await fetch(`${baseUrl}/api/admin/cards?page=1`, {
        headers: { 'X-Telegram-Init-Data': adminInit },
      });
      assert.equal(cardsApi.status, 200);
      const cardsJson = (await cardsApi.json()) as { page: number; cards: unknown[]; totalCards: number };
      assert.equal(cardsJson.page, 1);
      assert.ok(cardsJson.cards.length > 0);

      // 3. /stats view & update + PUT /api/admin/game-config validation
      const statsView = await sendBot('/stats');
      assert.ok(statsView.replies?.[0]?.text.includes('GLOBAL GAME STATS'));

      const statsUpdate = await sendBot('/stats baseCoreHp=14 packPrice=35 perfectFitWarriorAtk=2');
      assert.ok(statsUpdate.replies?.[0]?.text.includes('Global Stats Updated!'));
      assert.ok(statsUpdate.replies?.[0]?.text.includes('Core HP: 14'));

      const badConfigRes = await fetch(`${baseUrl}/api/admin/game-config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': adminInit },
        body: JSON.stringify({ baseCoreHp: 999 }),
      });
      assert.equal(badConfigRes.status, 400);

      // 4. /editcard with 0-5 stars, motif, and supply=N
      const created = await fetch(`${baseUrl}/api/admin/cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': adminInit },
        body: JSON.stringify({
          id: 'card-star-test',
          name: 'Starlight Crab',
          classType: 'SENTINEL',
          rarity: 'RARE',
          starTier: 0,
          atk: 2,
          def: 5,
          hp: 11,
          artMotifKey: 'paperclip-crab',
        }),
      });
      assert.equal(created.status, 201);

      const editRes = await sendBot('/editcard card-star-test stars=3 motif=hoodie-void-kid supply=25');
      assert.ok(editRes.replies?.[0]?.text.includes('3★'));

      // 5. /setprice priceless & /giftitem
      const setPriceRes = await sendBot('/setprice extra-emotes priceless');
      assert.ok(setPriceRes.replies?.[0]?.text.includes('PRICELESS (0★)'));

      const giftItemRes = await sendBot(`/giftitem ${NORMAL_TG_ID} founder-bundle`);
      assert.ok(giftItemRes.replies?.[0]?.text.includes('GIFTED & unlocked'));
    } finally {
      await close();
    }
  });
});

test('Admin Bot Overhaul: button-driven Card Wizard, live inventory sync, Player Adjust/Flag/Mailbox, Bot CRUD, Global Stats, Audit Logs & <=64B callbacks', async () => {
  await withAdminEnv(async () => {
    const { baseUrl, store, close } = await startTestServer();
    try {
      const playerInit = makeSignedInitData(NORMAL_TG_ID, 'MailReceiver');
      const adminInit = makeSignedInitData(ADMIN_TG_ID, 'CommanderAdmin');
      const adminHeaders = { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': adminInit };
      const playerHeaders = { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': playerInit };

      await fetch(`${baseUrl}/api/auth/telegram`, {
        method: 'POST',
        headers: playerHeaders,
        body: JSON.stringify({}),
      });

      const sendUpdate = async (payload: Record<string, unknown>) => {
        const res = await fetch(`${baseUrl}/api/telegram/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Telegram-Bot-Api-Secret-Token': WEBHOOK_SECRET,
          },
          body: JSON.stringify({ update_id: Math.floor(Math.random() * 100000), ...payload }),
        });
        assert.equal(res.status, 200);
        return (await res.json()) as {
          handled?: boolean;
          replies?: Array<{
            text: string;
            replyMarkup?: {
              inline_keyboard?: Array<Array<{ text: string; callback_data?: string }>>;
            };
          }>;
        };
      };

      const sendMsg = (text: string, message_id = 101) =>
        sendUpdate({
          message: {
            message_id,
            from: { id: ADMIN_TG_ID, username: 'admin' },
            chat: { id: ADMIN_TG_ID, type: 'private' },
            text,
          },
        });

      const sendCb = (data: string) =>
        sendUpdate({
          callback_query: {
            id: `cb-${Math.random()}`,
            from: { id: ADMIN_TG_ID, username: 'admin' },
            message: {
              message_id: 202,
              chat: { id: ADMIN_TG_ID, type: 'private' },
            },
            data,
          },
        });

      const assertAllCallbacksUnder64B = (
        replies?: Array<{ replyMarkup?: { inline_keyboard?: Array<Array<{ callback_data?: string }>> } }>,
      ) => {
        for (const r of replies ?? []) {
          for (const row of r.replyMarkup?.inline_keyboard ?? []) {
            for (const btn of row) {
              if (btn.callback_data) {
                assert.ok(
                  Buffer.byteLength(btn.callback_data, 'utf8') <= 64,
                  `callback_data exceeds 64B: ${btn.callback_data}`,
                );
              }
            }
          }
        }
      };

      // 1. /admin menu & Help button
      const menuRes = await sendMsg('/admin');
      assertAllCallbacksUnder64B(menuRes.replies);
      assert.ok(menuRes.replies?.[0]?.replyMarkup?.inline_keyboard?.some((r) => r.some((b) => b.callback_data === 'bt:p:1')));

      const helpCb = await sendCb('menu:help');
      assertAllCallbacksUnder64B(helpCb.replies);
      assert.ok(helpCb.replies?.[0]?.text.includes('ADMIN COMMAND GUIDE'));

      // 2. Paginated Players list + Player Adjust + Gift + Flag
      const plPage = await sendCb('pl:p:1');
      assertAllCallbacksUnder64B(plPage.replies);
      assert.ok(plPage.replies?.[0]?.text.includes('PLAYERS'));

      const adjustRes = await fetch(`${baseUrl}/api/admin/players/${NORMAL_TG_ID}/adjust`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ coresDelta: 250, rpDelta: 45, insightDelta: 1, starsDelta: 100 }),
      });
      assert.equal(adjustRes.status, 200);

      const giftStoreRes = await fetch(`${baseUrl}/api/admin/store/gift`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ telegramId: String(NORMAL_TG_ID), itemId: 'living-card-art' }),
      });
      assert.equal(giftStoreRes.status, 200);

      const flagRes = await fetch(`${baseUrl}/api/admin/players/${NORMAL_TG_ID}/flag`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ flagged: true, reason: 'Manual verification check' }),
      });
      assert.equal(flagRes.status, 200);

      // 3. Player's /api/player/me and /api/player/mailbox immediately show adjustments & gifts
      const meRes = await fetch(`${baseUrl}/api/player/me`, { headers: playerHeaders });
      assert.equal(meRes.status, 200);
      const meJson = (await meRes.json()) as {
        player: { livingCardArt?: boolean; rp: number; cores: number };
        mailboxUnreadCount: number;
      };
      assert.equal(meJson.player.livingCardArt, true);
      assert.ok(meJson.mailboxUnreadCount >= 2);

      const mailRes = await fetch(`${baseUrl}/api/player/mailbox`, { headers: playerHeaders });
      assert.equal(mailRes.status, 200);
      const mailJson = (await mailRes.json()) as { notifications: Array<{ id: string; read: boolean }>; unreadCount: number };
      assert.ok(mailJson.unreadCount >= 2);

      // 4. Button-driven 8-Step Create Card Wizard (cw:*)
      await sendCb('menu:createcard');
      await sendCb('cw:nm:2');
      await sendCb('cw:cl:WARRIOR');
      await sendCb('cw:rr:MYTHIC');
      await sendCb('cw:st:4');
      await sendCb('cw:sp:mid');
      await sendCb('cw:ak:0');
      await sendCb('cw:ek:none');
      const confirmPrompt = await sendCb('cw:ws:lim50');
      assertAllCallbacksUnder64B(confirmPrompt.replies);
      assert.ok(confirmPrompt.replies?.[0]?.text.includes('CREATE CARD · CONFIRMATION SUMMARY'));

      const wizardConfirm = await sendCb('cw:ok');
      assert.ok(wizardConfirm.replies?.[0]?.text.includes('Card Registered!'));

      // 5. Edit card stats -> verify existing player card instance syncs cleanly
      const regSyncRes = await fetch(`${baseUrl}/api/admin/cards`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          id: 'card-starlight-sync',
          name: 'Original Knight',
          classType: 'WARRIOR',
          rarity: 'RARE',
          starTier: 1,
          atk: 4,
          def: 3,
          hp: 9,
          artMotifKey: 'paperclip-crab',
        }),
      });
      assert.equal(regSyncRes.status, 201);

      const giftCardRes = await fetch(`${baseUrl}/api/admin/gift`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          telegramId: String(NORMAL_TG_ID),
          cardId: 'card-starlight-sync',
        }),
      });
      assert.equal(giftCardRes.status, 200);

      const editSyncRes = await fetch(`${baseUrl}/api/admin/cards/card-starlight-sync`, {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ name: 'Synced Knight V2', atk: 6, def: 4, hp: 11, starTier: 4 }),
      });
      assert.equal(editSyncRes.status, 200);
      const editSyncJson = (await editSyncRes.json()) as { syncedInstances?: number };
      assert.equal(editSyncJson.syncedInstances, 1);

      const meSynced = await fetch(`${baseUrl}/api/player/me`, { headers: playerHeaders });
      const meSyncedJson = (await meSynced.json()) as { player: { deck: Array<{ name: string; atk: number; starTier?: number }> } };
      const syncedCard = meSyncedJson.player.deck.find((c) => c.name === 'Synced Knight V2');
      assert.ok(syncedCard);
      assert.equal(syncedCard.atk, 6);
      assert.equal(syncedCard.starTier, 4);

      // 6. Card instances inspection endpoint
      const instRes = await fetch(`${baseUrl}/api/admin/cards/card-starlight-sync/instances`, {
        headers: adminHeaders,
      });
      assert.equal(instRes.status, 200);
      const instJson = (await instRes.json()) as { instances: unknown[] };
      assert.equal(instJson.instances.length, 1);

      // 7. Bot CRUD + Telegram Bot pagination (bt:p:1) + Global Stats (gs:*) + Audit Logs (au:p:1)
      const botsMenu = await sendCb('bt:p:1');
      assertAllCallbacksUnder64B(botsMenu.replies);
      assert.ok(botsMenu.replies?.[0]?.text.includes('ARENA BOTS'));

      const createBotRes = await fetch(`${baseUrl}/api/admin/bots`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: '@CustomAdminBot',
          rank: 'D',
          difficulty: 'NORMAL',
          rp: 160,
          active: true,
        }),
      });
      assert.equal(createBotRes.status, 201);
      const createdBot = (await createBotRes.json()) as { bot: { bot_id: string; name: string } };
      assert.equal(createdBot.bot.name, '@CustomAdminBot');

      const editBotRes = await fetch(`${baseUrl}/api/admin/bots/${createdBot.bot.bot_id}`, {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ rank: 'C', difficulty: 'HARD', active: false }),
      });
      assert.equal(editBotRes.status, 200);

      const delBotRes = await fetch(`${baseUrl}/api/admin/bots/${createdBot.bot.bot_id}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delBotRes.status, 200);

      const gsView = await sendCb('menu:stats');
      assertAllCallbacksUnder64B(gsView.replies);
      assert.ok(gsView.replies?.[0]?.text.includes('Awakening HP'));

      const auditPage = await fetch(`${baseUrl}/api/admin/audit-logs?page=1`, {
        headers: adminHeaders,
      });
      assert.equal(auditPage.status, 200);
      const auditJson = (await auditPage.json()) as { logs: Array<{ action: string }> };
      assert.ok(auditJson.logs.length > 0);
    } finally {
      await close();
    }
  });
});

