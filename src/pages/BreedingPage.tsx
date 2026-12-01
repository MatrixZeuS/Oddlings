import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MaterialIcon } from '../components/common/MaterialIcon';
import { CreaturePreviewCanvas } from '../components/creatures/CreaturePreviewCanvas';
import { CreatureThumbnail } from '../components/creatures/CreatureThumbnail';
import { TaskHeader } from '../components/navigation/TaskHeader';
import { useGame } from '../context/GameContext';
import { BODY_TYPE_MAP } from '../data/bodyTypes';
import { PERSONALITY_MAP } from '../data/personalities';
import { BreedingResult, checkBreedingCompatibility } from '../game/genetics/geneticsEngine';
import { generateOddlingName } from '../utils/random';

export const BreedingPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, performBreeding, setSelectedCreatureId, requestFocusCreature } = useGame();

  const adults = useMemo(
    () => state.creatures.filter((c) => c.growthStage === 'adult'),
    [state.creatures],
  );

  const [parentAId, setParentAId] = useState<string>(() => adults[0]?.id ?? '');
  const [parentBId, setParentBId] = useState<string>(() => adults[1]?.id ?? '');
  const [changingSlot, setChangingSlot] = useState<'A' | 'B' | null>(null);
  const [offspringName, setOffspringName] = useState<string>(() => generateOddlingName());
  const [result, setResult] = useState<BreedingResult | null>(null);

  const parentA = state.creatures.find((c) => c.id === parentAId);
  const parentB = state.creatures.find((c) => c.id === parentBId);
  const compatibility = checkBreedingCompatibility(parentA, parentB);

  const handleBreed = () => {
    if (!compatibility.compatible) return;
    const res = performBreeding(parentAId, parentBId, offspringName);
    if (res) {
      setResult(res);
      setOffspringName(generateOddlingName());
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface pb-28 lg:pb-6">
      <TaskHeader
        title="Breeding & Evolution"
        icon="genetics"
        iconBadgeClass="bg-soft-coral text-on-soft-coral"
        backTo="/collection"
        rightSlot={
          <span className="rounded-full bg-lavender text-on-lavender px-4 py-1.5 font-label font-bold text-[12px]">
            Nursery Nest Ready
          </span>
        }
      />

      {/* Main 3-Column Breeding Stage */}
      <main className="flex-1 px-4 sm:px-6 flex flex-col justify-center pt-2">
        <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
          {/* Mobile Side-by-Side Parent Cards (< lg) + Desktop Parent A & B (lg) */}
          <section
            aria-label="Parent A"
            className="lg:col-span-4 rounded-2xl bg-surface-container-lowest border border-outline-variant p-4 sm:p-6 shadow-sm flex flex-col gap-3 sm:gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-mint text-on-mint px-3 py-1 font-label font-bold text-[12px]">
                Parent A
              </span>
              <button
                type="button"
                onClick={() => setChangingSlot((s) => (s === 'A' ? null : 'A'))}
                className="inline-flex items-center gap-1 rounded-full bg-surface-container-low hover:bg-surface-container px-3 py-1 font-label font-bold text-[11px] text-on-surface cursor-pointer"
              >
                <MaterialIcon name="swap_horiz" className="text-[14px]" />
                <span>Change</span>
              </button>
            </div>

            {changingSlot === 'A' && (
              <div>
                <label htmlFor="parent-a-select" className="sr-only">
                  Select Parent A
                </label>
                <select
                  id="parent-a-select"
                  value={parentAId}
                  onChange={(e) => {
                    setParentAId(e.target.value);
                    setChangingSlot(null);
                  }}
                  className="w-full rounded-full bg-surface-container-low border border-outline-variant px-3.5 py-2 font-label font-bold text-[12px] text-on-surface"
                >
                  <option value="">Choose Parent A...</option>
                  {state.creatures.map((c) => (
                    <option key={c.id} value={c.id} disabled={c.growthStage !== 'adult'}>
                      {c.name} ({BODY_TYPE_MAP[c.traits.bodyType].name} · {c.growthStage})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {parentA ? (
              <>
                <div className="rounded-xl bg-surface-container-low p-4 flex flex-col items-center justify-center">
                  <CreatureThumbnail
                    traits={parentA.traits}
                    size={168}
                    className="w-36 h-36 sm:w-44 sm:h-44"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-headline font-bold text-[18px] sm:text-[20px] text-on-surface">
                      {parentA.name}
                    </h2>
                    <p className="font-body text-[12px] text-on-surface-variant">
                      {BODY_TYPE_MAP[parentA.traits.bodyType].name} • Lv.{' '}
                      {Math.max(1, Math.floor(parentA.ageSeconds / 90) + 1)}
                    </p>
                  </div>
                  <span className="rounded-full bg-lavender text-on-lavender px-3 py-1 font-label font-bold text-[11px]">
                    {PERSONALITY_MAP[parentA.personality].name}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-auto pt-2 border-t border-outline-variant">
                  <span className="rounded-full bg-surface-container-low px-3 py-1 font-label font-bold text-[11px] text-on-surface capitalize">
                    {parentA.traits.earHornStyle.replace(/_/g, ' ')}
                  </span>
                  <span className="rounded-full bg-surface-container-low px-3 py-1 font-label font-bold text-[11px] text-on-surface capitalize">
                    {parentA.traits.tailStyle.replace(/_/g, ' ')} Tail
                  </span>
                  <span className="rounded-full bg-mint text-on-mint px-3 py-1 font-label font-bold text-[11px] capitalize">
                    {parentA.traits.patternStyle} Coat
                  </span>
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-surface-container-low p-6 text-center text-[13px] font-body text-on-surface-variant">
                Select an Adult Oddling as Parent A
              </div>
            )}
          </section>

          {/* Center Trait Resonance & CTA (4 cols) */}
          <section
            aria-label="Inherited traits preview"
            className="lg:col-span-4 lg:order-2 order-3 rounded-2xl bg-surface-container-low border border-outline-variant p-4 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-3.5">
              <div className="text-center">
                <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-soft-coral text-on-soft-coral mb-2">
                  <MaterialIcon name="auto_awesome" filled className="text-[22px]" />
                </span>
                <h2 className="font-headline font-bold text-[20px] text-on-surface">
                  Trait Resonance
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant mt-1">
                  Inherited outcomes may vary—each offspring blends traits from both parents and may reveal a rare mutation.
                </p>
              </div>

              {compatibility.compatible ? (
                <>
                  {/* Shared Characteristics */}
                  <div className="rounded-xl bg-surface-container-lowest border border-outline-variant p-3.5 flex flex-col gap-2">
                    <h3 className="font-label font-bold text-[12px] text-on-surface">
                      Shared Characteristics
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {compatibility.possibleBodyTypes.map((bt) => (
                        <span
                          key={bt}
                          className="rounded-full bg-mint text-on-mint px-2.5 py-1 font-label font-bold text-[11px] capitalize"
                        >
                          {BODY_TYPE_MAP[bt as keyof typeof BODY_TYPE_MAP]?.name ?? bt}
                        </span>
                      ))}
                      {compatibility.possiblePatterns.map((pt) => (
                        <span
                          key={pt}
                          className="rounded-full bg-peach text-on-peach px-2.5 py-1 font-label font-bold text-[11px] capitalize"
                        >
                          {pt} Coat
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Possible Inherited Features */}
                  <div className="rounded-xl bg-surface-container-lowest border border-outline-variant p-3.5 flex flex-col gap-2">
                    <h3 className="font-label font-bold text-[12px] text-on-surface">
                      Possible Inherited Features
                    </h3>
                    <div className="flex flex-col gap-1.5 text-[12px]">
                      {parentA && parentB && (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-body text-on-surface capitalize">
                              {parentA.traits.earHornStyle.replace(/_/g, ' ')} or{' '}
                              {parentB.traits.earHornStyle.replace(/_/g, ' ')}
                            </span>
                            <span className="font-label font-bold text-primary tabular-nums">
                              50% / 50%
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-body text-on-surface capitalize">
                              {parentA.traits.tailStyle.replace(/_/g, ' ')} or{' '}
                              {parentB.traits.tailStyle.replace(/_/g, ' ')} Tail
                            </span>
                            <span className="font-label font-bold text-primary tabular-nums">
                              50% / 50%
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Mutation Banner */}
                  <div className="rounded-xl bg-butter-yellow text-on-butter-yellow p-3.5 flex items-center gap-3">
                    <MaterialIcon name="flare" filled className="text-[22px] shrink-0" />
                    <div>
                      <h3 className="font-label font-bold text-[12px]">
                        Mutation Chance (~{compatibility.mutationChancePercent}%)
                      </h3>
                      <p className="font-body text-[12px]">
                        May awaken an unexpected coat pattern, ear style, or pastel blend.
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-xl bg-peach/50 border border-peach p-4 text-[13px] font-label font-bold text-on-peach">
                  {compatibility.reason}
                </div>
              )}

              {/* Offspring Name Field */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="offspring-name-input"
                  className="font-label font-bold text-[12px] text-on-surface"
                >
                  Offspring Name
                </label>
                <div className="flex gap-2">
                  <input
                    id="offspring-name-input"
                    type="text"
                    value={offspringName}
                    onChange={(e) => setOffspringName(e.target.value)}
                    maxLength={24}
                    className="flex-1 rounded-full bg-surface-container-lowest border border-outline-variant px-4 py-2 font-body text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setOffspringName(generateOddlingName())}
                    aria-label="Suggest offspring name"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-mint text-on-mint hover:opacity-90 cursor-pointer shrink-0"
                  >
                    <MaterialIcon name="auto_fix_high" className="text-[18px]" />
                  </button>
                </div>
              </div>
            </div>

            {/* Desktop Primary CTA */}
            <button
              type="button"
              disabled={!compatibility.compatible}
              onClick={handleBreed}
              className="hidden lg:inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary text-on-primary py-3.5 px-6 font-label font-bold text-[14px] shadow-sm hover:opacity-95 active:scale-95 disabled:opacity-45 transition-all cursor-pointer"
            >
              <MaterialIcon name="auto_awesome" className="text-[18px]" />
              <span>Discover Offspring</span>
            </button>
          </section>

          {/* Parent B Panel (4 cols) */}
          <section
            aria-label="Parent B"
            className="lg:col-span-4 lg:order-3 order-2 rounded-2xl bg-surface-container-lowest border border-outline-variant p-4 sm:p-6 shadow-sm flex flex-col gap-3 sm:gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-sky-blue text-on-sky-blue px-3 py-1 font-label font-bold text-[12px]">
                Parent B
              </span>
              <button
                type="button"
                onClick={() => setChangingSlot((s) => (s === 'B' ? null : 'B'))}
                className="inline-flex items-center gap-1 rounded-full bg-surface-container-low hover:bg-surface-container px-3 py-1 font-label font-bold text-[11px] text-on-surface cursor-pointer"
              >
                <MaterialIcon name="swap_horiz" className="text-[14px]" />
                <span>Change</span>
              </button>
            </div>

            {changingSlot === 'B' && (
              <div>
                <label htmlFor="parent-b-select" className="sr-only">
                  Select Parent B
                </label>
                <select
                  id="parent-b-select"
                  value={parentBId}
                  onChange={(e) => {
                    setParentBId(e.target.value);
                    setChangingSlot(null);
                  }}
                  className="w-full rounded-full bg-surface-container-low border border-outline-variant px-3.5 py-2 font-label font-bold text-[12px] text-on-surface"
                >
                  <option value="">Choose Parent B...</option>
                  {state.creatures.map((c) => (
                    <option key={c.id} value={c.id} disabled={c.growthStage !== 'adult'}>
                      {c.name} ({BODY_TYPE_MAP[c.traits.bodyType].name} · {c.growthStage})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {parentB ? (
              <>
                <div className="rounded-xl bg-surface-container-low p-4 flex flex-col items-center justify-center">
                  <CreatureThumbnail
                    traits={parentB.traits}
                    size={168}
                    className="w-36 h-36 sm:w-44 sm:h-44"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-headline font-bold text-[18px] sm:text-[20px] text-on-surface">
                      {parentB.name}
                    </h2>
                    <p className="font-body text-[12px] text-on-surface-variant">
                      {BODY_TYPE_MAP[parentB.traits.bodyType].name} • Lv.{' '}
                      {Math.max(1, Math.floor(parentB.ageSeconds / 90) + 1)}
                    </p>
                  </div>
                  <span className="rounded-full bg-sky-blue text-on-sky-blue px-3 py-1 font-label font-bold text-[11px]">
                    {PERSONALITY_MAP[parentB.personality].name}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-auto pt-2 border-t border-outline-variant">
                  <span className="rounded-full bg-surface-container-low px-3 py-1 font-label font-bold text-[11px] text-on-surface capitalize">
                    {parentB.traits.earHornStyle.replace(/_/g, ' ')}
                  </span>
                  <span className="rounded-full bg-surface-container-low px-3 py-1 font-label font-bold text-[11px] text-on-surface capitalize">
                    {parentB.traits.tailStyle.replace(/_/g, ' ')} Tail
                  </span>
                  <span className="rounded-full bg-sky-blue text-on-sky-blue px-3 py-1 font-label font-bold text-[11px] capitalize">
                    {parentB.traits.patternStyle} Coat
                  </span>
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-surface-container-low p-6 text-center text-[13px] font-body text-on-surface-variant">
                Select an Adult Oddling as Parent B
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Mobile Sticky Bottom CTA */}
      <footer className="lg:hidden fixed inset-x-0 bottom-0 z-20 p-3 bg-surface-container-lowest border-t border-outline-variant">
        <button
          type="button"
          disabled={!compatibility.compatible}
          onClick={handleBreed}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary py-3.5 font-label font-bold text-[14px] shadow-sm disabled:opacity-45 cursor-pointer"
        >
          <MaterialIcon name="auto_awesome" className="text-[18px]" />
          <span>Discover Offspring</span>
        </button>
      </footer>

      {/* Offspring Celebration Modal */}
      {result && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New Offspring Discovered"
          className="fixed inset-0 z-40 bg-deep-charcoal/40 flex items-center justify-center p-4 sm:p-6"
        >
          <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant p-6 sm:p-8 shadow-lg flex flex-col items-center text-center gap-4">
            <span className="rounded-full bg-butter-yellow text-on-butter-yellow px-4 py-1 font-label font-bold text-[12px]">
              New Offspring Discovered!
            </span>

            <div className="w-56 h-56 rounded-2xl bg-surface-container-low border border-outline-variant overflow-hidden">
              <CreaturePreviewCanvas
                creatureId={result.offspring.id}
                traits={result.offspring.traits}
                growthStage="baby"
                backgroundHex="#F6F1E8"
              />
            </div>

            <div>
              <h2 className="font-headline font-extrabold text-[24px] text-on-surface">
                Meet {result.offspring.name}
              </h2>
              <p className="font-body text-[14px] text-on-surface-variant mt-1">
                A Baby {BODY_TYPE_MAP[result.offspring.traits.bodyType].name} with a{' '}
                <span className="capitalize font-bold text-on-surface">
                  {result.offspring.personality}
                </span>{' '}
                personality (Gen {result.offspring.generation}).
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-1.5">
              <span className="rounded-full bg-mint text-on-mint px-3 py-1 font-label font-bold text-[11px] capitalize">
                {result.offspring.traits.earHornStyle.replace(/_/g, ' ')}
              </span>
              <span className="rounded-full bg-sky-blue text-on-sky-blue px-3 py-1 font-label font-bold text-[11px] capitalize">
                {result.offspring.traits.patternStyle} Coat
              </span>
              {result.mutatedTraits.map((mt) => (
                <span
                  key={mt}
                  className="rounded-full bg-butter-yellow text-on-butter-yellow px-3 py-1 font-label font-bold text-[11px]"
                >
                  Mutation: {mt}
                </span>
              ))}
            </div>

            <div className="w-full flex items-center gap-2 mt-1">
              <button
                type="button"
                onClick={() => setResult(null)}
                className="flex-1 rounded-full bg-surface-container-low border border-outline-variant text-on-surface py-3 font-label font-bold text-[13px] cursor-pointer"
              >
                Keep Breeding
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCreatureId(result.offspring.id);
                  requestFocusCreature(result.offspring.id);
                  navigate('/game');
                }}
                className="flex-1 rounded-full bg-primary text-on-primary py-3 font-label font-bold text-[13px] shadow-sm cursor-pointer"
              >
                Welcome to Habitat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
