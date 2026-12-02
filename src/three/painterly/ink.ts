import * as THREE from 'three';

/**
 * Line IDs for ink outlines (after Painted Valley's alpha line numbers): any mesh can opt in with an
 * id; the outline pass draws a line where two different ids meet — but never where another object
 * sits in front, so grass a creature stands in is not outlined. Meshes with an id also keep their
 * faces crisp under the brush filter.
 */
export const INK_LAYER = 3;
export const inkMeshes = new Set<THREE.Mesh>();
let nextGroup = 1;

/** Reserve a block of ids for one object (e.g. one creature) so its parts get lines between them. */
export function newInkGroup(): number {
  const g = nextGroup;
  nextGroup = (nextGroup % 30) + 1; // 30 groups × 8 parts = 240 ids (< 255)
  return g * 8;
}

export function markInk(root: THREE.Object3D, id: number): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.noInk) return;
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material;
    if (mat.transparent && (mat as THREE.MeshBasicMaterial).opacity < 0.9) return;
    m.userData.inkId = id;
    m.layers.enable(INK_LAYER);
    inkMeshes.add(m);
  });
}

export function unmarkInk(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) inkMeshes.delete(m);
  });
}

const idMats = new Map<number, THREE.MeshBasicMaterial>();
export function idMaterial(id: number): THREE.MeshBasicMaterial {
  let m = idMats.get(id);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
    m.color.setRGB(id / 255, 1, 0, THREE.LinearSRGBColorSpace);
    idMats.set(id, m);
  }
  return m;
}
