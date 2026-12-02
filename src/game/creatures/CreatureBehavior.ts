import type { Creature } from '../../types/creature';
import type { ChapterId } from '../../types/story';
import { runtime, setEmote, type Agent } from '../core/Runtime';
import { PERSONALITIES } from '../../data/personalities';
import { BODY_TYPES } from '../../data/creatureTypes';
import { heightAt, isWalkable, resolveMove } from '../world/WorldManager';
import { growthScale } from '../genetics/GeneticTraits';
import { sanctuaryAnchor } from '../cozy/CozySimulation';
import { weightedPick } from '../../utils/random';
import { audio } from '../../services/audioService';
import { getRelationship } from './CreatureRelationships';
import type { SaveData } from '../../types/save';

export interface PointOfInterest {
  id: string;
  x: number;
  z: number;
  kind: 'collectible' | 'interactable' | 'egg' | 'habitat' | 'landmark';
  /** habitat function for habitat POIs */
  fn?: string;
  food?: number;
}

export interface BehaviorContext {
  save: SaveData;
  chapter: ChapterId;
  leader: Agent | null;
  pois: PointOfInterest[];
  /** camera-relative desired move for the leader (-1..1) */
  moveX: number;
  moveZ: number;
  controlsEnabled: boolean;
  onEatAtBowl: (creatureId: string, bowlId: string) => void;
}

const TAU = Math.PI * 2;

function angleLerp(a: number, b: number, t: number): number {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * t;
}

function baseSpeed(c: Creature): number {
  return 2.5 * BODY_TYPES[c.genome.body].speed * (0.8 + 0.2 * growthScale(c.growth));
}

function steerTo(a: Agent, c: Creature, tx: number, tz: number, speed: number, dt: number, ctx: BehaviorContext): boolean {
  const dx = tx - a.x;
  const dz = tz - a.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.35) {
    a.moving = false;
    a.speed = 0;
    return true;
  }
  const desired = Math.atan2(dx, dz);
  a.heading = angleLerp(a.heading, desired, Math.min(1, dt * 7));
  const sp = Math.min(speed, dist * 3);
  const r = BODY_TYPES[c.genome.body].radius * growthScale(c.growth);
  const [nx, nz, blocked] = resolveMove(a.x, a.z, Math.sin(a.heading) * sp * dt, Math.cos(a.heading) * sp * dt, r, ctx.chapter, [], ctx.save.mode);
  const moved = Math.hypot(nx - a.x, nz - a.z);
  a.x = nx;
  a.z = nz;
  a.moving = moved > 1e-4;
  a.speed = moved / Math.max(dt, 1e-4);
  if (blocked && moved < sp * dt * 0.2) a.stuckTime += dt;
  else a.stuckTime = Math.max(0, a.stuckTime - dt);
  return false;
}

function randomPointNear(cx: number, cz: number, radius: number, r: number, ctx: BehaviorContext): [number, number] | null {
  for (let i = 0; i < 12; i++) {
    const ang = Math.random() * TAU;
    const rad = radius * Math.sqrt(Math.random());
    const x = cx + Math.cos(ang) * rad;
    const z = cz + Math.sin(ang) * rad;
    if (isWalkable(x, z, r, ctx.chapter, [], ctx.save.mode)) return [x, z];
  }
  return null;
}

