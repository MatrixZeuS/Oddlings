import { getSave, getUI, updateUI } from '../core/GameState';
import { runtime } from '../core/Runtime';
import { STAGE_START, stageAt, type HatchStageId } from './HatchingEvents';
import { audio } from '../../services/audioService';
import { revealHatchling } from './EggManager';
import { saveService } from '../../services/saveService';
import { PERSONALITIES } from '../../data/personalities';

let lastStage: HatchStageId | null = null;
let crackTimer = 0;
let trembleTimer = 0;
let revealedEgg: string | null = null;

export function canSkipHatch(): boolean {
  return saveService.hasSeen('hatch') || runtime.hatchTime > 2;
}

export function requestSkipHatch(): void {
  const ui = getUI();
  if (!ui.hatch || !canSkipHatch()) return;
  if (runtime.hatchTime < STAGE_START.emerge) {
    runtime.hatchTime = STAGE_START.emerge + 0.2;
    audio.hatchBurst();
  } else if (runtime.hatchTime < STAGE_START.reveal) runtime.hatchTime = STAGE_START.reveal - 0.05;
}

/** Drives the hatching timeline, audio cues and captions. Visuals read `runtime.hatchTime`. */
export function updateHatching(dt: number): void {
  const ui = getUI();
  if (ui.mode !== 'hatching' || !ui.hatch) {
    lastStage = null;
    revealedEgg = null;
    return;
  }
  runtime.hatchTime += dt;
  const t = runtime.hatchTime;
  const st = stageAt(t);
  const egg = getSave().eggs[ui.hatch.eggId];
  if (st.id !== lastStage) {
    lastStage = st.id;
    updateUI({ hatchStage: st.id });
    onStageEnter(st.id, ui.hatch.opening, egg?.creatureId);
  }
  if (st.id === 'tremble' || st.id === 'crack' || st.id === 'light') {
    trembleTimer -= dt;
    if (trembleTimer <= 0) {
      const intensity = st.id === 'tremble' ? 0.5 + st.progress * 0.5 : 1;
      audio.eggTremble(intensity);
      trembleTimer = st.id === 'tremble' ? 0.75 - st.progress * 0.35 : 0.35;
    }
  }
  if (st.id === 'crack' || st.id === 'light') {
    crackTimer -= dt;
    if (crackTimer <= 0) {
      audio.eggCrack(0.6 + Math.random() * 0.5);
      crackTimer = 0.18 + Math.random() * 0.35;
    }
  }
  if (st.id === 'reveal' && revealedEgg !== ui.hatch.eggId && egg) {
    revealedEgg = ui.hatch.eggId;
    saveService.markSeen('hatch');
    revealHatchling(egg.id);
  }
}

function onStageEnter(id: HatchStageId, opening: boolean, creatureId?: string): void {
  const c = creatureId ? getSave().creatures[creatureId] : null;
  const voice = c ? PERSONALITIES[c.personality].voice : 1;
  switch (id) {
    case 'focus':
      audio.setHush(0.7);
      updateUI({ caption: null });
      break;
    case 'glow':
      if (opening) updateUI({ caption: 'Something wonderful begins…' });
      break;
    case 'crack':
      if (opening) updateUI({ caption: null });
      break;
    case 'light':
      audio.eggGlowRise(1.4);
      break;
    case 'burst':
      audio.hatchBurst();
      break;
    case 'emerge':
      window.setTimeout(() => audio.chirp(voice * 1.15, 'surprised'), 900);
      break;
    case 'greet':
      audio.setHush(0);
      audio.chirp(voice, 'hello');
      window.setTimeout(() => audio.chirp(voice * 1.05, 'happy'), 1200);
      if (opening) updateUI({ caption: 'Welcome to the world of Oddlings.' });
      break;
    case 'reveal':
      if (opening) window.setTimeout(() => updateUI({ caption: null }), 600);
      break;
    default:
      break;
  }
}
