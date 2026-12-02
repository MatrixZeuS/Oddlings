import type { Creature } from '../../types/creature';
import type { EggRecord } from '../../types/egg';
import type { MaterialId } from '../../types/save';
import { getSave, nextId, updateSave } from '../core/GameState';
import { areCloseRelatives, growthStage } from './GeneticTraits';
import { inherit, influenceProbability, type MaterialRecipe } from './InheritanceEngine';
import { mutationChance } from './MutationEngine';
import { MATERIALS } from '../../data/materials';
import { BODY_LABEL, EAR_LABEL, HORN_LABEL, PATTERN_LABEL, TAIL_LABEL, WING_LABEL } from '../../data/creatureTraits';
import { speciesFor } from '../../data/creatureTypes';
import { offspringEggAppearance } from '../eggs/EggFactory';
import { sanctuaryAnchor } from '../cozy/CozySimulation';
import { SANCTUARY_ENVIRONMENTS } from '../../data/sanctuaries';
import { randomSeed } from '../../utils/random';
import { events } from '../../services/eventService';
import { addJournal } from '../story/JournalManager';
import { requestSave } from '../core/autosave';
import { colorName } from '../../utils/color';

export const MIN_MATERIALS = 1;
export const MAX_MATERIALS = 4;

export function isLabUnlocked(): boolean {
  const s = getSave();
  if (s.mode === 'cozy') {
    return !!s.story.flags.lab_unlocked || s.habitat.objects.some((o) => o.itemId === 'heart_nest');
  }
  return !!s.story.flags.lab_unlocked;
}

export function eligibility(c: Creature): { ok: boolean; reason?: string } {
  if (!c.named) return { ok: false, reason: 'Not yet named' };
  const st = growthStage(c.growth);
  if (st !== 'mature') return { ok: false, reason: `Still a ${st === 'hatchling' ? 'hatchling' : 'youngling'} — needs to grow` };
  return { ok: true };
}

export function pendingOffspringEgg(): EggRecord | undefined {
  return Object.values(getSave().eggs).find((e) => e.kind === 'offspring' && e.state !== 'hatched');
}

export function validatePair(a: Creature | null, b: Creature | null): string | null {
  if (!a || !b) return 'Choose two parents.';
  if (a.id === b.id) return 'Choose two different Oddlings.';
  const ea = eligibility(a);
  if (!ea.ok) return `${a.name}: ${ea.reason}.`;
  const eb = eligibility(b);
  if (!eb.ok) return `${b.name}: ${eb.reason}.`;
  if (areCloseRelatives(a, b)) return `${a.name} and ${b.name} are close family — choose a different pair.`;
  return null;
}

export function validateRecipe(recipe: MaterialRecipe): string | null {
  const total = Object.values(recipe).reduce((s, n) => s + (n ?? 0), 0);
  if (total < MIN_MATERIALS) return 'Add at least one wild material.';
  if (total > MAX_MATERIALS) return `At most ${MAX_MATERIALS} materials per egg.`;
  const inv = getSave().inventory;
  for (const [k, n] of Object.entries(recipe) as [MaterialId, number][]) if ((inv[k] ?? 0) < n) return `Not enough ${MATERIALS[k].name}.`;
  return null;
}

export interface PreviewLine {
  gene: string;
  options: { label: string; chance: number; source: string }[];
}

