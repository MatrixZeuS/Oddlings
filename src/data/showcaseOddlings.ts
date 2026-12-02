import heroMeadowImg from '../assets/images/hero_whispering_meadow_1796203424129.jpg';
import eggNestImg from '../assets/images/egg_mossy_nest_1796203424592.jpg';
import cozySanctuaryImg from '../assets/images/cozy_sanctuary_meadow_1796203424226.jpg';
import mushroomGroveImg from '../assets/images/mushroom_grove_biome_1796203424324.jpg';
import crystalHollowImg from '../assets/images/crystal_hollow_biome_1796203424956.jpg';
import offspringNestImg from '../assets/images/offspring_reveal_nest_1796203425284.jpg';
import type { Genome } from '../types/genetics';

export const SHOWCASE_MEDIA = {
  heroMeadow: heroMeadowImg,
  eggNest: eggNestImg,
  cozySanctuary: cozySanctuaryImg,
  mushroomGrove: mushroomGroveImg,
  crystalHollow: crystalHollowImg,
  offspringNest: offspringNestImg,
} as const;

export interface ShowcaseOddling {
  id: string;
  name: string;
  shortDesc: string;
  lore: string;
  dotColor: string;
  dotBorder: string;
  cardTint: string;
  genome: Genome;
}

export const SHOWCASE_ODDLINGS: ShowcaseOddling[] = [
  {
    id: 'bloom',
    name: 'Bloom',
    shortDesc: 'Playful and curious.',
    lore: 'Purple, playful and endlessly curious around glowing flora and sun-dappled meadow paths.',
    dotColor: '#D9CEF1',
    dotBorder: '#625A78',
    cardTint: '#F2ECFB',
    genome: {
      body: 'bean',
      ear: 'round',
      horn: 'none',
      tail: 'tuft',
      wing: 'none',
      pattern: 'belly',
      mainColor: '#C8B5EA',
      secondaryColor: '#F6F1E8',
      eyeColor: '#2B253A',
      eyeStyle: 'round',
      special: ['petal'],
    },
  },
  {
    id: 'pebble',
    name: 'Pebble',
    shortDesc: 'Leafy green and gentle.',
    lore: 'Leafy green and gentle, always tending to quiet clover patches and soft mossy stones.',
    dotColor: '#B8DEC7',
    dotBorder: '#436653',
    cardTint: '#E9F5ED',
    genome: {
      body: 'pear',
      ear: 'leaf',
      horn: 'none',
      tail: 'leaf',
      wing: 'none',
      pattern: 'spots',
      mainColor: '#8FD1A9',
      secondaryColor: '#F5EFE4',
      eyeColor: '#233A2E',
      eyeStyle: 'round',
      special: ['sprout'],
    },
  },
  {
    id: 'sunny',
    name: 'Sunny',
    shortDesc: 'Warm and energetic.',
    lore: 'Warm peach and energetic, bounding across sunlit hills to greet every passing breeze.',
    dotColor: '#F2CDBA',
    dotBorder: '#745849',
    cardTint: '#FBF0EA',
    genome: {
      body: 'puff',
      ear: 'pointed',
      horn: 'nub',
      tail: 'fluffy',
      wing: 'none',
      pattern: 'stripes',
      mainColor: '#F2B28B',
      secondaryColor: '#FAF3E7',
      eyeColor: '#3B271D',
      eyeStyle: 'star',
      special: ['cheek'],
    },
  },
  {
    id: 'frosty',
    name: 'Frosty',
    shortDesc: 'Icy blue and adventurous.',
    lore: 'Icy sky-blue and adventurous, drawn to echoing crystal caves and shimmering mineral pools.',
    dotColor: '#BFD9EA',
    dotBorder: '#436653',
    cardTint: '#EBF4FA',
    genome: {
      body: 'bean',
      ear: 'pointed',
      horn: 'crystal',
      tail: 'tuft',
      wing: 'none',
      pattern: 'gradient',
      mainColor: '#9ACCE8',
      secondaryColor: '#F4F9FC',
      eyeColor: '#173245',
      eyeStyle: 'round',
      special: ['sparkles'],
    },
  },
  {
    id: 'mellow',
    name: 'Mellow',
    shortDesc: 'Pink and friendly.',
    lore: 'Soft coral-pink and friendly, always first to welcome newly hatched companions into the sanctuary.',
    dotColor: '#E9A9A2',
    dotBorder: '#745849',
    cardTint: '#FCEEEA',
    genome: {
      body: 'puff',
      ear: 'floppy',
      horn: 'none',
      tail: 'fluffy',
      wing: 'none',
      pattern: 'belly',
      mainColor: '#EDA5A0',
      secondaryColor: '#FDF5F2',
      eyeColor: '#3D2220',
      eyeStyle: 'round',
      special: ['cheek'],
    },
  },
  {
    id: 'leafy',
    name: 'Leafy',
    shortDesc: 'Botanical and nature-loving.',
    lore: 'Botanical and calm, humming softly beside wildflowers while nurturing new sprouts.',
    dotColor: '#B8DEC7',
    dotBorder: '#436653',
    cardTint: '#EAF5EB',
    genome: {
      body: 'drop',
      ear: 'leaf',
      horn: 'antler',
      tail: 'leaf',
      wing: 'none',
      pattern: 'spots',
      mainColor: '#76BA88',
      secondaryColor: '#F3F7E9',
      eyeColor: '#1E3524',
      eyeStyle: 'round',
      special: ['sprout'],
    },
  },
  {
    id: 'drizzle',
    name: 'Drizzle',
    shortDesc: 'Cheerful and aquatic.',
    lore: 'Small, cheerful aquatic-inspired Oddling who adores pond ripples and gentle morning rain.',
    dotColor: '#BFD9EA',
    dotBorder: '#436653',
    cardTint: '#EBF5FB',
    genome: {
      body: 'drop',
      ear: 'feather',
      horn: 'none',
      tail: 'leaf',
      wing: 'fin',
      pattern: 'belly',
      mainColor: '#7CC4D8',
      secondaryColor: '#EEF8FB',
      eyeColor: '#12313B',
      eyeStyle: 'round',
      special: ['sparkles'],
    },
  },
];

