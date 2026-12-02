import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { Panel, Chip, StatBar, Button } from '../common/ui';
import { CreaturePreview } from '../../three/scenes/PreviewCanvas';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { PERSONALITIES } from '../../data/personalities';
import { describeGenome, growthStage, GROWTH_THRESHOLDS, sourceLabel, specialInfo, STAGE_LABEL } from '../../game/genetics/GeneticTraits';
import { relationshipLevel } from '../../game/creatures/CreatureRelationships';
import { renameCreature, setFollowTarget, setLeader, toggleFavourite, toggleStayHome } from '../../game/creatures/CreatureManager';
import { focusCreature } from '../../game/core/GameManager';
import { pairKey } from '../../utils/ids';
import { AREAS } from '../../data/worldAreas';
import { Star, Crown, Home, Pencil, ArrowLeft, GitBranch, Eye, Footprints } from 'lucide-react';
import { isNameTaken } from '../../game/eggs/EggManager';
import type { GeneKey } from '../../types/genetics';

const GENE_KEY: Record<string, GeneKey> = { Body: 'body', Coat: 'mainColor', Pattern: 'pattern', Eyes: 'eyeColor', Ears: 'ear', Horns: 'horn', Tail: 'tail', Wings: 'wing' };

export function CreatureDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const c = useGame((s) => s.save.creatures[id]);
  const all = useGame((s) => s.save.creatures);
  const rels = useGame((s) => s.save.relationships);
  const leaderId = useGame((s) => s.save.leaderId);
  const mode = useGame((s) => s.save.mode ?? 'story');
  const homeEstablished = useGame((s) => s.save.habitat.established);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  if (!c || !c.named) {
    return (
      <Panel title="Not found" onClose={() => nav('/play/creatures')}>
        <p className="empty">That Oddling could not be found.</p>
      </Panel>
    );
  }
  const p = PERSONALITIES[c.personality];
  const stage = growthStage(c.growth);
  const parents = c.parentIds?.map((pid) => all[pid]).filter(Boolean) ?? [];
  const children = Object.values(all).filter((x) => x.named && x.parentIds?.includes(c.id));
  const others = Object.values(all).filter((x) => x.named && x.id !== c.id);
  const [pa, pb] = parents;
  const nextThreshold = stage === 'hatchling' ? GROWTH_THRESHOLDS.youngling : GROWTH_THRESHOLDS.mature;
  const growthPct = stage === 'mature' ? 100 : (c.growth / nextThreshold) * 100;
  const area = AREAS.find((a) => a.id === c.discoveryArea)?.name ?? 'the meadow';
  return (
    <Panel
      title={c.name}
      subtitle={`${p.label} ${c.species} · ${STAGE_LABEL[stage]} · Generation ${c.generation}`}
      onClose={() => nav('/play')}
      wide
      actions={
        <button className="btn btn-ghost btn-sm" onClick={() => nav('/play/creatures')}>
          <ArrowLeft size={16} />
          <span>All</span>
        </button>
      }
    >
      <div className="detail">
        <div className="detail-left">
          <CreaturePreview genome={c.genome} growth={c.growth} height={240} />
          <div className="detail-actions">
            <Button variant={c.favourite ? 'primary' : 'soft'} size="sm" icon={<Star size={16} fill={c.favourite ? 'currentColor' : 'none'} />} onClick={() => toggleFavourite(c.id)}>
              {c.favourite ? 'Favourite' : 'Favourite'}
            </Button>
            <Button variant="soft" size="sm" icon={<Crown size={16} />} disabled={leaderId === c.id} onClick={() => { setLeader(c.id); nav('/play'); }}>
              {leaderId === c.id ? 'Exploring' : 'Explore as'}
            </Button>
            {mode === 'cozy' && (
              <Button variant="soft" size="sm" icon={<Eye size={16} />} onClick={() => { focusCreature(c.id); nav('/play'); }}>
                Focus
              </Button>
            )}
            {homeEstablished && leaderId !== c.id && (
              <Button variant={c.staysHome ? 'primary' : 'soft'} size="sm" icon={<Home size={16} />} onClick={() => toggleStayHome(c.id)}>
                {c.staysHome ? 'Stays home' : 'Follows you'}
              </Button>
            )}
            {mode === 'cozy' && leaderId !== c.id && (
              <Button variant={c.followTargetId ? 'primary' : 'soft'} size="sm" icon={<Footprints size={16} />} onClick={() => setFollowTarget(c.id, c.followTargetId ? null : 'leader')}>
                {c.followTargetId ? 'Following' : 'Follow along'}
              </Button>
            )}
            <Button variant="ghost" size="sm" icon={<Pencil size={16} />} onClick={() => { setRenaming((r) => !r); setName(c.name); }}>
              Rename
            </Button>
          </div>
          {renaming && (
            <form
              className="rename"
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim() || isNameTaken(name, c.id)) return;
                renameCreature(c.id, name);
                setRenaming(false);
              }}
            >
              <input value={name} maxLength={16} onChange={(e) => setName(e.target.value)} autoFocus />
              <Button type="submit" size="sm">Save</Button>
            </form>
          )}
          <p className="detail-lore">
            {p.emoji} {p.description} Hatched {new Date(c.hatchedAt).toLocaleDateString()} · {c.discovery === 'offspring' ? 'Born at home' : `Found in ${area}`}.
          </p>
        </div>
        <div className="detail-right">
          <h4>Needs</h4>
          <div className="stat-grid">
            <StatBar label="Fullness" value={c.needs.fullness} tone="peach" />
            <StatBar label="Energy" value={c.needs.energy} tone="sky" />
            <StatBar label="Happiness" value={c.needs.happiness} tone="butter" />
            <StatBar label="Comfort" value={c.needs.comfort} tone="lavender" />
          </div>
          <h4>Growth</h4>
          <StatBar label={stage === 'mature' ? 'Fully grown' : `Growing into a ${stage === 'hatchling' ? 'Youngling' : 'Mature Oddling'}`} value={growthPct} tone="mint" />
          <h4>Traits</h4>
          <div className="trait-grid compact">
            {describeGenome(c.genome).map((l) => (
              <div key={l.label} className={`trait ${l.rare ? 'rare' : ''}`}>
                <small>{l.label}</small>
                <b>{l.value}</b>
                {c.inheritance?.sources[GENE_KEY[l.label]] && <em>{sourceLabel(c.inheritance.sources[GENE_KEY[l.label]], pa, pb)}</em>}
              </div>
            ))}
            {c.genome.special.map((s) => (
              <div key={s} className={`trait special ${specialInfo(s).rare ? 'rare' : ''}`}>
                <small>Special</small>
                <b>{specialInfo(s).label}</b>
                <em>{specialInfo(s).description}</em>
              </div>
            ))}
          </div>
          {(parents.length > 0 || children.length > 0) && (
            <>
              <h4>
                Family <button className="link" onClick={() => nav('/play/family')}><GitBranch size={14} /> tree</button>
              </h4>
              <div className="relations">
                {parents.map((x) => (
                  <button key={x.id} className="relation" onClick={() => nav(`/play/creatures/${x.id}`)}>
                    <CreatureAvatar genome={x.genome} size={34} />
                    <span>{x.name}</span>
                    <Chip tone="peach">Parent</Chip>
                  </button>
                ))}
                {children.map((x) => (
                  <button key={x.id} className="relation" onClick={() => nav(`/play/creatures/${x.id}`)}>
                    <CreatureAvatar genome={x.genome} size={34} />
                    <span>{x.name}</span>
                    <Chip tone="mint">Offspring</Chip>
                  </button>
                ))}
              </div>
            </>
          )}
          {others.length > 0 && (
            <>
              <h4>Relationships</h4>
              <div className="relations">
                {others.map((x) => {
                  const v = rels[pairKey(c.id, x.id)] ?? 0;
                  return (
                    <button key={x.id} className="relation" onClick={() => nav(`/play/creatures/${x.id}`)}>
                      <CreatureAvatar genome={x.genome} size={34} />
                      <span>{x.name}</span>
                      <Chip tone={v >= 75 ? 'coral' : v >= 40 ? 'mint' : v >= 15 ? 'sky' : 'cloud'}>{relationshipLevel(v)}</Chip>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}
