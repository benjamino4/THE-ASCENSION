import React, { useId } from 'react';
import type {
  CardRarity,
  CardSpecial,
  SkillCategory,
  SkillEffectType,
  SkillIconKey,
  SkillOriginType,
} from './gameState';
import { CardMiniCrestSvg, CardVectorIllustration } from './components/CardIllustrations';

export { CardMiniCrestSvg };

interface IconProps {
  className?: string;
}

/* ------------------------------------------------------------------ */
/* 1. REAL MINTED METAL/CRYSTAL COIN FOR CORES (2.5D PHYSICAL PRESENCE) */
/* ------------------------------------------------------------------ */

const MILL_ANGLES = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);

export const CoreCoinIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`coinEdge-${uid}`} x1="6" y1="6" x2="29" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A66424" />
          <stop offset="55%" stopColor="#693C14" />
          <stop offset="100%" stopColor="#2A1708" />
        </linearGradient>
        <linearGradient id={`coinRim-${uid}`} x1="4" y1="4" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" />
          <stop offset="0.24" stopColor="#FFD479" />
          <stop offset="0.58" stopColor="#F5B94A" />
          <stop offset="1" stopColor="#B87324" />
        </linearGradient>
        <linearGradient id={`coinWell-${uid}`} x1="6" y1="6" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5C3412" />
          <stop offset="0.55" stopColor="#8B511D" />
          <stop offset="100%" stopColor="#B87324" />
        </linearGradient>
      </defs>

      {/* Solid down-right cast shadow */}
      <circle cx="17.8" cy="18.2" r="12.4" fill="#141117" fillOpacity="0.72" />

      {/* 2.5D Physical Coin Thickness Rim with thick dark enamel outline */}
      <circle cx="16.2" cy="16.4" r="12.3" fill={`url(#coinEdge-${uid})`} stroke="#141117" strokeWidth="1.8" />

      {/* Main Carved Gold/Wood Medallion Face */}
      <circle cx="14.8" cy="14.8" r="12.1" fill={`url(#coinRim-${uid})`} stroke="#141117" strokeWidth="1.6" />
      <path d="M5.5 14.8A9.5 9.5 0 0 1 18.8 6.1" stroke="#FFF6E9" strokeOpacity="0.88" strokeWidth="1.5" strokeLinecap="round" />

      {/* Milled Notches */}
      {MILL_ANGLES.map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = 14.8 + Math.cos(rad) * 10.6;
        const y1 = 14.8 + Math.sin(rad) * 10.6;
        const x2 = 14.8 + Math.cos(rad) * 12;
        const y2 = 14.8 + Math.sin(rad) * 12;
        const isLit = deg >= 165 || deg <= 15;
        return (
          <line
            key={idx}
            x1={x1.toFixed(2)}
            y1={y1.toFixed(2)}
            x2={x2.toFixed(2)}
            y2={y2.toFixed(2)}
            stroke={isLit ? '#FFF6E9' : '#693C14'}
            strokeOpacity={isLit ? 0.78 : 0.7}
            strokeWidth="1.15"
          />
        );
      })}

      {/* Recessed Inner Face Dish */}
      <circle cx="14.8" cy="14.8" r="9.1" fill={`url(#coinWell-${uid})`} stroke="#45250B" strokeWidth="1.1" />
      <path d="M6.6 18.2A9 9 0 0 1 18.2 6.6A8.1 8.1 0 0 0 6.6 18.2Z" fill="#2A1708" fillOpacity="0.62" />

      {/* Central Carved Gold Diamond Emblem */}
      <polygon points="15.8,8.8 20.8,15.6 15.8,22.4 10.8,15.6" fill="#2A1708" fillOpacity="0.68" />
      <polygon points="14.8,7.4 14.8,14.8 9.6,14.8" fill="#FFF6E9" />
      <polygon points="14.8,7.4 20,14.8 14.8,14.8" fill="#FFD479" />
      <polygon points="9.6,14.8 14.8,14.8 14.8,22.2" fill="#F5B94A" />
      <polygon points="14.8,14.8 20,14.8 14.8,22.2" fill="#B87324" />
      <polygon points="14.8,7.4 20,14.8 14.8,22.2 9.6,14.8" stroke="#141117" strokeWidth="1.15" strokeLinejoin="round" />
      <polygon points="14.8,10.8 17.2,14.8 14.8,18.8 12.4,14.8" fill="#FFF6E9" fillOpacity="0.72" />

      {/* Specular Glint */}
      <g className="animate-icon-twinkle">
        <circle cx="9.2" cy="9.2" r="1.25" fill="#FFF6E9" fillOpacity="0.96" />
        <polygon points="9.2,7 9.8,8.6 11.4,9.2 9.8,9.8 9.2,11.4 8.6,9.8 7,9.2 8.6,8.6" fill="#FFF6E9" fillOpacity="0.86" />
      </g>
    </svg>
  );
};

export const CoreShardIcon = CoreCoinIcon;

/* ------------------------------------------------------------------ */
/* 2. REAL HEATER SHIELD (Rank Crest, Stance Badge, Battle Shield FX) */
/* ------------------------------------------------------------------ */

const CREST_PALETTE: Record<
  string,
  {
    rim0: string;
    rim1: string;
    rim2: string;
    rim3: string;
    field0: string;
    field1: string;
    field2: string;
    accent: string;
    glyphLabel: string;
  }
> = {
  E: {
    rim0: '#FFF6E9',
    rim1: '#C8B8D8',
    rim2: '#7D6C91',
    rim3: '#3A2E47',
    field0: '#352A40',
    field1: '#231C2A',
    field2: '#17121D',
    accent: '#B8A9C9',
    glyphLabel: 'E',
  },
  D: {
    rim0: '#FFF6E9',
    rim1: '#FFD479',
    rim2: '#F5B94A',
    rim3: '#8B511D',
    field0: '#5C3814',
    field1: '#331F0E',
    field2: '#1C1108',
    accent: '#FFD479',
    glyphLabel: 'D',
  },
  C: {
    rim0: '#FFF6E9',
    rim1: '#9CE3FB',
    rim2: '#6BCBEF',
    rim3: '#1D628B',
    field0: '#1D5275',
    field1: '#14334C',
    field2: '#0D1E2E',
    accent: '#6BCBEF',
    glyphLabel: 'C',
  },
  B: {
    rim0: '#FFF6E9',
    rim1: '#A7F3D0',
    rim2: '#3DDC97',
    rim3: '#157A54',
    field0: '#145C44',
    field1: '#113A2E',
    field2: '#0A221C',
    accent: '#3DDC97',
    glyphLabel: 'B',
  },
  A: {
    rim0: '#FFF6E9',
    rim1: '#FF8FA3',
    rim2: '#F26B7A',
    rim3: '#8C273A',
    field0: '#6E2233',
    field1: '#3D1520',
    field2: '#220C14',
    accent: '#FF8FA3',
    glyphLabel: 'A',
  },
  S: {
    rim0: '#FFF6E9',
    rim1: '#FFD479',
    rim2: '#F5B94A',
    rim3: '#9A4B24',
    field0: '#4F283A',
    field1: '#2B1826',
    field2: '#180E17',
    accent: '#FFD479',
    glyphLabel: 'S',
  },
  ASCENDED: {
    rim0: '#FFF6E9',
    rim1: '#FFD479',
    rim2: '#FF8FA3',
    rim3: '#3DDC97',
    field0: '#452459',
    field1: '#251836',
    field2: '#150E20',
    accent: '#FFD479',
    glyphLabel: '✦',
  },
};

export const RankCrestShield: React.FC<{ rank: string; className?: string }> = ({
  rank,
  className = 'w-11 h-12',
}) => {
  const uid = useId().replace(/:/g, '');
  const p = CREST_PALETTE[rank] ?? CREST_PALETTE.E;
  const isBOrHigher = rank === 'B' || rank === 'A' || rank === 'S' || rank === 'ASCENDED';
  const isAOrHigher = rank === 'A' || rank === 'S' || rank === 'ASCENDED';
  const isSOrAscended = rank === 'S' || rank === 'ASCENDED';
  const isAscended = rank === 'ASCENDED';

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 48 54" fill="none" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={`heaterRim-${uid}`} x1="4" y1="3" x2="44" y2="51" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.rim0} />
            <stop offset="0.32" stopColor={p.rim1} />
            <stop offset="0.7" stopColor={p.rim2} />
            <stop offset="100%" stopColor={p.rim3} />
          </linearGradient>
          <linearGradient id={`heaterField-${uid}`} x1="8" y1="6" x2="40" y2="47" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.field0} />
            <stop offset="0.52" stopColor={p.field1} />
            <stop offset="100%" stopColor={p.field2} />
          </linearGradient>
        </defs>

        {isAOrHigher && (
          <>
            <polygon points="6,14 1,9 4,21" fill={p.rim1} stroke="#141117" strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="42,14 47,9 44,21" fill={p.rim2} stroke="#141117" strokeWidth="1.5" strokeLinejoin="round" />
          </>
        )}
        {isSOrAscended && (
          <polygon points="24,0 28.5,6 24,8.5 19.5,6" fill={isAscended ? '#3DDC97' : '#FFD479'} stroke="#141117" strokeWidth="1.2" />
        )}

        {/* Solid down-right cast shadow */}
        <path
          d="M25.8 5.2C19.6 8 12.4 8.4 7 7L8.3 26.2C9.8 37.8 16.6 46.7 25.8 52.4C35 46.7 41.8 37.8 43.3 26.2L44.6 7C39.2 8.4 32 8 25.8 5.2Z"
          fill="#141117"
          fillOpacity="0.82"
        />
        {/* Enamel pin dark outer outline */}
        <path
          d="M24 3C17.8 5.8 10.6 6.2 5.2 4.8L6.5 24C8 35.6 14.8 44.5 24 50.2C33.2 44.5 40 35.6 41.5 24L42.8 4.8C37.4 6.2 30.2 5.8 24 3Z"
          fill={`url(#heaterRim-${uid})`}
          stroke="#141117"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Painted crest inner field */}
        <path
          d="M24 6.5C18.3 8.9 11.8 9.2 7.4 8.1L8.6 23.8C9.9 34.1 16 42 24 46.8C32 42 38.1 34.1 39.4 23.8L40.6 8.1C36.2 9.2 29.7 8.9 24 6.5Z"
          fill={`url(#heaterField-${uid})`}
          stroke="#141117"
          strokeWidth="1.4"
        />
        <ellipse cx="24" cy="24" rx="10" ry="12" fill={p.accent} fillOpacity="0.24" />
        <polygon points="8,16 26,6 34,10 10,25" fill="#FFF6E9" fillOpacity="0.18" />
        {isBOrHigher && (
          <>
            <circle cx="4.5" cy="27" r="1.8" fill={p.rim1} stroke="#141117" strokeWidth="0.9" />
            <circle cx="43.5" cy="27" r="1.8" fill={p.rim2} stroke="#141117" strokeWidth="0.9" />
          </>
        )}
        <circle cx="11" cy="10.8" r="1.4" fill="#FFF6E9" stroke="#141117" strokeWidth="0.6" />
        <circle cx="37" cy="10.8" r="1.4" fill={p.rim1} stroke="#141117" strokeWidth="0.6" />
      </svg>
      <span
        className="rpg-display-font absolute inset-0 z-20 flex items-center justify-center pb-0.5 text-[16px] font-black tracking-tight text-[#FFF6E9]"
        style={{ textShadow: '0 2px 0 #141117' }}
      >
        {p.glyphLabel}
      </span>
    </div>
  );
};

export const HeroRankCrestSvg: React.FC<{
  rank: string;
  eliteAura?: boolean;
  className?: string;
}> = ({ rank, eliteAura = false, className = 'w-20 h-22' }) => {
  const uid = useId().replace(/:/g, '');
  const p = CREST_PALETTE[rank] ?? CREST_PALETTE.E;
  const isBOrHigher = rank === 'B' || rank === 'A' || rank === 'S' || rank === 'ASCENDED';
  const isAOrHigher = rank === 'A' || rank === 'S' || rank === 'ASCENDED';
  const isSOrAscended = rank === 'S' || rank === 'ASCENDED';
  const isAscended = rank === 'ASCENDED';
  const showAura = eliteAura || isBOrHigher;

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 120 128" fill="none" className="relative z-10 w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={`heroMetal-${uid}`} x1="16" y1="8" x2="104" y2="118" gradientUnits="userSpaceOnUse">
            <stop stopColor={p.field0} />
            <stop offset="0.38" stopColor={p.field1} />
            <stop offset="0.8" stopColor={p.field2} />
            <stop offset="1" stopColor="#030308" />
          </linearGradient>
          <linearGradient id={`heroEdge-${uid}`} x1="16" y1="8" x2="104" y2="118" gradientUnits="userSpaceOnUse">
            <stop stopColor={p.rim0} />
            <stop offset="0.32" stopColor={p.rim1} />
            <stop offset="0.68" stopColor={p.rim2} />
            <stop offset="1" stopColor={p.rim3} />
          </linearGradient>
          <radialGradient id={`heroCore-${uid}`} cx="44%" cy="40%" r="54%">
            <stop offset="0%" stopColor={p.accent} stopOpacity="0.68" />
            <stop offset="60%" stopColor={p.rim2} stopOpacity="0.26" />
            <stop offset="100%" stopColor="#070812" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Cast AO shadow polygon */}
        <path
          d="M63 15C47 22 32 23 20 20L23 65C26.5 92.5 42 111.5 63 123C84 111.5 99.5 92.5 103 65L106 20C94 23 79 22 63 15Z"
          fill="#010206"
          fillOpacity="0.92"
        />

        {/* Ascended floating rune crown */}
        {isAscended && (
          <g>
            <polygon points="38,14 48,3 60,11 72,3 82,14 75,18 45,18" fill="#67E8F9" stroke="#FFFFFF" strokeWidth="1.2" />
            <polygon points="60,0 64,6 60,11 56,6" fill="#FEF3C7" />
          </g>
        )}

        {/* Wing / Horn Sigils for A, S, Ascended */}
        {isAOrHigher ? (
          <>
            <path d="M18 32L2 14L9 44L22 50Z" fill={p.rim2} stroke={p.rim0} strokeWidth="1.2" />
            <path d="M102 32L118 14L111 44L98 50Z" fill={p.rim1} stroke={p.rim0} strokeWidth="1.2" />
            <path d="M22 64L6 70L16 88L27 83Z" fill={p.field0} stroke={p.accent} strokeWidth="1.1" />
            <path d="M98 64L114 70L104 88L93 83Z" fill={p.field0} stroke={p.accent} strokeWidth="1.1" />
          </>
        ) : (
          <>
            <path d="M18 34L6 24L11 45L22 51Z" fill={p.field1} stroke={p.rim1} strokeOpacity="0.65" strokeWidth="1.1" />
            <path d="M102 34L114 24L109 45L98 51Z" fill={p.field1} stroke={p.rim2} strokeOpacity="0.65" strokeWidth="1.1" />
          </>
        )}

        {/* S-Rank / Ascended top crest horn jewel */}
        <polygon
          points="60,2 70,15 60,21 50,15"
          fill={isSOrAscended ? p.rim1 : p.field0}
          stroke={p.rim0}
          strokeWidth="1.3"
        />

        {/* Main Shield Armor */}
        <path
          d="M60 12C44 19 29 20 17 17L20 62C23.5 89.5 39 108.5 60 120C81 108.5 96.5 89.5 100 62L103 17C91 20 76 19 60 12Z"
          fill={`url(#heroMetal-${uid})`}
          stroke={`url(#heroEdge-${uid})`}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M60 22C47 27.5 34.5 28.5 26 26.5L28.5 61C31.5 83.2 43.8 98.4 60 107.6C76.2 98.4 88.5 83.2 91.5 61L94 26.5C85.5 28.5 73 27.5 60 22Z"
          fill={`url(#heroCore-${uid})`}
          stroke={p.accent}
          strokeOpacity="0.72"
          strokeWidth="1.4"
        />
        <polygon points="24,42 74,21 90,29 27,64" fill="#FFFFFF" fillOpacity="0.18" />
        <path d="M27 48L39 54L34 62M93 58L82 54L86 45M60 107V91L54 84" stroke={p.rim0} strokeOpacity="0.45" strokeWidth="1.3" />

        {/* Elite / B+ Aura Halo Ring */}
        {showAura && (
          <g>
            <circle cx="60" cy="63" r="54" stroke="#FDE68A" strokeOpacity="0.48" strokeWidth="1.6" strokeDasharray="5 4" />
            <circle cx="60" cy="63" r="49" stroke="#C084FC" strokeOpacity="0.42" strokeWidth="1.2" />
            <circle cx="9" cy="56" r="2.6" fill={p.accent} />
            <circle cx="111" cy="56" r="2.6" fill={p.rim1} />
            <circle cx="34" cy="112" r="2.3" fill={p.rim2} />
            <circle cx="86" cy="112" r="2.3" fill={p.rim0} />
          </g>
        )}

        <circle cx="31" cy="31" r="2.2" fill={p.rim0} />
        <circle cx="89" cy="31" r="2.2" fill={p.rim0} />
        <circle cx="60" cy="23" r="2.4" fill={p.accent} />
      </svg>
      <span className="rpg-engraved-title absolute inset-0 z-20 flex items-center justify-center pt-1 text-[32px] font-black tracking-tight text-[#F8FAFC]">
        {p.glyphLabel}
      </span>
    </div>
  );
};

