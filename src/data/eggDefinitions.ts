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
  traitHint?: string;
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
    id: 'first_egg',
    kind: 'story',
    title: 'The First Egg',
    areaId: 'first_nest',
    position: [0, 0],
    rarity: 'common',
    lore: 'Found resting alone in a mossy nest beside the stream.',
    traitHint: 'Warm & bright · nimble bean silhouettes, gentle pastels',
    appearance: { baseColor: '#F6E6D6', accentColor: '#D98B6E', glowColor: '#FFD58A', pattern: 'speckles', elongation: 0.35, shellPieces: 22, crackSeed: 1207 },
    pool: {
      body: ['bean'],
      ear: ['pointed', 'round'],
      tail: ['curly', 'nub'],
      horn: ['none'],
      wing: ['none'],
      pattern: ['belly', 'freckles'],
      mainColors: ['#B8DEC7', '#F2CDBA', '#BFD9EA'],
      secondaryColors: ['#F6F1E8', '#F3E39D'],
      eyeColors: ['#30323A', '#2E4A3D'],
      special: [],
      personalities: ['curious', 'brave', 'playful'],
    },
  },
  hollow_egg: {
    id: 'hollow_egg',
    kind: 'story',
    title: 'The Egg in the Roots',
    areaId: 'hollow_roots',
    position: [7.6, 23.8],
    rarity: 'common',
    lore: 'Tucked between the roots of the oldest tree, warm and humming softly.',
    traitHint: 'Leafy & cosy · soft puffed shapes, botanical ears',
    appearance: { baseColor: '#BFDDA6', accentColor: '#5F9B5A', glowColor: '#C8F7A6', pattern: 'leafy', elongation: 0.25, shellPieces: 20, crackSeed: 3391 },
    pool: {
      body: ['puff', 'drop'],
      ear: ['leaf', 'floppy'],
      tail: ['leaf', 'fluffy'],
      horn: ['none', 'nub'],
      wing: ['none'],
      pattern: ['spots', 'belly'],
      mainColors: ['#C9B6F2', '#A7C4A0', '#F0B9C8'],
      secondaryColors: ['#F6F1E8', '#B8DEC7'],
      eyeColors: ['#3D2F4F', '#30323A'],
      special: [],
      personalities: ['shy', 'friendly', 'sleepy'],
    },
  },
  crystal_egg: {
    id: 'crystal_egg',
    kind: 'wild',
    title: 'The Crystal Egg',
    areaId: 'crystal_hollow',
    position: [21.8, 30.8],
    rarity: 'uncommon',
    lore: 'Half-buried among humming crystals deep inside the hollow.',
    traitHint: 'Cool & luminous · shimmering mineral sheen, tiny horns',
    appearance: { baseColor: '#C9E6F2', accentColor: '#7E6CD8', glowColor: '#9FF5FF', pattern: 'crystal', elongation: 0.55, shellPieces: 26, crackSeed: 8803 },
    pool: {
      body: ['pear', 'long'],
      ear: ['none', 'round'],
      tail: ['wisp', 'nub'],
      horn: ['crystal', 'nub'],
      wing: ['none', 'tiny'],
      pattern: ['crystalline', 'stripes'],
      mainColors: ['#8FD3CC', '#9DB8E8', '#D9CEF1'],
      secondaryColors: ['#F4F5FA', '#BFD9EA'],
      eyeColors: ['#24405A', '#2BA7B0'],
      special: ['crystal_sheen'],
      personalities: ['brave', 'mischievous', 'playful'],
    },
  },
  moss_egg: {
    id: 'moss_egg',
    kind: 'wild',
    title: 'The Velvety Moss Egg',
    areaId: 'mushroom_grove',
    position: [-15.6, 22.2],
    rarity: 'uncommon',
    lore: 'Wrapped in dew-kissed moss beneath giant violet toadstools.',
    traitHint: 'Plush & woodland · leafy accents, sprouting buds',
    appearance: { baseColor: '#CFE8BE', accentColor: '#6F9C7F', glowColor: '#B8F0A0', pattern: 'swirl', elongation: 0.3, shellPieces: 20, crackSeed: 4519 },
    pool: {
      body: ['puff', 'bean'],
      ear: ['leaf', 'round'],
      tail: ['fluffy', 'leaf'],
      horn: ['none', 'antler'],
      wing: ['none'],
      pattern: ['botanical', 'belly'],
      mainColors: ['#A7C4A0', '#B8DEC7', '#E7D8B9'],
      secondaryColors: ['#F6F1E8', '#8DB596'],
      eyeColors: ['#2E4A3D', '#30323A'],
      special: ['sprout'],
      personalities: ['friendly', 'curious', 'sleepy'],
    },
  },
  starlight_egg: {
    id: 'starlight_egg',
    kind: 'wild',
    title: 'The Starlight Egg',
    areaId: 'forgotten_nest',
    position: [-12.3, 35.8],
    rarity: 'rare',
    lore: 'Resting inside a circle of ancient standing stones under star-kissed dust.',
    traitHint: 'Dreamy & rare · starlit speckles, delicate wings',
    appearance: { baseColor: '#EFE6FA', accentColor: '#F0C75E', glowColor: '#FFE8A3', pattern: 'stars', elongation: 0.45, shellPieces: 24, crackSeed: 7097 },
    pool: {
      body: ['drop', 'pear'],
      ear: ['feather', 'pointed'],
      tail: ['wisp', 'curly'],
      horn: ['none', 'nub'],
      wing: ['tiny', 'feather'],
      pattern: ['starfreckles', 'glowmarks'],
      mainColors: ['#D9CEF1', '#BFD9EA', '#F5E9BD'],
      secondaryColors: ['#F3E39D', '#FFFFFF'],
      eyeColors: ['#3D2F4F', '#24405A'],
      special: ['shimmer', 'glow'],
      personalities: ['curious', 'playful', 'shy'],
    },
  },
  cloud_egg: {
    id: 'cloud_egg',
    kind: 'wild',
    title: 'The Nimbus Cloud Egg',
    areaId: 'zephyr_shrine',
    position: [-78.0, 29.8],
    rarity: 'rare',
    lore: 'Cradled inside a ring of sunlit sky-stones on the floating Cloud Sky Isles.',
    traitHint: 'Cloud-type · airy nimbus wings, sky swirls & drifting cloud puffs',
    appearance: { baseColor: '#F2F8FF', accentColor: '#8FB4E6', glowColor: '#BCE6FF', pattern: 'swirl', elongation: 0.34, shellPieces: 22, crackSeed: 5521 },
    pool: {
      body: ['puff', 'drop', 'bean'],
      ear: ['feather', 'floppy', 'round'],
      tail: ['fluffy', 'wisp'],
      horn: ['none', 'nub'],
      wing: ['cloud', 'feather'],
      pattern: ['cloud_swirl', 'belly', 'starfreckles'],
      mainColors: ['#EAF4FF', '#BFD9EA', '#D8ECFA', '#F4F5FA'],
      secondaryColors: ['#FFFFFF', '#9DB8E8', '#F3E39D'],
      eyeColors: ['#24405A', '#5D8EC9', '#7FE7FF'],
      special: ['floaty', 'sky_aura'],
      personalities: ['playful', 'friendly', 'curious'],
    },
  },
  shadow_egg: {
    id: 'shadow_egg',
    kind: 'wild',
    title: 'The Eclipse Shadow Egg',
    areaId: 'eclipse_altar',
    position: [78.2, 22.4],
    rarity: 'rare',
    lore: 'Resting upon moonlit obsidian stone across the Twilight Shadow Isle, humming with quiet dusk.',
    traitHint: 'Dark-type · twilight coats, crescent horns & shadow wings',
    appearance: { baseColor: '#3A2E4F', accentColor: '#B589F5', glowColor: '#C49BFF', pattern: 'stars', elongation: 0.48, shellPieces: 24, crackSeed: 9103 },
    pool: {
      body: ['bean', 'long', 'pear'],
      ear: ['pointed', 'round'],
      tail: ['wisp', 'curly'],
      horn: ['crescent', 'curved'],
      wing: ['bat', 'tiny'],
      pattern: ['dusk_runes', 'glowmarks', 'starfreckles'],
      mainColors: ['#3D3154', '#2F334A', '#564270', '#4A385C'],
      secondaryColors: ['#C9B6F2', '#E2C9FF', '#9DB8E8'],
      eyeColors: ['#C99BFF', '#FFD58A', '#7FE7FF'],
      special: ['nocturnal', 'shadow_veil'],
      personalities: ['curious', 'mischievous', 'brave', 'shy'],
    },
  },
};
