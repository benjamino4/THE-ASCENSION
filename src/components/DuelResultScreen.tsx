import React, { useEffect, useId, useState } from 'react';
import type { ArenaCard, ColiseumDuelState } from '../arenaEngine';
import { getRankTierInfo, type PlayerState } from '../gameState';
import {
  AscendedEngravedWatermarkSvg,
  CloseRuneIcon,
  CoreCoinIcon,
  HammerSolidIcon,
  HeartSolidIcon,
  RankCrestShield,
  ShieldSolidIcon,
  SkullSolidIcon,
  TrophySolidIcon,
  VexBossCrestSvg,
} from '../icons';
import { RpgCard } from './RpgCard';
import { ShockwaveBurst } from './ShockwaveFx';

export interface DuelResultScreenProps {
  duel: ColiseumDuelState;
  postPlayer: PlayerState;
  bestCard?: ArenaCard;
  isVictory: boolean;
  isDraw: boolean;
  isFinalTrial: boolean;
  is2v2: boolean;
  coresEarned: number;
  rpSigned: string;
  winRatePct: number;
  summaryCards: ArenaCard[];
  bestCardRadialGlow: string;
  sovereignsEchoEquipped: boolean;
  onAriseExtract: () => void;
  onShare: () => void;
  onRetry: () => void;
  onClose: () => void;
}

/**
 * Pure 2D Sculpted Result Crest:
 * - VICTORY: Crowned sun-blade sigil with thick beveled gold layers, molten core, orbital rune ring, specular highlight.
 * - DEFEAT: Shattered-crown cracked obsidian sigil with split halves, cold rim light, hollow core.
 */
const SculptedResultCrest: React.FC<{
  outcome: 'VICTORY' | 'DRAW' | 'DEFEAT';
  className?: string;
}> = ({ outcome, className = 'w-14 h-14' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  if (outcome === 'VICTORY') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`vc-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="32%" stopColor="#FFD479" />
            <stop offset="68%" stopColor="#F5B94A" />
            <stop offset="100%" stopColor="#8C5B14" />
          </linearGradient>
          <radialGradient id={`vc-core-${uid}`} cx="42%" cy="38%" r="58%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="42%" stopColor="#FFD479" />
            <stop offset="82%" stopColor="#F26B7A" />
            <stop offset="100%" stopColor="#9E2A3B" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="59" rx="18" ry="3.5" fill="rgba(18, 10, 22, 0.72)" />
        <g transform="rotate(-14 32 34)">
          <path
            d="M 6.5 34 A 25.5 10.5 0 0 1 51 27"
            fill="none"
            stroke={`url(#vc-gold-${uid})`}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 57.5 34 A 25.5 10.5 0 0 1 13 41"
            fill="none"
            stroke={`url(#vc-gold-${uid})`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="52.5" cy="27.5" r="1.6" fill="#FFF6E9" />
          <circle cx="11.5" cy="40.5" r="1.4" fill="#FFD479" />
        </g>
        <polygon
          points="8,24 19,18 25,28 32,8 39,28 45,18 56,24 47,42 32,56 17,42"
          fill="#4F300D"
          transform="translate(1 2)"
        />
        <polygon
          points="8,24 19,18 25,28 32,8 39,28 45,18 56,24 47,42 32,56 17,42"
          fill={`url(#vc-gold-${uid})`}
          stroke="#FFF6E9"
          strokeWidth="1.2"
        />
        <polygon points="18,27 32,16 46,27 41,42 32,50 23,42" fill="#2B1C30" stroke="#8C5B14" strokeWidth="1.2" />
        <polygon points="32,15 36,30 32,48 28,30" fill={`url(#vc-core-${uid})`} />
        <polygon points="24,30 32,27 40,30 32,33" fill="#FFF6E9" />
        <polygon points="12,24 19,19 23,27 16,30" fill="#FFF6E9" fillOpacity="0.6" />
        <circle cx="32" cy="11" r="2.2" fill="#FFF6E9" />
      </svg>
    );
  }

  if (outcome === 'DRAW') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="58" rx="16" ry="3" fill="rgba(14, 10, 18, 0.72)" />
        <polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#1C2230" stroke="#6BCBEF" strokeWidth="2" />
        <polygon points="32,14 46,23 46,41 32,50 18,41 18,23" fill="#242B3B" stroke="#FFF6E9" strokeWidth="1" />
        <rect x="23" y="29" width="18" height="3" rx="1" fill="#6BCBEF" />
        <rect x="23" y="35" width="18" height="3" rx="1" fill="#FFD479" />
      </svg>
    );
  }

  // DEFEAT: Shattered-crown warm plum-obsidian sigil
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`df-obs-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5C4E68" />
          <stop offset="45%" stopColor="#2A2033" />
          <stop offset="100%" stopColor="#141117" />
        </linearGradient>
        <linearGradient id={`df-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF6E9" />
          <stop offset="55%" stopColor="#B8A9C9" />
          <stop offset="100%" stopColor="#F26B7A" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="59" rx="17" ry="3.2" fill="rgba(12, 8, 14, 0.86)" />
      <g transform="translate(-1.5 1.5) rotate(-4 24 32)">
        <polygon
          points="12,24 22,16 28,26 30,10 31,28 28,36 31,45 27,54 16,42"
          fill={`url(#df-obs-${uid})`}
          stroke={`url(#df-rim-${uid})`}
          strokeWidth="1.2"
        />
        <polygon points="15,24 22,18 24,25 18,28" fill="#FFF6E9" fillOpacity="0.32" />
      </g>
      <g transform="translate(2 2) rotate(5 40 32)">
        <polygon
          points="35,13 39,26 45,17 53,24 48,42 35,54 33,44 36,35 33,27"
          fill={`url(#df-obs-${uid})`}
          stroke="#F26B7A"
          strokeWidth="1.2"
        />
        <polygon points="36,16 40,25 46,20" fill="#B8A9C9" fillOpacity="0.24" />
      </g>
      <polygon points="31,20 34,27 30,36 34,45 31,51 29,44 32,35 29,28" fill="#9E2A3B" fillOpacity="0.82" />
      <line x1="31" y1="21" x2="32" y2="50" stroke="#FF8FA3" strokeWidth="1" strokeOpacity="0.7" />
    </svg>
  );
};

