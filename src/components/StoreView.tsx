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
      <div className="df-mini-well w-12 h-12 rounded-2xl flex items-center justify-center shrink-0">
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Store"
      data-testid="store-screen"
      className="realm-royal-treasury rpg-contain absolute inset-0 z-40 pb-[58px] flex flex-col overflow-hidden animate-window-enter"
    >
      {/* Top Warm Collectible Store Header */}
      <header
        data-fall-panel="true"
        className="shrink-0 mx-3 mt-2.5 df-capsule rounded-[22px] px-3 py-2 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 min-w-0">
          <TelegramStarCoinIcon className="w-6 h-6 shrink-0" />
          <div className="min-w-0">
            <h1 className="rpg-engraved-title text-[14px] font-black tracking-[0.14em] text-[#FFF6E9] uppercase leading-none">
              STORE
            </h1>
            <p className="text-[9.5px] font-bold text-[#FFD479] truncate mt-0.5">
              Telegram Stars · Cosmetics &amp; Living Art
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="store-open-deck-btn"
            onClick={() => onOpenWindow({ type: 'deck' })}
            className="df-mini-well rounded-full px-2.5 py-1 flex items-center gap-1 text-[9.5px] font-black text-[#FFF6E9] cursor-pointer active:scale-95"
          >
            <ShadowDeckEmblem className="w-3.5 h-3.5 shrink-0" />
            <span>Deck {equippedCount}/5</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Store"
            className="df-mini-well w-7.5 h-7.5 rounded-full flex items-center justify-center cursor-pointer active:scale-90"
          >
            <CloseRuneIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Cosmetic Promise Pill + Pure 2D Living Card Art Showcase */}
      <div data-fall-panel="true" className="mx-3 mt-2 shrink-0 flex items-center justify-between gap-2 px-1">
        <span className="text-[9.5px] font-extrabold tracking-wider text-[#B8A9C9] uppercase">
          Pure Visual Upgrades · Zero Pay-to-Win
        </span>
        {isLivingCardArtActive(player) && (
          <span
            data-testid="store-living-art-expiry"
            className="rounded-full px-2.5 py-0.5 bg-[#3DDC97]/20 border border-[#3DDC97]/75 text-[8.5px] font-black text-[#B7F7DC] whitespace-nowrap"
          >
            {formatLivingArtExpiry(player.livingCardArtExpiresAt).label}
          </span>
        )}
      </div>

      {player.deck[0] && (
        <div
          data-fall-panel="true"
          data-testid="store-art-preview"
          className="mx-3 mt-1.5 shrink-0 df-sculpted-tablet rounded-[20px] px-3 py-2 flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex-1">
            <span className="inline-block text-[8px] font-black uppercase tracking-[0.18em] text-[#FFD479]">
              Living Card Art Preview
            </span>
            <p className="text-[11.5px] font-black text-[#FFF6E9] leading-tight truncate mt-0.5">
              {player.deck[0].name}
            </p>
            <p className="text-[9px] font-semibold text-[#B8A9C9] leading-snug mt-0.5">
              Crisp 2D illustrated cards with animated eyes, expressions &amp; aura.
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

      {/* Store Items List (fits cleanly or scrolls inside container) */}
      <div
        data-scrollable="true"
        data-fall-panel="true"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3 py-2 flex flex-col gap-2"
      >
        {items.map((item) => {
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
              className="df-sculpted-tablet rounded-[22px] p-2.5 flex items-center justify-between gap-2.5"
              style={
                item.id === 'living-card-art'
                  ? {
                      background:
                        'radial-gradient(circle at 14% 12%, rgba(245, 185, 74, 0.22), transparent 54%), linear-gradient(168deg, #302235 0%, #231C2A 60%, #1A1420 100%)',
                    }
                  : undefined
              }
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <StoreItemArtwork itemId={item.id} owned={owned} />

                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-[12.5px] font-black text-[#FFF6E9] leading-tight truncate">
                      {item.title}
                    </h2>
                    {isFreeGift ? (
                      <span className="rounded-full px-2 py-[1px] bg-[#F26B7A] border border-[#FFF6E9]/70 text-[8px] font-black text-[#1C1422] whitespace-nowrap">
                        GIFTED · FREE
                      </span>
                    ) : isPriceless ? (
                      <span className="rounded-full px-2 py-[1px] bg-[#3DDC97] text-[8px] font-black text-[#11241B] whitespace-nowrap">
                        PRICELESS
                      </span>
                    ) : item.badge ? (
                      <span className="rounded-full px-2 py-[1px] bg-[#2D2436] border border-[#F5B94A]/55 text-[7.5px] font-black text-[#FFD479] whitespace-nowrap">
                        {item.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[9.5px] font-semibold text-[#B8A9C9] leading-snug line-clamp-2">
                    {item.subtitle}
                  </p>
                </div>
              </div>

              <div className="shrink-0 flex flex-col items-end gap-1">
                {owned && item.id === 'living-card-art' ? (
                  <>
                    <span
                      data-testid={`store-owned-${item.id}`}
                      className="rounded-full px-2.5 py-0.5 flex items-center gap-1 text-[8.5px] font-black border bg-[#3DDC97]/20 border-[#3DDC97] text-[#B7F7DC] whitespace-nowrap"
                    >
                      <CheckRuneIcon className="w-3 h-3 text-[#3DDC97]" />
                      <span>{formatLivingArtExpiry(item.expiresAt ?? player.livingCardArtExpiresAt).label}</span>
                    </span>
                    <button
                      type="button"
                      data-testid={`store-renew-${item.id}`}
                      disabled={Boolean(busyItemId)}
                      onClick={() => handlePurchase(item, true)}
                      className="rounded-xl px-2.5 py-1 flex items-center gap-1 text-[9.5px] font-black text-[#231407] cursor-pointer active:scale-95 transition-transform disabled:opacity-50 border-t border-[#FFF6E9]/85 border-b border-[#8C5B14]"
                      style={{
                        background: 'linear-gradient(135deg, #FFD479 0%, #F5B94A 58%, #D98E26 100%)',
                        boxShadow: '2px 2px 0 rgba(12, 8, 16, 0.85)',
                      }}
                    >
                      <TelegramStarCoinIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="tabular-nums">{isBusy ? '...' : `Renew 30d (${stars} ★)`}</span>
                    </button>
                  </>
                ) : owned ? (
                  <span
                    data-testid={`store-owned-${item.id}`}
                    className={`rounded-xl px-2.5 py-1.5 flex items-center gap-1 text-[10px] font-black border ${
                      gifted
                        ? 'bg-[#F26B7A]/20 border-[#F26B7A] text-[#FFD3DA]'
                        : 'bg-[#3DDC97]/20 border-[#3DDC97] text-[#B7F7DC]'
                    }`}
                  >
                    <CheckRuneIcon className={`w-3.5 h-3.5 ${gifted ? 'text-[#F26B7A]' : 'text-[#3DDC97]'}`} />
                    <span>{gifted ? 'GIFTED' : 'OWNED'}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid={`store-buy-${item.id}`}
                    disabled={Boolean(busyItemId)}
                    onClick={() => handlePurchase(item)}
                    className="rounded-xl px-2.5 py-1.5 flex items-center gap-1 text-[10.5px] font-black text-[#231407] cursor-pointer active:scale-95 transition-transform disabled:opacity-50 border-t border-[#FFF6E9]/85 border-b border-[#8C5B14]"
                    style={{
                      background: isFreeGift || isPriceless
                        ? 'linear-gradient(135deg, #FFD479 0%, #3DDC97 100%)'
                        : 'linear-gradient(135deg, #FFD479 0%, #F5B94A 58%, #D98E26 100%)',
                      boxShadow: '2px 3px 0 rgba(12, 8, 16, 0.88)',
                    }}
                  >
                    <TelegramStarCoinIcon className="w-4 h-4 shrink-0" />
                    <span className="tabular-nums">
                      {isBusy ? '...' : isPriceless ? 'PRICELESS' : isFreeGift ? 'CLAIM FREE' : item.id === 'living-card-art' ? `${stars} ★ / 30d` : `${stars} ★`}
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
