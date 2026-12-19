import React from 'react';

export type New20MotifKey =
  | 'velvet-moth-oracle'
  | 'neon-ronin-cat'
  | 'gumball-golem'
  | 'cassette-wraith'
  | 'mossback-knight'
  | 'obsidian-swan'
  | 'pixel-jester'
  | 'lunar-ramen-chef'
  | 'rust-heart-automaton'
  | 'candy-cane-viper'
  | 'clockwork-owl'
  | 'glitch-axolotl'
  | 'paper-crane-shogun'
  | 'mushroom-duelist'
  | 'spiked-coral-brute'
  | 'frost-lantern-yeti'
  | 'magma-snail-tank'
  | 'mirror-face-twin'
  | 'void-balloon-pup'
  | 'chrome-talon-falcon';

export const NEW_20_MOTIF_SET = new Set<string>([
  'velvet-moth-oracle',
  'neon-ronin-cat',
  'gumball-golem',
  'cassette-wraith',
  'mossback-knight',
  'obsidian-swan',
  'pixel-jester',
  'lunar-ramen-chef',
  'rust-heart-automaton',
  'candy-cane-viper',
  'clockwork-owl',
  'glitch-axolotl',
  'paper-crane-shogun',
  'mushroom-duelist',
  'spiked-coral-brute',
  'frost-lantern-yeti',
  'magma-snail-tank',
  'mirror-face-twin',
  'void-balloon-pup',
  'chrome-talon-falcon',
]);

const INK = '#09060E';

const LidCover: React.FC<{
  living: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  delay?: string;
}> = ({ living, x, y, w, h, fill, delay }) =>
  living ? (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={Math.min(w, h) * 0.35}
      fill={fill}
      className="lca-lid"
      style={delay ? { animationDelay: delay } : undefined}
    />
  ) : null;

