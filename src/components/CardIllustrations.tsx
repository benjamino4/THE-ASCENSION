import React, { useId } from 'react';
import type { CardRarity, CardSpecial } from '../gameState';

export type CardMotifKey =
  | 'igris-knight'
  | 'steel-wolf'
  | 'stormblade-lancer'
  | 'phantom-blade'
  | 'sovereign-ash'
  | 'rulers-authority'
  | 'ironclad-sentry'
  | 'azure-aegis'
  | 'tower-bastion'
  | 'umbral-syphon'
  | 'crimson-channeler'
  | 'sable-choir'
  | 'crimson-fang'
  | 'ashen-cleaver'
  | 'dusk-halberd'
  | 'abyssal-aegis'
  | 'citadel-titan'
  | 'runed-rampart'
  | 'soul-siphon'
  | 'astral-pulse'
  | 'void-thief'
  | 'sanguine-vessel'
  | 'cobalt-stormblade'
  | 'glacier-bulwark'
  | 'zephyr-conduit'
  | 'tempest-twinedge'
  | 'mirage-siphoner'
  | 'skybreaker-lance'
  | 'frostplate-warden'
  | 'tactician-sigil'
  | 'silver-mendicant'
  | 'blood-cerberus'
  | 'obsidian-ward'
  | 'crimson-leech'
  | 'scarlet-reaver'
  | 'cinder-bastion'
  | 'vex-edge'
  | 'hellfire-halberd'
  | 'abyssal-sentinel'
  | 'blood-altar'
  | 'rift-executioner'
  | 'basalt-guardian'
  | 'hex-binder';

const EXACT_MOTIF_MAP: Record<string, CardMotifKey> = {
  'igris, blood-red': 'igris-knight',
  'steel fang wolf': 'steel-wolf',
  'stormblade lancer': 'stormblade-lancer',
  'arcane phantom blade': 'phantom-blade',
  'sovereign of ash': 'sovereign-ash',
  "ruler's authority": 'rulers-authority',
  'ironclad sentry': 'ironclad-sentry',
  'azure ward aegis': 'azure-aegis',
  'tank, iron wall': 'tower-bastion',
  'shadow tank, iron wall': 'tower-bastion',
  'umbral syphon': 'umbral-syphon',
  'crimson elixir': 'crimson-channeler',
  'astral crown reaver': 'sable-choir',
  'crimson fang': 'crimson-fang',
  'ashen cleaver': 'ashen-cleaver',
  'dusk halberd': 'dusk-halberd',
  'abyssal aegis': 'abyssal-aegis',
  'iron bastion': 'ironclad-sentry',
  'citadel titan': 'citadel-titan',
  'runed rampart': 'runed-rampart',
  'soul siphon': 'soul-siphon',
  'astral pulse': 'astral-pulse',
  'void thief': 'void-thief',
  'sanguine vessel': 'sanguine-vessel',
  'cobalt stormblade': 'cobalt-stormblade',
  'glacier bulwark': 'glacier-bulwark',
  'zephyr conduit': 'zephyr-conduit',
  'tempest twin-edge': 'tempest-twinedge',
  'azure tower shield': 'azure-aegis',
  'mirage siphoner': 'mirage-siphoner',
  'skybreaker lance': 'skybreaker-lance',
  'frostplate warden': 'frostplate-warden',
  'tactician sigil': 'tactician-sigil',
  'silver mendicant': 'silver-mendicant',
  'blood-fang cerberus': 'blood-cerberus',
  'obsidian ward': 'obsidian-ward',
  'crimson leech': 'crimson-leech',
  'scarlet reaver': 'scarlet-reaver',
  'cinder bastion': 'cinder-bastion',
  'vex sovereign edge': 'vex-edge',
  'hellfire halberd': 'hellfire-halberd',
  'abyssal sentinel': 'abyssal-sentinel',
  'blood altar': 'blood-altar',
  'rift executioner': 'rift-executioner',
  'basalt guardian': 'basalt-guardian',
  'hex binder': 'hex-binder',
};

export function resolveCardMotif(name: string, special: CardSpecial): CardMotifKey {
  const clean = name.trim().toLowerCase().replace(/^shadow\s+/, '');
  if (EXACT_MOTIF_MAP[clean]) return EXACT_MOTIF_MAP[clean];
  if (clean.includes('wolf')) return 'steel-wolf';
  if (clean.includes('cerberus') || clean.includes('fang')) return 'blood-cerberus';
  if (clean.includes('igris')) return 'igris-knight';
  if (clean.includes('lancer') || clean.includes('lance')) return 'stormblade-lancer';
  if (clean.includes('sovereign') || clean.includes('ash')) return 'sovereign-ash';
  if (clean.includes('phantom') || clean.includes('blade')) return 'phantom-blade';
  if (clean.includes('tank') || clean.includes('wall') || clean.includes('tower')) return 'tower-bastion';
  if (clean.includes('ruler') || clean.includes('wing')) return 'rulers-authority';
  if (clean.includes('sentry') || clean.includes('bastion')) return 'ironclad-sentry';
  if (clean.includes('aegis') || clean.includes('ward')) return 'azure-aegis';
  if (clean.includes('syphon') || clean.includes('siphon')) return 'umbral-syphon';
  if (clean.includes('elixir') || clean.includes('vessel')) return 'crimson-channeler';
  if (clean.includes('choir') || clean.includes('crown') || clean.includes('reaver')) return 'sable-choir';
  if (special === 'Pierce') return 'stormblade-lancer';
  if (special === 'Double Attack') return 'igris-knight';
  if (special === 'Shield') return 'rulers-authority';
  if (special === 'Heal') return 'crimson-channeler';
  if (special === 'Drain') return 'umbral-syphon';
  return 'sable-choir';
}

interface Palette {
  isShadow: boolean;
  bg0: string;
  bg1: string;
  bg2: string;
  bg3: string;
  primary: string;
  primaryDark: string;
  bright: string;
  accent: string;
  rim: string;
  ink: string;
  pureWhite: string;
  voidBlack: string;
}