export const ShieldBarrierFxSvg: React.FC<{ tint?: 'cyan' | 'gold'; className?: string }> = ({
  tint = 'cyan',
  className = 'w-16 h-18',
}) => {
  const rim = tint === 'gold' ? '#FDE68A' : '#67E8F9';
  const mid = tint === 'gold' ? '#F59E0B' : '#06B6D4';
  const dark = tint === 'gold' ? '#78350F' : '#083344';
  return (
    <svg viewBox="0 0 64 72" fill="none" className={className} aria-hidden="true">
      <path
        d="M32 3C23 7.5 13 8 5 6L7.5 32.5C9.5 48.5 19.2 60.5 32 68.5C44.8 60.5 54.5 48.5 56.5 32.5L59 6C51 8 41 7.5 32 3Z"
        fill={dark}
        fillOpacity="0.72"
        stroke={rim}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M32 8C24.5 11.5 16 12 10 10.5L12 31.8C13.6 44.5 21.5 54.5 32 61.5C42.5 54.5 50.4 44.5 52 31.8L54 10.5C48 12 39.5 11.5 32 8Z"
        fill={mid}
        fillOpacity="0.34"
      />
      <polygon points="32,14 42,20 42,32 32,38 22,32 22,20" fill={rim} fillOpacity="0.28" stroke={rim} strokeOpacity="0.75" strokeWidth="1" />
      <polygon points="21,33 31,39 31,50 21,55 13,44" fill={mid} fillOpacity="0.28" stroke={rim} strokeOpacity="0.55" strokeWidth="0.9" />
      <polygon points="43,33 51,44 43,55 33,50 33,39" fill={mid} fillOpacity="0.28" stroke={rim} strokeOpacity="0.55" strokeWidth="0.9" />
      <polygon points="10,16 32,8 40,12 12,26" fill="#FFFFFF" fillOpacity="0.34" />
      <polygon points="32,20 39,28 32,40 25,28" fill="#FFFFFF" fillOpacity="0.65" />
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* 3. REAL CROSSED GREATSWORDS & TACTICAL EMBLEMS                     */
/* ------------------------------------------------------------------ */

export const ArenaDuelEmblem: React.FC<IconProps> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="gsBladeIvory" x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFDF8" />
        <stop offset="0.52" stopColor="#F5ECD8" />
        <stop offset="100%" stopColor="#CFC4B2" />
      </linearGradient>
      <linearGradient id="gsBladeGold" x1="38" y1="6" x2="10" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF7DE" />
        <stop offset="0.48" stopColor="#FFD479" />
        <stop offset="100%" stopColor="#D6952A" />
      </linearGradient>
    </defs>
    {/* Subtle solid cast shadow */}
    <path d="M9 8.5L15.5 10.2L34 28.7L29.5 33.2L11 14.7L9 8.5Z" fill="#0B1C12" fillOpacity="0.48" />
    <path d="M39 8.5L32.5 10.2L14 28.7L18.5 33.2L37 14.7L39 8.5Z" fill="#0B1C12" fillOpacity="0.48" />

    {/* Left-to-right broadsword */}
    <path
      d="M7 6L13.8 7.8L31.5 25.5L26.5 30.5L8.8 12.8L7 6Z"
      fill="url(#gsBladeIvory)"
      stroke="#141117"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path d="M12.2 11.2L26.8 25.8" stroke="#8C7E6A" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M23.5 31.8L32.8 22.5L35 24.7L25.7 34Z" fill="#F5B94A" stroke="#141117" strokeWidth="2.1" strokeLinejoin="round" />
    <path d="M30.5 29.8L36.2 35.5" stroke="#141117" strokeWidth="5.4" strokeLinecap="round" />
    <path d="M30.5 29.8L36.2 35.5" stroke="#7A4A16" strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="37.2" cy="36.5" r="2.7" fill="#FFD479" stroke="#141117" strokeWidth="1.9" />

    {/* Right-to-left broadsword */}
    <path
      d="M37 6L30.2 7.8L12.5 25.5L17.5 30.5L35.2 12.8L37 6Z"
      fill="url(#gsBladeGold)"
      stroke="#141117"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path d="M31.8 11.2L17.2 25.8" stroke="#9A6216" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M20.5 31.8L11.2 22.5L9 24.7L18.3 34Z" fill="#FFF6E9" stroke="#141117" strokeWidth="2.1" strokeLinejoin="round" />
    <path d="M13.5 29.8L7.8 35.5" stroke="#141117" strokeWidth="5.4" strokeLinecap="round" />
    <path d="M13.5 29.8L7.8 35.5" stroke="#5B351A" strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="6.8" cy="36.5" r="2.7" fill="#FFD479" stroke="#141117" strokeWidth="1.9" />

    {/* Center glint */}
    <path d="M22 13L23.5 17.5L28 19L23.5 20.5L22 25L20.5 20.5L16 19L20.5 17.5L22 13Z" fill="#FFFDF8" stroke="#141117" strokeWidth="1.1" strokeLinejoin="round" />
  </svg>
);

export const ArenaShieldSwordsIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M16 4.2C11.8 6.2 7.8 6.4 5.2 5.4L6.2 16.2C7.2 22.4 10.8 26.6 16 29.4C21.2 26.6 24.8 22.4 25.8 16.2L26.8 5.4C24.2 6.4 20.2 6.2 16 4.2Z"
      fill="currentColor"
      fillOpacity="0.28"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path d="M5.5 4.5L23.5 22.5M19.5 24.5L25.5 18.5M22 22L27 27" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M26.5 4.5L8.5 22.5M12.5 24.5L6.5 18.5M10 22L5 27" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="16" cy="15.5" r="2.8" fill="currentColor" />
  </svg>
);

export const StrikeSwordIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="strikeBlade" x1="6" y1="4" x2="25" y2="25" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F8FAFC" />
        <stop offset="0.45" stopColor="#FCA5A5" />
        <stop offset="100%" stopColor="#EF4444" />
      </linearGradient>
    </defs>
    <path d="M5 20C9 26 18 28 27 22" stroke="#FCA5A5" strokeOpacity="0.7" strokeWidth="1.8" strokeLinecap="round" />
    {/* Serrated blade edge with crisp sawtooth notches */}
    <path
      d="M25.5 3.5L19.5 6.2L18.4 8.6L16.3 8.4L15.1 11.2L12.9 11L11.7 13.8L9.6 13.6L9.5 16.4L13.6 20.4L23.8 10.2L25.5 3.5Z"
      fill="url(#strikeBlade)"
      stroke="#FEF2F2"
      strokeWidth="1.15"
      strokeLinejoin="round"
    />
    <path d="M21.5 7.5L12.5 16.5" stroke="#7F1D1D" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M8 15L15 22L13.5 23.5L6.5 16.5Z" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="0.8" />
    <path d="M10.5 19.5L5.5 24.5" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
    <polygon points="4.5,23.5 6.5,25.5 4.5,27.5 2.5,25.5" fill="#FDE68A" />
  </svg>
);

export const GuardShieldIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="guardHeater" x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="0.5" stopColor="#0891B2" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    <g transform="rotate(-6 16 16)">
      <path
        d="M16 4C11.8 6.2 7.5 6.5 5 5.4L6 16.2C7 22.8 10.8 27.2 16 30C21.2 27.2 25 22.8 26 16.2L27 5.4C24.5 6.5 20.2 6.2 16 4Z"
        fill="url(#guardHeater)"
        fillOpacity="0.34"
        stroke="#67E8F9"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M16 8C12.8 9.6 9.8 9.8 8 9L8.8 16C9.6 20.8 12.4 24 16 26C19.6 24 22.4 20.8 23.2 16L24 9C22.2 9.8 19.2 9.6 16 8Z"
        fill="#082F49"
        stroke="#A5F3FC"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
      <polygon points="16,12 19.5,16.5 16,21.5 12.5,16.5" fill="#67E8F9" fillOpacity="0.72" />
    </g>
  </svg>
);

export const ChannelEyeIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <circle cx="16" cy="16" r="12.5" fill="#2A1E36" stroke="#141117" strokeWidth="2.2" />
    <circle cx="16" cy="16" r="9.5" fill="#3A284C" stroke="#B8A9C9" strokeOpacity="0.48" strokeWidth="1.2" />
    <path
      d="M16 5.5L18.8 13.2L26.5 16L18.8 18.8L16 26.5L13.2 18.8L5.5 16L13.2 13.2L16 5.5Z"
      fill="#3DDC97"
      stroke="#141117"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <polygon points="16,7.5 16,16 13.2,13.2" fill="#FFF6E9" fillOpacity="0.9" />
    <circle cx="16" cy="16" r="2.5" fill="#FFD479" stroke="#141117" strokeWidth="1" />
  </svg>
);

export const SpecialIcon: React.FC<{ special: CardSpecial; className?: string }> = ({
  special,
  className = 'w-6 h-6',
}) => {
  switch (special) {
    case 'Heal':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="12.5" fill="#064E3B" fillOpacity="0.5" stroke="#34D399" strokeWidth="1.6" />
          <path d="M16 8L19 13L24 16L19 19L16 24L13 19L8 16L13 13L16 8Z" fill="#6EE7B7" stroke="#ECFEFF" strokeWidth="1" />
          <circle cx="16" cy="16" r="2.2" fill="#FFFFFF" />
        </svg>
      );
    case 'Shield':
      return <ShieldBarrierFxSvg tint="cyan" className={className} />;
    case 'Double Attack':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M5 23C10 27 21 26 27 19" stroke="#F59E0B" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M8 6L13 7.5L23 17.5L20 20.5L10 10.5L8 6Z" fill="#FCA5A5" stroke="#FFF" strokeWidth="0.9" />
          <path d="M24 6L19 7.5L9 17.5L12 20.5L22 10.5L24 6Z" fill="#C4B5FD" stroke="#FFF" strokeWidth="0.9" />
          <polygon points="16,12 18,16 16,20 14,16" fill="#FDE68A" />
        </svg>
      );
    case 'Steal':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="12" fill="#2E1065" fillOpacity="0.6" stroke="#C4B5FD" strokeWidth="1.4" />
          <path d="M8 21C11 12 20 12 23 8" stroke="#A78BFA" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="24,6 25,13 19,10" fill="#67E8F9" />
          <circle cx="10" cy="21" r="3.2" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1" />
        </svg>
      );
    case 'Pierce':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <polygon points="17,5 23,16 17,27 20,16" fill="#06B6D4" fillOpacity="0.55" />
          <polygon points="3,14 21,14 21,18 3,18" fill="#DC2626" />
          <polygon points="29,16 19,10 22,16 19,22" fill="#FCA5A5" />
          <polygon points="27,16 21,13 21,19" fill="#FFFFFF" />
        </svg>
      );
    case 'Drain':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="12" fill="#3B0764" fillOpacity="0.6" stroke="#A78BFA" strokeWidth="1.5" />
          <path d="M7 10C12 10 14 14 16 16C18 18 20 22 25 22" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M25 10C20 10 18 14 16 16C14 18 12 22 7 22" stroke="#8B5CF6" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="16" cy="16" r="3.4" fill="#05060C" stroke="#E9D5FF" strokeWidth="1.4" />
        </svg>
      );
  }
};

export const CrimsonGateSigil: React.FC<IconProps> = ({ className = 'w-56 h-56' }) => (
  <svg viewBox="0 0 220 220" fill="none" className={`${className} animate-sigil-spin opacity-80`} aria-hidden="true">
    <circle cx="110" cy="110" r="104" stroke="#06B6D4" strokeOpacity="0.28" strokeWidth="1.4" />
    <circle cx="110" cy="110" r="90" stroke="#EF4444" strokeOpacity="0.24" strokeWidth="1.6" />
    <circle cx="110" cy="110" r="64" stroke="#A78BFA" strokeOpacity="0.28" strokeWidth="1.2" />
    <polygon points="110,24 184,152 36,152" stroke="#8B5CF6" strokeOpacity="0.26" strokeWidth="1.2" />
    <polygon points="110,196 184,68 36,68" stroke="#EF4444" strokeOpacity="0.22" strokeWidth="1.2" />
    <ellipse cx="110" cy="110" rx="18" ry="34" fill="#EF4444" fillOpacity="0.14" stroke="#EF4444" strokeOpacity="0.4" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* 4. RICH 2D SHADED BASE ORB EMBLEMS (NO BLUR, LAYERED LIGHT & AO)    */
/* ------------------------------------------------------------------ */

export const ShadowDeckEmblem: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="orbDeckFront" x1="11" y1="6" x2="25" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF6E9" />
        <stop offset="0.34" stopColor="#D7C3FF" />
        <stop offset="100%" stopColor="#8F63E8" />
      </linearGradient>
    </defs>
    <g transform="rotate(-14 12 19)">
      <rect x="4.5" y="8.5" width="14" height="20" rx="3.2" fill="#46287D" stroke="#141117" strokeWidth="2.5" />
    </g>
    <g transform="rotate(13 24 19)">
      <rect x="17.5" y="8" width="14" height="20" rx="3.2" fill="#6D44C4" stroke="#141117" strokeWidth="2.5" />
    </g>
    <rect x="10" y="5.5" width="16" height="24.5" rx="3.6" fill="url(#orbDeckFront)" stroke="#141117" strokeWidth="2.5" />
    <path d="M12.5 8.2H23.5" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.5" strokeLinecap="round" />
    <polygon points="18,11.5 22.8,18 18,24.5 13.2,18" fill="#FFD479" stroke="#141117" strokeWidth="1.8" strokeLinejoin="round" />
    <polygon points="18,11.5 18,18 13.2,18" fill="#FFFDF8" />
  </svg>
);

export const SummonPackEmblem: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="orbPackBody" x1="7" y1="4" x2="29" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF0B8" />
        <stop offset="0.48" stopColor="#FFD479" />
        <stop offset="100%" stopColor="#D67A28" />
      </linearGradient>
    </defs>
    <rect x="8.5" y="6.5" width="21" height="27" rx="3.5" fill="#141117" fillOpacity="0.58" />
    <path d="M9 4H27L29 8V28L27 32H9L7 28V8L9 4Z" fill="url(#orbPackBody)" stroke="#141117" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M9.5 6.5H26.5" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M8 9.5H28M8 26.5H28" stroke="#141117" strokeOpacity="0.5" strokeWidth="1.5" />
    <polygon points="18,11.5 24,18 18,24.5 12,18" fill="#231C2A" stroke="#141117" strokeWidth="1.8" strokeLinejoin="round" />
    <polygon points="18,13.2 21.5,18 18,22.8 14.5,18" fill="#FFD479" />
    <circle cx="18" cy="18" r="1.9" fill="#FFFDF8" />
  </svg>
);

export const SkillsConstellationEmblem: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <circle cx="16.8" cy="17.2" r="12.2" fill="#0B2A1A" fillOpacity="0.5" />
    <circle cx="16" cy="16" r="12.2" fill="#143D29" stroke="#141117" strokeWidth="2.6" />
    <circle cx="16" cy="16" r="9.2" fill="#1E5238" stroke="#8CF0BE" strokeOpacity="0.55" strokeWidth="1.4" />
    <path d="M16 4.8L19.4 12.6L27.2 16L19.4 19.4L16 27.2L12.6 19.4L4.8 16L12.6 12.6L16 4.8Z" fill="#FFF6E9" stroke="#141117" strokeWidth="2" strokeLinejoin="round" />
    <path d="M16 6.2L18.4 13.6L16 16V6.2Z" fill="#FFD479" />
    <circle cx="16" cy="16" r="2.6" fill="#2BD37F" stroke="#141117" strokeWidth="1.5" />
  </svg>
);

export const QuestsBurningScrollEmblem: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <polygon points="9.5,6.5 26.5,6.5 26.5,26.5 21,29 8.5,29" fill="#141117" fillOpacity="0.72" />
    <path d="M8 6H24L25 10L23.5 14L25 18L23 24L20 26H8L7 22L8.5 16L7 10L8 6Z" fill="#FFF0D8" stroke="#141117" strokeWidth="2.2" strokeLinejoin="round" />
    <rect x="6" y="4" width="20" height="3.6" rx="1.6" fill="#F5B94A" stroke="#141117" strokeWidth="1.6" />
    <rect x="6" y="24.6" width="18" height="3.6" rx="1.6" fill="#F5B94A" stroke="#141117" strokeWidth="1.6" />
    <path d="M11 11.5H20M11 15.5H17M11 19.5H14.5" stroke="#8E6F4E" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="19.5" cy="20" r="3" fill="#F26B7A" stroke="#141117" strokeWidth="1.4" />
    <circle cx="18.8" cy="19.2" r="0.9" fill="#FFF6E9" />
  </svg>
);

export const BaseCitadelIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <path d="M4 23.5H24" stroke="#141117" strokeWidth="3.8" strokeLinecap="round" />
    <path d="M4 23H24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M6.5 22V11L9 8.5V6L11.5 8V12.5H9" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="2.35" strokeLinejoin="round" />
    <path d="M21.5 22V11L19 8.5V6L16.5 8V12.5H19" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="2.35" strokeLinejoin="round" />
    <path d="M10.5 22V13.5L14 10L17.5 13.5V22" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="2.35" strokeLinejoin="round" />
    <polygon points="14,3 17,6.5 14,9.5 11,6.5" fill="currentColor" />
    <path d="M12.1 22V16.6C12.1 15.6 13 14.8 14 14.8C15 14.8 15.9 15.6 15.9 16.6V22" fill="currentColor" fillOpacity="0.62" />
  </svg>
);

export const DeckTarotIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="6" width="11" height="16" rx="2.5" transform="rotate(-10 4 6)" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.4" />
    <rect x="13" y="5" width="11" height="16" rx="2.5" transform="rotate(9 13 5)" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeOpacity="0.82" strokeWidth="1.4" />
    <rect x="8.5" y="5.5" width="12" height="18" rx="2.8" fill="#231C2A" stroke="currentColor" strokeWidth="1.8" />
    <polygon points="14.5,10 18,14.5 14.5,19 11,14.5" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    <circle cx="14.5" cy="14.5" r="1.4" fill="currentColor" />
  </svg>
);

export const ProfileMonarchMaskIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <path d="M14 2.5L22.5 8.5L24 19L19.5 24.5H8.5L4 19L5.5 8.5L14 2.5Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="2.35" strokeLinejoin="round" />
    <polygon points="14,5 17,8.5 14,12 11,8.5" fill="currentColor" />
    <path d="M7.5 12.5L14 14.5L20.5 12.5L18.5 21.5L14 23.5L9.5 21.5L7.5 12.5Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M9.8 15.5L12.7 16.4M18.2 15.5L15.3 16.4" stroke="currentColor" strokeWidth="2.35" strokeLinecap="round" />
  </svg>
);

export const GearIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M11.2 3.5H14.8L15.5 6.2C16.2 6.4 16.9 6.8 17.5 7.3L20.1 6.2L22 9.3L19.8 11.1C20 11.7 20.1 12.3 20.1 13C20.1 13.7 20 14.3 19.8 14.9L22 16.7L20.1 19.8L17.5 18.7C16.9 19.2 16.2 19.6 15.5 19.8L14.8 22.5H11.2L10.5 19.8C9.8 19.6 9.1 19.2 8.5 18.7L5.9 19.8L4 16.7L6.2 14.9C6 14.3 5.9 13.7 5.9 13C5.9 12.3 6 11.7 6.2 11.1L4 9.3L5.9 6.2L8.5 7.3C9.1 6.8 9.8 6.4 10.5 6.2L11.2 3.5Z"
      fill="#030208"
      fillOpacity="0.6"
    />
    <path
      d="M10.2 2.5H13.8L14.5 5.2C15.2 5.4 15.9 5.8 16.5 6.3L19.1 5.2L21 8.3L18.8 10.1C19 10.7 19.1 11.3 19.1 12C19.1 12.7 19 13.3 18.8 13.9L21 15.7L19.1 18.8L16.5 17.7C15.9 18.2 15.2 18.6 14.5 18.8L13.8 21.5H10.2L9.5 18.8C8.8 18.6 8.1 18.2 7.5 17.7L4.9 18.8L3 15.7L5.2 13.9C5 13.3 4.9 12.7 4.9 12C4.9 11.3 5 10.7 5.2 10.1L3 8.3L4.9 5.2L7.5 6.3C8.1 5.8 8.8 5.4 9.5 5.2L10.2 2.5Z"
      fill="#2A2438"
      stroke="#FFE2A8"
      strokeOpacity="0.8"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3.4" fill="#0A0714" stroke="#E0A24A" strokeWidth="1.2" />
    <circle cx="12" cy="12" r="1.2" fill="#FFF7ED" />
  </svg>
);

export const CloseRuneIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`closeRim-${uid}`} x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" stopOpacity="0.34" />
          <stop offset="0.45" stopColor="#3B2E48" />
          <stop offset="100%" stopColor="#1A1420" />
        </linearGradient>
      </defs>
      {/* Solid down-right cast shadow */}
      <rect x="3.5" y="4" width="22" height="22" rx="11" fill="#141117" fillOpacity="0.88" />
      {/* Chunky squishy rounded medallion */}
      <rect x="2" y="2" width="22.5" height="22.5" rx="11.25" fill={`url(#closeRim-${uid})`} stroke="#141117" strokeWidth="2.2" />
      <path d="M5.5 11.5A8.5 8.5 0 0 1 16.5 4.2" stroke="#FFF6E9" strokeOpacity="0.58" strokeWidth="1.3" strokeLinecap="round" />
      {/* Crisp X mark */}
      <path d="M9.8 9.8L17.4 17.4M17.4 9.8L9.8 17.4" stroke="#141117" strokeWidth="3" strokeLinecap="round" />
      <path d="M9.3 9.3L16.9 16.9M16.9 9.3L9.3 16.9" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
};

export const CheckRuneIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <polygon points="10,1.5 18.5,10 10,18.5 1.5,10" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.2" />
    <path d="M6.2 10.2L8.8 12.8L13.8 7.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const LockedRunePadlockIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M8 11V7.5A4 4 0 0 1 16 7.5V11" stroke="currentColor" strokeWidth="1.7" />
    <rect x="5" y="11" width="14" height="10" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" />
    <polygon points="12,13.5 14,16 12,18.5 10,16" fill="currentColor" />
  </svg>
);

export const WorldAstralBackdrop: React.FC<IconProps> = ({ className = 'w-[420px] h-[420px]' }) => (
  <svg viewBox="0 0 400 400" fill="none" className={className} aria-hidden="true">
    <circle cx="200" cy="200" r="190" stroke="#8B5CF6" strokeOpacity="0.16" strokeWidth="1.4" />
    <circle cx="200" cy="200" r="165" stroke="#06B6D4" strokeOpacity="0.12" strokeWidth="1.1" />
    <circle cx="200" cy="200" r="132" stroke="#8B5CF6" strokeOpacity="0.18" strokeWidth="1.6" />
    <polygon points="200,26 350,286 50,286" stroke="#8B5CF6" strokeOpacity="0.13" strokeWidth="1.1" />
    <polygon points="200,374 350,114 50,114" stroke="#06B6D4" strokeOpacity="0.11" strokeWidth="1.1" />
  </svg>
);

