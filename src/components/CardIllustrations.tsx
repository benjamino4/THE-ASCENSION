import React, { useId } from 'react';
import type { CardRarity, CardSpecial } from '../gameState';
import {
  ExtendedCardArtLayers,
  type ExtendedMotifKey,
} from './CardIllustrationsExtended';
import {
  NEW_20_MOTIF_SET,
  New20CardArtLayers,
  type New20MotifKey,
} from './CardIllustrationsNew20';

export type CoreMotifKey =
  | 'brick-back-yama'
  | 'fang-wolf-tie'
  | 'tin-can-ronin'
  | 'grinning-ember-imp'
  | 'blindfolded-axe-cat'
  | 'fridge-box-paladin'
  | 'sleepy-chain-turtle'
  | 'bubble-helm-diver'
  | 'goldfish-tank-guard'
  | 'two-headed-door-golem'
  | 'hoodie-void-kid'
  | 'mask-selling-owl'
  | 'screaming-teapot-wizard'
  | 'three-eyed-jelly'
  | 'static-tv-ghost'
  | 'no-color-dog'
  | 'paper-bag-phantom'
  | 'inverted-cat'
  | 'spiral-eye-mask'
  | 'cracked-statue';

export type CardMotifKey = CoreMotifKey | ExtendedMotifKey | New20MotifKey;

const EXTENDED_MOTIF_SET = new Set<string>([
  'sprinkles-donut-monk',
  'rubber-duck-reaper',
  'pocket-cactus-cowboy',
  'sock-puppet-sorcerer',
  'bubble-tea-cyclops',
  'paperclip-crab',
  'vending-machine-mimic',
  'toilet-paper-mummy',
  'traffic-cone-knight',
  'alarm-clock-demon',
]);

const EXACT_MOTIF_MAP: Record<string, CardMotifKey> = {
  // Primary 30 weird mascot cards
  'brick-back yama': 'brick-back-yama',
  'fang wolf in a tie': 'fang-wolf-tie',
  'tin-can ronin': 'tin-can-ronin',
  'grinning ember imp': 'grinning-ember-imp',
  'blindfolded axe cat': 'blindfolded-axe-cat',
  'fridge-box paladin': 'fridge-box-paladin',
  'sleepy chain turtle': 'sleepy-chain-turtle',
  'bubble-helm diver': 'bubble-helm-diver',
  'goldfish tank guard': 'goldfish-tank-guard',
  'two-headed door golem': 'two-headed-door-golem',
  'hoodie void kid': 'hoodie-void-kid',
  'mask-selling owl': 'mask-selling-owl',
  'screaming teapot wizard': 'screaming-teapot-wizard',
  'three-eyed jelly': 'three-eyed-jelly',
  'static tv ghost': 'static-tv-ghost',
  'no-color dog': 'no-color-dog',
  'paper-bag phantom': 'paper-bag-phantom',
  'inverted cat': 'inverted-cat',
  'spiral-eye mask': 'spiral-eye-mask',
  'cracked statue': 'cracked-statue',
  'sprinkles donut monk': 'sprinkles-donut-monk',
  'rubber duck reaper': 'rubber-duck-reaper',
  'pocket cactus cowboy': 'pocket-cactus-cowboy',
  'sock puppet sorcerer': 'sock-puppet-sorcerer',
  'bubble tea cyclops': 'bubble-tea-cyclops',
  'paperclip crab': 'paperclip-crab',
  'vending-machine mimic': 'vending-machine-mimic',
  'toilet-paper mummy': 'toilet-paper-mummy',
  'traffic-cone knight': 'traffic-cone-knight',
  'alarm-clock demon': 'alarm-clock-demon',

  // Legacy card name backward compatibility for saved players/decks
  'igris, blood-red': 'no-color-dog',
  'steel fang wolf': 'fang-wolf-tie',
  'stormblade lancer': 'tin-can-ronin',
  'arcane phantom blade': 'blindfolded-axe-cat',
  'sovereign of ash': 'grinning-ember-imp',
  "ruler's authority": 'fridge-box-paladin',
  'ironclad sentry': 'sleepy-chain-turtle',
  'azure ward aegis': 'bubble-helm-diver',
  'tank, iron wall': 'paper-bag-phantom',
  'shadow tank, iron wall': 'paper-bag-phantom',
  'umbral syphon': 'hoodie-void-kid',
  'crimson elixir': 'screaming-teapot-wizard',
  'astral crown reaver': 'mask-selling-owl',
  'crimson fang': 'brick-back-yama',
  'ashen cleaver': 'tin-can-ronin',
  'dusk halberd': 'grinning-ember-imp',
  'abyssal aegis': 'goldfish-tank-guard',
  'iron bastion': 'sleepy-chain-turtle',
  'citadel titan': 'two-headed-door-golem',
  'runed rampart': 'bubble-helm-diver',
  'soul siphon': 'static-tv-ghost',
  'astral pulse': 'three-eyed-jelly',
  'void thief': 'mask-selling-owl',
  'sanguine vessel': 'screaming-teapot-wizard',
  'cobalt stormblade': 'tin-can-ronin',
  'glacier bulwark': 'bubble-helm-diver',
  'zephyr conduit': 'three-eyed-jelly',
  'tempest twin-edge': 'blindfolded-axe-cat',
  'azure tower shield': 'two-headed-door-golem',
  'mirage siphoner': 'mask-selling-owl',
  'skybreaker lance': 'brick-back-yama',
  'frostplate warden': 'goldfish-tank-guard',
  'tactician sigil': 'static-tv-ghost',
  'silver mendicant': 'screaming-teapot-wizard',
  'blood-fang cerberus': 'fang-wolf-tie',
  'obsidian ward': 'fridge-box-paladin',
  'crimson leech': 'static-tv-ghost',
  'scarlet reaver': 'blindfolded-axe-cat',
  'cinder bastion': 'sleepy-chain-turtle',
  'vex sovereign edge': 'hoodie-void-kid',
  'hellfire halberd': 'brick-back-yama',
  'abyssal sentinel': 'two-headed-door-golem',
  'blood altar': 'three-eyed-jelly',
  'rift executioner': 'grinning-ember-imp',
  'basalt guardian': 'goldfish-tank-guard',
  'hex binder': 'mask-selling-owl',
};

const SHADOW_MOTIF_SET = new Set<CardMotifKey>([
  'no-color-dog',
  'paper-bag-phantom',
  'inverted-cat',
  'spiral-eye-mask',
  'cracked-statue',
  'rubber-duck-reaper',
]);

const CORE_MOTIF_SET = new Set<string>([
  'brick-back-yama',
  'fang-wolf-tie',
  'tin-can-ronin',
  'grinning-ember-imp',
  'blindfolded-axe-cat',
  'fridge-box-paladin',
  'sleepy-chain-turtle',
  'bubble-helm-diver',
  'goldfish-tank-guard',
  'two-headed-door-golem',
  'hoodie-void-kid',
  'mask-selling-owl',
  'screaming-teapot-wizard',
  'three-eyed-jelly',
  'static-tv-ghost',
  'no-color-dog',
  'paper-bag-phantom',
  'inverted-cat',
  'spiral-eye-mask',
  'cracked-statue',
]);

export function resolveCardMotif(
  name: string,
  special: CardSpecial,
  rarity?: CardRarity,
  artMotifKey?: string,
): CardMotifKey {
  if (
    artMotifKey &&
    (CORE_MOTIF_SET.has(artMotifKey) ||
      EXTENDED_MOTIF_SET.has(artMotifKey) ||
      NEW_20_MOTIF_SET.has(artMotifKey))
  ) {
    return artMotifKey as CardMotifKey;
  }

  const clean = name.trim().toLowerCase().replace(/^shadow\s+/, '');
  const exact = EXACT_MOTIF_MAP[clean];
  if (exact) {
    if (rarity === 'SHADOW' && !SHADOW_MOTIF_SET.has(exact)) {
      if (exact === 'brick-back-yama') return 'no-color-dog';
      if (exact === 'blindfolded-axe-cat') return 'inverted-cat';
      if (exact === 'mask-selling-owl' || exact === 'hoodie-void-kid') return 'spiral-eye-mask';
      if (exact === 'two-headed-door-golem' || exact === 'fridge-box-paladin') return 'cracked-statue';
      if (exact === 'bubble-helm-diver' || exact === 'goldfish-tank-guard') return 'rubber-duck-reaper';
      return 'paper-bag-phantom';
    }
    return exact;
  }

  if (clean.includes('donut') || clean.includes('sprinkle')) return 'sprinkles-donut-monk';
  if (clean.includes('duck') || clean.includes('reaper')) return 'rubber-duck-reaper';
  if (clean.includes('cactus') || clean.includes('cowboy')) return 'pocket-cactus-cowboy';
  if (clean.includes('sock') || clean.includes('puppet')) return 'sock-puppet-sorcerer';
  if (clean.includes('boba') || clean.includes('bubble tea') || clean.includes('cyclops')) return 'bubble-tea-cyclops';
  if (clean.includes('paperclip') || clean.includes('crab')) return 'paperclip-crab';
  if (clean.includes('vending') || clean.includes('mimic')) return 'vending-machine-mimic';
  if (clean.includes('toilet') || clean.includes('mummy')) return 'toilet-paper-mummy';
  if (clean.includes('traffic') || clean.includes('cone')) return 'traffic-cone-knight';
  if (clean.includes('alarm') || clean.includes('clock')) return 'alarm-clock-demon';
  if (clean.includes('yama') || clean.includes('brick')) return 'brick-back-yama';
  if (clean.includes('wolf') || clean.includes('tie')) return 'fang-wolf-tie';
  if (clean.includes('tin') || clean.includes('ronin')) return 'tin-can-ronin';
  if (clean.includes('imp') || clean.includes('ember')) return 'grinning-ember-imp';
  if (clean.includes('blindfold') || clean.includes('axe')) return 'blindfolded-axe-cat';
  if (clean.includes('fridge')) return 'fridge-box-paladin';
  if (clean.includes('turtle') || clean.includes('chain')) return 'sleepy-chain-turtle';
  if (clean.includes('diver') || clean.includes('bubble')) return 'bubble-helm-diver';
  if (clean.includes('goldfish') || clean.includes('bowl')) return 'goldfish-tank-guard';
  if (clean.includes('door')) return 'two-headed-door-golem';
  if (clean.includes('hoodie') || clean.includes('kid')) return 'hoodie-void-kid';
  if (clean.includes('owl') || clean.includes('mask-selling')) return 'mask-selling-owl';
  if (clean.includes('teapot')) return 'screaming-teapot-wizard';
  if (clean.includes('jelly') || clean.includes('three-eyed')) return 'three-eyed-jelly';
  if (clean.includes('tv') || clean.includes('static')) return 'static-tv-ghost';
  if (clean.includes('no-color') || clean.includes('dog')) return 'no-color-dog';
  if (clean.includes('paper') || clean.includes('bag')) return 'paper-bag-phantom';
  if (clean.includes('inverted') || clean.includes('cat')) return 'inverted-cat';
  if (clean.includes('spiral')) return 'spiral-eye-mask';
  if (clean.includes('statue') || clean.includes('cracked')) return 'cracked-statue';

  if (rarity === 'SHADOW') {
    if (special === 'Shield') return 'paper-bag-phantom';
    if (special === 'Pierce') return 'inverted-cat';
    if (special === 'Drain' || special === 'Steal') return 'spiral-eye-mask';
    if (special === 'Heal') return 'cracked-statue';
    return 'no-color-dog';
  }
  if (special === 'Pierce') return 'tin-can-ronin';
  if (special === 'Double Attack') return 'grinning-ember-imp';
  if (special === 'Shield') return 'fridge-box-paladin';
  if (special === 'Heal') return 'screaming-teapot-wizard';
  if (special === 'Drain') return 'hoodie-void-kid';
  return 'mask-selling-owl';
}

const INK = '#09060E';

const LidCover: React.FC<{
  living: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  lashCol?: string;
  delay?: string;
}> = ({ living, x, y, w, h, fill, lashCol = INK, delay }) => {
  if (!living) return null;
  return (
    <g className="lca-blink-lid lca-double-blink" style={delay ? { animationDelay: delay } : undefined}>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) * 0.35} fill={fill} stroke={lashCol} strokeWidth="2.4" />
      <line
        x1={x + 1}
        y1={y + h * 0.56}
        x2={x + w - 1}
        y2={y + h * 0.56}
        stroke={lashCol}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </g>
  );
};

