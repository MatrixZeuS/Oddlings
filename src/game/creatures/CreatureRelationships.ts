import { pairKey } from '../../utils/ids';
import type { SaveData } from '../../types/save';

export type RelationshipLevel = 'Strangers' | 'Acquaintances' | 'Friends' | 'Close Companions';

export function relationshipLevel(v: number): RelationshipLevel {
  if (v >= 75) return 'Close Companions';
  if (v >= 40) return 'Friends';
  if (v >= 15) return 'Acquaintances';
  return 'Strangers';
}

export function getRelationship(save: SaveData, a: string, b: string): number {
  return save.relationships[pairKey(a, b)] ?? 0;
}

/** Mutates the given save draft. */
export function addRelationship(save: SaveData, a: string, b: string, amount: number): void {
  if (a === b) return;
  const k = pairKey(a, b);
  save.relationships[k] = Math.max(0, Math.min(100, (save.relationships[k] ?? 0) + amount));
}
