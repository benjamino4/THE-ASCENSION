import React from 'react';
import type { MailboxNotification } from '../gameState';
import { CloseRuneIcon, MailboxEnvelopeIcon } from '../icons';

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
  if (!open) return null;

  const sorted = [...notifications].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="System Mailbox"
      data-testid="mailbox-overlay"
      className="absolute inset-0 z-50 bg-[#04020B]/92 flex items-center justify-center p-3 animate-window-enter"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[374px] max-h-[84dvh] rounded-[24px] bg-[#090616] overflow-hidden flex flex-col p-3.5"
        style={{
          borderTop: '1.5px solid rgba(255, 224, 138, 0.45)',
          borderLeft: '1.5px solid rgba(167, 139, 250, 0.35)',
          borderRight: '1.5px solid rgba(224, 162, 74, 0.35)',
          borderBottom: '2px solid rgba(2, 1, 7, 0.98)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 16px 32px rgba(1, 0, 5, 0.95)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[8%] right-[16%] h-[2px] rounded-full"
          style={{
            background:
              'linear-gradient(90deg, rgba(255, 224, 138, 0.72) 0%, rgba(168, 85, 247, 0.36) 55%, transparent 100%)',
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
                Ascended Mailbox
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
          <button
            type="button"
            data-testid="mailbox-refresh-btn"
            disabled={loading}
            onClick={onRefresh}
            className="df-mini-well rounded-full px-3 py-1 text-[10px] font-black text-[#67E8F9] uppercase tracking-wider cursor-pointer active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Syncing...' : 'Refresh'}
          </button>

          <button
            type="button"
            data-testid="mailbox-mark-all-btn"
            disabled={unreadCount === 0}
            onClick={() => onMarkRead(undefined)}
            className="rounded-full px-3 py-1 bg-[#2A1806] border border-[#F59E0B]/60 text-[10px] font-black text-[#FDE68A] uppercase tracking-wider cursor-pointer active:scale-95 disabled:opacity-40"
          >
            Mark All Read
          </button>
        </div>

        {/* Scrollable Notifications List */}
        <div
          data-scrollable="true"
          className="relative z-10 flex-1 min-h-0 overflow-y-auto pr-0.5 flex flex-col gap-2"
        >
          {sorted.length === 0 ? (
            <div className="py-10 px-4 flex flex-col items-center text-center gap-2">
              <MailboxEnvelopeIcon className="w-11 h-11 opacity-55" />
              <p className="text-xs font-extrabold text-[#E2D9F3]">Mailbox Empty</p>
              <p className="text-[10.5px] font-medium text-[#94A3B8] max-w-[240px]">
                Admin gifts, Store grants, rank adjustments, and system dispatches arrive here live.
              </p>
            </div>
          ) : (
            sorted.map((item) => {
              const badge = CATEGORY_STYLE[item.category] ?? CATEGORY_STYLE.SYSTEM;
              return (
                <article
                  key={item.id}
                  data-testid={`mailbox-item-${item.id}`}
                  className={`rounded-2xl p-2.5 border flex flex-col gap-1.5 ${
                    item.read
                      ? 'bg-[#0E091E] border-[#4C3F6E]/40 opacity-80'
                      : 'bg-[#170F30] border-[#FFE08A]/55'
                  }`}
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
                        className="rounded-full px-1.5 py-[1px] text-[8.5px] font-black tracking-wider uppercase border shrink-0"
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
                    <p className="text-[10px] font-bold text-[#FFE2A8] bg-[#080512] rounded-lg px-2 py-1 border border-[#FFE08A]/20">
                      {item.details}
                    </p>
                  )}

                  {!item.read && (
                    <div className="flex justify-end pt-0.5">
                      <button
                        type="button"
                        data-testid={`mailbox-mark-read-${item.id}`}
                        onClick={() => onMarkRead([item.id])}
                        className="rounded-full px-2.5 py-0.5 bg-[#1B142C] border border-[#67E8F9]/50 text-[9px] font-black text-[#67E8F9] uppercase tracking-wider cursor-pointer active:scale-95"
                      >
                        Mark Read
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
