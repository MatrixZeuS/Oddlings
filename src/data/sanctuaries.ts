import type {
  ActiveSanctuaryEnvironment,
  SanctuaryEnvironment,
  SanctuaryTheme,
  SanctuaryWeather,
  StarterEggChoice,
} from '../types/save';
import type { HabitatItemId } from '../types/habitat';

export interface SanctuaryEnvDef {
  id: SanctuaryEnvironment;
  name: string;
  subtitle: string;
  description: string;
  available: boolean;
  homeCenter: [number, number];
  homeRadius: number;
  heartNestOffset: [number, number];
  spawnPoint: [number, number];
  areaId: string;
  defaultWeather: SanctuaryWeather;
  tintColor: string;
  ambientBoost: string;
  starterObjects: { itemId: HabitatItemId; dx: number; dz: number; rotation: number }[];
}

export const SANCTUARY_ENVIRONMENTS: Record<SanctuaryEnvironment, SanctuaryEnvDef> = {
  meadow: {
    id: 'meadow',
    name: 'Meadow Sanctuary',
    subtitle: 'Sunlit Grass & Stream',
    description: 'Gentle rolling grass beside Whispering Stream with warm dappled sunlight and wildflowers.',
    available: true,
    homeCenter: [-4.6, 20.5],
    homeRadius: 5.4,
    heartNestOffset: [2.2, 1.9],
    spawnPoint: [-4.2, 20.2],
    areaId: 'home_clearing',
    defaultWeather: 'sunshine',
    tintColor: '#9CC77F',
    ambientBoost: '#F7EEDC',
    starterObjects: [
      { itemId: 'moss_bed', dx: -1.7, dz: -1.4, rotation: 0.3 },
      { itemId: 'berry_bowl', dx: 1.5, dz: -1.4, rotation: 0 },
      { itemId: 'heart_nest', dx: 2.2, dz: 1.9, rotation: 0 },
      { itemId: 'flower_pot', dx: -2.1, dz: 1.2, rotation: 0.4 },
      { itemId: 'pebble_lantern', dx: 0.7, dz: 2.2, rotation: 0 },
    ],
  },
  mushroom: {
    id: 'mushroom',
    name: 'Mushroom Sanctuary',
    subtitle: 'Violet Shade & Toadstools',
    description: 'Nestled under giant luminous toadstools where Moonpetals and velvety moss thrive.',
    available: true,
    homeCenter: [-16.2, 23.2],
    homeRadius: 6.0,
    heartNestOffset: [2.4, -1.8],
    spawnPoint: [-15.8, 22.8],
    areaId: 'mushroom_grove',
    defaultWeather: 'breeze',
    tintColor: '#8CAEA3',
    ambientBoost: '#D9CEF1',
    starterObjects: [
      { itemId: 'moss_bed', dx: -1.8, dz: -1.1, rotation: 0.4 },
      { itemId: 'berry_bowl', dx: 1.2, dz: -1.5, rotation: 0 },
      { itemId: 'heart_nest', dx: 2.4, dz: -1.8, rotation: 0 },
      { itemId: 'toadstool_patch', dx: -2.4, dz: 1.7, rotation: 0.6 },
      { itemId: 'pebble_lantern', dx: 1.0, dz: 1.5, rotation: 0 },
    ],
  },
  crystal: {
    id: 'crystal',
    name: 'Crystal Sanctuary',
    subtitle: 'Humming Mineral Hollow',
    description: 'A cool echoing glen ringed with glowing mineral spires and quiet reflective stones.',
    available: true,
    homeCenter: [20.6, 29.4],
    homeRadius: 5.5,
    heartNestOffset: [-2.0, -1.8],
    spawnPoint: [20.1, 28.9],
    areaId: 'crystal_hollow',
    defaultWeather: 'sunshine',
    tintColor: '#98C4CA',
    ambientBoost: '#BFD9EA',
    starterObjects: [
      { itemId: 'moss_bed', dx: -1.5, dz: -1.2, rotation: 0.2 },
      { itemId: 'berry_bowl', dx: 1.4, dz: -1.1, rotation: 0 },
      { itemId: 'heart_nest', dx: -2.0, dz: -1.8, rotation: 0 },
      { itemId: 'stone_ring_path', dx: 0.2, dz: 1.4, rotation: 0.3 },
      { itemId: 'pebble_lantern', dx: 1.9, dz: 1.3, rotation: 0 },
    ],
  },
  cloud: {
    id: 'cloud',
    name: 'Cloud Sanctuary',
    subtitle: 'High Sky Isles',
    description: 'High above the misty canopy — reachable in-game via the Skyway Gate and Islands map.',
    available: false,
    homeCenter: [-22.4, 25.4],
    homeRadius: 3.4,
    heartNestOffset: [0, 0],
    spawnPoint: [-22.4, 25.4],
    areaId: 'cloudtop_knoll',
    defaultWeather: 'breeze',
    tintColor: '#E6F0FF',
    ambientBoost: '#FFFFFF',
    starterObjects: [],
  },
};

