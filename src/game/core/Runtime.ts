import type { BehaviorState } from '../../types/creature';

/** Per-frame mutable state of a creature in the world. Never stored in React state. */
export interface Agent {
  id: string;
  x: number;
  z: number;
  y: number;
  heading: number;
  speed: number;
  moving: boolean;
  state: BehaviorState;
  stateTime: number;
  nextDecision: number;
  target: [number, number] | null;
  /** object the agent is busy with (habitat uid, creature id, poi id) */
  focus: string | null;
  lookAt: [number, number] | null;
  emote: Emote | null;
  emoteUntil: number;
  /** procedural animation phase accumulators */
  walkPhase: number;
  blinkTimer: number;
  jump: number;
  stuckTime: number;
  /** offset to keep companions from moving identically */
  wobble: number;
  scale: number;
  visible: boolean;
}

export type Emote = 'heart' | 'note' | 'question' | 'exclaim' | 'zzz' | 'sparkle' | 'food';

export interface InputState {
  /** raw keyboard axes */
  keyX: number;
  keyZ: number;
  /** virtual joystick axes (-1..1) */
  joyX: number;
  joyZ: number;
  run: boolean;
  clickTarget: [number, number] | null;
}

export interface CameraState {
  yaw: number;
  pitch: number;
  distance: number;
  panX: number;
  panZ: number;
  /** pointer is currently dragging the camera */
  dragging: boolean;
}

export const runtime = {
  agents: new Map<string, Agent>(),
  input: { keyX: 0, keyZ: 0, joyX: 0, joyZ: 0, run: false, clickTarget: null } as InputState,
  camera: { yaw: Math.PI, pitch: 0.42, distance: 6.5, panX: 0, panZ: 0, dragging: false } as CameraState,
  time: 0,
  /** true while the tab is hidden; simulation slows down */
  paused: false,
  /** set while a UI panel is open (movement is disabled) */
  panelOpen: false,
  /** world position of the placement ghost */
  placementPoint: null as [number, number] | null,
  /** gates currently animating open: gateId -> 0..1 openness */
  gateOpen: new Map<string, number>(),
  /** low-end device / reduced quality */
  lowQuality: false,
  /** egg hatch timeline time (s) */
  hatchTime: 0,
  /** direction (from the egg) the hatch camera looks from */
  hatchYaw: 0,
  /** current guide sparkle target */
  guide: null as [number, number] | null,
  /** registered by CameraRig for crisp WebGL PNG photo capture */
  photoCapture: null as ((opts?: { frame?: string; caption?: string; title?: string }) => Promise<Blob | null>) | null,
};

export function makeAgent(id: string, x: number, z: number): Agent {
  return {
    id, x, z, y: 0, heading: Math.random() * Math.PI * 2, speed: 0, moving: false,
    state: 'idle', stateTime: 0, nextDecision: 1 + Math.random() * 2, target: null, focus: null, lookAt: null,
    emote: null, emoteUntil: 0, walkPhase: Math.random() * 10, blinkTimer: 2 + Math.random() * 3, jump: 0, stuckTime: 0,
    wobble: Math.random() * 1000, scale: 1, visible: true,
  };
}

export function setEmote(a: Agent, e: Emote, seconds = 2.2): void {
  a.emote = e;
  a.emoteUntil = runtime.time + seconds;
}
