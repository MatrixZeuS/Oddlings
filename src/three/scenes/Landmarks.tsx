import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { heightAt, isGateOpen } from '../../game/world/WorldManager';
import { GATES, type GateDef } from '../../data/worldAreas';
import { useGame } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { Crystal, Mushroom, Nest, Reeds, Rock, RootTree } from '../models/props';
import { createRng } from '../../utils/random';
import { softDotTexture } from '../materials/textures';
import { KitProp, preloadKit } from '../models/kitProps';
import { ForestProp, preloadForest } from '../models/forestProps';
import { BRIDGES } from '../../data/worldAreas';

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
      {GATES.map((g) => (
        <Gate key={g.id} gate={g} />
      ))}
    </group>
  );
}

function FirstNestArea() {
  return (
    <group>
      <RootTree position={at(2.4, 2.6, -0.2)} scale={0.62} seed={11} canopy="#8DBF7E" />
      <Nest position={at(0, 0, -0.03)} radius={0.5} seed={2} />
      <Mushroom position={at(-1.4, -0.9)} scale={0.28} cap="#F2CDBA" />
      <Mushroom position={at(-1.1, -1.3)} scale={0.18} cap="#F2CDBA" tilt={0.2} />
      <Mushroom position={at(-2.6, -4.2)} scale={0.34} cap="#E9A9A2" />
      <Mushroom position={at(-2.2, -4.7)} scale={0.22} cap="#E9A9A2" tilt={-0.2} />
      <Mushroom position={at(-3.1, 3)} scale={0.3} cap="#D9CEF1" />
      <Rock position={at(1.4, -1.4, 0.05)} scale={[0.35, 0.22, 0.3]} />
      <Rock position={at(-1.6, 1.2, 0.05)} scale={[0.28, 0.2, 0.25]} color="#C9C2B4" />
      <KitProp name="stump_old" position={at(-2.4, 2.6, -0.02)} scale={1.7} rotation={0.6} />
      <KitProp name="log_large" position={at(4.2, -2.8, -0.05)} scale={1.5} rotation={-0.4} />
      <KitProp name="mushroom_redGroup" position={at(-1.8, -2.2)} scale={1.3} rotation={1.2} tint="#F2CDBA" />
      <ForestProp name="elder-canopy-tree" position={at(6.6, -5.2, -0.08)} scale={1.05} rotation={0.8} tint="#A9D08A" />
      <ForestProp name="mossy-stump" position={at(-3.8, -1.6, -0.02)} scale={0.95} rotation={-0.6} />
      <ForestProp name="emerald-fern-cluster" position={at(-2.8, 1.4, -0.02)} scale={1.2} rotation={0.5} />
      <ForestProp name="woodland-shrub" position={at(3.7, 5.1, -0.03)} scale={1.15} rotation={1.1} />
      <ForestProp name="mossy-stepping-stone" position={at(-3.9, 5.9, -0.01)} scale={1.1} rotation={0.2} castShadow={false} />
    </group>
  );
}

