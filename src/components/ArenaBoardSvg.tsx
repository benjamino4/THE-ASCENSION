import React from 'react';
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
  laneSpotlightActive?: boolean;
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
    label: 'WARRIOR',
    primary: '#C84B31',
    secondary: '#F5E9D0',
    dark: '#2D100B',
    glow: 'rgba(200, 75, 49, 0.24)',
  },
  MAGE: {
    label: 'MAGE',
    primary: '#D4AF37',
    secondary: '#F5E9D0',
    dark: '#24180B',
    glow: 'rgba(212, 175, 55, 0.26)',
  },
  SENTINEL: {
    label: 'SENTINEL',
    primary: '#4A6FA5',
    secondary: '#F5E9D0',
    dark: '#101C2F',
    glow: 'rgba(74, 111, 165, 0.24)',
  },
};

export const PalaceCoreCrest: React.FC<{
  hp: number;
  maxHp: number;
  side: 'opponent' | 'player';
  shield?: number;
  hitFlash?: boolean;
  healFlash?: boolean;
  testId?: string;
}> = ({ hp, maxHp, shield = 0, hitFlash = false, healFlash = false, testId }) => {
  const clamped = Math.max(0, Math.round(hp));
  const safeMax = Math.max(1, Math.round(maxHp));
  const tier = clamped < 5 ? 'critical' : clamped <= 10 ? 'warn' : 'healthy';

  const dotColor =
    tier === 'critical' ? '#C84B31' : tier === 'warn' ? '#D4AF37' : '#2E8B57';

  return (
    <div
      data-testid={testId}
      className={`or-glass-panel relative inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full select-none transition-transform duration-150 ${
        hitFlash ? 'scale-95' : healFlash ? 'scale-105' : 'scale-100'
      }`}
    >
      <span
        aria-hidden="true"
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: dotColor }}
      />
      <span className="text-[10px] font-bold tabular-nums tracking-tight leading-none whitespace-nowrap text-[#F5E9D0]">
        {clamped}/{safeMax} HP
      </span>
      {shield > 0 && (
        <span className="text-[8.5px] font-bold tabular-nums text-[#93C5FD] leading-none">
          +{shield}
        </span>
      )}
    </div>
  );
};

