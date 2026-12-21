import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { doesCardMatchRole, ROLE_SLOTS, type RoleSlot } from '../src/arenaEngine.ts';
import {
  autoAssignTimeoutFormation,
  computePlanChecksum,
  createBattleStateFromPlayer,
  simulateDeterministicTurn,
} from '../src/gameCore.ts';
import { INITIAL_DECK, INITIAL_PLAYER_STATE } from '../src/gameState.ts';
import { checkLedgerDrift } from './anticheat.ts';
import { createServerApp } from './app.ts';
import {
  buildSignedTelegramInitDataForTest,
  issueSessionToken,
  validateTelegramInitData,
  verifySessionToken,
} from './auth.ts';
import { ServerStore, shadowCardToInventoryRecord } from './store.ts';

const TEST_BOT_TOKEN = '999999999:AAFakeTestBotTokenForHmacVerificationOnly';

async function startTestServer(store = new ServerStore(null)): Promise<{
  baseUrl: string;
  store: ServerStore;
  close: () => Promise<void>;
}> {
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

function makeSignedInitData(userId: number, username: string, authDateSec?: number): string {
  const nowSec = Math.floor(Date.now() / 1000);
  return buildSignedTelegramInitDataForTest(
    {
      auth_date: String(authDateSec ?? nowSec),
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

test('Telegram HMAC-SHA256 validation accepts valid initData and rejects tampered or >24h expired payloads', () => {
  const nowMs = Date.now();
  const valid = makeSignedInitData(100200300, 'SungJinWoo', Math.floor(nowMs / 1000) - 60);
  const resValid = validateTelegramInitData(valid, TEST_BOT_TOKEN, nowMs);
  assert.equal(resValid.ok, true);
  if (resValid.ok) {
    assert.equal(resValid.data.telegramId, '100200300');
    assert.equal(resValid.data.username, '@SungJinWoo');
  }

  // Tampered hash
  const tampered = valid.replace(/hash=[a-f0-9]+/, 'hash=' + 'a'.repeat(64));
  const resTampered = validateTelegramInitData(tampered, TEST_BOT_TOKEN, nowMs);
  assert.equal(resTampered.ok, false);

  // Expired (>24h)
  const expired = makeSignedInitData(100200300, 'SungJinWoo', Math.floor(nowMs / 1000) - 90_000);
  const resExpired = validateTelegramInitData(expired, TEST_BOT_TOKEN, nowMs);
  assert.equal(resExpired.ok, false);

  // Session token issue/verify + tamper guard
  const token = issueSessionToken({
    playerId: 'plr_1',
    telegramId: '100200300',
    nowMs,
  });
  const verified = verifySessionToken(token, nowMs);
  assert.equal(verified.ok, true);
  const corruptedToken = `${token.slice(0, -4)}zzzz`;
  assert.equal(verifySessionToken(corruptedToken, nowMs).ok, false);
});

test('gameCore deterministic simulation produces identical outcomes on client & server seeds', () => {
  const duelA = createBattleStateFromPlayer({
    deck: INITIAL_DECK,
    shadowMonarchLevel: 2,
    mode: '1v1',
    playerName: '@SungJin',
    playerRank: 'E',
    playerWinStreak: 2,
  });
  const duelB = createBattleStateFromPlayer({
    deck: INITIAL_DECK,
    shadowMonarchLevel: 2,
    mode: '1v1',
    playerName: '@SungJin',
    playerRank: 'E',
    playerWinStreak: 2,
  });
  const alignedB = structuredClone(duelA);
  assert.ok(duelB);

  const seed = 'deadbeef12345678';
  const nonce = '0011223344556677';
  const autoA = autoAssignTimeoutFormation(duelA, seed, nonce);
  const autoB = autoAssignTimeoutFormation(alignedB, seed, nonce);
  const simA = simulateDeterministicTurn(autoA, {
    seed,
    nonce,
    allowAutoFill: true,
    shadowMonarchLevel: 2,
    sovereignsEchoEquipped: true,
  });
  const simB = simulateDeterministicTurn(autoB, {
    seed,
    nonce,
    allowAutoFill: true,
    shadowMonarchLevel: 2,
    sovereignsEchoEquipped: true,
  });
  assert.equal(simA.outcomeHash, simB.outcomeHash);
  assert.equal(simA.finalState.playerHp, simB.finalState.playerHp);
  assert.equal(simA.finalState.opponentHp, simB.finalState.opponentHp);
});

test('End-to-end API routes enforce Telegram HMAC auth, anti-cheat checksum/outcome checks, card burning, packs, skills, and zero ledger drift', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, store, close } = await startTestServer();

  try {
    // 1. Reject previewMode when TELEGRAM_BOT_TOKEN is configured
    const rejectPreview = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ previewMode: true }),
    });
    assert.equal(rejectPreview.status, 401);

    // 2. Authenticate valid signed Telegram user
    const initData = makeSignedInitData(55001122, 'MonarchHero');
    const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': initData,
        'X-Device-Fingerprint': 'fp-test-device-1',
      },
      body: JSON.stringify({}),
    });
    assert.equal(authRes.status, 200);
    const authJson = (await authRes.json()) as {
      sessionToken: string;
      player: typeof INITIAL_PLAYER_STATE;
    };
    assert.ok(authJson.sessionToken);
    assert.equal(authJson.player.username, '@MonarchHero');
    assert.equal(authJson.player.cores, INITIAL_PLAYER_STATE.cores);

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authJson.sessionToken}`,
      'X-Telegram-Init-Data': initData,
      'X-Device-Fingerprint': 'fp-test-device-1',
    };

    // 3. Start 1v1 battle, assign cards, test checksum tampering rejection (409), then valid clash
    const startRes = await fetch(`${baseUrl}/api/battle/start`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ mode: '1v1' }),
    });
    assert.equal(startRes.status, 200);
    const battle = (await startRes.json()) as {
      battleId: string;
      seed: string;
      nonce: string;
      duel: ReturnType<typeof createBattleStateFromPlayer>;
    };

    const pickSlot = (role: RoleSlot, used: Set<string>): string => {
      const exact = battle.duel.playerHand.find((c) => !used.has(c.id) && doesCardMatchRole(c, role));
      const any = exact ?? battle.duel.playerHand.find((c) => !used.has(c.id))!;
      used.add(any.id);
      return any.id;
    };
    const usedIds = new Set<string>();
    const slots: Record<RoleSlot, string> = {
      WARRIOR: pickSlot('WARRIOR', usedIds),
      SENTINEL: pickSlot('SENTINEL', usedIds),
      MAGE: pickSlot('MAGE', usedIds),
    };

    const assignRes = await fetch(`${baseUrl}/api/battle/assign`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ battleId: battle.battleId, slots }),
    });
    assert.equal(assignRes.status, 200);

    // Tampered checksum rejected & logged
    const badChecksumRes = await fetch(`${baseUrl}/api/battle/end-phase`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        battleId: battle.battleId,
        slots,
        clientChecksum: 'deadbeef00000000deadbeef00000000',
      }),
    });
    assert.equal(badChecksumRes.status, 409);

    // Tampered reportedOutcome rejected & logged
    const validChecksum = computePlanChecksum({
      battleId: battle.battleId,
      turn: battle.duel.turn,
      slots,
      playerHp: battle.duel.playerHp,
      opponentHp: battle.duel.opponentHp,
      seed: battle.seed,
      nonce: battle.nonce,
    });
    const forgedOutcomeRes = await fetch(`${baseUrl}/api/battle/end-phase`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        battleId: battle.battleId,
        slots,
        clientChecksum: validChecksum,
        reportedOutcome: { rpReward: 9999, coresReward: 50000, winner: 'PLAYER' },
      }),
    });
    assert.equal(forgedOutcomeRes.status, 409);

    // Valid end-phase succeeds
    const okEndRes = await fetch(`${baseUrl}/api/battle/end-phase`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        battleId: battle.battleId,
        slots,
        clientChecksum: validChecksum,
      }),
    });
    assert.equal(okEndRes.status, 200);
    const endJson = (await okEndRes.json()) as {
      outcomeHash: string;
      clashedDuel: typeof battle.duel;
      nextDuel: typeof battle.duel;
    };
    assert.ok(endJson.outcomeHash);
    assert.equal(endJson.clashedDuel.phase, 'CLASH_RESOLVE');

    // 4. Open Obsidian Pack via server RNG
    const packRes = await fetch(`${baseUrl}/api/packs/open`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ packId: 'obsidian-rune-pack' }),
    });
    assert.equal(packRes.status, 200);
    const packJson = (await packRes.json()) as {
      player: typeof INITIAL_PLAYER_STATE;
    };

    // 5. Burn extra fodder card -> target non-Shadow card; reject burning Shadow as target
    const nonShadowTarget = packJson.player.deck.find((c) => c.rarity !== 'SHADOW')!;
    const fodder = packJson.player.deck.find(
      (c) => c.id !== nonShadowTarget.id && c.rarity === 'COMMON',
    );
    const shadowTarget = packJson.player.deck.find((c) => c.rarity === 'SHADOW')!;

    const rejectShadowBurn = await fetch(`${baseUrl}/api/cards/burn`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ targetCardId: shadowTarget.id, fodderCardId: nonShadowTarget.id }),
    });
    assert.equal(rejectShadowBurn.status, 400);

    if (fodder) {
      const burnRes = await fetch(`${baseUrl}/api/cards/burn`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ targetCardId: nonShadowTarget.id, fodderCardId: fodder.id }),
      });
      assert.equal(burnRes.status, 200);
      const burnJson = (await burnRes.json()) as {
        updatedCard: { upgradeLevel?: number };
      };
      assert.equal(burnJson.updatedCard.upgradeLevel, 1);
    }

    // 6. Skill equip/upgrade (admin-created skill) & Leaderboard fetch
    await store.runTransaction((db) => {
      const pid = db.telegramIndex['55001122']!;
      const p = db.players[pid]!;
      db.skill_registry = db.skill_registry ?? {};
      db.skill_registry['admin-test-skill'] = {
        skill_id: 'admin-test-skill',
        name: 'Admin Test Skill',
        type: 'NORMAL',
        effect_type: 'BOOSTER',
        icon_key: 'boost-chevron',
        category: 'combat',
        rarity: 'RARE',
        shortDesc: '+1 ATK to 1 card',
        target_count: 1,
        target_scope: 'ALL',
        stat_type: 'ATK',
        boost_amount: 1,
        duration: 'PHASE',
        trigger_phase: 'PHASE_1_AUTO_CLASH',
        frequency: 'ONCE_PER_DUEL',
        cooldown_seconds: 0,
        unlock_source: { kind: 'ADMIN_GIFT' },
        active: true,
        maxLevel: 3,
        baseCost: 20,
      };
      p.owned_skill_ids = Array.from(new Set([...(p.owned_skill_ids ?? []), 'admin-test-skill']));
    });
    const skillRes = await fetch(`${baseUrl}/api/skills/equip`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ action: 'upgrade', skillId: 'admin-test-skill' }),
    });
    assert.equal(skillRes.status, 200);

    const lbRes = await fetch(`${baseUrl}/api/leaderboard/s-rank`, {
      method: 'GET',
      headers: authHeaders,
    });
    assert.equal(lbRes.status, 200);

    // 7. Verify zero ledger drift & anti-cheat logs recorded tampered attempt
    const audit = await store.readOnly((db) => {
      const pid = db.telegramIndex['55001122']!;
      const player = db.players[pid]!;
      return {
        drift: checkLedgerDrift(player, db.ledger),
        logs: db.anticheat_logs.map((l) => l.event_type),
      };
    });
    assert.equal(audit.drift.hasDrift, false);
    assert.ok(audit.logs.includes('ANTI_CHEAT_CHECKSUM_MISMATCH'));
    assert.ok(audit.logs.includes('ANTI_CHEAT_OUTCOME_MISMATCH'));
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

test('Multi-account cohort (>3 accounts on same IP within 24h) flags cohort and rate limiter blocks flood', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, store, close } = await startTestServer();

  try {
    // Register 4 distinct Telegram users from identical IP
    for (let i = 1; i <= 4; i++) {
      const id = 700000 + i;
      const initData = makeSignedInitData(id, `AltUser${i}`);
      const res = await fetch(`${baseUrl}/api/auth/telegram`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Init-Data': initData,
          'X-Forwarded-For': '203.0.113.55',
          'X-Device-Fingerprint': 'fp-shared-emulator',
        },
        body: JSON.stringify({}),
      });
      assert.equal(res.status, 200);
    }

    const flaggedAudit = await store.readOnly((db) => ({
      flaggedCount: Object.values(db.players).filter((p) => p.flagged_review).length,
      events: db.anticheat_logs.map((l) => l.event_type),
    }));
    assert.equal(flaggedAudit.flaggedCount, 4);
    assert.ok(flaggedAudit.events.includes('MULTI_ACCOUNT_IP_COHORT'));

    // Rate limit test on /api/auth/telegram (limit 25/min per actor+IP)
    const spamInitData = makeSignedInitData(888888, 'RateSpammer');
    let hit429 = false;
    for (let attempt = 0; attempt < 30; attempt++) {
      const r = await fetch(`${baseUrl}/api/auth/telegram`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Init-Data': spamInitData,
          'X-Forwarded-For': '198.51.100.9',
        },
        body: JSON.stringify({}),
      });
      if (r.status === 429) {
        hit429 = true;
        break;
      }
    }
    assert.equal(hit429, true);
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

test('Telegram Stars Store supports catalog, invoice preview purchase, admin price override, free gift, and webhook payment', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  const prevAdminIds = process.env.ADMIN_TELEGRAM_IDS;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  process.env.ADMIN_TELEGRAM_IDS = '990001';
  const { baseUrl, close } = await startTestServer();

  try {
    // 1. Register player & admin
    const playerInit = makeSignedInitData(551122, 'StarBuyer');
    const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': playerInit,
      },
      body: JSON.stringify({}),
    });
    assert.equal(authRes.status, 200);
    const { sessionToken: playerToken } = (await authRes.json()) as { sessionToken: string };
    assert.ok(playerToken);

    const adminInit = makeSignedInitData(990001, 'AdminMonarch');
    const adminAuthRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': adminInit,
      },
      body: JSON.stringify({}),
    });
    assert.equal(adminAuthRes.status, 200);

    const playerHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${playerToken}`,
    };
    const adminHeaders = {
      'Content-Type': 'application/json',
      'X-Telegram-Init-Data': adminInit,
    };

    // 2. Fetch catalog
    const cat1Res = await fetch(`${baseUrl}/api/store/catalog`, { headers: playerHeaders });
    assert.equal(cat1Res.status, 200);
    const cat1 = (await cat1Res.json()) as {
      items: Array<{ id: string; effectiveStars: number; isGiftedFree?: boolean; owned?: boolean }>;
    };
    assert.equal(cat1.items.length, 4);

    // 3. Admin sets living-card-art global price to 0 (FREE FOR YOU) via REST API
    const priceRes = await fetch(`${baseUrl}/api/admin/store/price`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ itemId: 'living-card-art', stars: 0 }),
    });
    assert.equal(priceRes.status, 200);

    // 4. Player creates invoice -> immediately unlocked free!
    const invFreeRes = await fetch(`${baseUrl}/api/store/create-invoice`, {
      method: 'POST',
      headers: playerHeaders,
      body: JSON.stringify({ itemId: 'living-card-art' }),
    });
    assert.equal(invFreeRes.status, 200);
    const invFreeJson = (await invFreeRes.json()) as {
      unlockedImmediately?: boolean;
      player?: { livingCardArt?: boolean };
    };
    assert.equal(invFreeJson.unlockedImmediately, true);
    assert.equal(invFreeJson.player?.livingCardArt, true);

    // 5. Admin marks extra-emotes FREE FOR YOU for player 551122
    const giftRes = await fetch(`${baseUrl}/api/admin/store/gift`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ telegramId: '551122', itemId: 'extra-emotes', freeOfferOnly: true }),
    });
    assert.equal(giftRes.status, 200);

    const catGiftRes = await fetch(`${baseUrl}/api/store/catalog`, { headers: playerHeaders });
    assert.equal(catGiftRes.status, 200);
    const catGift = (await catGiftRes.json()) as {
      items: Array<{ id: string; effectiveStars: number; isGiftedFree?: boolean }>;
    };
    const emoteItem = catGift.items.find((it) => it.id === 'extra-emotes');
    assert.equal(emoteItem?.effectiveStars, 0);
    assert.equal(emoteItem?.isGiftedFree, true);

    // 6. Standard paid invoice creation + confirm-purchase unlocks elite-aura
    const invPaidRes = await fetch(`${baseUrl}/api/store/create-invoice`, {
      method: 'POST',
      headers: playerHeaders,
      body: JSON.stringify({ itemId: 'elite-aura' }),
    });
    assert.equal(invPaidRes.status, 200);
    const invPaid = (await invPaidRes.json()) as { invoiceId: string; currency: string };
    assert.equal(invPaid.currency, 'XTR');
    assert.ok(invPaid.invoiceId);

    const confirmRes = await fetch(`${baseUrl}/api/store/confirm-purchase`, {
      method: 'POST',
      headers: playerHeaders,
      body: JSON.stringify({ invoiceId: invPaid.invoiceId }),
    });
    assert.equal(confirmRes.status, 200);
    const confirmed = (await confirmRes.json()) as {
      unlocked: boolean;
      player: { eliteAuraUnlocked?: boolean };
    };
    assert.equal(confirmed.unlocked, true);
    assert.equal(confirmed.player.eliteAuraUnlocked, true);

    // 7. Webhook pre_checkout_query & successful_payment fulfills extra-emotes
    const invEmoteRes = await fetch(`${baseUrl}/api/store/create-invoice`, {
      method: 'POST',
      headers: playerHeaders,
      body: JSON.stringify({ itemId: 'extra-emotes' }),
    });
    const invEmote = (await invEmoteRes.json()) as { invoiceId: string; amountStars: number };
    const payloadStr = JSON.stringify({ invoiceId: invEmote.invoiceId });

    const preRes = await fetch(`${baseUrl}/api/telegram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        __dryRun: true,
        pre_checkout_query: {
          id: 'pcq-1',
          from: { id: 551122 },
          currency: 'XTR',
          total_amount: invEmote.amountStars,
          invoice_payload: payloadStr,
        },
      }),
    });
    assert.equal(preRes.status, 200);

    const payRes = await fetch(`${baseUrl}/api/telegram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        __dryRun: true,
        message: {
          chat: { id: 551122 },
          from: { id: 551122 },
          successful_payment: {
            currency: 'XTR',
            total_amount: invEmote.amountStars,
            invoice_payload: payloadStr,
            telegram_payment_charge_id: 'tg-chg-1',
          },
        },
      }),
    });
    assert.equal(payRes.status, 200);

    const catAfter = (await (await fetch(`${baseUrl}/api/store/catalog`, { headers: playerHeaders })).json()) as {
      player: { emotePackUnlocked?: boolean; livingCardArt?: boolean };
    };
    assert.equal(catAfter.player.emotePackUnlocked, true);
    assert.equal(catAfter.player.livingCardArt, true);
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    if (prevAdminIds === undefined) {
      delete process.env.ADMIN_TELEGRAM_IDS;
    } else {
      process.env.ADMIN_TELEGRAM_IDS = prevAdminIds;
    }
    await close();
  }
});

