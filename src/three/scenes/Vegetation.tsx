import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, walkSd, POND, WORLD_BOUNDS } from '../../game/world/WorldManager';
import { OBSTACLES, GATES, COLLECTIBLE_SPAWNS } from '../../data/worldAreas';
import { createRng } from '../../utils/random';
import { openingLanePoints } from '../../game/world/CameraController';
import { KitInstances } from '../models/kitProps';

const windUniforms = { uTime: { value: 0 } };

/**
 * Adds a gentle wind sway to instanced foliage. Sway grows with local height.
 * `crown`: tree crowns shade as one soft mass (normals bent toward the crown centre, `aCrown`).
 * `tips`: grass gets a painted gradient from a shaded base to sunlit tips.
 */
function withWind(mat: THREE.Material, strength: number, heightScale: number, opts: { crown?: boolean; tips?: boolean } = {}): THREE.Material {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    let vs = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;\n${opts.crown ? 'attribute vec3 aCrown;' : ''}\nvarying float vTipK;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wpos = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
        float k = clamp(position.y / ${heightScale.toFixed(3)}, 0.0, 1.0);
        vTipK = k;
        float sway = sin(uTime*1.7 + wpos.x*0.35 + wpos.z*0.25) * 0.6 + sin(uTime*3.1 + wpos.x*1.3) * 0.25;
        transformed.x += sway * k * k * ${strength.toFixed(3)};
        transformed.z += cos(uTime*1.3 + wpos.z*0.3) * k * k * ${(strength * 0.5).toFixed(3)};`,
      );
    if (opts.crown) vs = vs.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(objectNormal, normalize(position - aCrown), 0.8));');
    shader.vertexShader = vs;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTipK;');
    if (opts.tips)
      // grass shares the ground's light: one soft up-facing normal for every blade (no dark back faces)
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
    if (opts.tips)
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(0.8, 0.84, 0.9), vec3(1.16, 1.12, 0.92), smoothstep(0.0, 0.95, vTipK));');
  };
  mat.customProgramCacheKey = () => `wind-${strength}-${heightScale}-${!!opts.crown}-${!!opts.tips}`;
  return mat;
}

/** Keep the opening camera glide clear of trees and boulders. */
const CAMERA_LANE: [number, number][] = openingLanePoints(48);
function inCameraLane(x: number, z: number, pad: number): boolean {
  return CAMERA_LANE.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < pad);
}

function isClear(x: number, z: number, pad: number): boolean {
  if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.4 + pad) return false;
  for (const o of OBSTACLES) if (Math.hypot(x - o.x, z - o.z) < o.r + pad) return false;
  return true;
}

function useInstances(ref: React.RefObject<THREE.InstancedMesh | null>, mats: THREE.Matrix4[], colors?: THREE.Color[]) {
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    mats.forEach((mx, i) => m.setMatrixAt(i, mx));
    if (colors) colors.forEach((c, i) => m.setColorAt(i, c));
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [ref, mats, colors]);
}

const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
function mat4(x: number, y: number, z: number, ry: number, sx: number, sy = sx, sz = sx, rx = 0, rz = 0): THREE.Matrix4 {
  tmpE.set(rx, ry, rz);
  tmpQ.setFromEuler(tmpE);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), tmpQ, new THREE.Vector3(sx, sy, sz));
}

function grassTuftGeometry(): THREE.BufferGeometry {
  const blades: THREE.BufferGeometry[] = [];
  const rng = createRng(77);
  for (let i = 0; i < 7; i++) {
    const h = 0.13 + rng() * 0.14;
    const w = 0.05;
    const g = new THREE.BufferGeometry();
    const bend = (rng() - 0.5) * 0.12;
    const verts = [-w, 0, 0, w, 0, 0, -w * 0.6, h * 0.5, bend * 0.4, w * 0.6, h * 0.5, bend * 0.4, 0, h, bend];
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    g.computeVertexNormals();
    const a = rng() * Math.PI;
    g.rotateY(a);
    g.translate((rng() - 0.5) * 0.18, 0, (rng() - 0.5) * 0.18);
    blades.push(g);
  }
  const merged = mergeGeometries(blades)!;
  // point normals upward-ish for soft, even lighting
  const n = merged.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 1, n.getZ(i) * 0.3);
  return merged;
}

export function Vegetation({ density }: { density: number }) {
  const data = useMemo(() => {
    const rng = createRng(4242);
    const grass: THREE.Matrix4[] = [];
    const grassColors: THREE.Color[] = [];
    const flowers: THREE.Matrix4[] = [];
    const flowerColors: THREE.Color[] = [];
    const stems: THREE.Matrix4[] = [];
    const trunks: THREE.Matrix4[] = [];
    const pines: THREE.Matrix4[] = [];
    const pines2: THREE.Matrix4[] = [];
    const canopy: THREE.Matrix4[] = [];
    const canopyColors: THREE.Color[] = [];
    const canopyCrowns: THREE.Vector3[] = [];
    const bushes: THREE.Matrix4[] = [];
    const bushColors: THREE.Color[] = [];
    const rocks: THREE.Matrix4[] = [];
    const pebbles: THREE.Matrix4[] = [];
    const flowerPalette = ['#F4B6C6', '#F3E39D', '#FFFFFF', '#C9B6F2', '#F2A65A', '#9DB8E8', '#E9A9A2'].map((c) => new THREE.Color(c));
    const { minX, maxX, minZ, maxZ } = WORLD_BOUNDS;
    const W = maxX - minX;
    const D = maxZ - minZ;
    // grass tufts inside walkable space and on the lower hills
    const grassN = Math.round(24000 * density);
    for (let i = 0; i < grassN * 3 && grass.length < grassN; i++) {
      const x = minX + rng() * W;
      const z = minZ + rng() * D;
      const sd = walkSd(x, z);
      if (sd > 6 || !isClear(x, z, 0.1)) continue;
      if (sd > 0 && rng() < sd / 6) continue;
      // keep the nest and the opening camera glide clear
      if (Math.hypot(x, z) < 1.1 || inCameraLane(x, z, 0.75)) continue;
      const s = 0.75 + rng() * 0.7;
      grass.push(mat4(x, heightAt(x, z) - 0.02, z, rng() * 6.28, s * 1.2, s * (0.7 + rng() * 0.7), s * 1.2));
      // match the painted ground palette, with sunny yellow-green patches
      const patch = Math.sin(x * 0.21) * Math.cos(z * 0.17) * 0.5 + 0.5;
      const c = new THREE.Color('#7FB651').lerp(new THREE.Color('#B9D766'), patch * 0.8 + rng() * 0.2);
      if (Math.exp(-((x + 27) ** 2 + (z - 38) ** 2) / 90) > 0.3) c.lerp(new THREE.Color('#5E9474'), 0.6);
      grassColors.push(c);
    }
    // flower clusters (more in the sunlit meadow)
    const flowerN = Math.round(1400 * density);
    for (let i = 0; i < flowerN * 4 && flowers.length < flowerN; i++) {
      // flowers grow in drifts: pick a patch centre, then scatter around it
      const sunny = rng() < 0.45;
      const pcx = sunny ? 7 + (rng() - 0.5) * 14 : minX + rng() * W;
      const pcz = sunny ? 11 + (rng() - 0.5) * 12 : minZ + rng() * D;
      const ang = rng() * Math.PI * 2;
      const rad = Math.pow(rng(), 0.6) * 1.6;
      const x = pcx + Math.cos(ang) * rad;
      const z = pcz + Math.sin(ang) * rad;
      if (walkSd(x, z) > 2 || !isClear(x, z, 0.3) || inCameraLane(x, z, 0.45)) continue;
      const y = heightAt(x, z);
      const s = 0.7 + rng() * 0.5;
      const h = 0.07 + rng() * 0.1;
      stems.push(mat4(x, y, z, 0, s, h / 0.3, s));
      flowers.push(mat4(x, y + h * s * 0.98 + 0.02, z, rng() * 6.28, s));
      flowerColors.push(flowerPalette[Math.floor(rng() * flowerPalette.length)]);
    }
    // forest ring: trees just outside walkable space, more further out
    const canopyPalette = ['#7FB27A', '#93C17F', '#6FA57D', '#A3C98A', '#86B9A0'].map((c) => new THREE.Color(c));
    const treeN = Math.round(420 * Math.max(0.5, density));
    for (let i = 0; i < treeN * 6 && trunks.length < treeN; i++) {
      const x = minX + rng() * W;
      const z = minZ + rng() * D;
      const sd = walkSd(x, z);
      if (sd < 0.9 || sd > 22) continue;
      if (inCameraLane(x, z, 4.5)) continue;
      // thin the outer forest so hills, mountains and sky open up behind it
      if (sd > 9 && rng() < 0.55) continue;
      if (GATES.some((g) => Math.hypot(g.x - x, g.z - z) < g.radius + 1.5)) continue;
      if (rng() > 0.85 - sd * 0.01) continue;
      const y = heightAt(x, z);
      const s = 0.9 + rng() * 0.9 + Math.min(1.2, sd * 0.04);
      const lean = (rng() - 0.5) * 0.12;
      // the deeper forest gets taller pines for a layered silhouette
      if (sd > 6 && rng() < 0.38) {
        (rng() < 0.5 ? pines : pines2).push(mat4(x, y - 0.1, z, rng() * 6.28, s * 3.1, s * (3.3 + rng() * 0.8), s * 3.1));
        continue;
      }
      trunks.push(mat4(x, y - 0.1, z, rng() * 6.28, s, s, s, lean, lean));
      const blobs = 3 + Math.floor(rng() * 3);
      const base = canopyPalette[Math.floor(rng() * canopyPalette.length)];
      const crown = new THREE.Vector3(x, y + 2.6 * s + 0.4 * s, z);
      for (let b = 0; b < blobs; b++) {
        const a = (b / blobs) * Math.PI * 2 + rng();
        const r = b === 0 ? 0 : 0.7 * s;
        const bs = s * (1.05 - b * 0.08) * (0.9 + rng() * 0.3);
        canopy.push(mat4(x + Math.cos(a) * r, y + 2.5 * s + (b === 0 ? 0.6 * s : rng() * 0.5 * s), z + Math.sin(a) * r, rng() * 6, bs, bs * 0.85, bs));
        canopyColors.push(base.clone().offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.06));
        canopyCrowns.push(crown);
      }
    }
    // bushes along the edge of walkable space
    const bushN = Math.round(320 * Math.max(0.5, density));
    for (let i = 0; i < bushN * 8 && bushes.length < bushN; i++) {
      const x = minX + rng() * W;
      const z = minZ + rng() * D;
      const sd = walkSd(x, z);
      if (sd < -0.2 || sd > 2.2) continue;
      if (inCameraLane(x, z, 2.5)) continue;
      if (GATES.some((g) => Math.hypot(g.x - x, g.z - z) < g.radius + 0.8)) continue;
      if (COLLECTIBLE_SPAWNS.some((c) => Math.hypot(c.x - x, c.z - z) < 1.2)) continue;
      const s = 0.45 + rng() * 0.55;
      bushes.push(mat4(x, heightAt(x, z) + s * 0.25, z, rng() * 6, s * 1.2, s * 0.85, s));
      bushColors.push(new THREE.Color('#6E9F6A').lerp(new THREE.Color('#9CC27D'), rng()));
    }
    // rocks
    for (let i = 0; i < 260 && rocks.length < 110; i++) {
      const x = minX + rng() * W;
      const z = minZ + rng() * D;
      const sd = walkSd(x, z);
      if (sd < 0.3 || sd > 8) continue;
      if (inCameraLane(x, z, 3.5)) continue;
      const s = 0.3 + rng() * 0.9;
      rocks.push(mat4(x, heightAt(x, z) + s * 0.1, z, rng() * 6, s * 1.3, s * 0.7, s, rng() * 0.3, rng() * 0.3));
    }
    for (let i = 0; i < 900 && pebbles.length < 260; i++) {
      const x = minX + rng() * W;
      const z = minZ + rng() * D;
      if (walkSd(x, z) > 0.5 || !isClear(x, z, 0.2)) continue;
      const s = 0.05 + rng() * 0.08;
      pebbles.push(mat4(x, heightAt(x, z) + s * 0.2, z, rng() * 6, s * 1.3, s * 0.6, s));
    }
    return { grass, grassColors, flowers, flowerColors, stems, trunks, pines, pines2, canopy, canopyColors, canopyCrowns, bushes, bushColors, rocks, pebbles };
  }, [density]);

  const grassGeo = useMemo(grassTuftGeometry, []);
  const grassMat = useMemo(() => withWind(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: '#ffffff' }), 0.12, 0.42, { tips: true }), []);
  const flowerGeo = useMemo(() => {
    const petals: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 5; i++) {
      const p = new THREE.SphereGeometry(0.045, 7, 5);
      p.scale(1, 0.35, 0.6);
      p.translate(0.045, 0, 0);
      p.rotateY((i / 5) * Math.PI * 2);
      petals.push(p);
    }
    const center = new THREE.SphereGeometry(0.025, 8, 6);
    center.translate(0, 0.012, 0);
    return mergeGeometries([...petals.map((g) => g.toNonIndexed()), center.toNonIndexed()])!;
  }, []);
  const flowerMat = useMemo(() => withWind(new THREE.MeshStandardMaterial({ roughness: 0.6 }), 0.05, 0.4), []);
  const stemGeo = useMemo(() => new THREE.CylinderGeometry(0.008, 0.01, 0.3, 4).translate(0, 0.15, 0), []);
  const stemMat = useMemo(() => withWind(new THREE.MeshStandardMaterial({ color: '#6FA25F', roughness: 0.9 }), 0.05, 0.3), []);
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.16, 0.3, 2.8, 7).translate(0, 1.4, 0), []);
  const trunkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8C6F5A', roughness: 0.95 }), []);
  const blobGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 2), []);
  const blobMat = useMemo(() => withWind(new THREE.MeshLambertMaterial(), 0.06, 3, { crown: true }), []);
  // canopy blobs carry their crown centre (in each blob's local space) so the crown shades as one mass
  const canopyGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const arr = new Float32Array(data.canopy.length * 3);
    const inv = new THREE.Matrix4();
    const v = new THREE.Vector3();
    data.canopy.forEach((m, i) => {
      inv.copy(m).invert();
      v.copy(data.canopyCrowns[i]).applyMatrix4(inv);
      arr.set([v.x, v.y, v.z], i * 3);
    });
    g.setAttribute('aCrown', new THREE.InstancedBufferAttribute(arr, 3));
    return g;
  }, [data]);
  const bushMat = useMemo(() => new THREE.MeshLambertMaterial(), []);
  const rockGeo = useMemo(() => new THREE.DodecahedronGeometry(1, 1), []);
  const rockMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#B9B7AE', roughness: 0.95, flatShading: true }), []);
  const blobMat = useMemo(() => withWind(new THREE.MeshStandardMaterial({ roughness: 0.85 }), 0.06, 3), []);
  const bushMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.9 }), []);
  const rockGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n = 1 + 0.11 * Math.sin(x * 3.2 + z * 2.4) * Math.cos(y * 3.1);
      pos.setXYZ(i, x * n, y * n * 0.88, z * n);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const rockMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#B9B7AE', roughness: 0.92 }), []);
  const gRef = useRef<THREE.InstancedMesh>(null);
  const fRef = useRef<THREE.InstancedMesh>(null);
  const sRef = useRef<THREE.InstancedMesh>(null);
  const tRef = useRef<THREE.InstancedMesh>(null);
  const cRef = useRef<THREE.InstancedMesh>(null);
  const bRef = useRef<THREE.InstancedMesh>(null);
  const rRef = useRef<THREE.InstancedMesh>(null);
  const pRef = useRef<THREE.InstancedMesh>(null);
  useInstances(gRef, data.grass, data.grassColors);
  useInstances(fRef, data.flowers, data.flowerColors);
  useInstances(sRef, data.stems);
  useInstances(tRef, data.trunks);
  useInstances(cRef, data.canopy, data.canopyColors);
  useInstances(bRef, data.bushes, data.bushColors);
  useInstances(rRef, data.rocks);
  useInstances(pRef, data.pebbles);

  useFrame((_, dt) => {
    windUniforms.uTime.value += dt;
  });

  return (
    <group>
      <instancedMesh ref={gRef} args={[grassGeo, grassMat, data.grass.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={sRef} args={[stemGeo, stemMat, data.stems.length]} frustumCulled={false} />
      <instancedMesh ref={fRef} args={[flowerGeo, flowerMat, data.flowers.length]} frustumCulled={false} />
      <Suspense fallback={null}>
        <KitInstances name="tree_pineRoundA" matrices={data.pines} />
        <KitInstances name="tree_pineDefaultA" matrices={data.pines2} tint="#7FB27A" />
      </Suspense>
      <instancedMesh ref={tRef} args={[trunkGeo, trunkMat, data.trunks.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={cRef} args={[canopyGeo, blobMat, data.canopy.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={bRef} args={[blobGeo, bushMat, data.bushes.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={rRef} args={[rockGeo, rockMat, data.rocks.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={pRef} args={[rockGeo, rockMat, data.pebbles.length]} frustumCulled={false} />
    </group>
  );
}
