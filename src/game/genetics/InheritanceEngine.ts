import type { Genome, GeneKey, GeneSource, InheritanceReport, SpecialTrait } from '../../types/genetics';
import type { Creature, Personality } from '../../types/creature';
import type { MaterialId } from '../../types/save';
import { MATERIALS, type MaterialInfluence } from '../../data/materials';
import { ALL_PERSONALITIES } from '../../data/personalities';
import { createRng, pick, type Rng } from '../../utils/random';
import { mixHex } from '../../utils/color';
import { normalizeGenome } from './GeneticTraits';
import { rollMutation } from './MutationEngine';

export type MaterialRecipe = Partial<Record<MaterialId, number>>;

export interface InheritanceResult {
  genome: Genome;
  personality: Personality;
  report: InheritanceReport;
}

const RARE_SPECIALS: SpecialTrait[] = ['heterochromia', 'shimmer', 'twin_tail'];

/** Probability that an influence triggers given `n` units of the material. */
export function influenceProbability(inf: MaterialInfluence, n: number): number {
  if (n <= 0) return 0;
  if ('guaranteeAt' in inf && inf.guaranteeAt && n >= inf.guaranteeAt) return 1;
  return 1 - Math.pow(1 - inf.chance, n);
}

function pickParent<T>(rng: Rng, a: T, b: T): [T, GeneSource] {
  return rng() < 0.5 ? [a, { kind: 'parentA' }] : [b, { kind: 'parentB' }];
}

/**
 * Combine two parent genomes plus wild materials into a new, valid genome.
 * Deterministic for a given seed, so a crafted egg always hatches the same creature.
 */