test('Telegram Stars /api/store/star-invoice & /api/store/verify-stars enforce <128B payloads, handle cancelled/failed/refunded cleanly, and unlock paid & PRICELESS items', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  const prevAdminIds = process.env.ADMIN_TELEGRAM_IDS;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  process.env.ADMIN_TELEGRAM_IDS = '990002';
  const { baseUrl, close } = await startTestServer();

  try {
    const pInit = makeSignedInitData(662233, 'XtrBuyer');
    const auth = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({}),
    });
    assert.equal(auth.status, 200);
    const { sessionToken } = (await auth.json()) as { sessionToken: string };
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    };

    // 1. Create star invoice for elite-aura via /api/store/star-invoice
    const invRes = await fetch(`${baseUrl}/api/store/star-invoice`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ item_id: 'elite-aura' }),
    });
    assert.equal(invRes.status, 200);
    const invJson = (await invRes.json()) as {
      invoiceId: string;
      payload: string;
      currency: string;
      amountStars: number;
    };
    assert.equal(invJson.currency, 'XTR');
    assert.ok(Buffer.byteLength(invJson.payload, 'utf8') <= 128);

    // 2. Cancelled status keeps item locked
    const cancelRes = await fetch(`${baseUrl}/api/store/verify-stars`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ payload: invJson.payload, status: 'cancelled' }),
    });
    assert.equal(cancelRes.status, 200);
    const cancelJson = (await cancelRes.json()) as { unlocked: boolean; paymentStatus: string; player: { eliteAuraUnlocked?: boolean } };
    assert.equal(cancelJson.unlocked, false);
    assert.equal(cancelJson.paymentStatus, 'cancelled');
    assert.notEqual(cancelJson.player.eliteAuraUnlocked, true);

    // 3. Refunded status does not unlock and returns refunded=true
    const inv2Res = await fetch(`${baseUrl}/api/store/star-invoice`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ item_id: 'extra-emotes' }),
    });
    const inv2 = (await inv2Res.json()) as { payload: string };
    const refundRes = await fetch(`${baseUrl}/api/store/verify-stars`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ payload: inv2.payload, status: 'refunded' }),
    });
    assert.equal(refundRes.status, 200);
    const refundJson = (await refundRes.json()) as { unlocked: boolean; refunded?: boolean; paymentStatus: string };
    assert.equal(refundJson.unlocked, false);
    assert.equal(refundJson.refunded, true);
    assert.equal(refundJson.paymentStatus, 'refunded');

    // 4. Paid verification via payload unlocks living-card-art
    const inv3Res = await fetch(`${baseUrl}/api/store/star-invoice`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ item_id: 'living-card-art' }),
    });
    const inv3 = (await inv3Res.json()) as { payload: string };
    const paidRes = await fetch(`${baseUrl}/api/store/verify-stars`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ payload: inv3.payload, status: 'paid' }),
    });
    assert.equal(paidRes.status, 200);
    const paidJson = (await paidRes.json()) as { unlocked: boolean; paymentStatus: string; player: { livingCardArt?: boolean } };
    assert.equal(paidJson.unlocked, true);
    assert.equal(paidJson.paymentStatus, 'paid');
    assert.equal(paidJson.player.livingCardArt, true);

    // 5. Admin sets extra-emotes to 0 (PRICELESS) -> catalog reports isPriceless & /api/store/star-invoice unlocks immediately
    const adminInit = makeSignedInitData(990002, 'AdminMaster');
    const setZero = await fetch(`${baseUrl}/api/admin/store/price`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': adminInit },
      body: JSON.stringify({ itemId: 'extra-emotes', stars: 0 }),
    });
    assert.equal(setZero.status, 200);

    const catRes = await fetch(`${baseUrl}/api/store/catalog`, { headers });
    const catJson = (await catRes.json()) as { items: Array<{ id: string; effectiveStars: number; isPriceless?: boolean }> };
    const emotes = catJson.items.find((i) => i.id === 'extra-emotes');
    assert.equal(emotes?.effectiveStars, 0);
    assert.equal(emotes?.isPriceless, true);

    const freeClaimRes = await fetch(`${baseUrl}/api/store/star-invoice`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ item_id: 'extra-emotes' }),
    });
    const freeClaimJson = (await freeClaimRes.json()) as { unlockedImmediately?: boolean; isPriceless?: boolean };
    assert.equal(freeClaimJson.unlockedImmediately, true);
    assert.equal(freeClaimJson.isPriceless, true);
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    if (prevAdminIds === undefined) {
      delete process.env.ADMIN_TELEGRAM_IDS;
    } else {
      process.env.ADMIN_TELEGRAM_IDS = prevAdminIds;
    }
    await close();
  }
});

