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

/** Mutates the given save draft and reports whether a relationship milestone was crossed. */
export function addRelationship(
  save: SaveData,
  a: string,
  b: string,
  amount: number,
): { prevLevel: RelationshipLevel; nextLevel: RelationshipLevel; crossed: boolean } {
  if (a === b) return { prevLevel: 'Strangers', nextLevel: 'Strangers', crossed: false };
  const k = pairKey(a, b);
  const prevVal = save.relationships[k] ?? 0;
  const nextVal = Math.max(0, Math.min(100, prevVal + amount));
  save.relationships[k] = nextVal;
  const prevLevel = relationshipLevel(prevVal);
  const nextLevel = relationshipLevel(nextVal);
  return { prevLevel, nextLevel, crossed: prevLevel !== nextLevel && nextVal > prevVal };
}
