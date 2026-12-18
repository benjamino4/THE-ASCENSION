import React from 'react';
import { BLACK_HOLE_VORTEX_STREAMS, type PlayerState } from '../gameState';

interface BlackHoleHeroProps {
  player: PlayerState;
  onEnterScenario: () => void;
}

function formatScenarioTitle(raw: string): string {
  return raw
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function buildTaperedCrescentArc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  maxThickness: number,
): string {
  const steps = 18;
  const outerPts: string[] = [];
  const innerPts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rad = ((startDeg + (endDeg - startDeg) * t) * Math.PI) / 180;
    const taper = Math.sin(t * Math.PI);
    const th = maxThickness * taper;
    const ox = cx + Math.cos(rad) * (rx + th * 0.5);
    const oy = cy + Math.sin(rad) * (ry + th * 0.5);
    const ix = cx + Math.cos(rad) * (rx - th * 0.5);
    const iy = cy + Math.sin(rad) * (ry - th * 0.5);
    outerPts.push(`${ox.toFixed(1)},${oy.toFixed(1)}`);
    innerPts.unshift(`${ix.toFixed(1)},${iy.toFixed(1)}`);
  }
  return `M ${outerPts.join(' L ')} L ${innerPts.join(' L ')} Z`;
}

// Outer translucent chromatic lensing halo (cyan top-left / crimson bottom-right)
// + thick painted swirling magenta-violet accretion rings + top-left warm gold/ivory specular arc
const CHROMATIC_LENSING_ARCS = [
  { d: buildTaperedCrescentArc(150, 150, 134, 114, -168, -42, 7.5), fill: '#00F0FF', opacity: 0.28 },
  { d: buildTaperedCrescentArc(150, 150, 136, 116, 14, 138, 8.8), fill: '#FF2A5F', opacity: 0.42 },
  { d: buildTaperedCrescentArc(150, 150, 122, 102, -138, 12, 11.5), fill: '#8B5CF6', opacity: 0.56 },
  { d: buildTaperedCrescentArc(150, 150, 120, 100, 48, 210, 10.5), fill: '#581C87', opacity: 0.62 },
  { d: buildTaperedCrescentArc(150, 150, 105, 88, -160, -18, 9.6), fill: '#FFB703', opacity: 0.76 },
  { d: buildTaperedCrescentArc(150, 150, 106, 90, 22, 168, 8.8), fill: '#FF2A5F', opacity: 0.52 },
];

// 16 thick tapered solid dark inward suction smoke/ember ribbons
const SUCTION_RIBBONS = BLACK_HOLE_VORTEX_STREAMS.slice(0, 16);

const MONOLITH_COUNT = 6;