export const MORE_COMPANIONS: Array<{ name: string; chipClass: string; desc: string }> = [
  { name: 'Noctis', chipClass: 'chip-lavender', desc: 'Stargazing twilight wanderer with luminous markings.' },
  { name: 'Nimbus', chipClass: 'chip-cloud', desc: 'Cloud-soft floater with featherlight ears.' },
  { name: 'Juno', chipClass: 'chip-peach', desc: 'Curious explorer who collects sun-warmed pebbles.' },
  { name: 'Ziggy', chipClass: 'chip-sky', desc: 'Zippy crystal-hopper full of playful energy.' },
  { name: 'Peony', chipClass: 'chip-coral', desc: 'Blossom-tinted companion drawn to sweetberries.' },
];

export interface ShowcaseBiome {
  id: 'meadow' | 'mushroom' | 'crystal';
  name: string;
  badge: string;
  badgeClass: string;
  shortDesc: string;
  detailDesc: string;
  image: string;
}

export const SHOWCASE_BIOMES: ShowcaseBiome[] = [
  {
    id: 'meadow',
    name: 'The Whispering Meadow',
    badge: 'Available Now',
    badgeClass: 'chip-mint',
    shortDesc: 'The Great Old Tree, Stillwater Pond, hidden nests, and colourful wildflowers.',
    detailDesc:
      'The beginning of the adventure: discover the first glowing egg beneath the Great Old Tree beside Stillwater Pond.',
    image: heroMeadowImg,
  },
  {
    id: 'mushroom',
    name: 'The Mushroom Grove',
    badge: 'Available Now',
    badgeClass: 'chip-peach',
    shortDesc: 'Oversized mushrooms, glowing Moonpetal flowers, and underground paths.',
    detailDesc:
      'A magical forest filled with oversized spotted toadstools, glowing Moonpetal flowers, and rare wild eggs.',
    image: mushroomGroveImg,
  },
  {
    id: 'crystal',
    name: 'Crystal Hollow',
    badge: 'Available Now',
    badgeClass: 'chip-sky',
    shortDesc: 'Glowing crystals, rare collectible materials, and unusual creature traits.',
    detailDesc:
      'A serene mineral cavern illuminated by glowing crystals, rare collectible materials, and shimmering creature traits.',
    image: crystalHollowImg,
  },
];
