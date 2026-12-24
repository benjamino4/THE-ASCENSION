import type { PlayerRank, PlayerState } from '../gameState';

export type RankPassTier = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
export type RankPassThemeKey = RankPassTier | 'TOP_1';

export interface RankPassTheme {
  key: RankPassThemeKey;
  tierLetter: string;
  codeName: string;
  displayLabel: string;
  /** High-contrast 3-stop metallic armor surface gradient */
  surfaceStops: readonly [string, string, string];
  /** Ambient colored underglow behind outer slab */
  underglowColor: string;
  underglowOpacity: number;
  /** Primary chamfer edge & specular highlight */
  primaryStroke: string;
  specularEdgeColor: string;
  secondaryStroke: string;
  accentColor: string;
  /** Milled XP segment energy stops */
  xpFillStops: readonly [string, string, string];
  xpTopHighlight: string;
  xpHotEdge: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  /** 640x390 viewBox coordinates (overflow: visible) */
  outerSilhouettePath: string;
  innerBevelPath: string;
  /** Optional under-chassis / secondary armor plate polygons */
  secondaryPlates: ReadonlyArray<{
    d: string;
    fill?: 'surface' | 'dark' | 'accent';
    stroke?: string;
  }>;
  sheenClipPath: string;
  avatarTickColor: string;
  avatarRingColor: string;
  socketStroke: string;
  clampFill: string;
  clampStroke: string;
  motionFeel:
    | 'STATIC_BRASS'
    | 'AWAKENED_GLOW'
    | 'TRACE_PULSE'
    | 'NODE_BLINK'
    | 'CRIMSON_SHIMMER'
    | 'FRACTURED_RELIC'
    | 'SOVEREIGN_CROWN';
}

export function parseLeaderboardPosition(ladderRank: string): number {
  if (!ladderRank) return Number.POSITIVE_INFINITY;
  const isRange = /#\s*\d+\s*[–-]\s*\d+/.test(ladderRank);
  if (isRange) return Number.POSITIVE_INFINITY;
  const match = /#\s*([\d,]+)/.exec(ladderRank);
  return match ? Number(match[1].replace(/,/g, '')) : Number.POSITIVE_INFINITY;
}

export function normalizePlayerRankToPassTier(rank: PlayerRank): RankPassTier {
  if (rank === 'ASCENDED') return 'S';
  return rank;
}

export function resolveRankPassThemeKey(
  player: Pick<PlayerState, 'rank' | 'ladderRank' | 'godTier'>,
  previewOverride?: RankPassThemeKey | null,
): RankPassThemeKey {
  if (previewOverride) return previewOverride;
  const leaderboardPosition = parseLeaderboardPosition(player.ladderRank);
  const isTopOne = player.godTier === 'The Absolute' || leaderboardPosition === 1;
  if (isTopOne) return 'TOP_1';
  return normalizePlayerRankToPassTier(player.rank);
}

export const RANK_PASS_PREVIEW_ORDER: ReadonlyArray<{
  key: RankPassThemeKey;
  label: string;
}> = [
  { key: 'E', label: 'E' },
  { key: 'D', label: 'D' },
  { key: 'C', label: 'C' },
  { key: 'B', label: 'B' },
  { key: 'A', label: 'A' },
  { key: 'S', label: 'S' },
  { key: 'TOP_1', label: 'TOP #1' },
];

