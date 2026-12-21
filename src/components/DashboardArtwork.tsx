import React from 'react';

/**
 * Pure code-drawn layered SVG artwork for the OLED Dashboard.
 * Strictly zero external images, zero <filter> blurs, and zero animations
 * for maximum 2GB-RAM Telegram WebView speed.
 */

export const MonarchSilhouetteArtwork: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 260 280"
    fill="none"
    preserveAspectRatio="xMaxYMid slice"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <defs>
      <radialGradient id="da-monarch-aura" cx="68%" cy="34%" r="60%">
        <stop offset="0%" stopColor="#f5c451" stopOpacity="0.28" />
        <stop offset="44%" stopColor="#f5c451" stopOpacity="0.09" />
        <stop offset="100%" stopColor="#141416" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="da-monarch-emerald" cx="76%" cy="76%" r="54%">
        <stop offset="0%" stopColor="#10b981" stopOpacity="0.26" />
        <stop offset="48%" stopColor="#10b981" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#141416" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="da-monarch-cape" x1="15%" y1="10%" x2="88%" y2="95%">
        <stop offset="0%" stopColor="#1c1d26" />
        <stop offset="52%" stopColor="#101015" />
        <stop offset="100%" stopColor="#09090c" />
      </linearGradient>
      <linearGradient id="da-monarch-armor" x1="20%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#2c2e3b" />
        <stop offset="46%" stopColor="#1c1d26" />
        <stop offset="100%" stopColor="#0b0b0f" />
      </linearGradient>
      <linearGradient id="da-monarch-blade" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#a8761d" />
        <stop offset="32%" stopColor="#f5c451" />
        <stop offset="72%" stopColor="#fde68a" />
        <stop offset="100%" stopColor="#ffffff" />
      </linearGradient>
      <linearGradient id="da-monarch-blade-edge" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#f5c451" stopOpacity="0.4" />
        <stop offset="50%" stopColor="#fef3c7" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#ffffff" />
      </linearGradient>
      <linearGradient id="da-monarch-fade-l" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#141416" stopOpacity="1" />
        <stop offset="28%" stopColor="#141416" stopOpacity="0.72" />
        <stop offset="68%" stopColor="#141416" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="da-monarch-fade-b" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#141416" stopOpacity="0" />
        <stop offset="68%" stopColor="#141416" stopOpacity="0.15" />
        <stop offset="100%" stopColor="#121214" stopOpacity="0.94" />
      </linearGradient>
      <linearGradient id="da-monarch-ray" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f5c451" stopOpacity="0.15" />
        <stop offset="100%" stopColor="#f5c451" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Rich champagne-gold + subtle electric-emerald aura + diagonal architectural rays */}
    <rect x="0" y="0" width="260" height="280" fill="url(#da-monarch-aura)" />
    <rect x="0" y="0" width="260" height="280" fill="url(#da-monarch-emerald)" />
    <polygon points="188,-10 260,30 260,95 142,240 120,240" fill="url(#da-monarch-ray)" />
    <polygon points="222,-10 260,0 260,28 190,145 174,132" fill="url(#da-monarch-ray)" />

    {/* GPU-composited idle levitating warrior figure (keeps card fade seams anchored) */}
    <g className="animate-dash-levitate">

    {/* Sweeping layered cloak silhouette */}
    <path
      d="M118 82 L84 128 L58 212 L88 268 L256 268 L260 144 L232 98 L194 74 Z"
      fill="url(#da-monarch-cape)"
    />
    <path
      d="M138 92 L112 152 L96 248 L156 248 L178 136 Z"
      fill="#0d0d11"
      fillOpacity="0.72"
    />
    <path
      d="M204 86 L242 132 L254 240 L216 244 L196 146 Z"
      fill="#1b1c25"
      fillOpacity="0.6"
    />
    {/* Crisp trailing gold rim highlight on cloak edge */}
    <path
      d="M196 76 L232 100 L256 148"
      stroke="#f5c451"
      strokeOpacity="0.45"
      strokeWidth="1.4"
      strokeLinecap="round"
    />

    {/* Dramatic diagonal glowing champagne-gold greatsword (behind right hand/front edge) */}
    <g>
      {/* Sword aura blade silhouette (flat low-opacity halo, zero blur) */}
      <polygon
        points="118,226 112,218 228,22 252,10 242,36 130,232"
        fill="#f5c451"
        fillOpacity="0.16"
      />
      {/* Main blade */}
      <polygon
        points="122,222 117,216 226,28 248,14 238,38 128,228"
        fill="url(#da-monarch-blade)"
        stroke="#0c0c0f"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Dark shadowed inner fuller facet */}
      <polygon
        points="132,208 224,42 230,44 138,210"
        fill="#7c5615"
        fillOpacity="0.55"
      />
      {/* Sharp white specular leading edge */}
      <path
        d="M120 216 L227 28 L247 15"
        stroke="url(#da-monarch-blade-edge)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Crossguard & hilt */}
      <polygon
        points="98,204 114,198 134,218 144,234 128,240 112,220"
        fill="#1f2028"
        stroke="#f5c451"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M104 206 L136 232"
        stroke="#fef3c7"
        strokeOpacity="0.6"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M116 226 L98 248 L106 255 L124 233 Z"
        fill="#0c0c0f"
        stroke="#f5c451"
        strokeOpacity="0.6"
        strokeWidth="1.1"
      />
      {/* Sharp glint star at blade tip */}
      <polygon
        points="247,15 249,23 257,25 249,27 247,35 245,27 237,25 245,23"
        fill="#ffffff"
        fillOpacity="0.92"
      />
    </g>

    {/* Armored torso & segmented cuirass */}
    <path
      d="M118 124 L148 106 L190 106 L224 128 L216 266 L124 266 Z"
      fill="url(#da-monarch-armor)"
      stroke="#0c0c0f"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Faceted breastplate planes */}
    <polygon points="146,114 168,128 168,192 134,174 130,136" fill="#232531" />
    <polygon points="194,114 172,128 172,192 204,174 208,138" fill="#14151c" />
    <polygon points="168,124 174,124 178,196 164,196" fill="#0d0d11" />
    {/* Gold filigree V-trim across chest */}
    <path
      d="M140 128 L170 156 L200 128"
      stroke="#f5c451"
      strokeOpacity="0.72"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M146 154 L170 176 L194 154"
      stroke="#f5c451"
      strokeOpacity="0.38"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <polygon points="170,138 176,147 170,156 164,147" fill="#f5c451" />

    {/* Angular left pauldron (lit side) */}
    <path
      d="M94 124 L126 98 L152 108 L138 144 L106 158 L92 142 Z"
      fill="#1f2028"
      stroke="#0c0c0f"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <polygon points="98,126 126,102 144,112 122,134" fill="#303242" />
    <path
      d="M96 124 L126 99 L150 109"
      stroke="#f5c451"
      strokeOpacity="0.82"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M106 152 L134 140"
      stroke="#ffffff"
      strokeOpacity="0.35"
      strokeWidth="1"
      strokeLinecap="round"
    />

    {/* Angular right pauldron (dramatic rim-lit side) */}
    <path
      d="M190 108 L218 98 L248 128 L244 150 L214 162 L198 142 Z"
      fill="#14151c"
      stroke="#0c0c0f"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <polygon points="216,102 244,128 232,144 208,120" fill="#292b39" />
    <path
      d="M192 108 L218 99 L246 129"
      stroke="#fde68a"
      strokeOpacity="0.92"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Sculpted horned monarch helm & plume */}
    {/* Sweeping rear crest plume */}
    <path
      d="M158 46 C140 28 118 22 102 36 C118 36 132 42 144 58 Z"
      fill="#1b1c25"
      stroke="#f5c451"
      strokeOpacity="0.5"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {/* Tall crown spikes */}
    <polygon
      points="146,56 142,30 156,48 168,18 178,48 194,28 190,58"
      fill="#0e0f14"
      stroke="#f5c451"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <polygon points="168,21 174,48 168,48" fill="#2d2f3f" />
    {/* Helm dome & jaw plate */}
    <path
      d="M142 64 C144 44 192 44 194 64 L196 92 L170 112 L140 92 Z"
      fill="#0c0c0f"
      stroke="#2f3140"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {/* Helm lit bevel plane */}
    <polygon points="168,47 192,62 190,90 168,106" fill="#1f2028" fillOpacity="0.88" />
    {/* Sharp visor brow & gold cheek trim */}
    <path
      d="M144 74 L170 86 L193 74"
      stroke="#f5c451"
      strokeOpacity="0.85"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M146 60 C156 49 178 48 190 60"
      stroke="#ffffff"
      strokeOpacity="0.48"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {/* Fierce glowing champagne-gold visor eyes */}
    <polygon points="150,76 164,81 162,84 148,80" fill="#fde68a" />
    <polygon points="186,76 172,81 174,84 188,80" fill="#f5c451" />
    <polygon points="153,78 162,81 161,82.5 152,79.5" fill="#ffffff" />
    <polygon points="183,78 174,81 175,82.5 184,79.5" fill="#ffffff" />

    {/* Pure vector gold motes / embers */}
    <polygon points="196,68 199,73 196,78 193,73" fill="#f5c451" fillOpacity="0.85" />
    <circle cx="226" cy="86" r="1.8" fill="#fde68a" fillOpacity="0.75" />
    <circle cx="132" cy="88" r="1.5" fill="#f5c451" fillOpacity="0.6" />
    <polygon points="214,44 216,48 214,52 212,48" fill="#ffffff" fillOpacity="0.7" />
    <circle cx="152" cy="24" r="1.3" fill="#f5c451" fillOpacity="0.55" />
    </g>

    {/* Seamless surface fades into #141416 */}
    <rect x="0" y="0" width="160" height="280" fill="url(#da-monarch-fade-l)" />
    <rect x="0" y="0" width="260" height="280" fill="url(#da-monarch-fade-b)" />
  </svg>
);

