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
  type ShadowCard,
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
import { CardDetailModal } from './CardDetailModal';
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
  const [inspectedCardId, setInspectedCardId] = useState<string | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);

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
      ? 'radial-gradient(circle, rgba(255, 246, 233, 0.85) 0%, transparent 72%)'
      : activeRole === 'STRIKE'
        ? 'radial-gradient(circle, rgba(242, 107, 122, 0.9) 0%, transparent 72%)'
        : activeRole === 'GUARD'
          ? 'radial-gradient(circle, rgba(107, 203, 239, 0.9) 0%, transparent 72%)'
          : 'radial-gradient(circle, rgba(61, 220, 151, 0.9) 0%, transparent 72%)';
  const pedestalCausticB =
    activeCard.rarity === 'SHADOW'
      ? 'radial-gradient(circle, rgba(184, 169, 201, 0.78) 0%, transparent 72%)'
      : activeRole === 'STRIKE'
        ? 'radial-gradient(circle, rgba(245, 185, 74, 0.88) 0%, transparent 72%)'
        : activeRole === 'GUARD'
          ? 'radial-gradient(circle, rgba(61, 220, 151, 0.85) 0%, transparent 72%)'
          : 'radial-gradient(circle, rgba(245, 185, 74, 0.85) 0%, transparent 72%)';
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
          className="h-8 px-3.5 rounded-full bg-[#2B2134] border border-[#FFF6E9]/20 text-xs font-bold text-[#FFF6E9] cursor-pointer active:scale-95"
        >
          Close
        </button>

        <div className="h-8 px-3.5 rounded-full bg-[#2B2134] border border-[#F5B94A]/45 flex items-center gap-1.5">
          <span className="w-2 h-2 rotate-45 bg-[#FFD479]" aria-hidden="true" />
          <span className="text-xs font-black text-[#FFF6E9] tabular-nums">
            {getRankTierInfo(player.rank).shortLabel} · {player.rp} RP
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNotice('Invite link copied!')}
          className="h-8 px-3.5 rounded-full bg-[#2B2134] border border-[#FFF6E9]/20 text-xs font-bold text-[#FFF6E9] cursor-pointer active:scale-95"
        >
          Invite
        </button>
      </header>

      {/* Scrollable Body for Current Deck + Carousel + Collectible Vault List */}
      <div
        data-scrollable="true"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3.5 pb-3 flex flex-col gap-2.5"
      >
        {/* 2) CURRENT DECK PANEL (5 horizontal collectible slot sockets + Let's Clash CTA) */}
        <section
          aria-label="Current Deck"
          className="vault-deck-tray shrink-0 rounded-[22px] p-2.5 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-[#FFF6E9] tracking-tight">Current Deck</h2>
              <span className="text-[11px] font-extrabold text-[#3DDC97] tabular-nums">
                {equippedCount}/{MAX_DECK_SLOTS}
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenArena}
              className="h-8 px-3.5 rounded-full border-t border-[#FFF6E9]/60 border-b-2 border-[#166549] text-[11px] font-black text-[#141117] uppercase tracking-wide cursor-pointer active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #3DDC97 0%, #2ABF84 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.48), 2px 3px 0 rgba(10,8,14,0.88)',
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
                        ? 'linear-gradient(155deg, #2D2535 0%, #16111C 100%)'
                        : slotRole?.gradient
                      : 'linear-gradient(160deg, #1E1726 0%, #141117 100%)',
                    borderTop: isActiveCardInSlot
                      ? '1.5px solid #FFF6E9'
                      : isPreferredTarget
                        ? '1.5px solid #6BCBEF'
                        : slottedCard
                          ? `1px solid ${slotTheme?.metalTop ?? '#FFD479'}`
                          : '1px solid rgba(255, 246, 233, 0.16)',
                    borderLeft: isActiveCardInSlot
                      ? '1.5px solid #FFF6E9'
                      : isPreferredTarget
                        ? '1.5px solid #6BCBEF'
                        : slottedCard
                          ? `1px solid ${slotTheme?.accentHex ?? '#F5B94A'}`
                          : '1px solid rgba(184, 169, 201, 0.14)',
                    borderRight: '1px solid rgba(10, 8, 14, 0.85)',
                    borderBottom: '1.5px solid rgba(10, 8, 14, 0.94)',
                    boxShadow: slottedCard
                      ? isActiveCardInSlot
                        ? 'inset 0 1px 0 rgba(255,246,233,0.45), 2px 3px 0 rgba(10, 8, 14, 0.88)'
                        : 'inset 0 1px 0 rgba(255,246,233,0.28), 2px 3px 0 rgba(10, 8, 14, 0.8)'
                      : 'inset 2px 2px 0 rgba(10, 8, 14, 0.9), inset -1px -1px 0 rgba(255, 246, 233, 0.08)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 right-0 h-[14px]"
                    style={{
                      background: 'linear-gradient(172deg, rgba(255,246,233,0.16) 0%, transparent 100%)',
                    }}
                  />

                  {isPulsing && (
                    <span
                      key={pulsedSlot?.tick}
                      aria-hidden="true"
                      className="animate-slot-flash pointer-events-none absolute inset-0 rounded-xl border-2 border-[#FFF6E9] bg-[#3DDC97]/35"
                    />
                  )}

                  {slottedCard ? (
                    <>
                      <div className="relative z-10 w-full flex items-center justify-between px-0.5 leading-none">
                        <span className="text-[7px] font-black uppercase text-[#FFF6E9]/85">
                          {slottedCard.rarity === 'SHADOW' ? 'SHD' : `S${slotIdx + 1}`}
                        </span>
                        <span className="text-[9.5px] font-black text-[#FFF6E9] tabular-nums">
                          {slottedCard.atk}
                        </span>
                      </div>
                      <CardMiniCrestSvg
                        name={slottedCard.artSourceName ?? slottedCard.name}
                        special={slottedCard.special}
                        rarity={slottedCard.rarity}
                        className="relative z-10 w-[20px] h-[20px] shrink-0"
                      />
                      <span className="relative z-10 text-[7.5px] font-extrabold text-[#FFF6E9]/95 truncate max-w-full leading-none">
                        {slottedCard.name.split(' ')[0]}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="mt-1 text-base font-black text-[#B8A9C9]/55 leading-none">+</span>
                      <span className="text-[7px] font-bold text-[#B8A9C9]/55 uppercase leading-none">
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

        {/* 4) ACTIVE CARD INSPECT / EQUIP / BURN / REPAIR / SACRIFICE */}
        <div className="shrink-0 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <CardRarityGem rarity={activeCard.rarity} className="w-3.5 h-3.5 shrink-0" />
              <span className="text-xs font-black text-[#FFF6E9] truncate">{activeCard.name}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-extrabold uppercase" style={{ color: activeTheme.metalTop }}>
                {activeCard.rarity} · {activeCard.special}
              </span>
              <button
                type="button"
                data-testid="deck-inspect-active-btn"
                onClick={() => setInspectedCardId(activeCard.id)}
                className="rounded-full px-2.5 py-0.5 bg-[#2B2134] border border-[#FFF6E9]/25 text-[9.5px] font-black text-[#FFD479] uppercase cursor-pointer active:scale-95"
              >
                Inspect
              </button>
            </div>
          </div>

          <button
            type="button"
            data-testid="carousel-equip-toggle"
            onClick={() => handleEquipForCard(activeCard.id)}
            className="df-liquid-row w-full h-11 rounded-[18px] px-4 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform"
            style={
              isEquipped
                ? {
                    background:
                      'linear-gradient(135deg, rgba(61, 220, 151, 0.34) 0%, rgba(245, 185, 74, 0.28) 58%, #1C1524 100%)',
                    borderTop: '1.5px solid #3DDC97',
                    borderLeft: '1px solid #FFD479',
                    borderRight: '1px solid rgba(255, 212, 121, 0.45)',
                    borderBottom: '1.5px solid rgba(61, 220, 151, 0.65)',
                  }
                : isShadowReplace || allSlotsFull
                  ? {
                      background:
                        'linear-gradient(135deg, rgba(245, 185, 74, 0.38) 0%, rgba(242, 107, 122, 0.32) 62%, #1C1524 100%)',
                      borderTop: '1.5px solid #FFD479',
                      borderLeft: '1px solid #FFF6E9',
                      borderRight: '1px solid rgba(242, 107, 122, 0.5)',
                      borderBottom: '1.5px solid rgba(245, 185, 74, 0.45)',
                    }
                  : {
                      background:
                        'linear-gradient(135deg, #4E3268 0%, #312142 56%, #1D1526 100%)',
                      borderTop: '1.5px solid #FFF6E9',
                      borderLeft: '1px solid #FFD479',
                      borderRight: '1px solid rgba(184, 169, 201, 0.45)',
                      borderBottom: '1.5px solid rgba(245, 185, 74, 0.44)',
                    }
            }
          >
            {isEquipped && <CheckRuneIcon className="w-4.5 h-4.5 text-[#FFD479]" />}
            <span className="text-xs font-black tracking-[0.16em] uppercase text-[#FFF6E9]">
              {isEquipped
                ? 'UNEQUIP'
                : isShadowReplace
                  ? 'REPLACE SLOT'
                  : allSlotsFull
                    ? 'SWAP SLOT'
                    : 'EQUIP CARD'}
            </span>
            <span className="text-[10px] font-bold text-[#FFF6E9]/85">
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
            className="df-liquid-row w-full h-9 rounded-xl px-3 flex items-center justify-between text-[10.5px] font-black tracking-[0.14em] text-[#FFD479] uppercase cursor-pointer disabled:opacity-45 active:scale-[0.98]"
            style={{
              background:
                'linear-gradient(145deg, #33223A 0%, #24192C 54%, #1A1420 100%)',
              borderTop: '1px solid rgba(255, 246, 233, 0.4)',
              borderLeft: '1px solid rgba(255, 212, 121, 0.36)',
              borderRight: '1px solid rgba(184, 169, 201, 0.35)',
              borderBottom: '1.5px solid rgba(242, 107, 122, 0.42)',
            }}
          >
            <span>
              {activeCard.rarity === 'SHADOW'
                ? 'FROZEN -20% (NO UPGRADE)'
                : (activeCard.upgradeLevel ?? 0) >= MAX_CARD_UPGRADE_LEVEL
                  ? 'MAX UPGRADE REACHED'
                  : 'BURN TO UPGRADE'}
            </span>
            <span className="text-[9.5px] font-extrabold text-[#B8A9C9] tabular-nums">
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
              className="w-full h-9 rounded-xl px-3 flex items-center justify-between text-[10.5px] font-black tracking-[0.12em] text-[#141117] uppercase cursor-pointer disabled:opacity-45 active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, #3DDC97 0%, #2ABF84 62%, #6BCBEF 100%)',
                borderTop: '1px solid #FFF6E9',
                borderLeft: '1px solid #3DDC97',
                borderRight: '1px solid #2ABF84',
                borderBottom: '2px solid #134E3A',
                boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.45), 2px 3px 0 rgba(10,8,14,0.85)',
              }}
            >
              <span>
                {repairingCardId === activeCard.id
                  ? 'REPAIRING...'
                  : `REPAIR CARD (${activeCurrentHp}/${activeMaxHp} HP)`}
              </span>
              <span className="inline-flex items-center gap-1 text-[9.5px] font-black text-[#141117] tabular-nums">
                <CoreCoinIcon className="w-3.5 h-3.5" />
                {activeRepairCost} CORES
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={deck.length <= 1 || Boolean(tearingCardId)}
            onClick={() => setTearingCardId(activeCard.id)}
            className="w-full rounded-xl rpg-reliquary-tablet h-9 px-2.5 flex items-center justify-center gap-1.5 text-[10px] font-black text-[#FF8FA3] cursor-pointer disabled:opacity-40 active:scale-[0.98]"
          >
            <CoreCoinIcon className="w-[18px] h-[18px] shrink-0" />
            <span className="truncate">
              {isTearingActive
                ? 'TEARING...'
                : `SACRIFICE +${activeCard.rarity === 'SHADOW' ? 35 : 25}`}
            </span>
          </button>
        </div>

        {/* 5) CARD COLLECTION STACK */}
        <section aria-label="Card Collection" className="shrink-0 flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-xs font-black tracking-wide text-[#FFF6E9] uppercase">
              Card Collection
            </h3>
            <span className="text-[10px] font-bold text-[#FFD479]">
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
                ? 'linear-gradient(155deg, #2D2535 0%, #16111C 100%)'
                : card.rarity === 'LEGENDARY'
                  ? 'linear-gradient(155deg, #F5B94A 0%, #D97724 100%)'
                  : card.rarity === 'MYTHIC' || card.rarity === 'EPIC'
                    ? 'linear-gradient(155deg, #744496 0%, #44245C 60%, #2A163A 100%)'
                    : role === 'STRIKE'
                      ? 'linear-gradient(155deg, #C84B5A 0%, #7C2434 100%)'
                      : role === 'GUARD'
                        ? 'linear-gradient(155deg, #3B82B6 0%, #1E4870 100%)'
                        : 'linear-gradient(155deg, #2ABF84 0%, #166549 100%)';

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
                  className={`wallet-stack-card relative w-full rounded-[18px] p-2.5 pb-4 flex items-center justify-between gap-2 text-left cursor-pointer active:scale-[0.99] transition-transform ${
                    idx > 0 ? '-mt-2.5' : ''
                  } ${inDeck ? 'ring-1.5 ring-[#3DDC97]' : ''}`}
                  style={{
                    zIndex: idx + 1,
                    background: rowGlassBg,
                    borderBottom: `2.5px solid ${inDeck ? '#3DDC97' : isShadow ? '#141117' : 'rgba(10,8,14,0.8)'}`,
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
                        <span className={`text-[13px] font-black truncate ${isLegRow ? 'text-[#141117]' : 'text-[#FFF6E9]'}`}>
                          {card.name}
                        </span>
                        {card.penaltyTag && (
                          <span className="rounded-md px-1.5 py-[1px] bg-[#9E2A3B] border border-[#FF8FA3]/70 text-[7.5px] font-black text-[#FFF6E9] whitespace-nowrap">
                            {card.penaltyTag}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className="rounded px-1 py-[0.5px] text-[7.5px] font-black uppercase tracking-wider shrink-0"
                          style={{
                            backgroundColor: isShadow ? '#F26B7A' : isLegRow ? '#141117' : roleTheme.badgeBg,
                            color: isShadow ? '#FFF6E9' : isLegRow ? '#FFD479' : roleTheme.badgeText,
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
                                    ? 'bg-[#6BCBEF] border border-[#FFF6E9]'
                                    : 'bg-[#141117] border border-[#B8A9C9]/60'
                                }`}
                              />
                            ))}
                          </span>
                        )}
                        <p className={`text-[10px] font-bold truncate ${isLegRow ? 'text-[#141117]/80' : 'text-[#FFF6E9]/85'}`}>
                          {getCardEffectText(card.special, card.rarity, card.mythicPenalty)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Bold DEF | ATK | HP + Equipped Status */}
                  <div className="shrink-0 flex items-center gap-2">
                    <div className="flex items-center gap-1.5 text-center tabular-nums">
                      <div>
                        <span className={`block text-[13px] font-black leading-none ${isLegRow ? 'text-[#141117]' : 'text-[#FFF6E9]'}`}>{card.def}</span>
                        <span className={`text-[6.5px] font-bold uppercase ${isLegRow ? 'text-[#141117]/75' : 'text-[#FFF6E9]/75'}`}>DEF</span>
                      </div>
                      <div>
                        <span className={`block text-[13px] font-black leading-none ${isLegRow ? 'text-[#141117]' : 'text-[#FFF6E9]'}`}>{card.atk}</span>
                        <span className={`text-[6.5px] font-bold uppercase ${isLegRow ? 'text-[#141117]/75' : 'text-[#FFF6E9]/75'}`}>ATK</span>
                      </div>
                      <div>
                        <span
                          className={`block text-[13px] font-black leading-none ${
                            isDamagedRow
                              ? 'text-[#FF8FA3]'
                              : isLegRow
                                ? 'text-[#141117]'
                                : 'text-[#FFD479]'
                          }`}
                        >
                          {isDamagedRow ? `${hpVal}/${maxHpVal}` : hpVal}
                        </span>
                        <span className={`text-[6.5px] font-bold uppercase ${isLegRow ? 'text-[#141117]/80' : 'text-[#FFD479]/80'}`}>
                          {isDamagedRow ? 'DMG' : 'HP'}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-wider whitespace-nowrap ${
                        inDeck
                          ? 'bg-[#3DDC97] text-[#141117] border border-[#FFF6E9]/80'
                          : isLegRow
                            ? 'bg-[#141117]/85 text-[#FFD479] border border-[#141117]'
                            : 'bg-[#141117]/55 text-[#FFF6E9]/90 border border-[#FFF6E9]/25'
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
          className="absolute inset-0 z-50 bg-[#141117]/95 p-4 flex items-center justify-center animate-window-enter"
        >
          <div className="df-liquid-panel w-full rounded-[24px] p-4 flex flex-col gap-3">
            <div className="text-center">
              <p className="text-xs font-black tracking-[0.18em] text-[#FFD479] uppercase">
                DECK FULL (5/5) — REPLACE WHICH SLOT?
              </p>
              <p className="mt-1 text-xs font-bold text-[#FFF6E9]">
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
                    className="df-liquid-row rounded-xl h-10 px-3 flex items-center justify-between text-xs font-black text-[#FFF6E9] cursor-pointer active:scale-[0.98]"
                    style={{
                      background: 'linear-gradient(155deg, #2D2337 0%, #1A1420 100%)',
                      border: '1px solid rgba(255, 246, 233, 0.22)',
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
                    <span className="text-[10px] text-[#FFD479] uppercase">SWAP</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSwapSlotCardId(null)}
              className="h-10 rounded-full bg-[#2B2134] border border-[#FFF6E9]/25 text-xs font-black tracking-wider text-[#FFF6E9] uppercase cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* WARM COLLECTOR CARD BURNER TRAY */}
      {burnerTargetCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Card Burning Upgrade Tray"
          data-testid="burner-tray"
          className="absolute inset-0 z-50 bg-[#141117] p-3 flex flex-col justify-between gap-2 animate-window-enter overflow-hidden"
        >
          {/* Header */}
          <div className="shrink-0 flex items-center justify-between border-b border-[#F5B94A]/35 pb-1.5">
            <div className="min-w-0">
              <p className="text-[11px] font-black tracking-[0.16em] text-[#FFD479] uppercase">
                CARD BURNER TRAY
              </p>
              <p className="text-[9.5px] font-bold text-[#B8A9C9] truncate">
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
          <div className="df-liquid-panel shrink-0 rounded-[20px] p-2 flex items-center gap-2.5 relative overflow-hidden">
            {recentBurnAshFx && (
              <div
                aria-hidden="true"
                data-testid="burn-ash-confirmation-fx"
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#141117]/80 animate-ash-shatter"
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
                          ? 'linear-gradient(155deg, #2D2535 0%, #16111C 100%)'
                          : isSelected
                            ? 'linear-gradient(155deg, #4E3268 0%, #2B1D3B 65%, #1A1420 100%)'
                            : 'linear-gradient(155deg, #261C2F 0%, #18131E 100%)',
                      border: isSelected
                        ? '2px solid #FFD479'
                        : `1.5px solid ${fodder.rarity === 'SHADOW' ? '#B8A9C9' : roleTheme.borderTop}`,
                    }}
                  >
                    {/* Mini card face window */}
                    <div
                      className="relative w-full h-[66px] rounded-lg overflow-hidden border border-[#141117]"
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

                      <span className="absolute top-1 left-1 rounded px-1 py-[1px] bg-[#141117]/85 border border-[#FFD479]/70 text-[8px] font-black text-[#FFD479] tabular-nums">
                        +{gainPct}% STAT
                      </span>

                      {equippedIdx >= 0 && (
                        <span className="absolute bottom-1 left-1 rounded px-1 py-[1px] bg-[#3DDC97] border border-[#FFF6E9]/80 text-[7.5px] font-black text-[#141117]">
                          S{equippedIdx + 1}
                        </span>
                      )}

                      <span className="absolute top-1 right-1 flex items-center justify-center">
                        {isSelected ? (
                          <span className="w-5 h-5 rounded-full bg-[#FFD479] border border-[#78350F] flex items-center justify-center">
                            <CheckRuneIcon className="w-3.5 h-3.5 text-[#141117]" />
                          </span>
                        ) : (
                          <CardRarityGem rarity={fodder.rarity} className="w-4 h-4" />
                        )}
                      </span>

                      <span className="absolute bottom-1 right-1 flex items-center gap-[1.5px] rounded px-1 py-[1px] bg-[#141117]/75">
                        {Array.from({ length: starCount }).map((_, si) => (
                          <span key={si} className="block w-1.5 h-1.5 rotate-45 bg-[#FFD479]" />
                        ))}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1 px-0.5">
                      <span className="text-[10.5px] font-black text-[#FFF6E9] truncate">{fodder.name}</span>
                      <span className="text-[7.5px] font-extrabold uppercase shrink-0" style={{ color: theme.metalTop }}>
                        {fodder.rarity}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-0.5 text-[8.5px] font-bold text-[#B8A9C9] tabular-nums">
                      <span>A{fodder.atk} · D{fodder.def} · H{getCardDisplayHp(fodder)}</span>
                      {!check.allowed && (
                        <span className="text-[7px] font-black text-[#FF8FA3] uppercase truncate max-w-[54px]">
                          {burnerTargetCard.rarity === 'LEGENDARY' ? 'LEG/MYTH' : 'LOCKED'}
                        </span>
                      )}
                    </div>

                    {isBurningThis && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#141117]/55">
                        <BurnAshShatterSvg className="w-16 h-20" />
                      </div>
                    )}
                  </button>
                );
              })}
          </div>

          {/* Step D: Bottom Confirm Bar */}
          <div className="shrink-0 flex flex-col gap-1.5 pt-1 border-t border-[#FFF6E9]/10">
            <div className="flex items-center justify-between text-[9px] font-bold px-0.5 tabular-nums">
              <span className="text-[#B8A9C9]">
                {burnerPreview?.allowed
                  ? `Projected Total Gain:`
                  : 'Permanent destruction — cannot be undone'}
              </span>
              {burnerPreview?.allowed && (
                <span className="text-[#3DDC97] font-black">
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
                className="col-span-1 h-11 rounded-2xl bg-[#2B2134] border border-[#FFF6E9]/25 text-[11px] font-black tracking-[0.12em] text-[#FFF6E9] uppercase cursor-pointer disabled:opacity-40 active:scale-[0.98]"
              >
                CANCEL
              </button>
              <button
                type="button"
                data-testid="confirm-burn-btn"
                disabled={!burnerPreview?.allowed || burningFodderIds.length > 0}
                onClick={handleConfirmBurn}
                className="col-span-2 h-11 rounded-2xl bg-gradient-to-r from-[#F5B94A] via-[#F26B7A] to-[#B65F94] border border-[#FFF6E9]/85 text-[11px] font-black tracking-[0.12em] text-[#141117] uppercase cursor-pointer disabled:opacity-40 active:scale-[0.98]"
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

      {(() => {
        const inspectedCard: ShadowCard | undefined = inspectedCardId
          ? deck.find((c) => c.id === inspectedCardId)
          : undefined;
        if (!inspectedCard) return null;
        return (
          <CardDetailModal
            card={inspectedCard}
            player={player}
            busy={detailBusy}
            onClose={() => setInspectedCardId(null)}
            onToggleDeck={async (cid) => {
              setDetailBusy(true);
              try {
                await handleEquipForCard(cid);
              } finally {
                setDetailBusy(false);
              }
            }}
          />
        );
      })()}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* COLLECTIBLE PROFILE DOSSIER                                        */
/* ------------------------------------------------------------------ */

const RARITY_SCORE: Record<ShadowCard['rarity'], number> = {
  LEGENDARY: 600,
  SHADOW: 520,
  MYTHIC: 440,
  EPIC: 400,
  RARE: 240,
  COMMON: 120,
};

const ProfileStatusWindow: React.FC<{
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  onOpenWindow: (win: ActiveWindow) => void;
  onClose: () => void;
  onNotice: (msg: NoticeInput) => void;
}> = ({ player, setPlayer, onOpenWindow, onClose, onNotice }) => {
  const [ladderPreviewOpen, setLadderPreviewOpen] = useState(false);
  const [showAllRivals, setShowAllRivals] = useState(false);
  const [showAllAchievements, setShowAllAchievements] = useState(false);
  const [inspectedCardId, setInspectedCardId] = useState<string | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);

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

  const bestCard = player.deck.length > 0
    ? [...player.deck].sort((a, b) => {
        const sa =
          RARITY_SCORE[a.rarity] +
          a.atk * 14 +
          a.def * 10 +
          getCardMaxHp(a) * 4 +
          (a.upgradeLevel ?? 0) * 18;
        const sb =
          RARITY_SCORE[b.rarity] +
          b.atk * 14 +
          b.def * 10 +
          getCardMaxHp(b) * 4 +
          (b.upgradeLevel ?? 0) * 18;
        return sb - sa;
      })[0]
    : undefined;

  const recentRivals = player.recentRivals ?? [];
  const visibleRivals = showAllRivals ? recentRivals : recentRivals.slice(0, 4);

  const achievements = [
    {
      id: 'first-blood',
      label: 'First Blood',
      desc: 'Win 1 Arena duel',
      unlocked: player.wins >= 1,
      accent: '#F26B7A',
    },
    {
      id: 'arena-striker',
      label: 'Arena Striker',
      desc: 'Reach 5+ total wins',
      unlocked: player.wins >= 5,
      accent: '#F5B94A',
    },
    {
      id: 'streak-master',
      label: 'Streak Master',
      desc: 'Hit 3+ win streak',
      unlocked: player.streak >= 3,
      accent: '#FFD479',
    },
    {
      id: 'deck-collector',
      label: 'Vault Keeper',
      desc: 'Collect 8+ cards',
      unlocked: player.deck.length >= 8,
      accent: '#6BCBEF',
    },
    {
      id: 'rank-awakened',
      label: 'Rank Awakened',
      desc: 'Reach D-Rank+',
      unlocked: rankIdx >= getRankOrderIndex('D'),
      accent: '#3DDC97',
    },
    {
      id: 'shadow-tamer',
      label: 'Shadow Tamer',
      desc: 'Own a Shadow card',
      unlocked: player.deck.some((c) => c.rarity === 'SHADOW'),
      accent: '#B8A9C9',
    },
    {
      id: 'forge-smith',
      label: 'Forge Smith',
      desc: 'Upgrade a card rune',
      unlocked: player.deck.some((c) => (c.upgradeLevel ?? 0) > 0),
      accent: '#FF8FA3',
    },
    {
      id: 'pantheon-hopeful',
      label: 'Monarch Path',
      desc: 'Reach S-Rank or Ascended',
      unlocked: rankIdx >= getRankOrderIndex('S'),
      accent: '#F5B94A',
    },
  ];
  const unlockedAchCount = achievements.filter((a) => a.unlocked).length;
  const visibleAchievements = showAllAchievements ? achievements : achievements.slice(0, 4);

  const inspectedCard = inspectedCardId
    ? player.deck.find((c) => c.id === inspectedCardId)
    : undefined;

  return (
    <SystemWindow title="COLLECTOR PROFILE" theme="system" onClose={onClose}>
      {/* HERO DOSSIER CARD */}
      <div
        data-fall-panel="true"
        className="df-sculpted-tablet rounded-[22px] p-3 flex flex-col gap-2.5"
      >
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <div
              data-testid="profile-avatar-frame"
              className="w-[62px] h-[62px] rounded-full p-[3px] overflow-hidden"
              style={{
                background: eliteAuraActive
                  ? 'linear-gradient(145deg, #FFF6E9 0%, #F5B94A 52%, #F26B7A 100%)'
                  : 'linear-gradient(145deg, #FFF6E9 0%, #F5B94A 60%, #9E6830 100%)',
                boxShadow: '2px 3px 0 #141117',
              }}
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-[#1A1420] flex items-center justify-center">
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
                    className="w-[54px] h-[54px]"
                  />
                </div>
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#1C1524] border border-[#FFF6E9]/40 flex items-center justify-center shadow-[1px_2px_0_#141117]">
              <RankCrestShield rank={player.rank} className="w-4.5 h-4.5" />
            </span>
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <h2 className="rpg-engraved-title text-[19px] leading-none font-black tracking-tight text-[#FFF6E9] truncate">
              {player.username}
            </h2>
            <span className="self-start df-mini-well rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-[#FFD479] truncate max-w-full">
              {rankInfo.title} · {player.rp.toLocaleString()} RP
            </span>
            <p className="text-[10px] font-bold text-[#B8A9C9] tabular-nums leading-tight">
              Peak {peakLabel} · Est. {player.ladderRank}
            </p>
          </div>
        </div>

        {/* 4 CHUNKY STAT CAPSULES */}
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { label: 'Battles', val: totalGames, color: '#FFF6E9' },
            { label: 'Wins', val: player.wins, color: '#3DDC97' },
            { label: 'Win Rate', val: `${winRatePct}%`, color: '#6BCBEF' },
            { label: 'Streak', val: `x${player.streak}`, color: '#FFD479' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="df-mini-well rounded-xl py-1.5 px-1 flex flex-col items-center text-center"
            >
              <span
                className="text-[13.5px] leading-none font-black tabular-nums"
                style={{ color: stat.color }}
              >
                {stat.val}
              </span>
              <span className="mt-1 text-[8px] font-extrabold uppercase tracking-wider text-[#B8A9C9] leading-none">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* LIQUID RP BAR */}
      <div
        data-fall-panel="true"
        className="df-sculpted-tablet rounded-[20px] px-3 py-2 flex flex-col gap-1.5"
        aria-label={`Rank Points ${player.rp} toward ${nextThreshold ? nextThreshold.nextTitle : 'Pantheon'}`}
      >
        <div className="flex items-center justify-between gap-2 text-[9.5px] font-extrabold tracking-wider">
          <span className="text-[#B8A9C9] uppercase truncate">
            {nextThreshold ? `TO ${nextThreshold.nextTitle.toUpperCase()}` : 'ETERNAL PANTHEON CROWN'}
          </span>
          <span className="text-[#FFD479] tabular-nums shrink-0">
            {nextThreshold ? `${player.rp}/${nextThreshold.nextFloor} RP` : `${player.rp} RP`}
          </span>
        </div>

        <div className="df-liquid-channel relative h-[13px] w-full rounded-full p-[2px] overflow-hidden">
          <div
            className="rpg-bar-fill h-full w-full rounded-full relative"
            style={{
              transform: `scaleX(${rpScale})`,
              background: 'linear-gradient(90deg, #F26B7A 0%, #F5B94A 62%, #FFD479 100%)',
            }}
          />
          {rpScale > 0.14 && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[3.5px] h-[2.5px] w-[2.5px] rounded-full bg-[#FFF6E9]/85"
                style={{ left: `${Math.max(8, rpTipLeft - 14)}%` }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[3.5px] h-[2px] w-[2px] rounded-full bg-[#FFD479]/80"
                style={{ left: `${Math.max(6, rpTipLeft - 7)}%` }}
              />
            </>
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[2px] bottom-[2px] w-[5px] -translate-x-1/2 rounded-full bg-[#FFF6E9]"
            style={{ left: `${rpTipLeft}%` }}
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-12 px-1">
            {Array.from({ length: 12 }, (_, idx) => (
              <span key={idx} className="border-r border-[#141117]/45 last:border-r-0" />
            ))}
          </div>
        </div>
      </div>

      {/* BEST CARD SHOWCASE */}
      {bestCard && (
        <button
          type="button"
          data-testid="profile-best-card-btn"
          data-fall-panel="true"
          onClick={() => setInspectedCardId(bestCard.id)}
          className="df-sculpted-tablet rounded-[22px] p-3 flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.99] transition-transform relative overflow-hidden"
        >
          <div className="min-w-0 flex-1 flex flex-col gap-1.5 z-10">
            <div className="flex items-center gap-1.5">
              <span className="rounded-full px-2 py-0.5 bg-[#F5B94A]/20 border border-[#F5B94A]/60 text-[8.5px] font-black tracking-[0.14em] text-[#FFD479] uppercase">
                Best Card
              </span>
              {typeof bestCard.maxSupply === 'number' && (
                <span className="text-[9px] font-extrabold text-[#B8A9C9] tabular-nums">
                  {bestCard.existingCount ?? 1}/{bestCard.maxSupply}
                </span>
              )}
            </div>
            <h3 className="rpg-engraved-title text-[16px] font-black text-[#FFF6E9] truncate leading-tight">
              {bestCard.name}
            </h3>
            <p className="text-[10px] font-bold text-[#B8A9C9]">
              ATK {bestCard.atk} · DEF {bestCard.def} · HP {getCardDisplayHp(bestCard)}
            </p>
            <span className="text-[9.5px] font-extrabold text-[#6BCBEF]">
              Tap to inspect &amp; equip →
            </span>
          </div>

          <div className="relative shrink-0 pr-1 py-1">
            {/* Warm Radial Pedestal + Laurel Accent */}
            <svg
              viewBox="0 0 120 120"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 w-[112px] h-[124px]"
            >
              <circle cx="60" cy="60" r="48" fill="#F5B94A" fillOpacity="0.14" />
              <path
                d="M20 76 C14 58 20 38 36 26 M100 76 C106 58 100 38 84 26"
                stroke="#FFD479"
                strokeOpacity="0.55"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <div className="relative -rotate-[5deg]">
              <RpgCard
                cardId={bestCard.id}
                name={bestCard.name}
                rarity={bestCard.rarity}
                atk={bestCard.atk}
                def={bestCard.def}
                hp={getCardCurrentHp(bestCard)}
                maxHp={getCardMaxHp(bestCard)}
                special={bestCard.special}
                penaltyTag={bestCard.penaltyTag}
                mythicPenalty={bestCard.mythicPenalty}
                upgradeLevel={bestCard.upgradeLevel}
                starTier={bestCard.starTier}
                artSourceName={bestCard.artSourceName}
                artMotifKey={bestCard.artMotifKey}
                serialNumber={bestCard.serialNumber}
                existingCount={bestCard.existingCount}
                maxSupply={bestCard.maxSupply}
                livingCardArt={Boolean(player.livingCardArt)}
                size="slot"
              />
            </div>
          </div>
        </button>
      )}

      {/* RECENT RIVALS */}
      <div
        data-testid="profile-recent-rivals"
        data-fall-panel="true"
        className="df-sculpted-tablet rounded-[20px] p-2.5 flex flex-col gap-2"
      >
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-[10.5px] font-black tracking-[0.12em] text-[#FFF6E9] uppercase">
            Recent Rivals ({recentRivals.length})
          </span>
          {recentRivals.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllRivals((v) => !v)}
              className="text-[9.5px] font-extrabold text-[#FFD479] cursor-pointer"
            >
              {showAllRivals ? 'Show Less' : 'See All'}
            </button>
          )}
        </div>

        {recentRivals.length === 0 ? (
          <p className="text-[10px] font-semibold text-[#B8A9C9] px-1 py-1">
            No arena duels recorded yet — enter the Arena to face rivals!
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-1.5">
            {visibleRivals.map((rival) => (
              <div
                key={rival.id}
                className="df-mini-well rounded-xl py-1.5 px-1 flex flex-col items-center gap-1 text-center"
              >
                <div className="relative">
                  <div className="w-9 h-9 rounded-full bg-[#2B2134] border border-[#FFF6E9]/25 flex items-center justify-center text-[11px] font-black text-[#FFF6E9]">
                    {rival.name.replace('@', '').slice(0, 2).toUpperCase()}
                  </div>
                  <span className="absolute -bottom-1 -right-1">
                    <RankCrestShield rank={rival.rank} className="w-4 h-4" />
                  </span>
                </div>
                <span className="text-[8.5px] font-extrabold text-[#FFF6E9] truncate max-w-full leading-none">
                  {rival.name}
                </span>
                <span
                  className={`rounded-full px-1.5 py-[1px] text-[7.5px] font-black uppercase ${
                    rival.won
                      ? 'bg-[#3DDC97]/20 text-[#3DDC97] border border-[#3DDC97]/50'
                      : 'bg-[#F26B7A]/20 text-[#FF8FA3] border border-[#F26B7A]/50'
                  }`}
                >
                  {rival.won ? 'WIN' : 'LOSS'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ACHIEVEMENT ENAMEL PINS */}
      <div
        data-testid="profile-achievements"
        data-fall-panel="true"
        className="df-sculpted-tablet rounded-[20px] p-2.5 flex flex-col gap-2"
      >
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-[10.5px] font-black tracking-[0.12em] text-[#FFF6E9] uppercase">
            Achievements ({unlockedAchCount}/{achievements.length})
          </span>
          <button
            type="button"
            onClick={() => setShowAllAchievements((v) => !v)}
            className="text-[9.5px] font-extrabold text-[#FFD479] cursor-pointer"
          >
            {showAllAchievements ? 'Show Less' : 'See All'}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {visibleAchievements.map((ach) => (
            <div
              key={ach.id}
              title={ach.desc}
              className={`df-mini-well rounded-xl py-1.5 px-1 flex flex-col items-center gap-1 text-center ${
                ach.unlocked ? 'opacity-100' : 'opacity-45'
              }`}
            >
              <span
                className="w-8 h-8 rounded-full border-2 border-[#141117] flex items-center justify-center shadow-[1px_2px_0_#141117]"
                style={{
                  background: ach.unlocked
                    ? `linear-gradient(150deg, ${ach.accent} 0%, #231C2A 120%)`
                    : '#1A1420',
                }}
              >
                {ach.unlocked ? (
                  <TrophySolidIcon className="w-4 h-4 text-[#141117]" />
                ) : (
                  <LockedRunePadlockIcon className="w-3.5 h-3.5 text-[#B8A9C9]" />
                )}
              </span>
              <span className="text-[8px] font-black text-[#FFF6E9] leading-tight line-clamp-1">
                {ach.label}
              </span>
              <span className="text-[7px] font-bold text-[#B8A9C9] leading-none">
                {ach.unlocked ? 'Earned' : 'Locked'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ACTIVE SHADOW VESSEL */}
      <div
        data-fall-panel="true"
        className="df-sculpted-tablet rounded-[20px] px-2.5 py-2 flex items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-[56px] h-[46px] rounded-xl shrink-0 overflow-hidden bg-[#141117] relative"
            style={{
              boxShadow:
                'inset 0 2px 4px rgba(10,8,14,0.9), 0 1px 0 rgba(255,246,233,0.14)',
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
              <span className="text-[8px] font-black tracking-[0.14em] text-[#B8A9C9] uppercase">
                Active Shadow Vessel
              </span>
              <span className="rounded-md px-1.5 py-[1px] bg-[#2B2134] border border-[#FFF6E9]/25 text-[7.5px] font-black text-[#FFF6E9] whitespace-nowrap">
                SHADOW · {shadowRoleName}
              </span>
            </div>
            <p className="rpg-engraved-title text-[13px] font-black text-[#FFF6E9] truncate leading-tight">
              {activeShadow ? activeShadow.name : 'Unassigned'}
            </p>
            {activeShadow && (
              <p className="text-[9.5px] font-bold text-[#B8A9C9] tabular-nums leading-tight">
                ATK {activeShadow.atk} • DEF {activeShadow.def} • {activeShadow.special}
              </p>
            )}
          </div>
        </div>

        {activeShadow?.penaltyTag && (
          <span
            className="rounded-lg shrink-0 px-2 py-1 text-[8px] font-black tracking-wider text-[#FFF6E9] whitespace-nowrap border-t border-[#FF8FA3]/60 border-b border-[#591422]"
            style={{
              background: 'linear-gradient(175deg, #F26B7A 0%, #9E2A3B 100%)',
              boxShadow: '1px 2px 0 rgba(10,8,14,0.85)',
            }}
          >
            {activeShadow.penaltyTag}
          </span>
        )}
      </div>

      {/* RANK-UNLOCKED SLOTS & LIVING ART PASS */}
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
            className="df-sculpted-tablet rounded-[18px] px-2.5 py-1.5 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {slot.kind === 'chain' ? (
                <LockedRuneChainMedallion unlocked={slot.unlocked} className="w-8 h-8 shrink-0" />
              ) : (
                <AuraRingEmblemIcon unlocked={slot.unlocked} className="w-8 h-8 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold text-[#FFF6E9] truncate">
                  {slot.label}
                </p>
                <p
                  className={`text-[8.5px] font-bold tracking-wider uppercase ${
                    slot.unlocked ? 'text-[#FFD479]' : 'text-[#B8A9C9]'
                  }`}
                >
                  {slot.title} {slot.unlocked ? '· UNLOCKED' : '· SEALED'}
                </p>
              </div>
            </div>
            {slot.unlocked && <CheckRuneIcon className="w-4 h-4 shrink-0 text-[#FFD479]" />}
          </div>
        ))}

        <div
          data-testid="profile-living-art-status"
          className="df-sculpted-tablet rounded-[18px] px-2.5 py-1.5 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AuraRingEmblemIcon unlocked={isLivingCardArtActive(player)} className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10.5px] font-extrabold text-[#FFF6E9] truncate">
                Living Card Art Pass (30-Day)
              </p>
              <p
                className={`text-[8.5px] font-bold tracking-wider uppercase ${
                  isLivingCardArtActive(player) ? 'text-[#3DDC97]' : 'text-[#B8A9C9]'
                }`}
              >
                {isLivingCardArtActive(player)
                  ? formatLivingArtExpiry(player.livingCardArtExpiresAt).label
                  : 'INACTIVE · RENEW IN STORE'}
              </p>
            </div>
          </div>
          {isLivingCardArtActive(player) ? (
            <CheckRuneIcon className="w-4 h-4 shrink-0 text-[#3DDC97]" />
          ) : (
            <button
              type="button"
              onClick={() => onOpenWindow({ type: 'store' })}
              className="rounded-lg px-2 py-0.5 bg-[#3B2B49] border border-[#FFD479]/60 text-[8.5px] font-black text-[#FFD479] uppercase cursor-pointer active:scale-95 shrink-0"
            >
              Store
            </button>
          )}
        </div>
      </div>

      {/* QUICK DECK SHORTCUT + TREASURY CORES */}
      <div
        data-fall-panel="true"
        className="px-1 flex items-center justify-between gap-2"
      >
        <div className="df-mini-well rounded-full px-2.5 py-1 flex items-center gap-1.5">
          <CoreCoinIcon className="w-4 h-4 shrink-0" />
          <span className="text-xs font-black text-[#FFF6E9] tabular-nums">{player.cores}</span>
          <span className="text-[9px] font-extrabold tracking-wider text-[#B8A9C9]">TREASURY</span>
        </div>

        <button
          type="button"
          data-testid="profile-open-deck-btn"
          onClick={() => onOpenWindow({ type: 'deck' })}
          className="df-sculpted-tablet rounded-full px-3 py-1 flex items-center gap-1.5 text-[10px] font-black text-[#FFD479] cursor-pointer active:scale-95"
        >
          <ShadowDeckEmblem className="w-3.5 h-3.5 shrink-0" />
          <span>Deck {equippedCount}/5</span>
        </button>
      </div>

      {/* EXPANDABLE S-RANK LADDER & PANTHEON PILL */}
      <div data-fall-panel="true" className="flex flex-col gap-1.5">
        <button
          type="button"
          data-testid="open-ladder-btn"
          aria-expanded={ladderPreviewOpen}
          onClick={() => setLadderPreviewOpen((v) => !v)}
          className="df-sculpted-tablet w-full h-9 px-3 rounded-[18px] flex items-center justify-between gap-2 text-[10px] font-black tracking-[0.12em] text-[#FFD479] uppercase cursor-pointer active:scale-[0.985]"
        >
          <span className="truncate">
            S-RANK LADDER &amp; PANTHEON (S{player.seasonNumber} D{player.seasonDay}/{player.seasonTotalDays})
          </span>
          <span className="text-[11px] text-[#FFD479] shrink-0">
            {ladderPreviewOpen ? '▲' : '▼'}
          </span>
        </button>

        {ladderPreviewOpen && (
          <div className="df-sculpted-tablet rounded-[18px] p-2.5 flex flex-col gap-2 animate-window-enter">
            <div className="flex items-center justify-between text-[9.5px] font-extrabold text-[#B8A9C9]">
              <span>TOP S-RANK MONARCHS</span>
              <span className="text-[#FFD479] tabular-nums">Your Est. {player.ladderRank}</span>
            </div>
            <div className="flex flex-col gap-1">
              {topContenders.map((row, idx) => (
                <div
                  key={row.username}
                  className="df-mini-well rounded-xl px-2.5 py-1 flex items-center justify-between text-[10px] font-bold"
                >
                  <span className="text-[#FFF6E9] truncate">
                    #{idx + 1} {row.username}
                  </span>
                  <span className="text-[#FFD479] tabular-nums shrink-0">
                    {row.rp.toLocaleString()} RP
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              data-testid="open-full-ladder-btn"
              onClick={() => onOpenWindow({ type: 'ladder' })}
              className="w-full h-8 rounded-xl bg-gradient-to-r from-[#F5B94A] via-[#F26B7A] to-[#B65F94] text-[10px] font-black tracking-[0.14em] text-[#141117] uppercase cursor-pointer active:scale-95"
            >
              Open Full S-Rank &amp; Pantheon
            </button>
          </div>
        )}
      </div>

      {inspectedCard && (
        <CardDetailModal
          card={inspectedCard}
          player={player}
          busy={detailBusy}
          onClose={() => setInspectedCardId(null)}
          onToggleDeck={async (cid) => {
            setDetailBusy(true);
            try {
              const res = await updateServerDeckSlot({
                action: 'toggle',
                cardId: cid,
                currentPlayer: player,
              });
              setPlayer(res.player);
              if (res.message) onNotice(res.message);
            } catch (err) {
              onNotice(err instanceof Error ? err.message : 'Unable to update deck slot.');
            } finally {
              setDetailBusy(false);
            }
          }}
        />
      )}
    </SystemWindow>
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
          <div className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.16em] text-[#B8A9C9]">
            <span className="text-[#FFD479] font-black">GATE-03</span>
            <span aria-hidden="true">•</span>
            <span className="tabular-nums">
              DAY {player.scenarioDay} / {player.scenarioTotalDays}
            </span>
          </div>

          <h2 className="rpg-engraved-title text-[24px] leading-none font-black tracking-[0.06em] text-[#FFF6E9] uppercase">
            {player.scenarioTitle}
          </h2>
          <div className="rpg-energy-divider w-44" aria-hidden="true" />

          <div className="rounded-xl rpg-reliquary-tablet mt-1 px-4 py-2">
            <p className="text-xs font-extrabold tracking-wide text-[#FFD479]">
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
                  ? 'bg-gradient-to-r from-[#F26B7A] to-[#F5B94A] border-[#FFF6E9]/70'
                  : 'bg-[#141117] border-[#B8A9C9]/25'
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
            className="rounded-xl rpg-reliquary-tablet h-11 px-3 flex items-center justify-center gap-2 text-xs font-black text-[#FFD479] disabled:opacity-40 cursor-pointer"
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
            className="rounded-2xl relative overflow-hidden w-full h-12 bg-gradient-to-r from-[#F5B94A] via-[#F26B7A] to-[#D97724] border border-[#FFF6E9]/45 text-sm font-black tracking-[0.16em] text-[#141117] uppercase cursor-pointer active:scale-[0.98] transition-transform"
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
    return (
      <ProfileStatusWindow
        player={player}
        setPlayer={setPlayer}
        onOpenWindow={onOpenWindow}
        onClose={onClose}
        onNotice={onNotice}
      />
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
        className="rpg-contain absolute inset-0 bottom-[58px] z-40 flex flex-col overflow-hidden animate-window-enter select-none bg-[#141117]"
      >
        <header className="shrink-0 px-3.5 pt-2.5 pb-2 border-b border-[#FFF6E9]/10 flex items-center justify-between gap-2 bg-[#231C2A]">
          <div className="flex items-center gap-2 min-w-0">
            <TrophySolidIcon className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h1 className="rpg-engraved-title text-sm font-black tracking-[0.12em] text-[#FFF6E9] uppercase truncate">
                SEASON {player.seasonNumber} • DAY {player.seasonDay}/{player.seasonTotalDays}
              </h1>
              <p className="text-[9.5px] font-bold text-[#FFD479] truncate">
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
                ? 'bg-[#362642] border-[#F5B94A] text-[#FFD479]'
                : 'bg-[#1D1624] border-[#FFF6E9]/15 text-[#B8A9C9]'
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
                ? 'bg-[#1F2C38] border-[#6BCBEF] text-[#FFF6E9]'
                : 'bg-[#1D1624] border-[#FFF6E9]/15 text-[#B8A9C9]'
            }`}
          >
            PANTHEON GODS
          </button>
        </div>

        {/* Ascension Eligible Banner & Decision Modal */}
        {eligible && (
          <div
            data-testid="ascension-eligible-modal"
            className="shrink-0 mx-3.5 mt-2 rounded-2xl p-3 bg-gradient-to-br from-[#3C2538] via-[#2B1B2E] to-[#3B2614] border border-[#F5B94A] flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-black tracking-[0.18em] text-[#FFD479] uppercase">
                ASCENSION ELIGIBLE
              </span>
              <span className="text-[9px] font-bold text-[#6BCBEF]">SEASON FINALE</span>
            </div>
            <p className="text-[11.5px] font-extrabold text-[#FFF6E9] leading-snug">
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
                className="h-9 rounded-xl bg-gradient-to-r from-[#F5B94A] to-[#FFD479] text-[#141117] text-[10px] font-black uppercase tracking-wider cursor-pointer active:scale-95"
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
                className="h-9 rounded-xl bg-[#2B2134] border border-[#FFF6E9]/25 text-[#B8A9C9] text-[10px] font-black uppercase tracking-wider cursor-pointer active:scale-95"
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
              <div className="rounded-xl px-3 py-2 bg-[#231C2A] border border-[#F5B94A]/35 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-[#B8A9C9]">
                  {player.rp >= 5000
                    ? 'Top 50 S-Rank Monarch Eligible at Season End.'
                    : `Reach 5,000 RP (S-Rank) for Global Ladder (${Math.max(0, 5000 - player.rp)} RP needed).`}
                </span>
                <span className="shrink-0 text-[9.5px] font-black text-[#FFD479] tabular-nums">
                  Gods: {player.seasonNewGodsAscended ?? 0}/{SEASON_NEW_GODS_CAP}
                </span>
              </div>

              {sRankBoard.map((entry, idx) => (
                <div
                  key={`${entry.username}-${idx}`}
                  data-testid={entry.isPlayer ? 'ladder-player-row' : undefined}
                  className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 border ${
                    entry.isPlayer
                      ? 'bg-[#2A2635] border-[#6BCBEF]'
                      : 'bg-[#1D1624] border-[#FFF6E9]/10'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 text-xs font-black text-[#FFD479] tabular-nums">
                      #{idx + 1}
                    </span>
                    <RankCrestShield rank={entry.rank} className="w-6 h-7 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#FFF6E9] truncate">
                        {entry.username} {entry.isPlayer ? '(YOU)' : ''}
                      </p>
                      <p className="text-[9.5px] font-bold text-[#B8A9C9] tabular-nums">
                        {entry.wins}W / {entry.losses}L • Streak x{entry.streak}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-[#6BCBEF] tabular-nums shrink-0">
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
                  className="mt-1 h-10 rounded-xl bg-gradient-to-r from-[#F5B94A] to-[#F26B7A] border border-[#FFF6E9]/60 text-[11px] font-black tracking-wider text-[#141117] uppercase cursor-pointer"
                >
                  START SEASON {player.seasonNumber + 1} (SOFT RESET)
                </button>
              )}
            </>
          ) : (
            <>
              <div className="rounded-xl px-3 py-2 bg-[#231C2A] border border-[#F5B94A]/40">
                <p className="text-[10px] font-bold text-[#FFD479]">
                  Ascended Gods persist across all future seasons. Divine Hierarchy:
                </p>
                <p className="mt-0.5 text-[9px] font-semibold text-[#B8A9C9]">
                  {PANTHEON_DIVINE_RANKS.join(' › ')}
                </p>
              </div>

              {pantheonList.map((god, idx) => (
                <div
                  key={`${god.username}-${idx}`}
                  data-testid={god.isPlayer ? 'pantheon-player-row' : undefined}
                  className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 border ${
                    god.isPlayer
                      ? 'bg-[#362642] border-[#FFD479]'
                      : 'bg-[#1D1624] border-[#FFF6E9]/15'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <RankCrestShield rank="ASCENDED" className="w-6 h-7 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#FFF6E9] truncate">
                        {god.username} {god.isPlayer ? '(YOU)' : ''}
                      </p>
                      <p className="text-[9.5px] font-bold text-[#B8A9C9]">
                        {god.divineRank} · {god.seasonAscended === 0 ? 'Founding Era' : `Season ${god.seasonAscended}`}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-black text-[#FFD479] tabular-nums shrink-0">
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
          <h2 className="rpg-engraved-title text-lg font-black tracking-wide text-[#FFF6E9] uppercase">
            Daily Trial: Crimson Gate
          </h2>
          <div className="rpg-energy-divider w-36" aria-hidden="true" />
          <p className="text-xs font-semibold text-[#B8A9C9]">
            Clear Day {player.scenarioDay}/{player.scenarioTotalDays} inside {player.scenarioTitle}.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl h-11 bg-gradient-to-r from-[#F5B94A] to-[#F26B7A] text-xs font-black tracking-[0.18em] text-[#141117] uppercase cursor-pointer"
        >
          Acknowledge
        </button>
      </SystemWindow>
    );
  }

  if (activeWindow.type === 'alert') {
    return (
      <SystemWindow title="SYSTEM NOTIFICATION" theme="ascended" onClose={onClose}>
        <p className="text-xs font-bold text-[#FFD479]">
          WATCHER ALERT · {player.watchers} Ascended constellations are observing your {player.rank}-Rank progression.
        </p>
        <div className="rpg-energy-divider" aria-hidden="true" />
        <p className="text-xs text-[#B8A9C9]">
          DAILY QUEST · Complete 1 Ranked Arena Matchup or Gate trial before midnight.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl h-11 bg-gradient-to-r from-[#F5B94A] to-[#FFD479] text-[#141117] text-xs font-black tracking-widest uppercase cursor-pointer"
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
    <SystemWindow title="DISPLAY SETTINGS" theme="system" onClose={onClose}>
      <div className="flex items-center justify-between py-1">
        <span className="text-sm font-semibold text-[#FFF6E9]">Warm Grain Overlay</span>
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
          className="rounded-xl rpg-reliquary-tablet px-3 py-1.5 text-xs font-black text-[#FFD479] cursor-pointer"
        >
          {player.scanlinesEnabled ? 'ON' : 'OFF'}
        </button>
      </div>
      <div className="flex items-center justify-between py-1">
        <span className="text-sm font-semibold text-[#FFF6E9]">Ambient Ember Sparks</span>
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
          className="rounded-xl rpg-reliquary-tablet px-3 py-1.5 text-xs font-black text-[#FFD479] cursor-pointer btn-equip-confirm"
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
              <span className="text-sm font-semibold text-[#FFF6E9]">Performance Mode</span>
              <span className="text-[10px] font-semibold text-[#B8A9C9]">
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
                color: nextMode === 'lite' ? '#FFD479' : nextMode === 'full' ? '#6BCBEF' : '#3DDC97',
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
      className="absolute inset-0 z-50 bg-[#141117]/96 flex flex-col items-center justify-center p-5 text-center gap-4 animate-window-enter"
    >
      <span
        className={`text-[10.5px] font-black tracking-[0.22em] uppercase ${
          isPromo ? 'text-[#FFD479]' : 'text-[#FF8FA3]'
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
        <p className="text-[11px] font-bold text-[#B8A9C9] uppercase">
          {fromTier.title} → {toTier.title}
        </p>
        <h2 className="rpg-engraved-title text-2xl font-black tracking-wide text-[#FFF6E9] uppercase">
          {toTier.title}
        </h2>
        <span className="text-xs font-black text-[#6BCBEF] tabular-nums">
          {rp.toLocaleString()} RP
        </span>
        <p className="mt-1 rounded-xl px-3 py-1.5 bg-[#231C2A] border border-[#F5B94A]/45 text-[11px] font-bold text-[#FFF6E9] max-w-[290px]">
          {toTier.unlockPerk}
        </p>
      </div>

      <button
        type="button"
        data-testid="dismiss-rank-transition-btn"
        onClick={onDismiss}
        className={`w-full max-w-[260px] h-11 rounded-2xl text-xs font-black tracking-[0.18em] uppercase cursor-pointer active:scale-95 ${
          isPromo
            ? 'bg-gradient-to-r from-[#F5B94A] via-[#FFD479] to-[#E07A2E] text-[#141117]'
            : 'bg-[#2B2134] border border-[#FF8FA3]/60 text-[#FF8FA3]'
        }`}
      >
        {isPromo ? 'ACCEPT NEW RANK' : 'ACKNOWLEDGE'}
      </button>
    </div>
  );
};
