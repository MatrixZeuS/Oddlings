import type { Genome, InheritanceReport } from './genetics';
import type { Personality } from './creature';

export type EggState = 'hidden' | 'discovered' | 'hatching' | 'hatched';
export type EggKind = 'story' | 'wild' | 'offspring';
export type EggPattern = 'speckles' | 'bands' | 'swirl' | 'leafy' | 'crystal' | 'stars';

export interface EggAppearance {
  baseColor: string;
  accentColor: string;
  glowColor: string;
  pattern: EggPattern;
  /** shape factor: 0 = round, 1 = tall/pointy */
  elongation: number;
  /** seed for the crack layout + shell fragment shapes */
  crackSeed: number;
  /** number of shell fragments, 14–30 */
  shellPieces: number;
}

export interface EggRecord {
  id: string;
  kind: EggKind;
  /** EggDefinition id for authored eggs; 'crafted' for offspring */
  definitionId: string;
  state: EggState;
  position: [number, number];
  appearance: EggAppearance;
  /** Creature id is reserved up-front so a reload mid-hatch can never duplicate the creature */
  creatureId: string;
  /** Pre-rolled genome (always for crafted eggs; rolled on first discovery for authored eggs) */
  genome: Genome | null;
  personality: Personality | null;
  species: string | null;
  areaId: string;
  parentIds: [string, string] | null;
  createdAt: number;
  /** Offspring only: how each gene was inherited */
  inheritance?: InheritanceReport;
}
