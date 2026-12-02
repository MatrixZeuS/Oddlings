import { useEffect, useState } from 'react';
import { useGame } from '../../game/core/GameState';
import { getChapter } from '../../data/chapters';
import { currentObjective, activeOptionalObjectives } from '../../game/story/ObjectiveManager';
import { progressText } from '../../game/story/StoryManager';
import { ChevronDown, ChevronUp, Lightbulb, Sparkles } from 'lucide-react';

export function ObjectivePanel() {
  const story = useGame((s) => s.save.story);
  const showHints = useGame((s) => s.save.settings.showHints);
  const flash = useGame((s) => s.ui.objectiveFlash);
  const [collapsed, setCollapsed] = useState(false);
  const [hint, setHint] = useState(false);
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (!flash) return;
    setPulse(true);
    const t = window.setTimeout(() => setPulse(false), 900);
    return () => window.clearTimeout(t);
  }, [flash]);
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