export const BlackHoleHero: React.FC<BlackHoleHeroProps> = ({ player, onEnterScenario }) => {
  const titleText = formatScenarioTitle(player.scenarioTitle);
  const litMonoliths = Math.min(
    MONOLITH_COUNT,
    Math.max(0, Math.round((player.scenarioDay / Math.max(1, player.scenarioTotalDays)) * MONOLITH_COUNT)),
  );

  return (
    <section
      aria-label="Active Scenario"
      className="rpg-contain relative flex-1 min-h-0 flex flex-col items-center justify-between py-0.5 overflow-hidden"
    >
      {/* FLOATING HEADER OVER PORTAL */}
      <div className="relative z-20 flex flex-col items-center text-center gap-1 pt-0.5">
        <h1
          className="rpg-display-font text-[23px] leading-tight font-black tracking-[0.03em] text-[#FFF4DF]"
          style={{
            textShadow: '0 2px 0 rgba(4, 2, 10, 0.96), 2px 3px 0 rgba(76, 29, 149, 0.52)',
          }}
        >
          {titleText}
        </h1>

        <div className="df-rule-capsule rounded-full inline-flex items-center gap-1.5 px-3.5 py-1">
          <span className="text-[10.5px] font-semibold text-[#B8B0D0]">Hidden Rule:</span>
          <span className="text-[11px] font-extrabold text-[#F0ABFC]">
            {player.hiddenRuleRevealed ? player.hiddenRuleText : '???'}
          </span>
        </div>

        <p className="text-[11px] font-bold text-[#D8D2EC] tabular-nums">
          <span className="text-[#FFE2A8]">
            Day {player.scenarioDay} of {player.scenarioTotalDays}
          </span>
          <span className="mx-1.5 text-[#7F759F]">•</span>
          <span className="text-[#D4C5F9]">{player.watchers} Ascended Watchers</span>
        </p>
      </div>

      {/* LIVING ABYSSAL PORTAL (directly on full nebula bloom; zero box seams) */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center">
        {/* Full-bleed smooth nebula bloom with zero box boundary */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-8 -inset-y-6"
          style={{
            background: [
              'radial-gradient(ellipse 52% 46% at 32% 30%, rgba(255, 183, 3, 0.28), transparent 70%)',
              'radial-gradient(ellipse 62% 58% at 48% 50%, rgba(255, 42, 95, 0.34) 12%, rgba(139, 92, 246, 0.26) 46%, transparent 74%)',
              'radial-gradient(ellipse 58% 48% at 64% 72%, rgba(139, 92, 246, 0.28), transparent 72%)',
            ].join(', '),
          }}
        />
        <div className="relative w-[336px] h-[296px] flex items-center justify-center">
          {/* Layer 1A: 8 Thick Tapered Solid Dark Energy/Smoke Suction Ribbons + Ember Shards (1 animated group, ease-in) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 440"
            fill="none"
            className="pointer-events-none absolute w-[364px] h-[334px] animate-suction-stream-a"
          >
            <defs>
              <radialGradient id="suctionSmokeViolet" cx="50%" cy="50%" r="54%">
                <stop offset="0%" stopColor="#04020A" stopOpacity="0.98" />
                <stop offset="44%" stopColor="#4C1D95" stopOpacity="0.92" />
                <stop offset="80%" stopColor="#A855F7" stopOpacity="0.62" />
                <stop offset="100%" stopColor="#F0ABFC" stopOpacity="0.08" />
              </radialGradient>
              <radialGradient id="suctionEmberAmber" cx="50%" cy="50%" r="54%">
                <stop offset="0%" stopColor="#04020A" stopOpacity="0.98" />
                <stop offset="44%" stopColor="#92400E" stopOpacity="0.92" />
                <stop offset="80%" stopColor="#F59E0B" stopOpacity="0.68" />
                <stop offset="100%" stopColor="#FFE2A8" stopOpacity="0.1" />
              </radialGradient>
              <radialGradient id="suctionDarkSmoke" cx="50%" cy="50%" r="54%">
                <stop offset="0%" stopColor="#000000" stopOpacity="1" />
                <stop offset="48%" stopColor="#141020" stopOpacity="0.95" />
                <stop offset="84%" stopColor="#BE123C" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#4C1D95" stopOpacity="0.08" />
              </radialGradient>
            </defs>
            {SUCTION_RIBBONS.filter((_, idx) => idx % 2 === 0).map((stream, idx) => (
              <path
                key={stream.id}
                d={stream.ribbonPath}
                fill={idx % 2 === 0 ? 'url(#suctionEmberAmber)' : 'url(#suctionSmokeViolet)'}
                fillOpacity={Math.min(0.96, stream.opacity + 0.42)}
              />
            ))}
            {/* Solid ember shards dragged inward */}
            <polygon points="56,74 72,88 64,92 50,79" fill="#FDE047" fillOpacity="0.88" />
            <polygon points="348,96 330,112 338,118 354,102" fill="#FB923C" fillOpacity="0.86" />
            <polygon points="336,348 318,328 326,322 344,342" fill="#F43F5E" fillOpacity="0.82" />
            <polygon points="62,334 80,318 86,325 68,340" fill="#F0ABFC" fillOpacity="0.85" />
          </svg>

          {/* Layer 1B: 8 Staggered Dark Energy Suction Ribbons + Tapered Ember Wedges (1 animated group, ease-in offset) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 440"
            fill="none"
            className="pointer-events-none absolute w-[356px] h-[326px] animate-suction-stream-b"
          >
            {SUCTION_RIBBONS.filter((_, idx) => idx % 2 === 1).map((stream, idx) => (
              <path
                key={stream.id}
                d={stream.ribbonPath}
                fill={idx % 2 === 0 ? 'url(#suctionDarkSmoke)' : 'url(#suctionSmokeViolet)'}
                fillOpacity={Math.min(0.95, stream.opacity + 0.4)}
              />
            ))}
            <polygon points="198,18 206,48 194,48" fill="#FFE2A8" fillOpacity="0.72" />
            <polygon points="376,222 344,214 344,226" fill="#F0ABFC" fillOpacity="0.7" />
            <polygon points="200,420 192,388 206,388" fill="#FF2A5F" fillOpacity="0.68" />
            <polygon points="24,216 56,224 56,210" fill="#38BDF8" fillOpacity="0.64" />
          </svg>

          {/* Layer 2: Converging Outer Light Wedges framing the Gate (1 animated group) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 320 320"
            fill="none"
            className="pointer-events-none absolute w-[316px] h-[300px] animate-suction-converge"
          >
            <polygon points="160,160 144,8 176,8" fill="#FFB703" fillOpacity="0.16" />
            <polygon points="160,160 282,48 300,76" fill="#A855F7" fillOpacity="0.18" />
            <polygon points="160,160 312,172 308,204" fill="#FF2A5F" fillOpacity="0.18" />
            <polygon points="160,160 228,308 196,316" fill="#8B5CF6" fillOpacity="0.16" />
            <polygon points="160,160 98,312 68,296" fill="#F59E0B" fillOpacity="0.15" />
            <polygon points="160,160 8,168 14,136" fill="#00F0FF" fillOpacity="0.14" />
          </svg>

          {/* Layer 3: Faster Tighter Painted Accretion Rings + Chromatic Lensing Halo (1 animated group) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 300 300"
            fill="none"
            className="pointer-events-none absolute w-[278px] h-[262px] animate-sigil-spin-fast"
          >
            {CHROMATIC_LENSING_ARCS.map((arc, i) => (
              <path key={i} d={arc.d} fill={arc.fill} fillOpacity={Math.min(0.92, arc.opacity + 0.14)} />
            ))}
          </svg>

          {/* Layer 4: 6 Chiseled Obsidian Rune Stones with Stretched Solid Motion Trails (1 animated group) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 260"
            fill="none"
            className="pointer-events-none absolute w-[254px] h-[246px] animate-monolith-orbit"
            aria-label={`Scenario progress ${player.scenarioDay} of ${player.scenarioTotalDays} days`}
          >
            <defs>
              <linearGradient id="monolithObsidian" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#2A2438" />
                <stop offset="55%" stopColor="#141020" />
                <stop offset="100%" stopColor="#07050E" />
              </linearGradient>
              <linearGradient id="monolithLitRim" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFE2A8" />
                <stop offset="55%" stopColor="#E0A24A" />
                <stop offset="100%" stopColor="#A855F7" />
              </linearGradient>
            </defs>
            {Array.from({ length: MONOLITH_COUNT }, (_, idx) => {
              const isLit = idx < litMonoliths;
              const deg = -125 + idx * (360 / MONOLITH_COUNT);
              const rad = (deg * Math.PI) / 180;
              const mx = 130 + Math.cos(rad) * 96;
              const my = 130 + Math.sin(rad) * 92;
              const rot = deg + 90;
              return (
                <g key={idx} transform={`translate(${mx.toFixed(1)}, ${my.toFixed(1)}) rotate(${rot.toFixed(1)})`}>
                  {/* Stretched solid motion-trail polygon swept behind & inward */}
                  <polygon
                    points="-6,0 -28,-6 -34,1 -18,9 0,5"
                    fill={isLit ? '#F59E0B' : '#A855F7'}
                    fillOpacity={isLit ? '0.42' : '0.28'}
                  />
                  <polygon
                    points="-4,2 -18,16 -8,22 2,8"
                    fill={isLit ? '#FFE2A8' : '#38BDF8'}
                    fillOpacity={isLit ? '0.32' : '0.18'}
                  />
                  {/* Cast shadow offset down-right */}
                  <polygon points="-7,-9 2,-13 10,-8 8,11 1,14 -8,9" fill="#020106" fillOpacity="0.68" />
                  {/* Chiseled stone slab */}
                  <polygon
                    points="-8,-11 0,-15 8,-10 7,9 0,12 -7,8"
                    fill="url(#monolithObsidian)"
                    stroke={isLit ? 'url(#monolithLitRim)' : '#3E3654'}
                    strokeWidth={isLit ? '1.35' : '1.0'}
                    strokeLinejoin="round"
                  />
                  {/* Top-left warm specular facet */}
                  <polygon
                    points="-8,-11 0,-15 0,-7 -7,-3"
                    fill={isLit ? '#FFE2A8' : '#8A7FA8'}
                    fillOpacity={isLit ? '0.38' : '0.2'}
                  />
                  {isLit ? (
                    <>
                      <polygon points="0,-8 3.5,-1 0,6 -3.5,-1" fill="#A855F7" stroke="#FFE2A8" strokeWidth="0.8" />
                      <polygon points="0,-5 2,-1 0,3 -2,-1" fill="#FFE2A8" />
                      <circle cx="0" cy="-1" r="1.2" fill="#FFF7ED" />
                    </>
                  ) : (
                    <>
                      <path d="M-3,-6 L1,-1 L-2,4 L2,8" stroke="#04020A" strokeWidth="1.3" strokeLinecap="round" />
                      <path d="M2,-7 L0,-3" stroke="#473E63" strokeWidth="0.9" strokeLinecap="round" />
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Layer 5: Static Accretion Framing + Stronger Pulsing Pitch-Black Vertical Void Tear (1 animated group) */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative z-[4] w-[192px] h-[212px] flex items-center justify-center"
          >
            <svg viewBox="0 0 200 220" fill="none" className="w-full h-full">
              <defs>
                <linearGradient id="portalGoldRim" x1="42" y1="26" x2="150" y2="188" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFF7ED" />
                  <stop offset="28%" stopColor="#FFE2A8" />
                  <stop offset="62%" stopColor="#A855F7" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#4C1D95" stopOpacity="0.44" />
                </linearGradient>
                <linearGradient id="portalMagentaRim" x1="158" y1="68" x2="54" y2="188" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#F0ABFC" stopOpacity="0.9" />
                  <stop offset="48%" stopColor="#A855F7" stopOpacity="0.78" />
                  <stop offset="100%" stopColor="#9F1239" stopOpacity="0.54" />
                </linearGradient>
              </defs>

              <path
                d="M100 18C144 20 172 60 169 110C166 162 138 202 98 202C58 200 30 160 32 108C34 58 60 18 100 18ZM101 36C72 36 51 67 50 110C49 152 70 184 100 184C130 184 151 152 150 110C149 67 130 36 101 36Z"
                fill="url(#portalGoldRim)"
                fillOpacity="0.56"
              />
              <path
                d="M98 25C61 28 36 65 37 112C38 135 44 155 56 171C48 153 45 133 46 112C47 70 69 36 102 33C119 32 135 39 147 52C134 34 117 24 98 25Z"
                fill="url(#portalGoldRim)"
              />
              <path
                d="M158 94C162 139 141 182 102 191C84 195 67 188 54 174C68 184 85 188 101 182C134 173 151 135 148 96C147 84 143 73 137 64C148 72 156 83 158 94Z"
                fill="url(#portalMagentaRim)"
              />

              {/* Pulsing Pitch-Black Irregular Vertical Void Tear (#000000) */}
              <g className="animate-void-breathe">
                <path
                  d="M100 22C109 39 124 55 129 77C134 95 144 108 138 126C133 140 128 152 121 168C115 181 106 193 99 198C92 187 83 175 76 159C68 142 59 128 63 111C66 96 68 83 75 68C83 51 92 36 100 22Z"
                  fill="#000000"
                  stroke="#FFE2A8"
                  strokeOpacity="0.68"
                  strokeWidth="1.4"
                />
                <path
                  d="M100 38C108 55 118 73 122 93C126 111 128 125 120 144C114 160 106 173 99 183C91 171 84 157 79 140C74 123 76 107 80 91C84 72 92 55 100 38Z"
                  fill="#000000"
                />
                <path
                  d="M95 31C84 48 74 66 70 86C67 100 63 112 65 125"
                  stroke="#FFF7ED"
                  strokeOpacity="0.86"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path
                  d="M136 104C139 119 133 136 125 154"
                  stroke="#F0ABFC"
                  strokeOpacity="0.78"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* SCULPTED 3D OBSIDIAN & BRONZE "Enter Scenario" SLAB BACKLIT BY PORTAL */}
      <div className="relative z-20 -mt-1 w-[264px] flex flex-col items-center">
        {/* Backlit portal aura directly behind slab (pure gradient, zero blur) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 inset-x-4 h-8"
          style={{
            background:
              'radial-gradient(ellipse 68% 90% at 50% 60%, rgba(224, 162, 74, 0.36), rgba(168, 85, 247, 0.28) 54%, transparent 82%)',
          }}
        />
        {/* Solid down-right cast shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 translate-x-[4px] translate-y-[5px] rounded-[18px] bg-[#030208]/60"
        />
        <button
          type="button"
          onClick={onEnterScenario}
          className="df-scenario-slab relative overflow-visible w-full h-[46px] rounded-[18px] flex flex-col items-center justify-center cursor-pointer active:scale-[0.98] transition-transform"
        >
          {/* 2 solid glossy liquid droplets sitting on the top rim */}
          <svg
            aria-hidden="true"
            viewBox="0 0 264 12"
            fill="none"
            className="pointer-events-none absolute -top-[5px] left-0 w-full h-[12px]"
          >
            {/* Left droplet */}
            <ellipse cx="55.5" cy="7.5" rx="5.2" ry="3.4" fill="#04020A" fillOpacity="0.72" />
            <path d="M50 6.5C50 3.6 52.3 1.4 55 1.4C57.7 1.4 60 3.6 60 6.5C60 8.1 57.8 9 55 9C52.2 9 50 8.1 50 6.5Z" fill="#E0A24A" stroke="#7A4A16" strokeWidth="0.7" />
            <ellipse cx="53.6" cy="4.2" rx="1.7" ry="1" fill="#FFF7ED" />
            {/* Right droplet */}
            <ellipse cx="206.5" cy="7.5" rx="4.2" ry="2.8" fill="#04020A" fillOpacity="0.72" />
            <path d="M202 6.6C202 4.3 203.9 2.5 206 2.5C208.1 2.5 210 4.3 210 6.6C210 7.9 208.2 8.7 206 8.7C203.8 8.7 202 7.9 202 6.6Z" fill="#A855F7" stroke="#4C1D95" strokeWidth="0.7" />
            <ellipse cx="204.9" cy="4.8" rx="1.3" ry="0.8" fill="#FFF7ED" />
          </svg>

          {/* Subtle top-left bevel sheen */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[1px] inset-x-4 h-[14px] rounded-t-[16px]"
            style={{
              background:
                'linear-gradient(180deg, rgba(255, 247, 237, 0.16) 0%, rgba(255, 226, 168, 0.04) 68%, transparent 100%)',
            }}
          />

          <span
            className="rpg-display-font relative z-10 text-[15.5px] font-black tracking-[0.05em] text-[#110C02]"
            style={{ textShadow: '0 1px 0 rgba(255, 255, 255, 0.45)' }}
          >
            Enter Scenario
          </span>

          {/* Dark obsidian carved inset groove with solar glint (1 animated element) */}
          <span
            aria-hidden="true"
            className="relative z-10 mt-1 w-32 h-[3.5px] rounded-full bg-[#3A2203]/45 p-[0.5px] flex items-center justify-center"
          >
            <span className="animate-seam-pulse w-full h-full rounded-full bg-gradient-to-r from-[#78350F] via-[#FFFBEB] to-[#78350F]" />
          </span>
        </button>
      </div>
    </section>
  );
};
