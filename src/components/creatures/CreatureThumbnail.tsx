import React from 'react';
import { CreatureTraits } from '../../types/creature';

interface CreatureThumbnailProps {
  traits: CreatureTraits;
  size?: number;
  locked?: boolean;
  className?: string;
}

/**
 * Lightweight, accurate SVG portrait rendered directly from a creature's traits.
 * Avoids exhausting WebGL contexts across collection/breeding grids.
 */
export const CreatureThumbnail: React.FC<CreatureThumbnailProps> = ({
  traits,
  size = 96,
  locked = false,
  className = '',
}) => {
  const main = locked ? '#CFD4CE' : traits.mainColor;
  const sec = locked ? '#E2E5E0' : traits.secondaryColor;
  const mark = locked ? '#B8BEB7' : traits.markingColor;
  const eyeCol = locked ? '#9EA49D' : traits.eyeColor;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      aria-hidden="true"
    >
      {/* Soft ground shadow */}
      <ellipse cx="60" cy="102" rx="30" ry="7" fill="rgba(48,50,58,0.12)" />

      {/* Wings / Fins behind body */}
      {traits.wingFinStyle === 'small_wings' && (
        <g fill={sec} stroke="rgba(48,50,58,0.14)" strokeWidth="2">
          <ellipse cx="26" cy="64" rx="14" ry="9" transform="rotate(-22 26 64)" />
          <ellipse cx="94" cy="64" rx="14" ry="9" transform="rotate(22 94 64)" />
        </g>
      )}
      {traits.wingFinStyle === 'leaf_wings' && (
        <g fill={locked ? '#C5CAC4' : '#73C288'} stroke="rgba(48,50,58,0.14)" strokeWidth="2">
          <path d="M35 64 Q12 45 18 72 Q28 80 38 70 Z" />
          <path d="M85 64 Q108 45 102 72 Q92 80 82 70 Z" />
        </g>
      )}
      {traits.wingFinStyle === 'rounded_fins' && (
        <g fill={sec}>
          <ellipse cx="28" cy="70" rx="12" ry="6" transform="rotate(-15 28 70)" />
          <ellipse cx="92" cy="70" rx="12" ry="6" transform="rotate(15 92 70)" />
        </g>
      )}
      {traits.wingFinStyle === 'floating_orbs' && (
        <g fill={mark} opacity="0.85">
          <circle cx="24" cy="46" r="5" />
          <circle cx="96" cy="48" r="5" />
          <circle cx="60" cy="20" r="4" />
        </g>
      )}

      {/* Tail peek */}
      {traits.tailStyle === 'fluffy' && <circle cx="92" cy="84" r="10" fill={sec} />}
      {traits.tailStyle === 'long' && (
        <path d="M84 88 Q106 86 102 68" fill="none" stroke={main} strokeWidth="7" strokeLinecap="round" />
      )}
      {traits.tailStyle === 'curly' && (
        <path d="M84 86 Q102 82 98 70 Q92 64 88 72" fill="none" stroke={main} strokeWidth="6" strokeLinecap="round" />
      )}
      {traits.tailStyle === 'leaf' && (
        <path d="M85 84 Q104 72 98 60 Q86 68 85 84 Z" fill={locked ? '#C5CAC4' : '#73C288'} />
      )}

      {/* Ears / Horns */}
      {traits.earHornStyle === 'round_ears' && (
        <g>
          <circle cx="38" cy="36" r="11" fill={main} />
          <circle cx="38" cy="37" r="6" fill={sec} />
          <circle cx="82" cy="36" r="11" fill={main} />
          <circle cx="82" cy="37" r="6" fill={sec} />
        </g>
      )}
      {traits.earHornStyle === 'pointed_ears' && (
        <g>
          <polygon points="32,44 38,20 50,38" fill={main} />
          <polygon points="88,44 82,20 70,38" fill={main} />
        </g>
      )}
      {traits.earHornStyle === 'leaf_ears' && (
        <g fill={locked ? '#C5CAC4' : '#73C288'}>
          <ellipse cx="34" cy="34" rx="12" ry="6" transform="rotate(-35 34 34)" />
          <ellipse cx="86" cy="34" rx="12" ry="6" transform="rotate(35 86 34)" />
        </g>
      )}
      {traits.earHornStyle === 'small_horns' && (
        <g fill={mark}>
          <polygon points="40,38 44,22 50,36" />
          <polygon points="80,38 76,22 70,36" />
        </g>
      )}
      {traits.earHornStyle === 'curved_horns' && (
        <g fill="none" stroke={mark} strokeWidth="5.5" strokeLinecap="round">
          <path d="M42 36 Q32 22 44 18" />
          <path d="M78 36 Q88 22 76 18" />
        </g>
      )}

      {/* Sprout crown */}
      {traits.bodyType === 'sprout' && (
        <g fill={locked ? '#C5CAC4' : '#73C288'}>
          <path d="M60 36 L60 22" stroke={locked ? '#C5CAC4' : '#73C288'} strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="52" cy="20" rx="8" ry="4.5" transform="rotate(-25 52 20)" />
          <ellipse cx="68" cy="20" rx="8" ry="4.5" transform="rotate(25 68 20)" />
        </g>
      )}

      {/* Body silhouette */}
      {traits.bodyType === 'puff' && <circle cx="60" cy="67" r="29" fill={main} />}
      {traits.bodyType === 'blob' && (
        <path d="M60 36 C78 36 88 58 88 76 C88 92 76 96 60 96 C44 96 32 92 32 76 C32 58 42 36 60 36 Z" fill={main} />
      )}
      {traits.bodyType === 'sprout' && (
        <path d="M60 36 C75 36 84 55 83 75 C82 90 73 96 60 96 C47 96 38 90 37 75 C36 55 45 36 60 36 Z" fill={main} />
      )}
      {traits.bodyType === 'hopper' && (
        <g>
          <ellipse cx="60" cy="64" rx="24" ry="28" fill={main} />
          <ellipse cx="42" cy="92" rx="11" ry="6" fill={sec} />
          <ellipse cx="78" cy="92" rx="11" ry="6" fill={sec} />
        </g>
      )}
      {traits.bodyType === 'floatie' && (
        <g>
          <path d="M60 30 C79 30 88 48 86 68 C84 78 72 78 60 78 C48 78 36 78 34 68 C32 48 41 30 60 30 Z" fill={main} />
          <rect x="46" y="76" width="6" height="14" rx="3" fill={sec} />
          <rect x="57" y="77" width="6" height="16" rx="3" fill={sec} />
          <rect x="68" y="76" width="6" height="14" rx="3" fill={sec} />
        </g>
      )}
      {traits.bodyType === 'longling' && (
        <g>
          <ellipse cx="66" cy="76" rx="24" ry="18" fill={sec} />
          <ellipse cx="52" cy="64" rx="23" ry="24" fill={main} />
        </g>
      )}

      {/* Pattern overlays */}
      {!locked && traits.patternStyle === 'spots' && (
        <g fill={mark} opacity="0.8">
          <circle cx="44" cy="52" r="5" />
          <circle cx="75" cy="54" r="4.5" />
          <circle cx="62" cy="82" r="5.5" />
        </g>
      )}
      {!locked && traits.patternStyle === 'stripes' && (
        <g fill={mark} opacity="0.55">
          <rect x="42" y="45" width="36" height="5" rx="2.5" />
          <rect x="38" y="78" width="44" height="5" rx="2.5" />
        </g>
      )}
      {!locked && traits.patternStyle === 'freckles' && (
        <g fill={mark} opacity="0.85">
          <circle cx="42" cy="68" r="2" />
          <circle cx="45" cy="72" r="1.8" />
          <circle cx="78" cy="68" r="2" />
          <circle cx="75" cy="72" r="1.8" />
        </g>
      )}
      {!locked && traits.patternStyle === 'patches' && (
        <ellipse cx="72" cy="54" rx="11" ry="8" fill={mark} opacity="0.72" />
      )}

      {/* Belly */}
      <ellipse cx="60" cy="80" rx="16" ry="11" fill={sec} opacity="0.75" />

      {/* Face (hidden/mysterious if locked) */}
      {locked ? (
        <text
          x="60"
          y="70"
          textAnchor="middle"
          fontSize="24"
          fontWeight="700"
          fill="#777B85"
          fontFamily="Fredoka, sans-serif"
        >
          ?
        </text>
      ) : (
        <g>
          {/* Cheeks */}
          <ellipse cx="43" cy="68" rx="5" ry="3" fill="#F49D9F" opacity="0.7" />
          <ellipse cx="77" cy="68" rx="5" ry="3" fill="#F49D9F" opacity="0.7" />

          {/* Eyes */}
          {traits.eyeStyle === 'sleepy' ? (
            <g stroke={eyeCol} strokeWidth="3" strokeLinecap="round" fill="none">
              <path d="M44 60 Q49 64 54 60" />
              <path d="M66 60 Q71 64 76 60" />
            </g>
          ) : (
            <g>
              <circle
                cx="49"
                cy="60"
                r={traits.eyeStyle === 'tiny' ? 3 : traits.eyeStyle === 'expressive' ? 6 : 4.8}
                fill={eyeCol}
              />
              <circle
                cx="71"
                cy="60"
                r={
                  traits.eyeStyle === 'tiny'
                    ? 3
                    : traits.eyeStyle === 'asymmetrical'
                    ? 3.4
                    : traits.eyeStyle === 'expressive'
                    ? 6
                    : 4.8
                }
                fill={eyeCol}
              />
              <circle cx="50.5" cy="58.2" r="1.6" fill="#FFFFFF" />
              <circle cx="72.5" cy="58.2" r="1.4" fill="#FFFFFF" />
            </g>
          )}

          {/* Little smile */}
          <path
            d="M56 66 Q60 70 64 66"
            fill="none"
            stroke="#30323A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
};
