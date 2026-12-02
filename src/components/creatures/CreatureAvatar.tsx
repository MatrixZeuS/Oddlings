import type { Genome } from '../../types/genetics';
import { mixHex } from '../../utils/color';

/**
 * Expressive 2D character portrait reflecting each Oddling's body silhouette,
 * ears, horns, wing hints, and coat pattern.
 */
export function CreatureAvatar({ genome, size = 48, sleeping = false }: { genome: Genome; size?: number; sleeping?: boolean }) {
  const g = genome;
  const main = g.mainColor;
  const line = mixHex(main, '#30323A', 0.34);
  const cream = mixHex(g.secondaryColor, '#F7EEE2', 0.58);
  const markCol = mixHex(g.secondaryColor, main, 0.28);
  const inner = '#F2B8BF';
  const drop = g.body === 'drop';
  const puff = g.body === 'puff';
  const pear = g.body === 'pear';
  const long = g.body === 'long';

  const ear = (side: -1 | 1) => {
    const x = 50 + side * (long ? 24 : 26);
    switch (g.ear) {
      case 'round':
        return (
          <g>
            <circle cx={x} cy={24} r={11.5} fill={main} stroke={line} strokeWidth={1.6} />
            <circle cx={x} cy={25} r={6.2} fill={inner} />
          </g>
        );
      case 'pointed':
        return (
          <g>
            <path d={`M${x - 11} ${34} L${x + side * 7} ${3} L${x + 10} ${30} Z`} fill={main} stroke={line} strokeWidth={1.6} strokeLinejoin="round" />
            <path d={`M${x - 5} ${30} L${x + side * 4} ${12} L${x + 5} ${28} Z`} fill={inner} />
          </g>
        );
      case 'leaf':
        return (
          <g>
            <path d={`M${x} 34 Q${x + side * 23} 19 ${x + side * 13} 0 Q${x - side * 8} 16 ${x} 34 Z`} fill="#8DCB78" stroke="#5E8A55" strokeWidth={1.5} />
            <path d={`M${x} 31 Q${x + side * 10} 18 ${x + side * 11} 4`} stroke="#5E8A55" strokeWidth={1.1} fill="none" strokeLinecap="round" />
          </g>
        );
      case 'floppy':
        return <ellipse cx={x + side * 7} cy={49} rx={8.5} ry={18} transform={`rotate(${side * 26} ${x + side * 7} 49)`} fill={main} stroke={line} strokeWidth={1.6} />;
      case 'feather':
        return <path d={`M${x} 32 q${side * 7} -22 ${side * 17} -26 q${-side * 4} 12 ${-side * 4} 26 z`} fill={g.secondaryColor} stroke={line} strokeWidth={1.1} />;
      default:
        return null;
    }
  };

  const horn = (side: -1 | 1) => {
    if (g.horn === 'none') return null;
    const x = 50 + side * 11;
    const col =
      g.horn === 'crystal'
        ? '#9FE7EA'
        : g.horn === 'antler'
          ? '#4A3328'
          : g.horn === 'crescent'
            ? mixHex(g.secondaryColor, '#EBD6FF', 0.55)
            : mixHex(g.secondaryColor, '#F6F1E8', 0.5);
    if (g.horn === 'nub') return <circle cx={x} cy={20} r={4.5} fill={col} stroke={line} strokeWidth={1} />;
    if (g.horn === 'antler') return <path d={`M${x} 22 q${side * 2} -10 ${-side * 2} -16 M${x - side} 12 l${side * 6} -4`} stroke={col} strokeWidth={3} fill="none" strokeLinecap="round" />;
    if (g.horn === 'crescent') {
      return (
        <path
          d={`M${x - side * 2} 22 Q${x + side * 11} 12 ${x + side * 1} 2 Q${x + side * 4} 13 ${x + side * 3} 22 Z`}
          fill={col}
          stroke={line}
          strokeWidth={1.1}
        />
      );
    }
    return <path d={`M${x - 3.5} 24 L${x + side * 3} 5 L${x + 4} 24 Z`} fill={col} stroke="rgba(0,0,0,.18)" />;
  };

  const wingHint = (side: -1 | 1) => {
    if (g.wing === 'none') return null;
    const x = 50 + side * 36;
    if (g.wing === 'bat') {
      return (
        <path
          d={`M${x} 54 Q${x + side * 14} 38 ${x + side * 17} 56 Q${x + side * 11} 58 ${x + side * 9} 68 Q${x + side * 4} 63 ${x} 66 Z`}
          fill={mixHex(main, '#291D3D', 0.55)}
          stroke="#C49BFF"
          strokeWidth={1.1}
        />
      );
    }
    if (g.wing === 'cloud') {
      return (
        <g fill="#FFFFFF" stroke="#8FBFE8" strokeWidth={1.1}>
          <circle cx={x + side * 6} cy={56} r={7.5} />
          <circle cx={x + side * 11} cy={52} r={5.5} />
          <circle cx={x + side * 9} cy={62} r={5} />
        </g>
      );
    }
    const fillCol = g.wing === 'feather' ? '#E9F4FA' : g.wing === 'petal' ? '#F6D8E4' : cream;
    return (
      <path
        d={`M${x} 56 Q${x + side * 13} 42 ${x + side * 10} 66 Q${x + side * 4} 70 ${x} 64 Z`}
        fill={fillCol}
        stroke={line}
        strokeWidth={1.2}
      />
    );
  };

  const headPath = () => {
    if (puff) {
      return 'M14 54 C12 36 22 22 36 21 C42 15 58 15 64 21 C78 22 88 36 86 54 C90 67 80 84 64 85 C56 88 44 88 36 85 C20 84 10 67 14 54 Z';
    }
    if (pear) {
      return 'M19 46 C20 26 32 19 50 19 C68 19 80 26 81 46 C89 60 87 82 67 86 C56 89 44 89 33 86 C13 82 11 60 19 46 Z';
    }
    if (long) {
      return 'M16 48 C17 27 31 19 50 19 C69 19 83 27 84 48 C85 64 70 83 50 86 C30 83 15 64 16 48 Z';
    }
    if (drop) {
      return 'M15 56 C15 31 30 17 50 17 C70 17 85 31 85 56 C85 79 71 91 50 91 C29 91 15 79 15 56 Z';
    }
    return 'M13 52 C13 30 28 19 50 19 C72 19 87 30 87 52 C87 74 72 85 50 85 C28 85 13 74 13 52 Z';
  };

  const renderPattern = () => {
    switch (g.pattern) {
      case 'spots':
        return (
          <g fill={markCol} opacity={0.75}>
            <circle cx={29} cy={32} r={4} />
            <circle cx={72} cy={35} r={3.5} />
            <circle cx={65} cy={27} r={2.4} />
          </g>
        );
      case 'stripes':
        return (
          <g stroke={markCol} strokeWidth={3} strokeLinecap="round" opacity={0.75}>
            <path d="M44 21 v8" />
            <path d="M50 19 v10" />
            <path d="M56 21 v8" />
          </g>
        );
      case 'crystalline':
        return (
          <g fill="#D7F4FF" stroke="#6298B5" strokeWidth={0.8} opacity={0.9}>
            <polygon points="50,24 54,30 50,36 46,30" />
            <polygon points="31,34 34,38 31,42 28,38" />
            <polygon points="69,34 72,38 69,42 66,38" />
          </g>
        );
      case 'starfreckles':
        return (
          <g fill="#FFF5B8" opacity={0.9}>
            <circle cx={28} cy={43} r={1.6} />
            <circle cx={33} cy={38} r={1.2} />
            <circle cx={72} cy={43} r={1.6} />
            <circle cx={67} cy={38} r={1.2} />
          </g>
        );
      case 'botanical':
        return (
          <g fill="#7FBF83" opacity={0.85}>
            <ellipse cx={30} cy={34} rx={5} ry={2.5} transform="rotate(-24 30 34)" />
            <ellipse cx={70} cy={34} rx={5} ry={2.5} transform="rotate(24 70 34)" />
          </g>
        );
      case 'glowmarks':
        return (
          <g fill="#FFEFA8" opacity={0.85}>
            <circle cx={50} cy={28} r={3.4} />
            <circle cx={28} cy={40} r={2.2} />
            <circle cx={72} cy={40} r={2.2} />
          </g>
        );
      case 'dusk_runes':
        return (
          <g fill="#D7B8FF" opacity={0.92}>
            <path d="M52 24 a5.5 5.5 0 1 0 0 11 a4.2 4.2 0 1 1 0 -11 Z" />
            <circle cx={29} cy={36} r={2} />
            <circle cx={71} cy={36} r={2} />
          </g>
        );
      case 'cloud_swirl':
        return (
          <g fill="#FFFFFF" opacity={0.82}>
            <ellipse cx={50} cy={27} rx={12} ry={4.2} />
            <ellipse cx={33} cy={35} rx={6} ry={2.8} />
            <ellipse cx={67} cy={35} rx={6} ry={2.8} />
          </g>
        );
      default:
        return null;
    }
  };

  const eyeY = drop ? 54 : long ? 50 : 52;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className="creature-avatar">
      {wingHint(-1)}
      {wingHint(1)}
      {ear(-1)}
      {ear(1)}
      {horn(-1)}
      {horn(1)}
      {!drop && !puff && g.ear !== 'leaf' && (
        <path d="M40 21 l4 -11 l5 9 l5 -11 l4 12" fill={main} stroke={line} strokeWidth={1.2} strokeLinejoin="round" />
      )}
      <path d={headPath()} fill={main} stroke={line} strokeWidth={2} />
      {drop ? (
        <>
          <path d="M23 76 Q32 69 41 77 Q50 69 59 77 Q68 69 77 76 Q68 89 50 90 Q32 89 23 76 Z" fill={cream} opacity={0.92} />
          <ellipse cx={50} cy={61} rx={23} ry={23} fill={cream} />
        </>
      ) : (
        <ellipse cx={50} cy={long ? 61 : 60} rx={long ? 22 : pear ? 26 : 25} ry={long ? 19 : 22} fill={cream} />
      )}
      {renderPattern()}
      {g.special.includes('sprout') && (
        <path d="M50 21 q-8 -10 -14 -6 q7 5 14 6 q7 -10 14 -6 q-7 5 -14 6" fill="#8DCB78" stroke="#5E8A55" strokeWidth={0.9} />
      )}
      {sleeping ? (
        <>
          <path d={`M27 ${eyeY} q8 7 16 0`} stroke="#2B2027" strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <path d={`M57 ${eyeY} q8 7 16 0`} stroke="#2B2027" strokeWidth={3.5} fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx={34} cy={eyeY} rx={11.8} ry={12.3} fill={mixHex(main, '#3A2632', 0.6)} opacity={0.55} />
          <ellipse cx={66} cy={eyeY} rx={11.8} ry={12.3} fill={mixHex(main, '#3A2632', 0.6)} opacity={0.55} />
          <ellipse cx={34} cy={eyeY} rx={9.8} ry={10.3} fill={mixHex(g.eyeColor, '#120E14', 0.55)} />
          <ellipse cx={66} cy={eyeY} rx={9.8} ry={10.3} fill={mixHex(g.eyeColor2 ?? g.eyeColor, '#120E14', 0.45)} />
          <circle cx={37.5} cy={eyeY - 4} r={3.4} fill="#fff" />
          <circle cx={69.5} cy={eyeY - 4} r={3.4} fill="#fff" />
          <circle cx={31} cy={eyeY + 4} r={1.4} fill="#fff" opacity={0.8} />
          <circle cx={63} cy={eyeY + 4} r={1.4} fill="#fff" opacity={0.8} />
        </>
      )}
      <ellipse cx={24} cy={eyeY + 13} rx={6} ry={3.5} fill="#F29C9C" opacity={0.45} />
      <ellipse cx={76} cy={eyeY + 13} rx={6} ry={3.5} fill="#F29C9C" opacity={0.45} />
      {long && (
        <g stroke={line} strokeWidth={1.1} opacity={0.45} strokeLinecap="round">
          <path d={`M24 ${eyeY + 8} l-7 -2`} />
          <path d={`M24 ${eyeY + 11} l-7 1`} />
          <path d={`M76 ${eyeY + 8} l7 -2`} />
          <path d={`M76 ${eyeY + 11} l7 1`} />
        </g>
      )}
      <ellipse cx={50} cy={eyeY + 9} rx={drop ? 5 : 2.6} ry={drop ? 2.4 : 1.8} fill={drop ? '#E9B949' : '#D9826B'} />
      <path d={`M46.5 ${eyeY + 13} q3.5 3 7 0`} stroke="#2B2027" strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </svg>
  );
}
