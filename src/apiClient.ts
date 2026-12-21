import { computePlanChecksum } from './gameCore';
import {
  INITIAL_PLAYER_STATE,
  STORE_CATALOG,
  acceptAscension,
  advanceScenarioDay,
  applyStoreUnlockToState,
  burnCardToUpgrade,
  burnMultipleCardsToUpgrade,
  declineAscension,
  dismissRankTransition,
  equipPassiveSkill,
  getS_RankLeaderboard,
  isStoreItemOwned,
  repairDeckCard,
  revealHiddenRule,
  sacrificeDeckCard,
  startNewSeason,
  suggestOptimalDeckSlots,
  toggleDeckCardSlot,
  unequipPassiveSkill,
  upgradePassiveSkill,
  getAllDynamicSkillsForPlayer,
  type ArenaMode,
  type DynamicSkillDef,
  type LeaderboardEntry,
  type MailboxNotification,
  type MatchmakingOpponentInfo,
  type OpenedPackResult,
  type PlayerRank,
  type PlayerState,
  type ShadowCard,
  type SkillBoostStat,
  type StoreItemDef,
  type StoreItemId,
  type TelegramWebApp,
} from './gameState';
import {
  activateSkillInDuel,
  type ArenaCard,
  type ClashSummary,
  type ColiseumDuelState,
  type DuelSkillActivationRecord,
  type RoleSlot,
} from './arenaEngine';

export const PLACEHOLDER_API_BASE_URL = 'https://your-api-id.execute-api.eu-north-1.amazonaws.com';
const PLACEHOLDER_API_BASE_URLS = new Set([
  PLACEHOLDER_API_BASE_URL,
  'https://your-api-id.execute-api.us-east-1.amazonaws.com',
]);

export const MISSING_API_BASE_ERROR =
  'Missing VITE_API_BASE_URL. Configure your AWS API Gateway URL to connect.';

let testApiBaseUrlOverride: string | null = null;

export function setTestApiBaseUrl(url: string | null): void {
  testApiBaseUrlOverride = url;
}

export function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') {
    return '';
  }
  return trimmed;
}

export function getApiBaseUrl(override?: string): string {
  const rawEnv = import.meta.env?.VITE_API_BASE_URL;
  const normalized = normalizeApiBaseUrl(override ?? testApiBaseUrlOverride ?? rawEnv);
  if (!normalized || PLACEHOLDER_API_BASE_URLS.has(normalized)) {
    return '';
  }
  return normalized;
}

export function isAwsBackendConfigured(override?: string): boolean {
  return getApiBaseUrl(override).length > 0;
}

export function buildApiUrl(path: string, override?: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl(override);
  if (!base) {
    throw new Error(MISSING_API_BASE_ERROR);
  }
  return `${base}${cleanPath}`;
}

export function getRawTelegramInitData(): string {
  if (typeof window === 'undefined') return '';
  const wa = (window as { Telegram?: { WebApp?: TelegramWebApp & { initData?: string } } }).Telegram
    ?.WebApp;
  const raw = wa?.initData;
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : '';
}

export function hasTelegramInitData(): boolean {
  return getRawTelegramInitData().length > 0;
}

async function apiRequest<T>(
  path: string,
  opts: {
    method?: 'POST';
    body?: unknown;
    baseUrlOverride?: string;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const url = buildApiUrl(path, opts.baseUrlOverride);
  const method = opts.method ?? 'POST';
  const initData =
    typeof window !== 'undefined'
      ? (window as { Telegram?: { WebApp?: TelegramWebApp & { initData?: string } } }).Telegram
          ?.WebApp?.initData || ''
      : '';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Telegram-Init-Data': initData,
  };

  const res = await fetch(url, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });

  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json;
}

const LOCAL_SESSION_STORAGE_KEY = 'ascended_session_token_v1';
let cachedLocalSessionToken: string | null = null;
let inflightSessionPromise: Promise<AuthSessionResponse> | null = null;

function readStoredSessionToken(): string {
  if (cachedLocalSessionToken) return cachedLocalSessionToken;
  if (typeof window === 'undefined') return '';
  try {
    const val = window.localStorage.getItem(LOCAL_SESSION_STORAGE_KEY) || '';
    cachedLocalSessionToken = val || null;
    return val;
  } catch {
    return '';
  }
}

export function getActiveSessionToken(): string {
  return readStoredSessionToken();
}

export function clearLocalSessionToken(): void {
  cachedLocalSessionToken = null;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LOCAL_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

function storeLocalSessionToken(token: string | null | undefined): void {
  if (!token || typeof token !== 'string') return;
  cachedLocalSessionToken = token;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_SESSION_STORAGE_KEY, token);
    } catch {
      // Ignore storage quota errors
    }
  }
}

function buildLocalAuthHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const initData = getRawTelegramInitData();
  if (initData) {
    headers['X-Telegram-Init-Data'] = initData;
  }
  const token = readStoredSessionToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchLocalWithAuth(
  path: string,
  init: { method?: 'GET' | 'POST'; body?: unknown; signal?: AbortSignal } = {},
): Promise<Response> {
  const method = init.method ?? 'GET';
  const hasBody = init.body !== undefined;
  if (!readStoredSessionToken() && !getRawTelegramInitData()) {
    await authenticateSession().catch(() => null);
  }
  let res = await fetch(path, {
    method,
    headers: buildLocalAuthHeaders(hasBody),
    body: hasBody ? JSON.stringify(init.body) : undefined,
    signal: init.signal,
  });
  if (res.status === 401) {
    clearLocalSessionToken();
    const refreshed = await authenticateSession().catch(() => null);
    if (refreshed?.fromServer) {
      res = await fetch(path, {
        method,
        headers: buildLocalAuthHeaders(hasBody),
        body: hasBody ? JSON.stringify(init.body) : undefined,
        signal: init.signal,
      });
    }
  }
  return res;
}

export interface AuthSessionResponse {
  authMode: 'telegram' | 'preview';
  player: PlayerState;
  fromServer?: boolean;
  sessionToken?: string;
}

export async function authenticateSession(): Promise<AuthSessionResponse> {
  const initData = getRawTelegramInitData();
  const waUser =
    typeof window !== 'undefined'
      ? (window as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp?.initDataUnsafe?.user
      : undefined;
  const username = waUser?.username
    ? `@${waUser.username}`
    : waUser?.first_name || INITIAL_PLAYER_STATE.username;

  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    if (inflightSessionPromise) return inflightSessionPromise;
    inflightSessionPromise = (async (): Promise<AuthSessionResponse> => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (initData) {
          headers['X-Telegram-Init-Data'] = initData;
        }
        const authRes = await fetch('/api/auth/telegram', {
          method: 'POST',
          headers,
          body: JSON.stringify(
            initData
              ? { initData }
              : { previewMode: true, previewId: 'sungjin-preview' },
          ),
        });
        if (authRes.ok) {
          const json = (await authRes.json()) as {
            sessionToken?: string;
            authMode?: 'telegram' | 'preview';
            player?: PlayerState;
          };
          if (json.sessionToken) {
            storeLocalSessionToken(json.sessionToken);
          }
          if (json.player) {
            return {
              authMode: json.authMode ?? (initData ? 'telegram' : 'preview'),
              player: json.player,
              fromServer: true,
              sessionToken: json.sessionToken,
            };
          }
        }
        // Fallback: try GET /api/player/me if an existing valid token or initData is present
        if (readStoredSessionToken() || initData) {
          const meRes = await fetch('/api/player/me', {
            method: 'GET',
            headers: buildLocalAuthHeaders(false),
          });
          if (meRes.ok) {
            const json = (await meRes.json()) as { player?: PlayerState };
            if (json?.player) {
              return {
                authMode: initData ? 'telegram' : 'preview',
                player: json.player,
                fromServer: true,
              };
            }
          }
        }
      } catch {
        // Fallback below when server unreachable
      } finally {
        inflightSessionPromise = null;
      }
      return {
        authMode: initData ? 'telegram' : 'preview',
        player: { ...INITIAL_PLAYER_STATE, username },
        fromServer: false,
      };
    })();
    return inflightSessionPromise;
  }
  return {
    authMode: initData ? 'telegram' : 'preview',
    player: { ...INITIAL_PLAYER_STATE, username },
    fromServer: false,
  };
}

