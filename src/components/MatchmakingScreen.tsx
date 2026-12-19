import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  calculateRpChange,
  computeClashAdvantage,
  getNormalizedDeckSlots,
  getRankTierInfo,
  toggleDeckCardSlot,
  type ActiveWindow,
  type ArenaMode,
  type MatchmakingOpponentInfo,
  type PlayerRank,
  type PlayerState,
  type ShadowCard,
} from '../gameState';
import {
  acceptMatchmakingBotFallback,
  cancelMatchmaking,
  joinMatchmaking,
  pollMatchmaking,
  updateServerDeckSlot,
  type SuggestedBotPreview,
} from '../apiClient';
import { CloseRuneIcon, RankCrestShield, VexBossCrestSvg } from '../icons';
import { CardVectorIllustration } from './CardIllustrations';
import { ShockwaveBurst, SurfaceRippleEcho } from './ShockwaveFx';

interface MatchmakingScreenProps {
  player: PlayerState;
  setPlayer?: React.Dispatch<React.SetStateAction<PlayerState>>;
  initialMode?: ArenaMode;
  fromScenario?: boolean;
  botFallbackTimeoutMs?: number;
  countdownSeconds?: number;
  onOpenWindow: (win: ActiveWindow) => void;
  onClose: () => void;
}

interface ResolvedMatchPayload {
  battleId?: string;
  seed?: string;
  nonce?: string;
  duel?: unknown;
  opponent: MatchmakingOpponentInfo;
  autoMatchedBot?: boolean;
  notice?: string;
}

type MatchmakingStage = 'searching' | 'ripple_burst' | 'vs_reveal' | 'entering';

const CLASH_COUNTDOWN_DEFAULT = 30;
const AUTO_BOT_FALLBACK_DEFAULT_MS = 10_000;