function MeadowDetails() {
  return (
    <group>
      {/* Sunlit rocks (Sunstone) */}
      <Rock position={at(12.5, -1.5, 0.2)} scale={[1.3, 0.9, 1.1]} color="#D8C9A8" />
      <Rock position={at(14.2, -0.6, 0.05)} scale={[0.7, 0.5, 0.6]} color="#E0D3B4" rotation={1} />
      <Rock position={at(11.2, 0.6, 0.0)} scale={[0.5, 0.35, 0.45]} color="#E0D3B4" rotation={2} />
      {/* Pond reeds */}
      <Reeds position={at(-5.6, 10.8, -0.05)} seed={3} />
      <Reeds position={at(-12.4, 15.6, -0.05)} seed={8} count={12} />
      <Reeds position={at(-10.8, 9.2, -0.05)} seed={9} count={7} />
      <Rock position={at(-13, 11, 0.05)} scale={[0.6, 0.35, 0.5]} />
      <Mushroom position={at(9.5, 14.5)} scale={0.25} cap="#F3E39D" />
      <Mushroom position={at(-8, 4)} scale={0.32} cap="#E9A9A2" />
      {BRIDGES.map((b) => (
        <KitProp key={b.id} name="bridge_woodRound" position={at(b.x, b.z, -0.12)} rotation={-b.angle + Math.PI / 2} scale={[b.width / 1.04, 1.05, b.length / 1.04]} />
      ))}
      <KitProp name="stump_roundDetailed" position={at(-12.6, 9.4, -0.02)} scale={1.8} />
      <KitProp name="lily_large" position={[-10.4, -0.29, 14.2]} scale={1.6} rotation={0.4} castShadow={false} />
      <KitProp name="lily_large" position={[-7.6, -0.29, 11.6]} scale={1.3} rotation={2.1} castShadow={false} />
      <KitProp name="log_large" position={at(13.2, 13.8, -0.05)} scale={1.4} rotation={1.1} />
      <ForestProp name="young-canopy-tree" position={at(13.2, 20.4, -0.08)} scale={1.1} rotation={-0.7} tint="#A9D08A" />
      <ForestProp name="moss-crowned-boulder" position={at(15.6, 10.6, -0.05)} scale={1.0} rotation={0.4} />
      <ForestProp name="fallen-log" position={at(-14.6, 17.6, -0.04)} scale={0.95} rotation={0.9} />
      <ForestProp name="verdant-grass-crown" position={at(6.1, 8.9, -0.01)} scale={1.25} rotation={0.3} castShadow={false} />
      <ForestProp name="verdant-grass-crown" position={at(8.6, 13.2, -0.01)} scale={1.1} rotation={2.1} castShadow={false} />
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
  const base = at(8.2, 25, 0.35);
  return (
    <group ref={ref}>
      <group position={base} rotation={[0, -0.32 + Math.PI / 2, 0]}>
        <mesh rotation-z={Math.PI / 2} castShadow receiveShadow>
          <cylinderGeometry args={[0.55, 0.62, 4.6, 16, 1, true]} />
          <meshStandardMaterial color="#8C6F5A" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[2.3, 0, 0]} rotation-y={Math.PI / 2}>
          <ringGeometry args={[0.32, 0.62, 20]} />
          <meshStandardMaterial color="#C9A57F" roughness={1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-2.3, 0, 0]} rotation-y={Math.PI / 2}>
          <circleGeometry args={[0.6, 20]} />
          <meshStandardMaterial color="#C9A57F" roughness={1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[2.26, 0, 0]} rotation-y={Math.PI / 2}>
          <circleGeometry args={[0.32, 20]} />
          <meshStandardMaterial color="#2F2620" roughness={1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.48, 0]} scale={[2.1, 0.25, 0.5]}>
          <sphereGeometry args={[1, 16, 8]} />
          <meshStandardMaterial color="#8DB596" roughness={1} />
        </mesh>
        <Mushroom position={[-0.6, 0.5, 0.25]} scale={0.18} cap="#F2CDBA" />
        <Mushroom position={[-0.3, 0.5, 0.35]} scale={0.12} cap="#F2CDBA" />
        <group ref={motes} position={[2.4, 0, 0]}>
          {[0, 1, 2].map((i) => (
            <sprite key={i} position={[0.2 + i * 0.1, 0.3, (i - 1) * 0.15]} scale={0.18}>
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
      <RootTree position={at(15.8, 41.6, -0.3)} scale={1.25} seed={21} canopy="#7FB27A" hollow />
      <Nest position={at(12.2, 39.6, -0.02)} radius={0.48} seed={5} moss="#8DB596" />
      <Mushroom position={at(10.5, 41.5)} scale={0.35} cap="#C9B6F2" />
      <Mushroom position={at(17.8, 36.2)} scale={0.28} cap="#F2CDBA" />
      <Rock position={at(9.4, 37.4, 0.05)} scale={[0.5, 0.3, 0.4]} />
      <ForestProp name="mossy-stone-cluster" position={at(18.5, 34.4, -0.03)} scale={1.1} rotation={1.3} />
      <ForestProp name="emerald-fern-cluster" position={at(13.9, 43.3, -0.02)} scale={1.25} rotation={2.4} />
    </group>
  );
}

function HomeClearing() {
  const claimed = useGame((s) => !!s.save.story.flags.home_claimed);
  return (
    <group>
      <Nest position={at(-8, 34, -0.02)} radius={0.85} seed={9} moss={claimed ? '#A9D08A' : '#A8A58B'} />
      <RootTree position={at(-12.2, 38.6, -0.3)} scale={0.8} seed={33} canopy="#93C17F" />
      <Mushroom position={at(-2.6, 37.2)} scale={0.3} cap="#F3E39D" />
      <Rock position={at(-11.4, 30.2, 0.05)} scale={[0.6, 0.4, 0.5]} />
      <KitProp name="path_stoneCircle" position={at(-6.4, 36.9, 0)} scale={1.7} castShadow={false} />
      <KitProp name="stump_old" position={at(-10.8, 35.8, -0.02)} scale={1.5} rotation={2.2} />
      <ForestProp name="young-canopy-tree" position={at(-14.6, 30.2, -0.08)} scale={1.0} rotation={0.4} tint="#B8DEC7" />
      <ForestProp name="mossy-stepping-stone" position={at(-5.1, 31.8, -0.01)} scale={1.1} rotation={-0.5} castShadow={false} />
    </group>
  );
}

function MushroomGrove() {
  const mushrooms = useMemo(() => {
    const rng = createRng(61);
    const caps = ['#C9B6F2', '#9DB8E8', '#E9A9A2', '#B8DEC7'];
    return Array.from({ length: 22 }, () => {
      const a = rng() * Math.PI * 2;
      const r = 3 + rng() * 6;
      return { x: -27 + Math.cos(a) * r, z: 38 + Math.sin(a) * r, s: 0.2 + rng() * 0.35, cap: caps[Math.floor(rng() * caps.length)], glow: rng() < 0.4 };
    });
  }, []);
  return (
    <group>
      <Mushroom position={at(-33, 35, -0.1)} scale={3.6} cap="#9C7FB8" glow />
      <Mushroom position={at(-22, 41, -0.1)} scale={2.8} cap="#7F9ED1" glow tilt={0.08} />
      <Mushroom position={at(-28, 43, -0.1)} scale={2.2} cap="#C98FB0" glow tilt={-0.1} />
      {mushrooms.map((m, i) => (
        <Mushroom key={i} position={at(m.x, m.z)} scale={m.s} cap={m.cap} glow={m.glow} />
      ))}
      {[[-33, 35, 3.6], [-22, 41, 2.8], [-28, 43, 2.2]].flatMap(([mx, mz, sc], j) =>
        [0, 1, 2, 3, 4].map((k) => {
          const a = k * 1.26 + j;
          const r = 0.5 * sc;
          const x = mx + Math.cos(a) * r;
          const z = mz + Math.sin(a) * r;
          return <KitProp key={`${j}-${k}`} name="hanging_moss" position={[x, heightAt(mx, mz) + 0.62 * sc - 0.95, z]} rotation={-a + Math.PI / 2} scale={2.1} castShadow={false} />;
        }),
      )}
      <KitProp name="mushroom_redGroup" position={at(-25, 34.5)} scale={2} tint="#C9B6F2" />
      <KitProp name="mushroom_redGroup" position={at(-31, 41.5)} scale={1.6} rotation={2} tint="#9DB8E8" />
      <ForestProp name="scarlet-toadstools" position={at(-23.2, 36.2, -0.01)} scale={1.45} rotation={0.5} tint="#E9A9A2" />
      <ForestProp name="amethyst-toadstool" position={at(-29.2, 39.4, -0.01)} scale={1.55} rotation={-0.8} />
      {/* Cloudtop knoll marker */}
      <Rock position={at(-38.6, 40.6, 0.1)} scale={[0.5, 0.35, 0.4]} color="#D6D9DF" />
    </group>
  );
}

function CrystalHollow() {
  const crystals = useMemo(() => {
    const rng = createRng(71);
    const cols = ['#9FE7EA', '#B9C8F5', '#D9CEF1', '#A8E6E2'];
    return Array.from({ length: 26 }, () => {
      const a = rng() * Math.PI * 2;
      const r = 4 + rng() * 5;
      return { x: 35 + Math.cos(a) * r, z: 50 + Math.sin(a) * r, s: 0.3 + rng() * 0.6, c: cols[Math.floor(rng() * cols.length)], rot: [(rng() - 0.5) * 0.6, rng() * 3, (rng() - 0.5) * 0.6] as [number, number, number] };
    });
  }, []);
  return (
    <group>
      {/* cave arch */}
      <Rock position={at(38.5, 55.3, 0.6)} scale={[2.2, 2.2, 1.8]} color="#9EA7AE" />
      <Rock position={at(33, 54.5, 0.4)} scale={[1.6, 1.7, 1.4]} color="#9EA7AE" rotation={1} />
      <Rock position={at(35.8, 56.3, 2.4)} scale={[3.2, 1, 1.6]} color="#A9B1B7" rotation={0.3} />
      <mesh position={at(35.8, 55.4, 0.9)}>
        <circleGeometry args={[1.3, 20]} />
        <meshStandardMaterial color="#2C3238" roughness={1} />
      </mesh>
      {crystals.map((c, i) => (
        <Crystal key={i} position={at(c.x, c.z, c.s * 0.6)} scale={c.s} color={c.c} rotation={c.rot} />
      ))}
      <Crystal position={at(36.5, 53.8, 0.8)} scale={1.2} color="#9FE7EA" rotation={[0.2, 0, -0.2]} />
      <Crystal position={at(38.6, 52.4, 0.5)} scale={0.8} color="#B9C8F5" rotation={[-0.3, 0, 0.3]} />
      <pointLight position={at(36, 53, 1.5)} color="#9FF5FF" intensity={2.2} distance={9} />
      <KitProp name="rock_tallB" position={at(41.5, 47.5, -0.2)} scale={3} rotation={0.7} tint="#9EA7AE" />
      <KitProp name="rock_tallE" position={at(29.2, 52.6, -0.2)} scale={2.6} rotation={2.3} tint="#9EA7AE" />
    </group>
  );
}

function ForgottenNest() {
  const stones = useMemo(() => Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return { x: -22 + Math.cos(a) * 6, z: 62 + Math.sin(a) * 6, a, h: 1.4 + ((i * 37) % 7) * 0.12 };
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
        if (i === 7) return <KitProp key={i} name="statue_ring" position={at(st.x, st.z, -0.05)} rotation={-st.a + Math.PI / 2} scale={2.4} />;
        const kind = (['statue_column', 'statue_columnDamaged', 'statue_obelisk'] as const)[i % 3];
        return <KitProp key={i} name={kind} position={at(st.x, st.z, -0.05)} rotation={-st.a + i} scale={kind === 'statue_obelisk' ? 2.1 : 2.3} />;
      })}
      <Nest position={at(-22, 62.6, -0.05)} radius={1.7} seed={13} moss="#8E9C7E" />
      <mesh ref={heart} position={at(-22, 62.3, 0.75)} castShadow>
        <icosahedronGeometry args={[0.55, 2]} />
        <meshStandardMaterial color="#F2CDBA" roughness={0.35} emissive="#FFB27A" emissiveIntensity={0.3} />
      </mesh>
      {/* clues */}
      <group position={at(-26.4, 60.6, 0.04)}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.3) * 0.35, 0.05, Math.sin(i * 1.3) * 0.3]} rotation={[i, i * 2, 0.4]} scale={[0.16, 0.05, 0.12]}>
            <sphereGeometry args={[1, 8, 6, 0, Math.PI]} />
            <meshStandardMaterial color={i % 2 ? '#F0E6D2' : '#D9CEF1'} roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <group position={at(-17.6, 58.8, 0.2)} rotation-y={-0.8}>
        <mesh castShadow>
          <boxGeometry args={[1.1, 0.4, 0.7]} />
          <meshStandardMaterial color="#B5B6A8" roughness={0.95} />
        </mesh>
        <mesh position={[-0.25, 0.21, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.08, 0.13, 16]} />
          <meshBasicMaterial color={flags.clue_carvings ? '#FFD58A' : '#7D7F73'} />
        </mesh>
        <mesh position={[0.25, 0.21, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.08, 0.13, 16]} />
          <meshBasicMaterial color={flags.clue_carvings ? '#FFD58A' : '#7D7F73'} />
        </mesh>
        <mesh position={[0, 0.21, 0.18]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.04, 0.07, 16]} />
          <meshBasicMaterial color={flags.clue_carvings ? '#FFD58A' : '#7D7F73'} />
        </mesh>
      </group>
      <KitProp name="statue_obelisk" position={at(-21, 67.4, -0.05)} scale={2.8} rotation={0.3} />
      {flags.clue_inscription && (
        <sprite position={at(-21, 67.4, 1.3)} scale={2.2}>
          <spriteMaterial map={softDotTexture()} color="#FFD58A" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      )}
      <RootTree position={at(-29, 67, -0.3)} scale={0.9} seed={41} canopy="#7E9F7A" />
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
      return Array.from({ length: 14 }, () => {
        const pts = Array.from({ length: 5 }, (_, k) => new THREE.Vector3((rng() - 0.5) * 3.6, 0.2 + rng() * 1.6 * (k ? 1 : 0.2), (rng() - 0.5) * 1.6));
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.05 + rng() * 0.05, 5);
      });
    }
    if (gate.kind === 'vines') {
      return Array.from({ length: 22 }, (_, i) => {
        const x = -1.8 + (i / 21) * 3.6 + (rng() - 0.5) * 0.2;
        const pts = Array.from({ length: 5 }, (_, k) => new THREE.Vector3(x + Math.sin(k + i) * 0.12, 3.2 - k * 0.75, (rng() - 0.5) * 0.3));
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.045, 5);
      });
    }
    return [];
  }, [gate]);
  const mistSprites = useMemo(() => {
    if (gate.kind !== 'mist') return [];
    const rng = createRng(5);
    return Array.from({ length: 16 }, () => ({ x: (rng() - 0.5) * 5, y: 0.5 + rng() * 2.2, z: (rng() - 0.5) * 3, s: 2 + rng() * 2.5, sp: 0.2 + rng() * 0.4 }));
  }, [gate]);
  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    let v = runtime.gateOpen.get(gate.id) ?? (open ? 1 : 0);
    if (open && v === 0) v = 1;
    const k = gate.kind === 'vines' ? 1 - v : 1 - v;
    g.visible = k > 0.01;
    if (gate.kind === 'brambles') g.scale.set(k, Math.max(0.01, k * k), k);
    if (gate.kind === 'vines') {
      g.scale.y = Math.max(0.01, k);
      g.position.y = heightAt(gate.x, gate.z) + (1 - k) * 2.5;
    }
    if (gate.kind === 'mist') {
      g.children.forEach((c, i) => {
        const m = mistSprites[i];
        if (!m) return;
        c.position.x = m.x + Math.sin(clock.elapsedTime * m.sp + i) * 0.6;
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
          <mesh key={`l${i}`} position={[-1.5 + i * 0.6, 0.6 + (i % 3) * 0.4, (i % 2) * 0.4 - 0.2]} scale={[0.5, 0.35, 0.4]}>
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
