import React, { useId } from 'react';
import type { ClashSummary, RoleSlot } from '../arenaEngine';

export interface ArenaActiveSlotsMap {
  WARRIOR?: boolean;
  SENTINEL?: boolean;
  MAGE?: boolean;
}

interface ArenaBoardProps {
  turn?: number;
  maxTurns?: number;
  combatTicker?: string;
  escalationActive: boolean;
  playerAwakened: boolean;
  opponentAwakened: boolean;
  chainDoubleActive?: boolean;
  shattering: boolean;
  revealing: boolean;
  resolving: boolean;
  activePlayerSlots?: ArenaActiveSlotsMap;
  activeOppSlots?: ArenaActiveSlotsMap;
  prioritySide?: 'OPPONENT' | 'PLAYER' | 'CLASH' | 'IDLE';
  isLiteFx?: boolean;
  contentClassName?: string;
  children?: React.ReactNode;
}

export const ROLE_HARDWARE_COLORS: Record<
  RoleSlot,
  {
    label: string;
    primary: string;
    secondary: string;
    dark: string;
    glow: string;
  }
> = {
  WARRIOR: {
    label: 'LEFT FLANK',
    primary: '#f43f5e',
    secondary: '#fda4af',
    dark: '#3b0c19',
    glow: 'rgba(244, 63, 94, 0.24)',
  },
  MAGE: {
    label: 'MAGE SANCTUARY',
    primary: '#a855f7',
    secondary: '#e9d5ff',
    dark: '#28104a',
    glow: 'rgba(168, 85, 247, 0.26)',
  },
  SENTINEL: {
    label: 'RIGHT FLANK',
    primary: '#10b981',
    secondary: '#6ee7b7',
    dark: '#072e24',
    glow: 'rgba(16, 185, 129, 0.24)',
  },
};

/**
 * Compact Palace Core Crest seated behind each Mage Sanctuary.
 * Numeric HP text only (no energy arc); internal glow shifts by HP threshold:
 * > 10 HP: gold/emerald · 5-10 HP: amber · < 5 HP: pulsing crimson.
 */
