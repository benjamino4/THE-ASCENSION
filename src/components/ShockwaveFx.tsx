import React, { useEffect, useId, useState } from 'react';

export type ShockwaveVariant = 'clash' | 'victory' | 'defeat' | 'mage' | 'heal';

interface ShockwavePalette {
  innerLip: string;
  midBand: string;
  outerFalloff: string;
  specular: string;
  darkLip: string;
  core: string;
  shardA: string;
  shardB: string;
  crater: string;
  durationMs: number;
  intensity: number;
}

const SHOCKWAVE_PALETTES: Record<ShockwaveVariant, ShockwavePalette> = {
  clash: {
    innerLip: '#FFF6E9',
    midBand: '#F5B94A',
    outerFalloff: '#F26B7A',
    specular: '#FFF6E9',
    darkLip: '#2A182B',
    core: '#FFD479',
    shardA: '#FFD479',
    shardB: '#FF8FA3',
    crater: 'rgba(20, 17, 23, 0.72)',
    durationMs: 740,
    intensity: 1,
  },
  victory: {
    innerLip: '#FFF6E9',
    midBand: '#F5B94A',
    outerFalloff: '#F26B7A',
    specular: '#FFF6E9',
    darkLip: '#6E3C16',
    core: '#FFD479',
    shardA: '#FFD479',
    shardB: '#FF8FA3',
    crater: 'rgba(56, 24, 16, 0.56)',
    durationMs: 860,
    intensity: 1.05,
  },
  defeat: {
    innerLip: '#FFF6E9',
    midBand: '#B8A9C9',
    outerFalloff: '#8C273A',
    specular: '#FFF6E9',
    darkLip: '#1A1420',
    core: '#B8A9C9',
    shardA: '#9D8BAE',
    shardB: '#F26B7A',
    crater: 'rgba(20, 17, 23, 0.8)',
    durationMs: 840,
    intensity: 0.78,
  },
  mage: {
    innerLip: '#FFF6E9',
    midBand: '#6BCBEF',
    outerFalloff: '#9D72D9',
    specular: '#FFF6E9',
    darkLip: '#231C2A',
    core: '#D8F3FF',
    shardA: '#6BCBEF',
    shardB: '#FFD479',
    crater: 'rgba(26, 20, 32, 0.72)',
    durationMs: 760,
    intensity: 0.96,
  },
  heal: {
    innerLip: '#FFF6E9',
    midBand: '#3DDC97',
    outerFalloff: '#6BCBEF',
    specular: '#FFF6E9',
    darkLip: '#144D3A',
    core: '#D1FAE5',
    shardA: '#3DDC97',
    shardB: '#6BCBEF',
    crater: 'rgba(18, 36, 30, 0.48)',
    durationMs: 880,
    intensity: 0.82,
  },
};

// Precomputed tapered droplet/shard polygons radiating outward with slight gravity arc
const SHARD_VECTORS = [
  { x: 100, y: 100, dx: -76, dy: -22, rot: -26, path: 'M-5,-2 L6,0 L-4,2.5 L-7,0 Z' },
  { x: 100, y: 100, dx: 74, dy: -18, rot: 22, path: 'M-6,-2 L7,0 L-5,2.4 Z' },
  { x: 100, y: 100, dx: -64, dy: 28, rot: 148, path: 'M-5,-1.8 L5.5,0 L-4,2.6 Z' },
  { x: 100, y: 100, dx: 66, dy: 30, rot: 36, path: 'M-4.5,-2 L6.5,0 L-3.5,2.5 Z' },
  { x: 100, y: 100, dx: -26, dy: -46, rot: -68, path: 'M-4,-1.6 L5,0 L-3,2 Z' },
  { x: 100, y: 100, dx: 30, dy: -44, rot: -112, path: 'M-4,-1.8 L5.2,0 L-3.2,2.2 Z' },
  { x: 100, y: 100, dx: 4, dy: 42, rot: 88, path: 'M-3.8,-1.5 L4.8,0 L-3,2 Z' },
] as const;

export interface ShockwaveBurstProps {
  variant?: ShockwaveVariant;
  triggerKey?: string | number;
  className?: string;
  includeCoreBurst?: boolean;
  includeShards?: boolean;
  onComplete?: () => void;
}

/**
 * Heavy solid 2D elliptical shockwave ring burst (zero blur, zero backdrop-filter, GPU transform/opacity only).
 * Automatically unmounts its DOM nodes when the burst finishes (~740–880ms).
 * Uses only 4 grouped SVG animation layers so views stay well under the 8-element animation budget.
 */
