import React, { useEffect, useRef, useState } from 'react';
import {
  acceptPartnerOffer,
  assignCardToRole,
  canEndPhase,
  completeAriseExtraction,
  createInitialColiseumState,
  doesCardMatchRole,
  getLeaderRoleBanner,
  getNativeRoleSlot,
  getPlayerSkillMonarchLevel,
  hasSovereignsEchoEquipped,
  isCardAssignedToSlot,
  offerPartnerCard,
  resolveClaimLeadershipClash,
  resolvePreMatchCoinFlip,
  ROLE_SLOTS,
  sendStrategyPing,
  STRATEGY_PINGS,
  swapLeaderAfterTurn2,
  triggerAriseShatter,
  unassignRoleSlot,
  type ArenaCard,
  type ClashSummary,
  type CoinFace,
  type ColiseumDuelState,
  type GraveyardEntry,
  type RoleSlot,
} from '../arenaEngine';
import { simulateDeterministicTurn } from '../gameCore';
import {
  applyColiseumOutcome,
  completeFinalTrial,
  extractAndEquipShadow,
  getRankTierInfo,
  type ArenaMode,
  type PlayerState,
} from '../gameState';
import {
  MISSING_API_BASE_ERROR,
  assignServerBattleSlots,
  createServer2v2Lobby,
  endServerBattlePhase,
  fetchAiMove,
  hasTelegramInitData,
  isAwsBackendConfigured,
  startServerBattle,
  updateServerDeckSlot,
} from '../apiClient';
import {
  ArenaHiddenCardBackSvg,
  ChannelEyeIcon,
  CloseRuneIcon,
  CoreCoinIcon,
  GraveyardSkullIcon,
  GuardShieldIcon,
  HammerSolidIcon,
  HeartSolidIcon,
  LaurelWreathSvg,
  RankCrestShield,
  ShieldSolidIcon,
  SkullSolidIcon,
  StrikeSwordIcon,
  TrophySolidIcon,
  VexBossCrestSvg,
} from '../icons';
import {
  ArenaBoard25D,
  CrackedEmptySocket,
  GateRuneCoin3D,
  HpArcGauge,
  ImpactIndicatorOverlay,
  MageBuffChannelOverlay,
  PartnerTransferRibbonSvg,
  ShatterShardsBurstSvg,
  type ClashSubPhase,
} from './ArenaBoardSvg';
import { RpgCard } from './RpgCard';
import { TornPaperRip } from './TornPaperRip';
import { CardVectorIllustration } from './CardIllustrations';
import {
  SpiritChibiSvg,
  SpiritFloatingBadge,
  type SpiritAnimState,
} from './SpiritFigures';

interface ArenaColiseumProps {
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  mode?: ArenaMode;
  fromScenario?: boolean;
  isFinalTrial?: boolean;
  onClose: () => void;
  onNotice: (msg: string) => void;
}

const PRE_MATCH_SECONDS = 15;
const TURN_TIMER_SECONDS = 40;
const REVEAL_DURATION_MS = 650;
const CLASH_DURATION_MS = 4900;

const ROLE_META: Record<
  RoleSlot,
  {
    title: string;
    hint: string;
    rimAccent: string;
    plaqueBg: string;
    plaqueBorder: string;
    wellGlow: string;
    textColor: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  WARRIOR: {
    title: 'WARRIOR',
    hint: 'STRIKE',
    rimAccent: '#F97316',
    plaqueBg: 'linear-gradient(180deg, rgba(185, 28, 28, 0.92) 0%, rgba(127, 29, 29, 0.96) 100%)',
    plaqueBorder: 'rgba(248, 113, 113, 0.45)',
    wellGlow: 'radial-gradient(circle at 50% 42%, rgba(249, 115, 22, 0.16), rgba(9, 7, 14, 0.88) 78%)',
    textColor: '#FED7AA',
    Icon: StrikeSwordIcon,
  },
  SENTINEL: {
    title: 'SENTINEL',
    hint: 'GUARD',
    rimAccent: '#3B82F6',
    plaqueBg: 'linear-gradient(180deg, rgba(37, 99, 235, 0.92) 0%, rgba(30, 58, 138, 0.96) 100%)',
    plaqueBorder: 'rgba(96, 165, 250, 0.45)',
    wellGlow: 'radial-gradient(circle at 50% 42%, rgba(37, 99, 235, 0.18), rgba(7, 10, 20, 0.88) 78%)',
    textColor: '#DBEAFE',
    Icon: GuardShieldIcon,
  },
  MAGE: {
    title: 'MAGE',
    hint: 'CHANNEL',
    rimAccent: '#8B5CF6',
    plaqueBg: 'linear-gradient(180deg, rgba(124, 58, 237, 0.92) 0%, rgba(76, 29, 149, 0.96) 100%)',
    plaqueBorder: 'rgba(167, 139, 250, 0.45)',
    wellGlow: 'radial-gradient(circle at 50% 42%, rgba(124, 58, 237, 0.18), rgba(10, 7, 18, 0.88) 78%)',
    textColor: '#EDE9FE',
    Icon: ChannelEyeIcon,
  },
};

const CarvedEmptySocketWell: React.FC<{
  role: RoleSlot;
  highlighted: boolean;
}> = ({ role, highlighted }) => {
  const meta = ROLE_META[role];
  const Icon = meta.Icon;

  return (
    <div
      className="relative w-[96px] h-[74px] rounded-[12px] flex flex-col items-center justify-between py-1.5 px-1.5 overflow-hidden transition-transform"
      style={{
        background: highlighted
          ? meta.wellGlow
          : 'linear-gradient(168deg, rgba(16, 15, 24, 0.56) 0%, rgba(7, 7, 13, 0.78) 100%)',
        border: highlighted
          ? `1px solid ${meta.rimAccent}`
          : '1px solid rgba(255, 255, 255, 0.09)',
        boxShadow:
          'inset 0 2px 6px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
      }}
    >
      <svg
        viewBox="0 0 88 66"
        fill="none"
        className="pointer-events-none absolute inset-[3px] w-[calc(100%-6px)] h-[calc(100%-6px)]"
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="86"
          height="64"
          rx="9"
          fill="#040409"
          fillOpacity="0.45"
          stroke={highlighted ? meta.rimAccent : '#FFFFFF'}
          strokeOpacity={highlighted ? '0.45' : '0.07'}
          strokeWidth="1"
        />
      </svg>

      <div className="relative z-10 flex items-center gap-1.5 pt-0.5">
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center bg-[#06060C]/85 border border-white/10"
          style={{
            boxShadow: 'inset 0 1.5px 3px rgba(0, 0, 0, 0.85)',
          }}
        >
          <Icon className="w-3.5 h-3.5 opacity-85" />
        </div>
        {highlighted && (
          <span className="text-[6px] font-black tracking-wider uppercase text-[#FFFFFF] leading-none">
            TAP PLACE
          </span>
        )}
      </div>

      <div
        className="relative z-10 rounded-full px-2 py-[2px] border text-center"
        style={{
          background: meta.plaqueBg,
          borderColor: meta.plaqueBorder,
        }}
      >
        <span className="block text-[5.8px] font-black tracking-wider text-[#FFFFFF] uppercase leading-none">
          {meta.title}
        </span>
      </div>
    </div>
  );
};

interface SocketClashVisualProps {
  outerClass?: string;
  outerStyle?: React.CSSProperties;
  innerClass?: string;
  lungeAfterimage?: boolean;
  lungeAfterimageOffset?: string;
  hitFlashCrimson?: boolean;
  damageDelta?: number;
  shatteringNow?: boolean;
  showCrackedEmpty?: boolean;
  spiritAnim?: SpiritAnimState;
  buffKind?: 'EMPOWER' | 'SHIELD' | null;
  buffLabel?: string | null;
}

const SpiritSocketDisplay: React.FC<{
  side: 'PLAYER' | 'OPPONENT';
  role: RoleSlot;
  card: ArenaCard;
  clashFx?: SocketClashVisualProps;
  subLabel?: string;
}> = ({ side, role, card, clashFx, subLabel }) => {
  const animState: SpiritAnimState =
    clashFx?.spiritAnim ??
    (clashFx?.shatteringNow
      ? 'shatter'
      : clashFx?.hitFlashCrimson
        ? 'hit'
        : 'idle');

  const idleMotionClass =
    animState === 'idle'
      ? role === 'MAGE'
        ? 'animate-spirit-float'
        : 'animate-spirit-idle'
      : '';

  return (
    <div
      className={`relative flex flex-col items-center ${clashFx?.outerClass ?? ''}`}
      style={clashFx?.outerStyle}
    >
      {/* Floating Compact Card Badge Cleanly Above Spirit */}
      <div className="-mb-1.5 z-20">
        <SpiritFloatingBadge
          name={card.name}
          role={role}
          atk={card.atk}
          def={card.def}
          currentHp={card.currentHp}
          maxHp={card.maxHp}
          defeated={card.defeated}
          hitNow={Boolean(clashFx?.hitFlashCrimson)}
          damageDelta={clashFx?.damageDelta ?? 0}
          buffLabel={clashFx?.buffLabel ?? null}
          statusTags={card.statusTags}
          compact
        />
      </div>

      {/* Static Low-Opacity Afterimage Trail Behind Lunging Spirit */}
      {clashFx?.lungeAfterimage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 opacity-25"
          style={{
            transform: clashFx.lungeAfterimageOffset ?? 'translate3d(-14px, 16px, 0) scale(0.95)',
          }}
        >
          <SpiritChibiSvg
            name={card.artSourceName ?? card.name}
            rarity={card.rarity}
            special={card.special}
            role={role}
            side={side}
            animState="lunge"
            className="w-[64px] h-[60px]"
          />
        </div>
      )}

      {/* Active Spirit Squad Chibi Figure */}
      <div className={`relative ${clashFx?.innerClass ?? ''} ${idleMotionClass}`}>
        <SpiritChibiSvg
          name={card.artSourceName ?? card.name}
          rarity={card.rarity}
          special={card.special}
          role={role}
          side={side}
          animState={animState}
          buffKind={clashFx?.buffKind ?? null}
          className="w-[66px] h-[62px]"
        />

        {clashFx?.shatteringNow && (
          <div className="pointer-events-none absolute -inset-3 z-30 flex flex-col items-center justify-center">
            <ShatterShardsBurstSvg className="w-[82px] h-[88px]" />
            <span className="rounded-full px-1.5 py-[1px] bg-[#030305] border border-[#FF4D5A] text-[5.8px] font-black tracking-wider text-[#FECACA] uppercase">
              GRAVEYARD
            </span>
          </div>
        )}
      </div>

      {subLabel && (
        <span className="-mt-1 rounded-full px-1.5 py-[0.5px] bg-[#051B1E]/95 border border-[#2DD4BF]/70 text-[5.2px] font-black tracking-wider text-[#CCFBF1] uppercase leading-none">
          {subLabel}
        </span>
      )}
    </div>
  );
};

