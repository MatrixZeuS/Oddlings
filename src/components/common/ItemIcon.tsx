import type { ItemId } from '../../types/save';

/** Small hand-drawn SVG icons for items (no external assets). */
export function ItemIcon({ item, size = 22 }: { item: ItemId; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 32 32', 'aria-hidden': true } as const;
  switch (item) {
    case 'sweetberry':
      return (
        <svg {...common}>
          <circle cx="12" cy="19" r="7" fill="#E9707A" />
          <circle cx="20" cy="18" r="6.5" fill="#D85E6A" />
          <path d="M15 11 q2 -6 8 -5 q-3 4 -8 5z" fill="#6FA77C" />
          <circle cx="10" cy="17" r="1.6" fill="#fff" opacity=".7" />
        </svg>
      );
    case 'moonpetal':
      return (
        <svg {...common}>
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="16" cy="9" rx="4.5" ry="7" fill="#D9CEF1" stroke="#9C7FB8" strokeWidth="1" transform={`rotate(${r} 16 16)`} />
          ))}
          <circle cx="16" cy="16" r="3.4" fill="#FFF6D8" />
        </svg>
      );
    case 'wildseed':
      return (
        <svg {...common}>
          <ellipse cx="16" cy="19" rx="7" ry="9" fill="#A3826C" />
          <path d="M16 10 q4 -7 10 -6 q-4 5 -10 6z" fill="#8DCB78" />
          <path d="M12 16 q4 3 8 0" stroke="#7A5E4A" strokeWidth="1.4" fill="none" />
        </svg>
      );
    case 'crystal_shard':
      return (
        <svg {...common}>
          <path d="M16 3 L23 14 L16 29 L9 14 Z" fill="#8FD3CC" stroke="#3E9AA3" strokeWidth="1.2" />
          <path d="M16 3 L16 29 M9 14 L23 14" stroke="#E6FBFC" strokeWidth="1" opacity=".7" />
        </svg>
      );
    case 'sunstone':
      return (
        <svg {...common}>
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x="15" y="1" width="2" height="6" rx="1" fill="#F0C75E" transform={`rotate(${i * 45} 16 16)`} />
          ))}
          <path d="M16 8 L23 13 L21 22 L11 22 L9 13 Z" fill="#F2A65A" stroke="#C97A2B" strokeWidth="1.2" />
        </svg>
      );
    case 'cloud_bloom':
      return (
        <svg {...common}>
          <path d="M16 30 V18" stroke="#8DB596" strokeWidth="2" />
          <circle cx="12" cy="14" r="5" fill="#F4F5FA" stroke="#BFD9EA" />
          <circle cx="20" cy="13" r="5.5" fill="#F4F5FA" stroke="#BFD9EA" />
          <circle cx="16" cy="9" r="5" fill="#FFFFFF" stroke="#BFD9EA" />
        </svg>
      );
  }
}
