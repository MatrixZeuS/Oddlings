export type JournalEventType =
  | 'created'
  | 'fed'
  | 'played'
  | 'petted'
  | 'grew'
  | 'born'
  | 'social'
  | 'discovery'
  | 'habitat';

export interface JournalEvent {
  id: string;
  type: JournalEventType;
  creatureId?: string;
  creatureName?: string;
  description: string;
  timestamp: number;
  gameDay: number;
}

export type DiscoveryCategory =
  | 'body_types'
  | 'traits'
  | 'species'
  | 'decorations'
  | 'achievements';

export interface DiscoveryDef {
  id: string;
  title: string;
  description: string;
  category: DiscoveryCategory;
  badgeColor: string;
  iconName: string;
  hint: string;
}

export interface UnlockedDiscovery {
  id: string;
  unlockedAt: number;
}