export interface BattleSessionResponse {
  battleId: string;
  seed: string;
  nonce: string;
  duel: ColiseumDuelState;
  lobbyId?: string;
  opponent?: MatchmakingOpponentInfo;
}

export async function startServerBattle(params: {
  mode: ArenaMode;
  fromScenario?: boolean;
  isFinalTrial?: boolean;
  isPractice?: boolean;
  practiceDifficulty?: 'PASSIVE' | 'EASY' | 'MEDIUM';
  customSlots?: (string | null)[];
  botId?: string;
  opponent?: MatchmakingOpponentInfo;
}): Promise<BattleSessionResponse> {
  const body: Record<string, unknown> = {
    action: 'start',
    mode: params.mode,
    fromScenario: Boolean(params.fromScenario),
    isFinalTrial: Boolean(params.isFinalTrial),
    ...(params.isPractice ? { isPractice: true } : {}),
    ...(params.practiceDifficulty ? { practiceDifficulty: params.practiceDifficulty } : {}),
    ...(params.customSlots ? { customSlots: params.customSlots } : {}),
  };
  if (params.botId) {
    body.botId = params.botId;
  }
  if (params.opponent) {
    body.opponent = params.opponent;
  }
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/battle/start', { method: 'POST', body });
    const json = (await res.json().catch(() => ({}))) as Partial<BattleSessionResponse> & { error?: string };
    if (!res.ok || !json.battleId || !json.duel) {
      throw new Error(json?.error || `Battle start failed (${res.status}).`);
    }
    return json as BattleSessionResponse;
  }
  return apiRequest('/battle-engine', {
    method: 'POST',
    body,
  });
}

export async function resetPracticeBattle(params: {
  battleId?: string | null;
  op: 'turn' | 'phase';
}): Promise<{ battleId?: string; duel: ColiseumDuelState } | null> {
  if (!params.battleId) return null;
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/battle/practice-reset', {
      method: 'POST',
      body: { battleId: params.battleId, op: params.op },
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => ({}))) as { battleId?: string; duel?: ColiseumDuelState };
    if (json.duel) {
      return { battleId: json.battleId ?? params.battleId, duel: json.duel };
    }
  }
  return null;
}

export async function assignServerBattleSlots(params: {
  battleId: string;
  slots: Partial<Record<RoleSlot, string | null>>;
}): Promise<{ battleId: string; duel: ColiseumDuelState }> {
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/battle/assign', {
      method: 'POST',
      body: { battleId: params.battleId, slots: params.slots },
    });
    const json = (await res.json().catch(() => ({}))) as {
      battleId?: string;
      duel?: ColiseumDuelState;
      error?: string;
    };
    if (!res.ok || !json.duel) {
      throw new Error(json?.error || `Slot assignment failed (${res.status}).`);
    }
    return { battleId: json.battleId ?? params.battleId, duel: json.duel };
  }
  return apiRequest('/battle-engine', {
    method: 'POST',
    body: {
      action: 'assign',
      battleId: params.battleId,
      slots: params.slots,
    },
  });
}

export async function flexBattleCard(params: {
  battleId: string;
  op: 'swap' | 'tribute';
  reserveCardId: string;
  handCardId?: string | null;
}): Promise<{ battleId: string; duel: ColiseumDuelState }> {
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/battle/flex', {
      method: 'POST',
      body: {
        battleId: params.battleId,
        op: params.op,
        reserveCardId: params.reserveCardId,
        handCardId: params.handCardId ?? null,
      },
    });
    const json = (await res.json().catch(() => ({}))) as {
      battleId?: string;
      duel?: ColiseumDuelState;
      error?: string;
    };
    if (!res.ok || !json.duel) {
      throw new Error(json?.error || `Flex action failed (${res.status}).`);
    }
    return { battleId: json.battleId ?? params.battleId, duel: json.duel };
  }
  return apiRequest('/battle-engine', {
    method: 'POST',
    body: {
      action: 'flex-swap',
      battleId: params.battleId,
      op: params.op,
      reserveCardId: params.reserveCardId,
      handCardId: params.handCardId ?? null,
    },
  });
}

export interface EndBattlePhaseResponse {
  battleId: string;
  outcomeHash: string;
  clashedDuel: ColiseumDuelState;
  nextDuel: ColiseumDuelState;
  player: PlayerState;
  rewardsBlocked?: boolean;
}

export async function swapServerBattleSlot(params: {
  battleId: string;
  fromSlot: RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT';
  toSlot: RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT';
}): Promise<{ battleId: string; duel: ColiseumDuelState }> {
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/battle/swap-slot', {
      method: 'POST',
      body: {
        battleId: params.battleId,
        fromSlot: params.fromSlot,
        toSlot: params.toSlot,
      },
    });
    const json = (await res.json().catch(() => ({}))) as {
      battleId?: string;
      duel?: ColiseumDuelState;
      error?: string;
    };
    if (!res.ok || !json.duel) {
      throw new Error(json?.error || `Slot swap failed (${res.status}).`);
    }
    return { battleId: json.battleId ?? params.battleId, duel: json.duel };
  }
  return apiRequest('/battle-engine', {
    method: 'POST',
    body: {
      action: 'swap-slot',
      battleId: params.battleId,
      fromSlot: params.fromSlot,
      toSlot: params.toSlot,
    },
  });
}

export async function declareServerPairing(params: {
  battleId: string;
  pairing: 'ALIGNED' | 'SWAPPED' | 'SINGLE_LEFT' | 'SINGLE_RIGHT';
  frontTargets?: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>>;
  lock?: boolean;
}): Promise<{ battleId: string; duel: ColiseumDuelState }> {
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/battle/declare-pairing', {
      method: 'POST',
      body: params,
    });
    const json = (await res.json().catch(() => ({}))) as {
      battleId?: string;
      duel?: ColiseumDuelState;
      error?: string;
    };
    if (!res.ok || !json.duel) {
      throw new Error(json?.error || `Pairing declaration failed (${res.status}).`);
    }
    return { battleId: json.battleId ?? params.battleId, duel: json.duel };
  }
  return apiRequest('/battle-engine', {
    method: 'POST',
    body: {
      action: 'declare-pairing',
      ...params,
    },
  });
}

