import React from 'react';

interface OddlingsLogoProps {
  size?: 'sm' | 'lg';
}

export const OddlingsLogo: React.FC<OddlingsLogoProps> = ({ size = 'lg' }) => {
  if (size === 'sm') {
    return (
      <div className="inline-flex items-center gap-2 select-none">
        <svg width="28" height="28" viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="22" r="14" fill="#8ED1B2" stroke="#30323A" strokeWidth="2.2" />
          <path d="M20 8 L20 3" stroke="#30323A" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="15" cy="4" rx="5" ry="2.5" fill="#B8DEC7" stroke="#30323A" strokeWidth="1.8" transform="rotate(-20 15 4)" />
          <ellipse cx="25" cy="4" rx="5" ry="2.5" fill="#B8DEC7" stroke="#30323A" strokeWidth="1.8" transform="rotate(20 25 4)" />
          <circle cx="15" cy="21" r="2.3" fill="#30323A" />
          <circle cx="25" cy="21" r="2.3" fill="#30323A" />
          <path d="M17.5 25.5 Q20 28 22.5 25.5" fill="none" stroke="#30323A" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="font-display font-bold text-lg tracking-tight text-[#30323A]">
          Oddlings
        </span>
      </div>
    );
  }

  return (
    <svg
      width="320"
      height="96"
      viewBox="0 0 320 96"
      role="img"
      aria-label="Oddlings"
      className="max-w-full h-auto"
    >
      {/* Cute Sprout mascot emblem */}
      <g transform="translate(8, 12)">
        <ellipse cx="38" cy="70" rx="22" ry="5" fill="rgba(48,50,58,0.12)" />
        <path d="M38 18 L38 7" stroke="#30323A" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="29" cy="8" rx="8" ry="4" fill="#B8DEC7" stroke="#30323A" strokeWidth="2.4" transform="rotate(-22 29 8)" />
        <ellipse cx="47" cy="8" rx="8" ry="4" fill="#B8DEC7" stroke="#30323A" strokeWidth="2.4" transform="rotate(22 47 8)" />
        <circle cx="38" cy="44" r="24" fill="#8ED1B2" stroke="#30323A" strokeWidth="3" />
        <ellipse cx="38" cy="54" rx="14" ry="9" fill="#FFF7E8" opacity="0.8" />
        <ellipse cx="24" cy="46" rx="4" ry="2.4" fill="#F49D9F" />
        <ellipse cx="52" cy="46" rx="4" ry="2.4" fill="#F49D9F" />
        <circle cx="30" cy="41" r="3.4" fill="#30323A" />
        <circle cx="46" cy="41" r="3.4" fill="#30323A" />
        <circle cx="31.2" cy="39.5" r="1.2" fill="#FFFFFF" />
        <circle cx="47.2" cy="39.5" r="1.2" fill="#FFFFFF" />
        <path d="M34 48 Q38 52 42 48" fill="none" stroke="#30323A" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* Cozy hand-crafted wordmark */}
      <text
        x="86"
        y="62"
        fontFamily="Fredoka, Nunito, sans-serif"
        fontWeight="700"
        fontSize="52"
        letterSpacing="-1"
        fill="#FFFFFF"
        stroke="#30323A"
        strokeWidth="7"
        strokeLinejoin="round"
        style={{ paintOrder: 'stroke fill' }}
      >
        Oddlings
      </text>
    </svg>
  );
};
