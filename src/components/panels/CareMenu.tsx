import { useGame, updateUI } from '../../game/core/GameState';
import { careAction } from '../../game/creatures/CreatureManager';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { StatBar, Button } from '../common/ui';
import { PERSONALITIES } from '../../data/personalities';
import { Heart, Hand, Apple, X, Info } from 'lucide-react';
import { relationshipLevel } from '../../game/creatures/CreatureRelationships';
import { pairKey } from '../../utils/ids';
import { useNavigate } from 'react-router-dom';
import { growthStage, STAGE_LABEL } from '../../game/genetics/GeneticTraits';

export function CareMenu() {
  const id = useGame((s) => s.ui.careTarget);
  const c = useGame((s) => (id ? s.save.creatures[id] : null));
  const berries = useGame((s) => s.save.inventory.sweetberry);
  const leaderId = useGame((s) => s.save.leaderId);
  const rel = useGame((s) => (id && leaderId ? s.save.relationships[pairKey(id, leaderId)] ?? 0 : 0));
  const leaderName = useGame((s) => (leaderId ? s.save.creatures[leaderId]?.name : ''));
  const nav = useNavigate();
  if (!id || !c) return null;
  const p = PERSONALITIES[c.personality];
  return (
    <div className="care card" role="dialog" aria-label={`Care for ${c.name}`}>
      <header className="care-head">
        <CreatureAvatar genome={c.genome} size={52} />
        <div>
          <h3>{c.name}</h3>
          <p>
            {p.label} {c.species} · {STAGE_LABEL[growthStage(c.growth)]}
          </p>
          <p className="care-rel">
            {leaderName} &amp; {c.name}: <b>{relationshipLevel(rel)}</b>
          </p>
        </div>
        <button className="icon-btn" aria-label="Close" onClick={() => updateUI({ careTarget: null })}>
          <X size={18} />
        </button>
      </header>
      <div className="care-stats">
        <StatBar label="Fullness" value={c.needs.fullness} tone="peach" />
        <StatBar label="Energy" value={c.needs.energy} tone="sky" />
        <StatBar label="Happiness" value={c.needs.happiness} tone="butter" />
      </div>
      <div className="care-actions">
        <Button variant="soft" icon={<Hand size={18} />} onClick={() => careAction(id, 'pet')}>
          Pet
        </Button>
        <Button variant="soft" icon={<Heart size={18} />} onClick={() => careAction(id, 'play')}>
          Play
        </Button>
        <Button variant="soft" icon={<Apple size={18} />} onClick={() => careAction(id, 'feed')} disabled={berries <= 0} title={berries <= 0 ? 'No sweetberries' : undefined}>
          Feed ({berries})
        </Button>
        <Button variant="ghost" icon={<Info size={18} />} onClick={() => { updateUI({ careTarget: null }); nav(`/play/creatures/${id}`); }}>
          Details
        </Button>
      </div>
    </div>
  );
}
