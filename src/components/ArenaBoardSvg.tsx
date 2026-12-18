import React, { useEffect, useState } from 'react';
import type { ClashSummary } from '../arenaEngine';
import { PixelSpellFxOverlay, type PixelSpellKind } from './PixelSpellFxOverlay';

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

      {/* CENTRAL SCULPTED CLASH EMBLEM MEDALLION */}
      <div
        aria-hidden="true"
        data-testid="clash-center-emblem"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[6] w-[72px] h-[72px] flex items-center justify-center"
      >
        {/* Subtle Outer Pulsing Energy Ring */}
        <div
          className={`absolute inset-[2px] rounded-full border ${
            chainDoubleActive || resolving
              ? 'border-[#FDE047] animate-clash-ring-pulse'
              : 'border-[#A855F7]/45 opacity-80'
          }`}
          style={{
            background: chainDoubleActive || resolving
              ? 'radial-gradient(circle, rgba(250, 204, 21, 0.34) 0%, rgba(124, 58, 237, 0.38) 58%, transparent 78%)'
              : 'radial-gradient(circle, rgba(109, 40, 217, 0.28) 0%, rgba(154, 85, 24, 0.16) 55%, transparent 76%)',
          }}
        />
        <svg viewBox="0 0 76 76" fill="none" className="relative z-10 w-full h-full">
          <defs>
            <linearGradient id="clashEmblemRim" x1="8" y1="8" x2="68" y2="68" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="28%" stopColor="#64748B" />
              <stop offset="68%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#090612" />
            </linearGradient>
            <radialGradient id="clashEmblemCore" cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="55%" stopColor="#0B0714" />
              <stop offset="100%" stopColor="#030207" />
            </radialGradient>
            <linearGradient id="clashMoltenSeam" x1="16" y1="16" x2="60" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="52%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>

          {/* Crisp Cast Shadow */}
          <polygon
            points="38,7 60,16 69,38 60,60 38,69 16,60 7,38 16,16"
            transform="translate(1.5, 2.5)"
            fill="rgba(2, 1, 7, 0.9)"
          />

          {/* Sculpted Octagonal Metal Rim */}
          <polygon
            points="38,6 60,15.5 70,38 60,60.5 38,70 16,60.5 6,38 16,15.5"
            fill="url(#clashEmblemRim)"
            stroke="#030207"
            strokeWidth="1.8"
          />

          {/* Recessed Obsidian Core Well */}
          <circle
            cx="38"
            cy="38"
            r="24.5"
            fill="url(#clashEmblemCore)"
            stroke="url(#clashMoltenSeam)"
            strokeWidth="1.6"
          />

          {/* Four Cardinal Rune Ticks */}
          <path
            d="M38 10V15 M38 61V66 M10 38H15 M61 38H66"
            stroke="#FDE68A"
            strokeOpacity="0.72"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Sculpted Crossed-Blade Clash Motif */}
          <polygon
            points="24,52 46,24 52,24 28,54"
            fill="#E2E8F0"
            stroke="#090612"
            strokeWidth="1"
          />
          <polygon
            points="52,52 30,24 24,24 48,54"
            fill="#FDE68A"
            stroke="#090612"
            strokeWidth="1"
          />
          {/* Crossguard Hilts */}
          <path d="M22 47L29 53 M54 47L47 53" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />

          {/* Center Clash Rune Gem */}
          <polygon
            points="38,29 45,38 38,47 31,38"
            fill={revealing ? '#FFFFFF' : chainDoubleActive ? '#FDE047' : '#A855F7'}
            stroke="#FEF3C7"
            strokeWidth="1.3"
          />
          <circle cx="38" cy="38" r="2.2" fill="#FFFFFF" />
        </svg>
      </div>

      {/* Expanding Solid Shockwave Ripple on Reveal */}
      {revealing && (
        <div
          aria-hidden="true"
          className="animate-shockwave pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[18] w-32 h-32 flex items-center justify-center"
        >
          <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
            <circle cx="60" cy="60" r="46" stroke="#FFE08A" strokeWidth="3.5" strokeOpacity="0.82" />
            <circle cx="60" cy="60" r="34" stroke="#A855F7" strokeWidth="2.2" strokeOpacity="0.76" />
          </svg>
        </div>
      )}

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

