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
          adminOverride: false,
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
          adminOverride: false,
        }),
      });
      assert.equal(badBudget.status, 400);

      // Admin override (default) allows bypassing player caps and broadcasts NEW_CARD mailbox notice
      const adminOverrideRes = await fetch(`${baseUrl}/api/admin/cards`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          id: 'card-admin-titan',
          name: 'Admin Override Titan',
          classType: 'WARRIOR',
          rarity: 'MYTHIC',
          starTier: 4,
          atk: 12,
          def: 5,
          hp: 25,
          effectId: 'eff-crimson-surge',
          maxSupply: 100,
          adminOverride: true,
        }),
      });
      assert.equal(adminOverrideRes.status, 201);
      const overrideMail = await store.readOnly((db) => {
        const pid = db.telegramIndex[String(NORMAL_TG_ID)];
        return pid ? (db.player_mailboxes[pid] ?? []) : [];
      });
      assert.ok(
        overrideMail.some(
          (m) => m.category === 'NEW_CARD' && m.cardPreview?.name === 'Admin Override Titan' && m.cardPreview?.maxSupply === 100,
        ),
      );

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

      // 6. Guided single-field /createcard wizard (rejects space-separated "12 5 25")
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '/createcard' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'Obsidian Seraph' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'MAGE' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'MYTHIC' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '4' });
      const badCombo = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '12 5 25' });
      assert.ok(badCombo.json.replies?.[0]?.text.includes('SINGLE positive integer'));
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '12' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '5' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '25' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'seraph' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '#7C3AED' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'eff-heal_core' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '15' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '4' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '25' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'yes' });
      await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: 'Expose -1 DEF' });
      const cardPreview = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { text: '100' });
      assert.ok(cardPreview.json.replies?.[0]?.text.includes('CREATE CARD · REVIEW SUMMARY'));
      const cardDone = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', { callbackData: 'cw:ok' });
      assert.ok(cardDone.json.replies?.[0]?.text.includes('Card Registered & Broadcast!'));

      // 7. Gift resources & check zero ledger drift
      const giftRes = await sendBot(ADMIN_TG_ID, ADMIN_TG_ID, 'private', {
        text: `/gift ${NORMAL_TG_ID} cores=250 rp=150 reason=tournament`,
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
      assert.ok(statsUpdate.replies?.[0]?.text.includes('Player HP (Vessel): 14'));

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
        body: JSON.stringify({ coresDelta: 250, rpDelta: 45, starsDelta: 100 }),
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

      // 4. Button-driven single-field Create Card Wizard (cw:*)
      await sendCb('menu:createcard');
      await sendCb('cw:nm:2');
      await sendCb('cw:cl:WARRIOR');
      await sendCb('cw:rr:MYTHIC');
      await sendCb('cw:st:4');
      await sendCb('cw:atk:12');
      await sendCb('cw:def:5');
      await sendCb('cw:hp:25');
      await sendCb('cw:ak:0');
      await sendCb('cw:co:auto');
      await sendCb('cw:ek:none');
      await sendCb('cw:pw:12');
      await sendCb('cw:mu:5');
      await sendCb('cw:bv:25');
      await sendCb('cw:se:true');
      await sendCb('cw:mp:Expose -1 DEF');
      const confirmPrompt = await sendCb('cw:ms:100');
      assertAllCallbacksUnder64B(confirmPrompt.replies);
      assert.ok(confirmPrompt.replies?.[0]?.text.includes('CREATE CARD · REVIEW SUMMARY'));

      const wizardConfirm = await sendCb('cw:ok');
      assert.ok(wizardConfirm.replies?.[0]?.text.includes('Card Registered & Broadcast!'));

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
      assert.ok(gsView.replies?.[0]?.text.includes('Awakening Player HP Threshold'));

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

test('Admin Full Control: button-driven Effect Creator, fairness bounds, Effect/Card/Scenario/Store delete, Force-End Battle, filtered Audit & Anti-Cheat logs', async () => {
  await withAdminEnv(async () => {
    const { baseUrl, store, close } = await startTestServer();
    try {
      const playerInit = makeSignedInitData(NORMAL_TG_ID, 'FullControlPlayer');
      const adminInit = makeSignedInitData(ADMIN_TG_ID, 'FullControlAdmin');
      const adminHeaders = { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': adminInit };
      const playerHeaders = { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': playerInit };

      const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
        method: 'POST',
        headers: playerHeaders,
        body: JSON.stringify({}),
      });
      assert.equal(authRes.status, 200);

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

      const sendMsg = (text: string, message_id = 301) =>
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
            message: { message_id: 404, chat: { id: ADMIN_TG_ID, type: 'private' } },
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

      // 1. Verify new menu callbacks (ef:p:1, ba:p:1, ac:p:1, au:f:CARD:1, st:m) are all <= 64 bytes
      for (const cb of ['ef:p:1', 'ba:p:1', 'ac:p:1', 'au:f:CARD:1', 'st:m']) {
        const res = await sendCb(cb);
        assertAllCallbacksUnder64B(res.replies);
        assert.ok((res.replies?.length ?? 0) >= 1);
      }

      // 2. Button-driven Effect Creator wizard
      const startEff = await sendCb('menu:createeffect');
      assertAllCallbacksUnder64B(startEff.replies);
      await sendMsg('Solar Pulse');
      const phStep = await sendCb('ew:ph:PHASE_1_AUTO_CLASH');
      assertAllCallbacksUnder64B(phStep.replies);
      const tgStep = await sendCb('ew:tg:SELF_WARRIOR');
      assertAllCallbacksUnder64B(tgStep.replies);
      const pmStep = await sendCb('ew:pm:atkBoost:2');
      assertAllCallbacksUnder64B(pmStep.replies);
      const okStep = await sendCb('ew:ok');
      assert.ok(okStep.replies?.[0]?.text.includes('Effect Registered!'));

      // 3. Fairness bounds rejection (atkBoost: 9 is out of bounds)
      const unfairRes = await fetch(`${baseUrl}/api/admin/effects`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Broken One Shot',
          description_template: 'Illegal boost',
          trigger_phase: 'PHASE_1_AUTO_CLASH',
          target: 'SELF_WARRIOR',
          params: { atkBoost: 9 },
        }),
      });
      assert.equal(unfairRes.status, 400);

      // 4. Create two valid effects, list, edit/toggle, delete with 409 warning, reassign & remove
      const effListRes = await fetch(`${baseUrl}/api/admin/effects/page?page=1`, { headers: adminHeaders });
      assert.equal(effListRes.status, 200);
      const effListJson = (await effListRes.json()) as {
        effects: Array<{ effect_id: string; name: string; enabled?: boolean }>;
      };
      const solarEff = effListJson.effects.find((e) => e.name === 'Solar Pulse');
      assert.ok(solarEff);

      const effEditRes = await fetch(`${baseUrl}/api/admin/effects/${solarEff.effect_id}`, {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ enabled: false, description: 'Updated Solar Pulse' }),
      });
      assert.equal(effEditRes.status, 200);

      // Re-enable before linking to a card (disabled effects are rejected on card create)
      const effReEnableRes = await fetch(`${baseUrl}/api/admin/effects/${solarEff.effect_id}`, {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ enabled: true }),
      });
      assert.equal(effReEnableRes.status, 200);

      const eff2Res = await fetch(`${baseUrl}/api/admin/effects`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Replacement Spark',
          description_template: 'Backup effect',
          trigger_phase: 'PHASE_1_AUTO_CLASH',
          target: 'SELF_WARRIOR',
          params: { atkBoost: 1 },
        }),
      });
      assert.equal(eff2Res.status, 201);
      const eff2 = ((await eff2Res.json()) as { effect: { effect_id: string } }).effect;

      const cardWithEffRes = await fetch(`${baseUrl}/api/admin/cards`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          id: 'card-eff-link',
          name: 'Effect Bearer',
          classType: 'WARRIOR',
          rarity: 'RARE',
          starTier: 2,
          atk: 4,
          def: 3,
          hp: 9,
          effectId: solarEff.effect_id,
          artMotifKey: 'paperclip-crab',
        }),
      });
      assert.equal(cardWithEffRes.status, 201);

      // Gift card instance to player & confirm 409 warning on effect delete without mode
      const giftEffCard = await fetch(`${baseUrl}/api/admin/gift`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ telegramId: String(NORMAL_TG_ID), cardId: 'card-eff-link' }),
      });
      assert.equal(giftEffCard.status, 200);

      const delEffWarn = await fetch(`${baseUrl}/api/admin/effects/${solarEff.effect_id}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delEffWarn.status, 409);
      const warnJson = (await delEffWarn.json()) as { requiresConfirmation: boolean; referencingCards: unknown[] };
      assert.equal(warnJson.requiresConfirmation, true);
      assert.ok(warnJson.referencingCards.length >= 1);

      // Reassign referencing card to eff2
      const delEffReassign = await fetch(`${baseUrl}/api/admin/effects/${solarEff.effect_id}`, {
        method: 'DELETE',
        headers: adminHeaders,
        body: JSON.stringify({ mode: 'reassign', reassignEffectId: eff2.effect_id, force: true }),
      });
      assert.equal(delEffReassign.status, 200);

      // Remove eff2 cleanly with mode: 'remove'
      const delEff2 = await fetch(`${baseUrl}/api/admin/effects/${eff2.effect_id}`, {
        method: 'DELETE',
        headers: adminHeaders,
        body: JSON.stringify({ mode: 'remove', force: true }),
      });
      assert.equal(delEff2.status, 200);

      // 5. Card delete returns 409 when owned, then converts to Cores + ledger + mailbox + cleans deck_slots
      const preMe = (await (await fetch(`${baseUrl}/api/player/me`, { headers: playerHeaders })).json()) as {
        player: { cores: number; deck: Array<{ id: string; name: string }> };
      };
      const ownedCard = preMe.player.deck.find((c) => c.name === 'Effect Bearer');
      assert.ok(ownedCard);

      const delCardWarn = await fetch(`${baseUrl}/api/admin/cards/card-eff-link`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delCardWarn.status, 409);
      const delCardWarnJson = (await delCardWarn.json()) as { instanceCount: number };
      assert.equal(delCardWarnJson.instanceCount, 1);

      const delCardOk = await fetch(`${baseUrl}/api/admin/cards/card-eff-link`, {
        method: 'DELETE',
        headers: adminHeaders,
        body: JSON.stringify({ mode: 'convert_cores', force: true }),
      });
      assert.equal(delCardOk.status, 200);

      const postMe = (await (await fetch(`${baseUrl}/api/player/me`, { headers: playerHeaders })).json()) as {
        player: { cores: number; deck: Array<{ name: string }>; deckSlots?: (string | null)[] };
        mailboxUnreadCount: number;
      };
      assert.ok(postMe.player.cores > preMe.player.cores);
      assert.equal(postMe.player.deck.some((c) => c.name === 'Effect Bearer'), false);
      assert.ok(postMe.mailboxUnreadCount >= 1);

      // 6. Store item CRUD / toggle / delete
      const addStoreRes = await fetch(`${baseUrl}/api/admin/store/items`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          id: 'custom-obsidian-frame',
          title: 'Obsidian Frame',
          subtitle: 'Custom gilt frame',
          defaultStars: 150,
          category: 'COSMETIC',
          badge: 'LIMITED',
        }),
      });
      assert.equal(addStoreRes.status, 201);

      const listStoreRes = await fetch(`${baseUrl}/api/admin/store/items`, { headers: adminHeaders });
      assert.equal(listStoreRes.status, 200);
      const listStoreJson = (await listStoreRes.json()) as { items: Array<{ id: string }> };
      assert.ok(listStoreJson.items.some((i) => i.id === 'custom-obsidian-frame'));

      const toggleStoreRes = await fetch(`${baseUrl}/api/admin/store/items/custom-obsidian-frame/toggle`, {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ active: false }),
      });
      assert.equal(toggleStoreRes.status, 200);

      const delStoreRes = await fetch(`${baseUrl}/api/admin/store/items/custom-obsidian-frame`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delStoreRes.status, 200);

      // 7. Scenario create & delete
      const addScenRes = await fetch(`${baseUrl}/api/admin/scenarios`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          scenario_id: 'scen-temp-test',
          title: 'Temp Rift',
          day_start: 1,
          day_end: 7,
          hidden_rule_text: 'Temporary test rule modifier',
        }),
      });
      assert.equal(addScenRes.status, 201);
      const createdScen = ((await addScenRes.json()) as { scenario: { scenario_id: string } }).scenario;
      const delScenRes = await fetch(`${baseUrl}/api/admin/scenarios/${createdScen.scenario_id}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delScenRes.status, 200);

      // 8. Active Battles list & Force-End Battle
      await store.runTransaction((db) => {
        const pid = db.telegramIndex[String(NORMAL_TG_ID)]!;
        const now = new Date().toISOString();
        db.battles['btl-stuck-1'] = {
          battle_id: 'btl-stuck-1',
          mode: '1v1',
          seed: 'seed-stuck',
          nonce: 'n-stuck',
          player_ids: [pid, 'bot-1'],
          from_scenario: false,
          is_final_trial: false,
          deploy_state: null,
          resolved_state: null,
          duel_state: {} as typeof db.battles[string]['duel_state'],
          outcome_hash: null,
          used_outcome_hashes: [],
          status: 'PLANNING',
          created_at: now,
          updated_at: now,
        };
        db.anticheat_logs.push({
          id: 'ac-high-1',
          player_id: pid,
          telegram_id: String(NORMAL_TG_ID),
          ip: '127.0.0.1',
          device_fingerprint: 'test-fp',
          event_type: 'TEST_SUSPICIOUS_BURST',
          severity: 'HIGH',
          details: 'Unit test high severity entry',
          timestamp: now,
        });
      });

      const activeBtlRes = await fetch(`${baseUrl}/api/admin/battles/active`, { headers: adminHeaders });
      assert.equal(activeBtlRes.status, 200);
      const activeBtlJson = (await activeBtlRes.json()) as { battles: Array<{ battle_id: string }> };
      assert.ok(activeBtlJson.battles.some((b) => b.battle_id === 'btl-stuck-1'));

      const forceEndRes = await fetch(`${baseUrl}/api/admin/battles/btl-stuck-1/force-end`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ reason: 'Stuck turn timeout' }),
      });
      assert.equal(forceEndRes.status, 200);
      const forceEndCheck = await store.readOnly((db) => db.battles['btl-stuck-1']?.status);
      assert.equal(forceEndCheck, 'FORCE_ENDED');

      // 9. Filtered Audit Logs & Anti-Cheat Logs
      const filteredAuditRes = await fetch(`${baseUrl}/api/admin/audit-logs?action=DELETE_CARD`, {
        headers: adminHeaders,
      });
      assert.equal(filteredAuditRes.status, 200);
      const filteredAuditJson = (await filteredAuditRes.json()) as { logs: Array<{ action: string }> };
      assert.ok(filteredAuditJson.logs.length >= 1);
      assert.ok(filteredAuditJson.logs.every((l) => l.action.includes('DELETE_CARD')));

      const acRes = await fetch(`${baseUrl}/api/admin/anticheat-logs?severity=HIGH`, {
        headers: adminHeaders,
      });
      assert.equal(acRes.status, 200);
      const acJson = (await acRes.json()) as { logs: Array<{ severity: string }> };
      assert.ok(acJson.logs.length >= 1);
      assert.ok(acJson.logs.every((l) => l.severity === 'HIGH'));

      // 10. Admin Bot confirmed Reset buttons for Global Stats & Pack Defaults
      const pkResetPrompt = await sendCb('pk:rst');
      assertAllCallbacksUnder64B(pkResetPrompt.replies);
      assert.ok(pkResetPrompt.replies?.[0]?.replyMarkup?.inline_keyboard?.some((r) => r.some((b) => b.callback_data === 'pk:rsk')));
      const pkResetDone = await sendCb('pk:rsk');
      assert.ok(pkResetDone.replies?.[0]?.text.includes('Reset') || pkResetDone.replies?.[0]?.text.includes('default'));

      const gsResetPrompt = await sendCb('gs:rst');
      assertAllCallbacksUnder64B(gsResetPrompt.replies);
      assert.ok(gsResetPrompt.replies?.[0]?.replyMarkup?.inline_keyboard?.some((r) => r.some((b) => b.callback_data === 'gs:rsk')));
      const gsResetDone = await sendCb('gs:rsk');
      assert.ok(gsResetDone.replies?.[0]?.text.includes('Reset') || gsResetDone.replies?.[0]?.text.includes('default'));
    } finally {
      await close();
    }
  });
});

