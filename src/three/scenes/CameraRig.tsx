import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getSave, getUI } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { followCamera, hatchCamera, openingCamera } from '../../game/world/CameraController';
import { cinematic, gameUpdate } from '../../game/core/GameManager';
import { hatchVisuals } from '../../game/eggs/HatchingEvents';
import { attachCameraPointer, cameraRelativeMove } from '../../game/world/MovementController';
import { hatchBaseYaw } from './EggsLayer';
import { HOME_CENTER } from '../../data/worldAreas';
import { heightAt } from '../../game/world/WorldManager';

/** Single place where the simulation steps and the camera is positioned each frame. */
export function GameLoopAndCamera() {
  const { camera, gl } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(0, 0.4, 0), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const first = useMemo(() => ({ v: true }), []);
  useEffect(() => attachCameraPointer(gl.domElement), [gl]);

  useFrame((_, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const [mx, mz] = cameraRelativeMove();
    gameUpdate(dt, mx, mz);

    const ui = getUI();
    const s = getSave();
    let snap = false;
    if (cinematic.active) {
      openingCamera(cinematic.time, desiredPos, desiredLook);
      snap = cinematic.time < 0.05;
    } else if (ui.mode === 'hatching' && ui.hatch) {
      const egg = s.eggs[ui.hatch.eggId];
      if (egg) {
        const v = hatchVisuals(runtime.hatchTime);
        hatchCamera(runtime.hatchTime, egg.position, hatchBaseYaw, desiredPos, desiredLook, v);
      }
    } else if (ui.mode === 'placing') {
      const [hx, hz] = HOME_CENTER;
      const yaw = runtime.camera.yaw;
      desiredPos.set(hx - Math.sin(yaw) * 7, heightAt(hx, hz) + 9, hz - Math.cos(yaw) * 7);
      desiredLook.set(hx, heightAt(hx, hz), hz);
    } else {
      const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
      if (leader) {
        target.lerp(new THREE.Vector3(leader.x, leader.y, leader.z), first.v ? 1 : Math.min(1, dt * 8));
        // gentle auto-follow behind the leader when moving with keys and not dragging
        if (leader.moving && !runtime.camera.dragging && (runtime.input.keyZ !== 0 || runtime.input.joyZ !== 0 || runtime.input.clickTarget)) {
          let d = leader.heading - runtime.camera.yaw;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          if (Math.abs(d) < 2.4) runtime.camera.yaw += d * Math.min(1, dt * 0.9);
        }
        followCamera(target, runtime.camera.yaw, runtime.camera.pitch, runtime.camera.distance, desiredPos, desiredLook);
      }
    }
    const k = snap || first.v ? 1 : cinematic.active ? 1 : Math.min(1, dt * (ui.mode === 'hatching' ? 3 : 6));
    camera.position.lerp(desiredPos, k);
    look.lerp(desiredLook, k);
    camera.lookAt(look);
    if (desiredPos.lengthSq() > 0) first.v = false;
  });
  return null;
}