export const MonolithHorizonSvg: React.FC<IconProps> = ({ className = 'w-full h-56' }) => (
  <svg viewBox="0 0 430 220" preserveAspectRatio="none" fill="none" className={className} aria-hidden="true">
    <path
      d="M0 220V145L28 110L48 135V72L76 34L98 78V152L134 128L156 158V88L182 52L204 94V156L228 140L256 76L284 42L308 92V150L342 122L364 148V64L394 26L416 74V138L430 124V220H0Z"
      fill="#161436"
      fillOpacity="0.35"
    />
    <path d="M76 34V185M182 52V188M284 42V186M394 26V182" stroke="#06B6D4" strokeOpacity="0.16" strokeWidth="1" />
  </svg>
);

export const VexBossCrestSvg: React.FC<IconProps> = ({ className = 'w-28 h-28' }) => (
  <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="vexAura" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#EF4444" stopOpacity="0.55" />
        <stop offset="65%" stopColor="#7F1D1D" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#07070D" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="vexCloak" x1="30" y1="22" x2="90" y2="104" gradientUnits="userSpaceOnUse">
        <stop stopColor="#4A0E1B" />
        <stop offset="0.5" stopColor="#1D0A16" />
        <stop offset="1" stopColor="#07070D" />
      </linearGradient>
    </defs>
    <circle cx="60" cy="60" r="54" fill="url(#vexAura)" />
    <path d="M60 8A52 52 0 0 1 108 44L102 47A46 46 0 0 0 60 14Z" fill="#F59E0B" fillOpacity="0.55" />
    <path d="M60 8A52 52 0 0 0 12 44L18 47A46 46 0 0 1 60 14Z" fill="#EF4444" fillOpacity="0.6" />
    <path d="M60 112A52 52 0 0 1 16 82L22 79A46 46 0 0 0 60 106Z" fill="#EF4444" fillOpacity="0.5" />
    <path d="M60 112A52 52 0 0 0 104 82L98 79A46 46 0 0 1 60 106Z" fill="#F59E0B" fillOpacity="0.5" />
    <path d="M60 16L90 40L98 92L76 106H44L22 92L30 40L60 16Z" fill="url(#vexCloak)" stroke="#F59E0B" strokeOpacity="0.72" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M36 56L60 44L84 56L75 88L60 98L45 88L36 56Z" fill="#0A0610" stroke="#EF4444" strokeWidth="1.6" />
    <polygon points="18,44 35,52 26,68" fill="#F59E0B" fillOpacity="0.85" />
    <polygon points="102,44 85,52 94,68" fill="#F59E0B" fillOpacity="0.85" />
    <path d="M44 63L55 67L46 70Z" fill="#FCA5A5" />
    <path d="M76 63L65 67L74 70Z" fill="#FCA5A5" />
    <path d="M60 26L66 37L60 46L54 37L60 26Z" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1" />
  </svg>
);

export const CardRarityGem: React.FC<{ rarity: CardRarity; className?: string }> = ({
  rarity,
  className = 'w-3.5 h-3.5',
}) => {
  const palette: Record<
    CardRarity,
    {
      topLeft: string;
      topRight: string;
      botLeft: string;
      botRight: string;
      stroke: string;
      core: string;
    }
  > = {
    COMMON: {
      topLeft: '#F1F5F9',
      topRight: '#94A3B8',
      botLeft: '#64748B',
      botRight: '#334155',
      stroke: '#E2E8F0',
      core: '#FFFFFF',
    },
    RARE: {
      topLeft: '#A5F3FC',
      topRight: '#38BDF8',
      botLeft: '#0284C7',
      botRight: '#0C4A6E',
      stroke: '#BAE6FD',
      core: '#ECFEFF',
    },
    MYTHIC: {
      topLeft: '#FDE68A',
      topRight: '#C084FC',
      botLeft: '#7C3AED',
      botRight: '#3B0764',
      stroke: '#FEF3C7',
      core: '#FAF5FF',
    },
    EPIC: {
      topLeft: '#F3E8FF',
      topRight: '#C084FC',
      botLeft: '#7C3AED',
      botRight: '#4C1D95',
      stroke: '#E9D5FF',
      core: '#FFFFFF',
    },
    LEGENDARY: {
      topLeft: '#FEF3C7',
      topRight: '#FBBF24',
      botLeft: '#EA580C',
      botRight: '#7C2D12',
      stroke: '#FFFBEB',
      core: '#FFFFFF',
    },
    SHADOW: {
      topLeft: '#E4E4E7',
      topRight: '#71717A',
      botLeft: '#27272A',
      botRight: '#09090B',
      stroke: '#F4F4F5',
      core: '#FFFFFF',
    },
  };
  const c = palette[rarity];
  return (
    <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden="true">
      {(rarity === 'LEGENDARY' || rarity === 'MYTHIC') && (
        <path
          d="M9 0.6V2.6M9 15.4V17.4M0.6 9H2.6M15.4 9H17.4M3.1 3.1L4.4 4.4M14.9 3.1L13.6 4.4"
          stroke={rarity === 'LEGENDARY' ? '#FEF3C7' : '#FDE68A'}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      )}
      {/* Grounding dark shadow offset */}
      <polygon points="9.6,2.4 16,9.6 9.6,16.4 3.2,9.6" fill="#04020A" fillOpacity="0.85" />
      {/* 4 Multi-facet diamond cut */}
      <polygon points="9,1.8 9,9 2.4,9" fill={c.topLeft} />
      <polygon points="9,1.8 15.6,9 9,9" fill={c.topRight} />
      <polygon points="2.4,9 9,9 9,16.2" fill={c.botLeft} />
      <polygon points="9,9 15.6,9 9,16.2" fill={c.botRight} />
      {/* Outer bevel outline */}
      <polygon
        points="9,1.8 15.6,9 9,16.2 2.4,9"
        stroke={c.stroke}
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Table facet center */}
      <polygon points="9,4.8 12.2,9 9,13.2 5.8,9" fill={c.core} fillOpacity="0.32" stroke={c.core} strokeOpacity="0.55" strokeWidth="0.65" />
      {/* Monochrome obsidian crack for SHADOW */}
      {rarity === 'SHADOW' && (
        <path d="M12.2 5.5L9.4 8.6L10.3 9.7L6.2 13" stroke="#09090B" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {/* Pinpoint white top-left glint */}
      <circle cx="7.2" cy="6.1" r="1.05" fill="#FFFFFF" />
    </svg>
  );
};

export type CardArchetype = 'knight' | 'hound' | 'shadow' | 'guardian' | 'arcane' | 'reaver';

export function resolveCardArchetype(name: string, special: CardSpecial, _rarity?: CardRarity): CardArchetype {
  const lower = name.toLowerCase().replace(/^shadow\s+/, '');
  if (
    lower.includes('igris') ||
    lower.includes('sovereign') ||
    lower.includes('knight') ||
    lower.includes('blade') ||
    lower.includes('lancer') ||
    lower.includes('halberd') ||
    lower.includes('cleaver') ||
    lower.includes('executioner')
  ) {
    return 'knight';
  }
  if (lower.includes('wolf') || lower.includes('cerberus') || lower.includes('fang')) return 'hound';
  if (lower.includes('reaver') || lower.includes('leech')) return 'reaver';
  if (
    special === 'Shield' ||
    lower.includes('tank') ||
    lower.includes('ruler') ||
    lower.includes('aegis') ||
    lower.includes('ward') ||
    lower.includes('bastion') ||
    lower.includes('sentinel') ||
    lower.includes('rampart') ||
    lower.includes('guardian')
  ) {
    return 'guardian';
  }
  if (
    special === 'Heal' ||
    special === 'Drain' ||
    special === 'Steal' ||
    lower.includes('elixir') ||
    lower.includes('pulse') ||
    lower.includes('syphon') ||
    lower.includes('siphon') ||
    lower.includes('altar') ||
    lower.includes('binder') ||
    lower.includes('extraction')
  ) {
    return 'arcane';
  }
  return 'knight';
}

export const CardArchetypeArt: React.FC<{
  name: string;
  special: CardSpecial;
  rarity: CardRarity;
  artMotifKey?: string;
  livingCardArt?: boolean;
  className?: string;
}> = ({ name, special, rarity, artMotifKey, livingCardArt = false, className = 'w-full h-full' }) => (
  <CardVectorIllustration
    name={name}
    special={special}
    rarity={rarity}
    artMotifKey={artMotifKey}
    livingCardArt={livingCardArt}
    className={className}
  />
);

/* ------------------------------------------------------------------ */
/* 5. VICTORY SCREEN SOLID 2D ICONS & OPPONENT FANNED CARD BACKS      */
/* ------------------------------------------------------------------ */

export const TrophySolidIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5.5 5H2.8C2.8 9.2 4.6 11.2 6.8 11.2" stroke="#141117" strokeWidth="3.8" strokeLinecap="round" />
    <path d="M18.5 5H21.2C21.2 9.2 19.4 11.2 17.2 11.2" stroke="#141117" strokeWidth="3.8" strokeLinecap="round" />
    <path d="M5.5 5H2.8C2.8 9.2 4.6 11.2 6.8 11.2M18.5 5H21.2C21.2 9.2 19.4 11.2 17.2 11.2" stroke="#FFE394" strokeWidth="2" strokeLinecap="round" />
    <path d="M5.5 3.5H18.5V8.8C18.5 12.8 15.8 15.6 12 15.6C8.2 15.6 5.5 12.8 5.5 8.8V3.5Z" fill="#FFD479" stroke="#141117" strokeWidth="2.1" strokeLinejoin="round" />
    <rect x="9.6" y="15.4" width="4.8" height="3.4" fill="#E39B2B" stroke="#141117" strokeWidth="1.7" />
    <polygon points="6.5,18.6 17.5,18.6 19,21.5 5,21.5" fill="#FFF3CF" stroke="#141117" strokeWidth="1.8" strokeLinejoin="round" />
    <polygon points="7.4,5.4 11,5.4 9.2,11.6 7.4,9.8" fill="#FFFFFF" fillOpacity="0.65" />
    <circle cx="12" cy="9" r="1.4" fill="#FFFDF8" />
  </svg>
);

export const HeartSolidIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 20.5C12 20.5 3.5 15 3.5 8.8C3.5 5.8 5.8 3.8 8.3 3.8C10 3.8 11.4 4.7 12 6C12.6 4.7 14 3.8 15.7 3.8C18.2 3.8 20.5 5.8 20.5 8.8C20.5 15 12 20.5 12 20.5Z"
      fill="#FB7185"
      stroke="#881337"
      strokeWidth="1.4"
    />
    <polygon points="6.5,7 9.5,5.5 8,9.5 6,9" fill="#FFF1F2" fillOpacity="0.65" />
  </svg>
);

export const HammerSolidIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon points="10,4 19,13 15.5,16.5 6.5,7.5" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.4" />
    <polygon points="10,4 14.5,8.5 11,12 6.5,7.5" fill="#FFFFFF" fillOpacity="0.55" />
    <path d="M12 13L4.5 20.5" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M12 13L4.5 20.5" stroke="#FEF3C7" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

export const ShieldSolidIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3L19.5 6V11.5C19.5 16.2 16.2 19.8 12 21.5C7.8 19.8 4.5 16.2 4.5 11.5V6L12 3Z"
      fill="#38BDF8"
      stroke="#0C4A6E"
      strokeWidth="1.4"
    />
    <polygon points="12,5 17.5,7.2 12,13 6.5,7.2" fill="#E0F2FE" fillOpacity="0.55" />
  </svg>
);

export const SkullSolidIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.5C7.8 3.5 5 6.6 5 10.6C5 13 6.2 14.8 7.6 15.8V19.5H16.4V15.8C17.8 14.8 19 13 19 10.6C19 6.6 16.2 3.5 12 3.5Z"
      fill="#E2E8F0"
      stroke="#1E1B4B"
      strokeWidth="1.4"
    />
    <circle cx="9.2" cy="11" r="1.8" fill="#1E1B4B" />
    <circle cx="14.8" cy="11" r="1.8" fill="#1E1B4B" />
    <polygon points="12,13 13,15 11,15" fill="#1E1B4B" />
    <path d="M10 17.5V19.5M12 17.5V19.5M14 17.5V19.5" stroke="#475569" strokeWidth="1.2" />
  </svg>
);

export const LaurelWreathSvg: React.FC<IconProps> = ({ className = 'w-64 h-44' }) => (
  <svg viewBox="0 0 240 160" fill="none" className={className} aria-hidden="true">
    <g fill="#FFFFFF" fillOpacity="0.16">
      <path d="M52 130C34 114 26 84 34 52C38 72 46 86 58 96C46 98 40 112 52 130Z" />
      <path d="M40 100C22 86 18 60 28 32C30 50 36 64 46 74C36 78 32 88 40 100Z" />
      <path d="M48 70C36 54 38 30 54 12C50 28 52 44 60 54C50 56 46 62 48 70Z" />
      <path d="M188 130C206 114 214 84 206 52C202 72 194 86 182 96C194 98 200 112 188 130Z" />
      <path d="M200 100C218 86 222 60 212 32C210 50 204 64 194 74C204 78 208 88 200 100Z" />
      <path d="M192 70C204 54 202 30 186 12C190 28 188 44 180 54C190 56 194 62 192 70Z" />
    </g>
  </svg>
);

