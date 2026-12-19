import React, { useEffect, useId, useState } from 'react';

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
  dark: string;
}

const SPELL_PALETTES: Record<PixelSpellKind, SpellPalette> = {
  slash: { core: '#FFFBEB', mid: '#FB7185', outer: '#BE123C', spark: '#FDE047', dark: '#3B0764' },
  shield: { core: '#ECFEFF', mid: '#67E8F9', outer: '#0284C7', spark: '#34D399', dark: '#082F49' },
  arcane: { core: '#F5F3FF', mid: '#22D3EE', outer: '#6D28D9', spark: '#E879F9', dark: '#2E1065' },
  pierce: { core: '#FEF08A', mid: '#FB923C', outer: '#DC2626', spark: '#FFFFFF', dark: '#450A0A' },
  heal: { core: '#ECFDF5', mid: '#34D399', outer: '#0284C7', spark: '#A7F3D0', dark: '#064E3B' },
  drain: { core: '#F5D0FE', mid: '#C084FC', outer: '#4C1D95', spark: '#F43F5E', dark: '#1E1B4B' },
  breakthrough: { core: '#FFFBEB', mid: '#F97316', outer: '#991B1B', spark: '#FDE047', dark: '#3B0764' },
};

const INK = '#09060E';

export const PixelSpellFxOverlay: React.FC<{
  kind: PixelSpellKind | null;
  triggerKey: string | number;
  className?: string;
}> = ({ kind, triggerKey, className = 'w-20 h-20' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [active, setActive] = useState<boolean>(false);

  useEffect(() => {
    if (!kind) {
      setActive(false);
      return;
    }
    setActive(true);
    const timer = window.setTimeout(() => {
      setActive(false);
    }, 660);
    return () => {
      window.clearTimeout(timer);
    };
  }, [kind, triggerKey]);

  if (!kind || !active) return null;

  const pal = SPELL_PALETTES[kind];

  return (
    <svg
      key={`${kind}-${triggerKey}`}
      viewBox="0 0 96 76"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-visible ${className}`}
    >
      <defs>
        <radialGradient id={`ps-ring-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="48%" stopColor={pal.outer} stopOpacity="0" />
          <stop offset="58%" stopColor={pal.core} stopOpacity="0.96" />
          <stop offset="72%" stopColor={pal.mid} stopOpacity="0.86" />
          <stop offset="90%" stopColor={pal.outer} stopOpacity="0.58" />
          <stop offset="100%" stopColor={pal.dark} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Multi-layer solid elliptical pressure shockwave ring (zero blur, perspective scaleX 1.18 / scaleY 0.84) */}
      <g className={kind === 'heal' ? 'sw-primary-gentle' : 'sw-primary-ring'} style={{ transformOrigin: '48px 38px' }}>
        <g transform="translate(48 38) scale(1.18 0.84) translate(-48 -38)">
          <path
            d="M48 8 A30 30 0 1 1 47.9 8 Z M48 22 A16 16 0 1 0 48.1 22 Z"
            fill={pal.dark}
            fillOpacity="0.5"
            fillRule="evenodd"
            transform="translate(1.5 2)"
          />
          <path
            d="M48 7 A31 31 0 1 1 47.9 7 Z M48 23 A15 15 0 1 0 48.1 23 Z"
            fill={`url(#ps-ring-${uid})`}
            fillRule="evenodd"
          />
          <path
            d="M23 28 A28 28 0 0 1 63 13 L60 18 A22 22 0 0 0 28 31 Z"
            fill="#FFFFFF"
            fillOpacity="0.72"
          />
        </g>
      </g>

      {/* Solid Multi-Point Starburst Core + Shards */}
      <g className="sw-core-burst" style={{ transformOrigin: '48px 38px' }}>
        <g transform="translate(16 6)">
          {(kind === 'slash' || kind === 'breakthrough') && (
            <g>
              <path d="M8 50 Q30 12 56 14 Q36 24 14 56 Z" fill={pal.outer} stroke={INK} strokeWidth="2.2" />
              <path d="M13 48 Q31 18 51 18 Q35 26 17 51 Z" fill={pal.mid} />
              <polygon
                points="32,12 37,26 52,32 37,38 32,52 27,38 12,32 27,26"
                fill={pal.core}
                stroke={pal.spark}
                strokeWidth="2"
              />
              <polygon points="10,16 18,12 15,22" fill={pal.spark} />
              <polygon points="50,48 58,43 53,54" fill={pal.spark} />
            </g>
          )}

          {kind === 'pierce' && (
            <g>
              <polygon points="8,54 44,12 54,20 14,58" fill={pal.outer} stroke={INK} strokeWidth="2.2" />
              <polygon points="12,53 45,16 50,20 16,56" fill={pal.core} />
              <polygon points="44,8 60,6 54,24 46,16" fill={pal.spark} stroke={pal.outer} strokeWidth="2" />
              <polygon points="22,18 30,13 27,24" fill={pal.mid} />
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
        </g>
      </g>
    </svg>
  );
};
