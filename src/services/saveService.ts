import type { SaveData, SaveMode } from '../types/save';
import { createNewSave, DEFAULT_SETTINGS, SAVE_VERSION } from '../game/core/GameState';
import { createInitialCozyWishes } from '../game/cozy/CozyManager';
import { validateSave } from '../utils/validation';
import { cozyLifeSaveService } from './cozyLifeSaveService';

const LEGACY_SAVE_KEY = 'oddlings.save';
const STORY_SAVE_KEY = 'oddlings.save.story';
const COZY_SAVE_KEY = 'oddlings.save.cozy';
const ACTIVE_MODE_KEY = 'oddlings.activeMode';
const META_KEY = 'oddlings.meta';
const IDB_NAME = 'oddlings_db';
const IDB_STORE = 'saves';

export function slotKey(mode: SaveMode): string {
  return mode === 'cozy' ? COZY_SAVE_KEY : STORY_SAVE_KEY;
}

export interface MetaData {
  /** Cinematics the player has seen at least once on this device (enables skipping). */
  seen: string[];
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function mirrorToIndexedDb(mode: SaveMode, payload: string): void {
  if (typeof indexedDB === 'undefined') return;
  try {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(payload, mode);
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
      }
    };
  } catch {
    /* ignore */
  }
}

function removeFromIndexedDb(mode: SaveMode): void {
  if (typeof indexedDB === 'undefined') return;
  try {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.close();
        return;
      }
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(mode);
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
      }
    };
  } catch {
    /* ignore */
  }
}

/** Bring older save versions up to date. Each step only adds/renames fields. */
export function migrateSave(raw: SaveData): SaveData {
  const mode: SaveMode = raw.mode === 'cozy' ? 'cozy' : 'story';
  const fresh = createNewSave(mode);
  const s: SaveData = { ...fresh, ...raw, mode };
  s.autoDayCycle = typeof raw.autoDayCycle === 'boolean' ? raw.autoDayCycle : mode === 'cozy';
  s.settings = { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) };
  s.inventory = { ...fresh.inventory, ...(raw.inventory ?? {}) };
  s.story = { ...fresh.story, ...(raw.story ?? {}) };
  s.world = { ...fresh.world, ...(raw.world ?? {}) };
  s.habitat = { ...fresh.habitat, ...(raw.habitat ?? {}) };
  if (mode === 'cozy') {
    if (!Array.isArray(raw.cozyWishes)) s.cozyWishes = createInitialCozyWishes();
    s.sanctuary = { ...fresh.sanctuary!, ...(raw.sanctuary ?? {}) };
  } else {
    delete s.sanctuary;
  }
  // repair creature order against the creature map
  s.creatureOrder = (s.creatureOrder ?? []).filter((id, i, arr) => s.creatures[id] && arr.indexOf(id) === i);
  for (const id of Object.keys(s.creatures)) if (!s.creatureOrder.includes(id)) s.creatureOrder.push(id);
  s.version = SAVE_VERSION;
  return s;
}

function readRawSlot(mode: SaveMode): string | null {
  const key = slotKey(mode);
  const direct = safeGet(key);
  if (direct) return direct;
  if (mode === 'story') {
    const legacy = safeGet(LEGACY_SAVE_KEY);
    if (legacy) {
      safeSet(STORY_SAVE_KEY, legacy);
      safeRemove(LEGACY_SAVE_KEY);
      return legacy;
    }
  }
  return null;
}

export const saveService = {
  getActiveMode(): SaveMode {
    return safeGet(ACTIVE_MODE_KEY) === 'cozy' ? 'cozy' : 'story';
  },

  setActiveMode(mode: SaveMode): void {
    safeSet(ACTIVE_MODE_KEY, mode);
  },

  hasSave(mode?: SaveMode): boolean {
    const m = mode ?? this.getActiveMode();
    if (m === 'cozy') return cozyLifeSaveService.hasAnySanctuary() || !!readRawSlot('cozy');
    return !!readRawSlot(m);
  },

  load(mode?: SaveMode): SaveData | null {
    const m = mode ?? this.getActiveMode();
    if (m === 'cozy') {
      const fromMulti = cozyLifeSaveService.loadSanctuary();
      if (fromMulti) return fromMulti;
    }
    const raw = readRawSlot(m);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      const migrated = migrateSave(parsed);
      const v = validateSave(migrated);
      if (!v.ok) {
        console.warn('[oddlings] save failed validation', v.errors);
        return null;
      }
      return migrated;
    } catch (e) {
      console.warn('[oddlings] could not parse save', e);
      return null;
    }
  },

  write(save: SaveData): boolean {
    const mode: SaveMode = save.mode === 'cozy' ? 'cozy' : 'story';
    if (mode === 'cozy') {
      this.setActiveMode('cozy');
      return cozyLifeSaveService.saveSanctuary(save);
    }
    const payload = JSON.stringify({ ...save, mode, version: SAVE_VERSION, updatedAt: Date.now() });
    this.setActiveMode(mode);
    const ok = safeSet(slotKey(mode), payload);
    mirrorToIndexedDb(mode, payload);
    return ok;
  },

  clear(mode?: SaveMode): void {
    const m = mode ?? this.getActiveMode();
    if (m === 'cozy') {
      const activeId = cozyLifeSaveService.getActiveSanctuaryId();
      if (activeId) cozyLifeSaveService.deleteSanctuary(activeId);
      else cozyLifeSaveService.clearAllSanctuaries();
      removeFromIndexedDb('cozy');
      return;
    }
    safeRemove(slotKey(m));
    if (m === 'story') safeRemove(LEGACY_SAVE_KEY);
    removeFromIndexedDb(m);
  },

  exportString(save: SaveData): string {
    return JSON.stringify({ format: 'oddlings-save', exportedAt: new Date().toISOString(), data: save }, null, 2);
  },

  importString(text: string): { ok: true; save: SaveData } | { ok: false; errors: string[] } {
    try {
      const parsed = JSON.parse(text);
      const data = parsed?.format === 'oddlings-save' ? parsed.data : parsed;
      if (typeof data?.version !== 'number') return { ok: false, errors: ['This file has no Oddlings save version.'] };
      if (data.version > SAVE_VERSION) return { ok: false, errors: [`Save version ${data.version} is newer than this game (v${SAVE_VERSION}).`] };
      const migrated = migrateSave(data);
      const v = validateSave(migrated);
      if (!v.ok) return { ok: false, errors: v.errors.slice(0, 6) };
      return { ok: true, save: migrated };
    } catch {
      return { ok: false, errors: ['The file is not valid JSON.'] };
    }
  },

  getMeta(): MetaData {
    try {
      const m = JSON.parse(safeGet(META_KEY) ?? '{}');
      return { seen: Array.isArray(m.seen) ? m.seen : [] };
    } catch {
      return { seen: [] };
    }
  },

  markSeen(id: string): void {
    const m = this.getMeta();
    if (!m.seen.includes(id)) safeSet(META_KEY, JSON.stringify({ ...m, seen: [...m.seen, id] }));
  },

  hasSeen(id: string): boolean {
    return this.getMeta().seen.includes(id);
  },
};
