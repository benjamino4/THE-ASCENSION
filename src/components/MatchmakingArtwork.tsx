import React from 'react';

/**
 * Pure code-drawn 2.5D layered SVG artwork for the Liquid Glass Arena Matchmaking screen.
 * Strictly zero external images, zero SVG <filter> blurs, and GPU transform/opacity motion only.
 */

export const HoodedRivalSilhouetteSvg: React.FC<{
  matched?: boolean;
  className?: string;
}> = ({ matched = false, className = 'w-14 h-14' }) => {
  const accent = matched ? '#f43f5e' : '#10b981';
  const accentSoft = matched ? '#fda4af' : '#6ee7b7';
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="mm-rival-halo" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
          <stop offset="56%" stopColor={accent} stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0e0f14" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mm-rival-hood" x1="20%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#2c2e3b" />
          <stop offset="48%" stopColor="#14151c" />
          <stop offset="100%" stopColor="#08090c" />
        </linearGradient>
        <linearGradient id="mm-rival-rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accentSoft} stopOpacity="0.82" />
          <stop offset="55%" stopColor={accent} stopOpacity="0.38" />
          <stop offset="100%" stopColor="#f5c451" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {/* Deep obsidian circular medallion backdrop */}
      <circle cx="32" cy="32" r="30" fill="#0c0d12" stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="29" fill="url(#mm-rival-halo)" />

      {/* Outer shoulder cloak */}
      <path
        d="M8 54 C11 40 20 34 32 34 C44 34 53 40 56 54 A28 28 0 0 1 8 54 Z"
        fill="url(#mm-rival-hood)"
        stroke="#08090c"
        strokeWidth="1.4"
      />
      {/* Lit right shoulder facet */}
      <path d="M32 34 C43 34 51 40 54 52 L32 58 Z" fill="#1e202c" fillOpacity="0.72" />
      {/* High collar lapels */}
      <polygon points="18,40 26,35 32,46 21,51" fill="#0d0e14" stroke={accent} strokeOpacity="0.38" strokeWidth="0.9" />
      <polygon points="46,40 38,35 32,46 43,51" fill="#191b26" stroke={accent} strokeOpacity="0.46" strokeWidth="0.9" />

      {/* Pointed mysterious assassin hood */}
      <path
        d="M17 36 C16 20 22 10 32 8 C42 10 48 20 47 36 L40 44 L32 47 L24 44 Z"
        fill="url(#mm-rival-hood)"
        stroke="url(#mm-rival-rim)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Dark void face recess */}
      <path
        d="M22 33 C22 22 26 16 32 15 C38 16 42 22 42 33 L37 40 L32 42 L27 40 Z"
        fill="#050608"
      />
      {/* Subtle vertical hood ridge highlight */}
      <path d="M32 9 L32 15" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round" />

      {/* Piercing glowing eyes inside shadow */}
      <polygon points="24.5,27.5 30,29.5 29,31.5 24,29.5" fill={accent} />
      <polygon points="39.5,27.5 34,29.5 35,31.5 40,29.5" fill={matched ? '#f5c451' : accent} />
      <circle cx="27.2" cy="29.6" r="0.9" fill="#ffffff" />
      <circle cx="36.8" cy="29.6" r="0.9" fill="#ffffff" />

      {/* Small specular arc on top-left rim */}
      <path d="M12 20 A24 24 0 0 1 32 4" stroke="#ffffff" strokeOpacity="0.32" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
};

