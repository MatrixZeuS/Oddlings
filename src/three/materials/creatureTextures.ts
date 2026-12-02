import * as THREE from 'three';
import type { Genome } from '../../types/genetics';
import { createRng } from '../../utils/random';
import { mixHex } from '../../utils/color';

/**
 * Painted coat textures for the v2 creature model (art direction from the Oddlings character sheets):
 * coloured back fading into a soft cream belly / face mask, with genome patterns painted on top.
 * UVs follow THREE.SphereGeometry: u wraps (u = 0.25 faces +z), v = 1 at the top.
 */
const cache = new Map<string, { map: THREE.Texture; emissive: THREE.Texture | null }>();
let bumpTex: THREE.Texture | null = null;
const W = 512;
const H = 256;
const FRONT = 0.25;
const BACK = 0.75;

/** Push a pastel a little toward full saturation so coats read clearly under bright light. */
function saturate(hex: string, amt: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, Math.min(1, hsl.s + amt), Math.max(0, hsl.l - amt * 0.35));
  return '#' + c.getHexString();
}

function cream(g: Genome): string {
  return mixHex(g.secondaryColor, '#F7EEE2', 0.55);
}

function softEllipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string, feather = 0.35): void {
  for (const dx of [0, W, -W]) {
    ctx.save();
    ctx.translate(cx + dx, cy);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1 - feather, color);
    g.addColorStop(1, color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function hex8(c: string): string {
  return c.length === 7 ? c : c.slice(0, 7);
}

function paintPattern(g: Genome, ctx: CanvasRenderingContext2D, ectx: CanvasRenderingContext2D, part: 'body' | 'head'): boolean {
  const rng = createRng(parseInt(g.mainColor.slice(1), 16) ^ (part === 'head' ? 99 : 7));
  const accent = mixHex(g.secondaryColor, g.mainColor, 0.35);
  let glow = false;
  const Y = (v: number) => H * (1 - v);
  switch (g.pattern) {
    case 'spots':
      if (part === 'body')
        for (let i = 0; i < 12; i++) softEllipse(ctx, W * (BACK + (rng() - 0.5) * 0.45), Y(0.45 + rng() * 0.45), 10 + rng() * 12, 8 + rng() * 9, hex8(mixHex(accent, '#FFFFFF', 0.15)), 0.25);
      break;
    case 'stripes':
      if (part === 'body')
        for (let i = 0; i < 4; i++) softEllipse(ctx, W * BACK, Y(0.55 + i * 0.11), W * 0.2, 7, hex8(mixHex(g.mainColor, '#30323A', 0.22)), 0.5);
      if (part === 'head') softEllipse(ctx, W * BACK, Y(0.85), W * 0.18, 12, hex8(mixHex(g.mainColor, '#30323A', 0.2)), 0.5);
      break;
    case 'freckles':
      if (part === 'head')
        for (const side of [-1, 1]) for (let i = 0; i < 5; i++) softEllipse(ctx, W * (FRONT + side * (0.085 + rng() * 0.03)), Y(0.36 + rng() * 0.06), 3, 3, '#B07A62', 0.4);
      break;
    case 'glowmarks':
      glow = true;
      for (const [u, v, s] of part === 'head' ? [[BACK, 0.8, 1.2], [FRONT, 0.86, 0.8]] : [[BACK, 0.75, 1.3], [BACK - 0.12, 0.6, 1], [BACK + 0.12, 0.6, 1], [BACK, 0.45, 0.8]]) {
        softEllipse(ctx, W * u, Y(v), 12 * s, 9 * s, '#E9DEFF', 0.3);
        softEllipse(ectx, W * u, Y(v), 12 * s, 9 * s, '#FFFFFF', 0.3);
      }
      break;
    case 'botanical':
      if (part === 'body') {
        ctx.strokeStyle = mixHex(g.secondaryColor, '#4C8F5A', 0.6);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (const off of [-0.1, 0.1]) {
          ctx.beginPath();
          for (let k = 0; k <= 10; k++) ctx.lineTo(W * (BACK + off + Math.sin(k) * 0.02), Y(0.3 + k * 0.06));
          ctx.stroke();
          for (let k = 1; k < 9; k += 2) softEllipse(ctx, W * (BACK + off + (k % 4 === 1 ? 0.025 : -0.025)), Y(0.3 + k * 0.06), 9, 5, hex8(mixHex(g.secondaryColor, '#6FA77C', 0.6)), 0.2);
        }
      }
      break;
    case 'crystalline':
      for (let i = 0; i < (part === 'body' ? 18 : 6); i++) {
        const x = W * (BACK + (rng() - 0.5) * 0.5);
        const y = Y(0.5 + rng() * 0.45);
        const s = 8 + rng() * 12;
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = rng() < 0.5 ? mixHex(g.secondaryColor, '#FFFFFF', 0.5) : mixHex(g.mainColor, '#24405A', 0.2);
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.lineTo(x + s * 0.6, y + s * 0.3);
        ctx.lineTo(x - s * 0.6, y + s * 0.3);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      break;
    case 'sunburst':
      glow = true;
      if (part === 'body')
        for (let i = 0; i < 7; i++) {
          const x = W * (BACK - 0.18 + i * 0.06);
          ctx.fillStyle = mixHex(g.secondaryColor, '#F0C75E', 0.6);
          ctx.beginPath();
          ctx.moveTo(x - 9, 0);
          ctx.lineTo(x + 9, 0);
          ctx.lineTo(x, Y(0.55));
          ctx.fill();
          ectx.fillStyle = '#5a3a00';
          ectx.beginPath();
          ectx.moveTo(x - 9, 0);
          ectx.lineTo(x + 9, 0);
          ectx.lineTo(x, Y(0.55));
          ectx.fill();
        }
      break;
    case 'starfreckles':
      glow = true;
      for (let i = 0; i < (part === 'body' ? 18 : 8); i++) {
        const x = W * rng();
        const y = Y(0.35 + rng() * 0.6);
        const s = 3 + rng() * 5;
        for (const [c, col] of [[ctx, '#FFF6D8'], [ectx, '#FFFFFF']] as [CanvasRenderingContext2D, string][]) {
          c.fillStyle = col;
          c.beginPath();
          for (let k = 0; k < 10; k++) {
            const rr = k % 2 ? s * 0.4 : s;
            const a = (k / 10) * Math.PI * 2;
            c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
          }
          c.fill();
        }
      }
      break;
    case 'dusk_runes': {
      glow = true;
      const runeCol = hex8(mixHex(g.secondaryColor, '#D7B8FF', 0.55));
      const drawCrescent = (cx2: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) => {
        cx2.fillStyle = col;
        cx2.beginPath();
        cx2.arc(x, y, r, 0, Math.PI * 2);
        cx2.fill();
        cx2.globalCompositeOperation = 'destination-out';
        cx2.beginPath();
        cx2.arc(x + r * 0.42, y - r * 0.22, r * 0.85, 0, Math.PI * 2);
        cx2.fill();
        cx2.globalCompositeOperation = 'source-over';
      };
      if (part === 'head') {
        // crescent moon mark on forehead
        for (const [cx2, col] of [[ctx, runeCol], [ectx, '#C89EFF']] as [CanvasRenderingContext2D, string][]) {
          cx2.save();
          cx2.fillStyle = col;
          cx2.beginPath();
          cx2.arc(W * FRONT, Y(0.76), 11, 0.35 * Math.PI, 1.65 * Math.PI, false);
          cx2.arc(W * FRONT + 5, Y(0.76), 8.5, 1.55 * Math.PI, 0.45 * Math.PI, true);
          cx2.closePath();
          cx2.fill();
          cx2.restore();
        }
      } else {
        for (const [u, v, r] of [[BACK, 0.74, 15], [BACK - 0.13, 0.58, 9], [BACK + 0.13, 0.58, 9]]) {
          softEllipse(ctx, W * u, Y(v), r * 1.1, r * 0.9, runeCol, 0.45);
          softEllipse(ectx, W * u, Y(v), r * 0.85, r * 0.75, '#B688FF', 0.4);
          void drawCrescent;
        }
        ctx.strokeStyle = runeCol;
        ctx.lineWidth = 3;
        ectx.strokeStyle = '#D7B8FF';
        ectx.lineWidth = 3;
        for (const cx2 of [ctx, ectx]) {
          cx2.beginPath();
          cx2.moveTo(W * BACK, Y(0.84));
          cx2.lineTo(W * BACK + 12, Y(0.74));
          cx2.lineTo(W * BACK, Y(0.62));
          cx2.lineTo(W * BACK - 12, Y(0.74));
          cx2.closePath();
          cx2.stroke();
        }
      }
      break;
    }
    case 'cloud_swirl': {
      const swirlCol = hex8(mixHex(g.secondaryColor, '#FFFFFF', 0.65));
      const skyCol = hex8(mixHex(g.mainColor, '#8FBFE8', 0.45));
      if (part === 'head') {
        softEllipse(ctx, W * BACK, Y(0.82), 36, 16, swirlCol, 0.55);
        softEllipse(ctx, W * (BACK - 0.11), Y(0.72), 20, 11, skyCol, 0.55);
        softEllipse(ctx, W * (BACK + 0.11), Y(0.72), 20, 11, skyCol, 0.55);
      } else {
        for (const [u, v, rx, ry, col] of [
          [BACK, 0.76, 44, 15, swirlCol],
          [BACK - 0.14, 0.62, 26, 12, skyCol],
          [BACK + 0.14, 0.62, 26, 12, skyCol],
          [BACK, 0.48, 32, 11, swirlCol],
        ] as [number, number, number, number, string][]) {
          softEllipse(ctx, W * u, Y(v), rx, ry, col, 0.5);
        }
      }
      break;
    }
    default:
      break;
  }
  return glow;
}

export function coatTexture(g: Genome, part: 'body' | 'head'): { map: THREE.Texture; emissive: THREE.Texture | null } {
  const key = `${part}:${g.mainColor}:${g.secondaryColor}:${g.pattern}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const ec = document.createElement('canvas');
  ec.width = W;
  ec.height = H;
  const ectx = ec.getContext('2d')!;
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, W, H);
  // back colour with a slightly deeper crown and a soft rim of light
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  const rich = saturate(g.mainColor, 0.18);
  grad.addColorStop(0, mixHex(rich, '#30323A', 0.14));
  grad.addColorStop(0.6, rich);
  grad.addColorStop(1, mixHex(rich, cream(g), 0.3));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // painterly variation
  const rng = createRng(parseInt(g.secondaryColor.slice(1), 16));
  for (let i = 0; i < 40; i++) softEllipse(ctx, rng() * W, rng() * H, 20 + rng() * 40, 10 + rng() * 20, hex8(mixHex(g.mainColor, rng() < 0.5 ? '#FFFFFF' : '#30323A', 0.035)), 0.9);
  const cr = cream(g);
  if (part === 'head') {
    // the signature cream face mask
    softEllipse(ctx, W * FRONT, H * 0.64, W * 0.15, H * 0.36, cr, 0.45);
    softEllipse(ctx, W * FRONT, H * 0.75, W * 0.11, H * 0.25, hex8(mixHex(cr, '#FFFFFF', 0.25)), 0.5);
    // a little blush on the cheeks
    for (const side of [-1, 1]) softEllipse(ctx, W * (FRONT + side * 0.11), H * 0.66, 18, 10, '#F2A7A7', 0.7);
  } else {
    // belly
    softEllipse(ctx, W * FRONT, H * 0.8, W * 0.16, H * 0.38, cr, 0.45);
  }
  const glow =
    paintPattern(g, ctx, ectx, part) ||
    g.special.includes('glow') ||
    g.special.includes('shadow_veil') ||
    g.special.includes('sky_aura');
  if (g.special.includes('glow') && g.pattern !== 'glowmarks') {
    for (let i = 0; i < 6; i++) softEllipse(ectx, W * (BACK + (rng() - 0.5) * 0.4), H * (0.2 + rng() * 0.4), 8, 8, '#5a4a7a', 0.4);
  }
  if (g.special.includes('shadow_veil')) {
    for (let i = 0; i < 5; i++) softEllipse(ectx, W * (BACK + (rng() - 0.5) * 0.35), H * (0.25 + rng() * 0.4), 9, 7, '#7A54C8', 0.45);
  }
  if (g.special.includes('sky_aura')) {
    for (let i = 0; i < 5; i++) softEllipse(ectx, W * (BACK + (rng() - 0.5) * 0.35), H * (0.25 + rng() * 0.4), 10, 7, '#72B8EA', 0.45);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  let emissive: THREE.Texture | null = null;
  if (glow) {
    emissive = new THREE.CanvasTexture(ec);
    emissive.colorSpace = THREE.SRGBColorSpace;
  }
  const out = { map, emissive };
  cache.set(key, out);
  return out;
}

/** Subtle directional fur / velvet micro-relief bump texture shared across sculpted Oddlings. */
export function coatBumpMap(): THREE.Texture {
  if (bumpTex) return bumpTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, c.width, c.height);
  const rng = createRng(91247);
  ctx.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = rng() * c.width;
    const y = rng() * c.height;
    const len = 4 + rng() * 7;
    const shade = rng() < 0.5 ? 'rgba(218,218,218,0.22)' : 'rgba(54,54,54,0.22)';
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 2.2, y + len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  bumpTex = tex;
  return tex;
}

