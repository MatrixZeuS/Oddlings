import type { Creature } from './creature';
import type { EggRecord } from './egg';
import type { HabitatState } from './habitat';
import type { JournalEntry, StoryState } from './story';

export type MaterialId = 'moonpetal' | 'wildseed' | 'crystal_shard' | 'sunstone' | 'cloud_bloom';
export type ItemId = MaterialId | 'sweetberry';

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
  settings: Settings;
  idCounter: number;
}
