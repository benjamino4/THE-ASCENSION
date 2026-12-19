import React from 'react';
import { useWsStatus } from '../wsClient';

interface LatencyPillProps {
  className?: string;
}

/**
 * Pure 2D latency indicator pill (zero blur, zero backdrop-filter, zero animation loops).
 * Colors: <80ms green, 80-180ms amber, >180ms red.
 */
export const LatencyPill: React.FC<LatencyPillProps> = ({ className = '' }) => {
  const { status, rttMs } = useWsStatus();

  if (status === 'idle') return null;

  const isReconnecting = status === 'reconnecting' || status === 'connecting';
  const isHighLatency = status === 'high_latency' || (rttMs !== null && rttMs > 600);
  const isOffline = status === 'disconnected';

  let dotColor = '#3DDC97';
  let textColor = '#CFFAE6';
  let label = rttMs !== null ? `${rttMs} ms` : 'Live';

  if (isHighLatency) {
    dotColor = '#F26B7A';
    textColor = '#FFD7DC';
    label = 'High latency / Reconnecting...';
  } else if (isOffline) {
    dotColor = '#F26B7A';
    textColor = '#FFD7DC';
    label = 'Offline';
  } else if (isReconnecting) {
    dotColor = '#F5B94A';
    textColor = '#FFE9B8';
    label = 'Reconnecting...';
  } else if (rttMs !== null) {
    if (rttMs > 180) {
      dotColor = '#F26B7A';
      textColor = '#FFD7DC';
    } else if (rttMs >= 80) {
      dotColor = '#F5B94A';
      textColor = '#FFE9B8';
    }
  }

  return (
    <div
      data-testid="ws-latency-pill"
      data-ws-status={status}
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