export const SlotSummonRingSvg: React.FC<{
  side: 'player' | 'opponent';
  role: 'WARRIOR' | 'SENTINEL' | 'MAGE';
  active: boolean;
  shockwaveKey?: number;
  className?: string;
}> = ({ side, role, shockwaveKey = 0, className = '' }) => {
  if (shockwaveKey <= 0) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-2 flex items-center justify-center z-0 ${className}`}
    >
      <span
        key={`sw-${side}-${role}-${shockwaveKey}`}
        className="animate-summon-shockwave absolute w-[88px] h-[88px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(212, 175, 55, 0.32) 0%, transparent 72%)',
          filter: 'blur(6px)',
        }}
      />
    </div>
  );
};

export const TournamentRackWingSvg: React.FC<{
  side: 'opponent' | 'player';
  activeSlots?: ArenaActiveSlotsMap;
  highlighted?: boolean;
  isLiteFx?: boolean;
}> = () => null;

export const RackBayLipsOverlaySvg: React.FC<{
  side: 'opponent' | 'player';
}> = () => null;

export const TacticalRoleBadgeSvg: React.FC<{
  role: RoleSlot;
  muted?: boolean;
}> = () => null;

export const TacticalCardClampOverlaySvg: React.FC<{
  role: RoleSlot;
  highlighted?: boolean;
}> = ({ highlighted = false }) =>
  highlighted ? (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[12px] z-20"
      style={{
        boxShadow: '0 0 20px rgba(212, 175, 55, 0.38)',
      }}
    />
  ) : null;

/**
 * Clean line-free drop target glow (only illuminated when actively placing/dragging a card)
 */
export const TacticalEmptySlotSvg: React.FC<{
  role: RoleSlot;
  highlighted?: boolean;
  isPerfect?: boolean;
  invalid?: boolean;
  torn?: boolean;
  isLiteFx?: boolean;
}> = ({ highlighted = false, isPerfect = false, invalid = false, torn = false }) => {
  if (!highlighted && !torn) {
    return null;
  }

  const glowGradient = invalid
    ? 'radial-gradient(circle at 50% 50%, rgba(200, 75, 49, 0.24) 0%, transparent 74%)'
    : torn
      ? 'radial-gradient(circle at 50% 50%, rgba(200, 75, 49, 0.16) 0%, transparent 72%)'
      : isPerfect
        ? 'radial-gradient(circle at 50% 50%, rgba(212, 175, 55, 0.24) 0%, transparent 74%)'
        : 'radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.22) 0%, transparent 74%)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full rounded-[14px] transition-opacity duration-150"
      style={{
        background: glowGradient,
        filter: 'blur(6px)',
      }}
    />
  );
};

/* -------------------------------------------------------------------------- */
/* OBSIDIAN RELIQUARY ARENA BACKDROP + ARCANE ASTROLABE RITUAL CIRCLE         */
/* -------------------------------------------------------------------------- */

export const ArenaBoard25D: React.FC<ArenaBoardProps> = ({
  shattering,
  laneSpotlightActive = false,
  contentClassName = 'px-0',
  children,
}) => {
  return (
    <div
      data-testid="arena-playmat"
      className={`rpg-contain relative w-full h-full flex flex-col items-center justify-between overflow-hidden ${
        shattering ? 'animate-arena-shatter' : ''
      }`}
      style={{
        backgroundColor: '#07050B',
        backgroundImage:
          'radial-gradient(ellipse 85% 60% at 50% 48%, #07050B 0%, #120B1F 100%)',
      }}
    >
      {/* Clean soft blurred ambient violet & gold vignette glow (zero hard 1px lines or specks) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 54% 48%, rgba(120, 60, 200, 0.18) 0%, transparent 58%), radial-gradient(circle at 54% 28%, rgba(212, 175, 55, 0.06) 0%, transparent 46%), radial-gradient(circle at 54% 72%, rgba(120, 60, 200, 0.12) 0%, transparent 52%)',
        }}
      />

      {/* Subtle gold/violet spotlight ONLY when dragging or selecting a card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: laneSpotlightActive ? 1 : 0,
          backgroundImage:
            'radial-gradient(circle at 54% 66%, rgba(212, 175, 55, 0.14), transparent 52%), radial-gradient(circle at 54% 34%, rgba(120, 60, 200, 0.14), transparent 48%)',
        }}
      />

      <div
        className={`relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-between ${contentClassName}`}
      >
        {children}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* COMPACT DARK-GLASS ROUND PILL MEDALLION                                    */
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

export const CenterClashMedallion: React.FC<CenterClashMedallionProps> = React.memo(
  ({
    secondsLeft,
    countdownActive,
    revealing,
    resolving,
    impactNow,
    phasePillText = '',
    phasePillTone = 'gold',
    secondaryPillText,
    activeStageBadge,
    dockedFooter,
  }) => {
    const toneColors: Record<NonNullable<CenterClashMedallionProps['phasePillTone']>, string> = {
      emerald: '#F5E9D0',
      amber: '#D4AF37',
      cyan: '#F5E9D0',
      gold: '#D4AF37',
      crimson: '#FCA5A5',
    };

    const roundLabel = activeStageBadge || 'ROUND 1';

    return (
      <div className="relative flex flex-col items-center justify-center w-full gap-1 select-none my-1">
        {/* Compact solid dark-glass ROUND pill with 1px gold border */}
        <div
          data-testid="clash-center-emblem"
          className={`or-glass-panel relative z-10 inline-flex items-center justify-center gap-1.5 px-3.5 py-1 rounded-full transition-transform duration-150 ${
            impactNow ? 'scale-105' : revealing || resolving ? 'scale-[1.02]' : 'scale-100'
          }`}
        >
          <span
            className="text-[9.5px] font-extrabold uppercase tracking-[0.08em] leading-none whitespace-nowrap"
            style={{ color: impactNow ? '#F5E9D0' : toneColors[phasePillTone] }}
          >
            {roundLabel}
          </span>
          {countdownActive && (
            <span
              className={`text-[9.5px] font-bold tabular-nums leading-none whitespace-nowrap ${
                secondsLeft <= 6 ? 'text-[#FCA5A5]' : 'text-[#D4AF37]'
              }`}
            >
              · {secondsLeft}s
            </span>
          )}
        </div>

        {(revealing || resolving || secondaryPillText) && (
          <div className="or-glass-panel px-2.5 py-[2px] rounded-full text-[8.5px] font-semibold text-[#F5E9D0] truncate max-w-[270px]">
            {secondaryPillText || phasePillText}
          </div>
        )}

        {dockedFooter && (
          <div className="flex items-center justify-center gap-1.5 flex-wrap">{dockedFooter}</div>
        )}
      </div>
    );
  },
);

/* -------------------------------------------------------------------------- */
/* OBSIDIAN RELIQUARY HUD HELPERS                                             */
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
    ? 'linear-gradient(90deg, #C84B31, #F5E9D0)'
    : side === 'opponent'
      ? 'linear-gradient(90deg, #2E8B57, #D4AF37)'
      : 'linear-gradient(90deg, #8B5CF6, #D4AF37)';

  return (
    <div className="w-full h-[4px] rounded-full bg-white/10 border border-[#D4AF37]/25 overflow-hidden">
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
    className="or-glass-panel inline-flex items-center gap-1 px-2.5 py-1 rounded-full select-none shrink-0"
  >
    <span className="w-1.5 h-1.5 rotate-45 bg-[#D4AF37]" aria-hidden="true" />
    <span className="text-[8.5px] font-bold text-[#F5E9D0] tabular-nums leading-none whitespace-nowrap">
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
  disabled = false,
  testId,
  size = 'dock',
  onClick,
}) => {
  const isAction = size === 'action';

  if (isAction) {
    return (
      <button
        type="button"
        data-testid={testId}
        disabled={disabled}
        onClick={onClick}
        className={`min-h-[40px] px-4 py-2 rounded-full font-extrabold text-[11px] tracking-[0.04em] uppercase whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-95 transition-transform duration-150 select-none shrink-0 ${
          active ? 'or-gold-pill-btn' : 'or-glass-panel text-[#9A8FAE]'
        }`}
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
      className={`or-glass-panel min-h-[26px] px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed active:scale-95 transition-transform duration-150 select-none shrink-0 ${
        active ? 'border-[#D4AF37] text-[#F5E9D0]' : 'text-[#9A8FAE]'
      }`}
    >
      {label}
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/* CLASH OVERLAYS                                                             */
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

  const oppTargetX = oppTarget === 'WARRIOR' ? 88 : 312;
  const oppTargetY = 140;
  const playerTargetX = playerTarget === 'WARRIOR' ? 88 : 312;
  const playerTargetY = 296;

  const oppColorLight = oppKind === 'EMPOWER' ? '#D4AF37' : '#4A6FA5';
  const playerColorLight = playerKind === 'EMPOWER' ? '#D4AF37' : '#A78BFA';

  return (
    <div
      aria-hidden="true"
      data-testid="clash-mage-channel-fx"
      className="pointer-events-none absolute inset-0 z-25 overflow-hidden"
    >
      <div className="animate-mage-darken absolute inset-0 bg-[#07050B]/45" />

      <svg
        viewBox="0 0 390 440"
        fill="none"
        preserveAspectRatio="none"
        className="relative z-10 w-full h-full"
      >
        {hasOppBuff && (
          <path
            d={`M 210 104 Q ${(210 + oppTargetX) / 2} 84 ${oppTargetX} ${oppTargetY}`}
            stroke={oppColorLight}
            strokeOpacity="0.82"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}
        {hasPlayerBuff && (
          <path
            d={`M 210 332 Q ${(210 + playerTargetX) / 2} 352 ${playerTargetX} ${playerTargetY}`}
            stroke={playerColorLight}
            strokeOpacity="0.85"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}
      </svg>

      {hasOppBuff && (
        <div
          data-testid="opp-mage-buff-plaque"
          className="or-glass-panel animate-buff-plaque absolute top-[18%] z-35 rounded-full px-2.5 py-1 text-[8px] font-bold tracking-wider text-[#F5E9D0] uppercase whitespace-nowrap"
          style={{
            left: oppTarget === 'WARRIOR' ? '14%' : undefined,
            right: oppTarget === 'SENTINEL' ? '4%' : undefined,
            borderColor: oppColorLight,
          }}
        >
          {clash.opponentMageBuff.plaqueText}
        </div>
      )}
      {hasPlayerBuff && (
        <div
          data-testid="player-mage-buff-plaque"
          className="or-glass-panel animate-buff-plaque absolute bottom-[24%] z-35 rounded-full px-2.5 py-1 text-[8px] font-bold tracking-wider text-[#F5E9D0] uppercase whitespace-nowrap"
          style={{
            left: playerTarget === 'WARRIOR' ? '14%' : undefined,
            right: playerTarget === 'SENTINEL' ? '4%' : undefined,
            borderColor: playerColorLight,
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
          { x1: 92, y1: 280, x2: 320, y2: 144 },
          { x1: 320, y1: 280, x2: 92, y2: 144 },
        ]
      : pPairing === 'SINGLE_LEFT'
        ? [{ x1: 92, y1: 280, x2: 92, y2: 144 }]
        : pPairing === 'SINGLE_RIGHT'
          ? [{ x1: 320, y1: 280, x2: 320, y2: 144 }]
          : [
              { x1: 92, y1: 280, x2: 92, y2: 144 },
              { x1: 320, y1: 280, x2: 320, y2: 144 },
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
              stroke="#D4AF37"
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
            className="or-glass-panel rounded-full px-3 py-1 text-[14px] font-black tabular-nums leading-none"
            style={{
              borderColor: pDmg > 0 ? 'rgba(200, 75, 49, 0.85)' : 'rgba(212, 175, 55, 0.42)',
              color: pDmg > 0 ? '#FCA5A5' : '#F5E9D0',
            }}
          >
            -{pDmg} DMG
          </span>
          <span
            data-testid="clash-dmg-float-opp"
            className="or-glass-panel rounded-full px-2.5 py-1 text-[12px] font-black tabular-nums leading-none"
            style={{
              borderColor: oDmg > 0 ? 'rgba(212, 175, 55, 0.85)' : 'rgba(212, 175, 55, 0.42)',
              color: oDmg > 0 ? '#D4AF37' : '#F5E9D0',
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
        <div className="or-glass-panel rounded-full px-3 py-1 text-[9.5px] font-bold text-[#F5E9D0] whitespace-nowrap tabular-nums">
          <span className="text-[#D4AF37]">ATK {playerAttack?.finalAtk ?? pStrike.finalAtk}</span>{' '}
          <span className="text-[#9A8FAE]">vs</span>{' '}
          <span className="text-[#93C5FD]">ARM {playerAttack?.effectiveDef ?? pStrike.effectiveDef}</span> →{' '}
          <span className={pDmg > 0 ? 'text-[#FCA5A5]' : 'text-[#F5E9D0]'}>-{pDmg} DMG</span>
        </div>

        {(playerBadges.length > 0 || hasPlayerElementEdge || hasOppElementEdge || hasOverflow) && (
          <div className="flex flex-wrap items-center justify-center gap-1 max-w-[310px]">
            {playerBadges.map((b, idx) => (
              <span
                key={`${b.code}-${idx}`}
                className="or-glass-panel rounded-full px-2 py-[2px] text-[7.5px] font-bold tracking-wide text-[#D4AF37] uppercase whitespace-nowrap"
              >
                {b.label}
              </span>
            ))}
            {hasOverflow && (
              <span className="or-glass-panel rounded-full px-2 py-[2px] border-[#C84B31] text-[7.5px] font-bold tracking-wide text-[#FCA5A5] uppercase whitespace-nowrap">
                BREACH → CORE
              </span>
            )}
            {playerBadges.length === 0 && (hasPlayerElementEdge || hasOppElementEdge) && (
              <span
                data-testid="element-edge-plaque"
                className="or-glass-panel rounded-full px-2.5 py-[2px] border-[#2E8B57] text-[8px] font-bold tracking-wide text-[#86EFAC] uppercase whitespace-nowrap"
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
      <div className="relative w-[94px] h-[132px] flex flex-col items-center justify-center">
        <TacticalEmptySlotSvg role={role} torn isLiteFx={isLiteFx} />
      </div>
    </div>
  );
};

export const RoleClashFxOverlay: React.FC<{ clash: ClashSummary }> = ({ clash }) => (
  <MageBuffChannelOverlay clash={clash} />
);
