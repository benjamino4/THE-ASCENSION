import { useEffect, useState } from 'react';
import { getActiveSessionToken, getApiBaseUrl, getRawTelegramInitData } from './apiClient';
import type { RoleSlot } from './arenaEngine';

export type WsConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'polling_fallback'
  | 'high_latency'
  | 'disconnected';

export interface WsServerMessage {
  type: string;
  eventId?: string;
  eventVersion?: number;
  [key: string]: unknown;
}

export interface WsStatusSnapshot {
  status: WsConnectionStatus;
  rttMs: number | null;
  retryAttempt: number;
  authenticated: boolean;
  pollingFallbackActive: boolean;
  fallbackHealthy: boolean;
  liteMode: boolean;
  instabilityMode: boolean;
  lastEventVersion: number;
}

export interface WsRuntimeTimingConfig {
  pingIntervalMs?: number;
  pongTimeoutMs?: number;
  litePingIntervalMs?: number;
  litePongTimeoutMs?: number;
  fallbackPollingEnabled?: boolean;
  fallbackPollingThreshold?: number;
}

type EventListener = (event: WsServerMessage) => void;
type StatusListener = (snapshot: WsStatusSnapshot) => void;

/**
 * Fix 8 & Fix 9 Keepalive + Fallback Polling Timings:
 * - Default keepalive: 1000ms ping, 3000ms pong timeout (zero 100ms pinging anywhere).
 * - Lite mode (2GB RAM): 1500ms ping, 4500ms pong timeout.
 * - Instability mode (500ms ping) activates ONLY after >=2 consecutive late pongs and reverts after 30s stability.
 * - Fallback 1s GET /battle/:id/snapshot polling runs ONLY during an active battle after >=2 failed reconnects,
 *   and stops immediately on WS open or visibility hidden.
 */
export const WS_CLIENT_TIMINGS = {
  PING_INTERVAL_NORMAL_MS: 1_000,
  PONG_TIMEOUT_NORMAL_MS: 3_000,
  PING_INTERVAL_LITE_MS: 1_500,
  PONG_TIMEOUT_LITE_MS: 4_500,
  PING_INTERVAL_INSTABILITY_MS: 500,
  INSTABILITY_RECOVERY_MS: 30_000,
  LATE_PONG_THRESHOLD_MS: 1_200,
  POLL_FALLBACK_INTERVAL_MS: 1_000,
  FALLBACK_POLL_THRESHOLD: 2,
  BACKOFF_DELAYS_MS: [300, 600, 1_200, 2_400, 4_800] as const,
  MAX_RECONNECT_RETRIES: 5,
  OPPONENT_MOVE_COALESCE_MS: 250,
  UI_THROTTLE_MS: 250,
} as const;

export function detectLitePingMode(): boolean {
  if (typeof document === 'undefined') return false;
  const attr = document.documentElement?.getAttribute('data-perf-mode');
  if (attr === 'lite') return true;
  if (document.body?.classList?.contains('perf-lite')) return true;
  return false;
}

export function resolveWsUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const envUrl = (import.meta.env?.VITE_WS_URL as string | undefined)?.trim();
  if (envUrl && (envUrl.startsWith('wss://') || envUrl.startsWith('ws://'))) {
    return envUrl;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

function resolveBattleSnapshotUrl(battleId: string, initDataFallback?: string): string | null {
  if (typeof window === 'undefined' || !battleId) return null;
  const base = getApiBaseUrl();
  const params = new URLSearchParams();
  if (initDataFallback) params.set('initData', initDataFallback);
  const qs = params.toString();
  const path = `/battle/${encodeURIComponent(battleId)}/snapshot${qs ? `?${qs}` : ''}`;
  if (base) {
    return `${base.replace(/\/+$/, '')}${path}`;
  }
  return path;
}

function resolveRealtimeActionUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const base = getApiBaseUrl();
  if (base) {
    return `${base.replace(/\/+$/, '')}/realtime/action`;
  }
  return '/realtime/action';
}

