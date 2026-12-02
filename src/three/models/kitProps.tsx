import { useLayoutEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Props from the Kenney Nature Kit (CC0), recoloured into the Oddlings pastel palette.
 * Kenney names its materials (stone, woodBark, leafsGreen…) so each maps to one of ours.
 */
const BASE = `${import.meta.env.BASE_URL}models/nature/`;
/** Model file extension (hosted previews that cannot serve .glb use embedded glTF saved as .json). */
export const MODEL_EXT: string = import.meta.env.VITE_MODEL_EXT || '.glb';
export type KitName =
  | 'statue_obelisk' | 'statue_column' | 'statue_columnDamaged' | 'statue_ring' | 'statue_head'
  | 'bridge_woodRound' | 'path_stoneCircle' | 'stump_old' | 'stump_roundDetailed' | 'log_large' | 'log'
  | 'tree_detailed' | 'tree_thin' | 'tree_pineRoundA' | 'tree_pineDefaultA' | 'tree_oak'
  | 'hanging_moss' | 'rock_tallB' | 'rock_tallE' | 'rock_largeC' | 'stone_tallC' | 'mushroom_redGroup' | 'lily_large';

const PALETTE: Record<string, string> = {
  stone: '#C2BEB0',
  stoneDark: '#97A08F',
  woodBark: '#8C6F5A',
  woodBarkDark: '#6E5646',
  wood: '#B99470',
  woodInner: '#DDBE94',
  leafsGreen: '#8DBE7E',
  leafsDark: '#6FA57D',
  grass: '#86B672',
  dirt: '#A88B6E',
  _defaultMat: '#C2BEB0',
};

const matCache = new Map<string, THREE.MeshStandardMaterial>();
function paletteMaterial(name: string, tint?: string): THREE.MeshStandardMaterial {
  const key = `${name}:${tint ?? ''}`;
  let m = matCache.get(key);
  if (!m) {
    const base = new THREE.Color(PALETTE[name] ?? '#C2BEB0');
    if (tint) base.lerp(new THREE.Color(tint), 0.35);
    m = new THREE.MeshStandardMaterial({ color: base, roughness: name.startsWith('leafs') || name === 'grass' ? 0.8 : 0.92, metalness: 0 });
    matCache.set(key, m);
  }
  return m;
}

export function kitUrl(name: KitName): string {
  return `${BASE}${name}${MODEL_EXT}`;
}

/** A single recoloured kit prop. */
export function KitProp({ name, position, rotation = 0, scale = 1, tint, castShadow = true }: { name: KitName; position: [number, number, number]; rotation?: number; scale?: number | [number, number, number]; tint?: string; castShadow?: boolean }) {
  const { scene } = useGLTF(kitUrl(name));
  const obj = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((m) => paletteMaterial(m.name, tint));
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
    });
    return c;
  }, [scene, tint, castShadow]);
  return <primitive object={obj} position={position} rotation-y={rotation} scale={scale} />;
}

/** Many copies of one kit prop as instanced meshes (one InstancedMesh per sub-mesh). */
export function KitInstances({ name, matrices, tint, castShadow = true }: { name: KitName; matrices: THREE.Matrix4[]; tint?: string; castShadow?: boolean }) {
  const { scene } = useGLTF(kitUrl(name));
  const parts = useMemo(() => {
    const out: { geometry: THREE.BufferGeometry; material: THREE.Material; local: THREE.Matrix4 }[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (mats.length === 1) out.push({ geometry: mesh.geometry, material: paletteMaterial(mats[0].name, tint), local: mesh.matrixWorld.clone() });
      else
        mesh.geometry.groups.forEach((gr) => {
          const g = mesh.geometry.clone();
          g.clearGroups();
          g.setDrawRange(gr.start, gr.count);
          out.push({ geometry: g, material: paletteMaterial(mats[gr.materialIndex ?? 0].name, tint), local: mesh.matrixWorld.clone() });
        });
    });
    return out;
  }, [scene, tint]);
  return (
    <group>
      {parts.map((p, i) => (
        <InstancedPart key={i} geometry={p.geometry} material={p.material} local={p.local} matrices={matrices} castShadow={castShadow} />
      ))}
    </group>
  );
}

function InstancedPart({ geometry, material, local, matrices, castShadow }: { geometry: THREE.BufferGeometry; material: THREE.Material; local: THREE.Matrix4; matrices: THREE.Matrix4[]; castShadow: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const tmp = new THREE.Matrix4();
    matrices.forEach((mx, i) => m.setMatrixAt(i, tmp.multiplyMatrices(mx, local)));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [matrices, local]);
  return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} castShadow={castShadow} receiveShadow frustumCulled={false} />;
}

export function preloadKit(names: KitName[]): void {
  for (const n of names) useGLTF.preload(kitUrl(n));
}