export const OpponentCardBackStack: React.FC<{ count?: number; className?: string }> = ({
  count = 5,
  className = '',
}) => {
  const visible = Math.max(1, Math.min(5, count));
  const angles = [-14, -7, 0, 7, 14];
  const offsets = [4, 1, 0, 1, 4];
  return (
    <div className={`flex items-center justify-center ${className}`} aria-hidden="true">
      {Array.from({ length: visible }, (_, idx) => (
        <div
          key={idx}
          className="relative -ml-3 first:ml-0 w-[28px] h-[40px]"
          style={{
            transform: `rotate(${angles[idx]}deg) translateY(${offsets[idx]}px)`,
          }}
        >
          <TcgCardBackSvg side="opponent" compact className="w-full h-full" />
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 6. OBSIDIAN FOIL PACK, CARD BACK, RARITY BURSTS & SKILL MEDALLIONS */
/* ------------------------------------------------------------------ */

export const PackFoilSvg: React.FC<{
  splitHalf?: 'full' | 'top' | 'bottom';
  className?: string;
}> = ({ splitHalf = 'full', className = 'w-[180px] h-[250px]' }) => {
  const uid = useId().replace(/:/g, '');
  // Deterministic jagged sawtooth top & bottom foil crimp points
  const topCrimps = Array.from({ length: 14 }, (_, i) => {
    const x1 = 16 + i * 10.5;
    const x2 = x1 + 5.25;
    return `${x1.toFixed(1)},12 ${x2.toFixed(1)},5`;
  }).join(' ');
  const botCrimps = Array.from({ length: 14 }, (_, i) => {
    const x1 = 16 + (13 - i) * 10.5 + 10.5;
    const x2 = x1 - 5.25;
    return `${x1.toFixed(1)},238 ${x2.toFixed(1)},245`;
  }).join(' ');

  const clipPoly =
    splitHalf === 'top'
      ? 'polygon(0 0, 100% 0, 100% 47%, 78% 51%, 56% 44%, 34% 52%, 14% 46%, 0 49%)'
      : splitHalf === 'bottom'
        ? 'polygon(0 49%, 14% 46%, 34% 52%, 56% 44%, 78% 51%, 100% 47%, 100% 100%, 0 100%)'
        : undefined;

  return (
    <div
      className={`relative select-none ${className}`}
      style={clipPoly ? { clipPath: clipPoly } : undefined}
    >
      <svg viewBox="0 0 180 250" fill="none" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={`packWrapper-${uid}`} x1="18" y1="12" x2="164" y2="238" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B1D6E" />
            <stop offset="0.38" stopColor="#1B0B38" />
            <stop offset="0.78" stopColor="#0E0522" />
            <stop offset="1" stopColor="#05020C" />
          </linearGradient>
          <linearGradient id={`packGold-${uid}`} x1="20" y1="10" x2="160" y2="240" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="0.35" stopColor="#F59E0B" />
            <stop offset="0.7" stopColor="#B45309" />
            <stop offset="1" stopColor="#7C3AED" />
          </linearGradient>
          <linearGradient id={`packWell-${uid}`} x1="34" y1="36" x2="146" y2="214" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#05020E" />
            <stop offset="0.6" stopColor="#130829" />
            <stop offset="1" stopColor="#26104C" />
          </linearGradient>
        </defs>

        {/* Heavy Cast Drop Polygon */}
        {splitHalf === 'full' && (
          <polygon
            points="24,18 172,18 172,244 24,244"
            fill="#020107"
            fillOpacity="0.88"
          />
        )}

        {/* 2.5D Thickness Edge */}
        <polygon
          points="20,14 166,14 168,240 20,240"
          fill="#2E1065"
          stroke="#0A0416"
          strokeWidth="1"
        />

        {/* Sawtooth Crimped Metallic Foil Wrapper */}
        <polygon
          points={`16,12 ${topCrimps} 164,12 164,238 ${botCrimps} 16,238`}
          fill={`url(#packWrapper-${uid})`}
          stroke={`url(#packGold-${uid})`}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Crimped Foil Top & Bottom Rib Bands */}
        <rect x="16" y="13" width="148" height="17" fill="#F59E0B" fillOpacity="0.16" />
        <rect x="16" y="220" width="148" height="17" fill="#7C3AED" fillOpacity="0.22" />
        <path d="M16 30H164M16 220H164" stroke="#FDE68A" strokeOpacity="0.58" strokeWidth="1.2" />
        <path d="M22 18V27M34 18V27M46 18V27M58 18V27M70 18V27M82 18V27M94 18V27M106 18V27M118 18V27M130 18V27M142 18V27M154 18V27" stroke="#FDE68A" strokeOpacity="0.34" strokeWidth="1" />
        <path d="M22 223V232M34 223V232M46 223V232M58 223V232M70 223V232M82 223V232M94 223V232M106 223V232M118 223V232M130 223V232M142 223V232M154 223V232" stroke="#C084FC" strokeOpacity="0.35" strokeWidth="1" />

        {/* Subtle Solid Foil Fold Facet Lines (No Blur) */}
        <polygon points="16,30 48,30 16,74" fill="#FFFFFF" fillOpacity="0.08" />
        <polygon points="164,220 132,220 164,176" fill="#A855F7" fillOpacity="0.16" />
        <path d="M18 32L36 52M162 32L144 52M18 218L36 198M162 218L144 198" stroke="#E0F2FE" strokeOpacity="0.25" strokeWidth="1" />

        {/* Recessed Inner Panel with Ambient Occlusion */}
        <polygon
          points="36,42 144,42 152,50 152,200 144,208 36,208 28,200 28,50"
          fill={`url(#packWell-${uid})`}
          stroke="#05020C"
          strokeWidth="2"
        />
        {/* Inner AO shadow rim top-left, violet catchlight bottom-right */}
        <path d="M30 198V51L37 44H142" stroke="#020107" strokeWidth="2.4" />
        <path d="M150 52V199L143 206H38" stroke="#A855F7" strokeOpacity="0.48" strokeWidth="1.5" />

        {/* Outer Arcane Frame Ring */}
        <circle cx="90" cy="125" r="46" fill="#0B041B" stroke={`url(#packGold-${uid})`} strokeWidth="2.2" />
        <circle cx="90" cy="125" r="38" stroke="#67E8F9" strokeOpacity="0.48" strokeWidth="1.1" />
        <polygon points="90,71 136,125 90,179 44,125" stroke="#FDE68A" strokeOpacity="0.45" strokeWidth="1.1" />

        {/* Embossed Central Gold/Cyan Arcane Sigil */}
        <polygon points="92,83 122,127 92,171 62,127" fill="#020107" fillOpacity="0.88" />
        <polygon points="90,81 120,125 90,169 60,125" fill="#1C0B3B" stroke="#FEF3C7" strokeWidth="1.4" />
        {/* Directional Facets */}
        <polygon points="90,81 90,125 60,125" fill="#FDE68A" />
        <polygon points="90,81 120,125 90,125" fill="#67E8F9" />
        <polygon points="60,125 90,125 90,169" fill="#9333EA" />
        <polygon points="90,125 120,125 90,169" fill="#4C1D95" />
        {/* Inner Crown Horned Seal */}
        <polygon points="90,99 106,125 90,151 74,125" fill="#0D0521" stroke="#FEF3C7" strokeWidth="1.2" />
        <polygon points="90,104 97,125 90,146 83,125" fill="#FFFFFF" fillOpacity="0.92" />
        <circle cx="90" cy="125" r="4.2" fill="#06B6D4" stroke="#FFFFFF" strokeWidth="1" />

        {/* Warm Gold Top-Left Specular Glint + Corner Rivets */}
        <circle cx="36" cy="50" r="2.2" fill="#FEF3C7" />
        <circle cx="144" cy="50" r="2.2" fill="#F59E0B" />
        <circle cx="36" cy="200" r="2.2" fill="#A855F7" />
        <circle cx="144" cy="200" r="2.2" fill="#67E8F9" />
      </svg>
    </div>
  );
};

export const PackPlasmaBurstSvg: React.FC<IconProps> = ({ className = 'w-72 h-72' }) => (
  <svg viewBox="0 0 240 240" fill="none" className={className} aria-hidden="true">
    <polygon points="120,4 134,92 192,26 146,104 236,104 152,126 226,184 140,146 158,236 120,154 82,236 100,146 14,184 88,126 4,104 94,104 48,26 106,92" fill="#9333EA" fillOpacity="0.88" />
    <polygon points="120,26 130,98 176,50 140,110 212,118 144,130 196,178 134,140 132,216 120,146 108,216 106,140 44,178 96,130 28,118 100,110 64,50 110,98" fill="#F59E0B" fillOpacity="0.92" />
    <polygon points="120,56 128,108 166,84 132,120 184,120 132,130 166,158 128,136 120,184 112,136 74,158 108,130 56,120 108,120 74,84 112,108" fill="#FEF3C7" />
    <circle cx="120" cy="120" r="24" fill="#FFFFFF" />
  </svg>
);

export const TcgCardBackSvg: React.FC<{
  side?: 'player' | 'opponent' | 'pack';
  compact?: boolean;
  className?: string;
}> = React.memo(({ side = 'pack', compact = false, className = 'w-full h-full' }) => {
  const uid = useId().replace(/:/g, '');
  const isPlayer = side === 'player';
  const isOpponent = side === 'opponent';

  if (isOpponent) {
    return (
      <svg
        viewBox="0 0 152 214"
        fill="none"
        data-testid="tcg-card-back-opponent"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`oppPaper-${uid}`} x1="6" y1="6" x2="144" y2="208" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5EAD6" />
            <stop offset="0.52" stopColor="#EAD6B7" />
            <stop offset="100%" stopColor="#D7BD97" />
          </linearGradient>
          <pattern id={`oppPaperGrain-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="0.65" fill="#7D5C3E" fillOpacity="0.11" />
            <circle cx="6" cy="5.5" r="0.55" fill="#FFFFFF" fillOpacity="0.18" />
            <path d="M0 7H8" stroke="#8C6746" strokeOpacity="0.06" strokeWidth="0.6" />
          </pattern>
          <linearGradient id={`oppBrass-${uid}`} x1="42" y1="64" x2="104" y2="144" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="0.35" stopColor="#F5B94A" />
            <stop offset="100%" stopColor="#8E5418" />
          </linearGradient>
        </defs>

        {/* Solid cast shadow */}
        <rect x="7" y="8" width="141" height="202" rx="16" fill="#0F0B13" fillOpacity="0.88" />
        {/* Warm sepia card thickness edge */}
        <rect x="4.5" y="4.5" width="141" height="202" rx="16" fill="#8D6B48" stroke="#241914" strokeWidth="1.4" />
        {/* Beige tactile paper cardstock body */}
        <rect
          x="2.5"
          y="2.5"
          width="141"
          height="202"
          rx="16"
          fill={`url(#oppPaper-${uid})`}
          stroke="#2B1E1A"
          strokeWidth="2.1"
        />
        <rect x="2.5" y="2.5" width="141" height="202" rx="16" fill={`url(#oppPaperGrain-${uid})`} />

        {/* Double-bezel embossed inner border */}
        <rect
          x="10.5"
          y="10.5"
          width="125"
          height="186"
          rx="11"
          stroke="#5C4030"
          strokeOpacity="0.56"
          strokeWidth="1.35"
        />
        {!compact && (
          <rect
            x="15"
            y="15"
            width="116"
            height="177"
            rx="8.5"
            stroke="#8C6746"
            strokeOpacity="0.32"
            strokeWidth="0.9"
            strokeDasharray="3 3"
          />
        )}

        {/* Corner wax rivets */}
        <circle cx="17" cy="17" r="2.1" fill="#C4535C" stroke="#2B1E1A" strokeWidth="1" />
        <circle cx="129" cy="17" r="2.1" fill="#C4535C" stroke="#2B1E1A" strokeWidth="1" />
        <circle cx="17" cy="190" r="2.1" fill="#C4535C" stroke="#2B1E1A" strokeWidth="1" />
        <circle cx="129" cy="190" r="2.1" fill="#C4535C" stroke="#2B1E1A" strokeWidth="1" />

        {/* Central Tactile Paper Seal & Astral Gate Emblem (zero eyes) */}
        <circle cx="73" cy="103.5" r="41" fill="#F8EFE0" stroke="#2B1E1A" strokeWidth="2.2" />
        <circle cx="73" cy="103.5" r="34.5" fill="#DFC6A1" stroke="#5C4030" strokeWidth="1.1" strokeDasharray="3 3" />

        {/* Engraved Gate Diamond & Compass Seal */}
        <polygon
          points="73,63 107,103.5 73,144 39,103.5"
          fill="#261B23"
          stroke={`url(#oppBrass-${uid})`}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon points="73,67 73,103.5 43,103.5" fill="#F5B94A" fillOpacity="0.24" />
        <polygon points="73,67 103,103.5 73,103.5" fill="#C4535C" fillOpacity="0.24" />

        {/* Central Embossed Gate Crest & Twin Crossed Blades */}
        <path d="M55 119 L91 88 M91 119 L55 88" stroke={`url(#oppBrass-${uid})`} strokeWidth="2.4" strokeLinecap="round" />
        <polygon points="73,77 83,103.5 73,130 63,103.5" fill="#F5EAD6" stroke="#2B1E1A" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="73,83 78.5,103.5 73,124 67.5,103.5" fill="#C4535C" />
        <circle cx="73" cy="103.5" r="4.2" fill="#FFF8EC" stroke="#2B1E1A" strokeWidth="1.2" />

        {!compact && (
          <>
            <path d="M50 42 H96" stroke="#5C4030" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M50 165 H96" stroke="#5C4030" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
          </>
        )}

        {/* Top-left cream highlight */}
        <path
          d="M16 4.2 H125 M4.2 16 V184"
          stroke="#FFFFFF"
          strokeOpacity="0.68"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  const nebulaCore = isPlayer ? '#1E5B52' : '#4E2C5E';
  const nebulaRim = isPlayer ? '#1F3647' : '#2C1D3A';
  const innerGem = isPlayer ? '#3DDC97' : '#FFD479';
  const filigreeGold = '#FFD479';
  const accentRing = isPlayer ? '#6BCBEF' : '#FFD479';

  return (
    <svg
      viewBox="0 0 152 214"
      fill="none"
      data-testid={`tcg-card-back-${side}`}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`tcgObsidian-${uid}`} x1="6" y1="6" x2="144" y2="208" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2D2337" />
          <stop offset="0.5" stopColor="#201828" />
          <stop offset="100%" stopColor="#16111D" />
        </linearGradient>
        <radialGradient id={`tcgNebula-${uid}`} cx="48%" cy="46%" r="58%">
          <stop offset="0%" stopColor={nebulaCore} stopOpacity="0.62" />
          <stop offset="0.55" stopColor={nebulaRim} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#16111D" stopOpacity="0" />
        </radialGradient>
        <pattern id={`tcgGrain-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 3H6M3 0V6" stroke="#FFF6E9" strokeOpacity="0.035" strokeWidth="0.6" />
          <circle cx="1.5" cy="1.5" r="0.45" fill="#FFD479" fillOpacity="0.05" />
          <circle cx="4.5" cy="4.5" r="0.45" fill="#FF8FA3" fillOpacity="0.035" />
        </pattern>
        <linearGradient id={`tcgSigilGold-${uid}`} x1="42" y1="54" x2="108" y2="156" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" />
          <stop offset="0.25" stopColor="#FFD479" />
          <stop offset="0.62" stopColor="#F5B94A" />
          <stop offset="100%" stopColor="#9A5B1A" />
        </linearGradient>
        <linearGradient id={`tcgCurveSheen-${uid}`} x1="8" y1="8" x2="124" y2="118" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" stopOpacity="0.2" />
          <stop offset="0.55" stopColor="#FFD479" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFF6E9" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Solid cast shadow */}
      <rect x="7" y="8" width="141" height="202" rx="16" fill="#0F0B13" fillOpacity="0.92" />

      {/* Clean 2px dark cardstock thickness edge */}
      <rect x="4.5" y="4.5" width="141" height="202" rx="16" fill="#18121F" stroke="#141117" strokeWidth="1" />

      {/* Warm deep cocoa cardstock body */}
      <rect
        x="2.5"
        y="2.5"
        width="141"
        height="202"
        rx="16"
        fill={`url(#tcgObsidian-${uid})`}
        stroke="#4B3B59"
        strokeOpacity="0.82"
        strokeWidth="1.2"
      />
      <rect x="2.5" y="2.5" width="141" height="202" rx="16" fill={`url(#tcgNebula-${uid})`} />
      <rect x="2.5" y="2.5" width="141" height="202" rx="16" fill={`url(#tcgGrain-${uid})`} />

      {/* Top-left cream highlight rim */}
      <path
        d="M16 3.6H126 M3.6 16V186"
        stroke="#FFF6E9"
        strokeOpacity="0.38"
        strokeWidth="1.1"
        strokeLinecap="round"
      />

      {/* Decorative watermark rings */}
      <circle cx="73" cy="103.5" r="56" stroke={accentRing} strokeOpacity="0.16" strokeWidth="1" />
      <circle cx="73" cy="103.5" r="47" stroke={filigreeGold} strokeOpacity="0.18" strokeWidth="0.9" strokeDasharray="3 4" />
      {!compact && (
        <>
          <circle cx="73" cy="103.5" r="65" stroke="#B8A9C9" strokeOpacity="0.1" strokeWidth="0.8" />
          <path
            d="M73 20V44 M73 163V187 M14 103.5H27 M119 103.5H132"
            stroke={filigreeGold}
            strokeOpacity="0.26"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <polygon points="73,30 124,103.5 73,177 22,103.5" stroke={accentRing} strokeOpacity="0.14" strokeWidth="0.9" />
        </>
      )}

      {/* Corner filigree */}
      <path d="M12 27V16C12 12.6 13.4 11.5 16.5 11.5H27" stroke={filigreeGold} strokeOpacity="0.78" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="15.5" cy="15.5" r="1.4" fill="#FFF6E9" fillOpacity="0.9" />

      <path d="M134 27V16C134 12.6 132.6 11.5 129.5 11.5H119" stroke={filigreeGold} strokeOpacity="0.68" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="130.5" cy="15.5" r="1.4" fill={filigreeGold} fillOpacity="0.85" />

      <path d="M12 180V191C12 194.4 13.4 195.5 16.5 195.5H27" stroke={filigreeGold} strokeOpacity="0.68" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="15.5" cy="191.5" r="1.4" fill={filigreeGold} fillOpacity="0.85" />

      <path d="M134 180V191C134 194.4 132.6 195.5 129.5 195.5H119" stroke={filigreeGold} strokeOpacity="0.78" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="130.5" cy="191.5" r="1.4" fill="#FFF6E9" fillOpacity="0.9" />

      {/* Central Crowned Gate & Crossed Blades Emblem */}
      <circle cx="75.8" cy="106.8" r="39.5" fill="#141117" fillOpacity="0.88" />
      <polygon points="75.8,51 113.5,106.8 75.8,162.5 38.2,106.8" fill="#141117" fillOpacity="0.82" />

      <circle cx="73" cy="103.5" r="39" fill="#231C2A" stroke={`url(#tcgSigilGold-${uid})`} strokeWidth="2.8" />
      <circle cx="73" cy="103.5" r="34.5" fill="#1A1420" stroke="#3D314A" strokeWidth="1.2" />
      <path d="M40 80A39 39 0 0 1 101 71" stroke="#FFF6E9" strokeOpacity="0.84" strokeWidth="1.3" strokeLinecap="round" />

      <polygon points="73,50 110,103.5 73,157 36,103.5" fill="#2A2034" stroke={filigreeGold} strokeOpacity="0.82" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="73,50 73,103.5 36,103.5" fill="#FFD479" fillOpacity="0.22" />
      <polygon points="73,50 110,103.5 73,103.5" fill={accentRing} fillOpacity="0.18" />

      {/* Crown */}
      <path
        d="M44 83L54 55L65.5 73L73 53L80.5 73L92 55L102 83L89 94H57L44 83Z"
        fill="#322540"
        stroke={`url(#tcgSigilGold-${uid})`}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon points="54,55 65.5,73 57.5,86" fill="#FFF6E9" fillOpacity="0.82" />
      <polygon points="92,55 80.5,73 88.5,86" fill="#D67A34" fillOpacity="0.86" />
      <polygon points="73,53 77.5,71 73,79 68.5,71" fill={innerGem} fillOpacity="0.92" />

      {/* Twin Archways */}
      <path
        d="M52 130V94C52 84 61 77 73 77C85 77 94 84 94 94V130L73 145L52 130Z"
        fill="#1A1420"
        stroke={`url(#tcgSigilGold-${uid})`}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Vertical Gate Blade */}
      <polygon points="73,42 78.5,96 73,164 67.5,96" fill="#141117" stroke="#141117" strokeWidth="1.2" />
      <polygon points="73,45 77.2,96 73,159" fill={accentRing} fillOpacity="0.92" />
      <polygon points="73,45 68.8,96 73,159" fill="#FFF6E9" fillOpacity="0.96" />
      <polygon points="54,96 73,90.5 92,96 73,101.5" fill={`url(#tcgSigilGold-${uid})`} stroke="#141117" strokeWidth="1.1" />
      <polygon points="73,153 77.5,161 73,168 68.5,161" fill={`url(#tcgSigilGold-${uid})`} stroke="#141117" strokeWidth="1" />

      {/* Core Gem at Crossguard */}
      <circle cx="73" cy="96" r="8.2" fill="#2A2034" stroke="#FFD479" strokeWidth="1.6" />
      <polygon points="73,88.5 79.5,96 73,103.5 66.5,96" fill={innerGem} />
      <polygon points="73,90.2 76.5,96 73,101.8 69.5,96" fill="#FFF6E9" fillOpacity="0.95" />
      <circle cx="71.2" cy="93.8" r="1.4" fill="#FFF6E9" />

      {/* Upper Curve Specular Sheen */}
      <path
        d="M3 78C36 52 84 30 143 17V16C143 8.5 137 2.5 129.5 2.5H16C8.5 2.5 2.5 8.5 2.5 16V78Z"
        fill={`url(#tcgCurveSheen-${uid})`}
      />
    </svg>
  );
});

export const CardBackFoilSvg: React.FC<IconProps> = ({ className = 'w-full h-full' }) => (
  <TcgCardBackSvg side="pack" className={className} />
);

export const GraveyardSkullIcon: React.FC<IconProps & { activeGlow?: boolean }> = React.memo(({
  className = 'w-6 h-6',
  activeGlow = false,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`skullMetal-${uid}`} x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={activeGlow ? '#94A3B8' : '#64748B'} />
          <stop offset="0.32" stopColor={activeGlow ? '#4C1D95' : '#2A243E'} />
          <stop offset="0.72" stopColor="#141024" />
          <stop offset="100%" stopColor="#07050F" />
        </linearGradient>
        <radialGradient id={`skullEye-${uid}`} cx="45%" cy="45%" r="55%">
          <stop offset="0%" stopColor={activeGlow ? '#FFFFFF' : '#FECACA'} />
          <stop offset="0.45" stopColor={activeGlow ? '#F43F5E' : '#EF4444'} />
          <stop offset="100%" stopColor={activeGlow ? '#C084FC' : '#7C3AED'} />
        </radialGradient>
      </defs>
      {/* Solid cast shadow */}
      <path
        d="M17.5 4.8C11.4 4.8 6.8 9 6.8 14.8C6.8 18 8.3 20.4 10.6 21.9V26.2C10.6 27.3 11.5 28.2 12.6 28.2H22.4C23.5 28.2 24.4 27.3 24.4 26.2V21.9C26.7 20.4 28.2 18 28.2 14.8C28.2 9 23.6 4.8 17.5 4.8Z"
        fill="#020107"
        fillOpacity="0.88"
      />
      {/* Thick beveled dark-metal skull silhouette */}
      <path
        d="M16 3C9.9 3 5.3 7.2 5.3 13C5.3 16.2 6.8 18.6 9.1 20.1V24.6C9.1 25.8 10 26.8 11.2 26.8H20.8C22 26.8 22.9 25.8 22.9 24.6V20.1C25.2 18.6 26.7 16.2 26.7 13C26.7 7.2 22.1 3 16 3Z"
        fill={`url(#skullMetal-${uid})`}
        stroke={activeGlow ? '#F43F5E' : '#04020A'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Warm top-left rim light */}
      <path
        d="M6.8 13C6.8 8.1 10.8 4.4 16 4.4C18.5 4.4 20.6 5.2 22.2 6.6"
        stroke="#FDE68A"
        strokeOpacity={activeGlow ? '0.95' : '0.72'}
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* Bottom-right deep bevel shadow */}
      <path
        d="M25.2 13.4C25.2 16.3 23.9 18.3 21.7 19.6V24.4C21.7 25 21.3 25.4 20.6 25.4H13.2"
        stroke="#020108"
        strokeOpacity="0.92"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Cheekbone bevel highlights */}
      <path d="M7.6 16.4L10.4 17.8M24.4 16.4L21.6 17.8" stroke="#94A3B8" strokeOpacity="0.48" strokeWidth="1" strokeLinecap="round" />
      {/* Subtle forehead rune engraving */}
      <path
        d="M16 5.6V10.4M14 7.2L16 9L18 7.2"
        stroke={activeGlow ? '#FDE68A' : '#FB7185'}
        strokeOpacity={activeGlow ? '0.95' : '0.78'}
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Deep recessed eye sockets with crimson-violet glowing cores */}
      <ellipse cx="11.6" cy="14.2" rx="2.9" ry="2.6" fill="#06020C" stroke="#020106" strokeWidth="1" />
      <ellipse cx="20.4" cy="14.2" rx="2.9" ry="2.6" fill="#06020C" stroke="#020106" strokeWidth="1" />
      <circle cx="11.6" cy="14.2" r={activeGlow ? '2.15' : '1.65'} fill={`url(#skullEye-${uid})`} />
      <circle cx="20.4" cy="14.2" r={activeGlow ? '2.15' : '1.65'} fill={`url(#skullEye-${uid})`} />
      <circle cx="11.2" cy="13.8" r="0.55" fill="#FFF1F2" />
      <circle cx="20" cy="13.8" r="0.55" fill="#FFF1F2" />
      {/* Nasal crevice */}
      <polygon points="16,16.4 17.5,19.4 14.5,19.4" fill="#05020A" stroke="#1E1B3A" strokeWidth="0.6" />
      {/* Sculpted jaw teeth */}
      <path d="M12.2 22.4V26.4M16 22.4V26.4M19.8 22.4V26.4" stroke="#05020A" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M11 22H21" stroke="#05020A" strokeWidth="1" />
    </svg>
  );
});

export const CardTearDamageSvg: React.FC<IconProps & { hpPct?: number }> = React.memo(({
  className = 'w-full h-full',
  hpPct = 35,
}) => {
  // 76–100% HP: Pristine cardstock (zero tear overlay)
  if (hpPct > 75) return null;

  // 51–75% HP ("nick"): 1 crisp edge nick + 1–2 white torn paper fibers + subtle shadow crease + folded corner flap
  if (hpPct > 50) {
    return (
      <svg viewBox="0 0 100 144" preserveAspectRatio="none" fill="none" className={className} aria-hidden="true">
        {/* Crisp upper-right border nick revealing inner cream backing */}
        <polygon points="100,26 91,31 94,35 100,34" fill="#0E0A13" />
        <polygon points="91,31 95.5,28.5 94,35" fill="#F5EAD6" fillOpacity="0.92" />
        {/* 2 torn white paper fiber wisps */}
        <polyline points="92,31 87,33" stroke="#FFF8EC" strokeWidth="1.1" strokeLinecap="round" />
        <polyline points="93,34 89,37" stroke="#FFF8EC" strokeOpacity="0.78" strokeWidth="0.85" strokeLinecap="round" />
        {/* Subtle fold crease + tucked corner flap */}
        <path d="M84,144 L91,132 L100,136" stroke="#0B0810" strokeOpacity="0.45" strokeWidth="1" />
        <polygon points="90,144 100,134 100,144" fill="#18121E" fillOpacity="0.68" />
        <polygon points="90,144 93,134 100,134" fill="#EFE0C6" stroke="#2B1E1A" strokeWidth="0.75" strokeLinejoin="round" />
      </svg>
    );
  }

  // 26–50% HP ("frayed"): 2–3 tears across outer paper borders, white paper fibers, corner curl/dog-ear, surface scuff
  if (hpPct > 25) {
    return (
      <svg viewBox="0 0 100 144" preserveAspectRatio="none" fill="none" className={className} aria-hidden="true">
        {/* Left-edge border tear exposing cream cardstock + fibers */}
        <polygon points="0,34 13,39 8,45 16,49 0,52" fill="#110C16" />
        <polyline points="1,34 13,39 8,45 16,49 1,52" stroke="#F8EFE0" strokeWidth="1.3" strokeLinejoin="round" />
        <polyline points="12,39 18,41" stroke="#FFFDF8" strokeWidth="0.9" strokeLinecap="round" />
        <polyline points="15,49 20,51" stroke="#FFFDF8" strokeOpacity="0.8" strokeWidth="0.8" strokeLinecap="round" />

        {/* Top-right edge nick */}
        <polygon points="100,22 89,27 93,32 100,31" fill="#110C16" />
        <polyline points="100,22 89,27 93,32 100,31" stroke="#F8EFE0" strokeWidth="1.15" strokeLinejoin="round" />

        {/* Bottom-right torn dog-ear curl exposing underside paper */}
        <polygon points="79,144 100,121 100,144" fill="#0B0810" />
        <path
          d="M79,144 C84,132 90,126 100,121 L92,135 Z"
          fill="#EFE0C6"
          stroke="#2B1E1A"
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
        <polyline points="82,137 77,134" stroke="#FFFDF8" strokeOpacity="0.85" strokeWidth="0.85" strokeLinecap="round" />

        {/* Paper surface scuff fold */}
        <path d="M18,108 L40,118 L34,122" stroke="#FFF8EC" strokeOpacity="0.28" strokeWidth="1" strokeLinecap="round" />
        <path d="M19,109 L41,119" stroke="#09060E" strokeOpacity="0.45" strokeWidth="0.85" strokeLinecap="round" />
      </svg>
    );
  }

  // 1–25% HP ("critical"): deep ragged tears reaching into art edge exposing inner cream backing & dark void beneath, ragged fibers, crimson-amber under-glow
  return (
    <svg viewBox="0 0 100 144" preserveAspectRatio="none" fill="none" className={className} aria-hidden="true">
      {/* Upper-left torn away corner */}
      <polygon points="0,0 18,0 11,8 15,15 0,21" fill="#08050C" />
      <polyline points="18,0 11,8 15,15 0,21" stroke="#F8EFE0" strokeWidth="1.5" strokeLinejoin="round" />
      <polyline points="11,8 19,10" stroke="#FFFDF8" strokeWidth="0.9" strokeLinecap="round" />

      {/* Deep diagonal ragged tear reaching into art window */}
      <polygon
        points="0,42 18,49 14,57 33,64 29,71 42,74 26,77 10,66 14,59 0,53"
        fill="#08050C"
      />
      <polyline
        points="0,42 18,49 14,57 33,64 29,71 42,74"
        stroke="#F5B94A"
        strokeOpacity="0.65"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <polyline
        points="0,42 18,49 14,57 33,64 29,71 42,74"
        stroke="#F8EFE0"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <polyline
        points="0,53 14,59 10,66 26,77 42,74"
        stroke="#FFFDF8"
        strokeOpacity="0.92"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />

      {/* Right-side deep tear + crimson/amber distress edge */}
      <polygon points="100,66 80,74 85,82 68,90 83,93 100,82" fill="#08050C" />
      <polyline points="100,66 80,74 85,82 68,90" stroke="#F26B7A" strokeOpacity="0.72" strokeWidth="2" strokeLinejoin="round" />
      <polyline points="100,66 80,74 85,82 68,90" stroke="#EFE0C6" strokeWidth="1.25" strokeLinejoin="round" />

      {/* Bottom-right large torn corner curl */}
      <polygon points="72,144 100,112 100,144" fill="#06040A" />
      <path
        d="M72,144 C78,128 87,120 100,112 L90,132 Z"
        fill="#EFE0C6"
        stroke="#2B1E1A"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Ragged torn paper fiber strands */}
      <polyline points="42,74 49,76" stroke="#FFFDF8" strokeWidth="1" strokeLinecap="round" />
      <polyline points="68,90 61,93" stroke="#FFFDF8" strokeWidth="1" strokeLinecap="round" />
      <polyline points="75,134 69,131" stroke="#F5EAD6" strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  );
});

export const CardTearApartDestroyFx: React.FC<IconProps> = React.memo(({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 100 140" fill="none" className={className} aria-hidden="true">
    {/* 3 ragged torn cardstock strips drifting downward & fading cleanly */}
    <g className="animate-tear-strip-a" style={{ transformOrigin: '28px 54px' }}>
      <polygon
        points="8,14 44,10 38,44 46,72 34,116 10,122 6,64"
        fill="#EAD6B7"
        stroke="#2B1E1A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon points="14,22 36,19 32,96 14,100" fill="#231C2A" fillOpacity="0.88" />
    </g>
    <g className="animate-tear-strip-b" style={{ transformOrigin: '54px 68px' }}>
      <polygon
        points="42,16 66,14 62,56 70,92 56,126 38,118 46,72"
        fill="#F5EAD6"
        stroke="#2B1E1A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon points="46,28 60,26 58,92 44,90" fill="#3B253A" fillOpacity="0.84" />
    </g>
    <g className="animate-tear-strip-c" style={{ transformOrigin: '78px 62px' }}>
      <polygon
        points="64,18 92,22 90,76 88,120 62,124 70,88 64,52"
        fill="#D7BD97"
        stroke="#2B1E1A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon points="68,30 85,32 82,100 66,102" fill="#1F1826" fillOpacity="0.86" />
    </g>
  </svg>
));

export const RarityBurstSvg: React.FC<{ rarity: CardRarity; className?: string }> = ({
  rarity,
  className = 'w-[220px] h-[270px]',
}) => {
  if (rarity === 'COMMON') {
    return (
      <svg viewBox="0 0 220 270" fill="none" className={className} aria-hidden="true">
        <circle cx="110" cy="135" r="98" stroke="#E2E8F0" strokeOpacity="0.62" strokeWidth="6" />
        <circle cx="110" cy="135" r="78" stroke="#CBD5E1" strokeOpacity="0.48" strokeWidth="3" />
        <polygon points="110,24 114,42 110,48 106,42" fill="#E2E8F0" fillOpacity="0.85" />
        <polygon points="110,246 114,228 110,222 106,228" fill="#CBD5E1" fillOpacity="0.85" />
      </svg>
    );
  }
  if (rarity === 'RARE') {
    return (
      <svg viewBox="0 0 220 270" fill="none" className={className} aria-hidden="true">
        <circle cx="110" cy="135" r="94" stroke="#22D3EE" strokeOpacity="0.78" strokeWidth="5" />
        <circle cx="110" cy="135" r="74" stroke="#67E8F9" strokeOpacity="0.52" strokeWidth="2.5" />
        <polygon points="110,6 122,114 212,135 122,156 110,264 98,156 8,135 98,114" fill="#06B6D4" fillOpacity="0.72" />
        <polygon points="110,32 117,120 188,135 117,150 110,238 103,150 32,135 103,120" fill="#ECFEFF" fillOpacity="0.92" />
        <polygon points="34,52 110,126 186,52 120,135 186,218 110,144 34,218 100,135" fill="#38BDF8" fillOpacity="0.56" />
      </svg>
    );
  }
  if (rarity === 'MYTHIC' || rarity === 'EPIC') {
    return (
      <svg viewBox="0 0 220 270" fill="none" className={className} aria-hidden="true">
        <polygon points="110,6 130,104 214,62 146,126 218,166 136,152 170,248 110,168 50,248 84,152 2,166 74,126 6,62 90,104" fill="#C026D3" fillOpacity="0.82" />
        <polygon points="110,28 122,114 196,82 134,132 192,188 124,148 110,240 96,148 28,188 86,132 24,82 98,114" fill="#FDE68A" fillOpacity="0.78" />
        <polygon points="34,34 44,44 34,54 24,44" fill="#FDE68A" />
        <polygon points="186,36 196,46 186,56 176,46" fill="#E879F9" />
        <polygon points="26,206 36,216 26,226 16,216" fill="#C084FC" />
        <polygon points="192,204 202,214 192,224 182,214" fill="#FDE68A" />
        <polygon points="110,14 116,24 110,34 104,24" fill="#FFFFFF" />
      </svg>
    );
  }
  if (rarity === 'SHADOW') {
    return (
      <svg viewBox="0 0 220 270" fill="none" className={className} aria-hidden="true">
        {/* Obsidian Smoke Burst Polygons */}
        <polygon points="20,58 72,18 122,28 192,40 208,136 186,232 110,260 28,234 10,138" fill="#06040A" fillOpacity="0.96" stroke="#7C3AED" strokeOpacity="0.75" strokeWidth="2.4" />
        <polygon points="44,68 92,38 148,46 182,110 166,206 94,228 38,196 28,118" fill="#12091C" fillOpacity="0.88" />
        {/* Hollow Rune Circle */}
        <circle cx="110" cy="135" r="88" stroke="#E4E4E7" strokeOpacity="0.72" strokeWidth="2.5" />
        <circle cx="110" cy="135" r="76" stroke="#EF4444" strokeOpacity="0.72" strokeWidth="2" />
        {/* Jagged Crimson & Violet Lightning Polygons */}
        <polygon points="16,42 54,68 42,88 86,118 76,126 32,94 42,72" fill="#EF4444" />
        <polygon points="204,46 164,76 178,98 134,124 142,130 188,100 174,78" fill="#A855F7" />
        <polygon points="22,228 64,192 50,170 94,146 86,140 40,168 54,190" fill="#C026D3" />
        <polygon points="198,226 156,190 170,168 126,144 134,138 180,166 166,188" fill="#DC2626" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 270" fill="none" className={className} aria-hidden="true">
      {/* Massive Molten Gold Sunburst + Gold Shard Particles */}
      <polygon points="110,2 126,102 212,48 142,122 218,144 138,146 196,216 124,162 110,266 96,162 24,216 82,146 2,144 78,122 8,48 94,102" fill="#F59E0B" fillOpacity="0.9" />
      <polygon points="110,24 122,112 184,74 132,126 194,142 130,142 164,202 118,154 110,236 102,154 56,202 90,142 26,142 88,126 36,74 98,112" fill="#FEF3C7" fillOpacity="0.9" />
      <circle cx="110" cy="135" r="56" fill="#FFFFFF" fillOpacity="0.62" />
      <polygon points="32,26 42,36 32,46 22,36" fill="#FFE08A" />
      <polygon points="188,28 198,38 188,48 178,38" fill="#FFB84D" />
      <polygon points="24,220 34,230 24,240 14,230" fill="#FFE08A" />
      <polygon points="194,218 204,228 194,238 184,228" fill="#F59E0B" />
    </svg>
  );
};

export const SkillMedallionSvg: React.FC<{
  skillId: string;
  category: SkillCategory;
  level?: number;
  className?: string;
}> = ({ skillId, category, level = 1, className = 'w-11 h-11' }) => {
  const uid = useId().replace(/:/g, '');
  const palette: Record<
    SkillCategory,
    { rimTop: string; rimBot: string; well: string; glyph: string; core: string }
  > = {
    shadow: { rimTop: '#E9D5FF', rimBot: '#4C1D95', well: '#120529', glyph: '#C084FC', core: '#EF4444' },
    oracle: { rimTop: '#E0F2FE', rimBot: '#0369A1', well: '#041A33', glyph: '#67E8F9', core: '#FFFFFF' },
    combat: { rimTop: '#FECACA', rimBot: '#991B1B', well: '#22060D', glyph: '#F87171', core: '#FEF3C7' },
    utility: { rimTop: '#FEF3C7', rimBot: '#B45309', well: '#241204', glyph: '#FBBF24', core: '#FFFFFF' },
  };
  const p = palette[category];

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`medRim-${uid}`} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.rimTop} />
          <stop offset="0.45" stopColor={p.glyph} />
          <stop offset="100%" stopColor={p.rimBot} />
        </linearGradient>
      </defs>

      {/* Cast Shadow */}
      <circle cx="33.5" cy="34" r="26.5" fill="#020107" fillOpacity="0.88" />
      {/* Level >= 5 Golden Crown Aura Ring */}
      {level >= 5 && (
        <circle cx="32" cy="32" r="29" stroke="#FDE68A" strokeOpacity="0.85" strokeWidth="1.6" />
      )}
      {/* Outer Beveled Metal Ring */}
      <circle cx="32" cy="32" r="26" fill={`url(#medRim-${uid})`} stroke="#070412" strokeWidth="1.4" />
      {/* Recessed Obsidian Inner Dish with AO */}
      <circle cx="32" cy="32" r="20.5" fill={p.well} stroke="#04020B" strokeWidth="1.8" />
      <path d="M14 40A20 20 0 0 1 40 14A18.5 18.5 0 0 0 14 40Z" fill="#010105" fillOpacity="0.85" />
      {/* Level >= 2 Inner Arcane Ring */}
      {level >= 2 && (
        <circle cx="32" cy="32" r="17" stroke={p.rimTop} strokeOpacity="0.48" strokeWidth="1.2" />
      )}
      {/* Level >= 3 Cardinal Crystal Nodes */}
      {level >= 3 && (
        <>
          <polygon points="32,4 35,8 32,12 29,8" fill={p.core} />
          <polygon points="32,52 35,56 32,60 29,56" fill={p.core} />
          <polygon points="4,32 8,29 12,32 8,35" fill={p.core} />
          <polygon points="52,32 56,29 60,32 56,35" fill={p.core} />
        </>
      )}

      {/* Skill-Specific Center Glyph */}
      {skillId === 'shadow-affinity' && (
        <>
          <polygon points="32,15 44,32 32,49 20,32" fill={p.rimBot} stroke={p.rimTop} strokeWidth="1.4" />
          <polygon points="32,15 32,32 20,32" fill={p.rimTop} fillOpacity="0.9" />
          <polygon points="32,22 39,32 32,42 25,32" fill={p.core} />
        </>
      )}
      {skillId === 'prophets-eye' && (
        <>
          <path d="M15 32C20 22 26 19 32 19C38 19 44 22 49 32C44 42 38 45 32 45C26 45 20 42 15 32Z" fill="#092A4F" stroke={p.rimTop} strokeWidth="1.6" />
          <circle cx="32" cy="32" r="7" fill={p.glyph} />
          <polygon points="32,24 35,32 32,40 29,32" fill="#041A33" />
          <circle cx="32" cy="32" r="2.2" fill="#FFFFFF" />
        </>
      )}
      {skillId === 'blade-resonance' && (
        <>
          <polygon points="32,13 38,24 35,44 29,44 26,24" fill={p.rimTop} stroke="#070412" strokeWidth="1.2" />
          <polygon points="21,39 43,39 39,44 25,44" fill="#FDE68A" />
          <rect x="30" y="44" width="4" height="6" fill={p.rimBot} />
        </>
      )}
      {skillId === 'aegis-ward' && (
        <>
          <path d="M32 16L45 21V31C45 40 39 46 32 49C25 46 19 40 19 31V21L32 16Z" fill={p.rimBot} stroke={p.rimTop} strokeWidth="1.6" />
          <polygon points="32,21 40,24.5 32,39 24,24.5" fill={p.glyph} />
          <circle cx="32" cy="31" r="2.8" fill={p.core} />
        </>
      )}
      {skillId === 'chain-weaver' && (
        <>
          <polygon points="24,20 35,20 31,32 20,32" stroke={p.rimTop} strokeWidth="2.8" />
          <polygon points="33,32 44,32 40,44 29,44" stroke={p.glyph} strokeWidth="2.8" />
          <circle cx="32" cy="32" r="3" fill={p.core} />
        </>
      )}
      {(skillId === 'sovereigns-echo' || skillId === 'shadow-monarch') && (
        <g>
          <path d="M18 42L21 22L28 31L32 17L36 31L43 22L46 42H18Z" fill="#27272A" stroke="#F4F4F5" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="32,24 37,33 32,40 27,33" fill="#FFFFFF" />
          <polygon points="32,27 34.5,33 32,37 29.5,33" fill="#050507" />
        </g>
      )}
      {skillId === 'collectors-focus' && (
        <>
          <polygon points="32,15 46,27 40,46 24,46 18,27" fill={p.rimBot} stroke={p.rimTop} strokeWidth="1.5" />
          <polygon points="32,15 46,27 32,32" fill={p.core} fillOpacity="0.9" />
          <polygon points="32,15 18,27 32,32" fill={p.glyph} fillOpacity="0.9" />
          <circle cx="32" cy="33" r="3.4" fill="#FFFFFF" />
        </>
      )}
      {skillId === 'gatebreaker' && (
        <>
          <polygon points="32,14 44,24 44,44 20,44 20,24" fill="#0B0616" stroke={p.rimTop} strokeWidth="1.6" />
          <polygon points="32,20 38,32 32,42 26,32" fill={p.glyph} />
          <circle cx="32" cy="30" r="2.5" fill={p.core} />
        </>
      )}
    </svg>
  );
};

export const BurnAshShatterSvg: React.FC<{ className?: string }> = ({
  className = 'w-20 h-24',
}) => (
  <svg viewBox="0 0 80 96" fill="none" className={className} aria-hidden="true">
    <polygon points="40,8 48,26 36,34 26,20" fill="#F97316" fillOpacity="0.92" stroke="#FEF3C7" strokeWidth="1" />
    <polygon points="56,22 70,38 54,48 44,34" fill="#A1A1AA" fillOpacity="0.88" stroke="#E4E4E7" strokeWidth="0.9" />
    <polygon points="14,32 30,40 24,56 10,48" fill="#EA580C" fillOpacity="0.9" />
    <polygon points="36,42 52,54 40,72 26,58" fill="#52525B" fillOpacity="0.94" stroke="#FDE68A" strokeWidth="1" />
    <polygon points="52,64 68,74 58,88 44,78" fill="#27272A" fillOpacity="0.92" stroke="#F97316" strokeWidth="0.9" />
    <polygon points="20,66 34,76 24,90 12,80" fill="#71717A" fillOpacity="0.86" />
    <circle cx="40" cy="48" r="4" fill="#FEF3C7" />
  </svg>
);

export const ArenaHiddenCardBackSvg: React.FC<{
  side?: 'player' | 'opponent';
  roleLabel?: string;
  className?: string;
}> = ({ side = 'opponent', className = 'w-[68px] h-[94px]' }) => {
  return (
    <div className={`relative select-none ${className}`}>
      <TcgCardBackSvg side={side} className="w-full h-full" />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 4. PROFILE MASCOT PORTRAIT, FACETED CRYSTALS, STORE & SEASON ICONS */
/* ------------------------------------------------------------------ */

export const PlayerMascotPortraitSvg: React.FC<{
  rank?: string;
  living?: boolean;
  className?: string;
}> = ({ rank = 'E', living = false, className = 'w-16 h-16' }) => {
  const uid = useId().replace(/:/g, '');
  const isHigh = rank === 'S' || rank === 'ASCENDED' || rank === 'A';
  const hoodGlow = isHigh ? '#F59E0B' : '#A855F7';
  const eyeTint = isHigh ? '#FEF08A' : '#38BDF8';

  return (
    <svg viewBox="0 0 84 84" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`mpFrame-${uid}`} x1="6" y1="6" x2="78" y2="78" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" stopOpacity="0.45" />
          <stop offset="0.35" stopColor="#7C5E99" />
          <stop offset="0.75" stopColor="#2B2138" />
          <stop offset="100%" stopColor="#141117" />
        </linearGradient>
        <radialGradient id={`mpWell-${uid}`} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#46285E" />
          <stop offset="0.58" stopColor="#231C2A" />
          <stop offset="100%" stopColor="#141117" />
        </radialGradient>
        <clipPath id={`mpClip-${uid}`}>
          <rect x="7" y="7" width="68" height="68" rx="18" />
        </clipPath>
      </defs>

      <rect x="9" y="9.5" width="70" height="70" rx="19" fill="#141117" fillOpacity="0.88" />
      <rect x="5" y="5" width="72" height="72" rx="20" fill={`url(#mpFrame-${uid})`} stroke="#141117" strokeWidth="2.2" />
      <rect x="7" y="7" width="68" height="68" rx="18" fill={`url(#mpWell-${uid})`} stroke="#141117" strokeWidth="1.8" />

      <g clipPath={`url(#mpClip-${uid})`}>
        {/* Pop-Surreal Burst Rays & Ambient Shadow Rings */}
        <polygon points="41,38 7,7 26,7" fill={hoodGlow} fillOpacity="0.22" />
        <polygon points="41,38 60,7 75,7 75,24" fill="#F43F5E" fillOpacity="0.16" />
        <circle cx="41" cy="39" r="24" stroke="#C084FC" strokeOpacity="0.25" strokeWidth="1.2" strokeDasharray="3 3" />

        {/* Tiny Shoulder Shadow Pup Familiar */}
        <path d="M56 54L60 44L66 50L70 43L73 56L72 74H55Z" fill="#09090B" stroke="#E4E4E7" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="62" cy="57" r="2.1" fill="#FFFFFF" />
        <circle cx="68" cy="57" r="1.7" fill="#FFFFFF" />
        <circle cx="62.2" cy="57" r="0.8" fill="#09090B" />

        {/* Hoodie Shoulders + Jagged High Collar + Gold Clasp Pin */}
        <path d="M10 78L17 50Q41 44 61 52L66 78Z" fill="#1E1638" stroke="#05030B" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M44 50L61 52L66 78H42Z" fill="#0E091E" fillOpacity="0.72" />
        <polygon points="21,49 27,63 41,57 52,63 57,49 41,52" fill="#312456" stroke="#05030B" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="41,58 45,63 41,69 37,63" fill="#FACC15" stroke="#05030B" strokeWidth="1.6" />

        {/* Oversized Shadow-Tamer Cowl Hood */}
        <path d="M17 44C16 20 28 11 41 11C55 11 65 21 63 44C62 52 52 56 41 56C29 56 18 52 17 44Z" fill="#2A1D4D" stroke="#05030B" strokeWidth="3" strokeLinejoin="round" />
        <path d="M42 11C55 11 65 21 63 44C62 52 52 56 41 56V11Z" fill="#150D2C" fillOpacity="0.65" />
        <path d="M22 25C26 17 34 15 41 15" stroke="#E9D5FF" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />

        {/* Deep Pitch-Black Face Cavern */}
        <ellipse cx="40" cy="36" rx="16.5" ry="15" fill="#05030B" stroke="#090612" strokeWidth="2" />

        {/* Cracked Half-Porcelain Cheek Mask & Glowing Asymmetrical Eyes */}
        <path d="M25 36C25 27 33 23 41 23L38 49C30 49 25 44 25 36Z" fill="#F4F4F5" stroke="#05030B" strokeWidth="2" />
        <polyline points="37,25 34,32 39,37 35,45" stroke="#05030B" strokeWidth="1.4" fill="none" />
        {/* Existing Drawn Eyes with Living Pupil + Solid Face-Tone Eyelid Blink */}
        <g>
          <ellipse cx="32" cy="34.5" rx="3.4" ry="3.8" fill="#05030B" />
          <g className={living ? 'lca-pupil' : ''}>
            <circle cx="32" cy="34.5" r="2.2" fill={eyeTint} />
            <circle cx="31.3" cy="33.6" r="0.8" fill="#FFFFFF" />
          </g>
          <polygon points="44,32.5 53,35.5 45,38" fill="#FFFFFF" />
          <circle cx="48" cy="35.3" r="1.6" fill="#A855F7" className={living ? 'lca-pupil' : ''} />
          {living && (
            <g className="lca-blink-lid">
              <rect x="28" y="30" width="8" height="9" rx="2" fill="#F4F4F5" stroke="#05030B" strokeWidth="1.2" />
              <polygon points="43,31.8 54,35 44.5,38.5" fill="#05030B" />
            </g>
          )}
        </g>
        {/* Jagged Pop-Surreal Mask Grin (Animates existing mouth when living) */}
        <g className={living ? 'lca-mouth-a' : ''}>
          <path d="M29 43Q40 48.5 50 42.5" stroke="#F43F5E" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="32,43.5 34,47 36,44.5 38.5,47.5 41,44.5" fill="#FFFFFF" />
        </g>
        {living && (
          <g className="lca-mouth-b">
            <path d="M28.5 42.5Q40 50 51 42" stroke="#F43F5E" strokeWidth="2.5" strokeLinecap="round" />
            <polygon points="31.5,43 34,48 36.5,44 39.5,48.5 42,44 44.5,47.5 47,43.5" fill="#FFFFFF" />
          </g>
        )}
      </g>

      {/* Top-Left Inner Specular & Bottom AO */}
      <path d="M12 18C12 12 15 9 22 9H64" stroke="#FFF7ED" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="7" y="64" width="68" height="11" rx="8" fill="#020107" fillOpacity="0.28" />
    </svg>
  );
};

export const CrimsonAtkCrystalIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`atkCrys-${uid}`} x1="6" y1="3" x2="26" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF1F2" />
          <stop offset="0.35" stopColor="#FB7185" />
          <stop offset="0.72" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#4C0519" />
        </linearGradient>
      </defs>
      <polygon points="17.5,4.2 26.5,12.5 22.8,29.5 11.8,29.5 8.2,12.5" fill="#020107" fillOpacity="0.82" />
      <polygon points="16,2.5 25,11 21.2,28 10.8,28 7,11" fill={`url(#atkCrys-${uid})`} stroke="#07040E" strokeWidth="1.35" strokeLinejoin="round" />
      <polygon points="16,2.5 16,15 7,11" fill="#FFF1F2" fillOpacity="0.82" />
      <polygon points="16,2.5 25,11 16,15" fill="#FDA4AF" fillOpacity="0.6" />
      <polygon points="7,11 16,15 10.8,28" fill="#BE123C" fillOpacity="0.75" />
      <polygon points="25,11 21.2,28 16,15" fill="#4C0519" fillOpacity="0.78" />
      <polygon points="16,8 19.2,13.5 16,21.5 12.8,13.5" fill="#FFF7ED" fillOpacity="0.86" />
      <circle cx="11.5" cy="8.5" r="1.1" fill="#FFFFFF" />
    </svg>
  );
};

