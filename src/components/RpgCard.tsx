import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ELEMENT_META,
  formatCardSerial,
  getCardDisplayHp,
  getCardEffectText,
  getCardElement,
  getCardRole,
  type CardElement,
  type CardRarity,
  type CardRole,
  type CardSpecial,
  type CardStarTier,
} from '../gameState';
import {
  CardArchetypeArt,
  CardRarityGem,
  CardTearApartDestroyFx,
  CardTearDamageSvg,
} from '../icons';
import {
  resolveRasterCardArtUrl,
  useCardWebpArtwork,
} from '../utils/cardArtWebp';

const DieStampedBadge: React.FC<{
  label: string;
  value: number | string;
  tone: 'atk' | 'def' | 'hp' | 'hp-low';
  sizeClass: string;
  numClass: string;
  lblClass: string;
}> = ({ label, value, tone, sizeClass, numClass, lblClass }) => {
  const rimGradient =
    tone === 'hp-low'
      ? 'linear-gradient(145deg, #FCA5A5 0%, #D4AF37 50%, #7F1D1D 100%)'
      : 'linear-gradient(145deg, rgba(245, 233, 208, 0.85) 0%, #D4AF37 48%, #5B4514 100%)';

  const coreBg =
    tone === 'atk'
      ? 'radial-gradient(circle at 32% 28%, rgba(200, 75, 49, 0.42) 0%, rgba(16, 11, 24, 0.94) 72%, rgba(7, 5, 11, 0.98) 100%)'
      : tone === 'def'
        ? 'radial-gradient(circle at 32% 28%, rgba(74, 111, 165, 0.42) 0%, rgba(16, 11, 24, 0.94) 72%, rgba(7, 5, 11, 0.98) 100%)'
        : tone === 'hp-low'
          ? 'radial-gradient(circle at 32% 28%, rgba(200, 75, 49, 0.50) 0%, rgba(24, 9, 14, 0.95) 72%, rgba(7, 5, 11, 0.98) 100%)'
          : 'radial-gradient(circle at 32% 28%, rgba(46, 139, 87, 0.42) 0%, rgba(12, 16, 20, 0.94) 72%, rgba(7, 5, 11, 0.98) 100%)';

  const numColor = tone === 'hp-low' ? '#FECACA' : '#F5E9D0';
  const lblColor =
    tone === 'atk'
      ? '#F2A391'
      : tone === 'def'
        ? '#A5C2EB'
        : tone === 'hp-low'
          ? '#FCA5A5'
          : '#8CD9AC';

  return (
    <div
      className={`relative aspect-square rounded-full p-[1px] shrink-0 flex items-center justify-center ${sizeClass}`}
      style={{
        background: rimGradient,
        boxShadow:
          'inset 0 1px 0 rgba(255, 230, 160, 0.25), var(--shadow-x, 0px) calc(3px + var(--shadow-y, 2px)) 8px rgba(0, 0, 0, 0.85)',
      }}
    >
      <div
        className="w-full h-full rounded-full flex flex-col items-center justify-center leading-none tabular-nums"
        style={{ background: coreBg }}
      >
        <span
          className={`font-black leading-none tabular-nums ${numClass}`}
          style={{ color: numColor }}
        >
          {value}
        </span>
        <span
          className={`font-bold uppercase tracking-[0.06em] leading-none mt-[0.5px] ${lblClass}`}
          style={{ color: lblColor }}
        >
          {label}
        </span>
      </div>
    </div>
  );
};

const DarkGlassStatShield: React.FC<{
  label: 'ATK' | 'HP' | 'ARM';
  value: number | string;
  tone: 'atk' | 'hp' | 'hp-low' | 'arm';
  isSlot: boolean;
  isHand6: boolean;
}> = ({ label, value, tone, isSlot, isHand6 }) => {
  const shieldUid = useId().replace(/:/g, '');
  const glowTint =
    tone === 'atk'
      ? 'rgba(200, 75, 49, 0.34)'
      : tone === 'arm'
        ? 'rgba(74, 111, 165, 0.34)'
        : tone === 'hp-low'
          ? 'rgba(225, 29, 72, 0.42)'
          : 'rgba(46, 139, 87, 0.34)';

  const goldStroke = tone === 'hp-low' ? 'rgba(251, 113, 133, 0.82)' : 'rgba(212, 175, 55, 0.72)';
  const numColor = tone === 'hp-low' ? '#FECACA' : '#F5E9D0';
  const lblColor =
    tone === 'atk'
      ? '#F2A391'
      : tone === 'arm'
        ? '#A5C2EB'
        : tone === 'hp-low'
          ? '#FDA4AF'
          : '#8CD9AC';

  return (
    <div className="relative flex flex-col items-center justify-center py-[2.5px] px-0.5 leading-none select-none">
      {/* Dark-glass heraldic shield SVG frame with thin gold border */}
      <svg
        viewBox="0 0 42 36"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]"
      >
        <defs>
          <radialGradient id={`shield-bg-${shieldUid}`} cx="50%" cy="28%" r="72%">
            <stop offset="0%" stopColor={glowTint} />
            <stop offset="68%" stopColor="rgba(13, 9, 22, 0.88)" />
            <stop offset="100%" stopColor="rgba(7, 5, 11, 0.96)" />
          </radialGradient>
        </defs>
        <path
          d="M 3,2.5 L 39,2.5 L 40.5,7.5 L 39,23.5 C 37.5,29.5 29.5,33.2 21,35 C 12.5,33.2 4.5,29.5 3,23.5 L 1.5,7.5 Z"
          fill={`url(#shield-bg-${shieldUid})`}
          stroke={goldStroke}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M 4.5,4 L 37.5,4"
          stroke="rgba(255, 230, 160, 0.28)"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </svg>

      <span
        className={`relative z-10 font-black tabular-nums leading-none whitespace-nowrap ${
          isSlot ? 'text-[9.5px]' : isHand6 ? 'text-[8px]' : 'text-[10.8px]'
        }`}
        style={{
          color: numColor,
          textShadow: '0 1px 2px rgba(0, 0, 0, 0.95)',
        }}
      >
        {value}
      </span>
      <span
        className={`relative z-10 font-extrabold uppercase tracking-[0.08em] leading-none mt-[1px] whitespace-nowrap ${
          isSlot || isHand6 ? 'text-[4.4px]' : 'text-[5px]'
        }`}
        style={{ color: lblColor }}
      >
        {label}
      </span>
    </div>
  );
};

export interface RpgCardProps {
  cardId?: string;
  name: string;
  rarity: CardRarity;
  atk: number;
  def: number;
  hp?: number;
  maxHp?: number;
  special: CardSpecial;
  element?: CardElement;
  penaltyTag?: string;
  mythicPenalty?: string;
  upgradeLevel?: number;
  starTier?: CardStarTier | number;
  artSourceName?: string;
  artMotifKey?: string;
  artUrl?: string;
  lazyLoad?: boolean;
  disableTilt?: boolean;
  size?: 'slot' | 'hand6' | 'hand' | 'projection' | 'clash' | 'pack' | 'carousel' | 'hero';
  selected?: boolean;
  drained?: boolean;
  suppressHalo?: boolean;
  livingState?: 'idle' | 'attack' | 'hit' | 'cast' | null;
  livingCardArt?: boolean;
  showLivingBadge?: boolean;
  animationsPaused?: boolean;
  serialNumber?: number;
  existingCount?: number;
  maxSupply?: number | null;
  effectSummary?: string;
  compact?: boolean;
  outerGlowColor?: string;
  clashFacingRim?: 'top' | 'bottom' | null;
  className?: string;
}

