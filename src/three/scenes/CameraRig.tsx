import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getSave, getUI } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { followCamera, hatchCamera, openingCamera } from '../../game/world/CameraController';
import { cinematic, gameUpdate } from '../../game/core/GameManager';
import { hatchVisuals } from '../../game/eggs/HatchingEvents';
import { attachCameraPointer, cameraRelativeMove } from '../../game/world/MovementController';
import { hatchBaseYaw } from './EggsLayer';
import { heightAt } from '../../game/world/WorldManager';
import { isSoftwareGl, scheduleAfterDraw } from '../utils/webgl';
import { sanctuaryAnchor } from '../../game/cozy/CozySimulation';

const _vecTarget = new THREE.Vector3();

function drawPhotoFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame?: string,
  caption?: string,
  title?: string,
): void {
  const pad = Math.round(Math.min(w, h) * 0.035);
  if (frame === 'keepsake') {
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = pad * 2;
    ctx.strokeRect(0, 0, w, h);
    ctx.strokeStyle = '#D9CFC1';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  } else if (frame === 'wreath') {
    ctx.strokeStyle = '#E6F2E4';
    ctx.lineWidth = pad * 1.5;
    ctx.strokeRect(0, 0, w, h);
    ctx.strokeStyle = '#8FB989';
    ctx.lineWidth = 3;
    ctx.strokeRect(pad * 0.85, pad * 0.85, w - pad * 1.7, h - pad * 1.7);
  } else if (frame === 'starlight') {
    ctx.strokeStyle = '#EAE4F7';
    ctx.lineWidth = pad * 1.5;
    ctx.strokeRect(0, 0, w, h);
    ctx.strokeStyle = '#9D88D9';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(pad * 0.85, pad * 0.85, w - pad * 1.7, h - pad * 1.7);
  }
  const text = caption?.trim() || title?.trim();
  if (text && frame && frame !== 'none') {
    const barH = Math.round(Math.max(46, h * 0.075));
    ctx.fillStyle = 'rgba(255, 253, 249, 0.92)';
    ctx.fillRect(pad, h - pad - barH, w - pad * 2, barH);
    ctx.fillStyle = '#332C28';
    ctx.font = `700 ${Math.round(barH * 0.42)}px "Nunito", "Quicksand", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h - pad - barH / 2);
  }
}

/** Single place where the simulation steps, software-GL frames are paced, and the camera is positioned each frame. */
export function GameLoopAndCamera() {
  const { camera, gl, scene, invalidate } = useThree();
  const swGl = useMemo(() => isSoftwareGl(), []);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(0, 0.4, 0), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const first = useMemo(() => ({ v: true }), []);
  const lastMsRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);
  const cancelPaceRef = useRef<(() => void) | null>(null);

  useEffect(() => attachCameraPointer(gl.domElement), [gl]);

  useEffect(() => {
    runtime.photoCapture = async (opts) => {
      gl.render(scene, camera);
      const src = gl.domElement;
      const out = document.createElement('canvas');
      out.width = src.width;
      out.height = src.height;
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(src, 0, 0);
      drawPhotoFrame(ctx, out.width, out.height, opts?.frame, opts?.caption, opts?.title);
      return await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'));
    };
    return () => {
      runtime.photoCapture = null;
    };
  }, [gl, scene, camera]);

  useEffect(() => {
    if (!swGl) return;
    invalidate();
    return () => {
      cancelPaceRef.current?.();
      cancelPaceRef.current = null;
    };
  }, [swGl, invalidate]);

  useFrame((_, rawDt) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const uiMode = getUI().mode;
    const isCineOrHatch = cinematic.active || uiMode === 'hatching';
    const measuredDt = swGl
      ? Math.min(isCineOrHatch ? 0.65 : 0.12, Math.max(0.016, (now - lastMsRef.current) / 1000))
      : Math.min(0.05, rawDt);
    lastMsRef.current = now;

    const [mx, mz] = cameraRelativeMove();
    gameUpdate(measuredDt, mx, mz);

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
      const [hx, hz] = sanctuaryAnchor(s).center;
      const yaw = runtime.camera.yaw;
      desiredPos.set(hx - Math.sin(yaw) * 7, heightAt(hx, hz) + 9, hz - Math.cos(yaw) * 7);
      desiredLook.set(hx, heightAt(hx, hz), hz);
    } else {
      const focusAgent = ui.focusCreatureId ? runtime.agents.get(ui.focusCreatureId) : null;
      const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
      const tracked = focusAgent ?? leader;
      if (tracked) {
        _vecTarget.set(tracked.x, tracked.y, tracked.z);
        target.lerp(_vecTarget, first.v ? 1 : Math.min(1, measuredDt * 8));
        if (
          tracked === leader &&
          ui.mode !== 'photo' &&
          leader.moving &&
          !runtime.camera.dragging &&
          (runtime.input.keyZ !== 0 || runtime.input.joyZ !== 0 || runtime.input.clickTarget)
        ) {
          let d = leader.heading - runtime.camera.yaw;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          if (Math.abs(d) < 2.4) runtime.camera.yaw += d * Math.min(1, measuredDt * 0.9);
        }
        followCamera(
          target,
          runtime.camera.yaw,
          runtime.camera.pitch,
          runtime.camera.distance,
          desiredPos,
          desiredLook,
          runtime.camera.panX,
          runtime.camera.panZ,
        );
      }
    }
    const k = snap || first.v ? 1 : cinematic.active ? 1 : Math.min(1, measuredDt * (ui.mode === 'hatching' ? 3 : 6));
    camera.position.lerp(desiredPos, k);
    look.lerp(desiredLook, k);
    camera.lookAt(look);
    if (desiredPos.lengthSq() > 0) first.v = false;

    if (swGl) {
      cancelPaceRef.current?.();
      cancelPaceRef.current = scheduleAfterDraw(gl, () => invalidate(), 140);
    }
  });
  return null;
}
