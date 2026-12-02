import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { softDotTexture } from '../materials/textures';
import { getSave, useGame } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { GLOW_TRAIL } from '../../data/worldAreas';
import { heightAt } from '../../game/world/WorldManager';

/** Drifting pollen around the player, plus fireflies in shady areas. */
export function AmbientParticles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const data = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = Math.random() * 4;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30;
      seeds[i] = Math.random() * 100;
    }
    return { pos, seeds };
  }, [count]);
  useFrame(({ clock, camera }, dt) => {
    const p = ref.current;
    if (!p) return;
    const arr = (p.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
    const t = clock.elapsedTime;
    const cx = camera.position.x;
    const cz = camera.position.z;
    for (let i = 0; i < count; i++) {
      const s = data.seeds[i];
      let x = arr[i * 3] + Math.sin(t * 0.3 + s) * dt * 0.4 + dt * 0.15;
      let y = arr[i * 3 + 1] + Math.sin(t * 0.7 + s * 2) * dt * 0.2;
      let z = arr[i * 3 + 2] + Math.cos(t * 0.25 + s) * dt * 0.4;
      // wrap around the camera
      if (x - cx > 15) x -= 30;
      if (x - cx < -15) x += 30;
      if (z - cz > 15) z -= 30;
      if (z - cz < -15) z += 30;
      const g = heightAt(x, z);
      if (y < g + 0.2) y = g + 3.5;
      if (y > g + 4) y = g + 0.3;
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    p.geometry.getAttribute('position').needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.09} map={softDotTexture()} color="#FFF6D8" transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export function Fireflies({ center, radius, count, color }: { center: [number, number]; radius: number; count: number; color: string }) {
  const ref = useRef<THREE.Points>(null);
  const seeds = useMemo(() => Array.from({ length: count }, () => ({ a: Math.random() * 6.28, r: Math.random() * radius, h: 0.4 + Math.random() * 2, s: 0.2 + Math.random() * 0.5 })), [count, radius]);
  const pos = useMemo(() => new Float32Array(count * 3), [count]);
  useFrame(({ clock }) => {
    const p = ref.current;
    if (!p) return;
    const t = clock.elapsedTime;
    seeds.forEach((s, i) => {
      const a = s.a + t * s.s * 0.3;
      const x = center[0] + Math.cos(a) * s.r + Math.sin(t * s.s + i) * 0.5;
      const z = center[1] + Math.sin(a) * s.r + Math.cos(t * s.s * 1.3 + i) * 0.5;
      pos[i * 3] = x;
      pos[i * 3 + 1] = heightAt(x, z) + s.h + Math.sin(t * 1.5 + i) * 0.2;
      pos[i * 3 + 2] = z;
    });
    p.geometry.getAttribute('position').needsUpdate = true;
    (p.material as THREE.PointsMaterial).opacity = 0.65 + Math.sin(t * 2) * 0.2;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.16} map={softDotTexture()} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
}

/** The glowing trail revealed by the fallen tree, leading to the hidden nest. */
export function GlowTrail() {
  const visible = useGame((s) => !!s.save.story.flags.trail_revealed && !s.save.story.completedObjectives.includes('c1_hatch'));
  const ref = useRef<THREE.Group>(null);
  const motes = useMemo(() => {
    const list: [number, number, number][] = [];
    for (let i = 0; i < GLOW_TRAIL.length - 1; i++) {
      const [ax, az] = GLOW_TRAIL[i];
      const [bx, bz] = GLOW_TRAIL[i + 1];
      for (let k = 0; k < 3; k++) list.push([ax + ((bx - ax) * k) / 3, az + ((bz - az) * k) / 3, i * 3 + k]);
    }
    return list;
  }, []);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.children.forEach((c, i) => {
      const [x, z, k] = motes[i];
      const wave = (Math.sin(t * 2.2 - k * 0.45) + 1) / 2;
      c.position.set(x + Math.sin(t + k) * 0.12, heightAt(x, z) + 0.25 + wave * 0.25, z + Math.cos(t * 0.8 + k) * 0.12);
      c.scale.setScalar(0.1 + wave * 0.14);
      ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.4 + wave * 0.6;
    });
  });
  if (!visible) return null;
  return (
    <group ref={ref}>
      {motes.map((_, i) => (
        <sprite key={i}>
          <spriteMaterial map={softDotTexture()} color="#FFE8A3" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}

/** A subtle shimmering column that hints at the current objective — not a big arrow. */
export function GuideBeacon() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const target = runtime.guide;
    const s = getSave();
    const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
    if (!target || !leader) {
      g.visible = false;
      return;
    }
    const d = Math.hypot(target[0] - leader.x, target[1] - leader.z);
    g.visible = d > 3.5;
    const t = clock.elapsedTime;
    g.position.set(target[0], heightAt(target[0], target[1]), target[1]);
    g.children.forEach((c, i) => {
      const k = ((t * 0.35 + i / g.children.length) % 1);
      c.position.set(Math.sin(i * 2.3 + t) * 0.25, k * 3, Math.cos(i * 1.7 + t) * 0.25);
      ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * Math.min(1, (d - 3.5) / 4) * 0.8;
    });
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 10 }, (_, i) => (
        <sprite key={i} scale={0.3}>
          <spriteMaterial map={softDotTexture()} color="#FFF1B8" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}

/** Cozy sanctuary weather particles: gentle rain streaks or drifting pastel breeze petals. */
export function WeatherParticles({ lowQuality }: { lowQuality: boolean }) {
  const mode = useGame((s) => s.save.mode);
  const weather = useGame((s) => (s.save.mode === 'cozy' ? s.save.sanctuary?.weather ?? 'sunshine' : 'sunshine'));
  const count = lowQuality ? 40 : 100;
  const ref = useRef<THREE.Points>(null);

  const data = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 1] = Math.random() * 8 + 1;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 26;
      seeds[i] = Math.random() * 100;
    }
    return { pos, seeds };
  }, [count]);

  useFrame(({ clock, camera }, dt) => {
    const p = ref.current;
    if (!p || mode !== 'cozy' || weather === 'sunshine') return;
    const arr = (p.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
    const t = clock.elapsedTime;
    const cx = camera.position.x;
    const cz = camera.position.z;
    for (let i = 0; i < count; i++) {
      const s = data.seeds[i];
      let x = arr[i * 3];
      let y = arr[i * 3 + 1];
      let z = arr[i * 3 + 2];
      if (weather === 'rain') {
        x += dt * 0.8;
        y -= dt * 7.2;
        z += dt * 0.4;
      } else {
        // breeze: drifting pastel petals & leaves
        x += dt * (1.8 + Math.sin(t * 0.6 + s) * 0.6);
        y += Math.sin(t * 1.4 + s) * dt * 0.45 - dt * 0.35;
        z += dt * (0.9 + Math.cos(t * 0.5 + s) * 0.5);
      }
      if (x - cx > 13) x -= 26;
      if (x - cx < -13) x += 26;
      if (z - cz > 13) z -= 26;
      if (z - cz < -13) z += 26;
      const g = heightAt(x, z);
      if (y < g + 0.1) y = g + 6.5 + (s % 2.5);
      if (y > g + 9) y = g + 0.6;
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    p.geometry.getAttribute('position').needsUpdate = true;
  });

  if (mode !== 'cozy' || weather === 'sunshine') return null;
  const isRain = weather === 'rain';
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={isRain ? 0.14 : 0.18}
        map={softDotTexture()}
        color={isRain ? '#CBE7F5' : '#F4C6D7'}
        transparent
        opacity={isRain ? 0.65 : 0.85}
        depthWrite={false}
      />
    </points>
  );
}
