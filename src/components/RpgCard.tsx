import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ELEMENT_META,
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

const MemoCardGrainSvg: React.FC<{ className?: string }> = React.memo(({ className = 'pointer-events-none absolute inset-0 w-full h-full z-[5]' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 100 144" preserveAspectRatio="none" fill="none" aria-hidden="true" className={className}>
      <defs>
        <pattern id={`cardPaperGrain-${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="3" r="0.55" fill="#FFF6E9" fillOpacity="0.06" />
          <circle cx="7" cy="7.5" r="0.45" fill="#141117" fillOpacity="0.14" />
          <path d="M0 9H10" stroke="#FFF6E9" strokeOpacity="0.028" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="100" height="144" fill={`url(#cardPaperGrain-${uid})`} />
    </svg>
  );
});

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
  const starPx = tiny ? 'w-[7px] h-[7px]' : compact ? 'w-[8.5px] h-[8.5px]' : 'w-[11px] h-[11px]';
  const topCol = isShadow ? '#FFFFFF' : count >= 5 ? '#FFFBEB' : '#FEF08A';
  const midCol = isShadow ? '#D4D4D8' : count >= 5 ? '#F472B6' : count >= 4 ? '#FACC15' : '#F59E0B';
  const botCol = isShadow ? '#52525B' : count >= 5 ? '#7C3AED' : '#B45309';
  const borderCol = isShadow ? '#E4E4E7' : count >= 4 ? '#FDE047' : '#F59E0B';

  return (
    <div
      data-testid="card-star-ornaments"
      aria-label={`${count} Star Card`}
      className={`absolute top-1 left-1 z-20 flex items-center rounded-md bg-[#1A1420]/94 border ${
        tiny ? 'px-[2.5px] py-[1px] gap-[0.5px]' : compact ? 'px-[3px] py-[1.5px] gap-[1px]' : 'px-1 py-[2px] gap-[1.5px]'
      }`}
      style={{
        borderColor: `${borderCol}99`,
        boxShadow: '1px 1.5px 0 rgba(20, 17, 23, 0.9)',
      }}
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
    subtitle: 'SENTINEL',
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
  const elementMeta = ELEMENT_META[resolvedElement];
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
      ? `ASC-#${String(Math.floor(serialNumber)).padStart(3, '0')}`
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
    ? 'w-[78px] h-[102px]'
    : isHand6
      ? 'w-[72px] h-[112px]'
      : isHand
        ? 'w-[106px] h-[146px]'
        : isProjection
          ? 'w-[96px] h-[136px]'
          : isClash
            ? 'w-[116px] h-[166px]'
            : isPack
              ? 'w-[152px] h-[214px]'
              : isCarousel
                ? 'w-[196px] h-[270px]'
                : 'w-[224px] h-[308px]';

  const selectedStateClass = isHand6
    ? selected
      ? '-translate-y-[8px] scale-[1.05] z-30'
      : 'opacity-98 hover:opacity-100 hover:-translate-y-[4px]'
    : isHand
      ? selected
        ? '-translate-y-[8px] scale-[1.05] z-30'
        : 'opacity-98 hover:opacity-100 hover:-translate-y-[4px]'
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

  const cardBg = isShadow
    ? 'linear-gradient(155deg, #3A3142 0%, #231C2A 54%, #141117 100%)'
    : isLegendary
      ? 'linear-gradient(155deg, #FFD479 0%, #F5B94A 48%, #C76D28 100%)'
      : isMythic
        ? 'linear-gradient(155deg, #C084FC 0%, #7C3AED 56%, #4C1D95 100%)'
        : role === 'GUARD'
          ? 'linear-gradient(155deg, #6BCBEF 0%, #3B82F6 54%, #1E40AF 100%)'
          : isToxicCursed
            ? 'linear-gradient(155deg, #3DDC97 0%, #10B981 52%, #065F46 100%)'
            : isCelestialDivine
              ? 'linear-gradient(155deg, #FF8FA3 0%, #F26B7A 52%, #9F1239 100%)'
              : roleStyle.gradient;

  const panelBg = isShadow
    ? 'linear-gradient(180deg, rgba(35,28,42,0.96) 0%, rgba(20,17,23,0.99) 100%)'
    : isLegendary
      ? 'linear-gradient(180deg, rgba(112,56,22,0.94) 0%, rgba(48,22,9,0.98) 100%)'
      : isMythic
        ? 'linear-gradient(180deg, rgba(78,34,116,0.94) 0%, rgba(36,15,58,0.98) 100%)'
        : isToxicCursed
          ? 'linear-gradient(180deg, rgba(10,76,56,0.94) 0%, rgba(5,40,30,0.98) 100%)'
          : isCelestialDivine
            ? 'linear-gradient(180deg, rgba(120,24,52,0.94) 0%, rgba(54,10,24,0.98) 100%)'
            : roleStyle.panelBg;

  const headerBg = isShadow
    ? 'linear-gradient(180deg, rgba(20,17,23,0.72) 0%, rgba(35,28,42,0.48) 100%)'
    : isLegendary
      ? 'linear-gradient(180deg, rgba(255,246,233,0.58) 0%, rgba(245,185,74,0.34) 100%)'
      : isToxicCursed
        ? 'linear-gradient(180deg, rgba(5,40,30,0.6) 0%, rgba(16,185,129,0.3) 100%)'
        : isCelestialDivine
          ? 'linear-gradient(180deg, rgba(78,12,32,0.56) 0%, rgba(242,107,122,0.32) 100%)'
          : roleStyle.headerBg;

  const roundedClass = isLarge || isPack ? 'rounded-[18px]' : 'rounded-[16px]';

  const topRimColor = isWounded
    ? 'rgba(255, 143, 163, 0.92)'
    : isShadow
      ? 'rgba(255, 246, 233, 0.7)'
      : isMythic
        ? '#F5E8FF'
        : isLegendary
          ? '#FFF6E9'
          : isToxicCursed
            ? '#A7F3D0'
            : isCelestialDivine
              ? '#FFD479'
              : roleStyle.borderTop;

  const bottomEdgeColor = isWounded
    ? '#7F1D1D'
    : isShadow
      ? '#141117'
      : isLegendary
        ? '#7C3C14'
        : isMythic
          ? '#3B1564'
          : isToxicCursed
            ? '#053B2C'
            : isCelestialDivine
              ? '#681229'
              : roleStyle.borderBot;

  const haloGradient = isShadow
    ? 'linear-gradient(180deg, #FFF6E9 0%, #F26B7A 52%, #141117 100%)'
    : isMythic
      ? 'linear-gradient(180deg, #F5E8FF 0%, #A855F7 55%, #3DDC97 100%)'
      : isLegendary
        ? 'linear-gradient(180deg, #FFF6E9 0%, #F5B94A 55%, #C76D28 100%)'
        : isToxicCursed
          ? 'linear-gradient(180deg, #A7F3D0 0%, #3DDC97 55%, #065F46 100%)'
          : isCelestialDivine
            ? 'linear-gradient(180deg, #FFD479 0%, #F26B7A 55%, #9F1239 100%)'
            : roleStyle.haloGradient;

  const headerNameClass = isLegendary ? 'text-[#18181B]' : 'text-[#FFFFFF]';
  const headerSubClass = isLegendary
    ? 'text-[#18181B]/80'
    : isShadow
      ? 'text-[#FF2A5F]'
      : isMythic
        ? 'text-[#34D399]'
        : isToxicCursed
          ? 'text-[#A3E635]'
          : isCelestialDivine
            ? 'text-[#FDE68A]'
            : 'text-white/90';
  const headerStatNumClass = isLegendary
    ? 'text-[#18181B]'
    : role === 'GUARD'
      ? 'text-[#F0F9FF]'
      : 'text-[#FFFFFF]';
  const headerStatLabelClass = isLegendary ? 'text-[#18181B]/70' : 'text-white/75';
  const headerTextShadow = isLegendary
    ? '0 0.5px 0 rgba(255, 255, 255, 0.45)'
    : '0 1.5px 0 rgba(0, 0, 0, 0.92)';

  const showHeaderGem = isHand || isClash || isPack || isLarge;
  const showFooterBarMeta = isHand || isClash || isPack || isLarge;

  const reducedMotionRef = useRef(false);
  const [tapReact, setTapReact] = useState(false);
  const [tapSweepKey, setTapSweepKey] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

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

  const lcaActive = livingCardArt && !animationsPaused;
  const criticalTiltClass =
    tearTier === 'critical' && (isSlot || isClash || isHand || isHand6) ? 'rotate-[1.5deg]' : '';

  return (
    <div
      onClick={handleCardTap}
      className={`relative ${outerSizeClass} transition-transform duration-150 ${selectedStateClass} ${criticalTiltClass} ${
        isShattered ? 'grayscale opacity-75' : ''
      } ${livingState === 'hit' ? 'animate-card-hit-shake' : ''} ${
        animationsPaused ? 'lca-paused' : ''
      } ${tapReact ? 'lca-tap-react' : ''} ${className}`}
    >
      {/* Plane 0: Elliptical Floor Shadow (ZERO blur) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-[5px] left-[10%] right-[10%] h-[10px] rounded-full ${
          selected ? 'scale-105 opacity-90' : 'opacity-70'
        }`}
        style={{ background: 'rgba(2, 2, 7, 0.72)' }}
      />
      {/* Clean Solid Cardstock Cast Shadow (ZERO blur) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${roundedClass} ${
          selected
            ? 'translate-x-[4px] translate-y-[7.5px]'
            : isLarge || isPack
              ? 'translate-x-[3px] translate-y-[5.5px]'
              : 'translate-x-[2px] translate-y-[3.5px]'
        }`}
        style={{
          background: 'rgba(2, 2, 7, 0.94)',
          boxShadow: selected
            ? '3.5px 4.5px 0 rgba(1, 1, 5, 0.98)'
            : '1.5px 2.5px 0 rgba(2, 2, 8, 0.9)',
        }}
      />

      {/* Clean Solid Liquid Glass Rim Aura when Selected / Mythic-Legendary (no noisy opacity pulse) */}
      {showHalo && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[2.5px] ${roundedClass} ${
            animationsPaused ? '' : 'animate-rarity-halo'
          }`}
          style={{
            background: haloGradient,
            boxShadow:
              'inset 1px 1px 0 rgba(255, 246, 233, 0.42), inset -1px -1px 0 rgba(107, 203, 239, 0.28)',
          }}
        />
      )}

      <div
        className={`block w-full h-full ${roundedClass} ${
          lcaActive && !isCompact ? 'lca-shudder' : ''
        }`}
        style={lcaActive && !isCompact ? { animationDelay: `${staggerDelaySec}s` } : undefined}
      >
        {/* 8-Layer Liquid Glass Collectible Card Body (Top-Left Warm Rim + Cool Cyan/Violet Bottom-Right Edge) */}
        <div
          className={`relative w-full h-full flex flex-col justify-between overflow-hidden ${roundedClass}`}
          style={{
            background: cardBg,
            borderTop: `1.5px solid ${topRimColor}`,
            borderLeft: `1.5px solid ${topRimColor}`,
            borderRight: isCompact ? `2px solid ${bottomEdgeColor}` : `2.5px solid ${bottomEdgeColor}`,
            borderBottom: isCompact ? `2.5px solid ${bottomEdgeColor}` : `3px solid ${bottomEdgeColor}`,
            boxShadow:
              'inset 1px 1px 0 rgba(255, 246, 233, 0.36), inset -1px -1.5px 0 rgba(107, 203, 239, 0.22)',
          }}
        >
          {/* Layer 5 & 6: Static Memoized Paper Micro-Grain + Diagonal Surface Gloss + 350ms Tap Sheen Sweep */}
          <MemoCardGrainSvg className={`pointer-events-none absolute inset-0 w-full h-full z-[5] ${roundedClass}`} />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-[5] ${roundedClass}`}
            style={{
              backgroundImage:
                'linear-gradient(148deg, rgba(255, 246, 233, 0.14) 0%, rgba(255, 246, 233, 0.03) 34%, rgba(2, 1, 8, 0.32) 100%)',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[2px] left-[6px] w-[7px] h-[2px] rounded-full bg-white/75 z-[7]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[3px] right-[7px] w-[5px] h-[1.5px] rounded-full bg-[#A5F3FC]/45 z-[7]"
          />
          {showHalo && !animationsPaused && !isCompact && (
            <span
              aria-hidden="true"
              className="lg-card-shimmer pointer-events-none absolute inset-y-0 -left-1/3 w-[38%] z-[6]"
              style={{
                background:
                  'linear-gradient(108deg, transparent 15%, rgba(255, 246, 233, 0.20) 50%, transparent 85%)',
              }}
            />
          )}
          {tapSweepKey && (
            <span
              key={tapSweepKey}
              aria-hidden="true"
              className="animate-card-tap-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-[44%] z-[9]"
              style={{
                background:
                  'linear-gradient(108deg, transparent 10%, rgba(255, 246, 233, 0.32) 50%, transparent 90%)',
              }}
            />
          )}

          {/* Subtle Corner Filigree for Mythic / Legendary */}
          {(isMythic || isLegendary) && (
            <svg
              viewBox="0 0 100 144"
              preserveAspectRatio="none"
              fill="none"
              className="pointer-events-none absolute inset-0 w-full h-full z-[8]"
              aria-hidden="true"
            >
              <path
                d="M4 13V4H13M96 13V4H87"
                stroke="#FEF3C7"
                strokeWidth="1.2"
                strokeOpacity="0.68"
                strokeLinecap="round"
              />
            </svg>
          )}

          {/* Progressive Realistic Paper Tear Damage Overlay (51-75% nick, 26-50% frayed, 1-25% critical) */}
          {showTears && (
            <div
              aria-hidden="true"
              data-testid="card-tear-damage"
              data-tear-tier={tearTier ?? undefined}
              className="pointer-events-none absolute inset-0 z-25"
            >
              <CardTearDamageSvg hpPct={hpPctInt} className="w-full h-full" />
            </div>
          )}

          {/* Lightweight Tear-Apart Destruction FX when Card HP hits 0 (500ms ragged strips) */}
          {isShattered && (
            <div
              aria-hidden="true"
              data-testid="card-tear-apart-fx"
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              <CardTearApartDestroyFx className="w-full h-full" />
            </div>
          )}

          {/* Inner Padded Content Area (Embossed Header + Art Window + Inset Ability Plate) */}
          <div
            className={`relative z-10 flex-1 min-h-0 flex flex-col justify-between ${
              isLarge
                ? 'px-2 pt-1.5 pb-1'
                : isPack
                  ? 'px-1.5 pt-1.5 pb-0.5'
                  : isClash
                    ? 'px-1.5 pt-1 pb-0.5'
                    : isHand
                      ? 'px-1.5 pt-1 pb-0.5'
                      : 'px-1 pt-0.5 pb-0.5'
            }`}
          >
            {/* 1) EMBOSSED RECESSED HEADER BAR: Name + Subtitle + Tucked Gem | DEF | ATK | HP */}
            <div
              className={`w-full flex items-center justify-between gap-1 shrink-0 ${
                isLarge
                  ? 'px-1.5 py-1 rounded-[7px] mb-1'
                  : isPack
                    ? 'px-1.5 py-[3px] rounded-[6px] mb-[3px]'
                    : isClash || isHand
                      ? 'px-1 py-[2px] rounded-[5px] mb-[2px]'
                      : 'px-1 py-[1.5px] rounded-[4px] mb-[1.5px]'
              }`}
              style={{
                background: headerBg,
                boxShadow:
                  'inset 0 1.5px 0 rgba(2, 1, 8, 0.48), 0 1px 0 rgba(255, 255, 255, 0.18)',
              }}
            >
              <div className="min-w-0 flex-1 text-left">
                <p
                  className={`font-black ${headerNameClass} leading-[1.05] truncate ${
                    isSlot
                      ? 'text-[6.5px]'
                      : isHand6
                        ? 'text-[6.8px]'
                        : isHand
                          ? 'text-[8.2px]'
                          : isProjection
                            ? 'text-[8.2px]'
                            : isClash
                              ? 'text-[9.2px]'
                              : isPack
                                ? 'text-[10.8px]'
                                : isCarousel
                                  ? 'text-[11.8px]'
                                  : 'text-[13.5px]'
                  }`}
                  style={{ textShadow: headerTextShadow }}
                >
                  {isLarge || isClash || isPack ? name : shortName}
                </p>
                <div className="flex items-center gap-1 mt-[1px]">
                  {showHeaderGem && (
                    <CardRarityGem
                      rarity={rarity}
                      className={
                        isLarge
                          ? 'w-[10px] h-[10px] shrink-0'
                          : isPack
                            ? 'w-[9px] h-[9px] shrink-0'
                            : 'w-[7.5px] h-[7.5px] shrink-0'
                      }
                    />
                  )}
                  <p
                    className={`font-extrabold uppercase tracking-wider leading-none truncate ${headerSubClass} ${
                      isSlot
                        ? 'text-[4.4px]'
                        : isCompact
                          ? 'text-[5px]'
                          : isClash
                            ? 'text-[5.8px]'
                            : isPack
                              ? 'text-[6.5px]'
                              : 'text-[7.8px]'
                    }`}
                  >
                    {isShadow ? (isCompact ? 'SHADOW' : `SHADOW · ${roleStyle.subtitle}`) : roleStyle.subtitle}
                  </p>
                </div>
              </div>

              {/* Right-side Giant Embossed Stats: DEF | ATK | HP */}
              <div
                className={`shrink-0 flex items-center tabular-nums leading-none ${
                  isSlot ? 'gap-[2px]' : isCompact ? 'gap-[3px]' : 'gap-1'
                }`}
                style={{ textShadow: headerTextShadow }}
              >
                <div className="flex flex-col items-center">
                  <span
                    className={`font-black ${headerStatNumClass} ${
                      isSlot
                        ? 'text-[7.2px]'
                        : isCompact
                          ? 'text-[8.8px]'
                          : isClash
                            ? 'text-[10.2px]'
                            : isPack
                              ? 'text-[11.8px]'
                              : 'text-[14.5px]'
                    }`}
                  >
                    {def}
                  </span>
                  <span
                    className={`font-bold ${headerStatLabelClass} uppercase ${
                      isSlot ? 'text-[3.5px]' : isCompact ? 'text-[3.9px]' : 'text-[4.8px]'
                    }`}
                  >
                    DEF
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className={`font-bold ${isLegendary ? 'text-[#18181B]/40' : 'text-white/45'} ${isSlot ? 'text-[6.5px]' : 'text-[8px]'}`}
                >
                  |
                </span>

                <div className="flex flex-col items-center">
                  <span
                    className={`font-black ${headerStatNumClass} ${
                      isSlot
                        ? 'text-[7.2px]'
                        : isCompact
                          ? 'text-[8.8px]'
                          : isClash
                            ? 'text-[10.2px]'
                            : isPack
                              ? 'text-[11.8px]'
                              : 'text-[14.5px]'
                    }`}
                  >
                    {atk}
                  </span>
                  <span
                    className={`font-bold ${headerStatLabelClass} uppercase ${
                      isSlot ? 'text-[3.5px]' : isCompact ? 'text-[3.9px]' : 'text-[4.8px]'
                    }`}
                  >
                    ATK
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className={`font-bold ${isLegendary ? 'text-[#18181B]/40' : 'text-white/45'} ${isSlot ? 'text-[6.5px]' : 'text-[8px]'}`}
                >
                  |
                </span>

                <div className="flex flex-col items-center">
                  <span
                    className={`font-black ${
                      isWounded
                        ? 'text-[#FCA5A5]'
                        : isLegendary
                          ? 'text-[#18181B]'
                          : isShadow
                            ? 'text-[#FF2A5F]'
                            : isToxicCursed
                              ? 'text-[#A3E635]'
                              : 'text-[#FEF3C7]'
                    } ${
                      isSlot
                        ? 'text-[7.2px]'
                        : isCompact
                          ? 'text-[8.8px]'
                          : isClash
                            ? 'text-[10.2px]'
                            : isPack
                              ? 'text-[11.8px]'
                              : 'text-[14.5px]'
                    }`}
                  >
                    {displayHp}
                  </span>
                  <span
                    className={`font-bold ${headerStatLabelClass} uppercase ${
                      isSlot ? 'text-[3.5px]' : isCompact ? 'text-[3.9px]' : 'text-[4.8px]'
                    }`}
                  >
                    HP
                  </span>
                </div>
              </div>
            </div>

            {/* 2) DEEP RECESSED ART WINDOW WITH INNER BEVEL, AO SHADOW & DIAGONAL GLOSS */}
            <div
              className={`relative w-full overflow-hidden flex items-center justify-center bg-[#16111C] shrink-0 border border-[#141117] ${
                isSlot
                  ? 'h-[43px] rounded-[6px]'
                  : isHand6
                    ? 'h-[49px] rounded-[6px]'
                    : isHand
                      ? 'h-[64px] rounded-[7px]'
                      : isProjection
                        ? 'h-[60px] rounded-[7px]'
                        : isClash
                          ? 'h-[78px] rounded-[8px]'
                          : isPack
                            ? 'h-[102px] rounded-[9px]'
                            : isCarousel
                              ? 'h-[130px] rounded-[10px]'
                              : 'h-[150px] rounded-[11px]'
              }`}
              style={{
                boxShadow:
                  'inset 2px 2px 0 rgba(0, 0, 0, 0.82), inset -1px -1px 0 rgba(255, 255, 255, 0.16), 0 1px 0 rgba(255, 255, 255, 0.2)',
              }}
            >
              {/* Breathing atmospheric backdrop layer */}
              {lcaActive && (
                <div
                  aria-hidden="true"
                  className="lca-backdrop-breathe pointer-events-none absolute inset-0"
                  style={{
                    background: isShadow
                      ? 'radial-gradient(circle at 50% 42%, rgba(255,42,95,0.22), transparent 68%)'
                      : isMythic
                        ? 'radial-gradient(circle at 50% 40%, rgba(52,211,153,0.22), transparent 68%)'
                        : 'radial-gradient(circle at 50% 40%, rgba(255,255,255,0.18), transparent 68%)',
                    animationDelay: `${staggerDelaySec}s`,
                  }}
                />
              )}

              {/* Character SVG Illustration */}
              <div
                className={`w-full h-full transition-transform duration-200 ${
                  isShadow ? 'grayscale contrast-125' : ''
                } ${
                  livingState === 'idle'
                    ? 'animate-art-breathe'
                    : livingState === 'attack' || livingState === 'cast'
                      ? 'scale-[1.26] -translate-y-[2px]'
                      : livingState === 'hit'
                        ? 'scale-[1.12]'
                        : ''
                }`}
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

              {/* Subtle ectoplasm / drool drip overlay for Shadow/Monster motifs with Living Card Art */}
              {lcaActive && isShadowOrMonster && !isCompact && (
                <svg
                  viewBox="0 0 20 26"
                  fill="none"
                  aria-hidden="true"
                  className="lca-drool pointer-events-none absolute bottom-[22%] right-[24%] z-20 w-2.5 h-3.5"
                  style={{ animationDelay: `${staggerDelaySec}s` }}
                >
                  <path
                    d="M10 1C10 1 3 11 3 16a7 7 0 0 0 14 0C17 11 10 1 10 1Z"
                    fill={isShadow ? '#FF2A5F' : '#A3E635'}
                    fillOpacity="0.88"
                    stroke="#09060E"
                    strokeWidth="1.5"
                  />
                </svg>
              )}

              {/* 0-5 Star Tier Faceted SVG Ornaments */}
              <CardStarOrnaments
                starTier={starTier}
                isShadow={isShadow}
                compact={isCompact || isClash}
                tiny={isSlot || isHand6}
                allowAnimate={isLarge || isPack || isClash}
              />

              {livingState === 'hit' && (
                <div
                  aria-hidden="true"
                  className="animate-art-hit-flash pointer-events-none absolute inset-0 z-25"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 48%, rgba(255, 255, 255, 0.92) 0%, rgba(239, 68, 68, 0.72) 55%, rgba(127, 29, 29, 0.85) 100%)',
                  }}
                />
              )}

              {/* Subtle Inner Glass Sheen (Brighter on Selected/Pack/Hero) */}
              <svg
                viewBox="0 0 100 70"
                preserveAspectRatio="none"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full z-10"
              >
                <polygon
                  points="0,0 76,0 26,44 0,30"
                  fill="#FFFFFF"
                  fillOpacity={selected ? 0.16 : isShadow ? 0.08 : 0.12}
                />
                <polygon
                  points="82,0 92,0 38,52 30,48"
                  fill="#FFFFFF"
                  fillOpacity={selected ? 0.09 : 0.05}
                />
              </svg>

              {/* Solid Crimson Wax-Seal Banner for Shadow Penalty */}
              {effectivePenaltyTag && (
                <div
                  className={`absolute top-1 right-1 z-20 flex items-center gap-0.5 rounded bg-gradient-to-b from-[#DC2626] via-[#991B1B] to-[#450A0A] border border-[#FECACA] font-black text-[#FFF1F2] leading-none whitespace-nowrap ${
                    isSlot
                      ? 'px-1 py-[1px] text-[4.2px]'
                      : isCompact
                        ? 'px-1 py-[1.5px] text-[4.8px]'
                        : isClash
                          ? 'px-1.5 py-[2.5px] text-[6px]'
                          : isPack
                            ? 'px-1.5 py-[3px] text-[6.5px]'
                            : 'px-2 py-1 text-[8px]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block rounded-full bg-[#FCA5A5] ${
                      isLarge ? 'w-1.5 h-1.5' : 'w-1 h-1'
                    }`}
                  />
                  {isPack ? `SPECIAL • ${effectivePenaltyTag}` : effectivePenaltyTag}
                </div>
              )}

              {/* Subtle "Living Art" Badge when unowned on focal Hero/Carousel/Pack cards */}
              {!livingCardArt && showLivingBadge && (
                <div
                  data-testid="living-art-badge"
                  className="absolute bottom-1 left-1 z-20 flex items-center gap-1 rounded-full bg-[#12092B]/92 border border-[#FDE047]/55 px-1.5 py-[2px] text-[6.5px] font-black tracking-wider text-[#FEF08A] uppercase leading-none whitespace-nowrap"
                >
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#FDE047]" aria-hidden="true" />
                  Living Art
                </div>
              )}
            </div>

            {/* 3) INSET BOTTOM ABILITY PLATE: Crisp Keyword Badge + Full Readable Effect Text */}
            <div
              className={`relative w-full flex-1 min-h-0 flex flex-col justify-center overflow-hidden ${
                isSlot
                  ? 'mt-[2px] px-1 py-[1px] rounded-[5px]'
                  : isHand6
                    ? 'mt-[2px] px-1 py-[1.5px] rounded-[5px]'
                    : isHand
                      ? 'mt-[2.5px] px-1.5 py-[2px] rounded-[6px]'
                      : isProjection
                        ? 'mt-[2px] px-1.5 py-[2.5px] rounded-[6px]'
                        : isClash
                          ? 'mt-1 px-1.5 py-[3px] rounded-[7px]'
                          : isPack
                            ? 'mt-1 px-2 py-1 rounded-[8px]'
                            : 'mt-1 px-2.5 py-1 rounded-[9px]'
              }`}
              style={{
                background: panelBg,
                borderTop: '1px solid rgba(4, 2, 12, 0.72)',
                borderBottom: '1px solid rgba(255, 255, 255, 0.14)',
                boxShadow:
                  'inset 1.5px 2px 0 rgba(0, 0, 0, 0.65), inset 0 -1px 0 rgba(255, 255, 255, 0.08)',
              }}
            >
              <div className="flex items-center justify-between gap-1 shrink-0">
                <div className="flex items-center gap-1 min-w-0">
                  <span
                    className={`inline-block font-black uppercase tracking-wider rounded-[3px] leading-none ${
                      isSlot
                        ? 'px-1 py-[1px] text-[4.4px]'
                        : isCompact
                          ? 'px-1 py-[1.5px] text-[5px]'
                          : isClash
                            ? 'px-1.5 py-[2px] text-[6.3px]'
                            : isPack
                              ? 'px-1.5 py-[2.5px] text-[6.8px]'
                              : 'px-2 py-[3px] text-[8.2px]'
                    }`}
                    style={{
                      backgroundColor: isShadow ? '#E4E4E7' : roleStyle.badgeBg,
                      color: isShadow ? '#09090B' : roleStyle.badgeText,
                    }}
                  >
                    {microTag}
                  </span>
                  {!isSlot && (
                    <span
                      data-testid="card-element-pill"
                      className={`inline-flex items-center font-black uppercase tracking-wide rounded-full leading-none shrink-0 ${
                        isCompact
                          ? 'px-1 py-[1px] text-[4.3px]'
                          : isClash
                            ? 'px-1.5 py-[1.5px] text-[5.4px]'
                            : isPack
                              ? 'px-1.5 py-[2px] text-[6px]'
                              : 'px-2 py-[2px] text-[6.8px]'
                      }`}
                      style={{
                        backgroundColor: elementMeta.bg,
                        color: elementMeta.color,
                        border: `1px solid ${elementMeta.border}`,
                      }}
                    >
                      {elementMeta.label}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {!isShadow && clampedUpgrade > 0 && !isSlot && (
                    <div
                      aria-label={`Upgrade level ${clampedUpgrade} of 5`}
                      className={`flex items-center ${isCompact ? 'gap-[1.5px]' : 'gap-[2.5px]'}`}
                    >
                      {[0, 1, 2, 3, 4].map((pipIdx) => (
                        <span
                          key={pipIdx}
                          className={`block rotate-45 ${
                            isCompact ? 'w-[2.5px] h-[2.5px]' : 'w-[4px] h-[4px]'
                          } ${
                            pipIdx < clampedUpgrade
                              ? 'bg-[#67E8F9] border border-[#FFFFFF]'
                              : 'bg-[#090D16] border border-[#475569]/70'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                  <span
                    className={`font-black uppercase tracking-wider shrink-0 ${
                      isSlot
                        ? 'text-[4.1px]'
                        : isCompact
                          ? 'text-[4.7px]'
                          : isClash
                            ? 'text-[5.5px]'
                            : 'text-[6.8px]'
                    } ${
                      isMythic || isLegendary
                        ? 'text-[#FDE68A]'
                        : isRare
                          ? 'text-[#BAE6FD]'
                          : isShadow
                            ? 'text-[#E4E4E7]'
                            : 'text-white/75'
                    }`}
                  >
                    {rarity}
                  </span>
                </div>
              </div>

              {/* Full readable 1-2 line effect text everywhere (zero truncate) */}
              <p
                className={`font-bold text-white/95 ${
                  isSlot
                    ? 'mt-[1px] text-[4.2px] leading-[1.04]'
                    : isHand6
                      ? 'mt-[1px] text-[5px] leading-[1.07]'
                      : isHand
                        ? 'mt-[1.5px] text-[5.8px] leading-[1.12]'
                        : isProjection
                          ? 'mt-[1.5px] text-[6px] leading-[1.12]'
                          : isClash
                            ? 'mt-0.5 text-[7.1px] leading-[1.16]'
                            : isPack
                              ? 'mt-0.5 text-[8.2px] leading-[1.18]'
                              : 'mt-1 text-[9.6px] leading-[1.22]'
                }`}
              >
                {effectText}
              </p>
            </div>
          </div>

          {/* 4) SEPARATED RECESSED HP TRAY + LIQUID PILL HP BAR (Cleanly separated from outer colored rim) */}
          <div
            className={`relative z-10 shrink-0 bg-[#15101B]/96 border-t border-white/14 ${
              isCompact ? 'mx-[1.5px] mb-[1.5px] rounded-b-[7px]' : 'mx-[2px] mb-[2px] rounded-b-[11px]'
            } ${
              showFooterBarMeta
                ? isLarge
                  ? 'px-2 pt-[4px] pb-[5px] flex flex-col gap-[3px]'
                  : isPack
                    ? 'px-1.5 pt-[3px] pb-[4px] flex flex-col gap-[2px]'
                    : 'px-1.5 pt-[2.5px] pb-[3.5px] flex flex-col gap-[2px]'
                : isSlot
                  ? 'px-1 py-[2px]'
                  : 'px-1.5 py-[2.5px]'
            }`}
            style={{
              boxShadow: 'inset 0 1px 0 rgba(255, 246, 233, 0.08)',
            }}
          >
            {showFooterBarMeta && (
              <div className="flex items-center justify-between leading-none tabular-nums">
                <span
                  key={supplyTickKey ?? 'supply-steady'}
                  data-testid="card-serial-supply"
                  className={`font-extrabold tracking-[0.11em] uppercase truncate ${
                    supplyTickKey ? 'animate-supply-tick text-[#FF8FA3]' : 'text-[#FFF6E9]/72'
                  } ${
                    isLarge ? 'text-[6.2px]' : isPack ? 'text-[5.2px]' : 'text-[4.5px]'
                  }`}
                >
                  {supplyLabel
                    ? `${serialCode} • ${supplyLabel}`
                    : isLarge
                      ? `${serialCode} · ONCHAIN`
                      : serialCode}
                </span>
                <span
                  className={`font-black ${
                    isLowHp || isWounded
                      ? 'text-[#FF8FA3]'
                      : isShadow
                        ? 'text-[#FFF6E9]'
                        : role === 'STRIKE'
                          ? 'text-[#FFD479]'
                          : role === 'GUARD'
                            ? 'text-[#9CE3FB]'
                            : 'text-[#A7F3D0]'
                  } ${isLarge ? 'text-[6.8px]' : isPack ? 'text-[5.8px]' : 'text-[5px]'}`}
                >
                  HP {displayHp}/{effectiveMaxHp}
                </span>
              </div>
            )}

            {/* Liquid Pill Capsule Well */}
            <div
              aria-label={`Card HP ${displayHp} of ${effectiveMaxHp}`}
              className={`relative w-full rounded-full bg-[#141117] overflow-hidden p-[1px] ${
                isLarge
                  ? 'h-[9px]'
                  : isPack || isClash
                    ? 'h-[8px]'
                    : isSlot
                      ? 'h-[6px]'
                      : 'h-[7px]'
              }`}
              style={{
                boxShadow:
                  'inset 0 1.5px 2px rgba(10, 7, 14, 0.94), inset 0 -0.5px 0 rgba(255, 246, 233, 0.14)',
              }}
            >
              {/* Liquid Fill Gradient */}
              <div
                className={`relative h-full w-full rounded-full overflow-hidden ${
                  isLowHp ? 'animate-liquid-warn' : ''
                }`}
                style={{
                  transform: `scaleX(${hpPct})`,
                  transformOrigin: 'left center',
                  transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                  background: isShattered
                    ? '#450A0A'
                    : isLowHp
                      ? 'linear-gradient(90deg, #6E1726 0%, #E03E52 50%, #FF8FA3 100%)'
                      : isShadow
                        ? 'linear-gradient(90deg, #3A3142 0%, #7C6E8C 52%, #FFF6E9 100%)'
                        : role === 'STRIKE'
                          ? 'linear-gradient(90deg, #A63B3A 0%, #F26B7A 48%, #FFD479 100%)'
                          : role === 'GUARD'
                            ? 'linear-gradient(90deg, #1E40AF 0%, #3B82F6 48%, #6BCBEF 100%)'
                            : 'linear-gradient(90deg, #5B21B6 0%, #A855F7 52%, #3DDC97 100%)',
                }}
              >
                {/* Tiny Solid Liquid Bubbles / Ripple Highlights */}
                {hpPct > 0.18 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[20%] left-[22%] w-[2px] h-[2px] rounded-full bg-white/60"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[45%] left-[54%] w-[2.5px] h-[1.5px] rounded-full bg-white/45"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[24%] left-[78%] w-[2px] h-[2px] rounded-full bg-white/55"
                    />
                  </>
                )}
              </div>

              {/* Bright Meniscus / Fill Tip */}
              {hpPct > 0.04 && !isShattered && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[1px] bottom-[1px] w-[2px] -translate-x-1/2 rounded-full bg-[#FFFFFF]"
                  style={{
                    left: `${Math.min(97, Math.max(4, Math.round(hpPct * 100)))}%`,
                    opacity: 0.92,
                  }}
                />
              )}

              {/* Top-Left Specular Glint */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[1px] left-[4%] w-[62%] h-[36%] rounded-full"
                style={{
                  background:
                    hpPct >= 0.99
                      ? 'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.04) 100%)'
                      : 'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, transparent 100%)',
                }}
              />
            </div>

            {/* Transient Draining Splash Micro-Burst & Floating -X HP */}
            {dropBurst && (
              <div
                key={dropBurst.key}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 -top-2 z-30 h-4"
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
    </div>
  );
};
