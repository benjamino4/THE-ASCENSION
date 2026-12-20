import React, { useMemo, useState } from 'react';
import { detectLitePingMode, useWsStatus } from '../wsClient';
import { useConnectionStatusMeta } from './LatencyPill';
import { LiquidGlassOverlay } from './LiquidGlassSurface';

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
 * Single consolidated status capsule under the top HUD header.
 * Never displays contradictory dual pills or debug "Waiting..." strings.
 * Tapping expands the Realm Live Feed drawer when desired.
 */
export const LiveFeedPanel: React.FC<LiveFeedPanelProps> = ({ items, className = '' }) => {
  const [expanded, setExpanded] = useState(false);
  const liteMode = detectLitePingMode();
  const { status, pollingFallbackActive, fallbackHealthy } = useWsStatus();
  const meta = useConnectionStatusMeta();

  const latest = items[0] ?? null;
  const displayItems = useMemo(
    () => (liteMode ? items.slice(0, 1) : items.slice(0, 12)),
    [items, liteMode]
  );

  return (
    <div className={`relative flex items-center ${className}`}>
      <button
        type="button"
        data-testid="ws-latency-pill"
        data-ws-status={status}
        data-polling-fallback={pollingFallbackActive && fallbackHealthy ? 'true' : 'false'}
        aria-expanded={expanded}
        aria-live="polite"
        onClick={() => setExpanded((v) => !v)}
        className="apple-btn-press relative overflow-hidden inline-flex items-center gap-2 min-h-[28px] max-w-full rounded-full px-3 border text-left cursor-pointer leading-none"
        style={{
          backgroundColor: meta.bgColor,
          borderColor: meta.borderColor,
          color: meta.textColor,
          boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.16), 0 2px 0 #100C14',
        }}
      >
        <LiquidGlassOverlay tone="emerald" compact showCaustic={false} roundedClass="rounded-full" />
        <span
          aria-hidden="true"
          className="relative z-10 w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: meta.dotColor }}
        />
        <span
          data-testid="live-feed-ticker"
          className="relative z-10 text-[11px] font-bold tracking-tight whitespace-nowrap shrink-0"
        >
          {meta.label}
        </span>
        {meta.secondary && (
          <span className="relative z-10 text-[10px] font-semibold tabular-nums opacity-75 whitespace-nowrap shrink-0">
            {meta.secondary}
          </span>
        )}
        {latest && (
          <>
            <span aria-hidden="true" className="relative z-10 w-[1px] h-3 bg-white/15 shrink-0" />
            <span className="relative z-10 text-[11px] font-medium text-[#EADFF5]/85 truncate min-w-0">
              {latest.message}
            </span>
          </>
        )}
        {items.length > 0 && (
          <span className="relative z-10 text-[10px] font-bold text-white/50 shrink-0 tabular-nums">
            {expanded ? '−' : liteMode ? '1' : `${Math.min(items.length, 12)}`}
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
            className="df-capsule absolute left-0 right-0 min-w-[260px] top-[34px] z-40 max-h-[210px] overflow-y-auto rounded-[18px] p-2.5 flex flex-col gap-1.5 animate-window-enter"
            style={{
              boxShadow: '0 8px 0 rgba(10, 7, 14, 0.92)',
            }}
          >
            <LiquidGlassOverlay tone="warm" compact showCaustic={false} roundedClass="rounded-[18px]" />
            <div className="relative z-10 flex items-center justify-between px-1 pb-1.5 border-b border-white/10">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#FFD479]">
                Realm Feed{liteMode ? ' · Lite' : ''}
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="min-h-[30px] px-2 text-[11px] font-semibold text-white/70 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            {displayItems.length === 0 ? (
              <p className="px-1.5 py-2 text-[12px] font-medium text-white/55">
                No recent realm events yet.
              </p>
            ) : (
              displayItems.map((item) => {
                const badge = FEED_ACCENTS[item.feedType] ?? { label: 'LIVE', color: '#FFD479' };
                return (
                  <div
                    key={item.id}
                    className={`rounded-[12px] px-2.5 py-2 border flex items-start justify-between gap-2 ${
                      item.isBroadcast
                        ? 'bg-[#351B24] border-[#F26B7A]/45'
                        : 'bg-[#14101A] border-white/8'
                    }`}
                  >
                    <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-[0.08em] leading-none"
                        style={{ color: badge.color }}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[12px] font-semibold text-[#FFF6E9] leading-snug break-words">
                        {item.message}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-white/45 shrink-0 tabular-nums">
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
