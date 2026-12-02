import { createNewSave, gameStore, getSave, getUI, initialUI, updateSave, updateUI, pushToast } from './GameState';
import { runtime } from './Runtime';
import { saveService } from '../../services/saveService';
import { cozyLifeSaveService } from '../../services/cozyLifeSaveService';
import { requestSave, saveNow } from './autosave';
import { initStory, restoreStory, checkReach } from '../story/StoryManager';
import { ensureStoryEgg, beginHatch, findEggByDefinition } from '../eggs/EggManager';
import { createStoryEgg } from '../eggs/EggFactory';
import { syncAgents, primeGrowthStages, tickCreatures, worldCreatures, checkGrowthMilestone } from '../creatures/CreatureManager';
import { clearPresenter, pump } from '../story/StoryPresenter';
import { audio } from '../../services/audioService';
import { updateInteractions, buildPois } from '../world/InteractionSystem';
import { updateHatching } from '../eggs/EggHatchingController';
import { updateLeader, updateCompanion, type BehaviorContext, type PointOfInterest } from '../creatures/CreatureBehavior';
import { consumeBowlFood, establishCozySanctuaryHabitat, clearHabitatHistory } from '../habitat/HabitatManager';
import { areaAt, nearestWalkable, surfaceAt, POND, streamX } from '../world/WorldManager';
import { AREAS, GATES, TRAVEL_ISLANDS, type TravelIslandDef } from '../../data/worldAreas';
import { events } from '../../services/eventService';
import { addJournal } from '../story/JournalManager';
import { OPENING_DURATION } from '../world/CameraController';
import { currentObjective } from '../story/ObjectiveManager';
import { getChapter } from '../../data/chapters';
import { nextTimePreset } from '../../three/lighting/dayNight';
import { createInitialCozyWishes, stepTimeOfDay } from '../cozy/CozyManager';
import { applyOfflineProgression, nextWeather } from '../cozy/CozySimulation';
import { COZY_WILD_EGG_IDS } from '../cozy/CozyDiscoveryManager';
import { SANCTUARY_ENVIRONMENTS, WEATHER_LABELS } from '../../data/sanctuaries';
import { nextId } from './GameState';
import type {
  ActiveSanctuaryEnvironment,
  SanctuaryTheme,
  SaveData,
  SaveMode,
  StarterEggChoice,
} from '../../types/save';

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
  runtime.camera.panX = 0;
  runtime.camera.panZ = 0;
  clearHabitatHistory();
  clearPresenter();
}

function applyAudioSettings(): void {
  const st = getSave().settings;
  const muted = getUI().muted;
  audio.setVolumes({ master: muted ? 0 : st.master, music: st.music, ambience: st.ambience, sfx: st.sfx });
}

export function toggleMute(): void {
  updateUI((ui) => ({ muted: !ui.muted }));
  applyAudioSettings();
}

export function togglePause(force?: boolean): void {
  const ui = getUI();
  if (ui.mode === 'title') return;
  const next = typeof force === 'boolean' ? force : !ui.paused;
  updateUI({ paused: next });
}

export function setSimSpeed(speed: 1 | 2): void {
  updateUI({ simSpeed: speed });
}

export function cycleTimeOfDay(): void {
  const next = nextTimePreset(getSave().world.timeOfDay);
  updateSave((s) => {
    s.world.timeOfDay = next.timeOfDay;
  });
  pushToast({ title: `${next.label} light`, text: 'Whispering Meadow shifts gently.', tone: 'info', icon: 'sun' }, 1800);
  requestSave();
}

export function toggleAutoDayCycle(): void {
  const next = !getSave().autoDayCycle;
  updateSave((s) => {
    s.autoDayCycle = next;
  });
  requestSave();
}

