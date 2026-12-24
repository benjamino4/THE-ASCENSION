import React, { useEffect } from 'react';
import { triggerHaptic, type WindowTheme } from '../gameState';
import { CloseRuneIcon } from '../icons';
import { LiquidGlassOverlay, useEdgeSwipeBack, type LiquidGlassTone } from './LiquidGlassSurface';

const THEME_STYLES: Record<
  WindowTheme,
  {
    accent: string;
    bounce: string;
    rimTopLeft: string;
    headerText: string;
    nodeFill: string;
    nodeRim: string;
    glassTone: LiquidGlassTone;
  }
> = {
  system: {
    accent: '#FFD479',
    bounce: '#F26B7A',
    rimTopLeft: '#FFF6E9',
    headerText: 'text-[#FFF6E9]',
    nodeFill: '#F5B94A',
    nodeRim: '#FFF6E9',
    glassTone: 'warm',
  },
  scenario: {
    accent: '#F5B94A',
    bounce: '#F26B7A',
    rimTopLeft: '#FFF6E9',
    headerText: 'text-[#FFD479]',
    nodeFill: '#F26B7A',
    nodeRim: '#FFF6E9',
    glassTone: 'crimson',
  },
  ascended: {
    accent: '#FFD479',
    bounce: '#3DDC97',
    rimTopLeft: '#FFF6E9',
    headerText: 'text-[#FFD479]',
    nodeFill: '#F5B94A',
    nodeRim: '#FFF6E9',
    glassTone: 'gold',
  },
  danger: {
    accent: '#FF8FA3',
    bounce: '#F26B7A',
    rimTopLeft: '#FFF6E9',
    headerText: 'text-[#FFF6E9]',
    nodeFill: '#F26B7A',
    nodeRim: '#FFF6E9',
    glassTone: 'crimson',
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
  const swipeHandlers = useEdgeSwipeBack(onClose);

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
      {...swipeHandlers}
      className={`rpg-contain absolute inset-0 z-40 flex items-center justify-center bg-[#141117]/92 ${
        compactArena ? 'p-1.5 pb-[70px]' : 'p-2.5 pb-[78px]'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full animate-sheet-spring ${
          noScrollBody ? 'h-full flex flex-col' : 'max-h-full'
        }`}
      >
        {/* Solid cast shadow offset down-right (<= 8px depth, zero blur) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 translate-x-[3px] translate-y-[5px] rounded-[26px] bg-[#0B0810]/94"
        />

        {/* 8-Layer Liquid Glass Rounded Panel */}
        <div
          className={`rpg-reliquary-panel relative w-full rounded-[26px] flex flex-col overflow-hidden ${
            noScrollBody ? 'flex-1 min-h-0' : 'max-h-[calc(100dvh-92px)]'
          }`}
          style={{
            background: `radial-gradient(circle at 14% 8%, ${palette.accent}22, transparent 48%), radial-gradient(circle at 92% 94%, ${palette.bounce}1C, transparent 52%), linear-gradient(172deg, rgba(40,31,49,0.94) 0%, rgba(28,22,35,0.96) 58%, rgba(18,14,24,0.98) 100%)`,
          }}
        >
          <LiquidGlassOverlay
            tone={palette.glassTone}
            showSecondaryCaustic={!compactArena}
            roundedClass="rounded-[26px]"
          />

          {/* Sleek Liquid-Glass Header Rail */}
          <div
            className="relative z-20 shrink-0 h-12 px-4 flex items-center justify-between border-b border-[#FFF6E9]/12"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,246,233,0.08) 0%, rgba(22,17,28,0.72) 100%)',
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
                triggerHaptic('soft');
                onClose();
              }}
              aria-label="Close system window"
              className="btn-close-rune apple-btn-press df-mini-well w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 rounded-full border border-[#FFF6E9]/16 flex items-center justify-center text-[#FFF6E9] hover:brightness-110 cursor-pointer"
            >
              <CloseRuneIcon className="w-5.5 h-5.5" />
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
                  : 'px-4 py-3.5 pb-6 gap-3 overflow-y-auto overscroll-contain'
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