const CONDUIT_NOTCHES = Array.from({ length: 11 }, (_, idx) => ((idx + 1) / 12) * 100);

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
  const pct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const isOpp = side === 'opponent';
  const isLowCore = hp > 0 && (awakened || pct <= 0.3);
  const tipLeft = Math.min(97, Math.max(4, Math.round(pct * 100)));

  return (
    <div
      data-testid={isOpp ? 'opp-core-conduit' : 'player-core-conduit'}
      className={`relative flex flex-col ${compactWidthClass} ${hitFlash ? 'animate-hit-flash' : ''}`}
    >
      {/* Floating -X HP / +CORE HP Delta + Splash */}
      {hitFlash && coreDelta > 0 && (
        <>
          <svg
            viewBox="0 0 24 20"
            fill="none"
            aria-hidden="true"
            className="animate-liquid-splash pointer-events-none absolute -top-2 z-40 w-4 h-3.5"
            style={{ left: `${tipLeft}%` }}
          >
            <circle cx="6" cy="11" r="2" fill="#FCA5A5" />
            <circle cx="12" cy="5" r="2.2" fill="#FFFFFF" />
            <circle cx="18" cy="10" r="1.8" fill="#EF4444" />
          </svg>
          <span className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 z-40 rounded-full px-1.5 py-[1px] bg-[#7F1D1D] border border-[#FCA5A5] text-[8px] font-black text-white whitespace-nowrap tabular-nums animate-float-dmg">
            -{coreDelta} HP
          </span>
        </>
      )}
      {healFlash && (
        <span className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 z-40 rounded-full px-1.5 py-[1px] bg-[#064E3B] border border-[#6EE7B7] text-[8px] font-black text-[#A7F3D0] whitespace-nowrap tabular-nums animate-float-dmg">
          +CORE HP
        </span>
      )}

      {/* Recessed Liquid Pill Core Conduit Well with 12 Tick Notches */}
      <div
        className={`relative w-full h-[15px] rounded-full bg-[#04020A] overflow-hidden p-[2px] border ${
          hitFlash
            ? 'border-[#FFFFFF]'
            : healFlash
              ? 'border-[#34D399]'
              : isLowCore
                ? 'border-[#FF4D5A]'
                : isOpp
                  ? 'border-[#F59E0B]/70'
                  : 'border-[#2DD4BF]/70'
        }`}
        style={{
          boxShadow:
            'inset 0 2px 3px rgba(0, 0, 0, 0.94), inset 0 -1px 0 rgba(255, 255, 255, 0.12)',
        }}
      >
        <div
          className={`relative h-full w-full rounded-full overflow-hidden ${
            isLowCore && !hitFlash ? 'animate-liquid-warn' : ''
          }`}
          style={{
            transform: `scaleX(${pct})`,
            transformOrigin: 'left center',
            transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
            background: hitFlash
              ? 'linear-gradient(90deg, #DC2626 0%, #FF4D5A 55%, #FFFFFF 100%)'
              : healFlash
                ? 'linear-gradient(90deg, #059669 0%, #34D399 65%, #ECFEFF 100%)'
                : isLowCore
                  ? 'linear-gradient(90deg, #7F1D1D 0%, #DC2626 48%, #EF4444 82%, #FCA5A5 100%)'
                  : isOpp
                    ? 'linear-gradient(90deg, #7C2D12 0%, #EA580C 44%, #F59E0B 82%, #FEF3C7 100%)'
                    : 'linear-gradient(90deg, #065F46 0%, #10B981 46%, #22D3EE 84%, #ECFEFF 100%)',
          }}
        >
          {/* Solid Liquid Bubbles / Ripple Highlights */}
          {pct > 0.18 && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[20%] left-[20%] w-[2.5px] h-[2.5px] rounded-full bg-white/55"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[48%] left-[48%] w-[3px] h-[2px] rounded-full bg-white/45"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[22%] left-[76%] w-[2.5px] h-[2.5px] rounded-full bg-white/55"
              />
            </>
          )}
        </div>

        {/* 12-Segment Rune Tick Notches */}
        {CONDUIT_NOTCHES.map((leftPct) => (
          <span
            key={leftPct}
            aria-hidden="true"
            className="pointer-events-none absolute top-[2px] bottom-[2px] w-[1px] bg-[#030208]/70"
            style={{ left: `${leftPct.toFixed(2)}%` }}
          />
        ))}

        {/* Bright Meniscus Fill Tip */}
        {pct > 0.04 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[2px] bottom-[2px] w-[3px] -translate-x-1/2 rounded-full bg-[#FFFFFF]"
            style={{ left: `${tipLeft}%` }}
          />
        )}

        {/* Top-Left Specular Liquid Glint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[2px] left-[4%] w-[64%] h-[34%] rounded-full"
          style={{
            background:
              pct >= 0.99
                ? 'linear-gradient(180deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.04) 100%)'
                : 'linear-gradient(180deg, rgba(255,255,255,0.24) 0%, transparent 100%)',
          }}
        />

        {/* Awakening Crackle SVG at <= 3 HP */}
        {awakened && (
          <svg
            viewBox="0 0 120 14"
            fill="none"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <path d="M8 12 L16 3 L23 11 L32 2" stroke="#F43F5E" strokeWidth="1.4" />
            <path d="M84 12 L94 2 L101 11 L112 3" stroke="#C084FC" strokeWidth="1.4" />
          </svg>
        )}

        {/* Centered Crisp Bold Numeral Inside Liquid Pill */}
        <span
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-[8px] font-black text-[#FFFFFF] tabular-nums leading-none"
          style={{ textShadow: '0 1px 2px #020105' }}
        >
          {hp}/{maxHp}
        </span>
      </div>

      {/* Tiny Shield / Awake Status Caption */}
      {(shield > 0 || awakened) && (
        <div className="mt-[1px] flex items-center justify-end gap-1 text-[6.8px] font-black tabular-nums leading-none whitespace-nowrap">
          {shield > 0 && <span className="text-[#38BDF8]">WARD +{shield}</span>}
          {awakened && <span className="text-[#FF4D5A]">AWAKENED</span>}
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

      {/* Solid Glowing Tapered Energy Ribbons + Orbiting Rune Motes */}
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
          <>
            <path
              d={`M 192 54 Q ${(195 + oppTargetX) / 2} 66 ${oppTargetX - 2} ${oppTargetY - 4} L ${oppTargetX + 2} ${oppTargetY + 4} Q ${(195 + oppTargetX) / 2} 76 198 66 Z`}
              fill="url(#oppMageRibbonGrad)"
              fillOpacity="0.72"
            />
            <path
              d={`M 195 60 Q ${(195 + oppTargetX) / 2} 71 ${oppTargetX} ${oppTargetY}`}
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <polygon points={`${(195 + oppTargetX) / 2},63 ${(195 + oppTargetX) / 2 + 5},68 ${(195 + oppTargetX) / 2},73 ${(195 + oppTargetX) / 2 - 5},68`} fill="#E9D5FF" />
            <circle cx={oppTargetX} cy={oppTargetY} r="5" fill="#FFFFFF" stroke={oppColorPrimary} strokeWidth="2" />
          </>
        )}

        {hasPlayerBuff && (
          <>
            <path
              d={`M 192 386 Q ${(195 + playerTargetX) / 2} 374 ${playerTargetX - 2} ${playerTargetY + 4} L ${playerTargetX + 2} ${playerTargetY - 4} Q ${(195 + playerTargetX) / 2} 364 198 374 Z`}
              fill="url(#playerMageRibbonGrad)"
              fillOpacity="0.78"
            />
            <path
              d={`M 195 380 Q ${(195 + playerTargetX) / 2} 369 ${playerTargetX} ${playerTargetY}`}
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <polygon points={`${(195 + playerTargetX) / 2},364 ${(195 + playerTargetX) / 2 + 5},369 ${(195 + playerTargetX) / 2},374 ${(195 + playerTargetX) / 2 - 5},369`} fill="#E9D5FF" />
            <circle cx={playerTargetX} cy={playerTargetY} r="5" fill="#FFFFFF" stroke={playerColorPrimary} strokeWidth="2" />
          </>
        )}
      </svg>

      {/* One-Shot 48x48 Pixel-FX Arcane Cast Burst at Player Mage */}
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
      {/* Warrior Tapered Crimson Crescent Slash + Star Impact + Sparks (During IMPACT) */}
      {showImpactRing && (
        <svg
          viewBox="0 0 390 440"
          fill="none"
          preserveAspectRatio="none"
          className="animate-slash-sweep absolute inset-0 w-full h-full"
        >
          {/* Main Crimson Crescent Slash Across Center Clash Rune Seam */}
          <path
            d="M 105 268 Q 195 162 292 178 Q 206 196 126 278 Z"
            fill="#DC2626"
            stroke="#09060E"
            strokeWidth="2.5"
          />
          <path
            d="M 118 264 Q 196 174 282 184 Q 204 196 132 272 Z"
            fill="#FB7185"
          />
          <path
            d="M 140 250 Q 198 186 266 190"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Doubled Golden-Crimson Slash for 2x / Empower */}
          {hasDoubleStrike && (
            <path
              d="M 96 244 Q 192 138 282 152 Q 202 168 118 252 Z"
              fill="#FBBF24"
              fillOpacity="0.88"
              stroke="#09060E"
              strokeWidth="2"
            />
          )}

          {/* White-Hot Impact 4-Point Star Polygon */}
          <polygon
            points="195,186 205,210 229,220 205,230 195,254 185,230 161,220 185,210"
            fill="#FFFFFF"
            stroke="#F97316"
            strokeWidth="2.5"
          />

          {/* Stone Dust & Ember Spark Polygons */}
          <polygon points="142,190 152,184 148,198" fill="#FDE047" />
          <polygon points="246,246 258,240 252,254" fill="#FB7185" />
          <polygon points="154,254 162,248 164,260" fill="#94A3B8" />
          <polygon points="234,186 244,180 240,192" fill="#F97316" />

          {/* PIERCE: Focused Crimson Lance + Breach Polygon */}
          {hasPierce && (
            <g>
              <polygon
                points="116,274 282,148 290,158 124,282"
                fill="#FDE047"
                stroke="#DC2626"
                strokeWidth="2"
              />
              <polygon
                points="276,144 304,132 292,162"
                fill="#EF4444"
                stroke="#FFFFFF"
                strokeWidth="1.8"
              />
            </g>
          )}

          {/* SENTINEL GUARD: Cyan-Jade Hex Shield Dome on Sentinels */}
          <g>
            <path
              d="M 278 134 Q 326 104 374 134"
              stroke="#22D3EE"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M 278 306 Q 326 276 374 306"
              stroke="#38BDF8"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </g>

          {/* HEAL: Emerald-Cyan Spiral Ribbons */}
          {hasHeal && (
            <path
              d="M 195 372 Q 160 330 195 292 Q 225 256 195 224"
              stroke="#34D399"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}

          {/* DRAIN: Violet Siphon Tendril */}
          {hasDrain && (
            <path
              d="M 195 72 Q 230 154 195 220 Q 162 296 195 366"
              stroke="#C084FC"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}

          {/* STEAL: Violet-Gold Hook Ripping Shield Rune */}
          {hasSteal && (
            <path
              d="M 326 126 Q 270 218 324 308"
              stroke="#FBBF24"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          )}
        </svg>
      )}

      {/* Breakthrough Overflow Arc Jumping Sentinel -> Warrior -> Mage -> Core */}
      {showBreakthrough && (
        <svg
          viewBox="0 0 390 440"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
        >
          {pStrike.sentinelShattered && (
            <path
              d="M 322 126 L 245 104 L 195 62 L 195 14"
              stroke="#F97316"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {oStrike.sentinelShattered && (
            <path
              d="M 322 314 L 245 336 L 195 378 L 195 426"
              stroke="#EF4444"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      )}

      {/* Single Active One-Shot 48x48 Pixel-Art Sprite Burst (Destroyed on finish) */}
      {pixelFxKind && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40">
          <PixelSpellFxOverlay
            kind={pixelFxKind}
            triggerKey={`${clash.turn}-${subPhase}-${pixelFxKind}`}
            className="w-20 h-20"
          />
        </div>
      )}

      {/* Expanding Solid 2D Shockwave Ripple from Center Clash Ring */}
      {showImpactRing && (
        <div className="animate-clash-shockwave-ring absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[132px] h-[132px] flex items-center justify-center">
          <svg viewBox="0 0 128 128" fill="none" className="w-full h-full">
            <circle
              cx="64"
              cy="64"
              r="52"
              stroke={pDmg > 0 || oDmg > 0 ? '#F97316' : '#CBD5E1'}
              strokeWidth="4"
            />
            <circle cx="64" cy="64" r="38" stroke="#FFE08A" strokeWidth="2.2" />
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
  const pillColor =
    roleLabel === 'WARRIOR'
      ? 'bg-[#7F1D1D]/90 border-[#EF4444]/60 text-[#FECACA]'
      : roleLabel === 'SENTINEL'
        ? 'bg-[#1E3A8A]/90 border-[#3B82F6]/60 text-[#DBEAFE]'
        : 'bg-[#4C1D95]/90 border-[#8B5CF6]/60 text-[#EDE9FE]';

  return (
    <div
      data-testid="cracked-empty-socket"
      className="relative w-[78px] h-[102px] rounded-[11px] flex flex-col items-center justify-between p-1.5 overflow-hidden border border-white/10"
      style={{
        background: 'linear-gradient(165deg, rgba(16, 14, 24, 0.72) 0%, rgba(6, 5, 11, 0.86) 100%)',
        boxShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
      }}
    >
      <svg
        viewBox="0 0 60 80"
        fill="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <path
          d="M16 8L25 26L19 41L31 55L27 72"
          stroke="#EF4444"
          strokeOpacity="0.28"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M44 12L34 29L41 42L31 55"
          stroke="#94A3B8"
          strokeOpacity="0.24"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </svg>

      <span className="relative z-10 text-[5.5px] font-bold tracking-wider text-[#94A3B8] uppercase">
        SHATTERED
      </span>

      <span className="relative z-10 rounded-full px-2 py-[2px] bg-[#040407]/90 border border-white/15 text-[6.5px] font-black tracking-widest text-[#CBD5E1] uppercase leading-none">
        EMPTY
      </span>

      <span
        className={`relative z-10 rounded-full px-2 py-[1.5px] border text-[5.8px] font-black tracking-wider uppercase leading-none ${pillColor}`}
      >
        {roleLabel ?? 'SLOT'}
      </span>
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
  const [spinDeg, setSpinDeg] = useState(0);

  useEffect(() => {
    if (phase === 'IDLE') {
      setSpinDeg(0);
      return;
    }
    if (phase === 'FLIPPING') {
      setSpinDeg(0);
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setSpinDeg(targetFace === 'HEADS' ? 1800 : 1980);
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }
    setSpinDeg(targetFace === 'HEADS' ? 1800 : 1980);
  }, [phase, targetFace]);

  const coinTransform =
    phase === 'IDLE'
      ? 'rotateX(12deg) rotateY(-12deg)'
      : `rotateY(${spinDeg}deg)`;

  return (
    <div
      data-testid="coin-3d-stage"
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
              transform: coinTransform,
              transition: phase === 'IDLE' ? 'none' : 'transform 2.2s ease-out',
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[2px] rounded-full bg-[#7A450A] border border-[#FFB84D]/70"
              style={{ transform: 'translateZ(-2px)' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[2px] rounded-full bg-[#3E1F04] border border-[#FFE08A]/50"
              style={{ transform: 'translateZ(-4px)' }}
            />

            <div className="coin-face coin-heads" style={{ transform: 'translateZ(2px)' }}>
              <GateRuneCoinSvg face="HEADS" />
            </div>

            <div
              className="coin-face coin-tails"
              style={{ transform: 'rotateY(180deg) translateZ(2px)' }}
            >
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
