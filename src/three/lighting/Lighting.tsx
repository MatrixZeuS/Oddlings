import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getSave } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { sky, setHour, autoHour, HOUR_PRESETS } from '../painterly/timeOfDay';

/**
 * Painted lighting driven by the sky keys: a warm sun whose shadow frustum follows the action, and a
 * hemisphere light whose ground colour is the cool "shade" colour that every cel-shaded surface falls
 * back to out of the sun. Also owns the time-of-day clock.
 */
export function Lighting({ shadows, mapSize }: { shadows: boolean; mapSize: number }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const amb = useRef<THREE.AmbientLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const { scene, gl } = useThree();
  const clock = useRef({ hour: -1 });
  useMemo(() => {
    scene.fog = new THREE.Fog(sky.fog.clone(), 40, 190);
    scene.background = sky.horizon.clone();
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.12;
    pmrem.dispose();
  }, [scene, gl]);
  useFrame(({ clock: c }, dt) => {
    // ── time of day ──
    const pref = getSave().settings.timeOfDay ?? 'auto';
    const targetHour = pref === 'auto' ? autoHour(c.elapsedTime + 16 * 60 * 0.62) : HOUR_PRESETS[pref];
    const cur = clock.current.hour < 0 ? targetHour : clock.current.hour + (targetHour - clock.current.hour) * Math.min(1, dt * 0.8);
    clock.current.hour = cur;
    setHour(cur);
    // ── lights ──
    const s = getSave();
    const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
    const sx = Math.round((leader?.x ?? 0) * 2) / 2;
    const sz = Math.round((leader?.z ?? 0) * 2) / 2;
    target.position.set(sx, 0, sz);
    if (sun.current) {
      sun.current.position.set(sx + sky.sunDir.x * 50, Math.max(6, sky.sunDir.y * 50), sz + sky.sunDir.z * 50);
      sun.current.target = target;
      sun.current.color.copy(sky.sun);
      sun.current.intensity = sky.sunIntensity;
    }
    if (hemi.current) {
      hemi.current.color.copy(sky.hemiSky);
      hemi.current.groundColor.copy(sky.shade);
    }
    if (amb.current) amb.current.color.copy(sky.shade);
    (scene.fog as THREE.Fog).color.copy(sky.fog);
    (scene.background as THREE.Color).copy(sky.horizon);
  });
  return (
    <>
      <primitive object={target} />
      <hemisphereLight ref={hemi} args={['#E4F1FF', '#7D8FB8', 0.9]} />
      <ambientLight ref={amb} intensity={0.16} />
      <directionalLight
        ref={sun}
        intensity={2.6}
        castShadow={shadows}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={5}
        shadow-camera-far={120}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
        shadow-radius={3}
      />
    </>
  );
}
