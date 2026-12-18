import React from 'react';
import type { RoleSlot } from '../arenaEngine';
import type { CardRarity, CardSpecial } from '../gameState';
import { resolveCardMotif, type CardMotifKey } from './CardIllustrations';

export type SpiritAnimState = 'idle' | 'lunge' | 'guard' | 'cast' | 'hit' | 'shatter';

interface MotifVisualPalette {
  skin: string;
  shade: string;
  accent: string;
  eye: string;
  weaponGlow: string;
}

const MOTIF_PALETTES: Record<CardMotifKey, MotifVisualPalette> = {
  'brick-back-yama': { skin: '#DC2626', shade: '#7F1D1D', accent: '#FDBA74', eye: '#FEF08A', weaponGlow: '#F97316' },
  'fang-wolf-tie': { skin: '#475569', shade: '#1E293B', accent: '#EF4444', eye: '#FDE047', weaponGlow: '#F87171' },
  'tin-can-ronin': { skin: '#CBD5E1', shade: '#64748B', accent: '#D97706', eye: '#38BDF8', weaponGlow: '#F59E0B' },
  'grinning-ember-imp': { skin: '#F97316', shade: '#9A3412', accent: '#FACC15', eye: '#FEF9C3', weaponGlow: '#EF4444' },
  'blindfolded-axe-cat': { skin: '#8B5CF6', shade: '#4C1D95', accent: '#EC4899', eye: '#F43F5E', weaponGlow: '#FB7185' },
  'fridge-box-paladin': { skin: '#F1F5F9', shade: '#94A3B8', accent: '#38BDF8', eye: '#0EA5E9', weaponGlow: '#67E8F9' },
  'sleepy-chain-turtle': { skin: '#34D399', shade: '#065F46', accent: '#94A3B8', eye: '#FEF3C7', weaponGlow: '#2DD4BF' },
  'bubble-helm-diver': { skin: '#D97706', shade: '#78350F', accent: '#38BDF8', eye: '#E0F2FE', weaponGlow: '#38BDF8' },
  'goldfish-tank-guard': { skin: '#67E8F9', shade: '#0E7490', accent: '#FB923C', eye: '#1E293B', weaponGlow: '#22D3EE' },
  'two-headed-door-golem': { skin: '#A8A29E', shade: '#44403C', accent: '#F59E0B', eye: '#FDE047', weaponGlow: '#60A5FA' },
  'hoodie-void-kid': { skin: '#5B21B6', shade: '#2E1065', accent: '#A855F7', eye: '#FFFFFF', weaponGlow: '#C084FC' },
  'mask-selling-owl': { skin: '#B45309', shade: '#78350F', accent: '#F8FAFC', eye: '#EF4444', weaponGlow: '#E879F9' },
  'screaming-teapot-wizard': { skin: '#2563EB', shade: '#1E3A8A', accent: '#FDE047', eye: '#FFFFFF', weaponGlow: '#60A5FA' },
  'three-eyed-jelly': { skin: '#EC4899', shade: '#831843', accent: '#67E8F9', eye: '#FEF08A', weaponGlow: '#F472B6' },
  'static-tv-ghost': { skin: '#64748B', shade: '#1E293B', accent: '#22D3EE', eye: '#67E8F9', weaponGlow: '#A855F7' },
  'no-color-dog': { skin: '#E4E4E7', shade: '#3F3F46', accent: '#FFFFFF', eye: '#FFFFFF', weaponGlow: '#E4E4E7' },
  'paper-bag-phantom': { skin: '#D4D4D8', shade: '#52525B', accent: '#18181B', eye: '#FFFFFF', weaponGlow: '#A1A1AA' },
  'inverted-cat': { skin: '#27272A', shade: '#09090B', accent: '#F4F4F5', eye: '#FFFFFF', weaponGlow: '#E4E4E7' },
  'spiral-eye-mask': { skin: '#F4F4F5', shade: '#52525B', accent: '#18181B', eye: '#A855F7', weaponGlow: '#D4D4D8' },
  'cracked-statue': { skin: '#D6D3D1', shade: '#57534E', accent: '#A855F7', eye: '#E9D5FF', weaponGlow: '#C084FC' },
  'sprinkles-donut-monk': { skin: '#F472B6', shade: '#BE185D', accent: '#FDE047', eye: '#FFFFFF', weaponGlow: '#34D399' },
  'rubber-duck-reaper': { skin: '#FACC15', shade: '#A16207', accent: '#F97316', eye: '#EF4444', weaponGlow: '#A855F7' },
  'pocket-cactus-cowboy': { skin: '#22C55E', shade: '#15803D', accent: '#B45309', eye: '#FFFFFF', weaponGlow: '#F97316' },
  'sock-puppet-sorcerer': { skin: '#F97316', shade: '#9A3412', accent: '#38BDF8', eye: '#FFFFFF', weaponGlow: '#C084FC' },
  'bubble-tea-cyclops': { skin: '#DDD6FE', shade: '#7C3AED', accent: '#F472B6', eye: '#FFFFFF', weaponGlow: '#34D399' },
  'paperclip-crab': { skin: '#EF4444', shade: '#991B1B', accent: '#CBD5E1', eye: '#FEF08A', weaponGlow: '#FB923C' },
  'vending-machine-mimic': { skin: '#0284C7', shade: '#0C4A6E', accent: '#F43F5E', eye: '#FEF08A', weaponGlow: '#38BDF8' },
  'toilet-paper-mummy': { skin: '#F8FAFC', shade: '#94A3B8', accent: '#FBBF24', eye: '#FDE047', weaponGlow: '#67E8F9' },
  'traffic-cone-knight': { skin: '#F97316', shade: '#C2410C', accent: '#F8FAFC', eye: '#38BDF8', weaponGlow: '#38BDF8' },
  'alarm-clock-demon': { skin: '#DC2626', shade: '#7F1D1D', accent: '#FBBF24', eye: '#FEF08A', weaponGlow: '#F97316' },
};

