import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLLECTIBLE_SPAWNS, type CollectibleSpawn } from '../../data/worldAreas';
import { getSave, useGame } from '../../game/core/GameState';
import { isSpawnAvailable } from '../../game/inventory/MaterialManager';
import { heightAt } from '../../game/world/WorldManager';
import { collectingFx } from '../../game/world/InteractionSystem';
import { runtime } from '../../game/core/Runtime';
import { MATERIALS } from '../../data/materials';
import { softDotTexture } from '../materials/textures';
import { chapterAtLeast } from '../../data/chapters';

export function Collectibles() {
  // re-render when collection state or chapter changes; respawn is polled per frame
  useGame((s) => s.save.story.chapterId);
  return (
    <group>
      {COLLECTIBLE_SPAWNS.map((sp) => (
        <Spawn key={sp.id} spawn={sp} />
      ))}
    </group>
  );
}

function Spawn({ spawn }: { spawn: CollectibleSpawn }) {
  const item = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Sprite>(null);
  const y = heightAt(spawn.x, spawn.z);
  const chapter = useGame((s) => s.save.story.chapterId);
  const mode = useGame((s) => s.save.mode);
  const unlocked = mode === 'cozy' || chapterAtLeast(chapter, spawn.activeFrom);
  useFrame(({ clock }, dt) => {
    const g = item.current;
    if (!g) return;
    const fx = collectingFx.find((f) => f.spawnId === spawn.id);
    const avail = isSpawnAvailable(spawn, getSave());
    if (fx) {
      fx.t += dt;
      const s = getSave();
      const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
      const k = Math.min(1, fx.t / 0.55);
      g.visible = true;
      if (leader) g.position.set(THREE.MathUtils.lerp(spawn.x, leader.x, k), y + 0.3 + Math.sin(k * Math.PI) * 0.8, THREE.MathUtils.lerp(spawn.z, leader.z, k));
      g.scale.setScalar(Math.max(0.01, 1 - k * 0.9));
      if (fx.t > 0.6) collectingFx.splice(collectingFx.indexOf(fx), 1);
      return;
    }
    g.visible = avail;
    g.scale.setScalar(1);
    const bob = spawn.item === 'sweetberry' ? 0 : Math.sin(clock.elapsedTime * 2 + spawn.x) * 0.05;
    g.position.set(spawn.x, y + bob, spawn.z);
    g.rotation.y += spawn.item === 'crystal_shard' || spawn.item === 'sunstone' ? dt * 0.8 : 0;
    if (glow.current) {
      glow.current.visible = avail && spawn.item !== 'sweetberry';
      (glow.current.material as THREE.SpriteMaterial).opacity = 0.45 + Math.sin(clock.elapsedTime * 3 + spawn.z) * 0.15;
    }
  });
  return (
    <>
      {spawn.item === 'sweetberry' && <BerryBush x={spawn.x} z={spawn.z} y={y} />}
      <group ref={item} position={[spawn.x, y, spawn.z]} visible={unlocked}>
        <ItemModel item={spawn.item} />
      </group>
      <sprite ref={glow} position={[spawn.x, y + 0.35, spawn.z]} scale={0.9} visible={false}>
        <spriteMaterial map={softDotTexture()} color={spawn.item === 'sweetberry' ? '#fff' : MATERIALS[spawn.item].glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </>
  );
}

function BerryBush({ x, z, y }: { x: number; z: number; y: number }) {
  return (
    <group position={[x, y, z]}>
      {[[0, 0.32, 0, 0.42], [0.3, 0.25, 0.15, 0.3], [-0.28, 0.24, 0.1, 0.32], [0.05, 0.22, -0.3, 0.3]].map(([bx, by, bz, s], i) => (
        <mesh key={i} position={[bx, by, bz]} scale={s} castShadow receiveShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={i % 2 ? '#6E9F6A' : '#7FAE70'} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

export function ItemModel({ item }: { item: CollectibleSpawn['item'] }) {
  const berries = useMemo(() => [[0.18, 0.5, 0.28], [-0.2, 0.45, 0.3], [0.32, 0.36, 0.05], [-0.05, 0.62, 0.12], [0.1, 0.4, -0.3]], []);
  switch (item) {
    case 'sweetberry':
      return (
        <group>
          {berries.map(([x, yy, z], i) => (
            <mesh key={i} position={[x, yy, z]}>
              <sphereGeometry args={[0.065, 12, 10]} />
              <meshStandardMaterial color="#E9707A" roughness={0.3} emissive="#7a1020" emissiveIntensity={0.15} />
            </mesh>
          ))}
        </group>
      );
    case 'moonpetal':
      return (
        <group>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.01, 0.014, 0.3, 5]} />
            <meshStandardMaterial color="#6F9C7F" />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 0.07, 0.32, Math.sin((i / 6) * Math.PI * 2) * 0.07]} rotation={[0.6 * Math.sin((i / 6) * Math.PI * 2), (i / 6) * Math.PI * 2, 0.6]} scale={[0.09, 0.025, 0.05]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#D9CEF1" emissive="#B9A3FF" emissiveIntensity={0.9} roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 0.34, 0]}>
            <sphereGeometry args={[0.03, 8, 6]} />
            <meshBasicMaterial color="#FFF6D8" toneMapped={false} />
          </mesh>
        </group>
      );
    case 'wildseed':
      return (
        <group position={[0, 0.18, 0]}>
          <mesh scale={[0.09, 0.13, 0.09]} castShadow>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#A3826C" roughness={0.6} emissive="#3a5a20" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0.02, 0.15, 0]} rotation-z={-0.5} scale={[0.07, 0.02, 0.035]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#8DCB78" emissive="#6FD06F" emissiveIntensity={0.5} />
          </mesh>
        </group>
      );
    case 'crystal_shard':
      return (
        <group position={[0, 0.25, 0]}>
          <mesh scale={[0.08, 0.2, 0.08]} castShadow>
            <octahedronGeometry args={[1, 0]} />
            <meshPhysicalMaterial color="#8FD3CC" roughness={0.05} transmission={0.4} thickness={0.3} emissive="#5FD8E0" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0.08, -0.08, 0.02]} rotation-z={-0.6} scale={[0.05, 0.12, 0.05]}>
            <octahedronGeometry args={[1, 0]} />
            <meshPhysicalMaterial color="#B9C8F5" roughness={0.05} emissive="#9FB4FF" emissiveIntensity={0.6} />
          </mesh>
        </group>
      );
    case 'sunstone':
      return (
        <mesh position={[0, 0.2, 0]} scale={[0.13, 0.1, 0.12]} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#F2A65A" emissive="#FFB347" emissiveIntensity={0.9} roughness={0.3} flatShading />
        </mesh>
      );
    case 'cloud_bloom':
      return (
        <group>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.01, 0.014, 0.34, 5]} />
            <meshStandardMaterial color="#8DB596" />
          </mesh>
          {[[0, 0.38, 0, 0.08], [0.06, 0.36, 0.02, 0.06], [-0.06, 0.37, -0.01, 0.06], [0, 0.42, 0.04, 0.05]].map(([x, yy, z, r], i) => (
            <mesh key={i} position={[x, yy, z]}>
              <sphereGeometry args={[r, 10, 8]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#E6F0FF" emissiveIntensity={0.4} roughness={0.9} />
            </mesh>
          ))}
        </group>
      );
    case 'soft_moss':
      return (
        <group>
          <mesh position={[0, 0.08, 0]} scale={[0.18, 0.09, 0.16]} castShadow>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#76AD7D" roughness={0.95} emissive="#3E6E46" emissiveIntensity={0.2} />
          </mesh>
          <mesh position={[0.09, 0.11, 0.04]} scale={[0.1, 0.065, 0.09]} castShadow>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#9ED496" roughness={0.95} />
          </mesh>
          <mesh position={[-0.07, 0.14, -0.02]}>
            <sphereGeometry args={[0.03, 8, 6]} />
            <meshBasicMaterial color="#E6FCD1" toneMapped={false} />
          </mesh>
        </group>
      );
    case 'starlight_dust':
      return (
        <group position={[0, 0.24, 0]}>
          <mesh scale={[0.11, 0.11, 0.11]} rotation={[0.4, 0.6, 0]} castShadow>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#FFE8A3" emissive="#FFD56B" emissiveIntensity={1.0} roughness={0.25} />
          </mesh>
          {[[0.11, 0.09, 0.02, 0.035], [-0.1, -0.05, 0.06, 0.03], [0.02, 0.14, -0.08, 0.028]].map(([x, yy, z, r], i) => (
            <mesh key={i} position={[x, yy, z]}>
              <sphereGeometry args={[r, 8, 6]} />
              <meshBasicMaterial color={i === 1 ? '#D9CEF1' : '#FFF7D6'} toneMapped={false} />
            </mesh>
          ))}
        </group>
      );
  }
}
