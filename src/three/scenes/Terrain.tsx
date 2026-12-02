import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { heightAt, walkSd, POND, CLOUD_POOL, SHADOW_POOL, CLOUD_BOUNDS, SHADOW_BOUNDS, streamX, STREAM_RANGE, WORLD_BOUNDS } from '../../game/world/WorldManager';
import { ZONES, CLOUD_ZONES, SHADOW_ZONES, type Zone } from '../../data/worldAreas';
import { paintGroundMaterial, paintUniforms } from '../painterly/strokes';
import { sky } from '../painterly/timeOfDay';

function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Distance to the centre-lines of the capsule paths (worn dirt paths). */
function pathDist(x: number, z: number, zones: Zone[] = ZONES): number {
  let d = Infinity;
  for (const zn of zones) {
    if (zn.kind !== 'capsule') continue;
    const abx = zn.bx - zn.ax;
    const abz = zn.bz - zn.az;
    const t = Math.max(0, Math.min(1, ((x - zn.ax) * abx + (z - zn.az) * abz) / (abx * abx + abz * abz)));
    d = Math.min(d, Math.hypot(x - (zn.ax + abx * t), z - (zn.az + abz * t)));
  }
  return d;
}

const C = (h: string) => new THREE.Color(h);
// one shared palette (meadowGreen / meadowLight) so near ground, hills and far fields read as one picture
const GRASS_A = C('#8DBE5E');
const GRASS_B = C('#B4D46E');
const GRASS_SHADE = C('#6FA35F');
const HILL = C('#79A95E');
const PATH = C('#E0C99A');
const SAND = C('#ECD9A8');
const GROVE = C('#5E9377');
const CRYSTAL = C('#9DB7C4');
const ANCIENT = C('#8FA582');

export function terrainColor(x: number, z: number, h: number, sd: number, out: THREE.Color): THREE.Color {
  const n = Math.sin(x * 0.45) * Math.cos(z * 0.37) * 0.5 + 0.5;
  out.copy(GRASS_A).lerp(GRASS_B, n * 0.7);
  // meadow sun patch
  const sun = Math.exp(-((x - 4.5) ** 2 + (z - 6.8) ** 2) / 20);
  out.lerp(C('#C8DC74'), sun * 0.55);
  // broad painted light & shade patches across the meadow
  const wash = Math.sin(x * 0.14 + z * 0.08) * Math.cos(z * 0.12 - x * 0.05);
  out.lerp(wash > 0 ? C('#B8D46A') : C('#6E9E58'), Math.abs(wash) * 0.35);
  // grove shade
  const grove = Math.exp(-((x + 16.2) ** 2 + (z - 23.2) ** 2) / 38);
  out.lerp(GROVE, grove * 0.75);
  const crystal = Math.exp(-((x - 20.6) ** 2 + (z - 29.4) ** 2) / 32);
  out.lerp(CRYSTAL, crystal * 0.55);
  const ancient = Math.exp(-((x + 13.4) ** 2 + (z - 37.2) ** 2) / 36);
  out.lerp(ANCIENT, ancient * 0.5);
  // worn paths
  const pd = pathDist(x, z);
  out.lerp(PATH, (1 - smooth(0.35, 1.35, pd)) * 0.55 * (sd < 0 ? 1 : 0.3));
  // pond shore
  const dp = Math.hypot(x - POND.x, z - POND.z);
  out.lerp(SAND, (1 - smooth(POND.r - 0.2, POND.r + 0.9, dp)) * 0.85);
  // grassy island rim blending to warm soil & cliff rock on the drop-off
  if (sd > 0) {
    out.lerp(HILL, smooth(0, 1.5, sd) * 0.55).lerp(C('#A68C72'), smooth(1.7, 3.6, sd) * 0.92);
  }
  out.lerp(GRASS_SHADE, smooth(-1, 0.5, h < -0.1 ? 1 : 0) * 0.15);
  return out;
}

