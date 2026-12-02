import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { Panel, Segmented, Chip } from '../common/ui';
import { CHAPTERS, chapterIndex } from '../../data/chapters';
import { BookOpen, CheckCircle2, Circle, Lock, Egg, Map, Sparkles, Leaf, Users } from 'lucide-react';
import { MATERIALS, MATERIAL_IDS } from '../../data/materials';
import { ItemIcon } from '../common/ItemIcon';
import { requiredTarget } from '../../game/story/ObjectiveManager';
import type { JournalEntry } from '../../types/story';

type Tab = 'story' | 'events' | 'materials';
type EventFilter = 'all' | JournalEntry['kind'];

export function JournalPanel() {
  const nav = useNavigate();
  const mode = useGame((s) => s.save.mode ?? 'story');
  const sanctuaryName = useGame((s) => s.save.sanctuary?.name);
  const [tab, setTab] = useState<Tab>(mode === 'cozy' ? 'events' : 'story');
  const [filter, setFilter] = useState<EventFilter>('all');
  const story = useGame((s) => s.save.story);
  const journal = useGame((s) => s.save.journal);
  const inv = useGame((s) => s.save.inventory);
  const labUnlocked = useGame((s) => s.save.mode === 'cozy' || !!s.save.story.flags.lab_unlocked);
  const cur = chapterIndex(story.chapterId);
  const entries = [...journal].reverse().filter((j) => filter === 'all' || j.kind === filter || (filter === 'hatch' && j.kind === 'family'));
  const discoveredMaterials = new Set(journal.filter((j) => j.kind === 'collect').map((j) => j.title.replace('Discovered ', '')));
  const tabs: { value: Tab; label: string; count?: number }[] =
    mode === 'cozy'
      ? [
          { value: 'events', label: 'Moments', count: journal.length },
          { value: 'materials', label: 'Materials' },
        ]
      : [
          { value: 'story', label: 'Chapters' },
          { value: 'events', label: 'Moments', count: journal.length },
          { value: 'materials', label: 'Materials' },
        ];
  return (
    <Panel
      title={mode === 'cozy' ? 'Sanctuary Journal' : 'Journal'}
      subtitle={mode === 'cozy' ? `${sanctuaryName ?? 'Cozy Sanctuary'} · Memories & materials` : 'Your story so far'}
      icon={<BookOpen size={22} />}
      onClose={() => nav('/play')}
      wide
    >
      <Segmented<Tab> value={tab} onChange={setTab} options={tabs} />
      {tab === 'story' && mode !== 'cozy' && (
        <ol className="chapters">
          {CHAPTERS.map((ch) => {
            const i = chapterIndex(ch.id);
            const state = i < cur || story.completedChapters.includes(ch.id) ? 'done' : i === cur ? 'current' : 'locked';
            return (
              <li key={ch.id} className={`chapter ${state}`}>
                <div className="chapter-row">
                  {state === 'done' ? <CheckCircle2 size={20} /> : state === 'current' ? <Sparkles size={20} /> : <Lock size={18} />}
                  <div>
                    <small>{ch.subtitle}</small>
                    <h3>{state === 'locked' ? (ch.sealed ? `${ch.title}` : '???') : ch.title}</h3>
                  </div>
                  {ch.sealed && <Chip tone="cloud">Coming soon</Chip>}
                  {state === 'current' && !ch.sealed && <Chip tone="mint">Current</Chip>}
                </div>
                {state !== 'locked' && <p className="chapter-intro">{ch.intro}</p>}
                {state === 'current' && !ch.sealed && (
                  <ul className="obj-list">
                    {[...ch.objectives, ...(ch.optional ?? [])].map((o) => {
                      const done = story.completedObjectives.includes(o.id);
                      const t = requiredTarget(o);
                      const p = Math.min(t, story.objectiveProgress[o.id] ?? 0);
                      return (
                        <li key={o.id} className={done ? 'done' : ''}>
                          {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                          <span>{o.text}</span>
                          {t > 1 && !done && <em>{p}/{t}</em>}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {state === 'done' && <p className="chapter-outro">“{ch.outro}”</p>}
              </li>
            );
          })}
        </ol>
      )}
      {tab === 'events' && (
        <>
          <div className="filter-row">
            {(
              [
                ['all', 'All', <Sparkles key="a" size={14} />],
                ['story', 'Story', <BookOpen key="s" size={14} />],
                ['hatch', 'Hatchings', <Egg key="h" size={14} />],
                ['discovery', 'Discoveries', <Map key="d" size={14} />],
                ['collect', 'Materials', <Leaf key="c" size={14} />],
                ['creature', 'Creatures', <Users key="r" size={14} />],
              ] as [EventFilter, string, React.ReactNode][]
            ).map(([v, l, ic]) => (
              <button key={v} className={`filter ${filter === v ? 'active' : ''}`} onClick={() => setFilter(v)}>
                {ic} {l}
              </button>
            ))}
          </div>
          {entries.length === 0 ? (
            <p className="empty">Nothing recorded here yet.</p>
          ) : (
            <ul className="timeline">
              {entries.map((j) => (
                <li key={j.id} className={`entry kind-${j.kind}`}>
                  <span className="entry-dot" />
                  <div>
                    <b>{j.title}</b>
                    <p>{j.text}</p>
                    <small>{new Date(j.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {tab === 'materials' && (
        <div className="material-grid">
          {MATERIAL_IDS.map((m) => {
            const def = MATERIALS[m];
            const known = discoveredMaterials.has(def.name) || inv[m] > 0;
            return (
              <div key={m} className={`material-card ${known ? '' : 'unknown'}`}>
                <div className="material-icon" style={{ background: `${def.color}55` }}>
                  {known ? <ItemIcon item={m} size={34} /> : <Lock size={22} />}
                </div>
                <div>
                  <h3>{known ? def.name : 'Undiscovered'}</h3>
                  <p>{known ? def.description : 'Keep exploring the meadow.'}</p>
                  {known && (
                    <>
                      <small>Found in {def.foundIn} · You have {inv[m]}</small>
                      {labUnlocked && <div className="chip-row">
                        {def.influences.map((i) => (
                          <Chip key={i.label} tone="cloud">
                            {i.label}
                          </Chip>
                        ))}
                      </div>}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
