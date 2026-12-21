import crypto from 'node:crypto';
import {
  DEFAULT_GAME_CONFIG,
  INITIAL_DECK,
  ROLE_SLOTS,
  activateSkillInDuel,
  applyColiseumOutcome,
  applyFlexCardSwap,
  applyFlexCardTribute,
  applyRequestedFormationSlots,
  appendLedgerEntry,
  botFallbackServerMatchmaking,
  burnMultipleCardsToUpgrade,
  buildAiOpponentPoolForRank,
  buildServerSRankLeaderboard,
  buildWsBattleSnapshotForPlayer,
  cancelServerMatchmaking,
  completeFinalTrial,
  computePlanChecksum,
  computeScenarioRuleModifier,
  createAntiCheatLog,
  createBattleStateFromPlayer,
  createInitialPlayerInDb,
  declarePlayerPairing,
  equipPassiveSkill,
  extractAndEquipShadow,
  getActiveScenarioForPlayer,
  getNativeRoleSlot,
  getPlayerCombinedDeck,
  getPlayerSkillMonarchLevel,
  getRankSkillChoicesForTier,
  getSkillEffectSummary,
  getTelegramBotToken,
  hasSovereignsEchoEquipped,
  hydrateDbDefaults,
  joinServerMatchmaking,
  normalizePalaceSlot,
  persistBattleCardStates,
  pickRankMatchedBot,
  pollServerMatchmaking,
  processWsAction,
  pushPlayerMailboxNotification,
  repairPlayerCardOnServer,
  runAnomalyScan,
  sacrificeDeckCard,
  sanitizeDuelForClient,
  selectMageTargetSlot,
  simulateDeterministicTurn,
  swapBoardSlots,
  syncPlayerFromClientDeckMutation,
  toClientPlayerState,
  toggleDeckCardSlot,
  tryAssignCardToRole,
  unequipPassiveSkill,
  upgradePassiveSkill,
  upsertPlayerLeaderboardEntry,
  validateTelegramInitData,
  verifyBattleCardOwnership,
  verifySessionToken,
  verifySubmittedSlotOwnership,
} from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import { getClientIp, getHeader, jsonResponse, parseEventBody, withErrorBoundary } from '../shared/http.mjs';
import { WsConnectionRepository } from '../shared/wsManager.mjs';

function buildDynamicOpponentPool(db) {
  const active = Object.values(db.global_cards).filter((c) => c.active);
  const hasCustom = active.some((c) => c.created_by !== 'SYSTEM' || c.updated_at !== c.created_at);
  if (!hasCustom || active.length < 6) return undefined;
  const sorted = [...active].sort((a, b) => {
    const aC = a.created_by !== 'SYSTEM' ? 1 : 0;
    const bC = b.created_by !== 'SYSTEM' ? 1 : 0;
    return aC !== bC ? bC - aC : b.updated_at.localeCompare(a.updated_at);
  });
  const picked = [];
  const used = new Set();
  for (const [role, limit] of [['WARRIOR', 2], ['SENTINEL', 2], ['MAGE', 2]]) {
    let count = 0;
    for (const c of sorted) {
      if (count >= limit) break;
      if (!used.has(c.id) && getNativeRoleSlot(c) === role) {
        used.add(c.id);
        picked.push(c);
        count += 1;
      }
    }
  }
  for (const c of sorted) {
    if (picked.length >= 6) break;
    if (!used.has(c.id)) {
      used.add(c.id);
      picked.push(c);
    }
  }
  return picked.length >= 6 ? picked : undefined;
}

async function resolveCallerIdentity(event, store, autoCreate = false, bodyInitData = null) {
  const botToken = getTelegramBotToken();
  const qsInitData = typeof event?.queryStringParameters?.initData === 'string' ? event.queryStringParameters.initData.trim() : null;
  const rawInitData = getHeader(event, 'x-telegram-init-data') || (() => {
    const auth = getHeader(event, 'authorization');
    return auth && auth.startsWith('tma ') ? auth.slice(4).trim() : null;
  })() || (typeof bodyInitData === 'string' && bodyInitData.trim() ? bodyInitData.trim() : null) || qsInitData;
  const authHeader = getHeader(event, 'authorization');
  const bearer = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const ip = getClientIp(event);

  if (rawInitData) {
    if (!botToken) return { ok: false, status: 503, error: 'TELEGRAM_BOT_TOKEN not configured.' };
    const verified = validateTelegramInitData(rawInitData, botToken);
    if (!verified.ok) return { ok: false, status: 401, error: verified.reason };
    if (autoCreate) {
      return store.runTransaction((db) => {
        hydrateDbDefaults(db);
        const existingPid = db.telegramIndex[verified.data.telegramId];
        const player = existingPid
          ? db.players[existingPid]
          : createInitialPlayerInDb(db, {
              telegramId: verified.data.telegramId,
              username: verified.data.username,
              ip,
              deviceFingerprint: 'lambda-battle-engine',
              accountAgeDaysEstimate: verified.data.accountAgeDaysEstimate,
            });
        if (!player) return { ok: false, status: 401, error: 'Player not initialized.' };
        if (player.banned) return { ok: false, status: 403, error: `Account banned: ${player.ban_reason ?? 'Admin enforcement'}` };
        return { ok: true, playerId: player.player_id, telegramId: player.telegram_id };
      });
    }
    return store.readOnly((db) => {
      const pid = db.telegramIndex[verified.data.telegramId];
      const player = pid ? db.players[pid] : null;
      if (!player) return { ok: false, status: 401, error: 'Player not initialized.' };
      if (player.banned) return { ok: false, status: 403, error: `Account banned: ${player.ban_reason ?? 'Admin enforcement'}` };
      return { ok: true, playerId: player.player_id, telegramId: player.telegram_id };
    });
  }

  return store.readOnly((db) => {
    if (bearer) {
      const session = verifySessionToken(bearer);
      if (!session.ok) return { ok: false, status: 401, error: session.reason };
      if (botToken && session.payload.isPreview) {
        return { ok: false, status: 401, error: 'Telegram WebApp initData session required.' };
      }
      const player = db.players[session.payload.sub];
      if (!player) return { ok: false, status: 401, error: 'Account not found.' };
      if (player.banned) return { ok: false, status: 403, error: `Account banned: ${player.ban_reason ?? 'Admin enforcement'}` };
      return { ok: true, playerId: player.player_id, telegramId: player.telegram_id };
    }
    return { ok: false, status: 401, error: 'Missing Telegram initData or Bearer session.' };
  });
}

