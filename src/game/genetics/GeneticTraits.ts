import type { Genome, GeneSource, SpecialTrait } from '../../types/genetics';
import type { Creature, GrowthStage } from '../../types/creature';
import { BODY_LABEL, EAR_LABEL, HORN_LABEL, PATTERN_LABEL, SPECIAL_LABEL, TAIL_LABEL, WING_LABEL } from '../../data/creatureTraits';
import { colorName } from '../../utils/color';
import { MATERIALS } from '../../data/materials';
import type { MaterialId } from '../../types/save';

export const GROWTH_THRESHOLDS = { youngling: 35, mature: 100 };

export function growthStage(growth: number): GrowthStage {
  if (growth >= GROWTH_THRESHOLDS.mature) return 'mature';
  if (growth >= GROWTH_THRESHOLDS.youngling) return 'youngling';
  return 'hatchling';
}

export const STAGE_LABEL: Record<GrowthStage, string> = { hatchling: 'Hatchling', youngling: 'Youngling', mature: 'Mature' };

/** Visual scale from growth: smooth so creatures visibly grow over time. */
export function growthScale(growth: number): number {
  const g = Math.max(0, Math.min(1, growth / GROWTH_THRESHOLDS.mature));
  return 1.05 + 0.7 * Math.pow(g, 0.8);
}

/** Enforce valid trait combinations. Returns the fixed genome and a list of adjustments. */
export function normalizeGenome(g: Genome): { genome: Genome; notes: string[] } {
  const genome: Genome = { ...g, special: [...new Set(g.special)] };
  const notes: string[] = [];
  if (genome.horn !== 'none' && genome.ear === 'feather') {
    genome.ear = 'round';
    notes.push('Feather tufts made room for horns.');
  }
  if (genome.horn === 'antler' && genome.ear === 'floppy') {
    genome.ear = 'pointed';
    notes.push('Floppy ears perked up beneath the antlers.');
  }
  if (genome.special.includes('twin_tail') && genome.tail === 'none') genome.tail = 'nub';
  if (!genome.special.includes('heterochromia')) delete genome.eyeColor2;
  genome.size = Math.max(0.88, Math.min(1.12, genome.size));
  return { genome, notes };
}

export interface TraitLine {
  label: string;
  value: string;
  rare?: boolean;
}

export function describeGenome(g: Genome): TraitLine[] {
  const lines: TraitLine[] = [
    { label: 'Body', value: BODY_LABEL[g.body] },
    { label: 'Coat', value: `${colorName(g.mainColor)} & ${colorName(g.secondaryColor)}` },
    { label: 'Pattern', value: PATTERN_LABEL[g.pattern], rare: g.pattern === 'starfreckles' },
    { label: 'Eyes', value: g.eyeColor2 ? `${colorName(g.eyeColor)} / ${colorName(g.eyeColor2)}` : colorName(g.eyeColor) },
  ];
  if (g.ear !== 'none') lines.push({ label: 'Ears', value: EAR_LABEL[g.ear] });
  if (g.horn !== 'none') lines.push({ label: 'Horns', value: HORN_LABEL[g.horn] });
  if (g.tail !== 'none') lines.push({ label: 'Tail', value: TAIL_LABEL[g.tail] });
  if (g.wing !== 'none') lines.push({ label: 'Wings', value: WING_LABEL[g.wing] });
  return lines;
}

export function mainTraits(g: Genome): string[] {
  const t: string[] = [];
  if (g.ear !== 'none') t.push(EAR_LABEL[g.ear]);
  if (g.horn !== 'none') t.push(HORN_LABEL[g.horn]);
  if (g.tail !== 'none') t.push(TAIL_LABEL[g.tail]);
  if (g.wing !== 'none') t.push(WING_LABEL[g.wing]);
  t.push(PATTERN_LABEL[g.pattern]);
  return t;
}

export function specialInfo(s: SpecialTrait) {
  return SPECIAL_LABEL[s];
}

export function sourceLabel(src: GeneSource | undefined, a?: Creature | null, b?: Creature | null): string {
  if (!src) return '';
  switch (src.kind) {
    case 'parentA':
      return a ? `from ${a.name}` : 'from parent A';
    case 'parentB':
      return b ? `from ${b.name}` : 'from parent B';
    case 'blend':
      return 'a blend of both parents';
    case 'material':
      return `influenced by ${MATERIALS[src.material as MaterialId]?.name ?? src.material}`;
    case 'mutation':
      return 'a rare mutation';
  }
}

/** Is `a` a direct relative (parent, child or sibling) of `b`? */
export function areCloseRelatives(a: Creature, b: Creature): boolean {
  if (a.parentIds?.includes(b.id) || b.parentIds?.includes(a.id)) return true;
  if (a.parentIds && b.parentIds && a.parentIds.some((p) => b.parentIds!.includes(p))) return true;
  return false;
}
