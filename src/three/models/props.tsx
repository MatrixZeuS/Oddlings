import { useMemo } from 'react';
import * as THREE from 'three';
import { createRng } from '../../utils/random';
import { mixHex } from '../../utils/color';
import { isSoftwareGl } from '../utils/webgl';

/** Shared, reusable prop pieces for the hand-authored landmarks. */

export function Mushroom({ position, scale = 1, cap = '#E9A9A2', spots = true, glow = false, tilt = 0 }: { position: [number, number, number]; scale?: number; cap?: string; spots?: boolean; glow?: boolean; tilt?: number }) {
  const spotPos = useMemo(() => {
    const rng = createRng(Math.round(position[0] * 100 + position[2] * 7));
    return Array.from({ length: 6 }, () => {
      const a = rng() * Math.PI * 2;
      const r = 0.15 + rng() * 0.45;
      return [Math.cos(a) * r, 0.42 + (0.55 - r) * 0.45, Math.sin(a) * r, 0.05 + rng() * 0.05] as const;
    });
  }, [position]);
  return (
    <group position={position} scale={scale} rotation={[tilt, 0, tilt * 0.5]}>
      <mesh castShadow position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.13, 0.18, 0.5, 12]} />
        <meshStandardMaterial color="#F6F1E8" roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0, 0.46, 0]} scale={[1, 0.62, 1]}>
        <sphereGeometry args={[0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={cap} roughness={0.55} emissive={glow ? cap : '#000'} emissiveIntensity={glow ? 0.35 : 0} />
      </mesh>
      <mesh position={[0, 0.46, 0]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[0.55, 24]} />
        <meshStandardMaterial color={mixHex(cap, '#F6F1E8', 0.6)} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {spots &&
        spotPos.map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[r, 8, 6]} />
            <meshStandardMaterial color="#FFFDF6" roughness={0.6} emissive={glow ? '#FFFFFF' : '#000'} emissiveIntensity={glow ? 0.3 : 0} />
          </mesh>
        ))}
    </group>
  );
}

/** A big stylised tree with exposed, curling roots. */
export function RootTree({ position, scale = 1, canopy = '#86B97C', seed = 1, hollow = false }: { position: [number, number, number]; scale?: number; canopy?: string; seed?: number; hollow?: boolean }) {
  const { roots, blobs } = useMemo(() => {
    const rng = createRng(seed);
    const roots: THREE.TubeGeometry[] = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng() * 0.4;
      const len = 1.6 + rng() * 1.4;
      const pts = [
        new THREE.Vector3(Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5),
        new THREE.Vector3(Math.cos(a) * 1.0, 0.55 + rng() * 0.3, Math.sin(a) * 1.0),
        new THREE.Vector3(Math.cos(a + 0.2) * (1 + len * 0.5), 0.35 + rng() * 0.25, Math.sin(a + 0.2) * (1 + len * 0.5)),
        new THREE.Vector3(Math.cos(a + 0.3) * (1 + len), -0.05, Math.sin(a + 0.3) * (1 + len)),
      ];
      roots.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.16 + rng() * 0.08, 8));
    }
    const blobs: [number, number, number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const a = rng() * Math.PI * 2;
      const r = i === 0 ? 0 : 1.2 + rng() * 1.3;
      blobs.push([Math.cos(a) * r, 5.2 + rng() * 1.6 - r * 0.25, Math.sin(a) * r, 1.5 + rng() * 0.9]);
    }
    return { roots, blobs };
  }, [seed]);
  const bark = '#8C6F5A';
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 2.4, 0]}>
        <cylinderGeometry args={[0.55, 1.0, 4.8, 12]} />
        <meshStandardMaterial color={bark} roughness={0.95} />
      </mesh>
      {hollow && (
        <mesh position={[-0.45, 0.65, 0.72]} rotation-y={-0.6}>
          <circleGeometry args={[0.42, 20]} />
          <meshStandardMaterial color="#3E3128" roughness={1} />
        </mesh>
      )}
      {roots.map((g, i) => (
        <mesh key={i} geometry={g} castShadow receiveShadow>
          <meshStandardMaterial color={bark} roughness={0.95} />
        </mesh>
      ))}
      {blobs.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[s, s * 0.82, s]} castShadow>
          <icosahedronGeometry args={[1, 2]} />
          <meshStandardMaterial color={mixHex(canopy, i % 2 ? '#A9CF8E' : '#6FA57D', 0.25)} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/** Woven twig nest. */
