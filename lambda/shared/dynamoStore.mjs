import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import { ServerStore, createEmptyDb, hydrateDbDefaults } from './coreBundle.mjs';

// Vertical partition keys
export const PK_CONFIG = 'STATE#CONFIG';
export const PK_CARDS = 'STATE#CARDS';
export const PK_BOTS = 'STATE#BOTS';
export const PK_META = 'STATE#META';
export const PK_BATTLES = 'STATE#BATTLES';
export const SK_MAIN = 'MAIN';
export const SK_ACTIVE = 'ACTIVE';

export const PLAYER_PK_PREFIX = 'PLAYER#';
export const PLAYER_SK = 'STATE';

export const LOG_PARTITIONS = {
  admin_audit_logs: 'LOGS#AUDIT',
  anticheat_logs: 'LOGS#ANTICHEAT',
  ledger: 'LOGS#LEDGER',
  packs_openings: 'LOGS#PACKS',
  match_records: 'LOGS#MATCHES',
};

// Legacy monolithic item key (read-only migration fallback)
const LEGACY_PK = 'STATE#GLOBAL';
const LEGACY_SK = 'DATABASE#V1';

// Size safety thresholds (DynamoDB hard item limit is 400 KB)
export const GZIP_THRESHOLD_BYTES = 100_000;
export const LOG_BATCH_TARGET_BYTES = 150_000;
const WARN_ITEM_BYTES = 250_000;
const MAX_SAFE_ITEM_BYTES = 380_000;
const MAX_TRANSACT_OPS = 25;
const MAX_FINISHED_BATTLES_KEPT = 40;
const MAX_GRAVEYARD_KEPT = 250;
const MAX_MAILBOX_PER_PLAYER = 50;
const MAX_LOG_BATCHES_LOADED = 10;

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

function logDynamoEvent(level, op, details) {
  const payload = {
    level,
    source: 'dynamoStore',
    op,
    ...details,
  };
  if (level === 'ERROR') {
    console.error(JSON.stringify(payload));
  } else {
    console.warn(JSON.stringify(payload));
  }
}

export function encodeStatePayload(data, pk, sk) {
  const json = JSON.stringify(data);
  const rawBytes = Buffer.byteLength(json, 'utf8');
  let encoding = 'json';
  let payload = json;

  if (rawBytes >= GZIP_THRESHOLD_BYTES) {
    payload = zlib.gzipSync(Buffer.from(json, 'utf8'), { level: 6 }).toString('base64');
    encoding = 'gzip+base64';
  }

  const storedBytes = Buffer.byteLength(payload, 'utf8');

  if (storedBytes >= WARN_ITEM_BYTES || rawBytes >= WARN_ITEM_BYTES) {
    logDynamoEvent('WARN', 'itemSizeWarning', {
      pk,
      sk,
      encoding,
      rawBytes,
      storedBytes,
      limitBytes: 400_000,
    });
  }

  if (storedBytes >= MAX_SAFE_ITEM_BYTES) {
    const err = new Error(
      `DynamoDB item ${pk}/${sk} exceeds safe size limit (${storedBytes} bytes encoded, ${rawBytes} bytes raw, encoding=${encoding}).`,
    );
    logDynamoEvent('ERROR', 'itemSizeExceeded', {
      pk,
      sk,
      encoding,
      rawBytes,
      storedBytes,
      limitBytes: 400_000,
    });
    throw err;
  }

  return { encoding, payload, rawBytes, storedBytes };
}

