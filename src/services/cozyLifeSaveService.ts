import type {
  ActiveSanctuaryEnvironment,
  CozySanctuaryMeta,
  SanctuaryTheme,
  SaveData,
} from '../types/save';
import { SAVE_VERSION } from '../game/core/GameState';
import { validateSave } from '../utils/validation';
import { computeHabitatHappiness, sanctuaryDayCount } from '../game/cozy/CozySimulation';
import { migrateSave } from './saveService';

const SANCTUARIES_KEY = 'oddlings.cozy.sanctuaries.v1';
const ACTIVE_SANCTUARY_KEY = 'oddlings.cozy.activeSanctuaryId';
const LEGACY_COZY_KEY = 'oddlings.save.cozy';
const IDB_NAME = 'oddlings_db';
const IDB_STORE = 'saves';
const IDB_COZY_KEY = 'cozy_sanctuaries_v1';

interface CozySanctuaryStore {
  version: number;
  activeId: string | null;
  order: string[];
  saves: Record<string, SaveData>;
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, val: string): boolean {
  try {
    localStorage.setItem(key, val);
    return true;
  } catch {
    return false;
  }
}

function mirrorStoreToIndexedDb(payload: string): void {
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
        tx.objectStore(IDB_STORE).put(payload, IDB_COZY_KEY);
        tx.oncomplete = () => db.close();
      } catch {
        db.close();
      }
    };
  } catch {
    /* ignore */
  }
}

function emptyStore(): CozySanctuaryStore {
  return { version: 1, activeId: null, order: [], saves: {} };
}

function normalizeSaveToSanctuary(raw: SaveData, fallbackId?: string): SaveData {
  const migrated = migrateSave({ ...raw, mode: 'cozy' });
  const env: ActiveSanctuaryEnvironment =
    migrated.sanctuary?.environment && ['meadow', 'mushroom', 'crystal'].includes(migrated.sanctuary.environment)
      ? migrated.sanctuary.environment
      : 'meadow';
  const theme: SanctuaryTheme = migrated.sanctuary?.theme ?? 'moss_cream';
  const id = migrated.sanctuary?.id || fallbackId || `sanc_${migrated.createdAt.toString(36)}`;
  migrated.sanctuary = {
    id,
    name: migrated.sanctuary?.name?.trim() || 'Whispering Sanctuary',
    environment: env,
    theme,
    weather: migrated.sanctuary?.weather ?? 'sunshine',
    autoWeather: migrated.sanctuary?.autoWeather ?? true,
    habitatHappiness: computeHabitatHappiness(migrated.habitat.objects, env),
    lastSimulatedAt: migrated.sanctuary?.lastSimulatedAt ?? migrated.updatedAt ?? Date.now(),
    discoveredEggs: Array.isArray(migrated.sanctuary?.discoveredEggs) ? migrated.sanctuary.discoveredEggs : [],
    milestoneRewards: Array.isArray(migrated.sanctuary?.milestoneRewards) ? migrated.sanctuary.milestoneRewards : [],
  };
  return migrated;
}

function readStore(): CozySanctuaryStore {
  const raw = safeGet(SANCTUARIES_KEY);
  let store = emptyStore();
  let needsWrite = false;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<CozySanctuaryStore>;
      if (parsed && typeof parsed === 'object' && parsed.saves) {
        const saves: Record<string, SaveData> = {};
        const order: string[] = [];
        for (const [id, s] of Object.entries(parsed.saves)) {
          const normalized = normalizeSaveToSanctuary(s, id);
          if (validateSave(normalized).ok) {
            saves[id] = normalized;
            order.push(id);
          }
        }
        const preferredOrder = (parsed.order ?? []).filter((id) => saves[id]);
        for (const id of order) if (!preferredOrder.includes(id)) preferredOrder.push(id);
        store = {
          version: 1,
          activeId: parsed.activeId && saves[parsed.activeId] ? parsed.activeId : preferredOrder[0] ?? null,
          order: preferredOrder,
          saves,
        };
      }
    } catch {
      store = emptyStore();
    }
  }

  // Migrate legacy single-slot Cozy save if present and not yet imported
  const legacyRaw = safeGet(LEGACY_COZY_KEY);
  if (legacyRaw && store.order.length === 0) {
    try {
      const parsed = JSON.parse(legacyRaw);
      const normalized = normalizeSaveToSanctuary(parsed);
      if (validateSave(normalized).ok) {
        const sid = normalized.sanctuary!.id;
        store.saves[sid] = normalized;
        store.order.push(sid);
        store.activeId = sid;
        needsWrite = true;
      }
    } catch {
      /* ignore corrupt legacy */
    }
  }

  const persistedActive = safeGet(ACTIVE_SANCTUARY_KEY);
  if (persistedActive && store.saves[persistedActive]) {
    store.activeId = persistedActive;
  }

  if (needsWrite) writeStore(store);
  return store;
}

