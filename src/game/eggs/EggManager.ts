import type { EggRecord } from '../../types/egg';
import { getSave, nextId, pushToast, updateSave, updateUI } from '../core/GameState';
import { createStoryEgg, eggTitle } from './EggFactory';
import { createCreatureRecord } from '../creatures/CreatureFactory';
import { events } from '../../services/eventService';
import { addJournal } from '../story/JournalManager';
import { audio } from '../../services/audioService';
import { runtime } from '../core/Runtime';
import { requestSave } from '../core/autosave';
import { AREAS } from '../../data/worldAreas';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import { isWalkable, nearestWalkable } from '../world/WorldManager';
import { openingEndYaw } from '../world/CameraController';

export function findEggByDefinition(defId: string): EggRecord | undefined {
  return Object.values(getSave().eggs).find((e) => e.definitionId === defId);
}

/** Create an authored story egg in the world (idempotent). */
export function ensureStoryEgg(defId: string): EggRecord {
  const existing = findEggByDefinition(defId);
  if (existing) return existing;
  const eggId = nextId('egg');
  const creatureId = nextId('odd');
  const egg = createStoryEgg(defId, eggId, creatureId, getSave().createdAt);
  updateSave((s) => {
    s.eggs[eggId] = egg;
  });
  return egg;
}

export function discoverEgg(eggId: string): void {
  const egg = getSave().eggs[eggId];
  if (!egg || egg.state !== 'hidden') return;
  updateSave((s) => {
    s.eggs[eggId].state = 'discovered';
  });
  audio.discovery();
  const area = AREAS.find((a) => a.id === egg.areaId);
  pushToast({ title: 'You found an egg!', text: `${eggTitle(egg)} · ${area?.name ?? ''}`, tone: 'discovery', icon: 'egg' });
  addJournal({ kind: 'discovery', title: `Found ${eggTitle(egg)}`, text: EGG_DEFINITIONS[egg.definitionId]?.lore ?? 'A new egg, warm to the touch.' });
  requestSave(true);
}

/**
 * Start the reusable hatching sequence. The creature record is committed immediately
 * (unnamed) with a pre-reserved id, so reloading mid-animation can neither lose nor duplicate it.
 */
export function beginHatch(eggId: string, opts: { opening?: boolean } = {}): void {
  const save = getSave();
  const egg = save.eggs[eggId];
  if (!egg || egg.state === 'hatched' || !egg.genome || !egg.personality) return;
  if (!save.creatures[egg.creatureId]) {
    const parentGen = egg.parentIds ? Math.max(...egg.parentIds.map((id) => save.creatures[id]?.generation ?? 1)) + 1 : 1;
    const creature = createCreatureRecord({
      id: egg.creatureId,
      eggId: egg.id,
      genome: egg.genome,
      personality: egg.personality,
      species: egg.species ?? 'Oddling',
      discovery: egg.kind,
      areaId: egg.areaId,
      parentIds: egg.parentIds,
      generation: parentGen,
      position: [egg.position[0] + 0.3, egg.position[1] + 0.9],
      inheritance: egg.inheritance,
    });
    updateSave((s) => {
      s.creatures[creature.id] = creature;
    });
  }
  updateSave((s) => {
    s.eggs[eggId].state = 'hatching';
  });
  requestSave(true);
  runtime.hatchTime = 0;
  arrangeWatchers(egg.position, !!opts.opening);
  updateUI({ mode: 'hatching', hatch: { eggId, startedAt: Date.now(), skipRequested: false, opening: !!opts.opening }, prompt: null, careTarget: null });
}

/** Choose the camera side and gather every Oddling around the egg so they can watch (and stay in frame). */
function arrangeWatchers(pos: [number, number], opening: boolean): void {
  const s = getSave();
  const [ex, ez] = pos;
  const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
  let yaw = opening ? openingEndYaw() : leader ? Math.atan2(leader.x - ex, leader.z - ez) : runtime.camera.yaw + Math.PI;
  // make sure the camera side is open ground
  for (let i = 0; i < 8 && !isWalkable(ex + Math.sin(yaw) * 2.2, ez + Math.cos(yaw) * 2.2, 0.3, s.story.chapterId, [], s.mode); i++) yaw += Math.PI / 4;
  runtime.hatchYaw = yaw;
  const watchers = [...runtime.agents.values()];
  watchers.forEach((a, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const k = Math.floor(i / 2);
    const ang = yaw + side * (1.4 + k * 0.38);
    const r = 1.45 + k * 0.3;
    const [x, z] = nearestWalkable(ex + Math.sin(ang) * r, ez + Math.cos(ang) * r, 0.3, s.story.chapterId, s.mode);
    a.x = x;
    a.z = z;
    a.heading = Math.atan2(ex - x, ez - z);
    a.lookAt = [ex, ez];
    a.state = 'curious';
    a.target = null;
    a.moving = false;
    a.focus = null;
    a.nextDecision = 3;
  });
}

/** Called by the hatching controller when the creature has emerged and greeted the world. */
export function revealHatchling(eggId: string): void {
  const egg = getSave().eggs[eggId];
  if (!egg) return;
  events.emit({ type: 'hatched', eggId, definitionId: egg.definitionId, creatureId: egg.creatureId });
  updateUI({ naming: egg.creatureId, reveal: { creatureId: egg.creatureId, family: egg.kind === 'offspring' } });
}

export function isNameTaken(name: string, exceptId?: string): boolean {
  const n = name.trim().toLowerCase();
  return Object.values(getSave().creatures).some((c) => c.id !== exceptId && c.named && c.name.toLowerCase() === n);
}
