import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MaterialIcon } from '../components/common/MaterialIcon';
import { HabitatViewport } from '../components/habitat/HabitatViewport';
import { useGame } from '../context/GameContext';

export const WelcomePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { state, hasExistingSave, startGame } = useGame();

  useEffect(() => {
    document.body.dataset.state = 'title';
  }, []);

  const handleStart = async (mode: 'new' | 'continue') => {
    document.body.dataset.state = 'playing';
    await startGame(mode);
    navigate('/game');
  };

  useEffect(() => {
    if (searchParams.get('autostart') === '1') {
      void handleStart(hasExistingSave ? 'continue' : 'new');
    }
  }, [searchParams, hasExistingSave]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
        e.preventDefault();
        void handleStart(hasExistingSave ? 'continue' : 'new');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasExistingSave]);

  return (
    <main className="relative w-full h-screen overflow-hidden select-none bg-surface-container-low">
      {/* Live 3D Floating Meadow Flyover Backdrop */}
      <HabitatViewport
        mode="title"
        creatures={state.creatures}
        objects={state.habitat.objects}
        gameSpeed={1}
        weather={state.habitat.weather}
        gameTimeMinutes={state.gameTimeMinutes}
        highQuality={state.settings.graphicsQuality === 'high'}
        selectedCreatureId={null}
        focusCreatureId={null}
        resetCamToken={0}
      />

      {/* Asymmetric Title Lockup & Primary CTA over Calm Negative Space */}
      <div className="relative z-10 h-full w-full flex flex-col justify-between p-6 sm:p-10 md:p-14 pointer-events-none">
        <div />

        <div className="max-w-md pointer-events-auto bg-surface-container-lowest/95 border border-outline-variant rounded-2xl p-6 sm:p-8 shadow-lg">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-mint text-on-mint shadow-sm">
              <MaterialIcon name="potted_plant" filled className="text-[26px]" />
            </span>
            <h1 className="font-headline font-extrabold text-[36px] sm:text-[40px] leading-none tracking-tight text-on-surface">
              Oddlings
            </h1>
          </div>

          <p className="mt-3 font-headline font-bold text-[18px] sm:text-[20px] text-on-surface">
            Create little wonders. Watch them grow.
          </p>

          <p className="mt-2 font-body text-[14px] text-on-surface-variant leading-relaxed">
            Shape original 3D creatures, build their cozy meadow island, and discover rare traits as new generations hatch.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            {hasExistingSave ? (
              <>
                <button
                  type="button"
                  data-start="true"
                  onClick={() => void handleStart('continue')}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary font-label font-bold text-[15px] shadow-sm hover:opacity-95 active:scale-95 transition-transform cursor-pointer"
                >
                  <MaterialIcon name="play_arrow" filled className="text-[20px]" />
                  <span>Continue Game</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleStart('new')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface font-label font-bold text-[14px] border border-outline-variant transition-colors cursor-pointer"
                >
                  <MaterialIcon name="restart_alt" className="text-[18px]" />
                  <span>New Meadow</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={() => void handleStart('new')}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-primary text-on-primary font-label font-bold text-[15px] shadow-sm hover:opacity-95 active:scale-95 transition-transform cursor-pointer"
              >
                <MaterialIcon name="play_arrow" filled className="text-[20px]" />
                <span>Start Playing</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean borderless flat control hint */}
        <div className="text-center sm:text-left">
          <p className="font-label font-bold text-[12px] tracking-wide text-on-surface/80">
            Drag to Orbit · Scroll to Zoom · Click an Oddling to Interact · Press Enter to Start
          </p>
        </div>
      </div>
    </main>
  );
};