const PlayerRoleSocket: React.FC<{
  role: RoleSlot;
  card: ArenaCard | null;
  lockedSurvivor: boolean;
  canReplaceSurvivor: boolean;
  phase: ColiseumDuelState['phase'];
  highlighted: boolean;
  flipReady: boolean;
  resolvedCard?: ArenaCard;
  clashFx?: SocketClashVisualProps;
  onTap: () => void;
}> = ({
  role,
  card,
  lockedSurvivor,
  canReplaceSurvivor,
  phase,
  highlighted,
  flipReady,
  resolvedCard,
  clashFx,
  onTap,
}) => {
  const meta = ROLE_META[role];

  if ((phase === 'REVEAL' || phase === 'CLASH_RESOLVE') && resolvedCard) {
    if (clashFx?.showCrackedEmpty) {
      return (
        <div
          data-testid={`player-slot-${role}`}
          className="relative flex flex-col items-center"
        >
          <CrackedEmptySocket roleLabel={role} />
        </div>
      );
    }

    const revealed = phase === 'CLASH_RESOLVE' || flipReady || lockedSurvivor;

    return (
      <div
        data-testid={`player-slot-${role}`}
        className="relative flex flex-col items-center"
      >
        {revealed ? (
          <SpiritSocketDisplay
            side="PLAYER"
            role={role}
            card={resolvedCard}
            clashFx={clashFx}
          />
        ) : (
          <div className="flex flex-col items-center">
            <ArenaHiddenCardBackSvg side="player" className="w-[54px] h-[72px]" />
          </div>
        )}
      </div>
    );
  }

  if (lockedSurvivor && card) {
    return (
      <button
        type="button"
        data-testid={`player-slot-${role}`}
        onClick={onTap}
        aria-label={`${role} survivor ${card.name} with ${card.currentHp} HP${canReplaceSurvivor ? '. Tap with fresh card to replace.' : ' locked on board.'}`}
        className={`relative flex flex-col items-center cursor-pointer transition-transform ${
          highlighted ? 'scale-[1.06]' : ''
        }`}
      >
        <SpiritSocketDisplay
          side="PLAYER"
          role={role}
          card={card}
          subLabel={highlighted && canReplaceSurvivor ? 'TAP REPLACE' : undefined}
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      data-testid={`player-slot-${role}`}
      onClick={onTap}
      disabled={phase !== 'PLANNING'}
      aria-label={
        card
          ? `${role} socket assigned ${card.name} face-down. Tap to return before End Phase.`
          : `${role} socket empty. Tap to assign selected card.`
      }
      className={`relative flex flex-col items-center cursor-pointer transition-transform active:scale-95 ${
        highlighted ? 'scale-[1.06]' : ''
      }`}
    >
      {card ? (
        <div className="flex flex-col items-center">
          <ArenaHiddenCardBackSvg side="player" className="w-[54px] h-[70px]" />
          <span
            className="mt-0.5 rounded-full px-2 py-[1.5px] bg-[#07070D]/90 border text-[5.8px] font-black tracking-wider text-[#FFFFFF] uppercase max-w-[92px] truncate leading-none"
            style={{ borderColor: meta.plaqueBorder }}
          >
            {card.resonanceBonus ? '+1 ' : ''}
            {role.slice(0, 3)} · {card.name.split(',')[0]}
          </span>
        </div>
      ) : (
        <CarvedEmptySocketWell role={role} highlighted={highlighted} />
      )}
    </button>
  );
};

const OpponentRoleSocket: React.FC<{
  role: RoleSlot;
  phase: ColiseumDuelState['phase'];
  lockedSurvivorCard: ArenaCard | null;
  lockedSurvivor: boolean;
  flipReady: boolean;
  revealedCard?: ArenaCard;
  clashFx?: SocketClashVisualProps;
}> = ({ role, phase, lockedSurvivorCard, lockedSurvivor, flipReady, revealedCard, clashFx }) => {
  const meta = ROLE_META[role];
  const isRevealOrClash = (phase === 'REVEAL' || phase === 'CLASH_RESOLVE') && revealedCard;

  if (isRevealOrClash) {
    if (clashFx?.showCrackedEmpty) {
      return (
        <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
          <CrackedEmptySocket roleLabel={role} />
        </div>
      );
    }

    const revealed = phase === 'CLASH_RESOLVE' || flipReady || lockedSurvivor;

    return (
      <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
        {revealed ? (
          <SpiritSocketDisplay
            side="OPPONENT"
            role={role}
            card={revealedCard}
            clashFx={clashFx}
          />
        ) : (
          <div className="flex flex-col items-center">
            <ArenaHiddenCardBackSvg side="opponent" className="w-[54px] h-[72px]" />
          </div>
        )}
      </div>
    );
  }

  if (lockedSurvivor && lockedSurvivorCard) {
    return (
      <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
        <SpiritSocketDisplay side="OPPONENT" role={role} card={lockedSurvivorCard} />
      </div>
    );
  }

  return (
    <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
      <div className="flex flex-col items-center">
        <ArenaHiddenCardBackSvg side="opponent" className="w-[54px] h-[70px]" />
        <span
          className="mt-0.5 rounded-full px-2 py-[1.5px] border text-[5.8px] font-black tracking-wider text-[#FFFFFF] uppercase leading-none"
          style={{ background: meta.plaqueBg, borderColor: meta.plaqueBorder }}
        >
          {role}
        </span>
      </div>
    </div>
  );
};

const TimerRingBadge: React.FC<{
  secondsLeft: number;
  maxSeconds: number;
  active: boolean;
  tone: 'amber' | 'cyan';
  children: React.ReactNode;
}> = ({ secondsLeft, maxSeconds, active, tone, children }) => {
  const pct = active ? Math.max(0, Math.min(1, secondsLeft / maxSeconds)) : 0;
  const rightDeg = pct > 0.5 ? (pct - 0.5) * 360 : 0;
  const leftDeg = pct >= 0.5 ? 180 : pct * 360;
  const ringColor = secondsLeft <= 8 ? '#FF4D5A' : tone === 'amber' ? '#FFB84D' : '#2DD4BF';

  return (
    <div className="relative w-8 h-8 flex items-center justify-center shrink-0 rounded-full bg-[#030305]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full border border-white/15"
      />
      {active && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ clipPath: 'inset(0 0 0 50%)' }}
          >
            <div
              className="w-full h-full transition-transform duration-500 linear"
              style={{ transform: `rotate(${rightDeg}deg)` }}
            >
              <div
                className="w-1/2 h-full rounded-l-full border-2 border-r-0"
                style={{ borderColor: ringColor }}
              />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ clipPath: 'inset(0 50% 0 0)' }}
          >
            <div
              className="w-full h-full transition-transform duration-500 linear"
              style={{ transform: `rotate(${leftDeg}deg)` }}
            >
              <div
                className="ml-[50%] w-1/2 h-full rounded-r-full border-2 border-l-0"
                style={{ borderColor: ringColor }}
              />
            </div>
          </div>
        </>
      )}
      {children}
    </div>
  );
};

function isRoleDrainActiveOrPast(role: RoleSlot, sub: ClashSubPhase): boolean {
  if (role === 'SENTINEL') {
    return (
      sub === 'DRAIN_SENTINEL' ||
      sub === 'DRAIN_WARRIOR' ||
      sub === 'DRAIN_MAGE' ||
      sub === 'DRAIN_CORE' ||
      sub === 'RECOIL'
    );
  }
  if (role === 'WARRIOR') {
    return (
      sub === 'DRAIN_WARRIOR' ||
      sub === 'DRAIN_MAGE' ||
      sub === 'DRAIN_CORE' ||
      sub === 'RECOIL'
    );
  }
  return sub === 'DRAIN_MAGE' || sub === 'DRAIN_CORE' || sub === 'RECOIL';
}

function isRolePastDrain(role: RoleSlot, sub: ClashSubPhase): boolean {
  if (role === 'SENTINEL') {
    return sub === 'DRAIN_WARRIOR' || sub === 'DRAIN_MAGE' || sub === 'DRAIN_CORE' || sub === 'RECOIL';
  }
  if (role === 'WARRIOR') {
    return sub === 'DRAIN_MAGE' || sub === 'DRAIN_CORE' || sub === 'RECOIL';
  }
  return sub === 'DRAIN_CORE' || sub === 'RECOIL';
}

