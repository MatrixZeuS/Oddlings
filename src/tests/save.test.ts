import { describe, expect, it } from 'vitest';
import { createNewSave } from '../game/core/GameState';
import { validateSave } from '../utils/validation';
import { migrateSave } from '../services/saveService';
import { CHAPTERS } from '../data/chapters';
import { GATES, ZONES, COLLECTIBLE_SPAWNS, INTERACTABLES } from '../data/worldAreas';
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
  it('locked gates block their paths', () => {
    for (const g of GATES) expect(isWalkable(g.x, g.z, 0.3, 'ch1')).toBe(false);
    expect(ZONES.length).toBeGreaterThan(5);
  });
});
