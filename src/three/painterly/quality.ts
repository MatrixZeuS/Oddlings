import type { Settings } from '../../types/save';

export type QualityLevel = 'low' | 'medium' | 'high';

export function detectLowEnd(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  return coarse || window.innerWidth < 820 || (navigator.hardwareConcurrency ?? 8) <= 4;
}

export function resolveQuality(q: Settings['quality']): QualityLevel {
  if (q === 'auto') return detectLowEnd() ? 'low' : 'high';
  return q;
}

/** Everything that changes between graphics presets, in one place. */
export interface QualityProfile {
  level: QualityLevel;
  dpr: number;
  shadows: boolean;
  shadowMap: number;
  terrainSegments: number;
  foliage: number;
  particles: number;
  clouds: number;
  post: boolean;
  ao: boolean;
  bloom: boolean;
  kuwahara: number; // radius in px, 0 = off
  ink: boolean;
  dof: boolean;
}

export function qualityProfile(level: QualityLevel): QualityProfile {
  switch (level) {
    case 'low':
      return { level, dpr: 1.25, shadows: false, shadowMap: 1024, terrainSegments: 140, foliage: 0.4, particles: 60, clouds: 6, post: false, ao: false, bloom: false, kuwahara: 0, ink: false, dof: false };
    case 'medium':
      return { level, dpr: 1.5, shadows: true, shadowMap: 1024, terrainSegments: 180, foliage: 0.7, particles: 110, clouds: 9, post: true, ao: false, bloom: true, kuwahara: 2, ink: true, dof: false };
    default:
      return { level, dpr: 2, shadows: true, shadowMap: 2048, terrainSegments: 230, foliage: 1, particles: 160, clouds: 13, post: true, ao: true, bloom: true, kuwahara: 3, ink: true, dof: true };
  }
}
