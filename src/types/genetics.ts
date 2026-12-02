export type BodyType = 'bean' | 'puff' | 'drop' | 'pear' | 'long';
export type EarType = 'none' | 'round' | 'pointed' | 'leaf' | 'floppy' | 'feather';
export type HornType = 'none' | 'nub' | 'curved' | 'crystal' | 'antler';
export type TailType = 'none' | 'nub' | 'curly' | 'fluffy' | 'leaf' | 'wisp';
export type WingType = 'none' | 'tiny' | 'feather' | 'petal';
export type PatternType =
  | 'plain'
  | 'belly'
  | 'spots'
  | 'stripes'
  | 'freckles'
  | 'glowmarks'
  | 'botanical'
  | 'crystalline'
  | 'sunburst'
  | 'starfreckles';
export type SpecialTrait =
  | 'glow'
  | 'nocturnal'
  | 'sprout'
  | 'crystal_sheen'
  | 'sunkissed'
  | 'floaty'
  | 'heterochromia'
  | 'shimmer'
  | 'twin_tail';

/** The complete, persistent genetic record of an Oddling. Appearance is derived ONLY from this. */
export interface Genome {
  body: BodyType;
  mainColor: string;
  secondaryColor: string;
  eyeColor: string;
  /** Only used when the creature carries `heterochromia`. */
  eyeColor2?: string;
  pattern: PatternType;
  ear: EarType;
  tail: TailType;
  horn: HornType;
  wing: WingType;
  special: SpecialTrait[];
  /** Proportional body scale multiplier, 0.88 – 1.12 */
  size: number;
}

export type GeneKey = 'body' | 'mainColor' | 'secondaryColor' | 'eyeColor' | 'pattern' | 'ear' | 'tail' | 'horn' | 'wing' | 'personality' | 'size';

export type GeneSource =
  | { kind: 'parentA' }
  | { kind: 'parentB' }
  | { kind: 'blend' }
  | { kind: 'material'; material: string }
  | { kind: 'mutation' };

export interface InheritanceReport {
  sources: Partial<Record<GeneKey, GeneSource>>;
  specials: { trait: SpecialTrait; source: GeneSource }[];
  mutations: string[];
  materials: Record<string, number>;
}