function writeStore(store: CozySanctuaryStore): boolean {
  const payload = JSON.stringify(store);
  const ok = safeSet(SANCTUARIES_KEY, payload);
  if (store.activeId) safeSet(ACTIVE_SANCTUARY_KEY, store.activeId);
  mirrorStoreToIndexedDb(payload);
  return ok;
}

export function buildSanctuaryMeta(save: SaveData): CozySanctuaryMeta {
  const s = normalizeSaveToSanctuary(save);
  const cfg = s.sanctuary!;
  const creatureCount = Object.values(s.creatures).filter((c) => c.named).length || s.creatureOrder.length;
  return {
    id: cfg.id,
    name: cfg.name,
    environment: cfg.environment,
    theme: cfg.theme,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
    creatureCount,
    dayCount: sanctuaryDayCount(s.createdAt),
    habitatHappiness: computeHabitatHappiness(s.habitat.objects, cfg.environment),
  };
}

export const cozyLifeSaveService = {
  listSanctuaries(): CozySanctuaryMeta[] {
    const store = readStore();
    return store.order
      .map((id) => store.saves[id])
      .filter((s): s is SaveData => !!s)
      .map(buildSanctuaryMeta)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },

  hasAnySanctuary(): boolean {
    return readStore().order.length > 0;
  },

  getActiveSanctuaryId(): string | null {
    return readStore().activeId;
  },

  setActiveSanctuaryId(id: string | null): void {
    const store = readStore();
    store.activeId = id && store.saves[id] ? id : store.order[0] ?? null;
    if (store.activeId) safeSet(ACTIVE_SANCTUARY_KEY, store.activeId);
    writeStore(store);
  },

  loadSanctuary(id?: string): SaveData | null {
    const store = readStore();
    const targetId = id ?? store.activeId ?? store.order[0];
    if (!targetId) return null;
    const found = store.saves[targetId];
    return found ? structuredClone(found) : null;
  },

  saveSanctuary(save: SaveData): boolean {
    const store = readStore();
    const normalized = normalizeSaveToSanctuary({ ...save, mode: 'cozy', version: SAVE_VERSION, updatedAt: Date.now() });
    const id = normalized.sanctuary!.id;
    store.saves[id] = normalized;
    if (!store.order.includes(id)) store.order.unshift(id);
    store.activeId = id;
    safeSet(LEGACY_COZY_KEY, JSON.stringify(normalized));
    return writeStore(store);
  },

  renameSanctuary(id: string, rawName: string): boolean {
    const name = rawName.trim().slice(0, 32);
    if (!name) return false;
    const store = readStore();
    const s = store.saves[id];
    if (!s || !s.sanctuary) return false;
    s.sanctuary.name = name;
    s.updatedAt = Date.now();
    if (store.activeId === id) safeSet(LEGACY_COZY_KEY, JSON.stringify(s));
    return writeStore(store);
  },

  duplicateSanctuary(id: string, customName?: string): SaveData | null {
    const store = readStore();
    const src = store.saves[id];
    if (!src) return null;
    const now = Date.now();
    const newId = `sanc_${now.toString(36)}_${Math.floor(Math.random() * 999).toString(36)}`;
    const copy = normalizeSaveToSanctuary(structuredClone(src), newId);
    copy.createdAt = now;
    copy.updatedAt = now;
    copy.sanctuary!.id = newId;
    copy.sanctuary!.name = (customName?.trim() || `${src.sanctuary?.name ?? 'Sanctuary'} Copy`).slice(0, 32);
    copy.sanctuary!.lastSimulatedAt = now;
    store.saves[newId] = copy;
    store.order.unshift(newId);
    store.activeId = newId;
    writeStore(store);
    return structuredClone(copy);
  },

  deleteSanctuary(id: string): void {
    const store = readStore();
    if (!store.saves[id]) return;
    delete store.saves[id];
    store.order = store.order.filter((x) => x !== id);
    if (store.activeId === id) {
      store.activeId = store.order[0] ?? null;
    }
    if (store.order.length === 0) {
      try {
        localStorage.removeItem(LEGACY_COZY_KEY);
      } catch {
        /* ignore */
      }
    } else if (store.activeId && store.saves[store.activeId]) {
      safeSet(LEGACY_COZY_KEY, JSON.stringify(store.saves[store.activeId]));
    }
    writeStore(store);
  },

  clearAllSanctuaries(): void {
    writeStore(emptyStore());
    try {
      localStorage.removeItem(LEGACY_COZY_KEY);
      localStorage.removeItem(ACTIVE_SANCTUARY_KEY);
    } catch {
      /* ignore */
    }
  },
};
