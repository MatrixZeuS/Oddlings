import type { CozyWish, SaveData, SaveMode } from '../../types/save';
import type { GameEvent } from '../../services/eventService';

export function createInitialCozyWishes(): CozyWish[] {
  return [
    { id: 'wish_care', title: 'Bond with an Oddling (pet or play)', eventType: 'pet_or_play', target: 2, progress: 0, done: false },
    { id: 'wish_gather', title: 'Forage berries or wild materials', eventType: 'collect', target: 3, progress: 0, done: false },
    { id: 'wish_decor', title: 'Customize your sanctuary with decor', eventType: 'place_habitat', target: 1, progress: 0, done: false },
    { id: 'wish_feed', title: 'Share a meal from the Berry Bowl', eventType: 'feed', target: 1, progress: 0, done: false },
    { id: 'wish_breed', title: 'Raise a new generation in Breeding', eventType: 'breed', target: 1, progress: 0, done: false },
  ];
}

export function applyCozyEvent(wishes: CozyWish[], event: GameEvent): { wishes: CozyWish[]; completed: CozyWish[] } {
  const completed: CozyWish[] = [];
  const next = wishes.map((w) => {
    if (w.done) return w;
    let inc = 0;
    if (w.eventType === 'pet_or_play' && event.type === 'care' && (event.action === 'pet' || event.action === 'play')) inc = 1;
    else if (w.eventType === 'collect' && event.type === 'collected') inc = 1;
    else if (w.eventType === 'place_habitat' && event.type === 'habitat_placed') inc = 1;
    else if (w.eventType === 'feed' && event.type === 'care' && event.action === 'feed') inc = 1;
    else if (w.eventType === 'breed' && (event.type === 'egg_crafted' || event.type === 'offspring_hatched')) inc = 1;

    if (!inc) return w;
    const progress = Math.min(w.target, w.progress + inc);
    const done = progress >= w.target;
    const updated = { ...w, progress, done };
    if (done) completed.push(updated);
    return updated;
  });
  return { wishes: next, completed };
}

/** Suggest canonical story protagonist names (Bloom, Pebble) when starting Story mode, without duplicating names. */
export function defaultEggNameSuggestion(
  definitionId: string | undefined,
  existingNames: string[],
  mode: SaveMode,
  fallbackFn: (taken: string[]) => string,
): string {
  const taken = new Set(existingNames.map((n) => n.trim().toLowerCase()));
  if (mode === 'story') {
    if (definitionId === 'first_egg' && !taken.has('bloom')) return 'Bloom';
    if (definitionId === 'hollow_egg' && !taken.has('pebble')) return 'Pebble';
  }
  return fallbackFn(existingNames);
}

/** Advance world.timeOfDay smoothly when day/night cycle is enabled (full cycle = ~240s at 1x). */
export function stepTimeOfDay(current: number, dt: number, cycleSpeed = 1 / 240): number {
  const next = (current + dt * cycleSpeed) % 1;
  return next < 0 ? next + 1 : next;
}

export function saveMatchesMode(save: SaveData, mode: SaveMode): boolean {
  return (save.mode ?? 'story') === mode;
}
