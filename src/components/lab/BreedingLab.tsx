import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSave, useGame } from '../../game/core/GameState';
import { Panel, Button, Chip } from '../common/ui';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { CreaturePreview, EggPreview } from '../../three/scenes/PreviewCanvas';
import { craftOffspringEgg, eligibility, MAX_MATERIALS, pendingOffspringEgg, previewOffspring, validatePair, validateRecipe } from '../../game/genetics/BreedingManager';
import { MATERIALS, MATERIAL_IDS } from '../../data/materials';
import { PERSONALITIES } from '../../data/personalities';
import { growthStage, STAGE_LABEL, mainTraits } from '../../game/genetics/GeneticTraits';
import { ItemIcon } from '../common/ItemIcon';
import { FlaskConical, Minus, Plus, Lock, Sparkles, Egg, Heart, ArrowRightLeft } from 'lucide-react';
import type { Creature } from '../../types/creature';
import type { MaterialId } from '../../types/save';
import type { MaterialRecipe } from '../../game/genetics/InheritanceEngine';
import { audio } from '../../services/audioService';
import { pushToast } from '../../game/core/GameState';

export function BreedingLab() {
  const nav = useNavigate();
  const mode = useGame((s) => s.save.mode ?? 'story');
  const sanctuaryName = useGame((s) => s.save.sanctuary?.name);
  const unlocked = useGame((s) =>
    s.save.mode === 'cozy'
      ? !!s.save.story.flags.lab_unlocked || s.save.habitat.objects.some((o) => o.itemId === 'heart_nest')
      : !!s.save.story.flags.lab_unlocked,
  );
  const creatures = useGame((s) => s.save.creatureOrder.map((id) => s.save.creatures[id]).filter((c): c is Creature => !!c && c.named));
  const inv = useGame((s) => s.save.inventory);
  const pending = useGame(() => pendingOffspringEgg());
  const [aId, setA] = useState<string | null>(null);
  const [bId, setB] = useState<string | null>(null);
  const [picking, setPicking] = useState<'A' | 'B' | null>(null);
  const [recipe, setRecipe] = useState<MaterialRecipe>({});
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const a = creatures.find((c) => c.id === aId) ?? null;
  const b = creatures.find((c) => c.id === bId) ?? null;
  const pairErr = validatePair(a, b);
  const recipeErr = validateRecipe(recipe);
  const total = Object.values(recipe).reduce((s, n) => s + (n ?? 0), 0);
  const preview = useMemo(() => (a && b && !pairErr ? previewOffspring(a, b, recipe) : null), [a, b, recipe, pairErr]);

  if (!unlocked) {
    return (
      <Panel title="Breeding Lab" icon={<Lock size={22} />} onClose={() => nav('/play')}>
        <p className="empty">This place is still a mystery. Keep following the story.</p>
      </Panel>
    );
  }

  const madeEgg = result ? getSave().eggs[result] : null;
  if (madeEgg || pending) {
    const egg = madeEgg ?? pending!;
    const pa = egg.parentIds ? getSave().creatures[egg.parentIds[0]] : null;
    const pb = egg.parentIds ? getSave().creatures[egg.parentIds[1]] : null;
    const homeLabel = mode === 'cozy' ? (sanctuaryName ?? 'your sanctuary') : 'the Mossy Clearing';
    return (
      <Panel title="Breeding Lab" subtitle="Nursery" icon={<FlaskConical size={22} />} onClose={() => nav('/play')}>
        <div className="lab-made">
          <EggPreview appearance={egg.appearance} height={220} />
          <h3 className="lab-made-title">{madeEgg ? 'A new life is taking shape…' : 'An egg is waiting in the Heart Nest'}</h3>
          <p>
            {pa?.name} and {pb?.name}'s egg rests in the Heart Nest in {homeLabel}. Walk there and help it hatch.
          </p>
          <Button variant="primary" size="lg" icon={<Egg size={18} />} onClick={() => nav('/play')}>
            Go to the Heart Nest
          </Button>
        </div>
      </Panel>
    );
  }

  const eligibleCount = creatures.filter((c) => eligibility(c).ok).length;
  const craft = () => {
    setError(null);
    if (!a || !b) return;
    const r = craftOffspringEgg(a.id, b.id, recipe);
    if (!r.ok) {
      setError(r.error);
      audio.denied();
      return;
    }
    audio.hatchBurst();
    pushToast({ title: 'A new life is taking shape…', text: 'The egg is waiting in the Heart Nest.', tone: 'discovery', icon: 'egg' }, 4500);
    setResult(r.egg.id);
  };

  return (
    <Panel title="Breeding Lab" subtitle="Two parents · wild materials · one new life" icon={<FlaskConical size={22} />} onClose={() => nav('/play')} wide>
      {eligibleCount < 2 && (
        <div className="notice">
          <Sparkles size={16} /> You need two <b>mature</b> Oddlings. Care for your little ones — feeding, playing, resting and adventuring all help them grow.
        </div>
      )}
      <div className="lab">
        <ParentSlot label="Parent A" c={a} onPick={() => setPicking('A')} />
        <div className="lab-center">
          {preview ? (
            <>
              <h4>Trait resonance</h4>
              <p className="muted">Each offspring blends both parents. Results are never fully certain.</p>
              <ul className="resonance">
                {preview.lines.map((l) => (
                  <li key={l.gene}>
                    <small>{l.gene}</small>
                    <span>{l.options.map((o) => `${o.label}${l.options.length > 1 ? ` ${Math.round(o.chance * 100)}%` : ''}`).join(' · ')}</span>
                  </li>
                ))}
              </ul>
              {preview.materials.length > 0 && (
                <>
                  <h4>Material influence</h4>
                  <ul className="influences">
                    {preview.materials.flatMap((m) =>
                      m.influences.map((i) => (
                        <li key={m.material + i.label}>
                          <ItemIcon item={m.material} size={16} />
                          <span>{i.label}</span>
                          {i.guaranteed ? <Chip tone="mint">Guaranteed</Chip> : <em>{chanceWord(i.chance)}</em>}
                        </li>
                      )),
                    )}
                  </ul>
                </>
              )}
              <p className="mutation-chance">
                <Sparkles size={14} /> Rare mutation chance: about {Math.round(preview.mutationChance * 100)}%
              </p>
            </>
          ) : (
            <div className="lab-hint">
              <Heart size={28} />
              <p>{a || b ? pairErr : 'Choose two mature Oddlings to see how their traits might combine.'}</p>
            </div>
          )}
        </div>
        <ParentSlot label="Parent B" c={b} onPick={() => setPicking('B')} />
      </div>

      <h4 className="lab-sub">Wild materials <span className="muted">({total}/{MAX_MATERIALS}, at least 1)</span></h4>
      <div className="mat-picker">
        {MATERIAL_IDS.map((m) => {
          const have = inv[m] ?? 0;
          const n = recipe[m] ?? 0;
          const known = have > 0 || n > 0;
          return (
            <div key={m} className={`mat ${n > 0 ? 'on' : ''} ${!known ? 'none' : ''}`}>
              <ItemIcon item={m} size={28} />
              <div>
                <b>{MATERIALS[m].name}</b>
                <small>Have {have}</small>
              </div>
              <div className="stepper">
                <button aria-label={`Less ${MATERIALS[m].name}`} disabled={n <= 0} onClick={() => setRecipe((r) => ({ ...r, [m]: Math.max(0, n - 1) }))}>
                  <Minus size={14} />
                </button>
                <span>{n}</span>
                <button aria-label={`More ${MATERIALS[m].name}`} disabled={n >= have || total >= MAX_MATERIALS} onClick={() => setRecipe((r) => ({ ...r, [m]: n + 1 }))}>
                  <Plus size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="lab-foot">
        <p className="muted">{pairErr ?? recipeErr ?? 'Materials will be used up. The egg will rest in the Heart Nest at home.'}</p>
        <Button variant="primary" size="lg" icon={<Egg size={18} />} disabled={!!pairErr || !!recipeErr} onClick={craft}>
          Create offspring egg
        </Button>
      </div>

      {picking && (
        <div className="picker-backdrop" onPointerDown={(e) => e.target === e.currentTarget && setPicking(null)}>
          <div className="picker card">
            <h3>Choose {picking === 'A' ? 'Parent A' : 'Parent B'}</h3>
            <div className="picker-list">
              {creatures.map((c) => {
                const el = eligibility(c);
                const taken = (picking === 'A' ? bId : aId) === c.id;
                return (
                  <button
                    key={c.id}
                    className="picker-item"
                    disabled={!el.ok || taken}
                    onClick={() => {
                      if (picking === 'A') setA(c.id);
                      else setB(c.id);
                      setPicking(null);
                    }}
                  >
                    <CreatureAvatar genome={c.genome} size={44} />
                    <div>
                      <b>{c.name}</b>
                      <small>{taken ? 'Already chosen' : el.ok ? `${PERSONALITIES[c.personality].label} ${c.species}` : el.reason}</small>
                    </div>
                    {!el.ok && <Lock size={14} />}
                  </button>
                );
              })}
            </div>
            <Button variant="ghost" onClick={() => setPicking(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

function chanceWord(p: number): string {
  if (p >= 0.75) return 'Very likely';
  if (p >= 0.5) return 'Likely';
  if (p >= 0.3) return 'Possible';
  return 'Small chance';
}

function ParentSlot({ label, c, onPick }: { label: string; c: Creature | null; onPick: () => void }) {
  return (
    <div className="parent-slot card">
      <div className="parent-head">
        <span>{label}</span>
        <button className="btn btn-soft btn-sm" onClick={onPick}>
          <ArrowRightLeft size={14} />
          <span>{c ? 'Change' : 'Choose'}</span>
        </button>
      </div>
      {c ? (
        <>
          <CreaturePreview genome={c.genome} growth={c.growth} height={150} />
          <h3>{c.name}</h3>
          <p className="muted">
            {c.species} · {STAGE_LABEL[growthStage(c.growth)]}
          </p>
          <div className="chip-row center">
            <Chip tone="lavender">{PERSONALITIES[c.personality].label}</Chip>
            {mainTraits(c.genome).slice(0, 3).map((t) => (
              <Chip key={t} tone="sky">{t}</Chip>
            ))}
          </div>
        </>
      ) : (
        <button className="parent-empty" onClick={onPick}>
          <Plus size={28} />
          <span>Choose an Oddling</span>
        </button>
      )}
    </div>
  );
}

export type { MaterialId };
