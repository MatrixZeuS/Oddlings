import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { Lighting } from '../lighting/Lighting';
import { Terrain } from './Terrain';
import { Vegetation } from './Vegetation';
import { Landmarks } from './Landmarks';
import { CreaturesLayer } from './CreaturesLayer';
import { EggsLayer } from './EggsLayer';
import { Collectibles } from './Collectibles';
import { HabitatLayer } from './HabitatLayer';
import { GameLoopAndCamera } from './CameraRig';
import { AmbientParticles, Fireflies, GlowTrail, GuideBeacon } from '../particles/Particles';
import { getSave, getUI, useGame } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { confirmPlacement } from '../../game/habitat/HabitatBuilder';
import { heightAt, isWalkable } from '../../game/world/WorldManager';
import { softDotTexture } from '../materials/textures';
import { PostFX } from './PostFX';
import { qualityProfile, resolveQuality } from '../painterly/quality';
import { PainterlySky } from '../painterly/PainterlySky';
import { SkyIslands } from './SkyIslands';

export function GameCanvas() {
  const quality = useGame((s) => s.save.settings.quality);
  const profile = useMemo(() => qualityProfile(resolveQuality(quality)), [quality]);
  const low = profile.level === 'low';
  runtime.lowQuality = low;
  const [dprCap, setDprCap] = useState(profile.dpr);
  useEffect(() => setDprCap(profile.dpr), [profile.dpr]);
  const dpr = useMemo<[number, number]>(() => [1, Math.min(dprCap, window.devicePixelRatio || 1)], [dprCap]);
  return (
    <Canvas
      className="game-canvas"
      shadows={profile.shadows ? { type: THREE.PCFShadowMap } : false}
      dpr={dpr}
      gl={{ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, stencil: false }}
      camera={{ fov: 50, near: 0.05, far: 400, position: [-5.6, 0.55, -9.4] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <PerformanceMonitor onDecline={() => setDprCap((d) => Math.max(1, d - 0.25))} onIncline={() => setDprCap((d) => Math.min(profile.dpr, d + 0.25))} />
      <Suspense fallback={null}>
        <Lighting shadows={profile.shadows} mapSize={profile.shadowMap} />
        <PainterlySky clouds={profile.clouds} />
        <Terrain segments={profile.terrainSegments} onGroundClick={onGroundClick} onGroundMove={onGroundMove} />
        <Suspense fallback={null}>
          <Vegetation density={profile.foliage} />
        </Suspense>
        <Suspense fallback={null}>
          <Landmarks />
        </Suspense>
        <Suspense fallback={null}>
          <SkyIslands />
        </Suspense>
        <Collectibles />
        <HabitatLayer />
        <EggsLayer />
        <CreaturesLayer />
        <GlowTrail />
        <GuideBeacon />
        <AmbientParticles count={profile.particles} />
        <Fireflies center={[-27, 38]} radius={8} count={low ? 20 : 45} color="#C9B6FF" />
        <Fireflies center={[35, 50]} radius={7} count={low ? 14 : 30} color="#9FF5FF" />
        <Fireflies center={[-22, 62]} radius={7} count={low ? 12 : 24} color="#FFD58A" />
        <ClickMarker />
        <GameLoopAndCamera />
        {profile.post && <PostFX profile={profile} />}
      </Suspense>
    </Canvas>
  );
}

const clickFx = { x: 0, z: 0, t: 99 };

function onGroundClick(p: THREE.Vector3): void {
  const ui = getUI();
  if (ui.mode === 'placing') {
    confirmPlacement(p.x, p.z);
    return;
  }
  if (ui.mode !== 'explore' || runtime.panelOpen || ui.dialog || runtime.camera.dragging) return;
  if (!getSave().settings.clickToMove) return;
  if (!isWalkable(p.x, p.z, 0.2, getSave().story.chapterId)) return;
  runtime.input.clickTarget = [p.x, p.z];
  clickFx.x = p.x;
  clickFx.z = p.z;
  clickFx.t = 0;
}

function onGroundMove(p: THREE.Vector3): void {
  if (getUI().mode === 'placing') runtime.placementPoint = [p.x, p.z];
}

function ClickMarker() {
  const ref = useRef<THREE.Sprite>(null);
  useFrame((_, dt) => {
    clickFx.t += dt;
    const s = ref.current;
    if (!s) return;
    s.visible = clickFx.t < 0.6 && !!runtime.input.clickTarget;
    s.position.set(clickFx.x, heightAt(clickFx.x, clickFx.z) + 0.08, clickFx.z);
    s.scale.setScalar(0.3 + clickFx.t * 0.8);
    (s.material as THREE.SpriteMaterial).opacity = Math.max(0, 0.8 - clickFx.t * 1.3);
  });
  return (
    <sprite ref={ref} visible={false}>
      <spriteMaterial map={softDotTexture()} color="#FFFFFF" transparent depthWrite={false} />
    </sprite>
  );
}
