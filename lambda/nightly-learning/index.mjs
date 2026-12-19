import crypto from 'node:crypto';
import {
  AI_RANK_PROFILES,
  ROLE_SLOTS,
  buildAiOpponentPoolForRank,
  createBattleStateFromPlayer,
  getNativeRoleSlot,
  hydrateDbDefaults,
  selectAiFormationWithProfile,
  simulateDeterministicTurn,
} from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import { jsonResponse, parseEventBody, withErrorBoundary } from '../shared/http.mjs';

export function createNightlyLearningHandler(store = createLambdaStore()) {
  return withErrorBoundary('nightly-learning', async (event) => {
    const parsed = parseEventBody(event);
    if (!parsed.ok) {
      return jsonResponse(400, { error: parsed.error });
    }
    const body = parsed.data;
    const battlesPerRank = Math.max(
      1,
      Math.min(25, Number.isInteger(Number(body.battlesPerRank)) ? Number(body.battlesPerRank) : 4),
    );
    const seedPrefix =
      typeof body.seed === 'string' && body.seed.length >= 4
        ? body.seed
        : crypto.randomBytes(6).toString('hex');

    const snapshot = await store.runTransaction((db) => {
      hydrateDbDefaults(db);
      const allActiveCards = Object.values(db.global_cards).filter((c) => c.active);
      const ranks = Object.keys(AI_RANK_PROFILES);

      const cardStats = {};
      const roleStats = {
        WARRIOR: { wins: 0, games: 0, winRate: 0 },
        SENTINEL: { wins: 0, games: 0, winRate: 0 },
        MAGE: { wins: 0, games: 0, winRate: 0 },
      };
      const rankProfileStats = {};

      const recordCard = (card, won) => {
        if (!card) return;
        const entry = (cardStats[card.id] = cardStats[card.id] ?? {
          name: card.name,
          rarity: card.rarity,
          wins: 0,
          games: 0,
          winRate: 0,
          deltaWeight: 0,
        });
        entry.games += 1;
        if (won) entry.wins += 1;
      };

      let totalBattlesSimulated = 0;

      for (const rankKey of ranks) {
        const profile = AI_RANK_PROFILES[rankKey];
        const rankAgg = { wins: 0, games: 0, totalTurns: 0 };

        for (let i = 0; i < battlesPerRank; i += 1) {
          const seed = `${seedPrefix}-${rankKey}-${i}`;
          const nonce = `nl-${i}`;

          // Build rotated 6-card deck from global pool so custom cards participate in self-play
          const rotated = allActiveCards.map(
            (_, idx) => allActiveCards[(idx + i * 2) % allActiveCards.length],
          );
          const oppPool = buildAiOpponentPoolForRank(db, profile.rank);

          let duel = createBattleStateFromPlayer({
            deck: rotated,
            shadowMonarchLevel: profile.rank === 'S' || profile.rank === 'ASCENDED' ? 3 : 1,
            mode: '1v1',
            playerName: `@SelfPlay_${rankKey}`,
            playerRank: profile.rank,
            playerWinStreak: 0,
            customOpponentPool: oppPool,
            unlimitedTurns: true,
            maxTurns: 30,
          });

          const playedPlayerCards = new Map();
          const playedOppCards = new Map();
          let safetyTurns = 0;

          while (duel.phase === 'PLANNING' && safetyTurns < 15) {
            // Pick AI-evaluated formation for opponent + mirrored selection for player side
            const aiPick = selectAiFormationWithProfile({
              state: duel,
              profile,
              seed,
              nonce,
            });
            const pSlots = {};
            const usedP = new Set();
            for (const role of ROLE_SLOTS) {
              const cand =
                duel.playerHand.find((c) => !usedP.has(c.id) && getNativeRoleSlot(c) === role) ??
                duel.playerHand.find((c) => !usedP.has(c.id));
              if (cand) {
                usedP.add(cand.id);
                pSlots[role] = cand.id;
              }
            }

            const turnRes = simulateDeterministicTurn(duel, {
              seed,
              nonce,
              slots: pSlots,
              allowAutoFill: true,
              shadowMonarchLevel: 1,
              sovereignsEchoEquipped: false,
              effectRegistry: db.effect_registry,
            });
            if (turnRes.error) break;

            safetyTurns += 1;
            const pForm = turnRes.clashedState.pendingPlayerFormation;
            const oForm = turnRes.clashedState.pendingOpponentFormation ?? aiPick.formation;
            if (pForm) {
              for (const role of ROLE_SLOTS) {
                if (pForm[role]) playedPlayerCards.set(pForm[role].id, pForm[role]);
              }
            }
            if (oForm) {
              for (const role of ROLE_SLOTS) {
                if (oForm[role]) playedOppCards.set(oForm[role].id, oForm[role]);
              }
            }

            duel = turnRes.finalState;
          }

          totalBattlesSimulated += 1;
          rankAgg.games += 1;
          rankAgg.totalTurns += safetyTurns;
          const playerWon = duel.winner === 'PLAYER';
          const oppWon = duel.winner === 'OPPONENT';
          if (playerWon) rankAgg.wins += 1;

          for (const c of playedPlayerCards.values()) {
            recordCard(c, playerWon);
            const r = getNativeRoleSlot(c);
            roleStats[r].games += 1;
            if (playerWon) roleStats[r].wins += 1;
          }
          for (const c of playedOppCards.values()) {
            recordCard(c, oppWon);
            const r = getNativeRoleSlot(c);
            roleStats[r].games += 1;
            if (oppWon) roleStats[r].wins += 1;
          }
        }

        rankProfileStats[rankKey] = {
          wins: rankAgg.wins,
          games: rankAgg.games,
          avgTurns: Number((rankAgg.totalTurns / Math.max(1, rankAgg.games)).toFixed(2)),
        };
      }

      for (const entry of Object.values(cardStats)) {
        entry.winRate = Number((entry.wins / Math.max(1, entry.games)).toFixed(3));
        entry.deltaWeight = Number(((entry.winRate - 0.5) * 4).toFixed(2));
      }
      for (const roleEntry of Object.values(roleStats)) {
        roleEntry.winRate = Number((roleEntry.wins / Math.max(1, roleEntry.games)).toFixed(3));
      }

      const topMetaCards = Object.entries(cardStats)
        .map(([cardId, s]) => ({
          cardId,
          name: s.name,
          winRate: s.winRate,
          games: s.games,
        }))
        .sort((a, b) => b.winRate - a.winRate || b.games - a.games)
        .slice(0, 8);

      const metaSnapshot = {
        updated_at: new Date().toISOString(),
        battles_simulated: totalBattlesSimulated,
        card_win_rates: cardStats,
        role_win_rates: roleStats,
        rank_profile_stats: rankProfileStats,
        top_meta_cards: topMetaCards,
      };
      db.ai_meta_snapshot = metaSnapshot;

      return metaSnapshot;
    });

    return jsonResponse(200, snapshot);
  });
}

export const handler = createNightlyLearningHandler();
