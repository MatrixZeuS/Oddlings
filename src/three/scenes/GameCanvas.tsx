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
import { AmbientParticles, Fireflies, GlowTrail, GuideBeacon, WeatherParticles } from '../particles/Particles';
import { getSave, getUI, useGame } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { confirmPlacement } from '../../game/habitat/HabitatBuilder';
import { heightAt, isWalkable } from '../../game/world/WorldManager';
import { softDotTexture } from '../materials/textures';
import { PostFX } from './PostFX';
import { qualityProfile, resolveQuality } from '../painterly/quality';
import { PainterlySky } from '../painterly/PainterlySky';
import { SkyIslands } from './SkyIslands';

import { isSoftwareGl } from '../utils/webgl';

export function GameCanvas() {
  const quality = useGame((s) => s.save.settings.quality);
  const swGl = useMemo(() => isSoftwareGl(), []);
  const profile = useMemo(() => qualityProfile(swGl ? 'low' : resolveQuality(quality)), [quality, swGl]);
  const low = profile.level === 'low' || swGl;
  const useShadows = profile.shadows && !swGl;
  runtime.lowQuality = low;
  const [dprCap, setDprCap] = useState(swGl ? 1 : profile.dpr);
  useEffect(() => setDprCap(swGl ? 1 : profile.dpr), [profile.dpr, swGl]);
  const dpr = useMemo<[number, number]>(
    () => (swGl ? [1, 1] : [1, Math.min(dprCap, window.devicePixelRatio || 1)]),
    [dprCap, swGl],
  );
  return (
    <Canvas
      className="game-canvas"
      frameloop={swGl ? 'demand' : 'always'}
      shadows={useShadows ? { type: THREE.PCFShadowMap } : false}
      dpr={dpr}
      gl={{ antialias: !swGl && !low, powerPreference: 'high-performance', preserveDrawingBuffer: false, stencil: false }}
      camera={{ fov: 50, near: 0.05, far: 400, position: [-3.4, 0.55, -6.2] }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      {!swGl && (
        <PerformanceMonitor
          onDecline={() => setDprCap((d) => Math.max(1, d - 0.25))}
          onIncline={() => setDprCap((d) => Math.min(profile.dpr, d + 0.25))}
        />
      )}
      <Suspense fallback={null}>
        <Lighting shadows={useShadows} mapSize={profile.shadowMap} />
        <PainterlySky clouds={swGl ? 4 : profile.clouds} />
        <Terrain segments={swGl ? 96 : profile.terrainSegments} onGroundClick={onGroundClick} onGroundMove={onGroundMove} />
        <Suspense fallback={null}>
          <Vegetation density={swGl ? 0.35 : profile.foliage} />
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
        <AmbientParticles count={swGl ? 45 : profile.particles} />
        <WeatherParticles lowQuality={low} />
        <Fireflies center={[-16.2, 23.2]} radius={6} count={swGl ? 14 : low ? 20 : 40} color="#C9B6FF" />
        <Fireflies center={[20.6, 29.4]} radius={5.5} count={swGl ? 10 : low ? 14 : 28} color="#9FF5FF" />
        <Fireflies center={[-13.4, 37.2]} radius={5.5} count={swGl ? 10 : low ? 12 : 24} color="#FFD58A" />
        <Fireflies center={[-68, 27]} radius={8} count={swGl ? 12 : low ? 18 : 34} color="#BCE6FF" />
        <Fireflies center={[68, 26]} radius={8} count={swGl ? 12 : low ? 18 : 34} color="#C49BFF" />
        <ClickMarker />
        <GameLoopAndCamera />
        {!swGl && profile.post && <PostFX profile={profile} />}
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
  if (!isWalkable(p.x, p.z, 0.2, getSave().story.chapterId, [], getSave().mode)) return;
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