/** Probability preview — shows influences without revealing the exact outcome. */
export function previewOffspring(a: Creature, b: Creature, recipe: MaterialRecipe) {
  const lines: PreviewLine[] = [];
  const pair = (gene: string, va: string, vb: string) => {
    if (va === vb) lines.push({ gene, options: [{ label: va, chance: 1, source: 'both parents' }] });
    else lines.push({ gene, options: [{ label: va, chance: 0.5, source: a.name }, { label: vb, chance: 0.5, source: b.name }] });
  };
  pair('Body', BODY_LABEL[a.genome.body], BODY_LABEL[b.genome.body]);
  pair('Coat', colorName(a.genome.mainColor), colorName(b.genome.mainColor));
  pair('Pattern', PATTERN_LABEL[a.genome.pattern], PATTERN_LABEL[b.genome.pattern]);
  pair('Ears', EAR_LABEL[a.genome.ear], EAR_LABEL[b.genome.ear]);
  pair('Tail', TAIL_LABEL[a.genome.tail], TAIL_LABEL[b.genome.tail]);
  pair('Horns', HORN_LABEL[a.genome.horn], HORN_LABEL[b.genome.horn]);
  pair('Wings', WING_LABEL[a.genome.wing], WING_LABEL[b.genome.wing]);
  const materials: { material: MaterialId; count: number; influences: { label: string; chance: number; guaranteed: boolean }[] }[] = [];
  for (const [m, n] of Object.entries(recipe) as [MaterialId, number][]) {
    if (!n) continue;
    materials.push({
      material: m,
      count: n,
      influences: MATERIALS[m].influences.map((inf) => {
        const p = influenceProbability(inf, n);
        return { label: inf.label, chance: p, guaranteed: p >= 1 };
      }),
    });
  }
  const distinct = materials.length;
  return { lines, materials, mutationChance: mutationChance(distinct) };
}

/** Validate, consume materials, roll the genome and create a persistent offspring egg. */
export function craftOffspringEgg(aId: string, bId: string, recipe: MaterialRecipe): { ok: true; egg: EggRecord } | { ok: false; error: string } {
  const s = getSave();
  const a = s.creatures[aId] ?? null;
  const b = s.creatures[bId] ?? null;
  if (!isLabUnlocked()) return { ok: false, error: 'The Breeding Lab is still locked.' };
  if (pendingOffspringEgg()) return { ok: false, error: 'The Heart Nest already holds an egg. Hatch it first!' };
  const pairErr = validatePair(a, b);
  if (pairErr) return { ok: false, error: pairErr };
  const recErr = validateRecipe(recipe);
  if (recErr) return { ok: false, error: recErr };
  const seed = randomSeed();
  const result = inherit(a!, b!, recipe, seed);
  const eggId = nextId('egg');
  const creatureId = nextId('odd');
  const anchor = sanctuaryAnchor(s);
  const heartNestObj = s.habitat.objects.find((o) => o.itemId === 'heart_nest');
  const nestPos: [number, number] = heartNestObj ? [heartNestObj.x, heartNestObj.z] : [...anchor.heartNest];
  const egg: EggRecord = {
    id: eggId,
    kind: 'offspring',
    definitionId: 'crafted',
    state: 'discovered',
    position: nestPos,
    appearance: offspringEggAppearance(a!, b!, result.genome, recipe, seed),
    creatureId,
    genome: result.genome,
    personality: result.personality,
    species: speciesFor(result.genome.body),
    areaId: SANCTUARY_ENVIRONMENTS[anchor.environment]?.areaId ?? 'home_clearing',
    parentIds: [a!.id, b!.id],
    createdAt: Date.now(),
    inheritance: result.report,
  };
  updateSave((d) => {
    for (const [m, n] of Object.entries(recipe) as [MaterialId, number][]) d.inventory[m] = Math.max(0, (d.inventory[m] ?? 0) - (n ?? 0));
    d.eggs[eggId] = egg;
    d.breedingHistory.push({ id: nextIdLocal(), at: Date.now(), parentA: a!.id, parentB: b!.id, materials: recipe, eggId, offspringId: creatureId });
  });
  addJournal({ kind: 'family', title: 'A new life is taking shape…', text: `${a!.name} and ${b!.name} created an egg together. It rests in the Heart Nest at your sanctuary.` });
  events.emit({ type: 'egg_crafted', eggId });
  requestSave(true);
  return { ok: true, egg };
}

let bCounter = 0;
function nextIdLocal(): string {
  return `brd_${Date.now().toString(36)}${(bCounter++).toString(36)}`;
}
