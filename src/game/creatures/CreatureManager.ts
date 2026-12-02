import type { Creature } from '../../types/creature';
import { getSave, getUI, pushToast, updateSave, updateUI } from '../core/GameState';
import { makeAgent, runtime, setEmote } from '../core/Runtime';
import { events } from '../../services/eventService';
import { audio } from '../../services/audioService';
import { addJournal } from '../story/JournalManager';
import { requestSave } from '../core/autosave';
import { addRelationship, type RelationshipLevel } from './CreatureRelationships';
import { tickNeeds, needsAverage } from './CreatureNeeds';
import { PERSONALITIES } from '../../data/personalities';
import { growthStage, STAGE_LABEL } from '../genetics/GeneticTraits';
import { nearestWalkable } from '../world/WorldManager';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import { relationshipMilestoneMessage, sanctuaryAnchor } from '../cozy/CozySimulation';

export function worldCreatures(): Creature[] {
  const s = getSave();
  return s.creatureOrder.map((id) => s.creatures[id]).filter((c): c is Creature => !!c && c.named);
}

function recordRelationshipMilestones(
  milestones: { aId: string; bId: string; level: RelationshipLevel }[],
): void {
  if (!milestones.length) return;
  const s = getSave();
  for (const m of milestones) {
    const a = s.creatures[m.aId];
    const b = s.creatures[m.bId];
    if (!a || !b) continue;
    const msg = relationshipMilestoneMessage(a.name, b.name, m.level);
    if (!msg) continue;
    pushToast({ title: `${m.level}!`, text: msg, tone: 'discovery', icon: 'heart' }, 3400);
    addJournal({ kind: 'creature', title: `${a.name} & ${b.name}: ${m.level}`, text: msg, creatureId: a.id });
  }
}

/** Make sure every named creature has a live agent in the world (and nothing else does). */
export function syncAgents(): void {
  const s = getSave();
  const valid = new Set(worldCreatures().map((c) => c.id));
  for (const id of [...runtime.agents.keys()]) if (!valid.has(id)) runtime.agents.delete(id);
  for (const c of worldCreatures()) {
    if (!runtime.agents.has(c.id)) {
      const [x, z] = nearestWalkable(c.position[0], c.position[1], 0.35, s.story.chapterId, s.mode);
      const a = makeAgent(c.id, x, z);
      if (c.id === s.leaderId) a.heading = s.world.heading;
      runtime.agents.set(c.id, a);
    }
  }
}

export function confirmName(creatureId: string, rawName: string): void {
  const name = rawName.trim().slice(0, 16);
  const s = getSave();
  const c = s.creatures[creatureId];
  if (!c || !name) return;
  const egg = s.eggs[c.eggId];
  const isFirst = !s.leaderId;
  updateSave((d) => {
    const cr = d.creatures[creatureId];
    cr.name = name;
    cr.named = true;
    if (!d.creatureOrder.includes(creatureId)) d.creatureOrder.push(creatureId);
    if (d.eggs[cr.eggId]) d.eggs[cr.eggId].state = 'hatched';
    if (!d.leaderId) d.leaderId = creatureId;
    for (const other of d.creatureOrder) {
      if (other !== creatureId) addRelationship(d, other, creatureId, egg?.kind === 'offspring' && cr.parentIds?.includes(other) ? 30 : 8);
    }
  });
  syncAgents();
  const agent = runtime.agents.get(creatureId);
  if (agent && egg) {
    agent.x = egg.position[0] + 0.2;
    agent.z = egg.position[1] + 0.9;
    agent.heading = 0;
    setEmote(agent, 'heart', 3);
  }
  const leader = s.leaderId ? runtime.agents.get(s.leaderId) : null;
  if (leader && agent && !isFirst) {
    leader.lookAt = [agent.x, agent.z];
    setEmote(leader, 'heart', 3);
  }
  audio.chirp(PERSONALITIES[c.personality].voice, 'hello');
  const discovery = egg?.kind === 'offspring' ? 'family' : 'hatch';
  addJournal({
    kind: discovery,
    title: `${name} hatched!`,
    text:
      egg?.kind === 'offspring'
        ? `${name} hatched from an egg crafted by ${c.parentIds?.map((id) => getSave().creatures[id]?.name).join(' & ')}.`
        : `${name} the ${c.species} emerged from ${EGG_DEFINITIONS[egg?.definitionId ?? '']?.title.toLowerCase() ?? 'an egg'}.`,
    creatureId,
  });
  updateUI({ naming: null, reveal: null, hatch: null, mode: 'explore' });
  if (egg) {
    events.emit({ type: 'hatched', eggId: egg.id, definitionId: egg.definitionId, creatureId });
    events.emit({ type: 'named', creatureId, definitionId: egg.definitionId });
    if (egg.kind === 'offspring') events.emit({ type: 'offspring_hatched', creatureId });
  }
  requestSave(true);
}