export const CardVectorIllustration: React.FC<{
  name: string;
  special: CardSpecial;
  rarity: CardRarity;
  artMotifKey?: string;
  livingCardArt?: boolean;
  className?: string;
}> = React.memo(({ name, special, rarity, artMotifKey, livingCardArt = false, className = 'w-full h-full' }) => {
  const motif = resolveCardMotif(name, special, rarity, artMotifKey);
  const isShadow = rarity === 'SHADOW';
  const uid = useId().replace(/:/g, '');
  const pupilCls = livingCardArt ? 'lca-pupil' : undefined;
  const propCls = livingCardArt ? 'lca-prop lca-twitch' : undefined;
  const mouthACls = livingCardArt ? 'lca-mouth-a' : undefined;

  return (
    <svg viewBox="0 0 160 128" fill="none" className={`or-card-artwork-svg ${className}`} aria-hidden="true">
      <defs>
        <clipPath id={`clip-${uid}`}>
          <rect width="160" height="128" />
        </clipPath>
        <radialGradient id={`or-vig-${uid}`} cx="50%" cy="44%" r="64%">
          <stop offset="0%" stopColor="#F5E9D0" stopOpacity="0.06" />
          <stop offset="48%" stopColor="#120B1F" stopOpacity="0.28" />
          <stop offset="82%" stopColor="#07050B" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#050309" stopOpacity="0.92" />
        </radialGradient>
        <linearGradient id={`or-rim-${uid}`} x1="50%" y1="0%" x2="50%" y2="48%">
          <stop offset="0%" stopColor="#F5D77E" stopOpacity="0.26" />
          <stop offset="35%" stopColor="#D4AF37" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#clip-${uid})`}>
        {EXTENDED_MOTIF_SET.has(motif) && (
          <ExtendedCardArtLayers motif={motif as ExtendedMotifKey} livingCardArt={livingCardArt} />
        )}
        {NEW_20_MOTIF_SET.has(motif) && (
          <New20CardArtLayers motif={motif as New20MotifKey} livingCardArt={livingCardArt} />
        )}

        {/* 1. BRICK-BACK YAMA (WARRIOR) */}
        {motif === 'brick-back-yama' && (
          <>
            {/* 4-Layer Sunburst + Cracked Brick Masonry */}
            <rect width="160" height="128" fill="#EA580C" />
            <polygon points="80,52 0,0 38,0" fill="#FDE047" />
            <polygon points="80,52 66,0 98,0" fill="#FEF08A" />
            <polygon points="80,52 132,0 160,0 160,24" fill="#FDE047" />
            <polygon points="80,52 0,36 0,70" fill="#FACC15" />
            <polygon points="80,52 160,42 160,74" fill="#FACC15" />
            <circle cx="80" cy="52" r="44" fill="#FEF9C3" fillOpacity="0.18" />
            <rect x="0" y="70" width="160" height="58" fill="#B91C1C" stroke={INK} strokeWidth="4.2" />
            <rect x="0" y="106" width="160" height="22" fill="#7F1D1D" fillOpacity="0.45" />
            <path d="M0 89H160M0 107H160M28 70V89M80 70V89M132 70V89M54 89V107M106 89V107M28 107V128M124 107V128" stroke="#450A0A" strokeWidth="3.2" />
            {/* Wall Cracks & Moss Tuft + Grounding Shadow */}
            <polyline points="11,74 19,84 13,95 21,102" stroke="#450A0A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <polyline points="145,76 138,86 144,96" stroke="#450A0A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M6 126C6 116 14 114 18 122C22 115 28 118 26 126Z" fill="#65A30D" stroke={INK} strokeWidth="2.2" />
            <ellipse cx="80" cy="122" rx="56" ry="7" fill={INK} fillOpacity="0.58" />
            {/* Purple Puffer Vest Bust with Folds, Zipper, Pocket & Sticker Patch */}
            <path d="M26 128L34 74Q80 62 126 74L134 128Z" fill="#7C3AED" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
            <path d="M88 70L126 74L134 128H86Z" fill="#4C1D95" />
            <path d="M106 72L126 74L134 128H110Z" fill="#2E1065" fillOpacity="0.65" />
            <path d="M40 86H120M36 104H124" stroke={INK} strokeWidth="3.4" />
            <path d="M42 78Q58 84 72 80M44 96Q60 100 72 96" stroke="#C4B5FD" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <rect x="76" y="74" width="8" height="54" fill="#3B0764" stroke={INK} strokeWidth="2.8" />
            <circle cx="80" cy="82" r="2.2" fill="#FDE047" />
            {/* Stitched Pocket + Warning Sticker Patch on Vest */}
            <polygon points="46,89 60,87 58,100 44,100" fill="#FACC15" stroke={INK} strokeWidth="2.2" />
            <line x1="48" y1="94" x2="56" y2="93" stroke={INK} strokeWidth="2" />
            <rect x="94" y="106" width="22" height="16" rx="3" fill="#5B21B6" stroke={INK} strokeWidth="2.4" />
            {/* Goblin Ears (Notched + Earring) + Head + Deep Cel Shading */}
            <polygon points="44,44 16,22 28,40 20,45 36,60" fill="#84CC16" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
            <circle cx="26" cy="50" r="4" fill="none" stroke="#FACC15" strokeWidth="2.4" />
            <polygon points="116,44 144,22 124,60" fill="#65A30D" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
            <ellipse cx="80" cy="54" rx="34" ry="27" fill="#A3E635" stroke={INK} strokeWidth="5.4" />
            <path d="M84 28A34 27 0 0 1 114 54A34 27 0 0 1 82 81Z" fill="#4D7C0F" fillOpacity="0.54" />
            <path d="M98 34A34 27 0 0 1 114 54A34 27 0 0 1 94 78Z" fill="#365314" fillOpacity="0.46" />
            <path d="M50 48C50 38 60 32 70 32" stroke="#ECFCCB" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            {/* Gold Helmet with Rim Highlight, Rivets & Ruby Crest */}
            <path d="M44 46C46 20 114 20 116 46Z" fill="#FACC15" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M84 22C104 23 114 33 116 46H84Z" fill="#CA8A04" fillOpacity="0.55" />
            <path d="M53 36C61 24 80 24 86 28" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
            <circle cx="52" cy="40" r="2.2" fill={INK} />
            <circle cx="108" cy="40" r="2.2" fill={INK} />
            <rect x="74" y="13" width="12" height="12" rx="4" fill="#EF4444" stroke={INK} strokeWidth="3.8" />
            {/* Asymmetrical Wild Eyes + Brow + Snout + Fang Grin */}
            <circle cx="63" cy="50" r="10" fill="#FFFFFF" stroke={INK} strokeWidth="3.8" />
            <circle cx="96" cy="50" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="3.8" />
            <g className={pupilCls}>
              <circle cx="66" cy="50" r="3.8" fill={INK} />
              <circle cx="94" cy="50" r="3" fill={INK} />
              <circle cx="67.5" cy="48.5" r="1.4" fill="#FFFFFF" />
              <circle cx="95" cy="48.5" r="1.1" fill="#FFFFFF" />
            </g>
            <LidCover living={livingCardArt} x={52} y={39} w={22} h={22} fill="#A3E635" delay="0.2s" />
            <LidCover living={livingCardArt} x={87} y={41} w={18} h={18} fill="#65A30D" delay="0.2s" />
            <path d="M52 38L73 44M105 40L88 44" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
            <ellipse cx="80" cy="60" rx="8" ry="5" fill="#1E293B" stroke={INK} strokeWidth="3" />
            <ellipse cx="78" cy="58.5" rx="3" ry="1.5" fill="#94A3B8" />
            <g className={mouthACls}>
              <path d="M60 67Q80 80 100 67" fill="#450A0A" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
              <polygon points="66,69 70,76 74,70" fill="#FFFFFF" />
              <polygon points="86,70 89,76 94,69" fill="#FFFFFF" />
              <ellipse cx="80" cy="75" rx="6" ry="2.6" fill="#FB7185" />
            </g>
            {livingCardArt && (
              <g className="lca-mouth-b">
                <path d="M62 69Q80 77 98 67" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
                <polygon points="86,69 90,76 94,68" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
              </g>
            )}
            {/* Pointing Forearm + Wrist Wrap + Glowing Energy Spark */}
            <g className={propCls}>
              <path d="M108 112L122 82L134 52L144 56L136 90L148 94L138 116Z" fill="#A3E635" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
              <path d="M118 92L138 98" stroke="#F8FAFC" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M118 92L138 98" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 3" />
              <circle cx="139" cy="54" r="5.5" fill="#FEF08A" stroke={INK} strokeWidth="3" />
              <polygon points="148,38 151,45 157,47 151,50 148,57 146,50 141,47 146,45" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
            </g>
          </>
        )}

        {/* 2. FANG WOLF IN A TIE (WARRIOR) */}
        {motif === 'fang-wolf-tie' && (
          <>
            {/* 4-Layer Starburst + Ember Sparks Backdrop */}
            <rect width="160" height="128" fill="#991B1B" />
            <polygon points="80,4 102,32 136,16 128,50 156,74 126,96 140,128 20,128 34,96 4,74 32,50 24,16 58,32" fill="#EA580C" stroke={INK} strokeWidth="3.5" />
            <circle cx="80" cy="64" r="46" fill="#FACC15" stroke={INK} strokeWidth="3" />
            <circle cx="80" cy="64" r="34" fill="#FEF08A" fillOpacity="0.48" />
            <polygon points="16,24 22,18 20,28" fill="#FEF08A" stroke={INK} strokeWidth="1.8" />
            <polygon points="142,24 148,20 144,30" fill="#FEF08A" stroke={INK} strokeWidth="1.8" />
            <ellipse cx="80" cy="123" rx="54" ry="7" fill={INK} fillOpacity="0.6" />
            {/* Suit Jacket, Pinstripes, Lapel Pocket Square & Crooked Tie */}
            <path d="M36 128L48 90H112L124 128Z" fill="#1E293B" stroke={INK} strokeWidth="5" />
            <path d="M84 90H112L124 128H84Z" fill="#0F172A" fillOpacity="0.72" />
            <path d="M48 90L68 122M112 90L92 122" stroke="#64748B" strokeWidth="2.8" />
            <line x1="46" y1="106" x2="42" y2="128" stroke="#334155" strokeWidth="2" />
            <line x1="114" y1="106" x2="118" y2="128" stroke="#334155" strokeWidth="2" />
            <polygon points="96,108 106,102 108,112 96,112" fill="#F43F5E" stroke={INK} strokeWidth="2" />
            <polygon points="56,88 80,104 104,88 94,108 66,108" fill="#FFFFFF" stroke={INK} strokeWidth="3.8" />
            <polygon points="73,94 87,94 94,126 76,128 69,122" fill="#DC2626" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
            <line x1="74" y1="106" x2="88" y2="112" stroke="#FACC15" strokeWidth="4" />
            <line x1="73" y1="116" x2="90" y2="122" stroke="#FEF08A" strokeWidth="3" />
            <circle cx="102" cy="116" r="4" fill="#FACC15" stroke={INK} strokeWidth="2.2" />
            {/* Wolf Ears (Notched + Gold Ear-Ring) & Fur Tufts */}
            <polygon points="36,54 20,16 58,34" fill="#DC2626" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
            <polygon points="36,44 28,25 46,35" fill="#7F1D1D" />
            <polygon points="124,54 140,16 102,34" fill="#991B1B" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
            <circle cx="132" cy="36" r="3.8" fill="none" stroke="#FACC15" strokeWidth="2.4" />
            <path d="M34 62L46 28H114L126 62L108 98H52Z" fill="#EF4444" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
            <path d="M84 28H114L126 62L108 98H80Z" fill="#991B1B" fillOpacity="0.56" />
            <path d="M100 32H114L126 62L108 98H96Z" fill="#7F1D1D" fillOpacity="0.45" />
            <path d="M46 42L64 34" stroke="#FECACA" strokeWidth="4" strokeLinecap="round" />
            {/* Scar + Cheek Fur Folds + Crooked Crown */}
            <line x1="48" y1="36" x2="62" y2="66" stroke="#7F1D1D" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="51" y1="46" x2="59" y2="45" stroke="#7F1D1D" strokeWidth="2.2" />
            <polygon points="62,28 60,10 74,19 82,6 90,19 102,10 98,28" fill="#FACC15" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
            <circle cx="82" cy="20" r="2.8" fill="#38BDF8" stroke={INK} strokeWidth="1.6" />
            {/* Asymmetric Eyes + Wet Nose Specular + Snarling Jaws */}
            <polygon points="46,45 72,54 49,61" fill="#FFFFFF" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
            <polygon points="114,47 88,54 111,59" fill="#FFFFFF" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
            <g className={pupilCls}>
              <circle cx="58" cy="54" r="3.2" fill={INK} />
              <circle cx="101" cy="54" r="2.8" fill={INK} />
              <circle cx="59" cy="52.5" r="1.2" fill="#FFFFFF" />
            </g>
            <LidCover living={livingCardArt} x={45} y={45} w={27} h={17} fill="#EF4444" delay="0.6s" />
            <LidCover living={livingCardArt} x={88} y={46} w={26} h={15} fill="#991B1B" delay="0.6s" />
            <polygon points="72,62 88,62 80,72" fill={INK} />
            <ellipse cx="77" cy="64.5" rx="3" ry="1.4" fill="#94A3B8" />
            <g className={mouthACls}>
              <path d="M48 73Q80 65 112 73L104 94Q80 100 56 94Z" fill={INK} />
              <polygon points="54,73 61,88 68,74 75,89 80,73 86,89 93,74 99,88 106,73" fill="#FFFFFF" />
              <polygon points="62,94 68,83 75,95 85,95 92,83 98,94" fill="#F8FAFC" />
              <path d="M62 96C62 102 66 102 66 96Z" fill="#7DD3FC" stroke={INK} strokeWidth="1.8" />
            </g>
            {livingCardArt && (
              <g className="lca-mouth-b">
                <path d="M50 75Q80 71 110 75L103 91Q80 96 57 91Z" fill={INK} />
                <polygon points="56,75 63,87 70,76 80,75 90,76 97,87 104,75" fill="#FFFFFF" />
                <ellipse cx="80" cy="89" rx="10" ry="4" fill="#FB7185" />
              </g>
            )}
          </>
        )}

        {/* 3. TIN-CAN RONIN (WARRIOR) */}
        {motif === 'tin-can-ronin' && (
          <>
            {/* 4-Layer Diagonal Speed-Stripe Backdrop */}
            <rect width="160" height="128" fill="#EA580C" />
            <polygon points="0,0 44,0 24,128 0,128" fill="#C2410C" />
            <polygon points="74,0 112,0 92,128 54,128" fill="#FACC15" />
            <polygon points="84,0 98,0 78,128 64,128" fill="#FEF08A" />
            <polygon points="132,0 160,0 160,128 118,128" fill="#9A3412" />
            <ellipse cx="80" cy="122" rx="54" ry="7" fill={INK} fillOpacity="0.6" />
            {/* Twin Katana Blades with Hilt Guards & Clash Sparks */}
            <g className={propCls}>
              <path d="M14 26L58 60L70 50L34 8Q20 12 14 26Z" fill="#E2E8F0" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
              <path d="M22 20L54 48" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M108 114L146 68Q152 54 140 36L130 48L134 62L96 106Z" fill="#F8FAFC" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
              <line x1="94" y1="98" x2="108" y2="112" stroke="#FACC15" strokeWidth="4.5" strokeLinecap="round" />
            </g>
            {/* Dented Steel Can Body with Bandage, Welds & Rivets */}
            <rect x="44" y="34" width="72" height="94" rx="10" fill="#94A3B8" stroke={INK} strokeWidth="5.4" />
            <rect x="82" y="34" width="34" height="94" rx="6" fill="#475569" fillOpacity="0.68" />
            <rect x="98" y="34" width="18" height="94" rx="4" fill="#1E293B" fillOpacity="0.45" />
            <line x1="56" y1="36" x2="56" y2="126" stroke="#F1F5F9" strokeWidth="4" />
            <line x1="68" y1="84" x2="68" y2="126" stroke="#334155" strokeWidth="3.2" />
            <line x1="92" y1="84" x2="92" y2="126" stroke="#1E293B" strokeWidth="3.2" />
            {/* Dent + Red Soup Label Band & Cross Band-Aid */}
            <rect x="45" y="92" width="70" height="20" fill="#DC2626" stroke={INK} strokeWidth="2.8" />
            <line x1="54" y1="102" x2="106" y2="102" stroke="#FDE047" strokeWidth="2.6" strokeDasharray="8 4" />
            <rect x="64" y="74" width="28" height="10" rx="3" transform="rotate(-12 64 74)" fill="#FDE68A" stroke={INK} strokeWidth="2.6" />
            <line x1="74" y1="73" x2="82" y2="81" stroke="#B45309" strokeWidth="1.8" />
            {/* Pop-Top Can Lid with Pull-Ring & Jagged Teeth */}
            <ellipse cx="80" cy="36" rx="44" ry="12" fill="#CBD5E1" stroke={INK} strokeWidth="4.8" />
            <path d="M50 34Q80 41 110 34" stroke="#64748B" strokeWidth="2.4" fill="none" />
            <path d="M68 24V14H92V24" stroke={INK} strokeWidth="4.6" fill="none" strokeLinecap="round" />
            <path d="M68 24V14H92V24" stroke="#E2E8F0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            {/* Glowing Cyclops Visor with Scan Line & Rivets */}
            <rect x="52" y="51" width="56" height="16" rx="5" fill={INK} />
            <polygon points="58,55 102,55 96,63 64,63" fill="#FFFFFF" />
            <g className={pupilCls}>
              <circle cx="80" cy="59" r="4" fill="#FB923C" />
              <circle cx="79" cy="58" r="1.4" fill="#FEF08A" />
            </g>
            <LidCover living={livingCardArt} x={54} y={51} w={52} h={16} fill="#64748B" delay="1.1s" />
            <circle cx="49" cy="59" r="1.8" fill="#475569" />
            <circle cx="111" cy="59" r="1.8" fill="#475569" />
            {/* Flying Shards + Sparks */}
            <polygon points="18,88 32,78 30,98" fill="#CBD5E1" stroke={INK} strokeWidth="3.6" />
            <polygon points="134,20 150,14 146,30" fill="#E2E8F0" stroke={INK} strokeWidth="3.6" />
            <polygon points="124,96 144,92 138,108" fill="#94A3B8" stroke={INK} strokeWidth="3.6" />
            <polygon points="22,62 28,58 26,68" fill="#FEF08A" />
          </>
        )}

        {/* 4. GRINNING EMBER IMP (WARRIOR) */}
        {motif === 'grinning-ember-imp' && (
          <>
            {/* 4-Layer Comic Sunburst */}
            <rect width="160" height="128" fill="#B91C1C" />
            <polygon points="80,64 12,0 44,0" fill="#FACC15" />
            <polygon points="80,64 70,0 96,0" fill="#FEF08A" />
            <polygon points="80,64 124,0 156,0" fill="#FACC15" />
            <polygon points="80,64 160,34 160,64" fill="#F97316" />
            <polygon points="80,64 160,92 160,122" fill="#FACC15" />
            <polygon points="80,64 0,44 0,78" fill="#FACC15" />
            <polygon points="80,64 0,104 0,128 24,128" fill="#F97316" />
            <circle cx="76" cy="70" r="48" fill="#FDBA74" fillOpacity="0.22" />
            <ellipse cx="76" cy="122" rx="52" ry="7" fill={INK} fillOpacity="0.6" />
            {/* Ringed Imp Horns + Bat Ears */}
            <polygon points="34,66 16,48 36,48" fill="#EA580C" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <path d="M52 34C38 18 42 6 52 8C57 17 59 24 63 30Z" fill="#FEF08A" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
            <path d="M48 22L56 20M46 15L54 14" stroke={INK} strokeWidth="2.2" />
            <path d="M108 34C122 18 118 6 108 8C103 17 101 24 97 30Z" fill="#F59E0B" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
            {/* Round Imp Body + Deep Shading + Collar Bell + Scarf */}
            <ellipse cx="76" cy="76" rx="44" ry="43" fill="#FB923C" stroke={INK} strokeWidth="5.4" />
            <path d="M84 34A44 43 0 0 1 120 76A44 43 0 0 1 80 119Z" fill="#C2410C" fillOpacity="0.52" />
            <path d="M98 44A44 43 0 0 1 120 76A44 43 0 0 1 92 114Z" fill="#7C2D12" fillOpacity="0.4" />
            <path d="M46 52C52 42 66 38 74 40" stroke="#FFEDD5" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M44 108Q76 123 108 108" stroke="#7C2D12" strokeWidth="4.6" fill="none" />
            <circle cx="76" cy="116" r="6" fill="#FACC15" stroke={INK} strokeWidth="2.8" />
            <line x1="76" y1="116" x2="76" y2="120" stroke={INK} strokeWidth="2.2" />
            {/* Soot Freckles + Asymmetrical Manic Eyes */}
            <circle cx="46" cy="70" r="1.8" fill="#7C2D12" />
            <circle cx="51" cy="73" r="1.5" fill="#7C2D12" />
            <circle cx="58" cy="57" r="11" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <circle cx="94" cy="58" r="9.5" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <g className={pupilCls}>
              <circle cx="60" cy="57" r="4.2" fill={INK} />
              <circle cx="92" cy="58" r="3.6" fill={INK} />
              <circle cx="62" cy="55" r="1.5" fill="#FFFFFF" />
              <circle cx="93.5" cy="56" r="1.2" fill="#FFFFFF" />
            </g>
            <LidCover living={livingCardArt} x={46} y={45} w={24} h={24} fill="#FB923C" delay="0.4s" />
            <LidCover living={livingCardArt} x={84} y={48} w={20} h={20} fill="#C2410C" delay="0.4s" />
            <path d="M46 43L69 50M105 44L84 50" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
            {/* Huge Manic Tooth Grin */}
            <g className={mouthACls}>
              <path d="M42 78Q76 96 110 78Q104 108 76 108Q48 108 42 78Z" fill={INK} stroke={INK} strokeWidth="3.5" />
              <polygon points="48,80 56,94 64,83 72,96 80,84 88,96 96,83 104,92 108,80" fill="#FFFFFF" />
              <ellipse cx="76" cy="102" rx="12" ry="4" fill="#F43F5E" />
            </g>
            {livingCardArt && (
              <g className="lca-mouth-b">
                <path d="M46 81Q76 92 106 81Q100 102 76 102Q52 102 46 81Z" fill={INK} stroke={INK} strokeWidth="3.5" />
                <polygon points="52,82 60,93 68,84 76,94 84,84 92,93 100,82" fill="#FFFFFF" />
              </g>
            )}
            {/* Clawed Hand + Flaming Match/Torch Staff */}
            <g className={propCls}>
              <polygon points="116,128 134,54 146,58 130,128" fill="#FDE68A" stroke={INK} strokeWidth="4.4" />
              <circle cx="121" cy="104" r="9" fill="#FB923C" stroke={INK} strokeWidth="3.8" />
              <ellipse cx="141" cy="52" rx="11" ry="13" fill="#991B1B" stroke={INK} strokeWidth="4.2" />
              <path d="M132 42C126 22 142 8 148 2C158 16 158 34 146 44Z" fill="#FACC15" stroke={INK} strokeWidth="4.2" />
              <path d="M138 38C136 24 144 15 147 10C152 19 152 30 144 39Z" fill="#FFFFFF" />
            </g>
            <circle cx="20" cy="28" r="4.5" fill="#FEF08A" stroke={INK} strokeWidth="2.2" />
            <polygon points="18,86 24,80 26,88 18,92" fill="#FDE047" stroke={INK} strokeWidth="1.8" />
          </>
        )}

        {/* 5. BLINDFOLDED AXE CAT (WARRIOR) */}
        {motif === 'blindfolded-axe-cat' && (
          <>
            {/* 4-Layer Radial Comic Burst + Slash Streaks + Halftone Dots */}
            <rect width="160" height="128" fill="#B91C1C" />
            <polygon points="72,62 0,0 32,0" fill="#EA580C" />
            <polygon points="72,62 70,0 104,0" fill="#F97316" />
            <polygon points="72,62 144,0 160,18 160,48" fill="#FACC15" fillOpacity="0.82" />
            <polygon points="72,62 0,48 0,88" fill="#F97316" />
            <polygon points="72,62 160,84 160,120" fill="#EA580C" />
            <circle cx="22" cy="22" r="9" fill="#FACC15" stroke={INK} strokeWidth="2.4" />
            <circle cx="140" cy="70" r="10" fill="#FACC15" fillOpacity="0.72" />
            <line x1="12" y1="98" x2="150" y2="28" stroke="#FEF08A" strokeWidth="3.2" strokeLinecap="round" strokeOpacity="0.55" />
            <ellipse cx="72" cy="122" rx="54" ry="7" fill={INK} fillOpacity="0.6" />
            {/* Twin-Blade Battle Axe with Handle Wraps & Edge Notches */}
            <g className={propCls}>
              <rect x="114" y="12" width="12" height="116" rx="4" fill="#78350F" stroke={INK} strokeWidth="4.8" />
              <path d="M114 78L126 82M114 90L126 94M114 102L126 106" stroke="#FDE68A" strokeWidth="3" />
              <path d="M88 22C104 14 124 22 124 38C124 54 104 62 88 54L96 42L86 36Z" fill="#E2E8F0" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
              <path d="M92 26C100 22 106 23 110 26" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M152 22C136 14 116 22 116 38C116 54 136 62 152 54L142 40L152 32Z" fill="#94A3B8" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
              <circle cx="120" cy="38" r="4" fill="#FACC15" stroke={INK} strokeWidth="2.2" />
            </g>
            {/* Tabby Cat Ears (One Notched) + Striped Coat + Stitched Patch + Bell */}
            <polygon points="38,50 32,12 64,34" fill="#F97316" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
            <polygon points="40,42 38,22 54,34" fill="#FCA5A5" />
            <polygon points="104,50 110,12 88,28 84,22 78,34" fill="#EA580C" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
            <path d="M30 128L38 78L104 78L112 128Z" fill="#EA580C" stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
            <path d="M82 78L104 78L112 128H82Z" fill="#9A3412" fillOpacity="0.58" />
            <rect x="44" y="106" width="14" height="12" rx="2" transform="rotate(-10 44 106)" fill="#FDBA74" stroke={INK} strokeWidth="2.4" />
            <circle cx="71" cy="100" r="7.5" fill="#FACC15" stroke={INK} strokeWidth="3.2" />
            <line x1="71" y1="100" x2="71" y2="106" stroke={INK} strokeWidth="2.4" />
            {/* Cat Head + 4-Tier Fur Shading + Stripe Marks */}
            <ellipse cx="71" cy="62" rx="38" ry="32" fill="#FB923C" stroke={INK} strokeWidth="5.4" />
            <path d="M74 30A38 32 0 0 1 109 62A38 32 0 0 1 74 94Z" fill="#C2410C" fillOpacity="0.5" />
            <path d="M90 36A38 32 0 0 1 109 62A38 32 0 0 1 86 91Z" fill="#7C2D12" fillOpacity="0.4" />
            <path d="M44 40C50 34 58 32 64 32" stroke="#FFEDD5" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M62 31V42M71 30V44M80 31V42" stroke="#7C2D12" strokeWidth="3.8" strokeLinecap="round" />
            {/* Tied Frayed Cloth Blindfold + Eye Bulges + Nose + Whiskers */}
            <rect x="31" y="45" width="80" height="19" rx="5" fill="#FFFFFF" stroke={INK} strokeWidth="4.4" />
            <path d="M36 49H106" stroke="#CBD5E1" strokeWidth="2.4" />
            <path d="M34 52L11 42L18 54L12 61Z" fill="#E2E8F0" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
            <circle cx="33" cy="54" r="5" fill="#F8FAFC" stroke={INK} strokeWidth="3.2" />
            <g className={pupilCls}>
              <line x1="46" y1="54" x2="62" y2="54" stroke={INK} strokeWidth="3.2" strokeDasharray="3 3" />
              <line x1="80" y1="54" x2="96" y2="54" stroke={INK} strokeWidth="3.2" strokeDasharray="3 3" />
            </g>
            <LidCover living={livingCardArt} x={43} y={48} w={21} h={12} fill="#CBD5E1" delay="0.9s" />
            <LidCover living={livingCardArt} x={77} y={48} w={21} h={12} fill="#CBD5E1" delay="0.9s" />
            <polygon points="67,69 75,69 71,75" fill="#F43F5E" stroke={INK} strokeWidth="2.6" />
            <g className={mouthACls}>
              <path d="M58 83Q71 75 84 83" stroke={INK} strokeWidth="4" strokeLinecap="round" />
              <polygon points="62,82 65,88 68,81" fill="#FFFFFF" />
              <polygon points="75,81 78,88 81,82" fill="#FFFFFF" />
            </g>
            {livingCardArt && (
              <g className="lca-mouth-b">
                <path d="M59 80Q71 89 83 80" stroke={INK} strokeWidth="4" strokeLinecap="round" />
                <polygon points="64,82 67,88 70,82" fill="#FFFFFF" />
              </g>
            )}
            <path d="M22 69L42 71M22 79L42 77M100 71L118 69M100 77L118 79" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            {/* Tiny Paw Holding Axe Shaft */}
            <circle cx="112" cy="96" r="9.5" fill="#FB923C" stroke={INK} strokeWidth="4" />
            <path d="M108 92V100M114 92V100" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}

        {/* 6. FRIDGE-BOX PALADIN (SENTINEL) */}
        {motif === 'fridge-box-paladin' && (
          <>
            {/* 4-Layer Arctic Bolt Geometric Backdrop */}
            <rect width="160" height="128" fill="#172554" />
            <circle cx="80" cy="64" r="56" fill="#1E3A8A" />
            <circle cx="80" cy="64" r="40" fill="#1D4ED8" fillOpacity="0.65" />
            <polygon points="18,0 44,0 26,46 46,46 14,104 24,58 6,58" fill="#38BDF8" stroke={INK} strokeWidth="3.2" />
            <polygon points="134,0 156,0 138,44 156,44 126,102 136,56 118,56" fill="#7DD3FC" stroke={INK} strokeWidth="3.2" />
            <ellipse cx="80" cy="123" rx="54" ry="7" fill={INK} fillOpacity="0.65" />
            {/* Fridge Armor Body + Frost Seam + Icicles + Rivets */}
            <rect x="44" y="14" width="70" height="98" rx="14" fill="#BAE6FD" stroke={INK} strokeWidth="5.4" />
            <path d="M84 14H100A14 14 0 0 1 114 28V98A14 14 0 0 1 100 112H84Z" fill="#0284C7" fillOpacity="0.52" />
            <path d="M98 14H100A14 14 0 0 1 114 28V98A14 14 0 0 1 100 112H98Z" fill="#0C4A6E" fillOpacity="0.48" />
            <line x1="44" y1="58" x2="114" y2="58" stroke={INK} strokeWidth="4.6" />
            <polygon points="56,58 60,67 64,58 70,65 74,58" fill="#E0F2FE" stroke={INK} strokeWidth="2" />
            <path d="M52 22V48" stroke="#FFFFFF" strokeWidth="4.8" strokeLinecap="round" />
            {/* Magnets + Sticky Note Pad */}
            <rect x="52" y="68" width="11" height="11" rx="2" fill="#FACC15" stroke={INK} strokeWidth="2.4" />
            <line x1="54" y1="73" x2="61" y2="73" stroke={INK} strokeWidth="1.8" />
            <circle cx="71" cy="88" r="5.5" fill="#F43F5E" stroke={INK} strokeWidth="2.4" />
            <rect x="54" y="96" width="18" height="10" rx="2" fill="#E0F2FE" stroke={INK} strokeWidth="2.2" />
            <rect x="98" y="30" width="7" height="20" rx="3" fill="#FACC15" stroke={INK} strokeWidth="3.4" />
            <rect x="98" y="68" width="7" height="24" rx="3" fill="#FACC15" stroke={INK} strokeWidth="3.4" />
            {/* Grumpy Paladin Eyes + Steel Brow + Ice-Cream Mace */}
            <circle cx="64" cy="36" r="9.5" fill="#FFFFFF" stroke={INK} strokeWidth="3.6" />
            <circle cx="84" cy="36" r="8.5" fill="#FFFFFF" stroke={INK} strokeWidth="3.6" />
            <g className={pupilCls}>
              <circle cx="65" cy="37" r="3.4" fill={INK} />
              <circle cx="83" cy="37" r="3.2" fill={INK} />
              <circle cx="66" cy="35.5" r="1.2" fill="#FFFFFF" />
            </g>
            <LidCover living={livingCardArt} x={54} y={26} w={20} h={20} fill="#BAE6FD" delay="0.3s" />
            <LidCover living={livingCardArt} x={75} y={27} w={18} h={18} fill="#7DD3FC" delay="0.3s" />
            <path d="M53 24L72 30M95 25L76 30" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
            <rect x="56" y="112" width="12" height="16" fill="#0F172A" stroke={INK} strokeWidth="4" />
            <rect x="90" y="112" width="12" height="16" fill="#0F172A" stroke={INK} strokeWidth="4" />
            {/* Heavy Frying-Pan Lid Buckler with Rivets */}
            <g className={propCls}>
              <path d="M16 118L36 98" stroke="#64748B" strokeWidth="7.5" strokeLinecap="round" />
              <path d="M16 118L36 98" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="44" cy="84" rx="22" ry="20" fill="#475569" stroke={INK} strokeWidth="5" />
              <ellipse cx="42" cy="82" rx="14" ry="12" fill="#94A3B8" stroke={INK} strokeWidth="3.4" />
              <path d="M33 74L44 70" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="30" cy="84" r="1.8" fill="#E2E8F0" />
              <circle cx="56" cy="84" r="1.8" fill="#E2E8F0" />
            </g>
          </>
        )}

        {/* 7. SLEEPY CHAIN TURTLE (SENTINEL) */}
        {motif === 'sleepy-chain-turtle' && (
          <>
            {/* 4-Layer Deep Ocean Ripple + Bubble Backdrop */}
            <rect width="160" height="128" fill="#0369A1" />
            <circle cx="80" cy="64" r="58" fill="#0284C7" />
            <circle cx="80" cy="64" r="44" fill="#06B6D4" />
            <circle cx="80" cy="64" r="30" fill="#A5F3FC" fillOpacity="0.4" />
            <path d="M0 106Q40 96 80 106Q120 116 160 106V128H0Z" fill="#082F49" fillOpacity="0.55" />
            <ellipse cx="80" cy="120" rx="60" ry="7" fill={INK} fillOpacity="0.62" />
            {/* Dome Shell with Hexagonal Scutes & Moss Patch */}
            <path d="M22 104C22 38 138 38 138 104Z" fill="#2563EB" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
            <path d="M84 40C116 44 138 68 138 104H84Z" fill="#1E3A8A" fillOpacity="0.62" />
            <path d="M104 48C124 58 138 78 138 104H106Z" fill="#0F172A" fillOpacity="0.38" />
            <polygon points="62,56 78,48 94,56 90,72 66,72" fill="#1D4ED8" stroke={INK} strokeWidth="2.8" />
            <path d="M108 58C118 58 124 66 118 74C112 78 104 70 108 58Z" fill="#65A30D" stroke={INK} strokeWidth="2.4" />
            <path d="M40 70C50 54 66 48 76 48" stroke="#BAE6FD" strokeWidth="4.5" strokeLinecap="round" />
            {/* Heavy Chains + Brass Padlock */}
            <path d="M36 74L124 94M38 92L122 72" stroke="#E2E8F0" strokeWidth="9.5" strokeLinecap="round" />
            <path d="M36 74L124 94M38 92L122 72" stroke={INK} strokeWidth="4" strokeDasharray="8 6" strokeLinecap="round" />
            <path d="M70 72V59A10 10 0 0 1 90 59V72" stroke="#FDE047" strokeWidth="5.2" fill="none" />
            <rect x="64" y="70" width="32" height="26" rx="5" fill="#FACC15" stroke={INK} strokeWidth="4.6" />
            <rect x="84" y="70" width="12" height="26" rx="3" fill="#B45309" fillOpacity="0.45" />
            <circle cx="80" cy="81" r="4" fill={INK} />
            <polygon points="78,84 82,84 83,90 77,90" fill={INK} />
            {/* Sleepy Turtle Head + Half-Shut Eyelids + Drool Bubble */}
            <ellipse cx="42" cy="58" rx="24" ry="20" fill="#38BDF8" stroke={INK} strokeWidth="5.2" />
            <path d="M46 38A24 20 0 0 1 66 58A24 20 0 0 1 46 78Z" fill="#0284C7" fillOpacity="0.45" />
            <circle cx="34" cy="55" r="7.5" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
            <circle cx="52" cy="55" r="7.5" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
            <rect x="26" y="47" width="16" height="8.5" fill="#0284C7" stroke={INK} strokeWidth="3" />
            <rect x="44" y="47" width="16" height="8.5" fill="#0284C7" stroke={INK} strokeWidth="3" />
            <g className={pupilCls}>
              <circle cx="35" cy="57" r="2.6" fill={INK} />
              <circle cx="51" cy="57" r="2.6" fill={INK} />
            </g>
            <LidCover living={livingCardArt} x={26} y={48} w={16} h={15} fill="#38BDF8" delay="1.4s" />
            <LidCover living={livingCardArt} x={44} y={48} w={16} h={15} fill="#0284C7" delay="1.4s" />
            <line x1="30" y1="68" x2="52" y2="68" stroke={INK} strokeWidth="3.6" strokeLinecap="round" className={mouthACls} />
            {livingCardArt && (
              <ellipse cx="41" cy="69" rx="5" ry="3" fill={INK} className="lca-mouth-b" />
            )}
            <g className={propCls}>
              <circle cx="18" cy="36" r="4.5" fill="#E0F2FE" stroke={INK} strokeWidth="2.4" />
              <circle cx="28" cy="24" r="6" fill="#FFFFFF" stroke={INK} strokeWidth="2.4" />
              <circle cx="14" cy="68" r="5.5" fill="#CFFAFE" fillOpacity="0.85" stroke={INK} strokeWidth="2.4" />
            </g>
            {/* Cuffed Flipper Feet */}
            <rect x="26" y="102" width="24" height="20" rx="6" fill="#38BDF8" stroke={INK} strokeWidth="4.4" />
            <rect x="108" y="102" width="24" height="20" rx="6" fill="#0284C7" stroke={INK} strokeWidth="4.4" />
            <rect x="106" y="104" width="28" height="6" rx="2" fill="#94A3B8" stroke={INK} strokeWidth="2.4" />
          </>
        )}

        {/* 8. BUBBLE-HELM DIVER (SENTINEL) */}
        {motif === 'bubble-helm-diver' && (
          <>
            {/* 4-Layer Deep Trench & Kelp Silhouette Backdrop */}
            <rect width="160" height="128" fill="#0F172A" />
            <rect x="0" y="18" width="160" height="28" fill="#1E3A8A" />
            <rect x="0" y="64" width="160" height="32" fill="#1D4ED8" fillOpacity="0.72" />
            <path d="M10 128Q18 96 10 68Q20 84 18 128Z" fill="#065F46" />
            <circle cx="24" cy="26" r="9" fill="#67E8F9" stroke={INK} strokeWidth="3.2" />
            <circle cx="136" cy="30" r="11" fill="#67E8F9" stroke={INK} strokeWidth="3.2" />
            <circle cx="144" cy="56" r="6" fill="#E0F2FE" stroke={INK} strokeWidth="2.8" />
            <ellipse cx="80" cy="123" rx="56" ry="7" fill={INK} fillOpacity="0.62" />
            {/* Diver Suit + Air Hose + Brass Collar */}
            <path d="M16 112C8 94 20 80 34 86" stroke="#F59E0B" strokeWidth="6" fill="none" strokeLinecap="round" />
            <path d="M16 112C8 94 20 80 34 86" stroke={INK} strokeWidth="2.4" strokeDasharray="4 4" fill="none" />
            <path d="M24 128L34 84H126L136 128Z" fill="#0EA5E9" stroke={INK} strokeWidth="5.2" />
            <path d="M84 84H126L136 128H84Z" fill="#0369A1" fillOpacity="0.58" />
            <rect x="44" y="78" width="72" height="18" rx="8" fill="#D97706" stroke={INK} strokeWidth="4.4" />
            <circle cx="52" cy="87" r="2.4" fill="#FEF3C7" />
            <circle cx="80" cy="87" r="2.4" fill="#FEF3C7" />
            <circle cx="108" cy="87" r="2.4" fill="#FEF3C7" />
            {/* Brass Dive Helmet + Barnacles + Condensation & Giant Eyes */}
            <circle cx="80" cy="48" r="36" fill="#F59E0B" stroke={INK} strokeWidth="5.4" />
            <path d="M84 12A36 36 0 0 1 116 48A36 36 0 0 1 84 84Z" fill="#B45309" fillOpacity="0.62" />
            <path d="M56 24C64 16 78 16 84 18" stroke="#FEF3C7" strokeWidth="4.2" strokeLinecap="round" />
            <polygon points="104,16 114,22 108,28" fill="#E2E8F0" stroke={INK} strokeWidth="2.4" />
            <circle cx="80" cy="48" r="24" fill="#082F49" stroke={INK} strokeWidth="4.6" />
            <ellipse cx="71" cy="48" rx="7.5" ry="10.5" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
            <ellipse cx="89" cy="48" rx="7.5" ry="10.5" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
            <g className={pupilCls}>
              <circle cx="72" cy="49" r="3.4" fill={INK} />
              <circle cx="88" cy="49" r="3.4" fill={INK} />
              <circle cx="73" cy="47" r="1.2" fill="#FFFFFF" />
            </g>
            <LidCover living={livingCardArt} x={62} y={37} w={18} h={22} fill="#082F49" lashCol="#67E8F9" delay="0.7s" />
            <LidCover living={livingCardArt} x={80} y={37} w={18} h={22} fill="#082F49" lashCol="#67E8F9" delay="0.7s" />
            <path d="M62 34L72 28" stroke="#67E8F9" strokeWidth="3.5" strokeLinecap="round" />
            {/* Anchor-Crest Tower Shield + Tentacle */}
            <g className={propCls}>
              <path d="M98 76H142L138 112L120 126L102 112Z" fill="#22D3EE" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
              <path d="M120 76H142L138 112L120 126Z" fill="#0891B2" fillOpacity="0.52" />
              <path d="M120 84V112M110 92H130M108 106Q120 118 132 106" stroke="#083344" strokeWidth="4" strokeLinecap="round" />
              <path d="M142 104C152 100 156 114 146 122" stroke="#EC4899" strokeWidth="6" strokeLinecap="round" fill="none" />
            </g>
          </>
        )}

        {/* 9. GOLDFISH TANK GUARD (SENTINEL) */}
        {motif === 'goldfish-tank-guard' && (
          <>
            {/* 4-Layer Sunbeam Aqua Ripple Backdrop */}
            <rect width="160" height="128" fill="#075985" />
            <circle cx="80" cy="64" r="58" fill="#0284C7" stroke="#67E8F9" strokeWidth="4" />
            <circle cx="80" cy="64" r="42" fill="#0EA5E9" stroke="#CFFAFE" strokeWidth="3" />
            <polygon points="20,0 56,0 92,128 60,128" fill="#E0F2FE" fillOpacity="0.14" />
            <ellipse cx="80" cy="120" rx="52" ry="7" fill={INK} fillOpacity="0.58" />
            {/* Glass Bowl + Brass Collar Base + Water Line + Mini Castle + Pebbles */}
            <rect x="52" y="102" width="56" height="16" rx="5" fill="#D97706" stroke={INK} strokeWidth="4.2" />
            <circle cx="80" cy="68" r="40" fill="#E0F2FE" fillOpacity="0.34" stroke={INK} strokeWidth="5.4" />
            <path d="M44 72Q80 82 116 72A38 38 0 0 1 80 106A38 38 0 0 1 44 72Z" fill="#22D3EE" stroke={INK} strokeWidth="3.4" />
            <path d="M58 104Q54 90 62 82" stroke="#10B981" strokeWidth="4" strokeLinecap="round" fill="none" />
            <rect x="92" y="88" width="12" height="16" fill="#94A3B8" stroke={INK} strokeWidth="2.4" />
            <polygon points="90,88 98,80 106,88" fill="#EF4444" stroke={INK} strokeWidth="2.2" />
            <circle cx="72" cy="101" r="3" fill="#FDE68A" />
            <circle cx="82" cy="102" r="2.5" fill="#FB923C" />
            {/* Glass Crack + Duct Tape Patch */}
            <polyline points="46,56 54,62 50,70" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
            <rect x="42" y="54" width="14" height="6" rx="2" transform="rotate(-25 42 54)" fill="#FDE68A" stroke={INK} strokeWidth="2" />
            {/* Knight Helmet Crest */}
            <path d="M58 32C60 12 100 12 102 32Z" fill="#2563EB" stroke={INK} strokeWidth="4.8" />
            <path d="M84 15C96 17 101 24 102 32H84Z" fill="#1E3A8A" fillOpacity="0.6" />
            <polygon points="74,14 80,2 86,14" fill="#67E8F9" stroke={INK} strokeWidth="3.4" />
            {/* Angry Boss Goldfish Inside */}
            <g className={propCls}>
              <polygon points="48,70 58,76 48,84" fill="#F97316" stroke={INK} strokeWidth="3.6" />
              <ellipse cx="78" cy="76" rx="22" ry="15" fill="#FB923C" stroke={INK} strokeWidth="4.6" />
              <path d="M78 61A22 15 0 0 1 100 76A22 15 0 0 1 78 91Z" fill="#EA580C" fillOpacity="0.5" />
              <circle cx="88" cy="72" r="6" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
              <g className={pupilCls}>
                <circle cx="89" cy="72" r="2.5" fill={INK} />
              </g>
              <LidCover living={livingCardArt} x={81} y={65} w={14} h={14} fill="#EA580C" delay="1.0s" />
              <line x1="82" y1="64" x2="96" y2="67" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
              <path d="M84 84Q92 80 96 84" stroke={INK} strokeWidth="3.2" strokeLinecap="round" className={mouthACls} />
              {livingCardArt && (
                <circle cx="91" cy="83" r="3" fill={INK} className="lca-mouth-b" />
              )}
            </g>
            <path d="M52 48A30 30 0 0 1 70 36" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
            {/* Right Shield */}
            <path d="M98 82H134L130 112L116 122L102 112Z" fill="#2563EB" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
            <polygon points="116,90 123,101 116,112 109,101" fill="#BAE6FD" />
          </>
        )}

        {/* 10. TWO-HEADED DOOR GOLEM (SENTINEL) */}
        {motif === 'two-headed-door-golem' && (
          <>
            {/* 4-Layer Stone Brick Dungeon + Archway Frame + Ivy Vines */}
            <rect width="160" height="128" fill="#0369A1" />
            <path d="M0 32H160M0 64H160M0 96H160M30 0V32M90 0V32M140 0V32M60 32V64M120 32V64M30 64V96M130 64V96" stroke="#082F49" strokeWidth="3.8" />
            <path d="M22 128V32Q80 0 138 32V128" stroke="#1E293B" strokeWidth="10" fill="none" />
            <path d="M12 12C22 24 18 42 30 56" stroke="#22C55E" strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="24" cy="36" r="4" fill="#4ADE80" stroke={INK} strokeWidth="2" />
            <ellipse cx="80" cy="123" rx="54" ry="7" fill={INK} fillOpacity="0.65" />
            {/* Heavy Double-Door Wood/Iron Body + Plank Seams & Rivet Studs */}
            <path d="M32 128V36Q80 6 128 36V128Z" fill="#2563EB" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
            <path d="M80 20Q106 20 128 36V128H80Z" fill="#1E3A8A" fillOpacity="0.66" />
            <path d="M104 26Q118 30 128 36V128H104Z" fill="#0F172A" fillOpacity="0.45" />
            <path d="M40 42Q54 30 68 27" stroke="#93C5FD" strokeWidth="3.8" strokeLinecap="round" fill="none" />
            <line x1="62" y1="24" x2="62" y2="128" stroke={INK} strokeWidth="3.4" />
            <line x1="80" y1="20" x2="80" y2="128" stroke={INK} strokeWidth="2.4" strokeDasharray="6 4" />
            <line x1="98" y1="24" x2="98" y2="128" stroke={INK} strokeWidth="3.4" />
            {/* Iron Hinge Straps + Brass Studs */}
            <rect x="30" y="70" width="24" height="11" fill="#64748B" stroke={INK} strokeWidth="3.4" />
            <rect x="106" y="70" width="24" height="11" fill="#475569" stroke={INK} strokeWidth="3.4" />
            <circle cx="38" cy="75.5" r="2" fill="#E2E8F0" />
            <circle cx="122" cy="75.5" r="2" fill="#CBD5E1" />
            {/* Left Sleepy Door Head + Right Angry Door Head + Gold Tooth */}
            <circle cx="54" cy="48" r="8.5" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
            <rect x="45" y="40" width="18" height="7" fill="#1E40AF" stroke={INK} strokeWidth="2.8" />
            <g className={pupilCls}>
              <circle cx="54" cy="50" r="2.6" fill={INK} />
              <circle cx="105" cy="48" r="3" fill={INK} />
            </g>
            <LidCover living={livingCardArt} x={45} y={40} w={18} h={17} fill="#2563EB" delay="0.5s" />
            <path d="M46 62Q54 60 60 64" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
            <circle cx="106" cy="48" r="9" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
            <LidCover living={livingCardArt} x={96} y={38} w={20} h={20} fill="#1E3A8A" delay="1.3s" />
            <line x1="96" y1="36" x2="116" y2="43" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
            <g className={mouthACls}>
              <ellipse cx="106" cy="64" rx="7.5" ry="6.5" fill={INK} />
              <polygon points="103,60 107,60 105,65" fill="#FACC15" />
            </g>
            {livingCardArt && (
              <path d="M98 63Q106 70 114 63" stroke={INK} strokeWidth="3.6" strokeLinecap="round" className="lca-mouth-b" />
            )}
            {/* Center Ornate Keyhole & Hanging Brass Knocker Ring */}
            <circle cx="80" cy="86" r="12" fill="#FACC15" stroke={INK} strokeWidth="4.2" />
            <polygon points="75,92 85,92 88,116 72,116" fill="#FACC15" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <circle cx="80" cy="86" r="4.5" fill={INK} />
            <circle cx="80" cy="108" r="10" fill="none" stroke="#FEF08A" strokeWidth="4.5" className={propCls} />
            {/* Hidden Keyhole Moth Companion */}
            <ellipse cx="140" cy="24" rx="5" ry="3.5" fill="#FEF08A" stroke={INK} strokeWidth="2" className={propCls} />
          </>
        )}

        {/* 11. HOODIE VOID KID (MAGE) */}
        {motif === 'hoodie-void-kid' && (
          <>
            {/* 4-Layer Checkerboard + Arcane Halo Ring + Floating Star Shards */}
            <rect width="160" height="128" fill="#4C1D95" />
            <rect x="0" y="0" width="40" height="32" fill="#7C3AED" />
            <rect x="80" y="0" width="40" height="32" fill="#7C3AED" />
            <rect x="40" y="32" width="40" height="32" fill="#7C3AED" />
            <rect x="120" y="32" width="40" height="32" fill="#7C3AED" />
            <rect x="0" y="64" width="40" height="32" fill="#6D28D9" />
            <rect x="80" y="64" width="40" height="32" fill="#6D28D9" />
            <circle cx="80" cy="54" r="52" fill="none" stroke="#C084FC" strokeWidth="2.5" strokeDasharray="8 6" strokeOpacity="0.6" />
            <polygon points="22,42 26,50 18,54" fill="#FDE047" stroke={INK} strokeWidth="2" />
            <polygon points="140,40 144,48 136,52" fill="#67E8F9" stroke={INK} strokeWidth="2" />
            <ellipse cx="80" cy="123" rx="54" ry="7" fill={INK} fillOpacity="0.62" />
            {/* Oversized Hoodie Sleeves, Kangaroo Pocket, Drawstrings & Skull Patch */}
            <path d="M22 128L34 74L126 74L138 128Z" fill="#7C3AED" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
            <path d="M84 74H126L138 128H84Z" fill="#4C1D95" fillOpacity="0.55" />
            <path d="M36 96L48 118M124 96L112 118" stroke="#5B21B6" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M62 84V104M98 84V104" stroke="#E9D5FF" strokeWidth="3.8" strokeLinecap="round" />
            <circle cx="62" cy="106" r="3" fill="#FACC15" stroke={INK} strokeWidth="1.6" />
            <circle cx="98" cy="106" r="3" fill="#FACC15" stroke={INK} strokeWidth="1.6" />
            <circle cx="46" cy="94" r="6" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" />
            <circle cx="44" cy="93" r="1.5" fill={INK} />
            <circle cx="48" cy="93" r="1.5" fill={INK} />
            {/* Deep Hood + Interior Void + Asymmetric Hollow Eyes + Stitched Grin */}
            <path d="M38 66C38 14 122 14 122 66L114 86H46Z" fill="#9333EA" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
            <path d="M84 18C108 22 122 40 122 66L114 86H84Z" fill="#581C87" fillOpacity="0.62" />
            <path d="M48 34C58 22 72 20 80 22" stroke="#F5D0FE" strokeWidth="4.2" strokeLinecap="round" />
            <ellipse cx="80" cy="54" rx="26" ry="24" fill={INK} />
            <g className={pupilCls}>
              <ellipse cx="69" cy="48" rx="7" ry="9" fill="#FFFFFF" />
              <ellipse cx="91" cy="49" rx="6" ry="7.5" fill="#FFFFFF" />
            </g>
            <LidCover living={livingCardArt} x={61} y={38} w={16} h={20} fill={INK} lashCol="#C084FC" delay="0.4s" />
            <LidCover living={livingCardArt} x={84} y={40} w={14} h={18} fill={INK} lashCol="#C084FC" delay="0.4s" />
            <g className={mouthACls}>
              <path d="M64 64Q80 74 96 64" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
              <line x1="72" y1="66" x2="72" y2="70" stroke="#FFFFFF" strokeWidth="2.6" />
              <line x1="80" y1="67" x2="80" y2="71" stroke="#FFFFFF" strokeWidth="2.6" />
              <line x1="88" y1="66" x2="88" y2="70" stroke="#FFFFFF" strokeWidth="2.6" />
            </g>
            {livingCardArt && (
              <ellipse cx="80" cy="68" rx="9" ry="5" fill="#FFFFFF" stroke="#C084FC" strokeWidth="2" className="lca-mouth-b" />
            )}
            {/* Orbiting Void Pearl + Arcane Eye Orb */}
            <g className={propCls}>
              <circle cx="80" cy="102" r="20" fill="#C084FC" stroke={INK} strokeWidth="4.8" />
              <circle cx="80" cy="102" r="12" fill="#F5D0FE" />
              <path d="M68 102Q80 90 92 102Q80 114 68 102Z" fill="#6D28D9" />
              <circle cx="80" cy="102" r="4.2" fill="#FFFFFF" />
              <circle cx="114" cy="96" r="4.5" fill="#67E8F9" stroke={INK} strokeWidth="2.2" />
            </g>
          </>
        )}

        {/* 12. MASK-SELLING OWL (MAGE) */}
        {motif === 'mask-selling-owl' && (
          <>
            {/* 4-Layer Swirling Hypnotic Shop Backdrop + Hanging Lanterns */}
            <rect width="160" height="128" fill="#581C87" />
            <circle cx="80" cy="64" r="56" fill="#A21CAF" />
            <path d="M80 64C106 38 138 48 136 82C134 112 96 122 62 110C30 98 22 58 48 34C70 14 106 20 116 48" stroke="#F0ABFC" strokeWidth="8" fill="none" strokeLinecap="round" />
            <path d="M16 0V24M144 0V24" stroke={INK} strokeWidth="3" />
            <circle cx="16" cy="30" r="8" fill="#FDE047" stroke={INK} strokeWidth="3" />
            <circle cx="144" cy="30" r="8" fill="#67E8F9" stroke={INK} strokeWidth="3" />
            <ellipse cx="80" cy="123" rx="52" ry="7" fill={INK} fillOpacity="0.62" />
            {/* Merchant Feather Cloak + Strap Bandolier + Feather Folds */}
            <path d="M36 128L46 66H114L124 128Z" fill="#6B21A8" stroke={INK} strokeWidth="5.2" />
            <path d="M84 66H114L124 128H84Z" fill="#3B0764" fillOpacity="0.65" />
            <path d="M44 78L116 118" stroke="#B45309" strokeWidth="7" strokeLinecap="round" />
            <path d="M44 78L116 118" stroke="#FDE68A" strokeWidth="2.4" strokeDasharray="5 5" strokeLinecap="round" />
            {/* Top Stacked Theater Mask */}
            <ellipse cx="80" cy="24" rx="22" ry="15" fill="#FDE68A" stroke={INK} strokeWidth="4.2" />
            <circle cx="72" cy="22" r="3" fill={INK} />
            <circle cx="88" cy="22" r="3" fill={INK} />
            <path d="M72 30Q80 26 88 30" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            {/* Middle Owl Face + Gold Rim Monocle + Beak */}
            <ellipse cx="80" cy="52" rx="29" ry="20" fill="#F3E8FF" stroke={INK} strokeWidth="4.8" />
            <path d="M56 36Q80 42 104 36" stroke="#C084FC" strokeWidth="3" fill="none" />
            <circle cx="68" cy="50" r="8" fill={INK} />
            <circle cx="92" cy="50" r="8" fill={INK} />
            <g className={pupilCls}>
              <circle cx="68" cy="50" r="4.2" fill="#FACC15" />
              <circle cx="92" cy="50" r="4.2" fill="#FACC15" />
            </g>
            <LidCover living={livingCardArt} x={59} y={41} w={18} h={18} fill="#F3E8FF" delay="0.9s" />
            <LidCover living={livingCardArt} x={83} y={41} w={18} h={18} fill="#F3E8FF" delay="0.9s" />
            <circle cx="68" cy="50" r="9.5" fill="none" stroke="#FDE047" strokeWidth="2" />
            <polygon points="76,56 84,56 80,66" fill="#F59E0B" stroke={INK} strokeWidth="3" />
            {/* Lower Held Laughing Mask + Right Hanging Mask + Mini Price Tag */}
            <g className={mouthACls}>
              <ellipse cx="80" cy="82" rx="24" ry="16" fill="#F0ABFC" stroke={INK} strokeWidth="4.4" />
              <circle cx="71" cy="79" r="3" fill={INK} />
              <circle cx="89" cy="79" r="3" fill={INK} />
              <path d="M70 84Q80 94 90 84" stroke={INK} strokeWidth="3.6" fill="none" />
            </g>
            {livingCardArt && (
              <g className="lca-mouth-b">
                <ellipse cx="80" cy="82" rx="24" ry="16" fill="#F0ABFC" stroke={INK} strokeWidth="4.4" />
                <path d="M68 79L74 79M86 79L92 79" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                <path d="M70 88Q80 81 90 88" stroke={INK} strokeWidth="3.6" fill="none" />
              </g>
            )}
            <g className={propCls}>
              <circle cx="130" cy="96" r="16" fill="#E879F9" stroke={INK} strokeWidth="4.2" />
              <circle cx="126" cy="92" r="6" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
              <polygon points="22,86 38,84 40,98 24,100" fill="#FEF08A" stroke={INK} strokeWidth="2.8" />
              <circle cx="31" cy="92" r="2.2" fill={INK} />
            </g>
          </>
        )}

        {/* 13. SCREAMING TEAPOT WIZARD (MAGE) */}
        {motif === 'screaming-teapot-wizard' && (
          <>
            {/* 4-Layer Neon Magic Burst */}
            <rect width="160" height="128" fill="#7E22CE" />
            <polygon points="80,64 16,0 56,0" fill="#EC4899" />
            <polygon points="80,64 104,0 144,0" fill="#EC4899" />
            <polygon points="80,64 160,36 160,78" fill="#F472B6" />
            <polygon points="80,64 0,40 0,82" fill="#F472B6" />
            <circle cx="72" cy="78" r="46" fill="#F5D0FE" fillOpacity="0.22" />
            <ellipse cx="72" cy="114" rx="46" ry="7" fill={INK} fillOpacity="0.58" />
            {/* Dense Layered Magic Steam Cloud + Star Runes */}
            <g className={propCls}>
              <polygon points="104,68 160,40 160,96" fill="#F5D0FE" stroke={INK} strokeWidth="4" />
              <polygon points="108,72 160,54 160,84" fill="#FFFFFF" />
              <circle cx="144" cy="64" r="4" fill="#FACC15" />
              <circle cx="130" cy="74" r="3" fill="#67E8F9" />
            </g>
            {/* Ceramic Handle + Saucer Collar + Kintsugi Gold Cracks */}
            <path d="M40 58C18 54 18 96 42 94" stroke={INK} strokeWidth="10.5" fill="none" strokeLinecap="round" />
            <path d="M40 58C20 55 20 94 42 92" stroke="#C084FC" strokeWidth="4.8" fill="none" strokeLinecap="round" />
            <polygon points="94,64 120,56 122,74 96,86" fill="#A855F7" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
            <ellipse cx="72" cy="108" rx="42" ry="8" fill="#6B21A8" stroke={INK} strokeWidth="4" />
            <ellipse cx="72" cy="78" rx="34" ry="30" fill="#A855F7" stroke={INK} strokeWidth="5.4" />
            <path d="M74 48A34 30 0 0 1 106 78A34 30 0 0 1 74 108Z" fill="#6B21A8" fillOpacity="0.58" />
            <polyline points="92,56 86,66 96,74 90,86" stroke="#FDE047" strokeWidth="2.4" fill="none" />
            <path d="M48 64C54 54 64 52 70 54" stroke="#FFFFFF" strokeWidth="4.8" strokeLinecap="round" />
            {/* Wide Screaming Eyes + Open Mouth */}
            <circle cx="58" cy="68" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
            <circle cx="80" cy="68" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
            <g className={pupilCls}>
              <circle cx="59" cy="68" r="2.8" fill={INK} />
              <circle cx="81" cy="68" r="2.8" fill={INK} />
            </g>
            <LidCover living={livingCardArt} x={49} y={59} w={18} h={18} fill="#A855F7" delay="0.3s" />
            <LidCover living={livingCardArt} x={71} y={59} w={18} h={18} fill="#6B21A8" delay="0.3s" />
            <g className={mouthACls}>
              <ellipse cx="70" cy="88" rx="14" ry="12" fill={INK} />
              <ellipse cx="70" cy="94" rx="8.5" ry="4.5" fill="#F43F5E" />
            </g>
            {livingCardArt && (
              <g className="lca-mouth-b">
                <ellipse cx="70" cy="88" rx="11" ry="8" fill={INK} />
                <ellipse cx="70" cy="92" rx="6" ry="3" fill="#F43F5E" />
              </g>
            )}
            {/* Wizard Hat Lid with Star Emblem */}
            <ellipse cx="72" cy="46" rx="23" ry="6" fill="#4C1D95" stroke={INK} strokeWidth="4.2" />
            <polygon points="54,44 74,7 90,44" fill="#6D28D9" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
            <polygon points="73,22 76,28 82,28 77,32 79,38 73,34 67,38 69,32 64,28 70,28" fill="#FACC15" />
          </>
        )}

        {/* 14. THREE-EYED JELLY (MAGE) */}
        {motif === 'three-eyed-jelly' && (
          <>
            {/* 4-Layer Cosmic Spore Cavern Backdrop */}
            <rect width="160" height="128" fill="#2E1065" />
            <circle cx="80" cy="64" r="56" fill="#4C1D95" fillOpacity="0.6" />
            <circle cx="24" cy="28" r="12" fill="#7C3AED" stroke="#E879F9" strokeWidth="3.2" />
            <circle cx="136" cy="28" r="10" fill="#7C3AED" stroke="#67E8F9" strokeWidth="3.2" />
            <circle cx="138" cy="86" r="14" fill="#6D28D9" stroke="#F0ABFC" strokeWidth="3.2" />
            <circle cx="22" cy="92" r="9" fill="#6D28D9" stroke="#67E8F9" strokeWidth="3" />
            <ellipse cx="80" cy="122" rx="54" ry="7" fill={INK} fillOpacity="0.6" />
            {/* Wriggling Side Tentacles + Floating Wand Prop */}
            <path d="M30 96C14 96 10 112 22 122" stroke="#A855F7" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M130 96C146 96 150 112 138 122" stroke="#9333EA" strokeWidth="7" strokeLinecap="round" fill="none" />
            <g className={propCls}>
              <line x1="138" y1="38" x2="128" y2="96" stroke="#FDE047" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="138" cy="36" r="7" fill="#67E8F9" stroke={INK} strokeWidth="2.8" />
            </g>
            {/* Translucent Blob Body + Deep Cel Shading + Tiny Bone Floating Inside */}
            <path
              d="M30 116C22 90 30 46 56 38C68 34 92 34 104 38C130 46 138 90 130 116C116 126 100 114 84 120C68 126 48 124 30 116Z"
              fill="#C084FC"
              stroke={INK}
              strokeWidth="5.4"
              strokeLinejoin="round"
            />
            <path d="M84 36C114 38 134 74 128 114C116 122 100 114 84 120Z" fill="#7E22CE" fillOpacity="0.6" />
            <circle cx="42" cy="100" r="4" fill="#F0ABFC" fillOpacity="0.7" />
            <circle cx="116" cy="98" r="5" fill="#581C87" fillOpacity="0.75" />
            <path d="M44 62C46 48 58 44 66 44" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
            {/* Gold Crown + 3 Giant Eyes + Wavy Mouth */}
            <polygon points="62,38 58,18 72,28 80,14 88,28 102,18 98,38" fill="#FACC15" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
            <circle cx="80" cy="56" r="11" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <circle cx="54" cy="74" r="11" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <circle cx="106" cy="74" r="11" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <g className={pupilCls}>
              <circle cx="80" cy="57" r="4.2" fill="#6D28D9" />
              <circle cx="55" cy="74" r="4.2" fill="#6D28D9" />
              <circle cx="105" cy="74" r="4.2" fill="#6D28D9" />
              <circle cx="81.5" cy="55" r="1.4" fill="#FFFFFF" />
              <circle cx="56" cy="72" r="1.4" fill="#FFFFFF" />
            </g>
            <LidCover living={livingCardArt} x={68} y={44} w={24} h={24} fill="#C084FC" delay="0.6s" />
            <LidCover living={livingCardArt} x={42} y={62} w={24} h={24} fill="#C084FC" delay="0.8s" />
            <LidCover living={livingCardArt} x={94} y={62} w={24} h={24} fill="#7E22CE" delay="0.8s" />
            <path d="M64 96Q72 104 80 96Q88 104 96 96" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" className={mouthACls} />
            {livingCardArt && (
              <ellipse cx="80" cy="99" rx="9" ry="5" fill="#450A0A" stroke={INK} strokeWidth="2.8" className="lca-mouth-b" />
            )}
          </>
        )}

        {/* 15. STATIC TV GHOST (MAGE) */}
        {motif === 'static-tv-ghost' && (
          <>
            {/* 4-Layer Neon Glitch Burst Backdrop */}
            <rect width="160" height="128" fill="#701A75" />
            <polygon points="0,0 38,0 74,58 0,40" fill="#D946EF" />
            <polygon points="160,0 122,0 86,58 160,40" fill="#A855F7" />
            <polygon points="0,128 0,88 74,70 36,128" fill="#A855F7" />
            <polygon points="160,128 160,88 86,70 124,128" fill="#D946EF" />
            <ellipse cx="80" cy="123" rx="56" ry="6" fill={INK} fillOpacity="0.62" />
            {/* Whipping Coiled Power Cord & Plug */}
            <path d="M24 96C10 92 8 68 20 62" stroke={INK} strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <rect x="14" y="54" width="10" height="10" rx="2" fill="#E2E8F0" stroke={INK} strokeWidth="2.4" />
            {/* Twin Rabbit-Ear Antennas + Zap Bolts */}
            <line x1="68" y1="36" x2="42" y2="12" stroke={INK} strokeWidth="5.2" strokeLinecap="round" />
            <line x1="92" y1="36" x2="118" y2="12" stroke={INK} strokeWidth="5.2" strokeLinecap="round" />
            <polygon points="32,8 46,6 40,18" fill="#FDE047" stroke={INK} strokeWidth="2.8" />
            <polygon points="128,8 114,6 120,18" fill="#67E8F9" stroke={INK} strokeWidth="2.8" />
            {/* Retro CRT TV Set + Dials & Speaker Slats */}
            <rect x="24" y="34" width="112" height="82" rx="14" fill="#7E22CE" stroke={INK} strokeWidth="5.4" />
            <rect x="108" y="34" width="28" height="82" rx="10" fill="#4C1D95" />
            <circle cx="122" cy="54" r="7.5" fill="#F0ABFC" stroke={INK} strokeWidth="3.2" />
            <line x1="122" y1="54" x2="126" y2="49" stroke={INK} strokeWidth="2.2" />
            <circle cx="122" cy="74" r="7.5" fill="#F0ABFC" stroke={INK} strokeWidth="3.2" />
            <line x1="122" y1="74" x2="117" y2="70" stroke={INK} strokeWidth="2.2" />
            <line x1="115" y1="92" x2="129" y2="92" stroke={INK} strokeWidth="3.5" />
            <line x1="115" y1="100" x2="129" y2="100" stroke={INK} strokeWidth="3.5" />
            {/* CRT Screen + Scanlines + Reaching Spectral Sheet Ghost */}
            <rect x="34" y="44" width="68" height="62" rx="9" fill="#F3E8FF" stroke={INK} strokeWidth="4.4" />
            <line x1="36" y1="54" x2="100" y2="54" stroke="#D8B4FE" strokeWidth="3" />
            <line x1="36" y1="94" x2="100" y2="94" stroke="#67E8F9" strokeWidth="3" />
            <rect x="40" y="50" width="6" height="4" fill="#E879F9" />
            <rect x="88" y="56" width="8" height="4" fill="#22D3EE" />
            <path d="M46 104V72A22 22 0 0 1 90 72V104L82 96L74 104L68 96L60 104L54 96Z" fill="#FFFFFF" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <g className={pupilCls}>
              <circle cx="60" cy="72" r="5" fill={INK} />
              <circle cx="76" cy="72" r="5" fill={INK} />
              <circle cx="61" cy="70.5" r="1.4" fill="#FFFFFF" />
            </g>
            <LidCover living={livingCardArt} x={54} y={66} w={12} h={12} fill="#FFFFFF" delay="1.2s" />
            <LidCover living={livingCardArt} x={70} y={66} w={12} h={12} fill="#FFFFFF" delay="1.2s" />
            <ellipse cx="68" cy="85" rx="5.5" ry="6.5" fill={INK} className={mouthACls} />
            {livingCardArt && (
              <path d="M60 85Q68 91 76 85" stroke={INK} strokeWidth="3.2" strokeLinecap="round" className="lca-mouth-b" />
            )}
            <line x1="46" y1="116" x2="38" y2="128" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="114" y1="116" x2="122" y2="128" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          </>
        )}

        {/* 16. NO-COLOR DOG (SHADOW — PURE MONOCHROME B&W ULTRA-DETAILED) */}
        {motif === 'no-color-dog' && (
          <>
            {/* 4-Layer Monochrome Brick Alley + Sunburst Beams */}
            <rect width="160" height="128" fill="#18181B" />
            <polygon points="80,52 0,0 42,0" fill="#3F3F46" />
            <polygon points="80,52 118,0 160,0" fill="#3F3F46" />
            <polygon points="80,52 70,0 90,0" fill="#52525B" />
            <rect x="0" y="72" width="160" height="56" fill="#27272A" stroke="#FFFFFF" strokeWidth="3.6" />
            <path d="M0 90H160M0 108H160M28 72V90M80 72V90M132 72V90M54 90V108M106 90V108" stroke="#09090B" strokeWidth="3.6" />
            <polyline points="12,76 20,86 14,96" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" fill="none" />
            <ellipse cx="80" cy="122" rx="56" ry="7" fill="#000000" />
            {/* Ash Motes */}
            <polygon points="16,32 22,28 20,38" fill="#D4D4D8" />
            <polygon points="146,38 152,32 150,44" fill="#FFFFFF" />
            {/* Stitched Black Puffer Coat + Spiked Dog Collar + Skull Patch */}
            <path d="M24 128L34 74Q80 62 126 74L136 128Z" fill="#09090B" stroke="#FFFFFF" strokeWidth="4.8" strokeLinejoin="round" />
            <path d="M84 70L126 74L136 128H84Z" fill="#27272A" fillOpacity="0.85" />
            <path d="M38 88H122M34 106H126" stroke="#71717A" strokeWidth="3.2" />
            <rect x="48" y="92" width="14" height="10" rx="2" fill="#E4E4E7" stroke="#09090B" strokeWidth="2.4" />
            <path d="M52 72L60 80L68 74L80 82L92 74L100 80L108 72" stroke="#FFFFFF" strokeWidth="3.2" fill="none" />
            {/* Torn Dog Ears + Heavy Hound Head + Steel Helmet with Rivets */}
            <polygon points="44,46 16,22 28,42 20,48 36,60" fill="#27272A" stroke="#FFFFFF" strokeWidth="4.4" strokeLinejoin="round" />
            <polygon points="116,46 142,22 124,60" fill="#09090B" stroke="#FFFFFF" strokeWidth="4.4" strokeLinejoin="round" />
            <ellipse cx="80" cy="54" rx="34" ry="27" fill="#18181B" stroke="#FFFFFF" strokeWidth="4.8" />
            <path d="M84 28A34 27 0 0 1 114 54A34 27 0 0 1 82 81Z" fill="#3F3F46" fillOpacity="0.55" />
            {/* Cracked White Steel Helmet + Chin Strap + Specular Highlight */}
            <path d="M44 46C46 19 114 19 116 46Z" fill="#D4D4D8" stroke="#09090B" strokeWidth="4.4" />
            <path d="M84 22C102 24 114 34 116 46H84Z" fill="#71717A" fillOpacity="0.65" />
            <path d="M54 34C64 24 78 24 84 27" stroke="#FFFFFF" strokeWidth="3.8" strokeLinecap="round" />
            <circle cx="52" cy="40" r="2.2" fill="#09090B" />
            <circle cx="108" cy="40" r="2.2" fill="#09090B" />
            {/* Asymmetric Hollow Eyes + Dog Snout + Snarling Fangs */}
            <circle cx="63" cy="50" r="9.5" fill="#FFFFFF" stroke="#09090B" strokeWidth="3" />
            <circle cx="96" cy="50" r="8" fill="#FFFFFF" stroke="#09090B" strokeWidth="3" />
            <g className={pupilCls}>
              <circle cx="65" cy="50" r="3.4" fill="#09090B" />
              <circle cx="95" cy="50" r="2.8" fill="#09090B" />
            </g>
            <LidCover living={livingCardArt} x={52} y={39} w={22} h={22} fill="#18181B" lashCol="#FFFFFF" delay="0.3s" />
            <LidCover living={livingCardArt} x={87} y={41} w={18} h={18} fill="#3F3F46" lashCol="#FFFFFF" delay="0.3s" />
            <path d="M52 38L72 44M106 40L88 44" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="80" cy="60" rx="8.5" ry="5" fill="#FFFFFF" stroke="#09090B" strokeWidth="2.8" />
            <g className={mouthACls}>
              <path d="M60 67Q80 80 100 67" fill="#000000" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" />
              <polygon points="65,69 69,76 73,70" fill="#FFFFFF" />
              <polygon points="87,70 91,76 95,69" fill="#FFFFFF" />
            </g>
            {livingCardArt && (
              <g className="lca-mouth-b">
                <path d="M62 69Q80 76 98 67" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" />
                <polygon points="87,68 91,75 95,68" fill="#FFFFFF" />
              </g>
            )}
            {/* Clawed Arm Gripping Bone-Club Prop */}
            <g className={propCls}>
              <path d="M108 112L122 82L134 52L144 56L136 90L148 94L138 116Z" fill="#27272A" stroke="#FFFFFF" strokeWidth="4.2" strokeLinejoin="round" />
              <path d="M126 16L138 56L146 54L134 14Z" fill="#FFFFFF" stroke="#09090B" strokeWidth="3.4" />
              <circle cx="126" cy="14" r="5" fill="#E4E4E7" stroke="#09090B" strokeWidth="2.4" />
              <circle cx="134" cy="12" r="5" fill="#E4E4E7" stroke="#09090B" strokeWidth="2.4" />
            </g>
          </>
        )}

        {/* 17. PAPER-BAG PHANTOM (SHADOW — PURE MONOCHROME B&W ULTRA-DETAILED) */}
        {motif === 'paper-bag-phantom' && (
          <>
            {/* 4-Layer Monochrome Checkerboard + Spectral Wisp Tendrils */}
            <rect width="160" height="128" fill="#09090B" />
            <rect x="0" y="0" width="40" height="32" fill="#27272A" />
            <rect x="80" y="0" width="40" height="32" fill="#27272A" />
            <rect x="40" y="32" width="40" height="32" fill="#27272A" />
            <rect x="120" y="32" width="40" height="32" fill="#27272A" />
            <rect x="0" y="64" width="40" height="32" fill="#3F3F46" />
            <rect x="80" y="64" width="40" height="32" fill="#3F3F46" />
            <path d="M18 98C8 72 26 56 18 32C32 48 36 70 28 98Z" fill="#71717A" stroke="#FFFFFF" strokeWidth="2.8" />
            <path d="M142 98C152 72 134 56 142 32C128 48 124 70 132 98Z" fill="#52525B" stroke="#FFFFFF" strokeWidth="2.8" />
            <circle cx="24" cy="22" r="3" fill="#FFFFFF" />
            <circle cx="136" cy="22" r="3" fill="#D4D4D8" />
            <ellipse cx="80" cy="123" rx="52" ry="7" fill="#000000" />
            {/* Tattered Cloak + Hanging Chain Lantern Prop */}
            <path d="M30 128L42 74H118L130 128Z" fill="#050507" stroke="#FFFFFF" strokeWidth="4.8" />
            <path d="M44 84L58 120M114 84L102 120" stroke="#52525B" strokeWidth="2.6" strokeLinecap="round" />
            <g className={propCls}>
              <line x1="22" y1="88" x2="22" y2="112" stroke="#D4D4D8" strokeWidth="3" strokeDasharray="3 2" />
              <rect x="14" y="108" width="16" height="16" rx="3" fill="#FFFFFF" stroke="#09090B" strokeWidth="3" />
              <rect x="18" y="112" width="8" height="8" fill="#09090B" />
            </g>
            {/* Crinkled Paper-Bag Head + Jagged Top + Duct-Tape Patch & Creases */}
            <polygon points="48,14 60,24 72,14 84,24 96,14 110,22 114,82 46,82" fill="#F4F4F5" stroke="#09090B" strokeWidth="4.8" strokeLinejoin="round" />
            <polygon points="86,18 110,22 114,82 86,82" fill="#D4D4D8" />
            <polygon points="98,20 110,22 114,82 100,82" fill="#A1A1AA" fillOpacity="0.65" />
            <polyline points="50,36 62,32 56,22" stroke="#71717A" strokeWidth="2.4" fill="none" />
            <rect x="92" y="26" width="16" height="6" transform="rotate(24 92 26)" fill="#52525B" stroke="#09090B" strokeWidth="2" />
            {/* Ripped Eye Holes + Hollow Glowing Eyes + Stitched Bag Smile */}
            <circle cx="64" cy="50" r="9" fill="#09090B" />
            <circle cx="96" cy="50" r="8" fill="#09090B" />
            <g className={pupilCls}>
              <circle cx="64" cy="50" r="3.4" fill="#FFFFFF" />
              <circle cx="96" cy="50" r="2.8" fill="#FFFFFF" />
            </g>
            <LidCover living={livingCardArt} x={55} y={41} w={18} h={18} fill="#F4F4F5" delay="0.8s" />
            <LidCover living={livingCardArt} x={88} y={42} w={16} h={16} fill="#D4D4D8" delay="0.8s" />
            <g className={mouthACls}>
              <path d="M62 68Q80 76 98 68" stroke="#09090B" strokeWidth="3.2" fill="none" strokeLinecap="round" />
              <line x1="68" y1="65" x2="68" y2="73" stroke="#09090B" strokeWidth="2.4" />
              <line x1="80" y1="67" x2="80" y2="75" stroke="#09090B" strokeWidth="2.4" />
              <line x1="92" y1="65" x2="92" y2="73" stroke="#09090B" strokeWidth="2.4" />
            </g>
            {livingCardArt && (
              <path d="M63 70Q80 65 97 70" stroke="#09090B" strokeWidth="3.4" fill="none" strokeLinecap="round" className="lca-mouth-b" />
            )}
            {/* Skeletal Clawed Hands */}
            <path d="M120 116L134 94L142 104L130 122Z" fill="#E4E4E7" stroke="#09090B" strokeWidth="3" />
          </>
        )}

        {/* 18. INVERTED CAT (SHADOW — PURE MONOCHROME B&W ULTRA-DETAILED) */}
        {motif === 'inverted-cat' && (
          <>
            {/* 4-Layer Concentric Starry Void Ring Backdrop */}
            <rect width="160" height="128" fill="#050507" />
            <circle cx="80" cy="64" r="56" fill="#18181B" stroke="#52525B" strokeWidth="3.2" />
            <circle cx="80" cy="64" r="42" fill="none" stroke="#3F3F46" strokeDasharray="7 5" strokeWidth="2.6" />
            <circle cx="22" cy="24" r="8" fill="#3F3F46" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1.5" />
            <circle cx="138" cy="24" r="8" fill="#3F3F46" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1.5" />
            <polygon points="18,98 28,88 26,104" fill="#FFFFFF" />
            <ellipse cx="80" cy="123" rx="52" ry="7" fill="#000000" />
            {/* Slashed Cat Scarf + Collar Bell + Shoulders */}
            <path d="M34 128L42 84H118L126 128Z" fill="#09090B" stroke="#FFFFFF" strokeWidth="4.8" />
            <path d="M84 84H118L126 128H84Z" fill="#27272A" />
            <path d="M40 94Q80 108 120 94" stroke="#E4E4E7" strokeWidth="5" fill="none" />
            <circle cx="80" cy="108" r="7" fill="#FFFFFF" stroke="#09090B" strokeWidth="2.8" />
            <line x1="80" y1="108" x2="80" y2="114" stroke="#09090B" strokeWidth="2.2" />
            {/* Notched Ears + Inverted Void Cat Head + Fur Highlights */}
            <polygon points="42,48 34,12 66,34" fill="#09090B" stroke="#FFFFFF" strokeWidth="4.8" strokeLinejoin="round" />
            <polygon points="118,48 126,12 94,34" fill="#09090B" stroke="#FFFFFF" strokeWidth="4.8" strokeLinejoin="round" />
            <ellipse cx="80" cy="62" rx="40" ry="33" fill="#09090B" stroke="#FFFFFF" strokeWidth="5.2" />
            <path d="M84 30A40 33 0 0 1 120 62A40 33 0 0 1 84 95Z" fill="#27272A" fillOpacity="0.65" />
            <path d="M52 38C60 32 70 31 76 32" stroke="#D4D4D8" strokeWidth="3.2" strokeLinecap="round" />
            {/* Asymmetrical Glowing Eyes + Cheshire Tooth Grin + Bent Whiskers */}
            <polygon points="48,47 71,56 53,64" fill="#FFFFFF" />
            <polygon points="112,49 90,56 107,63" fill="#FFFFFF" />
            <g className={pupilCls}>
              <circle cx="58" cy="56" r="2.8" fill="#09090B" />
              <circle cx="102" cy="56" r="2.6" fill="#09090B" />
            </g>
            <LidCover living={livingCardArt} x={47} y={46} w={25} h={19} fill="#09090B" lashCol="#FFFFFF" delay="1.0s" />
            <LidCover living={livingCardArt} x={89} y={48} w={23} h={17} fill="#27272A" lashCol="#FFFFFF" delay="1.0s" />
            <g className={mouthACls}>
              <path d="M48 74Q80 94 112 74L104 88Q80 96 56 88Z" fill="#FFFFFF" />
              <polygon points="56,77 62,86 68,78 74,88 80,79 86,88 92,78 98,86 104,77" fill="#09090B" />
            </g>
            {livingCardArt && (
              <g className="lca-mouth-b">
                <path d="M52 78Q80 90 108 78L100 86Q80 92 60 86Z" fill="#FFFFFF" />
                <polygon points="58,79 65,85 72,79 80,86 88,79 95,85 102,79" fill="#09090B" />
              </g>
            )}
            <path d="M22 66L44 70M20 78L44 76M116 70L138 64M116 76L136 80" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
            {/* Fishbone Scythe Prop + Slash Arcs */}
            <g className={propCls}>
              <line x1="142" y1="22" x2="128" y2="124" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
              <path d="M142 22C116 14 102 22 96 34C116 30 130 34 140 42Z" fill="#E4E4E7" stroke="#09090B" strokeWidth="3.4" />
              <polygon points="146,72 132,64 136,86" fill="#A1A1AA" stroke="#FFFFFF" strokeWidth="2.8" />
            </g>
          </>
        )}

        {/* 19. SPIRAL-EYE MASK (SHADOW — PURE MONOCHROME B&W ULTRA-DETAILED) */}
        {motif === 'spiral-eye-mask' && (
          <>
            {/* 4-Layer Spotlight Beams + Marionette Puppet Strings */}
            <rect width="160" height="128" fill="#18181B" />
            <polygon points="80,64 0,0 32,0" fill="#52525B" />
            <polygon points="80,64 66,0 94,0" fill="#D4D4D8" fillOpacity="0.35" />
            <polygon points="80,64 128,0 160,0" fill="#52525B" />
            <polygon points="80,64 0,58 0,88" fill="#3F3F46" />
            <polygon points="80,64 160,58 160,88" fill="#3F3F46" />
            <line x1="34" y1="0" x2="46" y2="90" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="1.8" />
            <line x1="126" y1="0" x2="114" y2="90" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="1.8" />
            <ellipse cx="80" cy="123" rx="54" ry="7" fill="#000000" />
            {/* Draped Void Cloak + Gnarled Marionette Claws */}
            <path d="M26 128L42 22Q80 6 118 22L134 128Z" fill="#09090B" stroke="#FFFFFF" strokeWidth="5" strokeLinejoin="round" />
            <path d="M84 16Q108 20 118 22L134 128H84Z" fill="#27272A" fillOpacity="0.62" />
            <path d="M40 86L58 124M120 86L102 124" stroke="#52525B" strokeWidth="2.8" />
            {/* Asymmetric Broken Crown Horns + Hanging Tassels */}
            <polygon points="56,30 48,10 68,24" fill="#E4E4E7" stroke="#09090B" strokeWidth="3.2" />
            <polygon points="94,24 106,14 102,32" fill="#A1A1AA" stroke="#09090B" strokeWidth="3.2" />
            {/* Cracked Porcelain Theater Mask + Giant Spiral Eye & Crescent Slit */}
            <ellipse cx="80" cy="60" rx="28" ry="34" fill="#FFFFFF" stroke="#09090B" strokeWidth="4.8" />
            <path d="M84 26A28 34 0 0 1 108 60A28 34 0 0 1 84 94Z" fill="#D4D4D8" fillOpacity="0.55" />
            <polyline points="96,34 88,46 98,54 90,68" stroke="#09090B" strokeWidth="2.6" fill="none" />
            <path
              d="M72 52C72 44 88 44 88 54C88 66 64 66 64 52C64 34 98 34 98 54C98 74 58 76 56 54"
              stroke="#09090B"
              strokeWidth="4.2"
              fill="none"
              strokeLinecap="round"
              className={pupilCls}
            />
            <circle cx="80" cy="52" r="3.6" fill="#09090B" className={pupilCls} />
            <LidCover living={livingCardArt} x={60} y={36} w={36} h={32} fill="#FFFFFF" delay="1.3s" />
            <line x1="72" y1="80" x2="88" y2="80" stroke="#09090B" strokeWidth="3.6" strokeLinecap="round" className={mouthACls} />
            {livingCardArt && (
              <ellipse cx="80" cy="80" rx="5" ry="4" fill="#09090B" className="lca-mouth-b" />
            )}
            {/* Puppeteer Clawed Hands & Floating Shard */}
            <g className={propCls}>
              <path d="M18 96L38 86L44 98L28 108Z" fill="#F4F4F5" stroke="#09090B" strokeWidth="3" />
              <path d="M142 96L122 86L116 98L132 108Z" fill="#D4D4D8" stroke="#09090B" strokeWidth="3" />
            </g>
          </>
        )}

        {/* 20. CRACKED STATUE (SHADOW — PURE MONOCHROME B&W ULTRA-DETAILED) */}
        {motif === 'cracked-statue' && (
          <>
            {/* 4-Layer Ruined Temple Pillars + Floating Marble Dust Shards */}
            <rect width="160" height="128" fill="#09090B" />
            <rect x="8" y="0" width="22" height="128" fill="#18181B" stroke="#3F3F46" strokeWidth="2.6" />
            <rect x="130" y="0" width="22" height="128" fill="#18181B" stroke="#3F3F46" strokeWidth="2.6" />
            <path d="M10 110C6 64 32 46 22 14C42 32 46 66 36 114Z" fill="#3F3F46" />
            <path d="M150 110C154 64 128 46 138 14C118 32 114 66 124 114Z" fill="#52525B" />
            <polygon points="28,26 36,20 34,32" fill="#E4E4E7" />
            <ellipse cx="80" cy="123" rx="52" ry="7" fill="#000000" />
            {/* Draped Marble Toga Shoulders + Broken Stone Tablet Sword */}
            <path d="M36 128L46 86H114L124 128Z" fill="#71717A" stroke="#09090B" strokeWidth="5.2" />
            <path d="M84 86H114L124 128H84Z" fill="#3F3F46" />
            <path d="M46 92L78 124M56 88L92 124" stroke="#E4E4E7" strokeWidth="3" strokeLinecap="round" />
            <polygon points="118,54 134,50 130,118 114,116" fill="#D4D4D8" stroke="#09090B" strokeWidth="4" strokeLinejoin="round" />
            {/* Chiseled Statue Head + Multi-Tier Marble Shading + Half-Snapped Crown */}
            <path d="M54 34H106L102 86H58Z" fill="#A1A1AA" stroke="#09090B" strokeWidth="5.2" strokeLinejoin="round" />
            <path d="M84 34H106L102 86H84Z" fill="#52525B" />
            <path d="M96 34H106L102 86H94Z" fill="#27272A" fillOpacity="0.65" />
            <path d="M60 44V74" stroke="#F4F4F5" strokeWidth="4" strokeLinecap="round" />
            <polygon points="52,36 52,14 68,26 78,12 86,28 108,22 106,36" fill="#D4D4D8" stroke="#09090B" strokeWidth="4.4" strokeLinejoin="round" />
            {/* Hollow Shadow Eye + Glowing Right Eye + Deep Fissure Cracks */}
            <polygon points="60,54 74,56 64,62" fill="#09090B" />
            <ellipse cx="92" cy="56" rx="8" ry="6" fill="#09090B" />
            <circle cx="92" cy="56" r="3.8" fill="#FFFFFF" className={pupilCls} />
            <LidCover living={livingCardArt} x={83} y={49} w={18} h={14} fill="#52525B" lashCol="#09090B" delay="0.6s" />
            <polyline points="80,36 74,50 82,62 72,78 82,98" stroke="#09090B" strokeWidth="4.2" fill="none" strokeLinecap="round" />
            <polyline points="102,48 90,64 102,76" stroke="#09090B" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <line x1="70" y1="74" x2="88" y2="74" stroke="#09090B" strokeWidth="3.6" strokeLinecap="round" className={mouthACls} />
            {livingCardArt && (
              <ellipse cx="79" cy="75" rx="6" ry="3.2" fill="#09090B" className="lca-mouth-b" />
            )}
          </>
        )}
      </g>

      {/* Dark-Fantasy Chiaroscuro Vignette & Warm Top Gold Rim-Light */}
      <rect width="160" height="128" fill={`url(#or-vig-${uid})`} />
      <rect width="160" height="58" fill={`url(#or-rim-${uid})`} />
      <rect
        x="0"
        y="108"
        width="160"
        height="20"
        fill="#07050B"
        fillOpacity={isShadow ? '0.45' : '0.35'}
      />
    </svg>
  );
});

/* Compact mini crest / silhouette for Current Deck 5/5 slots & Collection rows */
export const CardMiniCrestSvg: React.FC<{
  name: string;
  special: CardSpecial;
  rarity: CardRarity;
  className?: string;
}> = ({ name, special, rarity, className = 'w-5 h-5' }) => {
  const isShadow = rarity === 'SHADOW';
  const accent = isShadow
    ? '#E4E4E7'
    : special === 'Shield'
      ? '#38BDF8'
      : special === 'Pierce' || special === 'Double Attack'
        ? '#F97316'
        : '#A855F7';

  return (
    <div
      className={`rounded-md overflow-hidden border border-[#09060E] shrink-0 ${className}`}
      style={{ backgroundColor: accent }}
      aria-hidden="true"
    >
      <CardVectorIllustration
        name={name}
        special={special}
        rarity={rarity}
        className="w-full h-full"
      />
    </div>
  );
};
