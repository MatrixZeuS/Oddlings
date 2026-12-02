import { COLLECTIBLE_SPAWNS, type CollectibleSpawn } from '../../data/worldAreas';
import { MATERIALS, FOOD } from '../../data/materials';
import { chapterAtLeast } from '../../data/chapters';
import type { ItemId, MaterialId, SaveData } from '../../types/save';
import { getSave, pushToast, updateSave } from '../core/GameState';
import { events } from '../../services/eventService';
import { audio } from '../../services/audioService';
import { addJournal } from '../story/JournalManager';
import { requestSave } from '../core/autosave';

export function itemName(id: ItemId): string {
  return id === 'sweetberry' ? FOOD.name : MATERIALS[id as MaterialId].name;
}

export function itemColor(id: ItemId): string {
  return id === 'sweetberry' ? FOOD.color : MATERIALS[id as MaterialId].color;
}

/** Is a collectible currently growing at its spawn point? */
export function isSpawnAvailable(spawn: CollectibleSpawn, save: SaveData, now = Date.now()): boolean {
  if (save.mode !== 'cozy' && !chapterAtLeast(save.story.chapterId, spawn.activeFrom)) return false;
  const t = save.collected[spawn.id];
  if (!t) return true;
  return now - t > spawn.respawn * 60_000;
}

export function availableSpawns(save: SaveData): CollectibleSpawn[] {
  const now = Date.now();
  return COLLECTIBLE_SPAWNS.filter((s) => isSpawnAvailable(s, save, now));
}

export function collect(spawnId: string): boolean {
  const save = getSave();
  const spawn = COLLECTIBLE_SPAWNS.find((s) => s.id === spawnId);
  if (!spawn || !isSpawnAvailable(spawn, save)) return false;
  const firstTime = !save.journal.some((j) => j.kind === 'collect' && j.title.includes(itemName(spawn.item)));
  updateSave((s) => {
    s.collected[spawnId] = Date.now();
    s.inventory[spawn.item] = (s.inventory[spawn.item] ?? 0) + 1;
  });
  const total = getSave().inventory[spawn.item];
  audio.pickup();
  pushToast({ title: `+1 ${itemName(spawn.item)}`, text: `You now have ${total}.`, tone: 'item', icon: spawn.item }, 2600);
  if (firstTime && spawn.item !== 'sweetberry') {
    const m = MATERIALS[spawn.item as MaterialId];
    addJournal({ kind: 'collect', title: `Discovered ${m.name}`, text: `${m.description} Found in ${m.foundIn}.` });
  }
  events.emit({ type: 'collected', itemId: spawn.item, total });
  requestSave(spawn.item !== 'sweetberry');
  return true;
}

export function hasItems(recipe: Partial<Record<ItemId, number>>): boolean {
  const inv = getSave().inventory;
  return (Object.entries(recipe) as [ItemId, number][]).every(([k, n]) => (inv[k] ?? 0) >= n);
}
