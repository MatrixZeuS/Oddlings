import { useEffect, useState } from 'react';
import { useGame } from '../../game/core/GameState';
import { getChapter } from '../../data/chapters';
import { currentObjective, activeOptionalObjectives } from '../../game/story/ObjectiveManager';
import { progressText } from '../../game/story/StoryManager';
import { createInitialCozyWishes } from '../../game/cozy/CozyManager';
import { CheckCircle2, ChevronDown, ChevronUp, Circle, Lightbulb, Sparkles } from 'lucide-react';

export function ObjectivePanel() {
  const mode = useGame((s) => s.save.mode ?? 'story');
  const story = useGame((s) => s.save.story);
  const cozyWishes = useGame((s) => s.save.cozyWishes);
  const showHints = useGame((s) => s.save.settings.showHints);
  const flash = useGame((s) => s.ui.objectiveFlash);
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 760 : false));
  const [hint, setHint] = useState(false);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (!flash) return;
    setPulse(true);
    const t = window.setTimeout(() => setPulse(false), 900);
    return () => window.clearTimeout(t);
  }, [flash]);

  if (mode === 'cozy') {
    const wishes = cozyWishes ?? createInitialCozyWishes();
    const doneCount = wishes.filter((w) => w.done).length;
    return (
      <aside className={`objective cozy-wishes card ${pulse ? 'pulse' : ''} ${collapsed ? 'collapsed' : ''}`} aria-live="polite">
        <button className="objective-head" onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed}>
          <span className="objective-kicker">
            <Sparkles size={14} /> Cozy Wishes · {doneCount}/{wishes.length}
          </span>
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
        {!collapsed && (
          <ul className="cozy-wish-list">
            {wishes.map((w) => (
              <li key={w.id} className={w.done ? 'done' : ''}>
                {w.done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                <span>{w.title}</span>
                {w.target > 1 && (
                  <em>
                    {w.progress}/{w.target}
                  </em>
                )}
              </li>
            ))}
          </ul>
        )}
      </aside>
    );
  }

  const ch = getChapter(story.chapterId);
  const cur = currentObjective(story);
  const optional = activeOptionalObjectives(story);
  const done = ch.objectives.filter((o) => story.completedObjectives.includes(o.id)).length;
  if (!cur && !optional.length) return null;
  return (
    <aside className={`objective card ${pulse ? 'pulse' : ''} ${collapsed ? 'collapsed' : ''}`} aria-live="polite">
      <button className="objective-head" onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed}>
        <span className="objective-kicker">
          <Sparkles size={14} /> {ch.subtitle} · {done}/{ch.objectives.length}
        </span>
        {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
      </button>
      {!collapsed && cur && (
        <>
          <p className="objective-text">
            {cur.text}
            {progressText(cur) && <span className="objective-count">{progressText(cur)}</span>}
          </p>
          {cur.hint && showHints && (
            <button className="objective-hint-btn" onClick={() => setHint((h) => !h)}>
              <Lightbulb size={14} /> {hint ? cur.hint : 'Need a hint?'}
            </button>
          )}
        </>
      )}
      {!collapsed &&
        optional.map((o) => (
          <p key={o.id} className="objective-optional">
            {o.text}
          </p>
        ))}
    </aside>
  );
}