function formatSearchClock(elapsedMs: number): string {
  const totalSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function buildAutoFallbackNotice(botName: string): string {
  return `No real opponents nearby — matching you with an equal-rank Gate Bot (${botName} • Same Rank).`;
}

function buildLocalFallbackBot(playerRank: PlayerRank, mode: ArenaMode): SuggestedBotPreview {
  const rankMap: Record<
    PlayerRank,
    { name: string; difficulty: SuggestedBotPreview['difficulty']; rp: number; wins: number; losses: number }
  > = {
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

/**
 * Pure 2D semi-circular sharp-edged crescent arc badge (two sharp tips).
 * Used both while revolving around the Lobby Globe and when clashing left/right in VS Reveal.
 */
const CrescentProfileBadge: React.FC<{
  side: 'player' | 'opponent';
  name: string;
  rank: PlayerRank;
  rp: number;
  wins: number;
  losses: number;
  isBot?: boolean;
  difficulty?: string;
  disadvantaged?: boolean;
  compact?: boolean;
  showReflection?: boolean;
  className?: string;
}> = ({
  side,
  name,
  rank,
  rp,
  wins,
  losses,
  isBot = false,
  difficulty,
  disadvantaged = false,
  compact = false,
  showReflection = false,
  className = '',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const isPlayer = side === 'player';
  const rankTitle = getRankTierInfo(rank).title;
  const accent = isPlayer ? '#2DD4BF' : '#FB7185';
  const accentSoft = isPlayer ? '#67E8F9' : '#FBBF24';

  const badgeInner = (
    <div
      className={`relative flex items-center ${compact ? 'w-[172px] h-[52px]' : 'w-[196px] h-[64px]'} ${
        disadvantaged ? 'opacity-82 scale-[0.93]' : 'opacity-100'
      } transition-transform`}
    >
      {/* Sharp-edged crescent / semi-circular arc SVG backing with two pointed tips */}
      <svg
        viewBox="0 0 220 74"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={`cb-bg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isPlayer ? '#0A2530' : '#320B1B'} stopOpacity="0.96" />
            <stop offset="56%" stopColor={isPlayer ? '#0B1020' : '#180B18'} stopOpacity="0.96" />
            <stop offset="100%" stopColor="#05050A" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id={`cb-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
            <stop offset="55%" stopColor={accentSoft} stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.16" />
          </linearGradient>
        </defs>
        {isPlayer ? (
          <>
            {/* Semi-circular arc with sharp upper-right and lower-right crescent tips */}
            <path
              d="M2,37 Q16,4 128,4 L216,12 Q188,24 188,37 Q188,50 216,62 L128,70 Q16,70 2,37 Z"
              fill={`url(#cb-bg-${uid})`}
              stroke={`url(#cb-rim-${uid})`}
              strokeWidth="1.6"
            />
            <path
              d="M14,28 Q42,9 126,9 L194,14"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.34"
              strokeWidth="1.2"
            />
          </>
        ) : (
          <>
            {/* Mirrored crescent arc with sharp upper-left and lower-left tips */}
            <path
              d="M218,37 Q204,4 92,4 L4,12 Q32,24 32,37 Q32,50 4,62 L92,70 Q204,70 218,37 Z"
              fill={`url(#cb-bg-${uid})`}
              stroke={`url(#cb-rim-${uid})`}
              strokeWidth="1.6"
            />
            <path
              d="M206,28 Q178,9 94,9 L26,14"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.34"
              strokeWidth="1.2"
            />
          </>
        )}
      </svg>

      {/* Content */}
      <div
        className={`relative z-10 flex items-center gap-2 w-full ${
          isPlayer ? 'pl-2.5 pr-6' : 'pl-6 pr-2.5 flex-row-reverse text-right'
        }`}
      >
        <div
          className={`shrink-0 ${compact ? 'w-8 h-8' : 'w-10 h-10'} rounded-full flex items-center justify-center border`}
          style={{
            background: isPlayer
              ? 'radial-gradient(circle at 35% 30%, #164E63 0%, #070B16 78%)'
              : 'radial-gradient(circle at 35% 30%, #7F1D1D 0%, #12060F 78%)',
            borderColor: accent,
          }}
        >
          {isPlayer || !isBot ? (
            <RankCrestShield rank={rank} className={compact ? 'w-5 h-5' : 'w-6.5 h-6.5'} />
          ) : (
            <VexBossCrestSvg className={compact ? 'w-5 h-5' : 'w-6.5 h-6.5'} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className={`flex items-center gap-1 ${isPlayer ? '' : 'justify-end'}`}>
            <span className={`${compact ? 'text-[10.5px]' : 'text-[11.5px]'} font-black text-white truncate leading-none`}>
              {name}
            </span>
            {isBot && (
              <span className="shrink-0 rounded px-1 py-[1px] bg-[#451A03]/95 border border-[#FBBF24]/75 text-[6.5px] font-black text-[#FDE68A] uppercase">
                BOT
              </span>
            )}
          </div>
          <p className={`${compact ? 'text-[7.5px]' : 'text-[8px]'} font-bold text-[#CBD5E1] truncate mt-0.5 tabular-nums leading-tight`}>
            {compact
              ? `${rank}-Rank • ${rp} RP`
              : `${rankTitle} • ${rp} RP`}
          </p>
          <p className={`${compact ? 'text-[7px]' : 'text-[7.5px]'} font-extrabold truncate leading-tight tabular-nums`} style={{ color: accentSoft }}>
            {wins}W • {losses}L{isBot && difficulty ? ` • ${difficulty}` : ''}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      {badgeInner}
      {showReflection && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none opacity-22 -mt-1"
          style={{ transform: 'scaleY(-0.42)' }}
        >
          {badgeInner}
        </div>
      )}
    </div>
  );
};

/**
 * Pure 2D Sculpted Dark-Liquid Lobby Globe (zero blur, zero backdrop-filter).
 */
const LiquidLobbyGlobe: React.FC<{
  mode: ArenaMode;
  className?: string;
}> = ({ mode, className = 'w-[138px] h-[138px]' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const is2v2 = mode === '2v2';

  return (
    <svg viewBox="0 0 160 160" aria-hidden="true" className={`overflow-visible ${className}`}>
      <defs>
        <radialGradient id={`gl-body-${uid}`} cx="36%" cy="30%" r="70%">
          <stop offset="0%" stopColor={is2v2 ? '#34D399' : '#6D28D9'} stopOpacity="0.9" />
          <stop offset="28%" stopColor={is2v2 ? '#0F766E' : '#3B0764'} />
          <stop offset="68%" stopColor="#0E0B1F" />
          <stop offset="100%" stopColor="#040409" />
        </radialGradient>
        <linearGradient id={`gl-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
          <stop offset="42%" stopColor={is2v2 ? '#2DD4BF' : '#A78BFA'} stopOpacity="0.82" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`gl-band-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor={is2v2 ? '#67E8F9' : '#FDE68A'} stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`gl-clip-${uid}`}>
          <circle cx="80" cy="80" r="60" />
        </clipPath>
      </defs>

      {/* Grounded contact shadow ellipse */}
      <ellipse cx="80" cy="144" rx="48" ry="9" fill="rgba(2, 2, 8, 0.85)" />

      {/* Outer bronze-violet rune ring */}
      <circle
        cx="80"
        cy="80"
        r="68"
        fill="none"
        stroke={`url(#gl-rim-${uid})`}
        strokeWidth="1.6"
        strokeDasharray="16 6 3 6"
      />

      {/* Core liquid sphere */}
      <circle cx="80" cy="80" r="60" fill={`url(#gl-body-${uid})`} stroke={`url(#gl-rim-${uid})`} strokeWidth="2.2" />

      {/* Internal caustic liquid bands clipped to sphere */}
      <g clipPath={`url(#gl-clip-${uid})`}>
        <ellipse cx="80" cy="108" rx="74" ry="22" fill={`url(#gl-band-${uid})`} />
        <ellipse cx="76" cy="58" rx="64" ry="16" fill="#67E8F9" fillOpacity="0.16" transform="rotate(-12 76 58)" />
        {/* Crisp solid latitude arcs */}
        <path d="M22 80 Q80 104 138 80" fill="none" stroke="#FDE68A" strokeOpacity="0.32" strokeWidth="1.2" />
        <path d="M26 62 Q80 82 134 62" fill="none" stroke="#A78BFA" strokeOpacity="0.28" strokeWidth="1" />
        {/* Dark lower-right crescent terminator */}
        <path d="M126 36 A60 60 0 0 1 36 126 A56 56 0 0 0 126 36 Z" fill="#030208" fillOpacity="0.72" />
        {/* Specular wet glass crescent highlight */}
        <path
          d="M36 62 A50 50 0 0 1 86 27 Q62 38 42 66 Z"
          fill="#FFFFFF"
          fillOpacity="0.46"
        />
        <ellipse cx="56" cy="40" rx="10" ry="4.5" fill="#FFFFFF" fillOpacity="0.58" transform="rotate(-28 56 40)" />
        <circle cx="43" cy="52" r="2.2" fill="#FFFFFF" fillOpacity="0.75" />
      </g>

      {/* Inner core sigil diamond */}
      <polygon
        points="80,62 92,80 80,98 68,80"
        fill={is2v2 ? '#2DD4BF' : '#FDE68A'}
        fillOpacity="0.18"
        stroke={is2v2 ? '#99F6E4' : '#FEF08A'}
        strokeWidth="1.2"
      />
      <circle cx="80" cy="80" r="3.4" fill="#FFFFFF" fillOpacity="0.88" />
    </svg>
  );
};

/**
 * Pure 2D Sculpted VS Clash Emblem.
 */
const ClashVsEmblem: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <svg viewBox="0 0 72 72" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`vs-g-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF0" />
          <stop offset="40%" stopColor="#FBBF24" />
          <stop offset="82%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#450A0A" />
        </linearGradient>
      </defs>
      <polygon
        points="36,3 63,20 63,52 36,69 9,52 9,20"
        fill="#0B0514"
        stroke={`url(#vs-g-${uid})`}
        strokeWidth="2.6"
      />
      <polygon points="36,9 57,22 57,50 36,63 15,50 15,22" fill="#1C091F" stroke="#FDE68A" strokeOpacity="0.4" strokeWidth="1" />
      <polygon points="36,12 40,36 36,60 32,36" fill="#FDE047" fillOpacity="0.22" />
      <text
        x="36"
        y="43"
        textAnchor="middle"
        fill="#FFFBEB"
        fontSize="22"
        fontWeight="900"
        letterSpacing="1"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        VS
      </text>
    </svg>
  );
};

export const MatchmakingScreen: React.FC<MatchmakingScreenProps> = ({
  player,
  setPlayer,
  initialMode = '1v1',
  fromScenario,
  botFallbackTimeoutMs = AUTO_BOT_FALLBACK_DEFAULT_MS,
  countdownSeconds = CLASH_COUNTDOWN_DEFAULT,
  onOpenWindow,
  onClose,
}) => {
  const [draftMode, setDraftMode] = useState<ArenaMode>(initialMode);
  const [stage, setStage] = useState<MatchmakingStage>('searching');
  const [dotStep, setDotStep] = useState(1);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [autoBotNotice, setAutoBotNotice] = useState<string | null>(null);
  const [suggestedBot, setSuggestedBot] = useState<SuggestedBotPreview>(() =>
    buildLocalFallbackBot(player.rank, initialMode),
  );
  const [resolvedMatch, setResolvedMatch] = useState<ResolvedMatchPayload | null>(null);
  const [clashSecondsLeft, setClashSecondsLeft] = useState<number>(countdownSeconds);
  const [deckEditorOpen, setDeckEditorOpen] = useState<boolean>(false);
  const [deckEditedDuringCountdown, setDeckEditedDuringCountdown] = useState<boolean>(false);
  const [deckBusyId, setDeckBusyId] = useState<string | null>(null);
  const [pendingReplaceCard, setPendingReplaceCard] = useState<ShadowCard | null>(null);
  const [deckNotice, setDeckNotice] = useState<string | null>(null);
  const [shockwaveKey, setShockwaveKey] = useState<number>(0);

  const stageRef = useRef<MatchmakingStage>('searching');
  stageRef.current = stage;
  const searchWindowStartRef = useRef<number>(Date.now());
  const autoFallbackTriggeredRef = useRef<boolean>(false);
  const transitionTimersRef = useRef<number[]>([]);
  const manualEnterTimerRef = useRef<number | null>(null);
  const resolvedMatchRef = useRef<ResolvedMatchPayload | null>(null);
  resolvedMatchRef.current = resolvedMatch;
  const deckEditedRef = useRef<boolean>(false);
  deckEditedRef.current = deckEditedDuringCountdown;
  const suggestedBotRef = useRef<SuggestedBotPreview>(suggestedBot);
  suggestedBotRef.current = suggestedBot;

  const is2v2 = draftMode === '2v2';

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

  const advantage = useMemo(
    () =>
      computeClashAdvantage(
        { rank: player.rank, wins: player.wins, rp: player.rp },
        { rank: activeOpp.rank, wins: activeOpp.wins, rp: activeOpp.rp },
      ),
    [player.rank, player.wins, player.rp, activeOpp.rank, activeOpp.wins, activeOpp.rp],
  );

  const winPreview = calculateRpChange({
    won: true,
    playerRank: player.rank,
    opponentRank: activeOpp.rank,
    winStreak: player.streak,
    is2v2,
  }).rpDelta;
  const lossPreview = calculateRpChange({
    won: false,
    playerRank: player.rank,
    opponentRank: activeOpp.rank,
    winStreak: 0,
    is2v2,
  }).rpDelta;
  const base1v1WinRp = calculateRpChange({
    won: true,
    playerRank: player.rank,
    opponentRank: player.rank,
    winStreak: player.streak,
    is2v2: false,
  }).rpDelta;
  const base2v2WinRp = calculateRpChange({
    won: true,
    playerRank: player.rank,
    opponentRank: player.rank,
    winStreak: player.streak,
    is2v2: true,
  }).rpDelta;

  const normalizedDeckSlots = getNormalizedDeckSlots(player);
  const equippedIdsSet = new Set(normalizedDeckSlots.filter((id): id is string => Boolean(id)));
  const cardById = useMemo(() => new Map(player.deck.map((c) => [c.id, c])), [player.deck]);

  const clearTransitionTimers = () => {
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];
  };

  const launchColiseumWithMatch = (payload: ResolvedMatchPayload) => {
    // If the player edited their deck during the 30s countdown, omit stale prebuilt duel snapshot
    // so ArenaColiseum deploys with the exact latest equipped deckSlots!
    const useServerSnapshot =
      !deckEditedRef.current &&
      Boolean(payload.battleId && payload.seed && payload.nonce && payload.duel);

    onOpenWindow({
      type: 'coliseum',
      mode: draftMode,
      fromScenario,
      botId: payload.opponent.botId,
      opponent: payload.opponent,
      matchedBattle: useServerSnapshot
        ? {
            battleId: payload.battleId!,
            seed: payload.seed!,
            nonce: payload.nonce!,
            duel: payload.duel!,
          }
        : undefined,
    });
  };

  const triggerMatchFoundSequence = (payload: ResolvedMatchPayload) => {
    if (stageRef.current !== 'searching') return;
    clearTransitionTimers();
    setResolvedMatch(payload);
    resolvedMatchRef.current = payload;
    if (payload.notice) {
      setAutoBotNotice(payload.notice);
    } else if (payload.autoMatchedBot) {
      setAutoBotNotice(buildAutoFallbackNotice(payload.opponent.name));
    }
    setClashSecondsLeft(countdownSeconds);
    setDeckEditorOpen(false);
    setDeckEditedDuringCountdown(false);
    setShockwaveKey((k) => k + 1);
    setStage('ripple_burst');

    const revealTimer = window.setTimeout(() => {
      setStage('vs_reveal');
      setShockwaveKey((k) => k + 1);
    }, 360);
    transitionTimersRef.current.push(revealTimer);
  };

  const performAutoBotFallback = async () => {
    if (autoFallbackTriggeredRef.current || stageRef.current !== 'searching') return;
    autoFallbackTriggeredRef.current = true;
    const localBot = suggestedBotRef.current;
    const immediateNotice = buildAutoFallbackNotice(localBot.name);
    setAutoBotNotice(immediateNotice);

    try {
      const res = await acceptMatchmakingBotFallback({
        mode: draftMode,
        fromScenario,
        botId: localBot.id,
      });
      if (stageRef.current !== 'searching') return;
      if (res.matchStatus === 'MATCHED' && res.opponent) {
        triggerMatchFoundSequence({
          battleId: res.battleId,
          seed: res.seed,
          nonce: res.nonce,
          duel: res.duel,
          opponent: res.opponent,
          autoMatchedBot: true,
          notice: res.notice ?? buildAutoFallbackNotice(res.opponent.name),
        });
        return;
      }
    } catch {
      // Offline / preview fallback directly below
    }

    if (stageRef.current !== 'searching') return;
    triggerMatchFoundSequence({
      opponent: {
        type: 'BOT',
        botId: localBot.id,
        name: localBot.name,
        rank: localBot.rank,
        rp: localBot.rp,
        wins: localBot.wins,
        losses: localBot.losses,
        difficulty: localBot.difficulty,
      },
      autoMatchedBot: true,
      notice: immediateNotice,
    });
  };

  // Searching queue lifecycle (prefers real players for first 10s, then auto-matches equal-rank bot)
  useEffect(() => {
    let active = true;
    clearTransitionTimers();
    autoFallbackTriggeredRef.current = false;
    setStage('searching');
    setElapsedMs(0);
    setDotStep(1);
    setAutoBotNotice(null);
    setResolvedMatch(null);
    setDeckEditorOpen(false);
    setDeckEditedDuringCountdown(false);
    const localBot = buildLocalFallbackBot(player.rank, draftMode);
    setSuggestedBot(localBot);
    suggestedBotRef.current = localBot;
    const startedAt = Date.now();
    searchWindowStartRef.current = startedAt;

    const handleQueueResponse = (res: Awaited<ReturnType<typeof joinMatchmaking>>) => {
      if (!active || stageRef.current !== 'searching') return;
      if (res.suggestedBot) {
        setSuggestedBot(res.suggestedBot);
        suggestedBotRef.current = res.suggestedBot;
      }
      if (res.matchStatus === 'MATCHED' && res.opponent) {
        triggerMatchFoundSequence({
          battleId: res.battleId,
          seed: res.seed,
          nonce: res.nonce,
          duel: res.duel,
          opponent: res.opponent,
          autoMatchedBot: res.autoMatchedBot,
          notice: res.notice,
        });
      }
    };

    void joinMatchmaking({ mode: draftMode, fromScenario }).then(handleQueueResponse).catch(() => {});

    const tickInterval = window.setInterval(() => {
      if (!active || stageRef.current !== 'searching') return;
      const now = Date.now();
      const waited = now - startedAt;
      setElapsedMs(waited);
      setDotStep((prev) => (prev % 3) + 1);
      if (now - searchWindowStartRef.current >= botFallbackTimeoutMs && !autoFallbackTriggeredRef.current) {
        void performAutoBotFallback();
      }
    }, 350);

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

  // 30-second Clash Reveal countdown timer -> auto-enters Arena deploy phase at 0
  useEffect(() => {
    if (stage !== 'vs_reveal') return;
    const timer = window.setInterval(() => {
      setClashSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (stageRef.current === 'vs_reveal') {
            setDeckEditorOpen(false);
            setStage('entering');
            const payload = resolvedMatchRef.current ?? { opponent: activeOpp };
            manualEnterTimerRef.current = window.setTimeout(() => {
              launchColiseumWithMatch(payload);
            }, 300);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deckEditorOpen) {
          setDeckEditorOpen(false);
          setPendingReplaceCard(null);
          return;
        }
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
  }, [onClose, deckEditorOpen]);

  const handleCancelAll = () => {
    clearTransitionTimers();
    void cancelMatchmaking();
    onClose();
  };

  const handleEnterClashNow = () => {
    if (stage === 'entering') return;
    clearTransitionTimers();
    setDeckEditorOpen(false);
    setStage('entering');
    const payload = resolvedMatchRef.current ?? { opponent: activeOpp };
    manualEnterTimerRef.current = window.setTimeout(() => {
      launchColiseumWithMatch(payload);
    }, 280);
  };

  const handleQuickDeckToggle = async (card: ShadowCard, preferredSlotIdx?: number) => {
    if (!setPlayer || deckBusyId) return;
    const currentlyEquipped = equippedIdsSet.has(card.id);
    const equippedCount = equippedIdsSet.size;

    // Never wipe full deck: prompt slot choice when trying to equip a 6th card
    if (!currentlyEquipped && equippedCount >= 5 && preferredSlotIdx === undefined) {
      setPendingReplaceCard(card);
      setDeckNotice('Deck full (5/5) — replace which slot?');
      return;
    }

    setDeckBusyId(card.id);
    setPendingReplaceCard(null);
    setDeckNotice(null);
    try {
      const res = await updateServerDeckSlot({
        action: 'toggle',
        cardId: card.id,
        preferredSlotIdx,
        currentPlayer: player,
      });
      setPlayer(res.player);
      setDeckEditedDuringCountdown(true);
      setDeckNotice(res.message || (currentlyEquipped ? `Unequipped ${card.name}` : `Equipped ${card.name}`));
    } catch {
      const fallback = toggleDeckCardSlot(player, card.id, preferredSlotIdx);
      setPlayer(fallback.nextState);
      setDeckEditedDuringCountdown(true);
      setDeckNotice(fallback.message || (currentlyEquipped ? `Unequipped ${card.name}` : `Equipped ${card.name}`));
    } finally {
      setDeckBusyId(null);
    }
  };

  const matchPhaseAttr =
    stage === 'vs_reveal' || stage === 'entering' ? 'found' : 'searching';
  const ellipsis = dotStep === 1 ? '.' : dotStep === 2 ? '..' : '...';
  const fallbackRemainingSec = Math.max(0, Math.ceil((botFallbackTimeoutMs - elapsedMs) / 1000));

  // Countdown SVG arc math (circumference of r=26 circle = 163.36)
  const timerCircumference = 163.36;
  const timerFraction = Math.max(0, Math.min(1, clashSecondsLeft / Math.max(1, countdownSeconds)));
  const timerDashOffset = timerCircumference * (1 - timerFraction);
  const timerColor =
    clashSecondsLeft <= 5 ? '#F43F5E' : clashSecondsLeft <= 10 ? '#FBBF24' : '#2DD4BF';

  const seasonNumber = player.seasonNumber ?? 1;
  const seasonDay = player.seasonDay ?? 1;
  const seasonTotalDays = player.seasonTotalDays ?? 90;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Arena Matchmaking"
      data-testid="matchmaking-screen"
      data-match-phase={matchPhaseAttr}
      data-match-stage={stage}
      className="rpg-contain absolute inset-0 bottom-[58px] z-40 h-[calc(100dvh-58px)] flex flex-col justify-between overflow-hidden select-none px-3 pt-2.5 pb-2.5"
      style={{
        backgroundColor: '#07070B',
        backgroundImage:
          matchPhaseAttr === 'found'
            ? [
                'radial-gradient(circle at 50% 48%, transparent 36%, rgba(2, 2, 6, 0.9) 100%)',
                'radial-gradient(ellipse 68% 72% at 14% 46%, rgba(16, 185, 129, 0.28), rgba(45, 212, 191, 0.12) 48%, transparent 76%)',
                'radial-gradient(ellipse 68% 72% at 86% 46%, rgba(220, 38, 38, 0.3), rgba(245, 158, 11, 0.14) 48%, transparent 76%)',
                'linear-gradient(180deg, #07070B 0%, #0C0A18 52%, #070813 100%)',
              ].join(', ')
            : [
                'radial-gradient(circle at 50% 48%, transparent 42%, rgba(2, 2, 6, 0.88) 100%)',
                'radial-gradient(ellipse 68% 42% at 12% 10%, rgba(161, 88, 28, 0.28), transparent 68%)',
                'radial-gradient(ellipse 74% 48% at 50% 48%, rgba(88, 28, 135, 0.28), transparent 72%)',
                'radial-gradient(ellipse 84% 42% at 50% 96%, rgba(15, 23, 56, 0.78), transparent 76%)',
                'linear-gradient(180deg, #07070B 0%, #090714 52%, #0B0E24 100%)',
              ].join(', '),
      }}
    >
      {/* TOP BAR */}
      <div className="relative z-20 flex items-center justify-between gap-2">
        <div className="flex flex-col min-w-0">
          <span className="rpg-engraved-title text-[16px] font-black tracking-[0.14em] uppercase text-[#FEF3C7] leading-none">
            {matchPhaseAttr === 'found' ? 'CLASH REVEAL' : 'ASTRAL GATE'}
          </span>
          <span className="text-[9px] font-bold text-[#94A3B8] tracking-wide mt-0.5 tabular-nums truncate">
            {matchPhaseAttr === 'found'
              ? `${is2v2 ? '2v2 Twin Vessel' : '1v1 Arena'} • Season ${seasonNumber} • Day ${seasonDay}/${seasonTotalDays}`
              : `Searching ${formatSearchClock(elapsedMs)} • Season ${seasonNumber} • Day ${seasonDay}/${seasonTotalDays}`}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCancelAll}
          aria-label="Close Matchmaking"
          className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
        >
          <CloseRuneIcon className="w-6.5 h-6.5" />
        </button>
      </div>

      {/* EQUAL-RANK AUTO-BOT NOTIFICATION PLAQUE */}
      {autoBotNotice && (
        <div
          data-testid="auto-bot-notice"
          className="relative z-20 mt-1 rounded-xl px-2.5 py-1.5 text-[9.5px] font-extrabold text-[#FEF3C7] leading-snug text-center liq-glass-panel"
          style={{ borderTopColor: 'rgba(253, 224, 71, 0.5)' }}
        >
          {autoBotNotice}
        </div>
      )}

      {/* CENTER STAGE: SEARCHING / RIPPLE BURST */}
      {(stage === 'searching' || stage === 'ripple_burst') && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center min-h-0">
          {/* Interactive Globe + Ripples + Revolving Player Crescent Badge */}
          <div
            className={`relative w-[332px] h-[296px] flex items-center justify-center ${
              stage === 'ripple_burst' ? 'animate-lobby-dissolve' : ''
            }`}
          >
            {/* Ambient multi-layer elliptical water ripple echoes (3 animated elements) */}
            <SurfaceRippleEcho
              tone={is2v2 ? 'emerald' : 'obsidian'}
              className="pointer-events-none absolute w-[336px] h-[204px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            />

            {/* Orbiting rune stones/shards + revolving player arc badge (2 counter-balanced transforms -> badge stays upright!) */}
            <div
              aria-hidden="false"
              className="animate-lobby-orbit pointer-events-none absolute w-[250px] h-[250px]"
            >
              {/* Small solid orbiting rune shards */}
              <svg viewBox="0 0 250 250" className="w-full h-full overflow-visible">
                <polygon points="125,6 131,16 125,24 119,16" fill="#FDE68A" stroke="#451A03" strokeWidth="0.8" />
                <polygon points="242,125 232,130 226,125 232,120" fill="#67E8F9" stroke="#083344" strokeWidth="0.8" />
                <polygon points="125,244 120,234 125,228 130,234" fill="#C084FC" stroke="#2E1065" strokeWidth="0.8" />
                <polygon points="8,125 18,120 24,125 18,130" fill="#FB923C" stroke="#431407" strokeWidth="0.8" />
              </svg>

              {/* Player Profile mounted on orbit ring, counter-rotated so text stays level and readable */}
              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2">
                <div className="animate-lobby-orbit-counter">
                  <CrescentProfileBadge
                    side="player"
                    name={player.username}
                    rank={player.rank}
                    rp={player.rp}
                    wins={player.wins}
                    losses={player.losses}
                    compact
                    showReflection
                  />
                </div>
              </div>
            </div>

            {/* Central Dark-Liquid Pulsing Globe (1 animated element) */}
            <div className="animate-lobby-globe relative z-10">
              <LiquidLobbyGlobe mode={draftMode} className="w-[138px] h-[138px]" />
            </div>

            {/* Match-found violent shockwave burst erupting from the globe */}
            {stage === 'ripple_burst' && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                <ShockwaveBurst
                  variant="clash"
                  triggerKey={`globe-burst-${shockwaveKey}`}
                  className="w-[310px] h-[220px]"
                />
              </div>
            )}
          </div>

          {/* Status Readout */}
          <div className="mt-4 flex flex-col items-center text-center gap-1">
            <p className="text-[12.5px] font-black text-[#F8FAFC] tracking-wide">
              {stage === 'ripple_burst'
                ? 'Gate Synchronized — Opponent Locked!'
                : `Searching the Gate for an opponent${ellipsis}`}
            </p>
            <p className="text-[10px] font-bold text-[#94A3B8] tabular-nums">
              {stage === 'ripple_burst'
                ? 'Opening Clash Arena...'
                : fallbackRemainingSec > 0
                  ? `Real players preferred • Equal-rank Gate Bot fallback in ${fallbackRemainingSec}s`
                  : `Matching equal-rank Gate Bot (${suggestedBot.name})...`}
            </p>
          </div>
        </div>
      )}

      {/* CENTER STAGE: CLASH REVEAL (vs_reveal / entering) */}
      {(stage === 'vs_reveal' || stage === 'entering') && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-3 min-h-0">
          {/* Central glowing vertical clash seam */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-4 left-1/2 -translate-x-1/2 w-[2px]"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(45, 212, 191, 0.7) 26%, rgba(254, 240, 138, 0.95) 50%, rgba(244, 63, 94, 0.7) 74%, transparent 100%)',
            }}
          />

          {/* 30-Second Sculpted Liquid-Glass Circular Countdown Timer */}
          <div className="relative flex items-center justify-center">
            <div className="relative w-[68px] h-[68px] rounded-full liq-glass-panel flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4.5" />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke={timerColor}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={timerCircumference}
                  strokeDashoffset={timerDashOffset}
                  style={{ transition: 'stroke-dashoffset 0.95s linear, stroke 0.3s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span
                  data-testid="clash-countdown-value"
                  className="text-[19px] font-black tabular-nums"
                  style={{ color: timerColor }}
                >
                  {clashSecondsLeft}s
                </span>
                <span className="text-[6.5px] font-extrabold uppercase tracking-wider text-white/60 mt-0.5">
                  DEPLOY
                </span>
              </div>
            </div>
          </div>

          {/* 65/35 ADVANTAGE PRESSURE BAR */}
          <div className="w-full max-w-[348px] flex flex-col gap-1">
            <div className="flex items-center justify-between text-[8px] font-black uppercase tracking-wider px-0.5">
              <span className="text-[#67E8F9] tabular-nums">
                {player.username} {advantage.playerPct}%
              </span>
              <span
                data-testid="clash-advantage-badge"
                className={`rounded-full px-2 py-[1px] border text-[7px] font-black tracking-[0.12em] ${
                  advantage.side === 'player'
                    ? 'bg-[#042F2E] border-[#2DD4BF] text-[#99F6E4]'
                    : advantage.side === 'opponent'
                      ? 'bg-[#4C0519] border-[#FB7185] text-[#FECDD3]'
                      : 'bg-[#1E1B4B] border-[#A78BFA] text-[#E9D5FF]'
                }`}
              >
                {advantage.side === 'player'
                  ? `← ADVANTAGE (${advantage.reason})`
                  : advantage.side === 'opponent'
                    ? `ADVANTAGE → (${advantage.reason})`
                    : 'EVEN MATCHUP'}
              </span>
              <span className="text-[#FDA4AF] tabular-nums">
                {advantage.opponentPct}%
              </span>
            </div>

            <div className="w-full h-3 rounded-full overflow-hidden flex border border-white/25 bg-[#05050A]">
              <div
                data-testid="advantage-bar-player"
                className="h-full"
                style={{
                  width: `${advantage.playerPct}%`,
                  background: 'linear-gradient(90deg, #0D9488 0%, #2DD4BF 68%, #99F6E4 100%)',
                }}
              />
              <div
                data-testid="advantage-bar-opponent"
                className="h-full"
                style={{
                  width: `${advantage.opponentPct}%`,
                  background: 'linear-gradient(90deg, #FECDD3 0%, #FB7185 32%, #BE123C 100%)',
                }}
              />
            </div>
          </div>

          {/* Both Semi-Circular Arc Badges Pressing Toward Center + Slamming VS Emblem + Shockwave */}
          <div className="relative w-full max-w-[364px] flex flex-col items-center gap-1 py-1">
            {/* Impact Shockwave behind VS seam */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-0">
              <ShockwaveBurst
                variant="clash"
                triggerKey={`vs-seam-${shockwaveKey}`}
                className="w-[260px] h-[170px]"
              />
            </div>

            <div className="relative z-10 w-full flex items-center justify-start animate-clash-arc-left">
              <CrescentProfileBadge
                side="player"
                name={player.username}
                rank={player.rank}
                rp={player.rp}
                wins={player.wins}
                losses={player.losses}
                disadvantaged={advantage.side === 'opponent'}
              />
              {setPlayer && (
                <button
                  type="button"
                  data-testid="quick-edit-deck-btn"
                  onClick={() => setDeckEditorOpen(true)}
                  className="ml-2 rounded-full px-3 h-7.5 liq-glass-panel text-[9px] font-black uppercase tracking-[0.12em] text-[#FEF08A] cursor-pointer active:scale-95 whitespace-nowrap"
                  style={{ borderTopColor: 'rgba(253, 224, 71, 0.55)' }}
                >
                  EDIT DECK ({equippedIdsSet.size}/5)
                </button>
              )}
            </div>

            <div className="relative z-20 -my-2 animate-clash-vs-slam">
              <ClashVsEmblem className="w-15 h-15" />
            </div>

            <div className="relative z-10 w-full flex items-center justify-end animate-clash-arc-right">
              <CrescentProfileBadge
                side="opponent"
                name={activeOpp.name}
                rank={activeOpp.rank}
                rp={activeOpp.rp}
                wins={activeOpp.wins}
                losses={activeOpp.losses}
                isBot={activeOpp.type === 'BOT'}
                difficulty={activeOpp.difficulty}
                disadvantaged={advantage.side === 'player'}
              />
            </div>
          </div>

          {/* Match Stakes Info Capsule */}
          <div className="liq-glass-panel rounded-full px-3.5 py-1.5 text-[10px] font-extrabold text-[#F8FAFC] tabular-nums">
            {is2v2 ? '2v2 Twin Vessel' : '1v1 Arena'} •{' '}
            <span className="text-[#34D399]">Win +{winPreview} RP</span> •{' '}
            <span className="text-[#FCA5A5]">Loss {lossPreview} RP</span>
          </div>

          {deckEditedDuringCountdown && (
            <p className="text-[9px] font-bold text-[#67E8F9]">
              Deck updated — new loadout will deploy when Clash begins.
            </p>
          )}
        </div>
      )}

      {/* BOTTOM CONTROLS */}
      <div className="relative z-20 flex flex-col gap-2">
        {matchPhaseAttr === 'searching' ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="mode-1v1-btn"
                onClick={() => setDraftMode('1v1')}
                className={`rounded-2xl h-11 px-2 flex flex-col items-center justify-center border cursor-pointer active:scale-[0.98] transition-transform ${
                  draftMode === '1v1'
                    ? 'bg-gradient-to-b from-[#3B1D6A] to-[#1A0B36] border-[#FDE68A]/80 text-[#FEF3C7]'
                    : 'bg-[#0D0A1A]/90 border-white/15 text-[#94A3B8]'
                }`}
              >
                <span className="text-[10.5px] font-black tracking-wider uppercase leading-none">
                  1V1 ARENA
                </span>
                <span className="text-[8px] font-bold opacity-85 mt-0.5 tabular-nums leading-none">
                  Solo • Win +{base1v1WinRp} RP
                </span>
              </button>

              <button
                type="button"
                data-testid="mode-2v2-btn"
                onClick={() => setDraftMode('2v2')}
                className={`rounded-2xl h-11 px-2 flex flex-col items-center justify-center border cursor-pointer active:scale-[0.98] transition-transform ${
                  draftMode === '2v2'
                    ? 'bg-gradient-to-b from-[#134E4A] to-[#042F2E] border-[#2DD4BF]/80 text-[#CCFBF1]'
                    : 'bg-[#0D0A1A]/90 border-white/15 text-[#94A3B8]'
                }`}
              >
                <span className="text-[10.5px] font-black tracking-wider uppercase leading-none">
                  2V2 TWIN VESSEL
                </span>
                <span className="text-[8px] font-bold opacity-85 mt-0.5 tabular-nums leading-none">
                  Duo • Win +{base2v2WinRp} RP
                </span>
              </button>
            </div>

            <button
              type="button"
              data-testid="cancel-matchmaking-btn"
              onClick={handleCancelAll}
              className="h-10 rounded-full bg-gradient-to-b from-[#3F121D] to-[#1A060B] border border-[#FB7185]/60 text-[11px] font-black uppercase tracking-[0.18em] text-[#FECDD3] cursor-pointer active:scale-[0.98]"
              style={{
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), 0 3px 0 #070204',
              }}
            >
              CANCEL
            </button>
          </>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleCancelAll}
              className="h-10.5 rounded-2xl bg-[#1A0810] border border-[#FB7185]/50 text-[10px] font-black uppercase tracking-wider text-[#FECDD3] cursor-pointer active:scale-95"
            >
              Leave
            </button>
            <button
              type="button"
              data-testid="enter-clash-btn"
              onClick={handleEnterClashNow}
              className="col-span-2 h-10.5 df-bronze-cta rounded-2xl text-[11.5px] font-black uppercase tracking-[0.16em] cursor-pointer active:scale-[0.98]"
            >
              ENTER CLASH ({clashSecondsLeft}s)
            </button>
          </div>
        )}
      </div>

      {/* QUICK EDIT DECK OVERLAY (countdown keeps ticking in top pill) */}
      {deckEditorOpen && stage === 'vs_reveal' && setPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Edit Deck"
          data-testid="quick-deck-editor"
          className="absolute inset-0 z-50 bg-[#05040B]/94 flex flex-col justify-between p-3 gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rpg-engraved-title text-[14px] font-black uppercase tracking-[0.14em] text-[#FEF3C7]">
                Quick Edit Deck
              </span>
              <span
                className="rounded-full px-2 py-0.5 border text-[9px] font-black tabular-nums"
                style={{
                  borderColor: timerColor,
                  color: timerColor,
                  background: 'rgba(10, 8, 20, 0.9)',
                }}
              >
                {clashSecondsLeft}s
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeckEditorOpen(false);
                setPendingReplaceCard(null);
              }}
              className="rounded-full px-3 h-7.5 bg-[#1B1630] border border-white/25 text-[10px] font-black uppercase text-white cursor-pointer"
            >
              Done
            </button>
          </div>

          {deckNotice && (
            <div className="rounded-xl px-2.5 py-1 bg-[#1E1436] border border-[#FDE68A]/50 text-[9.5px] font-bold text-[#FEF3C7] text-center">
              {deckNotice}
            </div>
          )}

          {/* 5 Equipped Slots (always clickable to unequip or replace when Deck Full 5/5) */}
          <div className="grid grid-cols-5 gap-1.5">
            {normalizedDeckSlots.map((slotCardId, idx) => {
              const card = slotCardId ? cardById.get(slotCardId) : undefined;
              return (
                <button
                  key={`qslot-${idx}`}
                  type="button"
                  data-testid={`quick-slot-${idx}`}
                  onClick={() => {
                    if (pendingReplaceCard) {
                      void handleQuickDeckToggle(pendingReplaceCard, idx);
                    } else if (card) {
                      void handleQuickDeckToggle(card);
                    }
                  }}
                  className={`rounded-xl p-1 min-h-[76px] flex flex-col items-center justify-between border cursor-pointer active:scale-95 ${
                    pendingReplaceCard
                      ? 'bg-[#3B1806] border-[#FBBF24] text-[#FEF3C7]'
                      : card
                        ? 'liq-glass-panel border-[#2DD4BF]/55 text-white'
                        : 'bg-[#0B0916] border-dashed border-white/20 text-white/40'
                  }`}
                >
                  <span className="text-[7px] font-black uppercase">S{idx + 1}</span>
                  {card ? (
                    <>
                      <div className="w-8 h-8 rounded overflow-hidden border border-white/25">
                        <CardVectorIllustration
                          name={card.artSourceName ?? card.name}
                          special={card.special}
                          rarity={card.rarity}
                          artMotifKey={card.artMotifKey}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-[7px] font-bold truncate w-full text-center leading-tight">
                        {pendingReplaceCard ? 'REPLACE' : card.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-[7.5px] font-bold">Empty</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Swipeable Owned Cards Row */}
          <div className="flex-1 flex flex-col gap-1.5 min-h-0">
            <p className="text-[9px] font-bold text-[#94A3B8] uppercase tracking-wider">
              Owned Cards ({player.deck.length}) • Tap to Equip / Unequip
            </p>
            <div
              data-scrollable="true"
              className="flex flex-row gap-2 overflow-x-auto snap-x snap-mandatory pb-1 items-stretch flex-1 min-h-[150px]"
            >
              {player.deck.map((card) => {
                const isEquipped = equippedIdsSet.has(card.id);
                const busy = deckBusyId === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    data-testid={`quick-card-${card.id}`}
                    disabled={busy}
                    onClick={() => {
                      void handleQuickDeckToggle(card);
                    }}
                    className={`snap-center shrink-0 w-[112px] rounded-2xl p-1.5 flex flex-col justify-between text-left border cursor-pointer active:scale-95 disabled:opacity-60 ${
                      isEquipped
                        ? 'bg-[#072928] border-[#2DD4BF]'
                        : 'liq-glass-panel border-white/18'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[7px] font-black uppercase">
                      <span className={isEquipped ? 'text-[#5EEAD4]' : 'text-white/60'}>
                        {isEquipped ? 'EQUIPPED' : card.rarity.slice(0, 4)}
                      </span>
                      <span className="text-[#FDE68A] tabular-nums">{card.atk}/{card.def}</span>
                    </div>
                    <div className="w-full h-[76px] rounded-lg overflow-hidden border border-white/20 bg-[#05030B] my-1">
                      <CardVectorIllustration
                        name={card.artSourceName ?? card.name}
                        special={card.special}
                        rarity={card.rarity}
                        artMotifKey={card.artMotifKey}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-white truncate leading-tight">{card.name}</p>
                      <p className="text-[7.5px] font-bold text-[#94A3B8] tabular-nums leading-tight">
                        HP {card.hp} • {card.special}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setDeckEditorOpen(false);
              setPendingReplaceCard(null);
            }}
            className="h-10 df-bronze-cta rounded-2xl text-[11px] font-black uppercase tracking-[0.16em] cursor-pointer"
          >
            Save & Return to Clash ({clashSecondsLeft}s)
          </button>
        </div>
      )}

      {/* SMOOTH SOLID 2D LIQUID WIPE COLLAPSE INTO ARENA */}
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
