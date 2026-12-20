import React, { memo, useCallback, useId, useRef, type TouchEventHandler } from 'react';

export type LiquidGlassTone = 'warm' | 'emerald' | 'crimson' | 'cyan' | 'violet' | 'gold';

interface TonePalette {
  topRim: string;
  bottomRim: string;
  ghostRim: string;
  causticPrimary: string;
  causticSecondary: string;
  glintTint: string;
}

const TONE_PALETTES: Record<LiquidGlassTone, TonePalette> = {
  warm: {
    topRim: 'rgba(255, 246, 233, 0.36)',
    bottomRim: 'rgba(139, 124, 246, 0.30)',
    ghostRim: 'rgba(245, 185, 74, 0.16)',
    causticPrimary: 'rgba(245, 185, 74, 0.18)',
    causticSecondary: 'rgba(167, 139, 250, 0.14)',
    glintTint: '#FFF6E9',
  },
  emerald: {
    topRim: 'rgba(236, 253, 245, 0.38)',
    bottomRim: 'rgba(107, 203, 239, 0.32)',
    ghostRim: 'rgba(61, 220, 151, 0.18)',
    causticPrimary: 'rgba(61, 220, 151, 0.19)',
    causticSecondary: 'rgba(107, 203, 239, 0.14)',
    glintTint: '#ECFDF5',
  },
  crimson: {
    topRim: 'rgba(255, 241, 242, 0.36)',
    bottomRim: 'rgba(167, 139, 250, 0.30)',
    ghostRim: 'rgba(242, 107, 122, 0.18)',
    causticPrimary: 'rgba(242, 107, 122, 0.18)',
    causticSecondary: 'rgba(245, 185, 74, 0.14)',
    glintTint: '#FFF1F2',
  },
  cyan: {
    topRim: 'rgba(236, 254, 255, 0.36)',
    bottomRim: 'rgba(167, 139, 250, 0.30)',
    ghostRim: 'rgba(107, 203, 239, 0.18)',
    causticPrimary: 'rgba(107, 203, 239, 0.18)',
    causticSecondary: 'rgba(61, 220, 151, 0.14)',
    glintTint: '#ECFEFF',
  },
  violet: {
    topRim: 'rgba(245, 243, 255, 0.34)',
    bottomRim: 'rgba(107, 203, 239, 0.32)',
    ghostRim: 'rgba(167, 139, 250, 0.18)',
    causticPrimary: 'rgba(167, 139, 250, 0.18)',
    causticSecondary: 'rgba(245, 185, 74, 0.13)',
    glintTint: '#F5F3FF',
  },
  gold: {
    topRim: 'rgba(255, 251, 235, 0.42)',
    bottomRim: 'rgba(139, 124, 246, 0.28)',
    ghostRim: 'rgba(255, 212, 121, 0.20)',
    causticPrimary: 'rgba(255, 212, 121, 0.20)',
    causticSecondary: 'rgba(242, 107, 122, 0.14)',
    glintTint: '#FFFBEB',
  },
};

