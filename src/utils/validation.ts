import { GameState } from '../types/gameState';
import { MEADOW_PLAYABLE_RADIUS } from '../three/environment/terrainMath';
import { HabitatObject } from '../types/habitat';

export interface NameValidationResult {
  valid: boolean;
  trimmed: string;
  error?: string;
}

export function validateCreatureName(rawName: string): NameValidationResult {
  const trimmed = rawName.trim();
  if (trimmed.length === 0) {
    return { valid: false, trimmed, error: 'Please give your Oddling a name.' };
  }
  if (trimmed.length > 24) {
    return { valid: false, trimmed, error: 'Name must be 24 characters or fewer.' };
  }
  return { valid: true, trimmed };
}

export function isWithinIslandBounds(x: number, z: number, margin = 0.6): boolean {
  const distSq = x * x + z * z;
  const limit = Math.max(1, MEADOW_PLAYABLE_RADIUS - margin);
  return distSq <= limit * limit;
}

export function clampToIslandBounds(x: number, z: number, margin = 0.75): { x: number; z: number } {
  const dist = Math.hypot(x, z);
  const maxR = Math.max(1, MEADOW_PLAYABLE_RADIUS - margin);
  if (dist <= maxR || dist === 0) {
    return { x, z };
  }
  const scale = maxR / dist;
  return { x: x * scale, z: z * scale };
}

export function checkPlacementValid(
  x: number,
  z: number,
  footprintRadius: number,
  existingObjects: HabitatObject[],
  ignoreId?: string,
): { valid: boolean; reason?: string } {
  if (!isWithinIslandBounds(x, z, footprintRadius * 0.6 + 0.5)) {
    return { valid: false, reason: 'Outside meadow island boundary' };
  }

  for (const obj of existingObjects) {
    if (ignoreId && obj.id === ignoreId) continue;
    // Allow walking stones and patches to be placed closely, prevent major overlap
    const dx = obj.x - x;
    const dz = obj.z - z;
    const dist = Math.hypot(dx, dz);
    const minDist = Math.max(0.65, footprintRadius * 0.75);
    if (dist < minDist) {
      return { valid: false, reason: 'Too close to another object' };
    }
  }

  return { valid: true };
}

export function validateImportedGameState(raw: unknown): raw is GameState {
  if (!raw || typeof raw !== 'object') return false;
  const data = raw as Record<string, unknown>;
  if (typeof data.version !== 'number' || data.version < 1) return false;
  if (!Array.isArray(data.creatures) || data.creatures.length === 0) return false;
  if (!data.habitat || typeof data.habitat !== 'object') return false;

  const hab = data.habitat as Record<string, unknown>;
  if (typeof hab.name !== 'string' || !Array.isArray(hab.objects)) return false;

  for (const c of data.creatures) {
    if (!c || typeof c !== 'object') return false;
    const cr = c as Record<string, unknown>;
    if (typeof cr.id !== 'string' || typeof cr.name !== 'string') return false;
    if (!cr.traits || typeof cr.traits !== 'object') return false;
    if (!cr.needs || typeof cr.needs !== 'object') return false;
  }

  return true;
}
