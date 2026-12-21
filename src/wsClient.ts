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
  lastEventVersion: number;
}

type EventListener = (event: WsServerMessage) => void;
type StatusListener = (snapshot: WsStatusSnapshot) => void;

export const WS_CLIENT_TIMINGS = {
  PING_INTERVAL_NORMAL_MS: 100,
  PING_INTERVAL_LITE_MS: 500,
  PONG_TIMEOUT_NORMAL_MS: 500,
  PONG_TIMEOUT_LITE_MS: 1_500,
  POLL_FALLBACK_INTERVAL_MS: 1_000,
  POLL_UNHEALTHY_DELAY_MS: 2_000,
  BACKOFF_DELAYS_MS: [300, 600, 1_200, 2_400, 4_800] as const,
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

function resolveRealtimeEventsUrl(
  sinceVersion: number,
  battleId: string | null,
  initDataFallback?: string,
): string | null {
  if (typeof window === 'undefined') return null;
  const base = getApiBaseUrl();
  const params = new URLSearchParams({ sinceVersion: String(Math.max(0, sinceVersion)) });
  if (battleId) params.set('battleId', battleId);
  if (initDataFallback) params.set('initData', initDataFallback);
  if (base) {
    return `${base.replace(/\/+$/, '')}/realtime/events?${params.toString()}`;
  }
  return `/realtime/events?${params.toString()}`;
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
  private manualClose = false;
  private activeBattleId: string | null = null;
  private pendingQueue: Record<string, unknown>[] = [];
  private pingTimer: number | null = null;
  private pongTimeoutTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private pollTimer: number | null = null;
  private pollDelayTimer: number | null = null;
  private pollingFallbackActive = false;
  private fallbackHealthy = false;
  private pollInFlight = false;
  private lastPongAt = 0;
  private missedPings = 0;
  private lastEventVersion = 0;
  private lastEventId: string | null = null;
  private visibilityBound = false;
  private hiddenPaused = false;
  private lastUiNotifyMs = 0;
  private pendingUiNotifyTimer: number | null = null;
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
      lastEventVersion: this.lastEventVersion,
    };
  }

  getSelfPlayerId(): string | null {
    return this.selfPlayerId;
  }

  getLastEventVersion(): number {
    return this.lastEventVersion;
  }

  setActiveBattleId(battleId: string | null): void {
    this.activeBattleId = battleId;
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
      // External API Gateway $connect accepts open connections and authenticates on the first auth frame;
      // local dev /ws accepts either query params or the first auth frame.
      const query = !hasExternalWs && !initData && token
        ? `${sep}token=${encodeURIComponent(token)}`
        : '';
      ws = new WebSocket(`${url}${query}`);
    } catch {
      this.startPollingFallback();
      this.scheduleReconnect();
      return;
    }

    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      const wasReconnect = this.retryAttempt > 0 || this.pollingFallbackActive;
      this.retryAttempt = 0;
      this.missedPings = 0;
      this.authenticated = false;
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
        if (!this.hiddenPaused) {
          this.startPollingFallback();
          this.scheduleReconnect();
        }
      } else {
        this.stopPollingFallback();
        this.updateStatus('disconnected', true);
      }
    };

    ws.onerror = () => {
      // onclose drives backoff + fallback cleanly
    };
  }

  /**
   * Re-authenticates an existing open socket after REST login provides a fresh token/initData.
   */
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
    this.authenticated = false;
    this.retryAttempt = 0;
    this.missedPings = 0;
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
      // Also push immediately via REST action fallback only when WS is not connecting/open or fallback is already active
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
        // Reconnect + polling fallback will reconcile state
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

    if (parsed.type === 'pong') {
      this.clearPongTimeout();
      this.lastPongAt = performance.now();
      this.missedPings = 0;
      const t0 = typeof parsed.t0 === 'number' ? parsed.t0 : 0;
      const rtt = Math.max(0, Math.round(this.lastPongAt - t0));
      this.rttMs = rtt;
      this.stopPollingFallback();
      this.updateStatus('connected', false);
      this.emitEvent(parsed);
      this.emitEvent({ type: 'latency', ms: rtt });
      return;
    }

    if (parsed.type === 'authenticated' || parsed.type === 'auth_ok') {
      const wasAuthed = this.authenticated;
      this.authenticated = true;
      if (typeof parsed.playerId === 'string') {
        this.selfPlayerId = parsed.playerId;
      }
      this.stopPollingFallback();
      this.updateStatus('connected', true);

      if (!wasAuthed) {
        // Always send resync on reconnect/auth so personal/global/battle state is fully synced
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

    this.emitEvent(parsed);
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
        this.hiddenPaused = true;
        this.stopPingLoop();
        this.stopPollingTimerOnly();
      } else {
        this.hiddenPaused = false;
        if (this.manualClose) return;
        if (this.ws && this.ws.readyState === WebSocket.OPEN && this.authenticated) {
          this.startPingLoop();
          this.requestResync();
        } else {
          this.connect();
          if (this.pollingFallbackActive) {
            this.startPollingFallback();
          }
        }
      }
    });
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    if (this.hiddenPaused) return;
    const isLite = detectLitePingMode();
    const intervalMs = isLite
      ? WS_CLIENT_TIMINGS.PING_INTERVAL_LITE_MS
      : WS_CLIENT_TIMINGS.PING_INTERVAL_NORMAL_MS;
    const timeoutMs = isLite
      ? WS_CLIENT_TIMINGS.PONG_TIMEOUT_LITE_MS
      : WS_CLIENT_TIMINGS.PONG_TIMEOUT_NORMAL_MS;

    this.lastPongAt = performance.now();

    const firePing = () => {
      if (this.hiddenPaused || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const nowPerf = performance.now();
      this.rawSend({ action: 'ping', type: 'ping', t0: nowPerf });
      if (nowPerf - this.lastPongAt > timeoutMs) {
        this.missedPings += 1;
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

  private startPollingFallback(): void {
    if (typeof window === 'undefined' || this.manualClose) return;
    if (this.pollingFallbackActive || this.pollDelayTimer !== null) return;
    this.updateStatus('reconnecting', true);

    // Wait >2s unhealthy before engaging REST polling fallback
    this.pollDelayTimer = window.setTimeout(() => {
      this.pollDelayTimer = null;
      if (this.manualClose || this.hiddenPaused) return;
      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.authenticated && this.missedPings === 0) {
        return;
      }
      this.beginPollingLoop();
    }, WS_CLIENT_TIMINGS.POLL_UNHEALTHY_DELAY_MS);
  }

  private beginPollingLoop(): void {
    if (typeof window === 'undefined' || this.manualClose) return;
    this.pollingFallbackActive = true;
    this.updateStatus(this.fallbackHealthy ? 'polling_fallback' : 'reconnecting', true);
    if (this.hiddenPaused || this.pollTimer !== null) return;

    const pollOnce = async () => {
      if (this.hiddenPaused || this.manualClose || this.pollInFlight) return;
      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.authenticated && this.missedPings === 0) {
        this.stopPollingFallback();
        return;
      }
      const token = getActiveSessionToken();
      const initData = getRawTelegramInitData();
      if (!token && !initData) return;

      const url = resolveRealtimeEventsUrl(
        this.lastEventVersion,
        this.activeBattleId,
        initData || undefined,
      );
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
          events?: WsServerMessage[];
          snapshot?: WsServerMessage;
        };
        this.fallbackHealthy = true;
        if (this.pollingFallbackActive) {
          this.updateStatus('polling_fallback', false);
        }
        if (Array.isArray(data.events)) {
          for (const ev of data.events) {
            if (ev && typeof ev.type === 'string') {
              this.handleIncomingMessage(ev);
            }
          }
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
    if (this.pollDelayTimer !== null) {
      window.clearTimeout(this.pollDelayTimer);
      this.pollDelayTimer = null;
    }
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
    this.startPollingFallback();
    this.updateStatus(this.fallbackHealthy ? 'polling_fallback' : reasonStatus, true);
    this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    if (this.manualClose || this.hiddenPaused) return;
    const delays = WS_CLIENT_TIMINGS.BACKOFF_DELAYS_MS;
    const delay = delays[Math.min(this.retryAttempt, delays.length - 1)]!;
    this.retryAttempt = Math.min(this.retryAttempt + 1, 99);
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