export function decodeStatePayload(item) {
  if (!item || typeof item !== 'object') return null;

  let jsonText;
  if (typeof item.payload === 'string') {
    if (item.encoding === 'gzip+base64') {
      jsonText = zlib.gunzipSync(Buffer.from(item.payload, 'base64')).toString('utf8');
    } else {
      jsonText = item.payload;
    }
  } else if (typeof item.stateJson === 'string') {
    // Legacy monolithic item format
    if (item.encoding === 'gzip+base64') {
      jsonText = zlib.gunzipSync(Buffer.from(item.stateJson, 'base64')).toString('utf8');
    } else {
      jsonText = item.stateJson;
    }
  } else {
    return null;
  }

  try {
    return JSON.parse(jsonText);
  } catch (err) {
    logDynamoEvent('ERROR', 'parsePayload', {
      pk: item.pk,
      sk: item.sk,
      encoding: item.encoding ?? 'legacy',
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    });
    throw new Error(
      `Corrupted DynamoDB payload at ${item.pk}/${item.sk}: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

function getLogEntryKey(kind, entry) {
  if (entry && typeof entry === 'object') {
    if (typeof entry.id === 'string' && entry.id.length > 0) return entry.id;
    if (kind === 'match_records' && typeof entry.battle_id === 'string' && entry.battle_id.length > 0) {
      return entry.battle_id;
    }
  }
  return sha256(JSON.stringify(entry ?? null)).slice(0, 24);
}

function pruneBattlesForPartition(battles) {
  const src = battles && typeof battles === 'object' ? battles : {};
  const active = [];
  const finished = [];
  for (const [id, b] of Object.entries(src)) {
    if (b && b.status === 'FINISHED') {
      finished.push([id, b]);
    } else {
      active.push([id, b]);
    }
  }
  finished.sort((a, b) => String(b[1]?.updated_at ?? '').localeCompare(String(a[1]?.updated_at ?? '')));
  const kept = [...active, ...finished.slice(0, MAX_FINISHED_BATTLES_KEPT)];
  const out = {};
  for (const [id, b] of kept) out[id] = b;
  return out;
}

function extractConfigPartition(db) {
  return {
    season_config: db.season_config,
    pack_config: db.pack_config,
    game_config: db.game_config,
    store_config: db.store_config,
    scenarios: db.scenarios,
    scenario_participation: db.scenario_participation,
    leaderboard_season: db.leaderboard_season,
    archived_leaderboards: db.archived_leaderboards,
    db_backups: db.db_backups,
    bot_sessions: db.bot_sessions,
    matchmaking_queue: db.matchmaking_queue,
    telegramIndex: db.telegramIndex,
    globalStats: {
      totalPlayers: Object.keys(db.players ?? {}).length,
      totalCards: Object.keys(db.global_cards ?? {}).length,
      totalBots: Object.keys(db.bots_registry ?? {}).length,
    },
  };
}

function extractCardsPartition(db) {
  return {
    global_cards: db.global_cards,
    global_cards_initialized: Boolean(db.global_cards_initialized),
    effect_registry: db.effect_registry,
    skill_registry: db.skill_registry,
  };
}

function extractBotsPartition(db) {
  return {
    bots_registry: db.bots_registry,
  };
}

function extractMetaPartition(db) {
  return {
    ai_meta_snapshot: db.ai_meta_snapshot ?? null,
  };
}

function extractBattlesPartition(db) {
  return {
    battles: pruneBattlesForPartition(db.battles),
    graveyard: Array.isArray(db.graveyard) ? db.graveyard.slice(-MAX_GRAVEYARD_KEPT) : [],
  };
}

function getPlayerKey(player) {
  const rawTg = player?.telegram_id;
  if (typeof rawTg === 'string' && rawTg.trim().length > 0) return rawTg.trim();
  if (typeof rawTg === 'number' && Number.isFinite(rawTg)) return String(rawTg);
  return String(player?.player_id ?? 'unknown');
}

function extractPlayerItemsMap(db) {
  const map = new Map();
  for (const player of Object.values(db.players ?? {})) {
    if (!player || !player.player_id) continue;
    const pid = player.player_id;
    const pk = `${PLAYER_PK_PREFIX}${getPlayerKey(player)}`;
    const mailboxRaw = db.player_mailboxes?.[pid] ?? [];
    map.set(pk, {
      pk,
      sk: PLAYER_SK,
      playerId: pid,
      telegramId: getPlayerKey(player),
      data: {
        player,
        cards_inventory: db.cards_inventory?.[pid] ?? [],
        shadow_cards: db.shadow_cards?.[pid] ?? [],
        mailbox: Array.isArray(mailboxRaw) ? mailboxRaw.slice(0, MAX_MAILBOX_PER_PLAYER) : [],
      },
    });
  }
  return map;
}

function chunkLogEntries(entries) {
  const chunks = [];
  let current = [];
  let currentBytes = 2; // "[]"
  for (const entry of entries) {
    const entryBytes = Buffer.byteLength(JSON.stringify(entry ?? null), 'utf8') + 1;
    if (current.length > 0 && currentBytes + entryBytes > LOG_BATCH_TARGET_BYTES) {
      chunks.push(current);
      current = [];
      currentBytes = 2;
    }
    current.push(entry);
    currentBytes += entryBytes;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

function isConditionalConflict(err) {
  if (!err) return false;
  if (err.name === 'ConditionalCheckFailedException') return true;
  if (err.name === 'TransactionCanceledException' && Array.isArray(err.CancellationReasons)) {
    return err.CancellationReasons.some((r) => r && r.Code === 'ConditionalCheckFailed');
  }
  return false;
}

/**
 * Vertically partitioned DynamoDB-backed store matching ServerStore's
 * runTransaction(fn) & readOnly(fn) interface.
 *
 * Partition layout:
 * - STATE#CONFIG / MAIN        (season, pack_config, game_config, store_config, scenarios, matchmaking, telegramIndex, optimistic version)
 * - STATE#CARDS / MAIN         (global_cards, effect_registry, skill_registry)
 * - STATE#BOTS / MAIN          (bots_registry / AI profiles)
 * - STATE#META / MAIN          (ai_meta_snapshot)
 * - STATE#BATTLES / ACTIVE     (active + recent finished battles, capped graveyard)
 * - PLAYER#<telegram_id> / STATE (per-player record, inventory, shadow_cards, mailbox)
 * - LOGS#AUDIT / BATCH#*       (append-only admin_audit_logs)
 * - LOGS#ANTICHEAT / BATCH#*   (append-only anticheat_logs)
 * - LOGS#LEDGER / BATCH#*      (append-only ledger)
 * - LOGS#PACKS / BATCH#*       (append-only packs_openings)
 * - LOGS#MATCHES / BATCH#*     (append-only match_records if present)
 *
 * Automatically compresses any item >= 100 KB with gzip+base64 and seamlessly
 * migrates legacy monolithic STATE#GLOBAL / DATABASE#V1 items on first write.
 */
export class DynamoLambdaStore {
  constructor({
    tableName = process.env.DYNAMODB_TABLE_NAME?.trim() || null,
    region = process.env.AWS_REGION || 'us-east-1',
    docClient = null,
    localFilePath = process.env.ASCENDED_STORE_FILE?.trim() || null,
  } = {}) {
    this.tableName = tableName;
    this.region = region;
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

  async _getItem(pk, sk) {
    try {
      const res = await this.docClient.send(
        new GetCommand({
          TableName: this.tableName,
          Key: { pk, sk },
        }),
      );
      return res.Item ?? null;
    } catch (err) {
      logDynamoEvent('ERROR', 'getItem', {
        tableName: this.tableName,
        pk,
        sk,
        errorName: err?.name,
        message: err?.message,
      });
      throw err;
    }
  }

  async _loadAllPlayerItems() {
    const items = [];
    let exclusiveStartKey;
    do {
      try {
        const res = await this.docClient.send(
          new ScanCommand({
            TableName: this.tableName,
            FilterExpression: 'begins_with(pk, :prefix) AND sk = :sk',
            ExpressionAttributeValues: {
              ':prefix': PLAYER_PK_PREFIX,
              ':sk': PLAYER_SK,
            },
            ExclusiveStartKey: exclusiveStartKey,
          }),
        );
        if (Array.isArray(res.Items)) items.push(...res.Items);
        exclusiveStartKey = res.LastEvaluatedKey;
      } catch (err) {
        logDynamoEvent('ERROR', 'scanPlayers', {
          tableName: this.tableName,
          errorName: err?.name,
          message: err?.message,
        });
        throw err;
      }
    } while (exclusiveStartKey);
    return items;
  }

  async _loadRecentLogEntries(pk) {
    try {
      const res = await this.docClient.send(
        new QueryCommand({
          TableName: this.tableName,
          KeyConditionExpression: 'pk = :pk AND begins_with(sk, :prefix)',
          ExpressionAttributeValues: {
            ':pk': pk,
            ':prefix': 'BATCH#',
          },
          ScanIndexForward: false,
          Limit: MAX_LOG_BATCHES_LOADED,
        }),
      );
      const batches = Array.isArray(res.Items) ? [...res.Items].reverse() : [];
      const entries = [];
      for (const item of batches) {
        const decoded = decodeStatePayload(item);
        if (Array.isArray(decoded)) {
          entries.push(...decoded);
        }
      }
      return entries;
    } catch (err) {
      logDynamoEvent('ERROR', 'queryLogs', {
        tableName: this.tableName,
        pk,
        errorName: err?.name,
        message: err?.message,
      });
      throw err;
    }
  }

  _buildSnapshotMeta(db, version, needsLegacyMigration) {
    const playerHashes = new Map();
    for (const [pk, entry] of extractPlayerItemsMap(db).entries()) {
      playerHashes.set(pk, sha256(JSON.stringify(entry.data)));
    }
    const loadedLogIds = {};
    for (const kind of Object.keys(LOG_PARTITIONS)) {
      const set = new Set();
      const arr = Array.isArray(db[kind]) ? db[kind] : [];
      for (const item of arr) {
        set.add(getLogEntryKey(kind, item));
      }
      loadedLogIds[kind] = set;
    }
    return {
      version,
      needsLegacyMigration,
      hashes: {
        config: sha256(JSON.stringify(extractConfigPartition(db))),
        cards: sha256(JSON.stringify(extractCardsPartition(db))),
        bots: sha256(JSON.stringify(extractBotsPartition(db))),
        meta: sha256(JSON.stringify(extractMetaPartition(db))),
        battles: sha256(JSON.stringify(extractBattlesPartition(db))),
      },
      playerHashes,
      loadedLogIds,
    };
  }

  async _loadFromDynamo() {
    const [configItem, cardsItem, botsItem, metaItem, battlesItem] = await Promise.all([
      this._getItem(PK_CONFIG, SK_MAIN),
      this._getItem(PK_CARDS, SK_MAIN),
      this._getItem(PK_BOTS, SK_MAIN),
      this._getItem(PK_META, SK_MAIN),
      this._getItem(PK_BATTLES, SK_ACTIVE),
    ]);

    // Legacy fallback & automatic one-time migration path
    if (!configItem) {
      const legacyItem = await this._getItem(LEGACY_PK, LEGACY_SK);
      if (!legacyItem) {
        const emptyDb = hydrateDbDefaults(createEmptyDb());
        return {
          db: emptyDb,
          meta: this._buildSnapshotMeta(emptyDb, 0, false),
        };
      }

      const parsedLegacy = decodeStatePayload(legacyItem);
      const defaults = createEmptyDb();
      const migratedDb = hydrateDbDefaults({
        ...defaults,
        ...(parsedLegacy && typeof parsedLegacy === 'object' ? parsedLegacy : {}),
        global_cards:
          parsedLegacy?.global_cards && Object.keys(parsedLegacy.global_cards).length > 0
            ? parsedLegacy.global_cards
            : defaults.global_cards,
        effect_registry:
          parsedLegacy?.effect_registry && Object.keys(parsedLegacy.effect_registry).length > 0
            ? parsedLegacy.effect_registry
            : defaults.effect_registry,
        pack_config: parsedLegacy?.pack_config ?? defaults.pack_config,
        scenarios:
          parsedLegacy?.scenarios && Object.keys(parsedLegacy.scenarios).length > 0
            ? parsedLegacy.scenarios
            : defaults.scenarios,
        season_config: parsedLegacy?.season_config ?? defaults.season_config,
      });

      const meta = this._buildSnapshotMeta(migratedDb, 0, true);
      // Mark all legacy log arrays as pending write into append-only LOGS#* batches
      for (const kind of Object.keys(LOG_PARTITIONS)) {
        meta.loadedLogIds[kind] = new Set();
      }
      logDynamoEvent('WARN', 'legacyMigrationDetected', {
        tableName: this.tableName,
        players: Object.keys(migratedDb.players).length,
      });
      return { db: migratedDb, meta };
    }

    const defaults = createEmptyDb();
    const configData = decodeStatePayload(configItem) ?? {};
    const cardsData = decodeStatePayload(cardsItem) ?? {};
    const botsData = decodeStatePayload(botsItem) ?? {};
    const metaData = decodeStatePayload(metaItem) ?? {};
    const battlesData = decodeStatePayload(battlesItem) ?? {};

    const [playerItems, auditLogs, anticheatLogs, ledgerLogs, packLogs, matchLogs] =
      await Promise.all([
        this._loadAllPlayerItems(),
        this._loadRecentLogEntries(LOG_PARTITIONS.admin_audit_logs),
        this._loadRecentLogEntries(LOG_PARTITIONS.anticheat_logs),
        this._loadRecentLogEntries(LOG_PARTITIONS.ledger),
        this._loadRecentLogEntries(LOG_PARTITIONS.packs_openings),
        this._loadRecentLogEntries(LOG_PARTITIONS.match_records),
      ]);

    const players = {};
    const cards_inventory = {};
    const shadow_cards = {};
    const player_mailboxes = {};
    const telegramIndex = { ...(configData.telegramIndex ?? {}) };

    for (const pItem of playerItems) {
      const pData = decodeStatePayload(pItem);
      const rec = pData?.player;
      if (!rec || !rec.player_id) continue;
      players[rec.player_id] = rec;
      if (rec.telegram_id) telegramIndex[String(rec.telegram_id)] = rec.player_id;
      cards_inventory[rec.player_id] = Array.isArray(pData.cards_inventory) ? pData.cards_inventory : [];
      shadow_cards[rec.player_id] = Array.isArray(pData.shadow_cards) ? pData.shadow_cards : [];
      player_mailboxes[rec.player_id] = Array.isArray(pData.mailbox) ? pData.mailbox : [];
    }

    const db = hydrateDbDefaults({
      ...defaults,
      ...configData,
      players,
      telegramIndex,
      cards_inventory,
      shadow_cards,
      player_mailboxes,
      global_cards:
        cardsData.global_cards_initialized
          ? (cardsData.global_cards ?? {})
          : cardsData.global_cards && Object.keys(cardsData.global_cards).length > 0
            ? cardsData.global_cards
            : defaults.global_cards,
      global_cards_initialized: Boolean(
        cardsData.global_cards_initialized ||
          (cardsData.global_cards && Object.keys(cardsData.global_cards).length > 0),
      ),
      effect_registry:
        cardsData.effect_registry && Object.keys(cardsData.effect_registry).length > 0
          ? cardsData.effect_registry
          : defaults.effect_registry,
      skill_registry:
        cardsData.skill_registry && Object.keys(cardsData.skill_registry).length > 0
          ? cardsData.skill_registry
          : defaults.skill_registry,
      bots_registry:
        botsData.bots_registry && Object.keys(botsData.bots_registry).length > 0
          ? botsData.bots_registry
          : defaults.bots_registry,
      ai_meta_snapshot: metaData.ai_meta_snapshot ?? undefined,
      battles: battlesData.battles && typeof battlesData.battles === 'object' ? battlesData.battles : {},
      graveyard: Array.isArray(battlesData.graveyard) ? battlesData.graveyard : [],
      admin_audit_logs: auditLogs,
      anticheat_logs: anticheatLogs,
      ledger: ledgerLogs,
      packs_openings: packLogs,
      ...(matchLogs.length > 0 ? { match_records: matchLogs } : {}),
    });

    const version = Number(configItem.version ?? 0);
    return {
      db,
      meta: this._buildSnapshotMeta(db, version, false),
    };
  }

  _buildPartitionItem(pk, sk, data, extraAttrs = {}) {
    const encoded = encodeStatePayload(data, pk, sk);
    return {
      item: {
        pk,
        sk,
        encoding: encoded.encoding,
        rawBytes: encoded.rawBytes,
        storedBytes: encoded.storedBytes,
        updated_at: new Date().toISOString(),
        payload: encoded.payload,
        ...extraAttrs,
      },
      rawBytes: encoded.rawBytes,
      storedBytes: encoded.storedBytes,
      encoding: encoded.encoding,
    };
  }

  async _saveToDynamo(db, meta) {
    const forceAll = meta.needsLegacyMigration || meta.version === 0;
    const nowIso = new Date().toISOString();
    const dayPrefix = nowIso.slice(0, 10);
    const nextVersion = meta.version + 1;

    const putOps = [];
    const deleteOps = [];

    // 1. STATE#CARDS
    const cardsData = extractCardsPartition(db);
    if (forceAll || sha256(JSON.stringify(cardsData)) !== meta.hashes.cards) {
      putOps.push(this._buildPartitionItem(PK_CARDS, SK_MAIN, cardsData));
    }

    // 2. STATE#BOTS
    const botsData = extractBotsPartition(db);
    if (forceAll || sha256(JSON.stringify(botsData)) !== meta.hashes.bots) {
      putOps.push(this._buildPartitionItem(PK_BOTS, SK_MAIN, botsData));
    }

    // 3. STATE#META
    const metaData = extractMetaPartition(db);
    if (forceAll || sha256(JSON.stringify(metaData)) !== meta.hashes.meta) {
      putOps.push(this._buildPartitionItem(PK_META, SK_MAIN, metaData));
    }

    // 4. STATE#BATTLES
    const battlesData = extractBattlesPartition(db);
    if (forceAll || sha256(JSON.stringify(battlesData)) !== meta.hashes.battles) {
      putOps.push(this._buildPartitionItem(PK_BATTLES, SK_ACTIVE, battlesData));
    }

    // 5. PLAYER#<telegram_id>
    const currentPlayers = extractPlayerItemsMap(db);
    for (const [pk, entry] of currentPlayers.entries()) {
      const nextHash = sha256(JSON.stringify(entry.data));
      if (forceAll || meta.playerHashes.get(pk) !== nextHash) {
        putOps.push(
          this._buildPartitionItem(pk, PLAYER_SK, entry.data, {
            player_id: entry.playerId,
            telegram_id: entry.telegramId,
          }),
        );
      }
    }
    for (const oldPk of meta.playerHashes.keys()) {
      if (!currentPlayers.has(oldPk)) {
        deleteOps.push({ pk: oldPk, sk: PLAYER_SK });
      }
    }

    // 6. Append-only LOGS#* batches (never written inside STATE#CONFIG)
    for (const [kind, logPk] of Object.entries(LOG_PARTITIONS)) {
      const arr = Array.isArray(db[kind]) ? db[kind] : [];
      if (arr.length === 0) continue;
      const seen = meta.loadedLogIds[kind] ?? new Set();
      const added = arr.filter((entry) => !seen.has(getLogEntryKey(kind, entry)));
      if (added.length === 0) continue;
      const chunks = chunkLogEntries(added);
      for (let i = 0; i < chunks.length; i += 1) {
        const rand = crypto.randomBytes(4).toString('hex');
        const sk = `BATCH#${dayPrefix}#${Date.now()}#${String(i).padStart(3, '0')}#${rand}`;
        putOps.push(
          this._buildPartitionItem(logPk, sk, chunks[i], {
            log_kind: kind,
            entry_count: chunks[i].length,
          }),
        );
      }
    }

    // 7. STATE#CONFIG (optimistic locking root item)
    const configData = extractConfigPartition(db);
    const configDirty = forceAll || sha256(JSON.stringify(configData)) !== meta.hashes.config;
    const anyDirty = configDirty || putOps.length > 0 || deleteOps.length > 0;
    if (!anyDirty) {
      return;
    }

    const configBuilt = this._buildPartitionItem(PK_CONFIG, SK_MAIN, configData, {
      version: nextVersion,
      schemaVersion: 2,
      ...(meta.needsLegacyMigration ? { migratedFromLegacy: true } : {}),
    });
    const configCondition =
      meta.version === 0
        ? { ConditionExpression: 'attribute_not_exists(pk)' }
        : {
            ConditionExpression: 'version = :expectedVersion',
            ExpressionAttributeValues: { ':expectedVersion': meta.version },
          };

    const totalOps = putOps.length + deleteOps.length + 1;

    try {
      if (totalOps <= MAX_TRANSACT_OPS) {
        const transactItems = [
          {
            Put: {
              TableName: this.tableName,
              Item: configBuilt.item,
              ...configCondition,
            },
          },
          ...putOps.map((op) => ({
            Put: {
              TableName: this.tableName,
              Item: op.item,
            },
          })),
          ...deleteOps.map((d) => ({
            Delete: {
              TableName: this.tableName,
              Key: { pk: d.pk, sk: d.sk },
            },
          })),
        ];
        await this.docClient.send(new TransactWriteCommand({ TransactItems: transactItems }));
        return;
      }

      // Large batch path (e.g. legacy migration or full season reset across >20 players)
      for (const op of putOps) {
        await this.docClient.send(
          new PutCommand({
            TableName: this.tableName,
            Item: op.item,
          }),
        );
      }
      for (const d of deleteOps) {
        await this.docClient.send(
          new DeleteCommand({
            TableName: this.tableName,
            Key: { pk: d.pk, sk: d.sk },
          }),
        );
      }
      await this.docClient.send(
        new PutCommand({
          TableName: this.tableName,
          Item: configBuilt.item,
          ...configCondition,
        }),
      );
    } catch (err) {
      if (!isConditionalConflict(err)) {
        logDynamoEvent('ERROR', 'savePartitioned', {
          tableName: this.tableName,
          totalOps,
          items: [
            { pk: PK_CONFIG, sk: SK_MAIN, rawBytes: configBuilt.rawBytes, storedBytes: configBuilt.storedBytes, encoding: configBuilt.encoding },
            ...putOps.map((o) => ({ pk: o.item.pk, sk: o.item.sk, rawBytes: o.rawBytes, storedBytes: o.storedBytes, encoding: o.encoding })),
          ].slice(0, 15),
          errorName: err?.name,
          message: err?.message,
        });
      }
      throw err;
    }
  }

  async runTransaction(fn, maxRetries = 4) {
    if (!this.docClient || !this.tableName) {
      return this.fallbackStore.runTransaction(fn);
    }

    let lastErr;
    for (let attempt = 0; attempt < maxRetries; attempt += 1) {
      const { db, meta } = await this._loadFromDynamo();
      const result = await fn(db);
      try {
        await this._saveToDynamo(db, meta);
        return result;
      } catch (err) {
        if (isConditionalConflict(err)) {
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