class AscendedWsClient {
  private ws: WebSocket | null = null;
  private status: WsConnectionStatus = 'idle';
  private authenticated = false;
  private selfPlayerId: string | null = null;
  private rttMs: number | null = null;
  private retryAttempt = 0;
  private consecutiveReconnectFailures = 0;
  private manualClose = false;
  private activeBattleId: string | null = null;
  private pendingQueue: Record<string, unknown>[] = [];
  private pingTimer: number | null = null;
  private pongTimeoutTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private pollTimer: number | null = null;
  private pollingFallbackActive = false;
  private fallbackHealthy = false;
  private pollInFlight = false;
  private lastPongAt = 0;
  private missedPings = 0;
  private latePongStreak = 0;
  private instabilityMode = false;
  private instabilityStartedAt = 0;
  private lastStablePongAt = 0;
  private lastEventVersion = 0;
  private lastEventId: string | null = null;
  private visibilityBound = false;
  private hiddenPaused = false;
  private lastUiNotifyMs = 0;
  private pendingUiNotifyTimer: number | null = null;

  // Fix 22: Sequence guard & <= 4/sec client coalescer for opponent_move
  private lastOpponentSeqByKey = new Map<string, number>();
  private lastOppMoveEmitAt = 0;
  private pendingOppMoveEvent: WsServerMessage | null = null;
  private pendingOppMoveTimer: number | null = null;

  // Admin runtime timing overrides
  private pingIntervalNormalMs: number = WS_CLIENT_TIMINGS.PING_INTERVAL_NORMAL_MS;
  private pongTimeoutNormalMs: number = WS_CLIENT_TIMINGS.PONG_TIMEOUT_NORMAL_MS;
  private pingIntervalLiteMs: number = WS_CLIENT_TIMINGS.PING_INTERVAL_LITE_MS;
  private pongTimeoutLiteMs: number = WS_CLIENT_TIMINGS.PONG_TIMEOUT_LITE_MS;
  private fallbackPollingEnabled = true;
  private fallbackPollingThreshold: number = WS_CLIENT_TIMINGS.FALLBACK_POLL_THRESHOLD;

  private statusListeners = new Set<StatusListener>();
  private eventListeners = new Map<string, Set<EventListener>>();
  private anyListeners = new Set<EventListener>();

  getStatusSnapshot(): WsStatusSnapshot {
    return {
      status: this.status,
      rttMs: this.rttMs,
      retryAttempt: this.retryAttempt,
      authenticated: this.authenticated,
      pollingFallbackActive: this.pollingFallbackActive,
      fallbackHealthy: this.fallbackHealthy,
      liteMode: detectLitePingMode(),
      instabilityMode: this.instabilityMode,
      lastEventVersion: this.lastEventVersion,
    };
  }

  getSelfPlayerId(): string | null {
    return this.selfPlayerId;
  }

  getLastEventVersion(): number {
    return this.lastEventVersion;
  }

  applyRuntimeConfig(cfg?: WsRuntimeTimingConfig | null): void {
    if (!cfg || typeof cfg !== 'object') return;
    let changed = false;
    if (typeof cfg.pingIntervalMs === 'number' && cfg.pingIntervalMs >= 500) {
      const next = Math.round(cfg.pingIntervalMs);
      if (next !== this.pingIntervalNormalMs) {
        this.pingIntervalNormalMs = next;
        changed = true;
      }
    }
    if (typeof cfg.pongTimeoutMs === 'number' && cfg.pongTimeoutMs >= 1_000) {
      this.pongTimeoutNormalMs = Math.round(cfg.pongTimeoutMs);
    }
    if (typeof cfg.litePingIntervalMs === 'number' && cfg.litePingIntervalMs >= 500) {
      const next = Math.round(cfg.litePingIntervalMs);
      if (next !== this.pingIntervalLiteMs) {
        this.pingIntervalLiteMs = next;
        changed = true;
      }
    }
    if (typeof cfg.litePongTimeoutMs === 'number' && cfg.litePongTimeoutMs >= 1_500) {
      this.pongTimeoutLiteMs = Math.round(cfg.litePongTimeoutMs);
    }
    if (typeof cfg.fallbackPollingEnabled === 'boolean') {
      this.fallbackPollingEnabled = cfg.fallbackPollingEnabled;
      if (!this.fallbackPollingEnabled) {
        this.stopPollingFallback();
      }
    }
    if (typeof cfg.fallbackPollingThreshold === 'number' && cfg.fallbackPollingThreshold >= 1) {
      this.fallbackPollingThreshold = Math.max(1, Math.round(cfg.fallbackPollingThreshold));
    }
    if (changed && this.ws && this.ws.readyState === WebSocket.OPEN && !this.hiddenPaused) {
      this.startPingLoop();
    }
  }

