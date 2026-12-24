import React, { useId } from 'react';
import type { ClashSummary, RoleSlot } from '../arenaEngine';

export interface ArenaActiveSlotsMap {
  WARRIOR?: boolean;
  SENTINEL?: boolean;
  MAGE?: boolean;
}

interface ArenaBoardProps {
  turn?: number;
  maxTurns?: number;
  combatTicker?: string;
  escalationActive: boolean;
  playerAwakened: boolean;
  opponentAwakened: boolean;
  chainDoubleActive?: boolean;
  shattering: boolean;
  revealing: boolean;
  resolving: boolean;
  activePlayerSlots?: ArenaActiveSlotsMap;
  activeOppSlots?: ArenaActiveSlotsMap;
  prioritySide?: 'OPPONENT' | 'PLAYER' | 'CLASH' | 'IDLE';
  isLiteFx?: boolean;
  contentClassName?: string;
  children?: React.ReactNode;
}

export const ROLE_HARDWARE_COLORS: Record<
  RoleSlot,
  {
    label: string;
    primary: string;
    secondary: string;
    dark: string;
    glow: string;
  }
> = {
  WARRIOR: {
    label: 'FRONT-L',
    primary: '#ff3b5c',
    secondary: '#fda4af',
    dark: '#4c0d1c',
    glow: 'rgba(255, 59, 92, 0.34)',
  },
  MAGE: {
    label: 'MAGE',
    primary: '#a855f7',
    secondary: '#e9d5ff',
    dark: '#311254',
    glow: 'rgba(168, 85, 247, 0.36)',
  },
  SENTINEL: {
    label: 'FRONT-R',
    primary: '#00e5a0',
    secondary: '#a7f3d0',
    dark: '#083b2d',
    glow: 'rgba(0, 229, 160, 0.34)',
  },
};

function hexBoltPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

function octagonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

const HexBolt: React.FC<{ cx: number; cy: number; r?: number; accent?: string }> = ({
  cx,
  cy,
  r = 3.4,
  accent = '#7e8da3',
}) => (
  <g>
    <polygon points={hexBoltPoints(cx, cy + 0.8, r)} fill="#040508" />
    <polygon points={hexBoltPoints(cx, cy, r)} fill="#2c3545" />
    <polygon points={hexBoltPoints(cx, cy, r * 0.65)} fill="#111620" />
    <circle cx={cx} cy={cy} r={r * 0.28} fill={accent} />
  </g>
);

const ChamferedBoltedBracket: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  accent?: string;
}> = ({ x, y, w, h, accent = '#f5c451' }) => {
  const c = Math.min(4, w * 0.25, h * 0.25);
  const pts = `${x + c},${y} ${x + w - c},${y} ${x + w},${y + c} ${x + w},${y + h - c} ${x + w - c},${y + h} ${x + c},${y + h} ${x},${y + h - c} ${x},${y + c}`;
  const innerPts = `${x + c + 1.5},${y + 2} ${x + w - c - 1.5},${y + 2} ${x + w - 2},${y + c + 1.5} ${x + w - 2},${y + h - c - 1.5} ${x + w - c - 1.5},${y + h - 2} ${x + c + 1.5},${y + h - 2} ${x + 2},${y + h - c - 1.5} ${x + 2},${y + c + 1.5}`;
  return (
    <g>
      <polygon points={pts} transform="translate(0, 2)" fill="#040508" />
      <polygon points={pts} fill="#2c3545" />
      <polygon points={innerPts} fill="#141923" />
      <rect x={x + c} y={y} width={Math.max(2, w - 2 * c)} height="1" fill="#c5d0e0" fillOpacity="0.65" />
      <HexBolt cx={x + w * 0.5} cy={y + h * 0.5} r={Math.min(3.2, w * 0.24, h * 0.28)} accent={accent} />
    </g>
  );
};

/**
 * Under-bay recessed plasma emitter & summon impact shockwave (zero wireframe strokes).
 */