/**
 * Pure 2D Liquid-in-Glass Panel Wrapper (ZERO blur, ZERO backdrop-filter).
 * Features wet meniscus rim, drifting solid caustic blobs (0.16-0.20 opacity),
 * upper-third curved gloss polygon, chromatic edges, and 2 tiny specular droplets.
 */
const LiquidGlassPanel: React.FC<{
  tone: 'victory' | 'defeat' | 'neutral';
  caustics?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ tone, caustics = false, className = '', children }) => {
  const toneClass =
    tone === 'victory'
      ? 'liq-glass-victory'
      : tone === 'defeat'
        ? 'liq-glass-defeat'
        : '';

  return (
    <div className={`liq-glass-panel ${toneClass} rounded-[18px] ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 320 44"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <path
          d="M0,0 L320,0 L320,11 Q176,20 0,14 Z"
          fill="#FFF6E9"
          fillOpacity={tone === 'victory' ? '0.09' : '0.05'}
        />
        <ellipse cx="14" cy="4.5" rx="5" ry="1.4" fill="#FFF6E9" fillOpacity="0.58" />
        <circle cx="25" cy="4.8" r="1.3" fill="#FFD479" fillOpacity="0.65" />
      </svg>

      {caustics && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span
            className="liq-caustic-a absolute -left-4 top-1/2 -translate-y-1/2 w-24 h-12 rounded-full"
            style={{
              background:
                tone === 'victory'
                  ? 'rgba(255, 212, 121, 0.18)'
                  : tone === 'defeat'
                    ? 'rgba(242, 107, 122, 0.16)'
                    : 'rgba(107, 203, 239, 0.16)',
            }}
          />
          <span
            className="liq-caustic-b absolute right-2 top-1/2 -translate-y-1/2 w-20 h-10 rounded-full"
            style={{
              background:
                tone === 'victory'
                  ? 'rgba(255, 143, 163, 0.18)'
                  : tone === 'defeat'
                    ? 'rgba(184, 169, 201, 0.14)'
                    : 'rgba(61, 220, 151, 0.15)',
            }}
          />
        </div>
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
};

export const DuelResultScreen: React.FC<DuelResultScreenProps> = ({
  duel,
  postPlayer,
  bestCard,
  isVictory,
  isDraw,
  isFinalTrial,
  is2v2,
  coresEarned,
  rpSigned,
  winRatePct,
  summaryCards,
  bestCardRadialGlow,
  sovereignsEchoEquipped,
  onAriseExtract,
  onShare,
  onRetry,
  onClose,
}) => {
  const [burstKey] = useState(() => `${duel.winner}-${duel.turn}-${Date.now()}`);
  const [animRpDelta, setAnimRpDelta] = useState(0);
  const [animCores, setAnimCores] = useState(0);
  const [animTotalRp, setAnimTotalRp] = useState(() =>
    Math.max(0, postPlayer.rp - (duel.rpReward || 0)),
  );
  const [shareCopied, setShareCopied] = useState(false);

  // Finite count-up animation for RP & Cores (completes in ~720ms; no continuous loop)
  useEffect(() => {
    const targetRp = duel.rpReward || 0;
    const targetCores = coresEarned;
    const startTotalRp = Math.max(0, postPlayer.rp - targetRp);
    const durationMs = 720;
    const startMs = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startMs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimRpDelta(Math.round(targetRp * eased));
      setAnimCores(Math.round(targetCores * eased));
      setAnimTotalRp(Math.round(startTotalRp + (postPlayer.rp - startTotalRp) * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [duel.rpReward, coresEarned, postPlayer.rp]);

  const outcome = isVictory ? 'VICTORY' : isDraw ? 'DRAW' : 'DEFEAT';
  const tone: 'victory' | 'defeat' | 'neutral' = isVictory ? 'victory' : isDraw ? 'neutral' : 'defeat';
  const animRpSigned = animRpDelta >= 0 ? `+${animRpDelta}` : `${animRpDelta}`;

  const handleShareClick = () => {
    const summary = isVictory
      ? `THE ASCENSION — Victory vs ${duel.opponentName} (Turn ${duel.turn})! +${coresEarned} Cores · ${rpSigned} RP`
      : `THE ASCENSION — Battle vs ${duel.opponentName} (Turn ${duel.turn}) • ${rpSigned} RP`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      void navigator.share({ title: 'The Ascension Duel', text: summary }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(summary).catch(() => {});
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 1800);
    onShare();
  };

  const fullBleedStyle: React.CSSProperties = isVictory
    ? {
        backgroundImage: [
          'radial-gradient(ellipse 96% 52% at 50% 42%, rgba(245, 185, 74, 0.34) 0%, rgba(242, 107, 122, 0.24) 44%, transparent 78%)',
          'radial-gradient(ellipse 72% 46% at 14% 8%, rgba(255, 212, 121, 0.22), transparent 64%)',
          'linear-gradient(172deg, #3D182C 0%, #68253E 46%, #4A2312 100%)',
        ].join(', '),
      }
    : isDraw
      ? {
          backgroundImage: [
            'radial-gradient(ellipse 84% 52% at 50% 42%, rgba(107, 203, 239, 0.2), transparent 74%)',
            'linear-gradient(175deg, #1C1E2B 0%, #242B3D 52%, #141117 100%)',
          ].join(', '),
        }
      : {
          backgroundImage: [
            'radial-gradient(ellipse 86% 48% at 50% 34%, rgba(242, 107, 122, 0.18) 0%, transparent 72%)',
            'radial-gradient(circle at 50% 50%, transparent 32%, rgba(14, 10, 18, 0.82) 100%)',
            'linear-gradient(176deg, #141117 0%, #281524 52%, #381220 100%)',
          ].join(', '),
        };

  return (
    <div
      data-testid="victory-screen"
      data-outcome={outcome}
      className="absolute inset-0 z-50 h-[100dvh] flex flex-col justify-between px-3 pt-2 pb-2.5 overflow-hidden animate-window-enter"
      style={fullBleedStyle}
    >
      {/* ANIMATED ELEMENT 1: Victory slow rotating solid sunburst wedges */}
      {isVictory && (
        <svg
          aria-hidden="true"
          viewBox="0 0 320 320"
          className="animate-sunburst-spin pointer-events-none absolute left-1/2 top-[39%] -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] opacity-30"
        >
          {Array.from({ length: 16 }, (_, idx) => (
            <polygon
              key={idx}
              points="160,160 143,0 177,0"
              fill={idx % 3 === 0 ? '#FFD479' : idx % 3 === 1 ? '#F5B94A' : '#FF8FA3'}
              fillOpacity={idx % 2 === 0 ? '0.52' : '0.2'}
              transform={`rotate(${idx * 22.5} 160 160)`}
            />
          ))}
        </svg>
      )}

      {/* ANIMATED ELEMENT 2: Rising gold ember polygons (Victory) / Drifting ash dust motes (Defeat) */}
      {isVictory ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 390 844"
          className="animate-victory-ember pointer-events-none absolute inset-0 w-full h-full"
        >
          <polygon points="44,720 52,704 59,720 50,728" fill="#FFD479" stroke="#FFF6E9" strokeWidth="0.9" />
          <polygon points="154,780 162,766 168,782 160,790" fill="#F5B94A" />
          <polygon points="292,740 300,724 308,740 298,748" fill="#FFF6E9" stroke="#FFD479" strokeWidth="0.9" />
          <polygon points="344,648 350,636 356,650 348,656" fill="#FF8FA3" />
          <polygon points="88,610 96,596 102,612 94,618" fill="#FFD479" />
          <polygon points="234,698 242,684 249,698 240,706" fill="#F26B7A" />
        </svg>
      ) : !isDraw ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 390 844"
          className="animate-defeat-ash pointer-events-none absolute inset-0 w-full h-full"
        >
          <polygon points="62,68 70,64 72,72 64,74" fill="#B8A9C9" />
          <polygon points="184,38 192,42 188,50 180,46" fill="#9E8FB2" />
          <polygon points="310,84 320,80 318,90 308,92" fill="#7D6E8F" />
          <polygon points="256,192 264,188 262,196 254,198" fill="#F26B7A" />
          <polygon points="94,240 100,236 102,244 96,246" fill="#B8A9C9" />
          <polygon points="338,158 346,154 344,162 336,164" fill="#7D6E8F" />
        </svg>
      ) : null}

      {/* TOP: SCULPTED CREST + SHOCKWAVE BURST + EMBOSSED TITLE + PROFILE STRIP */}
      <div className="relative z-10 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative shrink-0 w-14 h-14 flex items-center justify-center">
              {/* Auto-unmounting solid 2D elliptical shockwave burst behind crest */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <ShockwaveBurst
                  variant={isVictory ? 'victory' : isDraw ? 'mage' : 'defeat'}
                  triggerKey={burstKey}
                  className="w-[152px] h-[112px] shrink-0"
                />
              </div>
              {/* ANIMATED ELEMENT 3: Sculpted Result Crest slam / sink */}
              <div className={`relative z-10 ${isVictory ? 'animate-crest-slam' : 'animate-crest-sink'}`}>
                <SculptedResultCrest outcome={outcome} className="w-13 h-13" />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1
                  className={`rpg-engraved-title text-[21px] font-black tracking-[0.13em] uppercase leading-none ${
                    isVictory ? 'text-[#FFF6E9]' : isDraw ? 'text-[#CFEFFF]' : 'text-[#FFF6E9]'
                  }`}
                  style={{
                    textShadow: isVictory
                      ? '0 2px 0 #703F0C, 0 4px 0 rgba(22, 12, 24, 0.9)'
                      : isDraw
                        ? '0 2px 0 #141A24'
                        : '0 2px 0 #4F1622, 0 4px 0 rgba(14, 10, 18, 0.92)',
                  }}
                >
                  {isVictory ? (isFinalTrial ? 'ASCENDED' : 'VICTORY') : isDraw ? 'STALEMATE' : 'DEFEAT'}
                </h1>
                <span
                  className={`rounded-full px-2 py-[2px] text-[7.5px] font-black uppercase tracking-wider shrink-0 border ${
                    isVictory
                      ? 'bg-[#352514] border-[#FFD479]/80 text-[#FFD479]'
                      : isDraw
                        ? 'bg-[#192A38] border-[#6BCBEF]/70 text-[#CFEFFF]'
                        : 'bg-[#3A1822] border-[#F26B7A]/70 text-[#FFD3DA]'
                  }`}
                >
                  {duel.mode}
                </span>
              </div>
              <p className="text-[10px] font-bold text-[#FFF6E9]/85 truncate mt-1">
                {isVictory || isDraw
                  ? `Defeated ${duel.opponentName} • Turn ${duel.turn}`
                  : `${duel.opponentName} prevailed • Turn ${duel.turn}`}
              </p>
              {!isVictory && !isDraw && duel.defeatReason && (
                <p
                  data-testid="defeat-reason-banner"
                  className="text-[9.5px] font-black text-[#FF8FA3] mt-0.5 leading-snug"
                >
                  {duel.defeatReason}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(10);
              }
              onClose();
            }}
            aria-label="Close Result Screen"
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
          >
            <CloseRuneIcon className="w-6.5 h-6.5" />
          </button>
        </div>

        {/* Profile Strip + 3 Compact Stat Chips */}
        <LiquidGlassPanel tone={tone} className="p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#1C1422] border border-[#FFF6E9]/28 flex items-center justify-center shrink-0">
                {isVictory || isDraw ? (
                  <RankCrestShield rank={postPlayer.rank} className="w-5.5 h-5.5" />
                ) : (
                  <VexBossCrestSvg className="w-5.5 h-5.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12.5px] font-black text-[#FFF6E9] truncate leading-tight">
                    {isVictory || isDraw ? postPlayer.username : duel.opponentName}
                  </span>
                  <span className="text-[8px] font-extrabold text-[#B8A9C9] uppercase tracking-wider">
                    {isVictory || isDraw ? getRankTierInfo(postPlayer.rank).title : duel.opponentRankLabel}
                  </span>
                </div>
                <p className="text-[9px] font-bold text-[#B8A9C9] truncate leading-tight">
                  {postPlayer.wins}W • {postPlayer.losses}L Record • {winRatePct}% WR
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 mt-1">
            <div className="rounded-xl bg-[#18121E]/85 border border-[#FFF6E9]/16 px-2 py-0.5 flex items-center justify-between">
              <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-[#B8A9C9]">WR</span>
              <span className="text-[10.5px] font-black text-[#FFF6E9] tabular-nums">{winRatePct}%</span>
            </div>
            <div className="rounded-xl bg-[#18121E]/85 border border-[#FFF6E9]/16 px-2 py-0.5 flex items-center justify-between">
              <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-[#B8A9C9]">Streak</span>
              <span className="text-[10.5px] font-black text-[#FFD479] tabular-nums">{postPlayer.streak}</span>
            </div>
            <div className="rounded-xl bg-[#18121E]/85 border border-[#FFF6E9]/16 px-2 py-0.5 flex items-center justify-between">
              <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-[#B8A9C9]">RP</span>
              <span className="text-[10.5px] font-black text-[#6BCBEF] tabular-nums">{animTotalRp}</span>
            </div>
          </div>
        </LiquidGlassPanel>
      </div>

      {/* CENTER TILTED BEST MATCH CARD CENTERPIECE */}
      <div className="relative flex flex-col items-center justify-center my-0.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[256px] h-[214px] rounded-full"
          style={{ background: bestCardRadialGlow }}
        />

        <div className="relative w-[248px] h-[202px] flex items-center justify-center">
          <AscendedEngravedWatermarkSvg
            isVictory={isVictory || isDraw}
            className="pointer-events-none absolute inset-0 m-auto w-[248px] h-[188px]"
          />
          {/* Grounded elliptical floor cast shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[6px] left-1/2 -translate-x-1/2 w-[134px] h-[12px] rounded-full"
            style={{ background: 'rgba(2, 1, 8, 0.8)' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -bottom-1 inset-x-0 text-center text-[8px] font-black tracking-[0.26em] uppercase text-white/40"
          >
            {isVictory ? 'BEST MATCH CARD' : 'LAST VANGUARD VESSEL'}
          </span>

          {bestCard && (
            <div
              className={`relative z-10 overflow-hidden rounded-[16px] ${
                isVictory ? 'rotate-3' : '-rotate-3 translate-y-1 opacity-90'
              }`}
            >
              <RpgCard
                cardId={bestCard.id}
                name={bestCard.name}
                rarity={bestCard.rarity}
                atk={bestCard.atk}
                def={bestCard.def}
                hp={bestCard.currentHp}
                maxHp={bestCard.maxHp}
                special={bestCard.special}
                penaltyTag={bestCard.penaltyTag}
                mythicPenalty={bestCard.mythicPenalty}
                upgradeLevel={bestCard.upgradeLevel}
                starTier={bestCard.starTier}
                artSourceName={bestCard.artSourceName}
                artMotifKey={bestCard.artMotifKey}
                livingCardArt={Boolean(postPlayer.livingCardArt)}
                showLivingBadge={!postPlayer.livingCardArt}
                size="pack"
              />
              {/* ANIMATED ELEMENT 4: Warm sheen sweep (Victory) or static cold sheen (Defeat) */}
              {isVictory ? (
                <div
                  aria-hidden="true"
                  className="victory-gold-sweep absolute inset-y-0 left-0 w-14 z-30 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(254, 240, 138, 0.56) 50%, transparent 100%)',
                  }}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30"
                  style={{
                    background:
                      'linear-gradient(155deg, rgba(148, 163, 184, 0.16) 0%, transparent 45%, rgba(15, 23, 42, 0.34) 100%)',
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* LIQUID-IN-GLASS STAT PANELS (Zero blur, drifting caustics inside main reward bar) */}
      <div className={`relative z-10 flex flex-col gap-1 ${isVictory ? 'animate-result-bars' : 'animate-result-bars-muted'}`}>
        {/* 1. Rank Points & Cores with ANIMATED POINT INCREASE + mini shockwave */}
        <LiquidGlassPanel tone={tone} caustics className="px-2.5 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="relative shrink-0">
                <TrophySolidIcon className="w-4 h-4" />
                {isVictory && (
                  <div className="pointer-events-none absolute -inset-4 flex items-center justify-center">
                    <ShockwaveBurst
                      variant="victory"
                      triggerKey={`pts-${burstKey}`}
                      includeShards={false}
                      className="w-12 h-9"
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] font-bold text-white leading-tight truncate">
                  {isFinalTrial ? 'Pantheon Trial RP & Cores' : is2v2 ? 'Team RP & Cores' : 'Rank Points & Cores'}
                </span>
                <span className="text-[7.5px] font-bold text-white/65 leading-tight truncate">
                  {getRankTierInfo(postPlayer.rank).title}
                  {duel.rpBreakdown?.upsetBonus ? ' • Upset Bonus' : ''}
                  {(duel.rpBreakdown?.streakBonus ?? 0) > 0 ? ` • Streak +${duel.rpBreakdown?.streakBonus}` : ''}
                </span>
              </div>
            </div>

            {/* Animated Point Increase Counter + Arrow Pop */}
            <div className="animate-point-pop flex items-center gap-1.5 text-[11px] font-black tabular-nums shrink-0">
              <span className="inline-flex items-center gap-0.5 text-[#FFD479]">
                <CoreCoinIcon className="w-3.5 h-3.5" /> +{animCores}
              </span>
              <span className="text-[#FFF6E9]/35">•</span>
              <span
                data-testid="victory-rp-delta"
                className={
                  duel.rpReward > 0
                    ? 'text-[#3DDC97]'
                    : duel.rpReward < 0
                      ? 'text-[#FF8FA3]'
                      : 'text-[#B8A9C9]'
                }
              >
                {duel.rpReward > 0 ? '↑' : duel.rpReward < 0 ? '↓' : '–'} {animRpSigned} RP
              </span>
            </div>
          </div>
        </LiquidGlassPanel>

        {/* 2. Core HP Remaining */}
        <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HeartSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[10px] font-bold text-[#FFF6E9]/90">
                {is2v2 ? 'Team Core HP Remaining' : 'Core HP Remaining'}
              </span>
            </div>
            <span className="text-[10px] font-black text-[#6BCBEF] tabular-nums">
              {duel.playerHp} / {duel.playerMaxHp}
            </span>
          </div>
        </LiquidGlassPanel>

        {/* 3. Dmg Dealt & Taken */}
        <div className="grid grid-cols-2 gap-1">
          <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <HammerSolidIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[9.5px] font-bold text-[#FFF6E9]/85 truncate">Dmg Dealt</span>
              </div>
              <span className="text-[10px] font-black text-[#FFD479] tabular-nums">{duel.totalDamageDealt}</span>
            </div>
          </LiquidGlassPanel>
          <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <ShieldSolidIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[9.5px] font-bold text-[#FFF6E9]/85 truncate">Dmg Taken</span>
              </div>
              <span className="text-[10px] font-black text-[#6BCBEF] tabular-nums">{duel.totalDamageTaken}</span>
            </div>
          </LiquidGlassPanel>
        </div>

        {/* 4. Graveyard Losses mini colored class bars */}
        <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SkullSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[10px] font-bold text-[#FFF6E9]/90">
                {duel.playerGraveyard.length > 0 ? 'Graveyard Losses' : 'Deployed Vessels'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center -space-x-1">
                {summaryCards.slice(0, 5).map((c) => (
                  <span
                    key={c.id}
                    className="w-2.5 h-3.5 rounded-[2px] border border-[#FFF6E9]/65 inline-block"
                    style={{
                      background:
                        c.rarity === 'SHADOW'
                          ? '#261D30'
                          : c.special === 'Shield'
                            ? '#6BCBEF'
                            : c.special === 'Pierce' || c.special === 'Double Attack'
                              ? '#F26B7A'
                              : '#3DDC97',
                    }}
                  />
                ))}
              </div>
              <span className="text-[10px] font-black text-[#FFF6E9] tabular-nums">
                {duel.playerGraveyard.length > 0 ? duel.playerGraveyard.length : duel.playedCards.length}
              </span>
            </div>
          </div>
        </LiquidGlassPanel>

        {/* 5. Cards Damaged count + mini HP chips */}
        <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
          <div data-testid="victory-damaged-cards-row" className="flex items-center justify-between gap-2">
            <span className="text-[9.5px] font-bold text-[#FFF6E9]/90 shrink-0">
              Cards Damaged: {duel.damagedCards?.length ?? 0}
            </span>
            <div className="flex items-center gap-1 overflow-hidden">
              {(duel.damagedCards ?? []).length > 0 ? (
                (duel.damagedCards ?? []).slice(0, 3).map((dc) => (
                  <span
                    key={dc.id}
                    className="rounded px-1.5 py-[1px] text-[7.5px] font-black tabular-nums bg-[#352514] border border-[#F5B94A]/65 text-[#FFD479] whitespace-nowrap"
                  >
                    {dc.currentHp}/{dc.maxHp}
                  </span>
                ))
              ) : (
                <span className="text-[8.5px] font-extrabold text-[#3DDC97]">All Surviving Intact</span>
              )}
            </div>
          </div>
        </LiquidGlassPanel>

        {/* 6. Turns Played / Destroyed note */}
        <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
          <div className="flex items-center justify-between text-[9px] font-bold text-[#B8A9C9]">
            <span>
              Turns Played: <strong className="text-[#FFF6E9] tabular-nums">{duel.turn}</strong>
            </span>
            <span>
              {duel.playerGraveyard.length > 0
                ? `${duel.playerGraveyard.length} Destroyed • Repair in Deck`
                : isVictory
                  ? 'Decisive Arena Victory'
                  : isDraw
                    ? 'Evenly Matched Duel'
                    : 'Regroup & Repair Vessels'}
            </span>
          </div>
        </LiquidGlassPanel>
      </div>

      {/* ARISE EXTRACT + SCULPTED BEVELED BUTTONS */}
      <div className="relative z-10 flex flex-col gap-1.5 pt-0.5">
        {isVictory && duel.extractedShadow ? (
          <button
            type="button"
            data-testid="arise-extract-btn"
            onClick={onAriseExtract}
            className="w-full h-8.5 rounded-full bg-gradient-to-r from-[#2D2235] via-[#1C1422] to-[#3A283F] border border-[#FFD479]/75 text-[10px] font-black tracking-[0.14em] text-[#FFF6E9] uppercase cursor-pointer active:scale-[0.98] transition-transform"
            style={{
              boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.28), 0 3px 0 #0E0A12',
            }}
          >
            ARISE • EXTRACT SHADOW ({duel.extractedShadow.name})
          </button>
        ) : isVictory ? (
          <p className="text-center text-[8.5px] font-bold text-[#B8A9C9]">
            {sovereignsEchoEquipped
              ? 'Sovereign’s Echo: No unextracted enemy vessel destroyed this duel.'
              : 'Equip Sovereign’s Echo in Passive Skills to extract defeated enemies.'}
          </p>
        ) : null}

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={handleShareClick}
            className="h-9.5 rounded-2xl bg-gradient-to-b from-[#302438] to-[#1D1524] border border-[#FFF6E9]/28 text-[10.5px] font-extrabold text-[#FFF6E9] cursor-pointer active:translate-y-[1px]"
            style={{
              boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.34), 0 3px 0 #0E0A12',
            }}
          >
            {shareCopied ? 'Copied!' : 'Share'}
          </button>

          <button
            type="button"
            onClick={onRetry}
            className={`h-9.5 rounded-2xl border text-[10.5px] font-black cursor-pointer active:translate-y-[1px] ${
              isVictory
                ? 'bg-gradient-to-b from-[#59E4A8] to-[#2ABF84] border-[#FFF6E9]/85 text-[#11241B]'
                : 'bg-gradient-to-b from-[#FF8FA3] to-[#D94D63] border-[#FFF6E9]/65 text-[#260D14]'
            }`}
            style={{
              boxShadow: isVictory
                ? 'inset 0 1px 0 rgba(255,246,233,0.5), 0 3px 0 #144A34'
                : 'inset 0 1px 0 rgba(255,246,233,0.35), 0 3px 0 #4A1522',
            }}
          >
            Retry Duel
          </button>

          <button
            type="button"
            onClick={onClose}
            className={`h-9.5 rounded-2xl border text-[10.5px] font-black cursor-pointer active:translate-y-[1px] ${
              isVictory
                ? 'bg-gradient-to-b from-[#FFD479] to-[#D98E26] border-[#FFF6E9] text-[#231407]'
                : 'bg-gradient-to-b from-[#2A2233] to-[#1A1420] border-[#B8A9C9]/60 text-[#FFF6E9]'
            }`}
            style={{
              boxShadow: isVictory
                ? 'inset 0 1px 0 rgba(255,246,233,0.75), 0 3px 0 #703F0C'
                : 'inset 0 1px 0 rgba(255,246,233,0.22), 0 3px 0 #0E0A12',
            }}
          >
            Return to Base
          </button>
        </div>
      </div>
    </div>
  );
};
