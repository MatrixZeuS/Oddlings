import { ZONES, CLOUD_ZONES, SHADOW_ZONES, GATES, OBSTACLES, AREAS, BRIDGES, type Zone, type GateDef } from '../../data/worldAreas';
import type { ChapterId } from '../../types/story';
import type { SaveMode } from '../../types/save';
import { chapterAtLeast } from '../../data/chapters';

export type IslandKey = 'main' | 'cloud' | 'shadow';

export function islandFor(x: number, z: number): IslandKey {
  if (x < -40) return 'cloud';
  if (x > 40) return 'shadow';
  void z;
  return 'main';
}

/** Signed distance to a zone (negative inside). */
function zoneSd(z: Zone, x: number, y: number): number {
  if (z.kind === 'circle') return Math.hypot(x - z.x, y - z.z) - z.r;
  const abx = z.bx - z.ax;
  const abz = z.bz - z.az;
  const t = Math.max(0, Math.min(1, ((x - z.ax) * abx + (y - z.az) * abz) / (abx * abx + abz * abz)));
  return Math.hypot(x - (z.ax + abx * t), y - (z.az + abz * t)) - z.r;
}

/** Signed distance to the walkable union on whichever floating island (x, z) lies on. */
export function walkSd(x: number, z: number): number {
  const isl = islandFor(x, z);
  const zones = isl === 'cloud' ? CLOUD_ZONES : isl === 'shadow' ? SHADOW_ZONES : ZONES;
  let d = Infinity;
  for (const zone of zones) d = Math.min(d, zoneSd(zone, x, z));
  return d;
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export const POND = { x: -5.4, z: 7.8, r: 2.6, level: -0.28 };
export const CLOUD_POOL = { x: -64.0, z: 26.0, r: 2.2, level: 11.18 };
export const SHADOW_POOL = { x: 64.0, z: 27.0, r: 2.2, level: 8.18 };

export const CLOUD_BOUNDS = { minX: -88, maxX: -48, minZ: 12, maxZ: 42 };
export const SHADOW_BOUNDS = { minX: 48, maxX: 88, minZ: 12, maxZ: 42 };

/** Terrain height field across Whispering Isle, Cloud Sky Isles, and Twilight Shadow Isle. */
export function heightAt(x: number, z: number): number {
  const isl = islandFor(x, z);
  const sd = walkSd(x, z);
  if (isl === 'cloud') {
    let h = 11.5 + 0.18 * Math.sin(x * 0.22 + 0.4) * Math.cos(z * 0.2 - 0.3) + 0.08 * Math.cos(x * 0.4);
    const rim = Math.sin(smoothstep(0.3, 2.0, sd) * Math.PI) * 0.42;
    const cliff = smoothstep(1.5, 4.4, sd) * 6.5 + smoothstep(3.8, 8.2, sd) * 4.5;
    h += rim - cliff;
    // gentle rise at Zephyr Shrine
    const dz = Math.hypot(x + 78, z - 29.5);
    h += 0.65 * Math.exp(-(dz * dz) / 14);
    // Sky spring basin
    const dp = Math.hypot(x - CLOUD_POOL.x, z - CLOUD_POOL.z);
    h -= 0.72 * (1 - smoothstep(CLOUD_POOL.r - 0.7, CLOUD_POOL.r + 1.0, dp));
    return h;
  }
  if (isl === 'shadow') {
    let h = 8.5 + 0.2 * Math.sin(x * 0.21 - 0.7) * Math.cos(z * 0.19 + 0.5) + 0.09 * Math.sin((x - z) * 0.3);
    const rim = Math.sin(smoothstep(0.3, 2.0, sd) * Math.PI) * 0.48;
    const cliff = smoothstep(1.5, 4.4, sd) * 6.8 + smoothstep(3.8, 8.2, sd) * 4.6;
    h += rim - cliff;
    // Eclipse Altar rise
    const de = Math.hypot(x - 78, z - 22.5);
    h += 0.75 * Math.exp(-(de * de) / 14);
    // Lunar reflection pool basin
    const dp = Math.hypot(x - SHADOW_POOL.x, z - SHADOW_POOL.z);
    h -= 0.72 * (1 - smoothstep(SHADOW_POOL.r - 0.7, SHADOW_POOL.r + 1.0, dp));
    return h;
  }

  let h = 0.26 * Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.15 - 0.4) + 0.18 * Math.sin((x + z) * 0.09) + 0.1 * Math.cos(x * 0.34 - z * 0.3);
  // Subtle mossy rim rise around the edge, followed by a crisp floating island cliff drop-off
  const rim = Math.sin(smoothstep(0.3, 2.2, sd) * Math.PI) * 0.52;
  const cliff = smoothstep(1.6, 4.8, sd) * 7.5 + smoothstep(4.2, 9.0, sd) * 5.0;
  h += rim - cliff;
  // Cloudtop knoll
  const dk = Math.hypot(x + 22.4, z - 25.4);
  h += 1.45 * Math.exp(-(dk * dk) / 9.5);
  // Pond basin
  const dp = Math.hypot(x - POND.x, z - POND.z);
  h -= 0.9 * (1 - smoothstep(POND.r - 0.9, POND.r + 1.2, dp));
  // First nest dell
  const dn = Math.hypot(x, z);
  h -= 0.22 * Math.exp(-(dn * dn) / 4.5);
  // Stream bed flowing south off the floating island waterfall edge
  const ds = Math.abs(x - streamX(z));
  if (z < 7.2 && z > -14) h -= 0.26 * (1 - smoothstep(0.42, 1.25, ds));
  return h;
}

