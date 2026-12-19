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
            <stop offset="0%" stopColor="#FFFDF0" />
            <stop offset="32%" stopColor="#FDE047" />
            <stop offset="68%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
          <radialGradient id={`vc-core-${uid}`} cx="42%" cy="38%" r="58%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="42%" stopColor="#FEF08A" />
            <stop offset="82%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#BE185D" />
          </radialGradient>
        </defs>
        {/* Grounded drop shadow */}
        <ellipse cx="32" cy="59" rx="18" ry="3.5" fill="rgba(18, 4, 28, 0.72)" />
        {/* Solid sculpted bronze-gold astrolabe arcs (no dashed stroke) */}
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
          <circle cx="52.5" cy="27.5" r="1.6" fill="#FFFBEB" />
          <circle cx="11.5" cy="40.5" r="1.4" fill="#FDE68A" />
        </g>
        {/* Crowned wing bevels */}
        <polygon
          points="8,24 19,18 25,28 32,8 39,28 45,18 56,24 47,42 32,56 17,42"
          fill="#451A03"
          transform="translate(1 2)"
        />
        <polygon
          points="8,24 19,18 25,28 32,8 39,28 45,18 56,24 47,42 32,56 17,42"
          fill={`url(#vc-gold-${uid})`}
          stroke="#FFFBEB"
          strokeWidth="1.2"
        />
        {/* Inner beveled dark-amethyst shield face */}
        <polygon points="18,27 32,16 46,27 41,42 32,50 23,42" fill="#2A0A3B" stroke="#78350F" strokeWidth="1.2" />
        {/* Sun-blade vertical core */}
        <polygon points="32,15 36,30 32,48 28,30" fill={`url(#vc-core-${uid})`} />
        <polygon points="24,30 32,27 40,30 32,33" fill="#FFFDF0" />
        {/* Top-left specular facet */}
        <polygon points="12,24 19,19 23,27 16,30" fill="#FFFFFF" fillOpacity="0.6" />
        {/* Tiny crown jewel */}
        <circle cx="32" cy="11" r="2.2" fill="#FFFFFF" />
      </svg>
    );
  }

  if (outcome === 'DRAW') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="58" rx="16" ry="3" fill="rgba(4, 8, 22, 0.72)" />
        <polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
        <polygon points="32,14 46,23 46,41 32,50 18,41 18,23" fill="#1E293B" stroke="#BAE6FD" strokeWidth="1" />
        <rect x="23" y="29" width="18" height="3" rx="1" fill="#67E8F9" />
        <rect x="23" y="35" width="18" height="3" rx="1" fill="#A5B4FC" />
      </svg>
    );
  }

  // DEFEAT: Shattered-crown obsidian sigil with split halves, cold rim light, hollow core
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`df-obs-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="45%" stopColor="#1E1B2E" />
          <stop offset="100%" stopColor="#090912" />
        </linearGradient>
        <linearGradient id={`df-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="59" rx="17" ry="3.2" fill="rgba(2, 3, 10, 0.86)" />
      {/* Left cracked half shifted slightly left/down */}
      <g transform="translate(-1.5 1.5) rotate(-4 24 32)">
        <polygon
          points="12,24 22,16 28,26 30,10 31,28 28,36 31,45 27,54 16,42"
          fill={`url(#df-obs-${uid})`}
          stroke={`url(#df-rim-${uid})`}
          strokeWidth="1.2"
        />
        <polygon points="15,24 22,18 24,25 18,28" fill="#E2E8F0" fillOpacity="0.35" />
      </g>
      {/* Right cracked half shifted slightly right */}
      <g transform="translate(2 2) rotate(5 40 32)">
        <polygon
          points="35,13 39,26 45,17 53,24 48,42 35,54 33,44 36,35 33,27"
          fill={`url(#df-obs-${uid})`}
          stroke="#9F1239"
          strokeWidth="1.2"
        />
        <polygon points="36,16 40,25 46,20" fill="#94A3B8" fillOpacity="0.24" />
      </g>
      {/* Hollow fracture seam glow */}
      <polygon points="31,20 34,27 30,36 34,45 31,51 29,44 32,35 29,28" fill="#881337" fillOpacity="0.82" />
      <line x1="31" y1="21" x2="32" y2="50" stroke="#FDA4AF" strokeWidth="1" strokeOpacity="0.65" />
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
    <div className={`liq-glass-panel ${toneClass} rounded-[14px] ${className}`}>
      {/* Wet meniscus top-left bright rim & specular droplets */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 44"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        {/* Curved upper-third glass gloss polygon */}
        <path
          d="M0,0 L320,0 L320,11 Q176,20 0,14 Z"
          fill="#FFFFFF"
          fillOpacity={tone === 'victory' ? '0.09' : '0.05'}
        />
        {/* 2 tiny specular droplets near top-left meniscus */}
        <ellipse cx="14" cy="4.5" rx="5" ry="1.4" fill="#FFFFFF" fillOpacity="0.58" />
        <circle cx="25" cy="4.8" r="1.3" fill="#E0F2FE" fillOpacity="0.65" />
      </svg>

      {/* Drifting solid caustic blobs inside (only when requested to honor <=8 anim budget) */}
      {caustics && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span
            className="liq-caustic-a absolute -left-4 top-1/2 -translate-y-1/2 w-24 h-12 rounded-full"
            style={{
              background:
                tone === 'victory'
                  ? 'rgba(253, 224, 71, 0.18)'
                  : tone === 'defeat'
                    ? 'rgba(99, 102, 241, 0.17)'
                    : 'rgba(103, 232, 249, 0.16)',
            }}
          />
          <span
            className="liq-caustic-b absolute right-2 top-1/2 -translate-y-1/2 w-20 h-10 rounded-full"
            style={{
              background:
                tone === 'victory'
                  ? 'rgba(244, 114, 182, 0.18)'
                  : tone === 'defeat'
                    ? 'rgba(225, 29, 72, 0.16)'
                    : 'rgba(167, 139, 250, 0.16)',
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
          'radial-gradient(ellipse 96% 52% at 50% 42%, rgba(251, 146, 60, 0.34) 0%, rgba(225, 29, 72, 0.24) 44%, transparent 78%)',
          'radial-gradient(ellipse 72% 46% at 14% 8%, rgba(253, 224, 71, 0.22), transparent 64%)',
          'linear-gradient(172deg, #3B0764 0%, #6D1458 46%, #881337 74%, #3D1308 100%)',
        ].join(', '),
      }
    : isDraw
      ? {
          backgroundImage: [
            'radial-gradient(ellipse 84% 52% at 50% 42%, rgba(56, 189, 248, 0.22), transparent 74%)',
            'linear-gradient(175deg, #090D1E 0%, #141736 52%, #070812 100%)',
          ].join(', '),
        }
      : {
          backgroundImage: [
            'radial-gradient(ellipse 86% 48% at 50% 34%, rgba(190, 18, 60, 0.2) 0%, transparent 72%)',
            'radial-gradient(circle at 50% 50%, transparent 32%, rgba(2, 3, 10, 0.88) 100%)',
            'linear-gradient(176deg, #090A1C 0%, #1E1336 48%, #2C0B1E 78%, #07060F 100%)',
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
              fill={idx % 3 === 0 ? '#FEF08A' : idx % 3 === 1 ? '#FB923C' : '#F472B6'}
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
          <polygon points="44,720 52,704 59,720 50,728" fill="#FDE047" stroke="#FFFBEB" strokeWidth="0.9" />
          <polygon points="154,780 162,766 168,782 160,790" fill="#FB923C" />
          <polygon points="292,740 300,724 308,740 298,748" fill="#FEF08A" stroke="#FFFBEB" strokeWidth="0.9" />
          <polygon points="344,648 350,636 356,650 348,656" fill="#F59E0B" />
          <polygon points="88,610 96,596 102,612 94,618" fill="#FEF9C3" />
          <polygon points="234,698 242,684 249,698 240,706" fill="#FDBA74" />
        </svg>
      ) : !isDraw ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 390 844"
          className="animate-defeat-ash pointer-events-none absolute inset-0 w-full h-full"
        >
          <polygon points="62,68 70,64 72,72 64,74" fill="#64748B" />
          <polygon points="184,38 192,42 188,50 180,46" fill="#94A3B8" />
          <polygon points="310,84 320,80 318,90 308,92" fill="#475569" />
          <polygon points="256,192 264,188 262,196 254,198" fill="#9F1239" />
          <polygon points="94,240 100,236 102,244 96,246" fill="#64748B" />
          <polygon points="338,158 346,154 344,162 336,164" fill="#475569" />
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
                    isVictory ? 'text-[#FEF3C7]' : isDraw ? 'text-[#E0F2FE]' : 'text-[#E2E8F0]'
                  }`}
                  style={{
                    textShadow: isVictory
                      ? '0 2px 0 #78350F, 0 4px 0 rgba(22, 4, 30, 0.9)'
                      : isDraw
                        ? '0 2px 0 #0F172A'
                        : '0 2px 0 #4C0519, 0 4px 0 rgba(0, 0, 0, 0.95)',
                  }}
                >
                  {isVictory ? (isFinalTrial ? 'ASCENDED' : 'VICTORY') : isDraw ? 'STALEMATE' : 'DEFEAT'}
                </h1>
                <span
                  className={`rounded-md px-1.5 py-[2px] text-[7.5px] font-black uppercase tracking-wider shrink-0 border ${
                    isVictory
                      ? 'bg-[#451A03]/90 border-[#FDE047]/80 text-[#FEF08A]'
                      : isDraw
                        ? 'bg-[#0F172A]/90 border-[#38BDF8]/70 text-[#BAE6FD]'
                        : 'bg-[#1F0712]/90 border-[#F87171]/60 text-[#FECACA]'
                  }`}
                >
                  {duel.mode}
                </span>
              </div>
              <p className="text-[10px] font-bold text-white/85 truncate mt-1">
                {isVictory || isDraw
                  ? `Defeated ${duel.opponentName} • Turn ${duel.turn}`
                  : `${duel.opponentName} prevailed • Turn ${duel.turn}`}
              </p>
              {!isVictory && !isDraw && duel.defeatReason && (
                <p
                  data-testid="defeat-reason-banner"
                  className="text-[9.5px] font-black text-[#FCA5A5] mt-0.5 leading-snug"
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

        {/* Liquid-in-Glass Profile Strip + 3 Compact Stat Chips */}
        <LiquidGlassPanel tone={tone} className="p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#070412] border border-white/25 flex items-center justify-center shrink-0">
                {isVictory || isDraw ? (
                  <RankCrestShield rank={postPlayer.rank} className="w-5.5 h-5.5" />
                ) : (
                  <VexBossCrestSvg className="w-5.5 h-5.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12.5px] font-black text-white truncate leading-tight">
                    {isVictory || isDraw ? postPlayer.username : duel.opponentName}
                  </span>
                  <span className="text-[8px] font-extrabold text-[#CBD5E1] uppercase tracking-wider">
                    {isVictory || isDraw ? getRankTierInfo(postPlayer.rank).title : duel.opponentRankLabel}
                  </span>
                </div>
                <p className="text-[9px] font-bold text-white/70 truncate leading-tight">
                  {postPlayer.wins}W • {postPlayer.losses}L Record • {winRatePct}% WR
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 mt-1">
            <div className="rounded-lg bg-[#05030C]/78 border border-white/16 px-2 py-0.5 flex items-center justify-between">
              <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-white/60">WR</span>
              <span className="text-[10.5px] font-black text-white tabular-nums">{winRatePct}%</span>
            </div>
            <div className="rounded-lg bg-[#05030C]/78 border border-white/16 px-2 py-0.5 flex items-center justify-between">
              <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-white/60">Streak</span>
              <span className="text-[10.5px] font-black text-[#FDE68A] tabular-nums">{postPlayer.streak}</span>
            </div>
            <div className="rounded-lg bg-[#05030C]/78 border border-white/16 px-2 py-0.5 flex items-center justify-between">
              <span className="text-[7.5px] font-extrabold uppercase tracking-wider text-white/60">RP</span>
              <span className="text-[10.5px] font-black text-[#67E8F9] tabular-nums">{animTotalRp}</span>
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
              <span className="inline-flex items-center gap-0.5 text-[#FDE68A]">
                <CoreCoinIcon className="w-3.5 h-3.5" /> +{animCores}
              </span>
              <span className="text-white/35">•</span>
              <span
                data-testid="victory-rp-delta"
                className={
                  duel.rpReward > 0
                    ? 'text-[#34D399]'
                    : duel.rpReward < 0
                      ? 'text-[#FCA5A5]'
                      : 'text-[#CBD5E1]'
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
              <span className="text-[10px] font-bold text-white/90">
                {is2v2 ? 'Team Core HP Remaining' : 'Core HP Remaining'}
              </span>
            </div>
            <span className="text-[10px] font-black text-[#67E8F9] tabular-nums">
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
                <span className="text-[9.5px] font-bold text-white/85 truncate">Dmg Dealt</span>
              </div>
              <span className="text-[10px] font-black text-[#FDBA74] tabular-nums">{duel.totalDamageDealt}</span>
            </div>
          </LiquidGlassPanel>
          <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <ShieldSolidIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[9.5px] font-bold text-white/85 truncate">Dmg Taken</span>
              </div>
              <span className="text-[10px] font-black text-[#93C5FD] tabular-nums">{duel.totalDamageTaken}</span>
            </div>
          </LiquidGlassPanel>
        </div>

        {/* 4. Graveyard Losses mini colored class bars */}
        <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SkullSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[10px] font-bold text-white/90">
                {duel.playerGraveyard.length > 0 ? 'Graveyard Losses' : 'Deployed Vessels'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center -space-x-1">
                {summaryCards.slice(0, 5).map((c) => (
                  <span
                    key={c.id}
                    className="w-2.5 h-3.5 rounded-[2px] border border-white/65 inline-block"
                    style={{
                      background:
                        c.rarity === 'SHADOW'
                          ? '#18181B'
                          : c.special === 'Shield'
                            ? '#1D7FE0'
                            : c.special === 'Pierce' || c.special === 'Double Attack'
                              ? '#EA580C'
                              : '#9333EA',
                    }}
                  />
                ))}
              </div>
              <span className="text-[10px] font-black text-white tabular-nums">
                {duel.playerGraveyard.length > 0 ? duel.playerGraveyard.length : duel.playedCards.length}
              </span>
            </div>
          </div>
        </LiquidGlassPanel>

        {/* 5. Cards Damaged count + mini HP chips */}
        <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
          <div data-testid="victory-damaged-cards-row" className="flex items-center justify-between gap-2">
            <span className="text-[9.5px] font-bold text-white/90 shrink-0">
              Cards Damaged: {duel.damagedCards?.length ?? 0}
            </span>
            <div className="flex items-center gap-1 overflow-hidden">
              {(duel.damagedCards ?? []).length > 0 ? (
                (duel.damagedCards ?? []).slice(0, 3).map((dc) => (
                  <span
                    key={dc.id}
                    className="rounded px-1.5 py-[1px] text-[7.5px] font-black tabular-nums bg-[#451A03]/90 border border-[#F59E0B]/65 text-[#FDE68A] whitespace-nowrap"
                  >
                    {dc.currentHp}/{dc.maxHp}
                  </span>
                ))
              ) : (
                <span className="text-[8.5px] font-extrabold text-[#34D399]">All Surviving Intact</span>
              )}
            </div>
          </div>
        </LiquidGlassPanel>

        {/* 6. Turns Played / Destroyed note */}
        <LiquidGlassPanel tone={tone} className="px-2.5 py-1">
          <div className="flex items-center justify-between text-[9px] font-bold text-white/75">
            <span>
              Turns Played: <strong className="text-white tabular-nums">{duel.turn}</strong>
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
            className="w-full h-8.5 rounded-full bg-gradient-to-r from-[#27272A] via-[#09090B] to-[#3F3F46] border border-[#E4E4E7]/75 text-[10px] font-black tracking-[0.14em] text-[#F4F4F5] uppercase cursor-pointer active:scale-[0.98] transition-transform"
            style={{
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 3px 0 #020107',
            }}
          >
            ARISE • EXTRACT SHADOW ({duel.extractedShadow.name})
          </button>
        ) : isVictory ? (
          <p className="text-center text-[8.5px] font-bold text-white/75">
            {sovereignsEchoEquipped
              ? 'Sovereign’s Echo: No unextracted enemy vessel destroyed this duel.'
              : 'Equip Sovereign’s Echo in Passive Skills to extract defeated enemies.'}
          </p>
        ) : null}

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={handleShareClick}
            className="h-9.5 rounded-xl bg-gradient-to-b from-[#2E1E57] to-[#130B24] border border-white/28 text-[10.5px] font-extrabold text-white cursor-pointer active:translate-y-[1px]"
            style={{
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.34), 0 3px 0 #070312',
            }}
          >
            {shareCopied ? 'Copied!' : 'Share'}
          </button>

          <button
            type="button"
            onClick={onRetry}
            className={`h-9.5 rounded-xl border text-[10.5px] font-black cursor-pointer active:translate-y-[1px] ${
              isVictory
                ? 'bg-gradient-to-b from-[#10B981] to-[#047857] border-[#A7F3D0]/80 text-[#022C22]'
                : 'bg-gradient-to-b from-[#6D28D9] to-[#3B0764] border-[#C4B5FD]/60 text-[#FAF5FF]'
            }`}
            style={{
              boxShadow: isVictory
                ? 'inset 0 1px 0 rgba(255,255,255,0.45), 0 3px 0 #022C22'
                : 'inset 0 1px 0 rgba(255,255,255,0.35), 0 3px 0 #1A073B',
            }}
          >
            Retry Duel
          </button>

          <button
            type="button"
            onClick={onClose}
            className={`h-9.5 rounded-xl border text-[10.5px] font-black cursor-pointer active:translate-y-[1px] ${
              isVictory
                ? 'bg-gradient-to-b from-[#FEF08A] to-[#D97706] border-[#FFFBEB] text-[#1C0D03]'
                : 'bg-gradient-to-b from-[#1E293B] to-[#0F172A] border-[#94A3B8]/65 text-[#F1F5F9]'
            }`}
            style={{
              boxShadow: isVictory
                ? 'inset 0 1px 0 rgba(255,255,255,0.75), 0 3px 0 #78350F'
                : 'inset 0 1px 0 rgba(255,255,255,0.22), 0 3px 0 #020617',
            }}
          >
            Return to Base
          </button>
        </div>
      </div>
    </div>
  );
};
