import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MISSING_API_BASE_ERROR,
  PLACEHOLDER_API_BASE_URL,
  acceptMatchmakingBotFallback,
  adminApiAction,
  assignServerBattleSlots,
  authenticateSession,
  buildApiUrl,
  burnServerCards,
  endServerBattlePhase,
  fetchAiMove,
  fetchPlayerMailbox,
  fetchPlayerProfile,
  getApiBaseUrl,
  getRawTelegramInitData,
  hasTelegramInitData,
  isAwsBackendConfigured,
  joinMatchmaking,
  markMailboxRead,
  normalizeApiBaseUrl,
  openServerPack,
  pollMatchmaking,
  setTestApiBaseUrl,
  simulateUnlimitedBattle,
  startServerBattle,
  updateServerDeckSlot,
} from './apiClient';
import { computePlanChecksum } from './gameCore';
import { INITIAL_PLAYER_STATE } from './gameState';

interface RecordedFetchCall {
  url: string;
  init: RequestInit;
  body: Record<string, unknown> | undefined;
  headers: Record<string, string>;
}

function installFetchAndTelegramMock(initData: string): {
  calls: RecordedFetchCall[];
  restore: () => void;
} {
  const calls: RecordedFetchCall[] = [];
  const origFetch = globalThis.fetch;
  const origWindow = (globalThis as { window?: unknown }).window;

  (globalThis as { window?: unknown }).window = {
    navigator: { userAgent: 'node-test', language: 'en-US', hardwareConcurrency: 4 },
    screen: { width: 390, height: 844 },
    Telegram: {
      WebApp: {
        initData,
        initDataUnsafe: { user: { id: 99001, username: 'SungJin' } },
        ready() {},
        expand() {},
      },
    },
  };

  globalThis.fetch = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = typeof input === 'string' ? input : input.toString();
    const rawHeaders = (init.headers ?? {}) as Record<string, string>;
    const body = typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : undefined;
    calls.push({ url, init, body, headers: rawHeaders });
    return new Response(
      JSON.stringify({
        ok: true,
        battleId: 'btl-test',
        seed: 'seed-1234',
        nonce: 'nonce-5678',
        duel: {},
        clashedDuel: { lastClash: {} },
        nextDuel: {},
        player: { deck: [], deckSlots: [null, null, null, null, null] },
        opened: { cards: [], totalDuplicateCores: 0 },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  return {
    calls,
    restore: () => {
      globalThis.fetch = origFetch;
      (globalThis as { window?: unknown }).window = origWindow;
      setTestApiBaseUrl(null);
    },
  };
}

test('normalizeApiBaseUrl strips trailing slashes and missing/placeholder URLs block calls', () => {
  setTestApiBaseUrl(null);
  assert.equal(normalizeApiBaseUrl('https://abc.execute-api.eu-north-1.amazonaws.com///'), 'https://abc.execute-api.eu-north-1.amazonaws.com');
  assert.equal(getApiBaseUrl(PLACEHOLDER_API_BASE_URL), '');
  assert.equal(isAwsBackendConfigured(PLACEHOLDER_API_BASE_URL), false);
  assert.equal(buildApiUrl('/battle-engine', 'https://xyz.execute-api.eu-north-1.amazonaws.com/'), 'https://xyz.execute-api.eu-north-1.amazonaws.com/battle-engine');
  assert.throws(() => buildApiUrl('pack-open', ''), new RegExp(MISSING_API_BASE_ERROR));
});

test('missing VITE_API_BASE_URL routes openServerPack to local /api/packs/open', async () => {
  const mock = installFetchAndTelegramMock('user=%7B%22id%22%3A99001%7D');
  try {
    setTestApiBaseUrl('');
    assert.equal(isAwsBackendConfigured(), false);
    assert.throws(() => buildApiUrl('pack-open', ''), new RegExp(MISSING_API_BASE_ERROR));
    const res = await openServerPack('obsidian-rune-pack');
    assert.ok(res.player);
    assert.equal(mock.calls.length, 1);
    assert.equal(mock.calls[0].url, '/api/packs/open');
  } finally {
    mock.restore();
  }
});

test('AWS API Gateway mode dispatches deck-slot and burn-cards mutations directly to /battle-engine', async () => {
  const sampleInitData = 'user=%7B%22id%22%3A99001%7D&auth_date=1700000000&hash=deadbeef';
  const mock = installFetchAndTelegramMock(sampleInitData);
  try {
    setTestApiBaseUrl('https://live123.execute-api.us-east-1.amazonaws.com');
    await updateServerDeckSlot({
      action: 'toggle',
      cardId: 'inst-card-1',
      preferredSlotIdx: 2,
      currentPlayer: INITIAL_PLAYER_STATE,
    });
    await burnServerCards('target-1', ['fuel-1', 'fuel-2'], INITIAL_PLAYER_STATE);

    assert.equal(mock.calls.length, 2);
    assert.equal(mock.calls[0].url, 'https://live123.execute-api.us-east-1.amazonaws.com/battle-engine');
    assert.deepEqual(mock.calls[0].body, {
      action: 'deck-slot',
      op: 'toggle',
      cardId: 'inst-card-1',
      preferredSlotIdx: 2,
    });
    assert.equal(mock.calls[1].url, 'https://live123.execute-api.us-east-1.amazonaws.com/battle-engine');
    assert.deepEqual(mock.calls[1].body, {
      action: 'burn-cards',
      targetCardId: 'target-1',
      fodderCardIds: ['fuel-1', 'fuel-2'],
    });
  } finally {
    mock.restore();
  }
});


test('Mailbox and Matchmaking API client helpers dispatch battle-engine actions in AWS mode and fall back cleanly offline', async () => {
  const sampleInitData = 'user=%7B%22id%22%3A99001%7D&auth_date=1700000000&hash=deadbeef';
  const mock = installFetchAndTelegramMock(sampleInitData);
  try {
    setTestApiBaseUrl('https://live123.execute-api.us-east-1.amazonaws.com');
    await fetchPlayerProfile();
    await fetchPlayerMailbox();
    await markMailboxRead(['m1']);
    await joinMatchmaking({ mode: '1v1', fromScenario: true });
    await pollMatchmaking();
    await acceptMatchmakingBotFallback({ mode: '1v1', botId: 'bot-e-1' });

    assert.equal(mock.calls.length, 6);
    assert.deepEqual(mock.calls[0].body, { action: 'me' });
    assert.deepEqual(mock.calls[1].body, { action: 'mailbox' });
    assert.deepEqual(mock.calls[2].body, { action: 'mailbox-read', ids: ['m1'] });
    assert.deepEqual(mock.calls[3].body, { action: 'matchmaking-join', mode: '1v1', fromScenario: true });
    assert.deepEqual(mock.calls[4].body, { action: 'matchmaking-poll' });
    assert.deepEqual(mock.calls[5].body, {
      action: 'matchmaking-bot',
      mode: '1v1',
      fromScenario: false,
      botId: 'bot-e-1',
    });
  } finally {
    mock.restore();
  }
});


test('AWS API Gateway mode posts to exact Lambda endpoints with Content-Type and X-Telegram-Init-Data', async () => {
  const sampleInitData = 'user=%7B%22id%22%3A99001%7D&auth_date=1700000000&hash=deadbeef';
  const mock = installFetchAndTelegramMock(sampleInitData);
  try {
    setTestApiBaseUrl('https://live123.execute-api.us-east-1.amazonaws.com///');
    assert.equal(isAwsBackendConfigured(), true);
    assert.equal(hasTelegramInitData(), true);
    assert.equal(getRawTelegramInitData(), sampleInitData);

    await startServerBattle({ mode: '1v1', fromScenario: true, isFinalTrial: false });
    await assignServerBattleSlots({ battleId: 'btl-1', slots: { WARRIOR: 'c1', SENTINEL: 'c2', MAGE: 'c3' } });
    await endServerBattlePhase({
      battleId: 'btl-1',
      turn: 1,
      slots: { WARRIOR: 'c1', SENTINEL: 'c2', MAGE: 'c3' },
      playerHp: 12,
      opponentHp: 12,
      seed: 'seed-1234',
      nonce: 'nonce-5678',
    });
    await simulateUnlimitedBattle({ mode: '2v2', playerRank: 'S' });
    await fetchAiMove({ rank: 'A', mode: '1v1' });
    await openServerPack('obsidian-rune-pack');
    await adminApiAction({ action: 'summary' });

    assert.equal(mock.calls.length, 7);

    for (const c of mock.calls) {
      assert.equal(c.init.method, 'POST');
      assert.equal(c.headers['Content-Type'], 'application/json');
      assert.equal(c.headers['X-Telegram-Init-Data'], sampleInitData);
    }

    assert.equal(mock.calls[0].url, 'https://live123.execute-api.us-east-1.amazonaws.com/battle-engine');
    assert.deepEqual(mock.calls[0].body, {
      action: 'start',
      mode: '1v1',
      fromScenario: true,
      isFinalTrial: false,
    });

    assert.equal(mock.calls[1].url, 'https://live123.execute-api.us-east-1.amazonaws.com/battle-engine');
    assert.deepEqual(mock.calls[1].body, {
      action: 'assign',
      battleId: 'btl-1',
      slots: { WARRIOR: 'c1', SENTINEL: 'c2', MAGE: 'c3' },
    });

    const expectedChecksum = computePlanChecksum({
      battleId: 'btl-1',
      turn: 1,
      slots: { WARRIOR: 'c1', SENTINEL: 'c2', MAGE: 'c3' },
      playerHp: 12,
      opponentHp: 12,
      seed: 'seed-1234',
      nonce: 'nonce-5678',
    });
    assert.equal(mock.calls[2].url, 'https://live123.execute-api.us-east-1.amazonaws.com/battle-engine');
    assert.equal(mock.calls[2].body?.action, 'end-phase');
    assert.equal(mock.calls[2].body?.battleId, 'btl-1');
    assert.equal(mock.calls[2].body?.clientChecksum, expectedChecksum);

    assert.equal(mock.calls[3].url, 'https://live123.execute-api.us-east-1.amazonaws.com/battle-engine');
    assert.equal(mock.calls[3].body?.action, 'simulate-unlimited');
    assert.equal(mock.calls[3].body?.mode, '2v2');

    assert.equal(mock.calls[4].url, 'https://live123.execute-api.us-east-1.amazonaws.com/ai-move');
    assert.deepEqual(mock.calls[4].body, { rank: 'A', mode: '1v1' });

    assert.equal(mock.calls[5].url, 'https://live123.execute-api.us-east-1.amazonaws.com/pack-open');
    assert.deepEqual(mock.calls[5].body, { packId: 'obsidian-rune-pack' });

    assert.equal(mock.calls[6].url, 'https://live123.execute-api.us-east-1.amazonaws.com/admin');
    assert.deepEqual(mock.calls[6].body, { action: 'summary' });
  } finally {
    mock.restore();
  }
});

test('authenticateSession avoids calling unmounted /api/auth/telegram in AWS mode and works safely outside Telegram', async () => {
  const mock = installFetchAndTelegramMock('');
  try {
    setTestApiBaseUrl('https://live123.execute-api.us-east-1.amazonaws.com');
    assert.equal(hasTelegramInitData(), false);
    const authRes = await authenticateSession();
    assert.equal(authRes.authMode, 'preview');
    assert.equal(authRes.player.username, '@SungJin');
    assert.equal(mock.calls.length, 0);
  } finally {
    mock.restore();
  }
});
