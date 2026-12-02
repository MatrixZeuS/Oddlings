import { useGame } from '../../game/core/GameState';
import { getChapter } from '../../data/chapters';
import { dismissBanner } from '../../game/story/StoryPresenter';

export function ChapterBanner() {
  const b = useGame((s) => s.ui.chapterBanner);
  if (!b) return null;
  const ch = getChapter(b.chapterId);
  return (
    <div className="chapter-banner" onClick={dismissBanner} role="status">
      <div className={`chapter-card ${b.kind}`}>
        <span className="chapter-kicker">{b.kind === 'complete' ? `${ch.subtitle} complete` : ch.subtitle}</span>
        <h1>{ch.title}</h1>
        <p>{b.kind === 'complete' ? ch.outro : ch.intro}</p>
        <small>Tap to continue</small>
      </div>
    </div>
  );
}
