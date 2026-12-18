import React from 'react';

const INK = '#09060E';

export type ExtendedMotifKey =
  | 'sprinkles-donut-monk'
  | 'rubber-duck-reaper'
  | 'pocket-cactus-cowboy'
  | 'sock-puppet-sorcerer'
  | 'bubble-tea-cyclops'
  | 'paperclip-crab'
  | 'vending-machine-mimic'
  | 'toilet-paper-mummy'
  | 'traffic-cone-knight'
  | 'alarm-clock-demon';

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

export const ExtendedCardArtLayers: React.FC<{
  motif: ExtendedMotifKey;
  livingCardArt?: boolean;
}> = ({ motif, livingCardArt = false }) => {
  const pupilCls = livingCardArt ? 'lca-pupil' : undefined;
  const propCls = livingCardArt ? 'lca-prop lca-twitch' : undefined;
  const mouthACls = livingCardArt ? 'lca-mouth-a' : undefined;

  switch (motif) {
    /* 21. SPRINKLES DONUT MONK (MAGE) */
    case 'sprinkles-donut-monk':
      return (
        <>
          <rect width="160" height="128" fill="#3B0764" />
          <polygon points="80,52 14,0 52,0" fill="#7C3AED" />
          <polygon points="80,52 108,0 146,0" fill="#7C3AED" />
          <polygon points="80,52 160,24 160,64" fill="#6D28D9" />
          <polygon points="80,52 0,24 0,64" fill="#6D28D9" />
          <circle cx="80" cy="48" r="46" fill="#FDE68A" fillOpacity="0.22" stroke="#FBBF24" strokeWidth="3.2" />
          <circle cx="80" cy="48" r="35" stroke="#F59E0B" strokeDasharray="6 5" strokeWidth="2.5" />
          <path d="M12 102C18 86 10 74 22 60" stroke="#FDE68A" strokeOpacity="0.45" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <polygon points="34,20 37,25 42,26 37,28 34,33 31,28 26,26 31,25" fill="#FEF08A" />
          <circle cx="144" cy="74" r="3" fill="#F9A8D4" stroke={INK} strokeWidth="1.4" />
          <ellipse cx="80" cy="122" rx="54" ry="8" fill={INK} fillOpacity="0.58" />

          <path d="M26 128L42 74Q80 64 118 74L134 128Z" fill="#EA580C" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
          <path d="M84 68L118 74L134 128H82Z" fill="#C2410C" />
          <path d="M44 82L78 128H34Z" fill="#9A3412" />
          <path d="M46 78L52 104" stroke="#FDBA74" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M36 106Q80 116 124 106" stroke="#FDE047" strokeWidth="5" fill="none" />
          <path d="M36 106Q80 116 124 106" stroke={INK} strokeWidth="2.2" fill="none" />
          <rect x="44" y="110" width="14" height="10" rx="2" fill="#F59E0B" stroke={INK} strokeWidth="2" />
          <path d="M47 110V120M55 110V120" stroke={INK} strokeWidth="1.5" />
          <path d="M52 78Q78 104 108 78" stroke={INK} strokeWidth="3" fill="none" />
          <path d="M48 82L54 112M112 82L106 112" stroke="#7C2D12" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="56" cy="78" r="6" fill="#FBBF24" stroke={INK} strokeWidth="2.8" />
          <circle cx="67" cy="84" r="6.5" fill="#F59E0B" stroke={INK} strokeWidth="2.8" />
          <circle cx="80" cy="87" r="7" fill="#FEF08A" stroke={INK} strokeWidth="2.8" />
          <circle cx="78" cy="85" r="2" fill="#FFFFFF" />
          <circle cx="93" cy="84" r="6.5" fill="#F59E0B" stroke={INK} strokeWidth="2.8" />
          <circle cx="104" cy="78" r="6" fill="#D97706" stroke={INK} strokeWidth="2.8" />

          <circle cx="80" cy="48" r="32" fill="#D97706" stroke={INK} strokeWidth="5.4" />
          <path d="M82 16A32 32 0 0 1 112 48A32 32 0 0 1 82 80Z" fill="#92400E" fillOpacity="0.65" />
          <path d="M52 58A30 28 0 0 0 104 68" stroke="#78350F" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path
            d="M49 44C49 24 111 24 111 44C112 52 106 58 100 54C95 50 93 61 86 58C80 56 76 62 70 57C64 52 58 58 53 52Z"
            fill="#F472B6"
            stroke={INK}
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <path d="M56 26C65 20 79 20 87 23" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M90 25C96 27 101 31 104 36" stroke="#FBCFE8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="80" cy="47" r="9.5" fill="#2E1065" stroke={INK} strokeWidth="3.6" />
          <polygon points="80,40 83,47 80,54 77,47" fill="#FDE047" />
          <rect x="57" y="33" width="8" height="3.2" rx="1.6" transform="rotate(-24 57 33)" fill="#67E8F9" stroke={INK} strokeWidth="1.2" />
          <rect x="94" y="30" width="8" height="3.2" rx="1.6" transform="rotate(28 94 30)" fill="#FDE047" stroke={INK} strokeWidth="1.2" />
          <rect x="64" y="23" width="7" height="3" rx="1.5" transform="rotate(14 64 23)" fill="#A3E635" stroke={INK} strokeWidth="1.2" />
          <rect x="96" y="45" width="7" height="3" rx="1.5" transform="rotate(-38 96 45)" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
          <rect x="76" y="21" width="6" height="2.8" rx="1.4" transform="rotate(-8 76 21)" fill="#38BDF8" stroke={INK} strokeWidth="1.1" />

          {/* Existing Monk Eyes + Living Eyelid & Pupil */}
          <circle cx="64" cy="47" r="6.8" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <circle cx="96" cy="47" r="6.8" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <path d="M58 46Q64 49 69 46" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <g className={pupilCls}>
            <circle cx="95" cy="47" r="2.7" fill={INK} />
            <circle cx="96" cy="46" r="1.1" fill="#FFFFFF" />
          </g>
          <LidCover living={livingCardArt} x={88} y={39} w={16} h={16} fill="#F472B6" delay="0.5s" />

          {/* Existing Mouth + Living Variant */}
          <path d="M72 64Q80 70 88 64" stroke={INK} strokeWidth="3" strokeLinecap="round" className={mouthACls} />
          {livingCardArt && (
            <path d="M72 64Q80 74 88 64Q80 70 72 64Z" fill="#450A0A" stroke={INK} strokeWidth="2.6" className="lca-mouth-b" />
          )}

          {/* Cinnamon-Stick Wizard Staff & Sugar Bee */}
          <g className={propCls}>
            <rect x="122" y="24" width="10" height="104" rx="4" fill="#78350F" stroke={INK} strokeWidth="4.4" />
            <path d="M126 30V116" stroke="#B45309" strokeWidth="2.8" />
            <path d="M122 68H132M122 92H132" stroke="#FDE047" strokeWidth="2.4" />
            <circle cx="127" cy="24" r="12" fill="#FDE047" stroke={INK} strokeWidth="4" />
            <polygon points="127,15 131,24 127,33 123,24" fill="#EC4899" />
            <ellipse cx="22" cy="36" rx="7.5" ry="5.5" fill="#FACC15" stroke={INK} strokeWidth="2.6" />
            <line x1="20" y1="31" x2="20" y2="41" stroke={INK} strokeWidth="2.2" />
            <line x1="25" y1="32" x2="25" y2="40" stroke={INK} strokeWidth="2.2" />
            <ellipse cx="19" cy="29" rx="4.2" ry="3.2" fill="#E0F2FE" stroke={INK} strokeWidth="2" />
            <circle cx="26" cy="35" r="1.3" fill={INK} />
          </g>
        </>
      );

    /* 22. RUBBER DUCK REAPER (SHADOW — PURE MONOCHROME B&W) */
    case 'rubber-duck-reaper':
      return (
        <>
          <rect width="160" height="128" fill="#09090B" />
          <circle cx="80" cy="64" r="56" fill="#18181B" stroke="#3F3F46" strokeWidth="2.8" />
          <circle cx="80" cy="64" r="40" fill="none" stroke="#52525B" strokeDasharray="8 6" strokeWidth="2.6" />
          <polygon points="16,22 26,16 22,30" fill="#E4E4E7" />
          <polygon points="140,94 150,86 146,102" fill="#71717A" />
          <ellipse cx="80" cy="118" rx="64" ry="9" fill="#000000" stroke="#3F3F46" strokeWidth="1.8" />

          <path d="M28 128L40 62Q80 46 116 62L126 128L108 118L94 128L80 116L66 128L48 118Z" fill="#09090B" stroke="#FFFFFF" strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M84 56L116 62L126 128H84Z" fill="#27272A" />
          <path d="M46 78L58 114M106 76L98 112" stroke="#71717A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="78" cy="76" r="7" fill="#E4E4E7" stroke="#09090B" strokeWidth="2.6" />
          <circle cx="75.5" cy="75" r="1.5" fill="#09090B" />
          <circle cx="80.5" cy="75" r="1.5" fill="#09090B" />
          <rect x="44" y="92" width="12" height="10" rx="2" fill="#18181B" stroke="#D4D4D8" strokeWidth="2" />

          <path d="M42 66C40 22 68 10 80 8C96 10 120 26 116 66Z" fill="#18181B" stroke="#FFFFFF" strokeWidth="4.8" strokeLinejoin="round" />
          <ellipse cx="78" cy="48" rx="25" ry="22" fill="#F4F4F5" stroke="#09090B" strokeWidth="4.5" />
          <path d="M80 26A25 22 0 0 1 103 48A25 22 0 0 1 78 70Z" fill="#A1A1AA" />
          <path d="M62 31C68 27 78 27 86 30" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <path d="M56 50L63 48M58 46L61 52" stroke="#27272A" strokeWidth="2" strokeLinecap="round" />

          {/* Existing Hollow Eyes + Living Pupils & Solid Blink Lids */}
          <circle cx="66" cy="42" r="7.5" fill="#09090B" />
          <circle cx="88" cy="42" r="6.5" fill="#09090B" />
          <g className={pupilCls}>
            <circle cx="66" cy="42" r="3.6" fill="#FFFFFF" />
            <circle cx="88" cy="42" r="2.8" fill="#FFFFFF" />
          </g>
          <LidCover living={livingCardArt} x={58} y={34} w={16} h={16} fill="#F4F4F5" delay="1.2s" />
          <LidCover living={livingCardArt} x={81} y={35} w={14} h={14} fill="#A1A1AA" delay="1.2s" />

          {/* Duck Beak */}
          <g className={mouthACls}>
            <path d="M56 54Q76 48 94 56Q86 68 62 66Z" fill="#D4D4D8" stroke="#09090B" strokeWidth="4" strokeLinejoin="round" />
            <line x1="62" y1="58" x2="88" y2="59" stroke="#09090B" strokeWidth="2.6" />
          </g>
          {livingCardArt && (
            <g className="lca-mouth-b">
              <path d="M56 54Q76 45 94 56Q84 71 62 66Z" fill="#FFFFFF" stroke="#09090B" strokeWidth="4" strokeLinejoin="round" />
              <line x1="62" y1="59" x2="88" y2="58" stroke="#09090B" strokeWidth="3.2" />
            </g>
          )}

          {/* Scythe + Companion Duckling */}
          <g className={propCls}>
            <rect x="120" y="20" width="9" height="108" rx="3" fill="#27272A" stroke="#FFFFFF" strokeWidth="4" />
            <path d="M126 22C94 12 72 16 60 32C82 28 102 30 122 40Z" fill="#FFFFFF" stroke="#09090B" strokeWidth="4" strokeLinejoin="round" />
            <path d="M74 25L98 28" stroke="#52525B" strokeWidth="2.4" />
            <polygon points="128,46 144,44 146,58 130,60" fill="#E4E4E7" stroke="#09090B" strokeWidth="2.6" />
            <circle cx="137" cy="52" r="2.2" fill="#09090B" />
          </g>
          <ellipse cx="20" cy="110" rx="10" ry="7.5" fill="#E4E4E7" stroke="#09090B" strokeWidth="3" />
          <circle cx="24" cy="101" r="6" fill="#FFFFFF" stroke="#09090B" strokeWidth="3" />
          <polygon points="29,101 35,103 29,105" fill="#A1A1AA" stroke="#09090B" strokeWidth="2" />
          <circle cx="25" cy="100" r="1.4" fill="#09090B" />
        </>
      );

    /* 23. POCKET CACTUS COWBOY (WARRIOR) */
    case 'pocket-cactus-cowboy':
      return (
        <>
          <rect width="160" height="128" fill="#B91C1C" />
          <rect x="0" y="22" width="160" height="24" fill="#EA580C" />
          <rect x="0" y="56" width="160" height="26" fill="#F97316" />
          <polygon points="0,102 0,80 18,80 28,102" fill="#7C2D12" />
          <polygon points="132,102 140,76 160,76 160,102" fill="#7C2D12" />
          <circle cx="128" cy="28" r="20" fill="#FEF08A" stroke={INK} strokeWidth="3.2" />
          <rect x="0" y="102" width="160" height="26" fill="#78350F" stroke={INK} strokeWidth="3.5" />
          <ellipse cx="80" cy="116" rx="50" ry="7" fill={INK} fillOpacity="0.62" />

          <path d="M52 34L62 10Q80 16 98 10L108 34Z" fill="#92400E" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
          <rect x="54" y="27" width="52" height="7" fill="#FACC15" stroke={INK} strokeWidth="3" />
          <circle cx="104" cy="26" r="5" fill="#FB7185" stroke={INK} strokeWidth="2.2" />
          <circle cx="104" cy="26" r="1.8" fill="#FEF08A" />
          <ellipse cx="80" cy="36" rx="52" ry="11" fill="#B45309" stroke={INK} strokeWidth="4.8" />
          <path d="M36 33Q60 28 84 31" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />

          <path d="M34 86Q22 86 22 68Q22 58 32 58Q38 58 38 72H52" fill="#22C55E" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <path d="M126 86Q138 86 138 68Q138 58 128 58Q122 58 122 72H108" fill="#16A34A" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          <rect x="52" y="38" width="56" height="82" rx="22" fill="#4ADE80" stroke={INK} strokeWidth="5.2" />
          <path d="M84 38H86A22 22 0 0 1 108 60V98A22 22 0 0 1 86 120H84Z" fill="#15803D" fillOpacity="0.6" />
          <path d="M58 46V102" stroke="#BBF7D0" strokeWidth="3" strokeLinecap="round" />
          <line x1="68" y1="42" x2="68" y2="116" stroke="#14532D" strokeWidth="2.5" />
          <line x1="92" y1="42" x2="92" y2="116" stroke="#14532D" strokeWidth="2.5" />
          <path d="M46 56L52 54M46 76L52 76M108 54L114 52M108 78L114 78M45 96L52 94" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />

          {/* Existing Cowboy Eyes + Living Pupils & Solid Blink Lids */}
          <circle cx="67" cy="58" r="8.2" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
          <circle cx="93" cy="58" r="7.4" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
          <g className={pupilCls}>
            <circle cx="69" cy="59" r="3.4" fill={INK} />
            <circle cx="91" cy="59" r="3" fill={INK} />
            <circle cx="68" cy="57.5" r="1.2" fill="#FFFFFF" />
          </g>
          <LidCover living={livingCardArt} x={58} y={49} w={18} h={18} fill="#4ADE80" delay="0.8s" />
          <LidCover living={livingCardArt} x={85} y={50} w={16} h={16} fill="#22C55E" delay="0.8s" />
          <path d="M56 46L75 52M104 46L85 52" stroke={INK} strokeWidth="4" strokeLinecap="round" />

          {/* Bandana Mask + Belt */}
          <g className={mouthACls}>
            <polygon points="50,70 110,70 98,96 80,104 62,96" fill="#DC2626" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
            <polygon points="75,78 80,74 85,78 80,84" fill="#FEF08A" />
          </g>
          {livingCardArt && (
            <g className="lca-mouth-b">
              <polygon points="50,70 110,70 98,93 80,100 62,93" fill="#B91C1C" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
              <polygon points="74,77 80,72 86,77 80,83" fill="#FFFFFF" />
            </g>
          )}
          <rect x="52" y="102" width="56" height="8" rx="2" fill="#78350F" stroke={INK} strokeWidth="2.8" />
          <rect x="73" y="100" width="14" height="12" rx="2" fill="#FACC15" stroke={INK} strokeWidth="2.4" />

          <g className={propCls}>
            <path d="M12 60H32V68H22V78H14Z" fill="#CBD5E1" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
            <path d="M148 60H128V68H138V78H146Z" fill="#94A3B8" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          </g>
          <polygon points="94,92 97,98 103,98 98,102 100,108 94,104 88,108 90,102 85,98 91,98" fill="#FACC15" stroke={INK} strokeWidth="2" />
        </>
      );

    /* 24. SOCK PUPPET SORCERER (MAGE) */
    case 'sock-puppet-sorcerer':
      return (
        <>
          <rect width="160" height="128" fill="#3B0764" />
          <circle cx="22" cy="24" r="10" fill="#7E22CE" />
          <circle cx="136" cy="22" r="12" fill="#A855F7" fillOpacity="0.6" />
          <circle cx="26" cy="96" r="11" fill="#A855F7" fillOpacity="0.55" />
          <circle cx="138" cy="100" r="10" fill="#7E22CE" />
          <path d="M12 120C18 102 28 106 36 94" stroke="#F472B6" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <ellipse cx="80" cy="122" rx="50" ry="7" fill={INK} fillOpacity="0.55" />

          <polygon points="18,46 32,54 20,64 26,56" fill="#FDE047" stroke={INK} strokeWidth="2.4" />
          <polygon points="142,44 128,54 140,64 134,56" fill="#67E8F9" stroke={INK} strokeWidth="2.4" />

          <path d="M44 128L48 64C48 26 76 14 106 24C128 32 132 58 112 68L92 74L96 128Z" fill="#9333EA" stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
          <path d="M84 22C110 24 128 44 114 66L92 74L96 128H76Z" fill="#581C87" fillOpacity="0.6" />
          <path d="M52 54C52 38 60 28 70 24" stroke="#D8B4FE" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M45 96H95M44 110H96" stroke="#F0ABFC" strokeWidth="5" />
          <path d="M98 22C116 26 126 42 120 56" fill="#EC4899" stroke={INK} strokeWidth="3.6" />
          <rect x="64" y="102" width="16" height="12" rx="3" fill="#4C1D95" stroke={INK} strokeWidth="2.4" />
          <path d="M68 102V114M76 102V114" stroke="#FDE047" strokeWidth="1.8" />
          <rect x="52" y="78" width="16" height="5" rx="2.5" transform="rotate(-14 52 78)" fill="#E2E8F0" stroke={INK} strokeWidth="2" />

          {/* Existing Button Eyes + Living Wink/Glint */}
          <g>
            <circle cx="68" cy="34" r="11" fill="#FACC15" stroke={INK} strokeWidth="4" />
            <g className={pupilCls}>
              <circle cx="65" cy="32" r="2" fill={INK} />
              <circle cx="71" cy="32" r="2" fill={INK} />
              <circle cx="65" cy="37" r="2" fill={INK} />
              <circle cx="71" cy="37" r="2" fill={INK} />
              <line x1="65" y1="32" x2="71" y2="37" stroke={INK} strokeWidth="2.2" />
            </g>
            <circle cx="96" cy="40" r="8.5" fill="#67E8F9" stroke={INK} strokeWidth="3.8" />
            <line x1="92" y1="37" x2="100" y2="43" stroke={INK} strokeWidth="2.5" />
            <line x1="100" y1="37" x2="92" y2="43" stroke={INK} strokeWidth="2.5" />
            <LidCover living={livingCardArt} x={56} y={22} w={24} h={24} fill="#9333EA" delay="1.4s" />
          </g>

          {/* Existing Wide Felt Mouth + Wiggling Tongue */}
          <g className={mouthACls}>
            <path d="M72 56Q98 48 120 62Q98 78 72 68Z" fill="#450A0A" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <path d="M84 64Q98 62 110 72Q96 80 84 72Z" fill="#FB7185" stroke={INK} strokeWidth="2.8" />
            <circle cx="96" cy="69" r="1.4" fill="#FECDD3" />
          </g>
          {livingCardArt && (
            <g className="lca-mouth-b">
              <path d="M72 54Q98 44 122 62Q98 83 72 70Z" fill="#450A0A" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
              <path d="M86 64Q102 60 112 75Q96 84 84 73Z" fill="#FB7185" stroke={INK} strokeWidth="2.8" />
            </g>
          )}

          {/* Wizard Cone Hat + Orbiting Needle Wand */}
          <polygon points="50,24 62,4 82,22" fill="#1E1B4B" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <line x1="54" y1="18" x2="78" y2="18" stroke="#FDE047" strokeWidth="2.6" />
          <circle cx="62" cy="4" r="4" fill="#FDE047" stroke={INK} strokeWidth="2.4" />
          <g className={propCls}>
            <polygon points="134,82 142,26 144,82" fill="#E2E8F0" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <circle cx="141" cy="24" r="3" fill="#FDE047" stroke={INK} strokeWidth="2" />
          </g>
        </>
      );

    /* 25. BUBBLE TEA CYCLOPS (MAGE) */
    case 'bubble-tea-cyclops':
      return (
        <>
          <rect width="160" height="128" fill="#581C87" />
          <circle cx="80" cy="64" r="56" fill="#7E22CE" />
          <circle cx="80" cy="64" r="42" fill="#A855F7" />
          <circle cx="24" cy="24" r="9" fill="#E879F9" stroke={INK} strokeWidth="2.6" />
          <circle cx="136" cy="30" r="11" fill="#67E8F9" stroke={INK} strokeWidth="2.6" />
          <circle cx="20" cy="76" r="5" fill="#FDE047" stroke={INK} strokeWidth="2" />
          <ellipse cx="80" cy="122" rx="46" ry="7" fill={INK} fillOpacity="0.55" />

          <g className={propCls}>
            <polygon points="90,34 114,4 126,10 102,40" fill="#22D3EE" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
            <line x1="98" y1="22" x2="110" y2="28" stroke="#FFFFFF" strokeWidth="3.5" />
            <line x1="106" y1="12" x2="118" y2="18" stroke="#FFFFFF" strokeWidth="3.5" />
            <polygon points="130,18 134,26 142,28 134,32 130,40 126,32 118,28 126,26" fill="#FEF08A" stroke={INK} strokeWidth="2.4" />
          </g>

          <polygon points="44,36 116,36 106,118 54,118" fill="#E9D5FF" stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
          <polygon points="49,84 111,84 106,118 54,118" fill="#C084FC" fillOpacity="0.45" />
          <polygon points="84,36 116,36 106,118 84,118" fill="#A855F7" fillOpacity="0.5" />
          <rect x="52" y="42" width="14" height="12" rx="3" transform="rotate(-12 52 42)" fill="#E0F2FE" fillOpacity="0.82" stroke={INK} strokeWidth="2.2" />
          <rect x="92" y="41" width="14" height="12" rx="3" transform="rotate(14 92 41)" fill="#BAE6FD" fillOpacity="0.82" stroke={INK} strokeWidth="2.2" />
          <ellipse cx="80" cy="36" rx="40" ry="9" fill="#F0ABFC" stroke={INK} strokeWidth="4.6" />
          <path d="M48 34Q68 30 88 32" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="48" cy="76" r="2.6" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
          <circle cx="111" cy="72" r="2.4" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />

          <circle cx="62" cy="108" r="6.5" fill={INK} />
          <circle cx="75" cy="104" r="6.5" fill={INK} />
          <circle cx="88" cy="109" r="6.5" fill={INK} />
          <circle cx="99" cy="103" r="6" fill={INK} />
          <circle cx="60" cy="106" r="2" fill="#FFFFFF" />
          <circle cx="73" cy="102" r="2" fill="#FFFFFF" />
          <circle cx="86" cy="107" r="2" fill="#FFFFFF" />
          <circle cx="98" cy="101" r="1.4" fill="#FFFFFF" />
          <circle cx="101" cy="101" r="1.4" fill="#FFFFFF" />

          {/* Existing Giant Cyclops Eye + Living Iris/Eyelid */}
          <line x1="65" y1="50" x2="60" y2="44" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="80" y1="46" x2="80" y2="40" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="95" y1="50" x2="100" y2="44" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="80" cy="64" r="18" fill="#FFFFFF" stroke={INK} strokeWidth="4.6" />
          <g className={pupilCls}>
            <circle cx="80" cy="64" r="9.5" fill="#7C3AED" stroke={INK} strokeWidth="2.8" />
            <circle cx="80" cy="64" r="4.5" fill={INK} />
            <circle cx="76" cy="59" r="3" fill="#FFFFFF" />
            <circle cx="84" cy="68" r="1.6" fill="#FFFFFF" />
          </g>
          <LidCover living={livingCardArt} x={61} y={45} w={38} h={38} fill="#E9D5FF" delay="1.8s" />

          <path d="M68 88Q80 96 92 88" stroke={INK} strokeWidth="3.6" strokeLinecap="round" className={mouthACls} />
          {livingCardArt && (
            <ellipse cx="80" cy="91" rx="7" ry="4" fill="#450A0A" stroke={INK} strokeWidth="2.8" className="lca-mouth-b" />
          )}
          <line x1="52" y1="48" x2="55" y2="96" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        </>
      );

    /* 26. PAPERCLIP CRAB (WARRIOR) */
    case 'paperclip-crab':
      return (
        <>
          <rect width="160" height="128" fill="#FEF3C7" />
          <line x1="0" y1="24" x2="160" y2="24" stroke="#60A5FA" strokeWidth="2.2" />
          <line x1="0" y1="48" x2="160" y2="48" stroke="#60A5FA" strokeWidth="2.2" />
          <line x1="0" y1="72" x2="160" y2="72" stroke="#60A5FA" strokeWidth="2.2" />
          <line x1="0" y1="96" x2="160" y2="96" stroke="#60A5FA" strokeWidth="2.2" />
          <line x1="28" y1="0" x2="28" y2="128" stroke="#F87171" strokeWidth="3" />
          <circle cx="12" cy="18" r="4.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="12" cy="60" r="4.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="12" cy="106" r="4.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <polygon points="142,14 145,20 151,20 146,24 148,30 142,26 136,30 138,24 133,20 139,20" fill="#FDE047" stroke={INK} strokeWidth="1.8" />
          <ellipse cx="80" cy="120" rx="58" ry="8" fill={INK} fillOpacity="0.48" />

          <g className={propCls}>
            <polygon points="108,8 124,14 90,118 74,112" fill="#FACC15" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
            <path d="M106 24H116M100 40H110M94 56H104" stroke={INK} strokeWidth="2.6" />
            <polygon points="110,4 126,10 124,16 108,10" fill="#FB7185" stroke={INK} strokeWidth="2.8" />
          </g>

          <path d="M40 88L18 98L14 114M42 100L22 112L20 124" stroke="#DC2626" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M120 88L142 98L146 114M118 100L138 112L140 124" stroke="#991B1B" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />

          <ellipse cx="80" cy="84" rx="44" ry="29" fill="#F97316" stroke={INK} strokeWidth="5.2" />
          <path d="M84 55A44 29 0 0 1 124 84A44 29 0 0 1 84 113Z" fill="#DC2626" fillOpacity="0.6" />
          <path d="M50 68C60 60 72 58 80 60" stroke="#FED7AA" strokeWidth="4" strokeLinecap="round" />
          <rect x="48" y="96" width="16" height="5" rx="1.5" fill="#E2E8F0" stroke={INK} strokeWidth="2" />
          <rect x="96" y="96" width="16" height="5" rx="1.5" fill="#CBD5E1" stroke={INK} strokeWidth="2" />
          <rect x="38" y="84" width="84" height="8" rx="3" fill="#FDE047" stroke={INK} strokeWidth="3" />

          {/* Existing Stalked Crab Eyes + Living Pupils & Blink Lids */}
          <line x1="62" y1="58" x2="54" y2="36" stroke={INK} strokeWidth="5" />
          <line x1="98" y1="58" x2="106" y2="36" stroke={INK} strokeWidth="5" />
          <circle cx="54" cy="34" r="10" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <circle cx="106" cy="34" r="10" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <g className={pupilCls}>
            <circle cx="56" cy="34" r="3.8" fill={INK} />
            <circle cx="104" cy="34" r="3.8" fill={INK} />
            <circle cx="55" cy="32" r="1.4" fill="#FFFFFF" />
            <circle cx="103" cy="32" r="1.4" fill="#FFFFFF" />
          </g>
          <LidCover living={livingCardArt} x={43} y={23} w={22} h={22} fill="#F97316" delay="0.3s" />
          <LidCover living={livingCardArt} x={95} y={23} w={22} h={22} fill="#F97316" delay="0.3s" />

          <path d="M64 76L72 72L80 77L88 72L96 76" stroke={INK} strokeWidth="3.6" fill="none" strokeLinecap="round" className={mouthACls} />
          {livingCardArt && (
            <path d="M64 77L72 71L80 78L88 71L96 77" stroke={INK} strokeWidth="4.2" fill="none" strokeLinecap="round" className="lca-mouth-b" />
          )}

          <path d="M38 72C16 68 8 34 24 22C38 14 48 34 36 52C28 60 18 52 24 38" stroke="#E2E8F0" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M38 72C16 68 8 34 24 22C38 14 48 34 36 52C28 60 18 52 24 38" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M122 72C144 68 152 34 136 22C122 14 112 34 124 52C132 60 142 52 136 38" stroke="#CBD5E1" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M122 72C144 68 152 34 136 22C122 14 112 34 124 52C132 60 142 52 136 38" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
        </>
      );

    /* 27. VENDING-MACHINE MIMIC (SENTINEL) */
    case 'vending-machine-mimic':
      return (
        <>
          <rect width="160" height="128" fill="#1E3A8A" />
          <rect x="0" y="0" width="40" height="32" fill="#1D4ED8" />
          <rect x="80" y="0" width="40" height="32" fill="#1D4ED8" />
          <rect x="40" y="32" width="40" height="32" fill="#1D4ED8" />
          <rect x="120" y="32" width="40" height="32" fill="#1D4ED8" />
          <path d="M34 94C18 96 14 78 24 68" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          <rect x="20" y="58" width="9" height="10" rx="2" fill="#94A3B8" stroke={INK} strokeWidth="2.4" />
          <ellipse cx="80" cy="123" rx="54" ry="7" fill={INK} fillOpacity="0.65" />

          <ellipse cx="54" cy="125" rx="18" ry="3.5" fill="#38BDF8" stroke={INK} strokeWidth="1.6" />
          <rect x="34" y="10" width="92" height="112" rx="10" fill="#2563EB" stroke={INK} strokeWidth="5.2" />
          <rect x="96" y="10" width="30" height="112" rx="8" fill="#1E40AF" />
          <line x1="42" y1="18" x2="42" y2="108" stroke="#93C5FD" strokeWidth="3.5" strokeLinecap="round" />

          <rect x="44" y="20" width="52" height="58" rx="6" fill="#090D16" stroke={INK} strokeWidth="4.2" />
          <circle cx="56" cy="31" r="5" fill="#FACC15" />
          <rect x="66" y="26" width="9" height="11" rx="2" fill="#22C55E" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle cx="84" cy="31" r="5" fill="#EC4899" />
          <rect x="46" y="64" width="16" height="11" rx="2" fill="#FDE047" stroke={INK} strokeWidth="1.6" />
          <text x="54" y="72" textAnchor="middle" fill={INK} fontSize="7" fontWeight="900">99</text>

          {/* Existing Eyes Inside Snack Window */}
          <circle cx="58" cy="48" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
          <circle cx="82" cy="48" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
          <g className={pupilCls}>
            <circle cx="60" cy="48" r="3.2" fill="#38BDF8" />
            <circle cx="80" cy="48" r="3.2" fill="#38BDF8" />
          </g>
          <LidCover living={livingCardArt} x={49} y={39} w={18} h={18} fill="#1E3A8A" delay="2.1s" />
          <LidCover living={livingCardArt} x={73} y={39} w={18} h={18} fill="#1E3A8A" delay="2.1s" />

          {/* Chute Mouth */}
          <g className={mouthACls}>
            <rect x="44" y="86" width="52" height="24" rx="4" fill={INK} stroke="#60A5FA" strokeWidth="2.5" />
            <polygon points="48,86 55,98 62,86 70,98 78,86 86,98 93,86" fill="#FFFFFF" />
            <polygon points="52,110 59,100 66,110 74,100 82,110 89,100" fill="#E2E8F0" />
            <path d="M56 110Q56 118 59 114" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" />
          </g>
          {livingCardArt && (
            <g className="lca-mouth-b">
              <rect x="44" y="85" width="52" height="26" rx="4" fill={INK} stroke="#93C5FD" strokeWidth="2.5" />
              <polygon points="48,85 55,101 62,85 70,101 78,85 86,101 93,85" fill="#FFFFFF" />
              <polygon points="52,111 59,97 66,111 74,97 82,111 89,97" fill="#E2E8F0" />
            </g>
          )}

          <rect x="102" y="26" width="16" height="24" rx="3" fill="#67E8F9" stroke={INK} strokeWidth="3" />
          <rect x="106" y="58" width="10" height="14" rx="2" fill="#FACC15" stroke={INK} strokeWidth="2.6" />
          <g className={propCls}>
            <rect x="104" y="84" width="14" height="14" rx="3" fill="#EF4444" stroke={INK} strokeWidth="2.6" />
            <circle cx="138" cy="118" r="5" fill="#FACC15" stroke={INK} strokeWidth="2.2" />
          </g>

          <rect x="44" y="120" width="18" height="8" rx="2" fill="#0F172A" stroke={INK} strokeWidth="3" />
          <rect x="98" y="120" width="18" height="8" rx="2" fill="#0F172A" stroke={INK} strokeWidth="3" />
        </>
      );

    /* 28. TOILET-PAPER MUMMY (SENTINEL) */
    case 'toilet-paper-mummy':
      return (
        <>
          <rect width="160" height="128" fill="#0C4A6E" />
          <polygon points="0,0 32,0 16,128 0,128" fill="#0369A1" />
          <polygon points="62,0 98,0 82,128 46,128" fill="#0284C7" />
          <polygon points="128,0 160,0 160,128 112,128" fill="#0369A1" />
          <path d="M12 64H22M17 64V76" stroke="#38BDF8" strokeOpacity="0.5" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="144" cy="40" r="5" stroke="#38BDF8" strokeOpacity="0.5" strokeWidth="2.2" fill="none" />
          <ellipse cx="80" cy="122" rx="50" ry="7" fill={INK} fillOpacity="0.6" />

          <path d="M28 52C10 46 6 26 22 18C34 14 42 26 30 34" fill="#FFFFFF" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M120 78C144 74 150 96 136 108C126 114 114 104 126 92" fill="#E0F2FE" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />

          <g className={propCls}>
            <rect x="122" y="34" width="9" height="92" rx="3" fill="#FACC15" stroke={INK} strokeWidth="4.2" />
            <path d="M108 38C108 20 144 20 144 38Z" fill="#38BDF8" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
            <path d="M114 34C116 25 124 23 128 24" stroke="#E0F2FE" strokeWidth="3" strokeLinecap="round" />
          </g>

          <ellipse cx="78" cy="19" rx="11" ry="4" fill="#B45309" stroke={INK} strokeWidth="2.8" />
          <path d="M36 128L44 78H112L120 128Z" fill="#F8FAFC" stroke={INK} strokeWidth="5" />
          <path d="M40 94L114 84M38 112L118 102" stroke="#94A3B8" strokeWidth="4" />
          <rect x="52" y="96" width="12" height="4.5" rx="2" transform="rotate(-12 52 96)" fill="#FACC15" stroke={INK} strokeWidth="1.8" />
          <rect x="92" y="106" width="12" height="4.5" rx="2" transform="rotate(14 92 106)" fill="#FACC15" stroke={INK} strokeWidth="1.8" />

          <ellipse cx="78" cy="50" rx="34" ry="33" fill="#FFFFFF" stroke={INK} strokeWidth="5.2" />
          <path d="M84 18A34 33 0 0 1 112 50A34 33 0 0 1 82 82Z" fill="#CBD5E1" fillOpacity="0.65" />
          <path d="M46 38L108 32M44 62L110 68M52 24L98 22" stroke="#64748B" strokeWidth="3.2" />
          <path d="M78 17C88 17 96 22 98 28" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />

          <rect x="52" y="42" width="52" height="18" rx="7" fill={INK} />
          <circle cx="66" cy="51" r="7.5" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="2.4" />
          <circle cx="90" cy="51" r="7.5" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="2.4" />
          <g className={pupilCls}>
            <circle cx="67" cy="51" r="2.8" fill={INK} />
            <circle cx="89" cy="51" r="2.8" fill={INK} />
          </g>
          <LidCover living={livingCardArt} x={57} y={42} w={18} h={17} fill="#F8FAFC" delay="1.0s" />
          <LidCover living={livingCardArt} x={81} y={42} w={18} h={17} fill="#CBD5E1" delay="1.0s" />

          <ellipse cx="22" cy="96" rx="7" ry="9" fill="#FACC15" stroke={INK} strokeWidth="2.8" />
          <line x1="22" y1="88" x2="22" y2="104" stroke={INK} strokeWidth="2" />
          <path d="M13 92L16 94M13 98L16 98M29 92L31 94M29 98L31 98" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    /* 29. TRAFFIC-CONE KNIGHT (SENTINEL) */
    case 'traffic-cone-knight':
      return (
        <>
          <rect width="160" height="128" fill="#1E293B" />
          <rect x="0" y="72" width="160" height="56" fill="#0F172A" />
          <polygon points="10,128 34,76 58,76 40,128" fill="#F8FAFC" fillOpacity="0.82" />
          <polygon points="74,128 92,76 116,76 104,128" fill="#F8FAFC" fillOpacity="0.82" />
          <polyline points="14,54 24,62 18,70" stroke="#475569" strokeWidth="2.2" fill="none" />
          <ellipse cx="80" cy="122" rx="54" ry="7" fill={INK} fillOpacity="0.65" />

          <g className={propCls}>
            <polygon points="10,60 44,76 34,114 6,96" fill="#FACC15" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
            <polygon points="14,66 26,72 16,96 8,86" fill={INK} />
            <polygon points="28,74 40,80 30,104 22,94" fill={INK} />
          </g>

          <path d="M26 128L38 78Q80 68 122 78L134 128Z" fill="#2563EB" stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
          <path d="M84 74L122 78L134 128H84Z" fill="#1E3A8A" fillOpacity="0.65" />
          <path d="M40 84H120" stroke="#93C5FD" strokeWidth="3.5" />
          <circle cx="44" cy="94" r="3" fill="#CBD5E1" stroke={INK} strokeWidth="1.6" />
          <circle cx="58" cy="96" r="3" fill="#CBD5E1" stroke={INK} strokeWidth="1.6" />

          <ellipse cx="80" cy="74" rx="42" ry="9" fill="#EA580C" stroke={INK} strokeWidth="4.8" />
          <polygon points="48,74 70,12 90,12 112,74" fill="#F97316" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <polygon points="82,12 90,12 112,74 84,74" fill="#C2410C" fillOpacity="0.55" />
          <polygon points="58,48 102,48 107,60 53,60" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
          <path d="M86 52L94 56M64 64L70 67" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />

          <rect x="60" y="34" width="40" height="10" rx="4" fill={INK} />
          <g className={pupilCls}>
            <circle cx="71" cy="39" r="3" fill="#67E8F9" />
            <circle cx="89" cy="39" r="3" fill="#67E8F9" />
          </g>
          <LidCover living={livingCardArt} x={64} y={34} w={32} h={10} fill="#F97316" delay="1.6s" />
          <path d="M68 20L64 32" stroke="#FED7AA" strokeWidth="3.5" strokeLinecap="round" />

          <polygon
            points="106,68 134,68 150,84 150,112 134,126 106,126 90,112 90,84"
            fill="#DC2626"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <polygon
            points="106,68 134,68 150,84 150,112 134,126 106,126 90,112 90,84"
            fill="none"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="100" y1="97" x2="140" y2="97" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
          <circle cx="120" cy="76" r="2.2" fill="#E2E8F0" stroke={INK} strokeWidth="1.2" />
          <circle cx="120" cy="118" r="2.2" fill="#E2E8F0" stroke={INK} strokeWidth="1.2" />
        </>
      );

    /* 30. ALARM-CLOCK DEMON (WARRIOR) */
    case 'alarm-clock-demon':
      return (
        <>
          <rect width="160" height="128" fill="#991B1B" />
          <polygon points="80,64 6,0 44,0" fill="#F97316" />
          <polygon points="80,64 116,0 154,0" fill="#F97316" />
          <polygon points="80,64 160,40 160,82" fill="#FACC15" />
          <polygon points="80,64 0,40 0,82" fill="#FACC15" />
          <path d="M16 26C10 38 10 54 16 66" stroke="#FEF08A" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M144 26C150 38 150 54 144 66" stroke="#FEF08A" strokeWidth="4" fill="none" strokeLinecap="round" />
          <ellipse cx="80" cy="122" rx="50" ry="7" fill={INK} fillOpacity="0.6" />

          <path d="M118 92C138 96 146 80 138 68" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
          <polygon points="138,60 146,72 132,74" fill="#DC2626" stroke={INK} strokeWidth="2.8" />
          <path d="M36 68H22M20 58A6 6 0 1 1 20 70M20 70A6 6 0 1 1 20 82" stroke="#FACC15" strokeWidth="4.2" fill="none" strokeLinecap="round" />

          <g className={propCls}>
            <rect x="75" y="10" width="10" height="22" fill="#FACC15" stroke={INK} strokeWidth="3.8" />
            <circle cx="80" cy="10" r="6" fill="#EF4444" stroke={INK} strokeWidth="3.4" />
            <path d="M34 38C24 22 42 8 58 20Z" fill="#FACC15" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
            <path d="M126 38C136 22 118 8 102 20Z" fill="#D97706" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
          </g>
          <path d="M48 34L34 10L58 24Z" fill="#F8FAFC" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M112 34L126 10L102 24Z" fill="#E2E8F0" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />

          <circle cx="80" cy="68" r="42" fill="#DC2626" stroke={INK} strokeWidth="5.4" />
          <path d="M84 26A42 42 0 0 1 122 68A42 42 0 0 1 84 110Z" fill="#7F1D1D" fillOpacity="0.55" />
          <path d="M46 48C50 38 60 32 70 30" stroke="#FCA5A5" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="80" cy="68" r="32" fill="#FEFCE8" stroke={INK} strokeWidth="4.2" />
          <path d="M80 39V44M52 68H57M103 68H108" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <polyline points="96,40 88,52 98,58" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />

          <line x1="60" y1="48" x2="80" y2="60" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <line x1="100" y1="48" x2="80" y2="60" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <circle cx="66" cy="60" r="6" fill="#EF4444" stroke={INK} strokeWidth="2.8" />
          <circle cx="94" cy="60" r="6" fill="#EF4444" stroke={INK} strokeWidth="2.8" />
          <g className={pupilCls}>
            <circle cx="67" cy="60" r="2.2" fill="#FFFFFF" />
            <circle cx="93" cy="60" r="2.2" fill="#FFFFFF" />
          </g>
          <LidCover living={livingCardArt} x={59} y={53} w={14} h={14} fill="#FEFCE8" delay="0.6s" />
          <LidCover living={livingCardArt} x={87} y={53} w={14} h={14} fill="#FEFCE8" delay="0.6s" />

          <g className={mouthACls}>
            <path d="M56 76Q80 96 104 76L98 92Q80 100 62 92Z" fill={INK} />
            <polygon points="61,78 67,88 73,79 80,90 87,79 93,88 99,78" fill="#FFFFFF" />
          </g>
          {livingCardArt && (
            <g className="lca-mouth-b">
              <path d="M56 75Q80 100 104 75L96 95Q80 104 64 95Z" fill={INK} />
              <polygon points="61,77 67,90 73,78 80,92 87,78 93,90 99,77" fill="#FFFFFF" />
            </g>
          )}
          <line x1="50" y1="104" x2="40" y2="122" stroke="#FACC15" strokeWidth="7" strokeLinecap="round" />
          <line x1="110" y1="104" x2="120" y2="122" stroke="#D97706" strokeWidth="7" strokeLinecap="round" />
        </>
      );
  }
};
