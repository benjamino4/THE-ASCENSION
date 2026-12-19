import React, { useEffect, useId, useState } from 'react';
import type { ArenaCard, ColiseumDuelState } from '../arenaEngine';
import { getNextRankThreshold, getRankTierInfo, type PlayerState } from '../gameState';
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

const SculptedResultCrest: React.FC<{
  outcome: 'VICTORY' | 'DRAW' | 'DEFEAT';
  className?: string;
}> = ({ outcome, className = 'w-12 h-12' }) => {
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
            <stop offset="82%" stopColor="#FF5C7A" />
            <stop offset="100%" stopColor="#9E2A3B" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="59" rx="18" ry="3.5" fill="rgba(18, 10, 22, 0.72)" />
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
        <circle cx="32" cy="11" r="2.2" fill="#FFF6E9" />
      </svg>
    );
  }

  if (outcome === 'DRAW') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="58" rx="16" ry="3" fill="rgba(14, 10, 18, 0.72)" />
        <polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#1C2230" stroke="#2BE0C8" strokeWidth="2" />
        <polygon points="32,14 46,23 46,41 32,50 18,41 18,23" fill="#242B3B" stroke="#FFF6E9" strokeWidth="1" />
        <rect x="23" y="29" width="18" height="3" rx="1" fill="#2BE0C8" />
        <rect x="23" y="35" width="18" height="3" rx="1" fill="#F5B94A" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`df-obs-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5C4E68" />
          <stop offset="45%" stopColor="#2A2033" />
          <stop offset="100%" stopColor="#141117" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="59" rx="17" ry="3.2" fill="rgba(12, 8, 14, 0.86)" />
      <g transform="translate(-1.5 1.5) rotate(-4 24 32)">
        <polygon
          points="12,24 22,16 28,26 30,10 31,28 28,36 31,45 27,54 16,42"
          fill={`url(#df-obs-${uid})`}
          stroke="#FFF6E9"
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
      </g>
      <g transform="translate(2 2) rotate(5 40 32)">
        <polygon
          points="35,13 39,26 45,17 53,24 48,42 35,54 33,44 36,35 33,27"
          fill={`url(#df-obs-${uid})`}
          stroke="#FF5C7A"
          strokeWidth="1.2"
        />
      </g>
      <polygon points="31,20 34,27 30,36 34,45 31,51 29,44 32,35 29,28" fill="#FF5C7A" fillOpacity="0.82" />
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

  // Finite count-up animation for RP & Cores (completes in ~700ms; no continuous loop)
  useEffect(() => {
    const targetRp = duel.rpReward || 0;
    const targetCores = coresEarned;
    const startTotalRp = Math.max(0, postPlayer.rp - targetRp);
    const durationMs = 700;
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
  const animRpSigned = animRpDelta >= 0 ? `+${animRpDelta}` : `${animRpDelta}`;
  const rankInfo = getRankTierInfo(postPlayer.rank);
  const nextThreshold =
    postPlayer.rank === 'ASCENDED'
      ? null
      : getNextRankThreshold(postPlayer.rank, postPlayer.rp);
  const rpRatio = nextThreshold
    ? Math.max(0.04, Math.min(1, nextThreshold.progressRatio))
    : 1;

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

  return (
    <div
      data-testid="victory-screen"
      data-outcome={outcome}
      className={`absolute inset-0 z-50 h-[100dvh] flex flex-col justify-between px-3.5 pt-3 pb-3 overflow-hidden animate-window-enter ${
        isVictory
          ? 'realm-victory-aurora'
          : isDraw
            ? 'realm-abyssal-rift'
            : 'realm-defeat-dusk'
      }`}
    >
      {/* Top Result Banner + Live Rank & RP Progress Card */}
      <div className="relative z-10 flex flex-col gap-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0 w-12 h-12 flex items-center justify-center">
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <ShockwaveBurst
                  variant={isVictory ? 'victory' : isDraw ? 'mage' : 'defeat'}
                  triggerKey={burstKey}
                  className="w-[132px] h-[98px] shrink-0"
                />
              </div>
              <div className={`relative z-10 ${isVictory ? 'animate-crest-slam' : 'animate-crest-sink'}`}>
                <SculptedResultCrest outcome={outcome} className="w-11 h-11" />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[26px] font-extrabold tracking-tight text-[#FFF6E9] leading-none">
                  {isVictory ? (isFinalTrial ? 'Ascended' : 'Victory') : isDraw ? 'Stalemate' : 'Defeat'}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide shrink-0 ${
                    isVictory
                      ? 'bg-[#F5B94A] text-[#1A1104]'
                      : isDraw
                        ? 'bg-[#2BE0C8] text-[#08201D]'
                        : 'bg-[#FF5C7A] text-white'
                  }`}
                >
                  {duel.mode}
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
            onClick={() => {
              if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(10);
              }
              onClose();
            }}
            aria-label="Close Result Screen"
            className="apple-card w-9 h-9 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
          >
            <CloseRuneIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Live Rank Crest + RP Progress Bar to Next Rank Threshold */}
        <div
          data-testid="victory-rank-progress"
          className="apple-card rounded-[24px] p-3 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-2.5">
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
                <p className="text-[11px] font-medium text-white/55 truncate">
                  {postPlayer.username} · {postPlayer.wins}W {postPlayer.losses}L · {winRatePct}% WR · Streak x{postPlayer.streak}
                </p>
              </div>
            </div>

            <span
              data-testid="victory-rp-delta"
              className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold tabular-nums shrink-0 ${
                duel.rpReward > 0
                  ? 'bg-[#2BE07A]/20 text-[#2BE07A] border border-[#2BE07A]/50'
                  : duel.rpReward < 0
                    ? 'bg-[#FF5C7A]/20 text-[#FF8FA3] border border-[#FF5C7A]/50'
                    : 'bg-white/10 text-white/75'
              }`}
            >
              {duel.rpReward > 0 ? '↑' : duel.rpReward < 0 ? '↓' : ''} {animRpSigned} RP
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10.5px] font-bold tabular-nums">
              <span className="text-white/55 truncate">
                {nextThreshold ? `Next: ${nextThreshold.nextTitle}` : 'Pantheon Eternal'}
              </span>
              <span className="text-[#F5B94A] shrink-0">
                {nextThreshold ? `${postPlayer.rp} / ${nextThreshold.nextFloor} RP` : `${postPlayer.rp} RP`}
              </span>
            </div>
            <div className="relative h-2.5 w-full rounded-full bg-[#120E16] p-[2px] overflow-hidden">
              <div
                className="rpg-bar-fill h-full w-full rounded-full"
                style={{
                  transform: `scaleX(${rpRatio})`,
                  background: 'linear-gradient(90deg, #2BE07A 0%, #F5B94A 65%, #FF5C7A 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Center Tilted Best Match Card Pedestal */}
      <div className="relative flex flex-col items-center justify-center my-0.5 shrink-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[224px] h-[180px] rounded-full"
          style={{ background: bestCardRadialGlow }}
        />

        <div className="relative w-[220px] h-[184px] flex items-center justify-center">
          <AscendedEngravedWatermarkSvg
            isVictory={isVictory || isDraw}
            className="pointer-events-none absolute inset-0 m-auto w-[220px] h-[170px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[4px] left-1/2 -translate-x-1/2 w-[124px] h-[10px] rounded-full bg-[#09070D]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -bottom-1 inset-x-0 text-center text-[9px] font-extrabold tracking-[0.18em] uppercase text-white/45"
          >
            {isVictory ? 'Best Match Card' : 'Last Vanguard Vessel'}
          </span>

          {bestCard && (
            <div
              className={`relative z-10 scale-[0.84] origin-center overflow-hidden rounded-[18px] ${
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

      {/* Clean Apple-Card Stat Rows (Player HP vs Card HP clearly labeled) */}
      <div className="relative z-10 flex flex-col gap-1.5 shrink-0">
        <div className="apple-card rounded-[20px] px-3.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <TrophySolidIcon className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-[#FFF6E9] leading-tight truncate">
                {isFinalTrial ? 'Pantheon Trial Reward' : is2v2 ? 'Team Battle Reward' : 'Battle Reward'}
              </p>
              <p className="text-[10px] font-medium text-white/55 truncate">
                {duel.rpBreakdown?.upsetBonus ? 'Upset Bonus' : rankInfo.title}
                {(duel.rpBreakdown?.streakBonus ?? 0) > 0 ? ` · Streak +${duel.rpBreakdown?.streakBonus}` : ''}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[13px] font-extrabold text-[#F5B94A] tabular-nums shrink-0">
            <CoreCoinIcon className="w-4 h-4" /> +{animCores}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div className="apple-card rounded-[18px] px-3 py-1.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <HeartSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-bold text-white/80 truncate">
                {is2v2 ? 'Team Player HP' : 'Player HP'}
              </span>
            </div>
            <span className="text-[12px] font-extrabold text-[#2BE0C8] tabular-nums shrink-0">
              {duel.playerHp}/{duel.playerMaxHp}
            </span>
          </div>

          <div className="apple-card rounded-[18px] px-3 py-1.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <SkullSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-bold text-white/80 truncate">
                {duel.playerGraveyard.length > 0 ? 'Graveyard' : 'Deployed'}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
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
              <span className="text-[12px] font-extrabold text-[#FFF6E9] tabular-nums">
                {duel.playerGraveyard.length > 0 ? duel.playerGraveyard.length : duel.playedCards.length}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div className="apple-card rounded-[18px] px-3 py-1.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 min-w-0">
              <HammerSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-bold text-white/80 truncate">Dmg Dealt</span>
            </div>
            <span className="text-[12px] font-extrabold text-[#F5B94A] tabular-nums">{duel.totalDamageDealt}</span>
          </div>
          <div className="apple-card rounded-[18px] px-3 py-1.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 min-w-0">
              <ShieldSolidIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-bold text-white/80 truncate">Dmg Taken</span>
            </div>
            <span className="text-[12px] font-extrabold text-[#2BE0C8] tabular-nums">{duel.totalDamageTaken}</span>
          </div>
        </div>

        <div
          data-testid="victory-damaged-cards-row"
          className="apple-card rounded-[18px] px-3 py-1.5 flex items-center justify-between gap-2"
        >
          <span className="text-[11px] font-bold text-white/80 shrink-0">
            Card HP Damaged ({duel.damagedCards?.length ?? 0})
          </span>
          <div className="flex items-center gap-1 overflow-hidden">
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
            className="apple-card w-full h-9 rounded-full border border-[#F5B94A]/70 text-[11px] font-extrabold tracking-wide text-[#F5B94A] uppercase cursor-pointer active:scale-[0.98] transition-transform"
          >
            Arise · Extract Shadow ({duel.extractedShadow.name})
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
            className="apple-card h-11 rounded-full text-[12px] font-extrabold text-[#FFF6E9] cursor-pointer active:scale-95 transition-transform"
          >
            {shareCopied ? 'Copied!' : 'Share'}
          </button>

          <button
            type="button"
            onClick={onRetry}
            className={`h-11 rounded-full text-[12px] font-extrabold cursor-pointer active:scale-95 transition-transform ${
              isVictory ? 'apple-cta-coral' : 'apple-cta-coral'
            }`}
          >
            Retry Duel
          </button>

          <button
            type="button"
            onClick={onClose}
            className="apple-cta-green h-11 rounded-full text-[12px] font-extrabold cursor-pointer active:scale-95 transition-transform"
          >
            Base
          </button>
        </div>
      </div>
    </div>
  );
};
