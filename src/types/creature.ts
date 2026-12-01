export type BodyType =
  | 'puff'
  | 'blob'
  | 'sprout'
  | 'hopper'
  | 'floatie'
  | 'longling';

export type EyeStyle =
  | 'round'
  | 'expressive'
  | 'sleepy'
  | 'tiny'
  | 'asymmetrical';

export type EarHornStyle =
  | 'round_ears'
  | 'pointed_ears'
  | 'leaf_ears'
  | 'small_horns'
  | 'curved_horns';

export type TailStyle =
  | 'short'
  | 'curly'
  | 'fluffy'
  | 'leaf'
  | 'long';

export type WingFinStyle =
  | 'none'
  | 'small_wings'
  | 'leaf_wings'
  | 'rounded_fins'
  | 'floating_orbs';

export type PatternStyle =
  | 'none'
  | 'spots'
  | 'stripes'
  | 'freckles'
  | 'patches'
  | 'gradient';

export type PersonalityType =
  | 'curious'
  | 'playful'
  | 'shy'
  | 'brave'
  | 'sleepy'
  | 'friendly';

export type GrowthStage = 'baby' | 'young' | 'adult';

export type BehaviorState =
  | 'idle'
  | 'wander'
  | 'curious'
  | 'hungry'
  | 'eating'
  | 'resting'
  | 'sleeping'
  | 'playing'
  | 'socializing'
  | 'exploring';

export interface CreatureTraits {
  bodyType: BodyType;
  bodySize: number; // 0.75 to 1.3
  bodyProportion: number; // 0.8 (chubby/wide) to 1.2 (tall/slender)
  eyeStyle: EyeStyle;
  earHornStyle: EarHornStyle;
  tailStyle: TailStyle;
  wingFinStyle: WingFinStyle;
  patternStyle: PatternStyle;
  mainColor: string;
  secondaryColor: string;
  eyeColor: string;
  markingColor: string;
}

export interface CreatureNeeds {
  hunger: number; // 0 (starving) to 100 (full)
  energy: number; // 0 (exhausted) to 100 (rested)
  happiness: number; // 0 to 100
  curiosity: number; // 0 to 100
  socialComfort: number; // 0 to 100
}

export interface CreaturePosition {
  x: number;
  z: number;
  rotationY: number;
}

export interface Creature {
  id: string;
  name: string;
  traits: CreatureTraits;
  personality: PersonalityType;
  needs: CreatureNeeds;
  growthStage: GrowthStage;
  ageSeconds: number; // accumulated active simulation seconds
  isFavourite: boolean;
  createdByPlayer: boolean;
  isOffspring: boolean;
  parentIds: [string, string] | null;
  generation: number;
  discoveredAt: number;
  position: CreaturePosition;
  behaviorState: BehaviorState;
  lastReaction?: {
    type: 'feed' | 'play' | 'pet' | 'grow' | 'born';
    timestamp: number;
  };
  recentActivity: string;
}

export interface CreatureRuntimeAI {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotationY: number;
  targetX: number;
  targetZ: number;
  targetCreatureId: string | null;
  targetObjectId: string | null;
  state: BehaviorState;
  stateTimer: number;
  reactionTimer: number;
  reactionType: 'feed' | 'play' | 'pet' | 'grow' | 'born' | null;
  walkDistance: number;
  animPhase: number;
}