export const ShockwaveBurst: React.FC<ShockwaveBurstProps> = ({
  variant = 'clash',
  triggerKey = 1,
  className = 'w-[220px] h-[160px]',
  includeCoreBurst = true,
  includeShards = true,
  onComplete,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [alive, setAlive] = useState(true);
  const pal = SHOCKWAVE_PALETTES[variant];

  useEffect(() => {
    setAlive(true);
    const timer = window.setTimeout(() => {
      setAlive(false);
      onComplete?.();
    }, pal.durationMs + 40);
    return () => {
      window.clearTimeout(timer);
    };
  }, [triggerKey, variant, pal.durationMs, onComplete]);

  if (!alive) return null;

  const isGentle = variant === 'heal' || variant === 'defeat';

  return (
    <div
      key={`${variant}-${triggerKey}`}
      aria-hidden="true"
      data-testid={`shockwave-burst-${variant}`}
      className={`pointer-events-none select-none flex items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 200 140" className="w-full h-full overflow-visible">
        <defs>
          {/* Tapered radial band: white-hot inner lip -> warm mid -> deep outer falloff */}
          <radialGradient id={`sw-ring-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="48%" stopColor={pal.outerFalloff} stopOpacity="0" />
            <stop offset="56%" stopColor={pal.innerLip} stopOpacity="0.98" />
            <stop offset="67%" stopColor={pal.midBand} stopOpacity="0.92" />
            <stop offset="84%" stopColor={pal.outerFalloff} stopOpacity="0.72" />
            <stop offset="96%" stopColor={pal.darkLip} stopOpacity="0.12" />
            <stop offset="100%" stopColor={pal.darkLip} stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`sw-ring2-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="62%" stopColor={pal.midBand} stopOpacity="0" />
            <stop offset="70%" stopColor={pal.innerLip} stopOpacity="0.82" />
            <stop offset="82%" stopColor={pal.midBand} stopOpacity="0.48" />
            <stop offset="94%" stopColor={pal.outerFalloff} stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`sw-spec-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={pal.specular} stopOpacity="0.96" />
            <stop offset="45%" stopColor={pal.innerLip} stopOpacity="0.35" />
            <stop offset="100%" stopColor={pal.darkLip} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Layer 1: Primary thick perspective-distorted elliptical shockwave ring */}
        <g
          className={isGentle ? 'sw-primary-gentle' : 'sw-primary-ring'}
          style={{ transformOrigin: '100px 70px' }}
        >
          <g transform="translate(100 70) scale(1.18 0.84) translate(-100 -70)">
            {/* Dark bottom-right grounding lip */}
            <path
              d="M100 16 A54 54 0 1 1 99.9 16 Z M100 38 A32 32 0 1 0 100.1 38 Z"
              fill={pal.darkLip}
              fillOpacity={0.55 * pal.intensity}
              fillRule="evenodd"
              transform="translate(2 2.6)"
            />
            {/* Thick filled gradient shockwave band (NOT a thin flat stroke) */}
            <path
              d="M100 14 A56 56 0 1 1 99.9 14 Z M100 40 A30 30 0 1 0 100.1 40 Z"
              fill={`url(#sw-ring-${uid})`}
              fillRule="evenodd"
            />
            {/* Top-left bright specular bevel arc */}
            <path
              d="M52 50 A52 52 0 0 1 124 23 L119 31 A42 42 0 0 0 60 54 Z"
              fill={`url(#sw-spec-${uid})`}
            />
            {/* Crisp hot inner pressure edge */}
            <path
              d="M100 39 A31 31 0 1 1 99.9 39 Z M100 42 A28 28 0 1 0 100.1 42 Z"
              fill={pal.innerLip}
              fillOpacity={0.92 * pal.intensity}
              fillRule="evenodd"
            />
          </g>
        </g>

        {/* Layer 2: Secondary inner trailing pressure ring (~60ms delayed) */}
        <g
          className="sw-secondary-ring"
          style={{ transformOrigin: '100px 70px' }}
        >
          <g transform="translate(100 70) scale(1.18 0.84) translate(-100 -70)">
            <path
              d="M100 26 A44 44 0 1 1 99.9 26 Z M100 42 A28 28 0 1 0 100.1 42 Z"
              fill={`url(#sw-ring2-${uid})`}
              fillRule="evenodd"
            />
          </g>
        </g>

        {/* Layer 3: Solid impact core starburst + jagged radiant spikes + dark crater shadow */}
        {includeCoreBurst && (
          <g
            className="sw-core-burst"
            style={{ transformOrigin: '100px 70px' }}
          >
            {/* Dark contact crater shadow polygon */}
            <ellipse cx="100" cy="73" rx="18" ry="8.5" fill={pal.crater} />
            {/* Jagged outer radiant spike star */}
            <polygon
              points="100,28 109,54 136,44 117,64 146,70 116,76 132,96 106,82 100,108 94,82 68,96 84,76 54,70 83,64 64,44 91,54"
              fill={pal.midBand}
              fillOpacity="0.92"
            />
            {/* Hot white inner starburst core */}
            <polygon
              points="100,42 106,60 126,56 111,69 124,80 105,76 100,94 95,76 76,80 89,69 74,56 94,60"
              fill={pal.core}
            />
            <polygon
              points="100,56 108,70 100,82 92,70"
              fill="#FFFFFF"
            />
          </g>
        )}

        {/* Layer 4: 7 solid tapered droplet/shard flecks grouped in a single animated transform */}
        {includeShards && (
          <g
            className={variant === 'victory' || variant === 'heal' ? 'sw-shards-rise' : 'sw-shards-out'}
            style={{ transformOrigin: '100px 70px' }}
          >
            {SHARD_VECTORS.map((s, idx) => (
              <path
                key={idx}
                d={s.path}
                fill={idx % 2 === 0 ? pal.shardA : pal.shardB}
                stroke={pal.darkLip}
                strokeWidth="0.6"
                transform={`translate(${s.x + s.dx * 0.72} ${70 + s.dy * 0.72}) rotate(${s.rot}) scale(${idx < 4 ? 1.4 : 1.05})`}
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
};

export interface SurfaceRippleEchoProps {
  className?: string;
  tone?: 'obsidian' | 'gold' | 'emerald';
}

/**
 * Ambient multi-layered elliptical water/surface ripple rings for the Arena Lobby Globe.
 * Uses exactly 2 staggered solid filled-band SVG rings + 1 subtle sheen band (3 animated elements total).
 * Pure 2D inline SVG gradients, zero blur, transform/opacity only.
 */
export const SurfaceRippleEcho: React.FC<SurfaceRippleEchoProps> = ({
  className = 'w-[330px] h-[196px]',
  tone = 'obsidian',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const colors =
    tone === 'gold'
      ? { inner: '#FFF6E9', mid: '#F5B94A', outer: '#7C391D', dark: '#141117' }
      : tone === 'emerald'
        ? { inner: '#FFF6E9', mid: '#3DDC97', outer: '#2B3A4A', dark: '#141117' }
        : { inner: '#FFD479', mid: '#F26B7A', outer: '#2C1D3A', dark: '#141117' };

  return (
    <svg
      viewBox="0 0 340 200"
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-visible ${className}`}
    >
      <defs>
        <radialGradient id={`echo-a-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="68%" stopColor={colors.outer} stopOpacity="0" />
          <stop offset="76%" stopColor={colors.inner} stopOpacity="0.58" />
          <stop offset="84%" stopColor={colors.mid} stopOpacity="0.34" />
          <stop offset="94%" stopColor={colors.outer} stopOpacity="0.14" />
          <stop offset="100%" stopColor={colors.dark} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`echo-b-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor={colors.outer} stopOpacity="0" />
          <stop offset="78%" stopColor="#67E8F9" stopOpacity="0.44" />
          <stop offset="86%" stopColor={colors.mid} stopOpacity="0.28" />
          <stop offset="96%" stopColor={colors.outer} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`echo-sheen-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor={colors.inner} stopOpacity="0.24" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Ripple Echo 1 (tapered filled elliptical band with top-left specular crescent) */}
      <g className="sw-echo-ring-a" style={{ transformOrigin: '170px 100px' }}>
        <ellipse cx="170" cy="100" rx="112" ry="62" fill={`url(#echo-a-${uid})`} />
        <path
          d="M72 86 A102 55 0 0 1 216 49"
          fill="none"
          stroke={colors.inner}
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.42"
        />
        {/* Tiny displaced water flecks riding the crest */}
        <polygon points="62,92 67,89 65,95" fill={colors.inner} fillOpacity="0.7" />
        <polygon points="274,104 280,102 276,108" fill="#A5F3FC" fillOpacity="0.65" />
      </g>

      {/* Ripple Echo 2 (staggered) */}
      <g className="sw-echo-ring-b" style={{ transformOrigin: '170px 100px' }}>
        <ellipse cx="170" cy="100" rx="118" ry="66" fill={`url(#echo-b-${uid})`} />
        <path
          d="M84 128 A98 52 0 0 0 248 124"
          fill="none"
          stroke={colors.mid}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeOpacity="0.34"
        />
      </g>

      {/* Subtle sweeping horizontal surface sheen band */}
      <g className="sw-surface-sheen" style={{ transformOrigin: '170px 100px' }}>
        <polygon points="122,42 152,42 108,158 78,158" fill={`url(#echo-sheen-${uid})`} />
      </g>
    </svg>
  );
};
