import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from '@aws-sdk/lib-dynamodb';
import { ServerStore, createEmptyDb } from './coreBundle.mjs';

const STATE_PK = 'STATE#GLOBAL';
const STATE_SK = 'DATABASE#V1';

/**
 * Transactional DynamoDB-backed store adapter matching ServerStore's
 * runTransaction(fn) & readOnly(fn) interface.
 *
 * - Uses @aws-sdk/client-dynamodb + @aws-sdk/lib-dynamodb when
 *   process.env.DYNAMODB_TABLE_NAME is configured (or dynamoDocClient injected).
 * - Optimistic concurrency control via `version` ConditionExpression retries
 *   cleanly on concurrent Lambda invocations.
 * - Falls back to ServerStore (local JSON file or in-memory) when DYNAMODB_TABLE_NAME
 *   is unset for local Lambda unit testing / SAM local execution.
 */
export class DynamoLambdaStore {
  constructor({
    tableName = process.env.DYNAMODB_TABLE_NAME?.trim() || null,
    region = process.env.AWS_REGION || 'us-east-1',
    docClient = null,
    localFilePath = process.env.ASCENDED_STORE_FILE?.trim() || null,
  } = {}) {
    this.tableName = tableName;
    this.fallbackStore = new ServerStore(localFilePath);

    if (docClient) {
      this.docClient = docClient;
    } else if (tableName) {
      const client = new DynamoDBClient({ region });
      this.docClient = DynamoDBDocumentClient.from(client, {
        marshallOptions: { removeUndefinedValues: true },
      });
    } else {
      this.docClient = null;
    }
  }

  getFilePath() {
    return this.tableName ? null : this.fallbackStore.getFilePath();
  }

  async _loadFromDynamo() {
    const res = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { pk: STATE_PK, sk: STATE_SK },
      }),
    );

    if (!res.Item || !res.Item.stateJson) {
      return { db: createEmptyDb(), version: 0 };
    }

    const parsed = JSON.parse(res.Item.stateJson);
    const defaults = createEmptyDb();
    return {
      db: {
        ...defaults,
        ...parsed,
        global_cards:
          parsed.global_cards && Object.keys(parsed.global_cards).length > 0
            ? parsed.global_cards
            : defaults.global_cards,
        effect_registry:
          parsed.effect_registry && Object.keys(parsed.effect_registry).length > 0
            ? parsed.effect_registry
            : defaults.effect_registry,
        pack_config: parsed.pack_config ?? defaults.pack_config,
        scenarios:
          parsed.scenarios && Object.keys(parsed.scenarios).length > 0
            ? parsed.scenarios
            : defaults.scenarios,
        season_config: parsed.season_config ?? defaults.season_config,
      },
      version: Number(res.Item.version ?? 0),
    };
  }

  async _saveToDynamo(db, expectedVersion) {
    const nextVersion = expectedVersion + 1;
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          pk: STATE_PK,
          sk: STATE_SK,
          version: nextVersion,
          updated_at: new Date().toISOString(),
          stateJson: JSON.stringify(db),
        },
        ConditionExpression:
          expectedVersion === 0
            ? 'attribute_not_exists(pk)'
            : 'version = :expectedVersion',
        ...(expectedVersion === 0
          ? {}
          : { ExpressionAttributeValues: { ':expectedVersion': expectedVersion } }),
      }),
    );
  }

  async runTransaction(fn, maxRetries = 4) {
    if (!this.docClient || !this.tableName) {
      return this.fallbackStore.runTransaction(fn);
    }

    let lastErr;
    for (let attempt = 0; attempt < maxRetries; attempt += 1) {
      const { db, version } = await this._loadFromDynamo();
      const result = await fn(db);
      try {
        await this._saveToDynamo(db, version);
        return result;
      } catch (err) {
        if (err && err.name === 'ConditionalCheckFailedException') {
          lastErr = err;
          continue;
        }
        throw err;
      }
    }
    throw lastErr ?? new Error('DynamoDB optimistic lock retry budget exhausted.');
  }

  async readOnly(fn) {
    if (!this.docClient || !this.tableName) {
      return this.fallbackStore.readOnly(fn);
    }
    const { db } = await this._loadFromDynamo();
    return fn(db);
  }
}

export function createLambdaStore(options) {
  return new DynamoLambdaStore(options);
}