export async function selectServerMageTarget(params: {
  battleId: string;
  mageTarget: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL';
}): Promise<{ battleId: string; duel: ColiseumDuelState }> {
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/battle/select-mage-target', {
      method: 'POST',
      body: params,
    });
    const json = (await res.json().catch(() => ({}))) as {
      battleId?: string;
      duel?: ColiseumDuelState;
      error?: string;
    };
    if (!res.ok || !json.duel) {
      throw new Error(json?.error || `Mage target selection failed (${res.status}).`);
    }
    return { battleId: json.battleId ?? params.battleId, duel: json.duel };
  }
  return apiRequest('/battle-engine', {
    method: 'POST',
    body: {
      action: 'select-mage-target',
      ...params,
    },
  });
}

export async function endServerBattlePhase(params: {
  battleId: string;
  turn: number;
  slots: Partial<Record<RoleSlot, string | null>>;
  playerHp: number;
  opponentHp: number;
  seed: string;
  nonce: string;
  timeoutAutoAssign?: boolean;
  pairing?: 'ALIGNED' | 'SWAPPED' | 'SINGLE_LEFT' | 'SINGLE_RIGHT';
  frontTargets?: Partial<Record<'WARRIOR' | 'SENTINEL', 'WARRIOR' | 'SENTINEL'>>;
  mageTarget?: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL';
  activationTimedOut?: boolean;
  battleDeclareTimedOut?: boolean;
}): Promise<EndBattlePhaseResponse> {
  const clientChecksum = params.timeoutAutoAssign
    ? undefined
    : computePlanChecksum({
        battleId: params.battleId,
        turn: params.turn,
        slots: params.slots,
        playerHp: params.playerHp,
        opponentHp: params.opponentHp,
        seed: params.seed,
        nonce: params.nonce,
      });

  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/battle/end-phase', {
      method: 'POST',
      body: {
        battleId: params.battleId,
        slots: params.slots,
        timeoutAutoAssign: Boolean(params.timeoutAutoAssign),
        pairing: params.pairing,
        frontTargets: params.frontTargets,
        mageTarget: params.mageTarget,
        activationTimedOut: Boolean(params.activationTimedOut),
        battleDeclareTimedOut: Boolean(params.battleDeclareTimedOut),
        clientChecksum,
      },
    });
    const json = (await res.json().catch(() => ({}))) as Partial<EndBattlePhaseResponse> & {
      error?: string;
    };
    if (!res.ok || !json.clashedDuel || !json.nextDuel) {
      throw new Error(json?.error || `Battle end-phase failed (${res.status}).`);
    }
    return json as EndBattlePhaseResponse;
  }

  return apiRequest('/battle-engine', {
    method: 'POST',
    body: {
      action: 'end-phase',
      battleId: params.battleId,
      slots: params.slots,
      timeoutAutoAssign: Boolean(params.timeoutAutoAssign),
      pairing: params.pairing,
      frontTargets: params.frontTargets,
      mageTarget: params.mageTarget,
      activationTimedOut: Boolean(params.activationTimedOut),
      battleDeclareTimedOut: Boolean(params.battleDeclareTimedOut),
      clientChecksum,
    },
  });
}

export interface SimulateUnlimitedBattleResponse {
  unlimitedTurns: boolean;
  turnsExecuted: number;
  koReached: boolean;
  winner: 'PLAYER' | 'OPPONENT' | 'DRAW' | null;
  playerHp: number;
  opponentHp: number;
  coresReward: number;
  rpReward: number;
  seed: string;
  nonce: string;
  turnHistory: Array<{
    turn: number;
    outcomeHash: string;
    playerHp: number;
    opponentHp: number;
    clashWinner: ClashSummary['clashWinner'] | null;
    triggeredEffects: string[];
  }>;
  finalDuel: ColiseumDuelState;
}

export async function simulateUnlimitedBattle(params: {
  mode?: ArenaMode;
  deck?: ShadowCard[];
  slots?: Partial<Record<RoleSlot, string | null>>;
  playerName?: string;
  playerRank?: PlayerRank;
  playerWinStreak?: number;
  fromScenario?: boolean;
  isFinalTrial?: boolean;
  maxSafetyTurns?: number;
  seed?: string;
  nonce?: string;
}): Promise<SimulateUnlimitedBattleResponse> {
  return apiRequest('/battle-engine', {
    method: 'POST',
    body: {
      action: 'simulate-unlimited',
      ...params,
    },
  });
}

export interface AiMoveResponse {
  rank: PlayerRank;
  formation: Record<RoleSlot, ArenaCard>;
  scoreBreakdown: Record<string, number>;
  rationale: string;
  metaApplied: boolean;
  seed: string;
  nonce: string;
}

export async function fetchAiMove(params: {
  rank: PlayerRank;
  duelState?: ColiseumDuelState;
  mode?: ArenaMode;
  seed?: string;
  nonce?: string;
}): Promise<AiMoveResponse> {
  return apiRequest('/ai-move', {
    method: 'POST',
    body: params,
  });
}

export async function openServerPack(
  packId = 'obsidian-rune-pack',
  opts?: { timeoutMs?: number },
): Promise<{
  opened: OpenedPackResult;
  weightMode?: 'relative' | 'percentage';
  player: PlayerState;
}> {
  const timeoutMs = opts?.timeoutMs ?? 6000;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timerId =
    controller && typeof globalThis.setTimeout === 'function'
      ? globalThis.setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    if (!isAwsBackendConfigured()) {
      const res = await fetchLocalWithAuth('/api/packs/open', {
        method: 'POST',
        body: { packId },
        signal: controller?.signal,
      });
      const data = (await res.json().catch(() => ({}))) as {
        opened?: OpenedPackResult;
        weightMode?: 'relative' | 'percentage';
        player?: PlayerState;
        error?: string;
      };
      if (!res.ok || !data.opened || !data.player) {
        throw new Error(data.error ?? `Pack opening failed (HTTP ${res.status}).`);
      }
      return { opened: data.opened, weightMode: data.weightMode, player: data.player };
    }
    return await apiRequest('/pack-open', {
      method: 'POST',
      body: { packId },
      signal: controller?.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Vault request timed out — please try again.');
    }
    throw err;
  } finally {
    if (timerId !== null && typeof globalThis.clearTimeout === 'function') {
      globalThis.clearTimeout(timerId);
    }
  }
}

export type AdminApiActionType =
  | 'summary'
  | 'effect-templates'
  | 'create-effect'
  | 'create-card'
  | 'edit-card'
  | 'pack-config'
  | 'upsert-scenario'
  | 'toggle-scenario'
  | 'gift'
  | 'ban'
  | 'unban'
  | 'ascend'
  | 'update-season'
  | 'reset-season'
  | 'reset-leaderboard'
  | 'report-player'
  | 'report-season'
  | 'report-economy';

export async function adminApiAction<T = Record<string, unknown>>(params: {
  action: AdminApiActionType;
  [key: string]: unknown;
}): Promise<T> {
  return apiRequest<T>('/admin', {
    method: 'POST',
    body: params,
  });
}

