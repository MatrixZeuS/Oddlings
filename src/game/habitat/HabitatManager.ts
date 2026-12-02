import type { HabitatItemId, HabitatObject } from '../../types/habitat';
import type { ActiveSanctuaryEnvironment } from '../../types/save';
import { COZY_HABITAT_ITEM_IDS, HABITAT_ITEMS } from '../../data/habitatItems';
import { SANCTUARY_ENVIRONMENTS } from '../../data/sanctuaries';
import { getSave, nextId, pushToast, updateSave } from '../core/GameState';
import { events } from '../../services/eventService';
import { audio } from '../../services/audioService';
import { requestSave } from '../core/autosave';
import { addRelationship } from '../creatures/CreatureRelationships';
import { addJournal } from '../story/JournalManager';
import { runtime, setEmote } from '../core/Runtime';
import { computeHabitatHappiness, sanctuaryAnchor } from '../cozy/CozySimulation';

const MAX_HISTORY = 30;
let undoStack: HabitatObject[][] = [];
let redoStack: HabitatObject[][] = [];

export function snapToGrid(x: number, z: number, enabled: boolean, step = 0.5): [number, number] {
  if (!enabled) return [x, z];
  return [Math.round(x / step) * step, Math.round(z / step) * step];
}

export function clearHabitatHistory(): void {
  undoStack = [];
  redoStack = [];
}

export function canUndoHabitat(): boolean {
  return undoStack.length > 0;
}

export function canRedoHabitat(): boolean {
  return redoStack.length > 0;
}

function pushUndoSnapshot(): void {
  const snapshot = structuredClone(getSave().habitat.objects);
  undoStack.push(snapshot);
  if (undoStack.length > MAX_HISTORY) undoStack.shift();
  redoStack = [];
}

function syncHappiness(): void {
  const s = getSave();
  if (s.mode !== 'cozy' || !s.sanctuary) return;
  const score = computeHabitatHappiness(s.habitat.objects, s.sanctuary.environment);
  updateSave((d) => {
    if (d.sanctuary) d.sanctuary.habitatHappiness = score;
  });
}

export function undoHabitat(): boolean {
  const prev = undoStack.pop();
  if (!prev) return false;
  redoStack.push(structuredClone(getSave().habitat.objects));
  updateSave((s) => {
    s.habitat.objects = prev;
    if (s.mode === 'cozy' && s.sanctuary) {
      s.sanctuary.habitatHappiness = computeHabitatHappiness(prev, s.sanctuary.environment);
    }
  });
  audio.ui();
  requestSave(true);
  return true;
}

export function redoHabitat(): boolean {
  const next = redoStack.pop();
  if (!next) return false;
  undoStack.push(structuredClone(getSave().habitat.objects));
  updateSave((s) => {
    s.habitat.objects = next;
    if (s.mode === 'cozy' && s.sanctuary) {
      s.sanctuary.habitatHappiness = computeHabitatHappiness(next, s.sanctuary.environment);
    }
  });
  audio.ui();
  requestSave(true);
  return true;
}

export function placementIssue(itemId: HabitatItemId, x: number, z: number, ignoreUid?: string, scale = 1): string | null {
  const s = getSave();
  const anchor = sanctuaryAnchor(s);
  const def = HABITAT_ITEMS[itemId];
  const radius = def.radius * Math.max(0.7, Math.min(1.5, scale));
  if (Math.hypot(x - anchor.center[0], z - anchor.center[1]) > anchor.radius - radius * 0.6) {
    return 'Place it inside your sanctuary clearing.';
  }
  for (const o of s.habitat.objects) {
    if (o.uid === ignoreUid) continue;
    const oScale = o.scale ?? 1;
    const r = HABITAT_ITEMS[o.itemId].radius * oScale;
    // Terrain tiles & paths may sit gently near decor with tighter spacing
    const allowance = def.category === 'terrain' || HABITAT_ITEMS[o.itemId].category === 'terrain' ? 0.45 : 0.15;
    if (Math.hypot(o.x - x, o.z - z) < r + radius - allowance) return 'Too close to something else.';
  }
  return null;
}

function addObject(itemId: HabitatItemId, x: number, z: number, rotation = 0, scale = 1): HabitatObject {
  const clampedScale = Math.max(0.7, Math.min(1.5, Number(scale.toFixed(2))));
  const obj: HabitatObject = {
    uid: nextId('hab'),
    itemId,
    x,
    z,
    rotation,
    scale: clampedScale === 1 ? undefined : clampedScale,
    food: itemId === 'berry_bowl' ? 0 : undefined,
  };
  updateSave((s) => {
    s.habitat.objects.push(obj);
  });
  syncHappiness();
  return obj;
}

