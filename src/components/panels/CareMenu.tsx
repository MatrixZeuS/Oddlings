import { useState } from 'react';
import { useGame, updateUI } from '../../game/core/GameState';
import { careAction, renameCreature, sendCreatureToRest, setFollowTarget, setLeader, toggleFavourite } from '../../game/creatures/CreatureManager';
import { focusCreature } from '../../game/core/GameManager';
import { isNameTaken } from '../../game/eggs/EggManager';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { StatBar, Button } from '../common/ui';
import { PERSONALITIES } from '../../data/personalities';
import { Heart, Hand, Apple, X, Info, Star, Pencil, Moon, Footprints, Eye, Crown, Check } from 'lucide-react';
import { relationshipLevel } from '../../game/creatures/CreatureRelationships';
import { pairKey } from '../../utils/ids';
import { useNavigate } from 'react-router-dom';
import { growthStage, STAGE_LABEL } from '../../game/genetics/GeneticTraits';

export function CareMenu() {
  const id = useGame((s) => s.ui.careTarget);
  const mode = useGame((s) => s.save.mode ?? 'story');
  const c = useGame((s) => (id ? s.save.creatures[id] : null));
  const berries = useGame((s) => s.save.inventory.sweetberry);
  const leaderId = useGame((s) => s.save.leaderId);
  const rel = useGame((s) => (id && leaderId ? s.save.relationships[pairKey(id, leaderId)] ?? 0 : 0));
  const leaderName = useGame((s) => (leaderId ? s.save.creatures[leaderId]?.name : ''));
  const nav = useNavigate();
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState('');

  if (!id || !c) return null;
  const p = PERSONALITIES[c.personality];
  const isLeader = id === leaderId;

  return (
    <div className="care card" role="dialog" aria-label={`Care for ${c.name}`}>
      <header className="care-head">
        <CreatureAvatar genome={c.genome} size={52} />
        <div>
          <h3>{c.name}</h3>
          <p>
            {p.label} {c.species} · {STAGE_LABEL[growthStage(c.growth)]}
          </p>
          {!isLeader && (
            <p className="care-rel">
              {leaderName} &amp; {c.name}: <b>{relationshipLevel(rel)}</b>
            </p>
          )}
        </div>
        <div className="care-head-actions">
          {mode === 'cozy' && (
            <>
              <button
                type="button"
                className={`icon-btn ${c.favourite ? 'fav-on' : ''}`}
                aria-label="Toggle favourite"
                title="Favourite"
                onClick={() => toggleFavourite(id)}
              >
                <Star size={16} fill={c.favourite ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Rename Oddling"
                title="Rename"
                onClick={() => {
                  setRenaming((r) => !r);
                  setDraftName(c.name);
                }}
              >
                <Pencil size={15} />
              </button>
            </>
          )}
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => { setRenaming(false); updateUI({ careTarget: null }); }}>
            <X size={18} />
          </button>
        </div>
      </header>

      {renaming && (
        <form
          className="rename"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draftName.trim() || isNameTaken(draftName, id)) return;
            renameCreature(id, draftName);
            setRenaming(false);
          }}
        >
          <input value={draftName} maxLength={16} onChange={(e) => setDraftName(e.target.value)} autoFocus />
          <Button type="submit" size="sm" icon={<Check size={14} />}>
            Save
          </Button>
        </form>
      )}

      <div className="care-stats">
        <StatBar label="Fullness" value={c.needs.fullness} tone="peach" />
        <StatBar label="Energy" value={c.needs.energy} tone="sky" />
        <StatBar label="Happiness" value={c.needs.happiness} tone="butter" />
        {mode === 'cozy' && <StatBar label="Comfort" value={c.needs.comfort} tone="lavender" />}
      </div>

      <div className="care-actions">
        <Button variant="soft" size="sm" icon={<Hand size={16} />} onClick={() => careAction(id, 'pet')}>
          Pet
        </Button>
        {!isLeader && (
          <Button variant="soft" size="sm" icon={<Heart size={16} />} onClick={() => careAction(id, 'play')}>
            Play
          </Button>
        )}
        <Button
          variant="soft"
          size="sm"
          icon={<Apple size={16} />}
          onClick={() => careAction(id, 'feed')}
          disabled={berries <= 0}
          title={berries <= 0 ? 'No sweetberries' : undefined}
        >
          Feed ({berries})
        </Button>
        {mode === 'cozy' && (
          <Button variant="soft" size="sm" icon={<Moon size={16} />} onClick={() => sendCreatureToRest(id)}>
            Rest
          </Button>
        )}
        {mode === 'cozy' && !isLeader && (
          <Button
            variant={c.followTargetId ? 'primary' : 'soft'}
            size="sm"
            icon={<Footprints size={16} />}
            onClick={() => setFollowTarget(id, c.followTargetId ? null : 'leader')}
          >
            {c.followTargetId ? 'Following' : 'Follow'}
          </Button>
        )}
        {mode === 'cozy' && (
          <Button variant="soft" size="sm" icon={<Eye size={16} />} onClick={() => focusCreature(id)}>
            Focus
          </Button>
        )}
        {mode === 'cozy' && !isLeader && (
          <Button variant="soft" size="sm" icon={<Crown size={16} />} onClick={() => setLeader(id)}>
            Explore as
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          icon={<Info size={16} />}
          onClick={() => {
            updateUI({ careTarget: null });
            nav(`/play/creatures/${id}`);
          }}
        >
          Details
        </Button>
      </div>
    </div>
  );
}