export const CelestialRadarEmblem: React.FC<{
  matched?: boolean;
  className?: string;
}> = React.memo(({ matched = false, className = 'w-[184px] h-[184px]' }) => (
  <svg
    viewBox="0 0 200 200"
    fill="none"
    aria-hidden="true"
    className={`select-none ${className}`}
  >
    <defs>
      <radialGradient id="mm-radar-bg" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={matched ? '#f5c451' : '#10b981'} stopOpacity="0.22" />
        <stop offset="48%" stopColor="#f5c451" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="mm-radar-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fff8dc" />
        <stop offset="48%" stopColor="#f5c451" />
        <stop offset="100%" stopColor="#9a6b1e" />
      </linearGradient>
      <linearGradient id="mm-radar-emerald" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#059669" />
        <stop offset="55%" stopColor="#10b981" />
        <stop offset="100%" stopColor="#a7f3d0" />
      </linearGradient>
      <linearGradient id="mm-shield-l" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fff8e1" />
        <stop offset="48%" stopColor="#f5c451" />
        <stop offset="100%" stopColor="#9f7222" />
      </linearGradient>
      <linearGradient id="mm-shield-r" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#d4af37" />
        <stop offset="55%" stopColor="#8f6318" />
        <stop offset="100%" stopColor="#4f3309" />
      </linearGradient>
      <linearGradient id="mm-shield-core" x1="18%" y1="0%" x2="82%" y2="100%">
        <stop offset="0%" stopColor="#2c2e3a" />
        <stop offset="54%" stopColor="#14151c" />
        <stop offset="100%" stopColor="#090a0d" />
      </linearGradient>
      <linearGradient id="mm-blade-gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="44%" stopColor="#fde68a" />
        <stop offset="100%" stopColor="#b47b1e" />
      </linearGradient>
      <linearGradient id="mm-blade-em" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="46%" stopColor="#6ee7b7" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
    </defs>

    {/* Subtle radial ambient glow disc */}
    <circle cx="100" cy="100" r="96" fill="url(#mm-radar-bg)" />

    {/* Static fine celestial hairline grid & cardinal ticks */}
    <circle cx="100" cy="100" r="90" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
    <circle cx="100" cy="100" r="72" stroke="rgba(245,196,81,0.16)" strokeWidth="1" strokeDasharray="3 5" />
    <circle cx="100" cy="100" r="54" stroke="rgba(16,185,129,0.2)" strokeWidth="1" />
    <path
      d="M100 6 V22 M100 178 V194 M6 100 H22 M178 100 H194"
      stroke="rgba(245,196,81,0.34)"
      strokeWidth="1.2"
      strokeLinecap="round"
    />

    {/* Outer rotating concentric gold & emerald arcs (GPU transform only) */}
    <g
      className={matched ? '' : 'animate-radar-cw'}
      style={{ transformOrigin: '100px 100px', willChange: 'transform' }}
    >
      <path
        d="M 100 10 A 90 90 0 0 1 178 55"
        stroke="url(#mm-radar-gold)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M 100 190 A 90 90 0 0 1 22 145"
        stroke="url(#mm-radar-emerald)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="178" cy="55" r="2.8" fill="#fde68a" />
      <circle cx="22" cy="145" r="2.8" fill="#6ee7b7" />
    </g>

    {/* Mid counter-rotating emerald & gold radar sweep arcs */}
    <g
      className={matched ? '' : 'animate-radar-ccw'}
      style={{ transformOrigin: '100px 100px', willChange: 'transform' }}
    >
      <path
        d="M 100 28 A 72 72 0 0 1 168 124"
        stroke="url(#mm-radar-emerald)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 100 172 A 72 72 0 0 1 32 76"
        stroke="url(#mm-radar-gold)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <polygon points="100,24 103,28 100,32 97,28" fill="#a7f3d0" />
      <polygon points="100,168 103,172 100,176 97,172" fill="#fde68a" />
    </g>

    {/* Inner dashed orbital ring */}
    <g
      className={matched ? '' : 'animate-radar-cw-fast'}
      style={{ transformOrigin: '100px 100px', willChange: 'transform' }}
    >
      <circle
        cx="100"
        cy="100"
        r="54"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.2"
        strokeDasharray="10 14"
        strokeLinecap="round"
      />
      <circle cx="100" cy="46" r="2" fill="#ffffff" fillOpacity="0.82" />
    </g>

    {/* 2.5D Sculpted Crossed Blades behind Center Shield */}
    <g>
      {/* Left-to-right champagne-gold blade */}
      <polygon
        points="62,62 70,58 130,126 123,132"
        fill="url(#mm-blade-gold)"
        stroke="#0a0a0c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M65 61 L125 127" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1" strokeLinecap="round" />
      <polygon points="118,136 135,120 139,124 122,140" fill="#f5c451" stroke="#5c3d0c" strokeWidth="1.1" />
      <polygon points="129,134 139,144 134,149 124,139" fill="#181920" stroke="#f5c451" strokeWidth="1" />

      {/* Right-to-left electric-emerald blade */}
      <polygon
        points="138,62 130,58 70,126 77,132"
        fill="url(#mm-blade-em)"
        stroke="#0a0a0c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M135 61 L75 127" stroke="#ffffff" strokeOpacity="0.62" strokeWidth="1" strokeLinecap="round" />
      <polygon points="82,136 65,120 61,124 78,140" fill="#10b981" stroke="#064e3b" strokeWidth="1.1" />
      <polygon points="71,134 61,144 66,149 76,139" fill="#181920" stroke="#6ee7b7" strokeWidth="1" />
    </g>

    {/* 2.5D Sculpted Chamfered Center VS Shield */}
    <g>
      <polygon points="100,68 126,79 126,108 100,132 74,108 74,79" fill="#090a0d" />
      <polygon points="100,70 76,80.5 76,107 100,130" fill="url(#mm-shield-l)" />
      <polygon points="100,70 124,80.5 124,107 100,130" fill="url(#mm-shield-r)" />
      <polygon
        points="100,75 119,83.5 119,105 100,124 81,105 81,83.5"
        fill="url(#mm-shield-core)"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="0.9"
      />
      {/* Top specular highlight facet */}
      <polygon points="100,75 119,83.5 100,98" fill="rgba(255,255,255,0.06)" />
      <path d="M82 83 L100 74.5 L118 83" stroke="#fef9c3" strokeOpacity="0.72" strokeWidth="1.1" strokeLinecap="round" />

      {/* Bold embossed VS monogram */}
      <text
        x="100"
        y="106.5"
        textAnchor="middle"
        fill="#050507"
        fontSize="17"
        fontWeight="800"
        letterSpacing="0.06em"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        VS
      </text>
      <text
        x="100"
        y="105"
        textAnchor="middle"
        fill="url(#mm-radar-gold)"
        fontSize="17"
        fontWeight="800"
        letterSpacing="0.06em"
        style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        VS
      </text>
      {/* Tiny top & bottom crown diamonds */}
      <polygon points="100,79 102.5,82 100,84.5 97.5,82" fill="#10b981" />
      <circle cx="100" cy="117" r="1.4" fill="#fde68a" />
    </g>
  </svg>
));

