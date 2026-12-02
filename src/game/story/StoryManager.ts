import type { ChapterId, ObjectiveDef, ObjectiveTrigger } from '../../types/story';
import type { GameEvent } from '../../services/eventService';
import { events } from '../../services/eventService';
import { CHAPTERS, getChapter } from '../../data/chapters';
import { getSave, pushToast, updateSave, updateUI } from '../core/GameState';
import { currentObjective, isSatisfied, requiredTarget } from './ObjectiveManager';
import { applyChapterStart, applyObjectiveComplete } from './StoryEvents';
import { showBanner } from './StoryPresenter';
import { addJournal } from './JournalManager';
import { requestSave } from '../core/autosave';
import { grantGrowthToAll } from '../creatures/CreatureManager';
import { audio } from '../../services/audioService';
import { applyCozyEvent, createInitialCozyWishes } from '../cozy/CozyManager';

const OBJECTIVE_GROWTH = 10;

function matches(t: ObjectiveTrigger, e: GameEvent): number {
  switch (t.type) {
    case 'reach':
      return e.type === 'reach' && Math.hypot(e.x - t.x, e.z - t.z) <= t.radius ? 1 : 0;
    case 'interact':
      return e.type === 'interact' && e.targetId === t.targetId ? 1 : 0;
    case 'hatch':
      return e.type === 'hatched' && e.definitionId === t.eggDefinitionId ? 1 : 0;
    case 'named':
      return e.type === 'named' && e.definitionId === t.eggDefinitionId ? 1 : 0;
    case 'collect':
      return e.type === 'collected' && e.itemId === t.itemId ? 1 : 0;
    case 'care':
      return e.type === 'care' && e.action === t.action ? 1 : 0;
    case 'place_habitat':
      return e.type === 'habitat_placed' ? 1 : 0;
    case 'flag':
      return e.type === 'flag' && e.flag === t.flag ? 1 : 0;
    case 'craft_egg':
      return e.type === 'egg_crafted' ? 1 : 0;
    case 'hatch_offspring':
      return e.type === 'offspring_hatched' ? 1 : 0;
    default:
      return 0;
  }
}

let transitioning = false;

/** Record progress for every incomplete objective of the current chapter, then complete what is satisfied. */
function handle(e: GameEvent): void {
  const save = getSave();
  if (save.mode === 'cozy') {
    const currentWishes = save.cozyWishes ?? createInitialCozyWishes();
    const { wishes, completed } = applyCozyEvent(currentWishes, e);
    if (wishes !== currentWishes) {
      updateSave((s) => {
        s.cozyWishes = wishes;
      });
      for (const w of completed) {
        pushToast({ title: 'Cozy Wish complete!', text: w.title, tone: 'story', icon: 'check' }, 3200);
        audio.discovery();
        grantGrowthToAll(OBJECTIVE_GROWTH);
        requestSave(true);
      }
    }
    return;
  }
  const story = save.story;
  const ch = getChapter(story.chapterId);
  if (ch.sealed) return;
  const all: ObjectiveDef[] = [...ch.objectives, ...(ch.optional ?? [])];
  const deltas: Record<string, number> = {};
  for (const o of all) {
    if (story.completedObjectives.includes(o.id)) continue;
    const m = matches(o.trigger, e);
    if (m > 0) deltas[o.id] = m;
  }
  if (!Object.keys(deltas).length) return;
  updateSave((s) => {
    for (const [id, d] of Object.entries(deltas)) {
      const o = all.find((x) => x.id === id)!;
      const counted = o.trigger.type === 'collect' || o.trigger.type === 'place_habitat';
      s.story.objectiveProgress[id] = counted ? (s.story.objectiveProgress[id] ?? 0) + d : requiredTarget(o);
    }
  });
  if (Object.keys(deltas).some((id) => all.find((o) => o.id === id)?.counted)) updateUI((ui) => ({ objectiveFlash: ui.objectiveFlash + 1 }));
  sweep();
}

/** Complete satisfied objectives in order; finish the chapter when everything required is done. */
export function sweep(): void {
  if (transitioning) return;
  let guard = 0;
  while (guard++ < 20) {
    const story = getSave().story;
    const ch = getChapter(story.chapterId);
    for (const o of ch.optional ?? []) if (!story.completedObjectives.includes(o.id) && isSatisfied(story, o)) completeObjective(o, true);
    const cur = currentObjective(getSave().story);
    if (!cur) {
      if (!ch.sealed) completeChapter(ch.id);
      return;
    }
    if (!isSatisfied(getSave().story, cur)) return;
    completeObjective(cur, false);
  }
}

function completeObjective(o: ObjectiveDef, optional: boolean): void {
  updateSave((s) => {
    if (!s.story.completedObjectives.includes(o.id)) s.story.completedObjectives.push(o.id);
    s.story.objectiveProgress[o.id] = Math.max(s.story.objectiveProgress[o.id] ?? 0, requiredTarget(o));
  });
  if (!optional) grantGrowthToAll(OBJECTIVE_GROWTH);
  if (o.trigger.type !== 'named' && o.trigger.type !== 'hatch') {
    pushToast({ title: optional ? 'Bonus discovery!' : 'Objective complete', text: o.text.replace(/^Optional: /, ''), tone: 'story', icon: 'check' }, 3000);
    audio.discovery();
  }
  updateUI((ui) => ({ objectiveFlash: ui.objectiveFlash + 1 }));
  applyObjectiveComplete(o.id);
  events.emit({ type: 'objective_complete', objectiveId: o.id });
  requestSave(true);
}

function completeChapter(id: ChapterId): void {
  const ch = getChapter(id);
  const next = CHAPTERS[ch.index + 1];
  transitioning = true;
  updateSave((s) => {
    if (!s.story.completedChapters.includes(id)) s.story.completedChapters.push(id);
    if (next) {
      s.story.chapterId = next.id;
    }
  });
  addJournal({ kind: 'story', title: `${ch.subtitle} complete: ${ch.title}`, text: ch.outro });
  events.emit({ type: 'chapter_complete', chapterId: id });
  requestSave(true);
  transitioning = false;
  if (next) {
    const startNext = () => {
      addJournal({ kind: 'story', title: `${next.subtitle}: ${next.title}`, text: next.intro });
      applyChapterStart(next.id, true);
      events.emit({ type: 'chapter_start', chapterId: next.id });
      sweep();
    };
    if (id === 'prologue') {
      showBanner(next.id, 'start', startNext);
    } else {
      showBanner(id, 'complete');
      showBanner(next.id, 'start', startNext);
    }
  }
}

export function checkReach(x: number, z: number): void {
  handle({ type: 'reach', x, z });
}

let unsub: (() => void) | null = null;
export function initStory(): void {
  unsub?.();
  unsub = events.on(handle);
}

/** Re-apply idempotent chapter effects after loading a save. */
export function restoreStory(): void {
  const save = getSave();
  if (save.mode === 'cozy') return;
  const id = save.story.chapterId;
  const idx = getChapter(id).index;
  for (const ch of CHAPTERS) if (ch.index <= idx) applyChapterStart(ch.id, false);
  sweep();
}

/** For the HUD: progress text like "2/3". */
export function progressText(o: ObjectiveDef): string | null {
  const t = requiredTarget(o);
  if (t <= 1) return null;
  const p = Math.min(t, getSave().story.objectiveProgress[o.id] ?? 0);
  return `${p}/${t}`;
}
