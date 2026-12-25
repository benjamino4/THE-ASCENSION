import React, { useEffect, useRef, useState } from 'react';
import {
  applyFlexCardSwap,
  applyFlexCardTribute,
  canEndPhase,
  completeAriseExtraction,
  createInitialColiseumState,
  declarePlayerPairing,
  doesCardMatchRole,
  getNativeRoleSlot,
  getPalaceCardRole,
  getPlayerSkillMonarchLevel,
  hasSovereignsEchoEquipped,
  isCardAssignedToSlot,
  isSupportCard,
  ROLE_SLOTS,
  selectMageMode,
  swapBoardSlots,
  triggerAriseShatter,
  tryAssignCardToRole,
  unassignRoleSlot,
  validatePalaceSlotPlacement,
  type ArenaCard,
  type ClashSummary,
  type ColiseumDuelState,
  type DuelSkillActivationRecord,
  type GraveyardEntry,
  type PairingDeclaration,
  type PalaceAttackBreakdown,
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
  getTelegramPhotoUrl,
  sanitizeTelegramPhotoUrl,
  setHapticPolicy,
  triggerHaptic,
  type ArenaMode,
  type CardStarTier,
  type DynamicSkillDef,
  type MatchmakingOpponentInfo,
  type PlayerState,
  type ShadowCard,
  type SkillBoostStat,
} from '../gameState';
import { resolveIsLiteFx } from '../perfMode';
import {
  activateServerSkill,
  assignServerBattleSlots,
  declareServerPairing,
  endServerBattlePhase,
  fetchAiMove,
  flexBattleCard,
  hasTelegramInitData,
  isAwsBackendConfigured,
  resetPracticeBattle,
  selectServerMageTarget,
  startServerBattle,
  swapServerBattleSlot,
  updateServerDeckSlot,
} from '../apiClient';
import {
  ArenaHiddenCardBackSvg,
  CardTearApartDestroyFx,
  ChannelEyeIcon,
  CloseRuneIcon,
  GraveyardSkullIcon,
  GuardShieldIcon,
  StrikeSwordIcon,
  TcgCardBackSvg,
} from '../icons';
import {
  ArenaBoard25D,
  CenterClashMedallion,
  FluxCapacitorBadgeSvg,
  ImpactIndicatorOverlay,
  MageBuffChannelOverlay,
  SegmentedHpBarSvg,
  SlotSummonRingSvg,
  TacticalCardClampOverlaySvg,
  TacticalEmptySlotSvg,
  TornEmptySocket,
  type ClashSubPhase,
} from './ArenaBoardSvg';
import { CardDetailModal } from './CardDetailModal';
import { DuelIdPassCard, type DuelPassArchetype } from './DuelIdPassCard';
import { TappingHandLoader } from './TappingHandLoader';
import { CircularPlayerHpRing } from './CircularPlayerHpRing';
import { RpgCard } from './RpgCard';
import { TornPaperRip } from './TornPaperRip';
import { CardVectorIllustration } from './CardIllustrations';
import { wsClient } from '../wsClient';
import { ArenaSkillBubbles, SkillActivationFxOverlay } from './ArenaSkillBubbles';
import { DuelResultScreen } from './DuelResultScreen';
import { LiquidGlassOverlay } from './LiquidGlassSurface';

function toShadowCard(card: ArenaCard): ShadowCard {
  return {
    id: card.id,
    sourceCardId: card.sourceCardId,
    name: card.name,
    rarity: card.rarity,
    cost: 0,
    power: card.effectSummary || card.special,
    equipped: false,
    atk: card.atk,
    def: card.def,
    hp: card.maxHp,
    currentHp: card.currentHp,
    maxHp: card.maxHp,
    special: card.special,
    element: card.element,
    penaltyTag: card.penaltyTag,
    mythicPenalty: card.mythicPenalty,
    upgradeLevel: card.upgradeLevel,
    starTier:
      typeof card.starTier === 'number' && card.starTier >= 0 && card.starTier <= 5
        ? (Math.round(card.starTier) as CardStarTier)
        : undefined,
    effectId: card.effectId,
    artSourceName: card.artSourceName,
    artMotifKey: card.artMotifKey,
    artUrl: card.artUrl,
    visualColor: card.visualColor,
    serialNumber: card.serialNumber,
    existingCount: card.existingCount,
    maxSupply: card.maxSupply,
  };
}

type SpiritAnimState = 'idle' | 'lunge' | 'guard' | 'cast' | 'hit' | 'shatter';

interface ArenaColiseumProps {
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  mode?: ArenaMode;
  fromScenario?: boolean;
  isFinalTrial?: boolean;
  isPractice?: boolean;
  practiceDifficulty?: 'PASSIVE' | 'EASY' | 'MEDIUM';
  customSlots?: (string | null)[];
  elementsEnabled?: boolean;
  botId?: string;
  opponent?: MatchmakingOpponentInfo;
  matchedBattle?: {
    battleId: string;
    seed: string;
    nonce: string;
    duel: unknown;
    lobbyId?: string;
  };
  onBase?: () => void;
  onClose: () => void;
  onNotice: (msg: string) => void;
}

const DEFAULT_ACTIVATION_SECONDS = 20;
const DEFAULT_BATTLE_DECLARE_SECONDS = 10;
const TURN_TIMER_SECONDS = DEFAULT_ACTIVATION_SECONDS;
const FLIP_REVEAL_MS = 220;
const DEFAULT_REVEAL_DURATION_MS = 2_100;

interface LiveOppSlotVisual {
  occupied: boolean;
  cardBackId: string | null;
  animKey: number;
  lastAction: 'idle' | 'place' | 'move' | 'remove' | 'swap';
  skillFlashKey: number;
}

const DEFAULT_OPP_SLOT_VISUALS: Record<RoleSlot, LiveOppSlotVisual> = {
  WARRIOR: { occupied: false, cardBackId: null, animKey: 0, lastAction: 'idle', skillFlashKey: 0 },
  SENTINEL: { occupied: false, cardBackId: null, animKey: 0, lastAction: 'idle', skillFlashKey: 0 },
  MAGE: { occupied: false, cardBackId: null, animKey: 0, lastAction: 'idle', skillFlashKey: 0 },
};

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
    title: 'LEFT FLANK',
    hint: 'ATK MAJOR',
    rimAccent: '#F26B7A',
    plaqueBg: 'linear-gradient(180deg, #E14B61 0%, #8E2538 100%)',
    plaqueBorder: 'rgba(255, 143, 163, 0.72)',
    wellGlow: 'radial-gradient(circle at 50% 42%, rgba(242, 107, 122, 0.24), #130D15 78%)',
    textColor: '#FFF6E9',
    Icon: StrikeSwordIcon,
  },
  SENTINEL: {
    title: 'RIGHT FLANK',
    hint: 'DEF MAJOR',
    rimAccent: '#3DDC97',
    plaqueBg: 'linear-gradient(180deg, #27B87D 0%, #146B48 100%)',
    plaqueBorder: 'rgba(110, 231, 183, 0.72)',
    wellGlow: 'radial-gradient(circle at 50% 42%, rgba(61, 220, 151, 0.22), #0F1915 78%)',
    textColor: '#FFF6E9',
    Icon: GuardShieldIcon,
  },
  MAGE: {
    title: 'MAGE SANCTUARY',
    hint: 'SUPPORT',
    rimAccent: '#A855F7',
    plaqueBg: 'linear-gradient(180deg, #9333EA 0%, #5B21B6 100%)',
    plaqueBorder: 'rgba(192, 132, 252, 0.75)',
    wellGlow: 'radial-gradient(circle at 50% 42%, rgba(168, 85, 247, 0.26), #140E1E 78%)',
    textColor: '#FFF6E9',
    Icon: ChannelEyeIcon,
  },
};

const SocketRolePlate: React.FC<{ role: RoleSlot; muted?: boolean }> = () => null;