export const SculptedRankCrestSvg: React.FC<{ rank: string; className?: string }> = ({
  rank,
  className = 'w-12 h-[54px]',
}) => {
  const displayRank = rank === 'ASCENDED' ? 'S+' : rank;
  const isWide = displayRank.length > 1;
  return (
    <svg viewBox="0 0 56 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="da-crest-gold-l" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff8e1" />
          <stop offset="45%" stopColor="#f5c451" />
          <stop offset="100%" stopColor="#9f7222" />
        </linearGradient>
        <linearGradient id="da-crest-gold-r" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d4af37" />
          <stop offset="50%" stopColor="#9a6b1e" />
          <stop offset="100%" stopColor="#5c3d0c" />
        </linearGradient>
        <linearGradient id="da-crest-plate" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#2c2e38" />
          <stop offset="48%" stopColor="#16171c" />
          <stop offset="100%" stopColor="#0b0b0f" />
        </linearGradient>
        <linearGradient id="da-crest-letter" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#c48f22" />
        </linearGradient>
      </defs>

      {/* Outer dark chamfer backing */}
      <polygon
        points="28,1 53,13 53,39 28,62 3,39 3,13"
        fill="#0b0b0f"
      />
      {/* Left chamfered gold bevel */}
      <polygon
        points="28,2 4,14 4,38.5 28,61"
        fill="url(#da-crest-gold-l)"
      />
      {/* Right chamfered darker gold bevel */}
      <polygon
        points="28,2 52,14 52,38.5 28,61"
        fill="url(#da-crest-gold-r)"
      />
      {/* Inner dark titanium bevel ring */}
      <polygon
        points="28,6 48,16 48,37 28,56.5 8,37 8,16"
        fill="#0f1014"
      />
      {/* Recessed inner titanium plate */}
      <polygon
        points="28,8.5 45.5,17.5 45.5,35.5 28,53.5 10.5,35.5 10.5,17.5"
        fill="url(#da-crest-plate)"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="0.9"
      />
      {/* Subtle diagonal sculpted plate facets */}
      <polygon
        points="28,8.5 45.5,17.5 28,31"
        fill="rgba(255,255,255,0.05)"
      />
      <polygon
        points="10.5,17.5 28,31 10.5,35.5"
        fill="rgba(0,0,0,0.28)"
      />
      {/* Top specular highlight & gold crown chevron */}
      <path
        d="M11 16 L28 7.5 L45 16"
        stroke="#fef9c3"
        strokeOpacity="0.72"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon points="28,12 31.5,15 28,17.5 24.5,15" fill="#f5c451" />
      {/* Side rivets */}
      <circle cx="12.5" cy="27" r="1.1" fill="#fde68a" fillOpacity="0.8" />
      <circle cx="43.5" cy="27" r="1.1" fill="#d4af37" fillOpacity="0.7" />
      <circle cx="28" cy="49.5" r="1.2" fill="#f5c451" fillOpacity="0.85" />

      {/* Embossed dark drop shadow + metallic gold serif rank letter */}
      <text
        x="28"
        y="40.5"
        textAnchor="middle"
        fill="#050507"
        fontSize={isWide ? '21' : '26'}
        fontWeight="800"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        {displayRank}
      </text>
      <text
        x="28"
        y="39"
        textAnchor="middle"
        fill="url(#da-crest-letter)"
        fontSize={isWide ? '21' : '26'}
        fontWeight="800"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        {displayRank}
      </text>
    </svg>
  );
};

