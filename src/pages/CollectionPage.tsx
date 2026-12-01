import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MaterialIcon } from '../components/common/MaterialIcon';
import { StatBar } from '../components/common/StatBar';
import {
  CreaturePreviewCanvas,
  CreaturePreviewHandle,
} from '../components/creatures/CreaturePreviewCanvas';
import { CreatureThumbnail } from '../components/creatures/CreatureThumbnail';
import { MainShellHeader } from '../components/navigation/MainShellHeader';
import { useGame } from '../context/GameContext';
import { BODY_TYPE_MAP, BODY_TYPES } from '../data/bodyTypes';
import { PERSONALITY_MAP } from '../data/personalities';
import { BodyType, Creature } from '../types/creature';

type FilterKind = 'all' | 'mine' | 'offspring' | 'favourites';

function getRarityPill(creature: Creature): { label: string; bgClass: string } {
  if (creature.isOffspring || creature.generation > 1) {
    return { label: 'Rare', bgClass: 'bg-sky-blue text-on-sky-blue' };
  }
  if (creature.growthStage === 'adult') {
    return { label: 'Adult', bgClass: 'bg-lavender text-on-lavender' };
  }
  if (creature.growthStage === 'young') {
    return { label: 'Young', bgClass: 'bg-mint text-on-mint' };
  }
  return { label: 'Baby', bgClass: 'bg-peach text-on-peach' };
}

function getPersonalityPillClass(p: Creature['personality']): string {
  switch (p) {
    case 'curious':
      return 'bg-lavender text-on-lavender';
    case 'sleepy':
      return 'bg-peach text-on-peach';
    case 'playful':
      return 'bg-sky-blue text-on-sky-blue';
    case 'brave':
      return 'bg-mint text-on-mint';
    case 'shy':
      return 'bg-soft-coral/60 text-on-soft-coral';
    default:
      return 'bg-butter-yellow text-on-butter-yellow';
  }
}

