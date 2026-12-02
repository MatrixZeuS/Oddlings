import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { heightAt, isGateOpen } from '../../game/world/WorldManager';
import { GATES, type GateDef, BRIDGES, PORTALS, type PortalDef } from '../../data/worldAreas';
import { useGame } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { Crystal, Mushroom, Nest, Reeds, Rock, RootTree } from '../models/props';
import { createRng } from '../../utils/random';
import { softDotTexture } from '../materials/textures';
import { KitProp, preloadKit } from '../models/kitProps';
import { ForestProp, preloadForest } from '../models/forestProps';

preloadKit(['statue_obelisk', 'statue_column', 'statue_columnDamaged', 'statue_ring', 'bridge_woodRound', 'path_stoneCircle', 'stump_old', 'stump_roundDetailed', 'log_large', 'hanging_moss', 'rock_tallB', 'rock_tallE', 'mushroom_redGroup', 'lily_large']);
preloadForest();

const at = (x: number, z: number, dy = 0): [number, number, number] => [x, heightAt(x, z) + dy, z];

export function Landmarks() {
  return (
    <group>
      <FirstNestArea />
      <MeadowDetails />
      <FallenLog />
      <HollowRoots />
      <HomeClearing />
      <MushroomGrove />
      <CrystalHollow />
      <ForgottenNest />
      <CloudSkyIsleLandmarks />
      <ShadowIsleLandmarks />
      {PORTALS.map((p) => (
        <PortalGate key={p.id} portal={p} />
      ))}
      {GATES.map((g) => (
        <Gate key={g.id} gate={g} />
      ))}
    </group>
  );
}

function FirstNestArea() {
  return (
    <group>
      <RootTree position={at(1.9, 1.9, -0.2)} scale={0.58} seed={11} canopy="#8DBF7E" />
      <Nest position={at(0, 0, -0.03)} radius={0.48} seed={2} />
      <Mushroom position={at(-1.2, -0.8)} scale={0.26} cap="#F2CDBA" />
      <Mushroom position={at(-0.9, -1.1)} scale={0.18} cap="#F2CDBA" tilt={0.2} />
      <Mushroom position={at(-2.0, -3.2)} scale={0.32} cap="#E9A9A2" />
      <Mushroom position={at(-1.7, -3.6)} scale={0.21} cap="#E9A9A2" tilt={-0.2} />
      <Mushroom position={at(-2.2, 2.2)} scale={0.28} cap="#D9CEF1" />
      <Rock position={at(1.2, -1.1, 0.05)} scale={[0.32, 0.2, 0.28]} />
      <Rock position={at(-1.3, 0.9, 0.05)} scale={[0.25, 0.18, 0.22]} color="#C9C2B4" />
      <KitProp name="stump_old" position={at(-1.8, 1.8, -0.02)} scale={1.55} rotation={0.6} />
      <KitProp name="log_large" position={at(3.2, -2.0, -0.05)} scale={1.35} rotation={-0.4} />
      <KitProp name="mushroom_redGroup" position={at(-1.4, -1.8)} scale={1.2} rotation={1.2} tint="#F2CDBA" />
      <ForestProp name="elder-canopy-tree" position={at(4.8, -3.6, -0.08)} scale={0.95} rotation={0.8} tint="#A9D08A" />
      <ForestProp name="mossy-stump" position={at(-3.1, -1.2, -0.02)} scale={0.88} rotation={-0.6} />
      <ForestProp name="emerald-fern-cluster" position={at(-2.1, 1.0, -0.02)} scale={1.1} rotation={0.5} />
      <ForestProp name="woodland-shrub" position={at(2.8, 3.8, -0.03)} scale={1.05} rotation={1.1} />
      <ForestProp name="mossy-stepping-stone" position={at(-2.6, 4.1, -0.01)} scale={1.0} rotation={0.2} castShadow={false} />
    </group>
  );
}