export const CrimsonGateIllustration: React.FC<{ className?: string }> = ({
  className = 'w-full h-full',
}) => (
  <svg
    viewBox="0 0 180 120"
    fill="none"
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <radialGradient id="da-gate-aura" cx="50%" cy="62%" r="58%">
        <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.46" />
        <stop offset="46%" stopColor="#be123c" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#141416" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="da-gate-tower-l" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#2a1f28" />
        <stop offset="100%" stopColor="#110e13" />
      </linearGradient>
      <linearGradient id="da-gate-tower-r" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#110e13" />
        <stop offset="100%" stopColor="#281b25" />
      </linearGradient>
      <linearGradient id="da-gate-portal" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fecdd3" />
        <stop offset="28%" stopColor="#f43f5e" />
        <stop offset="76%" stopColor="#be123c" />
        <stop offset="100%" stopColor="#4c0519" />
      </linearGradient>
      <linearGradient id="da-gate-path" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.58" />
        <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Ruby-crimson sky glow behind fortress */}
    <rect x="0" y="0" width="180" height="120" fill="url(#da-gate-aura)" />

    {/* Distant jagged obsidian spires */}
    <polygon points="10,114 28,60 44,114" fill="#0d0b0f" />
    <polygon points="136,114 154,54 172,114" fill="#0d0b0f" />
    <polygon points="48,114 66,44 82,114" fill="#0f0d12" />
    <polygon points="98,114 114,40 132,114" fill="#0f0d12" />

    {/* Reflective crimson causeway leading into gate */}
    <polygon points="62,102 118,102 138,118 42,118" fill="#171216" />
    <polygon points="72,102 108,102 120,118 60,118" fill="url(#da-gate-path)" />
    <path d="M52 108 H128 M46 114 H134" stroke="#0b090d" strokeWidth="1.2" />

    {/* Main obsidian gatehouse wall */}
    <polygon
      points="40,104 40,42 54,32 126,32 140,42 140,104"
      fill="#141116"
      stroke="#09080b"
      strokeWidth="1.5"
    />
    {/* Architectural light/shadow center bridge */}
    <polygon points="66,34 114,34 120,48 60,48" fill="#231d26" />
    <path d="M62 48 H118" stroke="#ef4444" strokeOpacity="0.45" strokeWidth="1.1" />

    {/* Center peaked monolith crown */}
    <polygon
      points="76,34 90,10 104,34"
      fill="#19151d"
      stroke="#ef4444"
      strokeOpacity="0.6"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <polygon points="90,12 102,34 90,34" fill="#291f28" />
    {/* Crown crimson diamond sigil */}
    <polygon points="90,20 94,26 90,32 86,26" fill="#ef4444" />
    <polygon points="90,22 92,26 90,30 88,26" fill="#fecaca" />

    {/* Left towering bastion pillar */}
    <polygon
      points="36,104 36,24 44,14 52,24 60,18 66,28 66,104"
      fill="url(#da-gate-tower-l)"
      stroke="#09080b"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <polygon points="36,24 44,14 44,104 36,104" fill="#0d0a0f" />
    {/* Left sharp rim highlight */}
    <path
      d="M65.5 29 L65.5 103"
      stroke="#ef4444"
      strokeOpacity="0.58"
      strokeWidth="1.2"
    />
    {/* Left glowing crimson runes */}
    <path
      d="M51 44 L55 50 L51 56 L47 50 Z M51 64 V75 M47 69 H55 M49 84 L53 84 L51 91 Z"
      stroke="#ef4444"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M51 47 L53 50 L51 53 L49 50 Z" fill="#fecaca" fillOpacity="0.9" />

    {/* Right towering bastion pillar */}
    <polygon
      points="114,104 114,28 120,18 128,24 136,14 144,24 144,104"
      fill="url(#da-gate-tower-r)"
      stroke="#09080b"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <polygon points="136,14 144,24 144,104 136,104" fill="#0d0a0f" />
    {/* Right sharp rim highlight */}
    <path
      d="M114.5 29 L114.5 103"
      stroke="#ef4444"
      strokeOpacity="0.58"
      strokeWidth="1.2"
    />
    {/* Right glowing crimson runes */}
    <path
      d="M129 44 L133 50 L129 56 L125 50 Z M129 64 V75 M125 69 H133 M127 84 L131 84 L129 91 Z"
      stroke="#ef4444"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M129 47 L131 50 L129 53 L127 50 Z" fill="#fecaca" fillOpacity="0.9" />

    {/* Pointed Gothic Ruby-Crimson Portal Arch with breathing inner glow */}
    <path
      d="M68 104 V68 C68 57 78 49 90 45 C102 49 112 57 112 68 V104 Z"
      fill="#0a0608"
      stroke="#f43f5e"
      strokeWidth="1.6"
    />
    <g className="animate-dash-portal">
      <path
        d="M72 104 V69 C72 60 80 53 90 50 C100 53 108 60 108 69 V104 Z"
        fill="url(#da-gate-portal)"
      />
      {/* Bright inner portal rift core */}
      <polygon points="90,54 96,76 90,104 84,76" fill="#fff1f2" fillOpacity="0.42" />
    </g>

    {/* Heavy obsidian portcullis bars */}
    <path
      d="M79 56 V104 M90 50 V104 M101 56 V104 M71 72 H109 M71 86 H109"
      stroke="#11090c"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    {/* Raised portcullis spikes */}
    <polygon points="79,104 76.5,98 81.5,98" fill="#1b0d11" />
    <polygon points="90,104 87.5,98 92.5,98" fill="#1b0d11" />
    <polygon points="101,104 98.5,98 103.5,98" fill="#1b0d11" />

    {/* Ground baseline */}
    <path d="M22 104 H158" stroke="#f43f5e" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />

    {/* Static vector sparks + 3 GPU-animated rising ember dots */}
    <polygon points="74,40 76,35 78,40 76,43" fill="#fda4af" fillOpacity="0.9" />
    <polygon points="104,36 106,31 108,36 106,39" fill="#f43f5e" fillOpacity="0.9" />
    <polygon points="34,58 36,54 38,58 36,61" fill="#f43f5e" fillOpacity="0.65" />
    <circle cx="148" cy="48" r="1.5" fill="#fb7185" fillOpacity="0.72" />
    <circle cx="28" cy="76" r="1.1" fill="#fecdd3" fillOpacity="0.55" />

    <circle
      cx="78"
      cy="64"
      r="1.9"
      fill="#fecdd3"
      className="animate-dash-ember"
      style={{ '--ex': '-5px', animationDuration: '3.4s', animationDelay: '0s' } as React.CSSProperties}
    />
    <circle
      cx="90"
      cy="58"
      r="1.6"
      fill="#f43f5e"
      className="animate-dash-ember"
      style={{ '--ex': '3px', animationDuration: '4.1s', animationDelay: '-1.4s' } as React.CSSProperties}
    />
    <circle
      cx="102"
      cy="66"
      r="1.7"
      fill="#fda4af"
      className="animate-dash-ember"
      style={{ '--ex': '6px', animationDuration: '3.8s', animationDelay: '-2.6s' } as React.CSSProperties}
    />
  </svg>
);

