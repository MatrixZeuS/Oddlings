import type { SaveData } from '../types/save';
import { createNewSave, DEFAULT_SETTINGS, SAVE_VERSION } from '../game/core/GameState';
import { validateSave } from '../utils/validation';

const SAVE_KEY = 'oddlings.save';
const META_KEY = 'oddlings.meta';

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

/** Bring older save versions up to date. Each step only adds/renames fields. */
export function migrateSave(raw: SaveData): SaveData {
  const fresh = createNewSave();
  const s: SaveData = { ...fresh, ...raw };
  s.settings = { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) };
  s.inventory = { ...fresh.inventory, ...(raw.inventory ?? {}) };
  s.story = { ...fresh.story, ...(raw.story ?? {}) };
  s.world = { ...fresh.world, ...(raw.world ?? {}) };
  s.habitat = { ...fresh.habitat, ...(raw.habitat ?? {}) };
  // repair creature order against the creature map
  s.creatureOrder = (s.creatureOrder ?? []).filter((id, i, arr) => s.creatures[id] && arr.indexOf(id) === i);
  for (const id of Object.keys(s.creatures)) if (!s.creatureOrder.includes(id)) s.creatureOrder.push(id);
  s.version = SAVE_VERSION;
  return s;
}

export const saveService = {
  hasSave(): boolean {
    return !!safeGet(SAVE_KEY);
  },

  load(): SaveData | null {
    const raw = safeGet(SAVE_KEY);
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
    return safeSet(SAVE_KEY, JSON.stringify({ ...save, version: SAVE_VERSION, updatedAt: Date.now() }));
  },

  clear(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* ignore */
    }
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
