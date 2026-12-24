import React, { memo, useEffect, useId, useState } from 'react';
import {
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
import { SculptedRankCrestSvg } from './DashboardArtwork';

export type DuelistPassTier =
  | 'TIER_0'
  | 'TIER_1'
  | 'TIER_2'
  | 'TIER_3'
  | 'TIER_4'
  | 'TIER_5';

export interface DuelistTierSpec {
  tier: DuelistPassTier;
  plateLabel: string;
  tierSubtitle: string;
  cardBg: string;
  outerBorder: string;
  topHighlight: string;
  bottomShadowEdge: string;
  innerRimColor: string;
  innerBevelShadow: string;
  foilSheenBg: string;
  foilSheenOpacity: number;
  plateBg: string;
  plateBorder: string;
  plateTextColor: string;
  avatarRingBg: string;
  rpBarBg: string;
  accentHex: string;
  showCornerGems: 'SAPPHIRE_EMBER' | 'GOLD' | 'SILVER' | 'STEEL' | 'NONE';
  showDoubleFrame: boolean;
  showApexVeins: boolean;
  showApexCrown: boolean;
  showDiamondCrest: boolean;
  showAuroraRune: boolean;
  showMotes: boolean;
  groundShadowOpacity: number;
}

function parseLadderPosition(ladderRank: string): number {
  if (!ladderRank) return Number.POSITIVE_INFINITY;
  const match = /#\s*([\d,]+)/.exec(ladderRank);
  return match ? Number(match[1].replace(/,/g, '')) : Number.POSITIVE_INFINITY;
}

export function resolveDuelistPassTier(player: PlayerState): DuelistPassTier {
  const ladderPos = parseLadderPosition(player.ladderRank);
  const isRangeLadder = /#\s*\d+\s*[–-]\s*\d+/.test(player.ladderRank);

  if (player.godTier === 'The Absolute' || (ladderPos === 1 && !isRangeLadder)) {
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

function getTierSpec(tier: DuelistPassTier, rank: string): DuelistTierSpec {
  switch (tier) {
    case 'TIER_0':
      return {
        tier,
        plateLabel: 'WORLD #1',
        tierSubtitle: 'Apex Sovereign',
        cardBg:
          'radial-gradient(ellipse 84% 72% at 50% 42%, rgba(255, 232, 168, 0.16), transparent 64%), radial-gradient(ellipse 68% 60% at 86% 14%, rgba(56, 189, 248, 0.12), transparent 58%), radial-gradient(ellipse 60% 56% at 14% 88%, rgba(251, 113, 133, 0.12), transparent 58%), linear-gradient(156deg, #17121b 0%, #0b090e 56%, #050408 100%)',
        outerBorder: 'rgba(245, 196, 81, 0.88)',
        topHighlight: 'rgba(255, 248, 224, 0.96)',
        bottomShadowEdge: 'rgba(84, 54, 10, 0.95)',
        innerRimColor: 'rgba(255, 232, 174, 0.9)',
        innerBevelShadow:
          'inset 0 1px 0 rgba(255, 248, 224, 0.55), inset 0 -1px 0 rgba(0, 0, 0, 0.92), inset 1px 0 0 rgba(255, 219, 135, 0.28), inset -1px 0 0 rgba(92, 60, 14, 0.65)',
        foilSheenBg:
          'conic-gradient(from 215deg at 54% 48%, rgba(255, 244, 214, 0.16) 0deg, rgba(56, 189, 248, 0.1) 90deg, rgba(245, 196, 81, 0.18) 180deg, rgba(251, 113, 133, 0.1) 270deg, rgba(255, 244, 214, 0.16) 360deg)',
        foilSheenOpacity: 0.18,
        plateBg: 'linear-gradient(180deg, #4f3812 0%, #271b08 100%)',
        plateBorder: 'rgba(255, 228, 156, 0.88)',
        plateTextColor: '#FFF6D8',
        avatarRingBg: 'linear-gradient(145deg, #fffbe8 0%, #f5c451 45%, #38bdf8 78%, #fb7185 100%)',
        rpBarBg: 'linear-gradient(90deg, #d99b26 0%, #f5c451 48%, #fff4c8 100%)',
        accentHex: '#F5C451',
        showCornerGems: 'SAPPHIRE_EMBER',
        showDoubleFrame: true,
        showApexVeins: true,
        showApexCrown: true,
        showDiamondCrest: false,
        showAuroraRune: true,
        showMotes: true,
        groundShadowOpacity: 0.78,
      };
    case 'TIER_1':
      return {
        tier,
        plateLabel: 'TOP 10',
        tierSubtitle: 'Royal Pantheon',
        cardBg:
          'radial-gradient(ellipse 75% 65% at 78% 20%, rgba(245, 196, 81, 0.18), transparent 62%), radial-gradient(ellipse 65% 60% at 18% 82%, rgba(168, 85, 247, 0.1), transparent 60%), linear-gradient(158deg, #1b1522 0%, #0f0c14 58%, #07060a 100%)',
        outerBorder: 'rgba(245, 196, 81, 0.68)',
        topHighlight: 'rgba(255, 239, 194, 0.78)',
        bottomShadowEdge: 'rgba(42, 26, 6, 0.92)',
        innerRimColor: 'rgba(245, 196, 81, 0.72)',
        innerBevelShadow:
          'inset 0 1px 0 rgba(255, 235, 180, 0.4), inset 0 -1px 0 rgba(0, 0, 0, 0.9)',
        foilSheenBg:
          'linear-gradient(125deg, rgba(255, 244, 214, 0.16) 0%, rgba(245, 196, 81, 0.06) 44%, rgba(56, 189, 248, 0.08) 72%, transparent 100%)',
        foilSheenOpacity: 0.16,
        plateBg: 'linear-gradient(180deg, #3b2a10 0%, #1d1407 100%)',
        plateBorder: 'rgba(245, 196, 81, 0.66)',
        plateTextColor: '#FFE8A6',
        avatarRingBg: 'linear-gradient(145deg, #fff6d6 0%, #f5c451 54%, #b47b1e 100%)',
        rpBarBg: 'linear-gradient(90deg, #c2821c 0%, #f5c451 60%, #ffe9a8 100%)',
        accentHex: '#F5C451',
        showCornerGems: 'GOLD',
        showDoubleFrame: true,
        showApexVeins: false,
        showApexCrown: false,
        showDiamondCrest: true,
        showAuroraRune: false,
        showMotes: false,
        groundShadowOpacity: 0.68,
      };
    case 'TIER_2':
      return {
        tier,
        plateLabel: 'TOP 100',
        tierSubtitle: 'Elite 100',
        cardBg:
          'radial-gradient(ellipse 72% 62% at 84% 24%, rgba(245, 185, 74, 0.13), transparent 62%), linear-gradient(162deg, #181720 0%, #0e0e14 60%, #08080b 100%)',
        outerBorder: 'rgba(218, 165, 72, 0.52)',
        topHighlight: 'rgba(245, 224, 178, 0.55)',
        bottomShadowEdge: 'rgba(24, 18, 10, 0.9)',
        innerRimColor: 'rgba(229, 185, 108, 0.56)',
        innerBevelShadow:
          'inset 0 1px 0 rgba(255, 232, 194, 0.3), inset 0 -1px 0 rgba(0, 0, 0, 0.88)',
        foilSheenBg:
          'linear-gradient(128deg, rgba(255, 238, 200, 0.14) 0%, transparent 52%, rgba(212, 164, 76, 0.08) 100%)',
        foilSheenOpacity: 0.13,
        plateBg: 'linear-gradient(180deg, #2d2316 0%, #17120b 100%)',
        plateBorder: 'rgba(229, 185, 108, 0.52)',
        plateTextColor: '#F6DCA2',
        avatarRingBg: 'linear-gradient(145deg, #f3e4c3 0%, #d4a44c 58%, #90a4ae 100%)',
        rpBarBg: 'linear-gradient(90deg, #a67624 0%, #e5b75a 64%, #fde6a8 100%)',
        accentHex: '#E5B75A',
        showCornerGems: 'SILVER',
        showDoubleFrame: true,
        showApexVeins: false,
        showApexCrown: false,
        showDiamondCrest: false,
        showAuroraRune: false,
        showMotes: false,
        groundShadowOpacity: 0.6,
      };
    case 'TIER_3':
      return {
        tier,
        plateLabel: 'ELITE',
        tierSubtitle: `${rank}-Rank Veteran`,
        cardBg:
          'radial-gradient(ellipse 68% 60% at 86% 24%, rgba(148, 163, 184, 0.12), transparent 60%), linear-gradient(164deg, #171920 0%, #0e1015 62%, #08090c 100%)',
        outerBorder: 'rgba(186, 172, 134, 0.42)',
        topHighlight: 'rgba(226, 232, 240, 0.42)',
        bottomShadowEdge: 'rgba(15, 17, 22, 0.9)',
        innerRimColor: 'rgba(212, 164, 76, 0.45)',
        innerBevelShadow:
          'inset 0 1px 0 rgba(226, 232, 240, 0.24), inset 0 -1px 0 rgba(0, 0, 0, 0.85)',
        foilSheenBg:
          'linear-gradient(132deg, rgba(226, 232, 240, 0.12) 0%, transparent 56%)',
        foilSheenOpacity: 0.11,
        plateBg: '#1e2028',
        plateBorder: 'rgba(212, 164, 76, 0.42)',
        plateTextColor: '#E8D5A7',
        avatarRingBg: 'linear-gradient(145deg, #cbd5e1 0%, #d4a44c 65%, #64748b 100%)',
        rpBarBg: 'linear-gradient(90deg, #64748b 0%, #d4a44c 65%, #fde68a 100%)',
        accentHex: '#D4A44C',
        showCornerGems: 'STEEL',
        showDoubleFrame: false,
        showApexVeins: false,
        showApexCrown: false,
        showDiamondCrest: false,
        showAuroraRune: false,
        showMotes: false,
        groundShadowOpacity: 0.54,
      };
    case 'TIER_4':
      return {
        tier,
        plateLabel: `${rank}-RANK`,
        tierSubtitle: `${rank}-Rank Duelist`,
        cardBg: 'linear-gradient(166deg, #16161b 0%, #0d0d11 65%, #08080a 100%)',
        outerBorder: 'rgba(212, 164, 76, 0.30)',
        topHighlight: 'rgba(255, 235, 200, 0.26)',
        bottomShadowEdge: 'rgba(10, 10, 14, 0.88)',
        innerRimColor: 'rgba(212, 164, 76, 0.36)',
        innerBevelShadow:
          'inset 0 1px 0 rgba(255, 235, 200, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.82)',
        foilSheenBg:
          'linear-gradient(135deg, rgba(255, 240, 210, 0.09) 0%, transparent 52%)',
        foilSheenOpacity: 0.09,
        plateBg: '#191920',
        plateBorder: 'rgba(212, 164, 76, 0.32)',
        plateTextColor: '#E5CE9A',
        avatarRingBg: 'linear-gradient(145deg, #d4a44c 0%, #8f6b28 100%)',
        rpBarBg: 'linear-gradient(90deg, #8b6826 0%, #d4a44c 72%, #f3d28b 100%)',
        accentHex: '#D4A44C',
        showCornerGems: 'NONE',
        showDoubleFrame: false,
        showApexVeins: false,
        showApexCrown: false,
        showDiamondCrest: false,
        showAuroraRune: false,
        showMotes: false,
        groundShadowOpacity: 0.45,
      };
    case 'TIER_5':
    default:
      return {
        tier: 'TIER_5',
        plateLabel: 'E-RANK MORTAL',
        tierSubtitle: 'Initiate Pass',
        cardBg: 'linear-gradient(170deg, #131317 0%, #0a0a0d 100%)',
        outerBorder: 'rgba(220, 205, 178, 0.17)',
        topHighlight: 'rgba(255, 238, 212, 0.16)',
        bottomShadowEdge: 'rgba(6, 6, 8, 0.9)',
        innerRimColor: 'rgba(220, 205, 178, 0.24)',
        innerBevelShadow:
          'inset 0 1px 0 rgba(255, 238, 212, 0.10), inset 0 -1px 0 rgba(0, 0, 0, 0.85)',
        foilSheenBg:
          'linear-gradient(140deg, rgba(255, 255, 255, 0.08) 0%, transparent 45%)',
        foilSheenOpacity: 0.08,
        plateBg: '#16161b',
        plateBorder: 'rgba(220, 205, 178, 0.2)',
        plateTextColor: '#CFC8BA',
        avatarRingBg: 'linear-gradient(145deg, #c2aa7c 0%, #6d5e43 100%)',
        rpBarBg: 'linear-gradient(90deg, #7c663c 0%, #c8a258 75%, #e7c988 100%)',
        accentHex: '#C8A258',
        showCornerGems: 'NONE',
        showDoubleFrame: false,
        showApexVeins: false,
        showApexCrown: false,
        showDiamondCrest: false,
        showAuroraRune: false,
        showMotes: false,
        groundShadowOpacity: 0.36,
      };
  }
}

/**
 * Memoized static SVG shell & crest layers so dynamic text/RP ticks never rebuild geometry.
 * Strictly <= 40 SVG nodes, zero blur/feGaussianBlur, zero canvas.
 */
const TierOrnamentalShell = memo<{
  spec: DuelistTierSpec;
}>(({ spec }) => {
  const uid = useId().replace(/:/g, '');
  const gemFill = (corner: 'TL' | 'TR' | 'BL' | 'BR'): string | null => {
    if (spec.showCornerGems === 'NONE') return null;
    if (spec.showCornerGems === 'SAPPHIRE_EMBER') {
      return corner === 'TL' || corner === 'BR'
        ? 'radial-gradient(circle at 35% 35%, #e0f2fe 0%, #38bdf8 48%, #0c4a6e 100%)'
        : 'radial-gradient(circle at 35% 35%, #ffe4e6 0%, #fb7185 48%, #881337 100%)';
    }
    if (spec.showCornerGems === 'GOLD') {
      return 'radial-gradient(circle at 35% 35%, #fff8dc 0%, #f5c451 55%, #784f0d 100%)';
    }
    if (spec.showCornerGems === 'SILVER') {
      return 'radial-gradient(circle at 35% 35%, #f8fafc 0%, #e5b75a 55%, #475569 100%)';
    }
    return 'radial-gradient(circle at 35% 35%, #e2e8f0 0%, #94a3b8 60%, #334155 100%)';
  };

  const gemSizeClass =
    spec.showCornerGems === 'SAPPHIRE_EMBER'
      ? 'w-[6px] h-[6px]'
      : spec.showCornerGems === 'GOLD'
        ? 'w-[5px] h-[5px]'
        : 'w-[4px] h-[4px]';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[13px]">
      {/* TIER 0 Molten Gold Veins + Filigree Frame SVG (24 nodes max) */}
      {spec.showApexVeins && (
        <svg
          viewBox="0 0 340 195"
          preserveAspectRatio="none"
          fill="none"
          className="absolute inset-0 w-full h-full opacity-55"
        >
          <defs>
            <linearGradient id={`vein-${uid}`} x1="0" y1="0" x2="340" y2="195" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#f5c451" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#b47b1e" stopOpacity="0.12" />
            </linearGradient>
          </defs>
          <path d="M12 162 Q68 128 118 144 T238 92 T326 42" stroke={`url(#vein-${uid})`} strokeWidth="0.9" />
          <path d="M24 34 Q96 58 158 32 T286 78" stroke={`url(#vein-${uid})`} strokeWidth="0.7" strokeOpacity="0.7" />
          <path d="M118 144 Q146 168 192 182" stroke={`url(#vein-${uid})`} strokeWidth="0.75" strokeOpacity="0.6" />
          {/* Corner filigree brackets */}
          <path d="M8 24 V8 H28" stroke="#f5c451" strokeOpacity="0.82" strokeWidth="1.1" />
          <path d="M312 8 H332 V24" stroke="#f5c451" strokeOpacity="0.82" strokeWidth="1.1" />
          <path d="M8 171 V187 H28" stroke="#f5c451" strokeOpacity="0.65" strokeWidth="1.1" />
          <path d="M312 187 H332 V171" stroke="#f5c451" strokeOpacity="0.65" strokeWidth="1.1" />
        </svg>
      )}

      {/* TIER 0 Radiant Ivory-Gold Central Rune Aura */}
      {spec.showAuroraRune && (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[112px] h-[112px] opacity-25"
        >
          <circle cx="60" cy="60" r="46" stroke="#fde68a" strokeWidth="0.8" strokeDasharray="3 4" />
          <circle cx="60" cy="60" r="32" stroke="#f5c451" strokeWidth="0.9" />
          <polygon points="60,18 68,52 102,60 68,68 60,102 52,68 18,60 52,52" stroke="#fff8db" strokeWidth="0.85" fill="#f5c451" fillOpacity="0.08" />
        </svg>
      )}

      {/* TIER 1 Sculpted Diamond Prism Watermark */}
      {spec.showDiamondCrest && (
        <svg
          viewBox="0 0 90 90"
          fill="none"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[88px] h-[88px] opacity-18"
        >
          <polygon points="45,10 80,45 45,80 10,45" stroke="#f5c451" strokeWidth="1" fill="#f5c451" fillOpacity="0.06" />
          <polygon points="45,22 68,45 45,68 22,45" stroke="#ffe9a8" strokeWidth="0.8" />
        </svg>
      )}

      {/* Double-layer inner filigree/bevel frame (Tiers 0, 1, 2) */}
      {spec.showDoubleFrame && (
        <span
          className="absolute inset-[4px] rounded-[10px] border"
          style={{
            borderColor:
              spec.tier === 'TIER_0'
                ? 'rgba(245, 196, 81, 0.42)'
                : spec.tier === 'TIER_1'
                  ? 'rgba(245, 196, 81, 0.30)'
                  : 'rgba(229, 185, 108, 0.24)',
          }}
        />
      )}

      {/* Static Foil Sheen Overlay (opacity 0.08–0.18, zero filter) */}
      <div
        className="absolute inset-0"
        style={{
          background: spec.foilSheenBg,
          opacity: spec.foilSheenOpacity,
        }}
      />

      {/* Corner Gems / Rivets (pure CSS radial-gradient dots, 4-6px) */}
      {spec.showCornerGems !== 'NONE' && (
        <>
          <span
            className={`absolute top-[7px] left-[7px] rounded-full border border-black/75 ${gemSizeClass}`}
            style={{ background: gemFill('TL') ?? undefined }}
          />
          <span
            className={`absolute top-[7px] right-[7px] rounded-full border border-black/75 ${gemSizeClass}`}
            style={{ background: gemFill('TR') ?? undefined }}
          />
          <span
            className={`absolute bottom-[7px] left-[7px] rounded-full border border-black/75 ${gemSizeClass}`}
            style={{ background: gemFill('BL') ?? undefined }}
          />
          <span
            className={`absolute bottom-[7px] right-[7px] rounded-full border border-black/75 ${gemSizeClass}`}
            style={{ background: gemFill('BR') ?? undefined }}
          />
        </>
      )}

      {/* TIER 0 Sculpted Crown & Laurel Crest at Top Center */}
      {spec.showApexCrown && (
        <svg
          viewBox="0 0 64 18"
          fill="none"
          className="absolute top-[2px] left-1/2 -translate-x-1/2 w-[54px] h-[15px]"
        >
          <path d="M8 14 C13 14 17 11 20 7 M56 14 C51 14 47 11 44 7" stroke="#f5c451" strokeWidth="1.2" strokeLinecap="round" />
          <polygon points="22,13 24,6 29,10 32,3 35,10 40,6 42,13" fill="#f5c451" stroke="#fff4cc" strokeWidth="0.7" />
          <circle cx="32" cy="3" r="1.4" fill="#fffbe6" />
        </svg>
      )}

      {/* TIER 0 Max 3 Slow Floating Motes (transform translateY + opacity ONLY) */}
      {spec.showMotes && (
        <>
          <span
            className="animate-apex-mote absolute left-[22%] top-[58%] w-[3.5px] h-[3.5px] rounded-full"
            style={{ background: 'radial-gradient(circle, #fff8dc 0%, #f5c451 100%)', animationDelay: '0s' }}
          />
          <span
            className="animate-apex-mote absolute left-[52%] top-[44%] w-[3px] h-[3px] rounded-full"
            style={{ background: 'radial-gradient(circle, #e0f2fe 0%, #f5c451 100%)', animationDelay: '1.1s' }}
          />
          <span
            className="animate-apex-mote absolute left-[76%] top-[62%] w-[3.5px] h-[3.5px] rounded-full"
            style={{ background: 'radial-gradient(circle, #fff4c8 0%, #f5c451 100%)', animationDelay: '2.2s' }}
          />
        </>
      )}
    </div>
  );
});
TierOrnamentalShell.displayName = 'TierOrnamentalShell';

export interface DuelistIdCardProps {
  player: PlayerState;
  bestCard?: ShadowCard;
  expanded: boolean;
  onToggle: () => void;
  onInspectAceCard?: () => void;
  onOpenLadder?: () => void;
  isLiteFx?: boolean;
}

export const DuelistIdCard: React.FC<DuelistIdCardProps> = ({
  player,
  bestCard,
  expanded,
  onToggle,
  onInspectAceCard,
  onOpenLadder,
  isLiteFx = false,
}) => {
  const tier = resolveDuelistPassTier(player);
  const spec = getTierSpec(tier, player.rank);
  const rankInfo = getRankTierInfo(player.rank);
  const nextThreshold =
    player.rank === 'ASCENDED' ? null : getNextRankThreshold(player.rank, player.rp);
  const rpRatio = nextThreshold ? Math.max(0.03, Math.min(1, nextThreshold.progressRatio)) : 1;
  const rpPct = Math.round(rpRatio * 100);

  const totalGames = Math.max(0, player.wins + player.losses);
  const winRatePct = totalGames > 0 ? Math.round((player.wins / totalGames) * 100) : 0;
  const avatarSrc = sanitizeTelegramPhotoUrl(player.avatarUrl) ?? getTelegramPhotoUrl();

  const extPlayer = player as PlayerState & {
    walletAddress?: string | null;
    sbtVerified?: boolean;
    serialId?: string | number;
  };
  const hasSbt = Boolean(extPlayer.sbtVerified || extPlayer.walletAddress);
  const sbtLabel = hasSbt ? 'SBT VERIFIED' : 'OFF-CHAIN PASS';

  // Fixed expanded detail height (+210px) with inline height cleared after transition
  const EXPANDED_HEIGHT_PX = 210;
  const [renderDetail, setRenderDetail] = useState(expanded);
  const [detailHeight, setDetailHeight] = useState<string | undefined>(
    expanded ? undefined : '0px',
  );
  const [detailRevealed, setDetailRevealed] = useState(expanded);

  useEffect(() => {
    if (expanded) {
      setRenderDetail(true);
      setDetailHeight('0px');
      setDetailRevealed(false);
      let t1 = 0;
      const raf = requestAnimationFrame(() => {
        setDetailHeight(`${EXPANDED_HEIGHT_PX}px`);
        setDetailRevealed(true);
        t1 = window.setTimeout(() => {
          setDetailHeight(undefined);
        }, 190);
      });
      return () => {
        cancelAnimationFrame(raf);
        if (t1) window.clearTimeout(t1);
      };
    } else {
      if (!renderDetail) return;
      setDetailHeight(`${EXPANDED_HEIGHT_PX}px`);
      let t2 = 0;
      const raf = requestAnimationFrame(() => {
        setDetailHeight('0px');
        setDetailRevealed(false);
        t2 = window.setTimeout(() => {
          setRenderDetail(false);
          setDetailHeight(undefined);
        }, 170);
      });
      return () => {
        cancelAnimationFrame(raf);
        if (t2) window.clearTimeout(t2);
      };
    }
  }, [expanded]);

  const effectiveSpec = isLiteFx ? { ...spec, showMotes: false } : spec;

  return (
    <div
      data-testid="profile-hero-card"
      data-duelist-tier={tier}
      className="relative w-full max-w-[366px] mx-auto shrink-0"
    >
      {/* Tactile Cardstock Body (~340x195 collapsed, rounded 14px) */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={`Duelist ID Pass for ${player.username}, ${effectiveSpec.plateLabel}. Tap to ${expanded ? 'collapse' : 'expand'} details.`}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className="relative overflow-hidden w-full rounded-[14px] cursor-pointer select-none outline-none focus-visible:ring-1 focus-visible:ring-[#f5c451]/75"
        style={{
          background: effectiveSpec.cardBg,
          border: `1px solid ${effectiveSpec.outerBorder}`,
          borderTopColor: effectiveSpec.topHighlight,
          borderBottomColor: effectiveSpec.bottomShadowEdge,
          boxShadow: effectiveSpec.innerBevelShadow,
          transform: expanded ? 'translateY(-2px)' : 'translateY(0)',
          transition: expanded ? 'transform 180ms ease-out' : 'transform 160ms ease-in',
        }}
      >
        {/* Static Tier Material, Veins, Gems, Foil Sheen & Max 3 Motes */}
        <TierOrnamentalShell spec={effectiveSpec} />

        {/* Dynamic Inner Rim Highlight Layer (opacity-only transition 0.45 -> 0.85) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[1px] rounded-[13px] border"
          style={{
            borderColor: effectiveSpec.innerRimColor,
            opacity: expanded ? 0.85 : 0.45,
            transition: expanded ? 'opacity 180ms ease-out' : 'opacity 160ms ease-in',
          }}
        />

        {/* Collapsed Core Pass (~194px height, uniform across all 6 tiers) */}
        <div className="relative z-10 px-3.5 pt-2.5 pb-2.5 flex flex-col justify-between gap-2 min-h-[192px]">
          {/* TOP STRIP: "DUELIST ID PASS" left | Tier Plate + Crest + Chevron right */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="duelist-engraved text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-[#f5e7c9]/85 whitespace-nowrap">
                DUELIST ID PASS
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className="duelist-engraved rounded-[6px] px-2 py-[2.5px] border text-[8.5px] font-black uppercase tracking-[0.1em] whitespace-nowrap leading-none"
                style={{
                  background: effectiveSpec.plateBg,
                  borderColor: effectiveSpec.plateBorder,
                  color: effectiveSpec.plateTextColor,
                }}
              >
                {effectiveSpec.plateLabel}
              </span>
              <SculptedRankCrestSvg rank={player.rank} className="w-[24px] h-[27px] shrink-0" />
              <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="w-3.5 h-3.5 text-[#f3d28b]/80 shrink-0"
                style={{
                  transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: expanded ? 'transform 180ms ease-out' : 'transform 160ms ease-in',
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

          {/* MIDDLE ROW: Left (Avatar + Name + Rank + Ladder + SBT) | Right (Ace Card 64x88 Thumb) */}
          <div className="flex items-center justify-between gap-2.5 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {/* Avatar with Liquid Gold Ring */}
              <div
                data-testid="profile-avatar-frame"
                className="relative shrink-0 w-[48px] h-[48px] rounded-full p-[2px]"
                style={{ background: effectiveSpec.avatarRingBg }}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-[#101015] flex items-center justify-center border border-black/75">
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
                      className="w-10 h-10"
                    />
                  </div>
                </div>
              </div>

              {/* Name, Rank Title + Ladder, On-chain SBT Status Pill */}
              <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                <h2
                  title={player.username}
                  className="duelist-engraved text-[16px] font-extrabold tracking-tight text-white leading-tight truncate"
                >
                  {player.username}
                </h2>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold leading-tight truncate">
                  <span className="text-[#f3d28b] truncate">{rankInfo.title}</span>
                  <span aria-hidden="true" className="text-white/35">·</span>
                  <span className="text-white/80 font-bold tabular-nums shrink-0">
                    Ladder {player.ladderRank}
                  </span>
                </div>
                <div className="pt-0.5 flex items-center gap-1.5">
                  <span
                    className={`rounded-full px-1.5 py-[1.5px] border text-[7.5px] font-extrabold tracking-[0.08em] uppercase leading-none ${
                      hasSbt
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                        : 'bg-white/[0.05] border-white/15 text-white/60'
                    }`}
                  >
                    {sbtLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: 64x88 Ace Card Mini-Thumb Window */}
            <div className="shrink-0 w-[64px] h-[88px] rounded-[8px] overflow-hidden relative bg-[#0c0c11] border border-white/20 flex flex-col items-center justify-between p-[2px]">
              {bestCard ? (
                <CardVectorIllustration
                  name={bestCard.artSourceName ?? bestCard.name}
                  special={bestCard.special}
                  rarity={bestCard.rarity}
                  livingCardArt={Boolean(player.livingCardArt)}
                  className="w-full h-full rounded-[6px]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#14141b] rounded-[6px]">
                  <SpecialIcon special="Double Attack" className="w-6 h-6 opacity-50" />
                </div>
              )}
              <span className="pointer-events-none absolute bottom-[2px] inset-x-[2px] rounded-[4px] bg-black/80 py-[1.5px] text-center text-[6.5px] font-black tracking-[0.1em] text-[#f3d28b] uppercase leading-none">
                ACE CARD
              </span>
            </div>
          </div>

          {/* BOTTOM RP PROGRESS TRACK (6px liquid gold RP bar) */}
          <div
            className="flex flex-col gap-1"
            aria-label={`Rank Points ${player.rp} toward ${nextThreshold ? nextThreshold.nextTitle : 'Pantheon'}`}
          >
            <div
              data-testid="profile-rank-progress-copy"
              className="flex items-baseline justify-between gap-2 text-[10px] leading-none"
            >
              <span className="font-semibold text-white/70 truncate">
                {nextThreshold ? `Next · ${nextThreshold.nextTitle}` : 'Pantheon Eternal'}
              </span>
              <span className="font-bold tabular-nums shrink-0 text-white">
                {nextThreshold ? (
                  <>
                    <span className="text-[#f3d28b]">{player.rp.toLocaleString()}</span>
                    <span className="text-white/45"> / {nextThreshold.nextFloor.toLocaleString()} RP</span>
                  </>
                ) : (
                  <span className="text-[#f3d28b]">{player.rp.toLocaleString()} RP</span>
                )}
              </span>
            </div>

            <div className="relative h-[6px] w-full rounded-full bg-black/80 border border-white/12 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${rpPct}%`,
                  background: effectiveSpec.rpBarBg,
                }}
              />
            </div>
          </div>

          {/* FOOTER STRIP: Engraved Stats Pills */}
          <div className="pt-1 border-t border-white/[0.08] flex items-center justify-between gap-1 text-[8px] font-extrabold tracking-[0.04em] tabular-nums uppercase">
            <span className="duelist-engraved rounded-[5px] px-1.5 py-[2px] bg-black/45 border border-white/10 text-white/85 whitespace-nowrap">
              {totalGames} BATTLES
            </span>
            <span className="duelist-engraved rounded-[5px] px-1.5 py-[2px] bg-black/45 border border-white/10 text-white/85 whitespace-nowrap">
              {player.wins} WINS
            </span>
            <span className="duelist-engraved rounded-[5px] px-1.5 py-[2px] bg-black/45 border border-emerald-400/25 text-emerald-300 whitespace-nowrap">
              {winRatePct}% WR
            </span>
            <span className="duelist-engraved rounded-[5px] px-1.5 py-[2px] bg-black/45 border border-[#f5c451]/25 text-[#f3d28b] whitespace-nowrap">
              x{player.streak} STREAK
            </span>
          </div>
        </div>

        {/* EXPANDABLE +210px DETAIL DRAWER */}
        {renderDetail && (
          <div
            data-testid="profile-id-expanded-detail"
            style={{
              height: detailHeight,
              overflow: 'hidden',
              transition: expanded
                ? 'height 180ms ease-out'
                : 'height 160ms ease-in',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-3.5 pb-3 pt-2 border-t border-white/12 flex flex-col justify-between gap-2 h-[210px]"
              style={{
                opacity: detailRevealed ? 1 : 0,
                transform: detailRevealed ? 'translateY(0)' : 'translateY(-6px)',
                transition: expanded
                  ? 'opacity 180ms ease-out, transform 180ms ease-out'
                  : 'opacity 160ms ease-in, transform 160ms ease-in',
              }}
            >
              {/* Full 4-column Stats Grid */}
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: 'Battles', val: totalGames.toLocaleString(), cls: 'text-white' },
                  { label: 'Wins', val: player.wins.toLocaleString(), cls: 'text-white' },
                  { label: 'Win Rate', val: `${winRatePct}%`, cls: 'text-emerald-300' },
                  { label: 'Streak', val: `x${player.streak}`, cls: 'text-[#f3d28b]' },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-[9px] py-1.5 px-1 bg-black/50 border border-white/10 text-center flex flex-col gap-0.5"
                  >
                    <span className={`text-[13px] font-extrabold tabular-nums leading-none ${s.cls}`}>
                      {s.val}
                    </span>
                    <span className="text-[8.5px] font-semibold uppercase tracking-wider text-white/50 leading-none">
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Rank Requirement + Season / Serial */}
              <div className="rounded-[10px] px-2.5 py-2 bg-black/45 border border-white/10 flex flex-col gap-1 text-[10.5px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#f3d28b]">
                    {rankInfo.title} · {effectiveSpec.tierSubtitle}
                  </span>
                  <span className="text-white/65 font-semibold tabular-nums">
                    {nextThreshold
                      ? `${Math.max(0, nextThreshold.nextFloor - player.rp).toLocaleString()} RP to ${nextThreshold.nextTitle}`
                      : 'Max Tier Reached'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-white/65 tabular-nums">
                  <span>
                    Season {player.seasonNumber} · Day {player.seasonDay}/{player.seasonTotalDays} · {player.ladderRank}
                  </span>
                  <span className={hasSbt ? 'text-emerald-300 font-bold' : 'text-white/50 font-semibold'}>
                    {hasSbt ? 'Wallet Bound · SBT' : 'Wallet Unbound'}
                  </span>
                </div>
              </div>

              {/* Equipped Ace Card Mini-Line + Quick Actions */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1 rounded-[10px] px-2.5 py-1.5 bg-black/45 border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-white/45 leading-none">
                      Equipped Ace
                    </p>
                    <p className="text-[11.5px] font-bold text-white truncate mt-0.5 leading-tight">
                      {bestCard ? bestCard.name : 'No Ace Card'}
                    </p>
                  </div>
                  {bestCard && (
                    <span className="text-[10px] font-bold tabular-nums text-[#f3d28b] shrink-0">
                      {bestCard.atk}/{bestCard.def}/{getCardMaxHp(bestCard)}
                    </span>
                  )}
                </div>

                {bestCard && onInspectAceCard && (
                  <button
                    type="button"
                    onClick={onInspectAceCard}
                    className="shrink-0 h-9 px-3 rounded-[10px] bg-white/[0.08] border border-white/18 text-[10.5px] font-bold text-white cursor-pointer"
                  >
                    Inspect
                  </button>
                )}
                {onOpenLadder && (
                  <button
                    type="button"
                    onClick={onOpenLadder}
                    className="shrink-0 h-9 px-3 rounded-[10px] bg-[#f5c451]/15 border border-[#f5c451]/40 text-[10.5px] font-bold text-[#f3d28b] cursor-pointer"
                  >
                    Ladder
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Separate Grounded Cast Shadow Ellipse Below Card (NEVER animated box-shadow/filter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none w-[86%] h-[8px] mx-auto -mt-[2px]"
        style={{
          background: `radial-gradient(ellipse at center, rgba(0,0,0,${effectiveSpec.groundShadowOpacity}) 0%, rgba(0,0,0,0.22) 55%, transparent 76%)`,
        }}
      />
    </div>
  );
};
