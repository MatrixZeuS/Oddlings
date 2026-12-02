import type { ChapterDef, ChapterId } from '../../types/story';

/**
 * Authored story. Each chapter's required objectives are completed in order; the next chapter
 * starts only when every required objective is done. Adding a chapter = adding an entry here.
 */
export const CHAPTERS: ChapterDef[] = [
  {
    id: 'prologue', index: 0, title: 'The First Awakening', subtitle: 'Prologue',
    intro: 'In a quiet meadow, something small is about to begin.',
    outro: 'A tiny beginning. An extraordinary world.',
    objectives: [
      { id: 'p_hatch', text: 'Witness the first awakening', trigger: { type: 'hatch', eggDefinitionId: 'first_egg' } },
      { id: 'p_name', text: 'Name the first Oddling', trigger: { type: 'named', eggDefinitionId: 'first_egg' } },
    ],
  },
  {
    id: 'ch1', index: 1, title: 'A Second Spark', subtitle: 'Chapter 1',
    intro: 'The meadow is wide and full of whispers. Somewhere out there, another heartbeat is waiting.',
    outro: 'Two little lives, one big adventure.',
    objectives: [
      { id: 'c1_meadow', text: 'Explore the Sunlit Meadow', hint: 'Head toward the warm, flowery patch to the north-east.', trigger: { type: 'reach', x: 4.5, z: 6.8, radius: 3.2 }, guide: [4.5, 6.8] },
      { id: 'c1_pond', text: 'Approach Stillwater Pond', hint: 'Listen for water — the pond lies to the west.', trigger: { type: 'reach', x: -5.4, z: 7.8, radius: 4.5 }, guide: [-2.8, 8.2] },
      { id: 'c1_log', text: 'Investigate the fallen tree', hint: 'Follow the path north. A great log lies across it.', trigger: { type: 'interact', targetId: 'fallen_log' }, guide: [4.0, 14.4] },
      { id: 'c1_trail', text: 'Follow the glowing trail', hint: 'Tiny lights drift ahead along the path.', trigger: { type: 'reach', x: 7.0, z: 21.8, radius: 2.4 }, guide: [7.0, 21.8] },
      { id: 'c1_nest', text: 'Discover the hidden nest', hint: 'Look between the roots of the old tree.', trigger: { type: 'reach', x: 7.6, z: 23.8, radius: 2.8 }, guide: [7.6, 23.8] },
      { id: 'c1_hatch', text: 'Help the second egg hatch', hint: 'Get close to the egg and interact with it.', trigger: { type: 'hatch', eggDefinitionId: 'hollow_egg' }, guide: [7.6, 23.8] },
      { id: 'c1_name', text: 'Name your new companion', trigger: { type: 'named', eggDefinitionId: 'hollow_egg' } },
    ],
  },
  {
    id: 'ch2', index: 2, title: 'A Place to Belong', subtitle: 'Chapter 2',
    intro: 'Two Oddlings need somewhere safe to rest. West of the path, a sheltered clearing hides an old, empty nest.',
    outro: 'The clearing feels warmer now. It feels like home.',
    objectives: [
      { id: 'c2_nest', text: 'Find the abandoned nest', hint: 'A small path branches west from the fallen tree.', trigger: { type: 'interact', targetId: 'abandoned_nest' }, guide: [-5.2, 21.2] },
      { id: 'c2_berries', text: 'Gather sweetberries', hint: 'Red berry bushes grow around the meadow and clearing.', trigger: { type: 'collect', itemId: 'sweetberry', count: 3 }, counted: true },
      { id: 'c2_feed', text: 'Feed your Oddlings at the Berry Bowl', hint: 'Interact with the Berry Bowl at home to fill it.', trigger: { type: 'care', action: 'feed' }, guide: [-3.2, 19.2] },
      { id: 'c2_play', text: 'Play with your companion', hint: 'Walk up to your companion and choose Play.', trigger: { type: 'care', action: 'play' } },
      { id: 'c2_decorate', text: 'Decorate your home', hint: 'Open Habitat and place something in the clearing.', trigger: { type: 'place_habitat', count: 1 } },
      { id: 'c2_rest', text: 'Rest together in the Moss Bed', hint: 'Interact with the Moss Bed at home.', trigger: { type: 'care', action: 'rest' }, guide: [-6.6, 19.2] },
    ],
  },
  {
    id: 'ch3', index: 3, title: 'The Wild Discoveries', subtitle: 'Chapter 3',
    intro: 'Overnight, the brambles around the clearing withered back. New paths open to the west and east.',
    outro: 'The meadow is far bigger — and far stranger — than it first seemed.',
    objectives: [
      { id: 'c3_moon', text: 'Collect Moonpetals in the Mushroom Grove', hint: 'Past the western brambles, glowing flowers hide in the shade.', trigger: { type: 'collect', itemId: 'moonpetal', count: 2 }, counted: true, guide: [-16.2, 23.2] },
      { id: 'c3_seed', text: 'Find a Wildseed near the Hollow Roots', hint: 'Old trees drop rare seeds near their roots.', trigger: { type: 'collect', itemId: 'wildseed', count: 1 }, counted: true, guide: [9.6, 23.2] },
      { id: 'c3_crystal', text: 'Gather Crystal Shards', hint: 'East of the Hollow Roots, something sparkles.', trigger: { type: 'collect', itemId: 'crystal_shard', count: 2 }, counted: true, guide: [19.8, 28.8] },
      { id: 'c3_egg', text: 'Discover the egg in Crystal Hollow', hint: 'Look among the crystals by the cave.', trigger: { type: 'hatch', eggDefinitionId: 'crystal_egg' }, guide: [21.8, 30.8] },
      { id: 'c3_name', text: 'Name the crystal-born Oddling', trigger: { type: 'named', eggDefinitionId: 'crystal_egg' } },
    ],
    optional: [
      { id: 'c3_sun', text: 'Optional: find a Sunstone on the sunny rocks', trigger: { type: 'collect', itemId: 'sunstone', count: 1 }, optional: true },
      { id: 'c3_cloud', text: 'Optional: pick a Cloud Bloom on Cloudtop Knoll', trigger: { type: 'collect', itemId: 'cloud_bloom', count: 1 }, optional: true },
    ],
  },
  {
    id: 'ch4', index: 4, title: 'The Old Nest', subtitle: 'Chapter 4',
    intro: 'Your Oddlings keep glancing north. The old vines beyond the grove have loosened, as if something is calling.',
    outro: 'Every Oddling carries a little of those who came before.',
    objectives: [
      { id: 'c4_reach', text: 'Reach the Forgotten Nest', hint: 'Through the vines north of the Mushroom Grove.', trigger: { type: 'reach', x: -13.4, z: 36.2, radius: 4.8 }, guide: [-14.2, 33.4] },
      { id: 'c4_clues', text: 'Examine the ancient clues', hint: 'Shell fragments, carved stones and a standing stone.', trigger: { type: 'flag', flag: 'clues_done' }, counted: true },
      { id: 'c4_heart', text: 'Touch the Heartstone', hint: 'The glowing stone in the middle of the ring.', trigger: { type: 'interact', targetId: 'heartstone' }, guide: [-13.4, 36.5] },
    ],
  },
  {
    id: 'ch5', index: 5, title: 'A New Generation', subtitle: 'Chapter 5',
    intro: 'The Heartstone’s warmth lingers in your Oddlings. A Heart Nest has appeared back home, waiting.',
    outro: 'A new generation has begun.',
    objectives: [
      { id: 'c5_craft', text: 'Create an offspring egg in the Breeding Lab', hint: 'Open the Lab, choose two mature parents and add wild materials.', trigger: { type: 'craft_egg' } },
      { id: 'c5_hatch', text: 'Hatch the egg at the Heart Nest', hint: 'The egg waits in the Heart Nest at home.', trigger: { type: 'hatch_offspring' } },
    ],
  },
  {
    id: 'ch6', index: 6, title: 'Beyond the Meadow', subtitle: 'Chapter 6', sealed: true,
    intro: 'Far to the east, past Crystal Hollow, a glittering mist hides the way beyond the meadow.',
    outro: '',
    objectives: [
      { id: 'c6_wait', text: 'The Misty Pass is still sealed — keep raising your family', hint: 'Collect materials, care for your Oddlings and create new generations while the mist lingers.', trigger: { type: 'never' }, guide: [24.8, 33.3] },
    ],
  },
];

export const CHAPTER_ORDER: ChapterId[] = CHAPTERS.map((c) => c.id);

export function getChapter(id: ChapterId): ChapterDef {
  return CHAPTERS.find((c) => c.id === id) ?? CHAPTERS[0];
}

export function chapterIndex(id: ChapterId): number {
  return CHAPTER_ORDER.indexOf(id);
}

export function chapterAtLeast(current: ChapterId, required: ChapterId): boolean {
  return chapterIndex(current) >= chapterIndex(required);
}