const INK = '#09060E';

function renderMotifHead(motif: CardMotifKey, pal: MotifVisualPalette, isHit: boolean): React.ReactNode {
  const fillSkin = isHit ? '#FCA5A5' : pal.skin;
  const fillShade = isHit ? '#991B1B' : pal.shade;

  switch (motif) {
    case 'brick-back-yama':
      return (
        <g>
          <rect x="28" y="8" width="24" height="16" rx="3" fill="#9A3412" stroke={INK} strokeWidth="2.6" />
          <path d="M29 15 H51 M40 8 V24" stroke={INK} strokeWidth="1.6" />
          <path d="M24 12 L19 3 L30 9 Z M56 12 L61 3 L50 9 Z" fill="#FDE047" stroke={INK} strokeWidth="2.4" />
          <circle cx="40" cy="22" r="13" fill={fillSkin} stroke={INK} strokeWidth="3.2" />
          <path d="M30 22 A12 12 0 0 0 50 26 A13 13 0 0 1 30 22 Z" fill={fillShade} />
          <path d="M32 18 L38 20 L33 22 Z M48 18 L42 20 L47 22 Z" fill={pal.eye} stroke={INK} strokeWidth="1.4" />
          <path d="M33 27 Q40 31 47 27" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35 27 L36.5 24.5 L38 27 M42 27 L43.5 24.5 L45 27" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
        </g>
      );

    case 'fang-wolf-tie':
      return (
        <g>
          <path d="M26 17 L22 3 L34 11 Z M54 17 L58 3 L46 11 Z" fill={fillSkin} stroke={INK} strokeWidth="2.8" />
          <ellipse cx="40" cy="22" rx="14" ry="12" fill={fillSkin} stroke={INK} strokeWidth="3.2" />
          <ellipse cx="40" cy="26" rx="8" ry="5.5" fill="#CBD5E1" stroke={INK} strokeWidth="2.2" />
          <circle cx="40" cy="24" r="2.2" fill={INK} />
          <circle cx="33" cy="18" r="2.8" fill={pal.eye} stroke={INK} strokeWidth="1.4" />
          <circle cx="47" cy="18" r="2.4" fill={pal.eye} stroke={INK} strokeWidth="1.4" />
          <path d="M35 29 L37 32 L39 29 M41 29 L43 32 L45 29" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
        </g>
      );

    case 'tin-can-ronin':
      return (
        <g>
          <rect x="29" y="13" width="22" height="20" rx="3" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <path d="M29 19 H51 M29 26 H51" stroke={fillShade} strokeWidth="1.5" />
          <rect x="31" y="19.5" width="18" height="4.5" rx="2" fill="#0F172A" stroke={INK} strokeWidth="1.6" />
          <circle cx="42" cy="21.7" r="2" fill={pal.eye} />
          <path d="M18 15 L40 5 L62 15 Q40 18 18 15 Z" fill="#D97706" stroke={INK} strokeWidth="2.8" />
          <path d="M26 12 Q40 14 54 12" stroke="#FEF08A" strokeWidth="1.5" fill="none" />
        </g>
      );

    case 'grinning-ember-imp':
      return (
        <g>
          <path d="M29 13 Q24 3 33 7 Q38 1 41 9 Q48 2 52 13" fill="#FACC15" stroke={INK} strokeWidth="2.4" />
          <circle cx="40" cy="22" r="13" fill={fillSkin} stroke={INK} strokeWidth="3.2" />
          <circle cx="34" cy="18" r="2.6" fill="#FFFFFF" stroke={INK} strokeWidth="1.4" />
          <circle cx="46" cy="18" r="2.6" fill="#FFFFFF" stroke={INK} strokeWidth="1.4" />
          <path d="M31 24 Q40 33 49 24 Q40 27 31 24 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
          <path d="M35 25.5 V28.5 M40 26 V29.5 M45 25.5 V28.5" stroke={INK} strokeWidth="1.3" />
        </g>
      );

    case 'blindfolded-axe-cat':
      return (
        <g>
          <path d="M27 16 L24 4 L36 11 Z M53 16 L56 4 L44 11 Z" fill={fillSkin} stroke={INK} strokeWidth="2.8" />
          <circle cx="40" cy="22" r="13" fill={fillSkin} stroke={INK} strokeWidth="3.2" />
          <rect x="26" y="15" width="28" height="7.5" rx="2" fill="#E11D48" stroke={INK} strokeWidth="2.2" />
          <path d="M54 17 L61 14 L58 20 Z" fill="#E11D48" stroke={INK} strokeWidth="1.8" />
          <path d="M35 27 Q40 29 45 27" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M23 23 H28 M52 23 H57" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );

    case 'fridge-box-paladin':
      return (
        <g>
          <rect x="26" y="7" width="28" height="27" rx="4" fill={fillSkin} stroke={INK} strokeWidth="3.2" />
          <line x1="26" y1="17" x2="54" y2="17" stroke={INK} strokeWidth="2.2" />
          <rect x="47" y="10" width="3" height="5" rx="1" fill="#F59E0B" stroke={INK} strokeWidth="1.2" />
          <rect x="47" y="20" width="3" height="8" rx="1" fill="#F59E0B" stroke={INK} strokeWidth="1.2" />
          <circle cx="34" cy="22" r="2.6" fill={pal.eye} stroke={INK} strokeWidth="1.5" />
          <circle cx="42" cy="22" r="2.6" fill={pal.eye} stroke={INK} strokeWidth="1.5" />
          <rect x="30" y="10" width="5" height="4" rx="1" fill="#EF4444" stroke={INK} strokeWidth="1" />
        </g>
      );

    case 'sleepy-chain-turtle':
      return (
        <g>
          <path d="M25 22 Q40 6 55 22 Z" fill="#047857" stroke={INK} strokeWidth="3" />
          <ellipse cx="40" cy="24" rx="13.5" ry="9.5" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <path d="M31 22 H37 M43 22 H49" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="34" cy="23.5" r="1.4" fill={INK} />
          <circle cx="46" cy="23.5" r="1.4" fill={INK} />
          <ellipse cx="40" cy="28" rx="3" ry="1.8" fill="#064E3B" />
        </g>
      );

    case 'bubble-helm-diver':
      return (
        <g>
          <circle cx="40" cy="20" r="14.5" fill="#0EA5E9" fillOpacity="0.48" stroke="#D97706" strokeWidth="3.4" />
          <circle cx="40" cy="20" r="11" fill="#082F49" stroke={INK} strokeWidth="2" />
          <circle cx="35.5" cy="19.5" r="2.6" fill="#E0F2FE" />
          <circle cx="44.5" cy="19.5" r="2.6" fill="#E0F2FE" />
          <circle cx="33" cy="12" r="2" fill="#FFFFFF" fillOpacity="0.85" />
          <rect x="29" y="30" width="22" height="5" rx="2.5" fill="#B45309" stroke={INK} strokeWidth="2.2" />
        </g>
      );

    case 'goldfish-tank-guard':
      return (
        <g>
          <rect x="26" y="7" width="28" height="26" rx="4" fill="#0E7490" stroke={INK} strokeWidth="3.2" />
          <rect x="29" y="10" width="22" height="20" rx="2" fill="#A5F3FC" stroke={INK} strokeWidth="1.6" />
          <ellipse cx="40" cy="20" rx="5.5" ry="3.8" fill="#FB923C" stroke={INK} strokeWidth="1.6" />
          <path d="M45 20 L50 16.5 L49 23.5 Z" fill="#F97316" stroke={INK} strokeWidth="1.4" />
          <circle cx="37.5" cy="19" r="1.3" fill="#09060E" />
          <path d="M31 12 H42" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'two-headed-door-golem':
      return (
        <g>
          <rect x="25" y="10" width="30" height="24" rx="5" fill={fillShade} stroke={INK} strokeWidth="3" />
          <circle cx="33" cy="18" r="8" fill={fillSkin} stroke={INK} strokeWidth="2.6" />
          <circle cx="47" cy="18" r="8" fill={fillSkin} stroke={INK} strokeWidth="2.6" />
          <circle cx="31.5" cy="17" r="1.9" fill={pal.eye} stroke={INK} strokeWidth="1" />
          <circle cx="48.5" cy="17" r="1.9" fill={pal.eye} stroke={INK} strokeWidth="1" />
          <path d="M30 22 H36 M44 22 H50" stroke={INK} strokeWidth="2" />
        </g>
      );

    case 'hoodie-void-kid':
      return (
        <g>
          <path d="M23 30 Q23 6 40 5 Q57 6 57 30 Z" fill={fillSkin} stroke={INK} strokeWidth="3.2" />
          <ellipse cx="40" cy="21" rx="10" ry="10.5" fill="#090514" stroke={INK} strokeWidth="2.4" />
          <ellipse cx="35.5" cy="20" rx="2.4" ry="3.4" fill="#FFFFFF" />
          <ellipse cx="44.5" cy="20" rx="2.4" ry="3.4" fill="#FFFFFF" />
        </g>
      );

    case 'mask-selling-owl':
      return (
        <g>
          <path d="M26 15 L23 6 L34 11 Z M54 15 L57 6 L46 11 Z" fill={fillSkin} stroke={INK} strokeWidth="2.6" />
          <circle cx="40" cy="21" r="13" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <ellipse cx="40" cy="21" rx="9.5" ry="9" fill="#F8FAFC" stroke={INK} strokeWidth="2.4" />
          <circle cx="36" cy="19.5" r="2.2" fill="#EF4444" stroke={INK} strokeWidth="1.2" />
          <circle cx="44" cy="19.5" r="2.2" fill="#EF4444" stroke={INK} strokeWidth="1.2" />
          <path d="M38 24 L40 27 L42 24 Z" fill="#F59E0B" stroke={INK} strokeWidth="1.4" />
        </g>
      );

    case 'screaming-teapot-wizard':
      return (
        <g>
          <ellipse cx="40" cy="23" rx="13" ry="10.5" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <path d="M27 22 L19 16 L22 26 Z" fill={fillSkin} stroke={INK} strokeWidth="2.4" />
          <path d="M53 19 Q60 19 59 25 Q58 29 52 28" fill="none" stroke={fillSkin} strokeWidth="3.2" />
          <path d="M24 14 L40 3 L56 14 Z" fill="#4C1D95" stroke={INK} strokeWidth="2.8" />
          <circle cx="35" cy="20" r="2.4" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
          <circle cx="45" cy="20" r="2.4" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
          <ellipse cx="40" cy="27" rx="3.4" ry="4" fill="#09060E" />
        </g>
      );

    case 'three-eyed-jelly':
      return (
        <g>
          <path d="M24 25 Q24 7 40 7 Q56 7 56 25 Q48 29 40 25 Q32 29 24 25 Z" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <circle cx="32.5" cy="19" r="2.6" fill="#FFFFFF" stroke={INK} strokeWidth="1.4" />
          <circle cx="40" cy="14" r="3" fill={pal.eye} stroke={INK} strokeWidth="1.5" />
          <circle cx="47.5" cy="19" r="2.6" fill="#FFFFFF" stroke={INK} strokeWidth="1.4" />
          <circle cx="40" cy="14" r="1.2" fill={INK} />
          <path d="M36 23 Q40 25.5 44 23" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );

    case 'static-tv-ghost':
      return (
        <g>
          <path d="M34 11 L27 3 M46 11 L53 3" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="24" y="10" width="32" height="23" rx="4" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <rect x="27.5" y="13.5" width="21" height="16" rx="2" fill="#090D16" stroke={INK} strokeWidth="1.8" />
          <path d="M31 19 L35 21 L31 23 M45 19 L41 21 L45 23" stroke="#67E8F9" strokeWidth="2" fill="none" />
          <path d="M33 26 H43" stroke="#22D3EE" strokeWidth="2" strokeDasharray="2 2" />
          <circle cx="52" cy="17" r="1.5" fill="#FDE047" />
        </g>
      );

    case 'no-color-dog':
    case 'paper-bag-phantom':
    case 'inverted-cat':
    case 'spiral-eye-mask':
    case 'cracked-statue':
      return (
        <g>
          {motif === 'paper-bag-phantom' ? (
            <rect x="26" y="8" width="28" height="26" rx="3" fill={fillSkin} stroke={INK} strokeWidth="3" />
          ) : motif === 'spiral-eye-mask' ? (
            <ellipse cx="40" cy="21" rx="12" ry="14" fill="#F4F4F5" stroke={INK} strokeWidth="3" />
          ) : (
            <>
              <path d="M27 16 L24 4 L35 11 Z M53 16 L56 4 L45 11 Z" fill={fillSkin} stroke={INK} strokeWidth="2.6" />
              <circle cx="40" cy="21" r="13" fill={fillSkin} stroke={INK} strokeWidth="3" />
            </>
          )}
          <path d="M38 9 L42 18 L37 28" stroke="#A855F7" strokeWidth="1.8" fill="none" />
          <circle cx="34.5" cy="19" r="3" fill={motif === 'inverted-cat' ? '#FFFFFF' : '#09090B'} stroke={INK} strokeWidth="1.4" />
          <circle cx="45.5" cy="19" r="3" fill={motif === 'inverted-cat' ? '#FFFFFF' : '#09090B'} stroke={INK} strokeWidth="1.4" />
          <circle cx="34.5" cy="19" r="1.2" fill={pal.eye} />
          <circle cx="45.5" cy="19" r="1.2" fill={pal.eye} />
          <path d="M34 26 H46" stroke={INK} strokeWidth="2.2" strokeDasharray="3 2" />
        </g>
      );

    case 'sprinkles-donut-monk':
      return (
        <g>
          <circle cx="40" cy="21" r="14" fill="#FDE68A" stroke={INK} strokeWidth="3" />
          <path d="M27 19 Q31 10 40 9 Q49 10 53 19 Q48 23 40 20 Q32 23 27 19 Z" fill="#F472B6" stroke={INK} strokeWidth="2" />
          <circle cx="40" cy="21" r="4.8" fill="#1E1B4B" stroke={INK} strokeWidth="2.2" />
          <line x1="32" y1="13" x2="35" y2="15" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <line x1="45" y1="12" x2="48" y2="14" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
          <circle cx="34" cy="23" r="1.8" fill="#09060E" />
          <circle cx="46" cy="23" r="1.8" fill="#09060E" />
        </g>
      );

    case 'rubber-duck-reaper':
      return (
        <g>
          <path d="M24 27 Q25 6 40 6 Q55 6 56 27 Z" fill="#18181B" stroke={INK} strokeWidth="3" />
          <circle cx="40" cy="21" r="10.5" fill={fillSkin} stroke={INK} strokeWidth="2.6" />
          <ellipse cx="40" cy="25" rx="6.5" ry="3.2" fill="#F97316" stroke={INK} strokeWidth="2" />
          <circle cx="35.5" cy="18.5" r="2.1" fill="#EF4444" stroke={INK} strokeWidth="1" />
          <circle cx="44.5" cy="18.5" r="2.1" fill="#EF4444" stroke={INK} strokeWidth="1" />
        </g>
      );

    case 'pocket-cactus-cowboy':
      return (
        <g>
          <rect x="29" y="13" width="22" height="20" rx="9" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <path d="M21 15 Q40 18 59 15 L52 12 L48 6 H32 L28 12 Z" fill="#92400E" stroke={INK} strokeWidth="2.6" />
          <circle cx="35" cy="21" r="2.2" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
          <circle cx="45" cy="21" r="2.2" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
          <path d="M35 27 H45" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'sock-puppet-sorcerer':
      return (
        <g>
          <path d="M27 31 V16 Q27 7 40 7 Q53 7 53 16 V31 Z" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <circle cx="34" cy="17" r="3.4" fill="#FFFFFF" stroke={INK} strokeWidth="1.8" />
          <circle cx="46" cy="16" r="2.8" fill="#38BDF8" stroke={INK} strokeWidth="1.8" />
          <path d="M33 25 Q40 31 47 25 Z" fill="#EF4444" stroke={INK} strokeWidth="2" />
        </g>
      );

    case 'bubble-tea-cyclops':
      return (
        <g>
          <rect x="38.5" y="2" width="4" height="10" rx="1" fill="#F472B6" stroke={INK} strokeWidth="1.8" />
          <path d="M28 12 H52 L49 33 H31 Z" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <ellipse cx="40" cy="12" rx="12" ry="3" fill="#FDE68A" stroke={INK} strokeWidth="2" />
          <circle cx="40" cy="21" r="5" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
          <circle cx="40" cy="21" r="2.2" fill={INK} />
          <circle cx="35" cy="30" r="2" fill="#18181B" />
          <circle cx="41" cy="30.5" r="2" fill="#18181B" />
          <circle cx="46" cy="29.5" r="2" fill="#18181B" />
        </g>
      );

    case 'paperclip-crab':
      return (
        <g>
          <ellipse cx="40" cy="23" rx="14" ry="10.5" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <path d="M34 14 V8 M46 14 V8" stroke={INK} strokeWidth="2.4" />
          <circle cx="34" cy="7" r="3" fill={pal.eye} stroke={INK} strokeWidth="1.8" />
          <circle cx="46" cy="7" r="3" fill={pal.eye} stroke={INK} strokeWidth="1.8" />
          <path d="M34 25 Q40 29 46 25" stroke={INK} strokeWidth="2.2" fill="none" />
        </g>
      );

    case 'vending-machine-mimic':
      return (
        <g>
          <rect x="26" y="7" width="28" height="27" rx="3" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <rect x="29" y="10" width="16" height="11" rx="1.5" fill="#0F172A" stroke={INK} strokeWidth="1.8" />
          <circle cx="34" cy="15.5" r="2.1" fill={pal.eye} />
          <circle cx="41" cy="15.5" r="2.1" fill={pal.eye} />
          <rect x="29" y="24" width="22" height="6" rx="1.5" fill="#1E293B" stroke={INK} strokeWidth="1.8" />
          <path d="M31 24 L33.5 27.5 L36 24 L38.5 27.5 L41 24 L43.5 27.5 L46 24" fill="#FFFFFF" />
        </g>
      );

    case 'toilet-paper-mummy':
      return (
        <g>
          <rect x="27" y="8" width="26" height="25" rx="8" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <rect x="28" y="16" width="24" height="7" fill="#0F172A" stroke={INK} strokeWidth="1.6" />
          <circle cx="35" cy="19.5" r="2.2" fill={pal.eye} />
          <circle cx="45" cy="19.5" r="2.2" fill={pal.eye} />
          <path d="M27 13 H53 M28 27 H52" stroke={fillShade} strokeWidth="1.6" />
        </g>
      );

    case 'traffic-cone-knight':
      return (
        <g>
          <path d="M25 32 L35 6 H45 L55 32 Z" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <polygon points="32,16 48,16 50,21 30,21" fill="#F8FAFC" stroke={INK} strokeWidth="1.8" />
          <rect x="31" y="22" width="18" height="6" rx="2" fill="#0F172A" stroke={INK} strokeWidth="1.8" />
          <circle cx="36" cy="25" r="1.8" fill={pal.eye} />
          <circle cx="44" cy="25" r="1.8" fill={pal.eye} />
        </g>
      );

    case 'alarm-clock-demon':
      return (
        <g>
          <circle cx="27" cy="11" r="5" fill="#FBBF24" stroke={INK} strokeWidth="2.4" />
          <circle cx="53" cy="11" r="5" fill="#FBBF24" stroke={INK} strokeWidth="2.4" />
          <circle cx="40" cy="22" r="12.5" fill={fillSkin} stroke={INK} strokeWidth="3" />
          <circle cx="40" cy="22" r="9" fill="#FEF2F2" stroke={INK} strokeWidth="2" />
          <path d="M40 22 V16 M40 22 L45 24" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M34 18 L38 20 M46 18 L42 20" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
  }
}

export const SpiritChibiSvg: React.FC<{
  name: string;
  rarity: CardRarity;
  special: CardSpecial;
  role: RoleSlot;
  side: 'PLAYER' | 'OPPONENT';
  animState?: SpiritAnimState;
  buffKind?: 'EMPOWER' | 'SHIELD' | null;
  className?: string;
}> = ({
  name,
  rarity,
  special,
  role,
  side,
  animState = 'idle',
  buffKind = null,
  className = 'w-[76px] h-[72px]',
}) => {
  const motif = resolveCardMotif(name, special, rarity);
  const pal = MOTIF_PALETTES[motif];
  const isHit = animState === 'hit';
  const isLunge = animState === 'lunge';
  const isGuard = animState === 'guard';
  const isCast = animState === 'cast';
  const isShadow = rarity === 'SHADOW';

  const bodyFill = isHit
    ? '#EF4444'
    : isShadow
      ? '#27272A'
      : role === 'WARRIOR'
        ? '#991B1B'
        : role === 'SENTINEL'
          ? '#1E3A8A'
          : '#4C1D95';

  const cloakTrim = isShadow
    ? '#E4E4E7'
    : role === 'WARRIOR'
      ? '#F97316'
      : role === 'SENTINEL'
        ? '#38BDF8'
        : '#C084FC';

  const facingTransform = side === 'OPPONENT' ? 'scale(-1, 1) translate(-80, 0)' : undefined;

  return (
    <svg
      viewBox="0 0 80 76"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Ground Oval Shadow Under Feet */}
      <ellipse cx="40" cy="68" rx="22" ry="5.5" fill="#030208" fillOpacity="0.82" />
      <ellipse
        cx="40"
        cy="68"
        rx="16"
        ry="3.2"
        fill={
          buffKind === 'EMPOWER'
            ? '#F97316'
            : buffKind === 'SHIELD'
              ? '#22D3EE'
              : cloakTrim
        }
        fillOpacity={isCast || isLunge || isGuard ? 0.55 : 0.22}
      />

      <g transform={facingTransform}>
        {/* Boots / Feet */}
        {role !== 'MAGE' && (
          <g>
            <ellipse cx="33" cy="63" rx="5.5" ry="3.5" fill="#18181B" stroke={INK} strokeWidth="2.4" />
            <ellipse cx="47" cy="63" rx="5.5" ry="3.5" fill="#18181B" stroke={INK} strokeWidth="2.4" />
          </g>
        )}

        {/* Chibi Body / Torso */}
        {role === 'MAGE' ? (
          <g>
            {/* Floating Mystic Robe */}
            <path
              d="M27 36 Q40 31 53 36 L58 60 Q48 56 40 62 Q32 56 22 60 Z"
              fill={bodyFill}
              stroke={INK}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M35 37 L40 54 L45 37" fill={cloakTrim} fillOpacity="0.45" stroke={INK} strokeWidth="1.6" />
          </g>
        ) : (
          <g>
            <rect x="27" y="34" width="26" height="24" rx="8" fill={bodyFill} stroke={INK} strokeWidth="3" />
            {/* Chest Belt & Buckle */}
            <rect x="27" y="45" width="26" height="5" fill="#18181B" stroke={INK} strokeWidth="1.6" />
            <rect x="37" y="44" width="6" height="7" rx="1.5" fill={cloakTrim} stroke={INK} strokeWidth="1.4" />
            {/* Pauldrons */}
            <circle cx="25" cy="39" r="5.5" fill={cloakTrim} stroke={INK} strokeWidth="2.5" />
            <circle cx="55" cy="39" r="5.5" fill={cloakTrim} stroke={INK} strokeWidth="2.5" />
          </g>
        )}

        {/* Character Head (Unique Per Card Motif) */}
        <g transform={isLunge ? 'translate(3, -1)' : isCast ? 'translate(0, -3)' : undefined}>
          {renderMotifHead(motif, pal, isHit)}
        </g>

        {/* Role Weapon / Shield / Orb */}
        {role === 'WARRIOR' && (
          <g
            transform={
              isLunge
                ? 'translate(4, -7) rotate(22 62 42)'
                : 'translate(0, 0) rotate(-8 62 44)'
            }
          >
            {/* Heavy Cleaver / Blade */}
            <rect x="58" y="39" width="4.5" height="16" rx="2" fill="#78350F" stroke={INK} strokeWidth="2" />
            <path
              d="M55 15 L69 21 L66 41 L55 39 Z"
              fill={isLunge ? '#FEF08A' : '#E2E8F0'}
              stroke={INK}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M62 19 L66 22 L64 38" stroke={pal.weaponGlow} strokeWidth="2" strokeLinecap="round" />
            <circle cx="56" cy="48" r="4" fill={pal.skin} stroke={INK} strokeWidth="2.2" />
          </g>
        )}

        {role === 'SENTINEL' && (
          <g transform={isGuard ? 'translate(3, -2) scale(1.06)' : undefined}>
            {/* Heavy Front Heater Shield */}
            <path
              d="M46 29 L68 32 L66 53 L57 64 L46 53 Z"
              fill={isGuard ? '#22D3EE' : '#0EA5E9'}
              stroke={INK}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M50 33 L64 35 L62.5 51 L57 59 L50 51 Z"
              fill="#082F49"
              stroke="#BAE6FD"
              strokeWidth="1.5"
            />
            <path d="M57 37 V54 M52 44 H62" stroke="#67E8F9" strokeWidth="2.2" strokeLinecap="round" />
            {/* Top-left specular glint */}
            <path d="M49 32 L54 32.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {role === 'MAGE' && (
          <g transform={isCast ? 'translate(2, -4)' : undefined}>
            {/* Rune Staff & Glowing Orb */}
            <line x1="60" y1="24" x2="57" y2="62" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
            <line x1="60" y1="24" x2="57" y2="62" stroke="#FDE68A" strokeWidth="1.4" strokeLinecap="round" />
            <circle
              cx="60"
              cy="20"
              r={isCast ? 9 : 6.5}
              fill={isCast ? '#FFFFFF' : pal.weaponGlow}
              stroke={INK}
              strokeWidth="2.4"
            />
            <circle cx="60" cy="20" r={isCast ? 5.2 : 3.4} fill={isCast ? '#C084FC' : '#FFFFFF'} />
            {isCast && (
              <circle
                cx="60"
                cy="20"
                r="13"
                stroke="#E9D5FF"
                strokeWidth="1.8"
                strokeDasharray="4 3"
              />
            )}
          </g>
        )}
      </g>
    </svg>
  );
};

export const SpiritFloatingBadge: React.FC<{
  name: string;
  role: RoleSlot;
  atk: number;
  def: number;
  currentHp: number;
  maxHp: number;
  defeated?: boolean;
  hitNow?: boolean;
  damageDelta?: number;
  buffLabel?: string | null;
  statusTags?: string[];
  compact?: boolean;
}> = ({
  name,
  role,
  atk,
  def,
  currentHp,
  maxHp,
  defeated = false,
  hitNow = false,
  damageDelta = 0,
  buffLabel = null,
  statusTags,
  compact = false,
}) => {
  const shortName = name.split(',')[0]!.replace(/^Shadow\s+/i, '');
  const ratio = maxHp > 0 ? Math.max(0, Math.min(1, currentHp / maxHp)) : 0;
  const roleBorder =
    defeated
      ? '#EF4444'
      : hitNow
        ? '#FFFFFF'
        : role === 'WARRIOR'
          ? '#F97316'
          : role === 'SENTINEL'
            ? '#38BDF8'
            : '#A855F7';
  const hpFill =
    ratio <= 0.34
      ? 'linear-gradient(90deg, #EF4444 0%, #FB7185 100%)'
      : ratio <= 0.65
        ? 'linear-gradient(90deg, #F59E0B 0%, #FDE047 100%)'
        : 'linear-gradient(90deg, #10B981 0%, #22D3EE 100%)';

  return (
    <div
      className={`relative flex flex-col items-center ${compact ? 'w-[96px]' : 'w-[104px]'} ${
        hitNow ? 'animate-card-hit-shake' : ''
      }`}
    >
      {/* Floating Buff Plaque Above Badge */}
      {buffLabel && (
        <span className="mb-0.5 rounded-full px-1.5 py-[1px] bg-[#1E1038] border border-[#E9D5FF] text-[5.5px] font-black tracking-wider text-[#FFFFFF] uppercase whitespace-nowrap">
          {buffLabel}
        </span>
      )}

      {/* Floating -X HP Damage Pop */}
      {hitNow && damageDelta > 0 && (
        <span
          className="pointer-events-none absolute -top-4 right-0 z-40 rounded-full px-1.5 py-[1px] bg-[#7F1D1D] border border-[#FCA5A5] text-[7.5px] font-black text-white tabular-nums animate-float-dmg"
        >
          -{damageDelta} HP
        </span>
      )}

      {/* Compact Floating Badge Capsule */}
      <div
        className={`w-full rounded-[9px] px-1.5 py-[3px] border ${
          hitNow ? 'bg-[#7F1D1D]/95' : 'bg-[#080612]/92'
        }`}
        style={{
          borderColor: roleBorder,
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.78)',
        }}
      >
        <div className="flex items-center justify-between gap-1 leading-none">
          <span className="text-[7px] font-black text-[#FFFFFF] truncate">
            {shortName}
          </span>
          <span
            className="text-[5.5px] font-black uppercase tracking-wider shrink-0"
            style={{ color: roleBorder }}
          >
            {role.slice(0, 3)}
          </span>
        </div>

        <div className="mt-[2px] flex items-center justify-between text-[6.3px] font-extrabold text-[#CBD5E1] tabular-nums leading-none">
          <span>
            <span className="text-[#7DD3FC]">D{def}</span>
            <span className="mx-[2px] text-white/30">|</span>
            <span className="text-[#FDBA74]">A{atk}</span>
          </span>
          <span className={defeated ? 'text-[#FCA5A5]' : 'text-[#FFFFFF]'}>
            {currentHp}/{maxHp}
          </span>
        </div>

        {/* Slim Liquid Individual HP Bar */}
        <div className="mt-[2px] relative h-[4px] w-full rounded-full bg-[#030207] border border-white/15 overflow-hidden">
          <div
            className="h-full rounded-full transition-transform duration-300 origin-left"
            style={{
              background: hpFill,
              transform: `scaleX(${ratio})`,
            }}
          />
        </div>
      </div>

      {statusTags && statusTags.length > 0 && (
        <div className="mt-[1.5px] flex items-center justify-center gap-0.5 max-w-full overflow-hidden">
          {statusTags.slice(0, 1).map((tag) => (
            <span
              key={tag}
              className="rounded px-1 py-[0.5px] bg-[#140B29] border border-white/20 text-[5px] font-black text-[#E2E8F0] uppercase whitespace-nowrap leading-none"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