const CarvedEmptySocketWell: React.FC<{
  role: RoleSlot;
  highlighted: boolean;
  highlightLabel?: string;
  invalidReason?: string | null;
  isLiteFx?: boolean;
}> = ({ role, highlighted, highlightLabel, invalidReason, isLiteFx = false }) => {
  const isPerfect = highlightLabel === 'PERFECT FIT';
  const isInvalid = Boolean(invalidReason);

  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative w-[96px] h-[134px] flex flex-col items-center justify-end pb-2.5 px-1.5 transition-transform duration-150 ${
          isInvalid ? 'opacity-45' : highlighted ? 'animate-socket-pulse' : ''
        }`}
      >
        <TacticalEmptySlotSvg
          role={role}
          highlighted={highlighted && !isInvalid}
          isPerfect={isPerfect}
          invalid={isInvalid}
          isLiteFx={isLiteFx}
        />

        {isInvalid ? (
          <span className="arena-smoked-glass relative z-10 px-2 py-[2px] rounded-full border-rose-400/40 text-rose-200 text-[6.5px] font-bold tracking-tight uppercase leading-tight text-center">
            Support only
          </span>
        ) : highlighted ? (
          <span
            className={`arena-smoked-glass relative z-10 px-2 py-[2px] rounded-full text-[6.5px] font-extrabold tracking-wider uppercase leading-none whitespace-nowrap ${
              isPerfect
                ? 'border-amber-400/50 text-amber-200'
                : 'border-violet-400/50 text-violet-200'
            }`}
          >
            {isPerfect ? 'PERFECT FIT' : 'PLACE'}
          </span>
        ) : null}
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
  livingArt?: boolean;
  elementsEnabled?: boolean;
  focalScale?: 'focal' | 'flank' | 'normal';
}> = ({ side, role, card, clashFx, subLabel, livingArt = false, elementsEnabled = true, focalScale = 'focal' }) => {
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

  const scaleWrapClass =
    focalScale === 'focal'
      ? 'scale-[1.15]'
      : focalScale === 'flank'
        ? 'scale-[1.06]'
        : '';

  return (
    <div
      className={`relative flex flex-col items-center ${clashFx?.outerClass ?? ''}`}
      style={clashFx?.outerStyle}
    >
      {clashFx?.buffLabel && (
        <span className="pointer-events-none absolute -top-5 z-35 rounded-full px-1.5 py-[1px] bg-[#231C2A] border border-[#D4AF37] text-[5.8px] font-black tracking-wider text-[#F5E9D0] uppercase whitespace-nowrap">
          {clashFx.buffLabel}
        </span>
      )}

      {Boolean(clashFx?.hitFlashCrimson) && (clashFx?.damageDelta ?? 0) > 0 && (
        <span className="pointer-events-none absolute -top-5 right-0 z-40 rounded-full px-1.5 py-[1px] bg-[#6E2233] border border-[#FF8FA3] text-[7.5px] font-black text-[#F5E9D0] tabular-nums animate-float-dmg">
          -{clashFx?.damageDelta} HP
        </span>
      )}

      {clashFx?.lungeAfterimage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20"
          style={{
            transform: clashFx.lungeAfterimageOffset ?? 'translate3d(-12px, 14px, 0) scale(0.95)',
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
            element={elementsEnabled ? card.element : undefined}
            penaltyTag={card.penaltyTag}
            mythicPenalty={card.mythicPenalty}
            upgradeLevel={card.upgradeLevel}
            starTier={card.starTier}
            artSourceName={card.artSourceName}
            artMotifKey={card.artMotifKey}
            artUrl={card.artUrl}
            disableTilt
            size="slot"
            suppressHalo
          />
        </div>
      )}

      {/* Engraved Obsidian Slot Frame (96x134) with 15% Focal Clash Card elevated over the slot box */}
      <div
        className={`relative w-[96px] h-[134px] flex items-center justify-center ${
          !card.defeated ? 'animate-or-active-float' : ''
        }`}
      >
        <TacticalEmptySlotSvg role={role} highlighted={Boolean(subLabel)} />
        <div
          className={`relative z-10 origin-center transition-transform duration-150 ${scaleWrapClass} rounded-[12px] shadow-[0_20px_44px_rgba(0,0,0,0.92)] ${clashFx?.innerClass ?? ''}`}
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
            element={elementsEnabled ? card.element : undefined}
            penaltyTag={card.penaltyTag}
            mythicPenalty={card.mythicPenalty}
            upgradeLevel={card.upgradeLevel}
            starTier={card.starTier}
            artSourceName={card.artSourceName}
            artMotifKey={card.artMotifKey}
            artUrl={card.artUrl}
            serialNumber={card.serialNumber}
            existingCount={card.existingCount}
            maxSupply={card.maxSupply}
            size="slot"
            drained={card.defeated}
            livingState={livingState}
            livingCardArt={livingArt && !card.defeated}
            suppressHalo={side === 'OPPONENT'}
            clashFacingRim={card.defeated ? null : side === 'OPPONENT' ? 'bottom' : 'top'}
          />
          <TacticalCardClampOverlaySvg role={role} highlighted={Boolean(subLabel)} />

          {clashFx?.shatteringNow && (
            <div className="pointer-events-none absolute -inset-2 z-30 flex flex-col items-center justify-center">
              <CardTearApartDestroyFx className="w-[96px] h-[134px]" />
              <span className="arena-smoked-glass rounded-full px-1.5 py-[1px] border-rose-400/50 text-[6px] font-bold tracking-wider text-white uppercase">
                GRAVEYARD
              </span>
            </div>
          )}
        </div>
      </div>

      {subLabel && (
        <span className="arena-smoked-glass pointer-events-none absolute -top-2.5 z-30 rounded-full px-1.5 py-[1px] border-amber-400/55 text-[5.5px] font-black tracking-wider text-amber-100 uppercase leading-none whitespace-nowrap">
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
  highlightLabel?: string;
  invalidReason?: string | null;
  flipReady: boolean;
  resolvedCard?: ArenaCard | null;
  clashFx?: SocketClashVisualProps;
  livingArt?: boolean;
  elementsEnabled?: boolean;
  summonShockwaveKey?: number;
  focalScale?: 'focal' | 'flank' | 'normal';
  onTap: () => void;
}> = ({
  role,
  card,
  lockedSurvivor,
  canReplaceSurvivor,
  phase,
  highlighted,
  highlightLabel,
  invalidReason,
  flipReady,
  resolvedCard,
  clashFx,
  livingArt = false,
  elementsEnabled = true,
  summonShockwaveKey = 0,
  focalScale = 'focal',
  onTap,
}) => {
  if (phase === 'REVEAL' || phase === 'CLASH_RESOLVE') {
    if (clashFx?.showCrackedEmpty) {
      return (
        <div
          data-testid={`player-slot-${role}`}
          className="relative flex flex-col items-center"
        >
          <SlotSummonRingSvg side="player" role={role} active={false} />
          <div className="relative z-10">
            <TornEmptySocket roleLabel={role} />
          </div>
        </div>
      );
    }

    if (!resolvedCard) {
      return (
        <div
          data-testid={`player-slot-${role}`}
          className="relative flex flex-col items-center"
        >
          <SlotSummonRingSvg side="player" role={role} active={false} />
          <div className="relative z-10">
            <CarvedEmptySocketWell role={role} highlighted={false} />
          </div>
        </div>
      );
    }

    const revealed = phase === 'CLASH_RESOLVE' || flipReady || lockedSurvivor;

    return (
      <div
        data-testid={`player-slot-${role}`}
        className="relative flex flex-col items-center"
      >
        <SlotSummonRingSvg
          side="player"
          role={role}
          active
          shockwaveKey={phase === 'REVEAL' && flipReady && !lockedSurvivor ? 1 : summonShockwaveKey}
        />
        <div className="relative z-10">
          {revealed ? (
            <LivingBoardCardDisplay
              side="PLAYER"
              role={role}
              card={resolvedCard}
              clashFx={clashFx}
              livingArt={livingArt}
              elementsEnabled={elementsEnabled}
              focalScale={focalScale}
            />
          ) : (
            <div className="flex flex-col items-center">
              <div className="relative w-[96px] h-[134px] flex items-center justify-center">
                <TacticalEmptySlotSvg role={role} />
                <div className="relative z-10 rounded-[10px] shadow-[0_10px_22px_rgba(0,0,0,0.72)]">
                  <ArenaHiddenCardBackSvg side="player" className="w-[92px] h-[128px]" />
                  <TacticalCardClampOverlaySvg role={role} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (lockedSurvivor && card) {
    return (
      <button
        type="button"
        data-testid={`player-slot-${role}`}
        onClick={onTap}
        aria-disabled={Boolean(invalidReason)}
        title={invalidReason ?? undefined}
        aria-label={`${ROLE_META[role].title} survivor ${card.name} with ${card.currentHp} HP${canReplaceSurvivor ? '. Tap to replace or remove.' : ' on board.'}`}
        className={`relative flex flex-col items-center cursor-pointer transition-transform ${
          highlighted && !invalidReason ? 'scale-[1.04] animate-socket-pulse' : invalidReason ? 'opacity-45 cursor-not-allowed' : ''
        }`}
      >
        <SlotSummonRingSvg
          side="player"
          role={role}
          active
          shockwaveKey={summonShockwaveKey}
        />
        {invalidReason && (
          <span className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 z-35 rounded-full px-2 py-[2px] bg-[#4C1D2D] border border-rose-400/80 text-[7px] font-black text-[#FFE4E6] whitespace-nowrap">
            {invalidReason}
          </span>
        )}
        <div className="relative z-10">
          <LivingBoardCardDisplay
            side="PLAYER"
            role={role}
            card={card}
            livingArt={livingArt}
            elementsEnabled={elementsEnabled}
            focalScale={focalScale}
            subLabel={
              !invalidReason && highlighted && canReplaceSurvivor
                ? highlightLabel === 'PERFECT FIT'
                  ? 'PERFECT REPLACE'
                  : 'TAP REPLACE'
                : undefined
            }
          />
        </div>
      </button>
    );
  }

  const ringActive = Boolean(card) || (highlighted && !invalidReason);

  return (
    <button
      type="button"
      data-testid={`player-slot-${role}`}
      onClick={onTap}
      disabled={phase !== 'PLANNING'}
      aria-disabled={Boolean(invalidReason)}
      title={invalidReason ?? undefined}
      aria-label={
        invalidReason
          ? invalidReason
          : card
            ? `${ROLE_META[role].title} opening assigned ${card.name} face-up. Tap to remove or replace.`
            : `${ROLE_META[role].title} opening empty. Tap to assign selected card.`
      }
      className={`relative flex flex-col items-center transition-transform active:scale-95 ${
        invalidReason
          ? 'cursor-not-allowed'
          : 'cursor-pointer'
      } ${highlighted && !invalidReason ? 'scale-[1.04] animate-socket-pulse' : ''}`}
    >
      <SlotSummonRingSvg
        side="player"
        role={role}
        active={ringActive}
        shockwaveKey={summonShockwaveKey}
      />
      {invalidReason && (
        <span className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 z-35 rounded-full px-2 py-[2px] bg-[#4C1D2D] border border-rose-400/80 text-[7px] font-black text-[#FFE4E6] whitespace-nowrap">
          {invalidReason}
        </span>
      )}
      <div className="relative z-10">
        {card ? (
          (() => {
            const isPerfect = card.rarity === 'SHADOW' || getNativeRoleSlot(card) === role;
            return (
              <div key={card.id} className="relative flex flex-col items-center animate-card-place-drop">
                <LivingBoardCardDisplay
                  side="PLAYER"
                  role={role}
                  card={card}
                  livingArt={livingArt}
                  elementsEnabled={elementsEnabled}
                  focalScale={focalScale}
                  subLabel={isPerfect ? 'PERFECT FIT' : undefined}
                />
              </div>
            );
          })()
        ) : (
          <CarvedEmptySocketWell
            role={role}
            highlighted={highlighted}
            highlightLabel={highlightLabel}
            invalidReason={invalidReason}
          />
        )}
      </div>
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
  livingArt?: boolean;
  elementsEnabled?: boolean;
  isLivePvp?: boolean;
  liveSlot?: LiveOppSlotVisual;
  focalScale?: 'focal' | 'flank' | 'normal';
}> = ({
  role,
  phase,
  lockedSurvivorCard,
  lockedSurvivor,
  flipReady,
  revealedCard,
  clashFx,
  livingArt = false,
  elementsEnabled = true,
  isLivePvp = false,
  liveSlot,
  focalScale = 'focal',
}) => {
  const meta = ROLE_META[role];
  const isRevealOrClash = phase === 'REVEAL' || phase === 'CLASH_RESOLVE';

  if (isRevealOrClash) {
    if (clashFx?.showCrackedEmpty) {
      return (
        <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
          <SlotSummonRingSvg side="opponent" role={role} active={false} />
          <div className="relative z-10">
            <TornEmptySocket roleLabel={role} />
          </div>
        </div>
      );
    }

    if (!revealedCard) {
      return (
        <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
          <SlotSummonRingSvg side="opponent" role={role} active={false} />
          <div className="relative z-10">
            <CarvedEmptySocketWell role={role} highlighted={false} />
          </div>
        </div>
      );
    }

    const revealed = phase === 'CLASH_RESOLVE' || flipReady || lockedSurvivor;

    return (
      <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
        <SlotSummonRingSvg
          side="opponent"
          role={role}
          active
          shockwaveKey={phase === 'REVEAL' && flipReady && !lockedSurvivor ? 1 : liveSlot?.animKey}
        />
        <div className="relative z-10">
          {revealed ? (
            <div className={phase === 'REVEAL' && !lockedSurvivor ? 'animate-card-reveal-flip' : ''}>
              <LivingBoardCardDisplay
                side="OPPONENT"
                role={role}
                card={revealedCard}
                clashFx={clashFx}
                livingArt={livingArt}
                elementsEnabled={elementsEnabled}
                focalScale={focalScale}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="relative w-[96px] h-[134px] flex items-center justify-center">
                <TacticalEmptySlotSvg role={role} />
                <div className="relative z-10 rounded-[10px] shadow-[0_10px_22px_rgba(0,0,0,0.72)]">
                  <ArenaHiddenCardBackSvg side="opponent" className="w-[92px] h-[128px]" />
                  <TacticalCardClampOverlaySvg role={role} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (lockedSurvivor && lockedSurvivorCard) {
    return (
      <div data-testid={`opp-slot-${role}`} className="relative flex flex-col items-center">
        <SlotSummonRingSvg
          side="opponent"
          role={role}
          active
          shockwaveKey={liveSlot?.skillFlashKey}
        />
        {(liveSlot?.skillFlashKey ?? 0) > 0 && (
          <span
            key={`sk-${liveSlot?.skillFlashKey}`}
            aria-hidden="true"
            className="animate-opp-skill-target pointer-events-none absolute -inset-1.5 rounded-[16px] border-2 border-[#FFD479] z-20"
          />
        )}
        <div className="relative z-10">
          <LivingBoardCardDisplay
            side="OPPONENT"
            role={role}
            card={lockedSurvivorCard}
            livingArt={livingArt}
            elementsEnabled={elementsEnabled}
            focalScale={focalScale}
          />
        </div>
      </div>
    );
  }

  // Empty at start until opponent places a card live via opponent_move
  if (isLivePvp && !liveSlot?.occupied) {
    return (
      <div data-testid={`opp-slot-${role}`} data-opp-occupied="false" className="relative flex flex-col items-center">
        <SlotSummonRingSvg
          side="opponent"
          role={role}
          active={false}
          shockwaveKey={liveSlot?.skillFlashKey}
        />
        {(liveSlot?.skillFlashKey ?? 0) > 0 && (
          <span
            key={`sk-${liveSlot?.skillFlashKey}`}
            aria-hidden="true"
            className="animate-opp-skill-target pointer-events-none absolute -inset-1.5 rounded-[16px] border-2 border-[#FFD479] z-20"
          />
        )}
        <div className="relative z-10">
          <CarvedEmptySocketWell role={role} highlighted={false} />
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid={`opp-slot-${role}`}
      data-opp-occupied={isLivePvp ? 'true' : 'false'}
      data-card-back-id={liveSlot?.cardBackId ?? undefined}
      className="relative flex flex-col items-center"
    >
      <SlotSummonRingSvg
        side="opponent"
        role={role}
        active={isLivePvp && Boolean(liveSlot?.occupied)}
        shockwaveKey={isLivePvp ? liveSlot?.animKey : 0}
      />
      <div className="relative z-10">
        {isLivePvp ? (
          <div
            key={`${liveSlot?.cardBackId ?? 'back'}-${liveSlot?.animKey ?? 0}`}
            className={`relative flex flex-col items-center ${liveSlot?.animKey ? 'animate-opp-card-slide-in' : ''}`}
          >
            {(liveSlot?.animKey ?? 0) > 0 && (
              <span
                aria-hidden="true"
                className="animate-opp-place-flash pointer-events-none absolute -inset-1 rounded-[16px] border-2 border-[#FFD479]"
              />
            )}
            {(liveSlot?.skillFlashKey ?? 0) > 0 && (
              <span
                key={`sk-${liveSlot?.skillFlashKey}`}
                aria-hidden="true"
                className="animate-opp-skill-target pointer-events-none absolute -inset-2 rounded-[18px] border-2 border-[#F5B94A]"
              />
            )}
            <div className="relative w-[96px] h-[134px] flex items-center justify-center">
              <TacticalEmptySlotSvg role={role} />
              <div className="relative z-10 rounded-[10px] shadow-[0_10px_22px_rgba(0,0,0,0.72)]">
                <ArenaHiddenCardBackSvg side="opponent" className="w-[92px] h-[128px]" />
                <TacticalCardClampOverlaySvg role={role} />
              </div>
            </div>
          </div>
        ) : (
          <CarvedEmptySocketWell role={role} highlighted={false} />
        )}
      </div>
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
  isLiteFx = false,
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
    !isLiteFx && (role === 'WARRIOR' || role === 'SENTINEL') && sub === 'LUNGE';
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
      className="absolute inset-0 z-50 flex items-end justify-center"
      style={{ background: 'rgba(0, 0, 0, 0.72)' }}
      onClick={onClose}
    >
      {/* Zero-Blur Smoked Liquid Glass Graveyard Bottom Sheet */}
      <div
        className="arena-smoked-glass animate-sheet-up relative w-full max-w-[430px] rounded-t-[28px] border-b-0 overflow-hidden flex flex-col px-5 pt-2.5 pb-[max(18px,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pb-2">
          <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between pb-2.5 border-b border-[#FFF6E9]/12">
          <div className="flex items-center gap-2.5">
            <GraveyardSkullIcon className="w-7 h-7 shrink-0" />
            <div>
              <h2 className="rpg-engraved-title text-[13.5px] font-black tracking-wider text-[#FFF6E9] uppercase leading-tight">
                {title}
              </h2>
              <p className="text-[10px] font-bold text-[#B8A9C9]">
                {entries.length} shattered vessel{entries.length === 1 ? '' : 's'} · Swipe row
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('soft');
              onClose();
            }}
            aria-label="Close Graveyard"
            className="apple-btn-press df-mini-well w-11 h-11 min-w-[44px] min-h-[44px] -my-1 -mr-1.5 rounded-full flex items-center justify-center cursor-pointer"
          >
            <CloseRuneIcon className="w-5.5 h-5.5" />
          </button>
        </div>

        {/* Horizontal Swipeable Row */}
        <div
          data-scrollable="true"
          className="relative z-10 mt-3 flex flex-row gap-3 overflow-x-auto snap-x snap-mandatory pb-2 items-stretch min-h-[196px]"
        >
          {entries.length === 0 ? (
            <div className="w-full flex flex-col items-center justify-center text-center px-4 py-6">
              <GraveyardSkullIcon className="w-12 h-12 opacity-45 mb-2" />
              <p className="text-xs font-extrabold text-[#FFF6E9]">No cards lost yet.</p>
              <p className="mt-1 text-[10.5px] text-[#B8A9C9]">
                Cards reduced to 0 HP shatter into the Graveyard.
              </p>
            </div>
          ) : (
            entries.map((entry, idx) => {
              const roleRim =
                entry.role === 'WARRIOR'
                  ? '#F26B7A'
                  : entry.role === 'SENTINEL'
                    ? '#6BCBEF'
                    : '#3DDC97';
              return (
                <div
                  key={`${entry.card.id}-${idx}`}
                  className="snap-center shrink-0 w-[132px] rounded-[18px] bg-[#1E1726] p-2 flex flex-col justify-between gap-1.5 relative overflow-hidden"
                  style={{
                    borderTop: `2px solid ${roleRim}`,
                    borderLeft: '1px solid rgba(255,246,233,0.18)',
                    borderRight: '1px solid rgba(255,246,233,0.12)',
                    borderBottom: '2px solid #100C14',
                    boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.15), 0 4px 0 #100C14',
                  }}
                >
                  <LiquidGlassOverlay
                    tone={entry.role === 'WARRIOR' ? 'crimson' : entry.role === 'SENTINEL' ? 'cyan' : 'emerald'}
                    compact
                    showCaustic={false}
                    roundedClass="rounded-[18px]"
                  />

                  <div className="relative flex items-center justify-between text-[7.5px] font-black uppercase">
                    <span
                      className="rounded-full px-1.5 py-[1px] text-[#FFF6E9]"
                      style={{ backgroundColor: '#2B2235', border: `1px solid ${roleRim}` }}
                    >
                      {entry.role.slice(0, 3)}
                    </span>
                    <span className="text-[#FFD479] tabular-nums">Turn {entry.turnLost}</span>
                  </div>

                  {/* Mini Card Artwork Window */}
                  <div
                    className="relative w-full h-[84px] rounded-[12px] overflow-hidden border bg-[#141117]"
                    style={{ borderColor: roleRim }}
                  >
                    <CardVectorIllustration
                      name={entry.card.artSourceName ?? entry.card.name}
                      special={entry.card.special}
                      rarity={entry.card.rarity}
                      artMotifKey={entry.card.artMotifKey}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1 right-1 rounded-md px-1 py-[1px] bg-[#6E2233] border border-[#FF8FA3]/80 text-[6.5px] font-black text-[#FFF6E9] uppercase">
                      0 HP
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10.5px] font-black text-[#FFF6E9] truncate leading-tight">
                      {entry.card.name}
                    </p>
                    <p className="text-[8.5px] font-bold text-[#6BCBEF] tabular-nums mt-0.5 truncate">
                      ATK {entry.card.atk} · DEF {entry.card.def}
                    </p>
                    <p className="mt-1 rounded-lg bg-[#5A202D] border border-[#F26B7A]/45 px-1.5 py-0.5 text-[8px] font-semibold text-[#FFF6E9] leading-tight line-clamp-2">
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
  isPractice = false,
  practiceDifficulty = 'PASSIVE',
  customSlots,
  elementsEnabled = true,
  botId,
  opponent,
  matchedBattle,
  onBase,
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
      deckSlots: customSlots ?? player.deckSlots,
      shadowMonarchLevel,
      mode,
      playerName: player.username,
      playerRank: player.rank,
      playerWinStreak: player.streak,
      isFinalTrial,
      isPractice,
      practiceBotDifficulty: practiceDifficulty,
      elementsEnabled,
      opponentName: opponent?.name,
      opponentRank: opponent?.rank,
      opponentRankLabel: opponent
        ? `${opponent.rank}-RANK${opponent.type === 'BOT' ? ' BOT' : ''}`
        : undefined,
      unlimitedTurns: true,
      effectRegistry: player.dynamicEffects,
    });
  });
  const [initializingBattle, setInitializingBattle] = useState<boolean>(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(TURN_TIMER_SECONDS);
  const [flipReady, setFlipReady] = useState<boolean>(false);
  const [clashSubPhase, setClashSubPhase] = useState<ClashSubPhase>('MAGE_CHANNEL');
  const [lungePulse, setLungePulse] = useState<boolean>(false);
  const [fadeMathPlaque, setFadeMathPlaque] = useState<boolean>(false);
  const [graveyardModalSide, setGraveyardModalSide] = useState<'PLAYER' | 'OPPONENT' | null>(null);
  const [inspectedCard, setInspectedCard] = useState<ShadowCard | null>(null);
  const [selectedFlexCardId, setSelectedFlexCardId] = useState<string | null>(null);
  const [flexDrawerOpen, setFlexDrawerOpen] = useState<boolean>(false);
  const [practiceMathOpen, setPracticeMathOpen] = useState<boolean>(false);
  const [scoutModalOpen, setScoutModalOpen] = useState<boolean>(false);
  const [playerInspectSide, setPlayerInspectSide] = useState<'PLAYER' | 'OPPONENT' | null>(null);
  const [playerInspectArchetype, setPlayerInspectArchetype] = useState<DuelPassArchetype | null>(null);
  const [playerInspectDeckOpen, setPlayerInspectDeckOpen] = useState<boolean>(false);
  const [surrenderModalOpen, setSurrenderModalOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('ascension_arena_muted') === '1';
    } catch {
      return false;
    }
  });
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [dragHoverRole, setDragHoverRole] = useState<RoleSlot | null>(null);
  const handPointerRef = useRef<{
    cardId: string;
    card: ArenaCard;
    startX: number;
    startY: number;
    moved: boolean;
    longPressed: boolean;
    holdTimer: number | null;
  } | null>(null);
  const [planningSubPhase, setPlanningSubPhase] = useState<'CLASH' | 'FLEX'>('CLASH');
  const [coreHealFlash, setCoreHealFlash] = useState<boolean>(false);
  const [skillNowMs, setSkillNowMs] = useState<number>(() => Date.now());
  const [activatingSkillId, setActivatingSkillId] = useState<string | null>(null);
  const [activeSkillFx, setActiveSkillFx] = useState<DuelSkillActivationRecord | null>(null);
  const [wsOppAssignedCount, setWsOppAssignedCount] = useState<number>(0);
  const [wsOppLocked, setWsOppLocked] = useState<boolean>(false);
  const [wsSelfLocked, setWsSelfLocked] = useState<boolean>(false);
  const [wsOppDisconnected, setWsOppDisconnected] = useState<boolean>(false);
  const [wsGraceEndsAt, setWsGraceEndsAt] = useState<number | null>(null);
  const [wsOppRetryInfo, setWsOppRetryInfo] = useState<{
    attempt: number;
    maxRetries: number;
    paused: boolean;
    pausedRemainingMs: number | null;
    nextRetryAt?: number | null;
  } | null>(null);
  const [wsTurnStage, setWsTurnStage] = useState<
    'CLASH_REVEAL' | 'ACTIVATION' | 'BATTLE_DECLARATION' | 'FIRST_PLAYER_TURN' | 'SECOND_PLAYER_TURN' | 'CLASH_ANIM' | 'FINISHED'
  >('ACTIVATION');
  const [localStage, setLocalStage] = useState<'ACTIVATION' | 'BATTLE_DECLARATION'>('ACTIVATION');
  const [penaltyFlashText, setPenaltyFlashText] = useState<string | null>(null);
  const [wsPhaseNumber, setWsPhaseNumber] = useState<number>(1);
  const [wsFirstPlayerId, setWsFirstPlayerId] = useState<string | null>(null);
  const [wsFirstPlayerName, setWsFirstPlayerName] = useState<string>('');
  const [wsPhaseBanner, setWsPhaseBanner] = useState<string | null>(null);
  const [wsOppSkillPulse, setWsOppSkillPulse] = useState<number>(0);
  const [wsOppSlotState, setWsOppSlotState] = useState<Record<RoleSlot, LiveOppSlotVisual>>(DEFAULT_OPP_SLOT_VISUALS);
  const [slotSummonKeys, setSlotSummonKeys] = useState<Record<RoleSlot, number>>({
    WARRIOR: 0,
    SENTINEL: 0,
    MAGE: 0,
  });
  const isLivePvp = !isPractice && opponent?.type === 'PLAYER' && Boolean(matchedBattle?.battleId);
  const isLiteFx = resolveIsLiteFx(player.performanceMode);
  const [resyncPending, setResyncPending] = useState<boolean>(false);
  const activationSecondsCap = duel.balanceConfigSnapshot?.activationTimerSeconds ?? DEFAULT_ACTIVATION_SECONDS;
  const battleDeclareSecondsCap = duel.balanceConfigSnapshot?.battleDeclareTimerSeconds ?? DEFAULT_BATTLE_DECLARE_SECONDS;
  const serverTurnEndsAtRef = useRef<number | null>(null);
  const serverClockOffsetRef = useRef<number>(0);
  const lastTimeoutCheckAtRef = useRef<number>(0);
  const lastOppSeqRef = useRef<number>(0);
  const clashStartTimerRef = useRef<number | null>(null);
  const clashPhaseTimersRef = useRef<number[]>([]);
  const warnedCountdownRef = useRef<Set<string>>(new Set());
  const skillFxTimerRef = useRef<number | null>(null);
  const penaltyTimerRef = useRef<number | null>(null);
  const prevSyncedSlotsRef = useRef<Record<RoleSlot, string | null>>({
    WARRIOR: null,
    SENTINEL: null,
    MAGE: null,
  });
  const outcomeAppliedRef = useRef(false);
  const duelRef = useRef(duel);
  duelRef.current = duel;

  useEffect(() => {
    const cfg = duel.balanceConfigSnapshot;
    setHapticPolicy({
      isLiteMode: resolveIsLiteFx(player.performanceMode),
      ...(typeof cfg?.hapticsEnabled === 'boolean' ? { hapticsEnabled: cfg.hapticsEnabled } : {}),
      ...(typeof cfg?.hapticsOnLite === 'boolean' ? { hapticsOnLite: cfg.hapticsOnLite } : {}),
    });
  }, [player.performanceMode, duel.balanceConfigSnapshot]);

  const triggerPenaltyBanner = (text: string) => {
    setPenaltyFlashText(text);
    if (penaltyTimerRef.current !== null) {
      window.clearTimeout(penaltyTimerRef.current);
    }
    penaltyTimerRef.current = window.setTimeout(() => setPenaltyFlashText(null), 1800);
  };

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

  const startServerSession = (epoch: number) => {
    setInitializingBattle(true);
    serverSessionRef.current = null;
    pendingTurnRef.current = null;
    submittingPhaseRef.current = false;
    assignQueueRef.current = Promise.resolve();
    prevSyncedSlotsRef.current = { WARRIOR: null, SENTINEL: null, MAGE: null };
    setLocalStage('ACTIVATION');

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
        if (isAwsBackendConfigured() && !hasTelegramInitData()) {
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

        const res = await startServerBattle({
          mode,
          fromScenario,
          isFinalTrial,
          isPractice,
          practiceDifficulty,
          customSlots,
          botId,
          opponent,
        });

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
              ? isPractice
                ? 'Practice Room ready — local simulation active.'
                : 'Preview Arena — running local duel simulation.'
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
  }, [mode, fromScenario, isFinalTrial, isPractice, practiceDifficulty, botId, matchedBattle?.battleId]);

  // Real-time WebSocket push subscription for simultaneous Palace-Openings 3-stage rounds & ping/latency
  useEffect(() => {
    const activeBattleId = matchedBattle?.battleId ?? serverSessionRef.current?.battleId ?? null;
    wsClient.connect();
    if (activeBattleId) {
      wsClient.setActiveBattleId(activeBattleId);
      wsClient.send({ type: 'join_battle', battleId: activeBattleId, enterArena: true, readyForPhase: true });
    }

    const syncOppSlotsFromSnapshot = (rawSlots: unknown, seqHint?: number) => {
      if (!rawSlots || typeof rawSlots !== 'object') return;
      const rec = rawSlots as Record<string, { occupied?: boolean; cardBackId?: string | null }>;
      if (typeof seqHint === 'number' && seqHint >= lastOppSeqRef.current) {
        lastOppSeqRef.current = seqHint;
      }
      setWsOppSlotState((prev) => {
        const next: Record<RoleSlot, LiveOppSlotVisual> = { ...prev };
        for (const r of ROLE_SLOTS) {
          const entry = rec[r];
          if (!entry) continue;
          const occ = Boolean(entry.occupied);
          next[r] = {
            ...prev[r],
            occupied: occ,
            cardBackId: typeof entry.cardBackId === 'string' ? entry.cardBackId : null,
          };
        }
        return next;
      });
    };

    const startSynchronizedClash = (ev: Record<string, unknown>) => {
      const clashedDuel = ev.clashedDuel as ColiseumDuelState | undefined;
      const nextDuel = ev.nextDuel as ColiseumDuelState | undefined;
      const serverPlayer = (ev.player as PlayerState | undefined) ?? player;
      if (!clashedDuel || !nextDuel) return;
      if (typeof ev.serverNowMs === 'number') {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      if (typeof ev.countdownEndsAt === 'number') {
        serverTurnEndsAtRef.current = ev.countdownEndsAt;
      }
      setWsTurnStage('CLASH_ANIM');
      setWsSelfLocked(false);
      setWsOppLocked(false);
      setWsOppAssignedCount(0);
      submittingPhaseRef.current = false;

      pendingTurnRef.current = {
        clashedDuel,
        nextDuel,
        serverPlayer,
        rewardsBlocked: Boolean(ev.rewardsBlocked),
      };

      const revealNow = () => {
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
          pendingPlayerFormation: revealedPlayerForm,
          pendingOpponentFormation: revealedOppForm,
          combatLog: [
            'Both commanders locked — REVEALING...',
            'FRONT-L · FRONT-R · MAGE prepare Palace Clash!',
          ],
        }));

        if (!ev.battleEnded) {
          setWsOppSlotState(DEFAULT_OPP_SLOT_VISUALS);
        }
      };

      if (clashStartTimerRef.current !== null) {
        window.clearTimeout(clashStartTimerRef.current);
        clashStartTimerRef.current = null;
      }
      const clashStartAt = typeof ev.clashStartAt === 'number' ? ev.clashStartAt : null;
      const delayMs = clashStartAt !== null
        ? Math.max(0, clashStartAt - (Date.now() + serverClockOffsetRef.current))
        : 0;
      if (delayMs > 16) {
        clashStartTimerRef.current = window.setTimeout(revealNow, delayMs);
      } else {
        revealNow();
      }
    };

    const unsubResyncPending = wsClient.on('resync_pending', () => {
      if (isLivePvp) {
        setResyncPending(true);
      }
    });

    const unsubResyncSnap = wsClient.on('resync_snapshot', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      setResyncPending(false);
      if (typeof ev.serverNowMs === 'number') {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      if (typeof ev.countdownEndsAt === 'number') {
        serverTurnEndsAtRef.current = ev.countdownEndsAt;
      }
      if (
        ev.turnStage === 'CLASH_REVEAL' ||
        ev.turnStage === 'ACTIVATION' ||
        ev.turnStage === 'BATTLE_DECLARATION' ||
        ev.turnStage === 'FIRST_PLAYER_TURN' ||
        ev.turnStage === 'SECOND_PLAYER_TURN' ||
        ev.turnStage === 'CLASH_ANIM' ||
        ev.turnStage === 'FINISHED'
      ) {
        setWsTurnStage(ev.turnStage);
      }
      if (ev.opponentSlotState) {
        syncOppSlotsFromSnapshot(ev.opponentSlotState, typeof ev.opponentMoveSeq === 'number' ? ev.opponentMoveSeq : undefined);
      }
      if (typeof ev.opponentLocked === 'boolean') setWsOppLocked(ev.opponentLocked);
      if (typeof ev.selfLocked === 'boolean') setWsSelfLocked(ev.selfLocked);
      if (ev.duel && typeof ev.duel === 'object') {
        setDuel(ev.duel as ColiseumDuelState);
      }
      if (Array.isArray(ev.pendingPenaltyEvents)) {
        const myId = wsClient.getSelfPlayerId();
        for (const pe of ev.pendingPenaltyEvents as Array<Record<string, unknown>>) {
          const hpDelta = typeof pe.hpDelta === 'number' ? pe.hpDelta : -3;
          const isSelf = pe.isSelf !== undefined ? Boolean(pe.isSelf) : pe.playerId === myId;
          if (isSelf) {
            triggerPenaltyBanner(`TIMEOUT PENALTY ${hpDelta} HP`);
            onNotice(`Timeout penalty applied (${hpDelta} HP)`);
          }
        }
      }
    });

    const unsubPhaseStart = wsClient.on('phase_start', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      setResyncPending(false);
      if (typeof ev.serverNowMs === 'number') {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      const phaseNum = typeof ev.phaseNumber === 'number' ? ev.phaseNumber : 1;
      const stageRaw = typeof ev.turnStage === 'string' ? ev.turnStage : 'ACTIVATION';
      const firstId = typeof ev.firstPlayerId === 'string' ? ev.firstPlayerId : null;
      const firstName = typeof ev.firstPlayerName === 'string' ? ev.firstPlayerName : 'Commander';
      setWsPhaseNumber(phaseNum);
      setWsFirstPlayerId(firstId);
      setWsFirstPlayerName(firstName);
      setWsTurnStage(
        stageRaw === 'BATTLE_DECLARATION' || stageRaw === 'FIRST_PLAYER_TURN' || stageRaw === 'SECOND_PLAYER_TURN'
          ? stageRaw
          : 'ACTIVATION',
      );
      setWsSelfLocked(false);
      setWsOppLocked(false);
      setWsOppAssignedCount(0);
      submittingPhaseRef.current = false;
      const deadline =
        typeof ev.activationDeadline === 'number'
          ? ev.activationDeadline
          : typeof ev.countdownEndsAt === 'number'
            ? ev.countdownEndsAt
            : typeof ev.firstDeadline === 'number'
              ? ev.firstDeadline
              : null;
      if (deadline !== null) {
        serverTurnEndsAtRef.current = deadline;
      }
      if (ev.slotStateByPlayer && typeof ev.slotStateByPlayer === 'object') {
        const map = ev.slotStateByPlayer as Record<string, unknown>;
        const myId = wsClient.getSelfPlayerId();
        const oppEntry = Object.entries(map).find(([pid]) => (myId ? pid !== myId : pid !== firstId));
        if (oppEntry) syncOppSlotsFromSnapshot(oppEntry[1]);
      }
      const banner = `Round ${phaseNum} · Activation Stage (${activationSecondsCap}s)`;
      setWsPhaseBanner(banner);
      window.setTimeout(() => setWsPhaseBanner((cur) => (cur === banner ? null : cur)), 2400);
      onNotice(banner);
    });

    const unsubStageChange = wsClient.on('stage_change', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      setResyncPending(false);
      if (typeof ev.serverNowMs === 'number') {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      if (typeof ev.battleDeclareDeadline === 'number') {
        serverTurnEndsAtRef.current = ev.battleDeclareDeadline;
      } else if (typeof ev.countdownEndsAt === 'number') {
        serverTurnEndsAtRef.current = ev.countdownEndsAt;
      }
      setWsTurnStage('BATTLE_DECLARATION');
      setWsSelfLocked(false);
      setWsOppLocked(false);
      submittingPhaseRef.current = false;
      const banner = `Stage 2 · Declare Secret Pairing (${battleDeclareSecondsCap}s)`;
      setWsPhaseBanner(banner);
      window.setTimeout(() => setWsPhaseBanner((cur) => (cur === banner ? null : cur)), 2400);
      onNotice(banner);
    });

    const unsubActivationLocked = wsClient.on('activation_locked', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      if (ev.isSelf) {
        setWsSelfLocked(true);
        submittingPhaseRef.current = false;
      } else {
        setWsOppLocked(true);
        if (typeof ev.occupiedCount === 'number') {
          setWsOppAssignedCount(ev.occupiedCount);
        }
        onNotice(`${duelRef.current.opponentName} locked Stage 1 board!`);
      }
    });

    const unsubPairingLocked = wsClient.on('pairing_locked', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      if (ev.isSelf) {
        setWsSelfLocked(true);
        submittingPhaseRef.current = false;
      } else {
        setWsOppLocked(true);
        onNotice(`${duelRef.current.opponentName} locked secret pairing!`);
      }
    });

    const unsubPenalty = wsClient.on('penalty_applied', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      const hpDelta = typeof ev.hpDelta === 'number' ? ev.hpDelta : -3;
      const isSelf = ev.isSelf !== undefined ? Boolean(ev.isSelf) : ev.playerId === wsClient.getSelfPlayerId();
      if (typeof ev.playerHp === 'number') {
        setDuel((prev) => ({
          ...prev,
          ...(isSelf ? { playerHp: ev.playerHp as number } : { opponentHp: ev.playerHp as number }),
        }));
      }
      if (isSelf) {
        triggerPenaltyBanner(`TIMEOUT PENALTY ${hpDelta} HP`);
        onNotice(`Timeout penalty applied (${hpDelta} HP)`);
      } else {
        onNotice(`${duelRef.current.opponentName} timed out (${hpDelta} HP)`);
      }
    });

    const unsubOppMove = wsClient.on('opponent_move', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      const seq = typeof ev.seq === 'number' ? ev.seq : 0;
      if (seq > 0 && seq <= lastOppSeqRef.current) return;
      if (seq > 0) lastOppSeqRef.current = seq;
      if (typeof ev.occupiedCount === 'number') {
        setWsOppAssignedCount(ev.occupiedCount);
      }

      const moveAction = String(ev.action ?? '');
      const normalizeSlot = (raw: unknown): RoleSlot | null =>
        raw === 'WARRIOR' || raw === 'FRONT_LEFT'
          ? 'WARRIOR'
          : raw === 'SENTINEL' || raw === 'FRONT_RIGHT'
            ? 'SENTINEL'
            : raw === 'MAGE'
              ? 'MAGE'
              : null;
      const slot = normalizeSlot(ev.slot);
      const fromSlot = normalizeSlot(ev.fromSlot);
      const toSlot = normalizeSlot(ev.toSlot ?? ev.slot);
      const backId = typeof ev.cardBackId === 'string' ? ev.cardBackId : null;

      if (moveAction === 'skill_select' || moveAction === 'mage_target') {
        setWsOppSkillPulse((k) => k + 1);
        const targetS = slot ?? 'MAGE';
        setWsOppSlotState((prev) => ({
          ...prev,
          [targetS]: { ...prev[targetS], skillFlashKey: prev[targetS].skillFlashKey + 1 },
        }));
        return;
      }

      setWsOppSlotState((prev) => {
        const next: Record<RoleSlot, LiveOppSlotVisual> = { ...prev };
        if (moveAction === 'swap' && fromSlot && toSlot && fromSlot !== toSlot) {
          const fromEntry = prev[fromSlot];
          const toEntry = prev[toSlot];
          next[fromSlot] = {
            ...toEntry,
            animKey: prev[fromSlot].animKey + 1,
            lastAction: toEntry.occupied ? 'swap' : 'remove',
          };
          next[toSlot] = {
            ...fromEntry,
            animKey: prev[toSlot].animKey + 1,
            lastAction: fromEntry.occupied ? 'swap' : 'remove',
          };
        } else if (moveAction === 'move' && fromSlot && slot) {
          next[fromSlot] = { ...prev[fromSlot], occupied: false, cardBackId: null, lastAction: 'remove' };
          next[slot] = {
            ...prev[slot],
            occupied: true,
            cardBackId: backId ?? prev[fromSlot].cardBackId,
            animKey: prev[slot].animKey + 1,
            lastAction: 'move',
          };
        } else if (moveAction === 'remove' && slot) {
          next[slot] = { ...prev[slot], occupied: false, cardBackId: null, lastAction: 'remove' };
        } else if (moveAction === 'place' && slot) {
          next[slot] = {
            ...prev[slot],
            occupied: true,
            cardBackId: backId,
            animKey: prev[slot].animKey + 1,
            lastAction: 'place',
          };
        }
        return next;
      });
    });

    const unsubFirstLocked = wsClient.on('first_player_locked', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      if (typeof ev.serverNowMs === 'number') {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      if (typeof ev.secondDeadline === 'number') {
        serverTurnEndsAtRef.current = ev.secondDeadline;
      }
      if (typeof ev.assignedCount === 'number') {
        setWsOppAssignedCount(ev.assignedCount);
      }
      if (ev.isSelfFirst) {
        setWsSelfLocked(true);
        submittingPhaseRef.current = false;
      } else {
        setWsOppLocked(true);
        submittingPhaseRef.current = false;
      }
    });

    const unsubTimeoutAuto = wsClient.on('turn_timeout_autoassigned', (ev) => {
      const myId = wsClient.getSelfPlayerId();
      if (ev.playerId && myId && ev.playerId === myId) {
        onNotice('Time out — server auto-assigned formation.');
      } else {
        onNotice(`${duelRef.current.opponentName} timed out — auto-assigned.`);
      }
    });

    const unsubState = wsClient.on('state_update', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      setResyncPending(false);
      if (typeof ev.serverNowMs === 'number') {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      if (typeof ev.countdownEndsAt === 'number') {
        serverTurnEndsAtRef.current = ev.countdownEndsAt;
      }
      if (typeof ev.phaseNumber === 'number') {
        setWsPhaseNumber(ev.phaseNumber);
      }
      if (typeof ev.firstPlayerId === 'string') {
        setWsFirstPlayerId(ev.firstPlayerId);
      }
      if (typeof ev.firstPlayerName === 'string') {
        setWsFirstPlayerName(ev.firstPlayerName);
      }
      if (
        ev.turnStage === 'CLASH_REVEAL' ||
        ev.turnStage === 'ACTIVATION' ||
        ev.turnStage === 'BATTLE_DECLARATION' ||
        ev.turnStage === 'FIRST_PLAYER_TURN' ||
        ev.turnStage === 'SECOND_PLAYER_TURN' ||
        ev.turnStage === 'CLASH_ANIM' ||
        ev.turnStage === 'FINISHED'
      ) {
        setWsTurnStage(ev.turnStage);
      }
      if (typeof ev.opponentAssignedCount === 'number') {
        setWsOppAssignedCount(ev.opponentAssignedCount);
      }
      if (ev.opponentSlotState) {
        syncOppSlotsFromSnapshot(ev.opponentSlotState, typeof ev.opponentMoveSeq === 'number' ? ev.opponentMoveSeq : undefined);
      }
      if (typeof ev.opponentLocked === 'boolean') {
        setWsOppLocked(ev.opponentLocked);
      }
      if (typeof ev.selfLocked === 'boolean') {
        setWsSelfLocked(ev.selfLocked);
      }
      if (typeof ev.opponentDisconnected === 'boolean') {
        setWsOppDisconnected(ev.opponentDisconnected);
        setWsGraceEndsAt(typeof ev.disconnectGraceEndsAt === 'number' ? ev.disconnectGraceEndsAt : null);
        if (ev.opponentDisconnected) {
          setWsOppRetryInfo({
            attempt: typeof ev.reconnectAttempt === 'number' ? ev.reconnectAttempt : 1,
            maxRetries: typeof ev.maxRetries === 'number' ? ev.maxRetries : 5,
            paused: Boolean(ev.paused),
            pausedRemainingMs: typeof ev.pausedRemainingMs === 'number' ? ev.pausedRemainingMs : null,
            nextRetryAt: typeof ev.nextRetryAt === 'number' ? ev.nextRetryAt : null,
          });
        } else {
          setWsOppRetryInfo(null);
        }
      }
      if (ev.duel && typeof ev.duel === 'object' && duelRef.current.phase === 'PLANNING' && !wsSelfLocked) {
        setDuel(ev.duel as ColiseumDuelState);
      }
    });

    const unsubClash = wsClient.on('clash_resolved', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      setResyncPending(false);
      startSynchronizedClash(ev);
    });

    const unsubEnd = wsClient.on('battle_end', (ev) => {
      const bid = typeof ev.battleId === 'string' ? ev.battleId : '';
      const curBid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (curBid && bid && bid !== curBid) return;
      setResyncPending(false);
      setWsTurnStage('FINISHED');
      const reason = typeof ev.reason === 'string' ? ev.reason : '';
      if (ev.nextDuel) {
        const nextDuel = ev.nextDuel as ColiseumDuelState;
        const serverPlayer = (ev.player as PlayerState | undefined) ?? player;
        pendingTurnRef.current = {
          clashedDuel: pendingTurnRef.current?.clashedDuel ?? nextDuel,
          nextDuel: {
            ...nextDuel,
            phase: 'DUEL_END',
            ...(reason && !nextDuel.endReason ? { endReason: reason as ColiseumDuelState['endReason'] } : {}),
            ...(reason && !nextDuel.defeatReason
              ? {
                  defeatReason:
                    reason === 'EXHAUSTION'
                      ? 'Vessel Exhaustion — no cards left in hand or slots.'
                      : reason === 'ROUND_CAP'
                        ? 'Round 25 cap reached — higher HP wins, equal HP draws.'
                        : reason === 'STALEMATE'
                          ? 'Stalemate — 2 consecutive zero-damage rounds.'
                          : reason === 'DRAW'
                            ? 'Draw — Mutual KO or equal stalemate finish.'
                            : reason === 'OPPONENT_DISCONNECTED'
                              ? (ev.winnerId === wsClient.getSelfPlayerId()
                                  ? 'Victory — opponent disconnected and failed all 5 reconnect retries.'
                                  : 'Defeat — failed to reconnect within 5 retries.')
                              : reason === 'FORFEIT'
                                ? 'Victory by opponent disconnect forfeit.'
                                : 'KO — Player HP reached 0.',
                }
              : {}),
          },
          serverPlayer,
          rewardsBlocked: false,
        };
        if (ev.forfeit || reason === 'OPPONENT_DISCONNECTED') {
          setDuel(pendingTurnRef.current.nextDuel);
          setWsOppDisconnected(false);
          setWsGraceEndsAt(null);
          setWsOppRetryInfo(null);
        }
      }
    });

    const unsubSupply = wsClient.on('supply_updated', (ev) => {
      const updates = Array.isArray(ev.updates)
        ? (ev.updates as Array<{ cardId: string; existingCount: number; maxSupply: number | null }>)
        : [];
      if (updates.length === 0) return;
      const byId = new Map(updates.map((u) => [u.cardId, u]));
      setPlayer((prev) => ({
        ...prev,
        deck: prev.deck.map((c) => {
          const hit = byId.get(c.sourceCardId ?? c.id);
          return hit ? { ...c, existingCount: hit.existingCount, maxSupply: hit.maxSupply } : c;
        }),
      }));
    });

    const unsubOppDisc = wsClient.on('opponent_disconnected', (ev) => {
      if (typeof ev.serverNowMs === 'number') {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      const attempt = typeof ev.reconnectAttempt === 'number' ? ev.reconnectAttempt : 1;
      const maxRetries = typeof ev.maxRetries === 'number' ? ev.maxRetries : 5;
      const paused = ev.paused !== false;
      const pausedRemainingMs = typeof ev.pausedRemainingMs === 'number' ? ev.pausedRemainingMs : null;
      const nextRetryAt =
        typeof ev.nextRetryAt === 'number'
          ? ev.nextRetryAt
          : typeof ev.nextRetryInMs === 'number'
            ? Date.now() + serverClockOffsetRef.current + ev.nextRetryInMs
            : null;
      setWsOppDisconnected(true);
      setWsGraceEndsAt(typeof ev.graceEndsAt === 'number' ? ev.graceEndsAt : Date.now() + 60_000);
      setWsOppRetryInfo({ attempt, maxRetries, paused, pausedRemainingMs, nextRetryAt });
      if (pausedRemainingMs !== null) {
        setSecondsLeft(Math.max(0, Math.ceil(pausedRemainingMs / 1000)));
      }
      onNotice(`Opponent reconnecting… (${attempt}/${maxRetries})`);
    });

    const unsubOppRec = wsClient.on('opponent_reconnected', (ev) => {
      setWsOppDisconnected(false);
      setWsGraceEndsAt(null);
      setWsOppRetryInfo(null);
      if (typeof ev.resumedDeadline === 'number') {
        serverTurnEndsAtRef.current = ev.resumedDeadline;
      } else if (typeof ev.countdownEndsAt === 'number') {
        serverTurnEndsAtRef.current = ev.countdownEndsAt;
      }
      onNotice('Opponent reconnected!');
    });

    return () => {
      unsubResyncPending();
      unsubResyncSnap();
      unsubPhaseStart();
      unsubStageChange();
      unsubActivationLocked();
      unsubPairingLocked();
      unsubPenalty();
      unsubOppMove();
      unsubFirstLocked();
      unsubTimeoutAuto();
      unsubState();
      unsubClash();
      unsubEnd();
      unsubSupply();
      unsubOppDisc();
      unsubOppRec();
      if (clashStartTimerRef.current !== null) {
        window.clearTimeout(clashStartTimerRef.current);
        clashStartTimerRef.current = null;
      }
      if (penaltyTimerRef.current !== null) {
        window.clearTimeout(penaltyTimerRef.current);
        penaltyTimerRef.current = null;
      }
      wsClient.setActiveBattleId(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchedBattle?.battleId]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (inspectedCard) setInspectedCard(null);
        else if (graveyardModalSide) setGraveyardModalSide(null);
        else (onBase ?? onClose)();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onBase, onClose, graveyardModalSide, inspectedCard]);

  const enqueueSlotsSync = (slots: Partial<Record<RoleSlot, string | null>>) => {
    const prev = prevSyncedSlotsRef.current;
    const nextSnapshot: Record<RoleSlot, string | null> = {
      WARRIOR: slots.WARRIOR ?? null,
      SENTINEL: slots.SENTINEL ?? null,
      MAGE: slots.MAGE ?? null,
    };
    const changed = ROLE_SLOTS.filter((r) => prev[r] !== nextSnapshot[r]);
    prevSyncedSlotsRef.current = nextSnapshot;

    const liveBattleId = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
    if (isLivePvp && liveBattleId) {
      if (changed.length === 2) {
        const swapped = prev[changed[0]!] && prev[changed[1]!] && prev[changed[0]!] === nextSnapshot[changed[1]!] && prev[changed[1]!] === nextSnapshot[changed[0]!];
        if (swapped) {
          wsClient.send({
            type: 'swap_slot',
            battleId: liveBattleId,
            fromSlot: changed[0]!,
            toSlot: changed[1]!,
          });
          return;
        }
        const emptied = changed.find((r) => nextSnapshot[r] === null && prev[r] !== null);
        const filled = changed.find((r) => nextSnapshot[r] !== null && prev[r] === null);
        if (emptied && filled && prev[emptied] === nextSnapshot[filled]) {
          wsClient.send({
            type: 'move_slot',
            battleId: liveBattleId,
            fromSlot: emptied,
            toSlot: filled,
          });
          return;
        }
      }
      if (changed.length === 1) {
        const r = changed[0]!;
        const cardId = nextSnapshot[r];
        if (!cardId) {
          wsClient.send({ type: 'remove_slot', battleId: liveBattleId, slot: r });
          return;
        }
        wsClient.send({ type: 'assign_slot', battleId: liveBattleId, slot: r, cardId });
        return;
      }
      wsClient.send({ type: 'assign_slots', battleId: liveBattleId, slots: nextSnapshot });
      return;
    }
    assignQueueRef.current = assignQueueRef.current
      .then(async () => {
        await battleReadyPromiseRef.current;
        const session = serverSessionRef.current;
        if (!session || duelRef.current.phase !== 'PLANNING') return;
        await assignServerBattleSlots({
          battleId: session.battleId,
          slots: nextSnapshot,
        });
      })
      .catch(() => {});
  };

  const handleSelectSkillHighlight = (skill: DynamicSkillDef, targetSlot?: RoleSlot) => {
    const liveBattleId = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
    if (isLivePvp && liveBattleId) {
      wsClient.send({
        type: 'select_skill',
        battleId: liveBattleId,
        skillId: skill.skill_id,
        target: targetSlot,
      });
    }
  };

  const enqueueFlexSync = (payload: {
    op: 'swap' | 'tribute';
    reserveCardId: string;
    handCardId?: string | null;
  }) => {
    const liveBattleId = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
    if (isLivePvp && liveBattleId) {
      wsClient.send({
        type: payload.op === 'swap' ? 'phase2_swap' : 'phase2_tribute',
        battleId: liveBattleId,
        reserveCardId: payload.reserveCardId,
        handCardId: payload.handCardId,
      });
      return;
    }
    assignQueueRef.current = assignQueueRef.current
      .then(async () => {
        await battleReadyPromiseRef.current;
        const session = serverSessionRef.current;
        if (!session || duelRef.current.phase !== 'PLANNING') return;
        await flexBattleCard({
          battleId: session.battleId,
          ...payload,
        });
      })
      .catch(() => {});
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
      const chosenPairing: PairingDeclaration = cur.playerPairing ?? 'ALIGNED';
      const chosenMageTarget = cur.playerMageTarget ?? 'ALL';

      let clashedDuel: ColiseumDuelState;
      let nextDuel: ColiseumDuelState;
      let serverPlayer: PlayerState = player;
      let rewardsBlocked = false;

      if (isLivePvp && session) {
        setWsSelfLocked(true);
        const sent = wsClient.send({
          type: 'end_phase_battle',
          battleId: session.battleId,
          turn: cur.turn,
          slots: slotsPayload,
          pairing: chosenPairing,
          frontTargets: cur.playerFrontTargets,
          mageTarget: chosenMageTarget,
          timeoutAutoAssign,
        });
        if (sent) {
          onNotice(wsOppLocked ? 'Resolving Palace Clash...' : 'Pairing locked — waiting for opponent...');
          return;
        }
        setWsSelfLocked(false);
      }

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
          pairing: chosenPairing,
          frontTargets: cur.playerFrontTargets,
          mageTarget: chosenMageTarget,
          battleDeclareTimedOut: timeoutAutoAssign,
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
          pairing: chosenPairing,
          frontTargets: cur.playerFrontTargets,
          mageTarget: chosenMageTarget,
          allowAutoFill: timeoutAutoAssign,
          shadowMonarchLevel,
          sovereignsEchoEquipped,
          effectRegistry: player.dynamicEffects,
        });
        if (sim.error) {
          throw new Error(sim.error);
        }
        clashedDuel = sim.clashedState;
        nextDuel = sim.finalState;

        if (nextDuel.phase === 'DUEL_END' && !cur.isPractice && !isPractice) {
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
        pendingPlayerFormation: revealedPlayerForm,
        pendingOpponentFormation: revealedOppForm,
        combatLog: [
          'Both commanders lock secret pairings — REVEALING...',
          'FRONT-L · FRONT-R · MAGE prepare Palace Clash!',
        ],
      }));
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to lock clash phase.');
    } finally {
      submittingPhaseRef.current = false;
    }
  };

  // Planning Countdown (Stage 1 = 20s Activation, Stage 2 = 10s Battle Declaration; -3 HP penalty on timeout with no-card exemption)
  useEffect(() => {
    if (duel.phase !== 'PLANNING' || initializingBattle) return;
    const isDeclareNow = isLivePvp
      ? wsTurnStage === 'BATTLE_DECLARATION' || wsTurnStage === 'SECOND_PLAYER_TURN'
      : localStage === 'BATTLE_DECLARATION';
    const stageSeconds = isDeclareNow ? battleDeclareSecondsCap : activationSecondsCap;
    if (!serverTurnEndsAtRef.current || !isLivePvp) {
      serverTurnEndsAtRef.current = Date.now() + serverClockOffsetRef.current + stageSeconds * 1000;
    }

    const updateTimer = () => {
      if (wsOppRetryInfo?.paused) {
        if (wsOppRetryInfo.pausedRemainingMs !== null) {
          setSecondsLeft(Math.max(0, Math.ceil(wsOppRetryInfo.pausedRemainingMs / 1000)));
        }
        return;
      }
      const endsAt = serverTurnEndsAtRef.current;
      if (!endsAt) return;
      const serverNow = Date.now() + serverClockOffsetRef.current;
      const remaining = Math.max(0, Math.ceil((endsAt - serverNow) / 1000));
      setSecondsLeft(remaining);
      if (
        !(duel.isPractice || isPractice) &&
        duelRef.current.phase === 'PLANNING' &&
        (remaining === 5 || remaining === 3)
      ) {
        const curCfg = duelRef.current.balanceConfigSnapshot;
        const warnKey = `${duelRef.current.turn}-${currentStage}-${remaining}`;
        if (!warnedCountdownRef.current.has(warnKey)) {
          warnedCountdownRef.current.add(warnKey);
          const s1Pen = curCfg?.timeoutPenaltyHp ?? 3;
          const s2Pen = curCfg?.stage2TimeoutPenalty ?? 1;
          onNotice(
            currentStage === 'BATTLE_DECLARATION'
              ? `Stage 2 timeout in ${remaining}s (−${s2Pen} HP)`
              : `Stage 1 timeout in ${remaining}s (−${s1Pen} HP)`,
          );
        }
      }
      if (!isLivePvp && !(duel.isPractice || isPractice) && remaining <= 0 && duelRef.current.phase === 'PLANNING') {
        const cur = duelRef.current;
        const cfg = cur.balanceConfigSnapshot;
        const penaltyCap = cfg?.perRoundPenaltyCap ?? cfg?.maxPenaltyHpPerRound ?? 3;
        const stage1Pen = cfg?.timeoutPenaltyHp ?? 3;
        const stage2Pen = cfg?.stage2TimeoutPenalty ?? 1;
        const exemptNoCards = cfg?.exemptTimeoutPenaltyIfNoCards ?? true;
        const hasUnusedCards = cur.playerHand.some((c) => isCardAssignedToSlot(cur.playerSlots, c.id) === null);
        const hasEmptySlot = ROLE_SLOTS.some((r) => cur.playerSlots[r] === null);

        if (localStage === 'ACTIVATION') {
          let updated = cur;
          // Auto-fill unassigned playable cards deterministically (zero RNG/swaps, Support never in Front)
          if (hasUnusedCards && hasEmptySlot) {
            const avail = cur.playerHand.filter((c) => isCardAssignedToSlot(cur.playerSlots, c.id) === null);
            for (const c of avail) {
              const tryOrder: RoleSlot[] = isSupportCard(c)
                ? ['MAGE']
                : getNativeRoleSlot(c) === 'SENTINEL'
                  ? ['SENTINEL', 'WARRIOR']
                  : ['WARRIOR', 'SENTINEL'];
              for (const r of tryOrder) {
                if (!updated.playerSlots[r]) {
                  const res = tryAssignCardToRole(updated, c.id, r);
                  if (!res.error) {
                    updated = res.state;
                    break;
                  }
                }
              }
            }
          }
          const roundSoFar = cur.playerRoundPenaltyHp ?? 0;
          const remainingCap = Math.max(0, penaltyCap - roundSoFar);
          const actualPenalty =
            (!exemptNoCards || (hasUnusedCards && hasEmptySlot)) && remainingCap > 0
              ? Math.min(stage1Pen, remainingCap)
              : 0;
          if (actualPenalty > 0) {
            updated = {
              ...updated,
              playerHp: Math.max(0, updated.playerHp - actualPenalty),
              playerRoundPenaltyHp: roundSoFar + actualPenalty,
            };
            triggerPenaltyBanner(`ACTIVATION TIMEOUT −${actualPenalty} HP`);
            onNotice(`Activation timed out — auto-filled (−${actualPenalty} HP)`);
          } else {
            onNotice('Activation complete — enter Secret Battle Declaration.');
          }
          setDuel(updated);
          serverTurnEndsAtRef.current = Date.now() + serverClockOffsetRef.current + battleDeclareSecondsCap * 1000;
          setLocalStage('BATTLE_DECLARATION');
        } else {
          const hasLivingFront = Boolean(
            (cur.playerSlots.WARRIOR && !cur.playerSlots.WARRIOR.defeated) ||
              (cur.playerSlots.SENTINEL && !cur.playerSlots.SENTINEL.defeated),
          );
          const oppLeftDef = cur.opponentSlots.WARRIOR?.def ?? -1;
          const oppRightDef = cur.opponentSlots.SENTINEL?.def ?? -1;
          const singleFront =
            (cur.playerSlots.WARRIOR && !cur.playerSlots.WARRIOR.defeated) !==
            (cur.playerSlots.SENTINEL && !cur.playerSlots.SENTINEL.defeated);
          const defaultPairing: PairingDeclaration = singleFront
            ? oppRightDef > oppLeftDef
              ? 'SINGLE_RIGHT'
              : 'SINGLE_LEFT'
            : 'ALIGNED';
          const roundSoFar = cur.playerRoundPenaltyHp ?? 0;
          const remainingCap = Math.max(0, penaltyCap - roundSoFar);
          const applyPen =
            hasLivingFront &&
            (!exemptNoCards || remainingCap > 0) &&
            remainingCap > 0;
          const actualStage2Pen = applyPen ? Math.min(stage2Pen, remainingCap) : 0;
          if (actualStage2Pen > 0) {
            setDuel((prev) => ({
              ...prev,
              playerHp: Math.max(0, prev.playerHp - actualStage2Pen),
              playerPairing: prev.playerPairing ?? defaultPairing,
              playerRoundPenaltyHp: (prev.playerRoundPenaltyHp ?? 0) + actualStage2Pen,
            }));
            triggerPenaltyBanner(`DECLARATION TIMEOUT −${actualStage2Pen} HP`);
            onNotice(`Battle Declaration timed out — paired (−${actualStage2Pen} HP)`);
          } else {
            setDuel((prev) => ({
              ...prev,
              playerPairing: prev.playerPairing ?? defaultPairing,
            }));
            onNotice('Battle Declaration locked automatically.');
          }
          void submitEndPhaseToServer(true);
        }
      } else if (
        isLivePvp &&
        duelRef.current.phase === 'PLANNING' &&
        (wsTurnStage === 'ACTIVATION' ||
          wsTurnStage === 'BATTLE_DECLARATION' ||
          wsTurnStage === 'FIRST_PLAYER_TURN' ||
          wsTurnStage === 'SECOND_PLAYER_TURN' ||
          wsTurnStage === 'CLASH_REVEAL') &&
        serverNow >= endsAt + 1200 &&
        Date.now() - lastTimeoutCheckAtRef.current >= 2500
      ) {
        const bid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
        if (bid) {
          lastTimeoutCheckAtRef.current = Date.now();
          wsClient.send({ type: 'turn_timeout_check', battleId: bid });
        }
      }
    };
    updateTimer();
    const interval = window.setInterval(updateTimer, 250);

    return () => window.clearInterval(interval);
  }, [
    duel.phase,
    duel.turn,
    duel.isPractice,
    isPractice,
    initializingBattle,
    isLivePvp,
    wsTurnStage,
    localStage,
    activationSecondsCap,
    battleDeclareSecondsCap,
    wsOppRetryInfo?.paused,
    wsOppRetryInfo?.pausedRemainingMs,
  ]);

  // Serverless WS reconnect retry polling driver (drives 5s/8s/12s/15s/20s retries -> forfeit in AWS Lambda)
  useEffect(() => {
    if (!isLivePvp || !wsOppDisconnected) return;
    const bid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
    if (!bid) return;
    const targetRetryAt = wsOppRetryInfo?.nextRetryAt;
    const fallbackDelays = [5_000, 8_000, 12_000, 15_000, 20_000];
    const attemptIdx = Math.max(0, Math.min(fallbackDelays.length - 1, (wsOppRetryInfo?.attempt ?? 1) - 1));
    const waitMs =
      typeof targetRetryAt === 'number'
        ? Math.max(300, targetRetryAt - (Date.now() + serverClockOffsetRef.current) + 250)
        : fallbackDelays[attemptIdx]! + 250;
    const timer = window.setTimeout(() => {
      wsClient.send({ type: 'reconnect_check', battleId: bid });
    }, waitMs);
    return () => window.clearTimeout(timer);
  }, [isLivePvp, wsOppDisconnected, wsOppRetryInfo?.attempt, wsOppRetryInfo?.nextRetryAt, matchedBattle?.battleId]);

  // Stage A: Simultaneous flip upon entering REVEAL (Phase A start)
  useEffect(() => {
    if (duel.phase !== 'REVEAL') {
      setFlipReady(false);
      return;
    }
    triggerHaptic('light');
    setFlipReady(false);
    const raf = window.setTimeout(() => setFlipReady(true), 24);
    const resolveTimer = window.setTimeout(() => {
      const pending = pendingTurnRef.current;
      if (pending) {
        setDuel(pending.clashedDuel);
      }
    }, FLIP_REVEAL_MS);
    return () => {
      window.clearTimeout(raf);
      window.clearTimeout(resolveTimer);
    };
  }, [duel.phase]);

  // Fix 10 & 21: 5-Phase Sequenced Reveal Choreography (~2100ms default, configurable 1500-3000ms)
  useEffect(() => {
    clashPhaseTimersRef.current.forEach((id) => window.clearTimeout(id));
    clashPhaseTimersRef.current = [];
    if (duel.phase !== 'CLASH_RESOLVE') {
      setClashSubPhase('MAGE_CHANNEL');
      setLungePulse(false);
      setFadeMathPlaque(false);
      return;
    }

    const totalBudget = Math.max(
      1500,
      Math.min(3000, duelRef.current.balanceConfigSnapshot?.revealDurationMs ?? DEFAULT_REVEAL_DURATION_MS),
    );
    const clashWindow = Math.max(1280, totalBudget - FLIP_REVEAL_MS);
    const scale = clashWindow / 1880;
    const at = (ms: number) => Math.round(ms * scale);

    setClashSubPhase('MAGE_CHANNEL');
    setLungePulse(false);
    setFadeMathPlaque(false);

    const timers = [
      // Phase B: Attack vector lines + Warrior lunge + Element Edge pre-formula (~250-700ms overall)
      window.setTimeout(() => setClashSubPhase('LUNGE'), at(160)),
      window.setTimeout(() => setLungePulse(true), at(320)),
      // Phase C: Impact + Damage numbers + Torn paper card shatter -> Graveyard counter (~700-1400ms overall)
      window.setTimeout(() => {
        setLungePulse(false);
        setClashSubPhase('IMPACT');
      }, at(480)),
      window.setTimeout(() => setClashSubPhase('DRAIN_SENTINEL'), at(720)),
      window.setTimeout(() => setClashSubPhase('DRAIN_WARRIOR'), at(960)),
      // Phase D: Overflow -> Mage -> Player HP liquid drop + recoil (~1400-1800ms overall)
      window.setTimeout(() => setClashSubPhase('DRAIN_MAGE'), at(1180)),
      window.setTimeout(() => setClashSubPhase('DRAIN_CORE'), at(1320)),
      // Phase E: Settle with math plaque legible >=1.5s until clash window completes or user skips
      window.setTimeout(() => setClashSubPhase('RECOIL'), at(1560)),
      window.setTimeout(() => {
        const pending = pendingTurnRef.current;
        if (pending) {
          prevSyncedSlotsRef.current = {
            WARRIOR: pending.nextDuel.playerSlots.WARRIOR?.id ?? null,
            SENTINEL: pending.nextDuel.playerSlots.SENTINEL?.id ?? null,
            MAGE: pending.nextDuel.playerSlots.MAGE?.id ?? null,
          };
          setDuel(pending.nextDuel);
        }
      }, clashWindow),
    ];
    clashPhaseTimersRef.current = timers;

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      clashPhaseTimersRef.current = [];
    };
  }, [duel.phase]);

  // Authoritative server progression hydration on DUEL_END (never mutate rewards in Practice)
  useEffect(() => {
    if (duel.phase !== 'DUEL_END' || outcomeAppliedRef.current) return;
    if (duel.isPractice || isPractice) {
      outcomeAppliedRef.current = true;
      return;
    }
    const pending = pendingTurnRef.current;
    if (!pending) return;
    outcomeAppliedRef.current = true;
    setPlayer(pending.serverPlayer);
    if (pending.rewardsBlocked) {
      onNotice('Account flagged for review: positive rewards restricted.');
    }
  }, [duel.phase, duel.isPractice, isPractice, setPlayer, onNotice]);

  useEffect(() => {
    if (duel.phase !== 'ARISE_SHATTER') return;
    const t = window.setTimeout(() => {
      setDuel((cur) => completeAriseExtraction(cur));
    }, 850);
    return () => window.clearTimeout(t);
  }, [duel.phase]);

  // Enter Stage 1 Activation cleanly at each new turn
  useEffect(() => {
    setSelectedFlexCardId(null);
    setPlanningSubPhase(duel.turn >= 2 ? 'FLEX' : 'CLASH');
    if (!isLivePvp) {
      setLocalStage('ACTIVATION');
      serverTurnEndsAtRef.current = Date.now() + serverClockOffsetRef.current + activationSecondsCap * 1000;
    }
  }, [duel.turn, isLivePvp, activationSecondsCap]);

  const currentStage: 'ACTIVATION' | 'BATTLE_DECLARATION' = isLivePvp
    ? wsTurnStage === 'BATTLE_DECLARATION' || wsTurnStage === 'SECOND_PLAYER_TURN'
      ? 'BATTLE_DECLARATION'
      : 'ACTIVATION'
    : localStage;

  const isActivationStage = duel.phase === 'PLANNING' && currentStage === 'ACTIVATION';
  const isDeclareStage = duel.phase === 'PLANNING' && currentStage === 'BATTLE_DECLARATION';
  const isMyPvpTurn = !isLivePvp || (!wsSelfLocked && wsTurnStage !== 'CLASH_ANIM' && wsTurnStage !== 'FINISHED');
  const isWaitFirstPlayer = isLivePvp && isActivationStage && wsSelfLocked && !wsOppLocked;
  const isWaitSecondPlayer = isLivePvp && isDeclareStage && wsSelfLocked && !wsOppLocked;

  const hasFrontLeft = Boolean(duel.playerSlots.WARRIOR && !duel.playerSlots.WARRIOR.defeated);
  const hasFrontRight = Boolean(duel.playerSlots.SENTINEL && !duel.playerSlots.SENTINEL.defeated);
  const hasOppLeft = Boolean(duel.opponentSlots.WARRIOR && !duel.opponentSlots.WARRIOR.defeated);
  const hasOppRight = Boolean(duel.opponentSlots.SENTINEL && !duel.opponentSlots.SENTINEL.defeated);

  const handleCardTap = (cardId: string) => {
    if (duel.phase !== 'PLANNING' || initializingBattle) return;
    if (!isActivationStage || (isLivePvp && wsSelfLocked)) {
      if (isDeclareStage) onNotice('Board locked for Battle Declaration — choose pairing.');
      return;
    }
    const assignedSlot = isCardAssignedToSlot(duel.playerSlots, cardId);
    if (assignedSlot && isMyPvpTurn) {
      triggerHaptic('light');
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
    triggerHaptic('light');
    setDuel((cur) => ({
      ...cur,
      selectedHandCardId: cur.selectedHandCardId === cardId ? null : cardId,
    }));
  };

  const handleSocketTap = (role: RoleSlot) => {
    if (duel.phase !== 'PLANNING' || initializingBattle) return;
    if (!isActivationStage) {
      onNotice('Stage 1 locked — declare your target pairing or lock.');
      return;
    }
    if (isLivePvp && !isMyPvpTurn) {
      onNotice(`Waiting for ${duel.opponentName}...`);
      return;
    }
    const existing = duel.playerSlots[role];
    const selectedId = duel.selectedHandCardId;

    if (selectedId) {
      if (existing && existing.id === selectedId) {
        triggerHaptic('light');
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

      const selectedCard = duel.playerHand.find((c) => c.id === selectedId);
      if (selectedCard) {
        const slotChk = validatePalaceSlotPlacement(
          selectedCard,
          role,
          duel.balanceConfigSnapshot?.mageSupportOnly !== false,
        );
        if (!slotChk.ok) {
          onNotice(slotChk.reason);
          return;
        }
      }

      const preCheck = tryAssignCardToRole(duel, selectedId, role);
      if (preCheck.error) {
        onNotice(preCheck.error);
        return;
      }
      triggerHaptic('medium');
      setSlotSummonKeys((k) => ({ ...k, [role]: k[role] + 1 }));
      setDuel((cur) => {
        const res = tryAssignCardToRole(cur, selectedId, role);
        if (res.error) return cur;
        enqueueSlotsSync({
          WARRIOR: res.state.playerSlots.WARRIOR?.id ?? null,
          SENTINEL: res.state.playerSlots.SENTINEL?.id ?? null,
          MAGE: res.state.playerSlots.MAGE?.id ?? null,
        });
        return res.state;
      });
      return;
    }

    if (existing) {
      triggerHaptic('light');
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
    const validCandidates = unassigned.filter(
      (c) =>
        validatePalaceSlotPlacement(
          c,
          role,
          duel.balanceConfigSnapshot?.mageSupportOnly !== false,
        ).ok,
    );
    const matching =
      validCandidates.find((c) => doesCardMatchRole(c, role)) ??
      validCandidates[0];
    if (!matching) {
      if (role === 'MAGE' && unassigned.length > 0) {
        onNotice('Mage chamber: Support only');
      }
      return;
    }
    const autoCheck = tryAssignCardToRole(duel, matching.id, role);
    if (!autoCheck.error) {
      triggerHaptic('medium');
      setSlotSummonKeys((k) => ({ ...k, [role]: k[role] + 1 }));
    }
    setDuel((cur) => {
      const res = tryAssignCardToRole(cur, matching.id, role);
      if (res.error) return cur;
      enqueueSlotsSync({
        WARRIOR: res.state.playerSlots.WARRIOR?.id ?? null,
        SENTINEL: res.state.playerSlots.SENTINEL?.id ?? null,
        MAGE: res.state.playerSlots.MAGE?.id ?? null,
      });
      return res.state;
    });
  };

  const assignCardToRoleDirect = (cardId: string, role: RoleSlot) => {
    if (duel.phase !== 'PLANNING' || initializingBattle || !isActivationStage) return;
    if (isLivePvp && !isMyPvpTurn) {
      onNotice(`Waiting for ${duel.opponentName}...`);
      return;
    }
    const draggedCard = duel.playerHand.find((c) => c.id === cardId);
    if (!draggedCard) return;
    const slotChk = validatePalaceSlotPlacement(
      draggedCard,
      role,
      duel.balanceConfigSnapshot?.mageSupportOnly !== false,
    );
    if (!slotChk.ok) {
      onNotice(slotChk.reason);
      return;
    }
    const preCheck = tryAssignCardToRole(duel, cardId, role);
    if (preCheck.error) {
      onNotice(preCheck.error);
      return;
    }
    triggerHaptic('medium');
    setSlotSummonKeys((k) => ({ ...k, [role]: k[role] + 1 }));
    setDuel((cur) => {
      const res = tryAssignCardToRole(cur, cardId, role);
      if (res.error) return cur;
      enqueueSlotsSync({
        WARRIOR: res.state.playerSlots.WARRIOR?.id ?? null,
        SENTINEL: res.state.playerSlots.SENTINEL?.id ?? null,
        MAGE: res.state.playerSlots.MAGE?.id ?? null,
      });
      return res.state;
    });
  };

  const handleToggleMute = () => {
    triggerHaptic('soft');
    setIsMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('ascension_arena_muted', next ? '1' : '0');
      } catch {
        // Ignore storage errors inside restricted webviews
      }
      onNotice(next ? 'Arena audio muted' : 'Arena audio unmuted');
      return next;
    });
  };

  const handleSwapFrontSlots = () => {
    if (!isActivationStage || initializingBattle || (isLivePvp && !isMyPvpTurn)) return;
    if (!duel.playerSlots.WARRIOR && !duel.playerSlots.SENTINEL) {
      onNotice('Place a card on Front-L or Front-R to swap.');
      return;
    }
    const preSwap = swapBoardSlots(duel, 'WARRIOR', 'SENTINEL');
    if (preSwap.error) {
      onNotice(preSwap.error);
      return;
    }
    triggerHaptic('light');
    setSlotSummonKeys((k) => ({
      ...k,
      WARRIOR: k.WARRIOR + 1,
      SENTINEL: k.SENTINEL + 1,
    }));
    setDuel((cur) => {
      const res = swapBoardSlots(cur, 'WARRIOR', 'SENTINEL');
      if (res.error) return cur;
      prevSyncedSlotsRef.current = {
        WARRIOR: res.state.playerSlots.WARRIOR?.id ?? null,
        SENTINEL: res.state.playerSlots.SENTINEL?.id ?? null,
        MAGE: res.state.playerSlots.MAGE?.id ?? null,
      };
      const liveBattleId = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
      if (isLivePvp && liveBattleId) {
        wsClient.send({
          type: 'swap_slot',
          battleId: liveBattleId,
          fromSlot: 'WARRIOR',
          toSlot: 'SENTINEL',
        });
      } else if (liveBattleId) {
        void swapServerBattleSlot({
          battleId: liveBattleId,
          fromSlot: 'WARRIOR',
          toSlot: 'SENTINEL',
        }).catch(() => {});
      }
      return res.state;
    });
    onNotice('Swapped Front-Left ↔ Front-Right openings!');
  };

  const handleSelectMageMode = (mode: 'BUFF' | 'NERF') => {
    if (!isActivationStage || initializingBattle || (isLivePvp && !isMyPvpTurn)) return;
    triggerHaptic('light');
    setDuel((cur) => selectMageMode(cur, mode));
    const liveBattleId = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
    if (isLivePvp && liveBattleId) {
      wsClient.send({
        type: 'select_mage_target',
        battleId: liveBattleId,
        mageTarget: 'ALL',
      });
    } else if (liveBattleId) {
      void selectServerMageTarget({
        battleId: liveBattleId,
        mageTarget: 'ALL',
      }).catch(() => {});
    }
  };

  const handleSelectPairing = (pairing: PairingDeclaration) => {
    if (!isDeclareStage || initializingBattle || (isLivePvp && !isMyPvpTurn)) return;
    triggerHaptic('light');
    setDuel((cur) => declarePlayerPairing(cur, pairing));
    const liveBattleId = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
    if (isLivePvp && liveBattleId) {
      wsClient.send({
        type: 'declare_pairing',
        battleId: liveBattleId,
        pairing,
      });
    } else if (liveBattleId) {
      void declareServerPairing({
        battleId: liveBattleId,
        pairing,
      }).catch(() => {});
    }
  };

  const handleEndPhase = () => {
    if (duel.phase !== 'PLANNING' || initializingBattle || !canEndPhase(duel)) return;
    if (isLivePvp && !isMyPvpTurn) return;
    triggerHaptic('medium');

    const session = serverSessionRef.current;
    const liveBattleId = matchedBattle?.battleId ?? session?.battleId;
    const slotsPayload: Partial<Record<RoleSlot, string | null>> = {
      WARRIOR: duel.playerSlots.WARRIOR?.id ?? null,
      SENTINEL: duel.playerSlots.SENTINEL?.id ?? null,
      MAGE: duel.playerSlots.MAGE?.id ?? null,
    };

    if (currentStage === 'ACTIVATION') {
      if (isLivePvp && liveBattleId) {
        setWsSelfLocked(true);
        wsClient.send({
          type: 'end_phase_activation',
          battleId: liveBattleId,
          turn: duel.turn,
          slots: slotsPayload,
          mageTarget: duel.playerMageTarget ?? 'ALL',
        });
        onNotice(wsOppLocked ? 'Entering Battle Declaration...' : 'Stage 1 locked — waiting for opponent...');
        return;
      }
      // If 0 living front attackers locally, skip pairing choice and resolve directly
      if (!hasFrontLeft && !hasFrontRight) {
        void submitEndPhaseToServer(false);
        return;
      }
      setLocalStage('BATTLE_DECLARATION');
      serverTurnEndsAtRef.current = Date.now() + serverClockOffsetRef.current + battleDeclareSecondsCap * 1000;
      onNotice('Stage 2 · Declare secret target pairing!');
      return;
    }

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
    if (!swapOutHandCard && duel.playerHand.length >= 3) {
      onNotice('No active hand card to swap with.');
      return;
    }
    const handCardId = swapOutHandCard?.id ?? null;
    const previewRes = applyFlexCardSwap(duel, {
      reserveCardId: chosenFlex.id,
      handCardId,
    });
    if (previewRes.error) {
      onNotice(previewRes.error);
      return;
    }
    setDuel((cur) => applyFlexCardSwap(cur, { reserveCardId: chosenFlex.id, handCardId }).nextState);
    enqueueFlexSync({ op: 'swap', reserveCardId: chosenFlex.id, handCardId });
    setSelectedFlexCardId(null);
    setPlanningSubPhase('FLEX');
    onNotice(
      previewRes.occupiedSlot
        ? `Swapped ${chosenFlex.name.split(',')[0]} into ${previewRes.occupiedSlot}!`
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
    const previewRes = applyFlexCardTribute(duel, { reserveCardId: chosenFlex.id });
    if (previewRes.error) {
      onNotice(previewRes.error);
      return;
    }
    setDuel((cur) => applyFlexCardTribute(cur, { reserveCardId: chosenFlex.id }).nextState);
    enqueueFlexSync({ op: 'tribute', reserveCardId: chosenFlex.id });
    setSelectedFlexCardId(null);
    setPlanningSubPhase('FLEX');
    setCoreHealFlash(true);
    window.setTimeout(() => setCoreHealFlash(false), 650);
    onNotice(previewRes.healedPlayerHp ? 'Tributed Flex card for +1 Player HP!' : 'Tributed Flex card for +1 Ward!');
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
    clashPhaseTimersRef.current.forEach((id) => window.clearTimeout(id));
    clashPhaseTimersRef.current = [];
    setFadeMathPlaque(true);
    const pending = pendingTurnRef.current;
    if (pending) {
      prevSyncedSlotsRef.current = {
        WARRIOR: pending.nextDuel.playerSlots.WARRIOR?.id ?? null,
        SENTINEL: pending.nextDuel.playerSlots.SENTINEL?.id ?? null,
        MAGE: pending.nextDuel.playerSlots.MAGE?.id ?? null,
      };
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
    if (isLivePvp && !isMyPvpTurn) {
      onNotice(`Wait for ${duel.opponentName}'s turn to use skills.`);
      return;
    }
    setActivatingSkillId(payload.skill.skill_id);
    try {
      const liveBattleId = matchedBattle?.battleId ?? serverSessionRef.current?.battleId ?? null;
      if (isLivePvp && liveBattleId) {
        wsClient.send({
          type: 'use_skill',
          battleId: liveBattleId,
          skillId: payload.skill.skill_id,
          friendlyCardIds: payload.friendlyCardIds,
          playerSlotRole: payload.playerSlotRole,
          enemySlotRole: payload.enemySlotRole,
          enemyCardId: payload.enemyCardId,
          nerfStat: payload.nerfStat,
        });
        onNotice(`Skill queued: ${payload.skill.name} (effect revealed on clash)`);
        return;
      }
      const res = await activateServerSkill({
        skillId: payload.skill.skill_id,
        battleId: liveBattleId,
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
    outcomeAppliedRef.current = false;
    prevSyncedSlotsRef.current = { WARRIOR: null, SENTINEL: null, MAGE: null };
    setDuel(
      createInitialColiseumState(player.deck, {
        deckSlots: customSlots ?? player.deckSlots,
        shadowMonarchLevel,
        mode,
        playerName: player.username,
        playerRank: player.rank,
        playerWinStreak: player.streak,
        isFinalTrial,
        isPractice,
        practiceBotDifficulty: practiceDifficulty,
        elementsEnabled,
        opponentName: opponent?.name,
        opponentRank: opponent?.rank,
        opponentRankLabel: opponent
          ? `${opponent.rank}-RANK${opponent.type === 'BOT' ? ' BOT' : ''}`
          : undefined,
        unlimitedTurns: true,
        effectRegistry: player.dynamicEffects,
      }),
    );
    const epoch = battleEpochRef.current + 1;
    battleEpochRef.current = epoch;
    startServerSession(epoch);
  };

  const handleResetPractice = async (scope: 'TURN' | 'PHASE') => {
    if (!isPractice && !duel.isPractice) return;
    outcomeAppliedRef.current = false;
    pendingTurnRef.current = null;
    submittingPhaseRef.current = false;
    prevSyncedSlotsRef.current = { WARRIOR: null, SENTINEL: null, MAGE: null };
    const session = serverSessionRef.current;
    if (session?.battleId) {
      try {
        const res = await resetPracticeBattle({
          battleId: session.battleId,
          op: scope === 'PHASE' ? 'phase' : 'turn',
        });
        if (res?.duel) {
          setDuel(res.duel);
        }
        serverTurnEndsAtRef.current = Date.now() + serverClockOffsetRef.current + TURN_TIMER_SECONDS * 1000;
        onNotice(scope === 'PHASE' ? 'Practice phase reset to Turn 1.' : 'Practice turn cleared.');
        return;
      } catch {
        // Fallback to clean local practice reset
      }
    }
    if (scope === 'PHASE') {
      handleRestart();
      onNotice('Practice phase reset to Turn 1.');
      return;
    }
    setDuel((cur) => {
      let updated = cur;
      for (const r of ROLE_SLOTS) {
        if (!updated.playerSlotsLocked[r] && updated.playerSlots[r]) {
          updated = unassignRoleSlot(updated, r);
        }
      }
      return { ...updated, phase: 'PLANNING', selectedHandCardId: null };
    });
    serverTurnEndsAtRef.current = Date.now() + serverClockOffsetRef.current + TURN_TIMER_SECONDS * 1000;
    onNotice('Practice turn reset.');
  };

  const escalationActive = duel.turn >= 3;
  const playerAwakened = duel.playerHp <= 3;
  const opponentAwakened = duel.opponentHp <= 3;
  const isPlanning = duel.phase === 'PLANNING';
  const isRevealing = duel.phase === 'REVEAL';
  const isResolving = duel.phase === 'CLASH_RESOLVE';
  const readyToEndPhase = isPlanning && !initializingBattle && (!isLivePvp || isMyPvpTurn);
  const assignedCount = ROLE_SLOTS.filter((r) => duel.playerSlots[r] !== null).length;

  const maxHandCap = Math.max(3, duel.balanceConfigSnapshot?.maxHandSize ?? 5);
  const visibleHandCards = duel.playerHand.slice(0, maxHandCap);
  const flexCards = duel.playerReserve.slice(0, 2);
  const activeReserveCount = duel.playerReserve.length;

  const selectedHandCard = duel.selectedHandCardId
    ? duel.playerHand.find((c) => c.id === duel.selectedHandCardId) ?? null
    : null;

  const activeClash = isResolving ? duel.lastClash : null;
  const coreDrainReached =
    activeClash !== null &&
    (clashSubPhase === 'DRAIN_CORE' || clashSubPhase === 'RECOIL');

  const displayedOpponentHp = Math.max(
    0,
    activeClash && !coreDrainReached ? activeClash.preOpponentCoreHp : duel.opponentHp,
  );
  const displayedPlayerHp = Math.max(
    0,
    activeClash && !coreDrainReached ? activeClash.prePlayerCoreHp : duel.playerHp,
  );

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
      aria-label="Astral Coliseum Arena"
      data-testid="arena-screen"
      data-mode={duel.mode}
      className="rpg-contain absolute inset-0 bottom-0 z-50 h-[100dvh] w-full overflow-hidden"
      style={{
        backgroundColor: '#1B1318',
        backgroundImage: [
          'radial-gradient(circle at 50% 45%, rgba(56, 36, 44, 0.56) 0%, rgba(27, 19, 24, 0.85) 68%, #141117 100%)',
          'radial-gradient(ellipse 90% 34% at 50% 6%, rgba(245, 185, 74, 0.16), transparent 72%)',
          'radial-gradient(ellipse 92% 40% at 50% 94%, rgba(43, 224, 122, 0.14), transparent 76%)',
          'linear-gradient(180deg, #271B22 0%, #1E151B 52%, #141117 100%)',
        ].join(', '),
      }}
    >
      {/* SCREEN-EDGE CORAL VIGNETTE PULSE ON PLAYER HP DAMAGE */}
      {(playerHit || oppHit) && (
        <div
          aria-hidden="true"
          className="animate-core-vignette pointer-events-none absolute inset-0 z-45"
          style={{
            background:
              'radial-gradient(ellipse 78% 78% at 50% 50%, transparent 56%, rgba(255, 92, 122, 0.52) 100%)',
          }}
        />
      )}

      {/* FULL-SCREEN 100dvh HOLOGRAPHIC DUEL BOARD × APPLE LIQUID GLASS HUD (ZERO SCROLL, ZERO BLUR) */}
      <div
        className="relative w-full h-full"
        onPointerDown={(e) => {
          if (!duel.selectedHandCardId || !isActivationStage) return;
          const target = e.target as HTMLElement | null;
          if (!target || !target.closest('button')) {
            setDuel((cur) => (cur.selectedHandCardId ? { ...cur, selectedHandCardId: null } : cur));
          }
        }}
      >
        <ArenaBoard25D
          turn={duel.turn}
          maxTurns={duel.maxTurns}
          combatTicker={duel.combatLog[0] ?? ''}
          escalationActive={escalationActive}
          playerAwakened={playerAwakened}
          opponentAwakened={opponentAwakened}
          chainDoubleActive={false}
          shattering={duel.phase === 'ARISE_SHATTER'}
          revealing={isRevealing}
          resolving={isResolving}
          activePlayerSlots={{
            WARRIOR: Boolean(
              duel.playerSlots.WARRIOR ||
                (isActivationStage && selectedHandCard !== null),
            ),
            SENTINEL: Boolean(
              duel.playerSlots.SENTINEL ||
                (isActivationStage && selectedHandCard !== null),
            ),
            MAGE: Boolean(
              duel.playerSlots.MAGE ||
                (isActivationStage &&
                  selectedHandCard !== null &&
                  validatePalaceSlotPlacement(
                    selectedHandCard,
                    'MAGE',
                    duel.balanceConfigSnapshot?.mageSupportOnly !== false,
                  ).ok),
            ),
          }}
          activeOppSlots={{
            WARRIOR: Boolean(
              duel.opponentSlots.WARRIOR ||
                getDisplayedRoleCard('OPPONENT', 'WARRIOR') ||
                wsOppSlotState.WARRIOR.occupied,
            ),
            SENTINEL: Boolean(
              duel.opponentSlots.SENTINEL ||
                getDisplayedRoleCard('OPPONENT', 'SENTINEL') ||
                wsOppSlotState.SENTINEL.occupied,
            ),
            MAGE: Boolean(
              duel.opponentSlots.MAGE ||
                getDisplayedRoleCard('OPPONENT', 'MAGE') ||
                wsOppSlotState.MAGE.occupied,
            ),
          }}
          prioritySide={
            isRevealing || isResolving
              ? 'CLASH'
              : isLivePvp && wsSelfLocked
                ? 'OPPONENT'
                : 'PLAYER'
          }
          laneSpotlightActive={isActivationStage && (selectedHandCard !== null || draggingCardId !== null)}
          isLiteFx={isLiteFx}
          contentClassName="px-0 pt-[max(8px,env(safe-area-inset-top))] pb-[max(10px,env(safe-area-inset-bottom))] flex flex-col justify-between"
        >
          {/* 1. OBSIDIAN RELIQUARY TOP BAR: CENTERED SPECTATOR PILL + OPP HAND ARC + TOP-RIGHT CLOSE BUTTON */}
          {(() => {
            const displayRound = isLivePvp ? wsPhaseNumber : duel.turn;
            const inMain2 = isPlanning && flexDrawerOpen;
            const compactPhaseLabel = isRevealing
              ? 'REVEAL'
              : isResolving
                ? 'CLASH'
                : isDeclareStage
                  ? `R${displayRound} · PAIRING`
                  : inMain2
                    ? `R${displayRound} · MAIN 2`
                    : `R${displayRound} · MAIN 1`;
            const oppLockedNow = isLivePvp && wsOppLocked;
            const oppPlacedCount = (['WARRIOR', 'SENTINEL', 'MAGE'] as RoleSlot[]).filter(
              (r) => Boolean(duel.opponentSlots[r]),
            ).length;
            const enemyBackCount = Math.max(
              3,
              Math.min(5, isLivePvp ? 5 - oppPlacedCount : duel.opponentPool.length || 3),
            );

            return (
              <div
                data-testid="top-matchup-header"
                className="relative z-35 w-full shrink-0 px-3 flex flex-col items-center gap-1"
              >
                <div className="relative w-full flex items-start justify-center min-h-[54px]">
                  {/* CENTERED SLIM GLASS SPECTATOR PILL + GENTLE ARC OPPONENT HAND */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      aria-label="Spectators"
                      className="or-glass-panel rounded-full px-2.5 py-[3px] inline-flex items-center gap-1.5 leading-none"
                    >
                      <svg viewBox="0 0 20 20" fill="none" className="w-3 h-3 text-[#D4AF37]" aria-hidden="true">
                        <path
                          d="M2.2 10C3.8 6.8 6.7 5 10 5s6.2 1.8 7.8 5c-1.6 3.2-4.5 5-7.8 5s-6.2-1.8-7.8-5z"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        />
                        <circle cx="10" cy="10" r="2.2" fill="currentColor" />
                      </svg>
                      <span className="text-[10px] font-extrabold text-[#F5E9D0] tabular-nums">1</span>
                    </div>

                    {/* 3-5 Overlapping Obsidian-Gold Card Backs in a Tight Gentle Arc */}
                    <div
                      aria-label="Opponent hidden hand"
                      className="flex items-end justify-center -space-x-2 h-[36px]"
                    >
                      {Array.from({ length: enemyBackCount }).map((_, bIdx, arr) => {
                        const mid = (arr.length - 1) / 2;
                        const deg = (bIdx - mid) * 6.5;
                        const yDrop = Math.abs(bIdx - mid) * 2;
                        return (
                          <div
                            key={bIdx}
                            className="w-[24px] h-[34px] origin-bottom shadow-[0_6px_14px_rgba(0,0,0,0.75)]"
                            style={{
                              transform: `translate3d(0, ${yDrop}px, 0) rotate(${deg}deg)`,
                            }}
                          >
                            <TcgCardBackSvg side="opponent" compact className="w-full h-full" />
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        data-testid="top-round-phase-pill"
                        className="or-glass-panel rounded-full px-2.5 py-[2.5px] text-[8.5px] font-bold tracking-[0.06em] text-[#F5E9D0] uppercase whitespace-nowrap tabular-nums leading-none"
                      >
                        {compactPhaseLabel}
                      </span>
                      {isPlanning && (
                        <span
                          data-testid="opp-waiting-pill"
                          className={`or-glass-panel rounded-full px-2 py-[2.5px] text-[8px] font-bold leading-none whitespace-nowrap ${
                            oppLockedNow ? 'border-[#2E8B57] text-[#86EFAC]' : 'text-[#D4AF37]'
                          }`}
                        >
                          {oppLockedNow ? 'Ready' : 'Thinking'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* TOP-RIGHT CIRCULAR OBSIDIAN CLOSE BUTTON WITH 1PX GOLD BORDER & SOFT OUTER GLOW */}
                  <button
                    type="button"
                    data-testid="arena-exit-btn"
                    onClick={() => {
                      triggerHaptic('light');
                      if (duel.phase === 'DUEL_END') {
                        (onBase ?? onClose)();
                      } else {
                        setSurrenderModalOpen(true);
                      }
                    }}
                    aria-label="Surrender or exit arena"
                    className="or-glass-panel absolute right-0 top-0 w-[40px] h-[40px] rounded-full flex items-center justify-center text-[#F5E9D0] cursor-pointer active:scale-95 transition-transform duration-150"
                    style={{
                      boxShadow: 'inset 0 1px 0 rgba(255, 230, 160, 0.16), 0 0 18px rgba(212, 175, 55, 0.22), 0 8px 20px rgba(0,0,0,0.65)',
                    }}
                  >
                    <CloseRuneIcon className="w-[17px] h-[17px]" />
                  </button>
                </div>

                {wsOppDisconnected && (
                  <div
                    data-testid="opp-disconnect-banner"
                    className="or-glass-panel mx-auto rounded-full px-3 py-0.5 flex items-center gap-1.5 text-[8.5px] font-bold text-[#D4AF37]"
                  >
                    <span>Opp Reconnecting {wsOppRetryInfo?.attempt ?? 1}/{wsOppRetryInfo?.maxRetries ?? 5}</span>
                    {wsGraceEndsAt !== null && Date.now() >= wsGraceEndsAt && (
                      <button
                        type="button"
                        data-testid="claim-forfeit-btn"
                        onClick={() => {
                          const bid = matchedBattle?.battleId ?? serverSessionRef.current?.battleId;
                          if (bid) wsClient.send({ type: 'claim_forfeit', battleId: bid });
                        }}
                        className="or-gold-pill-btn rounded-full px-2 py-0.5 font-extrabold text-[8px] cursor-pointer"
                      >
                        CLAIM
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 2. CENTER CLASH ARENA + LEFT-EDGE SIDE AVATAR RAILS */}
          <div className="relative z-20 flex-1 min-h-0 w-full flex flex-col items-stretch justify-center">
            {/* LEFT-EDGE SIDE AVATAR RAILS: UPPER-MID OPPONENT + LOWER-MID PLAYER MEDALLIONS */}
            <aside
              aria-label="Duelist medallions"
              className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 z-35 w-[56px] h-[76%] flex flex-col items-center justify-between py-2"
            >
              {/* UPPER-MID LEFT: OPPONENT MEDALLION (EMERALD-GOLD RING) + MICRO-BAR */}
              <button
                type="button"
                data-testid="opp-floating-profile"
                aria-label="Inspect opponent Duel ID Pass"
                onClick={() => {
                  triggerHaptic('soft');
                  setPlayerInspectArchetype(null);
                  setPlayerInspectDeckOpen(false);
                  setPlayerInspectSide('OPPONENT');
                }}
                className="pointer-events-auto relative flex flex-col items-center gap-1 pl-1.5 cursor-pointer active:scale-95 transition-transform duration-150"
              >
                <div
                  className="w-[42px] h-[42px] rounded-full p-[1.5px] flex items-center justify-center"
                  style={{
                    background: 'linear-gradient(135deg, #2E8B57 0%, #D4AF37 100%)',
                    boxShadow: '0 0 14px rgba(46, 139, 87, 0.45), 0 6px 14px rgba(0,0,0,0.7)',
                  }}
                >
                  <div className="w-full h-full rounded-full bg-[#07050B] flex items-center justify-center">
                    <CircularPlayerHpRing
                      hp={displayedOpponentHp}
                      maxHp={duel.opponentMaxHp}
                      side="opponent"
                      shield={duel.opponentShield}
                      awakened={opponentAwakened}
                      hitFlash={oppHit}
                      coreDelta={activeClash?.totalCoreDamageToOpponent ?? 0}
                      isBot={Boolean(botId) || opponent?.type === 'BOT' || Boolean(duel.opponentRankLabel?.includes('BOT')) || Boolean(duel.isPractice || isPractice)}
                      rank={duel.opponentRank}
                      showLabelPill={false}
                      showRankSticker={false}
                      sizePx={34}
                    />
                  </div>
                </div>
                <div className="w-[46px] flex flex-col items-center gap-[2px]">
                  <SegmentedHpBarSvg hp={displayedOpponentHp} maxHp={duel.opponentMaxHp} side="opponent" />
                  <span className="text-[8.5px] font-extrabold text-[#F5E9D0] tabular-nums leading-none whitespace-nowrap">
                    {displayedOpponentHp}/{duel.opponentMaxHp}
                  </span>
                </div>
              </button>

              {/* LOWER-MID LEFT: PLAYER MEDALLION (VIOLET-GOLD RING) + MICRO-BAR */}
              <button
                type="button"
                data-testid="player-floating-profile"
                aria-label="Inspect your Duel ID Pass"
                onClick={() => {
                  triggerHaptic('soft');
                  setPlayerInspectArchetype(null);
                  setPlayerInspectDeckOpen(false);
                  setPlayerInspectSide('PLAYER');
                }}
                className="pointer-events-auto relative flex flex-col items-center gap-1 pl-1.5 cursor-pointer active:scale-95 transition-transform duration-150"
              >
                <div
                  className="w-[42px] h-[42px] rounded-full p-[1.5px] flex items-center justify-center"
                  style={{
                    background: 'linear-gradient(135deg, #8B5CF6 0%, #D4AF37 100%)',
                    boxShadow: '0 0 14px rgba(139, 92, 246, 0.45), 0 6px 14px rgba(0,0,0,0.7)',
                  }}
                >
                  <div className="w-full h-full rounded-full bg-[#07050B] flex items-center justify-center">
                    <CircularPlayerHpRing
                      hp={displayedPlayerHp}
                      maxHp={duel.playerMaxHp}
                      side="player"
                      shield={duel.playerShield}
                      awakened={playerAwakened}
                      hitFlash={playerHit}
                      coreDelta={activeClash?.totalCoreDamageToPlayer ?? 0}
                      healFlash={coreHealFlash}
                      photoUrl={sanitizeTelegramPhotoUrl(player.avatarUrl) ?? getTelegramPhotoUrl()}
                      rank={player.rank}
                      showLabelPill={false}
                      showRankSticker={false}
                      sizePx={34}
                    />
                  </div>
                </div>
                <div className="w-[46px] flex flex-col items-center gap-[2px]">
                  <SegmentedHpBarSvg hp={displayedPlayerHp} maxHp={duel.playerMaxHp} side="player" />
                  <span className="text-[8.5px] font-extrabold text-[#F5E9D0] tabular-nums leading-none whitespace-nowrap">
                    {displayedPlayerHp}/{duel.playerMaxHp}
                  </span>
                </div>
              </button>
            </aside>

            <div className="w-full max-w-[390px] mx-auto pl-[56px] pr-2 flex flex-col items-stretch justify-center gap-3">
              {/* OPPONENT ACTIVE ZONE (UPPER CENTER) */}
              <div
                data-clash-subphase={isResolving ? clashSubPhase : undefined}
                className="w-full flex items-center justify-center gap-2.5 py-0.5"
              >
                {(() => {
                  const oppMiddleOccupied = Boolean(
                    getDisplayedRoleCard('OPPONENT', 'MAGE') ||
                      duel.opponentSlots.MAGE ||
                      (isLivePvp && wsOppSlotState.MAGE?.occupied),
                  );
                  return (['WARRIOR', 'MAGE', 'SENTINEL'] as const).map((oppRole) => {
                    const displayCard = getDisplayedRoleCard('OPPONENT', oppRole);
                    const hasOppCard = Boolean(
                      displayCard ||
                        duel.opponentSlots[oppRole] ||
                        (isLivePvp && wsOppSlotState[oppRole]?.occupied),
                    );
                    const oppFocalScale: 'focal' | 'flank' =
                      oppRole === 'MAGE' || !oppMiddleOccupied ? 'focal' : 'flank';
                    const revealedFaceUp =
                      Boolean(displayCard) &&
                      (duel.phase === 'CLASH_RESOLVE' ||
                        (duel.phase === 'REVEAL' && flipReady) ||
                        duel.opponentSlotsLocked[oppRole]);
                    const canInspectFaceUp =
                      revealedFaceUp && displayCard && duel.phase !== 'REVEAL';

                    return (
                      <div
                        key={oppRole}
                        className={`${oppRole === 'MAGE' ? '-translate-y-1.5' : ''} ${
                          hasOppCard ? (oppRole === 'MAGE' ? 'relative z-25' : 'relative z-20') : 'relative z-10'
                        }`}
                        onClick={() => {
                          if (canInspectFaceUp && displayCard) {
                            triggerHaptic('soft');
                            setInspectedCard(toShadowCard(displayCard));
                          }
                        }}
                      >
                        <OpponentRoleSocket
                          role={oppRole}
                          phase={duel.phase}
                          lockedSurvivorCard={duel.opponentSlots.MAGE && oppRole === 'MAGE' ? duel.opponentSlots.MAGE : duel.opponentSlots[oppRole]}
                          lockedSurvivor={duel.opponentSlotsLocked[oppRole]}
                          flipReady={flipReady}
                          revealedCard={displayCard}
                          livingArt={Boolean(duel.opponentLivingArt)}
                          elementsEnabled={elementsEnabled}
                          isLivePvp={isLivePvp}
                          liveSlot={wsOppSlotState[oppRole]}
                          focalScale={oppFocalScale}
                          clashFx={
                            activeClash
                              ? buildSocketClashVisuals('OPPONENT', oppRole, activeClash, clashSubPhase, lungePulse, isLiteFx)
                              : undefined
                          }
                        />
                      </div>
                    );
                  });
                })()}
              </div>

            {/* SUBTLE CENTRAL CIRCULAR EMBLEM CROSSED BY THIN HORIZONTAL MIDLINE */}
            <div className="relative z-30 w-full shrink-0 flex flex-col items-center justify-center">
              {(() => {
                const displayRound = isLivePvp ? wsPhaseNumber : duel.turn;
                const inMain2 = isPlanning && flexDrawerOpen;
                let phasePillText = isDeclareStage
                  ? `R${displayRound} · PAIRING (${secondsLeft}s)`
                  : inMain2
                    ? `R${displayRound} · MAIN 2 (${secondsLeft}s)`
                    : `R${displayRound} · MAIN 1 (${secondsLeft}s)`;
                let activeStageBadge = `ROUND ${displayRound}`;
                let phasePillTone: 'emerald' | 'amber' | 'cyan' | 'gold' | 'crimson' =
                  isDeclareStage || inMain2 ? 'amber' : 'emerald';
                let secondaryPillText: string | null = penaltyFlashText;
                let turnDirection: 'OPPONENT' | 'PLAYER' | 'CLASH' | 'IDLE' = 'PLAYER';

                if (isRevealing) {
                  phasePillText = 'REVEALING FORMATIONS...';
                  activeStageBadge = 'FLIP';
                  phasePillTone = 'gold';
                  turnDirection = 'CLASH';
                } else if (isResolving && activeClash) {
                  phasePillText =
                    activeClash.clashWinner === 'PLAYER'
                      ? `CLASH WON · ${activeClash.mageBreakdown.summaryLine}`
                      : activeClash.clashWinner === 'OPPONENT'
                        ? `CLASH LOST · ${activeClash.mageBreakdown.summaryLine}`
                        : `CLASH DRAW · ${activeClash.mageBreakdown.summaryLine}`;
                  activeStageBadge = 'CLASH';
                  phasePillTone =
                    activeClash.clashWinner === 'PLAYER'
                      ? 'emerald'
                      : activeClash.clashWinner === 'OPPONENT'
                        ? 'crimson'
                        : 'gold';
                  secondaryPillText =
                    activeClash.allBonusPlaques?.[0]?.label ?? activeClash.triggeredEffects?.[0]?.badge ?? null;
                  turnDirection = 'CLASH';
                } else if (isLivePvp && wsSelfLocked) {
                  phasePillText = `Waiting for @${duel.opponentName.replace(/^@/, '')} (${secondsLeft}s)`;
                  activeStageBadge = `WAIT`;
                  phasePillTone = 'cyan';
                  turnDirection = 'OPPONENT';
                } else if (isDeclareStage) {
                  const s2Pen = duel.balanceConfigSnapshot?.stage2TimeoutPenalty ?? 1;
                  phasePillTone = secondsLeft <= 4 && !(duel.isPractice || isPractice) ? 'crimson' : 'amber';
                  secondaryPillText =
                    penaltyFlashText ??
                    (secondsLeft <= 4 && !(duel.isPractice || isPractice)
                      ? `Timeout: Auto-pair + −${s2Pen} HP`
                      : null);
                  turnDirection = 'PLAYER';
                } else if (duel.isPractice || isPractice) {
                  phasePillText = `R${displayRound} · FREE`;
                  phasePillTone = 'emerald';
                  secondaryPillText = penaltyFlashText;
                  turnDirection = 'PLAYER';
                } else if (secondsLeft <= 5) {
                  const s1Pen = duel.balanceConfigSnapshot?.timeoutPenaltyHp ?? 3;
                  phasePillTone = 'crimson';
                  secondaryPillText = penaltyFlashText ?? `Timeout: auto-fill + −${s1Pen} HP`;
                } else if (escalationActive) {
                  secondaryPillText = penaltyFlashText ?? 'Anti-stalemate: Chip 1 & ARM decay';
                }

                return (
                  <>
                    {resyncPending ? (
                      <div
                        data-testid="resync-skeleton-overlay"
                        className="arena-smoked-glass rounded-full px-3.5 py-1.5 border-amber-400/45 flex items-center gap-2 text-[9.5px] font-bold text-amber-200 mb-1"
                      >
                        <TappingHandLoader scale={0.26} label="Synchronizing match state" />
                        <span>Synchronizing match state…</span>
                      </div>
                    ) : null}
                    <CenterClashMedallion
                      secondsLeft={secondsLeft}
                      maxSeconds={isDeclareStage ? battleDeclareSecondsCap : activationSecondsCap}
                      countdownActive={isPlanning && !(duel.isPractice || isPractice)}
                      turnDirection={turnDirection}
                      revealing={isRevealing}
                      resolving={isResolving}
                      impactNow={isResolving && clashSubPhase === 'IMPACT'}
                      hideTopPhasePill={isPlanning}
                      activeStageBadge={activeStageBadge}
                      phasePillText={phasePillText}
                      phasePillTone={phasePillTone}
                      secondaryPillText={secondaryPillText}
                      isLiteFx={isLiteFx}
                    />
                  </>
                );
              })()}
            </div>

            {/* PLAYER 3 ENGRAVED LANES (SUBTLE HIGHLIGHT ONLY WHEN DRAGGING OR SELECTING A CARD) */}
            {(() => {
              const activeDragOrSelectedCard = draggingCardId
                ? duel.playerHand.find((c) => c.id === draggingCardId) ?? selectedHandCard
                : selectedHandCard;
              const isPlacingActive = isActivationStage && activeDragOrSelectedCard !== null;

              const getHighlightLabel = (role: RoleSlot): string | undefined => {
                if (!activeDragOrSelectedCard) return undefined;
                if (activeDragOrSelectedCard.rarity === 'SHADOW') {
                  return duel.playerShadowPerfectFitUsed ? 'PLACE' : 'PERFECT FIT';
                }
                return getNativeRoleSlot(activeDragOrSelectedCard) === role ? 'PERFECT FIT' : 'PLACE';
              };

              const mageChk =
                isActivationStage && activeDragOrSelectedCard
                  ? validatePalaceSlotPlacement(
                      activeDragOrSelectedCard,
                      'MAGE',
                      duel.balanceConfigSnapshot?.mageSupportOnly !== false,
                    )
                  : null;
              const mageInvalidMsg = mageChk && !mageChk.ok ? 'Mage: Support only' : null;

              return (
                <div
                  className="w-full flex items-center justify-center gap-2.5 py-0.5 transition-opacity duration-150"
                  style={{
                    opacity: isLivePvp && isPlanning && !isMyPvpTurn ? 0.84 : 1,
                  }}
                >
                  {(() => {
                    const plMiddleOccupied = Boolean(
                      duel.playerSlots.MAGE || getDisplayedRoleCard('PLAYER', 'MAGE'),
                    );
                    return (['WARRIOR', 'MAGE', 'SENTINEL'] as const).map((plRole) => {
                      const slotCard = duel.playerSlots[plRole];
                      const resolvedCard = getDisplayedRoleCard('PLAYER', plRole);
                      const hasPlCard = Boolean(slotCard || resolvedCard);
                      const plFocalScale: 'focal' | 'flank' =
                        plRole === 'MAGE' || !plMiddleOccupied ? 'focal' : 'flank';
                      const dragOverThis = Boolean(draggingCardId && dragHoverRole === plRole);
                      return (
                        <div
                          key={plRole}
                          data-drop-role={plRole}
                          className={`${plRole === 'MAGE' ? 'translate-y-1.5' : ''} ${
                            hasPlCard ? (plRole === 'MAGE' ? 'relative z-25' : 'relative z-20') : 'relative z-10'
                          } ${
                            dragOverThis ? 'scale-[1.04] transition-transform duration-150' : ''
                          }`}
                        >
                          <PlayerRoleSocket
                            role={plRole}
                            card={slotCard}
                            lockedSurvivor={duel.playerSlotsLocked[plRole]}
                            canReplaceSurvivor={isActivationStage}
                            phase={duel.phase}
                            highlighted={(isPlacingActive && !slotCard) || dragOverThis}
                            highlightLabel={getHighlightLabel(plRole)}
                            invalidReason={plRole === 'MAGE' ? mageInvalidMsg : null}
                            flipReady={flipReady}
                            resolvedCard={resolvedCard}
                            livingArt={Boolean(duel.playerLivingArt ?? player.livingCardArt)}
                            elementsEnabled={elementsEnabled}
                            summonShockwaveKey={slotSummonKeys[plRole]}
                            focalScale={plFocalScale}
                            clashFx={
                              activeClash
                                ? buildSocketClashVisuals('PLAYER', plRole, activeClash, clashSubPhase, lungePulse, isLiteFx)
                                : undefined
                            }
                            onTap={() => handleSocketTap(plRole)}
                          />
                        </div>
                      );
                    });
                  })()}
                </div>
              );
            })()}
            </div>
          </div>

          {/* 3. BOTTOM AREA: PAIRING STRIP (IF STAGE 2) + EDGE-DOCKED LEFT/RIGHT TABS + FANNED HAND + ENERGY PIPS */}
          <div className="relative z-35 w-full shrink-0 flex flex-col items-center gap-1.5">
            {/* Compact Battle Declaration Pairing Strip ONLY during Stage 2 */}
            {isDeclareStage && (
              <div
                data-testid="battle-declare-pairing-strip"
                className="arena-smoked-glass flex items-center gap-1 px-2 py-1 rounded-full shrink-0"
              >
                <span className="text-[8px] font-bold text-amber-300 uppercase tracking-wider shrink-0 pl-0.5">
                  PAIR
                </span>
                <button
                  type="button"
                  data-testid="pairing-ALIGNED-btn"
                  onClick={() => handleSelectPairing('ALIGNED')}
                  className={`rounded-full px-2 py-0.5 text-[8px] font-bold uppercase cursor-pointer whitespace-nowrap active:scale-95 transition-transform ${
                    (duel.playerPairing ?? 'ALIGNED') === 'ALIGNED'
                      ? 'bg-white text-[#0d0c0e]'
                      : 'bg-white/[0.06] text-white/70'
                  }`}
                >
                  ALIGNED
                </button>
                <button
                  type="button"
                  data-testid="pairing-SWAPPED-btn"
                  onClick={() => handleSelectPairing('SWAPPED')}
                  className={`rounded-full px-2 py-0.5 text-[8px] font-bold uppercase cursor-pointer whitespace-nowrap active:scale-95 transition-transform ${
                    duel.playerPairing === 'SWAPPED'
                      ? 'bg-amber-400 text-[#0d0c0e]'
                      : 'bg-white/[0.06] text-white/70'
                  }`}
                >
                  SWAPPED
                </button>
                <button
                  type="button"
                  data-testid="swap-front-slots-btn"
                  onClick={() =>
                    handleSelectPairing(
                      (duel.playerPairing ?? 'ALIGNED') === 'SWAPPED' ? 'ALIGNED' : 'SWAPPED',
                    )
                  }
                  disabled={isLivePvp && !isMyPvpTurn}
                  aria-label="Swap Pairing Aligned or Swapped"
                  className="rounded-full px-1.5 py-0.5 bg-white/[0.08] text-[8.5px] font-bold text-white cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  ⇄
                </button>
                {(hasFrontLeft || hasFrontRight) && (!hasOppLeft || !hasOppRight || !(hasFrontLeft && hasFrontRight)) && (
                  <>
                    <button
                      type="button"
                      data-testid="pairing-SINGLE_LEFT-btn"
                      onClick={() => handleSelectPairing('SINGLE_LEFT')}
                      className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase cursor-pointer whitespace-nowrap ${
                        duel.playerPairing === 'SINGLE_LEFT'
                          ? 'bg-rose-400 text-[#0d0c0e]'
                          : 'bg-white/[0.06] text-white/70'
                      }`}
                    >
                      L
                    </button>
                    <button
                      type="button"
                      data-testid="pairing-SINGLE_RIGHT-btn"
                      onClick={() => handleSelectPairing('SINGLE_RIGHT')}
                      className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase cursor-pointer whitespace-nowrap ${
                        duel.playerPairing === 'SINGLE_RIGHT'
                          ? 'bg-violet-400 text-[#0d0c0e]'
                          : 'bg-white/[0.06] text-white/70'
                      }`}
                    >
                      R
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Dynamic Skills floating cleanly when equipped */}
            {!isDeclareStage && equippedDynamicSkills.length > 0 && (
              <ArenaSkillBubbles
                skills={equippedDynamicSkills}
                skillLevels={player.skillLevels ?? {}}
                skillCooldowns={player.skillCooldowns ?? {}}
                duel={duel}
                canActivate={isActivationStage && !initializingBattle && (!isLivePvp || isMyPvpTurn)}
                nowMs={skillNowMs}
                activatingSkillId={activatingSkillId}
                onActivateSkill={handleActivateSkill}
                onSelectSkillHighlight={handleSelectSkillHighlight}
                onNotice={onNotice}
                containerClassName="flex items-center justify-center gap-1.5 shrink-0"
              />
            )}

            {/* MAIN EDGE-DOCKED HAND STRIP: LEFT UTILITY PILL · FANNED 3-CARD HAND · RIGHT VERTICAL LOCK PILL */}
            <div className="relative w-full flex items-end justify-between">
              {/* BOTTOM-LEFT FLUSH SMOKED-GLASS UTILITY PILL (MUTE + SCOUT + MAGE MODE + FLEX) */}
              <div className="arena-smoked-glass arena-tab-left shrink-0 z-40 w-[44px] py-2 px-1 flex flex-col items-center gap-2">
                <button
                  type="button"
                  data-testid="arena-mute-btn"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? 'Unmute Arena Audio' : 'Mute Arena Audio'}
                  title={isMuted ? 'Unmute' : 'Mute'}
                  className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform ${
                    isMuted ? 'bg-rose-500/20 text-rose-300' : 'bg-white/[0.07] text-white/90'
                  }`}
                >
                  {isMuted ? (
                    <svg viewBox="0 0 24 24" fill="none" className="w-[15px] h-[15px]" aria-hidden="true">
                      <path
                        d="M11 5L6 9H2v6h4l5 4V5zm5 4l5 5m0-5l-5 5"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" className="w-[15px] h-[15px]" aria-hidden="true">
                      <path
                        d="M11 5L6 9H2v6h4l5 4V5zm4.5 3.5a5 5 0 010 7m2.8-9.8a9 9 0 010 12.6"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="scout-modal-btn"
                  onClick={() => {
                    triggerHaptic('light');
                    setScoutModalOpen(true);
                  }}
                  aria-label="Scout Enemy Formation"
                  title="Scout"
                  className="w-8 h-8 rounded-full bg-white/[0.07] text-white/90 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <svg viewBox="0 0 24 24" fill="none" className="w-[15px] h-[15px]" aria-hidden="true">
                    <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.9" />
                    <path d="M20 20l-4.2-4.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                  </svg>
                </button>

                {/* Compact Mage Buff/Nerf Switch */}
                <div
                  data-testid="mage-mode-toggle"
                  className={`flex flex-col items-center gap-[2px] w-full px-0.5 ${
                    duel.playerSlots.MAGE ? 'opacity-100' : 'opacity-65'
                  }`}
                >
                  {(['BUFF', 'NERF'] as const).map((modeOpt) => {
                    const active = (duel.playerMageMode ?? 'BUFF') === modeOpt;
                    return (
                      <button
                        key={modeOpt}
                        type="button"
                        data-testid={`mage-mode-${modeOpt}`}
                        disabled={!isActivationStage}
                        onClick={() => handleSelectMageMode(modeOpt)}
                        title={`Mage ${modeOpt}`}
                        className={`w-full rounded-full py-[2px] text-[7px] font-extrabold uppercase cursor-pointer active:scale-95 disabled:cursor-not-allowed transition-colors ${
                          active
                            ? modeOpt === 'BUFF'
                              ? 'bg-emerald-400/25 text-emerald-200 border border-emerald-400/45'
                              : 'bg-violet-400/25 text-violet-200 border border-violet-400/45'
                            : 'text-white/45 border border-transparent'
                        }`}
                      >
                        {modeOpt === 'BUFF' ? 'BUF' : 'NRF'}
                      </button>
                    );
                  })}
                </div>

                {activeReserveCount > 0 && (
                  <button
                    type="button"
                    data-testid="flex-drawer-btn"
                    onClick={() => {
                      triggerHaptic('light');
                      setFlexDrawerOpen((cur) => !cur);
                    }}
                    aria-label={`Tactical Flex Reserve ${activeReserveCount} cards`}
                    className="w-8 h-6 rounded-full bg-amber-400/18 border border-amber-400/40 text-[7.5px] font-extrabold text-amber-200 tabular-nums cursor-pointer active:scale-95 transition-transform"
                  >
                    F·{activeReserveCount}
                  </button>
                )}
              </div>

              {/* BOTTOM-CENTER: FANNED PLAYER HAND LIFTED ABOVE SAFE AREA WITH 6PX HOVER/TAP LIFT & GOLD GLOW */}
              <div
                aria-label="Player card hand"
                data-testid="player-hand"
                className="relative z-35 flex-1 min-w-0 px-1 flex items-end justify-center overflow-visible h-[146px] pb-1"
              >
                <div
                  data-scrollable={visibleHandCards.length > 4 ? 'true' : undefined}
                  className={
                    visibleHandCards.length > 4
                      ? 'w-full flex items-end justify-start gap-1.5 px-1 overflow-x-auto snap-x scrollbar-none pb-0.5'
                      : 'flex items-end justify-center -space-x-4 overflow-visible pb-0.5'
                  }
                >
                  {visibleHandCards.map((card, idx) => {
                    const assignedRole = isCardAssignedToSlot(duel.playerSlots, card.id);
                    const isSelected = isActivationStage && duel.selectedHandCardId === card.id && !assignedRole;
                    const isDraggingThis = draggingCardId === card.id;
                    const isOverflowDimmed = visibleHandCards.length > 4 && idx >= 4 && !isSelected && !assignedRole;
                    const isOpponentWaitingTurn = (isLivePvp && !isMyPvpTurn) || isDeclareStage;
                    const palaceRoleTag = getPalaceCardRole(card);

                    const fanMid = (Math.min(visibleHandCards.length, 5) - 1) / 2;
                    const fanDeg = !isSelected && visibleHandCards.length <= 5 ? (idx - fanMid) * 4 : 0;
                    const fanDropPx =
                      !isSelected && visibleHandCards.length <= 5 ? Math.abs(idx - fanMid) * 3 : 0;

                    const cardScale = 0.85;
                    const cardTransform = isDraggingThis
                      ? `translate3d(0, 6px, 0) scale(0.8)`
                      : assignedRole
                        ? `translate3d(0, 4px, 0) scale(0.78)`
                        : isSelected
                          ? `translate3d(0, -10px, 0) scale(0.92)`
                          : `translate3d(0, ${fanDropPx}px, 0) rotate(${fanDeg}deg) scale(${cardScale})`;

                    return (
                      <div
                        key={card.id}
                        className={`group relative shrink-0 snap-center origin-bottom will-change-transform ${
                          isDraggingThis
                            ? 'opacity-35'
                            : assignedRole
                              ? 'opacity-35'
                              : isOpponentWaitingTurn || isOverflowDimmed
                                ? 'opacity-65'
                                : ''
                        }`}
                        style={{
                          zIndex: isSelected ? 35 : 15 + idx,
                          transform: cardTransform,
                          transition:
                            'transform 150ms cubic-bezier(0.32, 0.72, 0, 1), opacity 150ms ease',
                        }}
                      >
                        {isSelected && (
                          <button
                            type="button"
                            data-testid={`inspect-hand-card-${idx}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerHaptic('soft');
                              setInspectedCard(toShadowCard(card));
                            }}
                            className="or-glass-panel absolute -top-5 left-1/2 -translate-x-1/2 z-40 rounded-full px-2.5 py-[2px] text-[8px] font-bold tracking-wider text-[#F5E9D0] uppercase whitespace-nowrap cursor-pointer active:scale-95 transition-transform duration-150"
                          >
                            Inspect
                          </button>
                        )}

                        <button
                          type="button"
                          data-testid={`hand-card-${idx}`}
                          disabled={!isActivationStage}
                          aria-label={`${card.name} ${palaceRoleTag} ATK ${card.atk} ARM ${card.def} HP ${card.currentHp}`}
                          aria-pressed={isSelected}
                          onPointerDown={(e) => {
                            if (!isActivationStage || assignedRole) return;
                            if (handPointerRef.current?.holdTimer) {
                              window.clearTimeout(handPointerRef.current.holdTimer);
                            }
                            const holdTimer = window.setTimeout(() => {
                              if (handPointerRef.current && !handPointerRef.current.moved) {
                                handPointerRef.current.longPressed = true;
                                triggerHaptic('medium');
                                setInspectedCard(toShadowCard(card));
                              }
                            }, 420);
                            handPointerRef.current = {
                              cardId: card.id,
                              card,
                              startX: e.clientX,
                              startY: e.clientY,
                              moved: false,
                              longPressed: false,
                              holdTimer,
                            };
                          }}
                          onPointerMove={(e) => {
                            const st = handPointerRef.current;
                            if (!st || st.cardId !== card.id || st.longPressed) return;
                            const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
                            if (dist > 14 && !st.moved) {
                              st.moved = true;
                              if (st.holdTimer) window.clearTimeout(st.holdTimer);
                              setDraggingCardId(card.id);
                            }
                            if (st.moved) {
                              setDragPos({ x: e.clientX, y: e.clientY });
                              const el = document.elementFromPoint(e.clientX, e.clientY);
                              const dropRole = el?.closest('[data-drop-role]')?.getAttribute('data-drop-role') as RoleSlot | null;
                              setDragHoverRole(dropRole);
                            }
                          }}
                          onPointerUp={(e) => {
                            const st = handPointerRef.current;
                            if (st?.holdTimer) window.clearTimeout(st.holdTimer);
                            if (st && st.moved && st.cardId === card.id) {
                              const el = document.elementFromPoint(e.clientX, e.clientY);
                              const dropRole = el?.closest('[data-drop-role]')?.getAttribute('data-drop-role') as RoleSlot | null;
                              if (dropRole) {
                                assignCardToRoleDirect(card.id, dropRole);
                              }
                              setDraggingCardId(null);
                              setDragPos(null);
                              setDragHoverRole(null);
                            }
                            if (!st?.longPressed && !st?.moved) {
                              // Allow native onClick to toggle selection cleanly
                            } else {
                              window.setTimeout(() => {
                                handPointerRef.current = null;
                              }, 40);
                            }
                          }}
                          onPointerCancel={() => {
                            if (handPointerRef.current?.holdTimer) {
                              window.clearTimeout(handPointerRef.current.holdTimer);
                            }
                            handPointerRef.current = null;
                            setDraggingCardId(null);
                            setDragPos(null);
                            setDragHoverRole(null);
                          }}
                          onClick={() => {
                            const st = handPointerRef.current;
                            if (st && (st.moved || st.longPressed)) {
                              handPointerRef.current = null;
                              return;
                            }
                            handPointerRef.current = null;
                            handleCardTap(card.id);
                          }}
                          className={`pointer-events-auto relative cursor-pointer text-left block touch-none select-none rounded-[12px] transition-transform duration-150 hover:-translate-y-[6px] active:-translate-y-[6px] ${
                            isSelected
                              ? 'ring-2 ring-[#D4AF37] shadow-[0_0_22px_rgba(212,175,55,0.45)]'
                              : 'hover:ring-1 hover:ring-[#D4AF37]/80 hover:shadow-[0_0_18px_rgba(139,92,246,0.38)]'
                          }`}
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
                            element={elementsEnabled ? card.element : undefined}
                            penaltyTag={card.penaltyTag}
                            mythicPenalty={card.mythicPenalty}
                            upgradeLevel={card.upgradeLevel}
                            starTier={card.starTier}
                            artSourceName={card.artSourceName}
                            artMotifKey={card.artMotifKey}
                            artUrl={card.artUrl}
                            serialNumber={card.serialNumber}
                            existingCount={card.existingCount}
                            maxSupply={card.maxSupply}
                            livingCardArt={isSelected && Boolean(duel.playerLivingArt ?? player.livingCardArt)}
                            animationsPaused={!isSelected}
                            size="hand"
                            selected={isSelected}
                          />
                          {assignedRole && (
                            <span className="or-glass-panel pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 z-30 rounded-full py-[3px] text-center text-[7px] font-extrabold tracking-wider text-[#F5E9D0] uppercase">
                              {assignedRole}
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* BOTTOM-RIGHT FLUSH HIGH-CONTRAST OBSIDIAN-GOLD VERTICAL LOCK / CLASH PILL */}
              <div
                data-testid="player-floating-actions"
                className="shrink-0 z-40 flex items-end justify-end"
              >
                {isResolving ? (
                  <button
                    type="button"
                    data-testid="clash-continue-btn"
                    onClick={() => {
                      triggerHaptic('medium');
                      handleContinueAfterClash();
                    }}
                    className="or-gold-pill-btn arena-tab-right w-[44px] min-h-[112px] py-3 flex items-center justify-center font-black text-[10.5px] tracking-[0.14em] uppercase cursor-pointer active:scale-95 transition-transform duration-150 select-none"
                  >
                    <span style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                      NEXT
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="end-phase-btn"
                    disabled={!readyToEndPhase}
                    onClick={handleEndPhase}
                    className={`arena-tab-right w-[44px] min-h-[112px] py-3 flex items-center justify-center font-black text-[10.5px] tracking-[0.14em] uppercase cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-95 transition-transform duration-150 select-none ${
                      readyToEndPhase
                        ? 'or-gold-pill-btn'
                        : 'or-glass-panel text-[#9A8FAE]'
                    }`}
                  >
                    <span style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                      {!readyToEndPhase
                        ? isLivePvp && !isMyPvpTurn
                          ? 'WAIT'
                          : 'PLACE'
                        : isDeclareStage
                          ? 'LOCK'
                          : 'CLASH'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* COMPACT ROW UNDERNEATH HAND: DEPLOYMENT PIPS + FLUX BADGE */}
            <div className="w-full px-3 flex items-center justify-center gap-2.5">
              {/* Glowing Energy / Mana Pips (3 Lanes / Placement Charges) */}
              <div
                aria-label="Energy and deployed lane pips"
                className="or-glass-panel rounded-full px-3 py-1 flex items-center gap-2"
              >
                {ROLE_SLOTS.map((rSlot) => {
                  const isDeployed = Boolean(duel.playerSlots[rSlot]);
                  const isSelectedReady = !isDeployed && Boolean(selectedHandCard || draggingCardId);
                  return (
                    <span
                      key={rSlot}
                      className="w-2.5 h-2.5 rounded-full transition-transform duration-150"
                      style={{
                        background: isDeployed
                          ? 'radial-gradient(circle at 35% 35%, #F5E9D0, #D4AF37)'
                          : isSelectedReady
                            ? 'radial-gradient(circle at 35% 35%, #DDD6FE, #8B5CF6)'
                            : 'rgba(154, 143, 174, 0.25)',
                        boxShadow: isDeployed
                          ? '0 0 10px rgba(212, 175, 55, 0.8)'
                          : isSelectedReady
                            ? '0 0 8px rgba(139, 92, 246, 0.7)'
                            : 'none',
                        transform: isDeployed ? 'scale(1.12)' : 'scale(1)',
                      }}
                    />
                  );
                })}
                <span className="text-[8.5px] font-bold text-[#9A8FAE] tabular-nums pl-0.5 leading-none">
                  {ROLE_SLOTS.filter((r) => Boolean(duel.playerSlots[r])).length}/3
                </span>
              </div>

              <FluxCapacitorBadgeSvg value={player.cores} label="Flux" />
            </div>
          </div>

          {/* FLOATING GPU-SAFE DRAG PREVIEW WHEN DRAGGING A HAND CARD OVER LANES */}
          {draggingCardId && dragPos && (() => {
            const dragged = duel.playerHand.find((c) => c.id === draggingCardId);
            if (!dragged) return null;
            return (
              <div
                aria-hidden="true"
                className="pointer-events-none fixed z-[90]"
                style={{
                  left: dragPos.x,
                  top: dragPos.y,
                  transform: 'translate3d(-50%, -62%, 0) scale(0.84)',
                }}
              >
                <RpgCard
                  cardId={dragged.id}
                  name={dragged.name}
                  rarity={dragged.rarity}
                  atk={dragged.atk}
                  def={dragged.def}
                  hp={dragged.currentHp}
                  maxHp={dragged.maxHp}
                  special={dragged.special}
                  element={elementsEnabled ? dragged.element : undefined}
                  artSourceName={dragged.artSourceName}
                  artMotifKey={dragged.artMotifKey}
                  artUrl={dragged.artUrl}
                  disableTilt
                  size="slot"
                  suppressHalo
                />
              </div>
            );
          })()}

          {/* STAGE 1: MAGE CHANNEL OVERLAY */}
          {activeClash && clashSubPhase === 'MAGE_CHANNEL' && (
            <MageBuffChannelOverlay clash={activeClash} />
          )}

          {/* STAGE 3 & 4: CLASH MATH PLAQUE + FLOATING DAMAGE */}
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
                isLiteFx={isLiteFx}
              />
            )}
        </ArenaBoard25D>
      </div>

      {/* SMOKED LIQUID GLASS SCOUT BOTTOM-SHEET MODAL (ZERO BLUR) */}
      {scoutModalOpen && (
        <div
          data-testid="scout-modal"
          className="absolute inset-0 z-[58] flex items-end justify-center"
          style={{ background: 'rgba(0, 0, 0, 0.72)' }}
          onClick={() => setScoutModalOpen(false)}
        >
          <div
            className="arena-smoked-glass animate-sheet-up w-full max-w-[430px] rounded-t-[28px] border-b-0 px-5 pt-2.5 pb-[max(18px,env(safe-area-inset-bottom))] flex flex-col gap-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center">
              <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
            </div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
                  Battle Intel · Round {isLivePvp ? wsPhaseNumber : duel.turn}
                </p>
                <h3 className="text-[20px] font-extrabold tracking-tight text-white leading-tight mt-0.5">
                  Scout Formation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setScoutModalOpen(false)}
                aria-label="Close Scout"
                className="w-9 h-9 rounded-full bg-white/8 border border-white/10 flex items-center justify-center text-white/80 cursor-pointer"
              >
                <CloseRuneIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Enemy Palace Core & Occupied Pockets */}
            <div className="grid grid-cols-3 gap-2">
              {(['WARRIOR', 'MAGE', 'SENTINEL'] as const).map((slotRole) => {
                const locked = duel.opponentSlotsLocked[slotRole];
                const card = duel.opponentSlots[slotRole];
                const occupiedLive = isLivePvp && wsOppSlotState[slotRole]?.occupied;
                const slotTitle =
                  slotRole === 'WARRIOR' ? 'Left Flank' : slotRole === 'SENTINEL' ? 'Right Flank' : 'Mage';
                return (
                  <div
                    key={slotRole}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5 flex flex-col gap-1"
                  >
                    <span className="text-[8.5px] font-bold uppercase tracking-wider text-white/50">
                      {slotTitle}
                    </span>
                    <span className="text-[11px] font-extrabold text-white truncate">
                      {locked && card
                        ? card.name.split(',')[0]
                        : card || occupiedLive
                          ? 'Hidden Vessel'
                          : 'Empty'}
                    </span>
                    <span className="text-[9px] font-semibold text-white/60 tabular-nums">
                      {locked && card ? `ATK ${card.atk} · HP ${card.currentHp}` : card || occupiedLive ? 'Fog of War' : '—'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Triangle Palace Rules Quick Summary */}
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3 flex flex-col gap-1.5 text-[11px] text-white/75 leading-snug">
              <div className="flex items-center justify-between text-white font-bold">
                <span>Triangle Palace Defense</span>
                <span className="tabular-nums text-emerald-300">
                  {displayedOpponentHp} / {duel.opponentMaxHp} HP
                </span>
              </div>
              <p className="text-[10.5px] text-white/60">
                Direct strikes against an empty or broken flank deal <strong className="text-white">+2 Breach DMG</strong>. Mage Sanctuary boosts/debuffs flanks and recovers over 2 turns.
              </p>
              {duel.lastClash && (
                <p className="text-[10.5px] font-semibold text-amber-200/90 pt-1 border-t border-white/8">
                  Last Clash: {duel.lastClash.mageBreakdown.summaryLine}
                </p>
              )}
              <div className="flex items-center gap-2 pt-1 border-t border-white/8">
                <button
                  type="button"
                  data-testid="scout-player-id-btn"
                  onClick={() => {
                    triggerHaptic('light');
                    setScoutModalOpen(false);
                    setPlayerInspectArchetype(null);
                    setPlayerInspectDeckOpen(false);
                    setPlayerInspectSide('PLAYER');
                  }}
                  className="flex-1 py-1.5 rounded-full bg-emerald-500/12 border border-emerald-400/25 text-[10px] font-bold text-emerald-200 cursor-pointer"
                >
                  Your Duel ID
                </button>
                <button
                  type="button"
                  data-testid="scout-opp-id-btn"
                  onClick={() => {
                    triggerHaptic('light');
                    setScoutModalOpen(false);
                    setPlayerInspectArchetype(null);
                    setPlayerInspectDeckOpen(false);
                    setPlayerInspectSide('OPPONENT');
                  }}
                  className="flex-1 py-1.5 rounded-full bg-amber-500/12 border border-amber-400/25 text-[10px] font-bold text-amber-200 cursor-pointer"
                >
                  Opp Duel ID
                </button>
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-white/8">
                <button
                  type="button"
                  data-testid="player-graveyard-btn"
                  onClick={() => {
                    triggerHaptic('light');
                    setScoutModalOpen(false);
                    setGraveyardModalSide('PLAYER');
                  }}
                  className="flex-1 py-1.5 rounded-full bg-white/6 border border-white/10 text-[10px] font-bold text-white/80 tabular-nums cursor-pointer"
                >
                  Your Graveyard ({duel.playerGraveyard.length})
                </button>
                <button
                  type="button"
                  data-testid="opp-graveyard-btn"
                  onClick={() => {
                    triggerHaptic('light');
                    setScoutModalOpen(false);
                    setGraveyardModalSide('OPPONENT');
                  }}
                  className="flex-1 py-1.5 rounded-full bg-white/6 border border-white/10 text-[10px] font-bold text-white/80 tabular-nums cursor-pointer"
                >
                  Opp Graveyard ({duel.opponentGraveyard.length})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {(duel.isPractice || isPractice) && (
                <>
                  <button
                    type="button"
                    data-testid="practice-math-toggle"
                    onClick={() => {
                      setScoutModalOpen(false);
                      setPracticeMathOpen(true);
                    }}
                    className="flex-1 min-h-[42px] rounded-full border border-sky-400/35 bg-sky-500/15 text-[11px] font-bold text-sky-200 cursor-pointer"
                  >
                    Math
                  </button>
                  <button
                    type="button"
                    data-testid="practice-reset-phase"
                    onClick={() => {
                      setScoutModalOpen(false);
                      void handleResetPractice('PHASE');
                    }}
                    className="flex-1 min-h-[42px] rounded-full border border-white/12 bg-white/8 text-[11px] font-bold text-white/90 cursor-pointer"
                  >
                    Reset Phase
                  </button>
                  <button
                    type="button"
                    data-testid="practice-reset-turn"
                    onClick={() => {
                      setScoutModalOpen(false);
                      void handleResetPractice('TURN');
                    }}
                    className="flex-1 min-h-[42px] rounded-full border border-white/12 bg-white/8 text-[11px] font-bold text-white/90 cursor-pointer"
                  >
                    Reset Turn
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setScoutModalOpen(false)}
                className="flex-1 min-h-[44px] rounded-full bg-white text-[#08090d] text-[13px] font-extrabold cursor-pointer active:scale-[0.96] transition-transform duration-150 ease-[cubic-bezier(0.32,0.72,0,1)]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ARENA PLAYER INSPECTION MODAL (3D DUEL ID PASS) */}
      {playerInspectSide && (() => {
        const isPlayerSide = playerInspectSide === 'PLAYER';
        const playerRankLabel = getRankTierInfo(player.rank).title.toUpperCase();
        const oppRankLabel = (
          duel.opponentRankLabel ?? getRankTierInfo(duel.opponentRank).title
        ).toUpperCase();
        const activeHandle = isPlayerSide ? player.username : duel.opponentName;
        const activeRankLabel = isPlayerSide ? playerRankLabel : oppRankLabel;
        const activeHp = isPlayerSide ? displayedPlayerHp : displayedOpponentHp;
        const activeMaxHp = isPlayerSide ? duel.playerMaxHp : duel.opponentMaxHp;
        const activeFlux = isPlayerSide ? player.cores : Math.max(0, opponent?.rp ?? 0);

        const matchesArchetype = (card: ArenaCard) => {
          if (!playerInspectArchetype) return true;
          const native = getNativeRoleSlot(card);
          if (playerInspectArchetype === 'WARRIOR') return native === 'WARRIOR';
          if (playerInspectArchetype === 'WARDEN') return native === 'SENTINEL';
          return native === 'MAGE';
        };

        const visibleCards: Array<{ roleLabel: string; card: ArenaCard }> = isPlayerSide
          ? [
              ...ROLE_SLOTS.flatMap((slot) => {
                const c = duel.playerSlots[slot];
                if (!c || !matchesArchetype(c)) return [];
                const roleLabel =
                  slot === 'WARRIOR' ? 'Left Flank' : slot === 'SENTINEL' ? 'Right Flank' : 'Mage';
                return [{ roleLabel, card: c }];
              }),
              ...duel.playerHand
                .filter((c) => isCardAssignedToSlot(duel.playerSlots, c.id) === null && matchesArchetype(c))
                .map((c) => ({ roleLabel: 'Hand', card: c })),
            ]
          : ROLE_SLOTS.flatMap((slot) => {
              const locked = duel.opponentSlotsLocked[slot];
              const c = duel.opponentSlots[slot];
              if (!locked || !c || !matchesArchetype(c)) return [];
              const roleLabel =
                slot === 'WARRIOR' ? 'Left Flank' : slot === 'SENTINEL' ? 'Right Flank' : 'Mage';
              return [{ roleLabel, card: c }];
            });

        return (
          <div
            data-testid="arena-player-inspection-modal"
            className="absolute inset-0 z-[59] flex items-end justify-center"
            style={{ background: 'rgba(0, 0, 0, 0.72)' }}
            onClick={() => setPlayerInspectSide(null)}
          >
            <div
              className="arena-smoked-glass animate-sheet-up w-full max-w-[430px] max-h-[88dvh] overflow-y-auto scrollbar-none rounded-t-[28px] border-b-0 px-5 pt-2.5 pb-[max(18px,env(safe-area-inset-bottom))] flex flex-col gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-center">
                <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
              </div>
              {/* Top Switcher & Close */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-full p-0.5 bg-white/[0.06] border border-white/10">
                  <button
                    type="button"
                    data-testid="inspect-tab-player"
                    onClick={() => {
                      triggerHaptic('soft');
                      setPlayerInspectSide('PLAYER');
                    }}
                    className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors ${
                      isPlayerSide
                        ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/40'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    You
                  </button>
                  <button
                    type="button"
                    data-testid="inspect-tab-opponent"
                    onClick={() => {
                      triggerHaptic('soft');
                      setPlayerInspectSide('OPPONENT');
                    }}
                    className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors ${
                      !isPlayerSide
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    Opponent
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="arena-inspect-close-btn"
                  onClick={() => setPlayerInspectSide(null)}
                  aria-label="Close Player Inspection"
                  className="w-8 h-8 rounded-full bg-white/8 border border-white/10 flex items-center justify-center text-white/80 cursor-pointer"
                >
                  <CloseRuneIcon className="w-4 h-4" />
                </button>
              </div>

              {/* 3D Uiverse Duel ID Pass */}
              <DuelIdPassCard
                testId="arena-inspect-duel-pass"
                handle={activeHandle}
                rankLabel={activeRankLabel}
                hp={activeHp}
                maxHp={activeMaxHp}
                flux={activeFlux}
                activeArchetype={playerInspectArchetype}
                onArchetypeClick={(arch) => {
                  setPlayerInspectArchetype((cur) => (cur === arch ? null : arch));
                  setPlayerInspectDeckOpen(true);
                }}
                onInspect={() => {
                  setPlayerInspectDeckOpen((cur) => !cur);
                }}
                inspectLabel={playerInspectDeckOpen ? 'Hide Deck' : 'Inspect'}
                compactScale
              />

              {/* Archetype / Deck Inspection Readout */}
              {(playerInspectDeckOpen || playerInspectArchetype !== null) && (
                <div
                  data-testid="arena-inspect-deck-panel"
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-white/60">
                    <span>
                      {playerInspectArchetype ?? 'Active'} Formation
                    </span>
                    <span className="tabular-nums text-emerald-300">
                      {visibleCards.length} revealed
                    </span>
                  </div>
                  {visibleCards.length === 0 ? (
                    <p className="text-[11px] text-white/55 py-1">
                      {isPlayerSide
                        ? 'No matching cards in active hand or formation.'
                        : 'No revealed enemy cards in this archetype yet.'}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1 max-h-[132px] overflow-y-auto scrollbar-none">
                      {visibleCards.map(({ roleLabel, card }) => (
                        <button
                          key={`${roleLabel}-${card.id}`}
                          type="button"
                          onClick={() => {
                            if (isPlayerSide) {
                              const owned = player.deck.find((d) => d.id === card.id) ?? toShadowCard(card);
                              setPlayerInspectSide(null);
                              setInspectedCard(owned);
                            }
                          }}
                          className={`w-full rounded-xl px-2.5 py-1.5 bg-black/35 border border-white/8 flex items-center justify-between gap-2 text-left ${
                            isPlayerSide ? 'cursor-pointer hover:border-emerald-400/35' : 'cursor-default'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="block text-[11px] font-bold text-white truncate">
                              {card.name.split(',')[0]}
                            </span>
                            <span className="block text-[9px] font-semibold text-white/50">
                              {roleLabel} · {card.special}
                            </span>
                          </div>
                          <span className="shrink-0 text-[10px] font-extrabold text-amber-200 tabular-nums">
                            {card.atk}/{card.def}/{card.currentHp}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* SMOKED LIQUID GLASS SURRENDER BOTTOM-SHEET MODAL (ZERO BLUR) */}
      {surrenderModalOpen && (
        <div
          data-testid="surrender-modal"
          className="absolute inset-0 z-[65] flex items-end justify-center"
          style={{ background: 'rgba(0, 0, 0, 0.72)' }}
          onClick={() => setSurrenderModalOpen(false)}
        >
          <div
            className="arena-smoked-glass animate-sheet-up w-full max-w-[430px] rounded-t-[28px] border-b-0 px-5 pt-2.5 pb-[max(20px,env(safe-area-inset-bottom))] flex flex-col gap-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center">
              <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-1.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-rose-300">
                Active Duel
              </p>
              <h3 className="text-[22px] font-extrabold tracking-tight text-white leading-tight">
                Surrender Battle?
              </h3>
              <p className="text-[12.5px] text-white/65 leading-snug">
                {duel.isPractice || isPractice
                  ? 'Exit practice simulation and return to your Sanctuary.'
                  : 'Leaving mid-duel forfeits the match and awards victory to your opponent.'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-testid="surrender-stay-btn"
                onClick={() => {
                  triggerHaptic('soft');
                  setSurrenderModalOpen(false);
                }}
                className="w-full min-h-[48px] rounded-full bg-white text-[#0d0c0e] text-[13.5px] font-extrabold cursor-pointer active:scale-95 transition-transform"
              >
                Stay in Battle
              </button>
              <button
                type="button"
                data-testid="surrender-confirm-btn"
                onClick={() => {
                  triggerHaptic('medium');
                  setSurrenderModalOpen(false);
                  (onBase ?? onClose)();
                }}
                className="arena-smoked-glass w-full min-h-[46px] rounded-full border-rose-400/35 text-[13px] font-bold text-rose-200 cursor-pointer active:scale-95 transition-transform"
              >
                {duel.isPractice || isPractice ? 'Exit Practice' : 'Surrender'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRACTICE DAMAGE MATH BOTTOM-SHEET OVERLAY (ZERO BLUR) */}
      {(duel.isPractice || isPractice) && practiceMathOpen && (
        <div
          data-testid="practice-math-overlay"
          className="absolute inset-0 z-[58] flex items-end justify-center"
          style={{ background: 'rgba(0, 0, 0, 0.72)' }}
          onClick={() => setPracticeMathOpen(false)}
        >
          <div
            className="arena-smoked-glass animate-sheet-up relative overflow-hidden w-full max-w-[430px] rounded-t-[28px] border-b-0 px-5 pt-2.5 pb-[max(18px,env(safe-area-inset-bottom))] flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center">
              <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="text-[14px] font-extrabold text-white tracking-tight">
                Palace Damage Breakdown
              </span>
              <button
                type="button"
                onClick={() => setPracticeMathOpen(false)}
                className="rounded-full w-8 h-8 bg-white/8 border border-white/10 text-xs font-bold text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            {duel.lastClash ? (
              <div className="flex flex-col gap-1.5 text-[10.5px] text-white/80 max-h-[340px] overflow-y-auto scrollbar-none">
                {duel.lastClash.attacks && duel.lastClash.attacks.length > 0 ? (
                  duel.lastClash.attacks.map((atkItem: PalaceAttackBreakdown, idx: number) => (
                    <div key={idx} className="rounded-2xl bg-white/[0.04] border border-white/10 p-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className={`font-bold ${atkItem.attackerSide === 'PLAYER' ? 'text-amber-300' : 'text-sky-300'}`}>
                          {atkItem.attackerSide === 'PLAYER' ? 'You' : 'Opp'} · {atkItem.attackerPalaceSlot.replace('_', '-')} → {atkItem.targetPalaceSlot.replace('_', '-')}
                        </span>
                        <span className="font-extrabold text-rose-300 tabular-nums">
                          -{atkItem.totalAttackDamage} DMG
                        </span>
                      </div>
                      <p className="text-[9.5px] text-white/60 mt-0.5 tabular-nums">{atkItem.formulaLine}</p>
                      {(atkItem.overflowToMage > 0 || atkItem.overflowToPlayerHp > 0) && (
                        <p className="text-[9.5px] font-semibold text-rose-200 mt-0.5">
                          Overflow → Mage {atkItem.overflowToMage} · Player HP {atkItem.overflowToPlayerHp}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-2.5">
                    <p className="font-bold text-amber-300">Your Strike vs Opp Opening</p>
                    <p className="tabular-nums">
                      ATK {duel.lastClash.playerWarriorVsOppSentinel.finalAtk} vs ARM {duel.lastClash.playerWarriorVsOppSentinel.effectiveDef} → -{duel.lastClash.playerWarriorVsOppSentinel.damageToSentinel} DMG
                    </p>
                  </div>
                )}
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-2.5">
                  <p className="font-bold text-emerald-300">Mage Support &amp; Core</p>
                  <p>{duel.lastClash.mageBreakdown.summaryLine}</p>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-white/65">
                Place Warrior / Mage / Sentinel cards and tap Clash to inspect capped bonuses and Palace Breach math.
              </p>
            )}
            <button
              type="button"
              onClick={() => setPracticeMathOpen(false)}
              className="w-full min-h-[44px] rounded-full bg-white text-[#0d0c0e] text-[13px] font-extrabold cursor-pointer active:scale-95 transition-transform"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* SMOKED LIQUID GLASS TACTICAL FLEX BOTTOM-SHEET DRAWER (ZERO BLUR) */}
      {flexDrawerOpen && (
        <div
          data-testid="flex-reserve-tray"
          className="absolute inset-0 z-[60] touch-manipulation flex items-end justify-center"
          style={{ background: 'rgba(0, 0, 0, 0.72)' }}
          onClick={() => setFlexDrawerOpen(false)}
        >
          <div
            className="arena-smoked-glass animate-sheet-up relative overflow-hidden w-full max-w-[430px] rounded-t-[28px] border-b-0 px-5 pt-2.5 pb-[max(18px,env(safe-area-inset-bottom))] flex flex-col gap-3 touch-manipulation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center">
              <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-extrabold text-white tracking-tight">
                  Phase 2: Tactical Flex ({duel.playerReserve.length})
                </h3>
                <p className="text-[10.5px] text-white/60">
                  Swap with hand, Tribute for +1 HP, or Hold.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('soft');
                  setFlexDrawerOpen(false);
                }}
                aria-label="Close Tactical Flex"
                className="w-9 h-9 rounded-full bg-white/8 border border-white/10 flex items-center justify-center cursor-pointer touch-manipulation"
              >
                <CloseRuneIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {flexCards.length === 0 ? (
                <p className="text-[11px] font-semibold text-white/60 py-2">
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
                      className={`relative overflow-hidden flex-1 rounded-2xl p-2.5 border text-left cursor-pointer touch-manipulation ${
                        isFlexSelected
                          ? 'bg-amber-500/15 border-amber-400/60'
                          : 'bg-white/[0.04] border-white/10'
                      }`}
                    >
                      <span className="block text-[11px] font-bold text-white truncate">
                        {fc.name.split(',')[0]}
                      </span>
                      <span className="block text-[9.5px] font-semibold text-sky-300 tabular-nums mt-0.5">
                        A{fc.atk} · ARM {fc.def} · {fc.currentHp} HP
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {flexCards.length > 0 && duel.playerHand.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-white/55">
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
                        className={`shrink-0 rounded-full px-2.5 py-1 border text-[9px] font-bold cursor-pointer touch-manipulation ${
                          isTarget
                            ? 'bg-sky-500/20 border-sky-400/50 text-white'
                            : 'bg-white/6 border-white/10 text-white/60'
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
                className={`h-10 rounded-full bg-white/10 border border-white/15 text-[10px] font-extrabold text-white uppercase cursor-pointer touch-manipulation ${
                  !isPlanning || flexCards.length === 0 ? 'opacity-40' : ''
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
                className={`h-10 rounded-full text-[10px] font-extrabold text-[#04120c] uppercase cursor-pointer touch-manipulation ${
                  !isPlanning || flexCards.length === 0 ? 'opacity-40' : ''
                }`}
                style={{ background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' }}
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
                className={`h-10 rounded-full bg-white text-[#08090d] text-[10px] font-extrabold uppercase cursor-pointer touch-manipulation ${
                  !isPlanning ? 'opacity-40' : ''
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
              ? `${duel.playerName} Graveyard`
              : `${duel.opponentName} Graveyard`
          }
          entries={
            graveyardModalSide === 'PLAYER' ? duel.playerGraveyard : duel.opponentGraveyard
          }
          onClose={() => setGraveyardModalSide(null)}
        />
      )}

      {/* REDESIGNED LIQUID-IN-GLASS VICTORY / DEFEAT FULL-BLEED TAKEOVER (100dvh, ZERO BLUR, <=8 ANIMS) */}
      {duel.phase === 'DUEL_END' && (
        <DuelResultScreen
          duel={duel}
          postPlayer={postPlayer}
          bestCard={bestCard}
          isVictory={isVictory}
          isDraw={isDraw}
          isFinalTrial={isFinalTrial}
          coresEarned={coresEarned}
          rpSigned={rpSigned}
          winRatePct={winRatePct}
          summaryCards={summaryCards}
          bestCardRadialGlow={bestCardRadialGlow}
          sovereignsEchoEquipped={sovereignsEchoEquipped}
          onAriseExtract={() => setDuel((cur) => triggerAriseShatter(cur))}
          onShare={() => {
            onNotice(
              isVictory
                ? `Shared Victory vs ${duel.opponentName} (+${coresEarned} Cores · ${rpSigned} RP)!`
                : `Shared Coliseum match recap vs ${duel.opponentName}!`,
            );
          }}
          onRetry={handleRestart}
          onBase={() => {
            if (isVictory) {
              onNotice(`Victory claimed! +${coresEarned} Cores · ${rpSigned} RP`);
            }
            (onBase ?? onClose)();
          }}
          onClose={() => {
            if (isVictory) {
              onNotice(`Victory claimed! +${coresEarned} Cores · ${rpSigned} RP`);
            }
            onClose();
          }}
        />
      )}

      {/* ARISE SHATTER -> GREY DRAIN TORN-PAPER REVEAL */}
      {duel.phase === 'ARISE_SHATTER' && (
        <div className="absolute inset-0 z-50 bg-[#141117]/95 flex flex-col items-center justify-center gap-3 text-center">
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
                  disableTilt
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
                  disableTilt
                  size="clash"
                />
              }
            />
          )}
          <p className="text-xs font-black tracking-[0.22em] text-[#FFF6E9] uppercase">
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
              'radial-gradient(circle at 50% 42%, rgba(184, 169, 201, 0.2), rgba(20, 17, 23, 0.98) 72%)',
          }}
        >
          <span className="text-xs font-black tracking-[0.22em] text-[#FFD479] uppercase">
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
                (onBase ?? onClose)();
              }}
              className="apple-cta-sheen apple-btn-press relative overflow-hidden rounded-full px-5 h-11 min-h-[44px] bg-gradient-to-b from-[#3A2E47] to-[#231C2A] border border-[#FFD479]/80 text-xs font-black tracking-wider text-[#FFF6E9] uppercase cursor-pointer"
              style={{ boxShadow: '0 4px 0 #100C14' }}
            >
              <LiquidGlassOverlay tone="violet" compact showCaustic={false} roundedClass="rounded-full" />
              <span className="relative z-10">Equip Shadow</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const extracted = duel.extractedShadow!;
                onNotice(`Stored Shadow: ${extracted.name} in Arsenal`);
                (onBase ?? onClose)();
              }}
              className="apple-btn-press df-mini-well rounded-full px-5 h-11 min-h-[44px] border border-[#FFF6E9]/25 text-xs font-bold text-[#B8A9C9] uppercase cursor-pointer"
            >
              Store &amp; Exit
            </button>
          </div>
        </div>
      )}

      {/* DRAMATIC PURE-2D SKILL ACTIVATION FX OVERLAY */}
      <SkillActivationFxOverlay activation={activeSkillFx} />

      {/* HAND / BOARD CARD INSPECT BOTTOM-SHEET MODAL (ZERO BLUR) */}
      {inspectedCard && (
        <CardDetailModal
          card={inspectedCard}
          player={player}
          variant="bottom-sheet"
          onClose={() => setInspectedCard(null)}
        />
      )}
    </div>
  );
};
