import type { ChapterId } from '../../types/story';
import { getSave, pushToast, updateSave } from '../core/GameState';
import { ensureStoryEgg, findEggByDefinition } from '../eggs/EggManager';
import { claimHome, ensureHeartNest, unlockItems } from '../habitat/HabitatManager';
import { showDialog } from './StoryPresenter';
import { addJournal } from './JournalManager';
import { grantGrowthToAll } from '../creatures/CreatureManager';
import { runtime } from '../core/Runtime';
import { audio } from '../../services/audioService';
import { GATES } from '../../data/worldAreas';

function leaderName(): string {
  const s = getSave();
  return (s.leaderId && s.creatures[s.leaderId]?.name) || 'your Oddling';
}

function companionName(): string {
  const s = getSave();
  const id = s.creatureOrder.find((x) => x !== s.leaderId && s.creatures[x]?.named);
  return (id && s.creatures[id]?.name) || 'your companion';
}

/** Side effects that run when a chapter begins (idempotent — safe to re-run on load). */
export function applyChapterStart(id: ChapterId, fresh: boolean): void {
  switch (id) {
    case 'ch1':
      ensureStoryEgg('hollow_egg');
      if (fresh)
        showDialog({
          title: 'A Second Spark',
          lines: [`${leaderName()} sniffs the air. The meadow is wide, warm and full of whispers.`, 'Somewhere out there, another tiny heartbeat is waiting.'],
        });
      break;
    case 'ch2':
      if (fresh)
        showDialog({
          title: 'A Place to Belong',
          lines: [`${leaderName()} and ${companionName()} yawn at the same time.`, 'Little Oddlings need somewhere safe to eat and rest. A narrow path branches west from the fallen tree, toward a sheltered clearing.'],
        });
      break;
    case 'ch3':
      ensureStoryEgg('crystal_egg');
      ensureStoryEgg('moss_egg');
      unlockItems(['leaf_shelter']);
      for (const g of GATES) if (g.opensAt === 'ch3') runtime.gateOpen.set(g.id, fresh ? 0.001 : 1);
      if (fresh)
        showDialog({
          title: 'The Wild Discoveries',
          lines: [
            'Overnight, the brambles around the clearing withered back.',
            'New paths open to the west, toward a shady grove of giant mushrooms — and to the east, where something cool and sparkly glints.',
            'Wild materials grow out there. Collect them — they may matter more than you think.',
          ],
        });
      break;
    case 'ch4':
      ensureStoryEgg('starlight_egg');
      unlockItems(['pebble_ball']);
      for (const g of GATES) if (g.opensAt === 'ch4') runtime.gateOpen.set(g.id, fresh ? 0.001 : 1);
      if (fresh)
        showDialog({
          title: 'The Old Nest',
          lines: ['Your Oddlings keep glancing north. Beyond the Mushroom Grove, the heavy curtain of vines has loosened.', 'Something very old waits on the other side.'],
        });
      break;
    case 'ch5':
      ensureHeartNest();
      if (fresh)
        showDialog({
          title: 'A New Generation',
          lines: [
            'Back home, a warm Heart Nest has appeared — woven from moss and the Heartstone’s glow.',
            'Open the Breeding Lab, choose two mature Oddlings and add wild materials. Each material shapes the new life in its own way.',
          ],
        });
      break;
    case 'ch6':
      if (fresh)
        showDialog({
          title: 'Beyond the Meadow',
          lines: [
            'Far to the east, past Crystal Hollow, a glittering mist hides the path beyond the meadow.',
            'It hasn’t lifted yet. Until it does, keep exploring, caring for your family and creating new generations.',
            '(Chapter 6 is still being written — the Misty Pass will open in a future update.)',
          ],
        });
      break;
    default:
      break;
  }
}

/** Side effects for individual objectives. */
export function applyObjectiveComplete(id: string): void {
  switch (id) {
    case 'c1_nest': {
      const egg = findEggByDefinition('hollow_egg');
      if (egg && egg.state === 'hidden') {
        updateSave((s) => {
          s.eggs[egg.id].state = 'discovered';
        });
      }
      break;
    }
    case 'c2_nest':
      claimHome();
      showDialog({
        title: 'A home of your own',
        lines: [
          'The old nest is dusty, but sturdy. With a little moss and a bowl for berries, it could be a real home.',
          'You arranged a Moss Bed and a Berry Bowl. Open Habitat to add more.',
        ],
      });
      addJournal({ kind: 'story', title: 'A home in the Mossy Clearing', text: 'The abandoned nest became home.' });
      break;
    case 'c4_heart':
      updateSave((s) => {
        s.story.flags.lab_unlocked = true;
      });
      grantGrowthToAll(40);
      showDialog({
        title: 'The Heartstone',
        lines: [
          'As your Oddlings touch the Heartstone, it pulses — and the carvings around the ring begin to glow.',
          'Two old shapes. One egg between them. Ears from one, a tail from the other, and a new colour that neither had — drawn from the flowers and stones of the meadow.',
          'Every Oddling carries a little of those who came before. And the wild world can leave its mark too.',
          'The Breeding Lab is now open.',
        ],
      });
      addJournal({ kind: 'story', title: 'Secrets of inheritance', text: 'Offspring inherit traits from both parents. Wild materials can nudge certain traits, and very rarely, something entirely new appears.' });
      audio.discovery();
      pushToast({ title: 'Breeding Lab unlocked', text: 'Find it in the menu.', tone: 'discovery', icon: 'flask' }, 5000);
      break;
    default:
      break;
  }
}
