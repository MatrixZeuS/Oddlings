import { Creature, GrowthStage } from '../../types/creature';
import { clamp } from '../../utils/random';

export const YOUNG_THRESHOLD_SECONDS = 160;
export const ADULT_THRESHOLD_SECONDS = 380;

export function stageForAge(ageSeconds: number): GrowthStage {
  if (ageSeconds >= ADULT_THRESHOLD_SECONDS) return 'adult';
  if (ageSeconds >= YOUNG_THRESHOLD_SECONDS) return 'young';
  return 'baby';
}

export function getGrowthProgress(creature: Creature): {
  stage: GrowthStage;
  nextStage: GrowthStage | null;
  progressPercent: number;
} {
  const stage = creature.growthStage;
  if (stage === 'adult') {
    return { stage: 'adult', nextStage: null, progressPercent: 100 };
  }
  if (stage === 'young') {
    const span = ADULT_THRESHOLD_SECONDS - YOUNG_THRESHOLD_SECONDS;
    const pct = clamp(((creature.ageSeconds - YOUNG_THRESHOLD_SECONDS) / span) * 100, 0, 100);
    return { stage: 'young', nextStage: 'adult', progressPercent: Math.round(pct) };
  }
  const pct = clamp((creature.ageSeconds / YOUNG_THRESHOLD_SECONDS) * 100, 0, 100);
  return { stage: 'baby', nextStage: 'young', progressPercent: Math.round(pct) };
}

export function getStageScaleModifier(stage: GrowthStage): {
  overallScale: number;
  headScale: number;
  chubbiness: number;
} {
  switch (stage) {
    case 'baby':
      return { overallScale: 0.72, headScale: 1.18, chubbiness: 1.12 };
    case 'young':
      return { overallScale: 0.88, headScale: 1.07, chubbiness: 1.04 };
    case 'adult':
      return { overallScale: 1.0, headScale: 1.0, chubbiness: 1.0 };
  }
}

export function advanceCreatureGrowth(
  creature: Creature,
  simDt: number,
): { creature: Creature; grewTo: GrowthStage | null } {
  if (simDt <= 0 || creature.growthStage === 'adult') {
    return { creature, grewTo: null };
  }

  // Happy creatures mature slightly faster
  const happinessBonus = creature.needs.happiness >= 65 ? 1.25 : 0.9;
  const nextAge = creature.ageSeconds + simDt * happinessBonus;
  const nextStage = stageForAge(nextAge);
  const didGrow = nextStage !== creature.growthStage;

  return {
    creature: {
      ...creature,
      ageSeconds: nextAge,
      growthStage: nextStage,
      ...(didGrow
        ? {
            lastReaction: { type: 'grow', timestamp: Date.now() },
            recentActivity: `Grew into a ${nextStage} Oddling!`,
          }
        : {}),
    },
    grewTo: didGrow ? nextStage : null,
  };
}
