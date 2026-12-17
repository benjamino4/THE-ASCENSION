import React, { useEffect, useState } from 'react';
import type { ClashSummary } from '../arenaEngine';

interface ArenaBoardProps {
  turn?: number;
  maxTurns?: number;
  combatTicker?: string;
  escalationActive: boolean;
  playerAwakened: boolean;
  opponentAwakened: boolean;
  shattering: boolean;
  revealing: boolean;
  resolving: boolean;
  children?: React.ReactNode;
}

export const ArenaBoard25D: React.FC<ArenaBoardProps> = ({
  escalationActive,
  playerAwakened,
  opponentAwakened,
  shattering,
  revealing,
  resolving,
  children,
}) => {
  return (
    <div
      data-testid="arena-playmat"
      className={`rpg-contain relative w-full h-full flex flex-col items-center justify-between overflow-hidden rounded-[20px] border-t-[1.5px] border-l border-r border-b-2 border-t-[#FFFFFF]/25 border-l-[#FFB84D]/25 border-r-[#2DD4BF]/25 border-b-[#010102] ${
        shattering ? 'animate-arena-shatter' : ''
      }`}
      style={{
        backgroundColor: '#040406',
        backgroundImage: [
          'radial-gradient(circle at 50% 50%, transparent 46%, rgba(3, 3, 5, 0.88) 100%)',
          'radial-gradient(ellipse 92% 38% at 50% 8%, rgba(138, 75, 20, 0.56), transparent 74%)',
          'radial-gradient(ellipse 84% 42% at 50% 50%, rgba(109, 40, 217, 0.44), transparent 74%)',
          'radial-gradient(ellipse 92% 38% at 50% 92%, rgba(15, 76, 92, 0.62), rgba(30, 27, 75, 0.34) 48%, transparent 76%)',
          'linear-gradient(180deg, #060507 0%, #09070E 50%, #05080B 100%)',
        ].join(', '),
        boxShadow:
          'inset 2px 3px 0 rgba(0, 0, 0, 0.9), inset -1px -2px 0 rgba(45, 212, 191, 0.14)',
      }}
    >
      {/* Full-bleed Carved Stone Playmat SVG: Solid Cracked Plates, 8-10px Beveled Inlaid Channels, Heavy Octagonal Clash Medallion */}
      <svg
        viewBox="0 0 390 440"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          {/* Dark granite & carved obsidian stone grain pattern (solid shapes, zero wireframe grids) */}
          <pattern id="graniteStoneGrain" width="44" height="44" patternUnits="userSpaceOnUse">
            <polygon points="0,0 20,4 16,22 0,18" fill="#0B0B11" fillOpacity="0.45" />
            <polygon points="22,6 44,2 40,26 20,24" fill="#07070B" fillOpacity="0.52" />
            <polygon points="2,24 22,26 18,44 0,40" fill="#060609" fillOpacity="0.48" />
            <polygon points="24,28 44,28 42,44 22,42" fill="#0C0C13" fillOpacity="0.38" />
            <path d="M5 10L12 12L10 17" stroke="#FFFFFF" strokeOpacity="0.035" strokeWidth="0.9" />
            <path d="M26 32L35 29L37 36" stroke="#000000" strokeOpacity="0.45" strokeWidth="1.1" />
          </pattern>

          <linearGradient id="bronzeInlayChannel" x1="16" y1="220" x2="374" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6D3D0A" stopOpacity="0.35" />
            <stop offset="22%" stopColor="#C97A16" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#FFE08A" />
            <stop offset="78%" stopColor="#C97A16" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#6D3D0A" stopOpacity="0.35" />
          </linearGradient>

          <linearGradient id="warriorInlayGrad" x1="90" y1="68" x2="90" y2="372" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9E1B0E" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#FF5A36" stopOpacity={resolving ? '1' : '0.88'} />
            <stop offset="100%" stopColor="#C97A16" stopOpacity="0.68" />
          </linearGradient>

          <linearGradient id="mageInlayGrad" x1="195" y1="36" x2="195" y2="404" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4C1D95" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#C026D3" stopOpacity={resolving ? '1' : '0.9'} />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.65" />
          </linearGradient>

          <linearGradient id="sentinelInlayGrad" x1="300" y1="68" x2="300" y2="372" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#2DD4BF" stopOpacity={resolving ? '1' : '0.88'} />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.68" />
          </linearGradient>

          <linearGradient id="medallionMoltenGold" x1="148" y1="176" x2="242" y2="266" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="0.22" stopColor="#FFE08A" />
            <stop offset="0.58" stopColor="#C97A16" />
            <stop offset="100%" stopColor="#5C3106" />
          </linearGradient>

          <radialGradient id="clashVioletCore" cx="44%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#F0ABFC" />
            <stop offset="0.38" stopColor="#C026D3" />
            <stop offset="0.72" stopColor="#4C1D95" />
            <stop offset="100%" stopColor="#07050C" />
          </radialGradient>
        </defs>

        {/* Granite Tile Base */}
        <rect x="0" y="0" width="390" height="440" fill="url(#graniteStoneGrain)" />

        {/* Subtle Solid Cracked-Stone Plates (Carved Bevel Relief) */}
        <polygon points="10,12 128,12 104,76 10,92" fill="#0B0B10" fillOpacity="0.75" stroke="#020204" strokeWidth="2.5" />
        <polyline points="12,88 12,14 124,14" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="1.2" />

        <polygon points="380,12 262,12 286,76 380,92" fill="#0A0A0F" fillOpacity="0.75" stroke="#020204" strokeWidth="2.5" />
        <polyline points="264,14 378,14 378,88" stroke="#FFB84D" strokeOpacity="0.1" strokeWidth="1.2" />

        <polygon points="10,428 128,428 104,364 10,348" fill="#080B0F" fillOpacity="0.78" stroke="#020204" strokeWidth="2.5" />
        <polyline points="12,352 12,426 124,426" stroke="#2DD4BF" strokeOpacity="0.12" strokeWidth="1.2" />

        <polygon points="380,428 262,428 286,364 380,348" fill="#080A0F" fillOpacity="0.78" stroke="#020204" strokeWidth="2.5" />
        <polyline points="264,426 378,426 378,352" stroke="#38BDF8" strokeOpacity="0.1" strokeWidth="1.2" />

        {/* Outer Forged Stone Frame Trench */}
        <rect x="8" y="8" width="374" height="424" rx="16" stroke="#020203" strokeWidth="7" />
        <rect x="9" y="9" width="372" height="422" rx="15" stroke="#1B1A24" strokeWidth="1.5" />

        {/* Thick Carved Stone Formation Slabs (Upper Opponent & Lower Player) */}
        {/* Opponent Carved Stone Triangle Slab */}
        <polygon
          points="195,44 52,142 338,142"
          fill="#050407"
          fillOpacity="0.62"
          stroke="#020203"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <polygon
          points="195,44 52,142 338,142"
          stroke="#C97A16"
          strokeOpacity="0.54"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <polyline points="52,142 195,44" stroke="#FFE08A" strokeOpacity="0.48" strokeWidth="1.4" />

        {/* Player Carved Stone Triangle Slab */}
        <polygon
          points="195,396 52,298 338,298"
          fill="#040709"
          fillOpacity="0.62"
          stroke="#020203"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <polygon
          points="195,396 52,298 338,298"
          stroke="#0F766E"
          strokeOpacity="0.68"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <polyline points="52,298 338,298" stroke="#2DD4BF" strokeOpacity="0.5" strokeWidth="1.4" />

        {/* 3 Thick Solid Beveled Inlaid Channels (8-10px wide, AO Trench + Metallic Inlay + White/Amber Specular Edge) */}
        {/* WARRIOR Lane (Left: Crimson-Amber) */}
        <path d="M52 88L52 352" stroke="#020203" strokeWidth="11" strokeLinecap="round" />
        <path d="M52 88L52 352" stroke="url(#warriorInlayGrad)" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M49.5 90L49.5 350" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M55 90L55 350" stroke="#020203" strokeOpacity="0.88" strokeWidth="1.5" strokeLinecap="round" />

        {/* MAGE Lane (Center: Amethyst-Violet) */}
        <path d="M195 44L195 396" stroke="#020203" strokeWidth="12" strokeLinecap="round" />
        <path d="M195 44L195 396" stroke="url(#mageInlayGrad)" strokeWidth="7" strokeLinecap="round" />
        <path d="M192.2 46L192.2 394" stroke="#FFFFFF" strokeOpacity="0.42" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M198.2 46L198.2 394" stroke="#020203" strokeOpacity="0.9" strokeWidth="1.5" strokeLinecap="round" />

        {/* SENTINEL Lane (Right: Cobalt-Jade) */}
        <path d="M338 88L338 352" stroke="#020203" strokeWidth="11" strokeLinecap="round" />
        <path d="M338 88L338 352" stroke="url(#sentinelInlayGrad)" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M335.5 90L335.5 350" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M341 90L341 350" stroke="#020203" strokeOpacity="0.88" strokeWidth="1.5" strokeLinecap="round" />

        {/* Thick Beveled Center Clash Trench (Horizontal Seam) */}
        <path d="M14 220L376 220" stroke="#020203" strokeWidth="12" strokeLinecap="round" />
        <path d="M14 220L376 220" stroke="url(#bronzeInlayChannel)" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M16 217.2L374 217.2" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M16 223.2L374 223.2" stroke="#020203" strokeOpacity="0.92" strokeWidth="1.6" strokeLinecap="round" />

        {/* Lane Intersection Bronze/Jade Anchor Wedges */}
        <polygon points="52,209 62,220 52,231 42,220" fill="#030305" stroke="#FF5A36" strokeWidth="2.2" />
        <polygon points="52,214 57,220 52,226 47,220" fill="#FFE08A" />
        <polygon points="338,209 348,220 338,231 328,220" fill="#030305" stroke="#2DD4BF" strokeWidth="2.2" />
        <polygon points="338,214 343,220 338,226 333,220" fill="#FFFFFF" />

        {/* Heavy Raised Carved Black-Stone Octagonal Center Clash Medallion + Solid Cast Shadow */}
        <g>
          {/* Solid Down-Right Cast Shadow Polygon */}
          <polygon
            points="178,180 220,180 245,205 245,247 220,272 178,272 153,247 153,205"
            fill="#010102"
            fillOpacity="0.92"
          />

          {/* Outer Raised Carved Black-Stone Octagon with Molten Gold Rim */}
          <polygon
            points="174,175 216,175 241,200 241,240 216,265 174,265 149,240 149,200"
            fill="#09080E"
            stroke="url(#medallionMoltenGold)"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Top-Left Ivory-White Specular Rim & Bottom-Right Shadow Bevel */}
          <polyline points="151,238 151,201 175,177 215,177" stroke="#FFFFFF" strokeOpacity="0.86" strokeWidth="1.4" strokeLinecap="round" />
          <polyline points="239,202 239,239 215,263 175,263" stroke="#020203" strokeOpacity="0.95" strokeWidth="2" strokeLinecap="round" />

          {/* Thick Solid Rune Wedges Anchored in Outer Stone Ring */}
          <polygon points="195,179 201,187 189,187" fill="#FFE08A" />
          <polygon points="195,261 201,253 189,253" fill="#C026D3" />
          <polygon points="153,220 161,214 161,226" fill="#FF5A36" />
          <polygon points="237,220 229,214 229,226" fill="#2DD4BF" />

          {/* Recessed Dark AO Ring + Royal Magenta-Violet Energy Core */}
          <circle cx="195" cy="220" r="28" fill="#030305" stroke="#C026D3" strokeOpacity="0.72" strokeWidth="2" />
          <circle cx="195" cy="220" r="21" fill="url(#clashVioletCore)" stroke="#FFE08A" strokeWidth="1.8" />
          <polygon points="195,204 207,220 195,236 183,220" fill="#1E083D" stroke="#FFFFFF" strokeWidth="1.3" />
          <polygon points="195,209 202,220 195,231 188,220" fill="#FFE08A" />
          <circle cx="195" cy="220" r="3" fill="#FFFFFF" />
        </g>

        {/* Escalation / Awakened Playmat Aura Plates */}
        {(opponentAwakened || escalationActive) && (
          <ellipse cx="195" cy="56" rx="142" ry="44" fill="#FF4D5A" fillOpacity="0.16" />
        )}
        {playerAwakened && (
          <ellipse cx="195" cy="384" rx="142" ry="44" fill="#2DD4BF" fillOpacity="0.16" />
        )}
      </svg>

      {/* Center Reveal Shockwave Ring (only during REVEAL so CLASH_RESOLVE stays <= 8 animations) */}
      {revealing && (
        <div
          aria-hidden="true"
          className="animate-shockwave pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[18] w-36 h-36 flex items-center justify-center"
        >
          <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
            <path
              d="M60 8A52 52 0 1 0 60 112A52 52 0 1 0 60 8ZM60 20A40 40 0 1 1 60 100A40 40 0 1 1 60 20Z"
              fill={resolving ? '#FFE08A' : '#C026D3'}
              fillOpacity="0.78"
            />
          </svg>
        </div>
      )}

      <div className="relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-between py-1.5 px-2">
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
}

