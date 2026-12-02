import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getSave } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';

const SUN_DIR = new THREE.Vector3(-0.55, 0.78, -0.3).normalize();

/** Soft ambient + warm directional sun whose shadow frustum follows the action. */
export function Lighting({ shadows, mapSize }: { shadows: boolean; mapSize: number }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const { scene, gl } = useThree();
  useMemo(() => {
    scene.fog = new THREE.Fog('#E3ECDF', 34, 120);
    scene.background = new THREE.Color('#CFE4EE');
    // soft image-based light so fur sheen, glossy eyes and crystals pick up reflections
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.18;
    pmrem.dispose();
  }, [scene, gl]);
  useFrame(() => {
    const s = getSave();
    const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
    const fx = leader?.x ?? 0;
    const fz = leader?.z ?? 0;
    // snap to texel-ish grid to reduce shimmering
    const sx = Math.round(fx * 2) / 2;
    const sz = Math.round(fz * 2) / 2;
    target.position.set(sx, 0, sz);
    if (sun.current) {
      sun.current.position.set(sx + SUN_DIR.x * 40, SUN_DIR.y * 40, sz + SUN_DIR.z * 40);
      sun.current.target = target;
    }
  });
  return (
    <>
      <primitive object={target} />
      <hemisphereLight args={['#E4F1FF', '#8FAE7E', 1.25]} />
      <ambientLight intensity={0.18} color="#FFF4E6" />
      <directionalLight
        ref={sun}
        color="#FFF0D6"
        intensity={2.4}
        castShadow={shadows}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={5}
        shadow-camera-far={90}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
        shadow-radius={4}
      />
      <SkyDome />
    </>
  );
}

function SkyDome() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color('#8EC0E6') },
          mid: { value: new THREE.Color('#CFE4EE') },
          horizon: { value: new THREE.Color('#F7EEDC') },
        },
        vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; varying vec3 vPos;
          void main(){ float h = vPos.y; vec3 c = mix(horizon, mid, smoothstep(-0.02, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.7, h));
          gl_FragColor = vec4(c, 1.0); }`,
      }),
    [],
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
