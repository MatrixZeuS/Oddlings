import type { ObjectiveDef, StoryState } from '../../types/story';
import { getChapter } from '../../data/chapters';

export function isObjectiveDone(story: StoryState, id: string): boolean {
  return story.completedObjectives.includes(id);
}

export function requiredTarget(o: ObjectiveDef): number {
  if (o.trigger.type === 'collect') return o.trigger.count;
  if (o.trigger.type === 'place_habitat') return o.trigger.count;
  if (o.id === 'c4_clues') return 3;
  return 1;
}

export function objectiveProgress(story: StoryState, o: ObjectiveDef): number {
  return Math.min(requiredTarget(o), story.objectiveProgress[o.id] ?? 0);
}

export function isSatisfied(story: StoryState, o: ObjectiveDef): boolean {
  return objectiveProgress(story, o) >= requiredTarget(o);
}

/** First incomplete required objective of the current chapter (or null when all done). */
export function currentObjective(story: StoryState): ObjectiveDef | null {
  const ch = getChapter(story.chapterId);
  return ch.objectives.find((o) => !story.completedObjectives.includes(o.id)) ?? null;
}

export function activeOptionalObjectives(story: StoryState): ObjectiveDef[] {
  const ch = getChapter(story.chapterId);
  return (ch.optional ?? []).filter((o) => !story.completedObjectives.includes(o.id));
}
