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

/** Whispering Isle — a compact floating island with seven connected areas (+ home + knoll). */
export const AREAS: AreaDef[] = [
  { id: 'first_nest', name: 'The First Nest', description: 'A mossy hollow by the stream where everything began.', center: [0, 0], radius: 3.8, opensAt: 'prologue' },
  { id: 'sunlit_meadow', name: 'Sunlit Meadow', description: 'Warm grass, wildflowers and lazy drifting pollen.', center: [4.5, 6.8], radius: 4.5, opensAt: 'prologue' },
  { id: 'stillwater_pond', name: 'Stillwater Pond', description: 'A clear, quiet pond fringed with reeds and lily pads.', center: [-5.4, 7.8], radius: 5.0, opensAt: 'prologue' },
  { id: 'hollow_roots', name: 'The Hollow Roots', description: 'An ancient tree whose roots curl into secret nooks.', center: [8.8, 22.8], radius: 5.8, opensAt: 'prologue' },
  { id: 'home_clearing', name: 'Mossy Clearing', description: 'A sheltered clearing with an abandoned nest.', center: [-4.6, 20.5], radius: 5.6, opensAt: 'prologue' },
  { id: 'mushroom_grove', name: 'Mushroom Grove', description: 'Giant mushrooms shade a hush of glowing flowers.', center: [-16.2, 23.2], radius: 6.2, opensAt: 'ch3' },
  { id: 'cloudtop_knoll', name: 'Cloudtop Knoll', description: 'A breezy rise overlooking the open sky.', center: [-22.4, 25.4], radius: 3.4, opensAt: 'ch3' },
  { id: 'crystal_hollow', name: 'Crystal Hollow', description: 'Humming crystals crowd a cool, echoing hollow.', center: [20.6, 29.4], radius: 5.6, opensAt: 'ch3' },
  { id: 'forgotten_nest', name: 'The Forgotten Nest', description: 'An ancient ring of stones holding very old secrets.', center: [-13.4, 37.2], radius: 6.0, opensAt: 'ch4' },
  { id: 'cloud_sanctuary', name: 'Cloud Sky Isles', description: 'Sunlit drifting clouds, sky springs and floating crystal arches.', center: [-64, 26], radius: 9.2, opensAt: 'prologue' },
  { id: 'zephyr_shrine', name: 'Zephyr Shrine', description: 'A breezy skyward stone ring where Nimbus Cloud Eggs form.', center: [-78, 29.5], radius: 5.5, opensAt: 'prologue' },
  { id: 'shadow_glade', name: 'Twilight Shadow Isle', description: 'Velvet indigo turf, glowing amethyst caps and quiet lunar pools.', center: [64, 27], radius: 9.2, opensAt: 'prologue' },
  { id: 'eclipse_altar', name: 'Eclipse Altar', description: 'Moonlit obsidian pillars where Eclipse Shadow Eggs rest.', center: [78, 22.5], radius: 5.5, opensAt: 'prologue' },
];

export type Zone =
  | { kind: 'circle'; x: number; z: number; r: number }
  | { kind: 'capsule'; ax: number; az: number; bx: number; bz: number; r: number };

/** Walkable space is the union of these zones across Whispering Isle. */
export const ZONES: Zone[] = [
  { kind: 'circle', x: 0, z: 4, r: 10.8 },
  { kind: 'capsule', ax: 2.2, az: 12.2, bx: 5.8, bz: 20.0, r: 3.1 },
  { kind: 'circle', x: 8.8, z: 22.8, r: 5.8 },
  { kind: 'capsule', ax: 3.2, az: 16.5, bx: -1.8, bz: 19.2, r: 2.7 },
  { kind: 'circle', x: -4.6, z: 20.5, r: 5.6 },
  { kind: 'capsule', ax: -8.0, az: 21.0, bx: -12.8, bz: 22.6, r: 2.7 },
  { kind: 'circle', x: -16.2, z: 23.2, r: 6.2 },
  { kind: 'circle', x: -22.4, z: 25.4, r: 3.4 },
  { kind: 'capsule', ax: 13.0, az: 24.6, bx: 17.6, bz: 27.6, r: 2.7 },
  { kind: 'circle', x: 20.6, z: 29.4, r: 5.6 },
  { kind: 'capsule', ax: -15.8, az: 27.6, bx: -14.2, bz: 33.4, r: 2.7 },
  { kind: 'circle', x: -13.4, z: 37.2, r: 6.0 },
  { kind: 'capsule', ax: 23.8, az: 32.2, bx: 26.6, bz: 35.4, r: 2.4 },
];

