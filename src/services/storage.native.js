import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'hydroquest.db';
const STATE_KEY = 'hydroquest.state';

let databasePromise = null;

function getDatabase() {
  if (!databasePromise) {
    databasePromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await db.execAsync(
        'PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS app_kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at INTEGER NOT NULL);',
      );
      return db;
    })().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

export async function loadStoredState() {
  try {
    const db = await getDatabase();
    const row = await db.getFirstAsync('SELECT value FROM app_kv WHERE key = ?', STATE_KEY);
    if (!row || typeof row.value !== 'string') return { state: null, error: null };
    try {
      return { state: JSON.parse(row.value), error: null };
    } catch (parseError) {
      return { state: null, error: 'Saved progress was corrupted and could not be read.' };
    }
  } catch (error) {
    return { state: null, error: `Could not read saved progress: ${error?.message || 'database error'}` };
  }
}

export async function saveStoredState(state) {
  try {
    const db = await getDatabase();
    await db.runAsync(
      'INSERT INTO app_kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
      STATE_KEY,
      JSON.stringify(state),
      Date.now(),
    );
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.message || 'Could not save progress.' };
  }
}

export async function clearStoredState() {
  try {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM app_kv WHERE key = ?', STATE_KEY);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.message || 'Could not clear saved progress.' };
  }
}
