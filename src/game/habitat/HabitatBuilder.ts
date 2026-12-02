import { getUI, updateUI } from '../core/GameState';
import { runtime } from '../core/Runtime';
import type { HabitatItemId } from '../../types/habitat';
import { moveObject, placeObject } from './HabitatManager';
import { HOME_CENTER } from '../../data/worldAreas';

/** Rotation of the item currently being placed. */
export const placementRotation = { value: 0 };

export function startPlacing(itemId: HabitatItemId, moveUid?: string): void {
  placementRotation.value = 0;
  runtime.placementPoint = [HOME_CENTER[0] + 1, HOME_CENTER[1] - 1];
  updateUI({ mode: 'placing', placing: { itemId, moveUid }, prompt: null, careTarget: null });
}

export function rotatePlacement(): void {
  placementRotation.value += Math.PI / 4;
}

export function cancelPlacing(): void {
  if (getUI().mode === 'placing') updateUI({ mode: 'explore', placing: null });
}

/** Confirm at the given world point (from a tap/click on the ground). */
export function confirmPlacement(x: number, z: number): boolean {
  const ui = getUI();
  if (ui.mode !== 'placing' || !ui.placing) return false;
  const ok = ui.placing.moveUid ? moveObject(ui.placing.moveUid, x, z, placementRotation.value) : placeObject(ui.placing.itemId, x, z, placementRotation.value);
  if (ok) updateUI({ mode: 'explore', placing: null });
  return ok;
}