function applyLedgerSyncedPlayer(db, player, nextState, reason, battleId) {
  const coreDelta = nextState.cores - player.cores;
  const rpDelta = nextState.rp - player.rp;

  player.rank = nextState.rank;
  player.rp = nextState.rp;
  player.peak_rank = nextState.peakRank;
  player.peak_rp = nextState.peakRp;
  player.wins = nextState.wins;
  player.losses = nextState.losses;
  player.streak = nextState.streak;
  player.cores = nextState.cores;
  player.ascension_status = nextState.ascensionStatus;
  player.divine_rank = nextState.godTier;
  player.last_duel_result = nextState.lastDuelResult;
  player.deck_slots = Array.isArray(nextState.deckSlots) ? [...nextState.deckSlots] : [null, null, null, null, null];
  if (Array.isArray(nextState.equippedSkillIds)) player.equipped_skill_ids = [...nextState.equippedSkillIds];
  if (nextState.skillLevels && typeof nextState.skillLevels === 'object') player.skill_levels = { ...nextState.skillLevels };
  if (Array.isArray(nextState.ownedSkillIds)) player.owned_skill_ids = [...nextState.ownedSkillIds];
  if (nextState.skillCooldowns && typeof nextState.skillCooldowns === 'object') player.skill_cooldowns = { ...nextState.skillCooldowns };
  if (nextState.rankSkillChoices && typeof nextState.rankSkillChoices === 'object') player.rank_skill_choices = { ...nextState.rankSkillChoices };
  if (typeof nextState.livingCardArtExpiresAt !== 'undefined') {
    player.living_card_art_expires_at = nextState.livingCardArtExpiresAt;
  }
  player.updated_at = new Date().toISOString();

  syncPlayerFromClientDeckMutation(db, player.player_id, nextState);
  if (coreDelta !== 0) {
    appendLedgerEntry(db, { player_id: player.player_id, delta_type: 'CORES', delta_amount: coreDelta, balance_after: player.cores, reason, battle_id: battleId });
  }
  if (rpDelta !== 0) {
    appendLedgerEntry(db, { player_id: player.player_id, delta_type: 'RP', delta_amount: rpDelta, balance_after: player.rp, reason, battle_id: battleId });
  }
  upsertPlayerLeaderboardEntry(db, player);
}

