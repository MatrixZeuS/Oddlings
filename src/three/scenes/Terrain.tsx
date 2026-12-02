import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { heightAt, walkSd, POND, streamX, STREAM_RANGE, WORLD_BOUNDS } from '../../game/world/WorldManager';
import { ZONES } from '../../data/worldAreas';
import { paintGroundMaterial, paintUniforms } from '../painterly/strokes';
import { sky } from '../painterly/timeOfDay';

function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Distance to the centre-lines of the capsule paths (worn dirt paths). */
function pathDist(x: number, z: number): number {
  let d = Infinity;
  for (const zn of ZONES) {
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
const HILL_HIGH = C('#8FB36E');
const PATH = C('#E0C99A');
const SAND = C('#ECD9A8');
const GROVE = C('#5E9377');
const CRYSTAL = C('#9DB7C4');
const ANCIENT = C('#8FA582');

export function terrainColor(x: number, z: number, h: number, sd: number, out: THREE.Color): THREE.Color {
  const n = Math.sin(x * 0.45) * Math.cos(z * 0.37) * 0.5 + 0.5;
  out.copy(GRASS_A).lerp(GRASS_B, n * 0.7);
  // meadow sun patch
  const sun = Math.exp(-((x - 7) ** 2 + (z - 11) ** 2) / 40);
  out.lerp(C('#C8DC74'), sun * 0.55);
  // broad painted light & shade patches across the meadow
  const wash = Math.sin(x * 0.09 + z * 0.05) * Math.cos(z * 0.08 - x * 0.03);
  out.lerp(wash > 0 ? C('#B8D46A') : C('#6E9E58'), Math.abs(wash) * 0.35);
  // grove shade
  const grove = Math.exp(-((x + 27) ** 2 + (z - 38) ** 2) / 90);
  out.lerp(GROVE, grove * 0.75);
  const crystal = Math.exp(-((x - 35) ** 2 + (z - 50) ** 2) / 70);
  out.lerp(CRYSTAL, crystal * 0.55);
  const ancient = Math.exp(-((x + 22) ** 2 + (z - 62) ** 2) / 90);
  out.lerp(ANCIENT, ancient * 0.5);
  // worn paths
  const pd = pathDist(x, z);
  out.lerp(PATH, (1 - smooth(0.4, 1.6, pd)) * 0.55 * (sd < 0 ? 1 : 0.3));
  // pond shore
  const dp = Math.hypot(x - POND.x, z - POND.z);
  out.lerp(SAND, (1 - smooth(POND.r - 0.2, POND.r + 1.1, dp)) * 0.85);
  // hills beyond the walkable area
  if (sd > 0) out.lerp(HILL, smooth(0, 4, sd) * 0.7).lerp(HILL_HIGH, smooth(6, 16, sd) * 0.6);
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
      <IslandUnderside />
    </group>
  );
}

function IslandUnderside() {
  const cx = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) * 0.5;
  const cz = (WORLD_BOUNDS.minZ + WORLD_BOUNDS.maxZ) * 0.5;
  const cliffGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(68, 22, 34, 32, 4, true);
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const topCol = new THREE.Color('#B59A7D');
    const midCol = new THREE.Color('#9D826D');
    const tipCol = new THREE.Color('#6F666C');
    const col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = (y + 17) / 34; // 0 bottom .. 1 top rim
      const ang = Math.atan2(z, x);
      const ridge = 1 + 0.08 * Math.sin(ang * 5 + t * 3) + 0.05 * Math.cos(ang * 9 - t * 4);
      pos.setXYZ(i, x * ridge, y - Math.sin(ang * 3) * (1 - t) * 2.2, z * ridge);
      col.copy(tipCol).lerp(midCol, smooth(0.15, 0.65, t)).lerp(topCol, smooth(0.65, 1.0, t));
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  const clouds = useMemo(
    () => [
      { pos: [-78, -6, 12] as [number, number, number], s: 1.4, phase: 0.2 },
      { pos: [82, -4, 34] as [number, number, number], s: 1.6, phase: 1.8 },
      { pos: [-56, -8, 92] as [number, number, number], s: 1.8, phase: 3.1 },
      { pos: [64, -5, -24] as [number, number, number], s: 1.3, phase: 4.5 },
    ],
    [],
  );

  const cloudRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    cloudRef.current?.children.forEach((ch, idx) => {
      const c = clouds[idx];
      if (!c) return;
      ch.position.y = c.pos[1] + Math.sin(clock.elapsedTime * 0.25 + c.phase) * 0.9;
    });
  });

  return (
    <group>
      <mesh geometry={cliffGeo} position={[cx, -14.0, cz]} scale={[1.02, 1, 0.88]}>
        <meshStandardMaterial vertexColors roughness={0.94} metalness={0} />
      </mesh>
      <group ref={cloudRef}>
        {clouds.map((c, idx) => (
          <group key={idx} position={c.pos} scale={c.s}>
            {[
              [0, 0, 0, 5.2],
              [-3.6, -0.4, 0.8, 3.8],
              [3.9, -0.5, -0.6, 4.0],
              [0.6, 1.2, 0.4, 3.4],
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
  const pads = useMemo(() => [[-1.2, 0.6, 0.32], [1.4, -0.8, 0.26], [0.3, 1.8, 0.22], [-0.6, -1.7, 0.3], [2.1, 1.1, 0.2]], []);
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