test('Real Matchmaking pairs 2 live players, prunes stale queue entries, supports bot fallback, and keeps E-rank bots fair', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, store, close } = await startTestServer();

  try {
    const p1Init = makeSignedInitData(331101, 'SeekerOne');
    const p2Init = makeSignedInitData(331102, 'SeekerTwo');
    const p3Init = makeSignedInitData(331103, 'SoloFallback');

    await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p1Init },
      body: JSON.stringify({}),
    });
    await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p2Init },
      body: JSON.stringify({}),
    });
    await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p3Init },
      body: JSON.stringify({}),
    });

    // 1. Player 1 joins -> WAITING
    const join1Res = await fetch(`${baseUrl}/api/matchmaking/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p1Init },
      body: JSON.stringify({ mode: '1v1', fromScenario: false }),
    });
    assert.equal(join1Res.status, 200);
    const join1 = (await join1Res.json()) as { matchStatus: string; suggestedBot?: { rank: string } };
    assert.equal(join1.matchStatus, 'WAITING');
    assert.equal(join1.suggestedBot?.rank, 'E');

    // 2. Player 2 joins -> MATCHED immediately with Player 1
    const join2Res = await fetch(`${baseUrl}/api/matchmaking/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p2Init },
      body: JSON.stringify({ mode: '1v1', fromScenario: false }),
    });
    assert.equal(join2Res.status, 200);
    const join2 = (await join2Res.json()) as {
      matchStatus: string;
      battleId: string;
      opponent: { name: string; type: string };
    };
    assert.equal(join2.matchStatus, 'MATCHED');
    assert.equal(join2.opponent.type, 'PLAYER');
    assert.equal(join2.opponent.name, '@SeekerOne');
    assert.ok(join2.battleId);

    // 3. Player 1 polls -> receives matched battle against @SeekerTwo
    const poll1Res = await fetch(`${baseUrl}/api/matchmaking/poll`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p1Init },
      body: JSON.stringify({}),
    });
    assert.equal(poll1Res.status, 200);
    const poll1 = (await poll1Res.json()) as {
      matchStatus: string;
      battleId: string;
      opponent: { name: string; type: string };
    };
    assert.equal(poll1.matchStatus, 'MATCHED');
    assert.equal(poll1.opponent.name, '@SeekerTwo');
    assert.ok(poll1.battleId);
    assert.notEqual(poll1.battleId, join2.battleId);

    // 4. Stale queue entry (>35s old) gets pruned automatically
    await fetch(`${baseUrl}/api/matchmaking/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p3Init },
      body: JSON.stringify({ mode: '1v1' }),
    });
    await store.runTransaction((db) => {
      const pid3 = db.telegramIndex['331103']!;
      const q = db.matchmaking_queue[pid3];
      if (q) {
        q.last_heartbeat = new Date(Date.now() - 45_000).toISOString();
      }
    });
    const stalePollRes = await fetch(`${baseUrl}/api/matchmaking/poll`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p3Init },
      body: JSON.stringify({}),
    });
    assert.equal(stalePollRes.status, 404);

    // 5. 20s Bot Fallback endpoint creates E-rank bot duel with fair non-inflated card stats
    const botRes = await fetch(`${baseUrl}/api/matchmaking/bot-fallback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p3Init },
      body: JSON.stringify({ mode: '1v1' }),
    });
    assert.equal(botRes.status, 200);
    const botJson = (await botRes.json()) as {
      matchStatus: string;
      battleId: string;
      duel: { opponentRank: string; opponentPool: Array<{ atk: number; def: number; maxHp: number }> };
      opponent: { type: string; rank: string };
    };
    assert.equal(botJson.matchStatus, 'MATCHED');
    assert.equal(botJson.opponent.type, 'BOT');
    assert.equal(botJson.opponent.rank, 'E');
    assert.equal(botJson.duel.opponentRank, 'E');
    const maxOppAtk = Math.max(...botJson.duel.opponentPool.map((c) => c.atk));
    assert.ok(maxOppAtk <= 7, `E-rank bot ATK should be fair (got ${maxOppAtk})`);

    // 6. Mailbox mark-read updates unreadCount cleanly
    await store.runTransaction((db) => {
      const pid3 = db.telegramIndex['331103']!;
      db.player_mailboxes[pid3] = [
        {
          id: 'mail-test-1',
          player_id: pid3,
          category: 'GIFT',
          title: 'Starter Gift',
          message: '+50 Cores granted.',
          created_at: new Date().toISOString(),
          read: false,
        },
      ];
    });
    const mailBefore = await fetch(`${baseUrl}/api/player/mailbox`, {
      headers: { 'X-Telegram-Init-Data': p3Init },
    });
    const mailBeforeJson = (await mailBefore.json()) as { unreadCount: number };
    assert.equal(mailBeforeJson.unreadCount, 1);

    const markRes = await fetch(`${baseUrl}/api/player/mailbox/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': p3Init },
      body: JSON.stringify({ ids: ['mail-test-1'] }),
    });
    assert.equal(markRes.status, 200);
    const markJson = (await markRes.json()) as { unreadCount: number };
    assert.equal(markJson.unreadCount, 0);
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

test('End-to-end exact deck-to-battle sync, persistent card damage/destruction, and POST /api/card/repair', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, store, close } = await startTestServer();

  try {
    const pInit = makeSignedInitData(662244, 'DeckSyncTester');
    const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({}),
    });
    assert.equal(authRes.status, 200);
    const { player: initialPlayer, sessionToken } = (await authRes.json()) as {
      player: typeof INITIAL_PLAYER_STATE;
      sessionToken: string;
    };
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    };

    // Damage the first equipped card on server DB and verify battle/start deploys exact equipped IDs + HP
    const equippedIds = (initialPlayer.deckSlots ?? []).filter((id): id is string => Boolean(id)).slice(0, 5);
    assert.ok(equippedIds.length >= 3);
    const firstCardId = equippedIds[0]!;

    await store.runTransaction((db) => {
      const pid = db.telegramIndex['662244']!;
      const card = (db.cards_inventory[pid] ?? []).find((c) => c.card_id === firstCardId);
      if (card) {
        card.max_hp = Math.max(8, card.max_hp ?? card.stats.hp ?? 10);
        card.current_hp = 3;
      } else {
        const sc = (db.shadow_cards[pid] ?? []).find((c) => c.monochrome_copy_data.id === firstCardId);
        if (sc) {
          sc.monochrome_copy_data.maxHp = Math.max(8, sc.monochrome_copy_data.maxHp ?? sc.frozen_stats.hp ?? 10);
          sc.monochrome_copy_data.currentHp = 3;
        }
      }
      db.players[pid]!.cores = 120;
    });

    const startRes = await fetch(`${baseUrl}/api/battle/start`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ mode: '1v1', fromScenario: false }),
    });
    assert.equal(startRes.status, 200);
    const started = (await startRes.json()) as {
      battleId: string;
      duel: {
        playerHand: Array<{ id: string; currentHp: number; maxHp: number }>;
        playerReserve: Array<{ id: string; currentHp: number; maxHp: number }>;
      };
    };
    const deployedIds = [
      ...started.duel.playerHand.map((c) => c.id),
      ...started.duel.playerReserve.map((c) => c.id),
    ].sort();
    assert.deepEqual(deployedIds, [...equippedIds].sort());
    const deployedDamaged = [...started.duel.playerHand, ...started.duel.playerReserve].find(
      (c) => c.id === firstCardId,
    )!;
    assert.equal(deployedDamaged.currentHp, 3);

    // Repair damaged card via POST /api/card/repair -> full HP restored + zero ledger drift
    const repairRes = await fetch(`${baseUrl}/api/card/repair`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ cardId: firstCardId }),
    });
    assert.equal(repairRes.status, 200);
    const repairJson = (await repairRes.json()) as {
      cost: number;
      player: { cores: number; deck: Array<{ id: string; currentHp?: number; maxHp?: number }> };
    };
    assert.ok(repairJson.cost > 0);
    const repairedCard = repairJson.player.deck.find((c) => c.id === firstCardId)!;
    assert.equal(repairedCard.currentHp, repairedCard.maxHp);

    // Check ledger drift and CARD_REPAIR entry
    const audit = await store.readOnly((db) => {
      const pid = db.telegramIndex['662244']!;
      return {
        drift: checkLedgerDrift(db.players[pid]!, db.ledger),
        hasRepairReason: db.ledger.some((l) => l.reason === `CARD_REPAIR:${firstCardId}`),
      };
    });
    assert.equal(audit.drift.hasDrift, false);
    assert.equal(audit.hasRepairReason, true);
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

test('Server deck slots and atomic multi-card burn persist permanently across reloads', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, store, close } = await startTestServer();

  try {
    const pInit = makeSignedInitData(663355, 'PersistHero');
    const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({}),
    });
    assert.equal(authRes.status, 200);
    const { player: p0, sessionToken } = (await authRes.json()) as {
      player: typeof INITIAL_PLAYER_STATE;
      sessionToken: string;
    };
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    };

    // Ensure at least 7 non-shadow cards so we have 1 target + 2 fuel distinct from target
    await store.runTransaction((db) => {
      const pid = db.telegramIndex['663355']!;
      const inv = db.cards_inventory[pid]!;
      for (let i = 1; i <= 3; i++) {
        inv.push({
          player_id: pid,
          card_id: `fuel-test-${i}`,
          name: `Test Fuel ${i}`,
          rarity: 'COMMON',
          class: 'WARRIOR',
          stats: { atk: 3, def: 2, hp: 8, baseAtk: 3, baseDef: 2, baseHp: 8 },
          max_hp: 8,
          current_hp: 8,
          mastery: 0,
          level: 0,
          burned_from: [],
          equipped: false,
          special: 'Pierce',
          star_tier: 1,
        });
      }
    });

    const targetId = p0.deck.find((c) => c.rarity === 'RARE' || c.rarity === 'COMMON')!.id;
    // Equip unequipped fuel-test-3 into slot 0 via server endpoint
    const eqRes = await fetch(`${baseUrl}/api/player/deck-slot`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'toggle', cardId: 'fuel-test-3', preferredSlotIdx: 0 }),
    });
    assert.equal(eqRes.status, 200);
    const eqJson = (await eqRes.json()) as { player: typeof INITIAL_PLAYER_STATE };
    assert.ok(eqJson.player.deckSlots.includes('fuel-test-3'));

    // Reload -> equipped state persists
    const me1Res = await fetch(`${baseUrl}/api/player/me`, { headers });
    const me1 = (await me1Res.json()) as { player: typeof INITIAL_PLAYER_STATE };
    assert.ok(me1.player.deckSlots.includes('fuel-test-3'));

    // Burn 2 distinct fuel cards into targetId atomically
    const burnRes = await fetch(`${baseUrl}/api/cards/burn`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ targetCardId: targetId, fodderCardIds: ['fuel-test-1', 'fuel-test-2', 'fuel-test-3'] }),
    });
    assert.equal(burnRes.status, 200);
    const burnJson = (await burnRes.json()) as { player: typeof INITIAL_PLAYER_STATE };
    assert.equal(burnJson.player.deck.some((c) => c.id === 'fuel-test-1'), false);
    assert.equal(burnJson.player.deck.some((c) => c.id === 'fuel-test-2'), false);
    assert.equal(burnJson.player.deck.some((c) => c.id === 'fuel-test-3'), false);
    assert.equal(burnJson.player.deckSlots.includes('fuel-test-3'), false);
    const upgradedAfter = burnJson.player.deck.find((c) => c.id === targetId)!;
    assert.ok((upgradedAfter.upgradeLevel ?? 0) >= 3);

    // Reload -> burned fuel cards must NEVER reappear and deck slot stays cleared
    const me2Res = await fetch(`${baseUrl}/api/player/me`, { headers });
    const me2 = (await me2Res.json()) as { player: typeof INITIAL_PLAYER_STATE };
    assert.equal(me2.player.deck.some((c) => c.id === 'fuel-test-1'), false);
    assert.equal(me2.player.deck.some((c) => c.id === 'fuel-test-2'), false);
    assert.equal(me2.player.deck.some((c) => c.id === 'fuel-test-3'), false);
    assert.equal(me2.player.deckSlots.includes('fuel-test-3'), false);
    assert.equal('insight' in me2.player, false);

    // Verify CARD_BURN ledger entry recorded with zero ledger drift
    const burnAudit = await store.readOnly((db) => {
      const pid = db.telegramIndex['663355']!;
      return {
        drift: checkLedgerDrift(db.players[pid]!, db.ledger),
        hasBurnLog: db.ledger.some((l) => l.player_id === pid && l.reason.startsWith(`CARD_BURN:${targetId}:`)),
      };
    });
    assert.equal(burnAudit.drift.hasDrift, false);
    assert.equal(burnAudit.hasBurnLog, true);
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

test('Passive Skill backend APIs: catalog, cooldown persistence on activate, permanent rank pick, and special reward mailbox claim', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, close, store } = await startTestServer();
  try {
    const initData = makeSignedInitData(778899, 'skill_tester');
    const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': initData,
      },
      body: JSON.stringify({}),
    });
    assert.equal(authRes.status, 200);
    const { sessionToken } = (await authRes.json()) as { sessionToken: string };
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    };

    // 0. Default skill_registry starts EMPTY (no built-in passive skills)
    const emptyCatRes = await fetch(`${baseUrl}/api/skills/catalog`, { headers });
    assert.equal(emptyCatRes.status, 200);
    const emptyCatJson = (await emptyCatRes.json()) as { skills: Array<{ skill_id: string }> };
    assert.equal(emptyCatJson.skills.length, 0);

    // Seed admin-created skills into db.skill_registry and grant ownership for testing
    await store.runTransaction((db) => {
      db.skill_registry = db.skill_registry ?? {};
      db.skill_registry['emerald-chalice'] = {
        skill_id: 'emerald-chalice',
        name: 'Emerald Chalice',
        type: 'NORMAL',
        effect_type: 'HEALING',
        icon_key: 'heal-chalice',
        category: 'oracle',
        rarity: 'COMMON',
        shortDesc: 'Restore +2 HP to 1 ally',
        target_count: 1,
        target_scope: 'ALL',
        heal_per_card: 2,
        duration: 'PHASE',
        trigger_phase: 'PHASE_1_AUTO_CLASH',
        frequency: 'ONCE_PER_DUEL',
        cooldown_seconds: 0,
        unlock_source: { kind: 'RANK', refId: 'E' },
        active: true,
        maxLevel: 3,
        baseCost: 20,
      };
      db.skill_registry['iron-surge'] = {
        skill_id: 'iron-surge',
        name: 'Iron Surge',
        type: 'NORMAL',
        effect_type: 'BOOSTER',
        icon_key: 'boost-chevron',
        category: 'combat',
        rarity: 'COMMON',
        shortDesc: '+1 DEF to 1 ally',
        target_count: 1,
        target_scope: 'ALL',
        stat_type: 'DEF',
        boost_amount: 1,
        duration: 'PHASE',
        trigger_phase: 'PHASE_1_AUTO_CLASH',
        frequency: 'ONCE_PER_DUEL',
        cooldown_seconds: 0,
        unlock_source: { kind: 'RANK', refId: 'E' },
        active: true,
        maxLevel: 3,
        baseCost: 20,
      };
      db.skill_registry['astral-swap'] = {
        skill_id: 'astral-swap',
        name: 'Astral Swap',
        type: 'SPECIAL',
        effect_type: 'STANCE_SWAP',
        icon_key: 'swap-twin-arrows',
        category: 'shadow',
        rarity: 'LEGENDARY',
        shortDesc: 'Swap 1 ally with 1 enemy slot',
        target_count: 1,
        target_scope: 'ALL',
        duration: 'DUEL',
        trigger_phase: 'PHASE_1_AUTO_CLASH',
        frequency: 'ONCE_PER_DUEL',
        cooldown_seconds: 7200,
        unlock_source: { kind: 'ADMIN_GIFT', refId: 'admin-event' },
        active: true,
        maxLevel: 1,
        baseCost: 50,
      };
      db.skill_registry['shatter-curse'] = {
        skill_id: 'shatter-curse',
        name: 'Shatter Curse',
        type: 'SPECIAL',
        effect_type: 'STANCE_NERF',
        icon_key: 'nerf-shard',
        category: 'combat',
        rarity: 'MYTHIC',
        shortDesc: '-2 DEF to 1 enemy',
        target_count: 1,
        target_scope: 'ALL',
        stat_type: 'DEF',
        reduction_amount: 2,
        duration: 'PHASE',
        trigger_phase: 'PHASE_1_AUTO_CLASH',
        frequency: 'ONCE_PER_DUEL',
        cooldown_seconds: 0,
        unlock_source: { kind: 'QUEST', refId: 'quest-dawn-1' },
        active: true,
        maxLevel: 3,
        baseCost: 40,
      };
      const pid = db.telegramIndex['778899']!;
      const p = db.players[pid]!;
      p.owned_skill_ids = Array.from(new Set([...(p.owned_skill_ids ?? []), 'emerald-chalice', 'astral-swap']));
      p.equipped_skill_ids = ['emerald-chalice', 'astral-swap'];
    });

    // 1. Catalog endpoint lists admin-created dynamic skills
    const catRes = await fetch(`${baseUrl}/api/skills/catalog`, { headers });
    assert.equal(catRes.status, 200);
    const catJson = (await catRes.json()) as { skills: Array<{ skill_id: string }> };
    assert.equal(catJson.skills.length, 4);
    assert.ok(catJson.skills.some((s) => s.skill_id === 'astral-swap'));

    // 2. Activate STANCE_SWAP starts 2h cooldown and persists across GET /api/player/me
    const dummyDuel = {
      playerSlots: {
        WARRIOR: { id: 'p1', name: 'P1', role: 'WARRIOR', atk: 5, def: 3, currentHp: 8, maxHp: 8, rarity: 'COMMON', power: 5, special: 'Pierce' },
        SENTINEL: null,
        MAGE: null,
      },
      playerHand: [],
      opponentSlots: {
        WARRIOR: { id: 'e1', name: 'E1', role: 'WARRIOR', atk: 4, def: 4, currentHp: 7, maxHp: 7, rarity: 'COMMON', power: 4, special: 'Shield' },
        SENTINEL: null,
        MAGE: null,
      },
      opponentPool: [],
      playerHp: 20,
      playerMaxHp: 20,
      opponentHp: 20,
      opponentMaxHp: 20,
      combatLog: ['Ready'],
      usedSkillIdsDuel: [],
      usedSkillIdsPhase: [],
      tempStatBuffs: [],
    };
    const actRes = await fetch(`${baseUrl}/api/skills/activate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        skillId: 'astral-swap',
        duel: dummyDuel,
        playerSlotRole: 'WARRIOR',
        enemySlotRole: 'WARRIOR',
      }),
    });
    assert.equal(actRes.status, 200);
    const actJson = (await actRes.json()) as {
      ok: boolean;
      cooldownStartedSec: number;
      cooldownUntilMs: number | null;
      duel: { playerSlots: { WARRIOR: { id: string } }; opponentSlots: { WARRIOR: { id: string } } };
    };
    assert.equal(actJson.ok, true);
    assert.equal(actJson.cooldownStartedSec, 7200);
    assert.ok(actJson.cooldownUntilMs && actJson.cooldownUntilMs > Date.now() + 7000 * 1000);
    assert.equal(actJson.duel.playerSlots.WARRIOR.id, 'e1');
    assert.equal(actJson.duel.opponentSlots.WARRIOR.id, 'p1');

    // Reload -> cooldown persisted
    const meRes = await fetch(`${baseUrl}/api/player/me`, { headers });
    const meJson = (await meRes.json()) as { player: { skillCooldowns?: Record<string, number> } };
    assert.ok((meJson.player.skillCooldowns?.['astral-swap'] ?? 0) > Date.now() + 7000 * 1000);

    // Immediate re-activation blocked by cooldown
    const reActRes = await fetch(`${baseUrl}/api/skills/activate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        skillId: 'astral-swap',
        duel: dummyDuel,
        playerSlotRole: 'WARRIOR',
        enemySlotRole: 'WARRIOR',
      }),
    });
    assert.equal(reActRes.status, 400);

    // 3. Permanent Rank 1-of-3 Skill Choice picker
    const pick1 = await fetch(`${baseUrl}/api/skills/pick-rank`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ rank: 'E', skillId: 'emerald-chalice' }),
    });
    assert.equal(pick1.status, 200);
    const pick1Json = (await pick1.json()) as { player: { rankSkillChoices?: Record<string, string> } };
    assert.equal(pick1Json.player.rankSkillChoices?.E, 'emerald-chalice');

    const pick2 = await fetch(`${baseUrl}/api/skills/pick-rank`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ rank: 'E', skillId: 'iron-surge' }),
    });
    assert.equal(pick2.status, 409);

    // 4. Special Skill reward claim unlocks ownership and posts Mailbox notification
    await store.runTransaction((db) => {
      const pid = db.telegramIndex['778899']!;
      const p = db.players[pid]!;
      p.owned_skill_ids = (p.owned_skill_ids ?? []).filter((id) => id !== 'shatter-curse');
    });
    const claimRes = await fetch(`${baseUrl}/api/skills/claim-reward`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ skillId: 'shatter-curse', sourceId: 'quest-dawn-1' }),
    });
    assert.equal(claimRes.status, 200);
    const claimJson = (await claimRes.json()) as { player: { ownedSkillIds?: string[] } };
    assert.ok(claimJson.player.ownedSkillIds?.includes('shatter-curse'));

    const hasMail = await store.readOnly((db) => {
      const pid = db.telegramIndex['778899']!;
      return (db.player_mailboxes[pid] ?? []).some(
        (m) => m.title.includes('Special Skill Unlocked') && m.message.includes('Shatter Curse'),
      );
    });
    assert.equal(hasMail, true);
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

test('Deck slots stay equipped across mailbox/reload and atomic burn removes equipped fuel permanently; foil endpoint returns 410', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, store, close } = await startTestServer();

  try {
    const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': makeSignedInitData(881199, 'BurnTester'),
      },
      body: JSON.stringify({}),
    });
    assert.equal(authRes.status, 200);
    const { sessionToken } = (await authRes.json()) as { sessionToken: string };
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    };

    // Seed 6 distinct card instances directly in authoritative server inventory
    await store.runTransaction((db) => {
      const pid = db.telegramIndex['881199']!;
      const player = db.players[pid]!;
      db.cards_inventory[pid] = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'].map((id) =>
        shadowCardToInventoryRecord(pid, {
          id,
          sourceCardId: id,
          name: `Unit ${id}`,
          rarity: 'RARE',
          cost: 2,
          power: 'ATK 8',
          atk: 8,
          def: 5,
          hp: 16,
          baseAtk: 8,
          baseDef: 5,
          baseHp: 16,
          special: 'Pierce',
          upgradeLevel: 0,
          equipped: false,
        }),
      );
      player.deck_slots = [null, null, null, null, null];
    });

    // Equip 5 distinct instances explicitly
    for (let i = 0; i < 5; i++) {
      const r = await fetch(`${baseUrl}/api/player/deck-slot`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'toggle', cardId: `u${i + 1}`, preferredSlotIdx: i }),
      });
      assert.equal(r.status, 200);
    }

    // Mailbox poll and profile reload must preserve all 5 equipped instance IDs
    const mailRes = await fetch(`${baseUrl}/api/player/mailbox`, { headers });
    assert.equal(mailRes.status, 200);
    const me1Res = await fetch(`${baseUrl}/api/player/me`, { headers });
    const me1 = (await me1Res.json()) as { player: { deckSlots: (string | null)[] } };
    assert.deepEqual(me1.player.deckSlots, ['u1', 'u2', 'u3', 'u4', 'u5']);

    // Foil endpoint is permanently disabled
    const foilRes = await fetch(`${baseUrl}/api/player/foil`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ foilId: 'foil' }),
    });
    assert.equal(foilRes.status, 410);

    // Reject unowned fuel ID cleanly
    const badBurn = await fetch(`${baseUrl}/api/cards/burn`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ targetCardId: 'u1', fodderCardIds: ['ghost-id'] }),
    });
    assert.equal(badBurn.status, 404);

    // Burn equipped fuel 'u2' into 'u1' (even if duplicated in request payload)
    const burnRes = await fetch(`${baseUrl}/api/cards/burn`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ targetCardId: 'u1', fodderCardIds: ['u2', 'u2'] }),
    });
    assert.equal(burnRes.status, 200);
    const burnJson = (await burnRes.json()) as {
      player: { deck: Array<{ id: string; upgradeLevel?: number }>; deckSlots: (string | null)[] };
    };
    assert.equal(burnJson.player.deck.some((c) => c.id === 'u2'), false);
    assert.deepEqual(burnJson.player.deckSlots, ['u1', null, 'u3', 'u4', 'u5']);
    assert.equal(burnJson.player.deck.find((c) => c.id === 'u1')?.upgradeLevel, 1);

    // Reload after burn -> fuel stays gone, slot 1 stays empty, burned_from deduplicated
    const me2Res = await fetch(`${baseUrl}/api/player/me`, { headers });
    const me2 = (await me2Res.json()) as {
      player: { deck: Array<{ id: string }>; deckSlots: (string | null)[] };
    };
    assert.equal(me2.player.deck.some((c) => c.id === 'u2'), false);
    assert.deepEqual(me2.player.deckSlots, ['u1', null, 'u3', 'u4', 'u5']);

    const audit = await store.readOnly((db) => {
      const pid = db.telegramIndex['881199']!;
      const invTarget = (db.cards_inventory[pid] ?? []).find((c) => c.card_id === 'u1');
      const hasLog = db.ledger.some((l) => l.player_id === pid && l.reason.startsWith('CARD_BURN:u1:u2'));
      return { burnedFrom: invTarget?.burned_from ?? [], hasLog };
    });
    assert.deepEqual(audit.burnedFrom, ['u2']);
    assert.equal(audit.hasLog, true);
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

test('matchmaking prefers real players for first 10s then auto-matches equal-rank Gate Bot at 10s', async () => {
  const { joinServerMatchmaking, pollServerMatchmaking, AUTO_BOT_FALLBACK_MS } = await import(
    './matchmaking.ts'
  );
  const { createInitialPlayerInDb } = await import('./store.ts');
  assert.equal(AUTO_BOT_FALLBACK_MS, 10_000);

  const store = new ServerStore(null);
  await store.runTransaction((db) => {
    const t0 = 1_700_000_000_000;
    const p1 = createInitialPlayerInDb(db, {
      telegramId: '992201',
      username: '@SoloHunter',
      ip: '127.0.0.1',
      deviceFingerprint: 'fp-test-992201',
      accountAgeDaysEstimate: 90,
    });
    const join = joinServerMatchmaking(db, p1.player_id, { mode: '1v1', nowMs: t0 });
    assert.equal(join.ok, true);
    assert.equal(join.matchStatus, 'WAITING');

    // Before 10s (at 6s), still WAITING for real players
    const poll6s = pollServerMatchmaking(db, p1.player_id, t0 + 6_000);
    assert.equal(poll6s.ok, true);
    assert.equal(poll6s.matchStatus, 'WAITING');
    assert.equal('autoBotFallbackInMs' in poll6s ? poll6s.autoBotFallbackInMs : -1, 4_000);

    // At 10s with no real player available, auto-match equal-rank Gate Bot with clear notice
    const poll10s = pollServerMatchmaking(db, p1.player_id, t0 + 10_000);
    assert.equal(poll10s.ok, true);
    assert.equal(poll10s.matchStatus, 'MATCHED');
    if (poll10s.matchStatus === 'MATCHED') {
      assert.equal(poll10s.opponent?.type, 'BOT');
      assert.equal(poll10s.opponent?.rank, p1.rank);
      assert.equal('autoMatchedBot' in poll10s ? poll10s.autoMatchedBot : false, true);
      const notice = 'notice' in poll10s ? poll10s.notice ?? '' : '';
      assert.match(notice, /No real opponents nearby.*equal-rank Gate Bot/i);
    }
  });
});

test('Pack opening atomically deducts 40 Cores (including Admin-gifted Cores), rejects insufficient balance, and tracks card supply', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, close, store } = await startTestServer();
  const { adminGiftPlayer } = await import('./adminService.ts');
  try {
    const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': makeSignedInitData(445566, 'PackTester'),
      },
      body: JSON.stringify({}),
    });
    assert.equal(authRes.status, 200);
    const { sessionToken } = (await authRes.json()) as { sessionToken: string };
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    };

    // Set player cores to 50 and test standard pack open deducts 40 -> 10
    await store.runTransaction((db) => {
      const pid = db.telegramIndex['445566']!;
      db.players[pid]!.cores = 50;
    });

    const open1 = await fetch(`${baseUrl}/api/packs/open`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ packId: 'obsidian-rune-pack' }),
    });
    assert.equal(open1.status, 200);
    const open1Json = (await open1.json()) as {
      player: { cores: number; packOpenCount: number; deck: Array<{ id: string; sourceCardId?: string; serialNumber?: number }> };
    };
    assert.equal(open1Json.player.cores, 10);
    assert.equal(open1Json.player.packOpenCount, 1);

    // Reload persists deduction
    const me1 = (await (await fetch(`${baseUrl}/api/player/me`, { headers })).json()) as { player: { cores: number } };
    assert.equal(me1.player.cores, 10);

    // Insufficient cores (10 < 40) rejected with 400 + exact message
    const openLow = await fetch(`${baseUrl}/api/packs/open`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ packId: 'obsidian-rune-pack' }),
    });
    assert.equal(openLow.status, 400);
    const lowJson = (await openLow.json()) as { error: string };
    assert.match(lowJson.error, /Not enough Cores — need 40/);

    // Admin gifts 40 Cores into player.cores; player can spend them and drop back to 10
    await store.runTransaction((db) => {
      adminGiftPlayer(
        db,
        { adminId: 'admin-test', ip: '127.0.0.1', source: 'api' },
        {
          telegramId: '445566',
          cores: 40,
          reason: 'pack-test-gift',
        },
      );
    });

    const meGifted = (await (await fetch(`${baseUrl}/api/player/me`, { headers })).json()) as { player: { cores: number } };
    assert.equal(meGifted.player.cores, 50);

    const open2 = await fetch(`${baseUrl}/api/packs/open`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ packId: 'obsidian-rune-pack' }),
    });
    assert.equal(open2.status, 200);
    const open2Json = (await open2.json()) as {
      opened: { cards: Array<{ isDuplicate: boolean; duplicateCores: number }> };
      player: { cores: number; deck: Array<{ id: string; sourceCardId?: string }> };
    };
    const dupCores = open2Json.opened.cards.reduce((sum, c) => sum + (c.isDuplicate ? c.duplicateCores : 0), 0);
    assert.equal(open2Json.player.cores, 50 - 40 + dupCores);

    // Verify exact -40 PACK_OPEN ledger entry was recorded for both pack openings
    const packDebits = await store.readOnly((db) => {
      const pid = db.telegramIndex['445566']!;
      return db.ledger.filter((l) => l.player_id === pid && l.reason.startsWith('PACK_OPEN') && l.delta_amount < 0);
    });
    assert.equal(packDebits.length, 2);
    assert.equal(packDebits[0]?.delta_amount, -40);
    assert.equal(packDebits[1]?.delta_amount, -40 + dupCores);

    // Verify supply existingCount increments on mint and decrements on burn
    const burnCandidate = await store.readOnly((db) => {
      const pid = db.telegramIndex['445566']!;
      const inv = db.cards_inventory[pid] ?? [];
      const nonShadow = inv.filter((c) => c.rarity !== 'SHADOW' && c.source_card_id && db.global_cards[c.source_card_id]);
      if (nonShadow.length < 2) return null;
      const target = nonShadow[0]!;
      const fodder = nonShadow[1]!;
      const gc = db.global_cards[fodder.source_card_id!]!;
      return {
        targetId: target.card_id,
        fodderId: fodder.card_id,
        sourceId: gc.id,
        existingBefore: gc.existingCount ?? 0,
      };
    });
    if (burnCandidate) {
      assert.ok(burnCandidate.existingBefore >= 1);
      const burnRes = await fetch(`${baseUrl}/api/cards/burn`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ targetCardId: burnCandidate.targetId, fodderCardId: burnCandidate.fodderId }),
      });
      assert.equal(burnRes.status, 200);
      const existingAfter = await store.readOnly((db) => db.global_cards[burnCandidate.sourceId]?.existingCount ?? -1);
      assert.equal(existingAfter, Math.max(0, burnCandidate.existingBefore - 1));
    }
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

test('Phase 2 deck integrity blocks unowned/unequipped Shadow cards across matchmaking & battle endpoints, logs 400 anticheat, and updates RP/rank immediately', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, store, close } = await startTestServer();

  try {
    const initData = makeSignedInitData(880099, 'DeckIntegrityTester');
    const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': initData,
        'X-Device-Fingerprint': 'fp-integrity-1',
      },
      body: JSON.stringify({}),
    });
    assert.equal(authRes.status, 200);
    const authJson = (await authRes.json()) as {
      sessionToken: string;
      player: typeof INITIAL_PLAYER_STATE;
    };
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authJson.sessionToken}`,
      'X-Telegram-Init-Data': initData,
      'X-Device-Fingerprint': 'fp-integrity-1',
    };

    // Pick actual granted starter cards from the live registry instead of hardcoded c1..c5
    assert.ok(authJson.player.deck.length >= 4, 'Expected at least 4 active starter cards from registry');
    const [unequippedCard, equippedA, equippedB, equippedC] = authJson.player.deck;
    assert.ok(unequippedCard && equippedA && equippedB && equippedC);

    // Unequip the first card so we can verify owned-but-unequipped cards are blocked server-side
    const slotRes = await fetch(`${baseUrl}/api/player/deck-slot`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'toggle', cardId: unequippedCard.id }),
    });
    assert.equal(slotRes.status, 200);

    // 1. Matchmaking bot fallback must contain ZERO Shadow cards and ZERO unequipped cards in playerHand & playerReserve
    const botMatchRes = await fetch(`${baseUrl}/api/matchmaking/bot-fallback`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ mode: '1v1', fromScenario: false }),
    });
    assert.equal(botMatchRes.status, 200);
    const botMatch = (await botMatchRes.json()) as {
      battleId: string;
      seed: string;
      nonce: string;
      duel: ReturnType<typeof createBattleStateFromPlayer>;
    };
    const botPool = [...botMatch.duel.playerHand, ...botMatch.duel.playerReserve];
    assert.equal(botPool.length, authJson.player.deck.length - 1);
    assert.equal(botPool.some((c) => c.rarity === 'SHADOW' || c.id === unequippedCard.id), false);

    // 2. Submitting an unowned card ID to /api/battle/assign -> 400 + ANTI_CHEAT_UNOWNED_CARD_DEPLOY
    const unownedAssign = await fetch(`${baseUrl}/api/battle/assign`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        battleId: botMatch.battleId,
        slots: { WARRIOR: 'phantom-shadow-999', SENTINEL: equippedA.id, MAGE: equippedB.id },
      }),
    });
    assert.equal(unownedAssign.status, 400);

    // Submitting owned-but-unequipped card to /api/battle/end-phase -> 400 + anticheat log
    const unequippedEndPhase = await fetch(`${baseUrl}/api/battle/end-phase`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        battleId: botMatch.battleId,
        slots: { WARRIOR: unequippedCard.id, SENTINEL: equippedA.id, MAGE: equippedB.id },
      }),
    });
    assert.equal(unequippedEndPhase.status, 400);

    // Submitting unowned/unequipped flex reserve card to /api/battle/flex -> 400
    const badFlex = await fetch(`${baseUrl}/api/battle/flex`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        battleId: botMatch.battleId,
        op: 'swap',
        reserveCardId: unequippedCard.id,
        handCardId: equippedB.id,
      }),
    });
    assert.equal(badFlex.status, 400);

    const anticheatCount = await store.readOnly((db) => {
      const pid = db.telegramIndex['880099']!;
      return db.anticheat_logs.filter(
        (l) => l.player_id === pid && l.event_type === 'ANTI_CHEAT_UNOWNED_CARD_DEPLOY',
      ).length;
    });
    assert.ok(anticheatCount >= 3);

    // 3. Removed legacy 2v2 route stays unavailable (404)
    const legacy2v2 = await fetch(`${baseUrl}/api/2v2/create`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ fromScenario: false }),
    });
    assert.equal(legacy2v2.status, 404);

    // 4. Winning a duel immediately updates RP, rank, and persisted player state
    await store.runTransaction((db) => {
      const pid = db.telegramIndex['880099']!;
      const p = db.players[pid]!;
      p.rp = 490; // 10 RP away from D-Rank (500 RP)
      p.rank = 'E';
      const battle = db.battles[botMatch.battleId]!;
      battle.duel_state.opponentHp = 1;
      battle.duel_state.opponentPool = [];
      battle.duel_state.opponentSlots = { WARRIOR: null, SENTINEL: null, MAGE: null };
      if (battle.duel_state.playerHand[0]) {
        battle.duel_state.playerHand[0] = {
          ...battle.duel_state.playerHand[0]!,
          atk: 12,
          special: 'Double Attack',
        };
      }
    });
    const winCardId = botMatch.duel.playerHand[0]!.id;
    const winSlots = { WARRIOR: winCardId, SENTINEL: null, MAGE: null };
    const winChecksum = computePlanChecksum({
      battleId: botMatch.battleId,
      turn: botMatch.duel.turn,
      slots: winSlots,
      playerHp: botMatch.duel.playerHp,
      opponentHp: 1,
      seed: botMatch.seed,
      nonce: botMatch.nonce,
    });
    const winRes = await fetch(`${baseUrl}/api/battle/end-phase`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        battleId: botMatch.battleId,
        slots: winSlots,
        clientChecksum: winChecksum,
      }),
    });
    assert.equal(winRes.status, 200);
    const winJson = (await winRes.json()) as {
      nextDuel: { phase: string; winner: string | null; rpReward: number };
      player: { rp: number; rank: string; ladderRank: string };
    };
    assert.equal(winJson.nextDuel.phase, 'DUEL_END');
    assert.equal(winJson.nextDuel.winner, 'PLAYER');
    assert.ok(winJson.nextDuel.rpReward > 0);
    assert.ok(winJson.player.rp >= 500);
    assert.equal(winJson.player.rank, 'D');

    const meAfter = (await (await fetch(`${baseUrl}/api/player/me`, { headers })).json()) as {
      player: { rp: number; rank: string };
    };
    assert.equal(meAfter.player.rp, winJson.player.rp);
    assert.equal(meAfter.player.rank, 'D');
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

