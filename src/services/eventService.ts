/** Tiny typed event bus used to decouple game systems from UI and audio. */
export type GameEvent =
  | { type: 'reach'; x: number; z: number }
  | { type: 'interact'; targetId: string }
  | { type: 'hatched'; eggId: string; definitionId: string; creatureId: string }
  | { type: 'named'; creatureId: string; definitionId: string }
  | { type: 'collected'; itemId: string; total: number }
  | { type: 'care'; action: 'feed' | 'play' | 'pet' | 'rest'; creatureId?: string }
  | { type: 'habitat_placed'; count: number }
  | { type: 'flag'; flag: string }
  | { type: 'egg_crafted'; eggId: string }
  | { type: 'offspring_hatched'; creatureId: string }
  | { type: 'area_discovered'; areaId: string }
  | { type: 'objective_complete'; objectiveId: string }
  | { type: 'chapter_complete'; chapterId: string }
  | { type: 'chapter_start'; chapterId: string };

type Handler = (e: GameEvent) => void;
const handlers = new Set<Handler>();

export const events = {
  emit(e: GameEvent) {
    for (const h of [...handlers]) h(e);
  },
  on(h: Handler) {
    handlers.add(h);
    return () => handlers.delete(h);
  },
};
