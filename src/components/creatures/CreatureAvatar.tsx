import type { Genome } from '../../types/genetics';
import { mixHex } from '../../utils/color';

/**
 * Flat portrait in the Oddlings sheet style: a big round head with a cream face mask,
 * huge glossy dark eyes, tiny nose, ears/horns from the genome.
 */
export function CreatureAvatar({ genome, size = 48, sleeping = false }: { genome: Genome; size?: number; sleeping?: boolean }) {
  const g = genome;
  const main = g.mainColor;
  const line = mixHex(main, '#30323A', 0.3);
  const cream = mixHex(g.secondaryColor, '#F7EEE2', 0.55);
  const inner = '#F2B8BF';
  const drop = g.body === 'drop';
  const ear = (side: -1 | 1) => {
    const x = 50 + side * 26;
    switch (g.ear) {
      case 'round':
        return (
          <g>
            <circle cx={x} cy={24} r={11} fill={main} stroke={line} strokeWidth={1.5} />
            <circle cx={x} cy={25} r={6} fill={inner} />
          </g>
        );
      case 'pointed':
        return (
          <g>
            <path d={`M${x - 11} ${34} L${x + side * 6} ${4} L${x + 10} ${30} Z`} fill={main} stroke={line} strokeWidth={1.5} strokeLinejoin="round" />
            <path d={`M${x - 5} ${30} L${x + side * 4} ${12} L${x + 5} ${28} Z`} fill={inner} />
          </g>
        );
      case 'leaf':
        return <path d={`M${x} 34 Q${x + side * 22} 20 ${x + side * 12} 0 Q${x - side * 8} 16 ${x} 34 Z`} fill="#8DCB78" stroke="#5E8A55" strokeWidth={1.5} />;
      case 'floppy':
        return <ellipse cx={x + side * 6} cy={48} rx={8} ry={17} transform={`rotate(${side * 28} ${x + side * 6} 48)`} fill={main} stroke={line} strokeWidth={1.5} />;
      case 'feather':
        return <path d={`M${x} 32 q${side * 6} -22 ${side * 16} -26 q${-side * 4} 12 ${-side * 4} 26 z`} fill={g.secondaryColor} stroke={line} strokeWidth={1} />;
      default:
        return null;
    }
  };
  const horn = (side: -1 | 1) => {
    if (g.horn === 'none') return null;
    const x = 50 + side * 11;
    const col = g.horn === 'crystal' ? '#9FE7EA' : g.horn === 'antler' ? '#4A3328' : mixHex(g.secondaryColor, '#F6F1E8', 0.5);
    if (g.horn === 'nub') return <circle cx={x} cy={20} r={4.5} fill={col} />;
    if (g.horn === 'antler') return <path d={`M${x} 22 q${side * 2} -10 ${-side * 2} -16 M${x - side} 12 l${side * 6} -4`} stroke={col} strokeWidth={3} fill="none" strokeLinecap="round" />;
    return <path d={`M${x - 3} 24 L${x + side * 3} 6 L${x + 4} 24 Z`} fill={col} stroke="rgba(0,0,0,.15)" />;
  };
  const eyeY = drop ? 54 : 52;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className="creature-avatar">
      {ear(-1)}
      {ear(1)}
      {horn(-1)}
      {horn(1)}
      {!drop && g.ear !== 'leaf' && <path d="M40 22 l4 -12 l5 10 l5 -12 l4 13" fill={main} stroke={line} strokeWidth={1.2} strokeLinejoin="round" />}
      <ellipse cx={50} cy={drop ? 56 : 52} rx={drop ? 36 : 38} ry={drop ? 38 : 33} fill={main} stroke={line} strokeWidth={2} />
      <ellipse cx={50} cy={drop ? 64 : 60} rx={25} ry={drop ? 26 : 22} fill={cream} />
      {g.special.includes('sprout') && <path d="M50 22 q-8 -10 -14 -6 q7 5 14 6 q7 -10 14 -6 q-7 5 -14 6" fill="#8DCB78" />}
      {sleeping ? (
        <>
          <path d={`M27 ${eyeY} q8 7 16 0`} stroke="#2B2027" strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <path d={`M57 ${eyeY} q8 7 16 0`} stroke="#2B2027" strokeWidth={3.5} fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx={34} cy={eyeY} rx={12} ry={12.5} fill={mixHex(main, '#3A2632', 0.6)} opacity={0.55} />
          <ellipse cx={66} cy={eyeY} rx={12} ry={12.5} fill={mixHex(main, '#3A2632', 0.6)} opacity={0.55} />
          <ellipse cx={34} cy={eyeY} rx={10} ry={10.5} fill={mixHex(g.eyeColor, '#120E14', 0.55)} />
          <ellipse cx={66} cy={eyeY} rx={10} ry={10.5} fill={mixHex(g.eyeColor2 ?? g.eyeColor, '#120E14', 0.45)} />
          <circle cx={37.5} cy={eyeY - 4} r={3.4} fill="#fff" />
          <circle cx={69.5} cy={eyeY - 4} r={3.4} fill="#fff" />
          <circle cx={31} cy={eyeY + 4} r={1.4} fill="#fff" opacity={0.8} />
          <circle cx={63} cy={eyeY + 4} r={1.4} fill="#fff" opacity={0.8} />
        </>
      )}
      <ellipse cx={24} cy={eyeY + 13} rx={6} ry={3.5} fill="#F29C9C" opacity={0.45} />
      <ellipse cx={76} cy={eyeY + 13} rx={6} ry={3.5} fill="#F29C9C" opacity={0.45} />
      <ellipse cx={50} cy={eyeY + 9} rx={drop ? 5 : 2.6} ry={drop ? 2.4 : 1.8} fill={drop ? '#E9B949' : '#D9826B'} />
      <path d={`M46.5 ${eyeY + 13} q3.5 3 7 0`} stroke="#2B2027" strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </svg>
  );
}