export const LivingCardFanIllustration: React.FC<{ living?: boolean; className?: string }> = ({
  living = false,
  className = 'w-full h-full',
}) => (
  <svg
    viewBox="0 0 180 120"
    fill="none"
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <radialGradient id="da-fan-aura-v" cx="38%" cy="46%" r="54%">
        <stop offset="0%" stopColor="#8b5cf6" stopOpacity={living ? '0.42' : '0.34'} />
        <stop offset="52%" stopColor="#6d28d9" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#141416" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="da-fan-aura-c" cx="68%" cy="48%" r="52%">
        <stop offset="0%" stopColor="#38bdf8" stopOpacity={living ? '0.38' : '0.30'} />
        <stop offset="50%" stopColor="#0284c7" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#141416" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="da-fan-gold-frame" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fff8dc" />
        <stop offset="44%" stopColor="#f5c451" />
        <stop offset="100%" stopColor="#9a6b1e" />
      </linearGradient>
      <linearGradient id="da-fan-center-bg" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#2c2444" />
        <stop offset="54%" stopColor="#141624" />
        <stop offset="100%" stopColor="#09090c" />
      </linearGradient>
      <linearGradient id="da-fan-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
        <stop offset="42%" stopColor="#e0f2fe" stopOpacity="0.22" />
        <stop offset="56%" stopColor="#f5c451" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Arcane violet & cyan radial backlight behind the 3-card fan */}
    <rect x="0" y="0" width="180" height="120" fill="url(#da-fan-aura-v)" />
    <rect x="0" y="0" width="180" height="120" fill="url(#da-fan-aura-c)" />

    {/* Left tilted Deck card (Obsidian & Cyan accent) */}
    <g transform="translate(54 64) rotate(-17)">
      <rect
        x="-26"
        y="-39"
        width="52"
        height="78"
        rx="6"
        fill="#14161e"
        stroke="#38bdf8"
        strokeOpacity="0.5"
        strokeWidth="1.4"
      />
      <rect x="-22" y="-35" width="44" height="54" rx="3" fill="#0d0e14" />
      {/* Mini shadow blade silhouette */}
      <polygon points="0,-28 8,-10 14,16 -14,16 -8,-10" fill="#1e2230" />
      <polygon points="-5,-12 -1,-10 -2,-8 -6,-10" fill="#38bdf8" />
      <polygon points="5,-12 1,-10 2,-8 6,-10" fill="#38bdf8" />
      <path d="M-16 26 H16" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-10 32 H10" stroke="rgba(255,255,255,0.2)" strokeWidth="1.8" strokeLinecap="round" />
    </g>

    {/* Right tilted Deck card (Obsidian & Crimson accent) */}
    <g transform="translate(126 64) rotate(17)">
      <rect
        x="-26"
        y="-39"
        width="52"
        height="78"
        rx="6"
        fill="#181216"
        stroke="#ef4444"
        strokeOpacity="0.52"
        strokeWidth="1.4"
      />
      <rect x="-22" y="-35" width="44" height="54" rx="3" fill="#0f0b0d" />
      {/* Mini horned knight silhouette */}
      <polygon points="-14,16 -8,-10 -12,-24 0,-14 12,-24 8,-10 14,16" fill="#28161a" />
      <polygon points="-5,-8 -1,-6 -2,-4 -6,-6" fill="#ef4444" />
      <polygon points="5,-8 1,-6 2,-4 6,-6" fill="#ef4444" />
      <path d="M-16 26 H16" stroke="#ef4444" strokeOpacity="0.48" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-10 32 H10" stroke="rgba(255,255,255,0.2)" strokeWidth="1.8" strokeLinecap="round" />
    </g>

    {/* Center hero showcase card (nested levitate <g> keeps SVG translate/rotate intact) */}
    <g transform="translate(90 59) rotate(2)">
      <g className="animate-dash-levitate" style={{ animationDelay: '-1.6s' }}>
        {/* Outer dark frame cutout so center card separates sharply from side cards */}
        <rect x="-32" y="-47" width="64" height="94" rx="8.5" fill="#0a0a0c" />
        {/* Chamfered champagne-gold border */}
        <rect
          x="-30"
          y="-45"
          width="60"
          height="90"
          rx="7"
          fill="url(#da-fan-center-bg)"
          stroke="url(#da-fan-gold-frame)"
          strokeWidth="2.2"
        />
        {/* Top specular white hairline on card frame */}
        <path
          d="M-23 -44.2 H23"
          stroke="#ffffff"
          strokeOpacity="0.88"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Portrait frame window with arcane cyan/violet corner runes */}
        <rect x="-25" y="-40" width="50" height="58" rx="4" fill="#0b0c12" stroke="#38bdf8" strokeOpacity="0.48" strokeWidth="1" />
        <path d="M-22 -36 L-18 -36 M-22 -36 L-22 -32" stroke="#8b5cf6" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M22 -36 L18 -36 M22 -36 L22 -32" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M-22 14 L-18 14 M-22 14 L-22 10" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M22 14 L18 14 M22 14 L22 10" stroke="#f5c451" strokeWidth="1.2" strokeLinecap="round" />
        {/* Diagonal hero burst rays inside portrait */}
        <polygon points="0,-16 -24,-39 -10,-39" fill="#38bdf8" fillOpacity="0.24" />
        <polygon points="0,-16 10,-39 24,-39" fill="#8b5cf6" fillOpacity="0.26" />

        {/* High-contrast shadow-warrior silhouette */}
        {/* Swirling cloak & shoulders */}
        <path
          d="M-24 18 L-18 -2 L-8 -8 L8 -8 L18 -2 L24 18 Z"
          fill="#08090d"
          stroke="#38bdf8"
          strokeOpacity="0.62"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <polygon points="0,-6 18,-2 22,18 0,18" fill="#1e1b33" fillOpacity="0.82" />
        {/* Armored hood & horns */}
        <polygon
          points="-12,-8 -14,-24 -6,-18 0,-34 6,-18 14,-24 12,-8"
          fill="#0c0d12"
          stroke="#fde68a"
          strokeOpacity="0.72"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <polygon points="0,-32 5,-18 0,-10" fill="#312e54" />
        {/* Head visor face */}
        <polygon points="-9,-14 0,-21 9,-14 8,-4 0,0 -8,-4" fill="#0a0b0f" stroke="#38bdf8" strokeOpacity="0.58" strokeWidth="0.9" />
        {/* Vivid gold & cyan glowing warrior eyes */}
        <polygon points="-7.5,-12.5 -1,-10 -1.8,-7.5 -8,-9.5" fill="#f5c451" />
        <polygon points="7.5,-12.5 1,-10 1.8,-7.5 8,-9.5" fill="#38bdf8" />
        <circle cx="-4.2" cy="-10" r="1.2" fill="#ffffff" />
        <circle cx="4.2" cy="-10" r="1.2" fill="#ffffff" />
        {/* Glowing arcane collar rune sigil */}
        <polygon points="0,2 4,8 0,14 -4,8" fill="#38bdf8" />
        <polygon points="0,4.5 2,8 0,11.5 -2,8" fill="#fde68a" />

        {/* Diagonal foil sheen band across portrait */}
        <polygon points="-25,-12 25,-34 25,-20 -25,2" fill="url(#da-fan-sheen)" />

        {/* Lower card nameplate & metallic stat bars */}
        <path d="M-21 26 H21" stroke="#fde68a" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M-15 33 H15" stroke="rgba(196,181,253,0.45)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="-18" cy="39" r="2.2" fill="#f5c451" />
        <circle cx="18" cy="39" r="2.2" fill="#38bdf8" />
        <path d="M-10 39 H10" stroke="rgba(56,189,248,0.55)" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </g>

    {/* Crisp vector gold & cyan floating motes */}
    <polygon points="36,28 38.5,23 41,28 38.5,33" fill="#38bdf8" fillOpacity="0.82" />
    <polygon points="146,24 148,19 150,24 148,29" fill="#f5c451" fillOpacity="0.9" />
    <circle cx="52" cy="18" r="1.4" fill="#fde68a" fillOpacity="0.8" />
    <circle cx="132" cy="16" r="1.2" fill="#ffffff" fillOpacity="0.7" />
    <circle cx="152" cy="96" r="1.5" fill="#f5c451" fillOpacity="0.6" />
  </svg>
);
