import React, { useEffect } from 'react';
import type { WindowTheme } from '../gameState';
import { CloseRuneIcon } from '../icons';

const THEME_STYLES: Record<
  WindowTheme,
  {
    accent: string;
    bounce: string;
    rimTopLeft: string;
    headerText: string;
    nodeFill: string;
    nodeRim: string;
  }
> = {
  system: {
    accent: '#FFD479',
    bounce: '#F26B7A',
    rimTopLeft: '#FFF6E9',
    headerText: 'text-[#FFF6E9]',
    nodeFill: '#F5B94A',
    nodeRim: '#FFF6E9',
  },
  scenario: {
    accent: '#F5B94A',
    bounce: '#F26B7A',
    rimTopLeft: '#FFF6E9',
    headerText: 'text-[#FFD479]',
    nodeFill: '#F26B7A',
    nodeRim: '#FFF6E9',
  },
  ascended: {
    accent: '#FFD479',
    bounce: '#3DDC97',
    rimTopLeft: '#FFF6E9',
    headerText: 'text-[#FFD479]',
    nodeFill: '#F5B94A',
    nodeRim: '#FFF6E9',
  },
  danger: {
    accent: '#FF8FA3',
    bounce: '#F26B7A',
    rimTopLeft: '#FFF6E9',
    headerText: 'text-[#FFF6E9]',
    nodeFill: '#F26B7A',
    nodeRim: '#FFF6E9',
  },
};

interface SystemWindowProps {
  title: string;
  theme?: WindowTheme;
  onClose: () => void;
  backgroundSigil?: React.ReactNode;
  compactArena?: boolean;
  lockBodyScroll?: boolean;
  children: React.ReactNode;
}

export const SystemWindow: React.FC<SystemWindowProps> = ({
  title,
  theme = 'system',
  onClose,
  backgroundSigil,
  compactArena = false,
  lockBodyScroll = false,
  children,
}) => {
  const palette = THEME_STYLES[theme];
  const noScrollBody = compactArena || lockBodyScroll;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`rpg-contain absolute inset-0 z-40 flex items-center justify-center bg-[#141117]/92 ${
        compactArena ? 'p-1.5 pb-[62px]' : 'p-2.5 pb-[66px]'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full animate-window-enter ${
          noScrollBody ? 'h-full flex flex-col' : 'max-h-full'
        }`}
      >
        {/* Solid cast shadow offset down-right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 translate-x-[4px] translate-y-[6px] rounded-[26px] bg-[#0D0A10]/95"
        />

        {/* Warm Cocoa/Plum Rounded Panel */}
        <div
          className={`rpg-reliquary-panel relative w-full rounded-[26px] flex flex-col overflow-hidden ${
            noScrollBody ? 'flex-1 min-h-0' : 'max-h-[calc(100dvh-78px)]'
          }`}
          style={{
            background: `radial-gradient(circle at 14% 8%, ${palette.accent}1C, transparent 48%), radial-gradient(circle at 92% 94%, ${palette.bounce}1A, transparent 52%), linear-gradient(172deg, #271E30 0%, #1F1826 58%, #18121E 100%)`,
            border: '1.5px solid rgba(255, 246, 233, 0.16)',
            boxShadow: 'inset 1px 1.5px 0 rgba(255, 246, 233, 0.2)',
          }}
        >
          {/* Sleek Warm Header Rail */}
          <div
            className="relative z-20 shrink-0 h-11 px-4 flex items-center justify-between border-b border-[#FFF6E9]/10"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,246,233,0.06) 0%, rgba(26,20,32,0.68) 100%)',
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4 shrink-0" aria-hidden="true">
                <circle cx="8" cy="8" r="6.8" fill={palette.nodeFill} stroke="#141117" strokeWidth="1.8" />
                <circle cx="6.2" cy="6.2" r="2" fill={palette.nodeRim} fillOpacity="0.85" />
              </svg>
              <span
                className={`rpg-display-font text-[13px] font-black tracking-[0.06em] uppercase truncate ${palette.headerText}`}
              >
                {title}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                navigator.vibrate?.(10);
                onClose();
              }}
              aria-label="Close system window"
              className="btn-close-rune w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-[#FFF6E9] hover:brightness-110 cursor-pointer active:scale-95 transition-transform"
            >
              <CloseRuneIcon className="w-6 h-6" />
            </button>
          </div>

          {backgroundSigil && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25 z-0"
            >
              {backgroundSigil}
            </div>
          )}

          <div
            data-scrollable={noScrollBody ? undefined : 'true'}
            className={`relative z-10 flex-1 min-h-0 flex flex-col ${
              compactArena
                ? 'p-2 gap-1.5 overflow-hidden'
                : lockBodyScroll
                  ? 'px-3.5 py-2.5 gap-2 overflow-hidden'
                  : 'px-4 py-3.5 gap-3 overflow-y-auto overscroll-contain'
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