export interface LiquidGlassOverlayProps {
  tone?: LiquidGlassTone;
  roundedClass?: string;
  showCaustic?: boolean;
  showSecondaryCaustic?: boolean;
  showGlints?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Pure-2D 8-Layer Fake-Liquid-Glass Specular, Chromatic Refraction & Caustic Overlay.
 * Memoized so parent ticks / state changes do not re-render static glass geometry.
 * ZERO blur, ZERO backdrop-filter, ZERO feGaussianBlur, ZERO mix-blend-mode.
 */
export const LiquidGlassOverlay: React.FC<LiquidGlassOverlayProps> = memo(
  ({
    tone = 'warm',
    roundedClass = 'rounded-[inherit]',
    showCaustic = true,
    showSecondaryCaustic = false,
    showGlints = true,
    compact = false,
    className = '',
  }) => {
    const uid = useId().replace(/:/g, '');
    const p = TONE_PALETTES[tone];

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${roundedClass} ${className}`}
      >
        {/* Layer 4: Drifting solid radial-gradient liquid caustic blob (transform-only 12s drift) */}
        {showCaustic && (
          <span
            className="lg-caustic-a pointer-events-none absolute -top-6 -left-6 w-[56%] h-[68%] rounded-full"
            style={{
              background: `radial-gradient(circle at 46% 44%, ${p.causticPrimary} 0%, transparent 72%)`,
            }}
          />
        )}
        {showCaustic && showSecondaryCaustic && (
          <span
            className="lg-caustic-b pointer-events-none absolute -bottom-7 -right-5 w-[48%] h-[60%] rounded-full"
            style={{
              background: `radial-gradient(circle at 52% 52%, ${p.causticSecondary} 0%, transparent 72%)`,
            }}
          />
        )}

        {/* Layers 2, 3, 5, 6, 7: Wet meniscus rim + chromatic edges + curved gloss polygon + corner glints */}
        <svg
          viewBox="0 0 200 120"
          preserveAspectRatio="none"
          fill="none"
          className="w-full h-full block"
        >
          <defs>
            <linearGradient id={`lgSheen-${uid}`} x1="0" y1="0" x2="180" y2="75" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF6E9" stopOpacity={compact ? '0.13' : '0.14'} />
              <stop offset="55%" stopColor="#FFF6E9" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#FFF6E9" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`lgMeniscus-${uid}`} x1="0" y1="0" x2="185" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF6E9" stopOpacity="0.38" />
              <stop offset="48%" stopColor="#FFD479" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFF6E9" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`lgCoolRim-${uid}`} x1="200" y1="120" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6BCBEF" stopOpacity="0.28" />
              <stop offset="45%" stopColor="#A78BFA" stopOpacity="0.20" />
              <stop offset="100%" stopColor="#A78BFA" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Layer 5: Curved upper-third glass gloss sheen polygon */}
          <path
            d="M0 0 H200 V24 C146 42 74 16 0 46 Z"
            fill={`url(#lgSheen-${uid})`}
          />

          {/* Layer 3: Faint inner offset chromatic ghost rim */}
          <path
            d="M3.5 34 V9.5 C3.5 6.2 6.2 3.5 9.5 3.5 H162"
            stroke={p.ghostRim}
            strokeWidth="1"
            strokeLinecap="round"
          />

          {/* Layer 2: Curved wet meniscus highlight along top-left inner arc */}
          <path
            d="M1.2 44 V8 C1.2 3.8 4.4 1.2 9.5 1.2 H178"
            stroke={`url(#lgMeniscus-${uid})`}
            strokeWidth={compact ? '1.3' : '1.6'}
            strokeLinecap="round"
          />

          {/* Layer 3: Cool violet/cyan bottom-right chromatic refraction rim */}
          <path
            d="M198.8 54 V112 C198.8 116.2 195.4 118.8 190.5 118.8 H34"
            stroke={`url(#lgCoolRim-${uid})`}
            strokeWidth={compact ? '1.2' : '1.4'}
            strokeLinecap="round"
          />
        </svg>

        {/* Layer 6: Two crisp white oval specular droplets/glints */}
        {showGlints && (
          <>
            <span
              className="pointer-events-none absolute top-[4px] left-[9px] w-[7px] h-[2.5px] rounded-full -rotate-[18deg] opacity-75"
              style={{ backgroundColor: p.glintTint }}
            />
            {!compact && (
              <span
                className="pointer-events-none absolute bottom-[5px] right-[11px] w-[5px] h-[2px] rounded-full -rotate-[16deg] opacity-40"
                style={{ backgroundColor: '#A5F3FC' }}
              />
            )}
          </>
        )}
      </div>
    );
  },
);

LiquidGlassOverlay.displayName = 'LiquidGlassOverlay';

/**
 * Reusable pure-2D Liquid Meniscus progress tip (NO slider knob).
 * Renders a curved glowing liquid meniscus highlight inside a horizontal fill bar.
 */
export const LiquidMeniscusTip: React.FC<{
  pct: number;
  tone?: 'emerald' | 'gold' | 'crimson' | 'cyan';
}> = memo(({ pct, tone = 'gold' }) => {
  if (pct <= 3) return null;
  const clamped = Math.min(98.5, Math.max(4, pct));
  const rim =
    tone === 'emerald'
      ? '#A7F3D0'
      : tone === 'crimson'
        ? '#FDA4AF'
        : tone === 'cyan'
          ? '#A5F3FC'
          : '#FFE8B6';

  return (
    <span
      aria-hidden="true"
      className="lg-meniscus-tip pointer-events-none absolute top-[1.5px] bottom-[1.5px] w-[7px] -translate-x-full rounded-r-full overflow-hidden"
      style={{ left: `${clamped}%` }}
    >
      <span
        className="absolute inset-0 rounded-r-full"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${rim} 65%, #FFF6E9 100%)`,
          opacity: 0.92,
        }}
      />
      <span
        className="absolute right-[1px] top-[18%] w-[2px] h-[34%] rounded-full bg-white"
        style={{ opacity: 0.95 }}
      />
    </span>
  );
});

LiquidMeniscusTip.displayName = 'LiquidMeniscusTip';

/**
 * Left-edge swipe-right gesture hook to support natural iOS/Telegram thumb back navigation.
 */
export function useEdgeSwipeBack(
  onBack: () => void,
  enabled = true,
): {
  onTouchStart: TouchEventHandler<HTMLElement>;
  onTouchEnd: TouchEventHandler<HTMLElement>;
} {
  const startRef = useRef<{ x: number; y: number; ts: number } | null>(null);

  const onTouchStart = useCallback<TouchEventHandler<HTMLElement>>(
    (e) => {
      if (!enabled || e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (!touch || touch.clientX > 36) {
        startRef.current = null;
        return;
      }
      startRef.current = { x: touch.clientX, y: touch.clientY, ts: Date.now() };
    },
    [enabled],
  );

  const onTouchEnd = useCallback<TouchEventHandler<HTMLElement>>(
    (e) => {
      if (!enabled || !startRef.current) return;
      const start = startRef.current;
      startRef.current = null;
      const touch = e.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - start.x;
      const dy = Math.abs(touch.clientY - start.y);
      const dt = Date.now() - start.ts;
      if (dx >= 64 && dx > dy * 1.35 && dt < 650) {
        onBack();
      }
    },
    [enabled, onBack],
  );

  return { onTouchStart, onTouchEnd };
}
