import type { EggAppearance } from '../types/egg';
import type { BodyType, EarType, HornType, PatternType, SpecialTrait, TailType, WingType } from '../types/genetics';
import type { Personality } from '../types/creature';

/** An authored egg: placed intentionally, with a controlled pool of valid traits. */
export interface EggDefinition {
  id: string;
  kind: 'story' | 'wild';
  title: string;
  areaId: string;
  position: [number, number];
  rarity: 'common' | 'uncommon' | 'rare';
  appearance: Omit<EggAppearance, 'crackSeed'> & { crackSeed?: number };
  lore: string;
  pool: {
    body: BodyType[];
    ear: EarType[];
    tail: TailType[];
    horn: HornType[];
    wing: WingType[];
    pattern: PatternType[];
    mainColors: string[];
    secondaryColors: string[];
    eyeColors: string[];
    special: SpecialTrait[];
    personalities: Personality[];
  };
}

export const EGG_DEFINITIONS: Record<string, EggDefinition> = {
  first_egg: {
    id: 'first_egg', kind: 'story', title: 'The First Egg', areaId: 'first_nest', position: [0, 0], rarity: 'common',
    lore: 'Found resting alone in a mossy nest beside the stream.',
    appearance: { baseColor: '#F6E6D6', accentColor: '#D98B6E', glowColor: '#FFD58A', pattern: 'speckles', elongation: 0.35, shellPieces: 22, crackSeed: 1207 },
    pool: {
      body: ['bean'], ear: ['pointed', 'round'], tail: ['curly', 'nub'], horn: ['none'], wing: ['none'], pattern: ['belly', 'freckles'],
      mainColors: ['#B8DEC7', '#F2CDBA', '#BFD9EA'], secondaryColors: ['#F6F1E8', '#F3E39D'], eyeColors: ['#30323A', '#2E4A3D'], special: [],
      personalities: ['curious', 'brave', 'playful'],
    },
  },
  hollow_egg: {
    id: 'hollow_egg', kind: 'story', title: 'The Egg in the Roots', areaId: 'hollow_roots', position: [12.2, 39.6], rarity: 'common',
    lore: 'Tucked between the roots of the oldest tree, warm and humming softly.',
    appearance: { baseColor: '#BFDDA6', accentColor: '#5F9B5A', glowColor: '#C8F7A6', pattern: 'leafy', elongation: 0.25, shellPieces: 20, crackSeed: 3391 },
    pool: {
      body: ['puff', 'drop'], ear: ['leaf', 'floppy'], tail: ['leaf', 'fluffy'], horn: ['none', 'nub'], wing: ['none'], pattern: ['spots', 'belly'],
      mainColors: ['#C9B6F2', '#A7C4A0', '#F0B9C8'], secondaryColors: ['#F6F1E8', '#B8DEC7'], eyeColors: ['#3D2F4F', '#30323A'], special: [],
      personalities: ['shy', 'friendly', 'sleepy'],
    },
  },
  crystal_egg: {
    id: 'crystal_egg', kind: 'wild', title: 'The Crystal Egg', areaId: 'crystal_hollow', position: [37.2, 52.6], rarity: 'uncommon',
    lore: 'Half-buried among humming crystals deep inside the hollow.',
    appearance: { baseColor: '#C9E6F2', accentColor: '#7E6CD8', glowColor: '#9FF5FF', pattern: 'crystal', elongation: 0.55, shellPieces: 26, crackSeed: 8803 },
    pool: {
      body: ['pear', 'long'], ear: ['none', 'round'], tail: ['wisp', 'nub'], horn: ['crystal', 'nub'], wing: ['none', 'tiny'], pattern: ['crystalline', 'stripes'],
      mainColors: ['#8FD3CC', '#9DB8E8', '#D9CEF1'], secondaryColors: ['#F4F5FA', '#BFD9EA'], eyeColors: ['#24405A', '#2BA7B0'], special: ['crystal_sheen'],
      personalities: ['brave', 'mischievous', 'playful'],
    },
  },
};