export function Terrain({ onGroundClick, onGroundMove, segments }: { onGroundClick: (p: THREE.Vector3, e: ThreeEvent<MouseEvent>) => void; onGroundMove: (p: THREE.Vector3) => void; segments: number }) {
  const geometry = useMemo(() => {
    const w = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
    const d = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;
    const g = new THREE.PlaneGeometry(w, d, segments, Math.round((segments * d) / w));
    g.rotateX(-Math.PI / 2);
    g.translate(WORLD_BOUNDS.minX + w / 2, 0, WORLD_BOUNDS.minZ + d / 2);
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      terrainColor(x, z, h, walkSd(x, z), col);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [segments]);
  const mat = useMemo(() => paintGroundMaterial(new THREE.MeshLambertMaterial({ vertexColors: true })), []);
  // A coarse, never-rendered copy of the terrain is used for pointer picking (much cheaper raycasts).
  const pick = useMemo(() => {
    const w = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
    const d = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;
    const g = new THREE.PlaneGeometry(w, d, 70, Math.round((70 * d) / w));
    g.rotateX(-Math.PI / 2);
    g.translate(WORLD_BOUNDS.minX + w / 2, 0, WORLD_BOUNDS.minZ + d / 2);
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    g.computeBoundingSphere();
    return g;
  }, []);
  const pickMat = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), []);
  return (
    <group>
      <mesh geometry={geometry} material={mat} receiveShadow />
      <mesh
        geometry={pick}
        material={pickMat}
        onClick={(e) => {
          if (e.delta > 8) return;
          onGroundClick(e.point, e);
        }}
        onPointerMove={(e) => onGroundMove(e.point)}
      />
      <Pond />
      <Stream />
      <Waterfall />
      <IslandUnderside />
      <SubIslandTerrain
        kind="cloud"
        bounds={CLOUD_BOUNDS}
        zones={CLOUD_ZONES}
        pool={CLOUD_POOL}
        center={[-67, 27]}
        onGroundClick={onGroundClick}
        onGroundMove={onGroundMove}
      />
      <SubIslandTerrain
        kind="shadow"
        bounds={SHADOW_BOUNDS}
        zones={SHADOW_ZONES}
        pool={SHADOW_POOL}
        center={[67, 26]}
        onGroundClick={onGroundClick}
        onGroundMove={onGroundMove}
      />
    </group>
  );
}

