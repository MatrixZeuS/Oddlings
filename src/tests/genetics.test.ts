import { describe, expect, it } from 'vitest';
import { inherit, influenceProbability } from '../game/genetics/InheritanceEngine';
import { normalizeGenome, areCloseRelatives, growthStage } from '../game/genetics/GeneticTraits';
import { createCreatureRecord, rollFromDefinition } from '../game/creatures/CreatureFactory';
import { EGG_DEFINITIONS } from '../data/eggDefinitions';
import { MATERIALS } from '../data/materials';
import type { Creature } from '../types/creature';

function mk(id: string, defId: string, seed: number, parents: [string, string] | null = null): Creature {
  const r = rollFromDefinition(EGG_DEFINITIONS[defId], seed);
  const c = createCreatureRecord({ id, eggId: 'e' + id, genome: r.genome, personality: r.personality, species: r.species, discovery: 'story', areaId: 'x', parentIds: parents, generation: 1, position: [0, 0] });
  c.named = true;
  c.name = id;
  c.growth = 120;
  return c;
}

describe('authored eggs', () => {
  it('roll only traits from their valid pool', () => {
    for (let seed = 1; seed < 200; seed++) {
      const def = EGG_DEFINITIONS.hollow_egg;
      const { genome, personality } = rollFromDefinition(def, seed);
      expect(def.pool.body).toContain(genome.body);
      expect(def.pool.ear).toContain(genome.ear);
      expect(def.pool.mainColors).toContain(genome.mainColor);
      expect(def.pool.personalities).toContain(personality);
    }
  });
  it('are deterministic for a seed', () => {
    expect(rollFromDefinition(EGG_DEFINITIONS.first_egg, 42)).toEqual(rollFromDefinition(EGG_DEFINITIONS.first_egg, 42));
  });
  it('cloud_egg and shadow_egg roll valid Cloud-type and Dark-type traits and breed cleanly', () => {
    for (let seed = 1; seed < 80; seed++) {
      const cloud = rollFromDefinition(EGG_DEFINITIONS.cloud_egg, seed);
      expect(EGG_DEFINITIONS.cloud_egg.pool.wing).toContain(cloud.genome.wing);
      expect(EGG_DEFINITIONS.cloud_egg.pool.pattern).toContain(cloud.genome.pattern);
      const shadow = rollFromDefinition(EGG_DEFINITIONS.shadow_egg, seed);
      expect(EGG_DEFINITIONS.shadow_egg.pool.horn).toContain(shadow.genome.horn);
      expect(EGG_DEFINITIONS.shadow_egg.pool.wing).toContain(shadow.genome.wing);
      expect(EGG_DEFINITIONS.shadow_egg.pool.pattern).toContain(shadow.genome.pattern);
    }
    const cloudParent = mk('CloudP', 'cloud_egg', 11);
    const shadowParent = mk('ShadowP', 'shadow_egg', 22);
    for (let seed = 0; seed < 60; seed++) {
      const { genome } = inherit(cloudParent, shadowParent, { cloud_bloom: 1, moonpetal: 1 }, seed);
      expect(normalizeGenome(genome).notes).toHaveLength(0);
    }
  });
});

describe('inheritance engine', () => {
  const a = mk('A', 'first_egg', 3);
  const b = mk('B', 'hollow_egg', 9);
  it('is deterministic for a seed', () => {
    expect(inherit(a, b, { moonpetal: 1 }, 77)).toEqual(inherit(a, b, { moonpetal: 1 }, 77));
  });
  it('takes discrete traits from one of the parents (unless a material or mutation says otherwise)', () => {
    for (let seed = 0; seed < 300; seed++) {
      const { genome, report } = inherit(a, b, {}, seed);
      const src = report.sources.body!;
      if (src.kind === 'parentA') expect(genome.body).toBe(a.genome.body);
      if (src.kind === 'parentB') expect(genome.body).toBe(b.genome.body);
      if (report.sources.ear?.kind === 'parentA') expect(genome.ear === a.genome.ear || genome.ear === 'round' || genome.ear === 'pointed').toBe(true);
    }
  });
  it('mixes both parents across many offspring (not a recolour of one parent)', () => {
    let fromA = 0;
    let fromB = 0;
    for (let seed = 0; seed < 200; seed++) {
      const { report } = inherit(a, b, {}, seed);
      for (const s of Object.values(report.sources)) {
        if (s?.kind === 'parentA') fromA++;
        if (s?.kind === 'parentB') fromB++;
      }
    }
    expect(fromA).toBeGreaterThan(300);
    expect(fromB).toBeGreaterThan(300);
  });
  it('honours guaranteed material influences', () => {
    for (let seed = 0; seed < 100; seed++) {
      const { genome } = inherit(a, b, { moonpetal: 2 }, seed);
      expect(genome.special).toContain('glow');
      // glowmarks is guaranteed unless a rare starfreckles mutation overrides the pattern
      expect(['glowmarks', 'starfreckles']).toContain(genome.pattern);
      const { genome: g2 } = inherit(a, b, { crystal_shard: 2 }, seed);
      expect(g2.horn).toBe('crystal');
    }
  });
  it('material probabilities stack per unit', () => {
    const inf = MATERIALS.sunstone.influences[0];
    expect(influenceProbability(inf, 2)).toBeGreaterThan(influenceProbability(inf, 1));
    expect(influenceProbability(inf, 0)).toBe(0);
  });
  it('records materials used and keeps genomes valid', () => {
    for (let seed = 0; seed < 200; seed++) {
      const { genome, report } = inherit(a, b, { cloud_bloom: 1, crystal_shard: 1 }, seed);
      expect(report.materials).toEqual({ cloud_bloom: 1, crystal_shard: 1 });
      expect(normalizeGenome(genome).notes).toHaveLength(0);
      expect(genome.size).toBeGreaterThanOrEqual(0.88);
      expect(genome.size).toBeLessThanOrEqual(1.12);
    }
  });
});

describe('family rules', () => {
  it('detects close relatives', () => {
    const a = mk('A', 'first_egg', 1);
    const b = mk('B', 'hollow_egg', 2);
    const c = mk('C', 'crystal_egg', 3, ['A', 'B']);
    const d = mk('D', 'crystal_egg', 4, ['A', 'B']);
    expect(areCloseRelatives(a, c)).toBe(true);
    expect(areCloseRelatives(c, d)).toBe(true);
    expect(areCloseRelatives(a, b)).toBe(false);
  });
  it('derives growth stages', () => {
    expect(growthStage(0)).toBe('hatchling');
    expect(growthStage(40)).toBe('youngling');
    expect(growthStage(100)).toBe('mature');
  });
});
