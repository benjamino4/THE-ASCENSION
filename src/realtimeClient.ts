import { getActiveSessionToken, getApiBaseUrl, getRawTelegramInitData } from './apiClient';
import { detectLitePingMode, resolveWsUrl } from './wsClient';

type Handler = (data: Record<string, unknown>) => void;

export const REALTIME_TIMINGS = {
  PING_NORMAL_MS: 1_000,
  PING_LITE_MS: 1_500,
  PONG_TIMEOUT_NORMAL_MS: 3_000,
  PONG_TIMEOUT_LITE_MS: 4_500,
  RECONNECT_BACKOFF_MS: [300, 600, 1_200, 2_400, 4_800] as const,
  POLL_UNHEALTHY_DELAY_MS: 2_000,
  POLL_INTERVAL_MS: 1_000,
} as const;

/**
 * Final real-time multiplayer WebSocket client matching realtime-multiplayer-spec.
 * 1000ms keepalive (1500ms lite), 3000ms/4500ms pong timeout, 300->4800ms backoff,
 * REST polling fallback after >2s unhealthy, and POST /realtime/action send fallback.
 * Pure JS, zero blur/WebGL/loops on hidden tabs (2GB RAM friendly).
 */
export class RealtimeClient {
  private ws: WebSocket | null = null;
  private initData = '';
  private handlers: Record<string, Handler[]> = {};
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private pollDelayTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private lastPongAt = 0;
  private lastVersion = 0;
  private healthy = false;
  private polling = false;
  private manualClose = false;
  private visibilityBound = false;

  private getWsUrl(): string | null {
    return resolveWsUrl();
  }

  private getHttpBase(): string {
    return getApiBaseUrl().replace(/\/+$/, '');
  }