export async function burnServerCard(
  targetCardId: string,
  fodderCardId: string,
  currentPlayer?: PlayerState,
): Promise<{
  burnedCard: ShadowCard;
  updatedCard: ShadowCard;
  gainAtk: number;
  gainDef: number;
  gainHp: number;
  player: PlayerState;
}> {
  if (isAwsBackendConfigured() && hasTelegramInitData()) {
    const out = await apiRequest<{
      burnedCard: ShadowCard;
      updatedCard: ShadowCard;
      gainAtk: number;
      gainDef: number;
      gainHp: number;
      player: PlayerState;
    }>('/battle-engine', {
      method: 'POST',
      body: { action: 'burn-cards', targetCardId, fodderCardId },
    });
    if (!out?.player || !out.updatedCard) {
      throw new Error('Server did not return updated inventory after burn.');
    }
    return out;
  }
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/cards/burn', {
      method: 'POST',
      body: { targetCardId, fodderCardId },
    });
    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      burnedCard?: ShadowCard;
      updatedCard?: ShadowCard;
      gainAtk?: number;
      gainDef?: number;
      gainHp?: number;
      player?: PlayerState;
    };
    if (!res.ok) {
      throw new Error(json?.error || `Burn failed (${res.status})`);
    }
    if (!json.player || !json.burnedCard || !json.updatedCard) {
      throw new Error('Server did not return updated inventory after burn.');
    }
    return {
      burnedCard: json.burnedCard,
      updatedCard: json.updatedCard,
      gainAtk: json.gainAtk ?? 0,
      gainDef: json.gainDef ?? 0,
      gainHp: json.gainHp ?? 0,
      player: json.player,
    };
  }
  const basePlayer = currentPlayer ?? INITIAL_PLAYER_STATE;
  const res = burnCardToUpgrade(basePlayer, targetCardId, fodderCardId);
  if (!res.burnedCard || !res.updatedCard) {
    throw new Error(res.error ?? 'Cannot burn selected card.');
  }
  return {
    burnedCard: res.burnedCard,
    updatedCard: res.updatedCard,
    gainAtk: res.gainAtk,
    gainDef: res.gainDef,
    gainHp: res.gainHp,
    player: res.nextState,
  };
}

export async function burnServerCards(
  targetCardId: string,
  fodderCardIds: string[],
  currentPlayer?: PlayerState,
): Promise<{
  burnedCards: ShadowCard[];
  updatedCard: ShadowCard;
  gainAtk: number;
  gainDef: number;
  gainHp: number;
  player: PlayerState;
}> {
  if (isAwsBackendConfigured() && hasTelegramInitData()) {
    const out = await apiRequest<{
      burnedCard?: ShadowCard;
      burnedCards?: ShadowCard[];
      updatedCard: ShadowCard;
      gainAtk: number;
      gainDef: number;
      gainHp: number;
      player: PlayerState;
    }>('/battle-engine', {
      method: 'POST',
      body: { action: 'burn-cards', targetCardId, fodderCardIds },
    });
    if (!out?.player || !Array.isArray(out.player.deck) || !Array.isArray(out.player.deckSlots)) {
      throw new Error('Server did not return updated inventory after burn.');
    }
    return {
      burnedCards: out.burnedCards ?? (out.burnedCard ? [out.burnedCard] : []),
      updatedCard: out.updatedCard,
      gainAtk: out.gainAtk ?? 0,
      gainDef: out.gainDef ?? 0,
      gainHp: out.gainHp ?? 0,
      player: out.player,
    };
  }
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/cards/burn', {
      method: 'POST',
      body: { targetCardId, fodderCardIds },
    });
    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      burnedCard?: ShadowCard;
      burnedCards?: ShadowCard[];
      updatedCard?: ShadowCard;
      gainAtk?: number;
      gainDef?: number;
      gainHp?: number;
      player?: PlayerState;
    };
    if (!res.ok) {
      throw new Error(json?.error || `Burn failed (${res.status})`);
    }
    if (!json.player || !json.updatedCard) {
      throw new Error('Server did not return updated inventory after burn.');
    }
    return {
      burnedCards: json.burnedCards ?? (json.burnedCard ? [json.burnedCard] : []),
      updatedCard: json.updatedCard,
      gainAtk: json.gainAtk ?? 0,
      gainDef: json.gainDef ?? 0,
      gainHp: json.gainHp ?? 0,
      player: json.player,
    };
  }
  const basePlayer = currentPlayer ?? INITIAL_PLAYER_STATE;
  const res = burnMultipleCardsToUpgrade(basePlayer, targetCardId, fodderCardIds);
  if (res.error || !res.updatedCard || res.burnedCards.length === 0) {
    throw new Error(res.error ?? 'Cannot burn selected cards.');
  }
  return {
    burnedCards: res.burnedCards,
    updatedCard: res.updatedCard,
    gainAtk: res.gainAtk,
    gainDef: res.gainDef,
    gainHp: res.gainHp,
    player: res.nextState,
  };
}

export async function repairServerCard(
  cardId: string,
  currentPlayer?: PlayerState,
): Promise<{
  cost: number;
  restoredHp: number;
  player: PlayerState;
}> {
  if (isAwsBackendConfigured() && hasTelegramInitData()) {
    try {
      const out = await apiRequest<{ cost: number; restoredHp: number; player: PlayerState }>('/battle-engine', {
        method: 'POST',
        body: { action: 'repair-card', cardId },
      });
      if (out?.player) return out;
    } catch {
      // Fall back to local state update when offline/preview
    }
  } else if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/card/repair', {
      method: 'POST',
      body: { cardId },
    });
    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      cost?: number;
      restoredHp?: number;
      player?: PlayerState;
    };
    if (!res.ok) {
      throw new Error(json?.error || `Repair failed (${res.status})`);
    }
    if (json.player) {
      return {
        cost: json.cost ?? 0,
        restoredHp: json.restoredHp ?? 0,
        player: json.player,
      };
    }
  }
  const basePlayer = currentPlayer ?? INITIAL_PLAYER_STATE;
  const res = repairDeckCard(basePlayer, cardId);
  if (!res.ok) {
    throw new Error(res.error);
  }
  return {
    cost: res.cost,
    restoredHp: res.restoredHp,
    player: res.nextState,
  };
}