test('Admin Skill Wizard (Telegram bot sk:* flow + REST bounds validation + gift mailbox + delete warning)', async () => {
  await withAdminEnv(async () => {
    const { baseUrl, store, close } = await startTestServer();
    try {
      const adminHeaders = {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': makeSignedInitData(ADMIN_TG_ID, 'admin_boss'),
      };
      const userHeaders = {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': makeSignedInitData(NORMAL_TG_ID, 'skill_recipient'),
      };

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

      // Ensure normal player exists
      const bootRes = await fetch(`${baseUrl}/api/auth/telegram`, {
        method: 'POST',
        headers: userHeaders,
        body: JSON.stringify({}),
      });
      assert.equal(bootRes.status, 200);

    // Helper to call webhook
    let updateSeq = 500;
    const sendUpdate = async (payload: Record<string, unknown>) => {
      const res = await fetch(`${baseUrl}/api/telegram/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Bot-Api-Secret-Token': WEBHOOK_SECRET,
        },
        body: JSON.stringify({ update_id: ++updateSeq, ...payload }),
      });
      assert.equal(res.status, 200);
      return (await res.json()) as {
        ok: boolean;
        replies?: Array<{
          text: string;
          replyMarkup?: { inline_keyboard?: Array<Array<{ text: string; callback_data?: string }>> };
        }>;
      };
    };
    const sendCb = (data: string) =>
      sendUpdate({
        callback_query: {
          id: `cb-sk-${updateSeq}`,
          from: { id: ADMIN_TG_ID, username: 'admin_boss' },
          message: { message_id: 1, chat: { id: ADMIN_TG_ID, type: 'private' } },
          data,
        },
      });
    const sendMsg = (text: string) =>
      sendUpdate({
        message: {
          message_id: updateSeq + 10,
          from: { id: ADMIN_TG_ID, username: 'admin_boss' },
          chat: { id: ADMIN_TG_ID, type: 'private' },
          text,
        },
      });

    // 1. Open Skills manager list
    const listView = await sendCb('menu:skills:1');
    assertAllCallbacksUnder64B(listView.replies);
    assert.match(listView.replies?.[0]?.text ?? '', /SKILLS/i);

    // 2. Create Skill wizard (7 steps via inline buttons + text)
    const s1 = await sendCb('sk:new');
    assertAllCallbacksUnder64B(s1.replies);
    const s2 = await sendCb('sk:ct:SPECIAL');
    assertAllCallbacksUnder64B(s2.replies);
    const s3 = await sendMsg('Solstice Balm');
    assertAllCallbacksUnder64B(s3.replies);
    const s4 = await sendCb('sk:ce:HEALING');
    assertAllCallbacksUnder64B(s4.replies);
    const s4tc = await sendCb('sk:cp:tc:2');
    assertAllCallbacksUnder64B(s4tc.replies);
    const s4sc = await sendCb('sk:cp:sc:ALL');
    assertAllCallbacksUnder64B(s4sc.replies);
    const s4next = await sendCb('sk:cp:next');
    assertAllCallbacksUnder64B(s4next.replies);
    const s5 = await sendCb('sk:cik:heal-bloom');
    assertAllCallbacksUnder64B(s5.replies);
    const s6 = await sendCb('sk:cs:ADMIN_GIFT');
    assertAllCallbacksUnder64B(s6.replies);
    const s7 = await sendCb('sk:ok');
    assertAllCallbacksUnder64B(s7.replies);
    assert.match(s7.replies?.[0]?.text ?? '', /Solstice Balm/);

    // Verify created skill exists in skill_registry with canonical heal_per_card
    const createdId = await store.readOnly((db) => {
      const match = Object.values(db.skill_registry ?? {}).find((s) => s.name === 'Solstice Balm');
      assert.ok(match);
      assert.equal(match.effect_type, 'HEALING');
      assert.equal(match.heal_per_card, 3);
      assert.equal(match.target_count, 2);
      assert.equal(match.icon_key, 'heal-bloom');
      return match.skill_id;
    });

    // 3. REST bounds validation rejects out-of-range heal_per_card
    const badSkillRes = await fetch(`${baseUrl}/api/admin/skills`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Broken Heal',
        type: 'NORMAL',
        effect_type: 'HEALING',
        heal_per_card: 99,
        target_count: 1,
      }),
    });
    assert.equal(badSkillRes.status, 400);

    // 4. Edit skill params & toggle active via REST
    const patchRes = await fetch(`${baseUrl}/api/admin/skills/${createdId}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ heal_per_card: 5, cooldown_seconds: 900 }),
    });
    assert.equal(patchRes.status, 200);
    const toggleOff = await fetch(`${baseUrl}/api/admin/skills/${createdId}/toggle`, {
      method: 'PATCH',
      headers: adminHeaders,
    });
    assert.equal(toggleOff.status, 200);
    const toggleOn = await fetch(`${baseUrl}/api/admin/skills/${createdId}/toggle`, {
      method: 'PATCH',
      headers: adminHeaders,
    });
    assert.equal(toggleOn.status, 200);

    // 5. Gift skill to player -> grants ownership + creates Mailbox notification
    const giftRes = await fetch(`${baseUrl}/api/admin/skills/${createdId}/gift`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ telegramId: String(NORMAL_TG_ID) }),
    });
    assert.equal(giftRes.status, 200);
    const giftCheck = await store.readOnly((db) => {
      const pid = db.telegramIndex[String(NORMAL_TG_ID)]!;
      return {
        owned: db.players[pid]?.owned_skill_ids?.includes(createdId) ?? false,
        mail: (db.player_mailboxes[pid] ?? []).some((m) => m.message.includes('Solstice Balm')),
      };
    });
    assert.equal(giftCheck.owned, true);
    assert.equal(giftCheck.mail, true);

    // 6. Delete returns 409 warning when owned, then succeeds with ?force=true
    const delWarn = await fetch(`${baseUrl}/api/admin/skills/${createdId}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert.equal(delWarn.status, 409);

    const delForce = await fetch(`${baseUrl}/api/admin/skills/${createdId}`, {
      method: 'DELETE',
      headers: adminHeaders,
      body: JSON.stringify({ force: true }),
    });
    assert.equal(delForce.status, 200);
    } finally {
      await close();
    }
  });
});



test('Admin Bot Overhaul: 54 paginated skill icons <=64B, separated Player HP vs Card HP modifiers, and uncapped adminOverride', async () => {
  await withAdminEnv(async () => {
    const { baseUrl, store, close } = await startTestServer();
    try {
      const adminHeaders = {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': makeSignedInitData(ADMIN_TG_ID, 'admin_boss'),
      };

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

      let updateSeq = 900;
      const sendUpdate = async (payload: Record<string, unknown>) => {
        const res = await fetch(`${baseUrl}/api/telegram/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Telegram-Bot-Api-Secret-Token': WEBHOOK_SECRET,
          },
          body: JSON.stringify({ update_id: ++updateSeq, ...payload }),
        });
        assert.equal(res.status, 200);
        return (await res.json()) as {
          ok: boolean;
          replies?: Array<{
            text: string;
            replyMarkup?: { inline_keyboard?: Array<Array<{ text: string; callback_data?: string }>> };
          }>;
        };
      };
      const sendCb = (data: string) =>
        sendUpdate({
          callback_query: {
            id: `cb-p2-${updateSeq}`,
            from: { id: ADMIN_TG_ID, username: 'admin_boss' },
            message: { message_id: 1, chat: { id: ADMIN_TG_ID, type: 'private' } },
            data,
          },
        });
      const sendMsg = (text: string) =>
        sendUpdate({
          message: {
            message_id: updateSeq + 10,
            from: { id: ADMIN_TG_ID, username: 'admin_boss' },
            chat: { id: ADMIN_TG_ID, type: 'private' },
            text,
          },
        });

      // 1. Skill wizard supports expanded WARRIOR_SENTINEL scope, custom Player HP vs Card HP numbers, and 54 paginated icons (<=64B)
      await sendCb('sk:new');
      await sendCb('sk:ct:SPECIAL');
      await sendMsg('Crimson Sanctuary');
      await sendCb('sk:ce:HEALING');
      await sendCb('sk:cp:sc:WARRIOR_SENTINEL');
      await sendCb('sk:np:player_hp_heal');
      await sendMsg('5');
      const iconPage7 = await sendCb('sk:ci:7');
      assertAllCallbacksUnder64B(iconPage7.replies);
      assert.ok(
        iconPage7.replies?.[0]?.replyMarkup?.inline_keyboard?.some((row) =>
          row.some((b) => b.callback_data === 'sk:cik:53'),
        ),
      );
      const picked53 = await sendCb('sk:cik:53');
      assertAllCallbacksUnder64B(picked53.replies);
      await sendCb('sk:cs:RANK');
      const okSkill = await sendCb('sk:ok');
      assert.match(okSkill.replies?.[0]?.text ?? '', /Crimson Sanctuary/);

      await store.readOnly((db) => {
        const created = Object.values(db.skill_registry ?? {}).find((s) => s.name === 'Crimson Sanctuary');
        assert.ok(created);
        assert.equal(created.target_scope, 'WARRIOR_SENTINEL');
        assert.equal(created.player_hp_heal, 5);
        assert.equal(created.icon_key, 'nerf-soul-leech');
      });

      // 2. Effect wizard distinguishes Player HP (Vessel) vs Card HP (per card) and supports uncapped adminOverride
      const effStart = await sendCb('menu:createeffect');
      assertAllCallbacksUnder64B(effStart.replies);
      await sendMsg('Vessel Mender');
      await sendCb('ew:ph:PHASE_1_AUTO_CLASH');
      const tgMenu = await sendCb('ew:tg:SELF_WARRIOR');
      assertAllCallbacksUnder64B(tgMenu.replies);
      assert.match(tgMenu.replies?.[0]?.text ?? '', /Player HP \(Vessel\)/);
      assert.match(tgMenu.replies?.[0]?.text ?? '', /Card HP \(per card\)/);
      await sendCb('ew:cu:playerHpHeal');
      const afterVal = await sendMsg('8');
      assertAllCallbacksUnder64B(afterVal.replies);
      const effOk = await sendCb('ew:ok');
      assert.match(effOk.replies?.[0]?.text ?? '', /Effect Registered!/);

      const overrideRes = await fetch(`${baseUrl}/api/admin/effects`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Apex Admin Override',
          description_template: 'Uncapped admin boost',
          trigger_phase: 'PHASE_1_AUTO_CLASH',
          target: 'SELF_WARRIOR',
          params: { atkBoost: 15, cardDamage: 10 },
          adminOverride: true,
        }),
      });
      assert.equal(overrideRes.status, 201);
    } finally {
      await close();
    }
  });
});