/** The little stream flows from the pond south past the first nest and off the southern cliff waterfall. */
export function streamX(z: number): number {
  return -2.6 + 1.0 * Math.sin(z * 0.32 + 0.5) - (z - 7.2) * 0.05;
}
export const STREAM_RANGE: [number, number] = [-13.5, 7.2];

export function isGateOpen(g: GateDef, chapter: ChapterId, mode: SaveMode = 'story'): boolean {
  if (g.opensAt === null) return false;
  if (mode === 'cozy') return true;
  return chapterAtLeast(chapter, g.opensAt);
}

export interface ExtraObstacle {
  x: number;
  z: number;
  r: number;
}

/**
 * Can a creature of radius `r` stand at (x, z)?
 * `extra` lets callers add dynamic obstacles (e.g. habitat objects).
 */
export function isWalkable(x: number, z: number, r: number, chapter: ChapterId, extra: ExtraObstacle[] = [], mode: SaveMode = 'story'): boolean {
  if (walkSd(x, z) > -r * 0.6) return false;
  for (const g of GATES) if (!isGateOpen(g, chapter, mode) && Math.hypot(x - g.x, z - g.z) < g.radius + r * 0.5) return false;
  for (const o of OBSTACLES) if (Math.hypot(x - o.x, z - o.z) < o.r + r) return false;
  for (const o of extra) if (Math.hypot(x - o.x, z - o.z) < o.r + r) return false;
  return true;
}

/** Move with sliding: tries the full step, then each axis. Returns the resolved position. */
export function resolveMove(x: number, z: number, dx: number, dz: number, r: number, chapter: ChapterId, extra: ExtraObstacle[] = [], mode: SaveMode = 'story'): [number, number, boolean] {
  if (isWalkable(x + dx, z + dz, r, chapter, extra, mode)) return [x + dx, z + dz, false];
  if (Math.abs(dx) > 1e-5 && isWalkable(x + dx, z, r, chapter, extra, mode)) return [x + dx, z, true];
  if (Math.abs(dz) > 1e-5 && isWalkable(x, z + dz, r, chapter, extra, mode)) return [x, z + dz, true];
  // try sliding along a rotated direction (helps around round obstacles)
  const len = Math.hypot(dx, dz);
  for (const ang of [0.6, -0.6, 1.2, -1.2]) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const rx = (dx * c - dz * s) * 0.8;
    const rz = (dx * s + dz * c) * 0.8;
    if (len > 1e-5 && isWalkable(x + rx, z + rz, r, chapter, extra, mode)) return [x + rx, z + rz, true];
  }
  return [x, z, true];
}

/** Find a walkable point near (x, z), searching outward in rings. */
export function nearestWalkable(x: number, z: number, r: number, chapter: ChapterId, mode: SaveMode = 'story'): [number, number] {
  if (isWalkable(x, z, r, chapter, [], mode)) return [x, z];
  for (let rad = 0.5; rad < 12; rad += 0.5) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const px = x + Math.cos(a) * rad;
      const pz = z + Math.sin(a) * rad;
      if (isWalkable(px, pz, r, chapter, [], mode)) return [px, pz];
    }
  }
  return [0, 2];
}

export function areaAt(x: number, z: number): string | null {
  let best: string | null = null;
  let bestD = Infinity;
  for (const a of AREAS) {
    const d = Math.hypot(x - a.center[0], z - a.center[1]);
    if (d < a.radius && d < bestD) {
      bestD = d;
      best = a.id;
    }
  }
  return best;
}

export const WORLD_BOUNDS = { minX: -30, maxX: 32, minZ: -14, maxZ: 48 };

/** Height a creature stands at: the terrain, or a bridge deck when on one. */
export function surfaceAt(x: number, z: number): number {
  let h = heightAt(x, z);
  for (const b of BRIDGES) {
    const dx = x - b.x;
    const dz = z - b.z;
    const along = dx * Math.cos(b.angle) + dz * Math.sin(b.angle);
    const across = -dx * Math.sin(b.angle) + dz * Math.cos(b.angle);
    if (Math.abs(along) > b.length / 2 || Math.abs(across) > b.width / 2) continue;
    const t = along / (b.length / 2);
    const ends = Math.max(heightAt(b.x - Math.cos(b.angle) * b.length / 2, b.z - Math.sin(b.angle) * b.length / 2), heightAt(b.x + Math.cos(b.angle) * b.length / 2, b.z + Math.sin(b.angle) * b.length / 2));
    h = Math.max(h, ends + b.rise * (1 - t * t));
  }
  return h;
}
