import React, { memo, useEffect, useId, useState } from 'react';
import {
  getCardCurrentHp,
  getCardMaxHp,
  getNextRankThreshold,
  getRankTierInfo,
  getTelegramPhotoUrl,
  sanitizeTelegramPhotoUrl,
  type PlayerState,
  type ShadowCard,
} from '../gameState';
import { PlayerMascotPortraitSvg, SpecialIcon } from '../icons';
import { CardVectorIllustration } from './CardIllustrations';
import {
  RANK_PASS_THEMES,
  parseLeaderboardPosition,
  resolveRankPassThemeKey,
  type RankPassTheme,
  type RankPassThemeKey,
} from './rankPassThemes';

export type DuelistPassTier =
  | 'TIER_0'
  | 'TIER_1'
  | 'TIER_2'
  | 'TIER_3'
  | 'TIER_4'
  | 'TIER_5';

export function resolveDuelistPassTier(player: PlayerState): DuelistPassTier {
  const ladderPos = parseLeaderboardPosition(player.ladderRank);

  if (player.godTier === 'The Absolute' || ladderPos === 1) {
    return 'TIER_0';
  }
  if (
    player.rank === 'ASCENDED' ||
    (!Number.isNaN(ladderPos) && ladderPos >= 2 && ladderPos <= 10)
  ) {
    return 'TIER_1';
  }
  if (!Number.isNaN(ladderPos) && ladderPos >= 11 && ladderPos <= 100) {
    return 'TIER_2';
  }
  if (player.rank === 'S' || player.rank === 'A') {
    return 'TIER_3';
  }
  if (player.rank === 'B' || player.rank === 'C' || player.rank === 'D') {
    return 'TIER_4';
  }
  return 'TIER_5';
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (ev: MediaQueryListEvent) => setReduced(ev.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);
  return reduced;
}

/**
 * Custom SVG Hexagonal Crest Badge for Header Row
 */
const HexRankCrestBadge = memo<{
  tierKey: RankPassThemeKey;
  theme: RankPassTheme;
}>(({ tierKey, theme }) => {
  const uid = useId().replace(/:/g, '');
  const isTopOne = tierKey === 'TOP_1';

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="w-[19px] h-[19px] shrink-0 overflow-visible"
    >
      <defs>
        <linearGradient id={`hex-${uid}`} x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={theme.surfaceStops[0]} />
          <stop offset="55%" stopColor={theme.surfaceStops[1]} />
          <stop offset="100%" stopColor={theme.surfaceStops[2]} />
        </linearGradient>
      </defs>
      <polygon
        points="18,2 32,10 32,26 18,34 4,26 4,10"
        fill={`url(#hex-${uid})`}
        stroke={theme.primaryStroke}
        strokeWidth="1.9"
      />
      <polygon
        points="18,5.5 28.5,11.5 28.5,24.5 18,30.5 7.5,24.5 7.5,11.5"
        fill="none"
        stroke={theme.secondaryStroke}
        strokeWidth="0.95"
      />
      {isTopOne ? (
        <g>
          <polygon
            points="10,23 11.5,14 15.5,18 18,11.5 20.5,18 24.5,14 26,23"
            fill={theme.primaryStroke}
            stroke={theme.accentColor}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="11" r="1.4" fill={theme.accentColor} />
        </g>
      ) : (
        <text
          x="18"
          y="22.5"
          textAnchor="middle"
          fill={theme.accentColor}
          fontSize="13.5"
          fontWeight="800"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          letterSpacing="-0.02em"
        >
          {theme.tierLetter}
        </text>
      )}
    </svg>
  );
});
HexRankCrestBadge.displayName = 'HexRankCrestBadge';

/**
 * 4-Layer AAA Artifact SVG Architecture (viewBox 0 0 640 390, overflow: visible)
 * Layer 1: Ambient drop shadow + colored underglow behind outer slab
 * Layer 2: Heavy armor base plate + brushed-metal micro-grain pattern + secondary armor plates
 * Layer 3: 3D chamfered bevel rim (bright top-left specular 1.5px + dark bottom-right shadow 2px offset)
 * Layer 4: Recessed dark milled wells (#040507 / #030406) with crisp inner top shadows (#000000 @ 0.85)
 * Scopes every <defs> ID with React useId().
 */
