import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { Panel } from '../common/ui';
import { CreatureAvatar } from '../creatures/CreatureAvatar';
import { GitBranch } from 'lucide-react';
import type { Creature } from '../../types/creature';

/** Generations laid out in rows; lines connect each Oddling to its real parents. */
export function FamilyTree() {
  const nav = useNavigate();
  const creatures = useGame((s) => s.save.creatureOrder.map((id) => s.save.creatures[id]).filter((c): c is Creature => !!c && c.named));
  const layout = useMemo(() => {
    const byGen = new Map<number, Creature[]>();
    for (const c of creatures) {
      const g = c.generation || 1;
      byGen.set(g, [...(byGen.get(g) ?? []), c]);
    }
    const gens = [...byGen.keys()].sort((a, b) => a - b);
    const W = 760;
    const rowH = 150;
    const pos = new Map<string, { x: number; y: number }>();
    gens.forEach((g, gi) => {
      const row = byGen.get(g)!;
      // place children under their parents' midpoint when possible
      row.sort((a, b) => avgParentX(a) - avgParentX(b));
      row.forEach((c, i) => pos.set(c.id, { x: ((i + 1) / (row.length + 1)) * W, y: 60 + gi * rowH }));
    });
    function avgParentX(c: Creature): number {
      if (!c.parentIds) return 0;
      const xs = c.parentIds.map((p) => pos.get(p)?.x ?? 0);
      return xs.reduce((s, x) => s + x, 0) / xs.length;
    }
    return { pos, gens, W, H: 60 + gens.length * rowH };
  }, [creatures]);
  const offspring = creatures.filter((c) => c.parentIds);
  return (
    <Panel title="Family Tree" subtitle="Every line is a real parent–offspring bond" icon={<GitBranch size={22} />} onClose={() => nav('/play')} wide>
      {offspring.length === 0 && <p className="empty">No offspring yet. Once the Breeding Lab is unlocked, new generations will appear here beneath their parents.</p>}
      <div className="tree-scroll">
        <div className="tree" style={{ width: layout.W, height: layout.H }}>
          <svg width={layout.W} height={layout.H} className="tree-lines" aria-hidden>
            {offspring.map((c) => {
              const to = layout.pos.get(c.id)!;
              const [a, b] = c.parentIds!.map((p) => layout.pos.get(p));
              if (!a || !b) return null;
              const mx = (a.x + b.x) / 2;
              const my = Math.max(a.y, b.y) + 46;
              return (
                <g key={c.id}>
                  <path d={`M${a.x} ${a.y + 30} Q${a.x} ${my} ${mx} ${my}`} />
                  <path d={`M${b.x} ${b.y + 30} Q${b.x} ${my} ${mx} ${my}`} />
                  <path d={`M${mx} ${my} Q${to.x} ${my} ${to.x} ${to.y - 36}`} />
                  <circle cx={mx} cy={my} r={5} />
                </g>
              );
            })}
          </svg>
          {layout.gens.map((g, gi) => (
            <span key={g} className="tree-gen" style={{ top: 60 + gi * 150 - 52 }}>
              Generation {g}
            </span>
          ))}
          {creatures.map((c) => {
            const p = layout.pos.get(c.id)!;
            return (
              <button key={c.id} className="tree-node" style={{ left: p.x, top: p.y }} onClick={() => nav(`/play/creatures/${c.id}`)}>
                <CreatureAvatar genome={c.genome} size={58} />
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}
