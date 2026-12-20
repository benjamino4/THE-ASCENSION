import React from 'react';
import { useWsStatus } from '../wsClient';

interface LatencyPillProps {
  className?: string;
}

/**
 * Pure 2D global RTT latency pill (zero blur, zero backdrop-filter, zero animation loops).
 * Thresholds: green <60ms, amber <150ms, red >=150ms.
 * Never shows permanent "Offline" while REST polling fallback is healthy.
 */
export const LatencyPill: React.FC<LatencyPillProps> = ({ className = '' }) => {
  const { status, rttMs, pollingFallbackActive, fallbackHealthy } = useWsStatus();

  if (status === 'idle') return null;

  let dotColor = '#3DDC97';
  let textColor = '#CFFAE6';
  let label = rttMs !== null ? `${rttMs} ms` : 'Live';

  if (pollingFallbackActive && fallbackHealthy) {
    dotColor = '#F5B94A';
    textColor = '#FFE9B8';
    label = 'Polling fallback';
  } else if (status === 'reconnecting' || status === 'connecting' || status === 'disconnected') {
    dotColor = '#F5B94A';
    textColor = '#FFE9B8';
    label = 'Reconnecting…';
  } else if (status === 'high_latency') {
    dotColor = '#F26B7A';
    textColor = '#FFD7DC';
    label = rttMs !== null ? `${rttMs} ms` : 'Reconnecting…';
  } else if (rttMs !== null) {
    if (rttMs >= 150) {
      dotColor = '#F26B7A';
      textColor = '#FFD7DC';
    } else if (rttMs >= 60) {
      dotColor = '#F5B94A';
      textColor = '#FFE9B8';
    }
  }

  return (
    <div
      data-testid="ws-latency-pill"
      data-ws-status={status}
      data-polling-fallback={pollingFallbackActive && fallbackHealthy ? 'true' : 'false'}
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 bg-[#16121C] border border-white/14 text-[9px] font-extrabold tracking-tight leading-none whitespace-nowrap shrink-0 ${className}`}
      style={{
        boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.12), 0 2px 0 #100C14',
        color: textColor,
      }}
    >
      <span
        aria-hidden="true"
        className="w-2 h-2 rounded-full shrink-0"
        style={{
          backgroundColor: dotColor,
          boxShadow: `0 0 0 1.5px ${dotColor}33`,
        }}
      />
      <span className="tabular-nums">{label}</span>
    </div>
  );
};
