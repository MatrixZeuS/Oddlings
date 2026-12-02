import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { Panel, Button, Chip } from '../common/ui';
import { HABITAT_ITEMS } from '../../data/habitatItems';
import { startPlacing } from '../../game/habitat/HabitatBuilder';
import { removeObject } from '../../game/habitat/HabitatManager';
import { toggleStayHome } from '../../game/creatures/CreatureManager';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { Home, Move, Trash2, Plus, Lock } from 'lucide-react';
import type { HabitatItemId } from '../../types/habitat';
import { HabitatItemArt } from './HabitatItemArt';

export function HabitatPanel() {
  const nav = useNavigate();
  const habitat = useGame((s) => s.save.habitat);
  const creatures = useGame((s) => s.save.creatureOrder.map((id) => s.save.creatures[id]).filter((c) => c?.named));
  const leaderId = useGame((s) => s.save.leaderId);
  if (!habitat.established) {
    return (
      <Panel title="Habitat" icon={<Lock size={22} />} onClose={() => nav('/play')}>
        <p className="empty">Your Oddlings don’t have a home yet.</p>
      </Panel>
    );
  }
  const placeable = habitat.unlockedItems as HabitatItemId[];
  const place = (id: HabitatItemId, uid?: string) => {
    startPlacing(id, uid);
    nav('/play');
  };
  return (
    <Panel title="Mossy Clearing" subtitle="Your Oddlings’ home" icon={<Home size={22} />} onClose={() => nav('/play')} wide>
      <h4>Add to your home</h4>
      <div className="hab-grid">
        {placeable.map((id) => {
          const def = HABITAT_ITEMS[id];
          return (
            <div key={id} className="hab-card">
              <HabitatItemArt id={id} />
              <div>
                <b>{def.name}</b>
                <p>{def.description}</p>
              </div>
              <Button size="sm" variant="soft" icon={<Plus size={16} />} onClick={() => place(id)}>
                Place
              </Button>
            </div>
          );
        })}
      </div>
      <h4>In the clearing</h4>
      <ul className="hab-list">
        {habitat.objects.map((o) => {
          const def = HABITAT_ITEMS[o.itemId];
          return (
            <li key={o.uid}>
              <HabitatItemArt id={o.itemId} small />
              <span>
                <b>{def.name}</b>
                {def.fn === 'food' && <small> · {o.food ?? 0} berries</small>}
              </span>
              <Button size="sm" variant="ghost" icon={<Move size={16} />} onClick={() => place(o.itemId, o.uid)}>
                Move
              </Button>
              {def.removable && (
                <Button size="sm" variant="ghost" icon={<Trash2 size={16} />} onClick={() => removeObject(o.uid)}>
                  Store
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <h4>Who stays home?</h4>
      <p className="muted">Oddlings that stay home relax in the clearing while the others adventure with you.</p>
      <div className="relations">
        {creatures.map((c) => (
          <button key={c.id} className="relation" disabled={c.id === leaderId} onClick={() => toggleStayHome(c.id)}>
            <CreatureAvatar genome={c.genome} size={34} />
            <span>{c.name}</span>
            <Chip tone={c.id === leaderId ? 'butter' : c.staysHome ? 'mint' : 'sky'}>{c.id === leaderId ? 'Exploring' : c.staysHome ? 'Home' : 'Adventuring'}</Chip>
          </button>
        ))}
      </div>
    </Panel>
  );
}