  connect(initData: string): void {
    if (typeof window === 'undefined') return;
    this.initData = initData || getRawTelegramInitData() || '';
    this.manualClose = false;
    this.open();
    if (!this.visibilityBound && typeof document !== 'undefined') {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (this.manualClose) return;
        if (document.hidden) {
          this.stopPing();
          this.stopPolling();
        } else if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
          this.reconnectAttempts = 0;
          this.open();
        } else {
          this.startPing();
          this.send({ type: 'resync', lastEventVersion: this.lastVersion });
        }
      });
    }
  }

  disconnect(): void {
    this.manualClose = true;
    this.healthy = false;
    this.stopPing();
    this.stopPolling();
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ws = null;
  }

  isHealthy(): boolean {
    return this.healthy;
  }

  getLastVersion(): number {
    return this.lastVersion;
  }

  private open(): void {
    if (this.manualClose) return;
    const wsUrl = this.getWsUrl();
    if (!wsUrl || typeof WebSocket === 'undefined') {
      this.scheduleReconnect();
      return;
    }
    try {
      this.ws?.close();
    } catch {
      // ignore
    }

    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.reconnectAttempts = 0;
      const token = getActiveSessionToken();
      const authPayload: Record<string, unknown> = {
        action: 'sendAction',
        type: 'auth',
        ...(token ? { token } : {}),
        ...(this.initData ? { initData: this.initData } : {}),
      };
      this.rawWsSend(authPayload);
      this.rawWsSend({ action: 'sendAction', type: 'resync', lastEventVersion: this.lastVersion });
      this.emit('resync_needed', {});
      if (typeof document === 'undefined' || !document.hidden) {
        this.startPing();
      }
    };

    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;
      if (msg.type === 'pong') {
        this.lastPongAt = performance.now();
        const t0 = typeof msg.t0 === 'number' ? msg.t0 : this.lastPongAt;
        const rtt = Math.max(0, Math.round(this.lastPongAt - t0));
        this.healthy = true;
        this.stopPolling();
        this.emit('latency', { ms: rtt });
        return;
      }
      if (msg.type === 'auth_ok' || msg.type === 'authenticated') {
        this.healthy = true;
        this.stopPolling();
      }
      const ver = typeof msg.version === 'number' ? msg.version : (typeof msg.eventVersion === 'number' ? msg.eventVersion : null);
      if (ver !== null && Number.isFinite(ver)) {
        this.lastVersion = Math.max(this.lastVersion, ver);
      }
      this.emit(msg.type, msg);
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.stopPing();
      if (!this.manualClose) this.scheduleReconnect();
    };

    ws.onerror = () => {
      if (this.ws !== ws) return;
      if (!this.manualClose) this.scheduleReconnect();
    };
  }

  private rawWsSend(obj: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  }

  private startPing(): void {
    this.stopPing();
    const lite = detectLitePingMode();
    const intervalMs = lite ? REALTIME_TIMINGS.PING_LITE_MS : REALTIME_TIMINGS.PING_NORMAL_MS;
    const timeoutMs = lite ? REALTIME_TIMINGS.PONG_TIMEOUT_LITE_MS : REALTIME_TIMINGS.PONG_TIMEOUT_NORMAL_MS;
    this.lastPongAt = performance.now();

    this.pingTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.rawWsSend({ action: 'ping', type: 'ping', t0: performance.now() });
        if (performance.now() - this.lastPongAt > timeoutMs) {
          this.healthy = false;
          try {
            this.ws.close();
          } catch {
            // ignore
          }
        }
      }
    }, intervalMs);
  }

  private stopPing(): void {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.manualClose || this.reconnectTimer !== null) return;
    this.healthy = false;
    this.schedulePollingAfterUnhealthyDelay();
    const delays = REALTIME_TIMINGS.RECONNECT_BACKOFF_MS;
    const delay = delays[Math.min(this.reconnectAttempts, delays.length - 1)]!;
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manualClose && (typeof document === 'undefined' || !document.hidden)) {
        this.open();
      }
    }, delay);
  }

  private schedulePollingAfterUnhealthyDelay(): void {
    if (this.polling || this.pollDelayTimer !== null || this.manualClose) return;
    this.pollDelayTimer = setTimeout(() => {
      this.pollDelayTimer = null;
      if (!this.healthy && !this.manualClose) {
        this.startPolling();
      }
    }, REALTIME_TIMINGS.POLL_UNHEALTHY_DELAY_MS);
  }

  private startPolling(): void {
    if (this.polling || this.manualClose) return;
    this.polling = true;
    const poll = async () => {
      if (!this.polling || this.manualClose || (typeof document !== 'undefined' && document.hidden)) return;
      try {
        const base = this.getHttpBase();
        const token = getActiveSessionToken();
        const params = new URLSearchParams({ sinceVersion: String(this.lastVersion) });
        const headers: Record<string, string> = {};
        if (this.initData) {
          headers['X-Telegram-Init-Data'] = this.initData;
          params.set('initData', this.initData);
        }
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        const url = `${base}/realtime/events?${params.toString()}`;
        const res = await fetch(url, { method: 'GET', headers });
        if (res.ok) {
          const data = (await res.json()) as {
            version?: number;
            events?: Record<string, unknown>[];
            snapshot?: Record<string, unknown>;
          };
          if (Array.isArray(data.events)) {
            for (const ev of data.events) {
              const ver = typeof ev.version === 'number' ? ev.version : (typeof ev.eventVersion === 'number' ? ev.eventVersion : null);
              if (ver !== null && Number.isFinite(ver)) {
                this.lastVersion = Math.max(this.lastVersion, ver);
              }
              if (typeof ev.type === 'string') {
                this.emit(ev.type, ev);
              }
            }
          }
          if (typeof data.version === 'number' && Number.isFinite(data.version)) {
            this.lastVersion = Math.max(this.lastVersion, data.version);
          }
          if (data.snapshot) {
            this.emit('resync_snapshot', data.snapshot);
          }
        }
      } catch {
        // Retry on next tick
      }
      if (this.polling && !this.manualClose) {
        this.pollTimer = setTimeout(poll, REALTIME_TIMINGS.POLL_INTERVAL_MS);
      }
    };
    void poll();
  }

  private stopPolling(): void {
    this.polling = false;
    if (this.pollDelayTimer !== null) {
      clearTimeout(this.pollDelayTimer);
      this.pollDelayTimer = null;
    }
    if (this.pollTimer !== null) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
  }

  send(obj: Record<string, unknown>): void {
    const envelope = obj.action
      ? obj
      : { action: obj.type === 'ping' ? 'ping' : 'sendAction', ...obj };
    if (this.rawWsSend(envelope)) return;
    if (envelope.type === 'ping') return;
    const base = this.getHttpBase();
    const token = getActiveSessionToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.initData) headers['X-Telegram-Init-Data'] = this.initData;
    if (token) headers.Authorization = `Bearer ${token}`;
    const body = !this.initData ? envelope : { ...envelope, initData: this.initData };
    void fetch(`${base}/realtime/action`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          version?: number;
          events?: Record<string, unknown>[];
        };
        if (Array.isArray(data.events)) {
          for (const ev of data.events) {
            if (typeof ev.type === 'string') this.emit(ev.type, ev);
          }
        }
        if (typeof data.version === 'number') {
          this.lastVersion = Math.max(this.lastVersion, data.version);
        }
      })
      .catch(() => {});
  }

  on(event: string, handler: Handler): () => void {
    const list = (this.handlers[event] = this.handlers[event] || []);
    list.push(handler);
    return () => {
      const idx = list.indexOf(handler);
      if (idx >= 0) list.splice(idx, 1);
    };
  }

  private emit(event: string, data: Record<string, unknown>): void {
    const list = this.handlers[event];
    if (!list) return;
    for (const h of list) h(data);
  }
}

export const realtime = new RealtimeClient();
