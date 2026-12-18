import React, { useEffect, useRef, useState } from 'react';
import {
  calculateRpChange,
  getRankTierInfo,
  type ActiveWindow,
  type ArenaMode,
  type MatchmakingOpponentInfo,
  type PlayerRank,
  type PlayerState,
} from '../gameState';
import {
  acceptMatchmakingBotFallback,
  cancelMatchmaking,
  joinMatchmaking,
  pollMatchmaking,
  type SuggestedBotPreview,
} from '../apiClient';
import { CloseRuneIcon, RankCrestShield, VexBossCrestSvg } from '../icons';

interface MatchmakingScreenProps {
  player: PlayerState;
  setPlayer?: React.Dispatch<React.SetStateAction<PlayerState>>;
  initialMode?: ArenaMode;
  fromScenario?: boolean;
  botFallbackTimeoutMs?: number;
  onOpenWindow: (win: ActiveWindow) => void;
  onClose: () => void;
}

interface ResolvedMatchPayload {
  battleId?: string;
  seed?: string;
  nonce?: string;
  duel?: unknown;
  opponent: MatchmakingOpponentInfo;
}

type MatchmakingStage = 'searching' | 'ripple_burst' | 'vs_reveal' | 'entering';

const BASIN_RUNES = [
  { x: 160, y: 18, d: 'M-4 -4 L0 -8 L4 -4 M0 -8 L0 5 M-3 1 L3 1' },
  { x: 256, y: 40, d: 'M-3 -5 L3 5 M3 -5 L-3 5 M0 -6 L0 6' },
  { x: 300, y: 126, d: 'M-4 -4 L2 0 L-4 4 M2 -5 L2 5' },
  { x: 256, y: 214, d: 'M-4 -5 L4 -5 L-2 5 M-3 0 L3 0' },
  { x: 160, y: 236, d: 'M0 -6 L4 0 L0 6 L-4 0 Z M0 -3 L0 3' },
  { x: 64, y: 214, d: 'M-4 5 L0 -5 L4 5 M-3 1 L3 1' },
  { x: 20, y: 126, d: 'M3 -5 L-3 0 L3 5 M-3 -5 L-3 5' },
  { x: 64, y: 40, d: 'M-4 -4 L4 0 L-4 4 M-4 -5 L-4 5' },
] as const;

const BASIN_NOTCHES = Array.from({ length: 16 }, (_, idx) => {
  const angle = (idx / 16) * Math.PI * 2;
  const x1 = 160 + Math.cos(angle) * 134;
  const y1 = 128 + Math.sin(angle) * 98;
  const x2 = 160 + Math.cos(angle) * 141;
  const y2 = 128 + Math.sin(angle) * 104;
  return { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1) };
});