/** Chapter 2 (Story Adventure): the abandoned nest becomes home. */
export function claimHome(): void {
  const anchor = sanctuaryAnchor(getSave());
  updateSave((s) => {
    s.habitat.established = true;
    s.story.flags.home_claimed = true;
    for (const id of ['pebble_lantern', 'flower_pot', 'mushroom_stool'] as HabitatItemId[]) {
      if (!s.habitat.unlockedItems.includes(id)) s.habitat.unlockedItems.push(id);
    }
  });
  if (!getSave().habitat.objects.some((o) => o.itemId === 'moss_bed')) {
    addObject('moss_bed', anchor.center[0] - 2, anchor.center[1] - 1.6, 0.3);
  }
  if (!getSave().habitat.objects.some((o) => o.itemId === 'berry_bowl')) {
    addObject('berry_bowl', anchor.center[0] + 1.8, anchor.center[1] - 1.6, 0);
  }
  requestSave(true);
}

/** Cozy Life: establish starter layout anchored to the chosen sanctuary biome. */
export function establishCozySanctuaryHabitat(env: ActiveSanctuaryEnvironment): void {
  const def = SANCTUARY_ENVIRONMENTS[env] ?? SANCTUARY_ENVIRONMENTS.meadow;
  updateSave((s) => {
    s.habitat.established = true;
    s.story.flags.home_claimed = true;
    s.story.flags.lab_unlocked = true;
    for (const id of COZY_HABITAT_ITEM_IDS) {
      if (!s.habitat.unlockedItems.includes(id)) s.habitat.unlockedItems.push(id);
    }
  });
  if (getSave().habitat.objects.length === 0) {
    for (const item of def.starterObjects) {
      addObject(item.itemId, def.homeCenter[0] + item.dx, def.homeCenter[1] + item.dz, item.rotation, 1);
    }
  } else {
    syncHappiness();
  }
  clearHabitatHistory();
  requestSave(true);
}

export function unlockItems(ids: HabitatItemId[]): void {
  const s = getSave();
  const fresh = ids.filter((i) => !s.habitat.unlockedItems.includes(i));
  if (!fresh.length) return;
  updateSave((d) => {
    d.habitat.unlockedItems.push(...fresh);
  });
  pushToast({ title: 'New habitat items!', text: fresh.map((i) => HABITAT_ITEMS[i].name).join(', '), tone: 'discovery', icon: 'home' });
}

export function ensureHeartNest(): void {
  if (getSave().habitat.objects.some((o) => o.itemId === 'heart_nest')) return;
  const anchor = sanctuaryAnchor(getSave());
  addObject('heart_nest', anchor.heartNest[0], anchor.heartNest[1], 0);
}

export function placeObject(itemId: HabitatItemId, x: number, z: number, rotation: number, scale = 1): boolean {
  const issue = placementIssue(itemId, x, z, undefined, scale);
  if (issue) {
    audio.denied();
    pushToast({ title: "Can't place here", text: issue, tone: 'warn', icon: 'home' }, 2200);
    return false;
  }
  pushUndoSnapshot();
  addObject(itemId, x, z, rotation, scale);
  audio.place();
  const count = getSave().habitat.objects.filter((o) => HABITAT_ITEMS[o.itemId].removable).length;
  events.emit({ type: 'habitat_placed', count });
  // curious Oddlings come to look
  for (const a of runtime.agents.values()) {
    if (Math.hypot(a.x - x, a.z - z) < 8 && a.state !== 'controlled') {
      a.state = 'walking';
      a.target = [x + 0.8, z + 0.6];
      a.focus = 'poi:new';
      a.stateTime = 0;
    }
  }
  requestSave(true);
  return true;
}

export function moveObject(uid: string, x: number, z: number, rotation: number, scale?: number): boolean {
  const obj = getSave().habitat.objects.find((o) => o.uid === uid);
  if (!obj) return false;
  const nextScale = scale ?? obj.scale ?? 1;
  const issue = placementIssue(obj.itemId, x, z, uid, nextScale);
  if (issue) {
    audio.denied();
    pushToast({ title: "Can't move here", text: issue, tone: 'warn', icon: 'home' }, 2200);
    return false;
  }
  pushUndoSnapshot();
  updateSave((s) => {
    const o = s.habitat.objects.find((q) => q.uid === uid);
    if (o) Object.assign(o, { x, z, rotation, scale: nextScale === 1 ? undefined : Number(nextScale.toFixed(2)) });
  });
  syncHappiness();
  audio.place();
  requestSave(true);
  return true;
}

export function setObjectScale(uid: string, scale: number): void {
  const obj = getSave().habitat.objects.find((o) => o.uid === uid);
  if (!obj) return;
  const def = HABITAT_ITEMS[obj.itemId];
  if (def.scalable === false) return;
  const clamped = Math.max(0.7, Math.min(1.5, Number(scale.toFixed(2))));
  if ((obj.scale ?? 1) === clamped) return;
  pushUndoSnapshot();
  updateSave((s) => {
    const o = s.habitat.objects.find((q) => q.uid === uid);
    if (o) o.scale = clamped === 1 ? undefined : clamped;
  });
  syncHappiness();
  requestSave();
}