export async function equipOrUpgradeServerSkill(params: {
  action: 'equip' | 'unequip' | 'upgrade';
  skillId: string;
  replaceSlotIdx?: number;
  currentPlayer?: PlayerState;
}): Promise<{
  action: string;
  slotIndex?: number;
  newLevel?: number;
  cost?: number;
  message: string;
  player: PlayerState;
}> {
  if (isAwsBackendConfigured() && hasTelegramInitData()) {
    try {
      const out = await apiRequest<{
        action?: string;
        slotIndex?: number;
        newLevel?: number;
        cost?: number;
        message?: string;
        player?: PlayerState;
      }>('/battle-engine', {
        method: 'POST',
        body: {
          action: 'skills-equip',
          op: params.action,
          skillId: params.skillId,
          replaceSlotIdx: params.replaceSlotIdx,
        },
      });
      if (out?.player) {
        return {
          action: out.action ?? params.action,
          slotIndex: out.slotIndex,
          newLevel: out.newLevel,
          cost: out.cost,
          message: out.message ?? 'Skill updated.',
          player: out.player,
        };
      }
    } catch (err) {
      if (err instanceof Error && !/Failed to fetch|NetworkError/i.test(err.message)) {
        throw err;
      }
    }
  } else if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const res = await fetchLocalWithAuth('/api/skills/equip', {
        method: 'POST',
        body: {
          action: params.action,
          skillId: params.skillId,
          replaceSlotIdx: params.replaceSlotIdx,
        },
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        action?: string;
        slotIndex?: number;
        newLevel?: number;
        cost?: number;
        message?: string;
        player?: PlayerState;
      };
      if (!res.ok) {
        throw new Error(json?.error || `Skill update failed (${res.status})`);
      }
      if (json.player) {
        return {
          action: json.action ?? params.action,
          slotIndex: json.slotIndex,
          newLevel: json.newLevel,
          cost: json.cost,
          message: json.message ?? 'Skill updated.',
          player: json.player,
        };
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('fetch')) throw err;
    }
  }
  const basePlayer = params.currentPlayer ?? INITIAL_PLAYER_STATE;
  if (params.action === 'equip') {
    const r = equipPassiveSkill(basePlayer, params.skillId, params.replaceSlotIdx);
    return { action: r.action, slotIndex: r.slotIndex, message: r.message, player: r.nextState };
  }
  if (params.action === 'unequip') {
    const r = unequipPassiveSkill(basePlayer, params.skillId);
    return { action: 'unequipped', message: r.message, player: r.nextState };
  }
  const r = upgradePassiveSkill(basePlayer, params.skillId);
  if (!r.upgraded) throw new Error(r.error ?? 'Cannot upgrade skill.');
  return {
    action: 'upgraded',
    newLevel: r.newLevel,
    cost: r.cost,
    message: `Upgraded skill to Tier ${r.newLevel}!`,
    player: r.nextState,
  };
}

export async function fetchServerSkillCatalog(currentPlayer?: PlayerState): Promise<{
  skills: DynamicSkillDef[];
}> {
  if (isAwsBackendConfigured() && hasTelegramInitData()) {
    try {
      const out = await apiRequest<{ skills?: DynamicSkillDef[] }>('/battle-engine', {
        method: 'POST',
        body: { action: 'skills-catalog' },
      });
      if (Array.isArray(out.skills)) {
        return { skills: out.skills };
      }
    } catch {
      // Fallback below
    }
  } else if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const res = await fetchLocalWithAuth('/api/skills/catalog', { method: 'GET' });
      if (res.ok) {
        const json = (await res.json()) as { skills?: DynamicSkillDef[] };
        if (Array.isArray(json.skills)) return { skills: json.skills };
      }
    } catch {
      // Fallback below
    }
  }
  return { skills: getAllDynamicSkillsForPlayer(currentPlayer ?? INITIAL_PLAYER_STATE) };
}

export interface ActivateSkillResponse {
  ok: boolean;
  activation: DuelSkillActivationRecord;
  duel: ColiseumDuelState;
  player: PlayerState;
  cooldownUntilMs: number | null;
  cooldownStartedSec: number;
}

export async function activateServerSkill(params: {
  skillId: string;
  battleId?: string | null;
  duel: ColiseumDuelState;
  player: PlayerState;
  friendlyCardIds?: string[];
  playerSlotRole?: RoleSlot;
  enemySlotRole?: RoleSlot;
  enemyCardId?: string;
  nerfStat?: SkillBoostStat;
}): Promise<ActivateSkillResponse> {
  if (isAwsBackendConfigured() && hasTelegramInitData()) {
    try {
      const out = await apiRequest<ActivateSkillResponse>('/battle-engine', {
        method: 'POST',
        body: {
          action: 'activate-skill',
          skillId: params.skillId,
          battleId: params.battleId ?? undefined,
          duel: params.battleId ? undefined : params.duel,
          friendlyCardIds: params.friendlyCardIds,
          playerSlotRole: params.playerSlotRole,
          enemySlotRole: params.enemySlotRole,
          enemyCardId: params.enemyCardId,
          nerfStat: params.nerfStat,
        },
      });
      if (out?.ok && out.duel && out.player) return out;
    } catch (err) {
      if (err instanceof Error && !/Failed to fetch|NetworkError/i.test(err.message)) {
        throw err;
      }
    }
  } else if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const res = await fetchLocalWithAuth('/api/skills/activate', {
        method: 'POST',
        body: {
          skillId: params.skillId,
          battleId: params.battleId ?? undefined,
          duel: params.battleId ? undefined : params.duel,
          friendlyCardIds: params.friendlyCardIds,
          playerSlotRole: params.playerSlotRole,
          enemySlotRole: params.enemySlotRole,
          enemyCardId: params.enemyCardId,
          nerfStat: params.nerfStat,
        },
      });
      const json = (await res.json().catch(() => ({}))) as Partial<ActivateSkillResponse> & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json?.error || `Skill activation failed (${res.status})`);
      }
      if (json.ok && json.duel && json.activation && json.player) {
        return json as ActivateSkillResponse;
      }
    } catch (err) {
      if (err instanceof Error && !/Failed to fetch|NetworkError/i.test(err.message)) {
        throw err;
      }
    }
  }

  // Offline / preview local deterministic fallback
  const catalog = getAllDynamicSkillsForPlayer(params.player);
  const skill = catalog.find((s) => s.skill_id === params.skillId);
  if (!skill) {
    throw new Error(`Skill '${params.skillId}' not found.`);
  }
  const nowMs = Date.now();
  const localRes = activateSkillInDuel(params.duel, {
    skill,
    friendlyCardIds: params.friendlyCardIds,
    playerSlotRole: params.playerSlotRole,
    enemySlotRole: params.enemySlotRole,
    enemyCardId: params.enemyCardId,
    nerfStat: params.nerfStat,
    cooldownReadyAtMs: params.player.skillCooldowns?.[skill.skill_id],
    nowMs,
  });
  if (!localRes.ok || !localRes.activation) {
    throw new Error(localRes.error || 'Skill activation failed.');
  }
  const nextCooldowns = { ...(params.player.skillCooldowns ?? {}) };
  const cooldownStartedSec = localRes.activation.cooldownStartedSec ?? 0;
  const cooldownUntilMs: number | null =
    localRes.cooldownUntilMs ?? (cooldownStartedSec > 0 ? nowMs + cooldownStartedSec * 1000 : null);
  if (cooldownUntilMs !== null) {
    nextCooldowns[skill.skill_id] = cooldownUntilMs;
  }
  return {
    ok: true,
    activation: localRes.activation,
    duel: localRes.nextDuel,
    player: { ...params.player, skillCooldowns: nextCooldowns },
    cooldownUntilMs,
    cooldownStartedSec,
  };
}