export function inherit(a: Creature, b: Creature, recipe: MaterialRecipe, seed: number): InheritanceResult {
  const rng = createRng(seed);
  const ga = a.genome;
  const gb = b.genome;
  const sources: InheritanceReport['sources'] = {};
  const set = <K extends GeneKey>(key: K, src: GeneSource) => {
    sources[key] = src;
  };

  // 1. Discrete genes: each one comes from one of the parents.
  const [body, sBody] = pickParent(rng, ga.body, gb.body);
  const [ear, sEar] = pickParent(rng, ga.ear, gb.ear);
  const [tail, sTail] = pickParent(rng, ga.tail, gb.tail);
  const [horn, sHorn] = pickParent(rng, ga.horn, gb.horn);
  const [wing, sWing] = pickParent(rng, ga.wing, gb.wing);
  const [pattern, sPattern] = pickParent(rng, ga.pattern, gb.pattern);
  set('body', sBody); set('ear', sEar); set('tail', sTail); set('horn', sHorn); set('wing', sWing); set('pattern', sPattern);

  // 2. Colours: one parent's coat, or a blend; secondary colour tends to come from the other parent.
  let mainColor: string;
  let secondaryColor: string;
  const r = rng();
  if (r < 0.4) {
    mainColor = ga.mainColor; set('mainColor', { kind: 'parentA' });
    secondaryColor = gb.secondaryColor; set('secondaryColor', { kind: 'parentB' });
  } else if (r < 0.8) {
    mainColor = gb.mainColor; set('mainColor', { kind: 'parentB' });
    secondaryColor = ga.secondaryColor; set('secondaryColor', { kind: 'parentA' });
  } else {
    mainColor = mixHex(ga.mainColor, gb.mainColor, 0.35 + rng() * 0.3); set('mainColor', { kind: 'blend' });
    const [sec, sSec] = pickParent(rng, ga.secondaryColor, gb.secondaryColor);
    secondaryColor = sec; set('secondaryColor', sSec);
  }
  const [eyeColor, sEye] = pickParent(rng, ga.eyeColor, gb.eyeColor);
  set('eyeColor', sEye);
  const size = (ga.size + gb.size) / 2 + (rng() - 0.5) * 0.08;
  set('size', { kind: 'blend' });

  // 3. Special traits: each parent's trait has a chance to pass on (rare ones less often).
  const specials: InheritanceReport['specials'] = [];
  const special: SpecialTrait[] = [];
  const passOn = (list: SpecialTrait[], src: GeneSource) => {
    for (const t of list) {
      if (special.includes(t)) continue;
      const p = RARE_SPECIALS.includes(t) ? 0.35 : 0.5;
      if (rng() < p) {
        special.push(t);
        specials.push({ trait: t, source: src });
      }
    }
  };
  passOn(ga.special, { kind: 'parentA' });
  passOn(gb.special, { kind: 'parentB' });

  const genome: Genome = { body, mainColor, secondaryColor, eyeColor, pattern, ear, tail, horn, wing, special, size };
  if (special.includes('heterochromia')) {
    genome.eyeColor2 = ga.eyeColor2 ?? gb.eyeColor2 ?? '#2BA7B0';
  }

  // 4. Wild materials: each material has specific, documented influences.
  const materials: Record<string, number> = {};
  const applyInfluence = (mat: MaterialId, inf: MaterialInfluence, n: number) => {
    const src: GeneSource = { kind: 'material', material: mat };
    switch (inf.gene) {
      case 'pattern': genome.pattern = inf.value; set('pattern', src); break;
      case 'ear': genome.ear = inf.value; set('ear', src); break;
      case 'horn': genome.horn = inf.value; set('horn', src); break;
      case 'tail': genome.tail = inf.value; set('tail', src); break;
      case 'wing': genome.wing = inf.value; set('wing', src); break;
      case 'special':
        if (!genome.special.includes(inf.value)) {
          genome.special.push(inf.value);
          specials.push({ trait: inf.value, source: src });
        }
        break;
      case 'tint': {
        const strength = Math.min(0.9, inf.strength * (n > 1 ? 1.2 : 1));
        if (inf.target === 'main') { genome.mainColor = mixHex(genome.mainColor, inf.color, strength); set('mainColor', src); }
        if (inf.target === 'secondary') { genome.secondaryColor = mixHex(genome.secondaryColor, inf.color, strength); set('secondaryColor', src); }
        if (inf.target === 'eye') { genome.eyeColor = mixHex(genome.eyeColor, inf.color, strength); set('eyeColor', src); }
        break;
      }
    }
  };
  const entries = (Object.entries(recipe) as [MaterialId, number][]).filter(([, n]) => n > 0);
  const guaranteed: [MaterialId, MaterialInfluence, number][] = [];
  for (const [mat, n] of entries) {
    materials[mat] = n;
    for (const inf of MATERIALS[mat].influences) {
      const p = influenceProbability(inf, n);
      if (p >= 1) guaranteed.push([mat, inf, n]);
      else if (rng() < p) applyInfluence(mat, inf, n);
    }
  }
  // Guaranteed influences always win over random ones.
  for (const [mat, inf, n] of guaranteed) applyInfluence(mat, inf, n);
  if (genome.special.includes('nocturnal')) genome.eyeColor = mixHex(genome.eyeColor, '#6B4FA8', 0.5);

  // 5. Rare mutation.
  const mutations: string[] = [];
  const m = rollMutation(genome, rng, entries.length);
  if (m) {
    mutations.push(m);
    const id = genome.special[genome.special.length - 1];
    if (RARE_SPECIALS.includes(id)) specials.push({ trait: id, source: { kind: 'mutation' } });
    if (m.startsWith('Starlight')) set('pattern', { kind: 'mutation' });
  }

  // 6. Personality.
  let personality: Personality;
  const pr = rng();
  if (pr < 0.45) { personality = a.personality; set('personality', { kind: 'parentA' }); }
  else if (pr < 0.9) { personality = b.personality; set('personality', { kind: 'parentB' }); }
  else { personality = pick(rng, ALL_PERSONALITIES); set('personality', { kind: 'mutation' }); }

  const normalized = normalizeGenome(genome);
  return { genome: normalized.genome, personality, report: { sources, specials, mutations, materials } };
}
