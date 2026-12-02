import { describe, expect, it, beforeEach } from 'vitest';
import { createNewSave } from '../game/core/GameState';
import { validateSave } from '../utils/validation';
import { migrateSave, saveService } from '../services/saveService';
import { cozyLifeSaveService } from '../services/cozyLifeSaveService';
import { CHAPTERS } from '../data/chapters';
import { GATES, ZONES, COLLECTIBLE_SPAWNS, INTERACTABLES, PORTALS, TRAVEL_ISLANDS } from '../data/worldAreas';
import { isWalkable } from '../game/world/WorldManager';
import { EGG_DEFINITIONS } from '../data/eggDefinitions';

describe('save data', () => {
  it('a fresh save is valid', () => {
    expect(validateSave(createNewSave()).ok).toBe(true);
  });
  it('rejects broken data', () => {
    expect(validateSave({}).ok).toBe(false);
    const s = createNewSave() as unknown as Record<string, unknown>;
    s.creatures = { x: { id: 'y' } };
    expect(validateSave(s).ok).toBe(false);
  });
  it('migrates missing fields', () => {
    const s = createNewSave() as unknown as Record<string, unknown>;
    delete s.settings;
    delete s.habitat;
    const m = migrateSave(s as never);
    expect(m.settings.master).toBeGreaterThan(0);
    expect(m.habitat.objects).toEqual([]);
  });
});

describe('story data', () => {
  it('objective ids are unique', () => {
    const ids = CHAPTERS.flatMap((c) => [...c.objectives, ...(c.optional ?? [])].map((o) => o.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('only the last chapter is sealed', () => {
    expect(CHAPTERS.filter((c) => c.sealed).map((c) => c.id)).toEqual(['ch6']);
  });
});

describe('world layout', () => {
  it('story eggs, collectibles and interactables are reachable once their chapter opens', () => {
    for (const e of Object.values(EGG_DEFINITIONS)) {
      const ok = [0, 1, 2, 3].some((k) => isWalkable(e.position[0] + Math.cos(k * 1.6) * 1.3, e.position[1] + Math.sin(k * 1.6) * 1.3, 0.3, 'ch6'));
      expect(ok, e.id).toBe(true);
    }
    for (const c of COLLECTIBLE_SPAWNS) {
      const ok = [0, 1, 2, 3, 4, 5].some((k) => isWalkable(c.x + Math.cos(k) * 1.1, c.z + Math.sin(k) * 1.1, 0.3, 'ch6'));
      expect(ok, c.id).toBe(true);
    }
    for (const i of INTERACTABLES) {
      const ok = [0, 1, 2, 3, 4, 5].some((k) => isWalkable(i.x + Math.cos(k) * 1.2, i.z + Math.sin(k) * 1.2, 0.3, 'ch6'));
      expect(ok, i.id).toBe(true);
    }
  });
  it('locked gates block their paths in story mode and open in cozy mode', () => {
    for (const g of GATES) {
      expect(isWalkable(g.x, g.z, 0.3, 'ch1', [], 'story')).toBe(false);
      if (g.opensAt !== null) expect(isWalkable(g.x, g.z, 0.3, 'prologue', [], 'cozy')).toBe(true);
    }
    expect(ZONES.length).toBeGreaterThan(5);
  });
  it('portals and floating island landing spots are walkable', () => {
    for (const p of PORTALS) {
      expect(isWalkable(p.x, p.z, 0.3, 'ch6', [], 'story'), p.id).toBe(true);
      if (p.targetIslandId) {
        const dest = TRAVEL_ISLANDS.find((isl) => isl.id === p.targetIslandId);
        expect(dest, `${p.id}-target`).toBeDefined();
      }
    }
    for (const isl of TRAVEL_ISLANDS) {
      expect(isWalkable(isl.landing[0], isl.landing[1], 0.3, 'ch6', [], 'cozy'), isl.id).toBe(true);
      if (!isl.minChapter) expect(isWalkable(isl.landing[0], isl.landing[1], 0.3, 'prologue', [], 'story'), `${isl.id}-prologue`).toBe(true);
    }
  });
});

describe('dual mode saves & multi-sanctuary cozy storage', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });
  });

  it('validates both story and cozy saves', () => {
    const story = createNewSave('story');
    const cozy = createNewSave('cozy');
    expect(story.mode).toBe('story');
    expect(cozy.mode).toBe('cozy');
    expect(cozy.cozyWishes?.length).toBe(5);
    expect(validateSave(story).ok).toBe(true);
    expect(validateSave(cozy).ok).toBe(true);
  });

  it('migrates legacy saves without mode to story', () => {
    const legacy = createNewSave('story') as unknown as Record<string, unknown>;
    delete legacy.mode;
    delete legacy.autoDayCycle;
    const migrated = migrateSave(legacy as never);
    expect(migrated.mode).toBe('story');
    expect(migrated.autoDayCycle).toBe(false);
  });

  it('creates, renames, duplicates, deletes Cozy sanctuaries without touching Story save', () => {
    const storySave = createNewSave('story');
    storySave.story.chapterId = 'ch3';
    saveService.write(storySave);

    const s1 = createNewSave('cozy');
    s1.sanctuary = {
      id: 'sanc_alpha',
      name: 'Alpha Glade',
      environment: 'meadow',
      theme: 'moss_cream',
      weather: 'sunshine',
      autoWeather: true,
      habitatHappiness: 60,
      lastSimulatedAt: Date.now(),
      discoveredEggs: ['first_egg'],
      milestoneRewards: [],
    };
    expect(cozyLifeSaveService.saveSanctuary(s1)).toBe(true);
    expect(cozyLifeSaveService.listSanctuaries().length).toBe(1);

    expect(cozyLifeSaveService.renameSanctuary('sanc_alpha', 'Sunbeam Glade')).toBe(true);
    expect(cozyLifeSaveService.loadSanctuary('sanc_alpha')?.sanctuary?.name).toBe('Sunbeam Glade');

    const copy = cozyLifeSaveService.duplicateSanctuary('sanc_alpha', 'Crystal Twin');
    expect(copy?.sanctuary?.name).toBe('Crystal Twin');
    expect(cozyLifeSaveService.listSanctuaries().length).toBe(2);

    cozyLifeSaveService.deleteSanctuary('sanc_alpha');
    expect(cozyLifeSaveService.listSanctuaries().length).toBe(1);

    // Story save stays completely isolated and intact
    const reloadedStory = saveService.load('story');
    expect(reloadedStory?.story.chapterId).toBe('ch3');
  });

  it('migrates legacy single-slot Cozy save into multi-sanctuary store automatically', () => {
    const legacyCozy = createNewSave('cozy');
    localStorage.setItem('oddlings.save.cozy', JSON.stringify(legacyCozy));
    const list = cozyLifeSaveService.listSanctuaries();
    expect(list.length).toBe(1);
    expect(list[0].environment).toBe('meadow');
  });
});
