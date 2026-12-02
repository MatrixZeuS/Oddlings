import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDayNight, nextTimePreset, normalizeTimeOfDay, presetForTime } from '../../three/lighting/dayNight';
import { applyCozyEvent, createInitialCozyWishes, defaultEggNameSuggestion, stepTimeOfDay } from './CozyManager';
import {
  applyOfflineProgression,
  computeHabitatHappiness,
  nextWeather,
  relationshipMilestoneMessage,
} from './CozySimulation';
import { canDiscoverCozyEgg, cozyWildEggClues, markCozyEggDiscovered } from './CozyDiscoveryManager';
import { snapToGrid } from '../habitat/HabitatManager';
import { MATERIALS } from '../../data/materials';
import { SANCTUARY_ENVIRONMENTS } from '../../data/sanctuaries';
import { isGateOpen } from '../world/WorldManager';
import { GATES } from '../../data/worldAreas';
import { createNewSave } from '../core/GameState';
import { createStoryEgg } from '../eggs/EggFactory';

test('dayNight presets and normalization behave deterministically', () => {
  assert.equal(normalizeTimeOfDay(-0.25), 0.75);
  assert.equal(normalizeTimeOfDay(1.32).toFixed(2), '0.32');
  assert.equal(presetForTime(0.32), 'day');
  assert.equal(presetForTime(0.16), 'dawn');
  assert.equal(presetForTime(0.72), 'sunset');
  assert.equal(presetForTime(0.92), 'night');

  const day = evaluateDayNight(0.32);
  const night = evaluateDayNight(0.92);
  assert.equal(day.label, 'Day');
  assert.equal(day.nightFactor, 0);
  assert.equal(night.label, 'Night');
  assert.ok(night.nightFactor > 0.8);

  assert.equal(nextTimePreset(0.32).id, 'sunset');
  assert.equal(nextTimePreset(0.92).id, 'dawn');
});

test('stepTimeOfDay wraps cleanly around 0..1', () => {
  const next = stepTimeOfDay(0.99, 10, 1 / 240);
  assert.ok(next >= 0 && next < 1);
  assert.ok(next < 0.1);
});

test('Cozy Wishes progress and complete accurately', () => {
  let wishes = createInitialCozyWishes();
  assert.equal(wishes.length, 5);

  let res = applyCozyEvent(wishes, { type: 'care', creatureId: 'c1', action: 'pet' });
  wishes = res.wishes;
  assert.equal(wishes.find((w) => w.id === 'wish_care')?.progress, 1);
  assert.equal(res.completed.length, 0);

  res = applyCozyEvent(wishes, { type: 'care', creatureId: 'c1', action: 'play' });
  wishes = res.wishes;
  assert.equal(wishes.find((w) => w.id === 'wish_care')?.done, true);
  assert.equal(res.completed.length, 1);

  res = applyCozyEvent(wishes, { type: 'egg_crafted', eggId: 'e1' });
  assert.equal(res.completed.some((w) => w.id === 'wish_breed'), true);
});

test('Story protagonist default suggestions favor Bloom and Pebble without duplicates', () => {
  const fallback = () => 'Mossy';
  assert.equal(defaultEggNameSuggestion('first_egg', [], 'story', fallback), 'Bloom');
  assert.equal(defaultEggNameSuggestion('first_egg', ['Bloom'], 'story', fallback), 'Mossy');
  assert.equal(defaultEggNameSuggestion('hollow_egg', ['Bloom'], 'story', fallback), 'Pebble');
  assert.equal(defaultEggNameSuggestion('hollow_egg', ['Bloom', 'pebble'], 'story', fallback), 'Mossy');
  assert.equal(defaultEggNameSuggestion('first_egg', [], 'cozy', fallback), 'Mossy');
});

test('Cozy mode opens chapter-gated meadow paths while keeping mist gate sealed', () => {
  const mist = GATES.find((g) => g.opensAt === null);
  const vines = GATES.find((g) => g.opensAt === 'ch3');
  if (!vines) throw new Error('Expected vines gate');
  assert.equal(isGateOpen(vines, 'prologue', 'story'), false);
  assert.equal(isGateOpen(vines, 'prologue', 'cozy'), true);
  if (mist) {
    assert.equal(isGateOpen(mist, 'ch6', 'story'), false);
    assert.equal(isGateOpen(mist, 'ch6', 'cozy'), false);
  }
});

test('Sanctuary environments mark Meadow/Mushroom/Crystal available and Cloud locked', () => {
  assert.equal(SANCTUARY_ENVIRONMENTS.meadow.available, true);
  assert.equal(SANCTUARY_ENVIRONMENTS.mushroom.available, true);
  assert.equal(SANCTUARY_ENVIRONMENTS.crystal.available, true);
  assert.equal(SANCTUARY_ENVIRONMENTS.cloud.available, false);
});

