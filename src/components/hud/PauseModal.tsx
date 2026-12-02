import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { cycleTimeOfDay, quitToTitle, toggleAutoDayCycle, toggleMute, togglePause } from '../../game/core/GameManager';
import { saveNow } from '../../game/core/autosave';
import { evaluateDayNight } from '../../three/lighting/dayNight';
import { Button } from '../common/ui';
import { Check, LogOut, Moon, Pause, Play, Save, Settings, Sun, Sunrise, Sunset, Volume2, VolumeX } from 'lucide-react';

export function PauseModal() {
  const paused = useGame((s) => s.ui.paused);
  const muted = useGame((s) => s.ui.muted);
  const timeOfDay = useGame((s) => s.save.world.timeOfDay);
  const autoDayCycle = useGame((s) => s.save.autoDayCycle);
  const mode = useGame((s) => s.save.mode ?? 'story');
  const nav = useNavigate();
  const [savedNotice, setSavedNotice] = useState(false);

  if (!paused) return null;
  const dn = evaluateDayNight(timeOfDay);
  const timeIcon =
    dn.preset === 'dawn' ? <Sunrise size={16} /> : dn.preset === 'sunset' ? <Sunset size={16} /> : dn.preset === 'night' ? <Moon size={16} /> : <Sun size={16} />;

  return (
    <div className="panel-backdrop pause-backdrop" onPointerDown={(e) => e.target === e.currentTarget && togglePause(false)}>
      <section className="panel pause-modal" role="dialog" aria-modal="true" aria-label="Game paused">
        <header className="panel-header">
          <div className="panel-title">
            <span className="panel-icon">
              <Pause size={20} />
            </span>
            <div>
              <h2>Game Paused</h2>
              <p>{mode === 'cozy' ? 'Cozy Sanctuary' : 'Story Adventure'} · Whispering Meadow waits gently</p>
            </div>
          </div>
        </header>
        <div className="panel-body pause-body">
          <Button variant="primary" size="lg" icon={<Play size={18} />} onClick={() => togglePause(false)}>
            Resume
          </Button>
          <button
            type="button"
            className="btn mode-cta-mint btn-md"
            style={{ width: '100%' }}
            onClick={() => {
              saveNow();
              setSavedNotice(true);
              window.setTimeout(() => setSavedNotice(false), 1800);
            }}
          >
            {savedNotice ? <Check size={16} /> : <Save size={16} />}
            <span>{savedNotice ? 'Game Saved!' : 'Save Game'}</span>
          </button>
          <div className="pause-grid">
            <Button variant="soft" size="md" icon={timeIcon} onClick={cycleTimeOfDay}>
              Light: {dn.label}
            </Button>
            <Button variant="soft" size="md" icon={muted ? <VolumeX size={16} /> : <Volume2 size={16} />} onClick={toggleMute}>
              {muted ? 'Unmute Sound' : 'Mute Sound'}
            </Button>
          </div>
          <label className="toggle pause-toggle">
            <input type="checkbox" checked={autoDayCycle} onChange={toggleAutoDayCycle} />
            <span>Gentle automatic Day/Night cycle</span>
          </label>
          <div className="pause-grid">
            <Button
              variant="soft"
              size="md"
              icon={<Settings size={16} />}
              onClick={() => {
                togglePause(false);
                nav('/play/settings');
              }}
            >
              Settings
            </Button>
            <Button
              variant="danger"
              size="md"
              icon={<LogOut size={16} />}
              onClick={() => {
                togglePause(false);
                quitToTitle();
                nav('/title');
              }}
            >
              Return to Main Menu
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