function MeadowDetails() {
  return (
    <group>
      {/* Sunlit rocks (Sunstone) */}
      <Rock position={at(7.6, -0.9, 0.18)} scale={[1.05, 0.72, 0.9]} color="#D8C9A8" />
      <Rock position={at(8.8, -0.2, 0.05)} scale={[0.58, 0.42, 0.5]} color="#E0D3B4" rotation={1} />
      <Rock position={at(6.5, 0.8, 0.0)} scale={[0.42, 0.3, 0.38]} color="#E0D3B4" rotation={2} />
      {/* Pond reeds */}
      <Reeds position={at(-3.4, 6.2, -0.05)} seed={3} />
      <Reeds position={at(-7.6, 9.4, -0.05)} seed={8} count={11} />
      <Reeds position={at(-6.6, 5.4, -0.05)} seed={9} count={7} />
      <Rock position={at(-7.9, 6.8, 0.05)} scale={[0.5, 0.3, 0.44]} />
      <Mushroom position={at(6.2, 9.2)} scale={0.24} cap="#F3E39D" />
      <Mushroom position={at(-5.2, 2.8)} scale={0.28} cap="#E9A9A2" />
      {BRIDGES.map((b) => (
        <KitProp key={b.id} name="bridge_woodRound" position={at(b.x, b.z, -0.1)} rotation={-b.angle + Math.PI / 2} scale={[b.width / 1.04, 1.0, b.length / 1.04]} />
      ))}
      <KitProp name="stump_roundDetailed" position={at(-7.8, 5.8, -0.02)} scale={1.5} />
      <KitProp name="lily_large" position={[-6.3, -0.27, 8.6]} scale={1.3} rotation={0.4} castShadow={false} />
      <KitProp name="lily_large" position={[-4.4, -0.27, 6.9]} scale={1.1} rotation={2.1} castShadow={false} />
      <KitProp name="log_large" position={at(8.2, 8.8, -0.05)} scale={1.25} rotation={1.1} />
      <ForestProp name="young-canopy-tree" position={at(8.4, 12.6, -0.08)} scale={0.95} rotation={-0.7} tint="#A9D08A" />
      <ForestProp name="moss-crowned-boulder" position={at(9.2, 6.4, -0.05)} scale={0.85} rotation={0.4} />
      <ForestProp name="fallen-log" position={at(-8.6, 10.6, -0.04)} scale={0.85} rotation={0.9} />
      <ForestProp name="verdant-grass-crown" position={at(4.0, 5.6, -0.01)} scale={1.15} rotation={0.3} castShadow={false} />
      <ForestProp name="verdant-grass-crown" position={at(5.6, 8.2, -0.01)} scale={1.0} rotation={2.1} castShadow={false} />
    </group>
  );
}

function FallenLog() {
  const trailRevealed = useGame((s) => !!s.save.story.flags.trail_revealed);
  const ref = useRef<THREE.Group>(null);
  const motes = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (motes.current) motes.current.visible = !trailRevealed;
    motes.current?.children.forEach((m, i) => {
      m.position.y = 0.35 + Math.sin(clock.elapsedTime * 2 + i) * 0.05;
    });
  });
  const base = at(5.2, 15.3, 0.3);
  return (
    <group ref={ref}>
      <group position={base} rotation={[0, -0.32 + Math.PI / 2, 0]}>
        <mesh rotation-z={Math.PI / 2} castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.54, 3.8, 16, 1, true]} />
          <meshStandardMaterial color="#8C6F5A" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[1.9, 0, 0]} rotation-y={Math.PI / 2}>
          <ringGeometry args={[0.28, 0.54, 20]} />
          <meshStandardMaterial color="#C9A57F" roughness={1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-1.9, 0, 0]} rotation-y={Math.PI / 2}>
          <circleGeometry args={[0.52, 20]} />
          <meshStandardMaterial color="#C9A57F" roughness={1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[1.86, 0, 0]} rotation-y={Math.PI / 2}>
          <circleGeometry args={[0.28, 20]} />
          <meshStandardMaterial color="#2F2620" roughness={1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.42, 0]} scale={[1.75, 0.22, 0.44]}>
          <sphereGeometry args={[1, 16, 8]} />
          <meshStandardMaterial color="#8DB596" roughness={1} />
        </mesh>
        <Mushroom position={[-0.5, 0.44, 0.22]} scale={0.16} cap="#F2CDBA" />
        <Mushroom position={[-0.24, 0.44, 0.3]} scale={0.11} cap="#F2CDBA" />
        <group ref={motes} position={[2.0, 0, 0]}>
          {[0, 1, 2].map((i) => (
            <sprite key={i} position={[0.18 + i * 0.09, 0.28, (i - 1) * 0.14]} scale={0.18}>
              <spriteMaterial map={softDotTexture()} color="#FFE8A3" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          ))}
        </group>
      </group>
    </group>
  );
}

