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
  const grad = ctx.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, mixHex(a.baseColor, '#30323A', 0.08));
  grad.addColorStop(0.5, a.baseColor);
  grad.addColorStop(1, mixHex(a.baseColor, '#FFFFFF', 0.25));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const rng = createRng(a.crackSeed);
  ctx.fillStyle = a.accentColor;
  ctx.strokeStyle = a.accentColor;
  switch (a.pattern) {
    case 'speckles':
      for (let i = 0; i < 140; i++) {
        ctx.globalAlpha = 0.45 + rng() * 0.5;
        ctx.beginPath();
        ctx.ellipse(rng() * W, rng() * H, 2 + rng() * 7, 2 + rng() * 5, rng() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'bands':
      for (let i = 0; i < 4; i++) {
        ctx.globalAlpha = 0.65;
        const y = H * (0.25 + i * 0.16);
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y + Math.sin((x / W) * Math.PI * 6 + i) * 10);
        ctx.lineTo(W, y + 20);
        for (let x = W; x >= 0; x -= 16) ctx.lineTo(x, y + 20 + Math.sin((x / W) * Math.PI * 6 + i) * 10);
        ctx.fill();
      }
      break;
    case 'swirl':
      ctx.lineWidth = 12;
      for (let i = 0; i < 5; i++) {
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        const cx = rng() * W;
        const cy = H * (0.25 + rng() * 0.5);
        for (let k = 0; k < 40; k++) {
          const ang = k * 0.35;
          const r = k * 2.4;
          ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
        }
        ctx.stroke();
      }
      break;
    case 'leafy':
      for (let i = 0; i < 26; i++) {
        ctx.globalAlpha = 0.55 + rng() * 0.3;
        ctx.save();
        ctx.translate(rng() * W, H * (0.15 + rng() * 0.75));
        ctx.rotate(rng() * Math.PI);
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    case 'crystal':
      for (let i = 0; i < 40; i++) {
        ctx.globalAlpha = 0.35 + rng() * 0.45;
        const x = rng() * W;
        const y = rng() * H;
        const s = 10 + rng() * 26;
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.lineTo(x + s * 0.6, y);
        ctx.lineTo(x, y + s);
        ctx.lineTo(x - s * 0.6, y);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'stars':
      for (let i = 0; i < 40; i++) {
        ctx.globalAlpha = 0.6 + rng() * 0.4;
        const x = rng() * W;
        const y = rng() * H;
        const s = 5 + rng() * 9;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const rr = k % 2 ? s * 0.4 : s;
          const ang = (k / 10) * Math.PI * 2;
          ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
        }
        ctx.fill();
      }
      break;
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
