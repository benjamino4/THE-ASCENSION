import React from 'react';
import type { PlayerState } from '../gameState';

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

export const BlackHoleHero: React.FC<BlackHoleHeroProps> = ({ player, onEnterScenario }) => {
  const titleText = formatScenarioTitle(player.scenarioTitle);
  const progressRatio = Math.max(
    0,
    Math.min(1, player.scenarioDay / Math.max(1, player.scenarioTotalDays)),
  );

  return (
    <section
      aria-label="Active Scenario"
      className="rpg-contain relative flex-1 min-h-0 flex flex-col justify-center py-1 overflow-hidden"
    >
      {/* Warm Modern Collectible Scenario Card */}
      <div
        className="relative w-full h-full max-h-[372px] rounded-[26px] p-3.5 flex flex-col justify-between overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 22% 16%, rgba(245, 185, 74, 0.2), transparent 52%), radial-gradient(circle at 82% 84%, rgba(242, 107, 122, 0.16), transparent 54%), linear-gradient(168deg, #2B2134 0%, #211929 56%, #18131E 100%)',
          border: '1.5px solid rgba(255, 246, 233, 0.16)',
          boxShadow:
            'inset 1px 1.5px 0 rgba(255, 246, 233, 0.22), inset -1px -1.5px 0 rgba(12, 9, 16, 0.72), 4px 6px 0 rgba(12, 9, 16, 0.9)',
        }}
      >
        {/* Subtle paper grain overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[26px] opacity-60"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, rgba(255, 246, 233, 0.025) 0px, rgba(255, 246, 233, 0.025) 1px, transparent 1px, transparent 5px)',
          }}
        />

        {/* Top Badges & Title */}
        <div className="relative z-10 flex flex-col items-center text-center gap-1.5">
          <div className="flex items-center justify-center gap-2">
            <span className="rounded-full px-2.5 py-0.5 bg-[#3B261C] border border-[#FFD479]/55 text-[10px] font-black text-[#FFD479] tabular-nums">
              Day {player.scenarioDay} / {player.scenarioTotalDays}
            </span>
            <span className="rounded-full px-2.5 py-0.5 bg-[#1B1422] border border-[#FFF6E9]/14 text-[10px] font-bold text-[#D9CCE6] tabular-nums">
              {player.watchers} Watchers
            </span>
          </div>

          <h1
            className="rpg-display-font text-[23px] leading-tight font-black tracking-[0.01em] text-[#FFF6E9]"
            style={{ textShadow: '0 2px 0 #141117' }}
          >
            {titleText}
          </h1>

          <div className="df-rule-capsule rounded-full inline-flex items-center gap-1.5 px-3 py-1">
            <span className="text-[10.5px] font-bold text-[#B8A9C9]">Hidden Rule:</span>
            <span className="text-[11px] font-black text-[#FFD479]">
              {player.hiddenRuleRevealed ? player.hiddenRuleText : '???'}
            </span>
          </div>
        </div>

        {/* Friendly Drawn Warm Gate / Rift Illustration */}
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center my-1">
          <svg
            viewBox="0 0 280 156"
            fill="none"
            className="w-full max-w-[260px] h-full max-h-[148px]"
            aria-label={`Scenario progress ${player.scenarioDay} of ${player.scenarioTotalDays} days`}
          >
            <defs>
              <radialGradient id="warmGateGlow" cx="50%" cy="52%" r="50%">
                <stop offset="0%" stopColor="#FFD479" stopOpacity="0.95" />
                <stop offset="42%" stopColor="#F26B7A" stopOpacity="0.82" />
                <stop offset="78%" stopColor="#8B5CF6" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#1B1422" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="warmGateArch" x1="64" y1="16" x2="216" y2="140" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#5C446B" />
                <stop offset="48%" stopColor="#3B2B47" />
                <stop offset="100%" stopColor="#231C2A" />
              </linearGradient>
              <linearGradient id="warmGateGold" x1="90" y1="18" x2="190" y2="132" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF6E9" />
                <stop offset="0.42" stopColor="#FFD479" />
                <stop offset="100%" stopColor="#C77624" />
              </linearGradient>
            </defs>

            {/* Ground Pedestal Shadow */}
            <ellipse cx="140" cy="138" rx="98" ry="12" fill="#141117" fillOpacity="0.88" />
            {/* Radiant Warm Sunset Bloom */}
            <circle cx="140" cy="76" r="70" fill="url(#warmGateGlow)" />

            {/* Warm Stepped Stone Threshold */}
            <rect x="44" y="128" width="192" height="12" rx="6" fill="#2A2033" stroke="#141117" strokeWidth="2.5" />
            <rect x="64" y="118" width="152" height="12" rx="5" fill="#3B2E48" stroke="#141117" strokeWidth="2.5" />
            <path d="M68 120H210" stroke="#FFF6E9" strokeOpacity="0.28" strokeWidth="1.5" strokeLinecap="round" />

            {/* Left & Right Carved Stone Pillars */}
            <rect x="68" y="42" width="26" height="78" rx="7" fill="url(#warmGateArch)" stroke="#141117" strokeWidth="2.8" />
            <rect x="186" y="42" width="26" height="78" rx="7" fill="url(#warmGateArch)" stroke="#141117" strokeWidth="2.8" />
            <path d="M74 46V112" stroke="#FFF6E9" strokeOpacity="0.25" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M192 46V112" stroke="#FFF6E9" strokeOpacity="0.2" strokeWidth="1.6" strokeLinecap="round" />

            {/* Crowned Crimson Gate Arch */}
            <path
              d="M64 48C64 21 98 10 140 10C182 10 216 21 216 48V56H190V48C190 34 168 27 140 27C112 27 90 34 90 48V56H64V48Z"
              fill="url(#warmGateArch)"
              stroke="#141117"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Top Keystone Crest */}
            <polygon points="140,4 152,18 140,32 128,18" fill="url(#warmGateGold)" stroke="#141117" strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="140,7 140,18 131,18" fill="#FFF6E9" />

            {/* Inner Warm Rift Core */}
            <path
              d="M96 118V54C96 39 115 31 140 31C165 31 184 39 184 54V118Z"
              fill="#1E1324"
              stroke="url(#warmGateGold)"
              strokeWidth="2.5"
            />
            <ellipse cx="140" cy="76" rx="28" ry="34" fill="#F26B7A" fillOpacity="0.28" stroke="#FFD479" strokeOpacity="0.55" strokeWidth="1.5" />
            <path
              d="M140 46C151 58 156 68 152 84C149 95 144 104 140 110C136 104 131 95 128 84C124 68 129 58 140 46Z"
              fill="#FFD479"
              stroke="#141117"
              strokeWidth="2"
              className="animate-void-breathe"
            />
            <path
              d="M140 57C145 64 147 71 145 81C143 88 141 93 140 97C139 93 137 88 135 81C133 71 135 64 140 57Z"
              fill="#FFF6E9"
            />

            {/* Two Warm Floating Sparks (Pure transform/opacity) */}
            <g className="animate-ember-mote">
              <polygon points="44,44 48,50 44,56 40,50" fill="#FFD479" stroke="#141117" strokeWidth="1.3" />
              <polygon points="236,36 240,42 236,48 232,42" fill="#FF8FA3" stroke="#141117" strokeWidth="1.3" />
            </g>
          </svg>
        </div>

        {/* Scenario Progress Strip + Warm Gold CTA */}
        <div className="relative z-10 flex flex-col gap-2">
          <div className="w-full h-[7px] rounded-full bg-[#141117] p-[1px] overflow-hidden">
            <div
              className="h-full w-full rounded-full bg-gradient-to-r from-[#F5B94A] via-[#FFD479] to-[#F26B7A]"
              style={{
                transform: `scaleX(${Math.max(0.08, progressRatio)})`,
                transformOrigin: 'left center',
              }}
            />
          </div>

          <button
            type="button"
            onClick={onEnterScenario}
            className="df-scenario-slab w-full h-[44px] rounded-full flex items-center justify-center gap-2 cursor-pointer active:scale-[0.985] transition-transform"
          >
            <span
              className="rpg-display-font text-[15px] font-black tracking-[0.03em] text-[#24160A]"
              style={{ textShadow: '0 1px 0 rgba(255, 246, 233, 0.48)' }}
            >
              Enter Scenario
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
