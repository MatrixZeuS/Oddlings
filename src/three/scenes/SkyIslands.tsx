import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_EXT } from '../models/kitProps';

/**
 * Distant floating islands (Shuriken Studio sky-island kits) drifting beyond the meadow's hills —
 * a glimpse of the wider world the story will open up later. Hazed toward the sky colour for depth.
 */
const BASE = `${import.meta.env.BASE_URL}models/sky/`;
const HAZE = new THREE.Color('#CFE4EE');

const ISLANDS = [
  { file: 'jungle-waterfall-island.glb', pos: [-70, 16, 132] as const, scale: 0.6, rot: 0.6, haze: 0.42, bob: 0.0 },
  { file: 'crystal-sky-islets.glb', pos: [84, 20, 122] as const, scale: 0.7, rot: -0.9, haze: 0.38, bob: 1.7 },
];

function Island({ file, pos, scale, rot, haze, bob }: (typeof ISLANDS)[number]) {
  const { scene } = useGLTF(BASE + file.replace('.glb', MODEL_EXT));
  const obj = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const src = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
      const m = src.clone();
      m.color = (src.color?.clone() ?? new THREE.Color('#ffffff')).lerp(HAZE, haze);
      if (m.emissive) m.emissiveIntensity = (m.emissiveIntensity ?? 1) * 1.2;
      m.fog = false;
      mesh.material = m;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    });
    return c;
  }, [scene, haze]);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = pos[1] + Math.sin(clock.elapsedTime * 0.15 + bob) * 1.2;
      ref.current.rotation.y = rot + Math.sin(clock.elapsedTime * 0.05 + bob) * 0.05;
    }
  });
  return (
    <group ref={ref} position={[pos[0], pos[1], pos[2]]} scale={scale} rotation-y={rot}>
      <primitive object={obj} />
    </group>
  );
}

export function SkyIslands() {
  return (
    <group>
      {ISLANDS.map((i) => (
        <Island key={i.file} {...i} />
      ))}
    </group>
  );
}

for (const i of ISLANDS) useGLTF.preload(BASE + i.file.replace('.glb', MODEL_EXT));
