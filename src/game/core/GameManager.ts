import { createNewSave, gameStore, getSave, getUI, initialUI, updateSave, updateUI } from './GameState';
import { runtime } from './Runtime';
import { saveService } from '../../services/saveService';
import { requestSave, saveNow } from './autosave';
import { initStory, restoreStory, checkReach } from '../story/StoryManager';
import { ensureStoryEgg } from '../eggs/EggManager';
import { syncAgents, primeGrowthStages, tickCreatures, worldCreatures } from '../creatures/CreatureManager';
import { clearPresenter, pump } from '../story/StoryPresenter';
import { audio } from '../../services/audioService';
import { updateInteractions, buildPois } from '../world/InteractionSystem';
import { updateHatching } from '../eggs/EggHatchingController';
import { updateLeader, updateCompanion, type BehaviorContext, type PointOfInterest } from '../creatures/CreatureBehavior';
import { consumeBowlFood } from '../habitat/HabitatManager';
import { areaAt, surfaceAt, POND, streamX } from '../world/WorldManager';
import { AREAS } from '../../data/worldAreas';
import { events } from '../../services/eventService';
import { pushToast } from './GameState';
import { addJournal } from '../story/JournalManager';
import { OPENING_DURATION } from '../world/CameraController';
import { beginHatch, findEggByDefinition } from '../eggs/EggManager';
import { currentObjective } from '../story/ObjectiveManager';
import { getChapter } from '../../data/chapters';
import type { SaveData } from '../../types/save';

/** Opening cinematic clock (seconds). */
export const cinematic = { time: 0, active: false };

function resetRuntime(): void {
  runtime.agents.clear();
  runtime.input.clickTarget = null;
  runtime.hatchTime = 0;
  runtime.gateOpen.clear();
  runtime.camera.yaw = 0;
  runtime.camera.pitch = 0.42;
  runtime.camera.distance = 6.5;
  clearPresenter();
}

function applyAudioSettings(): void {
  const st = getSave().settings;
  audio.setVolumes({ master: st.master, music: st.music, ambience: st.ambience, sfx: st.sfx });
}

/** Start a brand-new adventure: the opening cinematic begins immediately. */
export function newGame(): void {
  resetRuntime();
  const fresh = createNewSave();
  // keep the player's settings across new games
  fresh.settings = { ...getSave().settings };
  gameStore.set({ save: fresh, ui: { ...initialUI, mode: 'cinematic', loaded: true } });
  initStory();
  ensureStoryEgg('first_egg');
  updateSave((s) => {
    const egg = Object.values(s.eggs).find((e) => e.definitionId === 'first_egg');
    if (egg) egg.state = 'discovered';
  });
  applyAudioSettings();
  cinematic.time = 0;
  cinematic.active = true;
  saveService.write(getSave());
}

export function skipOpening(): void {
  if (!cinematic.active) return;
  cinematic.time = OPENING_DURATION;
}

function finishOpening(): void {
  cinematic.active = false;
  saveService.markSeen('opening');
  const egg = findEggByDefinition('first_egg');
  if (egg) beginHatch(egg.id, { opening: true });
}

/** Load the saved adventure (Continue). */
export function continueGame(): boolean {
  const loaded = saveService.load();
  if (!loaded) return false;
  startFromSave(loaded);
  return true;
}

export function startFromSave(save: SaveData): void {
  resetRuntime();
  // Recover from a reload during a hatching animation: the creature already exists (unnamed).
  for (const egg of Object.values(save.eggs)) {
    if (egg.state === 'hatching') egg.state = save.creatures[egg.creatureId] ? 'hatching' : 'discovered';
  }
  gameStore.set({ save, ui: { ...initialUI, mode: 'explore', loaded: true } });
  initStory();
  // The prologue may have been interrupted before the first egg hatched.
  const first = findEggByDefinition('first_egg') ?? ensureStoryEgg('first_egg');
  if (first.state === 'hidden') updateSave((s) => { s.eggs[first.id].state = 'discovered'; });
  restoreStory();
  syncAgents();
  primeGrowthStages();
  applyAudioSettings();
  const s = getSave();
  const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
  if (leader) runtime.camera.yaw = leader.heading;
  const pendingName = Object.values(s.creatures).find((c) => !c.named);
  if (pendingName) {
    const egg = s.eggs[pendingName.eggId];
    updateUI({ mode: 'hatching', hatch: { eggId: pendingName.eggId, startedAt: Date.now(), skipRequested: false, opening: egg?.definitionId === 'first_egg' } });
    runtime.hatchTime = 1000; // jump straight to the reveal; nothing is replayed or duplicated
  } else if (!s.leaderId) {
    // no creature yet: replay the opening hatch
    newGameFromPrologue();
  }
  pushToast({ title: 'Welcome back!', text: `${getChapter(s.story.chapterId).subtitle}: ${getChapter(s.story.chapterId).title}`, tone: 'info', icon: 'book' }, 3200);
  window.setTimeout(pump, 400);
}