export const ACTIVE_SANCTUARY_ENVIRONMENTS: ActiveSanctuaryEnvironment[] = ['meadow', 'mushroom', 'crystal'];
export const ALL_SANCTUARY_ENVIRONMENTS: SanctuaryEnvironment[] = ['meadow', 'mushroom', 'crystal', 'cloud'];

export interface SanctuaryThemeDef {
  id: SanctuaryTheme;
  name: string;
  swatch: string;
  accent: string;
  fogTint: string;
}

export const SANCTUARY_THEMES: Record<SanctuaryTheme, SanctuaryThemeDef> = {
  moss_cream: { id: 'moss_cream', name: 'Moss & Cream', swatch: '#B8DEC7', accent: '#436653', fogTint: '#E3ECDF' },
  lavender_mist: { id: 'lavender_mist', name: 'Lavender Mist', swatch: '#D9CEF1', accent: '#625A78', fogTint: '#E6DFF3' },
  warm_peach: { id: 'warm_peach', name: 'Warm Peach', swatch: '#F2CDBA', accent: '#745849', fogTint: '#F4E5DC' },
  sky_breeze: { id: 'sky_breeze', name: 'Sky Breeze', swatch: '#BFD9EA', accent: '#365B72', fogTint: '#DCEAF3' },
};

export const SANCTUARY_THEME_IDS = Object.keys(SANCTUARY_THEMES) as SanctuaryTheme[];

export const COZY_STARTER_EGGS: { id: StarterEggChoice; label: string; badge: string }[] = [
  { id: 'first_egg', label: 'Meadow Egg', badge: 'Warm & Bright' },
  { id: 'hollow_egg', label: 'Root Egg', badge: 'Leafy & Cosy' },
  { id: 'crystal_egg', label: 'Crystal Egg', badge: 'Luminous' },
  { id: 'moss_egg', label: 'Moss Egg', badge: 'Woodland' },
  { id: 'starlight_egg', label: 'Starlight Egg', badge: 'Dreamy' },
  { id: 'cloud_egg', label: 'Nimbus Cloud Egg', badge: 'Cloud-Type' },
  { id: 'shadow_egg', label: 'Eclipse Shadow Egg', badge: 'Dark-Type' },
];

export const WEATHER_LABELS: Record<SanctuaryWeather, { label: string; description: string }> = {
  sunshine: { label: 'Sunshine', description: 'Warm golden sunbeams & drifting pollen' },
  rain: { label: 'Light Rain', description: 'Gentle warm drizzle & soothing raindrops' },
  breeze: { label: 'Breezy', description: 'Soft meadow breeze carrying petals & leaves' },
};

export function getSanctuaryHome(env?: ActiveSanctuaryEnvironment): { center: [number, number]; radius: number } {
  const def = SANCTUARY_ENVIRONMENTS[env ?? 'meadow'];
  return { center: def.homeCenter, radius: def.homeRadius };
}
