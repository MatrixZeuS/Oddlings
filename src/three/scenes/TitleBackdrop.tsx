import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ForestProp } from '../models/forestProps';
import { buildEgg } from '../models/EggModel';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import type { EggAppearance } from '../../types/egg';
import { isSoftwareGl, scheduleAfterDraw } from '../utils/webgl';

function BackdropPacer() {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    let cancel: (() => void) | null = null;
    let stop = false;
    const arm = () => {
      if (stop) return;
      cancel = scheduleAfterDraw(gl, () => {
        invalidate();
        arm();
      }, 140);
    };
    arm();
    return () => {
      stop = true;
      cancel?.();
    };
  }, [gl, invalidate]);
  return null;
}

function TitleSkyDome() {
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
          void main(){
            float h = vPos.y;
            vec3 c = mix(horizon, mid, smoothstep(-0.05, 0.22, h));
            c = mix(c, top, smoothstep(0.22, 0.72, h));
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [],
  );
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[120, 24, 14]} />
    </mesh>
  );
}

function TitleEgg({ appearance }: { appearance: EggAppearance }) {
  const model = useMemo(() => buildEgg(appearance), [appearance]);
  useEffect(() => () => model.dispose(), [model]);
  useFrame(({ clock }, dt) => {
    model.update({ glow: 0.35, tremble: 0, crack: 0, light: 0, burst: 0, sinceBurst: 0, opened: false, t: clock.elapsedTime, dt, idle: true });
    model.shell.rotation.z = Math.sin(clock.elapsedTime * 1.1) * 0.04;
  });
  return <primitive object={model.root} position={[0, 0.02, 0]} scale={1.35} />;
}