export const HpArcGauge: React.FC<HpArcProps> = ({
  hp,
  maxHp,
  side,
  shield,
  awakened,
  hitFlash = false,
}) => {
  const pct = Math.max(0, Math.min(1, hp / maxHp));
  const isOpp = side === 'opponent';

  return (
    <div className={`relative flex flex-col items-end w-[100px] ${hitFlash ? 'animate-hit-flash' : ''}`}>
      <div
        className={`arena-ao-well relative w-full h-[8.5px] rounded-full overflow-hidden p-[1px] ${
          hitFlash
            ? 'border-[#FFFFFF]'
            : awakened
              ? 'border-[#FF4D5A]'
              : isOpp
                ? 'border-[#FFB84D]/70'
                : 'border-[#2DD4BF]/70'
        }`}
      >
        <div
          className="rpg-bar-fill h-full w-full rounded-full"
          style={{
            transform: `scaleX(${pct})`,
            background: hitFlash
              ? 'linear-gradient(90deg, #DC2626 0%, #FF4D5A 55%, #FFFFFF 100%)'
              : awakened
                ? 'linear-gradient(90deg, #8A1220 0%, #FF4D5A 58%, #FFB84D 100%)'
                : isOpp
                  ? 'linear-gradient(90deg, #8A4B14 0%, #C97A16 48%, #FFB84D 84%, #FFFFFF 100%)'
                  : 'linear-gradient(90deg, #0F766E 0%, #2DD4BF 54%, #38BDF8 86%, #FFFFFF 100%)',
          }}
        />
      </div>

      <div className="mt-[2px] flex items-center gap-1 text-[8px] font-black tabular-nums leading-none whitespace-nowrap">
        <span className={awakened ? 'text-[#FF4D5A]' : isOpp ? 'text-[#FFB84D]' : 'text-[#2DD4BF]'}>
          Core <span className="text-[#FFFFFF]">{hp}/{maxHp}</span>
        </span>
        {shield > 0 && <span className="text-[#38BDF8] text-[7.5px]">+{shield}</span>}
        {awakened && <span className="text-[#FF4D5A] text-[7.5px]">·AWAKE</span>}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5-STAGE PURE-2D VISUAL CLASH SEQUENCE OVERLAYS (ZERO BLUR, <= 6 ANIMATED)  */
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
  const oppTarget = clash.opponentMageBuff.targetRole;
  const oppKind = clash.opponentMageBuff.buffKind;
  const playerTarget = clash.playerMageBuff.targetRole;
  const playerKind = clash.playerMageBuff.buffKind;

  const oppTargetX = oppTarget === 'WARRIOR' ? 60 : 330;
  const oppTargetY = 112;
  const oppTargetLeftPct = oppTarget === 'WARRIOR' ? '3.5%' : undefined;
  const oppTargetRightPct = oppTarget === 'SENTINEL' ? '3.5%' : undefined;

  const playerTargetX = playerTarget === 'WARRIOR' ? 60 : 330;
  const playerTargetY = 326;
  const playerTargetLeftPct = playerTarget === 'WARRIOR' ? '3.5%' : undefined;
  const playerTargetRightPct = playerTarget === 'SENTINEL' ? '3.5%' : undefined;

  const oppColorPrimary = oppKind === 'EMPOWER' ? '#FF5A36' : '#38BDF8';
  const oppColorLight = oppKind === 'EMPOWER' ? '#FFE08A' : '#2DD4BF';
  const playerColorPrimary = playerKind === 'EMPOWER' ? '#FF5A36' : '#38BDF8';
  const playerColorLight = playerKind === 'EMPOWER' ? '#FFE08A' : '#2DD4BF';

  return (
    <div
      aria-hidden="true"
      data-testid="clash-mage-channel-fx"
      className="pointer-events-none absolute inset-0 z-25 overflow-hidden"
    >
      {/* Solid Glowing Tapered Energy Ribbons from Back-Center Mages to Targets (Zero blur) */}
      <svg
        viewBox="0 0 390 440"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="oppMageRibbonGrad" x1="195" y1="62" x2={oppTargetX} y2={oppTargetY} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C026D3" />
            <stop offset="52%" stopColor={oppColorPrimary} />
            <stop offset="100%" stopColor={oppColorLight} />
          </linearGradient>
          <linearGradient id="playerMageRibbonGrad" x1="195" y1="378" x2={playerTargetX} y2={playerTargetY} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A855F7" />
            <stop offset="52%" stopColor={playerColorPrimary} />
            <stop offset="100%" stopColor={playerColorLight} />
          </linearGradient>
        </defs>

        {/* Opponent Mage Tapered Ribbon */}
        <path
          d={`M 192 54 Q ${(195 + oppTargetX) / 2} 66 ${oppTargetX - 2} ${oppTargetY - 4} L ${oppTargetX + 2} ${oppTargetY + 4} Q ${(195 + oppTargetX) / 2} 76 198 66 Z`}
          fill="url(#oppMageRibbonGrad)"
          fillOpacity="0.58"
        />
        <path
          d={`M 195 60 Q ${(195 + oppTargetX) / 2} 71 ${oppTargetX} ${oppTargetY}`}
          stroke={oppColorLight}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <polygon
          points={`${oppTargetX},${oppTargetY - 6} ${oppTargetX + 6},${oppTargetY} ${oppTargetX},${oppTargetY + 6} ${oppTargetX - 6},${oppTargetY}`}
          fill="#FFFFFF"
          stroke={oppColorPrimary}
          strokeWidth="1.4"
        />

        {/* Player Mage Tapered Ribbon */}
        <path
          d={`M 192 386 Q ${(195 + playerTargetX) / 2} 374 ${playerTargetX - 2} ${playerTargetY + 4} L ${playerTargetX + 2} ${playerTargetY - 4} Q ${(195 + playerTargetX) / 2} 364 198 374 Z`}
          fill="url(#playerMageRibbonGrad)"
          fillOpacity="0.62"
        />
        <path
          d={`M 195 380 Q ${(195 + playerTargetX) / 2} 369 ${playerTargetX} ${playerTargetY}`}
          stroke={playerColorLight}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <polygon
          points={`${playerTargetX},${playerTargetY - 6} ${playerTargetX + 6},${playerTargetY} ${playerTargetX},${playerTargetY + 6} ${playerTargetX - 6},${playerTargetY}`}
          fill="#FFFFFF"
          stroke={playerColorPrimary}
          strokeWidth="1.4"
        />
      </svg>

      {/* Target Pulsing Aura Rings (2 animated elements) */}
      <div
        className="animate-buff-aura absolute top-[54px] w-[76px] h-[98px] rounded-[12px] border-[2.5px]"
        style={{
          left: oppTargetLeftPct,
          right: oppTargetRightPct,
          borderColor: oppColorLight,
          boxShadow: `inset 0 0 0 1.5px ${oppColorPrimary}`,
        }}
      />
      <div
        className="animate-buff-aura absolute bottom-[54px] w-[76px] h-[98px] rounded-[12px] border-[2.5px]"
        style={{
          left: playerTargetLeftPct,
          right: playerTargetRightPct,
          borderColor: playerColorLight,
          boxShadow: `inset 0 0 0 1.5px ${playerColorPrimary}`,
        }}
      />

      {/* Floating Buff Plaques Above Targets (2 animated elements) */}
      <div
        className="animate-buff-plaque absolute top-[40px] z-35 rounded-full px-2 py-[2px] bg-[#07070C] border text-[7.5px] font-black tracking-wider text-[#FFFFFF] uppercase whitespace-nowrap"
        style={{
          left: oppTarget === 'WARRIOR' ? '2.5%' : undefined,
          right: oppTarget === 'SENTINEL' ? '2.5%' : undefined,
          borderColor: oppColorLight,
          boxShadow: '1.5px 2px 0 #020204',
        }}
      >
        {clash.opponentMageBuff.plaqueText}
      </div>
      <div
        className="animate-buff-plaque absolute bottom-[148px] z-35 rounded-full px-2 py-[2px] bg-[#07070C] border text-[7.5px] font-black tracking-wider text-[#FFFFFF] uppercase whitespace-nowrap"
        style={{
          left: playerTarget === 'WARRIOR' ? '2.5%' : undefined,
          right: playerTarget === 'SENTINEL' ? '2.5%' : undefined,
          borderColor: playerColorLight,
          boxShadow: '1.5px 2px 0 #020204',
        }}
      >
        {clash.playerMageBuff.plaqueText}
      </div>
    </div>
  );
};

export const ImpactIndicatorOverlay: React.FC<{
  clash: ClashSummary;
  showImpactRing: boolean;
  fadeMathPlaque: boolean;
}> = ({ clash, showImpactRing, fadeMathPlaque }) => {
  const pStrike = clash.playerWarriorVsOppSentinel;
  const oStrike = clash.oppWarriorVsPlayerSentinel;
  const pDmg = pStrike.damageToSentinel;
  const oDmg = oStrike.damageToSentinel;

  return (
    <div
      aria-hidden="true"
      data-testid="clash-impact-fx"
      className="pointer-events-none absolute inset-0 z-35 overflow-hidden"
    >
      {/* Expanding Solid 2D Shockwave Circle from Clash Medallion Center */}
      {showImpactRing && (
        <div className="animate-clash-shockwave-ring absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[128px] h-[128px] flex items-center justify-center">
          <svg viewBox="0 0 128 128" fill="none" className="w-full h-full">
            <circle
              cx="64"
              cy="64"
              r="52"
              stroke={pDmg > 0 || oDmg > 0 ? '#FF4D5A' : '#CBD5E1'}
              strokeWidth="4.5"
            />
            <circle cx="64" cy="64" r="38" stroke="#FFE08A" strokeWidth="2.5" />
          </svg>
        </div>
      )}

      {/* Floating Bold Damage Numbers Rising from Impact (1 animated group) */}
      {showImpactRing && (
        <div className="animate-float-dmg absolute inset-x-0 top-[42%] flex items-center justify-center gap-12">
          <span
            className="rounded-md px-2 py-0.5 bg-[#030305] border text-[15px] font-black tabular-nums leading-none"
            style={{
              borderColor: pDmg > 0 ? '#FF4D5A' : '#94A3B8',
              color: pDmg > 0 ? '#FF4D5A' : '#CBD5E1',
              boxShadow: '2px 2px 0 #000000',
            }}
          >
            -{pDmg}
          </span>
          <span
            className="rounded-md px-2 py-0.5 bg-[#030305] border text-[13px] font-black tabular-nums leading-none"
            style={{
              borderColor: oDmg > 0 ? '#FFB84D' : '#94A3B8',
              color: oDmg > 0 ? '#FF4D5A' : '#CBD5E1',
              boxShadow: '2px 2px 0 #000000',
            }}
          >
            -{oDmg}
          </span>
        </div>
      )}

      {/* Combat Math Plaque Above Medallion (fades cleanly after ~1.2s) */}
      <div
        data-testid="clash-calculation-plaque"
        className="absolute top-[25%] left-1/2 -translate-x-1/2 rounded-full px-2.5 py-[3px] bg-[#07070C] border border-[#FFB84D] text-[8.5px] font-black text-[#FFFFFF] whitespace-nowrap tabular-nums transition-opacity duration-300"
        style={{
          opacity: fadeMathPlaque ? 0 : 1,
          boxShadow: '2px 3px 0 #010102',
        }}
      >
        ATK {pStrike.finalAtk} vs DEF {pStrike.effectiveDef} →{' '}
        <span className={pDmg > 0 ? 'text-[#FF4D5A]' : 'text-[#CBD5E1]'}>
          {pDmg} DMG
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
    <polygon points="88,62 70,56 80,78" fill="#FF5A36" stroke="#FFFFFF" strokeWidth="1" />
    <polygon points="28,96 42,78 46,102" fill="#DC2626" stroke="#FFE08A" strokeWidth="1" />
    <polygon points="72,96 58,80 62,104" fill="#FFFFFF" stroke="#030305" strokeWidth="1" />
    <polygon points="50,8 56,22 44,22" fill="#FFE08A" />
  </svg>
);

export const CrackedEmptySocket: React.FC<{ roleLabel?: string }> = ({ roleLabel }) => (
  <div
    data-testid="cracked-empty-socket"
    className="relative w-[68px] h-[90px]"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 translate-x-[2px] translate-y-[3px] rounded-[10px] bg-[#010102]"
    />
    <div
      className="relative w-full h-full rounded-[10px] flex flex-col items-center justify-between p-1.5 overflow-hidden border-t border-white/25 border-l border-[#64748B]/45 border-r border-[#020203] border-b-2 border-[#010102]"
      style={{
        background: 'linear-gradient(162deg, #101017 0%, #07070C 60%, #030305 100%)',
        boxShadow: 'inset 2px 3px 0 rgba(0,0,0,0.92)',
      }}
    >
      <svg
        viewBox="0 0 60 80"
        fill="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        {/* Jagged Carved Stone Cracks */}
        <path
          d="M14 4L24 22L18 38L31 54L26 76"
          stroke="#020204"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14 4L24 22L18 38L31 54L26 76"
          stroke="#94A3B8"
          strokeOpacity="0.38"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M48 10L36 28L44 42L31 54"
          stroke="#020204"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M48 10L36 28L44 42L31 54"
          stroke="#FF4D5A"
          strokeOpacity="0.35"
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span className="relative z-10 text-[5.5px] font-black tracking-wider text-[#94A3B8] uppercase">
        {roleLabel ?? 'SLOT'}
      </span>

      <div className="relative z-10 rounded px-2 py-[2px] bg-[#040407] border border-[#94A3B8]/55">
        <span className="block text-[7px] font-black tracking-widest text-[#CBD5E1] uppercase leading-none">
          EMPTY
        </span>
      </div>

      <span className="relative z-10 text-[5px] font-bold tracking-wider text-[#64748B] uppercase">
        SHATTERED
      </span>
    </div>
  </div>
);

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

    {/* Thick Metallic Beveled Outer Rim */}
    <circle cx="48" cy="48" r="45" fill={`url(#gateCoinRim-${face})`} stroke="#030305" strokeWidth="2.2" />
    <circle cx="48" cy="48" r="39.5" stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="1.2" />

    {/* 24 Milled Edge Notches Around Circumference */}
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

    {/* Recessed Inner Engraved Obsidian Face + Bottom-Right Violet Bounce */}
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
        {/* HEADS: Embossed Monarch Gate Crest */}
        <polygon points="48,16 73,48 48,80 23,48" fill="#07070C" stroke="#FFE08A" strokeWidth="1.8" />
        <polygon points="48,24 48,48 30,48" fill="#2DD4BF" />
        <polygon points="48,24 66,48 48,48" fill="#FFE08A" />
        <polygon points="30,48 48,48 48,72" fill="#38BDF8" />
        <polygon points="48,48 66,48 48,72" fill="#1D4ED8" />
        <circle cx="48" cy="48" r="5.5" fill="#FFFFFF" stroke="#2DD4BF" strokeWidth="1.6" />
      </>
    ) : (
      <>
        {/* TAILS: Reverse Astral Eye & Twin Crescent Sigil */}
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

    {/* Top-Left Warm Specular Glint */}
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
      {/* Solid Moving Oval Pedestal Shadow positioned cleanly beneath the hovering coin */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-5 z-0 w-[104px] h-[14px] rounded-full bg-[#020106]/90 ${
          phase === 'FLIPPING' ? 'animate-coin-shadow' : ''
        }`}
      />

      {/* Metallic Landing Impact Ring */}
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

      {/* Real Two-Sided 3D CSS Coin Scene (~140px, perspective: 600px) */}
      <div className="coin-scene relative z-10">
        <div className={`w-full h-full ${phase === 'FLIPPING' ? 'animate-coin-arc' : ''}`}>
          <div
            className="coin"
            style={{
              transform: coinTransform,
              transition: phase === 'IDLE' ? 'none' : 'transform 2.2s ease-out',
            }}
          >
            {/* Milled Metallic Edge Thickness Stack */}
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

            {/* HEADS (Front Face) */}
            <div className="coin-face coin-heads" style={{ transform: 'translateZ(2px)' }}>
              <GateRuneCoinSvg face="HEADS" />
            </div>

            {/* TAILS (Back Face) */}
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
  const targetX = targetRole === 'WARRIOR' ? 52 : targetRole === 'SENTINEL' ? 338 : 195;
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
      {/* Solid glowing energy ribbon path from center-docked Partner Offer CTA into target role socket */}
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
      <polygon
        points={`${targetX},${targetY + 10} ${targetX + 7},${targetY - 2} ${targetX},${targetY - 7} ${targetX - 7},${targetY - 2}`}
        fill="#FFFFFF"
        stroke="#2DD4BF"
        strokeWidth="1.5"
      />
    </svg>
  );
};