/** Walkable space across the elevated Cloud Sky Isles (west sky). */
export const CLOUD_ZONES: Zone[] = [
  { kind: 'circle', x: -64, z: 26, r: 9.2 },
  { kind: 'capsule', ax: -69, az: 27, bx: -76, bz: 29, r: 2.6 },
  { kind: 'circle', x: -78, z: 29.5, r: 5.2 },
];

/** Walkable space across the elevated Twilight Shadow Isle (east sky). */
export const SHADOW_ZONES: Zone[] = [
  { kind: 'circle', x: 64, z: 27, r: 9.2 },
  { kind: 'capsule', ax: 69, az: 26, bx: 76, bz: 23, r: 2.6 },
  { kind: 'circle', x: 78, z: 22.5, r: 5.2 },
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
  { id: 'bramble_west', name: 'Bramble Thicket', x: -9.6, z: 21.5, radius: 2.9, opensAt: 'ch3', kind: 'brambles', lockedText: 'A thick tangle of brambles. Your Oddlings are too small to push through… for now.' },
  { id: 'bramble_east', name: 'Bramble Thicket', x: 14.5, z: 25.6, radius: 2.9, opensAt: 'ch3', kind: 'brambles', lockedText: 'Thorny brambles block the way east. Something cool and sparkly glints beyond.' },
  { id: 'vines_north', name: 'Curtain of Vines', x: -15.0, z: 29.8, radius: 2.9, opensAt: 'ch4', kind: 'vines', lockedText: 'Heavy old vines hang like a curtain. They seem to be waiting for something.' },
  { id: 'mist_beyond', name: 'The Misty Pass', x: 24.8, z: 33.3, radius: 2.7, opensAt: null, kind: 'mist', lockedText: 'A thick, glittering mist covers the sky-edge beyond the isle. (Chapter 6 — coming in a future update.)' },
];

/** Solid obstacles inside walkable space (pond water, tree trunks, big rocks…) */
export interface Obstacle { x: number; z: number; r: number }
export const OBSTACLES: Obstacle[] = [
  { x: -5.4, z: 7.8, r: 2.45 }, // pond water
  { x: 10.0, z: 25.0, r: 1.7 }, // hollow roots old tree trunk
  { x: 4.5, z: 15.0, r: 0.55 }, { x: 5.3, z: 15.3, r: 0.55 }, { x: 6.0, z: 15.6, r: 0.5 }, // fallen log
  { x: -19.8, z: 21.4, r: 0.9 }, { x: -13.0, z: 25.2, r: 0.8 }, { x: -16.8, z: 26.4, r: 0.7 }, // giant mushroom stems
  { x: 22.8, z: 32.8, r: 1.3 }, { x: 19.2, z: 32.2, r: 1.0 }, // crystal cave rocks
  { x: -13.4, z: 37.4, r: 0.75 }, // heartstone
  { x: -12.8, z: 40.9, r: 0.6 }, // inscription stone
  { x: 7.6, z: -0.9, r: 1.0 }, // sunlit rocks
  { x: -1.8, z: 1.8, r: 0.35 }, // stump by the first nest
  { x: -7.2, z: 22.4, r: 0.35 }, // stump at home
  // ruined columns around the Forgotten Nest (the arch at index 7 is walkable through)
  ...[0, 1, 3, 4, 5, 6, 8].map((i) => ({ x: -13.4 + Math.cos((i / 9) * Math.PI * 2) * 4.2, z: 37.2 + Math.sin((i / 9) * Math.PI * 2) * 4.2, r: 0.4 })),
  { x: 1.9, z: 1.9, r: 0.75 }, // the first nest's sheltering tree
  // Cloud Sky Isles obstacles
  { x: -64.0, z: 26.0, r: 2.25 }, // sky spring water
  { x: -80.4, z: 31.4, r: 0.7 }, // zephyr shrine obelisk
  // Twilight Shadow Isle obstacles
  { x: 64.0, z: 27.0, r: 2.25 }, // lunar pool water
  { x: 80.5, z: 20.6, r: 0.7 }, // eclipse altar obelisk
];

export interface TravelIslandDef {
  id: 'whispering_meadow' | 'mushroom_grove' | 'crystal_hollow' | 'cloud_isle' | 'shadow_isle';
  name: string;
  subtitle: string;
  description: string;
  landing: [number, number];
  eggDefId: string;
  badge: string;
  accent: string;
  minChapter?: ChapterId;
}

