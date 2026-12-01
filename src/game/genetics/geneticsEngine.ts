import { BODY_TYPES } from '../../data/bodyTypes';
import {
  EAR_HORN_STYLES,
  EYE_COLOR_PALETTE,
  EYE_STYLES,
  MAIN_COLOR_PALETTE,
  MARKING_COLOR_PALETTE,
  PATTERN_STYLES,
  SECONDARY_COLOR_PALETTE,
  TAIL_STYLES,
  WING_FIN_STYLES,
} from '../../data/creatureTraits';
import { PERSONALITIES } from '../../data/personalities';
import { Creature, CreatureTraits, PersonalityType } from '../../types/creature';
import { clamp, createId, generateOddlingName, pickRandom } from '../../utils/random';

export interface BreedingCompatibility {
  compatible: boolean;
  reason?: string;
  possibleBodyTypes: string[];
  possiblePatterns: string[];
  mutationChancePercent: number;
}

export interface BreedingResult {
  offspring: Creature;
  mutatedTraits: string[];
  hasRareMutation: boolean;
}

export function checkBreedingCompatibility(
  parentA: Creature | undefined,
  parentB: Creature | undefined,
): BreedingCompatibility {
  if (!parentA || !parentB) {
    return {
      compatible: false,
      reason: 'Select two adult Oddlings to pair.',
      possibleBodyTypes: [],
      possiblePatterns: [],
      mutationChancePercent: 0,
    };
  }
  if (parentA.id === parentB.id) {
    return {
      compatible: false,
      reason: 'Please choose two different Oddlings.',
      possibleBodyTypes: [],
      possiblePatterns: [],
      mutationChancePercent: 0,
    };
  }
  if (parentA.growthStage !== 'adult' || parentB.growthStage !== 'adult') {
    return {
      compatible: false,
      reason: 'Both Oddlings must reach the Adult growth stage first.',
      possibleBodyTypes: [],
      possiblePatterns: [],
      mutationChancePercent: 0,
    };
  }

  const bodyTypes = Array.from(new Set([parentA.traits.bodyType, parentB.traits.bodyType]));
  const patterns = Array.from(new Set([parentA.traits.patternStyle, parentB.traits.patternStyle]));

  return {
    compatible: true,
    possibleBodyTypes: bodyTypes,
    possiblePatterns: patterns,
    mutationChancePercent: 22,
  };
}

function inheritOption<T>(a: T, b: T, pool: readonly T[], mutationProb: number, rng: () => number): {
  value: T;
  mutated: boolean;
} {
  if (rng() < mutationProb) {
    const mutatedVal = pickRandom(pool, rng);
    return { value: mutatedVal, mutated: mutatedVal !== a && mutatedVal !== b };
  }
  return { value: rng() < 0.5 ? a : b, mutated: false };
}

