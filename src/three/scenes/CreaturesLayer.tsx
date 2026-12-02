import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSave, useGame } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { animateCreature, buildCreature, disposeCreature, inkCreature } from '../models/CreatureModel';
import { newInkGroup, unmarkInk } from '../painterly/ink';
import { growthScale } from '../../game/genetics/GeneticTraits';
import type { Genome } from '../../types/genetics';

export function CreaturesLayer() {
  const ids = useGame((s) => s.save.creatureOrder.filter((id) => s.save.creatures[id]?.named).join(','));
  const list = ids ? ids.split(',') : [];
  return (
    <group>
      {list.map((id) => (
        <CreatureActor key={id} id={id} />
      ))}
    </group>
  );
}

function CreatureActor({ id }: { id: string }) {
  const genomeKey = useGame((s) => JSON.stringify(s.save.creatures[id]?.genome ?? null));
  const isLeader = useGame((s) => s.save.leaderId === id);
  const rig = useMemo(() => buildCreature(JSON.parse(genomeKey) as Genome), [genomeKey]);
  useEffect(() => {
    inkCreature(rig, newInkGroup());
    return () => {
      unmarkInk(rig.root);
      disposeCreature(rig);
    };
  }, [rig]);
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, dt) => {
    const a = runtime.agents.get(id);
    const c = getSave().creatures[id];
    if (!a || !c) {
      rig.root.visible = false;
      return;
    }
    rig.root.visible = a.visible;
    rig.root.position.set(a.x, a.y, a.z);
    rig.root.rotation.y = a.heading;
    const sc = growthScale(c.growth);
    a.scale = sc;
    rig.root.scale.setScalar(THREE.MathUtils.lerp(rig.root.scale.x || sc, sc, Math.min(1, dt * 2)));
    let lookYaw = 0;
    if (a.lookAt) {
      const ang = Math.atan2(a.lookAt[0] - a.x, a.lookAt[1] - a.z);
      let d = ang - a.heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      lookYaw = Math.abs(d) < 1.6 ? d : 0;
      if (!a.moving && Math.abs(d) >= 1.6 && a.state !== 'sleeping') a.heading += Math.sign(d) * Math.min(Math.abs(d), dt * 2.5);
    }
    const emote = a.emote && a.emoteUntil > runtime.time ? a.emote : null;
    if (!emote && a.emote) a.emote = null;
    animateCreature(rig, {
      t: clock.elapsedTime + a.wobble,
      dt,
      moving: a.moving,
      speed: a.speed,
      walkPhase: a.walkPhase,
      state: a.state,
      jump: a.jump,
      lookYaw,
      emote,
    });
    if (ring.current) {
      ring.current.visible = isLeader;
      ring.current.position.set(a.x, a.y + 0.03, a.z);
      const s = sc * (0.48 + Math.sin(clock.elapsedTime * 2.5) * 0.025);
      ring.current.scale.set(s, s, s);
    }
  });
  return (
    <>
      <primitive object={rig.root} />
      <mesh ref={ring} rotation-x={-Math.PI / 2} renderOrder={2}>
        <ringGeometry args={[0.62, 0.7, 40]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.55} depthWrite={false} />
      </mesh>
    </>
  );
}
