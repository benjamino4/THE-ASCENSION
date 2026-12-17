import { computePlanChecksum, deterministicDigestHex } from './gameCore';
import type { ArenaCard, ClashSummary, CoinFace, ColiseumDuelState, RoleSlot, StrategyPingId } from './arenaEngine';
import {
  INITIAL_PLAYER_STATE,
  acceptAscension,
  advanceScenarioDay,
  burnCardToUpgrade,
  declineAscension,
  dismissRankTransition,
  equipPassiveSkill,
  getS_RankLeaderboard,
  revealHiddenRule,
  sacrificeDeckCard,
  startNewSeason,
  toggleDeckCardSlot,
  unequipPassiveSkill,
  unlockOrEquipFoil,
  upgradePassiveSkill,
  type ArenaMode,
  type CardFoilId,
  type LeaderboardEntry,
  type OpenedPackResult,
  type PlayerRank,
  type PlayerState,
  type ShadowCard,
  type TelegramWebApp,
} from './gameState';

// Security: Session token lives strictly in JS memory — NEVER persisted to localStorage/sessionStorage.
let memorySessionToken: string | null = null;
let cachedDeviceFingerprint: string | null = null;

export const PLACEHOLDER_API_BASE_URL = 'https://your-api-id.execute-api.us-east-1.amazonaws.com';
let testApiBaseUrlOverride: string | null = null;

export function setTestApiBaseUrl(url: string | null): void {
  testApiBaseUrlOverride = url;
}

export function normalizeApiBaseUrl(raw?: string): string {
  return (raw ?? '').trim().replace(/\/+$/, '');
}

