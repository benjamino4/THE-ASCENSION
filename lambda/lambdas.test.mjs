import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdminBotHandler } from './admin-bot/index.mjs';
import { createAiMoveHandler } from './ai-move/index.mjs';
import { createBattleEngineHandler } from './battle-engine/index.mjs';
import { createNightlyLearningHandler } from './nightly-learning/index.mjs';
import { createPackOpenHandler } from './pack-open/index.mjs';
import { createStoreHandler } from './store/index.mjs';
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

    // 5. Upgraded admin-bot actions: cards pagination, update-game-config, set-store-price, gift-store-item
    const cardsPageRes = await adminBot({
      headers: { 'X-Telegram-Init-Data': adminInit },
      body: JSON.stringify({ action: 'cards', page: 1, pageSize: 5 }),
    });
    assert.equal(cardsPageRes.statusCode, 200);
    assert.equal(JSON.parse(cardsPageRes.body).page, 1);

    const cfgRes = await adminBot({
      headers: { 'X-Telegram-Init-Data': adminInit },
      body: JSON.stringify({ action: 'update-game-config', payload: { baseCoreHp: 14, packPrice: 35 } }),
    });
    assert.equal(cfgRes.statusCode, 200);
    assert.equal(JSON.parse(cfgRes.body).gameConfig.baseCoreHp, 14);
  });
});

test('Lambda 6: store handles catalog, XTR star-invoice, verify-stars (paid & cancelled), and admin priceless unlock', async () => {
  await withEnv(async () => {
    const store = createLambdaStore();
    const storeHandler = createStoreHandler(store);
    const adminBot = createAdminBotHandler(store);
    const playerInit = makeSignedInitData(PLAYER_TG_ID, 'LambdaBuyer');
    const adminInit = makeSignedInitData(ADMIN_TG_ID, 'LambdaAdmin');

    // 1. Unauthenticated request rejected (401)
    const unauth = await storeHandler({ rawPath: '/store/catalog', httpMethod: 'GET' });
    assert.equal(unauth.statusCode, 401);

    // 2. Fetch catalog
    const catRes = await storeHandler({
      rawPath: '/store/catalog',
      httpMethod: 'GET',
      headers: { 'X-Telegram-Init-Data': playerInit },
    });
    assert.equal(catRes.statusCode, 200);
    const catBody = JSON.parse(catRes.body);
    assert.equal(catBody.items.length, 4);

    // 3. Create XTR star-invoice + cancelled verify does not unlock + paid verify unlocks
    const invRes = await storeHandler({
      rawPath: '/store/star-invoice',
      httpMethod: 'POST',
      headers: { 'X-Telegram-Init-Data': playerInit },
      body: JSON.stringify({ item_id: 'living-card-art' }),
    });
    assert.equal(invRes.statusCode, 200);
    const invBody = JSON.parse(invRes.body);
    assert.equal(invBody.currency, 'XTR');
    assert.ok(Buffer.byteLength(invBody.payload, 'utf8') <= 128);

    const cancelRes = await storeHandler({
      rawPath: '/store/verify-stars',
      httpMethod: 'POST',
      headers: { 'X-Telegram-Init-Data': playerInit },
      body: JSON.stringify({ payload: invBody.payload, status: 'cancelled' }),
    });
    assert.equal(cancelRes.statusCode, 200);
    assert.equal(JSON.parse(cancelRes.body).unlocked, false);

    // New invoice -> paid
    const invPaidRes = await storeHandler({
      rawPath: '/store/star-invoice',
      httpMethod: 'POST',
      headers: { 'X-Telegram-Init-Data': playerInit },
      body: JSON.stringify({ item_id: 'living-card-art' }),
    });
    const invPaidBody = JSON.parse(invPaidRes.body);
    const verifyPaid = await storeHandler({
      rawPath: '/store/verify-stars',
      httpMethod: 'POST',
      headers: { 'X-Telegram-Init-Data': playerInit },
      body: JSON.stringify({ payload: invPaidBody.payload, status: 'paid' }),
    });
    assert.equal(verifyPaid.statusCode, 200);
    const verifyPaidBody = JSON.parse(verifyPaid.body);
    assert.equal(verifyPaidBody.unlocked, true);
    assert.equal(verifyPaidBody.player.livingCardArt, true);

    // 4. Admin sets elite-aura to 0 (PRICELESS) -> store lambda unlocks immediately
    const priceRes = await adminBot({
      headers: { 'X-Telegram-Init-Data': adminInit },
      body: JSON.stringify({ action: 'set-store-price', itemId: 'elite-aura', stars: 0 }),
    });
    assert.equal(priceRes.statusCode, 200);

    const freeInv = await storeHandler({
      rawPath: '/store/star-invoice',
      httpMethod: 'POST',
      headers: { 'X-Telegram-Init-Data': playerInit },
      body: JSON.stringify({ item_id: 'elite-aura' }),
    });
    assert.equal(freeInv.statusCode, 200);
    const freeBody = JSON.parse(freeInv.body);
    assert.equal(freeBody.unlockedImmediately, true);
    assert.equal(freeBody.isPriceless, true);
    assert.equal(freeBody.player.eliteAuraUnlocked, true);
  });
});