export function duplicateObject(uid: string): boolean {
  const s = getSave();
  const obj = s.habitat.objects.find((o) => o.uid === uid);
  if (!obj || !HABITAT_ITEMS[obj.itemId].removable) return false;
  const scale = obj.scale ?? 1;
  const step = HABITAT_ITEMS[obj.itemId].radius * scale * 2 + 0.35;
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const nx = obj.x + Math.cos(ang) * step;
    const nz = obj.z + Math.sin(ang) * step;
    if (!placementIssue(obj.itemId, nx, nz, undefined, scale)) {
      pushUndoSnapshot();
      addObject(obj.itemId, nx, nz, obj.rotation, scale);
      audio.place();
      pushToast({ title: `Duplicated ${HABITAT_ITEMS[obj.itemId].name}`, tone: 'item', icon: 'home' }, 1800);
      requestSave(true);
      return true;
    }
  }
  audio.denied();
  pushToast({ title: 'No room nearby', text: 'Move items slightly apart to duplicate here.', tone: 'warn', icon: 'home' }, 2200);
  return false;
}

export function removeObject(uid: string): void {
  const obj = getSave().habitat.objects.find((o) => o.uid === uid);
  if (!obj || !HABITAT_ITEMS[obj.itemId].removable) return;
  pushUndoSnapshot();
  updateSave((s) => {
    s.habitat.objects = s.habitat.objects.filter((o) => o.uid !== uid);
  });
  syncHappiness();
  requestSave(true);
}

/** Put up to 3 berries from the inventory into a bowl. */
export function fillBowl(uid: string): number {
  const s = getSave();
  const bowl = s.habitat.objects.find((o) => o.uid === uid);
  const have = s.inventory.sweetberry ?? 0;
  if (!bowl) return 0;
  if (have <= 0) {
    audio.denied();
    pushToast({ title: 'No sweetberries', text: 'Gather berries from the red bushes around the meadow.', tone: 'warn', icon: 'berry' });
    return 0;
  }
  const n = Math.min(have, 3, 6 - (bowl.food ?? 0));
  if (n <= 0) {
    pushToast({ title: 'The bowl is full', tone: 'info', icon: 'berry' }, 2000);
    return 0;
  }
  updateSave((d) => {
    d.inventory.sweetberry -= n;
    const b = d.habitat.objects.find((o) => o.uid === uid);
    if (b) b.food = (b.food ?? 0) + n;
  });
  audio.place();
  pushToast({ title: `Added ${n} berr${n === 1 ? 'y' : 'ies'} to the bowl`, text: 'Hungry Oddlings will come to eat.', tone: 'item', icon: 'berry' }, 2600);
  let called = 0;
  for (const [id, a] of runtime.agents) {
    if (id === s.leaderId) continue;
    const c = getSave().creatures[id];
    if (!c || c.needs.fullness > 96) continue;
    a.state = 'walking';
    a.target = [bowl.x + (called - 0.5) * 0.7, bowl.z + 0.8];
    a.focus = `eat:${uid}`;
    a.stateTime = 0;
    setEmote(a, 'food', 1.8);
    called++;
  }
  requestSave(true);
  return n;
}

/** A creature finished eating at a bowl. */
export function consumeBowlFood(creatureId: string, uid: string): void {
  const s = getSave();
  const bowl = s.habitat.objects.find((o) => o.uid === uid);
  if (!bowl || (bowl.food ?? 0) <= 0) return;
  updateSave((d) => {
    const b = d.habitat.objects.find((o) => o.uid === uid);
    if (b) b.food = Math.max(0, (b.food ?? 0) - 1);
    const c = d.creatures[creatureId];
    if (c) {
      c.needs.fullness = Math.min(100, c.needs.fullness + 35);
      c.needs.happiness = Math.min(100, c.needs.happiness + 5);
      c.growth += 3;
    }
    for (const [id, a] of runtime.agents) {
      const me = runtime.agents.get(creatureId);
      if (id !== creatureId && me && a.state === 'eating' && Math.hypot(a.x - me.x, a.z - me.z) < 2) {
        addRelationship(d, id, creatureId, 2);
      }
    }
  });
  audio.eat();
  events.emit({ type: 'care', action: 'feed', creatureId });
  const c = getSave().creatures[creatureId];
  if (c && !s.story.flags.first_bowl_meal) {
    updateSave((d) => {
      d.story.flags.first_bowl_meal = true;
    });
    addJournal({ kind: 'creature', title: 'First meal at home', text: `${c.name} munched happily from the Berry Bowl.`, creatureId });
  }
  requestSave();
}
