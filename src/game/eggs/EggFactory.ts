import type { Creature } from '../../types/creature';
import type { EggAppearance, EggPattern, EggRecord } from '../../types/egg';
import type { Genome } from '../../types/genetics';
import type { MaterialId } from '../../types/save';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import { MATERIALS } from '../../data/materials';
import { mixHex } from '../../utils/color';
import { hashString } from '../../utils/random';
import { rollFromDefinition } from '../creatures/CreatureFactory';

export function createStoryEgg(defId: string, eggId: string, creatureId: string, saveSeed: number): EggRecord {
  const def = EGG_DEFINITIONS[defId];
  const seed = hashString(`${defId}:${saveSeed}`);
  const rolled = rollFromDefinition(def, seed);
  return {
    id: eggId,
    kind: def.kind,
    definitionId: defId,
    state: 'hidden',
    position: [...def.position] as [number, number],
    appearance: { ...def.appearance, crackSeed: def.appearance.crackSeed ?? seed },
    creatureId,
    genome: rolled.genome,
    personality: rolled.personality,
    species: rolled.species,
    areaId: def.areaId,
    parentIds: null,
    createdAt: Date.now(),
  };
}

const MATERIAL_PATTERN: Record<MaterialId, EggPattern> = {
  moonpetal: 'stars',
  wildseed: 'leafy',
  crystal_shard: 'crystal',
  sunstone: 'bands',
  cloud_bloom: 'swirl',
  soft_moss: 'leafy',
  starlight_dust: 'stars',
};

/** Offspring egg look is influenced by both parents and the dominant material. */
export function offspringEggAppearance(
  a: Creature,
  b: Creature,
  genome: Genome,
  recipe: Partial<Record<MaterialId, number>>,
  seed: number,
): EggAppearance {
  const mats = (Object.entries(recipe) as [MaterialId, number][]).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]);
  const dominant = mats[0]?.[0];
  const base = mixHex(mixHex(a.genome.mainColor, b.genome.mainColor, 0.5), '#FFFFFF', 0.45);
  const accent = dominant
    ? mixHex(MATERIALS[dominant].eggTint, genome.secondaryColor, 0.35)
    : mixHex(a.genome.secondaryColor, b.genome.secondaryColor, 0.5);
  const glow = dominant ? MATERIALS[dominant].glow : '#FFE3A3';
  return {
    baseColor: base,
    accentColor: mixHex(accent, '#30323A', 0.12),
    glowColor: glow,
    pattern: dominant ? MATERIAL_PATTERN[dominant] : 'speckles',
    elongation: genome.body === 'drop' || genome.body === 'pear' ? 0.5 : genome.body === 'puff' ? 0.18 : 0.35,
    crackSeed: seed,
    shellPieces: 18 + (seed % 10),
  };
}

export function eggTitle(egg: EggRecord): string {
  if (egg.kind === 'offspring') return 'Offspring Egg';
  return EGG_DEFINITIONS[egg.definitionId]?.title ?? 'Mysterious Egg';
}
