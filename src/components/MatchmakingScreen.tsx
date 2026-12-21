import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  calculateRpChange,
  computeClashAdvantage,
  getCardCurrentHp,
  getCardMaxHp,
  getNormalizedDeckSlots,
  getRankTierInfo,
  getTelegramPhotoUrl,
  sanitizeTelegramPhotoUrl,
  type ActiveWindow,
  type ArenaMode,
  type MatchmakingOpponentInfo,
  type PlayerRank,
  type PlayerState,
} from '../gameState';
import {
  acceptMatchmakingBotFallback,
  updateServerDeckSlot,
  type SuggestedBotPreview,
} from '../apiClient';
import {
  CloseRuneIcon,
  PlayerMascotPortraitSvg,
  RankCrestShield,
  VexBossCrestSvg,
} from '../icons';
import { wsClient } from '../wsClient';
import { CardVectorIllustration } from './CardIllustrations';
import { CircularPlayerHpRing } from './CircularPlayerHpRing';
import { LatencyPill } from './LatencyPill';
import { LiquidGlassOverlay, LiquidMeniscusTip, useEdgeSwipeBack } from './LiquidGlassSurface';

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
  clashRevealStartAt?: number;
  clashRevealDeadline?: number;
  countdownEndsAt?: number;
  battleStartAt?: number;
  serverNowMs?: number;
  isPvp?: boolean;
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
  return `No real opponents nearby — matched with equal-rank Gate Bot (${botName})`;
}