export async function pickServerRankSkill(
  rank: PlayerRank,
  skillId: string,
  currentPlayer?: PlayerState,
): Promise<{ player: PlayerState; skillId: string; rank: PlayerRank }> {
  if (isAwsBackendConfigured() && hasTelegramInitData()) {
    const out = await apiRequest<{ player: PlayerState; skillId: string; rank: PlayerRank }>('/battle-engine', {
      method: 'POST',
      body: { action: 'pick-rank-skill', rank, skillId },
    });
    if (out?.player) return out;
  } else if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/skills/pick-rank', {
      method: 'POST',
      body: { rank, skillId },
    });
    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      player?: PlayerState;
      skillId?: string;
      rank?: PlayerRank;
    };
    if (!res.ok) {
      throw new Error(json?.error || `Rank skill pick failed (${res.status})`);
    }
    if (json.player) {
      return { player: json.player, skillId: json.skillId ?? skillId, rank: json.rank ?? rank };
    }
  }
  const base = currentPlayer ?? INITIAL_PLAYER_STATE;
  if (base.rankSkillChoices?.[rank]) {
    throw new Error(`Rank ${rank} skill already permanently chosen.`);
  }
  const owned = new Set(base.ownedSkillIds ?? []);
  owned.add(skillId);
  return {
    rank,
    skillId,
    player: {
      ...base,
      ownedSkillIds: Array.from(owned),
      rankSkillChoices: { ...(base.rankSkillChoices ?? {}), [rank]: skillId },
    },
  };
}

export async function claimServerSkillReward(
  skillId: string,
  sourceId = 'quest-reward',
  currentPlayer?: PlayerState,
): Promise<{ player: PlayerState; skillId: string }> {
  if (isAwsBackendConfigured() && hasTelegramInitData()) {
    const out = await apiRequest<{ player: PlayerState; skillId: string }>('/battle-engine', {
      method: 'POST',
      body: { action: 'claim-skill-reward', skillId, sourceId },
    });
    if (out?.player) return out;
  } else if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/skills/claim-reward', {
      method: 'POST',
      body: { skillId, sourceId },
    });
    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      player?: PlayerState;
      skillId?: string;
    };
    if (!res.ok) {
      throw new Error(json?.error || `Skill reward claim failed (${res.status})`);
    }
    if (json.player) {
      return { player: json.player, skillId: json.skillId ?? skillId };
    }
  }
  const base = currentPlayer ?? INITIAL_PLAYER_STATE;
  const owned = new Set(base.ownedSkillIds ?? []);
  owned.add(skillId);
  return {
    skillId,
    player: { ...base, ownedSkillIds: Array.from(owned) },
  };
}

export async function fetchServerSRankLeaderboard(
  currentPlayer?: PlayerState,
): Promise<{
  seasonId: number;
  seasonDay: number;
  seasonTotalDays: number;
  seasonNewGodsAscended: number;
  entries: LeaderboardEntry[];
  position: number;
  ascensionEligible: boolean;
}> {
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const res = await fetchLocalWithAuth('/api/leaderboard/s-rank', {
        method: 'GET',
      });
      if (res.ok) {
        const json = (await res.json()) as {
          seasonId?: number;
          seasonDay?: number;
          seasonTotalDays?: number;
          seasonNewGodsAscended?: number;
          entries?: LeaderboardEntry[];
          position?: number;
          ascensionEligible?: boolean;
        };
        if (Array.isArray(json.entries)) {
          return {
            seasonId: json.seasonId ?? 1,
            seasonDay: json.seasonDay ?? 1,
            seasonTotalDays: json.seasonTotalDays ?? 90,
            seasonNewGodsAscended: json.seasonNewGodsAscended ?? 0,
            entries: json.entries,
            position: json.position ?? 8912,
            ascensionEligible: Boolean(json.ascensionEligible),
          };
        }
      }
    } catch {
      // Fall back to local leaderboard
    }
  }
  const p = currentPlayer ?? INITIAL_PLAYER_STATE;
  const entries = getS_RankLeaderboard(p);
  const idx = entries.findIndex((e) => e.isPlayer);
  return {
    seasonId: p.seasonNumber,
    seasonDay: p.seasonDay,
    seasonTotalDays: p.seasonTotalDays,
    seasonNewGodsAscended: p.seasonNewGodsAscended ?? 0,
    entries,
    position: idx >= 0 ? idx + 1 : 8912,
    ascensionEligible: false,
  };
}

export async function updateServerDeckSlot(params: {
  action: 'toggle' | 'sacrifice' | 'suggest';
  cardId?: string;
  preferredSlotIdx?: number;
  currentPlayer?: PlayerState;
}): Promise<{
  action: string;
  slotIndex?: number;
  coresGained?: number;
  sacrificedName?: string;
  hasFullCore?: boolean;
  message?: string;
  player: PlayerState;
}> {
  if (isAwsBackendConfigured() && hasTelegramInitData()) {
    const out = await apiRequest<{
      action: string;
      slotIndex?: number;
      coresGained?: number;
      sacrificedName?: string;
      hasFullCore?: boolean;
      message?: string;
      player: PlayerState;
    }>('/battle-engine', {
      method: 'POST',
      body: {
        action: 'deck-slot',
        op: params.action,
        cardId: params.cardId ?? '',
        preferredSlotIdx: params.preferredSlotIdx,
      },
    });
    if (!out?.player) {
      throw new Error('Server did not return updated deck slots.');
    }
    return out;
  }
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/player/deck-slot', {
      method: 'POST',
      body: {
        action: params.action,
        cardId: params.cardId ?? '',
        preferredSlotIdx: params.preferredSlotIdx,
      },
    });
    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      action?: string;
      slotIndex?: number;
      coresGained?: number;
      sacrificedName?: string;
      hasFullCore?: boolean;
      message?: string;
      player?: PlayerState;
    };
    if (!res.ok) {
      throw new Error(json?.error || `Deck slot update failed (${res.status})`);
    }
    if (!json.player) {
      throw new Error('Server did not return updated deck slots.');
    }
    return {
      action: json.action ?? params.action,
      slotIndex: json.slotIndex,
      coresGained: json.coresGained,
      sacrificedName: json.sacrificedName,
      hasFullCore: json.hasFullCore,
      message: json.message,
      player: json.player,
    };
  }
  const basePlayer = params.currentPlayer ?? INITIAL_PLAYER_STATE;
  if (params.action === 'suggest') {
    const suggestion = suggestOptimalDeckSlots(basePlayer.deck);
    const equippedSet = new Set(suggestion.slots.filter((id): id is string => id !== null));
    return {
      action: 'suggest',
      hasFullCore: suggestion.hasFullCore,
      message: suggestion.summary,
      player: {
        ...basePlayer,
        deckSlots: suggestion.slots,
        deck: basePlayer.deck.map((c) => ({ ...c, equipped: equippedSet.has(c.id) })),
      },
    };
  }
  if (params.action === 'sacrifice') {
    const r = sacrificeDeckCard(basePlayer, params.cardId ?? '');
    if (!r.sacrificed) throw new Error('Cannot sacrifice last card.');
    return {
      action: 'sacrificed',
      coresGained: r.coresGained,
      sacrificedName: r.sacrificed.name,
      player: r.nextState,
    };
  }
  const r = toggleDeckCardSlot(basePlayer, params.cardId ?? '', params.preferredSlotIdx);
  return { action: r.action, slotIndex: r.slotIndex, message: r.message, player: r.nextState };
}

