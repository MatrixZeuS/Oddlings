import type { ChapterId } from '../types/story';
import type { ItemId } from '../types/save';

export interface AreaDef {
  id: string;
  name: string;
  description: string;
  center: [number, number];
  radius: number;
  /** chapter from which the area is reachable */
  opensAt: ChapterId;
}

/** The Whispering Meadow — seven connected exploration areas (+ home + optional knoll). */
export const AREAS: AreaDef[] = [
  { id: 'first_nest', name: 'The First Nest', description: 'A mossy hollow by the stream where everything began.', center: [0, 0], radius: 5, opensAt: 'prologue' },
  { id: 'sunlit_meadow', name: 'Sunlit Meadow', description: 'Warm grass, wildflowers and lazy drifting pollen.', center: [7, 11], radius: 6, opensAt: 'prologue' },
  { id: 'stillwater_pond', name: 'Stillwater Pond', description: 'A clear, quiet pond fringed with reeds and lily pads.', center: [-9, 13], radius: 7, opensAt: 'prologue' },
  { id: 'hollow_roots', name: 'The Hollow Roots', description: 'An ancient tree whose roots curl into secret nooks.', center: [14, 38], radius: 8.5, opensAt: 'prologue' },
  { id: 'home_clearing', name: 'Mossy Clearing', description: 'A sheltered clearing with an abandoned nest.', center: [-7, 33], radius: 7, opensAt: 'prologue' },
  { id: 'mushroom_grove', name: 'Mushroom Grove', description: 'Giant mushrooms shade a hush of glowing flowers.', center: [-27, 38], radius: 9, opensAt: 'ch3' },
  { id: 'cloudtop_knoll', name: 'Cloudtop Knoll', description: 'A breezy rise where cloud blooms sway.', center: [-36, 42], radius: 4.5, opensAt: 'ch3' },
  { id: 'crystal_hollow', name: 'Crystal Hollow', description: 'Humming crystals crowd a cool, echoing hollow.', center: [35, 50], radius: 8, opensAt: 'ch3' },
  { id: 'forgotten_nest', name: 'The Forgotten Nest', description: 'An ancient ring of stones holding very old secrets.', center: [-22, 62], radius: 9, opensAt: 'ch4' },
];

export type Zone =
  | { kind: 'circle'; x: number; z: number; r: number }
  | { kind: 'capsule'; ax: number; az: number; bx: number; bz: number; r: number };

/** Walkable space is the union of these zones. Trees and rocks are generated just outside it. */
export const ZONES: Zone[] = [
  { kind: 'circle', x: 0, z: 6, r: 16 },
  { kind: 'capsule', ax: 3, az: 19, bx: 9, bz: 33, r: 4.2 },
  { kind: 'circle', x: 14, z: 38, r: 8.5 },
  { kind: 'capsule', ax: 4, az: 27, bx: -3, bz: 31, r: 3.2 },
  { kind: 'circle', x: -7, z: 33, r: 7 },
  { kind: 'capsule', ax: -12, az: 34, bx: -21, bz: 37, r: 3.2 },
  { kind: 'circle', x: -27, z: 38, r: 9 },
  { kind: 'circle', x: -36, z: 42, r: 4.5 },
  { kind: 'capsule', ax: 21, az: 41, bx: 30, bz: 47, r: 3.2 },
  { kind: 'circle', x: 35, z: 50, r: 8 },
  { kind: 'capsule', ax: -27, az: 45, bx: -24, bz: 56, r: 3.2 },
  { kind: 'circle', x: -22, z: 62, r: 9 },
  { kind: 'capsule', ax: 40, az: 55, bx: 45, bz: 61, r: 3 },
];

export interface GateDef {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  /** opens when this chapter begins; null = sealed (future content) */
  opensAt: ChapterId | null;
  kind: 'brambles' | 'vines' | 'mist';
  lockedText: string;
}

