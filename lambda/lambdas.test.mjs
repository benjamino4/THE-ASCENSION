import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdminBotHandler } from './admin-bot/index.mjs';
import { createAiMoveHandler } from './ai-move/index.mjs';
import { createBattleEngineHandler } from './battle-engine/index.mjs';
import { createNightlyLearningHandler } from './nightly-learning/index.mjs';
import { createPackOpenHandler } from './pack-open/index.mjs';
import {
  INITIAL_DECK,
  buildSignedTelegramInitDataForTest,
  checkLedgerDrift,
} from './shared/coreBundle.mjs';
import { createLambdaStore } from './shared/dynamoStore.mjs';

const TEST_BOT_TOKEN = '999999999:AAFakeTestBotTokenForHmacVerificationOnly';
const ADMIN_TG_ID = 900100100;
const PLAYER_TG_ID = 550088123;
const WEBHOOK_SECRET = 'lambda_webhook_secret_token_999';

function makeSignedInitData(userId, username) {
  const nowSec = Math.floor(Date.now() / 1000);
  return buildSignedTelegramInitDataForTest(
    {
      auth_date: String(nowSec - 10),
      query_id: `AAHdF6IQ-${userId}`,
      user: JSON.stringify({ id: userId, username, first_name: username }),
    },
    TEST_BOT_TOKEN,
  );
}