export function renameCreature(id: string, name: string): void {
  const n = name.trim().slice(0, 16);
  if (!n) return;
  updateSave((d) => {
    if (d.creatures[id]) d.creatures[id].name = n;
  });
  requestSave();
}

export function setLeader(id: string): void {
  const c = getSave().creatures[id];
  if (!c?.named) return;
  updateSave((d) => {
    d.leaderId = id;
    d.creatures[id].staysHome = false;
    d.creatures[id].followTargetId = null;
  });
  const a = runtime.agents.get(id);
  if (a) {
    a.state = 'controlled';
    a.target = null;
    setEmote(a, 'sparkle', 2);
  }
  pushToast({ title: `Exploring as ${c.name}`, tone: 'info', icon: 'paw' });
  requestSave();
}

export function toggleFavourite(id: string): void {
  updateSave((d) => {
    if (d.creatures[id]) d.creatures[id].favourite = !d.creatures[id].favourite;
  });
  requestSave();
}

export function toggleStayHome(id: string): void {
  const s = getSave();
  if (id === s.leaderId || !s.habitat.established) return;
  updateSave((d) => {
    if (d.creatures[id]) {
      d.creatures[id].staysHome = !d.creatures[id].staysHome;
      if (d.creatures[id].staysHome) d.creatures[id].followTargetId = null;
    }
  });
  requestSave();
}

export function setFollowTarget(creatureId: string, targetId: string | null): void {
  const s = getSave();
  const c = s.creatures[creatureId];
  if (!c || creatureId === s.leaderId) return;
  const resolved = targetId === creatureId ? null : targetId;
  updateSave((d) => {
    const cr = d.creatures[creatureId];
    if (!cr) return;
    cr.followTargetId = resolved;
    if (resolved) cr.staysHome = false;
  });
  const a = runtime.agents.get(creatureId);
  if (a) {
    a.state = resolved ? 'following' : 'idle';
    a.stateTime = 0;
    a.target = null;
    a.focus = null;
    setEmote(a, resolved ? 'heart' : 'question', 1.8);
  }
  const targetName = resolved === 'leader' ? s.creatures[s.leaderId ?? '']?.name ?? 'Leader' : resolved ? s.creatures[resolved]?.name : null;
  pushToast(
    {
      title: resolved ? `${c.name} is following ${targetName ?? 'along'}` : `${c.name} is roaming freely`,
      tone: 'info',
      icon: 'paw',
    },
    2000,
  );
  requestSave();
}

export function sendCreatureToRest(creatureId: string): void {
  const s = getSave();
  const c = s.creatures[creatureId];
  const a = runtime.agents.get(creatureId);
  if (!c || !a) return;
  const beds = s.habitat.objects.filter((o) => o.itemId === 'moss_bed' || o.itemId === 'leaf_shelter' || o.itemId === 'fallen_log_bench');
  const nearest = beds.sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))[0];
  a.stateTime = 0;
  if (nearest) {
    a.state = 'walking';
    a.target = [nearest.x, nearest.z];
    a.focus = `rest:${nearest.uid}`;
    setEmote(a, 'zzz', 2);
  } else {
    a.state = 'resting';
    a.target = null;
    a.focus = null;
    a.nextDecision = 8;
    setEmote(a, 'zzz', 2.5);
  }
  pushToast({ title: `${c.name} is curling up to rest`, tone: 'info', icon: 'moon' }, 2000);
}

const CARE = {
  pet: { happiness: 6, energy: 0, fullness: 0, relationship: 1.5, growth: 1 },
  play: { happiness: 14, energy: -7, fullness: -3, relationship: 4, growth: 3 },
  feed: { happiness: 4, energy: 2, fullness: 32, relationship: 2, growth: 3 },
} as const;

