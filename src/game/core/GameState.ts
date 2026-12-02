import type { SaveData, SaveMode, Settings } from '../../types/save';
import type { ChapterId } from '../../types/story';
import type { HabitatItemId } from '../../types/habitat';
import { createStore, useStoreSlice } from './store';
import { createInitialCozyWishes } from '../cozy/CozyManager';

export const SAVE_VERSION = 3;

export const DEFAULT_SETTINGS: Settings = {
  master: 0.8,
  music: 0.45,
  ambience: 0.6,
  sfx: 0.8,
  quality: 'auto',
  timeOfDay: 'auto',
  paintFinish: true,
  clickToMove: true,
  invertCamera: false,
  showHints: true,
};

export function createNewSave(mode: SaveMode = 'story'): SaveData {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    mode,
    autoDayCycle: mode === 'cozy',
    createdAt: now,
    updatedAt: now,
    story: { chapterId: mode === 'cozy' ? 'ch5' : 'prologue', completedObjectives: [], objectiveProgress: {}, flags: {}, completedChapters: [] },
    creatures: {},
    creatureOrder: [],
    leaderId: null,
    eggs: {},
    inventory: {
      sweetberry: mode === 'cozy' ? 4 : 0,
      moonpetal: mode === 'cozy' ? 1 : 0,
      wildseed: mode === 'cozy' ? 1 : 0,
      crystal_shard: 0,
      sunstone: 0,
      cloud_bloom: 0,
      soft_moss: mode === 'cozy' ? 1 : 0,
      starlight_dust: 0,
    },
    collected: {},
    habitat: { established: false, unlockedItems: [], objects: [] },
    relationships: {},
    world: { discoveredAreas: [], player: [0, 0.8], heading: 0, timeOfDay: 0.32 },
    journal: [],
    breedingHistory: [],
    cozyWishes: mode === 'cozy' ? createInitialCozyWishes() : undefined,
    sanctuary:
      mode === 'cozy'
        ? {
            id: `sanc_${now.toString(36)}`,
            name: 'Whispering Sanctuary',
            environment: 'meadow',
            theme: 'moss_cream',
            weather: 'sunshine',
            autoWeather: true,
            habitatHappiness: 48,
            lastSimulatedAt: now,
            discoveredEggs: [],
            milestoneRewards: [],
          }
        : undefined,
    settings: { ...DEFAULT_SETTINGS },
    idCounter: 1,
  };
}

export interface Toast {
  id: number;
  title: string;
  text?: string;
  tone: 'story' | 'discovery' | 'item' | 'info' | 'warn';
  icon?: string;
}

export interface StoryDialog {
  title: string;
  lines: string[];
  speaker?: string;
  /** Optional story flag set when the dialog is closed */
  onCloseEvent?: string;
}

export type GameMode = 'title' | 'cinematic' | 'explore' | 'hatching' | 'placing' | 'photo';

export interface HatchSession {
  eggId: string;
  startedAt: number;
  /** seconds since start; driven by the hatching controller */
  skipRequested: boolean;
  opening: boolean;
}

export interface UIState {
  mode: GameMode;
  paused: boolean;
  simSpeed: 1 | 2;
  muted: boolean;
  hatch: HatchSession | null;
  hatchStage: string;
  caption: string | null;
  naming: string | null; // creature id
  reveal: { creatureId: string; family: boolean } | null;
  chapterBanner: { chapterId: ChapterId; kind: 'start' | 'complete' } | null;
  dialog: StoryDialog | null;
  prompt: { id: string; label: string; verb: string; secondary?: string[] } | null;
  careTarget: string | null;
  placing: { itemId: HabitatItemId; moveUid?: string; scale?: number } | null;
  gridSnap: boolean;
  focusCreatureId: string | null;
  toasts: Toast[];
  fade: number; // 0..1 full-screen fade (rest / transitions)
  loaded: boolean;
  activeArea: string | null;
  objectiveFlash: number;
  islandsOpen: boolean;
}

export const initialUI: UIState = {
  mode: 'title',
  paused: false,
  simSpeed: 1,
  muted: false,
  hatch: null,
  hatchStage: '',
  caption: null,
  naming: null,
  reveal: null,
  chapterBanner: null,
  dialog: null,
  prompt: null,
  careTarget: null,
  placing: null,
  gridSnap: false,
  focusCreatureId: null,
  toasts: [],
  fade: 0,
  loaded: false,
  activeArea: null,
  objectiveFlash: 0,
  islandsOpen: false,
};

export interface GameStoreState {
  save: SaveData;
  ui: UIState;
}

export const gameStore = createStore<GameStoreState>({ save: createNewSave(), ui: initialUI });

export function useGame<S>(selector: (s: GameStoreState) => S): S {
  return useStoreSlice(gameStore, selector);
}

export function getSave(): SaveData {
  return gameStore.get().save;
}

export function getUI(): UIState {
  return gameStore.get().ui;
}

export function updateSave(fn: (s: SaveData) => SaveData | void): void {
  gameStore.set((st) => {
    const draft = structuredClone(st.save);
    const result = fn(draft) ?? draft;
    result.updatedAt = Date.now();
    return { save: result };
  });
}

export function updateUI(patch: Partial<UIState> | ((ui: UIState) => Partial<UIState>)): void {
  gameStore.set((st) => ({ ui: { ...st.ui, ...(typeof patch === 'function' ? patch(st.ui) : patch) } }));
}

let toastCounter = 1;
export function pushToast(t: Omit<Toast, 'id'>, ms = 3800): void {
  const id = toastCounter++;
  updateUI((ui) => ({ toasts: [...ui.toasts.slice(-2), { ...t, id }] }));
  window.setTimeout(() => updateUI((ui) => ({ toasts: ui.toasts.filter((x) => x.id !== id) })), ms);
}

export function nextId(prefix: string): string {
  let id = '';
  updateSave((s) => {
    s.idCounter += 1;
    const rand = Math.floor(Math.random() * 0xfffff).toString(36).padStart(4, '0');
    id = `${prefix}_${s.idCounter.toString(36)}${rand}`;
    // guarantee uniqueness even against imported data
    while (s.creatures[id] || s.eggs[id]) id += 'x';
  });
  return id;
}