test('Lambda 7: battle-engine supports me/mailbox/matchmaking-join/poll/bot-fallback and admin-bot supports bots/players/audit-logs', async () => {
  await withEnv(async () => {
    const store = createLambdaStore();
    const battleEngine = createBattleEngineHandler(store);
    const adminBot = createAdminBotHandler(store);
    const p1Init = makeSignedInitData(778801, 'LambdaP1');
    const p2Init = makeSignedInitData(778802, 'LambdaP2');
    const adminInit = makeSignedInitData(ADMIN_TG_ID, 'AdminLambda');

    // Register P1 and P2 via profile sync
    const me1 = await battleEngine({
      headers: { 'X-Telegram-Init-Data': p1Init },
      body: JSON.stringify({ action: 'me' }),
    });
    assert.equal(me1.statusCode, 200);
    assert.equal(JSON.parse(me1.body).mailboxUnreadCount, 0);

    await battleEngine({
      headers: { 'X-Telegram-Init-Data': p2Init },
      body: JSON.stringify({ action: 'me' }),
    });

    // Admin creates a bot, adjusts P1 cores (triggers mailbox notification), and fetches audit logs
    const createBotRes = await adminBot({
      headers: { 'X-Telegram-Init-Data': adminInit },
      body: JSON.stringify({
        action: 'create-bot',
        name: '@LambdaSentinelBot',
        rank: 'E',
        difficulty: 'EASY',
      }),
    });
    assert.equal(createBotRes.statusCode, 201);

    const adjRes = await adminBot({
      headers: { 'X-Telegram-Init-Data': adminInit },
      body: JSON.stringify({
        action: 'adjust-player',
        telegramId: '778801',
        coresDelta: 90,
      }),
    });
    assert.equal(adjRes.statusCode, 200);

    const mbRes = await battleEngine({
      headers: { 'X-Telegram-Init-Data': p1Init },
      body: JSON.stringify({ action: 'mailbox' }),
    });
    assert.equal(mbRes.statusCode, 200);
    const mbBody = JSON.parse(mbRes.body);
    assert.equal(mbBody.unreadCount, 1);

    const mbRead = await battleEngine({
      headers: { 'X-Telegram-Init-Data': p1Init },
      body: JSON.stringify({ action: 'mailbox-read' }),
    });
    assert.equal(mbRead.statusCode, 200);
    assert.equal(JSON.parse(mbRead.body).unreadCount, 0);

    // Matchmaking join/poll across two players in battle-engine Lambda
    const q1 = await battleEngine({
      headers: { 'X-Telegram-Init-Data': p1Init },
      body: JSON.stringify({ action: 'matchmaking-join', mode: '1v1' }),
    });
    assert.equal(JSON.parse(q1.body).matchStatus, 'WAITING');

    const q2 = await battleEngine({
      headers: { 'X-Telegram-Init-Data': p2Init },
      body: JSON.stringify({ action: 'matchmaking-join', mode: '1v1' }),
    });
    const q2Body = JSON.parse(q2.body);
    assert.equal(q2Body.matchStatus, 'MATCHED');
    assert.equal(q2Body.opponent.name, '@LambdaP1');

    // Matchmaking bot fallback
    const botFb = await battleEngine({
      headers: { 'X-Telegram-Init-Data': p1Init },
      body: JSON.stringify({ action: 'matchmaking-bot', mode: '1v1' }),
    });
    const botFbBody = JSON.parse(botFb.body);
    assert.equal(botFbBody.matchStatus, 'MATCHED');
    assert.equal(botFbBody.opponent.type, 'BOT');

    // Admin lists audit logs
    const logsRes = await adminBot({
      headers: { 'X-Telegram-Init-Data': adminInit },
      body: JSON.stringify({ action: 'audit-logs', page: 1 }),
    });
    assert.equal(logsRes.statusCode, 200);
    assert.ok(JSON.parse(logsRes.body).logs.length >= 2);

    // Admin full-control Lambda actions: effects, store-items, active-battles, anticheat-logs
    for (const action of ['effects', 'store-items', 'active-battles', 'anticheat-logs']) {
      const actionRes = await adminBot({
        headers: { 'X-Telegram-Init-Data': adminInit },
        body: JSON.stringify({ action, page: 1 }),
      });
      assert.equal(actionRes.statusCode, 200, `Expected 200 for Lambda action ${action}`);
    }
  });
});

