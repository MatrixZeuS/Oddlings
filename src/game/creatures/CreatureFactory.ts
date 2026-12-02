import type { Creature, Personality } from '../../types/creature';
import type { Genome } from '../../types/genetics';
import type { EggDefinition } from '../../data/eggDefinitions';
import { createRng, pick, range } from '../../utils/random';
import { speciesFor } from '../../data/creatureTypes';
import { normalizeGenome } from '../genetics/GeneticTraits';

/** Roll a genome inside an authored egg's valid trait pool (controlled variation). */
export function rollFromDefinition(def: EggDefinition, seed: number): { genome: Genome; personality: Personality; species: string } {
  const rng = createRng(seed);
  const p = def.pool;
  const body = pick(rng, p.body);
  const genome: Genome = {
    body,
    mainColor: pick(rng, p.mainColors),
    secondaryColor: pick(rng, p.secondaryColors),
    eyeColor: pick(rng, p.eyeColors),
    pattern: pick(rng, p.pattern),
    ear: pick(rng, p.ear),
    tail: pick(rng, p.tail),
    horn: pick(rng, p.horn),
    wing: pick(rng, p.wing),
    special: [...p.special],
    size: range(rng, 0.94, 1.06),
  };
  return { genome: normalizeGenome(genome).genome, personality: pick(rng, p.personalities), species: speciesFor(body) };
}

export function createCreatureRecord(args: {
  id: string;
  eggId: string;
  genome: Genome;
  personality: Personality;
  species: string;
  discovery: Creature['discovery'];
  areaId: string;
  parentIds: [string, string] | null;
  generation: number;
  position: [number, number];
  inheritance?: Creature['inheritance'];
}): Creature {
  return {
    id: args.id,
    name: '',
    named: false,
    species: args.species,
    genome: args.genome,
    personality: args.personality,
    needs: { fullness: 80, energy: 85, happiness: 75, comfort: 70 },
    growth: 0,
    discovery: args.discovery,
    discoveryArea: args.areaId,
    eggId: args.eggId,
    parentIds: args.parentIds,
    generation: args.generation,
    hatchedAt: Date.now(),
    favourite: false,
    inheritance: args.inheritance,
    position: args.position,
  };
}

const SYLLABLES_A = ['Pip', 'Mo', 'Lu', 'Bix', 'Tam', 'Wim', 'Nib', 'Fen', 'Ollie', 'Mira', 'Zu', 'Kip', 'Rue', 'Sol', 'Bea', 'Juno', 'Tuck', 'Pim', 'Lark', 'Dot'];
const SYLLABLES_B = ['', 'ble', 'mi', 'pa', 'lo', 'sy', 'kin', 'bit', 'wick', 'po', 'by', 'let', 'ka', 'na', 'roo'];

export function randomName(exclude: string[] = []): string {
  for (let i = 0; i < 20; i++) {
    const a = SYLLABLES_A[Math.floor(Math.random() * SYLLABLES_A.length)];
    const b = SYLLABLES_B[Math.floor(Math.random() * SYLLABLES_B.length)];
    const name = (a + b).replace(/^(.)/, (c) => c.toUpperCase());
    if (!exclude.includes(name) && name.length <= 9) return name;
  }
  return 'Oddling';
}
