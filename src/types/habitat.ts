export type HabitatObjectCategory =
  | 'terrain'
  | 'nature'
  | 'decorations'
  | 'creature_objects';

export type HabitatObjectType =
  // Terrain
  | 'grass_patch'
  | 'small_hill'
  | 'soil_patch'
  | 'sand_patch'
  // Nature
  | 'oak_tree'
  | 'pine_tree'
  | 'bush'
  | 'flower_cluster'
  | 'mushroom_cluster'
  | 'rock_cluster'
  | 'pond'
  | 'fern'
  // Decorations
  | 'fence'
  | 'lantern'
  | 'mini_house'
  | 'bridge'
  | 'stone_path'
  | 'play_ball'
  // Creature objects
  | 'food_bowl'
  | 'water_station'
  | 'resting_cushion'
  | 'shelter_tent'
  | 'wind_chime';

export type HabitatObjectRole =
  | 'decor'
  | 'food'
  | 'water'
  | 'rest'
  | 'play'
  | 'shelter'
  | 'curiosity';

export interface HabitatAssetDef {
  type: HabitatObjectType;
  name: string;
  category: HabitatObjectCategory;
  role: HabitatObjectRole;
  footprintRadius: number;
  description: string;
  accentColor: string;
  unlockByDefault: boolean;
}

export interface HabitatObject {
  id: string;
  type: HabitatObjectType;
  x: number;
  z: number;
  rotationY: number;
  scale: number;
  placedAt: number;
}

export type WeatherType = 'sunny' | 'breezy' | 'golden' | 'misty';

export type BiomeType = 'meadow';

export interface HabitatState {
  id: string;
  name: string;
  biome: BiomeType;
  weather: WeatherType;
  objects: HabitatObject[];
  foodSupply: number; // 0 to 100
}
