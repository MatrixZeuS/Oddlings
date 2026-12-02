import { getSave, getUI, pushToast, updateSave, updateUI } from '../core/GameState';
import { runtime, setEmote } from '../core/Runtime';
import { INTERACTABLES, GATES, COLLECTIBLE_SPAWNS, PORTALS } from '../../data/worldAreas';
import { chapterAtLeast } from '../../data/chapters';
import { isGateOpen } from './WorldManager';
import { openIslandsModal, travelToIsland } from '../core/GameManager';
import { availableSpawns, collect, itemName } from '../inventory/MaterialManager';
import { beginHatch, discoverEgg } from '../eggs/EggManager';
import { eggTitle } from '../eggs/EggFactory';
import { events } from '../../services/eventService';
import { showDialog } from '../story/StoryPresenter';
import { audio } from '../../services/audioService';
import { HABITAT_ITEMS } from '../../data/habitatItems';
import { fillBowl } from '../habitat/HabitatManager';
import { restAtBed } from '../creatures/CreatureManager';
import { reactNear } from '../creatures/CreatureBehavior';
import { PERSONALITIES } from '../../data/personalities';
import { addJournal } from '../story/JournalManager';
import { requestSave } from '../core/autosave';
import type { PointOfInterest } from '../creatures/CreatureBehavior';
import { LANDMARK_POIS } from '../../data/landmarks';
import { canDiscoverCozyEgg, markCozyEggDiscovered } from '../cozy/CozyDiscoveryManager';
import { sanctuaryAnchor } from '../cozy/CozySimulation';

type Candidate = { id: string; label: string; verb: string; x: number; z: number; dist: number; priority: number; run: () => void };

const EGG_CHAPTER: Record<string, Parameters<typeof chapterAtLeast>[1]> = {
  hollow_egg: 'ch1',
  crystal_egg: 'ch3',
  moss_egg: 'ch3',
  starlight_egg: 'ch4',
  first_egg: 'prologue',
  cloud_egg: 'prologue',
  shadow_egg: 'prologue',
  crafted: 'ch5',
};

function leaderAgent() {
  const s = getSave();
  return s.leaderId ? runtime.agents.get(s.leaderId) ?? null : null;
}

function companionsInvestigate(x: number, z: number): void {
  const s = getSave();
  for (const [id, a] of runtime.agents) {
    if (id === s.leaderId) continue;
    if (Math.hypot(a.x - x, a.z - z) > 10) continue;
    a.state = 'walking';
    a.target = [x + (Math.random() - 0.5) * 2, z + (Math.random() - 0.5) * 2 + 1];
    a.focus = 'poi:event';
    a.stateTime = 0;
  }
}

const CLUE_TEXT: Record<string, { title: string; lines: string[] }> = {
  clue_shells: {
    title: 'Ancient Shell Fragments',
    lines: [
      'Dozens of old eggshells, worn smooth by time. Each is patterned differently…',
      '…but some share the same speckles, the same swirls — as if passed down from shell to shell.',
    ],
  },
  clue_carvings: {
    title: 'Carved Stones',
    lines: [
      'Simple carvings: two Oddlings facing each other, a small egg between them.',
      'Below, a third Oddling — with the ears of one and the tail of the other.',
    ],
  },
  clue_inscription: {
    title: 'The Standing Stone',
    lines: [
      'Faint marks spiral around the stone: a petal, a seed, a crystal, a sun, a cloud — each connected to a tiny Oddling shape.',
      'The meadow itself seems to leave its mark on new life.',
    ],
  },
};

function interactAuthored(id: string): void {
  const s = getSave();
  const leader = leaderAgent();
  switch (id) {
    case 'fallen_log': {
      updateSave((d) => {
        d.story.flags.trail_revealed = true;
      });
      audio.discovery();
      if (leader) reactNear(leader.x, leader.z, 8, 'exclaim');
      showDialog({
        title: 'The Fallen Tree',
        lines: [
          'Inside the hollow log, tiny glowing motes stir — and drift out, one by one, along the path to the north.',
          'They seem to want to be followed.',
        ],
      });
      addJournal({ kind: 'discovery', title: 'A glowing trail', text: 'Glowing motes rose from the fallen tree and drifted north.' });
      events.emit({ type: 'interact', targetId: id });
      requestSave(true);
      break;
    }
    case 'abandoned_nest':
      audio.discovery();
      events.emit({ type: 'interact', targetId: id });
      break;
    case 'clue_shells':
    case 'clue_carvings':
    case 'clue_inscription': {
      audio.discovery();
      showDialog(CLUE_TEXT[id]);
      updateSave((d) => {
        d.story.flags[id] = true;
        d.story.objectiveProgress.c4_clues = ['clue_shells', 'clue_carvings', 'clue_inscription'].filter((c) => d.story.flags[c]).length;
      });
      updateUI((ui) => ({ objectiveFlash: ui.objectiveFlash + 1 }));
      events.emit({ type: 'interact', targetId: id });
      const n = getSave().story.objectiveProgress.c4_clues ?? 0;
      if (n >= 3 && !getSave().story.flags.clues_done) {
        updateSave((d) => {
          d.story.flags.clues_done = true;
        });
        events.emit({ type: 'flag', flag: 'clues_done' });
      }
      requestSave(true);
      break;
    }
    case 'heartstone': {
      if (!s.story.flags.clues_done) {
        showDialog({ title: 'The Heartstone', lines: ['The stone is cool and quiet. Perhaps the clues around the ring will explain what it is for.'] });
        return;
      }
      if (leader) reactNear(leader.x, leader.z, 10, 'sparkle');
      events.emit({ type: 'interact', targetId: id });
      break;
    }
  }
}