export function Nest({ position, radius = 0.55, moss = '#9CC27D', seed = 3, glow }: { position: [number, number, number]; radius?: number; moss?: string; seed?: number; glow?: string }) {
  const twigs = useMemo(() => {
    const rng = createRng(seed);
    const up = new THREE.Vector3(0, 1, 0);
    return Array.from({ length: 34 }, (_, i) => {
      const a = (i / 34) * Math.PI * 2 + rng() * 0.3;
      // twigs lie along the rim (tangent), with a little random tilt
      const tangent = new THREE.Vector3(-Math.sin(a), (rng() - 0.5) * 0.5, Math.cos(a)).normalize();
      tangent.x += (rng() - 0.5) * 0.35;
      tangent.z += (rng() - 0.5) * 0.35;
      const q = new THREE.Quaternion().setFromUnitVectors(up, tangent.normalize());
      const e = new THREE.Euler().setFromQuaternion(q);
      return { a, y: 0.05 + rng() * 0.12, rot: [e.x, e.y, e.z] as [number, number, number], len: radius * (0.7 + rng() * 0.5), r: radius * (0.92 + rng() * 0.2) };
    });
  }, [seed, radius]);
  return (
    <group position={position}>
      <mesh receiveShadow position={[0, 0.03, 0]} scale={[1, 0.25, 1]}>
        <sphereGeometry args={[radius * 0.85, 20, 10]} />
        <meshStandardMaterial color={moss} roughness={1} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.1, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[radius, radius * 0.22, 10, 32]} />
        <meshStandardMaterial color="#B08B67" roughness={1} />
      </mesh>
      {twigs.map((t, i) => (
        <mesh key={i} position={[Math.cos(t.a) * t.r, t.y + 0.06, Math.sin(t.a) * t.r]} rotation={t.rot} castShadow>
          <cylinderGeometry args={[0.012, 0.016, t.len, 4]} />
          <meshStandardMaterial color={i % 3 ? '#9A7656' : '#C2A27E'} roughness={1} />
        </mesh>
      ))}
      {glow && (
        <pointLight position={[0, 0.4, 0]} color={glow} intensity={0.6} distance={3} />
      )}
    </group>
  );
}

function createSmoothBoulderGeometry(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 1 + 0.12 * Math.sin(x * 3.1 + y * 2.3) * Math.cos(z * 2.9 - x * 1.4) + 0.06 * Math.cos(y * 4.2 + z * 3.7);
    pos.setXYZ(i, x * n, y * n * (y < 0 ? 0.72 : 0.96), z * n);
  }
  g.computeVertexNormals();
  return g;
}

export function Rock({ position, scale = [1, 0.7, 1], color = '#B9B7AE', rotation = 0 }: { position: [number, number, number]; scale?: [number, number, number]; color?: string; rotation?: number }) {
  const geo = useMemo(createSmoothBoulderGeometry, []);
  return (
    <mesh geometry={geo} position={position} scale={scale} rotation-y={rotation} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.92} />
    </mesh>
  );
}

export function Crystal({ position, scale = 1, color = '#9FE7EA', rotation = [0, 0, 0] as [number, number, number] }: { position: [number, number, number]; scale?: number; color?: string; rotation?: [number, number, number] }) {
  const sw = isSoftwareGl();
  return (
    <mesh position={position} rotation={rotation} scale={[0.35 * scale, 1.1 * scale, 0.35 * scale]} castShadow>
      <octahedronGeometry args={[1, 0]} />
      <meshPhysicalMaterial
        color={color}
        roughness={0.12}
        transmission={sw ? 0 : 0.55}
        thickness={0.6}
        emissive={color}
        emissiveIntensity={0.45}
        transparent
        opacity={sw ? 0.78 : 0.92}
      />
    </mesh>
  );
}

export function Reeds({ position, count = 9, seed = 5 }: { position: [number, number, number]; count?: number; seed?: number }) {
  const reeds = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: count }, () => ({ x: (rng() - 0.5) * 1.2, z: (rng() - 0.5) * 1.2, h: 0.6 + rng() * 0.7, t: (rng() - 0.5) * 0.25 }));
  }, [count, seed]);
  return (
    <group position={position}>
      {reeds.map((r, i) => (
        <group key={i} position={[r.x, 0, r.z]} rotation-z={r.t}>
          <mesh position={[0, r.h / 2, 0]}>
            <cylinderGeometry args={[0.012, 0.02, r.h, 5]} />
            <meshStandardMaterial color="#7FA36A" roughness={0.9} />
          </mesh>
          {i % 2 === 0 && (
            <mesh position={[0, r.h, 0]}>
              <capsuleGeometry args={[0.03, 0.12, 4, 8]} />
              <meshStandardMaterial color="#8C6F5A" roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
