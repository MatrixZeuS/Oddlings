/** The signature hatching timeline. Every important egg (story, wild, offspring) uses it. */
export type HatchStageId = 'focus' | 'idle' | 'glow' | 'tremble' | 'crack' | 'light' | 'burst' | 'emerge' | 'greet' | 'reveal';

export interface HatchStage {
  id: HatchStageId;
  duration: number;
}

export const HATCH_STAGES: HatchStage[] = [
  { id: 'focus', duration: 1.6 },
  { id: 'idle', duration: 1.2 },
  { id: 'glow', duration: 1.8 },
  { id: 'tremble', duration: 2.2 },
  { id: 'crack', duration: 2.6 },
  { id: 'light', duration: 1.4 },
  { id: 'burst', duration: 0.7 },
  { id: 'emerge', duration: 2.4 },
  { id: 'greet', duration: 2.8 },
  { id: 'reveal', duration: Infinity },
];

export interface StageStarts {
  [k: string]: number;
}

export const STAGE_START: Record<HatchStageId, number> = (() => {
  const out = {} as Record<HatchStageId, number>;
  let t = 0;
  for (const s of HATCH_STAGES) {
    out[s.id] = t;
    t += s.duration;
  }
  return out;
})();

export function stageAt(t: number): { id: HatchStageId; local: number; progress: number } {
  for (const s of HATCH_STAGES) {
    const start = STAGE_START[s.id];
    if (t < start + s.duration) {
      const local = t - start;
      return { id: s.id, local, progress: s.duration === Infinity ? 0 : Math.max(0, Math.min(1, local / s.duration)) };
    }
  }
  return { id: 'reveal', local: 0, progress: 0 };
}

/** Normalised 0..1 helpers for visuals derived purely from the timeline. */
export function hatchVisuals(t: number) {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const s = STAGE_START;
  return {
    glow: clamp((t - s.glow) / 1.8) * 0.6 + clamp((t - s.crack) / 2.6) * 0.4,
    tremble: t < s.tremble ? 0 : t < s.burst ? clamp((t - s.tremble) / 1.2) * (0.5 + 0.5 * clamp((t - s.crack) / 4)) : 0,
    crack: clamp((t - s.crack) / 2.6),
    light: clamp((t - s.light) / 1.4),
    burst: clamp((t - s.burst) / 0.7),
    /** seconds since the shell burst */
    sinceBurst: Math.max(0, t - s.burst),
    emerge: clamp((t - s.emerge) / 2.4),
    greet: clamp((t - s.greet) / 2.8),
    opened: t >= s.burst,
  };
}
