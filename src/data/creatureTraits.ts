import {
  EarHornStyle,
  EyeStyle,
  PatternStyle,
  TailStyle,
  WingFinStyle,
} from '../types/creature';

export interface TraitOption<T extends string> {
  id: T;
  name: string;
  description: string;
}

export const EYE_STYLES: TraitOption<EyeStyle>[] = [
  { id: 'round', name: 'Round', description: 'Bright curious button eyes' },
  { id: 'expressive', name: 'Expressive', description: 'Large starry eyes with brow arcs' },
  { id: 'sleepy', name: 'Sleepy', description: 'Cozy half-lidded daydreamer gaze' },
  { id: 'tiny', name: 'Tiny', description: 'Sweet pinpoint bead eyes' },
  { id: 'asymmetrical', name: 'Quirky', description: 'Playfully mismatched duo eyes' },
];

export const EAR_HORN_STYLES: TraitOption<EarHornStyle>[] = [
  { id: 'round_ears', name: 'Round Ears', description: 'Soft bear-like tufts' },
  { id: 'pointed_ears', name: 'Pointed Ears', description: 'Alert fox-like tips' },
  { id: 'leaf_ears', name: 'Leaf Ears', description: 'Botanical fluttering fronds' },
  { id: 'small_horns', name: 'Tiny Horns', description: 'Smooth pebble nubs' },
  { id: 'curved_horns', name: 'Curved Horns', description: 'Crescent moon spirals' },
];

export const TAIL_STYLES: TraitOption<TailStyle>[] = [
  { id: 'short', name: 'Bob Tail', description: 'Tidy little wagging nub' },
  { id: 'curly', name: 'Curly Tail', description: 'Bouncy spiral ribbon' },
  { id: 'fluffy', name: 'Fluffy Plume', description: 'Cloud-soft oversized puff' },
  { id: 'leaf', name: 'Leaf Tail', description: 'Fresh meadow sprout tail' },
  { id: 'long', name: 'Long Tail', description: 'Graceful swaying balancer' },
];

export const WING_FIN_STYLES: TraitOption<WingFinStyle>[] = [
  { id: 'none', name: 'None', description: 'Clean cozy silhouette' },
  { id: 'small_wings', name: 'Little Wings', description: 'Fluttering rounded pinions' },
  { id: 'leaf_wings', name: 'Leaf Wings', description: 'Translucent petal wings' },
  { id: 'rounded_fins', name: 'Dew Fins', description: 'Smooth gliding side fins' },
  { id: 'floating_orbs', name: 'Halo Motes', description: 'Orbiting glowing pebbles' },
];

export const PATTERN_STYLES: TraitOption<PatternStyle>[] = [
  { id: 'none', name: 'Solid', description: 'Clean velvety coat' },
  { id: 'spots', name: 'Spots', description: 'Playful polka dots' },
  { id: 'stripes', name: 'Stripes', description: 'Gentle wraparound bands' },
  { id: 'freckles', name: 'Freckles', description: 'Dusted cheek & back specks' },
  { id: 'patches', name: 'Patches', description: 'Cozy calico blotches' },
  { id: 'gradient', name: 'Ombre', description: 'Soft blended two-tone fade' },
];

export interface ColorSwatch {
  name: string;
  hex: string;
}

export const MAIN_COLOR_PALETTE: ColorSwatch[] = [
  { name: 'Meadow Mint', hex: '#8ED1B2' },
  { name: 'Apricot Cream', hex: '#F3B391' },
  { name: 'Periwinkle Mist', hex: '#A7B8EB' },
  { name: 'Buttercup', hex: '#F2D675' },
  { name: 'Blossom Rose', hex: '#ECA5B6' },
  { name: 'Sky Aqua', hex: '#8ECAE6' },
  { name: 'Lilac Cloud', hex: '#C7B5E8' },
  { name: 'Sage Moss', hex: '#9DC48B' },
  { name: 'Warm Oat', hex: '#E6D6B8' },
  { name: 'Coral Berry', hex: '#E78A7D' },
];

export const SECONDARY_COLOR_PALETTE: ColorSwatch[] = [
  { name: 'Warm Cream', hex: '#FFF7E8' },
  { name: 'Soft Mint', hex: '#D8F1E2' },
  { name: 'Pale Peach', hex: '#FCE0CE' },
  { name: 'Moon Lavender', hex: '#EAE2FA' },
  { name: 'Butter Milk', hex: '#FAF0BE' },
  { name: 'Cloud Blue', hex: '#DCEEF8' },
  { name: 'Dusty Rose', hex: '#F7D4DC' },
  { name: 'Honey Gold', hex: '#F2C879' },
];

export const EYE_COLOR_PALETTE: ColorSwatch[] = [
  { name: 'Espresso', hex: '#2D2A32' },
  { name: 'Deep Plum', hex: '#4D3B63' },
  { name: 'Forest Pine', hex: '#2E5A44' },
  { name: 'Ocean Slate', hex: '#2F5D7C' },
  { name: 'Amber Berry', hex: '#8F4D37' },
  { name: 'Starlight Violet', hex: '#6F58A8' },
];

export const MARKING_COLOR_PALETTE: ColorSwatch[] = [
  { name: 'Milk Foam', hex: '#FFFDF7' },
  { name: 'Caramel', hex: '#C98A63' },
  { name: 'Sage Leaf', hex: '#639C7B' },
  { name: 'Berry Jam', hex: '#C66B85' },
  { name: 'Dusk Indigo', hex: '#6B77B3' },
  { name: 'Sunbeam', hex: '#E6B94D' },
];