function HollowRoots() {
  return (
    <group>
      <RootTree position={at(10.0, 25.0, -0.25)} scale={1.02} seed={21} canopy="#7FB27A" hollow />
      <Nest position={at(7.6, 23.8, -0.02)} radius={0.45} seed={5} moss="#8DB596" />
      <Mushroom position={at(6.5, 25.2)} scale={0.3} cap="#C9B6F2" />
      <Mushroom position={at(11.2, 21.8)} scale={0.24} cap="#F2CDBA" />
      <Rock position={at(5.9, 22.4, 0.05)} scale={[0.42, 0.26, 0.35]} />
      <ForestProp name="mossy-stone-cluster" position={at(11.6, 20.8, -0.03)} scale={0.95} rotation={1.3} />
      <ForestProp name="emerald-fern-cluster" position={at(8.6, 26.4, -0.02)} scale={1.1} rotation={2.4} />
    </group>
  );
}

function HomeClearing() {
  const claimed = useGame((s) => !!s.save.story.flags.home_claimed);
  return (
    <group>
      <Nest position={at(-5.2, 21.2, -0.02)} radius={0.78} seed={9} moss={claimed ? '#A9D08A' : '#A8A58B'} />
      <RootTree position={at(-8.0, 24.4, -0.25)} scale={0.72} seed={33} canopy="#93C17F" />
      <Mushroom position={at(-1.8, 23.4)} scale={0.28} cap="#F3E39D" />
      <Rock position={at(-7.6, 18.4, 0.05)} scale={[0.52, 0.35, 0.44]} />
      <KitProp name="path_stoneCircle" position={at(-4.2, 23.2, 0)} scale={1.45} castShadow={false} />
      <KitProp name="stump_old" position={at(-7.2, 22.4, -0.02)} scale={1.35} rotation={2.2} />
      <ForestProp name="young-canopy-tree" position={at(-9.6, 18.6, -0.08)} scale={0.88} rotation={0.4} tint="#B8DEC7" />
      <ForestProp name="mossy-stepping-stone" position={at(-3.4, 19.6, -0.01)} scale={1.0} rotation={-0.5} castShadow={false} />
    </group>
  );
}

