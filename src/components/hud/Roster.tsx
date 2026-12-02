import { useNavigate } from 'react-router-dom';
import { updateUI, useGame } from '../../game/core/GameState';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { moodLabel } from '../../game/creatures/CreatureNeeds';
import { Crown, Footprints, Home } from 'lucide-react';

export function Roster() {
  const nav = useNavigate();
  const mode = useGame((s) => s.save.mode ?? 'story');
  const careTarget = useGame((s) => s.ui.careTarget);
  const list = useGame((s) => s.save.creatureOrder.map((id) => s.save.creatures[id]).filter((c) => c?.named));
  const leaderId = useGame((s) => s.save.leaderId);
  if (!list.length) return null;
  return (
    <nav className="roster" aria-label="Your Oddlings">
      {list.map((c) => {
        const mood = moodLabel(c.needs);
        const selected = mode === 'cozy' && careTarget === c.id;
        return (
          <button
            key={c.id}
            className={`roster-item mood-${mood.tone} ${c.id === leaderId ? 'leader' : ''} ${selected ? 'selected' : ''}`}
            onClick={() => {
              if (mode === 'cozy') {
                updateUI({ careTarget: selected ? null : c.id });
              } else {
                nav(`/play/creatures/${c.id}`);
              }
            }}
            title={`${c.name} — ${mood.label}`}
          >
            <CreatureAvatar genome={c.genome} size={40} />
            {c.id === leaderId && <Crown className="roster-badge" size={12} />}
            {c.staysHome && <Home className="roster-badge home" size={12} />}
            {!c.staysHome && c.followTargetId && <Footprints className="roster-badge home" size={12} />}
            <span className="roster-name">{c.name}</span>
          </button>
        );
      })}
    </nav>
  );
}
