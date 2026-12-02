import type { Genome } from '../../types/genetics';
import { mixHex } from '../../utils/color';

/** A tiny flat portrait drawn from the genome (used in HUD, lists and the family tree). */
export function CreatureAvatar({ genome, size = 48, sleeping = false }: { genome: Genome; size?: number; sleeping?: boolean }) {
  const g = genome;
  const body = {
    bean: 'M50 12 C76 12 84 40 84 62 C84 82 70 92 50 92 C30 92 16 82 16 62 C16 40 24 12 50 12 Z',
    puff: 'M50 22 C82 22 92 46 92 64 C92 84 74 92 50 92 C26 92 8 84 8 64 C8 46 18 22 50 22 Z',
    drop: 'M50 6 C64 26 84 46 84 66 C84 84 70 94 50 94 C30 94 16 84 16 66 C16 46 36 26 50 6 Z',
    pear: 'M50 14 C68 14 74 32 76 46 C88 56 90 70 88 78 C84 90 70 94 50 94 C30 94 16 90 12 78 C10 70 12 56 24 46 C26 32 32 14 50 14 Z',
    long: 'M14 56 C14 36 30 30 50 30 C74 30 90 38 90 60 C90 82 74 88 50 88 C28 88 14 80 14 56 Z',
  }[g.body];
  const eyeY = g.body === 'long' ? 54 : g.body === 'puff' ? 54 : 50;
  const earTop = g.body === 'puff' ? 26 : g.body === 'long' ? 34 : g.body === 'drop' ? 30 : 18;
  const sec = g.secondaryColor;
  const ear = (side: -1 | 1) => {
    const x = 50 + side * 22;
    switch (g.ear) {
      case 'round':
        return <circle cx={x} cy={earTop + 2} r={10} fill={g.mainColor} stroke={mixHex(g.mainColor, '#30323A', 0.25)} strokeWidth={1.5} />;
      case 'pointed':
        return <path d={`M${x - 9} ${earTop + 10} L${x + side * 4} ${earTop - 16} L${x + 9} ${earTop + 8} Z`} fill={g.mainColor} stroke={mixHex(g.mainColor, '#30323A', 0.25)} strokeWidth={1.5} />;
      case 'leaf':
        return <path d={`M${x} ${earTop + 10} Q${x + side * 18} ${earTop - 2} ${x + side * 10} ${earTop - 18} Q${x - side * 6} ${earTop - 4} ${x} ${earTop + 10} Z`} fill="#8DCB78" stroke="#5E8A55" strokeWidth={1.5} />;
      case 'floppy':
        return <ellipse cx={x + side * 8} cy={earTop + 18} rx={7} ry={15} transform={`rotate(${side * 30} ${x + side * 8} ${earTop + 18})`} fill={g.mainColor} stroke={mixHex(g.mainColor, '#30323A', 0.25)} strokeWidth={1.5} />;
      case 'feather':
        return <path d={`M${x} ${earTop + 8} q${side * 4} -18 ${side * 14} -20 q${-side * 4} 10 ${-side * 4} 20 z`} fill={sec} />;
      default:
        return null;
    }
  };
  const horn = (side: -1 | 1) => {
    const x = 50 + side * 10;
    if (g.horn === 'none') return null;
    const col = g.horn === 'crystal' ? '#9FE7EA' : g.horn === 'antler' ? '#A3826C' : mixHex(sec, '#F6F1E8', 0.5);
    if (g.horn === 'nub') return <circle cx={x} cy={earTop + 4} r={4} fill={col} />;
    return <path d={`M${x - 3} ${earTop + 8} L${x + side * 3} ${earTop - 10} L${x + 4} ${earTop + 8} Z`} fill={col} stroke="rgba(0,0,0,.15)" />;
  };
  const eyeR = 7;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className="creature-avatar">
      {ear(-1)}
      {ear(1)}
      {horn(-1)}
      {horn(1)}
      <path d={body} fill={g.mainColor} stroke={mixHex(g.mainColor, '#30323A', 0.25)} strokeWidth={2} />
      {(g.pattern === 'belly' || g.pattern === 'spots' || g.pattern === 'freckles' || g.pattern === 'stripes') && <ellipse cx={50} cy={78} rx={18} ry={11} fill={mixHex(sec, '#FFFFFF', 0.2)} />}
      {g.pattern === 'spots' && (
        <>
          <circle cx={30} cy={40} r={5} fill={mixHex(sec, g.mainColor, 0.35)} />
          <circle cx={72} cy={46} r={4} fill={mixHex(sec, g.mainColor, 0.35)} />
        </>
      )}
      {(g.pattern === 'glowmarks' || g.pattern === 'starfreckles') && (
        <>
          <circle cx={50} cy={28} r={4} fill="#F4EEFF" />
          <circle cx={30} cy={70} r={3} fill="#F4EEFF" />
          <circle cx={70} cy={70} r={3} fill="#F4EEFF" />
        </>
      )}
      {sleeping ? (
        <>
          <path d={`M${36 - eyeR} ${eyeY} q${eyeR} 6 ${eyeR * 2} 0`} stroke="#2B2D35" strokeWidth={3} fill="none" strokeLinecap="round" />
          <path d={`M${64 - eyeR} ${eyeY} q${eyeR} 6 ${eyeR * 2} 0`} stroke="#2B2D35" strokeWidth={3} fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx={36} cy={eyeY} rx={eyeR} ry={eyeR * 1.15} fill={g.eyeColor} />
          <ellipse cx={64} cy={eyeY} rx={eyeR} ry={eyeR * 1.15} fill={g.eyeColor2 ?? g.eyeColor} />
          <circle cx={38.5} cy={eyeY - 3} r={2.6} fill="#fff" />
          <circle cx={66.5} cy={eyeY - 3} r={2.6} fill="#fff" />
        </>
      )}
      <ellipse cx={27} cy={eyeY + 11} rx={6} ry={3.5} fill="#F29C9C" opacity={0.5} />
      <ellipse cx={73} cy={eyeY + 11} rx={6} ry={3.5} fill="#F29C9C" opacity={0.5} />
      <path d={`M45 ${eyeY + 12} q5 5 10 0`} stroke="#2B2D35" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      {g.special.includes('sprout') && <path d={`M50 ${earTop - 2} q-8 -8 -12 -4 q6 4 12 4 q6 -8 12 -4 q-6 4 -12 4`} fill="#8DCB78" />}
    </svg>
  );
}
