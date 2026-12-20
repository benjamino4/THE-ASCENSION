import { useEffect, useState } from 'react';
import { getActiveSessionToken, getRawTelegramInitData } from './apiClient';
import type { RoleSlot } from './arenaEngine';

export type WsConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'high_latency'
  | 'disconnected';

export interface WsServerMessage {
  type: string;
  [key: string]: unknown;
}

export interface WsStatusSnapshot {
  status: WsConnectionStatus;
  rttMs: number | null;
  retryAttempt: number;
  authenticated: boolean;
}

type EventListener = (event: WsServerMessage) => void;
type StatusListener = (snapshot: WsStatusSnapshot) => void;

const PING_INTERVAL_MS = 3_000;
const PONG_TIMEOUT_MS = 5_000;
const HIGH_LATENCY_RTT_MS = 600;
const UI_THROTTLE_MS = 1_000;
const BACKOFF_DELAYS_MS = [1_000, 2_000, 4_000, 4_000, 4_000];
const MAX_RETRIES = 5;

export function resolveWsUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const envUrl = (import.meta.env?.VITE_WS_URL as string | undefined)?.trim();
  if (envUrl && (envUrl.startsWith('wss://') || envUrl.startsWith('ws://'))) {
    return envUrl;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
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
    };
  }

  getSelfPlayerId(): string | null {
    return this.selfPlayerId;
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

  connect(): void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const url = resolveWsUrl();
    if (!url) return;

    this.manualClose = false;
    this.clearReconnectTimer();
    this.updateStatus(this.retryAttempt > 0 ? 'reconnecting' : 'connecting', true);

    let ws: WebSocket;
    try {
      const token = getActiveSessionToken();
      const initData = getRawTelegramInitData();
      const sep = url.includes('?') ? '&' : '?';
      const query = token
        ? `${sep}token=${encodeURIComponent(token)}`
        : initData
          ? `${sep}initData=${encodeURIComponent(initData)}`
          : '';
      ws = new WebSocket(`${url}${query}`);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.retryAttempt = 0;
      this.authenticated = false;
      this.updateStatus('connected', true);

      const token = getActiveSessionToken();
      const initData = getRawTelegramInitData();
      if (token || initData) {
        this.rawSend({
          action: 'auth',
          type: 'auth',
          ...(token ? { token } : {}),
          ...(initData ? { initData } : {}),
          ...(this.activeBattleId ? { battleId: this.activeBattleId } : {}),
        });
      }

      this.startPingLoop();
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

      if (parsed.type === 'pong') {
        this.clearPongTimeout();
        const t0 = typeof parsed.t0 === 'number' ? parsed.t0 : 0;
        const rtt = Math.max(0, Math.round(performance.now() - t0));
        this.rttMs = rtt;
        if (rtt > HIGH_LATENCY_RTT_MS) {
          this.updateStatus('high_latency', true);
          this.triggerReconnect('high_latency');
        } else {
          this.updateStatus('connected', false);
        }
        this.emitEvent(parsed);
        return;
      }

      if (parsed.type === 'authenticated') {
        this.authenticated = true;
        if (typeof parsed.playerId === 'string') {
          this.selfPlayerId = parsed.playerId;
        }
        this.updateStatus('connected', true);
        // Flush any queued messages once authenticated
        const queued = this.pendingQueue.splice(0, this.pendingQueue.length);
        for (const q of queued) this.rawSend(q);
        // Auto-request snapshot when reconnecting into an active battle
        if (this.activeBattleId) {
          this.rawSend({
            action: 'sendAction',
            type: 'join_battle',
            battleId: this.activeBattleId,
          });
        }
      }

      this.emitEvent(parsed);
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.authenticated = false;
      this.stopPingLoop();
      if (!this.manualClose) {
        this.scheduleReconnect();
      } else {
        this.updateStatus('disconnected', true);
      }
    };

    ws.onerror = () => {
      // onclose handles backoff reconnect cleanly
    };
  }

  disconnect(): void {
    this.manualClose = true;
    this.stopPingLoop();
    this.clearReconnectTimer();
    this.clearUiTimer();
    this.authenticated = false;
    this.retryAttempt = 0;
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
    slots?: Partial<Record<RoleSlot, string | null>>;
    slot?: RoleSlot;
    fromSlot?: RoleSlot;
    toSlot?: RoleSlot;
    reserveCardId?: string;
    handCardId?: string | null;
    skillId?: string;
    target?: string | null;
    friendlyCardIds?: string[];
    playerSlotRole?: RoleSlot;
    enemySlotRole?: RoleSlot;
    enemyCardId?: string;
    nerfStat?: string;
    timeoutAutoAssign?: boolean;
    enterArena?: boolean;
    readyForPhase?: boolean;
    botId?: string;
    t0?: number;
  }): boolean {
    const envelope = {
      action: payload.type === 'ping' ? 'ping' : 'sendAction',
      ...payload,
    };

    if (this.ws && this.ws.readyState === WebSocket.OPEN && (this.authenticated || payload.type === 'ping')) {
      return this.rawSend(envelope);
    }

    if (payload.type !== 'ping' && this.pendingQueue.length < 16) {
      this.pendingQueue.push(envelope);
      this.connect();
    }
    return false;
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

  private startPingLoop(): void {
    this.stopPingLoop();
    const firePing = () => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const t0 = performance.now();
      this.rawSend({ action: 'ping', type: 'ping', t0 });
      this.clearPongTimeout();
      this.pongTimeoutTimer = window.setTimeout(() => {
        this.updateStatus('high_latency', true);
        this.triggerReconnect('high_latency');
      }, PONG_TIMEOUT_MS);
    };
    firePing();
    this.pingTimer = window.setInterval(firePing, PING_INTERVAL_MS);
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
    this.updateStatus(reasonStatus, true);
    this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    if (this.manualClose) return;
    if (this.retryAttempt >= MAX_RETRIES) {
      this.updateStatus('disconnected', true);
      return;
    }
    const delay = BACKOFF_DELAYS_MS[Math.min(this.retryAttempt, BACKOFF_DELAYS_MS.length - 1)]!;
    this.retryAttempt += 1;
    if (this.status !== 'high_latency') {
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
    if (immediate || changedStatus || now - this.lastUiNotifyMs >= UI_THROTTLE_MS) {
      this.clearUiTimer();
      this.lastUiNotifyMs = now;
      const snap = this.getStatusSnapshot();
      for (const fn of this.statusListeners) fn(snap);
      return;
    }
    if (this.pendingUiNotifyTimer === null) {
      const wait = Math.max(50, UI_THROTTLE_MS - (now - this.lastUiNotifyMs));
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
