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
    homeCenter: [-7, 33],
    homeRadius: 7.4,
    heartNestOffset: [2.8, 2.4],
    spawnPoint: [-6.4, 32.8],
    areaId: 'home_clearing',
    defaultWeather: 'sunshine',
    tintColor: '#9CC77F',
    ambientBoost: '#F7EEDC',
    starterObjects: [
      { itemId: 'moss_bed', dx: -2.0, dz: -1.6, rotation: 0.3 },
      { itemId: 'berry_bowl', dx: 1.8, dz: -1.6, rotation: 0 },
      { itemId: 'heart_nest', dx: 2.8, dz: 2.4, rotation: 0 },
      { itemId: 'flower_pot', dx: -2.6, dz: 1.4, rotation: 0.4 },
      { itemId: 'pebble_lantern', dx: 0.8, dz: 2.8, rotation: 0 },
    ],
  },
  mushroom: {
    id: 'mushroom',
    name: 'Mushroom Sanctuary',
    subtitle: 'Violet Shade & Toadstools',
    description: 'Nestled under giant luminous toadstools where Moonpetals and velvety moss thrive.',
    available: true,
    homeCenter: [-27, 38],
    homeRadius: 8.2,
    heartNestOffset: [3.2, -2.2],
    spawnPoint: [-26.2, 37.6],
    areaId: 'mushroom_grove',
    defaultWeather: 'breeze',
    tintColor: '#8CAEA3',
    ambientBoost: '#D9CEF1',
    starterObjects: [
      { itemId: 'moss_bed', dx: -2.2, dz: -1.2, rotation: 0.4 },
      { itemId: 'berry_bowl', dx: 1.4, dz: -1.8, rotation: 0 },
      { itemId: 'heart_nest', dx: 3.2, dz: -2.2, rotation: 0 },
      { itemId: 'toadstool_patch', dx: -3.2, dz: 2.1, rotation: 0.6 },
      { itemId: 'pebble_lantern', dx: 1.2, dz: 1.8, rotation: 0 },
    ],
  },
  crystal: {
    id: 'crystal',
    name: 'Crystal Sanctuary',
    subtitle: 'Humming Mineral Hollow',
    description: 'A cool echoing glen ringed with glowing mineral spires and quiet reflective stones.',
    available: true,
    homeCenter: [35, 50],
    homeRadius: 7.8,
    heartNestOffset: [-2.6, -2.4],
    spawnPoint: [34.4, 49.4],
    areaId: 'crystal_hollow',
    defaultWeather: 'sunshine',
    tintColor: '#98C4CA',
    ambientBoost: '#BFD9EA',
    starterObjects: [
      { itemId: 'moss_bed', dx: -1.8, dz: -1.4, rotation: 0.2 },
      { itemId: 'berry_bowl', dx: 1.6, dz: -1.2, rotation: 0 },
      { itemId: 'heart_nest', dx: -2.6, dz: -2.4, rotation: 0 },
      { itemId: 'stone_ring_path', dx: 0.2, dz: 1.6, rotation: 0.3 },
      { itemId: 'pebble_lantern', dx: 2.4, dz: 1.5, rotation: 0 },
    ],
  },
  cloud: {
    id: 'cloud',
    name: 'Cloud Sanctuary',
    subtitle: 'High Sky Isles',
    description: 'High above the misty canopy — walkable floating cloud terraces arriving in a future update.',
    available: false,
    homeCenter: [-36, 42],
    homeRadius: 4.5,
    heartNestOffset: [0, 0],
    spawnPoint: [-36, 42],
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
