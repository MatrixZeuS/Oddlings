import { DISCOVERY_MAP } from '../../data/discoveries';
import { GameState } from '../../types/gameState';
import { JournalEvent, UnlockedDiscovery } from '../../types/events';
import { createId } from '../../utils/random';

export function getGameDay(gameTimeMinutes: number): number {
  return Math.floor(gameTimeMinutes / 1440) + 1;
}

export function evaluateDiscoveries(state: GameState, now = Date.now()): {
  discoveries: UnlockedDiscovery[];
  newEvents: JournalEvent[];
  newlyUnlockedIds: string[];
} {
  const unlockedSet = new Set(state.discoveries.map((d) => d.id));
  const newlyUnlockedIds: string[] = [];
  const discoveries = [...state.discoveries];
  const newEvents: JournalEvent[] = [];
  const gameDay = getGameDay(state.gameTimeMinutes);

  const unlock = (id: string) => {
    if (unlockedSet.has(id) || !DISCOVERY_MAP[id]) return;
    unlockedSet.add(id);
    newlyUnlockedIds.push(id);
    discoveries.push({ id, unlockedAt: now });
    newEvents.push({
      id: createId('evt'),
      type: 'discovery',
      description: `Unlocked discovery: ${DISCOVERY_MAP[id].title}!`,
      timestamp: now,
      gameDay,
    });
  };

  // Species & trait unlocks based on actual collection
  const uniqueTraitSignatures = new Set<string>();
  for (const c of state.creatures) {
    unlock(`species_${c.traits.bodyType}`);
    if (c.traits.patternStyle === 'spots') unlock('trait_spots');
    if (c.traits.patternStyle === 'stripes') unlock('trait_stripes');
    if (c.traits.wingFinStyle !== 'none') unlock('trait_wings');
    if (c.createdByPlayer && !c.isOffspring) unlock('ach_first_creature');
    if (c.growthStage === 'adult' && c.createdByPlayer) unlock('ach_first_adult');
    if (c.isOffspring) unlock('ach_first_offspring');

    uniqueTraitSignatures.add(
      `${c.traits.bodyType}-${c.traits.earHornStyle}-${c.traits.tailStyle}-${c.traits.patternStyle}`,
    );
  }

  if (uniqueTraitSignatures.size >= 5) unlock('ach_five_traits');
  if (state.stats.totalFeedCount > 0 || state.stats.totalPetCount > 0) unlock('ach_first_care');
  if (state.stats.totalSocialCount > 0) unlock('ach_first_friendship');
  if (state.stats.objectsPlacedCount > 0) unlock('ach_first_upgrade');
  if (state.stats.rareMutationsCount > 0) unlock('ach_rare_mutation');

  const hasDecorHome = state.habitat.objects.some(
    (o) => o.type === 'mini_house' || o.type === 'shelter_tent' || o.type === 'lantern',
  );
  if (hasDecorHome && state.stats.objectsPlacedCount > 0) unlock('decor_cozy_home');

  return { discoveries, newEvents, newlyUnlockedIds };
}
