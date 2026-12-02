import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cozyLifeSaveService } from '../../services/cozyLifeSaveService';
import { SANCTUARY_ENVIRONMENTS } from '../../data/sanctuaries';
import { SHOWCASE_MEDIA } from '../../data/showcaseOddlings';
import { continueGame } from '../../game/core/GameManager';
import { audio } from '../../services/audioService';
import type { CozySanctuaryMeta } from '../../types/save';
import { Check, Copy, Heart, Pencil, Play, Plus, Sparkles, Trash2, X } from 'lucide-react';

function biomeThumb(env: CozySanctuaryMeta['environment']): string {
  if (env === 'mushroom') return SHOWCASE_MEDIA.mushroomGrove;
  if (env === 'crystal') return SHOWCASE_MEDIA.crystalHollow;
  return SHOWCASE_MEDIA.cozySanctuary;
}

export function SanctuariesModal({
  onClose,
  onChanged,
}: {
  onClose: () => void;
  onChanged?: () => void;
}) {
  const nav = useNavigate();
  const [list, setList] = useState<CozySanctuaryMeta[]>(() => cozyLifeSaveService.listSanctuaries());
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const refresh = () => {
    setList(cozyLifeSaveService.listSanctuaries());
    onChanged?.();
  };

  const enterSanctuary = (id: string) => {
    audio.unlock();
    if (continueGame('cozy', id)) {
      nav('/play');
    }
  };

  return (
    <div className="panel-backdrop" style={{ position: 'fixed' }} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="panel panel-wide" style={{ maxWidth: 680 }} role="dialog" aria-modal="true" aria-label="Cozy Life Sanctuaries">
        <header className="panel-header">
          <div className="panel-title">
            <span className="panel-icon">
              <Heart size={20} />
            </span>
            <div>
              <h2>Cozy Life Sanctuaries</h2>
              <p>Each sanctuary keeps its own Oddlings, habitat layout, weather, and discoveries.</p>
            </div>
          </div>
          <div className="panel-actions">
            <button type="button" className="icon-btn" aria-label="Close sanctuaries" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </header>
        <div className="panel-body" style={{ display: 'grid', gap: 14 }}>
          {list.length === 0 ? (
            <div className="empty">
              <p>No Cozy sanctuaries yet. Create your first peaceful world and hatch an Oddling!</p>
            </div>
          ) : (
            <div className="sanctuary-list">
              {list.map((s) => {
                const env = SANCTUARY_ENVIRONMENTS[s.environment] ?? SANCTUARY_ENVIRONMENTS.meadow;
                const isRenaming = renamingId === s.id;
                const isConfirmDelete = confirmDeleteId === s.id;
                return (
                  <article key={s.id} className="sanctuary-row">
                    <img
                      src={biomeThumb(s.environment)}
                      alt={env.name}
                      className="sanctuary-thumb"
                      referrerPolicy="no-referrer"
                    />
                    <div className="sanctuary-info">
                      {isRenaming ? (
                        <form
                          className="rename"
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (draftName.trim()) {
                              cozyLifeSaveService.renameSanctuary(s.id, draftName);
                              setRenamingId(null);
                              refresh();
                            }
                          }}
                        >
                          <input
                            value={draftName}
                            maxLength={32}
                            autoFocus
                            onChange={(e) => setDraftName(e.target.value)}
                          />
                          <button type="submit" className="btn btn-primary btn-sm">
                            <Check size={14} />
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRenamingId(null)}>
                            <X size={14} />
                          </button>
                        </form>
                      ) : (
                        <>
                          <h3>{s.name}</h3>
                          <p>
                            {env.name} · Day {s.dayCount} · {s.creatureCount} Oddling{s.creatureCount === 1 ? '' : 's'} ·{' '}
                            {s.habitatHappiness}% cosy
                          </p>
                        </>
                      )}
                    </div>
                    <div className="sanctuary-actions">
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => enterSanctuary(s.id)}>
                        <Play size={15} />
                        <span>Continue</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        title="Rename sanctuary"
                        onClick={() => {
                          setRenamingId(s.id);
                          setDraftName(s.name);
                          setConfirmDeleteId(null);
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        title="Duplicate sanctuary"
                        onClick={() => {
                          cozyLifeSaveService.duplicateSanctuary(s.id);
                          refresh();
                        }}
                      >
                        <Copy size={14} />
                      </button>
                      {!isConfirmDelete ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Delete sanctuary"
                          onClick={() => setConfirmDeleteId(s.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      ) : (
                        <div className="sanctuary-confirm">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              cozyLifeSaveService.deleteSanctuary(s.id);
                              setConfirmDeleteId(null);
                              refresh();
                            }}
                          >
                            Delete
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDeleteId(null)}>
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <button
            type="button"
            className="btn mode-cta-mint btn-md"
            style={{ width: '100%' }}
            onClick={() => {
              onClose();
              nav('/cozy-setup');
            }}
          >
            {list.length === 0 ? <Sparkles size={16} /> : <Plus size={16} />}
            <span>+ Create New Sanctuary</span>
          </button>
        </div>
      </section>
    </div>
  );
}
