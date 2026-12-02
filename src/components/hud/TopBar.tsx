import { useGame } from '../../game/core/GameState';
import { chapterAtLeast, getChapter } from '../../data/chapters';
import { ItemIcon } from '../common/ItemIcon';
import { MATERIAL_IDS, MATERIALS } from '../../data/materials';
import { AREAS } from '../../data/worldAreas';
import { WEATHER_LABELS } from '../../data/sanctuaries';
import { cycleTimeOfDay, cycleWeather, enterPhotoMode, setSimSpeed, toggleMute, togglePause } from '../../game/core/GameManager';
import { evaluateDayNight } from '../../three/lighting/dayNight';
import type { ItemId, SanctuaryWeather } from '../../types/save';
import {
  Camera,
  CloudRain,
  FastForward,
  Heart,
  MapPin,
  Moon,
  Pause,
  PawPrint,
  Play,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';

export function OddlingsMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <ellipse cx="32" cy="35" rx="21" ry="25" fill="#F6F1E8" stroke="#436653" strokeWidth="3" />
      <path d="M14 33l7-5 6 6 6-7 6 6 6-5 6 5" fill="none" stroke="#E9A9A2" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="26" cy="42" r="3" fill="#30323A" />
      <circle cx="38" cy="42" r="3" fill="#30323A" />
    </svg>
  );
}

function TimeIcon({ preset }: { preset: 'dawn' | 'day' | 'sunset' | 'night' }) {
  if (preset === 'dawn') return <Sunrise size={15} />;
  if (preset === 'sunset') return <Sunset size={15} />;
  if (preset === 'night') return <Moon size={15} />;
  return <Sun size={15} />;
}

function WeatherIcon({ weather }: { weather: SanctuaryWeather }) {
  if (weather === 'rain') return <CloudRain size={15} />;
  if (weather === 'breeze') return <Wind size={15} />;
  return <Sun size={15} />;
}

export function TopBar() {
  const mode = useGame((s) => s.save.mode ?? 'story');
  const sanctuary = useGame((s) => s.save.sanctuary);
  const creatureCount = useGame((s) => s.save.creatureOrder.filter((id) => s.save.creatures[id]?.named).length);
  const chapterId = useGame((s) => s.save.story.chapterId);
  const inv = useGame((s) => s.save.inventory);
  const timeOfDay = useGame((s) => s.save.world.timeOfDay);
  const area = useGame((s) => s.ui.activeArea);
  const muted = useGame((s) => s.ui.muted);
  const paused = useGame((s) => s.ui.paused);
  const simSpeed = useGame((s) => s.ui.simSpeed);

  const ch = getChapter(chapterId);
  const dn = evaluateDayNight(timeOfDay);
  const weather = sanctuary?.weather ?? 'sunshine';
  const weatherInfo = WEATHER_LABELS[weather];
  const shown: ItemId[] = [
    ...(mode === 'cozy' || chapterAtLeast(chapterId, 'ch2') || inv.sweetberry > 0 ? (['sweetberry'] as ItemId[]) : []),
    ...MATERIAL_IDS.filter((m) => inv[m] > 0 || mode === 'cozy' || chapterAtLeast(chapterId, 'ch3')),
  ];
  const areaName = AREAS.find((a) => a.id === area)?.name;

  return (
    <header className="topbar">
      <div className="topbar-brand pill">
        <OddlingsMark />
        <span className="brand-word">Oddlings</span>
        <span className="topbar-chapter">
          {mode === 'cozy' ? (sanctuary?.name ?? 'Cozy Sanctuary') : `${ch.subtitle} · ${ch.title}`}
        </span>
      </div>
      {mode === 'cozy' ? (
        <div className="topbar-cozy-meta">
          {areaName && (
            <div className="topbar-area pill" aria-live="polite">
              <MapPin size={14} /> {areaName}
            </div>
          )}
          <div className="topbar-stat pill" title="Oddlings in your sanctuary">
            <PawPrint size={13} />
            <b>{creatureCount}</b>
          </div>
          <div className="topbar-stat pill" title="Sanctuary Habitat Happiness">
            <Heart size={13} />
            <b>{sanctuary?.habitatHappiness ?? 55}%</b>
          </div>
        </div>
      ) : (
        areaName && (
          <div className="topbar-area pill" aria-live="polite">
            <MapPin size={14} /> {areaName}
          </div>
        )
      )}
      <div className="topbar-right">
        {shown.length > 0 && (
          <div className="topbar-inventory pill" aria-label="Inventory">
            {shown.map((i) => (
              <span key={i} className="inv-item" title={i === 'sweetberry' ? 'Sweetberries' : MATERIALS[i as keyof typeof MATERIALS]?.name}>
                <ItemIcon item={i} size={19} />
                <b>{inv[i] ?? 0}</b>
              </span>
            ))}
          </div>
        )}
        <div className="topbar-controls pill" role="group" aria-label="Sanctuary controls">
          {mode === 'cozy' && (
            <>
              <button
                type="button"
                className="hud-ctrl-btn"
                onClick={cycleWeather}
                aria-label={`Weather: ${weatherInfo.label}. Click to cycle`}
                title={`Weather: ${weatherInfo.label}`}
              >
                <WeatherIcon weather={weather} />
                <span className="hud-ctrl-label">{weatherInfo.label}</span>
              </button>
              <button
                type="button"
                className="hud-ctrl-btn"
                onClick={enterPhotoMode}
                aria-label="Open Photo Mode"
                title="Photo Mode"
              >
                <Camera size={15} />
                <span className="hud-ctrl-label">Photo</span>
              </button>
            </>
          )}
          <button
            type="button"
            className="hud-ctrl-btn"
            onClick={cycleTimeOfDay}
            aria-label={`Time of day: ${dn.label}. Click to cycle`}
            title={`Light: ${dn.label}`}
          >
            <TimeIcon preset={dn.preset} />
            <span className="hud-ctrl-label">{dn.label}</span>
          </button>
          <button
            type="button"
            className={`hud-ctrl-btn ${simSpeed === 2 ? 'active' : ''}`}
            onClick={() => setSimSpeed(simSpeed === 1 ? 2 : 1)}
            aria-label={`Simulation speed ${simSpeed}x`}
            aria-pressed={simSpeed === 2}
            title="Toggle simulation speed (1x / 2x)"
          >
            <FastForward size={15} />
            <span>{simSpeed}x</span>
          </button>
          <button
            type="button"
            className={`hud-ctrl-btn ${muted ? 'is-muted' : ''}`}
            onClick={toggleMute}
            aria-label={muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
            aria-pressed={muted}
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <button
            type="button"
            className={`hud-ctrl-btn ${paused ? 'active' : ''}`}
            onClick={() => togglePause()}
            aria-label={paused ? 'Resume game (P)' : 'Pause game (P)'}
            aria-pressed={paused}
            title="Pause (P)"
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
}