function SubIslandTerrain({
  kind,
  bounds,
  zones,
  pool,
  center,
  onGroundClick,
  onGroundMove,
}: {
  kind: 'cloud' | 'shadow';
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  zones: Zone[];
  pool: { x: number; z: number; r: number; level: number };
  center: [number, number];
  onGroundClick: (p: THREE.Vector3, e: ThreeEvent<MouseEvent>) => void;
  onGroundMove: (p: THREE.Vector3) => void;
}) {
  const { geometry, pick, undersideGeo } = useMemo(() => {
    const w = bounds.maxX - bounds.minX;
    const d = bounds.maxZ - bounds.minZ;
    const segs = 68;
    const g = new THREE.PlaneGeometry(w, d, segs, Math.round((segs * d) / w));
    g.rotateX(-Math.PI / 2);
    g.translate(bounds.minX + w / 2, 0, bounds.minZ + d / 2);
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    const aCol = kind === 'cloud' ? C('#9ED7CF') : C('#4B4374');
    const bCol = kind === 'cloud' ? C('#D6F2E8') : C('#6B5A96');
    const pathCol = kind === 'cloud' ? C('#F2F6FA') : C('#8F7EB8');
    const shrineCol = kind === 'cloud' ? C('#EAF4FF') : C('#362C54');
    const rimCol = kind === 'cloud' ? C('#BDD5E6') : C('#433860');
    const cliffCol = kind === 'cloud' ? C('#A4B8CE') : C('#2F2842');
    const sandCol = kind === 'cloud' ? C('#E8F5FA') : C('#7D71A8');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = heightAt(x, z);
      const sd = walkSd(x, z);
      pos.setY(i, h);
      const n = Math.sin(x * 0.42) * Math.cos(z * 0.35) * 0.5 + 0.5;
      col.copy(aCol).lerp(bCol, n * 0.65);
      const shrineD = kind === 'cloud' ? Math.hypot(x + 78, z - 29.5) : Math.hypot(x - 78, z - 22.5);
      col.lerp(shrineCol, Math.exp(-(shrineD * shrineD) / 22) * 0.6);
      const pd = pathDist(x, z, zones);
      col.lerp(pathCol, (1 - smooth(0.35, 1.35, pd)) * 0.55 * (sd < 0 ? 1 : 0.3));
      const dp = Math.hypot(x - pool.x, z - pool.z);
      col.lerp(sandCol, (1 - smooth(pool.r - 0.2, pool.r + 0.9, dp)) * 0.85);
      if (sd > 0) {
        col.lerp(rimCol, smooth(0, 1.4, sd) * 0.65).lerp(cliffCol, smooth(1.6, 3.6, sd) * 0.95);
      }
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();

    const p = new THREE.PlaneGeometry(w, d, 44, Math.round((44 * d) / w));
    p.rotateX(-Math.PI / 2);
    p.translate(bounds.minX + w / 2, 0, bounds.minZ + d / 2);
    const ppos = p.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < ppos.count; i++) ppos.setY(i, heightAt(ppos.getX(i), ppos.getZ(i)));
    p.computeBoundingSphere();

    // Tapered floating island underside
    const [cx, cz] = center;
    const baseH = kind === 'cloud' ? 11.5 : 8.5;
    const radialSegs = 56;
    const rings = [
      { yScale: 0, rScale: 1.0, yBase: baseH },
      { yScale: 0.2, rScale: 0.94, yBase: baseH - 3.2 },
      { yScale: 0.45, rScale: 0.76, yBase: baseH - 7.5 },
      { yScale: 0.72, rScale: 0.48, yBase: baseH - 12.2 },
      { yScale: 1.0, rScale: 0.06, yBase: baseH - 16.5 },
    ];
    const rimPts: { dx: number; dz: number; y: number }[] = [];
    for (let i = 0; i < radialSegs; i++) {
      const ang = (i / radialSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      let edgeR = 8;
      for (let r = 24; r >= 4; r -= 0.4) {
        if (walkSd(cx + cos * r, cz + sin * r) <= 2.2) {
          edgeR = r;
          break;
        }
      }
      const ex = cx + cos * edgeR;
      const ez = cz + sin * edgeR;
      rimPts.push({ dx: ex - cx, dz: ez - cz, y: heightAt(ex, ez) - 0.12 });
    }
    const upos: number[] = [];
    const ucols: number[] = [];
    const uidx: number[] = [];
    const tCol = kind === 'cloud' ? C('#B5C6D8') : C('#483E63');
    const mCol = kind === 'cloud' ? C('#8FA2BA') : C('#2F2846');
    const tipCol = kind === 'cloud' ? C('#6D7B94') : C('#1E1A2E');
    for (let r = 0; r < rings.length; r++) {
      const ring = rings[r];
      for (let i = 0; i <= radialSegs; i++) {
        const pt = rimPts[i % radialSegs];
        const ang = (i / radialSegs) * Math.PI * 2;
        const crag = r === 0 ? 1 : 1 + 0.08 * Math.sin(ang * 6 + r * 1.3);
        upos.push(cx + pt.dx * ring.rScale * crag, r === 0 ? pt.y : pt.y * (1 - ring.yScale) + ring.yBase + Math.sin(ang * 5 + r) * 0.55 * ring.yScale, cz + pt.dz * ring.rScale * crag);
        col.copy(tCol).lerp(mCol, smooth(0, 2, r)).lerp(tipCol, smooth(2, 4, r));
        ucols.push(col.r, col.g, col.b);
      }
    }
    const stride = radialSegs + 1;
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < radialSegs; i++) {
        const a = r * stride + i;
        uidx.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride);
      }
    }
    const ug = new THREE.BufferGeometry();
    ug.setAttribute('position', new THREE.Float32BufferAttribute(upos, 3));
    ug.setAttribute('color', new THREE.Float32BufferAttribute(ucols, 3));
    ug.setIndex(uidx);
    ug.computeVertexNormals();

    return { geometry: g, pick: p, undersideGeo: ug };
  }, [kind, bounds, zones, pool, center]);

  const mat = useMemo(() => paintGroundMaterial(new THREE.MeshLambertMaterial({ vertexColors: true })), []);
  const pickMat = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), []);
  const poolMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: kind === 'cloud' ? '#8BD8F2' : '#735CC4',
        emissive: kind === 'cloud' ? '#6CC4EA' : '#533AA6',
        emissiveIntensity: kind === 'cloud' ? 0.3 : 0.45,
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88,
      }),
    [kind],
  );

  return (
    <group>
      <mesh geometry={geometry} material={mat} receiveShadow />
      <mesh geometry={undersideGeo}>
        <meshStandardMaterial vertexColors roughness={0.94} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh
        geometry={pick}
        material={pickMat}
        onClick={(e) => {
          if (e.delta > 8) return;
          onGroundClick(e.point, e);
        }}
        onPointerMove={(e) => onGroundMove(e.point)}
      />
      <mesh position={[pool.x, pool.level, pool.z]} rotation-x={-Math.PI / 2} material={poolMat}>
        <circleGeometry args={[pool.r + 0.65, 36]} />
      </mesh>
    </group>
  );
}

