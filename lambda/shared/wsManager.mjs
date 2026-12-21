import {
  ApiGatewayManagementApiClient,
  PostToConnectionCommand,
} from '@aws-sdk/client-apigatewaymanagementapi';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

const CONN_TTL_SEC = 2 * 60 * 60; // 2 hours
const QUEUE_TTL_SEC = 35; // >30s TTL cleanup
const BATTLE_TTL_SEC = 24 * 60 * 60; // 24 hours
const EVENT_TTL_SEC = 24 * 60 * 60; // 24 hours

export function createWsDocClient(region = process.env.AWS_REGION || 'us-east-1') {
  const client = new DynamoDBClient({ region });
  return DynamoDBDocumentClient.from(client, {
    marshallOptions: { removeUndefinedValues: true },
  });
}

export function resolveWsEndpoint(event) {
  const domain = event?.requestContext?.domainName;
  const stage = event?.requestContext?.stage || 'prod';
  if (domain && typeof domain === 'string') {
    return `https://${domain}/${stage}`;
  }
  const envEndpoint = process.env.WS_API_ENDPOINT?.trim();
  if (envEndpoint) return envEndpoint;
  return null;
}

export class WsConnectionRepository {
  constructor({
    docClient = null,
    connectionsTable = process.env.CONNECTIONS_TABLE_NAME?.trim() || process.env.DYNAMODB_TABLE_NAME?.trim() || null,
    queueTable = process.env.MATCHMAKING_QUEUE_TABLE_NAME?.trim() || process.env.DYNAMODB_TABLE_NAME?.trim() || null,
    battlesTable = process.env.BATTLES_TABLE_NAME?.trim() || process.env.DYNAMODB_TABLE_NAME?.trim() || null,
    eventsTable = process.env.EVENTS_TABLE_NAME?.trim() || process.env.DYNAMODB_TABLE_NAME?.trim() || null,
    apiEndpoint = null,
    apiClient = null,
    region = process.env.AWS_REGION || 'us-east-1',
  } = {}) {
    this.docClient = docClient || (connectionsTable ? createWsDocClient(region) : null);
    this.connectionsTable = connectionsTable;
    this.queueTable = queueTable;
    this.battlesTable = battlesTable;
    this.eventsTable = eventsTable;
    this.apiEndpoint = apiEndpoint;
    this.apiClient = apiClient || (apiEndpoint ? new ApiGatewayManagementApiClient({ endpoint: apiEndpoint, region }) : null);
    this.region = region;
  }

  _ensureApiClient(endpointOverride) {
    if (this.apiClient && (!endpointOverride || endpointOverride === this.apiEndpoint)) {
      return this.apiClient;
    }
    const target = endpointOverride || this.apiEndpoint;
    if (!target) return null;
    this.apiEndpoint = target;
    this.apiClient = new ApiGatewayManagementApiClient({ endpoint: target, region: this.region });
    return this.apiClient;
  }

  async putConnection({ connectionId, telegramId, playerId, battleId = null, role = 'PLAYER', nowMs = Date.now() }) {
    if (!this.docClient || !this.connectionsTable) return;
    const nowSec = Math.floor(nowMs / 1000);
    await this.docClient.send(
      new PutCommand({
        TableName: this.connectionsTable,
        Item: {
          pk: `CONN#${connectionId}`,
          sk: 'META',
          connectionId,
          telegramId: telegramId != null ? String(telegramId) : undefined,
          playerId: playerId != null ? String(playerId) : undefined,
          battleId: battleId ?? undefined,
          role,
          connectedAt: nowMs,
          lastPingAt: nowMs,
          expiresAt: nowSec + CONN_TTL_SEC,
        },
      }),
    );
  }

  async getConnection(connectionId) {
    if (!this.docClient || !this.connectionsTable) return null;
    const res = await this.docClient.send(
      new GetCommand({
        TableName: this.connectionsTable,
        Key: { pk: `CONN#${connectionId}`, sk: 'META' },
      }),
    );
    return res.Item ?? null;
  }

