import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHAPTERS, getChapter } from '../../data/chapters';
import { SHOWCASE_MEDIA } from '../../data/showcaseOddlings';
import { SanctuariesModal } from '../../components/cozy/SanctuariesModal';
import { continueGame, newGame } from '../../game/core/GameManager';
import { audio } from '../../services/audioService';
import { saveService } from '../../services/saveService';
import { ArrowLeft, BookOpen, Sparkles, Sprout, X } from 'lucide-react';

const STORY_TAGS = [
  'Story-driven exploration',
  'Chapter progression',
  'Scripted discoveries',
  'Wild materials',
  'Genetics and breeding',
  'New biomes',
];

const COZY_TAGS = [
  'Pet and care',
  'Habitat decorating',
  'Creature relationships',
  'Egg hatching',
  'Breeding and genetics',
  'Relaxed exploration',
];

export function ModesScreen() {
  const nav = useNavigate();
  const [modal, setModal] = useState<'story' | 'cozy' | null>(null);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const existingStory = useMemo(() => saveService.load('story'), []);

  useEffect(() => {
    document.body.dataset.state = 'title';
  }, []);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setModal(null);
        setConfirmOverwrite(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal]);

  const storyStats = useMemo(() => {
    if (!existingStory) return null;
    const chIdx = Math.max(0, CHAPTERS.findIndex((c) => c.id === existingStory.story.chapterId));
    const ch = getChapter(existingStory.story.chapterId);
    const pct = Math.min(99, Math.max(8, Math.round(((chIdx + 0.45) / CHAPTERS.length) * 100)));
    const firstObj = ch.objectives[0]?.label ?? 'Explore Whispering Meadow';
    return {
      badge: ch.subtitle,
      pct,
      title: ch.title,
      objective: firstObj,
    };
  }, [existingStory]);

  const launchStory = (asContinue: boolean) => {
    audio.unlock();
    if (asContinue && continueGame('story')) {
      nav('/play');
      return;
    }
    newGame();
    nav('/play');
  };

  return (
    <div className="modes-page">
      {/* Contextual Header */}
      <header className="modes-header">
        <div className="modes-header-shell">
          <button type="button" className="btn btn-soft btn-sm" onClick={() => nav('/title')}>
            <ArrowLeft size={16} />
            <span>Main Menu</span>
          </button>
          <h1>Choose Your Adventure</h1>
          <span className="chip chip-cloud modes-header-badge" style={{ background: 'var(--pale-cream)', color: 'var(--charcoal)' }}>
            Two Playable Modes
          </span>
        </div>
      </header>

      {/* Two Large Visual Mode Cards */}
      <main className="modes-main">
        <div className="modes-container">
          <div className="modes-heading">
            <h2>Two ways to explore. One world full of little wonders.</h2>
          </div>

          <div className="modes-grid">
            {/* CARD A — STORY ADVENTURE */}
            <article className="mode-select-card">
              <div className="mode-select-media">
                <img
                  src={SHOWCASE_MEDIA.eggNest}
                  alt="Story Adventure — glowing egg in magical meadow"
                  referrerPolicy="no-referrer"
                />
                <span className="chip chip-lavender mode-select-pill">Narrative Mode</span>
              </div>
              <div className="mode-select-body">
                <div>
                  <h3>Story Adventure</h3>
                  <p>
                    Follow the first Oddling, uncover hidden eggs, discover new companions and explore a world full of
                    mysteries.
                  </p>
                </div>

                <div className="mode-feature-tags">
                  {STORY_TAGS.map((tag) => (
                    <span key={tag} className="mode-feature-tag">
                      {tag}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  data-start="true"
                  className="btn btn-primary btn-lg"
                  style={{ marginTop: 'auto', width: '100%' }}
                  onClick={() => {
                    if (!existingStory) launchStory(false);
                    else {
                      setConfirmOverwrite(false);
                      setModal('story');
                    }
                  }}
                >
                  <Sparkles size={17} />
                  <span>Begin Your Adventure</span>
                </button>
              </div>
            </article>

            {/* CARD B — COZY LIFE */}
            <article className="mode-select-card">
              <div className="mode-select-media">
                <img
                  src={SHOWCASE_MEDIA.cozySanctuary}
                  alt="Cozy Life — decorated sanctuary with Oddlings"
                  referrerPolicy="no-referrer"
                />
                <span className="chip chip-mint mode-select-pill">Sandbox Sanctuary</span>
              </div>
              <div className="mode-select-body">
                <div>
                  <h3>Cozy Life</h3>
                  <p>
                    Create your own little sanctuary. Raise creatures, make friends, decorate your habitat and enjoy
                    life at your own pace.
                  </p>
                </div>

                <div className="mode-feature-tags">
                  {COZY_TAGS.map((tag) => (
                    <span key={tag} className="mode-feature-tag">
                      {tag}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn mode-cta-mint btn-lg"
                  style={{ marginTop: 'auto', width: '100%' }}
                  onClick={() => setModal('cozy')}
                >
                  <Sprout size={17} />
                  <span>Enter Cozy Life</span>
                </button>
              </div>
            </article>
          </div>
        </div>
      </main>

      {/* Story Adventure Save Modal */}
      {modal === 'story' && storyStats && (
        <div
          className="panel-backdrop"
          style={{ position: 'fixed' }}
          onPointerDown={(e) => e.target === e.currentTarget && setModal(null)}
        >
          <section className="panel" style={{ maxWidth: 440 }} role="dialog" aria-modal="true" aria-label="Story Adventure Saves">
            <header className="panel-header">
              <div className="panel-title">
                <span className="panel-icon">
                  <BookOpen size={20} />
                </span>
                <div>
                  <h2>Story Adventure Saves</h2>
                  <p>Your Cozy Life sanctuaries remain independent</p>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setModal(null)}>
                <X size={20} />
              </button>
            </header>
            <div className="panel-body" style={{ display: 'grid', gap: 12 }}>
              <div className="story-save-card">
                <div className="story-save-head">
                  <span className="chip chip-lavender">{storyStats.badge}</span>
                  <span className="story-save-pct">{storyStats.pct}% Complete</span>
                </div>
                <h3 style={{ fontSize: 17 }}>{storyStats.title}</h3>
                <p style={{ fontSize: 13, color: 'var(--on-surface-variant)' }}>Objective: {storyStats.objective}</p>
                <button type="button" className="btn btn-primary btn-md" style={{ marginTop: 6 }} onClick={() => launchStory(true)}>
                  Continue Story
                </button>
              </div>

              {!confirmOverwrite ? (
                <button type="button" className="btn btn-soft btn-md" onClick={() => setConfirmOverwrite(true)}>
                  Start New Story (Confirm Overwrite)
                </button>
              ) : (
                <div className="confirm card" style={{ padding: 12, boxShadow: 'none' }}>
                  <span>Replace your Story progress? Cozy Life stays untouched.</span>
                  <div className="btn-row" style={{ margin: '6px 0 0' }}>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => launchStory(false)}>
                      Start Over
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmOverwrite(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Cozy Life Sanctuaries Modal */}
      {modal === 'cozy' && <SanctuariesModal onClose={() => setModal(null)} />}
    </div>
  );
}
