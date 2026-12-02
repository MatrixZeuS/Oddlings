import { useEffect, useState } from 'react';
import { useGame } from '../../game/core/GameState';
import { closeDialog } from '../../game/story/StoryPresenter';
import { Button } from '../common/ui';
import { ChevronRight } from 'lucide-react';

export function StoryDialog() {
  const d = useGame((s) => s.ui.dialog);
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [d]);
  useEffect(() => {
    if (!d) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopPropagation();
        next();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });
  if (!d) return null;
  const last = i >= d.lines.length - 1;
  function next() {
    if (!d) return;
    if (i >= d.lines.length - 1) closeDialog();
    else setI((x) => x + 1);
  }
  return (
    <div className="story-dialog card" role="dialog" aria-label={d.title} onClick={next}>
      {d.title && <span className="story-title">{d.title}</span>}
      <p key={i} className="story-line">
        {d.lines[i]}
      </p>
      <div className="story-foot">
        <span className="story-dots">
          {d.lines.map((_, k) => (
            <i key={k} className={k === i ? 'on' : ''} />
          ))}
        </span>
        <Button size="sm" variant="primary" icon={<ChevronRight size={16} />} onClick={next}>
          {last ? 'Continue' : 'Next'}
        </Button>
      </div>
    </div>
  );
}