function buildPalette(special: CardSpecial, rarity: CardRarity): Palette {
  const isShadow = rarity === 'SHADOW';
  if (isShadow) {
    return {
      isShadow: true,
      bg0: '#A1A1AA',
      bg1: '#3F3F46',
      bg2: '#141418',
      bg3: '#030305',
      primary: '#71717A',
      primaryDark: '#18181B',
      bright: '#F4F4F5',
      accent: '#E4E4E7',
      rim: '#FFFFFF',
      ink: '#030305',
      pureWhite: '#FFFFFF',
      voidBlack: '#030305',
    };
  }
  if (special === 'Pierce' || special === 'Double Attack') {
    // WARRIOR: crimson-amber depth + pure white / void black contrast
    return {
      isShadow: false,
      bg0: '#FDBA74',
      bg1: '#DC2626',
      bg2: '#450A0A',
      bg3: '#050206',
      primary: '#EA580C',
      primaryDark: '#7F1D1D',
      bright: '#FEF3C7',
      accent: '#F59E0B',
      rim: '#FFF7ED',
      ink: '#060308',
      pureWhite: '#FFFFFF',
      voidBlack: '#030305',
    };
  }
  if (special === 'Shield') {
    // SENTINEL: royal-blue / jade depth + pure white / void black contrast
    return {
      isShadow: false,
      bg0: '#5EEAD4',
      bg1: '#0284C7',
      bg2: '#0F172A',
      bg3: '#030612',
      primary: '#1D4ED8',
      primaryDark: '#0C2D6B',
      bright: '#CCFBF1',
      accent: '#10B981',
      rim: '#ECFEFF',
      ink: '#030611',
      pureWhite: '#FFFFFF',
      voidBlack: '#030305',
    };
  }
  if (special === 'Heal') {
    // MAGE (Crimson/Jade Channeler): amethyst-violet + crimson-rose/emerald accents
    return {
      isShadow: false,
      bg0: '#FB7185',
      bg1: '#7C3AED',
      bg2: '#2E1065',
      bg3: '#05020C',
      primary: '#9333EA',
      primaryDark: '#4C1D95',
      bright: '#FFE4E6',
      accent: '#F43F5E',
      rim: '#FFF1F2',
      ink: '#05020A',
      pureWhite: '#FFFFFF',
      voidBlack: '#030305',
    };
  }
  // MAGE (Drain / Steal): deep amethyst-violet + eerie cyan-white contrast
  return {
    isShadow: false,
    bg0: '#E879F9',
    bg1: '#6D28D9',
    bg2: '#240B4B',
    bg3: '#04020B',
    primary: '#7C3AED',
    primaryDark: '#3B0764',
    bright: '#F3E8FF',
    accent: '#C084FC',
    rim: '#FAF5FF',
    ink: '#040209',
    pureWhite: '#FFFFFF',
    voidBlack: '#030305',
  };
}