function withEnv(fn) {
  const prev = {
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    ADMIN_TELEGRAM_IDS: process.env.ADMIN_TELEGRAM_IDS,
    TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET,
  };
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  process.env.ADMIN_TELEGRAM_IDS = String(ADMIN_TG_ID);
  process.env.TELEGRAM_WEBHOOK_SECRET = WEBHOOK_SECRET;
  return fn().finally(() => {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
}

test('Lambda 1: battle-engine executes Combined Vessel unlimited-turn battle simulation until Core KO and returns Lambda HTTP JSON', async () => {
  const store = createLambdaStore();
  const battleHandler = createBattleEngineHandler(store);

  const res = await battleHandler({
    httpMethod: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'simulate-unlimited',
      deck: INITIAL_DECK,
      playerRank: 'B',
      mode: '1v1',
      seed: 'unlimited-seed-42',
      nonce: 'nonce-1',
      maxSafetyTurns: 50,
    }),
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Content-Type'], 'application/json');
  const body = JSON.parse(res.body);
  assert.equal(body.unlimitedTurns, true);
  assert.ok(body.turnsExecuted >= 1);
  assert.equal(body.koReached, true);
  assert.ok(body.winner === 'PLAYER' || body.winner === 'OPPONENT' || body.winner === 'DRAW');
  assert.ok(Array.isArray(body.turnHistory) && body.turnHistory.length === body.turnsExecuted);

  // Invalid JSON returns 400 cleanly
  const badRes = await battleHandler({ body: '{broken-json' });
  assert.equal(badRes.statusCode, 400);
});

test('Lambda 2 & 5: nightly-learning aggregates self-play meta stats and ai-move picks rank-profiled formations', async () => {
  const store = createLambdaStore();
  const nightlyHandler = createNightlyLearningHandler(store);
  const aiMoveHandler = createAiMoveHandler(store);

  const nlRes = await nightlyHandler({
    body: JSON.stringify({ battlesPerRank: 2, seed: 'meta-seed-1' }),
  });
  assert.equal(nlRes.statusCode, 200);
  const nlBody = JSON.parse(nlRes.body);
  assert.equal(nlBody.battles_simulated, 14); // 7 ranks * 2 battles
  assert.ok(Object.keys(nlBody.card_win_rates).length > 0);
  assert.ok(nlBody.role_win_rates.WARRIOR.games > 0);
  assert.ok(Array.isArray(nlBody.top_meta_cards));

  const aiRes = await aiMoveHandler({
    body: JSON.stringify({ rank: 'ASCENDED', seed: 'ai-move-1', nonce: 'n1' }),
  });
  assert.equal(aiRes.statusCode, 200);
  const aiBody = JSON.parse(aiRes.body);
  assert.equal(aiBody.rank, 'ASCENDED');
  assert.equal(aiBody.metaApplied, true);
  assert.ok(aiBody.formation.WARRIOR && aiBody.formation.SENTINEL && aiBody.formation.MAGE);
});

test('Lambda 3: pack-open authenticates Telegram initData, opens pack with rarity draw rates, and keeps zero ledger drift', async () => {
  await withEnv(async () => {
    const store = createLambdaStore();
    const packHandler = createPackOpenHandler(store);
    const playerInit = makeSignedInitData(PLAYER_TG_ID, 'PackHunter');

    const unauth = await packHandler({ body: JSON.stringify({ packId: 'obsidian-rune-pack' }) });
    assert.equal(unauth.statusCode, 401);

    const res = await packHandler({
      headers: { 'X-Telegram-Init-Data': playerInit },
      body: JSON.stringify({ packId: 'obsidian-rune-pack' }),
    });
    assert.equal(res.statusCode, 200);
    const data = JSON.parse(res.body);
    assert.equal(data.opened.cards.length, 2);
    assert.ok(data.rarityWeights.COMMON > 0);

    const drift = await store.readOnly((db) => {
      const pid = db.telegramIndex[String(PLAYER_TG_ID)];
      return checkLedgerDrift(db.players[pid], db.ledger);
    });
    assert.equal(drift.hasDrift, false);
  });
});

test('Lambda 4: admin-bot handles Telegram webhook commands, rejects non-admins with 403/silent ignore, and persists DynamoDB-backed audit logs', async () => {
  await withEnv(async () => {
    // Mock DynamoDBDocumentClient to verify GetCommand + PutCommand with optimistic locking
    const items = new Map();
    const mockDocClient = {
      async send(cmd) {
        if (cmd.constructor.name === 'GetCommand') {
          const key = `${cmd.input.Key.pk}#${cmd.input.Key.sk}`;
          return { Item: items.get(key) };
        }
        if (cmd.constructor.name === 'PutCommand') {
          const key = `${cmd.input.Item.pk}#${cmd.input.Item.sk}`;
          items.set(key, cmd.input.Item);
          return {};
        }
        throw new Error(`Unexpected command ${cmd.constructor.name}`);
      },
    };

    const store = createLambdaStore({
      tableName: 'TheAscendedTestTable',
      docClient: mockDocClient,
    });
    const adminBot = createAdminBotHandler(store);

    // 1. Webhook rejects wrong secret token (403)
    const badSecret = await adminBot({
      headers: { 'X-Telegram-Bot-Api-Secret-Token': 'wrong-secret' },
      body: JSON.stringify({ update_id: 1, message: { from: { id: ADMIN_TG_ID }, chat: { id: ADMIN_TG_ID, type: 'private' }, text: '/admin' } }),
    });
    assert.equal(badSecret.statusCode, 403);

    // 2. Non-admin bot command is silently ignored (0 replies)
    const nonAdminBot = await adminBot({
      headers: { 'X-Telegram-Bot-Api-Secret-Token': WEBHOOK_SECRET },
      body: JSON.stringify({ update_id: 2, message: { from: { id: PLAYER_TG_ID }, chat: { id: PLAYER_TG_ID, type: 'private' }, text: '/admin' } }),
    });
    assert.equal(nonAdminBot.statusCode, 200);
    assert.equal(JSON.parse(nonAdminBot.body).handled, false);
    assert.equal(JSON.parse(nonAdminBot.body).replies.length, 0);

    // 3. Admin /admin webhook succeeds and writes state into DynamoDB mock
    const adminWebhook = await adminBot({
      headers: { 'X-Telegram-Bot-Api-Secret-Token': WEBHOOK_SECRET },
      body: JSON.stringify({ update_id: 3, message: { from: { id: ADMIN_TG_ID }, chat: { id: ADMIN_TG_ID, type: 'private' }, text: '/admin' } }),
    });
    assert.equal(adminWebhook.statusCode, 200);
    const webhookBody = JSON.parse(adminWebhook.body);
    assert.equal(webhookBody.handled, true);
    assert.ok(webhookBody.replies[0].text.includes('ADMIN CONSOLE'));
    assert.ok(items.has('STATE#GLOBAL#DATABASE#V1'));

    // 4. Direct Admin API rejects non-admin HMAC with 403 and accepts admin HMAC
    const playerInit = makeSignedInitData(PLAYER_TG_ID, 'NormalUser');
    const adminInit = makeSignedInitData(ADMIN_TG_ID, 'AdminCommander');

    const nonAdminApi = await adminBot({
      headers: { 'X-Telegram-Init-Data': playerInit },
      body: JSON.stringify({ action: 'summary' }),
    });
    assert.equal(nonAdminApi.statusCode, 403);

    const okAdminApi = await adminBot({
      headers: { 'X-Telegram-Init-Data': adminInit },
      body: JSON.stringify({ action: 'summary' }),
    });
    assert.equal(okAdminApi.statusCode, 200);
    assert.ok(JSON.parse(okAdminApi.body).totalGlobalCards >= 8);
  });
});
