import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSave, useGame } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { buildEgg, type EggModel } from '../models/EggModel';
import { buildCreature, animateCreature, disposeCreature, inkCreature } from '../models/CreatureModel';
import { markInk, newInkGroup, unmarkInk } from '../painterly/ink';
import { heightAt } from '../../game/world/WorldManager';
import { hatchVisuals } from '../../game/eggs/HatchingEvents';
import { growthScale } from '../../game/genetics/GeneticTraits';
import type { EggRecord } from '../../types/egg';
import { hatchCameraYaw } from '../../game/world/CameraController';

/** Eggs resting in the world (waiting to be found / hatched) and the opened shells left behind. */
export function EggsLayer() {
  const key = useGame((s) =>
    Object.values(s.save.eggs)
      .map((e) => `${e.id}:${e.state}`)
      .join('|'),
  );
  const hatchingId = useGame((s) => s.ui.hatch?.eggId ?? null);
  const eggs = useMemo(() => Object.values(getSave().eggs), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      {eggs.map((e) => (e.id === hatchingId ? null : <WorldEgg key={e.id + e.state} egg={e} />))}
      {hatchingId && <HatchStage key={hatchingId} eggId={hatchingId} />}
    </group>
  );
}

function WorldEgg({ egg }: { egg: EggRecord }) {
  const model = useMemo(() => buildEgg(egg.appearance), [egg.appearance]);
  useEffect(() => {
    if (egg.state === 'hatched' || egg.state === 'hatching') model.setOpenedStatic();
    markInk(model.shell, newInkGroup() + 1);
    return () => {
      unmarkInk(model.root);
      model.dispose();
    };
  }, [model, egg.state]);
  const y = heightAt(egg.position[0], egg.position[1]) + 0.04;
  useFrame(({ clock }, dt) => {
    if (egg.state === 'hatched' || egg.state === 'hatching') return;
    const hidden = egg.state === 'hidden';
    model.update({ glow: hidden ? 0.15 : 0.35, tremble: 0, crack: 0, light: 0, burst: 0, sinceBurst: 0, opened: false, t: clock.elapsedTime, dt, idle: true });
    // a hidden egg rocks very gently now and then, inviting a closer look
    model.shell.rotation.z = Math.sin(clock.elapsedTime * 0.9) * 0.02 + (Math.sin(clock.elapsedTime * 0.37) > 0.96 ? Math.sin(clock.elapsedTime * 30) * 0.04 : 0);
  });
  return <primitive object={model.root} position={[egg.position[0], y, egg.position[1]]} />;
}

/** The current hatching sequence: shell, light, fragments and the emerging creature. */
export let hatchBaseYaw = 0;

function HatchStage({ eggId }: { eggId: string }) {
  const egg = getSave().eggs[eggId];
  const model: EggModel | null = useMemo(() => (egg ? buildEgg(egg.appearance) : null), [eggId]); // eslint-disable-line react-hooks/exhaustive-deps
  const rig = useMemo(() => (egg?.genome ? buildCreature(egg.genome) : null), [eggId]); // eslint-disable-line react-hooks/exhaustive-deps
  const sparkles = useRef<THREE.Points>(null);
  const sparkleData = useMemo(() => {
    const n = 60;
    const pos = new Float32Array(n * 3);
    const vel = Array.from({ length: n }, () => new THREE.Vector3((Math.random() - 0.5) * 1.6, 1 + Math.random() * 2.2, (Math.random() - 0.5) * 1.6));
    return { n, pos, vel };
  }, []);
  hatchBaseYaw = runtime.hatchYaw;
  useEffect(() => {
    const g = newInkGroup();
    if (model) markInk(model.shell, g + 1);
    if (rig) inkCreature(rig, newInkGroup());
    return () => {
      if (model) unmarkInk(model.root);
      if (rig) unmarkInk(rig.root);
      model?.dispose();
      if (rig) disposeCreature(rig);
    };
  }, [model, rig]);
  useFrame(({ clock }, dt) => {
    if (!model || !egg || !rig) return;
    const t = runtime.hatchTime;
    const v = hatchVisuals(t);
    model.update({ ...v, t: clock.elapsedTime, dt });
    // creature emergence
    rig.root.visible = v.opened;
    const base = growthScale(0);
    if (v.opened) {
      const e = v.emerge;
      const g = v.greet;
      const pop = Math.min(1, v.sinceBurst * 2.5);
      const rise = THREE.MathUtils.smoothstep(e, 0, 1);
      const stepOut = THREE.MathUtils.smoothstep(g, 0.55, 1);
      const faceYaw = hatchCameraYaw(t, hatchBaseYaw);
      rig.root.position.set(Math.sin(faceYaw) * stepOut * 0.78, -0.24 * (1 - rise) + 0.04 * (1 - stepOut), Math.cos(faceYaw) * stepOut * 0.78);
      rig.root.rotation.y = faceYaw + (e < 1 ? Math.sin(t * 2.2) * 0.4 * (1 - e) : 0);
      rig.root.scale.setScalar(base * (0.55 + 0.45 * pop) * (0.85 + 0.15 * rise));
      const lookYaw = g > 0 && g < 0.55 ? Math.sin(g * Math.PI * 3.6) * 0.65 : 0;
      const jump = g > 0.42 && g < 0.62 ? 1 - Math.abs((g - 0.52) / 0.1) : 0;
      animateCreature(rig, {
        t: clock.elapsedTime,
        dt,
        moving: stepOut > 0 && stepOut < 1,
        speed: 1.2,
        walkPhase: clock.elapsedTime * 8,
        state: e < 0.4 ? 'curious' : 'idle',
        jump: Math.max(0, jump),
        lookYaw,
        emote: g > 0.62 ? 'heart' : e > 0.5 && e < 1 ? 'question' : null,
        talking: g > 0.05 && g < 0.25,
      });
      // initial blink burst when first opening the eyes
      if (e < 0.3) for (const eye of rig.eyes) eye.scale.y = 0.1 + e * 3;
    }
    // sparkle burst
    const pts = sparkles.current;
    if (pts) {
      pts.visible = v.opened && v.sinceBurst < 3.5;
      if (pts.visible) {
        const arr = (pts.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
        for (let i = 0; i < sparkleData.n; i++) {
          const ts = v.sinceBurst;
          const vel = sparkleData.vel[i];
          arr[i * 3] = vel.x * ts;
          arr[i * 3 + 1] = model.height * 0.6 + vel.y * ts - 1.4 * ts * ts * 0.5;
          arr[i * 3 + 2] = vel.z * ts;
        }
        pts.geometry.getAttribute('position').needsUpdate = true;
        (pts.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - v.sinceBurst / 3.5);
      }
    }
  });
  if (!egg || !model || !rig) return null;
  const y = heightAt(egg.position[0], egg.position[1]) + 0.04;
  return (
    <group position={[egg.position[0], y, egg.position[1]]}>
      <primitive object={model.root} />
      <primitive object={rig.root} />
      <points ref={sparkles} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[sparkleData.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.06} color={egg.appearance.glowColor} transparent depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation toneMapped={false} />
      </points>
    </group>
  );
}
