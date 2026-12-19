import React from 'react';
import { getNextRankThreshold, getRankTierInfo, type PlayerState } from '../gameState';

interface BlackHoleHeroProps {
  player: PlayerState;
  onEnterArena: () => void;
}

export const DuelGateHero: React.FC<BlackHoleHeroProps> = ({ player, onEnterArena }) => {
  const rankInfo = getRankTierInfo(player.rank);
  const nextThreshold =
    player.rank === 'ASCENDED' ? null : getNextRankThreshold(player.rank, player.rp);
  const rpRatio = nextThreshold ? Math.max(0.04, nextThreshold.progressRatio) : 1;

  return (
    <section
      aria-label="Arena Duel Gate"
      data-testid="duel-gate-hero"
      className="rpg-contain relative flex-1 min-h-0 flex flex-col justify-center overflow-hidden"
    >
      <div className="apple-card relative w-full h-full rounded-[28px] px-4 py-3.5 flex flex-col justify-between overflow-hidden">
        {/* Top Season & Rank RP Header */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="rounded-full px-3 py-1 bg-[#16121A]/85 border border-white/12 text-[11px] font-bold text-[#F5B94A] tabular-nums">
            Season {player.seasonNumber} • Day {player.seasonDay}/{player.seasonTotalDays}
          </span>
          <span className="rounded-full px-3 py-1 bg-[#16121A]/85 border border-white/12 text-[11px] font-bold text-[#FF8FA3] tabular-nums">
            Streak x{player.streak}
          </span>
        </div>

        {/* Center Crossed Greatswords + Glowing Ember Gate 2D SVG Artwork */}
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center my-1">
          <svg
            viewBox="0 0 280 142"
            fill="none"
            className="w-full max-w-[250px] h-full max-h-[132px]"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="duelGateEmber" cx="50%" cy="54%" r="50%">
                <stop offset="0%" stopColor="#FFD479" stopOpacity="0.96" />
                <stop offset="44%" stopColor="#FF5C7A" stopOpacity="0.72" />
                <stop offset="82%" stopColor="#6E3B78" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#141117" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="duelSwordBladeL" x1="58" y1="18" x2="188" y2="118" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF6E9" />
                <stop offset="0.52" stopColor="#D7E3F4" />
                <stop offset="100%" stopColor="#7C8BA6" />
              </linearGradient>
              <linearGradient id="duelSwordBladeR" x1="222" y1="18" x2="92" y2="118" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF6E9" />
                <stop offset="0.52" stopColor="#FFE1A3" />
                <stop offset="100%" stopColor="#D4842A" />
              </linearGradient>
              <linearGradient id="duelGateStone" x1="94" y1="16" x2="186" y2="128" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4A3858" />
                <stop offset="100%" stopColor="#231B2C" />
              </linearGradient>
            </defs>

            {/* Tabletop shadow + ember bloom */}
            <ellipse cx="140" cy="128" rx="92" ry="10" fill="#0C0910" fillOpacity="0.88" />
            <circle cx="140" cy="68" r="64" fill="url(#duelGateEmber)" />

            {/* Ember Gate Arch */}
            <path
              d="M84 122V56C84 28 109 14 140 14C171 14 196 28 196 56V122H174V58C174 42 159 34 140 34C121 34 106 42 106 58V122H84Z"
              fill="url(#duelGateStone)"
              stroke="#141117"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <rect x="74" y="116" width="132" height="12" rx="6" fill="#2F233A" stroke="#141117" strokeWidth="2.6" />
            <path d="M110 116V59C110 44 123 36 140 36C157 36 170 44 170 59V116Z" fill="#1C1222" stroke="#F5B94A" strokeWidth="2" />

            {/* Glowing Ember Flame Core inside Gate */}
            <path
              d="M140 46C152 58 156 70 151 86C148 97 143 104 140 109C137 104 132 97 129 86C124 70 128 58 140 46Z"
              fill="#F5B94A"
              stroke="#141117"
              strokeWidth="2.2"
            />
            <path
              d="M140 59C146 66 147 73 145 83C143 90 141 94 140 98C139 94 137 90 135 83C133 73 134 66 140 59Z"
              fill="#FFF6E9"
            />

            {/* Crossed Greatsword Left */}
            <g transform="rotate(-38 140 72)">
              <path
                d="M133 14L140 4L147 14V92H133V14Z"
                fill="url(#duelSwordBladeL)"
                stroke="#141117"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path d="M140 14V88" stroke="#141117" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
              <rect x="122" y="90" width="36" height="8" rx="4" fill="#F5B94A" stroke="#141117" strokeWidth="2.4" />
              <rect x="135" y="98" width="10" height="18" rx="3" fill="#4A2738" stroke="#141117" strokeWidth="2.4" />
              <circle cx="140" cy="120" r="6" fill="#FFD479" stroke="#141117" strokeWidth="2.4" />
            </g>

            {/* Crossed Greatsword Right */}
            <g transform="rotate(38 140 72)">
              <path
                d="M133 14L140 4L147 14V92H133V14Z"
                fill="url(#duelSwordBladeR)"
                stroke="#141117"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path d="M140 14V88" stroke="#8C4B12" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
              <rect x="122" y="90" width="36" height="8" rx="4" fill="#FF5C7A" stroke="#141117" strokeWidth="2.4" />
              <rect x="135" y="98" width="10" height="18" rx="3" fill="#2A1C33" stroke="#141117" strokeWidth="2.4" />
              <circle cx="140" cy="120" r="6" fill="#F5B94A" stroke="#141117" strokeWidth="2.4" />
            </g>

            {/* Center Emblem Gem */}
            <polygon
              points="140,62 150,72 140,82 130,72"
              fill="#FF5C7A"
              stroke="#141117"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <polygon points="140,65 144,72 140,72 136,72" fill="#FFF6E9" />
          </svg>
        </div>

        {/* Title, Ranked Rewards Copy, Liquid RP Progress Bar & Golden CTA */}
        <div className="relative z-10 flex flex-col gap-2.5">
          <div className="text-center">
            <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-[#FFF6E9]">
              Arena Duel
            </h1>
            <p className="mt-0.5 text-[12px] font-semibold text-white/65">
              Ranked 1v1 • Win +25 RP • Loss -15 RP
            </p>
          </div>

          {/* Liquid RP Progress Bar */}
          <div className="rounded-2xl bg-[#16121A]/85 border border-white/10 px-3 py-2 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="text-[#2BE0C8] truncate">{rankInfo.title}</span>
              <span className="text-[#F5B94A] tabular-nums shrink-0">
                {nextThreshold
                  ? `${player.rp} / ${nextThreshold.nextFloor} RP to ${nextThreshold.nextTitle}`
                  : `${player.rp} RP • Pantheon Eternal`}
              </span>
            </div>
            <div className="relative h-2.5 w-full rounded-full bg-[#0E0B12] p-[1.5px] overflow-hidden">
              <div
                className="rpg-bar-fill h-full w-full rounded-full bg-gradient-to-r from-[#2BE07A] via-[#F5B94A] to-[#FF5C7A]"
                style={{ transform: `scaleX(${rpRatio})` }}
              />
            </div>
          </div>

          <button
            type="button"
            data-testid="enter-arena-hero-btn"
            onClick={onEnterArena}
            className="w-full h-[48px] rounded-full flex items-center justify-center gap-2 text-[15px] font-extrabold text-[#1A1104] cursor-pointer active:scale-[0.98] transition-transform border-t border-white/65 border-b-[3px] border-[#9A5B0A]"
            style={{
              background: 'linear-gradient(180deg, #FFE08A 0%, #F5B94A 62%, #E29B25 100%)',
              boxShadow: '3px 5px 0 rgba(10, 6, 14, 0.72)',
            }}
          >
            <span>Enter Arena</span>
          </button>
        </div>
      </div>
    </section>
  );
};

export const BlackHoleHero = DuelGateHero;