export function cycleWeather(): void {
  const s = getSave();
  if (s.mode !== 'cozy' || !s.sanctuary) return;
  const next = nextWeather(s.sanctuary.weather);
  updateSave((d) => {
    if (d.sanctuary) d.sanctuary.weather = next;
  });
  const info = WEATHER_LABELS[next];
  pushToast({ title: info.label, text: info.description, tone: 'info', icon: 'cloud' }, 2000);
  requestSave();
}

export function toggleAutoWeather(): void {
  updateSave((d) => {
    if (d.sanctuary) d.sanctuary.autoWeather = !d.sanctuary.autoWeather;
  });
  requestSave();
}

export function focusCreature(id: string | null): void {
  runtime.camera.panX = 0;
  runtime.camera.panZ = 0;
  updateUI({ focusCreatureId: id });
}

export function enterPhotoMode(): void {
  const s = getSave();
  const ui = getUI();
  runtime.panelOpen = false;
  updateUI({
    mode: 'photo',
    prompt: null,
    careTarget: null,
    focusCreatureId: ui.focusCreatureId ?? s.leaderId,
  });
}

export function exitPhotoMode(): void {
  const ui = getUI();
  if (ui.mode === 'photo') {
    updateUI({ mode: 'explore' });
  }
}

export function openIslandsModal(open: boolean): void {
  updateUI({ islandsOpen: open, careTarget: null });
}

/** Travel directly between islands & floating sky landscapes, bringing following Oddlings along cleanly. */
export function travelToIsland(islandId: TravelIslandDef['id']): void {
  const dest = TRAVEL_ISLANDS.find((i) => i.id === islandId);
  if (!dest) return;
  const s = getSave();
  const [tx, tz] = nearestWalkable(dest.landing[0], dest.landing[1], 0.35, s.story.chapterId, s.mode);
  const leaderId = s.leaderId;
  runtime.input.clickTarget = null;

  let idx = 0;
  for (const [id, agent] of runtime.agents) {
    const c = s.creatures[id];
    if (id === leaderId) {
      agent.x = tx;
      agent.z = tz;
      agent.y = surfaceAt(tx, tz);
      agent.moving = false;
      agent.target = null;
      agent.stuckTime = 0;
    } else if (c && !c.staysHome) {
      const ang = idx * 1.45 + 0.6;
      const rad = 1.4 + (idx % 3) * 0.45;
      const [cx, cz] = nearestWalkable(tx + Math.cos(ang) * rad, tz + Math.sin(ang) * rad, 0.35, s.story.chapterId, s.mode);
      agent.x = cx;
      agent.z = cz;
      agent.y = surfaceAt(cx, cz);
      agent.moving = false;
      agent.target = null;
      agent.stuckTime = 0;
      idx++;
    }
  }

  updateSave((d) => {
    d.world.player = [tx, tz];
    for (const [id, agent] of runtime.agents) {
      if (d.creatures[id]) d.creatures[id].position = [agent.x, agent.z];
    }
  });
  const area = areaAt(tx, tz);
  updateUI({ islandsOpen: false, activeArea: area, focusCreatureId: null });
  runtime.camera.panX = 0;
  runtime.camera.panZ = 0;
  audio.discovery();
  pushToast({ title: `Arrived at ${dest.name}`, text: dest.subtitle, tone: 'discovery', icon: 'map' }, 3200);
  requestSave(true);
}

/** Start a brand-new Story Adventure: the opening cinematic begins immediately. */
export function newGame(): void {
  resetRuntime();
  const fresh = createNewSave('story');
  fresh.settings = { ...getSave().settings };
  gameStore.set({ save: fresh, ui: { ...initialUI, mode: 'cinematic', loaded: true, muted: getUI().muted } });
  initStory();
  ensureStoryEgg('first_egg');
  ensureStoryEgg('cloud_egg');
  ensureStoryEgg('shadow_egg');
  updateSave((s) => {
    const egg = Object.values(s.eggs).find((e) => e.definitionId === 'first_egg');
    if (egg) egg.state = 'discovered';
  });
  applyAudioSettings();
  cinematic.time = 0;
  cinematic.active = true;
  saveService.write(getSave());
}

