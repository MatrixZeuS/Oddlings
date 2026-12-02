import * as THREE from 'three';
import { sky } from './timeOfDay';
import { createRng } from '../../utils/random';

/**
 * Paints the far landscape once into canvas strips (like a matte painting): faceted mountains with
 * lit/shade faces placed by the sun, rounded tree crowns on the lower slopes, haze and a cloud bank;
 * and rolling foothill ranks that sink further into haze with distance. Seamless around 360°.
 */
const MEADOW_LIT = new THREE.Color('#9CC46F');
const MEADOW_SHADE = new THREE.Color('#5E8A6A');

function css(c: THREE.Color, a = 1): string {
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
}
/** canvas colours are sRGB; THREE.Color values are linear in r186+, convert for drawing */
function srgb(c: THREE.Color): THREE.Color {
  return c.clone().convertLinearToSRGB();
}

function sunU(): number {
  const a = Math.atan2(sky.sunDir.x, sky.sunDir.z);
  return ((a / (Math.PI * 2)) % 1 + 1) % 1;
}

/** angular distance on the ring (0..0.5) */
function du(a: number, b: number): number {
  const d = Math.abs(a - b) % 1;
  return Math.min(d, 1 - d);
}

function periodic(rng: () => number, terms: number[], amps: number[]) {
  const ph = terms.map(() => rng() * Math.PI * 2);
  return (u: number) => terms.reduce((s, k, i) => s + Math.sin(u * Math.PI * 2 * k + ph[i]) * amps[i], 0);
}