/** Player-controlled leader. */
export function updateLeader(a: Agent, c: Creature, dt: number, ctx: BehaviorContext): void {
  const input = runtime.input;
  const speed = baseSpeed(c) * (input.run ? 1.55 : 1);
  const mag = Math.hypot(ctx.moveX, ctx.moveZ);
  a.stateTime += dt;
  if (a.state === 'reacting' && a.stateTime < 1.2 && mag < 0.1) {
    a.moving = false;
  } else if (ctx.controlsEnabled && mag > 0.08) {
    input.clickTarget = null;
    const m = Math.min(1, mag);
    const desired = Math.atan2(ctx.moveX, ctx.moveZ);
    a.heading = angleLerp(a.heading, desired, Math.min(1, dt * 10));
    const r = BODY_TYPES[c.genome.body].radius * growthScale(c.growth);
    const step = speed * m * dt;
    const [nx, nz] = resolveMove(a.x, a.z, Math.sin(desired) * step, Math.cos(desired) * step, r, ctx.chapter, [], ctx.save.mode);
    const moved = Math.hypot(nx - a.x, nz - a.z);
    a.x = nx;
    a.z = nz;
    a.moving = moved > 1e-4;
    a.speed = moved / dt;
    a.state = 'controlled';
  } else if (ctx.controlsEnabled && input.clickTarget) {
    const arrived = steerTo(a, c, input.clickTarget[0], input.clickTarget[1], speed, dt, ctx);
    if (arrived || a.stuckTime > 0.8) {
      input.clickTarget = null;
      a.stuckTime = 0;
    }
    a.state = 'controlled';
  } else {
    a.moving = false;
    a.speed = 0;
    if (a.state !== 'reacting' && a.state !== 'sleeping') a.state = 'controlled';
    if (a.state === 'sleeping' && a.stateTime > 2.5) a.state = 'controlled';
  }
  // idle curiosity: look at nearby points of interest
  if (!a.moving && Math.random() < dt * 0.4) {
    const poi = nearestPoi(a, ctx.pois, 4);
    a.lookAt = poi ? [poi.x, poi.z] : null;
  }
  if (a.moving) a.lookAt = null;
  footsteps(a, dt, 1);
}

