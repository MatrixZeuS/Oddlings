export const MEADOW_ISLAND_RADIUS = 11.2;
export const MEADOW_PLAYABLE_RADIUS = 9.4;

/**
 * Computes the deterministic surface height of the Sunlit Meadow floating island at (x, z).
 * Used identically by terrain geometry, prop placement, and creature grounding so nothing floats or sinks.
 */
export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const edgeFalloff = Math.max(0, (r - (MEADOW_ISLAND_RADIUS - 2.2)) / 2.2);
  const rimCurve = -edgeFalloff * edgeFalloff * 0.65;

  // Soft rolling hills
  const hillA = Math.sin(x * 0.24 + 0.5) * Math.cos(z * 0.22 - 0.3) * 0.28;
  const hillB = Math.sin((x + z) * 0.16) * 0.14;
  // Gentle central rise on the north-west side
  const nwHill = Math.exp(-((x + 4.5) ** 2 + (z + 4.0) ** 2) / 14) * 0.48;

  // Subtle depression for the default Lily Pond around (3.4, -1.4)
  const pondDistSq = (x - 3.4) ** 2 + (z + 1.4) ** 2;
  const pondDip = -Math.exp(-pondDistSq / 3.2) * 0.22;

  return Math.max(-0.5, 0.12 + hillA + hillB + nwHill + pondDip + rimCurve);
}
