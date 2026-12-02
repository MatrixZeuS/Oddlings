import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { Panel, Button, Chip } from '../common/ui';
import { HABITAT_CATEGORIES, HABITAT_ITEMS } from '../../data/habitatItems';
import { startPlacing, toggleGridSnap } from '../../game/habitat/HabitatBuilder';
import {
  canRedoHabitat,
  canUndoHabitat,
  duplicateObject,
  redoHabitat,
  removeObject,
  setObjectScale,
  undoHabitat,
} from '../../game/habitat/HabitatManager';
import { toggleStayHome } from '../../game/creatures/CreatureManager';
import { SANCTUARY_ENVIRONMENTS } from '../../data/sanctuaries';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { Home, Move, Trash2, Plus, Lock, Undo2, Redo2, Grid, Copy, Heart } from 'lucide-react';
import type { HabitatCategory, HabitatItemId } from '../../types/habitat';
import { HabitatItemArt } from './HabitatItemArt';

export function HabitatPanel() {
  const nav = useNavigate();
  const mode = useGame((s) => s.save.mode ?? 'story');
  const sanctuary = useGame((s) => s.save.sanctuary);
  const habitat = useGame((s) => s.save.habitat);
  const gridSnap = useGame((s) => s.ui.gridSnap);
  const creatures = useGame((s) => s.save.creatureOrder.map((id) => s.save.creatures[id]).filter((c) => c?.named));
  const leaderId = useGame((s) => s.save.leaderId);
  const [cat, setCat] = useState<'all' | HabitatCategory>('all');

  if (!habitat.established) {
    return (
      <Panel title="Habitat" icon={<Lock size={22} />} onClose={() => nav('/play')}>
        <p className="empty">Your Oddlings don’t have a home yet.</p>
      </Panel>
    );
  }

  const placeable = (habitat.unlockedItems as HabitatItemId[]).filter(
    (id) => cat === 'all' || HABITAT_ITEMS[id]?.category === cat,
  );
  const place = (id: HabitatItemId, uid?: string) => {
    startPlacing(id, uid);
    nav('/play');
  };
  const title =
    mode === 'cozy'
      ? sanctuary?.name ?? SANCTUARY_ENVIRONMENTS[sanctuary?.environment ?? 'meadow'].name
      : 'Mossy Clearing';
  const subtitle =
    mode === 'cozy'
      ? `${SANCTUARY_ENVIRONMENTS[sanctuary?.environment ?? 'meadow'].name} · Habitat Happiness ${sanctuary?.habitatHappiness ?? 55}%`
      : 'Your Oddlings’ home';

  return (
    <Panel title={title} subtitle={subtitle} icon={<Home size={22} />} onClose={() => nav('/play')} wide>
      {mode === 'cozy' && (
        <div className="hab-toolbar">
          <div className="hab-happiness-pill">
            <Heart size={15} />
            <span>Cosiness</span>
            <b>{sanctuary?.habitatHappiness ?? 55}%</b>
          </div>
          <div className="hab-toolbar-actions">
            <Button
              size="sm"
              variant={gridSnap ? 'primary' : 'soft'}
              icon={<Grid size={15} />}
              onClick={toggleGridSnap}
            >
              Grid Snap {gridSnap ? 'On' : 'Off'}
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={<Undo2 size={15} />}
              disabled={!canUndoHabitat()}
              onClick={() => undoHabitat()}
            >
              Undo
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={<Redo2 size={15} />}
              disabled={!canRedoHabitat()}
              onClick={() => redoHabitat()}
            >
              Redo
            </Button>
          </div>
        </div>
      )}

      <h4>Add to your sanctuary</h4>
      {mode === 'cozy' && (
        <div className="hab-tabs" role="tablist" aria-label="Habitat categories">
          <button
            type="button"
            role="tab"
            aria-selected={cat === 'all'}
            className={`filter ${cat === 'all' ? 'active' : ''}`}
            onClick={() => setCat('all')}
          >
            All
          </button>
          {HABITAT_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={cat === c.id}
              className={`filter ${cat === c.id ? 'active' : ''}`}
              onClick={() => setCat(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      <div className="hab-grid">
        {placeable.map((id) => {
          const def = HABITAT_ITEMS[id];
          if (!def) return null;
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

      <h4>Placed in your clearing ({habitat.objects.length})</h4>
      <ul className="hab-list">
        {habitat.objects.map((o) => {
          const def = HABITAT_ITEMS[o.itemId];
          if (!def) return null;
          const scale = o.scale ?? 1;
          return (
            <li key={o.uid}>
              <HabitatItemArt id={o.itemId} small />
              <span className="hab-item-name">
                <b>{def.name}</b>
                {def.fn === 'food' && <small> · {o.food ?? 0} berries</small>}
                {scale !== 1 && <small> · {Math.round(scale * 100)}%</small>}
              </span>
              {mode === 'cozy' && def.scalable !== false && (
                <label className="hab-scale" title="Resize item">
                  <span>{scale.toFixed(1)}x</span>
                  <input
                    type="range"
                    min={0.7}
                    max={1.5}
                    step={0.1}
                    value={scale}
                    onChange={(e) => setObjectScale(o.uid, Number(e.target.value))}
                  />
                </label>
              )}
              <Button size="sm" variant="ghost" icon={<Move size={15} />} onClick={() => place(o.itemId, o.uid)}>
                Move
              </Button>
              {mode === 'cozy' && def.removable && (
                <Button size="sm" variant="ghost" icon={<Copy size={15} />} onClick={() => duplicateObject(o.uid)}>
                  Copy
                </Button>
              )}
              {def.removable && (
                <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={() => removeObject(o.uid)}>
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
            <Chip tone={c.id === leaderId ? 'butter' : c.staysHome ? 'mint' : 'sky'}>
              {c.id === leaderId ? 'Exploring' : c.staysHome ? 'Home' : 'Adventuring'}
            </Chip>
          </button>
        ))}
      </div>
    </Panel>
  );
}
