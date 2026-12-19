import React, { useEffect, useRef, useState } from 'react';
import type { MailboxCardPreview, MailboxNotification } from '../gameState';
import { CloseRuneIcon, MailboxEnvelopeIcon } from '../icons';
import { CardVectorIllustration } from './CardIllustrations';
import { RpgCard } from './RpgCard';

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
    label: 'ADJUSTMENT',
    bg: '#1E1138',
    border: '#A855F7',
    text: '#E9D5FF',
  },
  SYSTEM: {
    label: 'SYSTEM',
    bg: '#082633',
    border: '#22D3EE',
    text: '#A5F3FC',
  },
  NEW_CARD: {
    label: 'NEW CARD',
    bg: '#2A1806',
    border: '#F59E0B',
    text: '#FDE68A',
  },
  GIFT: {
    label: 'GIFT',
    bg: '#0A2E1F',
    border: '#34D399',
    text: '#A7F3D0',
  },
  REWARD: {
    label: 'REWARD',
    bg: '#3B0A18',
    border: '#F43F5E',
    text: '#FECDD3',
  },
  STORE: {
    label: 'STORE',
    bg: '#082428',
    border: '#2DD4BF',
    text: '#99F6E4',
  },
  RANK: {
    label: 'RANK',
    bg: '#380D1B',
    border: '#FB7185',
    text: '#FFE4E6',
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
  const [sweepCardId, setSweepCardId] = useState<string | null>(null);
  const [pullOffset, setPullOffset] = useState(0);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const [refreshRippleKey, setRefreshRippleKey] = useState(0);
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
      setSweepCardId(null);
      setPullOffset(0);
      setTopSwipeOffset(null);
    }
    return () => {
      timerRefs.current.forEach((id) => window.clearTimeout(id));
      timerRefs.current = [];
    };
  }, [open]);

  if (!open) return null;

  const sorted = [...notifications].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );

  const triggerSingleCardDismiss = (item: MailboxNotification) => {
    if (dismissingIds[item.id] !== undefined) return;
    setDismissingIds((prev) => ({ ...prev, [item.id]: 0 }));
    const nextFront = sorted.find((n) => n.id !== item.id);
    if (nextFront) {
      setSweepCardId(nextFront.id);
    }
    onMarkRead([item.id]);
    const t = window.setTimeout(() => {
      setDismissingIds((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      setSweepCardId(null);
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
    setRefreshRippleKey((k) => k + 1);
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
    const showGlossSweep = sweepCardId === item.id;

    // Exact iOS stacked vertical deck progression:
    // Card 0: translateY 0, scale 1.0, opacity 1.0
    // Card 1: translateY +10px, scale 0.965, opacity 0.88
    // Card 2: translateY +20px, scale 0.93, opacity 0.72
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
        className={`relative rounded-[22px] p-3 flex flex-col gap-1.5 overflow-hidden transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
          background: item.read
            ? 'radial-gradient(ellipse 68% 48% at 14% 10%, rgba(103, 232, 249, 0.08), transparent 64%), linear-gradient(164deg, rgba(22, 16, 44, 0.94) 0%, rgba(10, 7, 22, 0.98) 100%)'
            : 'radial-gradient(ellipse 72% 48% at 14% 8%, rgba(254, 243, 199, 0.14), transparent 62%), radial-gradient(ellipse 66% 48% at 88% 92%, rgba(139, 92, 246, 0.22), transparent 68%), linear-gradient(164deg, rgba(31, 20, 62, 0.96) 0%, rgba(14, 9, 32, 0.98) 100%)',
          borderTop: item.read
            ? '1px solid rgba(167, 139, 250, 0.34)'
            : '1.5px solid rgba(254, 243, 199, 0.68)',
          borderLeft: item.read
            ? '1px solid rgba(103, 232, 249, 0.22)'
            : '1px solid rgba(253, 230, 138, 0.42)',
          borderRight: '1px solid rgba(139, 92, 246, 0.45)',
          borderBottom: '1.5px solid rgba(34, 211, 238, 0.35)',
          boxShadow: isStacked
            ? stackIdx === 0
              ? '0 14px 28px rgba(1, 0, 5, 0.94), inset 0 1px 0 rgba(255, 255, 255, 0.26)'
              : '0 8px 18px rgba(1, 0, 5, 0.88), inset 0 1px 0 rgba(255, 255, 255, 0.16)'
            : '0 8px 18px rgba(1, 0, 5, 0.84), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
          zIndex: isStacked ? 30 - (stackIdx ?? 0) * 10 : 1,
          position: isStacked && (stackIdx ?? 0) > 0 ? 'absolute' : 'relative',
          inset: isStacked && (stackIdx ?? 0) > 0 ? '0 0 auto 0' : undefined,
          pointerEvents: isStacked && !isFrontCard ? 'none' : 'auto',
        }}
      >
        {/* Curved top-left specular meniscus inside each Liquid-Glass card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[36%]"
          style={{
            clipPath: 'polygon(0 0, 86% 0, 48% 100%, 0 72%)',
            background:
              'linear-gradient(168deg, rgba(255, 255, 255, 0.12) 0%, rgba(254, 243, 199, 0.04) 55%, transparent 100%)',
          }}
        />

        {/* Diagonal Gloss Sweep when behind card springs forward */}
        {showGlossSweep && (
          <div
            aria-hidden="true"
            className="animate-mail-gloss-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.28) 50%, transparent 100%)',
            }}
          />
        )}

        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            {item.cardPreview && (
              <div className="w-10 h-11 rounded-xl overflow-hidden border border-[#F59E0B]/70 bg-[#0A0518] shrink-0 shadow-[0_3px_8px_rgba(0,0,0,0.75)]">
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
                    className="animate-mail-unread-dot w-2 h-2 rounded-full bg-[#F59E0B] border border-[#FFFBEB] shrink-0"
                  />
                )}
                <span
                  className="rounded-full px-2 py-[1px] text-[8px] font-black tracking-wider uppercase border shrink-0"
                  style={{
                    backgroundColor: badge.bg,
                    borderColor: badge.border,
                    color: badge.text,
                  }}
                >
                  {badge.label}
                </span>
                <span className="text-[9px] font-bold text-[#94A3B8] tabular-nums ml-auto shrink-0">
                  {formatMailTime(item.created_at)}
                </span>
              </div>

              <h3 className="text-[12.5px] font-black text-[#FFFBEB] leading-tight truncate">
                {item.title}
              </h3>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[11px] font-semibold text-[#E2D9F3] leading-snug">
          {item.message}
        </p>

        {item.details && (
          <p className="relative z-10 text-[10px] font-bold text-[#FFE2A8] bg-[#070411]/90 rounded-xl px-2.5 py-1 border border-[#FFE08A]/28">
            {item.details}
          </p>
        )}

        <div className="relative z-10 flex items-center justify-end gap-1.5 pt-0.5">
          {item.cardPreview && (
            <button
              type="button"
              data-testid={`mailbox-view-card-${item.id}`}
              onClick={(e) => {
                e.stopPropagation();
                setPreviewCard(item.cardPreview ?? null);
              }}
              className="rounded-full px-2.5 py-0.5 bg-[#2A1806] border border-[#F59E0B]/80 text-[9px] font-black text-[#FDE68A] uppercase tracking-wider cursor-pointer active:scale-95 transition-transform"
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
              className="rounded-full px-2.5 py-0.5 bg-[#082633] border border-[#22D3EE]/70 text-[9px] font-black text-[#A5F3FC] uppercase tracking-wider cursor-pointer active:scale-95 transition-transform"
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
      className="absolute inset-0 z-50 bg-[#04020B]/88 flex items-center justify-center p-3 animate-window-enter select-none"
      onClick={onClose}
    >
      {/* Pure 2D iOS Liquid-Glass Outer Shell (ZERO backdrop-filter, ZERO CSS blur) */}
      <div
        className="relative w-full max-w-[376px] max-h-[85dvh] rounded-[28px] overflow-hidden flex flex-col p-3.5"
        style={{
          background:
            'radial-gradient(ellipse 64% 38% at 14% 6%, rgba(254, 243, 199, 0.16), transparent 66%), radial-gradient(ellipse 72% 48% at 88% 92%, rgba(139, 92, 246, 0.24), transparent 70%), radial-gradient(ellipse 52% 38% at 78% 12%, rgba(34, 211, 238, 0.11), transparent 66%), linear-gradient(166deg, rgba(24, 16, 48, 0.92) 0%, rgba(11, 7, 24, 0.96) 58%, rgba(6, 4, 14, 0.98) 100%)',
          borderTop: '1.5px solid rgba(255, 236, 179, 0.66)',
          borderLeft: '1.5px solid rgba(253, 230, 138, 0.42)',
          borderRight: '1.5px solid rgba(167, 139, 250, 0.5)',
          borderBottom: '1.5px solid rgba(34, 211, 238, 0.45)',
          boxShadow:
            'inset 0 1.5px 0 rgba(255, 255, 255, 0.34), inset -2px -3px 0 rgba(3, 1, 10, 0.85), 0 22px 40px rgba(1, 0, 6, 0.96)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1 Single Subtle Solid Drifting Caustic Blob (paused when closed/lite) */}
        <div
          aria-hidden="true"
          className="animate-mail-caustic pointer-events-none absolute -top-10 -left-10 w-[210px] h-[150px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(168, 85, 247, 0.28) 0%, rgba(34, 211, 238, 0.14) 55%, transparent 78%)',
          }}
        />

        {/* Curved Upper-Third Gloss Sheen Polygon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[34%]"
          style={{
            clipPath: 'polygon(0 0, 92% 0, 62% 100%, 0 64%)',
            background:
              'linear-gradient(170deg, rgba(255, 255, 255, 0.12) 0%, rgba(254, 243, 199, 0.04) 54%, transparent 100%)',
          }}
        />

        {/* Chromatic Wet Meniscus Top-Left Edge + 2 Specular White Droplets */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[6%] right-[14%] h-[2px] rounded-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(255, 251, 235, 0.92) 0%, rgba(253, 224, 71, 0.65) 40%, rgba(168, 85, 247, 0.45) 75%, transparent 100%)',
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 left-4 w-2 h-1 rounded-full bg-white/85"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3.5 left-7 w-1 h-1 rounded-full bg-[#FEF3C7]/85"
        />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between gap-2 pb-2.5 border-b border-white/12 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="df-mini-well w-9 h-9 rounded-2xl flex items-center justify-center shrink-0">
              <MailboxEnvelopeIcon unread={unreadCount > 0} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="rpg-engraved-title text-[13.5px] font-black tracking-wider text-[#FFF4DF] uppercase leading-tight truncate">
                  ASCENDED MAILBOX
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-full px-1.5 py-[1px] bg-[#2A1806] border border-[#F59E0B] text-[8.5px] font-black text-[#FDE68A] tabular-nums shrink-0">
                    {unreadCount} NEW
                  </span>
                )}
              </div>
              <p className="text-[10px] font-bold text-[#C4B5FD] tabular-nums">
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
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
          >
            <CloseRuneIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Sculpted Liquid-Glass Action Strip */}
        <div className="relative z-10 flex items-center justify-between gap-2 py-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="mailbox-refresh-btn"
              disabled={loading || pullRefreshing}
              onClick={triggerRefreshWithRipple}
              className="relative overflow-hidden df-mini-well rounded-full px-3 py-1 text-[9.5px] font-black text-[#67E8F9] uppercase tracking-wider cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
            >
              {refreshRippleKey > 0 && (
                <span
                  key={refreshRippleKey}
                  aria-hidden="true"
                  className="animate-mail-ripple pointer-events-none absolute inset-0 rounded-full border border-[#67E8F9]"
                />
              )}
              <span>{loading || pullRefreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
            {sorted.length > 1 && (
              <button
                type="button"
                data-testid="mailbox-toggle-stack-btn"
                onClick={() => setExpanded((v) => !v)}
                className="df-mini-well rounded-full px-2.5 py-1 text-[9.5px] font-black text-[#E9D5FF] uppercase tracking-wider cursor-pointer active:scale-95 transition-transform"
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
            className="rounded-full px-3 py-1 bg-[#2A1806] border border-[#F59E0B]/70 text-[9.5px] font-black text-[#FDE68A] uppercase tracking-wider cursor-pointer active:scale-95 transition-transform disabled:opacity-40"
          >
            Mark All Read
          </button>
        </div>

        {/* Pull-to-refresh Glass Spinner Disc */}
        {(pullOffset > 6 || pullRefreshing) && (
          <div
            aria-hidden="true"
            className="relative z-10 flex items-center justify-center gap-2 overflow-hidden transition-[height,opacity] duration-150 shrink-0"
            style={{
              height: pullRefreshing ? 30 : Math.max(18, Math.round(pullOffset * 0.6)),
              opacity: pullRefreshing ? 1 : Math.min(1, pullOffset / 28),
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 animate-pack-ring-spin">
              <circle cx="12" cy="12" r="9" stroke="#22D3EE" strokeOpacity="0.25" strokeWidth="2.5" />
              <circle cx="12" cy="12" r="9" stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="24 34" />
            </svg>
            <span className="text-[9px] font-black tracking-widest text-[#A5F3FC] uppercase">
              {pullRefreshing ? 'Syncing Vault...' : pullOffset >= 32 ? 'Release to Sync' : 'Pull to Refresh'}
            </span>
          </div>
        )}

        {/* iOS-Style Stacked Deck / Fanned List */}
        <div
          ref={listScrollRef}
          data-scrollable="true"
          onPointerDown={handleListPointerDown}
          onPointerMove={handleListPointerMove}
          onPointerUp={handleListPointerUp}
          onPointerCancel={handleListPointerUp}
          className="relative z-10 flex-1 min-h-0 overflow-y-auto scrollbar-none pr-0.5 pb-4"
          style={{
            transform: pullOffset > 0 ? `translate3d(0, ${pullOffset}px, 0)` : undefined,
            transition: pullOffset === 0 ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
          }}
        >
          {sorted.length === 0 ? (
            <div className="py-10 px-4 flex flex-col items-center text-center gap-2">
              <MailboxEnvelopeIcon className="w-11 h-11 opacity-55" />
              <p className="text-xs font-extrabold text-[#E2D9F3]">Mailbox Empty</p>
              <p className="text-[10.5px] font-medium text-[#94A3B8] max-w-[240px]">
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
                className="self-center rounded-full px-3.5 py-1 bg-[#1B1136] border border-[#A855F7]/60 text-[9.5px] font-black tracking-wider text-[#E9D5FF] uppercase cursor-pointer active:scale-95 transition-transform"
              >
                {stackDepthExtra > 0
                  ? `+${stackDepthExtra} more • Fan all ${sorted.length} messages`
                  : `Tap stack to fan all ${sorted.length} messages`}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 pt-1">
              {sorted.map((item, idx) => renderCard(item, idx, 1))}
            </div>
          )}
        </div>
      </div>

      {/* Sculpted Liquid-Glass Card Preview Modal (for NEW_CARD notifications) */}
      {previewCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewCard.name} Preview`}
          data-testid="mailbox-card-preview-modal"
          className="absolute inset-0 z-60 bg-[#030108]/92 flex items-center justify-center p-4 animate-window-enter"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewCard(null);
          }}
        >
          <div
            className="relative overflow-hidden rounded-[26px] p-4 flex flex-col items-center gap-3 max-w-[304px] w-full animate-mail-stack-spring"
            style={{
              background:
                'radial-gradient(ellipse 68% 42% at 14% 8%, rgba(254, 243, 199, 0.14), transparent 64%), radial-gradient(ellipse 72% 48% at 88% 92%, rgba(56, 189, 248, 0.18), transparent 70%), linear-gradient(166deg, rgba(26, 18, 52, 0.96) 0%, rgba(9, 6, 20, 0.99) 100%)',
              borderTop: '1.5px solid rgba(254, 243, 199, 0.72)',
              borderLeft: '1px solid rgba(253, 230, 138, 0.44)',
              borderRight: '1px solid rgba(167, 139, 250, 0.48)',
              borderBottom: '1.5px solid rgba(56, 189, 248, 0.56)',
              boxShadow:
                'inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 22px 42px rgba(1, 0, 5, 0.96)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between gap-2">
              <span className="rounded-full px-2.5 py-0.5 bg-[#2A1806] border border-[#F59E0B] text-[9px] font-black tracking-wider text-[#FDE68A] uppercase">
                NEW CARD RELEASE
              </span>
              <button
                type="button"
                aria-label="Close Card Preview"
                onClick={() => setPreviewCard(null)}
                className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
              >
                <CloseRuneIcon className="w-5.5 h-5.5" />
              </button>
            </div>

            <RpgCard
              cardId={previewCard.id}
              name={previewCard.name}
              rarity={previewCard.rarity}
              atk={previewCard.atk}
              def={previewCard.def}
              hp={previewCard.hp}
              maxHp={previewCard.hp}
              special={previewCard.special}
              mythicPenalty={previewCard.mythicPenalty}
              starTier={previewCard.starTier}
              artMotifKey={previewCard.artMotifKey}
              existingCount={previewCard.existingCount ?? 0}
              maxSupply={previewCard.maxSupply}
              size="hero"
            />

            <p className="text-[10.5px] font-bold text-[#CBD5E1] text-center">
              {previewCard.rarity} • {previewCard.special} • Supply:{' '}
              <span className="text-[#FDE68A] tabular-nums">
                {previewCard.existingCount ?? 0} / {previewCard.maxSupply ?? '∞'}
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
