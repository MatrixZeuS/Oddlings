import { PersonalityType } from '../types/creature';

export interface PersonalityDef {
  id: PersonalityType;
  name: string;
  tagline: string;
  description: string;
  badgeColor: string;
  moveSpeedMult: number;
  animSpeedMult: number;
  exploreWeight: number;
  playWeight: number;
  socialWeight: number;
  restWeight: number;
  preferredSocialDistance: number;
}

export const PERSONALITIES: PersonalityDef[] = [
  {
    id: 'curious',
    name: 'Curious',
    tagline: 'Loves inspecting flora & paths',
    description: 'Frequently wanders to inspect mushrooms, flowers, and unfamiliar objects.',
    badgeColor: '#BFD9EA',
    moveSpeedMult: 1.05,
    animSpeedMult: 1.1,
    exploreWeight: 2.2,
    playWeight: 1.1,
    socialWeight: 1.0,
    restWeight: 0.8,
    preferredSocialDistance: 1.5,
  },
  {
    id: 'playful',
    name: 'Playful',
    tagline: 'Always ready to bounce',
    description: 'Initiates playful hops, chases rolling balls, and energizes nearby Oddlings.',
    badgeColor: '#F3E39D',
    moveSpeedMult: 1.2,
    animSpeedMult: 1.3,
    exploreWeight: 1.1,
    playWeight: 2.4,
    socialWeight: 1.4,
    restWeight: 0.7,
    preferredSocialDistance: 1.3,
  },
  {
    id: 'shy',
    name: 'Shy',
    tagline: 'Gentle & watchful soul',
    description: 'Prefers quiet corners near bushes and keeps a polite distance from crowds.',
    badgeColor: '#D9CEF1',
    moveSpeedMult: 0.9,
    animSpeedMult: 0.85,
    exploreWeight: 1.0,
    playWeight: 0.7,
    socialWeight: 0.5,
    restWeight: 1.3,
    preferredSocialDistance: 2.8,
  },
  {
    id: 'brave',
    name: 'Brave',
    tagline: 'Bold island adventurer',
    description: 'Strides confidently to the outer island cliffs and greets every newcomer.',
    badgeColor: '#F2CDBA',
    moveSpeedMult: 1.15,
    animSpeedMult: 1.05,
    exploreWeight: 2.0,
    playWeight: 1.3,
    socialWeight: 1.3,
    restWeight: 0.75,
    preferredSocialDistance: 1.2,
  },
  {
    id: 'sleepy',
    name: 'Sleepy',
    tagline: 'Expert meadow napper',
    description: 'Finds cozy cushions and sunny grass patches for long, peaceful naps.',
    badgeColor: '#EAE2FA',
    moveSpeedMult: 0.8,
    animSpeedMult: 0.75,
    exploreWeight: 0.6,
    playWeight: 0.6,
    socialWeight: 0.9,
    restWeight: 2.5,
    preferredSocialDistance: 1.7,
  },
  {
    id: 'friendly',
    name: 'Friendly',
    tagline: 'Heart of the meadow',
    description: 'Happily trots over to say hello to fellow Oddlings and shares cozy moments.',
    badgeColor: '#B8DEC7',
    moveSpeedMult: 1.0,
    animSpeedMult: 1.05,
    exploreWeight: 1.0,
    playWeight: 1.4,
    socialWeight: 2.5,
    restWeight: 0.9,
    preferredSocialDistance: 1.1,
  },
];

export const PERSONALITY_MAP: Record<PersonalityType, PersonalityDef> =
  PERSONALITIES.reduce((acc, p) => {
    acc[p.id] = p;
    return acc;
  }, {} as Record<PersonalityType, PersonalityDef>);