export const GATES: GateDef[] = [
  { id: 'bramble_west', name: 'Bramble Thicket', x: -14.2, z: 34.6, radius: 3.6, opensAt: 'ch3', kind: 'brambles', lockedText: 'A thick tangle of brambles. Your Oddlings are too small to push through… for now.' },
  { id: 'bramble_east', name: 'Bramble Thicket', x: 22.6, z: 42.1, radius: 3.6, opensAt: 'ch3', kind: 'brambles', lockedText: 'Thorny brambles block the way east. Something cool and sparkly glints beyond.' },
  { id: 'vines_north', name: 'Curtain of Vines', x: -26.4, z: 47.8, radius: 3.6, opensAt: 'ch4', kind: 'vines', lockedText: 'Heavy old vines hang like a curtain. They seem to be waiting for something.' },
  { id: 'mist_beyond', name: 'The Misty Pass', x: 41.6, z: 56.9, radius: 3.4, opensAt: null, kind: 'mist', lockedText: 'A thick, glittering mist covers the path beyond the meadow. (Chapter 6 — coming in a future update.)' },
];

/** Solid obstacles inside walkable space (pond water, tree trunks, big rocks…) */
export interface Obstacle { x: number; z: number; r: number }
export const OBSTACLES: Obstacle[] = [
  { x: -9, z: 13, r: 3.7 }, // pond water
  { x: 15.8, z: 41.6, r: 2.3 }, // hollow roots old tree trunk
  { x: 7.1, z: 24.6, r: 0.65 }, { x: 8.3, z: 25.0, r: 0.65 }, { x: 9.4, z: 25.4, r: 0.6 }, // fallen log
  { x: -33, z: 35, r: 1.2 }, { x: -22, z: 41, r: 1.0 }, { x: -28, z: 43, r: 0.9 }, // giant mushroom stems
  { x: 38.5, z: 55.3, r: 1.6 }, { x: 33, z: 54.5, r: 1.2 }, // crystal cave rocks
  { x: -22, z: 62.3, r: 0.9 }, // heartstone
  { x: -21, z: 67.4, r: 0.8 }, // inscription stone
  { x: 12.5, z: -1.5, r: 1.3 }, // sunlit rocks
  { x: -2.4, z: 2.6, r: 0.4 }, // stump by the first nest
  { x: -10.8, z: 35.8, r: 0.35 }, // stump at home
  // ruined columns around the Forgotten Nest (the arch at index 7 is walkable through)
  ...[0, 1, 3, 4, 5, 6, 8].map((i) => ({ x: -22 + Math.cos((i / 9) * Math.PI * 2) * 6, z: 62 + Math.sin((i / 9) * Math.PI * 2) * 6, r: 0.45 })),
  { x: 2.4, z: 2.6, r: 0.95 }, // the first nest's sheltering tree
];

export interface InteractableDef {
  id: string;
  label: string;
  verb: string;
  x: number;
  z: number;
  radius: number;
  /** only interactable from this chapter */
  activeFrom: ChapterId;
  /** hidden after this flag is set */
  hideFlag?: string;
}

export const INTERACTABLES: InteractableDef[] = [
  { id: 'fallen_log', label: 'Fallen Tree', verb: 'Investigate', x: 6.2, z: 23.6, radius: 2.2, activeFrom: 'ch1', hideFlag: 'trail_revealed' },
  { id: 'abandoned_nest', label: 'Abandoned Nest', verb: 'Claim as home', x: -8, z: 34, radius: 2.4, activeFrom: 'ch2', hideFlag: 'home_claimed' },
  { id: 'clue_shells', label: 'Ancient Shell Fragments', verb: 'Examine', x: -26.4, z: 60.6, radius: 2, activeFrom: 'ch4', hideFlag: 'clue_shells' },
  { id: 'clue_carvings', label: 'Carved Stones', verb: 'Examine', x: -17.6, z: 58.8, radius: 2, activeFrom: 'ch4', hideFlag: 'clue_carvings' },
  { id: 'clue_inscription', label: 'Standing Stone', verb: 'Read', x: -21, z: 66.2, radius: 2, activeFrom: 'ch4', hideFlag: 'clue_inscription' },
  { id: 'heartstone', label: 'The Heartstone', verb: 'Touch', x: -22, z: 61.2, radius: 2, activeFrom: 'ch4', hideFlag: 'lab_unlocked' },
];

