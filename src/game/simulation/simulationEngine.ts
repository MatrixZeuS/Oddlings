import { GameState } from '../../types/gameState';
import { JournalEvent } from '../../types/events';
import { WeatherType } from '../../types/habitat';
import { createId } from '../../utils/random';
import { advanceCreatureGrowth } from '../growth/growthEngine';
import { updateCreatureNeeds } from '../needs/needsEngine';
import { evaluateDiscoveries, getGameDay } from '../discoveries/discoveryEngine';

const WEATHER_CYCLE: WeatherType[] = ['sunny', 'breezy', 'golden', 'misty'];

export function formatGameTime(gameTimeMinutes: number): {
  day: number;
  timeLabel: string;
  phase: 'morning' | 'afternoon' | 'evening' | 'night';
} {
  const day = getGameDay(gameTimeMinutes);
  const minsOfDay = Math.floor(gameTimeMinutes % 1440);
  const hour24 = Math.floor(minsOfDay / 60);
  const mins = minsOfDay % 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const timeLabel = `${hour12}:${mins.toString().padStart(2, '0')} ${period}`;

  let phase: 'morning' | 'afternoon' | 'evening' | 'night' = 'afternoon';
  if (hour24 >= 5 && hour24 < 12) phase = 'morning';
  else if (hour24 >= 12 && hour24 < 17) phase = 'afternoon';
  else if (hour24 >= 17 && hour24 < 21) phase = 'evening';
  else phase = 'night';

  return { day, timeLabel, phase };
}

export function stepSimulationTick(
  state: GameState,
  elapsedRealSeconds: number,
  now = Date.now(),
): GameState {
  if (state.gameSpeed === 0 || elapsedRealSeconds <= 0) return state;

  const simDt = Math.min(elapsedRealSeconds, 2.0) * state.gameSpeed;
  // 1 real second at 1x = 2 in-game minutes (12 real minutes = 1 full cozy day)
  const nextTimeMinutes = state.gameTimeMinutes + simDt * 2;
  const prevDay = getGameDay(state.gameTimeMinutes);
  const nextDay = getGameDay(nextTimeMinutes);
  const dayChanged = nextDay !== prevDay;

  const journalAdditions: JournalEvent[] = [];

  const updatedCreatures = state.creatures.map((creature) => {
    const nearbyCount = state.creatures.filter((other) => {
      if (other.id === creature.id) return false;
      const dist = Math.hypot(other.position.x - creature.position.x, other.position.z - creature.position.z);
      return dist < 2.8;
    }).length;

    const nextNeeds = updateCreatureNeeds(creature.needs, creature.behaviorState, simDt, nearbyCount);
    const withNeeds = { ...creature, needs: nextNeeds };
    const { creature: grown, grewTo } = advanceCreatureGrowth(withNeeds, simDt);

    if (grewTo) {
      journalAdditions.push({
        id: createId('evt'),
        type: 'grew',
        creatureId: grown.id,
        creatureName: grown.name,
        description: `${grown.name} grew into a ${grewTo} Oddling!`,
        timestamp: now,
        gameDay: nextDay,
      });
    }

    return grown;
  });

  // Gentle weather rotation on new day
  let nextWeather = state.habitat.weather;
  if (dayChanged) {
    nextWeather = WEATHER_CYCLE[nextDay % WEATHER_CYCLE.length];
    journalAdditions.push({
      id: createId('evt'),
      type: 'discovery',
      description: `Day ${nextDay} dawned with ${nextWeather} skies over ${state.habitat.name}.`,
      timestamp: now,
      gameDay: nextDay,
    });
  }

  // Slowly replenish food bowl supply if a food bowl is present and below 100
  const hasFoodBowl = state.habitat.objects.some((o) => o.type === 'food_bowl');
  const nextFoodSupply = hasFoodBowl
    ? Math.min(100, state.habitat.foodSupply + simDt * 0.08)
    : state.habitat.foodSupply;

  const draftState: GameState = {
    ...state,
    gameTimeMinutes: nextTimeMinutes,
    creatures: updatedCreatures,
    habitat: {
      ...state.habitat,
      weather: nextWeather,
      foodSupply: nextFoodSupply,
    },
    journal: [...journalAdditions, ...state.journal].slice(0, 80),
  };

  const { discoveries, newEvents } = evaluateDiscoveries(draftState, now);

  if (newEvents.length === 0 && discoveries.length === state.discoveries.length) {
    return draftState;
  }

  return {
    ...draftState,
    discoveries,
    journal: [...newEvents, ...draftState.journal].slice(0, 80),
  };
}
