import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import { computeHabitatHappiness } from '../../game/needs/needsEngine';
import { formatGameTime } from '../../game/simulation/simulationEngine';
import { WeatherType } from '../../types/habitat';
import { MaterialIcon } from '../common/MaterialIcon';
import { CreatureThumbnail } from '../creatures/CreatureThumbnail';

const WEATHER_LABELS: Record<WeatherType, string> = {
  sunny: 'Sunny Breeze',
  breezy: 'Gentle Wind',
  golden: 'Golden Hour',
  misty: 'Morning Mist',
};

const WEATHER_ICONS: Record<WeatherType, string> = {
  sunny: 'wb_sunny',
  breezy: 'air',
  golden: 'wb_twilight',
  misty: 'foggy',
};

export const HabitatHUD: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    selectedCreatureId,
    setSelectedCreatureId,
    requestFocusCreature,
    requestResetCamera,
    setGameSpeed,
    toggleMute,
  } = useGame();

  const [observing, setObserving] = useState(false);

  const { day, timeLabel } = formatGameTime(state.gameTimeMinutes);
  const happiness = computeHabitatHappiness(state.creatures);
  const foodPct = Math.round(state.habitat.foodSupply);
  const recentMoments = state.journal.slice(0, 3);
  const latestMoment = state.journal[0];
  const latestCreature = latestMoment?.creatureId
    ? state.creatures.find((c) => c.id === latestMoment.creatureId)
    : state.creatures[0];

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-4 lg:p-6">
      {/* ==================== DESKTOP TOP HUD ==================== */}
      <div
        id="hud-top"
        className={`hidden lg:flex flex-wrap items-start justify-between gap-4 transition-opacity duration-200 ${
          observing ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        {/* Left: Habitat Name + Weather + Day/Time */}
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="inline-flex items-center gap-2.5 rounded-full bg-surface-container-lowest border border-outline-variant px-4 py-2 shadow-sm">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-mint text-on-mint">
              <MaterialIcon name="forest" filled className="text-[16px]" />
            </span>
            <span className="font-title font-bold text-[16px] text-on-surface">
              {state.habitat.name}
            </span>
          </div>

          <button
            type="button"
            onClick={requestResetCamera}
            title="Reset Camera View"
            className="inline-flex items-center gap-1.5 rounded-full bg-sky-blue text-on-sky-blue px-3.5 py-2 shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
          >
            <MaterialIcon name={WEATHER_ICONS[state.habitat.weather]} filled className="text-[16px]" />
            <span className="font-label font-bold text-[12px] tabular-nums">
              {WEATHER_LABELS[state.habitat.weather]} • Day {day}, {timeLabel}
            </span>
          </button>

          {/* Compact Simulation Speed */}
          <div className="inline-flex items-center gap-0.5 rounded-full bg-surface-container-lowest border border-outline-variant p-1 shadow-sm">
            {([0, 1, 2] as const).map((spd) => {
              const active = state.gameSpeed === spd;
              const icon = spd === 0 ? 'pause' : spd === 1 ? 'play_arrow' : 'fast_forward';
              const label = spd === 0 ? 'Pause simulation' : spd === 1 ? 'Normal speed' : 'Fast speed';
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setGameSpeed(spd)}
                  aria-label={label}
                  aria-pressed={active}
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                    active ? 'bg-mint text-on-mint' : 'text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  <MaterialIcon name={icon} filled={active} className="text-[16px]" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Total Creatures, Happiness, Resources */}
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest border border-outline-variant px-3.5 py-2 shadow-sm">
            <MaterialIcon name="pets" filled className="text-[16px] text-primary" />
            <span className="font-label font-bold text-[12px] text-on-surface tabular-nums">
              {state.creatures.length} Oddlings
            </span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-butter-yellow text-on-butter-yellow px-3.5 py-2 shadow-sm">
            <MaterialIcon name="sentiment_very_satisfied" filled className="text-[16px]" />
            <span className="font-label font-bold text-[12px] tabular-nums">
              {happiness}% Joyful
            </span>
          </div>

          <div className="inline-flex items-center gap-3 rounded-full bg-peach text-on-peach px-3.5 py-2 shadow-sm">
            <span className="inline-flex items-center gap-1" title="Habitat objects">
              <MaterialIcon name="potted_plant" filled className="text-[16px]" />
              <span className="font-label font-bold text-[12px] tabular-nums">
                {state.habitat.objects.length}
              </span>
            </span>
            <span className="inline-flex items-center gap-1" title="Food supply">
              <MaterialIcon name="nutrition" filled className="text-[16px]" />
              <span className="font-label font-bold text-[12px] tabular-nums">{foodPct}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={state.settings.audio.muted ? 'Unmute audio' : 'Mute audio'}
            className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface shadow-sm inline-flex items-center justify-center hover:bg-surface-container-low cursor-pointer"
          >
            <MaterialIcon
              name={state.settings.audio.muted ? 'volume_off' : 'volume_up'}
              className="text-[18px]"
            />
          </button>
        </div>
      </div>

      {/* ==================== MOBILE TOP HUD ==================== */}
      <div
        className={`lg:hidden flex flex-col gap-2 transition-opacity duration-200 ${
          observing ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <div className="flex items-center justify-between gap-2 pointer-events-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-surface-container-lowest border border-outline-variant px-3.5 py-2 shadow-sm">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-mint text-on-mint">
              <MaterialIcon name="potted_plant" filled className="text-[14px]" />
            </span>
            <span className="font-title font-bold text-[15px] text-on-surface">
              {state.habitat.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/settings')}
              aria-label="Settings"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface shadow-sm cursor-pointer"
            >
              <MaterialIcon name="settings" className="text-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/breeding')}
              aria-label="Breeding Lab"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-lavender text-on-lavender shadow-sm cursor-pointer"
            >
              <MaterialIcon name="genetics" filled className="text-[18px]" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 pointer-events-auto">
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-blue text-on-sky-blue px-3 py-1 shrink-0 shadow-sm">
            <MaterialIcon name={WEATHER_ICONS[state.habitat.weather]} filled className="text-[14px]" />
            <span className="font-label font-bold text-[11px]">
              {WEATHER_LABELS[state.habitat.weather]}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-1 shrink-0 shadow-sm">
            <MaterialIcon name="pets" filled className="text-[14px] text-primary" />
            <span className="font-label font-bold text-[11px] tabular-nums">
              {state.creatures.length} Oddlings
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-butter-yellow text-on-butter-yellow px-3 py-1 shrink-0 shadow-sm">
            <MaterialIcon name="sentiment_very_satisfied" filled className="text-[14px]" />
            <span className="font-label font-bold text-[11px] tabular-nums">{happiness}%</span>
          </span>
        </div>

        {latestMoment && (
          <button
            type="button"
            onClick={() => {
              if (latestCreature) {
                setSelectedCreatureId(latestCreature.id);
                requestFocusCreature(latestCreature.id);
              }
            }}
            className="pointer-events-auto self-start inline-flex items-center gap-2 rounded-full bg-surface-container-lowest border border-outline-variant pl-1.5 pr-3.5 py-1 shadow-sm text-left max-w-full cursor-pointer"
          >
            {latestCreature ? (
              <div className="w-7 h-7 rounded-full bg-surface-container-low flex items-center justify-center shrink-0 overflow-hidden">
                <CreatureThumbnail traits={latestCreature.traits} size={26} />
              </div>
            ) : (
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-mint text-on-mint shrink-0">
                <MaterialIcon name="auto_awesome" filled className="text-[14px]" />
              </span>
            )}
            <span className="font-body text-[12px] text-on-surface truncate">
              {latestMoment.description}
            </span>
          </button>
        )}
      </div>

      {/* ==================== DESKTOP MIDDLE / QUICK SELECT + NOTIFICATIONS ==================== */}
      <div className="hidden lg:flex flex-1 items-end justify-between gap-4 pb-20">
        {/* Oddling Quick-Select Strip when no peek card is open */}
        <div
          className={`pointer-events-auto flex flex-col gap-2 max-w-md transition-opacity duration-200 ${
            observing || selectedCreatureId ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="flex flex-wrap gap-1.5">
            {state.creatures.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCreatureId(c.id);
                  requestFocusCreature(c.id);
                }}
                aria-label={`Inspect ${c.name}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest border border-outline-variant px-3 py-1.5 shadow-sm hover:scale-105 transition-transform cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-primary/40"
                  style={{ backgroundColor: c.traits.mainColor }}
                />
                <span className="font-label font-bold text-[12px] text-on-surface">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Small Habitat Notifications Area (Bottom-Right) */}
        <section
          id="notifications-panel"
          aria-label="Habitat activity feed"
          className={`pointer-events-auto w-80 flex flex-col gap-2 transition-opacity duration-200 ${
            observing ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="flex items-center justify-between px-1">
            <span className="font-label font-bold text-[12px] text-on-surface bg-surface-container-lowest border border-outline-variant rounded-full px-3 py-1 shadow-sm">
              Habitat Moments
            </span>
          </div>

          {recentMoments.map((evt, idx) => {
            const c = evt.creatureId
              ? state.creatures.find((item) => item.id === evt.creatureId)
              : undefined;
            const dotClass =
              idx === 0 ? 'bg-mint' : idx === 1 ? 'bg-lavender' : 'bg-peach';
            return (
              <button
                key={evt.id}
                type="button"
                onClick={() => {
                  if (c) {
                    setSelectedCreatureId(c.id);
                    requestFocusCreature(c.id);
                  } else {
                    navigate('/journal');
                  }
                }}
                className="w-full text-left flex items-center gap-3 rounded-xl bg-surface-container-lowest border border-outline-variant p-3 shadow-sm hover:bg-surface-container-low/70 transition-colors cursor-pointer"
              >
                {c ? (
                  <div className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center shrink-0 overflow-hidden">
                    <CreatureThumbnail traits={c.traits} size={34} />
                  </div>
                ) : (
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-soft-coral text-on-soft-coral shrink-0">
                    <MaterialIcon name="favorite" filled className="text-[16px]" />
                  </span>
                )}
                <p className="font-body text-[12px] leading-[18px] text-on-surface flex-1 line-clamp-2">
                  {evt.description}
                </p>
                <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
              </button>
            );
          })}
        </section>
      </div>

      {/* ==================== DESKTOP BOTTOM FLOATING ACTION BAR ==================== */}
      <div className="hidden lg:flex absolute inset-x-0 bottom-6 z-20 justify-center px-6 pointer-events-none">
        <nav
          aria-label="Habitat actions"
          className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-surface-container-lowest border border-outline-variant p-2 shadow-md"
        >
          <button
            type="button"
            onClick={() => navigate('/create')}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2.5 font-label font-bold text-[14px] shadow-sm hover:opacity-95 active:scale-95 transition-transform cursor-pointer"
          >
            <MaterialIcon name="auto_awesome" className="text-[18px]" />
            <span>Create Creature</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/habitat')}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-peach text-on-peach px-4 py-2.5 font-label font-bold text-[14px] hover:opacity-90 active:scale-95 transition-transform cursor-pointer"
          >
            <MaterialIcon name="add_circle" className="text-[17px]" />
            <span>Add Objects</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/habitat')}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-surface-container-low text-on-surface border border-outline-variant px-4 py-2.5 font-label font-bold text-[14px] hover:bg-surface-container active:scale-95 transition-colors cursor-pointer"
          >
            <MaterialIcon name="construction" className="text-[17px]" />
            <span>Build Habitat</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/collection')}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-surface-container-low text-on-surface border border-outline-variant px-4 py-2.5 font-label font-bold text-[14px] hover:bg-surface-container active:scale-95 transition-colors cursor-pointer"
          >
            <MaterialIcon name="grid_view" className="text-[17px]" />
            <span>Creature Collection</span>
          </button>

          <button
            type="button"
            onClick={() => setObserving((v) => !v)}
            aria-pressed={observing}
            className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 font-label font-bold text-[14px] hover:opacity-90 active:scale-95 transition-all cursor-pointer ${
              observing
                ? 'bg-primary text-on-primary'
                : 'bg-sky-blue text-on-sky-blue'
            }`}
          >
            <MaterialIcon name="visibility" className="text-[17px]" />
            <span>{observing ? 'Exit Observe' : 'Observe'}</span>
          </button>
        </nav>
      </div>

      {/* ==================== MOBILE BOTTOM QUICK CONTROLS + FAB ==================== */}
      <div className="lg:hidden flex flex-col gap-2 pb-16 pointer-events-none">
        <div className="flex items-end justify-between gap-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (observing) {
                  setObserving(false);
                } else if (state.creatures.length > 0 && !selectedCreatureId) {
                  setObserving(true);
                } else {
                  setObserving((v) => !v);
                }
              }}
              aria-pressed={observing}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest border border-outline-variant px-3.5 py-2 shadow-sm font-label font-bold text-[12px] text-on-surface cursor-pointer"
            >
              <MaterialIcon name="visibility" className="text-[16px] text-primary" />
              <span>{observing ? 'Exit Observe' : 'Observe'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/habitat')}
              className="inline-flex items-center gap-1.5 rounded-full bg-peach text-on-peach px-3.5 py-2 shadow-sm font-label font-bold text-[12px] cursor-pointer"
            >
              <MaterialIcon name="construction" className="text-[16px]" />
              <span>Build</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/create')}
            aria-label="Create Creature"
            className="inline-flex items-center justify-center gap-1.5 h-13 px-5 rounded-full bg-primary text-on-primary shadow-md active:scale-95 transition-transform font-label font-bold text-[14px] cursor-pointer"
          >
            <MaterialIcon name="auto_awesome" className="text-[18px]" />
            <span>Create</span>
          </button>
        </div>
      </div>
    </div>
  );
};
