import type { Genome, InheritanceReport } from './genetics';

export type Personality = 'curious' | 'playful' | 'shy' | 'brave' | 'sleepy' | 'friendly' | 'mischievous';
export type GrowthStage = 'hatchling' | 'youngling' | 'mature';
export type DiscoverySource = 'story' | 'wild' | 'offspring';

export interface CreatureNeeds {
  /** 0 – 100, higher is better (100 = full) */
  fullness: number;
  energy: number;
  happiness: number;
  comfort: number;
}

export interface Creature {
  id: string;
  name: string;
  /** false between hatching and the player choosing a name */
  named: boolean;
  species: string;
  genome: Genome;
  personality: Personality;
  needs: CreatureNeeds;
  /** 0 – 100+; stage derived from it */
  growth: number;
  discovery: DiscoverySource;
  discoveryArea: string;
  eggId: string;
  parentIds: [string, string] | null;
  generation: number;
  hatchedAt: number;
  favourite: boolean;
  inheritance?: InheritanceReport;
  /** stays in the home clearing instead of following the leader */
  staysHome?: boolean;
  /** explicit Cozy follow target ('leader' or another creature id) */
  followTargetId?: string | null;
  /** last known world position, for persistence */
  position: [number, number];
}

export type BehaviorState =
  | 'idle'
  | 'walking'
  | 'exploring'
  | 'investigating'
  | 'curious'
  | 'eating'
  | 'resting'
  | 'sleeping'
  | 'playing'
  | 'socializing'
  | 'following'
  | 'reacting'
  | 'celebrating'
  | 'controlled';
