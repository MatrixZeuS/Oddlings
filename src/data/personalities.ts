import type { Personality } from '../types/creature';

export interface PersonalityDef {
  id: Personality;
  label: string;
  description: string;
  /** how far from the leader it is comfortable wandering */
  roamRadius: number;
  /** preferred distance when following */
  followDistance: number;
  /** relative weights for choosing autonomous activities */
  weights: { explore: number; investigate: number; play: number; rest: number; socialize: number; idle: number };
  /** energy drain multiplier */
  energyUse: number;
  /** pitch multiplier for vocalisations */
  voice: number;
  emoji: string;
}

export const PERSONALITIES: Record<Personality, PersonalityDef> = {
  curious: { id: 'curious', label: 'Curious', description: 'Investigates every odd stone, flower and sound.', roamRadius: 7, followDistance: 2.4, weights: { explore: 3, investigate: 5, play: 1, rest: 1, socialize: 1.5, idle: 1 }, energyUse: 1, voice: 1.1, emoji: '🔍' },
  playful: { id: 'playful', label: 'Playful', description: 'Bounces around and starts games with anyone nearby.', roamRadius: 6, followDistance: 2, weights: { explore: 2, investigate: 1, play: 5, rest: 0.8, socialize: 2.5, idle: 0.6 }, energyUse: 1.3, voice: 1.25, emoji: '🎈' },
  shy: { id: 'shy', label: 'Shy', description: 'Keeps a little distance and approaches new things slowly.', roamRadius: 3.5, followDistance: 3.4, weights: { explore: 0.6, investigate: 1.2, play: 0.8, rest: 2, socialize: 0.6, idle: 3 }, energyUse: 0.9, voice: 1.35, emoji: '🌸' },
  brave: { id: 'brave', label: 'Brave', description: 'Charges ahead to see what lies beyond the next hill.', roamRadius: 10, followDistance: 2.6, weights: { explore: 5, investigate: 2, play: 1.5, rest: 0.8, socialize: 1, idle: 0.6 }, energyUse: 1.15, voice: 0.85, emoji: '⛰️' },
  sleepy: { id: 'sleepy', label: 'Sleepy', description: 'Never misses a nap, especially somewhere sheltered.', roamRadius: 3, followDistance: 2.8, weights: { explore: 0.6, investigate: 0.8, play: 0.6, rest: 5, socialize: 1, idle: 2 }, energyUse: 1.2, voice: 0.9, emoji: '💤' },
  friendly: { id: 'friendly', label: 'Friendly', description: 'Always drifts toward other Oddlings for company.', roamRadius: 5, followDistance: 1.8, weights: { explore: 1.2, investigate: 1, play: 2, rest: 1, socialize: 5, idle: 1 }, energyUse: 1, voice: 1.05, emoji: '💛' },
  mischievous: { id: 'mischievous', label: 'Mischievous', description: 'Hides behind things and pops out when you least expect.', roamRadius: 7, followDistance: 2.6, weights: { explore: 2.5, investigate: 3, play: 3, rest: 0.8, socialize: 1.5, idle: 0.8 }, energyUse: 1.1, voice: 1.2, emoji: '😼' },
};

export const ALL_PERSONALITIES = Object.keys(PERSONALITIES) as Personality[];