export const CardVectorIllustration: React.FC<{
  name: string;
  special: CardSpecial;
  rarity: CardRarity;
  className?: string;
}> = ({ name, special, rarity, className = 'w-full h-full' }) => {
  const motif = resolveCardMotif(name, special);
  const p = buildPalette(special, rarity);
  const uid = useId().replace(/:/g, '');

  return (
    <svg viewBox="0 0 120 96" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`bg-${uid}`} cx="44%" cy="38%" r="72%">
          <stop offset="0%" stopColor={p.bg0} stopOpacity={p.isShadow ? '0.68' : '0.88'} />
          <stop offset="38%" stopColor={p.bg1} stopOpacity={p.isShadow ? '0.52' : '0.72'} />
          <stop offset="72%" stopColor={p.bg2} stopOpacity="0.94" />
          <stop offset="100%" stopColor={p.bg3} stopOpacity="1" />
        </radialGradient>
        <linearGradient id={`metal-${uid}`} x1="12" y1="8" x2="108" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.pureWhite} />
          <stop offset="34%" stopColor={p.bright} />
          <stop offset="72%" stopColor={p.primary} />
          <stop offset="100%" stopColor={p.voidBlack} />
        </linearGradient>
        <linearGradient id={`blade-${uid}`} x1="24" y1="6" x2="96" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.pureWhite} />
          <stop offset="45%" stopColor={p.accent} />
          <stop offset="100%" stopColor={p.primaryDark} />
        </linearGradient>
        <linearGradient id={`shadowDeep-${uid}`} x1="0" y1="0" x2="120" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.voidBlack} stopOpacity="0" />
          <stop offset="68%" stopColor={p.voidBlack} stopOpacity="0.24" />
          <stop offset="100%" stopColor={p.voidBlack} stopOpacity="0.62" />
        </linearGradient>
      </defs>

      {/* 1. Multi-stop 4-layer dramatic backdrop */}
      <rect width="120" height="96" fill={`url(#bg-${uid})`} />

      {/* 2. Atmospheric background rays / ground horizon */}
      <polygon points="0,0 54,0 24,42 0,24" fill={p.rim} fillOpacity={p.isShadow ? '0.1' : '0.16'} />
      <polygon points="60,46 0,10 18,0" fill={p.bright} fillOpacity="0.09" />
      <polygon points="60,46 120,10 102,0" fill={p.bright} fillOpacity="0.08" />
      <polygon points="0,96 0,68 24,56 54,70 88,54 120,66 120,96" fill={p.voidBlack} fillOpacity="0.86" />
      <polygon points="0,96 0,80 34,70 64,82 96,70 120,82 120,96" fill={p.voidBlack} />

      {/* 3. Spectral B&W smoky plumes & fracture arcs when SHADOW */}
      {p.isShadow && (
        <>
          <path d="M8 94C6 58 24 44 12 12C28 24 34 48 26 76L44 96H8Z" fill="#030305" fillOpacity="0.82" stroke="#D4D4D8" strokeOpacity="0.4" strokeWidth="1" />
          <path d="M112 94C114 58 96 44 108 12C92 24 86 48 94 76L76 96H112Z" fill="#030305" fillOpacity="0.82" stroke="#A1A1AA" strokeOpacity="0.35" strokeWidth="1" />
          <polyline points="6,18 18,24 12,34" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1" />
          <polyline points="114,22 102,30 108,40" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" />
        </>
      )}

      {/* 4. Motif-Specific 16-30 Layer Painting */}
      {motif === 'igris-knight' && (
        <>
          {/* Cast shadow + halo eclipse */}
          <circle cx="62" cy="36" r="27" fill={p.voidBlack} fillOpacity="0.72" />
          <circle cx="60" cy="34" r="25" fill={p.primaryDark} fillOpacity="0.5" stroke={p.accent} strokeWidth="1.8" />
          {/* Flowing crimson-stained plume behind helm */}
          <path d="M60 10C78 2 102 8 112 28C96 20 82 24 72 34L62 24Z" fill={`url(#blade-${uid})`} stroke={p.ink} strokeWidth="2" />
          <path d="M68 18C82 14 96 17 104 26" stroke={p.pureWhite} strokeOpacity="0.7" strokeWidth="1.1" />
          {/* Tattered obsidian cape & jagged pauldrons */}
          <path d="M12 96C12 64 28 52 20 32C32 42 36 58 32 82L48 96H12Z" fill={p.primaryDark} stroke={p.ink} strokeWidth="2" />
          <path d="M108 96C108 64 92 52 100 32C88 42 84 58 88 82L72 96H108Z" fill={p.voidBlack} stroke={p.ink} strokeWidth="2" />
          <polygon points="15,68 42,46 49,92 18,96" fill={p.primaryDark} stroke={p.rim} strokeOpacity="0.55" strokeWidth="1.4" />
          <polygon points="105,68 78,46 71,92 102,96" fill={p.voidBlack} stroke={p.ink} strokeWidth="1.8" />
          <polygon points="22,63 40,50 37,60 23,71" fill={p.accent} />
          {/* Twin Curved Knight Horns */}
          <path d="M47 26C38 18 32 10 35 3C41 9 46 15 51 20Z" fill={p.pureWhite} stroke={p.ink} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M73 26C82 18 88 10 85 3C79 9 74 15 69 20Z" fill={p.primary} stroke={p.ink} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Cracked Obsidian Knight Helm (Top-Left Lit, Bottom-Right Void Shadow) */}
          <polygon points="60,11 75,24 71,47 60,54 49,47 45,24" fill="#181224" stroke={p.ink} strokeWidth="2.2" />
          <polygon points="60,11 60,54 49,47 45,24" fill={p.primaryDark} fillOpacity="0.45" />
          <polygon points="60,11 75,24 71,47 60,54" fill={p.voidBlack} fillOpacity="0.72" />
          <polyline points="48,26 54,29 52,33" stroke={p.pureWhite} strokeOpacity="0.78" strokeWidth="1.1" />
          <polyline points="68,38 64,43 67,47" stroke={p.accent} strokeWidth="1.1" />
          {/* Pure White Glowing Eye Slits + Void Slit Core */}
          <polygon points="48,29 58,33 58,37 49,35" fill={p.pureWhite} />
          <polygon points="72,29 62,33 62,37 71,35" fill={p.pureWhite} />
          <polygon points="51,32 56,33.5 52,34.5" fill={p.voidBlack} />
          <polygon points="69,32 64,33.5 68,34.5" fill={p.voidBlack} />
          {/* Jagged Greatsword with Ember Cracks */}
          <polygon points="60,38 67,48 65,96 55,96 53,48" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2" />
          <polygon points="60,38 67,48 65,96 60,96" fill={p.voidBlack} fillOpacity="0.52" />
          <polyline points="59,56 62,64 58,72 62,82" stroke={p.pureWhite} strokeWidth="1.3" />
          <polygon points="38,50 82,50 75,56 45,56" fill={p.accent} stroke={p.ink} strokeWidth="1.6" />
          <polygon points="60,47 64,53 60,59 56,53" fill={p.pureWhite} stroke={p.ink} strokeWidth="1" />
          {/* Drifting White-Hot Embers */}
          <polygon points="20,22 23,25 20,28 17,25" fill={p.pureWhite} />
          <polygon points="96,42 99,45 96,48 93,45" fill={p.bright} />
          <circle cx="28" cy="40" r="1.4" fill={p.pureWhite} />
          <circle cx="92" cy="18" r="1.2" fill={p.accent} />
        </>
      )}

      {motif === 'steel-wolf' && (
        <>
          {/* Cast wolf shadow + Ember breath plumes */}
          <path d="M10 66C24 62 34 68 42 74L28 84C18 80 12 74 10 66Z" fill={p.pureWhite} fillOpacity="0.32" />
          <path d="M110 66C96 62 86 68 78 74L92 84C102 80 108 74 110 66Z" fill={p.accent} fillOpacity="0.4" />
          {/* Armored Lupine Mane & Ears */}
          <path d="M14 42L26 10L44 24L60 6L76 24L94 10L106 42L92 68L60 92L28 68Z" fill={p.primaryDark} stroke={p.ink} strokeWidth="2.2" />
          <polygon points="26,10 44,24 34,36" fill={p.bright} stroke={p.ink} strokeWidth="1.4" />
          <polygon points="94,10 76,24 86,36" fill={p.primary} stroke={p.ink} strokeWidth="1.4" />
          {/* Steel Armored Wolf Skull Plates */}
          <path d="M26 26L45 14L54 30H66L75 14L94 26L82 60L60 88L38 60Z" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2.2" />
          <polygon points="60,18 76,26 82,60 60,88" fill={p.voidBlack} fillOpacity="0.58" />
          {/* Riveted Steel Muzzle Guard */}
          <polygon points="48,34 60,28 72,34 68,58 52,58" fill="#1C1924" stroke={p.rim} strokeWidth="1.4" />
          <circle cx="53" cy="39" r="1.2" fill={p.pureWhite} />
          <circle cx="67" cy="39" r="1.2" fill={p.accent} />
          {/* Snarling Amber/White Hollow Eyes */}
          <polygon points="34,36 52,44 40,51" fill={p.pureWhite} stroke={p.ink} strokeWidth="1.4" />
          <polygon points="86,36 68,44 80,51" fill={p.pureWhite} stroke={p.ink} strokeWidth="1.4" />
          <polygon points="39,40 48,44 42,47" fill={p.voidBlack} />
          <polygon points="81,40 72,44 78,47" fill={p.voidBlack} />
          {/* Deep Black Maw & Pure White Serrated Fangs */}
          <polygon points="40,58 80,58 72,82 60,90 48,82" fill={p.voidBlack} stroke={p.rim} strokeOpacity="0.45" strokeWidth="1.2" />
          <polygon points="42,58 47,76 53,61 60,81 67,61 73,76 78,58 70,64 60,62 50,64" fill={p.pureWhite} stroke={p.ink} strokeWidth="1.3" />
          <polygon points="48,82 54,71 60,78 66,71 72,82 60,88" fill={p.bright} />
          {/* Steam & White Ash Sparks */}
          <polygon points="18,22 22,25 18,28 14,25" fill={p.pureWhite} />
          <polygon points="102,24 105,27 102,30 99,27" fill={p.accent} />
        </>
      )}

      {motif === 'stormblade-lancer' && (
        <>
          {/* Crackling diagonal lightning aura */}
          <polyline points="12,14 34,26 24,38 48,50" stroke={p.pureWhite} strokeWidth="2.2" strokeLinejoin="round" />
          <polyline points="108,80 86,68 96,56 72,44" stroke={p.accent} strokeWidth="2" strokeLinejoin="round" />
          {/* Lunging Armored Lancer Silhouette */}
          <polygon points="24,96 38,44 62,34 84,48 94,96" fill={p.voidBlack} stroke={p.rim} strokeOpacity="0.65" strokeWidth="1.6" />
          {/* Spiked Pauldron + Sallet Visor Helm */}
          <polygon points="26,58 46,38 52,66 28,74" fill={p.primary} stroke={p.ink} strokeWidth="2" />
          <polygon points="46,38 58,44 48,58" fill={p.pureWhite} fillOpacity="0.45" />
          <polygon points="50,20 64,12 78,24 72,42 54,44" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2" />
          {/* Single Piercing Visor Eye Slit */}
          <polygon points="56,28 73,27 70,32 58,33" fill={p.voidBlack} />
          <polygon points="61,29 70,29 67,31.5 60,31.5" fill={p.pureWhite} />
          {/* Sweeping Tattered War Pennant */}
          <path d="M50 18C32 10 18 14 8 28C22 24 34 26 46 32Z" fill={p.primaryDark} stroke={p.accent} strokeWidth="1.2" />
          {/* Giant Diagonal Storm Lance */}
          <polygon points="108,6 82,24 22,82 28,88 88,30" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2.2" />
          <polygon points="108,6 92,30 82,24" fill={p.pureWhite} />
          <polygon points="48,54 62,68 54,74 42,60" fill={p.accent} stroke={p.ink} strokeWidth="1.4" />
          {/* Floating white storm shards */}
          <polygon points="94,54 102,50 98,59" fill={p.pureWhite} />
          <polygon points="20,44 26,40 23,48" fill={p.bright} />
        </>
      )}

      {motif === 'phantom-blade' && (
        <>
          {/* Arcane Chains & Abyssal Void Ring */}
          <circle cx="60" cy="48" r="29" fill={p.voidBlack} stroke={p.accent} strokeOpacity="0.65" strokeWidth="1.8" />
          <polyline points="16,20 34,36 28,44 46,56" stroke={p.bright} strokeWidth="1.6" strokeDasharray="4 3" />
          <polyline points="104,20 86,36 92,44 74,56" stroke={p.bright} strokeWidth="1.6" strokeDasharray="4 3" />
          {/* Twin Crossed Cursed Greatswords */}
          <polygon points="20,8 34,12 92,76 82,86 24,22" fill={`url(#blade-${uid})`} stroke={p.ink} strokeWidth="2" />
          <polygon points="100,8 86,12 28,76 38,86 96,22" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2" />
          {/* Hollow Phantom Chestplate & Clawed Gauntlets */}
          <polygon points="44,44 60,36 76,44 70,74 60,82 50,74" fill={p.voidBlack} stroke={p.pureWhite} strokeWidth="1.6" />
          <polygon points="60,44 67,56 60,68 53,56" fill={p.pureWhite} />
          <polygon points="60,49 63,56 60,63 57,56" fill={p.voidBlack} />
          <polygon points="18,62 34,54 38,68 24,74" fill={p.primaryDark} stroke={p.rim} strokeWidth="1.4" />
          <polygon points="102,62 86,54 82,68 96,74" fill={p.primaryDark} stroke={p.rim} strokeWidth="1.4" />
          {/* Floating white rune shards */}
          <polygon points="60,12 64,20 60,28 56,20" fill={p.pureWhite} />
          <polygon points="60,82 63,88 60,94 57,88" fill={p.accent} />
        </>
      )}

      {motif === 'sovereign-ash' && (
        <>
          {/* Broken Obsidian Throne Spires */}
          <polygon points="24,96 30,22 42,36 44,96" fill={p.voidBlack} stroke={p.primary} strokeWidth="1.5" />
          <polygon points="96,96 90,14 76,34 74,96" fill={p.voidBlack} stroke={p.primaryDark} strokeWidth="1.5" />
          <polygon points="46,96 48,30 60,18 72,30 74,96" fill="#120810" stroke={p.ink} strokeWidth="2" />
          {/* Floating Jagged Iron Crown */}
          <polygon points="39,24 46,6 54,18 60,4 66,18 74,6 81,24 72,29 48,29" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="1.8" />
          {/* Pure White Hollow Crown Eye */}
          <polygon points="60,12 64,19 60,26 56,19" fill={p.pureWhite} />
          <polygon points="60,15 62,19 60,23 58,19" fill={p.voidBlack} />
          {/* Bowed Void-Cloaked Regent Silhouette */}
          <path d="M22 96C26 62 40 40 60 36C80 40 94 62 98 96Z" fill={p.voidBlack} stroke={p.rim} strokeOpacity="0.55" strokeWidth="1.6" />
          <polygon points="47,36 60,28 73,36 67,56 53,56" fill="#08050C" stroke={p.accent} strokeWidth="1.4" />
          <polygon points="51,42 58,44 52,46" fill={p.pureWhite} />
          <polygon points="69,42 62,44 68,46" fill={p.pureWhite} />
          {/* Shattered Blade Planted Downward */}
          <polygon points="57,54 63,54 62,92 58,92" fill={p.bright} stroke={p.ink} strokeWidth="1.5" />
          <polygon points="44,58 76,58 70,63 50,63" fill={p.accent} stroke={p.ink} strokeWidth="1.3" />
          <polygon points="55,74 66,70 61,79" fill={p.voidBlack} />
          {/* Falling Pure White Ash Flakes */}
          <circle cx="18" cy="24" r="1.5" fill={p.pureWhite} />
          <circle cx="28" cy="54" r="1.2" fill={p.pureWhite} />
          <circle cx="96" cy="36" r="1.6" fill={p.pureWhite} />
          <circle cx="86" cy="68" r="1.3" fill={p.bright} />
          <polygon points="104,54 107,57 104,60 101,57" fill={p.pureWhite} />
        </>
      )}

      {motif === 'rulers-authority' && (
        <>
          {/* Dark Stone Sanctuary Pillars */}
          <rect x="12" y="10" width="16" height="86" fill={p.voidBlack} stroke={p.primaryDark} strokeWidth="1.4" />
          <rect x="92" y="10" width="16" height="86" fill={p.voidBlack} stroke={p.primaryDark} strokeWidth="1.4" />
          {/* Layered Angular Steel-Feather Wings */}
          <polygon points="34,34 4,14 14,44 34,48" fill={p.bright} stroke={p.ink} strokeWidth="1.8" />
          <polygon points="32,48 8,44 18,68 36,64" fill={p.primary} stroke={p.ink} strokeWidth="1.8" />
          <polygon points="86,34 116,14 106,44 86,48" fill={p.primary} stroke={p.ink} strokeWidth="1.8" />
          <polygon points="88,48 112,44 102,68 84,64" fill={p.primaryDark} stroke={p.ink} strokeWidth="1.8" />
          {/* Cast Shadow + Royal Heater Shield */}
          <path d="M62 18C47 25 34 26 26 23L29 58C32 76 44 87 62 94C80 87 92 76 95 58L98 23C90 26 77 25 62 18Z" fill={p.voidBlack} fillOpacity="0.9" />
          <path d="M60 15C45 22 32 23 24 20L27 55C30 73 42 84 60 91C78 84 90 73 93 55L96 20C88 23 75 22 60 15Z" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2.2" />
          <path d="M60 22C48 27 37 28 31 26L33.5 54C36 69 46 78 60 84C74 78 84 69 86.5 54L89 26C83 28 72 27 60 22Z" fill={p.primaryDark} stroke={p.rim} strokeWidth="1.4" />
          {/* Glowing Jade/White Authority Star Core */}
          <polygon points="60,31 66,46 80,52 66,58 60,73 54,58 40,52 54,46" fill={p.accent} stroke={p.pureWhite} strokeWidth="1.2" />
          <polygon points="60,42 65,52 60,62 55,52" fill={p.pureWhite} />
          <circle cx="60" cy="52" r="2.6" fill={p.voidBlack} />
        </>
      )}

      {motif === 'ironclad-sentry' && (
        <>
          {/* Crenellated Iron Battlement Wall */}
          <polygon points="0,96 0,56 16,56 16,66 34,66 34,56 86,56 86,66 104,66 104,56 120,56 120,96" fill={p.voidBlack} stroke={p.bright} strokeOpacity="0.45" strokeWidth="1.6" />
          <path d="M18 76H102M42 58V94M78 58V94" stroke={p.accent} strokeOpacity="0.45" strokeWidth="1.2" />
          {/* Riveted Iron Sentry Bust & Bolted Kite Shield */}
          <polygon points="24,84 36,36 60,26 84,36 96,84" fill={p.primaryDark} stroke={p.ink} strokeWidth="2.2" />
          <polygon points="44,12 60,6 76,12 78,40 60,46 42,40" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2.2" />
          <polygon points="60,6 76,12 78,40 60,46" fill={p.voidBlack} fillOpacity="0.58" />
          {/* Narrow T-Visor with Pure White Eye Slit */}
          <polygon points="46,21 74,21 74,26 63,26 63,39 57,39 57,26 46,26" fill={p.voidBlack} />
          <rect x="49" y="22.5" width="22" height="2.4" fill={p.pureWhite} />
          {/* Riveted Kite Shield Front */}
          <polygon points="36,44 84,44 80,76 60,92 40,76" fill={p.primary} stroke={p.rim} strokeWidth="1.8" />
          <polygon points="60,44 84,44 80,76 60,92" fill={p.voidBlack} fillOpacity="0.52" />
          <polygon points="60,52 68,66 60,80 52,66" fill={p.pureWhite} />
          <circle cx="42" cy="50" r="1.4" fill={p.pureWhite} />
          <circle cx="78" cy="50" r="1.4" fill={p.accent} />
        </>
      )}

      {motif === 'azure-aegis' && (
        <>
          {/* Swirling Jade-Cyan Mist Ribbons */}
          <path d="M8 74C16 40 38 22 72 16C48 32 32 52 24 82Z" fill={p.accent} fillOpacity="0.6" />
          <path d="M112 74C104 40 82 22 48 16C72 32 88 52 96 82Z" fill={p.bright} fillOpacity="0.45" />
          {/* Massive Cracked Abyssal Dome Shield */}
          <ellipse cx="62" cy="50" rx="38" ry="38" fill={p.voidBlack} />
          <ellipse cx="60" cy="48" rx="36" ry="36" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2.4" />
          <ellipse cx="60" cy="48" rx="28" ry="28" fill={p.voidBlack} stroke={p.rim} strokeWidth="1.4" />
          {/* Pale White Rune Fractures radiating from Core Eye */}
          <polyline points="60,48 40,30 32,26" stroke={p.pureWhite} strokeWidth="1.8" />
          <polyline points="60,48 82,32 90,26" stroke={p.pureWhite} strokeWidth="1.5" />
          <polyline points="60,48 38,68 28,74" stroke={p.accent} strokeWidth="1.8" />
          <polyline points="60,48 80,66 88,76" stroke={p.pureWhite} strokeWidth="1.4" />
          {/* Abyssal Jade Eye Core */}
          <polygon points="60,33 74,48 60,63 46,48" fill={p.accent} stroke={p.pureWhite} strokeWidth="1.5" />
          <polygon points="60,39 66,48 60,57 54,48" fill={p.voidBlack} />
          <circle cx="60" cy="48" r="2.4" fill={p.pureWhite} />
        </>
      )}

      {motif === 'tower-bastion' && (
        <>
          {/* Towering Stone/Iron Bastion Wall with Arched Gate & Solid Cast Shadow */}
          <polygon points="24,96 24,14 38,8 88,8 102,14 102,96" fill={p.voidBlack} fillOpacity="0.92" />
          <polygon points="18,96 18,12 32,12 32,20 46,20 46,8 74,8 74,20 88,20 88,12 102,12 102,96" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2.2" />
          {/* Deep Vertical Shadow Side */}
          <polygon points="66,8 74,8 74,20 88,20 88,12 102,12 102,96 66,96" fill={p.voidBlack} fillOpacity="0.64" />
          {/* Glowing White/Cyan Mortar Cracks */}
          <polyline points="24,28 38,34 32,48 46,54" stroke={p.pureWhite} strokeWidth="1.6" />
          <polyline points="94,30 80,38 86,52 74,58" stroke={p.accent} strokeWidth="1.5" />
          <path d="M22 44H98M22 68H98M44 20V44M76 20V44" stroke={p.pureWhite} strokeOpacity="0.32" strokeWidth="1" />
          {/* Armored Arched Gate Well */}
          <path d="M44 96V64C44 52 76 52 76 64V96Z" fill={p.voidBlack} stroke={p.pureWhite} strokeWidth="1.8" />
          <path d="M52 96V66M60 56V96M68 96V66" stroke={p.bright} strokeOpacity="0.55" strokeWidth="1.4" />
          {/* Glowing Bastion Crest & Hollow Eyes on Keep */}
          <polygon points="60,16 68,26 60,36 52,26" fill={p.pureWhite} stroke={p.ink} strokeWidth="1.4" />
          <polygon points="60,20 64,26 60,32 56,26" fill={p.voidBlack} />
          <polygon points="48,36 55,39 49,41" fill={p.pureWhite} />
          <polygon points="72,36 65,39 71,41" fill={p.pureWhite} />
        </>
      )}

      {motif === 'umbral-syphon' && (
        <>
          {/* Starry Dark Void Anchors */}
          <circle cx="16" cy="18" r="1.4" fill={p.pureWhite} />
          <circle cx="102" cy="22" r="1.6" fill={p.pureWhite} />
          <circle cx="24" cy="48" r="1.1" fill={p.bright} />
          <circle cx="96" cy="52" r="1.2" fill={p.accent} />
          {/* Hooded Shadow Mage Silhouette */}
          <polygon points="60,6 88,32 98,96 22,96 32,32" fill={p.primaryDark} stroke={p.ink} strokeWidth="2.2" />
          <polygon points="60,6 88,32 98,96 60,96" fill={p.voidBlack} fillOpacity="0.6" />
          {/* Deep Hood Void + Pure White Hollow Eye Slits */}
          <polygon points="42,32 60,14 78,32 70,56 50,56" fill={p.voidBlack} stroke={p.rim} strokeOpacity="0.7" strokeWidth="1.4" />
          <polygon points="48,34 58,38 50,40" fill={p.pureWhite} />
          <polygon points="72,34 62,38 70,40" fill={p.pureWhite} />
          <circle cx="52" cy="37.5" r="1.1" fill={p.voidBlack} />
          <circle cx="68" cy="37.5" r="1.1" fill={p.voidBlack} />
          {/* Raised Shadowed Hands Cradling Swirling Violet-Black Siphon Orb */}
          <polygon points="24,78 40,60 48,70 36,88" fill={p.voidBlack} stroke={p.pureWhite} strokeWidth="1.4" />
          <polygon points="96,78 80,60 72,70 84,88" fill={p.voidBlack} stroke={p.accent} strokeWidth="1.4" />
          <circle cx="60" cy="69" r="16" fill={p.accent} fillOpacity="0.4" stroke={p.pureWhite} strokeWidth="1.6" />
          <circle cx="60" cy="69" r="10.5" fill={p.voidBlack} stroke={p.bright} strokeWidth="1.4" />
          {/* Crackling White-Violet Tendrils */}
          <polyline points="60,53 46,44 36,52" stroke={p.pureWhite} strokeWidth="1.5" />
          <polyline points="60,53 74,44 84,52" stroke={p.bright} strokeWidth="1.5" />
          <polygon points="60,61 65,69 60,77 55,69" fill={p.pureWhite} />
        </>
      )}

      {motif === 'crimson-channeler' && (
        <>
          {/* Inverted Chalice & Pale Flowing Mist */}
          <path d="M22 96C26 56 38 30 56 22C74 28 84 52 90 96Z" fill={p.voidBlack} stroke={p.rim} strokeOpacity="0.65" strokeWidth="2" />
          {/* Gaunt Hooded Profile & Bone Fingers */}
          <polygon points="36,24 54,10 68,26 62,48 42,48" fill={p.primaryDark} stroke={p.ink} strokeWidth="2" />
          <polygon points="52,27 64,29 54,32" fill={p.pureWhite} />
          <circle cx="57" cy="29.5" r="1.1" fill={p.voidBlack} />
          {/* Inverted Ornate Goblet */}
          <polygon points="74,14 96,20 82,42 66,34" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="1.8" />
          <polygon points="84,12 96,16 92,22 80,18" fill={p.pureWhite} />
          {/* Pouring Crimson/White Mist Stream into Crystal Phials */}
          <path d="M74 36C66 48 70 60 58 76C68 72 78 58 80 38Z" fill={p.accent} fillOpacity="0.88" stroke={p.pureWhite} strokeWidth="1.2" />
          <path d="M72 40C68 50 70 60 63 72" stroke={p.pureWhite} strokeWidth="1.4" />
          {/* Glowing Elixir Chalice Vessel at Bottom */}
          <polygon points="48,74 72,74 66,92 54,92" fill={p.voidBlack} stroke={p.pureWhite} strokeWidth="1.6" />
          <polygon points="53,78 67,78 64,89 56,89" fill={p.pureWhite} fillOpacity="0.88" />
          {/* Floating white bone sparks */}
          <circle cx="42" cy="64" r="1.6" fill={p.pureWhite} />
          <circle cx="88" cy="56" r="1.4" fill={p.bright} />
        </>
      )}

      {motif === 'sable-choir' && (
        <>
          {/* Fractured Astral Halo */}
          <circle cx="60" cy="40" r="31" stroke={p.pureWhite} strokeOpacity="0.45" strokeWidth="1.6" strokeDasharray="10 5" />
          {/* Three Overlapping Spectral Choir Masks & Robes */}
          {/* Left Mask */}
          <polygon points="10,96 20,44 36,36 48,54 44,96" fill={p.voidBlack} stroke={p.accent} strokeWidth="1.4" />
          <polygon points="22,36 34,26 44,38 40,56 26,56" fill={p.bright} stroke={p.ink} strokeWidth="1.8" />
          <polygon points="27,39 32,42 28,45" fill={p.voidBlack} />
          <polygon points="39,39 34,42 38,45" fill={p.voidBlack} />
          {/* Right Mask */}
          <polygon points="110,96 100,44 84,36 72,54 76,96" fill={p.voidBlack} stroke={p.accent} strokeWidth="1.4" />
          <polygon points="98,36 86,26 76,38 80,56 94,56" fill={p.primary} stroke={p.ink} strokeWidth="1.8" />
          <polygon points="93,39 88,42 92,45" fill={p.pureWhite} />
          <polygon points="81,39 86,42 82,45" fill={p.pureWhite} />
          {/* Center Elevated Sovereign Choir Mask */}
          <polygon points="34,96 44,44 60,34 76,44 86,96" fill={p.primaryDark} stroke={p.pureWhite} strokeWidth="1.8" />
          <polygon points="46,24 60,10 74,24 70,50 60,57 50,50" fill={p.pureWhite} stroke={p.ink} strokeWidth="2.2" />
          <polygon points="60,10 74,24 70,50 60,57" fill={p.bright} fillOpacity="0.6" />
          {/* Piercing Hollow Eye Sigils */}
          <polygon points="50,30 58,34 51,37" fill={p.voidBlack} />
          <polygon points="70,30 62,34 69,37" fill={p.voidBlack} />
          <polygon points="60,39 63.5,46 60,53 56.5,46" fill={p.voidBlack} />
          <circle cx="60" cy="46" r="1.4" fill={p.pureWhite} />
        </>
      )}

      {/* Remaining Unique Arena / Pack Motifs — zero shared composition */}
      {(motif === 'crimson-fang' || motif === 'blood-cerberus') && (
        <>
          <circle cx="60" cy="46" r="30" fill={p.voidBlack} stroke={p.accent} strokeWidth="1.6" />
          {motif === 'blood-cerberus' ? (
            <>
              {/* Three-Headed Shadow Hound Triad */}
              <polygon points="16,44 26,18 42,32 34,64 16,58" fill={p.primaryDark} stroke={p.ink} strokeWidth="1.8" />
              <polygon points="104,44 94,18 78,32 86,64 104,58" fill={p.primaryDark} stroke={p.ink} strokeWidth="1.8" />
              <polygon points="24,42 32,45 27,49" fill={p.pureWhite} />
              <polygon points="96,42 88,45 93,49" fill={p.pureWhite} />
              <polygon points="36,30 50,12 60,26 70,12 84,30 74,78 60,90 46,78" fill={p.voidBlack} stroke={p.pureWhite} strokeWidth="2" />
              <polygon points="46,42 56,47 48,51" fill={p.pureWhite} />
              <polygon points="74,42 64,47 72,51" fill={p.pureWhite} />
              <polygon points="48,64 54,78 60,66 66,78 72,64" fill={p.pureWhite} />
            </>
          ) : (
            <>
              {/* Saber-Toothed Chimera Skull Mask */}
              <polygon points="34,18 60,8 86,18 82,58 60,76 38,58" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2.2" />
              <polygon points="42,34 56,40 44,46" fill={p.voidBlack} />
              <polygon points="78,34 64,40 76,46" fill={p.voidBlack} />
              <circle cx="48" cy="40" r="2" fill={p.pureWhite} />
              <circle cx="72" cy="40" r="2" fill={p.pureWhite} />
              <path d="M40 52L34 86L48 64Z" fill={p.pureWhite} stroke={p.ink} strokeWidth="1.6" />
              <path d="M80 52L86 86L72 64Z" fill={p.pureWhite} stroke={p.ink} strokeWidth="1.6" />
            </>
          )}
        </>
      )}

      {(motif === 'ashen-cleaver' || motif === 'rift-executioner' || motif === 'dusk-halberd' || motif === 'hellfire-halberd') && (
        <>
          <circle cx="60" cy="44" r="28" fill={p.primaryDark} fillOpacity="0.45" stroke={p.pureWhite} strokeOpacity="0.5" strokeWidth="1.6" />
          <path d="M24 96C26 52 42 26 60 20C78 26 94 52 96 96Z" fill={p.voidBlack} stroke={p.rim} strokeOpacity="0.65" strokeWidth="1.8" />
          <polygon points="48,26 60,16 72,26 66,46 54,46" fill="#0A060E" stroke={p.accent} strokeWidth="1.4" />
          <polygon points="52,32 58,34 53,36" fill={p.pureWhite} />
          <polygon points="68,32 62,34 67,36" fill={p.pureWhite} />
          {motif === 'rift-executioner' || motif === 'ashen-cleaver' ? (
            <>
              <polygon points="18,16 84,12 94,42 38,50" fill={`url(#blade-${uid})`} stroke={p.ink} strokeWidth="2.2" />
              <polygon points="54,32 62,32 60,94 56,94" fill={p.bright} stroke={p.ink} strokeWidth="1.6" />
            </>
          ) : (
            <>
              <path d="M60 8C86 14 96 34 86 54L60 40Z" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2" />
              <rect x="57" y="10" width="6" height="84" fill={p.accent} stroke={p.ink} strokeWidth="1.6" />
            </>
          )}
          <circle cx="24" cy="30" r="1.4" fill={p.pureWhite} />
          <circle cx="96" cy="24" r="1.5" fill={p.pureWhite} />
        </>
      )}

      {(motif === 'cobalt-stormblade' || motif === 'tempest-twinedge' || motif === 'skybreaker-lance' || motif === 'scarlet-reaver') && (
        <>
          <polygon points="60,10 100,48 60,86 20,48" fill={p.voidBlack} stroke={p.accent} strokeWidth="1.8" />
          <polygon points="18,18 36,12 88,78 76,88" fill={`url(#blade-${uid})`} stroke={p.ink} strokeWidth="2" />
          <polygon points="102,18 84,12 32,78 44,88" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="2" />
          <polygon points="60,24 72,48 60,72 48,48" fill={p.pureWhite} stroke={p.ink} strokeWidth="1.6" />
          <polygon points="60,34 65,48 60,62 55,48" fill={p.voidBlack} />
          <polyline points="20,46 44,46 50,38" stroke={p.pureWhite} strokeWidth="1.4" />
          <polyline points="100,46 76,46 70,56" stroke={p.accent} strokeWidth="1.4" />
        </>
      )}

      {(motif === 'abyssal-aegis' || motif === 'citadel-titan' || motif === 'runed-rampart' || motif === 'glacier-bulwark' || motif === 'frostplate-warden' || motif === 'obsidian-ward' || motif === 'cinder-bastion' || motif === 'abyssal-sentinel' || motif === 'basalt-guardian') && (
        <>
          {/* Distinct Monolith / Hexagonal Prism / Crystal Rampart Shield */}
          <polygon points="60,8 96,26 96,68 60,88 24,68 24,26" fill={p.voidBlack} stroke={p.pureWhite} strokeWidth="2" />
          <polygon points="60,16 86,30 86,64 60,78 34,64 34,30" fill={`url(#metal-${uid})`} stroke={p.ink} strokeWidth="1.8" />
          <polygon points="60,16 86,30 86,64 60,78" fill={p.voidBlack} fillOpacity="0.6" />
          <polyline points="34,34 52,44 46,60" stroke={p.pureWhite} strokeWidth="1.5" />
          <polyline points="86,36 68,48 76,62" stroke={p.accent} strokeWidth="1.5" />
          <polygon points="60,28 70,48 60,68 50,48" fill={p.pureWhite} stroke={p.ink} strokeWidth="1.4" />
          <polygon points="60,36 64,48 60,60 56,48" fill={p.voidBlack} />
        </>
      )}

      {(motif === 'soul-siphon' || motif === 'astral-pulse' || motif === 'void-thief' || motif === 'sanguine-vessel' || motif === 'zephyr-conduit' || motif === 'mirage-siphoner' || motif === 'tactician-sigil' || motif === 'silver-mendicant' || motif === 'crimson-leech' || motif === 'vex-edge' || motif === 'blood-altar' || motif === 'hex-binder') && (
        <>
          {/* Arcane Astrolabe Eye & Floating Ritual Relic */}
          <polygon points="60,6 98,48 60,90 22,48" stroke={p.pureWhite} strokeOpacity="0.65" strokeWidth="1.6" fill={p.voidBlack} />
          <circle cx="60" cy="48" r="24" fill={p.primaryDark} stroke={p.accent} strokeWidth="1.8" />
          <path d="M26 48C38 30 49 24 60 24C71 24 82 30 94 48C82 66 71 72 60 72C49 72 38 66 26 48Z" fill={p.voidBlack} stroke={p.pureWhite} strokeWidth="1.6" />
          <circle cx="60" cy="48" r="10" fill={p.accent} stroke={p.pureWhite} strokeWidth="1.2" />
          <polygon points="60,36 64,48 60,60 56,48" fill={p.voidBlack} />
          <circle cx="60" cy="48" r="2.2" fill={p.pureWhite} />
          <polygon points="18,22 24,28 18,34 12,28" fill={p.pureWhite} />
          <polygon points="102,64 108,70 102,76 96,70" fill={p.bright} />
        </>
      )}

      {/* 5. Top-left rim light, bottom-right deep shadow & diagonal solid gloss polygon */}
      <polygon points="0,28 74,0 98,6 10,56" fill={p.pureWhite} fillOpacity={p.isShadow ? '0.09' : '0.11'} />
      <polyline points="2,90 2,2 114,2" stroke={p.pureWhite} strokeOpacity="0.34" strokeWidth="1.2" />
      <rect width="120" height="96" fill={`url(#shadowDeep-${uid})`} />
    </svg>
  );
};

