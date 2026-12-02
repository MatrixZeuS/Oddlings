import { useEffect, useMemo, useRef, useState } from 'react';
import { getSave, useGame } from '../../game/core/GameState';
import { confirmName } from '../../game/creatures/CreatureManager';
import { randomName } from '../../game/creatures/CreatureFactory';
import { defaultEggNameSuggestion } from '../../game/cozy/CozyManager';
import { isNameTaken } from '../../game/eggs/EggManager';
import { describeGenome, sourceLabel, specialInfo } from '../../game/genetics/GeneticTraits';
import { PERSONALITIES } from '../../data/personalities';
import { EGG_DEFINITIONS } from '../../data/eggDefinitions';
import { AREAS } from '../../data/worldAreas';
import { MATERIALS } from '../../data/materials';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { Button, Chip } from '../common/ui';
import { Dices, Sparkles, Heart } from 'lucide-react';
import { ItemIcon } from '../common/ItemIcon';
import type { GeneKey } from '../../types/genetics';
import type { MaterialId } from '../../types/save';

const GENE_LABEL: Partial<Record<GeneKey, string>> = { body: 'Body', mainColor: 'Coat', secondaryColor: 'Accents', eyeColor: 'Eyes', pattern: 'Pattern', ear: 'Ears', tail: 'Tail', horn: 'Horns', wing: 'Wings', personality: 'Personality' };

export function RevealCard() {
  const reveal = useGame((s) => s.ui.reveal);
  const c = useGame((s) => (reveal ? s.save.creatures[reveal.creatureId] : null));
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const suggestion = useMemo(() => {
    const s = getSave();
    const creature = reveal ? s.creatures[reveal.creatureId] : null;
    const egg = creature ? s.eggs[creature.eggId] : undefined;
    const taken = Object.values(s.creatures)
      .filter((x) => x.named)
      .map((x) => x.name);
    return defaultEggNameSuggestion(egg?.definitionId, taken, s.mode ?? 'story', randomName);
  }, [reveal?.creatureId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setName('');
    setErr(null);
    const t = window.setTimeout(() => input.current?.focus({ preventScroll: true }), 400);
    return () => window.clearTimeout(t);
  }, [reveal?.creatureId]);
  if (!reveal || !c) return null;
  const save = getSave();
  const egg = save.eggs[c.eggId];
  const def = egg ? EGG_DEFINITIONS[egg.definitionId] : undefined;
  const p = PERSONALITIES[c.personality];
  const isFirst = !save.leaderId;
  const parents = c.parentIds?.map((id) => save.creatures[id]).filter(Boolean) ?? [];
  const [pa, pb] = parents;
  const lines = describeGenome(c.genome);
  const discovery = egg?.kind === 'offspring' ? 'Created offspring' : egg?.kind === 'wild' ? 'Wild discovery' : 'Story discovery';
  const area = AREAS.find((a) => a.id === c.discoveryArea)?.name;
  const submit = () => {
    const n = name.trim() || suggestion;
    if (n.length > 16) return setErr('Please keep it to 16 letters or fewer.');
    if (isNameTaken(n, c.id)) return setErr(`You already have an Oddling called ${n}.`);
    confirmName(c.id, n);
  };
  return (
    <div className="reveal-backdrop">
      <section className={`reveal card ${reveal.family ? 'family' : ''}`} role="dialog" aria-label="New Oddling">
        <div className="reveal-burst" aria-hidden />
        <header className="reveal-head">
          <span className="reveal-kicker">
            <Sparkles size={14} /> {reveal.family ? 'A new generation!' : isFirst ? 'Welcome to the world' : 'A new Oddling!'}
          </span>
          <div className="reveal-hero">
            <CreatureAvatar genome={c.genome} size={86} />
            <div>
              <h2>A little {c.species}</h2>
              <div className="chip-row">
                <Chip tone="lavender">
                  {p.emoji} {p.label}
                </Chip>
                <Chip tone="sky">{discovery}</Chip>
                {def?.rarity && def.rarity !== 'common' && <Chip tone="butter">{def.rarity}</Chip>}
              </div>
              <p className="reveal-lore">{p.description}</p>
            </div>
          </div>
        </header>

        {reveal.family && pa && pb && (
          <div className="family-row">
            <div className="family-parent">
              <CreatureAvatar genome={pa.genome} size={46} />
              <span>{pa.name}</span>
            </div>
            <Heart size={18} className="family-heart" />
            <div className="family-parent">
              <CreatureAvatar genome={pb.genome} size={46} />
              <span>{pb.name}</span>
            </div>
          </div>
        )}

        <div className="trait-grid">
          {lines.map((l) => {
            const key = (Object.entries(GENE_LABEL).find(([, v]) => v === l.label)?.[0] ?? (l.label === 'Coat' ? 'mainColor' : l.label === 'Eyes' ? 'eyeColor' : undefined)) as GeneKey | undefined;
            const src = reveal.family && key ? c.inheritance?.sources[key] : undefined;
            return (
              <div key={l.label} className={`trait ${l.rare ? 'rare' : ''}`}>
                <small>{l.label}</small>
                <b>{l.value}</b>
                {src && <em>{sourceLabel(src, pa, pb)}</em>}
              </div>
            );
          })}
          {c.genome.special.map((s) => {
            const info = specialInfo(s);
            const src = c.inheritance?.specials.find((x) => x.trait === s)?.source;
            return (
              <div key={s} className={`trait special ${info.rare ? 'rare' : ''}`}>
                <small>Special</small>
                <b>{info.label}</b>
                <em>{src ? sourceLabel(src, pa, pb) : info.description}</em>
              </div>
            );
          })}
        </div>

        {reveal.family && c.inheritance && (
          <div className="family-extra">
            {Object.keys(c.inheritance.materials).length > 0 && (
              <div className="family-materials">
                <small>Wild materials</small>
                <div className="chip-row">
                  {Object.entries(c.inheritance.materials).map(([m, n]) => (
                    <Chip key={m} tone="cloud" icon={<ItemIcon item={m as MaterialId} size={16} />}>
                      {MATERIALS[m as MaterialId].name} ×{n}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
            {c.inheritance.mutations.length > 0 && (
              <p className="mutation">
                <Sparkles size={14} /> Rare mutation: {c.inheritance.mutations.join(', ')}
              </p>
            )}
          </div>
        )}

        {!reveal.family && (def || area) && <p className="reveal-meta">{def?.lore ?? `Discovered in ${area}.`}</p>}

        <form
          className="name-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label htmlFor="oddling-name">{isFirst ? 'What shall we call this little one?' : 'What will you name them?'}</label>
          <div className="name-row">
            <input
              id="oddling-name"
              ref={input}
              value={name}
              maxLength={16}
              placeholder={suggestion}
              autoComplete="off"
              onChange={(e) => {
                setName(e.target.value);
                setErr(null);
              }}
            />
            <button type="button" className="icon-btn dice" title="Suggest a name" aria-label="Suggest a random name" onClick={() => setName(randomName(Object.values(getSave().creatures).map((x) => x.name)))}>
              <Dices size={20} />
            </button>
          </div>
          {err && <p className="form-error">{err}</p>}
          <Button type="submit" size="lg" variant="primary">
            {name.trim() ? `Welcome, ${name.trim()}!` : `Welcome, ${suggestion}!`}
          </Button>
        </form>
      </section>
    </div>
  );
}
