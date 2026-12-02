/** Unique ids: a monotonically increasing counter (persisted in the save) plus a random suffix. */
export function makeId(prefix: string, counter: number): string {
  const rand = Math.floor(Math.random() * 0xfffff).toString(36).padStart(4, '0');
  return `${prefix}_${counter.toString(36)}${rand}`;
}

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}
