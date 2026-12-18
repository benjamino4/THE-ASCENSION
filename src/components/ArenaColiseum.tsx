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
  type DuelSkillActivationRecord,
  type GraveyardEntry,
  type RoleSlot,
} from '../arenaEngine';
import { simulateDeterministicTurn } from '../gameCore';
import {
  applyCardDamageAndDestruction,
  applyColiseumOutcome,
  completeFinalTrial,
  extractAndEquipShadow,
  formatSkillCooldownDuration,
  getAllDynamicSkillsForPlayer,
  getRankTierInfo,
  type ArenaMode,
  type DynamicSkillDef,
  type MatchmakingOpponentInfo,
  type PlayerState,
  type SkillBoostStat,
} from '../gameState';
import {
  MISSING_API_BASE_ERROR,
  activateServerSkill,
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
  AscendedEngravedWatermarkSvg,
  AscendedResultCrestSvg,
  ChannelEyeIcon,
  CloseRuneIcon,
  CoreCoinIcon,
  GraveyardSkullIcon,
  GuardShieldIcon,
  HammerSolidIcon,
  HeartSolidIcon,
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
import { ArenaSkillBubbles, SkillActivationFxOverlay } from './ArenaSkillBubbles';
import { ArenaSkillBubbles, SkillActivationFxOverlay } from './ArenaSkillBubbles';

type SpiritAnimState = 'idle' | 'lunge' | 'guard' | 'cast' | 'hit' | 'shatter';

interface ArenaColiseumProps {
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  mode?: ArenaMode;
  fromScenario?: boolean;
  isFinalTrial?: boolean;
  botId?: string;
  opponent?: MatchmakingOpponentInfo;
  matchedBattle?: {
    battleId: string;
    seed: string;
    nonce: string;
    duel: unknown;
    lobbyId?: string;
  };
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
  highlightLabel?: string;
}> = ({ role, highlighted, highlightLabel }) => {
  const meta = ROLE_META[role];
  const Icon = meta.Icon;

  return (
    <div
      className="relative w-[78px] h-[102px] rounded-[11px] flex flex-col items-center justify-between py-2 px-1.5 overflow-hidden transition-transform"
      style={{
        background: highlighted
          ? meta.wellGlow
          : 'linear-gradient(168deg, rgba(16, 15, 24, 0.56) 0%, rgba(7, 7, 13, 0.78) 100%)',
        border: highlighted
          ? `1.5px solid ${meta.rimAccent}`
          : '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow:
          'inset 0 2px 6px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
      }}
    >
      <svg
        viewBox="0 0 74 96"
        fill="none"
        className="pointer-events-none absolute inset-[3px] w-[calc(100%-6px)] h-[calc(100%-6px)]"
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="72"
          height="94"
          rx="8"
          fill="#040409"
          fillOpacity="0.42"
          stroke={highlighted ? meta.rimAccent : '#FFFFFF'}
          strokeOpacity={highlighted ? '0.45' : '0.07'}
          strokeWidth="1"
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center gap-1 pt-1">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center bg-[#06060C]/85 border border-white/10"
          style={{
            boxShadow: 'inset 0 1.5px 3px rgba(0, 0, 0, 0.85)',
          }}
        >
          <Icon className="w-4 h-4 opacity-85" />
        </div>
        {highlighted && (
          <span
            className={`text-[5.5px] font-black tracking-wider uppercase leading-none ${
              highlightLabel === 'PERFECT FIT' ? 'text-[#FDE68A]' : 'text-[#FFFFFF]'
            }`}
          >
            {highlightLabel ?? 'PLACE'}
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

const LivingBoardCardDisplay: React.FC<{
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

  const livingState: 'idle' | 'attack' | 'hit' | 'cast' =
    animState === 'hit' || clashFx?.hitFlashCrimson
      ? 'hit'
      : animState === 'lunge'
        ? 'attack'
        : animState === 'cast'
          ? 'cast'
          : 'idle';

  return (
    <div
      className={`relative flex flex-col items-center ${clashFx?.outerClass ?? ''}`}
      style={clashFx?.outerStyle}
    >
      {/* Floating Buff Plaque Above Card */}
      {clashFx?.buffLabel && (
        <span className="pointer-events-none absolute -top-4 z-35 rounded-full px-1.5 py-[1px] bg-[#1E1038] border border-[#E9D5FF] text-[5.8px] font-black tracking-wider text-[#FFFFFF] uppercase whitespace-nowrap">
          {clashFx.buffLabel}
        </span>
      )}

      {/* Floating -X HP Damage Pop on Hit */}
      {Boolean(clashFx?.hitFlashCrimson) && (clashFx?.damageDelta ?? 0) > 0 && (
        <span className="pointer-events-none absolute -top-4 right-0 z-40 rounded-full px-1.5 py-[1px] bg-[#7F1D1D] border border-[#FCA5A5] text-[7.5px] font-black text-white tabular-nums animate-float-dmg">
          -{clashFx?.damageDelta} HP
        </span>
      )}

      {/* Static Low-Opacity Afterimage Trail Behind Lunging Card */}
      {clashFx?.lungeAfterimage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25"
          style={{
            transform: clashFx.lungeAfterimageOffset ?? 'translate3d(-14px, 16px, 0) scale(0.94)',
          }}
        >
          <RpgCard
            cardId={card.id}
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
            starTier={card.starTier}
            artSourceName={card.artSourceName}
            artMotifKey={card.artMotifKey}
            size="slot"
            suppressHalo
          />
        </div>
      )}

      {/* Ground Contact Oval Shadow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-[66px] h-[9px] rounded-full bg-[#020106]/85"
      />

      {/* Living Card Frame With Zoomed Breathing / Attacking / Hit Artwork */}
      <div className={`relative z-10 ${clashFx?.innerClass ?? ''}`}>
        <RpgCard
          cardId={card.id}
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
          starTier={card.starTier}
          artSourceName={card.artSourceName}
          artMotifKey={card.artMotifKey}
          size="slot"
          drained={card.defeated}
          livingState={livingState}
          suppressHalo={side === 'OPPONENT'}
        />

        {clashFx?.shatteringNow && (
          <div className="pointer-events-none absolute -inset-3 z-30 flex flex-col items-center justify-center">
            <ShatterShardsBurstSvg className="w-[84px] h-[94px]" />
            <span className="rounded-full px-1.5 py-[1px] bg-[#030305] border border-[#FF4D5A] text-[5.8px] font-black tracking-wider text-[#FECACA] uppercase">
              GRAVEYARD
            </span>
          </div>
        )}
      </div>

      {/* Role / Off-Role / Replace Tag Cleanly Beneath Card (Zero Card Overlap) */}
      {subLabel ? (
        <span className="relative z-20 mt-1 rounded-full px-1.5 py-[1px] bg-[#051B1E]/95 border border-[#2DD4BF]/70 text-[5.2px] font-black tracking-wider text-[#CCFBF1] uppercase leading-none whitespace-nowrap">
          {subLabel}
        </span>
      ) : getNativeRoleSlot(card) !== role && card.rarity !== 'SHADOW' ? (
        <span className="relative z-20 mt-1 rounded-full px-1.5 py-[1px] bg-[#0B0714]/90 border border-white/20 text-[5px] font-bold tracking-wider text-white/75 uppercase leading-none whitespace-nowrap">
          Off-Role
        </span>
      ) : (
        <span className="sr-only">{role}</span>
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
  highlightLabel?: string;
  flipReady: boolean;
  resolvedCard?: ArenaCard | null;
  clashFx?: SocketClashVisualProps;
  onTap: () => void;
}> = ({
  role,
  card,
  lockedSurvivor,
  canReplaceSurvivor,
  phase,
  highlighted,
  highlightLabel,
  flipReady,
  resolvedCard,
  clashFx,
  onTap,
}) => {
  const meta = ROLE_META[role];

  if (phase === 'REVEAL' || phase === 'CLASH_RESOLVE') {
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

    if (!resolvedCard) {
      return (
        <div
          data-testid={`player-slot-${role}`}
          className="relative flex flex-col items-center"
        >
          <CarvedEmptySocketWell role={role} highlighted={false} />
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
          <LivingBoardCardDisplay
            side="PLAYER"
            role={role}
            card={resolvedCard}
            clashFx={clashFx}
          />
        ) : (
          <div className="flex flex-col items-center">
            <ArenaHiddenCardBackSvg side="player" className="w-[78px] h-[102px]" />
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
        aria-label={`${role} survivor ${card.name} with ${card.currentHp} HP${canReplaceSurvivor ? '. Tap to replace or remove.' : ' on board.'}`}
        className={`relative flex flex-col items-center cursor-pointer transition-transform ${
          highlighted ? 'scale-[1.06]' : ''
        }`}
      >
        <LivingBoardCardDisplay
          side="PLAYER"
          role={role}
          card={card}
          subLabel={highlighted && canReplaceSurvivor ? (highlightLabel === 'PERFECT FIT' ? 'PERFECT REPLACE' : 'TAP REPLACE') : undefined}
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
          ? `${role} socket assigned ${card.name} face-down. Tap to remove or replace.`
          : `${role} socket empty. Tap to assign selected card.`
      }
      className={`relative flex flex-col items-center cursor-pointer transition-transform active:scale-95 ${
        highlighted ? 'scale-[1.06]' : ''
      }`}
    >
      {card ? (
        <div className="relative flex flex-col items-center">
          <ArenaHiddenCardBackSvg side="player" className="w-[78px] h-[102px]" />
          <span
            className="mt-1 rounded-full px-1.5 py-[1px] bg-[#07070D]/95 border text-[5.2px] font-black tracking-wider text-[#FFFFFF] uppercase max-w-[76px] truncate leading-none"
            style={{ borderColor: meta.plaqueBorder }}
          >
            {role.slice(0, 3)} · {card.name.split(',')[0]}
            {getNativeRoleSlot(card) !== role && card.rarity !== 'SHADOW' ? ' (Off-Role)' : ''}
          </span>
        </div>
      ) : (
        <CarvedEmptySocketWell role={role} highlighted={highlighted} highlightLabel={highlightLabel} />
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
  revealedCard?: ArenaCard | null;
  clashFx?: SocketClashVisualProps;
}> = ({ role, phase, lockedSurvivorCard, lockedSurvivor, flipReady, revealedCard, clashFx }) => {
  const meta = ROLE_META[role];
  const isRevealOrClash = phase === 'REVEAL' || phase === 'CLASH_RESOLVE';

  if (isRevealOrClash) {
    if (clashFx?.showCrackedEmpty) {
      return (
        <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
          <CrackedEmptySocket roleLabel={role} />
        </div>
      );
    }

    if (!revealedCard) {
      return (
        <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
          <CarvedEmptySocketWell role={role} highlighted={false} />
        </div>
      );
    }

    const revealed = phase === 'CLASH_RESOLVE' || flipReady || lockedSurvivor;

    return (
      <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
        {revealed ? (
          <LivingBoardCardDisplay
            side="OPPONENT"
            role={role}
            card={revealedCard}
            clashFx={clashFx}
          />
        ) : (
          <div className="flex flex-col items-center">
            <ArenaHiddenCardBackSvg side="opponent" className="w-[78px] h-[102px]" />
          </div>
        )}
      </div>
    );
  }

  if (lockedSurvivor && lockedSurvivorCard) {
    return (
      <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
        <LivingBoardCardDisplay side="OPPONENT" role={role} card={lockedSurvivorCard} />
      </div>
    );
  }

  return (
    <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
      <div className="relative flex flex-col items-center">
        <ArenaHiddenCardBackSvg side="opponent" className="w-[78px] h-[102px]" />
        <span
          className="mt-1 rounded-full px-1.5 py-[1px] border text-[5.2px] font-black tracking-wider text-[#FFFFFF] uppercase leading-none"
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
  if (!preCard) {
    return {};
  }
  const dmgDelta = postCard ? Math.max(0, preCard.currentHp - postCard.currentHp) : preCard.currentHp;
  const damaged = dmgDelta > 0;
  const defeated = Boolean(!postCard || postCard.defeated);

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
      className="absolute inset-0 z-50 bg-[#04020B]/88 flex items-center justify-center p-3.5 animate-window-enter"
      onClick={onClose}
    >
      {/* Rounded Dark-Glass Overlay With Liquid-Glass Depth (Zero Blur Filters) */}
      <div
        className="relative w-full max-w-[366px] rounded-[24px] bg-[#080614]/96 overflow-hidden flex flex-col p-3.5"
        style={{
          borderTop: '1.5px solid rgba(248, 250, 252, 0.36)',
          borderLeft: '1.5px solid rgba(167, 139, 250, 0.28)',
          borderRight: '1.5px solid rgba(244, 63, 94, 0.28)',
          borderBottom: '2px solid rgba(2, 1, 7, 0.96)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 18px 40px rgba(1, 0, 5, 0.94)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Meniscus Highlight + Subtle Drifting Caustic Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[6%] right-[18%] h-[2px] rounded-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.58) 0%, rgba(192,132,252,0.35) 55%, transparent 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="df-caustic-blob-a pointer-events-none absolute -top-8 -left-10 w-44 h-28 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(168, 85, 247, 0.28) 0%, rgba(56, 189, 248, 0.08) 55%, transparent 75%)',
          }}
        />
        <div
          aria-hidden="true"
          className="df-caustic-blob-b pointer-events-none absolute -bottom-10 -right-8 w-44 h-28 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(239, 68, 68, 0.24) 0%, rgba(168, 85, 247, 0.08) 55%, transparent 75%)',
          }}
        />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between pb-2.5 border-b border-white/12">
          <div className="flex items-center gap-2.5">
            <GraveyardSkullIcon className="w-7 h-7 shrink-0" />
            <div>
              <h2 className="rpg-engraved-title text-[13.5px] font-black tracking-wider text-[#F8FAFC] uppercase leading-tight">
                {title}
              </h2>
              <p className="text-[10px] font-bold text-[#94A3B8]">
                {entries.length} shattered vessel{entries.length === 1 ? '' : 's'} · Swipe row
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(10);
              }
              onClose();
            }}
            aria-label="Close Graveyard"
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <CloseRuneIcon className="w-6.5 h-6.5" />
          </button>
        </div>

        {/* Horizontal Swipeable Glassy Row */}
        <div
          data-scrollable="true"
          className="relative z-10 mt-3 flex flex-row gap-3 overflow-x-auto snap-x snap-mandatory pb-2 items-stretch min-h-[196px]"
        >
          {entries.length === 0 ? (
            <div className="w-full flex flex-col items-center justify-center text-center px-4 py-6">
              <GraveyardSkullIcon className="w-12 h-12 opacity-45 mb-2" />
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
                  className="snap-center shrink-0 w-[132px] rounded-[16px] bg-[#0D091D]/92 p-2 flex flex-col justify-between gap-1.5 relative overflow-hidden"
                  style={{
                    borderTop: `1.5px solid ${roleRim}`,
                    borderLeft: '1px solid rgba(255,255,255,0.2)',
                    borderRight: '1px solid rgba(168,85,247,0.3)',
                    borderBottom: '2px solid rgba(2,1,7,0.95)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), 0 6px 14px rgba(0,0,0,0.65)',
                  }}
                >
                  {/* Diagonal Glassy Reflective Sheen */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-4 -left-4 w-[140%] h-12 -rotate-12"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, transparent 100%)',
                    }}
                  />

                  <div className="relative flex items-center justify-between text-[7.5px] font-black uppercase">
                    <span
                      className="rounded-full px-1.5 py-[1px] text-white"
                      style={{ backgroundColor: 'rgba(15, 23, 42, 0.85)', border: `1px solid ${roleRim}` }}
                    >
                      {entry.role.slice(0, 3)}
                    </span>
                    <span className="text-[#FDE68A] tabular-nums">Turn {entry.turnLost}</span>
                  </div>

                  {/* Mini Card Artwork Window */}
                  <div
                    className="relative w-full h-[84px] rounded-[10px] overflow-hidden border bg-[#05030B]"
                    style={{ borderColor: roleRim }}
                  >
                    <CardVectorIllustration
                      name={entry.card.artSourceName ?? entry.card.name}
                      special={entry.card.special}
                      rarity={entry.card.rarity}
                      artMotifKey={entry.card.artMotifKey}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1 right-1 rounded px-1 py-[1px] bg-[#450A0A]/95 border border-[#EF4444]/70 text-[6.5px] font-black text-[#FECACA] uppercase">
                      0 HP
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10.5px] font-black text-[#F8FAFC] truncate leading-tight">
                      {entry.card.name}
                    </p>
                    <p className="text-[8.5px] font-bold text-[#93C5FD] tabular-nums mt-0.5 truncate">
                      ATK {entry.card.atk} · DEF {entry.card.def}
                    </p>
                    <p className="mt-1 rounded-md bg-[#450A0A]/55 border border-[#EF4444]/35 px-1.5 py-0.5 text-[8px] font-semibold text-[#FCA5A5] leading-tight line-clamp-2">
                      {entry.causeOfDeath}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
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
  botId,
  opponent,
  matchedBattle,
  onClose,
  onNotice,
}) => {
  const shadowMonarchLevel = getPlayerSkillMonarchLevel(player);
  const sovereignsEchoEquipped = hasSovereignsEchoEquipped(player);
  const [duel, setDuel] = useState<ColiseumDuelState>(() => {
    if (matchedBattle?.duel) {
      return matchedBattle.duel as ColiseumDuelState;
    }
    return createInitialColiseumState(player.deck, {
      deckSlots: player.deckSlots,
      shadowMonarchLevel,
      mode,
      playerName: player.username,
      playerRank: player.rank,
      playerWinStreak: player.streak,
      isFinalTrial,
      opponentName: opponent?.name,
      opponentRank: opponent?.rank,
      opponentRankLabel: opponent
        ? `${opponent.rank}-RANK${opponent.type === 'BOT' ? ' BOT' : ''}`
        : undefined,
      unlimitedTurns: true,
    });
  });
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
  const [flexDrawerOpen, setFlexDrawerOpen] = useState<boolean>(false);
  const [planningSubPhase, setPlanningSubPhase] = useState<'CLASH' | 'FLEX'>('CLASH');
  const [coreHealFlash, setCoreHealFlash] = useState<boolean>(false);
  const [playerGraveBounce, setPlayerGraveBounce] = useState<boolean>(false);
  const [oppGraveBounce, setOppGraveBounce] = useState<boolean>(false);
  const [skillNowMs, setSkillNowMs] = useState<number>(() => Date.now());
  const [activatingSkillId, setActivatingSkillId] = useState<string | null>(null);
  const [activeSkillFx, setActiveSkillFx] = useState<DuelSkillActivationRecord | null>(null);
  const skillFxTimerRef = useRef<number | null>(null);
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
        if (matchedBattle?.battleId && matchedBattle.seed && matchedBattle.nonce && matchedBattle.duel) {
          serverSessionRef.current = {
            battleId: matchedBattle.battleId,
            seed: matchedBattle.seed,
            nonce: matchedBattle.nonce,
            lobbyId: matchedBattle.lobbyId,
          };
          setDuel(matchedBattle.duel as ColiseumDuelState);
          return;
        }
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
          mode === '2v2' && !botId && !opponent
            ? await createServer2v2Lobby({ fromScenario })
            : await startServerBattle({ mode, fromScenario, isFinalTrial, botId, opponent });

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
  }, [mode, fromScenario, isFinalTrial, botId, matchedBattle?.battleId]);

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
          const destroyedIds = nextDuel.playerGraveyard.map((g) => g.card.id);
          const destroyedSet = new Set(destroyedIds);
          const survivorMap = new Map<string, { id: string; currentHp: number; maxHp: number }>();
          const poolCards = [
            ...nextDuel.playerHand,
            ...nextDuel.playerReserve,
            ...ROLE_SLOTS.map((r) => nextDuel.playerSlots[r]).filter((c): c is ArenaCard => c !== null),
          ];
          for (const c of poolCards) {
            if (!destroyedSet.has(c.id)) {
              survivorMap.set(c.id, {
                id: c.id,
                currentHp: Math.max(0, c.currentHp),
                maxHp: Math.max(1, c.maxHp),
              });
            }
          }
          serverPlayer = applyCardDamageAndDestruction(
            serverPlayer,
            Array.from(survivorMap.values()),
            destroyedIds,
          );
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
        revealedPlayerForm
          ? ROLE_SLOTS.map((r) => revealedPlayerForm[r]?.id).filter((id): id is string => Boolean(id))
          : [],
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

    const existing = duel.playerSlots[role];
    const selectedId = duel.selectedHandCardId;

    if (selectedId) {
      if (existing && existing.id === selectedId) {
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

    if (existing) {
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

    const unassigned = duel.playerHand.filter(
      (c) => isCardAssignedToSlot(duel.playerSlots, c.id) === null,
    );
    const matching =
      unassigned.find((c) => doesCardMatchRole(c, role)) ??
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
    if (duel.phase !== 'PLANNING' || initializingBattle || !canEndPhase(duel)) return;
    // Empty slots skip cleanly in the clash absorption chain — never block or force-fill on manual END TURN
    void submitEndPhaseToServer(false);
  };

  const handleFlexSwap = () => {
    if (initializingBattle) {
      onNotice('Arena still initializing.');
      return;
    }
    if (duel.phase !== 'PLANNING') {
      onNotice('Cannot swap during clash.');
      return;
    }
    const flexList = duel.playerReserve.slice(0, 2);
    const chosenFlex =
      flexList.find((c) => c.id === selectedFlexCardId) ?? flexList[0];
    if (!chosenFlex) {
      onNotice('No Flex Reserve cards remaining.');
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
    const occupiedSlot = isCardAssignedToSlot(duel.playerSlots, swapOutHandCard.id);
    setDuel((cur) => {
      const nextSlots = { ...cur.playerSlots };
      if (occupiedSlot) {
        nextSlots[occupiedSlot] = chosenFlex;
      }
      if (occupiedSlot) {
        enqueueSlotsSync({
          WARRIOR: nextSlots.WARRIOR?.id ?? null,
          SENTINEL: nextSlots.SENTINEL?.id ?? null,
          MAGE: nextSlots.MAGE?.id ?? null,
        });
      }
      return {
        ...cur,
        playerSlots: nextSlots,
        playerHand: cur.playerHand.map((c) => (c.id === swapOutHandCard.id ? chosenFlex : c)),
        playerReserve: [
          ...cur.playerReserve.filter((c) => c.id !== chosenFlex.id),
          swapOutHandCard,
        ],
        selectedHandCardId: chosenFlex.id,
        combatLog: [
          occupiedSlot
            ? `FLEX SWAP: ${chosenFlex.name.split(',')[0]} replaced ${swapOutHandCard.name.split(',')[0]} in ${occupiedSlot}!`
            : `FLEX SWAP: ${chosenFlex.name.split(',')[0]} entered Active Hand!`,
          cur.combatLog[1],
        ],
      };
    });
    setSelectedFlexCardId(null);
    setPlanningSubPhase('FLEX');
    onNotice(
      occupiedSlot
        ? `Swapped ${chosenFlex.name.split(',')[0]} into ${occupiedSlot}!`
        : `Swapped ${chosenFlex.name.split(',')[0]} into Active Hand!`,
    );
  };

  const handleFlexTribute = () => {
    if (initializingBattle) {
      onNotice('Arena still initializing.');
      return;
    }
    if (duel.phase !== 'PLANNING') {
      onNotice('Cannot tribute during clash.');
      return;
    }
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
    if (initializingBattle) {
      onNotice('Arena still initializing.');
      return;
    }
    if (duel.phase !== 'PLANNING') {
      onNotice('Cannot hold during clash.');
      return;
    }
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

  const equippedDynamicSkills = React.useMemo(() => {
    const catalog = getAllDynamicSkillsForPlayer(player);
    const ids = (player.equippedSkillIds ?? []).slice(0, 2);
    return ids
      .map((id) => catalog.find((s) => s.skill_id === id))
      .filter((s): s is DynamicSkillDef => Boolean(s));
  }, [player]);

  const anyEquippedSkillCoolingDown = React.useMemo(() => {
    const cds = player.skillCooldowns ?? {};
    return equippedDynamicSkills.some((s) => (cds[s.skill_id] ?? 0) > skillNowMs);
  }, [equippedDynamicSkills, player.skillCooldowns, skillNowMs]);

  useEffect(() => {
    if (!anyEquippedSkillCoolingDown) return;
    const id = window.setInterval(() => setSkillNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [anyEquippedSkillCoolingDown]);

  useEffect(() => {
    return () => {
      if (skillFxTimerRef.current !== null) {
        window.clearTimeout(skillFxTimerRef.current);
      }
    };
  }, []);

  const handleActivateSkill = async (payload: {
    skill: DynamicSkillDef;
    friendlyCardIds?: string[];
    playerSlotRole?: RoleSlot;
    enemySlotRole?: RoleSlot;
    enemyCardId?: string;
    nerfStat?: SkillBoostStat;
  }) => {
    if (activatingSkillId || duel.phase !== 'PLANNING') return;
    setActivatingSkillId(payload.skill.skill_id);
    try {
      const res = await activateServerSkill({
        skillId: payload.skill.skill_id,
        battleId: serverSessionRef.current?.battleId ?? null,
        duel: duelRef.current,
        player,
        friendlyCardIds: payload.friendlyCardIds,
        playerSlotRole: payload.playerSlotRole,
        enemySlotRole: payload.enemySlotRole,
        enemyCardId: payload.enemyCardId,
        nerfStat: payload.nerfStat,
      });
      setDuel(res.duel);
      setPlayer(res.player);
      setSkillNowMs(Date.now());
      setActiveSkillFx(res.activation);
      if (skillFxTimerRef.current !== null) {
        window.clearTimeout(skillFxTimerRef.current);
      }
      skillFxTimerRef.current = window.setTimeout(() => setActiveSkillFx(null), 1350);
      if (payload.skill.effect_type === 'HEALING' && (payload.skill.core_heal ?? 0) > 0) {
        setCoreHealFlash(true);
        window.setTimeout(() => setCoreHealFlash(false), 650);
      }
      onNotice(`Skill Activated: ${res.activation.skillName} — ${res.activation.summary}`);
      if (res.cooldownStartedSec > 0) {
        onNotice(`${res.activation.skillName} cooldown: ${formatSkillCooldownDuration(res.cooldownStartedSec)}`);
      }
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to activate skill.');
    } finally {
      setActivatingSkillId(null);
    }
  };

  const equippedDynamicSkills = React.useMemo(() => {
    const catalog = getAllDynamicSkillsForPlayer(player);
    const ids = (player.equippedSkillIds ?? []).slice(0, 2);
    return ids
      .map((id) => catalog.find((s) => s.skill_id === id))
      .filter((s): s is DynamicSkillDef => Boolean(s));
  }, [player]);

  const anyEquippedSkillCoolingDown = React.useMemo(() => {
    const cds = player.skillCooldowns ?? {};
    return equippedDynamicSkills.some((s) => (cds[s.skill_id] ?? 0) > skillNowMs);
  }, [equippedDynamicSkills, player.skillCooldowns, skillNowMs]);

  useEffect(() => {
    if (!anyEquippedSkillCoolingDown) return;
    const id = window.setInterval(() => setSkillNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [anyEquippedSkillCoolingDown]);

  useEffect(() => {
    return () => {
      if (skillFxTimerRef.current !== null) {
        window.clearTimeout(skillFxTimerRef.current);
      }
    };
  }, []);

  const handleActivateSkill = async (payload: {
    skill: DynamicSkillDef;
    friendlyCardIds?: string[];
    playerSlotRole?: RoleSlot;
    enemySlotRole?: RoleSlot;
    enemyCardId?: string;
    nerfStat?: SkillBoostStat;
  }) => {
    if (activatingSkillId || duel.phase !== 'PLANNING') return;
    setActivatingSkillId(payload.skill.skill_id);
    try {
      const res = await activateServerSkill({
        skillId: payload.skill.skill_id,
        battleId: serverSessionRef.current?.battleId ?? null,
        duel: duelRef.current,
        player,
        friendlyCardIds: payload.friendlyCardIds,
        playerSlotRole: payload.playerSlotRole,
        enemySlotRole: payload.enemySlotRole,
        enemyCardId: payload.enemyCardId,
        nerfStat: payload.nerfStat,
      });
      setDuel(res.duel);
      setPlayer(res.player);
      setSkillNowMs(Date.now());
      setActiveSkillFx(res.activation);
      if (skillFxTimerRef.current !== null) {
        window.clearTimeout(skillFxTimerRef.current);
      }
      skillFxTimerRef.current = window.setTimeout(() => setActiveSkillFx(null), 1350);
      if (payload.skill.effect_type === 'HEALING' && (payload.skill.core_heal ?? 0) > 0) {
        setCoreHealFlash(true);
        window.setTimeout(() => setCoreHealFlash(false), 650);
      }
      onNotice(`Skill Activated: ${res.activation.skillName} — ${res.activation.summary}`);
      if (res.cooldownStartedSec > 0) {
        onNotice(`${res.activation.skillName} cooldown: ${formatSkillCooldownDuration(res.cooldownStartedSec)}`);
      }
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to activate skill.');
    } finally {
      setActivatingSkillId(null);
    }
  };

  const handleRestart = () => {
    clearCoinTimers();
    setCoinPhase('IDLE');
    setCoinLandedText(null);
    outcomeAppliedRef.current = false;
    setDuel(
      createInitialColiseumState(player.deck, {
        deckSlots: player.deckSlots,
        shadowMonarchLevel,
        mode,
        playerName: player.username,
        playerRank: player.rank,
        playerWinStreak: player.streak,
        isFinalTrial,
        unlimitedTurns: true,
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

  const getDisplayedRoleCard = (
    side: 'PLAYER' | 'OPPONENT',
    role: RoleSlot,
  ): ArenaCard | null | undefined => {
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
      className="rpg-contain absolute inset-0 bottom-0 z-50 h-[100dvh] w-full overflow-hidden"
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

      {/* FULL-SCREEN 100dvh UNOBSTRUCTED ARENA PLAYFIELD */}
      <div className="relative w-full h-full">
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
          contentClassName="pt-[56px] pb-[208px] px-2"
        >
          {/* OPPONENT FORMATION (MAGE back-center, WARRIOR front-left, SENTINEL front-right) */}
          <div
            data-clash-subphase={isResolving ? clashSubPhase : undefined}
            className="relative w-full max-w-[368px] mx-auto shrink-0 h-[176px]"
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
            <div className="absolute bottom-0 left-2 z-10">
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
            <div className="absolute bottom-0 right-2 z-10">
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
          <div className="relative z-30 w-full flex-1 min-h-[40px] flex flex-col items-center justify-center gap-1">
            {isRevealing ? (
              <div className="arena-turn-pill rounded-full px-3.5 py-0.5 border border-[#FFE08A]/75 text-[9px] font-black tracking-[0.16em] text-[#FFFFFF] uppercase">
                REVEALING CARDS...
              </div>
            ) : isResolving && activeClash ? (
              <div
                aria-live="polite"
                className="arena-turn-pill rounded-full px-3 py-0.5 border border-white/15 max-w-[290px] text-center"
              >
                <p className="text-[8.5px] font-bold text-[#FFFFFF] truncate">
                  {activeClash.clashWinner === 'PLAYER'
                    ? `CLASH WON · ${activeClash.mageBreakdown.summaryLine}`
                    : activeClash.clashWinner === 'OPPONENT'
                      ? `CLASH LOST · ${activeClash.mageBreakdown.summaryLine}`
                      : `CLASH DRAW · ${activeClash.mageBreakdown.summaryLine}`}
                </p>
              </div>
            ) : showTransferRibbon && duel.partnerOffer ? (
              <div className="relative z-35 translate-y-[34px]">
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
            ) : escalationActive ? (
              <span className="rounded-full px-2 py-[1px] bg-[#631107]/90 border border-[#FFE08A]/55 text-[7px] font-black text-[#FFFFFF] uppercase whitespace-nowrap">
                ESCALATION · T3 +2 WAR · +1 MAG · +2 SEN
              </span>
            ) : null}
          </div>

          {/* PLAYER FORMATION (WARRIOR front-left, SENTINEL front-right, MAGE back-center) */}
          <div className="relative w-full max-w-[368px] mx-auto shrink-0 h-[176px]">
            {(() => {
              const getHighlightLabel = (role: RoleSlot): string | undefined => {
                if (!selectedHandCard) return undefined;
                if (selectedHandCard.rarity === 'SHADOW') {
                  return duel.playerShadowPerfectFitUsed ? 'PLACE' : 'PERFECT FIT';
                }
                return getNativeRoleSlot(selectedHandCard) === role ? 'PERFECT FIT' : 'PLACE';
              };

              return (
                <>
                  <div className="absolute top-0 left-2 z-10">
                    <PlayerRoleSocket
                      role="WARRIOR"
                      card={duel.playerSlots.WARRIOR}
                      lockedSurvivor={duel.playerSlotsLocked.WARRIOR}
                      canReplaceSurvivor={isPlanning}
                      phase={duel.phase}
                      highlighted={isPlanning && selectedHandCard !== null}
                      highlightLabel={getHighlightLabel('WARRIOR')}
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
                  <div className="absolute top-0 right-2 z-10">
                    <PlayerRoleSocket
                      role="SENTINEL"
                      card={duel.playerSlots.SENTINEL}
                      lockedSurvivor={duel.playerSlotsLocked.SENTINEL}
                      canReplaceSurvivor={isPlanning}
                      phase={duel.phase}
                      highlighted={isPlanning && selectedHandCard !== null}
                      highlightLabel={getHighlightLabel('SENTINEL')}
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
                      canReplaceSurvivor={isPlanning}
                      phase={duel.phase}
                      highlighted={isPlanning && selectedHandCard !== null}
                      highlightLabel={getHighlightLabel('MAGE')}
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
                </>
              );
            })()}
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

        {/* 1) FLOATING TOP-LEFT: OPPONENT CIRCULAR AVATAR + COMPACT HP / STATUS BADGE ONLY */}
        <div
          data-testid="opp-floating-profile"
          className="absolute z-30 flex items-center gap-2"
          style={{ top: 12, left: 12 }}
        >
          <div className="w-10 h-10 rounded-full bg-[#090612]/95 border-2 border-[#F59E0B]/75 flex items-center justify-center shrink-0">
            <VexBossCrestSvg className="w-6 h-6" />
          </div>

          <div className="arena-capsule-opp rounded-[14px] px-2.5 py-1 flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5 text-[9.5px] leading-none whitespace-nowrap">
              <span className="font-black text-[#FFFFFF]">{duel.opponentName}</span>
              <span className="text-white/35" aria-hidden="true">·</span>
              <span className="font-bold text-[#FBBF24]">{oppRankTitle}</span>
            </div>
            <HpArcGauge
              hp={displayedOpponentHp}
              maxHp={duel.opponentMaxHp}
              side="opponent"
              shield={duel.opponentShield}
              awakened={opponentAwakened}
              hitFlash={oppHit}
              coreDelta={activeClash?.totalCoreDamageToOpponent ?? 0}
              compactWidthClass="w-[108px]"
            />
          </div>
        </div>

        {/* FLOATING TOP-RIGHT: OPPONENT GRAVEYARD & EXIT (+ 2v2 TWIN BANNER WHEN 2v2) */}
        <div
          className="absolute z-30 flex flex-col items-end gap-1.5"
          style={{ top: 12, right: 12 }}
        >
          <div className="flex items-center gap-2">
            {/* Sculpted SVG Skull Graveyard Icon Only + Embossed Count Badge + Haptics */}
            <button
              type="button"
              data-testid="opp-graveyard-btn"
              onClick={() => {
                if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                  navigator.vibrate(12);
                }
                setGraveyardModalSide('OPPONENT');
              }}
              aria-label={`Opponent Graveyard ${duel.opponentGraveyard.length} lost cards`}
              className={`relative w-9 h-9 flex items-center justify-center cursor-pointer active:scale-90 transition-transform ${
                oppGraveBounce ? 'animate-grave-bounce' : ''
              }`}
            >
              {oppGraveBounce && (
                <span
                  aria-hidden="true"
                  className="animate-grave-shockwave pointer-events-none absolute inset-0 rounded-full border-2 border-[#EF4444]"
                />
              )}
              <GraveyardSkullIcon className="w-8 h-8" activeGlow={oppGraveBounce} />
              <span
                className="pointer-events-none absolute -bottom-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#1C0B16] border border-[#F43F5E]/80 flex items-center justify-center text-[8.5px] font-black text-[#FFFFFF] tabular-nums leading-none"
                style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.9)' }}
              >
                {duel.opponentGraveyard.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                  navigator.vibrate(10);
                }
                onClose();
              }}
              aria-label="Exit arena"
              className="w-9 h-9 flex items-center justify-center hover:scale-105 active:scale-90 transition-transform cursor-pointer"
            >
              <CloseRuneIcon className="w-7.5 h-7.5" />
            </button>
          </div>

          {is2v2 && (
            <div
              data-testid="twin-vessel-banner"
              className="flex flex-col items-end gap-1"
            >
              <span className="rounded-full px-2 py-[2px] bg-[#090612]/90 border border-[#FFB84D]/55 text-[7px] font-black text-[#FFE08A] whitespace-nowrap">
                {banner.leaderText}
              </span>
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
                      className={`rounded-full px-1.5 py-[1.5px] text-[6.5px] font-black uppercase cursor-pointer border ${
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
              {duel.canSwapLeader && (
                <button
                  type="button"
                  data-testid="swap-leader-btn"
                  onClick={handleSwapLeader}
                  className="arena-lock-cta rounded-full px-2 py-[2px] text-[7px] font-black uppercase tracking-wider cursor-pointer active:scale-95"
                >
                  SWAP LEADER
                </button>
              )}
            </div>
          )}
        </div>

        {/* 2A) FLOATING BOTTOM-LEFT EDGE STACK: PLAYER AVATAR, COMPACT HP BAR, ENERGY/TURN & VERTICAL ACTION ICONS */}
        <div
          data-testid="player-floating-profile"
          className="absolute z-30 flex flex-col items-start gap-1.5"
          style={{ bottom: 180, left: 12 }}
        >
          <div className="flex items-center gap-1.5">
            <TimerRingBadge
              secondsLeft={secondsLeft}
              maxSeconds={isPreMatch ? PRE_MATCH_SECONDS : TURN_TIMER_SECONDS}
              active={isPlanning || isPreMatch}
              tone="cyan"
            >
              <RankCrestShield rank={player.rank} className="relative z-10 w-5 h-6" />
            </TimerRingBadge>

            <div className="arena-capsule-player rounded-[14px] px-2 py-1 flex flex-col gap-0.5">
              <div className="flex items-center gap-1 text-[8.5px] leading-none whitespace-nowrap">
                <span className="font-black text-[#FFFFFF] max-w-[68px] truncate">
                  {is2v2 ? `${player.username} & ${duel.partnerName}` : player.username}
                </span>
                <span className="text-white/35" aria-hidden="true">·</span>
                <span className="font-extrabold text-[#99F6E4] tabular-nums">
                  T{duel.turn} · {assignedCount}/3
                </span>
              </div>
              <HpArcGauge
                hp={displayedPlayerHp}
                maxHp={duel.playerMaxHp}
                side="player"
                shield={duel.playerShield}
                awakened={playerAwakened}
                hitFlash={playerHit}
                coreDelta={activeClash?.totalCoreDamageToPlayer ?? 0}
                healFlash={coreHealFlash}
                compactWidthClass="w-[96px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Sculpted SVG Skull Graveyard Icon Only + Embossed Count Badge + Haptics */}
            <button
              type="button"
              data-testid="player-graveyard-btn"
              onClick={() => {
                if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                  navigator.vibrate(12);
                }
                setGraveyardModalSide('PLAYER');
              }}
              aria-label={`Player Graveyard ${duel.playerGraveyard.length} lost cards`}
              className={`relative w-9 h-9 flex items-center justify-center cursor-pointer active:scale-90 transition-transform ${
                playerGraveBounce ? 'animate-grave-bounce' : ''
              }`}
            >
              {playerGraveBounce && (
                <span
                  aria-hidden="true"
                  className="animate-grave-shockwave pointer-events-none absolute inset-0 rounded-full border-2 border-[#A855F7]"
                />
              )}
              <GraveyardSkullIcon className="w-8 h-8" activeGlow={playerGraveBounce} />
              <span
                className="pointer-events-none absolute -bottom-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#110C22] border border-[#A855F7]/85 flex items-center justify-center text-[8.5px] font-black text-[#FFFFFF] tabular-nums leading-none"
                style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.9)' }}
              >
                {duel.playerGraveyard.length}
              </span>
            </button>

            <button
              type="button"
              data-testid="flex-drawer-btn"
              onClick={() => setFlexDrawerOpen((cur) => !cur)}
              aria-label={`Tactical Flex Reserve ${activeReserveCount} cards`}
              className="arena-ao-well h-8 px-2.5 rounded-full border border-[#A855F7]/55 flex items-center gap-1 cursor-pointer active:scale-95"
            >
              <span className="text-[8.5px] font-black text-[#D8B4FE] uppercase tabular-nums">
                FLEX R{activeReserveCount}
              </span>
            </button>

            {is2v2 && (
              <button
                type="button"
                data-testid={activeHandTab === 'PLAYER' ? 'tab-partner-hand' : 'tab-my-hand'}
                onClick={() =>
                  setActiveHandTab((cur) => (cur === 'PLAYER' ? 'PARTNER' : 'PLAYER'))
                }
                className="arena-ao-well h-8 px-2 rounded-full border border-[#2DD4BF]/55 text-[8px] font-black text-[#99F6E4] uppercase cursor-pointer active:scale-95"
              >
                {activeHandTab === 'PLAYER' ? `→ ${duel.partnerName}` : '→ MY HAND'}
              </button>
            )}
          </div>
        </div>

        {/* 2A) FLOATING BOTTOM-LEFT EDGE: CIRCULAR PASSIVE SKILL BUBBLES */}
        <ArenaSkillBubbles
          skills={equippedDynamicSkills}
          skillLevels={player.skillLevels ?? {}}
          skillCooldowns={player.skillCooldowns ?? {}}
          duel={duel}
          canActivate={isPlanning && !initializingBattle}
          nowMs={skillNowMs}
          activatingSkillId={activatingSkillId}
          onActivateSkill={handleActivateSkill}
          onNotice={onNotice}
        />

        {/* 2A) FLOATING BOTTOM-LEFT EDGE: CIRCULAR PASSIVE SKILL BUBBLES */}
        <ArenaSkillBubbles
          skills={equippedDynamicSkills}
          skillLevels={player.skillLevels ?? {}}
          skillCooldowns={player.skillCooldowns ?? {}}
          duel={duel}
          canActivate={isPlanning && !initializingBattle}
          nowMs={skillNowMs}
          activatingSkillId={activatingSkillId}
          onActivateSkill={handleActivateSkill}
          onNotice={onNotice}
        />

        {/* 2B) FLOATING BOTTOM-RIGHT EDGE: SCULPTED PHASE PILL & END TURN CTA */}
        <div
          data-testid="player-floating-actions"
          className="absolute z-30 flex flex-col items-end gap-1.5"
          style={{ bottom: 180, right: 12 }}
        >
          <div
            data-testid="phase-status-pill"
            className="relative rounded-full px-3 py-[4px] flex items-center gap-1.5 whitespace-nowrap overflow-hidden"
            style={{
              background: isPhase2FlexDisplay
                ? 'radial-gradient(ellipse at 25% 20%, rgba(168, 85, 247, 0.28), rgba(9, 7, 18, 0.96) 72%)'
                : 'radial-gradient(ellipse at 25% 20%, rgba(245, 158, 11, 0.26), rgba(9, 7, 18, 0.96) 72%)',
              borderTop: isPhase2FlexDisplay
                ? '1px solid rgba(216, 180, 254, 0.62)'
                : '1px solid rgba(253, 230, 138, 0.62)',
              borderLeft: '1px solid rgba(255, 255, 255, 0.22)',
              borderRight: '1px solid rgba(15, 23, 42, 0.85)',
              borderBottom: '1.5px solid rgba(2, 1, 7, 0.95)',
              boxShadow: 'inset 0 1.5px 2px rgba(0,0,0,0.85), 0 3px 8px rgba(0,0,0,0.75)',
            }}
          >
            <span
              aria-hidden="true"
              className={`w-[5px] h-[5px] rounded-full shrink-0 ${
                isPlanning ? 'animate-search-pulse' : ''
              }`}
              style={{
                backgroundColor: isPhase2FlexDisplay ? '#C084FC' : '#FBBF24',
              }}
            />
            <span className="text-[8px] font-black tracking-wide text-[#FFFFFF] tabular-nums">
              {isPhase2FlexDisplay ? 'Phase 2: Tactical Flex' : 'Phase 1: Clash'}
            </span>
            <span className="text-white/30" aria-hidden="true">·</span>
            <span
              className={`text-[8.5px] font-black tabular-nums ${
                secondsLeft <= 8 && isPlanning ? 'text-[#FCA5A5]' : 'text-[#FFE08A]'
              }`}
            >
              {isPreMatch || isPlanning ? `${secondsLeft}s` : 'LOCK'}
            </span>
          </div>

          {isResolving ? (
            <button
              type="button"
              data-testid="clash-continue-btn"
              onClick={handleContinueAfterClash}
              className="arena-lock-cta h-9 px-4 rounded-full text-[9.5px] font-black tracking-[0.08em] uppercase cursor-pointer active:scale-95"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              data-testid="end-phase-btn"
              disabled={!readyToEndPhase}
              onClick={handleEndPhase}
              className={`h-9 px-4 rounded-full font-black text-[9.5px] tracking-[0.07em] uppercase transition-transform active:scale-95 whitespace-nowrap ${
                readyToEndPhase
                  ? 'cursor-pointer arena-lock-cta animate-end-turn-ready'
                  : 'cursor-not-allowed arena-lock-cta-disabled opacity-75'
              }`}
            >
              {isPlanning ? 'END TURN' : 'LOCKED'}
            </button>
          )}
        </div>

        {/* 3) COMPLETELY UNOBSTRUCTED BOTTOM-CENTER HAND (bottom: 10px, ZERO HUD OVERLAYS) */}
        <div
          aria-label="Player card hand"
          data-testid="player-hand"
          className="pointer-events-none absolute inset-x-0 z-35 flex flex-col items-center justify-end overflow-visible"
          style={{ bottom: 10 }}
        >
          {showOfferAction && selectedHandCard && (
            <div className="pointer-events-auto mb-1.5">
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

          <div className="flex items-end justify-center -space-x-2 px-2 overflow-visible">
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
                  className={`pointer-events-auto relative cursor-pointer text-left transition-transform duration-150 ${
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
                    cardId={card.id}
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
                    starTier={card.starTier}
                    artSourceName={card.artSourceName}
                    artMotifKey={card.artMotifKey}
                    livingCardArt={isSelected && Boolean(player.livingCardArt)}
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

        {/* 2v2 PRE-MATCH 15s LEADER DECISION OVERLAY WITH REAL 3D CSS COIN FLIP */}
        {isPreMatch && (
          <div
            data-testid="prematch-overlay"
            className="absolute inset-0 z-40 flex flex-col items-center justify-between px-4 py-6 text-center animate-window-enter"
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

      {/* FLOATING TACTICAL FLEX RESERVE DRAWER (OPENED ONLY WHEN PLAYER TAPS FLEX ICON) */}
      {flexDrawerOpen && (
        <div
          data-testid="flex-reserve-tray"
          className="absolute inset-0 z-[60] touch-manipulation bg-[#04030A]/82 flex items-center justify-center p-4 animate-window-enter"
          onClick={() => setFlexDrawerOpen(false)}
        >
          <div
            className="w-full max-w-[334px] rounded-[18px] bg-[#0B0718] border border-[#A855F7]/65 p-3.5 flex flex-col gap-2.5 touch-manipulation"
            style={{ boxShadow: '0 8px 0 rgba(2,1,7,0.86)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black text-[#FFFFFF] uppercase tracking-wider">
                  Phase 2: Tactical Flex ({duel.playerReserve.length})
                </h3>
                <p className="text-[9.5px] text-[#94A3B8]">
                  Swap with hand, Tribute for +1 Core HP, or Hold.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                    navigator.vibrate(10);
                  }
                  setFlexDrawerOpen(false);
                }}
                aria-label="Close Tactical Flex"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform touch-manipulation"
              >
                <CloseRuneIcon className="w-6 h-6" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {flexCards.length === 0 ? (
                <p className="text-[10px] font-bold text-[#64748B] py-2">
                  No reserve cards remaining.
                </p>
              ) : (
                flexCards.map((fc) => {
                  const isFlexSelected = (selectedFlexCardId ?? flexCards[0]?.id) === fc.id;
                  return (
                    <button
                      key={fc.id}
                      type="button"
                      onClick={() =>
                        setSelectedFlexCardId((cur) => (cur === fc.id ? null : fc.id))
                      }
                      className={`flex-1 rounded-xl p-2 border text-left cursor-pointer transition-transform active:scale-95 touch-manipulation ${
                        isFlexSelected
                          ? 'bg-[#2E1065] border-[#FFE08A]'
                          : 'bg-[#120D24] border-white/15'
                      }`}
                    >
                      <span className="block text-[10px] font-black text-white truncate">
                        {fc.name.split(',')[0]}
                      </span>
                      <span className="block text-[8.5px] font-bold text-[#93C5FD] tabular-nums mt-0.5">
                        A{fc.atk} · D{fc.def} · {fc.currentHp} HP
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {flexCards.length > 0 && duel.playerHand.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-[8px] font-black uppercase tracking-wider text-[#94A3B8]">
                  Replace Hand Card:
                </span>
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
                  {duel.playerHand.map((hc) => {
                    const activeTargetId =
                      duel.selectedHandCardId ??
                      duel.playerHand.find((c) => isCardAssignedToSlot(duel.playerSlots, c.id) === null)?.id ??
                      duel.playerHand[0]?.id;
                    const isTarget = activeTargetId === hc.id;
                    const slotTag = isCardAssignedToSlot(duel.playerSlots, hc.id);
                    return (
                      <button
                        key={hc.id}
                        type="button"
                        onClick={() => setDuel((cur) => ({ ...cur, selectedHandCardId: hc.id }))}
                        className={`shrink-0 rounded-lg px-2 py-1 border text-[8.5px] font-extrabold cursor-pointer touch-manipulation ${
                          isTarget
                            ? 'bg-[#0C4A6E] border-[#67E8F9] text-white'
                            : 'bg-[#120D24] border-white/12 text-[#CBD5E1]'
                        }`}
                      >
                        {hc.name.split(',')[0].slice(0, 10)}{slotTag ? ` (${slotTag[0]})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                data-testid="flex-swap-btn"
                aria-disabled={!isPlanning || flexCards.length === 0}
                onClick={() => {
                  handleFlexSwap();
                  if (isPlanning && flexCards.length > 0) setFlexDrawerOpen(false);
                }}
                className={`h-9 rounded-full bg-[#162038] border border-[#38BDF8]/75 text-[9.5px] font-black text-[#E0F2FE] uppercase cursor-pointer active:scale-95 touch-manipulation ${
                  !isPlanning || flexCards.length === 0 ? 'opacity-45' : ''
                }`}
              >
                SWAP
              </button>
              <button
                type="button"
                data-testid="flex-tribute-btn"
                aria-disabled={!isPlanning || flexCards.length === 0}
                onClick={() => {
                  handleFlexTribute();
                  if (isPlanning && flexCards.length > 0) setFlexDrawerOpen(false);
                }}
                className={`h-9 rounded-full bg-[#0B2E26] border border-[#34D399]/75 text-[9.5px] font-black text-[#A7F3D0] uppercase cursor-pointer active:scale-95 touch-manipulation ${
                  !isPlanning || flexCards.length === 0 ? 'opacity-45' : ''
                }`}
              >
                TRIBUTE
              </button>
              <button
                type="button"
                data-testid="flex-hold-btn"
                aria-disabled={!isPlanning}
                onClick={() => {
                  handleFlexHold();
                  if (isPlanning) setFlexDrawerOpen(false);
                }}
                className={`h-9 rounded-full bg-[#24163D] border border-[#A855F7]/75 text-[9.5px] font-black text-[#F3E8FF] uppercase cursor-pointer active:scale-95 touch-manipulation ${
                  !isPlanning ? 'opacity-45' : ''
                }`}
              >
                HOLD
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* REDESIGNED EMOTIONAL VICTORY / DEFEAT FULL-BLEED TAKEOVER (100dvh, ZERO BLUR, <=8 ANIMS) */}
      {duel.phase === 'DUEL_END' && (
        <div
          data-testid="victory-screen"
          data-outcome={isVictory ? 'VICTORY' : isDraw ? 'DRAW' : 'DEFEAT'}
          className={`absolute inset-0 z-50 flex flex-col justify-between px-3 pt-2 pb-2.5 overflow-hidden animate-window-enter ${
            isVictory
              ? 'realm-victory-triumph'
              : isDraw
                ? 'realm-draw-astral'
                : 'realm-defeat-dusk'
          }`}
        >
          {/* Atmospheric Vignette (Defeat somber depth / Victory warm framing — ZERO blur) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isVictory
                ? 'radial-gradient(ellipse 88% 48% at 50% 42%, rgba(251, 191, 36, 0.22) 0%, transparent 68%), radial-gradient(circle at 50% 50%, transparent 52%, rgba(18, 4, 28, 0.56) 100%)'
                : isDraw
                  ? 'radial-gradient(circle at 50% 50%, transparent 48%, rgba(6, 10, 22, 0.65) 100%)'
                  : 'radial-gradient(ellipse 82% 46% at 50% 34%, rgba(225, 29, 72, 0.14) 0%, transparent 72%), radial-gradient(circle at 50% 50%, transparent 36%, rgba(4, 6, 14, 0.86) 100%)',
            }}
          />

          {/* Victory Sunburst Rays SVG (1 animated element, 16 solid crisp ray wedges) */}
          {isVictory && (
            <svg
              aria-hidden="true"
              viewBox="0 0 300 300"
              className="animate-sunburst-spin pointer-events-none absolute left-1/2 top-[41%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] opacity-30"
            >
              {Array.from({ length: 16 }, (_, idx) => (
                <polygon
                  key={idx}
                  points="150,150 135,0 165,0"
                  fill={idx % 3 === 0 ? '#FEF08A' : idx % 3 === 1 ? '#FB923C' : '#F472B6'}
                  fillOpacity={idx % 2 === 0 ? '0.52' : '0.2'}
                  transform={`rotate(${idx * 22.5} 150 150)`}
                />
              ))}
            </svg>
          )}

          {/* Solid Ambient Shards: Grouped rising gold ember polygons (Victory) / falling ash motes (Defeat) — 2 animated groups max */}
          {isVictory ? (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <svg
                viewBox="0 0 390 844"
                className="animate-victory-ember absolute inset-0 w-full h-full"
                style={{ animationDelay: '0s' }}
              >
                <polygon points="48,720 56,708 62,720 54,728" fill="#FDE047" stroke="#FFFBEB" strokeWidth="1" />
                <polygon points="164,780 172,768 178,782 170,790" fill="#FB923C" stroke="#FEF3C7" strokeWidth="0.9" />
                <polygon points="296,740 304,724 312,740 302,748" fill="#FEF08A" stroke="#FFFBEB" strokeWidth="1" />
                <polygon points="338,650 344,640 350,652 342,658" fill="#F59E0B" />
                <polygon points="88,610 96,598 102,612 94,618" fill="#FEF9C3" />
              </svg>
              <svg
                viewBox="0 0 390 844"
                className="animate-victory-ember absolute inset-0 w-full h-full"
                style={{ animationDelay: '2.4s' }}
              >
                <polygon points="118,750 124,738 130,750 122,756" fill="#FDE047" />
                <polygon points="236,700 244,686 252,700 242,708" fill="#FDBA74" stroke="#FFFBEB" strokeWidth="0.9" />
                <polygon points="354,760 360,748 366,760 358,766" fill="#FEF08A" />
                <polygon points="32,640 38,630 44,640 36,646" fill="#FBBF24" />
              </svg>
            </div>
          ) : !isDraw ? (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <svg
                viewBox="0 0 390 844"
                className="animate-defeat-ash absolute inset-0 w-full h-full"
                style={{ animationDelay: '0s' }}
              >
                <polygon points="62,64 70,60 72,68 64,70" fill="#64748B" />
                <polygon points="184,36 192,40 188,48 180,44" fill="#94A3B8" />
                <polygon points="308,82 318,78 316,88 306,90" fill="#475569" />
                <polygon points="256,192 264,188 262,196 254,198" fill="#9F1239" />
                <polygon points="94,240 100,236 102,244 96,246" fill="#64748B" />
              </svg>
              <svg
                viewBox="0 0 390 844"
                className="animate-defeat-ash absolute inset-0 w-full h-full"
                style={{ animationDelay: '3.2s' }}
              >
                <polygon points="132,96 140,92 142,100 134,102" fill="#475569" />
                <polygon points="342,140 350,136 348,144 340,146" fill="#64748B" />
                <polygon points="44,180 50,176 52,184 46,186" fill="#94A3B8" />
                <polygon points="222,126 230,122 228,130 220,132" fill="#881337" />
              </svg>
            </div>
          ) : null}

          {/* TOP: SCULPTED CREST + EMBOSSED TITLE + PROFILE STRIP */}
          <div className="relative z-10 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className={isVictory ? 'animate-victory-crest' : 'animate-defeat-crest'}>
                  <AscendedResultCrestSvg
                    outcome={isVictory ? 'VICTORY' : isDraw ? 'DRAW' : 'DEFEAT'}
                    className="w-12 h-12 shrink-0"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <div className="relative overflow-hidden">
                      <span
                        className={`block text-[19px] font-black tracking-[0.14em] uppercase leading-none ${
                          isVictory
                            ? 'text-[#FEF3C7]'
                            : isDraw
                              ? 'text-[#E0F2FE]'
                              : 'text-[#E2E8F0]'
                        }`}
                        style={{
                          textShadow: isVictory
                            ? '0 2px 0 #78350F, 0 3px 0 rgba(15, 4, 24, 0.92)'
                            : isDraw
                              ? '0 2px 0 #0F172A'
                              : '0 2px 0 #4C0519, 0 3px 0 rgba(0, 0, 0, 0.95)',
                        }}
                      >
                        {isVictory ? (isFinalTrial ? 'ASCENDED' : 'VICTORY') : isDraw ? 'STALEMATE' : 'DEFEAT'}
                      </span>
                      {isVictory ? (
                        <span
                          aria-hidden="true"
                          className="animate-victory-shimmer pointer-events-none absolute inset-y-0 left-0 w-8"
                          style={{
                            background:
                              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.75) 50%, transparent 100%)',
                          }}
                        />
                      ) : !isDraw ? (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none block h-[1px] w-full mt-[1px]"
                          style={{
                            background: 'linear-gradient(90deg, transparent 0%, #94A3B8 38%, #E11D48 64%, transparent 100%)',
                          }}
                        />
                      ) : null}
                    </div>
                    <span
                      className={`rounded px-1.5 py-[1.5px] text-[7.5px] font-black uppercase tracking-wider shrink-0 border ${
                        isVictory
                          ? 'bg-[#451A03]/90 border-[#FDE047]/80 text-[#FEF08A]'
                          : isDraw
                            ? 'bg-[#0F172A]/90 border-[#38BDF8]/70 text-[#BAE6FD]'
                            : 'bg-[#1F0712]/90 border-[#F87171]/60 text-[#FECACA]'
                      }`}
                    >
                      {duel.mode}
                    </span>
                  </div>
                  <p className="text-[9.5px] font-bold text-white/80 truncate mt-0.5">
                    {isVictory || isDraw
                      ? `Defeated ${duel.opponentName} · Turn ${duel.turn}`
                      : `${duel.opponentName} prevailed · Turn ${duel.turn}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                    navigator.vibrate(10);
                  }
                  onClose();
                }}
                aria-label="Close Victory Screen"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
              >
                <CloseRuneIcon className="w-6.5 h-6.5" />
              </button>
            </div>

            {/* Profile Strip + 3 Stat Pills */}
            <div
              className="rounded-[15px] p-2 flex flex-col gap-1.5"
              style={{
                background: isVictory ? 'rgba(24, 6, 36, 0.72)' : 'rgba(9, 11, 22, 0.82)',
                borderTop: `1px solid ${isVictory ? 'rgba(254, 240, 138, 0.36)' : 'rgba(148, 163, 184, 0.24)'}`,
                borderLeft: `1px solid ${isVictory ? 'rgba(254, 240, 138, 0.22)' : 'rgba(148, 163, 184, 0.16)'}`,
                borderRight: '1px solid rgba(0, 0, 0, 0.7)',
                borderBottom: '2px solid rgba(0, 0, 0, 0.85)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#070412] border border-white/20 flex items-center justify-center shrink-0">
                    {isVictory || isDraw ? (
                      <RankCrestShield rank={postPlayer.rank} className="w-5 h-5" />
                    ) : (
                      <VexBossCrestSvg className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-black text-white truncate leading-tight">
                        {isVictory || isDraw ? postPlayer.username : duel.opponentName}
                      </span>
                      <span className="text-[8px] font-extrabold text-[#CBD5E1] uppercase tracking-wider">
                        {isVictory || isDraw ? getRankTierInfo(postPlayer.rank).title : duel.opponentRankLabel}
                      </span>
                    </div>
                    <p className="text-[9px] font-bold text-white/65 truncate leading-tight">
                      {postPlayer.wins}W · {postPlayer.losses}L Record · {winRatePct}% WR
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div className="rounded-lg bg-[#05030C]/75 border border-white/14 px-2 py-0.5 flex items-center justify-between">
                  <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-white/60">WR</span>
                  <span className="text-[10px] font-black text-white tabular-nums">{winRatePct}%</span>
                </div>
                <div className="rounded-lg bg-[#05030C]/75 border border-white/14 px-2 py-0.5 flex items-center justify-between">
                  <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-white/60">Streak</span>
                  <span className="text-[10px] font-black text-[#FDE68A] tabular-nums">{postPlayer.streak}</span>
                </div>
                <div className="rounded-lg bg-[#05030C]/75 border border-white/14 px-2 py-0.5 flex items-center justify-between">
                  <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-white/60">RP</span>
                  <span className="text-[10px] font-black text-[#67E8F9] tabular-nums">{postPlayer.rp}</span>
                </div>
              </div>
            </div>
          </div>

          {/* CENTER TILTED BEST MATCH CARD (shows progressive cracks if damaged) */}
          <div className="relative flex flex-col items-center justify-center my-0.5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[256px] h-[214px] rounded-full"
              style={{ background: bestCardRadialGlow }}
            />

            <div className="relative w-[248px] h-[206px] flex items-center justify-center">
              <AscendedEngravedWatermarkSvg
                isVictory={isVictory || isDraw}
                className="pointer-events-none absolute inset-0 m-auto w-[246px] h-[186px]"
              />
              {/* Grounded elliptical floor cast shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[6px] left-1/2 -translate-x-1/2 w-[132px] h-[12px] rounded-full"
                style={{ background: 'rgba(2, 1, 8, 0.78)' }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute -bottom-1 inset-x-0 text-center text-[8px] font-black tracking-[0.26em] uppercase text-white/35"
              >
                {isVictory ? 'BEST MATCH CARD' : 'LAST VANGUARD VESSEL'}
              </span>
              {bestCard && (
                <div
                  className={`relative z-10 overflow-hidden rounded-[16px] ${
                    isVictory ? 'rotate-3' : '-rotate-3'
                  }`}
                >
                  <RpgCard
                    cardId={bestCard.id}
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
                    starTier={bestCard.starTier}
                    artSourceName={bestCard.artSourceName}
                    artMotifKey={bestCard.artMotifKey}
                    livingCardArt={Boolean(postPlayer.livingCardArt)}
                    showLivingBadge={!postPlayer.livingCardArt}
                    size="pack"
                  />
                  {isVictory && (
                    <div
                      aria-hidden="true"
                      className="victory-gold-sweep absolute inset-y-0 left-0 w-14 z-30"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(254, 240, 138, 0.58) 50%, transparent 100%)',
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* MATCH DETAILS DARK-GLASS BARS (Compact for zero-scroll 390x844, staggered reveal) */}
          <div className={`relative z-10 flex flex-col gap-1 ${isVictory ? 'animate-result-bars' : 'animate-result-bars-muted'}`}>
            {/* 1. RP & Cores with directional arrow */}
            <div
              className="rounded-xl px-2.5 py-1 flex items-center justify-between"
              style={{
                background: isVictory ? 'rgba(20, 6, 30, 0.68)' : 'rgba(10, 10, 22, 0.78)',
                border: `1px solid ${isVictory ? 'rgba(253, 224, 71, 0.32)' : 'rgba(148, 163, 184, 0.22)'}`,
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <TrophySolidIcon className="w-3.5 h-3.5 shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold text-white/95 leading-tight truncate">
                    {isFinalTrial ? 'Pantheon Trial RP & Cores' : is2v2 ? 'Team RP & Cores' : 'Rank Points & Cores'}
                  </span>
                  <span className="text-[7.5px] font-bold text-white/65 leading-tight truncate">
                    {getRankTierInfo(postPlayer.rank).title}
                    {duel.rpBreakdown?.upsetBonus ? ' · Upset Bonus' : ''}
                    {(duel.rpBreakdown?.streakBonus ?? 0) > 0 ? ` · Streak +${duel.rpBreakdown?.streakBonus}` : ''}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[10.5px] font-black tabular-nums shrink-0">
                <span className="inline-flex items-center gap-0.5 text-[#FDE68A]">
                  <CoreCoinIcon className="w-3 h-3" /> +{coresEarned}
                </span>
                <span className="text-white/35">•</span>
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
                  {duel.rpReward > 0 ? '↑' : duel.rpReward < 0 ? '↓' : '–'} {rpSigned} RP
                </span>
              </div>
            </div>

            {/* 2. Core HP Remaining */}
            <div
              className="rounded-xl px-2.5 py-1 flex items-center justify-between"
              style={{
                background: 'rgba(10, 10, 22, 0.72)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
              }}
            >
              <div className="flex items-center gap-2">
                <HeartSolidIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[10px] font-bold text-white/90">
                  {is2v2 ? 'Team Core HP Remaining' : 'Core HP Remaining'}
                </span>
              </div>
              <span className="text-[10px] font-black text-[#67E8F9] tabular-nums">
                {duel.playerHp} / {duel.playerMaxHp}
              </span>
            </div>

            {/* 3. Core Damage Dealt & Taken */}
            <div className="grid grid-cols-2 gap-1">
              <div
                className="rounded-xl px-2.5 py-1 flex items-center justify-between"
                style={{
                  background: 'rgba(10, 10, 22, 0.72)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <HammerSolidIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-[9.5px] font-bold text-white/85 truncate">Dmg Dealt</span>
                </div>
                <span className="text-[10px] font-black text-[#FDBA74] tabular-nums">{duel.totalDamageDealt}</span>
              </div>
              <div
                className="rounded-xl px-2.5 py-1 flex items-center justify-between"
                style={{
                  background: 'rgba(10, 10, 22, 0.72)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <ShieldSolidIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-[9.5px] font-bold text-white/85 truncate">Dmg Taken</span>
                </div>
                <span className="text-[10px] font-black text-[#93C5FD] tabular-nums">{duel.totalDamageTaken}</span>
              </div>
            </div>

            {/* 4. Graveyard Losses mini colored card bars */}
            <div
              className="rounded-xl px-2.5 py-1 flex items-center justify-between"
              style={{
                background: 'rgba(10, 10, 22, 0.76)',
                border: `1px solid ${duel.playerGraveyard.length > 0 ? 'rgba(244, 63, 94, 0.38)' : 'rgba(255, 255, 255, 0.16)'}`,
              }}
            >
              <div className="flex items-center gap-2">
                <SkullSolidIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[10px] font-bold text-white/90">
                  {duel.playerGraveyard.length > 0 ? 'Graveyard Losses' : 'Deployed Vessels'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center -space-x-1">
                  {summaryCards.slice(0, 5).map((c) => (
                    <span
                      key={c.id}
                      className="w-2.5 h-3.5 rounded-[2px] border border-white/60 inline-block"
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
                <span className="text-[10px] font-black text-white tabular-nums">
                  {duel.playerGraveyard.length > 0 ? duel.playerGraveyard.length : duel.playedCards.length}
                </span>
              </div>
            </div>

            {/* 5. Cards Damaged count + mini HP status pills */}
            <div
              data-testid="victory-damaged-cards-row"
              className="rounded-xl px-2.5 py-1 flex items-center justify-between gap-2"
              style={{
                background: 'rgba(10, 10, 22, 0.76)',
                border: `1px solid ${(duel.damagedCards?.length ?? 0) > 0 ? 'rgba(245, 158, 11, 0.4)' : 'rgba(255, 255, 255, 0.16)'}`,
              }}
            >
              <span className="text-[9.5px] font-bold text-white/90 shrink-0">
                Cards Damaged: {duel.damagedCards?.length ?? 0}
              </span>
              <div className="flex items-center gap-1 overflow-hidden">
                {(duel.damagedCards ?? []).length > 0 ? (
                  (duel.damagedCards ?? []).slice(0, 3).map((dc) => (
                    <span
                      key={dc.id}
                      className="rounded px-1 py-[0.5px] text-[7.5px] font-black tabular-nums bg-[#451A03]/90 border border-[#F59E0B]/60 text-[#FDE68A] whitespace-nowrap"
                    >
                      {dc.currentHp}/{dc.maxHp}
                    </span>
                  ))
                ) : (
                  <span className="text-[8.5px] font-extrabold text-[#34D399]">All Surviving Intact</span>
                )}
              </div>
            </div>

            {/* 6. Turn Count & Outcome Flavor Stat */}
            <div
              className="rounded-xl px-2.5 py-1 flex items-center justify-between text-[9px] font-bold text-white/75"
              style={{
                background: 'rgba(10, 10, 22, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
              }}
            >
              <span>Turns Played: <strong className="text-white tabular-nums">{duel.turn}</strong></span>
              <span>
                {duel.playerGraveyard.length > 0
                  ? `${duel.playerGraveyard.length} Destroyed · Repair in Deck`
                  : isVictory
                    ? 'Decisive Arena Victory'
                    : isDraw
                      ? 'Evenly Matched Duel'
                      : 'Regroup & Repair Vessels'}
              </span>
            </div>
          </div>

          {/* ARISE EXTRACT + SCULPTED BEVELED BUTTONS */}
          <div className="relative z-10 flex flex-col gap-1.5 pt-0.5">
            {isVictory && duel.extractedShadow ? (
              <button
                type="button"
                data-testid="arise-extract-btn"
                onClick={() => setDuel((cur) => triggerAriseShatter(cur))}
                className="w-full h-8.5 rounded-full bg-gradient-to-r from-[#27272A] via-[#09090B] to-[#3F3F46] border border-[#E4E4E7]/75 text-[10px] font-black tracking-[0.14em] text-[#F4F4F5] uppercase cursor-pointer active:scale-[0.98] transition-transform"
                style={{
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 3px 0 #020107',
                }}
              >
                ARISE · EXTRACT SHADOW ({duel.extractedShadow.name})
              </button>
            ) : isVictory ? (
              <p className="text-center text-[8.5px] font-bold text-white/75">
                {sovereignsEchoEquipped
                  ? 'Sovereign’s Echo: No unextracted enemy vessel destroyed this duel.'
                  : 'Equip Sovereign’s Echo in Passive Skills to extract defeated enemies.'}
              </p>
            ) : null}

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onNotice(
                    isVictory
                      ? `Shared Victory vs ${duel.opponentName} (+${coresEarned} Cores · ${rpSigned} RP)!`
                      : `Shared Coliseum match recap vs ${duel.opponentName}!`,
                  );
                }}
                className="h-9 rounded-xl bg-gradient-to-b from-[#2A1B4D] to-[#130B24] border border-white/25 text-[10.5px] font-extrabold text-white cursor-pointer active:translate-y-[1px]"
                style={{
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.32), 0 3px 0 #070312',
                }}
              >
                Share
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className={`h-9 rounded-xl border text-[10.5px] font-black cursor-pointer active:translate-y-[1px] ${
                  isVictory
                    ? 'bg-gradient-to-b from-[#10B981] to-[#047857] border-[#A7F3D0]/80 text-[#022C22]'
                    : 'bg-gradient-to-b from-[#6D28D9] to-[#3B0764] border-[#C4B5FD]/60 text-[#FAF5FF]'
                }`}
                style={{
                  boxShadow: isVictory
                    ? 'inset 0 1px 0 rgba(255,255,255,0.45), 0 3px 0 #022C22'
                    : 'inset 0 1px 0 rgba(255,255,255,0.35), 0 3px 0 #1A073B',
                }}
              >
                Retry Duel
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isVictory) {
                    onNotice(`Victory claimed! +${coresEarned} Cores · ${rpSigned} RP`);
                  }
                  onClose();
                }}
                className={`h-9 rounded-xl border text-[10.5px] font-black cursor-pointer active:translate-y-[1px] ${
                  isVictory
                    ? 'bg-gradient-to-b from-[#FEF08A] to-[#D97706] border-[#FFFBEB] text-[#1C0D03]'
                    : 'bg-gradient-to-b from-[#1E293B] to-[#0F172A] border-[#94A3B8]/65 text-[#F1F5F9]'
                }`}
                style={{
                  boxShadow: isVictory
                    ? 'inset 0 1px 0 rgba(255,255,255,0.75), 0 3px 0 #78350F'
                    : 'inset 0 1px 0 rgba(255,255,255,0.22), 0 3px 0 #020617',
                }}
              >
                Return to Base
              </button>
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
                  cardId={duel.extractedShadow.id}
                  name={duel.extractedShadow.name}
                  rarity="COMMON"
                  atk={duel.extractedShadow.atk}
                  def={duel.extractedShadow.def}
                  hp={duel.extractedShadow.hp}
                  special={duel.extractedShadow.special}
                  starTier={duel.extractedShadow.starTier}
                  artSourceName={duel.extractedShadow.artSourceName}
                  artMotifKey={duel.extractedShadow.artMotifKey}
                  size="clash"
                  drained
                />
              }
              toSlot={
                <RpgCard
                  cardId={duel.extractedShadow.id}
                  name={duel.extractedShadow.name}
                  rarity="SHADOW"
                  atk={duel.extractedShadow.atk}
                  def={duel.extractedShadow.def}
                  hp={duel.extractedShadow.hp}
                  special={duel.extractedShadow.special}
                  penaltyTag="FROZEN -20%"
                  starTier={duel.extractedShadow.starTier}
                  artSourceName={duel.extractedShadow.artSourceName}
                  artMotifKey={duel.extractedShadow.artMotifKey}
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
              cardId={duel.extractedShadow.id}
              name={duel.extractedShadow.name}
              rarity="SHADOW"
              atk={duel.extractedShadow.atk}
              def={duel.extractedShadow.def}
              hp={duel.extractedShadow.hp}
              special={duel.extractedShadow.special}
              penaltyTag="FROZEN -20%"
              starTier={duel.extractedShadow.starTier}
              artSourceName={duel.extractedShadow.artSourceName}
              artMotifKey={duel.extractedShadow.artMotifKey}
              livingCardArt={Boolean(player.livingCardArt)}
              showLivingBadge={!player.livingCardArt}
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

      {/* DRAMATIC PURE-2D SKILL ACTIVATION FX OVERLAY */}
      <SkillActivationFxOverlay activation={activeSkillFx} />
    </div>
  );
};
