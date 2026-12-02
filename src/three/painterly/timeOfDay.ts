import * as THREE from 'three';

/**
 * Hour keys for the painted sky, from late morning to sunset (after Painted Valley's noon→sunset keys).
 * Every key carries its own hand-picked colour set; values between keys are blended.
 */
export interface HourKey {
  hour: number;
  skyTop: string;
  skyMid: string;
  horizon: string;
  sun: string;
  sunIntensity: number;
  /** sun elevation in degrees and azimuth (degrees around Y, 0 = +x) */
  elevation: number;
  azimuth: number;
  hemiSky: string;
  /** colour of shade — mixed, not just darkened (cool, slightly purple) */
  shade: string;
  fog: string;
  cloudLit: string;
  cloudShade: string;
  cloudUnder: string;
  mountainLit: string;
  mountainShade: string;
  haze: string;
  exposure: number;
}

export const HOUR_KEYS: HourKey[] = [
  { hour: 10, skyTop: '#5FA6E3', skyMid: '#A9D3F2', horizon: '#E7F1EE', sun: '#FFF6E4', sunIntensity: 2.6, elevation: 52, azimuth: 120, hemiSky: '#DDEBFF', shade: '#7D8FB8', fog: '#D9E8EC', cloudLit: '#FFFFFF', cloudShade: '#B9C9E2', cloudUnder: '#E8E2DA', mountainLit: '#9FB7C9', mountainShade: '#7C8FB5', haze: '#CFE2EE', exposure: 1.0 },
  { hour: 13, skyTop: '#4F9BE0', skyMid: '#9FCDF2', horizon: '#E9F2EC', sun: '#FFF3DC', sunIntensity: 2.8, elevation: 62, azimuth: 200, hemiSky: '#E2EEFF', shade: '#7B8DB6', fog: '#DCEAEA', cloudLit: '#FFFFFF', cloudShade: '#B6C6E0', cloudUnder: '#ECE3D6', mountainLit: '#A3BAC8', mountainShade: '#7A8CB2', haze: '#D2E4EC', exposure: 1.0 },
  { hour: 16, skyTop: '#5C97D8', skyMid: '#AFCFE8', horizon: '#F4EBD6', sun: '#FFE7BF', sunIntensity: 2.6, elevation: 34, azimuth: 235, hemiSky: '#E8E8F6', shade: '#7E86B2', fog: '#E6E6DA', cloudLit: '#FFF8EC', cloudShade: '#B4BCD8', cloudUnder: '#F2D6BC', mountainLit: '#B6B8C2', mountainShade: '#7F86AE', haze: '#E2E2DC', exposure: 1.02 },
  { hour: 18.4, skyTop: '#5A7FC4', skyMid: '#C3B9D9', horizon: '#FFD49A', sun: '#FFC27A', sunIntensity: 2.3, elevation: 12, azimuth: 255, hemiSky: '#F0DCD8', shade: '#7A6FA6', fog: '#F0D9C2', cloudLit: '#FFE2BC', cloudShade: '#A99BC4', cloudUnder: '#F4A982', mountainLit: '#C9A9A8', mountainShade: '#7C6E9F', haze: '#EFCFB8', exposure: 1.05 },
  { hour: 20.2, skyTop: '#3F4F94', skyMid: '#A27FAE', horizon: '#FF9E78', sun: '#FF8E5E', sunIntensity: 1.5, elevation: 3, azimuth: 265, hemiSky: '#C9B3CF', shade: '#5E5592', fog: '#D9A796', cloudLit: '#FFB591', cloudShade: '#8473A8', cloudUnder: '#E9795E', mountainLit: '#A77E92', mountainShade: '#5E5488', haze: '#D49E94', exposure: 1.1 },
];

export const HOUR_PRESETS = { morning: 10.5, noon: 13, afternoon: 16, golden: 18.4, sunset: 20 } as const;
export type HourPreset = keyof typeof HOUR_PRESETS | 'auto';

export interface SkyState {
  hour: number;
  sunDir: THREE.Vector3;
  sun: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  shade: THREE.Color;
  fog: THREE.Color;
  skyTop: THREE.Color;
  skyMid: THREE.Color;
  horizon: THREE.Color;
  cloudLit: THREE.Color;
  cloudShade: THREE.Color;
  cloudUnder: THREE.Color;
  mountainLit: THREE.Color;
  mountainShade: THREE.Color;
  haze: THREE.Color;
  exposure: number;
  /** bumps whenever the colours change enough to repaint cached art (mountain strip) */
  version: number;
}

function c(): THREE.Color {
  return new THREE.Color();
}

/** The single shared sky state everything reads each frame. */
export const sky: SkyState = {
  hour: 13, sunDir: new THREE.Vector3(), sun: c(), sunIntensity: 2.6, hemiSky: c(), shade: c(), fog: c(), skyTop: c(), skyMid: c(), horizon: c(),
  cloudLit: c(), cloudShade: c(), cloudUnder: c(), mountainLit: c(), mountainShade: c(), haze: c(), exposure: 1, version: 0,
};

const COLOR_KEYS = ['skyTop', 'skyMid', 'horizon', 'sun', 'hemiSky', 'shade', 'fog', 'cloudLit', 'cloudShade', 'cloudUnder', 'mountainLit', 'mountainShade', 'haze'] as const;
const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
let lastPaintedHour = -100;

/** Set the time of day (10 – 20.2). Cheap; call every frame if you like. */
export function setHour(h: number): void {
  const hour = Math.max(HOUR_KEYS[0].hour, Math.min(HOUR_KEYS[HOUR_KEYS.length - 1].hour, h));
  let i = 0;
  while (i < HOUR_KEYS.length - 2 && HOUR_KEYS[i + 1].hour < hour) i++;
  const a = HOUR_KEYS[i];
  const b = HOUR_KEYS[i + 1];
  const t = THREE.MathUtils.smoothstep(hour, a.hour, b.hour);
  for (const k of COLOR_KEYS) (sky[k] as THREE.Color).copy(tmpA.set(a[k])).lerp(tmpB.set(b[k]), t);
  sky.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);
  sky.exposure = THREE.MathUtils.lerp(a.exposure, b.exposure, t);
  const el = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(a.elevation, b.elevation, t));
  const az = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(a.azimuth, b.azimuth, t));
  sky.sunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
  sky.hour = hour;
  if (Math.abs(hour - lastPaintedHour) > 0.25) {
    lastPaintedHour = hour;
    sky.version++;
  }
}

setHour(13);

/** Auto mode: one in-game day (10:00 → 20:00) every ~16 real minutes, then it eases back to morning. */
export function autoHour(seconds: number): number {
  const period = 16 * 60;
  const p = (seconds % (period * 2)) / period; // 0..2
  const k = p < 1 ? p : 2 - p; // ping-pong so there's no hard jump
  return 10.5 + k * 9.3;
}