function MushroomGrove() {
  const mushrooms = useMemo(() => {
    const rng = createRng(61);
    const caps = ['#C9B6F2', '#9DB8E8', '#E9A9A2', '#B8DEC7'];
    return Array.from({ length: 18 }, () => {
      const a = rng() * Math.PI * 2;
      const r = 2 + rng() * 4.2;
      return { x: -16.2 + Math.cos(a) * r, z: 23.2 + Math.sin(a) * r, s: 0.18 + rng() * 0.28, cap: caps[Math.floor(rng() * caps.length)], glow: rng() < 0.4 };
    });
  }, []);
  return (
    <group>
      <Mushroom position={at(-19.8, 21.4, -0.1)} scale={2.8} cap="#9C7FB8" glow />
      <Mushroom position={at(-13.0, 25.2, -0.1)} scale={2.2} cap="#7F9ED1" glow tilt={0.08} />
      <Mushroom position={at(-16.8, 26.4, -0.1)} scale={1.8} cap="#C98FB0" glow tilt={-0.1} />
      {mushrooms.map((m, i) => (
        <Mushroom key={i} position={at(m.x, m.z)} scale={m.s} cap={m.cap} glow={m.glow} />
      ))}
      {[[-19.8, 21.4, 2.8], [-13.0, 25.2, 2.2], [-16.8, 26.4, 1.8]].flatMap(([mx, mz, sc], j) =>
        [0, 1, 2, 3, 4].map((k) => {
          const a = k * 1.26 + j;
          const r = 0.48 * sc;
          const x = mx + Math.cos(a) * r;
          const z = mz + Math.sin(a) * r;
          return <KitProp key={`${j}-${k}`} name="hanging_moss" position={[x, heightAt(mx, mz) + 0.62 * sc - 0.85, z]} rotation={-a + Math.PI / 2} scale={1.7} castShadow={false} />;
        }),
      )}
      <KitProp name="mushroom_redGroup" position={at(-14.8, 20.8)} scale={1.7} tint="#C9B6F2" />
      <KitProp name="mushroom_redGroup" position={at(-18.6, 25.4)} scale={1.4} rotation={2} tint="#9DB8E8" />
      <ForestProp name="scarlet-toadstools" position={at(-13.8, 22.0, -0.01)} scale={1.25} rotation={0.5} tint="#E9A9A2" />
      <ForestProp name="amethyst-toadstool" position={at(-17.6, 24.1, -0.01)} scale={1.35} rotation={-0.8} />
      {/* Cloudtop knoll marker */}
      <Rock position={at(-24.2, 24.4, 0.1)} scale={[0.45, 0.3, 0.36]} color="#D6D9DF" />
    </group>
  );
}

function CrystalHollow() {
  const crystals = useMemo(() => {
    const rng = createRng(71);
    const cols = ['#9FE7EA', '#B9C8F5', '#D9CEF1', '#A8E6E2'];
    return Array.from({ length: 20 }, () => {
      const a = rng() * Math.PI * 2;
      const r = 2.6 + rng() * 3.4;
      return { x: 20.6 + Math.cos(a) * r, z: 29.4 + Math.sin(a) * r, s: 0.25 + rng() * 0.48, c: cols[Math.floor(rng() * cols.length)], rot: [(rng() - 0.5) * 0.6, rng() * 3, (rng() - 0.5) * 0.6] as [number, number, number] };
    });
  }, []);
  return (
    <group>
      {/* cave arch */}
      <Rock position={at(22.8, 32.8, 0.5)} scale={[1.75, 1.8, 1.45]} color="#9EA7AE" />
      <Rock position={at(19.2, 32.2, 0.35)} scale={[1.35, 1.4, 1.15]} color="#9EA7AE" rotation={1} />
      <Rock position={at(21.0, 33.4, 2.0)} scale={[2.6, 0.85, 1.3]} color="#A9B1B7" rotation={0.3} />
      <mesh position={at(21.0, 32.8, 0.75)}>
        <circleGeometry args={[1.05, 20]} />
        <meshStandardMaterial color="#2C3238" roughness={1} />
      </mesh>
      {crystals.map((c, i) => (
        <Crystal key={i} position={at(c.x, c.z, c.s * 0.55)} scale={c.s} color={c.c} rotation={c.rot} />
      ))}
      <Crystal position={at(21.6, 31.6, 0.7)} scale={1.0} color="#9FE7EA" rotation={[0.2, 0, -0.2]} />
      <Crystal position={at(23.0, 30.8, 0.45)} scale={0.7} color="#B9C8F5" rotation={[-0.3, 0, 0.3]} />
      <pointLight position={at(21.2, 31.2, 1.3)} color="#9FF5FF" intensity={2.0} distance={7.5} />
      <KitProp name="rock_tallB" position={at(24.6, 27.6, -0.2)} scale={2.4} rotation={0.7} tint="#9EA7AE" />
      <KitProp name="rock_tallE" position={at(16.8, 31.0, -0.2)} scale={2.1} rotation={2.3} tint="#9EA7AE" />
    </group>
  );
}