  async touchConnectionPing(connectionId, nowMs = Date.now()) {
    if (!this.docClient || !this.connectionsTable) return;
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.connectionsTable,
        Key: { pk: `CONN#${connectionId}`, sk: 'META' },
        UpdateExpression: 'SET lastPingAt = :ts, expiresAt = :exp',
        ExpressionAttributeValues: {
          ':ts': nowMs,
          ':exp': Math.floor(nowMs / 1000) + CONN_TTL_SEC,
        },
      }),
    );
  }

  async deleteConnection(connectionId) {
    if (!this.docClient || !this.connectionsTable) return;
    await this.docClient.send(
      new DeleteCommand({
        TableName: this.connectionsTable,
        Key: { pk: `CONN#${connectionId}`, sk: 'META' },
      }),
    );
  }

  async findConnectionsByPlayerId(playerId) {
    if (!this.docClient || !this.connectionsTable) return [];
    try {
      const res = await this.docClient.send(
        new QueryCommand({
          TableName: this.connectionsTable,
          IndexName: 'playerId-index',
          KeyConditionExpression: 'playerId = :pid',
          ExpressionAttributeValues: { ':pid': String(playerId) },
        }),
      );
      return Array.isArray(res.Items) ? res.Items : [];
    } catch {
      return [];
    }
  }

  async putQueueEntry({ rankBracket, telegramId, playerId, rp, rank, connectionId, nowMs = Date.now() }) {
    if (!this.docClient || !this.queueTable) return;
    await this.docClient.send(
      new PutCommand({
        TableName: this.queueTable,
        Item: {
          pk: `QUEUE#${rankBracket}`,
          sk: String(telegramId),
          playerId: String(playerId),
          rp,
          rank,
          connectionId,
          joinedAt: nowMs,
          expiresAt: Math.floor(nowMs / 1000) + QUEUE_TTL_SEC,
        },
      }),
    );
  }

  async deleteQueueEntry(rankBracket, telegramId) {
    if (!this.docClient || !this.queueTable) return;
    await this.docClient.send(
      new DeleteCommand({
        TableName: this.queueTable,
        Key: { pk: `QUEUE#${rankBracket}`, sk: String(telegramId) },
      }),
    );
  }

  async putBattleSummary(battle, countdownEndsAt, nowMs = Date.now()) {
    if (!this.docClient || !this.battlesTable || !battle) return;
    const pvp = battle.deploy_state?.pvp ?? null;
    await this.docClient.send(
      new PutCommand({
        TableName: this.battlesTable,
        Item: {
          pk: `BATTLE#${battle.battle_id}`,
          sk: 'META',
          battleId: battle.battle_id,
          playerIds: battle.player_ids,
          mode: '1v1',
          seed: battle.seed,
          nonce: battle.nonce,
          phase: battle.duel_state?.phase ?? 'PLANNING',
          turn: battle.duel_state?.turn ?? 1,
          phaseNumber: pvp?.phaseNumber ?? battle.duel_state?.turn ?? 1,
          turnStage: pvp?.turnStage ?? 'ACTIVATION',
          firstPlayerId: pvp?.firstPlayerId ?? null,
          firstLockedAt: pvp?.firstLockedAt ?? null,
          activationDeadline: pvp?.activationDeadline ?? pvp?.firstDeadline ?? null,
          battleDeclareDeadline: pvp?.battleDeclareDeadline ?? pvp?.secondDeadline ?? null,
          firstDeadline: pvp?.firstDeadline ?? null,
          secondDeadline: pvp?.secondDeadline ?? null,
          clashStartAt: pvp?.clashStartAt ?? null,
          activationLockedByPlayer: pvp?.activationLockedByPlayer ?? {},
          pairingLockedByPlayer: pvp?.pairingLockedByPlayer ?? {},
          pairingByPlayer: pvp?.pairingByPlayer ?? {},
          frontTargetsByPlayer: pvp?.frontTargetsByPlayer ?? {},
          mageTargetByPlayer: pvp?.mageTargetByPlayer ?? {},
          roundPenaltyHpByPlayer: pvp?.roundPenaltyHpByPlayer ?? {},
          balanceConfigSnapshot: pvp?.balanceConfigSnapshot ?? battle.balance_config_snapshot ?? null,
          firstFormation: pvp?.firstFormation ?? null,
          secondFormation: pvp?.secondFormation ?? null,
          pendingSkills: pvp?.pendingSkills ?? {},
          slotStateByPlayer: pvp?.slotStateByPlayer ?? {},
          endReason: pvp?.endReason ?? null,
          countdownEndsAt: countdownEndsAt ?? nowMs + 30_000,
          stateJson: JSON.stringify(battle.duel_state ?? {}),
          status: battle.status,
          createdAt: battle.created_at,
          updatedAt: battle.updated_at,
          winner: battle.duel_state?.winner ?? null,
          outcomeHash: battle.outcome_hash ?? null,
          expiresAt: Math.floor(nowMs / 1000) + BATTLE_TTL_SEC,
        },
      }),
    );
  }

  async postToConnection(connectionId, payload, endpointOverride) {
    const client = this._ensureApiClient(endpointOverride);
    if (!client) return false;
    try {
      await client.send(
        new PostToConnectionCommand({
          ConnectionId: connectionId,
          Data: Buffer.from(JSON.stringify(payload), 'utf8'),
        }),
      );
      return true;
    } catch (err) {
      const status = err?.$metadata?.httpStatusCode;
      if (status === 410 || err?.name === 'GoneException') {
        await this.deleteConnection(connectionId).catch(() => {});
        return false;
      }
      console.error(
        JSON.stringify({
          level: 'ERROR',
          source: 'wsManager',
          op: 'postToConnection',
          connectionId,
          message: err instanceof Error ? err.message : String(err),
        }),
      );
      return false;
    }
  }

  async putEvent({ channel = 'GLOBAL', version, eventId, targetPlayerId = null, battleId = null, event, nowMs = Date.now() }) {
    if (!this.docClient || !this.eventsTable || !event) return;
    const padded = String(version ?? nowMs).padStart(14, '0');
    const pk =
      channel === 'PERSONAL' && targetPlayerId
        ? `EVENT#PERSONAL#${targetPlayerId}`
        : channel === 'BATTLE' && battleId
          ? `EVENT#BATTLE#${battleId}`
          : 'EVENT#GLOBAL';
    await this.docClient.send(
      new PutCommand({
        TableName: this.eventsTable,
        Item: {
          pk,
          sk: `${padded}#${eventId || nowMs}`,
          channel,
          version: Number(version ?? 0),
          eventId: eventId || `ev-${nowMs}`,
          targetPlayerId: targetPlayerId ?? undefined,
          battleId: battleId ?? undefined,
          event,
          createdAt: nowMs,
          expiresAt: Math.floor(nowMs / 1000) + EVENT_TTL_SEC,
        },
      }),
    );
  }

  async getEventsSince(pk, sinceVersion = 0, limit = 50) {
    if (!this.docClient || !this.eventsTable) return [];
    const padded = String(Math.max(0, sinceVersion)).padStart(14, '0');
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.eventsTable,
        KeyConditionExpression: 'pk = :pk AND sk > :sk',
        ExpressionAttributeValues: {
          ':pk': pk,
          ':sk': `${padded}~`,
        },
        Limit: limit,
        ScanIndexForward: true,
      }),
    );
    return Array.isArray(res.Items) ? res.Items : [];
  }

  async broadcastToPlayer(playerId, event, endpointOverride) {
    const items = await this.findConnectionsByPlayerId(playerId);
    let sent = 0;
    for (const item of items) {
      if (item?.connectionId) {
        const ok = await this.postToConnection(item.connectionId, event, endpointOverride);
        if (ok) sent += 1;
      }
    }
    return sent;
  }
}
