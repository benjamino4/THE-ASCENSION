import crypto from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import {
  getTelegramBotToken,
  validateTelegramInitData,
  verifySessionToken,
} from './auth.ts';
import {
  createInitialPlayerInDb,
  hydrateDbDefaults,
  subscribeRealtimeEvents,
  type ServerStore,
} from './store.ts';
import {
  WS_CONSTANTS,
  handleWsDisconnectForPlayer,
  handleWsReconnectForPlayer,
  handleWsReconnectRetryCheck,
  handleWsTurnTimeout,
  processWsAction,
  type WsClientMessage,
  type WsOutboundEnvelope,
  type WsOutgoingEvent,
  type WsReconnectRetrySchedule,
  type WsTurnTimerSchedule,
} from './wsCore.ts';

interface LiveConnectionMeta {
  connectionId: string;
  playerId: string | null;
  telegramId: string | null;
  username: string | null;
  connectedAt: number;
  lastPingAt: number;
}

export interface AttachedWsServer {
  wss: WebSocketServer;
  broadcastToPlayer: (playerId: string, event: WsOutgoingEvent) => number;
  broadcastToAll: (event: WsOutgoingEvent) => number;
  close: () => void;
}

function safeSend(ws: WebSocket, payload: WsOutgoingEvent): boolean {
  if (ws.readyState !== WebSocket.OPEN) return false;
  try {
    ws.send(JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function attachWsServer(
  httpServer: HttpServer,
  store: ServerStore,
  options?: { path?: string },
): AttachedWsServer {
  const wsPath = options?.path ?? '/ws';
  const wss = new WebSocketServer({
    server: httpServer,
    path: wsPath,
    maxPayload: 64 * 1024,
  });

  const conns = new Map<WebSocket, LiveConnectionMeta>();
  const playerSockets = new Map<string, Set<WebSocket>>();
  const botFallbackTimers = new Map<string, NodeJS.Timeout>();
  const turnTimers = new Map<string, NodeJS.Timeout>();
  const reconnectRetryTimers = new Map<string, NodeJS.Timeout>();
  // Fix 22: Coalesce opponent_move broadcasts per (targetPlayerId, battleId) to max 4/sec (250ms cadence / 200ms batch window)
  const oppMoveState = new Map<
    string,
    { lastSentAt: number; timer: NodeJS.Timeout | null; pending: { playerId: string; event: WsOutgoingEvent } | null }
  >();
  const OPPONENT_MOVE_WINDOW_MS = 220;

  const broadcastToPlayer = (playerId: string, event: WsOutgoingEvent): number => {
    const sockets = playerSockets.get(playerId);
    if (!sockets || sockets.size === 0) return 0;
    let sent = 0;
    for (const sock of sockets) {
      if (safeSend(sock, event)) sent += 1;
    }
    return sent;
  };

  const broadcastOpponentMoveCoalesced = (targetPlayerId: string, event: WsOutgoingEvent): void => {
    const battleId = typeof event.battleId === 'string' ? event.battleId : 'global';
    const key = `${targetPlayerId}:${battleId}`;
    const now = Date.now();
    const entry = oppMoveState.get(key) ?? { lastSentAt: 0, timer: null, pending: null };
    const elapsed = now - entry.lastSentAt;

    if (!entry.timer && elapsed >= OPPONENT_MOVE_WINDOW_MS) {
      entry.lastSentAt = now;
      oppMoveState.set(key, entry);
      broadcastToPlayer(targetPlayerId, event);
      return;
    }

    const prevPending = entry.pending?.event;
    const prevSeq = typeof prevPending?.seq === 'number' ? prevPending.seq : -1;
    const nextSeq = typeof event.seq === 'number' ? event.seq : 0;
    if (!prevPending || nextSeq >= prevSeq) {
      entry.pending = {
        playerId: targetPlayerId,
        event: {
          ...event,
          coalesced: Boolean(prevPending),
        },
      };
    }

    if (!entry.timer) {
      const waitMs = Math.max(40, OPPONENT_MOVE_WINDOW_MS - elapsed);
      entry.timer = setTimeout(() => {
        const cur = oppMoveState.get(key);
        if (!cur) return;
        cur.timer = null;
        const payload = cur.pending;
        cur.pending = null;
        if (payload) {
          cur.lastSentAt = Date.now();
          broadcastToPlayer(payload.playerId, payload.event);
        }
      }, waitMs);
      entry.timer.unref?.();
    }
    oppMoveState.set(key, entry);
  };

  const broadcastToAll = (event: WsOutgoingEvent): number => {
    let sent = 0;
    for (const [sock, meta] of conns.entries()) {
      if (meta.playerId && safeSend(sock, event)) {
        sent += 1;
      }
    }
    return sent;
  };

  const dispatchOutbound = (envelopes: WsOutboundEnvelope[]) => {
    for (const env of envelopes) {
      if (env.event.type === 'opponent_move') {
        broadcastOpponentMoveCoalesced(env.targetPlayerId, env.event);
      } else {
        broadcastToPlayer(env.targetPlayerId, env.event);
      }
    }
  };

  // Relay transactional realtime events (GLOBAL live feeds, admin broadcasts, PERSONAL mailbox_push/player_updated)
  const unsubscribeRealtime = subscribeRealtimeEvents((rec) => {
    const evt = rec.event as unknown as WsOutgoingEvent;
    if (!evt || typeof evt.type !== 'string') return;
    if (rec.channel === 'GLOBAL') {
      broadcastToAll(evt);
    } else if (rec.channel === 'PERSONAL' && rec.targetPlayerId) {
      broadcastToPlayer(rec.targetPlayerId, evt);
    }
  });

  const clearTurnTimer = (battleId: string) => {
    const existing = turnTimers.get(battleId);
    if (existing) {
      clearTimeout(existing);
      turnTimers.delete(battleId);
    }
  };

  const clearReconnectRetryTimer = (battleId: string) => {
    const existing = reconnectRetryTimers.get(battleId);
    if (existing) {
      clearTimeout(existing);
      reconnectRetryTimers.delete(battleId);
    }
  };

  const scheduleReconnectRetry = (sched: WsReconnectRetrySchedule) => {
    clearReconnectRetryTimer(sched.battleId);
    const timer = setTimeout(() => {
      reconnectRetryTimers.delete(sched.battleId);
      void store
        .runTransaction((db) =>
          handleWsReconnectRetryCheck(
            db,
            sched.battleId,
            sched.disconnectedPlayerId,
            sched.attempt,
            Date.now(),
          ),
        )
        .then((res) => {
          if (res.clearTurnTimerBattleId) clearTurnTimer(res.clearTurnTimerBattleId);
          if (res.cancelReconnectRetryBattleId) clearReconnectRetryTimer(res.cancelReconnectRetryBattleId);
          dispatchOutbound(res.outbound);
          if (res.scheduleReconnectRetry) {
            scheduleReconnectRetry(res.scheduleReconnectRetry);
          }
        })
        .catch(() => {});
    }, Math.max(250, sched.delayMs));
    timer.unref?.();
    reconnectRetryTimers.set(sched.battleId, timer);
  };

  const scheduleTurnTimer = (sched: WsTurnTimerSchedule) => {
    clearTurnTimer(sched.battleId);
    const delayMs = Math.max(50, sched.deadlineMs - Date.now());
    const timer = setTimeout(() => {
      turnTimers.delete(sched.battleId);
      void store
        .runTransaction((db) =>
          handleWsTurnTimeout(db, sched.battleId, sched.stage, sched.phaseNumber, Date.now()),
        )
        .then((res) => {
          if (res.clearTurnTimerBattleId) clearTurnTimer(res.clearTurnTimerBattleId);
          dispatchOutbound(res.outbound);
          if (res.scheduleTurnTimer) {
            scheduleTurnTimer(res.scheduleTurnTimer);
          }
        })
        .catch(() => {});
    }, delayMs);
    timer.unref?.();
    turnTimers.set(sched.battleId, timer);
  };

  const clearFallbackTimer = (playerId: string) => {
    const existing = botFallbackTimers.get(playerId);
    if (existing) {
      clearTimeout(existing);
      botFallbackTimers.delete(playerId);
    }
  };

  const scheduleFallbackTimer = (playerId: string, delayMs: number, fromScenario: boolean) => {
    clearFallbackTimer(playerId);
    const timer = setTimeout(() => {
      botFallbackTimers.delete(playerId);
      void store
        .runTransaction((db) =>
          processWsAction(db, playerId, { action: 'bot_fallback', fromScenario }, Date.now()),
        )
        .then((res) => {
          dispatchOutbound(res.outbound);
        })
        .catch(() => {});
    }, Math.max(250, delayMs));
    timer.unref?.();
    botFallbackTimers.set(playerId, timer);
  };

  const authenticateConnection = async (
    ws: WebSocket,
    meta: LiveConnectionMeta,
    creds: { token?: string; initData?: string },
  ): Promise<boolean> => {
    const token = typeof creds.token === 'string' ? creds.token.trim() : '';
    const initData = typeof creds.initData === 'string' ? creds.initData.trim() : '';

    if (token) {
      const verified = verifySessionToken(token);
      if (verified.ok) {
        const playerInfo = await store.readOnly((db) => {
          hydrateDbDefaults(db);
          const rec = db.players[verified.payload.sub];
          return rec && !rec.banned ? rec : null;
        });
        if (!playerInfo) {
          safeSend(ws, { type: 'error', code: 'UNAUTHORIZED', message: 'Invalid or banned session.' });
          return false;
        }
        registerAuthedSocket(ws, meta, playerInfo.player_id, playerInfo.telegram_id, playerInfo.username);
        return true;
      }
    }

    if (initData) {
      const botToken = getTelegramBotToken();
      if (botToken) {
        const check = validateTelegramInitData(initData, botToken);
        if (check.ok) {
          const playerInfo = await store.runTransaction((db) => {
            hydrateDbDefaults(db);
            return createInitialPlayerInDb(db, {
              telegramId: check.data.telegramId,
              username: check.data.username,
              avatarUrl: check.data.photoUrl ?? null,
              ip: 'ws',
              deviceFingerprint: 'ws-telegram',
              accountAgeDaysEstimate: check.data.accountAgeDaysEstimate,
            });
          });
          if (playerInfo.banned) {
            safeSend(ws, { type: 'error', code: 'BANNED', message: 'Account is banned.' });
            return false;
          }
          registerAuthedSocket(ws, meta, playerInfo.player_id, playerInfo.telegram_id, playerInfo.username);
          return true;
        }
      }
    }

    safeSend(ws, { type: 'error', code: 'AUTH_REQUIRED', message: 'Valid session token or Telegram initData required.' });
    return false;
  };

  const registerAuthedSocket = (
    ws: WebSocket,
    meta: LiveConnectionMeta,
    playerId: string,
    telegramId: string,
    username: string,
  ) => {
    if (meta.playerId && meta.playerId !== playerId) {
      const oldSet = playerSockets.get(meta.playerId);
      oldSet?.delete(ws);
      if (oldSet && oldSet.size === 0) playerSockets.delete(meta.playerId);
    }
    meta.playerId = playerId;
    meta.telegramId = telegramId;
    meta.username = username;
    let set = playerSockets.get(playerId);
    if (!set) {
      set = new Set();
      playerSockets.set(playerId, set);
    }
    set.add(ws);
    safeSend(ws, {
      type: 'authenticated',
      ok: true,
      connectionId: meta.connectionId,
      playerId,
      telegramId,
      username,
      serverNowMs: Date.now(),
      disconnectGraceMs: WS_CONSTANTS.DISCONNECT_GRACE_MS,
      maxReconnectRetries: WS_CONSTANTS.MAX_RECONNECT_RETRIES,
    });
    safeSend(ws, {
      type: 'auth_ok',
      connectionId: meta.connectionId,
      playerId,
      telegramId,
      username,
      serverNowMs: Date.now(),
    });
    // Check if player has an active battle to push reconnect snapshot & resume paused timers
    void store
      .runTransaction((db) => handleWsReconnectForPlayer(db, playerId, undefined, Date.now()))
      .then((res) => {
        for (const bid of res.cancelReconnectRetryBattleIds) {
          clearReconnectRetryTimer(bid);
        }
        if (res.outbound.length > 0) dispatchOutbound(res.outbound);
        if (res.scheduleTurnTimer) {
          scheduleTurnTimer(res.scheduleTurnTimer);
        }
      })
      .catch(() => {});
  };

  wss.on('connection', (ws, req) => {
    const meta: LiveConnectionMeta = {
      connectionId: `conn-${crypto.randomBytes(6).toString('hex')}`,
      playerId: null,
      telegramId: null,
      username: null,
      connectedAt: Date.now(),
      lastPingAt: Date.now(),
    };
    conns.set(ws, meta);

    try {
      const url = new URL(req.url ?? '/ws', 'http://localhost');
      const qToken = url.searchParams.get('token') ?? undefined;
      const qInitData = url.searchParams.get('initData') ?? undefined;
      if (qToken || qInitData) {
        void authenticateConnection(ws, meta, { token: qToken, initData: qInitData });
      }
    } catch {
      // Wait for auth message
    }

    ws.on('message', (rawBuf) => {
      let parsed: WsClientMessage;
      try {
        parsed = JSON.parse(String(rawBuf)) as WsClientMessage;
      } catch {
        safeSend(ws, { type: 'error', code: 'BAD_JSON', message: 'Invalid JSON frame.' });
        return;
      }
      if (!parsed || typeof parsed !== 'object') {
        safeSend(ws, { type: 'error', code: 'BAD_FRAME', message: 'Message must be a JSON object.' });
        return;
      }

      const rawKind = String(parsed.action ?? '').trim();
      const kind = rawKind && rawKind !== 'sendAction' ? rawKind : String(parsed.type ?? '').trim();

      // Zero-DB-write, zero-logging fast-path ping/pong
      if (kind === 'ping') {
        meta.lastPingAt = Date.now();
        safeSend(ws, {
          type: 'pong',
          t0: typeof parsed.t0 === 'number' ? parsed.t0 : 0,
          serverTs: meta.lastPingAt,
        });
        return;
      }

      if (kind === 'auth') {
        void authenticateConnection(ws, meta, { token: parsed.token, initData: parsed.initData });
        return;
      }

      if (!meta.playerId) {
        safeSend(ws, { type: 'error', code: 'UNAUTHENTICATED', message: 'Authenticate before sending actions.' });
        return;
      }

      const playerId = meta.playerId;
      void store
        .runTransaction((db) => processWsAction(db, playerId, parsed, Date.now()))
        .then((res) => {
          if (res.cancelBotFallbackPlayerIds) {
            for (const pid of res.cancelBotFallbackPlayerIds) clearFallbackTimer(pid);
          }
          if (res.clearTurnTimerBattleId) {
            clearTurnTimer(res.clearTurnTimerBattleId);
          }
          if (res.cancelReconnectRetryBattleId) {
            clearReconnectRetryTimer(res.cancelReconnectRetryBattleId);
          }
          dispatchOutbound(res.outbound);
          if (res.scheduleBotFallback) {
            scheduleFallbackTimer(
              res.scheduleBotFallback.playerId,
              res.scheduleBotFallback.delayMs,
              res.scheduleBotFallback.fromScenario,
            );
          }
          if (res.scheduleTurnTimer) {
            scheduleTurnTimer(res.scheduleTurnTimer);
          }
          if (res.scheduleReconnectRetry) {
            scheduleReconnectRetry(res.scheduleReconnectRetry);
          }
        })
        .catch((err) => {
          safeSend(ws, {
            type: 'error',
            code: 'SERVER_ERROR',
            message: err instanceof Error ? err.message : 'Unable to process action.',
          });
        });
    });

    ws.on('close', () => {
      conns.delete(ws);
      const pid = meta.playerId;
      if (!pid) return;
      const set = playerSockets.get(pid);
      set?.delete(ws);
      if (set && set.size > 0) return;
      playerSockets.delete(pid);
      clearFallbackTimer(pid);
      void store
        .runTransaction((db) => handleWsDisconnectForPlayer(db, pid, Date.now()))
        .then((res) => {
          for (const bid of res.clearTurnTimerBattleIds) {
            clearTurnTimer(bid);
          }
          if (res.outbound.length > 0) dispatchOutbound(res.outbound);
          for (const sched of res.scheduleReconnectRetries) {
            scheduleReconnectRetry(sched);
          }
        })
        .catch(() => {});
    });

    ws.on('error', () => {
      // Handled by close listener
    });
  });

  const close = () => {
    unsubscribeRealtime();
    for (const entry of oppMoveState.values()) {
      if (entry.timer) clearTimeout(entry.timer);
    }
    oppMoveState.clear();
    for (const t of botFallbackTimers.values()) clearTimeout(t);
    botFallbackTimers.clear();
    for (const t of turnTimers.values()) clearTimeout(t);
    turnTimers.clear();
    for (const t of reconnectRetryTimers.values()) clearTimeout(t);
    reconnectRetryTimers.clear();
    for (const ws of conns.keys()) {
      try {
        ws.close();
      } catch {
        // ignore
      }
    }
    conns.clear();
    playerSockets.clear();
    wss.close();
  };

  return { wss, broadcastToPlayer, broadcastToAll, close };
}