export function breedOddlings(
  parentA: Creature,
  parentB: Creature,
  customName?: string,
  rng: () => number = Math.random,
): BreedingResult {
  const mutatedTraits: string[] = [];

  // Controlled mutation rates so offspring clearly resemble parents while occasionally surprising
  const bodyPick = inheritOption(
    parentA.traits.bodyType,
    parentB.traits.bodyType,
    BODY_TYPES.map((b) => b.id),
    0.08,
    rng,
  );
  if (bodyPick.mutated) mutatedTraits.push('Body Type');

  const eyePick = inheritOption(
    parentA.traits.eyeStyle,
    parentB.traits.eyeStyle,
    EYE_STYLES.map((e) => e.id),
    0.12,
    rng,
  );
  if (eyePick.mutated) mutatedTraits.push('Eyes');

  const earPick = inheritOption(
    parentA.traits.earHornStyle,
    parentB.traits.earHornStyle,
    EAR_HORN_STYLES.map((e) => e.id),
    0.14,
    rng,
  );
  if (earPick.mutated) mutatedTraits.push('Ears & Horns');

  const tailPick = inheritOption(
    parentA.traits.tailStyle,
    parentB.traits.tailStyle,
    TAIL_STYLES.map((t) => t.id),
    0.14,
    rng,
  );
  if (tailPick.mutated) mutatedTraits.push('Tail');

  const wingPick = inheritOption(
    parentA.traits.wingFinStyle,
    parentB.traits.wingFinStyle,
    WING_FIN_STYLES.map((w) => w.id),
    0.16,
    rng,
  );
  if (wingPick.mutated) mutatedTraits.push('Wings & Fins');

  const patternPick = inheritOption(
    parentA.traits.patternStyle,
    parentB.traits.patternStyle,
    PATTERN_STYLES.map((p) => p.id),
    0.14,
    rng,
  );
  if (patternPick.mutated) mutatedTraits.push('Pattern');

  const mainColorPick = inheritOption(
    parentA.traits.mainColor,
    parentB.traits.mainColor,
    MAIN_COLOR_PALETTE.map((c) => c.hex),
    0.12,
    rng,
  );
  if (mainColorPick.mutated) mutatedTraits.push('Main Coat');

  const secColorPick = inheritOption(
    parentA.traits.secondaryColor,
    parentB.traits.secondaryColor,
    SECONDARY_COLOR_PALETTE.map((c) => c.hex),
    0.1,
    rng,
  );

  const eyeColorPick = inheritOption(
    parentA.traits.eyeColor,
    parentB.traits.eyeColor,
    EYE_COLOR_PALETTE.map((c) => c.hex),
    0.1,
    rng,
  );

  const markColorPick = inheritOption(
    parentA.traits.markingColor,
    parentB.traits.markingColor,
    MARKING_COLOR_PALETTE.map((c) => c.hex),
    0.1,
    rng,
  );

  const avgSize = (parentA.traits.bodySize + parentB.traits.bodySize) * 0.5;
  const sizeJitter = (rng() - 0.5) * 0.14;
  const avgProp = (parentA.traits.bodyProportion + parentB.traits.bodyProportion) * 0.5;
  const propJitter = (rng() - 0.5) * 0.12;

  const traits: CreatureTraits = {
    bodyType: bodyPick.value,
    bodySize: clamp(Number((avgSize + sizeJitter).toFixed(2)), 0.78, 1.25),
    bodyProportion: clamp(Number((avgProp + propJitter).toFixed(2)), 0.82, 1.18),
    eyeStyle: eyePick.value,
    earHornStyle: earPick.value,
    tailStyle: tailPick.value,
    wingFinStyle: wingPick.value,
    patternStyle: patternPick.value,
    mainColor: mainColorPick.value,
    secondaryColor: secColorPick.value,
    eyeColor: eyeColorPick.value,
    markingColor: markColorPick.value,
  };

  let personality: PersonalityType;
  if (rng() < 0.22) {
    personality = pickRandom(PERSONALITIES.map((p) => p.id), rng);
  } else {
    personality = rng() < 0.5 ? parentA.personality : parentB.personality;
  }

  const now = Date.now();
  const spawnAngle = rng() * Math.PI * 2;
  const spawnRadius = 1.2 + rng() * 2.2;
  const name = customName?.trim() || generateOddlingName(rng);

  const offspring: Creature = {
    id: createId('oddling'),
    name,
    traits,
    personality,
    needs: {
      hunger: 90,
      energy: 92,
      happiness: 95,
      curiosity: 85,
      socialComfort: 90,
    },
    growthStage: 'baby',
    ageSeconds: 0,
    isFavourite: false,
    createdByPlayer: true,
    isOffspring: true,
    parentIds: [parentA.id, parentB.id],
    generation: Math.max(parentA.generation, parentB.generation) + 1,
    discoveredAt: now,
    position: {
      x: Math.cos(spawnAngle) * spawnRadius,
      z: Math.sin(spawnAngle) * spawnRadius,
      rotationY: rng() * Math.PI * 2,
    },
    behaviorState: 'playing',
    lastReaction: { type: 'born', timestamp: now },
    recentActivity: `Hatched from ${parentA.name} & ${parentB.name}!`,
  };

  return {
    offspring,
    mutatedTraits,
    hasRareMutation: mutatedTraits.length > 0,
  };
}