export async function runServerScenarioAction(
  action: 'reveal' | 'advance',
  currentPlayer?: PlayerState,
): Promise<{
  player: PlayerState;
}> {
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/player/scenario', {
      method: 'POST',
      body: { action },
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string; player?: PlayerState };
    if (!res.ok) {
      throw new Error(json?.error || `Scenario update failed (${res.status})`);
    }
    if (json.player) return { player: json.player };
  }
  const basePlayer = currentPlayer ?? INITIAL_PLAYER_STATE;
  return {
    player: action === 'reveal' ? revealHiddenRule(basePlayer) : advanceScenarioDay(basePlayer),
  };
}

export async function runServerAscensionAction(
  action: 'accept' | 'decline' | 'new-season' | 'dismiss-transition',
  currentPlayer?: PlayerState,
): Promise<{ player: PlayerState }> {
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/player/ascension', {
      method: 'POST',
      body: { action },
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string; player?: PlayerState };
    if (res.ok && json.player) return { player: json.player };
  }
  const basePlayer = currentPlayer ?? INITIAL_PLAYER_STATE;
  if (action === 'accept') return { player: acceptAscension(basePlayer) };
  if (action === 'decline') return { player: declineAscension(basePlayer) };
  if (action === 'new-season') return { player: startNewSeason(basePlayer) };
  return { player: dismissRankTransition(basePlayer) };
}

export async function updateServerSettings(
  params: {
    scanlinesEnabled?: boolean;
    particlesEnabled?: boolean;
  },
  currentPlayer?: PlayerState,
): Promise<{ player: PlayerState }> {
  if (!isAwsBackendConfigured() && typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetchLocalWithAuth('/api/player/settings', {
      method: 'POST',
      body: params,
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string; player?: PlayerState };
    if (res.ok && json.player) return { player: json.player };
  }
  const basePlayer = currentPlayer ?? INITIAL_PLAYER_STATE;
  return {
    player: {
      ...basePlayer,
      scanlinesEnabled: params.scanlinesEnabled ?? basePlayer.scanlinesEnabled,
      particlesEnabled: params.particlesEnabled ?? basePlayer.particlesEnabled,
    },
  };
}

function buildLocalStoreCatalog(player: PlayerState): StoreItemDef[] {
  return STORE_CATALOG.map((item) => ({
    ...item,
    effectiveStars: item.defaultStars,
    isGiftedFree: false,
    isPriceless: false,
    gifted: Boolean(player.storeGiftedItems?.includes(item.id)),
    owned: isStoreItemOwned(player, item.id),
  }));
}

function resolveStoreEndpoint(apiPath: string, awsPath: string): string {
  return isAwsBackendConfigured() ? buildApiUrl(awsPath) : apiPath;
}

export async function fetchStoreCatalog(currentPlayer?: PlayerState): Promise<{
  items: StoreItemDef[];
  player: PlayerState;
  fromServer?: boolean;
}> {
  const basePlayer = currentPlayer ?? INITIAL_PLAYER_STATE;
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const res = isAwsBackendConfigured()
        ? await fetch(resolveStoreEndpoint('/api/store/catalog', '/store/catalog'), {
            method: 'GET',
            headers: {
              'X-Telegram-Init-Data': getRawTelegramInitData(),
            },
          })
        : await fetchLocalWithAuth('/api/store/catalog', { method: 'GET' });
      if (res.ok) {
        const json = (await res.json()) as { items?: StoreItemDef[]; player?: PlayerState };
        if (Array.isArray(json.items)) {
          return {
            items: json.items,
            player: json.player ?? basePlayer,
            fromServer: Boolean(json.player),
          };
        }
      }
    } catch {
      // Fall back to local catalog when offline or static preview
    }
  }
  return {
    items: buildLocalStoreCatalog(basePlayer),
    player: basePlayer,
    fromServer: false,
  };
}

export interface CreateStoreInvoiceResponse {
  alreadyOwned?: boolean;
  unlockedImmediately?: boolean;
  isGiftedFree?: boolean;
  isPriceless?: boolean;
  invoiceId?: string;
  invoiceUrl?: string;
  payload?: string;
  previewCheckout?: boolean;
  previewToken?: string;
  amountStars?: number;
  itemId: StoreItemId;
  currency?: 'XTR';
  player?: PlayerState;
}

export async function createStoreStarInvoice(
  itemId: StoreItemId,
  currentPlayer?: PlayerState,
  opts?: { renew?: boolean },
): Promise<CreateStoreInvoiceResponse> {
  const basePlayer = currentPlayer ?? INITIAL_PLAYER_STATE;
  const renew = Boolean(opts?.renew);
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const res = isAwsBackendConfigured()
        ? await fetch(resolveStoreEndpoint('/api/store/star-invoice', '/store/star-invoice'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Telegram-Init-Data': getRawTelegramInitData(),
            },
            body: JSON.stringify({ item_id: itemId, itemId, renew }),
          })
        : await fetchLocalWithAuth('/api/store/star-invoice', {
            method: 'POST',
            body: { item_id: itemId, itemId, renew },
          });
      if (res.ok) {
        return (await res.json()) as CreateStoreInvoiceResponse;
      }
      const errJson = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.status >= 400 && res.status < 500 && errJson.error) {
        throw new Error(errJson.error);
      }
    } catch (err) {
      if (err instanceof Error && !/Failed to fetch|NetworkError/i.test(err.message)) {
        throw err;
      }
      // Fall back to preview checkout when network/API unavailable
    }
  }
  const item = STORE_CATALOG.find((it) => it.id === itemId);
  return {
    invoiceId: `preview-inv-${itemId}`,
    payload: JSON.stringify({ invoiceId: `preview-inv-${itemId}`, itemId }),
    previewCheckout: true,
    previewToken: `preview-${itemId}`,
    amountStars: item?.defaultStars ?? 0,
    itemId,
    currency: 'XTR',
    player: basePlayer,
  };
}

export const createStoreInvoice = createStoreStarInvoice;

export interface VerifyStarsResponse {
  unlocked: boolean;
  refunded?: boolean;
  paymentStatus?: 'paid' | 'cancelled' | 'failed' | 'refunded';
  itemId: StoreItemId;
  player: PlayerState;
}

export async function verifyStoreStarsPurchase(
  params: {
    invoiceId?: string;
    payload?: string;
    itemId: StoreItemId;
    status?: string;
    telegramStatus?: string;
    previewToken?: string;
  },
  currentPlayer?: PlayerState,
): Promise<VerifyStarsResponse> {
  const basePlayer = currentPlayer ?? INITIAL_PLAYER_STATE;
  const resolvedStatus = (params.status ?? params.telegramStatus ?? 'paid').toLowerCase();
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const reqBody = {
        invoiceId: params.invoiceId,
        payload: params.payload,
        itemId: params.itemId,
        status: resolvedStatus,
        previewToken: params.previewToken,
      };
      const res = isAwsBackendConfigured()
        ? await fetch(resolveStoreEndpoint('/api/store/verify-stars', '/store/verify-stars'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Telegram-Init-Data': getRawTelegramInitData(),
            },
            body: JSON.stringify(reqBody),
          })
        : await fetchLocalWithAuth('/api/store/verify-stars', {
            method: 'POST',
            body: reqBody,
          });
      if (res.ok) {
        return (await res.json()) as VerifyStarsResponse;
      }
    } catch {
      // Fall back cleanly in static preview
    }
  }
  if (resolvedStatus !== 'paid') {
    return {
      unlocked: false,
      refunded: resolvedStatus === 'refunded',
      paymentStatus:
        resolvedStatus === 'cancelled' || resolvedStatus === 'failed' || resolvedStatus === 'refunded'
          ? resolvedStatus
          : 'cancelled',
      itemId: params.itemId,
      player: basePlayer,
    };
  }
  return {
    unlocked: true,
    paymentStatus: 'paid',
    itemId: params.itemId,
    player: applyStoreUnlockToState(basePlayer, params.itemId),
  };
}