function buildSocketClashVisuals(
  side: 'PLAYER' | 'OPPONENT',
  role: RoleSlot,
  clash: ClashSummary,
  sub: ClashSubPhase,
  lungePulse: boolean,
): SocketClashVisualProps {
  const preCard =
    side === 'PLAYER' ? clash.prePlayerFormation[role] : clash.preOpponentFormation[role];
  const postCard =
    side === 'PLAYER' ? clash.playerFormation[role] : clash.opponentFormation[role];
  const dmgDelta = Math.max(0, preCard.currentHp - postCard.currentHp);
  const damaged = dmgDelta > 0;
  const defeated = Boolean(postCard.defeated);

  const isDrainingThisRole =
    (role === 'SENTINEL' && sub === 'DRAIN_SENTINEL') ||
    (role === 'WARRIOR' && sub === 'DRAIN_WARRIOR') ||
    (role === 'MAGE' && sub === 'DRAIN_MAGE');

  const pastDrain = isRolePastDrain(role, sub);

  if (pastDrain && defeated) {
    return { showCrackedEmpty: true };
  }

  let outerClass = '';
  let outerStyle: React.CSSProperties | undefined;

  if (role === 'MAGE') {
    if (sub === 'MAGE_CHANNEL') {
      outerStyle = {
        transform: 'translate3d(0, -8px, 0) scale(1.08)',
        transition: 'transform 260ms ease-out',
        zIndex: 28,
      };
    } else {
      outerStyle = {
        transform: 'translate3d(0, 0, 0) scale(1)',
        transition: 'transform 240ms ease-out',
      };
    }
  } else {
    const lunged =
      sub === 'LUNGE' ||
      sub === 'IMPACT' ||
      sub === 'DRAIN_SENTINEL' ||
      sub === 'DRAIN_WARRIOR' ||
      sub === 'DRAIN_MAGE' ||
      sub === 'DRAIN_CORE';

    if (lunged) {
      const dx = role === 'WARRIOR' ? 42 : -42;
      const dy = side === 'OPPONENT' ? 44 : -44;
      const sc = lungePulse ? 1.12 : 1.06;
      outerStyle = {
        transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sc})`,
        transition: 'transform 280ms ease-out',
        zIndex: 28,
      };
    } else if (sub === 'RECOIL') {
      outerStyle = { transition: 'none', zIndex: 24 };
      if (side === 'OPPONENT' && role === 'WARRIOR') outerClass = 'animate-recoil-opp-war';
      else if (side === 'OPPONENT' && role === 'SENTINEL') outerClass = 'animate-recoil-opp-sen';
      else if (side === 'PLAYER' && role === 'WARRIOR') outerClass = 'animate-recoil-player-war';
      else outerClass = 'animate-recoil-player-sen';
    }
  }

  const innerClass = isDrainingThisRole
    ? defeated
      ? 'animate-grave-fade'
      : damaged
        ? 'animate-card-hit-shake'
        : ''
    : '';

  const lungeAfterimage =
    (role === 'WARRIOR' || role === 'SENTINEL') && sub === 'LUNGE';
  const lungeAfterimageOffset =
    side === 'OPPONENT'
      ? role === 'WARRIOR'
        ? 'translate3d(-16px, -18px, 0) scale(0.95)'
        : 'translate3d(16px, -18px, 0) scale(0.95)'
      : role === 'WARRIOR'
        ? 'translate3d(-16px, 18px, 0) scale(0.95)'
        : 'translate3d(16px, 18px, 0) scale(0.95)';

  const mageBuff = side === 'PLAYER' ? clash.playerMageBuff : clash.opponentMageBuff;
  const receivesMageBuff = sub === 'MAGE_CHANNEL' && mageBuff.targetRole === role;

  const spiritAnim: SpiritAnimState =
    isDrainingThisRole && defeated
      ? 'shatter'
      : isDrainingThisRole && damaged
        ? 'hit'
        : role === 'MAGE' && sub === 'MAGE_CHANNEL'
          ? 'cast'
          : role === 'WARRIOR' && (sub === 'LUNGE' || sub === 'IMPACT')
            ? 'lunge'
            : role === 'SENTINEL' && (sub === 'LUNGE' || sub === 'IMPACT' || receivesMageBuff)
              ? 'guard'
              : 'idle';

  return {
    outerClass,
    outerStyle,
    innerClass,
    lungeAfterimage,
    lungeAfterimageOffset,
    hitFlashCrimson: isDrainingThisRole && damaged,
    damageDelta: isDrainingThisRole && damaged ? dmgDelta : 0,
    shatteringNow: isDrainingThisRole && defeated,
    showCrackedEmpty: false,
    spiritAnim,
    buffKind: receivesMageBuff ? mageBuff.buffKind : null,
    buffLabel: receivesMageBuff ? mageBuff.plaqueText : null,
  };
}

const GraveyardOverlay: React.FC<{
  title: string;
  entries: GraveyardEntry[];
  onClose: () => void;
}> = ({ title, entries, onClose }) => {
  return (
    <div
      data-testid="graveyard-overlay"
      className="absolute inset-0 z-50 bg-[#060410] flex flex-col p-3.5 animate-window-enter"
    >
      <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <GraveyardSkullIcon className="w-5 h-5" />
          <div>
            <h2 className="rpg-engraved-title text-sm font-black tracking-wider text-[#F8FAFC] uppercase">
              {title}
            </h2>
            <p className="text-[10px] font-bold text-[#94A3B8]">
              {entries.length} shattered vessel{entries.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Graveyard"
          className="w-8 h-8 rounded-lg bg-[#160B2E] border border-white/15 flex items-center justify-center text-[#CBD5E1] hover:text-white cursor-pointer"
        >
          <CloseRuneIcon className="w-4 h-4" />
        </button>
      </div>

      <div
        data-scrollable="true"
        className="flex-1 min-h-0 overflow-y-auto pt-2.5 flex flex-col gap-2"
      >
        {entries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <GraveyardSkullIcon className="w-10 h-10 opacity-45 mb-2" />
            <p className="text-xs font-extrabold text-[#CBD5E1]">No cards lost yet.</p>
            <p className="mt-1 text-[10.5px] text-[#94A3B8]">
              Cards reduced to 0 HP shatter into the Graveyard.
            </p>
          </div>
        ) : (
          entries.map((entry, idx) => {
            const roleRim =
              entry.role === 'WARRIOR'
                ? '#F97316'
                : entry.role === 'SENTINEL'
                  ? '#38BDF8'
                  : '#A855F7';
            return (
              <div
                key={`${entry.card.id}-${idx}`}
                className="rounded-xl bg-[#0F091F] border border-[#EF4444]/40 p-2 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Mini Card Artwork Thumbnail With Class Rim */}
                  <div
                    className="relative w-12 h-14 rounded-lg overflow-hidden shrink-0 border-2 bg-[#06040D]"
                    style={{ borderColor: roleRim }}
                  >
                    <CardVectorIllustration
                      name={entry.card.artSourceName ?? entry.card.name}
                      special={entry.card.special}
                      rarity={entry.card.rarity}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-0 inset-x-0 bg-[#040308]/90 text-center text-[6.5px] font-black text-[#FDE68A] uppercase leading-tight py-[1px]">
                      T{entry.turnLost} · {entry.role.slice(0, 3)}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#F8FAFC] truncate">
                      {entry.card.name}
                    </p>
                    <p className="text-[9.5px] font-bold text-[#93C5FD] tabular-nums">
                      ATK {entry.card.atk} · DEF {entry.card.def} · {entry.card.special}
                    </p>
                    <p className="mt-0.5 text-[9.5px] font-semibold text-[#FCA5A5] truncate">
                      {entry.causeOfDeath}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded px-1.5 py-0.5 bg-[#450A0A] border border-[#EF4444]/60 text-[8px] font-black text-[#FECACA] uppercase">
                  0 HP
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const ArenaColiseum: React.FC<ArenaColiseumProps> = ({
  player,
  setPlayer,
  mode = '1v1',
  fromScenario = false,
  isFinalTrial = false,
  onClose,
  onNotice,
}) => {
  const shadowMonarchLevel = getPlayerSkillMonarchLevel(player);
  const sovereignsEchoEquipped = hasSovereignsEchoEquipped(player);
  const [duel, setDuel] = useState<ColiseumDuelState>(() =>
    createInitialColiseumState(player.deck, {
      shadowMonarchLevel,
      mode,
      playerName: player.username,
      playerRank: player.rank,
      playerWinStreak: player.streak,
      isFinalTrial,
    }),
  );
  const [initializingBattle, setInitializingBattle] = useState<boolean>(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    mode === '2v2' ? PRE_MATCH_SECONDS : TURN_TIMER_SECONDS,
  );
  const [flipReady, setFlipReady] = useState<boolean>(false);
  const [clashSubPhase, setClashSubPhase] = useState<ClashSubPhase>('MAGE_CHANNEL');
  const [lungePulse, setLungePulse] = useState<boolean>(false);
  const [fadeMathPlaque, setFadeMathPlaque] = useState<boolean>(false);
  const [coinPhase, setCoinPhase] = useState<'IDLE' | 'FLIPPING' | 'LANDED'>('IDLE');
  const [coinTargetFace, setCoinTargetFace] = useState<CoinFace>('HEADS');
  const [coinCall, setCoinCall] = useState<CoinFace | null>(null);
  const [coinResultLeaderSide, setCoinResultLeaderSide] = useState<'PLAYER' | 'PARTNER'>('PLAYER');
  const [coinLandedText, setCoinLandedText] = useState<string | null>(null);
  const [graveyardModalSide, setGraveyardModalSide] = useState<'PLAYER' | 'OPPONENT' | null>(null);
  const [activeHandTab, setActiveHandTab] = useState<'PLAYER' | 'PARTNER'>('PLAYER');
  const [selectedFlexCardId, setSelectedFlexCardId] = useState<string | null>(null);
  const [planningSubPhase, setPlanningSubPhase] = useState<'CLASH' | 'FLEX'>('CLASH');
  const [coreHealFlash, setCoreHealFlash] = useState<boolean>(false);
  const [playerGraveBounce, setPlayerGraveBounce] = useState<boolean>(false);
  const [oppGraveBounce, setOppGraveBounce] = useState<boolean>(false);
  const prevGraveCountRef = useRef({ player: 0, opponent: 0 });
  const outcomeAppliedRef = useRef(false);
  const coinTimersRef = useRef<number[]>([]);
  const pendingCoinDuelRef = useRef<ColiseumDuelState | null>(null);
  const duelRef = useRef(duel);
  duelRef.current = duel;

  const serverSessionRef = useRef<{
    battleId: string;
    seed: string;
    nonce: string;
    lobbyId?: string;
  } | null>(null);
  const pendingTurnRef = useRef<{
    clashedDuel: ColiseumDuelState;
    nextDuel: ColiseumDuelState;
    serverPlayer: PlayerState;
    rewardsBlocked: boolean;
  } | null>(null);
  const battleEpochRef = useRef(0);
  const battleReadyPromiseRef = useRef<Promise<void>>(Promise.resolve());
  const assignQueueRef = useRef<Promise<void>>(Promise.resolve());
  const submittingPhaseRef = useRef(false);

  const is2v2 = duel.mode === '2v2';
  const coinFlipping = coinPhase !== 'IDLE';

  const startServerSession = (epoch: number) => {
    setInitializingBattle(true);
    serverSessionRef.current = null;
    pendingTurnRef.current = null;
    submittingPhaseRef.current = false;
    assignQueueRef.current = Promise.resolve();

    const readyPromise = (async () => {
      try {
        if (!isAwsBackendConfigured()) {
          if (battleEpochRef.current === epoch) {
            onNotice(MISSING_API_BASE_ERROR);
          }
          return;
        }
        if (!hasTelegramInitData()) {
          void fetchAiMove({
            rank: player.rank,
            duelState: duelRef.current,
            mode,
          }).catch(() => {});
          if (battleEpochRef.current === epoch) {
            onNotice('Preview Arena outside Telegram — open via Telegram for live AWS battles.');
          }
          return;
        }

        const res =
          mode === '2v2'
            ? await createServer2v2Lobby({ fromScenario })
            : await startServerBattle({ mode: '1v1', fromScenario, isFinalTrial });

        if (battleEpochRef.current !== epoch) return;
        serverSessionRef.current = {
          battleId: res.battleId,
          seed: res.seed,
          nonce: res.nonce,
          lobbyId: res.lobbyId,
        };
        setDuel(res.duel);
      } catch (err) {
        if (battleEpochRef.current === epoch) {
          onNotice(
            !hasTelegramInitData()
              ? 'Preview Arena outside Telegram — running local duel simulation.'
              : err instanceof Error
                ? err.message
                : 'Unable to start server battle.',
          );
        }
      } finally {
        if (battleEpochRef.current === epoch) {
          setInitializingBattle(false);
        }
      }
    })();

    battleReadyPromiseRef.current = readyPromise;
  };

  useEffect(() => {
    const epoch = battleEpochRef.current + 1;
    battleEpochRef.current = epoch;
    startServerSession(epoch);
    return () => {
      battleEpochRef.current += 1;
    };
  }, [mode, fromScenario, isFinalTrial]);

  const clearCoinTimers = () => {
    coinTimersRef.current.forEach((id) => window.clearTimeout(id));
    coinTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearCoinTimers();
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (graveyardModalSide) setGraveyardModalSide(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, graveyardModalSide]);

  const enqueueSlotsSync = (slots: Partial<Record<RoleSlot, string | null>>) => {
    assignQueueRef.current = assignQueueRef.current
      .then(async () => {
        await battleReadyPromiseRef.current;
        const session = serverSessionRef.current;
        if (!session || duelRef.current.phase !== 'PLANNING') return;
        await assignServerBattleSlots({
          battleId: session.battleId,
          slots,
        });
      })
      .catch(() => {});
  };

  const resolvePreMatchWithServer = async (
    method: 'COIN_FLIP' | 'AUTO_CHOOSE' | 'CLAIM_CLASH',
    call?: CoinFace,
  ) => {
    await battleReadyPromiseRef.current;
    const session = serverSessionRef.current;
    const cur = duelRef.current;
    const nextDuel =
      method === 'CLAIM_CLASH'
        ? resolveClaimLeadershipClash(cur)
        : resolvePreMatchCoinFlip(cur, {
            call: call ?? 'HEADS',
            autoChoose: method === 'AUTO_CHOOSE',
          });
    return {
      battleId: session?.battleId ?? 'preview-local',
      leaderDecision: nextDuel.leaderDecision,
      duel: nextDuel,
    };
  };

  const submitEndPhaseToServer = async (timeoutAutoAssign: boolean) => {
    if (submittingPhaseRef.current) return;
    submittingPhaseRef.current = true;
    const epoch = battleEpochRef.current;
    try {
      await battleReadyPromiseRef.current;
      await assignQueueRef.current.catch(() => {});
      if (battleEpochRef.current !== epoch) return;

      const cur = duelRef.current;
      const session = serverSessionRef.current;
      if (cur.phase !== 'PLANNING') return;

      const slotsPayload: Partial<Record<RoleSlot, string | null>> = {
        WARRIOR: cur.playerSlots.WARRIOR?.id ?? null,
        SENTINEL: cur.playerSlots.SENTINEL?.id ?? null,
        MAGE: cur.playerSlots.MAGE?.id ?? null,
      };

      let clashedDuel: ColiseumDuelState;
      let nextDuel: ColiseumDuelState;
      let serverPlayer: PlayerState = player;
      let rewardsBlocked = false;

      if (session) {
        const res = await endServerBattlePhase({
          battleId: session.battleId,
          turn: cur.turn,
          slots: slotsPayload,
          playerHp: cur.playerHp,
          opponentHp: cur.opponentHp,
          seed: session.seed,
          nonce: session.nonce,
          timeoutAutoAssign,
        });
        if (battleEpochRef.current !== epoch) return;
        clashedDuel = res.clashedDuel;
        nextDuel = res.nextDuel;
        serverPlayer = res.player;
        rewardsBlocked = Boolean(res.rewardsBlocked);
      } else {
        const sim = simulateDeterministicTurn(cur, {
          seed: `preview-${cur.turn}`,
          nonce: `local-${cur.mode}`,
          slots: slotsPayload,
          allowAutoFill: timeoutAutoAssign || (cur.mode === '2v2' && cur.leaderSide === 'PARTNER'),
          shadowMonarchLevel,
          sovereignsEchoEquipped,
        });
        if (sim.error) {
          throw new Error(sim.error);
        }
        clashedDuel = sim.clashedState;
        nextDuel = sim.finalState;

        if (nextDuel.phase === 'DUEL_END') {
          const won = nextDuel.winner === 'PLAYER';
          const isDraw = nextDuel.winner === 'DRAW';
          if (isFinalTrial) {
            serverPlayer = completeFinalTrial(player, won);
          } else {
            const totalCores = won ? nextDuel.coresReward + nextDuel.mvpBonusCores : 0;
            serverPlayer = applyColiseumOutcome(player, {
              won,
              isDraw,
              coresDelta: totalCores,
              rpDelta: nextDuel.rpReward,
              mode: nextDuel.mode,
              fromScenario,
            });
            if (won && nextDuel.extractedShadow) {
              serverPlayer = extractAndEquipShadow(serverPlayer, nextDuel.extractedShadow);
            }
          }
        }
      }

      pendingTurnRef.current = {
        clashedDuel,
        nextDuel,
        serverPlayer,
        rewardsBlocked,
      };

      const revealedPlayerForm = clashedDuel.lastClash?.playerFormation ?? null;
      const revealedOppForm = clashedDuel.lastClash?.opponentFormation ?? null;
      const deployedIds = new Set(
        revealedPlayerForm ? ROLE_SLOTS.map((r) => revealedPlayerForm[r].id) : [],
      );

      setDuel((prev) => ({
        ...prev,
        phase: 'REVEAL',
        playerHand: prev.playerHand.filter((c) => !deployedIds.has(c.id)),
        partnerHand: prev.partnerHand.filter((c) => !deployedIds.has(c.id)),
        pendingPlayerFormation: revealedPlayerForm,
        pendingOpponentFormation: revealedOppForm,
        combatLog: [
          'Both commanders lock formations — REVEALING...',
          'WARRIOR · SENTINEL · MAGE prepare simultaneous clash!',
        ],
      }));
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to lock clash phase.');
    } finally {
      submittingPhaseRef.current = false;
    }
  };

  // 15s Pre-Match Countdown (2v2) & 40s Planning Countdown (1v1 & 2v2)
  useEffect(() => {
    if ((duel.phase !== 'PRE_MATCH' && duel.phase !== 'PLANNING') || initializingBattle) return;
    if (duel.phase === 'PRE_MATCH' && coinPhase !== 'IDLE') return;
    const limit = duel.phase === 'PRE_MATCH' ? PRE_MATCH_SECONDS : TURN_TIMER_SECONDS;
    setSecondsLeft(limit);

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          const curPhase = duelRef.current.phase;
          if (curPhase === 'PRE_MATCH') {
            void resolvePreMatchWithServer('AUTO_CHOOSE')
              .then((res) => setDuel(res.duel))
              .catch(() => {});
          } else if (curPhase === 'PLANNING') {
            void submitEndPhaseToServer(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [duel.phase, duel.turn, initializingBattle, coinPhase]);

  // Stage A: Simultaneous 3D flip upon entering REVEAL
  useEffect(() => {
    if (duel.phase !== 'REVEAL') {
      setFlipReady(false);
      return;
    }
    setFlipReady(false);
    const raf = window.setTimeout(() => setFlipReady(true), 24);
    const resolveTimer = window.setTimeout(() => {
      const pending = pendingTurnRef.current;
      if (pending) {
        setDuel(pending.clashedDuel);
      }
    }, REVEAL_DURATION_MS);
    return () => {
      window.clearTimeout(raf);
      window.clearTimeout(resolveTimer);
    };
  }, [duel.phase]);

  // 5-Stage Pure-2D Visual Clash Choreography
  useEffect(() => {
    if (duel.phase !== 'CLASH_RESOLVE') {
      setClashSubPhase('MAGE_CHANNEL');
      setLungePulse(false);
      setFadeMathPlaque(false);
      return;
    }

    setClashSubPhase('MAGE_CHANNEL');
    setLungePulse(false);
    setFadeMathPlaque(false);

    const timers = [
      window.setTimeout(() => setClashSubPhase('LUNGE'), 850),
      window.setTimeout(() => setLungePulse(true), 1150),
      window.setTimeout(() => {
        setLungePulse(false);
        setClashSubPhase('IMPACT');
      }, 1320),
      window.setTimeout(() => setClashSubPhase('DRAIN_SENTINEL'), 1850),
      window.setTimeout(() => setClashSubPhase('DRAIN_WARRIOR'), 2420),
      window.setTimeout(() => setFadeMathPlaque(true), 2550),
      window.setTimeout(() => setClashSubPhase('DRAIN_MAGE'), 2980),
      window.setTimeout(() => setClashSubPhase('DRAIN_CORE'), 3460),
      window.setTimeout(() => setClashSubPhase('RECOIL'), 3920),
      window.setTimeout(() => {
        const pending = pendingTurnRef.current;
        if (pending) {
          setDuel(pending.nextDuel);
        }
      }, CLASH_DURATION_MS),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [duel.phase]);

  // Authoritative server progression hydration on DUEL_END
  useEffect(() => {
    if (duel.phase !== 'DUEL_END' || outcomeAppliedRef.current) return;
    const pending = pendingTurnRef.current;
    if (!pending) return;
    outcomeAppliedRef.current = true;
    setPlayer(pending.serverPlayer);
    if (pending.rewardsBlocked) {
      onNotice('Account flagged for review: positive rewards restricted.');
    }
  }, [duel.phase, setPlayer, onNotice]);

  useEffect(() => {
    if (duel.phase !== 'ARISE_SHATTER') return;
    const t = window.setTimeout(() => {
      setDuel((cur) => completeAriseExtraction(cur));
    }, 850);
    return () => window.clearTimeout(t);
  }, [duel.phase]);

  // Reset hand tab & enter Phase 2 Tactical Flex seamlessly after Turn 1 when reserves exist
  useEffect(() => {
    setActiveHandTab('PLAYER');
    setSelectedFlexCardId(null);
    setPlanningSubPhase(duel.turn >= 2 ? 'FLEX' : 'CLASH');
  }, [duel.turn, duel.leaderSide]);

  // Pulse & bounce Graveyard Skull Medallion when any card is lost
  useEffect(() => {
    const prev = prevGraveCountRef.current;
    let pTimer: number | undefined;
    let oTimer: number | undefined;
    if (duel.playerGraveyard.length > prev.player) {
      setPlayerGraveBounce(true);
      pTimer = window.setTimeout(() => setPlayerGraveBounce(false), 450);
    }
    if (duel.opponentGraveyard.length > prev.opponent) {
      setOppGraveBounce(true);
      oTimer = window.setTimeout(() => setOppGraveBounce(false), 450);
    }
    prevGraveCountRef.current = {
      player: duel.playerGraveyard.length,
      opponent: duel.opponentGraveyard.length,
    };
    return () => {
      if (pTimer) window.clearTimeout(pTimer);
      if (oTimer) window.clearTimeout(oTimer);
    };
  }, [duel.playerGraveyard.length, duel.opponentGraveyard.length]);

  const handleEnterAfterCoinLand = () => {
    clearCoinTimers();
    const pendingDuel = pendingCoinDuelRef.current;
    pendingCoinDuelRef.current = null;
    setCoinPhase('IDLE');
    setCoinLandedText(null);
    if (pendingDuel) {
      setDuel(pendingDuel);
    }
  };

  const handleCoinFlipChoice = async (call: CoinFace) => {
    if (duel.phase !== 'PRE_MATCH' || coinPhase !== 'IDLE' || initializingBattle) return;
    clearCoinTimers();
    try {
      const res = await resolvePreMatchWithServer('COIN_FLIP', call);
      const resultFace: CoinFace = res.leaderDecision?.coinResult ?? call;
      const playerLeads = res.duel.leaderSide === 'PLAYER';
      pendingCoinDuelRef.current = res.duel;
      setCoinCall(call);
      setCoinTargetFace(resultFace);
      setCoinResultLeaderSide(res.duel.leaderSide);
      setCoinPhase('FLIPPING');
      setCoinLandedText(null);

      const landId = window.setTimeout(() => {
        setCoinPhase('LANDED');
        setCoinLandedText(
          `${resultFace}! ${
            playerLeads
              ? `${res.duel.playerName} CALLED RIGHT`
              : `${res.duel.partnerName} TAKES COMMAND`
          }`,
        );
      }, 2200);

      const doneId = window.setTimeout(() => {
        pendingCoinDuelRef.current = null;
        setCoinPhase('IDLE');
        setCoinLandedText(null);
        setDuel(res.duel);
      }, 4200);

      coinTimersRef.current = [landId, doneId];
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Coin flip failed.');
    }
  };

  const handleAutoChooseLeader = async () => {
    if (duel.phase !== 'PRE_MATCH' || coinPhase !== 'IDLE' || initializingBattle) return;
    clearCoinTimers();
    try {
      const res = await resolvePreMatchWithServer('AUTO_CHOOSE');
      setDuel(res.duel);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Leader selection failed.');
    }
  };

  const handleClaimLeadershipClash = async () => {
    if (duel.phase !== 'PRE_MATCH' || coinPhase !== 'IDLE' || initializingBattle) return;
    clearCoinTimers();
    try {
      const res = await resolvePreMatchWithServer('CLAIM_CLASH');
      setDuel(res.duel);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Leadership claim failed.');
    }
  };

  const handleCardTap = (cardId: string) => {
    if (duel.phase !== 'PLANNING' || initializingBattle) return;
    const assignedSlot = isCardAssignedToSlot(duel.playerSlots, cardId);
    if (assignedSlot && activeHandTab === 'PLAYER' && duel.leaderSide === 'PLAYER') {
      setDuel((cur) => {
        const next = unassignRoleSlot(cur, assignedSlot);
        enqueueSlotsSync({
          WARRIOR: next.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: next.playerSlots.SENTINEL?.id ?? null,
          MAGE: next.playerSlots.MAGE?.id ?? null,
        });
        return next;
      });
      return;
    }
    setDuel((cur) => ({
      ...cur,
      selectedHandCardId: cur.selectedHandCardId === cardId ? null : cardId,
    }));
  };

  const handleSocketTap = (role: RoleSlot) => {
    if (duel.phase !== 'PLANNING' || initializingBattle) return;
    if (is2v2 && duel.leaderSide === 'PARTNER') {
      if (duel.selectedHandCardId) {
        const offerCardId = duel.selectedHandCardId;
        setDuel((cur) => offerPartnerCard(cur, offerCardId, role));
        onNotice(`Offered card to @Kael for ${role}!`);
      } else {
        onNotice('@Kael commands this turn — tap a card in your hand to OFFER TO LEADER.');
      }
      return;
    }

    if (duel.playerSlotsLocked[role] && !is2v2) {
      onNotice(`${duel.playerSlots[role]?.name ?? role} survives on board until destroyed.`);
      return;
    }

    const existing = duel.playerSlots[role];
    const selectedId = duel.selectedHandCardId;

    if (duel.playerSlotsLocked[role] && is2v2) {
      if (selectedId) {
        setDuel((cur) => {
          const next = assignCardToRole(cur, selectedId, role);
          enqueueSlotsSync({
            WARRIOR: next.playerSlots.WARRIOR?.id ?? null,
            SENTINEL: next.playerSlots.SENTINEL?.id ?? null,
            MAGE: next.playerSlots.MAGE?.id ?? null,
          });
          return next;
        });
      } else {
        onNotice(`Keeping ${existing?.name ?? role} (${existing?.currentHp ?? 0} HP). Select a fresh card to replace.`);
      }
      return;
    }

    if (existing && (!selectedId || existing.id === selectedId)) {
      setDuel((cur) => {
        const next = unassignRoleSlot(cur, role);
        enqueueSlotsSync({
          WARRIOR: next.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: next.playerSlots.SENTINEL?.id ?? null,
          MAGE: next.playerSlots.MAGE?.id ?? null,
        });
        return next;
      });
      return;
    }

    if (selectedId) {
      const selectedCard =
        duel.playerHand.find((c) => c.id === selectedId) ??
        duel.partnerHand.find((c) => c.id === selectedId);
      if (selectedCard && doesCardMatchRole(selectedCard, role)) {
        setDuel((cur) => {
          const next = assignCardToRole(cur, selectedId, role);
          enqueueSlotsSync({
            WARRIOR: next.playerSlots.WARRIOR?.id ?? null,
            SENTINEL: next.playerSlots.SENTINEL?.id ?? null,
            MAGE: next.playerSlots.MAGE?.id ?? null,
          });
          return next;
        });
        return;
      }
    }

    const unassigned = duel.playerHand.filter(
      (c) => isCardAssignedToSlot(duel.playerSlots, c.id) === null,
    );
    const matching =
      unassigned.find((c) => doesCardMatchRole(c, role)) ??
      (selectedId ? duel.playerHand.find((c) => c.id === selectedId) : undefined) ??
      unassigned[0];
    if (matching) {
      setDuel((cur) => {
        const next = assignCardToRole(cur, matching.id, role);
        enqueueSlotsSync({
          WARRIOR: next.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: next.playerSlots.SENTINEL?.id ?? null,
          MAGE: next.playerSlots.MAGE?.id ?? null,
        });
        return next;
      });
    }
  };

  const handleOfferSelectedCard = () => {
    if (!is2v2 || duel.phase !== 'PLANNING' || !duel.selectedHandCardId || initializingBattle) return;
    const card =
      duel.playerHand.find((c) => c.id === duel.selectedHandCardId) ??
      duel.partnerHand.find((c) => c.id === duel.selectedHandCardId);
    if (!card) return;
    const targetRole = getNativeRoleSlot(card);
    setDuel((cur) => offerPartnerCard(cur, card.id, targetRole));
    onNotice(`Transfer Ribbon linked ${card.name} → ${targetRole} (+1 Special)!`);
  };

  const handleAcceptPartnerOffer = () => {
    if (!is2v2 || duel.phase !== 'PLANNING' || !duel.partnerOffer || initializingBattle) return;
    setDuel((cur) => acceptPartnerOffer(cur));
  };

  const handleSendPing = (pingId: (typeof STRATEGY_PINGS)[number]['id']) => {
    if (!is2v2 || duel.phase !== 'PLANNING' || initializingBattle) return;
    setDuel((cur) => sendStrategyPing(cur, pingId));
  };

  const handleSwapLeader = () => {
    if (!duel.canSwapLeader || initializingBattle) return;
    setDuel((cur) => swapLeaderAfterTurn2(cur));
    onNotice('Leader role swapped for Turns 3–4!');
  };

  const handleEndPhase = () => {
    if (duel.phase !== 'PLANNING' || initializingBattle) return;
    // END TURN allowed anytime, even with empty slots (auto-fills remaining open slots safely)
    const needsAutoFill = !canEndPhase(duel);
    void submitEndPhaseToServer(needsAutoFill);
  };

  const handleFlexSwap = () => {
    if (duel.phase !== 'PLANNING' || initializingBattle) return;
    const flexList = duel.playerReserve.slice(0, 2);
    const chosenFlex =
      flexList.find((c) => c.id === selectedFlexCardId) ?? flexList[0];
    if (!chosenFlex) {
      onNotice('No Flex Reserve cards left to swap.');
      return;
    }
    const swapOutHandCard =
      duel.playerHand.find((c) => c.id === duel.selectedHandCardId) ??
      duel.playerHand.find((c) => isCardAssignedToSlot(duel.playerSlots, c.id) === null) ??
      duel.playerHand[0];
    if (!swapOutHandCard) {
      onNotice('No active hand card to swap with.');
      return;
    }
    setDuel((cur) => ({
      ...cur,
      playerHand: cur.playerHand.map((c) => (c.id === swapOutHandCard.id ? chosenFlex : c)),
      playerReserve: [
        ...cur.playerReserve.filter((c) => c.id !== chosenFlex.id),
        swapOutHandCard,
      ],
      selectedHandCardId: chosenFlex.id,
      combatLog: [
        `FLEX SWAP: ${chosenFlex.name.split(',')[0]} entered Active Hand!`,
        cur.combatLog[1],
      ],
    }));
    setSelectedFlexCardId(null);
    setPlanningSubPhase('FLEX');
    onNotice(`Swapped ${chosenFlex.name.split(',')[0]} into Active Hand!`);
  };

  const handleFlexTribute = () => {
    if (duel.phase !== 'PLANNING' || initializingBattle) return;
    const flexList = duel.playerReserve.slice(0, 2);
    const chosenFlex =
      flexList.find((c) => c.id === selectedFlexCardId) ?? flexList[0];
    if (!chosenFlex) {
      onNotice('No Flex Reserve card left to tribute.');
      return;
    }
    const coreHealed = duel.playerHp < duel.playerMaxHp;
    setDuel((cur) => ({
      ...cur,
      playerHp: coreHealed ? Math.min(cur.playerMaxHp, cur.playerHp + 1) : cur.playerHp,
      playerShield: coreHealed ? cur.playerShield : cur.playerShield + 1,
      playerReserve: cur.playerReserve.filter((c) => c.id !== chosenFlex.id),
      combatLog: [
        coreHealed
          ? `FLEX TRIBUTE: ${chosenFlex.name.split(',')[0]} restored +1 Core HP!`
          : `FLEX TRIBUTE: ${chosenFlex.name.split(',')[0]} granted +1 Guard Ward!`,
        cur.combatLog[1],
      ],
    }));
    setSelectedFlexCardId(null);
    setPlanningSubPhase('FLEX');
    setCoreHealFlash(true);
    window.setTimeout(() => setCoreHealFlash(false), 650);
    onNotice(coreHealed ? 'Tributed Flex card for +1 Core HP!' : 'Tributed Flex card for +1 Ward!');
  };

  const handleFlexHold = () => {
    if (duel.phase !== 'PLANNING' || initializingBattle) return;
    setSelectedFlexCardId(null);
    setPlanningSubPhase((prev) => (prev === 'FLEX' ? 'CLASH' : 'FLEX'));
    onNotice('Holding Flex Reserve — tap END TURN when ready.');
  };

  const handleContinueAfterClash = () => {
    if (duel.phase !== 'CLASH_RESOLVE') return;
    const pending = pendingTurnRef.current;
    if (pending) {
      setDuel(pending.nextDuel);
    }
  };

  const handleRestart = () => {
    clearCoinTimers();
    setCoinPhase('IDLE');
    setCoinLandedText(null);
    outcomeAppliedRef.current = false;
    setDuel(
      createInitialColiseumState(player.deck, {
        shadowMonarchLevel,
        mode,
        playerName: player.username,
        playerRank: player.rank,
        playerWinStreak: player.streak,
        isFinalTrial,
      }),
    );
    const epoch = battleEpochRef.current + 1;
    battleEpochRef.current = epoch;
    startServerSession(epoch);
  };

  const escalationActive = duel.turn >= 3;
  const playerAwakened = duel.playerHp <= 3;
  const opponentAwakened = duel.opponentHp <= 3;
  const isPreMatch = duel.phase === 'PRE_MATCH';
  const isPlanning = duel.phase === 'PLANNING';
  const isRevealing = duel.phase === 'REVEAL';
  const isResolving = duel.phase === 'CLASH_RESOLVE';
  const readyToEndPhase = isPlanning && !initializingBattle;
  const assignedCount = ROLE_SLOTS.filter((r) => duel.playerSlots[r] !== null).length;

  // Strictly 3 active cards max in hand; Flex holds up to 2 cards visible from Reserve
  const visibleHandCards =
    is2v2 && activeHandTab === 'PARTNER'
      ? duel.partnerHand.slice(0, 3)
      : duel.playerHand.slice(0, 3);
  const flexCards = duel.playerReserve.slice(0, 2);
  const activeReserveCount =
    is2v2 && activeHandTab === 'PARTNER'
      ? duel.partnerReserve.length
      : duel.playerReserve.length;

  const selectedHandCard = duel.selectedHandCardId
    ? duel.playerHand.find((c) => c.id === duel.selectedHandCardId) ??
      duel.partnerHand.find((c) => c.id === duel.selectedHandCardId) ??
      null
    : null;

  const showOfferAction =
    is2v2 &&
    isPlanning &&
    selectedHandCard !== null &&
    (activeHandTab === 'PARTNER' || duel.leaderSide === 'PARTNER');

  const showTransferRibbon =
    is2v2 && isPlanning && duel.partnerOffer !== null && !duel.partnerOffer.accepted;

  const banner = getLeaderRoleBanner(duel);

  const activeClash = isResolving ? duel.lastClash : null;
  const coreDrainReached =
    activeClash !== null &&
    (clashSubPhase === 'DRAIN_CORE' || clashSubPhase === 'RECOIL');

  const displayedOpponentHp =
    activeClash && !coreDrainReached ? activeClash.preOpponentCoreHp : duel.opponentHp;
  const displayedPlayerHp =
    activeClash && !coreDrainReached ? activeClash.prePlayerCoreHp : duel.playerHp;

  const oppHit =
    isResolving &&
    clashSubPhase === 'DRAIN_CORE' &&
    (duel.lastClash?.totalCoreDamageToOpponent ?? 0) > 0;
  const playerHit =
    isResolving &&
    clashSubPhase === 'DRAIN_CORE' &&
    (duel.lastClash?.totalCoreDamageToPlayer ?? 0) > 0;
  const oppRankTitle =
    duel.opponentRank === 'ASCENDED'
      ? 'Ascended'
      : getRankTierInfo(duel.opponentRank).title;
  const playerRankTitle = getRankTierInfo(player.rank).title;
  const isPhase2FlexDisplay =
    isPlanning && planningSubPhase === 'FLEX';

  const getDisplayedRoleCard = (side: 'PLAYER' | 'OPPONENT', role: RoleSlot): ArenaCard | undefined => {
    if (isRevealing) {
      return side === 'PLAYER'
        ? duel.pendingPlayerFormation?.[role]
        : duel.pendingOpponentFormation?.[role];
    }
    if (activeClash) {
      const drained = isRoleDrainActiveOrPast(role, clashSubPhase);
      if (side === 'PLAYER') {
        return drained ? activeClash.playerFormation[role] : activeClash.prePlayerFormation[role];
      }
      return drained ? activeClash.opponentFormation[role] : activeClash.preOpponentFormation[role];
    }
    return undefined;
  };

  const bestCard = duel.bestMatchCard ?? duel.playedCards[0] ?? duel.playerHand[0];
  const isVictory = duel.winner === 'PLAYER';
  const isDraw = duel.winner === 'DRAW';
  const coresEarned = isVictory ? duel.coresReward + duel.mvpBonusCores : 0;
  const rpSigned = duel.rpReward >= 0 ? `+${duel.rpReward}` : `${duel.rpReward}`;
  const summaryCards =
    duel.lostCards.length > 0 ? duel.lostCards : duel.playedCards.slice(0, 3);
  const postPlayer = pendingTurnRef.current?.serverPlayer ?? player;
  const totalMatchesPlayed = Math.max(1, postPlayer.wins + postPlayer.losses);
  const winRatePct = Math.round((postPlayer.wins / totalMatchesPlayed) * 100);
  const bestCardRadialGlow = !bestCard
    ? 'radial-gradient(circle at 50% 50%, rgba(124, 58, 237, 0.36) 0%, transparent 72%)'
    : bestCard.rarity === 'SHADOW'
      ? 'radial-gradient(circle at 50% 50%, rgba(244, 244, 245, 0.34) 0%, rgba(161, 161, 170, 0.14) 46%, transparent 74%)'
      : bestCard.special === 'Pierce' || bestCard.special === 'Double Attack'
        ? 'radial-gradient(circle at 50% 50%, rgba(249, 115, 22, 0.52) 0%, rgba(234, 88, 12, 0.22) 48%, transparent 74%)'
        : bestCard.special === 'Shield'
          ? 'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.5) 0%, rgba(37, 99, 235, 0.22) 48%, transparent 74%)'
          : 'radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.52) 0%, rgba(124, 58, 237, 0.22) 48%, transparent 74%)';

  return (
    <div
      role="region"
      aria-label={is2v2 ? '2v2 Twin Vessel Command Arena' : 'Astral Coliseum Arena'}
      data-testid="arena-screen"
      data-mode={duel.mode}
      className="rpg-contain absolute inset-0 bottom-[58px] z-40 flex flex-col overflow-hidden"
      style={{
        backgroundColor: '#040408',
        backgroundImage: [
          'radial-gradient(circle at 50% 50%, transparent 45%, rgba(2, 2, 6, 0.84) 100%)',
          'radial-gradient(ellipse 96% 36% at 50% 8%, rgba(154, 85, 24, 0.42), transparent 72%)',
          'radial-gradient(ellipse 88% 40% at 50% 46%, rgba(109, 40, 217, 0.34), transparent 72%)',
          'radial-gradient(ellipse 98% 42% at 50% 94%, rgba(22, 78, 99, 0.54), rgba(30, 27, 75, 0.44) 48%, transparent 78%)',
          'linear-gradient(180deg, #040408 0%, #070610 50%, #04050C 100%)',
        ].join(', '),
      }}
    >
      {/* SCREEN-EDGE CRIMSON VIGNETTE PULSE ON CORE DAMAGE */}
      {(playerHit || oppHit) && (
        <div
          aria-hidden="true"
          className="animate-core-vignette pointer-events-none absolute inset-0 z-45"
          style={{
            background:
              'radial-gradient(ellipse 78% 78% at 50% 50%, transparent 56%, rgba(220, 38, 38, 0.56) 100%)',
          }}
        />
      )}

      {/* ZONE 1 (~8%): OPPONENT HUD RIBBON */}
      <header className="shrink-0 px-2 pt-1.5">
        <div className="arena-capsule-opp rounded-[18px] px-2 py-1 flex items-center justify-between gap-1.5">
          {/* Left: Opponent Rank Crest + Name & Title */}
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[#07050C] border border-[#F59E0B]/45 flex items-center justify-center shrink-0">
              <VexBossCrestSvg className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-black text-[#FFFFFF] truncate leading-tight">
                {duel.opponentName}
              </span>
              <span className="block text-[7.5px] font-extrabold text-[#FBBF24] truncate leading-none mt-0.5">
                {oppRankTitle}
              </span>
            </div>
          </div>

          {/* Center: Thick Sculpted Opponent Core HP Conduit */}
          <HpArcGauge
            hp={displayedOpponentHp}
            maxHp={duel.opponentMaxHp}
            side="opponent"
            shield={duel.opponentShield}
            awakened={opponentAwakened}
            hitFlash={oppHit}
            coreDelta={activeClash?.totalCoreDamageToOpponent ?? 0}
            compactWidthClass="w-[122px]"
          />

          {/* Right: Opponent Graveyard Skull Badge + 40s Timer Pill + Close */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="opp-graveyard-btn"
              onClick={() => setGraveyardModalSide('OPPONENT')}
              aria-label={`Opponent Graveyard ${duel.opponentGraveyard.length} lost cards`}
              className={`arena-ao-well h-7 px-1.5 rounded-full border flex items-center gap-1 cursor-pointer active:scale-95 ${
                oppGraveBounce
                  ? 'animate-grave-bounce border-[#FF4D5A]'
                  : 'border-[#EF4444]/45'
              }`}
            >
              <GraveyardSkullIcon className="w-3.5 h-3.5" />
              <span className="text-[9px] font-black text-[#FFFFFF] tabular-nums">
                {duel.opponentGraveyard.length}
              </span>
            </button>

            <span
              className={`rounded-full px-1.5 py-0.5 bg-[#05040A] border text-[8px] font-black tabular-nums leading-none ${
                secondsLeft <= 8 && isPlanning
                  ? 'border-[#FF4D5A] text-[#FCA5A5]'
                  : 'border-white/15 text-[#FFE08A]'
              }`}
            >
              {isPreMatch || isPlanning ? `${secondsLeft}s` : 'LOCK'}
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Exit arena"
              className="arena-ao-well w-6 h-6 rounded-full flex items-center justify-center text-[#F8FAFC] hover:text-[#FFE08A] active:scale-95 cursor-pointer"
            >
              <CloseRuneIcon className="w-3 h-3" />
            </button>
          </div>
        </div>
      </header>

      {/* 2v2 ONLY TWIN VESSEL BANNER */}
      {is2v2 && (
        <div className="shrink-0 px-2 pt-1">
          <div
            data-testid="twin-vessel-banner"
            className="arena-ribbon-glass rounded-full h-[22px] px-2 flex items-center justify-between gap-1.5"
          >
            <div className="flex items-center gap-1 min-w-0 truncate text-[7.5px] font-black tracking-wide uppercase">
              <span className="rounded-full px-1.5 py-[1px] bg-[#2B1906] border border-[#FFB84D]/65 text-[#FFE08A] truncate">
                {banner.leaderText}
              </span>
              <span className="rounded-full px-1.5 py-[1px] bg-[#062623] border border-[#2DD4BF]/65 text-[#99F6E4] truncate">
                {banner.partnerText}
              </span>
            </div>

            {duel.canSwapLeader ? (
              <button
                type="button"
                data-testid="swap-leader-btn"
                onClick={handleSwapLeader}
                className="arena-lock-cta shrink-0 rounded-full px-2 py-[1.5px] text-[7px] font-black uppercase tracking-wider cursor-pointer active:scale-95"
              >
                SWAP LEADER
              </button>
            ) : duel.activePings.length > 0 ? (
              <span className="shrink-0 rounded-full px-1.5 py-[1px] bg-[#040407] border border-[#A855F7]/65 text-[6.5px] font-black text-[#FFFFFF] uppercase whitespace-nowrap">
                {STRATEGY_PINGS.find(
                  (p) => p.id === duel.activePings[duel.activePings.length - 1],
                )?.shortLabel ?? ''}
              </span>
            ) : null}
          </div>
        </div>
      )}

      {/* ZONE 2 (~52%): BORDERLESS RADIAL PLAYMAT + SPIRIT SQUAD FORMATIONS */}
      <div className="relative flex-1 min-h-0 w-full px-1 pt-0.5 pb-0.5 overflow-hidden">
        <ArenaBoard25D
          turn={duel.turn}
          maxTurns={duel.maxTurns}
          combatTicker={duel.combatLog[0] ?? ''}
          escalationActive={escalationActive}
          playerAwakened={playerAwakened}
          opponentAwakened={opponentAwakened}
          chainDoubleActive={Boolean(activeClash?.resonanceTriggered)}
          shattering={duel.phase === 'ARISE_SHATTER'}
          revealing={isRevealing}
          resolving={isResolving}
        >
          {/* OPPONENT FORMATION (MAGE back-center, WARRIOR front-left, SENTINEL front-right) */}
          <div
            data-clash-subphase={isResolving ? clashSubPhase : undefined}
            className={`relative w-full max-w-[368px] mx-auto shrink-0 ${
              is2v2 ? 'h-[138px]' : 'h-[146px]'
            }`}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 z-10">
              <OpponentRoleSocket
                role="MAGE"
                phase={duel.phase}
                lockedSurvivorCard={duel.opponentSlots.MAGE}
                lockedSurvivor={duel.opponentSlotsLocked.MAGE}
                flipReady={flipReady}
                revealedCard={getDisplayedRoleCard('OPPONENT', 'MAGE')}
                clashFx={
                  activeClash
                    ? buildSocketClashVisuals('OPPONENT', 'MAGE', activeClash, clashSubPhase, lungePulse)
                    : undefined
                }
              />
            </div>
            <div className="absolute bottom-0 left-1.5 z-10">
              <OpponentRoleSocket
                role="WARRIOR"
                phase={duel.phase}
                lockedSurvivorCard={duel.opponentSlots.WARRIOR}
                lockedSurvivor={duel.opponentSlotsLocked.WARRIOR}
                flipReady={flipReady}
                revealedCard={getDisplayedRoleCard('OPPONENT', 'WARRIOR')}
                clashFx={
                  activeClash
                    ? buildSocketClashVisuals('OPPONENT', 'WARRIOR', activeClash, clashSubPhase, lungePulse)
                    : undefined
                }
              />
            </div>
            <div className="absolute bottom-0 right-1.5 z-10">
              <OpponentRoleSocket
                role="SENTINEL"
                phase={duel.phase}
                lockedSurvivorCard={duel.opponentSlots.SENTINEL}
                lockedSurvivor={duel.opponentSlotsLocked.SENTINEL}
                flipReady={flipReady}
                revealedCard={getDisplayedRoleCard('OPPONENT', 'SENTINEL')}
                clashFx={
                  activeClash
                    ? buildSocketClashVisuals('OPPONENT', 'SENTINEL', activeClash, clashSubPhase, lungePulse)
                    : undefined
                }
              />
            </div>
          </div>

          {/* CENTER CLASH RUNE SEAM BREATHING ZONE */}
          <div className="relative z-30 w-full flex-1 min-h-[48px] flex flex-col items-center justify-center gap-0.5">
            {isRevealing ? (
              <div className="arena-turn-pill rounded-full px-3.5 py-0.5 border border-[#FFE08A]/75 text-[9px] font-black tracking-[0.16em] text-[#FFFFFF] uppercase">
                REVEALING SPIRITS...
              </div>
            ) : showTransferRibbon && duel.partnerOffer ? (
              <div className="relative z-35 translate-y-[40px]">
                {duel.leaderSide === 'PLAYER' ? (
                  <button
                    type="button"
                    data-testid="accept-partner-offer-btn"
                    onClick={handleAcceptPartnerOffer}
                    className="rounded-full px-2.5 py-[2px] bg-gradient-to-r from-[#0F766E] via-[#7C3AED] to-[#C97A16] border border-[#FFFFFF] text-[8px] font-black tracking-wider text-white uppercase cursor-pointer active:scale-95 whitespace-nowrap"
                  >
                    ACCEPT {duel.partnerName} OFFER: {duel.partnerOffer.card.name.split(',')[0]} → {duel.partnerOffer.targetRole} (+1)
                  </button>
                ) : (
                  <div
                    data-testid="partner-offer-pending-badge"
                    className="rounded-full px-2.5 py-[2px] bg-[#040407] border border-[#2DD4BF] text-[8px] font-black text-[#FFFFFF] uppercase whitespace-nowrap"
                  >
                    OFFERED → {duel.partnerOffer.targetRole} (+1 RESONANCE)
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* PLAYER FORMATION (WARRIOR front-left, SENTINEL front-right, MAGE back-center) */}
          <div
            className={`relative w-full max-w-[368px] mx-auto shrink-0 ${
              is2v2 ? 'h-[138px]' : 'h-[146px]'
            }`}
          >
            <div className="absolute top-0 left-1.5 z-10">
              <PlayerRoleSocket
                role="WARRIOR"
                card={duel.playerSlots.WARRIOR}
                lockedSurvivor={duel.playerSlotsLocked.WARRIOR}
                canReplaceSurvivor={is2v2}
                phase={duel.phase}
                highlighted={
                  isPlanning &&
                  (!duel.playerSlotsLocked.WARRIOR || is2v2) &&
                  selectedHandCard !== null &&
                  (doesCardMatchRole(selectedHandCard, 'WARRIOR') || is2v2)
                }
                flipReady={flipReady}
                resolvedCard={getDisplayedRoleCard('PLAYER', 'WARRIOR')}
                clashFx={
                  activeClash
                    ? buildSocketClashVisuals('PLAYER', 'WARRIOR', activeClash, clashSubPhase, lungePulse)
                    : undefined
                }
                onTap={() => handleSocketTap('WARRIOR')}
              />
            </div>
            <div className="absolute top-0 right-1.5 z-10">
              <PlayerRoleSocket
                role="SENTINEL"
                card={duel.playerSlots.SENTINEL}
                lockedSurvivor={duel.playerSlotsLocked.SENTINEL}
                canReplaceSurvivor={is2v2}
                phase={duel.phase}
                highlighted={
                  isPlanning &&
                  (!duel.playerSlotsLocked.SENTINEL || is2v2) &&
                  selectedHandCard !== null &&
                  (doesCardMatchRole(selectedHandCard, 'SENTINEL') || is2v2)
                }
                flipReady={flipReady}
                resolvedCard={getDisplayedRoleCard('PLAYER', 'SENTINEL')}
                clashFx={
                  activeClash
                    ? buildSocketClashVisuals('PLAYER', 'SENTINEL', activeClash, clashSubPhase, lungePulse)
                    : undefined
                }
                onTap={() => handleSocketTap('SENTINEL')}
              />
            </div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-10">
              <PlayerRoleSocket
                role="MAGE"
                card={duel.playerSlots.MAGE}
                lockedSurvivor={duel.playerSlotsLocked.MAGE}
                canReplaceSurvivor={is2v2}
                phase={duel.phase}
                highlighted={
                  isPlanning &&
                  (!duel.playerSlotsLocked.MAGE || is2v2) &&
                  selectedHandCard !== null &&
                  (doesCardMatchRole(selectedHandCard, 'MAGE') || is2v2)
                }
                flipReady={flipReady}
                resolvedCard={getDisplayedRoleCard('PLAYER', 'MAGE')}
                clashFx={
                  activeClash
                    ? buildSocketClashVisuals('PLAYER', 'MAGE', activeClash, clashSubPhase, lungePulse)
                    : undefined
                }
                onTap={() => handleSocketTap('MAGE')}
              />
            </div>
          </div>

          {/* 2v2 PARTNER TRANSFER RIBBON */}
          {showTransferRibbon && duel.partnerOffer && (
            <PartnerTransferRibbonSvg
              targetRole={duel.partnerOffer.targetRole}
              className="absolute inset-0 z-25"
            />
          )}

          {/* STAGE 1: DRAMATIC MAGE DARKENING CAST + RIBBONS + TARGET AURA RINGS */}
          {activeClash && clashSubPhase === 'MAGE_CHANNEL' && (
            <MageBuffChannelOverlay clash={activeClash} />
          )}

          {/* STAGE 3 & 4: CLASS-SPECIFIC CLASH FX + FLOATING DAMAGE NUMBERS */}
          {activeClash &&
            (clashSubPhase === 'IMPACT' ||
              clashSubPhase === 'DRAIN_SENTINEL' ||
              clashSubPhase === 'DRAIN_WARRIOR' ||
              clashSubPhase === 'DRAIN_MAGE' ||
              clashSubPhase === 'DRAIN_CORE') && (
              <ImpactIndicatorOverlay
                clash={activeClash}
                subPhase={clashSubPhase}
                fadeMathPlaque={fadeMathPlaque}
              />
            )}
        </ArenaBoard25D>

        {/* 2v2 PRE-MATCH 15s LEADER DECISION OVERLAY WITH REAL 3D CSS COIN FLIP */}
        {isPreMatch && (
          <div
            data-testid="prematch-overlay"
            className="absolute inset-0 z-40 flex flex-col items-center justify-between px-4 py-3 text-center animate-window-enter"
            style={{
              background:
                'radial-gradient(ellipse 80% 50% at 50% 34%, rgba(124, 58, 237, 0.24), transparent 72%), #05040A',
            }}
          >
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-[9.5px] font-black tracking-[0.2em] text-[#2DD4BF] uppercase">
                2v2 TWIN VESSEL · LEADER COIN TOSS ({secondsLeft}S)
              </span>
              <h2 className="rpg-engraved-title text-[16px] font-black text-[#FFFFFF] uppercase tracking-wide leading-tight">
                {duel.playerName.replace(/^@/, '')} &amp; {duel.partnerName.replace(/^@/, '')} vs{' '}
                {duel.opponentName.replace(/@/g, '')}
              </h2>
              <p className="text-[9.5px] font-semibold text-[#CBD5E1] max-w-[300px] leading-tight">
                Shared 12/12 Team Core HP • Call the 2-sided Gate Coin or Auto-Choose Commander.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center my-1">
              <GateRuneCoin3D
                phase={coinPhase}
                targetFace={coinTargetFace}
              />

              {coinPhase === 'LANDED' ? (
                <div
                  data-testid="coin-landed-banners"
                  className="mt-6 flex flex-col items-center gap-1.5 w-full max-w-[310px]"
                >
                  <div
                    data-testid="coin-leader-banner"
                    className="w-full rounded-xl px-3 py-1.5 bg-gradient-to-r from-[#78350F] via-[#B45309] to-[#78350F] border border-[#FFE08A] text-[10.5px] font-black tracking-wider text-[#FFFBEB] uppercase"
                    style={{ boxShadow: '2px 3px 0 #020105' }}
                  >
                    ★ LEADER:{' '}
                    {coinResultLeaderSide === 'PLAYER' ? duel.playerName : duel.partnerName} — COMMANDER
                  </div>
                  <div
                    data-testid="coin-partner-banner"
                    className="w-full rounded-xl px-3 py-1 bg-gradient-to-r from-[#064E3B] via-[#0F766E] to-[#064E3B] border border-[#2DD4BF] text-[9.5px] font-black tracking-wider text-[#ECFEFF] uppercase"
                    style={{ boxShadow: '2px 2px 0 #020105' }}
                  >
                    PARTNER:{' '}
                    {coinResultLeaderSide === 'PLAYER' ? duel.partnerName : duel.playerName} — TACTICIAN
                  </div>
                </div>
              ) : (
                <span
                  data-testid="coin-status-label"
                  className="mt-6 min-h-[16px] text-[10px] font-black tracking-wider uppercase text-[#FFE08A]"
                >
                  {coinPhase === 'FLIPPING'
                    ? `CALLED ${coinCall} · SPINNING GATE COIN...`
                    : coinLandedText ?? 'HEADS = MONARCH CREST • TAILS = ASTRAL EYE'}
                </span>
              )}
            </div>

            {coinPhase === 'LANDED' ? (
              <button
                type="button"
                data-testid="coin-continue-btn"
                onClick={handleEnterAfterCoinLand}
                className="df-bronze-cta w-full max-w-[300px] h-11 rounded-xl text-xs font-black tracking-[0.16em] uppercase cursor-pointer active:scale-95"
              >
                COMMENCE COMMAND
              </button>
            ) : (
              <div className="w-full max-w-[300px] flex flex-col gap-1.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="coin-heads-btn"
                    disabled={coinFlipping}
                    onClick={() => handleCoinFlipChoice('HEADS')}
                    className="h-10 rounded-xl bg-gradient-to-b from-[#38BDF8] to-[#1D4ED8] border-t border-[#FFFFFF] border-b-2 border-[#0F2B6B] text-xs font-black tracking-wider text-white uppercase cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    HEADS
                  </button>
                  <button
                    type="button"
                    data-testid="coin-tails-btn"
                    disabled={coinFlipping}
                    onClick={() => handleCoinFlipChoice('TAILS')}
                    className="h-10 rounded-xl bg-gradient-to-b from-[#A855F7] to-[#4C1D95] border-t border-[#FFFFFF] border-b-2 border-[#2E1065] text-xs font-black tracking-wider text-white uppercase cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    TAILS
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="auto-choose-leader-btn"
                  disabled={coinFlipping}
                  onClick={handleAutoChooseLeader}
                  className="arena-lock-cta w-full h-9 rounded-xl text-[10.5px] font-black tracking-wider uppercase cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  AUTO-CHOOSE (RANDOM LEADER)
                </button>

                <button
                  type="button"
                  data-testid="claim-leadership-btn"
                  disabled={coinFlipping}
                  onClick={handleClaimLeadershipClash}
                  className="w-full h-8 rounded-xl bg-[#07070C] border border-[#2DD4BF]/65 text-[10px] font-black tracking-wider text-[#2DD4BF] uppercase cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  CLAIM LEADERSHIP (1-CARD CLASH)
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ZONE 3 (~10%): PLAYER HUD RIBBON (CREST + CORE CONDUIT + GRAVEYARD + PHASE PILL + END TURN) */}
      <div className="shrink-0 px-2 pb-1 flex flex-col gap-1">
        {(isResolving || escalationActive) && (
          <div
            aria-live="polite"
            className="arena-turn-pill rounded-full px-2.5 py-0.5 flex items-center justify-between gap-2"
          >
            <p className="text-[8.5px] font-bold text-[#FFFFFF] truncate flex-1">
              {isResolving && activeClash
                ? activeClash.clashWinner === 'PLAYER'
                  ? `CLASH WON • ${activeClash.mageBreakdown.summaryLine}`
                  : activeClash.clashWinner === 'OPPONENT'
                    ? `CLASH LOST • ${activeClash.mageBreakdown.summaryLine}`
                    : `CLASH DRAW • ${activeClash.mageBreakdown.summaryLine}`
                : duel.combatLog[0] ?? 'Escalation Active'}
            </p>
            {isResolving ? (
              <button
                type="button"
                data-testid="clash-continue-btn"
                onClick={handleContinueAfterClash}
                className="arena-lock-cta shrink-0 rounded-full px-2.5 py-[1.5px] text-[7.5px] font-black uppercase cursor-pointer active:scale-95"
              >
                Continue
              </button>
            ) : escalationActive ? (
              <span className="shrink-0 rounded-full px-1.5 py-[1px] bg-[#631107] border border-[#FFE08A]/60 text-[6.8px] font-black text-[#FFFFFF] uppercase whitespace-nowrap">
                T3 +2 WAR · +1 MAG · +2 SEN
              </span>
            ) : null}
          </div>
        )}

        <div className="arena-capsule-player rounded-[18px] px-2.5 py-1.5 flex flex-col gap-1">
          {/* Row 1: Rank Crest + Name/Title | Phase Pill (Amber/Violet) | Graveyard Skull */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <TimerRingBadge
                secondsLeft={secondsLeft}
                maxSeconds={isPreMatch ? PRE_MATCH_SECONDS : TURN_TIMER_SECONDS}
                active={isPlanning || isPreMatch}
                tone="cyan"
              >
                <RankCrestShield rank={player.rank} className="relative z-10 w-5 h-6" />
              </TimerRingBadge>
              <div className="min-w-0">
                <span className="block text-[10px] font-black text-[#FFFFFF] truncate leading-tight">
                  {is2v2 ? `${player.username} & ${duel.partnerName}` : player.username}
                </span>
                <span className="block text-[7.5px] font-bold text-[#99F6E4] truncate leading-none mt-0.5">
                  {playerRankTitle} · T{duel.turn} ({assignedCount}/3)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Phase Pill With Glowing Dot (Amber -> Violet) */}
              <div
                data-testid="phase-status-pill"
                className="rounded-full px-2 py-[3px] bg-[#07050F] border flex items-center gap-1 whitespace-nowrap"
                style={{
                  borderColor: isPhase2FlexDisplay
                    ? 'rgba(168, 85, 247, 0.72)'
                    : 'rgba(251, 191, 36, 0.65)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: isPhase2FlexDisplay ? '#A855F7' : '#FBBF24',
                    boxShadow: isPhase2FlexDisplay
                      ? '0 0 6px #A855F7'
                      : '0 0 6px #FBBF24',
                  }}
                />
                <span className="text-[7.5px] font-black tracking-wide text-[#FFFFFF]">
                  {isPhase2FlexDisplay ? 'Phase 2: Tactical Flex' : 'Phase 1: Clash'}
                </span>
              </div>

              {/* Player Graveyard Skull Medallion */}
              <button
                type="button"
                data-testid="player-graveyard-btn"
                onClick={() => setGraveyardModalSide('PLAYER')}
                aria-label={`Player Graveyard ${duel.playerGraveyard.length} lost cards`}
                className={`arena-ao-well h-6 px-1.5 rounded-full border flex items-center gap-1 cursor-pointer active:scale-95 ${
                  playerGraveBounce
                    ? 'animate-grave-bounce border-[#FF4D5A]'
                    : 'border-[#2DD4BF]/40'
                }`}
              >
                <GraveyardSkullIcon className="w-3 h-3" />
                <span className="text-[8.5px] font-black text-[#FFFFFF] tabular-nums">
                  {duel.playerGraveyard.length}
                </span>
              </button>
            </div>
          </div>

          {/* Row 2: Player 12-Notch Core HP Conduit | Reserve Pill | Bronze-Gold END TURN Pill */}
          <div className="flex items-center justify-between gap-2">
            <HpArcGauge
              hp={displayedPlayerHp}
              maxHp={duel.playerMaxHp}
              side="player"
              shield={duel.playerShield}
              awakened={playerAwakened}
              hitFlash={playerHit}
              coreDelta={activeClash?.totalCoreDamageToPlayer ?? 0}
              healFlash={coreHealFlash}
              compactWidthClass="flex-1 max-w-[178px]"
            />

            <div className="flex items-center gap-1.5 shrink-0">
              {!is2v2 && (
                <span
                  data-testid="reserve-pool-badge"
                  className="arena-ao-well h-7 px-2 rounded-full border border-white/10 flex items-center justify-center text-[7.5px] font-black text-[#2DD4BF] tabular-nums whitespace-nowrap"
                >
                  R{activeReserveCount}
                </span>
              )}

              <div className="flex flex-col items-center">
                <button
                  type="button"
                  data-testid="end-phase-btn"
                  disabled={!readyToEndPhase}
                  onClick={handleEndPhase}
                  className={`shrink-0 h-7 px-3.5 rounded-full font-black text-[9.5px] tracking-[0.07em] uppercase transition-transform active:scale-95 whitespace-nowrap ${
                    readyToEndPhase
                      ? 'cursor-pointer arena-lock-cta animate-end-turn-ready'
                      : 'cursor-not-allowed arena-lock-cta-disabled opacity-75'
                  }`}
                >
                  {isPlanning ? 'END TURN' : 'LOCKED'}
                </button>
                {isPhase2FlexDisplay && (
                  <span className="mt-[1px] text-[6px] font-bold text-[#D8B4FE] tracking-wide whitespace-nowrap leading-none">
                    Swap · Tribute · Hold
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ZONE 4 (~30%): PHASE 2 FLEX 2-CARD DARK-GLASS TRAY + 3-CARD FANNED HAND */}
      <div
        aria-label="Player card hand"
        data-testid="player-hand"
        className={`arena-hand-tray relative shrink-0 w-full flex flex-col justify-end overflow-visible ${
          is2v2 ? 'h-[214px]' : 'h-[194px]'
        }`}
      >
        {/* Phase 2 Tactical Flex 2-Card Strip (SWAP / TRIBUTE / HOLD) */}
        <div
          data-testid="flex-reserve-tray"
          className="mx-2 mb-0.5 rounded-[14px] px-2 py-1 bg-[#080613]/92 border border-white/12 flex items-center justify-between gap-1.5"
          style={{ boxShadow: '0 3px 10px rgba(0, 0, 0, 0.7)' }}
        >
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-[6.8px] font-black tracking-wider text-[#C084FC] uppercase shrink-0">
              FLEX ({duel.playerReserve.length})
            </span>
            {flexCards.length === 0 ? (
              <span className="text-[7px] font-bold text-[#64748B] truncate">
                Reserve empty
              </span>
            ) : (
              flexCards.map((fc) => {
                const isFlexSelected = selectedFlexCardId === fc.id;
                return (
                  <button
                    key={fc.id}
                    type="button"
                    disabled={!isPlanning}
                    onClick={() =>
                      setSelectedFlexCardId((cur) => (cur === fc.id ? null : fc.id))
                    }
                    className={`rounded-lg px-1.5 py-[2px] border text-left cursor-pointer transition-transform active:scale-95 max-w-[82px] ${
                      isFlexSelected
                        ? 'bg-[#2E1065] border-[#FFE08A] scale-[1.03]'
                        : 'bg-[#120D24] border-white/15'
                    }`}
                  >
                    <span className="block text-[6.8px] font-black text-white truncate leading-tight">
                      {fc.name.split(',')[0]}
                    </span>
                    <span className="block text-[6px] font-bold text-[#93C5FD] tabular-nums leading-none">
                      A{fc.atk} · D{fc.def} · {fc.currentHp}H
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="flex-swap-btn"
              disabled={!isPlanning || flexCards.length === 0}
              onClick={handleFlexSwap}
              className="rounded-full px-2 py-[2.5px] bg-[#162038] border border-[#38BDF8]/65 text-[6.8px] font-black text-[#E0F2FE] uppercase cursor-pointer active:scale-95 disabled:opacity-40"
            >
              SWAP
            </button>
            <button
              type="button"
              data-testid="flex-tribute-btn"
              disabled={!isPlanning || flexCards.length === 0}
              onClick={handleFlexTribute}
              className="rounded-full px-2 py-[2.5px] bg-[#0B2E26] border border-[#34D399]/65 text-[6.8px] font-black text-[#A7F3D0] uppercase cursor-pointer active:scale-95 disabled:opacity-40"
            >
              TRIBUTE
            </button>
            <button
              type="button"
              data-testid="flex-hold-btn"
              disabled={!isPlanning}
              onClick={handleFlexHold}
              className="rounded-full px-2 py-[2.5px] bg-[#24163D] border border-[#A855F7]/65 text-[6.8px] font-black text-[#F3E8FF] uppercase cursor-pointer active:scale-95 disabled:opacity-40"
            >
              HOLD
            </button>
          </div>
        </div>

        {is2v2 && (
          <div className="shrink-0 h-[22px] px-2.5 flex items-center justify-between gap-1">
            <div className="flex items-center gap-1" role="tablist" aria-label="Duo Hand Switcher">
              <button
                type="button"
                role="tab"
                data-testid="tab-my-hand"
                aria-selected={activeHandTab === 'PLAYER'}
                onClick={() => setActiveHandTab('PLAYER')}
                className={`rounded-full px-2 py-[1.5px] text-[7.5px] font-black uppercase cursor-pointer border ${
                  activeHandTab === 'PLAYER'
                    ? 'bg-[#062623] border-[#2DD4BF] text-[#FFFFFF]'
                    : 'bg-[#07070C]/85 border-white/15 text-[#94A3B8]'
                }`}
              >
                MY ({duel.playerHand.length}) · R{duel.playerReserve.length}
              </button>
              <button
                type="button"
                role="tab"
                data-testid="tab-partner-hand"
                aria-selected={activeHandTab === 'PARTNER'}
                onClick={() => setActiveHandTab('PARTNER')}
                className={`rounded-full px-2 py-[1.5px] text-[7.5px] font-black uppercase cursor-pointer border ${
                  activeHandTab === 'PARTNER'
                    ? 'bg-[#2E1065] border-[#A855F7] text-[#FFFFFF]'
                    : 'bg-[#07070C]/85 border-white/15 text-[#94A3B8]'
                }`}
              >
                {duel.partnerName} ({duel.partnerHand.length}) · R{duel.partnerReserve.length}
              </button>
            </div>

            <div className="flex items-center gap-1">
              {STRATEGY_PINGS.map((ping) => {
                const active = duel.activePings.includes(ping.id);
                return (
                  <button
                    key={ping.id}
                    type="button"
                    data-testid={`ping-${ping.id}`}
                    disabled={!isPlanning}
                    onClick={() => handleSendPing(ping.id)}
                    className={`rounded-full px-1.5 py-[1.5px] text-[6.8px] font-black uppercase cursor-pointer border ${
                      active
                        ? 'bg-[#3A1D06] border-[#FFB84D] text-[#FFFFFF]'
                        : 'bg-[#07070C]/85 border-white/15 text-[#94A3B8]'
                    }`}
                  >
                    {ping.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {showOfferAction && selectedHandCard && (
          <div className="absolute -top-6 right-2 z-40">
            <button
              type="button"
              data-testid="offer-to-leader-btn"
              onClick={handleOfferSelectedCard}
              className="rounded-full px-2.5 py-0.5 bg-gradient-to-r from-[#0F766E] to-[#7C3AED] border border-[#2DD4BF] text-[8px] font-black text-white uppercase cursor-pointer active:scale-95"
            >
              OFFER {selectedHandCard.name.split(',')[0]} → {getNativeRoleSlot(selectedHandCard)} (+1)
            </button>
          </div>
        )}

        <div className="flex-1 flex items-end justify-center -space-x-2 pb-1.5 pt-1 px-2 overflow-visible">
          {visibleHandCards.map((card, idx, arr) => {
            const assignedRole = isCardAssignedToSlot(duel.playerSlots, card.id);
            const isSelected = isPlanning && duel.selectedHandCardId === card.id && !assignedRole;
            const center = (arr.length - 1) / 2;
            const delta = idx - center;
            const rotDeg = isSelected ? 0 : Math.round(delta * 4);
            const dropPx = isSelected ? 0 : Math.round(Math.abs(delta) * 4);
            const nativeRole = getNativeRoleSlot(card);

            return (
              <button
                key={card.id}
                type="button"
                data-testid={`hand-card-${idx}`}
                disabled={!isPlanning}
                aria-label={`${card.name} ${nativeRole} ATK ${card.atk} DEF ${card.def} HP ${card.currentHp}`}
                aria-pressed={isSelected}
                onClick={() => handleCardTap(card.id)}
                className={`relative cursor-pointer text-left transition-transform duration-150 ${
                  isSelected ? 'z-30' : ''
                } ${assignedRole ? 'opacity-45 translate-y-[6px]' : ''}`}
                style={{
                  zIndex: isSelected ? 35 : 10 + idx,
                  transform: assignedRole
                    ? 'translateY(6px) scale(0.88)'
                    : isSelected
                      ? undefined
                      : `rotate(${rotDeg}deg) translateY(${dropPx}px)`,
                }}
              >
                <RpgCard
                  name={card.name}
                  rarity={card.rarity}
                  atk={card.atk}
                  def={card.def}
                  hp={card.currentHp}
                  maxHp={card.maxHp}
                  special={card.special}
                  penaltyTag={card.penaltyTag}
                  mythicPenalty={card.mythicPenalty}
                  upgradeLevel={card.upgradeLevel}
                  artSourceName={card.artSourceName}
                  foil={player.equippedFoil}
                  size="hand"
                  selected={isSelected}
                />
                {assignedRole && (
                  <span className="pointer-events-none absolute inset-x-1 top-1/2 -translate-y-1/2 z-30 rounded-full bg-[#030305]/95 border border-[#2DD4BF]/85 py-[2px] text-center text-[6px] font-black tracking-wider text-[#FFFFFF] uppercase">
                    {assignedRole}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* GRAVEYARD INSPECTION OVERLAY */}
      {graveyardModalSide && (
        <GraveyardOverlay
          title={
            graveyardModalSide === 'PLAYER'
              ? is2v2
                ? `${duel.playerName} & ${duel.partnerName} Graveyard`
                : `${duel.playerName} Graveyard`
              : `${duel.opponentName} Graveyard`
          }
          entries={
            graveyardModalSide === 'PLAYER' ? duel.playerGraveyard : duel.opponentGraveyard
          }
          onClose={() => setGraveyardModalSide(null)}
        />
      )}

      {/* VICTORY / DEFEAT FULL-BLEED TAKEOVER */}
      {duel.phase === 'DUEL_END' && (
        <div
          data-testid="victory-screen"
          className="absolute inset-0 z-50 flex flex-col justify-between px-3.5 pt-2.5 pb-2.5 overflow-hidden animate-window-enter"
          style={{
            background: isVictory
              ? 'radial-gradient(circle at 50% 88%, #9A3412 0%, rgba(190,24,93,0.34) 36%, transparent 66%), radial-gradient(circle at 50% 24%, #5B21B6 0%, #2E1065 46%, #090514 100%)'
              : 'radial-gradient(circle at 50% 85%, #7F1D1D 0%, rgba(153,27,27,0.36) 40%, transparent 70%), radial-gradient(circle at 50% 22%, #3B0764 0%, #19092F 50%, #070410 100%)',
          }}
        >
          {/* TOP WINNER PROFILE STRIP + 3 COMPACT DARK-GLASS PILLS */}
          <div className="relative z-10 arena-capsule-player rounded-[18px] p-2.5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#090612] border border-white/15 flex items-center justify-center shrink-0">
                  {isVictory || isDraw ? (
                    <RankCrestShield rank={postPlayer.rank} className="w-6 h-6" />
                  ) : (
                    <VexBossCrestSvg className="w-6 h-6" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-black text-white truncate leading-tight">
                      {isVictory || isDraw ? postPlayer.username : duel.opponentName}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-[1px] text-[8px] font-black uppercase tracking-wider shrink-0 ${
                        isVictory
                          ? 'bg-[#14532D] border border-[#34D399]/60 text-[#A7F3D0]'
                          : isDraw
                            ? 'bg-[#1E293B] border border-[#94A3B8]/50 text-[#E2E8F0]'
                            : 'bg-[#450A0A] border border-[#F87171]/60 text-[#FECACA]'
                      }`}
                    >
                      {isVictory ? (isFinalTrial ? 'ASCENDED' : 'WINNER') : isDraw ? 'DRAW' : 'VICTOR'}
                    </span>
                  </div>
                  <p className="text-[10px] font-bold text-[#CBD5E1] truncate leading-tight mt-0.5">
                    {isVictory || isDraw
                      ? `${postPlayer.wins}W · ${postPlayer.losses}L · ${getRankTierInfo(postPlayer.rank).title} vs ${duel.opponentName}`
                      : `vs ${postPlayer.username} (${postPlayer.wins}W · ${postPlayer.losses}L) · ${duel.opponentRankLabel}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Victory Screen"
                className="w-7 h-7 rounded-full bg-[#090612]/90 border border-white/15 flex items-center justify-center text-white/80 hover:text-white cursor-pointer shrink-0"
              >
                <CloseRuneIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div className="rpg-liquid-glass rounded-xl px-2 py-1 flex items-center justify-between">
                <span className="text-[8.5px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Win Rate
                </span>
                <span className="text-[11px] font-black text-white tabular-nums">
                  {winRatePct}%
                </span>
              </div>
              <div className="rpg-liquid-glass rounded-xl px-2 py-1 flex items-center justify-between">
                <span className="text-[8.5px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Streak
                </span>
                <span className="text-[11px] font-black text-[#FDE68A] tabular-nums">
                  {postPlayer.streak}
                </span>
              </div>
              <div className="rpg-liquid-glass rounded-xl px-2 py-1 flex items-center justify-between">
                <span className="text-[8.5px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Points
                </span>
                <span className="text-[11px] font-black text-[#67E8F9] tabular-nums">
                  {postPlayer.rp} RP
                </span>
              </div>
            </div>
          </div>

          {/* CENTER LARGE TILTED BEST MATCH CARD SHOWCASE */}
          <div className="relative flex flex-col items-center justify-center py-0.5">
            {/* Class-colored radial glow (zero blur) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[280px] h-[250px] rounded-full"
              style={{ background: bestCardRadialGlow }}
            />

            <div className="relative w-[264px] h-[226px] flex items-center justify-center">
              <LaurelWreathSvg className="pointer-events-none w-[258px] h-[182px] opacity-85" />
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute bottom-1 inset-x-0 text-center text-[10px] font-black tracking-[0.28em] uppercase text-white/25"
              >
                BEST MATCH CARD
              </span>
              {bestCard && (
                <div className="relative z-10 -rotate-3">
                  <RpgCard
                    name={bestCard.name}
                    rarity={bestCard.rarity}
                    atk={bestCard.atk}
                    def={bestCard.def}
                    hp={bestCard.currentHp}
                    maxHp={bestCard.maxHp}
                    special={bestCard.special}
                    penaltyTag={bestCard.penaltyTag}
                    mythicPenalty={bestCard.mythicPenalty}
                    upgradeLevel={bestCard.upgradeLevel}
                    artSourceName={bestCard.artSourceName}
                    foil={postPlayer.equippedFoil}
                    size="pack"
                  />
                </div>
              )}
            </div>
          </div>

          {/* COMPACT MATCH SUMMARY ROWS */}
          <div className="relative z-10 flex flex-col gap-1">
            <div className="rpg-liquid-glass rounded-xl px-3 py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrophySolidIcon className="w-4 h-4 shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-white/90 leading-tight">
                    {isFinalTrial
                      ? 'Pantheon Trial RP & Rank'
                      : is2v2
                        ? 'Team RP & Cores'
                        : 'Rank Points & Cores'}
                  </span>
                  <span className="text-[8.5px] font-bold text-[#94A3B8] leading-tight">
                    {getRankTierInfo(postPlayer.rank).title}
                    {duel.rpBreakdown?.upsetBonus ? ' · Upset Bonus' : ''}
                    {(duel.rpBreakdown?.streakBonus ?? 0) > 0
                      ? ` · Streak +${duel.rpBreakdown?.streakBonus}`
                      : ''}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[11.5px] font-black tabular-nums">
                <span className="inline-flex items-center gap-1 text-[#FDE68A]">
                  <CoreCoinIcon className="w-3.5 h-3.5" /> +{coresEarned}
                </span>
                <span className="text-white/40">•</span>
                <span
                  data-testid="victory-rp-delta"
                  className={
                    duel.rpReward > 0
                      ? 'text-[#34D399]'
                      : duel.rpReward < 0
                        ? 'text-[#FCA5A5]'
                        : 'text-[#CBD5E1]'
                  }
                >
                  {rpSigned} RP
                </span>
              </div>
            </div>

            <div className="rpg-liquid-glass rounded-xl px-3 py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HeartSolidIcon className="w-4 h-4 shrink-0" />
                <span className="text-[11px] font-bold text-white/90">
                  {is2v2 ? 'Team Core HP Remaining' : 'Core HP Remaining'}
                </span>
              </div>
              <span className="text-[11px] font-black text-white tabular-nums">
                {duel.playerHp} / {duel.playerMaxHp}
              </span>
            </div>

            <div className="rpg-liquid-glass rounded-xl px-3 py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HammerSolidIcon className="w-4 h-4 shrink-0" />
                <span className="text-[11px] font-bold text-white/90">Core Damage dealt</span>
              </div>
              <span className="text-[11px] font-black text-[#FDBA74] tabular-nums">
                {duel.totalDamageDealt}
              </span>
            </div>

            <div className="rpg-liquid-glass rounded-xl px-3 py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldSolidIcon className="w-4 h-4 shrink-0" />
                <span className="text-[11px] font-bold text-white/90">Core Damage taken</span>
              </div>
              <span className="text-[11px] font-black text-[#93C5FD] tabular-nums">
                {duel.totalDamageTaken}
              </span>
            </div>

            <div className="rpg-liquid-glass rounded-xl px-3 py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SkullSolidIcon className="w-4 h-4 shrink-0" />
                <span className="text-[11px] font-bold text-white/90">
                  {duel.playerGraveyard.length > 0 ? 'Graveyard losses' : 'Deployed vessels'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center -space-x-1">
                  {summaryCards.slice(0, 4).map((c) => (
                    <span
                      key={c.id}
                      className="w-3 h-4 rounded-[3px] border border-white/60 inline-block"
                      style={{
                        background:
                          c.rarity === 'SHADOW'
                            ? '#18181B'
                            : c.special === 'Shield'
                              ? '#1D7FE0'
                              : c.special === 'Pierce' || c.special === 'Double Attack'
                                ? '#EA580C'
                                : '#9333EA',
                      }}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-black text-white tabular-nums">
                  {duel.playerGraveyard.length > 0
                    ? duel.playerGraveyard.length
                    : duel.playedCards.length}
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex flex-col gap-1.5 pt-0.5">
            {isVictory && duel.extractedShadow ? (
              <button
                type="button"
                data-testid="arise-extract-btn"
                onClick={() => setDuel((cur) => triggerAriseShatter(cur))}
                className="w-full h-10 rounded-full bg-gradient-to-r from-[#27272A] via-[#09090B] to-[#3F3F46] border border-[#E4E4E7]/75 text-[11px] font-black tracking-[0.16em] text-[#F4F4F5] uppercase cursor-pointer active:scale-[0.98] transition-transform"
              >
                ARISE · EXTRACT SHADOW ({duel.extractedShadow.name})
              </button>
            ) : isVictory ? (
              <p className="text-center text-[9.5px] font-bold text-[#E2E8F0]/80">
                {sovereignsEchoEquipped
                  ? 'Sovereign’s Echo: No unextracted enemy vessel destroyed this duel.'
                  : 'Equip Sovereign’s Echo in Passive Skills to extract defeated enemies.'}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onNotice(
                    isVictory
                      ? `Shared Victory vs ${duel.opponentName} (+${duel.coresReward + duel.mvpBonusCores} Cores)!`
                      : 'Shared Coliseum match recap!',
                  );
                }}
                className="h-9 rounded-full bg-[#1B0733]/85 border border-white/25 text-xs font-extrabold text-white cursor-pointer active:scale-[0.98]"
              >
                Share
              </button>

              {isVictory ? (
                <button
                  type="button"
                  onClick={() => {
                    onNotice(
                      `Victory claimed! +${coresEarned} Cores · ${rpSigned} RP`,
                    );
                    onClose();
                  }}
                  className="h-9 rounded-full bg-white text-[#3B0D5C] text-xs font-black cursor-pointer active:scale-[0.98]"
                >
                  {isFinalTrial ? 'Enter Pantheon' : 'Claim Victory'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRestart}
                  className="h-9 rounded-full bg-white text-[#450A0A] text-xs font-black cursor-pointer active:scale-[0.98]"
                >
                  Retry Duel
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ARISE SHATTER -> GREY DRAIN TORN-PAPER REVEAL */}
      {duel.phase === 'ARISE_SHATTER' && (
        <div className="absolute inset-0 z-50 bg-[#080414]/95 flex flex-col items-center justify-center gap-3 text-center">
          {duel.extractedShadow && (
            <TornPaperRip
              direction="left-to-right"
              tone="cream"
              roughness={72}
              durationMs={800}
              fromSlot={
                <RpgCard
                  name={duel.extractedShadow.name}
                  rarity="COMMON"
                  atk={duel.extractedShadow.atk}
                  def={duel.extractedShadow.def}
                  hp={duel.extractedShadow.hp}
                  special={duel.extractedShadow.special}
                  artSourceName={duel.extractedShadow.artSourceName}
                  size="clash"
                  drained
                />
              }
              toSlot={
                <RpgCard
                  name={duel.extractedShadow.name}
                  rarity="SHADOW"
                  atk={duel.extractedShadow.atk}
                  def={duel.extractedShadow.def}
                  hp={duel.extractedShadow.hp}
                  special={duel.extractedShadow.special}
                  penaltyTag="FROZEN -20%"
                  artSourceName={duel.extractedShadow.artSourceName}
                  foil={player.equippedFoil}
                  size="clash"
                />
              }
            />
          )}
          <p className="text-xs font-black tracking-[0.22em] text-[#E4E4E7] uppercase">
            Extracting Shadow Vessel...
          </p>
        </div>
      )}

      {/* ARISE EXTRACTED: MONOCHROME JAGGED SHADOW CARD + EQUIP SHADOW */}
      {duel.phase === 'ARISE_EXTRACTED' && duel.extractedShadow && (
        <div
          data-testid="arise-extracted-modal"
          className="absolute inset-0 z-50 flex flex-col items-center justify-center p-4 text-center gap-4 animate-window-enter"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(82,82,91,0.45), rgba(5,5,7,0.98) 72%)',
          }}
        >
          <span className="text-xs font-black tracking-[0.22em] text-[#E4E4E7] uppercase">
            Shadow Extracted · Sovereign&apos;s Echo
          </span>
          <div className="animate-arise-erupt">
            <RpgCard
              name={duel.extractedShadow.name}
              rarity="SHADOW"
              atk={duel.extractedShadow.atk}
              def={duel.extractedShadow.def}
              hp={duel.extractedShadow.hp}
              special={duel.extractedShadow.special}
              penaltyTag="FROZEN -20%"
              artSourceName={duel.extractedShadow.artSourceName}
              foil={player.equippedFoil}
              size="carousel"
            />
          </div>
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              data-testid="equip-extracted-shadow-btn"
              onClick={async () => {
                const extracted = duel.extractedShadow!;
                if (!player.deckSlots.includes(extracted.id)) {
                  try {
                    const res = await updateServerDeckSlot({
                      action: 'toggle',
                      cardId: extracted.id,
                      preferredSlotIdx: 0,
                      currentPlayer: player,
                    });
                    setPlayer(res.player);
                  } catch {
                    // Server already persists extracted shadow in arsenal
                  }
                }
                onNotice(`Shadow Extracted & Equipped: ${extracted.name}`);
                onClose();
              }}
              className="rounded-full px-5 h-11 bg-gradient-to-r from-[#27272A] to-[#09090B] border border-[#E4E4E7]/75 text-xs font-black tracking-wider text-white uppercase cursor-pointer"
            >
              Equip Shadow
            </button>
            <button
              type="button"
              onClick={() => {
                const extracted = duel.extractedShadow!;
                onNotice(`Stored Shadow: ${extracted.name} in Arsenal`);
                onClose();
              }}
              className="rounded-full px-5 h-11 bg-[#18181B]/90 border border-white/25 text-xs font-bold text-[#E4E4E7] uppercase cursor-pointer"
            >
              Store &amp; Exit
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
