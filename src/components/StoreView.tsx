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
  HeroRankCrestSvg,
  PlayerMascotPortraitSvg,
  ShadowDeckEmblem,
  TelegramStarCoinIcon,
} from '../icons';
import { LiquidGlassOverlay, useEdgeSwipeBack } from './LiquidGlassSurface';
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

const EmotePackMedallionSvg: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="emoteMaskGold" x1="6" y1="5" x2="30" y2="31" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF5D6" />
        <stop offset="0.52" stopColor="#FFD479" />
        <stop offset="100%" stopColor="#F26B7A" />
      </linearGradient>
    </defs>
    <circle cx="18" cy="18" r="13.5" fill="url(#emoteMaskGold)" stroke="#141117" strokeWidth="2.4" />
    <ellipse cx="13.2" cy="15.2" rx="2" ry="2.5" fill="#1A1120" />
    <ellipse cx="22.8" cy="15.2" rx="2" ry="2.5" fill="#1A1120" />
    <circle cx="12.6" cy="14.3" r="0.8" fill="#FFFDF8" />
    <circle cx="22.2" cy="14.3" r="0.8" fill="#FFFDF8" />
    <path d="M12.2 21.4C13.8 24.4 22.2 24.4 23.8 21.4" stroke="#1A1120" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M27.5 6.5L28.7 9.5L31.7 10.7L28.7 11.9L27.5 14.9L26.3 11.9L23.3 10.7L26.3 9.5L27.5 6.5Z" fill="#FFFDF8" stroke="#141117" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

