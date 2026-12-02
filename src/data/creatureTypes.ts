import type { BodyType } from '../types/genetics';

export interface BodyTypeDef {
  id: BodyType;
  species: string;
  description: string;
  /** base height in world units for a mature creature */
  height: number;
  /** collision / spacing radius */
  radius: number;
  /** walk speed multiplier */
  speed: number;
  /** hop-y gait vs waddle */
  gait: 'hop' | 'waddle' | 'glide' | 'scurry';
}

export const BODY_TYPES: Record<BodyType, BodyTypeDef> = {
  bean: { id: 'bean', species: 'Beanling', description: 'A round, upright little bean with a big curious face.', height: 0.62, radius: 0.32, speed: 1, gait: 'waddle' },
  puff: { id: 'puff', species: 'Puffkin', description: 'A soft, wide puffball that bounces when happy.', height: 0.52, radius: 0.36, speed: 0.92, gait: 'hop' },
  drop: { id: 'drop', species: 'Dewdrop', description: 'A teardrop-shaped Oddling with a gentle sway.', height: 0.66, radius: 0.3, speed: 0.96, gait: 'glide' },
  pear: { id: 'pear', species: 'Pebbler', description: 'Bottom-heavy and sturdy, like a polished river pebble.', height: 0.6, radius: 0.34, speed: 0.9, gait: 'waddle' },
  long: { id: 'long', species: 'Noodlet', description: 'A long, low, wiggly Oddling that loves tight spaces.', height: 0.46, radius: 0.34, speed: 1.08, gait: 'scurry' },
};

export function speciesFor(body: BodyType): string {
  return BODY_TYPES[body].species;
}
