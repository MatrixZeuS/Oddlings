import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveService } from '../../services/saveService';
import { audio } from '../../services/audioService';
import { newGame, continueGame, importSave } from '../../game/core/GameManager';
import { EggPreview } from '../../three/scenes/PreviewCanvas';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import { OddlingsMark } from '../../components/hud/TopBar';
import { Play, Sparkles, Upload } from 'lucide-react';
import { getChapter } from '../../data/chapters';

export function TitleScreen() {
  const nav = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const existing = useMemo(() => saveService.load(), []);
  const firstEgg = EGG_DEFINITIONS.first_egg.appearance;
  const egg = useMemo(() => ({ ...firstEgg, crackSeed: firstEgg.crackSeed ?? 1 }), [firstEgg]);
  const start = () => {
    audio.unlock();
    newGame();
    nav('/play');
  };
  const cont = () => {
    audio.unlock();
    if (continueGame()) nav('/play');
    else setErr('Your saved adventure could not be loaded.');
  };
  return (
    <main className="title">
      <div className="title-sky" aria-hidden>
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-i * 1.7}s`, animationDuration: `${12 + (i % 5) * 3}s` }} />
        ))}
      </div>
      <div className="title-card">
        <div className="title-logo">
          <OddlingsMark size={44} />
          <h1>Oddlings</h1>
        </div>
        <p className="tagline">A tiny beginning. An extraordinary world.</p>
        <div className="title-egg">
          <EggPreview appearance={egg} height={230} />
        </div>
        <div className="title-actions">
          {existing && (
            <button className="btn btn-primary btn-lg" onClick={cont}>
              <Play size={18} />
              <span>Continue</span>
              <small>
                {getChapter(existing.story.chapterId).subtitle} · {existing.creatureOrder.length} Oddling{existing.creatureOrder.length === 1 ? '' : 's'}
              </small>
            </button>
          )}
          {!confirm ? (
            <button className={`btn ${existing ? 'btn-soft' : 'btn-primary'} btn-lg`} onClick={() => (existing ? setConfirm(true) : start())}>
              <Sparkles size={18} />
              <span>{existing ? 'New game' : 'Begin the story'}</span>
            </button>
          ) : (
            <div className="confirm card">
              <p>Starting a new game will replace your current adventure.</p>
              <div className="btn-row">
                <button className="btn btn-danger btn-md" onClick={start}>
                  <span>Start over</span>
                </button>
                <button className="btn btn-ghost btn-md" onClick={() => setConfirm(false)}>
                  <span>Keep playing</span>
                </button>
              </div>
            </div>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => file.current?.click()}>
            <Upload size={16} />
            <span>Import a save</span>
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = saveService.importString(await f.text());
              if (!r.ok) return setErr(r.errors.join(' '));
              audio.unlock();
              importSave(r.save);
              nav('/play');
            }}
          />
          {err && <p className="form-error">{err}</p>}
        </div>
        <p className="title-foot">Best with sound on · WASD / arrows or touch to move</p>
      </div>
    </main>
  );
}
