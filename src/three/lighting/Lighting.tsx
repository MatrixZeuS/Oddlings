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
import { evaluateDayNight } from './dayNight';
import { SANCTUARY_ENVIRONMENTS, SANCTUARY_THEMES } from '../../data/sanctuaries';

const _bgColor = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _sunColor = new THREE.Color();
const _tintColor = new THREE.Color();

/** Soft ambient + dynamic Day/Night sky, directional sun/moon whose shadow frustum follows the action. */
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
    scene.environmentIntensity = 0.16;
    pmrem.dispose();
  }, [scene, gl]);

  useFrame(({ clock: c }, dt) => {
    const s = getSave();
    const dn = evaluateDayNight(s.world.timeOfDay);
    const pref = s.settings.timeOfDay ?? 'auto';
    const mappedWorldHour = 10 + Math.max(0, Math.min(1, (dn.timeOfDay - 0.12) / 0.65)) * 10.2;
    const targetHour =
      pref === 'auto'
        ? s.autoDayCycle
          ? autoHour(c.elapsedTime + 16 * 60 * 0.62)
          : mappedWorldHour
        : HOUR_PRESETS[pref];
    const cur =
      clock.current.hour < 0
        ? targetHour
        : clock.current.hour + (targetHour - clock.current.hour) * Math.min(1, dt * 1.6);
    clock.current.hour = cur;
    setHour(cur);

    const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
    const sx = Math.round((leader?.x ?? 0) * 2) / 2;
    const sz = Math.round((leader?.z ?? 0) * 2) / 2;
    target.position.set(sx, 0, sz);

    const isCozy = s.mode === 'cozy' && !!s.sanctuary;
    const weather = isCozy ? s.sanctuary!.weather : 'sunshine';
    const rainFactor = weather === 'rain' ? 0.8 : 1;
    const nightBlend = pref === 'auto' ? dn.nightFactor : 0;
    const themeDef = isCozy ? SANCTUARY_THEMES[s.sanctuary!.theme] : null;
    const envDef = isCozy ? SANCTUARY_ENVIRONMENTS[s.sanctuary!.environment] : null;

    if (nightBlend > 0.05) {
      sky.skyTop.lerp(_tintColor.set(dn.skyTop), nightBlend);
      sky.skyMid.lerp(_tintColor.set(dn.skyMid), nightBlend);
      sky.horizon.lerp(_tintColor.set(dn.skyHorizon), nightBlend);
      sky.fog.lerp(_tintColor.set(dn.fogColor), nightBlend);
    }
    if (weather === 'rain') {
      sky.skyTop.lerp(_tintColor.set('#9DB7C9'), 0.35);
      sky.skyMid.lerp(_tintColor.set('#C8DAE5'), 0.3);
      sky.fog.lerp(_tintColor.set('#C9DAE4'), 0.25);
    }

    if (sun.current) {
      sun.current.position.set(sx + sky.sunDir.x * 50, Math.max(6, sky.sunDir.y * 50), sz + sky.sunDir.z * 50);
      sun.current.target = target;
      _sunColor.copy(sky.sun);
      if (nightBlend > 0.05) _sunColor.lerp(_tintColor.set(dn.sunColor), nightBlend);
      if (weather === 'rain') _sunColor.lerp(_tintColor.set('#CFE2EE'), 0.25);
      sun.current.color.copy(_sunColor);
      sun.current.intensity = THREE.MathUtils.lerp(sky.sunIntensity, dn.sunIntensity, nightBlend) * rainFactor;
    }

    if (hemi.current) {
      _hemiSky.copy(sky.hemiSky);
      if (nightBlend > 0.05) _hemiSky.lerp(_tintColor.set(dn.hemiSky), nightBlend);
      if (envDef) _hemiSky.lerp(_tintColor.set(envDef.ambientBoost), 0.14);
      hemi.current.color.copy(_hemiSky);
      _hemiGround.copy(sky.shade);
      if (nightBlend > 0.05) _hemiGround.lerp(_tintColor.set(dn.hemiGround), nightBlend);
      hemi.current.groundColor.copy(_hemiGround);
      hemi.current.intensity = (weather === 'rain' ? 0.92 : 1) * (isCozy ? 1.1 : 0.95);
    }

    if (amb.current) {
      amb.current.color.copy(sky.shade);
      amb.current.intensity = THREE.MathUtils.lerp(0.16, dn.ambientIntensity, nightBlend) * (weather === 'rain' ? 1.15 : 1);
    }

    if (scene.fog instanceof THREE.Fog) {
      _bgColor.copy(sky.fog);
      if (themeDef) _bgColor.lerp(_tintColor.set(themeDef.fogTint), 0.22);
      scene.fog.color.copy(_bgColor);
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(sky.horizon);
    }
  });

  return (
    <>
      <primitive object={target} />
      <hemisphereLight ref={hemi} args={['#E4F1FF', '#7D8FB8', 0.95]} />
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