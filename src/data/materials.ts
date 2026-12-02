import type { EarType, HornType, PatternType, SpecialTrait, TailType, WingType } from '../types/genetics';
import type { MaterialId } from '../types/save';

/** One clearly defined genetic influence of a material. `chance` is per unit of material; 2+ units with `guaranteeAt` guarantee it. */
export type MaterialInfluence =
  | { gene: 'pattern'; value: PatternType; chance: number; guaranteeAt?: number; label: string }
  | { gene: 'ear'; value: EarType; chance: number; guaranteeAt?: number; label: string }
  | { gene: 'horn'; value: HornType; chance: number; guaranteeAt?: number; label: string }
  | { gene: 'tail'; value: TailType; chance: number; guaranteeAt?: number; label: string }
  | { gene: 'wing'; value: WingType; chance: number; guaranteeAt?: number; label: string }
  | { gene: 'special'; value: SpecialTrait; chance: number; guaranteeAt?: number; label: string }
  | { gene: 'tint'; target: 'main' | 'secondary' | 'eye'; color: string; strength: number; chance: number; label: string };

export interface MaterialDef {
  id: MaterialId;
  name: string;
  description: string;
  foundIn: string;
  color: string;
  glow: string;
  influences: MaterialInfluence[];
  /** egg shell tint when used in a recipe */
  eggTint: string;
}

export const MATERIALS: Record<MaterialId, MaterialDef> = {
  moonpetal: {
    id: 'moonpetal', name: 'Moonpetal', description: 'A soft, glowing flower that only opens in the shade.', foundIn: 'Mushroom Grove', color: '#C9B6F2', glow: '#B9A3FF', eggTint: '#D9CEF1',
    influences: [
      { gene: 'pattern', value: 'glowmarks', chance: 0.4, guaranteeAt: 2, label: 'Glowing markings' },
      { gene: 'special', value: 'glow', chance: 0.45, guaranteeAt: 2, label: 'Soft Glow' },
      { gene: 'special', value: 'nocturnal', chance: 0.25, label: 'Night Eyes' },
      { gene: 'tint', target: 'main', color: '#C9B6F2', strength: 0.45, chance: 0.6, label: 'Lavender colouring' },
    ],
  },
  wildseed: {
    id: 'wildseed', name: 'Wildseed', description: 'A rare seed that falls from very old trees.', foundIn: 'The Hollow Roots', color: '#8DB596', glow: '#B8F0A0', eggTint: '#B8DEC7',
    influences: [
      { gene: 'ear', value: 'leaf', chance: 0.5, guaranteeAt: 2, label: 'Leaf-like ears' },
      { gene: 'pattern', value: 'botanical', chance: 0.35, label: 'Vine markings' },
      { gene: 'special', value: 'sprout', chance: 0.35, label: 'Head Sprout' },
      { gene: 'tail', value: 'leaf', chance: 0.3, label: 'Leaf tail' },
      { gene: 'tint', target: 'secondary', color: '#8DB596', strength: 0.5, chance: 0.5, label: 'Leafy green accents' },
    ],
  },
  crystal_shard: {
    id: 'crystal_shard', name: 'Crystal Shard', description: 'A colourful mineral that hums near cave walls.', foundIn: 'Crystal Hollow', color: '#8FD3CC', glow: '#9FF5FF', eggTint: '#BFE9EA',
    influences: [
      { gene: 'horn', value: 'crystal', chance: 0.45, guaranteeAt: 2, label: 'Crystal horns' },
      { gene: 'tint', target: 'eye', color: '#2BA7B0', strength: 0.85, chance: 0.5, label: 'Unusual eye colour' },
      { gene: 'pattern', value: 'crystalline', chance: 0.3, label: 'Crystalline facets' },
      { gene: 'special', value: 'crystal_sheen', chance: 0.3, label: 'Crystal Sheen' },
    ],
  },
  sunstone: {
    id: 'sunstone', name: 'Sunstone', description: 'A warm stone that soaks up sunlight all day long.', foundIn: 'Sunlit Meadow rocks', color: '#F2A65A', glow: '#FFD27A', eggTint: '#F3E39D',
    influences: [
      { gene: 'tint', target: 'main', color: '#F3B98F', strength: 0.5, chance: 0.65, label: 'Warm colour palette' },
      { gene: 'pattern', value: 'sunburst', chance: 0.4, guaranteeAt: 2, label: 'Bright sunburst markings' },
      { gene: 'special', value: 'sunkissed', chance: 0.4, label: 'Sunkissed' },
      { gene: 'tint', target: 'secondary', color: '#F0C75E', strength: 0.55, chance: 0.4, label: 'Golden accents' },
    ],
  },
  cloud_bloom: {
    id: 'cloud_bloom', name: 'Cloud Bloom', description: 'A delicate puff of a flower that grows where the air is thin.', foundIn: 'Cloudtop Knoll', color: '#F4F5FA', glow: '#E6F0FF', eggTint: '#F4F5FA',
    influences: [
      { gene: 'tint', target: 'main', color: '#F4F5FA', strength: 0.35, chance: 0.7, label: 'Soft pastel colouring' },
      { gene: 'wing', value: 'feather', chance: 0.35, guaranteeAt: 2, label: 'Feather wings' },
      { gene: 'ear', value: 'feather', chance: 0.3, label: 'Feather tufts' },
      { gene: 'special', value: 'floaty', chance: 0.35, label: 'Cloud Puffs' },
    ],
  },
  soft_moss: {
    id: 'soft_moss', name: 'Soft Moss', description: 'Plush velvety moss gathered beside shaded streams and old roots.', foundIn: 'Stillwater Pond & Mossy Clearing', color: '#7FAE70', glow: '#B8DEC7', eggTint: '#C8E6C0',
    influences: [
      { gene: 'tail', value: 'fluffy', chance: 0.45, guaranteeAt: 2, label: 'Fluffy moss tail' },
      { gene: 'pattern', value: 'belly', chance: 0.4, label: 'Soft belly coat' },
      { gene: 'special', value: 'sprout', chance: 0.35, label: 'Head Sprout' },
      { gene: 'tint', target: 'main', color: '#9CC77F', strength: 0.45, chance: 0.6, label: 'Sage green tones' },
    ],
  },
  starlight_dust: {
    id: 'starlight_dust', name: 'Starlight Dust', description: 'Shimmering twilight motes found drifting over ancient stones.', foundIn: 'The Forgotten Nest', color: '#F3E39D', glow: '#FFE8A3', eggTint: '#F5E9BD',
    influences: [
      { gene: 'pattern', value: 'starfreckles', chance: 0.4, guaranteeAt: 2, label: 'Starlight speckles' },
      { gene: 'special', value: 'shimmer', chance: 0.4, guaranteeAt: 2, label: 'Shimmering Coat' },
      { gene: 'wing', value: 'tiny', chance: 0.35, label: 'Sparkle wings' },
      { gene: 'tint', target: 'secondary', color: '#F3E39D', strength: 0.55, chance: 0.6, label: 'Starlight highlights' },
    ],
  },
};

export const MATERIAL_IDS = Object.keys(MATERIALS) as MaterialId[];

export const FOOD = { id: 'sweetberry' as const, name: 'Sweetberry', description: 'A juicy berry every Oddling adores.', color: '#E9707A' };
