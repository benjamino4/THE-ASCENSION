import React, { useEffect, useState } from 'react';
import {
  calculateRpChange,
  getRankTierInfo,
  type ActiveWindow,
  type ArenaMode,
  type PlayerState,
} from '../gameState';
import { CloseRuneIcon, RankCrestShield, VexBossCrestSvg } from '../icons';

interface MatchmakingScreenProps {
  player: PlayerState;
  setPlayer?: React.Dispatch<React.SetStateAction<PlayerState>>;
  initialMode?: ArenaMode;
  fromScenario?: boolean;
  onOpenWindow: (win: ActiveWindow) => void;
  onClose: () => void;
}

type MatchmakingStage = 'searching' | 'ripple_burst' | 'vs_reveal' | 'entering';

export const MatchmakingScreen: React.FC<MatchmakingScreenProps> = ({
  player,
  initialMode = '1v1',
  fromScenario,
  onOpenWindow,
  onClose,
}) => {
  const [draftMode, setDraftMode] = useState<ArenaMode>(initialMode);
  const [stage, setStage] = useState<MatchmakingStage>('searching');

  const is2v2 = draftMode === '2v2';
  const playerRankInfo = getRankTierInfo(player.rank);
  const totalGames = Math.max(1, player.wins + player.losses);
  const playerWinRatePct = Math.round((player.wins / totalGames) * 100);

  const oppWins = is2v2 ? 34 : 28;
  const oppLosses = is2v2 ? 11 : 9;
  const oppWinRatePct = Math.round((oppWins / (oppWins + oppLosses)) * 100);

  const winPreview = calculateRpChange({
    won: true,
    playerRank: player.rank,
    opponentRank: 'B',
    winStreak: player.streak,
    is2v2,
  });
  const lossPreview = calculateRpChange({
    won: false,
    playerRank: player.rank,
    opponentRank: 'B',
    winStreak: 0,
    is2v2,
  });

  // 3-Stage Flow:
  // Stage 1: Wobble Water Surface ('searching') -> 1350ms
  // Transition Burst: Right-edge liquid ripple shockwave ('ripple_burst') -> 260ms
  // Stage 2: Opponent Found & VS Reveal ('vs_reveal') -> 2200ms auto-advance OR tap ENTER CLASH
  // Stage 3: Arena Liquid Wipe ('entering') -> 320ms -> coliseum
  useEffect(() => {
    setStage('searching');
    let wipeTimer = 0;
    let enterTimer = 0;

    const burstTimer = window.setTimeout(() => {
      setStage('ripple_burst');
    }, 1350);

    const revealTimer = window.setTimeout(() => {
      setStage('vs_reveal');
      wipeTimer = window.setTimeout(() => {
        setStage('entering');
        enterTimer = window.setTimeout(() => {
          onOpenWindow({
            type: 'coliseum',
            mode: draftMode,
            fromScenario,
          });
        }, 320);
      }, 2350);
    }, 1610);

    return () => {
      window.clearTimeout(burstTimer);
      window.clearTimeout(revealTimer);
      window.clearTimeout(wipeTimer);
      window.clearTimeout(enterTimer);
    };
  }, [draftMode, fromScenario, onOpenWindow]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleEnterClashNow = () => {
    if (stage === 'entering') return;
    setStage('entering');
    window.setTimeout(() => {
      onOpenWindow({
        type: 'coliseum',
        mode: draftMode,
        fromScenario,
      });
    }, 300);
  };

  const matchPhaseAttr =
    stage === 'vs_reveal' || stage === 'entering' ? 'found' : 'searching';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Arena Matchmaking"
      data-testid="matchmaking-screen"
      data-match-phase={matchPhaseAttr}
      data-match-stage={stage}
      className="rpg-contain absolute inset-0 bottom-[58px] z-40 flex flex-col justify-between overflow-hidden select-none"
      style={{
        backgroundColor: '#050408',
        backgroundImage:
          matchPhaseAttr === 'found'
            ? [
                'radial-gradient(ellipse 68% 72% at 14% 48%, rgba(45, 212, 191, 0.22), rgba(56, 189, 248, 0.08) 46%, transparent 72%)',
                'radial-gradient(ellipse 68% 72% at 86% 48%, rgba(220, 38, 38, 0.24), rgba(245, 158, 11, 0.1) 46%, transparent 72%)',
                'linear-gradient(180deg, #050408 0%, #090710 52%, #050408 100%)',
              ].join(', ')
            : [
                'radial-gradient(ellipse 72% 44% at 12% 10%, rgba(245, 158, 11, 0.22), transparent 68%)',
                'radial-gradient(ellipse 72% 46% at 88% 90%, rgba(124, 58, 237, 0.24), transparent 72%)',
                'linear-gradient(180deg, #050408 0%, #0A0812 52%, #050408 100%)',
              ].join(', '),
      }}
    >
      {/* TOP BAR */}
      <header className="relative z-20 shrink-0 px-3.5 pt-2.5 pb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rotate-45 border ${
              matchPhaseAttr === 'found'
                ? 'bg-[#2DD4BF] border-[#ECFEFF]'
                : 'bg-[#F59E0B] border-[#FEF3C7]'
            }`}
            aria-hidden="true"
          />
          <span className="text-[11px] font-black tracking-[0.2em] text-[#FFE08A] uppercase">
            {matchPhaseAttr === 'found' ? 'Gate Duel Locked' : 'Gate Coliseum • Matchmaking'}
          </span>
        </div>

        <button
          type="button"
          aria-label="Close Matchmaking"
          onClick={onClose}
          className="w-8 h-8 rounded-lg bg-[#0D0B14] border border-[#FFE2A8]/25 flex items-center justify-center text-[#E2E8F0] cursor-pointer active:scale-95"
        >
          <CloseRuneIcon className="w-4.5 h-4.5" />
        </button>
      </header>

      {/* STAGE 1 & RIPPLE BURST: WOBBLE OBSIDIAN WATER POND */}
      {(stage === 'searching' || stage === 'ripple_burst') && (
        <section className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-3">
          {/* Flat Dark Circular Obsidian Water Pond + Concentric Ripple Rings */}
          <div className="relative w-[290px] h-[250px] flex items-center justify-center">
            <svg
              viewBox="0 0 290 250"
              fill="none"
              className="pointer-events-none absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="obsidianPondFill" cx="46%" cy="44%" r="58%">
                  <stop offset="0%" stopColor="#141126" />
                  <stop offset="52%" stopColor="#090813" />
                  <stop offset="86%" stopColor="#05040A" />
                  <stop offset="100%" stopColor="#030206" />
                </radialGradient>
                <linearGradient id="pondRimSheen" x1="25" y1="30" x2="265" y2="220" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFE08A" stopOpacity="0.6" />
                  <stop offset="48%" stopColor="#38BDF8" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#A855F7" stopOpacity="0.52" />
                </linearGradient>
              </defs>

              {/* Outer stone basin shadow & layered deep indigo-black water ellipses */}
              <ellipse cx="145" cy="128" rx="134" ry="104" fill="#020105" />
              <ellipse
                cx="145"
                cy="125"
                rx="130"
                ry="100"
                fill="url(#obsidianPondFill)"
                stroke="url(#pondRimSheen)"
                strokeWidth="2"
              />
              <ellipse
                cx="145"
                cy="125"
                rx="114"
                ry="86"
                fill="#070610"
                stroke="#38BDF8"
                strokeOpacity="0.18"
                strokeWidth="1"
              />
              <ellipse
                cx="145"
                cy="125"
                rx="88"
                ry="66"
                fill="#05040B"
                stroke="#A855F7"
                strokeOpacity="0.16"
                strokeWidth="1"
              />
              {/* Crisp liquid top-left meniscus glint */}
              <path
                d="M48 76C74 44 128 32 184 36"
                stroke="#FFFBEB"
                strokeOpacity="0.35"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>

            {/* 3 Staggered Concentric Water Ripple Ellipses (Searching) */}
            {stage === 'searching' && (
              <>
                <svg
                  viewBox="0 0 180 140"
                  fill="none"
                  aria-hidden="true"
                  className="animate-pond-ripple-1 pointer-events-none absolute w-[156px] h-[122px]"
                >
                  <ellipse cx="90" cy="70" rx="76" ry="56" stroke="#38BDF8" strokeWidth="1.4" />
                </svg>
                <svg
                  viewBox="0 0 180 140"
                  fill="none"
                  aria-hidden="true"
                  className="animate-pond-ripple-2 pointer-events-none absolute w-[156px] h-[122px]"
                >
                  <ellipse cx="90" cy="70" rx="76" ry="56" stroke="#FFE08A" strokeWidth="1.2" />
                </svg>
                <svg
                  viewBox="0 0 180 140"
                  fill="none"
                  aria-hidden="true"
                  className="animate-pond-ripple-3 pointer-events-none absolute w-[156px] h-[122px]"
                >
                  <ellipse cx="90" cy="70" rx="76" ry="56" stroke="#A855F7" strokeWidth="1.3" />
                </svg>

                {/* Faint Secondary Ripple From Right Edge of Pond */}
                <svg
                  viewBox="0 0 100 80"
                  fill="none"
                  aria-hidden="true"
                  className="animate-pond-edge-ripple pointer-events-none absolute right-[24px] top-[84px] w-[72px] h-[58px]"
                >
                  <ellipse cx="50" cy="40" rx="40" ry="30" stroke="#F59E0B" strokeWidth="1.2" />
                </svg>
              </>
            )}

            {/* Sharp Liquid Shockwave Burst from Right Edge into Stage 2 VS Reveal */}
            {stage === 'ripple_burst' && (
              <svg
                viewBox="0 0 220 180"
                fill="none"
                aria-hidden="true"
                className="animate-pond-found-surge pointer-events-none absolute w-[196px] h-[160px]"
              >
                <ellipse cx="110" cy="90" rx="88" ry="68" stroke="#FFE08A" strokeWidth="4" />
                <ellipse cx="110" cy="90" rx="68" ry="50" stroke="#2DD4BF" strokeWidth="2.5" />
              </svg>
            )}

            {/* Center Pond Crest + Player Identity Gently Wobbling on Water Surface */}
            <div className="animate-pond-wobble relative z-10 flex flex-col items-center text-center">
              <div className="relative flex items-center justify-center">
                <RankCrestShield rank={player.rank} className="w-[62px] h-[72px]" />
              </div>
              <span className="mt-1.5 text-[15px] font-black text-[#FFFFFF] tracking-wide leading-none">
                {player.username}
              </span>
              <span className="mt-1 rounded-full px-2.5 py-[3px] bg-[#0B0914] border border-[#FFE08A]/45 text-[9.5px] font-extrabold text-[#FFE08A] tabular-nums leading-none">
                {playerRankInfo.title} • {player.rp.toLocaleString()} RP
              </span>
            </div>
          </div>

          {/* Sleek Dark-Glass Searching Pill */}
          <div
            data-testid="matchmaking-status"
            className="mt-3 df-match-capsule rounded-full px-4 py-2 flex items-center gap-1.5"
          >
            <span className="text-[11.5px] font-bold tracking-wide text-[#F8FAFC]">
              {stage === 'ripple_burst'
                ? 'Opponent signature detected!'
                : 'Searching the Gate for an opponent'}
            </span>
            {stage === 'searching' && (
              <span
                aria-hidden="true"
                className="animate-search-pulse text-[12px] font-black tracking-widest text-[#FFE08A]"
              >
                ...
              </span>
            )}
          </div>
        </section>
      )}

      {/* STAGE 2 & 3: OPPONENT FOUND & VS REVEAL SPLIT */}
      {(stage === 'vs_reveal' || stage === 'entering') && (
        <section className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-3">
          <div className="relative w-full max-w-[358px] flex items-center justify-between gap-2">
            {/* Center 2D Liquid Shockwave Ring across VS center */}
            <svg
              viewBox="0 0 180 180"
              fill="none"
              aria-hidden="true"
              className="animate-clash-shockwave-ring pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[176px] h-[176px] z-0"
            >
              <circle cx="90" cy="90" r="68" stroke="#FFE08A" strokeWidth="3.5" />
              <circle cx="90" cy="90" r="48" stroke="#2DD4BF" strokeWidth="2" />
            </svg>

            {/* LEFT PROFILE: PLAYER (Cool Jade-Cyan) */}
            <div
              data-testid="vs-player-card"
              className="animate-vs-left relative z-10 flex-1 min-w-0 rounded-2xl p-3 flex flex-col items-center text-center border-t border-l border-[#67E8F9]/65 border-r border-b-2 border-r-[#0F766E] border-b-[#020204]"
              style={{
                background:
                  'radial-gradient(ellipse 80% 55% at 50% 18%, rgba(45, 212, 191, 0.2), #070A12 78%)',
                boxShadow: '2px 4px 0 #020105',
              }}
            >
              <RankCrestShield rank={player.rank} className="w-[54px] h-[62px]" />
              <h2 className="mt-1.5 text-[14px] font-black text-[#FFFFFF] truncate w-full leading-tight">
                {player.username}
              </h2>
              <span className="mt-1 rounded-full px-2 py-[2px] bg-[#062623] border border-[#2DD4BF]/70 text-[8.5px] font-black text-[#99F6E4] uppercase tracking-wider whitespace-nowrap">
                {playerRankInfo.title}
              </span>
              <span className="mt-2 text-[14px] font-black text-[#67E8F9] tabular-nums leading-none">
                {player.rp.toLocaleString()} RP
              </span>
              <span className="mt-1 text-[9.5px] font-bold text-[#CBD5E1] tabular-nums">
                {player.wins}W • {player.losses}L • {playerWinRatePct}%
              </span>
            </div>

            {/* CENTER SCULPTED BRONZE-GOLD & CRIMSON "VS" SIGIL */}
            <div className="animate-vs-slam relative z-20 shrink-0 flex flex-col items-center justify-center -mx-3">
              <div
                className="w-[54px] h-[54px] rounded-full flex items-center justify-center border-2 border-[#FFFFFF]"
                style={{
                  background:
                    'linear-gradient(155deg, #FFE08A 0%, #D97706 42%, #991B1B 82%, #450A0A 100%)',
                  boxShadow: '0 4px 0 #020105, inset 0 1.5px 0 rgba(255,255,255,0.72)',
                }}
              >
                <span
                  className="rpg-engraved-title text-[20px] font-black tracking-tight text-[#FFFFFF] leading-none"
                  style={{ textShadow: '0 2px 0 #1A0505' }}
                >
                  VS
                </span>
              </div>
            </div>

            {/* RIGHT PROFILE: OPPONENT (Warm Amber-Crimson) */}
            <div
              data-testid="vs-opponent-card"
              className="animate-vs-right relative z-10 flex-1 min-w-0 rounded-2xl p-3 flex flex-col items-center text-center border-t border-l border-[#FFE08A]/65 border-r border-b-2 border-r-[#991B1B] border-b-[#020204]"
              style={{
                background:
                  'radial-gradient(ellipse 80% 55% at 50% 18%, rgba(245, 158, 11, 0.22), #12070B 78%)',
                boxShadow: '2px 4px 0 #020105',
              }}
            >
              <VexBossCrestSvg className="w-[56px] h-[58px]" />
              <h2 className="mt-2 text-[14px] font-black text-[#FFFFFF] truncate w-full leading-tight">
                {is2v2 ? '@Vex & @Riven' : '@Vex'}
              </h2>
              <span className="mt-1 rounded-full px-2 py-[2px] bg-[#450A0A] border border-[#FFB84D]/75 text-[8.5px] font-black text-[#FFE08A] uppercase tracking-wider whitespace-nowrap">
                {is2v2 ? 'B-Rank Duo' : 'B-Rank Elite'}
              </span>
              <span className="mt-2 text-[14px] font-black text-[#FFE08A] tabular-nums leading-none">
                420 RP
              </span>
              <span className="mt-1 text-[9.5px] font-bold text-[#FECACA] tabular-nums">
                {oppWins}W • {oppLosses}L • {oppWinRatePct}%
              </span>
            </div>
          </div>

          {/* Opponent Found Status & Mode/RP Stakes Capsule (Zero Combat Stance) */}
          <div className="mt-4 flex flex-col items-center gap-2 w-full max-w-[336px]">
            <span
              data-testid="matchmaking-status"
              className="text-[10.5px] font-black tracking-[0.22em] text-[#2DD4BF] uppercase"
            >
              OPPONENT FOUND • DUEL COMMENCING
            </span>
            <div className="df-match-capsule w-full rounded-full px-4 py-2 flex items-center justify-center text-[11px] font-black text-[#FFFBEB] tabular-nums">
              <span>
                {is2v2 ? '2v2 Twin Vessel' : '1v1 Arena'} • Win +{winPreview.rpDelta} RP • Loss{' '}
                {lossPreview.rpDelta} RP
              </span>
            </div>
          </div>
        </section>
      )}

      {/* FOOTER CONTROLS: MODE SWITCH + CANCEL / ENTER CLASH */}
      <footer className="relative z-20 shrink-0 px-3.5 pb-3.5 flex flex-col gap-2">
        {matchPhaseAttr === 'searching' ? (
          <>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Battle Mode">
              <button
                type="button"
                data-testid="mode-1v1-btn"
                aria-pressed={draftMode === '1v1'}
                onClick={() => setDraftMode('1v1')}
                className={`df-match-capsule rounded-2xl py-2 px-2.5 flex flex-col items-center text-center cursor-pointer transition-colors ${
                  draftMode === '1v1'
                    ? 'border-[#FFE08A] ring-1 ring-[#F59E0B]/70 text-[#FFFBEB]'
                    : 'text-[#94A3B8] opacity-85'
                }`}
              >
                <span className="text-[11px] font-black tracking-wider uppercase">1v1 ARENA</span>
                <span className="text-[8.5px] font-bold opacity-85">
                  Solo • Win +{calculateRpChange({ won: true, playerRank: player.rank, opponentRank: 'B', winStreak: player.streak, is2v2: false }).rpDelta} RP
                </span>
              </button>

              <button
                type="button"
                data-testid="mode-2v2-btn"
                aria-pressed={draftMode === '2v2'}
                onClick={() => setDraftMode('2v2')}
                className={`df-match-capsule rounded-2xl py-2 px-2.5 flex flex-col items-center text-center cursor-pointer transition-colors ${
                  draftMode === '2v2'
                    ? 'border-[#2DD4BF] ring-1 ring-[#67E8F9]/70 text-[#ECFEFF]'
                    : 'text-[#94A3B8] opacity-85'
                }`}
              >
                <span className="text-[11px] font-black tracking-wider uppercase">2v2 TWIN VESSEL</span>
                <span className="text-[8.5px] font-bold opacity-85">
                  Duo +@Kael • Win +{calculateRpChange({ won: true, playerRank: player.rank, opponentRank: 'B', winStreak: player.streak, is2v2: true }).rpDelta} RP
                </span>
              </button>
            </div>

            <button
              type="button"
              data-testid="cancel-matchmaking-btn"
              onClick={onClose}
              className="w-full h-11 rounded-2xl bg-[#100D18] border-t border-white/25 border-b-2 border-[#020105] text-xs font-black tracking-[0.2em] text-[#CBD5E1] uppercase cursor-pointer active:scale-[0.98]"
            >
              CANCEL
            </button>
          </>
        ) : (
          <button
            type="button"
            data-testid="enter-clash-btn"
            onClick={handleEnterClashNow}
            className="df-bronze-cta rounded-2xl w-full h-12 flex items-center justify-center text-sm font-black tracking-[0.18em] uppercase cursor-pointer active:scale-[0.98] transition-transform"
          >
            {stage === 'entering'
              ? 'ENTERING COLISEUM...'
              : is2v2
                ? 'ENTER 2V2 CLASH'
                : 'ENTER CLASH'}
          </button>
        )}
      </footer>

      {/* STAGE 3: SMOOTH SOLID 2D LIQUID WIPE COLLAPSE INTO ARENA */}
      {stage === 'entering' && (
        <div
          aria-hidden="true"
          className="animate-liquid-wipe pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
        >
          <div
            className="w-[320px] h-[320px] rounded-full border-4 border-[#FFE08A]"
            style={{
              background:
                'radial-gradient(circle, #050408 0%, #090612 68%, #1E0B3B 92%, #2DD4BF 100%)',
            }}
          />
        </div>
      )}
    </div>
  );
};
