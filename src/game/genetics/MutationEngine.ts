import type { Genome, SpecialTrait } from '../../types/genetics';
import type { Rng } from '../../utils/random';
import { pick } from '../../utils/random';

export const BASE_MUTATION_CHANCE = 0.08;
export const MUTATION_PER_MATERIAL_TYPE = 0.03;

export interface MutationDef {
  id: string;
  label: string;
  apply(g: Genome, rng: Rng): void;
}

export const MUTATIONS: MutationDef[] = [
  {
    id: 'heterochromia', label: 'Odd Eyes — each eye a different colour',
    apply(g, rng) {
      g.special.push('heterochromia');
      g.eyeColor2 = pick(rng, ['#2BA7B0', '#B27A2B', '#8E6CD8', '#4C8F5A'].filter((c) => c !== g.eyeColor));
    },
  },
  { id: 'shimmer', label: 'Pearl Shimmer — an iridescent coat', apply(g) { g.special.push('shimmer'); } },
  {
    id: 'twin_tail', label: 'Twin Tail — two tails instead of one',
    apply(g) {
      g.special.push('twin_tail');
      if (g.tail === 'none') g.tail = 'nub';
    },
  },
  { id: 'starfreckles', label: 'Starlight Freckles — a rare constellation pattern', apply(g) { g.pattern = 'starfreckles'; } },
];

export function mutationChance(distinctMaterials: number): number {
  return Math.min(0.3, BASE_MUTATION_CHANCE + MUTATION_PER_MATERIAL_TYPE * distinctMaterials);
}

/** Rolls for at most one rare mutation. Returns the mutation label, if any. */
export function rollMutation(g: Genome, rng: Rng, distinctMaterials: number): string | null {
  if (rng() >= mutationChance(distinctMaterials)) return null;
  const available = MUTATIONS.filter((m) => !(g.special as SpecialTrait[]).includes(m.id as SpecialTrait) && !(m.id === 'starfreckles' && g.pattern === 'starfreckles'));
  if (!available.length) return null;
  const m = pick(rng, available);
  m.apply(g, rng);
  return m.label;
}
