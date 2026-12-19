import React from 'react';
import type { ClashSummary } from '../arenaEngine';
import { PixelSpellFxOverlay, type PixelSpellKind } from './PixelSpellFxOverlay';
import { ShockwaveBurst } from './ShockwaveFx';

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
  contentClassName?: string;
  children?: React.ReactNode;
}

export const ArenaBoard25D: React.FC<ArenaBoardProps> = ({
  escalationActive,
  playerAwakened,
  opponentAwakened,
  chainDoubleActive = false,
  shattering,
  revealing,
  resolving,
  contentClassName = 'pt-[58px] pb-[208px] px-2',
  children,
}) => {
  return (
    <div
      data-testid="arena-playmat"
      className={`rpg-contain relative w-full h-full flex flex-col items-center justify-between overflow-hidden ${
        shattering ? 'animate-arena-shatter' : ''
      }`}
    >
      {/* Full-bleed Subtle Etched Stone-Grain & Concentric Ring Watermark (0.08-0.12 opacity, zero grid, zero dashed lines) */}
      <svg
        viewBox="0 0 390 440"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <pattern id="subtleStoneGrain" width="56" height="56" patternUnits="userSpaceOnUse">
            <polygon points="0,0 28,6 22,28 0,24" fill="#FFFFFF" fillOpacity="0.018" />
            <polygon points="30,8 56,2 50,30 26,28" fill="#000000" fillOpacity="0.06" />
            <polygon points="4,30 28,32 22,56 0,50" fill="#000000" fillOpacity="0.05" />
            <polygon points="30,34 56,34 52,56 26,52" fill="#FFFFFF" fillOpacity="0.014" />
          </pattern>
        </defs>

        {/* Faint Solid Etched Stone-Grain Texture */}
        <rect x="0" y="0" width="390" height="440" fill="url(#subtleStoneGrain)" opacity="0.9" />

        {/* Soft Concentric Ring Watermark (opacity 0.08-0.11, solid lines only) */}
        <circle cx="195" cy="220" r="176" stroke="#A78BFA" strokeOpacity="0.08" strokeWidth="1" />
        <circle cx="195" cy="220" r="134" stroke="#E0A24A" strokeOpacity="0.09" strokeWidth="1" />
        <circle cx="195" cy="220" r="94" stroke="#67E8F9" strokeOpacity="0.08" strokeWidth="1" />

        {/* Subtle Awakened / Escalation Tints */}
        {(opponentAwakened || escalationActive) && (
          <ellipse cx="195" cy="54" rx="150" ry="42" fill="#DC2626" fillOpacity="0.11" />
        )}
        {playerAwakened && (
          <ellipse cx="195" cy="386" rx="150" ry="42" fill="#10B981" fillOpacity="0.11" />
        )}
      </svg>

      {/* CENTRAL SCULPTED TWO-SWORD CLASH EMBLEM (No Octagonal Wireframe) */}
      <div
        aria-hidden="true"
        data-testid="clash-center-emblem"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[6] w-[96px] h-[64px] flex items-center justify-center"
      >
        <svg viewBox="0 0 112 72" fill="none" className="relative z-10 w-full h-full overflow-visible">
          <defs>
            <linearGradient id="bladeSteelL" x1="18" y1="62" x2="84" y2="10" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="35%" stopColor="#94A3B8" />
              <stop offset="72%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
            <linearGradient id="bladeSteelR" x1="94" y1="62" x2="28" y2="10" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#78350F" />
              <stop offset="32%" stopColor="#D97706" />
              <stop offset="72%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#FFFBEB" />
            </linearGradient>
            <linearGradient id="hiltBronze" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="50%" stopColor="#B45309" />
              <stop offset="100%" stopColor="#451A03" />
            </linearGradient>
          </defs>

          {/* Grounded Contact Shadow Ellipse */}
          <ellipse cx="56" cy="60" rx="34" ry="6" fill="#010105" fillOpacity="0.88" />

          {/* LEFT GREATSWORD (sweeping up-right) */}
          <g
            style={{ transformOrigin: '56px 36px' }}
            className={revealing || resolving ? 'animate-sword-left-clash' : 'animate-sword-left-idle'}
          >
            {/* Cast shadow */}
            <polygon points="18,62 24,65 88,12 83,7" transform="translate(2 3)" fill="#010105" fillOpacity="0.72" />
            {/* Blade bevel body */}
            <polygon points="24,54 31,60 88,11 89,5 81,7" fill="url(#bladeSteelL)" stroke="#0F172A" strokeWidth="1.4" strokeLinejoin="round" />
            {/* Dark fuller groove */}
            <polygon points="32,50 76,13 78,15 34,52" fill="#1E293B" fillOpacity="0.78" />
            {/* Bright cutting-edge specular highlight */}
            <line x1="27" y1="53" x2="83" y2="8" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
            {/* Sculpted crossguard */}
            <polygon points="18,48 39,65 42,61 21,44" fill="url(#hiltBronze)" stroke="#090516" strokeWidth="1.2" />
            {/* Wrapped leather grip */}
            <polygon points="15,64 21,69 30,59 24,54" fill="#3B1F0F" stroke="#090516" strokeWidth="1.1" />
            {/* Faceted pommel */}
            <polygon points="11,66 15,72 22,68 18,62" fill="url(#hiltBronze)" stroke="#090516" strokeWidth="1.1" />
          </g>

          {/* RIGHT GREATSWORD (sweeping up-left) */}
          <g
            style={{ transformOrigin: '56px 36px' }}
            className={revealing || resolving ? 'animate-sword-right-clash' : 'animate-sword-right-idle'}
          >
            <polygon points="94,62 88,65 24,12 29,7" transform="translate(2 3)" fill="#010105" fillOpacity="0.72" />
            <polygon points="88,54 81,60 24,11 23,5 31,7" fill="url(#bladeSteelR)" stroke="#1C0D02" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="80,50 36,13 34,15 78,52" fill="#451A03" fillOpacity="0.65" />
            <line x1="85" y1="53" x2="29" y2="8" stroke="#FFFBEB" strokeWidth="1.6" strokeLinecap="round" />
            <polygon points="94,48 73,65 70,61 91,44" fill="url(#hiltBronze)" stroke="#090516" strokeWidth="1.2" />
            <polygon points="97,64 91,69 82,59 88,54" fill="#2E1065" stroke="#090516" strokeWidth="1.1" />
            <polygon points="101,66 97,72 90,68 94,62" fill="url(#hiltBronze)" stroke="#090516" strokeWidth="1.1" />
          </g>

          {/* Center Contact Spark Star */}
          <polygon
            points={
              revealing || resolving || chainDoubleActive
                ? '56,14 60,30 76,34 60,38 56,54 52,38 36,34 52,30'
                : '56,26 58.5,32 64.5,34 58.5,36 56,42 53.5,36 47.5,34 53.5,32'
            }
            fill={revealing || resolving ? '#FFFFFF' : chainDoubleActive ? '#FDE047' : '#FDE68A'}
            stroke={revealing || resolving ? '#F59E0B' : '#A855F7'}
            strokeWidth="1.2"
          />
          <circle cx="56" cy="34" r={revealing || resolving ? '4' : '2.2'} fill="#FFFFFF" />
        </svg>

        {/* Flying Solid Spark Shards on Clash/Reveal */}
        {(revealing || resolving) && (
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[18] w-36 h-36">
            <ShockwaveBurst variant="clash" className="w-[156px] h-[112px]" triggerKey={revealing ? 'reveal' : 'resolve'} />
          </div>
        )}
      </div>

      <div className={`relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-between ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
};

interface HpArcProps {
  hp: number;
  maxHp: number;
  side: 'opponent' | 'player';
  shield: number;
  awakened: boolean;
  hitFlash?: boolean;
  coreDelta?: number;
  healFlash?: boolean;
  compactWidthClass?: string;
}

const CORE_SEGMENT_COUNT = 12;
const CORE_SEGMENT_INDICES = Array.from({ length: CORE_SEGMENT_COUNT }, (_, idx) => idx);

export const HpArcGauge: React.FC<HpArcProps> = ({
  hp,
  maxHp,
  side,
  shield,
  awakened,
  hitFlash = false,
  coreDelta = 0,
  healFlash = false,
  compactWidthClass = 'w-[126px]',
}) => {
  const safeMax = Math.max(1, maxHp);
  const clampedHp = Math.max(0, Math.min(safeMax, hp));
  const pct = Math.max(0, Math.min(1, clampedHp / safeMax));
  const isOpp = side === 'opponent';
  const isLowCore = clampedHp > 0 && (awakened || clampedHp <= 3 || pct <= 0.25);

  const filledSegmentsFloat = pct * CORE_SEGMENT_COUNT;
  const fullSegments = Math.floor(filledSegmentsFloat + 0.0001);
  const partialFill = Math.max(0, Math.min(1, filledSegmentsFloat - fullSegments));
  const lostSegmentsCount = hitFlash && coreDelta > 0
    ? Math.max(1, Math.round((coreDelta / safeMax) * CORE_SEGMENT_COUNT))
    : 0;
  const splashTipPct = Math.min(95, Math.max(8, Math.round((filledSegmentsFloat / CORE_SEGMENT_COUNT) * 100)));

  const getSegmentGradient = (idx: number): string => {
    const t = idx / Math.max(1, CORE_SEGMENT_COUNT - 1);
    if (hitFlash) {
      return 'linear-gradient(180deg, #FECACA 0%, #EF4444 45%, #7F1D1D 100%)';
    }
    if (healFlash) {
      return 'linear-gradient(180deg, #ECFEFF 0%, #34D399 52%, #065F46 100%)';
    }
    if (isLowCore) {
      return t < 0.5
        ? 'linear-gradient(180deg, #FCA5A5 0%, #E11D48 48%, #7F1D1D 100%)'
        : 'linear-gradient(180deg, #E9D5FF 0%, #9333EA 48%, #581C87 100%)';
    }
    if (isOpp) {
      // Amber-Bronze-to-Crimson across 12 segments
      if (t < 0.35) return 'linear-gradient(180deg, #FEF3C7 0%, #D97706 50%, #78350F 100%)';
      if (t < 0.7) return 'linear-gradient(180deg, #FDBA74 0%, #EA580C 50%, #7C2D12 100%)';
      return 'linear-gradient(180deg, #FCA5A5 0%, #DC2626 52%, #7F1D1D 100%)';
    }
    // Player: Emerald-Cyan-to-Indigo across 12 segments
    if (t < 0.35) return 'linear-gradient(180deg, #A7F3D0 0%, #10B981 50%, #065F46 100%)';
    if (t < 0.7) return 'linear-gradient(180deg, #ECFEFF 0%, #06B6D4 50%, #155E75 100%)';
    return 'linear-gradient(180deg, #C7D2FE 0%, #6366F1 52%, #312E81 100%)';
  };

  return (
    <div
      data-testid={isOpp ? 'opp-core-conduit' : 'player-core-conduit'}
      data-core-hp={`${clampedHp}/${safeMax}`}
      className={`relative flex flex-col ${compactWidthClass} ${hitFlash ? 'animate-hit-flash' : ''}`}
    >
      {/* Floating -X CORE / +CORE HP Delta + Splash Droplets */}
      {hitFlash && coreDelta > 0 && (
        <>
          <svg
            viewBox="0 0 28 22"
            fill="none"
            aria-hidden="true"
            className="animate-liquid-splash pointer-events-none absolute -top-2.5 z-40 w-5 h-4 -translate-x-1/2"
            style={{ left: `${splashTipPct}%` }}
          >
            <circle cx="5" cy="14" r="2.1" fill="#FCA5A5" />
            <circle cx="11" cy="6" r="2.4" fill="#FFFFFF" />
            <circle cx="17" cy="11" r="1.9" fill="#EF4444" />
            <circle cx="22" cy="7" r="1.6" fill="#FDE68A" />
          </svg>
          <span
            data-testid="core-damage-pill"
            className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 z-40 rounded-full px-1.5 py-[1px] bg-[#7F1D1D] border border-[#FCA5A5] text-[7.5px] font-black text-white whitespace-nowrap tabular-nums animate-float-dmg"
          >
            -{coreDelta} CORE
          </span>
        </>
      )}
      {healFlash && (
        <span className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 z-40 rounded-full px-1.5 py-[1px] bg-[#064E3B] border border-[#6EE7B7] text-[7.5px] font-black text-[#A7F3D0] whitespace-nowrap tabular-nums animate-float-dmg">
          +CORE HP
        </span>
      )}

      {/* Sculpted Beveled Liquid-Glass Capsule Core HP Trench */}
      <div
        className="relative w-full h-[18px] rounded-[8px] p-[2.5px] flex items-center"
        style={{
          background: hitFlash
            ? 'linear-gradient(180deg, #FFFFFF 0%, #991B1B 100%)'
            : healFlash
              ? 'linear-gradient(180deg, #6EE7B7 0%, #064E3B 100%)'
              : isOpp
                ? 'linear-gradient(180deg, #473219 0%, #09060E 48%, #020105 100%)'
                : 'linear-gradient(180deg, #1A3A4A 0%, #080814 48%, #020105 100%)',
          boxShadow:
            'inset 0 2.5px 4px rgba(0, 0, 0, 0.96), inset 0 -1px 0 rgba(255, 255, 255, 0.16), 0 2px 0 rgba(0,0,0,0.9)',
        }}
      >
        <div
          className={`grid grid-cols-12 gap-[2.5px] w-full h-full ${
            isLowCore && !hitFlash ? 'animate-liquid-warn' : ''
          }`}
          data-testid={isOpp ? 'opp-core-segments' : 'player-core-segments'}
        >
          {CORE_SEGMENT_INDICES.map((segIdx) => {
            const isFull = segIdx < fullSegments;
            const isPartial = segIdx === fullSegments && partialFill > 0.04;
            const isFilled = isFull || isPartial;
            const isMeniscusTip =
              isFilled &&
              ((isPartial && partialFill > 0.04) ||
                (!isPartial && segIdx === fullSegments - 1 && fullSegments < CORE_SEGMENT_COUNT));
            const isJustLost =
              hitFlash &&
              lostSegmentsCount > 0 &&
              segIdx >= Math.ceil(filledSegmentsFloat) &&
              segIdx < Math.ceil(filledSegmentsFloat) + lostSegmentsCount;

            return (
              <div
                key={segIdx}
                data-segment-state={isFilled ? 'filled' : isJustLost ? 'flashing' : 'empty'}
                className={`relative h-full rounded-[4px] overflow-hidden bg-[#0D0A18] ${
                  isJustLost ? 'animate-segment-flash' : ''
                }`}
                style={{
                  boxShadow: isFilled
                    ? 'inset 0 1px 0 rgba(255,255,255,0.52), inset -1px -1.5px 2px rgba(0,0,0,0.68)'
                    : 'inset 0 2px 3px rgba(0,0,0,0.94), inset 0 -0.5px 0 rgba(255,255,255,0.08)',
                }}
              >
                {isFilled && (
                  <div
                    className="relative h-full w-full"
                    style={{
                      transform: isPartial ? `scaleX(${partialFill.toFixed(3)})` : 'scaleX(1)',
                      transformOrigin: 'left center',
                      transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
                      background: getSegmentGradient(segIdx),
                    }}
                  >
                    {/* Crisp Top Liquid Specular Lip */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[1px] inset-x-[0.5px] h-[2px] bg-white/40 rounded-[1px]"
                    />
                    {/* Static Bubble Highlight on Alternating Filled Segments */}
                    {segIdx % 3 === 1 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-[2px] left-1/2 -translate-x-1/2 w-[2px] h-[2px] rounded-full bg-white/55"
                      />
                    )}
                    {/* Bright Meniscus Lead Edge */}
                    {isMeniscusTip && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 bottom-0 right-0 w-[1.5px] bg-[#FFFFFF]"
                      />
                    )}
                  </div>
                )}

                {isJustLost && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: 'linear-gradient(180deg, #FFFFFF 0%, #EF4444 55%, #7F1D1D 100%)',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Awakening Crackle SVG at <= 3 HP */}
        {awakened && (
          <svg
            viewBox="0 0 120 16"
            fill="none"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <path d="M8 14 L16 3 L23 12 L32 2" stroke="#FF2A5F" strokeWidth="1.3" />
            <path d="M84 14 L94 2 L101 12 L112 3" stroke="#C084FC" strokeWidth="1.3" />
          </svg>
        )}

        {/* Crisp Centered Numeric Core HP Readout */}
        <span
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-[8px] font-black text-[#FFFFFF] tabular-nums leading-none"
          style={{ textShadow: '0 1px 2px #020105, 0 0 2px #020105' }}
        >
          {clampedHp}/{safeMax}
        </span>
      </div>

      {/* Tiny Shield / Awake Status Caption */}
      {(shield > 0 || awakened) && (
        <div className="mt-[1px] flex items-center justify-end gap-1 text-[6.8px] font-black tabular-nums leading-none whitespace-nowrap">
          {shield > 0 && <span className="text-[#38BDF8]">WARD +{shield}</span>}
          {awakened && <span className="text-[#FF2A5F]">LOW CORE</span>}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* DRAMATIC MAGE CAST DARKENING OVERLAY & CLASS-SPECIFIC SOLID 2D CLASH FX    */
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

  const oppTargetX = oppTarget === 'WARRIOR' ? 62 : 328;
  const oppTargetY = 116;
  const oppTargetLeftPct = oppTarget === 'WARRIOR' ? '3%' : undefined;
  const oppTargetRightPct = oppTarget === 'SENTINEL' ? '3%' : undefined;

  const playerTargetX = playerTarget === 'WARRIOR' ? 62 : 328;
  const playerTargetY = 324;
  const playerTargetLeftPct = playerTarget === 'WARRIOR' ? '3%' : undefined;
  const playerTargetRightPct = playerTarget === 'SENTINEL' ? '3%' : undefined;

  const oppColorPrimary = oppKind === 'EMPOWER' ? '#F97316' : '#38BDF8';
  const oppColorLight = oppKind === 'EMPOWER' ? '#FDE68A' : '#2DD4BF';
  const playerColorPrimary = playerKind === 'EMPOWER' ? '#F97316' : '#38BDF8';
  const playerColorLight = playerKind === 'EMPOWER' ? '#FDE68A' : '#2DD4BF';

  return (
    <div
      aria-hidden="true"
      data-testid="clash-mage-channel-fx"
      className="pointer-events-none absolute inset-0 z-25 overflow-hidden"
    >
      {/* Dramatic Low-Opacity Black-Violet Playmat Darkening Cast Scrim (opacity: 0 -> 0.56 -> 0) */}
      <div
        data-testid="mage-cast-darken-overlay"
        className="animate-mage-darken absolute inset-0 bg-[#05020E]"
      />

      {/* Solid Glowing Tapered Energy Ribbons + Faceted Rune Motes (Zero Thin Lines) */}
      <svg
        viewBox="0 0 390 440"
        fill="none"
        preserveAspectRatio="none"
        className="relative z-10 w-full h-full"
      >
        <defs>
          <linearGradient id="oppMageRibbonGrad" x1="195" y1="62" x2={oppTargetX} y2={oppTargetY} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A855F7" />
            <stop offset="52%" stopColor={oppColorPrimary} />
            <stop offset="100%" stopColor={oppColorLight} />
          </linearGradient>
          <linearGradient id="playerMageRibbonGrad" x1="195" y1="378" x2={playerTargetX} y2={playerTargetY} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A855F7" />
            <stop offset="52%" stopColor={playerColorPrimary} />
            <stop offset="100%" stopColor={playerColorLight} />
          </linearGradient>
        </defs>

        {hasOppBuff && (
          <g>
            <path
              d={`M 188 50 Q ${(195 + oppTargetX) / 2} 60 ${oppTargetX - 6} ${oppTargetY - 7} L ${oppTargetX + 6} ${oppTargetY + 7} Q ${(195 + oppTargetX) / 2} 84 202 70 Z`}
              fill="url(#oppMageRibbonGrad)"
              fillOpacity="0.88"
              stroke="#09060E"
              strokeWidth="2"
            />
            <path
              d={`M 193 57 Q ${(195 + oppTargetX) / 2} 68 ${oppTargetX} ${oppTargetY - 2} L ${oppTargetX} ${oppTargetY + 2} Q ${(195 + oppTargetX) / 2} 74 197 63 Z`}
              fill="#FFFFFF"
              fillOpacity="0.92"
            />
            <polygon
              points={`${(195 + oppTargetX) / 2},60 ${(195 + oppTargetX) / 2 + 8},69 ${(195 + oppTargetX) / 2},78 ${(195 + oppTargetX) / 2 - 8},69`}
              fill="#FDE68A"
              stroke="#09060E"
              strokeWidth="1.6"
            />
            <polygon
              points={`${oppTargetX},${oppTargetY - 10} ${oppTargetX + 10},${oppTargetY} ${oppTargetX},${oppTargetY + 10} ${oppTargetX - 10},${oppTargetY}`}
              fill="#FFFFFF"
              stroke={oppColorPrimary}
              strokeWidth="2.4"
            />
          </g>
        )}

        {hasPlayerBuff && (
          <g>
            <path
              d={`M 188 390 Q ${(195 + playerTargetX) / 2} 380 ${playerTargetX - 6} ${playerTargetY + 7} L ${playerTargetX + 6} ${playerTargetY - 7} Q ${(195 + playerTargetX) / 2} 356 202 370 Z`}
              fill="url(#playerMageRibbonGrad)"
              fillOpacity="0.92"
              stroke="#09060E"
              strokeWidth="2"
            />
            <path
              d={`M 193 383 Q ${(195 + playerTargetX) / 2} 372 ${playerTargetX} ${playerTargetY + 2} L ${playerTargetX} ${playerTargetY - 2} Q ${(195 + playerTargetX) / 2} 366 197 377 Z`}
              fill="#FFFFFF"
              fillOpacity="0.94"
            />
            <polygon
              points={`${(195 + playerTargetX) / 2},360 ${(195 + playerTargetX) / 2 + 8},369 ${(195 + playerTargetX) / 2},378 ${(195 + playerTargetX) / 2 - 8},369`}
              fill="#FDE68A"
              stroke="#09060E"
              strokeWidth="1.6"
            />
            <polygon
              points={`${playerTargetX},${playerTargetY - 10} ${playerTargetX + 10},${playerTargetY} ${playerTargetX},${playerTargetY + 10} ${playerTargetX - 10},${playerTargetY}`}
              fill="#FFFFFF"
              stroke={playerColorPrimary}
              strokeWidth="2.4"
            />
          </g>
        )}
      </svg>

      {/* One-Shot 2D SVG Arcane Starburst at Player Mage */}
      {hasPlayerBuff && (
        <div className="absolute bottom-[30px] left-1/2 -translate-x-1/2 z-30">
          <PixelSpellFxOverlay
            kind="arcane"
            triggerKey={`mage-${clash.turn}`}
            className="w-16 h-16"
          />
        </div>
      )}

      {/* Target Pulsing Aura Rings */}
      {hasOppBuff && (
        <div
          className="animate-buff-aura absolute top-[48px] w-[96px] h-[100px] rounded-[14px] border-2"
          style={{
            left: oppTargetLeftPct,
            right: oppTargetRightPct,
            borderColor: oppColorLight,
          }}
        />
      )}
      {hasPlayerBuff && (
        <div
          className="animate-buff-aura absolute bottom-[48px] w-[96px] h-[100px] rounded-[14px] border-2"
          style={{
            left: playerTargetLeftPct,
            right: playerTargetRightPct,
            borderColor: playerColorLight,
          }}
        />
      )}

      {/* Floating Buff Plaques Above Targets */}
      {hasOppBuff && (
        <div
          data-testid="opp-mage-buff-plaque"
          className="animate-buff-plaque absolute top-[32px] z-35 rounded-full px-2.5 py-[2.5px] bg-[#070512] border text-[7.5px] font-black tracking-wider text-[#FFFFFF] uppercase whitespace-nowrap"
          style={{
            left: oppTarget === 'WARRIOR' ? '2.5%' : undefined,
            right: oppTarget === 'SENTINEL' ? '2.5%' : undefined,
            borderColor: oppColorLight,
            boxShadow: '0 3px 8px rgba(0,0,0,0.85)',
          }}
        >
          {clash.opponentMageBuff.plaqueText}
        </div>
      )}
      {hasPlayerBuff && (
        <div
          data-testid="player-mage-buff-plaque"
          className="animate-buff-plaque absolute bottom-[152px] z-35 rounded-full px-2.5 py-[2.5px] bg-[#070512] border text-[8px] font-black tracking-wider text-[#FFFFFF] uppercase whitespace-nowrap"
          style={{
            left: playerTarget === 'WARRIOR' ? '2.5%' : undefined,
            right: playerTarget === 'SENTINEL' ? '2.5%' : undefined,
            borderColor: playerColorLight,
            boxShadow: '0 3px 8px rgba(0,0,0,0.85)',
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
}> = ({ clash, subPhase, fadeMathPlaque }) => {
  const pStrike = clash.playerWarriorVsOppSentinel;
  const oStrike = clash.oppWarriorVsPlayerSentinel;
  const pDmg = pStrike.damageToSentinel;
  const oDmg = oStrike.damageToSentinel;
  const showImpactRing = subPhase === 'IMPACT';
  const showBreakthrough =
    subPhase === 'DRAIN_CORE' &&
    (pStrike.sentinelShattered || oStrike.sentinelShattered || clash.totalCoreDamageToOpponent > 0 || clash.totalCoreDamageToPlayer > 0);

  const pWarSpecial = clash.prePlayerFormation.WARRIOR?.special;
  const pMageSpecial = clash.prePlayerFormation.MAGE?.special;
  const hasPierce = pStrike.pierceIgnoredDef > 0 || pWarSpecial === 'Pierce';
  const hasDoubleStrike = clash.warriorEmpowered || pWarSpecial === 'Double Attack';
  const hasHeal = clash.playerHeal > 0 || pMageSpecial === 'Heal';
  const hasDrain = pMageSpecial === 'Drain';
  const hasSteal = clash.enemyShieldStolen || pMageSpecial === 'Steal';

  const pixelFxKind: PixelSpellKind | null = showImpactRing
    ? hasPierce
      ? 'pierce'
      : clash.playerShieldGranted > 0
        ? 'shield'
        : hasHeal
          ? 'heal'
          : hasDrain
            ? 'drain'
            : 'slash'
    : showBreakthrough
      ? 'breakthrough'
      : null;

  return (
    <div
      aria-hidden="true"
      data-testid="clash-impact-fx"
      className="pointer-events-none absolute inset-0 z-35 overflow-hidden"
    >
      {/* Solid Colliding Wedges, Hex Shield Domes & Tapered Spell Ribbons (During IMPACT) */}
      {showImpactRing && (
        <svg
          viewBox="0 0 390 440"
          fill="none"
          preserveAspectRatio="none"
          className="animate-slash-sweep absolute inset-0 w-full h-full"
        >
          <defs>
            <linearGradient id="clashCrimsonBladeGrad" x1="100" y1="274" x2="296" y2="174" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#991B1B" />
              <stop offset="55%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
            <linearGradient id="clashShieldDomeGrad" x1="326" y1="104" x2="326" y2="148" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.6" />
              <stop offset="55%" stopColor="#22D3EE" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0.18" />
            </linearGradient>
          </defs>

          {/* Main Solid Colliding Crimson-Amber Crescent Wedge Across Center Clash Seam */}
          <path
            d="M 98 272 Q 194 152 298 174 Q 208 198 128 282 Z"
            fill="url(#clashCrimsonBladeGrad)"
            stroke="#09060E"
            strokeWidth="2.8"
          />
          <path
            d="M 116 265 Q 196 168 284 182 Q 206 198 134 274 Z"
            fill="#FB7185"
          />
          <path
            d="M 136 252 Q 198 182 268 188 Q 202 194 144 258 Z"
            fill="#FFFFFF"
          />

          {/* Doubled Golden-Crimson Secondary Wedge for 2x / Empower */}
          {hasDoubleStrike && (
            <path
              d="M 90 246 Q 190 128 288 148 Q 202 168 118 256 Z"
              fill="#FBBF24"
              fillOpacity="0.92"
              stroke="#09060E"
              strokeWidth="2.4"
            />
          )}

          {/* White-Hot Impact 4-Point Star Polygon + Inner Amber Core */}
          <polygon
            points="195,180 207,208 235,220 207,232 195,260 183,232 155,220 183,208"
            fill="#FFFFFF"
            stroke="#F97316"
            strokeWidth="3"
          />
          <polygon
            points="195,198 201,214 217,220 201,226 195,242 189,226 173,220 189,214"
            fill="#FEF08A"
          />

          {/* Solid Stone Dust & Ember Shard Polygons */}
          <polygon points="138,188 154,180 148,198" fill="#FDE047" stroke="#09060E" strokeWidth="1.4" />
          <polygon points="244,248 260,238 252,258" fill="#FB7185" stroke="#09060E" strokeWidth="1.4" />
          <polygon points="150,256 164,246 166,264" fill="#94A3B8" stroke="#09060E" strokeWidth="1.4" />
          <polygon points="232,184 248,176 242,194" fill="#F97316" stroke="#09060E" strokeWidth="1.4" />

          {/* PIERCE: Focused Solid Lance Wedge + Breach Shatter */}
          {hasPierce && (
            <g>
              <polygon
                points="112,276 280,144 294,160 124,284"
                fill="#FDE047"
                stroke="#09060E"
                strokeWidth="2.4"
              />
              <polygon points="132,268 278,150 284,157 136,272" fill="#FFFFFF" />
              <polygon
                points="272,142 308,128 292,166"
                fill="#EF4444"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </g>
          )}

          {/* SENTINEL GUARD: Solid Filled Hex Shield Dome Polygons on Sentinels */}
          <g>
            <polygon
              points="280,136 302,110 350,110 372,136 350,146 302,146"
              fill="url(#clashShieldDomeGrad)"
              stroke="#22D3EE"
              strokeWidth="2.8"
            />
            <polygon
              points="288,132 306,114 346,114 364,132 346,138 306,138"
              fill="#FFFFFF"
              fillOpacity="0.22"
            />
            <polygon
              points="280,308 302,282 350,282 372,308 350,318 302,318"
              fill="url(#clashShieldDomeGrad)"
              stroke="#38BDF8"
              strokeWidth="2.8"
            />
            <polygon
              points="288,304 306,286 346,286 364,304 346,310 306,310"
              fill="#FFFFFF"
              fillOpacity="0.22"
            />
          </g>

          {/* HEAL: Solid Tapered Emerald-Cyan Spiral Ribbon Polygon */}
          {hasHeal && (
            <g>
              <path
                d="M 190 374 Q 152 330 188 290 Q 220 256 193 222 L 199 222 Q 232 256 202 292 Q 166 330 200 374 Z"
                fill="#34D399"
                stroke="#09060E"
                strokeWidth="1.8"
              />
              <polygon points="184,296 191,284 198,296 191,304" fill="#ECFDF5" />
            </g>
          )}

          {/* DRAIN: Solid Violet Siphon Tendril Wedge */}
          {hasDrain && (
            <g>
              <path
                d="M 190 70 Q 228 154 191 220 Q 158 296 191 368 L 199 368 Q 170 296 201 220 Q 238 154 198 70 Z"
                fill="#C084FC"
                stroke="#09060E"
                strokeWidth="1.8"
              />
              <polygon points="195,204 203,218 195,232 187,218" fill="#F43F5E" />
            </g>
          )}

          {/* STEAL: Solid Gold-Violet Hook Ribbon Ripping Shield Rune */}
          {hasSteal && (
            <path
              d="M 322 124 Q 262 218 320 310 L 330 306 Q 278 218 330 128 Z"
              fill="#FBBF24"
              stroke="#09060E"
              strokeWidth="1.8"
            />
          )}
        </svg>
      )}

      {/* Breakthrough Overflow Solid Lightning Polygon Arcs (Sentinel -> Warrior -> Mage -> Core) */}
      {showBreakthrough && (
        <svg
          viewBox="0 0 390 440"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
        >
          {pStrike.sentinelShattered && (
            <g>
              <polygon
                points="324,132 246,110 198,68 199,12 191,12 190,60 241,99 320,121"
                fill="#F97316"
                stroke="#09060E"
                strokeWidth="2"
              />
              <polygon
                points="318,128 244,106 196,65 196,16 194,16 194,63 243,103 316,124"
                fill="#FEF08A"
              />
            </g>
          )}
          {oStrike.sentinelShattered && (
            <g>
              <polygon
                points="320,319 241,341 190,380 191,428 199,428 198,372 246,330 324,308"
                fill="#EF4444"
                stroke="#09060E"
                strokeWidth="2"
              />
              <polygon
                points="316,316 243,337 194,377 194,424 196,424 196,375 244,334 318,312"
                fill="#FECACA"
              />
            </g>
          )}
        </svg>
      )}

      {/* Single Active One-Shot 2D SVG Starburst Sprite (Destroyed on finish) */}
      {pixelFxKind && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40">
          <PixelSpellFxOverlay
            kind={pixelFxKind}
            triggerKey={`${clash.turn}-${subPhase}-${pixelFxKind}`}
            className="w-20 h-20"
          />
        </div>
      )}

      {/* Expanding Solid Filled 2D Shockwave Ripple from Center Clash Ring */}
      {showImpactRing && (
        <div className="animate-clash-shockwave-ring absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[138px] h-[138px] flex items-center justify-center">
          <svg viewBox="0 0 128 128" fill="none" className="w-full h-full">
            <defs>
              <radialGradient id="clashShockwaveFill" cx="50%" cy="50%" r="50%">
                <stop offset="40%" stopColor={pDmg > 0 || oDmg > 0 ? '#F97316' : '#CBD5E1'} stopOpacity="0" />
                <stop offset="78%" stopColor={pDmg > 0 || oDmg > 0 ? '#FB7185' : '#94A3B8'} stopOpacity="0.34" />
                <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="64" cy="64" r="56" fill="url(#clashShockwaveFill)" />
            <path
              d="M64 8 A56 56 0 1 1 63.9 8 Z M64 18 A46 46 0 1 0 64.1 18 Z"
              fill={pDmg > 0 || oDmg > 0 ? '#F97316' : '#CBD5E1'}
              fillRule="evenodd"
            />
            <circle cx="64" cy="64" r="38" stroke="#FFE08A" strokeWidth="3" />
          </svg>
        </div>
      )}

      {/* Giant Embossed Floating -Z DMG Rising from Clash Rune Seam */}
      {showImpactRing && (
        <div className="animate-float-dmg absolute inset-x-0 top-[42%] flex items-center justify-center gap-10">
          <span
            data-testid="clash-dmg-float-player"
            className="rounded-lg px-2.5 py-0.5 bg-[#05050A] border-2 text-[16px] font-black tabular-nums leading-none"
            style={{
              borderColor: pDmg > 0 ? '#EF4444' : '#94A3B8',
              color: pDmg > 0 ? '#FECACA' : '#CBD5E1',
              boxShadow: '0 3px 10px rgba(0,0,0,0.9)',
            }}
          >
            -{pDmg} DMG
          </span>
          <span
            data-testid="clash-dmg-float-opp"
            className="rounded-lg px-2 py-0.5 bg-[#05050A] border text-[13px] font-black tabular-nums leading-none"
            style={{
              borderColor: oDmg > 0 ? '#F59E0B' : '#94A3B8',
              color: oDmg > 0 ? '#FDE68A' : '#CBD5E1',
              boxShadow: '0 3px 10px rgba(0,0,0,0.9)',
            }}
          >
            -{oDmg}
          </span>
        </div>
      )}

      {/* CHAIN x2 Resonance Banner When Active */}
      {clash.resonanceTriggered && showImpactRing && (
        <div className="absolute top-[56%] left-1/2 -translate-x-1/2 rounded-full px-2.5 py-[2px] bg-[#2E1065] border border-[#FDE047] text-[8px] font-black tracking-wider text-[#FEF08A] uppercase whitespace-nowrap">
          CHAIN ×2 (+2 ATK)
        </div>
      )}

      {/* Bold Embossed "ATK X vs DEF Y" Plaque Above Center Clash Ring */}
      <div
        data-testid="clash-calculation-plaque"
        className="absolute top-[25%] left-1/2 -translate-x-1/2 rounded-full px-3 py-[3px] bg-[#070512] border border-[#E0A24A]/85 text-[9.5px] font-black text-[#FFFFFF] whitespace-nowrap tabular-nums transition-opacity duration-300"
        style={{
          opacity: fadeMathPlaque ? 0 : 1,
          boxShadow: '0 4px 12px rgba(0,0,0,0.88)',
        }}
      >
        <span className="text-[#FDBA74]">ATK {pStrike.finalAtk}</span>{' '}
        <span className="text-white/55">vs</span>{' '}
        <span className="text-[#7DD3FC]">DEF {pStrike.effectiveDef}</span> →{' '}
        <span className={pDmg > 0 ? 'text-[#FCA5A5]' : 'text-[#CBD5E1]'}>
          -{pDmg} DMG
        </span>
      </div>
    </div>
  );
};

export const ShatterShardsBurstSvg: React.FC<{ className?: string }> = ({
  className = 'w-[96px] h-[112px]',
}) => (
  <svg
    viewBox="0 0 100 116"
    fill="none"
    aria-hidden="true"
    className={`animate-shatter-burst pointer-events-none ${className}`}
  >
    <polygon points="18,14 34,24 22,36" fill="#FF4D5A" stroke="#FFFFFF" strokeWidth="1" />
    <polygon points="78,16 64,28 84,36" fill="#FFE08A" stroke="#030305" strokeWidth="1" />
    <polygon points="10,60 28,54 20,74" fill="#94A3B8" stroke="#030305" strokeWidth="1" />
    <polygon points="88,62 70,56 80,78" fill="#F97316" stroke="#FFFFFF" strokeWidth="1" />
    <polygon points="28,96 42,78 46,102" fill="#DC2626" stroke="#FFE08A" strokeWidth="1" />
    <polygon points="72,96 58,80 62,104" fill="#FFFFFF" stroke="#030305" strokeWidth="1" />
    <polygon points="50,8 56,22 44,22" fill="#FFE08A" />
    <polygon points="36,48 48,40 42,58" fill="#C084FC" stroke="#030305" strokeWidth="1" />
    <polygon points="62,48 52,58 66,64" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
  </svg>
);

export const CrackedEmptySocket: React.FC<{ roleLabel?: string }> = ({ roleLabel }) => {
  const rimGrad =
    roleLabel === 'WARRIOR'
      ? 'linear-gradient(145deg, #F87171 0%, #450A0A 45%, #16060B 100%)'
      : roleLabel === 'SENTINEL'
        ? 'linear-gradient(145deg, #60A5FA 0%, #1E3A8A 45%, #070B1A 100%)'
        : 'linear-gradient(145deg, #C084FC 0%, #4C1D95 45%, #0E061A 100%)';
  const pillStyle =
    roleLabel === 'WARRIOR'
      ? { background: 'linear-gradient(180deg, #991B1B 0%, #450A0A 100%)', color: '#FEE2E2' }
      : roleLabel === 'SENTINEL'
        ? { background: 'linear-gradient(180deg, #1D4ED8 0%, #172554 100%)', color: '#DBEAFE' }
        : { background: 'linear-gradient(180deg, #7C3AED 0%, #2E1065 100%)', color: '#F3E8FF' };
  const runeColor =
    roleLabel === 'WARRIOR' ? '#F87171' : roleLabel === 'SENTINEL' ? '#60A5FA' : '#C084FC';

  return (
    <div
      data-testid="cracked-empty-socket"
      className="relative w-[78px] h-[100px] rounded-[13px] p-[3px] flex flex-col items-center justify-center"
      style={{
        background: rimGrad,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 4px 10px rgba(0,0,0,0.88)',
      }}
    >
      {/* Chiseled inner dark stone well */}
      <div
        className="relative w-full h-full rounded-[10px] flex flex-col items-center justify-between p-1.5 overflow-hidden"
        style={{
          background: 'linear-gradient(165deg, #120F1F 0%, #07050D 60%, #020105 100%)',
          boxShadow: 'inset 0 4px 9px rgba(0,0,0,0.96), inset 0 -1px 0 rgba(255,255,255,0.08)',
        }}
      >
        {/* Corner rivets + subtle cracks + embossed card silhouette & class rune */}
        <svg viewBox="0 0 60 82" fill="none" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
          <circle cx="6" cy="6" r="1.4" fill="#94A3B8" fillOpacity="0.65" />
          <circle cx="54" cy="6" r="1.4" fill="#64748B" fillOpacity="0.55" />
          <circle cx="6" cy="76" r="1.4" fill="#64748B" fillOpacity="0.55" />
          <circle cx="54" cy="76" r="1.4" fill="#475569" fillOpacity="0.5" />
          <rect x="11" y="13" width="38" height="52" rx="6" fill="#0B0816" fillOpacity="0.88" stroke={runeColor} strokeOpacity="0.24" strokeWidth="1.2" />
          <path d="M18 9L25 27L20 42L31 56L27 72" stroke="#EF4444" strokeOpacity="0.28" strokeWidth="1.3" strokeLinecap="round" />
          {roleLabel === 'WARRIOR' ? (
            <polygon points="30,26 39,40 30,52 21,40" fill={runeColor} fillOpacity="0.2" stroke={runeColor} strokeOpacity="0.45" strokeWidth="1.2" />
          ) : roleLabel === 'SENTINEL' ? (
            <path d="M30 25L40 30V41C40 47 35 51 30 54C25 51 20 47 20 41V30L30 25Z" fill={runeColor} fillOpacity="0.2" stroke={runeColor} strokeOpacity="0.45" strokeWidth="1.2" />
          ) : (
            <polygon points="30,24 38,39 30,54 22,39" fill={runeColor} fillOpacity="0.2" stroke={runeColor} strokeOpacity="0.45" strokeWidth="1.2" />
          )}
        </svg>

        <span className="relative z-10 text-[6px] font-black tracking-[0.12em] text-[#94A3B8] uppercase">
          SOCKET
        </span>
        <span className="relative z-10 rounded-md px-2 py-[2px] bg-[#040407]/95 text-[6.5px] font-black tracking-widest text-[#CBD5E1] uppercase leading-none">
          EMPTY
        </span>
        <span
          className="relative z-10 rounded-md px-2 py-[2px] text-[6.5px] font-black tracking-[0.08em] uppercase leading-none whitespace-nowrap"
          style={{
            ...pillStyle,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 1.5px 0 rgba(0,0,0,0.85)',
          }}
        >
          {roleLabel ?? 'SLOT'}
        </span>
      </div>
    </div>
  );
};

export const RoleClashFxOverlay: React.FC<{ clash: ClashSummary }> = ({ clash }) => (
  <MageBuffChannelOverlay clash={clash} />
);

const MILLED_NOTCH_ANGLES = Array.from({ length: 24 }, (_, idx) => (idx * 360) / 24);

export const GateRuneCoinSvg: React.FC<{
  spinning?: boolean;
  face?: 'HEADS' | 'TAILS';
  className?: string;
}> = ({ spinning = false, face = 'HEADS', className = 'w-full h-full' }) => (
  <svg
    viewBox="0 0 96 96"
    fill="none"
    className={`${className} ${spinning ? 'animate-sigil-spin' : ''}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={`gateCoinRim-${face}`} x1="8" y1="8" x2="88" y2="88" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="28%" stopColor="#FFE08A" />
        <stop offset="68%" stopColor="#C97A16" />
        <stop offset="100%" stopColor="#451A03" />
      </linearGradient>
      <radialGradient id={`gateCoinWell-${face}`} cx="36%" cy="30%" r="68%">
        <stop offset="0%" stopColor={face === 'HEADS' ? '#1D4ED8' : '#7C3AED'} />
        <stop offset="56%" stopColor="#0E0A1B" />
        <stop offset="100%" stopColor="#030305" />
      </radialGradient>
    </defs>

    <circle cx="48" cy="48" r="45" fill={`url(#gateCoinRim-${face})`} stroke="#030305" strokeWidth="2.2" />
    <circle cx="48" cy="48" r="39.5" stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="1.2" />

    {MILLED_NOTCH_ANGLES.map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x1 = 48 + Math.cos(rad) * 40.5;
      const y1 = 48 + Math.sin(rad) * 40.5;
      const x2 = 48 + Math.cos(rad) * 44.5;
      const y2 = 48 + Math.sin(rad) * 44.5;
      const highlight = deg >= 180 && deg <= 315;
      return (
        <line
          key={deg}
          x1={x1.toFixed(2)}
          y1={y1.toFixed(2)}
          x2={x2.toFixed(2)}
          y2={y2.toFixed(2)}
          stroke={highlight ? '#FFFFFF' : '#451A03'}
          strokeOpacity={highlight ? '0.78' : '0.9'}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      );
    })}

    <circle
      cx="48"
      cy="48"
      r="34"
      fill={`url(#gateCoinWell-${face})`}
      stroke={face === 'HEADS' ? '#2DD4BF' : '#C026D3'}
      strokeOpacity="0.92"
      strokeWidth="1.8"
    />
    <path d="M22 66A34 34 0 0 0 74 66" stroke="#A855F7" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />

    {face === 'HEADS' ? (
      <>
        <polygon points="48,16 73,48 48,80 23,48" fill="#07070C" stroke="#FFE08A" strokeWidth="1.8" />
        <polygon points="48,24 48,48 30,48" fill="#2DD4BF" />
        <polygon points="48,24 66,48 48,48" fill="#FFE08A" />
        <polygon points="30,48 48,48 48,72" fill="#38BDF8" />
        <polygon points="48,48 66,48 48,72" fill="#1D4ED8" />
        <circle cx="48" cy="48" r="5.5" fill="#FFFFFF" stroke="#2DD4BF" strokeWidth="1.6" />
      </>
    ) : (
      <>
        <polygon points="48,17 69,36 61,73 35,73 27,36" fill="#07070C" stroke="#F0ABFC" strokeWidth="1.7" />
        <path
          d="M26 48C32 35 40 31 48 31C56 31 64 35 70 48C64 61 56 65 48 65C40 65 32 61 26 48Z"
          fill="#2E1065"
          stroke="#FFE08A"
          strokeWidth="1.7"
        />
        <circle cx="48" cy="48" r="9" fill="#C026D3" stroke="#FFFFFF" strokeWidth="1.4" />
        <polygon points="48,39.5 52,48 48,56.5 44,48" fill="#030305" />
        <circle cx="48" cy="22.5" r="2.4" fill="#FFE08A" />
      </>
    )}

    <path d="M17 31C23 19 34 13 48 13C34 18 24 25 19 35Z" fill="#FFFFFF" fillOpacity="0.62" />
  </svg>
);

