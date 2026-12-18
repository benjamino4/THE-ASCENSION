import React, { useEffect, useRef, useState } from 'react';
import {
  getCardDisplayHp,
  getCardEffectText,
  getCardRole,
  type CardFoilId,
  type CardRarity,
  type CardRole,
  type CardSpecial,
  type CardStarTier,
} from '../gameState';
import {
  CardArchetypeArt,
  CardRarityGem,
  CardShatterShardsSvg,
  WoundedCracksSvg,
} from '../icons';

export interface RpgCardProps {
  cardId?: string;
  name: string;
  rarity: CardRarity;
  atk: number;
  def: number;
  hp?: number;
  maxHp?: number;
  special: CardSpecial;
  penaltyTag?: string;
  mythicPenalty?: string;
  upgradeLevel?: number;
  starTier?: CardStarTier | number;
  artSourceName?: string;
  artMotifKey?: string;
  foil?: CardFoilId;
  size?: 'slot' | 'hand6' | 'hand' | 'projection' | 'clash' | 'pack' | 'carousel' | 'hero';
  selected?: boolean;
  drained?: boolean;
  suppressHalo?: boolean;
  livingState?: 'idle' | 'attack' | 'hit' | 'cast' | null;
  livingCardArt?: boolean;
  showLivingBadge?: boolean;
  animationsPaused?: boolean;
  interactiveTilt?: boolean;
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
      className={`absolute top-1 left-1 z-20 flex items-center rounded-md bg-[#060312]/88 border ${
        tiny ? 'px-[2.5px] py-[1px] gap-[0.5px]' : compact ? 'px-[3px] py-[1.5px] gap-[1px]' : 'px-1 py-[2px] gap-[1.5px]'
      }`}
      style={{
        borderColor: `${borderCol}88`,
        boxShadow: '1px 1.5px 0 rgba(2, 1, 7, 0.9)',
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
    metalTop: '#E2E8F0',
    metalMid: '#64748B',
    metalBot: '#1E293B',
    rimTop: 'rgba(226, 232, 240, 0.52)',
    rimBottom: 'rgba(15, 23, 42, 0.85)',
    accentHex: '#94A3B8',
    plateBg: 'linear-gradient(180deg, rgba(15,23,42,0.88) 0%, rgba(7,10,20,0.96) 100%)',
    textAccent: 'text-[#E2E8F0]',
    haloBg: 'linear-gradient(180deg, #E2E8F0 0%, #64748B 55%, #1E293B 100%)',
  },
  RARE: {
    metalTop: '#E0F2FE',
    metalMid: '#0EA5E9',
    metalBot: '#003B99',
    rimTop: 'rgba(165, 243, 252, 0.72)',
    rimBottom: 'rgba(12, 74, 110, 0.9)',
    accentHex: '#38BDF8',
    plateBg: 'linear-gradient(180deg, rgba(13,58,117,0.9) 0%, rgba(6,26,58,0.98) 100%)',
    textAccent: 'text-[#BAE6FD]',
    haloBg: 'linear-gradient(180deg, #BAE6FD 0%, #38BDF8 55%, #1E3A8A 100%)',
  },
  MYTHIC: {
    metalTop: '#E9D5FF',
    metalMid: '#9333EA',
    metalBot: '#3B0764',
    rimTop: 'rgba(233, 213, 255, 0.92)',
    rimBottom: '#3B0764',
    accentHex: '#34D399',
    plateBg: 'linear-gradient(180deg, rgba(88,28,135,0.92) 0%, rgba(28,7,54,0.98) 100%)',
    textAccent: 'text-[#34D399]',
    haloBg: 'linear-gradient(180deg, #E9D5FF 0%, #9333EA 55%, #34D399 100%)',
  },
  EPIC: {
    metalTop: '#E9D5FF',
    metalMid: '#9333EA',
    metalBot: '#3B0764',
    rimTop: 'rgba(233, 213, 255, 0.88)',
    rimBottom: '#3B0764',
    accentHex: '#34D399',
    plateBg: 'linear-gradient(180deg, rgba(88,28,135,0.92) 0%, rgba(28,7,54,0.98) 100%)',
    textAccent: 'text-[#E9D5FF]',
    haloBg: 'linear-gradient(180deg, #E9D5FF 0%, #9333EA 55%, #3B0764 100%)',
  },
  LEGENDARY: {
    metalTop: '#FDE68A',
    metalMid: '#F59E0B',
    metalBot: '#EA580C',
    rimTop: 'rgba(254, 243, 199, 0.96)',
    rimBottom: '#9A3412',
    accentHex: '#F59E0B',
    plateBg: 'linear-gradient(180deg, rgba(124,45,18,0.94) 0%, rgba(45,15,5,0.98) 100%)',
    textAccent: 'text-[#18181B]',
    haloBg: 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 55%, #EA580C 100%)',
  },
  SHADOW: {
    metalTop: '#F4F4F5',
    metalMid: '#27272A',
    metalBot: '#09090B',
    rimTop: 'rgba(244, 244, 245, 0.78)',
    rimBottom: '#09090B',
    accentHex: '#FF2A5F',
    plateBg: 'linear-gradient(180deg, rgba(24,24,27,0.96) 0%, rgba(9,9,11,0.99) 100%)',
    textAccent: 'text-[#F4F4F5]',
    haloBg: 'linear-gradient(180deg, #F4F4F5 0%, #FF2A5F 52%, #09090B 100%)',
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
    gradient: 'linear-gradient(155deg, #FB923C 0%, #EA580C 48%, #9A3412 100%)',
    panelBg: 'linear-gradient(180deg, rgba(114, 29, 10, 0.92) 0%, rgba(36, 9, 4, 0.98) 100%)',
    headerBg: 'linear-gradient(180deg, rgba(67, 16, 5, 0.56) 0%, rgba(124, 34, 12, 0.34) 100%)',
    badgeBg: '#FFEDD5',
    badgeText: '#7C2D12',
    borderTop: 'rgba(255, 237, 213, 0.78)',
    borderBot: '#571A08',
    haloGradient: 'linear-gradient(180deg, #FDBA74 0%, #F97316 55%, #9A3412 100%)',
    subtitle: 'WARRIOR',
  },
  GUARD: {
    gradient: 'linear-gradient(155deg, #0284C7 0%, #1E40AF 100%)',
    panelBg: 'linear-gradient(180deg, rgba(15, 38, 92, 0.95) 0%, rgba(7, 18, 48, 0.98) 100%)',
    headerBg: 'linear-gradient(180deg, rgba(8, 25, 68, 0.62) 0%, rgba(30, 64, 175, 0.36) 100%)',
    badgeBg: '#F0F9FF',
    badgeText: '#1E40AF',
    borderTop: 'rgba(224, 242, 254, 0.85)',
    borderBot: '#0F255E',
    haloGradient: 'linear-gradient(180deg, #7DD3FC 0%, #0284C7 55%, #1E40AF 100%)',
    subtitle: 'SENTINEL',
  },
  CHANNEL: {
    gradient: 'linear-gradient(155deg, #9333EA 0%, #581C87 60%, #3B0764 100%)',
    panelBg: 'linear-gradient(180deg, rgba(58, 12, 92, 0.95) 0%, rgba(22, 4, 42, 0.98) 100%)',
    headerBg: 'linear-gradient(180deg, rgba(34, 6, 60, 0.62) 0%, rgba(88, 28, 135, 0.38) 100%)',
    badgeBg: '#E9D5FF',
    badgeText: '#3B0764',
    borderTop: 'rgba(233, 213, 255, 0.85)',
    borderBot: '#290549',
    haloGradient: 'linear-gradient(180deg, #E9D5FF 0%, #9333EA 55%, #34D399 100%)',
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
  penaltyTag,
  mythicPenalty,
  upgradeLevel = 0,
  starTier = 0,
  artSourceName,
  artMotifKey,
  foil = 'none',
  size = 'hero',
  selected = false,
  drained = false,
  suppressHalo = false,
  livingState = null,
  livingCardArt = false,
  showLivingBadge = false,
  animationsPaused = false,
  interactiveTilt = false,
  className = '',
}) => {
  const isCommon = rarity === 'COMMON';
  const isRare = rarity === 'RARE';
  const isMythic = rarity === 'MYTHIC' || rarity === 'EPIC';
  const isShadow = rarity === 'SHADOW';
  const isLegendary = rarity === 'LEGENDARY';
  const effectiveFoil: CardFoilId = foil;
  const effectivePenaltyTag = penaltyTag ?? (isShadow ? 'FROZEN -20%' : undefined);

  const role = getCardRole(special);
  const roleStyle = ROLE_BODY_THEME[role];
  const microTag = getMicroSpecialTag(special);
  const effectText = getCardEffectText(special, rarity, mythicPenalty);
  const displayHp = getCardDisplayHp({ atk, def, hp });
  const effectiveMaxHp = typeof maxHp === 'number' && maxHp > 0 ? maxHp : displayHp;
  const hpPct = Math.max(0, Math.min(1, displayHp / Math.max(1, effectiveMaxHp)));
  const hpPctInt = Math.round(hpPct * 100);
  const showCracks = !drained && displayHp > 0 && hpPctInt <= 75;
  const isLowHp = !drained && displayHp > 0 && hpPctInt <= 30;
  const isWounded = (!drained && displayHp > 0 && hpPctInt <= 50) || (displayHp > 0 && displayHp <= 3);
  const isShattered = drained || displayHp <= 0;
  const shortName = name.split(',')[0] ?? name;
  const clampedUpgrade = Math.max(0, Math.min(5, upgradeLevel));
  const serialCode = formatOnchainSerial(artSourceName ?? name, cardId);

  const prevHpRef = useRef(displayHp);
  const [dropBurst, setDropBurst] = useState<{ delta: number; key: number; tipPct: number } | null>(null);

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
      ? '-translate-y-[12px] scale-[1.06] z-30'
      : 'opacity-98 hover:opacity-100 hover:-translate-y-[3px]'
    : isHand
      ? selected
        ? '-translate-y-[14px] scale-[1.06] z-30'
        : 'opacity-98 hover:opacity-100 hover:-translate-y-[4px]'
      : isCarousel
        ? selected
          ? '-translate-y-[3px]'
          : 'hover:-translate-y-[2px]'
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
    ? 'linear-gradient(155deg, #27272A 0%, #09090B 100%)'
    : isLegendary
      ? 'linear-gradient(155deg, #F59E0B 0%, #EA580C 100%)'
      : isMythic
        ? 'linear-gradient(155deg, #9333EA 0%, #581C87 60%, #3B0764 100%)'
        : role === 'GUARD'
          ? 'linear-gradient(155deg, #0284C7 0%, #1E40AF 100%)'
          : isToxicCursed
            ? 'linear-gradient(155deg, #059669 0%, #064E3B 100%)'
            : isCelestialDivine
              ? 'linear-gradient(155deg, #DB2777 0%, #831843 100%)'
              : roleStyle.gradient;

  const panelBg = isShadow
    ? 'linear-gradient(180deg, rgba(24,24,27,0.96) 0%, rgba(9,9,11,0.99) 100%)'
    : isLegendary
      ? 'linear-gradient(180deg, rgba(124,45,18,0.94) 0%, rgba(45,15,5,0.98) 100%)'
      : isMythic
        ? 'linear-gradient(180deg, rgba(88,28,135,0.94) 0%, rgba(28,7,54,0.98) 100%)'
        : isToxicCursed
          ? 'linear-gradient(180deg, rgba(6,78,59,0.94) 0%, rgba(2,44,34,0.98) 100%)'
          : isCelestialDivine
            ? 'linear-gradient(180deg, rgba(131,24,67,0.94) 0%, rgba(62,10,32,0.98) 100%)'
            : roleStyle.panelBg;

  const headerBg = isShadow
    ? 'linear-gradient(180deg, rgba(9,9,11,0.78) 0%, rgba(24,24,27,0.52) 100%)'
    : isLegendary
      ? 'linear-gradient(180deg, rgba(254,243,199,0.62) 0%, rgba(245,158,11,0.34) 100%)'
      : isToxicCursed
        ? 'linear-gradient(180deg, rgba(4,47,36,0.62) 0%, rgba(5,150,105,0.32) 100%)'
        : isCelestialDivine
          ? 'linear-gradient(180deg, rgba(80,7,36,0.56) 0%, rgba(219,39,119,0.32) 100%)'
          : roleStyle.headerBg;

  const roundedClass = isLarge || isPack ? 'rounded-[15px]' : isClash ? 'rounded-[13px]' : 'rounded-[11px]';

  const topRimColor = isWounded
    ? 'rgba(252, 165, 165, 0.92)'
    : isShadow
      ? 'rgba(244, 244, 245, 0.72)'
      : isMythic
        ? '#E9D5FF'
        : isLegendary
          ? '#FEF3C7'
          : isToxicCursed
            ? '#A3E635'
            : isCelestialDivine
              ? '#FDE68A'
              : roleStyle.borderTop;

  const bottomEdgeColor = isWounded
    ? '#7F1D1D'
    : isShadow
      ? '#09090B'
      : isLegendary
        ? '#9A3412'
        : isMythic
          ? '#3B0764'
          : isToxicCursed
            ? '#022C22'
            : isCelestialDivine
              ? '#500724'
              : roleStyle.borderBot;

  const haloGradient = isShadow
    ? 'linear-gradient(180deg, #F4F4F5 0%, #FF2A5F 52%, #09090B 100%)'
    : isMythic
      ? 'linear-gradient(180deg, #E9D5FF 0%, #9333EA 55%, #34D399 100%)'
      : isLegendary
        ? 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 55%, #EA580C 100%)'
        : isToxicCursed
          ? 'linear-gradient(180deg, #A3E635 0%, #059669 55%, #064E3B 100%)'
          : isCelestialDivine
            ? 'linear-gradient(180deg, #FDE68A 0%, #DB2777 55%, #831843 100%)'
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

  // Interactive 3D Tilt (clamped ±12deg via requestAnimationFrame, disabled when prefers-reduced-motion)
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const glintRef = useRef<HTMLDivElement | null>(null);
  const foilShiftRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);
  const [tapReact, setTapReact] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return () => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const applyTilt = (rx: number, ry: number, gx: number, gy: number, active: boolean) => {
    if (bodyRef.current) {
      bodyRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    }
    if (glintRef.current) {
      glintRef.current.style.transform = `translate3d(${gx.toFixed(1)}%, ${gy.toFixed(1)}%, 22px) rotate(24deg)`;
      glintRef.current.style.opacity = active ? '0.96' : interactiveTilt || lcaActive ? '0.45' : '0';
    }
    if (foilShiftRef.current) {
      foilShiftRef.current.style.transform = `translate3d(${(gx * -0.45).toFixed(1)}%, ${(gy * -0.45).toFixed(1)}%, 6px) scale(1.18)`;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveTilt || reducedMotionRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
    const rx = -ny * 12;
    const ry = nx * 12;
    const gx = nx * 92;
    const gy = ny * 26;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => applyTilt(rx, ry, gx, gy, true));
  };