function nearestPoi(a: Agent, pois: PointOfInterest[], within: number, filter?: (p: PointOfInterest) => boolean): PointOfInterest | null {
  let best: PointOfInterest | null = null;
  let bd = within;
  for (const p of pois) {
    if (filter && !filter(p)) continue;
    const d = Math.hypot(p.x - a.x, p.z - a.z);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

let stepSoundBudget = 0;
function footsteps(a: Agent, dt: number, vol: number): void {
  if (!a.moving) return;
  const prev = a.walkPhase;
  a.walkPhase += dt * (4 + a.speed * 3.2);
  if (Math.floor(prev / Math.PI) !== Math.floor(a.walkPhase / Math.PI)) {
    stepSoundBudget += 1;
    if (stepSoundBudget > 0) {
      audio.footstep(vol);
      stepSoundBudget = -1;
    }
  }
}

type Intent = 'explore' | 'investigate' | 'play' | 'socialize' | 'rest' | 'idle';

/** Autonomous companion behaviour: a needs- and personality-driven state machine. */
export function updateCompanion(a: Agent, c: Creature, dt: number, ctx: BehaviorContext, others: Agent[]): void {
  const p = PERSONALITIES[c.personality];
  const leader = ctx.leader;
  const followTarget =
    c.followTargetId === 'leader'
      ? leader
      : c.followTargetId
        ? runtime.agents.get(c.followTargetId) ?? leader
        : leader;
  const home = sanctuaryAnchor(ctx.save);
  const atHome = !c.followTargetId && !!c.staysHome && ctx.save.habitat.established;
  const anchor: [number, number] = atHome
    ? home.center
    : followTarget
      ? [followTarget.x, followTarget.z]
      : [a.x, a.z];
  const roam = atHome ? home.radius - 1 : c.followTargetId ? Math.max(2.2, p.followDistance + 0.8) : p.roamRadius;
  const speed = baseSpeed(c);
  const r = BODY_TYPES[c.genome.body].radius * growthScale(c.growth);
  a.stateTime += dt;
  a.nextDecision -= dt;

  const distAnchor = Math.hypot(a.x - anchor[0], a.z - anchor[1]);

  // Strong rule: never fall too far behind the leader/followTarget.
  const purposeful = !!a.focus && (a.focus.startsWith('eat:') || a.focus.startsWith('rest:')) && (a.state === 'walking' || a.state === 'eating' || a.state === 'resting');
  if (!atHome && followTarget && distAnchor > roam + (purposeful ? 14 : c.followTargetId ? 1.5 : 3.5) && a.state !== 'following' && a.state !== 'celebrating') {
    if (a.state === 'sleeping') setEmote(a, 'exclaim', 1.2);
    a.state = 'following';
    a.stateTime = 0;
    a.focus = null;
  }
  if (atHome && distAnchor > home.radius + 2 && a.state !== 'walking' && a.state !== 'celebrating') {
    a.state = 'walking';
    a.target = [home.center[0], home.center[1]];
    a.focus = null;
  }

  switch (a.state) {
    case 'following': {
      if (!followTarget) break;
      const side = Math.sin(a.wobble) > 0 ? 1 : -1;
      const behind = followTarget.heading + Math.PI + side * 0.6;
      const fd = p.followDistance + (Math.sin(runtime.time * 0.3 + a.wobble) * 0.4);
      const tx = followTarget.x + Math.sin(behind) * fd;
      const tz = followTarget.z + Math.cos(behind) * fd;
      const dl = Math.hypot(a.x - followTarget.x, a.z - followTarget.z);
      const sp = speed * (dl > 6 ? 1.6 : dl > 3.5 ? 1.2 : 0.95);
      const arrived = steerTo(a, c, tx, tz, sp, dt, ctx);
      if ((arrived || dl < fd + 0.4) && !followTarget.moving) {
        a.state = 'idle';
        a.stateTime = 0;
        a.nextDecision = 0.8 + Math.random() * 2;
        a.moving = false;
      }
      // stuck far away or across floating islands: quietly catch up
      if ((a.stuckTime > 2.5 && dl > 9) || dl > 22) {
        const spot = randomPointNear(followTarget.x, followTarget.z, 2.5, r, ctx);
        if (spot) {
          a.x = spot[0];
          a.z = spot[1];
        }
        a.stuckTime = 0;
      }
      break;
    }
    case 'walking':
    case 'exploring': {
      if (!a.target) {
        a.state = 'idle';
        break;
      }
      const arrived = steerTo(a, c, a.target[0], a.target[1], speed * (a.state === 'exploring' && c.personality === 'brave' ? 1.15 : 0.85), dt, ctx);
      if (arrived || a.stuckTime > 1.2 || a.stateTime > 12) {
        a.stuckTime = 0;
        a.target = null;
        // arrive → follow-up action depending on intent stored in focus
        const bowl = a.focus?.startsWith('eat:') ? ctx.pois.find((x) => x.id === a.focus!.slice(4)) : null;
        if (bowl && Math.hypot(bowl.x - a.x, bowl.z - a.z) > 1.7) {
          // could not reach the bowl this time
          a.focus = null;
          a.state = 'idle';
          a.nextDecision = 1.5;
        } else if (a.focus?.startsWith('eat:')) {
          a.heading = bowl ? Math.atan2(bowl.x - a.x, bowl.z - a.z) : a.heading;
          a.state = 'eating';
          a.stateTime = 0;
          a.nextDecision = 2.8;
          setEmote(a, 'food', 2.8);
          audio.eat();
        } else if (a.focus?.startsWith('poi:')) {
          a.state = 'investigating';
          a.stateTime = 0;
          a.nextDecision = 2 + Math.random() * 2;
          setEmote(a, 'question', 2);
          if (Math.random() < 0.5) audio.chirp(p.voice, 'curious');
        } else if (a.focus?.startsWith('soc:')) {
          const other = runtime.agents.get(a.focus.slice(4));
          a.state = 'socializing';
          a.stateTime = 0;
          a.nextDecision = 3 + Math.random() * 2;
          if (other) {
            a.lookAt = [other.x, other.z];
            other.lookAt = [a.x, a.z];
            setEmote(other, Math.random() < 0.5 ? 'heart' : 'note', 2);
          }
          setEmote(a, 'heart', 2.2);
          audio.chirp(p.voice, 'hello');
        } else if (a.focus?.startsWith('rest:')) {
          a.state = 'resting';
          a.stateTime = 0;
          a.nextDecision = 7 + Math.random() * 5;
        } else {
          a.state = 'idle';
          a.stateTime = 0;
          a.nextDecision = 1 + Math.random() * 2.5;
        }
      }
      break;
    }
    case 'eating': {
      a.moving = false;
      if (a.nextDecision <= 0) {
        if (a.focus?.startsWith('eat:')) ctx.onEatAtBowl(c.id, a.focus.slice(4));
        a.focus = null;
        a.state = 'idle';
        a.nextDecision = 1.5;
        setEmote(a, 'heart', 1.6);
      }
      break;
    }
    case 'playing': {
      // hop around the play partner (or in little circles)
      const partner = a.focus ? runtime.agents.get(a.focus) : null;
      const cx = partner ? partner.x : anchor[0];
      const cz = partner ? partner.z : anchor[1];
      const ang = runtime.time * 1.8 + a.wobble;
      const tx = cx + Math.cos(ang) * 1.3;
      const tz = cz + Math.sin(ang) * 1.3;
      if (isWalkable(tx, tz, r, ctx.chapter, [], ctx.save.mode)) steerTo(a, c, tx, tz, speed * 1.2, dt, ctx);
      if (Math.sin(runtime.time * 6 + a.wobble) > 0.97 && a.jump <= 0) a.jump = 0.5;
      if (a.nextDecision <= 0) {
        a.state = 'idle';
        a.focus = null;
        a.nextDecision = 1.5;
      }
      break;
    }
    case 'celebrating': {
      a.moving = false;
      if (Math.sin(runtime.time * 9 + a.wobble) > 0.72 && a.jump <= 0) a.jump = 0.55;
      if (a.nextDecision <= 0) {
        a.state = 'idle';
        a.focus = null;
        a.nextDecision = 1;
      }
      break;
    }
    case 'socializing':
    case 'investigating':
    case 'reacting':
    case 'curious': {
      a.moving = false;
      if (a.state === 'reacting' && a.stateTime > 1.4) a.nextDecision = Math.min(a.nextDecision, 0);
      if (a.nextDecision <= 0) {
        a.state = 'idle';
        a.focus = null;
        a.nextDecision = 0.5 + Math.random() * 1.5;
      }
      break;
    }
    case 'resting': {
      a.moving = false;
      if (a.stateTime > 3 && c.needs.energy < 60) {
        a.state = 'sleeping';
        a.stateTime = 0;
        setEmote(a, 'zzz', 4);
      } else if (a.nextDecision <= 0) {
        a.state = 'idle';
        a.nextDecision = 1;
      }
      break;
    }
    case 'sleeping': {
      a.moving = false;
      if (Math.random() < dt * 0.2) setEmote(a, 'zzz', 3);
      if ((c.needs.energy > 92 && a.stateTime > 6) || a.stateTime > 40) {
        a.state = 'idle';
        a.nextDecision = 1;
        audio.chirp(p.voice, 'sleepy');
      }
      break;
    }
    default: {
      // idle
      a.moving = false;
      a.speed = 0;
      if (Math.random() < dt * 0.3) {
        const poi = nearestPoi(a, ctx.pois, 5);
        a.lookAt = poi ? [poi.x, poi.z] : leader && Math.random() < 0.5 ? [leader.x, leader.z] : null;
      }
      if (a.nextDecision <= 0) decide(a, c, ctx, others, anchor, roam, r);
    }
  }

  // Separation: keep a little space between Oddlings (shy ones keep more).
  for (const o of others) {
    if (o === a) continue;
    const dx = a.x - o.x;
    const dz = a.z - o.z;
    const d = Math.hypot(dx, dz);
    const min = c.personality === 'shy' && getRelationship(ctx.save, a.id, o.id) < 20 ? 1.6 : 0.75;
    if (d > 1e-3 && d < min) {
      const push = ((min - d) / d) * 0.5 * Math.min(1, dt * 8);
      const nx = a.x + dx * push;
      const nz = a.z + dz * push;
      if (isWalkable(nx, nz, r, ctx.chapter, [], ctx.save.mode)) {
        a.x = nx;
        a.z = nz;
      }
    }
  }
  footsteps(a, dt, 0.45);
}

function decide(a: Agent, c: Creature, ctx: BehaviorContext, others: Agent[], anchor: [number, number], roam: number, r: number): void {
  const p = PERSONALITIES[c.personality];
  a.stateTime = 0;
  a.focus = null;
  // Needs first.
  if (c.needs.fullness < 45) {
    const bowl = ctx.pois.find((x) => x.kind === 'habitat' && x.fn === 'food' && (x.food ?? 0) > 0 && Math.hypot(x.x - a.x, x.z - a.z) < 18);
    if (bowl) {
      a.state = 'walking';
      a.target = [bowl.x + (Math.random() - 0.5) * 0.6, bowl.z + 0.75];
      a.focus = `eat:${bowl.id}`;
      setEmote(a, 'food', 1.5);
      return;
    }
  }
  if (c.needs.energy < 25) {
    const bed = ctx.pois.find((x) => x.kind === 'habitat' && (x.fn === 'rest' || x.fn === 'shelter') && Math.hypot(x.x - a.x, x.z - a.z) < 10);
    a.state = bed ? 'walking' : 'resting';
    a.target = bed ? [bed.x + (Math.random() - 0.5) * 0.8, bed.z + (Math.random() - 0.5) * 0.8] : null;
    a.focus = bed ? `rest:${bed.id}` : null;
    a.nextDecision = 8;
    return;
  }
  const w = { ...p.weights };
  if (c.needs.energy < 45) {
    w.rest *= 2.5;
    w.play *= 0.4;
  }
  const nearby = others.filter((o) => o !== a && Math.hypot(o.x - a.x, o.z - a.z) < 7);
  if (!nearby.length) {
    w.socialize = 0;
    w.play *= 0.4;
  }
  const intent = weightedPick<Intent>(Math.random, [
    ['explore', w.explore], ['investigate', w.investigate], ['play', w.play], ['socialize', w.socialize], ['rest', w.rest], ['idle', w.idle],
  ]);
  switch (intent) {
    case 'explore': {
      // brave/curious lean ahead of the leader
      let cx = anchor[0];
      let cz = anchor[1];
      if (ctx.leader && !c.staysHome && (c.personality === 'brave' || c.personality === 'curious')) {
        cx += Math.sin(ctx.leader.heading) * 2.5;
        cz += Math.cos(ctx.leader.heading) * 2.5;
      }
      const pt = randomPointNear(cx, cz, roam, r, ctx);
      if (pt) {
        a.state = 'exploring';
        a.target = pt;
      } else a.state = 'idle';
      a.nextDecision = 3;
      return;
    }
    case 'investigate': {
      const poi = nearestPoi(a, ctx.pois, roam + 2, (x) => Math.hypot(x.x - anchor[0], x.z - anchor[1]) < roam + 2);
      if (poi) {
        const ang = Math.random() * TAU;
        a.state = 'walking';
        a.target = [poi.x + Math.cos(ang) * 0.9, poi.z + Math.sin(ang) * 0.9];
        a.focus = `poi:${poi.id}`;
        a.lookAt = [poi.x, poi.z];
        if (c.personality === 'shy') setEmote(a, 'question', 1.5);
      } else {
        a.state = 'idle';
        a.nextDecision = 1.5;
      }
      return;
    }
    case 'play': {
      const partner = nearby[Math.floor(Math.random() * nearby.length)];
      a.state = 'playing';
      a.focus = partner?.id ?? null;
      a.nextDecision = 3 + Math.random() * 3;
      setEmote(a, 'note', 2);
      if (partner && partner.state === 'idle' && Math.random() < 0.6) {
        partner.state = 'playing';
        partner.focus = a.id;
        partner.nextDecision = a.nextDecision;
        partner.stateTime = 0;
      }
      if (Math.random() < 0.6) audio.chirp(p.voice, 'happy');
      return;
    }
    case 'socialize': {
      const target = nearby.sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))[0];
      if (target) {
        const ang = Math.atan2(a.x - target.x, a.z - target.z);
        a.state = 'walking';
        a.target = [target.x + Math.sin(ang) * 1.1, target.z + Math.cos(ang) * 1.1];
        a.focus = `soc:${target.id}`;
      } else a.state = 'idle';
      return;
    }
    case 'rest': {
      a.state = 'resting';
      a.nextDecision = 5 + Math.random() * 5;
      return;
    }
    default: {
      a.state = 'idle';
      a.nextDecision = 1.5 + Math.random() * 3;
      if (Math.random() < 0.15) audio.chirp(p.voice * 0.95, 'curious');
    }
  }
}

/** All Oddlings near a spot react to an event (a discovery, a hatching…). */
export function reactNear(x: number, z: number, radius: number, emote: Parameters<typeof setEmote>[1]): void {
  for (const a of runtime.agents.values()) {
    if (Math.hypot(a.x - x, a.z - z) > radius) continue;
    a.lookAt = [x, z];
    a.jump = 0.7;
    setEmote(a, emote, 2.2);
    if (a.state !== 'controlled') {
      a.state = 'reacting';
      a.stateTime = 0;
      a.nextDecision = 1.6;
      a.target = null;
    } else {
      a.state = 'reacting';
      a.stateTime = 0;
    }
  }
}

export function groundY(x: number, z: number): number {
  return heightAt(x, z);
}