export const GateRuneCoin3D: React.FC<{
  phase: 'IDLE' | 'FLIPPING' | 'LANDED';
  targetFace: 'HEADS' | 'TAILS';
  className?: string;
}> = ({ phase, targetFace, className = '' }) => {
  const isTailsShown = phase !== 'IDLE' && targetFace === 'TAILS';
  const coinScaleX = phase === 'FLIPPING' ? 0.14 : 1;

  return (
    <div
      data-testid="coin-2d-stage"
      data-coin-phase={phase}
      data-coin-face={targetFace}
      className={`relative flex flex-col items-center justify-center ${className}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-5 z-0 w-[104px] h-[14px] rounded-full bg-[#020106]/90 ${
          phase === 'FLIPPING' ? 'animate-coin-shadow' : ''
        }`}
      />

      {phase === 'LANDED' && (
        <svg
          aria-hidden="true"
          viewBox="0 0 140 140"
          fill="none"
          className="animate-coin-impact pointer-events-none absolute -inset-4 z-0 w-[calc(100%+32px)] h-[calc(100%+32px)]"
        >
          <circle cx="70" cy="70" r="56" stroke="#FFE08A" strokeWidth="4" />
          <circle cx="70" cy="70" r="44" stroke="#2DD4BF" strokeWidth="2.2" />
        </svg>
      )}

      <div className="coin-scene relative z-10">
        <div className={`w-full h-full ${phase === 'FLIPPING' ? 'animate-coin-arc' : ''}`}>
          <div
            className="coin"
            style={{
              transform: `scaleX(${coinScaleX})`,
              transition: phase === 'IDLE' ? 'none' : 'transform 220ms ease-in-out',
            }}
          >
            <div className={`coin-face ${isTailsShown ? 'opacity-0' : 'opacity-100'}`}>
              <GateRuneCoinSvg face="HEADS" />
            </div>

            <div className={`coin-face ${isTailsShown ? 'opacity-100' : 'opacity-0'}`}>
              <GateRuneCoinSvg face="TAILS" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PartnerTransferRibbonSvg: React.FC<{
  targetRole: 'WARRIOR' | 'SENTINEL' | 'MAGE';
  className?: string;
}> = ({ targetRole, className = 'w-full h-full' }) => {
  const targetX = targetRole === 'WARRIOR' ? 62 : targetRole === 'SENTINEL' ? 328 : 195;
  const targetY = targetRole === 'MAGE' ? 380 : 298;
  const originY = 276;

  return (
    <svg
      viewBox="0 0 390 440"
      fill="none"
      preserveAspectRatio="none"
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="partnerTransferGrad" x1="195" y1={originY} x2={targetX} y2={targetY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#FFE08A" />
        </linearGradient>
      </defs>
      <path
        d={`M 186 ${originY} C 186 ${originY + 18}, ${targetX - 16} ${targetY - 22}, ${targetX - 4} ${targetY} L ${targetX + 4} ${targetY} C ${targetX + 16} ${targetY - 22}, 204 ${originY + 18}, 204 ${originY} Z`}
        fill="url(#partnerTransferGrad)"
        fillOpacity="0.46"
      />
      <path
        d={`M 195 ${originY} C 195 ${originY + 18}, ${targetX} ${targetY - 20}, ${targetX} ${targetY}`}
        stroke="#2DD4BF"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx={targetX} cy={targetY} r="5" fill="#FFFFFF" stroke="#2DD4BF" strokeWidth="1.5" />
    </svg>
  );
};
