import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TitleBackdrop } from '../../three/scenes/TitleBackdrop';
import { OddlingsMark } from '../../components/hud/TopBar';
import { EggPreview } from '../../three/scenes/PreviewCanvas';
import {
  ALL_SANCTUARY_ENVIRONMENTS,
  COZY_STARTER_EGGS,
  SANCTUARY_ENVIRONMENTS,
  SANCTUARY_THEMES,
  SANCTUARY_THEME_IDS,
} from '../../data/sanctuaries';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import { newCozySanctuary } from '../../game/core/GameManager';
import { audio } from '../../services/audioService';
import type { ActiveSanctuaryEnvironment, SanctuaryTheme, StarterEggChoice } from '../../types/save';
import { ArrowLeft, Lock, Sparkles, Dices } from 'lucide-react';

const SAMPLE_NAMES = [
  'Whispering Clearing',
  'Sunbeam Hollow',
  'Dewdrop Sanctuary',
  'Mossbloom Haven',
  'Starlight Glade',
];

export function CozySetupScreen() {
  const nav = useNavigate();
  const [name, setName] = useState('Whispering Clearing');
  const [environment, setEnvironment] = useState<ActiveSanctuaryEnvironment>('meadow');
  const [theme, setTheme] = useState<SanctuaryTheme>('moss_cream');
  const [starterEgg, setStarterEgg] = useState<StarterEggChoice>('first_egg');

  useEffect(() => {
    document.body.dataset.state = 'title';
  }, []);

  const selectedEggDef = EGG_DEFINITIONS[starterEgg];
  const appearance = {
    ...selectedEggDef.appearance,
    crackSeed: selectedEggDef.appearance.crackSeed ?? 1207,
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    audio.unlock();
    newCozySanctuary({
      name: name.trim() || SANCTUARY_ENVIRONMENTS[environment].name,
      environment,
      theme,
      starterEgg,
    });
    nav('/play');
  };

  return (
    <main className="title cozy-setup">
      <TitleBackdrop />
      <div className="setup-shell">
        <header className="setup-header">
          <button type="button" className="btn btn-soft btn-sm" onClick={() => nav('/modes')}>
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
          <div className="setup-brand">
            <OddlingsMark size={30} />
            <div>
              <h1>Create Your Sanctuary</h1>
              <p>Your creatures. Your sanctuary. Your little world.</p>
            </div>
          </div>
        </header>

        <form className="setup-card card" onSubmit={handleStart}>
          <div className="setup-grid">
            <div className="setup-col">
              <div className="setup-field">
                <label htmlFor="sanctuary-name">Sanctuary Name</label>
                <div className="name-row">
                  <input
                    id="sanctuary-name"
                    value={name}
                    maxLength={32}
                    placeholder="Name your peaceful world…"
                    onChange={(e) => setName(e.target.value)}
                  />
                  <button
                    type="button"
                    className="icon-btn dice"
                    title="Random sanctuary name"
                    onClick={() => {
                      const next = SAMPLE_NAMES[(SAMPLE_NAMES.indexOf(name) + 1) % SAMPLE_NAMES.length];
                      setName(next);
                    }}
                  >
                    <Dices size={18} />
                  </button>
                </div>
              </div>

              <div className="setup-field">
                <span className="setup-label">Starting Environment</span>
                <div className="env-grid" role="radiogroup" aria-label="Starting Environment">
                  {ALL_SANCTUARY_ENVIRONMENTS.map((id) => {
                    const env = SANCTUARY_ENVIRONMENTS[id];
                    const selected = environment === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={!env.available}
                        className={`env-card ${selected ? 'active' : ''} ${!env.available ? 'locked' : ''}`}
                        onClick={() => env.available && setEnvironment(id as ActiveSanctuaryEnvironment)}
                      >
                        <div className="env-card-top">
                          <span className="env-dot" style={{ background: env.tintColor }} />
                          <b>{env.name}</b>
                          {!env.available && (
                            <span className="chip chip-cloud">
                              <Lock size={11} /> Coming Soon
                            </span>
                          )}
                        </div>
                        <small>{env.subtitle}</small>
                        <p>{env.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="setup-field">
                <span className="setup-label">Sanctuary Atmosphere</span>
                <div className="theme-row" role="radiogroup" aria-label="Colour Theme">
                  {SANCTUARY_THEME_IDS.map((tid) => {
                    const t = SANCTUARY_THEMES[tid];
                    return (
                      <button
                        key={tid}
                        type="button"
                        role="radio"
                        aria-checked={theme === tid}
                        className={`theme-pill ${theme === tid ? 'active' : ''}`}
                        onClick={() => setTheme(tid)}
                      >
                        <i style={{ background: t.swatch, borderColor: t.accent }} />
                        <span>{t.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="setup-col setup-egg-col">
              <span className="setup-label">Choose Your First Egg</span>
              <div className="setup-egg-preview">
                <EggPreview appearance={appearance} height={190} />
                <h3>{selectedEggDef.title}</h3>
                <p className="setup-egg-hint">{selectedEggDef.traitHint}</p>
              </div>
              <div className="setup-egg-list" role="radiogroup" aria-label="Starter Egg">
                {COZY_STARTER_EGGS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={starterEgg === opt.id}
                    className={`starter-chip ${starterEgg === opt.id ? 'active' : ''}`}
                    onClick={() => setStarterEgg(opt.id)}
                  >
                    <b>{opt.label}</b>
                    <small>{opt.badge}</small>
                  </button>
                ))}
              </div>
              <button type="submit" className="btn btn-primary btn-lg setup-cta">
                <Sparkles size={18} />
                <span>Hatch My First Oddling</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
