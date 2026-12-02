import { useGame } from '../../game/core/GameState';
import { openIslandsModal, travelToIsland } from '../../game/core/GameManager';
import { TRAVEL_ISLANDS } from '../../data/worldAreas';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import { chapterAtLeast } from '../../data/chapters';
import { islandFor } from '../../game/world/WorldManager';
import { Compass, Egg, Lock, MapPin, Sparkles, X } from 'lucide-react';

export function IslandsModal() {
  const open = useGame((s) => s.ui.islandsOpen);
  const mode = useGame((s) => s.save.mode ?? 'story');
  const chapter = useGame((s) => s.save.story.chapterId);
  const eggs = useGame((s) => s.save.eggs);
  const activeArea = useGame((s) => s.ui.activeArea);
  const leaderId = useGame((s) => s.save.leaderId);
  const leaderPos = useGame((s) => (s.save.leaderId ? s.save.creatures[s.save.leaderId]?.position : s.save.world.player));

  if (!open) return null;

  const curIslandKey = leaderPos ? islandFor(leaderPos[0], leaderPos[1]) : 'main';
  void leaderId;

  return (
    <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && openIslandsModal(false)}>
      <div className="modal card islands-modal" role="dialog" aria-label="Travel Islands">
        <div className="panel-head">
          <h2>
            <Compass size={22} /> Skyway Islands
          </h2>
          <button type="button" className="icon-btn" onClick={() => openIslandsModal(false)} aria-label="Close Islands">
            <X size={20} />
          </button>
        </div>
        <p className="islands-intro">
          Fly across the floating islands to explore new landscapes and discover Cloud-Type and Dark-Type Oddling eggs.
        </p>
        <div className="islands-grid">
          {TRAVEL_ISLANDS.map((isl) => {
            const locked = mode !== 'cozy' && !!isl.minChapter && !chapterAtLeast(chapter, isl.minChapter);
            const eggDef = EGG_DEFINITIONS[isl.eggDefId];
            const eggRecord = Object.values(eggs).find((e) => e.definitionId === isl.eggDefId);
            const eggStatus =
              eggRecord?.state === 'hatched'
                ? 'Hatched'
                : eggRecord?.state === 'discovered' || eggRecord?.state === 'hatching'
                  ? 'Found'
                  : 'Hidden';
            const isHere =
              (isl.id === 'cloud_isle' && curIslandKey === 'cloud') ||
              (isl.id === 'shadow_isle' && curIslandKey === 'shadow') ||
              (isl.id === 'mushroom_grove' && activeArea === 'mushroom_grove') ||
              (isl.id === 'crystal_hollow' && activeArea === 'crystal_hollow') ||
              (isl.id === 'whispering_meadow' && curIslandKey === 'main' && activeArea !== 'mushroom_grove' && activeArea !== 'crystal_hollow');

            return (
              <div key={isl.id} className={`island-card ${isHere ? 'here' : ''} ${locked ? 'locked' : ''}`}>
                <div className="island-card-head">
                  <div>
                    <span className="island-badge" style={{ background: `${isl.accent}24`, color: isl.accent }}>
                      <Sparkles size={11} /> {isl.badge}
                    </span>
                    <h3>{isl.name}</h3>
                    <small className="island-sub">{isl.subtitle}</small>
                  </div>
                  {isHere && (
                    <span className="island-here-tag">
                      <MapPin size={12} /> Here
                    </span>
                  )}
                </div>
                <p className="island-desc">{isl.description}</p>
                {eggDef && (
                  <div className="island-egg-row">
                    <Egg size={14} />
                    <span>{eggDef.title}</span>
                    <b className={`egg-status st-${eggStatus.toLowerCase()}`}>{eggStatus}</b>
                  </div>
                )}
                <div className="island-actions">
                  {locked ? (
                    <span className="island-locked-note">
                      <Lock size={13} /> Opens in Chapter 3
                    </span>
                  ) : (
                    <button
                      type="button"
                      className={`btn btn-sm ${isHere ? 'btn-soft' : 'btn-primary'}`}
                      onClick={() => travelToIsland(isl.id)}
                    >
                      {isHere ? 'Land at Gate' : 'Travel Here'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
