import { runtime } from '../core/Runtime';
import { getSave, getUI, updateUI } from '../core/GameState';
import { performInteract } from './InteractionSystem';

const keys = new Set<string>();

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}

function recompute(): void {
  const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const r = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  runtime.input.keyZ = f;
  runtime.input.keyX = r;
  runtime.input.run = keys.has('ShiftLeft') || keys.has('ShiftRight');
}

/** Keyboard input. Ignores keys while typing in UI fields. Returns an unsubscribe function. */
export function attachKeyboard(handlers: { onEscape: () => void; onRotateItem: () => void; onTogglePaint?: () => void }): () => void {
export function attachKeyboard(handlers: {
  onEscape: () => void;
  onRotateItem: () => void;
  onPause?: () => void;
  onMute?: () => void;
}): () => void {
  const down = (e: KeyboardEvent) => {
    if (isTyping(e)) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
      keys.add(e.code);
      recompute();
      if (e.code.startsWith('Arrow')) e.preventDefault();
    }
    if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
      const ui = getUI();
      if (!ui.paused && ui.mode === 'explore' && !runtime.panelOpen && !ui.dialog && !ui.careTarget) {
        e.preventDefault();
        performInteract();
      }
    }
    if (e.code === 'Escape') handlers.onEscape();
    if (e.code === 'KeyR') handlers.onRotateItem();
    if (e.code === 'KeyQ') runtime.camera.yaw += 0.25;
    if (e.code === 'KeyP' && !e.repeat) handlers.onTogglePaint?.();
    if (e.code === 'Escape' && !e.repeat) handlers.onEscape();
    if (e.code === 'KeyP' && !e.repeat) handlers.onPause?.();
    if (e.code === 'KeyM' && !e.repeat) handlers.onMute?.();
    if (e.code === 'KeyR' && !getUI().paused) handlers.onRotateItem();
    if (e.code === 'KeyQ' && !getUI().paused) runtime.camera.yaw += 0.25;
  };
  const up = (e: KeyboardEvent) => {
    keys.delete(e.code);
    recompute();
  };
  const blur = () => {
    keys.clear();
    recompute();
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
  };
}

/** Converts raw input axes into a world-space move vector relative to the camera yaw. */
export function cameraRelativeMove(): [number, number] {
  if (getUI().paused) return [0, 0];
  const i = runtime.input;
  const f = i.keyZ + i.joyZ;
  const r = i.keyX + i.joyX;
  const mag = Math.min(1, Math.hypot(f, r));
  if (mag < 0.05) return [0, 0];
  const scale = mag / Math.max(1e-5, Math.hypot(f, r));
  const yaw = runtime.camera.yaw;
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = -Math.cos(yaw);
  const rz = Math.sin(yaw);
  return [(fx * f + rx * r) * scale, (fz * f + rz * r) * scale];
}

export function resetCameraView(): void {
  runtime.camera.panX = 0;
  runtime.camera.panZ = 0;
  runtime.camera.distance = 6.5;
  runtime.camera.pitch = 0.42;
}

/** Pointer (mouse/touch) camera controls: drag to orbit, right/shift-drag to pan, wheel / pinch to zoom. */
export function attachCameraPointer(el: HTMLElement): () => void {
  const pointers = new Map<number, { x: number; y: number; button: number; shift: boolean }>();
  let pinchDist = 0;
  let moved = 0;
  const down = (e: PointerEvent) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button, shift: e.shiftKey });
    moved = 0;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const move = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    const ui = getUI();
    if (ui.paused || (ui.mode !== 'explore' && ui.mode !== 'placing' && ui.mode !== 'photo')) return;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) runtime.camera.distance = Math.max(2.6, Math.min(14, runtime.camera.distance * (pinchDist / d)));
      pinchDist = d;
      return;
    }
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 4) return;
    runtime.camera.dragging = true;
    const isPan = p.button === 2 || p.shift;
    if (isPan && (getSave().mode === 'cozy' || ui.mode === 'photo')) {
      const yaw = runtime.camera.yaw;
      const scale = 0.012;
      const rx = -Math.cos(yaw);
      const rz = Math.sin(yaw);
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      runtime.camera.panX = Math.max(-7, Math.min(7, runtime.camera.panX + (rx * -dx + fx * dy) * scale));
      runtime.camera.panZ = Math.max(-7, Math.min(7, runtime.camera.panZ + (rz * -dx + fz * dy) * scale));
      return;
    }
    const inv = getSave().settings.invertCamera ? -1 : 1;
    runtime.camera.yaw -= dx * 0.0065 * inv;
    runtime.camera.pitch = Math.max(0.12, Math.min(1.2, runtime.camera.pitch + dy * 0.004 * inv));
  };
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchDist = 0;
    window.setTimeout(() => (runtime.camera.dragging = false), 0);
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    runtime.camera.distance = Math.max(2.6, Math.min(14, runtime.camera.distance * (1 + Math.sign(e.deltaY) * 0.08)));
  };
  const contextMenu = (e: MouseEvent) => {
    if (getSave().mode === 'cozy' || getUI().mode === 'photo') e.preventDefault();
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('contextmenu', contextMenu);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  el.addEventListener('wheel', wheel, { passive: false });
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('contextmenu', contextMenu);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    el.removeEventListener('wheel', wheel);
  };
}

export function clearCareIfFar(): void {
  if (getUI().careTarget) updateUI({ careTarget: null });
}
