import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from '../data/seedData';
import { groundHeightAt, MEADOW_PLAYABLE_RADIUS } from '../three/environment/terrainMath';
import {
  applyFeedAction,
  applyOfflineProgress,
  applyPetAction,
  applyPlayAction,
  computeHabitatHappiness,
  updateCreatureNeeds,
} from './needs/needsEngine';
import { advanceCreatureGrowth, ADULT_THRESHOLD_SECONDS, stageForAge } from './growth/growthEngine';
import { breedOddlings, checkBreedingCompatibility } from './genetics/geneticsEngine';
import { createRuntimeAI, stepCreatureAI } from './behaviors/behaviorEngine';
import { evaluateDiscoveries } from './discoveries/discoveryEngine';
import { checkPlacementValid, validateCreatureName, validateImportedGameState } from '../utils/validation';

test('terrain heightfield returns finite grounded heights across playable island', () => {
  for (let x = -8; x <= 8; x += 2) {
    for (let z = -8; z <= 8; z += 2) {
      const h = groundHeightAt(x, z);
      assert.equal(Number.isFinite(h), true);
      assert.ok(h >= -0.6 && h <= 1.2, `Height ${h} out of range at (${x}, ${z})`);
    }
  }
});

test('needs engine updates hunger, energy, and happiness accurately on feed/play/pet', () => {
  const state = createInitialGameState(1000);
  const starter = state.creatures[0];
  const hungry = { ...starter, needs: { ...starter.needs, hunger: 40, happiness: 60, energy: 70 } };

  const fed = applyFeedAction(hungry);
  assert.ok(fed.needs.hunger > hungry.needs.hunger);
  assert.ok(fed.needs.happiness > hungry.needs.happiness);
  assert.equal(fed.behaviorState, 'eating');

  const played = applyPlayAction(hungry);
  assert.ok(played.needs.energy < hungry.needs.energy);
  assert.ok(played.needs.happiness > hungry.needs.happiness);
  assert.equal(played.behaviorState, 'playing');

  const petted = applyPetAction(hungry);
  assert.ok(petted.needs.happiness > hungry.needs.happiness);
  assert.ok(petted.needs.socialComfort > hungry.needs.socialComfort);

  // Offline cap never drains needs to 0 even after days away
  const afterLongOffline = applyOfflineProgress([hungry], 999999);
  assert.ok(afterLongOffline[0].needs.hunger >= 30);
  assert.ok(afterLongOffline[0].needs.happiness >= 40);

  // Eating state restores hunger over time
  const afterEating = updateCreatureNeeds(hungry.needs, 'eating', 3, 1);
  assert.ok(afterEating.hunger > hungry.needs.hunger);
  assert.equal(computeHabitatHappiness([fed]), Math.round(fed.needs.happiness));
});

test('growth engine transitions baby -> young -> adult cleanly', () => {
  assert.equal(stageForAge(0), 'baby');
  assert.equal(stageForAge(200), 'young');
  assert.equal(stageForAge(ADULT_THRESHOLD_SECONDS + 10), 'adult');

  const state = createInitialGameState(1000);
  const baby = { ...state.creatures[0], growthStage: 'baby' as const, ageSeconds: 158 };
  const { creature: grown, grewTo } = advanceCreatureGrowth(baby, 5);
  assert.equal(grewTo, 'young');
  assert.equal(grown.growthStage, 'young');
});

test('breeding compatibility and genetics create persistent baby offspring with parent lineage', () => {
  const state = createInitialGameState(1000);
  const adultA = state.creatures[0]; // Bramble (adult)
  const adultB = state.creatures[1]; // Mochi (adult)
  const youngC = state.creatures[2]; // Noodle (young)

  assert.equal(checkBreedingCompatibility(adultA, adultA).compatible, false);
  assert.equal(checkBreedingCompatibility(adultA, youngC).compatible, false);
  assert.equal(checkBreedingCompatibility(adultA, adultB).compatible, true);

  let call = 0;
  const deterministicRng = () => {
    call += 1;
    return ((call * 37) % 100) / 100;
  };

  const result = breedOddlings(adultA, adultB, 'Sproutlet', deterministicRng);
  assert.equal(result.offspring.name, 'Sproutlet');
  assert.equal(result.offspring.growthStage, 'baby');
  assert.equal(result.offspring.isOffspring, true);
  assert.deepEqual(result.offspring.parentIds, [adultA.id, adultB.id]);
  assert.equal(result.offspring.generation, 2);
});

test('behavior AI stays inside meadow island bounds and seeks food when hungry', () => {
  const state = createInitialGameState(1000);
  const hungryCreature = {
    ...state.creatures[0],
    needs: { ...state.creatures[0].needs, hunger: 20 },
  };
  let ai = createRuntimeAI(hungryCreature);
  ai.stateTimer = 0;

  const step = stepCreatureAI(
    hungryCreature,
    ai,
    [ai],
    state.creatures,
    state.habitat.objects,
    0.1,
    () => 0.1,
  );

  assert.equal(step.ai.state, 'hungry');
  const dist = Math.hypot(step.ai.x, step.ai.z);
  assert.ok(dist <= MEADOW_PLAYABLE_RADIUS);
});

test('discovery evaluator awards achievements only for genuine events', () => {
  const state = createInitialGameState(1000);
  const initialEval = evaluateDiscoveries(state, 2000);
  assert.equal(initialEval.newlyUnlockedIds.includes('ach_first_creature'), false);

  const upgraded = {
    ...state,
    stats: { ...state.stats, totalFeedCount: 1, objectsPlacedCount: 1 },
  };
  const nextEval = evaluateDiscoveries(upgraded, 3000);
  assert.equal(nextEval.newlyUnlockedIds.includes('ach_first_care'), true);
  assert.equal(nextEval.newlyUnlockedIds.includes('ach_first_upgrade'), true);
});

test('validation rejects empty names, out-of-bounds placement, and corrupt saves', () => {
  assert.equal(validateCreatureName('   ').valid, false);
  assert.equal(validateCreatureName('Pipkin').valid, true);

  assert.equal(checkPlacementValid(99, 99, 1, []).valid, false);
  assert.equal(checkPlacementValid(0, 0, 0.7, []).valid, true);

  assert.equal(validateImportedGameState(null), false);
  assert.equal(validateImportedGameState({ version: 1, creatures: [] }), false);
  assert.equal(validateImportedGameState(createInitialGameState(1000)), true);
});