export const TRAVEL_ISLANDS: TravelIslandDef[] = [
  {
    id: 'whispering_meadow',
    name: 'Whispering Meadow',
    subtitle: 'Home Isle · Sunlit Grasslands',
    description: 'Gentle rolling greens, Stillwater Pond, and your cosy sanctuary nest.',
    landing: [1.8, 4.6],
    eggDefId: 'first_egg',
    badge: 'Home Isle',
    accent: '#7FB27A',
  },
  {
    id: 'mushroom_grove',
    name: 'Mushroom Grove',
    subtitle: 'West Clearing · Glowing Flora',
    description: 'Giant violet toadstools, moonpetal blooms, and mossy woodland paths.',
    landing: [-16.2, 23.2],
    eggDefId: 'moss_egg',
    badge: 'Forest',
    accent: '#9C7FB8',
    minChapter: 'ch3',
  },
  {
    id: 'crystal_hollow',
    name: 'Crystal Hollow',
    subtitle: 'East Cavern · Mineral Spires',
    description: 'Echoing azure crystal arches and shimmering shard deposits.',
    landing: [20.2, 28.8],
    eggDefId: 'crystal_egg',
    badge: 'Crystal',
    accent: '#6DBBC8',
    minChapter: 'ch3',
  },
  {
    id: 'cloud_isle',
    name: 'Cloud Sky Isles',
    subtitle: 'Upper West Sky · Nimbus Heights',
    description: 'High floating meadows crowned in drifting clouds, sky springs, and the Cloud-Type Egg.',
    landing: [-59.2, 25.8],
    eggDefId: 'cloud_egg',
    badge: 'Cloud-Type',
    accent: '#7CB8E8',
  },
  {
    id: 'shadow_isle',
    name: 'Twilight Shadow Isle',
    subtitle: 'Upper East Sky · Eclipse Reach',
    description: 'Starlit indigo cliffs, lunar pools, amethyst toadstools, and the Dark-Type Egg.',
    landing: [59.2, 27.2],
    eggDefId: 'shadow_egg',
    badge: 'Dark-Type',
    accent: '#8D6FD1',
  },
];

export interface PortalDef {
  id: string;
  label: string;
  verb: string;
  x: number;
  z: number;
  radius: number;
  color: string;
  targetIslandId?: TravelIslandDef['id'];
  opensIslands?: boolean;
}

