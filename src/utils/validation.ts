import type { SaveData } from '../types/save';
import type { Creature } from '../types/creature';
import { isHex } from './color';
import { BODY_TYPES } from '../data/creatureTypes';
import { CHAPTER_ORDER } from '../data/chapters';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function validateCreature(c: unknown): string[] {
  const errs: string[] = [];
  if (!isObj(c)) return ['creature is not an object'];
  const cr = c as unknown as Creature;
  if (typeof cr.id !== 'string' || !cr.id) errs.push('creature id missing');
  if (typeof cr.name !== 'string') errs.push(`creature ${cr.id}: name missing`);
  if (!isObj(cr.genome)) errs.push(`creature ${cr.id}: genome missing`);
  else {
    if (!(cr.genome.body in BODY_TYPES)) errs.push(`creature ${cr.id}: invalid body type`);
    if (!isHex(cr.genome.mainColor) || !isHex(cr.genome.secondaryColor) || !isHex(cr.genome.eyeColor)) errs.push(`creature ${cr.id}: invalid colours`);
    if (!Array.isArray(cr.genome.special)) errs.push(`creature ${cr.id}: invalid special traits`);
  }
  if (!isObj(cr.needs)) errs.push(`creature ${cr.id}: needs missing`);
  return errs;
}

/** Structural validation for loaded / imported saves. */
export function validateSave(data: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObj(data)) return { ok: false, errors: ['Save data is not an object.'] };
  const s = data as unknown as SaveData;
  if (typeof s.version !== 'number') errors.push('Missing save version.');
  if (s.mode !== undefined && s.mode !== 'story' && s.mode !== 'cozy') errors.push('Invalid game mode.');
  if (!isObj(s.story) || !CHAPTER_ORDER.includes(s.story.chapterId)) errors.push('Invalid story state.');
  if (!isObj(s.creatures)) errors.push('Invalid creature list.');
  else {
    const ids = new Set<string>();
    for (const [key, c] of Object.entries(s.creatures)) {
      errors.push(...validateCreature(c));
      if ((c as Creature).id !== key) errors.push(`Creature key mismatch for ${key}.`);
      if (ids.has(key)) errors.push(`Duplicate creature id ${key}.`);
      ids.add(key);
    }
  }
  if (!Array.isArray(s.creatureOrder)) errors.push('Invalid creature order.');
  if (!isObj(s.eggs)) errors.push('Invalid egg list.');
  if (!isObj(s.inventory)) errors.push('Invalid inventory.');
  if (!isObj(s.habitat) || !Array.isArray(s.habitat.objects)) errors.push('Invalid habitat.');
  if (!isObj(s.world)) errors.push('Invalid world state.');
  if (!Array.isArray(s.journal)) errors.push('Invalid journal.');
  if (s.sanctuary !== undefined) {
    if (!isObj(s.sanctuary) || typeof s.sanctuary.id !== 'string' || typeof s.sanctuary.name !== 'string') {
      errors.push('Invalid cozy sanctuary metadata.');
    }
  }
  return { ok: errors.length === 0, errors };
}
