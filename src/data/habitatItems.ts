import type { HabitatFunction, HabitatItemId } from '../types/habitat';

export interface HabitatItemDef {
  id: HabitatItemId;
  name: string;
  description: string;
  fn: HabitatFunction;
  /** footprint radius for placement / collisions */
  radius: number;
  removable: boolean;
}

export const HABITAT_ITEMS: Record<HabitatItemId, HabitatItemDef> = {
  moss_bed: { id: 'moss_bed', name: 'Moss Bed', description: 'A springy bed of moss. Oddlings rest here to recover energy.', fn: 'rest', radius: 1.1, removable: false },
  berry_bowl: { id: 'berry_bowl', name: 'Berry Bowl', description: 'A carved bowl. Fill it with sweetberries and hungry Oddlings will eat.', fn: 'food', radius: 0.6, removable: false },
  pebble_lantern: { id: 'pebble_lantern', name: 'Pebble Lantern', description: 'A stack of pebbles with a glowing heart.', fn: 'light', radius: 0.45, removable: true },
  flower_pot: { id: 'flower_pot', name: 'Wildflower Pot', description: 'Curious Oddlings love sniffing these flowers.', fn: 'decor', radius: 0.45, removable: true },
  mushroom_stool: { id: 'mushroom_stool', name: 'Mushroom Stool', description: 'A sturdy little mushroom to sit or nap beside.', fn: 'decor', radius: 0.5, removable: true },
  leaf_shelter: { id: 'leaf_shelter', name: 'Leaf Shelter', description: 'A cosy shelter. Sleepy Oddlings adore it.', fn: 'shelter', radius: 1, removable: true },
  pebble_ball: { id: 'pebble_ball', name: 'Bouncy Pebble', description: 'A round toy that playful Oddlings chase.', fn: 'toy', radius: 0.35, removable: true },
  heart_nest: { id: 'heart_nest', name: 'Heart Nest', description: 'Warmed by the Heartstone. Offspring eggs hatch here.', fn: 'nest', radius: 1, removable: false },
};
