import type { BodyType, EarType, HornType, PatternType, SpecialTrait, TailType, WingType } from '../types/genetics';

export const BODY_LABEL: Record<BodyType, string> = { bean: 'Bean body', puff: 'Puff body', drop: 'Drop body', pear: 'Pebble body', long: 'Noodle body' };
export const EAR_LABEL: Record<EarType, string> = { none: 'No ears', round: 'Round ears', pointed: 'Pointed ears', leaf: 'Leaf ears', floppy: 'Floppy ears', feather: 'Feather tufts' };
export const HORN_LABEL: Record<HornType, string> = { none: 'No horns', nub: 'Nubby horns', curved: 'Curled horns', crystal: 'Crystal horns', antler: 'Twig antlers', crescent: 'Crescent horns' };
export const TAIL_LABEL: Record<TailType, string> = { none: 'No tail', nub: 'Nub tail', curly: 'Curly tail', fluffy: 'Fluffy tail', leaf: 'Leaf tail', wisp: 'Wisp tail' };
export const WING_LABEL: Record<WingType, string> = { none: 'No wings', tiny: 'Tiny wings', feather: 'Feather wings', petal: 'Petal wings', bat: 'Shadow wings', cloud: 'Cloud wings' };
export const PATTERN_LABEL: Record<PatternType, string> = {
  plain: 'Plain coat', belly: 'Soft belly', spots: 'Spotted', stripes: 'Striped', freckles: 'Freckled', glowmarks: 'Glow markings',
  botanical: 'Vine markings', crystalline: 'Crystalline facets', sunburst: 'Sunburst markings', starfreckles: 'Starlight freckles',
  dusk_runes: 'Dusk runes', cloud_swirl: 'Sky swirls',
};
export const SPECIAL_LABEL: Record<SpecialTrait, { label: string; description: string; rare?: boolean }> = {
  glow: { label: 'Soft Glow', description: 'Markings shimmer gently in shade and at dusk.' },
  nocturnal: { label: 'Night Eyes', description: 'Lavender-tinted eyes that catch the moonlight.' },
  sprout: { label: 'Head Sprout', description: 'A tiny living sprout grows on its head.' },
  crystal_sheen: { label: 'Crystal Sheen', description: 'A faint mineral sparkle across the coat.' },
  sunkissed: { label: 'Sunkissed', description: 'Always feels warm; brightens sunny spots.' },
  floaty: { label: 'Cloud Puffs', description: 'Little cloud puffs drift around it.' },
  heterochromia: { label: 'Odd Eyes', description: 'Rare mutation: each eye has a different colour.', rare: true },
  shimmer: { label: 'Pearl Shimmer', description: 'Rare mutation: an iridescent pearly coat.', rare: true },
  twin_tail: { label: 'Twin Tail', description: 'Rare mutation: two tails instead of one.', rare: true },
  shadow_veil: { label: 'Shadow Veil', description: 'Drifting twilight motes and lunar shadows orbit gently around it.', rare: true },
  sky_aura: { label: 'Nimbus Halo', description: 'A soft breeze of sky-light and cloud wisps circles overhead.', rare: true },
};

export const EAR_POOL: EarType[] = ['none', 'round', 'pointed', 'leaf', 'floppy', 'feather'];
export const HORN_POOL: HornType[] = ['none', 'nub', 'curved', 'crystal', 'antler', 'crescent'];
export const TAIL_POOL: TailType[] = ['none', 'nub', 'curly', 'fluffy', 'leaf', 'wisp'];
export const WING_POOL: WingType[] = ['none', 'tiny', 'feather', 'petal', 'bat', 'cloud'];

/** The base palette that natural Oddlings are drawn from. */
export const COAT_COLORS = ['#B8DEC7', '#A7C4A0', '#C9B6F2', '#D9CEF1', '#F2CDBA', '#F3B98F', '#E9A9A2', '#F0B9C8', '#BFD9EA', '#9DB8E8', '#F3E39D', '#F6F1E8', '#8FD3CC', '#3D3154', '#2F334A', '#564270', '#EAF4FF'];
export const EYE_COLORS = ['#30323A', '#3D2F4F', '#2E4A3D', '#4A3426', '#24405A', '#C99BFF', '#7FE7FF', '#FFD58A'];
