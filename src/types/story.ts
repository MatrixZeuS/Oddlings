export type ChapterId = 'prologue' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6';

/** A trigger is an event the story listens for. */
export type ObjectiveTrigger =
  | { type: 'reach'; x: number; z: number; radius: number }
  | { type: 'interact'; targetId: string }
  | { type: 'hatch'; eggDefinitionId: string }
  | { type: 'named'; eggDefinitionId: string }
  | { type: 'collect'; itemId: string; count: number }
  | { type: 'care'; action: 'feed' | 'play' | 'pet' | 'rest' }
  | { type: 'place_habitat'; count: number }
  | { type: 'flag'; flag: string }
  | { type: 'craft_egg' }
  | { type: 'hatch_offspring' }
  | { type: 'never' };

export interface ObjectiveDef {
  id: string;
  text: string;
  hint?: string;
  trigger: ObjectiveTrigger;
  /** Show progress like 2/3 for counted objectives */
  counted?: boolean;
  optional?: boolean;
  /** Where the subtle guide sparkle should point (optional) */
  guide?: [number, number];
}

export interface ChapterDef {
  id: ChapterId;
  index: number;
  title: string;
  subtitle: string;
  intro: string;
  outro: string;
  objectives: ObjectiveDef[];
  /** Optional objectives that do not block chapter completion */
  optional?: ObjectiveDef[];
  /** If true the chapter is in development and cannot be played yet */
  sealed?: boolean;
}

export interface StoryState {
  chapterId: ChapterId;
  completedObjectives: string[];
  objectiveProgress: Record<string, number>;
  flags: Record<string, boolean>;
  completedChapters: ChapterId[];
}

export interface JournalEntry {
  id: string;
  at: number;
  chapterId: ChapterId;
  kind: 'story' | 'hatch' | 'discovery' | 'collect' | 'creature' | 'family';
  title: string;
  text: string;
  creatureId?: string;
}
