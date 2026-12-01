import { HABITAT_ASSET_MAP } from '../../data/habitatAssets';
import { PERSONALITY_MAP } from '../../data/personalities';
import { BehaviorState, Creature, CreatureRuntimeAI } from '../../types/creature';
import { HabitatObject } from '../../types/habitat';
import { clampToIslandBounds } from '../../utils/validation';
import { pickRandom, randomRange } from '../../utils/random';

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function createRuntimeAI(creature: Creature): CreatureRuntimeAI {
  return {
    id: creature.id,
    x: creature.position.x,
    z: creature.position.z,
    vx: 0,
    vz: 0,
    rotationY: creature.position.rotationY,
    targetX: creature.position.x,
    targetZ: creature.position.z,
    targetCreatureId: null,
    targetObjectId: null,
    state: creature.behaviorState || 'idle',
    stateTimer: 1.5 + Math.random() * 2.5,
    reactionTimer: 0,
    reactionType: null,
    walkDistance: 0,
    animPhase: Math.random() * Math.PI * 2,
  };
}

function chooseNextState(
  creature: Creature,
  ai: CreatureRuntimeAI,
  allCreatures: Creature[],
  objects: HabitatObject[],
  rng: () => number = Math.random,
): {
  state: BehaviorState;
  targetX: number;
  targetZ: number;
  targetCreatureId: string | null;
  targetObjectId: string | null;
  duration: number;
  activity: string;
} {
  const p = PERSONALITY_MAP[creature.personality];

  // 1. Need-driven priorities
  if (creature.needs.hunger < 42) {
    const foodObjs = objects.filter((o) => HABITAT_ASSET_MAP[o.type]?.role === 'food');
    if (foodObjs.length > 0) {
      const target = pickRandom(foodObjs, rng);
      return {
        state: 'hungry',
        targetX: target.x + randomRange(-0.4, 0.4, rng),
        targetZ: target.z + randomRange(-0.4, 0.4, rng),
        targetCreatureId: null,
        targetObjectId: target.id,
        duration: 6,
        activity: 'Trotting over to the berry bowl',
      };
    }
  }

  if (creature.needs.energy < 34) {
    const restObjs = objects.filter((o) => {
      const role = HABITAT_ASSET_MAP[o.type]?.role;
      return role === 'rest' || role === 'shelter';
    });
    if (restObjs.length > 0) {
      const target = pickRandom(restObjs, rng);
      return {
        state: 'resting',
        targetX: target.x + randomRange(-0.5, 0.5, rng),
        targetZ: target.z + randomRange(-0.5, 0.5, rng),
        targetCreatureId: null,
        targetObjectId: target.id,
        duration: 7,
        activity: `Heading to ${HABITAT_ASSET_MAP[target.type].name} to rest`,
      };
    }
    return {
      state: 'sleeping',
      targetX: ai.x,
      targetZ: ai.z,
      targetCreatureId: null,
      targetObjectId: null,
      duration: 7,
      activity: 'Curled up for a cozy meadow nap',
    };
  }

  // 2. Personality-weighted activity roll
  const weights: Array<{ state: BehaviorState; weight: number }> = [
    { state: 'idle', weight: 1.2 },
    { state: 'wander', weight: 1.6 },
    { state: 'curious', weight: p.exploreWeight },
    { state: 'exploring', weight: p.exploreWeight * 0.9 },
    { state: 'playing', weight: p.playWeight },
    { state: 'socializing', weight: allCreatures.length > 1 ? p.socialWeight : 0 },
    { state: 'resting', weight: p.restWeight },
  ];

  const total = weights.reduce((s, w) => s + w.weight, 0);
  let roll = rng() * total;
  let picked: BehaviorState = 'wander';
  for (const w of weights) {
    roll -= w.weight;
    if (roll <= 0) {
      picked = w.state;
      break;
    }
  }

  if (picked === 'socializing' && allCreatures.length > 1) {
    const peers = allCreatures.filter((c) => c.id !== creature.id);
    const peer = pickRandom(peers, rng);
    const angle = rng() * Math.PI * 2;
    const dist = p.preferredSocialDistance;
    const clamped = clampToIslandBounds(
      peer.position.x + Math.cos(angle) * dist,
      peer.position.z + Math.sin(angle) * dist,
    );
    return {
      state: 'socializing',
      targetX: clamped.x,
      targetZ: clamped.z,
      targetCreatureId: peer.id,
      targetObjectId: null,
      duration: 5.5,
      activity: `Chatting with ${peer.name}`,
    };
  }

  if (picked === 'playing') {
    const playObjs = objects.filter((o) => HABITAT_ASSET_MAP[o.type]?.role === 'play');
    if (playObjs.length > 0 && rng() < 0.7) {
      const target = pickRandom(playObjs, rng);
      return {
        state: 'playing',
        targetX: target.x + randomRange(-0.7, 0.7, rng),
        targetZ: target.z + randomRange(-0.7, 0.7, rng),
        targetCreatureId: null,
        targetObjectId: target.id,
        duration: 5,
        activity: `Playing near the ${HABITAT_ASSET_MAP[target.type].name}`,
      };
    }
    const clamped = clampToIslandBounds(ai.x + randomRange(-3, 3, rng), ai.z + randomRange(-3, 3, rng));
    return {
      state: 'playing',
      targetX: clamped.x,
      targetZ: clamped.z,
      targetCreatureId: null,
      targetObjectId: null,
      duration: 4.5,
      activity: 'Bouncing happily across the grass',
    };
  }

  if (picked === 'curious' || picked === 'exploring') {
    const curiosities = objects.filter((o) => {
      const role = HABITAT_ASSET_MAP[o.type]?.role;
      return role === 'curiosity' || role === 'water';
    });
    if (curiosities.length > 0 && (picked === 'curious' || rng() < 0.6)) {
      const target = pickRandom(curiosities, rng);
      const offsetAngle = rng() * Math.PI * 2;
      const offsetR = HABITAT_ASSET_MAP[target.type].footprintRadius + 0.55;
      const clamped = clampToIslandBounds(
        target.x + Math.cos(offsetAngle) * offsetR,
        target.z + Math.sin(offsetAngle) * offsetR,
      );
      return {
        state: picked,
        targetX: clamped.x,
        targetZ: clamped.z,
        targetCreatureId: null,
        targetObjectId: target.id,
        duration: 5.5,
        activity: `Inspecting the ${HABITAT_ASSET_MAP[target.type].name}`,
      };
    }
    // Brave creatures explore near the island perimeter
    const radius = creature.personality === 'brave' ? randomRange(4.8, 7.6, rng) : randomRange(1.5, 6.5, rng);
    const angle = rng() * Math.PI * 2;
    const clamped = clampToIslandBounds(Math.cos(angle) * radius, Math.sin(angle) * radius);
    return {
      state: 'exploring',
      targetX: clamped.x,
      targetZ: clamped.z,
      targetCreatureId: null,
      targetObjectId: null,
      duration: 6,
      activity: 'Exploring a sunny edge of the meadow',
    };
  }

  if (picked === 'resting') {
    if (creature.personality === 'sleepy' && rng() < 0.65) {
      return {
        state: 'sleeping',
        targetX: ai.x,
        targetZ: ai.z,
        targetCreatureId: null,
        targetObjectId: null,
        duration: 6.5,
        activity: 'Snoozing peacefully in the clover',
      };
    }
    return {
      state: 'resting',
      targetX: ai.x,
      targetZ: ai.z,
      targetCreatureId: null,
      targetObjectId: null,
      duration: 4.5,
      activity: 'Taking a quiet breather',
    };
  }

  if (picked === 'idle') {
    return {
      state: 'idle',
      targetX: ai.x,
      targetZ: ai.z,
      targetCreatureId: null,
      targetObjectId: null,
      duration: 2.5 + rng() * 2.5,
      activity: 'Looking around the meadow',
    };
  }

  // Default: gentle wander
  const angle = rng() * Math.PI * 2;
  const stepDist = randomRange(1.8, 4.5, rng);
  const clamped = clampToIslandBounds(
    ai.x + Math.cos(angle) * stepDist,
    ai.z + Math.sin(angle) * stepDist,
  );
  return {
    state: 'wander',
    targetX: clamped.x,
    targetZ: clamped.z,
    targetCreatureId: null,
    targetObjectId: null,
    duration: 5,
    activity: 'Strolling through the meadow',
  };
}

