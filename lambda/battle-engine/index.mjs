import crypto from 'node:crypto';
import {
  INITIAL_DECK,
  ROLE_SLOTS,
  applyColiseumOutcome,
  applyRequestedFormationSlots,
  appendLedgerEntry,
  botFallbackServerMatchmaking,
  buildAiOpponentPoolForRank,
  buildServerSRankLeaderboard,
  cancelServerMatchmaking,
  completeFinalTrial,
  computePlanChecksum,
  computeScenarioRuleModifier,
  createAntiCheatLog,
  createBattleStateFromPlayer,
  createInitialPlayerInDb,
  extractAndEquipShadow,
  getActiveScenarioForPlayer,
  getNativeRoleSlot,
  getPlayerCombinedDeck,
  getPlayerSkillMonarchLevel,
  getTelegramBotToken,
  hasSovereignsEchoEquipped,
  hydrateDbDefaults,
  joinServerMatchmaking,
  persistBattleCardStates,
  pickRankMatchedBot,
  pollServerMatchmaking,
  repairPlayerCardOnServer,
  runAnomalyScan,
  sanitizeDuelForClient,
  simulateDeterministicTurn,
  syncPlayerFromClientDeckMutation,
  toClientPlayerState,
  upsertPlayerLeaderboardEntry,
  validateTelegramInitData,
  verifySessionToken,
} from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import { getClientIp, getHeader, jsonResponse, parseEventBody } from '../shared/http.mjs';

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

async function resolveCallerIdentity(event, store, autoCreate = false) {
  const botToken = getTelegramBotToken();
  const rawInitData = getHeader(event, 'x-telegram-init-data') || (() => {
    const auth = getHeader(event, 'authorization');
    return auth && auth.startsWith('tma ') ? auth.slice(4).trim() : null;
  })();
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
  const insightDelta = nextState.insight - player.insight;

  player.rank = nextState.rank;
  player.rp = nextState.rp;
  player.peak_rank = nextState.peakRank;
  player.peak_rp = nextState.peakRp;
  player.wins = nextState.wins;
  player.losses = nextState.losses;
  player.streak = nextState.streak;
  player.cores = nextState.cores;
  player.insight = nextState.insight;
  player.max_insight = nextState.maxInsight;
  player.ascension_status = nextState.ascensionStatus;
  player.divine_rank = nextState.godTier;
  player.last_duel_result = nextState.lastDuelResult;
  player.deck_slots = [...nextState.deckSlots];
  player.updated_at = new Date().toISOString();

  syncPlayerFromClientDeckMutation(db, player.player_id, nextState);
  if (coreDelta !== 0) {
    appendLedgerEntry(db, { player_id: player.player_id, delta_type: 'CORES', delta_amount: coreDelta, balance_after: player.cores, reason, battle_id: battleId });
  }
  if (rpDelta !== 0) {
    appendLedgerEntry(db, { player_id: player.player_id, delta_type: 'RP', delta_amount: rpDelta, balance_after: player.rp, reason, battle_id: battleId });
  }
  if (insightDelta !== 0) {
    appendLedgerEntry(db, { player_id: player.player_id, delta_type: 'INSIGHT', delta_amount: insightDelta, balance_after: player.insight, reason, battle_id: battleId });
  }
  upsertPlayerLeaderboardEntry(db, player);
}

export function createBattleEngineHandler(store = createLambdaStore()) {
  return async (event) => {
    const parsed = parseEventBody(event);
    if (!parsed.ok) {
      return jsonResponse(400, { error: parsed.error });
    }
    const body = parsed.data;
    const action = String(body.action || (body.battleId && body.slots ? 'end-phase' : 'simulate-unlimited'));

    // 1. Stateless or DB-enriched Combined Vessel Unlimited-Turn Battle Simulation
    if (action === 'simulate-unlimited') {
      const seed = typeof body.seed === 'string' && body.seed.length >= 4 ? body.seed : crypto.randomBytes(12).toString('hex');
      const nonce = typeof body.nonce === 'string' && body.nonce.length >= 4 ? body.nonce : crypto.randomBytes(6).toString('hex');
      const mode = body.mode === '2v2' ? '2v2' : '1v1';
      const maxSafetyTurns = Math.max(1, Math.min(200, Number.isInteger(Number(body.maxSafetyTurns)) ? Number(body.maxSafetyTurns) : 60));

      const simResult = await store.readOnly((db) => {
        const deck = Array.isArray(body.deck) && body.deck.length >= 3 ? body.deck : INITIAL_DECK;
        const activeScenario = body.fromScenario
          ? computeScenarioRuleModifier(getActiveScenarioForPlayer(db, { season_id: db.season_config.season_id, scenario_day: Number(body.scenarioDay ?? 1) }))
          : null;

        let duel = body.initialDuel ?? createBattleStateFromPlayer({
          deck,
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

        duel = { ...duel, unlimitedTurns: true, maxTurns: 999 };
        if (duel.phase === 'PRE_MATCH') {
          duel = { ...duel, phase: 'PLANNING', leaderSide: 'PLAYER' };
        }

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
      const mode = body.mode === '2v2' ? '2v2' : '1v1';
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
      const mode = body.mode === '2v2' ? '2v2' : '1v1';
      const fromScenario = Boolean(body.fromScenario);
      const botId = typeof body.botId === 'string' ? body.botId : undefined;
      const out = await store.runTransaction((db) =>
        botFallbackServerMatchmaking(db, playerId, { mode, fromScenario, botId }),
      );
      return jsonResponse(out.ok ? 200 : out.status, out.ok ? out : { error: out.error });
    }

    if (action === 'start') {
      const mode = body.mode === '2v2' ? '2v2' : '1v1';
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
          deploy_state: null,
          resolved_state: null,
          duel_state: duel,
          outcome_hash: null,
          used_outcome_hashes: [],
          status: duel.phase === 'PRE_MATCH' ? 'PRE_MATCH' : 'PLANNING',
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
      const res = await store.runTransaction((db) => {
        const battle = db.battles[battleId];
        if (!battle || !battle.player_ids.includes(playerId)) return { status: 404, error: 'Battle not found.' };
        const applied = applyRequestedFormationSlots(battle.duel_state, slots);
        if (applied.error) return { status: 400, error: applied.error };
        battle.deploy_state = slots;
        battle.duel_state = applied.nextState;
        battle.updated_at = new Date().toISOString();
        return { status: 200, battleId, duel: sanitizeDuelForClient(applied.nextState) };
      });
      return jsonResponse(res.status, res.error ? { error: res.error } : res);
    }

    if (action === 'end-phase') {
      const { battleId, slots, timeoutAutoAssign, clientChecksum } = body;
      if (typeof battleId !== 'string') {
        return jsonResponse(400, { error: 'battleId is required.' });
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
        if (typeof clientChecksum === 'string' && clientChecksum.length > 0 && !timeoutAutoAssign) {
          const slotsForCheck = slots ?? {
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
          slots,
          allowAutoFill: Boolean(timeoutAutoAssign),
          shadowMonarchLevel: getPlayerSkillMonarchLevel(clientPlayer),
          sovereignsEchoEquipped: hasSovereignsEchoEquipped(clientPlayer),
          existingShadowSourceIds: existingShadows,
          effectRegistry: db.effect_registry,
          activeScenario,
        });
        if (sim.error) return { status: 400, error: sim.error };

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

    return jsonResponse(400, { error: `Unknown battle-engine action '${action}'.` });
  };
}

export const handler = createBattleEngineHandler();
