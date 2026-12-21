import React from 'react';
import type { ClashSummary } from '../arenaEngine';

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
  shattering,
  contentClassName = 'px-2',
  children,
}) => {
  return (
    <div
      data-testid="arena-playmat"
      className={`rpg-contain relative w-full h-full flex flex-col items-center justify-between overflow-hidden ${
        shattering ? 'animate-arena-shatter' : ''
      }`}
    >
      {/* Pure 2D Liquid Glass Arena Tabletop (Zero Blur, Zero WebGL, Zero Loops) */}
      <svg
        viewBox="0 0 390 844"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="duelStageCenterGrad" cx="50%" cy="48%" r="62%">
            <stop offset="0%" stopColor="#35252D" stopOpacity="0.62" />
            <stop offset="56%" stopColor="#211822" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#141117" stopOpacity="0" />
          </radialGradient>
          <pattern id="duelTableGrain" width="56" height="56" patternUnits="userSpaceOnUse">
            <polygon points="0,0 28,6 22,28 0,24" fill="#FFF6E9" fillOpacity="0.014" />
            <polygon points="30,8 56,2 50,30 26,28" fill="#000000" fillOpacity="0.045" />
            <polygon points="4,30 28,32 22,56 0,50" fill="#000000" fillOpacity="0.035" />
            <polygon points="30,34 56,34 52,56 26,52" fill="#FFF6E9" fillOpacity="0.01" />
          </pattern>
        </defs>

        <rect x="0" y="0" width="390" height="844" fill="url(#duelStageCenterGrad)" />
        <rect x="0" y="0" width="390" height="844" fill="url(#duelTableGrain)" opacity="0.9" />

        {/* Soft Concentric Tabletop Rune Watermark Rings */}
        <circle cx="195" cy="402" r="184" stroke="#D7BD97" strokeOpacity="0.08" strokeWidth="1.2" />
        <circle cx="195" cy="402" r="136" stroke="#F5B94A" strokeOpacity="0.11" strokeWidth="1.2" />
        <circle cx="195" cy="402" r="88" stroke="#6BCBEF" strokeOpacity="0.08" strokeWidth="1" />

        {/* Subtle Awakened / Escalation Ambient Tints */}
        {(opponentAwakened || escalationActive) && (
          <ellipse cx="195" cy="110" rx="158" ry="48" fill="#F26B7A" fillOpacity="0.12" />
        )}
        {playerAwakened && (
          <ellipse cx="195" cy="656" rx="158" ry="48" fill="#2BE07A" fillOpacity="0.11" />
        )}
      </svg>

      <div className={`relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-between ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* CENTER CLASH STAGE: LIQUID GLASS MEDALLION + SYNCED COUNTDOWN + BEAM       */
/* -------------------------------------------------------------------------- */

export interface CenterClashMedallionProps {
  secondsLeft: number;
  maxSeconds: number;
  countdownActive: boolean;
  turnDirection: 'OPPONENT' | 'PLAYER' | 'CLASH' | 'IDLE';
  revealing: boolean;
  resolving: boolean;
  impactNow: boolean;
  phasePillText: string;
  phasePillTone?: 'emerald' | 'amber' | 'cyan' | 'gold' | 'crimson';
  secondaryPillText?: string | null;
}

const MEDALLION_RADIUS = 29;
const MEDALLION_CIRC = 2 * Math.PI * MEDALLION_RADIUS;

export const CenterClashMedallion: React.FC<CenterClashMedallionProps> = ({
  secondsLeft,
  maxSeconds,
  countdownActive,
  turnDirection,
  revealing,
  resolving,
  impactNow,
  phasePillText,
  phasePillTone = 'gold',
  secondaryPillText,
}) => {
  const safeMax = Math.max(1, maxSeconds);
  const ratio = countdownActive ? Math.max(0, Math.min(1, secondsLeft / safeMax)) : 1;
  const dashOffset = MEDALLION_CIRC * (1 - ratio);

  // Integrated countdown ring drains amber -> gold -> coral near 0
  const ringStroke =
    !countdownActive
      ? 'rgba(255, 212, 121, 0.34)'
      : secondsLeft <= 7
        ? '#FF5C7A'
        : secondsLeft <= 15
          ? '#F5B94A'
          : '#FFD479';

  const pillColors: Record<NonNullable<CenterClashMedallionProps['phasePillTone']>, string> = {
    emerald: 'border-[#3DDC97]/65 text-[#D1FAE5] bg-[#132B24]/92',
    amber: 'border-[#F5B94A]/70 text-[#FFE9B8] bg-[#2D2016]/92',
    cyan: 'border-[#6BCBEF]/65 text-[#D7F3FF] bg-[#152836]/92',
    gold: 'border-[#FFD479]/75 text-[#FFF6E9] bg-[#271F2E]/94',
    crimson: 'border-[#FF5C7A]/75 text-[#FFE0E6] bg-[#361722]/94',
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full select-none">
      {/* Turn Indicator Beam / Directional Glow Toward Active Tray */}
      {turnDirection === 'OPPONENT' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 w-24 h-7"
          style={{
            background: 'radial-gradient(ellipse 65% 80% at 50% 95%, rgba(245, 185, 74, 0.36), transparent 72%)',
          }}
        />
      )}
      {turnDirection === 'PLAYER' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 w-24 h-7"
          style={{
            background: 'radial-gradient(ellipse 65% 80% at 50% 5%, rgba(61, 220, 151, 0.34), transparent 72%)',
          }}
        />
      )}

      {/* Horizontal Stage Divider Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 h-[1px]"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,246,233,0.16) 28%, rgba(245,185,74,0.34) 50%, rgba(255,246,233,0.16) 72%, transparent 100%)',
        }}
      />

      {/* Center Row: Liquid Glass Medallion + Phase Pill + Countdown Readout */}
      <div className="relative z-10 flex items-center justify-center gap-2.5">
        {/* Carved Liquid Glass Center Medallion + Integrated Countdown Ring */}
        <div
          data-testid="clash-center-emblem"
          className={`relative w-[64px] h-[64px] rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 ${
            impactNow ? 'scale-[1.08]' : revealing || resolving ? 'scale-[1.03]' : 'scale-100'
          }`}
          style={{
            background:
              'radial-gradient(circle at 34% 28%, rgba(255,246,233,0.18) 0%, #2B2135 48%, #15101A 100%)',
            boxShadow:
              'inset 0 1.5px 0 rgba(255,246,233,0.32), inset 0 -2px 0 rgba(10,6,14,0.8), 0 4px 0 rgba(10,6,14,0.85)',
          }}
        >
          {/* MAX ONE thin elliptical ripple (320ms fade) on clash contact */}
          {impactNow && (
            <span
              aria-hidden="true"
              className="animate-clash-single-ripple pointer-events-none absolute -inset-4 rounded-full border border-[#FFD479]/85"
            />
          )}

          {/* Integrated Server-Synced Liquid Countdown Ring + Carved Rune Ring + Greatswords */}
          <svg viewBox="0 0 68 68" fill="none" className="relative z-10 w-full h-full overflow-visible">
            <defs>
              <linearGradient id="centerSwordSteelL" x1="16" y1="50" x2="50" y2="16" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#7C6D92" />
                <stop offset="45%" stopColor="#DFD4EB" />
                <stop offset="100%" stopColor="#FFF6E9" />
              </linearGradient>
              <linearGradient id="centerSwordSteelR" x1="52" y1="50" x2="18" y2="16" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#9A5B1A" />
                <stop offset="50%" stopColor="#F5B94A" />
                <stop offset="100%" stopColor="#FFF6E9" />
              </linearGradient>
              <linearGradient id="centerSwordHilt" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF6E9" />
                <stop offset="55%" stopColor="#D67A34" />
                <stop offset="100%" stopColor="#5C3412" />
              </linearGradient>
            </defs>

            {/* Recessed Track Trench */}
            <circle cx="34" cy="34" r={MEDALLION_RADIUS} stroke="#140F18" strokeWidth="4.2" />
            {/* Carved Inner Rune Ring & Tick Marks */}
            <circle cx="34" cy="34" r="24" stroke="#FFF6E9" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="3 4" />

            {/* Liquid Countdown Arc */}
            <g transform="rotate(-90 34 34)">
              <circle
                cx="34"
                cy="34"
                r={MEDALLION_RADIUS}
                stroke={ringStroke}
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeDasharray={MEDALLION_CIRC}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 260ms linear, stroke 220ms ease' }}
              />
            </g>

            {/* Grounded Contact Cast Shadow */}
            <ellipse cx="34" cy="50" rx="17" ry="3.2" fill="#100B14" fillOpacity="0.82" />

            {/* Crossed Cel-Shaded Warm Greatswords Emblem */}
            <g
              style={{ transformOrigin: '34px 34px' }}
              className={revealing || resolving ? 'animate-sword-left-clash' : 'animate-sword-left-idle'}
            >
              <polygon points="18,48 22,50 51,19 48,16" transform="translate(1 1.5)" fill="#100B14" fillOpacity="0.72" />
              <polygon
                points="21,44 25,47 50,19 51,15 47,16"
                fill="url(#centerSwordSteelL)"
                stroke="#141117"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <polygon points="17,40 28,50 30,48 19,38" fill="url(#centerSwordHilt)" stroke="#141117" strokeWidth="1" />
              <polygon points="15,48 18,52 23,47 20,44" fill="#4A2B18" stroke="#141117" strokeWidth="1" />
            </g>

            <g
              style={{ transformOrigin: '34px 34px' }}
              className={revealing || resolving ? 'animate-sword-right-clash' : 'animate-sword-right-idle'}
            >
              <polygon points="50,48 46,50 17,19 20,16" transform="translate(1 1.5)" fill="#100B14" fillOpacity="0.72" />
              <polygon
                points="47,44 43,47 18,19 17,15 21,16"
                fill="url(#centerSwordSteelR)"
                stroke="#141117"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <polygon points="51,40 40,50 38,48 49,38" fill="url(#centerSwordHilt)" stroke="#141117" strokeWidth="1" />
              <polygon points="53,48 50,52 45,47 48,44" fill="#3B2446" stroke="#141117" strokeWidth="1" />
            </g>

            {/* Small Crisp Ivory Glint on Contact (replaces giant starbursts) */}
            {impactNow ? (
              <polygon
                points="34,23 36.5,31.5 45,34 36.5,36.5 34,45 31.5,36.5 23,34 31.5,31.5"
                fill="#FFF6E9"
                stroke="#F5B94A"
                strokeWidth="1"
                className="animate-clash-glint"
                style={{ transformOrigin: '34px 34px' }}
              />
            ) : (
              <circle cx="34" cy="34" r="2.2" fill="#FFD479" />
            )}
          </svg>

          {/* Compact Countdown Seconds Badge on Medallion Rim */}
          {countdownActive && (
            <span
              className={`pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full px-1.5 py-[1px] border text-[8px] font-black tabular-nums leading-none ${
                secondsLeft <= 7
                  ? 'bg-[#6E2233] border-[#FF8FA3] text-[#FFF6E9]'
                  : 'bg-[#18121E] border-[#FFD479]/65 text-[#FFD479]'
              }`}
              style={{ boxShadow: '0 2px 0 #100C14' }}
            >
              {secondsLeft}s
            </span>
          )}
        </div>

        {/* Phase & Turn Indicator Pill */}
        <div className="flex flex-col items-start gap-1 max-w-[244px]">
          <div
            className={`rounded-full px-3 py-1 border text-[9px] font-extrabold tracking-wide leading-tight truncate max-w-full ${pillColors[phasePillTone]}`}
            style={{ boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.18), 0 2px 0 rgba(10,6,14,0.75)' }}
          >
            {phasePillText}
          </div>
          {secondaryPillText && (
            <span className="rounded-full px-2.5 py-[2px] bg-[#1A1420]/90 border border-[#FFF6E9]/16 text-[7.5px] font-bold text-[#EAD6B7] truncate max-w-full">
              {secondaryPillText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* LIGHTWEIGHT PURE-2D CLASH OVERLAYS (ZERO STARBURSTS, MAX 1 RIPPLE)         */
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
  const oppTargetY = 128;
  const playerTargetX = playerTarget === 'WARRIOR' ? 68 : 322;
  const playerTargetY = 312;

  const oppColorLight = oppKind === 'EMPOWER' ? '#FFD479' : '#6BCBEF';
  const playerColorLight = playerKind === 'EMPOWER' ? '#FFD479' : '#3DDC97';

  return (
    <div
      aria-hidden="true"
      data-testid="clash-mage-channel-fx"
      className="pointer-events-none absolute inset-0 z-25 overflow-hidden"
    >
      <div className="animate-mage-darken absolute inset-0 bg-[#141117]/40" />

      <svg
        viewBox="0 0 390 440"
        fill="none"
        preserveAspectRatio="none"
        className="relative z-10 w-full h-full"
      >
        {hasOppBuff && (
          <path
            d={`M 195 76 Q ${(195 + oppTargetX) / 2} 96 ${oppTargetX} ${oppTargetY}`}
            stroke={oppColorLight}
            strokeOpacity="0.72"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
        {hasPlayerBuff && (
          <path
            d={`M 195 364 Q ${(195 + playerTargetX) / 2} 344 ${playerTargetX} ${playerTargetY}`}
            stroke={playerColorLight}
            strokeOpacity="0.8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
      </svg>

      {hasOppBuff && (
        <div
          data-testid="opp-mage-buff-plaque"
          className="animate-buff-plaque absolute top-[18%] z-35 rounded-full px-2.5 py-[2px] bg-[#231C2A] border text-[7.5px] font-black tracking-wider text-[#FFF6E9] uppercase whitespace-nowrap"
          style={{
            left: oppTarget === 'WARRIOR' ? '4%' : undefined,
            right: oppTarget === 'SENTINEL' ? '4%' : undefined,
            borderColor: oppColorLight,
            boxShadow: '0 2px 0 #100C14',
          }}
        >
          {clash.opponentMageBuff.plaqueText}
        </div>
      )}
      {hasPlayerBuff && (
        <div
          data-testid="player-mage-buff-plaque"
          className="animate-buff-plaque absolute bottom-[22%] z-35 rounded-full px-2.5 py-[2px] bg-[#231C2A] border text-[8px] font-black tracking-wider text-[#FFF6E9] uppercase whitespace-nowrap"
          style={{
            left: playerTarget === 'WARRIOR' ? '4%' : undefined,
            right: playerTarget === 'SENTINEL' ? '4%' : undefined,
            borderColor: playerColorLight,
            boxShadow: '0 2px 0 #100C14',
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
    .slice(0, 3);
  const hasOverflow = (clash.overflowChains ?? []).some(
    (c) => c.toMage > 0 || c.toPlayerHp > 0,
  );

  const playerVectors: Array<{ x1: number; y1: number; x2: number; y2: number }> =
    pPairing === 'SWAPPED'
      ? [
          { x1: 78, y1: 292, x2: 312, y2: 148 },
          { x1: 312, y1: 292, x2: 78, y2: 148 },
        ]
      : pPairing === 'SINGLE_LEFT'
        ? [{ x1: 78, y1: 292, x2: 78, y2: 148 }]
        : pPairing === 'SINGLE_RIGHT'
          ? [{ x1: 312, y1: 292, x2: 312, y2: 148 }]
          : [
              { x1: 78, y1: 292, x2: 78, y2: 148 },
              { x1: 312, y1: 292, x2: 312, y2: 148 },
            ];

  return (
    <div
      aria-hidden="true"
      data-testid="clash-impact-fx"
      className="pointer-events-none absolute inset-0 z-35 overflow-hidden"
    >
      {/* Pure 2D SVG Pairing Target Vectors on Lunge / Impact (Zero Blur, Non-Looping) */}
      {showPairingVectors && (
        <svg
          viewBox="0 0 390 440"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-75"
        >
          {playerVectors.map((v, idx) => (
            <line
              key={idx}
              x1={v.x1}
              y1={v.y1}
              x2={v.x2}
              y2={v.y2}
              stroke="#FFD479"
              strokeWidth="2.2"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
          ))}
        </svg>
      )}

      {/* Floating -Z DMG Rising from Center Clash Seam */}
      {showImpactRing && (
        <div className="animate-float-dmg absolute inset-x-0 top-[44%] flex items-center justify-center gap-10">
          <span
            data-testid="clash-dmg-float-player"
            className="rounded-xl px-2.5 py-0.5 bg-[#231C2A] border-2 text-[14px] font-black tabular-nums leading-none"
            style={{
              borderColor: pDmg > 0 ? '#F26B7A' : '#B8A9C9',
              color: pDmg > 0 ? '#FF8FA3' : '#FFF6E9',
              boxShadow: '0 3px 0 #100C14',
            }}
          >
            -{pDmg} DMG
          </span>
          <span
            data-testid="clash-dmg-float-opp"
            className="rounded-xl px-2 py-0.5 bg-[#231C2A] border-2 text-[12px] font-black tabular-nums leading-none"
            style={{
              borderColor: oDmg > 0 ? '#F5B94A' : '#B8A9C9',
              color: oDmg > 0 ? '#FFD479' : '#FFF6E9',
              boxShadow: '0 3px 0 #100C14',
            }}
          >
            -{oDmg}
          </span>
        </div>
      )}

      {/* Clean Floating Math Plaque + Tactical Bonus Plaques */}
      <div
        data-testid="clash-calculation-plaque"
        className="absolute top-[28%] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 transition-opacity duration-200"
        style={{ opacity: fadeMathPlaque ? 0 : 1 }}
      >
        <div
          className="rounded-full px-3 py-[3px] bg-[#231C2A]/95 border border-[#F5B94A]/75 text-[9.5px] font-black text-[#FFF6E9] whitespace-nowrap tabular-nums"
          style={{ boxShadow: '0 3px 0 #100C14' }}
        >
          <span className="text-[#FFD479]">ATK {playerAttack?.finalAtk ?? pStrike.finalAtk}</span>{' '}
          <span className="text-[#B8A9C9]">vs</span>{' '}
          <span className="text-[#6BCBEF]">DEF {playerAttack?.effectiveDef ?? pStrike.effectiveDef}</span> →{' '}
          <span className={pDmg > 0 ? 'text-[#FF8FA3]' : 'text-[#FFF6E9]'}>-{pDmg} DMG</span>
        </div>

        {(playerBadges.length > 0 || hasPlayerElementEdge || hasOppElementEdge || hasOverflow) && (
          <div className="flex flex-wrap items-center justify-center gap-1 max-w-[330px]">
            {playerBadges.map((b, idx) => (
              <span
                key={`${b.code}-${idx}`}
                className="rounded-full px-2 py-[1px] bg-[#2B1F34] border border-[#FFD479]/70 text-[7.5px] font-black tracking-wide text-[#FFE9B8] uppercase whitespace-nowrap"
                style={{ boxShadow: '0 2px 0 #100C14' }}
              >
                {b.label}
              </span>
            ))}
            {hasOverflow && (
              <span
                className="rounded-full px-2 py-[1px] bg-[#461A26] border border-[#FF8FA3]/75 text-[7.5px] font-black tracking-wide text-[#FFE0E6] uppercase whitespace-nowrap"
                style={{ boxShadow: '0 2px 0 #100C14' }}
              >
                OVERFLOW → MAGE/HP
              </span>
            )}
            {playerBadges.length === 0 && (hasPlayerElementEdge || hasOppElementEdge) && (
              <span
                data-testid="element-edge-plaque"
                className="rounded-full px-2.5 py-[1.5px] bg-[#1D2D28] border border-[#3DDC97]/80 text-[8px] font-black tracking-wide text-[#A7F3D0] uppercase whitespace-nowrap"
                style={{ boxShadow: '0 2px 0 #100C14' }}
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

export const TornEmptySocket: React.FC<{ roleLabel?: string }> = ({ roleLabel }) => {
  const displayLabel =
    roleLabel === 'WARRIOR'
      ? 'FRONT-L'
      : roleLabel === 'SENTINEL'
        ? 'FRONT-R'
        : roleLabel ?? 'SLOT';
  const rimGrad =
    roleLabel === 'WARRIOR'
      ? 'linear-gradient(145deg, #FF8FA3 0%, #8C273A 48%, #2D1822 100%)'
      : roleLabel === 'SENTINEL'
        ? 'linear-gradient(145deg, #6BCBEF 0%, #1D628B 48%, #162230 100%)'
        : 'linear-gradient(145deg, #C084FC 0%, #5B21B6 48%, #1A1426 100%)';
  const pillStyle =
    roleLabel === 'WARRIOR'
      ? { background: 'linear-gradient(180deg, #C74456 0%, #6E2233 100%)', color: '#FFF6E9' }
      : roleLabel === 'SENTINEL'
        ? { background: 'linear-gradient(180deg, #2C88BA 0%, #1D4D68 100%)', color: '#FFF6E9' }
        : { background: 'linear-gradient(180deg, #7E3AF2 0%, #4C1D95 100%)', color: '#FFF6E9' };
  const runeColor =
    roleLabel === 'WARRIOR' ? '#F26B7A' : roleLabel === 'SENTINEL' ? '#6BCBEF' : '#C084FC';

  return (
    <div
      data-testid="torn-empty-socket"
      className="relative w-[76px] h-[96px] rounded-[16px] p-[2.5px] flex flex-col items-center justify-center"
      style={{
        background: rimGrad,
        boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.28), 0 4px 0 #100C14',
      }}
    >
      <div
        className="relative w-full h-full rounded-[13px] flex flex-col items-center justify-between p-1.5 overflow-hidden"
        style={{
          background: 'linear-gradient(165deg, #231C2A 0%, #1A1420 60%, #141117 100%)',
          boxShadow: 'inset 0 4px 8px rgba(15,10,18,0.9), inset 0 -1px 0 rgba(255,246,233,0.08)',
        }}
      >
        {/* Torn Paper Silhouette Inside Empty Defeated Well (Zero Cracks/Shards) */}
        <svg viewBox="0 0 60 82" fill="none" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
          <rect x="11" y="12" width="38" height="52" rx="7" fill="#18121E" fillOpacity="0.9" stroke={runeColor} strokeOpacity="0.34" strokeWidth="1.1" />
          <path
            d="M15 22 L20 26 L17 31 L22 35 L18 41 L23 47"
            stroke="#EAD6B7"
            strokeOpacity="0.36"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="30,27 37,39 30,50 23,39" fill={runeColor} fillOpacity="0.16" stroke={runeColor} strokeOpacity="0.45" strokeWidth="1" />
        </svg>

        <span className="relative z-10 text-[6px] font-black tracking-[0.12em] text-[#B8A9C9] uppercase">
          OPENING
        </span>
        <span className="relative z-10 rounded-md px-2 py-[2px] bg-[#141117]/95 text-[6.5px] font-black tracking-widest text-[#FFF6E9] uppercase leading-none">
          EMPTY
        </span>
        <span
          className="relative z-10 rounded-md px-2 py-[2px] text-[6.5px] font-black tracking-[0.08em] uppercase leading-none whitespace-nowrap"
          style={{
            ...pillStyle,
            boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.28), 0 1.5px 0 #100C14',
          }}
        >
          {displayLabel}
        </span>
      </div>
    </div>
  );
};

export const RoleClashFxOverlay: React.FC<{ clash: ClashSummary }> = ({ clash }) => (
  <MageBuffChannelOverlay clash={clash} />
);