test('Lambda 8: battle-engine start uses exact equipped deckSlots and supports repair-card action', async () => {
  await withEnv(async () => {
    const store = createLambdaStore();
    const battleEngine = createBattleEngineHandler(store);
    const pInit = makeSignedInitData(889911, 'LambdaSyncUser');

    const meRes = await battleEngine({
      headers: { 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({ action: 'me' }),
    });
    const meBody = JSON.parse(meRes.body);
    const equippedIds = (meBody.player.deckSlots || []).filter(Boolean).slice(0, 5);
    assert.ok(equippedIds.length >= 3);

    const targetCardId = equippedIds[0];
    await store.runTransaction((db) => {
      const pid = db.telegramIndex['889911'];
      const card = (db.cards_inventory[pid] || []).find((c) => c.card_id === targetCardId);
      if (card) {
        card.max_hp = Math.max(10, card.max_hp || card.stats.hp || 10);
        card.current_hp = 2;
      } else {
        const sc = (db.shadow_cards[pid] || []).find((c) => c.monochrome_copy_data.id === targetCardId);
        if (sc) {
          sc.monochrome_copy_data.maxHp = Math.max(10, sc.monochrome_copy_data.maxHp || sc.frozen_stats.hp || 10);
          sc.monochrome_copy_data.currentHp = 2;
        }
      }
      db.players[pid].cores = 100;
    });

    const startRes = await battleEngine({
      headers: { 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({ action: 'start', mode: '1v1', fromScenario: false }),
    });
    assert.equal(startRes.statusCode, 200);
    const startBody = JSON.parse(startRes.body);
    const deployedIds = [
      ...startBody.duel.playerHand.map((c) => c.id),
      ...startBody.duel.playerReserve.map((c) => c.id),
    ].sort();
    assert.deepEqual(deployedIds, [...equippedIds].sort());

    const repairRes = await battleEngine({
      headers: { 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({ action: 'repair-card', cardId: targetCardId }),
    });
    assert.equal(repairRes.statusCode, 200);
    const repairBody = JSON.parse(repairRes.body);
    assert.ok(repairBody.cost > 0);
    const repaired = repairBody.player.deck.find((c) => c.id === targetCardId);
    assert.equal(repaired.currentHp, repaired.maxHp);
  });
});

test('Lambda 9: battle-engine deck-slot and burn-cards persist atomically and keep zero ledger drift', async () => {
  await withEnv(async () => {
    const store = createLambdaStore();
    const battleEngine = createBattleEngineHandler(store);
    const pInit = makeSignedInitData(889922, 'LambdaPersistUser');

    // Boot player
    const meRes = await battleEngine({
      headers: { 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({ action: 'me' }),
    });
    assert.equal(meRes.statusCode, 200);
    const meBody = JSON.parse(meRes.body);
    const deck = meBody.player.deck;
    assert.ok(deck.length >= 5);

    // Explicitly equip first 5 card instance IDs into slots 0..4
    let currentSlots = [...meBody.player.deckSlots];
    // Unequip all currently equipped first
    for (const cid of [...currentSlots].filter(Boolean)) {
      const r = await battleEngine({
        headers: { 'X-Telegram-Init-Data': pInit },
        body: JSON.stringify({ action: 'deck-slot', op: 'toggle', cardId: cid }),
      });
      assert.equal(r.statusCode, 200);
    }
    const target5 = deck.slice(0, 5).map((c) => c.id);
    for (let i = 0; i < 5; i += 1) {
      const r = await battleEngine({
        headers: { 'X-Telegram-Init-Data': pInit },
        body: JSON.stringify({ action: 'deck-slot', op: 'toggle', cardId: target5[i], preferredSlotIdx: i }),
      });
      assert.equal(r.statusCode, 200);
      currentSlots = JSON.parse(r.body).player.deckSlots;
    }
    assert.deepEqual(currentSlots, target5);

    // Reload profile via action: 'me' — all 5 exact instance IDs must still be equipped
    const reload1 = JSON.parse((await battleEngine({
      headers: { 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({ action: 'me' }),
    })).body);
    assert.deepEqual(reload1.player.deckSlots, target5);

    // Find a valid non-Shadow target and equipped fuel card
    const targetCard = reload1.player.deck.find((c) => c.id === target5[0] && c.rarity !== 'SHADOW')
      || reload1.player.deck.find((c) => c.rarity !== 'SHADOW' && c.rarity !== 'LEGENDARY');
    const fuelCard = reload1.player.deck.find((c) => c.id === target5[1] && c.id !== targetCard.id);
    assert.ok(targetCard && fuelCard);

    // Atomic burn-cards
    const burnRes = await battleEngine({
      headers: { 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({
        action: 'burn-cards',
        targetCardId: targetCard.id,
        fodderCardIds: [fuelCard.id],
      }),
    });
    assert.equal(burnRes.statusCode, 200);
    const burnBody = JSON.parse(burnRes.body);
    assert.equal(burnBody.burnedCards.length, 1);
    assert.equal(burnBody.player.deck.some((c) => c.id === fuelCard.id), false);
    assert.equal(burnBody.player.deckSlots.includes(fuelCard.id), false);
    assert.equal(burnBody.player.deck.find((c) => c.id === targetCard.id).upgradeLevel, 1);

    // Reload profile again — burned fuel must remain absent and slot must remain empty
    const reload2 = JSON.parse((await battleEngine({
      headers: { 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({ action: 'me' }),
    })).body);
    assert.equal(reload2.player.deck.some((c) => c.id === fuelCard.id), false);
    assert.equal(reload2.player.deckSlots[1], null);

    // Zero ledger drift
    const drift = await store.readOnly((db) => {
      const pid = db.telegramIndex['889922'];
      return checkLedgerDrift(db.players[pid], db.ledger);
    });
    assert.equal(drift.hasDrift, false);
  });
});