export function createBattleEngineHandler(store = createLambdaStore(), wsRepo = new WsConnectionRepository()) {
  return withErrorBoundary('battle-engine', async (event) => {
    const rawPath = String(event?.rawPath || event?.path || event?.requestContext?.http?.path || '');
    const httpMethod = String(event?.requestContext?.http?.method || event?.httpMethod || 'POST').toUpperCase();

    // Realtime REST polling fallback: GET /realtime/events
    if (httpMethod === 'GET' || rawPath.endsWith('/realtime/events')) {
      const auth = await resolveCallerIdentity(event, store, false);
      if (!auth.ok) {
        return jsonResponse(auth.status, { error: auth.error });
      }
      const { playerId } = auth;
      const sinceRaw = Number(event?.queryStringParameters?.sinceVersion ?? 0);
      const sinceVersion = Number.isFinite(sinceRaw) ? sinceRaw : 0;
      const reqBattleId = typeof event?.queryStringParameters?.battleId === 'string'
        ? event.queryStringParameters.battleId.trim()
        : '';

      const pollData = await store.readOnly((db) => {
        hydrateDbDefaults(db);
        const version = db.realtime_version ?? 0;
        const events = (db.realtime_events ?? [])
          .filter((ev) => {
            if (ev.version <= sinceVersion) return false;
            if (ev.channel === 'GLOBAL') return true;
            if (ev.channel === 'PERSONAL') return ev.targetPlayerId === playerId;
            if (ev.channel === 'BATTLE') return Boolean(reqBattleId && ev.battleId === reqBattleId);
            return false;
          })
          .slice(-40)
          .map((ev) => ev.event);

        const activeBattle = reqBattleId && db.battles[reqBattleId]?.player_ids.includes(playerId)
          ? db.battles[reqBattleId]
          : Object.values(db.battles).find(
              (b) => b.status !== 'FINISHED' && b.status !== 'CANCELLED' && b.player_ids.includes(playerId),
            );
        const snapshot = activeBattle ? buildWsBattleSnapshotForPlayer(db, activeBattle, playerId, Date.now()) : null;
        return { version, events, snapshot, serverNowMs: Date.now() };
      });
      return jsonResponse(200, pollData);
    }

    const parsed = parseEventBody(event);
    if (!parsed.ok) {
      return jsonResponse(400, { error: parsed.error });
    }
    const body = parsed.data;

    // Realtime REST action fallback: POST /realtime/action
    if (rawPath.endsWith('/realtime/action')) {
      const rawKind = String(body.action ?? '').trim();
      const kind = rawKind && rawKind !== 'sendAction' ? rawKind : String(body.type ?? '').trim();
      if (kind === 'ping') {
        return jsonResponse(200, {
          type: 'pong',
          t0: typeof body.t0 === 'number' ? body.t0 : 0,
          serverTs: Date.now(),
        });
      }
      const auth = await resolveCallerIdentity(event, store, false, body.initData ?? null);
      if (!auth.ok) {
        return jsonResponse(auth.status, { error: auth.error });
      }
      const { playerId } = auth;
      const nowMs = Date.now();
      const { res, version, battleSummary } = await store.runTransaction((db) => {
        const out = processWsAction(db, playerId, body, nowMs);
        const b = out.battleId ? db.battles?.[out.battleId] : null;
        return { res: out, version: db.realtime_version ?? 0, battleSummary: b ? { ...b } : null };
      });
      if (battleSummary && typeof wsRepo.putBattleSummary === 'function') {
        await wsRepo.putBattleSummary(battleSummary, battleSummary.deploy_state?.pvp?.countdown_ends_at ?? nowMs + 30_000, nowMs).catch(() => {});
      }
      const wsEndpoint = process.env.WS_API_ENDPOINT?.trim() || null;
      if (wsEndpoint) {
        for (const env of res.outbound) {
          if (env.targetPlayerId !== playerId) {
            await wsRepo.broadcastToPlayer(env.targetPlayerId, env.event, wsEndpoint).catch(() => {});
          }
        }
      }
      const events = res.outbound
        .filter((env) => env.targetPlayerId === playerId)
        .map((env) => env.event);
      return jsonResponse(res.ok ? 200 : 400, {
        ok: res.ok,
        version,
        events,
        battleId: res.battleId,
        error: res.error,
      });
    }

    const action = String(body.action || (body.battleId && body.slots ? 'end-phase' : 'simulate-unlimited'));

    // 1. Stateless or DB-enriched Combined Vessel Unlimited-Turn Battle Simulation
    if (action === 'simulate-unlimited') {
      const seed = typeof body.seed === 'string' && body.seed.length >= 4 ? body.seed : crypto.randomBytes(12).toString('hex');
      const nonce = typeof body.nonce === 'string' && body.nonce.length >= 4 ? body.nonce : crypto.randomBytes(6).toString('hex');
      const mode = '1v1';
      const maxSafetyTurns = Math.max(1, Math.min(200, Number.isInteger(Number(body.maxSafetyTurns)) ? Number(body.maxSafetyTurns) : 60));

      const simResult = await store.readOnly((db) => {
        const deck = Array.isArray(body.deck) && body.deck.length >= 3 ? body.deck : INITIAL_DECK;
        const activeScenario = body.fromScenario
          ? computeScenarioRuleModifier(getActiveScenarioForPlayer(db, { season_id: db.season_config.season_id, scenario_day: Number(body.scenarioDay ?? 1) }))
          : null;

        let duel = body.initialDuel ?? createBattleStateFromPlayer({
          deck,
          ...(Array.isArray(body.deckSlots) ? { deckSlots: body.deckSlots } : {}),
          shadowMonarchLevel: Number(body.shadowMonarchLevel ?? 1),
          mode,
          playerName: typeof body.playerName === 'string' ? body.playerName : '@Vessel',
          playerRank: typeof body.playerRank === 'string' ? body.playerRank : 'E',
          playerWinStreak: Number(body.playerWinStreak ?? 0),
          isFinalTrial: Boolean(body.isFinalTrial),
          fromScenario: Boolean(body.fromScenario),
          customOpponentPool: buildDynamicOpponentPool(db),
          activeScenario,
          unlimitedTurns: true,
          maxTurns: 999,
          balanceConfig: db.game_config,
        });

        duel = { ...duel, unlimitedTurns: true, maxTurns: 999, phase: duel.phase === 'DUEL_END' ? 'DUEL_END' : 'PLANNING' };

        const turnHistory = [];
        let turnsExecuted = 0;
        while (duel.phase === 'PLANNING' && turnsExecuted < maxSafetyTurns) {
          const turnOut = simulateDeterministicTurn(duel, {
            seed,
            nonce,
            slots: turnsExecuted === 0 ? body.slots : undefined,
            allowAutoFill: true,
            shadowMonarchLevel: Number(body.shadowMonarchLevel ?? 1),
            sovereignsEchoEquipped: Boolean(body.sovereignsEchoEquipped ?? true),
            effectRegistry: db.effect_registry,
            activeScenario,
          });
          if (turnOut.error) {
            return { error: turnOut.error };
          }
          turnsExecuted += 1;
          turnHistory.push({
            turn: turnsExecuted,
            outcomeHash: turnOut.outcomeHash,
            playerHp: turnOut.finalState.playerHp,
            opponentHp: turnOut.finalState.opponentHp,
            clashWinner: turnOut.clashedState.lastClash?.clashWinner ?? null,
            triggeredEffects: turnOut.clashedState.lastClash?.triggeredEffects ?? [],
          });
          duel = turnOut.finalState;
        }

        return {
          unlimitedTurns: true,
          turnsExecuted,
          koReached: duel.playerHp <= 0 || duel.opponentHp <= 0,
          winner: duel.winner,
          playerHp: duel.playerHp,
          opponentHp: duel.opponentHp,
          coresReward: duel.coresReward,
          rpReward: duel.rpReward,
          seed,
          nonce,
          turnHistory,
          finalDuel: sanitizeDuelForClient(duel),
        };
      });

      if (simResult.error) {
        return jsonResponse(400, { error: simResult.error });
      }
      return jsonResponse(200, simResult);
    }

    // Authenticated stateful battle operations
    const auth = await resolveCallerIdentity(event, store, action === 'me');
    if (!auth.ok) {
      return jsonResponse(auth.status, { error: auth.error });
    }
    const { playerId, telegramId } = auth;
    const ip = getClientIp(event);

    if (action === 'me') {
      const data = await store.readOnly((db) => {
        hydrateDbDefaults(db);
        const player = db.players[playerId];
        if (!player) return null;
        const board = buildServerSRankLeaderboard(db, playerId);
        const mailboxUnreadCount = (db.player_mailboxes?.[playerId] ?? []).filter((n) => !n.read).length;
        return {
          player: toClientPlayerState(db, playerId),
          shadowCards: db.shadow_cards[playerId] ?? [],
          ledgerCount: db.ledger.filter((e) => e.player_id === playerId).length,
          leaderboardPosition: board.position,
          flaggedReview: player.flagged_review,
          flagReason: player.flag_reason,
          mailboxUnreadCount,
        };
      });
      if (!data) {
        return jsonResponse(404, { error: 'Player not found.' });
      }
      return jsonResponse(200, data);
    }

    if (action === 'mailbox') {
      const out = await store.readOnly((db) => {
        hydrateDbDefaults(db);
        const notifications = db.player_mailboxes[playerId] ?? [];
        return {
          notifications,
          unreadCount: notifications.filter((n) => !n.read).length,
        };
      });
      return jsonResponse(200, out);
    }

    if (action === 'mailbox-read') {
      const ids = Array.isArray(body.ids) ? new Set(body.ids.map(String)) : null;
      const out = await store.runTransaction((db) => {
        hydrateDbDefaults(db);
        const notifications = db.player_mailboxes[playerId] ?? [];
        for (const n of notifications) {
          if (!ids || ids.has(n.id)) {
            n.read = true;
          }
        }
        return {
          notifications,
          unreadCount: notifications.filter((n) => !n.read).length,
        };
      });
      return jsonResponse(200, out);
    }

    if (action === 'matchmaking-join') {
      const mode = '1v1';
      const fromScenario = Boolean(body.fromScenario);
      const out = await store.runTransaction((db) =>
        joinServerMatchmaking(db, playerId, { mode, fromScenario }),
      );
      return jsonResponse(out.ok ? 200 : out.status, out.ok ? out : { error: out.error });
    }

    if (action === 'matchmaking-poll') {
      const out = await store.runTransaction((db) => pollServerMatchmaking(db, playerId));
      return jsonResponse(out.ok ? 200 : out.status, out.ok ? out : { error: out.error });
    }

    if (action === 'matchmaking-cancel') {
      const out = await store.runTransaction((db) => cancelServerMatchmaking(db, playerId));
      return jsonResponse(200, out);
    }

    if (action === 'matchmaking-bot') {
      const mode = '1v1';
      const fromScenario = Boolean(body.fromScenario);
      const botId = typeof body.botId === 'string' ? body.botId : undefined;
      const out = await store.runTransaction((db) =>
        botFallbackServerMatchmaking(db, playerId, { mode, fromScenario, botId }),
      );
      return jsonResponse(out.ok ? 200 : out.status, out.ok ? out : { error: out.error });
    }

    if (action === 'start') {
      const mode = '1v1';
      const fromScenario = Boolean(body.fromScenario);
      const isFinalTrial = Boolean(body.isFinalTrial);
      const unlimitedTurns = body.unlimitedTurns !== false;
      const requestedBotId = typeof body.botId === 'string' ? body.botId : undefined;
      const requestedOpponent =
        body.opponent && typeof body.opponent === 'object' ? body.opponent : undefined;

      const created = await store.runTransaction((db) => {
        hydrateDbDefaults(db);
        const player = db.players[playerId];
        if (!player) return { status: 404, error: 'Player not found.' };

        const clientPlayer = toClientPlayerState(db, playerId);
        const activeScenarioRecord = fromScenario ? getActiveScenarioForPlayer(db, player) : null;
        const activeScenario = computeScenarioRuleModifier(activeScenarioRecord);
        const matchedBot =
          !isFinalTrial && (requestedBotId || requestedOpponent?.botId)
            ? pickRankMatchedBot(db, clientPlayer.rank, requestedBotId ?? requestedOpponent?.botId)
            : null;
        const customOpponentPool = matchedBot
          ? buildAiOpponentPoolForRank(db, matchedBot.rank, matchedBot.bot_id)
          : buildDynamicOpponentPool(db);

        const duel = createBattleStateFromPlayer({
          deck: getPlayerCombinedDeck(db, playerId),
          deckSlots: clientPlayer.deckSlots,
          shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
          mode,
          playerName: clientPlayer.username,
          playerRank: clientPlayer.rank,
          playerWinStreak: clientPlayer.streak,
          isFinalTrial,
          fromScenario,
          customOpponentPool,
          opponentName: matchedBot?.name ?? requestedOpponent?.name,
          opponentRank: matchedBot?.rank ?? requestedOpponent?.rank,
          opponentRankLabel: matchedBot ? `${matchedBot.rank}-RANK BOT · ${matchedBot.difficulty}` : undefined,
          activeScenario,
          unlimitedTurns,
          maxTurns: unlimitedTurns ? 999 : 4,
          balanceConfig: db.game_config,
          playerLivingArt: Boolean(clientPlayer.livingCardArt),
          opponentLivingArt: false,
        });

        const battleId = `btl-${crypto.randomBytes(8).toString('hex')}`;
        const seed = crypto.randomBytes(16).toString('hex');
        const nonce = crypto.randomBytes(8).toString('hex');
        const nowIso = new Date().toISOString();

        db.battles[battleId] = {
          battle_id: battleId,
          mode,
          seed,
          nonce,
          player_ids: [playerId],
          from_scenario: fromScenario,
          is_final_trial: isFinalTrial,
          balance_config_snapshot: { ...DEFAULT_GAME_CONFIG, ...(db.game_config ?? {}) },
          deploy_state: null,
          resolved_state: null,
          duel_state: duel,
          outcome_hash: null,
          used_outcome_hashes: [],
          status: 'PLANNING',
          created_at: nowIso,
          updated_at: nowIso,
        };

        return { status: 200, battleId, seed, nonce, duel: sanitizeDuelForClient(duel) };
      });

      return jsonResponse(created.status, created.error ? { error: created.error } : created);
    }

    if (action === 'assign') {
      const { battleId, slots } = body;
      if (typeof battleId !== 'string' || !slots || typeof slots !== 'object') {
        return jsonResponse(400, { error: 'battleId and slots object are required.' });
      }
      const normSlots = {};
      for (const [k, v] of Object.entries(slots)) {
        const role = normalizePalaceSlot(k);
        if (role) normSlots[role] = typeof v === 'string' && v.trim() ? v.trim() : null;
      }
      const res = await store.runTransaction((db) => {
        const battle = db.battles[battleId];
        if (!battle || !battle.player_ids.includes(playerId)) return { status: 404, error: 'Battle not found.' };
        const ownCheck = verifySubmittedSlotOwnership(db, playerId, battle.duel_state, normSlots);
        if (!ownCheck.ok) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: telegramId,
              ip,
              device_fingerprint: 'lambda-battle-engine',
              event_type: 'ANTI_CHEAT_UNOWNED_CARD_DEPLOY',
              severity: 'HIGH',
              details: `Rejected ${ownCheck.reason} card '${ownCheck.cardId}' on assign in battle ${battleId}`,
            }),
          );
          return { status: 400, error: ownCheck.error };
        }
        const applied = applyRequestedFormationSlots(battle.duel_state, normSlots);
        if (applied.error) return { status: 400, error: applied.error };
        battle.deploy_state = normSlots;
        battle.duel_state = applied.nextState;
        battle.updated_at = new Date().toISOString();
        return { status: 200, battleId, duel: sanitizeDuelForClient(applied.nextState) };
      });
      return jsonResponse(res.status, res.error ? { error: res.error } : res);
    }

    if (action === 'swap-slot') {
      const { battleId, fromSlot, toSlot, slot, handCardId } = body;
      if (typeof battleId !== 'string') return jsonResponse(400, { error: 'battleId is required.' });
      const res = await store.runTransaction((db) => {
        const battle = db.battles[battleId];
        if (!battle || !battle.player_ids.includes(playerId)) return { status: 404, error: 'Battle not found.' };
        if (battle.status === 'FINISHED' || battle.duel_state.phase !== 'PLANNING') {
          return { status: 409, error: 'Cannot swap slots outside Activation phase.' };
        }
        if (slot && typeof handCardId === 'string' && handCardId.trim()) {
          const normSlot = normalizePalaceSlot(String(slot));
          if (!normSlot) return { status: 400, error: 'Invalid Palace slot.' };
          const ownCheck = verifySubmittedSlotOwnership(db, playerId, battle.duel_state, { [normSlot]: handCardId.trim() });
          if (!ownCheck.ok) return { status: 400, error: ownCheck.error };
          const tried = tryAssignCardToRole(battle.duel_state, handCardId.trim(), normSlot);
          if (!tried.ok) return { status: 400, error: tried.error ?? 'Illegal slot swap.' };
          battle.duel_state = tried.state;
        } else {
          const normA = normalizePalaceSlot(String(fromSlot ?? ''));
          const normB = normalizePalaceSlot(String(toSlot ?? ''));
          if (!normA || !normB) return { status: 400, error: 'Valid fromSlot and toSlot are required.' };
          const swapped = swapBoardSlots(battle.duel_state, normA, normB);
          if (!swapped.ok) return { status: 400, error: swapped.error ?? 'Illegal slot swap.' };
          battle.duel_state = swapped.state;
        }
        battle.deploy_state = {
          WARRIOR: battle.duel_state.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: battle.duel_state.playerSlots.SENTINEL?.id ?? null,
          MAGE: battle.duel_state.playerSlots.MAGE?.id ?? null,
        };
        battle.updated_at = new Date().toISOString();
        return { status: 200, battleId, duel: sanitizeDuelForClient(battle.duel_state) };
      });
      return jsonResponse(res.status, res.error ? { error: res.error } : res);
    }

    if (action === 'declare-pairing') {
      const { battleId, pairing, frontTargets } = body;
      if (typeof battleId !== 'string') return jsonResponse(400, { error: 'battleId is required.' });
      const rawP = String(pairing ?? 'ALIGNED').trim().toUpperCase();
      if (rawP !== 'ALIGNED' && rawP !== 'SWAPPED' && rawP !== 'SINGLE_LEFT' && rawP !== 'SINGLE_RIGHT') {
        return jsonResponse(400, { error: 'Invalid pairing declaration.' });
      }
      const res = await store.runTransaction((db) => {
        const battle = db.battles[battleId];
        if (!battle || !battle.player_ids.includes(playerId)) return { status: 404, error: 'Battle not found.' };
        const normTargets = {};
        if (frontTargets && typeof frontTargets === 'object') {
          for (const [k, v] of Object.entries(frontTargets)) {
            const nk = normalizePalaceSlot(k);
            const nv = normalizePalaceSlot(String(v ?? ''));
            if ((nk === 'WARRIOR' || nk === 'SENTINEL') && (nv === 'WARRIOR' || nv === 'SENTINEL')) normTargets[nk] = nv;
          }
        }
        battle.duel_state = declarePlayerPairing(
          {
            ...battle.duel_state,
            ...(Object.keys(normTargets).length > 0 ? { playerFrontTargets: normTargets } : {}),
          },
          rawP,
        );
        battle.updated_at = new Date().toISOString();
        return { status: 200, battleId, duel: sanitizeDuelForClient(battle.duel_state) };
      });
      return jsonResponse(res.status, res.error ? { error: res.error } : res);
    }

    if (action === 'select-mage-target') {
      const { battleId, target } = body;
      if (typeof battleId !== 'string') return jsonResponse(400, { error: 'battleId is required.' });
      const rawT = String(target ?? 'ALL').trim().toUpperCase();
      const normTarget =
        rawT === 'FRONT_LEFT' || rawT === 'WARRIOR' || rawT === 'LEFT'
          ? 'FRONT_LEFT'
          : rawT === 'FRONT_RIGHT' || rawT === 'SENTINEL' || rawT === 'RIGHT'
            ? 'FRONT_RIGHT'
            : 'ALL';
      const res = await store.runTransaction((db) => {
        const battle = db.battles[battleId];
        if (!battle || !battle.player_ids.includes(playerId)) return { status: 404, error: 'Battle not found.' };
        battle.duel_state = selectMageTargetSlot(battle.duel_state, normTarget);
        battle.updated_at = new Date().toISOString();
        return { status: 200, battleId, duel: sanitizeDuelForClient(battle.duel_state) };
      });
      return jsonResponse(res.status, res.error ? { error: res.error } : res);
    }

    if (action === 'flex-swap') {
      const { battleId, op, reserveCardId, handCardId } = body;
      if (typeof battleId !== 'string' || typeof reserveCardId !== 'string' || !reserveCardId) {
        return jsonResponse(400, { error: 'battleId and reserveCardId are required.' });
      }
      const flexOp = op === 'tribute' ? 'tribute' : 'swap';
      const res = await store.runTransaction((db) => {
        const battle = db.battles[battleId];
        if (!battle || !battle.player_ids.includes(playerId)) return { status: 404, error: 'Battle not found.' };
        if (battle.status === 'FINISHED' || battle.duel_state.phase !== 'PLANNING') {
          return { status: 409, error: 'Battle is not in PLANNING phase.' };
        }
        const ownReserve = verifyBattleCardOwnership(db, playerId, battle.duel_state, reserveCardId);
        if (!ownReserve.ok) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: telegramId,
              ip,
              device_fingerprint: 'lambda-battle-engine',
              event_type: 'ANTI_CHEAT_UNOWNED_CARD_DEPLOY',
              severity: 'HIGH',
              details: `Rejected ${ownReserve.reason} flex card '${ownReserve.cardId}' in battle ${battleId}`,
            }),
          );
          return { status: 400, error: ownReserve.error };
        }
        if (typeof handCardId === 'string' && handCardId) {
          const ownHand = verifyBattleCardOwnership(db, playerId, battle.duel_state, handCardId);
          if (!ownHand.ok) return { status: 400, error: ownHand.error };
        }
        const applied =
          flexOp === 'tribute'
            ? applyFlexCardTribute(battle.duel_state, { reserveCardId })
            : applyFlexCardSwap(battle.duel_state, { reserveCardId, handCardId: handCardId ?? null });
        if (applied.error) return { status: 400, error: applied.error };
        battle.duel_state = applied.nextState;
        battle.deploy_state = {
          WARRIOR: applied.nextState.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: applied.nextState.playerSlots.SENTINEL?.id ?? null,
          MAGE: applied.nextState.playerSlots.MAGE?.id ?? null,
        };
        battle.updated_at = new Date().toISOString();
        return { status: 200, battleId, duel: sanitizeDuelForClient(applied.nextState) };
      });
      return jsonResponse(res.status, res.error ? { error: res.error } : res);
    }

    if (action === 'end-phase') {
      const { battleId, slots, pairing, mageTarget, frontTargets, timeoutAutoAssign, clientChecksum } = body;
      if (typeof battleId !== 'string') {
        return jsonResponse(400, { error: 'battleId is required.' });
      }
      const normSlots = slots && typeof slots === 'object'
        ? (() => {
            const out = {};
            for (const [k, v] of Object.entries(slots)) {
              const role = normalizePalaceSlot(k);
              if (role) out[role] = typeof v === 'string' && v.trim() ? v.trim() : null;
            }
            return out;
          })()
        : undefined;
      const rawP = typeof pairing === 'string' ? pairing.trim().toUpperCase() : undefined;
      const cleanPairing =
        rawP === 'ALIGNED' || rawP === 'SWAPPED' || rawP === 'SINGLE_LEFT' || rawP === 'SINGLE_RIGHT' ? rawP : undefined;
      const rawMT = typeof mageTarget === 'string' ? mageTarget.trim().toUpperCase() : undefined;
      const cleanMageTarget =
        rawMT === 'FRONT_LEFT' || rawMT === 'FRONT_RIGHT' || rawMT === 'ALL' ? rawMT : undefined;
      const cleanFrontTargets = {};
      if (frontTargets && typeof frontTargets === 'object') {
        for (const [k, v] of Object.entries(frontTargets)) {
          const nk = normalizePalaceSlot(k);
          const nv = normalizePalaceSlot(String(v ?? ''));
          if ((nk === 'WARRIOR' || nk === 'SENTINEL') && (nv === 'WARRIOR' || nv === 'SENTINEL')) {
            cleanFrontTargets[nk] = nv;
          }
        }
      }

      const res = await store.runTransaction((db) => {
        const player = db.players[playerId];
        const battle = db.battles[battleId];
        if (!player || !battle || !battle.player_ids.includes(playerId)) {
          return { status: 404, error: 'Battle not found.' };
        }
        if (battle.status === 'FINISHED' || battle.duel_state.phase !== 'PLANNING') {
          return { status: 409, error: 'Battle phase is already locked or finished.' };
        }
        const ownCheck = verifySubmittedSlotOwnership(db, playerId, battle.duel_state, normSlots);
        if (!ownCheck.ok) {
          db.anticheat_logs.push(
            createAntiCheatLog({
              player_id: playerId,
              telegram_id: telegramId,
              ip,
              device_fingerprint: 'lambda-battle-engine',
              event_type: 'ANTI_CHEAT_UNOWNED_CARD_DEPLOY',
              severity: 'HIGH',
              details: `Rejected ${ownCheck.reason} card '${ownCheck.cardId}' on end-phase in battle ${battleId}`,
            }),
          );
          return { status: 400, error: ownCheck.error };
        }
        if (typeof clientChecksum === 'string' && clientChecksum.length > 0 && !timeoutAutoAssign) {
          const slotsForCheck = normSlots ?? {
            WARRIOR: battle.duel_state.playerSlots.WARRIOR?.id ?? null,
            SENTINEL: battle.duel_state.playerSlots.SENTINEL?.id ?? null,
            MAGE: battle.duel_state.playerSlots.MAGE?.id ?? null,
          };
          const expected = computePlanChecksum({
            battleId,
            turn: battle.duel_state.turn,
            slots: slotsForCheck,
            playerHp: battle.duel_state.playerHp,
            opponentHp: battle.duel_state.opponentHp,
            seed: battle.seed,
            nonce: battle.nonce,
          });
          if (clientChecksum !== expected) {
            db.anticheat_logs.push(
              createAntiCheatLog({
                player_id: playerId,
                telegram_id: telegramId,
                ip,
                device_fingerprint: 'lambda-battle-engine',
                event_type: 'ANTI_CHEAT_CHECKSUM_MISMATCH',
                severity: 'HIGH',
                details: `Checksum mismatch on battle ${battleId}`,
              }),
            );
            return { status: 409, error: 'Client state checksum mismatch rejected.' };
          }
        }

        const clientPlayer = toClientPlayerState(db, playerId);
        const existingShadows = (db.shadow_cards[playerId] ?? []).map((s) => s.original_card_id);
        const activeScenarioRecord = battle.from_scenario ? getActiveScenarioForPlayer(db, player) : null;
        const activeScenario = computeScenarioRuleModifier(activeScenarioRecord);

        const sim = simulateDeterministicTurn(battle.duel_state, {
          seed: battle.seed,
          nonce: battle.nonce,
          slots: normSlots,
          pairing: cleanPairing,
          mageTarget: cleanMageTarget,
          frontTargets: Object.keys(cleanFrontTargets).length > 0 ? cleanFrontTargets : undefined,
          allowAutoFill: Boolean(timeoutAutoAssign),
          shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
          sovereignsEchoEquipped: hasSovereignsEchoEquipped(clientPlayer),
          existingShadowSourceIds: existingShadows,
          effectRegistry: db.effect_registry,
          activeScenario,
        });
        if (sim.error) return { status: 400, error: sim.error };

        if (!Array.isArray(battle.used_outcome_hashes)) {
          battle.used_outcome_hashes = [];
        }
        battle.used_outcome_hashes.push(sim.outcomeHash);
        battle.resolved_state = sim.clashedState;
        battle.duel_state = sim.finalState;
        battle.outcome_hash = sim.outcomeHash;
        battle.updated_at = new Date().toISOString();

        if (sim.finalState.phase === 'DUEL_END') {
          battle.status = 'FINISHED';
          const won = sim.finalState.winner === 'PLAYER';
          const isDraw = sim.finalState.winner === 'DRAW';
          let nextPlayerState = battle.is_final_trial
            ? completeFinalTrial(clientPlayer, won)
            : applyColiseumOutcome(clientPlayer, {
                won,
                isDraw,
                coresDelta: sim.finalState.coresReward + sim.finalState.mvpBonusCores,
                rpDelta: sim.finalState.rpReward,
                opponentRank: sim.finalState.opponentRank,
                mode: sim.finalState.mode,
                fromScenario: battle.from_scenario,
              });
          if (won && sim.finalState.extractedShadow) {
            nextPlayerState = extractAndEquipShadow(nextPlayerState, sim.finalState.extractedShadow);
          }
          applyLedgerSyncedPlayer(db, player, nextPlayerState, `LAMBDA_BATTLE_${battle.mode}_END`, battleId);
          persistBattleCardStates(db, playerId, sim.finalState, battleId);
          const anomalies = runAnomalyScan({ player, cards: db.cards_inventory[playerId] ?? [], ledger: db.ledger, ip });
          if (anomalies.length > 0) db.anticheat_logs.push(...anomalies);
        }

        return {
          status: 200,
          battleId,
          outcomeHash: sim.outcomeHash,
          clashedDuel: sanitizeDuelForClient(sim.clashedState),
          nextDuel: sanitizeDuelForClient(sim.finalState),
          player: toClientPlayerState(db, playerId),
        };
      });
      return jsonResponse(res.status, res.error ? { error: res.error } : res);
    }

    if (action === 'repair-card') {
      const cardId = typeof body.cardId === 'string' ? body.cardId.trim() : '';
      if (!cardId) {
        return jsonResponse(400, { error: 'cardId is required.' });
      }
      const out = await store.runTransaction((db) =>
        repairPlayerCardOnServer(db, playerId, cardId),
      );
      if (!out.ok) {
        return jsonResponse(out.status, { error: out.error });
      }
      return jsonResponse(200, { cost: out.cost, restoredHp: out.restoredHp, player: out.player });
    }

    if (action === 'skills-catalog') {
      const skills = await store.readOnly((db) => {
        hydrateDbDefaults(db);
        return Object.values(db.skill_registry ?? {}).filter((s) => s.active !== false);
      });
      return jsonResponse(200, { skills });
    }

    if (action === 'skills-equip') {
      const skillId = typeof body.skillId === 'string' ? body.skillId.trim() : '';
      if (!skillId) return jsonResponse(400, { error: 'skillId is required.' });
      const op = body.op === 'unequip' || body.op === 'upgrade' ? body.op : 'equip';
      const replaceSlotIdx =
        typeof body.replaceSlotIdx === 'number' && Number.isInteger(body.replaceSlotIdx)
          ? body.replaceSlotIdx
          : undefined;
      const out = await store.runTransaction((db) => {
        hydrateDbDefaults(db);
        const player = db.players[playerId];
        if (!player) return { status: 404, error: 'Player not found.' };
        const clientPlayer = toClientPlayerState(db, playerId);

        if (op === 'unequip') {
          const resUnequip = unequipPassiveSkill(clientPlayer, skillId);
          if (!resUnequip.removed) return { status: 400, error: resUnequip.message };
          applyLedgerSyncedPlayer(db, player, resUnequip.nextState, `SKILL_UNEQUIP:${skillId}`);
          return { status: 200, action: 'unequipped', message: resUnequip.message, player: toClientPlayerState(db, playerId) };
        }
        if (op === 'upgrade') {
          const resUpgrade = upgradePassiveSkill(clientPlayer, skillId);
          if (!resUpgrade.upgraded) return { status: 400, error: resUpgrade.error ?? 'Upgrade failed.' };
          applyLedgerSyncedPlayer(db, player, resUpgrade.nextState, `SKILL_UPGRADE:${skillId}`);
          return {
            status: 200,
            action: 'upgraded',
            newLevel: resUpgrade.newLevel,
            cost: resUpgrade.cost,
            message: `Upgraded to Tier ${resUpgrade.newLevel}`,
            player: toClientPlayerState(db, playerId),
          };
        }
        const resEquip = equipPassiveSkill(clientPlayer, skillId, replaceSlotIdx);
        if (resEquip.action === 'invalid') return { status: 400, error: resEquip.message };
        if (resEquip.action === 'slots_full' || resEquip.action === 'already_equipped') {
          return { status: 200, action: resEquip.action, slotIndex: resEquip.slotIndex, message: resEquip.message, player: clientPlayer };
        }
        applyLedgerSyncedPlayer(db, player, resEquip.nextState, `SKILL_EQUIP:${skillId}`);
        return {
          status: 200,
          action: resEquip.action,
          slotIndex: resEquip.slotIndex,
          message: resEquip.message,
          player: toClientPlayerState(db, playerId),
        };
      });
      return jsonResponse(out.status, out.error ? { error: out.error } : out);
    }

    if (action === 'activate-skill') {
      const skillId = typeof body.skillId === 'string' ? body.skillId.trim() : '';
      if (!skillId) return jsonResponse(400, { error: 'skillId is required.' });
      const out = await store.runTransaction((db) => {
        hydrateDbDefaults(db);
        const player = db.players[playerId];
        if (!player) return { status: 404, error: 'Player not found.' };
        const skill = db.skill_registry?.[skillId];
        if (!skill || skill.active === false) {
          return { status: 404, error: `Skill '${skillId}' not found or inactive.` };
        }
        const ownedSet = new Set(player.owned_skill_ids ?? []);
        const equippedSet = new Set(player.equipped_skill_ids ?? []);
        if (!ownedSet.has(skillId) && !equippedSet.has(skillId)) {
          return { status: 403, error: `Skill '${skill.name}' is not owned or equipped.` };
        }
        const battle = typeof body.battleId === 'string' ? db.battles[body.battleId] : undefined;
        if (battle && !battle.player_ids.includes(playerId)) {
          return { status: 403, error: 'Not authorized for this battle.' };
        }
        const targetDuel = battle ? battle.duel_state : body.duel;
        if (!targetDuel || typeof targetDuel !== 'object' || !targetDuel.playerSlots) {
          return { status: 400, error: 'Active duel state required.' };
        }
        const nowMs = Date.now();
        const act = activateSkillInDuel(targetDuel, {
          skill,
          friendlyCardIds: Array.isArray(body.friendlyCardIds) ? body.friendlyCardIds.map(String) : undefined,
          playerSlotRole: ROLE_SLOTS.includes(body.playerSlotRole) ? body.playerSlotRole : undefined,
          enemySlotRole: ROLE_SLOTS.includes(body.enemySlotRole) ? body.enemySlotRole : undefined,
          enemyCardId: typeof body.enemyCardId === 'string' ? body.enemyCardId : undefined,
          nerfStat: body.nerfStat === 'ATK' || body.nerfStat === 'DEF' || body.nerfStat === 'HP' ? body.nerfStat : undefined,
          cooldownReadyAtMs: player.skill_cooldowns?.[skillId],
          nowMs,
        });
        if (!act.ok || !act.activation) {
          return { status: 400, error: act.error ?? 'Skill activation rejected.' };
        }
        if (battle) {
          battle.duel_state = act.nextDuel;
          battle.updated_at = new Date().toISOString();
        }
        const cooldownStartedSec = act.activation.cooldownStartedSec ?? 0;
        const cooldownUntilMs =
          act.cooldownUntilMs ?? (cooldownStartedSec > 0 ? nowMs + cooldownStartedSec * 1000 : null);
        if (cooldownUntilMs !== null) {
          player.skill_cooldowns = { ...(player.skill_cooldowns ?? {}), [skillId]: cooldownUntilMs };
        }
        player.updated_at = new Date().toISOString();
        return {
          status: 200,
          ok: true,
          activation: act.activation,
          duel: battle ? sanitizeDuelForClient(act.nextDuel) : act.nextDuel,
          player: toClientPlayerState(db, playerId),
          cooldownUntilMs,
          cooldownStartedSec,
        };
      });
      return jsonResponse(out.status, out.error ? { error: out.error } : out);
    }

    if (action === 'pick-rank-skill') {
      const rank = String(body.rank ?? '').toUpperCase();
      const skillId = typeof body.skillId === 'string' ? body.skillId.trim() : '';
      if (!skillId) return jsonResponse(400, { error: 'skillId is required.' });
      const out = await store.runTransaction((db) => {
        hydrateDbDefaults(db);
        const player = db.players[playerId];
        if (!player) return { status: 404, error: 'Player not found.' };
        if (player.rank_skill_choices?.[rank]) {
          return { status: 409, error: `Rank ${rank} skill already permanently selected.` };
        }
        const catalog = Object.values(db.skill_registry ?? {}).filter((s) => s.active !== false);
        const chosen = getRankSkillChoicesForTier(catalog, rank).find((s) => s.skill_id === skillId);
        if (!chosen) return { status: 400, error: `Invalid Rank ${rank} skill choice.` };
        player.rank_skill_choices = { ...(player.rank_skill_choices ?? {}), [rank]: chosen.skill_id };
        const owned = new Set(player.owned_skill_ids ?? []);
        owned.add(chosen.skill_id);
        player.owned_skill_ids = Array.from(owned);
        player.skill_levels[chosen.skill_id] = player.skill_levels[chosen.skill_id] ?? 1;
        player.updated_at = new Date().toISOString();
        return { status: 200, rank, skillId: chosen.skill_id, player: toClientPlayerState(db, playerId) };
      });
      return jsonResponse(out.status, out.error ? { error: out.error } : out);
    }

    if (action === 'claim-skill-reward') {
      const skillId = typeof body.skillId === 'string' ? body.skillId.trim() : '';
      const sourceId = typeof body.sourceId === 'string' ? body.sourceId.trim().slice(0, 64) : 'quest-reward';
      if (!skillId) return jsonResponse(400, { error: 'skillId is required.' });
      const out = await store.runTransaction((db) => {
        hydrateDbDefaults(db);
        const player = db.players[playerId];
        if (!player) return { status: 404, error: 'Player not found.' };
        const skill = db.skill_registry?.[skillId];
        if (!skill || skill.active === false) return { status: 404, error: `Skill '${skillId}' not found.` };
        if (skill.type !== 'SPECIAL') return { status: 400, error: 'Only SPECIAL skills can be claimed.' };
        const owned = new Set(player.owned_skill_ids ?? []);
        const alreadyOwned = owned.has(skill.skill_id);
        if (!alreadyOwned) {
          owned.add(skill.skill_id);
          player.owned_skill_ids = Array.from(owned);
          player.skill_levels[skill.skill_id] = player.skill_levels[skill.skill_id] ?? 1;
          player.updated_at = new Date().toISOString();
          pushPlayerMailboxNotification(db, player.player_id, {
            category: 'GIFT',
            title: 'Special Skill Unlocked',
            message: `${skill.name} — ${getSkillEffectSummary(skill)}`,
            details: `Reward Source: ${sourceId}`,
          });
        }
        return { status: 200, skillId: skill.skill_id, alreadyOwned, player: toClientPlayerState(db, playerId) };
      });
      return jsonResponse(out.status, out.error ? { error: out.error } : out);
    }

    if (action === 'deck-slot') {
      const rawOp = body.op ?? body.slotAction;
      const slotAction = rawOp === 'sacrifice' ? 'sacrifice' : 'toggle';
      const cardId = typeof body.cardId === 'string' ? body.cardId.trim() : '';
      if (!cardId) return jsonResponse(400, { error: 'cardId is required.' });
      const preferredSlotIdx =
        typeof body.preferredSlotIdx === 'number' && Number.isInteger(body.preferredSlotIdx)
          ? body.preferredSlotIdx
          : undefined;
      const out = await store.runTransaction((db) => {
        hydrateDbDefaults(db);
        const player = db.players[playerId];
        if (!player) return { status: 404, error: 'Player not found.' };
        const clientPlayer = toClientPlayerState(db, playerId);
        if (slotAction === 'sacrifice') {
          const sac = sacrificeDeckCard(clientPlayer, cardId);
          if (!sac.sacrificed) return { status: 400, error: 'Cannot sacrifice selected card.' };
          const srcId = sac.sacrificed.sourceCardId ?? sac.sacrificed.id;
          if (srcId && db.global_cards?.[srcId]) {
            const gc = db.global_cards[srcId];
            gc.existingCount = Math.max(0, (gc.existingCount ?? gc.mintedCount ?? 1) - 1);
            gc.updated_at = new Date().toISOString();
          }
          const coreDelta = sac.nextState.cores - player.cores;
          player.cores = sac.nextState.cores;
          syncPlayerFromClientDeckMutation(db, playerId, sac.nextState);
          if (coreDelta !== 0) {
            appendLedgerEntry(db, {
              player_id: playerId,
              delta_type: 'CORES',
              delta_amount: coreDelta,
              balance_after: player.cores,
              reason: `CARD_SACRIFICE:${cardId}`,
            });
          }
          return {
            status: 200,
            action: 'sacrificed',
            coresGained: sac.coresGained,
            sacrificedName: sac.sacrificed.name,
            player: toClientPlayerState(db, playerId),
          };
        }
        const toggled = toggleDeckCardSlot(clientPlayer, cardId, preferredSlotIdx);
        if (toggled.action === 'blocked') {
          return { status: 400, error: toggled.message };
        }
        syncPlayerFromClientDeckMutation(db, playerId, toggled.nextState);
        return {
          status: 200,
          action: toggled.action,
          slotIndex: toggled.slotIndex,
          message: toggled.message,
          player: toClientPlayerState(db, playerId),
        };
      });
      return jsonResponse(out.status, out.error ? { error: out.error } : out);
    }

    if (action === 'burn-cards') {
      const targetCardId = typeof body.targetCardId === 'string' ? body.targetCardId.trim() : '';
      const rawIds = Array.isArray(body.fodderCardIds)
        ? body.fodderCardIds
        : typeof body.fodderCardId === 'string'
          ? [body.fodderCardId]
          : [];
      const uniqueFodderIds = Array.from(
        new Set(rawIds.filter((id) => typeof id === 'string' && id.trim().length > 0).map((id) => id.trim())),
      );
      if (!targetCardId || uniqueFodderIds.length === 0) {
        return jsonResponse(400, { error: 'Valid targetCardId and fodderCardIds are required.' });
      }
      if (uniqueFodderIds.includes(targetCardId)) {
        return jsonResponse(400, { error: 'Cannot burn a card into itself.' });
      }
      const out = await store.runTransaction((db) => {
        hydrateDbDefaults(db);
        const player = db.players[playerId];
        if (!player) return { status: 404, error: 'Player not found.' };
        const clientPlayer = toClientPlayerState(db, playerId);
        const ownedIds = new Set(clientPlayer.deck.map((c) => c.id));
        if (!ownedIds.has(targetCardId)) {
          return { status: 404, error: 'Target card not owned by player.' };
        }
        const missingFuel = uniqueFodderIds.find((id) => !ownedIds.has(id));
        if (missingFuel) {
          return { status: 404, error: `Fuel card ${missingFuel} not found in inventory.` };
        }
        const multiRes = burnMultipleCardsToUpgrade(clientPlayer, targetCardId, uniqueFodderIds);
        if (multiRes.error || multiRes.burnedCards.length === 0 || !multiRes.updatedCard) {
          return { status: 400, error: multiRes.error ?? 'Card burn rejected.' };
        }
        syncPlayerFromClientDeckMutation(db, playerId, multiRes.nextState);
        const burnedSet = new Set(multiRes.burnedCards.map((bc) => bc.id));
        const burnedRecords = (db.cards_inventory[playerId] ?? []).filter((r) => burnedSet.has(r.card_id));
        for (const rec of burnedRecords) {
          const srcId = rec.source_card_id;
          if (srcId && db.global_cards?.[srcId]) {
            const gc = db.global_cards[srcId];
            gc.existingCount = Math.max(0, (gc.existingCount ?? gc.mintedCount ?? 1) - 1);
          }
        }
        db.cards_inventory[playerId] = (db.cards_inventory[playerId] ?? []).filter(
          (r) => !burnedSet.has(r.card_id),
        );
        db.shadow_cards[playerId] = (db.shadow_cards[playerId] ?? []).filter(
          (s) => !burnedSet.has(s.monochrome_copy_data.id),
        );
        if (!Array.isArray(player.deck_slots)) player.deck_slots = [null, null, null, null, null];
        player.deck_slots = player.deck_slots.map((id) => (id && burnedSet.has(id) ? null : id));
        const invTarget = (db.cards_inventory[playerId] ?? []).find((r) => r.card_id === targetCardId);
        if (invTarget) {
          if (!Array.isArray(invTarget.burned_from)) invTarget.burned_from = [];
          const existingBurned = new Set(invTarget.burned_from);
          for (const bc of multiRes.burnedCards) {
            if (!existingBurned.has(bc.id)) {
              existingBurned.add(bc.id);
              invTarget.burned_from.push(bc.id);
            }
          }
        }
        appendLedgerEntry(db, {
          player_id: playerId,
          delta_type: 'CORES',
          delta_amount: 0,
          balance_after: player.cores,
          reason: `CARD_BURN:${targetCardId}:${Array.from(burnedSet).join(',')}`.slice(0, 120),
        });
        return {
          status: 200,
          burnedCard: multiRes.burnedCards[0],
          burnedCards: multiRes.burnedCards,
          updatedCard: multiRes.updatedCard,
          gainAtk: multiRes.gainAtk,
          gainDef: multiRes.gainDef,
          gainHp: multiRes.gainHp,
          player: toClientPlayerState(db, playerId),
        };
      });
      return jsonResponse(out.status, out.error ? { error: out.error } : out);
    }

    return jsonResponse(400, { error: `Unknown battle-engine action '${action}'.` });
  });
}

export const handler = createBattleEngineHandler();