  const handlePointerLeave = () => {
    if (!interactiveTilt) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => applyTilt(0, 0, 0, 0, false));
  };

  const handleCardTap = () => {
    if (!livingCardArt || animationsPaused || reducedMotionRef.current) return;
    setTapReact(false);
    requestAnimationFrame(() => {
      setTapReact(true);
      window.setTimeout(() => setTapReact(false), 480);
    });
  };

  const lcaActive = livingCardArt && !animationsPaused;

  return (
    <div
      ref={stageRef}
      onPointerMove={interactiveTilt ? handlePointerMove : undefined}
      onPointerLeave={interactiveTilt ? handlePointerLeave : undefined}
      onPointerCancel={interactiveTilt ? handlePointerLeave : undefined}
      onClick={livingCardArt ? handleCardTap : undefined}
      className={`card-3d-stage relative ${outerSizeClass} transition-transform duration-150 ${selectedStateClass} ${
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

      {/* Clean Solid Glow Halo when Selected / Mythic-Legendary */}
      {showHalo && (
        <div
          aria-hidden="true"
          className={`animate-rarity-halo pointer-events-none absolute -inset-[2.5px] ${roundedClass}`}
          style={{ background: haloGradient }}
        />
      )}

      <div
        ref={bodyRef}
        className={`card-3d-body rpg-foil-host block w-full h-full ${roundedClass} ${
          lcaActive && !isCompact ? 'lca-shudder' : ''
        }`}
        style={lcaActive && !isCompact ? { animationDelay: `${staggerDelaySec}s` } : undefined}
      >
        {/* Clean Solid-Color Borderless Collectible Card Body with 1px Top/Left Specular + 3px Dark Bottom Edge */}
        <div
          className={`relative w-full h-full flex flex-col justify-between overflow-hidden ${roundedClass}`}
          style={{
            background: cardBg,
            borderTop: `1px solid ${topRimColor}`,
            borderLeft: `1px solid ${topRimColor}`,
            borderRight: isCompact ? `2px solid ${bottomEdgeColor}` : `3px solid ${bottomEdgeColor}`,
            borderBottom: isCompact ? `2.5px solid ${bottomEdgeColor}` : `3px solid ${bottomEdgeColor}`,
            boxShadow:
              'inset 1px 1px 0 rgba(255, 255, 255, 0.34), inset -1.5px -1.5px 0 rgba(3, 1, 10, 0.48)',
          }}
        >
          {/* Subtle Inner Cardstock Micro-Grain & Directional Lighting (Zero Blur) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-[5] ${roundedClass}`}
            style={{
              backgroundImage:
                'repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.03) 0px, rgba(255, 255, 255, 0.03) 1px, transparent 1px, transparent 4px), linear-gradient(142deg, rgba(255, 255, 255, 0.14) 0%, transparent 44%, rgba(2, 1, 8, 0.32) 100%)',
            }}
          />

          {/* Pure CSS Rarity-Variant Holographic Foil Overlay (zero blur/WebGL, tilt-reactive transform) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-[24]">
            <div
              ref={foilShiftRef}
              className="rpg-foil-sheen"
              data-foil={effectiveFoil}
              data-rarity={isMythic ? 'MYTHIC' : isLegendary ? 'LEGENDARY' : isRare ? 'RARE' : isShadow ? 'SHADOW' : 'COMMON'}
              aria-hidden="true"
            />
          </div>
          {/* Diagonal Specular Foil Glint Polygon reacting to tilt angle */}
          <div
            ref={glintRef}
            aria-hidden="true"
            className={`card-3d-plane-3 pointer-events-none absolute -inset-y-10 left-[22%] w-[44%] z-[26] ${
              interactiveTilt || lcaActive ? 'opacity-45' : 'opacity-0'
            } ${lcaActive && !isCompact ? 'lca-foil-sweep' : ''}`}
            style={{
              background: isLegendary
                ? 'linear-gradient(90deg, transparent 0%, rgba(255,251,235,0.42) 40%, rgba(253,224,71,0.34) 55%, transparent 100%)'
                : isMythic
                  ? 'linear-gradient(90deg, transparent 0%, rgba(233,213,255,0.38) 38%, rgba(103,232,249,0.28) 54%, rgba(253,224,71,0.26) 66%, transparent 100%)'
                  : isRare
                    ? 'linear-gradient(90deg, transparent 0%, rgba(224,242,254,0.36) 44%, rgba(56,189,248,0.28) 58%, transparent 100%)'
                    : isShadow
                      ? 'linear-gradient(90deg, transparent 0%, rgba(244,244,245,0.28) 42%, rgba(255,42,95,0.24) 56%, transparent 100%)'
                      : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.22) 46%, transparent 100%)',
              transform: 'translate3d(0%, 0%, 22px) rotate(24deg)',
              animationDelay: `${staggerDelaySec}s`,
            }}
          />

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

          {/* Progressive Realistic Card Cracks Overlay (75% hairline, 50% branching, 25% jagged ember) */}
          {showCracks && (
            <div
              aria-hidden="true"
              data-testid="wounded-cracks"
              data-crack-tier={hpPctInt <= 25 ? 'critical' : hpPctInt <= 50 ? 'moderate' : 'hairline'}
              className="pointer-events-none absolute inset-0 z-25"
            >
              <WoundedCracksSvg hpPct={hpPctInt} className="w-full h-full" />
            </div>
          )}

          {/* Shatter Shard-Burst Polygon FX when Card HP hits 0 */}
          {isShattered && (
            <div
              aria-hidden="true"
              data-testid="card-shatter-fx"
              className="animate-shatter-burst pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              <CardShatterShardsSvg className="w-full h-full" />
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
            {/* 1) EMBOSSED RECESSED HEADER BAR (Plane 3): Name + Subtitle + Tucked Gem | DEF | ATK | HP */}
            <div
              className={`card-3d-plane-3 w-full flex items-center justify-between gap-1 shrink-0 ${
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
              className={`relative w-full overflow-hidden flex items-center justify-center bg-[#06040D] shrink-0 border border-[#030208] ${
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
              {/* Plane 1: Breathing atmospheric backdrop layer */}
              {lcaActive && (
                <div
                  aria-hidden="true"
                  className="card-3d-plane-1 lca-backdrop-breathe pointer-events-none absolute inset-0"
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

              {/* Plane 2: Character SVG Illustration */}
              <div
                className={`card-3d-plane-2 w-full h-full transition-transform duration-200 ${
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

          {/* 4) LIQUID PILL HP BAR + CLEAN NON-OVERLAPPING FOOTER */}
          <div
            className={`relative z-10 w-full shrink-0 bg-[#05030D]/95 border-t border-black/85 ${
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
          >
            {showFooterBarMeta && (
              <div className="flex items-center justify-between leading-none tabular-nums">
                <span
                  className={`font-extrabold tracking-[0.14em] uppercase text-white/55 ${
                    isLarge ? 'text-[6.2px]' : isPack ? 'text-[5.4px]' : 'text-[4.6px]'
                  }`}
                >
                  {isLarge ? `${serialCode} · ONCHAIN` : serialCode}
                </span>
                <span
                  className={`font-black ${
                    isLowHp || isWounded
                      ? 'text-[#FCA5A5]'
                      : isShadow
                        ? 'text-[#E4E4E7]'
                        : role === 'STRIKE'
                          ? 'text-[#FED7AA]'
                          : role === 'GUARD'
                            ? 'text-[#BAE6FD]'
                            : 'text-[#E9D5FF]'
                  } ${isLarge ? 'text-[6.8px]' : isPack ? 'text-[5.8px]' : 'text-[5px]'}`}
                >
                  HP {displayHp}/{effectiveMaxHp}
                </span>
              </div>
            )}

            {/* Liquid Pill Capsule Well */}
            <div
              aria-label={`Card HP ${displayHp} of ${effectiveMaxHp}`}
              className={`relative w-full rounded-full bg-[#030108] overflow-hidden p-[1px] ${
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
                  'inset 0 1.5px 2px rgba(0, 0, 0, 0.94), inset 0 -0.5px 0 rgba(255, 255, 255, 0.12)',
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
                      ? 'linear-gradient(90deg, #450A0A 0%, #B91C1C 45%, #EF4444 82%, #FCA5A5 100%)'
                      : isShadow
                        ? 'linear-gradient(90deg, #27272A 0%, #71717A 52%, #D4D4D8 86%, #FFFFFF 100%)'
                        : role === 'STRIKE'
                          ? 'linear-gradient(90deg, #7C2D12 0%, #EA580C 48%, #F97316 82%, #FDBA74 100%)'
                          : role === 'GUARD'
                            ? 'linear-gradient(90deg, #0C4A6E 0%, #0284C7 48%, #22D3EE 84%, #BAE6FD 100%)'
                            : 'linear-gradient(90deg, #4C1D95 0%, #7C3AED 48%, #A855F7 84%, #E9D5FF 100%)',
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
