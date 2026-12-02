import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame, getSave, getUI } from '../../game/core/GameState';
import { heightAt } from '../../game/world/WorldManager';
import type { HabitatItemId, HabitatObject } from '../../types/habitat';
import { Mushroom, Nest } from '../models/props';
import { ForestProp } from '../models/forestProps';
import { KitProp } from '../models/kitProps';
import { runtime } from '../../game/core/Runtime';
import { placementIssue } from '../../game/habitat/HabitatManager';
import { placementRotation, placementScale } from '../../game/habitat/HabitatBuilder';
import { sanctuaryAnchor } from '../../game/cozy/CozySimulation';
import { HABITAT_ITEMS } from '../../data/habitatItems';

export function HabitatLayer() {
  const objects = useGame((s) => s.save.habitat.objects);
  const placing = useGame((s) => s.ui.placing);
  return (
    <group>
      {objects.map((o) => (placing?.moveUid === o.uid ? null : <HabitatThing key={o.uid} obj={o} />))}
      {placing && <PlacementGhost itemId={placing.itemId} moveUid={placing.moveUid} />}
    </group>
  );
}

function HabitatThing({ obj }: { obj: HabitatObject }) {
  const y = heightAt(obj.x, obj.z);
  const scale = obj.scale ?? 1;
  return (
    <group position={[obj.x, y, obj.z]} rotation-y={obj.rotation} scale={scale}>
      <HabitatModel itemId={obj.itemId} food={obj.food} />
    </group>
  );
}

export function HabitatModel({ itemId, food = 0 }: { itemId: HabitatItemId; food?: number }) {
  const bowlGeo = useMemo(() => {
    const pts = [new THREE.Vector2(0.0, 0), new THREE.Vector2(0.3, 0.02), new THREE.Vector2(0.42, 0.12), new THREE.Vector2(0.46, 0.24), new THREE.Vector2(0.4, 0.24), new THREE.Vector2(0.36, 0.14), new THREE.Vector2(0.0, 0.09)];
    return new THREE.LatheGeometry(pts, 28);
  }, []);
  const lantern = useRef<THREE.Mesh>(null);
  const waterRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (lantern.current) (lantern.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.2 + Math.sin(clock.elapsedTime * 2.2) * 0.25;
    if (waterRef.current) (waterRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.14 + Math.sin(clock.elapsedTime * 1.4) * 0.05;
  });
  switch (itemId) {
    case 'moss_bed':
      return (
        <group>
          <mesh position={[0, 0.06, 0]} scale={[1, 0.18, 0.75]} receiveShadow castShadow>
            <sphereGeometry args={[0.95, 24, 12]} />
            <meshStandardMaterial color="#9CC27D" roughness={1} />
          </mesh>
          <mesh position={[0, 0.1, 0]} rotation-x={Math.PI / 2} scale={[1, 0.75, 1]}>
            <torusGeometry args={[0.92, 0.14, 10, 32]} />
            <meshStandardMaterial color="#7FAE70" roughness={1} />
          </mesh>
          {[[0.3, 0.2], [-0.4, -0.1], [0.1, -0.35]].map(([x, z], i) => (
            <mesh key={i} position={[x, 0.2, z]} scale={[0.12, 0.05, 0.12]}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshStandardMaterial color="#F3E39D" roughness={0.8} />
            </mesh>
          ))}
        </group>
      );
    case 'berry_bowl':
      return (
        <group>
          <mesh geometry={bowlGeo} castShadow receiveShadow>
            <meshStandardMaterial color="#C9A57F" roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
          {Array.from({ length: Math.min(6, food) }, (_, i) => (
            <mesh key={i} position={[Math.cos(i * 1.9) * 0.15 * (i ? 1 : 0), 0.2 + (i > 3 ? 0.06 : 0), Math.sin(i * 1.9) * 0.15 * (i ? 1 : 0)]}>
              <sphereGeometry args={[0.07, 12, 10]} />
              <meshStandardMaterial color="#E9707A" roughness={0.3} />
            </mesh>
          ))}
        </group>
      );
    case 'pebble_lantern':
      return (
        <group>
          {[0.22, 0.17, 0.13].map((r, i) => (
            <mesh key={i} position={[0, 0.12 + i * 0.22, 0]} scale={[1, 0.6, 1]} castShadow>
              <sphereGeometry args={[r, 14, 10]} />
              <meshStandardMaterial color={i % 2 ? '#C9C2B4' : '#B9B7AE'} roughness={0.9} />
            </mesh>
          ))}
          <mesh ref={lantern} position={[0, 0.72, 0]}>
            <sphereGeometry args={[0.11, 16, 12]} />
            <meshStandardMaterial color="#FFE3A3" emissive="#FFD27A" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0.8, 0]} color="#FFD27A" intensity={0.8} distance={4} />
        </group>
      );
    case 'flower_pot':
      return (
        <group>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.18, 0.32, 16]} />
            <meshStandardMaterial color="#E9A98F" roughness={0.8} />
          </mesh>
          {[['#F4B6C6', 0.08, 0.05], ['#F3E39D', -0.09, 0.02], ['#C9B6F2', 0.0, -0.1]].map(([c, x, z], i) => (
            <group key={i} position={[x as number, 0.32, z as number]}>
              <mesh position={[0, 0.14, 0]}>
                <cylinderGeometry args={[0.008, 0.01, 0.28, 4]} />
                <meshStandardMaterial color="#6FA25F" />
              </mesh>
              <mesh position={[0, 0.3, 0]} scale={[1, 0.5, 1]}>
                <sphereGeometry args={[0.08, 10, 8]} />
                <meshStandardMaterial color={c as string} roughness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'mushroom_stool':
      return <Mushroom position={[0, 0, 0]} scale={0.7} cap="#E9A9A2" />;
    case 'leaf_shelter':
      return (
        <group>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.25) * 0.3, 0.45, Math.sin(i * 1.25) * 0.3 - 0.15]} rotation={[0.9 * Math.sin(i * 1.25), i * 1.25, 0.9 * Math.cos(i * 1.25)]} scale={[0.7, 0.06, 0.45]} castShadow>
              <sphereGeometry args={[1, 14, 8]} />
              <meshStandardMaterial color={i % 2 ? '#7FAE70' : '#93C17F'} roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, 0.05, 0]} scale={[0.7, 0.1, 0.6]}>
            <sphereGeometry args={[1, 14, 8]} />
            <meshStandardMaterial color="#A9D08A" roughness={1} />
          </mesh>
        </group>
      );
    case 'pebble_ball':
      return (
        <mesh position={[0, 0.22, 0]} castShadow>
          <sphereGeometry args={[0.22, 20, 16]} />
          <meshStandardMaterial color="#BFD9EA" roughness={0.35} />
        </mesh>
      );
    case 'heart_nest':
      return (
        <group>
          <Nest position={[0, 0, 0]} radius={0.7} seed={17} moss="#F2CDBA" glow="#FFB2C0" />
        </group>
      );
    case 'stepping_stones':
      return <ForestProp name="mossy-stepping-stone" position={[0, 0, 0]} scale={0.72} />;
    case 'stone_ring_path':
      return (
        <Suspense fallback={null}>
          <KitProp name="path_stoneCircle" position={[0, 0.02, 0]} scale={0.85} />
        </Suspense>
      );
    case 'mossy_boulder':
      return <ForestProp name="moss-crowned-boulder" position={[0, 0, 0]} scale={0.7} />;
    case 'fern_cluster':
      return <ForestProp name="emerald-fern-cluster" position={[0, 0, 0]} scale={0.85} />;
    case 'canopy_sapling':
      return <ForestProp name="young-canopy-tree" position={[0, 0, 0]} scale={0.62} />;
    case 'toadstool_patch':
      return <ForestProp name="amethyst-toadstool" position={[0, 0, 0]} scale={0.85} />;
    case 'garden_pond':
      return (
        <group>
          <mesh position={[0, 0.04, 0]} rotation-x={Math.PI / 2} receiveShadow>
            <torusGeometry args={[1.05, 0.14, 10, 28]} />
            <meshStandardMaterial color="#B9B7AE" roughness={0.92} />
          </mesh>
          <mesh ref={waterRef} position={[0, 0.03, 0]} rotation-x={-Math.PI / 2} receiveShadow>
            <circleGeometry args={[1.0, 28]} />
            <meshStandardMaterial color="#8AD2DE" emissive="#4DAAC0" emissiveIntensity={0.14} roughness={0.15} metalness={0.1} transparent opacity={0.88} />
          </mesh>
          {[[0.32, 0.18, 0.22], [-0.36, -0.22, 0.16]].map(([lx, lz, lr], i) => (
            <group key={i} position={[lx, 0.05, lz]}>
              <mesh rotation-x={-Math.PI / 2}>
                <circleGeometry args={[lr, 14]} />
                <meshStandardMaterial color="#7FAE70" roughness={0.75} />
              </mesh>
              {i === 0 && (
                <mesh position={[0, 0.04, 0]} scale={[0.07, 0.04, 0.07]}>
                  <sphereGeometry args={[1, 10, 8]} />
                  <meshStandardMaterial color="#F4B6C6" roughness={0.5} />
                </mesh>
              )}
            </group>
          ))}
        </group>
      );
    case 'wooden_bridge':
      return (
        <Suspense fallback={null}>
          <KitProp name="bridge_woodRound" position={[0, 0, 0]} scale={0.78} />
        </Suspense>
      );
    case 'fallen_log_bench':
      return <ForestProp name="fallen-log" position={[0, 0, 0]} scale={0.72} />;
    case 'stump_seat':
      return <ForestProp name="mossy-stump" position={[0, 0, 0]} scale={0.78} />;
  }
}