function ForgottenNest() {
  const stones = useMemo(() => Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return { x: -13.4 + Math.cos(a) * 4.2, z: 37.2 + Math.sin(a) * 4.2, a, h: 1.2 + ((i * 37) % 7) * 0.1 };
  }), []);
  const flags = useGame((s) => s.save.story.flags);
  const heart = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (heart.current) {
      const m = heart.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = (flags.lab_unlocked ? 1.1 : flags.clues_done ? 0.7 : 0.25) + Math.sin(clock.elapsedTime * 2) * 0.15;
    }
  });
  return (
    <group>
      {stones.map((st, i) => {
        if (i === 2) return null;
        if (i === 7) return <KitProp key={i} name="statue_ring" position={at(st.x, st.z, -0.05)} rotation={-st.a + Math.PI / 2} scale={2.0} />;
        const kind = (['statue_column', 'statue_columnDamaged', 'statue_obelisk'] as const)[i % 3];
        return <KitProp key={i} name={kind} position={at(st.x, st.z, -0.05)} rotation={-st.a + i} scale={kind === 'statue_obelisk' ? 1.75 : 1.9} />;
      })}
      <Nest position={at(-13.4, 37.6, -0.05)} radius={1.45} seed={13} moss="#8E9C7E" />
      <mesh ref={heart} position={at(-13.4, 37.4, 0.68)} castShadow>
        <icosahedronGeometry args={[0.48, 2]} />
        <meshStandardMaterial color="#F2CDBA" roughness={0.35} emissive="#FFB27A" emissiveIntensity={0.3} />
      </mesh>
      {/* clues */}
      <group position={at(-16.2, 36.2, 0.04)}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.3) * 0.3, 0.05, Math.sin(i * 1.3) * 0.26]} rotation={[i, i * 2, 0.4]} scale={[0.14, 0.05, 0.11]}>
            <sphereGeometry args={[1, 8, 6, 0, Math.PI]} />
            <meshStandardMaterial color={i % 2 ? '#F0E6D2' : '#D9CEF1'} roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <group position={at(-10.6, 35.0, 0.18)} rotation-y={-0.8}>
        <mesh castShadow>
          <boxGeometry args={[0.95, 0.36, 0.62]} />
          <meshStandardMaterial color="#B5B6A8" roughness={0.95} />
        </mesh>
        <mesh position={[-0.22, 0.19, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.07, 0.12, 16]} />
          <meshBasicMaterial color={flags.clue_carvings ? '#FFD58A' : '#7D7F73'} />
        </mesh>
        <mesh position={[0.22, 0.19, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.07, 0.12, 16]} />
          <meshBasicMaterial color={flags.clue_carvings ? '#FFD58A' : '#7D7F73'} />
        </mesh>
        <mesh position={[0, 0.19, 0.16]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.035, 0.065, 16]} />
          <meshBasicMaterial color={flags.clue_carvings ? '#FFD58A' : '#7D7F73'} />
        </mesh>
      </group>
      <KitProp name="statue_obelisk" position={at(-12.8, 40.9, -0.05)} scale={2.3} rotation={0.3} />
      {flags.clue_inscription && (
        <sprite position={at(-12.8, 40.9, 1.1)} scale={1.9}>
          <spriteMaterial map={softDotTexture()} color="#FFD58A" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      )}
      <RootTree position={at(-17.8, 40.2, -0.3)} scale={0.78} seed={41} canopy="#7E9F7A" />
    </group>
  );
}

