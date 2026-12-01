import * as THREE from 'three';
import { PatternStyle } from '../../types/creature';

const patternCache = new Map<string, THREE.CanvasTexture>();

export function getCreaturePatternTexture(
  pattern: PatternStyle,
  mainColor: string,
  secondaryColor: string,
  markingColor: string,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const key = `${pattern}|${mainColor}|${secondaryColor}|${markingColor}`;
  const existing = patternCache.get(key);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base coat
  if (pattern === 'gradient') {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, mainColor);
    grad.addColorStop(0.6, mainColor);
    grad.addColorStop(1, secondaryColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.fillStyle = mainColor;
    ctx.fillRect(0, 0, size, size);
  }

  // Soft belly highlight band near bottom UV
  ctx.fillStyle = secondaryColor;
  ctx.globalAlpha = pattern === 'gradient' ? 0.35 : 0.48;
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.8, size * 0.3, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = markingColor;

  if (pattern === 'spots') {
    const spots = [
      [0.2, 0.28, 18], [0.45, 0.22, 14], [0.76, 0.3, 20],
      [0.14, 0.56, 15], [0.36, 0.48, 22], [0.64, 0.52, 17],
      [0.86, 0.6, 14], [0.28, 0.76, 12], [0.72, 0.78, 15],
    ];
    for (const [u, v, r] of spots) {
      ctx.beginPath();
      ctx.arc(u * size, v * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'stripes') {
    ctx.globalAlpha = 0.78;
    for (let y = 32; y < size - 20; y += 44) {
      ctx.beginPath();
      ctx.roundRect(0, y, size, 16, 8);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'freckles') {
    const specks = [
      [0.22, 0.38, 5], [0.28, 0.43, 4], [0.25, 0.33, 4],
      [0.72, 0.37, 5], [0.78, 0.42, 4], [0.74, 0.32, 4],
      [0.42, 0.24, 5], [0.51, 0.2, 4], [0.58, 0.26, 5],
      [0.48, 0.46, 4], [0.34, 0.6, 5], [0.64, 0.58, 4],
    ];
    for (const [u, v, r] of specks) {
      ctx.beginPath();
      ctx.arc(u * size, v * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'patches') {
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(size * 0.24, size * 0.34, 42, 30, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size * 0.74, size * 0.48, 48, 34, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size * 0.48, size * 0.18, 30, 22, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;

  // Prevent unbounded cache growth
  if (patternCache.size > 40) {
    const firstKey = patternCache.keys().next().value;
    if (firstKey) {
      patternCache.get(firstKey)?.dispose();
      patternCache.delete(firstKey);
    }
  }

  patternCache.set(key, texture);
  return texture;
}
