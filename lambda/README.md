# The Ascended — AWS Lambda Node.js ESM Backend

Serverless conversion of `server/` with zero Express or `app.listen()` dependencies. Each handler parses `event.body` as JSON (supporting API Gateway v1/v2, base64 payloads, and direct/EventBridge invokes) and returns `{ statusCode, headers, body: JSON.stringify(...) }`.

## Handlers

1. `lambda/battle-engine/index.mjs` (`export const handler`) — Combined Vessel unlimited-turn & stateful turn-by-turn battle simulation using `src/gameCore.ts` + `src/arenaEngine.ts`.
2. `lambda/ai-move/index.mjs` (`export const handler`) — Rank-profiled (`E`–`ASCENDED`) AI formation selection using `AI_RANK_PROFILES` from `server/store.ts` and learned meta weights.
3. `lambda/pack-open/index.mjs` (`export const handler`) — Server CSPRNG pack opening with live rarity weights, duplicate Core payouts, ledger tracking, and anomaly scan.
4. `lambda/admin-bot/index.mjs` (`export const handler`) — Telegram Bot Admin Webhook (`telegramBot.ts` + `adminService.ts`) and HMAC-verified Admin API dispatcher.
5. `lambda/nightly-learning/index.mjs` (`export const handler`) — Self-play battle runner and card/role/rank meta aggregator updating `ai_meta_snapshot`.

## Environment Secrets (Never hardcode)

- `TELEGRAM_BOT_TOKEN`
- `ADMIN_TELEGRAM_IDS` (comma-separated numeric Telegram IDs)
- `ADMIN_GROUP_CHAT_ID` (optional secret admin group ID)
- `TELEGRAM_WEBHOOK_SECRET` (optional `X-Telegram-Bot-Api-Secret-Token`)
- `SESSION_SECRET`
- `DYNAMODB_TABLE_NAME` (optional; when unset, handlers fall back to local transactional `ServerStore`)

## Install & Deploy

```bash
# 1. From workspace root, rebuild coreBundle.mjs & ascended-lambdas.zip anytime TS sources change
npm run build:lambdas

# 2. Install Lambda runtime dependencies inside lambda/
cd lambda && npm install --omit=dev

# 3. Run pure Node.js ESM tests
node --test lambdas.test.mjs

# 4. Deploy via AWS SAM
sam deploy --guided
```
