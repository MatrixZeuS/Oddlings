import type { ActiveSanctuaryEnvironment, SanctuaryWeather, SaveData } from '../../types/save';
import type { HabitatObject } from '../../types/habitat';
import { HABITAT_ITEMS } from '../../data/habitatItems';
import { HEART_NEST_POS, HOME_CENTER, HOME_RADIUS } from '../../data/worldAreas';
import { SANCTUARY_ENVIRONMENTS } from '../../data/sanctuaries';
import type { RelationshipLevel } from '../creatures/CreatureRelationships';

const MAX_OFFLINE_MS = 12 * 60 * 60 * 1000; // cap at 12 hours
const MIN_COZY_NEED = 22;

export function sanctuaryAnchor(save: SaveData): {
  center: [number, number];
  radius: number;
  heartNest: [number, number];
  environment: ActiveSanctuaryEnvironment;
} {
  if (save.mode === 'cozy' && save.sanctuary) {
    const def = SANCTUARY_ENVIRONMENTS[save.sanctuary.environment] ?? SANCTUARY_ENVIRONMENTS.meadow;
    return {
      center: [...def.homeCenter] as [number, number],
      radius: def.homeRadius,
      heartNest: [def.homeCenter[0] + def.heartNestOffset[0], def.homeCenter[1] + def.heartNestOffset[1]],
      environment: def.id as ActiveSanctuaryEnvironment,
    };
  }
  return {
    center: [...HOME_CENTER] as [number, number],
    radius: HOME_RADIUS,
    heartNest: [...HEART_NEST_POS] as [number, number],
    environment: 'meadow',
  };
}

/** Calculate a warm 0..100 habitat happiness score based on placed stations, variety, and decor. */
export function computeHabitatHappiness(objects: HabitatObject[], _environment: ActiveSanctuaryEnvironment = 'meadow'): number {
  if (objects.length === 0) return 15;
  let score = 20;
  const categories = new Set<string>();
  const uniqueItems = new Set<string>();
  for (const obj of objects) {
    const def = HABITAT_ITEMS[obj.itemId];
    if (!def) continue;
    categories.add(def.category);
    const firstOfType = !uniqueItems.has(obj.itemId);
    uniqueItems.add(obj.itemId);
    score += firstOfType ? def.happinessBonus : Math.max(2, Math.round(def.happinessBonus * 0.45));
  }
  score += categories.size * 5;
  return Math.max(10, Math.min(100, Math.round(score)));
}

/** Gently simulate elapsed real time when returning to a Cozy sanctuary (capped, non-punishing). */
export function applyOfflineProgression(
  save: SaveData,
  now = Date.now(),
): { save: SaveData; elapsedMinutes: number; grewIds: string[] } {
  if (save.mode !== 'cozy' || !save.sanctuary) {
    return { save, elapsedMinutes: 0, grewIds: [] };
  }
  const prev = save.sanctuary.lastSimulatedAt || save.updatedAt || now;
  const rawElapsed = Math.max(0, now - prev);
  const cappedMs = Math.min(MAX_OFFLINE_MS, rawElapsed);
  const elapsedMinutes = Math.floor(cappedMs / 60_000);
  if (elapsedMinutes < 2) {
    return {
      save: {
        ...save,
        sanctuary: {
          ...save.sanctuary,
          lastSimulatedAt: now,
          habitatHappiness: computeHabitatHappiness(save.habitat.objects, save.sanctuary.environment),
        },
      },
      elapsedMinutes: 0,
      grewIds: [],
    };
  }

  const next = structuredClone(save);
  const hours = cappedMs / 3_600_000;
  const habScore = computeHabitatHappiness(next.habitat.objects, next.sanctuary!.environment);
  const hasRest = next.habitat.objects.some((o) => HABITAT_ITEMS[o.itemId]?.fn === 'rest' || HABITAT_ITEMS[o.itemId]?.fn === 'shelter');
  const bowl = next.habitat.objects.find((o) => o.itemId === 'berry_bowl' && (o.food ?? 0) > 0);
  const grewIds: string[] = [];

  for (const id of next.creatureOrder) {
    const c = next.creatures[id];
    if (!c?.named) continue;
    // Gentle drift toward comfy floors — never punishing
    const hungerDrop = hours * 4.5;
    if (c.needs.fullness - hungerDrop < 55 && bowl && (bowl.food ?? 0) > 0) {
      bowl.food = Math.max(0, (bowl.food ?? 0) - 1);
      c.needs.fullness = Math.min(100, Math.max(MIN_COZY_NEED, c.needs.fullness - hungerDrop + 30));
    } else {
      c.needs.fullness = Math.max(MIN_COZY_NEED, Math.round(c.needs.fullness - hungerDrop));
    }
    const energyTarget = hasRest ? 88 : 65;
    c.needs.energy = Math.max(MIN_COZY_NEED, Math.min(100, Math.round(c.needs.energy + (energyTarget - c.needs.energy) * Math.min(0.6, hours * 0.25))));
    c.needs.comfort = Math.max(40, Math.min(100, Math.round((c.needs.comfort + habScore) * 0.5)));
    c.needs.happiness = Math.max(35, Math.min(100, Math.round(c.needs.happiness + (habScore - 50) * 0.12)));

    // Gentle offline growth
    const prevGrowth = c.growth;
    c.growth = Math.min(160, Math.round((c.growth + Math.min(12, hours * 2.2)) * 10) / 10);
    if (Math.floor(prevGrowth) !== Math.floor(c.growth)) grewIds.push(id);
  }

  next.sanctuary = {
    ...next.sanctuary!,
    habitatHappiness: habScore,
    lastSimulatedAt: now,
  };
  return { save: next, elapsedMinutes, grewIds };
}

const WEATHER_ORDER: SanctuaryWeather[] = ['sunshine', 'breeze', 'rain'];

export function nextWeather(current: SanctuaryWeather): SanctuaryWeather {
  const idx = WEATHER_ORDER.indexOf(current);
  return WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
}

export function relationshipMilestoneMessage(aName: string, bName: string, level: RelationshipLevel): string | null {
  switch (level) {
    case 'Acquaintances':
      return `${aName} and ${bName} are warming up to each other.`;
    case 'Friends':
      return `${aName} enjoys spending time with ${bName}.`;
    case 'Close Companions':
      return `${aName} and ${bName} have become inseparable companions!`;
    default:
      return null;
  }
}

export function sanctuaryDayCount(createdAt: number, now = Date.now()): number {
  const days = Math.floor(Math.max(0, now - createdAt) / (24 * 60 * 60 * 1000)) + 1;
  return Math.max(1, days);
}