function ScenicDiorama() {
  const camGroup = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const eggApp = useMemo(() => {
    const def = EGG_DEFINITIONS.first_egg.appearance;
    return { ...def, crackSeed: def.crackSeed ?? 1207 };
  }, []);

  const islandTopGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(11.5, 10.8, 1.4, 32, 2);
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (y > 0) {
        const mound = Math.cos((r / 11.5) * Math.PI * 0.45) * 0.65;
        const ripple = Math.sin(x * 0.4) * Math.cos(z * 0.35) * 0.14;
        pos.setY(i, y + mound + ripple);
      }
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const cliffGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(10.6, 2.2, 8.5, 22, 3);
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const top = new THREE.Color('#B59A7D');
    const bot = new THREE.Color('#776E73');
    const col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = (y + 4.25) / 8.5;
      const a = Math.atan2(z, x);
      const ridge = 1 + 0.08 * Math.sin(a * 5 + t * 2.5);
      pos.setXYZ(i, x * ridge, y, z * ridge);
      col.copy(bot).lerp(top, t);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  const cloudData = useMemo(
    () => [
      { pos: [-16, 4.5, -14] as [number, number, number], s: 1.0, phase: 0.4 },
      { pos: [18, 5.2, -16] as [number, number, number], s: 1.25, phase: 2.1 },
      { pos: [-11, -3.5, 6] as [number, number, number], s: 0.9, phase: 4.0 },
      { pos: [14, -2.5, 4] as [number, number, number], s: 0.95, phase: 5.2 },
    ],
    [],
  );

  useFrame(({ clock, size }) => {
    const t = clock.elapsedTime;
    const aspect = size.width / Math.max(1, size.height);
    const portraitBoost = Math.max(0, 1 - aspect);
    const dist = 14.5 + portraitBoost * 14.5;
    const camY = 5.1 + portraitBoost * 2.4 + Math.sin(t * 0.22) * 0.3;
    const lookY = aspect < 1 ? -1.15 : -0.45;
    // Gentle scenic camera drift around the floating sanctuary island
    const angle = Math.sin(t * 0.14) * 0.28 + 0.25;
    camera.position.set(Math.sin(angle) * dist, camY, Math.cos(angle) * dist);
    camera.lookAt(0, lookY, 0);

    cloudsRef.current?.children.forEach((ch, idx) => {
      const d = cloudData[idx];
      if (d) ch.position.y = d.pos[1] + Math.sin(t * 0.3 + d.phase) * 0.45;
    });
  });

  return (
    <group ref={camGroup}>
      {/* Floating Meadow Island */}
      <group position={[0, -0.4, 0]}>
        <mesh geometry={islandTopGeo} receiveShadow>
          <meshStandardMaterial color="#9EC880" roughness={0.93} />
        </mesh>
        <mesh geometry={cliffGeo} position={[0, -4.8, 0]}>
          <meshStandardMaterial vertexColors roughness={0.94} />
        </mesh>

        {/* Sunlit pond patch */}
        <mesh position={[-3.2, 0.92, 2.2]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[2.3, 28]} />
          <meshStandardMaterial color="#7BC5D5" roughness={0.3} metalness={0.05} />
        </mesh>

        {/* Center mossy nest + glowing First Egg */}
        <group position={[0.4, 1.25, 1.4]}>
          <mesh rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.55, 0.98, 22]} />
            <meshStandardMaterial color="#78A763" roughness={0.92} side={THREE.DoubleSide} />
          </mesh>
          <TitleEgg appearance={eggApp} />
        </group>

        {/* Enchanted Forest Props framing negative space on the left & right */}
        <Suspense fallback={null}>
          <ForestProp name="elder-canopy-tree" position={[-5.4, 0.85, -3.2]} scale={1.15} rotation={0.5} castShadow={false} />
          <ForestProp name="young-canopy-tree" position={[5.6, 0.85, -2.5]} scale={1.0} rotation={-0.7} castShadow={false} />
          <ForestProp name="moss-crowned-boulder" position={[-4.5, 0.85, -0.4]} scale={0.9} rotation={1.1} castShadow={false} />
          <ForestProp name="amethyst-toadstool" position={[3.2, 0.95, 2.6]} scale={0.78} rotation={0.4} castShadow={false} />
          <ForestProp name="scarlet-toadstools" position={[-1.4, 1.1, 3.6]} scale={0.75} rotation={-0.5} castShadow={false} />
          <ForestProp name="emerald-fern-cluster" position={[2.8, 1.0, -1.8]} scale={0.85} rotation={0.9} castShadow={false} />
          <ForestProp name="verdant-grass-crown" position={[-2.2, 1.05, -2.6]} scale={0.85} rotation={0.2} castShadow={false} />
        </Suspense>
      </group>

      {/* Drifting Clouds */}
      <group ref={cloudsRef}>
        {cloudData.map((c, idx) => (
          <group key={idx} position={c.pos} scale={c.s}>
            {[
              [0, 0, 0, 2.4],
              [-1.7, -0.25, 0.4, 1.8],
              [1.8, -0.3, -0.3, 1.9],
            ].map(([x, y, z, r], j) => (
              <mesh key={j} position={[x, y, z]} scale={[1.3, 0.72, 1]}>
                <sphereGeometry args={[r, 12, 9]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.95} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}

export function TitleBackdrop() {
  const swGl = useMemo(() => isSoftwareGl(), []);
  return (
    <div className="title-canvas-wrap" aria-hidden="true">
      <Canvas
        frameloop={swGl ? 'demand' : 'always'}
        dpr={swGl ? [1, 1] : [1, 1.5]}
        shadows={false}
        gl={{ antialias: !swGl, powerPreference: 'high-performance', stencil: false }}
        camera={{ fov: 42, near: 0.2, far: 160, position: [3.6, 5.1, 14.0] }}
        onCreated={({ gl, scene }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          scene.fog = new THREE.Fog('#E3ECDF', 24, 90);
        }}
      >
        <TitleSkyDome />
        <hemisphereLight args={['#E4F1FF', '#8FAE7E', 1.25]} />
        <ambientLight intensity={0.25} color="#FFF4E6" />
        <directionalLight position={[-14, 18, 10]} intensity={2.2} color="#FFF0D6" />
        <ScenicDiorama />
        {swGl && <BackdropPacer />}
      </Canvas>
    </div>
  );
}
