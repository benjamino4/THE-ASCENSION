import React, { useEffect, useRef, useState } from 'react';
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

const DieStampedBadge: React.FC<{
  label: string;
  value: number | string;
  tone: 'atk' | 'def' | 'hp' | 'hp-low';
  sizeClass: string;
  numClass: string;
  lblClass: string;
}> = ({ label, value, tone, sizeClass, numClass, lblClass }) => {
  const rimGradient =
    tone === 'atk'
      ? 'linear-gradient(145deg, #FCA5A5 0%, #E05252 48%, #7F1D1D 100%)'
      : tone === 'def'
        ? 'linear-gradient(145deg, #93C5FD 0%, #3B82F6 48%, #1E3A8A 100%)'
        : tone === 'hp-low'
          ? 'linear-gradient(145deg, #FCA5A5 0%, #F85149 48%, #7F1D1D 100%)'
          : 'linear-gradient(145deg, #86EFAC 0%, #22C55E 48%, #14532D 100%)';

  const coreBg =
    tone === 'atk'
      ? 'radial-gradient(circle at 32% 28%, #3A1216 0%, #1C080B 68%, #100406 100%)'
      : tone === 'def'
        ? 'radial-gradient(circle at 32% 28%, #132544 0%, #0B1529 68%, #070D1A 100%)'
        : tone === 'hp-low'
          ? 'radial-gradient(circle at 32% 28%, #3B1014 0%, #1F070A 68%, #120406 100%)'
          : 'radial-gradient(circle at 32% 28%, #0F2E1E 0%, #091B12 68%, #05100B 100%)';

  const numColor =
    tone === 'atk'
      ? '#FFFFFF'
      : tone === 'def'
        ? '#FFFFFF'
        : tone === 'hp-low'
          ? '#FECACA'
          : '#FFFFFF';

  const lblColor =
    tone === 'atk'
      ? '#FCA5A5'
      : tone === 'def'
        ? '#93C5FD'
        : tone === 'hp-low'
          ? '#FCA5A5'
          : '#86EFAC';

  return (
    <div
      className={`relative aspect-square rounded-full p-[1.5px] shrink-0 flex items-center justify-center ${sizeClass}`}
      style={{
        background: rimGradient,
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 2px 5px rgba(0, 0, 0, 0.78)',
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
  compact?: boolean;
  outerGlowColor?: string;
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

  // Dark metallic 2px beveled outer frame tinted by archetype color (crimson WARRIOR, emerald/steel WARDEN, violet/cyan MAGE)
  const chromeRimBg = selected
    ? 'linear-gradient(135deg, #ffffff 0%, #6ee7b7 30%, #22d3ee 65%, #f8fafc 100%)'
    : role === 'STRIKE'
      ? 'linear-gradient(145deg, rgba(254,202,202,0.85) 0%, #b91c1c 36%, #291118 68%, #ef4444 100%)'
      : role === 'GUARD'
        ? 'linear-gradient(145deg, rgba(167,243,208,0.85) 0%, #0f766e 36%, #1e293b 68%, #34d399 100%)'
        : 'linear-gradient(145deg, rgba(233,213,255,0.88) 0%, #7c3aed 38%, #0e7490 70%, #38bdf8 100%)';

  // Full-bleed edge-to-edge background canvas tinted by rarity / element
  const fullBleedCanvasBg = isShadow
    ? 'radial-gradient(ellipse 92% 60% at 50% 34%, rgba(225, 29, 72, 0.42) 0%, rgba(127, 29, 29, 0.16) 46%, transparent 72%), linear-gradient(170deg, #2d0d16 0%, #12080e 56%, #07060a 100%)'
    : isLegendary
      ? 'radial-gradient(ellipse 92% 60% at 50% 34%, rgba(250, 204, 21, 0.34) 0%, rgba(180, 83, 9, 0.18) 48%, transparent 74%), linear-gradient(170deg, #3c260d 0%, #191108 56%, #09070a 100%)'
      : isMythic
        ? 'radial-gradient(ellipse 92% 60% at 50% 34%, rgba(168, 85, 247, 0.42) 0%, rgba(88, 28, 135, 0.2) 48%, transparent 74%), linear-gradient(170deg, #2d1454 0%, #130926 56%, #080611 100%)'
        : isRare
          ? 'radial-gradient(ellipse 92% 60% at 50% 34%, rgba(56, 189, 248, 0.38) 0%, rgba(30, 64, 175, 0.2) 48%, transparent 74%), linear-gradient(170deg, #0d2b57 0%, #091731 56%, #060914 100%)'
          : role === 'STRIKE'
            ? 'radial-gradient(ellipse 92% 60% at 50% 34%, rgba(244, 63, 94, 0.38) 0%, rgba(159, 18, 57, 0.18) 48%, transparent 74%), linear-gradient(170deg, #360e16 0%, #17080d 56%, #09060a 100%)'
            : role === 'GUARD'
              ? 'radial-gradient(ellipse 92% 60% at 50% 34%, rgba(59, 130, 246, 0.36) 0%, rgba(30, 58, 138, 0.2) 48%, transparent 74%), linear-gradient(170deg, #0f2950 0%, #09162d 56%, #060913 100%)'
              : isToxicCursed
                ? 'radial-gradient(ellipse 92% 60% at 50% 34%, rgba(16, 185, 129, 0.36) 0%, rgba(6, 95, 70, 0.18) 48%, transparent 74%), linear-gradient(170deg, #0b2e24 0%, #071915 56%, #050a09 100%)'
                : isCelestialDivine
                  ? 'radial-gradient(ellipse 92% 60% at 50% 34%, rgba(244, 114, 182, 0.34) 0%, rgba(131, 24, 67, 0.16) 48%, transparent 74%), linear-gradient(170deg, #331428 0%, #160914 56%, #09060b 100%)'
                  : 'radial-gradient(ellipse 92% 60% at 50% 34%, rgba(148, 163, 184, 0.28) 0%, rgba(71, 85, 105, 0.12) 48%, transparent 74%), linear-gradient(170deg, #212838 0%, #10141f 56%, #07090f 100%)';

  const typeAccentColor = isShadow
    ? '#fda4af'
    : isLegendary
      ? '#fde68a'
      : isMythic
        ? '#d8b4fe'
        : isRare || role === 'GUARD'
          ? '#7dd3fc'
          : role === 'STRIKE'
            ? '#fda4af'
            : '#c4b5fd';

  const roundedClass = isLarge || isPack ? 'rounded-[12px]' : 'rounded-[10px]';
  const innerRoundedClass = isLarge || isPack ? 'rounded-[10px]' : 'rounded-[8px]';

  // Subtle ambient prismatic halo only on selected or focal high-rarity cards
  const haloGradient = isShadow
    ? 'linear-gradient(135deg, #f8fafc 0%, #f43f5e 48%, #94a3b8 100%)'
    : isMythic
      ? 'linear-gradient(135deg, #bae6fd 0%, #c084fc 50%, #f472b6 100%)'
      : isLegendary
        ? 'linear-gradient(135deg, #fef08a 0%, #f472b6 50%, #38bdf8 100%)'
        : 'linear-gradient(135deg, #e0f2fe 0%, #f472b6 50%, #fde047 100%)';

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
      data-tear-tier={tearTier ?? 'pristine'}
      data-card-hp={`${displayHp}/${effectiveMaxHp}`}
      onClick={handleCardTap}
      className={`relative ${outerSizeClass} transition-transform duration-150 ${selectedStateClass} ${criticalTiltClass} ${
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

      {/* 1. RAZOR-THIN 2px BRUSHED SILVER-CHROME HOLOGRAPHIC RIM */}
      <div
        className={`relative w-full h-full p-[2px] ${roundedClass} ${
          lcaActive && !isCompact ? 'lca-shudder' : ''
        }`}
        style={{
          ...(lcaActive && !isCompact ? { animationDelay: `${staggerDelaySec}s` } : {}),
          background: chromeRimBg,
          boxShadow: outerGlowColor
            ? `0 0 28px ${outerGlowColor}, 0 14px 32px rgba(0, 0, 0, 0.78)`
            : selected
              ? '0 2px 0 rgba(226, 232, 240, 0.78), 0 14px 28px rgba(0, 0, 0, 0.78)'
              : '0 1.5px 0 rgba(148, 163, 184, 0.52), 0 12px 24px rgba(0, 0, 0, 0.65)',
        }}
      >
        {/* 2. 100% FULL-BLEED ART CANVAS + 1px INNER HIGHLIGHT BORDER */}
        <div
          className={`relative w-full h-full overflow-hidden flex flex-col justify-between ${innerRoundedClass}`}
          style={{
            background: fullBleedCanvasBg,
            boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.35)',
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

          {/* Crisp subtle geometric starburst / foil facets behind full-bleed character (pure SVG, zero blur) */}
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

          {/* FULL-BLEED CHARACTER ILLUSTRATION (edge-to-edge, vertically poised above bottom scrim) */}
          <div
            className={`absolute inset-0 z-[2] flex items-center justify-center overflow-hidden transition-transform duration-200 ${
              isShadow ? 'contrast-125 saturate-110' : ''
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
          </div>

          {/* Subtle ectoplasm / energy drip overlay for Shadow/Monster motifs with Living Card Art */}
          {lcaActive && isShadowOrMonster && !isCompact && (
            <svg
              viewBox="0 0 20 26"
              fill="none"
              aria-hidden="true"
              className="lca-drool pointer-events-none absolute bottom-[34%] right-[22%] z-[4] w-2.5 h-3.5"
              style={{ animationDelay: `${staggerDelaySec}s` }}
            >
              <path
                d="M10 1C10 1 3 11 3 16a7 7 0 0 0 14 0C17 11 10 1 10 1Z"
                fill={isShadow ? '#FF2A5F' : '#34D399'}
                fillOpacity="0.88"
                stroke="#09060E"
                strokeWidth="1.4"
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

          {/* TOP DARK VIGNETTE (crisp title legibility over full-bleed art) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 z-[5] ${
              compact ? 'h-[22%]' : isLarge ? 'h-[30%]' : isPack || isClash ? 'h-[32%]' : 'h-[36%]'
            }`}
            style={{
              background: compact
                ? 'linear-gradient(180deg, rgba(0, 0, 0, 0.45) 0%, transparent 100%)'
                : 'linear-gradient(180deg, rgba(0, 0, 0, 0.75) 0%, rgba(0, 0, 0, 0.35) 58%, transparent 100%)',
            }}
          />

          {/* BOTTOM DARK SCRIM (floating ability text + stat badges over full-bleed art) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-[5] ${
              compact
                ? 'h-[34%]'
                : isSlot
                  ? 'h-[50%]'
                  : isHand6
                    ? 'h-[52%]'
                    : isHand || isProjection
                      ? 'h-[48%]'
                      : isClash
                        ? 'h-[46%]'
                        : 'h-[44%]'
            }`}
            style={{
              background: compact
                ? 'linear-gradient(0deg, rgba(9, 10, 15, 0.88) 0%, rgba(9, 10, 15, 0.35) 60%, transparent 100%)'
                : 'linear-gradient(0deg, rgba(9, 10, 15, 0.94) 0%, rgba(9, 10, 15, 0.75) 65%, transparent 100%)',
            }}
          />

          {/* Rich inner vignette for depth and border contrast */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[6]"
            style={{
              boxShadow: 'inset 0 0 18px rgba(0, 0, 0, 0.72)',
              borderRadius: 'inherit',
            }}
          />

          {/* 3. PRISMATIC IRIDESCENT HOLO FOIL SHEEN (Pure CSS, GPU translateX only) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-[200%] z-[8] will-change-transform"
            style={{
              backgroundImage:
                'linear-gradient(115deg, transparent 20%, rgba(56, 189, 248, 0.14) 38%, rgba(244, 114, 182, 0.14) 50%, rgba(250, 204, 21, 0.14) 62%, transparent 80%)',
              transform: selected ? 'translateX(16%)' : 'translateX(-16%)',
              opacity: selected ? 1 : isHoloFocal ? 0.78 : 0.48,
              transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease',
            }}
          />

          {/* Glossy Top-Left Glass Reflection Overlay + Crisp 1px Inner Highlight */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[9]"
            style={{
              background:
                'linear-gradient(135deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.05) 26%, transparent 45%)',
              boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.58)',
              borderRadius: 'inherit',
            }}
          />

          {showHalo && !animationsPaused && !isCompact && (
            <span
              aria-hidden="true"
              className="lg-card-shimmer pointer-events-none absolute inset-y-0 -left-1/3 w-[38%] z-[9]"
              style={{
                background:
                  'linear-gradient(108deg, transparent 15%, rgba(255, 255, 255, 0.22) 50%, transparent 85%)',
              }}
            />
          )}
          {tapSweepKey && (
            <span
              key={tapSweepKey}
              aria-hidden="true"
              className="animate-card-tap-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-[44%] z-[12]"
              style={{
                background:
                  'linear-gradient(108deg, transparent 10%, rgba(255, 255, 255, 0.34) 50%, transparent 90%)',
              }}
            />
          )}

          {/* Progressive Realistic Paper Tear Damage Overlay */}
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

          {/* Tear-Apart Destruction FX when Card HP hits 0 */}
          {isShattered && (
            <div
              aria-hidden="true"
              data-testid="card-tear-apart-fx"
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              <CardTearApartDestroyFx className="w-full h-full" />
            </div>
          )}

          {/* FLOATING TOP HEADER: Card Title + Rarity Diamond + Stars/Penalty (NO box/frame) */}
          <div
            className={`relative z-10 w-full shrink-0 flex flex-col ${
              compact
                ? 'px-1.5 pt-1.5'
                : isLarge
                  ? 'px-2.5 pt-2 gap-[3px]'
                  : isPack
                    ? 'px-2 pt-1.5 gap-[2px]'
                    : isClash
                      ? 'px-1.5 pt-1.5 gap-[2px]'
                      : isHand || isProjection
                        ? 'px-1.5 pt-1 gap-[1.5px]'
                        : 'px-1 pt-1 gap-[1px]'
            }`}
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
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0 flex-1 flex flex-col">
                    <p
                      className={`font-extrabold tracking-tight text-white leading-[1.1] ${
                        isHand
                          ? 'text-[11px] line-clamp-2'
                          : isHand6
                            ? 'text-[8.2px] line-clamp-2'
                            : isSlot
                              ? 'text-[9.2px] line-clamp-2'
                              : isProjection
                                ? 'text-[8.6px] truncate'
                                : isClash
                                  ? 'text-[9.8px] truncate'
                                  : isPack
                                    ? 'text-[11.5px] truncate'
                                    : isCarousel
                                      ? 'text-[13px] truncate'
                                      : 'text-[14.8px] truncate'
                      }`}
                      style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.98), 0 0 8px rgba(0, 0, 0, 0.75)' }}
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
                            className="block rotate-45 w-[3.5px] h-[3.5px] bg-[#7dd3fc] border border-white/80"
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

                {/* Subtle floating Penalty badge on Shadow cards (no heavy boxy clutter) */}
                {effectivePenaltyTag && (
                  <span
                    className={`self-start inline-flex items-center rounded-full bg-rose-600/90 border border-rose-200/70 font-bold uppercase tracking-wider text-white leading-none whitespace-nowrap ${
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
                    style={{ textShadow: '0 1px 1px rgba(0, 0, 0, 0.7)' }}
                  >
                    {effectivePenaltyTag}
                  </span>
                )}
              </>
            )}
          </div>

          {/* FLOATING BOTTOM CONTENT OVER SCRIM: Type Line + Ability Text + HP Gauge + Die-Stamped Stat Badges */}
          <div
            className={`relative z-10 w-full shrink-0 flex flex-col ${
              compact
                ? 'px-1.5 pb-1.5'
                : isLarge
                  ? 'px-2.5 pb-2 gap-[4px]'
                  : isPack
                    ? 'px-2 pb-1.5 gap-[3px]'
                    : isClash
                      ? 'px-1.5 pb-1.5 gap-[2.5px]'
                      : isHand || isProjection
                        ? 'px-1.5 pb-1.5 gap-[2px]'
                        : 'px-1 pb-1 gap-[1.5px]'
            }`}
          >
            {!compact && (
              <>
                {!livingCardArt && showLivingBadge && (
                  <div
                    data-testid="living-art-badge"
                    className="self-start inline-flex items-center gap-1 rounded-full bg-black/70 border border-amber-300/60 px-1.5 py-[2px] text-[6px] font-bold tracking-widest text-amber-200 uppercase leading-none whitespace-nowrap"
                  >
                    <span className="w-1.5 h-1.5 rotate-45 bg-amber-300" aria-hidden="true" />
                    Living Art
                  </div>
                )}

                {/* Crisp Role Pill Badge + Micro Type Line */}
                <div className="flex items-center justify-between gap-1 leading-none">
                  {isAnyHand || isSlot ? (
                    <div className="flex items-center justify-between gap-1 min-w-0 w-full">
                      <span
                        data-testid="card-role-pill"
                        className={`inline-flex items-center rounded-full border font-black uppercase tracking-[0.06em] leading-none shrink-0 ${
                          isSlot ? 'px-1.5 py-[2px] text-[6px]' : 'px-2 py-[2px] text-[6.8px]'
                        } ${
                          role === 'STRIKE'
                            ? 'bg-rose-500/35 border-rose-300/65 text-rose-50'
                            : role === 'GUARD'
                              ? 'bg-emerald-500/35 border-emerald-300/65 text-emerald-50'
                              : 'bg-violet-500/35 border-cyan-300/65 text-violet-50'
                        }`}
                      >
                        {roleStyle.subtitle}
                      </span>
                      <span
                        data-testid="card-element-pill"
                        className={`font-bold uppercase tracking-[0.05em] truncate ${
                          isSlot ? 'text-[5.2px]' : 'text-[6px]'
                        }`}
                        style={{
                          color: typeAccentColor,
                          textShadow: '0 1px 2px rgba(0, 0, 0, 0.95)',
                        }}
                      >
                        {microTag}
                      </span>
                    </div>
                  ) : (
                    <span
                      data-testid="card-element-pill"
                      className={`font-extrabold uppercase tracking-[0.08em] truncate ${
                        isProjection
                          ? 'text-[4.8px]'
                          : isClash
                            ? 'text-[5.2px]'
                            : isPack
                              ? 'text-[6px]'
                              : isCarousel
                                ? 'text-[7px]'
                                : 'text-[7.6px]'
                      }`}
                      style={{
                        color: typeAccentColor,
                        textShadow: '0 1px 2px rgba(0, 0, 0, 0.9)',
                      }}
                    >
                      {cardTypeLine}
                    </span>
                  )}

                  {!isSlot && !isAnyHand && (
                    <span
                      className={`font-bold uppercase tracking-[0.08em] text-white/65 shrink-0 ${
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

                {/* Floating Ability / Effect Text with dark backing pill for contrast over art */}
                {!isAnyHand && !isSlot && (
                  <p
                    className={`self-start font-semibold text-white/95 bg-[#0A0A0F]/85 border border-white/14 backdrop-blur-sm ${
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
                  className={`relative w-full rounded-full overflow-hidden bg-white/15 ${
                    isLarge ? 'h-[3.5px]' : isPack || isClash ? 'h-[3px]' : 'h-[2px]'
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
                          ? 'linear-gradient(90deg, #ef4444 0%, #fca5a5 100%)'
                          : isShadow
                            ? 'linear-gradient(90deg, #f43f5e 0%, #fda4af 100%)'
                            : isRare || role === 'GUARD'
                              ? 'linear-gradient(90deg, #38bdf8 0%, #bae6fd 100%)'
                              : 'linear-gradient(90deg, #10b981 0%, #fde047 100%)',
                    }}
                  />
                </div>
              </>
            )}

            {/* Bottom Stat Dock: High-Contrast Pill Badges (Crimson ATK, Emerald HP, Blue/Gold ARM) */}
            {isAnyHand || isSlot ? (
              <div
                data-testid="card-stat-rail"
                className="w-full grid grid-cols-3 gap-[3px] pt-[1.5px]"
              >
                <div
                  className="rounded-full py-[3px] px-1 flex flex-col items-center justify-center leading-none border border-rose-400/55"
                  style={{
                    background: 'linear-gradient(180deg, rgba(159, 18, 57, 0.78) 0%, rgba(76, 5, 25, 0.95) 100%)',
                    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.28)',
                  }}
                >
                  <span className={`font-black tabular-nums leading-none text-rose-50 ${isSlot ? 'text-[10px]' : isHand6 ? 'text-[8.5px]' : 'text-[11.5px]'}`}>
                    {atk}
                  </span>
                  <span className={`font-extrabold uppercase tracking-[0.06em] text-rose-200/90 leading-none mt-[1px] ${isSlot || isHand6 ? 'text-[4.8px]' : 'text-[5.4px]'}`}>
                    ATK
                  </span>
                </div>
                <div
                  className="rounded-full py-[3px] px-1 flex flex-col items-center justify-center leading-none border"
                  style={{
                    borderColor: isLowHp || isWounded ? 'rgba(251, 113, 133, 0.7)' : 'rgba(52, 211, 153, 0.55)',
                    background: isLowHp || isWounded
                      ? 'linear-gradient(180deg, rgba(190, 18, 60, 0.82) 0%, rgba(88, 12, 31, 0.95) 100%)'
                      : 'linear-gradient(180deg, rgba(6, 95, 70, 0.78) 0%, rgba(2, 44, 34, 0.95) 100%)',
                    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.28)',
                  }}
                >
                  <span className={`font-black tabular-nums leading-none ${isLowHp || isWounded ? 'text-rose-100' : 'text-emerald-50'} ${isSlot ? 'text-[10px]' : isHand6 ? 'text-[8.5px]' : 'text-[11.5px]'}`}>
                    {displayHp}
                  </span>
                  <span className={`font-extrabold uppercase tracking-[0.06em] leading-none mt-[1px] ${isLowHp || isWounded ? 'text-rose-200/90' : 'text-emerald-200/90'} ${isSlot || isHand6 ? 'text-[4.8px]' : 'text-[5.4px]'}`}>
                    HP
                  </span>
                </div>
                <div
                  className="rounded-full py-[3px] px-1 flex flex-col items-center justify-center leading-none border border-sky-400/55"
                  style={{
                    background: 'linear-gradient(180deg, rgba(3, 105, 161, 0.78) 0%, rgba(12, 45, 72, 0.95) 100%)',
                    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.28)',
                  }}
                >
                  <span className={`font-black tabular-nums leading-none text-sky-50 ${isSlot ? 'text-[10px]' : isHand6 ? 'text-[8.5px]' : 'text-[11.5px]'}`}>
                    {def}
                  </span>
                  <span className={`font-extrabold uppercase tracking-[0.06em] text-sky-200/90 leading-none mt-[1px] ${isSlot || isHand6 ? 'text-[4.8px]' : 'text-[5.4px]'}`}>
                    ARM
                  </span>
                </div>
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
                    label="DEF"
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
