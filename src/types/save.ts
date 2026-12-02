import type { Creature } from './creature';
import type { EggRecord } from './egg';
import type { HabitatState } from './habitat';
import type { JournalEntry, StoryState } from './story';

export type MaterialId =
  | 'moonpetal'
  | 'wildseed'
  | 'crystal_shard'
  | 'sunstone'
  | 'cloud_bloom'
  | 'soft_moss'
  | 'starlight_dust';
export type ItemId = MaterialId | 'sweetberry';
export type SaveMode = 'story' | 'cozy';
export type StarterEggChoice = 'first_egg' | 'hollow_egg' | 'crystal_egg' | 'moss_egg' | 'starlight_egg' | 'cloud_egg' | 'shadow_egg';

export type SanctuaryEnvironment = 'meadow' | 'mushroom' | 'crystal' | 'cloud';
export type ActiveSanctuaryEnvironment = 'meadow' | 'mushroom' | 'crystal';
export type SanctuaryTheme = 'moss_cream' | 'lavender_mist' | 'warm_peach' | 'sky_breeze';
export type SanctuaryWeather = 'sunshine' | 'rain' | 'breeze';

export interface CozySanctuaryConfig {
  id: string;
  name: string;
  environment: ActiveSanctuaryEnvironment;
  theme: SanctuaryTheme;
  weather: SanctuaryWeather;
  autoWeather: boolean;
  habitatHappiness: number;
  lastSimulatedAt: number;
  discoveredEggs: string[];
  milestoneRewards: string[];
}

export interface CozySanctuaryMeta {
  id: string;
  name: string;
  environment: ActiveSanctuaryEnvironment;
  theme: SanctuaryTheme;
  createdAt: number;
  updatedAt: number;
  creatureCount: number;
  dayCount: number;
  habitatHappiness: number;
}

export interface CozyWish {
  id: string;
  title: string;
  eventType: 'pet_or_play' | 'collect' | 'place_habitat' | 'feed' | 'breed';
  target: number;
  progress: number;
  done: boolean;
}

export interface Settings {
  master: number;
  music: number;
  ambience: number;
  sfx: number;
  quality: 'auto' | 'high' | 'medium' | 'low';
  /** painted time of day: a fixed preset or the slow automatic cycle */
  timeOfDay: 'auto' | 'morning' | 'noon' | 'afternoon' | 'golden' | 'sunset';
  /** the painterly finish (brush filter + ink lines) */
  paintFinish: boolean;
  clickToMove: boolean;
  invertCamera: boolean;
  showHints: boolean;
}

export interface BreedingRecord {
  id: string;
  at: number;
  parentA: string;
  parentB: string;
  materials: Partial<Record<MaterialId, number>>;
  eggId: string;
  offspringId: string;
}

export interface SaveData {
  version: number;
  mode: SaveMode;
  autoDayCycle: boolean;
  createdAt: number;
  updatedAt: number;
  story: StoryState;
  creatures: Record<string, Creature>;
  creatureOrder: string[];
  leaderId: string | null;
  eggs: Record<string, EggRecord>;
  inventory: Record<ItemId, number>;
  /** spawnId -> collected timestamp (for respawning collectibles) */
  collected: Record<string, number>;
  habitat: HabitatState;
  /** "idA|idB" sorted -> 0..100 */
  relationships: Record<string, number>;
  world: { discoveredAreas: string[]; player: [number, number]; heading: number; timeOfDay: number };
  journal: JournalEntry[];
  breedingHistory: BreedingRecord[];
  cozyWishes?: CozyWish[];
  sanctuary?: CozySanctuaryConfig;
  settings: Settings;
  idCounter: number;
}