export const CollectionPage: React.FC = () => {
  const navigate = useNavigate();
  const previewRef = useRef<CreaturePreviewHandle | null>(null);
  const {
    state,
    toggleFavourite,
    feedCreature,
    playWithCreature,
    petCreature,
    renameCreature,
    setSelectedCreatureId,
    requestFocusCreature,
  } = useGame();

  const [filter, setFilter] = useState<FilterKind>('all');
  const [bodyFilter, setBodyFilter] = useState<BodyType | 'all'>('all');
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string>(() => state.creatures[0]?.id ?? '');
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [renameErr, setRenameErr] = useState<string | null>(null);

  const unlockedSpecies = useMemo(
    () => new Set(state.creatures.map((c) => c.traits.bodyType)),
    [state.creatures],
  );

  const lockedBodyTypes = useMemo(
    () => BODY_TYPES.filter((b) => !unlockedSpecies.has(b.id)),
    [unlockedSpecies],
  );

  const filteredCreatures = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.creatures.filter((c) => {
      if (filter === 'mine' && !c.createdByPlayer) return false;
      if (filter === 'offspring' && !c.isOffspring) return false;
      if (filter === 'favourites' && !c.isFavourite) return false;
      if (bodyFilter !== 'all' && c.traits.bodyType !== bodyFilter) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.creatures, filter, bodyFilter, query]);

  const selectedCreature =
    state.creatures.find((c) => c.id === activeId) ??
    filteredCreatures[0] ??
    state.creatures[0] ??
    null;

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCreature) return;
    const res = renameCreature(selectedCreature.id, draftName);
    if (!res.ok) {
      setRenameErr(res.error || 'Please enter a valid name');
      return;
    }
    setEditing(false);
    setRenameErr(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface pb-24 lg:pb-6">
      <MainShellHeader activeTab="collection" />

      <main className="flex-1 px-4 sm:px-6 pt-3 lg:pt-2">
        <div className="max-w-7xl mx-auto flex flex-col gap-5">
          {/* Page Heading + Filter Row */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-headline font-extrabold text-[24px] lg:text-[32px] leading-tight text-on-surface">
                Your Oddlings
              </h1>
              <span className="rounded-full bg-mint text-on-mint px-3 py-1 font-label font-bold text-[12px] tabular-nums">
                {filteredCreatures.length} of {state.creatures.length} Shown
              </span>

              <div className="flex items-center gap-2 ml-auto lg:ml-2">
                <button
                  type="button"
                  onClick={() => navigate('/create')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-4 py-2 font-label font-bold text-[13px] shadow-sm hover:opacity-95 cursor-pointer"
                >
                  <MaterialIcon name="add" className="text-[16px]" />
                  <span>New Oddling</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/breeding')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-lavender text-on-lavender px-4 py-2 font-label font-bold text-[13px] hover:opacity-90 cursor-pointer"
                >
                  <MaterialIcon name="genetics" filled className="text-[16px]" />
                  <span className="hidden sm:inline">Breeding Lab</span>
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter Oddlings">
              {(
                [
                  ['all', 'All'],
                  ['mine', 'Created'],
                  ['offspring', 'New'],
                  ['favourites', 'Favourite'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  className={`rounded-full px-3.5 py-2 font-label font-bold text-[12px] transition-colors cursor-pointer ${
                    filter === k
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {label}
                </button>
              ))}

              <select
                aria-label="Filter by species"
                value={bodyFilter}
                onChange={(e) => setBodyFilter(e.target.value as BodyType | 'all')}
                className="rounded-full bg-surface-container-lowest border border-outline-variant px-3.5 py-2 font-label font-bold text-[12px] text-on-surface"
              >
                <option value="all">By species: All</option>
                {BODY_TYPES.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 sm:flex-none sm:w-44">
                <MaterialIcon
                  name="search"
                  className="text-[16px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search..."
                  aria-label="Search creatures by name"
                  className="w-full rounded-full bg-surface-container-lowest border border-outline-variant pl-9 pr-3 py-2 font-body text-[12px] text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* 2-Column Split: Creature Grid (7 cols) + Selected Detail Panel (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Creature Cards Grid */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {filteredCreatures.length === 0 ? (
                <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-10 text-center">
                  <p className="font-headline font-bold text-[18px] text-on-surface">
                    No Oddlings match those filters
                  </p>
                  <p className="font-body text-[14px] text-on-surface-variant mt-1">
                    Try clearing your filters or create a brand new Oddling!
                  </p>
                </div>
              ) : (
                <section
                  aria-label="Creature cards"
                  className="grid grid-cols-2 gap-3 sm:gap-4 items-stretch"
                >
                  {filteredCreatures.map((c) => {
                    const bodyDef = BODY_TYPE_MAP[c.traits.bodyType];
                    const pDef = PERSONALITY_MAP[c.personality];
                    const rarity = getRarityPill(c);
                    const isSelected = selectedCreature?.id === c.id;
                    const level = Math.max(1, Math.floor(c.ageSeconds / 90) + 1);
                    const happyPct = Math.round(c.needs.happiness);

                    return (
                      <article
                        key={c.id}
                        className={`h-full rounded-xl bg-surface-container-lowest p-3.5 sm:p-5 shadow-sm transition-colors flex flex-col gap-2.5 sm:gap-3 ${
                          isSelected
                            ? 'lg:border-2 lg:border-primary border border-outline-variant'
                            : 'border border-outline-variant hover:bg-surface-container-low/50'
                        }`}
                      >
                        <div className="relative rounded-lg bg-surface-container-low aspect-square flex items-center justify-center overflow-hidden p-3">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveId(c.id);
                              setEditing(false);
                              if (window.innerWidth < 1024) {
                                navigate(`/creature/${c.id}`);
                              }
                            }}
                            aria-label={`Select ${c.name}`}
                            className="w-full h-full flex items-center justify-center cursor-pointer"
                          >
                            <CreatureThumbnail
                              traits={c.traits}
                              size={220}
                              className="w-4/5 h-4/5 max-w-[220px] max-h-[220px]"
                            />
                          </button>

                          <span
                            className={`absolute top-2 left-2 rounded-full px-2.5 py-0.5 font-label font-bold text-[11px] ${rarity.bgClass}`}
                          >
                            {rarity.label}
                          </span>

                          <button
                            type="button"
                            onClick={() => toggleFavourite(c.id)}
                            aria-label={
                              c.isFavourite
                                ? `Remove ${c.name} from favourites`
                                : `Add ${c.name} to favourites`
                            }
                            className="absolute top-2 right-2 inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container-lowest shadow-sm cursor-pointer"
                          >
                            <MaterialIcon
                              name="favorite"
                              filled={c.isFavourite}
                              className={`text-[16px] ${
                                c.isFavourite ? 'text-soft-coral' : 'text-on-surface-variant'
                              }`}
                            />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveId(c.id);
                            setEditing(false);
                            if (window.innerWidth < 1024) {
                              navigate(`/creature/${c.id}`);
                            }
                          }}
                          className="text-left flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <h2 className="font-headline font-bold text-[16px] sm:text-[18px] text-on-surface truncate">
                              {c.name}
                            </h2>
                            <p className="font-body text-[12px] text-on-surface-variant truncate">
                              {bodyDef.name} • {c.growthStage}
                            </p>
                          </div>
                          <span className="rounded-full bg-butter-yellow text-on-butter-yellow px-2.5 py-0.5 font-label font-bold text-[11px] tabular-nums shrink-0">
                            Lv. {level}
                          </span>
                        </button>

                        <div className="flex flex-wrap items-center justify-between gap-1.5 mt-auto pt-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-label font-bold text-[11px] ${getPersonalityPillClass(
                                c.personality,
                              )}`}
                            >
                              {pDef.name}
                            </span>
                            <span className="rounded-full bg-surface-container-low text-on-surface px-2.5 py-0.5 font-label font-bold text-[11px] tabular-nums">
                              {happyPct}% Happy
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate(`/creature/${c.id}`)}
                            className="lg:hidden rounded-full bg-mint text-on-mint px-2.5 py-0.5 font-label font-bold text-[11px] cursor-pointer"
                          >
                            Profile
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </section>
              )}

              {/* Undiscovered Species Silhouettes */}
              {lockedBodyTypes.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-headline font-bold text-[16px] text-on-surface">
                    Undiscovered Species ({lockedBodyTypes.length} remaining)
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {lockedBodyTypes.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-surface-container-low border border-dashed border-outline-variant p-4 flex flex-col items-center text-center"
                      >
                        <CreatureThumbnail
                          traits={{
                            bodyType: b.id,
                            bodySize: 1,
                            bodyProportion: 1,
                            eyeStyle: 'round',
                            earHornStyle: 'round_ears',
                            tailStyle: 'short',
                            wingFinStyle: 'none',
                            patternStyle: 'none',
                            mainColor: '#CFD4CE',
                            secondaryColor: '#E2E5E0',
                            eyeColor: '#777B85',
                            markingColor: '#B8BEB7',
                          }}
                          size={72}
                          locked
                        />
                        <div className="mt-2 inline-flex items-center gap-1 text-[12px] font-label font-bold text-on-surface-variant">
                          <MaterialIcon name="lock" className="text-[14px]" />
                          <span>??? ({b.name})</span>
                        </div>
                        <p className="text-[11px] font-body text-on-surface-variant mt-0.5">
                          Create or breed to discover
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Right: Selected Creature Detail View (Desktop 5 cols) */}
            {selectedCreature && (
              <aside
                aria-label="Selected creature details"
                className="hidden lg:flex lg:col-span-5 rounded-2xl bg-surface-container-lowest border border-outline-variant p-6 shadow-sm flex-col gap-4 sticky top-4"
              >
                <div className="flex items-center justify-between gap-2">
                  {editing ? (
                    <form onSubmit={handleRenameSubmit} className="flex items-center gap-2 flex-1">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        aria-label="Edit Oddling name"
                        maxLength={24}
                        autoFocus
                        className="flex-1 rounded-full bg-surface-container-low border border-outline-variant px-3.5 py-1.5 font-headline font-bold text-[16px] text-on-surface focus:outline-none focus:border-primary"
                      />
                      <button
                        type="submit"
                        aria-label="Confirm rename"
                        className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-mint text-on-mint cursor-pointer"
                      >
                        <MaterialIcon name="check" className="text-[16px]" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2 min-w-0">
                      <h2 className="font-headline font-bold text-[24px] leading-tight text-on-surface truncate">
                        {selectedCreature.name}
                      </h2>
                      <span className="rounded-full bg-mint text-on-mint px-3 py-1 font-label font-bold text-[12px] capitalize shrink-0">
                        {selectedCreature.growthStage} •{' '}
                        {Math.max(1, Math.floor(selectedCreature.ageSeconds / 60) + 1)}d
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(selectedCreature.name);
                        setRenameErr(null);
                        setEditing((v) => !v);
                      }}
                      aria-label="Rename creature"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
                    >
                      <MaterialIcon name="edit" className="text-[16px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavourite(selectedCreature.id)}
                      aria-label="Toggle favourite"
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-full cursor-pointer ${
                        selectedCreature.isFavourite
                          ? 'bg-soft-coral text-on-soft-coral'
                          : 'bg-surface-container-low text-on-surface-variant'
                      }`}
                    >
                      <MaterialIcon
                        name="favorite"
                        filled={selectedCreature.isFavourite}
                        className="text-[16px]"
                      />
                    </button>
                  </div>
                </div>
                {renameErr && (
                  <p className="text-[12px] font-bold text-error -mt-2">{renameErr}</p>
                )}

                {/* Large Live 3D Creature Preview */}
                <div className="rounded-xl bg-surface-container-low p-4 flex flex-col items-center">
                  <div className="w-full h-52 rounded-xl overflow-hidden bg-surface-container-low">
                    <CreaturePreviewCanvas
                      ref={previewRef}
                      creatureId={selectedCreature.id}
                      traits={selectedCreature.traits}
                      growthStage={selectedCreature.growthStage}
                      backgroundHex="#F6F1E8"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <span
                      className={`rounded-full px-3 py-1 font-label font-bold text-[12px] ${getPersonalityPillClass(
                        selectedCreature.personality,
                      )}`}
                    >
                      {PERSONALITY_MAP[selectedCreature.personality].name}
                    </span>
                    <span className="rounded-full bg-surface-container-lowest border border-outline-variant px-3 py-1 font-label font-bold text-[12px] text-on-surface">
                      {state.habitat.name}
                    </span>
                  </div>
                </div>

                {/* Hunger, Energy, Happiness Meters */}
                <div className="flex flex-col gap-3">
                  <StatBar
                    label="Hunger"
                    value={selectedCreature.needs.hunger}
                    colorClass="bg-peach"
                  />
                  <StatBar
                    label="Energy"
                    value={selectedCreature.needs.energy}
                    colorClass="bg-sky-blue"
                  />
                  <StatBar
                    label="Happiness"
                    value={selectedCreature.needs.happiness}
                    colorClass="bg-mint"
                  />
                </div>

                {/* Traits & Abilities */}
                <div className="flex flex-col gap-2">
                  <h3 className="font-label font-bold text-[14px] text-on-surface">
                    Traits &amp; Abilities
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-surface-container-low px-3 py-1 font-label font-bold text-[11px] text-on-surface capitalize">
                      {selectedCreature.traits.earHornStyle.replace(/_/g, ' ')}
                    </span>
                    <span className="rounded-full bg-surface-container-low px-3 py-1 font-label font-bold text-[11px] text-on-surface capitalize">
                      {selectedCreature.traits.tailStyle.replace(/_/g, ' ')} Tail
                    </span>
                    <span className="rounded-full bg-butter-yellow text-on-butter-yellow px-3 py-1 font-label font-bold text-[11px] capitalize">
                      {selectedCreature.traits.patternStyle} Coat
                    </span>
                  </div>
                </div>

                {/* Recent Interactions */}
                <div className="flex flex-col gap-1 rounded-xl bg-surface-container-low p-3.5">
                  <h3 className="font-label font-bold text-[12px] text-on-surface">
                    Recent Interactions
                  </h3>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    {selectedCreature.recentActivity}
                  </p>
                </div>

                {/* Care & Management Actions */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      feedCreature(selectedCreature.id);
                      previewRef.current?.triggerJoy();
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-full bg-peach text-on-peach py-2.5 font-label font-bold text-[12px] hover:opacity-90 cursor-pointer"
                  >
                    <MaterialIcon name="bakery_dining" className="text-[16px]" />
                    <span>Feed</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playWithCreature(selectedCreature.id);
                      previewRef.current?.triggerJoy();
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-full bg-lavender text-on-lavender py-2.5 font-label font-bold text-[12px] hover:opacity-90 cursor-pointer"
                  >
                    <MaterialIcon name="sports_esports" className="text-[16px]" />
                    <span>Play</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      petCreature(selectedCreature.id);
                      previewRef.current?.triggerJoy();
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-full bg-primary text-on-primary py-2.5 font-label font-bold text-[12px] hover:opacity-95 cursor-pointer"
                  >
                    <MaterialIcon name="favorite" className="text-[16px]" />
                    <span>Pet</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCreatureId(selectedCreature.id);
                      requestFocusCreature(selectedCreature.id);
                      navigate('/game');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-surface-container-low border border-outline-variant text-on-surface py-2.5 font-label font-bold text-[12px] hover:bg-surface-container cursor-pointer"
                  >
                    <MaterialIcon name="yard" className="text-[16px]" />
                    <span>Find in Habitat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/creature/${selectedCreature.id}`)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-surface-container-low border border-outline-variant text-on-surface py-2.5 font-label font-bold text-[12px] hover:bg-surface-container cursor-pointer"
                  >
                    <MaterialIcon name="open_in_new" className="text-[16px]" />
                    <span>Full Profile</span>
                  </button>
                </div>
              </aside>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
