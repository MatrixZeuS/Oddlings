import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { Panel, Chip } from '../common/ui';
import { cozyMaterialGuide, cozyWildEggClues } from '../../game/cozy/CozyDiscoveryManager';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import { SANCTUARY_ENVIRONMENTS } from '../../data/sanctuaries';
import { EggPreview } from '../../three/scenes/PreviewCanvas';
import { ItemIcon } from '../common/ItemIcon';
import { Compass, Egg, Lock, Sparkles } from 'lucide-react';
import { MATERIALS } from '../../data/materials';

export function DiscoverPanel() {
  const nav = useNavigate();
  const save = useGame((s) => s.save);
  const envId = save.sanctuary?.environment ?? 'meadow';
  const env = SANCTUARY_ENVIRONMENTS[envId] ?? SANCTUARY_ENVIRONMENTS.meadow;
  const eggClues = cozyWildEggClues(save);
  const materials = cozyMaterialGuide(save);
  const foundEggs = eggClues.filter((e) => e.status !== 'hidden').length;

  return (
    <Panel
      title="Discoveries & Foraging"
      subtitle={`${env.name} · ${foundEggs}/${eggClues.length} sanctuary eggs discovered`}
      icon={<Compass size={22} />}
      onClose={() => nav('/play')}
      wide
    >
      <h4>
        <Egg size={15} /> Wild Eggs Across the Meadow
      </h4>
      <p className="muted">
        Explore Whispering Meadow with your Oddlings to uncover hidden eggs. Each wild egg can be discovered once per sanctuary.
      </p>
      <div className="discover-egg-grid">
        {eggClues.map((clue) => {
          const def = EGG_DEFINITIONS[clue.definitionId];
          const app = { ...def.appearance, crackSeed: def.appearance.crackSeed ?? 1207 };
          return (
            <article key={clue.definitionId} className={`discover-card ${clue.status}`}>
              <div className="discover-egg-art">
                {clue.status === 'hidden' ? (
                  <div className="discover-mystery">
                    <Egg size={34} />
                  </div>
                ) : (
                  <EggPreview appearance={app} height={96} />
                )}
              </div>
              <div className="discover-egg-body">
                <div className="discover-egg-top">
                  <b>{clue.title}</b>
                  <Chip
                    tone={
                      clue.status === 'hatched'
                        ? 'mint'
                        : clue.status === 'discovered'
                          ? 'butter'
                          : 'cloud'
                    }
                  >
                    {clue.status === 'hatched' ? 'Hatched' : clue.status === 'discovered' ? 'Found' : 'Hidden'}
                  </Chip>
                </div>
                <small className="discover-area">Location: {clue.areaName} · {clue.rarity}</small>
                <p>{clue.status === 'hidden' ? clue.traitHint : clue.lore}</p>
              </div>
            </article>
          );
        })}
      </div>

      <h4>
        <Sparkles size={15} /> Foraging & Breeding Materials
      </h4>
      <div className="material-grid">
        {materials.map((m) => {
          const def = MATERIALS[m.id];
          return (
            <div key={m.id} className={`material-card ${m.discovered ? '' : 'unknown'}`}>
              <div className="material-icon" style={{ background: `${def.color}55` }}>
                {m.discovered ? <ItemIcon item={m.id} size={34} /> : <Lock size={20} />}
              </div>
              <div>
                <h3>{m.name}</h3>
                <p>{m.description}</p>
                <small>
                  Found in {m.foundIn} · In bag: <b>{m.count}</b>
                </small>
                <div className="chip-row">
                  {def.influences.map((inf) => (
                    <Chip key={inf.label} tone="lavender">
                      {inf.label}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