export const CobaltDefCrystalIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`defCrys-${uid}`} x1="5" y1="4" x2="27" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ECFEFF" />
          <stop offset="0.34" stopColor="#38BDF8" />
          <stop offset="0.74" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#081945" />
        </linearGradient>
      </defs>
      <polygon points="17.5,4.2 27.5,10 25,23 17.5,29.5 10,23 7.5,10" fill="#020107" fillOpacity="0.82" />
      <polygon points="16,2.5 26,8.5 23.5,21.5 16,28 8.5,21.5 6,8.5" fill={`url(#defCrys-${uid})`} stroke="#07040E" strokeWidth="1.35" strokeLinejoin="round" />
      <polygon points="16,2.5 16,14.5 6,8.5" fill="#E0F2FE" fillOpacity="0.86" />
      <polygon points="16,2.5 26,8.5 16,14.5" fill="#7DD3FC" fillOpacity="0.62" />
      <polygon points="6,8.5 16,14.5 8.5,21.5" fill="#0284C7" fillOpacity="0.68" />
      <polygon points="26,8.5 23.5,21.5 16,14.5" fill="#1E3A8A" fillOpacity="0.78" />
      <polygon points="16,9 20,14 16,21 12,14" fill="#F0F9FF" fillOpacity="0.9" />
      <circle cx="11.2" cy="8.2" r="1.1" fill="#FFFFFF" />
    </svg>
  );
};