function buildLocalFallbackBot(playerRank: PlayerRank): SuggestedBotPreview {
  const rankMap: Record<
    PlayerRank,
    { name: string; difficulty: SuggestedBotPreview['difficulty']; rp: number; wins: number; losses: number }
  > = {
    E: { name: '@EmberInitiate', difficulty: 'EASY', rp: 110, wins: 6, losses: 7 },
    D: { name: '@AshSentry', difficulty: 'EASY', rp: 165, wins: 11, losses: 9 },
    C: { name: '@Runewarden', difficulty: 'MEDIUM', rp: 240, wins: 16, losses: 11 },
    B: { name: '@Vex', difficulty: 'MEDIUM', rp: 340, wins: 24, losses: 12 },
    A: { name: '@Nightblade', difficulty: 'HARD', rp: 470, wins: 33, losses: 14 },
    S: { name: '@SovereignEcho', difficulty: 'ELITE', rp: 680, wins: 45, losses: 13 },
    ASCENDED: { name: '@FirstShadow', difficulty: 'ELITE', rp: 920, wins: 64, losses: 12 },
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
 * Pure 2D carved dark temple floor rings (thick solid beveled arcs with cast shadow).
 */
const CarvedTempleFloorRings: React.FC<{ className?: string }> = React.memo(({ className = '' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <svg
      viewBox="0 0 380 280"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    >
      <defs>
        <linearGradient id={`tf-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3DDC97" stopOpacity="0.42" />
          <stop offset="50%" stopColor="#F5B94A" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#F26B7A" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id={`tf-bevel-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFD479" stopOpacity="0.32" />
          <stop offset="50%" stopColor="#6E5238" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#141117" stopOpacity="0.72" />
        </linearGradient>
        <radialGradient id={`tf-well-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5B94A" stopOpacity="0.18" />
          <stop offset="48%" stopColor="#F26B7A" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#141117" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="190" cy="144" rx="176" ry="118" fill={`url(#tf-well-${uid})`} />
      <ellipse cx="190" cy="149" rx="164" ry="100" stroke="#100C14" strokeOpacity="0.78" strokeWidth="10" />
      <ellipse cx="190" cy="144" rx="164" ry="100" stroke={`url(#tf-bevel-${uid})`} strokeWidth="8" />
      <path
        d="M 48 112 A 164 100 0 0 1 332 112"
        stroke={`url(#tf-rim-${uid})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <ellipse cx="190" cy="147" rx="124" ry="74" stroke="#100C14" strokeOpacity="0.68" strokeWidth="8" />
      <ellipse cx="190" cy="144" rx="124" ry="74" stroke="#B8A9C9" strokeOpacity="0.22" strokeWidth="6" />
      <ellipse cx="190" cy="146" rx="82" ry="48" stroke="#100C14" strokeOpacity="0.75" strokeWidth="7" />
      <ellipse cx="190" cy="144" rx="82" ry="48" stroke="#F5B94A" strokeOpacity="0.32" strokeWidth="4.5" />
    </svg>
  );
});

/**
 * Compact sculpted avatar frame with real HTTPS Telegram photo_url + fallback portrait.
 */
const AvatarFrame: React.FC<{
  side: 'player' | 'opponent';
  isBot?: boolean;
  photoUrl?: string | null;
  sizeClass?: string;
  accent?: string;
}> = ({ side, isBot = false, photoUrl, sizeClass = 'w-9 h-9', accent }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safePhoto = side === 'player' && !imgFailed ? photoUrl : null;
  const ringAccent = accent ?? (side === 'player' ? '#3DDC97' : isBot ? '#F5B94A' : '#F26B7A');

  return (
    <div
      className={`shrink-0 relative ${sizeClass} rounded-full overflow-hidden flex items-center justify-center`}
      style={{
        background:
          side === 'player'
            ? 'radial-gradient(circle at 32% 28%, #229265 0%, #1C2728 76%)'
            : isBot
              ? 'radial-gradient(circle at 32% 28%, #704917 0%, #261C14 76%)'
              : 'radial-gradient(circle at 32% 28%, #B83A4E 0%, #2A1924 76%)',
        border: `2px solid ${ringAccent}`,
        boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.45), 0 3px 0 #100C14',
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
      ) : isBot && side === 'opponent' ? (
        <VexBossCrestSvg className="w-[74%] h-[74%]" />
      ) : (
        <PlayerMascotPortraitSvg className="w-full h-full" />
      )}
    </div>
  );
};

/**
 * Simple Artistic Center Medallion for Matchmaking:
 * Crossed warm gold/coral swords over an ember medallion + segmented amber->gold progress ring.
 */
const SimpleMatchmakingEmblem: React.FC<{
  elapsedMs: number;
  totalMs: number;
  matched: boolean;
}> = React.memo(({ elapsedMs, totalMs, matched }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const progress = matched ? 1 : Math.max(0, Math.min(1, elapsedMs / Math.max(1, totalMs)));
  const deg = progress * 360;
  const rightDeg = Math.min(180, deg);
  const leftDeg = Math.max(0, deg - 180);

  return (
    <div className="relative w-[132px] h-[132px] flex items-center justify-center shrink-0">
      {/* Outer sculpted dark progress ring (segmented feel + amber->gold fill) */}
      <div
        className="relative w-[124px] h-[124px] rounded-full flex items-center justify-center"
        style={{
          background: 'radial-gradient(circle at 38% 30%, #31253D 0%, #1F1827 72%, #141117 100%)',
          border: '2px solid rgba(255, 212, 121, 0.36)',
          boxShadow: 'inset 0 2px 0 rgba(255,246,233,0.18), 0 8px 0 rgba(14,10,18,0.85)',
        }}
      >
        {/* Recessed track */}
        <div className="pointer-events-none absolute inset-[6px] rounded-full border-[6px] border-[#120E16]" />

        {/* Clockwise GPU transform progress fill: Right Half */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] overflow-hidden"
          style={{ clipPath: 'inset(0 0 0 50%)' }}
        >
          <div
            className="w-full h-full rounded-full border-[6px]"
            style={{
              borderColor: '#F5B94A #FFD479 transparent transparent',
              transform: `rotate(${rightDeg - 135}deg)`,
              transition: 'transform 0.4s linear',
            }}
          />
        </div>

        {/* Clockwise GPU transform progress fill: Left Half */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] overflow-hidden"
          style={{ clipPath: 'inset(0 50% 0 0)' }}
        >
          <div
            className="w-full h-full rounded-full border-[6px]"
            style={{
              borderColor: 'transparent transparent #F5B94A #FFD479',
              transform: `rotate(${leftDeg - 135}deg)`,
              transition: 'transform 0.4s linear',
            }}
          />
        </div>

        {/* Segmented ring notches + subtle tip glint */}
        <svg viewBox="0 0 124 124" aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => (
            <g key={angle} transform={`rotate(${angle} 62 62)`}>
              <rect x="61" y="5" width="2" height="8" rx="1" fill="#141117" fillOpacity="0.9" />
            </g>
          ))}
          <g transform={`rotate(${deg} 62 62)`}>
            <circle cx="62" cy="9" r="3.8" fill="#FFF6E9" stroke="#F5B94A" strokeWidth="1.5" />
          </g>
        </svg>

        {/* Breathing Inner Ember Medallion with Crossed Warm Gold/Coral Swords (Anim #1) */}
        <div
          className={`relative z-10 w-[86px] h-[86px] flex items-center justify-center ${
            matched ? '' : 'animate-gate-core-pulse'
          }`}
        >
          <svg viewBox="0 0 92 92" aria-hidden="true" className="w-full h-full overflow-visible">
            <defs>
              <radialGradient id={`mm-ember-${uid}`} cx="38%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#FFD479" stopOpacity="0.48" />
                <stop offset="52%" stopColor="#F26B7A" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#1B1522" stopOpacity="0.98" />
              </radialGradient>
              <linearGradient id={`mm-sw-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF6E9" />
                <stop offset="48%" stopColor="#FFD479" />
                <stop offset="100%" stopColor="#C87A19" />
              </linearGradient>
              <linearGradient id={`mm-sw-coral-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFF6E9" />
                <stop offset="48%" stopColor="#F26B7A" />
                <stop offset="100%" stopColor="#9E2A3B" />
              </linearGradient>
            </defs>

            <circle cx="46" cy="48" r="39" fill="#100C14" />
            <circle
              cx="46"
              cy="46"
              r="38"
              fill={`url(#mm-ember-${uid})`}
              stroke="#F5B94A"
              strokeWidth="2.4"
            />
            <path d="M22 30 A28 28 0 0 1 64 24" stroke="#FFF6E9" strokeOpacity="0.52" strokeWidth="1.6" strokeLinecap="round" fill="none" />

            {/* Left-to-right warm gold blade */}
            <polygon
              points="21,21 30,18 65,58 58,64"
              fill={`url(#mm-sw-gold-${uid})`}
              stroke="#141117"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <polygon points="56,66 70,52 74,56 60,70" fill="#F5B94A" stroke="#5A3A12" strokeWidth="1.1" />
            <polygon points="65,64 74,73 70,77 61,68" fill="#6E441A" stroke="#FFD479" strokeWidth="1" />

            {/* Right-to-left warm coral blade */}
            <polygon
              points="71,21 62,18 27,58 34,64"
              fill={`url(#mm-sw-coral-${uid})`}
              stroke="#141117"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <polygon points="36,66 22,52 18,56 32,70" fill="#FFD479" stroke="#5A3A12" strokeWidth="1.1" />
            <polygon points="27,64 18,73 22,77 31,68" fill="#6E2233" stroke="#FF8FA3" strokeWidth="1" />

            {/* Center crossing ember spark */}
            <polygon points="46,35 48.5,43.5 57,46 48.5,48.5 46,57 43.5,48.5 35,46 43.5,43.5" fill="#FFF6E9" />
            <circle cx="46" cy="46" r="3.4" fill="#FFD479" />
          </svg>
        </div>
      </div>
    </div>
  );
});

/**
 * Clean Rounded Glass Profile Panel for Clash Reveal (zero weird polygons, zero clipped text).
 */
const ClashRevealProfileCard: React.FC<{
  side: 'player' | 'opponent';
  name: string;
  rank: PlayerRank;
  rp: number;
  wins: number;
  losses: number;
  avatarUrl?: string | null;
  isBot?: boolean;
  difficulty?: string;
  advantaged?: boolean;
  actionButton?: React.ReactNode;
}> = ({
  side,
  name,
  rank,
  rp,
  wins,
  losses,
  avatarUrl,
  isBot = false,
  difficulty,
  advantaged = false,
  actionButton,
}) => {
  const isPlayer = side === 'player';
  const rankTitle = getRankTierInfo(rank).title;

  return (
    <div
      className="apple-card relative w-full rounded-[22px] px-3 py-2.5 flex items-center justify-between gap-2.5 overflow-hidden"
      style={{
        borderColor: isPlayer ? 'rgba(61, 220, 151, 0.42)' : isBot ? 'rgba(245, 185, 74, 0.48)' : 'rgba(242, 107, 122, 0.42)',
        background: isPlayer
          ? 'linear-gradient(155deg, rgba(32, 54, 48, 0.92) 0%, rgba(24, 19, 30, 0.96) 100%)'
          : 'linear-gradient(155deg, rgba(56, 30, 38, 0.92) 0%, rgba(24, 19, 30, 0.96) 100%)',
      }}
    >
      <LiquidGlassOverlay
        tone={isPlayer ? 'emerald' : isBot ? 'gold' : 'crimson'}
        compact
        roundedClass="rounded-[22px]"
      />

      <div className="relative z-10 flex items-center gap-2.5 min-w-0 flex-1">
        <div className="relative shrink-0">
          {advantaged && (
            <svg
              viewBox="0 0 24 16"
              aria-hidden="true"
              className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-3 z-20"
            >
              <polygon points="2,14 4,4 9,9 12,2 15,9 20,4 22,14" fill="#FFD479" stroke="#8B511D" strokeWidth="1.4" />
              <circle cx="12" cy="4" r="1.4" fill="#FFF6E9" />
            </svg>
          )}
          <CircularPlayerHpRing
            hp={12}
            maxHp={12}
            side={side}
            photoUrl={isPlayer ? avatarUrl : null}
            isBot={!isPlayer && isBot}
            rank={rank}
            sizePx={48}
            showLabelPill={false}
          />
        </div>

        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[13.5px] font-extrabold text-[#FFF6E9] truncate leading-tight">
              {name}
            </span>
            {isBot && (
              <span className="shrink-0 rounded-md px-1.5 py-[1px] bg-[#5A3A12] border border-[#F5B94A]/80 text-[8px] font-black text-[#FFD479] uppercase">
                BOT
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-[2px] bg-[#16121A]/90 border border-white/12 text-[9.5px] font-bold text-[#FFD479] whitespace-nowrap">
              <RankCrestShield rank={rank} className="w-3.5 h-3.5 shrink-0" />
              <span>{rankTitle}</span>
              <span className="text-white/40">•</span>
              <span className="text-[#2BE0C8] tabular-nums">{rp} RP</span>
            </span>
            <span
              className="text-[10px] font-extrabold tabular-nums whitespace-nowrap"
              style={{ color: isPlayer ? '#3DDC97' : '#FF8FA3' }}
            >
              {wins}W • {losses}L{isBot && difficulty ? ` · ${difficulty}` : ''}
            </span>
          </div>
        </div>
      </div>

      {actionButton && <div className="relative z-10 shrink-0">{actionButton}</div>}
    </div>
  );
};

/**
 * Center Clash Emblem: Bold drawn warm greatswords crossing over a gold-coral medallion.
 */
const ClashVsEmblem: React.FC<{ className?: string }> = ({ className = 'w-[84px] h-[68px]' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 108 88" aria-hidden="true" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`vs-med-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="28%" stopColor="#F5B94A" />
            <stop offset="68%" stopColor="#FFD479" />
            <stop offset="100%" stopColor="#F26B7A" />
          </linearGradient>
          <radialGradient id={`vs-core-${uid}`} cx="42%" cy="36%" r="64%">
            <stop offset="0%" stopColor="#3B2B4B" />
            <stop offset="56%" stopColor="#231C2A" />
            <stop offset="100%" stopColor="#141117" />
          </radialGradient>
          <linearGradient id={`sw-steel-l-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="42%" stopColor="#6BCBEF" />
            <stop offset="100%" stopColor="#229265" />
          </linearGradient>
          <linearGradient id={`sw-steel-r-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="42%" stopColor="#FFD479" />
            <stop offset="100%" stopColor="#F26B7A" />
          </linearGradient>
        </defs>

        <ellipse cx="54" cy="80" rx="34" ry="5.5" fill="#100C14" fillOpacity="0.88" />
        <circle cx="54" cy="46" r="28" fill="#100C14" transform="translate(1,3)" />
        <circle cx="54" cy="44" r="28" fill={`url(#vs-core-${uid})`} stroke={`url(#vs-med-${uid})`} strokeWidth="3.2" />
        <circle cx="54" cy="44" r="22" fill="none" stroke="#FFD479" strokeOpacity="0.42" strokeWidth="1.2" />

        <g className="animate-clash-sword-l" style={{ transformOrigin: '54px 44px' }}>
          <polygon
            points="10,10 20,6 28,20 33,18 39,28 44,26 66,56 60,62 28,32 26,36 19,27 14,30"
            fill={`url(#sw-steel-l-${uid})`}
            stroke="#141117"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="15,13 58,54 54,56 14,17" fill="#FFF6E9" fillOpacity="0.65" />
          <polygon points="56,64 74,46 79,51 61,69" fill="#F5B94A" stroke="#5A3A12" strokeWidth="1.4" />
          <polygon points="69,60 84,75 79,80 64,65" fill="#5A3A12" stroke="#FFD479" strokeWidth="1" />
          <circle cx="84" cy="79" r="3.8" fill="#3DDC97" stroke="#1A5C43" strokeWidth="1.2" />
        </g>

        <g className="animate-clash-sword-r" style={{ transformOrigin: '54px 44px' }}>
          <polygon
            points="98,10 88,6 80,20 75,18 69,28 64,26 42,56 48,62 80,32 82,36 89,27 94,30"
            fill={`url(#sw-steel-r-${uid})`}
            stroke="#141117"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="93,13 50,54 54,56 94,17" fill="#FFF6E9" fillOpacity="0.62" />
          <polygon points="52,64 34,46 29,51 47,69" fill="#F5B94A" stroke="#5A3A12" strokeWidth="1.4" />
          <polygon points="39,60 24,75 29,80 44,65" fill="#5A3A12" stroke="#FFD479" strokeWidth="1" />
          <circle cx="24" cy="79" r="3.8" fill="#F26B7A" stroke="#6E2233" strokeWidth="1.2" />
        </g>

        <polygon points="54,26 57,39 70,44 57,49 54,62 51,49 38,44 51,39" fill="#FFF6E9" fillOpacity="0.96" />
        <polygon points="54,34 56,42 64,44 56,46 54,54 52,46 44,44 52,42" fill="#F5B94A" />
        <circle cx="54" cy="44" r="4" fill="#FFF6E9" />
      </svg>
    </div>
  );
};

/**
 * Carved Bronze-Gold 30s Countdown Medallion with Amber -> Gold -> Coral liquid draining arc.
 */
const SculptedCountdownMedallion: React.FC<{
  secondsLeft: number;
  totalSeconds: number;
}> = ({ secondsLeft, totalSeconds }) => {
  const frac = Math.max(0, Math.min(1, secondsLeft / Math.max(1, totalSeconds)));
  const deg = frac * 360;
  const rightDeg = Math.min(180, deg);
  const leftDeg = Math.max(0, deg - 180);
  const color = secondsLeft <= 6 ? '#F26B7A' : secondsLeft <= 14 ? '#FFD479' : '#F5B94A';

  return (
    <div
      className="relative w-[72px] h-[72px] rounded-full flex items-center justify-center shrink-0"
      style={{
        background: 'radial-gradient(circle at 34% 28%, #3A2C44 0%, #231C2A 70%, #141117 100%)',
        border: '2px solid rgba(255, 212, 121, 0.56)',
        boxShadow: 'inset 0 2px 0 rgba(255,246,233,0.28), 0 5px 0 #100C14',
      }}
    >
      {/* Recessed track + rune ticks */}
      <div className="pointer-events-none absolute inset-[5px] rounded-full border-[5px] border-[#120E16]" />

      {/* Draining right half */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[5px] overflow-hidden"
        style={{ clipPath: 'inset(0 0 0 50%)' }}
      >
        <div
          className="w-full h-full rounded-full border-[5px]"
          style={{
            borderColor: `${color} ${color} transparent transparent`,
            transform: `rotate(${rightDeg - 135}deg)`,
            transition: 'transform 0.3s linear',
          }}
        />
      </div>

      {/* Draining left half */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[5px] overflow-hidden"
        style={{ clipPath: 'inset(0 50% 0 0)' }}
      >
        <div
          className="w-full h-full rounded-full border-[5px]"
          style={{
            borderColor: `transparent transparent ${color} ${color}`,
            transform: `rotate(${leftDeg - 135}deg)`,
            transition: 'transform 0.3s linear',
          }}
        />
      </div>

      {/* Rune tick notches */}
      <svg viewBox="0 0 72 72" aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <g key={a} transform={`rotate(${a} 36 36)`}>
            <rect x="35.2" y="3.5" width="1.6" height="5.5" rx="0.8" fill="#141117" />
          </g>
        ))}
        <path d="M18 18 A24 24 0 0 1 54 18" stroke="#FFF6E9" strokeOpacity="0.48" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      </svg>

      {/* Crisp tabular text */}
      <div className="relative z-10 flex flex-col items-center justify-center leading-none">
        <span
          data-testid="clash-countdown-value"
          className="text-[20px] font-black tabular-nums"
          style={{ color }}
        >
          {secondsLeft}s
        </span>
        <span className="text-[6.5px] font-black uppercase tracking-[0.14em] text-[#FFF6E9]/75 mt-0.5">
          DEPLOY
        </span>
      </div>
    </div>
  );
};

export const MatchmakingScreen: React.FC<MatchmakingScreenProps> = ({
  player,
  setPlayer,
  fromScenario,
  botFallbackTimeoutMs = AUTO_BOT_FALLBACK_DEFAULT_MS,
  countdownSeconds = CLASH_COUNTDOWN_DEFAULT,
  onOpenWindow,
  onClose,
}) => {
  const [stage, setStage] = useState<MatchmakingStage>('searching');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [autoBotNotice, setAutoBotNotice] = useState<string | null>(null);
  const [suggestedBot, setSuggestedBot] = useState<SuggestedBotPreview>(() =>
    buildLocalFallbackBot(player.rank),
  );
  const [resolvedMatch, setResolvedMatch] = useState<ResolvedMatchPayload | null>(null);
  const [clashSecondsLeft, setClashSecondsLeft] = useState<number>(countdownSeconds);
  const [deckEditorOpen, setDeckEditorOpen] = useState<boolean>(false);
  const [deckEditedDuringCountdown, setDeckEditedDuringCountdown] = useState<boolean>(false);
  const [deckBusyId, setDeckBusyId] = useState<string | null>(null);
  const [swapSourceSlotIdx, setSwapSourceSlotIdx] = useState<number | null>(null);
  const [deckNotice, setDeckNotice] = useState<string | null>(null);
  const [dotStep, setDotStep] = useState<number>(3);
  const [practiceDifficulty, setPracticeDifficulty] = useState<'PASSIVE' | 'EASY' | 'MEDIUM'>('PASSIVE');
  const [shockwaveKey, setShockwaveKey] = useState<number>(0);
  const [selfReady, setSelfReady] = useState<boolean>(false);
  const [oppReady, setOppReady] = useState<boolean>(false);
  const [oppDisconnectedInfo, setOppDisconnectedInfo] = useState<{
    paused: boolean;
    attempt: number;
    maxRetries: number;
    pausedRemainingMs: number | null;
    nextRetryAt?: number | null;
  } | null>(null);

  const stageRef = useRef<MatchmakingStage>('searching');
  stageRef.current = stage;
  const searchWindowStartRef = useRef<number>(Date.now());
  const autoFallbackTriggeredRef = useRef<boolean>(false);
  const transitionTimersRef = useRef<number[]>([]);
  const manualEnterTimerRef = useRef<number | null>(null);
  const revealSyncTimerRef = useRef<number | null>(null);
  const battleStartTimerRef = useRef<number | null>(null);
  const resolvedMatchRef = useRef<ResolvedMatchPayload | null>(null);
  resolvedMatchRef.current = resolvedMatch;
  const countdownEndsAtRef = useRef<number | null>(null);
  const serverClockOffsetRef = useRef<number>(0);
  const deckEditedRef = useRef<boolean>(false);
  deckEditedRef.current = deckEditedDuringCountdown;
  const suggestedBotRef = useRef<SuggestedBotPreview>(suggestedBot);
  suggestedBotRef.current = suggestedBot;

  const playerPhotoUrl = useMemo(
    () => sanitizeTelegramPhotoUrl(player.avatarUrl) ?? getTelegramPhotoUrl(),
    [player.avatarUrl],
  );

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
  }).rpDelta;
  const lossPreview = calculateRpChange({
    won: false,
    playerRank: player.rank,
    opponentRank: activeOpp.rank,
    winStreak: 0,
  }).rpDelta;

  const normalizedDeckSlots = getNormalizedDeckSlots(player);
  const equippedIdsSet = new Set(normalizedDeckSlots.filter((id): id is string => Boolean(id)));
  const cardById = useMemo(() => new Map(player.deck.map((c) => [c.id, c])), [player.deck]);

  const clearTransitionTimers = () => {
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];
    if (revealSyncTimerRef.current !== null) {
      window.clearTimeout(revealSyncTimerRef.current);
      revealSyncTimerRef.current = null;
    }
    if (battleStartTimerRef.current !== null) {
      window.clearTimeout(battleStartTimerRef.current);
      battleStartTimerRef.current = null;
    }
  };

  const launchColiseumWithMatch = (payload: ResolvedMatchPayload) => {
    const useServerSnapshot =
      !deckEditedRef.current &&
      Boolean(payload.battleId && payload.seed && payload.nonce && payload.duel);

    onOpenWindow({
      type: 'coliseum',
      mode: '1v1',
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

  const scheduleSyncedBattleEnter = (battleStartAt?: number, serverNowMs?: number) => {
    if (stageRef.current === 'entering') return;
    if (typeof serverNowMs === 'number' && Number.isFinite(serverNowMs)) {
      serverClockOffsetRef.current = serverNowMs - Date.now();
    }
    const targetMs =
      typeof battleStartAt === 'number' && Number.isFinite(battleStartAt)
        ? battleStartAt
        : Date.now() + serverClockOffsetRef.current + 250;
    const waitMs = Math.max(0, targetMs - (Date.now() + serverClockOffsetRef.current));
    if (battleStartTimerRef.current !== null) {
      window.clearTimeout(battleStartTimerRef.current);
    }
    setDeckEditorOpen(false);
    battleStartTimerRef.current = window.setTimeout(() => {
      battleStartTimerRef.current = null;
      if (stageRef.current === 'entering') return;
      clearTransitionTimers();
      setStage('entering');
      const payload = resolvedMatchRef.current ?? { opponent: activeOpp };
      manualEnterTimerRef.current = window.setTimeout(() => {
        launchColiseumWithMatch(payload);
      }, 280);
    }, waitMs);
  };

  const triggerMatchFoundSequence = (payload: ResolvedMatchPayload) => {
    if (stageRef.current !== 'searching') return;
    clearTransitionTimers();
    setResolvedMatch(payload);
    resolvedMatchRef.current = payload;
    setSelfReady(false);
    setOppReady(false);
    setOppDisconnectedInfo(null);
    if (payload.notice) {
      setAutoBotNotice(payload.notice);
    } else if (payload.autoMatchedBot) {
      setAutoBotNotice(buildAutoFallbackNotice(payload.opponent.name));
    }
    if (typeof payload.serverNowMs === 'number' && Number.isFinite(payload.serverNowMs)) {
      serverClockOffsetRef.current = payload.serverNowMs - Date.now();
    }
    const deadlineMs =
      typeof payload.clashRevealDeadline === 'number' && Number.isFinite(payload.clashRevealDeadline)
        ? payload.clashRevealDeadline
        : typeof payload.countdownEndsAt === 'number' && Number.isFinite(payload.countdownEndsAt)
          ? payload.countdownEndsAt
          : Date.now() + serverClockOffsetRef.current + countdownSeconds * 1000;
    countdownEndsAtRef.current = deadlineMs;
    const serverRemaining = Math.max(
      1,
      Math.ceil((deadlineMs - (Date.now() + serverClockOffsetRef.current)) / 1000),
    );
    if (payload.battleId) {
      wsClient.setActiveBattleId(payload.battleId);
      wsClient.send({ type: 'match_found_ack', battleId: payload.battleId });
    }
    setClashSecondsLeft(serverRemaining);
    setDeckEditorOpen(false);
    setDeckEditedDuringCountdown(false);
    setShockwaveKey((k) => k + 1);
    setStage('ripple_burst');

    // Both clients enter Clash Reveal together at the shared clashRevealStartAt server timestamp
    const revealAt =
      typeof payload.clashRevealStartAt === 'number' && Number.isFinite(payload.clashRevealStartAt)
        ? payload.clashRevealStartAt
        : Date.now() + serverClockOffsetRef.current + 600;
    const revealWait = Math.max(120, revealAt - (Date.now() + serverClockOffsetRef.current));

    revealSyncTimerRef.current = window.setTimeout(() => {
      revealSyncTimerRef.current = null;
      setStage('vs_reveal');
      setShockwaveKey((k) => k + 1);
    }, revealWait);
  };

  const performAutoBotFallback = async () => {
    if (autoFallbackTriggeredRef.current || stageRef.current !== 'searching') return;
    autoFallbackTriggeredRef.current = true;
    const localBot = suggestedBotRef.current;
    const immediateNotice = buildAutoFallbackNotice(localBot.name);
    setAutoBotNotice(immediateNotice);

    try {
      const res = await acceptMatchmakingBotFallback({
        mode: '1v1',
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
      // Offline / preview fallback below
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

  useEffect(() => {
    let active = true;
    clearTransitionTimers();
    autoFallbackTriggeredRef.current = false;
    setStage('searching');
    setElapsedMs(0);
    setAutoBotNotice(null);
    setResolvedMatch(null);
    setDeckEditorOpen(false);
    setDeckEditedDuringCountdown(false);
    const localBot = buildLocalFallbackBot(player.rank);
    setSuggestedBot(localBot);
    suggestedBotRef.current = localBot;
    const startedAt = Date.now();
    searchWindowStartRef.current = startedAt;

    const handleWsMatchEvent = (ev: Record<string, unknown>, isBot: boolean) => {
      if (!active || stageRef.current !== 'searching') return;
      const opp = ev.opponent as MatchmakingOpponentInfo | undefined;
      if (!opp) return;
      autoFallbackTriggeredRef.current = true;
      triggerMatchFoundSequence({
        battleId: typeof ev.battleId === 'string' ? ev.battleId : undefined,
        seed: typeof ev.seed === 'string' ? ev.seed : undefined,
        nonce: typeof ev.nonce === 'string' ? ev.nonce : undefined,
        duel: ev.duel,
        opponent: opp,
        autoMatchedBot: isBot || Boolean(ev.autoMatchedBot),
        notice: typeof ev.notice === 'string' ? ev.notice : undefined,
        clashRevealStartAt: typeof ev.clashRevealStartAt === 'number' ? ev.clashRevealStartAt : undefined,
        clashRevealDeadline: typeof ev.clashRevealDeadline === 'number' ? ev.clashRevealDeadline : undefined,
        countdownEndsAt: typeof ev.countdownEndsAt === 'number' ? ev.countdownEndsAt : undefined,
        serverNowMs: typeof ev.serverNowMs === 'number' ? ev.serverNowMs : undefined,
        isPvp: !isBot,
      });
    };

    const unsubQueue = wsClient.on('queue_joined', (ev) => {
      if (!active || stageRef.current !== 'searching') return;
      const bot = ev.suggestedBot as SuggestedBotPreview | undefined;
      if (bot) {
        setSuggestedBot(bot);
        suggestedBotRef.current = bot;
      }
    });
    const unsubQueueStatus = wsClient.on('queue_status', (ev) => {
      if (!active) return;
      if (ev.status === 'IDLE' && stageRef.current === 'searching') {
        setStage('searching');
      }
    });
    const unsubRevealStart = wsClient.on('clash_reveal_start', (ev) => {
      if (!active) return;
      if (typeof ev.serverNowMs === 'number' && Number.isFinite(ev.serverNowMs)) {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      const dl = typeof ev.clashRevealDeadline === 'number' ? ev.clashRevealDeadline : ev.countdownEndsAt;
      if (typeof dl === 'number' && Number.isFinite(dl)) {
        countdownEndsAtRef.current = dl;
        const remaining = Math.max(1, Math.ceil((dl - (Date.now() + serverClockOffsetRef.current)) / 1000));
        setClashSecondsLeft(remaining);
      }
    });
    const unsubBattleStart = wsClient.on('battle_start', (ev) => {
      if (!active) return;
      const bid = resolvedMatchRef.current?.battleId;
      if (bid && typeof ev.battleId === 'string' && ev.battleId !== bid) return;
      scheduleSyncedBattleEnter(
        typeof ev.battleStartAt === 'number' ? ev.battleStartAt : undefined,
        typeof ev.serverNowMs === 'number' ? ev.serverNowMs : undefined,
      );
    });
    const unsubStateUpdate = wsClient.on('state_update', (ev) => {
      if (!active) return;
      const bid = resolvedMatchRef.current?.battleId;
      if (bid && typeof ev.battleId === 'string' && ev.battleId !== bid) return;
      if (typeof ev.selfReady === 'boolean') setSelfReady(ev.selfReady);
      if (typeof ev.opponentReady === 'boolean') setOppReady(ev.opponentReady);
      if (typeof ev.clashRevealDeadline === 'number' && Number.isFinite(ev.clashRevealDeadline)) {
        countdownEndsAtRef.current = ev.clashRevealDeadline;
      }
      if (typeof ev.opponentDisconnected === 'boolean') {
        if (ev.opponentDisconnected) {
          setOppDisconnectedInfo({
            paused: Boolean(ev.paused),
            attempt: typeof ev.reconnectAttempt === 'number' ? ev.reconnectAttempt : 1,
            maxRetries: typeof ev.maxRetries === 'number' ? ev.maxRetries : 5,
            pausedRemainingMs: typeof ev.pausedRemainingMs === 'number' ? ev.pausedRemainingMs : null,
            nextRetryAt: typeof ev.nextRetryAt === 'number' ? ev.nextRetryAt : null,
          });
        } else {
          setOppDisconnectedInfo(null);
        }
      }
    });
    const unsubOppDisc = wsClient.on('opponent_disconnected', (ev) => {
      if (!active) return;
      if (typeof ev.serverNowMs === 'number') {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      const rem = typeof ev.pausedRemainingMs === 'number' ? ev.pausedRemainingMs : null;
      if (rem !== null) {
        setClashSecondsLeft(Math.max(1, Math.ceil(rem / 1000)));
      }
      const nextRetryAt =
        typeof ev.nextRetryAt === 'number'
          ? ev.nextRetryAt
          : typeof ev.nextRetryInMs === 'number'
            ? Date.now() + serverClockOffsetRef.current + ev.nextRetryInMs
            : null;
      setOppDisconnectedInfo({
        paused: Boolean(ev.paused ?? true),
        attempt: typeof ev.reconnectAttempt === 'number' ? ev.reconnectAttempt : 1,
        maxRetries: typeof ev.maxRetries === 'number' ? ev.maxRetries : 5,
        pausedRemainingMs: rem,
        nextRetryAt,
      });
    });
    const unsubOppRec = wsClient.on('opponent_reconnected', (ev) => {
      if (!active) return;
      setOppDisconnectedInfo(null);
      if (typeof ev.serverNowMs === 'number' && Number.isFinite(ev.serverNowMs)) {
        serverClockOffsetRef.current = ev.serverNowMs - Date.now();
      }
      const resumed = typeof ev.resumedDeadline === 'number' ? ev.resumedDeadline : ev.countdownEndsAt;
      if (typeof resumed === 'number' && Number.isFinite(resumed)) {
        countdownEndsAtRef.current = resumed;
      }
    });
    const unsubBattleEnd = wsClient.on('battle_end', (ev) => {
      if (!active) return;
      const bid = resolvedMatchRef.current?.battleId;
      if (bid && typeof ev.battleId === 'string' && ev.battleId !== bid) return;
      if (ev.reason === 'OPPONENT_DISCONNECTED') {
        scheduleSyncedBattleEnter(Date.now() + serverClockOffsetRef.current, typeof ev.serverNowMs === 'number' ? ev.serverNowMs : undefined);
      }
    });
    const unsubMatch = wsClient.on('match_found', (ev) => handleWsMatchEvent(ev, false));
    const unsubBot = wsClient.on('bot_fallback', (ev) => handleWsMatchEvent(ev, true));

    // Reuse persistent global WebSocket connection (zero polling intervals)
    wsClient.setActiveBattleId(null);
    wsClient.ensureConnected();
    wsClient.send({ type: 'join_queue', mode: '1v1', fromScenario });

    // Local safety fallback ONLY if WS server is unreachable past timeout
    const fallbackTimer = window.setTimeout(() => {
      if (!active || stageRef.current !== 'searching') return;
      if (!autoFallbackTriggeredRef.current) {
        if (wsClient.getStatusSnapshot().authenticated) {
          wsClient.send({ type: 'bot_fallback', fromScenario, botId: suggestedBotRef.current.id });
        } else {
          void performAutoBotFallback();
        }
      }
    }, botFallbackTimeoutMs + 600);

    const tickInterval = window.setInterval(() => {
      if (!active || stageRef.current !== 'searching') return;
      const now = Date.now();
      setElapsedMs(now - startedAt);
      setDotStep((d) => (d >= 3 ? 1 : d + 1));
    }, 1000);

    return () => {
      active = false;
      unsubQueue();
      unsubQueueStatus();
      unsubRevealStart();
      unsubBattleStart();
      unsubStateUpdate();
      unsubOppDisc();
      unsubOppRec();
      unsubBattleEnd();
      unsubMatch();
      unsubBot();
      window.clearTimeout(fallbackTimer);
      window.clearInterval(tickInterval);
      clearTransitionTimers();
      if (stageRef.current === 'searching') {
        wsClient.send({ type: 'cancel_queue' });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromScenario, botFallbackTimeoutMs]);

  // Render local Clash Reveal countdown strictly from server countdownEndsAt timestamp (pauses when opponent disconnected)
  useEffect(() => {
    if (stage !== 'vs_reveal') return;
    const updateFromServerTimestamp = () => {
      if (oppDisconnectedInfo?.paused) return;
      const endsAt = countdownEndsAtRef.current;
      if (!endsAt) return;
      const remaining = Math.max(0, Math.ceil((endsAt - (Date.now() + serverClockOffsetRef.current)) / 1000));
      setClashSecondsLeft(remaining);
      if (remaining <= 0 && stageRef.current === 'vs_reveal') {
        scheduleSyncedBattleEnter(endsAt);
      }
    };
    updateFromServerTimestamp();
    const timer = window.setInterval(updateFromServerTimestamp, 250);
    return () => {
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, oppDisconnectedInfo?.paused]);

  // Serverless WS reconnect retry driver during Clash Reveal
  useEffect(() => {
    if (stage !== 'vs_reveal' || !oppDisconnectedInfo) return;
    const bid = resolvedMatchRef.current?.battleId;
    if (!bid || resolvedMatchRef.current?.autoMatchedBot) return;
    const targetRetryAt = oppDisconnectedInfo.nextRetryAt;
    const fallbackDelays = [5_000, 8_000, 12_000, 15_000, 20_000];
    const attemptIdx = Math.max(0, Math.min(fallbackDelays.length - 1, (oppDisconnectedInfo.attempt ?? 1) - 1));
    const waitMs =
      typeof targetRetryAt === 'number'
        ? Math.max(300, targetRetryAt - (Date.now() + serverClockOffsetRef.current) + 250)
        : fallbackDelays[attemptIdx]! + 250;
    const timer = window.setTimeout(() => {
      wsClient.send({ type: 'reconnect_check', battleId: bid });
    }, waitMs);
    return () => window.clearTimeout(timer);
  }, [stage, oppDisconnectedInfo?.attempt, oppDisconnectedInfo?.nextRetryAt]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deckEditorOpen) {
          setDeckEditorOpen(false);
          setSwapSourceSlotIdx(null);
          return;
        }
        // Once matched, cannot cancel/leave via Escape!
        if (stageRef.current !== 'searching') return;
        wsClient.send({ type: 'cancel_queue' });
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
    // Reject cancel once matched
    if (stageRef.current !== 'searching') return;
    clearTransitionTimers();
    wsClient.send({ type: 'cancel_queue' });
    wsClient.setActiveBattleId(null);
    onClose();
  };

  const handleEnterPracticeRoom = () => {
    if (stageRef.current !== 'searching') return;
    clearTransitionTimers();
    wsClient.send({ type: 'cancel_queue' });
    wsClient.setActiveBattleId(null);
    onOpenWindow({
      type: 'coliseum',
      mode: '1v1',
      fromScenario,
      isPractice: true,
      practiceDifficulty,
    });
  };

  const handleReadyPress = () => {
    if (stage === 'entering' || selfReady) return;
    const bid = resolvedMatchRef.current?.battleId;
    if (bid && wsClient.getStatusSnapshot().authenticated) {
      setSelfReady(true);
      wsClient.send({ type: 'ready', battleId: bid });
      return;
    }
    // Offline local preview fallback
    scheduleSyncedBattleEnter(Date.now());
  };

  const openQuickDeckEditor = () => {
    setSwapSourceSlotIdx(null);
    setDeckNotice('Tap two equipped slots (S1–S5) to swap positions.');
    setDeckEditorOpen(true);
  };

  const handleQuickEquippedSwap = async (slotIdx: number) => {
    if (!setPlayer || deckBusyId) return;
    if (swapSourceSlotIdx === null) {
      setSwapSourceSlotIdx(slotIdx);
      const card = normalizedDeckSlots[slotIdx] ? cardById.get(normalizedDeckSlots[slotIdx]!) : null;
      setDeckNotice(card ? `Selected S${slotIdx + 1} (${card.name}) — tap another slot to swap.` : `Selected empty S${slotIdx + 1} — tap a slot to move into S${slotIdx + 1}.`);
      return;
    }
    if (swapSourceSlotIdx === slotIdx) {
      setSwapSourceSlotIdx(null);
      setDeckNotice('Swap cancelled.');
      return;
    }
    const nextSlots = [...normalizedDeckSlots];
    const tmp = nextSlots[swapSourceSlotIdx] ?? null;
    nextSlots[swapSourceSlotIdx] = nextSlots[slotIdx] ?? null;
    nextSlots[slotIdx] = tmp;

    setDeckBusyId('swap');
    setSwapSourceSlotIdx(null);
    // Persist rearranged instance IDs strictly locally + server sync without ever unequipping
    setPlayer((prev) => ({
      ...prev,
      deckSlots: nextSlots,
    }));
    setDeckEditedDuringCountdown(true);
    try {
      const movedId = nextSlots[slotIdx];
      if (movedId) {
        await updateServerDeckSlot({
          action: 'toggle',
          cardId: movedId,
          preferredSlotIdx: slotIdx,
          currentPlayer: { ...player, deckSlots: nextSlots },
        }).catch(() => null);
      }
      setDeckNotice('Swapped equipped slot order! Hidden from opponent until Clash begins.');
    } finally {
      setDeckBusyId(null);
    }
  };

  const matchPhaseAttr =
    stage === 'vs_reveal' || stage === 'entering' ? 'found' : 'searching';
  const fallbackRemainingSec = Math.max(0, Math.ceil((botFallbackTimeoutMs - elapsedMs) / 1000));
  const timerColor =
    clashSecondsLeft <= 6 ? '#F26B7A' : clashSecondsLeft <= 14 ? '#FFD479' : '#F5B94A';

  const seasonNumber = player.seasonNumber ?? 1;
  const seasonDay = player.seasonDay ?? 1;
  const seasonTotalDays = player.seasonTotalDays ?? 90;
  const playerRankTitle = getRankTierInfo(player.rank).title;
  const swipeHandlers = useEdgeSwipeBack(handleCancelAll, stage === 'searching' && !deckEditorOpen);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Arena Matchmaking"
      data-testid="matchmaking-screen"
      data-match-phase={matchPhaseAttr}
      data-match-stage={stage}
      {...swipeHandlers}
      className="rpg-contain absolute inset-0 bottom-[58px] z-40 h-[calc(100dvh-58px)] flex flex-col justify-between overflow-hidden select-none px-3.5 pt-2.5 pb-2.5"
      style={{
        backgroundColor: '#16111B',
        backgroundImage:
          matchPhaseAttr === 'found'
            ? [
                'radial-gradient(ellipse 75% 42% at 15% 46%, rgba(61, 220, 151, 0.16), transparent 68%)',
                'radial-gradient(ellipse 75% 42% at 85% 58%, rgba(242, 107, 122, 0.16), transparent 68%)',
                'radial-gradient(ellipse 68% 40% at 50% 48%, rgba(245, 185, 74, 0.16), transparent 72%)',
                'linear-gradient(180deg, #211828 0%, #16111B 64%, #120E16 100%)',
              ].join(', ')
            : [
                'radial-gradient(ellipse 84% 40% at 50% 10%, rgba(245, 185, 74, 0.16), transparent 68%)',
                'radial-gradient(ellipse 70% 48% at 50% 52%, rgba(242, 107, 122, 0.1), transparent 72%)',
                'linear-gradient(180deg, #22192A 0%, #18121E 62%, #130F17 100%)',
              ].join(', '),
      }}
    >
      {/* TOP HEADER PLATE */}
      <div className="apple-card relative z-20 flex items-center justify-between gap-2 rounded-[26px] px-4 py-2 shrink-0 overflow-hidden">
        <LiquidGlassOverlay tone={matchPhaseAttr === 'found' ? 'gold' : 'warm'} compact roundedClass="rounded-[26px]" />
        <div className="relative z-10 flex flex-col min-w-0">
          <span className="text-[16px] font-extrabold tracking-tight text-[#FFF6E9] leading-none">
            {matchPhaseAttr === 'found' ? 'CLASH REVEAL' : 'Matchmaking'}
          </span>
          <span className="text-[10.5px] font-semibold text-white/65 mt-1 tabular-nums truncate">
            {matchPhaseAttr === 'found'
              ? `1v1 Arena • S${seasonNumber} · Day ${seasonDay}/${seasonTotalDays}`
              : `1v1 Arena • S${seasonNumber} · Day ${seasonDay}/${seasonTotalDays} · ${formatSearchClock(elapsedMs)}`}
          </span>
        </div>

        <div className="relative z-10 flex items-center gap-2 shrink-0">
          <LatencyPill />
          {stage === 'searching' && (
            <button
              type="button"
              onClick={handleCancelAll}
              aria-label="Close Matchmaking"
              className="apple-btn-press df-mini-well relative w-11 h-11 min-w-[44px] min-h-[44px] -my-1 -mr-1.5 rounded-full border border-[#F5B94A]/55 flex items-center justify-center cursor-pointer btn-close-rune shrink-0"
            >
              <CloseRuneIcon className="relative z-10 w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* OPPONENT RECONNECTING PAUSE BANNER */}
      {oppDisconnectedInfo && (
        <div
          data-testid="clash-opp-reconnecting"
          className="apple-card relative z-20 mt-1.5 rounded-full px-3 py-1.5 flex items-center justify-center gap-2 text-[10px] font-extrabold text-[#FFE9B8] shrink-0 overflow-hidden"
          style={{
            borderColor: 'rgba(245, 185, 74, 0.72)',
            background: 'linear-gradient(180deg, rgba(64, 42, 18, 0.94) 0%, rgba(30, 21, 16, 0.96) 100%)',
          }}
        >
          <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-full" />
          <span className="relative z-10">
            Opponent reconnecting… ({oppDisconnectedInfo.attempt}/{oppDisconnectedInfo.maxRetries}) • Timer Paused
          </span>
        </div>
      )}

      {/* BOT FALLBACK NOTIFICATION BANNER */}
      {(autoBotNotice || (matchPhaseAttr === 'found' && activeOpp.type === 'BOT')) && (
        <div
          data-testid="auto-bot-notice"
          className="apple-card relative z-20 mt-1.5 rounded-full px-3 py-1.5 flex items-center justify-center gap-2 text-[10px] font-extrabold text-[#FFF6E9] leading-snug text-center shrink-0 overflow-hidden"
          style={{
            borderColor: 'rgba(245, 185, 74, 0.72)',
            background: 'linear-gradient(180deg, rgba(64, 42, 18, 0.92) 0%, rgba(30, 21, 16, 0.95) 100%)',
          }}
        >
          <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-full" />
          <VexBossCrestSvg className="relative z-10 w-4 h-4 shrink-0" />
          <span className="relative z-10 truncate">{autoBotNotice ?? buildAutoFallbackNotice(activeOpp.name)}</span>
        </div>
      )}

      {/* SIMPLE ARTISTIC MATCHMAKING (<= 4 ANIMATED ELEMENTS) */}
      {(stage === 'searching' || stage === 'ripple_burst') && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-4 min-h-0 py-2">
          {/* Player Mini Pill (or Slide-in VS Line on Match Found) */}
          {stage === 'searching' ? (
            <div className="apple-card relative overflow-hidden rounded-full pl-1.5 pr-3.5 py-1.5 flex items-center gap-2 max-w-[330px]">
              <LiquidGlassOverlay tone="emerald" compact showCaustic={false} roundedClass="rounded-full" />
              <AvatarFrame side="player" photoUrl={playerPhotoUrl} sizeClass="w-8 h-8 relative z-10" />
              <span className="relative z-10 text-[12.5px] font-extrabold text-[#FFF6E9] truncate max-w-[120px]">
                {player.username}
              </span>
              <span className="relative z-10 inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-[#141117]/90 border border-white/12 text-[10px] font-bold text-[#FFD479] shrink-0">
                <RankCrestShield rank={player.rank} className="w-3.5 h-3.5" />
                <span>{playerRankTitle}</span>
              </span>
              <span className="relative z-10 text-[10.5px] font-extrabold text-[#2BE0C8] tabular-nums shrink-0">
                {player.rp} RP
              </span>
            </div>
          ) : (
            <div className="w-full max-w-[348px] flex items-center justify-between gap-2 px-1">
              <div className="apple-card relative overflow-hidden animate-clash-arc-left rounded-full pl-1.5 pr-2.5 py-1 flex items-center gap-1.5 min-w-0 flex-1 border border-[#3DDC97]/55">
                <LiquidGlassOverlay tone="emerald" compact showCaustic={false} roundedClass="rounded-full" />
                <AvatarFrame side="player" photoUrl={playerPhotoUrl} sizeClass="w-7 h-7 relative z-10" />
                <span className="relative z-10 text-[11px] font-extrabold text-[#FFF6E9] truncate">
                  {player.username}
                </span>
              </div>
              <span className="text-[11px] font-black text-[#FFD479] uppercase tracking-widest shrink-0">
                VS
              </span>
              <div className="apple-card relative overflow-hidden animate-clash-arc-right rounded-full pl-2.5 pr-1.5 py-1 flex items-center justify-end gap-1.5 min-w-0 flex-1 border border-[#F26B7A]/55">
                <LiquidGlassOverlay tone="crimson" compact showCaustic={false} roundedClass="rounded-full" />
                <span className="relative z-10 text-[11px] font-extrabold text-[#FFF6E9] truncate">
                  {activeOpp.name}
                </span>
                <AvatarFrame side="opponent" isBot={activeOpp.type === 'BOT'} sizeClass="w-7 h-7 relative z-10" />
              </div>
            </div>
          )}

          {/* Center Emblem + Crisp Thin Liquid Ripple on Match Found */}
          <div className="relative flex items-center justify-center">
            {stage === 'ripple_burst' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20">
                <div
                  key={`opp-erupt-${shockwaveKey}`}
                  className="w-[180px] h-[180px] rounded-full border-2 animate-ping"
                  style={{
                    borderColor: activeOpp.type === 'BOT' ? 'rgba(61, 220, 151, 0.7)' : 'rgba(255, 212, 121, 0.75)',
                  }}
                />
              </div>
            )}
            <SimpleMatchmakingEmblem
              elapsedMs={elapsedMs}
              totalMs={botFallbackTimeoutMs}
              matched={stage === 'ripple_burst'}
            />
          </div>

          {/* Clean Status Capsule */}
          <div className="apple-card relative overflow-hidden rounded-[22px] px-4 py-2.5 flex flex-col items-center text-center gap-1 max-w-[336px] w-full">
            <LiquidGlassOverlay tone="gold" compact roundedClass="rounded-[22px]" />
            <p className="relative z-10 text-[13px] font-extrabold text-[#FFF6E9] tracking-tight">
              {stage === 'ripple_burst'
                ? activeOpp.type === 'BOT'
                  ? `Gate Bot Matched — ${activeOpp.name}`
                  : `Opponent Found — ${activeOpp.name}`
                : `Searching for an opponent${'.'.repeat(dotStep)}`}
            </p>
            <p className="relative z-10 text-[10.5px] font-semibold text-[#B8A9C9] tabular-nums">
              {stage === 'ripple_burst'
                ? 'Entering Clash Reveal...'
                : fallbackRemainingSec > 0
                  ? `Real players preferred • Equal-rank Bot fallback in ${fallbackRemainingSec}s`
                  : `Matching equal-rank Gate Bot (${suggestedBot.name})...`}
            </p>
          </div>
        </div>
      )}

      {/* DRAMATIC CLASH REVEAL (vs_reveal / entering) */}
      {(stage === 'vs_reveal' || stage === 'entering') && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-2 min-h-0 py-1">
          <CarvedTempleFloorRings className="absolute w-[368px] h-[264px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-80" />

          {/* Countdown Medallion */}
          <div className="relative z-10 flex items-center justify-center shrink-0">
            <SculptedCountdownMedallion
              secondsLeft={clashSecondsLeft}
              totalSeconds={countdownSeconds}
            />
          </div>

          {/* Thick Liquid-Glass Advantage Pressure Bar */}
          <div className="relative z-10 w-full max-w-[356px] flex flex-col gap-1 shrink-0">
            <div className="flex items-center justify-between text-[8.5px] font-black uppercase tracking-wider px-0.5">
              <span className="text-[#3DDC97] tabular-nums truncate max-w-[96px]">
                {player.username} {advantage.playerPct}%
              </span>
              <span
                data-testid="clash-advantage-badge"
                className={`rounded-full px-2.5 py-[2px] border text-[7.5px] font-black tracking-[0.09em] ${
                  advantage.side === 'player'
                    ? 'bg-[#1A4D39] border-[#3DDC97] text-[#FFF6E9]'
                    : advantage.side === 'opponent'
                      ? 'bg-[#5A202D] border-[#F26B7A] text-[#FFF6E9]'
                      : 'bg-[#231C2A] border-[#FFD479] text-[#FFF6E9]'
                }`}
              >
                {advantage.side === 'player'
                  ? `← ADVANTAGE (${advantage.reason})`
                  : advantage.side === 'opponent'
                    ? `ADVANTAGE → (${advantage.reason})`
                    : 'EVEN MATCHUP'}
              </span>
              <span className="text-[#FF8FA3] tabular-nums">{advantage.opponentPct}%</span>
            </div>

            <div className="lg-well relative w-full h-5 rounded-full overflow-hidden flex p-[2px] border border-[#FFD479]/55">
              <div className="relative w-full h-full rounded-full overflow-hidden flex">
                <div
                  data-testid="advantage-bar-player"
                  className="relative h-full overflow-hidden"
                  style={{
                    width: `${advantage.playerPct}%`,
                    background:
                      'linear-gradient(180deg, #A9F5D6 0%, #3DDC97 32%, #229265 78%, #16543D 100%)',
                  }}
                />
                <div
                  data-testid="advantage-bar-opponent"
                  className="relative h-full overflow-hidden"
                  style={{
                    width: `${advantage.opponentPct}%`,
                    background:
                      'linear-gradient(180deg, #FFD479 0%, #F5B94A 26%, #F26B7A 64%, #9E2E42 100%)',
                  }}
                />
                <div className="pointer-events-none absolute inset-0 flex justify-evenly">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <span key={`tick-${i}`} className="w-[1px] h-full bg-[#141117]/45" />
                  ))}
                </div>
                <LiquidMeniscusTip
                  pct={advantage.playerPct}
                  tone={advantage.side === 'opponent' ? 'crimson' : advantage.side === 'player' ? 'emerald' : 'gold'}
                />
              </div>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[2px] left-2 right-2 h-[3.5px] rounded-full bg-[#FFF6E9]/28"
              />
            </div>
          </div>

          {/* Clean Rounded Glass Profile Panels + Center Crossed Greatswords Emblem */}
          <div className="relative z-10 w-full max-w-[356px] flex flex-col items-center gap-0.5 shrink-0">
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-0">
              <div
                key={`vs-seam-${shockwaveKey}`}
                className="w-[170px] h-[110px] rounded-full border border-[#FFD479]/35"
              />
            </div>

            <div className="relative z-10 w-full animate-clash-arc-left">
              <ClashRevealProfileCard
                side="player"
                name={player.username}
                rank={player.rank}
                rp={player.rp}
                wins={player.wins}
                losses={player.losses}
                avatarUrl={playerPhotoUrl}
                advantaged={advantage.side === 'player'}
                actionButton={
                  setPlayer ? (
                    <button
                      type="button"
                      data-testid="quick-edit-deck-btn"
                      onClick={openQuickDeckEditor}
                      className="apple-btn-press relative overflow-hidden rounded-xl px-2.5 h-8 bg-[#241C2B] border border-[#F5B94A]/70 text-[9px] font-black uppercase tracking-[0.09em] text-[#FFD479] cursor-pointer whitespace-nowrap"
                    >
                      <LiquidGlassOverlay tone="gold" compact showCaustic={false} showGlints={false} roundedClass="rounded-xl" />
                      <span className="relative z-10">EDIT DECK ({equippedIdsSet.size}/5)</span>
                    </button>
                  ) : undefined
                }
              />
            </div>

            <div className="relative z-20 -my-3">
              <ClashVsEmblem className="w-[82px] h-[68px]" />
            </div>

            <div className="relative z-10 w-full animate-clash-arc-right">
              <ClashRevealProfileCard
                side="opponent"
                name={activeOpp.name}
                rank={activeOpp.rank}
                rp={activeOpp.rp}
                wins={activeOpp.wins}
                losses={activeOpp.losses}
                isBot={activeOpp.type === 'BOT'}
                difficulty={activeOpp.difficulty}
                advantaged={advantage.side === 'opponent'}
              />
            </div>
          </div>

          {/* Stakes Capsule */}
          <div className="apple-card relative overflow-hidden z-10 rounded-full px-4 py-1 text-[10px] font-extrabold text-[#FFF6E9] tabular-nums shrink-0">
            <LiquidGlassOverlay tone="warm" compact showCaustic={false} roundedClass="rounded-full" />
            <span className="relative z-10">
              1v1 Arena •{' '}
              <span className="text-[#3DDC97]">Win +{winPreview} RP</span> •{' '}
              <span className="text-[#FF8FA3]">Loss {lossPreview} RP</span>
            </span>
          </div>

          {deckEditedDuringCountdown && (
            <p className="relative z-10 text-[9px] font-extrabold text-[#6BCBEF] shrink-0">
              Deck updated — new loadout will deploy when Clash begins.
            </p>
          )}
        </div>
      )}

      {/* BOTTOM CONTROLS */}
      <div className="relative z-20 flex flex-col gap-1.5 shrink-0">
        {matchPhaseAttr === 'searching' ? (
          <>
            <div className="apple-card relative overflow-hidden rounded-2xl px-2.5 py-2 flex items-center justify-between gap-2">
              <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-2xl" />
              <div className="relative z-10 flex items-center gap-1">
                {(['PASSIVE', 'EASY', 'MEDIUM'] as const).map((diff) => {
                  const selected = practiceDifficulty === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      data-testid={`practice-diff-${diff.toLowerCase()}`}
                      onClick={() => setPracticeDifficulty(diff)}
                      className={`px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#FFD479] text-[#1A1104]'
                          : 'bg-[#141117]/80 text-[#B8A9C9] border border-[#FFF6E9]/15'
                      }`}
                    >
                      {diff}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                data-testid="practice-room-btn"
                onClick={handleEnterPracticeRoom}
                className="relative z-10 apple-btn-press px-3 py-1.5 rounded-full bg-gradient-to-r from-[#3DDC97]/25 to-[#6BCBEF]/25 border border-[#3DDC97]/65 text-[10px] font-black uppercase tracking-wider text-[#FFF6E9] cursor-pointer whitespace-nowrap"
              >
                Practice Room
              </button>
            </div>
            <button
              type="button"
              data-testid="cancel-matchmaking-btn"
              onClick={handleCancelAll}
              className="apple-btn-press btn-cancel-crimson relative overflow-hidden h-11 rounded-full text-[11.5px] font-black uppercase tracking-[0.18em] text-[#FFF6E9] cursor-pointer"
            >
              <LiquidGlassOverlay tone="crimson" compact showCaustic={false} roundedClass="rounded-full" />
              <span className="relative z-10">CANCEL</span>
            </button>
            <p className="text-center text-[10px] font-semibold text-white/55 tabular-nums">
              1v1 Arena • Win +{winPreview} RP • Loss {lossPreview} RP
            </p>
          </>
        ) : (
          <div className="flex flex-col gap-1">
            <button
              type="button"
              data-testid="enter-clash-btn"
              disabled={selfReady || stage === 'entering'}
              onClick={handleReadyPress}
              className="apple-cta-sheen apple-btn-press relative overflow-hidden w-full h-12 sculpted-gold-ingot rounded-full text-[12.5px] font-extrabold uppercase tracking-[0.12em] cursor-pointer disabled:opacity-75"
            >
              <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-full" />
              <span className="relative z-10">
                {selfReady
                  ? oppReady
                    ? 'STARTING CLASH…'
                    : `WAITING FOR OPPONENT (${clashSecondsLeft}s)`
                  : oppReady
                    ? `OPPONENT READY • START (${clashSecondsLeft}s)`
                    : `START (${clashSecondsLeft}s)`}
              </span>
            </button>
            <p className="text-center text-[9.5px] font-semibold text-white/55">
              Match locked — both players enter Arena together at countdown end or when both tap START.
            </p>
          </div>
        )}
      </div>

      {/* QUICK EDIT DECK OVERLAY — EQUIPPED S1–S5 ONLY (NO COLLECTION BROWSING DURING COUNTDOWN) */}
      {deckEditorOpen && stage === 'vs_reveal' && setPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Edit Deck"
          data-testid="quick-deck-editor"
          className="absolute inset-0 z-50 obsidian-multi-realm-bg flex flex-col justify-between p-3 gap-2.5 overflow-hidden"
        >
          <div className="apple-card relative overflow-hidden rounded-2xl px-3 py-2 flex items-center justify-between gap-2 shrink-0">
            <LiquidGlassOverlay tone="gold" compact roundedClass="rounded-2xl" />
            <div className="relative z-10 flex items-center gap-2 min-w-0">
              <span className="rpg-engraved-title text-[13.5px] font-black uppercase tracking-[0.12em] text-[#FFF6E9] truncate">
                Arrange Equipped Deck
              </span>
              <span
                className="rounded-full px-2 py-0.5 border text-[9px] font-black tabular-nums shrink-0"
                style={{
                  borderColor: timerColor,
                  color: timerColor,
                  background: '#1A1420',
                }}
              >
                {oppDisconnectedInfo?.paused ? 'PAUSED' : `${clashSecondsLeft}s`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeckEditorOpen(false);
                setSwapSourceSlotIdx(null);
              }}
              className="relative z-10 apple-btn-press df-mini-well rounded-xl px-3.5 min-h-[36px] border border-[#FFD479]/55 text-[10px] font-black uppercase text-[#FFF6E9] cursor-pointer btn-close-rune shrink-0"
            >
              Done
            </button>
          </div>

          <div className="lg-well rounded-xl px-3 py-1.5 border border-[#F5B94A]/45 text-[10px] font-bold text-[#FFF6E9] text-center shrink-0">
            {deckNotice ?? 'Tap two equipped slots (S1–S5) to swap positions. Unequipped collection cards are locked during Clash Reveal.'}
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-center gap-2.5">
            <div className="grid grid-cols-5 gap-2">
              {normalizedDeckSlots.map((slotCardId, idx) => {
                const card = slotCardId ? cardById.get(slotCardId) : undefined;
                const isSelected = swapSourceSlotIdx === idx;
                return (
                  <button
                    key={`qslot-${idx}`}
                    type="button"
                    data-testid={`quick-slot-${idx}`}
                    disabled={Boolean(deckBusyId)}
                    onClick={() => {
                      void handleQuickEquippedSwap(idx);
                    }}
                    className={`apple-btn-press relative overflow-hidden rounded-2xl p-1.5 min-h-[126px] flex flex-col items-center justify-between cursor-pointer ${
                      card ? 'apple-card text-[#FFF6E9]' : 'lg-well text-[#B8A9C9]'
                    }`}
                    style={{
                      borderColor: isSelected
                        ? '#3DDC97'
                        : card
                          ? 'rgba(245, 185, 74, 0.65)'
                          : 'rgba(255, 212, 121, 0.22)',
                      transform: isSelected ? 'translateY(-4px) scale(1.03)' : undefined,
                      transition: 'transform 160ms ease',
                    }}
                  >
                    {card && (
                      <LiquidGlassOverlay
                        tone={isSelected ? 'emerald' : 'warm'}
                        compact
                        showCaustic={false}
                        roundedClass="rounded-2xl"
                      />
                    )}
                    <span
                      className="relative z-10 text-[8.5px] font-black uppercase tracking-wider leading-none"
                      style={{ color: isSelected ? '#3DDC97' : '#FFD479' }}
                    >
                      S{idx + 1} · {idx === 0 ? 'WAR' : idx === 1 ? 'SEN' : idx === 2 ? 'MAG' : 'FLX'}
                    </span>
                    {card ? (
                      <>
                        <div className="relative z-10 w-12 h-12 rounded-lg overflow-hidden border border-[#FFD479]/55 bg-[#141117]">
                          <CardVectorIllustration
                            name={card.artSourceName ?? card.name}
                            special={card.special}
                            rarity={card.rarity}
                            artMotifKey={card.artMotifKey}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="relative z-10 text-[7.5px] font-extrabold truncate w-full text-center leading-tight">
                          {card.name}
                        </span>
                        <span className="relative z-10 text-[7px] font-bold text-[#6BCBEF] tabular-nums leading-none">
                          {getCardCurrentHp(card)}/{getCardMaxHp(card)} HP
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[18px] font-black text-[#FFD479]/40 leading-none">—</span>
                        <span className="text-[7px] font-bold uppercase text-[#B8A9C9]">Empty</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-center text-[9.5px] font-semibold text-[#B8A9C9]">
              Rearranging slots stays hidden from your opponent until battle starts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setDeckEditorOpen(false);
              setSwapSourceSlotIdx(null);
            }}
            className="apple-cta-sheen apple-btn-press relative overflow-hidden h-11 min-h-[44px] sculpted-gold-ingot rounded-2xl text-[11px] font-black uppercase tracking-[0.15em] cursor-pointer btn-engage-sweep shrink-0"
          >
            <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-2xl" />
            <span className="relative z-10">
              Save &amp; Return ({oppDisconnectedInfo?.paused ? 'PAUSED' : `${clashSecondsLeft}s`})
            </span>
          </button>
        </div>
      )}

      {/* PURE 2D LIQUID WIPE TRANSITION */}
      {stage === 'entering' && (
        <div
          aria-hidden="true"
          className="animate-liquid-wipe pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
        >
          <div
            className="w-[320px] h-[320px] rounded-full border-4 border-[#F5B94A]"
            style={{
              background:
                'radial-gradient(circle, #141117 0%, #231C2A 68%, #3B2846 92%, #3DDC97 100%)',
            }}
          />
        </div>
      )}
    </div>
  );
};