export const confirmStorePurchase = verifyStoreStarsPurchase;

/* ------------------------------------------------------------------ */
/* LIVE PROFILE, MAILBOX & REAL MULTIPLAYER MATCHMAKING               */
/* ------------------------------------------------------------------ */

export interface PlayerProfileSyncResponse {
  player: PlayerState;
  mailboxUnreadCount: number;
  flaggedReview?: boolean;
  flagReason?: string | null;
}

export async function fetchPlayerProfile(): Promise<PlayerProfileSyncResponse | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  if (isAwsBackendConfigured()) {
    if (!hasTelegramInitData()) return null;
    return apiRequest<PlayerProfileSyncResponse>('/battle-engine', {
      method: 'POST',
      body: { action: 'me' },
    });
  }
  try {
    const res = await fetchLocalWithAuth('/api/player/me', {
      method: 'GET',
    });
    if (!res.ok) return null;
    return (await res.json()) as PlayerProfileSyncResponse;
  } catch {
    return null;
  }
}

export interface MailboxListResponse {
  notifications: MailboxNotification[];
  unreadCount: number;
}

export async function fetchPlayerMailbox(): Promise<MailboxListResponse | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  if (isAwsBackendConfigured()) {
    if (!hasTelegramInitData()) return null;
    return apiRequest<MailboxListResponse>('/battle-engine', {
      method: 'POST',
      body: { action: 'mailbox' },
    });
  }
  try {
    const res = await fetchLocalWithAuth('/api/player/mailbox', {
      method: 'GET',
    });
    if (!res.ok) return null;
    return (await res.json()) as MailboxListResponse;
  } catch {
    return null;
  }
}

export async function markMailboxRead(ids?: string[]): Promise<MailboxListResponse | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  if (isAwsBackendConfigured()) {
    if (!hasTelegramInitData()) return null;
    return apiRequest<MailboxListResponse>('/battle-engine', {
      method: 'POST',
      body: { action: 'mailbox-read', ids },
    });
  }
  try {
    const res = await fetchLocalWithAuth('/api/player/mailbox/read', {
      method: 'POST',
      body: { ids },
    });
    if (!res.ok) return null;
    return (await res.json()) as MailboxListResponse;
  } catch {
    return null;
  }
}

export interface SuggestedBotPreview {
  id: string;
  name: string;
  rank: PlayerRank;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'ELITE';
  wins: number;
  losses: number;
  rp: number;
}

export interface MatchmakingResponse {
  ok?: boolean;
  matchStatus: 'MATCHED' | 'WAITING' | 'CANCELLED' | 'OFFLINE';
  waitedMs?: number;
  autoBotFallbackInMs?: number;
  autoMatchedBot?: boolean;
  notice?: string;
  queueSize?: number;
  battleId?: string;
  seed?: string;
  nonce?: string;
  duel?: ColiseumDuelState;
  opponent?: MatchmakingOpponentInfo;
  suggestedBot?: SuggestedBotPreview;
}

export async function joinMatchmaking(params: {
  mode: ArenaMode;
  fromScenario?: boolean;
}): Promise<MatchmakingResponse> {
  if (isAwsBackendConfigured()) {
    if (!hasTelegramInitData()) {
      return { matchStatus: 'OFFLINE', waitedMs: 0 };
    }
    return apiRequest<MatchmakingResponse>('/battle-engine', {
      method: 'POST',
      body: {
        action: 'matchmaking-join',
        mode: params.mode,
        fromScenario: Boolean(params.fromScenario),
      },
    });
  }
  if (typeof fetch !== 'function') {
    return { matchStatus: 'OFFLINE', waitedMs: 0 };
  }
  try {
    const res = await fetchLocalWithAuth('/api/matchmaking/join', {
      method: 'POST',
      body: {
        mode: params.mode,
        fromScenario: Boolean(params.fromScenario),
      },
    });
    if (!res.ok) return { matchStatus: 'OFFLINE', waitedMs: 0 };
    return (await res.json()) as MatchmakingResponse;
  } catch {
    return { matchStatus: 'OFFLINE', waitedMs: 0 };
  }
}

export async function pollMatchmaking(): Promise<MatchmakingResponse> {
  if (isAwsBackendConfigured()) {
    if (!hasTelegramInitData()) {
      return { matchStatus: 'OFFLINE', waitedMs: 0 };
    }
    return apiRequest<MatchmakingResponse>('/battle-engine', {
      method: 'POST',
      body: { action: 'matchmaking-poll' },
    });
  }
  if (typeof fetch !== 'function') {
    return { matchStatus: 'OFFLINE', waitedMs: 0 };
  }
  try {
    const res = await fetchLocalWithAuth('/api/matchmaking/poll', {
      method: 'POST',
      body: {},
    });
    if (!res.ok) return { matchStatus: 'OFFLINE', waitedMs: 0 };
    return (await res.json()) as MatchmakingResponse;
  } catch {
    return { matchStatus: 'OFFLINE', waitedMs: 0 };
  }
}

export async function cancelMatchmaking(): Promise<void> {
  if (isAwsBackendConfigured()) {
    if (!hasTelegramInitData()) return;
    await apiRequest('/battle-engine', {
      method: 'POST',
      body: { action: 'matchmaking-cancel' },
    }).catch(() => {});
    return;
  }
  if (typeof fetch !== 'function') return;
  await fetchLocalWithAuth('/api/matchmaking/cancel', {
    method: 'POST',
    body: {},
  }).catch(() => {});
}

export async function acceptMatchmakingBotFallback(params: {
  mode: ArenaMode;
  fromScenario?: boolean;
  botId?: string;
}): Promise<MatchmakingResponse> {
  if (isAwsBackendConfigured()) {
    if (!hasTelegramInitData()) {
      return { matchStatus: 'OFFLINE', waitedMs: 0 };
    }
    return apiRequest<MatchmakingResponse>('/battle-engine', {
      method: 'POST',
      body: {
        action: 'matchmaking-bot',
        mode: params.mode,
        fromScenario: Boolean(params.fromScenario),
        botId: params.botId,
      },
    });
  }
  if (typeof fetch !== 'function') {
    return { matchStatus: 'OFFLINE', waitedMs: 0 };
  }
  try {
    const res = await fetchLocalWithAuth('/api/matchmaking/bot-fallback', {
      method: 'POST',
      body: {
        mode: params.mode,
        fromScenario: Boolean(params.fromScenario),
        botId: params.botId,
      },
    });
    if (!res.ok) return { matchStatus: 'OFFLINE', waitedMs: 0 };
    return (await res.json()) as MatchmakingResponse;
  } catch {
    return { matchStatus: 'OFFLINE', waitedMs: 0 };
  }
}