export const SculptedVsClashCrest: React.FC<{
  className?: string;
}> = React.memo(({ className = 'w-[96px] h-[78px]' }) => (
  <svg
    viewBox="0 0 120 96"
    fill="none"
    aria-hidden="true"
    className={`select-none overflow-visible ${className}`}
  >
    <defs>
      <radialGradient id="cr-vs-spark-gold" cx="44%" cy="46%" r="52%">
        <stop offset="0%" stopColor="#fde68a" stopOpacity="0.42" />
        <stop offset="48%" stopColor="#f5c451" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="cr-vs-spark-crimson" cx="58%" cy="54%" r="52%">
        <stop offset="0%" stopColor="#fb7185" stopOpacity="0.34" />
        <stop offset="52%" stopColor="#f43f5e" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="cr-blade-em" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="42%" stopColor="#a7f3d0" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
      <linearGradient id="cr-blade-cr" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="42%" stopColor="#fde68a" />
        <stop offset="76%" stopColor="#fb7185" />
        <stop offset="100%" stopColor="#be123c" />
      </linearGradient>
      <linearGradient id="cr-shield-l" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fff8dc" />
        <stop offset="50%" stopColor="#f5c451" />
        <stop offset="100%" stopColor="#9f7222" />
      </linearGradient>
      <linearGradient id="cr-shield-r" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#d4af37" />
        <stop offset="58%" stopColor="#8f6318" />
        <stop offset="100%" stopColor="#4f3309" />
      </linearGradient>
      <linearGradient id="cr-shield-face" x1="18%" y1="0%" x2="82%" y2="100%">
        <stop offset="0%" stopColor="#2a2c38" />
        <stop offset="52%" stopColor="#14151c" />
        <stop offset="100%" stopColor="#090a0e" />
      </linearGradient>
      <linearGradient id="cr-text-gold" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fffbeb" />
        <stop offset="52%" stopColor="#f5c451" />
        <stop offset="100%" stopColor="#b47b1e" />
      </linearGradient>
    </defs>

    {/* Subtle radial gold & crimson ambient spark (zero blur filter) */}
    <ellipse cx="55" cy="46" rx="54" ry="42" fill="url(#cr-vs-spark-gold)" />
    <ellipse cx="66" cy="50" rx="50" ry="38" fill="url(#cr-vs-spark-crimson)" />

    {/* Fine geometric energy crosshair ticks */}
    <path
      d="M12 48 H28 M92 48 H108"
      stroke="#f5c451"
      strokeOpacity="0.32"
      strokeWidth="1"
      strokeLinecap="round"
    />

    {/* Left-to-right metallic emerald-white blade */}
    <g>
      <polygon
        points="16,10 25,6 88,72 80,79"
        fill="url(#cr-blade-em)"
        stroke="#08090c"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M20 9 L83 74" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1" strokeLinecap="round" />
      <polygon points="75,82 94,65 98,69 79,86" fill="#f5c451" stroke="#5c3d0c" strokeWidth="1.1" />
      <polygon points="87,80 99,91 94,95 82,84" fill="#181920" stroke="#6ee7b7" strokeWidth="1" />
    </g>

    {/* Right-to-left metallic gold-crimson blade */}
    <g>
      <polygon
        points="104,10 95,6 32,72 40,79"
        fill="url(#cr-blade-cr)"
        stroke="#08090c"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M100 9 L37 74" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round" />
      <polygon points="45,82 26,65 22,69 41,86" fill="#f5c451" stroke="#5c3d0c" strokeWidth="1.1" />
      <polygon points="33,80 21,91 26,95 38,84" fill="#181920" stroke="#fda4af" strokeWidth="1" />
    </g>

    {/* Crisp geometric impact star behind shield */}
    <polygon
      points="60,8 63.5,38 92,48 63.5,58 60,88 56.5,58 28,48 56.5,38"
      fill="#fde68a"
      fillOpacity="0.18"
    />

    {/* Sculpted 2.5D chamfered center VS shield */}
    <polygon points="60,16 88,28 88,58 60,84 32,58 32,28" fill="#07080b" />
    <polygon points="60,18 34,29.5 34,57 60,82" fill="url(#cr-shield-l)" />
    <polygon points="60,18 86,29.5 86,57 60,82" fill="url(#cr-shield-r)" />
    <polygon
      points="60,23 81,32.5 81,55 60,75.5 39,55 39,32.5"
      fill="url(#cr-shield-face)"
      stroke="rgba(255,255,255,0.2)"
      strokeWidth="0.9"
    />
    {/* Upper-left glass bevel catchlight */}
    <polygon points="60,23 81,32.5 60,48" fill="rgba(255,255,255,0.06)" />
    <path
      d="M40 32 L60 22.5 L80 32"
      stroke="#fef9c3"
      strokeOpacity="0.78"
      strokeWidth="1.2"
      strokeLinecap="round"
    />

    {/* Embossed VS monogram */}
    <text
      x="60"
      y="56"
      textAnchor="middle"
      fill="#050507"
      fontSize="19"
      fontWeight="800"
      letterSpacing="0.06em"
      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
    >
      VS
    </text>
    <text
      x="60"
      y="54.2"
      textAnchor="middle"
      fill="url(#cr-text-gold)"
      fontSize="19"
      fontWeight="800"
      letterSpacing="0.06em"
      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
    >
      VS
    </text>

    {/* Top emerald-gold diamond & bottom crimson spark */}
    <polygon points="60,27 62.6,30.2 60,33.4 57.4,30.2" fill="#34d399" />
    <polygon points="60,64 62,67 60,70 58,67" fill="#fb7185" />
  </svg>
));