const CardStarOrnaments: React.FC<{
  starTier: number;
  isShadow: boolean;
  compact: boolean;
  tiny: boolean;
  allowAnimate: boolean;
}> = ({ starTier, isShadow, compact, tiny, allowAnimate }) => {
  if (starTier <= 0) return null;
  const count = Math.min(5, Math.max(1, Math.round(starTier)));
  const starPx = tiny ? 'w-[6.5px] h-[6.5px]' : compact ? 'w-[8px] h-[8px]' : 'w-[10.5px] h-[10.5px]';
  const topCol = isShadow ? '#FFFFFF' : count >= 5 ? '#FFFBEB' : '#FEF08A';
  const midCol = isShadow ? '#D4D4D8' : count >= 5 ? '#F472B6' : count >= 4 ? '#FACC15' : '#F59E0B';
  const botCol = isShadow ? '#52525B' : count >= 5 ? '#7C3AED' : '#B45309';

  return (
    <div
      data-testid="card-star-ornaments"
      aria-label={`${count} Star Card`}
      className={`inline-flex items-center ${
        tiny ? 'gap-[0.5px]' : compact ? 'gap-[1px]' : 'gap-[1.5px]'
      }`}
    >
      {Array.from({ length: count }, (_, idx) => {
        const shouldGlint = allowAnimate && count >= 4 && (idx === 0 || idx === count - 1);
        return (
          <svg
            key={idx}
            viewBox="0 0 16 16"
            fill="none"
            className={`${starPx} ${shouldGlint ? 'animate-star-glint' : ''}`}
            style={shouldGlint ? { animationDelay: `${idx * 0.65}s` } : undefined}
            aria-hidden="true"
          >
            {/* Custom Drawn Faceted 4/5-Point Star Bevel */}
            <polygon
              points="8,0.8 10.1,5.3 15,6 11.4,9.4 12.3,14.4 8,12 3.7,14.4 4.6,9.4 1,6 5.9,5.3"
              fill={midCol}
              stroke="#09060E"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <polygon points="8,1.3 10,5.4 8,8 5.9,5.4" fill={topCol} />
            <polygon points="8,8 12.1,14 8,11.8 3.9,14" fill={botCol} fillOpacity="0.85" />
          </svg>
        );
      })}
    </div>
  );
};

function formatOnchainSerial(name: string, cardId?: string): string {
  const source = cardId && cardId.trim().length > 0 ? cardId : name;
  let hash = 2166136261;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = ((hash >>> 0) % 899) + 101;
  return `ASC-#${String(num).padStart(3, '0')}`;
}

export const RARITY_THEME: Record<
  CardRarity,
  {
    metalTop: string;
    metalMid: string;
    metalBot: string;
    rimTop: string;
    rimBottom: string;
    accentHex: string;
    plateBg: string;
    textAccent: string;
    haloBg: string;
  }
> = {
  COMMON: {
    metalTop: '#FFF6E9',
    metalMid: '#B8A9C9',
    metalBot: '#463854',
    rimTop: 'rgba(255, 246, 233, 0.54)',
    rimBottom: 'rgba(20, 17, 23, 0.9)',
    accentHex: '#B8A9C9',
    plateBg: 'linear-gradient(180deg, rgba(43,33,55,0.92) 0%, rgba(22,17,29,0.98) 100%)',
    textAccent: 'text-[#FFF6E9]',
    haloBg: 'linear-gradient(180deg, #FFF6E9 0%, #B8A9C9 55%, #463854 100%)',
  },
  RARE: {
    metalTop: '#ECFEFF',
    metalMid: '#6BCBEF',
    metalBot: '#1D4ED8',
    rimTop: 'rgba(107, 203, 239, 0.78)',
    rimBottom: 'rgba(15, 37, 94, 0.92)',
    accentHex: '#6BCBEF',
    plateBg: 'linear-gradient(180deg, rgba(20,56,112,0.94) 0%, rgba(12,28,62,0.98) 100%)',
    textAccent: 'text-[#ECFEFF]',
    haloBg: 'linear-gradient(180deg, #ECFEFF 0%, #6BCBEF 55%, #1D4ED8 100%)',
  },
  MYTHIC: {
    metalTop: '#F5E8FF',
    metalMid: '#C084FC',
    metalBot: '#5B21B6',
    rimTop: 'rgba(245, 232, 255, 0.92)',
    rimBottom: '#3B1564',
    accentHex: '#3DDC97',
    plateBg: 'linear-gradient(180deg, rgba(78,34,116,0.94) 0%, rgba(36,15,58,0.98) 100%)',
    textAccent: 'text-[#3DDC97]',
    haloBg: 'linear-gradient(180deg, #F5E8FF 0%, #A855F7 55%, #3DDC97 100%)',
  },
  EPIC: {
    metalTop: '#F5E8FF',
    metalMid: '#C084FC',
    metalBot: '#5B21B6',
    rimTop: 'rgba(245, 232, 255, 0.88)',
    rimBottom: '#3B1564',
    accentHex: '#3DDC97',
    plateBg: 'linear-gradient(180deg, rgba(78,34,116,0.94) 0%, rgba(36,15,58,0.98) 100%)',
    textAccent: 'text-[#F5E8FF]',
    haloBg: 'linear-gradient(180deg, #F5E8FF 0%, #A855F7 55%, #3B1564 100%)',
  },
  LEGENDARY: {
    metalTop: '#FFF6E9',
    metalMid: '#F5B94A',
    metalBot: '#C76D28',
    rimTop: 'rgba(255, 246, 233, 0.96)',
    rimBottom: '#7C3C14',
    accentHex: '#FFD479',
    plateBg: 'linear-gradient(180deg, rgba(112,56,22,0.94) 0%, rgba(48,22,9,0.98) 100%)',
    textAccent: 'text-[#24160A]',
    haloBg: 'linear-gradient(180deg, #FFF6E9 0%, #F5B94A 55%, #C76D28 100%)',
  },
  SHADOW: {
    metalTop: '#FFF6E9',
    metalMid: '#4B4154',
    metalBot: '#141117',
    rimTop: 'rgba(255, 246, 233, 0.72)',
    rimBottom: '#141117',
    accentHex: '#F26B7A',
    plateBg: 'linear-gradient(180deg, rgba(35,28,42,0.96) 0%, rgba(20,17,23,0.99) 100%)',
    textAccent: 'text-[#FFF6E9]',
    haloBg: 'linear-gradient(180deg, #FFF6E9 0%, #F26B7A 52%, #141117 100%)',
  },
};

export const ROLE_BODY_THEME: Record<
  CardRole,
  {
    gradient: string;
    panelBg: string;
    headerBg: string;
    badgeBg: string;
    badgeText: string;
    borderTop: string;
    borderBot: string;
    haloGradient: string;
    subtitle: string;
  }
> = {
  STRIKE: {
    gradient: 'linear-gradient(155deg, #F5846F 0%, #E05355 52%, #9E3436 100%)',
    panelBg: 'linear-gradient(180deg, rgba(112, 34, 34, 0.94) 0%, rgba(44, 14, 18, 0.98) 100%)',
    headerBg: 'linear-gradient(180deg, rgba(74, 18, 22, 0.56) 0%, rgba(126, 36, 38, 0.34) 100%)',
    badgeBg: '#FFF6E9',
    badgeText: '#8E292E',
    borderTop: 'rgba(255, 246, 233, 0.82)',
    borderBot: '#571A1D',
    haloGradient: 'linear-gradient(180deg, #FFD479 0%, #F26B7A 55%, #9E3436 100%)',
    subtitle: 'WARRIOR',
  },
  GUARD: {
    gradient: 'linear-gradient(155deg, #6BCBEF 0%, #3B82F6 54%, #1E40AF 100%)',
    panelBg: 'linear-gradient(180deg, rgba(20, 48, 104, 0.95) 0%, rgba(10, 22, 56, 0.98) 100%)',
    headerBg: 'linear-gradient(180deg, rgba(12, 32, 76, 0.62) 0%, rgba(30, 64, 175, 0.36) 100%)',
    badgeBg: '#ECFEFF',
    badgeText: '#1E40AF',
    borderTop: 'rgba(255, 246, 233, 0.85)',
    borderBot: '#132864',
    haloGradient: 'linear-gradient(180deg, #ECFEFF 0%, #6BCBEF 55%, #1E40AF 100%)',
    subtitle: 'WARDEN',
  },
  CHANNEL: {
    gradient: 'linear-gradient(155deg, #B56BF2 0%, #7C3AED 58%, #4C1D95 100%)',
    panelBg: 'linear-gradient(180deg, rgba(64, 24, 102, 0.95) 0%, rgba(28, 11, 52, 0.98) 100%)',
    headerBg: 'linear-gradient(180deg, rgba(40, 14, 68, 0.62) 0%, rgba(92, 34, 148, 0.38) 100%)',
    badgeBg: '#F5E8FF',
    badgeText: '#4C1D95',
    borderTop: 'rgba(255, 246, 233, 0.85)',
    borderBot: '#2E1059',
    haloGradient: 'linear-gradient(180deg, #F5E8FF 0%, #A855F7 55%, #3DDC97 100%)',
    subtitle: 'MAGE',
  },
};

function deterministicCardHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function getMicroSpecialTag(special: CardSpecial): string {
  switch (special) {
    case 'Double Attack':
      return '2x ATK';
    case 'Pierce':
      return 'PIERCE';
    case 'Shield':
      return 'SHIELD';
    case 'Drain':
      return 'DRAIN';
    case 'Heal':
      return 'HEAL';
    case 'Steal':
      return 'STEAL';
  }
}

export const RpgCard: React.FC<RpgCardProps> = ({
  cardId,
  name,
  rarity,
  atk,
  def,
  hp,
  maxHp,
  special,
  element,
  penaltyTag,
  mythicPenalty,
  upgradeLevel = 0,
  starTier = 0,
  artSourceName,
  artMotifKey,
  artUrl,
  lazyLoad = false,
  disableTilt = false,
  size = 'hero',
  selected = false,
  drained = false,
  suppressHalo = false,
  livingState = null,
  livingCardArt = false,
  showLivingBadge = false,
  animationsPaused = false,
  serialNumber,
  existingCount,
  maxSupply,
  effectSummary,
  compact = false,
  outerGlowColor,
  clashFacingRim = null,
  className = '',
}) => {
  const isCommon = rarity === 'COMMON';
  const isRare = rarity === 'RARE';
  const isMythic = rarity === 'MYTHIC' || rarity === 'EPIC';
  const isShadow = rarity === 'SHADOW';
  const isLegendary = rarity === 'LEGENDARY';
  const effectivePenaltyTag = penaltyTag ?? (isShadow ? 'FROZEN -20%' : undefined);

  const role = getCardRole(special);
  const resolvedElement = getCardElement({
    id: cardId ?? name,
    name,
    special,
    element,
  });
  const elementMeta = resolvedElement ? ELEMENT_META[resolvedElement] : null;
  const roleStyle = ROLE_BODY_THEME[role];
  const microTag = getMicroSpecialTag(special);
  const effectText = effectSummary?.trim() ? effectSummary : getCardEffectText(special, rarity, mythicPenalty);
  const rawDisplayHp = getCardDisplayHp({ atk, def, hp });
  const effectiveMaxHp =
    typeof maxHp === 'number' && Number.isFinite(maxHp) && maxHp > 0
      ? Math.round(maxHp)
      : rawDisplayHp;
  const displayHp = Math.max(0, Math.min(effectiveMaxHp, Math.round(rawDisplayHp)));
  const hpPct = Math.max(0, Math.min(1, displayHp / Math.max(1, effectiveMaxHp)));
  const hpPctInt = Math.round(hpPct * 100);
  const tearTier: 'nick' | 'frayed' | 'critical' | null =
    !drained && displayHp > 0 && hpPctInt <= 75
      ? hpPctInt <= 25
        ? 'critical'
        : hpPctInt <= 50
          ? 'frayed'
          : 'nick'
      : null;
  const showTears = tearTier !== null;
  const isLowHp = !drained && displayHp > 0 && hpPctInt <= 30;
  const isWounded = (!drained && displayHp > 0 && hpPctInt <= 50) || (displayHp > 0 && displayHp <= 3);
  const isShattered = drained || displayHp <= 0;
  const shortName = name.split(',')[0] ?? name;
  const clampedUpgrade = Math.max(0, Math.min(5, upgradeLevel));
  const serialCode =
    typeof serialNumber === 'number' && Number.isFinite(serialNumber) && serialNumber > 0
      ? formatCardSerial(serialNumber)
      : formatOnchainSerial(artSourceName ?? name, cardId);
  const hasSupplyMeta = typeof existingCount === 'number' && Number.isFinite(existingCount);
  const supplyLabel = hasSupplyMeta
    ? `${Math.max(0, Math.floor(existingCount))} / ${
        typeof maxSupply === 'number' && Number.isFinite(maxSupply) && maxSupply > 0
          ? Math.floor(maxSupply)
          : '∞'
      }`
    : null;

  const prevHpRef = useRef(displayHp);
  const [dropBurst, setDropBurst] = useState<{ delta: number; key: number; tipPct: number } | null>(null);
  const prevSupplyRef = useRef(existingCount);
  const [supplyTickKey, setSupplyTickKey] = useState<number | null>(null);

  useEffect(() => {
    const prevHp = prevHpRef.current;
    if (displayHp < prevHp) {
      const delta = prevHp - displayHp;
      const tipPct = Math.min(96, Math.max(6, Math.round((displayHp / Math.max(1, effectiveMaxHp)) * 100)));
      setDropBurst({ delta, key: Date.now() + delta, tipPct });
      const timer = window.setTimeout(() => setDropBurst(null), 650);
      prevHpRef.current = displayHp;
      return () => window.clearTimeout(timer);
    }
    prevHpRef.current = displayHp;
    return undefined;
  }, [displayHp, effectiveMaxHp]);

  useEffect(() => {
    const prev = prevSupplyRef.current;
    if (
      typeof prev === 'number' &&
      typeof existingCount === 'number' &&
      existingCount < prev
    ) {
      setSupplyTickKey(Date.now());
      const timer = window.setTimeout(() => setSupplyTickKey(null), 660);
      prevSupplyRef.current = existingCount;
      return () => window.clearTimeout(timer);
    }
    prevSupplyRef.current = existingCount;
    return undefined;
  }, [existingCount]);

  const isSlot = size === 'slot';
  const isHand6 = size === 'hand6';
  const isHand = size === 'hand';
  const isAnyHand = isHand || isHand6;
  const isProjection = size === 'projection';
  const isClash = size === 'clash';
  const isPack = size === 'pack';
  const isCarousel = size === 'carousel';
  const isHero = size === 'hero';
  const isLarge = isHero || isCarousel;
  const isCompact = isAnyHand || isProjection || isSlot;

  const outerSizeClass = isSlot
    ? 'w-[96px] h-[134px]'
    : isHand6
      ? 'w-[78px] h-[109px]'
      : isHand
        ? 'w-[114px] h-[159px]'
        : isProjection
          ? 'w-[96px] h-[134px]'
          : isClash
            ? 'w-[116px] h-[162px]'
            : isPack
              ? 'w-[152px] h-[212px]'
              : isCarousel
                ? 'w-[196px] h-[274px]'
                : 'w-[224px] h-[313px]';

  const selectedStateClass = isHand6
    ? selected
      ? 'z-30'
      : 'opacity-98 hover:opacity-100'
    : isHand
      ? selected
        ? 'z-30'
        : 'opacity-98 hover:opacity-100'
      : isCarousel
        ? selected
          ? '-translate-y-[6px]'
          : 'hover:-translate-y-[3px]'
        : '';

  const showHalo =
    !suppressHalo && ((isAnyHand && selected) || ((isLarge || isPack) && (isLegendary || isMythic)));

  const hash = deterministicCardHash(cardId ?? name);
  const staggerDelaySec = ((hash % 40) / 10).toFixed(1); // 0.0–3.9s
  const lowerName = name.toLowerCase();
  const isToxicCursed =
    special === 'Drain' ||
    lowerName.includes('toxic') ||
    lowerName.includes('cursed') ||
    lowerName.includes('venom') ||
    lowerName.includes('jelly') ||
    lowerName.includes('goblin') ||
    lowerName.includes('slime');
  const isCelestialDivine =
    special === 'Heal' ||
    lowerName.includes('celestial') ||
    lowerName.includes('divine') ||
    lowerName.includes('angel') ||
    lowerName.includes('donut') ||
    lowerName.includes('teapot');

  const isShadowOrMonster =
    isShadow ||
    isToxicCursed ||
    lowerName.includes('demon') ||
    lowerName.includes('ghost') ||
    lowerName.includes('mimic') ||
    lowerName.includes('reaper') ||
    lowerName.includes('mummy') ||
    lowerName.includes('imp');

  // Full-Bleed Modern Foil Card palette (Pokémon ex inspired)
  const isHoloFocal = selected || isLegendary || isMythic || isRare || isShadow;

  // Full-bleed dark-fantasy Obsidian Reliquary canvas tinted subtly by rarity / role
  const fullBleedCanvasBg = isShadow
    ? 'radial-gradient(ellipse 88% 58% at 50% 38%, rgba(168, 42, 74, 0.24) 0%, rgba(46, 12, 26, 0.16) 48%, transparent 74%), linear-gradient(170deg, #170912 0%, #0D0712 56%, #07050B 100%)'
    : isLegendary
      ? 'radial-gradient(ellipse 88% 58% at 50% 38%, rgba(212, 175, 55, 0.20) 0%, rgba(102, 74, 24, 0.14) 48%, transparent 74%), linear-gradient(170deg, #1A130B 0%, #100B14 56%, #07050B 100%)'
      : isMythic
        ? 'radial-gradient(ellipse 88% 58% at 50% 38%, rgba(139, 92, 246, 0.22) 0%, rgba(62, 32, 114, 0.16) 48%, transparent 74%), linear-gradient(170deg, #180E29 0%, #0E0919 56%, #07050B 100%)'
        : isRare || role === 'GUARD'
          ? 'radial-gradient(ellipse 88% 58% at 50% 38%, rgba(74, 111, 165, 0.22) 0%, rgba(26, 44, 78, 0.16) 48%, transparent 74%), linear-gradient(170deg, #0D1424 0%, #0A0D18 56%, #07050B 100%)'
          : role === 'STRIKE'
            ? 'radial-gradient(ellipse 88% 58% at 50% 38%, rgba(200, 75, 49, 0.20) 0%, rgba(84, 26, 22, 0.14) 48%, transparent 74%), linear-gradient(170deg, #1B0D10 0%, #100912 56%, #07050B 100%)'
            : isToxicCursed
              ? 'radial-gradient(ellipse 88% 58% at 50% 38%, rgba(46, 139, 87, 0.20) 0%, rgba(16, 56, 38, 0.14) 48%, transparent 74%), linear-gradient(170deg, #0B1A14 0%, #090E12 56%, #07050B 100%)'
              : 'radial-gradient(ellipse 88% 58% at 50% 38%, rgba(154, 143, 174, 0.16) 0%, rgba(48, 38, 68, 0.14) 48%, transparent 74%), linear-gradient(170deg, #151021 0%, #0D0916 56%, #07050B 100%)';

  const roundedClass = 'rounded-[12px]';
  const innerRoundedClass = 'rounded-[10px]';

  // Subtle Obsidian Reliquary rim halo only on selected or focal high-rarity cards
  const haloGradient = isShadow
    ? 'linear-gradient(135deg, rgba(245, 233, 208, 0.72) 0%, #C84B31 48%, #2B121D 100%)'
    : isMythic
      ? 'linear-gradient(135deg, #F5E9D0 0%, #8B5CF6 50%, #D4AF37 100%)'
      : 'linear-gradient(135deg, #F5E9D0 0%, #D4AF37 50%, #7C5C1C 100%)';

  const cardTypeLine = isShadow
    ? isSlot || isHand6
      ? `${microTag} · SHADOW`
      : `${microTag} · SHADOW ${roleStyle.subtitle}`
    : isSlot || isHand6
      ? `${microTag} · ${roleStyle.subtitle}`
      : elementMeta
        ? `${microTag} · ${roleStyle.subtitle} · ${elementMeta.label.toUpperCase()}`
        : `${microTag} · ${roleStyle.subtitle}`;

  const showHeaderGem = isHand || isProjection || isClash || isPack || isLarge;
  const showSerialOnCard = isClash || isPack || isLarge;

  const badgeSizeClass = isSlot || isHand6
    ? 'w-[17px] h-[17px]'
    : isHand || isProjection
      ? 'w-[22px] h-[22px]'
      : isClash
        ? 'w-[23px] h-[23px]'
        : isPack
          ? 'w-[28px] h-[28px]'
          : isCarousel
            ? 'w-[33px] h-[33px]'
            : 'w-9 h-9';
  const badgeNumClass = isSlot || isHand6
    ? 'text-[5.8px]'
    : isHand || isProjection
      ? 'text-[7.5px]'
      : isClash
        ? 'text-[8px]'
        : isPack
          ? 'text-[9.5px]'
          : isCarousel
            ? 'text-[11px]'
            : 'text-[12.5px]';
  const badgeLblClass = isSlot || isHand6
    ? 'text-[3.1px]'
    : isHand || isProjection
      ? 'text-[4px]'
      : isClash
        ? 'text-[4px]'
        : isPack
          ? 'text-[4.8px]'
          : isCarousel
            ? 'text-[5.5px]'
            : 'text-[6px]';

  const reducedMotionRef = useRef(false);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const tiltRafRef = useRef<number | null>(null);
  const [tapReact, setTapReact] = useState(false);
  const [tapSweepKey, setTapSweepKey] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return () => {
      if (tiltRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(tiltRafRef.current);
      }
    };
  }, []);

  const rasterArtCandidate = resolveRasterCardArtUrl({
    name,
    artSourceName,
    artMotifKey,
    artUrl,
  });
  const webpArtUrl = useCardWebpArtwork(rasterArtCandidate);

  const lcaActive = livingCardArt && !animationsPaused;
  const tiltEnabled = !disableTilt && !isShattered;
  const criticalTiltClass =
    tearTier === 'critical' && (isSlot || isClash || isHand || isHand6) ? 'rotate-[1.5deg]' : '';

  const applyTiltFromPointer = (clientX: number, clientY: number, currentTarget: HTMLDivElement) => {
    if (!tiltEnabled || reducedMotionRef.current) return;
    const rect = currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));

    if (tiltRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(tiltRafRef.current);
    }

    tiltRafRef.current = requestAnimationFrame(() => {
      tiltRafRef.current = null;
      const el = tiltRef.current;
      if (!el) return;
      const maxDeg = isCompact ? 9 : 12;
      const rx = (-ny * maxDeg).toFixed(2);
      const ry = (nx * maxDeg).toFixed(2);
      const foilX = (nx * 26 - 10).toFixed(1);
      const foilY = (ny * 18 - 4).toFixed(1);
      const rimAngle = (135 + nx * 44 - ny * 28).toFixed(0);
      const shadowX = (-nx * 4.5).toFixed(1);
      const shadowY = (2 - ny * 3.5).toFixed(1);

      el.dataset.tilting = 'true';
      el.style.setProperty('--card-rx', `${rx}deg`);
      el.style.setProperty('--card-ry', `${ry}deg`);
      el.style.setProperty('--foil-x', `${foilX}%`);
      el.style.setProperty('--foil-y', `${foilY}%`);
      el.style.setProperty('--foil-opacity', isHoloFocal ? '0.88' : '0.68');
      el.style.setProperty('--rim-angle', `${rimAngle}deg`);
      el.style.setProperty('--shadow-x', `${shadowX}px`);
      el.style.setProperty('--shadow-y', `${shadowY}px`);
    });
  };

  const resetTilt = () => {
    if (tiltRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = null;
    }
    const el = tiltRef.current;
    if (!el) return;
    delete el.dataset.tilting;
    el.style.setProperty('--card-rx', '0deg');
    el.style.setProperty('--card-ry', '0deg');
    el.style.setProperty('--foil-x', '-12%');
    el.style.setProperty('--foil-y', '-4%');
    el.style.setProperty('--foil-opacity', selected ? '0.82' : isHoloFocal ? '0.68' : '0.46');
    el.style.setProperty('--rim-angle', '135deg');
    el.style.setProperty('--shadow-x', '0px');
    el.style.setProperty('--shadow-y', '2px');
  };

  const handleCardTap = () => {
    if (animationsPaused || reducedMotionRef.current) return;
    setTapSweepKey(Date.now());
    window.setTimeout(() => setTapSweepKey(null), 360);
    if (livingCardArt) {
      setTapReact(false);
      requestAnimationFrame(() => {
        setTapReact(true);
        window.setTimeout(() => setTapReact(false), 480);
      });
    }
  };

  const emberPalette = isShadow
    ? '#FB7185'
    : isLegendary
      ? '#FFD479'
      : role === 'GUARD'
        ? '#6BCBEF'
        : role === 'CHANNEL'
          ? '#C084FC'
          : '#F59E0B';

  const shadowboxMetalBg = selected
    ? 'linear-gradient(var(--rim-angle, 135deg), #786029 0%, #D4AF37 26%, #1B1528 60%, #4E3E1E 100%)'
    : isLegendary
      ? 'linear-gradient(var(--rim-angle, 135deg), #634F23 0%, #9E7C2B 30%, #14101D 64%, #45371A 100%)'
      : isShadow
        ? 'linear-gradient(var(--rim-angle, 135deg), #44202C 0%, #241320 38%, #09070F 72%, #351B28 100%)'
        : 'linear-gradient(var(--rim-angle, 135deg), #453D56 0%, #1E182A 36%, #0B0812 70%, #312941 100%)';

  const filigreeStroke = isShadow ? '#D4AF37' : '#D4AF37';

  return (
    <div
      data-tear-tier={tearTier ?? 'pristine'}
      data-card-hp={`${displayHp}/${effectiveMaxHp}`}
      onClick={handleCardTap}
      onPointerMove={
        tiltEnabled
          ? (e) => applyTiltFromPointer(e.clientX, e.clientY, e.currentTarget)
          : undefined
      }
      onPointerLeave={tiltEnabled ? resetTilt : undefined}
      onPointerUp={tiltEnabled ? resetTilt : undefined}
      onPointerCancel={tiltEnabled ? resetTilt : undefined}
      className={`aaa-card-scene relative ${outerSizeClass} transition-transform duration-150 ${selectedStateClass} ${criticalTiltClass} ${
        isShattered ? 'grayscale opacity-75' : ''
      } ${livingState === 'hit' ? 'animate-card-hit-shake' : ''} ${
        animationsPaused ? 'lca-paused' : ''
      } ${tapReact ? 'lca-tap-react' : ''} ${className}`}
    >
      {/* Subtle prismatic rim halo when selected or focal high-tier card */}
      {showHalo && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[2px] ${roundedClass} ${
            animationsPaused ? '' : 'animate-rarity-halo'
          }`}
          style={{
            background: haloGradient,
            opacity: selected ? 0.72 : 0.48,
          }}
        />
      )}

      {/* AAA MULTI-PLANE 3D TILT STACK (preserve-3d, zero overflow:hidden on container) */}
      <div
        ref={tiltRef}
        className={`aaa-card-tilt ${roundedClass} ${
          lcaActive && !isCompact ? 'lca-shudder' : ''
        }`}
        style={{
          ...(lcaActive && !isCompact ? { animationDelay: `${staggerDelaySec}s` } : {}),
          ['--foil-opacity' as string]: selected ? '0.82' : isHoloFocal ? '0.68' : '0.46',
          boxShadow: clashFacingRim
            ? `${
                clashFacingRim === 'bottom'
                  ? '0 4px 16px -2px rgba(212, 175, 55, 0.45)'
                  : '0 -4px 16px -2px rgba(212, 175, 55, 0.45)'
              }, 0 18px 40px rgba(0, 0, 0, 0.85)`
            : outerGlowColor
              ? `0 0 28px ${outerGlowColor}, 0 18px 40px rgba(0, 0, 0, 0.85)`
              : selected
                ? '0 0 20px rgba(212, 175, 55, 0.42), 0 18px 40px rgba(0, 0, 0, 0.85)'
                : '0 18px 40px rgba(0, 0, 0, 0.85)',
        }}
      >
        {/* PLANE 0 (0px Z-DEPTH): FULL-BLEED BACKPLATE ARTWORK + DARK INNER VIGNETTE */}
        <div
          className={`aaa-card-plane-0 absolute inset-0 overflow-hidden ${roundedClass}`}
          style={{
            background: fullBleedCanvasBg,
          }}
        >
          {/* Breathing atmospheric aura layer behind artwork */}
          {lcaActive && (
            <div
              aria-hidden="true"
              className="lca-backdrop-breathe pointer-events-none absolute inset-0 z-[1]"
              style={{
                background: isShadow
                  ? 'radial-gradient(circle at 50% 42%, rgba(244, 63, 94, 0.28), transparent 64%)'
                  : isRare || role === 'GUARD'
                    ? 'radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.28), transparent 64%)'
                    : isMythic
                      ? 'radial-gradient(circle at 50% 42%, rgba(192, 132, 252, 0.28), transparent 64%)'
                      : 'radial-gradient(circle at 50% 42%, rgba(250, 204, 21, 0.24), transparent 64%)',
                animationDelay: `${staggerDelaySec}s`,
              }}
            />
          )}

          {/* Crisp subtle geometric starburst behind artwork when using vector mascot */}
          {!webpArtUrl && (
            <svg
              viewBox="0 0 160 220"
              preserveAspectRatio="xMidYMid slice"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full z-[1] opacity-40"
            >
              <circle cx="80" cy="96" r="68" stroke="rgba(255,255,255,0.16)" strokeWidth="0.7" />
              <circle cx="80" cy="96" r="46" stroke="rgba(255,255,255,0.12)" strokeWidth="0.6" strokeDasharray="3 4" />
              <polygon points="80,14 96,96 80,178 64,96" fill="rgba(255,255,255,0.04)" />
              <polygon points="10,96 80,82 150,96 80,110" fill="rgba(255,255,255,0.04)" />
            </svg>
          )}

          {/* FULL-BLEED CHARACTER ILLUSTRATION WITH UNIFIED DARK-FANTASY COLOR GRADE */}
          <div
            className={`absolute inset-0 z-[2] flex items-center justify-center overflow-hidden transition-transform duration-200 ${
              isShadow ? 'or-card-artwork-grade-shadow' : 'or-card-artwork-grade'
            } ${
              livingState === 'idle' && !animationsPaused && (lcaActive || isLarge || isPack || (isAnyHand && selected))
                ? 'animate-art-breathe'
                : livingState === 'attack' || livingState === 'cast'
                  ? 'scale-[1.24] -translate-y-[4px]'
                  : livingState === 'hit'
                    ? 'scale-[1.12]'
                    : ''
            }`}
          >
            {webpArtUrl ? (
              <img
                src={webpArtUrl}
                alt={name}
                width={384}
                height={512}
                loading={lazyLoad ? 'lazy' : 'eager'}
                decoding="async"
                draggable={false}
                className="w-full h-full object-cover object-center select-none pointer-events-none"
              />
            ) : (
              <div
                className={`${
                  compact
                    ? 'w-[122%] h-[122%] -translate-y-[2%]'
                    : 'w-[126%] h-[126%] -translate-y-[7%]'
                } flex items-center justify-center shrink-0`}
              >
                <CardArchetypeArt
                  name={artSourceName ?? name}
                  special={special}
                  rarity={rarity}
                  artMotifKey={artMotifKey}
                  livingCardArt={lcaActive}
                  className="w-full h-full"
                />
              </div>
            )}
          </div>

          {/* Subtle ectoplasm / energy drip overlay for Shadow/Monster motifs with Living Card Art */}
          {lcaActive && isShadowOrMonster && !isCompact && !webpArtUrl && (
            <svg
              viewBox="0 0 20 26"
              fill="none"
              aria-hidden="true"
              className="lca-drool pointer-events-none absolute bottom-[34%] right-[22%] z-[4] w-2.5 h-3.5"
              style={{ animationDelay: `${staggerDelaySec}s` }}
            >
              <path
                d="M10 1C10 1 3 11 3 16a7 7 0 0 0 14 0C17 11 10 1 10 1Z"
                fill={isShadow ? '#C84B31' : '#2E8B57'}
                fillOpacity="0.82"
                stroke="#07050B"
                strokeWidth="0.9"
              />
            </svg>
          )}

          {/* Hit flash overlay */}
          {livingState === 'hit' && (
            <div
              aria-hidden="true"
              className="animate-art-hit-flash pointer-events-none absolute inset-0 z-[24]"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255, 255, 255, 0.92) 0%, rgba(239, 68, 68, 0.72) 55%, rgba(127, 29, 29, 0.85) 100%)',
              }}
            />
          )}

          {/* WARM GOLD RIM-LIGHT AT TOP OF ARTWORK WINDOW */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[18%] h-[34%] z-[5]"
            style={{
              background:
                'radial-gradient(ellipse 82% 48% at 50% 0%, rgba(245, 214, 128, 0.24) 0%, rgba(212, 175, 55, 0.08) 54%, transparent 100%)',
            }}
          />

          {/* TOP & BOTTOM OBSIDIAN SHADOW GRADIENT */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 z-[5] ${
              compact ? 'h-[24%]' : 'h-[32%]'
            }`}
            style={{
              background:
                'linear-gradient(180deg, rgba(7, 5, 11, 0.82) 0%, rgba(7, 5, 11, 0.34) 55%, transparent 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-[5] ${
              compact ? 'h-[36%]' : 'h-[50%]'
            }`}
            style={{
              background:
                'linear-gradient(0deg, rgba(7, 5, 11, 0.94) 0%, rgba(7, 5, 11, 0.68) 62%, transparent 100%)',
            }}
          />

          {/* DEEP OBSIDIAN EDGE VIGNETTE + TOP ARTWORK WARM GOLD RIM HAIRLINE */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[6]"
            style={{
              boxShadow: 'inset 0 0 26px 5px rgba(7, 5, 11, 0.96), inset 0 0 10px rgba(7, 5, 11, 0.92)',
              borderRadius: 'inherit',
            }}
          />
        </div>

        {/* PLANE 1 (+12px Z-DEPTH): DARK METAL BEZEL & 1PX GOLD INNER HAIRLINE */}
        <div
          aria-hidden="true"
          className={`aaa-card-plane-1 pointer-events-none absolute inset-0 z-[7] ${roundedClass}`}
        >
          {/* Dark brushed metal outer bezel */}
          <span
            className="pointer-events-none absolute inset-0"
            style={{
              borderRadius: 'inherit',
              padding: isCompact ? '2px' : '2.5px',
              background: shadowboxMetalBg,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />
          {/* Crisp 1px gold inner hairline + molten-gold clash-facing edge */}
          <span
            className="pointer-events-none absolute inset-[2px]"
            style={{
              borderRadius: '10px',
              border: selected
                ? '1px solid rgba(212, 175, 55, 0.88)'
                : '1px solid rgba(212, 175, 55, 0.48)',
              boxShadow: clashFacingRim
                ? `${
                    clashFacingRim === 'bottom'
                      ? 'inset 0 -2px 0 rgba(212, 175, 55, 0.92), inset 0 1px 0 rgba(255, 230, 160, 0.18)'
                      : 'inset 0 2px 0 rgba(212, 175, 55, 0.92), inset 0 -1px 0 rgba(0, 0, 0, 0.82)'
                  }`
                : 'inset 0 1px 0 rgba(255, 230, 160, 0.18), inset 0 -1px 0 rgba(0, 0, 0, 0.78), 0 4px 10px rgba(0, 0, 0, 0.55)',
            }}
          />
          {/* Lightweight SVG corner filigree */}
          {!compact && (
            <svg
              viewBox="0 0 100 140"
              preserveAspectRatio="none"
              fill="none"
              className="pointer-events-none absolute inset-[3px] w-[calc(100%-6px)] h-[calc(100%-6px)] opacity-60"
            >
              <path d="M2 13 L2 3 L12 3 M4 7 L8 3" stroke={filigreeStroke} strokeWidth="1" strokeLinecap="round" />
              <path d="M88 3 L98 3 L98 13 M92 3 L96 7" stroke={filigreeStroke} strokeWidth="1" strokeLinecap="round" />
              <path d="M2 127 L2 137 L12 137 M4 133 L8 137" stroke={filigreeStroke} strokeWidth="1" strokeLinecap="round" />
              <path d="M88 137 L98 137 L98 127 M92 137 L96 133" stroke={filigreeStroke} strokeWidth="1" strokeLinecap="round" />
            </svg>
          )}
        </div>

        {/* PLANE 2 (+20px Z-DEPTH): SUBTLE SPECULAR SHEEN + FOIL + EMBERS */}
        <div
          aria-hidden="true"
          className={`aaa-card-plane-2 pointer-events-none absolute inset-[2px] z-[8] overflow-hidden ${innerRoundedClass}`}
        >
          {/* Dynamic foil sheen */}
          <span className="aaa-card-foil" />

          {/* Subtle Top-Left Specular Sheen */}
          <span
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(var(--rim-angle, 135deg), rgba(255, 244, 214, 0.16) 0%, rgba(255, 230, 160, 0.04) 24%, transparent 46%)',
            }}
          />

          {/* Pure CSS GPU-composited ambient ember motes (transform & opacity only) */}
          {!animationsPaused && !isCompact && !isShattered && (
            <>
              <span
                className="aaa-card-ember w-[3px] h-[3px] left-[16%] bottom-[26%]"
                style={{
                  background: emberPalette,
                  ['--ember-dx' as string]: '7px',
                  ['--ember-dur' as string]: '3.1s',
                  animationDelay: `${staggerDelaySec}s`,
                }}
              />
              <span
                className="aaa-card-ember w-[2.5px] h-[2.5px] right-[20%] bottom-[34%]"
                style={{
                  background: '#FFFFFF',
                  ['--ember-dx' as string]: '-6px',
                  ['--ember-dur' as string]: '3.7s',
                  animationDelay: `${(Number(staggerDelaySec) + 0.9).toFixed(1)}s`,
                }}
              />
              <span
                className="aaa-card-ember w-[3.5px] h-[3.5px] left-[48%] bottom-[22%]"
                style={{
                  background: emberPalette,
                  ['--ember-dx' as string]: '4px',
                  ['--ember-dur' as string]: '2.9s',
                  animationDelay: `${(Number(staggerDelaySec) + 1.6).toFixed(1)}s`,
                }}
              />
            </>
          )}

          {showHalo && !animationsPaused && !isCompact && (
            <span
              className="lg-card-shimmer pointer-events-none absolute inset-y-0 -left-1/3 w-[38%]"
              style={{
                background:
                  'linear-gradient(108deg, transparent 15%, rgba(255, 255, 255, 0.24) 50%, transparent 85%)',
              }}
            />
          )}

          {tapSweepKey && (
            <span
              key={tapSweepKey}
              className="animate-card-tap-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-[44%]"
              style={{
                background:
                  'linear-gradient(108deg, transparent 10%, rgba(255, 255, 255, 0.36) 50%, transparent 90%)',
              }}
            />
          )}

          {/* Progressive Realistic Paper Tear Damage Overlay */}
          {showTears && (
            <div
              data-testid="card-tear-damage"
              data-tear-tier={tearTier ?? undefined}
              className="pointer-events-none absolute inset-0 z-25"
            >
              <CardTearDamageSvg hpPct={hpPctInt} className="w-full h-full" />
            </div>
          )}

          {/* Tear-Apart Destruction FX when Card HP hits 0 */}
          {isShattered && (
            <div
              data-testid="card-tear-apart-fx"
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              <CardTearApartDestroyFx className="w-full h-full" />
            </div>
          )}
        </div>

        {/* PLANE 3 (+28px Z-DEPTH): FLOATING CRYSTAL, TITLE BANNER & DIE-STAMPED STAT BADGES */}
        <div className="aaa-card-plane-3 relative z-10 w-full h-full flex flex-col justify-between p-[2px] pointer-events-none">



          {/* DARK TRANSLUCENT OBSIDIAN TITLE BAR: Warm gold bottom hairline, zero clipping or dots */}
          <div
            className={`relative z-10 w-full shrink-0 flex flex-col rounded-t-[10px] ${
              compact
                ? 'px-1.5 pt-1.5'
                : isLarge
                  ? 'px-2.5 pt-2 pb-1.5 gap-[3px] bg-[#090610]/84 backdrop-blur-[6px] border-b border-[#D4AF37]/30'
                  : isPack
                    ? 'px-2 pt-1.5 pb-1 gap-[2px] bg-[#090610]/84 backdrop-blur-[6px] border-b border-[#D4AF37]/30'
                    : isClash
                      ? 'px-1.5 pt-1.5 pb-1 gap-[2px] bg-[#090610]/84 backdrop-blur-[6px] border-b border-[#D4AF37]/30'
                      : 'px-1.5 pt-1 pb-1 gap-[1.5px] bg-[#090610]/84 backdrop-blur-[6px] border-b border-[#D4AF37]/30'
            }`}
            style={
              !compact
                ? {
                    boxShadow: 'inset 0 1px 0 rgba(255, 230, 160, 0.10)',
                  }
                : undefined
            }
          >
            {compact ? (
              <div className="flex items-center justify-end gap-1">
                {showHeaderGem && (
                  <CardRarityGem
                    rarity={rarity}
                    className="w-[10.5px] h-[10.5px] shrink-0"
                  />
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-1">
                  <div className="min-w-0 flex-1 flex flex-col">
                    <p
                      className={`font-extrabold text-[#F5E9D0] leading-[1.15] whitespace-nowrap ${
                        isHand
                          ? shortName.length > 18
                            ? 'text-[7.5px] tracking-[-0.025em]'
                            : shortName.length > 13
                              ? 'text-[8.6px] tracking-[-0.02em]'
                              : 'text-[10px] tracking-tight'
                          : isHand6
                            ? shortName.length > 15
                              ? 'text-[6px] tracking-[-0.03em]'
                              : 'text-[7.2px] tracking-[-0.02em]'
                            : isSlot || isProjection
                              ? shortName.length > 18
                                ? 'text-[6.2px] tracking-[-0.03em]'
                                : shortName.length > 13
                                  ? 'text-[7.1px] tracking-[-0.025em]'
                                  : 'text-[8.4px] tracking-tight'
                              : isClash
                                ? shortName.length > 17
                                  ? 'text-[7.8px] tracking-[-0.02em]'
                                  : 'text-[9.4px] tracking-tight'
                                : isPack
                                  ? 'text-[11px] tracking-tight'
                                  : isCarousel
                                    ? 'text-[12.5px] tracking-tight'
                                    : 'text-[14.2px] tracking-tight'
                      }`}
                      style={{
                        textShadow: '0 1px 3px rgba(0, 0, 0, 0.98)',
                      }}
                    >
                      {shortName}
                    </p>

                    {starTier > 0 && (
                      <div className="mt-[2px]">
                        <CardStarOrnaments
                          starTier={starTier}
                          isShadow={isShadow}
                          compact={isCompact || isClash}
                          tiny={isSlot || isHand6}
                          allowAnimate={isLarge || isPack || isClash}
                        />
                      </div>
                    )}
                  </div>

                  {/* Right-corner Rarity Diamond + Upgrade pips */}
                  <div className="shrink-0 flex items-center gap-[3px] pt-[1px]">
                    {!isShadow && clampedUpgrade > 0 && !isSlot && !isHand6 && (
                      <span
                        aria-label={`Upgrade level ${clampedUpgrade} of 5`}
                        className="inline-flex items-center gap-[2px]"
                      >
                        {Array.from({ length: clampedUpgrade }, (_, pipIdx) => (
                          <span
                            key={pipIdx}
                            className="block rotate-45 w-[3.5px] h-[3.5px] bg-[#D4AF37] border border-[#F5E9D0]/80"
                          />
                        ))}
                      </span>
                    )}
                    {showHeaderGem && (
                      <CardRarityGem
                        rarity={rarity}
                        className={
                          isLarge
                            ? 'w-[13px] h-[13px] shrink-0'
                            : isPack
                              ? 'w-[11px] h-[11px] shrink-0'
                              : isClash
                                ? 'w-[9.5px] h-[9.5px] shrink-0'
                                : 'w-[8.5px] h-[8.5px] shrink-0'
                        }
                      />
                    )}
                  </div>
                </div>

                {/* Subtle Penalty tag on Shadow cards */}
                {effectivePenaltyTag && (
                  <span
                    className={`self-start inline-flex items-center rounded-full bg-[#3A101D]/90 border border-[#D4AF37]/45 font-bold uppercase tracking-wider text-[#F5E9D0] leading-none whitespace-nowrap ${
                      isSlot
                        ? 'px-1 py-[1px] text-[3.8px]'
                        : isCompact
                          ? 'px-1 py-[1.5px] text-[4.4px]'
                          : isClash
                            ? 'px-1.5 py-[2px] text-[5.4px]'
                            : isPack
                              ? 'px-1.5 py-[2px] text-[6px]'
                              : 'px-2 py-[2.5px] text-[6.8px]'
                    }`}
                  >
                    {effectivePenaltyTag}
                  </span>
                )}
              </>
            )}
          </div>

          {/* DARK TRANSLUCENT OBSIDIAN FOOTER PLATE: Type Line + Ability + HP Gauge + Dark-Glass Stat Shields */}
          <div
            className={`relative z-10 w-full shrink-0 flex flex-col rounded-b-[10px] ${
              compact
                ? 'px-1.5 pb-1.5'
                : isLarge
                  ? 'px-2.5 pt-1.5 pb-2 gap-[4px] bg-[#090610]/86 backdrop-blur-[6px] border-t border-[#D4AF37]/28'
                  : isPack
                    ? 'px-2 pt-1 pb-1.5 gap-[3px] bg-[#090610]/86 backdrop-blur-[6px] border-t border-[#D4AF37]/28'
                    : isClash
                      ? 'px-1.5 pt-1 pb-1.5 gap-[2.5px] bg-[#090610]/86 backdrop-blur-[6px] border-t border-[#D4AF37]/28'
                      : 'px-1.5 pt-1 pb-1.5 gap-[2px] bg-[#090610]/86 backdrop-blur-[6px] border-t border-[#D4AF37]/28'
            }`}
            style={
              !compact
                ? {
                    boxShadow: 'inset 0 1px 0 rgba(255, 230, 160, 0.08)',
                  }
                : undefined
            }
          >
            {!compact && (
              <>
                {!livingCardArt && showLivingBadge && (
                  <div
                    data-testid="living-art-badge"
                    className="self-start inline-flex items-center gap-1 rounded-full bg-[#07050B]/85 border border-[#D4AF37]/50 px-1.5 py-[2px] text-[6px] font-bold tracking-widest text-[#F5E9D0] uppercase leading-none whitespace-nowrap"
                  >
                    <span className="w-1.5 h-1.5 rotate-45 bg-[#D4AF37]" aria-hidden="true" />
                    Living Art
                  </div>
                )}

                {/* Crisp Role & Special Line (Cream & Gold text on obsidian plate, zero clipping/dots) */}
                <div className="flex items-center justify-between gap-1 leading-none">
                  {isAnyHand || isSlot ? (
                    <div className="flex items-center justify-between gap-1 min-w-0 w-full">
                      <span
                        data-testid="card-role-pill"
                        className={`inline-flex items-center rounded-[4px] border border-[#D4AF37]/40 bg-[#140E20]/90 font-extrabold uppercase tracking-[0.06em] leading-none shrink-0 whitespace-nowrap text-[#F5E9D0] ${
                          isSlot || isHand6 ? 'px-1 py-[1.5px] text-[5.2px]' : 'px-1.5 py-[2px] text-[6px]'
                        }`}
                      >
                        {roleStyle.subtitle}
                      </span>
                      <span
                        data-testid="card-element-pill"
                        className={`font-bold uppercase tracking-[0.04em] whitespace-nowrap shrink-0 text-[#D4AF37] ${
                          isSlot || isHand6 ? 'text-[5px]' : 'text-[5.8px]'
                        }`}
                        style={{
                          textShadow: '0 1px 2px rgba(0, 0, 0, 0.95)',
                        }}
                      >
                        {microTag}
                      </span>
                    </div>
                  ) : (
                    <span
                      data-testid="card-element-pill"
                      className={`font-extrabold uppercase tracking-[0.06em] whitespace-nowrap text-[#D4AF37] ${
                        isProjection
                          ? 'text-[4.6px]'
                          : isClash
                            ? 'text-[5px]'
                            : isPack
                              ? 'text-[5.8px]'
                              : isCarousel
                                ? 'text-[6.8px]'
                                : 'text-[7.4px]'
                      }`}
                      style={{
                        textShadow: '0 1px 2px rgba(0, 0, 0, 0.9)',
                      }}
                    >
                      {cardTypeLine}
                    </span>
                  )}

                  {!isSlot && !isAnyHand && (
                    <span
                      className={`font-bold uppercase tracking-[0.07em] text-[#F5E9D0]/70 shrink-0 whitespace-nowrap ${
                        isProjection
                          ? 'text-[4.1px]'
                          : isClash
                            ? 'text-[4.8px]'
                            : isPack
                              ? 'text-[5.6px]'
                              : 'text-[6.6px]'
                      }`}
                    >
                      {rarity}
                    </span>
                  )}
                </div>

                {/* Ability / Effect Text inside Obsidian Footer */}
                {!isAnyHand && !isSlot && (
                  <p
                    className={`self-start font-semibold text-[#F5E9D0]/95 bg-[#0D0917]/92 border border-[#D4AF37]/25 ${
                      isProjection
                        ? 'rounded px-1 py-[1px] text-[5.5px] leading-[1.14]'
                        : isClash
                          ? 'rounded-md px-1.5 py-[1.5px] text-[6.7px] leading-[1.18]'
                          : isPack
                            ? 'rounded-md px-1.5 py-0.5 text-[7.9px] leading-[1.22]'
                            : isCarousel
                              ? 'rounded-lg px-2 py-0.5 text-[9.1px] leading-[1.24]'
                              : 'rounded-lg px-2 py-1 text-[10.2px] leading-[1.26]'
                    }`}
                  >
                    {effectText}
                  </p>
                )}

                {/* Razor-slim live HP depletion hairline */}
                <div
                  aria-label={`Card HP ${displayHp} of ${effectiveMaxHp}`}
                  className={`relative w-full rounded-full overflow-hidden bg-white/12 ${
                    isLarge ? 'h-[3px]' : isPack || isClash ? 'h-[2.5px]' : 'h-[2px]'
                  }`}
                >
                  <div
                    className={`h-full w-full rounded-full ${isLowHp ? 'animate-liquid-warn' : ''}`}
                    style={{
                      transform: `scaleX(${hpPct})`,
                      transformOrigin: 'left center',
                      transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                      background: isShattered
                        ? '#7f1d1d'
                        : isLowHp
                          ? 'linear-gradient(90deg, #C84B31 0%, #FCA5A5 100%)'
                          : 'linear-gradient(90deg, #2E8B57 0%, #D4AF37 100%)',
                    }}
                  />
                </div>
              </>
            )}

            {/* Refined Dark-Glass Stat Shields with Thin Gold Borders & Crisp Tabular Numerals */}
            {isAnyHand || isSlot ? (
              <div
                data-testid="card-stat-rail"
                className="w-full grid grid-cols-3 gap-[3px] pt-[1px]"
              >
                <DarkGlassStatShield
                  label="ATK"
                  value={atk}
                  tone="atk"
                  isSlot={isSlot}
                  isHand6={isHand6}
                />
                <DarkGlassStatShield
                  label="HP"
                  value={displayHp}
                  tone={isLowHp || isWounded ? 'hp-low' : 'hp'}
                  isSlot={isSlot}
                  isHand6={isHand6}
                />
                <DarkGlassStatShield
                  label="ARM"
                  value={def}
                  tone="arm"
                  isSlot={isSlot}
                  isHand6={isHand6}
                />
              </div>
            ) : (
              <div className="flex items-center justify-between gap-1 pt-[1px]">
                <div className={`flex items-center ${isLarge ? 'gap-1' : 'gap-[2px]'}`}>
                  <DieStampedBadge
                    label="ATK"
                    value={atk}
                    tone="atk"
                    sizeClass={badgeSizeClass}
                    numClass={badgeNumClass}
                    lblClass={badgeLblClass}
                  />
                  <DieStampedBadge
                    label="ARM"
                    value={def}
                    tone="def"
                    sizeClass={badgeSizeClass}
                    numClass={badgeNumClass}
                    lblClass={badgeLblClass}
                  />
                </div>

                <DieStampedBadge
                  label="HP"
                  value={displayHp}
                  tone={isLowHp || isWounded ? 'hp-low' : 'hp'}
                  sizeClass={badgeSizeClass}
                  numClass={badgeNumClass}
                  lblClass={badgeLblClass}
                />
              </div>
            )}

            {/* Collector Serial Number line on larger cards */}
            {showSerialOnCard && !compact && (
              <div className="flex items-center justify-between leading-none tabular-nums text-white/50">
                <span
                  key={supplyTickKey ?? 'supply-steady'}
                  data-testid="card-serial-supply"
                  className={`font-semibold uppercase tracking-[0.09em] truncate ${
                    supplyTickKey ? 'animate-supply-tick text-rose-300' : ''
                  } ${
                    isLarge ? 'text-[5.5px]' : isPack ? 'text-[4.8px]' : 'text-[4.1px]'
                  }`}
                >
                  {supplyLabel ? `${serialCode} • ${supplyLabel}` : serialCode}
                </span>
              </div>
            )}
          </div>

          {/* Transient Draining Splash Micro-Burst & Floating -X HP */}
          {dropBurst && (
            <div
              key={dropBurst.key}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-7 z-30 h-4"
            >
              <svg
                viewBox="0 0 24 20"
                fill="none"
                className="animate-liquid-splash absolute top-1.5 w-4 h-3.5"
                style={{ left: `${dropBurst.tipPct}%` }}
              >
                <circle cx="6" cy="11" r="2" fill="#FCA5A5" />
                <circle cx="12" cy="5" r="2.2" fill="#FFFFFF" />
                <circle cx="18" cy="10" r="1.8" fill="#EF4444" />
              </svg>
              <span
                className="animate-liquid-drop absolute -top-2 rounded-full px-1 py-[0.5px] bg-[#7F1D1D] border border-[#FCA5A5] text-[6.5px] font-black text-white tabular-nums leading-none whitespace-nowrap"
                style={{ left: `${dropBurst.tipPct}%` }}
              >
                -{dropBurst.delta} HP
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
