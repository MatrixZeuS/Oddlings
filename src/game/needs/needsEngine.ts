import { BehaviorState, Creature, CreatureNeeds } from '../../types/creature';
import { clamp } from '../../utils/random';

/** Max offline elapsed seconds applied to needs so creatures never unfairly starve while closed. */
export const MAX_OFFLINE_SIM_SECONDS = 1800;

export function updateCreatureNeeds(
  needs: CreatureNeeds,
  state: BehaviorState,
  simDt: number,
  nearbyCount: number,
): CreatureNeeds {
  if (simDt <= 0) return needs;

  // Base rates per simulation second (gentle, cozy pace)
  let hungerDelta = -0.14 * simDt;
  let energyDelta = -0.09 * simDt;
  let curiosityDelta = 0.06 * simDt;
  let socialDelta = nearbyCount > 0 ? 0.25 * simDt : -0.05 * simDt;

  switch (state) {
    case 'eating':
      hungerDelta = 9.5 * simDt;
      energyDelta = 0.2 * simDt;
      break;
    case 'sleeping':
      hungerDelta = -0.05 * simDt;
      energyDelta = 6.5 * simDt;
      break;
    case 'resting':
      hungerDelta = -0.07 * simDt;
      energyDelta = 3.2 * simDt;
      break;
    case 'playing':
      hungerDelta = -0.22 * simDt;
      energyDelta = -0.35 * simDt;
      break;
    case 'exploring':
    case 'curious':
      curiosityDelta = -1.6 * simDt;
      energyDelta = -0.15 * simDt;
      break;
    case 'socializing':
      socialDelta = 3.2 * simDt;
      break;
    default:
      break;
  }

  const nextHunger = clamp(needs.hunger + hungerDelta, 5, 100);
  const nextEnergy = clamp(needs.energy + energyDelta, 5, 100);
  const nextCuriosity = clamp(needs.curiosity + curiosityDelta, 10, 100);
  const nextSocial = clamp(needs.socialComfort + socialDelta, 15, 100);

  // Happiness changes meaningfully based on overall wellbeing & state
  let happinessDelta = 0;
  if (state === 'playing' || state === 'socializing' || state === 'eating') {
    happinessDelta += 0.45 * simDt;
  }
  if (nextHunger < 25) happinessDelta -= 0.35 * simDt;
  if (nextEnergy < 20) happinessDelta -= 0.25 * simDt;
  if (nextHunger > 60 && nextEnergy > 50 && nextSocial > 50) {
    happinessDelta += 0.08 * simDt;
  }

  return {
    hunger: nextHunger,
    energy: nextEnergy,
    happiness: clamp(needs.happiness + happinessDelta, 10, 100),
    curiosity: nextCuriosity,
    socialComfort: nextSocial,
  };
}

export function applyFeedAction(creature: Creature): Creature {
  return {
    ...creature,
    needs: {
      ...creature.needs,
      hunger: clamp(creature.needs.hunger + 34, 0, 100),
      happiness: clamp(creature.needs.happiness + 10, 0, 100),
    },
    behaviorState: 'eating',
    recentActivity: 'Enjoyed a fresh berry snack',
    lastReaction: { type: 'feed', timestamp: Date.now() },
  };
}

export function applyPlayAction(creature: Creature): Creature {
  return {
    ...creature,
    needs: {
      ...creature.needs,
      energy: clamp(creature.needs.energy - 12, 5, 100),
      happiness: clamp(creature.needs.happiness + 20, 0, 100),
      curiosity: clamp(creature.needs.curiosity + 8, 0, 100),
    },
    behaviorState: 'playing',
    recentActivity: 'Played a joyful game in the meadow',
    lastReaction: { type: 'play', timestamp: Date.now() },
  };
}

export function applyPetAction(creature: Creature): Creature {
  return {
    ...creature,
    needs: {
      ...creature.needs,
      happiness: clamp(creature.needs.happiness + 14, 0, 100),
      socialComfort: clamp(creature.needs.socialComfort + 16, 0, 100),
    },
    recentActivity: 'Purred happily from gentle pets',
    lastReaction: { type: 'pet', timestamp: Date.now() },
  };
}

export function applyOfflineProgress(creatures: Creature[], elapsedRealSeconds: number): Creature[] {
  const cappedSeconds = clamp(elapsedRealSeconds, 0, MAX_OFFLINE_SIM_SECONDS);
  if (cappedSeconds < 10) return creatures;

  // Very gentle offline factor (0.25x) and safe floor at 30
  const effectiveDt = cappedSeconds * 0.25;
  return creatures.map((c) => ({
    ...c,
    needs: {
      hunger: clamp(c.needs.hunger - effectiveDt * 0.05, 30, 100),
      energy: clamp(c.needs.energy + effectiveDt * 0.04, 35, 100),
      happiness: clamp(c.needs.happiness - effectiveDt * 0.02, 40, 100),
      curiosity: clamp(c.needs.curiosity + effectiveDt * 0.03, 20, 100),
      socialComfort: clamp(c.needs.socialComfort, 35, 100),
    },
  }));
}

export function computeHabitatHappiness(creatures: Creature[]): number {
  if (creatures.length === 0) return 100;
  const total = creatures.reduce((sum, c) => sum + c.needs.happiness, 0);
  return Math.round(total / creatures.length);
}
