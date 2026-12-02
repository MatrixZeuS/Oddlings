import { ZONES, GATES, OBSTACLES, AREAS, BRIDGES, type Zone, type GateDef } from '../../data/worldAreas';
import type { ChapterId } from '../../types/story';
import type { SaveMode } from '../../types/save';
import { chapterAtLeast } from '../../data/chapters';

/** Signed distance to a zone (negative inside). */
function zoneSd(z: Zone, x: number, y: number): number {
  if (z.kind === 'circle') return Math.hypot(x - z.x, y - z.z) - z.r;
  const abx = z.bx - z.ax;
  const abz = z.bz - z.az;
  const t = Math.max(0, Math.min(1, ((x - z.ax) * abx + (y - z.az) * abz) / (abx * abx + abz * abz)));
  return Math.hypot(x - (z.ax + abx * t), y - (z.az + abz * t)) - z.r;
}

/** Signed distance to the walkable union. */
export function walkSd(x: number, z: number): number {
  let d = Infinity;
  for (const zone of ZONES) d = Math.min(d, zoneSd(zone, x, z));
  return d;
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export const POND = { x: -9, z: 13, r: 3.9, level: -0.32 };

/** Terrain height field. Gentle rolling meadow, hills outside walkable space, a pond and a knoll. */
export function heightAt(x: number, z: number): number {
  let h = 0.32 * Math.sin(x * 0.13 + 1.3) * Math.cos(z * 0.11 - 0.4) + 0.22 * Math.sin((x + z) * 0.07) + 0.12 * Math.cos(x * 0.31 - z * 0.27);
  const sd = walkSd(x, z);
  h += smoothstep(0.5, 12, sd) * 5.5 + smoothstep(8, 22, sd) * 4;
  // Cloudtop knoll
  const dk = Math.hypot(x + 36, z - 42);
  h += 1.7 * Math.exp(-(dk * dk) / 14);
  // Pond basin
  const dp = Math.hypot(x - POND.x, z - POND.z);
  h -= 1.05 * (1 - smoothstep(POND.r - 1.2, POND.r + 1.6, dp));
  // First nest dell
  const dn = Math.hypot(x, z);
  h -= 0.25 * Math.exp(-(dn * dn) / 6);
  // Stream bed
  const ds = Math.abs(x - streamX(z));
  if (z < 12 && z > -24) h -= 0.3 * (1 - smoothstep(0.5, 1.5, ds));
  return h;
}

/** The little stream flows from the pond south past the first nest. */
export function streamX(z: number): number {
  return -4.2 + 1.8 * Math.sin(z * 0.22 + 0.5) - (z - 12) * 0.05;
}
export const STREAM_RANGE: [number, number] = [-22, 11.5];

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

export const WORLD_BOUNDS = { minX: -62, maxX: 68, minZ: -26, maxZ: 84 };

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
