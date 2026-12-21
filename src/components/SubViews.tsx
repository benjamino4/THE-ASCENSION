import React, { useEffect, useRef, useState } from 'react';
import {
  BURN_RARITY_GAIN_PCT,
  CARD_ELEMENTS,
  INITIAL_PANTHEON_GODS,
  MAX_CARD_UPGRADE_LEVEL,
  MAX_DECK_SLOTS,
  MAX_MAIN_SKILL_SLOTS,
  PANTHEON_DIVINE_RANKS,
  SEASON_NEW_GODS_CAP,
  canBurnCardToUpgrade,
  formatLivingArtExpiry,
  getAllDynamicSkillsForPlayer,
  getCardCurrentHp,
  getCardDisplayHp,
  getCardEffectText,
  getCardElement,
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
  getSkillEffectSummary,
  getTelegramPhotoUrl,
  isLivingCardArtActive,
  isPlayerAscensionEligible,
  previewMultiCardBurnUpgrade,
  resolveCardEffectInfo,
  sanitizeTelegramPhotoUrl,
  triggerHaptic,
  type ActiveWindow,
  type CardElement,
  type CardRarity,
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
  SkillEffectIconSvg,
  SpecialIcon,
  TrophySolidIcon,
} from '../icons';
import { ArenaColiseum } from './ArenaColiseum';
import { CardDetailModal } from './CardDetailModal';
import { CardVectorIllustration } from './CardIllustrations';
import { SculptedRankCrestSvg } from './DashboardArtwork';
import { LiquidGlassOverlay, LiquidMeniscusTip, useEdgeSwipeBack } from './LiquidGlassSurface';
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
  onOpenPacks?: () => void;
  onClose: () => void;
  onNotice: (msg: NoticeInput) => void;
}> = ({ player, setPlayer, onOpenArena, onOpenPacks, onClose, onNotice }) => {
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
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'WARRIOR' | 'SENTINEL' | 'MAGE' | 'SHADOW' | 'DAMAGED'>('ALL');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | CardRarity>('ALL');
  const [minStarsFilter, setMinStarsFilter] = useState<0 | 3 | 4 | 5>(0);
  const [elementFilter, setElementFilter] = useState<'ALL' | CardElement>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'ATK' | 'DEF' | 'HP' | 'STARS' | 'MASTERY' | 'NAME'>('NEWEST');
  const [suggestTooltip, setSuggestTooltip] = useState<string | null>(null);
  const [suggestBusy, setSuggestBusy] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardItemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const scrollRafRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ cardId: string; ts: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const pointerOriginRef = useRef<{ pointerId: number; x: number; y: number; dragged: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const burnTimersRef = useRef<number[]>([]);

  const deck = player.deck;
  const filteredDeck = deck.filter((c) => {
    const role = getCardRole(c.special);
    if (roleFilter === 'WARRIOR' && role !== 'STRIKE') return false;
    if (roleFilter === 'SENTINEL' && role !== 'GUARD') return false;
    if (roleFilter === 'MAGE' && role !== 'CHANNEL') return false;
    if (roleFilter === 'SHADOW' && c.rarity !== 'SHADOW') return false;
    if (roleFilter === 'DAMAGED' && getCardCurrentHp(c) >= getCardMaxHp(c)) return false;
    if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
    if (minStarsFilter > 0 && (c.starTier ?? 1) < minStarsFilter) return false;
    if (elementFilter !== 'ALL' && getCardElement(c) !== elementFilter) return false;
    return true;
  });
  const displayDeck = [...filteredDeck].sort((a, b) => {
    if (sortBy === 'ATK') return b.atk - a.atk;
    if (sortBy === 'DEF') return b.def - a.def;
    if (sortBy === 'HP') return getCardCurrentHp(b) - getCardCurrentHp(a);
    if (sortBy === 'STARS') return (b.starTier ?? 1) - (a.starTier ?? 1);
    if (sortBy === 'MASTERY') return (b.upgradeLevel ?? 0) - (a.upgradeLevel ?? 0);
    if (sortBy === 'NAME') return a.name.localeCompare(b.name);
    return 0;
  });
  const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, displayDeck.length - 1));
  const activeCard = displayDeck[safeIndex] ?? deck[0];
  const slots = getNormalizedDeckSlots(player);
  const equippedCount = slots.filter((s) => s !== null).length;
  const slotCards = slots.map((id) => (id ? deck.find((c) => c.id === id) ?? null : null));
  const coreMatchFlags = [
    Boolean(slotCards[0] && (getCardRole(slotCards[0].special) === 'STRIKE' || slotCards[0].rarity === 'SHADOW')),
    Boolean(slotCards[1] && (getCardRole(slotCards[1].special) === 'GUARD' || slotCards[1].rarity === 'SHADOW')),
    Boolean(slotCards[2] && (getCardRole(slotCards[2].special) === 'CHANNEL' || slotCards[2].rarity === 'SHADOW')),
  ];
  const hasFullCore = coreMatchFlags[0] && coreMatchFlags[1] && coreMatchFlags[2];
  const flexFilledCount = [slots[3], slots[4]].filter((id) => id !== null).length;
  const deckSwipeHandlers = useEdgeSwipeBack(
    onClose,
    !burnerTargetId && !swapSlotCardId && !inspectedCardId,
  );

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
    const clamped = Math.min(Math.max(0, idx), Math.max(0, displayDeck.length - 1));
    setActiveIndex(clamped);
    const track = trackRef.current;
    const el = cardItemRefs.current[clamped];
    if (track && el) {
      const targetLeft = el.offsetLeft - (track.clientWidth - el.clientWidth) / 2;
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  };

  const handleSuggestDeck = async () => {
    if (suggestBusy || deck.length === 0) return;
    setSuggestBusy(true);
    try {
      const res = await updateServerDeckSlot({
        action: 'suggest',
        currentPlayer: player,
      });
      setPlayer(res.player);
      const summary = res.message || 'Optimal Core (WAR·SEN·MAG) + Flex equipped.';
      setSuggestTooltip(summary);
      onNotice(`Suggested Deck applied — ${summary}`);
      const t = window.setTimeout(() => setSuggestTooltip(null), 4200);
      burnTimersRef.current.push(t);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to suggest deck.');
    } finally {
      setSuggestBusy(false);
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
      {...deckSwipeHandlers}
      className="realm-collectors-vault rpg-contain absolute inset-0 bottom-[62px] z-40 flex flex-col overflow-hidden animate-window-enter select-none"
    >
      {/* 1) TOP BAR: Back | Rank Badge | Invite */}
      <header className="shrink-0 px-3.5 pt-2.5 pb-1.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="apple-btn-press df-mini-well min-h-[38px] px-4 rounded-full border border-[#FFF6E9]/18 text-xs font-bold text-[#FFF6E9] cursor-pointer"
        >
          ← Back
        </button>

        <div className="df-mini-well min-h-[34px] px-3.5 rounded-full border border-[#F5B94A]/45 flex items-center gap-1.5">
          <span className="w-2 h-2 rotate-45 bg-[#FFD479]" aria-hidden="true" />
          <span className="text-xs font-black text-[#FFF6E9] tabular-nums">
            {getRankTierInfo(player.rank).shortLabel} · {player.rp} RP
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNotice('Invite link copied!')}
          className="apple-btn-press df-mini-well min-h-[38px] px-4 rounded-full border border-[#FFF6E9]/18 text-xs font-bold text-[#FFF6E9] cursor-pointer"
        >
          Invite
        </button>
      </header>

      {/* Scrollable Body for Current Deck + Carousel + Collectible Vault List */}
      <div
        data-scrollable="true"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3.5 pb-5 flex flex-col gap-2.5"
      >
        {/* 2) CURRENT DECK PANEL (S1-S3 Core + S4-S5 Diamond Flex Wells + Suggest Deck) */}
        <section
          aria-label="Current Deck"
          className="vault-deck-tray relative shrink-0 rounded-[22px] py-2.5 flex flex-col gap-2 overflow-hidden"
        >
          <LiquidGlassOverlay tone="emerald" compact showCaustic={false} roundedClass="rounded-[22px]" />
          <div className="relative z-10 flex items-center justify-between gap-2 pl-4 pr-2.5">
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span data-testid="deck-summary-line" className="text-[11px] font-black text-[#FFF6E9] tracking-tight tabular-nums truncate">
                  Deck {equippedCount}/{MAX_DECK_SLOTS} • Core {hasFullCore ? '✓' : '—'} Flex {flexFilledCount}/2
                </span>
                <span
                  data-testid="deck-battle-ready-pill"
                  className={`rounded-full px-1.5 py-[1px] text-[7.5px] font-black uppercase tracking-wider shrink-0 ${
                    hasFullCore
                      ? 'bg-[#153328] text-[#3DDC97] border border-[#3DDC97]/65'
                      : 'bg-[#352514] text-[#FFD479] border border-[#F5B94A]/60'
                  }`}
                >
                  {hasFullCore ? 'Battle Ready' : 'Need Core'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="suggest-deck-btn"
                disabled={suggestBusy || deck.length === 0}
                onClick={() => void handleSuggestDeck()}
                className="apple-btn-press df-mini-well min-h-[30px] px-2.5 rounded-full border border-[#6BCBEF]/55 text-[9.5px] font-black text-[#6BCBEF] uppercase tracking-wide cursor-pointer disabled:opacity-50"
              >
                {suggestBusy ? '...' : 'Suggest Deck'}
              </button>
              {onOpenPacks && (
                <button
                  type="button"
                  data-testid="deck-open-packs-btn"
                  onClick={onOpenPacks}
                  className="apple-cta-sheen apple-btn-press min-h-[30px] px-2.5 rounded-full border-t border-[#FFF6E9]/45 border-b-2 border-[#7C4C10] text-[9.5px] font-black text-[#1A1104] uppercase tracking-wide cursor-pointer"
                  style={{
                    background: 'linear-gradient(135deg, #FFD479 0%, #F5B94A 100%)',
                    boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.48), 2px 3px 0 rgba(10,8,14,0.88)',
                  }}
                >
                  Open Packs
                </button>
              )}
              <button
                type="button"
                onClick={onOpenArena}
                className="apple-cta-green apple-cta-sheen min-h-[30px] px-2.5 rounded-full text-[9.5px] font-black text-[#0E1E16] uppercase tracking-wide cursor-pointer"
              >
                CLASH
              </button>
            </div>
          </div>

          {suggestTooltip && (
            <div
              data-testid="suggest-deck-tooltip"
              className="relative z-10 mx-2.5 rounded-xl px-2.5 py-1 bg-[#141117]/88 border border-[#6BCBEF]/55 flex items-center justify-between gap-2 text-[9px] font-bold text-[#E6F8FF]"
            >
              <span className="truncate">{suggestTooltip}</span>
              <button
                type="button"
                onClick={() => setSuggestTooltip(null)}
                className="text-[9px] font-black text-[#FFD479] uppercase cursor-pointer shrink-0"
              >
                OK
              </button>
            </div>
          )}

          <div
            role="list"
            aria-label="5 Deck Slot Sockets"
            className="relative z-10 px-2.5 grid grid-cols-5 gap-1.5"
          >
            {slots.map((cardId, slotIdx) => {
              const slottedCard = cardId ? deck.find((c) => c.id === cardId) : undefined;
              const slotTheme = slottedCard ? RARITY_THEME[slottedCard.rarity] : null;
              const slotRole = slottedCard ? ROLE_BODY_THEME[getCardRole(slottedCard.special)] : null;
              const isCoreSlot = slotIdx < 3;
              const isPerfectFit = isCoreSlot && coreMatchFlags[slotIdx];
              const coreLabel = slotIdx === 0 ? 'FRT-L' : slotIdx === 1 ? 'FRT-R' : slotIdx === 2 ? 'MAGE' : 'FLX';
              const mageInvalid =
                slotIdx === 2 &&
                Boolean(slottedCard) &&
                getCardRole(slottedCard!.special) !== 'CHANNEL' &&
                slottedCard!.rarity !== 'SHADOW';
              const isActiveCardInSlot = slottedCard?.id === activeCard.id;
              const isPreferredTarget = preferredSlot === slotIdx && !slottedCard;
              const isPulsing = pulsedSlot?.idx === slotIdx;

              return (
                <button
                  key={slotIdx}
                  type="button"
                  role="listitem"
                  data-testid={`deck-slot-socket-${slotIdx}`}
                  aria-label={
                    slottedCard
                      ? `Slot ${slotIdx + 1} (${coreLabel}): ${slottedCard.name}`
                      : `Slot ${slotIdx + 1} (${coreLabel}): Empty`
                  }
                  onClick={() => {
                    if (slottedCard) {
                      const cardIdx = displayDeck.findIndex((c) => c.id === slottedCard.id);
                      if (cardIdx >= 0) {
                        scrollToCardIndex(cardIdx);
                      } else {
                        setRoleFilter('ALL');
                        setRarityFilter('ALL');
                        setMinStarsFilter(0);
                        setElementFilter('ALL');
                      }
                    } else {
                      setPreferredSlot(slotIdx);
                      onNotice(`Targeted empty S${slotIdx + 1} (${coreLabel})`);
                    }
                  }}
                  className="relative h-[68px] rounded-xl flex flex-col items-center justify-between py-1 px-1 cursor-pointer transition-transform active:scale-95 overflow-hidden"
                  style={{
                    background: slottedCard
                      ? slottedCard.rarity === 'SHADOW'
                        ? 'linear-gradient(155deg, #2D2535 0%, #16111C 100%)'
                        : slotRole?.gradient
                      : isCoreSlot
                        ? 'linear-gradient(160deg, #1E1726 0%, #141117 100%)'
                        : 'linear-gradient(160deg, #23192D 0%, #141117 100%)',
                    borderTop: isActiveCardInSlot
                      ? '1.5px solid #FFF6E9'
                      : isPreferredTarget
                        ? '1.5px solid #6BCBEF'
                        : isPerfectFit
                          ? '1.5px solid #FFD479'
                          : slottedCard
                            ? `1px solid ${slotTheme?.metalTop ?? '#FFD479'}`
                            : isCoreSlot
                              ? '1px solid rgba(255, 246, 233, 0.16)'
                              : '1px solid rgba(192, 132, 252, 0.34)',
                    borderLeft: isActiveCardInSlot
                      ? '1.5px solid #FFF6E9'
                      : isPreferredTarget
                        ? '1.5px solid #6BCBEF'
                        : isPerfectFit
                          ? '1.5px solid #FFD479'
                          : slottedCard
                            ? `1px solid ${slotTheme?.accentHex ?? '#F5B94A'}`
                            : '1px solid rgba(184, 169, 201, 0.14)',
                    borderRight: '1px solid rgba(10, 8, 14, 0.85)',
                    borderBottom: '1.5px solid rgba(10, 8, 14, 0.94)',
                    boxShadow: isPerfectFit
                      ? 'inset 0 1px 0 rgba(255,212,121,0.55), 0 0 0 1px rgba(255,212,121,0.45), 2px 3px 0 rgba(10, 8, 14, 0.85)'
                      : slottedCard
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
                      className="animate-slot-flash pointer-events-none absolute inset-0 rounded-xl border-2 border-[#FFF6E9] bg-[#FFD479]/35"
                    />
                  )}

                  {slottedCard ? (
                    <>
                      <div className="relative z-10 w-full flex items-center justify-between gap-0.5 px-0.5 leading-none">
                        <span
                          className={`min-w-0 truncate text-[6px] font-black uppercase tracking-tight ${
                            mageInvalid ? 'text-[#FF8FA3]' : isPerfectFit ? 'text-[#FFD479]' : 'text-[#FFF6E9]/85'
                          }`}
                        >
                          S{slotIdx + 1}·{coreLabel}
                        </span>
                        {mageInvalid ? (
                          <span className="shrink-0 rounded-[4px] px-[3px] py-[1px] bg-rose-500/25 border border-rose-300/45 text-[6px] font-black text-[#FFD479] leading-none tracking-tight">
                            SUP!
                          </span>
                        ) : (
                          <span className="shrink-0 text-[8.5px] font-black text-[#FFF6E9] tabular-nums leading-none">
                            {slottedCard.atk}
                          </span>
                        )}
                      </div>
                      {isCoreSlot ? (
                        <CardMiniCrestSvg
                          name={slottedCard.artSourceName ?? slottedCard.name}
                          special={slottedCard.special}
                          rarity={slottedCard.rarity}
                          className="relative z-10 w-[20px] h-[20px] shrink-0"
                        />
                      ) : (
                        <div className="relative z-10 w-[24px] h-[24px] flex items-center justify-center">
                          <span aria-hidden="true" className="absolute inset-[2px] rotate-45 rounded-[4px] border border-[#C084FC]/70 bg-[#141117]/75" />
                          <CardMiniCrestSvg
                            name={slottedCard.artSourceName ?? slottedCard.name}
                            special={slottedCard.special}
                            rarity={slottedCard.rarity}
                            className="relative z-10 w-[16px] h-[16px] shrink-0"
                          />
                        </div>
                      )}
                      <span className="relative z-10 text-[7.2px] font-extrabold text-[#FFF6E9]/95 truncate max-w-full leading-none">
                        {isPerfectFit ? `★ ${slottedCard.name.split(' ')[0]}` : slottedCard.name.split(' ')[0]}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="relative z-10 text-[6.8px] font-black text-[#B8A9C9]/80 uppercase leading-none">
                        S{slotIdx + 1}·{coreLabel}
                      </span>
                      {isCoreSlot ? (
                        <span className="relative z-10 text-base font-black text-[#B8A9C9]/55 leading-none">+</span>
                      ) : (
                        <div className="relative z-10 w-6 h-6 flex items-center justify-center">
                          <span aria-hidden="true" className="absolute inset-0.5 rotate-45 rounded-[4px] border border-[#C084FC]/50 bg-[#141117]/75" />
                          <span className="relative z-10 text-xs font-black text-[#E9D5FF]/75 leading-none">+</span>
                        </div>
                      )}
                      <span className="relative z-10 text-[6.2px] font-bold text-[#B8A9C9]/65 uppercase leading-none">
                        {isCoreSlot ? (slotIdx === 0 ? 'Front-L' : slotIdx === 1 ? 'Front-R' : 'Support') : 'Flex'}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* FILTER & SORT CONTROLS */}
        <section aria-label="Deck Filters and Sort" className="shrink-0 flex flex-col gap-1">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
            {(['ALL', 'WARRIOR', 'SENTINEL', 'MAGE', 'SHADOW', 'DAMAGED'] as const).map((rf) => (
              <button
                key={rf}
                type="button"
                data-testid={`deck-filter-role-${rf.toLowerCase()}`}
                onClick={() => {
                  setRoleFilter(rf);
                  setActiveIndex(0);
                }}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[8.5px] font-black uppercase tracking-wider cursor-pointer ${
                  roleFilter === rf
                    ? 'bg-[#FFD479] text-[#1A1104]'
                    : 'bg-[#1D1625] text-[#B8A9C9] border border-[#FFF6E9]/14'
                }`}
              >
                {rf}
              </button>
            ))}
            {(['ALL', 'LEGENDARY', 'MYTHIC', 'EPIC', 'RARE', 'COMMON'] as const).map((rar) =>
              rar === 'ALL' ? null : (
                <button
                  key={rar}
                  type="button"
                  onClick={() => {
                    setRarityFilter((prev) => (prev === rar ? 'ALL' : rar));
                    setActiveIndex(0);
                  }}
                  className={`shrink-0 px-2 py-1 rounded-full text-[8.5px] font-black uppercase cursor-pointer ${
                    rarityFilter === rar
                      ? 'bg-[#C084FC] text-[#141117]'
                      : 'bg-[#1D1625] text-[#B8A9C9] border border-[#FFF6E9]/14'
                  }`}
                >
                  {rar}
                </button>
              ),
            )}
            {([3, 4, 5] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setMinStarsFilter((prev) => (prev === st ? 0 : st));
                  setActiveIndex(0);
                }}
                className={`shrink-0 px-2 py-1 rounded-full text-[8.5px] font-black uppercase cursor-pointer ${
                  minStarsFilter === st
                    ? 'bg-[#3DDC97] text-[#0E1E16]'
                    : 'bg-[#1D1625] text-[#B8A9C9] border border-[#FFF6E9]/14'
                }`}
              >
                {st}★+
              </button>
            ))}
            {CARD_ELEMENTS.map((el) => (
              <button
                key={el}
                type="button"
                onClick={() => {
                  setElementFilter((prev) => (prev === el ? 'ALL' : el));
                  setActiveIndex(0);
                }}
                className={`shrink-0 px-2 py-1 rounded-full text-[8.5px] font-black uppercase cursor-pointer ${
                  elementFilter === el
                    ? 'bg-[#6BCBEF] text-[#0D1E2B]'
                    : 'bg-[#1D1625] text-[#B8A9C9] border border-[#FFF6E9]/14'
                }`}
              >
                {el}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
              <span className="text-[8px] font-black uppercase text-[#B8A9C9]/70 shrink-0 mr-0.5">Sort:</span>
              {(['NEWEST', 'ATK', 'DEF', 'HP', 'STARS', 'MASTERY', 'NAME'] as const).map((sb) => (
                <button
                  key={sb}
                  type="button"
                  data-testid={`deck-sort-${sb.toLowerCase()}`}
                  onClick={() => {
                    setSortBy(sb);
                    setActiveIndex(0);
                  }}
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[8px] font-black uppercase cursor-pointer ${
                    sortBy === sb
                      ? 'bg-[#3DDC97]/25 text-[#3DDC97] border border-[#3DDC97]/65'
                      : 'bg-[#16111C] text-[#B8A9C9] border border-[#FFF6E9]/12'
                  }`}
                >
                  {sb}
                </button>
              ))}
            </div>
            {(roleFilter !== 'ALL' || rarityFilter !== 'ALL' || minStarsFilter !== 0 || elementFilter !== 'ALL') && (
              <button
                type="button"
                data-testid="deck-reset-filters-btn"
                onClick={() => {
                  setRoleFilter('ALL');
                  setRarityFilter('ALL');
                  setMinStarsFilter(0);
                  setElementFilter('ALL');
                  setActiveIndex(0);
                }}
                className="shrink-0 text-[8.5px] font-black text-[#FF8FA3] uppercase cursor-pointer"
              >
                Reset
              </button>
            )}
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
              <LiquidGlassOverlay tone="violet" compact showCaustic={false} roundedClass="rounded-full" />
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

            {displayDeck.length === 0 ? (
              <div className="w-[220px] mx-auto rounded-2xl p-4 bg-[#1A1420]/90 border border-[#FFF6E9]/18 flex flex-col items-center gap-2 text-center">
                <p className="text-xs font-black text-[#FFF6E9]">No cards match filters</p>
                <button
                  type="button"
                  onClick={() => {
                    setRoleFilter('ALL');
                    setRarityFilter('ALL');
                    setMinStarsFilter(0);
                    setElementFilter('ALL');
                    setActiveIndex(0);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#FFD479] text-[10px] font-black text-[#1A1104] uppercase cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              displayDeck.map((card, idx) => {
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
                            element={getCardElement(card)}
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
                            element={getCardElement(nextCardAfterTear)}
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
                          element={getCardElement(card)}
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
              })
            )}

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
                {activeCard.rarity} · {activeCard.special} · {getCardElement(activeCard)}
              </span>
              <button
                type="button"
                data-testid="deck-inspect-active-btn"
                onClick={() => setInspectedCardId(activeCard.id)}
                className="apple-btn-press df-mini-well rounded-full min-h-[28px] px-3 border border-[#FFF6E9]/22 text-[10px] font-black text-[#FFD479] uppercase cursor-pointer"
              >
                Inspect
              </button>
            </div>
          </div>

          <button
            type="button"
            data-testid="carousel-equip-toggle"
            onClick={() => handleEquipForCard(activeCard.id)}
            className="df-liquid-row apple-cta-sheen apple-btn-press relative overflow-hidden w-full min-h-[44px] h-11 rounded-[18px] px-4 flex items-center justify-center gap-2 cursor-pointer"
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
            <LiquidGlassOverlay
              tone={isEquipped ? 'emerald' : 'gold'}
              compact
              showCaustic={false}
              roundedClass="rounded-[18px]"
            />
            {isEquipped && <CheckRuneIcon className="relative z-10 w-4.5 h-4.5 text-[#FFD479]" />}
            <span className="relative z-10 text-xs font-black tracking-[0.16em] uppercase text-[#FFF6E9]">
              {isEquipped
                ? 'UNEQUIP'
                : isShadowReplace
                  ? 'REPLACE SLOT'
                  : allSlotsFull
                    ? 'SWAP SLOT'
                    : 'EQUIP CARD'}
            </span>
            <span className="relative z-10 text-[10px] font-bold text-[#FFF6E9]/85">
              {isEquipped
                ? `· Equipped S${equippedSlotIdx + 1}`
                : typeof preferredSlot === 'number'
                  ? `· Target S${preferredSlot + 1}`
                  : ''}
            </span>
          </button>

          {/* Direct S1-S5 Quick Slot Selector */}
          <div className="grid grid-cols-5 gap-1">
            {[0, 1, 2, 3, 4].map((sIdx) => {
              const occupiedByThis = slots[sIdx] === activeCard.id;
              const slotLbl = sIdx === 0 ? 'WAR' : sIdx === 1 ? 'SEN' : sIdx === 2 ? 'MAG' : 'FLX';
              return (
                <button
                  key={sIdx}
                  type="button"
                  data-testid={`quick-assign-slot-${sIdx}`}
                  onClick={() => void handleEquipForCard(activeCard.id, sIdx)}
                  className={`h-7 rounded-lg text-[8.5px] font-black uppercase tracking-wider cursor-pointer transition-transform active:scale-95 ${
                    occupiedByThis
                      ? 'bg-[#3DDC97]/25 border border-[#3DDC97] text-[#3DDC97]'
                      : 'bg-[#1D1625] border border-[#FFF6E9]/16 text-[#FFF6E9]/85'
                  }`}
                >
                  S{sIdx + 1}·{slotLbl}
                </button>
              );
            })}
          </div>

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
              className="apple-cta-green w-full h-10 rounded-2xl px-3.5 flex items-center justify-between text-[11px] font-extrabold tracking-wide cursor-pointer disabled:opacity-45 active:scale-[0.98]"
            >
              <span>
                {repairingCardId === activeCard.id
                  ? 'REPAIRING...'
                  : `Repair Card (${activeCurrentHp}/${activeMaxHp} Card HP)`}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#0B1C12] tabular-nums">
                <CoreCoinIcon className="w-3.5 h-3.5" />
                {activeRepairCost} Cores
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
            {displayDeck.map((card, idx) => {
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
                          {resolveCardEffectInfo(card, player.dynamicEffects).effectSummary}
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
          <div className="df-liquid-panel relative overflow-hidden w-full rounded-[24px] p-4 flex flex-col gap-3">
            <LiquidGlassOverlay tone="gold" roundedClass="rounded-[24px]" />
            <div className="relative z-10 text-center">
              <p className="text-xs font-black tracking-[0.18em] text-[#FFD479] uppercase">
                Replace Slot Sx?
              </p>
              <p className="mt-1 text-xs font-bold text-[#FFF6E9]">
                Deck full (5/5) — choose a slot to replace with{' '}
                {deck.find((c) => c.id === swapSlotCardId)?.name ?? 'Card'}
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-1 gap-1.5">
              {slots.map((id, idx) => {
                const slotted = id ? deck.find((c) => c.id === id) : undefined;
                return (
                  <button
                    key={idx}
                    type="button"
                    data-testid={`deck-swap-slot-${idx}`}
                    onClick={() => handleEquipForCard(swapSlotCardId, idx)}
                    className="df-liquid-row apple-btn-press rounded-xl min-h-[42px] px-3 flex items-center justify-between text-xs font-black text-[#FFF6E9] cursor-pointer"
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
                      <span className="truncate">
                        S{idx + 1} ({idx === 0 ? 'Warrior' : idx === 1 ? 'Sentinel' : idx === 2 ? 'Mage' : 'Flex'}): {slotted?.name ?? 'Empty'}
                      </span>
                    </span>
                    <span className="text-[10px] text-[#FFD479] uppercase">Replace</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSwapSlotCardId(null)}
              className="relative z-10 apple-btn-press df-mini-well min-h-[44px] rounded-full border border-[#FFF6E9]/25 text-xs font-black tracking-wider text-[#FFF6E9] uppercase cursor-pointer"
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
              className="apple-btn-press df-mini-well w-11 h-11 min-w-[44px] min-h-[44px] rounded-full border border-[#FFF6E9]/16 flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
            >
              <CloseRuneIcon className="w-5.5 h-5.5" />
            </button>
          </div>

          {/* Step A & C: Target Card Panel + Exact Upgrade Preview */}
          <div className="df-liquid-panel shrink-0 rounded-[20px] p-2 flex items-center gap-2.5 relative overflow-hidden">
            <LiquidGlassOverlay tone="gold" compact roundedClass="rounded-[20px]" />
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
  const [aceTilt, setAceTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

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

  const dynamicSkills = getAllDynamicSkillsForPlayer(player);
  const equippedSkillIds = (player.equippedSkillIds ?? []).slice(0, MAX_MAIN_SKILL_SLOTS);
  const skillLevels = player.skillLevels ?? {};

  const inspectedCard = inspectedCardId
    ? player.deck.find((c) => c.id === inspectedCardId)
    : undefined;

  const rankRingColor = (rank: string): string => {
    switch (rank) {
      case 'ASCENDED':
      case 'S':
        return '#FFD479';
      case 'A':
        return '#F26B7A';
      case 'B':
        return '#B88CFF';
      case 'C':
        return '#6BCBEF';
      case 'D':
        return '#2BD37F';
      default:
        return '#C4B7D6';
    }
  };

  const achievementProgress = [
    Math.min(1, player.wins / 1),
    Math.min(1, player.wins / 5),
    Math.min(1, player.streak / 3),
    Math.min(1, player.deck.length / 8),
    Math.min(1, (rankIdx + 1) / (getRankOrderIndex('D') + 1)),
    player.deck.some((c) => c.rarity === 'SHADOW') ? 1 : 0,
    player.deck.some((c) => (c.upgradeLevel ?? 0) > 0) ? 1 : 0,
    Math.min(1, (rankIdx + 1) / (getRankOrderIndex('S') + 1)),
  ];

  const handleAcePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setAceTilt({
      rx: Math.max(-8, Math.min(8, -ny * 16)),
      ry: Math.max(-8, Math.min(8, nx * 16)),
    });
  };
  const handleAcePointerLeave = () => setAceTilt({ rx: 0, ry: 0 });

  const telemetryStats = [
    { label: 'Battles', val: totalGames.toLocaleString(), color: '#F8FAFC' },
    { label: 'Wins', val: player.wins.toLocaleString(), color: '#F8FAFC' },
    { label: 'Win Rate', val: `${winRatePct}%`, color: '#10B981' },
    { label: 'Streak', val: `x${player.streak}`, color: '#F5C451' },
  ];

  const swipeHandlers = useEdgeSwipeBack(onClose, !inspectedCardId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Profile ${player.username}`}
      {...swipeHandlers}
      className="rpg-contain absolute inset-0 z-40 pb-[72px] pt-2 px-2 flex flex-col justify-end bg-black/94"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          triggerHaptic('soft');
          onClose();
        }
      }}
    >
      <div
        className="animate-sheet-spring relative w-full h-full max-h-[calc(100dvh-82px)] rounded-[28px] flex flex-col overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 92% 32% at 24% 0%, rgba(16, 185, 129, 0.14), transparent 58%), radial-gradient(ellipse 74% 26% at 86% 6%, rgba(245, 196, 81, 0.12), transparent 56%), linear-gradient(180deg, #121318 0%, #090a0d 62%, #000000 100%)',
          border: '1px solid rgba(255, 255, 255, 0.13)',
          borderTopColor: 'rgba(255, 255, 255, 0.28)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 10px 0 rgba(0, 0, 0, 0.85)',
        }}
      >
        {/* Sleek minimal eyebrow header (bottom nav already provides navigation) */}
        <div className="relative z-10 shrink-0 px-4 pt-3.5 pb-1.5 flex items-center justify-center">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#F5C451]/85">
            Duelist ID Pass
          </span>
        </div>

        {/* Scrollable Sheet Body */}
        <div
          data-scrollable="true"
          className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3.5 pt-1.5 pb-8 flex flex-col gap-3"
        >
          {/* 1. UNIFIED HOLOGRAPHIC DUELIST ID CARD */}
          <div
            data-fall-panel="true"
            data-testid="profile-hero-card"
            className="liquid-glass relative overflow-hidden shrink-0 rounded-[24px] p-4 flex flex-col gap-3.5"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 64% 92% at 88% 36%, rgba(16, 185, 129, 0.22), transparent 62%), radial-gradient(ellipse 52% 76% at 80% 56%, rgba(245, 196, 81, 0.2), transparent 65%), radial-gradient(ellipse 80% 60% at 14% 0%, rgba(255, 255, 255, 0.08), transparent 60%), linear-gradient(165deg, rgba(28, 30, 38, 0.96) 0%, rgba(14, 15, 19, 0.98) 100%)',
              borderColor: 'rgba(255, 255, 255, 0.14)',
              borderTopColor: 'rgba(245, 196, 81, 0.42)',
            }}
          >
            {/* Subtle top holographic specular hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-5 right-5 h-[1px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.65) 34%, rgba(245, 196, 81, 0.85) 68%, transparent 100%)',
              }}
            />

            {/* Identity Row: Avatar | Name + Ladder | Sculpted 2.5D Crest */}
            <div className="relative z-10 flex items-center gap-3.5">
              {/* Circular Avatar with Emerald-Gold Ring */}
              <div
                data-testid="profile-avatar-frame"
                className="relative shrink-0 w-[68px] h-[68px] rounded-full p-[2.5px]"
                style={{
                  background: eliteAuraActive
                    ? 'linear-gradient(145deg, #fff8e1 0%, #f5c451 48%, #f43f5e 100%)'
                    : 'linear-gradient(145deg, #10b981 0%, #f5c451 58%, #fff8e1 100%)',
                }}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-[#121318] flex items-center justify-center border border-black/60">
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
                      className="w-14 h-14"
                    />
                  </div>
                </div>
              </div>

              {/* Player Identity & Ladder Rank */}
              <div className="min-w-0 flex-1 flex flex-col gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 animate-dash-dot-pulse"
                  />
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-300/90 truncate">
                    {rankInfo.title}
                  </span>
                </div>
                <h2
                  title={player.username}
                  className="text-[21px] font-extrabold tracking-tight text-white leading-tight truncate"
                >
                  {player.username}
                </h2>
                <div className="flex items-center gap-2 flex-wrap pt-0.5">
                  <span className="inline-flex items-center rounded-full px-2.5 py-[3px] text-[10.5px] font-bold tabular-nums text-[#F5C451] bg-[#F5C451]/10 border border-[#F5C451]/28">
                    Ladder {player.ladderRank}
                  </span>
                  <span className="text-[10.5px] font-medium text-white/50 whitespace-nowrap">
                    Peak {peakLabel}
                  </span>
                </div>
              </div>

              {/* Sculpted 2.5D Rank Crest with Emerald-to-Gold Backlight */}
              <div className="relative shrink-0 w-[64px] h-[70px] flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[-6px] rounded-full opacity-90"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(245, 196, 81, 0.34) 0%, rgba(16, 185, 129, 0.18) 44%, transparent 72%)',
                  }}
                />
                <SculptedRankCrestSvg
                  rank={player.rank}
                  className="relative z-10 w-[56px] h-[64px]"
                />
              </div>
            </div>

            {/* Integrated RP Progress Track */}
            <div
              className="relative z-10 pt-3 border-t border-white/[0.08] flex flex-col gap-2"
              aria-label={`Rank Points ${player.rp} toward ${nextThreshold ? nextThreshold.nextTitle : 'Pantheon'}`}
            >
              <div
                data-testid="profile-rank-progress-copy"
                className="flex items-baseline justify-between gap-2 text-[11.5px] leading-none"
              >
                <span className="font-semibold text-white/65 truncate">
                  {nextThreshold ? `Next · ${nextThreshold.nextTitle}` : 'Pantheon Eternal'}
                </span>
                <span className="font-bold tabular-nums shrink-0 text-white">
                  {nextThreshold ? (
                    <>
                      <span className="text-[#10B981]">{player.rp.toLocaleString()}</span>
                      <span className="text-white/40"> / {nextThreshold.nextFloor.toLocaleString()} RP</span>
                    </>
                  ) : (
                    <span className="text-[#F5C451]">{player.rp.toLocaleString()} RP</span>
                  )}
                </span>
              </div>

              <div className="relative h-2.5 w-full rounded-full bg-black/75 border border-white/[0.08] p-[1.5px] overflow-hidden">
                <div
                  className="rpg-bar-fill h-full w-full rounded-full"
                  style={{
                    transform: `scaleX(${rpScale})`,
                    background: 'linear-gradient(90deg, #10b981 0%, #34d399 48%, #f5c451 100%)',
                  }}
                />
                <span aria-hidden="true" className="pointer-events-none absolute top-[1.5px] bottom-[1.5px] left-1/4 w-[1px] bg-black/55" />
                <span aria-hidden="true" className="pointer-events-none absolute top-[1.5px] bottom-[1.5px] left-1/2 w-[1px] bg-black/55" />
                <span aria-hidden="true" className="pointer-events-none absolute top-[1.5px] bottom-[1.5px] left-3/4 w-[1px] bg-black/55" />
                <LiquidMeniscusTip pct={rpTipLeft} tone="gold" />
              </div>
            </div>
          </div>

          {/* 2. UNIFIED SEGMENTED TELEMETRY BAR */}
          <div
            data-fall-panel="true"
            className="liquid-glass relative overflow-hidden shrink-0 rounded-[20px] grid grid-cols-4"
            style={{
              background:
                'linear-gradient(180deg, rgba(26, 28, 34, 0.94) 0%, rgba(13, 14, 18, 0.96) 100%)',
            }}
          >
            {telemetryStats.map((stat, idx) => (
              <div
                key={stat.label}
                className="min-w-0 py-3 px-1.5 flex flex-col items-center justify-center text-center gap-1"
                style={{
                  borderRight:
                    idx < telemetryStats.length - 1
                      ? '1px solid rgba(255, 255, 255, 0.08)'
                      : undefined,
                }}
              >
                <span
                  className="text-[19px] leading-none font-extrabold tabular-nums tracking-tight truncate max-w-full"
                  style={{ color: stat.color }}
                >
                  {stat.val}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-white/48 leading-none truncate max-w-full">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>

          {/* 3. SIGNATURE ACE CARD TROPHY SHOWCASE (Interactive 3D Tilt) */}
          {bestCard && (
            <button
              type="button"
              data-testid="profile-best-card-btn"
              data-fall-panel="true"
              onClick={() => {
                triggerHaptic('light');
                setInspectedCardId(bestCard.id);
              }}
              className="liquid-glass relative shrink-0 min-h-[188px] rounded-[24px] p-4 flex items-center justify-between gap-3 text-left cursor-pointer overflow-hidden transition-transform duration-150 active:scale-[0.985]"
              style={{
                backgroundImage:
                  'radial-gradient(ellipse 62% 90% at 78% 52%, rgba(245, 196, 81, 0.2), transparent 64%), radial-gradient(ellipse 46% 70% at 86% 24%, rgba(16, 185, 129, 0.12), transparent 60%), linear-gradient(166deg, rgba(28, 30, 38, 0.96) 0%, rgba(12, 13, 17, 0.98) 100%)',
                borderTopColor: 'rgba(245, 196, 81, 0.36)',
              }}
            >
              <div className="min-w-0 flex-1 flex flex-col gap-2 z-10">
                <span className="self-start inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] bg-[#F5C451]/12 border border-[#F5C451]/30 text-[10px] font-bold uppercase tracking-[0.12em] text-[#F5C451]">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#F5C451]" />
                  Ace Card
                </span>

                <h3 className="text-[20px] font-extrabold tracking-tight text-white leading-[1.15] line-clamp-2">
                  {bestCard.name}
                </h3>

                {/* Crisp Stat Pills on one exact horizontal baseline */}
                <div className="flex items-center flex-nowrap gap-1.5 pt-0.5">
                  <span className="inline-flex items-center justify-center h-7 px-2 rounded-lg bg-rose-500/12 border border-rose-400/30 text-[10.5px] font-bold tabular-nums text-rose-300 whitespace-nowrap leading-none">
                    ATK {bestCard.atk}
                  </span>
                  <span className="inline-flex items-center justify-center h-7 px-2 rounded-lg bg-sky-500/12 border border-sky-400/30 text-[10.5px] font-bold tabular-nums text-sky-300 whitespace-nowrap leading-none">
                    DEF {bestCard.def}
                  </span>
                  <span className="inline-flex items-center justify-center h-7 px-2 rounded-lg bg-emerald-500/12 border border-emerald-400/30 text-[10.5px] font-bold tabular-nums text-emerald-300 whitespace-nowrap leading-none">
                    HP{' '}
                    {getCardCurrentHp(bestCard) < getCardMaxHp(bestCard)
                      ? `${getCardCurrentHp(bestCard)}/${getCardMaxHp(bestCard)}`
                      : getCardMaxHp(bestCard)}
                  </span>
                </div>

                {typeof bestCard.maxSupply === 'number' && (
                  <p className="text-[11px] font-medium text-white/45 tabular-nums leading-none">
                    Supply {bestCard.existingCount ?? 1}/{bestCard.maxSupply}
                  </p>
                )}

                <span className="text-[12px] font-bold text-emerald-400 pt-1">
                  Tap to inspect &amp; equip →
                </span>
              </div>

              {/* Interactive 3D-Tilt Physical Cardstock Stage */}
              <div
                onPointerMove={handleAcePointerMove}
                onPointerLeave={handleAcePointerLeave}
                onPointerCancel={handleAcePointerLeave}
                className="relative z-10 w-[124px] h-[160px] shrink-0 flex items-center justify-center touch-none"
              >
                {/* Sculpted geometric trophy ring (pure SVG, zero blur filters) */}
                <svg
                  viewBox="0 0 140 160"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                >
                  <circle cx="70" cy="80" r="56" stroke="#F5C451" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="4 4" />
                  <circle cx="70" cy="80" r="46" fill="#F5C451" fillOpacity="0.08" stroke="#10B981" strokeOpacity="0.22" strokeWidth="1" />
                  <path
                    d="M28 112 C16 86 22 54 44 38 M112 112 C124 86 118 54 96 38"
                    stroke="#F5C451"
                    strokeOpacity="0.48"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M32 98 L22 92 M27 80 L18 76 M31 62 L23 56 M108 98 L118 92 M113 80 L122 76 M109 62 L117 56"
                    stroke="#F5C451"
                    strokeOpacity="0.32"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>

                <div
                  className="relative will-change-transform"
                  style={{
                    transform:
                      aceTilt.rx === 0 && aceTilt.ry === 0
                        ? 'perspective(500px) rotateX(0deg) rotateY(-6deg)'
                        : `perspective(500px) rotateX(${aceTilt.rx.toFixed(2)}deg) rotateY(${aceTilt.ry.toFixed(2)}deg)`,
                    transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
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
                    compact
                    selected
                    size="hand"
                  />
                </div>
              </div>
            </button>
          )}

          {/* 4. CLEAN RECENT RIVALS / MATCH LOG */}
          <div
            data-testid="profile-recent-rivals"
            data-fall-panel="true"
            className="liquid-glass relative overflow-hidden shrink-0 rounded-[24px] p-4 flex flex-col gap-3"
          >
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[17px] font-bold text-white leading-none">
                  Recent Rivals
                </span>
                {recentRivals.length > 0 && (
                  <span className="text-[11px] font-semibold text-white/45 tabular-nums">
                    {recentRivals.length}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('soft');
                  if (recentRivals.length > 4) {
                    setShowAllRivals((v) => !v);
                  } else {
                    onOpenWindow({ type: 'ladder' });
                  }
                }}
                className="text-[12px] font-bold text-[#F5C451] cursor-pointer"
              >
                {recentRivals.length > 4
                  ? showAllRivals
                    ? 'Show Less'
                    : 'See All'
                  : 'Ladder →'}
              </button>
            </div>

            {recentRivals.length === 0 ? (
              <div className="relative z-10 pt-2 pb-1 flex flex-col items-center text-center gap-2.5">
                <span className="w-11 h-11 rounded-full bg-white/[0.06] border border-white/[0.12] flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
                    <path
                      d="M5 19L19 5M19 5H13.5M19 5V10.5M5 5L19 19M5 5H10.5M5 5V10.5"
                      stroke="#F5C451"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeOpacity="0.9"
                    />
                  </svg>
                </span>
                <div className="flex flex-col gap-0.5">
                  <p className="text-[13.5px] font-bold text-white/90">
                    No duels logged yet
                  </p>
                  <p className="text-[11.5px] text-white/50 max-w-[240px]">
                    Enter the 1v1 Arena to face ranked rivals and fill your match log.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    onOpenWindow({ type: 'arena' });
                  }}
                  className="mt-1 rounded-full px-5 h-9 text-[12px] font-extrabold tracking-wide text-[#07140e] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-transform duration-100 active:scale-[0.96]"
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #34d399 45%, #f5c451 100%)',
                  }}
                >
                  <span>Find Match</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            ) : (
              <div className="relative z-10 flex flex-col divide-y divide-white/[0.07]">
                {visibleRivals.map((rival) => {
                  const initials = rival.name.replace('@', '').slice(0, 2).toUpperCase() || '??';
                  const ringColor = rankRingColor(rival.rank);
                  return (
                    <div
                      key={rival.id}
                      className="py-2.5 first:pt-0.5 last:pb-0.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <div
                            className="w-10 h-10 rounded-full p-[2px]"
                            style={{ backgroundColor: ringColor }}
                          >
                            <div className="w-full h-full rounded-full bg-[#13141a] flex items-center justify-center text-[12px] font-extrabold text-white">
                              {initials}
                            </div>
                          </div>
                          <span className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-[#0d0e12] border border-white/20 flex items-center justify-center">
                            <RankCrestShield rank={rival.rank} className="w-3 h-3" />
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                          <span className="text-[13.5px] font-bold text-white truncate leading-tight">
                            {rival.name}
                          </span>
                          <span className="text-[10.5px] font-medium text-white/48 leading-tight truncate">
                            {rival.rank === 'ASCENDED' ? 'Ascended' : `${rival.rank}-Rank`} Duel
                          </span>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold tracking-wide border tabular-nums ${
                          rival.won
                            ? 'bg-emerald-500/14 border-emerald-400/32 text-emerald-300'
                            : 'bg-rose-500/14 border-rose-400/32 text-rose-300'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            rival.won ? 'bg-emerald-400' : 'bg-rose-400'
                          }`}
                        />
                        {rival.won ? 'WIN' : 'LOSS'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ACHIEVEMENTS — HORIZONTAL ENAMEL-PIN ROW WITH LOCKED PROGRESS RINGS */}
          <div
            data-testid="profile-achievements"
            data-fall-panel="true"
            className="apple-card relative overflow-hidden shrink-0 rounded-[24px] p-4 flex flex-col gap-3"
          >
            <LiquidGlassOverlay tone="warm" compact showCaustic={false} roundedClass="rounded-[24px]" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="text-[18px] font-bold text-[#FFF6E9] leading-none">
                Achievements{' '}
                <span className="text-[13px] font-semibold text-white/55 tabular-nums">
                  {unlockedAchCount}/{achievements.length}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowAllAchievements((v) => !v)}
                className="text-[12px] font-bold text-[#FFD479] cursor-pointer"
              >
                {showAllAchievements ? 'Show Less' : 'See All'}
              </button>
            </div>

            <div className="relative z-10 flex items-start gap-3 overflow-x-auto scrollbar-none pb-1">
              {visibleAchievements.map((ach, idx) => {
                const pct = achievementProgress[idx] ?? 0;
                const circ = 2 * Math.PI * 21;
                const dashOffset = circ * (1 - pct);
                return (
                  <div
                    key={ach.id}
                    title={ach.desc}
                    className={`shrink-0 w-[76px] flex flex-col items-center gap-1.5 text-center ${
                      ach.unlocked ? 'opacity-100' : 'opacity-65'
                    }`}
                  >
                    <div className="relative w-12 h-12 flex items-center justify-center">
                      <svg
                        viewBox="0 0 48 48"
                        className="absolute inset-0 w-12 h-12 -rotate-90"
                        aria-hidden="true"
                      >
                        <circle
                          cx="24"
                          cy="24"
                          r="21"
                          fill="none"
                          stroke="rgba(255,255,255,0.12)"
                          strokeWidth="3"
                        />
                        <circle
                          cx="24"
                          cy="24"
                          r="21"
                          fill="none"
                          stroke={ach.unlocked ? ach.accent : '#F5B94A'}
                          strokeWidth="3"
                          strokeDasharray={circ}
                          strokeDashoffset={ach.unlocked ? 0 : dashOffset}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span
                        className="w-9 h-9 rounded-full border border-[#141117] flex items-center justify-center"
                        style={{
                          background: ach.unlocked
                            ? `linear-gradient(150deg, ${ach.accent} 0%, #231C2A 130%)`
                            : '#241D2D',
                        }}
                      >
                        {ach.unlocked ? (
                          <TrophySolidIcon className="w-5 h-5" />
                        ) : (
                          <LockedRunePadlockIcon className="w-4 h-4 text-[#C4B7D6]" />
                        )}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#FFF6E9] leading-tight line-clamp-2 w-full">
                      {ach.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ACTIVE SHADOW VESSEL */}
          <div
            data-fall-panel="true"
            className="apple-card relative overflow-hidden shrink-0 rounded-[24px] p-3.5 flex items-center justify-between gap-3"
          >
            <LiquidGlassOverlay tone="violet" compact showCaustic={false} roundedClass="rounded-[24px]" />
            <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
              <div className="w-14 h-16 rounded-[14px] shrink-0 overflow-hidden bg-[#141117] border border-white/15">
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
                    <SpecialIcon special="Double Attack" className="w-7 h-7 opacity-60" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 flex flex-col gap-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-medium text-white/60">
                    Shadow Vessel
                  </span>
                  <span className="apple-pill df-mini-well min-h-[22px] rounded-full px-2 border border-white/18 text-[10px] font-bold text-[#FFF6E9]">
                    {shadowRoleName}
                  </span>
                </div>
                <p className="text-[15px] font-semibold text-[#FFF6E9] leading-snug line-clamp-2">
                  {activeShadow ? activeShadow.name : 'Unassigned'}
                </p>
                {activeShadow ? (
                  <p className="text-[11px] font-medium text-white/65 tabular-nums leading-tight">
                    ATK {activeShadow.atk} • DEF {activeShadow.def} • HP{' '}
                    {getCardCurrentHp(activeShadow) < getCardMaxHp(activeShadow)
                      ? `${getCardCurrentHp(activeShadow)}/${getCardMaxHp(activeShadow)}`
                      : getCardMaxHp(activeShadow)}
                  </p>
                ) : (
                  <p className="text-[11px] font-medium text-white/55 leading-tight">
                    Equip a Shadow card in your Deck
                  </p>
                )}
              </div>
            </div>

            {activeShadow?.penaltyTag && (
              <span className="relative z-10 apple-pill shrink-0 min-h-[28px] rounded-full px-2.5 bg-[#3C1B24] border border-[#FF5C7A]/50 text-[10px] font-bold text-[#FF8FA3]">
                {activeShadow.penaltyTag}
              </span>
            )}
          </div>

          {/* 2 GENEROUS PASSIVE SKILL ROWS + ELITE AURA + LIVING CARD ART PASS */}
          <div data-fall-panel="true" data-testid="profile-skill-rows" className="shrink-0 flex flex-col gap-2.5">
            {[0, 1].map((slotIdx) => {
              const eqId = equippedSkillIds[slotIdx];
              const dynSkill = eqId ? dynamicSkills.find((s) => s.skill_id === eqId) : undefined;
              const level = dynSkill ? (skillLevels[dynSkill.skill_id] ?? 1) : 1;
              const slotSealed = slotIdx === 1 && rankIdx < getRankOrderIndex('D');

              return (
                <button
                  key={slotIdx}
                  type="button"
                  onClick={() => onOpenWindow({ type: 'skills' })}
                  className="apple-card apple-btn-press apple-tile-tap relative overflow-hidden w-full rounded-[22px] p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <LiquidGlassOverlay
                    tone={dynSkill ? 'emerald' : 'warm'}
                    compact
                    showCaustic={false}
                    roundedClass="rounded-[22px]"
                  />
                  <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className="w-11 h-11 rounded-full border border-white/18 flex items-center justify-center shrink-0"
                      style={{
                        background: dynSkill
                          ? 'radial-gradient(circle at 35% 30%, rgba(245, 185, 74, 0.25), #221B2B)'
                          : '#261F31',
                      }}
                    >
                      {dynSkill ? (
                        <SkillEffectIconSvg
                          effectType={dynSkill.effect_type}
                          iconKey={dynSkill.icon_key}
                          originType={dynSkill.type}
                          level={level}
                          className="w-8 h-8 shrink-0"
                        />
                      ) : (
                        <LockedRuneChainMedallion unlocked={!slotSealed} className="w-8 h-8 shrink-0" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                      <p className="text-[15px] font-semibold text-[#FFF6E9] leading-snug">
                        {dynSkill
                          ? dynSkill.name
                          : slotSealed
                            ? 'Skill Slot 2'
                            : `Passive Skill Slot ${slotIdx + 1}`}
                      </p>
                      <p className="text-[12px] font-medium text-white/65 leading-snug line-clamp-2">
                        {dynSkill
                          ? `Tier ${level} · ${getSkillEffectSummary(dynSkill)}`
                          : slotSealed
                            ? 'Unlocks at D-Rank Awakened (500 RP)'
                            : 'Empty · Tap to equip a passive skill'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`relative z-10 apple-pill min-h-[30px] rounded-full px-3 text-[11px] font-bold shrink-0 border ${
                      dynSkill
                        ? 'bg-[#143728] border-[#2BD37F]/45 text-[#5BF0A4]'
                        : slotSealed
                          ? 'bg-[#261F31] border-white/14 text-white/65'
                          : 'bg-[#3A2B18] border-[#F5B94A]/45 text-[#FFD479]'
                    }`}
                  >
                    {dynSkill ? `Lv.${level}` : slotSealed ? 'Sealed' : 'Equip'}
                  </span>
                </button>
              );
            })}

            {/* Monarch's Elite Aura Row — Bright Locked Medallion */}
            <div className="apple-card relative overflow-hidden rounded-[22px] p-3.5 flex items-center justify-between gap-3">
              <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-[22px]" />
              <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                <span
                  className="w-11 h-11 rounded-full border border-[#C4B7D6]/40 flex items-center justify-center shrink-0"
                  style={{
                    background: eliteAuraActive
                      ? 'radial-gradient(circle at 35% 30%, rgba(245, 185, 74, 0.32), #2A1E38)'
                      : 'radial-gradient(circle at 35% 30%, rgba(196, 183, 214, 0.24), #2A2236)',
                  }}
                >
                  <AuraRingEmblemIcon unlocked={eliteAuraActive} className="w-8 h-8 shrink-0" />
                </span>
                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                  <p className="text-[15px] font-semibold text-[#FFF6E9] leading-snug">
                    Monarch&apos;s Elite Aura
                  </p>
                  <p className="text-[12px] font-medium text-white/65 leading-snug line-clamp-2">
                    {eliteAuraActive ? 'B-Rank Aura Unlocked' : 'Unlocks at B-Rank (2,200 RP)'}
                  </p>
                </div>
              </div>
              {eliteAuraActive ? (
                <span className="relative z-10 apple-pill animate-check-pop min-h-[28px] rounded-full px-2.5 bg-[#3A2B18] border border-[#F5B94A]/50 text-[#FFD479] text-[11px] font-bold gap-1 shrink-0">
                  <CheckRuneIcon className="w-3.5 h-3.5" />
                  <span>Active</span>
                </span>
              ) : (
                <span className="relative z-10 apple-pill min-h-[28px] rounded-full px-2.5 bg-[#261F31] border border-white/14 text-[11px] font-semibold text-white/65 shrink-0">
                  Sealed
                </span>
              )}
            </div>

            {/* Living Card Art Pass Row */}
            <div
              data-testid="profile-living-art-status"
              className="apple-card relative overflow-hidden rounded-[22px] p-3.5 flex items-center justify-between gap-3"
            >
              <LiquidGlassOverlay tone="emerald" compact showCaustic={false} roundedClass="rounded-[22px]" />
              <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                <span
                  className="w-11 h-11 rounded-full border border-[#2BD37F]/45 flex items-center justify-center shrink-0"
                  style={{
                    background: isLivingCardArtActive(player)
                      ? 'radial-gradient(circle at 35% 30%, rgba(43, 211, 127, 0.3), #1B2D26)'
                      : 'radial-gradient(circle at 35% 30%, rgba(245, 185, 74, 0.24), #2A2232)',
                  }}
                >
                  <AuraRingEmblemIcon unlocked={isLivingCardArtActive(player)} className="w-8 h-8 shrink-0" />
                </span>
                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                  <p className="text-[15px] font-semibold text-[#FFF6E9] leading-snug">
                    Living Card Art Pass
                  </p>
                  <p
                    className={`text-[12px] font-semibold leading-snug ${
                      isLivingCardArtActive(player) ? 'text-[#5BF0A4]' : 'text-white/65'
                    }`}
                  >
                    {isLivingCardArtActive(player)
                      ? formatLivingArtExpiry(player.livingCardArtExpiresAt).label
                      : 'Inactive · Renew in Store'}
                  </p>
                </div>
              </div>
              {isLivingCardArtActive(player) ? (
                <span className="relative z-10 apple-pill animate-check-pop min-h-[30px] rounded-full px-3 bg-[#143728] border border-[#2BD37F]/55 text-[#5BF0A4] text-[11px] font-bold gap-1 shrink-0">
                  <CheckRuneIcon className="w-3.5 h-3.5" />
                  <span>On</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenWindow({ type: 'store' })}
                  className="relative z-10 apple-btn-press apple-pill min-h-[36px] rounded-full px-4 bg-[#3A2B18] border border-[#F5B94A]/55 text-[11px] font-bold text-[#FFD479] cursor-pointer shrink-0"
                >
                  Store
                </button>
              )}
            </div>
          </div>

          {/* TREASURY & DECK — 2 EQUAL ROUNDED PILLS */}
          <div
            data-fall-panel="true"
            className="shrink-0 grid grid-cols-2 gap-2.5"
          >
            <div className="apple-card relative overflow-hidden min-h-[46px] rounded-full px-4 flex items-center justify-center gap-2">
              <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-full" />
              <CoreCoinIcon className="relative z-10 w-5 h-5 shrink-0" />
              <span className="relative z-10 text-[15px] font-extrabold text-[#FFF6E9] tabular-nums">{player.cores}</span>
              <span className="relative z-10 text-[12px] font-medium text-white/60">Cores</span>
            </div>

            <button
              type="button"
              data-testid="profile-open-deck-btn"
              onClick={() => onOpenWindow({ type: 'deck' })}
              className="apple-card apple-btn-press relative overflow-hidden min-h-[46px] rounded-full px-4 flex items-center justify-center gap-2 text-[14px] font-bold text-[#FFD479] cursor-pointer"
            >
              <LiquidGlassOverlay tone="emerald" compact showCaustic={false} roundedClass="rounded-full" />
              <ShadowDeckEmblem className="relative z-10 w-5 h-5 shrink-0" />
              <span className="relative z-10 tabular-nums">Deck {equippedCount}/5</span>
            </button>
          </div>

          {/* EXPANDABLE SEASON / PANTHEON BAR */}
          <div data-fall-panel="true" className="shrink-0 flex flex-col gap-2">
            <button
              type="button"
              data-testid="open-ladder-btn"
              aria-expanded={ladderPreviewOpen}
              onClick={() => setLadderPreviewOpen((v) => !v)}
              className="apple-card apple-btn-press relative overflow-hidden w-full min-h-[46px] rounded-[22px] px-4 py-3 flex items-center justify-between gap-2 text-[13px] font-bold text-[#FFD479] cursor-pointer"
            >
              <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-[22px]" />
              <span className="relative z-10 truncate tabular-nums">
                Season {player.seasonNumber} • Day {player.seasonDay}/{player.seasonTotalDays} · {player.ladderRank}
              </span>
              <span className="relative z-10 text-[12px] text-[#FFD479] shrink-0">
                {ladderPreviewOpen ? '▲' : '▼'}
              </span>
            </button>

            {ladderPreviewOpen && (
              <div className="apple-card relative overflow-hidden rounded-[24px] p-3.5 flex flex-col gap-2.5 animate-window-enter">
                <LiquidGlassOverlay tone="gold" compact roundedClass="rounded-[24px]" />
                <div className="relative z-10 flex items-center justify-between text-[12px] font-bold text-white/70">
                  <span>Top S-Rank Monarchs</span>
                  <span className="text-[#2BE0C8] tabular-nums">Your Est. {player.ladderRank}</span>
                </div>
                <div className="relative z-10 flex flex-col gap-1.5">
                  {topContenders.map((row, idx) => (
                    <div
                      key={row.username}
                      className="lg-well rounded-xl px-3 py-2 flex items-center justify-between text-[13px] font-semibold"
                    >
                      <span className="text-[#FFF6E9] truncate">
                        #{idx + 1} {row.username}
                      </span>
                      <span className="text-[#FFD479] tabular-nums shrink-0 font-bold">
                        {row.rp.toLocaleString()} RP
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  data-testid="open-full-ladder-btn"
                  onClick={() => onOpenWindow({ type: 'ladder' })}
                  className="relative z-10 apple-cta-green apple-cta-sheen w-full h-11 rounded-full text-[13px] font-extrabold cursor-pointer"
                >
                  Open Full S-Rank &amp; Pantheon
                </button>
              </div>
            )}
          </div>
        </div>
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
  onClashRevealChange?: (active: boolean) => void;
}> = ({ activeWindow, player, setPlayer, onOpenWindow, onClose, onNotice, onClashRevealChange }) => {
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
        isPractice={activeWindow.isPractice}
        practiceDifficulty={activeWindow.practiceDifficulty}
        elementsEnabled
        onBase={onClose}
        onClose={() =>
          onOpenWindow({
            type: 'arena',
            mode: '1v1',
            fromScenario: activeWindow.fromScenario,
          })
        }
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
        onBase={onClose}
        onClose={() => onOpenWindow({ type: 'arena', mode: '1v1' })}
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
        onOpenPacks={() => onOpenWindow({ type: 'packs' })}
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

          <div className="lg-well rounded-xl mt-1 px-4 py-2 border border-[#FFD479]/35">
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
            className="apple-btn-press relative overflow-hidden rounded-xl rpg-reliquary-tablet h-11 min-h-[44px] px-3 flex items-center justify-center gap-2 text-xs font-black text-[#FFD479] disabled:opacity-40 cursor-pointer"
          >
            <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-xl" />
            <CoreCoinIcon className="relative z-10 w-4 h-4" />
            <span className="relative z-10">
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
            className="apple-cta-sheen apple-btn-press rounded-2xl relative overflow-hidden w-full h-12 min-h-[48px] bg-gradient-to-r from-[#F5B94A] via-[#F26B7A] to-[#D97724] border border-[#FFF6E9]/45 text-sm font-black tracking-[0.16em] text-[#141117] uppercase cursor-pointer"
          >
            <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-2xl" />
            <span className="relative z-10">Commence Duel</span>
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
        onClashRevealChange={onClashRevealChange}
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
        className="rpg-contain absolute inset-0 bottom-[62px] z-40 flex flex-col overflow-hidden animate-window-enter select-none bg-[#141117]"
      >
        <header className="relative overflow-hidden shrink-0 px-3.5 pt-2.5 pb-2 border-b border-[#FFF6E9]/12 flex items-center justify-between gap-2 bg-[#231C2A]">
          <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-none" />
          <div className="relative z-10 flex items-center gap-2 min-w-0">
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
            className="relative z-10 apple-btn-press df-mini-well w-11 h-11 min-w-[44px] min-h-[44px] -mr-1.5 rounded-full border border-[#FFF6E9]/16 flex items-center justify-center cursor-pointer"
          >
            <CloseRuneIcon className="w-5.5 h-5.5" />
          </button>
        </header>

        {/* Tab Switcher: Global S-Rank Ladder vs Eternal Pantheon */}
        <div className="shrink-0 px-3.5 pt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="tab-srank-ladder"
            onClick={() => setLadderTab('LADDER')}
            className={`apple-btn-press relative overflow-hidden h-9 rounded-xl text-[10.5px] font-black tracking-wider uppercase cursor-pointer border ${
              ladderTab === 'LADDER'
                ? 'bg-[#362642] border-[#F5B94A] text-[#FFD479]'
                : 'df-mini-well border-[#FFF6E9]/15 text-[#B8A9C9]'
            }`}
          >
            {ladderTab === 'LADDER' && (
              <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-xl" />
            )}
            <span className="relative z-10">S-RANK LADDER</span>
          </button>
          <button
            type="button"
            data-testid="tab-pantheon"
            onClick={() => setLadderTab('PANTHEON')}
            className={`apple-btn-press relative overflow-hidden h-9 rounded-xl text-[10.5px] font-black tracking-wider uppercase cursor-pointer border ${
              ladderTab === 'PANTHEON'
                ? 'bg-[#1F2C38] border-[#6BCBEF] text-[#FFF6E9]'
                : 'df-mini-well border-[#FFF6E9]/15 text-[#B8A9C9]'
            }`}
          >
            {ladderTab === 'PANTHEON' && (
              <LiquidGlassOverlay tone="cyan" compact showCaustic={false} roundedClass="rounded-xl" />
            )}
            <span className="relative z-10">PANTHEON GODS</span>
          </button>
        </div>

        {/* Ascension Eligible Banner & Decision Modal */}
        {eligible && (
          <div
            data-testid="ascension-eligible-modal"
            className="apple-card relative overflow-hidden shrink-0 mx-3.5 mt-2 rounded-2xl p-3 bg-gradient-to-br from-[#3C2538] via-[#2B1B2E] to-[#3B2614] border border-[#F5B94A] flex flex-col gap-2"
          >
            <LiquidGlassOverlay tone="gold" compact roundedClass="rounded-2xl" />
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-[9.5px] font-black tracking-[0.18em] text-[#FFD479] uppercase">
                ASCENSION ELIGIBLE
              </span>
              <span className="text-[9px] font-bold text-[#6BCBEF]">SEASON FINALE</span>
            </div>
            <p className="relative z-10 text-[11.5px] font-extrabold text-[#FFF6E9] leading-snug">
              You have reached the threshold of the Pantheon. Ascension is now in your hands.
            </p>
            <div className="relative z-10 grid grid-cols-2 gap-2">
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
                className="apple-cta-sheen apple-btn-press min-h-[40px] rounded-xl bg-gradient-to-r from-[#F5B94A] to-[#FFD479] text-[#141117] text-[10px] font-black uppercase tracking-wider cursor-pointer"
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
                className="apple-btn-press df-mini-well min-h-[40px] rounded-xl border border-[#FFF6E9]/25 text-[#B8A9C9] text-[10px] font-black uppercase tracking-wider cursor-pointer"
              >
                DECLINE
              </button>
            </div>
          </div>
        )}

        <div
          data-scrollable="true"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3.5 py-2.5 pb-6 flex flex-col gap-2"
        >
          {ladderTab === 'LADDER' ? (
            <>
              <div className="apple-card relative overflow-hidden rounded-xl px-3 py-2 border border-[#F5B94A]/35 flex items-center justify-between gap-2">
                <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-xl" />
                <span className="relative z-10 text-[10px] font-bold text-[#B8A9C9]">
                  {player.rp >= 5000
                    ? 'Top 50 S-Rank Monarch Eligible at Season End.'
                    : `Reach 5,000 RP (S-Rank) for Global Ladder (${Math.max(0, 5000 - player.rp)} RP needed).`}
                </span>
                <span className="relative z-10 shrink-0 text-[9.5px] font-black text-[#FFD479] tabular-nums">
                  Gods: {player.seasonNewGodsAscended ?? 0}/{SEASON_NEW_GODS_CAP}
                </span>
              </div>

              {sRankBoard.map((entry, idx) => (
                <div
                  key={`${entry.username}-${idx}`}
                  data-testid={entry.isPlayer ? 'ladder-player-row' : undefined}
                  className={`relative overflow-hidden rounded-xl px-3 py-2 flex items-center justify-between gap-2 border ${
                    entry.isPlayer
                      ? 'apple-card border-[#6BCBEF]/70'
                      : 'lg-well border-[#FFF6E9]/10'
                  }`}
                >
                  {entry.isPlayer && (
                    <LiquidGlassOverlay tone="cyan" compact showCaustic={false} roundedClass="rounded-xl" />
                  )}
                  <div className="relative z-10 flex items-center gap-2 min-w-0">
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
                  <span className="relative z-10 text-xs font-black text-[#6BCBEF] tabular-nums shrink-0">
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
                  className="apple-cta-sheen apple-btn-press mt-1 min-h-[44px] h-11 rounded-xl bg-gradient-to-r from-[#F5B94A] to-[#F26B7A] border border-[#FFF6E9]/60 text-[11px] font-black tracking-wider text-[#141117] uppercase cursor-pointer"
                >
                  START SEASON {player.seasonNumber + 1} (SOFT RESET)
                </button>
              )}
            </>
          ) : (
            <>
              <div className="apple-card relative overflow-hidden rounded-xl px-3 py-2 border border-[#F5B94A]/40">
                <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-xl" />
                <p className="relative z-10 text-[10px] font-bold text-[#FFD479]">
                  Ascended Gods persist across all future seasons. Divine Hierarchy:
                </p>
                <p className="relative z-10 mt-0.5 text-[9px] font-semibold text-[#B8A9C9]">
                  {PANTHEON_DIVINE_RANKS.join(' › ')}
                </p>
              </div>

              {pantheonList.map((god, idx) => (
                <div
                  key={`${god.username}-${idx}`}
                  data-testid={god.isPlayer ? 'pantheon-player-row' : undefined}
                  className={`relative overflow-hidden rounded-xl px-3 py-2 flex items-center justify-between gap-2 border ${
                    god.isPlayer
                      ? 'apple-card border-[#FFD479]'
                      : 'lg-well border-[#FFF6E9]/14'
                  }`}
                >
                  {god.isPlayer && (
                    <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-xl" />
                  )}
                  <div className="relative z-10 flex items-center gap-2 min-w-0">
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
                  <span className="relative z-10 text-[11px] font-black text-[#FFD479] tabular-nums shrink-0">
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
          className="apple-cta-sheen apple-btn-press relative overflow-hidden rounded-2xl h-11 min-h-[44px] bg-gradient-to-r from-[#F5B94A] to-[#F26B7A] text-xs font-black tracking-[0.18em] text-[#141117] uppercase cursor-pointer"
        >
          <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-2xl" />
          <span className="relative z-10">Acknowledge</span>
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
          className="apple-cta-sheen apple-btn-press relative overflow-hidden rounded-2xl h-11 min-h-[44px] bg-gradient-to-r from-[#F5B94A] to-[#FFD479] text-[#141117] text-xs font-black tracking-widest uppercase cursor-pointer"
        >
          <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-2xl" />
          <span className="relative z-10">Dismiss Alert</span>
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
      <div className="lg-well rounded-2xl px-3 py-2.5 flex items-center justify-between">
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
          className="apple-btn-press df-mini-well rounded-xl min-h-[36px] px-3.5 text-xs font-black text-[#FFD479] cursor-pointer"
        >
          {player.scanlinesEnabled ? 'ON' : 'OFF'}
        </button>
      </div>
      <div className="lg-well rounded-2xl px-3 py-2.5 flex items-center justify-between">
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
          className="apple-btn-press df-mini-well rounded-xl min-h-[36px] px-3.5 text-xs font-black text-[#FFD479] cursor-pointer btn-equip-confirm"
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
          <div className="lg-well rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2">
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
              className="apple-btn-press df-mini-well rounded-xl min-h-[36px] px-3.5 text-xs font-black cursor-pointer btn-equip-confirm shrink-0"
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
  const swipeHandlers = useEdgeSwipeBack(onDismiss);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isPromo ? 'Rank Promotion' : 'Rank Demotion'}
      data-testid="rank-transition-overlay"
      {...swipeHandlers}
      className="absolute inset-0 z-50 bg-[#141117]/94 flex flex-col items-center justify-center p-5 text-center animate-window-enter"
    >
      <div className="apple-card relative overflow-hidden w-full max-w-[330px] rounded-[28px] p-5 flex flex-col items-center gap-4">
        <LiquidGlassOverlay tone={isPromo ? 'gold' : 'crimson'} roundedClass="rounded-[28px]" />
        <span
          className={`relative z-10 text-[10.5px] font-black tracking-[0.22em] uppercase ${
            isPromo ? 'text-[#FFD479]' : 'text-[#FF8FA3]'
          }`}
        >
          {isPromo ? 'RANK PROMOTION · CREST EVOLUTION' : 'RANK DEMOTION'}
        </span>

        <div className="relative z-10 w-32 h-32 flex items-center justify-center">
          {isPromo && (
            <>
              <div
                aria-hidden="true"
                className="animate-rank-shard pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <svg viewBox="0 0 120 120" fill="none" className="w-32 h-32">
                  <circle cx="60" cy="60" r="46" stroke="#FFD479" strokeWidth="2.4" strokeOpacity="0.85" />
                  <circle cx="60" cy="60" r="36" stroke="#FFF6E9" strokeWidth="1.4" strokeDasharray="6 6" strokeOpacity="0.72" />
                </svg>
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

        <div className="relative z-10 flex flex-col items-center gap-1">
          <p className="text-[11px] font-bold text-[#B8A9C9] uppercase">
            {fromTier.title} → {toTier.title}
          </p>
          <h2 className="rpg-engraved-title text-2xl font-black tracking-wide text-[#FFF6E9] uppercase">
            {toTier.title}
          </h2>
          <span className="text-xs font-black text-[#6BCBEF] tabular-nums">
            {rp.toLocaleString()} RP
          </span>
          <p className="lg-well mt-1 rounded-xl px-3 py-1.5 text-[11px] font-bold text-[#FFF6E9] max-w-[290px]">
            {toTier.unlockPerk}
          </p>
        </div>

        <button
          type="button"
          data-testid="dismiss-rank-transition-btn"
          onClick={onDismiss}
          className={`relative z-10 apple-cta-sheen apple-btn-press w-full max-w-[260px] min-h-[44px] h-11 rounded-2xl text-xs font-black tracking-[0.18em] uppercase cursor-pointer ${
            isPromo
              ? 'bg-gradient-to-r from-[#F5B94A] via-[#FFD479] to-[#E07A2E] text-[#141117]'
              : 'df-mini-well border border-[#FF8FA3]/60 text-[#FF8FA3]'
          }`}
        >
          {isPromo ? 'ACCEPT NEW RANK' : 'ACKNOWLEDGE'}
        </button>
      </div>
    </div>
  );
};
