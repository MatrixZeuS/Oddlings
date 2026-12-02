import * as THREE from 'three';
import { heightAt } from './WorldManager';

/** Opening cinematic: a slow glide along the stream, through flowers and roots, to the first nest. */
const OPENING_POINTS = [
  new THREE.Vector3(-3.4, 0.55, -6.2),
  new THREE.Vector3(-2.6, 0.44, -4.4),
  new THREE.Vector3(-1.2, 0.44, -3.7),
  new THREE.Vector3(-1.9, 0.58, -2.2),
  new THREE.Vector3(-1.3, 0.82, -1.65),
  new THREE.Vector3(-0.6, 1.0, -1.85),
];
const OPENING_LOOKS = [
  new THREE.Vector3(-2.8, 0.25, -2.9),
  new THREE.Vector3(-1.8, 0.25, -1.8),
  new THREE.Vector3(-1.4, 0.25, -1.4),
  new THREE.Vector3(-0.3, 0.38, -0.1),
  new THREE.Vector3(0, 0.42, 0),
  new THREE.Vector3(0, 0.45, 0),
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
  const dist = 2.85 - stage.crack * 0.75 + stage.burst * 0.3 + stage.emerge * 0.15 - stage.greet * 0.15;
  const yaw = hatchCameraYaw(t, baseYaw);
  const height = 0.88 - stage.crack * 0.14 + stage.emerge * 0.12;
  pos.set(egg[0] + Math.sin(yaw) * dist, gy + height, egg[1] + Math.cos(yaw) * dist);
  look.set(egg[0], gy + 0.42 + stage.emerge * 0.12, egg[1]);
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
  pos.set(tx - Math.sin(yaw) * horiz, target.y + Math.sin(pitch) * distance + 0.55, tz - Math.cos(yaw) * horiz);
  const minY = heightAt(pos.x, pos.z) + 0.45;
  if (pos.y < minY) pos.y = minY;
  look.set(tx, target.y + 0.65, tz);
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