export const LockedRuneChainMedallion: React.FC<{ unlocked?: boolean; className?: string }> = ({
  unlocked = false,
  className = 'w-9 h-9',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`lrcRim-${uid}`} x1="5" y1="5" x2="35" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={unlocked ? '#FEF3C7' : '#94A3B8'} />
          <stop offset="0.5" stopColor={unlocked ? '#F59E0B' : '#475569'} />
          <stop offset="100%" stopColor={unlocked ? '#78350F' : '#0F172A'} />
        </linearGradient>
      </defs>
      <circle cx="21.5" cy="21.8" r="15.5" fill="#020107" fillOpacity="0.88" />
      <circle cx="20" cy="20" r="15.5" fill={`url(#lrcRim-${uid})`} stroke="#05030B" strokeWidth="1.3" />
      <circle cx="20" cy="20" r="11.8" fill={unlocked ? '#1E113A' : '#0E0B1A'} stroke="#04020A" strokeWidth="1.4" />
      {/* Diagonal Chain Bars when locked */}
      {!unlocked && (
        <>
          <line x1="9" y1="11" x2="31" y2="29" stroke="#64748B" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
          <line x1="31" y1="11" x2="9" y2="29" stroke="#475569" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
        </>
      )}
      {/* Carved Rune Padlock Core */}
      <path
        d={unlocked ? 'M15 17V13.5A5 5 0 0 1 25 12' : 'M15 17V14A5 5 0 0 1 25 14V17'}
        stroke={unlocked ? '#FDE68A' : '#CBD5E1'}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="13" y="17" width="14" height="11" rx="3" fill={unlocked ? '#A855F7' : '#27203D'} stroke={unlocked ? '#FEF3C7' : '#94A3B8'} strokeWidth="1.3" />
      <circle cx="20" cy="21.5" r="1.7" fill={unlocked ? '#FEF08A' : '#090612'} />
      <line x1="20" y1="23" x2="20" y2="25.5" stroke={unlocked ? '#FEF08A' : '#090612'} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

export const AuraRingEmblemIcon: React.FC<{ unlocked?: boolean; className?: string }> = ({
  unlocked = false,
  className = 'w-9 h-9',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`auraRim-${uid}`} x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={unlocked ? '#FFF2A8' : '#E2D8F0'} />
          <stop offset="0.48" stopColor={unlocked ? '#C084FC' : '#9E8CC0'} />
          <stop offset="100%" stopColor={unlocked ? '#7E22CE' : '#584B78'} />
        </linearGradient>
      </defs>
      <circle cx="21" cy="21.5" r="15.5" fill="#0B0712" fillOpacity="0.72" />
      <circle cx="20" cy="20" r="15.5" fill={unlocked ? '#251738' : '#2A2238'} stroke={`url(#auraRim-${uid})`} strokeWidth="2.6" />
      <circle cx="20" cy="20" r="11.2" stroke={unlocked ? '#FFE291' : '#A999C4'} strokeOpacity={unlocked ? 1 : 0.72} strokeWidth="1.5" strokeDasharray="3.5 2.5" />
      <polygon
        points="20,9 23.2,16.8 31,20 23.2,23.2 20,31 16.8,23.2 9,20 16.8,16.8"
        fill={unlocked ? '#D8A6FF' : '#6A5B88'}
        stroke={unlocked ? '#FFF6E9' : '#D9CCE6'}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="2.8" fill={unlocked ? '#FFFFFF' : '#E6DCFA'} />
    </svg>
  );
};

export const TelegramStarCoinIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`tgStarRim-${uid}`} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="0.32" stopColor="#FDE047" />
          <stop offset="0.72" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={`tgStarWell-${uid}`} x1="7" y1="7" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1C0F04" />
          <stop offset="0.6" stopColor="#451A03" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      {/* 2.5D Shadow & Rim */}
      <circle cx="17.5" cy="18" r="12.2" fill="#020107" fillOpacity="0.8" />
      <circle cx="16.2" cy="16.5" r="12.2" fill="#78350F" stroke="#451A03" strokeWidth="0.8" />
      <circle cx="15" cy="15" r="12.2" fill={`url(#tgStarRim-${uid})`} stroke="#FFFBEB" strokeOpacity="0.7" strokeWidth="0.7" />
      <circle cx="15" cy="15" r="9.4" fill={`url(#tgStarWell-${uid})`} stroke="#451A03" strokeWidth="0.9" />
      {/* Faceted Star Center */}
      <polygon
        points="15,7.4 17.4,12.2 22.6,12.9 18.8,16.5 19.7,21.7 15,19.2 10.3,21.7 11.2,16.5 7.4,12.9 12.6,12.2"
        fill="#FDE047"
        stroke="#FFFBEB"
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      <polygon points="15,7.4 15,15 10.3,21.7 11.2,16.5 7.4,12.9 12.6,12.2" fill="#FFFBEB" fillOpacity="0.55" />
      <circle cx="10.2" cy="9.5" r="1.15" fill="#FFFFFF" />
    </svg>
  );
};

export const StoreEmblemIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`stGold-${uid}`} x1="5" y1="6" x2="27" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" />
          <stop offset="0.4" stopColor="#FFD479" />
          <stop offset="0.85" stopColor="#F5B94A" />
          <stop offset="100%" stopColor="#9A5B1A" />
        </linearGradient>
      </defs>
      <rect x="6.5" y="13.5" width="21" height="14" rx="3.5" fill="#141117" fillOpacity="0.8" />
      <rect x="5" y="12" width="21" height="14" rx="3.5" fill="#2A2034" stroke="#141117" strokeWidth="2.2" />
      <path d="M4.5 13C4.5 8.5 8.5 6.5 15.5 6.5C22.5 6.5 26.5 8.5 26.5 13Z" fill="#F26B7A" stroke="#141117" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M10.5 7V25.5M20.5 7V25.5" stroke={`url(#stGold-${uid})`} strokeWidth="1.8" />
      <polygon points="15.5,10.5 18.8,14.8 15.5,19.2 12.2,14.8" fill="#FFD479" stroke="#141117" strokeWidth="1.3" />
      <polygon points="15.5,10.5 15.5,19.2 12.2,14.8" fill="#FFF6E9" />
    </svg>
  );
};

export const SeasonRuneMedallionIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`srRim-${uid}`} x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" />
          <stop offset="0.38" stopColor="#FFD479" />
          <stop offset="0.82" stopColor="#F26B7A" />
          <stop offset="100%" stopColor="#6E2233" />
        </linearGradient>
      </defs>
      <circle cx="15" cy="15.2" r="11" fill="#141117" fillOpacity="0.8" />
      <circle cx="14" cy="14" r="11" fill="#231C2A" stroke={`url(#srRim-${uid})`} strokeWidth="2.4" />
      <polygon points="14,6.4 19.2,10.4 14,14 8.8,10.4" fill="#FFD479" />
      <polygon points="14,14 19.2,17.6 14,21.6 8.8,17.6" fill="#F26B7A" />
      <circle cx="14" cy="14" r="1.8" fill="#FFF6E9" />
    </svg>
  );
};