function Gate({ gate }: { gate: GateDef }) {
  const chapter = useGame((s) => s.save.story.chapterId);
  const mode = useGame((s) => s.save.mode);
  const open = isGateOpen(gate, chapter, mode);
  const ref = useRef<THREE.Group>(null);
  const parts = useMemo(() => {
    const rng = createRng(gate.id.length * 97 + Math.round(gate.x));
    if (gate.kind === 'brambles') {
      return Array.from({ length: 12 }, () => {
        const pts = Array.from({ length: 5 }, (_, k) => new THREE.Vector3((rng() - 0.5) * 3.0, 0.2 + rng() * 1.4 * (k ? 1 : 0.2), (rng() - 0.5) * 1.3));
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.045 + rng() * 0.045, 5);
      });
    }
    if (gate.kind === 'vines') {
      return Array.from({ length: 18 }, (_, i) => {
        const x = -1.5 + (i / 17) * 3.0 + (rng() - 0.5) * 0.16;
        const pts = Array.from({ length: 5 }, (_, k) => new THREE.Vector3(x + Math.sin(k + i) * 0.1, 2.8 - k * 0.65, (rng() - 0.5) * 0.28));
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.04, 5);
      });
    }
    return [];
  }, [gate]);
  const mistSprites = useMemo(() => {
    if (gate.kind !== 'mist') return [];
    const rng = createRng(5);
    return Array.from({ length: 14 }, () => ({ x: (rng() - 0.5) * 4.2, y: 0.4 + rng() * 1.9, z: (rng() - 0.5) * 2.5, s: 1.7 + rng() * 2.0, sp: 0.2 + rng() * 0.4 }));
  }, [gate]);
  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    let v = runtime.gateOpen.get(gate.id) ?? (open ? 1 : 0);
    if (open && v === 0) v = 1;
    const k = 1 - v;
    g.visible = k > 0.01;
    if (gate.kind === 'brambles') g.scale.set(k, Math.max(0.01, k * k), k);
    if (gate.kind === 'vines') {
      g.scale.y = Math.max(0.01, k);
      g.position.y = heightAt(gate.x, gate.z) + (1 - k) * 2.2;
    }
    if (gate.kind === 'mist') {
      g.children.forEach((c, i) => {
        const m = mistSprites[i];
        if (!m) return;
        c.position.x = m.x + Math.sin(clock.elapsedTime * m.sp + i) * 0.5;
      });
    }
    void dt;
  });
  const y = heightAt(gate.x, gate.z);
  const facing = gate.id === 'bramble_west' ? -1.25 : gate.id === 'bramble_east' ? 0.98 : gate.id === 'vines_north' ? 0.27 : 0.7;
  return (
    <group ref={ref} position={[gate.x, y, gate.z]} rotation-y={facing}>
      {gate.kind === 'brambles' &&
        parts.map((g, i) => (
          <mesh key={i} geometry={g} castShadow>
            <meshStandardMaterial color={i % 3 ? '#5F7A4E' : '#7A6A4E'} roughness={0.9} />
          </mesh>
        ))}
      {gate.kind === 'brambles' &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={`l${i}`} position={[-1.25 + i * 0.5, 0.5 + (i % 3) * 0.35, (i % 2) * 0.35 - 0.18]} scale={[0.45, 0.32, 0.35]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#6E8F5A" roughness={0.9} />
          </mesh>
        ))}
      {gate.kind === 'vines' &&
        parts.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial color={i % 2 ? '#5E8A55' : '#7FA36A'} roughness={0.9} />
          </mesh>
        ))}
      {gate.kind === 'mist' &&
        mistSprites.map((m, i) => (
          <sprite key={i} position={[m.x, m.y, m.z]} scale={m.s}>
            <spriteMaterial map={softDotTexture()} color="#F4F5FA" transparent opacity={0.55} depthWrite={false} />
          </sprite>
        ))}
    </group>
  );
}

function PortalGate({ portal }: { portal: PortalDef }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const orbRef = useRef<THREE.Sprite>(null);
  const y = heightAt(portal.x, portal.z);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ringRef.current) ringRef.current.rotation.z = t * 0.7;
    if (orbRef.current) {
      const s = 1.45 + Math.sin(t * 2.4 + portal.x) * 0.16;
      orbRef.current.scale.set(s, s, s);
    }
  });
  return (
    <group position={[portal.x, y, portal.z]}>
      <KitProp name="statue_ring" position={[0, -0.04, 0]} scale={1.7} />
      <mesh ref={ringRef} position={[0, 1.38, 0]}>
        <torusGeometry args={[0.76, 0.06, 12, 32]} />
        <meshStandardMaterial color={portal.color} emissive={portal.color} emissiveIntensity={1.2} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.38, 0]}>
        <circleGeometry args={[0.68, 28]} />
        <meshBasicMaterial color={portal.color} transparent opacity={0.34} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <sprite ref={orbRef} position={[0, 1.38, 0]} scale={1.5}>
        <spriteMaterial map={softDotTexture()} color={portal.color} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
}

