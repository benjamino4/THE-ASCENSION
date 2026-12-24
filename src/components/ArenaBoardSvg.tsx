import React from 'react';
import type { ClashSummary } from '../arenaEngine';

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
  contentClassName?: string;
  children?: React.ReactNode;
}

/**
 * Pure-SVG Ornate Holographic Summon Projector Circle rendered beneath each of the 6 card slots.
 * Concentric segmented bezels, hexagram compass points, fine radial rune ticks, and dual
 * GPU-composited rotation rings. Strictly zero <filter> blurs — animates only transform & opacity.
 */
export const SlotSummonRingSvg: React.FC<{
  side: 'player' | 'opponent';
  role: 'WARRIOR' | 'SENTINEL' | 'MAGE';
  active: boolean;
  shockwaveKey?: number;
  className?: string;
}> = ({ side, role, active, shockwaveKey = 0, className = '' }) => {
  const isOpp = side === 'opponent';
  const primary = isOpp
    ? '#f43f5e'
    : role === 'MAGE'
      ? '#a855f7'
      : role === 'SENTINEL'
        ? '#3ddc97'
        : '#f26b7a';
  const secondary = isOpp
    ? '#fda4af'
    : role === 'MAGE'
      ? '#d8b4fe'
      : role === 'SENTINEL'
        ? '#a7f3d0'
        : '#fecdd3';
  const coreTint = isOpp
    ? '#be123c'
    : role === 'MAGE'
      ? '#6b21a8'
      : role === 'SENTINEL'
        ? '#059669'
        : '#9f1239';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-x-5 -inset-y-3.5 flex items-center justify-center z-0 ${className}`}
    >
      {/* Expanding Yu-Gi-Oh! Summon Impact Shockwave Ring (scale 0.7 -> 1.55, opacity 0.85 -> 0) */}
      {shockwaveKey > 0 && (
        <span
          key={`sw-${side}-${role}-${shockwaveKey}`}
          className="animate-summon-shockwave absolute w-[92px] h-[92px] rounded-full border-2"
          style={{ borderColor: primary }}
        />
      )}

      {/* Layered Ornate Holographic Projector Circle */}
      <svg
        viewBox="0 0 124 124"
        fill="none"
        className="w-[114px] h-[114px] overflow-visible transition-transform duration-200"
        style={{
          opacity: active ? 1 : 0.28,
          transform: active ? 'scale(1.07)' : 'scale(0.94)',
        }}
      >
        {/* Subtle translucent inner energy field (zero blur) */}
        <circle
          cx="62"
          cy="62"
          r="46"
          fill={coreTint}
          fillOpacity={active ? 0.14 : 0.03}
        />

        {/* Ignited plasma blade rim crescent directly beneath slot projector */}
        <path
          d="M22 92 A49 49 0 0 0 102 92"
          stroke={secondary}
          strokeWidth={active ? 2.2 : 1}
          strokeOpacity={active ? 0.92 : 0.25}
          strokeLinecap="round"
        />

        {/* Static segmented projector bezel */}
        <g style={{ transformOrigin: '62px 62px' }}>
          {/* 4 thick chamfered outer arc brackets */}
          <path
            d="M35 12 A56 56 0 0 1 89 12"
            stroke={primary}
            strokeWidth={active ? 2.2 : 1.3}
            strokeLinecap="round"
          />
          <path
            d="M112 35 A56 56 0 0 1 112 89"
            stroke={primary}
            strokeWidth={active ? 2.2 : 1.3}
            strokeLinecap="round"
          />
          <path
            d="M89 112 A56 56 0 0 1 35 112"
            stroke={primary}
            strokeWidth={active ? 2.2 : 1.3}
            strokeLinecap="round"
          />
          <path
            d="M12 89 A56 56 0 0 1 12 35"
            stroke={primary}
            strokeWidth={active ? 2.2 : 1.3}
            strokeLinecap="round"
          />

          {/* Fine hairline outer telemetry track */}
          <circle
            cx="62"
            cy="62"
            r="51"
            stroke={secondary}
            strokeOpacity={active ? 0.6 : 0.3}
            strokeWidth="0.85"
            strokeDasharray="2 5"
          />

          {/* 4 cardinal diamond lock studs */}
          <polygon points="62,3 65.2,7.2 62,11.4 58.8,7.2" fill={secondary} />
          <polygon points="62,112.6 65.2,116.8 62,121 58.8,116.8" fill={primary} />
          <polygon points="3,62 7.2,58.8 11.4,62 7.2,65.2" fill={secondary} />
          <polygon points="112.6,62 116.8,58.8 121,62 116.8,65.2" fill={primary} />

          {/* Diagonal degree rune ticks */}
          <path
            d="M27 27 L31.5 31.5 M97 27 L92.5 31.5 M27 97 L31.5 92.5 M97 97 L92.5 92.5"
            stroke={secondary}
            strokeOpacity={active ? 0.8 : 0.38}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>

        {/* Static inner hexagram & compass star seal */}
        <g style={{ transformOrigin: '62px 62px' }}>
          {/* Overlapping dual equilateral triangles (classic arcane summon seal) */}
          <polygon
            points="62,19 99.2,83.5 24.8,83.5"
            stroke={secondary}
            strokeOpacity={active ? 0.68 : 0.34}
            strokeWidth={active ? 1.15 : 0.85}
            fill="none"
          />
          <polygon
            points="62,105 24.8,40.5 99.2,40.5"
            stroke={primary}
            strokeOpacity={active ? 0.72 : 0.34}
            strokeWidth={active ? 1.15 : 0.85}
            fill="none"
          />

          {/* 12 precision inner rune ticks */}
          <circle
            cx="62"
            cy="62"
            r="39"
            stroke={primary}
            strokeOpacity={active ? 0.52 : 0.25}
            strokeWidth="1"
            strokeDasharray="6 4 1.5 4"
          />

          {/* Small orbital lock dots on vertices */}
          <circle cx="62" cy="19" r="1.9" fill={secondary} />
          <circle cx="99.2" cy="83.5" r="1.7" fill={primary} />
          <circle cx="24.8" cy="83.5" r="1.7" fill={primary} />
          <circle cx="62" cy="105" r="1.9" fill={secondary} />
        </g>

        {/* Static inner 8-point triangular compass reticle */}
        <circle
          cx="62"
          cy="62"
          r="26"
          stroke={secondary}
          strokeOpacity={active ? 0.5 : 0.26}
          strokeWidth="0.9"
        />
        <polygon
          points="62,32 65.5,58.5 92,62 65.5,65.5 62,92 58.5,65.5 32,62 58.5,58.5"
          stroke={secondary}
          strokeOpacity={active ? 0.55 : 0.22}
          strokeWidth="0.85"
          fill={primary}
          fillOpacity={active ? 0.16 : 0.04}
        />
        <circle cx="62" cy="62" r="3" fill={secondary} fillOpacity={active ? 0.95 : 0.45} />
      </svg>
    </div>
  );
};

export const ArenaBoard25D: React.FC<ArenaBoardProps> = ({
  escalationActive,
  playerAwakened,
  opponentAwakened,
  shattering,
  activePlayerSlots,
  activeOppSlots,
  prioritySide = 'PLAYER',
  contentClassName = 'px-2',
  children,
}) => {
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
      className={`rpg-contain relative w-full h-full flex flex-col items-center justify-between overflow-hidden bg-[#000000] ${
        shattering ? 'animate-arena-shatter' : ''
      }`}
    >
      {/* 100% Pure-SVG Sculpted Dual-Wing Duel Disk & Central Mechanical Reactor Core (ZERO blurs, ZERO images) */}
      <svg
        viewBox="0 0 390 844"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          {/* Ambient Territory Radial Auras (deeper contrast backlight, zero blur filters) */}
          <radialGradient id="ddCoreAura" cx="50%" cy="42.5%" r="54%">
            <stop offset="0%" stopColor={prioritySide === 'OPPONENT' ? '#f43f5e' : '#f5c451'} stopOpacity="0.26" />
            <stop offset="30%" stopColor={prioritySide === 'OPPONENT' ? '#f97316' : '#10b981'} stopOpacity="0.16" />
            <stop offset="68%" stopColor={prioritySide === 'OPPONENT' ? '#881337' : '#065f46'} stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ddOppAura" cx="50%" cy="17%" r="50%">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity={opponentAwakened || escalationActive ? 0.34 : 0.24} />
            <stop offset="48%" stopColor="#f97316" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ddPlAura" cx="50%" cy="72%" r="50%">
            <stop offset="0%" stopColor="#10b981" stopOpacity={playerAwakened ? 0.34 : 0.24} />
            <stop offset="50%" stopColor="#f5c451" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          {/* High-Contrast 3D Metallic Armor Plate Gradients (#2d303e -> #161821 -> #090a0e) */}
          <linearGradient id="ddPlArmor" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2d303e" />
            <stop offset="38%" stopColor="#161821" />
            <stop offset="100%" stopColor="#090a0e" />
          </linearGradient>
          <linearGradient id="ddPlArmorSide" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#35394a" />
            <stop offset="46%" stopColor="#1a1c26" />
            <stop offset="100%" stopColor="#090a0e" />
          </linearGradient>
          <linearGradient id="ddGoldBevel" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#926314" />
            <stop offset="22%" stopColor="#f5c451" />
            <stop offset="50%" stopColor="#fff7d6" />
            <stop offset="78%" stopColor="#f5c451" />
            <stop offset="100%" stopColor="#926314" />
          </linearGradient>
          <linearGradient id="ddPlPlasma" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#047857" />
            <stop offset="30%" stopColor="#10b981" />
            <stop offset="50%" stopColor="#d1fae5" />
            <stop offset="70%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#f5c451" />
          </linearGradient>
          <linearGradient id="ddSpecularRim" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="25%" stopColor="#e2e8f0" stopOpacity="0.38" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="75%" stopColor="#e2e8f0" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
          </linearGradient>

          {/* Opponent Gunmetal-Obsidian & Crimson-Amber Armor Plate Gradients */}
          <linearGradient id="ddOppArmor" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#2d303e" />
            <stop offset="40%" stopColor="#18141e" />
            <stop offset="100%" stopColor="#090a0e" />
          </linearGradient>
          <linearGradient id="ddOppArmorSide" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#36242f" />
            <stop offset="48%" stopColor="#17141d" />
            <stop offset="100%" stopColor="#090a0e" />
          </linearGradient>
          <linearGradient id="ddCrimsonBevel" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9a3412" />
            <stop offset="24%" stopColor="#f43f5e" />
            <stop offset="50%" stopColor="#ffe4e6" />
            <stop offset="76%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#881337" />
          </linearGradient>
          <linearGradient id="ddOppPlasma" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9f1239" />
            <stop offset="30%" stopColor="#f43f5e" />
            <stop offset="50%" stopColor="#fed7aa" />
            <stop offset="72%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#9a3412" />
          </linearGradient>

          {/* Central Reactor Core Metallic Turbine Gradients */}
          <linearGradient id="ddTurbineBlade" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4c5266" />
            <stop offset="46%" stopColor="#1d2029" />
            <stop offset="100%" stopColor="#090a0e" />
          </linearGradient>
          <linearGradient id="ddHorizonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0" />
            <stop offset="18%" stopColor="#f97316" stopOpacity="0.6" />
            <stop offset="34%" stopColor="#f43f5e" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#fff4cf" stopOpacity="0.95" />
            <stop offset="68%" stopColor="#10b981" stopOpacity="0.72" />
            <stop offset="82%" stopColor="#f5c451" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* True OLED Ambient Territory Glows */}
        <rect x="0" y="0" width="390" height="844" fill="url(#ddCoreAura)" />
        <ellipse cx="195" cy="176" rx="225" ry="155" fill="url(#ddOppAura)" />
        <ellipse cx="195" cy="596" rx="225" ry="170" fill="url(#ddPlAura)" />

        {/* Subtle Architectural Star-Field / Blueprint Horizon Frame */}
        <g stroke="#ffffff" strokeOpacity="0.06" strokeWidth="1">
          <path d="M22 140 V54 Q195 26 368 54 V140" />
          <path d="M22 620 V688 Q195 724 368 688 V620" />
          <line x1="195" y1="68" x2="195" y2="698" strokeDasharray="3 7" strokeOpacity="0.06" />
        </g>

        {/* ================================================================= */}
        {/* 1. SCULPTED CURVED ENERGY BRIDGES (Wings <-> Central Reactor Core) */}
        {/* ================================================================= */}
        <g>
          {/* Opponent Left / Right / Center curved crimson-amber plasma feeds into Reactor */}
          <path
            d="M84 226 C84 294, 146 312, 174 342"
            stroke="url(#ddOppPlasma)"
            strokeWidth={oppW ? 3.2 : 1.6}
            strokeOpacity={oppW ? 0.88 : 0.28}
            strokeLinecap="round"
          />
          <path
            d="M306 226 C306 294, 244 312, 216 342"
            stroke="url(#ddOppPlasma)"
            strokeWidth={oppS ? 3.2 : 1.6}
            strokeOpacity={oppS ? 0.88 : 0.28}
            strokeLinecap="round"
          />
          <path
            d="M195 204 V316"
            stroke="url(#ddOppPlasma)"
            strokeWidth={oppM ? 3.2 : 1.6}
            strokeOpacity={oppM ? 0.88 : 0.28}
            strokeLinecap="round"
          />

          {/* Player Left / Right / Center curved coral/emerald/arcane plasma feeds into Reactor */}
          <path
            d="M84 484 C84 424, 146 406, 174 374"
            stroke="#f26b7a"
            strokeWidth={plW ? 3.2 : 1.6}
            strokeOpacity={plW ? 0.88 : 0.3}
            strokeLinecap="round"
          />
          <path
            d="M306 484 C306 424, 244 406, 216 374"
            stroke="#3ddc97"
            strokeWidth={plS ? 3.2 : 1.6}
            strokeOpacity={plS ? 0.88 : 0.3}
            strokeLinecap="round"
          />
          <path
            d="M195 526 V400"
            stroke={plM ? '#c084fc' : '#a855f7'}
            strokeWidth={plM ? 3.2 : 1.6}
            strokeOpacity={plM ? 0.88 : 0.3}
            strokeLinecap="round"
          />

          {/* Outer swept energy tether arcs cradling the Reactor */}
          <path
            d="M28 240 C36 318, 86 350, 128 358"
            stroke="#f97316"
            strokeOpacity={anyOppActive ? 0.42 : 0.16}
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <path
            d="M362 240 C354 318, 304 350, 262 358"
            stroke="#f43f5e"
            strokeOpacity={anyOppActive ? 0.42 : 0.16}
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <path
            d="M28 476 C36 398, 86 366, 128 358"
            stroke="#f5c451"
            strokeOpacity={anyPlActive ? 0.44 : 0.18}
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <path
            d="M362 476 C354 398, 304 366, 262 358"
            stroke="#10b981"
            strokeOpacity={anyPlActive ? 0.44 : 0.18}
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
        </g>

        {/* ================================================================= */}
        {/* 2. TOP OPPONENT DUEL DISK WING (3D Crimson-Amber & Obsidian)      */}
        {/* ================================================================= */}
        <g id="opp-duel-disk-wing">
          {/* Outer sharp swept-forward gunmetal wing fins */}
          <path
            d="M-6 206 L30 132 L118 96 L195 76 L272 96 L360 132 L396 206 L362 252 Q278 214 195 206 Q112 214 28 252 Z"
            fill="url(#ddOppArmor)"
            stroke="#4c1d2e"
            strokeWidth="1.5"
          />
          {/* Crisp 1.5px specular lower/outer rim highlight */}
          <path
            d="M28 252 Q112 214 195 206 Q278 214 362 252"
            stroke="url(#ddSpecularRim)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Secondary layered dorsal armor plates (L & R gunmetal bevels) */}
          <path
            d="M12 198 L44 140 L124 114 L154 176 Q104 196 42 232 Z"
            fill="url(#ddOppArmorSide)"
            stroke={oppW ? '#fb7185' : '#572838'}
            strokeWidth="1.5"
          />
          <path
            d="M378 198 L346 140 L266 114 L236 176 Q286 196 348 232 Z"
            fill="url(#ddOppArmorSide)"
            stroke={oppS ? '#f97316' : '#572838'}
            strokeWidth="1.5"
          />

          {/* Center Mage Crown armor crest housing */}
          <path
            d="M138 98 L195 80 L252 98 L242 184 L195 204 L148 184 Z"
            fill="url(#ddOppArmorSide)"
            stroke={oppM ? '#f97316' : '#6e2d3f'}
            strokeWidth="1.5"
          />

          {/* Recessed crimson-ruby & amber plasma channels */}
          <path
            d="M32 236 Q112 198 195 194 Q278 198 358 236"
            stroke="url(#ddCrimsonBevel)"
            strokeWidth="2.6"
            strokeOpacity={anyOppActive ? 0.94 : 0.56}
            strokeLinecap="round"
          />
          <path
            d="M52 222 Q122 188 195 184 Q268 188 338 222"
            stroke="url(#ddOppPlasma)"
            strokeWidth={anyOppActive ? 3.2 : 1.9}
            strokeOpacity={anyOppActive ? 0.85 : 0.42}
            strokeDasharray="16 5 10 5"
          />

          {/* Recessed shark-fin crimson & amber vents (Left & Right wings) */}
          <g strokeWidth="2.1" strokeLinecap="round">
            <line x1="48" y1="168" x2="66" y2="152" stroke="#f43f5e" strokeOpacity={oppW ? 0.92 : 0.42} />
            <line x1="58" y1="176" x2="78" y2="158" stroke="#f97316" strokeOpacity={oppW ? 0.92 : 0.42} />
            <line x1="69" y1="184" x2="90" y2="165" stroke="#f43f5e" strokeOpacity={oppW ? 0.92 : 0.42} />
            <line x1="342" y1="168" x2="324" y2="152" stroke="#f97316" strokeOpacity={oppS ? 0.92 : 0.42} />
            <line x1="332" y1="176" x2="312" y2="158" stroke="#f43f5e" strokeOpacity={oppS ? 0.92 : 0.42} />
            <line x1="321" y1="184" x2="300" y2="165" stroke="#f97316" strokeOpacity={oppS ? 0.92 : 0.42} />
          </g>

          {/* Center Opp core vent diamond */}
          <g>
            <polygon points="195,186 203,195 195,204 187,195" fill="#1a0d14" stroke="url(#ddCrimsonBevel)" strokeWidth="1.4" />
            <polygon points="195,190 199,195 195,200 191,195" fill={oppM ? '#fed7aa' : '#f43f5e'} fillOpacity={oppM ? 0.95 : 0.55} />
          </g>
        </g>

        {/* ================================================================= */}
        {/* 3. CENTRAL MECHANICAL DUEL REACTOR CORE (Clean, Zero Distracting Bubbles) */}
        {/* ================================================================= */}
        <g id="central-duel-reactor">
          {/* Ambient radial reactor backlight halo (static gradient, zero blur) */}
          <circle cx="195" cy="358" r="94" fill={prioritySide === 'OPPONENT' ? '#f43f5e' : '#10b981'} fillOpacity="0.08" />

          {/* Horizontal Energy Horizon Line */}
          <line x1="16" y1="358" x2="374" y2="358" stroke="url(#ddHorizonGrad)" strokeWidth="1.4" strokeOpacity="0.72" />

          {/* Multi-layered chamfered metallic housing rings (static, calm backdrop behind medallion) */}
          <circle cx="195" cy="358" r="84" stroke="#f5c451" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="8 6" />
          <circle cx="195" cy="358" r="74" fill="#090a0e" fillOpacity="0.72" stroke="#2d303e" strokeWidth="4" />
          <circle cx="195" cy="358" r="70" stroke="url(#ddGoldBevel)" strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="195" cy="358" r="56" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1" />
        </g>

        {/* ================================================================= */}
        {/* 4. BOTTOM PLAYER DUEL DISK WING (3D Titanium, Gold & Emerald)     */}
        {/* ================================================================= */}
        <g id="player-duel-disk-wing">
          {/* Outer swept-back mechanical Duel Disk blade wing spanning under all 3 slots */}
          <path
            d="M-8 504 L32 458 Q112 492 195 498 Q278 492 358 458 L398 504 L366 592 L268 626 L195 648 L122 626 L24 592 Z"
            fill="url(#ddPlArmor)"
            stroke="#43485c"
            strokeWidth="1.5"
          />
          {/* Crisp 1.5px lit top bevel specular edge */}
          <path
            d="M-4 501 L32 458 Q112 492 195 498 Q278 492 358 458 L394 501"
            stroke="url(#ddSpecularRim)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Swept-back secondary titanium-slate armor plates (L Attack & R Defense wings) */}
          <path
            d="M10 512 L42 478 Q96 508 152 528 L124 606 L38 576 Z"
            fill="url(#ddPlArmorSide)"
            stroke={plW ? '#f5c451' : '#4a5066'}
            strokeWidth="1.5"
          />
          <path
            d="M380 512 L348 478 Q294 508 238 528 L266 606 L352 576 Z"
            fill="url(#ddPlArmorSide)"
            stroke={plS ? '#10b981' : '#4a5066'}
            strokeWidth="1.5"
          />

          {/* Center Mage Sanctuary cradle plate */}
          <path
            d="M148 526 L195 508 L242 526 L252 612 L195 636 L138 612 Z"
            fill="url(#ddPlArmorSide)"
            stroke={plM ? '#38bdf8' : '#f5c451'}
            strokeOpacity={plM ? 0.92 : 0.48}
            strokeWidth="1.5"
          />

          {/* Vibrant Champagne-Gold leading blade trim bevel */}
          <path
            d="M28 472 Q112 508 195 512 Q278 508 362 472"
            stroke="url(#ddGoldBevel)"
            strokeWidth="2.8"
            strokeOpacity={anyPlActive ? 0.98 : 0.64}
            strokeLinecap="round"
          />

          {/* Bright Electric-Emerald recessed plasma channels along the sweeping curve */}
          <path
            d="M46 490 Q122 522 195 526 Q268 522 344 490"
            stroke="url(#ddPlPlasma)"
            strokeWidth={anyPlActive ? 3.4 : 2}
            strokeOpacity={anyPlActive ? 0.9 : 0.44}
            strokeDasharray="18 5 10 5"
          />

          {/* Ignited plasma side blade edges beneath Left Warrior & Right Sentinel slots */}
          <path
            d="M36 568 L118 598"
            stroke="#f26b7a"
            strokeWidth={plW ? 3.2 : 1.6}
            strokeOpacity={plW ? 0.9 : 0.36}
            strokeLinecap="round"
          />
          <path
            d="M354 568 L272 598"
            stroke="#3ddc97"
            strokeWidth={plS ? 3.2 : 1.6}
            strokeOpacity={plS ? 0.9 : 0.36}
            strokeLinecap="round"
          />

          {/* Swept-back mechanical cooling louvres / coral & emerald plasma vents */}
          <g strokeWidth="2.2" strokeLinecap="round">
            <line x1="42" y1="538" x2="64" y2="554" stroke="#f26b7a" strokeOpacity={plW ? 0.92 : 0.44} />
            <line x1="54" y1="530" x2="78" y2="548" stroke="#f5c451" strokeOpacity={plW ? 0.92 : 0.44} />
            <line x1="68" y1="524" x2="92" y2="542" stroke="#f26b7a" strokeOpacity={plW ? 0.92 : 0.44} />
            <line x1="348" y1="538" x2="326" y2="554" stroke="#3ddc97" strokeOpacity={plS ? 0.92 : 0.44} />
            <line x1="336" y1="530" x2="312" y2="548" stroke="#f5c451" strokeOpacity={plS ? 0.92 : 0.44} />
            <line x1="322" y1="524" x2="298" y2="542" stroke="#3ddc97" strokeOpacity={plS ? 0.92 : 0.44} />
          </g>

          {/* Lower chassis lock emblem diamond */}
          <g>
            <polygon points="195,504 204,513 195,522 186,513" fill="#0f1116" stroke="url(#ddGoldBevel)" strokeWidth="1.5" />
            <polygon points="195,508.5 199.5,513 195,517.5 190.5,513" fill={plM ? '#c084fc' : '#a855f7'} />
          </g>
        </g>

        {/* Crisp Corner L-Brackets framing the Duel Stage */}
        <g strokeOpacity="0.34" strokeWidth="1.5" strokeLinecap="round">
          <path d="M16 112 V88 H40" stroke="#f43f5e" />
          <path d="M374 112 V88 H350" stroke="#f97316" />
          <path d="M16 664 V688 H40" stroke="#10b981" />
          <path d="M374 664 V688 H350" stroke="#f5c451" />
        </g>
      </svg>

      <div className={`relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-between ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* CENTER HOLOGRAPHIC PHASE CORE: ROTATING DUAL-ARC SVG + COUNTDOWN + PILL    */
/* -------------------------------------------------------------------------- */

export interface CenterClashMedallionProps {
  secondsLeft: number;
  maxSeconds: number;
  countdownActive: boolean;
  turnDirection: 'OPPONENT' | 'PLAYER' | 'CLASH' | 'IDLE';
  revealing: boolean;
  resolving: boolean;
  impactNow: boolean;
  phasePillText: string;
  phasePillTone?: 'emerald' | 'amber' | 'cyan' | 'gold' | 'crimson';
  secondaryPillText?: string | null;
  isLiteFx?: boolean;
}

const MEDALLION_RADIUS = 26;
const MEDALLION_CIRC = 2 * Math.PI * MEDALLION_RADIUS;

export const CenterClashMedallion: React.FC<CenterClashMedallionProps> = React.memo(({
  secondsLeft,
  maxSeconds,
  countdownActive,
  turnDirection,
  revealing,
  resolving,
  impactNow,
  phasePillText,
  phasePillTone = 'gold',
  secondaryPillText,
  isLiteFx = false,
}) => {
  const safeMax = Math.max(1, maxSeconds);
  const ratio = countdownActive ? Math.max(0, Math.min(1, secondsLeft / safeMax)) : 1;
  const dashOffset = MEDALLION_CIRC * (1 - ratio);

  const ringStroke =
    !countdownActive
      ? 'rgba(245, 196, 81, 0.45)'
      : secondsLeft <= 7
        ? '#fb7185'
        : secondsLeft <= 15
          ? '#fde68a'
          : '#f5c451';

  const pillColors: Record<NonNullable<CenterClashMedallionProps['phasePillTone']>, string> = {
    emerald: 'border-emerald-400/55 text-[#d1fae5] bg-[#141416]/95',
    amber: 'border-[#f5c451]/55 text-[#fef3c7] bg-[#141416]/95',
    cyan: 'border-sky-400/55 text-[#e0f2fe] bg-[#141416]/95',
    gold: 'border-[#f5c451]/55 text-white bg-[#141416]/95',
    crimson: 'border-rose-500/60 text-[#ffe4e6] bg-[#141416]/95',
  };

  const dotColor =
    phasePillTone === 'emerald'
      ? '#34d399'
      : phasePillTone === 'crimson'
        ? '#fb7185'
        : phasePillTone === 'cyan'
          ? '#38bdf8'
          : '#f5c451';

  return (
    <div className="relative flex flex-col items-center justify-center w-full gap-1.5 select-none">
      {/* Stage & Round Label Pill Positioned Cleanly ABOVE the Medallion */}
      <div
        className={`relative z-20 rounded-full px-3 py-1 border border-t-white/25 text-[10px] font-extrabold tracking-[0.02em] leading-none max-w-[340px] flex items-center justify-center gap-1.5 ${pillColors[phasePillTone]}`}
        style={{ boxShadow: '0 2px 0 rgba(10, 6, 14, 0.8)' }}
      >
        <span
          aria-hidden="true"
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
        />
        <span className="truncate">{phasePillText}</span>
      </div>

      {/* Clean Center Medallion: Countdown Ring + Crossed Swords Emblem (No Stray Bubbles) */}
      <div className="relative z-10 flex items-center justify-center">
        <div
          data-testid="clash-center-emblem"
          className={`liquid-glass relative w-[58px] h-[58px] rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 ${
            impactNow ? 'scale-[1.1]' : revealing || resolving ? 'scale-[1.04]' : 'scale-100'
          }`}
          style={{
            borderColor:
              turnDirection === 'OPPONENT'
                ? 'rgba(244, 63, 94, 0.5)'
                : turnDirection === 'PLAYER'
                  ? 'rgba(16, 185, 129, 0.5)'
                  : 'rgba(245, 196, 81, 0.55)',
          }}
        >
          {impactNow && (
            <span
              aria-hidden="true"
              className="animate-summon-shockwave pointer-events-none absolute -inset-3 rounded-full border-2 border-[#f5c451]"
            />
          )}

          <svg viewBox="0 0 64 64" fill="none" className="relative z-10 w-full h-full overflow-visible">
            <defs>
              <linearGradient id="pc-arc-em" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#a7f3d0" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
              <linearGradient id="pc-arc-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff8dc" />
                <stop offset="100%" stopColor="#f5c451" />
              </linearGradient>
            </defs>

            {/* Countdown ring track + server-deadline gauge */}
            <circle cx="32" cy="32" r={MEDALLION_RADIUS} stroke="rgba(255,255,255,0.10)" strokeWidth="3.4" />
            <g transform="rotate(-90 32 32)">
              <circle
                cx="32"
                cy="32"
                r={MEDALLION_RADIUS}
                stroke={ringStroke}
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeDasharray={MEDALLION_CIRC}
                strokeDashoffset={dashOffset}
                style={{ transition: 'opacity 180ms ease' }}
              />
            </g>

            {/* Subtle rotating outer sheen ONLY during reveal/clash when not lite */}
            {(revealing || resolving) && !isLiteFx && (
              <g className="animate-radar-cw" style={{ transformOrigin: '32px 32px' }}>
                <path
                  d="M32 3 A29 29 0 0 1 56 16"
                  stroke="#f5c451"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Crisp crossed blades center emblem (unobstructed) */}
            <g
              style={{ transformOrigin: '32px 32px' }}
              className={revealing || resolving ? 'animate-sword-left-clash' : ''}
            >
              <polygon points="22,41 25,43 42,23 39,21" fill="url(#pc-arc-em)" stroke="#08090c" strokeWidth="1" />
            </g>
            <g
              style={{ transformOrigin: '32px 32px' }}
              className={revealing || resolving ? 'animate-sword-right-clash' : ''}
            >
              <polygon points="42,41 39,43 22,23 25,21" fill="url(#pc-arc-gold)" stroke="#08090c" strokeWidth="1" />
            </g>

            {/* Impact glint or crisp diamond core */}
            {impactNow ? (
              <polygon
                points="32,20 34.5,29.5 44,32 34.5,34.5 32,44 29.5,34.5 20,32 29.5,29.5"
                fill="#fffbeb"
                stroke="#f5c451"
                strokeWidth="1"
                className="animate-clash-glint"
                style={{ transformOrigin: '32px 32px' }}
              />
            ) : (
              <polygon points="32,28.5 35.5,32 32,35.5 28.5,32" fill="#f5c451" stroke="#08090c" strokeWidth="0.9" />
            )}
          </svg>
        </div>
      </div>

      {secondaryPillText && (
        <span className="relative z-20 rounded-full px-2.5 py-[2px] bg-[#141416]/95 border border-white/[0.14] text-[8.5px] font-semibold text-[#e4e4e7] truncate max-w-[320px]">
          {secondaryPillText}
        </span>
      )}
    </div>
  );
});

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
      {/* Pure 2D SVG Pairing Target Vectors on Lunge / Impact (Zero Blur, Non-Looping) */}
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

      {/* Floating -Z DMG Rising from Center Clash Seam */}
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

      {/* Clean Floating Math Plaque + Tactical Bonus Plaques */}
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

export const TornEmptySocket: React.FC<{ roleLabel?: string }> = ({ roleLabel }) => {
  const displayLabel =
    roleLabel === 'WARRIOR'
      ? 'FRONT-L'
      : roleLabel === 'SENTINEL'
        ? 'FRONT-R'
        : roleLabel ?? 'SLOT';
  const rimGrad =
    roleLabel === 'WARRIOR'
      ? 'linear-gradient(145deg, #FF8FA3 0%, #8C273A 48%, #2D1822 100%)'
      : roleLabel === 'SENTINEL'
        ? 'linear-gradient(145deg, #3DDC97 0%, #168058 48%, #10241D 100%)'
        : 'linear-gradient(145deg, #C084FC 0%, #7C3AED 48%, #1A1426 100%)';
  const pillStyle =
    roleLabel === 'WARRIOR'
      ? { background: 'linear-gradient(180deg, #E14B61 0%, #8E2538 100%)', color: '#FFF6E9' }
      : roleLabel === 'SENTINEL'
        ? { background: 'linear-gradient(180deg, #27B87D 0%, #146B48 100%)', color: '#FFF6E9' }
        : { background: 'linear-gradient(180deg, #9333EA 0%, #5B21B6 100%)', color: '#FFF6E9' };
  const runeColor =
    roleLabel === 'WARRIOR' ? '#F26B7A' : roleLabel === 'SENTINEL' ? '#3DDC97' : '#A855F7';

  return (
    <div
      data-testid="torn-empty-socket"
      className="relative w-[76px] h-[94px] rounded-[16px] p-[2.5px] flex flex-col items-center justify-center"
      style={{
        background: rimGrad,
        boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.28), 0 4px 0 #100C14',
      }}
    >
      <div
        className="relative w-full h-full rounded-[13px] flex flex-col items-center justify-between p-1.5 overflow-hidden"
        style={{
          background: 'linear-gradient(165deg, #16111C 0%, #110D16 60%, #0C0910 100%)',
          boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.92), inset 0 -1px 0 rgba(255,246,233,0.08)',
        }}
      >
        {/* Torn Paper Silhouette Inside Empty Defeated Well (Zero Cracks/Shards) */}
        <svg viewBox="0 0 60 82" fill="none" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
          <rect x="11" y="12" width="38" height="52" rx="7" fill="#18121E" fillOpacity="0.9" stroke={runeColor} strokeOpacity="0.4" strokeWidth="1.1" />
          <path
            d="M15 22 L20 26 L17 31 L22 35 L18 41 L23 47"
            stroke="#EAD6B7"
            strokeOpacity="0.36"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="30,27 37,39 30,50 23,39" fill={runeColor} fillOpacity="0.16" stroke={runeColor} strokeOpacity="0.45" strokeWidth="1" />
        </svg>

        <span className="relative z-10 text-[6px] font-black tracking-[0.12em] text-[#B8A9C9] uppercase">
          OPENING
        </span>
        <span className="relative z-10 rounded-md px-2 py-[2px] bg-[#141117]/95 text-[6.5px] font-black tracking-widest text-[#FFF6E9] uppercase leading-none">
          EMPTY
        </span>
        <span
          className="relative z-10 rounded-md px-2.5 py-[2.5px] text-[8px] font-black tracking-[0.09em] uppercase leading-none whitespace-nowrap"
          style={{
            ...pillStyle,
            boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.32), 0 1.5px 0 #100C14',
          }}
        >
          {displayLabel}
        </span>
      </div>
    </div>
  );
};

export const RoleClashFxOverlay: React.FC<{ clash: ClashSummary }> = ({ clash }) => (
  <MageBuffChannelOverlay clash={clash} />
);
