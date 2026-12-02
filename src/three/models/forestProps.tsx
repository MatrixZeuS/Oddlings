import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const BASE = `${import.meta.env.BASE_URL}models/forest/`;

export type ForestName =
  | 'elder-canopy-tree'
  | 'young-canopy-tree'
  | 'mossy-stump'
  | 'fallen-log'
  | 'moss-crowned-boulder'
  | 'mossy-stone-cluster'
  | 'woodland-shrub'
  | 'emerald-fern-cluster'
  | 'verdant-grass-crown'
  | 'scarlet-toadstools'
  | 'amethyst-toadstool'
  | 'mossy-stepping-stone';

export const ALL_FOREST_MODELS: ForestName[] = [
  'elder-canopy-tree',
  'young-canopy-tree',
  'mossy-stump',
  'fallen-log',
  'moss-crowned-boulder',
  'mossy-stone-cluster',
  'woodland-shrub',
  'emerald-fern-cluster',
  'verdant-grass-crown',
  'scarlet-toadstools',
  'amethyst-toadstool',
  'mossy-stepping-stone',
];

export function forestUrl(name: ForestName): string {
  return `${BASE}${name}.glb`;
}

class ForestBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ForestPropInner({
  name,
  position,
  rotation = 0,
  scale = 1,
  tint,
  castShadow = true,
}: {
  name: ForestName;
  position: [number, number, number];
  rotation?: number;
  scale?: number | [number, number, number];
  tint?: string;
  castShadow?: boolean;
}) {
  const { scene } = useGLTF(forestUrl(name));
  const { obj, offset } = useMemo(() => {
    const clone = scene.clone(true);
    const tintColor = tint ? new THREE.Color(tint) : null;
    clone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((m) => {
        const std = m.clone() as THREE.MeshStandardMaterial;
        if (std.isMeshStandardMaterial) {
          std.roughness = Math.max(0.68, std.roughness ?? 0.85);
          std.metalness = Math.min(0.08, std.metalness ?? 0);
          if (tintColor && std.color) std.color.lerp(tintColor, 0.22);
        }
        return std;
      });
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
    });
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const cx = (box.min.x + box.max.x) * 0.5;
    const cz = (box.min.z + box.max.z) * 0.5;
    const minY = Number.isFinite(box.min.y) ? box.min.y : 0;
    return { obj: clone, offset: [-cx, -minY, -cz] as [number, number, number] };
  }, [scene, castShadow, tint]);

  return (
    <group position={position} rotation-y={rotation} scale={scale}>
      <primitive object={obj} position={offset} />
    </group>
  );
}

/** Grounded, pastel-harmonized textured forest prop with safe Suspense & error boundary. */
export function ForestProp(props: {
  name: ForestName;
  position: [number, number, number];
  rotation?: number;
  scale?: number | [number, number, number];
  tint?: string;
  castShadow?: boolean;
}) {
  return (
    <ForestBoundary>
      <Suspense fallback={null}>
        <ForestPropInner {...props} />
      </Suspense>
    </ForestBoundary>
  );
}

export function preloadForest(names: ForestName[] = ALL_FOREST_MODELS): void {
  for (const n of names) useGLTF.preload(forestUrl(n));
}
