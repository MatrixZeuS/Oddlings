import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getUI, updateSave, updateUI, useGame } from '../../game/core/GameState';
import { runtime } from '../../game/core/Runtime';
import { GameCanvas } from '../../three/scenes/GameCanvas';
import { TopBar } from '../../components/hud/TopBar';
import { ObjectivePanel } from '../../components/story/ObjectivePanel';
import { Roster } from '../../components/hud/Roster';
import { InteractionPrompt } from '../../components/hud/InteractionPrompt';
import { CareMenu } from '../../components/panels/CareMenu';
import { NavDock } from '../../components/navigation/NavDock';
import { Joystick } from '../../components/hud/Joystick';
import { Toasts } from '../../components/hud/Toasts';
import { ChapterBanner } from '../../components/story/ChapterBanner';
import { StoryDialog } from '../../components/dialogs/StoryDialog';
import { CinematicOverlay } from '../../components/story/CinematicOverlay';
import { RevealCard } from '../../components/eggs/RevealCard';
import { PlacementBar } from '../../components/hud/PlacementBar';
import { attachKeyboard } from '../../game/world/MovementController';
import { cancelPlacing, rotatePlacement } from '../../game/habitat/HabitatBuilder';
import { closeDialog, pump } from '../../game/story/StoryPresenter';
import { requestSave, saveNow } from '../../game/core/autosave';
import { continueGame } from '../../game/core/GameManager';
import { audio } from '../../services/audioService';

function useTouch(): boolean {
  const [touch, setTouch] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches);
  useEffect(() => {
    const on = (e: PointerEvent) => setTouch(e.pointerType === 'touch');
    window.addEventListener('pointerdown', on);
    return () => window.removeEventListener('pointerdown', on);
  }, []);
  return touch;
}

export function GameScreen() {
  const loaded = useGame((s) => s.ui.loaded);
  const mode = useGame((s) => s.ui.mode);
  const nav = useNavigate();
  const loc = useLocation();
  const touch = useTouch();
  const [tried, setTried] = useState(false);
  const resumeOnce = useRef(false);
  const panelOpen = loc.pathname !== '/play';
  runtime.panelOpen = panelOpen;

  // Direct link / refresh on /play: resume the saved game if there is one.
  useEffect(() => {
    if (!loaded && !resumeOnce.current) {
      resumeOnce.current = true;
      continueGame();
    }
    setTried(true);
  }, [loaded, tried]);

  useEffect(() => {
    if (!panelOpen) window.setTimeout(pump, 200);
    if (panelOpen) updateUI({ careTarget: null, prompt: null });
  }, [panelOpen]);

  useEffect(
    () =>
      attachKeyboard({
        onEscape: () => {
          const ui = getUI();
          if (ui.mode === 'placing') cancelPlacing();
          else if (ui.careTarget) updateUI({ careTarget: null });
          else if (runtime.panelOpen) nav('/play');
          else if (ui.dialog) closeDialog();
          else if (ui.mode === 'explore') nav('/play/settings');
        },
        onRotateItem: () => getUI().mode === 'placing' && rotatePlacement(),
        onTogglePaint: () => {
          updateSave((d) => {
            d.settings.paintFinish = d.settings.paintFinish === false;
          });
          requestSave();
        },
      }),
    [nav],
  );

  useEffect(() => {
    const unlock = () => audio.unlock();
    const hide = () => document.hidden && saveNow();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('beforeunload', saveNow);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('beforeunload', saveNow);
    };
  }, []);

  if (!loaded) return tried ? <Navigate to="/" replace /> : null;
  const exploring = mode === 'explore';
  const placing = mode === 'placing';
  return (
    <div className={`game ${touch ? 'is-touch' : ''} mode-${mode}`}>
      <GameCanvas />
      <div className="hud">
        {(exploring || placing) && (
          <>
            <TopBar />
            {exploring && !panelOpen && <ObjectivePanel />}
            {exploring && <Roster />}
            {exploring && !panelOpen && <InteractionPrompt touch={touch} />}
            {exploring && !panelOpen && <CareMenu />}
            {exploring && touch && !panelOpen && <Joystick />}
            {exploring && <NavDock />}
            {placing && <PlacementBar />}
          </>
        )}
        <Toasts />
        <StoryDialog />
        <ChapterBanner />
        <CinematicOverlay />
        <RevealCard />
      </div>
      {exploring && <Outlet />}
    </div>
  );
}
