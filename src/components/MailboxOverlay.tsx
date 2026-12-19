import React, { useState } from 'react';
import type { MailboxCardPreview, MailboxNotification } from '../gameState';
import { CloseRuneIcon, MailboxEnvelopeIcon } from '../icons';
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
  GIFT: {
    label: 'GIFT',
    bg: '#2A1806',
    border: '#F59E0B',
    text: '#FDE68A',
  },
  STORE: {
    label: 'STORE',
    bg: '#082428',
    border: '#2DD4BF',
    text: '#99F6E4',
  },
  ADJUSTMENT: {
    label: 'ADJUSTMENT',
    bg: '#1E1138',
    border: '#A855F7',
    text: '#E9D5FF',
  },
  RANK: {
    label: 'RANK',
    bg: '#3B0A16',
    border: '#F43F5E',
    text: '#FECDD3',
  },
  NEW_CARD: {
    label: 'NEW CARD',
    bg: '#0C2B3D',
    border: '#38BDF8',
    text: '#BAE6FD',
  },
  REWARD: {
    label: 'REWARD',
    bg: '#0A2E1F',
    border: '#34D399',
    text: '#A7F3D0',
  },
  SYSTEM: {
    label: 'SYSTEM',
    bg: '#0F172A',
    border: '#60A5FA',
    text: '#DBEAFE',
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

  if (!open) return null;

  const sorted = [...notifications].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );

  const renderCard = (item: MailboxNotification, stackIdx?: number) => {
    const badge = CATEGORY_STYLE[item.category] ?? CATEGORY_STYLE.SYSTEM;
    const isStacked = !expanded && typeof stackIdx === 'number' && sorted.length > 1;
    const tuckedOffset = isStacked ? Math.min(stackIdx, 2) * 8 : 0;
    const tuckedScale = isStacked ? 1 - Math.min(stackIdx, 2) * 0.04 : 1;
    const tuckedOpacity = isStacked ? (stackIdx === 0 ? 1 : stackIdx === 1 ? 0.85 : 0.72) : 1;

    return (
      <article
        key={item.id}
        data-testid={`mailbox-item-${item.id}`}
        onClick={() => {
          if (!expanded && sorted.length > 1) {
            setExpanded(true);
          }
        }}
        className={`rounded-2xl p-2.5 border flex flex-col gap-1.5 transition-[transform,opacity] duration-250 ease-out ${
          item.read
            ? 'bg-[#0F0A22] border-[#5B4B8A]/50'
            : 'bg-[#191036] border-[#FFE08A]/65'
        } ${!expanded && sorted.length > 1 ? 'cursor-pointer' : ''}`}
        style={{
          transform: isStacked ? `translate3d(0, ${tuckedOffset}px, 0) scale(${tuckedScale})` : 'translate3d(0, 0, 0) scale(1)',
          opacity: tuckedOpacity,
          boxShadow: isStacked
            ? stackIdx === 0
              ? '0 10px 22px rgba(1, 0, 5, 0.92), inset 0 1px 0 rgba(255,255,255,0.14)'
              : '0 6px 14px rgba(1, 0, 5, 0.85)'
            : '0 4px 12px rgba(1, 0, 5, 0.75), inset 0 1px 0 rgba(255,255,255,0.1)',
          zIndex: isStacked ? 30 - stackIdx : 1,
          position: isStacked && stackIdx > 0 ? 'absolute' : 'relative',
          inset: isStacked && stackIdx > 0 ? '0 0 auto 0' : undefined,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {!item.read && (
              <span
                aria-label="Unread"
                className="w-2 h-2 rounded-full bg-[#F59E0B] shrink-0"
              />
            )}
            <span
              className="rounded-full px-1.5 py-[1px] text-[8px] font-black tracking-wider uppercase border shrink-0"
              style={{
                backgroundColor: badge.bg,
                borderColor: badge.border,
                color: badge.text,
              }}
            >
              {badge.label}
            </span>
            <h3 className="text-[12px] font-black text-[#FFFBEB] truncate">
              {item.title}
            </h3>
          </div>
          <span className="text-[9px] font-bold text-[#94A3B8] tabular-nums shrink-0">
            {formatMailTime(item.created_at)}
          </span>
        </div>

        <p className="text-[11px] font-semibold text-[#E2D9F3] leading-snug">
          {item.message}
        </p>

        {item.details && (
          <p className="text-[10px] font-bold text-[#FFE2A8] bg-[#080512] rounded-lg px-2 py-1 border border-[#FFE08A]/25">
            {item.details}
          </p>
        )}

        <div className="flex items-center justify-end gap-1.5 pt-0.5">
          {item.cardPreview && (
            <button
              type="button"
              data-testid={`mailbox-view-card-${item.id}`}
              onClick={(e) => {
                e.stopPropagation();
                setPreviewCard(item.cardPreview ?? null);
              }}
              className="rounded-full px-2.5 py-0.5 bg-[#0C2B3D] border border-[#38BDF8]/75 text-[9px] font-black text-[#BAE6FD] uppercase tracking-wider cursor-pointer active:scale-95"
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
                onMarkRead([item.id]);
              }}
              className="rounded-full px-2.5 py-0.5 bg-[#1B142C] border border-[#67E8F9]/55 text-[9px] font-black text-[#67E8F9] uppercase tracking-wider cursor-pointer active:scale-95"
            >
              Mark Read
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ascended Mailbox"
      data-testid="mailbox-overlay"
      className="absolute inset-0 z-50 bg-[#04020B]/94 flex items-center justify-center p-3 animate-window-enter"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[374px] max-h-[84dvh] rounded-[24px] overflow-hidden flex flex-col p-3.5"
        style={{
          background:
            'radial-gradient(ellipse 68% 42% at 14% 8%, rgba(254, 243, 199, 0.12), transparent 68%), radial-gradient(ellipse 72% 48% at 88% 92%, rgba(139, 92, 246, 0.22), transparent 72%), linear-gradient(168deg, #160F2E 0%, #090616 64%, #05030C 100%)',
          borderTop: '1.5px solid rgba(255, 224, 138, 0.5)',
          borderLeft: '1.5px solid rgba(167, 139, 250, 0.4)',
          borderRight: '1.5px solid rgba(224, 162, 74, 0.36)',
          borderBottom: '2px solid rgba(2, 1, 7, 0.98)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 18px 34px rgba(1, 0, 5, 0.96)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[8%] right-[16%] h-[2px] rounded-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(255, 224, 138, 0.78) 0%, rgba(168, 85, 247, 0.42) 55%, transparent 100%)',
          }}
        />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between gap-2 pb-2.5 border-b border-white/12 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="df-mini-well w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
              <MailboxEnvelopeIcon unread={unreadCount > 0} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="rpg-engraved-title text-[14px] font-black tracking-wider text-[#FFF4DF] uppercase leading-tight truncate">
                ASCENDED MAILBOX
              </h2>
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

        {/* Action Strip */}
        <div className="relative z-10 flex items-center justify-between gap-2 py-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="mailbox-refresh-btn"
              disabled={loading}
              onClick={onRefresh}
              className="df-mini-well rounded-full px-3 py-1 text-[9.5px] font-black text-[#67E8F9] uppercase tracking-wider cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {loading ? 'Syncing...' : 'Refresh'}
            </button>
            {sorted.length > 1 && (
              <button
                type="button"
                data-testid="mailbox-toggle-stack-btn"
                onClick={() => setExpanded((v) => !v)}
                className="df-mini-well rounded-full px-2.5 py-1 text-[9.5px] font-black text-[#E9D5FF] uppercase tracking-wider cursor-pointer active:scale-95"
              >
                {expanded ? 'Stack' : `Fan (${sorted.length})`}
              </button>
            )}
          </div>

          <button
            type="button"
            data-testid="mailbox-mark-all-btn"
            disabled={unreadCount === 0}
            onClick={() => onMarkRead(undefined)}
            className="rounded-full px-3 py-1 bg-[#2A1806] border border-[#F59E0B]/60 text-[9.5px] font-black text-[#FDE68A] uppercase tracking-wider cursor-pointer active:scale-95 disabled:opacity-40"
          >
            Mark All Read
          </button>
        </div>

        {/* iOS-Style Stacked Deck / Expanded List */}
        <div
          data-scrollable="true"
          className="relative z-10 flex-1 min-h-0 overflow-y-auto pr-0.5 pb-4"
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
            <div className="relative flex flex-col">
              <div className="relative pb-6">
                {sorted.slice(0, 3).map((item, idx) => renderCard(item, idx))}
              </div>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="mt-1 self-center rounded-full px-3.5 py-1 bg-[#1B1136] border border-[#A855F7]/50 text-[9.5px] font-black tracking-wider text-[#E9D5FF] uppercase cursor-pointer active:scale-95"
              >
                Tap stack to view all {sorted.length} messages
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {sorted.map((item) => renderCard(item))}
            </div>
          )}
        </div>
      </div>

      {/* Crisp Card Preview Modal (for NEW_CARD notifications) */}
      {previewCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewCard.name} Preview`}
          data-testid="mailbox-card-preview-modal"
          className="absolute inset-0 z-60 bg-[#030108]/94 flex items-center justify-center p-4 animate-window-enter"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewCard(null);
          }}
        >
          <div
            className="df-sculpted-tablet rounded-[24px] p-4 flex flex-col items-center gap-3 max-w-[300px] w-full"
            style={{
              borderTop: '1.5px solid rgba(56, 189, 248, 0.72)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between gap-2">
              <span className="rounded-full px-2 py-0.5 bg-[#0C2B3D] border border-[#38BDF8] text-[9px] font-black tracking-wider text-[#BAE6FD] uppercase">
                NEW CARD RELEASE
              </span>
              <button
                type="button"
                aria-label="Close Card Preview"
                onClick={() => setPreviewCard(null)}
                className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer active:scale-90"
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
