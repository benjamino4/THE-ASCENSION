import React, { useMemo, useState } from 'react';
import { detectLitePingMode } from '../wsClient';

export interface LiveFeedItem {
  id: string;
  feedType: string;
  message: string;
  timestamp: string;
  isBroadcast?: boolean;
}

interface LiveFeedPanelProps {
  items: LiveFeedItem[];
  className?: string;
}

const FEED_ACCENTS: Record<string, { label: string; color: string }> = {
  rank_up: { label: 'RANK UP', color: '#3DDC97' },
  rank_down: { label: 'RANK', color: '#F26B7A' },
  achievement_unlocked: { label: 'BADGE', color: '#FFD479' },
  rare_shadow_extraction: { label: 'EXTRACT', color: '#B78CFF' },
  card_max_burned: { label: 'BURNED', color: '#F26B7A' },
  upset_win: { label: 'UPSET', color: '#F5B94A' },
  streak_milestone: { label: 'STREAK', color: '#3DDC97' },
  new_card_released: { label: 'NEW CARD', color: '#2BE0C8' },
  supply_milestone: { label: 'SUPPLY', color: '#FFD479' },
  season_end_top50: { label: 'TOP 50', color: '#FFD479' },
  ascension_trial_passed: { label: 'TRIAL', color: '#3DDC97' },
  god_promoted: { label: 'PANTHEON', color: '#FFD479' },
  admin_broadcast: { label: 'ALERT', color: '#F26B7A' },
};

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h`;
}

/**
 * Non-blocking pure 2D live feed ticker + expandable panel.
 * Zero blur, zero backdrop-filter, zero animation loops.
 * Shows 1 item at a time in lite mode (2GB optimization).
 */
export const LiveFeedPanel: React.FC<LiveFeedPanelProps> = ({ items, className = '' }) => {
  const [expanded, setExpanded] = useState(false);
  const liteMode = detectLitePingMode();

  const latest = items[0] ?? null;
  const displayItems = useMemo(() => (liteMode ? items.slice(0, 1) : items.slice(0, 12)), [items, liteMode]);
  const accent = latest
    ? (FEED_ACCENTS[latest.feedType] ?? { label: 'LIVE', color: '#FFD479' })
    : { label: 'LIVE', color: '#3DDC97' };

  return (
    <div className={`relative min-w-0 flex-1 ${className}`}>
      <button
        type="button"
        data-testid="live-feed-ticker"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="w-full h-6 rounded-full px-2.5 bg-[#16121C] border border-white/12 flex items-center gap-1.5 text-left cursor-pointer active:scale-[0.99] transition-transform min-w-0"
        style={{
          boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.08), 0 2px 0 #100C14',
        }}
      >
        <span
          aria-hidden="true"
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: accent.color }}
        />
        <span
          className="text-[8.5px] font-black uppercase tracking-[0.08em] shrink-0"
          style={{ color: accent.color }}
        >
          {accent.label}
        </span>
        <span className="text-[9.5px] font-semibold text-[#EADFF5]/85 truncate min-w-0 flex-1">
          {latest ? latest.message : 'Realm channel connected · Waiting for live events'}
        </span>
        {items.length > 0 && (
          <span className="text-[8px] font-extrabold text-white/45 shrink-0 tabular-nums">
            {expanded ? 'Hide' : liteMode ? '1' : `${Math.min(items.length, 12)}`}
          </span>
        )}
      </button>

      {expanded && (
        <>
          <button
            type="button"
            aria-label="Close Live Feed"
            onClick={() => setExpanded(false)}
            className="fixed inset-0 z-30 cursor-default"
          />
          <div
            role="region"
            aria-label="Realm Live Feed"
            data-testid="live-feed-panel"
            data-scrollable="true"
            className="absolute left-0 right-0 top-7 z-40 max-h-[210px] overflow-y-auto rounded-[18px] bg-[#1B1422] border border-white/15 p-2 flex flex-col gap-1.5"
            style={{
              boxShadow: '0 10px 0 rgba(10, 7, 14, 0.92)',
            }}
          >
            <div className="flex items-center justify-between px-1 pb-1 border-b border-white/10">
              <span className="text-[9.5px] font-black uppercase tracking-[0.12em] text-[#FFD479]">
                Realm Live Feed{liteMode ? ' · Lite' : ''}
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="text-[9px] font-bold text-white/60 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            {displayItems.length === 0 ? (
              <p className="px-1.5 py-2 text-[10px] font-medium text-white/55">
                No recent realm events yet.
              </p>
            ) : (
              displayItems.map((item) => {
                const badge = FEED_ACCENTS[item.feedType] ?? { label: 'LIVE', color: '#FFD479' };
                return (
                  <div
                    key={item.id}
                    className={`rounded-[12px] px-2 py-1.5 border flex items-start justify-between gap-2 ${
                      item.isBroadcast
                        ? 'bg-[#351B24] border-[#F26B7A]/45'
                        : 'bg-[#14101A] border-white/8'
                    }`}
                  >
                    <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                      <span
                        className="text-[8px] font-black uppercase tracking-[0.1em] leading-none"
                        style={{ color: badge.color }}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[10.5px] font-semibold text-[#FFF6E9] leading-snug break-words">
                        {item.message}
                      </span>
                    </div>
                    <span className="text-[8.5px] font-bold text-white/40 shrink-0 tabular-nums">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
};