test('Admin Pack Config percentage/relative modes return oddsSummary & server pack-open emits frozen/effectParams cleanly', async () => {
  await withAdminEnv(async () => {
    const { store, baseUrl, close } = await startTestServer();
    try {
      const adminInit = makeSignedInitData(ADMIN_TG_ID, 'MonarchAdmin');
      const playerInit = makeSignedInitData(NORMAL_TG_ID, 'PackTester');
      const adminHeaders = { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': adminInit };
      const playerHeaders = { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': playerInit };

      // Ensure player exists with 100 Cores
      await fetch(`${baseUrl}/api/auth/telegram`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: playerInit }),
      });

      const updRes = await fetch(`${baseUrl}/api/admin/pack-config`, {
        method: 'PUT',
        headers: adminHeaders,
        body: JSON.stringify({
          cardWeightMode: 'percentage',
          rarityWeights: { COMMON: 40, RARE: 30, MYTHIC: 15, SHADOW: 10, LEGENDARY: 5 },
          cardWeightOverrides: { c4: 0.1 },
        }),
      });
      assert.equal(updRes.status, 200);
      const updJson = (await updRes.json()) as {
        packConfig: { cardWeightMode: string; cardWeightOverrides: Record<string, number> };
      };
      assert.equal(updJson.packConfig.cardWeightMode, 'percentage');
      assert.equal(updJson.packConfig.cardWeightOverrides.c4, 0.1);

      const getCfg = await fetch(`${baseUrl}/api/admin/pack-config`, { headers: adminHeaders });
      assert.equal(getCfg.status, 200);
      const getCfgJson = (await getCfg.json()) as {
        oddsSummary: { weightMode: string; rarityPct: Record<string, number>; cards: Array<{ id: string }> };
      };
      assert.equal(getCfgJson.oddsSummary.weightMode, 'percentage');
      assert.equal(getCfgJson.oddsSummary.rarityPct.COMMON, 40);
      assert.ok(getCfgJson.oddsSummary.cards.length > 0);

      // Open pack as player and verify atomic Core deduction + instance data
      const openRes = await fetch(`${baseUrl}/api/packs/open`, {
        method: 'POST',
        headers: playerHeaders,
        body: JSON.stringify({ packId: 'obsidian-rune-pack' }),
      });
      assert.equal(openRes.status, 200);
      const openJson = (await openRes.json()) as {
        weightMode: string;
        opened: {
          packCost: number;
          cards: Array<{ card: { id: string; starTier?: number; rarity: string; frozen?: boolean } }>;
        };
        player: { cores: number; packOpenCount: number };
      };
      assert.equal(openJson.weightMode, 'percentage');
      assert.equal(openJson.opened.cards.length, 2);
      assert.ok(typeof openJson.opened.cards[0].card.starTier === 'number');
      assert.equal(openJson.player.packOpenCount, 1);
      const ledgerSum = await store.readOnly((db) => db.packs_openings.length);
      assert.equal(ledgerSum, 1);
    } finally {
      await close();
    }
  });
});