export const AscendedResultCrestSvg: React.FC<{
  outcome: 'VICTORY' | 'DEFEAT' | 'DRAW';
  className?: string;
}> = ({ outcome, className = 'w-14 h-14' }) => {
  const uid = useId().replace(/:/g, '');
  const isVictory = outcome === 'VICTORY';
  const isDraw = outcome === 'DRAW';

  if (isVictory || isDraw) {
    return (
      <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`arcGold-${uid}`} x1="10" y1="4" x2="60" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFDF5" />
            <stop offset="0.26" stopColor="#FDE047" />
            <stop offset="0.58" stopColor="#D97706" />
            <stop offset="0.86" stopColor="#92400E" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
          <linearGradient id={`arcGoldDark-${uid}`} x1="36" y1="10" x2="64" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="0.52" stopColor="#B45309" />
            <stop offset="100%" stopColor="#3B1504" />
          </linearGradient>
          <linearGradient id={`arcCore-${uid}`} x1="26" y1="10" x2="46" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isDraw ? '#E0F2FE' : '#FFFBEB'} />
            <stop offset="0.38" stopColor={isDraw ? '#38BDF8' : '#FB923C'} />
            <stop offset="0.78" stopColor={isDraw ? '#1D4ED8' : '#E11D48'} />
            <stop offset="100%" stopColor={isDraw ? '#1E1B4B' : '#581C87'} />
          </linearGradient>
        </defs>

        {/* Orbiting Outer Rune Ring & Cardinal Star Diamonds */}
        <circle cx="36" cy="36" r="32" stroke={isDraw ? '#7DD3FC' : '#FDE047'} strokeOpacity="0.52" strokeWidth="1.3" strokeDasharray="7 4" />
        <circle cx="36" cy="36" r="27" stroke={isDraw ? '#38BDF8' : '#FB923C'} strokeOpacity="0.34" strokeWidth="0.9" />
        <polygon points="36,1.5 39,6.5 36,11.5 33,6.5" fill={isDraw ? '#BAE6FD' : '#FEF08A'} stroke="#451A03" strokeWidth="0.9" />
        <polygon points="70.5,36 65.5,39 60.5,36 65.5,33" fill={isDraw ? '#7DD3FC' : '#FBBF24'} stroke="#451A03" strokeWidth="0.8" />
        <polygon points="1.5,36 6.5,39 11.5,36 6.5,33" fill={isDraw ? '#7DD3FC' : '#FBBF24'} stroke="#451A03" strokeWidth="0.8" />
        <polygon points="36,62.5 38.5,66.5 36,70.5 33.5,66.5" fill={isDraw ? '#BAE6FD' : '#F59E0B'} stroke="#451A03" strokeWidth="0.8" />

        {/* Grounded Multi-Step Cast Shadow */}
        <path d="M38 9L57 22L51 54L38 66L25 54L19 22Z" fill="#04020A" fillOpacity="0.86" />

        {/* Layered Beveled Sun-Crown Wings (3 tiers each side) */}
        <polygon points="4,22 21,13 26,33 10,36" fill={`url(#arcGold-${uid})`} stroke="#1C0D03" strokeWidth="2.1" strokeLinejoin="round" />
        <polygon points="9,33 23,27 27,42 15,44" fill={`url(#arcGoldDark-${uid})`} stroke="#1C0D03" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="7,23 20,16 22,27" fill="#FFFDF5" fillOpacity="0.68" />
        <polygon points="68,22 51,13 46,33 62,36" fill={`url(#arcGoldDark-${uid})`} stroke="#1C0D03" strokeWidth="2.1" strokeLinejoin="round" />
        <polygon points="63,33 49,27 45,42 57,44" fill="#78350F" stroke="#1C0D03" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="65,23 52,16 50,27" fill="#FDE047" fillOpacity="0.38" />

        {/* Sculpted Crowned Escutcheon with Recessed Inner Plate */}
        <polygon
          points="36,7 54,19 48,52 36,64 24,52 18,19"
          fill="#1B0B2E"
          stroke={`url(#arcGold-${uid})`}
          strokeWidth="3.6"
          strokeLinejoin="round"
        />
        <polygon points="36,10 51,20 45.5,49.5 36,60 26.5,49.5 21,20" fill="#12061E" stroke="#FDE68A" strokeOpacity="0.4" strokeWidth="0.9" />
        <polygon points="36,10 50.5,20 45.5,49 36,59" fill="#07020D" fillOpacity="0.58" />

        {/* Vertical Radiant Sun-Blade with Beveled Ridge */}
        <polygon
          points="36,10 42.5,28 39,57 36,62 33,57 29.5,28"
          fill={`url(#arcCore-${uid})`}
          stroke="#1C0D03"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon points="36,10.5 36,61 33,55.5 30.2,28" fill="#FFFBEB" fillOpacity="0.92" />

        {/* Sculpted Crown Crossguard + Molten Faceted Core */}
        <polygon
          points="19,24 28,16 36,22.5 44,16 53,24 44,32.5 28,32.5"
          fill={`url(#arcGold-${uid})`}
          stroke="#1C0D03"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <polygon points="21,24 28,18 36,23.5 28,29" fill="#FFFBEB" fillOpacity="0.48" />
        <polygon points="36,25 43.5,35 36,45 28.5,35" fill={isDraw ? '#E0F2FE' : '#FDE047'} stroke="#1C0D03" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="36,26.5 36,43.5 30,35" fill="#FFFDF5" fillOpacity="0.9" />
        <polygon points="36,29 40,35 36,41 32,35" fill={isDraw ? '#38BDF8' : '#FB923C'} />
        <circle cx="35.3" cy="33.8" r="2.2" fill="#FFFFFF" />
      </svg>
    );
  }

  /* DEFEAT: Richly Sculpted Shattered Obsidian Crown Sigil */
  return (
    <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`arcSteel-${uid}`} x1="8" y1="6" x2="62" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="0.34" stopColor="#64748B" />
          <stop offset="0.72" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#09060E" />
        </linearGradient>
        <linearGradient id={`arcRuin-${uid}`} x1="30" y1="12" x2="42" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="0.42" stopColor="#9F1239" />
          <stop offset="100%" stopColor="#2E0414" />
        </linearGradient>
      </defs>

      {/* Cold Fractured Outer Halo */}
      <path d="M13 18A29 29 0 0 1 56 12" stroke="#94A3B8" strokeOpacity="0.4" strokeWidth="1.4" strokeDasharray="6 5" />
      <path d="M60 49A29 29 0 0 1 13 52" stroke="#BE123C" strokeOpacity="0.46" strokeWidth="1.3" strokeDasharray="5 6" />

      {/* Grounded Cast Shadow */}
      <polygon points="18,17 55,19 48,55 37,66 23,55" fill="#020107" fillOpacity="0.94" />

      {/* Left Shattered Obsidian Crown Half with Cold Top-Left Rim */}
      <polygon
        points="9,19 23,10 33,24 30.5,52 19,55 13,35"
        fill="#1E1B3A"
        stroke={`url(#arcSteel-${uid})`}
        strokeWidth="3.1"
        strokeLinejoin="round"
      />
      <polygon points="11.5,20 22.5,12.5 29.5,23.5 16,33" fill="#94A3B8" fillOpacity="0.22" />
      <polyline points="14,26 22.5,14.5 30,23.5" stroke="#E2E8F0" strokeOpacity="0.62" strokeWidth="1.3" />
      <path d="M21 29L25 36L21 43" stroke="#06040C" strokeWidth="1.8" strokeLinecap="round" />

      {/* Right Shattered Crown Half (Dropped Lower & Tilted for Broken Presence) */}
      <polygon
        points="63,25 49,16 39,30 41.5,57 53,59 59,39"
        fill="#0D0A18"
        stroke="#475569"
        strokeWidth="3.1"
        strokeLinejoin="round"
      />
      <polygon points="42.5,31 48.5,19.5 57.5,28.5 51,38" fill="#64748B" fillOpacity="0.14" />
      <polyline points="42,30 48.5,19.5 57,28" stroke="#CBD5E1" strokeOpacity="0.34" strokeWidth="1.1" />
      <path d="M51 34L47 41L50 48" stroke="#040207" strokeWidth="1.8" strokeLinecap="round" />

      {/* Jagged Crimson Abyssal Rift Down the Split */}
      <polygon
        points="35.5,11 41.5,27 34.5,39 41,51 35,64 29,48 32.5,37 28,25"
        fill={`url(#arcRuin-${uid})`}
        stroke="#040207"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Hollow Cold Core */}
      <polygon points="35.5,26 39.5,36 35.5,45 31.5,36" fill="#06040C" stroke="#FB7185" strokeOpacity="0.82" strokeWidth="1.1" />
      <circle cx="35.5" cy="36" r="1.4" fill="#FDA4AF" fillOpacity="0.7" />

      {/* Detached Shattered Shards */}
      <polygon points="16,58 23,54 22,63 14,62" fill="#475569" stroke="#09060E" strokeWidth="1.2" />
      <polygon points="50,60 57,55 56,64 48,63" fill="#9F1239" stroke="#09060E" strokeWidth="1.2" />
      <polygon points="30,6 34,9 32,14" fill="#94A3B8" stroke="#09060E" strokeWidth="0.9" />
      <polygon points="44,9 48,12 43,15" fill="#475569" stroke="#09060E" strokeWidth="0.9" />
    </svg>
  );
};

export const AscendedEngravedWatermarkSvg: React.FC<{
  isVictory: boolean;
  className?: string;
}> = ({ isVictory, className = 'w-[262px] h-[196px]' }) => {
  const strokeTone = isVictory ? '#FDE68A' : '#FCA5A5';
  return (
    <svg viewBox="0 0 260 196" fill="none" className={className} aria-hidden="true">
      <circle cx="130" cy="96" r="80" stroke={strokeTone} strokeOpacity="0.14" strokeWidth="1.6" strokeDasharray="8 6" />
      <circle cx="130" cy="96" r="64" stroke={strokeTone} strokeOpacity="0.18" strokeWidth="1.2" />
      <polygon points="130,18 198,96 130,174 62,96" stroke={strokeTone} strokeOpacity="0.14" strokeWidth="1.4" />
      {/* Engraved Twin Laurel Sprigs */}
      <path d="M52 140C34 114 34 74 56 48" stroke={strokeTone} strokeOpacity="0.22" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M208 140C226 114 226 74 204 48" stroke={strokeTone} strokeOpacity="0.22" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="44" cy="116" rx="8" ry="4" transform="rotate(-30 44 116)" fill={strokeTone} fillOpacity="0.16" />
      <ellipse cx="40" cy="94" rx="8" ry="4" transform="rotate(-12 40 94)" fill={strokeTone} fillOpacity="0.16" />
      <ellipse cx="44" cy="72" rx="8" ry="4" transform="rotate(14 44 72)" fill={strokeTone} fillOpacity="0.16" />
      <ellipse cx="216" cy="116" rx="8" ry="4" transform="rotate(30 216 116)" fill={strokeTone} fillOpacity="0.16" />
      <ellipse cx="220" cy="94" rx="8" ry="4" transform="rotate(12 220 94)" fill={strokeTone} fillOpacity="0.16" />
      <ellipse cx="216" cy="72" rx="8" ry="4" transform="rotate(-14 216 72)" fill={strokeTone} fillOpacity="0.16" />
    </svg>
  );
};

export const MailboxEnvelopeIcon: React.FC<{
  unread?: boolean;
  className?: string;
}> = ({ unread = false, className = 'w-4 h-4' }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`mbMetal-${uid}`} x1="3" y1="5" x2="25" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" />
          <stop offset="0.45" stopColor="#FFD479" />
          <stop offset="100%" stopColor="#C7882C" />
        </linearGradient>
        <linearGradient id={`mbBody-${uid}`} x1="4" y1="7" x2="24" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B2A48" />
          <stop offset="0.65" stopColor="#231C2A" />
          <stop offset="100%" stopColor="#1A1420" />
        </linearGradient>
      </defs>
      <rect
        x="3.5"
        y="6.5"
        width="21"
        height="15"
        rx="4"
        fill={`url(#mbBody-${uid})`}
        stroke={`url(#mbMetal-${uid})`}
        strokeWidth="1.8"
      />
      <path
        d="M4.5 8.5 L14 15.4 L23.5 8.5"
        stroke={`url(#mbMetal-${uid})`}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.2 20 L10.6 14.5 M22.8 20 L17.4 14.5"
        stroke="#B8A9C9"
        strokeOpacity="0.48"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle
        cx="14"
        cy="15"
        r="2.4"
        fill={unread ? '#F26B7A' : '#3DDC97'}
        stroke="#141117"
        strokeWidth="1.1"
      />
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* 12. AUTO-DRAWN UNIQUE PASSIVE SKILL EFFECT ICONS (54 MOTIFS)       */
/* ------------------------------------------------------------------ */

