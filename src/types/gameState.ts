import { Creature } from './creature';
import { HabitatState } from './habitat';
import { JournalEvent, UnlockedDiscovery } from './events';

export type GameSpeed = 0 | 1 | 2;

export type GraphicsQuality = 'high' | 'low';

export interface AudioSettings {
  muted: boolean;
  masterVolume: number; // 0 to 1
  sfxVolume: number; // 0 to 1
  musicVolume: number; // 0 to 1
}

export interface PlayerSettings {
  graphicsQuality: GraphicsQuality;
  audio: AudioSettings;
  showNametags: boolean;
}

export interface GameStats {
  totalFeedCount: number;
  totalPlayCount: number;
  totalPetCount: number;
  totalSocialCount: number;
  totalBreedsCount: number;
  rareMutationsCount: number;
  objectsPlacedCount: number;
}

export interface GameState {
  version: number;
  hasStarted: boolean;
  onboardingCompleted: boolean;
  gameTimeMinutes: number; // starts at 480 (8:00 AM Day 1), 1440 per day
  gameSpeed: GameSpeed;
  creatures: Creature[];
  habitat: HabitatState;
  discoveries: UnlockedDiscovery[];
  journal: JournalEvent[];
  stats: GameStats;
  settings: PlayerSettings;
  lastSavedAt: number;
}
