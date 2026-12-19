import React, { useId, useState } from 'react';
import { PlayerMascotPortraitSvg, VexBossCrestSvg } from '../icons';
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
  className?: string;
}

const TOTAL_SEGMENTS = 12;
const SEGMENT_INDICES = Array.from({ length: TOTAL_SEGMENTS }, (_, idx) => idx);

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
): string {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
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

  const safePhoto = !imgFailed && photoUrl ? photoUrl : null;
  const avatarInsetPx = Math.round(sizePx * 0.145);

  const getSegmentStroke = (idx: number): string => {
    if (hitFlash) return idx % 2 === 0 ? '#FFF6E9' : '#FF5C7A';
    if (healFlash) return idx % 2 === 0 ? '#2BE07A' : '#F5B94A';
    if (isDanger) return idx % 2 === 0 ? '#FF5C7A' : '#F5B94A';
    if (isOpp) {
      return idx < 4 ? '#FFD479' : idx < 8 ? '#F5B94A' : '#FF5C7A';
    }
    return idx < 6 ? '#2BE0C8' : '#2BE07A';
  };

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

      {/* Ring + Avatar Circle */}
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
            boxShadow: '2px 4px 0 rgba(10, 6, 14, 0.78)',
          }}
        />

        {/* 12 Curved Radial HP Segments */}
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className="relative z-10 w-full h-full overflow-visible"
          aria-label={`${isOpp ? 'Opponent' : 'Player'} Vessel HP ${clampedHp} of ${safeMax}`}
        >
          <defs>
            <linearGradient id={`ringHeal-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2BE07A" />
              <stop offset="100%" stopColor="#F5B94A" />
            </linearGradient>
          </defs>

          <g data-testid={isOpp ? 'opp-core-segments' : 'player-core-segments'}>
            {SEGMENT_INDICES.map((segIdx) => {
              const startAngle = segIdx * 30 + 3.5;
              const endAngle = (segIdx + 1) * 30 - 3.5;
              const d = describeArc(32, 32, 27, startAngle, endAngle);
              const isFilled = segIdx < fullCount || (segIdx === fullCount && filledFloat - fullCount > 0.25);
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
                  {/* Recessed empty track slot */}
                  <path
                    d={d}
                    stroke="#1D1623"
                    strokeWidth="4.8"
                    strokeLinecap="round"
                  />
                  {/* Active or Just-Lost HP Segment */}
                  {(isFilled || isJustLost) && (
                    <path
                      d={d}
                      stroke={
                        isJustLost
                          ? '#FFF6E9'
                          : healFlash
                            ? `url(#ringHeal-${uid})`
                            : getSegmentStroke(segIdx)
                      }
                      strokeWidth={isJustLost ? '5.2' : '4.2'}
                      strokeLinecap="round"
                      style={{
                        transition: 'stroke 220ms ease, opacity 220ms ease',
                      }}
                    />
                  )}
                </g>
              );
            })}
          </g>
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
