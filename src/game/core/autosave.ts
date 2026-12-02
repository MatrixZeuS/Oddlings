import { getSave, getUI } from './GameState';
import { saveService } from '../../services/saveService';
import { runtime } from './Runtime';
import { computeHabitatHappiness } from '../cozy/CozySimulation';

let timer: number | null = null;
let lastSavedAt = 0;
let listeners = new Set<(t: number) => void>();

/** Copy live world positions from the runtime into the save before writing. */
function snapshotRuntime(): void {
  const save = getSave();
  for (const [id, a] of runtime.agents) {
    const c = save.creatures[id];
    if (c) c.position = [Math.round(a.x * 100) / 100, Math.round(a.z * 100) / 100];
  }
  const leader = save.leaderId ? runtime.agents.get(save.leaderId) : null;
  if (leader) {
    save.world.player = [leader.x, leader.z];
    save.world.heading = leader.heading;
  }
  if (save.mode === 'cozy' && save.sanctuary) {
    save.sanctuary.lastSimulatedAt = Date.now();
    save.sanctuary.habitatHappiness = computeHabitatHappiness(save.habitat.objects, save.sanctuary.environment);
  }
}

export function saveNow(): boolean {
  if (getUI().mode === 'title') return false;
  snapshotRuntime();
  const ok = saveService.write(getSave());
  lastSavedAt = Date.now();
  for (const l of listeners) l(lastSavedAt);
  return ok;
}

/** Debounced save. `important` saves almost immediately. */
export function requestSave(important = false): void {
  if (timer) window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    timer = null;
    saveNow();
  }, important ? 120 : 1500);
}

export function onSaved(l: (t: number) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function getLastSavedAt(): number {
  return lastSavedAt;
}

export function resetAutosaveListeners(): void {
  listeners = new Set();
}
