import * as THREE from 'three';
import type { EggAppearance } from '../../types/egg';
import { eggShellTexture, softDotTexture } from '../materials/textures';
import { createRng } from '../../utils/random';
import { mixHex } from '../../utils/color';

export interface ShellPiece {
  mesh: THREE.Group;
  /** rest position (piece centroid in egg space) */
  home: THREE.Vector3;
  dir: THREE.Vector3;
  isTop: boolean;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  launched: boolean;
  grounded: boolean;
}

export interface EggVisualState {
  glow: number;
  tremble: number;
  crack: number;
  light: number;
  burst: number;
  sinceBurst: number;
  opened: boolean;
  /** world time for oscillations */
  t: number;
  dt: number;
  /** idle bob for eggs resting in the world */
  idle?: boolean;
}

export interface EggModel {
  root: THREE.Group;
  shell: THREE.Group;
  pieces: ShellPiece[];
  cracks: THREE.Mesh;
  crackCount: number;
  inner: THREE.Mesh;
  halo: THREE.Sprite;
  light: THREE.PointLight;
  outerMat: THREE.MeshPhysicalMaterial;
  innerMat: THREE.MeshStandardMaterial;
  crackMat: THREE.MeshBasicMaterial;
  height: number;
  glowColor: THREE.Color;
  update(v: EggVisualState): void;
  setOpenedStatic(): void;
  dispose(): void;
}

function eggProfile(a: EggAppearance) {
  const R = 0.25;
  const Hh = R * (1.18 + 0.28 * a.elongation);
  const pts: THREE.Vector2[] = [];
  const N = 34;
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI;
    const r = Math.max(i === 0 || i === N ? 0 : 0.002, R * Math.sin(th) * (1 + 0.13 * (0.5 + a.elongation * 0.5) * Math.cos(th)));
    const y = Hh * (1 - Math.cos(th));
    pts.push(new THREE.Vector2(r, y));
  }
  return { pts, R, H: Hh * 2 };
}

/**
 * A procedurally fractured egg: the shell is split into real Voronoi-like pieces whose seams
 * become glowing crack ribbons that spread over time, then the top pieces physically burst away.
 */