export function getApiBaseUrl(override?: string): string {
  const rawEnv = import.meta.env?.VITE_API_BASE_URL;
  const normalized = normalizeApiBaseUrl(override ?? testApiBaseUrlOverride ?? rawEnv);
  if (!normalized || normalized === PLACEHOLDER_API_BASE_URL) {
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
  return base ? `${base}${cleanPath}` : cleanPath;
}

export function getRawTelegramInitData(): string {
  if (typeof window === 'undefined') return '';
  const wa = (window as { Telegram?: { WebApp?: TelegramWebApp & { initData?: string } } }).Telegram?.WebApp;
  const raw = wa?.initData;
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : '';
}

export function hasTelegramInitData(): boolean {
  return getRawTelegramInitData().length > 0;
}

export function getDeviceFingerprint(): string {
  if (cachedDeviceFingerprint) return cachedDeviceFingerprint;
  if (typeof window === 'undefined') {
    cachedDeviceFingerprint = 'fp-server';
    return cachedDeviceFingerprint;
  }
  const nav = window.navigator;
  const scr = window.screen;
  const raw = [
    nav.userAgent || 'ua',
    nav.language || 'en',
    `${scr?.width ?? 0}x${scr?.height ?? 0}`,
    String(nav.hardwareConcurrency ?? 0),
  ].join('|');
  cachedDeviceFingerprint = `fp-${deterministicDigestHex(raw).slice(0, 16)}`;
  return cachedDeviceFingerprint;
}

export function setMemorySessionToken(token: string | null): void {
  memorySessionToken = token;
}

export function getMemorySessionToken(): string | null {
  return memorySessionToken;
}

async function apiRequest<T>(
  path: string,
  opts: {
    method?: 'GET' | 'POST';
    body?: unknown;
    skipAuth?: boolean;
    baseUrlOverride?: string;
  } = {},
): Promise<T> {
  const method = opts.method ?? 'POST';
  const rawInitData = getRawTelegramInitData();
  const headers: Record<string, string> = {
    'X-Telegram-Init-Data': rawInitData,
  };
  if (!isAwsBackendConfigured(opts.baseUrlOverride)) {
    headers['X-Device-Fingerprint'] = getDeviceFingerprint();
  }
  if (method === 'POST' || opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (!opts.skipAuth && memorySessionToken) {
    headers['Authorization'] = `Bearer ${memorySessionToken}`;
  }

  const res = await fetch(buildApiUrl(path, opts.baseUrlOverride), {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json;
}

export interface AuthSessionResponse {
  sessionToken: string;
  authMode: 'telegram' | 'preview';
  player: PlayerState;
  flaggedReview: boolean;
  flagReason: string | null;
}

export async function authenticateSession(previewId?: string): Promise<AuthSessionResponse> {
  const initData = getRawTelegramInitData();
  if (isAwsBackendConfigured()) {
    const waUser =
      typeof window !== 'undefined'
        ? (window as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp?.initDataUnsafe?.user
        : undefined;
    const username = waUser?.username
      ? `@${waUser.username}`
      : waUser?.first_name || INITIAL_PLAYER_STATE.username;
    return {
      sessionToken: '',
      authMode: initData ? 'telegram' : 'preview',
      player: { ...INITIAL_PLAYER_STATE, username },
      flaggedReview: false,
      flagReason: null,
    };
  }

  const payload = initData
    ? { initData }
    : { previewMode: true, previewId: previewId ?? 'sungjin-preview' };

  const res = await apiRequest<AuthSessionResponse>('/api/auth/telegram', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
  setMemorySessionToken(res.sessionToken);
  return res;
}

export async function fetchPlayerMe(): Promise<{
  player: PlayerState;
  leaderboardPosition: number;
  flaggedReview: boolean;
  flagReason: string | null;
}> {
  if (isAwsBackendConfigured()) {
    return {
      player: INITIAL_PLAYER_STATE,
      leaderboardPosition: 8912,
      flaggedReview: false,
      flagReason: null,
    };
  }
  return apiRequest('/api/player/me', { method: 'GET' });
}

export interface BattleSessionResponse {
  battleId: string;
  seed: string;
  nonce: string;
  duel: ColiseumDuelState;
  lobbyId?: string;
}

export async function startServerBattle(params: {
  mode: ArenaMode;
  fromScenario?: boolean;
  isFinalTrial?: boolean;
}): Promise<BattleSessionResponse> {
  if (isAwsBackendConfigured()) {
    return apiRequest('/battle-engine', {
      method: 'POST',
      body: {
        action: 'start',
        mode: params.mode,
        fromScenario: Boolean(params.fromScenario),
        isFinalTrial: Boolean(params.isFinalTrial),
      },
    });
  }
  return apiRequest('/api/battle/start', {
    method: 'POST',
    body: params,
  });
}

export async function assignServerBattleSlots(params: {
  battleId: string;
  slots: Partial<Record<RoleSlot, string | null>>;
}): Promise<{ battleId: string; duel: ColiseumDuelState }> {
  if (isAwsBackendConfigured()) {
    return apiRequest('/battle-engine', {
      method: 'POST',
      body: {
        action: 'assign',
        battleId: params.battleId,
        slots: params.slots,
      },
    });
  }
  return apiRequest('/api/battle/assign', {
    method: 'POST',
    body: params,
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

export async function endServerBattlePhase(params: {
  battleId: string;
  turn: number;
  slots: Partial<Record<RoleSlot, string | null>>;
  playerHp: number;
  opponentHp: number;
  seed: string;
  nonce: string;
  timeoutAutoAssign?: boolean;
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

  if (isAwsBackendConfigured()) {
    return apiRequest('/battle-engine', {
      method: 'POST',
      body: {
        action: 'end-phase',
        battleId: params.battleId,
        slots: params.slots,
        timeoutAutoAssign: Boolean(params.timeoutAutoAssign),
        clientChecksum,
      },
    });
  }

  return apiRequest('/api/battle/end-phase', {
    method: 'POST',
    body: {
      battleId: params.battleId,
      slots: params.slots,
      timeoutAutoAssign: Boolean(params.timeoutAutoAssign),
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

export async function createServer2v2Lobby(params: {
  fromScenario?: boolean;
}): Promise<BattleSessionResponse> {
  if (isAwsBackendConfigured()) {
    return startServerBattle({ mode: '2v2', fromScenario: params.fromScenario });
  }
  return apiRequest('/api/2v2/create', {
    method: 'POST',
    body: params,
  });
}

export async function joinServer2v2Lobby(params: {
  lobbyId: string;
}): Promise<BattleSessionResponse> {
  return apiRequest('/api/2v2/join', {
    method: 'POST',
    body: params,
  });
}

export async function resolveServer2v2LeaderCoin(params: {
  battleId: string;
  method: 'COIN_FLIP' | 'AUTO_CHOOSE' | 'CLAIM_CLASH';
  call?: CoinFace;
}): Promise<{
  battleId: string;
  leaderDecision: ColiseumDuelState['leaderDecision'];
  duel: ColiseumDuelState;
}> {
  return apiRequest('/api/2v2/leader-coin', {
    method: 'POST',
    body: params,
  });
}

export async function sendServer2v2Action(params: {
  battleId: string;
  action: 'PING' | 'OFFER' | 'ACCEPT_OFFER' | 'SWAP_LEADER';
  pingId?: StrategyPingId;
  cardId?: string;
  targetRole?: RoleSlot;
}): Promise<{ battleId: string; duel: ColiseumDuelState }> {
  return apiRequest('/api/2v2/action', {
    method: 'POST',
    body: params,
  });
}

export async function openServerPack(packId = 'obsidian-rune-pack'): Promise<{
  opened: OpenedPackResult;
  player: PlayerState;
}> {
  if (isAwsBackendConfigured()) {
    return apiRequest('/pack-open', {
      method: 'POST',
      body: { packId },
    });
  }
  return apiRequest('/api/packs/open', {
    method: 'POST',
    body: { packId },
  });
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
  if (isAwsBackendConfigured() && currentPlayer) {
    const res = burnCardToUpgrade(currentPlayer, targetCardId, fodderCardId);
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
  return apiRequest('/api/cards/burn', {
    method: 'POST',
    body: { targetCardId, fodderCardId },
  });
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
  if (isAwsBackendConfigured() && params.currentPlayer) {
    if (params.action === 'equip') {
      const r = equipPassiveSkill(params.currentPlayer, params.skillId, params.replaceSlotIdx);
      return { action: r.action, slotIndex: r.slotIndex, message: r.message, player: r.nextState };
    }
    if (params.action === 'unequip') {
      const r = unequipPassiveSkill(params.currentPlayer, params.skillId);
      return { action: 'unequipped', message: r.message, player: r.nextState };
    }
    const r = upgradePassiveSkill(params.currentPlayer, params.skillId);
    if (!r.upgraded) throw new Error(r.error ?? 'Cannot upgrade skill.');
    return {
      action: 'upgraded',
      newLevel: r.newLevel,
      cost: r.cost,
      message: `Upgraded skill to Tier ${r.newLevel}!`,
      player: r.nextState,
    };
  }
  return apiRequest('/api/skills/equip', {
    method: 'POST',
    body: {
      action: params.action,
      skillId: params.skillId,
      replaceSlotIdx: params.replaceSlotIdx,
    },
  });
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
  if (isAwsBackendConfigured()) {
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
  return apiRequest('/api/leaderboard/s-rank', { method: 'GET' });
}

export async function updateServerDeckSlot(params: {
  action: 'toggle' | 'sacrifice';
  cardId: string;
  preferredSlotIdx?: number;
  currentPlayer?: PlayerState;
}): Promise<{
  action: string;
  slotIndex?: number;
  coresGained?: number;
  sacrificedName?: string;
  message?: string;
  player: PlayerState;
}> {
  if (isAwsBackendConfigured() && params.currentPlayer) {
    if (params.action === 'sacrifice') {
      const r = sacrificeDeckCard(params.currentPlayer, params.cardId);
      if (!r.sacrificed) throw new Error('Cannot sacrifice last card.');
      return {
        action: 'sacrificed',
        coresGained: r.coresGained,
        sacrificedName: r.sacrificed.name,
        player: r.nextState,
      };
    }
    const r = toggleDeckCardSlot(params.currentPlayer, params.cardId, params.preferredSlotIdx);
    return { action: r.action, slotIndex: r.slotIndex, message: r.message, player: r.nextState };
  }
  return apiRequest('/api/player/deck-slot', {
    method: 'POST',
    body: {
      action: params.action,
      cardId: params.cardId,
      preferredSlotIdx: params.preferredSlotIdx,
    },
  });
}

export async function unlockOrEquipServerFoil(
  foilId: CardFoilId,
  currentPlayer?: PlayerState,
): Promise<{
  unlockedNow: boolean;
  player: PlayerState;
}> {
  if (isAwsBackendConfigured() && currentPlayer) {
    const r = unlockOrEquipFoil(currentPlayer, foilId);
    return { unlockedNow: r.unlockedNow, player: r.nextState };
  }
  return apiRequest('/api/player/foil', {
    method: 'POST',
    body: { foilId },
  });
}

export async function runServerScenarioAction(
  action: 'reveal' | 'advance',
  currentPlayer?: PlayerState,
): Promise<{
  player: PlayerState;
}> {
  if (isAwsBackendConfigured() && currentPlayer) {
    return {
      player: action === 'reveal' ? revealHiddenRule(currentPlayer) : advanceScenarioDay(currentPlayer),
    };
  }
  return apiRequest('/api/player/scenario', {
    method: 'POST',
    body: { action },
  });
}

export async function runServerAscensionAction(
  action: 'accept' | 'decline' | 'new-season' | 'dismiss-transition',
  currentPlayer?: PlayerState,
): Promise<{ player: PlayerState }> {
  if (isAwsBackendConfigured() && currentPlayer) {
    if (action === 'accept') return { player: acceptAscension(currentPlayer) };
    if (action === 'decline') return { player: declineAscension(currentPlayer) };
    if (action === 'new-season') return { player: startNewSeason(currentPlayer) };
    return { player: dismissRankTransition(currentPlayer) };
  }
  return apiRequest('/api/player/ascension', {
    method: 'POST',
    body: { action },
  });
}

export async function updateServerSettings(
  params: {
    scanlinesEnabled?: boolean;
    particlesEnabled?: boolean;
  },
  currentPlayer?: PlayerState,
): Promise<{ player: PlayerState }> {
  if (isAwsBackendConfigured() && currentPlayer) {
    return {
      player: {
        ...currentPlayer,
        scanlinesEnabled: params.scanlinesEnabled ?? currentPlayer.scanlinesEnabled,
        particlesEnabled: params.particlesEnabled ?? currentPlayer.particlesEnabled,
      },
    };
  }
  return apiRequest('/api/player/settings', {
    method: 'POST',
    body: params,
  });
}