export interface BehaviorStepResult {
  ai: CreatureRuntimeAI;
  newActivity?: string;
  socializedWithId?: string;
}

export function stepCreatureAI(
  creature: Creature,
  ai: CreatureRuntimeAI,
  allAIs: CreatureRuntimeAI[],
  allCreatures: Creature[],
  objects: HabitatObject[],
  dt: number,
  rng: () => number = Math.random,
): BehaviorStepResult {
  const next: CreatureRuntimeAI = { ...ai };
  const p = PERSONALITY_MAP[creature.personality];
  let newActivity: string | undefined;
  let socializedWithId: string | undefined;

  if (next.reactionTimer > 0) {
    next.reactionTimer = Math.max(0, next.reactionTimer - dt);
    if (next.reactionTimer === 0) next.reactionType = null;
  }

  next.animPhase += dt * p.animSpeedMult;
  next.stateTimer -= dt;

  // Transition state when timer expires
  if (next.stateTimer <= 0) {
    if (next.state === 'eating' || next.state === 'sleeping') {
      // Transition to idle briefly after eating/sleeping
      next.state = 'idle';
      next.stateTimer = 2.0 + rng() * 1.5;
    } else {
      const choice = chooseNextState(creature, next, allCreatures, objects, rng);
      next.state = choice.state;
      next.targetX = choice.targetX;
      next.targetZ = choice.targetZ;
      next.targetCreatureId = choice.targetCreatureId;
      next.targetObjectId = choice.targetObjectId;
      next.stateTimer = choice.duration;
      newActivity = choice.activity;
    }
  }

  // Compute movement toward target for mobile states
  const isStationary =
    next.state === 'idle' ||
    next.state === 'eating' ||
    next.state === 'sleeping' ||
    next.state === 'resting';

  let desiredVx = 0;
  let desiredVz = 0;

  if (!isStationary) {
    const dx = next.targetX - next.x;
    const dz = next.targetZ - next.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.35) {
      // Arrived at target!
      if (next.state === 'hungry') {
        next.state = 'eating';
        next.stateTimer = 3.2;
        newActivity = 'Munching sweet meadow berries';
      } else if (next.state === 'socializing' && next.targetCreatureId) {
        socializedWithId = next.targetCreatureId;
        next.stateTimer = Math.min(next.stateTimer, 2.2);
      } else {
        next.state = 'idle';
        next.stateTimer = 1.8 + rng() * 1.6;
      }
    } else {
      const baseSpeed = next.state === 'playing' ? 1.55 : next.state === 'hungry' ? 1.35 : 1.05;
      const speed = baseSpeed * p.moveSpeedMult;
      desiredVx = (dx / dist) * speed;
      desiredVz = (dz / dist) * speed;
    }
  }

  // Gentle collision separation from other creatures
  for (const other of allAIs) {
    if (other.id === next.id) continue;
    const ox = next.x - other.x;
    const oz = next.z - other.z;
    const oDist = Math.hypot(ox, oz);
    const minSep = creature.personality === 'shy' ? 1.45 : 0.95;
    if (oDist > 0.001 && oDist < minSep) {
      const push = ((minSep - oDist) / minSep) * 1.6;
      desiredVx += (ox / oDist) * push;
      desiredVz += (oz / oDist) * push;
    }
  }

  // Smooth velocity damping
  const blend = 1 - Math.exp(-6.5 * dt);
  next.vx += (desiredVx - next.vx) * blend;
  next.vz += (desiredVz - next.vz) * blend;

  const prevX = next.x;
  const prevZ = next.z;
  const clamped = clampToIslandBounds(next.x + next.vx * dt, next.z + next.vz * dt);
  next.x = clamped.x;
  next.z = clamped.z;

  const moved = Math.hypot(next.x - prevX, next.z - prevZ);
  next.walkDistance += moved;

  // Smooth turning toward velocity direction (or target creature if socializing closely)
  const speedSq = next.vx * next.vx + next.vz * next.vz;
  if (speedSq > 0.015) {
    const targetHeading = Math.atan2(next.vx, next.vz);
    next.rotationY += shortestAngleDiff(next.rotationY, targetHeading) * Math.min(1, dt * 7);
  }

  return { ai: next, newActivity, socializedWithId };
}