/** Direct care from the player's Oddling. Every action changes real state and triggers a behaviour. */
export function careAction(creatureId: string, action: 'pet' | 'play' | 'feed'): boolean {
  const s = getSave();
  const c = s.creatures[creatureId];
  const a = runtime.agents.get(creatureId);
  const leaderId = s.leaderId;
  const leader = leaderId ? runtime.agents.get(leaderId) : null;
  if (!c || !a) return false;
  if (action === 'feed') {
    if ((s.inventory.sweetberry ?? 0) <= 0) {
      audio.denied();
      pushToast({ title: 'No sweetberries', text: 'Gather berries from the red bushes first.', tone: 'warn', icon: 'berry' });
      return false;
    }
    if (c.needs.fullness > 92) {
      pushToast({ title: `${c.name} is full!`, text: 'Maybe later.', tone: 'info', icon: 'berry' });
      setEmote(a, 'heart', 1.5);
      return false;
    }
  }
  if (action === 'play' && c.needs.energy < 15) {
    pushToast({ title: `${c.name} is too sleepy to play`, text: 'Let them rest in the Moss Bed.', tone: 'info', icon: 'moon' });
    setEmote(a, 'zzz', 2);
    return false;
  }
  const fx = CARE[action];
  const milestones: { aId: string; bId: string; level: RelationshipLevel }[] = [];
  updateSave((d) => {
    const cr = d.creatures[creatureId];
    cr.needs.happiness = Math.min(100, cr.needs.happiness + fx.happiness);
    cr.needs.energy = Math.max(5, Math.min(100, cr.needs.energy + fx.energy));
    cr.needs.fullness = Math.max(5, Math.min(100, cr.needs.fullness + fx.fullness));
    cr.growth += fx.growth;
    if (action === 'feed') d.inventory.sweetberry -= 1;
    if (leaderId && leaderId !== creatureId) {
      const res = addRelationship(d, leaderId, creatureId, fx.relationship);
      if (res.crossed) milestones.push({ aId: leaderId, bId: creatureId, level: res.nextLevel });
    }
  });
  recordRelationshipMilestones(milestones);
  const p = PERSONALITIES[c.personality];
  a.stateTime = 0;
  a.target = null;
  if (leader) a.lookAt = [leader.x, leader.z];
  if (action === 'pet') {
    a.state = 'reacting';
    a.jump = 0.6;
    setEmote(a, 'heart', 2.4);
    audio.chirp(p.voice, 'happy');
  } else if (action === 'play') {
    a.state = 'playing';
    a.focus = leaderId;
    a.nextDecision = 5;
    setEmote(a, 'note', 3);
    if (leader) {
      leader.jump = 0.8;
      setEmote(leader, 'note', 2.5);
    }
    audio.chirp(p.voice, 'happy');
    window.setTimeout(() => audio.chirp(p.voice * 1.1, 'surprised'), 500);
  } else {
    a.state = 'eating';
    a.nextDecision = 2.6;
    setEmote(a, 'food', 2.6);
    audio.eat();
  }
  events.emit({ type: 'care', action, creatureId });
  checkGrowthMilestone(creatureId);
  requestSave();
  return true;
}

/** Everyone gathers at the Moss Bed and naps. */
export function restAtBed(bedX: number, bedZ: number): void {
  const s = getSave();
  const ids = worldCreatures().map((c) => c.id);
  updateUI({ fade: 1, careTarget: null, prompt: null });
  ids.forEach((id, i) => {
    const a = runtime.agents.get(id);
    if (!a) return;
    const ang = (i / Math.max(1, ids.length)) * Math.PI * 2;
    a.x = bedX + Math.cos(ang) * 0.6;
    a.z = bedZ + Math.sin(ang) * 0.5;
    a.state = 'sleeping';
    a.stateTime = 0;
    a.nextDecision = 6;
    a.target = null;
    setEmote(a, 'zzz', 5);
  });
  const milestones: { aId: string; bId: string; level: RelationshipLevel }[] = [];
  updateSave((d) => {
    for (const id of ids) {
      const cr = d.creatures[id];
      cr.needs.energy = 100;
      cr.needs.comfort = Math.min(100, cr.needs.comfort + 25);
      cr.needs.happiness = Math.min(100, cr.needs.happiness + 10);
      cr.growth += 4;
    }
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const res = addRelationship(d, ids[i], ids[j], 3);
        if (res.crossed) milestones.push({ aId: ids[i], bId: ids[j], level: res.nextLevel });
      }
    }
  });
  recordRelationshipMilestones(milestones);
  window.setTimeout(() => updateUI({ fade: 0, caption: null }), 2200);
  updateUI({ caption: 'A cosy nap later…' });
  window.setTimeout(() => {
    for (const id of ids) {
      const a = runtime.agents.get(id);
      if (a && id === s.leaderId) a.state = 'controlled';
    }
  }, 2300);
  events.emit({ type: 'care', action: 'rest' });
  requestSave(true);
}

