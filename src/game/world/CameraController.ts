import * as THREE from 'three';
import { heightAt } from './WorldManager';

/** Opening cinematic: a slow glide along the stream, through flowers and roots, to the first nest. */
const OPENING_POINTS = [
  new THREE.Vector3(-5.6, 0.55, -9.4),
  new THREE.Vector3(-4.2, 0.42, -6.4),
  new THREE.Vector3(-1.5, 0.42, -5.6),
  new THREE.Vector3(-2.7, 0.55, -3.0),
  new THREE.Vector3(-1.6, 0.8, -2.1),
  new THREE.Vector3(-0.6, 0.95, -1.85),
];
const OPENING_LOOKS = [
  new THREE.Vector3(-4.6, 0.2, -4.5),
  new THREE.Vector3(-2.8, 0.2, -2.8),
  new THREE.Vector3(-2.2, 0.2, -2.2),
  new THREE.Vector3(-0.4, 0.35, -0.1),
  new THREE.Vector3(0, 0.4, 0),
  new THREE.Vector3(0, 0.36, 0),
];
const openingPath = new THREE.CatmullRomCurve3(OPENING_POINTS, false, 'centripetal');
const openingLook = new THREE.CatmullRomCurve3(OPENING_LOOKS, false, 'centripetal');
export const OPENING_DURATION = 13;

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function openingCamera(t: number, pos: THREE.Vector3, look: THREE.Vector3): void {
  const u = ease(Math.max(0, Math.min(1, t / OPENING_DURATION)));
  openingPath.getPoint(u, pos);
  openingLook.getPoint(u, look);
  const minY = heightAt(pos.x, pos.z) + 0.18;
  if (pos.y < minY) pos.y = minY;
}

/** Final camera pose of the opening glide — the hatch camera starts from here. */
export function openingEndYaw(): number {
  const p = OPENING_POINTS[OPENING_POINTS.length - 1];
  return Math.atan2(p.x, p.z);
}

/** Hatch focus camera: orbit the egg, pushing in for the cracks and pulling back to greet. */
export function hatchCameraYaw(t: number, baseYaw: number): number {
  return baseYaw + Math.sin(t * 0.18) * 0.3;
}

export function hatchCamera(t: number, egg: [number, number], baseYaw: number, pos: THREE.Vector3, look: THREE.Vector3, stage: { crack: number; emerge: number; greet: number; burst: number }): void {
  const gy = heightAt(egg[0], egg[1]);
  const dist = 2.5 - stage.crack * 0.75 + stage.burst * 0.3 + stage.emerge * 0.1 - stage.greet * 0.15;
  const yaw = hatchCameraYaw(t, baseYaw);
  const height = 0.75 - stage.crack * 0.15 + stage.emerge * 0.05;
  pos.set(egg[0] + Math.sin(yaw) * dist, gy + height, egg[1] + Math.cos(yaw) * dist);
  look.set(egg[0], gy + 0.32 + stage.emerge * 0.08, egg[1]);
}

/** Third-person follow camera with optional pan offset. */
export function followCamera(
  target: THREE.Vector3,
  yaw: number,
  pitch: number,
  distance: number,
  pos: THREE.Vector3,
  look: THREE.Vector3,
  panX = 0,
  panZ = 0,
): void {
  const tx = target.x + panX;
  const tz = target.z + panZ;
  const horiz = Math.cos(pitch) * distance;
  pos.set(tx - Math.sin(yaw) * horiz, target.y + Math.sin(pitch) * distance + 0.4, tz - Math.cos(yaw) * horiz);
  const minY = heightAt(pos.x, pos.z) + 0.4;
  if (pos.y < minY) pos.y = minY;
  look.set(tx, target.y + 0.45, tz);
}

/** Points sampled along the opening glide (used to keep foliage out of the camera's face). */
export function openingLanePoints(n = 40): [number, number][] {
  const out: [number, number][] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    openingPath.getPoint(i / n, v);
    out.push([v.x, v.z]);
  }
  return out;
}
