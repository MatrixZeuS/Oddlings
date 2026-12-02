import type { HabitatItemId, HabitatObject } from '../../types/habitat';
import { HABITAT_ITEMS } from '../../data/habitatItems';
import { HEART_NEST_POS, HOME_CENTER, HOME_RADIUS } from '../../data/worldAreas';
import { getSave, nextId, pushToast, updateSave } from '../core/GameState';
import { events } from '../../services/eventService';
import { audio } from '../../services/audioService';
import { requestSave } from '../core/autosave';
import { addRelationship } from '../creatures/CreatureRelationships';
import { addJournal } from '../story/JournalManager';
import { runtime, setEmote } from '../core/Runtime';

export function placementIssue(itemId: HabitatItemId, x: number, z: number, ignoreUid?: string): string | null {
  const def = HABITAT_ITEMS[itemId];
  if (Math.hypot(x - HOME_CENTER[0], z - HOME_CENTER[1]) > HOME_RADIUS - def.radius * 0.6) return 'Place it inside the clearing.';
  for (const o of getSave().habitat.objects) {
    if (o.uid === ignoreUid) continue;
    const r = HABITAT_ITEMS[o.itemId].radius;
    if (Math.hypot(o.x - x, o.z - z) < r + def.radius - 0.15) return 'Too close to something else.';
  }
  return null;
}

function addObject(itemId: HabitatItemId, x: number, z: number, rotation = 0): HabitatObject {
  const obj: HabitatObject = { uid: nextId('hab'), itemId, x, z, rotation, food: itemId === 'berry_bowl' ? 0 : undefined };
  updateSave((s) => {
    s.habitat.objects.push(obj);
  });
  return obj;
}

/** Chapter 2: the abandoned nest becomes home. */
export function claimHome(): void {
  updateSave((s) => {
    s.habitat.established = true;
    s.story.flags.home_claimed = true;
    for (const id of ['pebble_lantern', 'flower_pot', 'mushroom_stool'] as HabitatItemId[]) if (!s.habitat.unlockedItems.includes(id)) s.habitat.unlockedItems.push(id);
  });
  if (!getSave().habitat.objects.some((o) => o.itemId === 'moss_bed')) addObject('moss_bed', -9, 31.4, 0.3);
  if (!getSave().habitat.objects.some((o) => o.itemId === 'berry_bowl')) addObject('berry_bowl', -5.2, 31.4, 0);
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
  addObject('heart_nest', HEART_NEST_POS[0], HEART_NEST_POS[1], 0);
}

export function placeObject(itemId: HabitatItemId, x: number, z: number, rotation: number): boolean {
  const issue = placementIssue(itemId, x, z);
  if (issue) {
    audio.denied();
    pushToast({ title: "Can't place here", text: issue, tone: 'warn', icon: 'home' }, 2200);
    return false;
  }
  addObject(itemId, x, z, rotation);
  audio.place();
  const count = getSave().habitat.objects.filter((o) => HABITAT_ITEMS[o.itemId].removable).length;
  events.emit({ type: 'habitat_placed', count });
  // curious Oddlings come to look
  for (const a of runtime.agents.values()) if (Math.hypot(a.x - x, a.z - z) < 8 && a.state !== 'controlled') {
    a.state = 'walking';
    a.target = [x + 0.8, z + 0.6];
    a.focus = `poi:new`;
    a.stateTime = 0;
  }
  requestSave(true);
  return true;
}

export function moveObject(uid: string, x: number, z: number, rotation: number): boolean {
  const obj = getSave().habitat.objects.find((o) => o.uid === uid);
  if (!obj) return false;
  const issue = placementIssue(obj.itemId, x, z, uid);
  if (issue) {
    audio.denied();
    pushToast({ title: "Can't move here", text: issue, tone: 'warn', icon: 'home' }, 2200);
    return false;
  }
  updateSave((s) => {
    const o = s.habitat.objects.find((q) => q.uid === uid);
    if (o) Object.assign(o, { x, z, rotation });
  });
  audio.place();
  requestSave(true);
  return true;
}

export function removeObject(uid: string): void {
  const obj = getSave().habitat.objects.find((o) => o.uid === uid);
  if (!obj || !HABITAT_ITEMS[obj.itemId].removable) return;
  updateSave((s) => {
    s.habitat.objects = s.habitat.objects.filter((o) => o.uid !== uid);
  });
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
  // Everyone notices food. Make at least one creature come eat now, so feeding is visible.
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
    // eating together strengthens bonds
    for (const [id, a] of runtime.agents) {
      const me = runtime.agents.get(creatureId);
      if (id !== creatureId && me && a.state === 'eating' && Math.hypot(a.x - me.x, a.z - me.z) < 2) addRelationship(d, id, creatureId, 2);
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
