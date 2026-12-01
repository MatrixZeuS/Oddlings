import { createInitialGameState } from '../data/seedData';
import { applyOfflineProgress } from '../game/needs/needsEngine';
import { GameState } from '../types/gameState';
import { validateImportedGameState } from '../utils/validation';

const DB_NAME = 'oddlings_save_db';
const STORE_NAME = 'saves';
const SAVE_KEY = 'primary_save_v1';
const LOCAL_MIRROR_KEY = 'oddlings_save_mirror_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveGameState(state: GameState): Promise<void> {
  const stamped: GameState = {
    ...state,
    lastSavedAt: Date.now(),
  };
  try {
    localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(stamped));
  } catch {
    // Ignore storage quota issues on fallback mirror
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(stamped, SAVE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // localStorage mirror already saved
  }
}

export async function loadSavedGameState(): Promise<GameState | null> {
  let raw: unknown = null;

  try {
    const db = await openDatabase();
    raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SAVE_KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Fall back to localStorage mirror
  }

  if (!raw) {
    try {
      const str = localStorage.getItem(LOCAL_MIRROR_KEY);
      if (str) raw = JSON.parse(str);
    } catch {
      raw = null;
    }
  }

  if (!validateImportedGameState(raw)) {
    return null;
  }

  const now = Date.now();
  const elapsedSeconds = Math.max(0, (now - (raw.lastSavedAt || now)) / 1000);
  const adjustedCreatures = applyOfflineProgress(raw.creatures, elapsedSeconds);

  return {
    ...raw,
    creatures: adjustedCreatures,
  };
}

export function hasSavedGameSync(): boolean {
  try {
    const str = localStorage.getItem(LOCAL_MIRROR_KEY);
    if (!str) return false;
    const parsed = JSON.parse(str);
    return validateImportedGameState(parsed);
  } catch {
    return false;
  }
}

export async function clearSavedGame(): Promise<GameState> {
  try {
    localStorage.removeItem(LOCAL_MIRROR_KEY);
  } catch {
    // ignore
  }
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(SAVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // ignore
  }
  const fresh = createInitialGameState();
  return fresh;
}

export function exportGameStateJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function parseAndValidateSaveImport(jsonText: string): GameState | null {
  try {
    const parsed = JSON.parse(jsonText);
    if (!validateImportedGameState(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}
