import { useGame } from '../../game/core/GameState';
import { chapterAtLeast, getChapter } from '../../data/chapters';
import { ItemIcon } from '../common/ItemIcon';
import { MATERIAL_IDS, MATERIALS } from '../../data/materials';
import { AREAS } from '../../data/worldAreas';
import type { ItemId } from '../../types/save';
import { MapPin } from 'lucide-react';

export function OddlingsMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <ellipse cx="32" cy="35" rx="21" ry="25" fill="#F6F1E8" stroke="#436653" strokeWidth="3" />
      <path d="M14 33l7-5 6 6 6-7 6 6 6-5 6 5" fill="none" stroke="#E9A9A2" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="26" cy="42" r="3" fill="#30323A" />
      <circle cx="38" cy="42" r="3" fill="#30323A" />
    </svg>
  );
}

export function TopBar() {
  const chapterId = useGame((s) => s.save.story.chapterId);
  const inv = useGame((s) => s.save.inventory);
  const area = useGame((s) => s.ui.activeArea);
  const ch = getChapter(chapterId);
  const shown: ItemId[] = [
    ...(chapterAtLeast(chapterId, 'ch2') || inv.sweetberry > 0 ? (['sweetberry'] as ItemId[]) : []),
    ...MATERIAL_IDS.filter((m) => inv[m] > 0 || chapterAtLeast(chapterId, 'ch3')),
  ];
  const areaName = AREAS.find((a) => a.id === area)?.name;
  return (
    <header className="topbar">
      <div className="topbar-brand pill">
        <OddlingsMark />
        <span className="brand-word">Oddlings</span>
        <span className="topbar-chapter">
          {ch.subtitle} · {ch.title}
        </span>
      </div>
      {areaName && (
        <div className="topbar-area pill" aria-live="polite">
          <MapPin size={14} /> {areaName}
        </div>
      )}
      {shown.length > 0 && (
        <div className="topbar-inventory pill" aria-label="Inventory">
          {shown.map((i) => (
            <span key={i} className="inv-item" title={i === 'sweetberry' ? 'Sweetberries' : MATERIALS[i as keyof typeof MATERIALS]?.name}>
              <ItemIcon item={i} size={20} />
              <b>{inv[i] ?? 0}</b>
            </span>
          ))}
        </div>
      )}
    </header>
  );
}