test('Practice Room allows damaged cards, turn/phase resets, zero RP/Cores/CardHP loss, and Suggest Deck updates slots', async () => {
  const prevToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
  const { baseUrl, store, close } = await startTestServer();

  try {
    const pInit = makeSignedInitData(880177, 'PracticeTester');
    const authRes = await fetch(`${baseUrl}/api/auth/telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': pInit },
      body: JSON.stringify({}),
    });
    const { sessionToken, player: initPlayer } = (await authRes.json()) as {
      sessionToken: string;
      player: { rp: number; cores: number; wins: number; deck: Array<{ id: string; hp: number; currentHp?: number }> };
    };
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    };

    // Damage first equipped card to verify Practice Room allows damaged cards without error
    await store.runTransaction((db) => {
      const pid = db.telegramIndex['880177']!;
      const firstInst = (db.cards_inventory[pid] ?? [])[0];
      if (firstInst) {
        firstInst.current_hp = 1;
      }
    });

    // Test Suggest Deck server endpoint
    const sugRes = await fetch(`${baseUrl}/api/player/deck-slot`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'suggest' }),
    });
    assert.equal(sugRes.status, 200);
    const sugJson = (await sugRes.json()) as { action: string; player: { deckSlots: Array<string | null> } };
    assert.equal(sugJson.action, 'suggest');
    assert.equal(sugJson.player.deckSlots.length, 5);

    // Start Practice Room battle
    const startRes = await fetch(`${baseUrl}/api/battle/start`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        isPractice: true,
        practiceDifficulty: 'PASSIVE',
        customSlots: initPlayer.deck.slice(0, 5).map((c) => c.id),
      }),
    });
    assert.equal(startRes.status, 200);
    const startJson = (await startRes.json()) as {
      battleId: string;
      duel: { turn: number; isPractice?: boolean; playerHand: Array<{ id: string }> };
    };
    assert.ok(startJson.battleId);
    assert.equal(startJson.duel.isPractice, true);

    // Practice Reset Phase / Turn succeeds and resets turn state cleanly
    const resetRes = await fetch(`${baseUrl}/api/battle/practice-reset`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ battleId: startJson.battleId, op: 'phase' }),
    });
    assert.equal(resetRes.status, 200);
    const resetJson = (await resetRes.json()) as {
      duel: { turn: number; phase: string; isPractice?: boolean; playerHand: Array<{ id: string }> };
    };
    assert.equal(resetJson.duel.phase, 'PLANNING');
    assert.equal(resetJson.duel.isPractice, true);

    // End battle with opponent win in Practice -> zero RP/Cores mutation
    const attackingCardId = resetJson.duel.playerHand[0]!.id;
    await store.runTransaction((db) => {
      const b = db.battles[startJson.battleId]!;
      b.duel_state.opponentHp = 1;
      b.duel_state.opponentPool = [];
      b.duel_state.opponentSlots = { WARRIOR: null, SENTINEL: null, MAGE: null };
      if (b.duel_state.playerHand[0]) {
        b.duel_state.playerHand[0] = { ...b.duel_state.playerHand[0]!, atk: 15, special: 'Double Attack' };
      }
    });
    const pWinRes = await fetch(`${baseUrl}/api/battle/end-phase`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        battleId: startJson.battleId,
        slots: { WARRIOR: attackingCardId, SENTINEL: null, MAGE: null },
      }),
    });
    assert.equal(pWinRes.status, 200);
    const pWinJson = (await pWinRes.json()) as {
      player: { rp: number; cores: number; wins: number };
    };
    assert.equal(pWinJson.player.rp, initPlayer.rp);
    assert.equal(pWinJson.player.cores, initPlayer.cores);
    assert.equal(pWinJson.player.wins, initPlayer.wins);
  } finally {
    if (prevToken === undefined) {
      delete process.env.TELEGRAM_BOT_TOKEN;
    } else {
      process.env.TELEGRAM_BOT_TOKEN = prevToken;
    }
    await close();
  }
});

