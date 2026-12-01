import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MaterialIcon } from '../components/common/MaterialIcon';
import {
  CreaturePreviewCanvas,
  CreaturePreviewHandle,
} from '../components/creatures/CreaturePreviewCanvas';
import { TaskHeader } from '../components/navigation/TaskHeader';
import { useGame } from '../context/GameContext';
import { BODY_TYPE_MAP, BODY_TYPES } from '../data/bodyTypes';
import {
  EAR_HORN_STYLES,
  EYE_COLOR_PALETTE,
  EYE_STYLES,
  MAIN_COLOR_PALETTE,
  MARKING_COLOR_PALETTE,
  PATTERN_STYLES,
  SECONDARY_COLOR_PALETTE,
  TAIL_STYLES,
  WING_FIN_STYLES,
} from '../data/creatureTraits';
import { PERSONALITIES, PERSONALITY_MAP } from '../data/personalities';
import { audioService } from '../services/audioService';
import { CreatureTraits, PersonalityType } from '../types/creature';
import { generateOddlingName, pickRandom } from '../utils/random';

const DEFAULT_TRAITS: CreatureTraits = {
  bodyType: 'puff',
  bodySize: 1.0,
  bodyProportion: 1.0,
  eyeStyle: 'expressive',
  earHornStyle: 'round_ears',
  tailStyle: 'fluffy',
  wingFinStyle: 'small_wings',
  patternStyle: 'spots',
  mainColor: MAIN_COLOR_PALETTE[0].hex,
  secondaryColor: SECONDARY_COLOR_PALETTE[0].hex,
  eyeColor: EYE_COLOR_PALETTE[0].hex,
  markingColor: MARKING_COLOR_PALETTE[0].hex,
};

type CreatorTab =
  | 'body'
  | 'eyes'
  | 'ears'
  | 'tails'
  | 'wings'
  | 'colours'
  | 'patterns'
  | 'personality';

const CREATOR_TABS: Array<{ id: CreatorTab; label: string }> = [
  { id: 'body', label: 'Body' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'ears', label: 'Ears & Horns' },
  { id: 'tails', label: 'Tails' },
  { id: 'wings', label: 'Wings & Fins' },
  { id: 'colours', label: 'Colours' },
  { id: 'patterns', label: 'Patterns' },
  { id: 'personality', label: 'Personality' },
];

