import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreaturePreview } from '../../three/scenes/PreviewCanvas';
import {
  MORE_COMPANIONS,
  SHOWCASE_BIOMES,
  SHOWCASE_MEDIA,
  SHOWCASE_ODDLINGS,
  type ShowcaseBiome,
  type ShowcaseOddling,
} from '../../data/showcaseOddlings';
import { cozyLifeSaveService } from '../../services/cozyLifeSaveService';
import { saveService } from '../../services/saveService';
import { continueGame, newCozyGame, newGame } from '../../game/core/GameManager';
import {
  ArrowDown,
  Award,
  Bolt,
  Cloud,
  Compass,
  Egg,
  Flame,
  Landmark,
  Menu,
  PawPrint,
  Play,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';

type DetailPopup =
  | { kind: 'oddling'; oddling: ShowcaseOddling }
  | { kind: 'biome'; biome: ShowcaseBiome }
  | { kind: 'companion'; name: string; desc: string }
  | null;

export function HomeScreen() {
  const nav = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<'home' | 'world' | 'oddlings' | 'story'>('home');
  const [popup, setPopup] = useState<DetailPopup>(null);
  const autostartRan = useRef(false);

  useEffect(() => {
    document.body.dataset.state = 'home';
  }, []);

  // Preserve ?autostart=1 direct gameplay entry for verification and quick-launch links
  useEffect(() => {
    if (autostartRan.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      autostartRan.current = true;
      const modeParam = params.get('mode') === 'cozy' ? 'cozy' : 'story';
      if (modeParam === 'cozy') {
        const list = cozyLifeSaveService.listSanctuaries();
        if (list[0]) continueGame('cozy', list[0].id);
        else newCozyGame('first_egg');
      } else {
        const story = saveService.load('story');
        if (story) continueGame('story');
        else newGame();
      }
      nav('/play', { replace: true });
    }
  }, [nav]);

  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') setPopup(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [popup]);

  const scrollToSection = (id: 'home' | 'world' | 'oddlings' | 'story' | 'moments') => {
    setMobileMenuOpen(false);
    if (id !== 'moments') setActiveNav(id);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="home-page">
      {/* Sticky Floating Navigation Bar */}
      <header className="home-header">
        <div className="home-nav-shell">
          <a
            href="#home"
            className="home-brand"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
          >
            <span className="home-brand-mark" aria-hidden="true">
              <Sprout size={18} />
            </span>
            <span className="home-brand-text">ODDLINGS</span>
          </a>

          <nav aria-label="Website navigation" className="home-nav-links">
            <a
              href="#home"
              className={`home-nav-link ${activeNav === 'home' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('home');
              }}
            >
              Home
            </a>
            <a
              href="#world"
              className={`home-nav-link ${activeNav === 'world' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('world');
              }}
            >
              The World
            </a>
            <a
              href="#oddlings"
              className={`home-nav-link ${activeNav === 'oddlings' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('oddlings');
              }}
            >
              Meet the Oddlings
            </a>
            <a
              href="#story"
              className={`home-nav-link ${activeNav === 'story' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('story');
              }}
            >
              Our Story
            </a>
          </nav>

          <div className="home-nav-right">
            <a
              href="#moments"
              className="home-community-link"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('moments');
              }}
            >
              Community
            </a>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => nav('/title')}>
              <Play size={15} />
              <span>Play Now</span>
            </button>
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              className="icon-btn home-mobile-menu-btn"
              onClick={() => setMobileMenuOpen((o) => !o)}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="home-mobile-drawer" aria-label="Mobile navigation">
            <a href="#home" onClick={(e) => { e.preventDefault(); scrollToSection('home'); }}>Home</a>
            <a href="#story" onClick={(e) => { e.preventDefault(); scrollToSection('story'); }}>Our Story</a>
            <a href="#oddlings" onClick={(e) => { e.preventDefault(); scrollToSection('oddlings'); }}>Meet the Oddlings</a>
            <a href="#world" onClick={(e) => { e.preventDefault(); scrollToSection('world'); }}>The World</a>
            <a href="#moments" onClick={(e) => { e.preventDefault(); scrollToSection('moments'); }}>Moments</a>
          </nav>
        )}
      </header>

      {/* Hero Section — Enter the World */}
      <section id="home" className="home-hero-section">
        <div className="home-hero-frame">
          <img
            src={SHOWCASE_MEDIA.heroMeadow}
            alt="The Whispering Meadow — floating grassy island with ancient tree, pond, waterfalls, and Oddlings"
            className="home-hero-img"
            referrerPolicy="no-referrer"
          />

          <div className="home-hero-card">
            <span className="chip chip-mint" style={{ alignSelf: 'flex-start' }}>
              AN ORIGINAL CREATURE ADVENTURE
            </span>
            <h1>Every egg holds a new beginning.</h1>
            <p>
              Discover a little world filled with extraordinary creatures. Explore magical places, uncover mysterious
              eggs, and create a family of Oddlings unlike any other.
            </p>
            <div className="home-hero-actions">
              <button type="button" className="btn btn-primary btn-md" onClick={() => nav('/modes')}>
                <Sparkles size={16} />
                <span>Begin Your Adventure</span>
              </button>
              <a
                href="#oddlings"
                className="btn btn-secondary btn-md"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('oddlings');
                }}
              >
                <span>Meet the Oddlings</span>
              </a>
            </div>
          </div>

          <a
            href="#story"
            className="home-scroll-cue"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('story');
            }}
          >
            <ArrowDown size={15} />
            <span>SCROLL TO EXPLORE</span>
          </a>
        </div>
      </section>

      {/* Section — How the Adventure Begins */}
      <section id="story" className="home-band home-band-cream">
        <div className="home-container">
          <div className="home-section-head centered">
            <span className="chip chip-lavender">Our Story</span>
            <h2>It all begins with one little egg.</h2>
          </div>

          <div className="home-story-grid">
            <div className="home-story-media">
              <img
                src={SHOWCASE_MEDIA.eggNest}
                alt="A mysterious glowing egg resting in a mossy wildflower nest"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="home-story-steps">
              <article className="home-step-card">
                <span className="home-step-num mint">1</span>
                <div>
                  <h3>Stage 1 — The First Awakening</h3>
                  <p>An unexpected little life is about to begin in a quiet, sunlit meadow.</p>
                </div>
              </article>

              <article className="home-step-card">
                <span className="home-step-num peach">2</span>
                <div>
                  <h3>Stage 2 — A New Friend</h3>
                  <p>Your first Oddling discovers another hidden egg and meets a lifelong companion.</p>
                </div>
              </article>

              <article className="home-step-card">
                <span className="home-step-num butter">3</span>
                <div>
                  <h3>Stage 3 — A Growing Family</h3>
                  <p>Create, raise and discover creatures of your own as traits pass to a new generation.</p>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* Section — Meet the Oddlings */}
      <section id="oddlings" className="home-band">
        <div className="home-container">
          <div className="home-section-split">
            <div className="home-section-head">
              <h2>Small creatures. Big personalities.</h2>
              <p>
                No two Oddlings are quite alike. Each one has its own appearance, personality and little way of
                exploring the world.
              </p>
            </div>
            <a
              href="#world"
              className="btn btn-primary btn-md"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('world');
              }}
            >
              <Compass size={16} />
              <span>Discover Their World</span>
            </a>
          </div>

          <div className="home-oddling-grid">
            {SHOWCASE_ODDLINGS.map((oddling) => (
              <button
                key={oddling.id}
                type="button"
                className="home-oddling-card"
                onClick={() => setPopup({ kind: 'oddling', oddling })}
              >
                <div className="home-oddling-art" style={{ background: oddling.cardTint }}>
                  <img
                    src={oddling.artwork}
                    alt={`${oddling.name} — ${oddling.shortDesc}`}
                    className="home-oddling-artwork"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="home-oddling-head">
                  <span>{oddling.name}</span>
                  <span
                    className="home-oddling-dot"
                    style={{ background: oddling.dotColor, borderColor: oddling.dotBorder }}
                    aria-hidden="true"
                  />
                </div>
                <p>{oddling.shortDesc}</p>
              </button>
            ))}
          </div>

          <div className="home-more-companions">
            <div>
              <h3>More Companions</h3>
              <p>Discover nocturnal, aquatic, crystal, and floral variations in the wild.</p>
            </div>
            <div className="chip-row">
              {MORE_COMPANIONS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`chip ${c.chipClass}`}
                  style={{ border: 0 }}
                  onClick={() => setPopup({ kind: 'companion', name: c.name, desc: c.desc })}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section — Explore the World */}
      <section id="world" className="home-band home-band-cream">
        <div className="home-container">
          <div className="home-section-head">
            <h2>One little world. Endless discoveries.</h2>
            <p>
              Explore lush launch biomes today, with skyward islands and ancient sanctuaries arriving in future updates.
            </p>
          </div>

          <div className="home-biome-grid">
            {SHOWCASE_BIOMES.map((biome) => (
              <button
                key={biome.id}
                type="button"
                className="home-biome-card"
                onClick={() => setPopup({ kind: 'biome', biome })}
              >
                <img src={biome.image} alt={biome.name} referrerPolicy="no-referrer" />
                <div className="home-biome-body">
                  <span className={`chip ${biome.badgeClass}`}>{biome.badge}</span>
                  <h3>{biome.name}</h3>
                  <p>{biome.shortDesc}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="home-future-grid">
            <div className="home-future-card">
              <div>
                <span className="chip chip-lavender">Coming Soon</span>
                <h3>Cloud Gardens</h3>
                <p>A future floating environment with small sky islands and unusual flora.</p>
              </div>
              <Cloud size={34} className="home-future-icon" aria-hidden="true" />
            </div>

            <div className="home-future-card">
              <div>
                <span className="chip chip-butter">Coming Soon</span>
                <h3>The Forgotten Sanctuary</h3>
                <p>An ancient location with forgotten nests and secrets of earlier generations.</p>
              </div>
              <Landmark size={34} className="home-future-icon" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* Section — Discover, Raise and Create */}
      <section className="home-band">
        <div className="home-container">
          <div className="home-section-head centered">
            <h2>More than collecting creatures. It&apos;s about the life you create.</h2>
          </div>

          <div className="home-pillars-grid">
            <article className="home-pillar-card">
              <img src={SHOWCASE_MEDIA.mushroomGrove} alt="Egg beneath giant mushroom" referrerPolicy="no-referrer" />
              <div>
                <span className="chip chip-mint">Discover</span>
                <h3>Find hidden eggs</h3>
                <p>Explore the world and uncover mysterious eggs tucked beneath giant mushrooms.</p>
              </div>
            </article>

            <article className="home-pillar-card">
              <img src={SHOWCASE_MEDIA.cozySanctuary} alt="Two creatures playing near pond" referrerPolicy="no-referrer" />
              <div>
                <span className="chip chip-peach">Raise</span>
                <h3>Watch them grow</h3>
                <p>Care for your Oddlings, understand their personalities, and see friendships bloom.</p>
              </div>
            </article>

            <article className="home-pillar-card">
              <img src={SHOWCASE_MEDIA.crystalHollow} alt="Wild fantasy crystal resources" referrerPolicy="no-referrer" />
              <div>
                <span className="chip chip-sky">Collect</span>
                <h3>Gather wild materials</h3>
                <p>Forage Moonpetals, crystals, seeds, and unusual wild materials across biomes.</p>
              </div>
            </article>

            <article className="home-pillar-card">
              <img src={SHOWCASE_MEDIA.offspringNest} alt="Custom offspring" referrerPolicy="no-referrer" />
              <div>
                <span className="chip chip-lavender">Create</span>
                <h3>Shape new generations</h3>
                <p>Combine two parent creatures and special materials to influence new traits.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Section — Hatching & Next Generation */}
      <section className="home-band home-band-cream">
        <div className="home-container">
          <div className="home-section-head centered">
            <h2>Every hatching is a little surprise.</h2>
            <p>
              Some Oddlings are discovered in the wild. Others are born from the creatures you bring together. Each new
              arrival adds another little story to your world.
            </p>
          </div>

          <div className="home-hatch-grid">
            <div className="home-hatch-step">
              <span className="home-hatch-icon" style={{ background: 'var(--pale-cream)', color: 'var(--primary)' }}>
                <Egg size={18} />
              </span>
              <span>1. Quiet Nest</span>
            </div>
            <div className="home-hatch-step">
              <span className="home-hatch-icon" style={{ background: 'var(--butter)', color: 'var(--on-butter)' }}>
                <Flame size={18} />
              </span>
              <span>2. Soft Glow</span>
            </div>
            <div className="home-hatch-step">
              <span className="home-hatch-icon" style={{ background: 'var(--peach)', color: 'var(--on-peach)' }}>
                <Bolt size={18} />
              </span>
              <span>3. Tiny Cracks</span>
            </div>
            <div className="home-hatch-step">
              <span className="home-hatch-icon" style={{ background: 'var(--lavender)', color: 'var(--on-lavender)' }}>
                <Sparkles size={18} />
              </span>
              <span>4. Warm Light</span>
            </div>
            <div className="home-hatch-step final">
              <span className="home-hatch-icon" style={{ background: 'var(--warm-white)', color: 'var(--primary)' }}>
                <PawPrint size={18} />
              </span>
              <span>5. New Friend!</span>
            </div>
          </div>

          <div className="home-breeding-banner">
            <div>
              <h3>Two little lives. A whole new possibility.</h3>
              <p>Choose Parents → Gather Materials → Create an Egg → Discover Your Offspring</p>
            </div>
            <div className="chip-row">
              <span className="chip chip-lavender">Moonpetal</span>
              <span className="chip chip-mint">Wildseed</span>
              <span className="chip chip-sky">Crystal Shard</span>
              <span className="chip chip-butter">Sunstone</span>
              <span className="chip chip-peach">Cloud Bloom</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section — Moments & Final CTA */}
      <section id="moments" className="home-band">
        <div className="home-container">
          <div className="home-section-head centered">
            <h2>Moments from a little world.</h2>
          </div>

          <div className="home-moments-grid">
            <img src={SHOWCASE_MEDIA.eggNest} alt="First egg resting in nest" referrerPolicy="no-referrer" />
            <img src={SHOWCASE_MEDIA.cozySanctuary} alt="Oddlings exploring the sanctuary" referrerPolicy="no-referrer" />
            <img src={SHOWCASE_MEDIA.mushroomGrove} alt="The Mushroom Grove" referrerPolicy="no-referrer" />
            <img src={SHOWCASE_MEDIA.offspringNest} alt="New offspring reveal" referrerPolicy="no-referrer" />
          </div>

          <div className="home-final-cta">
            <h2>Your first little adventure awaits.</h2>
            <p>Follow the first tiny footsteps. Discover new lives. Create a world that grows with every discovery.</p>
            <div className="home-hero-actions" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary btn-md" onClick={() => nav('/modes')}>
                <Sparkles size={16} />
                <span>Begin Your Adventure</span>
              </button>
              <a
                href="#oddlings"
                className="btn btn-soft btn-md"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('oddlings');
                }}
              >
                <span>Meet the Oddlings</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="home-footer-inner">
          <div className="home-footer-brand">
            <strong>ODDLINGS</strong>
            <span>A tiny beginning. An extraordinary world.</span>
          </div>
          <div className="home-footer-links">
            <a href="#home" onClick={(e) => { e.preventDefault(); scrollToSection('home'); }}>Home</a>
            <a href="#world" onClick={(e) => { e.preventDefault(); scrollToSection('world'); }}>Explore the World</a>
            <a href="#oddlings" onClick={(e) => { e.preventDefault(); scrollToSection('oddlings'); }}>Meet the Creatures</a>
            <a href="#story" onClick={(e) => { e.preventDefault(); scrollToSection('story'); }}>Story</a>
            <button type="button" onClick={() => nav('/title')}>Main Menu</button>
            <button type="button" onClick={() => nav('/modes')}>Choose Mode</button>
          </div>
        </div>
      </footer>

      {/* Interactive Character / Biome Detail Popup */}
      {popup && (
        <div className="panel-backdrop" style={{ position: 'fixed' }} onPointerDown={(e) => e.target === e.currentTarget && setPopup(null)}>
          <section className="panel" style={{ maxWidth: 460 }} role="dialog" aria-modal="true" aria-label="World detail">
            <header className="panel-header">
              <div className="panel-title">
                <span className="panel-icon">
                  <Award size={20} />
                </span>
                <div>
                  <h2>
                    {popup.kind === 'oddling'
                      ? popup.oddling.name
                      : popup.kind === 'biome'
                        ? popup.biome.name
                        : popup.name}
                  </h2>
                  <p>
                    {popup.kind === 'oddling'
                      ? 'Featured Oddling'
                      : popup.kind === 'biome'
                        ? popup.biome.badge
                        : 'Wild Companion'}
                  </p>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close popup" onClick={() => setPopup(null)}>
                <X size={20} />
              </button>
            </header>
            <div className="panel-body" style={{ display: 'grid', gap: 14 }}>
              {popup.kind === 'oddling' && (
                <>
                  <div className="preview-canvas">
                    <CreaturePreview genome={popup.oddling.genome} height={210} />
                  </div>
                  <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--on-surface-variant)' }}>{popup.oddling.lore}</p>
                </>
              )}
              {popup.kind === 'biome' && (
                <>
                  <img
                    src={popup.biome.image}
                    alt={popup.biome.name}
                    style={{ width: '100%', height: 200, objectFit: 'cover', borderRadius: 16, border: '1px solid var(--outline-variant)' }}
                    referrerPolicy="no-referrer"
                  />
                  <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--on-surface-variant)' }}>{popup.biome.detailDesc}</p>
                </>
              )}
              {popup.kind === 'companion' && (
                <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--on-surface-variant)' }}>{popup.desc}</p>
              )}
              <button
                type="button"
                className="btn btn-primary btn-md"
                onClick={() => {
                  setPopup(null);
                  nav('/modes');
                }}
              >
                <Sparkles size={16} />
                <span>Play Now in Oddlings</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