function IslandUnderside() {
  const cliffGeo = useMemo(() => {
    const cx = 0.5;
    const cz = 17.5;
    const radialSegs = 72;
    const rings = [
      { yScale: 0, rScale: 1.0, yBase: 0 },
      { yScale: 0.16, rScale: 0.96, yBase: -3.4 },
      { yScale: 0.38, rScale: 0.82, yBase: -8.2 },
      { yScale: 0.64, rScale: 0.58, yBase: -13.4 },
      { yScale: 0.88, rScale: 0.28, yBase: -18.2 },
      { yScale: 1.0, rScale: 0.05, yBase: -21.5 },
    ];
    // Find outer cliff edge along each ray around the island center
    const rimPts: { dx: number; dz: number; y: number }[] = [];
    for (let i = 0; i < radialSegs; i++) {
      const ang = (i / radialSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      let edgeR = 12;
      for (let r = 36; r >= 6; r -= 0.4) {
        const px = cx + cos * r;
        const pz = cz + sin * r;
        if (walkSd(px, pz) <= 2.3) {
          edgeR = r;
          break;
        }
      }
      const ex = cx + cos * edgeR;
      const ez = cz + sin * edgeR;
      rimPts.push({ dx: ex - cx, dz: ez - cz, y: heightAt(ex, ez) - 0.15 });
    }

    const pos: number[] = [];
    const colors: number[] = [];
    const idx: number[] = [];
    const rimCol = new THREE.Color('#7CA45E');
    const topCol = new THREE.Color('#B59A7D');
    const midCol = new THREE.Color('#987C68');
    const tipCol = new THREE.Color('#696068');
    const col = new THREE.Color();

    for (let r = 0; r < rings.length; r++) {
      const ring = rings[r];
      for (let i = 0; i <= radialSegs; i++) {
        const p = rimPts[i % radialSegs];
        const ang = (i / radialSegs) * Math.PI * 2;
        const crag = r === 0 ? 1 : 1 + 0.09 * Math.sin(ang * 7 + r * 1.4) + 0.05 * Math.cos(ang * 13 - r * 0.9);
        const x = cx + p.dx * ring.rScale * crag;
        const z = cz + p.dz * ring.rScale * crag;
        const y = r === 0 ? p.y : p.y * (1 - ring.yScale) + ring.yBase + Math.sin(ang * 5 + r) * 0.7 * ring.yScale;
        pos.push(x, y, z);

        if (r === 0) col.copy(rimCol).lerp(topCol, 0.55);
        else if (r === 1) col.copy(topCol);
        else col.copy(topCol).lerp(midCol, smooth(1, 3, r)).lerp(tipCol, smooth(3, 5, r));
        colors.push(col.r, col.g, col.b);
      }
    }
    const stride = radialSegs + 1;
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < radialSegs; i++) {
        const a = r * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);

  const clouds = useMemo(
    () => [
      { pos: [-35, -4.5, 10] as [number, number, number], s: 1.15, phase: 0.2 },
      { pos: [36, -3.2, 24] as [number, number, number], s: 1.25, phase: 1.8 },
      { pos: [-26, -6.5, 45] as [number, number, number], s: 1.35, phase: 3.1 },
      { pos: [28, -4.2, -14] as [number, number, number], s: 1.1, phase: 4.5 },
      { pos: [0, -9.5, -22] as [number, number, number], s: 1.4, phase: 2.6 },
    ],
    [],
  );

  const cloudRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    cloudRef.current?.children.forEach((ch, idx) => {
      const c = clouds[idx];
      if (!c) return;
      ch.position.y = c.pos[1] + Math.sin(clock.elapsedTime * 0.25 + c.phase) * 0.75;
    });
  });

  return (
    <group>
      <mesh geometry={cliffGeo}>
        <meshStandardMaterial vertexColors roughness={0.94} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      <group ref={cloudRef}>
        {clouds.map((c, idx) => (
          <group key={idx} position={c.pos} scale={c.s}>
            {[
              [0, 0, 0, 4.4],
              [-3.1, -0.35, 0.7, 3.2],
              [3.3, -0.45, -0.5, 3.4],
              [0.5, 1.0, 0.35, 2.9],
            ].map(([x, y, z, r], j) => (
              <mesh key={j} position={[x, y, z]} scale={[1.25, 0.72, 1]}>
                <sphereGeometry args={[r, 14, 10]} />
                <meshStandardMaterial color="#FAFBFD" roughness={0.95} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}

function Waterfall() {
  const { geo, mat } = useMemo(() => {
    const z0 = STREAM_RANGE[0];
    const x0 = streamX(z0);
    const y0 = heightAt(x0, z0) + 0.04;
    const pts: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = y0 - t * t * 14.0 - t * 1.4;
      const z = z0 - Math.sin(t * Math.PI * 0.48) * 2.1;
      const w = 0.56 + t * 0.42;
      pts.push(x0 - w, y, z, x0 + w, y, z);
      uvs.push(0, t * 4, 1, t * 4);
      if (i < steps) {
        const o = i * 2;
        idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { time: { value: 0 } },
      vertexShader: waterVertex,
      fragmentShader: `uniform float time; varying vec2 vUv;
        void main(){
          float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
          float streak = sin(vUv.y * 8.0 - time * 6.5 + sin(vUv.x * 14.0) * 0.9) * 0.5 + 0.5;
          float fade = 1.0 - smoothstep(2.6, 4.0, vUv.y);
          vec3 c = mix(vec3(0.45, 0.78, 0.86), vec3(0.92, 0.98, 1.0), streak * 0.55 + (1.0 - edge) * 0.35);
          gl_FragColor = vec4(c, edge * fade * 0.88);
          #include <colorspace_fragment>
        }`,
    });
    return { geo: g, mat: m };
  }, []);
  useFrame((_, dt) => {
    mat.uniforms.time.value += dt;
  });
  return <mesh geometry={geo} material={mat} renderOrder={2} />;
}

const waterVertex = `varying vec2 vUv; varying vec3 vWorld; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

function Pond() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        uniforms: { time: { value: 0 }, deep: { value: new THREE.Color('#3F8FB0') }, mid: { value: new THREE.Color('#6DBBC8') }, shallow: { value: new THREE.Color('#B9E4D8') }, skyCol: { value: sky.skyMid }, sunDir: { value: sky.sunDir } },
        vertexShader: waterVertex,
        fragmentShader: `uniform float time; uniform vec3 deep; uniform vec3 mid; uniform vec3 shallow; uniform vec3 skyCol; uniform vec3 sunDir; varying vec2 vUv; varying vec3 vWorld;
          void main(){
            float r = length(vUv - 0.5) * 2.0;
            // painted colour bands from the deep middle to the bright shallows
            vec3 c = mix(deep, mid, smoothstep(0.2, 0.55, r));
            c = mix(c, shallow, smoothstep(0.62, 0.8, r));
            // soft sky reflection on the far side
            vec3 v = normalize(cameraPosition - vWorld);
            float fres = pow(1.0 - max(v.y, 0.0), 3.0);
            c = mix(c, skyCol, fres * 0.45);
            // stylised glints: elongated wavelets catching the sun
            float w = sin(vWorld.x * 2.2 + sin(vWorld.z * 1.3 + time * 0.7) * 1.4 + time * 0.9) * sin(vWorld.z * 3.1 - time * 0.6);
            float glint = smoothstep(0.86, 0.95, w) * (0.5 + 0.5 * max(0.0, sunDir.y));
            c = mix(c, vec3(1.0), glint * 0.55);
            // shoreline foam ring that breathes slowly
            float foam = smoothstep(0.78, 0.84, r + sin(atan(vUv.y - 0.5, vUv.x - 0.5) * 9.0 + time * 0.8) * 0.012) * (1.0 - smoothstep(0.86, 0.92, r));
            c = mix(c, vec3(0.97, 0.99, 0.96), foam * 0.75);
            float alpha = mix(0.94, 0.0, smoothstep(0.9, 1.0, r));
            gl_FragColor = vec4(c, alpha);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useFrame((_, dt) => {
    mat.uniforms.time.value += dt;
    paintUniforms.uTime.value += dt;
  });
  return (
    <group position={[POND.x, POND.level, POND.z]}>
      <mesh rotation-x={-Math.PI / 2} material={mat} renderOrder={1}>
        <circleGeometry args={[POND.r + 1.1, 48]} />
      </mesh>
      <LilyPads />
    </group>
  );
}

function LilyPads() {
  const pads = useMemo(() => [[-0.85, 0.45, 0.28], [0.95, -0.55, 0.23], [0.2, 1.25, 0.2], [-0.4, -1.15, 0.26], [1.45, 0.75, 0.18]], []);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((c, i) => {
      c.position.y = 0.02 + Math.sin(clock.elapsedTime * 0.8 + i) * 0.01;
      c.rotation.y = Math.sin(clock.elapsedTime * 0.2 + i) * 0.2;
    });
  });
  return (
    <group ref={ref}>
      {pads.map(([x, z, r], i) => (
        <group key={i} position={[x, 0.02, z]}>
          <mesh rotation-x={-Math.PI / 2}>
            <circleGeometry args={[r, 18, 0.3, Math.PI * 2 - 0.5]} />
            <meshStandardMaterial color="#7DB36F" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          {i % 2 === 0 && (
            <mesh position={[0.05, 0.05, 0.02]}>
              <sphereGeometry args={[0.06, 10, 8]} />
              <meshStandardMaterial color="#F4B6C6" roughness={0.5} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

function Stream() {
  const { geometry, mat } = useMemo(() => {
    const pts: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const steps = 90;
    const [z0, z1] = STREAM_RANGE;
    for (let i = 0; i <= steps; i++) {
      const z = z0 + ((z1 - z0) * i) / steps;
      const x = streamX(z);
      const w = 0.55 + 0.15 * Math.sin(z * 0.5);
      for (const s of [-1, 1]) {
        const px = x + s * w;
        pts.push(px, heightAt(px, z) * 0 + Math.min(heightAt(x, z), heightAt(px, z)) + 0.04, z);
        uvs.push(s < 0 ? 0 : 1, (i / steps) * 20);
      }
      if (i < steps) {
        const o = i * 2;
        idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader: waterVertex,
      fragmentShader: `uniform float time; varying vec2 vUv; varying vec3 vWorld;
        void main(){
          float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
          float flow = sin(vUv.y*6.0 - time*3.0 + sin(vUv.x*9.0)*0.8)*0.5+0.5;
          vec3 c = mix(vec3(0.27,0.6,0.7), vec3(0.62,0.86,0.86), flow*0.45 + (1.0-edge)*0.55);
          c = mix(c, vec3(1.0), smoothstep(0.9, 0.98, flow) * edge * 0.45);
          gl_FragColor = vec4(c, edge*0.9);
          #include <colorspace_fragment>
        }`,
    });
    return { geometry: g, mat: m };
  }, []);
  useFrame((_, dt) => {
    mat.uniforms.time.value += dt;
  });
  return <mesh geometry={geometry} material={mat} renderOrder={1} />;
}