  setActiveBattleId(battleId: string | null): void {
    const prev = this.activeBattleId;
    this.activeBattleId = battleId;
    if (!battleId) {
      // Fix 8: Polling must never continue between battles or during matchmaking
      this.stopPollingFallback();
      this.lastOpponentSeqByKey.clear();
      this.clearOppMoveTimer();
    } else if (prev !== battleId) {
      this.lastOpponentSeqByKey.clear();
      this.clearOppMoveTimer();
      this.maybeEngageBattlePolling();
    }
  }

  subscribeStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.getStatusSnapshot());
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  on(type: string, listener: EventListener): () => void {
    let set = this.eventListeners.get(type);
    if (!set) {
      set = new Set();
      this.eventListeners.set(type, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
      if (set && set.size === 0) this.eventListeners.delete(type);
    };
  }

  onAny(listener: EventListener): () => void {
    this.anyListeners.add(listener);
    return () => {
      this.anyListeners.delete(listener);
    };
  }

  /**
   * Ensures a single persistent global WS connection is open and bound to document visibility.
   */
  ensureConnected(): void {
    this.bindVisibilityHandler();
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    this.connect();
  }

  connect(): void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    this.bindVisibilityHandler();

    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const url = resolveWsUrl();
    if (!url) return;

    this.manualClose = false;
    this.clearReconnectTimer();
    this.updateStatus(
      this.pollingFallbackActive && this.fallbackHealthy
        ? 'polling_fallback'
        : this.retryAttempt > 0
          ? 'reconnecting'
          : 'connecting',
      true,
    );

    let ws: WebSocket;
    try {
      const token = getActiveSessionToken();
      const initData = getRawTelegramInitData();
      const hasExternalWs = Boolean((import.meta.env?.VITE_WS_URL as string | undefined)?.trim());
      const sep = url.includes('?') ? '&' : '?';
      const query = !hasExternalWs && !initData && token
        ? `${sep}token=${encodeURIComponent(token)}`
        : '';
      ws = new WebSocket(`${url}${query}`);
    } catch {
      this.consecutiveReconnectFailures += 1;
      this.maybeEngageBattlePolling();
      this.scheduleReconnect();
      return;
    }

    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      const wasReconnect = this.retryAttempt > 0 || this.pollingFallbackActive;
      this.retryAttempt = 0;
      this.consecutiveReconnectFailures = 0;
      this.missedPings = 0;
      this.authenticated = false;
      // Fix 8: Stop fallback polling immediately upon WS open
      this.stopPollingFallback();
      this.updateStatus('connected', true);

      const token = getActiveSessionToken();
      const initData = getRawTelegramInitData();
      if (token || initData) {
        this.rawSend({
          action: 'sendAction',
          type: 'auth',
          ...(token ? { token } : {}),
          ...(initData ? { initData } : {}),
          ...(this.activeBattleId ? { battleId: this.activeBattleId } : {}),
          ...(wasReconnect ? { lastEventVersion: this.lastEventVersion, lastEventId: this.lastEventId } : {}),
        });
      }

      if (!this.hiddenPaused) {
        this.startPingLoop();
      }
      this.emitEvent({ type: 'resync_needed' });
    };

    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let parsed: WsServerMessage;
      try {
        parsed = JSON.parse(String(ev.data)) as WsServerMessage;
      } catch {
        return;
      }
      if (!parsed || typeof parsed.type !== 'string') return;
      this.handleIncomingMessage(parsed);
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.authenticated = false;
      this.stopPingLoop();
      if (!this.manualClose) {
        this.consecutiveReconnectFailures += 1;
        if (!this.hiddenPaused) {
          this.maybeEngageBattlePolling();
          this.scheduleReconnect();
        }
      } else {
        this.consecutiveReconnectFailures = 0;
        this.stopPollingFallback();
        this.updateStatus('disconnected', true);
      }
    };

    ws.onerror = () => {
      // onclose drives backoff + conditional battle polling cleanly
    };
  }

  refreshAuth(): void {
    const token = getActiveSessionToken();
    const initData = getRawTelegramInitData();
    if (!token && !initData) return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.rawSend({
        action: 'sendAction',
        type: 'auth',
        ...(token ? { token } : {}),
        ...(initData ? { initData } : {}),
        ...(this.activeBattleId ? { battleId: this.activeBattleId } : {}),
        lastEventVersion: this.lastEventVersion,
        ...(this.lastEventId ? { lastEventId: this.lastEventId } : {}),
      });
    } else {
      this.ensureConnected();
    }
  }

  requestResync(): void {
    this.send({
      type: 'resync',
      ...(this.activeBattleId ? { battleId: this.activeBattleId } : {}),
      lastEventVersion: this.lastEventVersion,
      ...(this.lastEventId ? { lastEventId: this.lastEventId } : {}),
    });
  }

  disconnect(): void {
    this.manualClose = true;
    this.stopPingLoop();
    this.stopPollingFallback();
    this.clearReconnectTimer();
    this.clearUiTimer();
    this.clearOppMoveTimer();
    this.authenticated = false;
    this.retryAttempt = 0;
    this.consecutiveReconnectFailures = 0;
    this.missedPings = 0;
    this.latePongStreak = 0;
    this.instabilityMode = false;
    this.pendingQueue = [];
    if (this.ws) {
      const target = this.ws;
      this.ws = null;
      try {
        target.close();
      } catch {
        // ignore
      }
    }
    this.updateStatus('disconnected', true);
  }

  send(payload: {
    type: string;
    battleId?: string;
    mode?: string;
    fromScenario?: boolean;
    turn?: number;
    slots?: Partial<Record<RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT', string | null>>;
    slot?: RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT';
    cardId?: string | null;
    fromSlot?: RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT';
    toSlot?: RoleSlot | 'FRONT_LEFT' | 'FRONT_RIGHT';
    reserveCardId?: string;
    handCardId?: string | null;
    skillId?: string;
    target?: string | null;
    pairing?: 'ALIGNED' | 'SWAPPED' | 'SINGLE_LEFT' | 'SINGLE_RIGHT';
    frontTargets?: Partial<
      Record<'WARRIOR' | 'SENTINEL' | 'FRONT_LEFT' | 'FRONT_RIGHT', 'WARRIOR' | 'SENTINEL' | 'FRONT_LEFT' | 'FRONT_RIGHT'>
    >;
    mageTarget?: 'FRONT_LEFT' | 'FRONT_RIGHT' | 'ALL';
    lock?: boolean;
    friendlyCardIds?: string[];
    playerSlotRole?: RoleSlot;
    enemySlotRole?: RoleSlot;
    enemyCardId?: string;
    nerfStat?: string;
    timeoutAutoAssign?: boolean;
    enterArena?: boolean;
    readyForPhase?: boolean;
    ready?: boolean;
    ids?: string[];
    lastEventVersion?: number;
    lastEventId?: string;
    botId?: string;
    t0?: number;
  }): boolean {
    const envelope = {
      action: payload.type === 'ping' ? 'ping' : 'sendAction',
      ...payload,
    };

    if (
      this.ws &&
      this.ws.readyState === WebSocket.OPEN &&
      (this.authenticated || payload.type === 'ping' || payload.type === 'auth')
    ) {
      return this.rawSend(envelope);
    }

    if (payload.type !== 'ping' && this.pendingQueue.length < 24) {
      this.pendingQueue.push(envelope);
      this.ensureConnected();
      const state = this.ws?.readyState;
      if (this.pollingFallbackActive || !this.ws || (state !== WebSocket.OPEN && state !== WebSocket.CONNECTING)) {
        this.sendViaHttpFallback(envelope);
      }
    }
    return false;
  }

  private sendViaHttpFallback(envelope: Record<string, unknown>): void {
    const url = resolveRealtimeActionUrl();
    if (!url) return;
    const token = getActiveSessionToken();
    const initData = getRawTelegramInitData();
    if (!token && !initData) return;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (initData) headers['X-Telegram-Init-Data'] = initData;
    if (token) headers.Authorization = `Bearer ${token}`;

    const body = !initData ? envelope : { ...envelope, initData };
    void fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
      .then(async (res) => {
        if (!res.ok) return;
        this.fallbackHealthy = true;
        const data = (await res.json()) as {
          version?: number;
          events?: WsServerMessage[];
        };
        if (Array.isArray(data.events)) {
          for (const ev of data.events) {
            if (ev && typeof ev.type === 'string') {
              this.handleIncomingMessage(ev);
            }
          }
        }
        if (typeof data.version === 'number' && data.version > this.lastEventVersion) {
          this.lastEventVersion = data.version;
        }
      })
      .catch(() => {
        // Reconnect + conditional polling fallback will reconcile state
      });
  }

  private handleIncomingMessage(parsed: WsServerMessage): void {
    if (typeof parsed.eventVersion === 'number' && Number.isFinite(parsed.eventVersion)) {
      if (parsed.eventVersion > this.lastEventVersion) {
        this.lastEventVersion = parsed.eventVersion;
      }
    }
    if (typeof parsed.eventId === 'string' && parsed.eventId.length > 0) {
      this.lastEventId = parsed.eventId;
    }

    if (
      parsed.balanceConfigSnapshot &&
      typeof parsed.balanceConfigSnapshot === 'object'
    ) {
      this.applyRuntimeConfig(parsed.balanceConfigSnapshot as WsRuntimeTimingConfig);
    }

    if (parsed.type === 'pong') {
      this.clearPongTimeout();
      const nowPerf = performance.now();
      this.lastPongAt = nowPerf;
      this.missedPings = 0;
      const t0 = typeof parsed.t0 === 'number' ? parsed.t0 : 0;
      const rtt = Math.max(0, Math.round(nowPerf - t0));
      this.rttMs = rtt;
      this.stopPollingFallback();

      // Fix 9: Instability 500ms mode triggered only by >=2 consecutive late pongs, reverts after 30s stability
      if (rtt > WS_CLIENT_TIMINGS.LATE_PONG_THRESHOLD_MS) {
        this.latePongStreak += 1;
        this.lastStablePongAt = 0;
        if (this.latePongStreak >= 2 && !this.instabilityMode) {
          this.instabilityMode = true;
          this.instabilityStartedAt = nowPerf;
          if (!this.hiddenPaused) this.startPingLoop();
        }
      } else {
        this.latePongStreak = 0;
        if (this.instabilityMode) {
          if (this.lastStablePongAt === 0) {
            this.lastStablePongAt = nowPerf;
          } else if (
            nowPerf - this.lastStablePongAt >= WS_CLIENT_TIMINGS.INSTABILITY_RECOVERY_MS &&
            nowPerf - this.instabilityStartedAt >= WS_CLIENT_TIMINGS.INSTABILITY_RECOVERY_MS
          ) {
            this.instabilityMode = false;
            this.lastStablePongAt = 0;
            if (!this.hiddenPaused) this.startPingLoop();
          }
        }
      }

      this.updateStatus(this.instabilityMode ? 'high_latency' : 'connected', false);
      this.emitEvent(parsed);
      this.emitEvent({ type: 'latency', ms: rtt });
      return;
    }

    if (parsed.type === 'authenticated' || parsed.type === 'auth_ok') {
      const wasAuthed = this.authenticated;
      this.authenticated = true;
      this.consecutiveReconnectFailures = 0;
      if (typeof parsed.playerId === 'string') {
        this.selfPlayerId = parsed.playerId;
      }
      this.stopPollingFallback();
      this.updateStatus('connected', true);

      if (!wasAuthed) {
        this.rawSend({
          action: 'sendAction',
          type: 'resync',
          ...(this.activeBattleId ? { battleId: this.activeBattleId } : {}),
          lastEventVersion: this.lastEventVersion,
          ...(this.lastEventId ? { lastEventId: this.lastEventId } : {}),
        });

        const queued = this.pendingQueue.splice(0, this.pendingQueue.length);
        for (const q of queued) this.rawSend(q);
      }
    }

    // Fix 22 + Global Rule: Out-of-order WS sequence numbers are ignored; opponent_move UI emits <= 4/sec
    if (parsed.type === 'opponent_move') {
      const oppId = typeof parsed.playerId === 'string' ? parsed.playerId : 'opp';
      const battleKey = `${typeof parsed.battleId === 'string' ? parsed.battleId : 'b'}:${oppId}`;
      const incomingSeq = typeof parsed.seq === 'number' && Number.isFinite(parsed.seq) ? parsed.seq : null;
      if (incomingSeq !== null) {
        const lastSeq = this.lastOpponentSeqByKey.get(battleKey) ?? 0;
        if (incomingSeq <= lastSeq) {
          return; // Ignore stale out-of-order frame
        }
        this.lastOpponentSeqByKey.set(battleKey, incomingSeq);
      }
      this.emitOpponentMoveCoalesced(parsed);
      return;
    }

    this.emitEvent(parsed);
  }

  private emitOpponentMoveCoalesced(event: WsServerMessage): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsed = now - this.lastOppMoveEmitAt;
    if (this.pendingOppMoveTimer === null && elapsed >= WS_CLIENT_TIMINGS.OPPONENT_MOVE_COALESCE_MS) {
      this.lastOppMoveEmitAt = now;
      this.emitEvent(event);
      return;
    }
    this.pendingOppMoveEvent = event;
    if (this.pendingOppMoveTimer === null && typeof window !== 'undefined') {
      const waitMs = Math.max(40, WS_CLIENT_TIMINGS.OPPONENT_MOVE_COALESCE_MS - elapsed);
      this.pendingOppMoveTimer = window.setTimeout(() => {
        this.pendingOppMoveTimer = null;
        const latest = this.pendingOppMoveEvent;
        this.pendingOppMoveEvent = null;
        if (latest) {
          this.lastOppMoveEmitAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
          this.emitEvent(latest);
        }
      }, waitMs);
    } else if (typeof window === 'undefined') {
      this.pendingOppMoveEvent = null;
      this.lastOppMoveEmitAt = now;
      this.emitEvent(event);
    }
  }

  private clearOppMoveTimer(): void {
    if (this.pendingOppMoveTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.pendingOppMoveTimer);
    }
    this.pendingOppMoveTimer = null;
    this.pendingOppMoveEvent = null;
  }

  private rawSend(obj: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  }

  private bindVisibilityHandler(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        // Fix 8 & Fix 23: Stop ping & fallback polling immediately; UI pauses local timers
        this.hiddenPaused = true;
        this.stopPingLoop();
        this.stopPollingTimerOnly();
        this.emitEvent({ type: 'visibility_paused', battleId: this.activeBattleId });
      } else {
        this.hiddenPaused = false;
        if (this.manualClose) return;
        // Fix 23: Emit resync_pending so UI renders loading skeleton over stale HP/timer until snapshot arrives
        if (this.activeBattleId) {
          this.emitEvent({ type: 'resync_pending', battleId: this.activeBattleId });
        }
        if (this.ws && this.ws.readyState === WebSocket.OPEN && this.authenticated) {
          this.startPingLoop();
          this.requestResync();
        } else {
          this.connect();
          this.maybeEngageBattlePolling();
        }
      }
    });
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    if (this.hiddenPaused) return;
    const isLite = detectLitePingMode();
    const baseIntervalMs = isLite ? this.pingIntervalLiteMs : this.pingIntervalNormalMs;
    const intervalMs = this.instabilityMode
      ? Math.min(baseIntervalMs, WS_CLIENT_TIMINGS.PING_INTERVAL_INSTABILITY_MS)
      : baseIntervalMs;
    const timeoutMs = isLite ? this.pongTimeoutLiteMs : this.pongTimeoutNormalMs;

    this.lastPongAt = performance.now();

    const firePing = () => {
      if (this.hiddenPaused || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const nowPerf = performance.now();
      this.rawSend({ action: 'ping', type: 'ping', t0: nowPerf });
      if (nowPerf - this.lastPongAt > timeoutMs) {
        this.missedPings += 1;
        this.latePongStreak += 1;
        this.triggerReconnect('reconnecting');
      }
    };

    firePing();
    this.pingTimer = window.setInterval(firePing, intervalMs);
  }

  private stopPingLoop(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.clearPongTimeout();
  }

  private clearPongTimeout(): void {
    if (this.pongTimeoutTimer !== null) {
      window.clearTimeout(this.pongTimeoutTimer);
      this.pongTimeoutTimer = null;
    }
  }

  /**
   * Fix 8: Fallback 1s GET /battle/:id/snapshot polling ONLY engages when:
   *  1) fallbackPollingEnabled === true
   *  2) player is inside an active battle (activeBattleId !== null — NEVER in matchmaking or idle)
   *  3) WS reconnect has failed >= fallbackPollingThreshold (default 2) consecutive attempts
   * Stops immediately on WS open or visibility hidden.
   */
  private maybeEngageBattlePolling(): void {
    if (typeof window === 'undefined' || this.manualClose || this.hiddenPaused) return;
    if (!this.fallbackPollingEnabled || !this.activeBattleId) return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.authenticated && this.missedPings === 0) {
      this.stopPollingFallback();
      return;
    }
    if (this.consecutiveReconnectFailures < this.fallbackPollingThreshold) return;
    this.beginBattleSnapshotPollingLoop();
  }

  private beginBattleSnapshotPollingLoop(): void {
    if (typeof window === 'undefined' || this.manualClose || this.hiddenPaused || !this.activeBattleId) return;
    this.pollingFallbackActive = true;
    this.updateStatus(this.fallbackHealthy ? 'polling_fallback' : 'reconnecting', true);
    if (this.pollTimer !== null) return;

    const pollOnce = async () => {
      if (this.hiddenPaused || this.manualClose || this.pollInFlight || !this.activeBattleId) {
        if (!this.activeBattleId) this.stopPollingFallback();
        return;
      }
      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.authenticated && this.missedPings === 0) {
        this.stopPollingFallback();
        return;
      }
      const token = getActiveSessionToken();
      const initData = getRawTelegramInitData();
      if (!token && !initData) return;

      const url = resolveBattleSnapshotUrl(this.activeBattleId, !token ? initData || undefined : undefined);
      if (!url) return;

      this.pollInFlight = true;
      try {
        const headers: Record<string, string> = {};
        if (initData) headers['X-Telegram-Init-Data'] = initData;
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch(url, { method: 'GET', headers });
        if (!res.ok) {
          this.fallbackHealthy = false;
          this.updateStatus('reconnecting', false);
          return;
        }
        const data = (await res.json()) as {
          version?: number;
          snapshot?: WsServerMessage;
        };
        this.fallbackHealthy = true;
        if (this.pollingFallbackActive) {
          this.updateStatus('polling_fallback', false);
        }
        if (data.snapshot && typeof data.snapshot.type === 'string') {
          this.handleIncomingMessage(data.snapshot);
        }
        if (typeof data.version === 'number' && data.version > this.lastEventVersion) {
          this.lastEventVersion = data.version;
        }
      } catch {
        this.fallbackHealthy = false;
        this.updateStatus('reconnecting', false);
      } finally {
        this.pollInFlight = false;
      }
    };

    void pollOnce();
    this.pollTimer = window.setInterval(() => {
      void pollOnce();
    }, WS_CLIENT_TIMINGS.POLL_FALLBACK_INTERVAL_MS);
  }

  private stopPollingTimerOnly(): void {
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private stopPollingFallback(): void {
    this.stopPollingTimerOnly();
    this.pollingFallbackActive = false;
    this.fallbackHealthy = false;
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private clearUiTimer(): void {
    if (this.pendingUiNotifyTimer !== null) {
      window.clearTimeout(this.pendingUiNotifyTimer);
      this.pendingUiNotifyTimer = null;
    }
  }

  private triggerReconnect(reasonStatus: WsConnectionStatus): void {
    if (this.manualClose) return;
    this.stopPingLoop();
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      try {
        old.close();
      } catch {
        // ignore
      }
    }
    this.authenticated = false;
    this.consecutiveReconnectFailures += 1;
    this.maybeEngageBattlePolling();
    this.updateStatus(this.fallbackHealthy ? 'polling_fallback' : reasonStatus, true);
    this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    if (this.manualClose || this.hiddenPaused) return;
    const delays = WS_CLIENT_TIMINGS.BACKOFF_DELAYS_MS;
    if (this.retryAttempt >= WS_CLIENT_TIMINGS.MAX_RECONNECT_RETRIES) {
      this.updateStatus(this.pollingFallbackActive && this.fallbackHealthy ? 'polling_fallback' : 'disconnected', true);
      return;
    }
    const delay = delays[Math.min(this.retryAttempt, delays.length - 1)]!;
    this.retryAttempt += 1;
    if (!this.fallbackHealthy) {
      this.updateStatus('reconnecting', true);
    }
    this.clearReconnectTimer();
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private emitEvent(event: WsServerMessage): void {
    const typed = this.eventListeners.get(event.type);
    if (typed) {
      for (const fn of typed) fn(event);
    }
    for (const fn of this.anyListeners) fn(event);
  }

  private updateStatus(next: WsConnectionStatus, immediate: boolean): void {
    const changedStatus = this.status !== next;
    this.status = next;
    const now = Date.now();
    if (immediate || changedStatus || now - this.lastUiNotifyMs >= WS_CLIENT_TIMINGS.UI_THROTTLE_MS) {
      this.clearUiTimer();
      this.lastUiNotifyMs = now;
      const snap = this.getStatusSnapshot();
      for (const fn of this.statusListeners) fn(snap);
      return;
    }
    if (this.pendingUiNotifyTimer === null) {
      const wait = Math.max(40, WS_CLIENT_TIMINGS.UI_THROTTLE_MS - (now - this.lastUiNotifyMs));
      this.pendingUiNotifyTimer = window.setTimeout(() => {
        this.pendingUiNotifyTimer = null;
        this.lastUiNotifyMs = Date.now();
        const snap = this.getStatusSnapshot();
        for (const fn of this.statusListeners) fn(snap);
      }, wait);
    }
  }
}

export const wsClient = new AscendedWsClient();

export function useWsStatus(): WsStatusSnapshot {
  const [snap, setSnap] = useState<WsStatusSnapshot>(() => wsClient.getStatusSnapshot());
  useEffect(() => wsClient.subscribeStatus(setSnap), []);
  return snap;
}