const DuelistArtifactSvg = memo<{
  theme: RankPassTheme;
  filledSegments: number;
  foilAngleDeg: number;
  animateMotion: boolean;
  useFilters: boolean;
}>(({ theme, filledSegments, foilAngleDeg, animateMotion, useFilters }) => {
  const uid = useId().replace(/:/g, '');
  const surfId = `surf-${uid}`;
  const grainId = `grain-${uid}`;
  const bevelTopId = `btop-${uid}`;
  const xpGradId = `xp-${uid}`;
  const foilGradId = `foil-${uid}`;
  const goldGradId = `gold-${uid}`;
  const prismGradId = `prism-${uid}`;
  const glowId = `glow-${uid}`;
  const underBlurId = `ublur-${uid}`;
  const bodyClipId = `clip-${uid}`;

  const isTopOne = theme.key === 'TOP_1';
  const isSRank = theme.key === 'S';
  const isARank = theme.key === 'A';
  const isBRank = theme.key === 'B';
  const isCRank = theme.key === 'C';
  const isDRank = theme.key === 'D';
  const isERank = theme.key === 'E';

  // Fixed 640x390 artifact coordinates
  const avCx = 78;
  const avCy = 132;
  const sockX = 508;
  const sockY = 68;
  const sockW = 98;
  const sockH = 130;

  // 24 slanted XP segments inside dark milled trough (x=28..612, y=214..234)
  const segments = Array.from({ length: 24 }, (_, idx) => {
    const segX = 36 + idx * 23.8;
    return { idx, x: segX };
  });

  // Avatar dial tick angles (12 ticks)
  const avatarTicks = Array.from({ length: 12 }, (_, idx) => idx * 30);

  return (
    <svg
      viewBox="0 0 640 390"
      fill="none"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full overflow-visible pointer-events-none select-none"
    >
      <defs>
        {/* High-contrast directional armor surface gradient */}
        <linearGradient id={surfId} x1="0" y1="0" x2="640" y2="390" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={theme.surfaceStops[0]} />
          <stop offset="52%" stopColor={theme.surfaceStops[1]} />
          <stop offset="100%" stopColor={theme.surfaceStops[2]} />
        </linearGradient>

        {/* Brushed-metal diagonal micro-grain pattern (strictly clipped to base plate) */}
        <pattern
          id={grainId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(34)"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#ffffff" strokeOpacity="0.04" strokeWidth="0.8" />
          <line x1="3" y1="0" x2="3" y2="6" stroke="#000000" strokeOpacity="0.04" strokeWidth="0.7" />
        </pattern>

        {/* 3D Top-Left Specular Bevel Edge Gradient */}
        <linearGradient id={bevelTopId} x1="0" y1="0" x2="640" y2="390" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={theme.specularEdgeColor} stopOpacity="0.85" />
          <stop offset="46%" stopColor={theme.primaryStroke} stopOpacity="0.62" />
          <stop offset="100%" stopColor={theme.secondaryStroke} stopOpacity="0.28" />
        </linearGradient>

        {/* Milled XP Channel Energy Fill */}
        <linearGradient id={xpGradId} x1="36" y1="218" x2="606" y2="230" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={theme.xpFillStops[0]} />
          <stop offset="54%" stopColor={theme.xpFillStops[1]} />
          <stop offset="100%" stopColor={theme.xpFillStops[2]} />
        </linearGradient>

        {/* Pointer-Reactive Prismatic Foil Rim (S-Rank) */}
        <linearGradient
          id={foilGradId}
          x1="0"
          y1="0"
          x2="640"
          y2="390"
          gradientUnits="userSpaceOnUse"
          gradientTransform={`rotate(${foilAngleDeg.toFixed(1)} 320 195)`}
        >
          <stop offset="0%" stopColor="#ffe28a" />
          <stop offset="34%" stopColor="#b388ff" />
          <stop offset="68%" stopColor="#38e8ff" />
          <stop offset="100%" stopColor="#ffe28a" />
        </linearGradient>

        {/* Molten Gold Rim (Top #1) */}
        <linearGradient id={goldGradId} x1="0" y1="-38" x2="640" y2="390" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff6cc" />
          <stop offset="40%" stopColor="#f5be3b" />
          <stop offset="76%" stopColor="#7a4f08" />
          <stop offset="100%" stopColor="#f5be3b" />
        </linearGradient>

        {/* Prismatic Animated Border around Recessed Ace Chamber (Top #1) */}
        <linearGradient
          id={prismGradId}
          x1={sockX}
          y1={sockY}
          x2={sockX + sockW}
          y2={sockY + sockH}
          gradientUnits="userSpaceOnUse"
          gradientTransform={`rotate(${(foilAngleDeg * 1.45).toFixed(1)} ${sockX + sockW / 2} ${sockY + sockH / 2})`}
        >
          <stop offset="0%" stopColor="#fff6cc" />
          <stop offset="35%" stopColor="#f5be3b" />
          <stop offset="68%" stopColor="#67e8f9" />
          <stop offset="100%" stopColor="#fff6cc" />
        </linearGradient>

        <clipPath id={bodyClipId}>
          <path d={theme.outerSilhouettePath} />
        </clipPath>

        {useFilters && (
          <>
            <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={underBlurId} x="-12%" y="-18%" width="124%" height="136%">
              <feGaussianBlur stdDeviation="7.5" />
            </filter>
          </>
        )}
      </defs>

      {/* ===================================================================== */}
      {/* LAYER 1: AMBIENT DROP SHADOW + COLORED UNDERGLOW BEHIND OUTER SLAB    */}
      {/* ===================================================================== */}
      <g>
        <path
          d={theme.outerSilhouettePath}
          transform="translate(2, 7)"
          fill="#000000"
          fillOpacity={useFilters ? '0.82' : '0.68'}
          filter={useFilters ? `url(#${underBlurId})` : undefined}
        />
        <path
          d={theme.outerSilhouettePath}
          fill="none"
          stroke={theme.underglowColor}
          strokeWidth={useFilters ? '10' : '4.5'}
          strokeOpacity={theme.underglowOpacity}
          strokeLinejoin="round"
          filter={useFilters ? `url(#${underBlurId})` : undefined}
        />
      </g>

      {/* S-RANK: 4 Detached Floating Metallic Shards hovering 8–14px outside hull + matching shadows */}
      {isSRank && (
        <g>
          {[
            {
              pts: '-6,22 18,-4 24,6 4,30',
              sx: '-3px',
              sy: '-3px',
              delay: '0s',
              stroke: '#ffe28a',
            },
            {
              pts: '646,22 622,-4 616,6 636,30',
              sx: '3px',
              sy: '-3px',
              delay: '0.7s',
              stroke: '#ffe28a',
            },
            {
              pts: '-6,368 18,394 24,384 4,360',
              sx: '-3px',
              sy: '3px',
              delay: '1.4s',
              stroke: '#38e8ff',
            },
            {
              pts: '646,368 622,394 616,384 636,360',
              sx: '3px',
              sy: '3px',
              delay: '2.1s',
              stroke: '#b388ff',
            },
          ].map((shard, idx) => (
            <g
              key={idx}
              className={animateMotion ? 'animate-pass-shard' : undefined}
              style={{
                ['--sx' as string]: shard.sx,
                ['--sy' as string]: shard.sy,
                animationDelay: shard.delay,
              }}
            >
              <polygon points={shard.pts} transform="translate(3, 4)" fill="#000000" fillOpacity="0.72" />
              <polygon
                points={shard.pts}
                fill={`url(#${surfId})`}
                stroke={shard.stroke}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </g>
      )}

      {/* UNDER-CHASSIS / EXTERNAL SECONDARY ARMOR PLATES (A-Rank offset plates, C-Rank shoulders, etc.) */}
      {theme.secondaryPlates.map((plate, idx) => (
        <g key={idx}>
          <path d={plate.d} transform="translate(1.5, 2.5)" fill="#000000" fillOpacity="0.7" />
          <path
            d={plate.d}
            fill={plate.fill === 'dark' ? '#07080c' : `url(#${surfId})`}
            stroke={plate.stroke ?? theme.secondaryStroke}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
        </g>
      ))}

      {/* ===================================================================== */}
      {/* LAYER 2: HEAVY ARMOR BASE PLATE + BRUSHED-METAL MICRO-GRAIN PATTERN   */}
      {/* ===================================================================== */}
      <path d={theme.outerSilhouettePath} fill={`url(#${surfId})`} />

      <g clipPath={`url(#${bodyClipId})`}>
        {/* Brushed-metal diagonal micro-grain clipped strictly to base plate */}
        <rect x="0" y="-40" width="640" height="440" fill={`url(#${grainId})`} />

        {/* Subtle directional metallic light falloff */}
        <path
          d="M 0,-40 L 640,-40 L 640,145 Q 320,92 0,152 Z"
          fill="rgba(255,255,255,0.036)"
        />
        <path
          d="M 0,295 Q 320,330 640,295 L 640,400 L 0,400 Z"
          fill="rgba(0,0,0,0.34)"
        />

        {/* D-RANK: Clean diagonal split seam dividing identity bay from Ace bay */}
        {isDRank && (
          <path
            d="M 494,14 L 478,204"
            stroke="#526d8a"
            strokeWidth="1.4"
            opacity="0.72"
          />
        )}

        {/* CIRCUIT TRACES STRICTLY INSIDE THE OUTER 22PX BORDER MARGIN (opacity 0.35) */}
        <g opacity="0.35">
          {/* Top-left & bottom-left outer frame trace */}
          <path
            d="M 14,96 V 20 H 116 M 14,294 V 368 H 124"
            stroke={theme.primaryStroke}
            strokeWidth="1.1"
          />
          {/* Top-right & bottom-right outer frame trace */}
          <path
            d="M 524,20 H 622 V 92 M 516,368 H 622 V 298"
            stroke={theme.primaryStroke}
            strokeWidth="1.1"
          />
          <circle cx="116" cy="20" r="1.8" fill={theme.specularEdgeColor} />
          <circle cx="524" cy="20" r="1.8" fill={theme.specularEdgeColor} />
          <circle cx="124" cy="368" r="1.8" fill={theme.primaryStroke} />
          <circle cx="516" cy="368" r="1.8" fill={theme.primaryStroke} />
        </g>

        {/* E-RANK: Riveted bottom bumper bar + corner bolts */}
        {isERank && (
          <g>
            {[74, 152, 236, 404, 488, 566].map((rx) => (
              <g key={rx}>
                <circle cx={rx} cy="375" r="2.8" fill="#07080b" stroke="#8c5e16" strokeWidth="0.9" />
                <circle cx={rx} cy="375" r="1.1" fill="#f0b949" />
              </g>
            ))}
            {[
              [22, 22],
              [614, 54],
              [22, 358],
              [612, 358],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="3.2" fill="#08090c" stroke="#c89b3c" strokeWidth="0.9" />
                <circle cx={cx} cy={cy} r="1.1" fill="#f0b949" />
              </g>
            ))}
          </g>
        )}

        {/* C-RANK: Pulsing ember vent slits along lower bevel */}
        {isCRank && (
          <g>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const vx = 196 + i * 44;
              return (
                <g key={i}>
                  <rect x={vx} y="366" width="24" height="5" rx="2" fill="#040507" stroke="#6e3414" strokeWidth="0.8" />
                  <rect
                    x={vx + 3}
                    y="367.5"
                    width="18"
                    height="2"
                    rx="1"
                    fill="#ff9c59"
                    className={animateMotion ? 'animate-pass-trace' : undefined}
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* B-RANK: Recessed glowing arc-blue side rails & machined bolt heads at all 4 plate joints */}
        {isBRank && (
          <g>
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <rect x="11" y={142 + i * 26} width="7" height="15" rx="1.5" fill="#040507" stroke="#144b96" strokeWidth="0.8" />
                <rect x="13" y={145 + i * 26} width="3" height="9" rx="1" fill="#6bc5ff" />
                <rect x="622" y={142 + i * 26} width="7" height="15" rx="1.5" fill="#040507" stroke="#144b96" strokeWidth="0.8" />
                <rect x="624" y={145 + i * 26} width="3" height="9" rx="1" fill="#6bc5ff" />
              </g>
            ))}
            {[
              [42, 20],
              [598, 20],
              [42, 370],
              [598, 370],
            ].map(([bx, by], idx) => (
              <g key={idx}>
                <circle cx={bx} cy={by} r="3.4" fill="#040812" stroke="#6bc5ff" strokeWidth="1" />
                <circle
                  cx={bx}
                  cy={by}
                  r="1.4"
                  fill="#a8deff"
                  className={
                    animateMotion
                      ? idx % 2 === 0
                        ? 'animate-pass-node-a'
                        : 'animate-pass-node-b'
                      : undefined
                  }
                />
              </g>
            ))}
          </g>
        )}

        {/* A-RANK: Dual crimson/gold edge inlays strictly in outer 22px margin */}
        {isARank && (
          <g>
            <path d="M 32,16 H 192 M 448,16 H 608 M 32,374 H 192 M 448,374 H 608" stroke="#ff3b5c" strokeWidth="1.2" opacity="0.7" />
            {[
              [22, 22],
              [618, 22],
              [22, 368],
              [618, 368],
            ].map(([bx, by], idx) => (
              <g key={idx}>
                <circle cx={bx} cy={by} r="3.2" fill="#0a0305" stroke="#ffd479" strokeWidth="1" />
                <circle cx={bx} cy={by} r="1.2" fill="#ff3b5c" />
              </g>
            ))}
          </g>
        )}

        {/* S-RANK: Iridescent foil wash + concentric astrolabe rings behind avatar */}
        {isSRank && (
          <g>
            <path d={theme.outerSilhouettePath} fill={`url(#${foilGradId})`} opacity="0.06" />
            <circle cx={avCx} cy={avCy} r="58" stroke="rgba(179, 136, 255, 0.25)" strokeWidth="0.9" strokeDasharray="5 4" />
            <circle cx={avCx} cy={avCy} r="72" stroke="rgba(56, 232, 255, 0.18)" strokeWidth="0.8" />
            <polygon
              points={`${avCx},${avCy - 60} ${avCx + 52},${avCy + 30} ${avCx - 52},${avCy + 30}`}
              stroke="rgba(255, 226, 138, 0.18)"
              strokeWidth="0.8"
              fill="none"
            />
          </g>
        )}

        {/* TOP #1: Molten-gold concentric double halo behind avatar */}
        {isTopOne && (
          <g>
            <circle cx={avCx} cy={avCy} r="54" stroke="rgba(245, 190, 59, 0.42)" strokeWidth="1.1" />
            <circle cx={avCx} cy={avCy} r="66" stroke="rgba(255, 246, 204, 0.24)" strokeWidth="0.95" strokeDasharray="6 4" />
          </g>
        )}
      </g>

      {/* ===================================================================== */}
      {/* LAYER 3: 3D CHAMFERED BEVEL RIM (DARK SHADOW + BRIGHT SPECULAR)       */}
      {/* ===================================================================== */}
      <g>
        {/* Dark bottom-right machined thickness shadow offset 1.5px */}
        <path
          d={theme.outerSilhouettePath}
          transform="translate(1.5, 1.5)"
          fill="none"
          stroke="#000000"
          strokeOpacity="0.9"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Bright top-left specular bevel edge */}
        <path
          d={theme.outerSilhouettePath}
          fill="none"
          stroke={isSRank ? `url(#${foilGradId})` : isTopOne ? `url(#${goldGradId})` : `url(#${bevelTopId})`}
          strokeOpacity={isSRank || isTopOne ? '0.92' : '0.85'}
          strokeWidth={isSRank || isTopOne ? '2' : '1.5'}
          strokeLinejoin="round"
        />
        {/* Inner stepped bevel */}
        <path
          d={theme.innerBevelPath}
          fill="none"
          stroke={theme.secondaryStroke}
          strokeOpacity="0.58"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>

      {/* TOP #1: Crown Spire Crest Jewel + Orbiting Halo Ticks */}
      {isTopOne && (
        <g>
          <polygon
            points="320,-26 326,-13 320,-4 314,-13"
            fill="#fff6cc"
            stroke="#f5be3b"
            strokeWidth="1.1"
          />
          <circle
            cx="320"
            cy="-13"
            r="14"
            stroke="rgba(255, 246, 204, 0.62)"
            strokeWidth="1.1"
            strokeDasharray="3 5"
            className={animateMotion ? 'animate-pass-rune-cw' : undefined}
          />
          {/* Winged side fin inner gold trim */}
          <path d="M -10,141 L 10,126 M -10,253 L 10,268" stroke="#f5be3b" strokeWidth="1.2" opacity="0.7" />
          <path d="M 650,141 L 630,126 M 650,253 L 630,268" stroke="#f5be3b" strokeWidth="1.2" opacity="0.7" />
        </g>
      )}

      {/* ===================================================================== */}
      {/* LAYER 4: RECESSED DARK MILLED WELLS (#040507) WITH TOP INNER SHADOWS  */}
      {/* ===================================================================== */}

      {/* 4A. RECESSED AVATAR CAVITY */}
      <g>
        <circle
          cx={avCx}
          cy={avCy}
          r="43"
          fill="#040507"
          stroke={isTopOne ? `url(#${goldGradId})` : theme.avatarRingColor}
          strokeWidth={isTopOne ? '2.2' : '1.7'}
          filter={useFilters && (isDRank || isTopOne) ? `url(#${glowId})` : undefined}
        />
        {/* Crisp inner top shadow inside recessed avatar well */}
        <path
          d={`M ${avCx - 39},${avCy} A 39,39 0 0,1 ${avCx + 39},${avCy}`}
          fill="none"
          stroke="rgba(0, 0, 0, 0.85)"
          strokeWidth="3.5"
        />
        <circle
          cx={avCx}
          cy={avCy}
          r="47.5"
          stroke={theme.avatarTickColor}
          strokeWidth={isSRank || isTopOne ? '1.7' : '1.15'}
          strokeDasharray={isSRank ? '8 5 3 5' : isTopOne ? '10 4' : '2 6'}
          className={
            animateMotion && isSRank
              ? 'animate-pass-rune-ccw'
              : animateMotion && isTopOne
                ? 'animate-pass-rune-cw'
                : undefined
          }
        />
        {avatarTicks.map((deg) => (
          <line
            key={deg}
            x1={avCx}
            y1={avCy - 43}
            x2={avCx}
            y2={avCy - 39}
            stroke={theme.avatarTickColor}
            strokeWidth="1.3"
            transform={`rotate(${deg} ${avCx} ${avCy})`}
          />
        ))}
      </g>

      {/* 4B. RECESSED ACE CHIP CAVITY + CORNER CLAMPS */}
      <g>
        <rect
          x={sockX}
          y={sockY}
          width={sockW}
          height={sockH}
          rx="10"
          fill="#040507"
          stroke={isTopOne ? `url(#${prismGradId})` : theme.socketStroke}
          strokeWidth={isTopOne || isARank ? '1.8' : '1.35'}
        />
        {/* Inner top & left recessed cavity shadow */}
        <path
          d={`M ${sockX + 2},${sockY + sockH - 8} V ${sockY + 10} A 8,8 0 0,1 ${sockX + 10},${sockY + 2} H ${sockX + sockW - 4}`}
          fill="none"
          stroke="rgba(0, 0, 0, 0.85)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Bottom-right subtle inner bevel rim */}
        <path
          d={`M ${sockX + 8},${sockY + sockH - 1.5} H ${sockX + sockW - 10} A 8,8 0 0,0 ${sockX + sockW - 1.5},${sockY + sockH - 10} V ${sockY + 10}`}
          fill="none"
          stroke="rgba(255, 255, 255, 0.10)"
          strokeWidth="0.9"
        />
      </g>

      {/* 4C. MILLED XP ENERGY TROUGH (#030406) + 24 SEGMENTED BARS */}
      <g>
        <rect
          x="28"
          y="214"
          width="584"
          height="20"
          rx="4.5"
          fill="#030406"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth="0.9"
        />
        {/* Crisp inner top trough shadow */}
        <line x1="31" y1="215.5" x2="609" y2="215.5" stroke="rgba(0, 0, 0, 0.85)" strokeWidth="2.4" />

        {segments.map(({ idx, x }) => {
          const lit = idx < filledSegments;
          const isLeading = lit && idx === filledSegments - 1;
          return (
            <g key={idx} transform={`translate(${x.toFixed(1)}, 218.5)`}>
              {/* Segment base */}
              <rect
                width="17.8"
                height="11"
                rx="1.8"
                transform="skewX(-18)"
                fill={lit ? `url(#${xpGradId})` : 'rgba(255, 255, 255, 0.045)'}
                stroke={
                  isLeading
                    ? theme.xpHotEdge
                    : lit
                      ? 'rgba(255,255,255,0.22)'
                      : 'rgba(255,255,255,0.06)'
                }
                strokeWidth={isLeading ? '1.35' : '0.55'}
                filter={useFilters && isLeading ? `url(#${glowId})` : undefined}
              />
              {/* 1.5px bright top highlight inside each lit segment */}
              {lit && (
                <rect
                  x="0.8"
                  y="0.6"
                  width="16.2"
                  height="1.6"
                  rx="0.8"
                  transform="skewX(-18)"
                  fill={theme.xpTopHighlight}
                />
              )}
              {/* Crisp white-gold hot leading edge */}
              {isLeading && (
                <line
                  x1="17.2"
                  y1="0.8"
                  x2="13.8"
                  y2="10.2"
                  stroke={theme.xpHotEdge}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
      </g>

      {/* 4D. RECESSED 4-STAT TELEMETRY DOCK (#040507) */}
      <g>
        <rect
          x="30"
          y="252"
          width="580"
          height="64"
          rx="10"
          fill="#040507"
          stroke="rgba(255, 255, 255, 0.09)"
          strokeWidth="1"
        />
        {/* Crisp inner top cavity shadow */}
        <path
          d="M 32,306 V 262 A 8,8 0 0,1 40,254 H 602"
          fill="none"
          stroke="rgba(0, 0, 0, 0.85)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Subtle bottom-right inner rim catch */}
        <path
          d="M 40,315 H 600 A 8,8 0 0,0 608.5,306 V 262"
          fill="none"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth="0.9"
        />
        {/* Machined vertical column dividers */}
        {[175, 320, 465].map((dx) => (
          <line key={dx} x1={dx} y1="264" x2={dx} y2="304" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
        ))}
      </g>

      {/* TOP #1 BOLTED NAMEPLATE TEXT: NO. 001 // SOVEREIGN */}
      {isTopOne && (
        <g>
          <circle cx="232" cy="376" r="2.2" fill="#070604" stroke="#f5be3b" strokeWidth="0.8" />
          <circle cx="408" cy="376" r="2.2" fill="#070604" stroke="#f5be3b" strokeWidth="0.8" />
          <text
            x="320"
            y="379"
            textAnchor="middle"
            fill="#fff6cc"
            fontSize="8.5"
            fontWeight="800"
            letterSpacing="0.22em"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            NO. 001 // SOVEREIGN
          </text>
        </g>
      )}
    </svg>
  );
});
DuelistArtifactSvg.displayName = 'DuelistArtifactSvg';

export interface DuelistIdCardProps {
  player: PlayerState;
  bestCard?: ShadowCard;
  expanded: boolean;
  onToggle: () => void;
  onInspectAceCard?: () => void;
  onOpenLadder?: () => void;
  isLiteFx?: boolean;
  variant?: 'full' | 'compact';
  previewThemeOverride?: RankPassThemeKey | null;
}

export const DuelistIdCard: React.FC<DuelistIdCardProps> = ({
  player,
  bestCard,
  expanded,
  onToggle,
  onInspectAceCard,
  onOpenLadder,
  isLiteFx = false,
  variant = 'full',
  previewThemeOverride = null,
}) => {
  const tier = resolveDuelistPassTier(player);
  const themeKey = resolveRankPassThemeKey(player, previewThemeOverride);
  const theme = RANK_PASS_THEMES[themeKey];
  const rankInfo = getRankTierInfo(player.rank);
  const nextThreshold =
    player.rank === 'ASCENDED' ? null : getNextRankThreshold(player.rank, player.rp);
  const rpRatio = nextThreshold ? Math.max(0.03, Math.min(1, nextThreshold.progressRatio)) : 1;
  const filledSegments = Math.max(0, Math.min(24, Math.round(rpRatio * 24)));

  const totalGames = Math.max(0, player.wins + player.losses);
  const winRatePct = totalGames > 0 ? Math.round((player.wins / totalGames) * 100) : 0;
  const avatarSrc = sanitizeTelegramPhotoUrl(player.avatarUrl) ?? getTelegramPhotoUrl();

  const extPlayer = player as PlayerState & {
    walletAddress?: string | null;
    sbtVerified?: boolean;
  };
  const hasSbt = Boolean(extPlayer.sbtVerified || extPlayer.walletAddress);
  const sbtLabel = hasSbt ? 'SBT VERIFIED' : 'OFF-CHAIN PASS';

  const prefersReducedMotion = usePrefersReducedMotion();
  const isCompact = variant === 'compact';
  const motionEnabled = !isCompact && !isLiteFx && !prefersReducedMotion;

  // Pointer-driven 3D tilt (rx & ry clamped to ±7deg) + diagonal specular sheen
  const [tilt, setTilt] = useState<{ rx: number; ry: number; active: boolean }>({
    rx: 0,
    ry: 0,
    active: false,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!motionEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-7, Math.min(7, -ny * 14)),
      ry: Math.max(-7, Math.min(7, nx * 14)),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, active: false });
  };

  const foilAngleDeg = 130 + tilt.ry * 4.5 + tilt.rx * 2;
  const aceCompactStats = bestCard
    ? `${bestCard.atk} ATK · ${bestCard.def} DEF · ${getCardCurrentHp(bestCard)} HP`
    : 'No Ace Equipped';

  return (
    <div
      data-testid="profile-hero-card"
      data-duelist-tier={tier}
      data-pass-theme={themeKey}
      className={`relative w-full shrink-0 overflow-visible ${
        themeKey === 'TOP_1' ? 'mt-[18px]' : 'mt-[2px]'
      }`}
    >
      {/* Tactile Artifact Stage (640x390 fixed coordinate proportion, overflow: visible for shards & crown spire) */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={`Duelist ID Pass for ${player.username}, ${theme.displayLabel}. Tap to ${expanded ? 'collapse' : 'expand'} details.`}
        onClick={onToggle}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className="relative w-full aspect-[640/390] cursor-pointer select-none outline-none focus-visible:ring-1 focus-visible:ring-white/45 will-change-transform"
        style={{
          transform: motionEnabled
            ? `perspective(920px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
            : undefined,
          transition: tilt.active
            ? 'transform 90ms ease-out'
            : 'transform 340ms cubic-bezier(0.32, 0.72, 0, 1)',
        }}
      >
        {/* 1. Custom 4-Layer Inline SVG Artifact Geometry */}
        <DuelistArtifactSvg
          theme={theme}
          filledSegments={filledSegments}
          foilAngleDeg={foilAngleDeg}
          animateMotion={motionEnabled}
          useFilters={!isCompact && !isLiteFx}
        />

        {/* Diagonal Specular Sheen Overlay clipped to rank silhouette */}
        {motionEnabled && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ clipPath: theme.sheenClipPath }}
          >
            <div
              className="absolute -inset-y-12 -left-1/3 w-2/3 will-change-transform"
              style={{
                background:
                  'linear-gradient(112deg, transparent 15%, rgba(255,255,255,0.16) 48%, rgba(255,255,255,0.03) 62%, transparent 86%)',
                transform: `translate3d(${(tilt.ry * 22 + 45).toFixed(1)}%, ${(tilt.rx * 6).toFixed(1)}%, 0) skewX(-18deg)`,
                opacity: tilt.active ? 0.92 : 0.22,
                transition: tilt.active
                  ? 'opacity 140ms ease-out'
                  : 'transform 380ms cubic-bezier(0.32, 0.72, 0, 1), opacity 260ms ease-out',
              }}
            />
          </div>
        )}

        {/* 2. Fixed-Coordinate Crisp HTML/Tailwind Content Overlay */}
        <div className="relative z-10 w-full h-full pointer-events-none">
          {/* HEADER ROW (Zero truncation on 360px-390px mobile) */}
          <div className="absolute top-[6.2%] inset-x-[4.8%] flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[8.5px] sm:text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-white/75 whitespace-nowrap leading-none">
                THE-ASCENSION
              </span>
              <span className="rounded-[3px] px-1 py-[1.5px] bg-white/[0.06] border border-white/12 text-[6.8px] sm:text-[7.2px] font-bold uppercase tracking-[0.11em] text-white/55 whitespace-nowrap leading-none">
                ID PASS
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className="rounded-full px-2 py-[2.5px] border text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-[0.07em] whitespace-nowrap leading-none"
                style={{
                  backgroundColor: theme.badgeBg,
                  borderColor: theme.badgeBorder,
                  color: theme.badgeText,
                }}
              >
                {theme.displayLabel}
              </span>

              <HexRankCrestBadge tierKey={themeKey} theme={theme} />

              <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="w-3.5 h-3.5 text-white/65 shrink-0"
                style={{
                  transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 320ms cubic-bezier(0.32, 0.72, 0, 1)',
                }}
              >
                <path
                  d="M4 6L8 10L12 6"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          {/* LEFT CIRCULAR AVATAR INSIDE MILLED WELL (avCx=78, avCy=132 -> 12.19%, 33.85%) */}
          <div
            data-testid="profile-avatar-frame"
            className="absolute left-[12.19%] top-[33.85%] -translate-x-1/2 -translate-y-1/2 w-[11.2%] aspect-square rounded-full overflow-hidden bg-[#040507] flex items-center justify-center shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]"
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={player.username}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}
            <div
              className="w-full h-full items-center justify-center"
              style={{ display: avatarSrc ? 'none' : 'flex' }}
            >
              <PlayerMascotPortraitSvg
                rank={player.rank}
                living={Boolean(player.livingCardArt)}
                className="w-[82%] h-[82%]"
              />
            </div>
          </div>

          {/* CENTER IDENTITY BLOCK */}
          <div className="absolute left-[20.8%] right-[25%] top-[18.4%] flex flex-col gap-0.5 min-w-0">
            <h2
              title={player.username}
              className="text-[15.5px] sm:text-[17px] font-bold tracking-[-0.02em] text-white leading-tight truncate"
            >
              {player.username}
            </h2>
            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold leading-tight truncate">
              <span className="truncate" style={{ color: theme.accentColor }}>
                {rankInfo.title}
              </span>
              <span aria-hidden="true" className="text-white/30 shrink-0">
                ·
              </span>
              <span className="text-white/85 font-bold tabular-nums shrink-0">
                {player.ladderRank}
              </span>
            </div>
            <div className="pt-1 flex items-center">
              <span
                className={`rounded-full px-2 py-[2px] border text-[7.2px] font-bold tracking-[0.08em] uppercase leading-none ${
                  hasSbt
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-black/65 border-white/15 text-white/65'
                }`}
              >
                {sbtLabel}
              </span>
            </div>
          </div>

          {/* RIGHT RECESSED ACE CHIP BAY (sockX=508, sockY=68, 98x130) */}
          <div className="absolute left-[79.38%] top-[17.44%] w-[15.31%] h-[33.33%] p-[4px] flex flex-col items-center justify-center overflow-visible">
            {/* Inner recessed art chamber with diagonal glass sheen & stamped ACE plate */}
            <div className="relative w-full h-full rounded-[6px] overflow-hidden bg-[#040507] shadow-[inset_0_3px_7px_rgba(0,0,0,0.88)]">
              {bestCard ? (
                <CardVectorIllustration
                  name={bestCard.artSourceName ?? bestCard.name}
                  special={bestCard.special}
                  rarity={bestCard.rarity}
                  livingCardArt={Boolean(player.livingCardArt)}
                  className="w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#040507]">
                  <SpecialIcon special="Double Attack" className="w-5 h-5 opacity-50" />
                </div>
              )}

              {/* Subtle diagonal glass sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 34%, transparent 56%)',
                }}
              />

              {/* Solid stamped metallic ACE plate at base */}
              <div
                className="pointer-events-none absolute bottom-0 inset-x-0 py-[2px] border-t text-center text-[6.2px] font-black tracking-[0.16em] uppercase leading-none"
                style={{
                  backgroundColor: theme.clampFill,
                  borderColor: theme.clampStroke,
                  color: theme.accentColor,
                }}
              >
                ACE
              </div>
            </div>

            {/* 4 Metallic Corner Clamps overlapping the Ace card corners by 3px */}
            <svg
              viewBox="0 0 98 130"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            >
              {/* Top-left clamp */}
              <path
                d="M 1,18 V 1 H 18 L 14,7 H 7 V 14 Z"
                fill={theme.clampFill}
                stroke={theme.clampStroke}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Top-right clamp */}
              <path
                d="M 97,18 V 1 H 80 L 84,7 H 91 V 14 Z"
                fill={theme.clampFill}
                stroke={theme.clampStroke}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Bottom-left clamp */}
              <path
                d="M 1,112 V 129 H 18 L 14,123 H 7 V 116 Z"
                fill={theme.clampFill}
                stroke={theme.clampStroke}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Bottom-right clamp */}
              <path
                d="M 97,112 V 129 H 80 L 84,123 H 91 V 116 Z"
                fill={theme.clampFill}
                stroke={theme.clampStroke}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* SEGMENTED XP LABEL & COUNTER (cleanly above milled trough at y=214) */}
          <div
            data-testid="profile-rank-progress-copy"
            className="absolute top-[49.6%] inset-x-[4.8%] flex items-baseline justify-between gap-2 text-[9.5px] sm:text-[10.5px] leading-none"
          >
            <span className="font-medium text-white/70 truncate">
              {nextThreshold ? `Next · ${nextThreshold.nextTitle}` : 'Pantheon Eternal'}
            </span>
            <span className="font-bold tabular-nums shrink-0 text-white">
              {nextThreshold ? (
                <>
                  <span style={{ color: theme.accentColor }}>{player.rp.toLocaleString()}</span>
                  <span className="text-white/50">
                    {' '}
                    / {nextThreshold.nextFloor.toLocaleString()} XP
                  </span>
                </>
              ) : (
                <span style={{ color: theme.accentColor }}>{player.rp.toLocaleString()} XP</span>
              )}
            </span>
          </div>

          {/* 4-COLUMN TELEMETRY READOUT INSIDE RECESSED DOCK (x=30..610, y=252..316) */}
          <div className="absolute top-[64.62%] inset-x-[4.69%] h-[16.41%] grid grid-cols-4 items-center">
            {[
              { label: 'BATTLES', value: totalGames.toLocaleString(), tone: 'text-white' },
              { label: 'WINS', value: player.wins.toLocaleString(), tone: 'text-white' },
              { label: 'WIN RATE', value: `${winRatePct}%`, tone: 'text-emerald-300' },
              { label: 'STREAK', value: `x${player.streak}`, tone: 'text-white' },
            ].map((stat, idx) => (
              <div key={stat.label} className="flex flex-col items-center justify-center px-1">
                <span
                  className={`text-[12.5px] sm:text-[13.5px] font-bold tabular-nums leading-none ${stat.tone}`}
                  style={idx === 3 ? { color: theme.accentColor } : undefined}
                >
                  {stat.value}
                </span>
                <span className="text-[6.8px] sm:text-[7.5px] font-semibold uppercase tracking-[0.08em] text-white/48 mt-1 leading-none whitespace-nowrap">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>

          {/* NON-TRUNCATING SPLIT FOOTER (Season/Cores left · Ace ATK/DEF/HP right) */}
          <div className="absolute top-[85.2%] inset-x-[5%] flex items-center justify-between gap-2 text-[8px] sm:text-[8.8px] font-semibold tabular-nums leading-none">
            <span className="text-white/60 whitespace-nowrap">
              S{player.seasonNumber} · D{player.seasonDay}/{player.seasonTotalDays} ·{' '}
              {player.cores.toLocaleString()} Cores
            </span>
            <span className="text-white/80 whitespace-nowrap">
              {aceCompactStats}
            </span>
          </div>
        </div>
      </div>

      {/* EXPANDABLE DETAIL DRAWER BELOW ARTIFACT */}
      {!isCompact && expanded && (
        <div
          data-testid="profile-id-expanded-detail"
          onClick={(e) => e.stopPropagation()}
          className="animate-spring-drawer apple-liquid-card relative z-10 mt-2 rounded-[18px] px-3.5 py-3 flex flex-col gap-2.5"
        >
          <div className="rounded-[12px] px-3 py-2 bg-white/[0.04] border border-white/10 flex flex-col gap-1 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold" style={{ color: theme.accentColor }}>
                {rankInfo.title} · {theme.codeName}
              </span>
              <span className="text-white/65 font-semibold tabular-nums">
                {nextThreshold
                  ? `${Math.max(0, nextThreshold.nextFloor - player.rp).toLocaleString()} XP to ${nextThreshold.nextTitle}`
                  : 'Max Tier Reached'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-white/60 tabular-nums">
              <span>
                Season {player.seasonNumber} · Day {player.seasonDay}/{player.seasonTotalDays} ·{' '}
                {player.ladderRank}
              </span>
              <span className={hasSbt ? 'text-emerald-300 font-bold' : 'text-white/55 font-semibold'}>
                {hasSbt ? 'Wallet Bound · SBT' : 'Wallet Unbound'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1 rounded-[12px] px-3 py-2 bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-white/45 leading-none">
                  Equipped Ace
                </p>
                <p className="text-[12px] font-bold text-white truncate mt-0.5 leading-tight">
                  {bestCard ? bestCard.name : 'No Ace Card'}
                </p>
              </div>
              {bestCard && (
                <span className="text-[10.5px] font-bold tabular-nums shrink-0" style={{ color: theme.accentColor }}>
                  {bestCard.atk}/{bestCard.def}/{getCardMaxHp(bestCard)}
                </span>
              )}
            </div>

            {bestCard && onInspectAceCard && (
              <button
                type="button"
                onClick={onInspectAceCard}
                className="apple-liquid-pill shrink-0 h-9 px-3.5 rounded-full text-[11px] font-semibold text-white cursor-pointer"
              >
                Inspect
              </button>
            )}
            {onOpenLadder && (
              <button
                type="button"
                onClick={onOpenLadder}
                className="apple-liquid-pill shrink-0 h-9 px-3.5 rounded-full text-[11px] font-semibold cursor-pointer"
                style={{ color: theme.accentColor }}
              >
                Ladder
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