const StoreItemArtwork: React.FC<{ itemId: StoreItemId; owned: boolean }> = ({
  itemId,
  owned,
}) => {
  if (itemId === 'living-card-art') {
    return (
      <div
        className="w-13 h-13 rounded-[16px] border border-[#2BE0C8]/55 flex items-center justify-center shrink-0 overflow-hidden"
        style={{
          background: 'radial-gradient(circle at 50% 30%, rgba(43, 224, 200, 0.28), #1C262B 78%)',
          boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.24), 0 3px 0 rgba(10,6,14,0.65)',
        }}
      >
        <PlayerMascotPortraitSvg rank="S" living={true} className="w-11 h-11 shrink-0" />
      </div>
    );
  }
  if (itemId === 'elite-aura') {
    return (
      <div
        className="w-13 h-13 rounded-[16px] border border-[#F5B94A]/55 flex items-center justify-center shrink-0"
        style={{
          background: 'radial-gradient(circle at 50% 30%, rgba(245, 185, 74, 0.3), #2B2032 78%)',
          boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.26), 0 3px 0 rgba(10,6,14,0.65)',
        }}
      >
        <AuraRingEmblemIcon unlocked={true} className="w-10 h-10 shrink-0" />
      </div>
    );
  }
  if (itemId === 'extra-emotes') {
    return (
      <div
        className="w-13 h-13 rounded-[16px] border border-[#FF8FA3]/55 flex items-center justify-center shrink-0"
        style={{
          background: 'radial-gradient(circle at 50% 30%, rgba(255, 143, 163, 0.3), #341E2F 78%)',
          boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.26), 0 3px 0 rgba(10,6,14,0.65)',
        }}
      >
        <EmotePackMedallionSvg className="w-9 h-9" />
      </div>
    );
  }
  return (
    <div
      className="w-13 h-13 rounded-[16px] border border-[#FFD479]/55 flex items-center justify-center shrink-0"
      style={{
        background: 'radial-gradient(circle at 50% 30%, rgba(255, 212, 121, 0.28), #2B2036 78%)',
        boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.26), 0 3px 0 rgba(10,6,14,0.65)',
      }}
    >
      <HeroRankCrestSvg
        rank={owned ? 'ASCENDED' : 'S'}
        eliteAura={true}
        className="w-10 h-10 shrink-0"
      />
    </div>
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
  const swipeHandlers = useEdgeSwipeBack(onClose);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Store"
      data-testid="store-screen"
      {...swipeHandlers}
      className="realm-royal-treasury rpg-contain absolute inset-0 z-40 pb-[76px] flex flex-col overflow-hidden animate-sheet-spring"
    >
      {/* Top Liquid Glass Store Header */}
      <header
        data-fall-panel="true"
        className="relative overflow-hidden shrink-0 mx-3 mt-2.5 apple-card rounded-[24px] px-3.5 py-2.5 flex items-center justify-between gap-2.5"
      >
        <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-[24px]" />
        <div className="relative z-10 flex items-center gap-2.5 min-w-0 flex-1">
          <span className="df-mini-well w-9.5 h-9.5 rounded-[12px] border border-[#F5B94A]/45 flex items-center justify-center shrink-0">
            <TelegramStarCoinIcon className="w-6 h-6 shrink-0" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] font-bold tracking-tight text-[#FFF6E9] leading-none">
              Store
            </h1>
            <p className="text-[11px] font-medium text-[#FFD479]/85 truncate mt-1">
              Telegram Stars · Zero Pay-to-Win
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="store-open-deck-btn"
            onClick={() => onOpenWindow({ type: 'deck' })}
            className="apple-btn-press apple-pill df-mini-well min-h-[34px] rounded-full px-3 border border-white/16 gap-1.5 text-[11px] font-bold text-[#FFF6E9] cursor-pointer"
          >
            <ShadowDeckEmblem className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">Deck {equippedCount}/5</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Store"
            className="apple-btn-press df-mini-well w-11 h-11 min-w-[44px] min-h-[44px] -mr-1.5 rounded-full border border-white/16 flex items-center justify-center cursor-pointer shrink-0"
          >
            <CloseRuneIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Segmented Filter Tabs + Living Pass Expiry */}
      <div data-fall-panel="true" className="mx-3 mt-2.5 shrink-0 flex items-center justify-between gap-2">
        <div className="lg-well grid grid-cols-3 rounded-full p-1 gap-1 flex-1 min-w-0">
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
                className={`apple-btn-press relative overflow-hidden min-h-[32px] rounded-full px-2 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap leading-none flex items-center justify-center ${
                  active
                    ? 'bg-gradient-to-b from-[#FFD479] to-[#E5A332] text-[#1A1104] border-t border-[#FFF6E9]/55'
                    : 'text-white/70 hover:text-white'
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
            className="apple-pill df-mini-well min-h-[28px] rounded-full px-2.5 border border-[#2BD37F]/55 text-[10px] font-bold text-[#5BF0A4] shrink-0"
          >
            {formatLivingArtExpiry(player.livingCardArtExpiresAt).label}
          </span>
        )}
      </div>

      {/* Hero Living Card Art Pass Showcase Banner with Liquid Glass Pedestal */}
      {player.deck[0] && (
        <div
          data-fall-panel="true"
          data-testid="store-art-preview"
          className="relative overflow-hidden mx-3 mt-2.5 shrink-0 apple-card rounded-[24px] p-4 flex items-center justify-between gap-3.5"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 64% 92% at 86% 52%, rgba(245, 185, 74, 0.22), transparent 72%), linear-gradient(166deg, rgba(44, 34, 52, 0.96) 0%, rgba(25, 20, 31, 0.98) 100%)',
          }}
        >
          <LiquidGlassOverlay tone="gold" showSecondaryCaustic roundedClass="rounded-[24px]" />
          <div className="relative z-10 min-w-0 flex-1 flex flex-col gap-1.5">
            <span className="apple-pill df-mini-well self-start min-h-[24px] rounded-full px-2.5 border border-[#F5B94A]/45 text-[10px] font-bold uppercase tracking-wide text-[#FFD479]">
              Featured Preview
            </span>
            <p className="text-[16px] font-semibold text-[#FFF6E9] leading-snug line-clamp-2">
              {player.deck[0].name}
            </p>
            <p className="text-[12px] font-medium text-white/65 leading-snug line-clamp-2">
              Illustrated cards with breathing motion, blinking eyes &amp; warm aura.
            </p>
          </div>
          <div
            className="relative z-10 shrink-0 rounded-[20px] px-3 pt-2.5 pb-3 flex items-center justify-center border border-[#F5B94A]/35 overflow-hidden"
            style={{
              background:
                'radial-gradient(ellipse 80% 70% at 50% 62%, rgba(245, 185, 74, 0.24), rgba(20, 15, 26, 0.9) 78%)',
              boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.18), 0 6px 0 rgba(10,6,14,0.58)',
            }}
          >
            <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-[20px]" />
            <div className="relative z-10">
              <RpgCard
                cardId={player.deck[0].id}
                name={player.deck[0].name}
                rarity={player.deck[0].rarity}
                atk={player.deck[0].atk}
                def={player.deck[0].def}
                hp={player.deck[0].hp}
                special={player.deck[0].special}
                element={player.deck[0].element}
                upgradeLevel={player.deck[0].upgradeLevel}
                starTier={player.deck[0].starTier}
                artSourceName={player.deck[0].artSourceName}
                artMotifKey={player.deck[0].artMotifKey}
                artUrl={player.deck[0].artUrl}
                serialNumber={player.deck[0].serialNumber}
                existingCount={player.deck[0].existingCount}
                maxSupply={player.deck[0].maxSupply}
                livingCardArt={Boolean(player.livingCardArt)}
                size="slot"
              />
            </div>
          </div>
        </div>
      )}

      {/* Store Items List */}
      <div
        data-scrollable="true"
        data-fall-panel="true"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3 pt-2.5 pb-6 flex flex-col gap-3"
      >
        {visibleItems.map((item) => {
          const owned = Boolean(item.owned || isStoreItemOwned(player, item.id));
          const gifted = Boolean(item.gifted || player.storeGiftedItems?.includes(item.id));
          const stars = item.effectiveStars ?? item.defaultStars;
          const isPriceless = !owned && (Boolean(item.isPriceless) || (stars === 0 && !item.isGiftedFree));
          const isFreeGift = !owned && Boolean(item.isGiftedFree);
          const isBusy = busyItemId === item.id;
          const isLivingPassOwned = owned && item.id === 'living-card-art';
          const rowTone =
            item.id === 'living-card-art'
              ? 'emerald'
              : item.id === 'elite-aura'
                ? 'gold'
                : item.id === 'extra-emotes'
                  ? 'crimson'
                  : 'violet';

          return (
            <div
              key={item.id}
              data-testid={`store-item-${item.id}`}
              className="apple-card relative shrink-0 rounded-[24px] p-3.5 flex flex-col gap-2.5 overflow-hidden"
              style={
                item.id === 'living-card-art'
                  ? {
                      backgroundImage:
                        'radial-gradient(circle at 12% 14%, rgba(245, 185, 74, 0.18), transparent 56%), linear-gradient(172deg, rgba(44, 34, 48, 0.96) 0%, rgba(26, 22, 31, 0.96) 100%)',
                    }
                  : undefined
              }
            >
              <LiquidGlassOverlay tone={rowTone} compact roundedClass="rounded-[24px]" />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <StoreItemArtwork itemId={item.id} owned={owned} />

                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <h2 className="text-[15px] font-semibold text-[#FFF6E9] leading-snug line-clamp-2">
                      {item.title}
                    </h2>
                    <div className="flex items-baseline flex-wrap gap-1.5">
                      {isFreeGift ? (
                        <span className="inline-flex items-center min-h-[22px] rounded-full px-2 bg-[#FF5C7A] text-[10px] font-bold text-white whitespace-nowrap leading-none">
                          Gifted · Free
                        </span>
                      ) : isPriceless ? (
                        <span className="inline-flex items-center min-h-[22px] rounded-full px-2 bg-[#2BD37F] text-[10px] font-bold text-[#092115] whitespace-nowrap leading-none">
                          Priceless
                        </span>
                      ) : item.badge ? (
                        <span className="df-mini-well inline-flex items-center min-h-[22px] rounded-full px-2 border border-[#F5B94A]/50 text-[10px] font-bold text-[#FFD479] whitespace-nowrap leading-none">
                          {item.badge}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[12px] font-medium text-white/65 leading-snug line-clamp-2">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                {!isLivingPassOwned && (
                  <div className="shrink-0 self-center">
                    {owned ? (
                      <span
                        data-testid={`store-owned-${item.id}`}
                        className={`apple-pill animate-check-pop min-h-[34px] rounded-full px-3 gap-1.5 text-[11px] font-bold border ${
                          gifted
                            ? 'bg-[#FF5C7A]/20 border-[#FF5C7A]/60 text-[#FF8FA3]'
                            : 'bg-[#143728] border-[#2BD37F]/60 text-[#5BF0A4]'
                        }`}
                      >
                        <CheckRuneIcon className={`w-3.5 h-3.5 shrink-0 ${gifted ? 'text-[#FF8FA3]' : 'text-[#5BF0A4]'}`} />
                        <span>{gifted ? 'Gifted' : 'Owned'}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        data-testid={`store-buy-${item.id}`}
                        disabled={Boolean(busyItemId)}
                        onClick={() => handlePurchase(item)}
                        className={`apple-btn-press apple-cta-sheen min-h-[38px] rounded-full px-3.5 inline-flex items-center justify-center gap-1.5 text-[12px] font-extrabold cursor-pointer disabled:opacity-50 whitespace-nowrap leading-none ${
                          isFreeGift || isPriceless ? 'apple-cta-green' : 'df-scenario-slab'
                        }`}
                      >
                        <TelegramStarCoinIcon className="w-4 h-4 shrink-0" />
                        <span className="tabular-nums">
                          {isBusy ? '...' : isPriceless ? 'Claim' : isFreeGift ? 'Claim Free' : item.id === 'living-card-art' ? `${stars} ★ / 30d` : `${stars} ★`}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Dedicated uncluttered footer row when Living Card Art Pass is active */}
              {isLivingPassOwned && (
                <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <span
                    data-testid={`store-owned-${item.id}`}
                    className="apple-pill animate-check-pop min-h-[30px] rounded-full px-3 gap-1.5 text-[11px] font-bold border bg-[#143728] border-[#2BD37F]/55 text-[#5BF0A4]"
                  >
                    <CheckRuneIcon className="w-3.5 h-3.5 text-[#5BF0A4] shrink-0" />
                    <span>{formatLivingArtExpiry(item.expiresAt ?? player.livingCardArtExpiresAt).label}</span>
                  </span>
                  <button
                    type="button"
                    data-testid={`store-renew-${item.id}`}
                    disabled={Boolean(busyItemId)}
                    onClick={() => handlePurchase(item, true)}
                    className="apple-cta-green apple-cta-sheen apple-btn-press min-h-[36px] rounded-full px-3.5 inline-flex items-center justify-center gap-1.5 text-[12px] font-extrabold cursor-pointer disabled:opacity-50 whitespace-nowrap leading-none"
                  >
                    <TelegramStarCoinIcon className="w-4 h-4 shrink-0" />
                    <span className="tabular-nums">{isBusy ? '...' : `Renew ${stars} ★`}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
