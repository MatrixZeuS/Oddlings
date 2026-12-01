import React, { useEffect } from 'react';
import { HabitatViewport } from '../components/habitat/HabitatViewport';
import { HabitatHUD } from '../components/navigation/HabitatHUD';
import { MainShellHeader } from '../components/navigation/MainShellHeader';
import { CreatureActionDrawer } from '../components/panels/CreatureActionDrawer';
import { OnboardingModal } from '../components/panels/OnboardingModal';
import { useGame } from '../context/GameContext';
import { audioService } from '../services/audioService';

export const HabitatPage: React.FC = () => {
  const {
    state,
    hasExistingSave,
    startGame,
    completeOnboarding,
    selectedCreatureId,
    setSelectedCreatureId,
    focusCreatureId,
    resetCamToken,
    syncCreaturePositions,
  } = useGame();

  useEffect(() => {
    document.body.dataset.state = 'playing';
    if (!state.hasStarted) {
      void startGame(hasExistingSave ? 'continue' : 'new');
    }
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1' &&
      !state.onboardingCompleted
    ) {
      completeOnboarding();
    }
  }, [state.hasStarted, state.onboardingCompleted, hasExistingSave, startGame, completeOnboarding]);

  const handleSelectCreature = (id: string | null) => {
    setSelectedCreatureId(id);
    if (id) {
      audioService.playChirp(1.0 + Math.random() * 0.2);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <MainShellHeader activeTab="habitat" />

      {/* Main 3D Miniature Habitat Stage */}
      <main className="flex-1 lg:px-6 lg:pb-6 flex flex-col">
        <div className="relative flex-1 max-w-7xl w-full mx-auto lg:rounded-2xl overflow-hidden lg:border lg:border-outline-variant bg-surface-container-low lg:shadow-sm min-h-screen lg:min-h-[720px]">
          <HabitatViewport
            mode="play"
            creatures={state.creatures}
            objects={state.habitat.objects}
            gameSpeed={state.gameSpeed}
            weather={state.habitat.weather}
            gameTimeMinutes={state.gameTimeMinutes}
            highQuality={state.settings.graphicsQuality === 'high'}
            selectedCreatureId={selectedCreatureId}
            focusCreatureId={focusCreatureId}
            resetCamToken={resetCamToken}
            onSelectCreature={handleSelectCreature}
            onSyncPositions={syncCreaturePositions}
          />

          <HabitatHUD />
          <CreatureActionDrawer />
        </div>
      </main>

      <OnboardingModal />
    </div>
  );
};
