import type { SaveData, MaterialId } from '../../types/save';
import type { EggRecord } from '../../types/egg';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import { AREAS } from '../../data/worldAreas';
import { MATERIALS, MATERIAL_IDS } from '../../data/materials';

export const COZY_WILD_EGG_IDS = ['first_egg', 'hollow_egg', 'moss_egg', 'crystal_egg', 'starlight_egg', 'cloud_egg', 'shadow_egg'] as const;

export interface WildEggClue {
  definitionId: string;
  title: string;
  areaName: string;
  rarity: 'common' | 'uncommon' | 'rare';
  lore: string;
  traitHint: string;
  status: 'hidden' | 'discovered' | 'hatched';
  eggId?: string;
}

/** Inspect Cozy wild eggs (ensuring unique per-sanctuary discovery state). */
export function cozyWildEggClues(save: SaveData): WildEggClue[] {
  const eggs = Object.values(save.eggs);
  return COZY_WILD_EGG_IDS.map((defId) => {
    const def = EGG_DEFINITIONS[defId];
    const areaName = AREAS.find((a) => a.id === def.areaId)?.name ?? 'Whispering Meadow';
    const match = eggs.find((e) => e.definitionId === defId);
    const seenInSanctuary = save.sanctuary?.discoveredEggs.includes(defId) ?? false;
    const status: WildEggClue['status'] =
      match?.state === 'hatched'
        ? 'hatched'
        : match?.state === 'discovered' || match?.state === 'hatching' || seenInSanctuary
          ? 'discovered'
          : 'hidden';
    return {
      definitionId: defId,
      title: def.title,
      areaName,
      rarity: def.rarity,
      lore: def.lore,
      traitHint: def.traitHint ?? 'A mysterious little egg waiting in the meadow.',
      status,
      eggId: match?.id,
    };
  });
}

/** Check if an authored egg can still be discovered in Cozy mode (never duplicates once hatched/collected). */
export function canDiscoverCozyEgg(save: SaveData, egg: EggRecord): boolean {
  if (egg.state !== 'hidden') return false;
  if (egg.kind !== 'offspring' && save.sanctuary?.discoveredEggs.includes(egg.definitionId)) return false;
  return true;
}

export function markCozyEggDiscovered(save: SaveData, definitionId: string): void {
  if (!save.sanctuary) return;
  if (!save.sanctuary.discoveredEggs.includes(definitionId)) {
    save.sanctuary.discoveredEggs.push(definitionId);
  }
}

export interface CozyMaterialEntry {
  id: MaterialId;
  name: string;
  foundIn: string;
  description: string;
  count: number;
  discovered: boolean;
}

export function cozyMaterialGuide(save: SaveData): CozyMaterialEntry[] {
  return MATERIAL_IDS.map((id) => {
    const def = MATERIALS[id];
    const count = save.inventory[id] ?? 0;
    const journalFound = save.journal.some((j) => j.kind === 'collect' && j.title.includes(def.name));
    return {
      id,
      name: def.name,
      foundIn: def.foundIn,
      description: def.description,
      count,
      discovered: count > 0 || journalFound,
    };
  });
}
