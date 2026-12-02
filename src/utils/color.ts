export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex([r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t]);
}

export function isHex(v: unknown): v is string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
}

/** Friendly, approximate colour names for reveal cards. */
const NAMED: [string, string][] = [
  ['Mint', '#B8DEC7'], ['Moss', '#8DB596'], ['Sage', '#A7C4A0'], ['Lavender', '#C9B6F2'], ['Lilac', '#D9CEF1'],
  ['Peach', '#F2CDBA'], ['Apricot', '#F3B98F'], ['Coral', '#E9A9A2'], ['Rose', '#F0B9C8'], ['Sky', '#BFD9EA'],
  ['Cornflower', '#9DB8E8'], ['Butter', '#F3E39D'], ['Honey', '#E9C46A'], ['Cream', '#F6F1E8'], ['Cloud', '#F4F5FA'],
  ['Teal', '#8FD3CC'], ['Aqua', '#A8E6E2'], ['Plum', '#9C7FB8'], ['Cocoa', '#A3826C'], ['Slate', '#7F8AA3'],
  ['Amber', '#F2A65A'], ['Fern', '#6FA77C'], ['Ink', '#30323A'], ['Violet', '#8E6CD8'], ['Gold', '#F0C75E'],
];

export function colorName(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  let best = NAMED[0][0];
  let bestD = Infinity;
  for (const [name, h] of NAMED) {
    const [r2, g2, b2] = hexToRgb(h);
    const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
    if (d < bestD) {
      bestD = d;
      best = name;
    }
  }
  return best;
}
