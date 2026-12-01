import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import { BODY_TYPE_MAP } from '../../data/bodyTypes';
import { PERSONALITY_MAP } from '../../data/personalities';
import { getGrowthProgress } from '../../game/growth/growthEngine';
import { MaterialIcon } from '../common/MaterialIcon';
import { StatBar } from '../common/StatBar';
import { CreatureThumbnail } from '../creatures/CreatureThumbnail';

function stageBadgeLabel(stage: string, ageSeconds: number): string {
  const lv = Math.max(1, Math.min(9, Math.floor(ageSeconds / 90) + (stage === 'adult' ? 3 : 1)));
  return `Lv. ${lv}`;
}

export const CreatureActionDrawer: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    selectedCreatureId,
    setSelectedCreatureId,
    requestFocusCreature,
    feedCreature,
    playWithCreature,
    petCreature,
    renameCreature,
    toggleFavourite,
  } = useGame();

  const creature = state.creatures.find((c) => c.id === selectedCreatureId);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  if (!creature) return null;

  const bodyDef = BODY_TYPE_MAP[creature.traits.bodyType];
  const personalityDef = PERSONALITY_MAP[creature.personality];
  const growth = getGrowthProgress(creature);

  const startRename = () => {
    setDraftName(creature.name);
    setNameError(null);
    setEditingName(true);
  };

  const commitRename = (e: React.FormEvent) => {
    e.preventDefault();
    const res = renameCreature(creature.id, draftName);
    if (!res.ok) {
      setNameError(res.error || 'Invalid name');
      return;
    }
    setEditingName(false);
    setNameError(null);
  };

  return (
    <aside
      aria-label={`Selected Oddling: ${creature.name}`}
      className="fixed lg:absolute z-30 inset-x-0 bottom-0 lg:inset-x-auto lg:left-6 lg:bottom-24 lg:w-80 rounded-t-2xl lg:rounded-xl bg-surface-container-lowest border-t lg:border border-outline-variant p-5 lg:p-4 shadow-lg max-h-[75vh] overflow-y-auto"
    >
      {/* Mobile drag handle */}
      <div className="lg:hidden w-10 h-1 rounded-full bg-outline-variant mx-auto mb-3" />

      <div className="flex items-start gap-3">
        <div className="w-14 h-14 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-center shrink-0">
          <CreatureThumbnail traits={creature.traits} size={50} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            {editingName ? (
              <form onSubmit={commitRename} className="flex items-center gap-1">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  aria-label="Creature name"
                  maxLength={24}
                  autoFocus
                  className="w-28 px-2 py-0.5 text-[13px] font-bold rounded-lg border border-primary bg-surface-container-low text-on-surface focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Save name"
                  className="w-6 h-6 rounded-full bg-mint text-on-mint inline-flex items-center justify-center cursor-pointer"
                >
                  <MaterialIcon name="check" className="text-[14px]" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1 min-w-0">
                <h3 className="font-title font-bold text-[16px] text-on-surface truncate">
                  {creature.name}
                </h3>
                <button
                  type="button"
                  onClick={startRename}
                  aria-label={`Rename ${creature.name}`}
                  className="w-6 h-6 rounded-full hover:bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center cursor-pointer"
                >
                  <MaterialIcon name="edit" className="text-[14px]" />
                </button>
              </div>
            )}

            <span className="rounded-full bg-mint text-on-mint px-2.5 py-0.5 font-label font-bold text-[11px] tabular-nums shrink-0">
              {stageBadgeLabel(creature.growthStage, creature.ageSeconds)}
            </span>
          </div>

          <p className="font-body text-[12px] text-on-surface-variant capitalize">
            {bodyDef.name} • {personalityDef.name} • {creature.growthStage}
          </p>
          {nameError && <p className="text-[11px] text-error font-bold mt-0.5">{nameError}</p>}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => toggleFavourite(creature.id)}
            aria-label={creature.isFavourite ? 'Remove from favourites' : 'Mark as favourite'}
            className={`w-7 h-7 rounded-full inline-flex items-center justify-center cursor-pointer ${
              creature.isFavourite
                ? 'bg-soft-coral/35 text-on-soft-coral'
                : 'hover:bg-surface-container-low text-on-surface-variant'
            }`}
          >
            <MaterialIcon name="favorite" filled={creature.isFavourite} className="text-[16px]" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedCreatureId(null)}
            aria-label="Close creature peek"
            className="w-7 h-7 rounded-full hover:bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center cursor-pointer"
          >
            <MaterialIcon name="close" className="text-[16px]" />
          </button>
        </div>
      </div>

      <p className="font-body text-[12px] text-on-surface mt-2.5">
        {creature.recentActivity}
      </p>

      {/* Needs Bars */}
      <div className="mt-3 space-y-2 rounded-xl bg-surface-container-low p-3">
        <StatBar label="Hunger" value={creature.needs.hunger} colorClass="bg-peach" compact />
        <StatBar label="Energy" value={creature.needs.energy} colorClass="bg-sky-blue" compact />
        <StatBar label="Happiness" value={creature.needs.happiness} colorClass="bg-mint" compact />
        <div className="flex items-center justify-between text-[11px] font-label font-bold text-on-surface-variant pt-0.5">
          <span>Growth ({creature.growthStage})</span>
          <span className="tabular-nums">{growth.progressPercent}%</span>
        </div>
      </div>

      {/* Care Actions */}
      <div className="grid grid-cols-3 gap-2 mt-3">
        <button
          type="button"
          onClick={() => petCreature(creature.id)}
          className="inline-flex items-center justify-center gap-1 rounded-full bg-primary text-on-primary px-3 py-2 font-label font-bold text-[12px] hover:opacity-95 cursor-pointer"
        >
          <MaterialIcon name="favorite" className="text-[14px]" />
          <span>Pet</span>
        </button>
        <button
          type="button"
          onClick={() => feedCreature(creature.id)}
          className="inline-flex items-center justify-center gap-1 rounded-full bg-peach text-on-peach px-3 py-2 font-label font-bold text-[12px] hover:opacity-95 cursor-pointer"
        >
          <MaterialIcon name="bakery_dining" className="text-[14px]" />
          <span>Feed</span>
        </button>
        <button
          type="button"
          onClick={() => playWithCreature(creature.id)}
          className="inline-flex items-center justify-center gap-1 rounded-full bg-lavender text-on-lavender px-3 py-2 font-label font-bold text-[12px] hover:opacity-95 cursor-pointer"
        >
          <MaterialIcon name="sports_esports" className="text-[14px]" />
          <span>Play</span>
        </button>
      </div>

      <div className="flex items-center gap-2 mt-2.5">
        <button
          type="button"
          onClick={() => requestFocusCreature(creature.id)}
          className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant text-on-surface py-1.5 font-label font-bold text-[12px] cursor-pointer"
        >
          <MaterialIcon name="center_focus_strong" className="text-[14px]" />
          <span>Focus</span>
        </button>
        <button
          type="button"
          onClick={() => navigate(`/creature/${creature.id}`)}
          className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-mint hover:opacity-90 text-on-mint py-1.5 font-label font-bold text-[12px] cursor-pointer"
        >
          <MaterialIcon name="open_in_new" className="text-[14px]" />
          <span>Full Profile</span>
        </button>
      </div>
    </aside>
  );
};
