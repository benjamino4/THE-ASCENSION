import React, { useEffect, useRef, useState } from 'react';
import { getCardElement, type MailboxCardPreview, type MailboxNotification } from '../gameState';
import { CloseRuneIcon, MailboxEnvelopeIcon } from '../icons';
import { CardVectorIllustration } from './CardIllustrations';
import { LiquidGlassOverlay, useEdgeSwipeBack } from './LiquidGlassSurface';
import { RpgCard } from './RpgCard';
import { TappingHandLoader } from './TappingHandLoader';

interface MailboxOverlayProps {
  open: boolean;
  notifications: MailboxNotification[];
  unreadCount: number;
  loading?: boolean;
  onRefresh: () => void;
  onMarkRead: (ids?: string[]) => void;
  onClose: () => void;
}

const CATEGORY_STYLE: Record<
  MailboxNotification['category'],
  { label: string; bg: string; border: string; text: string }
> = {
  ADJUSTMENT: {
    label: 'Adjustment',
    bg: '#2C1D3B',
    border: '#C084FC',
    text: '#E9D5FF',
  },
  SYSTEM: {
    label: 'System',
    bg: '#192A38',
    border: '#2BE0C8',
    text: '#CFEFFF',
  },
  NEW_CARD: {
    label: 'New Card',
    bg: '#352514',
    border: '#F5B94A',
    text: '#FFD479',
  },
  GIFT: {
    label: 'Gift',
    bg: '#153328',
    border: '#2BE07A',
    text: '#B7F7DC',
  },
  REWARD: {
    label: 'Reward',
    bg: '#3A1822',
    border: '#FF5C7A',
    text: '#FFD3DA',
  },
  STORE: {
    label: 'Store',
    bg: '#153328',
    border: '#2BE07A',
    text: '#B7F7DC',
  },
  RANK: {
    label: 'Rank',
    bg: '#3A1822',
    border: '#FF5C7A',
    text: '#FFD3DA',
  },
};

function formatMailTime(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString();
}