export interface CozySanctuarySetupConfig {
  name: string;
  environment: ActiveSanctuaryEnvironment;
  theme: SanctuaryTheme;
  starterEgg: StarterEggChoice;
}

/** Create a brand-new personalized Cozy Life sanctuary and start hatching its first Oddling. */
export function newCozySanctuary(config: CozySanctuarySetupConfig): void {
  resetRuntime();
  const now = Date.now();
  const def = SANCTUARY_ENVIRONMENTS[config.environment] ?? SANCTUARY_ENVIRONMENTS.meadow;
  const sanctuaryName = config.name.trim().slice(0, 32) || def.name;
  const fresh = createNewSave('cozy');
  fresh.settings = { ...getSave().settings };
  fresh.story.flags = {
    trail_revealed: true,
    home_claimed: true,
    clues_done: true,
    lab_unlocked: true,
  };
  fresh.cozyWishes = createInitialCozyWishes();
  fresh.world.player = [...def.spawnPoint];
  fresh.world.discoveredAreas = [def.areaId];
  fresh.sanctuary = {
    id: `sanc_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: sanctuaryName,
    environment: config.environment,
    theme: config.theme,
    weather: def.defaultWeather,
    autoWeather: true,
    habitatHappiness: 55,
    lastSimulatedAt: now,
    discoveredEggs: [config.starterEgg],
    milestoneRewards: [],
  };

  gameStore.set({ save: fresh, ui: { ...initialUI, mode: 'explore', loaded: true, muted: getUI().muted } });
  initStory();
  establishCozySanctuaryHabitat(config.environment);
  for (const g of GATES) if (g.opensAt !== null) runtime.gateOpen.set(g.id, 1);

  // Place starter egg right in the chosen sanctuary clearing
  const starterEgg = ensureStoryEgg(config.starterEgg);
  updateSave((s) => {
    const egg = s.eggs[starterEgg.id];
    if (egg) {
      egg.state = 'discovered';
      egg.position = [def.spawnPoint[0], def.spawnPoint[1]];
      egg.areaId = def.areaId;
    }
  });

  // Populate remaining wild Cozy eggs cleanly as hidden discoveries across the biome map
  for (const wildDefId of COZY_WILD_EGG_IDS) {
    if (wildDefId === config.starterEgg) continue;
    const eggId = nextId('egg');
    const creatureId = nextId('odd');
    const wildEgg = createStoryEgg(wildDefId, eggId, creatureId, fresh.createdAt);
    if (Math.hypot(wildEgg.position[0] - def.homeCenter[0], wildEgg.position[1] - def.homeCenter[1]) < 4.5) {
      wildEgg.position = config.environment === 'mushroom' ? [-11.8, 18.8] : config.environment === 'crystal' ? [24.0, 33.0] : [0.5, 1.8];
    }
    updateSave((s) => {
      s.eggs[eggId] = wildEgg;
    });
  }

  addJournal({
    kind: 'story',
    title: `Founded ${sanctuaryName}`,
    text: `You settled into ${def.name}. Raise your Oddlings, decorate the sanctuary, and discover wild eggs at your own pace.`,
  });

  applyAudioSettings();
  saveService.setActiveMode('cozy');
  cozyLifeSaveService.setActiveSanctuaryId(fresh.sanctuary.id);
  saveService.write(getSave());
  beginHatch(starterEgg.id, { opening: true });
}

/** Backwards-compatible wrapper for launching a Cozy sanctuary directly (e.g., ?autostart=1&mode=cozy). */
export function newCozyGame(starterChoice: StarterEggChoice = 'first_egg'): void {
  newCozySanctuary({
    name: 'Meadow Sanctuary',
    environment: 'meadow',
    theme: 'moss_cream',
    starterEgg: starterChoice,
  });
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

/** Load the saved adventure (Continue) for the requested or active mode. */
export function continueGame(mode?: SaveMode, sanctuaryId?: string): boolean {
  const loaded =
    mode === 'cozy' && sanctuaryId ? cozyLifeSaveService.loadSanctuary(sanctuaryId) : saveService.load(mode);
  if (!loaded) return false;
  startFromSave(loaded);
  return true;
}

export function startFromSave(rawSave: SaveData): void {
  resetRuntime();
  let save = rawSave;
  let offlineMinutes = 0;
  let offlineGrew: string[] = [];

  if (save.mode === 'cozy') {
    const offline = applyOfflineProgression(save, Date.now());
    save = offline.save;
    offlineMinutes = offline.elapsedMinutes;
    offlineGrew = offline.grewIds;
    if (save.sanctuary) cozyLifeSaveService.setActiveSanctuaryId(save.sanctuary.id);
  }

  for (const egg of Object.values(save.eggs)) {
    if (egg.state === 'hatching') egg.state = save.creatures[egg.creatureId] ? 'hatching' : 'discovered';
  }
  saveService.setActiveMode(save.mode ?? 'story');
  gameStore.set({ save, ui: { ...initialUI, mode: 'explore', loaded: true, muted: getUI().muted } });
  initStory();
  if (save.mode === 'cozy') {
    for (const g of GATES) if (g.opensAt !== null) runtime.gateOpen.set(g.id, 1);
    ensureStoryEgg('cloud_egg');
    ensureStoryEgg('shadow_egg');
    saveService.write(getSave());
  } else {
    const first = findEggByDefinition('first_egg') ?? ensureStoryEgg('first_egg');
    if (first.state === 'hidden') updateSave((s) => { s.eggs[first.id].state = 'discovered'; });
    ensureStoryEgg('cloud_egg');
    ensureStoryEgg('shadow_egg');
    restoreStory();
  }
  syncAgents();
  primeGrowthStages();
  for (const id of offlineGrew) checkGrowthMilestone(id);
  applyAudioSettings();
  const s = getSave();
  const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
  if (leader) runtime.camera.yaw = leader.heading;
  const pendingName = Object.values(s.creatures).find((c) => !c.named);
  if (pendingName) {
    const egg = s.eggs[pendingName.eggId];
    updateUI({ mode: 'hatching', hatch: { eggId: pendingName.eggId, startedAt: Date.now(), skipRequested: false, opening: egg?.definitionId === 'first_egg' } });
    runtime.hatchTime = 1000;
  } else if (!s.leaderId) {
    if (s.mode === 'cozy') {
      const starter = Object.values(s.eggs).find((e) => e.state !== 'hatched');
      if (starter) beginHatch(starter.id, { opening: true });
    } else {
      newGameFromPrologue();
    }
  }
  const subtitle =
    s.mode === 'cozy'
      ? offlineMinutes >= 5
        ? 'Your Oddlings rested & grew while you were away.'
        : SANCTUARY_ENVIRONMENTS[s.sanctuary?.environment ?? 'meadow']?.name ?? 'Cozy Life Sanctuary'
      : `${getChapter(s.story.chapterId).subtitle}: ${getChapter(s.story.chapterId).title}`;
  pushToast(
    {
      title: s.mode === 'cozy' ? `Welcome back to ${s.sanctuary?.name ?? 'your sanctuary'}!` : 'Welcome back!',
      text: subtitle,
      tone: 'info',
      icon: 'book',
    },
    3400,
  );
  if (s.mode !== 'cozy') window.setTimeout(pump, 400);
}

function newGameFromPrologue(): void {
  cinematic.time = saveService.hasSeen('opening') ? OPENING_DURATION - 0.5 : 0;
  cinematic.active = true;
  updateUI({ mode: 'cinematic' });
}

export function resetProgress(mode?: SaveMode): void {
  const m = mode ?? getSave().mode;
  saveService.clear(m);
  resetRuntime();
  const settings = getSave().settings;
  const fresh = createNewSave(m);
  fresh.settings = settings;
  gameStore.set({ save: fresh, ui: { ...initialUI, muted: getUI().muted } });
}

export function importSave(save: SaveData): void {
  saveService.write(save);
  startFromSave(save);
}

export function quitToTitle(): void {
  saveNow();
  resetRuntime();
  cinematic.active = false;
  updateUI({ ...initialUI, mode: 'title', muted: getUI().muted });
}

// ───────────────────────────── main update ─────────────────────────────

let reachTimer = 0;
let poiTimer = 0;
let pois: PointOfInterest[] = [];
let periodicSave = 0;
let waterTimer = 0;
let dayCycleAccum = 0;
let weatherAccum = 0;

export function gameUpdate(dt: number, moveX: number, moveZ: number): void {
  const ui = getUI();
  if (ui.mode === 'title' || ui.paused) return;
  const simDt = ui.mode === 'explore' || ui.mode === 'placing' || ui.mode === 'photo' ? dt * ui.simSpeed : dt;
  runtime.time += simDt;

  if (cinematic.active) {
    cinematic.time += simDt;
    if (cinematic.time >= OPENING_DURATION) finishOpening();
  }
  updateHatching(simDt);

  // gates opening animation
  for (const [id, v] of runtime.gateOpen) if (v > 0 && v < 1) runtime.gateOpen.set(id, Math.min(1, v + simDt * 0.35));

  const s = getSave();
  if (ui.mode !== 'explore' && ui.mode !== 'placing' && ui.mode !== 'photo') {
    return;
  }

  // In photo mode, keyboard axes gently pan camera instead of steering the leader
  if (ui.mode === 'photo' && (Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05)) {
    runtime.camera.panX = Math.max(-7, Math.min(7, runtime.camera.panX + moveX * simDt * 3.2));
    runtime.camera.panZ = Math.max(-7, Math.min(7, runtime.camera.panZ + moveZ * simDt * 3.2));
  }

  if (s.autoDayCycle) {
    dayCycleAccum += simDt;
    if (dayCycleAccum >= 0.4) {
      const step = dayCycleAccum;
      dayCycleAccum = 0;
      updateSave((d) => {
        d.world.timeOfDay = stepTimeOfDay(d.world.timeOfDay, step);
      });
    }
  }

  if (s.mode === 'cozy' && s.sanctuary?.autoWeather) {
    weatherAccum += simDt;
    if (weatherAccum >= 180) {
      weatherAccum = 0;
      updateSave((d) => {
        if (d.sanctuary) d.sanctuary.weather = nextWeather(d.sanctuary.weather);
      });
    }
  }

  poiTimer -= simDt;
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
    moveX: ui.mode === 'photo' ? 0 : moveX,
    moveZ: ui.mode === 'photo' ? 0 : moveZ,
    controlsEnabled,
    onEatAtBowl: consumeBowlFood,
  };
  const list = [...runtime.agents.values()];
  for (const c of worldCreatures()) {
    const a = runtime.agents.get(c.id);
    if (!a) continue;
    if (c.id === s.leaderId) updateLeader(a, c, simDt, ctx);
    else updateCompanion(a, c, simDt, ctx, list);
    a.y = surfaceAt(a.x, a.z);
    if (a.jump > 0) a.jump = Math.max(0, a.jump - simDt * 1.6);
  }
  updateInteractions(simDt);
  tickCreatures(simDt);

  reachTimer -= simDt;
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
    runtime.guide = s.mode === 'story' && cur?.guide && s.settings.showHints ? cur.guide : null;
  }

  waterTimer -= simDt;
  if (waterTimer <= 0 && leader) {
    waterTimer = 0.5;
    const dp = Math.hypot(leader.x - POND.x, leader.z - POND.z) - POND.r;
    const ds = leader.z < 7.5 ? Math.abs(leader.x - streamX(leader.z)) : 99;
    audio.setWater(Math.max(0, 1 - Math.min(dp, ds) / 7));
  }

  periodicSave += simDt;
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
