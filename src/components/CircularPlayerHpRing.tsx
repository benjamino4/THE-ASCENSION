import React, { useId, useState } from 'react';
import { PlayerMascotPortraitSvg, RankCrestShield, VexBossCrestSvg } from '../icons';
import type { PlayerRank } from '../gameState';

export interface CircularPlayerHpRingProps {
  hp: number;
  maxHp: number;
  side: 'opponent' | 'player';
  shield?: number;
  awakened?: boolean;
  hitFlash?: boolean;
  coreDelta?: number;
  healFlash?: boolean;
  photoUrl?: string | null;
  isBot?: boolean;
  rank?: PlayerRank | string;
  sizePx?: number;
  showLabelPill?: boolean;
  showRankSticker?: boolean;
  className?: string;
}

const TOTAL_SEGMENTS = 12;
const SEGMENT_INDICES = Array.from({ length: TOTAL_SEGMENTS }, (_, idx) => idx);
const RING_RADIUS = 27;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export const CircularPlayerHpRing: React.FC<CircularPlayerHpRingProps> = ({
  hp,
  maxHp,
  side,
  shield = 0,
  awakened = false,
  hitFlash = false,
  coreDelta = 0,
  healFlash = false,
  photoUrl,
  isBot = false,
  rank = 'E',
  sizePx = 56,
  showLabelPill = true,
  showRankSticker = false,
  className = '',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [imgFailed, setImgFailed] = useState(false);

  const safeMax = Math.max(1, maxHp);
  const clampedHp = Math.max(0, Math.min(safeMax, hp));
  const pct = Math.max(0, Math.min(1, clampedHp / safeMax));
  const isOpp = side === 'opponent';
  const isDanger = clampedHp > 0 && (awakened || clampedHp <= 3 || pct <= 0.25);

  const filledFloat = pct * TOTAL_SEGMENTS;
  const fullCount = Math.floor(filledFloat + 0.0001);
  const lostCount =
    hitFlash && coreDelta > 0
      ? Math.max(1, Math.round((coreDelta / safeMax) * TOTAL_SEGMENTS))
      : 0;

  const dashOffset = RING_CIRCUMFERENCE * (1 - pct);
  const meniscusPoint = polarToCartesian(32, 32, RING_RADIUS, pct * 360);
  const safePhoto = !imgFailed && photoUrl ? photoUrl : null;
  const avatarInsetPx = Math.round(sizePx * 0.16);

  const liquidStroke = hitFlash
    ? '#FF8FA3'
    : healFlash
      ? `url(#ringHeal-${uid})`
      : isDanger
        ? `url(#ringDanger-${uid})`
        : isOpp
          ? `url(#ringOpp-${uid})`
          : `url(#ringPlayer-${uid})`;

  return (
    <div
      data-testid={isOpp ? 'opp-core-conduit' : 'player-core-conduit'}
      data-core-hp={`${clampedHp}/${safeMax}`}
      className={`relative inline-flex flex-col items-center shrink-0 select-none ${
        hitFlash ? 'animate-hit-flash' : ''
      } ${className}`}
    >
      {/* Floating Damage / Heal Delta */}
      {hitFlash && coreDelta > 0 && (
        <span
          data-testid="core-damage-pill"
          className="animate-hp-delta-float pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 z-40 rounded-full px-1.5 py-[1px] bg-[#6E2233] border border-[#FF8FA3] text-[8px] font-black text-[#FFF6E9] whitespace-nowrap tabular-nums"
        >
          -{coreDelta} HP
        </span>
      )}
      {healFlash && (
        <span className="animate-hp-delta-float pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 z-40 rounded-full px-1.5 py-[1px] bg-[#134E34] border border-[#2BE07A] text-[8px] font-black text-[#FFF6E9] whitespace-nowrap tabular-nums">
          +PLAYER HP
        </span>
      )}

      {/* Continuous Liquid-Glass Ring + Avatar Medallion */}
      <div
        className={`relative flex items-center justify-center rounded-full ${
          isDanger && !hitFlash ? 'animate-hp-ring-danger' : ''
        }`}
        style={{
          width: sizePx,
          height: sizePx,
        }}
      >
        {/* Solid warm circular shadow base */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[2px] rounded-full bg-[#120E17]"
          style={{
            boxShadow: '2px 4px 0 rgba(10, 6, 14, 0.82)',
          }}
        />

        <svg
          viewBox="0 0 64 64"
          fill="none"
          className="relative z-10 w-full h-full overflow-visible"
          aria-label={`${isOpp ? 'Opponent' : 'Player'} Vessel HP ${clampedHp} of ${safeMax}`}
        >
          <defs>
            <linearGradient id={`ringPlayer-${uid}`} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3DDC97" />
              <stop offset="55%" stopColor="#2BE0C8" />
              <stop offset="100%" stopColor="#6BCBEF" />
            </linearGradient>
            <linearGradient id={`ringOpp-${uid}`} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFD479" />
              <stop offset="52%" stopColor="#F5B94A" />
              <stop offset="100%" stopColor="#FF5C7A" />
            </linearGradient>
            <linearGradient id={`ringDanger-${uid}`} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF8FA3" />
              <stop offset="55%" stopColor="#FF5C7A" />
              <stop offset="100%" stopColor="#F5B94A" />
            </linearGradient>
            <linearGradient id={`ringHeal-${uid}`} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="50%" stopColor="#2BE07A" />
              <stop offset="100%" stopColor="#FFD479" />
            </linearGradient>
          </defs>

          {/* Outer recessed dark liquid trench */}
          <circle
            cx="32"
            cy="32"
            r={RING_RADIUS}
            stroke="#1B1422"
            strokeWidth="6.4"
          />
          <circle
            cx="32"
            cy="32"
            r={RING_RADIUS}
            stroke="#0C0811"
            strokeWidth="4.6"
          />

          {/* Subtle wet inner glass highlight */}
          <circle
            cx="32"
            cy="32"
            r={RING_RADIUS + 2.4}
            stroke="#FFF6E9"
            strokeOpacity="0.16"
            strokeWidth="0.7"
          />

          {/* Smooth Clockwise Continuous Liquid Fill */}
          {pct > 0 && (
            <g transform="rotate(-90 32 32)">
              <circle
                cx="32"
                cy="32"
                r={RING_RADIUS}
                stroke={liquidStroke}
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                style={{
                  transition: 'stroke-dashoffset 280ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </g>
          )}

          {/* Subtle divider notches + semantic segment state metadata */}
          <g data-testid={isOpp ? 'opp-core-segments' : 'player-core-segments'}>
            {SEGMENT_INDICES.map((segIdx) => {
              const angle = segIdx * 30;
              const inner = polarToCartesian(32, 32, RING_RADIUS - 2.3, angle);
              const outer = polarToCartesian(32, 32, RING_RADIUS + 2.3, angle);
              const isFilled =
                segIdx < fullCount || (segIdx === fullCount && filledFloat - fullCount > 0.25);
              const isJustLost =
                hitFlash &&
                lostCount > 0 &&
                segIdx >= fullCount &&
                segIdx < fullCount + lostCount;

              return (
                <g
                  key={segIdx}
                  data-segment-state={isFilled ? 'filled' : isJustLost ? 'flashing' : 'empty'}
                >
                  <line
                    x1={inner.x.toFixed(2)}
                    y1={inner.y.toFixed(2)}
                    x2={outer.x.toFixed(2)}
                    y2={outer.y.toFixed(2)}
                    stroke={isJustLost ? '#FFF6E9' : '#120D18'}
                    strokeOpacity={isJustLost ? 0.95 : 0.72}
                    strokeWidth={isJustLost ? '1.8' : '1.05'}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </g>

          {/* Specular liquid micro-bubbles inside filled arc */}
          {pct > 0.3 && (
            <>
              <circle cx="48" cy="11" r="0.95" fill="#FFF6E9" fillOpacity="0.68" />
              <circle cx="57" cy="27" r="0.75" fill="#FFF6E9" fillOpacity="0.52" />
            </>
          )}

          {/* Glowing Liquid Meniscus Tip */}
          {pct > 0.04 && pct < 0.99 && (
            <circle
              cx={meniscusPoint.x}
              cy={meniscusPoint.y}
              r="2.4"
              fill="#FFF6E9"
              stroke={isOpp ? '#F5B94A' : '#2BE0C8'}
              strokeWidth="0.9"
            />
          )}
        </svg>

        {/* Avatar Medallion Center */}
        <div
          className="absolute z-20 rounded-full overflow-hidden flex items-center justify-center border border-white/15"
          style={{
            inset: avatarInsetPx,
            background: isOpp
              ? 'radial-gradient(circle at 35% 30%, #4A2233 0%, #1C1521 82%)'
              : 'radial-gradient(circle at 35% 30%, #1E4443 0%, #171822 82%)',
            boxShadow: 'inset 0 2px 3px rgba(10, 6, 14, 0.72)',
          }}
        >
          {safePhoto ? (
            <img
              src={safePhoto}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={() => setImgFailed(true)}
            />
          ) : isOpp && isBot ? (
            <VexBossCrestSvg className="w-[74%] h-[74%]" />
          ) : (
            <PlayerMascotPortraitSvg rank={String(rank)} className="w-full h-full" />
          )}
        </div>

        {/* Small Rank Crest Sticker */}
        {showRankSticker && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-0.5 -right-0.5 z-30 w-4 h-4 rounded-full bg-[#18121E] border border-[#FFD479]/65 flex items-center justify-center"
            style={{ boxShadow: '0 1.5px 0 #100C14' }}
          >
            <RankCrestShield rank={rank} className="w-3 h-3" />
          </span>
        )}
      </div>

      {/* Crisp "12/12 HP" Player Vessel HP Pill + Ward */}
      {showLabelPill && (
        <div className="-mt-2 relative z-30 flex items-center gap-1">
          <span
            className={`rounded-full px-1.5 py-[1.5px] text-[8px] font-black tabular-nums leading-none whitespace-nowrap border ${
              isDanger
                ? 'bg-[#5A1E2B] border-[#FF5C7A] text-[#FFF6E9]'
                : isOpp
                  ? 'bg-[#2A1D29] border-[#F5B94A]/70 text-[#FFF6E9]'
                  : 'bg-[#17282A] border-[#2BE0C8]/75 text-[#FFF6E9]'
            }`}
            style={{ boxShadow: '0 2px 0 rgba(10, 6, 14, 0.85)' }}
          >
            {clampedHp}/{safeMax} HP
          </span>
          {shield > 0 && (
            <span
              className="rounded-full px-1 py-[1.5px] bg-[#16344A] border border-[#6BCBEF] text-[7.5px] font-black text-[#E0F2FE] tabular-nums leading-none"
              style={{ boxShadow: '0 2px 0 rgba(10, 6, 14, 0.85)' }}
            >
              +{shield}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
