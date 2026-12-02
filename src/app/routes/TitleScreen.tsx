import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveService } from '../../services/saveService';
import { cozyLifeSaveService } from '../../services/cozyLifeSaveService';
import { audio } from '../../services/audioService';
import { continueGame, importSave, newCozyGame, newGame } from '../../game/core/GameManager';
import { TitleBackdrop } from '../../three/scenes/TitleBackdrop';
import { OddlingsMark } from '../../components/hud/TopBar';
import { CreatureAvatar } from '../../components/creatures/CreatureAvatar';
import { SanctuariesModal } from '../../components/cozy/SanctuariesModal';
import { getChapter } from '../../data/chapters';
import { SANCTUARY_ENVIRONMENTS } from '../../data/sanctuaries';
import {
  Award,
  Compass,
  Heart,
  Home,
  Info,
  PauseCircle,
  PawPrint,
  Play,
  Settings,
  Sparkles,
  Sprout,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export function TitleScreen() {
  const nav = useNavigate();
  const [modal, setModal] = useState<'collection' | 'credits' | 'sanctuaries' | 'pause' | 'settings' | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => audio.isMuted());
  const [refreshTick, setRefreshTick] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const autostartRan = useRef(false);

  const existingStory = useMemo(() => {
    void refreshTick;
    return saveService.load('story');
  }, [refreshTick]);
  const sanctuaries = useMemo(() => {
    void refreshTick;
    return cozyLifeSaveService.listSanctuaries();
  }, [refreshTick]);
  const activeSanctuary = sanctuaries[0] ?? null;

  // Determine most recently played save for Continue Playing
  const latestSave = useMemo(() => {
    const storyAt = existingStory?.updatedAt ?? 0;
    const cozyAt = activeSanctuary?.updatedAt ?? 0;
    if (activeSanctuary && cozyAt >= storyAt) {
      const full = cozyLifeSaveService.loadSanctuary(activeSanctuary.id);
      const lead = full ? full.creatures[full.leaderId ?? ''] ?? Object.values(full.creatures)[0] : undefined;
      return {
        kind: 'cozy' as const,
        badge: 'Cozy Life',
        title: `${activeSanctuary.name} • Day ${activeSanctuary.dayCount}`,
        sub:
          activeSanctuary.creatureCount > 0
            ? `${activeSanctuary.creatureCount} Oddling${activeSanctuary.creatureCount === 1 ? '' : 's'} waiting for you`
            : 'Your cozy nest awaits',
        lead,
        sanctuaryId: activeSanctuary.id,
      };
    }
    if (existingStory) {
      const ch = getChapter(existingStory.story.chapterId);
      const lead = existingStory.creatures[existingStory.leaderId ?? ''] ?? Object.values(existingStory.creatures)[0];
      return {
        kind: 'story' as const,
        badge: 'Story',
        title: `${ch.subtitle} • ${ch.title}`,
        sub: `${existingStory.creatureOrder.length} Oddling${existingStory.creatureOrder.length === 1 ? '' : 's'} waiting for you`,
        lead,
      };
    }
    return null;
  }, [activeSanctuary, existingStory]);

  const handleContinue = () => {
    audio.unlock();
    if (latestSave?.kind === 'cozy') {
      if (continueGame('cozy', latestSave.sanctuaryId)) nav('/play');
      else nav('/modes');
    } else if (latestSave?.kind === 'story') {
      if (continueGame('story')) nav('/play');
      else setErr('Your saved story could not be loaded.');
    } else {
      nav('/modes');
    }
  };

  useEffect(() => {
    document.body.dataset.state = 'title';
  }, []);

  // Direct ?autostart=1 support (optional ?mode=cozy)
  useEffect(() => {
    if (autostartRan.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      autostartRan.current = true;
      const modeParam = params.get('mode') === 'cozy' ? 'cozy' : 'story';
      if (modeParam === 'cozy') {
        if (activeSanctuary) continueGame('cozy', activeSanctuary.id);
        else newCozyGame('first_egg');
      } else {
        if (existingStory) continueGame('story');
        else newGame();
      }
      nav('/play', { replace: true });
    }
  }, [activeSanctuary, existingStory, nav]);

  // Enter / Space launches Continue Playing when no modal captures keys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modal) {
        if (e.code === 'Escape') setModal(null);
        return;
      }
      const active = document.activeElement?.tagName;
      if (active === 'BUTTON' || active === 'INPUT' || active === 'TEXTAREA') return;
      if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
        e.preventDefault();
        handleContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const savedCreatures = useMemo(() => {
    const list = [
      ...(existingStory ? Object.values(existingStory.creatures).map((c) => ({ ...c, slotLabel: 'Story' })) : []),
    ];
    for (const meta of sanctuaries) {
      const sSave = cozyLifeSaveService.loadSanctuary(meta.id);
      if (sSave) {
        for (const c of Object.values(sSave.creatures)) {
          list.push({ ...c, slotLabel: meta.name });
        }
      }
    }
    return list;
  }, [existingStory, sanctuaries]);

  const discoveredSpecies = useMemo(() => new Set(savedCreatures.map((c) => c.species)).size, [savedCreatures]);

  return (
    <main className="title title-stitch">
      <TitleBackdrop />

      {/* Subtle Floating Light Particles */}
      <span className="title-particle p1" aria-hidden="true" />
      <span className="title-particle p2" aria-hidden="true" />
      <span className="title-particle p3" aria-hidden="true" />

      <div className="title-stitch-shell">
        {/* Top Utility Bar */}
        <header className="title-top-bar">
          <div className="title-top-left">
            <span className="title-version-pill pill">v1.0 • Whispering Meadow</span>
            <button type="button" className="title-home-pill pill" onClick={() => nav('/')}>
              <Home size={14} />
              <span>Homepage</span>
            </button>
          </div>

          <div className="title-mobile-brand pill">
            <span className="title-mobile-mark" aria-hidden="true">
              <Sprout size={15} />
            </span>
            <span>ODDLINGS</span>
          </div>

          <div className="title-top-right">
            <button type="button" className="title-pause-pill pill" onClick={() => setModal('pause')}>
              <PauseCircle size={16} />
              <span>Pause Menu</span>
            </button>
            <button
              type="button"
              aria-label="Homepage"
              className="icon-btn title-mobile-btn"
              onClick={() => nav('/')}
            >
              <Home size={17} />
            </button>
            <button
              type="button"
              aria-label="Settings"
              className="icon-btn title-mobile-btn"
              onClick={() => setModal('settings')}
            >
              <Settings size={17} />
            </button>
          </div>
        </header>

        {/* Main Content Bottom Row */}
        <div className="title-bottom-row">
          {/* Bottom-Left: Prominent Logo, Tagline & Clean Menu */}
          <section aria-label="Main menu" className="title-menu-card card">
            <div className="title-card-brand">
              <span className="title-card-mark" aria-hidden="true">
                <Sprout size={24} />
              </span>
              <div>
                <h1>ODDLINGS</h1>
                <p>A tiny beginning. An extraordinary world.</p>
              </div>
            </div>

            <nav aria-label="Game menu" className="title-menu-nav">
              <button type="button" data-start="true" className="btn btn-primary btn-lg title-btn-continue" onClick={handleContinue}>
                <span className="title-btn-inline">
                  <Play size={18} />
                  <span>Continue Playing</span>
                </span>
                <span className="chip chip-mint">{latestSave ? latestSave.badge : 'Play'}</span>
              </button>

              <button type="button" className="btn btn-secondary btn-md title-btn-full" onClick={() => nav('/modes')}>
                <Sparkles size={17} />
                <span>Start New Game</span>
              </button>

              <button type="button" className="btn title-btn-cream title-btn-full" onClick={() => nav('/modes')}>
                <Compass size={17} className="title-icon-primary" />
                <span>Choose Game Mode</span>
              </button>

              <button type="button" className="btn title-btn-cream title-btn-full" onClick={() => setModal('collection')}>
                <PawPrint size={17} className="title-icon-primary" />
                <span>Creature Collection ({savedCreatures.length})</span>
              </button>

              <div className="title-btn-pair">
                <button type="button" className="btn btn-soft btn-md" onClick={() => setModal('settings')}>
                  <Settings size={15} />
                  <span>Settings</span>
                </button>
                <button type="button" className="btn btn-soft btn-md" onClick={() => setModal('credits')}>
                  <Heart size={15} />
                  <span>Credits</span>
                </button>
              </div>
            </nav>

            {err && <p className="form-error">{err}</p>}
          </section>

          {/* Bottom-Right: Active Sanctuary / Story Quick Pill */}
          <button
            type="button"
            className="title-quick-pill pill"
            onClick={handleContinue}
            aria-label="Resume active world"
          >
            <span className="title-quick-avatar">
              {latestSave?.lead ? (
                <CreatureAvatar genome={latestSave.lead.genome} size={42} />
              ) : (
                <OddlingsMark size={32} />
              )}
            </span>
            <span className="title-quick-copy">
              <strong>
                {latestSave
                  ? latestSave.title
                  : `${SANCTUARY_ENVIRONMENTS.meadow.name} • Ready`}
              </strong>
              <small>
                {latestSave ? latestSave.sub : 'Choose Story Adventure or Cozy Life'}
              </small>
            </span>
          </button>
        </div>
      </div>

      {/* Hidden save importer input */}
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

      {modal === 'sanctuaries' && (
        <SanctuariesModal onClose={() => setModal(null)} onChanged={() => setRefreshTick((t) => t + 1)} />
      )}

      {/* Pause Menu Modal */}
      {modal === 'pause' && (
        <div className="panel-backdrop" style={{ position: 'fixed' }} onPointerDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <section className="panel" style={{ maxWidth: 390 }} role="dialog" aria-modal="true" aria-label="Game Paused">
            <header className="panel-header">
              <div className="panel-title">
                <span className="panel-icon">
                  <PauseCircle size={20} />
                </span>
                <div>
                  <h2>Game Paused</h2>
                  <p>Main Menu Quick Actions</p>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close pause menu" onClick={() => setModal(null)}>
                <X size={20} />
              </button>
            </header>
            <div className="panel-body" style={{ display: 'grid', gap: 10 }}>
              <button type="button" className="btn btn-primary btn-md" onClick={() => setModal(null)}>
                <Play size={16} />
                <span>Resume</span>
              </button>
              <button
                type="button"
                className="btn mode-cta-mint btn-md"
                onClick={() => {
                  setModal(null);
                  nav('/modes');
                }}
              >
                <Compass size={16} />
                <span>Choose Game Mode</span>
              </button>
              <button type="button" className="btn btn-soft btn-md" onClick={() => setModal('settings')}>
                <Settings size={16} />
                <span>Settings</span>
              </button>
              <button
                type="button"
                className="btn btn-danger btn-md"
                onClick={() => {
                  setModal(null);
                  nav('/');
                }}
              >
                <Home size={16} />
                <span>Return to Homepage</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Title Settings & Import Modal */}
      {modal === 'settings' && (
        <div className="panel-backdrop" style={{ position: 'fixed' }} onPointerDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <section className="panel" style={{ maxWidth: 420 }} role="dialog" aria-modal="true" aria-label="Settings">
            <header className="panel-header">
              <div className="panel-title">
                <span className="panel-icon">
                  <Settings size={20} />
                </span>
                <div>
                  <h2>Title Settings</h2>
                  <p>Audio preferences &amp; local save import</p>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close settings" onClick={() => setModal(null)}>
                <X size={20} />
              </button>
            </header>
            <div className="panel-body" style={{ display: 'grid', gap: 12 }}>
              <button
                type="button"
                className="btn btn-soft btn-md"
                onClick={() => {
                  audio.unlock();
                  setMuted(audio.toggleMute());
                }}
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                <span>{muted ? 'Unmute Sound Effects & Music' : 'Mute Sound Effects & Music'}</span>
              </button>
              <button type="button" className="btn btn-soft btn-md" onClick={() => file.current?.click()}>
                <Upload size={16} />
                <span>Import Save File (.json)</span>
              </button>
              <button type="button" className="btn btn-soft btn-md" onClick={() => setModal('sanctuaries')}>
                <Heart size={16} />
                <span>Manage Cozy Sanctuaries ({sanctuaries.length})</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Collection Modal */}
      {modal === 'collection' && (
        <div className="panel-backdrop" style={{ position: 'fixed' }} onPointerDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <section className="panel" role="dialog" aria-modal="true" aria-label="Sanctuary Collection">
            <header className="panel-header">
              <div className="panel-title">
                <span className="panel-icon">
                  <Award size={20} />
                </span>
                <div>
                  <h2>Oddlings Collection</h2>
                  <p>
                    {savedCreatures.length} befriended · {discoveredSpecies} unique species across saved worlds
                  </p>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close collection" onClick={() => setModal(null)}>
                <X size={20} />
              </button>
            </header>
            <div className="panel-body">
              {savedCreatures.length === 0 ? (
                <div className="empty">
                  <p>No Oddlings hatched yet! Choose Story Adventure or Cozy Life to meet your first companion.</p>
                </div>
              ) : (
                <div className="creature-grid">
                  {savedCreatures.map((c) => (
                    <div key={`${c.slotLabel}-${c.id}`} className="creature-card">
                      <div className="creature-card-art" style={{ background: `${c.genome.mainColor}33` }}>
                        <CreatureAvatar genome={c.genome} size={74} />
                      </div>
                      <h3>{c.name || 'Unnamed'}</h3>
                      <p>
                        {c.species} · Gen {c.generation}
                      </p>
                      <span className="chip chip-cloud">{c.slotLabel}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Credits Modal */}
      {modal === 'credits' && (
        <div className="panel-backdrop" style={{ position: 'fixed' }} onPointerDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <section className="panel" role="dialog" aria-modal="true" aria-label="Credits">
            <header className="panel-header">
              <div className="panel-title">
                <span className="panel-icon">
                  <Info size={20} />
                </span>
                <div>
                  <h2>Credits &amp; Attributions</h2>
                  <p>Oddlings — Whispering Meadow 3D Sanctuary</p>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close credits" onClick={() => setModal(null)}>
                <X size={20} />
              </button>
            </header>
            <div className="panel-body credits-list">
              <div className="credit-item">
                <b>Enchanted Wilds Free Forest</b>
                <p>Textured canopy trees, mossy boulders, stepping stones, toadstools, ferns, grass crowns, and fallen logs integrated across Whispering Meadow.</p>
              </div>
              <div className="credit-item">
                <b>Kenney Nature Kit (CC0 1.0)</b>
                <p>Low-poly trees, botanical accents, stepping logs, and shoreline props.</p>
              </div>
              <div className="credit-item">
                <b>Shuriken Studio Sky Islands</b>
                <p>Distant floating sanctuary islands and horizon sky silhouettes.</p>
              </div>
              <div className="credit-item">
                <b>Original Procedural World, Genetics &amp; Audio</b>
                <p>Built with Three.js, React Three Fiber, and a synthesized Web Audio acoustic soundscape — 100% offline-capable.</p>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
