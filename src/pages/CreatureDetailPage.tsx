import React, { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MaterialIcon } from '../components/common/MaterialIcon';
import { StatBar } from '../components/common/StatBar';
import {
  CreaturePreviewCanvas,
  CreaturePreviewHandle,
} from '../components/creatures/CreaturePreviewCanvas';
import { TaskHeader } from '../components/navigation/TaskHeader';
import { useGame } from '../context/GameContext';
import { BODY_TYPE_MAP } from '../data/bodyTypes';
import { PERSONALITY_MAP } from '../data/personalities';
import { getGrowthProgress } from '../game/growth/growthEngine';

export const CreatureDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const previewRef = useRef<CreaturePreviewHandle | null>(null);
  const {
    state,
    feedCreature,
    playWithCreature,
    petCreature,
    renameCreature,
    toggleFavourite,
    setSelectedCreatureId,
    requestFocusCreature,
  } = useGame();

  const creature = state.creatures.find((c) => c.id === id);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [err, setErr] = useState<string | null>(null);

  if (!creature) {
    return (
      <div className="min-h-screen bg-surface">
        <TaskHeader
          title="Oddling Profile"
          icon="cruelty_free"
          iconBadgeClass="bg-lavender text-on-lavender"
          backTo="/collection"
        />
        <main className="max-w-xl mx-auto p-6 text-center">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 shadow-sm">
            <h2 className="font-headline font-bold text-[20px] text-on-surface">
              Oddling not found
            </h2>
            <p className="font-body text-[14px] text-on-surface-variant mt-1 mb-4">
              This Oddling may have been from a previous save.
            </p>
            <button
              type="button"
              onClick={() => navigate('/collection')}
              className="rounded-full bg-primary text-on-primary px-5 py-2.5 font-label font-bold text-[14px] cursor-pointer"
            >
              Back to Collection
            </button>
          </div>
        </main>
      </div>
    );
  }

  const bodyDef = BODY_TYPE_MAP[creature.traits.bodyType];
  const pDef = PERSONALITY_MAP[creature.personality];
  const growth = getGrowthProgress(creature);
  const parents = creature.parentIds
    ? creature.parentIds
        .map((pid) => state.creatures.find((c) => c.id === pid)?.name)
        .filter(Boolean)
    : [];
  const recentLogs = state.journal.filter((j) => j.creatureId === creature.id).slice(0, 6);

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = renameCreature(creature.id, draftName);
    if (!res.ok) {
      setErr(res.error || 'Invalid name');
      return;
    }
    setEditing(false);
    setErr(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface pb-8">
      <TaskHeader
        title={creature.name}
        icon="cruelty_free"
        iconBadgeClass="bg-lavender text-on-lavender"
        backTo="/collection"
        rightSlot={
          <button
            type="button"
            onClick={() => {
              setSelectedCreatureId(creature.id);
              requestFocusCreature(creature.id);
              navigate('/game');
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-sky-blue text-on-sky-blue px-4 py-2 font-label font-bold text-[13px] shadow-sm hover:opacity-90 cursor-pointer"
          >
            <MaterialIcon name="my_location" className="text-[16px]" />
            <span>Find in Meadow</span>
          </button>
        }
      />

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 3D Turntable Showcase + Quick Care */}
        <section className="lg:col-span-5 space-y-4">
          <div className="relative h-72 sm:h-96 bg-surface-container-low border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
            <CreaturePreviewCanvas
              ref={previewRef}
              creatureId={creature.id}
              traits={creature.traits}
              growthStage={creature.growthStage}
              backgroundHex="#F6F1E8"
            />
            <button
              type="button"
              onClick={() => toggleFavourite(creature.id)}
              aria-label={creature.isFavourite ? 'Remove from favourites' : 'Mark as favourite'}
              className={`absolute top-3 right-3 inline-flex items-center justify-center w-10 h-10 rounded-full shadow-sm cursor-pointer ${
                creature.isFavourite
                  ? 'bg-soft-coral text-on-soft-coral'
                  : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant'
              }`}
            >
              <MaterialIcon
                name="favorite"
                filled={creature.isFavourite}
                className="text-[18px]"
              />
            </button>
            <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-surface-container-lowest text-[11px] font-label font-bold text-on-surface-variant border border-outline-variant">
              Drag to Spin · Scroll to Zoom
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                feedCreature(creature.id);
                previewRef.current?.triggerJoy();
              }}
              className="inline-flex items-center justify-center gap-1.5 py-3 rounded-full bg-peach text-on-peach font-label font-bold text-[13px] shadow-sm hover:opacity-90 cursor-pointer"
            >
              <MaterialIcon name="bakery_dining" className="text-[16px]" />
              <span>Feed</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playWithCreature(creature.id);
                previewRef.current?.triggerJoy();
              }}
              className="inline-flex items-center justify-center gap-1.5 py-3 rounded-full bg-lavender text-on-lavender font-label font-bold text-[13px] shadow-sm hover:opacity-90 cursor-pointer"
            >
              <MaterialIcon name="sports_esports" className="text-[16px]" />
              <span>Play</span>
            </button>
            <button
              type="button"
              onClick={() => {
                petCreature(creature.id);
                previewRef.current?.triggerJoy();
              }}
              className="inline-flex items-center justify-center gap-1.5 py-3 rounded-full bg-primary text-on-primary font-label font-bold text-[13px] shadow-sm hover:opacity-95 cursor-pointer"
            >
              <MaterialIcon name="favorite" className="text-[16px]" />
              <span>Pet</span>
            </button>
          </div>
        </section>

        {/* Stats, Traits, Lineage, Recent Activity */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {editing ? (
                <form onSubmit={handleRenameSubmit} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    aria-label="Edit Oddling name"
                    maxLength={24}
                    autoFocus
                    className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline-variant font-headline font-bold text-[16px] text-on-surface focus:outline-none focus:border-primary"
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
                <div className="flex items-center gap-2">
                  <h2 className="font-headline font-extrabold text-[24px] text-on-surface">
                    {creature.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(creature.name);
                      setErr(null);
                      setEditing(true);
                    }}
                    aria-label="Rename creature"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface-variant cursor-pointer"
                  >
                    <MaterialIcon name="edit" className="text-[16px]" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-mint text-on-mint px-3 py-1 font-label font-bold text-[12px] capitalize">
                  {creature.growthStage} • {Math.max(1, Math.floor(creature.ageSeconds / 60) + 1)}d
                </span>
                <span className="rounded-full bg-lavender text-on-lavender px-3 py-1 font-label font-bold text-[12px]">
                  {pDef.name}
                </span>
              </div>
            </div>
            {err && <p className="text-[12px] font-bold text-error">{err}</p>}

            <p className="font-body text-[14px] text-on-surface-variant">
              {bodyDef.description} {pDef.description}
            </p>

            {/* Needs & Growth */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <StatBar label="Hunger" value={creature.needs.hunger} colorClass="bg-peach" />
              <StatBar label="Energy" value={creature.needs.energy} colorClass="bg-sky-blue" />
              <StatBar label="Happiness" value={creature.needs.happiness} colorClass="bg-mint" />
              <StatBar
                label="Social Comfort"
                value={creature.needs.socialComfort}
                colorClass="bg-lavender"
              />
              <StatBar
                label="Curiosity"
                value={creature.needs.curiosity}
                colorClass="bg-butter-yellow"
              />
              <StatBar
                label={
                  growth.nextStage
                    ? `Growth (${growth.stage} → ${growth.nextStage})`
                    : 'Growth (Adult)'
                }
                value={growth.progressPercent}
                colorClass="bg-primary"
              />
            </div>
          </div>

          {/* Trait Sheet */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 sm:p-6 shadow-sm">
            <h3 className="font-headline font-bold text-[16px] text-on-surface mb-3">
              Physical Traits &amp; Lineage
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                ['Body Type', bodyDef.name],
                ['Eyes', creature.traits.eyeStyle.replace(/_/g, ' ')],
                ['Ears / Horns', creature.traits.earHornStyle.replace(/_/g, ' ')],
                ['Tail', creature.traits.tailStyle.replace(/_/g, ' ')],
                ['Wings / Fins', creature.traits.wingFinStyle.replace(/_/g, ' ')],
                ['Pattern', creature.traits.patternStyle.replace(/_/g, ' ')],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="bg-surface-container-low rounded-xl p-3 border border-outline-variant"
                >
                  <div className="font-label font-bold text-[10px] uppercase tracking-wider text-on-surface-variant">
                    {k}
                  </div>
                  <div className="font-label font-bold text-[13px] text-on-surface capitalize mt-0.5">
                    {v}
                  </div>
                </div>
              ))}
            </div>

            {parents.length > 0 && (
              <div className="mt-3 pt-3 border-t border-outline-variant font-label font-bold text-[12px] text-on-surface-variant">
                Parents: <span className="text-on-surface">{parents.join(' & ')}</span>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 sm:p-6 shadow-sm">
            <h3 className="font-headline font-bold text-[16px] text-on-surface mb-2">
              Recent Activity
            </h3>
            <p className="font-label font-bold text-[13px] text-primary mb-3">
              {creature.recentActivity}
            </p>
            {recentLogs.length > 0 ? (
              <ul className="space-y-2">
                {recentLogs.map((log) => (
                  <li
                    key={log.id}
                    className="font-body text-[13px] text-on-surface-variant flex items-center justify-between bg-surface-container-low px-3.5 py-2.5 rounded-xl"
                  >
                    <span>{log.description}</span>
                    <span className="text-[11px] font-label font-bold tabular-nums shrink-0 ml-2">
                      Day {log.gameDay}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-body text-[13px] text-on-surface-variant">
                Care for {creature.name} in the meadow to record memories here.
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