export const CreatorPage: React.FC = () => {
  const navigate = useNavigate();
  const { createCreature } = useGame();
  const previewRef = useRef<CreaturePreviewHandle | null>(null);

  const [traits, setTraits] = useState<CreatureTraits>(DEFAULT_TRAITS);
  const [personality, setPersonality] = useState<PersonalityType>('curious');
  const [name, setName] = useState<string>(() => generateOddlingName());
  const [activeTab, setActiveTab] = useState<CreatorTab>('body');
  const [rotateDeg, setRotateDeg] = useState(0);
  const [zoomMode, setZoomMode] = useState<'1x' | 'zoom'>('1x');
  const [undoStack, setUndoStack] = useState<
    Array<{ traits: CreatureTraits; personality: PersonalityType }>
  >([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const commitTraits = (updater: (prev: CreatureTraits) => CreatureTraits) => {
    audioService.playClick();
    setUndoStack((s) => [...s.slice(-14), { traits, personality }]);
    setTraits(updater);
  };

  const handleRandomize = () => {
    audioService.playChirp(1.15);
    setUndoStack((s) => [...s.slice(-14), { traits, personality }]);
    setTraits({
      bodyType: pickRandom(BODY_TYPES).id,
      bodySize: Number((0.85 + Math.random() * 0.35).toFixed(2)),
      bodyProportion: Number((0.85 + Math.random() * 0.3).toFixed(2)),
      eyeStyle: pickRandom(EYE_STYLES).id,
      earHornStyle: pickRandom(EAR_HORN_STYLES).id,
      tailStyle: pickRandom(TAIL_STYLES).id,
      wingFinStyle: pickRandom(WING_FIN_STYLES).id,
      patternStyle: pickRandom(PATTERN_STYLES).id,
      mainColor: pickRandom(MAIN_COLOR_PALETTE).hex,
      secondaryColor: pickRandom(SECONDARY_COLOR_PALETTE).hex,
      eyeColor: pickRandom(EYE_COLOR_PALETTE).hex,
      markingColor: pickRandom(MARKING_COLOR_PALETTE).hex,
    });
    setPersonality(pickRandom(PERSONALITIES).id);
    setName(generateOddlingName());
    setErrorMsg(null);
    previewRef.current?.triggerJoy();
  };

  const handleReset = () => {
    audioService.playClick();
    setUndoStack((s) => [...s.slice(-14), { traits, personality }]);
    setTraits(DEFAULT_TRAITS);
    setPersonality('curious');
    setRotateDeg(0);
    setZoomMode('1x');
    setErrorMsg(null);
    previewRef.current?.resetCamera();
    previewRef.current?.setYaw(0);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    audioService.playClick();
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setTraits(prev.traits);
    setPersonality(prev.personality);
  };

  const handleCreate = (e?: React.FormEvent) => {
    e?.preventDefault();
    const res = createCreature({ name, traits, personality });
    if (!res.ok) {
      setErrorMsg(res.error || 'Please name your Oddling.');
      return;
    }
    navigate('/game');
  };

  const bodyDef = BODY_TYPE_MAP[traits.bodyType];
  const personalityDef = PERSONALITY_MAP[personality];
  const eyeLabel = EYE_STYLES.find((e) => e.id === traits.eyeStyle)?.name ?? traits.eyeStyle;
  const earLabel =
    EAR_HORN_STYLES.find((e) => e.id === traits.earHornStyle)?.name ?? traits.earHornStyle;
  const tailLabel = TAIL_STYLES.find((t) => t.id === traits.tailStyle)?.name ?? traits.tailStyle;
  const patternLabel =
    PATTERN_STYLES.find((p) => p.id === traits.patternStyle)?.name ?? traits.patternStyle;

  return (
    <div className="min-h-screen flex flex-col bg-surface pb-24 lg:pb-0">
      <TaskHeader
        title="Creature Creator"
        icon="auto_awesome"
        iconBadgeClass="bg-lavender text-on-lavender"
        backTo="/game"
        rightSlot={
          <>
            <button
              type="button"
              onClick={handleRandomize}
              aria-label="Randomize creature"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-butter-yellow text-on-butter-yellow shadow-sm cursor-pointer"
            >
              <MaterialIcon name="casino" className="text-[18px]" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-full bg-surface-container-lowest text-on-surface px-4 py-2 font-label font-bold text-[14px] border border-outline-variant hover:bg-surface-container-low active:scale-95 transition-transform cursor-pointer"
            >
              <MaterialIcon name="restart_alt" className="text-[16px]" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreate()}
              className="hidden lg:inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-6 py-2.5 font-label font-bold text-[14px] shadow-sm hover:opacity-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-transform cursor-pointer"
            >
              <MaterialIcon name="check_circle" className="text-[16px]" />
              <span>Create Oddling</span>
            </button>
          </>
        }
      />

      <main className="flex-1 px-4 sm:px-6 pb-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch pt-2">
          {/* Left Side: Live 3D Creature Preview Stage (7 cols) */}
          <section
            aria-label="Live 3D creature preview"
            className="lg:col-span-7 rounded-2xl bg-surface-container-low border border-outline-variant p-4 sm:p-6 flex flex-col justify-between min-h-[380px] lg:min-h-[680px] relative overflow-hidden"
          >
            {/* Top Preview Bar */}
            <div className="flex items-center justify-between gap-3 z-10">
              <div className="inline-flex items-center gap-2.5 rounded-full bg-surface-container-lowest border border-outline-variant px-4 py-2 shadow-sm min-w-0">
                <span
                  className="w-3 h-3 rounded-full border border-primary shrink-0"
                  style={{ backgroundColor: traits.mainColor }}
                />
                <span className="font-headline font-bold text-[16px] sm:text-[18px] text-on-surface truncate">
                  {name.trim() || 'Unnamed Oddling'}
                </span>
                <span className="rounded-full bg-lavender text-on-lavender px-2.5 py-0.5 font-label font-bold text-[12px] shrink-0">
                  {personalityDef.name}
                </span>
              </div>

              <button
                type="button"
                onClick={handleRandomize}
                className="hidden sm:inline-flex items-center gap-2 rounded-full bg-butter-yellow text-on-butter-yellow px-4 py-2 shadow-sm hover:opacity-90 active:scale-95 transition-transform font-label font-bold text-[14px] cursor-pointer shrink-0"
              >
                <MaterialIcon name="casino" className="text-[16px]" />
                <span>Randomize</span>
              </button>
            </div>

            {/* Center 3D Canvas */}
            <div className="flex-1 flex flex-col items-center justify-center py-3 relative">
              <div className="relative w-full max-w-md h-64 sm:h-80 lg:h-[380px] rounded-2xl overflow-hidden bg-surface-container-low">
                <CreaturePreviewCanvas
                  ref={previewRef}
                  traits={traits}
                  growthStage="adult"
                  backgroundHex="#F6F1E8"
                />
              </div>

              {/* Selected Traits Summary Pills */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 mt-3">
                {[bodyDef.name, eyeLabel, earLabel, tailLabel, patternLabel].map((pill) => (
                  <span
                    key={pill}
                    className="rounded-full bg-surface-container-lowest border border-outline-variant px-3 py-1 font-label font-bold text-[12px] text-on-surface"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom 3D Turntable Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-full bg-surface-container-lowest border border-outline-variant px-4 sm:px-6 py-2.5 shadow-sm z-10">
              <div className="flex items-center gap-2">
                <MaterialIcon name="360" className="text-[18px] text-primary" />
                <label
                  htmlFor="rotate-3d-slider"
                  className="font-label font-bold text-[12px] text-on-surface"
                >
                  Rotate 3D View
                </label>
              </div>

              <input
                id="rotate-3d-slider"
                type="range"
                min={-180}
                max={180}
                step={5}
                value={rotateDeg}
                onChange={(e) => {
                  const deg = Number(e.target.value);
                  setRotateDeg(deg);
                  previewRef.current?.setYaw((deg * Math.PI) / 180);
                }}
                aria-label="Rotate creature preview"
                className="w-32 sm:w-48 accent-primary cursor-pointer"
              />

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoStack.length === 0}
                  aria-label="Undo customization"
                  title="Undo"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container-low hover:bg-surface-container disabled:opacity-40 text-on-surface cursor-pointer"
                >
                  <MaterialIcon name="undo" className="text-[16px]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoomMode('1x');
                    previewRef.current?.setZoom(1);
                  }}
                  className={`rounded-full px-3 py-1 font-label font-bold text-[11px] cursor-pointer ${
                    zoomMode === '1x'
                      ? 'bg-mint text-on-mint'
                      : 'bg-surface-container-low hover:bg-surface-container text-on-surface'
                  }`}
                >
                  1x
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoomMode('zoom');
                    previewRef.current?.setZoom(1.35);
                  }}
                  className={`rounded-full px-3 py-1 font-label font-bold text-[11px] cursor-pointer ${
                    zoomMode === 'zoom'
                      ? 'bg-mint text-on-mint'
                      : 'bg-surface-container-low hover:bg-surface-container text-on-surface'
                  }`}
                >
                  Zoom
                </button>
              </div>
            </div>
          </section>

          {/* Right Side: Customization Panel (5 cols) */}
          <aside
            aria-label="Creature customization controls"
            className="lg:col-span-5 rounded-2xl bg-surface-container-lowest border border-outline-variant p-4 sm:p-6 shadow-sm flex flex-col gap-4"
          >
            {/* Name Field */}
            <form onSubmit={handleCreate} className="flex flex-col gap-1.5">
              <label
                htmlFor="oddling-name-input"
                className="font-label font-bold text-[14px] text-on-surface"
              >
                Oddling Name
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="oddling-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrorMsg(null);
                  }}
                  maxLength={24}
                  placeholder="Name your creature..."
                  className="flex-1 rounded-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-[14px] text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                />
                <button
                  type="button"
                  onClick={() => {
                    setName(generateOddlingName());
                    setErrorMsg(null);
                  }}
                  aria-label="Suggest random name"
                  title="Suggest Name"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-mint text-on-mint hover:opacity-90 active:scale-95 transition-transform cursor-pointer shrink-0"
                >
                  <MaterialIcon name="auto_fix_high" className="text-[18px]" />
                </button>
              </div>
              {errorMsg && (
                <p className="text-[12px] font-bold text-error px-2">{errorMsg}</p>
              )}
            </form>

            {/* Category Tabs */}
            <div
              role="tablist"
              aria-label="Customization categories"
              className="flex items-center lg:flex-wrap gap-1.5 overflow-x-auto pb-2 border-b border-outline-variant"
            >
              {CREATOR_TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 font-label font-bold text-[12px] transition-colors cursor-pointer ${
                      selected
                        ? 'bg-mint text-on-mint'
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Panels */}
            <div className="flex-1 flex flex-col gap-4">
              {activeTab === 'body' && (
                <>
                  <div className="flex flex-col gap-3">
                    <h2 className="font-title font-bold text-[16px] text-on-surface">
                      Body Shape
                    </h2>
                    <div className="grid grid-cols-2 gap-2.5">
                      {BODY_TYPES.map((b) => {
                        const active = traits.bodyType === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => commitTraits((t) => ({ ...t, bodyType: b.id }))}
                            className={`rounded-xl p-3.5 text-left transition-colors border cursor-pointer ${
                              active
                                ? 'bg-mint text-on-mint border-primary'
                                : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container'
                            }`}
                          >
                            <div className="font-label font-bold text-[14px]">{b.name}</div>
                            <div className="font-body text-[11px] opacity-80 mt-0.5">
                              {b.tagline}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-container-low border border-outline-variant rounded-xl p-4">
                    <div>
                      <div className="flex justify-between text-[12px] font-label font-bold mb-1.5">
                        <label htmlFor="slider-size" className="text-on-surface">
                          Body Size
                        </label>
                        <span className="tabular-nums text-on-surface-variant">
                          {Math.round(traits.bodySize * 100)}%
                        </span>
                      </div>
                      <input
                        id="slider-size"
                        type="range"
                        min={0.78}
                        max={1.25}
                        step={0.02}
                        value={traits.bodySize}
                        onChange={(e) =>
                          setTraits((t) => ({ ...t, bodySize: Number(e.target.value) }))
                        }
                        className="w-full accent-primary cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[12px] font-label font-bold mb-1.5">
                        <label htmlFor="slider-prop" className="text-on-surface">
                          Round vs Tall
                        </label>
                        <span className="tabular-nums text-on-surface-variant">
                          {traits.bodyProportion.toFixed(2)}
                        </span>
                      </div>
                      <input
                        id="slider-prop"
                        type="range"
                        min={0.82}
                        max={1.18}
                        step={0.02}
                        value={traits.bodyProportion}
                        onChange={(e) =>
                          setTraits((t) => ({ ...t, bodyProportion: Number(e.target.value) }))
                        }
                        className="w-full accent-primary cursor-pointer"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'eyes' && (
                <div className="flex flex-col gap-3">
                  <h2 className="font-title font-bold text-[16px] text-on-surface">Eye Style</h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    {EYE_STYLES.map((item) => {
                      const active = traits.eyeStyle === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => commitTraits((t) => ({ ...t, eyeStyle: item.id }))}
                          className={`rounded-xl p-3.5 text-left transition-colors border cursor-pointer ${
                            active
                              ? 'bg-mint text-on-mint border-primary'
                              : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container'
                          }`}
                        >
                          <div className="font-label font-bold text-[14px]">{item.name}</div>
                          <div className="font-body text-[11px] opacity-80 mt-0.5">
                            {item.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'ears' && (
                <div className="flex flex-col gap-3">
                  <h2 className="font-title font-bold text-[16px] text-on-surface">
                    Ears &amp; Horns
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    {EAR_HORN_STYLES.map((item) => {
                      const active = traits.earHornStyle === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => commitTraits((t) => ({ ...t, earHornStyle: item.id }))}
                          className={`rounded-xl p-3.5 text-left transition-colors border cursor-pointer ${
                            active
                              ? 'bg-mint text-on-mint border-primary'
                              : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container'
                          }`}
                        >
                          <div className="font-label font-bold text-[14px]">{item.name}</div>
                          <div className="font-body text-[11px] opacity-80 mt-0.5">
                            {item.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'tails' && (
                <div className="flex flex-col gap-3">
                  <h2 className="font-title font-bold text-[16px] text-on-surface">Tail Style</h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    {TAIL_STYLES.map((item) => {
                      const active = traits.tailStyle === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => commitTraits((t) => ({ ...t, tailStyle: item.id }))}
                          className={`rounded-xl p-3.5 text-left transition-colors border cursor-pointer ${
                            active
                              ? 'bg-mint text-on-mint border-primary'
                              : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container'
                          }`}
                        >
                          <div className="font-label font-bold text-[14px]">{item.name}</div>
                          <div className="font-body text-[11px] opacity-80 mt-0.5">
                            {item.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'wings' && (
                <div className="flex flex-col gap-3">
                  <h2 className="font-title font-bold text-[16px] text-on-surface">
                    Wings, Fins &amp; Motes
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    {WING_FIN_STYLES.map((item) => {
                      const active = traits.wingFinStyle === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => commitTraits((t) => ({ ...t, wingFinStyle: item.id }))}
                          className={`rounded-xl p-3.5 text-left transition-colors border cursor-pointer ${
                            active
                              ? 'bg-mint text-on-mint border-primary'
                              : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container'
                          }`}
                        >
                          <div className="font-label font-bold text-[14px]">{item.name}</div>
                          <div className="font-body text-[11px] opacity-80 mt-0.5">
                            {item.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'colours' && (
                <div className="flex flex-col gap-4">
                  {[
                    { label: 'Body Colour', key: 'mainColor' as const, list: MAIN_COLOR_PALETTE },
                    {
                      label: 'Secondary Colour',
                      key: 'secondaryColor' as const,
                      list: SECONDARY_COLOR_PALETTE,
                    },
                    {
                      label: 'Pattern & Markings',
                      key: 'markingColor' as const,
                      list: MARKING_COLOR_PALETTE,
                    },
                    { label: 'Eye Colour', key: 'eyeColor' as const, list: EYE_COLOR_PALETTE },
                  ].map((row) => (
                    <div key={row.key}>
                      <h2 className="font-title font-bold text-[15px] text-on-surface mb-2">
                        {row.label}
                      </h2>
                      <div className="flex flex-wrap gap-2.5">
                        {row.list.map((swatch) => {
                          const selected = traits[row.key] === swatch.hex;
                          return (
                            <button
                              key={swatch.hex}
                              type="button"
                              onClick={() =>
                                commitTraits((t) => ({ ...t, [row.key]: swatch.hex }))
                              }
                              aria-label={`${row.label}: ${swatch.name}`}
                              title={swatch.name}
                              className={`w-9 h-9 rounded-full transition-transform cursor-pointer ${
                                selected
                                  ? 'ring-2 ring-primary ring-offset-2 scale-110'
                                  : 'border border-outline-variant hover:scale-105'
                              }`}
                              style={{ backgroundColor: swatch.hex }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'patterns' && (
                <div className="flex flex-col gap-3">
                  <h2 className="font-title font-bold text-[16px] text-on-surface">
                    Coat Patterns
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    {PATTERN_STYLES.map((p) => {
                      const active = traits.patternStyle === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => commitTraits((t) => ({ ...t, patternStyle: p.id }))}
                          className={`rounded-xl p-3.5 text-left transition-colors border cursor-pointer ${
                            active
                              ? 'bg-mint text-on-mint border-primary'
                              : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container'
                          }`}
                        >
                          <div className="font-label font-bold text-[14px]">{p.name}</div>
                          <div className="font-body text-[11px] opacity-80 mt-0.5">
                            {p.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'personality' && (
                <div className="flex flex-col gap-3">
                  <h2 className="font-title font-bold text-[16px] text-on-surface">
                    Personality Trait
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {PERSONALITIES.map((p) => {
                      const active = personality === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            audioService.playClick();
                            setPersonality(p.id);
                          }}
                          className={`rounded-xl p-3.5 text-left transition-colors border cursor-pointer ${
                            active
                              ? 'bg-lavender text-on-lavender border-secondary'
                              : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label font-bold text-[14px]">{p.name}</span>
                            <span className="rounded-full bg-surface-container-lowest/90 text-on-surface px-2 py-0.5 font-label font-bold text-[10px]">
                              {p.tagline}
                            </span>
                          </div>
                          <p className="font-body text-[11px] opacity-85 mt-1 leading-snug">
                            {p.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Quick Actions inside Panel (Desktop) */}
            <div className="hidden lg:flex pt-4 border-t border-outline-variant items-center gap-2.5">
              <button
                type="button"
                onClick={handleRandomize}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-butter-yellow text-on-butter-yellow px-4 py-3 font-label font-bold text-[14px] hover:opacity-90 active:scale-95 transition-transform cursor-pointer"
              >
                <MaterialIcon name="casino" className="text-[16px]" />
                <span>Randomize</span>
              </button>
              <button
                type="button"
                onClick={() => handleCreate()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-primary text-on-primary px-4 py-3 font-label font-bold text-[14px] shadow-sm hover:opacity-95 active:scale-95 transition-transform cursor-pointer"
              >
                <MaterialIcon name="auto_awesome" className="text-[16px]" />
                <span>Create Oddling</span>
              </button>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      <footer className="lg:hidden fixed inset-x-0 bottom-0 z-30 p-3 bg-surface-container-lowest border-t border-outline-variant flex items-center gap-2">
        <button
          type="button"
          onClick={handleReset}
          className="rounded-full bg-surface-container-low border border-outline-variant text-on-surface px-4 py-3 font-label font-bold text-[13px] cursor-pointer"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={() => handleCreate()}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary py-3 font-label font-bold text-[14px] shadow-sm cursor-pointer"
        >
          <MaterialIcon name="auto_awesome" className="text-[16px]" />
          <span>Create Oddling</span>
        </button>
      </footer>
    </div>
  );
};
