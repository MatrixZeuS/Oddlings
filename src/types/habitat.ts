export type HabitatItemId = 'moss_bed' | 'berry_bowl' | 'pebble_lantern' | 'mushroom_stool' | 'leaf_shelter' | 'flower_pot' | 'pebble_ball' | 'heart_nest';
export type HabitatFunction = 'rest' | 'food' | 'light' | 'shelter' | 'decor' | 'toy' | 'nest';

export interface HabitatObject {
  uid: string;
  itemId: HabitatItemId;
  x: number;
  z: number;
  rotation: number;
  /** For food stations: berries currently placed */
  food?: number;
}

export interface HabitatState {
  established: boolean;
  unlockedItems: HabitatItemId[];
  objects: HabitatObject[];
}