const lastStage = new Map<string, string>();
export function checkGrowthMilestone(id: string): void {
  const c = getSave().creatures[id];
  if (!c) return;
  const st = growthStage(c.growth);
  const prev = lastStage.get(id);
  lastStage.set(id, st);
  if (prev && prev !== st) {
    audio.discovery();
    pushToast({ title: `${c.name} grew up a little!`, text: `Now a ${STAGE_LABEL[st]}.`, tone: 'discovery', icon: 'sprout' });
    addJournal({ kind: 'creature', title: `${c.name} became a ${STAGE_LABEL[st]}`, text: st === 'mature' ? `${c.name} is fully grown and could now pass traits to a new generation.` : `${c.name} is growing fast.`, creatureId: id });
    const a = runtime.agents.get(id);
    if (a) {
      a.jump = 1;
      a.state = 'celebrating';
      a.stateTime = 0;
      a.nextDecision = 2.4;
      setEmote(a, 'sparkle', 2.8);
    }
    if (st === 'mature' && getSave().story.flags.lab_unlocked && !getSave().story.flags.first_mature_tip) {
      updateSave((d) => {
        d.story.flags.first_mature_tip = true;
      });
    }
  }
}

export function primeGrowthStages(): void {
  for (const c of Object.values(getSave().creatures)) lastStage.set(c.id, growthStage(c.growth));
}

export function grantGrowthToAll(amount: number): void {
  updateSave((d) => {
    for (const id of d.creatureOrder) if (d.creatures[id]?.named) d.creatures[id].growth = Math.min(160, d.creatures[id].growth + amount);
  });
  for (const id of getSave().creatureOrder) checkGrowthMilestone(id);
}

let needsAccum = 0;
let relAccum = 0;
/** Slow simulation tick: needs, growth and proximity relationships. Batched to keep React quiet. */
export function tickCreatures(dt: number): void {
  needsAccum += dt;
  relAccum += dt;
  if (needsAccum < 2) return;
  const step = needsAccum;
  needsAccum = 0;
  const mode = getUI().mode;
  if (mode !== 'explore' && mode !== 'placing' && mode !== 'photo') return;
  const s = getSave();
  const anchor = sanctuaryAnchor(s);
  const comforts = s.habitat.objects.filter(
    (o) =>
      o.itemId === 'moss_bed' ||
      o.itemId === 'leaf_shelter' ||
      o.itemId === 'pebble_lantern' ||
      o.itemId === 'garden_pond' ||
      o.itemId === 'fallen_log_bench',
  );
  const pairs: [string, string, number][] = [];
  if (relAccum > 6) {
    relAccum = 0;
    const list = worldCreatures();
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = runtime.agents.get(list[i].id);
        const b = runtime.agents.get(list[j].id);
        if (!a || !b) continue;
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d < 3.5) {
          const social = a.state === 'socializing' || b.state === 'socializing' || a.state === 'playing' || b.state === 'playing';
          const sleeping = a.state === 'sleeping' && b.state === 'sleeping';
          pairs.push([list[i].id, list[j].id, social ? 0.8 : sleeping ? 0.5 : (a.moving && b.moving) ? 0.35 : 0.15]);
        }
      }
  }
  const milestones: { aId: string; bId: string; level: RelationshipLevel }[] = [];
  updateSave((d) => {
    for (const id of d.creatureOrder) {
      const c = d.creatures[id];
      if (!c?.named) continue;
      const a = runtime.agents.get(id);
      const nearHome = !!a && d.habitat.established && Math.hypot(a.x - anchor.center[0], a.z - anchor.center[1]) < anchor.radius + 1;
      const nearComfort = !!a && comforts.some((o) => Math.hypot(a.x - o.x, a.z - o.z) < 2.4);
      c.needs = tickNeeds(c, a, step, nearHome, nearComfort);
      if (needsAverage(c.needs) > 50) c.growth = Math.min(160, c.growth + step * 0.02);
    }
    for (const [a, b, v] of pairs) {
      const res = addRelationship(d, a, b, v);
      if (res.crossed) milestones.push({ aId: a, bId: b, level: res.nextLevel });
    }
  });
  recordRelationshipMilestones(milestones);
  for (const id of s.creatureOrder) checkGrowthMilestone(id);
}