export const SlotSummonRingSvg: React.FC<{
  side: 'player' | 'opponent';
  role: 'WARRIOR' | 'SENTINEL' | 'MAGE';
  active: boolean;
  shockwaveKey?: number;
  className?: string;
}> = ({ side, role, active, shockwaveKey = 0, className = '' }) => {
  const isOpp = side === 'opponent';
  const palette = ROLE_HARDWARE_COLORS[role];
  const primary = isOpp && role !== 'MAGE' ? '#ff3b5c' : palette.primary;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-2 flex items-center justify-center z-0 ${className}`}
    >
      {shockwaveKey > 0 && (
        <span
          key={`sw-${side}-${role}-${shockwaveKey}`}
          className="animate-summon-shockwave absolute w-[88px] h-[88px] rounded-full border-2"
          style={{ borderColor: primary }}
        />
      )}

      {active && (
        <svg viewBox="0 0 96 114" fill="none" className="w-full h-full overflow-visible">
          <polygon
            points="10,2 86,2 94,10 94,104 86,112 10,112 2,104 2,10"
            fill={primary}
            fillOpacity="0.14"
          />
        </svg>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* SOLID MULTI-LAYER ARMORED RACK WINGS (TOP OPPONENT & BOTTOM PLAYER)        */
/* Mandatory 6-Layer Stack: Drop Shadow -> Dark 3D Extrusion -> Brushed Metal */
/* Plate -> Recessed Cavity/Conduit -> Corner Gussets -> Top 1px Specular     */
/* -------------------------------------------------------------------------- */

export const TournamentRackWingSvg: React.FC<{
  side: 'opponent' | 'player';
  activeSlots?: ArenaActiveSlotsMap;
  highlighted?: boolean;
  isLiteFx?: boolean;
}> = ({ side, activeSlots, highlighted = false, isLiteFx = false }) => {
  const uid = useId().replace(/:/g, '');
  const isOpp = side === 'opponent';
  const hasW = Boolean(activeSlots?.WARRIOR);
  const hasS = Boolean(activeSlots?.SENTINEL);
  const hasM = Boolean(activeSlots?.MAGE);
  const anyActive = hasW || hasS || hasM;

  const ambientPrimary = isOpp ? '#ff3b5c' : '#00e5a0';
  const ambientSecondary = isOpp ? '#ff6b4a' : '#f5c451';

  // Thick solid Duel Disk curved/faceted armor wing silhouette (44-62px vertical plate depth)
  const wingOuterPath = isOpp
    ? 'M 2,26 L 26,8 H 124 L 146,0 H 230 L 252,8 H 350 L 374,26 V 126 L 350,144 H 254 L 232,128 H 144 L 122,144 H 26 L 2,126 Z'
    : 'M 2,24 L 26,6 H 122 L 144,22 H 232 L 254,6 H 350 L 374,24 V 124 L 350,142 H 252 L 230,150 H 146 L 124,142 H 26 L 2,124 Z';

  // Inner machined deck bevel plate
  const wingBevelPath = isOpp
    ? 'M 8,30 L 30,14 H 128 L 149,5 H 227 L 248,14 H 346 L 368,30 V 121 L 346,138 H 258 L 236,122 H 140 L 118,138 H 30 L 8,121 Z'
    : 'M 8,28 L 30,12 H 118 L 140,28 H 236 L 258,12 H 346 L 368,28 V 119 L 346,136 H 248 L 227,145 H 149 L 128,136 H 30 L 8,119 Z';

  // Thick solid raised central spine plate behind MAGE bay
  const centerSpinePlate = isOpp
    ? 'M 134,12 L 150,4 H 226 L 242,12 L 246,122 L 228,132 H 148 L 130,122 Z'
    : 'M 130,28 L 148,18 H 228 L 246,28 L 242,138 L 226,146 H 150 L 134,138 Z';

  // Solid side shoulder armor blocks behind FRONT-L and FRONT-R bays
  const leftShoulderBlock = isOpp
    ? 'M 4,32 L 26,14 H 108 L 122,38 L 112,138 H 28 L 4,120 Z'
    : 'M 4,28 L 28,10 H 112 L 122,110 L 108,134 H 26 L 4,116 Z';

  const rightShoulderBlock = isOpp
    ? 'M 372,32 L 350,14 H 268 L 254,38 L 264,138 H 348 L 372,120 Z'
    : 'M 372,28 L 348,10 H 264 L 254,110 L 268,134 H 350 L 372,116 Z';

  // Solid 18px-wide diagonal armor struts bridging shoulders to central spine
  const leftStrutPoly = isOpp ? '90,56 144,24 144,44 90,76' : '90,72 144,104 144,124 90,92';
  const rightStrutPoly = isOpp ? '286,56 232,24 232,44 286,76' : '286,72 232,104 232,124 286,92';

  // Solid 14px-wide recessed energy conduit path (rendered via filled polygons, zero thin lines)
  const conduitTrenchPath = isOpp
    ? 'M 86,86 H 124 L 146,112 H 230 L 252,86 H 290 V 100 H 258 L 236,126 H 140 L 118,100 H 86 Z'
    : 'M 86,48 H 118 L 140,22 H 236 L 258,48 H 290 V 62 H 252 L 230,36 H 146 L 124,62 H 86 Z';

  const conduitCorePath = isOpp
    ? 'M 88,90 H 122 L 144,116 H 232 L 254,90 H 288 V 96 H 256 L 234,122 H 142 L 120,96 H 88 Z'
    : 'M 88,52 H 120 L 142,26 H 234 L 256,52 H 288 V 58 H 254 L 232,32 H 144 L 122,58 H 88 Z';

  const bays = isOpp
    ? [
        { role: 'MAGE' as const, x: 147, y: 2, w: 82, h: 104 },
        { role: 'WARRIOR' as const, x: 6, y: 31, w: 82, h: 104 },
        { role: 'SENTINEL' as const, x: 288, y: 31, w: 82, h: 104 },
      ]
    : [
        { role: 'WARRIOR' as const, x: 6, y: 12, w: 82, h: 104 },
        { role: 'SENTINEL' as const, x: 288, y: 12, w: 82, h: 104 },
        { role: 'MAGE' as const, x: 147, y: 41, w: 82, h: 104 },
      ];

  return (
    <svg
      viewBox="0 0 376 150"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-visible select-none"
    >
      <defs>
        <linearGradient id={`chassis-${uid}`} x1="0" y1="0" x2="376" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2c3545" />
          <stop offset="48%" stopColor="#1b212c" />
          <stop offset="100%" stopColor="#0b0e14" />
        </linearGradient>

        <linearGradient id={`bevelPlate-${uid}`} x1="0" y1={isOpp ? '150' : '0'} x2="0" y2={isOpp ? '0' : '150'} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#273040" />
          <stop offset="55%" stopColor="#161b24" />
          <stop offset="100%" stopColor="#090c12" />
        </linearGradient>

        <linearGradient id={`shoulderMetal-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2c3545" />
          <stop offset="50%" stopColor="#1a202c" />
          <stop offset="100%" stopColor="#0c1017" />
        </linearGradient>

        <linearGradient id={`conduit-${uid}`} x1="86" y1="0" x2="290" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff3b5c" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#00e5a0" />
        </linearGradient>

        <pattern id={`hextex-${uid}`} width="12" height="10.4" patternUnits="userSpaceOnUse">
          <polygon
            points="6,0.6 11.2,3.6 11.2,7.8 6,9.8 0.8,7.8 0.8,3.6"
            fill="#c5d0e0"
            fillOpacity="0.03"
          />
        </pattern>

        <pattern id={`brush-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
          <rect x="0" y="0" width="1.2" height="6" fill="#c5d0e0" fillOpacity="0.045" />
        </pattern>

        <clipPath id={`wingclip-${uid}`}>
          <path d={wingOuterPath} />
        </clipPath>

        {!isLiteFx && (
          <>
            <filter id={`drop-${uid}`} x="-8%" y="-12%" width="116%" height="132%">
              <feDropShadow dx="0" dy="6" stdDeviation="4.5" floodColor="#000000" floodOpacity="0.9" />
            </filter>
            <filter id={`spec-${uid}`} x="-5%" y="-5%" width="110%" height="110%">
              <feSpecularLighting
                result="specOut"
                specularExponent="20"
                specularConstant="0.4"
                lightingColor="#c5d0e0"
              >
                <feDistantLight azimuth="225" elevation="44" />
              </feSpecularLighting>
              <feComposite in="specOut" in2="SourceAlpha" operator="in" />
            </filter>
          </>
        )}
      </defs>

      {/* LAYER 1: Solid Filled Drop-Shadow Silhouette */}
      <path
        d={wingOuterPath}
        transform="translate(0, 14)"
        fill="#000000"
        fillOpacity="0.82"
        filter={!isLiteFx ? `url(#drop-${uid})` : undefined}
      />

      {/* LAYER 2: Solid Filled Dark Underside Extrusion (12px downward 3D plate thickness) */}
      <path d={wingOuterPath} transform="translate(0, 10)" fill="#040508" />
      <path d={wingOuterPath} transform="translate(0, 5)" fill="#0a0d13" />

      {/* LAYER 3: Solid Filled Brushed-Metal Chassis Plate + Carbon/Hex Texture */}
      <path d={wingOuterPath} fill={`url(#chassis-${uid})`} />

      <g clipPath={`url(#wingclip-${uid})`}>
        <rect x="0" y="0" width="376" height="150" fill={`url(#hextex-${uid})`} />
        <rect x="0" y="0" width="376" height="150" fill={`url(#brush-${uid})`} />
        {!isLiteFx && (
          <path d={wingOuterPath} fill="#7e8da3" opacity="0.14" filter={`url(#spec-${uid})`} />
        )}

        {/* Solid Inner Deck Armor Plate */}
        <path d={wingBevelPath} fill="#05070a" transform="translate(0, 2.5)" />
        <path d={wingBevelPath} fill={`url(#bevelPlate-${uid})`} />

        {/* Solid Side Shoulder Armor Blocks & Raised Center Spine (with 3D Extrusion) */}
        <path d={leftShoulderBlock} transform="translate(0, 4)" fill="#040508" />
        <path d={leftShoulderBlock} fill={`url(#shoulderMetal-${uid})`} />
        <path d={rightShoulderBlock} transform="translate(0, 4)" fill="#040508" />
        <path d={rightShoulderBlock} fill={`url(#shoulderMetal-${uid})`} />
        <path d={centerSpinePlate} transform="translate(0, 4)" fill="#040508" />
        <path d={centerSpinePlate} fill="#1b212c" />

        {/* Solid Filled 18px-Wide Diagonal Structural Strut Plates + Bolted Joint Gussets */}
        <polygon points={leftStrutPoly} transform="translate(0, 3)" fill="#040508" />
        <polygon points={leftStrutPoly} fill="#2c3545" />
        <polygon points={rightStrutPoly} transform="translate(0, 3)" fill="#040508" />
        <polygon points={rightStrutPoly} fill="#2c3545" />

        {/* Chamfered Joint Brackets & Solid Hexagonal Bolt Plates at Strut-Wing & Strut-Spine Joints */}
        <ChamferedBoltedBracket x={86} y={isOpp ? 54 : 72} w={16} h={20} accent={ambientPrimary} />
        <ChamferedBoltedBracket x={132} y={isOpp ? 24 : 104} w={16} h={20} accent="#f5c451" />
        <ChamferedBoltedBracket x={274} y={isOpp ? 54 : 72} w={16} h={20} accent={ambientSecondary} />
        <ChamferedBoltedBracket x={228} y={isOpp ? 24 : 104} w={16} h={20} accent="#f5c451" />

        {/* Solid Machined Cooling Louvre Blocks */}
        {[0, 1, 2].map((i) => {
          const lx = 98 + i * 10;
          const rx = 278 - i * 10;
          const vy = isOpp ? 98 : 40;
          return (
            <g key={i}>
              <rect x={lx} y={vy} width="7" height="14" rx="1.5" fill="#05070a" />
              <rect x={lx + 1.5} y={vy + 2} width="4" height="10" rx="0.8" fill={isOpp ? '#ff3b5c' : '#f5c451'} fillOpacity={hasW ? 0.88 : 0.35} />
              <rect x={rx - 7} y={vy} width="7" height="14" rx="1.5" fill="#05070a" />
              <rect x={rx - 5.5} y={vy + 2} width="4" height="10" rx="0.8" fill={isOpp ? '#ff6b4a' : '#00e5a0'} fillOpacity={hasS ? 0.88 : 0.35} />
            </g>
          );
        })}

        {/* LAYER 4: Solid Filled 14px Conduit Trench & Glowing Plasma Bus */}
        <path d={conduitTrenchPath} fill="#05070a" />
        <path
          d={conduitCorePath}
          fill={isOpp ? '#ff3b5c' : `url(#conduit-${uid})`}
          fillOpacity={anyActive ? '0.88' : '0.45'}
        />

        {/* Center Mage Conduit Plate (20px wide housing + 8px glowing violet bar) */}
        <rect x="178" y={isOpp ? '104' : '0'} width="20" height="46" fill="#05070a" />
        <rect x="184" y={isOpp ? '104' : '0'} width="8" height="46" fill="#a855f7" fillOpacity={hasM ? '0.92' : '0.42'} />

        {/* Solid Milled Bay Housings inside Rack Body */}
        {bays.map((bay) => (
          <g key={bay.role}>
            {/* Thick outer bay housing bezel (#1b212c) */}
            <rect x={bay.x - 4} y={bay.y - 3} width={bay.w + 8} height={bay.h + 7} rx="8" fill="#1b212c" />
            {/* Beveled inner lip (#2c3545) */}
            <rect x={bay.x - 1.5} y={bay.y - 1} width={bay.w + 3} height={bay.h + 3} rx="6.5" fill="#2c3545" />
            {/* Deep milled bay cavity (#05070a) */}
            <rect x={bay.x + 1} y={bay.y + 1.5} width={bay.w - 2} height={bay.h - 2} rx="5" fill="#05070a" />
          </g>
        ))}
      </g>

      {/* LAYER 5: Solid Bolted Corner Gussets + Hexagonal Screw Heads */}
      <polygon
        points={isOpp ? '2,26 26,8 54,8 46,20 18,36 2,48' : '2,24 26,6 54,6 46,18 18,34 2,46'}
        fill="#2c3545"
      />
      <polygon
        points={isOpp ? '374,26 350,8 322,8 330,20 358,36 374,48' : '374,24 350,6 322,6 330,18 358,34 374,46'}
        fill="#2c3545"
      />
      <HexBolt cx={22} cy={isOpp ? 22 : 18} accent={ambientSecondary} />
      <HexBolt cx={354} cy={isOpp ? 22 : 18} accent={ambientSecondary} />
      <HexBolt cx={128} cy={isOpp ? 132 : 18} accent="#f5c451" />
      <HexBolt cx={248} cy={isOpp ? 132 : 18} accent="#f5c451" />
      <HexBolt cx={22} cy={isOpp ? 128 : 124} accent={ambientPrimary} />
      <HexBolt cx={354} cy={isOpp ? 128 : 124} accent={ambientPrimary} />

      {/* LAYER 6: Crisp 1px Specular Highlight Strictly Along Top Plate Edge */}
      <path
        d={isOpp ? 'M 26,8.5 H 124 L 146,0.5 H 230 L 252,8.5 H 350' : 'M 26,6.5 H 122 L 144,22.5 H 232 L 254,6.5 H 350'}
        fill="none"
        stroke={highlighted ? '#f5c451' : '#c5d0e0'}
        strokeOpacity={highlighted ? '0.88' : '0.62'}
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * Overlapping Solid Metallic Rack Retention Lips rendered above card bay edges (`z-20`).
 */
export const RackBayLipsOverlaySvg: React.FC<{
  side: 'opponent' | 'player';
}> = ({ side }) => {
  const isOpp = side === 'opponent';
  const bays = isOpp
    ? [
        { role: 'MAGE' as const, x: 147, y: 2, w: 82, h: 104 },
        { role: 'WARRIOR' as const, x: 6, y: 31, w: 82, h: 104 },
        { role: 'SENTINEL' as const, x: 288, y: 31, w: 82, h: 104 },
      ]
    : [
        { role: 'WARRIOR' as const, x: 6, y: 12, w: 82, h: 104 },
        { role: 'SENTINEL' as const, x: 288, y: 12, w: 82, h: 104 },
        { role: 'MAGE' as const, x: 147, y: 41, w: 82, h: 104 },
      ];

  return (
    <svg
      viewBox="0 0 376 150"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-visible z-20"
    >
      {bays.map((bay) => {
        const col = ROLE_HARDWARE_COLORS[bay.role].primary;
        return (
          <g key={bay.role}>
            {/* Solid Dark Extrusion under Retention Brackets */}
            <path
              d={`M ${bay.x - 3},${bay.y + 18} V ${bay.y + 3} L ${bay.x + 14},${bay.y - 2} H ${bay.x + 20} L ${bay.x + 6},${bay.y + 6} V ${bay.y + 18} Z`}
              transform="translate(0, 2)"
              fill="#040508"
            />
            <path
              d={`M ${bay.x + bay.w + 3},${bay.y + 18} V ${bay.y + 3} L ${bay.x + bay.w - 14},${bay.y - 2} H ${bay.x + bay.w - 20} L ${bay.x + bay.w - 6},${bay.y + 6} V ${bay.y + 18} Z`}
              transform="translate(0, 2)"
              fill="#040508"
            />
            {/* Solid Brushed-Steel Retention Lips */}
            <path
              d={`M ${bay.x - 3},${bay.y + 18} V ${bay.y + 3} L ${bay.x + 14},${bay.y - 2} H ${bay.x + 20} L ${bay.x + 6},${bay.y + 6} V ${bay.y + 18} Z`}
              fill="#2c3545"
            />
            <path
              d={`M ${bay.x + bay.w + 3},${bay.y + 18} V ${bay.y + 3} L ${bay.x + bay.w - 14},${bay.y - 2} H ${bay.x + bay.w - 20} L ${bay.x + bay.w - 6},${bay.y + 6} V ${bay.y + 18} Z`}
              fill="#2c3545"
            />
            {/* Solid Top Bay Accent Bar */}
            <rect x={bay.x + 18} y={bay.y - 2.5} width={bay.w - 36} height="3" rx="1" fill={col} fillOpacity="0.88" />
          </g>
        );
      })}
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/* DEEP MILLED CARD BAYS & SOLID NAMEPLATE BARS (FRONT-L / MAGE / FRONT-R)    */
/* -------------------------------------------------------------------------- */

export const TacticalRoleBadgeSvg: React.FC<{
  role: RoleSlot;
  muted?: boolean;
}> = ({ role, muted = false }) => {
  const uid = useId().replace(/:/g, '');
  const meta = ROLE_HARDWARE_COLORS[role];

  return (
    <div
      className={`relative z-25 -mt-1 w-[76px] h-[19px] flex items-center justify-center select-none transition-opacity ${
        muted ? 'opacity-50' : ''
      }`}
    >
      <svg viewBox="0 0 76 19" fill="none" aria-hidden="true" className="absolute inset-0 w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`plate-${uid}`} x1="0" y1="0" x2="0" y2="19" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2c3545" />
            <stop offset="52%" stopColor="#1b212c" />
            <stop offset="100%" stopColor="#0b0e14" />
          </linearGradient>
        </defs>
        {/* Solid drop shadow & 3D extrusion */}
        <polygon points="5,3 71,3 76,8 76,15 71,19 5,19 0,15 0,8" fill="#040508" />
        {/* Solid machined gunmetal outer nameplate housing */}
        <polygon points="5,1 71,1 75,5 75,13 71,17 5,17 1,13 1,5" fill={`url(#plate-${uid})`} />
        {/* Solid recessed role color bar */}
        <polygon points="8,3.5 68,3.5 71,6.5 71,11.5 68,14.5 8,14.5 5,11.5 5,6.5" fill={meta.dark} />
        <polygon points="10,4.5 66,4.5 68.5,7 68.5,11 66,13.5 10,13.5 7.5,11 7.5,7" fill={meta.primary} fillOpacity="0.28" />
        {/* Solid top 1px specular highlight */}
        <rect x="9" y="1" width="58" height="1" fill="#c5d0e0" fillOpacity="0.55" />
        {/* Micro bolts */}
        <circle cx="4" cy="9" r="1.2" fill={meta.primary} />
        <circle cx="72" cy="9" r="1.2" fill={meta.primary} />
      </svg>
      <span
        className="relative z-10 text-[7.5px] font-black tracking-[0.11em] uppercase leading-none whitespace-nowrap"
        style={{ color: '#f8fafc' }}
      >
        {meta.label}
      </span>
    </div>
  );
};

export const TacticalCardClampOverlaySvg: React.FC<{
  role: RoleSlot;
  highlighted?: boolean;
}> = ({ role, highlighted = false }) => {
  const accent = highlighted ? '#f5c451' : ROLE_HARDWARE_COLORS[role].primary;
  return (
    <svg
      viewBox="0 0 78 96"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-[1px] w-[calc(100%+2px)] h-[calc(100%+2px)] z-20 overflow-visible"
    >
      {/* Solid dark extrusion beneath corner clamps */}
      <path d="M 0,16 V 1 H 16 L 12,7 H 6 V 13 Z" transform="translate(0, 1.5)" fill="#040508" />
      <path d="M 78,16 V 1 H 62 L 66,7 H 72 V 13 Z" transform="translate(0, 1.5)" fill="#040508" />
      <path d="M 0,80 V 95 H 16 L 12,89 H 6 V 83 Z" transform="translate(0, 1.5)" fill="#040508" />
      <path d="M 78,80 V 95 H 62 L 66,89 H 72 V 83 Z" transform="translate(0, 1.5)" fill="#040508" />

      {/* 4 Solid Metallic Corner Clamps overlapping card corners */}
      <path d="M 0,16 V 1 H 16 L 12,7 H 6 V 13 Z" fill="#2c3545" />
      <path d="M 78,16 V 1 H 62 L 66,7 H 72 V 13 Z" fill="#2c3545" />
      <path d="M 0,80 V 95 H 16 L 12,89 H 6 V 83 Z" fill="#2c3545" />
      <path d="M 78,80 V 95 H 62 L 66,89 H 72 V 83 Z" fill="#2c3545" />

      {/* Colored corner accent bars & gold pin rivets */}
      <rect x="2" y="1.5" width="12" height="1.5" fill={accent} />
      <rect x="64" y="1.5" width="12" height="1.5" fill={accent} />
      <circle cx="3.8" cy="3.8" r="1.1" fill="#f5c451" />
      <circle cx="74.2" cy="3.8" r="1.1" fill="#f5c451" />
      <circle cx="3.8" cy="92.2" r="1.1" fill="#f5c451" />
      <circle cx="74.2" cy="92.2" r="1.1" fill="#f5c451" />
    </svg>
  );
};

export const TacticalEmptySlotSvg: React.FC<{
  role: RoleSlot;
  highlighted?: boolean;
  isPerfect?: boolean;
  invalid?: boolean;
  torn?: boolean;
  isLiteFx?: boolean;
}> = ({ role, highlighted = false, isPerfect = false, invalid = false, torn = false, isLiteFx = false }) => {
  const uid = useId().replace(/:/g, '');
  const meta = ROLE_HARDWARE_COLORS[role];
  const rimAccent = invalid ? '#fb7185' : highlighted && isPerfect ? '#f5c451' : meta.primary;
  const secondaryAccent = invalid ? '#fda4af' : highlighted && isPerfect ? '#fff3c4' : meta.secondary;

  return (
    <svg
      viewBox="0 0 80 98"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
    >
      <defs>
        <linearGradient id={`slfr-${uid}`} x1="0" y1="0" x2="80" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2c3545" />
          <stop offset="48%" stopColor="#1b212c" />
          <stop offset="100%" stopColor="#0b0e14" />
        </linearGradient>
        <radialGradient id={`slglow-${uid}`} cx="50%" cy="48%" r="55%">
          <stop offset="0%" stopColor={rimAccent} stopOpacity={highlighted ? '0.36' : '0.16'} />
          <stop offset="68%" stopColor={meta.dark} stopOpacity="0.1" />
          <stop offset="100%" stopColor="#05070a" stopOpacity="0" />
        </radialGradient>
        {!isLiteFx && (
          <filter id={`sldrop-${uid}`} x="-10%" y="-10%" width="120%" height="124%">
            <feDropShadow dx="0" dy="4" stdDeviation="2.6" floodColor="#000000" floodOpacity="0.9" />
          </filter>
        )}
      </defs>

      {/* LAYER 1: Solid Drop Shadow Silhouette */}
      <path
        d="M 8,3 H 72 L 79,10 V 91 L 72,98 H 8 L 1,91 V 10 Z"
        fill="#000000"
        fillOpacity="0.9"
        filter={!isLiteFx ? `url(#sldrop-${uid})` : undefined}
      />

      {/* LAYER 2: Solid Dark Underside Extrusion (5px 3D depth) */}
      <path d="M 8,1 H 72 L 79,8 V 89 L 72,96 H 8 L 1,89 V 8 Z" transform="translate(0, 4)" fill="#040508" />

      {/* LAYER 3: Thick Outer Housing Bezel (#1b212c) & Beveled Inner Lip (#2c3545) */}
      <path d="M 8,1 H 72 L 79,8 V 89 L 72,96 H 8 L 1,89 V 8 Z" fill="#1b212c" />
      <path d="M 9.5,2.5 H 70.5 L 77,9 V 87.5 L 70.5,94 H 9.5 L 3,87.5 V 9 Z" fill={highlighted ? rimAccent : '#2c3545'} fillOpacity={highlighted ? '0.85' : '1'} />
      <path d="M 11,4.5 H 69 L 75,10.5 V 85.5 L 69,91.5 H 11 L 5,85.5 V 10.5 Z" fill={`url(#slfr-${uid})`} />

      {/* LAYER 4: Deep Dark Milled Cavity (#05070a) + Recessed Stepped Floor */}
      <rect x="7" y="6.5" width="66" height="83" rx="4.5" fill="#05070a" />
      <rect x="9" y="9" width="62" height="78" rx="3.5" fill="#090c12" />
      <rect x="9" y="9" width="62" height="78" rx="3.5" fill={`url(#slglow-${uid})`} />

      {/* Embossed Metal Slot Crest Watermarks (Crossed Blade / Arcane Orb / Chevron Shield) */}
      <g className={!isLiteFx && !invalid ? 'animate-slot-reticle-pulse' : undefined}>
        {/* Outer Embossed Diamond Base Plate */}
        <polygon points="40,18 60,44 40,70 20,44" transform="translate(0, 2)" fill="#040508" />
        <polygon points="40,18 60,44 40,70 20,44" fill="#171d28" />
        <polygon points="40,21 56.5,44 40,67 23.5,44" fill="#070a10" />
        <polygon points="40,22 53,44 40,44 27,44" fill="#c5d0e0" fillOpacity="0.06" />

        {role === 'WARRIOR' ? (
          /* Embossed Crossed Blades Crest */
          <g>
            {/* Dark recessed inner shadow */}
            <polygon points="26,56 29,59 54,31 55,27 50,28" transform="translate(0, 2)" fill="#040508" />
            <polygon points="54,56 51,59 26,31 25,27 30,28" transform="translate(0, 2)" fill="#040508" />
            {/* Blade 1 */}
            <polygon points="26,56 29,59 54,31 55,27 50,28" fill="#2c3545" />
            <polygon points="27.5,57.5 29,59 54,31 55,27 52.5,29" fill="#94a3b8" />
            <polygon points="24,52 31,58 29,60 22,54" fill={rimAccent} />
            {/* Blade 2 */}
            <polygon points="54,56 51,59 26,31 25,27 30,28" fill="#1f2735" />
            <polygon points="54,56 52.5,57.5 27.5,29 25,27 30,28" fill={secondaryAccent} fillOpacity="0.88" />
            <polygon points="56,52 49,58 51,60 58,54" fill="#f5c451" />
            {/* Central Boss & Top Highlight */}
            <polygon points="40,38 45,44 40,50 35,44" fill="#040508" />
            <polygon points="40,39.5 43.5,44 40,48.5 36.5,44" fill={rimAccent} fillOpacity="0.92" />
            <polygon points="40,39.5 43.5,44 40,44 36.5,44" fill="#fff3c4" fillOpacity="0.45" />
          </g>
        ) : role === 'MAGE' ? (
          /* Embossed Arcane Orb Crest */
          <g>
            {/* Extruded Octagonal Cradle */}
            <polygon points={octagonPoints(40, 45.8, 16)} fill="#040508" />
            <polygon points={octagonPoints(40, 44, 16)} fill="#2c3545" />
            <polygon points={octagonPoints(40, 44, 13)} fill="#05070a" />
            {/* Embossed Orbital Gimbal Fins */}
            <polygon points="21,44 26,40 26,48" fill={rimAccent} />
            <polygon points="59,44 54,40 54,48" fill={rimAccent} />
            <polygon points="40,25 44,30 36,30" fill="#00e5a0" />
            <polygon points="40,63 44,58 36,58" fill="#00e5a0" />
            {/* Faceted Arcane Orb Core */}
            <circle cx="40" cy="44" r="9.5" fill="#1e0b38" />
            <polygon points="40,34.5 48,40 48,48 40,53.5 32,48 32,40" fill={rimAccent} fillOpacity="0.72" />
            <polygon points="40,34.5 48,40 40,44 32,40" fill="#e9d5ff" fillOpacity="0.65" />
            <polygon points="40,40.5 43.5,44 40,47.5 36.5,44" fill="#ffffff" fillOpacity="0.92" />
          </g>
        ) : (
          /* Embossed Chevron Shield Crest */
          <g>
            {/* Extruded Heater Shield Base */}
            <path d="M 40,26 L 54,31 V 46 C 54,54 47,60 40,63 C 33,60 26,54 26,46 V 31 Z" transform="translate(0, 2)" fill="#040508" />
            <path d="M 40,26 L 54,31 V 46 C 54,54 47,60 40,63 C 33,60 26,54 26,46 V 31 Z" fill="#2c3545" />
            <path d="M 40,28.5 L 51.5,32.5 V 45.5 C 51.5,52 46,57 40,59.8 C 34,57 28.5,52 28.5,45.5 V 32.5 Z" fill="#05070a" />
            {/* Top Bevel Highlight Bar */}
            <polygon points="40,26 54,31 51,32.4 40,28.4 29,32.4 26,31" fill="#c5d0e0" fillOpacity="0.65" />
            {/* Embossed Dual Chevron Plates */}
            <polygon points="40,34 49,38.5 49,43 40,38.5 31,43 31,38.5" fill={rimAccent} fillOpacity="0.88" />
            <polygon points="40,43 48,47 48,51 40,47 32,51 32,47" fill={secondaryAccent} fillOpacity="0.72" />
            <polygon points="40,51 44,53.5 40,56.5 36,53.5" fill="#f5c451" />
          </g>
        )}
      </g>

      {torn && (
        <polygon
          points="26,20 34,28 29,37 38,46 31,56 36,64 28,60 22,49 27,38 20,28"
          fill="#ff3b5c"
          fillOpacity="0.24"
        />
      )}

      {/* LAYER 5: 4 Solid Metallic Corner Clamps */}
      <path d="M 1,16 V 1 H 16 L 12,7 H 6 V 13 Z" fill="#2c3545" />
      <path d="M 79,16 V 1 H 64 L 68,7 H 74 V 13 Z" fill="#2c3545" />
      <path d="M 1,82 V 97 H 16 L 12,91 H 6 V 85 Z" fill="#2c3545" />
      <path d="M 79,82 V 97 H 64 L 68,91 H 74 V 85 Z" fill="#2c3545" />

      <rect x="2" y="1.5" width="12" height="1.5" fill={rimAccent} />
      <rect x="66" y="1.5" width="12" height="1.5" fill={rimAccent} />
      <circle cx="4" cy="4" r="1.1" fill="#f5c451" />
      <circle cx="76" cy="4" r="1.1" fill="#f5c451" />
      <circle cx="4" cy="94" r="1.1" fill="#f5c451" />
      <circle cx="76" cy="94" r="1.1" fill="#f5c451" />

      {/* LAYER 6: Crisp 1px Specular Highlight Strictly on Top Edge */}
      <rect x="14" y="1" width="52" height="1" fill="#c5d0e0" fillOpacity="0.58" />
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/* FULL-STAGE ARENA CHASSIS: SOLID 28PX VERTICAL BRIDGE & HYDRAULIC RAILS     */
/* ZERO CROSSHAIR LINES, ZERO FLOATING WIRES, ZERO 1PX STROKE-ONLY PATHS      */
/* -------------------------------------------------------------------------- */

export const ArenaBoard25D: React.FC<ArenaBoardProps> = ({
  escalationActive,
  playerAwakened,
  opponentAwakened,
  shattering,
  activePlayerSlots,
  activeOppSlots,
  prioritySide = 'PLAYER',
  isLiteFx = false,
  contentClassName = 'px-2',
  children,
}) => {
  const uid = useId().replace(/:/g, '');
  const oppW = Boolean(activeOppSlots?.WARRIOR);
  const oppS = Boolean(activeOppSlots?.SENTINEL);
  const oppM = Boolean(activeOppSlots?.MAGE);
  const plW = Boolean(activePlayerSlots?.WARRIOR);
  const plS = Boolean(activePlayerSlots?.SENTINEL);
  const plM = Boolean(activePlayerSlots?.MAGE);
  const anyPlActive = plW || plS || plM;
  const anyOppActive = oppW || oppS || oppM;

  return (
    <div
      data-testid="arena-playmat"
      className={`rpg-contain relative w-full h-full flex flex-col items-center justify-between overflow-hidden bg-[#05070b] ${
        shattering ? 'animate-arena-shatter' : ''
      }`}
    >
      {/* Solid Machined Metal Vertical Spine Bridge, Armored Side Hydraulic Rails & Reactor Mount */}
      <svg
        viewBox="0 0 390 844"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`coreAura-${uid}`} cx="50%" cy="42.5%" r="54%">
            <stop offset="0%" stopColor={prioritySide === 'OPPONENT' ? '#ff3b5c' : '#00e5a0'} stopOpacity="0.24" />
            <stop offset="34%" stopColor="#f5c451" stopOpacity="0.1" />
            <stop offset="70%" stopColor="#1a202c" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#05070b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`oppAura-${uid}`} cx="50%" cy="18%" r="52%">
            <stop offset="0%" stopColor="#ff3b5c" stopOpacity={opponentAwakened || escalationActive ? 0.28 : 0.18} />
            <stop offset="48%" stopColor="#ff6b4a" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#05070b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`plAura-${uid}`} cx="50%" cy="68%" r="52%">
            <stop offset="0%" stopColor="#00e5a0" stopOpacity={playerAwakened ? 0.28 : 0.18} />
            <stop offset="48%" stopColor="#f5c451" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#05070b" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`bridgeMetal-${uid}`} x1="178" y1="0" x2="212" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0b0e14" />
            <stop offset="22%" stopColor="#2c3545" />
            <stop offset="50%" stopColor="#1b212c" />
            <stop offset="78%" stopColor="#2c3545" />
            <stop offset="100%" stopColor="#0b0e14" />
          </linearGradient>

          <linearGradient id={`sideRailMetal-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2c3545" />
            <stop offset="50%" stopColor="#1b212c" />
            <stop offset="100%" stopColor="#0b0e14" />
          </linearGradient>

          <linearGradient id={`vertConduit-${uid}`} x1="0" y1="160" x2="0" y2="560" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff3b5c" />
            <stop offset="32%" stopColor="#a855f7" />
            <stop offset="50%" stopColor="#f5c451" />
            <stop offset="68%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#00e5a0" />
          </linearGradient>

          <pattern id={`bgHex-${uid}`} width="24" height="20.78" patternUnits="userSpaceOnUse">
            <polygon
              points="12,1 22.8,7.2 22.8,16.8 12,19.8 1.2,16.8 1.2,7.2"
              fill="#111622"
              fillOpacity="0.28"
            />
          </pattern>

          {!isLiteFx && (
            <filter id={`conduitGlow-${uid}`} x="-20%" y="-10%" width="140%" height="120%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          )}
        </defs>

        {/* Layer 1 & 2: Deep Obsidian Deck Base, Micro-Hex Carbon Pattern & Ambient Glows */}
        <rect x="0" y="0" width="390" height="844" fill="#05070b" />
        <rect x="0" y="0" width="390" height="844" fill={`url(#bgHex-${uid})`} />
        <rect x="0" y="0" width="390" height="844" fill={`url(#coreAura-${uid})`} />
        <ellipse cx="195" cy="176" rx="225" ry="155" fill={`url(#oppAura-${uid})`} />
        <ellipse cx="195" cy="596" rx="225" ry="170" fill={`url(#plAura-${uid})`} />

        {/* SOLID 18PX WIDE SIDE HYDRAULIC ARMOR BRACKETS + BOLTED JOINT GUSSETS */}
        <g>
          {/* Left Upper Hydraulic Bracket (Opp Wing -> Central Mount) */}
          <polygon points="44,224 62,224 148,320 132,334 44,244" transform="translate(0, 5)" fill="#040508" />
          <polygon points="44,224 62,224 148,320 132,334 44,244" fill={`url(#sideRailMetal-${uid})`} />
          <polygon points="50,231 58,231 138,320 131,326 50,239" fill="#05070a" />
          <polygon points="52,233 56,233 135,320 132,323 52,236" fill="#ff3b5c" fillOpacity={oppW ? '0.85' : '0.32'} />

          {/* Right Upper Hydraulic Bracket */}
          <polygon points="346,224 328,224 242,320 258,334 346,244" transform="translate(0, 5)" fill="#040508" />
          <polygon points="346,224 328,224 242,320 258,334 346,244" fill={`url(#sideRailMetal-${uid})`} />
          <polygon points="340,231 332,231 252,320 259,326 340,239" fill="#05070a" />
          <polygon points="338,233 334,233 255,320 258,323 338,236" fill="#ff6b4a" fillOpacity={oppS ? '0.85' : '0.32'} />

          {/* Left Lower Hydraulic Bracket (Player Wing -> Central Mount) */}
          <polygon points="44,492 62,492 148,396 132,382 44,472" transform="translate(0, 5)" fill="#040508" />
          <polygon points="44,492 62,492 148,396 132,382 44,472" fill={`url(#sideRailMetal-${uid})`} />
          <polygon points="50,485 58,485 138,396 131,390 50,477" fill="#05070a" />
          <polygon points="52,483 56,483 135,396 132,393 52,480" fill="#ff3b5c" fillOpacity={plW ? '0.85' : '0.32'} />

          {/* Right Lower Hydraulic Bracket */}
          <polygon points="346,492 328,492 242,396 258,382 346,472" transform="translate(0, 5)" fill="#040508" />
          <polygon points="346,492 328,492 242,396 258,382 346,472" fill={`url(#sideRailMetal-${uid})`} />
          <polygon points="340,485 332,485 252,396 259,390 340,477" fill="#05070a" />
          <polygon points="338,483 334,483 255,396 258,393 338,480" fill="#00e5a0" fillOpacity={plS ? '0.85' : '0.32'} />

          {/* Solid Chamfered Joint Brackets & Hexagonal Bolt Plates at Wing & Reactor Junctions */}
          <ChamferedBoltedBracket x={42} y={222} w={22} h={22} accent="#ff3b5c" />
          <ChamferedBoltedBracket x={326} y={222} w={22} h={22} accent="#ff6b4a" />
          <ChamferedBoltedBracket x={42} y={472} w={22} h={22} accent="#ff3b5c" />
          <ChamferedBoltedBracket x={326} y={472} w={22} h={22} accent="#00e5a0" />
          <ChamferedBoltedBracket x={128} y={316} w={20} h={20} accent="#f5c451" />
          <ChamferedBoltedBracket x={242} y={316} w={20} h={20} accent="#f5c451" />
          <ChamferedBoltedBracket x={128} y={380} w={20} h={20} accent="#f5c451" />
          <ChamferedBoltedBracket x={242} y={380} w={20} h={20} accent="#f5c451" />
        </g>

        {/* SOLID 30PX WIDE CENTRAL VERTICAL ARMORED BRIDGE / CONDUIT PLATE */}
        <g>
          {/* Layer 1 & 2: Drop shadow & underside extrusion */}
          <rect x="178" y="172" width="34" height="378" fill="#040508" />
          {/* Layer 3: Brushed-metal bridge chassis */}
          <rect x="180" y="172" width="30" height="378" fill={`url(#bridgeMetal-${uid})`} />
          {/* Layer 4: 14px wide deep milled inner conduit trough */}
          <rect x="188" y="172" width="14" height="378" fill="#05070a" />
          {/* Layer 5: Solid 6px wide glowing energy core bar inside trough */}
          <rect
            x="192"
            y="172"
            width="6"
            height="378"
            fill={`url(#vertConduit-${uid})`}
            fillOpacity={anyOppActive || anyPlActive ? '0.9' : '0.52'}
            filter={!isLiteFx ? `url(#conduitGlow-${uid})` : undefined}
          />
          {/* Segmented solid metal ribs clamping across the 30px bridge */}
          {[226, 256, 286, 430, 460, 490].map((ry) => (
            <g key={ry}>
              <rect x="175" y={ry + 2} width="40" height="9" rx="2" fill="#040508" />
              <rect x="175" y={ry} width="40" height="9" rx="2" fill="#2c3545" />
              <rect x="177" y={ry} width="36" height="1" fill="#c5d0e0" fillOpacity="0.55" />
              <circle cx="180" cy={ry + 4.5} r="1.3" fill="#f5c451" />
              <circle cx="210" cy={ry + 4.5} r="1.3" fill="#f5c451" />
            </g>
          ))}
        </g>

        {/* SOLID OCTAGONAL CENTRAL REACTOR BASE MOUNT + VERTICAL BRIDGE ANCHOR GUSSETS */}
        <g>
          <ChamferedBoltedBracket x={172} y={291} w={46} h={14} accent="#a855f7" />
          <ChamferedBoltedBracket x={172} y={417} w={46} h={14} accent="#00e5a0" />
          <polygon
            points="162,302 228,302 266,340 266,382 228,420 162,420 124,382 124,340"
            transform="translate(0, 6)"
            fill="#040508"
          />
          <polygon
            points="162,302 228,302 266,340 266,382 228,420 162,420 124,382 124,340"
            fill="#1b212c"
          />
          <polygon
            points="166,308 224,308 258,342 258,380 224,414 166,414 132,380 132,342"
            fill="#2c3545"
          />
          <polygon
            points="170,314 220,314 252,346 252,376 220,408 170,408 138,376 138,346"
            fill="#05070a"
          />
          <HexBolt cx={142} cy={346} r={3.2} accent="#f5c451" />
          <HexBolt cx={248} cy={346} r={3.2} accent="#f5c451" />
          <HexBolt cx={142} cy={376} r={3.2} accent="#00e5a0" />
          <HexBolt cx={248} cy={376} r={3.2} accent="#00e5a0" />
        </g>
      </svg>

      <div className={`relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-between ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* CENTRAL REACTOR HOUSING: SOLID ARMORED RING + EMERALD CORE + GOLD CAP      */
/* -------------------------------------------------------------------------- */

export interface CenterClashMedallionProps {
  secondsLeft: number;
  maxSeconds: number;
  countdownActive: boolean;
  turnDirection: 'OPPONENT' | 'PLAYER' | 'CLASH' | 'IDLE';
  revealing: boolean;
  resolving: boolean;
  impactNow: boolean;
  phasePillText?: string;
  phasePillTone?: 'emerald' | 'amber' | 'cyan' | 'gold' | 'crimson';
  secondaryPillText?: string | null;
  hideTopPhasePill?: boolean;
  isLiteFx?: boolean;
  dockedFooter?: React.ReactNode;
}

const CORE_RING_RADIUS = 32;
const CORE_RING_CIRC = 2 * Math.PI * CORE_RING_RADIUS;

function octSectorWedgePath(cx: number, cy: number, rIn: number, rOut: number, startDeg: number, endDeg: number): string {
  const s = ((startDeg - 90) * Math.PI) / 180;
  const e = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + rOut * Math.cos(s);
  const y1 = cy + rOut * Math.sin(s);
  const x2 = cx + rOut * Math.cos(e);
  const y2 = cy + rOut * Math.sin(e);
  const x3 = cx + rIn * Math.cos(e);
  const y3 = cy + rIn * Math.sin(e);
  const x4 = cx + rIn * Math.cos(s);
  const y4 = cy + rIn * Math.sin(s);
  return `M ${x1.toFixed(2)},${y1.toFixed(2)} L ${x2.toFixed(2)},${y2.toFixed(2)} L ${x3.toFixed(2)},${y3.toFixed(2)} L ${x4.toFixed(2)},${y4.toFixed(2)} Z`;
}

export const CenterClashMedallion: React.FC<CenterClashMedallionProps> = React.memo(({
  secondsLeft,
  maxSeconds,
  countdownActive,
  turnDirection,
  revealing,
  resolving,
  impactNow,
  phasePillText = '',
  phasePillTone = 'emerald',
  secondaryPillText,
  hideTopPhasePill = false,
  isLiteFx = false,
  dockedFooter,
}) => {
  const uid = useId().replace(/:/g, '');
  const safeMax = Math.max(1, maxSeconds);
  const ratio = countdownActive ? Math.max(0, Math.min(1, secondsLeft / safeMax)) : 1;
  const dashOffset = CORE_RING_CIRC * (1 - ratio);

  const reactorRingStroke =
    !countdownActive
      ? '#00e5a0'
      : secondsLeft <= 6
        ? '#ff3b5c'
        : secondsLeft <= 12
          ? '#f5c451'
          : '#00e5a0';

  const toneAccents: Record<NonNullable<CenterClashMedallionProps['phasePillTone']>, string> = {
    emerald: '#00e5a0',
    amber: '#f5c451',
    cyan: '#38bdf8',
    gold: '#f5c451',
    crimson: '#ff3b5c',
  };
  const plaqueAccent = toneAccents[phasePillTone];

  // 8 solid faceted armor wedges around the octagonal housing ring
  const wedges = Array.from({ length: 8 }, (_, idx) => {
    const startDeg = idx * 45 - 19;
    const endDeg = idx * 45 + 19;
    const midRad = ((idx * 45 - 90) * Math.PI) / 180;
    return {
      idx,
      d: octSectorWedgePath(58, 58, 37.5, 53.5, startDeg, endDeg),
      bx: 58 + 45.5 * Math.cos(midRad),
      by: 58 + 45.5 * Math.sin(midRad),
    };
  });

  const outerOct = octagonPoints(58, 58, 56);
  const innerArmorOct = octagonPoints(58, 58, 52.5);
  const wellOct = octagonPoints(58, 58, 37);
  const goldRingOct = octagonPoints(58, 58, 29.5);
  const capRimOct = octagonPoints(58, 58, 25);
  const capFloorOct = octagonPoints(58, 58, 21.5);

  return (
    <div className="relative flex flex-col items-center justify-center w-full gap-1 select-none">
      {!hideTopPhasePill && phasePillText && (
        <div className="relative z-20 flex items-center justify-center max-w-[332px]">
          <div
            className="relative px-4 py-[4px] flex items-center justify-center gap-1.5"
            style={{
              clipPath: 'polygon(8px 0%, calc(100% - 8px) 0%, 100% 50%, calc(100% - 8px) 100%, 8px 100%, 0% 50%)',
              background: 'linear-gradient(180deg, #2c3545 0%, #1b212c 48%, #0b0e14 100%)',
              boxShadow: 'inset 0 1px 0 rgba(197, 208, 224, 0.52), 0 4px 0 #040508',
            }}
          >
            <span
              aria-hidden="true"
              className="w-2 h-2 rotate-45 shrink-0"
              style={{ backgroundColor: plaqueAccent }}
            />
            <span className="text-[9.5px] font-extrabold tracking-[0.04em] text-[#f8fafc] leading-none truncate tabular-nums">
              {phasePillText}
            </span>
          </div>
        </div>
      )}

      {/* Solid Octagonal Armored Core + Thick Gold Bevel Ring + Deep Recessed Well + Double-Edged Blades */}
      <div className="relative z-20 flex flex-col items-center justify-center">
        <div
          data-testid="clash-center-emblem"
          className={`relative z-20 w-[76px] h-[76px] flex items-center justify-center shrink-0 transition-transform duration-150 ${
            impactNow ? 'scale-[1.1]' : revealing || resolving ? 'scale-[1.04]' : 'scale-100'
          }`}
        >
          {impactNow && (
            <span
              aria-hidden="true"
              className="animate-summon-shockwave pointer-events-none absolute -inset-2.5 rounded-full border-2 border-[#f5c451]"
            />
          )}

          <svg viewBox="0 0 116 116" fill="none" className="relative z-10 w-full h-full overflow-visible">
            <defs>
              <radialGradient id={`coreGlow-${uid}`} cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={
                    turnDirection === 'OPPONENT'
                      ? '#ff3b5c'
                      : turnDirection === 'CLASH'
                        ? '#f5c451'
                        : '#00e5a0'
                  }
                  stopOpacity="0.34"
                />
                <stop offset="68%" stopColor="#0b0e14" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#05070b" stopOpacity="0" />
              </radialGradient>

              <linearGradient id={`armorRing-${uid}`} x1="8" y1="6" x2="108" y2="110" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#354054" />
                <stop offset="50%" stopColor="#1b212c" />
                <stop offset="100%" stopColor="#0b0e14" />
              </linearGradient>

              <linearGradient id={`goldCap-${uid}`} x1="24" y1="22" x2="92" y2="94" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fff3c4" />
                <stop offset="32%" stopColor="#f5c451" />
                <stop offset="72%" stopColor="#8a5e10" />
                <stop offset="100%" stopColor="#f5c451" />
              </linearGradient>

              <linearGradient id={`bladeSteel-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="48%" stopColor="#c5d0e0" />
                <stop offset="100%" stopColor="#64748b" />
              </linearGradient>

              {!isLiteFx && (
                <filter id={`coreDrop-${uid}`} x="-15%" y="-15%" width="130%" height="135%">
                  <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.92" />
                </filter>
              )}
            </defs>

            {/* Layer 1: Ambient Glow + Solid Octagonal Drop Shadow */}
            <circle cx="58" cy="58" r="64" fill={`url(#coreGlow-${uid})`} />
            <polygon
              points={outerOct}
              transform="translate(0, 6)"
              fill="#000000"
              fillOpacity="0.92"
              filter={!isLiteFx ? `url(#coreDrop-${uid})` : undefined}
            />

            {/* Layer 2: Solid Dark Underside Extrusion (5px 3D housing thickness) */}
            <polygon points={outerOct} transform="translate(0, 4.5)" fill="#040508" />

            {/* Layer 3: Solid Machined Octagonal Armor Chassis + 8 Bolted Armor Wedges */}
            <polygon points={outerOct} fill={`url(#armorRing-${uid})`} />
            <polygon points={innerArmorOct} fill="#05070a" />

            {wedges.map((w) => (
              <g key={w.idx}>
                <path d={w.d} transform="translate(0, 1.5)" fill="#040508" />
                <path d={w.d} fill="#263042" />
                <polygon points={hexBoltPoints(w.bx, w.by, 2.3)} fill="#0b0e14" />
                <circle cx={w.bx.toFixed(2)} cy={w.by.toFixed(2)} r="1.05" fill="#f5c451" />
              </g>
            ))}

            {/* Layer 4: Deep Recessed Well (#05070a) + Reactor Countdown Arc */}
            <polygon points={wellOct} fill="#05070a" />
            <circle cx="58" cy="58" r={CORE_RING_RADIUS} stroke="#141a24" strokeWidth="5.2" />
            <g transform="rotate(-90 58 58)">
              <circle
                cx="58"
                cy="58"
                r={CORE_RING_RADIUS}
                stroke={reactorRingStroke}
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeDasharray={CORE_RING_CIRC}
                strokeDashoffset={dashOffset}
                className={!isLiteFx ? 'animate-core-reactor-pulse' : undefined}
              />
            </g>

            {/* Layer 5: Thick Gold Bevel Ring + Deep Recessed Center Cap */}
            <polygon points={goldRingOct} transform="translate(0, 2.5)" fill="#040508" />
            <polygon points={goldRingOct} fill={`url(#goldCap-${uid})`} />
            <polygon points={capRimOct} fill="#05070a" />
            <polygon points={capFloorOct} fill="#101520" />

            {/* Solid Tapered Orbital Energy Wedge during reveal / clash (zero stroke-only path) */}
            {(revealing || resolving) && !isLiteFx && (
              <g className="animate-radar-cw" style={{ transformOrigin: '58px 58px' }}>
                <path d={octSectorWedgePath(58, 58, 35.5, 40.5, 0, 52)} fill="#f5c451" fillOpacity="0.9" />
              </g>
            )}

            {/* Double-Edged Crossed Blade Emblem (faceted steel & gold dual edges + fuller grooves) */}
            <g
              style={{ transformOrigin: '58px 58px' }}
              className={revealing || resolving ? 'animate-sword-left-clash' : ''}
            >
              {/* Shadow blade */}
              <polygon points="41,70 46,75 74,45 75,38 68,39" transform="translate(0, 1.5)" fill="#040508" />
              {/* Left & Right Double-Edge Bevels */}
              <polygon points="41,70 43.5,72.5 75,38 68,39" fill="#f8fafc" />
              <polygon points="43.5,72.5 46,75 74,45 75,38" fill="#64748b" />
              {/* Guard + Pommel */}
              <polygon points="39,65 49,75 47,77 37,67" fill="#f5c451" />
              <polygon points="37,75 41,79 44,76 40,72" fill="#94a3b8" />
            </g>
            <g
              style={{ transformOrigin: '58px 58px' }}
              className={revealing || resolving ? 'animate-sword-right-clash' : ''}
            >
              <polygon points="75,70 70,75 42,45 41,38 48,39" transform="translate(0, 1.5)" fill="#040508" />
              <polygon points="75,70 72.5,72.5 41,38 48,39" fill="#fff3c4" />
              <polygon points="72.5,72.5 70,75 42,45 41,38" fill="#b45309" />
              <polygon points="77,65 67,75 69,77 79,67" fill="#c5d0e0" />
              <polygon points="79,75 75,79 72,76 76,72" fill="#f5c451" />
            </g>

            {/* Center Gold Core Jewel / Impact Glint */}
            {impactNow ? (
              <polygon
                points="58,39 62,54 77,58 62,62 58,77 54,62 39,58 54,54"
                fill="#fffbeb"
                className="animate-clash-glint"
                style={{ transformOrigin: '58px 58px' }}
              />
            ) : (
              <>
                <polygon points="58,51 65,58 58,65 51,58" fill="#040508" />
                <polygon points="58,52.5 63.5,58 58,63.5 52.5,58" fill="#f5c451" />
                <polygon points="58,52.5 63.5,58 58,58 52.5,58" fill="#fff3c4" />
              </>
            )}

            {/* Layer 6: Crisp Top-Edge 1px Specular Highlight on Octagonal Housing */}
            <polygon points="36.5,6.5 79.5,6.5 78,7.6 38,7.6" fill="#e2e8f0" fillOpacity="0.68" />
          </svg>
        </div>

        {/* Docked Solid Machined Lower Bezel Plate (Phase Controls attached flush under Reactor) */}
        {dockedFooter && (
          <div className="relative z-15 -mt-2 w-full max-w-[372px] flex flex-col items-center">
            <div
              className="relative w-full px-2 pt-2.5 pb-1.5 flex items-center justify-center gap-1"
              style={{
                clipPath: 'polygon(10px 0%, calc(100% - 10px) 0%, 100% 10px, calc(100% - 6px) 100%, 6px 100%, 0% 10px)',
                background: 'linear-gradient(180deg, #222a38 0%, #151a24 52%, #0a0d13 100%)',
                boxShadow: 'inset 0 1px 0 rgba(197, 208, 224, 0.45), 0 4px 0 #040508',
              }}
            >
              {/* Left & Right Brass Anchor Rivets */}
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rotate-45 bg-[#f5c451]/80 shrink-0"
              />
              <div className="flex items-center justify-center gap-1 flex-wrap">
                {dockedFooter}
              </div>
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rotate-45 bg-[#f5c451]/80 shrink-0"
              />
            </div>
          </div>
        )}
      </div>

      {secondaryPillText && (
        <div
          className="relative z-20 px-3 py-[3px] text-[8.5px] font-bold text-[#f1f5f9] truncate max-w-[320px]"
          style={{
            clipPath: 'polygon(6px 0%, calc(100% - 6px) 0%, 100% 50%, calc(100% - 6px) 100%, 6px 100%, 0% 50%)',
            background: 'linear-gradient(180deg, #1b212c 0%, #0b0e14 100%)',
            boxShadow: 'inset 0 1px 0 rgba(197, 208, 224, 0.3), 0 2px 0 #040508',
          }}
        >
          {secondaryPillText}
        </div>
      )}
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* MACHINED HUD BADGES: 12-SEGMENT HP BAR, FLUX CAPACITOR & MECHANICAL KEYCAP */
/* -------------------------------------------------------------------------- */

export const SegmentedHpBarSvg: React.FC<{
  hp: number;
  maxHp: number;
  side: 'player' | 'opponent';
}> = ({ hp, maxHp, side }) => {
  const safeMax = Math.max(1, maxHp);
  const clamped = Math.max(0, Math.min(safeMax, hp));
  const filledCount = Math.round((clamped / safeMax) * 12);
  const isDanger = clamped > 0 && (clamped <= 3 || clamped / safeMax <= 0.25);
  const activeColor = isDanger
    ? '#ff3b5c'
    : side === 'opponent'
      ? '#f59e0b'
      : '#00e5a0';
  const topHighlight = isDanger
    ? '#fda4af'
    : side === 'opponent'
      ? '#fde68a'
      : '#a7f3d0';

  return (
    <svg
      viewBox="0 0 88 9"
      fill="none"
      aria-hidden="true"
      className="w-full h-[8px] overflow-visible"
    >
      {/* Milled dark trough */}
      <rect x="0" y="0" width="88" height="9" rx="1.5" fill="#05070a" />
      {Array.from({ length: 12 }, (_, idx) => {
        const segX = 2 + idx * 7.1;
        const lit = idx < filledCount;
        return (
          <g key={idx}>
            <rect
              x={segX}
              y="1.5"
              width="5.6"
              height="6"
              rx="0.8"
              fill={lit ? activeColor : '#151b26'}
            />
            {lit && (
              <rect
                x={segX}
                y="1.5"
                width="5.6"
                height="1.2"
                rx="0.5"
                fill={topHighlight}
                fillOpacity="0.85"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

export const FluxCapacitorBadgeSvg: React.FC<{
  value: number;
  label?: string;
}> = ({ value, label = 'Flux' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <div
      title={`${value} ${label}`}
      aria-label={`${value} ${label}`}
      className="inline-flex items-center gap-0.5 shrink-0 select-none"
    >
      <svg viewBox="0 0 22 22" fill="none" aria-hidden="true" className="w-[15px] h-[15px] shrink-0 overflow-visible">
        <defs>
          <linearGradient id={`fluxRim-${uid}`} x1="0" y1="0" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#354054" />
            <stop offset="55%" stopColor="#1b212c" />
            <stop offset="100%" stopColor="#0b0e14" />
          </linearGradient>
        </defs>
        <polygon points={hexBoltPoints(11, 12.4, 10)} fill="#040508" />
        <polygon points={hexBoltPoints(11, 11, 10)} fill={`url(#fluxRim-${uid})`} />
        <polygon points={hexBoltPoints(11, 11, 7.8)} fill="#05070a" />
        {/* 3-Prong Solid Flux Capacitor Core */}
        <polygon points="11,11 6.5,6.8 8,5.4 11,8.8 14,5.4 15.5,6.8" fill="#38bdf8" />
        <rect x="10" y="10.5" width="2" height="6.2" rx="0.6" fill="#f5c451" />
        <circle cx="11" cy="11" r="2.1" fill="#fff3c4" />
      </svg>
      <span className="text-[8.5px] font-black text-[#bae6fd] tabular-nums leading-none">
        {value}
      </span>
    </div>
  );
};

export const MachinedKeycapButton: React.FC<{
  label: string;
  active?: boolean;
  tone?: 'emerald' | 'amber' | 'gold' | 'crimson' | 'steel';
  disabled?: boolean;
  testId?: string;
  onClick?: () => void;
}> = ({
  label,
  active = false,
  tone = 'steel',
  disabled = false,
  testId,
  onClick,
}) => {
  const palette =
    tone === 'emerald'
      ? {
          bg: active
            ? 'linear-gradient(180deg, #10b981 0%, #059669 55%, #064e3b 100%)'
            : 'linear-gradient(180deg, #1c2928 0%, #11181a 100%)',
          led: active ? '#a7f3d0' : '#00e5a0',
          text: active ? '#04120c' : '#a7f3d0',
          glow: active ? '0 0 10px rgba(0, 229, 160, 0.48)' : 'none',
        }
      : tone === 'amber'
        ? {
            bg: active
              ? 'linear-gradient(180deg, #f5c451 0%, #d97706 58%, #78350f 100%)'
              : 'linear-gradient(180deg, #292319 0%, #16130f 100%)',
            led: active ? '#fef3c7' : '#f5c451',
            text: active ? '#140c02' : '#fde68a',
            glow: active ? '0 0 10px rgba(245, 196, 81, 0.48)' : 'none',
          }
        : tone === 'gold'
          ? {
              bg: active
                ? 'linear-gradient(180deg, #f5c451 0%, #10b981 100%)'
                : 'linear-gradient(180deg, #262e3d 0%, #141923 100%)',
              led: '#f5c451',
              text: active ? '#050709' : '#fde68a',
              glow: active ? '0 0 10px rgba(245, 196, 81, 0.45)' : 'none',
            }
          : tone === 'crimson'
            ? {
                bg: active
                  ? 'linear-gradient(180deg, #f43f5e 0%, #9f1239 100%)'
                  : 'linear-gradient(180deg, #2b1820 0%, #170d12 100%)',
                led: '#ff3b5c',
                text: '#ffe4e6',
                glow: active ? '0 0 10px rgba(255, 59, 92, 0.42)' : 'none',
              }
            : {
                bg: 'linear-gradient(180deg, #2c3545 0%, #1b212c 55%, #0f141d 100%)',
                led: '#60a5fa',
                text: '#e2e8f0',
                glow: 'none',
              };

  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className="relative px-2 py-[4px] flex items-center justify-center gap-1 text-[7.5px] font-black tracking-[0.05em] uppercase whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-[2px] transition-transform select-none"
      style={{
        clipPath: 'polygon(4px 0%, calc(100% - 4px) 0%, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0% calc(100% - 4px), 0% 4px)',
        background: palette.bg,
        color: palette.text,
        boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.42), 0 3px 0 #040508${palette.glow !== 'none' ? `, ${palette.glow}` : ''}`,
      }}
    >
      <span
        aria-hidden="true"
        className="w-1.5 h-[3px] rounded-[1px] shrink-0"
        style={{ backgroundColor: palette.led }}
      />
      <span>{label}</span>
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/* LIGHTWEIGHT PURE-2D CLASH OVERLAYS (ZERO STARBURSTS, MAX 1 RIPPLE)         */
/* -------------------------------------------------------------------------- */

export type ClashSubPhase =
  | 'MAGE_CHANNEL'
  | 'LUNGE'
  | 'IMPACT'
  | 'DRAIN_SENTINEL'
  | 'DRAIN_WARRIOR'
  | 'DRAIN_MAGE'
  | 'DRAIN_CORE'
  | 'RECOIL';

export const MageBuffChannelOverlay: React.FC<{ clash: ClashSummary }> = ({ clash }) => {
  const hasOppBuff = clash.opponentMageBuff.amount > 0;
  const hasPlayerBuff = clash.playerMageBuff.amount > 0;
  if (!hasOppBuff && !hasPlayerBuff) return null;

  const oppTarget = clash.opponentMageBuff.targetRole;
  const oppKind = clash.opponentMageBuff.buffKind;
  const playerTarget = clash.playerMageBuff.targetRole;
  const playerKind = clash.playerMageBuff.buffKind;

  const oppTargetX = oppTarget === 'WARRIOR' ? 68 : 322;
  const oppTargetY = 128;
  const playerTargetX = playerTarget === 'WARRIOR' ? 68 : 322;
  const playerTargetY = 312;

  const oppColorLight = oppKind === 'EMPOWER' ? '#FFD479' : '#6BCBEF';
  const playerColorLight = playerKind === 'EMPOWER' ? '#FFD479' : '#3DDC97';

  return (
    <div
      aria-hidden="true"
      data-testid="clash-mage-channel-fx"
      className="pointer-events-none absolute inset-0 z-25 overflow-hidden"
    >
      <div className="animate-mage-darken absolute inset-0 bg-[#141117]/40" />

      <svg
        viewBox="0 0 390 440"
        fill="none"
        preserveAspectRatio="none"
        className="relative z-10 w-full h-full"
      >
        {hasOppBuff && (
          <path
            d={`M 195 76 Q ${(195 + oppTargetX) / 2} 96 ${oppTargetX} ${oppTargetY}`}
            stroke={oppColorLight}
            strokeOpacity="0.72"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
        {hasPlayerBuff && (
          <path
            d={`M 195 364 Q ${(195 + playerTargetX) / 2} 344 ${playerTargetX} ${playerTargetY}`}
            stroke={playerColorLight}
            strokeOpacity="0.8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
      </svg>

      {hasOppBuff && (
        <div
          data-testid="opp-mage-buff-plaque"
          className="animate-buff-plaque absolute top-[18%] z-35 rounded-full px-2.5 py-[2px] bg-[#231C2A] border text-[7.5px] font-black tracking-wider text-[#FFF6E9] uppercase whitespace-nowrap"
          style={{
            left: oppTarget === 'WARRIOR' ? '4%' : undefined,
            right: oppTarget === 'SENTINEL' ? '4%' : undefined,
            borderColor: oppColorLight,
            boxShadow: '0 2px 0 #100C14',
          }}
        >
          {clash.opponentMageBuff.plaqueText}
        </div>
      )}
      {hasPlayerBuff && (
        <div
          data-testid="player-mage-buff-plaque"
          className="animate-buff-plaque absolute bottom-[22%] z-35 rounded-full px-2.5 py-[2px] bg-[#231C2A] border text-[8px] font-black tracking-wider text-[#FFF6E9] uppercase whitespace-nowrap"
          style={{
            left: playerTarget === 'WARRIOR' ? '4%' : undefined,
            right: playerTarget === 'SENTINEL' ? '4%' : undefined,
            borderColor: playerColorLight,
            boxShadow: '0 2px 0 #100C14',
          }}
        >
          {clash.playerMageBuff.plaqueText}
        </div>
      )}
    </div>
  );
};

export const ImpactIndicatorOverlay: React.FC<{
  clash: ClashSummary;
  subPhase: ClashSubPhase;
  fadeMathPlaque: boolean;
  isLiteFx?: boolean;
}> = ({ clash, subPhase, fadeMathPlaque, isLiteFx = false }) => {
  const playerAttack = clash.attacks?.find((a) => a.attackerSide === 'PLAYER');
  const oppAttack = clash.attacks?.find((a) => a.attackerSide === 'OPPONENT');
  const pStrike = clash.playerWarriorVsOppSentinel;
  const pDmg = playerAttack?.totalAttackDamage ?? pStrike.damageToSentinel;
  const oDmg = oppAttack?.totalAttackDamage ?? clash.oppWarriorVsPlayerSentinel.damageToSentinel;
  const showImpactRing = subPhase === 'IMPACT';
  const showPairingVectors = subPhase === 'LUNGE' || subPhase === 'IMPACT';
  const hasPlayerElementEdge =
    (playerAttack?.elementAtkEdge ?? pStrike.elementAtkEdge ?? 0) > 0 ||
    (clash.mageBreakdown.playerElementEdge ?? 0) > 0;
  const hasOppElementEdge =
    (oppAttack?.elementAtkEdge ?? clash.oppWarriorVsPlayerSentinel.elementAtkEdge ?? 0) > 0 ||
    (clash.mageBreakdown.oppElementEdge ?? 0) > 0;

  const pPairing = clash.playerPairing ?? 'ALIGNED';
  const playerBadges = (clash.allBonusPlaques ?? [])
    .filter((b) => b.side === 'PLAYER')
    .slice(0, isLiteFx ? 1 : 3);
  const hasOverflow = (clash.overflowChains ?? []).some(
    (c) => c.toMage > 0 || c.toPlayerHp > 0,
  );

  const playerVectors: Array<{ x1: number; y1: number; x2: number; y2: number }> =
    pPairing === 'SWAPPED'
      ? [
          { x1: 78, y1: 292, x2: 312, y2: 148 },
          { x1: 312, y1: 292, x2: 78, y2: 148 },
        ]
      : pPairing === 'SINGLE_LEFT'
        ? [{ x1: 78, y1: 292, x2: 78, y2: 148 }]
        : pPairing === 'SINGLE_RIGHT'
          ? [{ x1: 312, y1: 292, x2: 312, y2: 148 }]
          : [
              { x1: 78, y1: 292, x2: 78, y2: 148 },
              { x1: 312, y1: 292, x2: 312, y2: 148 },
            ];

  return (
    <div
      aria-hidden="true"
      data-testid="clash-impact-fx"
      className="pointer-events-none absolute inset-0 z-35 overflow-hidden"
    >
      {showPairingVectors && (
        <svg
          viewBox="0 0 390 440"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-75"
        >
          {playerVectors.map((v, idx) => (
            <line
              key={idx}
              x1={v.x1}
              y1={v.y1}
              x2={v.x2}
              y2={v.y2}
              stroke="#FFD479"
              strokeWidth="2.2"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
          ))}
        </svg>
      )}

      {showImpactRing && (
        <div className="animate-float-dmg absolute inset-x-0 top-[44%] flex items-center justify-center gap-10">
          <span
            data-testid="clash-dmg-float-player"
            className="rounded-xl px-2.5 py-0.5 bg-[#231C2A] border-2 text-[14px] font-black tabular-nums leading-none"
            style={{
              borderColor: pDmg > 0 ? '#F26B7A' : '#B8A9C9',
              color: pDmg > 0 ? '#FF8FA3' : '#FFF6E9',
              boxShadow: '0 3px 0 #100C14',
            }}
          >
            -{pDmg} DMG
          </span>
          <span
            data-testid="clash-dmg-float-opp"
            className="rounded-xl px-2 py-0.5 bg-[#231C2A] border-2 text-[12px] font-black tabular-nums leading-none"
            style={{
              borderColor: oDmg > 0 ? '#F5B94A' : '#B8A9C9',
              color: oDmg > 0 ? '#FFD479' : '#FFF6E9',
              boxShadow: '0 3px 0 #100C14',
            }}
          >
            -{oDmg}
          </span>
        </div>
      )}

      <div
        data-testid="clash-calculation-plaque"
        className="absolute top-[28%] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 transition-opacity duration-200"
        style={{ opacity: fadeMathPlaque ? 0 : 1 }}
      >
        <div
          className="rounded-full px-3 py-[3px] bg-[#231C2A]/95 border border-[#F5B94A]/75 text-[9.5px] font-black text-[#FFF6E9] whitespace-nowrap tabular-nums"
          style={{ boxShadow: '0 3px 0 #100C14' }}
        >
          <span className="text-[#FFD479]">ATK {playerAttack?.finalAtk ?? pStrike.finalAtk}</span>{' '}
          <span className="text-[#B8A9C9]">vs</span>{' '}
          <span className="text-[#6BCBEF]">DEF {playerAttack?.effectiveDef ?? pStrike.effectiveDef}</span> →{' '}
          <span className={pDmg > 0 ? 'text-[#FF8FA3]' : 'text-[#FFF6E9]'}>-{pDmg} DMG</span>
        </div>

        {(playerBadges.length > 0 || hasPlayerElementEdge || hasOppElementEdge || hasOverflow) && (
          <div className="flex flex-wrap items-center justify-center gap-1 max-w-[330px]">
            {playerBadges.map((b, idx) => (
              <span
                key={`${b.code}-${idx}`}
                className="rounded-full px-2 py-[1px] bg-[#2B1F34] border border-[#FFD479]/70 text-[7.5px] font-black tracking-wide text-[#FFE9B8] uppercase whitespace-nowrap"
                style={{ boxShadow: '0 2px 0 #100C14' }}
              >
                {b.label}
              </span>
            ))}
            {hasOverflow && (
              <span
                className="rounded-full px-2 py-[1px] bg-[#461A26] border border-[#FF8FA3]/75 text-[7.5px] font-black tracking-wide text-[#FFE0E6] uppercase whitespace-nowrap"
                style={{ boxShadow: '0 2px 0 #100C14' }}
              >
                OVERFLOW → MAGE/HP
              </span>
            )}
            {playerBadges.length === 0 && (hasPlayerElementEdge || hasOppElementEdge) && (
              <span
                data-testid="element-edge-plaque"
                className="rounded-full px-2.5 py-[1.5px] bg-[#1D2D28] border border-[#3DDC97]/80 text-[8px] font-black tracking-wide text-[#A7F3D0] uppercase whitespace-nowrap"
                style={{ boxShadow: '0 2px 0 #100C14' }}
              >
                ▲ Element Edge +1
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const TornEmptySocket: React.FC<{ roleLabel?: string; isLiteFx?: boolean }> = ({
  roleLabel,
  isLiteFx = false,
}) => {
  const role: RoleSlot =
    roleLabel === 'WARRIOR' || roleLabel === 'SENTINEL' || roleLabel === 'MAGE'
      ? roleLabel
      : 'WARRIOR';

  return (
    <div data-testid="torn-empty-socket" className="flex flex-col items-center">
      <div className="relative w-[80px] h-[98px] flex flex-col items-center justify-between py-2.5 px-2">
        <TacticalEmptySlotSvg role={role} torn isLiteFx={isLiteFx} />
        <span className="relative z-10 text-[6px] font-black tracking-[0.14em] text-[#c5d0e0]/65 uppercase">
          SHATTERED
        </span>
        <span className="relative z-10 px-2 py-[2px] bg-[#0b0e14]/90 text-[6.5px] font-black tracking-[0.16em] text-[#f8fafc] uppercase leading-none">
          EMPTY
        </span>
        <span className="relative z-10 h-1" />
      </div>
      <TacticalRoleBadgeSvg role={role} muted />
    </div>
  );
};

export const RoleClashFxOverlay: React.FC<{ clash: ClashSummary }> = ({ clash }) => (
  <MageBuffChannelOverlay clash={clash} />
);
