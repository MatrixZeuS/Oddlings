import * as THREE from 'three';
import type { Genome } from '../../types/genetics';
import type { EggAppearance } from '../../types/egg';
import { createRng } from '../../utils/random';
import { mixHex } from '../../utils/color';

const cache = new Map<string, THREE.Texture>();

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTexture(c: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Draw a shape on a horizontally-wrapping canvas (lathe UVs wrap around the body). */
function wrapDraw(w: number, draw: (dx: number) => void): void {
  draw(0);
  draw(w);
  draw(-w);
}

/**
 * Coat texture for a creature, derived only from its genome.
 * UV layout follows THREE.LatheGeometry: u wraps around the body (u = 0 is the face), v runs bottom → top.
 * Returns a colour map and (for glowing patterns) an emissive map.
 */
export function creatureCoatTextures(g: Genome): { map: THREE.Texture; emissiveMap: THREE.Texture | null } {
  const key = `coat:${g.mainColor}:${g.secondaryColor}:${g.pattern}:${g.special.join(',')}`;
  const cached = cache.get(key);
  const cachedE = cache.get(key + ':e') ?? null;
  if (cached) return { map: cached, emissiveMap: cachedE };
  const W = 512;
  const H = 256;
  const [c, ctx] = canvas(W, H);
  const [ec, ectx] = canvas(W, H);
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, W, H);
  let glowUsed = false;
  // base with a soft vertical gradient (lighter belly/bottom, slightly deeper top)
  const grad = ctx.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, mixHex(g.mainColor, '#FFFFFF', 0.12));
  grad.addColorStop(0.6, g.mainColor);
  grad.addColorStop(1, mixHex(g.mainColor, '#30323A', 0.08));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const rng = createRng(parseInt(g.mainColor.slice(1), 16) ^ parseInt(g.secondaryColor.slice(1), 16));
  const sec = g.secondaryColor;
  // y in canvas is inverted relative to v (v=1 at top → y=0)
  const Y = (v: number) => H * (1 - v);

  const belly = () => {
    ctx.fillStyle = mixHex(sec, '#FFFFFF', 0.15);
    wrapDraw(W, (dx) => {
      ctx.beginPath();
      ctx.ellipse(dx, Y(0.36), W * 0.13, H * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  switch (g.pattern) {
    case 'belly':
      belly();
      break;
    case 'spots':
      belly();
      ctx.fillStyle = mixHex(sec, g.mainColor, 0.35);
      for (let i = 0; i < 16; i++) {
        const x = W * (0.2 + rng() * 0.6);
        const y = Y(0.3 + rng() * 0.62);
        const r = 8 + rng() * 14;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.3, r, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'stripes':
      ctx.fillStyle = mixHex(sec, g.mainColor, 0.25);
      for (let i = 0; i < 4; i++) {
        const v = 0.45 + i * 0.13;
        ctx.beginPath();
        ctx.moveTo(W * 0.26, Y(v));
        ctx.quadraticCurveTo(W * 0.5, Y(v + 0.09), W * 0.74, Y(v));
        ctx.quadraticCurveTo(W * 0.5, Y(v + 0.02), W * 0.26, Y(v));
        ctx.fill();
      }
      belly();
      break;
    case 'freckles':
      belly();
      ctx.fillStyle = mixHex(sec, '#A3826C', 0.55);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const x = W * (side * (0.075 + rng() * 0.03)) + (side < 0 ? W : 0);
          const y = Y(0.56 + rng() * 0.06);
          ctx.beginPath();
          ctx.arc(x, y, 2.5 + rng() * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    case 'glowmarks': {
      belly();
      glowUsed = true;
      const glow = mixHex(sec, '#C9B6F2', 0.4);
      for (const [x, v, s] of [[0.5, 0.82, 1.2], [0.36, 0.6, 1], [0.64, 0.6, 1], [0.5, 0.45, 0.8], [0.18, 0.75, 0.6], [0.82, 0.75, 0.6]]) {
        for (const [cx2, col] of [[ctx, glow], [ectx, '#FFFFFF']] as [CanvasRenderingContext2D, string][]) {
          cx2.fillStyle = col;
          cx2.beginPath();
          cx2.arc(W * x, Y(v), 11 * s, 0.2, Math.PI - 0.2);
          cx2.arc(W * x, Y(v) - 6 * s, 9 * s, Math.PI - 0.4, 0.4, true);
          cx2.fill();
        }
      }
      break;
    }
    case 'botanical': {
      belly();
      ctx.strokeStyle = mixHex(sec, '#4C8F5A', 0.55);
      ctx.lineWidth = 4;
      ctx.fillStyle = ctx.strokeStyle;
      for (const side of [0.32, 0.68]) {
        ctx.beginPath();
        ctx.moveTo(W * side, Y(0.25));
        for (let i = 1; i <= 6; i++) ctx.quadraticCurveTo(W * (side + (i % 2 ? 0.04 : -0.04)), Y(0.25 + i * 0.06), W * side, Y(0.25 + i * 0.12));
        ctx.stroke();
        for (let i = 0; i < 5; i++) {
          const y = Y(0.32 + i * 0.12);
          ctx.beginPath();
          ctx.ellipse(W * side + (i % 2 ? 10 : -10), y, 9, 4.5, i % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'crystalline': {
      belly();
      for (let i = 0; i < 26; i++) {
        const x = W * (0.18 + rng() * 0.64);
        const y = Y(0.35 + rng() * 0.6);
        const s = 10 + rng() * 16;
        ctx.fillStyle = rng() < 0.5 ? mixHex(sec, '#FFFFFF', 0.4) : mixHex(g.mainColor, '#24405A', 0.18);
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.lineTo(x + s * 0.7, y + s * 0.4);
        ctx.lineTo(x - s * 0.7, y + s * 0.4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'sunburst': {
      belly();
      ctx.fillStyle = mixHex(sec, '#F0C75E', 0.5);
      for (let i = 0; i < 12; i++) {
        const x = W * (0.08 + i / 12) ;
        ctx.beginPath();
        ctx.moveTo(x - 10, 0);
        ctx.lineTo(x + 10, 0);
        ctx.lineTo(x, Y(0.68));
        ctx.closePath();
        ctx.fill();
      }
      ectx.fillStyle = '#3A2A00';
      ectx.fillRect(0, 0, W, Y(0.75));
      glowUsed = true;
      break;
    }
    case 'starfreckles': {
      belly();
      glowUsed = true;
      for (let i = 0; i < 22; i++) {
        const x = W * rng();
        const y = Y(0.3 + rng() * 0.68);
        const s = 4 + rng() * 6;
        for (const [cx2, col] of [[ctx, '#FFF6D8'], [ectx, '#FFFFFF']] as [CanvasRenderingContext2D, string][]) {
          cx2.fillStyle = col;
          cx2.beginPath();
          for (let k = 0; k < 10; k++) {
            const rr = k % 2 ? s * 0.4 : s;
            const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
            cx2.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
          }
          cx2.closePath();
          cx2.fill();
        }
      }
      break;
    }
    default:
      break;
  }
  if (g.special.includes('glow') && g.pattern !== 'glowmarks') {
    glowUsed = true;
    ectx.fillStyle = '#4a3a6a';
    for (let i = 0; i < 10; i++) {
      ectx.beginPath();
      ectx.arc(W * (0.25 + rng() * 0.5), Y(0.4 + rng() * 0.5), 6 + rng() * 6, 0, Math.PI * 2);
      ectx.fill();
    }
  }
  const map = toTexture(c);
  cache.set(key, map);
  let emissiveMap: THREE.Texture | null = null;
  if (glowUsed) {
    emissiveMap = toTexture(ec);
    cache.set(key + ':e', emissiveMap);
  }
  return { map, emissiveMap };
}

/** Egg shell texture: base colour, pattern and a subtle speckle. Spherical-ish UVs from a lathe. */
export function eggShellTexture(a: EggAppearance): THREE.Texture {
  const key = `egg:${a.baseColor}:${a.accentColor}:${a.pattern}:${a.crackSeed}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const W = 512;
  const H = 512;
  const [c, ctx] = canvas(W, H);
  // watercolour base (art direction: the egg studies on the Oddlings character sheet)
  const grad = ctx.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, mixHex(a.baseColor, a.accentColor, 0.8));
  grad.addColorStop(0.5, mixHex(a.baseColor, a.accentColor, 0.3));
  grad.addColorStop(1, mixHex(a.baseColor, '#FFFFFF', 0.15));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const rng = createRng(a.crackSeed);
  const blob = (x: number, y: number, r: number, col: string, alpha: number) => {
    for (const dx of [0, W, -W]) {
      const g = ctx.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, col + '00');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  };
  for (let i = 0; i < 30; i++) blob(rng() * W, rng() * H, 40 + rng() * 90, rng() < 0.6 ? mixHex(a.accentColor, '#30323A', 0.1) : mixHex(a.baseColor, '#FFFFFF', 0.5), 0.3 + rng() * 0.3);
  ctx.fillStyle = a.accentColor;
  ctx.strokeStyle = a.accentColor;
  switch (a.pattern) {
    case 'speckles':
      for (let i = 0; i < 90; i++) blob(rng() * W, rng() * H, 4 + rng() * 9, mixHex(a.accentColor, '#30323A', 0.15), 0.7);
      break;
    case 'bands':
      for (let i = 0; i < 3; i++) blob(W / 2, H * (0.3 + i * 0.2), W * 0.7, a.accentColor, 0.25);
      for (let i = 0; i < 40; i++) blob(rng() * W, H * (0.25 + rng() * 0.5), 6 + rng() * 10, mixHex(a.accentColor, '#FFFFFF', 0.3), 0.6);
      break;
    case 'swirl':
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        const cx = rng() * W;
        const cy = H * (0.2 + rng() * 0.6);
        for (let k = 0; k < 40; k++) ctx.lineTo(cx + Math.cos(k * 0.35) * k * 2.4, cy + Math.sin(k * 0.35) * k * 2.4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    case 'leafy':
      for (let i = 0; i < 22; i++) {
        ctx.globalAlpha = 0.45 + rng() * 0.3;
        ctx.save();
        ctx.translate(rng() * W, H * (0.15 + rng() * 0.75));
        ctx.rotate(rng() * Math.PI);
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      break;
    case 'crystal':
    case 'stars': {
      // glowing vein network, like the violet egg on the sheet
      ctx.strokeStyle = a.pattern === 'stars' ? mixHex(a.accentColor, '#30323A', 0.35) : mixHex(a.accentColor, '#24405A', 0.25);
      ctx.lineCap = 'round';
      for (let i = 0; i < 18; i++) {
        let x = rng() * W;
        let y = rng() * H;
        ctx.lineWidth = 2 + rng() * 4;
        ctx.globalAlpha = 0.55 + rng() * 0.35;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 7; k++) {
          x += (rng() - 0.5) * 70;
          y += (rng() - 0.5) * 70;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (a.pattern === 'stars') for (let i = 0; i < 30; i++) blob(rng() * W, rng() * H, 3 + rng() * 5, '#FFF6D8', 0.9);
      break;
    }
  }
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = '#30323A';
  for (let i = 0; i < 600; i++) ctx.fillRect(rng() * W, rng() * H, 1.5, 1.5);
  ctx.globalAlpha = 1;
  const t = toTexture(c);
  cache.set(key, t);
  return t;
}

/** A soft round sprite for particles / glows. */
export function softDotTexture(): THREE.Texture {
  const k = 'softdot';
  const cached = cache.get(k);
  if (cached) return cached;
  const [c, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = toTexture(c, false);
  cache.set(k, t);
  return t;
}

export type EmoteIcon = 'heart' | 'note' | 'question' | 'exclaim' | 'zzz' | 'sparkle' | 'food';

/** Speech-bubble emote icons drawn with canvas paths (no external assets). */
export function emoteTexture(kind: EmoteIcon): THREE.Texture {
  const k = `emote:${kind}`;
  const cached = cache.get(k);
  if (cached) return cached;
  const [c, ctx] = canvas(128, 128);
  // bubble
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.strokeStyle = 'rgba(48,50,58,0.18)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 58, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(52, 98);
  ctx.lineTo(64, 120);
  ctx.lineTo(74, 98);
  ctx.fill();
  const col: Record<EmoteIcon, string> = { heart: '#E9707A', note: '#625A78', question: '#436653', exclaim: '#D9822B', zzz: '#7F8AA3', sparkle: '#E9B949', food: '#E9707A' };
  ctx.fillStyle = col[kind];
  ctx.strokeStyle = col[kind];
  ctx.font = '900 56px Nunito, "Arial Rounded MT Bold", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  switch (kind) {
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(64, 82);
      ctx.bezierCurveTo(20, 56, 34, 22, 64, 42);
      ctx.bezierCurveTo(94, 22, 108, 56, 64, 82);
      ctx.fill();
      break;
    case 'note':
      ctx.beginPath();
      ctx.ellipse(52, 74, 12, 9, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(60, 30, 7, 46);
      ctx.beginPath();
      ctx.moveTo(60, 30);
      ctx.quadraticCurveTo(84, 34, 86, 54);
      ctx.quadraticCurveTo(78, 42, 67, 42);
      ctx.fill();
      break;
    case 'question':
      ctx.fillText('?', 64, 62);
      break;
    case 'exclaim':
      ctx.fillText('!', 64, 62);
      break;
    case 'zzz':
      ctx.font = '900 34px Nunito, sans-serif';
      ctx.fillText('z', 46, 72);
      ctx.font = '900 44px Nunito, sans-serif';
      ctx.fillText('Z', 74, 46);
      break;
    case 'sparkle':
      for (const [x, y, s] of [[64, 56, 28], [90, 34, 12], [40, 80, 10]]) {
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.quadraticCurveTo(x, y, x + s, y);
        ctx.quadraticCurveTo(x, y, x, y + s);
        ctx.quadraticCurveTo(x, y, x - s, y);
        ctx.quadraticCurveTo(x, y, x, y - s);
        ctx.fill();
      }
      break;
    case 'food':
      ctx.beginPath();
      ctx.arc(54, 64, 16, 0, Math.PI * 2);
      ctx.arc(76, 62, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6FA77C';
      ctx.beginPath();
      ctx.ellipse(66, 40, 14, 6, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
  const t = toTexture(c);
  cache.set(k, t);
  return t;
}