export function buildEgg(a: EggAppearance): EggModel {
  const { pts, H } = eggProfile(a);
  const lathe = new THREE.LatheGeometry(pts, 44);
  const pos = lathe.getAttribute('position') as THREE.BufferAttribute;
  const uv = lathe.getAttribute('uv') as THREE.BufferAttribute;
  lathe.computeVertexNormals();
  const nrm = lathe.getAttribute('normal') as THREE.BufferAttribute;
  const index = lathe.getIndex()!;
  const rng = createRng(a.crackSeed);

  // Seeds distributed over the surface (fibonacci + jitter) — controls the fracture layout.
  const nSeeds = Math.max(10, Math.min(34, a.shellPieces));
  const seeds: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < nSeeds; i++) {
    const yN = 1 - ((i + 0.5) / nSeeds) * 2; // -1..1
    const rad = Math.sqrt(1 - yN * yN);
    const th = golden * i + rng() * 0.6;
    seeds.push(new THREE.Vector3(Math.cos(th) * rad + (rng() - 0.5) * 0.25, yN + (rng() - 0.5) * 0.2, Math.sin(th) * rad + (rng() - 0.5) * 0.25).normalize());
  }
  const center = new THREE.Vector3(0, H / 2, 0);
  const cutY = 0.05 + (rng() - 0.5) * 0.15; // normalized height above which pieces fly away
  const dirOf = (v: THREE.Vector3) => v.clone().sub(center).multiply(new THREE.Vector3(1, 0.8, 1)).normalize();

  // assign each triangle to its nearest seed
  const triCount = index.count / 3;
  const triPiece = new Int32Array(triCount);
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const cen = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    va.fromBufferAttribute(pos, index.getX(t * 3));
    vb.fromBufferAttribute(pos, index.getX(t * 3 + 1));
    vc.fromBufferAttribute(pos, index.getX(t * 3 + 2));
    cen.copy(va).add(vb).add(vc).multiplyScalar(1 / 3);
    const d = dirOf(cen);
    let best = 0;
    let bd = -Infinity;
    for (let s = 0; s < seeds.length; s++) {
      // slight noise on the boundaries makes edges more jagged
      const dot = d.dot(seeds[s]) + (rng() - 0.5) * 0.02;
      if (dot > bd) {
        bd = dot;
        best = s;
      }
    }
    triPiece[t] = best;
  }

  const tex = eggShellTexture(a);
  const outerMat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.38, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color('#ffffff'), emissive: new THREE.Color(a.glowColor), emissiveIntensity: 0 });
  const innerMat = new THREE.MeshStandardMaterial({ color: mixHex(a.baseColor, '#FFF8EC', 0.6), roughness: 0.8, side: THREE.BackSide, emissive: new THREE.Color(a.glowColor), emissiveIntensity: 0 });

  const root = new THREE.Group();
  const shell = new THREE.Group();
  root.add(shell);
  const pieces: ShellPiece[] = [];
  for (let s = 0; s < seeds.length; s++) {
    const positions: number[] = [];
    const uvs: number[] = [];
    const normals: number[] = [];
    const c = new THREE.Vector3();
    let n = 0;
    for (let t = 0; t < triCount; t++) {
      if (triPiece[t] !== s) continue;
      for (let k = 0; k < 3; k++) {
        const i = index.getX(t * 3 + k);
        positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        uvs.push(uv.getX(i), uv.getY(i));
        normals.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
        c.x += pos.getX(i);
        c.y += pos.getY(i);
        c.z += pos.getZ(i);
        n++;
      }
    }
    if (!n) continue;
    c.multiplyScalar(1 / n);
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] -= c.x;
      positions[i + 1] -= c.y;
      positions[i + 2] -= c.z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    // keep the smooth normals of the whole egg so the closed shell reads as one glossy surface
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    const group = new THREE.Group();
    const outer = new THREE.Mesh(g, outerMat);
    outer.castShadow = true;
    // inner surface, slightly inset, gives the shell thickness when pieces separate
    const inner = new THREE.Mesh(g, innerMat);
    inner.scale.setScalar(0.965);
    group.add(outer, inner);
    group.position.copy(c);
    shell.add(group);
    const dir = dirOf(c);
    pieces.push({
      mesh: group, home: c.clone(), dir, isTop: dir.y > cutY, vel: new THREE.Vector3(), angVel: new THREE.Vector3(), launched: false, grounded: false,
    });
  }

  // Crack ribbons along piece boundaries, ordered by distance from the first impact point.
  const edgeMap = new Map<string, number[]>();
  for (let t = 0; t < triCount; t++) {
    for (let k = 0; k < 3; k++) {
      const i0 = index.getX(t * 3 + k);
      const i1 = index.getX(t * 3 + ((k + 1) % 3));
      const key = i0 < i1 ? `${i0}_${i1}` : `${i1}_${i0}`;
      const list = edgeMap.get(key);
      if (list) list.push(t);
      else edgeMap.set(key, [t]);
    }
  }
  const origin = new THREE.Vector3(Math.sin(rng() * 6.28) * 0.2, H * 0.62, 0.22);
  const segs: { a: THREE.Vector3; b: THREE.Vector3; d: number }[] = [];
  for (const [key, tris] of edgeMap) {
    if (tris.length !== 2 || triPiece[tris[0]] === triPiece[tris[1]]) continue;
    const [i0, i1] = key.split('_').map(Number);
    const p0 = new THREE.Vector3().fromBufferAttribute(pos, i0);
    const p1 = new THREE.Vector3().fromBufferAttribute(pos, i1);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    segs.push({ a: p0, b: p1, d: mid.distanceTo(origin) + rng() * 0.03 });
  }
  segs.sort((x, y) => x.d - y.d);
  const cPos: number[] = [];
  const cIdx: number[] = [];
  const width = 0.0065;
  segs.forEach((s, i) => {
    const n = s.a.clone().add(s.b).multiplyScalar(0.5).sub(center).normalize();
    const along = s.b.clone().sub(s.a).normalize();
    const side = new THREE.Vector3().crossVectors(along, n).normalize().multiplyScalar(width);
    const lift = (v: THREE.Vector3) => v.clone().sub(center).multiplyScalar(1.012).add(center);
    const a0 = lift(s.a).add(side);
    const a1 = lift(s.a).sub(side);
    const b0 = lift(s.b).add(side);
    const b1 = lift(s.b).sub(side);
    cPos.push(a0.x, a0.y, a0.z, a1.x, a1.y, a1.z, b0.x, b0.y, b0.z, b1.x, b1.y, b1.z);
    const o = i * 4;
    cIdx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  });
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
  cg.setIndex(cIdx);
  const crackMat = new THREE.MeshBasicMaterial({ color: '#5a4636', side: THREE.DoubleSide, toneMapped: false });
  const cracks = new THREE.Mesh(cg, crackMat);
  cracks.geometry.setDrawRange(0, 0);
  shell.add(cracks);
  lathe.dispose();

  // Inner light
  const glowColor = new THREE.Color(a.glowColor);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0, toneMapped: false }));
  inner.position.copy(center);
  root.add(inner);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDotTexture(), color: glowColor, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(center);
  halo.scale.setScalar(1.6);
  root.add(halo);
  const light = new THREE.PointLight(glowColor, 0, 4, 1.6);
  light.position.copy(center);
  root.add(light);

  const crackCount = cIdx.length;
  const model: EggModel = {
    root, shell, pieces, cracks, crackCount, inner, halo, light, outerMat, innerMat, crackMat, height: H, glowColor,
    update(v) {
      // tremble & idle wobble
      const tr = v.tremble;
      const wob = v.idle ? Math.sin(v.t * 1.3) * 0.03 : 0;
      const shake = tr > 0 && !v.opened ? tr * (Math.sin(v.t * 37) * 0.07 + Math.sin(v.t * 23) * 0.05) * (0.6 + 0.4 * Math.max(0, Math.sin(v.t * 3.1))) : 0;
      shell.rotation.z = shake + wob;
      shell.rotation.x = tr > 0 && !v.opened ? tr * Math.sin(v.t * 29 + 1) * 0.05 : 0;
      shell.position.y = tr > 0 && !v.opened ? Math.max(0, Math.sin(v.t * 13)) * 0.02 * tr : 0;
      // glow
      outerMat.emissiveIntensity = v.glow * 0.28 + v.light * 0.25 + (v.idle ? 0.06 + 0.04 * Math.sin(v.t * 2) : 0);
      innerMat.emissiveIntensity = 0.3 + v.light * 1.2;
      (inner.material as THREE.MeshBasicMaterial).opacity = v.opened ? Math.max(0, 0.9 - v.sinceBurst * 2.5) : v.light * 0.95;
      inner.scale.setScalar(1 + v.light * 0.15 + (v.opened ? Math.min(0.5, v.sinceBurst * 1.5) : 0));
      (halo.material as THREE.SpriteMaterial).opacity = Math.max(0, (v.glow * 0.35 + v.light * 0.5) * (v.opened ? Math.max(0, 1 - v.sinceBurst * 0.8) : 1) + (v.idle ? 0.18 + 0.08 * Math.sin(v.t * 2) : 0));
      halo.scale.setScalar(1.2 + v.glow * 0.5 + v.light * 0.6 + (v.opened ? Math.min(0.6, v.sinceBurst * 0.6) : 0));
      light.intensity = (v.glow * 1.2 + v.light * 4) * (v.opened ? Math.max(0, 1 - v.sinceBurst * 0.4) : 1) + (v.idle ? 0.35 : 0);
      // cracks spread
      const shown = Math.floor(Math.pow(v.crack, 1.25) * (crackCount / 6)) * 6;
      cracks.geometry.setDrawRange(0, shown);
      crackMat.color.set('#4a3a2e').lerp(glowColor, Math.min(1, v.light * 1.2 + v.crack * 0.25));
      cracks.visible = !v.opened;
      // pieces: hairline gaps, then burst
      const gap = v.crack * 0.0035 + v.light * 0.012;
      for (const p of pieces) {
        if (!v.opened) {
          p.mesh.position.copy(p.home).addScaledVector(p.dir, gap);
          p.mesh.rotation.set(0, 0, 0);
          p.launched = false;
          p.grounded = false;
          continue;
        }
        if (p.isTop) {
          if (!p.launched) {
            p.launched = true;
            p.vel.copy(p.dir).multiplyScalar(1.1 + Math.random() * 1.3);
            p.vel.y = 1.6 + Math.random() * 1.6;
            p.angVel.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
          }
          if (!p.grounded) {
            const dt = Math.min(0.05, v.dt);
            p.vel.y -= 7.5 * dt;
            p.mesh.position.addScaledVector(p.vel, dt);
            p.mesh.rotation.x += p.angVel.x * dt;
            p.mesh.rotation.y += p.angVel.y * dt;
            p.mesh.rotation.z += p.angVel.z * dt;
            if (p.mesh.position.y < 0.02) {
              p.mesh.position.y = 0.02;
              if (Math.abs(p.vel.y) > 0.6) {
                p.vel.y *= -0.35;
                p.vel.x *= 0.6;
                p.vel.z *= 0.6;
                p.angVel.multiplyScalar(0.5);
              } else {
                p.grounded = true;
                p.mesh.rotation.x = Math.round(p.mesh.rotation.x / Math.PI) * Math.PI + 0.3;
              }
            }
          }
        } else {
          // bottom cup petals open outward slightly
          const open = Math.min(1, v.sinceBurst * 3);
          p.mesh.position.copy(p.home).addScaledVector(p.dir, 0.02 * open);
          p.mesh.rotation.set(p.dir.z * 0.25 * open, 0, -p.dir.x * 0.25 * open);
        }
        // fragments fade after a while
        if (p.isTop) {
          const fade = Math.max(0, Math.min(1, (v.sinceBurst - 7) / 2));
          p.mesh.scale.setScalar(Math.max(0.001, 1 - fade));
        }
      }
    },
    setOpenedStatic() {
      for (const p of pieces) {
        if (p.isTop) p.mesh.visible = false;
        else {
          p.mesh.position.copy(p.home).addScaledVector(p.dir, 0.02);
          p.mesh.rotation.set(p.dir.z * 0.25, 0, -p.dir.x * 0.25);
        }
      }
      cracks.visible = false;
      inner.visible = false;
      halo.visible = false;
      light.intensity = 0;
      light.visible = false;
      outerMat.emissiveIntensity = 0;
      innerMat.emissiveIntensity = 0.1;
    },
    dispose() {
      for (const p of pieces) (p.mesh.children[0] as THREE.Mesh).geometry.dispose();
      cg.dispose();
      outerMat.dispose();
      innerMat.dispose();
      crackMat.dispose();
      (inner.material as THREE.Material).dispose();
      inner.geometry.dispose();
      (halo.material as THREE.Material).dispose();
      light.dispose();
    },
  };
  return model;
}