test('applyOfflineProgression caps at 12 hours, preserves cozy floors >= 22, and grows Oddlings gently', () => {
  const base = createNewSave('cozy');
  const now = 1_700_000_000_000;
  base.sanctuary = {
    id: 's1',
    name: 'Test Haven',
    environment: 'meadow',
    theme: 'moss_cream',
    weather: 'sunshine',
    autoWeather: true,
    habitatHappiness: 60,
    lastSimulatedAt: now - 48 * 60 * 60 * 1000, // 48 hours ago -> should cap at 12h
    discoveredEggs: [],
    milestoneRewards: [],
  };
  base.habitat.objects = [
    { uid: 'h1', itemId: 'moss_bed', x: 0, z: 0, rotation: 0 },
    { uid: 'h2', itemId: 'berry_bowl', x: 1, z: 0, rotation: 0, food: 2 },
  ];
  base.creatureOrder = ['c1'];
  base.creatures.c1 = {
    id: 'c1',
    name: 'Pip',
    named: true,
    species: 'Sprigkin',
    personality: 'gentle',
    generation: 1,
    genome: {
      body: 'bean',
      mainColor: '#a8d5ba',
      secondaryColor: '#f6f1e8',
      eyeColor: '#30323a',
      pattern: 'plain',
      ear: 'round',
      tail: 'nub',
      horn: 'none',
      wing: 'none',
      special: [],
      size: 1,
    },
    needs: { fullness: 60, energy: 40, happiness: 70, comfort: 65 },
    growth: 5,
    hatchedAt: now - 50 * 60 * 60 * 1000,
    position: [0, 0],
    discovery: 'found',
    discoveryArea: 'home_clearing',
    eggId: 'e1',
    favourite: false,
    staysHome: false,
    followTargetId: null,
  };

  const out = applyOfflineProgression(base, now);
  assert.equal(out.elapsedMinutes, 12 * 60);
  const pip = out.save.creatures.c1;
  assert.ok(pip.needs.fullness >= 22);
  assert.ok(pip.needs.energy >= 22);
  assert.ok(pip.needs.comfort >= 40);
  assert.ok(pip.growth > 5 && pip.growth <= 17);
  // 12 hours capped: berry bowl should have helped offset hunger drop
  assert.ok((out.save.habitat.objects[1].food ?? 0) <= 2);
});

test('computeHabitatHappiness, snapToGrid, weather cycling, and relationship milestones work cleanly', () => {
  const emptyScore = computeHabitatHappiness([]);
  const richScore = computeHabitatHappiness([
    { uid: '1', itemId: 'moss_bed', x: 0, z: 0, rotation: 0 },
    { uid: '2', itemId: 'berry_bowl', x: 1, z: 0, rotation: 0 },
    { uid: '3', itemId: 'garden_pond', x: 2, z: 0, rotation: 0 },
    { uid: '4', itemId: 'canopy_sapling', x: 3, z: 0, rotation: 0 },
    { uid: '5', itemId: 'stepping_stones', x: 4, z: 0, rotation: 0 },
  ]);
  assert.ok(richScore > emptyScore);
  assert.deepEqual(snapToGrid(1.24, -2.76, true, 0.5), [1, -3]);
  assert.deepEqual(snapToGrid(1.24, -2.76, false, 0.5), [1.24, -2.76]);
  assert.equal(nextWeather('sunshine'), 'breeze');
  assert.equal(nextWeather('breeze'), 'rain');
  assert.equal(nextWeather('rain'), 'sunshine');
  assert.match(relationshipMilestoneMessage('Pip', 'Moss', 'Friends') ?? '', /Pip/);
});

test('Cozy wild eggs do not duplicate once discovered, and new materials define influences', () => {
  const save = createNewSave('cozy');
  save.sanctuary = {
    id: 's1',
    name: 'Test',
    environment: 'meadow',
    theme: 'moss_cream',
    weather: 'sunshine',
    autoWeather: true,
    habitatHappiness: 55,
    lastSimulatedAt: Date.now(),
    discoveredEggs: [],
    milestoneRewards: [],
  };
  const wild = createStoryEgg('crystal_egg', 'egg_c', 'odd_c', Date.now());
  save.eggs.egg_c = wild;
  assert.equal(canDiscoverCozyEgg(save, wild), true);
  markCozyEggDiscovered(save, 'crystal_egg');
  assert.equal(canDiscoverCozyEgg(save, wild), false);
  const clues = cozyWildEggClues(save);
  assert.equal(clues.find((c) => c.definitionId === 'crystal_egg')?.status, 'discovered');

  assert.ok(MATERIALS.soft_moss.influences.length >= 2);
  assert.ok(MATERIALS.starlight_dust.influences.length >= 2);
});
