import React, { useEffect, useRef, useState } from 'react';
import {
  BURN_RARITY_GAIN_PCT,
  INITIAL_PANTHEON_GODS,
  MAX_CARD_UPGRADE_LEVEL,
  MAX_DECK_SLOTS,
  PANTHEON_DIVINE_RANKS,
  SEASON_NEW_GODS_CAP,
  canBurnCardToUpgrade,
  formatLivingArtExpiry,
  getCardCurrentHp,
  getCardDisplayHp,
  getCardEffectText,
  getCardMaxHp,
  getCardRepairCost,
  getCardRole,
  getNextRankThreshold,
  getNormalizedDeckSlots,
  getRankOrderIndex,
  getRankTierInfo,
  getRevealRuleCost,
  getS_RankLeaderboard,
  getShadowSlotOccupied,
  getTelegramPhotoUrl,
  isLivingCardArtActive,
  isPlayerAscensionEligible,
  previewMultiCardBurnUpgrade,
  sanitizeTelegramPhotoUrl,
  type ActiveWindow,
  type LeaderboardEntry,
  type PlayerState,
  type RankTransitionNotice,
} from '../gameState';
import {
  burnServerCards,
  fetchServerSRankLeaderboard,
  repairServerCard,
  runServerAscensionAction,
  runServerScenarioAction,
  updateServerDeckSlot,
  updateServerSettings,
} from '../apiClient';
import {
  applyPerfModeAttributes,
  resolveIsLiteFx,
  saveStoredPerformanceMode,
  type PerformanceMode,
} from '../perfMode';
import {
  AuraRingEmblemIcon,
  BurnAshShatterSvg,
  CardArchetypeArt,
  CardMiniCrestSvg,
  CardRarityGem,
  CardShatterShardsSvg,
  CheckRuneIcon,
  CloseRuneIcon,
  CobaltDefCrystalIcon,
  CoreCoinIcon,
  CrimsonAtkCrystalIcon,
  CrimsonGateSigil,
  HeroRankCrestSvg,
  LockedRuneChainMedallion,
  LockedRunePadlockIcon,
  PlayerMascotPortraitSvg,
  QuestsBurningScrollEmblem,
  RankCrestShield,
  ShadowDeckEmblem,
  SpecialIcon,
  TrophySolidIcon,
} from '../icons';
import { ArenaColiseum } from './ArenaColiseum';
import { CardVectorIllustration } from './CardIllustrations';
import { MatchmakingScreen } from './MatchmakingScreen';
import { PackOpenerView } from './PackOpenerView';
import { PassiveSkillsView } from './PassiveSkillsView';
import { RARITY_THEME, ROLE_BODY_THEME, RpgCard } from './RpgCard';
import type { NoticeInput } from './StackedToastHost';
import { StoreView } from './StoreView';
import { SystemWindow } from './SystemWindow';
import { TornPaperRip } from './TornPaperRip';

/* ------------------------------------------------------------------ */
/* SCREEN 3: FULL-VIEWPORT DECK / SHADOW ARSENAL                      */
/* ------------------------------------------------------------------ */