let lastCandidates: Candidate[] = [];
let throttle = 0;

/** Called every frame. Updates the contextual prompt and handles egg noticing. */
export function updateInteractions(dt: number): void {
  throttle -= dt;
  if (throttle > 0) return;
  throttle = 0.12;
  const ui = getUI();
  if (ui.mode !== 'explore' || runtime.panelOpen) {
    if (ui.prompt) updateUI({ prompt: null });
    lastCandidates = [];
    return;
  }
  const s = getSave();
  const leader = leaderAgent();
  if (!leader) return;
  const ch = s.story.chapterId;
  const cands: Candidate[] = [];
  const add = (c: Omit<Candidate, 'dist'>, radius: number) => {
    const d = Math.hypot(c.x - leader.x, c.z - leader.z);
    if (d <= radius) cands.push({ ...c, dist: d });
  };

  // Eggs
  for (const egg of Object.values(s.eggs)) {
    if (egg.state === 'hatched' || egg.state === 'hatching') continue;
    if (s.mode !== 'cozy' && !chapterAtLeast(ch, EGG_CHAPTER[egg.definitionId] ?? 'prologue')) continue;
    const d = Math.hypot(egg.position[0] - leader.x, egg.position[1] - leader.z);
    if (egg.state === 'hidden') {
      const canNotice = s.mode === 'cozy'
        ? canDiscoverCozyEgg(s, egg) && d < 3.4
        : d < 3.4 && egg.definitionId !== 'first_egg' && (egg.definitionId !== 'hollow_egg' || s.story.completedObjectives.includes('c1_trail') || d < 2.2);
      if (canNotice) {
        discoverEgg(egg.id);
        if (s.mode === 'cozy') {
          updateSave((dSave) => markCozyEggDiscovered(dSave, egg.definitionId));
        }
        leader.lookAt = [egg.position[0], egg.position[1]];
        leader.jump = 0.7;
        leader.state = 'reacting';
        leader.stateTime = 0;
        setEmote(leader, 'exclaim', 2.4);
        const c = s.creatures[s.leaderId!];
        if (c) audio.chirp(PERSONALITIES[c.personality].voice, 'surprised');
        companionsInvestigate(egg.position[0], egg.position[1]);
      }
      continue;
    }
    add({ id: `egg:${egg.id}`, label: eggTitle(egg), verb: egg.kind === 'offspring' ? 'Help it hatch' : 'Examine the egg', x: egg.position[0], z: egg.position[1], priority: 3, run: () => beginHatch(egg.id) }, 2.4);
  }

  for (const it of INTERACTABLES) {
    if (s.mode !== 'cozy' && !chapterAtLeast(ch, it.activeFrom)) continue;
    if (it.hideFlag && s.story.flags[it.hideFlag]) continue;
    add({ id: it.id, label: it.label, verb: it.verb, x: it.x, z: it.z, priority: 2, run: () => interactAuthored(it.id) }, it.radius);
  }

  for (const g of GATES) {
    if (isGateOpen(g, ch, s.mode)) continue;
    add({ id: `gate:${g.id}`, label: g.name, verb: 'Inspect', x: g.x, z: g.z, priority: 0, run: () => showDialog({ title: g.name, lines: [g.lockedText] }) }, g.radius + 1.6);
  }

  for (const p of PORTALS) {
    add(
      {
        id: `portal:${p.id}`,
        label: p.label,
        verb: p.verb,
        x: p.x,
        z: p.z,
        priority: 2.3,
        run: () => {
          if (p.opensIslands) openIslandsModal(true);
          else if (p.targetIslandId) travelToIsland(p.targetIslandId);
        },
      },
      p.radius,
    );
  }

  for (const sp of availableSpawns(s)) {
    add({ id: `col:${sp.id}`, label: itemName(sp.item), verb: sp.item === 'sweetberry' ? 'Pick' : 'Collect', x: sp.x, z: sp.z, priority: 2.5, run: () => collectWithAnim(sp.id) }, 1.7);
  }

  if (s.habitat.established) {
    for (const o of s.habitat.objects) {
      const def = HABITAT_ITEMS[o.itemId];
      if (def.fn === 'food') add({ id: `hab:${o.uid}`, label: `${def.name} (${o.food ?? 0} berries)`, verb: 'Fill with berries', x: o.x, z: o.z, priority: 1.5, run: () => fillBowl(o.uid) }, 1.9);
      if (def.fn === 'rest') add({ id: `hab:${o.uid}`, label: def.name, verb: 'Rest together', x: o.x, z: o.z, priority: 1.4, run: () => restAtBed(o.x, o.z) }, 2);
      if (def.fn === 'toy')
        add({ id: `hab:${o.uid}`, label: def.name, verb: 'Bounce it', x: o.x, z: o.z, priority: 1, run: () => {
          audio.place();
          reactNear(o.x, o.z, 7, 'note');
          for (const [id, a] of runtime.agents) if (id !== s.leaderId && Math.hypot(a.x - o.x, a.z - o.z) < 7) { a.state = 'playing'; a.focus = null; a.nextDecision = 4; }
          events.emit({ type: 'care', action: 'play' });
        } }, 1.6);
      if (o.itemId === 'garden_pond')
        add({ id: `hab:${o.uid}`, label: def.name, verb: 'Splash softly', x: o.x, z: o.z, priority: 1.1, run: () => {
          audio.discovery();
          reactNear(o.x, o.z, 6, 'sparkle');
          updateSave((d) => {
            if (s.leaderId && d.creatures[s.leaderId]) {
              d.creatures[s.leaderId].needs.comfort = Math.min(100, d.creatures[s.leaderId].needs.comfort + 8);
              d.creatures[s.leaderId].needs.happiness = Math.min(100, d.creatures[s.leaderId].needs.happiness + 6);
            }
          });
          pushToast({ title: 'Cool water ripples', text: 'Your Oddlings love listening to the water.', tone: 'info', icon: 'sparkles' }, 2000);
        } }, 1.9);
    }
  }

  for (const [id, a] of runtime.agents) {
    if (id === s.leaderId) continue;
    const c = s.creatures[id];
    if (!c) continue;
    add({ id: `cr:${id}`, label: c.name, verb: 'Care', x: a.x, z: a.z, priority: 1.2, run: () => updateUI({ careTarget: id }) }, 1.9);
  }

  cands.sort((a, b) => a.dist - a.priority * 0.4 - (b.dist - b.priority * 0.4));
  lastCandidates = cands;
  const best = cands[0];
  const cur = ui.prompt;
  if (!best) {
    if (cur) updateUI({ prompt: null });
  } else if (!cur || cur.id !== best.id || cur.label !== best.label) {
    updateUI({ prompt: { id: best.id, label: best.label, verb: best.verb } });
  }
  if (ui.careTarget) {
    const a = runtime.agents.get(ui.careTarget);
    if (!a || Math.hypot(a.x - leader.x, a.z - leader.z) > 3.2) updateUI({ careTarget: null });
  }
}

