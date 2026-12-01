import React, { useMemo, useState } from 'react';
import { MaterialIcon } from '../components/common/MaterialIcon';
import { CreatureThumbnail } from '../components/creatures/CreatureThumbnail';
import { MainShellHeader } from '../components/navigation/MainShellHeader';
import { useGame } from '../context/GameContext';
import { DISCOVERY_DEFS } from '../data/discoveries';
import { BodyType } from '../types/creature';
import { DiscoveryCategory } from '../types/events';

const CATEGORIES: Array<{ id: DiscoveryCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All Discoveries' },
  { id: 'body_types', label: 'Unlocked Species' },
  { id: 'traits', label: 'New Traits' },
  { id: 'achievements', label: 'Milestones' },
  { id: 'decorations', label: 'Habitat Discoveries' },
];

const CATEGORY_BADGE: Record<DiscoveryCategory, { label: string; cls: string }> = {
  body_types: { label: 'Species', cls: 'bg-mint text-on-mint' },
  species: { label: 'Species', cls: 'bg-mint text-on-mint' },
  traits: { label: 'New Trait', cls: 'bg-sky-blue text-on-sky-blue' },
  achievements: { label: 'Milestone', cls: 'bg-lavender text-on-lavender' },
  decorations: { label: 'Habitat', cls: 'bg-peach text-on-peach' },
};

const ICON_MAP: Record<string, string> = {
  Sparkles: 'auto_awesome',
  Heart: 'favorite',
  Users: 'group',
  Hammer: 'construction',
  Award: 'emoji_events',
  Egg: 'egg',
  Star: 'star',
  Compass: 'explore',
  Cloud: 'cloud',
  Droplet: 'water_drop',
  Sprout: 'eco',
  Rabbit: 'cruelty_free',
  Feather: 'air',
  Sparkle: 'flare',
  Palette: 'palette',
  Wind: 'air',
  Home: 'cottage',
};

function speciesFromId(id: string): BodyType | null {
  if (!id.startsWith('species_')) return null;
  return id.replace('species_', '') as BodyType;
}

export const DiscoverPage: React.FC = () => {
  const { state } = useGame();
  const [cat, setCat] = useState<DiscoveryCategory | 'all'>('all');

  const unlockedMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of state.discoveries) map.set(d.id, d.unlockedAt);
    return map;
  }, [state.discoveries]);

  const items = DISCOVERY_DEFS.filter((d) => cat === 'all' || d.category === cat);
  const unlockedCount = DISCOVERY_DEFS.filter((d) => unlockedMap.has(d.id)).length;
  const lockedCount = DISCOVERY_DEFS.length - unlockedCount;

  return (
    <div className="min-h-screen flex flex-col bg-surface pb-24 lg:pb-6">
      <MainShellHeader activeTab="discover" />

      <main className="flex-1 px-4 sm:px-6 pt-3 lg:pt-2">
        <div className="max-w-7xl mx-auto flex flex-col gap-5 pt-1">
          {/* Heading & Summary */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-headline font-extrabold text-[24px] lg:text-[32px] leading-tight text-on-surface">
                Discover New Wonders
              </h1>
              <p className="font-body text-[14px] text-on-surface-variant mt-1">
                Track unlocked species, emerging traits, rare mutations, and hidden habitat flora.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-mint text-on-mint px-4 py-2 font-label font-bold text-[12px] tabular-nums">
                {unlockedCount} Discovered
              </span>
              <span className="rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant px-4 py-2 font-label font-bold text-[12px] tabular-nums">
                {lockedCount} Locked
              </span>
            </div>
          </div>

          {/* Category Tabs */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Discovery categories"
          >
            {CATEGORIES.map((c) => {
              const active = cat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={`rounded-full px-4 py-2 font-label font-bold text-[12px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          {/* Discovery Journal Cards Grid */}
          <section
            aria-label="Discovery journal entries"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch"
          >
            {items.map((item) => {
              const isUnlocked = unlockedMap.has(item.id);
              const badge = CATEGORY_BADGE[item.category];
              const species = speciesFromId(item.id);
              const matIcon = ICON_MAP[item.iconName] ?? 'auto_awesome';

              return (
                <article
                  key={item.id}
                  className={`h-full rounded-xl p-5 flex flex-col gap-3 border transition-colors ${
                    isUnlocked
                      ? 'bg-surface-container-lowest border-outline-variant shadow-sm'
                      : 'bg-surface-container-low border-outline-variant'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    {isUnlocked ? (
                      species ? (
                        <div className="w-20 h-20 rounded-xl bg-surface-container-low border border-outline-variant/60 flex items-center justify-center shrink-0 p-1.5">
                          <CreatureThumbnail
                            traits={{
                              bodyType: species,
                              bodySize: 1,
                              bodyProportion: 1,
                              eyeStyle: 'expressive',
                              earHornStyle: 'leaf_ears',
                              tailStyle: 'curly',
                              wingFinStyle: species === 'floatie' ? 'small_wings' : 'none',
                              patternStyle: 'spots',
                              mainColor: item.badgeColor,
                              secondaryColor: '#F6F1E8',
                              eyeColor: '#30323A',
                              markingColor: '#436653',
                            }}
                            size={64}
                          />
                        </div>
                      ) : (
                        <div
                          className="w-20 h-20 rounded-xl flex items-center justify-center shrink-0 border border-outline-variant/60"
                          style={{ backgroundColor: item.badgeColor }}
                        >
                          <MaterialIcon
                            name={matIcon}
                            filled
                            className="text-[32px] text-on-surface"
                          />
                        </div>
                      )
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-surface-container flex items-center justify-center shrink-0 border border-outline-variant">
                        <MaterialIcon
                          name="lock"
                          className="text-[26px] text-on-surface-variant"
                        />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-label font-bold text-[11px] ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <span
                          className={`font-label font-bold text-[11px] ${
                            isUnlocked ? 'text-primary' : 'text-on-surface-variant'
                          }`}
                        >
                          {isUnlocked ? 'Discovered' : 'Locked'}
                        </span>
                      </div>

                      <h2 className="font-headline font-bold text-[17px] text-on-surface mt-1.5">
                        {isUnlocked ? item.title : `??? ${item.title}`}
                      </h2>
                      <p className="font-body text-[12px] text-on-surface-variant mt-0.5 leading-snug">
                        {isUnlocked ? item.description : 'Undiscovered wonder waiting in your meadow.'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto pt-3 border-t border-outline-variant flex flex-col gap-2">
                    <p className="font-body text-[12px] text-on-surface-variant">
                      <span className="font-label font-bold text-on-surface">
                        {isUnlocked ? 'Unlocked: ' : 'Hint: '}
                      </span>
                      {isUnlocked
                        ? new Date(unlockedMap.get(item.id)!).toLocaleDateString()
                        : item.hint}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-label font-bold text-[11px] ${
                          isUnlocked
                            ? 'bg-surface-container-low text-on-surface'
                            : 'bg-surface-container-lowest text-on-surface-variant'
                        }`}
                      >
                        {isUnlocked ? 'Wonder Recorded' : 'Trait Locked'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </main>
    </div>
  );
};
