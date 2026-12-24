import React, { useEffect, useId, useState } from 'react';
import type { ArenaCard, ColiseumDuelState } from '../arenaEngine';
import { getNextRankThreshold, getRankTierInfo, triggerHaptic, type PlayerState } from '../gameState';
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
import { LiquidGlassOverlay, LiquidMeniscusTip, useEdgeSwipeBack } from './LiquidGlassSurface';
import { RpgCard } from './RpgCard';

export interface DuelResultScreenProps {
  duel: ColiseumDuelState;
  postPlayer: PlayerState;
  bestCard?: ArenaCard;
  isVictory: boolean;
  isDraw: boolean;
  isFinalTrial: boolean;
  coresEarned: number;
  rpSigned: string;
  winRatePct: number;
  summaryCards: ArenaCard[];
  bestCardRadialGlow: string;
  sovereignsEchoEquipped: boolean;
  onAriseExtract: () => void;
  onShare: () => void;
  onRetry: () => void;
  onBase: () => void;
  onClose: () => void;
}

const SculptedResultCrest: React.FC<{
  outcome: 'VICTORY' | 'DRAW' | 'DEFEAT';
  className?: string;
}> = ({ outcome, className = 'w-12 h-12' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  if (outcome === 'VICTORY') {
    return (
      <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`vc-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="30%" stopColor="#FFD479" />
            <stop offset="68%" stopColor="#F5B94A" />
            <stop offset="100%" stopColor="#8C5B14" />
          </linearGradient>
          <radialGradient id={`vc-core-${uid}`} cx="42%" cy="38%" r="58%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="40%" stopColor="#FFD479" />
            <stop offset="82%" stopColor="#FF5C7A" />
            <stop offset="100%" stopColor="#9E2A3B" />
          </radialGradient>
        </defs>
        <ellipse cx="36" cy="66" rx="20" ry="3.8" fill="rgba(18, 10, 22, 0.78)" />
        {/* Engraved outer rune ring */}
        <circle cx="36" cy="36" r="29" fill="none" stroke="#F5B94A" strokeOpacity="0.45" strokeWidth="2.2" />
        <polygon
          points="9,26 21,19 28,30 36,7 44,30 51,19 63,26 53,46 36,63 19,46"
          fill="#4F300D"
          transform="translate(1.5 2.5)"
        />
        <polygon
          points="9,26 21,19 28,30 36,7 44,30 51,19 63,26 53,46 36,63 19,46"
          fill={`url(#vc-gold-${uid})`}
          stroke="#FFF6E9"
          strokeWidth="1.4"
        />
        <polygon points="20,29 36,16 52,29 46,47 36,56 26,47" fill="#2B1C30" stroke="#8C5B14" strokeWidth="1.4" />
        {/* Sun-blade & radiant gem core */}
        <polygon points="36,15 41,33 36,54 31,33" fill={`url(#vc-core-${uid})`} />
        <polygon points="24,33 36,29 48,33 36,37" fill="#FFF6E9" />
        <circle cx="36" cy="33" r="4" fill="#FFF6E9" />
        <circle cx="36" cy="11" r="2.4" fill="#FFF6E9" />
      </svg>
    );
  }

  if (outcome === 'DRAW') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="58" rx="16" ry="3" fill="rgba(14, 10, 18, 0.72)" />
        <polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#1C2230" stroke="#2BE0C8" strokeWidth="2.2" />
        <polygon points="32,14 46,23 46,41 32,50 18,41 18,23" fill="#242B3B" stroke="#FFF6E9" strokeWidth="1.1" />
        <rect x="23" y="29" width="18" height="3" rx="1" fill="#2BE0C8" />
        <rect x="23" y="35" width="18" height="3" rx="1" fill="#F5B94A" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`df-obs-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6B5A7A" />
          <stop offset="45%" stopColor="#2C2136" />
          <stop offset="100%" stopColor="#141117" />
        </linearGradient>
      </defs>
      <ellipse cx="36" cy="65" rx="19" ry="3.5" fill="rgba(12, 8, 14, 0.88)" />
      <g transform="translate(-2 1.5) rotate(-5 26 36)">
        <polygon
          points="12,26 24,17 31,28 33,10 34,30 31,39 34,49 29,59 17,46"
          fill={`url(#df-obs-${uid})`}
          stroke="#FFF6E9"
          strokeOpacity="0.68"
          strokeWidth="1.3"
        />
      </g>
      <g transform="translate(2.5 2.5) rotate(6 44 36)">
        <polygon
          points="39,14 43,28 50,18 59,26 53,46 39,59 37,48 40,38 37,29"
          fill={`url(#df-obs-${uid})`}
          stroke="#FF5C7A"
          strokeWidth="1.3"
        />
      </g>
      <polygon points="35,21 38,29 34,39 38,49 35,56 32,48 36,38 33,30" fill="#FF5C7A" fillOpacity="0.86" />
    </svg>
  );
};

export const DuelResultScreen: React.FC<DuelResultScreenProps> = ({
  duel,
  postPlayer,
  bestCard,
  isVictory,
  isDraw,
  isFinalTrial,
  coresEarned,
  rpSigned,
  winRatePct,
  summaryCards,
  bestCardRadialGlow,
  sovereignsEchoEquipped,
  onAriseExtract,
  onShare,
  onRetry,
  onBase,
  onClose,
}) => {
  const isPractice = Boolean(duel.isPractice);
  const [animRpDelta, setAnimRpDelta] = useState(0);
  const [animCores, setAnimCores] = useState(0);
  const startRpValue = Math.max(0, postPlayer.rp - (duel.rpReward || 0));
  const [animTotalRp, setAnimTotalRp] = useState(startRpValue);
  const [shareCopied, setShareCopied] = useState(false);

  const nextThreshold =
    postPlayer.rank === 'ASCENDED'
      ? null
      : getNextRankThreshold(postPlayer.rank, postPlayer.rp);
  const targetRpRatio = nextThreshold
    ? Math.max(0.05, Math.min(1, nextThreshold.progressRatio))
    : 1;
  const startThreshold =
    postPlayer.rank === 'ASCENDED'
      ? null
      : getNextRankThreshold(postPlayer.rank, startRpValue);
  const startRpRatio = startThreshold
    ? Math.max(0.04, Math.min(1, startThreshold.progressRatio))
    : targetRpRatio;

  const [animRpRatio, setAnimRpRatio] = useState<number>(startRpRatio);

  // Sync RP count-up and liquid bar sweep on mount
  useEffect(() => {
    const targetRp = duel.rpReward || 0;
    const targetCores = coresEarned;
    const durationMs = 750;
    const startMs = performance.now();
    let rafId = 0;

    const rafBar = window.setTimeout(() => {
      setAnimRpRatio(targetRpRatio);
    }, 60);

    const step = (now: number) => {
      const t = Math.min(1, (now - startMs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimRpDelta(Math.round(targetRp * eased));
      setAnimCores(Math.round(targetCores * eased));
      setAnimTotalRp(Math.round(startRpValue + (postPlayer.rp - startRpValue) * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => {
      window.clearTimeout(rafBar);
      window.cancelAnimationFrame(rafId);
    };
  }, [duel.rpReward, coresEarned, postPlayer.rp, startRpValue, targetRpRatio]);

  const outcome = isVictory ? 'VICTORY' : isDraw ? 'DRAW' : 'DEFEAT';
  const animRpSigned = animRpDelta >= 0 ? `+${animRpDelta}` : `${animRpDelta}`;
  const rankInfo = getRankTierInfo(postPlayer.rank);
  const tipPct = Math.min(97, Math.max(4, Math.round(animRpRatio * 100)));
  const resultTone = isVictory ? 'gold' : isDraw ? 'cyan' : 'crimson';
  const swipeHandlers = useEdgeSwipeBack(onClose);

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

  const glassStatStyle: React.CSSProperties = {
    background: 'rgba(18, 20, 28, 0.78)',
    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
  };

  return (
    <div
      data-testid="victory-screen"
      data-outcome={outcome}
      {...swipeHandlers}
      className="absolute inset-0 z-50 h-[100dvh] flex flex-col justify-between px-4 pt-4 pb-4 overflow-hidden animate-window-enter"
      style={{
        background: isVictory
          ? 'radial-gradient(ellipse 90% 45% at 50% 15%, rgba(16, 185, 129, 0.18), transparent 70%), rgba(16, 18, 24, 0.88)'
          : isDraw
            ? 'radial-gradient(ellipse 90% 45% at 50% 15%, rgba(56, 189, 248, 0.15), transparent 70%), rgba(16, 18, 24, 0.88)'
            : 'radial-gradient(ellipse 90% 45% at 50% 15%, rgba(244, 63, 94, 0.18), transparent 70%), rgba(16, 18, 24, 0.88)',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Top Result Banner + Live Rank & Animated Liquid RP Progress */}
      <div className="relative z-10 flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0 w-13 h-13 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-1 rounded-full border border-[#FFD479]/35"
              />
              <div className={`relative z-10 ${isVictory ? 'animate-crest-slam' : 'animate-crest-sink'}`}>
                <SculptedResultCrest outcome={outcome} className="w-12 h-12" />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[26px] font-extrabold tracking-tight text-[#FFF6E9] leading-none">
                  {isPractice
                    ? isVictory
                      ? 'Spar Won'
                      : isDraw
                        ? 'Spar Draw'
                        : 'Spar Over'
                    : isVictory
                      ? isFinalTrial
                        ? 'Ascended'
                        : 'Victory'
                      : isDraw
                        ? duel.endReason === 'ROUND_CAP'
                          ? 'Round Limit'
                          : 'Stalemate'
                        : 'Defeat'}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide shrink-0 ${
                    isPractice
                      ? 'bg-[#6BCBEF] text-[#0A1F2E]'
                      : isVictory
                        ? 'bg-[#F5B94A] text-[#1A1104]'
                        : isDraw
                          ? 'bg-[#2BE0C8] text-[#08201D]'
                          : 'bg-[#FF5C7A] text-white'
                  }`}
                >
                  {isPractice ? 'Practice' : '1v1 Arena'}
                </span>
              </div>
              <p className="text-[12px] font-semibold text-white/75 truncate mt-0.5">
                {isVictory || isDraw
                  ? `Defeated ${duel.opponentName} · Turn ${duel.turn}`
                  : `${duel.opponentName} prevailed · Turn ${duel.turn}`}
              </p>
              {!isVictory && !isDraw && duel.defeatReason && (
                <p
                  data-testid="defeat-reason-banner"
                  className="text-[11px] font-bold text-[#FF8FA3] leading-snug truncate"
                >
                  {duel.defeatReason}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            data-testid="result-close-arena-btn"
            onClick={() => {
              triggerHaptic('soft');
              onClose();
            }}
            aria-label="Return to Arena"
            className="apple-card apple-btn-press df-mini-well w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer shrink-0"
          >
            <CloseRuneIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Live Rank Crest + Animated Liquid RP Trench */}
        <div
          data-testid="victory-rank-progress"
          className="relative overflow-hidden rounded-[24px] p-3 flex flex-col gap-2"
          style={glassStatStyle}
        >
          <LiquidGlassOverlay tone={resultTone} compact roundedClass="rounded-[24px]" />

          <div className="relative z-10 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#16121A] border border-white/15 flex items-center justify-center shrink-0">
                {isVictory || isDraw ? (
                  <RankCrestShield rank={postPlayer.rank} className="w-6 h-6" />
                ) : (
                  <VexBossCrestSvg className="w-6 h-6" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[14px] font-extrabold text-[#FFF6E9] truncate">
                    {rankInfo.title}
                  </span>
                  <span className="rounded-full px-2 py-[1px] bg-[#16121A] border border-white/12 text-[10px] font-bold text-[#2BE0C8] tabular-nums shrink-0">
                    {animTotalRp} RP
                  </span>
                </div>
                <p className="text-[11px] font-medium text-white/60 truncate">
                  {postPlayer.username} · {postPlayer.wins}W {postPlayer.losses}L · {winRatePct}% WR · Streak x{postPlayer.streak}
                </p>
              </div>
            </div>

            <span
              data-testid="victory-rp-delta"
              className={`animate-point-pop rounded-full px-2.5 py-1 text-[11px] font-extrabold tabular-nums shrink-0 ${
                isPractice
                  ? 'bg-[#1D3244] text-[#6BCBEF] border border-[#6BCBEF]/45'
                  : duel.rpReward > 0
                    ? 'bg-[#2BE07A]/20 text-[#2BE07A] border border-[#2BE07A]/50'
                    : duel.rpReward < 0
                      ? 'bg-[#FF5C7A]/20 text-[#FF8FA3] border border-[#FF5C7A]/50'
                      : 'bg-white/10 text-white/75'
              }`}
            >
              {isPractice
                ? 'Practice • 0 RP'
                : `${duel.rpReward > 0 ? '↑' : duel.rpReward < 0 ? '↓' : ''} ${animRpSigned} RP`}
            </span>
          </div>

          <div className="relative z-10 flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10.5px] font-bold tabular-nums">
              <span className="text-white/70 truncate">
                {nextThreshold ? `Next: ${nextThreshold.nextTitle}` : 'Pantheon Eternal'}
              </span>
              <span className="text-[#F5B94A] shrink-0">
                {nextThreshold ? `${postPlayer.rp} / ${nextThreshold.nextFloor} RP` : `${postPlayer.rp} RP`}
              </span>
            </div>
            <div className="df-liquid-channel relative h-3.5 w-full rounded-full p-[2px] overflow-hidden">
              <div
                className="rpg-bar-fill h-full w-full rounded-full"
                style={{
                  transform: `scaleX(${animRpRatio})`,
                  transition: 'transform 750ms cubic-bezier(0.22, 1, 0.36, 1)',
                  background: 'linear-gradient(90deg, #2BE07A 0%, #FFD479 58%, #F5B94A 100%)',
                }}
              />
              {/* 8 Tick notches */}
              <div className="pointer-events-none absolute inset-0 flex justify-evenly">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <span key={i} className="w-[1px] h-full bg-[#141117]/45" />
                ))}
              </div>
              <LiquidMeniscusTip pct={tipPct} tone={isVictory ? 'gold' : 'emerald'} />
            </div>
          </div>
        </div>
      </div>

      {/* Larger Center Tilted Best Match Card Pedestal */}
      <div className="relative flex flex-col items-center justify-center my-0.5 shrink-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[236px] h-[188px] rounded-full"
          style={{ background: bestCardRadialGlow }}
        />

        <div className="relative w-[228px] h-[188px] flex items-center justify-center">
          <AscendedEngravedWatermarkSvg
            isVictory={isVictory || isDraw}
            className="pointer-events-none absolute inset-0 m-auto w-[228px] h-[178px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[2px] left-1/2 -translate-x-1/2 w-[132px] h-[10px] rounded-full bg-[#09070D]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -bottom-1 inset-x-0 text-center text-[9px] font-extrabold tracking-[0.18em] uppercase text-white/50"
          >
            {isVictory ? 'Best Match Card' : 'Last Vanguard Vessel'}
          </span>

          {bestCard && (
            <div
              className={`relative z-10 scale-[0.9] origin-center overflow-hidden rounded-[18px] ${
                isVictory ? 'rotate-2' : '-rotate-2 opacity-90'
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
              {isVictory && (
                <div
                  aria-hidden="true"
                  className="victory-gold-sweep absolute inset-y-0 left-0 w-14 z-30 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(254, 240, 138, 0.52) 50%, transparent 100%)',
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Larger 8-Layer Liquid-Glass Stat Rows */}
      <div className="relative z-10 flex flex-col gap-1.5 shrink-0">
        <div
          className="relative overflow-hidden rounded-[20px] px-3.5 h-[50px] flex items-center justify-between gap-2"
          style={glassStatStyle}
        >
          <LiquidGlassOverlay tone={resultTone} compact showCaustic={false} roundedClass="rounded-[20px]" />
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <TrophySolidIcon className="w-4.5 h-4.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-[#FFF6E9] leading-tight truncate">
                {isPractice
                  ? 'Practice Simulation'
                  : isDraw
                    ? duel.endReason === 'ROUND_CAP'
                      ? 'Round Limit · Draw'
                      : 'Stalemate · Draw'
                    : isFinalTrial
                      ? 'Pantheon Trial Reward'
                      : 'Battle Reward'}
              </p>
              <p className="text-[10px] font-medium text-white/65 truncate">
                {isPractice
                  ? 'No Rewards · No Rank Change · No HP/Supply Loss'
                  : isDraw
                    ? duel.defeatReason || 'No Cores Awarded · Streak Preserved'
                    : `${duel.rpBreakdown?.upsetBonus ? 'Upset Bonus' : rankInfo.title}${(duel.rpBreakdown?.streakBonus ?? 0) > 0 ? ` · Streak +${duel.rpBreakdown?.streakBonus}` : ''}`}
              </p>
            </div>
          </div>
          <span className="relative z-10 inline-flex items-center gap-1 text-[13.5px] font-extrabold text-[#F5B94A] tabular-nums shrink-0">
            <CoreCoinIcon className="w-4 h-4" /> +{isPractice || isDraw ? 0 : animCores}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div
            className="relative overflow-hidden rounded-[18px] px-3 h-[44px] flex items-center justify-between gap-1.5"
            style={glassStatStyle}
          >
            <LiquidGlassOverlay tone="emerald" compact showCaustic={false} roundedClass="rounded-[18px]" />
            <div className="relative z-10 flex items-center gap-1.5 min-w-0">
              <HeartSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-bold text-white/85 truncate">Player HP</span>
            </div>
            <span className="relative z-10 text-[12.5px] font-extrabold text-[#2BE0C8] tabular-nums shrink-0">
              {Math.max(0, duel.playerHp)}/{duel.playerMaxHp}
            </span>
          </div>

          <div
            className="relative overflow-hidden rounded-[18px] px-3 h-[44px] flex items-center justify-between gap-1.5"
            style={glassStatStyle}
          >
            <LiquidGlassOverlay tone="violet" compact showCaustic={false} roundedClass="rounded-[18px]" />
            <div className="relative z-10 flex items-center gap-1.5 min-w-0">
              <SkullSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-bold text-white/85 truncate">
                {duel.playerGraveyard.length > 0 ? 'Graveyard' : 'Deployed'}
              </span>
            </div>
            <div className="relative z-10 flex items-center gap-1 shrink-0">
              <div className="flex items-center -space-x-1">
                {summaryCards.slice(0, 4).map((c) => (
                  <span
                    key={c.id}
                    className="w-2 h-3 rounded-[2px] border border-white/60 inline-block"
                    style={{
                      background:
                        c.rarity === 'SHADOW'
                          ? '#261D30'
                          : c.special === 'Shield'
                            ? '#2BE0C8'
                            : c.special === 'Pierce' || c.special === 'Double Attack'
                              ? '#FF5C7A'
                              : '#2BE07A',
                    }}
                  />
                ))}
              </div>
              <span className="text-[12.5px] font-extrabold text-[#FFF6E9] tabular-nums">
                {duel.playerGraveyard.length > 0 ? duel.playerGraveyard.length : duel.playedCards.length}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div
            className="relative overflow-hidden rounded-[18px] px-3 h-[44px] flex items-center justify-between"
            style={glassStatStyle}
          >
            <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-[18px]" />
            <div className="relative z-10 flex items-center gap-1.5 min-w-0">
              <HammerSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-bold text-white/85 truncate">Dmg Dealt</span>
            </div>
            <span className="relative z-10 text-[12.5px] font-extrabold text-[#F5B94A] tabular-nums">
              {duel.totalDamageDealt}
            </span>
          </div>
          <div
            className="relative overflow-hidden rounded-[18px] px-3 h-[44px] flex items-center justify-between"
            style={glassStatStyle}
          >
            <LiquidGlassOverlay tone="cyan" compact showCaustic={false} roundedClass="rounded-[18px]" />
            <div className="relative z-10 flex items-center gap-1.5 min-w-0">
              <ShieldSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-bold text-white/85 truncate">Dmg Taken</span>
            </div>
            <span className="relative z-10 text-[12.5px] font-extrabold text-[#2BE0C8] tabular-nums">
              {duel.totalDamageTaken}
            </span>
          </div>
        </div>

        <div
          data-testid="victory-damaged-cards-row"
          className="relative overflow-hidden rounded-[18px] px-3 h-[40px] flex items-center justify-between gap-2"
          style={glassStatStyle}
        >
          <LiquidGlassOverlay tone="crimson" compact showCaustic={false} roundedClass="rounded-[18px]" />
          <span className="relative z-10 text-[11px] font-bold text-white/85 shrink-0">
            Card HP Damaged ({duel.damagedCards?.length ?? 0})
          </span>
          <div className="relative z-10 flex items-center gap-1 overflow-hidden">
            {(duel.damagedCards ?? []).length > 0 ? (
              (duel.damagedCards ?? []).slice(0, 3).map((dc) => (
                <span
                  key={dc.id}
                  className="rounded-full px-2 py-[1px] text-[10px] font-extrabold tabular-nums bg-[#16121A] border border-[#F5B94A]/55 text-[#F5B94A] whitespace-nowrap"
                >
                  {dc.currentHp}/{dc.maxHp}
                </span>
              ))
            ) : (
              <span className="text-[11px] font-bold text-[#2BE07A]">All Intact</span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="relative z-10 flex flex-col gap-1.5 pt-1 shrink-0">
        {isVictory && duel.extractedShadow ? (
          <button
            type="button"
            data-testid="arise-extract-btn"
            onClick={onAriseExtract}
            className="apple-card apple-cta-sheen apple-btn-press relative overflow-hidden w-full min-h-[38px] h-9.5 rounded-full border border-[#F5B94A]/70 text-[11px] font-extrabold tracking-wide text-[#F5B94A] uppercase cursor-pointer"
          >
            <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-full" />
            <span className="relative z-10">Arise · Extract Shadow ({duel.extractedShadow.name})</span>
          </button>
        ) : isVictory ? (
          <p className="text-center text-[10px] font-medium text-white/55">
            {sovereignsEchoEquipped
              ? 'Sovereign’s Echo: No unextracted enemy vessel destroyed this duel.'
              : 'Equip Sovereign’s Echo in Passive Skills to extract defeated enemies.'}
          </p>
        ) : null}

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleShareClick}
            className="min-h-[44px] h-11 rounded-full border border-white/12 text-[12px] font-bold text-white/90 cursor-pointer active:scale-[0.96] transition-transform duration-150 ease-[cubic-bezier(0.32,0.72,0,1)]"
            style={{ background: 'rgba(255, 255, 255, 0.08)' }}
          >
            {shareCopied ? 'Copied!' : 'Share'}
          </button>

          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] h-11 rounded-full border border-white/15 bg-white text-[#08090d] text-[12px] font-extrabold cursor-pointer active:scale-[0.96] transition-transform duration-150 ease-[cubic-bezier(0.32,0.72,0,1)]"
          >
            {isPractice ? 'Reset' : 'Play Again'}
          </button>

          <button
            type="button"
            data-testid="result-base-btn"
            onClick={onBase}
            className="min-h-[44px] h-11 rounded-full text-[12px] font-extrabold text-[#04120c] cursor-pointer active:scale-[0.96] transition-transform duration-150 ease-[cubic-bezier(0.32,0.72,0,1)]"
            style={{
              background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
              boxShadow: '0 6px 20px rgba(16, 185, 129, 0.32)',
            }}
          >
            {isPractice ? 'Return' : 'Base'}
          </button>
        </div>
      </div>
    </div>
  );
};
