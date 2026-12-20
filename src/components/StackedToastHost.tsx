import React from 'react';
import {
  CoreCoinIcon,
  RankCrestShield,
  TelegramStarCoinIcon,
} from '../icons';
import { LiquidGlassOverlay } from './LiquidGlassSurface';

export type ToastKind = 'coin' | 'star' | 'gem' | 'shield' | 'warn';

export interface ToastPayload {
  title: string;
  subtitle?: string;
  kind?: ToastKind;
}

export interface StackedToastEntry {
  id: string;
  title: string;
  subtitle?: string;
  kind: ToastKind;
  exiting?: boolean;
}

export type NoticeInput = string | ToastPayload;

export function inferToastPayload(input: NoticeInput): ToastPayload {
  if (typeof input !== 'string') {
    return {
      title: input.title,
      subtitle: input.subtitle,
      kind: input.kind ?? 'shield',
    };
  }
  const lower = input.toLowerCase();
  let kind: ToastKind = 'shield';
  if (lower.includes('star') || lower.includes('living') || lower.includes('store') || lower.includes('bundle')) {
    kind = 'star';
  } else if (lower.includes('core') || lower.includes('pack') || lower.includes('foil')) {
    kind = 'coin';
  } else if (lower.includes('rule') || lower.includes('skill') || lower.includes('oracle')) {
    kind = 'gem';
  } else if (lower.includes('fail') || lower.includes('error') || lower.includes('unable') || lower.includes('cannot') || lower.includes('cancel')) {
    kind = 'warn';
  }
  const parts = input.split('—').map((s) => s.trim());
  if (parts.length > 1 && parts[0]) {
    return {
      title: parts[0],
      subtitle: parts.slice(1).join(' · '),
      kind,
    };
  }
  return {
    title: input,
    kind,
  };
}

const ToastIcon: React.FC<{ kind: ToastKind }> = ({ kind }) => {
  if (kind === 'star') return <TelegramStarCoinIcon className="w-6 h-6 shrink-0" />;
  if (kind === 'coin') return <CoreCoinIcon className="w-6 h-6 shrink-0" />;
  if (kind === 'gem') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 shrink-0" aria-hidden="true">
        <polygon points="12,2 21,12 12,22 3,12" fill="#237294" stroke="#FFF6E9" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="12,5 16.5,12 12,19 7.5,12" fill="#6BCBEF" />
      </svg>
    );
  }
  if (kind === 'warn') {
    return (
      <svg viewBox="0 0 28 28" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
        <polygon points="14,3 26,24 2,24" fill="#9E2A3B" stroke="#FFF6E9" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="13" y="10" width="2" height="7" rx="1" fill="#FFF6E9" />
        <circle cx="14" cy="20" r="1.2" fill="#FFF6E9" />
      </svg>
    );
  }
  return <RankCrestShield rank="B" className="w-5 h-6 shrink-0" />;
};

export const StackedToastHost: React.FC<{
  toasts: StackedToastEntry[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  const visible = toasts.slice(0, 3);

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      data-testid="stacked-toast-host"
      className="pointer-events-none absolute top-2.5 left-3 right-3 z-50 flex flex-col items-center"
    >
      <div className="relative w-full h-[54px]">
        {visible.map((toast, idx) => {
          const translateY = idx * 8;
          const scale = idx === 0 ? 1 : idx === 1 ? 0.94 : 0.88;
          const opacity = idx === 0 ? 1 : idx === 1 ? 0.78 : 0.52;
          const zIndex = 30 - idx * 10;

          return (
            <button
              key={toast.id}
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={`${toast.title}${toast.subtitle ? ` ${toast.subtitle}` : ''}. Tap to dismiss`}
              data-testid={`stacked-toast-${idx}`}
              className={`apple-btn-press pointer-events-auto absolute inset-x-0 top-0 w-full rounded-[20px] px-3 py-2 flex items-center gap-2.5 text-left cursor-pointer overflow-hidden transition-transform duration-200 ${
                toast.exiting ? 'animate-toast-exit' : 'animate-toast-enter'
              }`}
              style={{
                zIndex,
                transform: `translateY(${translateY}px) scale(${scale})`,
                opacity,
                background:
                  toast.kind === 'warn'
                    ? 'linear-gradient(168deg, #4A1826 0%, #2E121D 60%, #1F0E16 100%)'
                    : 'linear-gradient(168deg, #271E30 0%, #201828 58%, #1A1420 100%)',
                boxShadow:
                  '2px 5px 0 rgba(12, 8, 16, 0.9), inset 0 1px 0 rgba(255, 246, 233, 0.34), inset 0 -2px 0 rgba(12, 8, 16, 0.85)',
                border:
                  toast.kind === 'star' || toast.kind === 'coin'
                    ? '1px solid rgba(255, 212, 121, 0.55)'
                    : toast.kind === 'warn'
                      ? '1px solid rgba(255, 143, 163, 0.55)'
                      : '1px solid rgba(255, 246, 233, 0.32)',
              }}
            >
              <LiquidGlassOverlay
                tone={toast.kind === 'warn' ? 'crimson' : toast.kind === 'gem' ? 'cyan' : 'gold'}
                compact
                showCaustic={false}
                roundedClass="rounded-[20px]"
              />
              <div className="relative z-10 df-mini-well w-8 h-8 rounded-full flex items-center justify-center shrink-0">
                <ToastIcon kind={toast.kind} />
              </div>
              <div className="relative z-10 min-w-0 flex-1">
                <p className="text-[11.5px] font-black text-[#FFF6E9] truncate leading-tight">
                  {toast.title}
                </p>
                {toast.subtitle && (
                  <p className="text-[9.5px] font-semibold text-[#B8A9C9] truncate leading-tight mt-0.5">
                    {toast.subtitle}
                  </p>
                )}
              </div>
              <span className="relative z-10 text-[9px] font-extrabold text-[#B8A9C9] shrink-0">
                {idx === 0 && visible.length > 1 ? `+${visible.length - 1}` : '✕'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