function newGameFromPrologue(): void {
  cinematic.time = saveService.hasSeen('opening') ? OPENING_DURATION - 0.5 : 0;
  cinematic.active = true;
  updateUI({ mode: 'cinematic' });
}

export function resetProgress(): void {
  saveService.clear();
  resetRuntime();
  const settings = getSave().settings;
  const fresh = createNewSave();
  fresh.settings = settings;
  gameStore.set({ save: fresh, ui: { ...initialUI } });
}

export function importSave(save: SaveData): void {
  saveService.write(save);
  startFromSave(save);
}

export function quitToTitle(): void {
  saveNow();
  resetRuntime();
  cinematic.active = false;
  updateUI({ ...initialUI, mode: 'title' });
}

// ───────────────────────────── main update ─────────────────────────────

let reachTimer = 0;
let poiTimer = 0;
let pois: PointOfInterest[] = [];
let periodicSave = 0;
let waterTimer = 0;

export function gameUpdate(dt: number, moveX: number, moveZ: number): void {
  runtime.time += dt;
  const ui = getUI();
  if (ui.mode === 'title') return;

  if (cinematic.active) {
    cinematic.time += dt;
    if (cinematic.time >= OPENING_DURATION) finishOpening();
  }
  updateHatching(dt);

  // gates opening animation
  for (const [id, v] of runtime.gateOpen) if (v > 0 && v < 1) runtime.gateOpen.set(id, Math.min(1, v + dt * 0.35));

  const s = getSave();
  if (ui.mode !== 'explore' && ui.mode !== 'placing') {
    // keep companions breathing during cinematics but frozen in place
    return;
  }
  poiTimer -= dt;
  if (poiTimer <= 0) {
    pois = buildPois();
    poiTimer = 1;
  }
  const leader = s.leaderId ? runtime.agents.get(s.leaderId) ?? null : null;
  const controlsEnabled = ui.mode === 'explore' && !runtime.panelOpen && !ui.dialog && !ui.chapterBanner && !ui.careTarget;
  const ctx: BehaviorContext = {
    save: s,
    chapter: s.story.chapterId,
    leader,
    pois,
    moveX,
    moveZ,
    controlsEnabled,
    onEatAtBowl: consumeBowlFood,
  };
  const list = [...runtime.agents.values()];
  for (const c of worldCreatures()) {
    const a = runtime.agents.get(c.id);
    if (!a) continue;
    if (c.id === s.leaderId) updateLeader(a, c, dt, ctx);
    else updateCompanion(a, c, dt, ctx, list);
    a.y = surfaceAt(a.x, a.z);
    if (a.jump > 0) a.jump = Math.max(0, a.jump - dt * 1.6);
  }
  updateInteractions(dt);
  tickCreatures(dt);

  reachTimer -= dt;
  if (reachTimer <= 0 && leader) {
    reachTimer = 0.25;
    checkReach(leader.x, leader.z);
    const area = areaAt(leader.x, leader.z);
    if (area !== ui.activeArea) updateUI({ activeArea: area });
    if (area && !s.world.discoveredAreas.includes(area)) {
      const def = AREAS.find((a) => a.id === area)!;
      updateSave((d) => {
        d.world.discoveredAreas.push(area);
      });
      if (s.world.discoveredAreas.length > 0 || area !== 'first_nest') {
        pushToast({ title: def.name, text: def.description, tone: 'discovery', icon: 'map' }, 3600);
        audio.discovery();
      }
      addJournal({ kind: 'discovery', title: `Discovered ${def.name}`, text: def.description });
      events.emit({ type: 'area_discovered', areaId: area });
      requestSave(true);
    }
    const cur = currentObjective(s.story);
    runtime.guide = cur?.guide && s.settings.showHints ? cur.guide : null;
  }

  waterTimer -= dt;
  if (waterTimer <= 0 && leader) {
    waterTimer = 0.5;
    const dp = Math.hypot(leader.x - POND.x, leader.z - POND.z) - POND.r;
    const ds = leader.z < 12 ? Math.abs(leader.x - streamX(leader.z)) : 99;
    audio.setWater(Math.max(0, 1 - Math.min(dp, ds) / 9));
  }

  periodicSave += dt;
  if (periodicSave > 30) {
    periodicSave = 0;
    requestSave();
  }
}

export function onSettingsChanged(): void {
  applyAudioSettings();
  requestSave();
}

export function hasPendingNaming(): boolean {
  return Object.values(getSave().creatures).some((c) => !c.named);
}

/** Test/debug hook: step the simulation without rendering (used by automated play-tests). */
export function debugAdvance(seconds: number, moveX = 0, moveZ = 0): void {
  const step = 1 / 30;
  for (let t = 0; t < seconds; t += step) gameUpdate(step, moveX, moveZ);
}

if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__oddlings = { runtime, gameStore, debugAdvance, cinematic };
}