export interface CollectibleSpawn {
  id: string;
  item: ItemId;
  x: number;
  z: number;
  activeFrom: ChapterId;
  /** minutes before it grows back */
  respawn: number;
  /** optional mode restriction */
  cozyOnly?: boolean;
}

export const COLLECTIBLE_SPAWNS: CollectibleSpawn[] = [
  { id: 'berry_1', item: 'sweetberry', x: 5, z: 3, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_2', item: 'sweetberry', x: -4.5, z: 8.5, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_3', item: 'sweetberry', x: 11, z: 7.5, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_4', item: 'sweetberry', x: -11, z: 30.5, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_5', item: 'sweetberry', x: -3, z: 37, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_6', item: 'sweetberry', x: 2, z: 15, activeFrom: 'ch2', respawn: 2 },
  { id: 'moon_1', item: 'moonpetal', x: -30, z: 34.5, activeFrom: 'ch3', respawn: 6 },
  { id: 'moon_2', item: 'moonpetal', x: -24, z: 43, activeFrom: 'ch3', respawn: 6 },
  { id: 'moon_3', item: 'moonpetal', x: -31.5, z: 40.5, activeFrom: 'ch3', respawn: 6 },
  { id: 'seed_1', item: 'wildseed', x: 18.6, z: 37.2, activeFrom: 'ch3', respawn: 8 },
  { id: 'seed_2', item: 'wildseed', x: 11.6, z: 43.2, activeFrom: 'ch3', respawn: 8 },
  { id: 'crystal_1', item: 'crystal_shard', x: 31, z: 48, activeFrom: 'ch3', respawn: 6 },
  { id: 'crystal_2', item: 'crystal_shard', x: 36.5, z: 45.8, activeFrom: 'ch3', respawn: 6 },
  { id: 'crystal_3', item: 'crystal_shard', x: 39.4, z: 50.4, activeFrom: 'ch3', respawn: 6 },
  { id: 'sun_1', item: 'sunstone', x: 10.8, z: -0.4, activeFrom: 'ch3', respawn: 8 },
  { id: 'sun_2', item: 'sunstone', x: 13.8, z: 0.6, activeFrom: 'ch3', respawn: 8 },
  { id: 'cloud_1', item: 'cloud_bloom', x: -36.5, z: 41, activeFrom: 'ch3', respawn: 8 },
  { id: 'cloud_2', item: 'cloud_bloom', x: -38, z: 44, activeFrom: 'ch3', respawn: 8 },
  { id: 'moss_1', item: 'soft_moss', x: -5.2, z: 14.2, activeFrom: 'ch3', respawn: 5 },
  { id: 'moss_2', item: 'soft_moss', x: -9.8, z: 32.0, activeFrom: 'ch3', respawn: 5 },
  { id: 'moss_3', item: 'soft_moss', x: -1.8, z: 3.4, activeFrom: 'ch3', respawn: 5 },
  { id: 'star_1', item: 'starlight_dust', x: -24.8, z: 62.6, activeFrom: 'ch4', respawn: 7 },
  { id: 'star_2', item: 'starlight_dust', x: -18.8, z: 64.2, activeFrom: 'ch4', respawn: 7 },
];

/** The glowing trail revealed by investigating the fallen tree */
export const GLOW_TRAIL: [number, number][] = [
  [5.6, 26.4], [6.4, 28], [7.4, 29.6], [8.2, 31.2], [9, 32.8], [9.9, 34.2], [10.8, 35.6], [11.6, 37], [12.1, 38.4],
];

export const HOME_CENTER: [number, number] = [-7, 33];
export const HOME_RADIUS = 6.2;
export const HEART_NEST_POS: [number, number] = [-4.2, 35.4];

/** Walkable bridges: creatures walk on the deck (height follows a gentle arch). */
export interface BridgeDef {
  id: string;
  x: number;
  z: number;
  /** direction of travel, radians around Y (0 = along +x) */
  angle: number;
  length: number;
  width: number;
  /** arch height at the middle */
  rise: number;
}
export const BRIDGES: BridgeDef[] = [{ id: 'meadow_bridge', x: -2.15, z: 6, angle: 0, length: 2.6, width: 1.3, rise: 0.38 }];