export const RANK_PASS_THEMES: Record<RankPassThemeKey, RankPassTheme> = {
  E: {
    key: 'E',
    tierLetter: 'E',
    codeName: 'Heavy Forged Iron & Brass',
    displayLabel: 'E-RANK MORTAL',
    surfaceStops: ['#2b2418', '#0b0c10', '#1e1912'],
    underglowColor: '#c89b3c',
    underglowOpacity: 0.24,
    primaryStroke: '#c89b3c',
    specularEdgeColor: '#f0b949',
    secondaryStroke: '#8c5e16',
    accentColor: '#f0b949',
    xpFillStops: ['#734b12', '#c89b3c', '#f5ce6b'],
    xpTopHighlight: 'rgba(255, 240, 194, 0.72)',
    xpHotEdge: '#fff7db',
    badgeBg: 'rgba(200, 155, 60, 0.16)',
    badgeBorder: 'rgba(240, 185, 73, 0.5)',
    badgeText: '#ffe29c',
    // Deep 34px angled top-right corner bite + heavy bottom armor profile
    outerSilhouettePath:
      'M 18,10 H 592 L 626,44 V 366 L 614,378 H 18 L 10,370 V 18 Z',
    innerBevelPath:
      'M 24,18 H 588 L 618,48 V 360 L 608,370 H 24 L 18,364 V 24 Z',
    secondaryPlates: [
      // Thick riveted bottom bumper bar
      {
        d: 'M 42,368 L 54,358 H 586 L 598,368 L 590,382 H 50 Z',
        fill: 'dark',
        stroke: '#8c5e16',
      },
      // Bolted top-left corner armor gusset
      {
        d: 'M 10,18 L 18,10 H 64 L 54,22 H 22 V 54 L 10,64 Z',
        fill: 'dark',
        stroke: '#c89b3c',
      },
    ],
    sheenClipPath:
      'polygon(2.8% 2.5%, 92.5% 2.5%, 97.8% 11.3%, 97.8% 93.8%, 95.9% 96.9%, 2.8% 96.9%, 1.5% 94.9%, 1.5% 4.6%)',
    avatarTickColor: 'rgba(240, 185, 73, 0.72)',
    avatarRingColor: '#f0b949',
    socketStroke: '#c89b3c',
    clampFill: '#2b2418',
    clampStroke: '#f0b949',
    motionFeel: 'STATIC_BRASS',
  },
  D: {
    key: 'D',
    tierLetter: 'D',
    codeName: 'Twin-Split Titanium Plate',
    displayLabel: 'D-RANK AWAKENED',
    surfaceStops: ['#202b38', '#090d12', '#17212c'],
    underglowColor: '#9ec5e8',
    underglowOpacity: 0.25,
    primaryStroke: '#9ab4cf',
    specularEdgeColor: '#e2f1ff',
    secondaryStroke: '#526d8a',
    accentColor: '#e2f1ff',
    xpFillStops: ['#3d5673', '#8fb1d4', '#e2f1ff'],
    xpTopHighlight: 'rgba(242, 249, 255, 0.78)',
    xpHotEdge: '#ffffff',
    badgeBg: 'rgba(154, 180, 207, 0.16)',
    badgeBorder: 'rgba(226, 241, 255, 0.48)',
    badgeText: '#e8f4ff',
    // Opposing 28px corner chamfers + stepped shoulders
    outerSilhouettePath:
      'M 14,10 H 598 L 626,38 V 142 L 616,154 V 236 L 626,248 V 368 L 616,378 H 38 L 10,350 V 248 L 20,236 V 154 L 10,142 V 14 Z',
    innerBevelPath:
      'M 22,18 H 594 L 618,42 V 138 L 608,150 V 240 L 618,252 V 362 L 610,370 H 42 L 18,346 V 252 L 28,240 V 150 L 18,138 V 22 Z',
    secondaryPlates: [
      // Right titanium shroud plate behind Ace bay
      {
        d: 'M 494,14 H 596 L 622,40 V 138 L 614,148 V 204 L 478,204 L 494,58 Z',
        fill: 'dark',
        stroke: '#526d8a',
      },
    ],
    sheenClipPath:
      'polygon(2.2% 2.5%, 93.4% 2.5%, 97.8% 9.7%, 97.8% 94.4%, 96.2% 96.9%, 5.9% 96.9%, 1.5% 89.7%, 1.5% 3.6%)',
    avatarTickColor: 'rgba(226, 241, 255, 0.78)',
    avatarRingColor: '#e2f1ff',
    socketStroke: '#b8d3ed',
    clampFill: '#1a2532',
    clampStroke: '#e2f1ff',
    motionFeel: 'AWAKENED_GLOW',
  },
  C: {
    key: 'C',
    tierLetter: 'C',
    codeName: 'Slotted Ember Chassis',
    displayLabel: 'C-RANK VANGUARD',
    surfaceStops: ['#2b180e', '#0b0806', '#21130c'],
    underglowColor: '#ff7a33',
    underglowOpacity: 0.28,
    primaryStroke: '#d97638',
    specularEdgeColor: '#ff9c59',
    secondaryStroke: '#6e3414',
    accentColor: '#ffab70',
    xpFillStops: ['#6e3414', '#e07938', '#ffb885'],
    xpTopHighlight: 'rgba(255, 224, 194, 0.76)',
    xpHotEdge: '#fff2e0',
    badgeBg: 'rgba(255, 156, 89, 0.16)',
    badgeBorder: 'rgba(255, 156, 89, 0.52)',
    badgeText: '#ffd0ad',
    // Deep 16px inward side grip notches on both flanks + heavy chamfered armor
    outerSilhouettePath:
      'M 28,10 H 612 L 630,28 V 128 L 614,144 V 244 L 630,260 V 360 L 612,378 H 28 L 10,360 V 260 L 26,244 V 144 L 10,128 V 28 Z',
    innerBevelPath:
      'M 34,18 H 606 L 622,34 V 124 L 606,140 V 248 L 622,264 V 354 L 606,370 H 34 L 18,354 V 264 L 34,248 V 140 L 18,124 V 34 Z',
    secondaryPlates: [
      // Overlapping copper-bronze shoulder armor plates
      {
        d: 'M 4,40 L 34,10 H 112 L 96,24 H 38 L 18,44 V 84 L 4,96 Z',
        fill: 'dark',
        stroke: '#ff9c59',
      },
      {
        d: 'M 636,40 L 606,10 H 528 L 544,24 H 602 L 622,44 V 84 L 636,96 Z',
        fill: 'dark',
        stroke: '#ff9c59',
      },
    ],
    sheenClipPath:
      'polygon(4.4% 2.5%, 95.6% 2.5%, 98.4% 7.2%, 98.4% 92.3%, 95.6% 96.9%, 4.4% 96.9%, 1.5% 92.3%, 1.5% 7.2%)',
    avatarTickColor: 'rgba(255, 156, 89, 0.82)',
    avatarRingColor: '#ff9c59',
    socketStroke: '#ff9c59',
    clampFill: '#29160c',
    clampStroke: '#ffab70',
    motionFeel: 'TRACE_PULSE',
  },
  B: {
    key: 'B',
    tierLetter: 'B',
    codeName: 'Angled Railgun Frame',
    displayLabel: 'B-RANK ELITE',
    surfaceStops: ['#122238', '#060a12', '#101d32'],
    underglowColor: '#409cff',
    underglowOpacity: 0.3,
    primaryStroke: '#409cff',
    specularEdgeColor: '#8ad0ff',
    secondaryStroke: '#144b96',
    accentColor: '#7ecbff',
    xpFillStops: ['#144b96', '#3d98ff', '#a8deff'],
    xpTopHighlight: 'rgba(220, 245, 255, 0.80)',
    xpHotEdge: '#ffffff',
    badgeBg: 'rgba(107, 197, 255, 0.16)',
    badgeBorder: 'rgba(107, 197, 255, 0.52)',
    badgeText: '#bde4ff',
    // Sharp hexagonal prow edges on left & right
    outerSilhouettePath:
      'M 40,10 H 600 L 626,38 L 638,195 L 626,352 L 600,380 H 40 L 14,352 L 2,195 L 14,38 Z',
    innerBevelPath:
      'M 44,18 H 596 L 618,42 L 628,195 L 618,348 L 596,372 H 44 L 22,348 L 12,195 L 22,42 Z',
    secondaryPlates: [
      // Recessed left & right railgun cheek armor
      {
        d: 'M 4,195 L 16,120 L 26,132 L 18,195 L 26,258 L 16,270 Z',
        fill: 'dark',
        stroke: '#6bc5ff',
      },
      {
        d: 'M 636,195 L 624,120 L 614,132 L 622,195 L 614,258 L 624,270 Z',
        fill: 'dark',
        stroke: '#6bc5ff',
      },
    ],
    sheenClipPath:
      'polygon(6.2% 2.5%, 93.8% 2.5%, 97.8% 9.7%, 99.7% 50%, 97.8% 90.3%, 93.8% 97.4%, 6.2% 97.4%, 2.2% 90.3%, 0.3% 50%, 2.2% 9.7%)',
    avatarTickColor: 'rgba(107, 197, 255, 0.85)',
    avatarRingColor: '#6bc5ff',
    socketStroke: '#6bc5ff',
    clampFill: '#0c192b',
    clampStroke: '#8ad0ff',
    motionFeel: 'NODE_BLINK',
  },
  A: {
    key: 'A',
    tierLetter: 'A',
    codeName: 'Layered War-Relic Plate',
    displayLabel: 'A-RANK SOVEREIGN',
    surfaceStops: ['#260d12', '#090406', '#1e090d'],
    underglowColor: '#ff3b5c',
    underglowOpacity: 0.32,
    primaryStroke: '#ffd479',
    specularEdgeColor: '#ffe8ad',
    secondaryStroke: '#ff3b5c',
    accentColor: '#ffd479',
    xpFillStops: ['#9c1932', '#ff3b5c', '#ffd479'],
    xpTopHighlight: 'rgba(255, 232, 173, 0.82)',
    xpHotEdge: '#fff5d6',
    badgeBg: 'rgba(255, 59, 92, 0.18)',
    badgeBorder: 'rgba(255, 212, 121, 0.56)',
    badgeText: '#ffe29c',
    // Main armored war-relic slab
    outerSilhouettePath:
      'M 24,10 H 616 L 630,24 V 366 L 616,380 H 24 L 10,366 V 24 Z',
    innerBevelPath:
      'M 30,18 H 610 L 622,30 V 360 L 610,372 H 30 L 18,360 V 30 Z',
    secondaryPlates: [
      // Under-chassis plate jutting 8px past top-left (2,2) & bottom-right (638,388)
      {
        d: 'M 2,2 H 158 L 144,10 H 24 L 10,24 V 144 L 2,158 Z',
        fill: 'dark',
        stroke: '#ff3b5c',
      },
      {
        d: 'M 638,388 H 482 L 496,380 H 616 L 630,366 V 246 L 638,232 Z',
        fill: 'dark',
        stroke: '#ff3b5c',
      },
    ],
    sheenClipPath:
      'polygon(3.75% 2.5%, 96.25% 2.5%, 98.4% 6.1%, 98.4% 93.8%, 96.25% 97.4%, 3.75% 97.4%, 1.56% 93.8%, 1.56% 6.1%)',
    avatarTickColor: 'rgba(255, 212, 121, 0.88)',
    avatarRingColor: '#ffd479',
    socketStroke: '#ff3b5c',
    clampFill: '#240b10',
    clampStroke: '#ffd479',
    motionFeel: 'CRIMSON_SHIMMER',
  },
  S: {
    key: 'S',
    tierLetter: 'S',
    codeName: 'Fractured Astral Monolith',
    displayLabel: 'S-RANK MONARCH',
    surfaceStops: ['#161129', '#050509', '#12182b'],
    underglowColor: '#a78bfa',
    underglowOpacity: 0.36,
    primaryStroke: '#b388ff',
    specularEdgeColor: '#ffe28a',
    secondaryStroke: '#38e8ff',
    accentColor: '#ffe28a',
    xpFillStops: ['#ffe28a', '#b388ff', '#38e8ff'],
    xpTopHighlight: 'rgba(255, 250, 224, 0.88)',
    xpHotEdge: '#ffffff',
    badgeBg: 'rgba(179, 136, 255, 0.18)',
    badgeBorder: 'rgba(255, 226, 138, 0.54)',
    badgeText: '#fff0bd',
    // Sculpted diamond-shoulders + deep V-notch carved into bottom center edge
    outerSilhouettePath:
      'M 48,12 H 254 L 278,24 H 362 L 386,12 H 592 L 628,50 L 634,132 L 616,154 V 234 L 634,256 L 628,338 L 592,378 H 366 L 320,356 L 274,378 H 48 L 12,338 L 6,256 L 24,234 V 154 L 6,132 L 12,50 Z',
    innerBevelPath:
      'M 54,20 H 250 L 274,32 H 366 L 390,20 H 586 L 618,54 L 624,128 L 606,150 V 238 L 624,260 L 618,334 L 586,368 H 370 L 320,346 L 270,368 H 54 L 22,334 L 16,260 L 34,238 V 150 L 16,128 L 22,54 Z',
    secondaryPlates: [],
    sheenClipPath:
      'polygon(7.5% 3.1%, 39.7% 3.1%, 43.4% 6.1%, 56.6% 6.1%, 60.3% 3.1%, 92.5% 3.1%, 98.1% 12.8%, 99% 33.8%, 96.2% 39.5%, 96.2% 60%, 99% 65.6%, 98.1% 86.7%, 92.5% 96.9%, 57.2% 96.9%, 50% 91.3%, 42.8% 96.9%, 7.5% 96.9%, 1.9% 86.7%, 1% 65.6%, 3.75% 60%, 3.75% 39.5%, 1% 33.8%, 1.9% 12.8%)',
    avatarTickColor: 'rgba(255, 226, 138, 0.90)',
    avatarRingColor: '#b388ff',
    socketStroke: '#38e8ff',
    clampFill: '#120e21',
    clampStroke: '#ffe28a',
    motionFeel: 'FRACTURED_RELIC',
  },
  TOP_1: {
    key: 'TOP_1',
    tierLetter: '#1',
    codeName: 'Sovereign Crown Artifact',
    displayLabel: 'WORLD #1 · SOVEREIGN',
    surfaceStops: ['#2b210d', '#070604', '#221909'],
    underglowColor: '#f5be3b',
    underglowOpacity: 0.42,
    primaryStroke: '#f5be3b',
    specularEdgeColor: '#fff6cc',
    secondaryStroke: '#7a4f08',
    accentColor: '#fff6cc',
    xpFillStops: ['#7a4f08', '#f5be3b', '#fff6cc'],
    xpTopHighlight: 'rgba(255, 252, 232, 0.92)',
    xpHotEdge: '#ffffff',
    badgeBg: 'rgba(245, 190, 59, 0.20)',
    badgeBorder: 'rgba(255, 246, 204, 0.68)',
    badgeText: '#fff6cc',
    // Massive sculpted crown spire (y=-38..0) + twin winged side fins (x=-22 & x=662)
    outerSilhouettePath:
      'M 34,12 H 236 L 260,-8 L 284,4 L 302,-20 L 320,-38 L 338,-20 L 356,4 L 380,-8 L 404,12 H 606 L 632,38 V 118 L 662,138 L 638,170 V 224 L 662,256 L 632,276 V 350 L 606,378 H 416 L 398,386 H 242 L 224,378 H 34 L 8,350 V 276 L -22,256 L 2,224 V 170 L -22,138 L 8,118 V 38 Z',
    innerBevelPath:
      'M 40,20 H 242 L 266,4 L 290,14 L 320,-16 L 350,14 L 374,4 L 398,20 H 600 L 622,42 V 346 L 600,368 H 40 L 18,346 V 42 Z',
    secondaryPlates: [
      // Bolted NO. 001 // SOVEREIGN nameplate across bottom center notch
      {
        d: 'M 230,364 H 410 L 422,376 L 410,388 H 230 L 218,376 Z',
        fill: 'dark',
        stroke: '#f5be3b',
      },
    ],
    sheenClipPath:
      'polygon(5.3% 3.1%, 94.7% 3.1%, 98.75% 9.7%, 98.75% 89.7%, 94.7% 96.9%, 5.3% 96.9%, 1.25% 89.7%, 1.25% 9.7%)',
    avatarTickColor: 'rgba(255, 246, 204, 0.94)',
    avatarRingColor: '#f5be3b',
    socketStroke: '#fff6cc',
    clampFill: '#241a07',
    clampStroke: '#fff6cc',
    motionFeel: 'SOVEREIGN_CROWN',
  },
};