export function paintMountainStrip(seed: number): HTMLCanvasElement {
  const W = 4096;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const rng = createRng(seed);
  const lit = srgb(sky.mountainLit);
  const shade = srgb(sky.mountainShade);
  const haze = srgb(sky.haze);
  const sU = sunU();
  const ridge = periodic(rng, [2, 3, 5, 8, 13, 21], [0.16, 0.12, 0.09, 0.06, 0.035, 0.02]);
  // ridge vertices
  const pts: [number, number][] = [];
  let x = 0;
  while (x < W) {
    const u = x / W;
    const yv = 0.5 + ridge(u); // 0..1 (up)
    pts.push([x, H * (1 - Math.max(0.18, Math.min(0.9, yv)))]);
    x += 34 + rng() * 70;
  }
  pts.push([W, pts[0][1]]);
  // base fill (shade) so gaps never show
  ctx.fillStyle = css(shade.clone().lerp(haze, 0.35));
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (const [px, py] of pts) ctx.lineTo(px, py + 6);
  ctx.lineTo(W, H);
  ctx.fill();
  // facets
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const peakLeft = y0 < y1;
    const qx = (x0 + x1) / 2 + (rng() - 0.5) * (x1 - x0) * 0.4;
    const qy = Math.max(y0, y1) + H * (0.12 + rng() * 0.2);
    // the face descends from the peak toward the other end; lit if that end lies toward the sun
    const uPeak = (peakLeft ? x0 : x1) / W;
    const uOther = (peakLeft ? x1 : x0) / W;
    const towardSun = du(uOther, sU) < du(uPeak, sU);
    const steep = Math.min(1, Math.abs(y1 - y0) / 80);
    const k = towardSun ? 0.85 + 0.15 * steep : 0.12 + 0.2 * (1 - steep);
    const face = shade.clone().lerp(lit, k);
    ctx.fillStyle = css(face);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(qx, qy);
    ctx.closePath();
    ctx.fill();
    // secondary facet underneath for a chiselled look
    ctx.fillStyle = css(face.clone().lerp(shade, 0.35 + rng() * 0.2));
    ctx.beginPath();
    ctx.moveTo(peakLeft ? x0 : x1, peakLeft ? y0 : y1);
    ctx.lineTo(qx, qy);
    ctx.lineTo(peakLeft ? x0 - (x1 - x0) * 0.3 : x1 + (x1 - x0) * 0.3, qy + H * 0.08);
    ctx.closePath();
    ctx.fill();
    // a light brush catch on sunlit ridges
    if (towardSun) {
      ctx.strokeStyle = css(lit.clone().lerp(new THREE.Color('#ffffff'), 0.35), 0.7);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + 1);
      ctx.lineTo(x1, y1 + 1);
      ctx.stroke();
    }
  }
  // rounded tree crowns on the lower slopes
  const treeLit = srgb(MEADOW_LIT.clone().lerp(sky.mountainLit, 0.45));
  const treeShade = srgb(MEADOW_SHADE.clone().lerp(sky.mountainShade, 0.5));
  for (let i = 0; i < 1400; i++) {
    const px = rng() * W;
    const band = H * (0.62 + rng() * 0.3);
    const r = 5 + rng() * 9;
    const toward = du(px / W, sU) < 0.25;
    ctx.fillStyle = css(treeShade.clone().lerp(treeLit, toward ? 0.6 + rng() * 0.3 : rng() * 0.3));
    ctx.beginPath();
    ctx.arc(px, band, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // atmospheric haze, strongest low down
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, css(haze, 0.32));
  g.addColorStop(0.55, css(haze, 0.45));
  g.addColorStop(1, css(haze, 0.85));
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  // a soft cloud bank resting along the foot
  for (let i = 0; i < 120; i++) {
    const px = rng() * W;
    const py = H * (0.8 + rng() * 0.12);
    const r = 30 + rng() * 60;
    const gr = ctx.createRadialGradient(px, py, 0, px, py, r);
    gr.addColorStop(0, css(srgb(sky.cloudLit).lerp(haze, 0.4), 0.5));
    gr.addColorStop(1, css(haze, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  }
  return c;
}

export function paintFoothillStrip(seed: number, depth: number): HTMLCanvasElement {
  const W = 4096;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const rng = createRng(seed);
  const haze = srgb(sky.haze);
  const hazeAmt = [0.62, 0.45, 0.3][depth] ?? 0.4;
  const lit = srgb(MEADOW_LIT.clone().lerp(sky.haze, hazeAmt));
  const shade = srgb(MEADOW_SHADE.clone().lerp(sky.shade, 0.35).lerp(sky.haze, hazeAmt));
  const sU = sunU();
  const hill = periodic(rng, [3, 5, 9, 14], [0.18, 0.12, 0.07, 0.03]);
  const top = (u: number) => H * (1 - (0.45 + hill(u)));
  // body
  for (let x = 0; x < W; x += 2) {
    const u = x / W;
    const y = top(u);
    const slope = top((x + 8) / W) - top((x - 8) / W);
    const towardSun = du(u, sU) < 0.25;
    const k = THREE.MathUtils.clamp(0.55 + (towardSun ? 0.3 : -0.25) + slope * 0.01, 0, 1);
    const col = shade.clone().lerp(lit, k);
    const g = ctx.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, css(col));
    g.addColorStop(1, css(col.clone().lerp(haze, 0.5)));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 2, H - y);
  }
  // tree crowns along the ridgeline and scattered copses
  for (let i = 0; i < 900; i++) {
    const px = rng() * W;
    const u = px / W;
    const onRidge = rng() < 0.65;
    const py = onRidge ? top(u) + 2 : top(u) + rng() * (H - top(u)) * 0.6;
    const r = (onRidge ? 6 : 4) + rng() * (8 - depth * 1.5);
    const towardSun = du(u, sU) < 0.25;
    const base = shade.clone().lerp(lit, towardSun ? 0.55 + rng() * 0.35 : rng() * 0.35).multiplyScalar(0.92);
    ctx.fillStyle = css(base);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(base.clone().lerp(lit, 0.45), 0.8);
    ctx.beginPath();
    ctx.arc(px - r * 0.25, py - r * 0.3, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}
