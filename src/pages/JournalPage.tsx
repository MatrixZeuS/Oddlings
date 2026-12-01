import React, { useMemo, useState } from 'react';
import { MaterialIcon } from '../components/common/MaterialIcon';
import { CreatureThumbnail } from '../components/creatures/CreatureThumbnail';
import { MainShellHeader } from '../components/navigation/MainShellHeader';
import { useGame } from '../context/GameContext';
import { JournalEventType } from '../types/events';

const BADGE_STYLE: Record<
  JournalEventType,
  { label: string; pillCls: string; dotCls: string; icon: string }
> = {
  created: {
    label: 'First Appearance',
    pillCls: 'bg-mint text-on-mint',
    dotCls: 'bg-mint',
    icon: 'auto_awesome',
  },
  fed: {
    label: 'Meal Time',
    pillCls: 'bg-peach text-on-peach',
    dotCls: 'bg-peach',
    icon: 'bakery_dining',
  },
  played: {
    label: 'Playful Moment',
    pillCls: 'bg-sky-blue text-on-sky-blue',
    dotCls: 'bg-sky-blue',
    icon: 'sports_esports',
  },
  petted: {
    label: 'Cozy Care',
    pillCls: 'bg-lavender text-on-lavender',
    dotCls: 'bg-lavender',
    icon: 'favorite',
  },
  grew: {
    label: 'Growth Milestone',
    pillCls: 'bg-sky-blue text-on-sky-blue',
    dotCls: 'bg-sky-blue',
    icon: 'trending_up',
  },
  born: {
    label: 'Breeding Event',
    pillCls: 'bg-butter-yellow text-on-butter-yellow',
    dotCls: 'bg-butter-yellow',
    icon: 'egg',
  },
  social: {
    label: 'New Friendship',
    pillCls: 'bg-soft-coral text-on-soft-coral',
    dotCls: 'bg-soft-coral',
    icon: 'diversity_1',
  },
  discovery: {
    label: 'New Discovery',
    pillCls: 'bg-butter-yellow text-on-butter-yellow',
    dotCls: 'bg-butter-yellow',
    icon: 'explore',
  },
  habitat: {
    label: 'Habitat Discovery',
    pillCls: 'bg-peach text-on-peach',
    dotCls: 'bg-peach',
    icon: 'yard',
  },
};

export const JournalPage: React.FC = () => {
  const { state } = useGame();
  const [creatureFilter, setCreatureFilter] = useState<string>('all');

  const filteredEvents = useMemo(() => {
    if (creatureFilter === 'all') return state.journal;
    return state.journal.filter((e) => e.creatureId === creatureFilter);
  }, [state.journal, creatureFilter]);

  const currentDay = Math.floor(state.gameTimeMinutes / 1440) + 1;

  return (
    <div className="min-h-screen flex flex-col bg-surface pb-24 lg:pb-6">
      <MainShellHeader activeTab="journal" />

      <main className="flex-1 px-4 sm:px-6 pt-3 lg:pt-2">
        <div className="max-w-4xl mx-auto flex flex-col gap-5 pt-1">
          {/* Heading + Day & Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-headline font-extrabold text-[24px] lg:text-[32px] leading-tight text-on-surface">
                Creature Journal
              </h1>
              <p className="font-body text-[14px] text-on-surface-variant mt-1">
                A cozy chronicle of friendships, growth milestones, and meadow discoveries.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-surface-container-low border border-outline-variant text-on-surface px-4 py-2 font-label font-bold text-[12px] tabular-nums">
                Day {currentDay} • {filteredEvents.length} Memories
              </span>

              <select
                aria-label="Filter journal by Oddling"
                value={creatureFilter}
                onChange={(e) => setCreatureFilter(e.target.value)}
                className="rounded-full bg-surface-container-lowest border border-outline-variant px-3.5 py-2 font-label font-bold text-[12px] text-on-surface"
              >
                <option value="all">All Oddlings &amp; Meadow</option>
                {state.creatures.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-10 text-center shadow-sm">
              <p className="font-headline font-bold text-[18px] text-on-surface">
                No journal memories yet for this filter
              </p>
              <p className="font-body text-[13px] text-on-surface-variant mt-1">
                Interact with your Oddlings or build in your meadow to write new pages.
              </p>
            </div>
          ) : (
            <div className="relative lg:pl-6 lg:border-l-2 lg:border-outline-variant flex flex-col gap-3 sm:gap-4">
              {filteredEvents.map((evt) => {
                const badge = BADGE_STYLE[evt.type] || {
                  label: evt.type,
                  pillCls: 'bg-surface-container-low text-on-surface',
                  dotCls: 'bg-mint',
                  icon: 'auto_awesome',
                };
                const creature = evt.creatureId
                  ? state.creatures.find((c) => c.id === evt.creatureId)
                  : undefined;
                const timeStr = new Date(evt.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <article
                    key={evt.id}
                    className="relative rounded-2xl bg-surface-container-lowest border border-outline-variant p-4 sm:p-5 shadow-sm flex items-start gap-3.5 sm:gap-4"
                  >
                    <span
                      className={`hidden lg:block absolute -left-9 top-6 w-5 h-5 rounded-full border-2 border-surface-container-lowest ${badge.dotCls}`}
                    />

                    {creature ? (
                      <div className="w-16 h-16 rounded-xl bg-surface-container-low border border-outline-variant/60 flex items-center justify-center shrink-0 p-1">
                        <CreatureThumbnail traits={creature.traits} size={54} />
                      </div>
                    ) : (
                      <div
                        className={`w-16 h-16 rounded-xl flex items-center justify-center shrink-0 ${badge.pillCls}`}
                      >
                        <MaterialIcon name={badge.icon} filled className="text-[28px]" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-3 py-0.5 font-label font-bold text-[11px] ${badge.pillCls}`}
                        >
                          {badge.label}
                        </span>
                        <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                          Day {evt.gameDay} • {timeStr}
                        </span>
                      </div>
                      <h2 className="font-title font-bold text-[15px] sm:text-[16px] text-on-surface mt-1.5">
                        {evt.description}
                      </h2>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