export const PORTALS: PortalDef[] = [
  { id: 'portal_skyway_hub', label: 'Skyway Gate', verb: 'Travel Islands', x: 6.2, z: 7.6, radius: 2.3, color: '#9FF5FF', opensIslands: true },
  { id: 'portal_cloudtop', label: 'Cloud Isles Gate', verb: 'Fly to Cloud Sky Isles', x: -22.2, z: 24.4, radius: 2.3, color: '#BCE6FF', targetIslandId: 'cloud_isle' },
  { id: 'portal_cloud_return', label: 'Skyway Gate', verb: 'Return to Whispering Isle', x: -56.6, z: 25.4, radius: 2.3, color: '#B8DEC7', opensIslands: true },
  { id: 'portal_crystal_shadow', label: 'Twilight Shadow Gate', verb: 'Cross to Shadow Isle', x: 22.6, z: 28.0, radius: 2.3, color: '#C49BFF', targetIslandId: 'shadow_isle' },
  { id: 'portal_shadow_return', label: 'Skyway Gate', verb: 'Return to Whispering Isle', x: 56.6, z: 27.4, radius: 2.3, color: '#9FF5FF', opensIslands: true },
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
  { id: 'fallen_log', label: 'Fallen Tree', verb: 'Investigate', x: 4.0, z: 14.4, radius: 2.1, activeFrom: 'ch1', hideFlag: 'trail_revealed' },
  { id: 'abandoned_nest', label: 'Abandoned Nest', verb: 'Claim as home', x: -5.2, z: 21.2, radius: 2.3, activeFrom: 'ch2', hideFlag: 'home_claimed' },
  { id: 'clue_shells', label: 'Ancient Shell Fragments', verb: 'Examine', x: -16.2, z: 36.2, radius: 1.9, activeFrom: 'ch4', hideFlag: 'clue_shells' },
  { id: 'clue_carvings', label: 'Carved Stones', verb: 'Examine', x: -10.6, z: 35.0, radius: 1.9, activeFrom: 'ch4', hideFlag: 'clue_carvings' },
  { id: 'clue_inscription', label: 'Standing Stone', verb: 'Read', x: -12.8, z: 40.0, radius: 1.9, activeFrom: 'ch4', hideFlag: 'clue_inscription' },
  { id: 'heartstone', label: 'The Heartstone', verb: 'Touch', x: -13.4, z: 36.5, radius: 1.9, activeFrom: 'ch4', hideFlag: 'lab_unlocked' },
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
  { id: 'berry_1', item: 'sweetberry', x: 3.2, z: 2.0, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_2', item: 'sweetberry', x: -2.8, z: 5.2, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_3', item: 'sweetberry', x: 6.8, z: 4.6, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_4', item: 'sweetberry', x: -7.0, z: 18.6, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_5', item: 'sweetberry', x: -2.0, z: 23.0, activeFrom: 'ch2', respawn: 2 },
  { id: 'berry_6', item: 'sweetberry', x: 1.4, z: 9.2, activeFrom: 'ch2', respawn: 2 },
  { id: 'moon_1', item: 'moonpetal', x: -18.0, z: 21.0, activeFrom: 'ch3', respawn: 6 },
  { id: 'moon_2', item: 'moonpetal', x: -14.5, z: 26.2, activeFrom: 'ch3', respawn: 6 },
  { id: 'moon_3', item: 'moonpetal', x: -19.2, z: 24.6, activeFrom: 'ch3', respawn: 6 },
  { id: 'seed_1', item: 'wildseed', x: 11.4, z: 22.2, activeFrom: 'ch3', respawn: 8 },
  { id: 'seed_2', item: 'wildseed', x: 7.2, z: 26.2, activeFrom: 'ch3', respawn: 8 },
  { id: 'crystal_1', item: 'crystal_shard', x: 18.2, z: 28.0, activeFrom: 'ch3', respawn: 6 },
  { id: 'crystal_2', item: 'crystal_shard', x: 21.6, z: 26.8, activeFrom: 'ch3', respawn: 6 },
  { id: 'crystal_3', item: 'crystal_shard', x: 23.4, z: 29.8, activeFrom: 'ch3', respawn: 6 },
  { id: 'sun_1', item: 'sunstone', x: 6.2, z: 0.4, activeFrom: 'ch3', respawn: 8 },
  { id: 'sun_2', item: 'sunstone', x: 8.9, z: 0.5, activeFrom: 'ch3', respawn: 8 },
  { id: 'cloud_1', item: 'cloud_bloom', x: -22.6, z: 24.8, activeFrom: 'ch3', respawn: 8 },
  { id: 'cloud_2', item: 'cloud_bloom', x: -23.6, z: 26.8, activeFrom: 'ch3', respawn: 8 },
  { id: 'moss_1', item: 'soft_moss', x: -3.1, z: 8.6, activeFrom: 'ch3', respawn: 5 },
  { id: 'moss_2', item: 'soft_moss', x: -6.6, z: 19.6, activeFrom: 'ch3', respawn: 5 },
  { id: 'moss_3', item: 'soft_moss', x: -1.2, z: 2.4, activeFrom: 'ch3', respawn: 5 },
  { id: 'star_1', item: 'starlight_dust', x: -15.2, z: 37.6, activeFrom: 'ch4', respawn: 7 },
  { id: 'star_2', item: 'starlight_dust', x: -11.4, z: 38.6, activeFrom: 'ch4', respawn: 7 },
  // Cloud Sky Isles collectibles
  { id: 'cloud_isle_1', item: 'cloud_bloom', x: -68.2, z: 22.8, activeFrom: 'prologue', respawn: 5 },
  { id: 'cloud_isle_2', item: 'cloud_bloom', x: -61.5, z: 31.2, activeFrom: 'prologue', respawn: 5 },
  { id: 'cloud_isle_3', item: 'starlight_dust', x: -75.4, z: 31.0, activeFrom: 'prologue', respawn: 6 },
  // Twilight Shadow Isle collectibles
  { id: 'shadow_isle_1', item: 'moonpetal', x: 68.4, z: 23.2, activeFrom: 'prologue', respawn: 5 },
  { id: 'shadow_isle_2', item: 'starlight_dust', x: 61.6, z: 31.4, activeFrom: 'prologue', respawn: 6 },
  { id: 'shadow_isle_3', item: 'crystal_shard', x: 75.6, z: 21.0, activeFrom: 'prologue', respawn: 5 },
];

/** The glowing trail revealed by investigating the fallen tree */
export const GLOW_TRAIL: [number, number][] = [
  [3.6, 16.0], [4.2, 17.0], [4.8, 18.0], [5.4, 19.0], [6.0, 20.0], [6.6, 21.0], [7.2, 22.0],
];

export const HOME_CENTER: [number, number] = [-4.6, 20.5];
export const HOME_RADIUS = 5.4;
export const HEART_NEST_POS: [number, number] = [-2.4, 22.4];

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
export const BRIDGES: BridgeDef[] = [{ id: 'meadow_bridge', x: -1.45, z: 3.6, angle: 0, length: 2.3, width: 1.35, rise: 0.34 }];
