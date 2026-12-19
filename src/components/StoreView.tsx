import React, { useEffect, useState } from 'react';
import {
  STORE_CATALOG,
  formatLivingArtExpiry,
  getNormalizedDeckSlots,
  isLivingCardArtActive,
  isStoreItemOwned,
  type ActiveWindow,
  type PlayerState,
  type StoreItemDef,
  type StoreItemId,
} from '../gameState';
import {
  createStoreStarInvoice,
  fetchStoreCatalog,
  verifyStoreStarsPurchase,
} from '../apiClient';
import {
  AuraRingEmblemIcon,
  CheckRuneIcon,
  CloseRuneIcon,
  CrimsonGateSigil,
  HeroRankCrestSvg,
  PlayerMascotPortraitSvg,
  ShadowDeckEmblem,
  TelegramStarCoinIcon,
} from '../icons';
import { RpgCard } from './RpgCard';
import type { NoticeInput } from './StackedToastHost';

interface StoreViewProps {
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  onOpenWindow: (win: ActiveWindow) => void;
  onClose: () => void;
  onNotice: (notice: NoticeInput) => void;
}

type StoreFilter = 'all' | 'art' | 'cosmetics';

const StoreItemArtwork: React.FC<{ itemId: StoreItemId; owned: boolean }> = ({
  itemId,
  owned,
}) => {
  if (itemId === 'living-card-art') {
    return (
      <PlayerMascotPortraitSvg
        rank="S"
        living={true}
        className="w-12 h-12 shrink-0"
      />
    );
  }
  if (itemId === 'elite-aura') {
    return <AuraRingEmblemIcon unlocked={true} className="w-12 h-12 shrink-0" />;
  }
  if (itemId === 'extra-emotes') {
    return (
      <div className="w-12 h-12 rounded-2xl bg-[#16121A] border border-white/12 flex items-center justify-center shrink-0">
        <CrimsonGateSigil className="w-8 h-8" />
      </div>
    );
  }
  return (
    <HeroRankCrestSvg
      rank={owned ? 'ASCENDED' : 'S'}
      eliteAura={true}
      className="w-12 h-12 shrink-0"
    />
  );
};