function formatSearchClock(elapsedMs: number): string {
  const totalSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function buildLocalFallbackBot(playerRank: PlayerRank, mode: ArenaMode): SuggestedBotPreview {
  const rankMap: Record<PlayerRank, { name: string; difficulty: SuggestedBotPreview['difficulty']; rp: number; wins: number; losses: number }> = {
    E: { name: mode === '2v2' ? '@EmberInitiate Duo' : '@EmberInitiate', difficulty: 'EASY', rp: 110, wins: 6, losses: 7 },
    D: { name: mode === '2v2' ? '@AshSentry Duo' : '@AshSentry', difficulty: 'EASY', rp: 165, wins: 11, losses: 9 },
    C: { name: mode === '2v2' ? '@Runewarden Duo' : '@Runewarden', difficulty: 'MEDIUM', rp: 240, wins: 16, losses: 11 },
    B: { name: mode === '2v2' ? '@Vex & @Riven' : '@Vex', difficulty: 'MEDIUM', rp: 340, wins: 24, losses: 12 },
    A: { name: mode === '2v2' ? '@Nightblade Duo' : '@Nightblade', difficulty: 'HARD', rp: 470, wins: 33, losses: 14 },
    S: { name: mode === '2v2' ? '@SovereignEcho Duo' : '@SovereignEcho', difficulty: 'ELITE', rp: 680, wins: 45, losses: 13 },
    ASCENDED: { name: mode === '2v2' ? '@FirstShadow Duo' : '@FirstShadow', difficulty: 'ELITE', rp: 920, wins: 64, losses: 12 },
  };
  const pick = rankMap[playerRank] ?? rankMap.E;
  return {
    id: `bot-${playerRank.toLowerCase()}-local`,
    name: pick.name,
    rank: playerRank,
    difficulty: pick.difficulty,
    wins: pick.wins,
    losses: pick.losses,
    rp: pick.rp,
  };
}

export const MatchmakingScreen: React.FC<MatchmakingScreenProps> = ({
  player,
  initialMode = '1v1',
  fromScenario,
  botFallbackTimeoutMs = 20000,
  onOpenWindow,
  onClose,
}) => {
  const [draftMode, setDraftMode] = useState<ArenaMode>(initialMode);
  const [stage, setStage] = useState<MatchmakingStage>('searching');
  const [dotStep, setDotStep] = useState(1);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [showBotPrompt, setShowBotPrompt] = useState(false);
  const [botPromptBusy, setBotPromptBusy] = useState(false);
  const [suggestedBot, setSuggestedBot] = useState<SuggestedBotPreview>(() =>
    buildLocalFallbackBot(player.rank, initialMode),
  );
  const [resolvedMatch, setResolvedMatch] = useState<ResolvedMatchPayload | null>(null);

  const stageRef = useRef<MatchmakingStage>('searching');
  stageRef.current = stage;
  const searchWindowStartRef = useRef<number>(Date.now());
  const transitionTimersRef = useRef<number[]>([]);
  const manualEnterTimerRef = useRef<number | null>(null);
  const resolvedMatchRef = useRef<ResolvedMatchPayload | null>(null);
  resolvedMatchRef.current = resolvedMatch;

  const is2v2 = draftMode === '2v2';
  const playerRankInfo = getRankTierInfo(player.rank);
  const totalGames = Math.max(1, player.wins + player.losses);
  const playerWinRatePct = Math.round((player.wins / totalGames) * 100);

  const activeOpp: MatchmakingOpponentInfo = resolvedMatch?.opponent ?? {
    type: 'BOT',
    botId: suggestedBot.id,
    name: suggestedBot.name,
    rank: suggestedBot.rank,
    rp: suggestedBot.rp,
    wins: suggestedBot.wins,
    losses: suggestedBot.losses,
    difficulty: suggestedBot.difficulty,
  };
  const oppWins = activeOpp.wins;
  const oppLosses = activeOpp.losses;
  const oppWinRatePct = Math.round((oppWins / Math.max(1, oppWins + oppLosses)) * 100);

  const winPreview = calculateRpChange({
    won: true,
    playerRank: player.rank,
    opponentRank: activeOpp.rank,
    winStreak: player.streak,
    is2v2,
  });
  const lossPreview = calculateRpChange({
    won: false,
    playerRank: player.rank,
    opponentRank: activeOpp.rank,
    winStreak: 0,
    is2v2,
  });

  const clearTransitionTimers = () => {
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];
  };

  const launchColiseumWithMatch = (payload: ResolvedMatchPayload) => {
    onOpenWindow({
      type: 'coliseum',
      mode: draftMode,
      fromScenario,
      botId: payload.opponent.botId,
      opponent: payload.opponent,
      matchedBattle:
        payload.battleId && payload.seed && payload.nonce && payload.duel
          ? {
              battleId: payload.battleId,
              seed: payload.seed,
              nonce: payload.nonce,
              duel: payload.duel,
            }
          : undefined,
    });
  };

  const triggerMatchFoundSequence = (payload: ResolvedMatchPayload) => {
    if (stageRef.current !== 'searching') return;
    clearTransitionTimers();
    setShowBotPrompt(false);
    setResolvedMatch(payload);
    resolvedMatchRef.current = payload;
    setStage('ripple_burst');

    const revealTimer = window.setTimeout(() => {
      setStage('vs_reveal');
      const wipeTimer = window.setTimeout(() => {
        setStage('entering');
        const enterTimer = window.setTimeout(() => {
          launchColiseumWithMatch(payload);
        }, 320);
        transitionTimersRef.current.push(enterTimer);
      }, 2200);
      transitionTimersRef.current.push(wipeTimer);
    }, 280);
    transitionTimersRef.current.push(revealTimer);
  };

  useEffect(() => {
    let active = true;
    clearTransitionTimers();
    setStage('searching');
    setElapsedMs(0);
    setDotStep(1);
    setShowBotPrompt(false);
    setResolvedMatch(null);
    setSuggestedBot(buildLocalFallbackBot(player.rank, draftMode));
    const startedAt = Date.now();
    searchWindowStartRef.current = startedAt;

    const handleQueueResponse = (res: Awaited<ReturnType<typeof joinMatchmaking>>) => {
      if (!active || stageRef.current !== 'searching') return;
      if (res.suggestedBot) {
        setSuggestedBot(res.suggestedBot);
      }
      if (res.matchStatus === 'MATCHED' && res.opponent) {
        triggerMatchFoundSequence({
          battleId: res.battleId,
          seed: res.seed,
          nonce: res.nonce,
          duel: res.duel,
          opponent: res.opponent,
        });
      }
    };

    void joinMatchmaking({ mode: draftMode, fromScenario }).then(handleQueueResponse).catch(() => {});

    const tickInterval = window.setInterval(() => {
      if (!active || stageRef.current !== 'searching') return;
      const now = Date.now();
      setElapsedMs(now - startedAt);
      setDotStep((prev) => (prev % 3) + 1);
      if (now - searchWindowStartRef.current >= botFallbackTimeoutMs) {
        setShowBotPrompt(true);
      }
    }, 400);

    const pollInterval = window.setInterval(() => {
      if (!active || stageRef.current !== 'searching') return;
      void pollMatchmaking().then(handleQueueResponse).catch(() => {});
    }, 1200);

    return () => {
      active = false;
      window.clearInterval(tickInterval);
      window.clearInterval(pollInterval);
      clearTransitionTimers();
      if (stageRef.current === 'searching') {
        void cancelMatchmaking();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftMode, fromScenario, botFallbackTimeoutMs]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        void cancelMatchmaking();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      if (manualEnterTimerRef.current !== null) {
        window.clearTimeout(manualEnterTimerRef.current);
      }
    };
  }, [onClose]);

  const handlePlayBotFallback = async () => {
    if (botPromptBusy || stageRef.current !== 'searching') return;
    setBotPromptBusy(true);
    try {
      const res = await acceptMatchmakingBotFallback({
        mode: draftMode,
        fromScenario,
        botId: suggestedBot.id,
      });
      if (res.matchStatus === 'MATCHED' && res.opponent) {
        triggerMatchFoundSequence({
          battleId: res.battleId,
          seed: res.seed,
          nonce: res.nonce,
          duel: res.duel,
          opponent: res.opponent,
        });
        return;
      }
    } catch {
      // Offline / preview fallback below
    } finally {
      setBotPromptBusy(false);
    }
    triggerMatchFoundSequence({
      opponent: {
        type: 'BOT',
        botId: suggestedBot.id,
        name: suggestedBot.name,
        rank: suggestedBot.rank,
        rp: suggestedBot.rp,
        wins: suggestedBot.wins,
        losses: suggestedBot.losses,
        difficulty: suggestedBot.difficulty,
      },
    });
  };

  const handleKeepSearching = () => {
    searchWindowStartRef.current = Date.now();
    setShowBotPrompt(false);
  };

  const handleCancelAll = () => {
    clearTransitionTimers();
    void cancelMatchmaking();
    onClose();
  };

  const handleEnterClashNow = () => {
    if (stage === 'entering') return;
    clearTransitionTimers();
    setStage('entering');
    const payload = resolvedMatchRef.current ?? { opponent: activeOpp };
    manualEnterTimerRef.current = window.setTimeout(() => {
      launchColiseumWithMatch(payload);
    }, 300);
  };

  const matchPhaseAttr =
    stage === 'vs_reveal' || stage === 'entering' ? 'found' : 'searching';

  const ellipsis = dotStep === 1 ? '.' : dotStep === 2 ? '..' : '...';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Arena Matchmaking"
      data-testid="matchmaking-screen"
      data-match-phase={matchPhaseAttr}
      data-match-stage={stage}
      className={`rpg-contain absolute inset-0 bottom-[58px] z-40 flex flex-col justify-between overflow-hidden select-none ${
        stage === 'ripple_burst' ? 'animate-screen-liquid-wobble' : ''
      }`}
      style={{
        backgroundColor: '#030306',
        backgroundImage:
          matchPhaseAttr === 'found'
            ? [
                'radial-gradient(circle at 50% 48%, transparent 42%, rgba(2, 2, 5, 0.88) 100%)',
                'radial-gradient(ellipse 68% 72% at 14% 48%, rgba(16, 185, 129, 0.22), rgba(45, 212, 191, 0.1) 46%, transparent 74%)',
                'radial-gradient(ellipse 68% 72% at 86% 48%, rgba(220, 38, 38, 0.24), rgba(245, 158, 11, 0.12) 46%, transparent 74%)',
                'linear-gradient(180deg, #030306 0%, #090814 54%, #060714 100%)',
              ].join(', ')
            : [
                'radial-gradient(circle at 50% 48%, transparent 44%, rgba(2, 2, 5, 0.86) 100%)',
                'radial-gradient(ellipse 66% 42% at 14% 12%, rgba(138, 75, 24, 0.26), transparent 68%)',
                'radial-gradient(ellipse 74% 48% at 52% 48%, rgba(76, 29, 149, 0.24), transparent 72%)',
                'radial-gradient(ellipse 84% 44% at 50% 96%, rgba(11, 14, 36, 0.85), transparent 74%)',
                'linear-gradient(180deg, #030306 0%, #080612 52%, #0B0E24 100%)',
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
                : 'bg-[#C88438] border-[#FFE08A]'
            }`}
            aria-hidden="true"
          />
          <span className="text-[11px] font-black tracking-[0.2em] text-[#FFE08A] uppercase">
            {matchPhaseAttr === 'found' ? 'Gate Duel Locked' : 'Abyssal Scrying Pool'}
          </span>
        </div>

        <button
          type="button"
          aria-label="Close Matchmaking"
          onClick={() => {
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              navigator.vibrate(10);
            }
            handleCancelAll();
          }}
          className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 active:scale-90 transition-transform"
        >
          <CloseRuneIcon className="w-6.5 h-6.5" />
        </button>
      </header>

      {/* STAGE 1 & RIPPLE BURST: ABYSSAL SCRYING POOL RITUAL */}
      {(stage === 'searching' || stage === 'ripple_burst') && (
        <section className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-3">
          {/* Sculpted Stone Basin + Living Obsidian Pool + Floating Reflection */}
          <div className="relative w-[320px] h-[256px] flex items-center justify-center">
            {/* LAYER 2 & 3: CARVED STONE BASIN RIM + OBSIDIAN SCRYING POOL */}
            <svg
              viewBox="0 0 320 256"
              fill="none"
              className="pointer-events-none absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="basinBevelStone" x1="28" y1="22" x2="292" y2="234" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#6D5037" />
                  <stop offset="22%" stopColor="#352942" />
                  <stop offset="68%" stopColor="#161124" />
                  <stop offset="100%" stopColor="#07050D" />
                </linearGradient>
                <linearGradient id="basinInnerRim" x1="38" y1="30" x2="282" y2="226" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#D69E5C" stopOpacity="0.58" />
                  <stop offset="45%" stopColor="#5B447A" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#05030A" stopOpacity="0.92" />
                </linearGradient>
                <radialGradient id="abyssPoolGradient" cx="48%" cy="46%" r="54%">
                  <stop offset="0%" stopColor="#000000" />
                  <stop offset="50%" stopColor="#0B0A1E" />
                  <stop offset="82%" stopColor="#1A0F2E" />
                  <stop offset="100%" stopColor="#0E091A" />
                </radialGradient>
                <linearGradient id="causticArcGold" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FFE08A" stopOpacity="0" />
                  <stop offset="45%" stopColor="#E0A24A" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#67E8F9" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="causticArcViolet" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#67E8F9" stopOpacity="0" />
                  <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#FFE08A" stopOpacity="0" />
                </linearGradient>
                <clipPath id="scryingPoolClip">
                  <ellipse cx="160" cy="128" rx="131" ry="95" />
                </clipPath>
              </defs>

              {/* Outer drop shadow of carved stone basin */}
              <ellipse cx="163" cy="133" rx="154" ry="118" fill="#010103" />

              {/* Carved Octagonal-Elliptical Stone Basin Rim */}
              <polygon
                points="160,6 266,28 314,128 266,228 160,250 54,228 6,128 54,28"
                fill="#0D0A16"
                stroke="#020105"
                strokeWidth="3"
              />
              <ellipse
                cx="160"
                cy="128"
                rx="149"
                ry="112"
                fill="url(#basinBevelStone)"
                stroke="#C89250"
                strokeOpacity="0.34"
                strokeWidth="1.5"
              />
              <ellipse
                cx="160"
                cy="128"
                rx="137"
                ry="101"
                fill="#07050D"
                stroke="url(#basinInnerRim)"
                strokeWidth="2.5"
              />

              {/* Subtle carved inner-rim notches */}
              <g stroke="#040308" strokeWidth="1.6" strokeLinecap="round" opacity="0.88">
                {BASIN_NOTCHES.map((n, i) => (
                  <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} />
                ))}
              </g>

              {/* Ancient bronze-gold rune engravings inlaid in stone bezel */}
              <g stroke="#B8843E" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" opacity="0.3">
                {BASIN_RUNES.map((r, idx) => (
                  <path key={idx} d={r.d} transform={`translate(${r.x}, ${r.y})`} />
                ))}
              </g>

              {/* Obsidian Scrying Pool Surface + Submerged Caustics & Runes (Animated Element #1) */}
              <g clipPath="url(#scryingPoolClip)">
                <ellipse cx="160" cy="128" rx="131" ry="95" fill="url(#abyssPoolGradient)" />

                <g className="animate-abyss-pool-breathe">
                  {/* Inner water depth contour */}
                  <ellipse
                    cx="160"
                    cy="128"
                    rx="114"
                    ry="80"
                    fill="#070614"
                    fillOpacity="0.55"
                    stroke="#2E1B4B"
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                  />
                  {/* Faint submerged rune ring reflection */}
                  <ellipse
                    cx="160"
                    cy="132"
                    rx="84"
                    ry="56"
                    stroke="#B8843E"
                    strokeOpacity="0.14"
                    strokeWidth="1.2"
                    strokeDasharray="6 10"
                  />
                  {/* 3 Solid curved caustic bands across the obsidian surface */}
                  <path
                    d="M54 96 C94 68, 152 62, 206 74"
                    stroke="url(#causticArcGold)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M108 176 C158 188, 222 182, 266 154"
                    stroke="url(#causticArcViolet)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M72 142 C112 158, 174 162, 238 144"
                    stroke="url(#causticArcGold)"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    opacity="0.72"
                  />
                </g>

                {/* Cast shadow from upper-left carved stone lip falling into the water */}
                <path
                  d="M29 128 A131 95 0 0 1 291 128 A128 84 0 0 0 29 128 Z"
                  fill="#010103"
                  fillOpacity="0.72"
                />
              </g>
            </svg>

            {/* HERO EFFECT: 3 STAGGERED MULTI-GRADIENT LIQUID RIPPLES (Animated Elements #2, #3, #4) */}
            {stage === 'searching' && (
              <>
                <svg
                  viewBox="0 0 160 128"
                  fill="none"
                  aria-hidden="true"
                  className="animate-abyss-ripple-1 pointer-events-none absolute w-[136px] h-[108px]"
                >
                  <defs>
                    <linearGradient id="rippleArcGrad1" x1="18" y1="16" x2="142" y2="112" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFF3C4" stopOpacity="0.96" />
                      <stop offset="46%" stopColor="#67E8F9" stopOpacity="0.82" />
                      <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.72" />
                    </linearGradient>
                  </defs>
                  <ellipse
                    cx="80"
                    cy="64"
                    rx="62"
                    ry="46"
                    stroke="url(#rippleArcGrad1)"
                    strokeWidth="4.2"
                  />
                  <path
                    d="M26 52 A58 42 0 0 1 112 24"
                    stroke="#FFFBEB"
                    strokeOpacity="0.72"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>

                <svg
                  viewBox="0 0 160 128"
                  fill="none"
                  aria-hidden="true"
                  className="animate-abyss-ripple-2 pointer-events-none absolute w-[136px] h-[108px]"
                >
                  <defs>
                    <linearGradient id="rippleArcGrad2" x1="14" y1="14" x2="146" y2="114" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFE08A" stopOpacity="0.88" />
                      <stop offset="52%" stopColor="#38BDF8" stopOpacity="0.65" />
                      <stop offset="100%" stopColor="#4C1D95" stopOpacity="0.78" />
                    </linearGradient>
                  </defs>
                  <ellipse
                    cx="80"
                    cy="64"
                    rx="62"
                    ry="46"
                    stroke="url(#rippleArcGrad2)"
                    strokeWidth="4"
                  />
                  <path
                    d="M28 50 A58 42 0 0 1 108 24"
                    stroke="#FFE08A"
                    strokeOpacity="0.65"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>

                <svg
                  viewBox="0 0 160 128"
                  fill="none"
                  aria-hidden="true"
                  className="animate-abyss-ripple-3 pointer-events-none absolute w-[136px] h-[108px]"
                >
                  <defs>
                    <linearGradient id="rippleArcGrad3" x1="18" y1="16" x2="142" y2="112" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFF3C4" stopOpacity="0.96" />
                      <stop offset="46%" stopColor="#67E8F9" stopOpacity="0.82" />
                      <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.72" />
                    </linearGradient>
                  </defs>
                  <ellipse
                    cx="80"
                    cy="64"
                    rx="62"
                    ry="46"
                    stroke="url(#rippleArcGrad3)"
                    strokeWidth="3.8"
                  />
                  <path
                    d="M32 46 A56 40 0 0 1 116 26"
                    stroke="#67E8F9"
                    strokeOpacity="0.68"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                </svg>

                {/* SECONDARY INWARD RIM DISTURBANCE EVERY ~2.8s (Animated Element #5) */}
                <svg
                  viewBox="0 0 200 150"
                  fill="none"
                  aria-hidden="true"
                  className="animate-abyss-inward-ripple pointer-events-none absolute w-[196px] h-[146px]"
                >
                  <ellipse
                    cx="100"
                    cy="75"
                    rx="84"
                    ry="61"
                    stroke="#A78BFA"
                    strokeOpacity="0.68"
                    strokeWidth="2.8"
                  />
                  <path
                    d="M158 42 A78 56 0 0 1 174 96"
                    stroke="#FFE08A"
                    strokeOpacity="0.62"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>

                {/* VERTICAL RUNE SHIMMER COLUMN + TOP-RIM FLASH + DROPLET (Animated Element #6) */}
                <svg
                  viewBox="0 0 120 190"
                  fill="none"
                  aria-hidden="true"
                  className="animate-abyss-scry-column pointer-events-none absolute w-[120px] h-[190px]"
                >
                  <defs>
                    <linearGradient id="scryColumnGradLocal" x1="0" y1="16" x2="0" y2="176" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFE08A" stopOpacity="0" />
                      <stop offset="42%" stopColor="#67E8F9" stopOpacity="0.16" />
                      <stop offset="78%" stopColor="#FFE08A" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <rect x="44" y="14" width="32" height="156" rx="16" fill="url(#scryColumnGradLocal)" />
                  <path
                    d="M60 32 L64 40 L60 48 L56 40 Z M44 54 L76 54"
                    stroke="#FFE08A"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  {/* Crest top-rim solid white-gold highlight flash on ripple peak */}
                  <path
                    d="M42 54 L60 46 L78 54"
                    stroke="#FFFBEB"
                    strokeOpacity="0.88"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  {/* Tiny vertical droplet ripple ringing beneath crest */}
                  <ellipse
                    cx="60"
                    cy="154"
                    rx="14"
                    ry="5.5"
                    stroke="#FFF3C4"
                    strokeOpacity="0.8"
                    strokeWidth="1.8"
                  />
                </svg>
              </>
            )}

            {/* VIOLENT RIGHT-EDGE LIQUID SHOCKWAVE ON MATCH FOUND */}
            {stage === 'ripple_burst' && (
              <svg
                viewBox="0 0 220 180"
                fill="none"
                aria-hidden="true"
                className="animate-pond-found-surge pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 w-[224px] h-[178px] origin-right"
              >
                <ellipse cx="148" cy="90" rx="92" ry="68" stroke="#FFE08A" strokeWidth="5" />
                <ellipse cx="148" cy="90" rx="68" ry="48" stroke="#2DD4BF" strokeWidth="3.2" />
                <path
                  d="M72 48 A82 60 0 0 0 72 132"
                  stroke="#DC2626"
                  strokeOpacity="0.85"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
            )}

            {/* LAYER 4: FLOATING DUST MOTES ABOVE BASIN (Animated Element #8 - single group) */}
            {stage === 'searching' && (
              <svg
                viewBox="0 0 320 256"
                fill="none"
                aria-hidden="true"
                className="animate-abyss-motes pointer-events-none absolute inset-0 w-full h-full"
              >
                <circle cx="62" cy="112" r="2" fill="#FFE08A" opacity="0.82" />
                <circle cx="96" cy="186" r="1.6" fill="#A78BFA" opacity="0.78" />
                <circle cx="132" cy="66" r="1.5" fill="#E0A24A" opacity="0.72" />
                <circle cx="204" cy="72" r="1.8" fill="#C4B5FD" opacity="0.8" />
                <circle cx="252" cy="136" r="2.1" fill="#FFE08A" opacity="0.76" />
                <circle cx="222" cy="196" r="1.5" fill="#8B5CF6" opacity="0.75" />
                <circle cx="148" cy="204" r="1.4" fill="#E0A24A" opacity="0.68" />
              </svg>
            )}

            {/* CENTER PLAYER PROFILE — FLOATING REFLECTION + INVERTED WATER SILHOUETTE (Animated Element #7) */}
            <div className="animate-abyss-wobble relative z-10 flex flex-col items-center text-center">
              <div className="relative flex flex-col items-center">
                <RankCrestShield rank={player.rank} className="w-[64px] h-[74px]" />
                {/* Inverted, vertically stretched solid liquid reflection silhouette fading into pool */}
                <svg
                  viewBox="0 0 64 42"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none w-[58px] h-[34px] -mt-2 opacity-60"
                  style={{ transform: 'scaleY(-1.18)' }}
                >
                  <defs>
                    <linearGradient id="reflectionSilGradLocal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.34" />
                      <stop offset="52%" stopColor="#8B5CF6" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M32 3 L56 12 L52 30 L32 40 L12 30 L8 12 Z"
                    fill="url(#reflectionSilGradLocal)"
                  />
                </svg>
              </div>

              <span
                className="-mt-4 text-[15.5px] font-black text-[#FFFFFF] tracking-wide leading-none"
                style={{ textShadow: '0 2px 4px #020105' }}
              >
                {player.username}
              </span>

              <div className="mt-1.5 flex items-center gap-1.5">
                <span className="rounded-full px-2.5 py-[3px] bg-[#080612] border border-[#FFE08A]/45 text-[9.5px] font-extrabold text-[#FFE2A8] tabular-nums leading-none">
                  {playerRankInfo.title} • {player.rp.toLocaleString()} RP
                </span>
                <span className="rounded-full px-2 py-[3px] bg-[#080612] border border-[#A78BFA]/40 text-[9.5px] font-bold text-[#E2D9F3] tabular-nums leading-none">
                  {player.wins}W • {player.losses}L
                </span>
              </div>
            </div>
          </div>

          {/* Sleek Dark-Glass Status Capsule + Timer/Season Pill */}
          <div className="mt-2.5 flex flex-col items-center gap-1.5">
            <div
              data-testid="matchmaking-status"
              className="df-match-capsule rounded-full px-4 py-2 flex items-center gap-1"
            >
              <span className="text-[11.5px] font-bold tracking-wide text-[#F8FAFC]">
                {stage === 'ripple_burst'
                  ? 'Opponent signature detected!'
                  : 'Searching the Gate for an opponent'}
              </span>
              {stage === 'searching' && (
                <span
                  aria-hidden="true"
                  className="inline-block w-4 text-left text-[12px] font-black tracking-widest text-[#FFE08A]"
                >
                  {ellipsis}
                </span>
              )}
            </div>

            <div className="rounded-full px-3 py-1 bg-[#090714] border border-[#8B5CF6]/25 text-[10px] font-bold text-[#B8B0D0] tabular-nums">
              Searching {formatSearchClock(elapsedMs)} • Season {player.seasonNumber} • Day{' '}
              {player.seasonDay}/{player.seasonTotalDays}
            </div>
          </div>
        </section>
      )}

      {/* STAGE 2 & 3: DRAMATIC OPPONENT FOUND & VS REVEAL SPLIT */}
      {(stage === 'vs_reveal' || stage === 'entering') && (
        <section className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-3">
          {/* Faint vertical clash seam splitting left emerald-cyan and right crimson-amber blooms */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-[1.5px]"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(255,224,138,0.45) 35%, rgba(220,38,38,0.55) 65%, transparent 100%)',
            }}
          />

          <div className="relative w-full max-w-[358px] flex items-center justify-between gap-2">
            {/* Solid Expanding Liquid Shockwave Ring + Splash Shards between profiles */}
            <svg
              viewBox="0 0 200 200"
              fill="none"
              aria-hidden="true"
              className="animate-clash-shockwave-ring pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[196px] h-[196px] z-0"
            >
              <circle cx="100" cy="100" r="72" stroke="#FFE08A" strokeWidth="4" />
              <circle cx="100" cy="100" r="52" stroke="#2DD4BF" strokeWidth="2.4" />
              <path
                d="M42 48 L56 62 M158 48 L144 62 M40 152 L56 138 M160 152 L144 138"
                stroke="#F59E0B"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>

            {/* LEFT PROFILE: PLAYER (Cool Emerald-Cyan) */}
            <div
              data-testid="vs-player-card"
              className="animate-vs-left relative z-10 flex-1 min-w-0 rounded-2xl p-3 flex flex-col items-center text-center border-t border-l border-[#67E8F9]/65 border-r border-b-2 border-r-[#0F766E] border-b-[#020204]"
              style={{
                background:
                  'radial-gradient(ellipse 84% 58% at 50% 18%, rgba(16, 185, 129, 0.24), #060B12 78%)',
                boxShadow: '2px 4px 0 #020105',
              }}
            >
              {/* Solid liquid aura ellipse behind crest */}
              <div className="relative flex items-center justify-center">
                <svg
                  viewBox="0 0 80 80"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute w-[74px] h-[74px]"
                >
                  <ellipse cx="40" cy="42" rx="34" ry="30" fill="#10B981" fillOpacity="0.18" />
                  <ellipse
                    cx="40"
                    cy="42"
                    rx="32"
                    ry="28"
                    stroke="#2DD4BF"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                  />
                </svg>
                <RankCrestShield rank={player.rank} className="relative z-10 w-[54px] h-[62px]" />
              </div>

              <h2 className="mt-1.5 text-[14px] font-black text-[#FFFFFF] truncate w-full leading-tight">
                {player.username}
              </h2>
              <span className="mt-1 rounded-full px-2 py-[2px] bg-[#052622] border border-[#2DD4BF]/70 text-[8.5px] font-black text-[#99F6E4] uppercase tracking-wider whitespace-nowrap">
                {playerRankInfo.title}
              </span>
              <span className="mt-2 text-[14px] font-black text-[#67E8F9] tabular-nums leading-none">
                {player.rp.toLocaleString()} RP
              </span>
              <span className="mt-1 text-[9.5px] font-bold text-[#CBD5E1] tabular-nums">
                {player.wins}W • {player.losses}L • {playerWinRatePct}%
              </span>
            </div>

            {/* CENTER SCULPTED MOLTEN-GOLD & CRIMSON "VS" SIGIL */}
            <div className="animate-vs-slam relative z-20 shrink-0 flex flex-col items-center justify-center -mx-3">
              <div
                className="w-[56px] h-[56px] rounded-full flex items-center justify-center border-2 border-[#FFFBEB]"
                style={{
                  background:
                    'linear-gradient(155deg, #FFE08A 0%, #D97706 42%, #991B1B 82%, #450A0A 100%)',
                  boxShadow: '0 4px 0 #020105, inset 0 2px 0 rgba(255,255,255,0.78)',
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

            {/* RIGHT PROFILE: OPPONENT (Warm Crimson-Amber) */}
            <div
              data-testid="vs-opponent-card"
              className="animate-vs-right relative z-10 flex-1 min-w-0 rounded-2xl p-3 flex flex-col items-center text-center border-t border-l border-[#FFE08A]/65 border-r border-b-2 border-r-[#991B1B] border-b-[#020204]"
              style={{
                background:
                  'radial-gradient(ellipse 84% 58% at 50% 18%, rgba(220, 38, 38, 0.24), #13070B 78%)',
                boxShadow: '2px 4px 0 #020105',
              }}
            >
              <VexBossCrestSvg className="w-[56px] h-[58px]" />
              <h2 className="mt-2 text-[14px] font-black text-[#FFFFFF] truncate w-full leading-tight">
                {activeOpp.name}
              </h2>
              <span className="mt-1 rounded-full px-2 py-[2px] bg-[#450A0A] border border-[#FFB84D]/75 text-[8.5px] font-black text-[#FFE08A] uppercase tracking-wider whitespace-nowrap">
                {activeOpp.rank}-Rank {activeOpp.type === 'BOT' ? `Bot · ${activeOpp.difficulty ?? 'NORMAL'}` : 'Challenger'}
              </span>
              <span className="mt-2 text-[14px] font-black text-[#FFE08A] tabular-nums leading-none">
                {activeOpp.rp.toLocaleString()} RP
              </span>
              <span className="mt-1 text-[9.5px] font-bold text-[#FECACA] tabular-nums">
                {oppWins}W • {oppLosses}L • {oppWinRatePct}%
              </span>
            </div>
          </div>

          {/* Opponent Found Status & Compact Mode/RP Stakes Capsule (NO Combat Stance) */}
          <div className="animate-vs-stats mt-4 flex flex-col items-center gap-2 w-full max-w-[336px]">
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

      {/* FOOTER CONTROLS: MODE SWITCH + SCULPTED CANCEL / ENTER CLASH */}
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
                  Solo • Win +
                  {
                    calculateRpChange({
                      won: true,
                      playerRank: player.rank,
                      opponentRank: 'B',
                      winStreak: player.streak,
                      is2v2: false,
                    }).rpDelta
                  }{' '}
                  RP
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
                  Duo +@Kael • Win +
                  {
                    calculateRpChange({
                      won: true,
                      playerRank: player.rank,
                      opponentRank: 'B',
                      winStreak: player.streak,
                      is2v2: true,
                    }).rpDelta
                  }{' '}
                  RP
                </span>
              </button>
            </div>

            <button
              type="button"
              data-testid="cancel-matchmaking-btn"
              onClick={handleCancelAll}
              className="w-full h-11 rounded-2xl text-xs font-black tracking-[0.2em] text-[#E2D9F3] uppercase cursor-pointer active:scale-[0.98] border-t border-l border-[#FFE08A]/35 border-r border-b-2 border-r-[#2E1B4B] border-b-[#020105]"
              style={{
                background: 'linear-gradient(180deg, #1B142C 0%, #0D0918 58%, #07050E 100%)',
                boxShadow: '2px 4px 0 #020105, inset 0 1px 0 rgba(255, 224, 138, 0.2)',
              }}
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

      {/* 20-SECOND NO-OPPONENT BOT FALLBACK MODAL (Pure 2D, Zero Blur) */}
      {showBotPrompt && stage === 'searching' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bot Match Prompt"
          data-testid="bot-fallback-modal"
          className="absolute inset-0 z-40 bg-[#04020B]/90 flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-[342px] rounded-[24px] bg-[#0B0718] p-4 flex flex-col items-center text-center gap-3"
            style={{
              borderTop: '1.5px solid rgba(255, 224, 138, 0.55)',
              borderLeft: '1.5px solid rgba(167, 139, 250, 0.38)',
              borderRight: '1.5px solid rgba(220, 38, 38, 0.38)',
              borderBottom: '2px solid #020105',
              boxShadow: '0 14px 28px rgba(1, 0, 5, 0.96)',
            }}
          >
            <VexBossCrestSvg className="w-12 h-12" />
            <div className="flex flex-col gap-1">
              <h2 className="rpg-engraved-title text-[15px] font-black text-[#FFFBEB] leading-snug">
                No real opponents found nearby. Play against a Bot?
              </h2>
              <p className="text-[11px] font-semibold text-[#C4B5FD]">
                {suggestedBot.name} • {suggestedBot.rank}-Rank • {suggestedBot.difficulty} ({suggestedBot.wins}W/{suggestedBot.losses}L)
              </p>
            </div>

            <div className="w-full flex flex-col gap-2 pt-1">
              <button
                type="button"
                data-testid="play-bot-btn"
                disabled={botPromptBusy}
                onClick={() => {
                  void handlePlayBotFallback();
                }}
                className="df-bronze-cta rounded-2xl w-full h-11 flex items-center justify-center text-xs font-black tracking-[0.16em] uppercase cursor-pointer active:scale-[0.98] disabled:opacity-50"
              >
                {botPromptBusy ? 'Summoning Bot...' : 'Play Bot'}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="keep-searching-btn"
                  onClick={handleKeepSearching}
                  className="rounded-xl h-10 bg-[#1B142C] border border-[#8B5CF6]/45 text-[11px] font-black text-[#E9D5FF] uppercase tracking-wider cursor-pointer active:scale-95"
                >
                  Keep Searching
                </button>
                <button
                  type="button"
                  data-testid="cancel-fallback-btn"
                  onClick={handleCancelAll}
                  className="rounded-xl h-10 bg-[#140A12] border border-[#EF4444]/45 text-[11px] font-black text-[#FECACA] uppercase tracking-wider cursor-pointer active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                'radial-gradient(circle, #030306 0%, #090612 68%, #1E0B3B 92%, #2DD4BF 100%)',
            }}
          />
        </div>
      )}
    </div>
  );
};
