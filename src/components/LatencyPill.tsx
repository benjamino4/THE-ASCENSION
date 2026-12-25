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
      dotColor: '#F2B84B',
      textColor: '#FDE68A',
      borderColor: 'rgba(242, 184, 75, 0.36)',
      bgColor: 'rgba(255, 255, 255, 0.08)',
      label: rttMs !== null ? `${rttMs}ms` : 'Fallback',
      secondary: rttMs !== null ? 'Fallback' : undefined,
    };
  }

  if (status === 'connected') {
    if (rttMs !== null && rttMs >= 150) {
      return {
        dotColor: '#F2B84B',
        textColor: '#FDE68A',
        borderColor: 'rgba(242, 184, 75, 0.34)',
        bgColor: 'rgba(255, 255, 255, 0.08)',
        label: `${rttMs}ms`,
      };
    }
    return {
      dotColor: '#3FB950',
      textColor: '#D1FAE5',
      borderColor: 'rgba(63, 185, 80, 0.34)',
      bgColor: 'rgba(255, 255, 255, 0.08)',
      label: rttMs !== null ? `${rttMs}ms` : 'Live',
    };
  }

  if (status === 'reconnecting' || status === 'connecting' || status === 'high_latency') {
    return {
      dotColor: '#F2B84B',
      textColor: '#FDE68A',
      borderColor: 'rgba(242, 184, 75, 0.34)',
      bgColor: 'rgba(255, 255, 255, 0.08)',
      label: 'Syncing…',
    };
  }

  return {
    dotColor: '#F85149',
    textColor: '#FECACA',
    borderColor: 'rgba(248, 81, 73, 0.35)',
    bgColor: 'rgba(248, 81, 73, 0.14)',
    label: status === 'idle' ? 'Connecting…' : 'Offline',
  };
}

interface LatencyPillProps {
  className?: string;
}

/**
 * Compact Apple Liquid Glass ping capsule (● 243ms).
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
      className={`inline-flex items-center gap-1.5 h-[30px] rounded-full px-3 text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap shrink-0 tabular-nums ${className}`}
      style={{
        background:
          'linear-gradient(135deg, rgba(255,255,255,0.11), rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.07))',
        backdropFilter: 'blur(20px) saturate(160%)',
        WebkitBackdropFilter: 'blur(20px) saturate(160%)',
        border: `1px solid ${meta.borderColor}`,
        color: meta.textColor,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 6px 16px rgba(0,0,0,0.38)',
      }}
    >
      <span
        aria-hidden="true"
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
      />
      <span>{meta.label}</span>
    </div>
  );
};
