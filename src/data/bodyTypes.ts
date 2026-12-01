import { BodyType } from '../types/creature';

export interface BodyTypeDef {
  id: BodyType;
  name: string;
  tagline: string;
  description: string;
  locomotion: 'hop' | 'waddle' | 'glide' | 'slither';
  baseHeight: number;
  badgeColor: string;
}

export const BODY_TYPES: BodyTypeDef[] = [
  {
    id: 'puff',
    name: 'Puff',
    tagline: 'Round & woolly cloudlet',
    description: 'A plush, cloud-soft sphere with tufted cheeks and stubby bouncy feet.',
    locomotion: 'hop',
    baseHeight: 0.72,
    badgeColor: '#F2CDBA',
  },
  {
    id: 'blob',
    name: 'Blob',
    tagline: 'Squishy dewdrop friend',
    description: 'Smooth pear-shaped jelly body with a wide gentle base and glossy sheen.',
    locomotion: 'waddle',
    baseHeight: 0.68,
    badgeColor: '#BFD9EA',
  },
  {
    id: 'sprout',
    name: 'Sprout',
    tagline: 'Botanical meadow sprite',
    description: 'A rooted bulb body crowned with a lively stem and fresh twin leaves.',
    locomotion: 'waddle',
    baseHeight: 0.85,
    badgeColor: '#B8DEC7',
  },
  {
    id: 'hopper',
    name: 'Hopper',
    tagline: 'Springy-legged leaper',
    description: 'Compact torso balanced on oversized hind paws built for joyful hops.',
    locomotion: 'hop',
    baseHeight: 0.78,
    badgeColor: '#F3E39D',
  },
  {
    id: 'floatie',
    name: 'Floatie',
    tagline: 'Drifting sky lantern',
    description: 'Buoyant bell-like spirit hovered above the grass with rippling side fins.',
    locomotion: 'glide',
    baseHeight: 0.92,
    badgeColor: '#D9CEF1',
  },
  {
    id: 'longling',
    name: 'Longling',
    tagline: 'Cozy noodle wanderer',
    description: 'Elongated, segmented caterpillar-otter form that sways as it strolls.',
    locomotion: 'slither',
    baseHeight: 0.58,
    badgeColor: '#F2CDBA',
  },
];

export const BODY_TYPE_MAP: Record<BodyType, BodyTypeDef> = BODY_TYPES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BodyType, BodyTypeDef>,
);