export const New20CardArtLayers: React.FC<{
  motif: New20MotifKey;
  livingCardArt?: boolean;
}> = ({ motif, livingCardArt = false }) => {
  const pupil = livingCardArt ? 'lca-pupil' : undefined;
  const prop = livingCardArt ? 'lca-prop' : undefined;

  return (
    <>
      {/* 1. VELVET MOTH ORACLE */}
      {motif === 'velvet-moth-oracle' && (
        <>
          <rect width="160" height="128" fill="#1E1038" />
          <circle cx="80" cy="40" r="46" fill="#4C1D95" />
          <circle cx="80" cy="40" r="28" fill="#FDE68A" stroke={INK} strokeWidth="3" />
          <ellipse cx="80" cy="121" rx="52" ry="6" fill={INK} fillOpacity="0.6" />
          {/* Velvet wings */}
          <path d="M80 72Q22 24 10 68Q20 108 72 94Z" fill="#7E22CE" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M80 72Q138 24 150 68Q140 108 88 94Z" fill="#581C87" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <circle cx="38" cy="68" r="11" fill="#FDE047" stroke={INK} strokeWidth="3" />
          <circle cx="122" cy="68" r="11" fill="#F59E0B" stroke={INK} strokeWidth="3" />
          <circle cx="38" cy="68" r="4.5" fill="#1E1038" />
          <circle cx="122" cy="68" r="4.5" fill="#1E1038" />
          {/* Plush hood & torso */}
          <path d="M56 128L60 78Q80 68 100 78L104 128Z" fill="#3B0764" stroke={INK} strokeWidth="4.5" />
          <ellipse cx="80" cy="60" rx="22" ry="18" fill="#F5F3FF" stroke={INK} strokeWidth="4.2" />
          <path d="M82 43Q102 44 100 66Q94 78 80 78Q92 66 82 43Z" fill="#DDD6FE" />
          {/* Antennae */}
          <g className={prop}>
            <path d="M68 44Q50 22 42 26" stroke="#FDE047" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            <path d="M92 44Q110 22 118 26" stroke="#FDE047" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            <path d="M68 44Q50 22 42 26" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </g>
          {/* Oracle eyes + third eye */}
          <ellipse cx="70" cy="60" rx="6.5" ry="7.5" fill={INK} />
          <ellipse cx="90" cy="60" rx="6.5" ry="7.5" fill={INK} />
          <circle cx="71" cy="58" r="2.8" fill="#FEF08A" className={pupil} />
          <circle cx="91" cy="58" r="2.8" fill="#FEF08A" className={pupil} />
          <polygon points="80,45 84,51 80,56 76,51" fill="#F472B6" stroke={INK} strokeWidth="2" />
          <LidCover living={livingCardArt} x={63} y={52} w={14} h={16} fill="#F5F3FF" />
          <LidCover living={livingCardArt} x={83} y={52} w={14} h={16} fill="#DDD6FE" />
        </>
      )}

      {/* 2. NEON RONIN CAT */}
      {motif === 'neon-ronin-cat' && (
        <>
          <rect width="160" height="128" fill="#0F172A" />
          <polygon points="0,0 160,0 160,52 0,90" fill="#1E293B" />
          <line x1="0" y1="88" x2="160" y2="48" stroke="#22D3EE" strokeWidth="3.5" />
          <line x1="0" y1="98" x2="160" y2="58" stroke="#F43F5E" strokeWidth="2.5" />
          <ellipse cx="80" cy="121" rx="50" ry="6" fill={INK} fillOpacity="0.6" />
          {/* Neon katana */}
          <g className={prop}>
            <polygon points="18,122 132,18 140,26 26,126" fill="#22D3EE" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
            <line x1="34" y1="112" x2="128" y2="26" stroke="#ECFEFF" strokeWidth="2.2" />
          </g>
          {/* Haori cloak */}
          <path d="M40 128L48 78Q80 68 112 78L120 128Z" fill="#BE123C" stroke={INK} strokeWidth="4.6" />
          <path d="M84 74L112 78L120 128H84Z" fill="#881337" />
          {/* Cat head + ears */}
          <polygon points="56,50 50,24 72,38" fill="#F8FAFC" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <polygon points="104,50 110,24 88,38" fill="#E2E8F0" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="80" cy="60" rx="26" ry="21" fill="#F8FAFC" stroke={INK} strokeWidth="4.4" />
          {/* Bamboo hat brim */}
          <polygon points="22,42 80,14 138,42 80,34" fill="#F59E0B" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          <polygon points="80,14 138,42 80,34" fill="#B45309" />
          {/* Eyes & scar */}
          <path d="M60 58L74 56L72 65L60 63Z" fill="#22D3EE" stroke={INK} strokeWidth="2.6" />
          <path d="M100 58L86 56L88 65L100 63Z" fill="#22D3EE" stroke={INK} strokeWidth="2.6" />
          <circle cx="67" cy="60" r="2.2" fill={INK} className={pupil} />
          <circle cx="93" cy="60" r="2.2" fill={INK} className={pupil} />
          <path d="M76 70Q80 74 84 70" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <line x1="94" y1="48" x2="98" y2="74" stroke="#F43F5E" strokeWidth="2.6" strokeLinecap="round" />
          <LidCover living={livingCardArt} x={59} y={54} w={16} h={12} fill="#F8FAFC" delay="0.6s" />
          <LidCover living={livingCardArt} x={85} y={54} w={16} h={12} fill="#E2E8F0" delay="0.6s" />
        </>
      )}

      {/* 3. GUMBALL GOLEM */}
      {motif === 'gumball-golem' && (
        <>
          <rect width="160" height="128" fill="#FCE7F3" />
          <polygon points="0,92 160,92 160,128 0,128" fill="#F472B6" stroke={INK} strokeWidth="4" />
          <circle cx="28" cy="26" r="14" fill="#FDE047" />
          <circle cx="136" cy="34" r="10" fill="#38BDF8" />
          <ellipse cx="80" cy="122" rx="52" ry="6" fill={INK} fillOpacity="0.45" />
          {/* Metal vending base */}
          <path d="M44 128L52 78H108L116 128Z" fill="#DC2626" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M84 78H108L116 128H84Z" fill="#991B1B" />
          <rect x="64" y="96" width="32" height="20" rx="4" fill="#1F2937" stroke={INK} strokeWidth="3.2" />
          <circle cx="80" cy="88" r="5.5" fill="#FDE047" stroke={INK} strokeWidth="2.6" />
          {/* Glass globe head */}
          <circle cx="80" cy="48" r="34" fill="#E0F2FE" stroke={INK} strokeWidth="4.8" />
          <circle cx="62" cy="54" r="9" fill="#F43F5E" stroke={INK} strokeWidth="2.8" />
          <circle cx="78" cy="64" r="9.5" fill="#FACC15" stroke={INK} strokeWidth="2.8" />
          <circle cx="96" cy="56" r="9" fill="#22C55E" stroke={INK} strokeWidth="2.8" />
          <circle cx="72" cy="42" r="8.5" fill="#A855F7" stroke={INK} strokeWidth="2.8" />
          <circle cx="92" cy="38" r="8.5" fill="#38BDF8" stroke={INK} strokeWidth="2.8" />
          {/* Specular arc */}
          <path d="M58 30Q66 20 82 22" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* Angry golem eyes */}
          <rect x="64" y="42" width="12" height="8" rx="3" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
          <rect x="84" y="42" width="12" height="8" rx="3" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
          <circle cx="71" cy="46" r="2.8" fill={INK} className={pupil} />
          <circle cx="89" cy="46" r="2.8" fill={INK} className={pupil} />
          <LidCover living={livingCardArt} x={63} y={41} w={14} h={10} fill="#38BDF8" delay="1.2s" />
          <LidCover living={livingCardArt} x={83} y={41} w={14} h={10} fill="#A855F7" delay="1.2s" />
        </>
      )}

      {/* 4. CASSETTE WRAITH */}
      {motif === 'cassette-wraith' && (
        <>
          <rect width="160" height="128" fill="#18181B" />
          <polygon points="0,0 80,0 40,128 0,128" fill="#27272A" />
          {/* Flying magnetic tape ribbons */}
          <g className={prop}>
            <path d="M22 68Q6 44 18 22Q34 8 44 36" stroke="#A855F7" strokeWidth="4.5" fill="none" />
            <path d="M138 68Q154 44 142 22Q126 8 116 36" stroke="#22D3EE" strokeWidth="4.5" fill="none" />
          </g>
          {/* Floating ghostly cassette body */}
          <path d="M28 40H132L126 106Q108 94 94 114Q80 96 66 114Q52 94 34 106Z" fill="#E4E4E7" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
          <rect x="38" y="48" width="84" height="24" rx="4" fill="#F97316" stroke={INK} strokeWidth="3.2" />
          <rect x="44" y="53" width="72" height="7" fill="#FEF3C7" />
          {/* Two reel eyes */}
          <circle cx="62" cy="84" r="11" fill="#18181B" stroke={INK} strokeWidth="3.2" />
          <circle cx="98" cy="84" r="11" fill="#18181B" stroke={INK} strokeWidth="3.2" />
          <circle cx="62" cy="84" r="4.5" fill="#22D3EE" className={pupil} />
          <circle cx="98" cy="84" r="4.5" fill="#22D3EE" className={pupil} />
          <rect x="74" y="79" width="12" height="10" rx="2" fill="#27272A" stroke={INK} strokeWidth="2.4" />
          <LidCover living={livingCardArt} x={52} y={74} w={20} h={20} fill="#E4E4E7" delay="0.9s" />
          <LidCover living={livingCardArt} x={88} y={74} w={20} h={20} fill="#D4D4D8" delay="0.9s" />
        </>
      )}

      {/* 5. MOSSBACK KNIGHT */}
      {motif === 'mossback-knight' && (
        <>
          <rect width="160" height="128" fill="#064E3B" />
          <circle cx="80" cy="36" r="42" fill="#047857" />
          <rect x="0" y="96" width="160" height="32" fill="#022C22" />
          <ellipse cx="80" cy="121" rx="52" ry="6" fill={INK} fillOpacity="0.6" />
          {/* Stone armor shoulders */}
          <path d="M26 128L36 74Q80 62 124 74L134 128Z" fill="#64748B" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <path d="M84 68L124 74L134 128H84Z" fill="#475569" />
          {/* Lush moss mantle */}
          <path d="M30 82Q48 64 66 76Q82 60 100 76Q118 64 130 84Q104 92 80 86Q56 94 30 82Z" fill="#4ADE80" stroke={INK} strokeWidth="3.8" />
          {/* Barrel stone helm */}
          <rect x="52" y="28" width="56" height="50" rx="14" fill="#94A3B8" stroke={INK} strokeWidth="4.8" />
          <rect x="80" y="28" width="28" height="50" rx="8" fill="#64748B" fillOpacity="0.55" />
          {/* Glowing visor slit */}
          <rect x="60" y="48" width="40" height="10" rx="4" fill={INK} />
          <circle cx="71" cy="53" r="3.4" fill="#A3E635" className={pupil} />
          <circle cx="89" cy="53" r="3.4" fill="#A3E635" className={pupil} />
          {/* Sprout plume */}
          <g className={prop}>
            <path d="M80 28Q80 14 92 10" stroke="#22C55E" strokeWidth="4" strokeLinecap="round" fill="none" />
            <ellipse cx="96" cy="10" rx="9" ry="5" fill="#86EFAC" stroke={INK} strokeWidth="2.5" />
          </g>
        </>
      )}

      {/* 6. OBSIDIAN SWAN */}
      {motif === 'obsidian-swan' && (
        <>
          <rect width="160" height="128" fill="#18181B" />
          <circle cx="80" cy="44" r="36" fill="#E4E4E7" stroke={INK} strokeWidth="3" />
          <path d="M0 98Q40 88 80 98T160 98V128H0Z" fill="#27272A" stroke={INK} strokeWidth="3.5" />
          {/* Obsidian jagged wings */}
          <path d="M78 86L16 40L26 78L10 92L68 106Z" fill="#09090B" stroke="#E4E4E7" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M82 86L144 40L134 78L150 92L92 106Z" fill="#18181B" stroke="#A1A1AA" strokeWidth="2.8" strokeLinejoin="round" />
          {/* Swan body & curved neck */}
          <path d="M46 112Q80 78 114 112Q80 124 46 112Z" fill="#09090B" stroke="#F4F4F5" strokeWidth="3.2" />
          <path d="M72 96Q62 56 80 34Q96 20 100 38Q86 44 88 94Z" fill="#09090B" stroke="#F4F4F5" strokeWidth="3.2" strokeLinejoin="round" />
          {/* Crown + sharp beak */}
          <polygon points="80,26 84,14 89,23 94,13 96,26" fill="#FDE047" stroke={INK} strokeWidth="2.2" />
          <polygon points="98,32 114,38 97,42" fill="#F43F5E" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="89" cy="34" r="3" fill="#FFFFFF" className={pupil} />
          <LidCover living={livingCardArt} x={85} y={30} w={8} h={8} fill="#09090B" delay="1.4s" />
        </>
      )}

      {/* 7. PIXEL JESTER */}
      {motif === 'pixel-jester' && (
        <>
          <rect width="160" height="128" fill="#312E81" />
          <rect x="0" y="0" width="40" height="40" fill="#4338CA" />
          <rect x="80" y="0" width="40" height="40" fill="#4338CA" />
          <rect x="40" y="40" width="40" height="40" fill="#4338CA" />
          <rect x="120" y="40" width="40" height="40" fill="#4338CA" />
          <ellipse cx="80" cy="121" rx="48" ry="6" fill={INK} fillOpacity="0.55" />
          {/* Ruffled collar */}
          <polygon points="36,92 58,76 80,94 102,76 124,92 108,128 52,128" fill="#F43F5E" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          <polygon points="80,94 102,76 124,92 108,128 80,128" fill="#BE123C" />
          {/* Blocky pixel mask head */}
          <rect x="52" y="34" width="56" height="50" rx="4" fill="#FEFCE8" stroke={INK} strokeWidth="4.8" />
          {/* Two jester horns */}
          <g className={prop}>
            <polygon points="52,40 20,24 44,58" fill="#22D3EE" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <circle cx="18" cy="24" r="6" fill="#FDE047" stroke={INK} strokeWidth="2.8" />
            <polygon points="108,40 140,24 116,58" fill="#F43F5E" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <circle cx="142" cy="24" r="6" fill="#FDE047" stroke={INK} strokeWidth="2.8" />
          </g>
          {/* Pixel eyes + zigzag grin */}
          <rect x="62" y="48" width="12" height="12" fill="#09060E" />
          <rect x="86" y="48" width="12" height="12" fill="#09060E" />
          <rect x="66" y="51" width="5" height="5" fill="#22D3EE" className={pupil} />
          <rect x="90" y="51" width="5" height="5" fill="#F43F5E" className={pupil} />
          <polyline points="62,72 70,66 80,74 90,66 98,72" stroke={INK} strokeWidth="3.6" fill="none" strokeLinecap="round" />
        </>
      )}

      {/* 8. LUNAR RAMEN CHEF */}
      {motif === 'lunar-ramen-chef' && (
        <>
          <rect width="160" height="128" fill="#1E293B" />
          <circle cx="80" cy="40" r="46" fill="#FEF08A" stroke={INK} strokeWidth="3.5" />
          <circle cx="62" cy="26" r="8" fill="#FDE047" />
          <circle cx="102" cy="36" r="10" fill="#FDE047" />
          {/* Steam wisps */}
          <g className={prop}>
            <path d="M58 68Q50 56 60 44" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.85" />
            <path d="M102 68Q110 56 100 44" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.85" />
          </g>
          {/* Chef bunny ears */}
          <ellipse cx="64" cy="26" rx="9" ry="20" fill="#F8FAFC" stroke={INK} strokeWidth="4" />
          <ellipse cx="96" cy="26" rx="9" ry="20" fill="#E2E8F0" stroke={INK} strokeWidth="4" />
          {/* Chef hat band */}
          <rect x="52" y="34" width="56" height="14" rx="4" fill="#DC2626" stroke={INK} strokeWidth="3.5" />
          {/* Round bunny head */}
          <circle cx="80" cy="60" r="22" fill="#F8FAFC" stroke={INK} strokeWidth="4.2" />
          <circle cx="71" cy="58" r="3.5" fill={INK} className={pupil} />
          <circle cx="89" cy="58" r="3.5" fill={INK} className={pupil} />
          <polygon points="80,62 76,67 84,67" fill="#F472B6" stroke={INK} strokeWidth="1.6" />
          {/* Giant ramen bowl */}
          <path d="M26 78H134Q126 122 80 122Q34 122 26 78Z" fill="#DC2626" stroke={INK} strokeWidth="4.8" />
          <rect x="34" y="88" width="92" height="6" fill="#FDE047" />
          <ellipse cx="80" cy="78" rx="52" ry="10" fill="#F59E0B" stroke={INK} strokeWidth="3.5" />
          <ellipse cx="62" cy="77" rx="10" ry="5" fill="#FEF3C7" stroke={INK} strokeWidth="2.2" />
          <circle cx="62" cy="77" r="2.8" fill="#F97316" />
          <rect x="92" y="71" width="16" height="8" rx="2" fill="#4ADE80" stroke={INK} strokeWidth="2" />
          <LidCover living={livingCardArt} x={66} y={53} w={10} h={10} fill="#F8FAFC" delay="0.7s" />
          <LidCover living={livingCardArt} x={84} y={53} w={10} h={10} fill="#F8FAFC" delay="0.7s" />
        </>
      )}

      {/* 9. RUST-HEART AUTOMATON */}
      {motif === 'rust-heart-automaton' && (
        <>
          <rect width="160" height="128" fill="#292524" />
          <polygon points="0,78 160,54 160,128 0,128" fill="#44403C" stroke={INK} strokeWidth="4" />
          <ellipse cx="80" cy="121" rx="52" ry="6" fill={INK} fillOpacity="0.6" />
          {/* Boxy iron torso */}
          <rect x="38" y="68" width="84" height="60" rx="10" fill="#78716C" stroke={INK} strokeWidth="5" />
          <rect x="82" y="68" width="40" height="60" rx="6" fill="#57534E" />
          {/* Glowing chest heart core */}
          <path d="M80 112L66 96Q62 86 73 86Q78 86 80 92Q82 86 87 86Q98 86 94 96Z" fill="#FB923C" stroke={INK} strokeWidth="3.2" className={prop} />
          {/* Rust helmet head */}
          <rect x="52" y="24" width="56" height="48" rx="12" fill="#A8A29E" stroke={INK} strokeWidth="4.8" />
          <path d="M54 36H106V28Q106 24 96 24H64Q54 24 54 36Z" fill="#B45309" />
          {/* Two brass lens eyes */}
          <circle cx="68" cy="48" r="9.5" fill="#1C1917" stroke="#F59E0B" strokeWidth="3.2" />
          <circle cx="92" cy="48" r="9.5" fill="#1C1917" stroke="#F59E0B" strokeWidth="3.2" />
          <circle cx="68" cy="48" r="3.6" fill="#FDE047" className={pupil} />
          <circle cx="92" cy="48" r="3.6" fill="#FDE047" className={pupil} />
          <line x1="68" y1="62" x2="92" y2="62" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
          <LidCover living={livingCardArt} x={59} y={39} w={18} h={18} fill="#78716C" delay="1.5s" />
          <LidCover living={livingCardArt} x={83} y={39} w={18} h={18} fill="#78716C" delay="1.5s" />
        </>
      )}

      {/* 10. CANDY-CANE VIPER */}
      {motif === 'candy-cane-viper' && (
        <>
          <rect width="160" height="128" fill="#065F46" />
          <circle cx="80" cy="42" r="44" fill="#10B981" />
          <ellipse cx="80" cy="120" rx="52" ry="7" fill={INK} fillOpacity="0.55" />
          {/* Coiled striped serpent body */}
          <path d="M24 114Q80 86 136 114Q80 130 24 114Z" fill="#F8FAFC" stroke={INK} strokeWidth="4.6" />
          <path d="M40 112L52 104M70 116L82 100M102 118L114 104" stroke="#EF4444" strokeWidth="7" />
          {/* Neck rising up */}
          <path d="M62 106Q58 64 78 44Q98 24 110 42Q92 52 98 106Z" fill="#F8FAFC" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M64 88L96 78M68 68L98 58M78 48L104 42" stroke="#EF4444" strokeWidth="6" />
          {/* Hood flares */}
          <polygon points="62,62 34,42 56,36" fill="#EF4444" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <polygon points="98,62 126,42 104,36" fill="#EF4444" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          {/* Viper head + forked tongue */}
          <ellipse cx="82" cy="44" rx="22" ry="15" fill="#F8FAFC" stroke={INK} strokeWidth="4.4" />
          <path d="M74 58L74 72L68 78M74 72L80 78" stroke="#F43F5E" strokeWidth="3" fill="none" strokeLinecap="round" className={prop} />
          <ellipse cx="73" cy="42" rx="5" ry="6" fill="#FDE047" stroke={INK} strokeWidth="2.4" />
          <ellipse cx="91" cy="42" rx="5" ry="6" fill="#FDE047" stroke={INK} strokeWidth="2.4" />
          <rect x="72" y="39" width="2" height="6" fill={INK} className={pupil} />
          <rect x="90" y="39" width="2" height="6" fill={INK} className={pupil} />
        </>
      )}

      {/* 11. CLOCKWORK OWL */}
      {motif === 'clockwork-owl' && (
        <>
          <rect width="160" height="128" fill="#1C1917" />
          {/* Giant background gear */}
          <circle cx="80" cy="60" r="46" fill="#451A03" stroke="#D97706" strokeWidth="4" strokeDasharray="10 6" />
          <ellipse cx="80" cy="121" rx="48" ry="6" fill={INK} fillOpacity="0.6" />
          {/* Brass feathered body */}
          <ellipse cx="80" cy="76" rx="40" ry="44" fill="#B45309" stroke={INK} strokeWidth="5" />
          <path d="M80 32A40 44 0 0 1 80 120Z" fill="#78350F" />
          {/* Chest clock dial */}
          <circle cx="80" cy="92" r="18" fill="#FEF3C7" stroke={INK} strokeWidth="3.6" />
          <line x1="80" y1="92" x2="80" y2="79" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <line x1="80" y1="92" x2="90" y2="95" stroke="#DC2626" strokeWidth="2.6" strokeLinecap="round" className={prop} />
          {/* Owl ear tufts */}
          <polygon points="48,44 34,18 62,34" fill="#D97706" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <polygon points="112,44 126,18 98,34" fill="#92400E" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          {/* Twin monocle eyes */}
          <circle cx="64" cy="54" r="13" fill="#FDE68A" stroke={INK} strokeWidth="4" />
          <circle cx="96" cy="54" r="13" fill="#FDE68A" stroke={INK} strokeWidth="4" />
          <circle cx="64" cy="54" r="5" fill="#18181B" className={pupil} />
          <circle cx="96" cy="54" r="5" fill="#18181B" className={pupil} />
          <polygon points="75,62 85,62 80,74" fill="#F59E0B" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <LidCover living={livingCardArt} x={52} y={42} w={24} h={24} fill="#92400E" delay="1.0s" />
          <LidCover living={livingCardArt} x={84} y={42} w={24} h={24} fill="#78350F" delay="1.0s" />
        </>
      )}

      {/* 12. GLITCH AXOLOTL */}
      {motif === 'glitch-axolotl' && (
        <>
          <rect width="160" height="128" fill="#0F172A" />
          <rect x="0" y="20" width="160" height="14" fill="#0EA5E9" fillOpacity="0.28" />
          <rect x="0" y="76" width="160" height="12" fill="#EC4899" fillOpacity="0.32" />
          {/* RGB offset silhouette */}
          <ellipse cx="77" cy="66" rx="34" ry="26" fill="#22D3EE" opacity="0.65" />
          <ellipse cx="83" cy="66" rx="34" ry="26" fill="#F43F5E" opacity="0.65" />
          {/* Gill fronds */}
          <g className={prop}>
            <polygon points="48,54 20,38 42,64" fill="#EC4899" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
            <polygon points="46,66 16,66 44,74" fill="#EC4899" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
            <polygon points="112,54 140,38 118,64" fill="#22D3EE" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
            <polygon points="114,66 144,66 116,74" fill="#22D3EE" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
          </g>
          {/* Body */}
          <path d="M52 128L56 88H104L108 128Z" fill="#FBCFE8" stroke={INK} strokeWidth="4.4" />
          {/* Cute wide head */}
          <ellipse cx="80" cy="66" rx="34" ry="26" fill="#FBCFE8" stroke={INK} strokeWidth="4.8" />
          <ellipse cx="66" cy="64" rx="5.5" ry="6.5" fill={INK} />
          <ellipse cx="94" cy="64" rx="5.5" ry="6.5" fill={INK} />
          <circle cx="67" cy="62" r="2.2" fill="#FFFFFF" className={pupil} />
          <circle cx="95" cy="62" r="2.2" fill="#FFFFFF" className={pupil} />
          <path d="M68 78Q80 86 92 78" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <LidCover living={livingCardArt} x={59} y={56} w={14} h={16} fill="#FBCFE8" delay="0.4s" />
          <LidCover living={livingCardArt} x={87} y={56} w={14} h={16} fill="#FBCFE8" delay="0.4s" />
        </>
      )}

      {/* 13. PAPER-CRANE SHOGUN */}
      {motif === 'paper-crane-shogun' && (
        <>
          <rect width="160" height="128" fill="#FEF2F2" />
          <circle cx="80" cy="48" r="38" fill="#DC2626" />
          <ellipse cx="80" cy="121" rx="52" ry="6" fill={INK} fillOpacity="0.35" />
          {/* Folded origami wings/pauldrons */}
          <polygon points="80,82 14,50 38,108 80,104" fill="#F8FAFC" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          <polygon points="80,82 146,50 122,108 80,104" fill="#E2E8F0" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
          {/* Armor torso */}
          <polygon points="56,128 62,74 98,74 104,128" fill="#1E293B" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <line x1="60" y1="92" x2="100" y2="92" stroke="#FDE047" strokeWidth="3.2" />
          <line x1="58" y1="108" x2="102" y2="108" stroke="#FDE047" strokeWidth="3.2" />
          {/* Origami crane helmet */}
          <polygon points="80,18 46,54 80,70 114,54" fill="#FFFFFF" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <polygon points="80,18 114,54 80,70" fill="#CBD5E1" />
          <polygon points="52,32 80,46 108,32 94,20 80,36 66,20" fill="#FACC15" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
          {/* Fierce painted eyes */}
          <polygon points="62,54 76,58 64,62" fill="#DC2626" stroke={INK} strokeWidth="1.8" className={pupil} />
          <polygon points="98,54 84,58 96,62" fill="#DC2626" stroke={INK} strokeWidth="1.8" className={pupil} />
        </>
      )}

      {/* 14. MUSHROOM DUELIST */}
      {motif === 'mushroom-duelist' && (
        <>
          <rect width="160" height="128" fill="#14532D" />
          <circle cx="30" cy="28" r="12" fill="#4ADE80" fillOpacity="0.35" />
          <circle cx="130" cy="36" r="18" fill="#4ADE80" fillOpacity="0.28" />
          <rect x="0" y="96" width="160" height="32" fill="#052E16" />
          <ellipse cx="80" cy="120" rx="46" ry="6" fill={INK} fillOpacity="0.55" />
          {/* Rapier sword */}
          <g className={prop}>
            <line x1="110" y1="88" x2="148" y2="26" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="110" cy="88" r="7" fill="#FDE047" stroke={INK} strokeWidth="2.8" />
          </g>
          {/* Stalk body + cape */}
          <path d="M58 128L62 72H98L102 128Z" fill="#FEF3C7" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M48 78Q80 94 112 78L116 98Q80 112 44 98Z" fill="#0D9488" stroke={INK} strokeWidth="4" />
          {/* Giant spotted toadstool cap hat */}
          <path d="M18 68Q20 16 80 16Q140 16 142 68Q80 78 18 68Z" fill="#DC2626" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <circle cx="48" cy="44" r="9" fill="#FEFCE8" />
          <circle cx="88" cy="32" r="10" fill="#FEFCE8" />
          <circle cx="118" cy="50" r="7" fill="#FEFCE8" />
          {/* Determined duelist eyes */}
          <rect x="65" y="74" width="9" height="9" rx="4" fill={INK} />
          <rect x="86" y="74" width="9" height="9" rx="4" fill={INK} />
          <circle cx="70" cy="77" r="2.2" fill="#FFFFFF" className={pupil} />
          <circle cx="91" cy="77" r="2.2" fill="#FFFFFF" className={pupil} />
        </>
      )}

      {/* 15. SPIKED CORAL BRUTE */}
      {motif === 'spiked-coral-brute' && (
        <>
          <rect width="160" height="128" fill="#0C4A6E" />
          <polygon points="0,0 50,0 24,128 0,128" fill="#0284C7" fillOpacity="0.28" />
          <polygon points="100,0 140,0 100,128 60,128" fill="#38BDF8" fillOpacity="0.2" />
          <ellipse cx="80" cy="121" rx="58" ry="7" fill={INK} fillOpacity="0.55" />
          {/* Coral horn spikes */}
          <polygon points="36,56 14,18 52,38" fill="#FB7185" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          <polygon points="124,56 146,18 108,38" fill="#F43F5E" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          <polygon points="62,38 56,12 78,34" fill="#FDA4AF" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          {/* Hulking torso */}
          <path d="M22 128L30 62Q80 42 130 62L138 128Z" fill="#E11D48" stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
          <path d="M84 52L130 62L138 128H84Z" fill="#9F1239" />
          {/* Barnacle spots */}
          <circle cx="48" cy="96" r="7" fill="#FEF3C7" stroke={INK} strokeWidth="2.6" />
          <circle cx="114" cy="100" r="8" fill="#FEF3C7" stroke={INK} strokeWidth="2.6" />
          {/* Glowing deep-sea eyes & tusks */}
          <polygon points="56,64 74,70 58,76" fill="#FEF08A" stroke={INK} strokeWidth="2.6" />
          <polygon points="104,64 86,70 102,76" fill="#FEF08A" stroke={INK} strokeWidth="2.6" />
          <circle cx="65" cy="70" r="2.2" fill={INK} className={pupil} />
          <circle cx="95" cy="70" r="2.2" fill={INK} className={pupil} />
          <path d="M62 96H98L94 86H66Z" fill="#09060E" />
          <polygon points="66,96 72,84 76,96" fill="#FFFFFF" />
          <polygon points="84,96 88,84 94,96" fill="#FFFFFF" />
        </>
      )}

      {/* 16. FROST-LANTERN YETI */}
      {motif === 'frost-lantern-yeti' && (
        <>
          <rect width="160" height="128" fill="#0F172A" />
          <polygon points="0,84 160,72 160,128 0,128" fill="#334155" />
          <ellipse cx="80" cy="121" rx="56" ry="7" fill={INK} fillOpacity="0.6" />
          {/* Fluffy yeti shoulders */}
          <path d="M22 128Q18 68 80 56Q142 68 138 128Z" fill="#E0F2FE" stroke={INK} strokeWidth="5.2" />
          <path d="M84 56Q142 68 138 128H84Z" fill="#BAE6FD" />
          {/* Yeti head & horns */}
          <polygon points="48,46 32,20 64,34" fill="#38BDF8" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <polygon points="112,46 128,20 96,34" fill="#0284C7" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="80" cy="54" rx="28" ry="22" fill="#0C4A6E" stroke={INK} strokeWidth="4.4" />
          <circle cx="69" cy="52" r="5" fill="#7DD3FC" className={pupil} />
          <circle cx="91" cy="52" r="5" fill="#7DD3FC" className={pupil} />
          {/* Glowing hanging frost lantern */}
          <g className={prop}>
            <line x1="126" y1="68" x2="126" y2="80" stroke="#94A3B8" strokeWidth="3" />
            <rect x="114" y="80" width="24" height="28" rx="6" fill="#22D3EE" stroke={INK} strokeWidth="3.6" />
            <circle cx="126" cy="94" r="6" fill="#ECFEFF" />
          </g>
          <LidCover living={livingCardArt} x={62} y={45} w={14} h={14} fill="#0C4A6E" delay="1.3s" />
          <LidCover living={livingCardArt} x={84} y={45} w={14} h={14} fill="#0C4A6E" delay="1.3s" />
        </>
      )}

      {/* 17. MAGMA SNAIL TANK */}
      {motif === 'magma-snail-tank' && (
        <>
          <rect width="160" height="128" fill="#450A0A" />
          <polygon points="0,92 160,92 160,128 0,128" fill="#1C1917" stroke={INK} strokeWidth="4" />
          <ellipse cx="80" cy="119" rx="58" ry="7" fill={INK} fillOpacity="0.6" />
          {/* Heavy spiral lava tank shell */}
          <circle cx="64" cy="68" r="38" fill="#292524" stroke={INK} strokeWidth="5.2" />
          <circle cx="64" cy="68" r="24" fill="#EA580C" stroke={INK} strokeWidth="4" />
          <circle cx="64" cy="68" r="11" fill="#FDE047" stroke={INK} strokeWidth="3.4" />
          {/* Cannon turret barrel */}
          <g className={prop}>
            <rect x="86" y="34" width="44" height="16" rx="4" fill="#44403C" stroke={INK} strokeWidth="4" />
            <circle cx="132" cy="42" r="5" fill="#FDE047" />
          </g>
          {/* Magma snail body */}
          <path d="M24 114Q80 86 138 100L132 116Q80 124 24 114Z" fill="#F97316" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          {/* Eye stalks */}
          <line x1="118" y1="98" x2="128" y2="70" stroke="#F97316" strokeWidth="6" strokeLinecap="round" />
          <line x1="106" y1="98" x2="112" y2="72" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />
          <circle cx="128" cy="68" r="7" fill="#FEF08A" stroke={INK} strokeWidth="3" />
          <circle cx="112" cy="70" r="6.5" fill="#FEF08A" stroke={INK} strokeWidth="3" />
          <circle cx="129" cy="68" r="2.6" fill={INK} className={pupil} />
          <circle cx="113" cy="70" r="2.4" fill={INK} className={pupil} />
        </>
      )}

      {/* 18. MIRROR-FACE TWIN */}
      {motif === 'mirror-face-twin' && (
        <>
          <rect width="160" height="128" fill="#1E1B4B" />
          <rect x="80" y="0" width="80" height="128" fill="#312E81" />
          <ellipse cx="80" cy="121" rx="48" ry="6" fill={INK} fillOpacity="0.55" />
          {/* Cloak shoulders */}
          <path d="M34 128L46 78H114L126 128Z" fill="#0F172A" stroke={INK} strokeWidth="4.8" />
          <path d="M80 78H114L126 128H80Z" fill="#F8FAFC" stroke={INK} strokeWidth="3" />
          {/* Split mirror mask head */}
          <path d="M80 24A32 34 0 0 0 80 92Z" fill="#E0F2FE" stroke={INK} strokeWidth="4.6" />
          <path d="M80 24A32 34 0 0 1 80 92Z" fill="#09060E" stroke={INK} strokeWidth="4.6" />
          {/* Diagonal shine */}
          <polygon points="56,36 74,30 62,82 52,72" fill="#FFFFFF" opacity="0.45" />
          {/* Dual inverted eyes */}
          <circle cx="65" cy="54" r="6.5" fill="#09060E" className={pupil} />
          <circle cx="95" cy="54" r="6.5" fill="#38BDF8" className={pupil} />
          <path d="M60 72Q72 80 80 70" stroke="#09060E" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M100 72Q88 64 80 70" stroke="#E0F2FE" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      )}

      {/* 19. VOID-BALLOON PUP */}
      {motif === 'void-balloon-pup' && (
        <>
          <rect width="160" height="128" fill="#18181B" />
          <circle cx="40" cy="24" r="3" fill="#E4E4E7" />
          <circle cx="122" cy="30" r="2.5" fill="#E4E4E7" />
          <circle cx="136" cy="88" r="3" fill="#A1A1AA" />
          {/* Balloon leash string */}
          <path d="M80 100Q68 112 80 128" stroke="#E4E4E7" strokeWidth="2.8" fill="none" />
          {/* Floating void balloon pup */}
          <g className={prop}>
            <ellipse cx="80" cy="64" rx="34" ry="30" fill="#27272A" stroke="#F4F4F5" strokeWidth="4.2" />
            <ellipse cx="48" cy="68" rx="12" ry="20" fill="#09090B" stroke="#E4E4E7" strokeWidth="3.8" />
            <ellipse cx="112" cy="68" rx="12" ry="20" fill="#09090B" stroke="#E4E4E7" strokeWidth="3.8" />
            {/* Gloss crescent */}
            <path d="M62 46Q70 38 82 40" stroke="#A855F7" strokeWidth="4" strokeLinecap="round" fill="none" />
            {/* Bright button eyes */}
            <circle cx="68" cy="62" r="5.5" fill="#FFFFFF" className={pupil} />
            <circle cx="92" cy="62" r="5.5" fill="#FFFFFF" className={pupil} />
            <ellipse cx="80" cy="72" rx="6" ry="4.5" fill="#A855F7" stroke="#FFFFFF" strokeWidth="1.6" />
          </g>
        </>
      )}

      {/* 20. CHROME TALON FALCON */}
      {motif === 'chrome-talon-falcon' && (
        <>
          <rect width="160" height="128" fill="#0F172A" />
          <polygon points="80,0 160,40 160,0" fill="#38BDF8" fillOpacity="0.22" />
          <polygon points="0,0 80,0 0,40" fill="#38BDF8" fillOpacity="0.22" />
          <ellipse cx="80" cy="121" rx="50" ry="6" fill={INK} fillOpacity="0.6" />
          {/* Swept chrome blade wings */}
          <polygon points="80,76 8,24 28,68 18,90 74,98" fill="#CBD5E1" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          <polygon points="80,76 152,24 132,68 142,90 86,98" fill="#64748B" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
          {/* Armored chest */}
          <polygon points="56,128 50,70 80,58 110,70 104,128" fill="#94A3B8" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
          <polygon points="80,58 110,70 104,128 80,128" fill="#475569" />
          {/* Sharp falcon visor head */}
          <polygon points="54,48 80,22 106,48 88,68 72,68" fill="#F8FAFC" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <polygon points="80,22 106,48 88,68 80,68" fill="#94A3B8" />
          {/* Glowing visor & chrome beak */}
          <polygon points="58,48 78,52 62,58" fill="#22D3EE" stroke={INK} strokeWidth="2.2" className={pupil} />
          <polygon points="102,48 82,52 98,58" fill="#22D3EE" stroke={INK} strokeWidth="2.2" className={pupil} />
          <polygon points="72,58 88,58 80,78" fill="#F59E0B" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
        </>
      )}
    </>
  );
};
