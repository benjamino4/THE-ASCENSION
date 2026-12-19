import crypto from 'node:crypto';
import {
  INITIAL_DECK,
  buildAiOpponentPoolForRank,
  createInitialColiseumState,
  getAiRankProfile,
  hydrateDbDefaults,
  selectAiFormationWithProfile,
} from '../shared/coreBundle.mjs';
import { createLambdaStore } from '../shared/dynamoStore.mjs';
import { jsonResponse, parseEventBody, withErrorBoundary } from '../shared/http.mjs';

export function createAiMoveHandler(store = createLambdaStore()) {
  return withErrorBoundary('ai-move', async (event) => {
    const parsed = parseEventBody(event);
    if (!parsed.ok) {
      return jsonResponse(400, { error: parsed.error });
    }
    const body = parsed.data;
    const rank = typeof body.rank === 'string' ? body.rank.toUpperCase() : 'B';
    const seed = typeof body.seed === 'string' && body.seed.length >= 4 ? body.seed : crypto.randomBytes(8).toString('hex');
    const nonce = typeof body.nonce === 'string' && body.nonce.length >= 4 ? body.nonce : crypto.randomBytes(4).toString('hex');

    const result = await store.readOnly((db) => {
      hydrateDbDefaults(db);
      const profile = getAiRankProfile(rank);
      let duelState = body.duelState;

      if (!duelState) {
        const pool = Array.isArray(body.opponentPool) && body.opponentPool.length >= 3
          ? body.opponentPool
          : buildAiOpponentPoolForRank(db, profile.rank);

        duelState = createInitialColiseumState(INITIAL_DECK, {
          mode: body.mode === '2v2' ? '2v2' : '1v1',
          playerName: '@Player',
          playerRank: profile.rank,
          customOpponentPool: pool,
        });
      }

      const metaCardWeights = {};
      if (db.ai_meta_snapshot?.card_win_rates) {
        for (const [cardId, info] of Object.entries(db.ai_meta_snapshot.card_win_rates)) {
          metaCardWeights[cardId] = info.deltaWeight ?? 0;
        }
      }

      const decision = selectAiFormationWithProfile({
        state: duelState,
        profile,
        metaCardWeights,
        seed,
        nonce,
      });

      return {
        rank: profile.rank,
        profile,
        formation: decision.formation,
        scoreBreakdown: decision.scoreBreakdown,
        rationale: decision.rationale,
        metaApplied: Object.keys(metaCardWeights).length > 0,
        seed,
        nonce,
      };
    });

    return jsonResponse(200, result);
  });
}

export const handler = createAiMoveHandler();