function PlacementGhost({ itemId, moveUid }: { itemId: HabitatItemId; moveUid?: string }) {
  const ref = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const save = getSave();
  const anchor = sanctuaryAnchor(save);
  const radius = HABITAT_ITEMS[itemId].radius;
  useFrame(() => {
    const g = ref.current;
    if (!g || getUI().mode !== 'placing') return;
    const p = runtime.placementPoint ?? anchor.center;
    g.position.set(p[0], heightAt(p[0], p[1]) + 0.02, p[1]);
    g.rotation.y = placementRotation.value;
    g.scale.setScalar(placementScale.value);
    const ok = !placementIssue(itemId, p[0], p[1], moveUid, placementScale.value);
    if (ring.current) (ring.current.material as THREE.MeshBasicMaterial).color.set(ok ? '#B8DEC7' : '#E9A9A2');
  });
  return (
    <>
      <group ref={ref}>
        <HabitatModel itemId={itemId} />
        <mesh ref={ring} rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}>
          <ringGeometry args={[Math.max(0.5, radius * 0.9), Math.max(0.65, radius * 1.1), 32]} />
          <meshBasicMaterial color="#B8DEC7" transparent opacity={0.8} depthWrite={false} />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position={[anchor.center[0], heightAt(anchor.center[0], anchor.center[1]) + 0.06, anchor.center[1]]}>
        <ringGeometry args={[anchor.radius - 0.08, anchor.radius, 64]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.5} depthWrite={false} />
      </mesh>
    </>
  );
}
