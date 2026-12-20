import React from 'react';
import { useWsStatus } from '../wsClient';

export interface StatusCapsuleMeta {
  dotColor: string;
  textColor: string;
  borderColor: string;
  bgColor: string;
  label: string;
  secondary?: string;
}

/**
 * Pure helper mapping WS + fallback state to a single honest status pill.
 * Never shows contradictory dual states or debug "Waiting..." strings.
 */
export function useConnectionStatusMeta(): StatusCapsuleMeta {
  const { status, rttMs, pollingFallbackActive, fallbackHealthy } = useWsStatus();

  if (pollingFallbackActive && fallbackHealthy) {
    return {
      dotColor: '#6BCBEF',
      textColor: '#DDF4FF',
      borderColor: 'rgba(107, 203, 239, 0.34)',
      bgColor: 'rgba(20, 32, 42, 0.94)',
      label: 'Fallback',
      secondary: rttMs !== null ? `${rttMs}ms` : undefined,
    };
  }

  if (status === 'connected') {
    if (rttMs !== null && rttMs >= 150) {
      return {
        dotColor: '#F5B94A',
        textColor: '#FFE8B6',
        borderColor: 'rgba(245, 185, 74, 0.35)',
        bgColor: 'rgba(34, 26, 20, 0.94)',
        label: 'Live',
        secondary: `${rttMs}ms`,
      };
    }
    return {
      dotColor: '#2BD37F',
      textColor: '#CEFBE3',
      borderColor: 'rgba(43, 211, 127, 0.34)',
      bgColor: 'rgba(18, 32, 26, 0.94)',
      label: 'Live',
      secondary: rttMs !== null ? `${rttMs}ms` : undefined,
    };
  }

  if (status === 'reconnecting' || status === 'connecting' || status === 'high_latency') {
    return {
      dotColor: '#F5B94A',
      textColor: '#FFE8B6',
      borderColor: 'rgba(245, 185, 74, 0.34)',
      bgColor: 'rgba(36, 27, 20, 0.94)',
      label: 'Reconnecting…',
    };
  }

  return {
    dotColor: '#F26B7A',
    textColor: '#FFD5DC',
    borderColor: 'rgba(242, 107, 122, 0.35)',
    bgColor: 'rgba(38, 20, 26, 0.94)',
    label: status === 'idle' ? 'Connecting…' : 'Offline',
  };
}

interface LatencyPillProps {
  className?: string;
}

/**
 * Pure 2D single compact status capsule (zero blur, zero backdrop-filter, zero animation loops).
 * Used on secondary screens where LiveFeedPanel is not mounted.
 */
export const LatencyPill: React.FC<LatencyPillProps> = ({ className = '' }) => {
  const { status, pollingFallbackActive, fallbackHealthy } = useWsStatus();
  const meta = useConnectionStatusMeta();

  if (status === 'idle') return null;

  return (
    <div
      data-testid="ws-latency-pill"
      data-ws-status={status}
      data-polling-fallback={pollingFallbackActive && fallbackHealthy ? 'true' : 'false'}
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 min-h-[28px] rounded-full px-3 text-[11px] font-bold tracking-tight leading-none whitespace-nowrap shrink-0 border ${className}`}
      style={{
        backgroundColor: meta.bgColor,
        borderColor: meta.borderColor,
        color: meta.textColor,
        boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.12), 0 2px 0 #100C14',
      }}
    >
      <span
        aria-hidden="true"
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
      />
      <span>{meta.label}</span>
      {meta.secondary && (
        <span className="tabular-nums opacity-75 text-[10px] font-semibold">
          {meta.secondary}
        </span>
      )}
    </div>
  );
};