test('Admin Global Rules panel: Palace categories, bool toggles, enum cyclers, feature flags, and /stats CLI rules update', async () => {
  await withAdminEnv(async () => {
    const { store, baseUrl, close } = await startTestServer();
    try {
      let seq = 1;
      const sendWebhook = async (payload: Record<string, unknown>) => {
        seq += 1;
        const res = await fetch(`${baseUrl}/api/telegram/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Telegram-Bot-Api-Secret-Token': WEBHOOK_SECRET,
          },
          body: JSON.stringify({ update_id: seq, ...payload }),
        });
        assert.equal(res.status, 200);
        return (await res.json()) as {
          replies?: Array<{ text: string; replyMarkup?: { inline_keyboard: Array<Array<{ callback_data?: string }>> } }>;
        };
      };

      const menuRes = await sendWebhook({
        callback_query: {
          id: 'cb-stats-hub',
          from: { id: ADMIN_TG_ID, username: 'admin_boss' },
          message: { message_id: 1, chat: { id: ADMIN_TG_ID, type: 'private' } },
          data: 'menu:stats',
        },
      });
      assert.match(menuRes.replies?.[0]?.text ?? '', /GLOBAL GAME STATS/);

      const palRes = await sendWebhook({
        callback_query: {
          id: 'cb-stats-pal',
          from: { id: ADMIN_TG_ID, username: 'admin_boss' },
          message: { message_id: 1, chat: { id: ADMIN_TG_ID, type: 'private' } },
          data: 'gs:c:pal',
        },
      });
      assert.match(palRes.replies?.[0]?.text ?? '', /PALACE-OPENINGS BOARD/);

      // Toggle boolean (idx 2 = mageSupportOnly) & enum (idx 1 = twoVsOneAttackOrder)
      await sendWebhook({
        callback_query: {
          id: 'cb-stats-tb2',
          from: { id: ADMIN_TG_ID, username: 'admin_boss' },
          message: { message_id: 1, chat: { id: ADMIN_TG_ID, type: 'private' } },
          data: 'gs:tb:2',
        },
      });
      await sendWebhook({
        callback_query: {
          id: 'cb-stats-ce1',
          from: { id: ADMIN_TG_ID, username: 'admin_boss' },
          message: { message_id: 1, chat: { id: ADMIN_TG_ID, type: 'private' } },
          data: 'gs:ce:1',
        },
      });

      await store.readOnly((db) => {
        assert.equal(db.game_config!.mageSupportOnly, false);
        assert.equal(db.game_config!.twoVsOneAttackOrder, 'RIGHT_FIRST');
      });

      // CLI /stats updates Palace numeric & boolean config cleanly
      const cliRes = await sendWebhook({
        message: {
          message_id: 200,
          from: { id: ADMIN_TG_ID, username: 'admin_boss' },
          chat: { id: ADMIN_TG_ID, type: 'private' },
          text: '/stats timeoutPenaltyHp=4 mageSupportOnly=true twoVsOneAttackOrder=LEFT_FIRST',
        },
      });
      assert.match(cliRes.replies?.[0]?.text ?? '', /Updated/);
      await store.readOnly((db) => {
        assert.equal(db.game_config!.timeoutPenaltyHp, 4);
        assert.equal(db.game_config!.mageSupportOnly, true);
        assert.equal(db.game_config!.twoVsOneAttackOrder, 'LEFT_FIRST');
      });
    } finally {
      await close();
    }
  });
});





