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
  const skyUniforms = useMemo(
    () => ({
      top: { value: new THREE.Color('#8EC0E6') },
      mid: { value: new THREE.Color('#CFE4EE') },
      horizon: { value: new THREE.Color('#F7EEDC') },
      nightFactor: { value: 0 },
    }),
    [],
  );
  const target = useMemo(() => new THREE.Object3D(), []);
  const { scene, gl } = useThree();

  useMemo(() => {
    scene.fog = new THREE.Fog('#E3ECDF', 34, 125);
    scene.background = new THREE.Color('#CFE4EE');
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.2;
    pmrem.dispose();
  }, [scene, gl]);

  useFrame(() => {
    const s = getSave();
    const dn = evaluateDayNight(s.world.timeOfDay);
    const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
    const sx = Math.round((leader?.x ?? 0) * 2) / 2;
    const sz = Math.round((leader?.z ?? 0) * 2) / 2;
    const fx = leader?.x ?? 0;
    const fz = leader?.z ?? 0;
    const sx = Math.round(fx * 2) / 2;
    const sz = Math.round(fz * 2) / 2;

    target.position.set(sx, 0, sz);

    const isCozy = s.mode === 'cozy' && !!s.sanctuary;
    const weather = isCozy ? s.sanctuary!.weather : 'sunshine';
    const rainFactor = weather === 'rain' ? 0.8 : 1;
    const themeDef = isCozy ? SANCTUARY_THEMES[s.sanctuary!.theme] : null;
    const envDef = isCozy ? SANCTUARY_ENVIRONMENTS[s.sanctuary!.environment] : null;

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
      sun.current.position.set(sx + dn.sunDir[0] * 40, dn.sunDir[1] * 40, sz + dn.sunDir[2] * 40);
      sun.current.target = target;
      _sunColor.set(dn.sunColor);
      if (weather === 'rain') _sunColor.lerp(_tintColor.set('#CFE2EE'), 0.25);
      sun.current.color.copy(_sunColor);
      sun.current.intensity = dn.sunIntensity * rainFactor;
    }
    if (hemi.current) {
      _hemiSky.set(dn.hemiSky);
      if (envDef) _hemiSky.lerp(_tintColor.set(envDef.ambientBoost), 0.14);
      hemi.current.color.copy(_hemiSky);
      hemi.current.groundColor.copy(_hemiGround.set(dn.hemiGround));
      hemi.current.intensity = dn.hemiIntensity * (weather === 'rain' ? 0.92 : 1);
    }
    if (amb.current) {
      amb.current.intensity = dn.ambientIntensity * (weather === 'rain' ? 1.15 : 1);
    }
    if (scene.fog instanceof THREE.Fog) {
      _bgColor.set(dn.fogColor);
      if (themeDef) _bgColor.lerp(_tintColor.set(themeDef.fogTint), 0.22);
      if (weather === 'rain') _bgColor.lerp(_tintColor.set('#C9DAE4'), 0.25);
      scene.fog.color.copy(_bgColor);
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.set(dn.skyMid);
    }

    skyUniforms.top.value.set(dn.skyTop);
    skyUniforms.mid.value.set(dn.skyMid);
    skyUniforms.horizon.value.set(dn.skyHorizon);
    if (weather === 'rain') {
      skyUniforms.top.value.lerp(_tintColor.set('#9DB7C9'), 0.35);
      skyUniforms.mid.value.lerp(_tintColor.set('#C8DAE5'), 0.3);
    }
    skyUniforms.nightFactor.value = dn.nightFactor;
  });

  return (
    <>
      <primitive object={target} />
      <hemisphereLight ref={hemi} args={['#E4F1FF', '#7D8FB8', 0.9]} />
      <ambientLight ref={amb} intensity={0.16} />
      <hemisphereLight ref={hemi} args={['#E4F1FF', '#8FAE7E', 1.25]} />
      <ambientLight ref={amb} intensity={0.18} color="#FFF4E6" />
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
      <SkyDome uniforms={skyUniforms} />
    </>
  );
}

function SkyDome({
  uniforms,
}: {
  uniforms: {
    top: { value: THREE.Color };
    mid: { value: THREE.Color };
    horizon: { value: THREE.Color };
    nightFactor: { value: number };
  };
}) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms,
        vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform float nightFactor; varying vec3 vPos;
          float starHash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }
          void main(){
            float h = vPos.y;
            vec3 c = mix(horizon, mid, smoothstep(-0.02, 0.18, h));
            c = mix(c, top, smoothstep(0.18, 0.72, h));
            if (nightFactor > 0.05 && h > 0.08) {
              vec3 cell = floor(vPos * 95.0);
              float st = starHash(cell);
              if (st > 0.992) {
                c += vec3(0.9, 0.94, 1.0) * smoothstep(0.08, 0.35, h) * nightFactor * 0.65;
              }
            }
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [uniforms],
  );
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.position.copy(camera.position);
  });
  return (
    <mesh ref={ref} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[180, 32, 16]} />
    </mesh>
  );
}