function CloudSkyIsleLandmarks() {
  const puffs = useMemo(
    () => [
      [-60, 10.6, 17, 1.3],
      [-71, 10.9, 34, 1.5],
      [-83, 11.4, 28, 1.4],
      [-55, 10.7, 32, 1.15],
    ],
    [],
  );
  return (
    <group>
      {/* Sky Sanctuary pillars & Zephyr Shrine */}
      <KitProp name="statue_column" position={at(-68.8, 21.8, -0.04)} scale={1.55} rotation={0.5} />
      <KitProp name="statue_columnDamaged" position={at(-60.4, 30.8, -0.04)} scale={1.45} rotation={2.1} />
      <KitProp name="path_stoneCircle" position={at(-78.0, 29.8, 0.01)} scale={1.5} castShadow={false} />
      <KitProp name="statue_obelisk" position={at(-80.4, 31.4, -0.04)} scale={1.9} rotation={0.8} />
      <Nest position={at(-78.0, 29.8, -0.02)} radius={0.62} seed={31} moss="#B8DEC7" />
      <Crystal position={at(-81.2, 27.6, 0.45)} scale={0.78} color="#BCE6FF" rotation={[0.15, 0.4, -0.2]} />
      <Crystal position={at(-75.2, 32.8, 0.35)} scale={0.6} color="#FFFFFF" rotation={[-0.2, 0.2, 0.25]} />
      <ForestProp name="young-canopy-tree" position={at(-69.5, 31.8, -0.05)} scale={0.95} rotation={0.4} tint="#CFEFE6" />
      <ForestProp name="emerald-fern-cluster" position={at(-60.5, 22.0, -0.02)} scale={1.15} rotation={0.9} tint="#BCE6E0" />
      {/* Drifting cloud puffs hugging the Cloud Isle rim */}
      {puffs.map(([x, y, z, s], i) => (
        <group key={i} position={[x, y, z]} scale={s}>
          {[
            [0, 0, 0, 2.2],
            [-1.5, -0.2, 0.4, 1.6],
            [1.6, -0.25, -0.3, 1.7],
          ].map(([cx, cy, cz, r], j) => (
            <mesh key={j} position={[cx, cy, cz]} scale={[1.25, 0.7, 1]}>
              <sphereGeometry args={[r, 12, 8]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.94} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function ShadowIsleLandmarks() {
  return (
    <group>
      {/* Twilight Shadow Isle amethyst caps, obsidian obelisks & Eclipse Altar */}
      <KitProp name="statue_obelisk" position={at(80.5, 20.6, -0.04)} scale={2.0} rotation={-0.7} tint="#5E4D85" />
      <KitProp name="statue_columnDamaged" position={at(68.2, 31.2, -0.04)} scale={1.55} rotation={1.4} tint="#6B5A96" />
      <KitProp name="statue_column" position={at(60.5, 21.8, -0.04)} scale={1.6} rotation={0.3} tint="#6B5A96" />
      <KitProp name="path_stoneCircle" position={at(78.2, 22.4, 0.01)} scale={1.5} castShadow={false} tint="#7D6DA8" />
      <Nest position={at(78.2, 22.4, -0.02)} radius={0.62} seed={49} moss="#6E5A96" />
      <ForestProp name="amethyst-toadstool" position={at(68.6, 22.2, -0.02)} scale={1.45} rotation={0.5} />
      <ForestProp name="amethyst-toadstool" position={at(60.8, 30.8, -0.02)} scale={1.2} rotation={-1.1} />
      <ForestProp name="elder-canopy-tree" position={at(69.8, 31.5, -0.06)} scale={0.92} rotation={0.8} tint="#6B5896" />
      <Crystal position={at(81.2, 24.8, 0.5)} scale={0.85} color="#B589F5" rotation={[0.2, 0.3, -0.25]} />
      <Crystal position={at(74.8, 19.6, 0.4)} scale={0.65} color="#7FE7FF" rotation={[-0.2, 0.6, 0.2]} />
      <pointLight position={at(78.2, 22.4, 1.4)} color="#C49BFF" intensity={1.8} distance={8} />
    </group>
  );
}
