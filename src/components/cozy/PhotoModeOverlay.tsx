import { useState } from 'react';
import { useGame } from '../../game/core/GameState';
import { exitPhotoMode, focusCreature } from '../../game/core/GameManager';
import { resetCameraView } from '../../game/world/MovementController';
import { runtime } from '../../game/core/Runtime';
import { Camera, RotateCcw, Sparkles, X } from 'lucide-react';

type FrameId = 'none' | 'wreath' | 'keepsake' | 'starlight';

const FRAMES: { id: FrameId; label: string }[] = [
  { id: 'none', label: 'Clean' },
  { id: 'wreath', label: 'Meadow Frame' },
  { id: 'keepsake', label: 'Keepsake Card' },
  { id: 'starlight', label: 'Starlight Stamp' },
];

export function PhotoModeOverlay() {
  const sanctuaryName = useGame((s) => s.save.sanctuary?.name ?? 'Whispering Sanctuary');
  const creatures = useGame((s) =>
    s.save.creatureOrder.map((id) => s.save.creatures[id]).filter((c) => c?.named),
  );
  const focusId = useGame((s) => s.ui.focusCreatureId);
  const [frame, setFrame] = useState<FrameId>('keepsake');
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(false);

  const capture = async () => {
    if (!runtime.photoCapture || saving) return;
    setSaving(true);
    setFlash(true);
    window.setTimeout(() => setFlash(false), 260);
    try {
      const blob = await runtime.photoCapture({
        frame,
        caption: caption.trim(),
        title: sanctuaryName,
      });
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `oddlings-${sanctuaryName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}.png`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`photo-hud frame-${frame}`} role="region" aria-label="Photo Mode">
      {frame !== 'none' && <div className={`photo-frame-border frame-${frame}`} aria-hidden />}
      {flash && <div className="photo-flash" aria-hidden />}

      <div className="photo-topbar">
        <div className="photo-pill card">
          <Sparkles size={15} />
          <span>Photo Mode · Drag to orbit, right-drag or WASD to frame, scroll to zoom</span>
        </div>
        <button type="button" className="btn btn-soft btn-sm" onClick={exitPhotoMode}>
          <X size={16} />
          <span>Exit Photo Mode</span>
        </button>
      </div>

      <div className="photo-toolbar card">
        <div className="photo-row">
          <div className="photo-group">
            <small>Focus</small>
            <div className="photo-chips">
              {creatures.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`chip-btn ${focusId === c.id ? 'active' : ''}`}
                  onClick={() => focusCreature(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className="photo-group">
            <small>Frame</small>
            <div className="photo-chips">
              {FRAMES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`chip-btn ${frame === f.id ? 'active' : ''}`}
                  onClick={() => setFrame(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="photo-row">
          <input
            type="text"
            className="photo-caption-input"
            maxLength={42}
            value={caption}
            placeholder={`${sanctuaryName} — optional caption…`}
            onChange={(e) => setCaption(e.target.value)}
          />
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetCameraView}>
            <RotateCcw size={15} />
            <span>Reset View</span>
          </button>
          <button type="button" className="btn btn-primary btn-md" onClick={capture} disabled={saving}>
            <Camera size={17} />
            <span>{saving ? 'Saving…' : 'Take Photo'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