const DeckScreenView: React.FC<{
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  onOpenArena: () => void;
  onClose: () => void;
  onNotice: (msg: NoticeInput) => void;
}> = ({ player, setPlayer, onOpenArena, onClose, onNotice }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [preferredSlot, setPreferredSlot] = useState<number | undefined>(undefined);
  const [pulsedSlot, setPulsedSlot] = useState<{ idx: number; tick: number } | null>(null);
  const [tearingCardId, setTearingCardId] = useState<string | null>(null);
  const [swapSlotCardId, setSwapSlotCardId] = useState<string | null>(null);
  const [burnerTargetId, setBurnerTargetId] = useState<string | null>(null);
  const [selectedFuelIds, setSelectedFuelIds] = useState<Set<string>>(() => new Set());
  const [burningFodderIds, setBurningFodderIds] = useState<string[]>([]);
  const [recentBurnAshFx, setRecentBurnAshFx] = useState<{ count: number; targetName: string } | null>(null);
  const [repairingCardId, setRepairingCardId] = useState<string | null>(null);
  const [pulsedUpgradeCardId, setPulsedUpgradeCardId] = useState<string | null>(null);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardItemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const scrollRafRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ cardId: string; ts: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const pointerOriginRef = useRef<{ pointerId: number; x: number; y: number; dragged: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const burnTimersRef = useRef<number[]>([]);

  const deck = player.deck;
  const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, deck.length - 1));
  const activeCard = deck[safeIndex];
  const slots = getNormalizedDeckSlots(player);
  const equippedCount = slots.filter((s) => s !== null).length;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (burnerTargetId && burningFodderIds.length === 0) {
          setBurnerTargetId(null);
          setSelectedFuelIds(new Set());
        } else if (swapSlotCardId) {
          setSwapSlotCardId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, burnerTargetId, burningFodderIds.length, swapSlotCardId]);

  useEffect(() => {
    if (activeIndex !== safeIndex) {
      setActiveIndex(safeIndex);
    }
  }, [activeIndex, safeIndex]);

  useEffect(() => {
    if (!burnerTargetId) return;
    const validDeckIds = new Set(deck.map((c) => c.id));
    if (!validDeckIds.has(burnerTargetId)) {
      setBurnerTargetId(null);
      setSelectedFuelIds(new Set());
      return;
    }
    setSelectedFuelIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        if (id !== burnerTargetId && validDeckIds.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [deck, burnerTargetId]);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
      burnTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const scrollToCardIndex = (idx: number) => {
    const clamped = Math.min(Math.max(0, idx), deck.length - 1);
    setActiveIndex(clamped);
    const track = trackRef.current;
    const el = cardItemRefs.current[clamped];
    if (track && el) {
      const targetLeft = el.offsetLeft - (track.clientWidth - el.clientWidth) / 2;
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  };

  const handleTrackScroll = () => {
    // Scroll/snap gestures must NEVER mutate deckSlots or trigger equip/unequip
    cancelLongPressBurner();
    lastTapRef.current = null;
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const track = trackRef.current;
      if (!track) return;
      const trackRect = track.getBoundingClientRect();
      const centerX = trackRect.left + trackRect.width / 2;
      let closestIdx = safeIndex;
      let closestDist = Number.POSITIVE_INFINITY;
      cardItemRefs.current.forEach((node, idx) => {
        if (!node) return;
        const rect = node.getBoundingClientRect();
        const nodeCenter = rect.left + rect.width / 2;
        const dist = Math.abs(nodeCenter - centerX);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }
      });
      if (closestIdx !== safeIndex) {
        setActiveIndex(closestIdx);
      }
    });
  };

  const handleEquipForCard = async (cardId: string, explicitSlotIdx?: number) => {
    const slotChoice = typeof explicitSlotIdx === 'number' ? explicitSlotIdx : preferredSlot;
    const isAlreadyInDeck = slots.includes(cardId);
    const allSlotsFull = slots.every((id) => id !== null);
    const targetCard = deck.find((c) => c.id === cardId);

    // If 5/5 slots are full and no explicit slot was chosen (non-Shadow), prompt "SWAP SLOT"
    if (
      !isAlreadyInDeck &&
      allSlotsFull &&
      typeof explicitSlotIdx !== 'number' &&
      !(targetCard?.rarity === 'SHADOW' && getShadowSlotOccupied(player, cardId))
    ) {
      setSwapSlotCardId(cardId);
      onNotice('Deck full (5/5). Choose a slot to swap.');
      return;
    }

    try {
      const res = await updateServerDeckSlot({
        action: 'toggle',
        cardId,
        preferredSlotIdx: slotChoice,
        currentPlayer: player,
      });
      setPlayer(res.player);
      if ((res.action === 'equipped' || res.action === 'replaced') && typeof res.slotIndex === 'number') {
        setPulsedSlot({ idx: res.slotIndex, tick: Date.now() });
      }
      setSwapSlotCardId(null);
      setPreferredSlot(undefined);
      if (res.message) onNotice(res.message);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to update deck slot.');
    }
  };

  const handleCardTapInteraction = (cardId: string, idx: number, source: 'carousel' | 'list') => {
    if (suppressClickRef.current || pointerOriginRef.current?.dragged) {
      suppressClickRef.current = false;
      pointerOriginRef.current = null;
      lastTapRef.current = null;
      return;
    }
    const now = Date.now();
    const prevTap = lastTapRef.current;
    if (prevTap && prevTap.cardId === cardId && now - prevTap.ts < 420) {
      lastTapRef.current = null;
      void handleEquipForCard(cardId);
      return;
    }
    lastTapRef.current = { cardId, ts: now };
    if (source === 'list' || idx !== safeIndex) {
      scrollToCardIndex(idx);
    }
  };

  const openBurnerForTarget = (cardId: string) => {
    const target = deck.find((c) => c.id === cardId);
    if (!target) return;
    if (target.rarity === 'SHADOW') {
      onNotice('Shadow cards are FROZEN -20% and cannot be upgraded.');
      return;
    }
    if ((target.upgradeLevel ?? 0) >= MAX_CARD_UPGRADE_LEVEL) {
      onNotice(`${target.name} is already at Max Upgrade (${MAX_CARD_UPGRADE_LEVEL}/5).`);
      return;
    }
    if (deck.length <= 1) {
      onNotice('Need at least 2 cards in Collection to burn one.');
      return;
    }
    setBurnerTargetId(target.id);
    setSelectedFuelIds(new Set());
  };

  const toggleBurnerFodder = (fodderId: string) => {
    if (!burnerTargetId || burningFodderIds.length > 0) return;
    const target = deck.find((c) => c.id === burnerTargetId);
    const fodder = deck.find((c) => c.id === fodderId);
    if (!target || !fodder || target.id === fodder.id) return;
    const maxAdditional = Math.max(
      1,
      Math.min(MAX_CARD_UPGRADE_LEVEL, target.maxUpgradeCap ?? MAX_CARD_UPGRADE_LEVEL) - (target.upgradeLevel ?? 0),
    );
    setSelectedFuelIds((prev) => {
      const next = new Set(prev);
      if (next.has(fodderId)) {
        next.delete(fodderId);
        return next;
      }
      if (next.size >= maxAdditional) {
        onNotice(`Can select up to ${maxAdditional} fuel card(s) for remaining rune slots.`);
        return prev;
      }
      if (deck.length - (next.size + 1) < 1) {
        onNotice('At least 1 card must remain in your collection.');
        return prev;
      }
      next.add(fodderId);
      return next;
    });
  };

  const cancelLongPressBurner = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleCardPointerDown = (cardId: string, e: React.PointerEvent) => {
    suppressClickRef.current = false;
    pointerOriginRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      dragged: false,
    };
    startLongPressBurner(cardId);
  };

  const handleCardPointerMove = (e: React.PointerEvent) => {
    const orig = pointerOriginRef.current;
    if (!orig || orig.pointerId !== e.pointerId) return;
    if (Math.abs(e.clientX - orig.x) > 6 || Math.abs(e.clientY - orig.y) > 6) {
      orig.dragged = true;
      suppressClickRef.current = true;
      lastTapRef.current = null;
      cancelLongPressBurner();
    }
  };

  const handleCardPointerEnd = () => {
    cancelLongPressBurner();
    if (pointerOriginRef.current?.dragged) {
      suppressClickRef.current = true;
      lastTapRef.current = null;
    }
    pointerOriginRef.current = null;
  };

  const startLongPressBurner = (cardId: string) => {
    cancelLongPressBurner();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      if (pointerOriginRef.current?.dragged || suppressClickRef.current) return;
      openBurnerForTarget(cardId);
    }, 520);
  };

  const handleConfirmBurn = async () => {
    if (!burnerTargetId || selectedFuelIds.size === 0 || burningFodderIds.length > 0) return;
    const targetCard = deck.find((c) => c.id === burnerTargetId);
    if (!targetCard) return;
    const validIds = Array.from(selectedFuelIds).filter(
      (id) => id !== targetCard.id && deck.some((c) => c.id === id),
    );
    if (validIds.length === 0) {
      onNotice('Select at least 1 valid fuel card.');
      return;
    }
    const preview = previewMultiCardBurnUpgrade(player, targetCard.id, validIds);
    if (!preview.allowed) {
      onNotice(preview.reason ?? 'Cannot burn selected cards.');
      return;
    }

    setBurningFodderIds(validIds);
    try {
      const outcome = await burnServerCards(targetCard.id, validIds, player);
      // Authoritatively replace full player state (deck + deckSlots) from server response
      setPlayer(outcome.player);
      setBurningFodderIds([]);
      setSelectedFuelIds(new Set());
      setPulsedUpgradeCardId(targetCard.id);
      setRecentBurnAshFx({ count: outcome.burnedCards.length, targetName: targetCard.name });
      const parts = [
        outcome.gainAtk > 0 ? `+${outcome.gainAtk} ATK` : null,
        outcome.gainDef > 0 ? `+${outcome.gainDef} DEF` : null,
        outcome.gainHp > 0 ? `+${outcome.gainHp} HP` : null,
      ].filter(Boolean);
      onNotice({
        title: `Burned ${outcome.burnedCards.length} Fuel Card${outcome.burnedCards.length === 1 ? '' : 's'}`,
        subtitle: `${targetCard.name} upgraded (${parts.join(' ')})`,
        kind: 'shield',
      });

      const clearPulseTimer = window.setTimeout(() => {
        setPulsedUpgradeCardId((cur) => (cur === targetCard.id ? null : cur));
        setRecentBurnAshFx(null);
      }, 620);
      burnTimersRef.current.push(clearPulseTimer);
    } catch (err) {
      setBurningFodderIds([]);
      onNotice(err instanceof Error ? err.message : 'Burn failed.');
    }
  };

  if (!activeCard) {
    return null;
  }

  const equippedSlotIdx = slots.indexOf(activeCard.id);
  const isEquipped = equippedSlotIdx >= 0;
  const allSlotsFull = slots.every((id) => id !== null);
  const isShadowReplace = !isEquipped && activeCard.rarity === 'SHADOW' && getShadowSlotOccupied(player, activeCard.id);
  const nextCardAfterTear = deck[(safeIndex + 1) % deck.length];
  const isTearingActive = Boolean(tearingCardId === activeCard.id && deck.length > 1 && nextCardAfterTear);
  const activeTheme = RARITY_THEME[activeCard.rarity];
  const activeRole = getCardRole(activeCard.special);
  const pedestalCausticA =
    activeCard.rarity === 'SHADOW'
      ? 'radial-gradient(circle, rgba(244, 244, 245, 0.95) 0%, transparent 72%)'
      : activeRole === 'STRIKE'
        ? 'radial-gradient(circle, rgba(245, 158, 11, 0.95) 0%, transparent 72%)'
        : activeRole === 'GUARD'
          ? 'radial-gradient(circle, rgba(52, 211, 153, 0.95) 0%, transparent 72%)'
          : 'radial-gradient(circle, rgba(192, 132, 252, 0.95) 0%, transparent 72%)';
  const pedestalCausticB =
    activeCard.rarity === 'SHADOW'
      ? 'radial-gradient(circle, rgba(161, 161, 170, 0.85) 0%, transparent 72%)'
      : activeRole === 'STRIKE'
        ? 'radial-gradient(circle, rgba(239, 68, 68, 0.85) 0%, transparent 72%)'
        : activeRole === 'GUARD'
          ? 'radial-gradient(circle, rgba(56, 189, 248, 0.9) 0%, transparent 72%)'
          : 'radial-gradient(circle, rgba(245, 158, 11, 0.85) 0%, transparent 72%)';
  const burnerTargetCard = burnerTargetId ? deck.find((c) => c.id === burnerTargetId) ?? null : null;
  const burnerSelectedIdsArray = burnerTargetCard
    ? Array.from(selectedFuelIds).filter((id) => id !== burnerTargetCard.id && deck.some((c) => c.id === id))
    : [];
  const burnerSelectedCards = burnerTargetCard
    ? deck.filter((c) => c.id !== burnerTargetCard.id && selectedFuelIds.has(c.id))
    : [];
  const burnerPreview =
    burnerTargetCard && burnerSelectedIdsArray.length > 0
      ? previewMultiCardBurnUpgrade(player, burnerTargetCard.id, burnerSelectedIdsArray)
      : null;

  const activeCurrentHp = getCardCurrentHp(activeCard);
  const activeMaxHp = getCardMaxHp(activeCard);
  const activeIsDamaged = activeCurrentHp < activeMaxHp;
  const activeRepairCost = activeIsDamaged ? getCardRepairCost(activeCard) : 0;

  const handleRepairActiveCard = async () => {
    if (!activeIsDamaged || repairingCardId) return;
    if (player.cores < activeRepairCost) {
      onNotice(`Need ${activeRepairCost} Cores to repair ${activeCard.name}.`);
      return;
    }
    setRepairingCardId(activeCard.id);
    try {
      const res = await repairServerCard(activeCard.id, player);
      setPlayer(res.player);
      onNotice(`Repaired ${activeCard.name} to full HP · -${res.cost} Cores`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to repair card.');
    } finally {
      setRepairingCardId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Deck & Shadow Arsenal"
      data-testid="deck-screen"
      className="realm-collectors-vault rpg-contain absolute inset-0 bottom-[58px] z-40 flex flex-col overflow-hidden animate-window-enter select-none"
    >
      {/* 1) TOP BAR: Close | Rank Badge | Invite */}
      <header className="shrink-0 px-3.5 pt-2.5 pb-1.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-8 px-3.5 rounded-full bg-white/10 border border-white/18 text-xs font-bold text-white cursor-pointer active:scale-95"
        >
          Close
        </button>

        <div className="h-8 px-3.5 rounded-full bg-[#24134D] border border-[#C084FC]/45 flex items-center gap-1.5">
          <span className="w-2 h-2 rotate-45 bg-[#FDE68A]" aria-hidden="true" />
          <span className="text-xs font-black text-white tabular-nums">
            {getRankTierInfo(player.rank).shortLabel} · {player.rp} RP
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNotice('Invite link copied for @SungJin!')}
          className="h-8 px-3.5 rounded-full bg-white/10 border border-white/18 text-xs font-bold text-white cursor-pointer active:scale-95"
        >
          Invite
        </button>
      </header>

      {/* Scrollable Body for Current Deck + Carousel + Vibrant Collection List */}
      <div
        data-scrollable="true"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3.5 pb-3 flex flex-col gap-2.5"
      >
        {/* 2) CURRENT DECK PANEL (5 horizontal 2D liquid-glass slot sockets + Let's Clash CTA) */}
        <section
          aria-label="Current Deck"
          className="vault-deck-tray shrink-0 rounded-2xl p-2.5 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-white tracking-tight">Current Deck</h2>
              <span className="text-[11px] font-extrabold text-[#34D399] tabular-nums">
                {equippedCount}/{MAX_DECK_SLOTS}
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenArena}
              className="h-8 px-3.5 rounded-full border-t border-white/55 border-b-2 border-[#064E3B] text-[11px] font-black text-[#022C22] uppercase tracking-wide cursor-pointer active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), 0 3px 0 rgba(2,12,8,0.85)',
              }}
            >
              LET&apos;S CLASH
            </button>
          </div>

          <div
            role="list"
            aria-label="5 Deck Slot Sockets"
            className="grid grid-cols-5 gap-1.5"
          >
            {slots.map((cardId, slotIdx) => {
              const slottedCard = cardId ? deck.find((c) => c.id === cardId) : undefined;
              const slotTheme = slottedCard ? RARITY_THEME[slottedCard.rarity] : null;
              const slotRole = slottedCard ? ROLE_BODY_THEME[getCardRole(slottedCard.special)] : null;
              const isActiveCardInSlot = slottedCard?.id === activeCard.id;
              const isPreferredTarget = preferredSlot === slotIdx && !slottedCard;
              const isPulsing = pulsedSlot?.idx === slotIdx;

              return (
                <button
                  key={slotIdx}
                  type="button"
                  role="listitem"
                  aria-label={
                    slottedCard
                      ? `Slot ${slotIdx + 1}: ${slottedCard.name}`
                      : `Slot ${slotIdx + 1}: Empty`
                  }
                  onClick={() => {
                    if (slottedCard) {
                      const cardIdx = deck.findIndex((c) => c.id === slottedCard.id);
                      if (cardIdx >= 0) scrollToCardIndex(cardIdx);
                    } else {
                      setPreferredSlot(slotIdx);
                      onNotice(`Targeted empty Slot ${slotIdx + 1}`);
                    }
                  }}
                  className="relative h-[62px] rounded-xl flex flex-col items-center justify-between py-1.5 px-1 cursor-pointer transition-transform active:scale-95 overflow-hidden"
                  style={{
                    background: slottedCard
                      ? slottedCard.rarity === 'SHADOW'
                        ? 'linear-gradient(155deg, rgba(39,39,42,0.94) 0%, rgba(9,9,11,0.98) 100%)'
                        : slotRole?.gradient
                      : 'linear-gradient(160deg, rgba(16, 10, 32, 0.88) 0%, rgba(6, 3, 14, 0.96) 100%)',
                    borderTop: isActiveCardInSlot
                      ? '1.5px solid #FFFFFF'
                      : isPreferredTarget
                        ? '1.5px solid #67E8F9'
                        : slottedCard
                          ? `1px solid ${slotTheme?.metalTop ?? '#FDE68A'}`
                          : '1px solid rgba(254, 243, 199, 0.2)',
                    borderLeft: isActiveCardInSlot
                      ? '1.5px solid #FFFFFF'
                      : isPreferredTarget
                        ? '1.5px solid #67E8F9'
                        : slottedCard
                          ? `1px solid ${slotTheme?.accentHex ?? '#A78BFA'}`
                          : '1px solid rgba(167, 139, 250, 0.16)',
                    borderRight: '1px solid rgba(4, 2, 12, 0.8)',
                    borderBottom: '1.5px solid rgba(4, 2, 12, 0.92)',
                    boxShadow: slottedCard
                      ? isActiveCardInSlot
                        ? `inset 0 1px 0 rgba(255,255,255,0.45), 0 3px 0 rgba(4, 2, 12, 0.85)`
                        : `inset 0 1px 0 rgba(255,255,255,0.28), 0 3px 0 rgba(4, 2, 12, 0.78)`
                      : 'inset 2px 2px 0 rgba(3, 1, 10, 0.9), inset -1px -1px 0 rgba(255, 255, 255, 0.08)',
                  }}
                >
                  {/* Curved top meniscus glint inside socket */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 right-0 h-[14px]"
                    style={{
                      background: 'linear-gradient(172deg, rgba(255,255,255,0.16) 0%, transparent 100%)',
                    }}
                  />

                  {isPulsing && (
                    <span
                      key={pulsedSlot?.tick}
                      aria-hidden="true"
                      className="animate-slot-flash pointer-events-none absolute inset-0 rounded-xl border-2 border-[#FFFFFF] bg-[#67E8F9]/35"
                    />
                  )}

                  {slottedCard ? (
                    <>
                      <div className="relative z-10 w-full flex items-center justify-between px-0.5 leading-none">
                        <span className="text-[7px] font-black uppercase text-white/80">
                          {slottedCard.rarity === 'SHADOW' ? 'SHD' : `S${slotIdx + 1}`}
                        </span>
                        <span className="text-[9.5px] font-black text-white tabular-nums">
                          {slottedCard.atk}
                        </span>
                      </div>
                      <CardMiniCrestSvg
                        name={slottedCard.artSourceName ?? slottedCard.name}
                        special={slottedCard.special}
                        rarity={slottedCard.rarity}
                        className="relative z-10 w-[20px] h-[20px] shrink-0"
                      />
                      <span className="relative z-10 text-[7.5px] font-extrabold text-white/95 truncate max-w-full leading-none">
                        {slottedCard.name.split(' ')[0]}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="mt-1 text-base font-black text-white/45 leading-none">+</span>
                      <span className="text-[7px] font-bold text-white/45 uppercase leading-none">
                        S{slotIdx + 1}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3) FLOATING HORIZONTAL SWIPEABLE CARD CAROUSEL + 2D LIQUID-GLASS PEDESTAL */}
        <div className="relative shrink-0 h-[340px] flex flex-col items-center justify-center overflow-hidden">
          {/* Sculpted 2D Liquid-Glass Pedestal Tray + Solid Cast Shadow underneath Center Card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 flex flex-col items-center justify-end"
          >
            <div
              className="df-liquid-pedestal relative w-[256px] h-[30px]"
              style={{
                boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.22), 0 4px 0 rgba(2,1,8,0.92)',
              }}
            >
              <span
                className="df-caustic-blob-a block absolute -top-3 left-5 w-28 h-10"
                style={{ background: pedestalCausticA }}
              />
              <span
                className="df-caustic-blob-b block absolute -bottom-3 right-5 w-28 h-10"
                style={{ background: pedestalCausticB }}
              />
            </div>
            <svg viewBox="0 0 260 16" preserveAspectRatio="none" fill="none" className="w-[248px] h-[12px] -mt-0.5">
              <ellipse cx="130" cy="8" rx="116" ry="6" fill="#020107" fillOpacity="0.95" />
              <ellipse cx="130" cy="7.5" rx="82" ry="3.2" fill="#0B0518" fillOpacity="0.88" />
            </svg>
          </div>

          <div
            ref={trackRef}
            data-scrollable="true"
            onScroll={handleTrackScroll}
            aria-label="Card Arsenal Carousel"
            className="relative z-10 w-full h-full flex items-center overflow-x-auto overflow-y-hidden snap-x snap-mandatory scrollbar-none touch-pan-x pt-1 pb-7"
          >
            <div aria-hidden="true" className="shrink-0 w-[calc(50%-98px)]" />

            {deck.map((card, idx) => {
              const offset = idx - safeIndex;
              const isCenter = offset === 0;
              const cardEquipped = slots.includes(card.id);

              const transformStr = isCenter
                ? 'scale(1.08) translate3d(0, -10px, 0) rotate(0deg)'
                : offset < 0
                  ? 'scale(0.84) translate3d(10px, 6px, 0) rotate(-7deg)'
                  : 'scale(0.84) translate3d(-10px, 6px, 0) rotate(7deg)';

              const opacityClass = isCenter ? 'opacity-100 z-20' : Math.abs(offset) === 1 ? 'opacity-72 z-10' : 'opacity-45 z-0';

              return (
                <div
                  key={card.id}
                  ref={(el) => {
                    cardItemRefs.current[idx] = el;
                  }}
                  data-testid={`carousel-card-${card.id}`}
                  data-active={isCenter ? 'true' : 'false'}
                  onClick={() => handleCardTapInteraction(card.id, idx, 'carousel')}
                  onPointerDown={(e) => handleCardPointerDown(card.id, e)}
                  onPointerMove={handleCardPointerMove}
                  onPointerUp={handleCardPointerEnd}
                  onPointerLeave={handleCardPointerEnd}
                  onPointerCancel={handleCardPointerEnd}
                  className={`relative shrink-0 w-[196px] mx-1.5 snap-center flex items-center justify-center transition-[transform,opacity] duration-200 ease-out cursor-pointer ${opacityClass}`}
                  style={{ transform: transformStr }}
                >
                  {isCenter && isTearingActive && nextCardAfterTear ? (
                    <TornPaperRip
                      direction="left-to-right"
                      tone="cream"
                      roughness={72}
                      durationMs={820}
                      onComplete={async () => {
                        try {
                          const res = await updateServerDeckSlot({
                            action: 'sacrifice',
                            cardId: card.id,
                            currentPlayer: player,
                          });
                          setTearingCardId(null);
                          setPlayer(res.player);
                          onNotice(
                            `Sacrificed ${res.sacrificedName ?? card.name} · +${res.coresGained ?? 25} Cores`,
                          );
                        } catch (err) {
                          setTearingCardId(null);
                          onNotice(err instanceof Error ? err.message : 'Cannot sacrifice card.');
                        }
                      }}
                      fromSlot={
                        <RpgCard
                          cardId={card.id}
                          name={card.name}
                          rarity={card.rarity}
                          atk={card.atk}
                          def={card.def}
                          hp={getCardCurrentHp(card)}
                          maxHp={getCardMaxHp(card)}
                          special={card.special}
                          penaltyTag={card.penaltyTag}
                          mythicPenalty={card.mythicPenalty}
                          upgradeLevel={card.upgradeLevel}
                          starTier={card.starTier}
                          artSourceName={card.artSourceName}
                          artMotifKey={card.artMotifKey}
                          size="carousel"
                        />
                      }
                      toSlot={
                        <RpgCard
                          cardId={nextCardAfterTear.id}
                          name={nextCardAfterTear.name}
                          rarity={nextCardAfterTear.rarity}
                          atk={nextCardAfterTear.atk}
                          def={nextCardAfterTear.def}
                          hp={getCardCurrentHp(nextCardAfterTear)}
                          maxHp={getCardMaxHp(nextCardAfterTear)}
                          special={nextCardAfterTear.special}
                          penaltyTag={nextCardAfterTear.penaltyTag}
                          mythicPenalty={nextCardAfterTear.mythicPenalty}
                          upgradeLevel={nextCardAfterTear.upgradeLevel}
                          starTier={nextCardAfterTear.starTier}
                          artSourceName={nextCardAfterTear.artSourceName}
                          artMotifKey={nextCardAfterTear.artMotifKey}
                          size="carousel"
                        />
                      }
                    />
                  ) : (
                    <div className={`relative ${pulsedUpgradeCardId === card.id ? 'animate-upgrade-pulse' : ''}`}>
                      <RpgCard
                        cardId={card.id}
                        name={card.name}
                        rarity={card.rarity}
                        atk={card.atk}
                        def={card.def}
                        hp={getCardCurrentHp(card)}
                        maxHp={getCardMaxHp(card)}
                        special={card.special}
                        penaltyTag={card.penaltyTag}
                        mythicPenalty={card.mythicPenalty}
                        upgradeLevel={card.upgradeLevel}
                        starTier={card.starTier}
                        artSourceName={card.artSourceName}
                        artMotifKey={card.artMotifKey}
                        serialNumber={card.serialNumber}
                        existingCount={card.existingCount}
                        maxSupply={card.maxSupply}
                        selected={isCenter}
                        suppressHalo={!isCenter}
                        livingCardArt={isCenter && Boolean(player.livingCardArt)}
                        animationsPaused={!isCenter}
                        showLivingBadge={isCenter && !player.livingCardArt}
                        size="carousel"
                      />
                      {cardEquipped && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-30 w-4 h-4 rotate-45 bg-[#120A2A] border border-[#67E8F9] flex items-center justify-center"
                        >
                          <span className="w-1.5 h-1.5 bg-[#67E8F9]" />
                        </span>
                      )}
                      {!isCenter && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-[14px] z-30"
                          style={{
                            background:
                              'linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, rgba(11, 5, 26, 0.44) 55%, rgba(6, 3, 16, 0.56) 100%)',
                          }}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <div aria-hidden="true" className="shrink-0 w-[calc(50%-98px)]" />
          </div>
        </div>

        {/* 4) ACTIVE CARD EQUIP / SWAP + BURN TO UPGRADE + SACRIFICE + HOLO FOILS */}
        <div className="shrink-0 flex flex-col gap-1.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <CardRarityGem rarity={activeCard.rarity} className="w-3.5 h-3.5 shrink-0" />
              <span className="text-xs font-black text-white truncate">{activeCard.name}</span>
            </div>
            <span className="text-[10px] font-extrabold uppercase shrink-0" style={{ color: activeTheme.metalTop }}>
              {activeCard.rarity} · {activeCard.special}
            </span>
          </div>

          <button
            type="button"
            data-testid="carousel-equip-toggle"
            onClick={() => handleEquipForCard(activeCard.id)}
            className="df-liquid-row w-full h-11 rounded-2xl px-4 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform"
            style={
              isEquipped
                ? {
                    background:
                      'linear-gradient(135deg, rgba(13, 148, 136, 0.55) 0%, rgba(217, 119, 6, 0.34) 58%, rgba(16, 10, 34, 0.96) 100%)',
                    borderTop: '1.5px solid #99F6E4',
                    borderLeft: '1px solid #FDE68A',
                    borderRight: '1px solid rgba(253, 230, 138, 0.55)',
                    borderBottom: '1.5px solid rgba(20, 184, 166, 0.65)',
                  }
                : isShadowReplace || allSlotsFull
                  ? {
                      background:
                        'linear-gradient(135deg, rgba(124, 58, 237, 0.52) 0%, rgba(217, 119, 6, 0.36) 62%, rgba(14, 8, 30, 0.96) 100%)',
                      borderTop: '1.5px solid #FDE68A',
                      borderLeft: '1px solid #E9D5FF',
                      borderRight: '1px solid rgba(168, 85, 247, 0.58)',
                      borderBottom: '1.5px solid rgba(103, 232, 249, 0.45)',
                    }
                  : {
                      background:
                        'linear-gradient(135deg, rgba(109, 40, 217, 0.85) 0%, rgba(59, 19, 112, 0.94) 56%, rgba(12, 6, 28, 0.98) 100%)',
                      borderTop: '1.5px solid #EDE9FE',
                      borderLeft: '1px solid #DDD6FE',
                      borderRight: '1px solid rgba(139, 92, 246, 0.62)',
                      borderBottom: '1.5px solid rgba(103, 232, 249, 0.44)',
                    }
            }
          >
            {isEquipped && <CheckRuneIcon className="w-4.5 h-4.5 text-[#FDE68A]" />}
            <span className="text-xs font-black tracking-[0.16em] uppercase text-white">
              {isEquipped
                ? 'UNEQUIP'
                : isShadowReplace
                  ? 'REPLACE SLOT'
                  : allSlotsFull
                    ? 'SWAP SLOT'
                    : 'EQUIP CARD'}
            </span>
            <span className="text-[10px] font-bold text-white/85">
              {isEquipped
                ? `· Equipped S${equippedSlotIdx + 1}`
                : typeof preferredSlot === 'number'
                  ? `· Target S${preferredSlot + 1}`
                  : ''}
            </span>
          </button>

          <button
            type="button"
            data-testid="burn-upgrade-btn"
            disabled={
              activeCard.rarity === 'SHADOW' ||
              (activeCard.upgradeLevel ?? 0) >= MAX_CARD_UPGRADE_LEVEL ||
              deck.length <= 1
            }
            onClick={() => openBurnerForTarget(activeCard.id)}
            className="df-liquid-row w-full h-9 rounded-xl px-3 flex items-center justify-between text-[10.5px] font-black tracking-[0.14em] text-[#FDE68A] uppercase cursor-pointer disabled:opacity-45 active:scale-[0.98]"
            style={{
              background:
                'linear-gradient(145deg, rgba(36, 11, 75, 0.92) 0%, rgba(76, 29, 149, 0.85) 54%, rgba(16, 6, 36, 0.96) 100%)',
              borderTop: '1px solid rgba(254, 243, 199, 0.52)',
              borderLeft: '1px solid rgba(253, 230, 138, 0.36)',
              borderRight: '1px solid rgba(139, 92, 246, 0.55)',
              borderBottom: '1.5px solid rgba(103, 232, 249, 0.42)',
            }}
          >
            <span>
              {activeCard.rarity === 'SHADOW'
                ? 'FROZEN -20% (NO UPGRADE)'
                : (activeCard.upgradeLevel ?? 0) >= MAX_CARD_UPGRADE_LEVEL
                  ? 'MAX UPGRADE REACHED'
                  : 'BURN TO UPGRADE'}
            </span>
            <span className="text-[9.5px] font-extrabold text-[#E9D5FF] tabular-nums">
              {activeCard.rarity === 'SHADOW'
                ? 'LOCKED'
                : `RUNES ${activeCard.upgradeLevel ?? 0}/${MAX_CARD_UPGRADE_LEVEL}`}
            </span>
          </button>

          {activeIsDamaged && (
            <button
              type="button"
              data-testid="repair-card-btn"
              disabled={repairingCardId === activeCard.id || player.cores < activeRepairCost}
              onClick={handleRepairActiveCard}
              className="w-full h-9 rounded-xl px-3 flex items-center justify-between text-[10.5px] font-black tracking-[0.12em] text-[#ECFDF5] uppercase cursor-pointer disabled:opacity-45 active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, #065F46 0%, #059669 52%, #0891B2 100%)',
                borderTop: '1px solid #A7F3D0',
                borderLeft: '1px solid #6EE7B7',
                borderRight: '1px solid #0E7490',
                borderBottom: '2px solid #022C22',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.3), 0 3px 0 rgba(2,10,8,0.85)',
              }}
            >
              <span>
                {repairingCardId === activeCard.id
                  ? 'REPAIRING...'
                  : `REPAIR CARD (${activeCurrentHp}/${activeMaxHp} HP)`}
              </span>
              <span className="inline-flex items-center gap-1 text-[9.5px] font-black text-[#FDE68A] tabular-nums">
                <CoreCoinIcon className="w-3.5 h-3.5" />
                {activeRepairCost} CORES
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={deck.length <= 1 || Boolean(tearingCardId)}
            onClick={() => setTearingCardId(activeCard.id)}
            className="w-full rounded-xl rpg-reliquary-tablet h-9 px-2.5 flex items-center justify-center gap-1.5 text-[10px] font-black text-[#FECACA] cursor-pointer disabled:opacity-40 active:scale-[0.98]"
          >
            <CoreCoinIcon className="w-[18px] h-[18px] shrink-0" />
            <span className="truncate">
              {isTearingActive
                ? 'TEARING...'
                : `SACRIFICE +${activeCard.rarity === 'SHADOW' ? 35 : 25}`}
            </span>
          </button>
        </div>

        {/* 5) LIQUID-GLASS CARD COLLECTION ROWS (Class-Tinted Glass Bars + Mini Crest + Upgrade Pips + Stats) */}
        <section aria-label="Card Collection" className="shrink-0 flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-xs font-black tracking-wide text-[#E9D5FF] uppercase">
              Card Collection
            </h3>
            <span className="text-[10px] font-bold text-[#67E8F9]">
              2x Tap Equip · Hold to Burn
            </span>
          </div>

          <div className="flex flex-col pt-1 pb-2">
            {deck.map((card, idx) => {
              const role = getCardRole(card.special);
              const roleTheme = ROLE_BODY_THEME[role];
              const isShadow = card.rarity === 'SHADOW';
              const inDeck = slots.includes(card.id);
              const hpVal = getCardCurrentHp(card);
              const maxHpVal = getCardMaxHp(card);
              const isDamagedRow = hpVal < maxHpVal;
              const upgLv = Math.max(0, Math.min(5, card.upgradeLevel ?? 0));

              const rowGlassBg = isShadow
                ? 'linear-gradient(155deg, #27272A 0%, #09090B 100%)'
                : card.rarity === 'LEGENDARY'
                  ? 'linear-gradient(155deg, #F59E0B 0%, #EA580C 100%)'
                  : card.rarity === 'MYTHIC' || card.rarity === 'EPIC'
                    ? 'linear-gradient(155deg, #9333EA 0%, #581C87 60%, #3B0764 100%)'
                    : role === 'STRIKE'
                      ? 'linear-gradient(155deg, #DC2626 0%, #7F1D1D 100%)'
                      : role === 'GUARD'
                        ? 'linear-gradient(155deg, #0284C7 0%, #1E40AF 100%)'
                        : 'linear-gradient(155deg, #059669 0%, #064E3B 100%)';

              const isLegRow = card.rarity === 'LEGENDARY';

              const rowSlotIdx = slots.indexOf(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  data-testid={`collection-card-${card.id}`}
                  data-equipped={inDeck ? 'true' : 'false'}
                  onClick={() => handleCardTapInteraction(card.id, idx, 'list')}
                  onPointerDown={(e) => handleCardPointerDown(card.id, e)}
                  onPointerMove={handleCardPointerMove}
                  onPointerUp={handleCardPointerEnd}
                  onPointerLeave={handleCardPointerEnd}
                  onPointerCancel={handleCardPointerEnd}
                  className={`wallet-stack-card relative w-full rounded-[16px] p-2.5 pb-4 flex items-center justify-between gap-2 text-left cursor-pointer active:scale-[0.99] transition-transform ${
                    idx > 0 ? '-mt-2.5' : ''
                  } ${inDeck ? 'ring-1.5 ring-[#34D399]' : ''}`}
                  style={{
                    zIndex: idx + 1,
                    background: rowGlassBg,
                    borderBottom: `2.5px solid ${inDeck ? '#10B981' : isShadow ? '#09090B' : 'rgba(0,0,0,0.75)'}`,
                  }}
                >
                  <div className="min-w-0 flex-1 flex items-center gap-2">
                    <CardMiniCrestSvg
                      name={card.artSourceName ?? card.name}
                      special={card.special}
                      rarity={card.rarity}
                      className="w-7 h-7 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[13px] font-black truncate ${isLegRow ? 'text-[#18181B]' : 'text-white'}`}>
                          {card.name}
                        </span>
                        {card.penaltyTag && (
                          <span className="rounded-md px-1.5 py-[1px] bg-[#991B1B] border border-[#FECACA]/70 text-[7.5px] font-black text-white whitespace-nowrap">
                            {card.penaltyTag}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className="rounded px-1 py-[0.5px] text-[7.5px] font-black uppercase tracking-wider shrink-0"
                          style={{
                            backgroundColor: isShadow ? '#FF2A5F' : isLegRow ? '#18181B' : roleTheme.badgeBg,
                            color: isShadow ? '#FFFFFF' : isLegRow ? '#FDE68A' : roleTheme.badgeText,
                          }}
                        >
                          {isShadow ? 'SHADOW' : roleTheme.subtitle}
                        </span>
                        {!isShadow && (
                          <span
                            aria-label={`Upgrade level ${upgLv} of 5`}
                            className="flex items-center gap-[2.5px] shrink-0"
                          >
                            {[0, 1, 2, 3, 4].map((pipIdx) => (
                              <span
                                key={pipIdx}
                                className={`block rotate-45 w-[4px] h-[4px] ${
                                  pipIdx < upgLv
                                    ? 'bg-[#67E8F9] border border-[#FFFFFF]'
                                    : 'bg-[#090D16] border border-[#475569]/80'
                                }`}
                              />
                            ))}
                          </span>
                        )}
                        <p className={`text-[10px] font-bold truncate ${isLegRow ? 'text-[#18181B]/80' : 'text-white/85'}`}>
                          {getCardEffectText(card.special, card.rarity, card.mythicPenalty)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Bold DEF | ATK | HP + Equipped Status */}
                  <div className="shrink-0 flex items-center gap-2">
                    <div className="flex items-center gap-1.5 text-center tabular-nums">
                      <div>
                        <span className={`block text-[13px] font-black leading-none ${isLegRow ? 'text-[#18181B]' : 'text-white'}`}>{card.def}</span>
                        <span className={`text-[6.5px] font-bold uppercase ${isLegRow ? 'text-[#18181B]/75' : 'text-white/75'}`}>DEF</span>
                      </div>
                      <div>
                        <span className={`block text-[13px] font-black leading-none ${isLegRow ? 'text-[#18181B]' : 'text-white'}`}>{card.atk}</span>
                        <span className={`text-[6.5px] font-bold uppercase ${isLegRow ? 'text-[#18181B]/75' : 'text-white/75'}`}>ATK</span>
                      </div>
                      <div>
                        <span
                          className={`block text-[13px] font-black leading-none ${
                            isDamagedRow
                              ? 'text-[#FCA5A5]'
                              : isLegRow
                                ? 'text-[#18181B]'
                                : 'text-[#FEF3C7]'
                          }`}
                        >
                          {isDamagedRow ? `${hpVal}/${maxHpVal}` : hpVal}
                        </span>
                        <span className={`text-[6.5px] font-bold uppercase ${isLegRow ? 'text-[#18181B]/80' : 'text-[#FEF3C7]/80'}`}>
                          {isDamagedRow ? 'DMG' : 'HP'}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-wider whitespace-nowrap ${
                        inDeck
                          ? 'bg-[#10B981] text-[#022C22] border border-white/80'
                          : isLegRow
                            ? 'bg-[#18181B]/85 text-[#FDE68A] border border-[#18181B]'
                            : 'bg-black/45 text-white/90 border border-white/25'
                      }`}
                    >
                      {inDeck ? `EQUIPPED · S${rowSlotIdx + 1}` : '2x EQUIP'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* SWAP SLOT Modal when 5/5 Deck Slots are Full */}
      {swapSlotCardId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Swap Deck Slot"
          data-testid="deck-swap-slot-modal"
          className="absolute inset-0 z-50 bg-[#0A051C] p-4 flex items-center justify-center animate-window-enter"
        >
          <div className="df-liquid-panel w-full rounded-2xl p-4 flex flex-col gap-3">
            <div className="text-center">
              <p className="text-xs font-black tracking-[0.18em] text-[#67E8F9] uppercase">
                DECK FULL (5/5) — REPLACE WHICH SLOT?
              </p>
              <p className="mt-1 text-xs font-bold text-white">
                Tap a slot below to replace with{' '}
                {deck.find((c) => c.id === swapSlotCardId)?.name ?? 'Card'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {slots.map((id, idx) => {
                const slotted = id ? deck.find((c) => c.id === id) : undefined;
                return (
                  <button
                    key={idx}
                    type="button"
                    data-testid={`deck-swap-slot-${idx}`}
                    onClick={() => handleEquipForCard(swapSlotCardId, idx)}
                    className="df-liquid-row rounded-xl h-10 px-3 flex items-center justify-between text-xs font-black text-white cursor-pointer active:scale-[0.98]"
                    style={{
                      background: 'linear-gradient(155deg, rgba(24, 14, 46, 0.9) 0%, rgba(10, 6, 22, 0.96) 100%)',
                      border: '1px solid rgba(167, 139, 250, 0.45)',
                    }}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {slotted && (
                        <CardMiniCrestSvg
                          name={slotted.artSourceName ?? slotted.name}
                          special={slotted.special}
                          rarity={slotted.rarity}
                          className="w-4.5 h-4.5 shrink-0"
                        />
                      )}
                      <span className="truncate">Slot {idx + 1}: {slotted?.name ?? 'Empty'}</span>
                    </span>
                    <span className="text-[10px] text-[#FDE68A] uppercase">SWAP</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSwapSlotCardId(null)}
              className="h-10 rounded-full bg-white/12 border border-white/25 text-xs font-black tracking-wider text-white uppercase cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* CARVED DARK-VIOLET CARD BURNER TRAY — DETERMINISTIC STATE MACHINE + CLEAR CARD WALL */}
      {burnerTargetCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Card Burning Upgrade Tray"
          data-testid="burner-tray"
          className="absolute inset-0 z-50 bg-[#070212] p-3 flex flex-col justify-between gap-2 animate-window-enter overflow-hidden"
        >
          {/* Header */}
          <div className="shrink-0 flex items-center justify-between border-b border-[#7C3AED]/45 pb-1.5">
            <div className="min-w-0">
              <p className="text-[11px] font-black tracking-[0.16em] text-[#FDE68A] uppercase">
                CARD BURNER TRAY
              </p>
              <p className="text-[9.5px] font-bold text-[#C4B5FD] truncate">
                Sacrifice extra cards permanently (+{burnerTargetCard.upgradeLevel ?? 0}/{MAX_CARD_UPGRADE_LEVEL} Runes • Cap +25%)
              </p>
            </div>
            <button
              type="button"
              data-testid="close-burner-tray-btn"
              aria-label="Close Burner Tray"
              disabled={burningFodderIds.length > 0}
              onClick={() => {
                if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                  navigator.vibrate(10);
                }
                setBurnerTargetId(null);
                setSelectedFuelIds(new Set());
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 active:scale-90 transition-transform disabled:opacity-40"
            >
              <CloseRuneIcon className="w-6.5 h-6.5" />
            </button>
          </div>

          {/* Step A & C: Target Card Panel + Exact Upgrade Preview */}
          <div className="df-liquid-panel shrink-0 rounded-2xl p-2 flex items-center gap-2.5 relative overflow-hidden">
            {recentBurnAshFx && (
              <div
                aria-hidden="true"
                data-testid="burn-ash-confirmation-fx"
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#090315]/75 animate-ash-shatter"
              >
                <BurnAshShatterSvg className="w-20 h-20" />
              </div>
            )}
            <div className={`shrink-0 ${pulsedUpgradeCardId === burnerTargetCard.id ? 'animate-upgrade-pulse' : ''}`}>
              <RpgCard
                cardId={burnerTargetCard.id}
                name={burnerTargetCard.name}
                rarity={burnerTargetCard.rarity}
                atk={burnerTargetCard.atk}
                def={burnerTargetCard.def}
                hp={getCardCurrentHp(burnerTargetCard)}
                maxHp={getCardMaxHp(burnerTargetCard)}
                special={burnerTargetCard.special}
                penaltyTag={burnerTargetCard.penaltyTag}
                mythicPenalty={burnerTargetCard.mythicPenalty}
                upgradeLevel={burnerTargetCard.upgradeLevel}
                starTier={burnerTargetCard.starTier}
                artSourceName={burnerTargetCard.artSourceName}
                artMotifKey={burnerTargetCard.artMotifKey}
                serialNumber={burnerTargetCard.serialNumber}
                existingCount={burnerTargetCard.existingCount}
                maxSupply={burnerTargetCard.maxSupply}
                livingCardArt={Boolean(player.livingCardArt)}
                size="clash"
              />
            </div>

            <div className="min-w-0 flex-1 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11.5px] font-black text-white truncate">{burnerTargetCard.name}</span>
                <span className="text-[9px] font-black text-[#FDE68A] tabular-nums shrink-0">
                  {burnerTargetCard.upgradeLevel ?? 0}/5
                  {burnerPreview?.allowed ? ` → ${burnerPreview.nextLevel}/5` : ''}
                </span>
              </div>

              {/* Burn pips */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1" aria-label={`Burn runes ${burnerTargetCard.upgradeLevel ?? 0} of 5`}>
                  {[0, 1, 2, 3, 4].map((pip) => {
                    const curLv = burnerTargetCard.upgradeLevel ?? 0;
                    const projLv = burnerPreview?.allowed ? burnerPreview.nextLevel : curLv;
                    return (
                      <span
                        key={pip}
                        className={`block w-2 h-2 rotate-45 border ${
                          pip < curLv
                            ? 'bg-[#67E8F9] border-white'
                            : pip < projLv
                              ? 'bg-[#FDE68A] border-[#F59E0B]'
                              : 'bg-[#090315] border-[#475569]'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="text-[8.5px] font-black text-[#C4B5FD] uppercase tracking-wider">
                  {burnerSelectedCards.length > 0 ? `${burnerSelectedCards.length} SELECTED` : 'PICK FUEL'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1 text-center tabular-nums">
                <div className="rounded-lg bg-[#090315] border border-white/12 py-1 px-0.5">
                  <span className="block text-[7px] font-bold text-[#94A3B8] uppercase">ATK</span>
                  <span className="text-[10.5px] font-black text-[#FCA5A5]">
                    {burnerTargetCard.atk}
                    {burnerPreview?.allowed && burnerPreview.gainAtk > 0 && (
                      <span data-testid="preview-gain-atk" className="text-[#34D399]"> +{burnerPreview.gainAtk}</span>
                    )}
                  </span>
                </div>
                <div className="rounded-lg bg-[#090315] border border-white/12 py-1 px-0.5">
                  <span className="block text-[7px] font-bold text-[#94A3B8] uppercase">DEF</span>
                  <span className="text-[10.5px] font-black text-[#93C5FD]">
                    {burnerTargetCard.def}
                    {burnerPreview?.allowed && burnerPreview.gainDef > 0 && (
                      <span data-testid="preview-gain-def" className="text-[#34D399]"> +{burnerPreview.gainDef}</span>
                    )}
                  </span>
                </div>
                <div className="rounded-lg bg-[#090315] border border-white/12 py-1 px-0.5">
                  <span className="block text-[7px] font-bold text-[#94A3B8] uppercase">HP</span>
                  <span className="text-[10.5px] font-black text-[#FEF3C7]">
                    {getCardDisplayHp(burnerTargetCard)}
                    {burnerPreview?.allowed && burnerPreview.gainHp > 0 && (
                      <span data-testid="preview-gain-hp" className="text-[#34D399]"> +{burnerPreview.gainHp}</span>
                    )}
                  </span>
                </div>
              </div>

              <p className="text-[9px] font-bold text-[#CBD5E1] leading-tight">
                {burnerPreview?.allowed
                  ? `Gain: +${burnerPreview.gainAtk} ATK / +${burnerPreview.gainDef} DEF / +${burnerPreview.gainHp} HP · Rune ${burnerPreview.nextLevel}/5${burnerPreview.nextLevel >= MAX_CARD_UPGRADE_LEVEL ? ' (MAX CAP)' : ''}`
                  : burnerPreview?.reason
                    ? burnerPreview.reason
                    : burnerTargetCard.rarity === 'LEGENDARY'
                      ? 'Legendary rule: select 1+ Legendary or Mythic card below.'
                      : 'Tap cards in the wall below to select fuel.'}
              </p>
            </div>
          </div>

          {/* Step B: Card Wall — Scrollable 2-Column Grid with Mini Weird Art */}
          <div className="shrink-0 flex items-center justify-between px-0.5">
            <span className="text-[9.5px] font-black tracking-[0.14em] text-[#E9D5FF] uppercase">
              Burnable Cards ({deck.filter((c) => c.id !== burnerTargetCard.id).length})
            </span>
            <span className="text-[8.5px] font-bold text-[#FDE68A] uppercase">
              Selected: {burnerSelectedCards.length}
            </span>
          </div>

          <div
            data-scrollable="true"
            data-testid="burner-card-wall"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none grid grid-cols-2 gap-2 content-start pb-1"
          >
            {deck
              .filter((c) => c.id !== burnerTargetCard.id)
              .map((fodder) => {
                const check = canBurnCardToUpgrade(burnerTargetCard, fodder, deck.length);
                const isSelected = selectedFuelIds.has(fodder.id);
                const isBurningThis = burningFodderIds.includes(fodder.id);
                const theme = RARITY_THEME[fodder.rarity];
                const role = getCardRole(fodder.special);
                const roleTheme = ROLE_BODY_THEME[role];
                const gainPct = Math.round((BURN_RARITY_GAIN_PCT[fodder.rarity] ?? 0.01) * 1000) / 10;
                const equippedIdx = slots.indexOf(fodder.id);
                const starCount = Math.max(1, Math.min(5, fodder.starTier ?? (fodder.rarity === 'LEGENDARY' ? 5 : fodder.rarity === 'MYTHIC' ? 4 : fodder.rarity === 'EPIC' ? 3 : fodder.rarity === 'RARE' ? 2 : 1)));

                return (
                  <button
                    key={fodder.id}
                    type="button"
                    data-testid={`burner-fodder-${fodder.id}`}
                    aria-pressed={isSelected}
                    disabled={!check.allowed || burningFodderIds.length > 0}
                    onClick={() => toggleBurnerFodder(fodder.id)}
                    className={`relative rounded-xl p-1.5 text-left flex flex-col gap-1 transition-transform cursor-pointer disabled:opacity-40 overflow-hidden ${
                      isSelected ? 'scale-[0.985]' : ''
                    } ${isBurningThis ? 'animate-ash-shatter' : ''}`}
                    style={{
                      background:
                        fodder.rarity === 'SHADOW'
                          ? 'linear-gradient(155deg, #27272A 0%, #09090B 100%)'
                          : isSelected
                            ? 'linear-gradient(155deg, #4C1D95 0%, #1E1038 65%, #0F0620 100%)'
                            : 'linear-gradient(155deg, #1A0E32 0%, #0B0518 100%)',
                      border: isSelected
                        ? '2px solid #FDE68A'
                        : `1.5px solid ${fodder.rarity === 'SHADOW' ? '#71717A' : roleTheme.borderTop}`,
                    }}
                  >
                    {/* Mini pop-surreal card face window */}
                    <div
                      className="relative w-full h-[66px] rounded-lg overflow-hidden border border-black/60"
                      style={{ background: roleTheme.gradient }}
                    >
                      <CardArchetypeArt
                        name={fodder.artSourceName ?? fodder.name}
                        special={fodder.special}
                        rarity={fodder.rarity}
                        artMotifKey={fodder.artMotifKey}
                        livingCardArt={false}
                        className="w-full h-full object-cover"
                      />

                      {/* Burn value badge */}
                      <span className="absolute top-1 left-1 rounded px-1 py-[1px] bg-black/80 border border-[#FDE68A]/70 text-[8px] font-black text-[#FDE68A] tabular-nums">
                        +{gainPct}% STAT
                      </span>

                      {/* Equipped slot tag if in deck */}
                      {equippedIdx >= 0 && (
                        <span className="absolute bottom-1 left-1 rounded px-1 py-[1px] bg-[#10B981] border border-white/80 text-[7.5px] font-black text-[#022C22]">
                          S{equippedIdx + 1}
                        </span>
                      )}

                      {/* Selected checkmark or rarity gem */}
                      <span className="absolute top-1 right-1 flex items-center justify-center">
                        {isSelected ? (
                          <span className="w-5 h-5 rounded-full bg-[#FDE68A] border border-[#78350F] flex items-center justify-center">
                            <CheckRuneIcon className="w-3.5 h-3.5 text-[#18181B]" />
                          </span>
                        ) : (
                          <CardRarityGem rarity={fodder.rarity} className="w-4 h-4" />
                        )}
                      </span>

                      {/* Star tier pips */}
                      <span className="absolute bottom-1 right-1 flex items-center gap-[1.5px] rounded px-1 py-[1px] bg-black/70">
                        {Array.from({ length: starCount }).map((_, si) => (
                          <span key={si} className="block w-1.5 h-1.5 rotate-45 bg-[#FDE68A]" />
                        ))}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1 px-0.5">
                      <span className="text-[10.5px] font-black text-white truncate">{fodder.name}</span>
                      <span className="text-[7.5px] font-extrabold uppercase shrink-0" style={{ color: theme.metalTop }}>
                        {fodder.rarity}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-0.5 text-[8.5px] font-bold text-[#CBD5E1] tabular-nums">
                      <span>A{fodder.atk} · D{fodder.def} · H{getCardDisplayHp(fodder)}</span>
                      {!check.allowed && (
                        <span className="text-[7px] font-black text-[#FCA5A5] uppercase truncate max-w-[54px]">
                          {burnerTargetCard.rarity === 'LEGENDARY' ? 'LEG/MYTH' : 'LOCKED'}
                        </span>
                      )}
                    </div>

                    {isBurningThis && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
                        <BurnAshShatterSvg className="w-16 h-20" />
                      </div>
                    )}
                  </button>
                );
              })}
          </div>

          {/* Step D: Bottom Confirm Bar */}
          <div className="shrink-0 flex flex-col gap-1.5 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between text-[9px] font-bold px-0.5 tabular-nums">
              <span className="text-[#94A3B8]">
                {burnerPreview?.allowed
                  ? `Projected Total Gain:`
                  : 'Permanent destruction — cannot be undone'}
              </span>
              {burnerPreview?.allowed && (
                <span className="text-[#34D399] font-black">
                  +{burnerPreview.gainAtk} ATK · +{burnerPreview.gainDef} DEF · +{burnerPreview.gainHp} HP
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="cancel-burn-btn"
                disabled={burningFodderIds.length > 0}
                onClick={() => {
                  setBurnerTargetId(null);
                  setSelectedFuelIds(new Set());
                }}
                className="col-span-1 h-11 rounded-2xl bg-white/10 border border-white/25 text-[11px] font-black tracking-[0.12em] text-white uppercase cursor-pointer disabled:opacity-40 active:scale-[0.98]"
              >
                CANCEL
              </button>
              <button
                type="button"
                data-testid="confirm-burn-btn"
                disabled={!burnerPreview?.allowed || burningFodderIds.length > 0}
                onClick={handleConfirmBurn}
                className="col-span-2 h-11 rounded-2xl bg-gradient-to-r from-[#B45309] via-[#EF4444] to-[#7C3AED] border border-[#FEF3C7]/85 text-[11px] font-black tracking-[0.12em] text-white uppercase cursor-pointer disabled:opacity-40 active:scale-[0.98]"
              >
                {burningFodderIds.length > 0
                  ? 'BURNING INTO ASHES...'
                  : burnerSelectedCards.length > 0
                    ? `CONFIRM BURN (${burnerSelectedCards.length} ${burnerSelectedCards.length === 1 ? 'card' : 'cards'})`
                    : 'SELECT FUEL CARD(S)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* MAIN FLOATING WINDOW HOST                                          */
/* ------------------------------------------------------------------ */

export const ActiveSystemWindowHost: React.FC<{
  activeWindow: Exclude<ActiveWindow, null>;
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  onOpenWindow: (win: ActiveWindow) => void;
  onClose: () => void;
  onNotice: (msg: NoticeInput) => void;
}> = ({ activeWindow, player, setPlayer, onOpenWindow, onClose, onNotice }) => {
  const [ladderTab, setLadderTab] = useState<'LADDER' | 'PANTHEON'>('LADDER');
  const [ladderPreviewOpen, setLadderPreviewOpen] = useState(false);
  const [serverBoard, setServerBoard] = useState<{
    entries: LeaderboardEntry[];
    seasonNewGodsAscended: number;
  } | null>(null);

  useEffect(() => {
    if (activeWindow.type !== 'ladder') return;
    let cancelled = false;
    void fetchServerSRankLeaderboard(player)
      .then((res) => {
        if (!cancelled) {
          setServerBoard({
            entries: res.entries,
            seasonNewGodsAscended: res.seasonNewGodsAscended,
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeWindow.type, player.rp, player.wins, player.losses, player.rank]);

  if (activeWindow.type === 'coliseum') {
    return (
      <ArenaColiseum
        player={player}
        setPlayer={setPlayer}
        mode={activeWindow.mode ?? '1v1'}
        fromScenario={activeWindow.fromScenario}
        botId={activeWindow.botId}
        opponent={activeWindow.opponent}
        matchedBattle={activeWindow.matchedBattle}
        onClose={onClose}
        onNotice={onNotice}
      />
    );
  }

  if (activeWindow.type === 'trial') {
    return (
      <ArenaColiseum
        player={player}
        setPlayer={setPlayer}
        mode="1v1"
        isFinalTrial
        onClose={onClose}
        onNotice={onNotice}
      />
    );
  }

  if (activeWindow.type === 'deck') {
    return (
      <DeckScreenView
        player={player}
        setPlayer={setPlayer}
        onOpenArena={() => onOpenWindow({ type: 'arena' })}
        onClose={onClose}
        onNotice={onNotice}
      />
    );
  }

  if (activeWindow.type === 'store') {
    return (
      <StoreView
        player={player}
        setPlayer={setPlayer}
        onOpenWindow={onOpenWindow}
        onClose={onClose}
        onNotice={onNotice}
      />
    );
  }

  if (activeWindow.type === 'scenario') {
    return (
      <SystemWindow
        title="SCENARIO STATUS"
        theme="scenario"
        onClose={onClose}
        backgroundSigil={<CrimsonGateSigil className="w-64 h-64" />}
      >
        <div className="py-1 flex flex-col items-center text-center gap-2">
          <div className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.16em] text-[#CBD5E1]">
            <span className="text-[#67E8F9] font-black">GATE-03</span>
            <span aria-hidden="true">•</span>
            <span className="tabular-nums">
              DAY {player.scenarioDay} / {player.scenarioTotalDays}
            </span>
          </div>

          <h2 className="rpg-engraved-title text-[24px] leading-none font-black tracking-[0.08em] text-[#F8FAFC] uppercase">
            {player.scenarioTitle}
          </h2>
          <div className="rpg-energy-divider w-44" aria-hidden="true" />

          <div className="rounded-xl rpg-reliquary-tablet mt-1 px-4 py-2">
            <p className="text-xs font-extrabold tracking-wide text-[#E9D5FF]">
              HIDDEN RULE: {player.hiddenRuleRevealed ? player.hiddenRuleText : '???'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5" aria-label="Scenario days progress">
          {Array.from({ length: player.scenarioTotalDays }, (_, idx) => (
            <div
              key={idx}
              className={`h-2.5 rounded-full border ${
                idx < player.scenarioDay
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] border-[#DDD6FE]/80'
                  : 'bg-[#090B14] border-slate-800'
              }`}
            />
          ))}
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            disabled={player.hiddenRuleRevealed || player.cores < getRevealRuleCost(player)}
            onClick={async () => {
              const cost = getRevealRuleCost(player);
              try {
                const res = await runServerScenarioAction('reveal', player);
                setPlayer(res.player);
                onNotice(`Hidden Rule deciphered (-${cost} Cores)`);
              } catch (err) {
                onNotice(err instanceof Error ? err.message : 'Unable to reveal rule.');
              }
            }}
            className="rounded-xl rpg-reliquary-tablet h-11 px-3 flex items-center justify-center gap-2 text-xs font-black text-[#FDE68A] disabled:opacity-40 cursor-pointer"
          >
            <CoreCoinIcon className="w-4 h-4" />
            <span>
              {player.hiddenRuleRevealed
                ? 'Rule Revealed'
                : `Spend ${getRevealRuleCost(player)} Cores to Reveal Rule`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenWindow({ type: 'arena', fromScenario: true });
            }}
            className="rounded-2xl relative overflow-hidden w-full h-12 bg-gradient-to-r from-[#5B21B6] via-[#8B5CF6] to-[#4338CA] border border-white/25 text-sm font-black tracking-[0.18em] text-[#F8FAFC] uppercase cursor-pointer active:scale-[0.98] transition-transform"
          >
            Commence Duel
          </button>
        </div>
      </SystemWindow>
    );
  }

  if (activeWindow.type === 'arena') {
    return (
      <MatchmakingScreen
        player={player}
        setPlayer={setPlayer}
        initialMode={activeWindow.mode ?? '1v1'}
        fromScenario={activeWindow.fromScenario}
        onOpenWindow={onOpenWindow}
        onClose={onClose}
      />
    );
  }

  if (activeWindow.type === 'status') {
    const activeShadow =
      player.deck.find((c) => c.equipped && c.rarity === 'SHADOW') ??
      player.deck.find((c) => c.rarity === 'SHADOW');
    const rankInfo = getRankTierInfo(player.rank);
    const peakLabel =
      player.peakRank === 'ASCENDED' ? 'Ascended' : `${player.peakRank}-Rank`;
    const nextThreshold =
      player.rank === 'ASCENDED' ? null : getNextRankThreshold(player.rank, player.rp);
    const rpScale = nextThreshold ? nextThreshold.progressRatio : 1;
    const rpTipLeft = Math.min(97, Math.max(4, Math.round(rpScale * 100)));
    const rankIdx = getRankOrderIndex(player.rank);
    const eliteAuraActive =
      Boolean(player.eliteAuraUnlocked) || rankIdx >= getRankOrderIndex('B');
    const equippedCount = getNormalizedDeckSlots(player).filter((s) => s !== null).length;
    const shadowRoleName = activeShadow
      ? getCardRole(activeShadow.special) === 'STRIKE'
        ? 'WARRIOR'
        : getCardRole(activeShadow.special) === 'GUARD'
          ? 'SENTINEL'
          : 'MAGE'
      : 'SHADOW';
    const topContenders = getS_RankLeaderboard(player).slice(0, 3);

    const totalGames = Math.max(0, player.wins + player.losses);
    const winRatePct = totalGames > 0 ? Math.round((player.wins / totalGames) * 100) : 0;
    const avatarSrc = sanitizeTelegramPhotoUrl(player.avatarUrl) ?? getTelegramPhotoUrl();

    return (
      <SystemWindow title="STATUS & PROFILE" theme="system" onClose={onClose}>
        {/* TOP HERO: Real Telegram Avatar Photo (fallback mascot) + Separate Rank Crest beside Name */}
        <div
          data-fall-panel="true"
          className="df-sculpted-tablet rounded-2xl p-3 flex items-center gap-3"
        >
          <div
            data-testid="profile-avatar-frame"
            className="relative w-[62px] h-[62px] rounded-2xl p-[2.5px] shrink-0 overflow-hidden"
            style={{
              background: eliteAuraActive
                ? 'linear-gradient(145deg, #FFFBEB 0%, #F59E0B 52%, #7C3AED 100%)'
                : 'linear-gradient(145deg, #CBD5E1 0%, #475569 52%, #1E1B4B 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.42), 0 4px 10px rgba(0,0,0,0.88)',
            }}
          >
            <div className="w-full h-full rounded-[13px] overflow-hidden bg-[#090516] flex items-center justify-center">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={player.username}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
                    if (fallback) fallback.style.display = 'flex';
                  }}
                />
              ) : null}
              <div
                className="w-full h-full items-center justify-center"
                style={{ display: avatarSrc ? 'none' : 'flex' }}
              >
                <PlayerMascotPortraitSvg
                  rank={player.rank}
                  living={Boolean(player.livingCardArt)}
                  className="w-[56px] h-[56px]"
                />
              </div>
            </div>
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="rpg-engraved-title text-[18px] leading-none font-black tracking-tight text-[#FFFFFF] truncate">
                {player.username}
              </h2>
              <RankCrestShield rank={player.rank} className="w-5 h-5 shrink-0" />
            </div>
            <span className="self-start df-mini-well rounded-lg px-2.5 py-0.5 text-[10px] font-extrabold text-[#FFE2A8] truncate max-w-full">
              {rankInfo.title} · {player.rp.toLocaleString()} RP
            </span>
            <p className="text-[10px] font-bold text-[#D9D2EE] tabular-nums leading-tight">
              {player.wins}W · {player.losses}L · Streak x{player.streak} · Peak {peakLabel}
            </p>
          </div>
        </div>

        {/* LIQUID RP CONDUIT BAR */}
        <div
          data-fall-panel="true"
          className="df-sculpted-tablet rounded-2xl px-3 py-2 flex flex-col gap-1.5"
          aria-label={`Rank Points ${player.rp} toward ${nextThreshold ? nextThreshold.nextTitle : 'Pantheon'}`}
        >
          <div className="flex items-center justify-between gap-2 text-[9.5px] font-extrabold tracking-wider">
            <span className="text-[#C4B5FD] uppercase truncate">
              {nextThreshold ? `TO ${nextThreshold.nextTitle.toUpperCase()}` : 'ETERNAL PANTHEON CROWN'}
            </span>
            <span className="text-[#FFE2A8] tabular-nums shrink-0">
              {nextThreshold ? `${player.rp}/${nextThreshold.nextFloor} RP` : `${player.rp} RP`}
            </span>
          </div>

          <div className="df-liquid-channel relative h-[13px] w-full rounded-full p-[2px] overflow-hidden">
            <div
              className="rpg-bar-fill h-full w-full rounded-full relative"
              style={{
                transform: `scaleX(${rpScale})`,
                background: 'linear-gradient(90deg, #6D28D9 0%, #A855F7 48%, #F59E0B 88%, #FEF08A 100%)',
              }}
            />
            {/* Solid liquid bubbles inside fill */}
            {rpScale > 0.14 && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[3.5px] h-[2.5px] w-[2.5px] rounded-full bg-[#FFFBEB]/85"
                  style={{ left: `${Math.max(8, rpTipLeft - 14)}%` }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-[3.5px] h-[2px] w-[2px] rounded-full bg-[#E9D5FF]/80"
                  style={{ left: `${Math.max(6, rpTipLeft - 7)}%` }}
                />
              </>
            )}
            {/* Glowing liquid meniscus tip */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-[2px] bottom-[2px] w-[5px] -translate-x-1/2 rounded-full bg-[#FFFBEB]"
              style={{ left: `${rpTipLeft}%` }}
            />
            {/* 12 Rune Tick Notches */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-12 px-1">
              {Array.from({ length: 12 }, (_, idx) => (
                <span key={idx} className="border-r border-[#04020A]/45 last:border-r-0" />
              ))}
            </div>
          </div>
        </div>

        {/* 3 SCULPTED DARK-GLASS OVERVIEW CARDS (ATK/DEF removed) */}
        <div data-fall-panel="true" className="grid grid-cols-3 gap-2">
          <div className="df-sculpted-tablet rounded-2xl py-2.5 px-2 flex flex-col items-center text-center gap-1">
            <div className="flex items-center gap-1">
              <ShadowDeckEmblem className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[9.5px] font-black tracking-[0.1em] text-[#DDD6FE] uppercase leading-none">
                ARSENAL
              </span>
            </div>
            <span className="rpg-engraved-title text-[20px] leading-none font-black text-[#FDE68A] tabular-nums">
              {equippedCount}/{MAX_DECK_SLOTS}
            </span>
          </div>

          <div className="df-sculpted-tablet rounded-2xl py-2.5 px-2 flex flex-col items-center text-center gap-1">
            <div className="flex items-center gap-1">
              <TrophySolidIcon className="w-3.5 h-3.5 shrink-0 text-[#67E8F9]" />
              <span className="text-[9.5px] font-black tracking-[0.1em] text-[#A5F3FC] uppercase leading-none">
                WIN RATE
              </span>
            </div>
            <span className="rpg-engraved-title text-[20px] leading-none font-black text-[#FFFFFF] tabular-nums">
              {winRatePct}%
            </span>
          </div>

          <div className="df-sculpted-tablet rounded-2xl py-2.5 px-2 flex flex-col items-center text-center gap-1">
            <div className="flex items-center gap-1">
              <CoreCoinIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[9.5px] font-black tracking-[0.1em] text-[#FDE68A] uppercase leading-none">
                CORES
              </span>
            </div>
            <span className="rpg-engraved-title text-[20px] leading-none font-black text-[#FEF3C7] tabular-nums">
              {player.cores.toLocaleString()}
            </span>
          </div>
        </div>

        {/* ACTIVE SHADOW VESSEL (MINI MONOCHROME CARD ART IN BORDERLESS RECESSED FRAME) */}
        <div
          data-fall-panel="true"
          className="df-sculpted-tablet rounded-2xl px-2.5 py-2 flex items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-[56px] h-[46px] rounded-xl shrink-0 overflow-hidden bg-[#050507] relative"
              style={{
                boxShadow:
                  'inset 0 2px 5px rgba(0,0,0,0.95), 0 1px 0 rgba(255,255,255,0.14)',
              }}
            >
              {activeShadow ? (
                <CardVectorIllustration
                  name={activeShadow.artSourceName ?? activeShadow.name}
                  special={activeShadow.special}
                  rarity="SHADOW"
                  livingCardArt={Boolean(player.livingCardArt)}
                  className="w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <SpecialIcon special="Double Attack" className="w-5 h-5 opacity-40" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[8px] font-black tracking-[0.14em] text-[#A1A1AA] uppercase">
                  Active Shadow Vessel
                </span>
                <span className="rounded-md px-1.5 py-[1px] bg-[#18181B] border border-[#E4E4E7]/35 text-[7.5px] font-black text-[#E4E4E7] whitespace-nowrap">
                  SHADOW · {shadowRoleName}
                </span>
              </div>
              <p className="rpg-engraved-title text-[13px] font-black text-[#FFFFFF] truncate leading-tight">
                {activeShadow ? activeShadow.name : 'Unassigned'}
              </p>
              {activeShadow && (
                <p className="text-[9.5px] font-bold text-[#D4D4D8] tabular-nums leading-tight">
                  ATK {activeShadow.atk} • DEF {activeShadow.def} • {activeShadow.special}
                </p>
              )}
            </div>
          </div>

          {activeShadow?.penaltyTag && (
            <span
              className="rounded-lg shrink-0 px-2 py-1 text-[8px] font-black tracking-wider text-[#FFF1F2] whitespace-nowrap border-t border-[#FECACA]/60 border-b border-[#450A0A]"
              style={{
                background: 'linear-gradient(175deg, #DC2626 0%, #881337 100%)',
                boxShadow: '1px 2px 0 rgba(3,2,8,0.85)',
              }}
            >
              {activeShadow.penaltyTag}
            </span>
          )}
        </div>

        {/* RANK-UNLOCKED SLOTS & AURAS WITH DRAWN RUNE MEDALLIONS */}
        <div data-fall-panel="true" className="grid grid-cols-1 gap-1.5">
          {[
            {
              label: 'Main Skill Slot 2 — D-Rank (500 RP)',
              title: 'Shadow Domain',
              unlocked: rankIdx >= getRankOrderIndex('D'),
              kind: 'chain' as const,
            },
            {
              label: 'Elite Aura — B-Rank (2,200 RP)',
              title: "Monarch's Aura",
              unlocked: eliteAuraActive,
              kind: 'aura' as const,
            },
          ].map((slot) => (
            <div
              key={slot.label}
              className="df-sculpted-tablet rounded-2xl px-2.5 py-1.5 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {slot.kind === 'chain' ? (
                  <LockedRuneChainMedallion unlocked={slot.unlocked} className="w-8 h-8 shrink-0" />
                ) : (
                  <AuraRingEmblemIcon unlocked={slot.unlocked} className="w-8 h-8 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-[10.5px] font-extrabold text-[#F8F5FF] truncate">
                    {slot.label}
                  </p>
                  <p
                    className={`text-[8.5px] font-bold tracking-wider uppercase ${
                      slot.unlocked ? 'text-[#FFE2A8]' : 'text-[#9F96BA]'
                    }`}
                  >
                    {slot.title} {slot.unlocked ? '· UNLOCKED' : '· SEALED'}
                  </p>
                </div>
              </div>
              {slot.unlocked && <CheckRuneIcon className="w-4 h-4 shrink-0 text-[#FFE2A8]" />}
            </div>
          ))}
          {/* Living Card Art 30-Day Subscription Status */}
          <div
            data-testid="profile-living-art-status"
            className="df-sculpted-tablet rounded-2xl px-2.5 py-1.5 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AuraRingEmblemIcon unlocked={isLivingCardArtActive(player)} className="w-8 h-8 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold text-[#F8F5FF] truncate">
                  Living Card Art Pass (30-Day)
                </p>
                <p
                  className={`text-[8.5px] font-bold tracking-wider uppercase ${
                    isLivingCardArtActive(player) ? 'text-[#99F6E4]' : 'text-[#9F96BA]'
                  }`}
                >
                  {isLivingCardArtActive(player)
                    ? formatLivingArtExpiry(player.livingCardArtExpiresAt).label
                    : 'INACTIVE · RENEW IN STORE'}
                </p>
              </div>
            </div>
            {isLivingCardArtActive(player) ? (
              <CheckRuneIcon className="w-4 h-4 shrink-0 text-[#14B8A6]" />
            ) : (
              <button
                type="button"
                onClick={() => onOpenWindow({ type: 'store' })}
                className="rounded-lg px-2 py-0.5 bg-[#312E81] border border-[#818CF8]/70 text-[8.5px] font-black text-[#E0E7FF] uppercase cursor-pointer active:scale-95 shrink-0"
              >
                Store
              </button>
            )}
          </div>
        </div>

        {/* QUICK SHADOW DECK SHORTCUT + TREASURY CORES */}
        <div
          data-fall-panel="true"
          className="px-1 flex items-center justify-between gap-2"
        >
          <div className="df-mini-well rounded-full px-2.5 py-1 flex items-center gap-1.5">
            <CoreCoinIcon className="w-4 h-4 shrink-0" />
            <span className="text-xs font-black text-[#FFF4DF] tabular-nums">{player.cores}</span>
            <span className="text-[9px] font-extrabold tracking-wider text-[#B8B0D0]">TREASURY</span>
          </div>

          <button
            type="button"
            data-testid="profile-open-deck-btn"
            onClick={() => onOpenWindow({ type: 'deck' })}
            className="df-sculpted-tablet rounded-full px-3 py-1 flex items-center gap-1.5 text-[10px] font-black text-[#E9D5FF] cursor-pointer active:scale-95"
          >
            <ShadowDeckEmblem className="w-3.5 h-3.5 shrink-0" />
            <span>Deck {equippedCount}/5</span>
          </button>
        </div>

        {/* EXPANDABLE SCULPTED S-RANK LADDER & PANTHEON PILL */}
        <div data-fall-panel="true" className="flex flex-col gap-1.5">
          <button
            type="button"
            data-testid="open-ladder-btn"
            aria-expanded={ladderPreviewOpen}
            onClick={() => setLadderPreviewOpen((v) => !v)}
            className="df-sculpted-tablet w-full h-9 px-3 rounded-2xl flex items-center justify-between gap-2 text-[10px] font-black tracking-[0.12em] text-[#FEF3C7] uppercase cursor-pointer active:scale-[0.985]"
            style={{
              background:
                'linear-gradient(165deg, #2D165E 0%, #170C38 56%, #0D1633 100%)',
            }}
          >
            <span className="truncate">
              S-RANK LADDER &amp; PANTHEON (S{player.seasonNumber} D{player.seasonDay}/{player.seasonTotalDays})
            </span>
            <span className="text-[11px] text-[#FFE2A8] shrink-0">
              {ladderPreviewOpen ? '▲' : '▼'}
            </span>
          </button>

          {ladderPreviewOpen && (
            <div className="df-sculpted-tablet rounded-2xl p-2.5 flex flex-col gap-2 animate-window-enter">
              <div className="flex items-center justify-between text-[9.5px] font-extrabold text-[#C4B5FD]">
                <span>TOP S-RANK MONARCHS</span>
                <span className="text-[#FFE2A8] tabular-nums">Your Est. {player.ladderRank}</span>
              </div>
              <div className="flex flex-col gap-1">
                {topContenders.map((row, idx) => (
                  <div
                    key={row.username}
                    className="df-mini-well rounded-xl px-2.5 py-1 flex items-center justify-between text-[10px] font-bold"
                  >
                    <span className="text-[#F8F5FF] truncate">
                      #{idx + 1} {row.username}
                    </span>
                    <span className="text-[#FFE2A8] tabular-nums shrink-0">
                      {row.rp.toLocaleString()} RP
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                data-testid="open-full-ladder-btn"
                onClick={() => onOpenWindow({ type: 'ladder' })}
                className="w-full h-8 rounded-xl bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#0891B2] text-[10px] font-black tracking-[0.14em] text-white uppercase cursor-pointer active:scale-95"
              >
                Open Full S-Rank &amp; Pantheon
              </button>
            </div>
          )}
        </div>
      </SystemWindow>
    );
  }

  if (activeWindow.type === 'ladder') {
    const rankInfo = getRankTierInfo(player.rank);
    const sRankBoard = serverBoard?.entries ?? getS_RankLeaderboard(player);
    const eligible = isPlayerAscensionEligible(player);
    const pantheonList =
      player.rank === 'ASCENDED'
        ? [
            ...INITIAL_PANTHEON_GODS,
            {
              username: player.username,
              divineRank: player.godTier ?? 'Watchers',
              seasonAscended: player.seasonNumber,
              rp: player.rp,
              isPlayer: true,
            },
          ]
        : INITIAL_PANTHEON_GODS;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Seasonal Leaderboard and Pantheon"
        data-testid="ladder-screen"
        className="rpg-contain absolute inset-0 bottom-[58px] z-40 flex flex-col overflow-hidden animate-window-enter select-none bg-[#090418]"
      >
        <header className="shrink-0 px-3.5 pt-2.5 pb-2 border-b border-white/10 flex items-center justify-between gap-2 bg-[#120828]">
          <div className="flex items-center gap-2 min-w-0">
            <TrophySolidIcon className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h1 className="rpg-engraved-title text-sm font-black tracking-[0.12em] text-[#F8FAFC] uppercase truncate">
                SEASON {player.seasonNumber} • DAY {player.seasonDay}/{player.seasonTotalDays}
              </h1>
              <p className="text-[9.5px] font-bold text-[#67E8F9] truncate">
                {rankInfo.title} • {player.rp.toLocaleString()} RP • {player.wins}W / {player.losses}L
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Seasonal Ladder"
            onClick={() => {
              if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(10);
              }
              onClose();
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 active:scale-90 transition-transform"
          >
            <CloseRuneIcon className="w-6.5 h-6.5" />
          </button>
        </header>

        {/* Tab Switcher: Global S-Rank Ladder vs Eternal Pantheon */}
        <div className="shrink-0 px-3.5 pt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="tab-srank-ladder"
            onClick={() => setLadderTab('LADDER')}
            className={`h-9 rounded-xl text-[10.5px] font-black tracking-wider uppercase cursor-pointer border ${
              ladderTab === 'LADDER'
                ? 'bg-[#2E1065] border-[#FDE68A] text-[#FEF3C7]'
                : 'bg-[#120A24] border-white/15 text-[#94A3B8]'
            }`}
          >
            S-RANK LADDER
          </button>
          <button
            type="button"
            data-testid="tab-pantheon"
            onClick={() => setLadderTab('PANTHEON')}
            className={`h-9 rounded-xl text-[10.5px] font-black tracking-wider uppercase cursor-pointer border ${
              ladderTab === 'PANTHEON'
                ? 'bg-[#082F49] border-[#67E8F9] text-[#E0F2FE]'
                : 'bg-[#120A24] border-white/15 text-[#94A3B8]'
            }`}
          >
            PANTHEON GODS
          </button>
        </div>

        {/* Ascension Eligible Banner & Decision Modal */}
        {eligible && (
          <div
            data-testid="ascension-eligible-modal"
            className="shrink-0 mx-3.5 mt-2 rounded-2xl p-3 bg-gradient-to-br from-[#3B0764] via-[#1E0A3D] to-[#451A03] border border-[#FDE68A] flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-black tracking-[0.18em] text-[#FDE68A] uppercase">
                ASCENSION ELIGIBLE
              </span>
              <span className="text-[9px] font-bold text-[#67E8F9]">SEASON FINALE</span>
            </div>
            <p className="text-[11.5px] font-extrabold text-[#F8FAFC] leading-snug">
              You have reached the threshold of the Pantheon. Ascension is now in your hands.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="accept-ascension-btn"
                onClick={async () => {
                  try {
                    const res = await runServerAscensionAction('accept', player);
                    setPlayer(res.player);
                    onOpenWindow({ type: 'trial' });
                  } catch (err) {
                    onNotice(err instanceof Error ? err.message : 'Unable to begin trial.');
                  }
                }}
                className="h-9 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#FEF3C7] text-[#1A0D02] text-[10px] font-black uppercase tracking-wider cursor-pointer active:scale-95"
              >
                ACCEPT ASCENSION
              </button>
              <button
                type="button"
                data-testid="decline-ascension-btn"
                onClick={async () => {
                  try {
                    const res = await runServerAscensionAction('decline', player);
                    setPlayer(res.player);
                    onNotice('Remained S-Rank Monarch.');
                  } catch (err) {
                    onNotice(err instanceof Error ? err.message : 'Unable to update status.');
                  }
                }}
                className="h-9 rounded-xl bg-[#160B2E] border border-white/25 text-[#CBD5E1] text-[10px] font-black uppercase tracking-wider cursor-pointer active:scale-95"
              >
                DECLINE
              </button>
            </div>
          </div>
        )}

        <div
          data-scrollable="true"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3.5 py-2.5 flex flex-col gap-2"
        >
          {ladderTab === 'LADDER' ? (
            <>
              <div className="rounded-xl px-3 py-2 bg-[#120A2A] border border-[#8B5CF6]/40 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-[#CBD5E1]">
                  {player.rp >= 5000
                    ? 'Top 50 S-Rank Monarch Eligible at Season End.'
                    : `Reach 5,000 RP (S-Rank) for Global Ladder (${Math.max(0, 5000 - player.rp)} RP needed).`}
                </span>
                <span className="shrink-0 text-[9.5px] font-black text-[#FDE68A] tabular-nums">
                  Gods: {player.seasonNewGodsAscended ?? 0}/{SEASON_NEW_GODS_CAP}
                </span>
              </div>

              {sRankBoard.map((entry, idx) => (
                <div
                  key={`${entry.username}-${idx}`}
                  data-testid={entry.isPlayer ? 'ladder-player-row' : undefined}
                  className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 border ${
                    entry.isPlayer
                      ? 'bg-[#0B2239] border-[#67E8F9]'
                      : 'bg-[#120A24] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 text-xs font-black text-[#FDE68A] tabular-nums">
                      #{idx + 1}
                    </span>
                    <RankCrestShield rank={entry.rank} className="w-6 h-7 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#F8FAFC] truncate">
                        {entry.username} {entry.isPlayer ? '(YOU)' : ''}
                      </p>
                      <p className="text-[9.5px] font-bold text-[#94A3B8] tabular-nums">
                        {entry.wins}W / {entry.losses}L • Streak x{entry.streak}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-[#67E8F9] tabular-nums shrink-0">
                    {entry.rp.toLocaleString()} RP
                  </span>
                </div>
              ))}

              {player.seasonDay >= player.seasonTotalDays && (
                <button
                  type="button"
                  data-testid="new-season-btn"
                  onClick={async () => {
                    try {
                      const res = await runServerAscensionAction('new-season', player);
                      setPlayer(res.player);
                      onNotice('New Season initiated!');
                    } catch (err) {
                      onNotice(err instanceof Error ? err.message : 'Unable to start season.');
                    }
                  }}
                  className="mt-1 h-10 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#0891B2] border border-[#67E8F9]/60 text-[11px] font-black tracking-wider text-white uppercase cursor-pointer"
                >
                  START SEASON {player.seasonNumber + 1} (SOFT RESET)
                </button>
              )}
            </>
          ) : (
            <>
              <div className="rounded-xl px-3 py-2 bg-[#120A2A] border border-[#F59E0B]/40">
                <p className="text-[10px] font-bold text-[#FDE68A]">
                  Ascended Gods persist across all future seasons. Divine Hierarchy:
                </p>
                <p className="mt-0.5 text-[9px] font-semibold text-[#CBD5E1]">
                  {PANTHEON_DIVINE_RANKS.join(' › ')}
                </p>
              </div>

              {pantheonList.map((god, idx) => (
                <div
                  key={`${god.username}-${idx}`}
                  data-testid={god.isPlayer ? 'pantheon-player-row' : undefined}
                  className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 border ${
                    god.isPlayer
                      ? 'bg-[#2A1052] border-[#FDE68A]'
                      : 'bg-[#110822] border-[#8B5CF6]/30'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <RankCrestShield rank="ASCENDED" className="w-6 h-7 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#F8FAFC] truncate">
                        {god.username} {god.isPlayer ? '(YOU)' : ''}
                      </p>
                      <p className="text-[9.5px] font-bold text-[#E9D5FF]">
                        {god.divineRank} · {god.seasonAscended === 0 ? 'Founding Era' : `Season ${god.seasonAscended}`}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-black text-[#FDE68A] tabular-nums shrink-0">
                    {god.rp.toLocaleString()} RP
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    );
  }

  if (activeWindow.type === 'packs') {
    return (
      <PackOpenerView
        player={player}
        setPlayer={setPlayer}
        onOpenDeck={() => onOpenWindow({ type: 'deck' })}
        onClose={onClose}
        onNotice={onNotice}
      />
    );
  }

  if (activeWindow.type === 'skills') {
    return (
      <PassiveSkillsView
        player={player}
        setPlayer={setPlayer}
        onClose={onClose}
        onNotice={onNotice}
      />
    );
  }

  if (activeWindow.type === 'quests') {
    return (
      <SystemWindow title="SYSTEM QUESTS" theme="system" onClose={onClose}>
        <div className="py-2 flex flex-col items-center text-center gap-2.5">
          <QuestsBurningScrollEmblem className="w-20 h-20" />
          <h2 className="rpg-engraved-title text-lg font-black tracking-wide text-[#F8FAFC] uppercase">
            Daily Trial: Crimson Gate
          </h2>
          <div className="rpg-energy-divider w-36" aria-hidden="true" />
          <p className="text-xs font-semibold text-[#CBD5E1]">
            Clear Day {player.scenarioDay}/{player.scenarioTotalDays} inside {player.scenarioTitle}.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl h-11 bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6] text-xs font-black tracking-[0.18em] text-[#F8FAFC] uppercase cursor-pointer"
        >
          Acknowledge
        </button>
      </SystemWindow>
    );
  }

  if (activeWindow.type === 'alert') {
    return (
      <SystemWindow title="SYSTEM NOTIFICATION" theme="ascended" onClose={onClose}>
        <p className="text-xs font-bold text-[#FDE68A]">
          WATCHER ALERT · {player.watchers} Ascended constellations are observing your {player.rank}-Rank progression.
        </p>
        <div className="rpg-energy-divider" aria-hidden="true" />
        <p className="text-xs text-[#CBD5E1]">
          DAILY QUEST · Complete 1 Ranked Arena Matchup or Gate trial before midnight.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl h-11 bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-[#05060C] text-xs font-black tracking-widest uppercase cursor-pointer"
        >
          Dismiss Alert
        </button>
      </SystemWindow>
    );
  }

  return (
    <SystemDisplaySettingsWindow
      player={player}
      setPlayer={setPlayer}
      onClose={onClose}
      onNotice={onNotice}
    />
  );
};

const SystemDisplaySettingsWindow: React.FC<{
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  onClose: () => void;
  onNotice: (msg: NoticeInput) => void;
}> = ({ player, setPlayer, onClose }) => {
  return (
    <SystemWindow title="SYSTEM DISPLAY" theme="system" onClose={onClose}>
      <div className="flex items-center justify-between py-1">
        <span className="text-sm font-semibold text-[#F8FAFC]">CRT Scanline Overlay</span>
        <button
          type="button"
          onClick={async () => {
            const nextVal = !player.scanlinesEnabled;
            setPlayer((prev) => ({ ...prev, scanlinesEnabled: nextVal }));
            try {
              const res = await updateServerSettings({ scanlinesEnabled: nextVal }, player);
              setPlayer(res.player);
            } catch {
              // Ignore transient failure
            }
          }}
          className="rounded-xl rpg-reliquary-tablet px-3 py-1.5 text-xs font-black text-[#67E8F9] cursor-pointer"
        >
          {player.scanlinesEnabled ? 'ON' : 'OFF'}
        </button>
      </div>
      <div className="flex items-center justify-between py-1">
        <span className="text-sm font-semibold text-[#F8FAFC]">Ambient Ember Sparks</span>
        <button
          type="button"
          onClick={async () => {
            const nextVal = !player.particlesEnabled;
            setPlayer((prev) => ({ ...prev, particlesEnabled: nextVal }));
            try {
              const res = await updateServerSettings({ particlesEnabled: nextVal }, player);
              setPlayer(res.player);
            } catch {
              // Ignore transient failure
            }
          }}
          className="rounded-xl rpg-reliquary-tablet px-3 py-1.5 text-xs font-black text-[#67E8F9] cursor-pointer btn-equip-confirm"
        >
          {player.particlesEnabled ? 'ON' : 'OFF'}
        </button>
      </div>
      {(() => {
        const mode: PerformanceMode = player.performanceMode ?? 'auto';
        const isLiteNow = resolveIsLiteFx(mode);
        const nextMode: PerformanceMode =
          mode === 'auto' ? 'lite' : mode === 'lite' ? 'full' : 'auto';
        return (
          <div className="flex items-center justify-between py-1">
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-[#F8FAFC]">Performance Mode</span>
              <span className="text-[10px] font-semibold text-[#94A3B8]">
                {mode === 'auto'
                  ? `Auto (${isLiteNow ? 'Lite FX active' : 'Full FX active'})`
                  : mode === 'lite'
                    ? 'Lite FX — max speed (2GB RAM)'
                    : 'Full FX — maximum visual richness'}
              </span>
            </div>
            <button
              type="button"
              data-testid="perf-mode-toggle"
              onClick={() => {
                saveStoredPerformanceMode(nextMode);
                applyPerfModeAttributes(nextMode);
                setPlayer((prev) => ({ ...prev, performanceMode: nextMode }));
              }}
              className="rounded-xl rpg-reliquary-tablet px-3 py-1.5 text-xs font-black cursor-pointer btn-equip-confirm"
              style={{
                color: nextMode === 'lite' ? '#FDE68A' : nextMode === 'full' ? '#67E8F9' : '#C4B5FD',
              }}
            >
              {mode.toUpperCase()}
            </button>
          </div>
        );
      })()}
    </SystemWindow>
  );
};

/* ------------------------------------------------------------------ */
/* RANK-UP / DEMOTION CREST EVOLUTION OVERLAY                         */
/* ------------------------------------------------------------------ */

export const RankUpEvolutionOverlay: React.FC<{
  transition: RankTransitionNotice;
  rp: number;
  onDismiss: () => void;
}> = ({ transition, rp, onDismiss }) => {
  const isPromo = transition.type === 'PROMOTION';
  const fromTier = getRankTierInfo(transition.from);
  const toTier = getRankTierInfo(transition.to);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isPromo ? 'Rank Promotion' : 'Rank Demotion'}
      data-testid="rank-transition-overlay"
      className="absolute inset-0 z-50 bg-[#060312]/96 flex flex-col items-center justify-center p-5 text-center gap-4 animate-window-enter"
    >
      <span
        className={`text-[10.5px] font-black tracking-[0.22em] uppercase ${
          isPromo ? 'text-[#FDE68A]' : 'text-[#FCA5A5]'
        }`}
      >
        {isPromo ? 'RANK PROMOTION · CREST EVOLUTION' : 'RANK DEMOTION'}
      </span>

      <div className="relative w-32 h-32 flex items-center justify-center">
        {isPromo && (
          <>
            <div
              aria-hidden="true"
              className="animate-rank-shard pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <CardShatterShardsSvg className="w-32 h-32" />
            </div>
            <div
              aria-hidden="true"
              className="animate-rank-shatter pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <HeroRankCrestSvg rank={transition.from} className="w-24 h-28" />
            </div>
          </>
        )}

        <div className={isPromo ? 'animate-rank-rise relative z-10' : 'relative z-10'}>
          <HeroRankCrestSvg rank={transition.to} className="w-28 h-32" />
        </div>
      </div>

      <div className="flex flex-col items-center gap-1">
        <p className="text-[11px] font-bold text-[#94A3B8] uppercase">
          {fromTier.title} → {toTier.title}
        </p>
        <h2 className="rpg-engraved-title text-2xl font-black tracking-wide text-[#F8FAFC] uppercase">
          {toTier.title}
        </h2>
        <span className="text-xs font-black text-[#67E8F9] tabular-nums">
          {rp.toLocaleString()} RP
        </span>
        <p className="mt-1 rounded-xl px-3 py-1.5 bg-[#120A2A] border border-[#8B5CF6]/45 text-[11px] font-bold text-[#E9D5FF] max-w-[290px]">
          {toTier.unlockPerk}
        </p>
      </div>

      <button
        type="button"
        data-testid="dismiss-rank-transition-btn"
        onClick={onDismiss}
        className={`w-full max-w-[260px] h-11 rounded-2xl text-xs font-black tracking-[0.18em] uppercase cursor-pointer active:scale-95 ${
          isPromo
            ? 'bg-gradient-to-r from-[#F59E0B] via-[#FEF3C7] to-[#D97706] text-[#1A0D02]'
            : 'bg-[#1D0B38] border border-[#FCA5A5]/60 text-[#FECACA]'
        }`}
      >
        {isPromo ? 'ACCEPT NEW RANK' : 'ACKNOWLEDGE'}
      </button>
    </div>
  );
};
