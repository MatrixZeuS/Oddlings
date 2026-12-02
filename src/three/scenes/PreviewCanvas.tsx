import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Genome } from '../../types/genetics';
import type { EggAppearance } from '../../types/egg';
import { animateCreature, buildCreature, disposeCreature } from '../models/CreatureModel';
import { buildEgg } from '../models/EggModel';
import { growthScale } from '../../game/genetics/GeneticTraits';
import { isSoftwareGl, scheduleAfterDraw } from '../utils/webgl';

function SoftwareGlPacer() {
  const { gl, invalidate } = useThree();
  const sw = useMemo(() => isSoftwareGl(), []);
  const pendingRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!sw) return;
    invalidate();
    return () => {
      pendingRef.current?.();
      pendingRef.current = null;
    };
  }, [sw, invalidate]);
  useFrame(() => {
    if (!sw) return;
    pendingRef.current?.();
    pendingRef.current = scheduleAfterDraw(gl, () => invalidate(), 140);
  });
  return null;
}

function Turntable({ genome, growth }: { genome: Genome; growth: number }) {
  const rig = useMemo(() => buildCreature(genome, { castShadow: false }), [genome]);
  useEffect(() => () => disposeCreature(rig), [rig]);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    rig.root.rotation.y = Math.sin(t * 0.5) * 0.7;
    rig.root.scale.setScalar(growthScale(growth) / growthScale(100));
    animateCreature(rig, { t, dt, moving: false, speed: 0, walkPhase: 0, state: 'idle', jump: Math.max(0, Math.sin(t * 0.8) - 0.93) * 8, lookYaw: Math.sin(t * 0.9) * 0.3, emote: null });
  });
  return <primitive object={rig.root} position={[0, -0.34, 0]} />;
}

/** Small turntable preview of a creature, built from its genome. */
export function CreaturePreview({ genome, growth = 100, height = 200 }: { genome: Genome; growth?: number; height?: number }) {
  const sw = useMemo(() => isSoftwareGl(), []);
  return (
    <div className="preview-canvas" style={{ height }}>
      <Canvas
        frameloop={sw ? 'demand' : 'always'}
        dpr={sw ? [1, 1] : [1, 1.5]}
        camera={{ fov: 32, position: [0, 0.22, 2.25] }}
        gl={{ antialias: !sw, alpha: true }}
        onCreated={({ gl, camera }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          camera.lookAt(0, 0.0, 0);
        }}
      >
        <hemisphereLight args={['#FFFFFF', '#B8DEC7', 1.6]} />
        <directionalLight position={[2, 3, 2]} intensity={1.8} />
        <Turntable genome={genome} growth={growth} />
        <SoftwareGlPacer />
      </Canvas>
    </div>
  );
}

function EggSpin({ appearance }: { appearance: EggAppearance }) {
  const model = useMemo(() => buildEgg(appearance), [appearance]);
  useEffect(() => () => model.dispose(), [model]);
  useFrame(({ clock }, dt) => {
    model.root.rotation.y = clock.elapsedTime * 0.4;
    model.update({ glow: 0.5, tremble: Math.max(0, Math.sin(clock.elapsedTime * 0.7) - 0.85) * 4, crack: 0, light: 0, burst: 0, sinceBurst: 0, opened: false, t: clock.elapsedTime, dt, idle: true });
  });
  return <primitive object={model.root} position={[0, -0.34, 0]} />;
}

export function EggPreview({ appearance, height = 180 }: { appearance: EggAppearance; height?: number }) {
  const sw = useMemo(() => isSoftwareGl(), []);
  return (
    <div className="preview-canvas" style={{ height }}>
      <Canvas
        frameloop={sw ? 'demand' : 'always'}
        dpr={sw ? [1, 1] : [1, 1.5]}
        camera={{ fov: 30, position: [0, 0.2, 2] }}
        gl={{ antialias: !sw, alpha: true }}
        onCreated={({ gl, camera }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          camera.lookAt(0, 0, 0);
        }}
      >
        <hemisphereLight args={['#FFFFFF', '#F2CDBA', 1.4]} />
        <directionalLight position={[2, 3, 2]} intensity={1.6} />
        <EggSpin appearance={appearance} />
        <SoftwareGlPacer />
      </Canvas>
    </div>
  );
}