export const SkillEffectIconSvg: React.FC<{
  effectType: SkillEffectType;
  iconKey?: SkillIconKey;
  originType?: SkillOriginType;
  level?: number;
  className?: string;
}> = ({ effectType, iconKey, originType = 'NORMAL', level = 1, className = 'w-11 h-11' }) => {
  const uid = useId().replace(/:/g, '');
  const resolvedKey: SkillIconKey =
    iconKey ??
    (effectType === 'HEALING'
      ? 'heal-chalice'
      : effectType === 'BOOSTER'
        ? 'boost-chevron'
        : effectType === 'STANCE_SWAP'
          ? 'swap-twin-arrows'
          : 'nerf-shard');

  const palettes: Record<
    SkillEffectType,
    { rimTop: string; rimMid: string; rimBot: string; well: string; glow: string; accent: string }
  > = {
    HEALING: {
      rimTop: '#FEF3C7',
      rimMid: '#34D399',
      rimBot: '#065F46',
      well: '#042318',
      glow: '#6EE7B7',
      accent: '#FBBF24',
    },
    BOOSTER: {
      rimTop: '#FEF08A',
      rimMid: '#EF4444',
      rimBot: '#7F1D1D',
      well: '#26080B',
      glow: '#FCA5A5',
      accent: '#38BDF8',
    },
    STANCE_SWAP: {
      rimTop: '#F5D0FE',
      rimMid: '#A855F7',
      rimBot: '#4C1D95',
      well: '#18052A',
      glow: '#E879F9',
      accent: '#F43F5E',
    },
    STANCE_NERF: {
      rimTop: '#FECACA',
      rimMid: '#DC2626',
      rimBot: '#450A0A',
      well: '#1A0407',
      glow: '#F87171',
      accent: '#94A3B8',
    },
  };
  const p = palettes[effectType];
  const isSpecial = originType === 'SPECIAL';

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`skRim-${uid}`} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isSpecial ? '#FDE68A' : p.rimTop} />
          <stop offset="0.48" stopColor={p.rimMid} />
          <stop offset="100%" stopColor={isSpecial ? '#5B21B6' : p.rimBot} />
        </linearGradient>
        <radialGradient id={`skCore-${uid}`} cx="50%" cy="46%" r="48%">
          <stop offset="0%" stopColor={p.glow} stopOpacity="0.42" />
          <stop offset="100%" stopColor={p.well} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Solid offset cast shadow */}
      <circle cx="34.2" cy="35.6" r="27.2" fill="#020107" fillOpacity="0.94" />
      {/* Special or Tier-5 outer crown rim */}
      {(isSpecial || level >= 5) && (
        <circle
          cx="32"
          cy="32"
          r="29.8"
          stroke={isSpecial ? '#FDE68A' : p.rimTop}
          strokeWidth="1.9"
          strokeDasharray={isSpecial ? '6 3' : undefined}
        />
      )}
      {/* Thick 3.5px dark comic outer silhouette */}
      <circle cx="32" cy="32" r="27.4" fill="#04020A" />
      {/* Outer beveled rim ring */}
      <circle cx="32" cy="32" r="26.2" fill={`url(#skRim-${uid})`} stroke="#05030C" strokeWidth="3.2" />
      {/* Bottom-right deep bevel shadow arc */}
      <path d="M51 20 A22.5 22.5 0 0 1 20 51" stroke="#030109" strokeOpacity="0.72" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      {/* Recessed inner well + cel-shade crescent */}
      <circle cx="32" cy="32" r="20.8" fill={p.well} stroke="#03010A" strokeWidth="2.8" />
      <circle cx="32" cy="32" r="19.5" fill={`url(#skCore-${uid})`} />
      {/* Deep inner shadow crescent (bottom-right occlusion) */}
      <path d="M47.5 22.5 A18.2 18.2 0 0 1 22.5 47.5 A17 17 0 0 0 47.5 22.5Z" fill="#020107" fillOpacity="0.58" />
      {/* Crisp top-left specular rim highlight */}
      <path d="M13 24 A20 20 0 0 1 39 11.5" stroke="#FFFFFF" strokeOpacity="0.78" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M17.5 24.5 A16 16 0 0 1 36 15.5" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      {/* 4 sculpted cardinal rivets */}
      <circle cx="32" cy="7.2" r="1.4" fill="#FFFBEB" stroke="#05030C" strokeWidth="0.7" />
      <circle cx="32" cy="56.8" r="1.4" fill={p.rimMid} stroke="#05030C" strokeWidth="0.7" />
      <circle cx="7.2" cy="32" r="1.4" fill={p.rimTop} stroke="#05030C" strokeWidth="0.7" />
      <circle cx="56.8" cy="32" r="1.4" fill={p.rimBot} stroke="#05030C" strokeWidth="0.7" />

      {/* ===== HEALING MOTIFS (14) ===== */}
      {resolvedKey === 'heal-chalice' && (
        <g stroke="#06120B" strokeWidth="1.5" strokeLinejoin="round">
          <path d="M21 24H43L40 36C39 40 36 42 32 42C28 42 25 40 24 36L21 24Z" fill="#FBBF24" />
          <path d="M24 26H40L38 34C37.2 37.2 34.8 39 32 39C29.2 39 26.8 37.2 26 34L24 26Z" fill="#10B981" />
          <rect x="29.5" y="42" width="5" height="6" fill="#D97706" />
          <polygon points="24,48 40,48 42,52 22,52" fill="#FEF3C7" />
          <path d="M32 13C34.5 17 36.5 19.2 36.5 21.4C36.5 24 34.5 25.5 32 25.5C29.5 25.5 27.5 24 27.5 21.4C27.5 19.2 29.5 17 32 13Z" fill="#6EE7B7" />
          <circle cx="19" cy="19" r="2.2" fill="#FEF3C7" stroke="none" />
          <circle cx="46" cy="21" r="2" fill="#6EE7B7" stroke="none" />
        </g>
      )}
      {resolvedKey === 'heal-hands' && (
        <g stroke="#06120B" strokeWidth="1.5" strokeLinejoin="round">
          <path d="M16 36C18 42 24 47 32 47C40 47 46 42 48 36L43 34C41 39 37 42 32 42C27 42 23 39 21 34L16 36Z" fill="#FDE68A" />
          <path d="M32 15C36.5 21.5 40 25.8 40 30C40 34.5 36.4 37.5 32 37.5C27.6 37.5 24 34.5 24 30C24 25.8 27.5 21.5 32 15Z" fill="#34D399" />
          <path d="M32 19C30 22.8 28.5 25.6 28.5 28.2" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <circle cx="22" cy="21" r="2.2" fill="#A7F3D0" stroke="none" />
          <circle cx="43" cy="22" r="1.8" fill="#FEF3C7" stroke="none" />
        </g>
      )}
      {resolvedKey === 'heal-bloom' && (
        <g stroke="#06120B" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M32 16C37 22 39 28 32 38C25 28 27 22 32 16Z" fill="#6EE7B7" />
          <path d="M18 28C25 27 30 30 32 40C24 39 19 35 18 28Z" fill="#10B981" />
          <path d="M46 28C39 27 34 30 32 40C40 39 45 35 46 28Z" fill="#10B981" />
          <polygon points="32,27 36,33 32,39 28,33" fill="#FEF3C7" />
          <rect x="30" y="39" width="4" height="8" rx="2" fill="#FBBF24" />
          <circle cx="22" cy="18" r="2" fill="#FEF3C7" stroke="none" />
          <circle cx="42" cy="18" r="2" fill="#6EE7B7" stroke="none" />
        </g>
      )}
      {resolvedKey === 'heal-vial' && (
        <g stroke="#06120B" strokeWidth="1.5" strokeLinejoin="round">
          <rect x="27" y="15" width="10" height="5" rx="1.5" fill="#FBBF24" />
          <path d="M29 20H35L42 36C44 41 40.5 47 35 47H29C23.5 47 20 41 22 36L29 20Z" fill="#064E3B" />
          <path d="M24.2 35H39.8L41 38C42.2 41.5 39.5 45 35.5 45H28.5C24.5 45 21.8 41.5 23 38L24.2 35Z" fill="#34D399" />
          <path d="M30 27H34V31H38V35H34V39H30V35H26V31H30V27Z" fill="#FEF3C7" stroke="none" />
          <circle cx="44" cy="23" r="2" fill="#6EE7B7" stroke="none" />
        </g>
      )}
      {resolvedKey === 'heal-potion-ruby' && (
        <g stroke="#140F1C" strokeWidth="1.7" strokeLinejoin="round">
          <rect x="28" y="14" width="8" height="4" rx="1.5" fill="#F5B94A" />
          <rect x="26" y="18" width="12" height="3.5" rx="1.5" fill="#FEF3C7" />
          <circle cx="32" cy="35" r="13" fill="#FF5C7A" />
          <path d="M21 35A11 11 0 0 0 43 35H21Z" fill="#E11D48" stroke="none" />
          <circle cx="27" cy="29" r="3" fill="#FFE4E6" stroke="none" />
          <path d="M30 31H34V34H37V38H34V41H30V38H27V34H30V31Z" fill="#FFFBEB" />
        </g>
      )}
      {resolvedKey === 'heal-sun-halo' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="32,13 36,21 44,17 41,25 50,28 42,33 47,41 38,40 37,49 32,42 27,49 26,40 17,41 22,33 14,28 23,25 20,17 28,21" fill="#FBBF24" />
          <circle cx="32" cy="32" r="9.5" fill="#FEF3C7" />
          <circle cx="32" cy="32" r="5" fill="#2BE07A" />
        </g>
      )}
      {resolvedKey === 'heal-feather' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M44 16C34 17 22 26 19 42C27 40 39 34 44 16Z" fill="#ECFDF5" />
          <path d="M44 16C36 25 28 33 16 47" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <circle cx="22" cy="22" r="2.2" fill="#6EE7B7" stroke="none" />
          <circle cx="43" cy="39" r="2.2" fill="#FEF3C7" stroke="none" />
        </g>
      )}
      {resolvedKey === 'heal-spring-drop' && (
        <g stroke="#140F1C" strokeWidth="1.7" strokeLinejoin="round">
          <path d="M32 14C39 24 44 30 44 36.5C44 43.2 38.6 48 32 48C25.4 48 20 43.2 20 36.5C20 30 25 24 32 14Z" fill="#2BE0C8" />
          <path d="M27 31C25 34 25 38 28 41" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <ellipse cx="32" cy="48.5" rx="13" ry="2.6" fill="#A7F3D0" />
        </g>
      )}
      {resolvedKey === 'heal-scroll-mend' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="20" y="18" width="24" height="28" rx="3" fill="#FEF3C7" />
          <rect x="17" y="16" width="30" height="5" rx="2.5" fill="#F5B94A" />
          <rect x="17" y="43" width="30" height="5" rx="2.5" fill="#F5B94A" />
          <path d="M30 26H34V30H38V34H34V38H30V34H26V30H30V26Z" fill="#2BE07A" />
        </g>
      )}
      {resolvedKey === 'heal-phoenix-ash' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M16 32C20 22 28 20 32 28C36 20 44 22 48 32C42 30 37 33 32 45C27 33 22 30 16 32Z" fill="#FB923C" />
          <path d="M32 15C36 20 38 24 32 32C26 24 28 20 32 15Z" fill="#FEF08A" />
          <circle cx="32" cy="34" r="3.5" fill="#2BE07A" />
        </g>
      )}
      {resolvedKey === 'heal-lanternglow' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M26 17H38" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
          <rect x="23" y="21" width="18" height="23" rx="5" fill="#10B981" />
          <rect x="27" y="25" width="10" height="15" rx="3" fill="#FEF08A" />
          <rect x="24" y="44" width="16" height="4" rx="2" fill="#F59E0B" />
        </g>
      )}
      {resolvedKey === 'heal-sacred-bell' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M32 16C25 16 22 22 21 31L18 40H46L43 31C42 22 39 16 32 16Z" fill="#FBBF24" />
          <circle cx="32" cy="43.5" r="3.5" fill="#34D399" />
          <circle cx="32" cy="14.5" r="2.5" fill="#FEF3C7" />
        </g>
      )}
      {resolvedKey === 'heal-honey-jar' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="24" y="16" width="16" height="5" rx="2" fill="#FDE68A" />
          <rect x="20" y="21" width="24" height="25" rx="7" fill="#F59E0B" />
          <path d="M20 26H44V31C40 33 38 29 34 32C30 35 28 29 20 31Z" fill="#FEF08A" />
          <circle cx="32" cy="39" r="3.5" fill="#2BE07A" />
        </g>
      )}
      {resolvedKey === 'heal-heart-gem' && (
        <g stroke="#140F1C" strokeWidth="1.7" strokeLinejoin="round">
          <path d="M32 47C32 47 16 37 16 25.5C16 20 20 16 25 16C28.5 16 30.8 18 32 20.5C33.2 18 35.5 16 39 16C44 16 48 20 48 25.5C48 37 32 47 32 47Z" fill="#2BE07A" />
          <polygon points="32,23 38,30 32,40 26,30" fill="#A7F3D0" />
          <circle cx="24" cy="23" r="2.2" fill="#FFFFFF" stroke="none" />
        </g>
      )}

      {/* ===== BOOSTER MOTIFS (14) ===== */}
      {resolvedKey === 'boost-chevron' && (
        <g stroke="#08040A" strokeWidth="1.5" strokeLinejoin="round">
          <polygon points="32,12 46,27 40,29 32,20 24,29 18,27" fill="#FDE047" />
          <polygon points="32,21 47,36 40,38 32,29 24,38 17,36" fill="#EF4444" />
          <polygon points="32,31 44,44 38,46 32,39 26,46 20,44" fill="#38BDF8" />
          <polygon points="32,14 35,34 32,48 29,34" fill="#FFFFFF" />
        </g>
      )}
      {resolvedKey === 'boost-anvil' && (
        <g stroke="#08040A" strokeWidth="1.5" strokeLinejoin="round">
          <path d="M32 13C36 18 40 21 38 27C36 30 28 30 26 27C24 21 28 18 32 13Z" fill="#F59E0B" />
          <path d="M32 18C34 21 35 23 34 26C33 27.5 31 27.5 30 26C29 23 30 21 32 18Z" fill="#FEF08A" stroke="none" />
          <polygon points="16,32 48,32 44,39 38,41 42,48 22,48 26,41 20,39" fill="#94A3B8" />
          <polygon points="18,32 46,32 44,35 20,35" fill="#E2E8F0" stroke="none" />
        </g>
      )}
      {resolvedKey === 'boost-fang' && (
        <g stroke="#08040A" strokeWidth="1.5" strokeLinejoin="round">
          <polygon points="18,18 28,36 22,48 16,30" fill="#EF4444" />
          <polygon points="46,18 48,30 42,48 36,36" fill="#EF4444" />
          <polygon points="32,14 39,34 32,49 25,34" fill="#FEF08A" />
          <line x1="32" y1="18" x2="32" y2="41" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {resolvedKey === 'boost-banner' && (
        <g stroke="#08040A" strokeWidth="1.5" strokeLinejoin="round">
          <rect x="20" y="14" width="4" height="36" rx="1.5" fill="#FEF3C7" />
          <polygon points="24,16 48,20 42,30 48,40 24,38" fill="#DC2626" />
          <polygon points="33,21 38,28 33,34 28,28" fill="#FDE047" />
          <circle cx="22" cy="14" r="3" fill="#F59E0B" />
        </g>
      )}
      {resolvedKey === 'boost-greatsword' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="32,12 37,35 27,35" fill="#E2E8F0" />
          <polygon points="32,12 37,35 32,35" fill="#94A3B8" stroke="none" />
          <rect x="21" y="34" width="22" height="5" rx="2" fill="#F5B94A" />
          <rect x="29.5" y="39" width="5" height="9" rx="1.5" fill="#EF4444" />
          <circle cx="32" cy="49" r="3" fill="#FBBF24" />
        </g>
      )}
      {resolvedKey === 'boost-twin-axes' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <line x1="19" y1="46" x2="45" y2="18" stroke="#F5B94A" strokeWidth="4" strokeLinecap="round" />
          <line x1="45" y1="46" x2="19" y2="18" stroke="#F5B94A" strokeWidth="4" strokeLinecap="round" />
          <path d="M16 20C21 15 27 17 26 26Z" fill="#FF5C7A" />
          <path d="M48 20C43 15 37 17 38 26Z" fill="#38BDF8" />
        </g>
      )}
      {resolvedKey === 'boost-war-drum' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="19" y="23" width="26" height="22" rx="6" fill="#DC2626" />
          <ellipse cx="32" cy="23" rx="13" ry="5.5" fill="#FEF3C7" />
          <line x1="16" y1="15" x2="29" y2="23" stroke="#F5B94A" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="48" y1="15" x2="35" y2="23" stroke="#F5B94A" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {resolvedKey === 'boost-crown-flare' && (
        <g stroke="#140F1C" strokeWidth="1.7" strokeLinejoin="round">
          <polygon points="16,42 18,22 26,30 32,16 38,30 46,22 48,42" fill="#FBBF24" />
          <rect x="16" y="42" width="32" height="5" rx="2" fill="#F59E0B" />
          <circle cx="32" cy="34" r="3.2" fill="#FF5C7A" />
        </g>
      )}
      {resolvedKey === 'boost-lion-crest' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="32,14 44,22 48,34 39,46 25,46 16,34 20,22" fill="#F59E0B" />
          <circle cx="32" cy="32" r="9.5" fill="#FEF3C7" />
          <polygon points="27,29 37,29 34,37 30,37" fill="#DC2626" />
        </g>
      )}
      {resolvedKey === 'boost-bolt-spear' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="36,12 21,34 31,34 27,50 43,27 33,27" fill="#FDE047" />
          <circle cx="20" cy="21" r="2.2" fill="#38BDF8" stroke="none" />
          <circle cx="44" cy="43" r="2.2" fill="#FCA5A5" stroke="none" />
        </g>
      )}
      {resolvedKey === 'boost-sun-shield' && (
        <g stroke="#140F1C" strokeWidth="1.7" strokeLinejoin="round">
          <path d="M18 19L32 15L46 19V33C46 41 39 47 32 50C25 47 18 41 18 33V19Z" fill="#38BDF8" />
          <path d="M22 22L32 19L42 22V32C42 38 37 43 32 45C27 43 22 38 22 32V22Z" fill="#FBBF24" />
          <polygon points="32,24 36,31 32,38 28,31" fill="#FEF3C7" />
        </g>
      )}
      {resolvedKey === 'boost-gauntlet' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="20" y="21" width="24" height="16" rx="5" fill="#EF4444" />
          <rect x="22" y="37" width="20" height="10" rx="3" fill="#F5B94A" />
          <line x1="26" y1="21" x2="26" y2="30" stroke="#140F1C" strokeWidth="2" />
          <line x1="32" y1="21" x2="32" y2="30" stroke="#140F1C" strokeWidth="2" />
          <line x1="38" y1="21" x2="38" y2="30" stroke="#140F1C" strokeWidth="2" />
        </g>
      )}
      {resolvedKey === 'boost-dragon-horn' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M18 42C19 28 29 19 45 16C42 24 41 31 46 39C35 45 25 46 18 42Z" fill="#F59E0B" />
          <ellipse cx="43.5" cy="27.5" rx="4" ry="11" transform="rotate(-14 43.5 27.5)" fill="#EF4444" />
          <circle cx="26" cy="36" r="2.5" fill="#FEF08A" stroke="none" />
        </g>
      )}
      {resolvedKey === 'boost-rage-eye' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M14 32C20 21 44 21 50 32C44 43 20 43 14 32Z" fill="#FEF3C7" />
          <circle cx="32" cy="32" r="7.5" fill="#EF4444" />
          <polygon points="32,26 34.5,32 32,38 29.5,32" fill="#140F1C" />
        </g>
      )}

      {/* ===== STANCE SWAP MOTIFS (13) ===== */}
      {resolvedKey === 'swap-twin-arrows' && (
        <g stroke="#090312" strokeWidth="1.5" strokeLinejoin="round">
          <path d="M18 29C19 19 29 14 40 18L36 13L47 17L43 28L41 22C32 19 24 23 23 30Z" fill="#F43F5E" />
          <path d="M46 35C45 45 35 50 24 46L28 51L17 47L21 36L23 42C32 45 40 41 41 34Z" fill="#C084FC" />
          <polygon points="32,26 38,32 32,38 26,32" fill="#FEF3C7" />
        </g>
      )}
      {resolvedKey === 'swap-mirror' && (
        <g stroke="#090312" strokeWidth="1.5" strokeLinejoin="round">
          <polygon points="32,14 46,32 32,50 18,32" fill="#4C1D95" />
          <polygon points="32,14 32,50 18,32" fill="#F43F5E" />
          <polygon points="32,14 46,32 32,50" fill="#A855F7" />
          <line x1="32" y1="14" x2="32" y2="50" stroke="#FEF3C7" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="4.5" fill="#FFFFFF" />
        </g>
      )}
      {resolvedKey === 'swap-portal' && (
        <g stroke="#090312" strokeWidth="1.5" strokeLinejoin="round">
          <ellipse cx="24" cy="32" rx="9" ry="15" fill="#881337" stroke="#FDA4AF" strokeWidth="2" />
          <ellipse cx="40" cy="32" rx="9" ry="15" fill="#3B0764" stroke="#E879F9" strokeWidth="2" />
          <path d="M22 28H42M42 28L37 23M42 36H22M22 36L27 41" stroke="#FEF3C7" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}
      {resolvedKey === 'swap-scales' && (
        <g stroke="#090312" strokeWidth="1.5" strokeLinejoin="round">
          <rect x="30" y="16" width="4" height="30" fill="#FDE68A" />
          <line x1="16" y1="22" x2="48" y2="22" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="15,35 25,35 20,23" fill="#F43F5E" />
          <polygon points="39,35 49,35 44,23" fill="#A855F7" />
          <polygon points="24,46 40,46 42,50 22,50" fill="#FBBF24" />
        </g>
      )}
      {resolvedKey === 'swap-hourglass' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="20" y="15" width="24" height="4" rx="2" fill="#F5B94A" />
          <rect x="20" y="45" width="24" height="4" rx="2" fill="#F5B94A" />
          <polygon points="22,19 42,19 32,32" fill="#C084FC" />
          <polygon points="32,32 42,45 22,45" fill="#F43F5E" />
          <circle cx="32" cy="32" r="2.5" fill="#FEF3C7" />
        </g>
      )}
      {resolvedKey === 'swap-twin-masks' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M16 20H32V38C32 43 27 46 24 46C21 46 16 43 16 38V20Z" fill="#A855F7" />
          <path d="M32 18H48V36C48 41 43 44 40 44C37 44 32 41 32 36V18Z" fill="#F43F5E" />
          <circle cx="23" cy="29" r="2" fill="#FEF3C7" />
          <circle cx="41" cy="27" r="2" fill="#FEF3C7" />
        </g>
      )}
      {resolvedKey === 'swap-compass' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <circle cx="32" cy="32" r="15" fill="#4C1D95" />
          <polygon points="32,16 36,32 32,32" fill="#F43F5E" />
          <polygon points="32,48 28,32 32,32" fill="#2BE0C8" />
          <circle cx="32" cy="32" r="3" fill="#FEF3C7" />
        </g>
      )}
      {resolvedKey === 'swap-portal-ring' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <circle cx="32" cy="32" r="14" stroke="#E879F9" strokeWidth="5" fill="none" />
          <circle cx="32" cy="32" r="7" fill="#2BE0C8" />
          <circle cx="43" cy="21" r="3" fill="#FDE047" />
        </g>
      )}
      {resolvedKey === 'swap-astral-key' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <circle cx="24" cy="26" r="8" fill="#F5B94A" />
          <circle cx="24" cy="26" r="3.5" fill="#18052A" />
          <path d="M30 31L46 47L42 50L38 46L35 49L31 45L36 41L27 33Z" fill="#C084FC" />
        </g>
      )}
      {resolvedKey === 'swap-pendulum' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <line x1="32" y1="14" x2="41" y2="38" stroke="#FEF3C7" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="41,34 48,41 41,49 34,41" fill="#E879F9" />
          <path d="M18 39A18 18 0 0 0 34 43" stroke="#2BE0C8" strokeWidth="2" strokeDasharray="3 3" fill="none" />
        </g>
      )}
      {resolvedKey === 'swap-dice-twin' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="16" y="23" width="16" height="16" rx="3.5" fill="#C084FC" />
          <rect x="30" y="25" width="16" height="16" rx="3.5" fill="#F43F5E" />
          <circle cx="24" cy="31" r="2.2" fill="#FEF3C7" stroke="none" />
          <circle cx="35" cy="30" r="1.8" fill="#FEF3C7" stroke="none" />
          <circle cx="41" cy="36" r="1.8" fill="#FEF3C7" stroke="none" />
        </g>
      )}
      {resolvedKey === 'swap-moon-phase' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <circle cx="32" cy="32" r="14" fill="#3B0764" />
          <path d="M32 18A14 14 0 0 1 32 46A10 14 0 0 0 32 18Z" fill="#FEF08A" />
          <circle cx="24" cy="32" r="4" fill="#E879F9" />
        </g>
      )}
      {resolvedKey === 'swap-card-flip' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="17" y="19" width="16" height="23" rx="3" fill="#2BE0C8" />
          <rect x="30" y="22" width="17" height="23" rx="3" fill="#FF5C7A" />
          <path d="M22 16H40L37 13" stroke="#FEF3C7" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {/* ===== STANCE NERF MOTIFS (13) ===== */}
      {resolvedKey === 'nerf-shard' && (
        <g stroke="#080205" strokeWidth="1.5" strokeLinejoin="round">
          <polygon points="24,14 40,14 44,28 32,50 20,28" fill="#DC2626" />
          <polygon points="24,14 32,14 32,50 20,28" fill="#F87171" />
          <path d="M25 22L33 28L28 35L35 41" stroke="#080205" strokeWidth="2.4" fill="none" />
          <path d="M25 22L33 28L28 35L35 41" stroke="#FECACA" strokeWidth="0.9" fill="none" />
          <polygon points="46,35 50,39 45,42" fill="#94A3B8" />
          <polygon points="14,38 19,40 16,44" fill="#EF4444" />
        </g>
      )}
      {resolvedKey === 'nerf-meteor' && (
        <g stroke="#080205" strokeWidth="1.5" strokeLinejoin="round">
          <polygon points="16,16 34,14 28,28" fill="#F97316" />
          <circle cx="35" cy="36" r="11" fill="#991B1B" />
          <path d="M28 31L36 37L31 44" stroke="#080205" strokeWidth="2.2" fill="none" />
          <circle cx="38" cy="32" r="2.5" fill="#FCA5A5" stroke="none" />
          <polygon points="20,44 26,48 21,51" fill="#EF4444" />
        </g>
      )}
      {resolvedKey === 'nerf-chain' && (
        <g stroke="#080205" strokeWidth="1.5" strokeLinejoin="round">
          <rect x="17" y="21" width="16" height="10" rx="5" fill="#64748B" />
          <rect x="31" y="33" width="16" height="10" rx="5" fill="#DC2626" />
          <line x1="25" y1="26" x2="39" y2="38" stroke="#FCA5A5" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M18 44L46 20" stroke="#FECACA" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {resolvedKey === 'nerf-crack' && (
        <g stroke="#080205" strokeWidth="1.5" strokeLinejoin="round">
          <polygon points="32,14 48,30 32,48 16,30" fill="#450A0A" />
          <polygon points="32,14 48,30 32,31" fill="#EF4444" />
          <path d="M32 14L27 28L36 32L31 48" stroke="#FEF08A" strokeWidth="2.2" fill="none" />
          <circle cx="32" cy="31" r="3" fill="#080205" />
        </g>
      )}
      {resolvedKey === 'nerf-skull-curse' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M20 29C20 20 25 16 32 16C39 16 44 20 44 29C44 33 41 36 39 38V45H25V38C23 36 20 33 20 29Z" fill="#E2E8F0" />
          <circle cx="27" cy="29" r="3" fill="#EF4444" />
          <circle cx="37" cy="29" r="3" fill="#EF4444" />
          <line x1="29" y1="40" x2="29" y2="45" stroke="#140F1C" strokeWidth="1.8" />
          <line x1="35" y1="40" x2="35" y2="45" stroke="#140F1C" strokeWidth="1.8" />
        </g>
      )}
      {resolvedKey === 'nerf-venom-drop' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M32 14C39 24 44 30 44 36.5C44 43 38.6 48 32 48C25.4 48 20 43 20 36.5C20 30 25 24 32 14Z" fill="#A855F7" />
          <circle cx="35" cy="36" r="3" fill="#84CC16" stroke="none" />
          <circle cx="28" cy="40" r="2" fill="#84CC16" stroke="none" />
        </g>
      )}
      {resolvedKey === 'nerf-thorn-snare' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M16 40C22 25 32 20 48 24" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M18 22C29 30 39 34 46 43" stroke="#991B1B" strokeWidth="4" strokeLinecap="round" fill="none" />
          <polygon points="26,25 23,17 31,22" fill="#F87171" />
          <polygon points="39,34 46,31 41,39" fill="#F87171" />
        </g>
      )}
      {resolvedKey === 'nerf-frost-lock' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="20" y="27" width="24" height="19" rx="4" fill="#38BDF8" />
          <path d="M25 27V21C25 17 28 15 32 15C36 15 39 17 39 21V27" stroke="#E0F2FE" strokeWidth="3.5" fill="none" />
          <circle cx="32" cy="36" r="3" fill="#140F1C" />
        </g>
      )}
      {resolvedKey === 'nerf-hex-eye' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="32,14 48,25 43,45 21,45 16,25" fill="#7F1D1D" />
          <path d="M19 32C24 25 40 25 45 32C40 39 24 39 19 32Z" fill="#FECACA" />
          <circle cx="32" cy="32" r="4.5" fill="#DC2626" />
        </g>
      )}
      {resolvedKey === 'nerf-broken-blade' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="22,42 30,28 36,31 28,45" fill="#94A3B8" />
          <polygon points="34,15 44,17 41,27 33,24" fill="#EF4444" />
          <line x1="25" y1="22" x2="43" y2="34" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {resolvedKey === 'nerf-void-claw' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M18 19L30 45L24 46L15 24Z" fill="#FF5C7A" />
          <path d="M29 15L37 46L31 46L25 18Z" fill="#DC2626" />
          <path d="M40 18L46 44L41 46L36 22Z" fill="#991B1B" />
        </g>
      )}
      {resolvedKey === 'nerf-ash-timer' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <circle cx="32" cy="33" r="14" fill="#450A0A" />
          <circle cx="32" cy="33" r="10.5" fill="#FCA5A5" />
          <line x1="32" y1="33" x2="32" y2="24" stroke="#140F1C" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="32" y1="33" x2="39" y2="37" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="28" y="14" width="8" height="4" rx="1.5" fill="#94A3B8" />
        </g>
      )}
      {resolvedKey === 'nerf-soul-leech' && (
        <g stroke="#140F1C" strokeWidth="1.6" strokeLinejoin="round">
          <circle cx="23" cy="24" r="7" fill="#A855F7" />
          <circle cx="42" cy="40" r="7" fill="#EF4444" />
          <path d="M28 28L37 36" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
          <polygon points="34,38 40,39 39,33" fill="#FEF08A" />
        </g>
      )}
    </svg>
  );
};







