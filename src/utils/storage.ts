import type { AppState } from '../types';
import { createInitialState } from '../data/seedData';
import { validateImportedState } from './exportBackup';

const STORAGE_KEY = 'preppulse_state_v1';
const IDB_NAME = 'preppulse_db';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'latest';

function openIDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadStateFromStorage(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      saveStateToStorage(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    const validated = validateImportedState(parsed);
    if (validated.ok) return validated.state;
  } catch {
    // Fallback cleanly to initial seeded state
  }
  const initial = createInitialState();
  saveStateToStorage(initial);
  return initial;
}

export function saveStateToStorage(state: AppState): void {
  const stamped: AppState = {
    ...state,
    lastUpdatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
  } catch (err) {
    console.warn('localStorage write failed:', err);
  }
  void mirrorStateToIDB(stamped);
}

export async function mirrorStateToIDB(state: AppState): Promise<boolean> {
  const db = await openIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(state, IDB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function checkIDBMirrorTimestamp(): Promise<string | null> {
  const db = await openIDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        const res = req.result as AppState | undefined;
        resolve(res?.lastUpdatedAt ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