/* Compact mini crest / silhouette for Current Deck 5/5 slots & Collection rows */
export const CardMiniCrestSvg: React.FC<{
  name: string;
  special: CardSpecial;
  rarity: CardRarity;
  className?: string;
}> = ({ name, special, rarity, className = 'w-5 h-5' }) => {
  const motif = resolveCardMotif(name, special);
  const p = buildPalette(special, rarity);

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <polygon points="12,1.5 22,12 12,22.5 2,12" fill={p.voidBlack} fillOpacity="0.88" stroke={p.rim} strokeOpacity="0.72" strokeWidth="1.1" />
      {special === 'Shield' || motif === 'rulers-authority' || motif === 'tower-bastion' ? (
        <>
          <path d="M12 4.5C9.2 5.8 6.5 6 4.8 5.4L5.5 12.8C6.3 16.5 8.8 18.8 12 20.5C15.2 18.8 17.7 16.5 18.5 12.8L19.2 5.4C17.5 6 14.8 5.8 12 4.5Z" fill={p.primary} stroke={p.pureWhite} strokeWidth="1" />
          <polygon points="12,7.5 14.5,12 12,16.5 9.5,12" fill={p.pureWhite} />
        </>
      ) : special === 'Pierce' || special === 'Double Attack' ? (
        <>
          <polygon points="12,3.5 15.5,8.5 14,19.5 10,19.5 8.5,8.5" fill={p.pureWhite} stroke={p.ink} strokeWidth="0.9" />
          <polygon points="6.5,13 17.5,13 15.5,15.2 8.5,15.2" fill={p.accent} />
          <circle cx="12" cy="10" r="1.4" fill={p.voidBlack} />
        </>
      ) : (
        <>
          <path d="M5 12C7.8 8 10 6.8 12 6.8C14 6.8 16.2 8 19 12C16.2 16 14 17.2 12 17.2C10 17.2 7.8 16 5 12Z" fill={p.primary} stroke={p.pureWhite} strokeWidth="1.1" />
          <circle cx="12" cy="12" r="2.6" fill={p.pureWhite} />
          <circle cx="12" cy="12" r="1.1" fill={p.voidBlack} />
        </>
      )}
    </svg>
  );
};
