import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { Panel, Segmented, Chip } from '../common/ui';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { PERSONALITIES } from '../../data/personalities';
import { growthStage, STAGE_LABEL } from '../../game/genetics/GeneticTraits';
import { moodLabel } from '../../game/creatures/CreatureNeeds';
import { PawPrint, Star, GitBranch, Crown } from 'lucide-react';
import type { Creature } from '../../types/creature';

type Filter = 'all' | 'story' | 'wild' | 'offspring' | 'fav';

export function CreaturesPanel() {
  const nav = useNavigate();
  const [filter, setFilter] = useState<Filter>('all');
  const creatures = useGame((s) => s.save.creatureOrder.map((id) => s.save.creatures[id]).filter((c): c is Creature => !!c && c.named));
  const leaderId = useGame((s) => s.save.leaderId);
  const count = (f: Filter) => creatures.filter((c) => match(c, f)).length;
  const list = creatures.filter((c) => match(c, filter));
  return (
    <Panel
      title="Your Oddlings"
      subtitle={`${creatures.length} creature${creatures.length === 1 ? '' : 's'} in your family`}
      icon={<PawPrint size={22} />}
      onClose={() => nav('/play')}
      wide
      actions={
        <button className="btn btn-soft btn-sm" onClick={() => nav('/play/family')}>
          <GitBranch size={16} />
          <span>Family tree</span>
        </button>
      }
    >
      <Segmented<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All', count: count('all') },
          { value: 'story', label: 'Story', count: count('story') },
          { value: 'wild', label: 'Wild', count: count('wild') },
          { value: 'offspring', label: 'Offspring', count: count('offspring') },
          { value: 'fav', label: 'Favourites', count: count('fav') },
        ]}
      />
      {list.length === 0 ? (
        <p className="empty">No Oddlings here yet.</p>
      ) : (
        <div className="creature-grid">
          {list.map((c) => {
            const mood = moodLabel(c.needs);
            return (
              <button key={c.id} className="creature-card" onClick={() => nav(`/play/creatures/${c.id}`)}>
                <div className="creature-card-art" style={{ background: `radial-gradient(circle at 50% 60%, ${c.genome.mainColor}55, transparent 70%)` }}>
                  <CreatureAvatar genome={c.genome} size={78} sleeping={mood.label === 'Sleepy'} />
                  {c.favourite && <Star className="fav-star" size={16} fill="currentColor" />}
                  {c.id === leaderId && <Crown className="lead-crown" size={16} />}
                </div>
                <h3>{c.name}</h3>
                <p>
                  {c.species} · {STAGE_LABEL[growthStage(c.growth)]}
                </p>
                <div className="chip-row center">
                  <Chip tone="lavender">{PERSONALITIES[c.personality].label}</Chip>
                  <Chip tone={mood.tone === 'great' ? 'mint' : mood.tone === 'ok' ? 'sky' : 'peach'}>{mood.label}</Chip>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function match(c: Creature, f: Filter): boolean {
  switch (f) {
    case 'story':
      return c.discovery === 'story';
    case 'wild':
      return c.discovery === 'wild';
    case 'offspring':
      return c.discovery === 'offspring';
    case 'fav':
      return c.favourite;
    default:
      return true;
  }
}