export const PalaceCoreCrest: React.FC<{
  hp: number;
  maxHp: number;
  side: 'opponent' | 'player';
  shield?: number;
  hitFlash?: boolean;
  healFlash?: boolean;
  testId?: string;
}> = ({ hp, maxHp, side, shield = 0, hitFlash = false, healFlash = false, testId }) => {
  const clamped = Math.max(0, Math.round(hp));
  const safeMax = Math.max(1, Math.round(maxHp));

  const tier = clamped < 5 ? 'critical' : clamped <= 10 ? 'warn' : 'healthy';

  const glowBg =
    tier === 'critical'
      ? 'radial-gradient(circle at 50% 50%, rgba(244, 63, 94, 0.38) 0%, rgba(159, 18, 57, 0.14) 60%, transparent 100%)'
      : tier === 'warn'
        ? 'radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.32) 0%, rgba(180, 83, 9, 0.1) 60%, transparent 100%)'
        : side === 'opponent'
          ? 'radial-gradient(circle at 50% 50%, rgba(245, 196, 81, 0.28) 0%, rgba(16, 185, 129, 0.12) 60%, transparent 100%)'
          : 'radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.3) 0%, rgba(245, 196, 81, 0.12) 60%, transparent 100%)';

  const borderColor =
    tier === 'critical'
      ? 'rgba(244, 63, 94, 0.5)'
      : tier === 'warn'
        ? 'rgba(245, 158, 11, 0.44)'
        : 'rgba(52, 211, 153, 0.35)';

  const textColor =
    tier === 'critical'
      ? '#fda4af'
      : tier === 'warn'
        ? '#fde68a'
        : '#a7f3d0';

  return (
    <div
      data-testid={testId}
      className={`relative inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full border select-none transition-transform duration-200 ${
        tier === 'critical' ? 'animate-pulse' : ''
      } ${hitFlash ? 'scale-95' : healFlash ? 'scale-105' : 'scale-100'}`}
      style={{
        background: `rgba(13, 16, 23, 0.86)`,
        backgroundImage: glowBg,
        borderColor,
        boxShadow:
          tier === 'critical'
            ? '0 0 18px rgba(244, 63, 94, 0.28), inset 0 1px 0 rgba(255,255,255,0.12)'
            : tier === 'warn'
              ? '0 0 14px rgba(245, 158, 11, 0.22), inset 0 1px 0 rgba(255,255,255,0.12)'
              : '0 0 14px rgba(16, 185, 129, 0.18), inset 0 1px 0 rgba(255,255,255,0.12)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <span
        aria-hidden="true"
        className="w-1.5 h-1.5 rotate-45 shrink-0"
        style={{
          backgroundColor:
            tier === 'critical' ? '#fb7185' : tier === 'warn' ? '#f59e0b' : '#34d399',
        }}
      />
      <span
        className="text-[10.5px] font-extrabold tabular-nums tracking-tight leading-none whitespace-nowrap"
        style={{ color: textColor }}
      >
        {clamped} / {safeMax} HP
      </span>
      {shield > 0 && (
        <span className="text-[8.5px] font-bold tabular-nums text-sky-300 leading-none">
          +{shield}
        </span>
      )}
    </div>
  );
};

/**
 * Soft under-pocket glow & summon impact ripple (zero heavy polygons or wireframes).
 */
export const SlotSummonRingSvg: React.FC<{
  side: 'player' | 'opponent';
  role: 'WARRIOR' | 'SENTINEL' | 'MAGE';
  active: boolean;
  shockwaveKey?: number;
  className?: string;
}> = ({ side, role, active, shockwaveKey = 0, className = '' }) => {
  const palette = ROLE_HARDWARE_COLORS[role];
  const primary = side === 'opponent' && role !== 'MAGE' ? '#f59e0b' : palette.primary;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-2 flex items-center justify-center z-0 ${className}`}
    >
      {shockwaveKey > 0 && (
        <span
          key={`sw-${side}-${role}-${shockwaveKey}`}
          className="animate-summon-shockwave absolute w-[96px] h-[96px] rounded-full border"
          style={{ borderColor: primary, opacity: 0.7 }}
        />
      )}

      {active && (
        <div
          className="w-full h-full rounded-[14px] transition-opacity duration-300"
          style={{
            background: `radial-gradient(ellipse at 50% 50%, ${primary}28 0%, transparent 72%)`,
          }}
        />
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* SLIM DARK TRANSLUCENT GLASS V-TRIANGLE RACK PLATE                          */
/* -------------------------------------------------------------------------- */

export const TournamentRackWingSvg: React.FC<{
  side: 'opponent' | 'player';
  activeSlots?: ArenaActiveSlotsMap;
  highlighted?: boolean;
  isLiteFx?: boolean;
}> = ({ side, activeSlots, highlighted = false }) => {
  const uid = useId().replace(/:/g, '');
  const isOpp = side === 'opponent';
  const hasW = Boolean(activeSlots?.WARRIOR);
  const hasM = Boolean(activeSlots?.MAGE);
  const hasS = Boolean(activeSlots?.SENTINEL);
  const anyActive = hasW || hasM || hasS;

  const rimStroke = highlighted
    ? 'rgba(52, 211, 153, 0.45)'
    : isOpp
      ? 'rgba(245, 158, 11, 0.24)'
      : 'rgba(52, 211, 153, 0.24)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-visible"
    >
      <svg
        viewBox="0 0 376 218"
        fill="none"
        className="w-full h-full overflow-visible"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`rackGlass-${uid}`} x1="188" y1="0" x2="188" y2="218" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isOpp ? '#1a1518' : '#101620'} stopOpacity="0.72" />
            <stop offset="100%" stopColor="#0b0d14" stopOpacity="0.82" />
          </linearGradient>
          <radialGradient id={`rackGlow-${uid}`} cx="50%" cy={isOpp ? '78%' : '22%'} r="62%">
            <stop
              offset="0%"
              stopColor={isOpp ? '#f59e0b' : '#10b981'}
              stopOpacity={anyActive ? '0.2' : '0.12'}
            />
            <stop offset="65%" stopColor={isOpp ? '#ea580c' : '#8b5cf6'} stopOpacity="0.05" />
            <stop offset="100%" stopColor="#08090d" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sculpted Chevron / V-Triangle Glass Plate */}
        <path
          d={
            isOpp
              ? 'M 14 6 L 362 6 Q 372 6 372 16 L 372 178 Q 372 190 356 194 L 204 214 Q 188 217 172 214 L 20 194 Q 4 190 4 178 L 4 16 Q 4 6 14 6 Z'
              : 'M 20 24 L 172 4 Q 188 1 204 4 L 356 24 Q 372 28 372 40 L 372 202 Q 372 212 362 212 L 14 212 Q 4 212 4 202 L 4 40 Q 4 28 20 24 Z'
          }
          fill={`url(#rackGlass-${uid})`}
          stroke={rimStroke}
          strokeWidth="1.2"
        />

        {/* Ambient Inner Aura inside Chevron Tray */}
        <path
          d={
            isOpp
              ? 'M 14 6 L 362 6 Q 372 6 372 16 L 372 178 Q 372 190 356 194 L 204 214 Q 188 217 172 214 L 20 194 Q 4 190 4 178 L 4 16 Q 4 6 14 6 Z'
              : 'M 20 24 L 172 4 Q 188 1 204 4 L 356 24 Q 372 28 372 40 L 372 202 Q 372 212 362 212 L 14 212 Q 4 212 4 202 L 4 40 Q 4 28 20 24 Z'
          }
          fill={`url(#rackGlow-${uid})`}
        />

        {/* Internal V-Triangle Connection Conduit between Flanks and Mage Sanctuary */}
        <path
          d={isOpp ? 'M 58 128 L 188 76 L 318 128' : 'M 58 90 L 188 142 L 318 90'}
          stroke={isOpp ? 'rgba(245, 158, 11, 0.45)' : 'rgba(52, 211, 153, 0.45)'}
          strokeWidth="1.5"
          strokeOpacity={anyActive ? '0.9' : '0.42'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/**
 * Minimal corner catchlight overlay (no heavy grey metal cages).
 */
export const RackBayLipsOverlaySvg: React.FC<{
  side: 'opponent' | 'player';
}> = () => null;

/* -------------------------------------------------------------------------- */
/* MINIMAL DARK-GLASS POCKET ROLE LABEL & SUBTLE RIM                          */
/* -------------------------------------------------------------------------- */

export const TacticalRoleBadgeSvg: React.FC<{
  role: RoleSlot;
  muted?: boolean;
}> = ({ role, muted = false }) => {
  const meta = ROLE_HARDWARE_COLORS[role];

  return (
    <div
      className={`relative z-20 mt-[3px] px-2 py-[2px] rounded-full border border-white/10 flex items-center justify-center select-none transition-opacity ${
        muted ? 'opacity-45' : ''
      }`}
      style={{
        background: 'rgba(13, 16, 23, 0.9)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <span
        className="text-[6px] font-extrabold tracking-[0.1em] uppercase leading-none whitespace-nowrap"
        style={{ color: meta.secondary }}
      >
        {meta.label}
      </span>
    </div>
  );
};

export const TacticalCardClampOverlaySvg: React.FC<{
  role: RoleSlot;
  highlighted?: boolean;
}> = ({ role, highlighted = false }) => {
  const accent = highlighted ? '#34d399' : ROLE_HARDWARE_COLORS[role].secondary;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[10px] z-20"
      style={{
        boxShadow: highlighted
          ? `inset 0 1px 0 rgba(255,255,255,0.32), 0 0 0 1.5px ${accent}`
          : 'inset 0 1px 0 rgba(255,255,255,0.2)',
      }}
    >
      {/* Crisp Corner Retention Brackets */}
      <span
        className="absolute top-[2px] left-[2px] w-2.5 h-2.5 rounded-tl-[7px] border-t-[1.8px] border-l-[1.8px]"
        style={{ borderColor: accent, opacity: highlighted ? 0.95 : 0.72 }}
      />
      <span
        className="absolute top-[2px] right-[2px] w-2.5 h-2.5 rounded-tr-[7px] border-t-[1.8px] border-r-[1.8px]"
        style={{ borderColor: accent, opacity: highlighted ? 0.95 : 0.72 }}
      />
      <span
        className="absolute bottom-[2px] left-[2px] w-2.5 h-2.5 rounded-bl-[7px] border-b-[1.8px] border-l-[1.8px]"
        style={{ borderColor: accent, opacity: highlighted ? 0.95 : 0.72 }}
      />
      <span
        className="absolute bottom-[2px] right-[2px] w-2.5 h-2.5 rounded-br-[7px] border-b-[1.8px] border-r-[1.8px]"
        style={{ borderColor: accent, opacity: highlighted ? 0.95 : 0.72 }}
      />
    </div>
  );
};

/**
 * Softly Recessed Dark-Glass Pocket Well (inset 0 4px 14px rgba(0,0,0,0.75) + soft inner rim glow + embossed emblem).
 */
export const TacticalEmptySlotSvg: React.FC<{
  role: RoleSlot;
  highlighted?: boolean;
  isPerfect?: boolean;
  invalid?: boolean;
  torn?: boolean;
  isLiteFx?: boolean;
}> = ({ role, highlighted = false, isPerfect = false, invalid = false, torn = false }) => {
  const meta = ROLE_HARDWARE_COLORS[role];
  const rimAccent = invalid ? '#fb7185' : highlighted && isPerfect ? '#f5c451' : meta.primary;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full rounded-[12px] overflow-hidden"
      style={{
        background: '#07090f',
        border: highlighted ? `1.5px solid ${rimAccent}` : '1px solid rgba(255, 255, 255, 0.11)',
        boxShadow: highlighted
          ? `inset 0 4px 14px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 0 18px ${rimAccent}36`
          : `inset 0 4px 14px rgba(0, 0, 0, 0.82), inset 0 1px 0 rgba(255, 255, 255, 0.1), inset 0 0 14px ${rimAccent}18`,
      }}
    >
      <svg viewBox="0 0 104 145" fill="none" className="w-full h-full">
        {/* Clean Centered Embossed Emblem */}
        <circle cx="52" cy="68" r="23" fill="rgba(255, 255, 255, 0.025)" stroke="rgba(255, 255, 255, 0.09)" strokeWidth="1" />
        {role === 'WARRIOR' ? (
          <g opacity={highlighted ? '0.92' : '0.58'}>
            <path d="M40 80 L64 56 M64 80 L40 56" stroke={rimAccent} strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="52" cy="68" r="3.6" fill="#07090f" stroke={rimAccent} strokeWidth="1.4" />
          </g>
        ) : role === 'MAGE' ? (
          <g opacity={highlighted ? '0.92' : '0.58'}>
            <polygon
              points="52,51 64,68 52,85 40,68"
              fill="none"
              stroke={rimAccent}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="52" cy="68" r="3.8" fill={rimAccent} />
          </g>
        ) : (
          <g opacity={highlighted ? '0.92' : '0.58'}>
            <path
              d="M 52,52 L 64,57 V 68 C 64,75.5 58.6,81 52,84 C 45.4,81 40,75.5 40,68 V 57 Z"
              fill="none"
              stroke={rimAccent}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M 52,58 V 77" stroke={rimAccent} strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}
        {torn && (
          <polygon
            points="35,34 45,44 39,57 51,69 42,83 50,94 37,87 28,73 35,58 26,44"
            fill="#f43f5e"
            fillOpacity="0.26"
          />
        )}
      </svg>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* CONTINUOUS DEEP OBSIDIAN CANVAS (#08090d) WITH AMBIENT RADIAL GLOWS        */
/* -------------------------------------------------------------------------- */

export const ArenaBoard25D: React.FC<ArenaBoardProps> = ({
  escalationActive,
  playerAwakened,
  opponentAwakened,
  shattering,
  prioritySide = 'PLAYER',
  contentClassName = 'px-2',
  children,
}) => {
  const uid = useId().replace(/:/g, '');

  return (
    <div
      data-testid="arena-playmat"
      className={`rpg-contain relative w-full h-full flex flex-col items-center justify-between overflow-hidden bg-[#08090d] ${
        shattering ? 'animate-arena-shatter' : ''
      }`}
    >
      {/* Rich Warm Amber / Cool Emerald-Violet Atmospheric Canvas (Eliminates Dead Black Void) */}
      <svg
        viewBox="0 0 390 844"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`arenaMatBase-${uid}`} x1="195" y1="0" x2="195" y2="844" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#140d0c" />
            <stop offset="32%" stopColor="#191316" />
            <stop offset="56%" stopColor="#11121a" />
            <stop offset="100%" stopColor="#090b10" />
          </linearGradient>

          <radialGradient id={`oppAmberGlow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor="#f59e0b"
              stopOpacity={opponentAwakened || escalationActive ? '0.26' : '0.18'}
            />
            <stop offset="58%" stopColor="#ea580c" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#08090d" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`plEmeraldGlow-${uid}`} cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor="#10b981" stopOpacity={playerAwakened ? '0.24' : '0.16'} />
            <stop offset="60%" stopColor="#8b5cf6" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#08090d" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`centerHalo-${uid}`} cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={prioritySide === 'OPPONENT' ? '#f59e0b' : '#8b5cf6'}
              stopOpacity="0.16"
            />
            <stop offset="55%" stopColor="#10b981" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#08090d" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`oppLaneGrad-${uid}`} x1="0%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={`plLaneGrad-${uid}`} x1="0%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="390" height="844" fill={`url(#arenaMatBase-${uid})`} />
        {/* Warm amber/orange radial glow behind opponent chevron rack (Zone A) */}
        <ellipse cx="195" cy="175" rx="235" ry="165" fill={`url(#oppAmberGlow-${uid})`} />
        {/* Luminous center clash seam aura (Zone B top seam) */}
        <ellipse cx="195" cy="306" rx="210" ry="70" fill={`url(#centerHalo-${uid})`} />
        {/* Cool violet/emerald radial glow behind player chevron rack (Zone B) */}
        <ellipse cx="195" cy="450" rx="235" ry="170" fill={`url(#plEmeraldGlow-${uid})`} />
      </svg>

      <div className={`relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-between ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* MINIMALIST CENTER LUMINOUS CIRCULAR HALO RETICLE                           */
/* -------------------------------------------------------------------------- */

export interface CenterClashMedallionProps {
  secondsLeft: number;
  maxSeconds: number;
  countdownActive: boolean;
  turnDirection: 'OPPONENT' | 'PLAYER' | 'CLASH' | 'IDLE';
  revealing: boolean;
  resolving: boolean;
  impactNow: boolean;
  phasePillText?: string;
  phasePillTone?: 'emerald' | 'amber' | 'cyan' | 'gold' | 'crimson';
  secondaryPillText?: string | null;
  hideTopPhasePill?: boolean;
  activeStageBadge?: string;
  isLiteFx?: boolean;
  dockedFooter?: React.ReactNode;
}

const HALO_RING_RADIUS = 15;
const HALO_RING_CIRC = 2 * Math.PI * HALO_RING_RADIUS;

export const CenterClashMedallion: React.FC<CenterClashMedallionProps> = React.memo(({
  secondsLeft,
  maxSeconds,
  countdownActive,
  revealing,
  resolving,
  impactNow,
  phasePillText = '',
  phasePillTone = 'emerald',
  secondaryPillText,
  hideTopPhasePill = false,
  activeStageBadge,
  dockedFooter,
}) => {
  const safeMax = Math.max(1, maxSeconds);
  const ratio = countdownActive ? Math.max(0, Math.min(1, secondsLeft / safeMax)) : 1;
  const dashOffset = HALO_RING_CIRC * (1 - ratio);

  const ringStroke =
    !countdownActive
      ? '#34d399'
      : secondsLeft <= 6
        ? '#f43f5e'
        : secondsLeft <= 12
          ? '#f59e0b'
          : '#34d399';

  const toneColors: Record<NonNullable<CenterClashMedallionProps['phasePillTone']>, string> = {
    emerald: '#34d399',
    amber: '#f59e0b',
    cyan: '#38bdf8',
    gold: '#fde68a',
    crimson: '#fb7185',
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full gap-1 select-none">
      {/* Wide Luminous Horizontal Clash Seam Divider with Embedded Core Ring & Phase Pill */}
      <div className="relative w-full h-[38px] flex items-center justify-center">
        {/* Full-Width Luminous Clash Seam Energy Beam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-1/2 -translate-y-1/2 h-[2px] rounded-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(245, 158, 11, 0.32) 18%, rgba(16, 185, 129, 0.85) 45%, rgba(168, 85, 247, 0.85) 55%, rgba(56, 189, 248, 0.32) 82%, transparent 100%)',
            boxShadow: '0 0 14px rgba(16, 185, 129, 0.45), 0 0 24px rgba(139, 92, 246, 0.35)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-1/2 -translate-y-1/2 h-[14px] rounded-full opacity-55"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(16, 185, 129, 0.28) 0%, rgba(139, 92, 246, 0.16) 45%, transparent 80%)',
          }}
        />

        {/* Embedded Center Core Ring + R# · MAIN 1 Pill */}
        <div
          className="relative z-10 inline-flex items-center gap-1.5 pl-1 pr-3 py-[3px] rounded-full border border-white/15"
          style={{
            background: 'rgba(13, 16, 24, 0.9)',
            backdropFilter: 'blur(16px)',
            boxShadow:
              '0 0 22px rgba(16, 185, 129, 0.26), 0 0 32px rgba(139, 92, 246, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
          }}
        >
          <div
            data-testid="clash-center-emblem"
            className={`relative w-[34px] h-[34px] flex items-center justify-center shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              impactNow ? 'scale-110' : revealing || resolving ? 'scale-105' : 'scale-100'
            }`}
          >
            {impactNow && (
              <span
                aria-hidden="true"
                className="animate-summon-shockwave pointer-events-none absolute inset-0 rounded-full border border-amber-300/70"
              />
            )}

            <svg viewBox="0 0 34 34" fill="none" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="haloGrad" x1="0" y1="0" x2="34" y2="34" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor={ringStroke} />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
              <circle
                cx="17"
                cy="17"
                r={HALO_RING_RADIUS}
                fill="rgba(16, 18, 26, 0.96)"
                stroke="rgba(255, 255, 255, 0.12)"
                strokeWidth="1.2"
              />
              <g transform="rotate(-90 17 17)">
                <circle
                  cx="17"
                  cy="17"
                  r={HALO_RING_RADIUS}
                  stroke="url(#haloGrad)"
                  strokeOpacity="0.98"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray={HALO_RING_CIRC}
                  strokeDashoffset={dashOffset}
                />
              </g>
              <path
                d="M12.5 21.5 L21.5 12.5 M21.5 21.5 L12.5 12.5"
                stroke="rgba(255, 255, 255, 0.85)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="17" cy="17" r="2.2" fill={impactNow ? '#fde68a' : ringStroke} />
            </svg>
          </div>

          <span
            className="text-[10px] font-black tracking-[0.06em] uppercase whitespace-nowrap tabular-nums leading-none"
            style={{ color: impactNow ? '#fde68a' : toneColors[phasePillTone] }}
          >
            {!hideTopPhasePill && phasePillText ? phasePillText : activeStageBadge || 'MAIN 1'}
          </span>
        </div>
      </div>

      {/* Slim optional phase/sub-phase pills */}
      {dockedFooter && (
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          {dockedFooter}
        </div>
      )}

      {secondaryPillText && (
        <div
          className="px-2.5 py-[2px] rounded-full border border-white/10 text-[8.5px] font-semibold text-white/85 truncate max-w-[300px]"
          style={{
            background: 'rgba(18, 20, 28, 0.84)',
            backdropFilter: 'blur(12px)',
          }}
        >
          {secondaryPillText}
        </div>
      )}
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* SLIM DARK-GLASS HUD HELPERS                                                */
/* -------------------------------------------------------------------------- */

export const SegmentedHpBarSvg: React.FC<{
  hp: number;
  maxHp: number;
  side: 'player' | 'opponent';
}> = ({ hp, maxHp, side }) => {
  const safeMax = Math.max(1, maxHp);
  const clamped = Math.max(0, Math.min(safeMax, hp));
  const pct = Math.max(0, Math.min(100, Math.round((clamped / safeMax) * 100)));
  const isDanger = clamped > 0 && (clamped <= 3 || clamped / safeMax <= 0.25);
  const fillBg = isDanger
    ? 'linear-gradient(90deg, #f43f5e, #fb7185)'
    : side === 'opponent'
      ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
      : 'linear-gradient(90deg, #10b981, #34d399)';

  return (
    <div className="w-full h-[5px] rounded-full bg-white/10 overflow-hidden">
      <div
        className="h-full rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] origin-left"
        style={{
          width: '100%',
          transform: `scaleX(${pct / 100})`,
          background: fillBg,
        }}
      />
    </div>
  );
};

export const FluxCapacitorBadgeSvg: React.FC<{
  value: number;
  label?: string;
}> = ({ value, label = 'Flux' }) => (
  <div
    title={`${label}: ${value}`}
    aria-label={`${label}: ${value}`}
    className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-white/10 select-none shrink-0"
    style={{
      background: 'rgba(255, 255, 255, 0.05)',
    }}
  >
    <span className="w-1.5 h-1.5 rounded-full bg-sky-400" aria-hidden="true" />
    <span className="text-[8.5px] font-extrabold text-sky-200 tabular-nums leading-none whitespace-nowrap">
      {label}: {value}
    </span>
  </div>
);

export const MachinedKeycapButton: React.FC<{
  label: string;
  active?: boolean;
  tone?: 'emerald' | 'amber' | 'gold' | 'crimson' | 'steel';
  disabled?: boolean;
  testId?: string;
  size?: 'dock' | 'action';
  onClick?: () => void;
}> = ({
  label,
  active = false,
  tone = 'steel',
  disabled = false,
  testId,
  size = 'dock',
  onClick,
}) => {
  const isAction = size === 'action';

  if (isAction) {
    const emeraldActive = active && (tone === 'emerald' || tone === 'gold' || tone === 'amber');
    return (
      <button
        type="button"
        data-testid={testId}
        disabled={disabled}
        onClick={onClick}
        className="min-h-[40px] px-4 py-2 rounded-full font-black text-[11px] tracking-[0.05em] uppercase whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.96] transition-transform duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] select-none shrink-0"
        style={
          emeraldActive
            ? {
                background: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
                color: '#031512',
                boxShadow: '0 8px 24px rgba(16, 185, 129, 0.44), 0 0 18px rgba(6, 182, 212, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
              }
            : {
                background: 'rgba(16, 18, 26, 0.78)',
                backdropFilter: 'blur(18px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: 'rgba(255, 255, 255, 0.75)',
              }
        }
      >
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className={`min-h-[26px] px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed active:scale-[0.96] transition-all duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] select-none shrink-0 border ${
        active
          ? tone === 'amber'
            ? 'border-amber-400/50 text-amber-200'
            : tone === 'crimson'
              ? 'border-rose-400/50 text-rose-200'
              : 'border-emerald-400/50 text-emerald-200'
          : 'border-white/8 text-white/45'
      }`}
      style={{
        background: active ? 'rgba(24, 28, 38, 0.85)' : 'rgba(18, 20, 28, 0.55)',
        backdropFilter: 'blur(12px)',
      }}
    >
      {label}
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/* LIGHTWEIGHT PURE-2D CLASH OVERLAYS                                         */
/* -------------------------------------------------------------------------- */

export type ClashSubPhase =
  | 'MAGE_CHANNEL'
  | 'LUNGE'
  | 'IMPACT'
  | 'DRAIN_SENTINEL'
  | 'DRAIN_WARRIOR'
  | 'DRAIN_MAGE'
  | 'DRAIN_CORE'
  | 'RECOIL';

export const MageBuffChannelOverlay: React.FC<{ clash: ClashSummary }> = ({ clash }) => {
  const hasOppBuff = clash.opponentMageBuff.amount > 0;
  const hasPlayerBuff = clash.playerMageBuff.amount > 0;
  if (!hasOppBuff && !hasPlayerBuff) return null;

  const oppTarget = clash.opponentMageBuff.targetRole;
  const oppKind = clash.opponentMageBuff.buffKind;
  const playerTarget = clash.playerMageBuff.targetRole;
  const playerKind = clash.playerMageBuff.buffKind;

  const oppTargetX = oppTarget === 'WARRIOR' ? 68 : 322;
  const oppTargetY = 140;
  const playerTargetX = playerTarget === 'WARRIOR' ? 68 : 322;
  const playerTargetY = 296;

  const oppColorLight = oppKind === 'EMPOWER' ? '#fde68a' : '#7dd3fc';
  const playerColorLight = playerKind === 'EMPOWER' ? '#fde68a' : '#34d399';

  return (
    <div
      aria-hidden="true"
      data-testid="clash-mage-channel-fx"
      className="pointer-events-none absolute inset-0 z-25 overflow-hidden"
    >
      <div className="animate-mage-darken absolute inset-0 bg-[#08090d]/40" />

      <svg
        viewBox="0 0 390 440"
        fill="none"
        preserveAspectRatio="none"
        className="relative z-10 w-full h-full"
      >
        {hasOppBuff && (
          <path
            d={`M 195 104 Q ${(195 + oppTargetX) / 2} 84 ${oppTargetX} ${oppTargetY}`}
            stroke={oppColorLight}
            strokeOpacity="0.72"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
        {hasPlayerBuff && (
          <path
            d={`M 195 332 Q ${(195 + playerTargetX) / 2} 352 ${playerTargetX} ${playerTargetY}`}
            stroke={playerColorLight}
            strokeOpacity="0.8"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
      </svg>

      {hasOppBuff && (
        <div
          data-testid="opp-mage-buff-plaque"
          className="animate-buff-plaque absolute top-[18%] z-35 rounded-full px-2.5 py-1 border text-[8px] font-bold tracking-wider text-white uppercase whitespace-nowrap"
          style={{
            left: oppTarget === 'WARRIOR' ? '4%' : undefined,
            right: oppTarget === 'SENTINEL' ? '4%' : undefined,
            borderColor: oppColorLight,
            background: 'rgba(18, 20, 28, 0.84)',
            backdropFilter: 'blur(12px)',
          }}
        >
          {clash.opponentMageBuff.plaqueText}
        </div>
      )}
      {hasPlayerBuff && (
        <div
          data-testid="player-mage-buff-plaque"
          className="animate-buff-plaque absolute bottom-[24%] z-35 rounded-full px-2.5 py-1 border text-[8px] font-bold tracking-wider text-white uppercase whitespace-nowrap"
          style={{
            left: playerTarget === 'WARRIOR' ? '4%' : undefined,
            right: playerTarget === 'SENTINEL' ? '4%' : undefined,
            borderColor: playerColorLight,
            background: 'rgba(18, 20, 28, 0.84)',
            backdropFilter: 'blur(12px)',
          }}
        >
          {clash.playerMageBuff.plaqueText}
        </div>
      )}
    </div>
  );
};

export const ImpactIndicatorOverlay: React.FC<{
  clash: ClashSummary;
  subPhase: ClashSubPhase;
  fadeMathPlaque: boolean;
  isLiteFx?: boolean;
}> = ({ clash, subPhase, fadeMathPlaque, isLiteFx = false }) => {
  const playerAttack = clash.attacks?.find((a) => a.attackerSide === 'PLAYER');
  const oppAttack = clash.attacks?.find((a) => a.attackerSide === 'OPPONENT');
  const pStrike = clash.playerWarriorVsOppSentinel;
  const pDmg = playerAttack?.totalAttackDamage ?? pStrike.damageToSentinel;
  const oDmg = oppAttack?.totalAttackDamage ?? clash.oppWarriorVsPlayerSentinel.damageToSentinel;
  const showImpactRing = subPhase === 'IMPACT';
  const showPairingVectors = subPhase === 'LUNGE' || subPhase === 'IMPACT';
  const hasPlayerElementEdge =
    (playerAttack?.elementAtkEdge ?? pStrike.elementAtkEdge ?? 0) > 0 ||
    (clash.mageBreakdown.playerElementEdge ?? 0) > 0;
  const hasOppElementEdge =
    (oppAttack?.elementAtkEdge ?? clash.oppWarriorVsPlayerSentinel.elementAtkEdge ?? 0) > 0 ||
    (clash.mageBreakdown.oppElementEdge ?? 0) > 0;

  const pPairing = clash.playerPairing ?? 'ALIGNED';
  const playerBadges = (clash.allBonusPlaques ?? [])
    .filter((b) => b.side === 'PLAYER')
    .slice(0, isLiteFx ? 1 : 3);
  const hasOverflow = (clash.overflowChains ?? []).some(
    (c) => c.toMage > 0 || c.toPlayerHp > 0,
  );

  const playerVectors: Array<{ x1: number; y1: number; x2: number; y2: number }> =
    pPairing === 'SWAPPED'
      ? [
          { x1: 72, y1: 280, x2: 318, y2: 144 },
          { x1: 318, y1: 280, x2: 72, y2: 144 },
        ]
      : pPairing === 'SINGLE_LEFT'
        ? [{ x1: 72, y1: 280, x2: 72, y2: 144 }]
        : pPairing === 'SINGLE_RIGHT'
          ? [{ x1: 318, y1: 280, x2: 318, y2: 144 }]
          : [
              { x1: 72, y1: 280, x2: 72, y2: 144 },
              { x1: 318, y1: 280, x2: 318, y2: 144 },
            ];

  return (
    <div
      aria-hidden="true"
      data-testid="clash-impact-fx"
      className="pointer-events-none absolute inset-0 z-35 overflow-hidden"
    >
      {showPairingVectors && (
        <svg
          viewBox="0 0 390 440"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-65"
        >
          {playerVectors.map((v, idx) => (
            <line
              key={idx}
              x1={v.x1}
              y1={v.y1}
              x2={v.x2}
              y2={v.y2}
              stroke="#34d399"
              strokeWidth="2"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
          ))}
        </svg>
      )}

      {showImpactRing && (
        <div className="animate-float-dmg absolute inset-x-0 top-[42%] flex items-center justify-center gap-10">
          <span
            data-testid="clash-dmg-float-player"
            className="rounded-full px-3 py-1 border text-[14px] font-black tabular-nums leading-none"
            style={{
              background: 'rgba(16, 18, 24, 0.88)',
              backdropFilter: 'blur(12px)',
              borderColor: pDmg > 0 ? 'rgba(244, 63, 94, 0.6)' : 'rgba(255, 255, 255, 0.14)',
              color: pDmg > 0 ? '#fda4af' : '#ffffff',
            }}
          >
            -{pDmg} DMG
          </span>
          <span
            data-testid="clash-dmg-float-opp"
            className="rounded-full px-2.5 py-1 border text-[12px] font-black tabular-nums leading-none"
            style={{
              background: 'rgba(16, 18, 24, 0.88)',
              backdropFilter: 'blur(12px)',
              borderColor: oDmg > 0 ? 'rgba(245, 158, 11, 0.6)' : 'rgba(255, 255, 255, 0.14)',
              color: oDmg > 0 ? '#fde68a' : '#ffffff',
            }}
          >
            -{oDmg}
          </span>
        </div>
      )}

      <div
        data-testid="clash-calculation-plaque"
        className="absolute top-[28%] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 transition-opacity duration-200"
        style={{ opacity: fadeMathPlaque ? 0 : 1 }}
      >
        <div
          className="rounded-full px-3 py-1 border border-white/12 text-[9.5px] font-bold text-white whitespace-nowrap tabular-nums"
          style={{
            background: 'rgba(18, 20, 28, 0.84)',
            backdropFilter: 'blur(16px)',
          }}
        >
          <span className="text-amber-300">ATK {playerAttack?.finalAtk ?? pStrike.finalAtk}</span>{' '}
          <span className="text-white/40">vs</span>{' '}
          <span className="text-sky-300">ARM {playerAttack?.effectiveDef ?? pStrike.effectiveDef}</span> →{' '}
          <span className={pDmg > 0 ? 'text-rose-300' : 'text-white'}>-{pDmg} DMG</span>
        </div>

        {(playerBadges.length > 0 || hasPlayerElementEdge || hasOppElementEdge || hasOverflow) && (
          <div className="flex flex-wrap items-center justify-center gap-1 max-w-[330px]">
            {playerBadges.map((b, idx) => (
              <span
                key={`${b.code}-${idx}`}
                className="rounded-full px-2 py-[2px] border border-amber-400/40 text-[7.5px] font-bold tracking-wide text-amber-200 uppercase whitespace-nowrap"
                style={{ background: 'rgba(18, 20, 28, 0.82)', backdropFilter: 'blur(12px)' }}
              >
                {b.label}
              </span>
            ))}
            {hasOverflow && (
              <span
                className="rounded-full px-2 py-[2px] border border-rose-400/45 text-[7.5px] font-bold tracking-wide text-rose-200 uppercase whitespace-nowrap"
                style={{ background: 'rgba(18, 20, 28, 0.82)', backdropFilter: 'blur(12px)' }}
              >
                BREACH → PALACE
              </span>
            )}
            {playerBadges.length === 0 && (hasPlayerElementEdge || hasOppElementEdge) && (
              <span
                data-testid="element-edge-plaque"
                className="rounded-full px-2.5 py-[2px] border border-emerald-400/45 text-[8px] font-bold tracking-wide text-emerald-200 uppercase whitespace-nowrap"
                style={{ background: 'rgba(18, 20, 28, 0.82)', backdropFilter: 'blur(12px)' }}
              >
                ▲ Element Edge +1
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const TornEmptySocket: React.FC<{ roleLabel?: string; isLiteFx?: boolean }> = ({
  roleLabel,
  isLiteFx = false,
}) => {
  const role: RoleSlot =
    roleLabel === 'WARRIOR' || roleLabel === 'SENTINEL' || roleLabel === 'MAGE'
      ? roleLabel
      : 'WARRIOR';

  return (
    <div data-testid="torn-empty-socket" className="flex flex-col items-center">
      <div className="relative w-[104px] h-[145px] flex flex-col items-center justify-between py-3 px-2">
        <TacticalEmptySlotSvg role={role} torn isLiteFx={isLiteFx} />
        <span className="relative z-10 text-[6.5px] font-bold tracking-[0.14em] text-rose-300/75 uppercase">
          SHATTERED
        </span>
        <span className="relative z-10 px-2.5 py-0.5 rounded-full bg-black/60 border border-white/10 text-[7px] font-bold tracking-[0.12em] text-white/80 uppercase leading-none">
          EMPTY
        </span>
        <span className="relative z-10 h-1" />
      </div>
      <TacticalRoleBadgeSvg role={role} muted />
    </div>
  );
};

export const RoleClashFxOverlay: React.FC<{ clash: ClashSummary }> = ({ clash }) => (
  <MageBuffChannelOverlay clash={clash} />
);
