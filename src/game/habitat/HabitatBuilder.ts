import { getSave, getUI, updateUI } from '../core/GameState';
import { runtime } from '../core/Runtime';
import type { HabitatItemId } from '../../types/habitat';
import { HABITAT_ITEMS } from '../../data/habitatItems';
import { moveObject, placeObject, snapToGrid } from './HabitatManager';
import { sanctuaryAnchor } from '../cozy/CozySimulation';

/** Rotation and scale of the item currently being placed. */
export const placementRotation = { value: 0 };
export const placementScale = { value: 1 };

export function startPlacing(itemId: HabitatItemId, moveUid?: string): void {
  const s = getSave();
  const existing = moveUid ? s.habitat.objects.find((o) => o.uid === moveUid) : undefined;
  placementRotation.value = existing?.rotation ?? 0;
  placementScale.value = existing?.scale ?? 1;
  const center = sanctuaryAnchor(s).center;
  runtime.placementPoint = existing ? [existing.x, existing.z] : [center[0] + 1, center[1] - 1];
  updateUI({
    mode: 'placing',
    placing: { itemId, moveUid, scale: placementScale.value },
    prompt: null,
    careTarget: null,
  });
}

export function rotatePlacement(): void {
  placementRotation.value += Math.PI / 4;
}

export function setPlacementScale(scale: number): void {
  const ui = getUI();
  if (!ui.placing) return;
  if (HABITAT_ITEMS[ui.placing.itemId].scalable === false) return;
  const next = Math.max(0.7, Math.min(1.5, Number(scale.toFixed(2))));
  placementScale.value = next;
  updateUI({ placing: { ...ui.placing, scale: next } });
}

export function adjustPlacementScale(delta: number): void {
  setPlacementScale(placementScale.value + delta);
}

export function toggleGridSnap(): void {
  updateUI((ui) => ({ gridSnap: !ui.gridSnap }));
}

export function cancelPlacing(): void {
  if (getUI().mode === 'placing') updateUI({ mode: 'explore', placing: null });
}

/** Confirm at the given world point (from a tap/click on the ground). */
export function confirmPlacement(rawX: number, rawZ: number): boolean {
  const ui = getUI();
  if (ui.mode !== 'placing' || !ui.placing) return false;
  const [x, z] = snapToGrid(rawX, rawZ, ui.gridSnap);
  const ok = ui.placing.moveUid
    ? moveObject(ui.placing.moveUid, x, z, placementRotation.value, placementScale.value)
    : placeObject(ui.placing.itemId, x, z, placementRotation.value, placementScale.value);
  if (ok) updateUI({ mode: 'explore', placing: null });
  return ok;
}
