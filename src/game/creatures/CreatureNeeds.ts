import type { Creature, CreatureNeeds } from '../../types/creature';
import type { Agent } from '../core/Runtime';
import { PERSONALITIES } from '../../data/personalities';

const clamp = (v: number) => Math.max(0, Math.min(100, v));

/** Friendly needs simulation — needs drift slowly and never fall below a gentle floor (no harsh survival). */
export function tickNeeds(c: Creature, a: Agent | undefined, dt: number, nearHome: boolean, nearComfort: boolean): CreatureNeeds {
  const p = PERSONALITIES[c.personality];
  const n = { ...c.needs };
  const moving = a?.moving ?? false;
  const resting = a && (a.state === 'resting' || a.state === 'sleeping');
  n.fullness = clamp(n.fullness - dt * 0.05 * (moving ? 1.3 : 1));
  if (resting) n.energy = clamp(n.energy + dt * 1.2);
  else n.energy = clamp(n.energy - dt * 0.04 * p.energyUse * (moving ? 1.5 : 0.7) * (a?.state === 'playing' ? 2 : 1));
  // happiness drifts toward a target set by other needs
  const target = 35 + (n.fullness + n.energy + n.comfort) / 6 + (a?.state === 'playing' || a?.state === 'socializing' ? 12 : 0);
  n.happiness = clamp(n.happiness + (target - n.happiness) * dt * 0.01);
  // comfort: better at home, near shelters, resting
  const comfortTarget = nearComfort ? 95 : nearHome ? 80 : 55;
  n.comfort = clamp(n.comfort + (comfortTarget - n.comfort) * dt * 0.015);
  // gentle floor
  n.fullness = Math.max(n.fullness, 8);
  n.energy = Math.max(n.energy, 8);
  n.happiness = Math.max(n.happiness, 15);
  return n;
}

export function needsAverage(n: CreatureNeeds): number {
  return (n.fullness + n.energy + n.happiness + n.comfort) / 4;
}

export function moodLabel(n: CreatureNeeds): { label: string; tone: 'great' | 'ok' | 'low' } {
  if (n.fullness < 30) return { label: 'Hungry', tone: 'low' };
  if (n.energy < 25) return { label: 'Sleepy', tone: 'low' };
  const avg = needsAverage(n);
  if (avg > 75) return { label: 'Joyful', tone: 'great' };
  if (avg > 50) return { label: 'Content', tone: 'ok' };
  return { label: 'A bit glum', tone: 'low' };
}
