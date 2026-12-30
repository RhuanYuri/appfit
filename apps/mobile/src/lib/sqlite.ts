import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';
import { apiFetch } from './api';

export interface MobileOutboxMutation {
  clientMutationId: string;
  entityType:
    | 'workout_session_upsert'
    | 'workout_set_upsert'
    | 'rest_record_create'
    | 'workout_template_upsert';
  clientUpdatedAt: string;
  payload: Record<string, unknown>;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('pulsofit.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS local_kv_cache (
          key TEXT PRIMARY KEY,
          value_json TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sync_outbox (
          client_mutation_id TEXT PRIMARY KEY,
          entity_type TEXT NOT NULL,
          client_updated_at TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS local_timer_state (
          timer_key TEXT PRIMARY KEY,
          state_json TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

export function newUuid(): string {
  return Crypto.randomUUID();
}

export async function cacheSet<T>(key: string, value: T): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO local_kv_cache (key, value_json, updated_at) VALUES (?, ?, ?)',
    key,
    JSON.stringify(value),
    Date.now(),
  );
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value_json: string }>(
    'SELECT value_json FROM local_kv_cache WHERE key = ?',
    key,
  );
  return row ? (JSON.parse(row.value_json) as T) : null;
}

export async function timerStateSave(key: string, state: unknown): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO local_timer_state (timer_key, state_json, updated_at) VALUES (?, ?, ?)',
    key,
    JSON.stringify(state),
    Date.now(),
  );
}

export async function timerStateLoad<T>(key: string): Promise<T | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ state_json: string }>(
    'SELECT state_json FROM local_timer_state WHERE timer_key = ?',
    key,
  );
  return row ? (JSON.parse(row.state_json) as T) : null;
}

export async function enqueueMutation(
  entityType: MobileOutboxMutation['entityType'],
  payload: Record<string, unknown>,
): Promise<void> {
  const db = await getDb();
  const id = newUuid();
  await db.runAsync(
    'INSERT INTO sync_outbox (client_mutation_id, entity_type, client_updated_at, payload_json, created_at) VALUES (?, ?, ?, ?, ?)',
    id,
    entityType,
    new Date().toISOString(),
    JSON.stringify(payload),
    Date.now(),
  );
}

export async function getOutboxCount(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM sync_outbox');
  return row?.cnt ?? 0;
}

export async function flushMobileOutbox(): Promise<{ synced: number; remaining: number }> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    client_mutation_id: string;
    entity_type: MobileOutboxMutation['entityType'];
    client_updated_at: string;
    payload_json: string;
  }>('SELECT * FROM sync_outbox ORDER BY created_at ASC LIMIT 100');

  if (rows.length === 0) return { synced: 0, remaining: 0 };

  const mutations: MobileOutboxMutation[] = rows.map((r) => ({
    clientMutationId: r.client_mutation_id,
    entityType: r.entity_type,
    clientUpdatedAt: r.client_updated_at,
    payload: JSON.parse(r.payload_json),
  }));

  await apiFetch('/sync/push', {
    method: 'POST',
    body: JSON.stringify({ mutations }),
  });

  for (const r of rows) {
    await db.runAsync('DELETE FROM sync_outbox WHERE client_mutation_id = ?', r.client_mutation_id);
  }

  return { synced: rows.length, remaining: await getOutboxCount() };
}
