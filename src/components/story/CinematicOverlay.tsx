import { useEffect, useState } from 'react';
import { useGame } from '../../game/core/GameState';
import { cinematic, skipOpening } from '../../game/core/GameManager';
import { canSkipHatch, requestSkipHatch } from '../../game/eggs/EggHatchingController';
import { saveService } from '../../services/saveService';
import { FastForward } from 'lucide-react';

export function CinematicOverlay() {
  const mode = useGame((s) => s.ui.mode);
  const caption = useGame((s) => s.ui.caption);
  const stage = useGame((s) => s.ui.hatchStage);
  const reveal = useGame((s) => !!s.ui.reveal);
  const fade = useGame((s) => s.ui.fade);
  const [intro, setIntro] = useState<string | null>(null);
  const cine = mode === 'cinematic' || (mode === 'hatching' && !reveal);
  useEffect(() => {
    if (mode !== 'cinematic') return;
    setIntro('Somewhere in the Whispering Meadow…');
    const t = window.setTimeout(() => setIntro(null), 5200);
    return () => window.clearTimeout(t);
  }, [mode]);
  const canSkip = mode === 'cinematic' ? saveService.hasSeen('opening') || cinematic.time > 1e9 : mode === 'hatching' && canSkipHatch() && stage !== 'reveal';
  const text = caption ?? (mode === 'cinematic' ? intro : null);
  return (
    <>
      <div className={`letterbox ${cine ? 'on' : ''}`} aria-hidden>
        <i />
        <i />
      </div>
      {text && (
        <div className="caption" key={text} role="status">
          {text}
        </div>
      )}
      {cine && canSkip && (
        <button className="skip-btn" onClick={() => (mode === 'cinematic' ? skipOpening() : requestSkipHatch())}>
          <FastForward size={16} /> Skip
        </button>
      )}
      <div className="fade" style={{ opacity: fade }} aria-hidden />
    </>
  );
}
