export function createId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const time = Date.now().toString(36).slice(-5);
  return `${prefix}-${time}-${rand}`;
}

export function pickRandom<T>(arr: readonly T[], rng: () => number = Math.random): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function randomRange(min: number, max: number, rng: () => number = Math.random): number {
  return min + rng() * (max - min);
}

const NAME_PREFIXES = [
  'Pip', 'Bumble', 'Mochi', 'Clover', 'Pebble', 'Sprout', 'Wisp', 'Tofu',
  'Luma', 'Nori', 'Dandelion', 'Fig', 'Acorn', 'Puddle', 'Biscuit', 'Fern',
  'Mallow', 'Sunny', 'Dewdrop', 'Mossy', 'Nimbus', 'Maple', 'Kip', 'Tilly',
];

const NAME_SUFFIXES = ['', 'kin', 'ling', 'puff', 'bean', 'berry', 'dot', 'bloom'];

export function generateOddlingName(rng: () => number = Math.random): string {
  const base = pickRandom(NAME_PREFIXES, rng);
  if (rng() < 0.65) return base;
  const suffix = pickRandom(NAME_SUFFIXES, rng);
  return `${base}${suffix}`;
}
