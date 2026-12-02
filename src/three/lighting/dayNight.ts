export type TimePresetId = 'dawn' | 'day' | 'sunset' | 'night';

export interface DayNightState {
  timeOfDay: number;
  preset: TimePresetId;
  label: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  ambientIntensity: number;
  sunDir: [number, number, number];
  /** 0 during full daylight, 1 at deep cozy night (drives firefly/lantern/crystal radiance) */
  nightFactor: number;
}

interface Keyframe {
  t: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  ambientIntensity: number;
  nightFactor: number;
}

export const TIME_PRESETS: Record<TimePresetId, { timeOfDay: number; label: string }> = {
  dawn: { timeOfDay: 0.16, label: 'Dawn' },
  day: { timeOfDay: 0.32, label: 'Day' },
  sunset: { timeOfDay: 0.72, label: 'Sunset' },
  night: { timeOfDay: 0.92, label: 'Night' },
};

const KEYFRAMES: Keyframe[] = [
  {
    t: 0.0,
    skyTop: '#314468',
    skyMid: '#566E96',
    skyHorizon: '#8EA2BF',
    fogColor: '#677C9E',
    hemiSky: '#98B4DC',
    hemiGround: '#5F7768',
    hemiIntensity: 1.05,
    sunColor: '#C5DCFF',
    sunIntensity: 1.25,
    ambientIntensity: 0.28,
    nightFactor: 0.85,
  },
  {
    t: 0.16, // Dawn
    skyTop: '#8FAFD8',
    skyMid: '#DFCFE4',
    skyHorizon: '#F9D6C3',
    fogColor: '#EADCCF',
    hemiSky: '#F7E7EC',
    hemiGround: '#8EA87B',
    hemiIntensity: 1.18,
    sunColor: '#FFD6B4',
    sunIntensity: 1.95,
    ambientIntensity: 0.22,
    nightFactor: 0.18,
  },
  {
    t: 0.32, // Morning / Meadow Day (matches original baseline exactly!)
    skyTop: '#8EC0E6',
    skyMid: '#CFE4EE',
    skyHorizon: '#F7EEDC',
    fogColor: '#E3ECDF',
    hemiSky: '#E4F1FF',
    hemiGround: '#8FAE7E',
    hemiIntensity: 1.25,
    sunColor: '#FFF0D6',
    sunIntensity: 2.4,
    ambientIntensity: 0.18,
    nightFactor: 0.0,
  },
  {
    t: 0.54, // Bright Afternoon
    skyTop: '#7FBBE6',
    skyMid: '#C7E2EE',
    skyHorizon: '#F7EFD6',
    fogColor: '#E2EEDC',
    hemiSky: '#EAF4FF',
    hemiGround: '#91B17E',
    hemiIntensity: 1.28,
    sunColor: '#FFF2CE',
    sunIntensity: 2.45,
    ambientIntensity: 0.18,
    nightFactor: 0.0,
  },
  {
    t: 0.72, // Golden Sunset
    skyTop: '#737AA8',
    skyMid: '#D8A3A2',
    skyHorizon: '#FAD0A2',
    fogColor: '#E8CDBE',
    hemiSky: '#FCE0D0',
    hemiGround: '#828E6C',
    hemiIntensity: 1.15,
    sunColor: '#FFC48C',
    sunIntensity: 2.1,
    ambientIntensity: 0.22,
    nightFactor: 0.25,
  },
  {
    t: 0.90, // Cozy Night
    skyTop: '#293C5E',
    skyMid: '#4B648D',
    skyHorizon: '#7A92B4',
    fogColor: '#5B7094',
    hemiSky: '#98B4DC',
    hemiGround: '#5A7464',
    hemiIntensity: 1.0,
    sunColor: '#C5DCFF',
    sunIntensity: 1.25,
    ambientIntensity: 0.3,
    nightFactor: 0.95,
  },
];

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHexRgb(a);
  const [br, bg, bb] = parseHexRgb(b);
  const r = Math.round(lerpNum(ar, br, t));
  const g = Math.round(lerpNum(ag, bg, t));
  const bl = Math.round(lerpNum(ab, bb, t));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

export function normalizeTimeOfDay(t: number): number {
  if (!Number.isFinite(t)) return 0.32;
  const mod = t % 1;
  return mod < 0 ? mod + 1 : mod;
}

export function presetForTime(t: number): TimePresetId {
  const u = normalizeTimeOfDay(t);
  if (u >= 0.1 && u < 0.24) return 'dawn';
  if (u >= 0.24 && u < 0.64) return 'day';
  if (u >= 0.64 && u < 0.82) return 'sunset';
  return 'night';
}

export function nextTimePreset(current: number): { id: TimePresetId; timeOfDay: number; label: string } {
  const order: TimePresetId[] = ['dawn', 'day', 'sunset', 'night'];
  const cur = presetForTime(current);
  const next = order[(order.indexOf(cur) + 1) % order.length];
  return { id: next, ...TIME_PRESETS[next] };
}

export function evaluateDayNight(rawTimeOfDay: number): DayNightState {
  const t = normalizeTimeOfDay(rawTimeOfDay);
  const all = [...KEYFRAMES, { ...KEYFRAMES[0], t: 1.0 }];
  let a = all[0];
  let b = all[1];
  for (let i = 0; i < all.length - 1; i++) {
    if (t >= all[i].t && t <= all[i + 1].t) {
      a = all[i];
      b = all[i + 1];
      break;
    }
  }
  const span = Math.max(1e-5, b.t - a.t);
  const k = Math.max(0, Math.min(1, (t - a.t) / span));
  const smooth = k * k * (3 - 2 * k);

  // Sun / moon directional vector across the sky arc
  const az = t * Math.PI * 2 - Math.PI * 0.15;
  const elev = 0.42 + 0.4 * Math.sin(t * Math.PI * 2);
  const sx = -Math.cos(az) * Math.sqrt(Math.max(0.05, 1 - elev * elev));
  const sz = -Math.sin(az) * Math.sqrt(Math.max(0.05, 1 - elev * elev)) * 0.65 - 0.2;
  const len = Math.hypot(sx, elev, sz) || 1;

  const preset = presetForTime(t);
  return {
    timeOfDay: t,
    preset,
    label: TIME_PRESETS[preset].label,
    skyTop: lerpHex(a.skyTop, b.skyTop, smooth),
    skyMid: lerpHex(a.skyMid, b.skyMid, smooth),
    skyHorizon: lerpHex(a.skyHorizon, b.skyHorizon, smooth),
    fogColor: lerpHex(a.fogColor, b.fogColor, smooth),
    hemiSky: lerpHex(a.hemiSky, b.hemiSky, smooth),
    hemiGround: lerpHex(a.hemiGround, b.hemiGround, smooth),
    hemiIntensity: lerpNum(a.hemiIntensity, b.hemiIntensity, smooth),
    sunColor: lerpHex(a.sunColor, b.sunColor, smooth),
    sunIntensity: lerpNum(a.sunIntensity, b.sunIntensity, smooth),
    ambientIntensity: lerpNum(a.ambientIntensity, b.ambientIntensity, smooth),
    sunDir: [sx / len, elev / len, sz / len],
    nightFactor: lerpNum(a.nightFactor, b.nightFactor, smooth),
  };
}
