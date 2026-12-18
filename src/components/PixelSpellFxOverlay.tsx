import React, { useEffect, useState } from 'react';

export type PixelSpellKind =
  | 'slash'
  | 'shield'
  | 'arcane'
  | 'pierce'
  | 'heal'
  | 'drain'
  | 'breakthrough';

interface SpellPalette {
  core: string;
  mid: string;
  outer: string;
  spark: string;
}

const SPELL_PALETTES: Record<PixelSpellKind, SpellPalette> = {
  slash: { core: '#FFFFFF', mid: '#FB7185', outer: '#DC2626', spark: '#FDE047' },
  shield: { core: '#ECFEFF', mid: '#67E8F9', outer: '#0284C7', spark: '#34D399' },
  arcane: { core: '#FFFFFF', mid: '#D8B4FE', outer: '#7C3AED', spark: '#F0ABFC' },
  pierce: { core: '#FEF08A', mid: '#FB923C', outer: '#DC2626', spark: '#FFFFFF' },
  heal: { core: '#ECFDF5', mid: '#34D399', outer: '#059669', spark: '#67E8F9' },
  drain: { core: '#F5D0FE', mid: '#C084FC', outer: '#4C1D95', spark: '#F43F5E' },
  breakthrough: { core: '#FEF08A', mid: '#F97316', outer: '#991B1B', spark: '#C084FC' },
};

const INK = '#09060E';

export const PixelSpellFxOverlay: React.FC<{
  kind: PixelSpellKind | null;
  triggerKey: string | number;
  className?: string;
}> = ({ kind, triggerKey, className = 'w-16 h-16' }) => {
  const [active, setActive] = useState<boolean>(false);

  useEffect(() => {
    if (!kind) {
      setActive(false);
      return;
    }
    setActive(true);
    const timer = window.setTimeout(() => {
      setActive(false);
    }, 440);
    return () => {
      window.clearTimeout(timer);
    };
  }, [kind, triggerKey]);

  if (!kind || !active) return null;

  const pal = SPELL_PALETTES[kind];

  return (
    <svg
      key={`${kind}-${triggerKey}`}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`animate-clash-shockwave-ring pointer-events-none select-none ${className}`}
    >
      {/* Solid Multi-Point Starburst Core */}
      {(kind === 'slash' || kind === 'breakthrough') && (
        <g>
          <path
            d="M8 50 Q30 12 56 14 Q36 24 14 56 Z"
            fill={pal.outer}
            stroke={INK}
            strokeWidth="2.2"
          />
          <path d="M13 48 Q31 18 51 18 Q35 26 17 51 Z" fill={pal.mid} />
          <polygon
            points="32,12 37,26 52,32 37,38 32,52 27,38 12,32 27,26"
            fill={pal.core}
            stroke={pal.spark}
            strokeWidth="2"
          />
          <polygon points="14,18 20,14 18,22" fill={pal.spark} stroke={INK} strokeWidth="1.2" />
          <polygon points="50,46 56,42 52,52" fill={pal.spark} stroke={INK} strokeWidth="1.2" />
        </g>
      )}

      {kind === 'pierce' && (
        <g>
          <polygon
            points="8,54 44,12 54,20 14,58"
            fill={pal.outer}
            stroke={INK}
            strokeWidth="2.2"
          />
          <polygon points="12,53 45,16 50,20 16,56" fill={pal.core} />
          <polygon
            points="44,8 60,6 54,24 46,16"
            fill={pal.spark}
            stroke={pal.outer}
            strokeWidth="2"
          />
          <polygon points="24,18 30,14 28,24" fill={pal.mid} />
        </g>
      )}

      {kind === 'shield' && (
        <g>
          <polygon
            points="32,6 54,18 54,44 32,58 10,44 10,18"
            fill={pal.outer}
            fillOpacity="0.45"
            stroke={pal.mid}
            strokeWidth="3.4"
          />
          <polygon
            points="32,12 48,21 48,41 32,52 16,41 16,21"
            fill={pal.mid}
            fillOpacity="0.28"
            stroke={pal.core}
            strokeWidth="2"
          />
          <polygon points="32,20 38,32 32,44 26,32" fill={pal.core} stroke={INK} strokeWidth="1.4" />
        </g>
      )}

      {kind === 'heal' && (
        <g>
          <polygon
            points="27,10 37,10 37,27 54,27 54,37 37,37 37,54 27,54 27,37 10,37 10,27 27,27"
            fill={pal.outer}
            stroke={INK}
            strokeWidth="2.2"
          />
          <polygon
            points="29,14 35,14 35,29 50,29 50,35 35,35 35,50 29,50 29,35 14,35 14,29 29,29"
            fill={pal.mid}
          />
          <circle cx="32" cy="32" r="5" fill={pal.core} />
          <polygon points="16,14 19,19 14,22 11,17" fill={pal.spark} />
          <polygon points="48,14 52,18 48,22 44,18" fill={pal.spark} />
        </g>
      )}

      {(kind === 'arcane' || kind === 'drain') && (
        <g>
          <polygon
            points="32,6 39,24 58,32 39,40 32,58 25,40 6,32 25,24"
            fill={pal.outer}
            stroke={INK}
            strokeWidth="2.2"
          />
          <polygon
            points="32,12 37,26 52,32 37,38 32,52 27,38 12,32 27,26"
            fill={pal.mid}
          />
          <circle cx="32" cy="32" r="7" fill={pal.core} stroke={pal.spark} strokeWidth="2" />
        </g>
      )}
    </svg>
  );
};
