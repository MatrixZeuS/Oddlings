export type HabitatCategory = 'terrain' | 'plants' | 'water' | 'shelter' | 'decorations' | 'facilities';

export type HabitatItemId =
  | 'moss_bed'
  | 'berry_bowl'
  | 'pebble_lantern'
  | 'mushroom_stool'
  | 'leaf_shelter'
  | 'flower_pot'
  | 'pebble_ball'
  | 'heart_nest'
  | 'stepping_stones'
  | 'stone_ring_path'
  | 'mossy_boulder'
  | 'fern_cluster'
  | 'canopy_sapling'
  | 'toadstool_patch'
  | 'garden_pond'
  | 'wooden_bridge'
  | 'fallen_log_bench'
  | 'stump_seat';

export type HabitatFunction = 'rest' | 'food' | 'light' | 'shelter' | 'decor' | 'toy' | 'nest' | 'terrain' | 'water';

export interface HabitatObject {
  uid: string;
  itemId: HabitatItemId;
  x: number;
  z: number;
  rotation: number;
  /** Scale multiplier (0.7..1.5, defaults to 1) */
  scale?: number;
  /** For food stations: berries currently placed */
  food?: number;
}

export interface HabitatState {
  established: boolean;
  unlockedItems: HabitatItemId[];
  objects: HabitatObject[];
}