export function performInteract(): void {
  const ui = getUI();
  if (ui.mode !== 'explore' || !ui.prompt || ui.dialog) return;
  const c = lastCandidates.find((x) => x.id === ui.prompt!.id);
  if (!c) return;
  const leader = leaderAgent();
  if (leader) {
    leader.heading = Math.atan2(c.x - leader.x, c.z - leader.z);
    leader.lookAt = [c.x, c.z];
  }
  audio.ui();
  c.run();
}

function collectWithAnim(spawnId: string): void {
  const sp = COLLECTIBLE_SPAWNS.find((x) => x.id === spawnId);
  const leader = leaderAgent();
  if (leader && sp) {
    leader.jump = 0.5;
    leader.state = 'reacting';
    leader.stateTime = 0;
    setEmote(leader, sp.item === 'sweetberry' ? 'food' : 'sparkle', 1.4);
  }
  collectingFx.push({ spawnId, t: 0 });
  collect(spawnId);
}

/** Pickup animations read by the collectibles renderer. */
export const collectingFx: { spawnId: string; t: number }[] = [];

/** Points of interest for companions to investigate. */
export function buildPois(): PointOfInterest[] {
  const s = getSave();
  const pois: PointOfInterest[] = [];
  for (const sp of availableSpawns(s)) pois.push({ id: sp.id, x: sp.x, z: sp.z, kind: 'collectible' });
  for (const it of INTERACTABLES) {
    if ((s.mode === 'cozy' || chapterAtLeast(s.story.chapterId, it.activeFrom)) && !(it.hideFlag && s.story.flags[it.hideFlag])) {
      pois.push({ id: it.id, x: it.x, z: it.z, kind: 'interactable' });
    }
  }
  for (const e of Object.values(s.eggs)) if (e.state === 'discovered') pois.push({ id: e.id, x: e.position[0], z: e.position[1], kind: 'egg' });
  for (const o of s.habitat.objects) pois.push({ id: o.uid, x: o.x, z: o.z, kind: 'habitat', fn: HABITAT_ITEMS[o.itemId].fn, food: o.food });
  for (const l of LANDMARK_POIS) pois.push({ id: l.id, x: l.x, z: l.z, kind: 'landmark' });
  for (const p of PORTALS) pois.push({ id: p.id, x: p.x, z: p.z, kind: 'landmark' });
  return pois;
}

export function homeDistance(x: number, z: number): number {
  const anchor = sanctuaryAnchor(getSave());
  return Math.hypot(x - anchor.center[0], z - anchor.center[1]);
}