export const MailboxOverlay: React.FC<MailboxOverlayProps> = ({
  open,
  notifications,
  unreadCount,
  loading = false,
  onRefresh,
  onMarkRead,
  onClose,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [previewCard, setPreviewCard] = useState<MailboxCardPreview | null>(null);
  const [dismissingIds, setDismissingIds] = useState<Record<string, number>>({});
  const [pullOffset, setPullOffset] = useState(0);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const [topSwipeOffset, setTopSwipeOffset] = useState<{ x: number; y: number } | null>(null);

  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const pullStartYRef = useRef<number | null>(null);
  const cardDragStartRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const timerRefs = useRef<number[]>([]);

  useEffect(() => {
    if (!open) {
      setExpanded(false);
      setPreviewCard(null);
      setDismissingIds({});
      setPullOffset(0);
      setTopSwipeOffset(null);
    }
    return () => {
      timerRefs.current.forEach((id) => window.clearTimeout(id));
      timerRefs.current = [];
    };
  }, [open]);

  const swipeHandlers = useEdgeSwipeBack(
    () => {
      if (previewCard) setPreviewCard(null);
      else onClose();
    },
    open,
  );

  if (!open) return null;

  const sorted = [...notifications].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );

  const triggerSingleCardDismiss = (item: MailboxNotification) => {
    if (dismissingIds[item.id] !== undefined) return;
    setDismissingIds((prev) => ({ ...prev, [item.id]: 0 }));
    onMarkRead([item.id]);
    const t = window.setTimeout(() => {
      setDismissingIds((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
    }, 340);
    timerRefs.current.push(t);
  };

  const handleMarkAllAnimated = () => {
    if (unreadCount === 0) return;
    const unread = sorted.filter((n) => !n.read);
    const map: Record<string, number> = {};
    unread.slice(0, 4).forEach((item, idx) => {
      map[item.id] = idx * 50;
    });
    setDismissingIds(map);
    const delay = Math.min(220, unread.slice(0, 4).length * 50 + 160);
    const t = window.setTimeout(() => {
      setDismissingIds({});
      onMarkRead(undefined);
    }, delay);
    timerRefs.current.push(t);
  };

  const triggerRefreshWithRipple = () => {
    setPullRefreshing(true);
    onRefresh();
    const t = window.setTimeout(() => {
      setPullRefreshing(false);
    }, 520);
    timerRefs.current.push(t);
  };

  const handleListPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = listScrollRef.current;
    if (!el || el.scrollTop > 2) return;
    pullStartYRef.current = e.clientY;
  };

  const handleListPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pullStartYRef.current === null || cardDragStartRef.current !== null) return;
    const dy = e.clientY - pullStartYRef.current;
    if (dy <= 0) {
      setPullOffset(0);
      return;
    }
    const resisted = Math.min(54, dy * 0.42);
    setPullOffset(resisted);
  };

  const handleListPointerUp = () => {
    if (pullStartYRef.current === null) return;
    pullStartYRef.current = null;
    if (pullOffset >= 32) {
      setPullOffset(0);
      triggerRefreshWithRipple();
    } else {
      setPullOffset(0);
    }
  };

  const renderCard = (item: MailboxNotification, stackIdx?: number, totalStacked?: number) => {
    const badge = CATEGORY_STYLE[item.category] ?? CATEGORY_STYLE.SYSTEM;
    const isStacked = !expanded && typeof stackIdx === 'number' && (totalStacked ?? sorted.length) > 1;
    const isFrontCard = !isStacked || stackIdx === 0;
    const dismissDelay = dismissingIds[item.id];
    const isDismissing = typeof dismissDelay === 'number';

    const tuckedOffset = isStacked ? Math.min(stackIdx!, 2) * 10 : 0;
    const tuckedScale = isStacked ? (stackIdx === 0 ? 1 : stackIdx === 1 ? 0.965 : 0.93) : 1;
    const tuckedOpacity = isStacked ? (stackIdx === 0 ? 1 : stackIdx === 1 ? 0.88 : 0.72) : 1;
    const isDraggingThis =
      isStacked && isFrontCard && topSwipeOffset !== null && (Math.abs(topSwipeOffset.y) > 2 || Math.abs(topSwipeOffset.x) > 2);

    const dragTransform = isDraggingThis
      ? `translate3d(${topSwipeOffset!.x * 0.25}px, ${topSwipeOffset!.y}px, 0) rotate(${Math.max(-2.5, Math.min(2.5, topSwipeOffset!.y * 0.03))}deg) scale(1.02)`
      : isStacked
        ? `translate3d(0, ${tuckedOffset}px, 0) scale(${tuckedScale})`
        : 'translate3d(0, 0, 0) scale(1)';

    return (
      <article
        key={item.id}
        data-testid={`mailbox-item-${item.id}`}
        onPointerDown={(e) => {
          if (!isStacked || !isFrontCard) return;
          cardDragStartRef.current = { id: item.id, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!cardDragStartRef.current || cardDragStartRef.current.id !== item.id) return;
          const dx = e.clientX - cardDragStartRef.current.x;
          const dy = e.clientY - cardDragStartRef.current.y;
          if (dy < -4) {
            setTopSwipeOffset({ x: dx, y: Math.max(-72, dy) });
          }
        }}
        onPointerUp={() => {
          if (!cardDragStartRef.current || cardDragStartRef.current.id !== item.id) return;
          const draggedUp = topSwipeOffset && topSwipeOffset.y <= -40;
          cardDragStartRef.current = null;
          setTopSwipeOffset(null);
          if (draggedUp) {
            triggerSingleCardDismiss(item);
          }
        }}
        onPointerCancel={() => {
          cardDragStartRef.current = null;
          setTopSwipeOffset(null);
        }}
        onClick={() => {
          if (isStacked && sorted.length > 1) {
            setExpanded(true);
          }
        }}
        className={`apple-card relative rounded-[24px] p-3.5 flex flex-col gap-2 overflow-hidden transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          !expanded && sorted.length > 1 ? 'cursor-pointer' : ''
        } ${isDismissing ? 'animate-mail-dismiss' : 'animate-mail-stack-spring'}`}
        style={{
          transform: isDismissing ? undefined : dragTransform,
          opacity: isDismissing ? undefined : tuckedOpacity,
          animationDelay: isDismissing
            ? `${dismissDelay}ms`
            : isStacked
              ? `${(stackIdx ?? 0) * 40}ms`
              : `${Math.min(6, stackIdx ?? 0) * 30}ms`,
          borderColor: item.read ? 'rgba(255, 255, 255, 0.1)' : 'rgba(245, 185, 74, 0.55)',
          zIndex: isStacked ? 30 - (stackIdx ?? 0) * 10 : 1,
          position: isStacked && (stackIdx ?? 0) > 0 ? 'absolute' : 'relative',
          inset: isStacked && (stackIdx ?? 0) > 0 ? '0 0 auto 0' : undefined,
          pointerEvents: isStacked && !isFrontCard ? 'none' : 'auto',
        }}
      >
        <LiquidGlassOverlay
          tone={item.read ? 'warm' : 'gold'}
          compact
          showCaustic={!isStacked || isFrontCard}
          roundedClass="rounded-[24px]"
        />
        <div className="relative z-10 flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            {item.cardPreview && (
              <div className="w-11 h-12 rounded-xl overflow-hidden border border-[#F5B94A]/70 bg-[#16121A] shrink-0">
                <CardVectorIllustration
                  name={item.cardPreview.name}
                  special={item.cardPreview.special}
                  rarity={item.cardPreview.rarity}
                  artMotifKey={item.cardPreview.artMotifKey}
                  className="w-full h-full"
                />
              </div>
            )}

            <div className="min-w-0 flex-1 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                {!item.read && (
                  <span
                    aria-label="Unread"
                    className="w-2 h-2 rounded-full bg-[#F5B94A] shrink-0"
                  />
                )}
                <span
                  className="rounded-full px-2.5 py-[1px] text-[10px] font-bold border shrink-0"
                  style={{
                    backgroundColor: badge.bg,
                    borderColor: badge.border,
                    color: badge.text,
                  }}
                >
                  {badge.label}
                </span>
                <span className="text-[11px] font-semibold text-white/50 tabular-nums ml-auto shrink-0">
                  {formatMailTime(item.created_at)}
                </span>
              </div>

              <h3 className="text-[15px] font-extrabold text-[#FFF6E9] leading-tight truncate">
                {item.title}
              </h3>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[13px] font-medium text-white/80 leading-snug">
          {item.message}
        </p>

        {item.details && (
          <p className="relative z-10 lg-well text-[11px] font-bold text-[#F5B94A] rounded-2xl px-3 py-1.5 border border-white/10">
            {item.details}
          </p>
        )}

        <div className="relative z-10 flex items-center justify-end gap-2 pt-0.5">
          {item.cardPreview && (
            <button
              type="button"
              data-testid={`mailbox-view-card-${item.id}`}
              onClick={(e) => {
                e.stopPropagation();
                setPreviewCard(item.cardPreview ?? null);
              }}
              className="apple-btn-press apple-cta-sheen df-mini-well rounded-full min-h-[34px] px-3.5 py-1 border border-[#F5B94A]/70 text-[11px] font-extrabold text-[#FFD479] cursor-pointer"
            >
              View Card
            </button>
          )}
          {!item.read && (
            <button
              type="button"
              data-testid={`mailbox-mark-read-${item.id}`}
              onClick={(e) => {
                e.stopPropagation();
                triggerSingleCardDismiss(item);
              }}
              className="apple-cta-green apple-cta-sheen apple-btn-press rounded-full min-h-[34px] px-3.5 py-1 text-[11px] font-extrabold cursor-pointer"
            >
              Mark Read
            </button>
          )}
        </div>
      </article>
    );
  };

  const stackDepthExtra = Math.max(0, sorted.length - 3);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ascended Mailbox"
      data-testid="mailbox-overlay"
      {...swipeHandlers}
      className="absolute inset-0 z-50 bg-[#141117]/92 flex items-center justify-center p-3.5 animate-window-enter select-none"
      onClick={onClose}
    >
      {/* Pure 2D 8-Layer Liquid Glass Stacked Wallet Sheet (ZERO blur, ZERO backdrop-filter) */}
      <div
        className="apple-card relative w-full max-w-[376px] max-h-[86dvh] rounded-[28px] overflow-hidden flex flex-col p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <LiquidGlassOverlay tone="gold" showSecondaryCaustic roundedClass="rounded-[28px]" />
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="df-mini-well w-10 h-10 rounded-2xl border border-white/14 flex items-center justify-center shrink-0">
              <MailboxEnvelopeIcon unread={unreadCount > 0} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[20px] font-extrabold tracking-tight text-[#FFF6E9] leading-tight truncate">
                  Mailbox
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-full px-2 py-0.5 bg-[#FF5C7A] text-[10px] font-extrabold text-white tabular-nums shrink-0">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <p className="text-[11px] font-medium text-white/60 tabular-nums">
                {unreadCount > 0
                  ? `${unreadCount} unread dispatch${unreadCount === 1 ? '' : 'es'}`
                  : `${sorted.length} saved message${sorted.length === 1 ? '' : 's'}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="mailbox-close-btn"
            aria-label="Close Mailbox"
            onClick={onClose}
            className="apple-btn-press df-mini-well w-11 h-11 min-w-[44px] min-h-[44px] -mr-1.5 rounded-full border border-white/16 flex items-center justify-center cursor-pointer shrink-0"
          >
            <CloseRuneIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Action Strip */}
        <div className="relative z-10 flex items-center justify-between gap-2 py-2.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="mailbox-refresh-btn"
              disabled={loading || pullRefreshing}
              onClick={triggerRefreshWithRipple}
              className="apple-btn-press df-mini-well rounded-full min-h-[34px] px-3 py-1 border border-white/14 text-[11px] font-bold text-[#2BE0C8] cursor-pointer disabled:opacity-50"
            >
              {loading || pullRefreshing ? 'Syncing...' : 'Refresh'}
            </button>
            {sorted.length > 1 && (
              <button
                type="button"
                data-testid="mailbox-toggle-stack-btn"
                onClick={() => setExpanded((v) => !v)}
                className="apple-btn-press df-mini-well rounded-full min-h-[34px] px-3 py-1 border border-white/14 text-[11px] font-bold text-[#FFF6E9] cursor-pointer"
              >
                {expanded ? 'Stack' : `Fan (${sorted.length})`}
              </button>
            )}
          </div>

          <button
            type="button"
            data-testid="mailbox-mark-all-btn"
            disabled={unreadCount === 0}
            onClick={handleMarkAllAnimated}
            className="apple-cta-green apple-cta-sheen apple-btn-press rounded-full min-h-[34px] px-3.5 py-1 text-[11px] font-extrabold cursor-pointer disabled:opacity-40"
          >
            Mark All Read
          </button>
        </div>

        {/* Pull-to-refresh Indicator */}
        {(pullOffset > 6 || pullRefreshing) && (
          <div
            aria-hidden="true"
            className="flex items-center justify-center gap-2 overflow-hidden transition-[height,opacity] duration-150 shrink-0"
            style={{
              height: pullRefreshing ? 34 : Math.max(22, Math.round(pullOffset * 0.68)),
              opacity: pullRefreshing ? 1 : Math.min(1, pullOffset / 28),
            }}
          >
            <TappingHandLoader scale={0.3} label="Syncing Vault" />
            <span className="text-[11px] font-bold text-[#2BE0C8]">
              {pullRefreshing ? 'Syncing Vault...' : pullOffset >= 32 ? 'Release to Sync' : 'Pull to Refresh'}
            </span>
          </div>
        )}

        {/* Stacked Wallet Deck / Fanned List */}
        <div
          ref={listScrollRef}
          data-scrollable="true"
          onPointerDown={handleListPointerDown}
          onPointerMove={handleListPointerMove}
          onPointerUp={handleListPointerUp}
          onPointerCancel={handleListPointerUp}
          className="flex-1 min-h-0 overflow-y-auto scrollbar-none pr-0.5 pb-4"
          style={{
            transform: pullOffset > 0 ? `translate3d(0, ${pullOffset}px, 0)` : undefined,
            transition: pullOffset === 0 ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
          }}
        >
          {sorted.length === 0 ? (
            <div className="py-10 px-4 flex flex-col items-center text-center gap-2">
              <MailboxEnvelopeIcon className="w-11 h-11 opacity-55" />
              <p className="text-[15px] font-extrabold text-[#FFF6E9]">Mailbox Empty</p>
              <p className="text-[12px] font-medium text-white/55 max-w-[240px]">
                Admin gifts, new card releases, Store grants, rank adjustments, and system dispatches arrive here live.
              </p>
            </div>
          ) : !expanded && sorted.length > 1 ? (
            <div className="relative flex flex-col pt-1">
              <div className="relative pb-8">
                {sorted.slice(0, 3).map((item, idx) => renderCard(item, idx, sorted.length))}
              </div>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="self-center rounded-full px-4 py-1.5 bg-[#16121A] border border-white/14 text-[11px] font-bold text-[#FFF6E9] cursor-pointer active:scale-95 transition-transform"
              >
                {stackDepthExtra > 0
                  ? `+${stackDepthExtra} more · Fan all ${sorted.length} messages`
                  : `Tap stack to fan all ${sorted.length} messages`}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 pt-1">
              {sorted.map((item, idx) => renderCard(item, idx, 1))}
            </div>
          )}
        </div>
      </div>

      {/* Card Preview Modal (for NEW_CARD notifications) */}
      {previewCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewCard.name} Preview`}
          data-testid="mailbox-card-preview-modal"
          className="absolute inset-0 z-60 flex items-center justify-center p-4 animate-window-enter"
          style={{
            background: 'rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
          onClick={(e) => {
            e.stopPropagation();
            setPreviewCard(null);
          }}
        >
          <div
            className="asc-liquid-glass relative overflow-hidden rounded-[28px] p-5 flex flex-col items-center gap-4 max-w-[330px] w-full animate-mail-stack-spring"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header: Gold glass pill top-left + single frosted X top-right */}
            <div className="relative z-10 w-full flex items-center justify-between gap-2">
              <span className="liquid-glass-pill-gold rounded-full px-3 py-1 text-[10px] font-extrabold tracking-[0.08em] uppercase">
                NEW CARD RELEASE
              </span>
              <button
                type="button"
                aria-label="Close Card Preview"
                onClick={() => setPreviewCard(null)}
                className="liquid-glass-pill apple-btn-press w-9 h-9 rounded-full flex items-center justify-center text-white/85 hover:text-white cursor-pointer"
              >
                <CloseRuneIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Solid Card Art floating cleanly with subtle #F97316 outer glow (no competing grey box) */}
            <div className="relative z-10 py-1 flex items-center justify-center">
              <RpgCard
                cardId={previewCard.id}
                name={previewCard.name}
                rarity={previewCard.rarity}
                atk={previewCard.atk}
                def={previewCard.def}
                hp={previewCard.hp}
                maxHp={previewCard.hp}
                special={previewCard.special}
                element={getCardElement(previewCard)}
                mythicPenalty={previewCard.mythicPenalty}
                starTier={previewCard.starTier}
                artMotifKey={previewCard.artMotifKey}
                existingCount={previewCard.existingCount ?? 0}
                maxSupply={previewCard.maxSupply}
                effectSummary={previewCard.effectSummary}
                outerGlowColor="rgba(249, 115, 22, 0.38)"
                size="hero"
              />
            </div>

            {/* Clean glass chips below card (no duplicate Card HP text) */}
            <div className="relative z-10 w-full flex flex-wrap items-center justify-center gap-1.5">
              <span className="liquid-glass-pill rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#FFFFFF]">
                {previewCard.rarity}
              </span>
              <span className="liquid-glass-pill rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#F2B84B]">
                {previewCard.special}
              </span>
              <span className="liquid-glass-pill rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#9A9AA8] tabular-nums">
                SUPPLY {previewCard.existingCount ?? 0}/{previewCard.maxSupply ?? '∞'}
              </span>
            </div>

            {/* Bottom Frosted Glass Capsule CTA */}
            <button
              type="button"
              onClick={() => setPreviewCard(null)}
              className="liquid-glass-pill apple-btn-press relative z-10 w-full min-h-[44px] h-11 rounded-full text-[12.5px] font-bold tracking-[0.04em] text-[#FFFFFF] cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