export const StoreView: React.FC<StoreViewProps> = ({
  player,
  setPlayer,
  onOpenWindow,
  onClose,
  onNotice,
}) => {
  const [items, setItems] = useState<StoreItemDef[]>(() =>
    STORE_CATALOG.map((it) => ({
      ...it,
      effectiveStars: it.defaultStars,
      isGiftedFree: false,
      owned: isStoreItemOwned(player, it.id),
    })),
  );
  const [busyItemId, setBusyItemId] = useState<StoreItemId | null>(null);
  const [filter, setFilter] = useState<StoreFilter>('all');

  useEffect(() => {
    let cancelled = false;
    void fetchStoreCatalog(player).then((res) => {
      if (!cancelled) {
        setItems(res.items);
        if (res.fromServer && res.player) {
          setPlayer(res.player);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshCatalog = async (nextPlayer: PlayerState) => {
    const res = await fetchStoreCatalog(nextPlayer);
    setItems(res.items);
  };

  const handlePurchase = async (item: StoreItemDef, isRenew = false) => {
    if (busyItemId) return;
    if (!isRenew && (item.owned || isStoreItemOwned(player, item.id))) {
      onNotice({ title: `${item.title} Already Owned`, kind: 'star' });
      return;
    }

    setBusyItemId(item.id);
    try {
      const invoice = await createStoreStarInvoice(item.id, player, isRenew ? { renew: true } : undefined);

      if (invoice.alreadyOwned && invoice.player) {
        setPlayer(invoice.player);
        await refreshCatalog(invoice.player);
        onNotice({ title: `${item.title} Already Active`, kind: 'star' });
        return;
      }

      if (invoice.unlockedImmediately && invoice.player) {
        setPlayer(invoice.player);
        await refreshCatalog(invoice.player);
        onNotice({
          title: invoice.isPriceless ? `${item.title} Claimed (PRICELESS)` : `${item.title} Claimed Free`,
          subtitle: invoice.isGiftedFree ? 'GIFTED by Admin · Added to Vault' : 'Unlocked in your Vault',
          kind: 'star',
        });
        return;
      }

      const tgOpenInvoice = window.Telegram?.WebApp?.openInvoice;
      if (invoice.invoiceUrl && tgOpenInvoice) {
        const status = await new Promise<string>((resolve) => {
          tgOpenInvoice(invoice.invoiceUrl!, (st) => resolve(st));
        });
        const verified = await verifyStoreStarsPurchase(
          {
            invoiceId: invoice.invoiceId,
            payload: invoice.payload,
            itemId: item.id,
            status,
          },
          player,
        );
        if (verified.player) {
          setPlayer(verified.player);
          await refreshCatalog(verified.player);
        }
        if (status !== 'paid' || !verified.unlocked) {
          const normalized = status.toLowerCase();
          onNotice({
            title:
              normalized === 'refunded'
                ? 'Telegram Stars Refunded'
                : normalized === 'failed'
                  ? 'Telegram Stars Payment Failed'
                  : 'Telegram Stars Checkout Cancelled',
            subtitle:
              normalized === 'refunded'
                ? `${item.title} refund processed cleanly`
                : `No Stars charged (${status})`,
            kind: 'warn',
          });
          return;
        }
        onNotice({
          title: `Unlocked ${item.title}`,
          subtitle: `Paid ${invoice.amountStars ?? item.defaultStars} Telegram Stars`,
          kind: 'star',
        });
        return;
      }

      // Preview checkout flow when running outside Telegram WebApp or without bot token
      const confirmed = await verifyStoreStarsPurchase(
        {
          invoiceId: invoice.invoiceId ?? `preview-inv-${item.id}`,
          payload: invoice.payload,
          itemId: item.id,
          status: 'paid',
          previewToken: invoice.previewToken,
        },
        player,
      );
      setPlayer(confirmed.player);
      await refreshCatalog(confirmed.player);
      onNotice({
        title: `Unlocked ${item.title}`,
        subtitle:
          item.id === 'living-card-art'
            ? 'Card eyes, expressions & embers are now alive!'
            : 'Cosmetic unlocked via Stars Preview',
        kind: 'star',
      });
    } catch (err) {
      onNotice({
        title: 'Store Purchase Failed',
        subtitle: err instanceof Error ? err.message : 'Try again shortly',
        kind: 'warn',
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const equippedCount = getNormalizedDeckSlots(player).filter((s) => s !== null).length;
  const visibleItems = items.filter((it) => {
    if (filter === 'all') return true;
    if (filter === 'art') return it.id === 'living-card-art' || it.id === 'elite-aura';
    return it.id !== 'living-card-art' && it.id !== 'elite-aura';
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Store"
      data-testid="store-screen"
      className="realm-royal-treasury rpg-contain absolute inset-0 z-40 pb-[66px] flex flex-col overflow-hidden animate-window-enter"
    >
      {/* Top Apple Collectible Store Header */}
      <header
        data-fall-panel="true"
        className="shrink-0 mx-3 mt-2.5 apple-card rounded-[24px] px-3.5 py-2.5 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <TelegramStarCoinIcon className="w-6.5 h-6.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[20px] font-extrabold tracking-tight text-[#FFF6E9] leading-none truncate">
              Store
            </h1>
            <p className="text-[10.5px] font-semibold text-[#F5B94A] truncate mt-0.5">
              Telegram Stars · Zero Pay-to-Win
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="store-open-deck-btn"
            onClick={() => onOpenWindow({ type: 'deck' })}
            className="rounded-full px-2.5 py-1.5 bg-[#16121A] border border-white/12 flex items-center gap-1 text-[11px] font-bold text-[#FFF6E9] cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
          >
            <ShadowDeckEmblem className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">Deck {equippedCount}/5</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Store"
            className="w-8.5 h-8.5 rounded-full bg-[#16121A] border border-white/12 flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
          >
            <CloseRuneIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Segmented Category Filter + Living Pass Expiry Status */}
      <div data-fall-panel="true" className="mx-3 mt-2 shrink-0 flex flex-wrap items-center justify-between gap-1.5">
        <div className="inline-flex items-center rounded-full bg-[#16121A]/90 border border-white/10 p-1 gap-0.5 max-w-full">
          {[
            { id: 'all' as const, label: 'Featured' },
            { id: 'art' as const, label: 'Art & Aura' },
            { id: 'cosmetics' as const, label: 'Cosmetics' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#F5B94A] text-[#1A1104]'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {isLivingCardArtActive(player) && (
          <span
            data-testid="store-living-art-expiry"
            className="rounded-full px-2 py-0.5 bg-[#2BE07A]/20 border border-[#2BE07A]/55 text-[9.5px] font-bold text-[#2BE07A] whitespace-nowrap"
          >
            {formatLivingArtExpiry(player.livingCardArtExpiresAt).label}
          </span>
        )}
      </div>

      {/* Hero Living Card Art Pass Showcase Banner */}
      {player.deck[0] && (
        <div
          data-fall-panel="true"
          data-testid="store-art-preview"
          className="mx-3 mt-2 shrink-0 apple-card rounded-[24px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 overflow-hidden"
        >
          <div className="min-w-0 flex-1">
            <span className="inline-block rounded-full px-2 py-0.5 bg-[#F5B94A]/18 text-[9.5px] font-bold uppercase tracking-wide text-[#F5B94A]">
              Living Card Art Preview
            </span>
            <p className="text-[15px] font-extrabold text-[#FFF6E9] leading-tight truncate mt-1">
              {player.deck[0].name}
            </p>
            <p className="text-[11.5px] font-medium text-white/60 leading-snug mt-0.5 line-clamp-2">
              Crisp 2D illustrated cards with breathing animation, blinking eyes &amp; aura.
            </p>
          </div>
          <div className="shrink-0">
            <RpgCard
              cardId={player.deck[0].id}
              name={player.deck[0].name}
              rarity={player.deck[0].rarity}
              atk={player.deck[0].atk}
              def={player.deck[0].def}
              hp={player.deck[0].hp}
              special={player.deck[0].special}
              upgradeLevel={player.deck[0].upgradeLevel}
              starTier={player.deck[0].starTier}
              artSourceName={player.deck[0].artSourceName}
              artMotifKey={player.deck[0].artMotifKey}
              serialNumber={player.deck[0].serialNumber}
              existingCount={player.deck[0].existingCount}
              maxSupply={player.deck[0].maxSupply}
              livingCardArt={Boolean(player.livingCardArt)}
              size="slot"
            />
          </div>
        </div>
      )}

      {/* Store Items List */}
      <div
        data-scrollable="true"
        data-fall-panel="true"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3 py-2 flex flex-col gap-2.5"
      >
        {visibleItems.map((item) => {
          const owned = Boolean(item.owned || isStoreItemOwned(player, item.id));
          const gifted = Boolean(item.gifted || player.storeGiftedItems?.includes(item.id));
          const stars = item.effectiveStars ?? item.defaultStars;
          const isPriceless = !owned && (Boolean(item.isPriceless) || (stars === 0 && !item.isGiftedFree));
          const isFreeGift = !owned && Boolean(item.isGiftedFree);
          const isBusy = busyItemId === item.id;

          return (
            <div
              key={item.id}
              data-testid={`store-item-${item.id}`}
              className="apple-card rounded-[24px] p-3 flex items-center justify-between gap-2.5 overflow-hidden"
              style={
                item.id === 'living-card-art'
                  ? {
                      backgroundImage:
                        'radial-gradient(circle at 12% 14%, rgba(245, 185, 74, 0.18), transparent 56%), linear-gradient(172deg, rgba(44, 34, 48, 0.94) 0%, rgba(26, 22, 31, 0.94) 100%)',
                    }
                  : undefined
              }
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <StoreItemArtwork itemId={item.id} owned={owned} />

                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                  <div className="flex items-center gap-1 flex-wrap min-w-0">
                    <h2 className="text-[14px] font-extrabold text-[#FFF6E9] leading-tight truncate max-w-full">
                      {item.title}
                    </h2>
                    {isFreeGift ? (
                      <span className="rounded-full px-1.5 py-[1px] bg-[#FF5C7A] text-[9.5px] font-extrabold text-white whitespace-nowrap shrink-0">
                        Gifted · Free
                      </span>
                    ) : isPriceless ? (
                      <span className="rounded-full px-1.5 py-[1px] bg-[#2BE07A] text-[9.5px] font-extrabold text-[#0B2014] whitespace-nowrap shrink-0">
                        Priceless
                      </span>
                    ) : item.badge ? (
                      <span className="rounded-full px-1.5 py-[1px] bg-[#16121A] border border-[#F5B94A]/45 text-[9.5px] font-bold text-[#F5B94A] whitespace-nowrap shrink-0">
                        {item.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11.5px] font-medium text-white/60 leading-snug line-clamp-2">
                    {item.subtitle}
                  </p>
                </div>
              </div>

              <div className="shrink-0 max-w-[116px] flex flex-col items-end gap-1">
                {owned && item.id === 'living-card-art' ? (
                  <>
                    <span
                      data-testid={`store-owned-${item.id}`}
                      className="rounded-full px-2 py-0.5 flex items-center gap-1 text-[9.5px] font-bold border bg-[#2BE07A]/18 border-[#2BE07A]/55 text-[#2BE07A] whitespace-nowrap"
                    >
                      <CheckRuneIcon className="w-2.5 h-2.5 text-[#2BE07A] shrink-0" />
                      <span>{formatLivingArtExpiry(item.expiresAt ?? player.livingCardArtExpiresAt).label}</span>
                    </span>
                    <button
                      type="button"
                      data-testid={`store-renew-${item.id}`}
                      disabled={Boolean(busyItemId)}
                      onClick={() => handlePurchase(item, true)}
                      className="apple-cta-green rounded-full px-2.5 py-1 flex items-center gap-1 text-[10.5px] font-extrabold cursor-pointer active:scale-95 transition-transform disabled:opacity-50 whitespace-nowrap"
                    >
                      <TelegramStarCoinIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="tabular-nums">{isBusy ? '...' : `Renew ${stars} ★`}</span>
                    </button>
                  </>
                ) : owned ? (
                  <span
                    data-testid={`store-owned-${item.id}`}
                    className={`rounded-full px-2.5 py-1 flex items-center gap-1 text-[10.5px] font-extrabold border whitespace-nowrap ${
                      gifted
                        ? 'bg-[#FF5C7A]/20 border-[#FF5C7A]/60 text-[#FF8FA3]'
                        : 'bg-[#2BE07A]/20 border-[#2BE07A]/60 text-[#2BE07A]'
                    }`}
                  >
                    <CheckRuneIcon className={`w-3 h-3 shrink-0 ${gifted ? 'text-[#FF8FA3]' : 'text-[#2BE07A]'}`} />
                    <span>{gifted ? 'Gifted' : 'Owned'}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid={`store-buy-${item.id}`}
                    disabled={Boolean(busyItemId)}
                    onClick={() => handlePurchase(item)}
                    className={`rounded-full px-3 py-1.5 flex items-center gap-1 text-[11px] font-extrabold cursor-pointer active:scale-95 transition-transform disabled:opacity-50 whitespace-nowrap ${
                      isFreeGift || isPriceless ? 'apple-cta-green' : 'df-scenario-slab'
                    }`}
                  >
                    <TelegramStarCoinIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="tabular-nums">
                      {isBusy ? '...' : isPriceless ? 'Claim' : isFreeGift ? 'Claim Free' : item.id === 'living-card-art' ? `${stars} ★ / 30d` : `${stars} ★`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
