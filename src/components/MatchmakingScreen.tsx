import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  calculateRpChange,
  computeClashAdvantage,
  getCardCurrentHp,
  getCardMaxHp,
  getCardRole,
  getNormalizedDeckSlots,
  getRankTierInfo,
  getTelegramPhotoUrl,
  sanitizeTelegramPhotoUrl,
  triggerHaptic,
  triggerNotificationHaptic,
  type ActiveWindow,
  type ArenaMode,
  type MatchmakingOpponentInfo,
  type PlayerRank,
  type PlayerState,
  type ShadowCard,
} from '../gameState';
import {
  acceptMatchmakingBotFallback,
  updateServerDeckSlot,
  type SuggestedBotPreview,
} from '../apiClient';
import { Shield, Sparkles, Sword, X } from 'lucide-react';
import {
  PlayerMascotPortraitSvg,
  RankCrestShield,
  VexBossCrestSvg,
} from '../icons';
import { wsClient } from '../wsClient';
import { CardVectorIllustration } from './CardIllustrations';
import { CircularPlayerHpRing } from './CircularPlayerHpRing';
import { SculptedRankCrestSvg } from './DashboardArtwork';
import { LatencyPill } from './LatencyPill';
import { LiquidGlassOverlay, LiquidMeniscusTip, useEdgeSwipeBack } from './LiquidGlassSurface';
import {
  HoodedRivalSilhouetteSvg,
  SculptedVsClashCrest,
} from './MatchmakingArtwork';
import { RpgCard } from './RpgCard';
import { StatOrb } from './StatOrb';

interface MatchmakingScreenProps {
  player: PlayerState;
  setPlayer?: React.Dispatch<React.SetStateAction<PlayerState>>;
  initialMode?: ArenaMode;
  fromScenario?: boolean;
  isPractice?: boolean;
  botFallbackTimeoutMs?: number;
  countdownSeconds?: number;
  onOpenWindow: (win: ActiveWindow) => void;
  onClose: () => void;
  onClashRevealChange?: (active: boolean) => void;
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

function getMatchTierPair(rank: PlayerRank): string {
  const order: PlayerRank[] = ['E', 'D', 'C', 'B', 'A', 'S', 'ASCENDED'];
  const idx = order.indexOf(rank);
  if (idx < 0) return 'Tier E–D';
  if (rank === 'ASCENDED') return 'Tier S–S+';
  const next = order[Math.min(order.length - 1, idx + 1)];
  const nextLabel = next === 'ASCENDED' ? 'S+' : next;
  return `Tier ${rank}–${nextLabel}`;
}

function getMatchTierRange(rank: PlayerRank): string {
  return `${getMatchTierPair(rank)} • ±80 RP`;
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
 * Sleek OLED Dark-Graphite Liquid Glass Profile Card for Clash Reveal.
 * Zero backdrop-filter: blur() — differentiated via subtle emerald-gold / crimson-ruby rim accents & backlights.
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
      className={`liquid-glass relative w-full rounded-[22px] px-3.5 py-3 flex items-center justify-between gap-2.5 overflow-hidden ${
        isPlayer ? 'border-emerald-400/35' : 'border-rose-500/35'
      }`}
      style={{
        borderTopColor: isPlayer
          ? 'rgba(110, 231, 183, 0.56)'
          : 'rgba(253, 164, 175, 0.56)',
      }}
    >
      {/* Subtle radial role backlight (zero filter blur) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isPlayer
            ? 'radial-gradient(ellipse 72% 96% at 10% 35%, rgba(16, 185, 129, 0.22) 0%, transparent 66%), radial-gradient(ellipse 52% 80% at 94% 12%, rgba(245, 196, 81, 0.14) 0%, transparent 68%)'
            : 'radial-gradient(ellipse 72% 96% at 10% 35%, rgba(244, 63, 94, 0.24) 0%, transparent 66%), radial-gradient(ellipse 48% 72% at 94% 88%, rgba(245, 196, 81, 0.08) 0%, transparent 68%)',
        }}
      />

      <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
        <div className="relative shrink-0">
          {advantaged && (
            <svg
              viewBox="0 0 24 16"
              aria-hidden="true"
              className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-3 z-20"
            >
              <polygon points="2,14 4,4 9,9 12,2 15,9 20,4 22,14" fill="#f5c451" stroke="#5c3d0c" strokeWidth="1.2" />
              <circle cx="12" cy="4" r="1.3" fill="#fffbeb" />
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

        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[14.5px] font-bold tracking-[-0.01em] text-white truncate leading-tight">
              {name}
            </span>
            {isBot && (
              <span className="shrink-0 rounded-full px-1.5 py-[1px] bg-[#f5c451]/15 border border-[#f5c451]/40 text-[8.5px] font-bold text-[#fde68a] uppercase tracking-[0.06em]">
                BOT
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-[2px] bg-white/[0.06] border border-white/[0.1] text-[10px] font-semibold text-[#e5e5ea] whitespace-nowrap">
              <RankCrestShield rank={rank} className="w-3.5 h-3.5 shrink-0" />
              <span>{rankTitle}</span>
              <span className="text-white/30">•</span>
              <span className="text-[#f5c451] tabular-nums">{rp} RP</span>
            </span>
            <span
              className="text-[10.5px] font-semibold tabular-nums whitespace-nowrap"
              style={{ color: isPlayer ? '#34d399' : '#fda4af' }}
            >
              {wins}W · {losses}L{isBot && difficulty ? ` · ${difficulty}` : ''}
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
 * Hero 72px Liquid Glass Deploy Countdown Badge with smooth champagne-gold SVG strokeDashoffset ring.
 */
const SculptedCountdownMedallion: React.FC<{
  secondsLeft: number;
  totalSeconds: number;
}> = ({ secondsLeft, totalSeconds }) => {
  const frac = Math.max(0, Math.min(1, secondsLeft / Math.max(1, totalSeconds)));
  const radius = 31;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - frac);
  const color = secondsLeft <= 6 ? '#fb7185' : secondsLeft <= 14 ? '#fde68a' : '#f5c451';

  return (
    <div className="liquid-glass relative w-[72px] h-[72px] rounded-full flex items-center justify-center shrink-0">
      <svg
        viewBox="0 0 72 72"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
      >
        <defs>
          <linearGradient id="cr-timer-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff8dc" />
            <stop offset="50%" stopColor="#f5c451" />
            <stop offset="100%" stopColor="#b47b1e" />
          </linearGradient>
        </defs>
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth="3.5"
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={secondsLeft <= 6 ? '#fb7185' : 'url(#cr-timer-ring)'}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.35s linear' }}
        />
      </svg>

      {/* Crisp tabular text */}
      <div className="relative z-10 flex flex-col items-center justify-center leading-none">
        <span
          data-testid="clash-countdown-value"
          className="text-[20px] font-bold tracking-[-0.02em] tabular-nums"
          style={{ color }}
        >
          {secondsLeft}s
        </span>
        <span className="text-[7px] font-bold uppercase tracking-[0.14em] text-[#a1a1aa] mt-0.5">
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
  isPractice = false,
  botFallbackTimeoutMs = AUTO_BOT_FALLBACK_DEFAULT_MS,
  countdownSeconds = CLASH_COUNTDOWN_DEFAULT,
  onOpenWindow,
  onClose,
  onClashRevealChange,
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
  const [practicePanelOpen, setPracticePanelOpen] = useState<boolean>(isPractice);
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
  const lineupPreview = useMemo(() => {
    const equippedCards = normalizedDeckSlots
      .map((id) => (id ? cardById.get(id) : undefined))
      .filter((c): c is ShadowCard => Boolean(c));
    const usedIds = new Set<string>();
    const pickForRole = (targetRole: 'STRIKE' | 'CHANNEL' | 'GUARD'): ShadowCard | null => {
      const exact = equippedCards.find((c) => !usedIds.has(c.id) && getCardRole(c.special) === targetRole);
      if (exact) {
        usedIds.add(exact.id);
        return exact;
      }
      const fallback = equippedCards.find((c) => !usedIds.has(c.id));
      if (fallback) {
        usedIds.add(fallback.id);
        return fallback;
      }
      return null;
    };
    return [
      { key: 'attack' as const, label: 'Attack', shortTag: 'ATK', tone: 'atk' as const, card: pickForRole('STRIKE') },
      { key: 'mage' as const, label: 'Mage', shortTag: 'MAG', tone: 'mag' as const, card: pickForRole('CHANNEL') },
      { key: 'defense' as const, label: 'Defense', shortTag: 'DEF', tone: 'def' as const, card: pickForRole('GUARD') },
    ];
  }, [normalizedDeckSlots, cardById]);

  const playerAceCard = useMemo(() => {
    const equippedCards = normalizedDeckSlots
      .map((id) => (id ? cardById.get(id) : undefined))
      .filter((c): c is ShadowCard => Boolean(c));
    const pool = equippedCards.length > 0 ? equippedCards : player.deck;
    if (pool.length === 0) return null;
    return [...pool].sort(
      (a, b) =>
        b.atk * 14 +
        b.def * 10 +
        getCardMaxHp(b) * 4 +
        (b.upgradeLevel ?? 0) * 18 -
        (a.atk * 14 + a.def * 10 + getCardMaxHp(a) * 4 + (a.upgradeLevel ?? 0) * 18),
    )[0]!;
  }, [normalizedDeckSlots, cardById, player.deck]);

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
    triggerNotificationHaptic('success');

    // Both clients enter Clash Reveal together at the shared clashRevealStartAt server timestamp
    const revealAt =
      typeof payload.clashRevealStartAt === 'number' && Number.isFinite(payload.clashRevealStartAt)
        ? payload.clashRevealStartAt
        : Date.now() + serverClockOffsetRef.current + 950;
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

  // Notify parent shell so floating bottom nav hides during immersive Clash Reveal
  useEffect(() => {
    const active = stage === 'vs_reveal' || stage === 'entering';
    onClashRevealChange?.(active);
  }, [stage, onClashRevealChange]);

  useEffect(() => {
    return () => {
      onClashRevealChange?.(false);
    };
  }, [onClashRevealChange]);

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
  const isClashReveal = matchPhaseAttr === 'found';
  const timerColor =
    clashSecondsLeft <= 6 ? '#fb7185' : clashSecondsLeft <= 14 ? '#fde68a' : '#f5c451';

  const seasonNumber = player.seasonNumber ?? 1;
  const seasonDay = player.seasonDay ?? 1;
  const seasonTotalDays = player.seasonTotalDays ?? 90;
  const playerRankTitle = getRankTierInfo(player.rank).title;
  const matchTierPair = getMatchTierPair(player.rank);
  const matchTierRangeLabel = getMatchTierRange(player.rank);
  const searchingStatusLabels = [
    `Scanning ${matchTierPair} arena...`,
    'Matching RP & latency...',
    'Expanding search range...',
  ];
  const activeSearchSubtitle = searchingStatusLabels[Math.floor(elapsedMs / 3000) % 3];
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
      className={`rpg-contain absolute inset-x-0 top-0 z-40 flex flex-col justify-between overflow-hidden select-none px-4 pt-3 bg-[#0A0A0F] ${
        isClashReveal
          ? 'bottom-0 h-[100dvh] pb-[max(14px,env(safe-area-inset-bottom))]'
          : 'bottom-[78px] h-[calc(100dvh-78px)] pb-2'
      }`}
    >
      {/* Ambient Emerald (#0F5132) & Amber (#B45309) Blurred Color Blobs behind panels */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-0"
      >
        <div
          className="absolute -top-10 -left-12 w-[260px] h-[260px] rounded-full"
          style={{
            background: '#0F5132',
            opacity: 0.22,
            filter: 'blur(80px)',
          }}
        />
        <div
          className="absolute top-[36%] -right-14 w-[280px] h-[280px] rounded-full"
          style={{
            background: '#B45309',
            opacity: 0.2,
            filter: 'blur(80px)',
          }}
        />
        <div
          className="absolute bottom-[10%] -left-10 w-[240px] h-[240px] rounded-full"
          style={{
            background: '#0F5132',
            opacity: 0.18,
            filter: 'blur(80px)',
          }}
        />
      </div>

      {/* CLEAN TOP BAR: 1V1 RANKED DUEL + Season/Day sub-label | Compact Ping Pill + Subtle X */}
      <header className="relative z-20 flex items-center justify-between gap-2 shrink-0 pb-1">
        <div className="flex flex-col min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#F2B84B] leading-none">
            {isPractice || practicePanelOpen ? 'PRACTICE ROOM' : '1V1 RANKED DUEL'}
          </span>
          <span className="text-[11px] font-medium text-[#9A9AA8] tabular-nums truncate mt-1">
            {matchPhaseAttr === 'found'
              ? `Clash Reveal · S${seasonNumber} · Day ${seasonDay}/${seasonTotalDays}`
              : `S${seasonNumber} · Day ${seasonDay}/${seasonTotalDays}`}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LatencyPill />
          {stage === 'searching' && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                handleCancelAll();
              }}
              aria-label="Close Matchmaking"
              className="liquid-glass-pill rounded-full w-8 h-8 inline-flex items-center justify-center text-white/75 hover:text-white cursor-pointer transition-transform duration-100 active:scale-95 shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          )}
        </div>
      </header>

      {/* OPPONENT RECONNECTING PAUSE BANNER */}
      {oppDisconnectedInfo && (
        <div
          data-testid="clash-opp-reconnecting"
          className="liquid-glass relative z-20 mt-1 rounded-full px-3.5 py-1.5 flex items-center justify-center gap-2 text-[10.5px] font-semibold text-[#fde68a] shrink-0 border-[#f5c451]/45"
        >
          <span>
            Opponent reconnecting… ({oppDisconnectedInfo.attempt}/{oppDisconnectedInfo.maxRetries}) • Timer Paused
          </span>
        </div>
      )}

      {/* BOT FALLBACK NOTIFICATION BANNER */}
      {(autoBotNotice || (matchPhaseAttr === 'found' && activeOpp.type === 'BOT')) && (
        <div
          data-testid="auto-bot-notice"
          className="liquid-glass relative z-20 mt-1 rounded-full px-3.5 py-1.5 flex items-center justify-center gap-2 text-[10.5px] font-semibold text-[#fde68a] leading-snug text-center shrink-0"
        >
          <VexBossCrestSvg className="w-4 h-4 shrink-0" />
          <span className="truncate">{autoBotNotice ?? buildAutoFallbackNotice(activeOpp.name)}</span>
        </div>
      )}

      {/* 1V1 MATCHMAKING STAGE */}
      {(stage === 'searching' || stage === 'ripple_burst') && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-between gap-2.5 min-h-0 py-1.5">
          {/* TOP SEARCH STATUS GLASS CAPSULE */}
          <div
            data-testid="matchmaking-rival-card"
            className="asc-liquid-glass relative rounded-[24px] w-full px-4 py-3 flex flex-col gap-1.5 shrink-0 overflow-hidden"
            style={
              stage === 'ripple_burst'
                ? { borderColor: 'rgba(63, 185, 80, 0.5)' }
                : undefined
            }
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full shrink-0 bg-[#3FB950] animate-dash-dot-pulse"
                />
                <span className="text-[11px] font-bold tracking-[0.08em] uppercase text-white truncate">
                  {stage === 'ripple_burst'
                    ? `RIVAL LOCKED · ${activeOpp.name}`
                    : `SEARCHING RIVAL${'.'.repeat(dotStep)}`}
                </span>
              </div>
              {stage === 'ripple_burst' ? (
                <span className="shrink-0 rounded-full px-2.5 py-[2px] bg-[#3FB950]/20 border border-[#3FB950]/50 text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#6EE7B7]">
                  Locked
                </span>
              ) : (
                <span className="text-[10.5px] font-medium text-[#9A9AA8] tabular-nums shrink-0">
                  {matchTierRangeLabel}
                </span>
              )}
            </div>

            {/* Thin mint progress line */}
            <div className="relative h-[3px] w-full rounded-full bg-white/[0.08] overflow-hidden">
              {stage === 'ripple_burst' ? (
                <div
                  className="h-full w-full rounded-full"
                  style={{
                    background: 'linear-gradient(90deg, #3FB950 0%, #F2B84B 100%)',
                  }}
                />
              ) : (
                <div
                  className="h-full w-[40%] rounded-full animate-scan-sweep"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, #3FB950 50%, #A7F3D0 85%, transparent 100%)',
                  }}
                />
              )}
            </div>

            {stage === 'ripple_burst' && (
              <span className="text-[11px] font-medium text-[#9A9AA8] tabular-nums truncate">
                {getRankTierInfo(activeOpp.rank).title} · {activeOpp.rp} RP
              </span>
            )}
          </div>

          {/* CENTER LIQUID GLASS CAPSULE: Your Ace Card (left) + Frosted VS (center) + Opponent Silhouette (right) */}
          <div className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-center gap-2.5">
            <div
              className="asc-liquid-glass w-full rounded-[24px] px-3.5 py-3.5 flex items-center justify-between gap-2 relative overflow-hidden"
              style={
                stage === 'ripple_burst'
                  ? { borderColor: 'rgba(242, 184, 75, 0.45)' }
                  : undefined
              }
            >
              {/* Left: Your Solid Ace Card */}
              <div className="flex flex-col items-center gap-1 shrink-0">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#9A9AA8]">
                  YOUR ACE
                </span>
                {playerAceCard ? (
                  <RpgCard
                    cardId={playerAceCard.id}
                    name={playerAceCard.name}
                    rarity={playerAceCard.rarity}
                    atk={playerAceCard.atk}
                    def={playerAceCard.def}
                    hp={getCardCurrentHp(playerAceCard)}
                    maxHp={getCardMaxHp(playerAceCard)}
                    special={playerAceCard.special}
                    element={playerAceCard.element}
                    penaltyTag={playerAceCard.penaltyTag}
                    mythicPenalty={playerAceCard.mythicPenalty}
                    upgradeLevel={playerAceCard.upgradeLevel}
                    starTier={playerAceCard.starTier}
                    artSourceName={playerAceCard.artSourceName}
                    artMotifKey={playerAceCard.artMotifKey}
                    artUrl={playerAceCard.artUrl}
                    size="projection"
                    suppressHalo
                  />
                ) : (
                  <div className="w-[96px] h-[134px] rounded-[14px] bg-[#14161F] border border-white/15 flex items-center justify-center text-[10px] font-semibold text-[#9A9AA8] text-center px-2">
                    No Ace Equipped
                  </div>
                )}
              </div>

              {/* Center: Frosted "VS" Badge */}
              <div className="flex flex-col items-center justify-center shrink-0">
                <div
                  className={`liquid-glass-pill w-11 h-11 rounded-full flex items-center justify-center ${
                    stage === 'ripple_burst' ? 'animate-vs-lock-pulse border-[#F2B84B]/60' : ''
                  }`}
                >
                  <span className="text-[13px] font-black tracking-[0.08em] text-[#FFFFFF]">
                    VS
                  </span>
                </div>
              </div>

              {/* Right: Opponent Silhouette Card */}
              <div className="flex flex-col items-center gap-1 shrink-0">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#9A9AA8]">
                  {stage === 'ripple_burst' ? 'MATCHED' : 'CHALLENGER'}
                </span>
                <div
                  className="w-[96px] h-[134px] rounded-[14px] bg-[#11131B] border flex flex-col items-center justify-center gap-2 px-2 text-center"
                  style={{
                    borderColor:
                      stage === 'ripple_burst'
                        ? 'rgba(242, 184, 75, 0.5)'
                        : 'rgba(255, 255, 255, 0.12)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.10), 0 8px 20px rgba(0,0,0,0.45)',
                  }}
                >
                  {stage === 'ripple_burst' ? (
                    <>
                      <SculptedRankCrestSvg rank={activeOpp.rank} className="w-10 h-11 shrink-0" />
                      <span className="text-[10px] font-bold text-white truncate w-full">
                        {activeOpp.name}
                      </span>
                    </>
                  ) : (
                    <>
                      <HoodedRivalSilhouetteSvg matched={false} className="w-14 h-14 shrink-0" />
                      <span className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#9A9AA8]">
                        Scanning…
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Clean Timer & Subtext (NO yellow hand sticker) */}
            <div className="flex flex-col items-center gap-0.5 shrink-0">
              <span
                data-testid="matchmaking-search-timer"
                className="text-[32px] font-bold tracking-[-0.03em] text-[#FFFFFF] tabular-nums leading-none"
              >
                {formatSearchClock(elapsedMs)}
              </span>
              <p
                data-testid="matchmaking-status-subtitle"
                className="text-[12px] font-medium text-[#9A9AA8] tracking-[-0.01em] text-center"
              >
                {stage === 'ripple_burst'
                  ? activeOpp.type === 'BOT'
                    ? `Gate Bot Matched — ${activeOpp.name}`
                    : `Opponent Found — ${activeOpp.name}`
                  : activeSearchSubtitle}
              </p>
            </div>
          </div>

          {/* BOTTOM FLOATING LIQUID GLASS PLAYER DOCK (detached, rounded-28px) */}
          <div className="asc-liquid-glass rounded-[28px] w-full p-3.5 flex flex-col gap-3 shrink-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <SculptedRankCrestSvg rank={player.rank} className="w-10 h-[46px] shrink-0" />
                <div className="min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[15px] font-bold text-[#FFFFFF] truncate leading-tight">
                      {player.username}
                    </span>
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#3FB950] shrink-0"
                    />
                  </div>
                  <span className="text-[11.5px] font-medium text-[#9A9AA8] tabular-nums truncate">
                    {playerRankTitle} ·{' '}
                    <span className="text-[#F2B84B] font-semibold">{player.rp} RP</span>
                  </span>
                </div>
              </div>

              {/* Solid / crisp RP stake pills */}
              <div className="shrink-0 flex flex-col items-end gap-1 tabular-nums">
                <span className="rounded-full px-2.5 py-[2px] bg-[#3FB950]/16 border border-[#3FB950]/35 text-[10.5px] font-bold text-[#3FB950] leading-tight">
                  Win +{winPreview} RP
                </span>
                <span className="rounded-full px-2.5 py-[2px] bg-[#F85149]/16 border border-[#F85149]/35 text-[10.5px] font-bold text-[#F85149] leading-tight">
                  Loss {lossPreview} RP
                </span>
              </div>
            </div>

            {/* Loadout row: 3 SOLID mini card tiles with circular orbs (ATK, MAG, DEF) */}
            <div
              data-testid="matchmaking-lineup-preview"
              className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.08]"
            >
              {lineupPreview.map(({ key, label, shortTag, tone, card }) => (
                <div
                  key={key}
                  className="min-w-0 rounded-[14px] px-2 py-1.5 bg-[#14161F] border border-white/14 flex flex-col gap-1 shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="w-7 h-7 rounded-[8px] overflow-hidden shrink-0 bg-[#0B0D14] border border-white/12 flex items-center justify-center">
                      {card ? (
                        <CardVectorIllustration
                          name={card.artSourceName ?? card.name}
                          special={card.special}
                          rarity={card.rarity}
                          artMotifKey={card.artMotifKey}
                          className="w-full h-full object-cover"
                        />
                      ) : key === 'attack' ? (
                        <Sword className="w-3.5 h-3.5 text-[#9A9AA8]" strokeWidth={2} />
                      ) : key === 'mage' ? (
                        <Sparkles className="w-3.5 h-3.5 text-[#9A9AA8]" strokeWidth={2} />
                      ) : (
                        <Shield className="w-3.5 h-3.5 text-[#9A9AA8]" strokeWidth={2} />
                      )}
                    </div>
                    <StatOrb
                      size="xs"
                      tone={tone}
                      label={shortTag}
                      value={card ? (key === 'defense' ? card.def : card.atk) : '—'}
                    />
                  </div>
                  <span className="text-[10.5px] font-semibold text-[#FFFFFF] truncate leading-tight">
                    {card ? card.name : `Empty ${label}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* APPLE LIQUID GLASS CLASH REVEAL (vs_reveal / entering) */}
      {(stage === 'vs_reveal' || stage === 'entering') && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-3 min-h-0 py-1">
          {/* Subtle OLED radial gold & crimson clash aura (zero blur filter) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div
              className="absolute top-[30%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[240px] rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse, rgba(16, 185, 129, 0.16) 0%, transparent 68%)',
              }}
            />
            <div
              className="absolute top-[70%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[240px] rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse, rgba(244, 63, 94, 0.18) 0%, transparent 68%)',
              }}
            />
          </div>

          {/* Hero 72px Liquid Glass SVG Deploy Countdown Ring */}
          <div className="relative z-10 flex items-center justify-center shrink-0">
            <SculptedCountdownMedallion
              secondsLeft={clashSecondsLeft}
              totalSeconds={countdownSeconds}
            />
          </div>

          {/* Sleek Win-Odds Split Bar + Liquid Glass Profile Cards + Sculpted Center VS Crest */}
          <div className="relative z-10 w-full flex flex-col items-center gap-2.5 shrink-0">
            {/* Slim Two-Tone Horizontal Odds Bar directly above @SungJin's card */}
            <div className="w-full flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 px-0.5 tabular-nums">
                <span className="text-[11px] font-semibold text-[#34d399] truncate max-w-[120px]">
                  {player.username} {advantage.playerPct}%
                </span>
                <span
                  data-testid="clash-advantage-badge"
                  className={`rounded-full px-2.5 py-[2px] border text-[9px] font-bold uppercase tracking-[0.08em] whitespace-nowrap ${
                    advantage.side === 'player'
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-[#6ee7b7]'
                      : advantage.side === 'opponent'
                        ? 'bg-rose-500/15 border-rose-500/40 text-[#fda4af]'
                        : 'bg-white/[0.06] border-[#f5c451]/40 text-[#fde68a]'
                  }`}
                >
                  {advantage.side === 'player'
                    ? `${advantage.reason}`
                    : advantage.side === 'opponent'
                      ? `${advantage.reason}`
                      : 'Even Matchup'}
                </span>
                <span className="text-[11px] font-semibold text-[#fda4af]">
                  {advantage.opponentPct}%
                </span>
              </div>

              <div className="relative w-full h-[7px] rounded-full bg-white/[0.06] border border-white/[0.08] overflow-hidden flex">
                <div
                  data-testid="advantage-bar-player"
                  className="h-full"
                  style={{
                    width: `${advantage.playerPct}%`,
                    background:
                      'linear-gradient(90deg, #10b981 0%, #34d399 58%, #f5c451 100%)',
                  }}
                />
                <span
                  aria-hidden="true"
                  className="w-[1.5px] h-full bg-[#000000] shrink-0"
                />
                <div
                  data-testid="advantage-bar-opponent"
                  className="h-full flex-1"
                  style={{
                    background:
                      'linear-gradient(90deg, #fb7185 0%, #f43f5e 52%, #be123c 100%)',
                  }}
                />
              </div>
            </div>

            {/* Player .liquid-glass Card (emerald-gold rim accent) */}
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
                      onClick={() => {
                        triggerHaptic('light');
                        openQuickDeckEditor();
                      }}
                      className="liquid-glass-pill-gold rounded-full px-3 h-8 text-[10px] font-bold uppercase tracking-[0.06em] cursor-pointer whitespace-nowrap transition-transform duration-100 active:scale-95"
                    >
                      Edit ({equippedIdsSet.size}/5)
                    </button>
                  ) : undefined
                }
              />
            </div>

            {/* Sculpted 2.5D Metallic Crossed-Blades & Shield VS Crest */}
            <div className="relative z-20 -my-2 flex items-center justify-center">
              <SculptedVsClashCrest className="w-[100px] h-[80px]" />
            </div>

            {/* Opponent .liquid-glass Card (crimson-ruby rim accent) */}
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

          {/* Sleek Liquid Glass Stakes Pill */}
          <div className="liquid-glass-pill relative z-10 rounded-full px-4 py-1.5 text-[11px] font-semibold text-[#e5e5ea] tabular-nums shrink-0">
            1v1 Arena <span className="text-white/30">•</span>{' '}
            <span className="text-[#34d399]">Win +{winPreview} RP</span>{' '}
            <span className="text-white/30">•</span>{' '}
            <span className="text-[#fda4af]">Loss {lossPreview} RP</span>
          </div>

          {deckEditedDuringCountdown && (
            <p className="relative z-10 text-[10.5px] font-medium text-[#38bdf8] shrink-0">
              Deck updated — new loadout will deploy when Clash begins.
            </p>
          )}
        </div>
      )}

      {/* BOTTOM CONTROLS */}
      <div className="relative z-20 flex flex-col gap-2 shrink-0 pt-1">
        {matchPhaseAttr === 'searching' ? (
          <>
            {(isPractice || practicePanelOpen) && (
              <div className="liquid-glass rounded-[18px] px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {(['PASSIVE', 'EASY', 'MEDIUM'] as const).map((diff) => {
                    const selected = practiceDifficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        data-testid={`practice-diff-${diff.toLowerCase()}`}
                        onClick={() => {
                          triggerHaptic('light');
                          setPracticeDifficulty(diff);
                        }}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.06em] cursor-pointer transition-transform duration-100 active:scale-95 ${
                          selected
                            ? 'bg-[#f5c451] text-[#000000]'
                            : 'bg-white/[0.06] text-[#a1a1aa] border border-white/[0.12]'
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
                  onClick={() => {
                    triggerHaptic('medium');
                    handleEnterPracticeRoom();
                  }}
                  className="liquid-glass-pill rounded-full px-3 py-1.5 border-[#10b981]/45 text-[10.5px] font-semibold text-[#6ee7b7] cursor-pointer whitespace-nowrap transition-transform duration-100 active:scale-95"
                >
                  Enter Practice
                </button>
              </div>
            )}

            <button
              type="button"
              data-testid="cancel-matchmaking-btn"
              onClick={() => {
                triggerHaptic('light');
                handleCancelAll();
              }}
              className="rounded-full h-[48px] w-full text-[13px] font-semibold tracking-[0.05em] text-[#F85149] inline-flex items-center justify-center cursor-pointer transition-transform duration-100 active:scale-95"
              style={{
                background: 'rgba(248, 81, 73, 0.14)',
                backdropFilter: 'blur(20px) saturate(160%)',
                WebkitBackdropFilter: 'blur(20px) saturate(160%)',
                border: '1px solid rgba(248, 81, 73, 0.35)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 8px 20px rgba(0,0,0,0.35)',
              }}
            >
              Cancel Search
            </button>
          </>
        ) : (
          <div className="flex flex-col gap-1">
            <button
              type="button"
              data-testid="enter-clash-btn"
              disabled={selfReady || stage === 'entering'}
              onClick={() => {
                triggerHaptic('medium');
                handleReadyPress();
              }}
              className="btn-apple-primary btn-play-shimmer w-full h-[48px] rounded-full text-[13px] font-bold uppercase tracking-[0.1em] cursor-pointer disabled:opacity-65 transition-transform duration-100 active:scale-95"
            >
              {selfReady
                ? oppReady
                  ? 'STARTING CLASH…'
                  : `WAITING FOR OPPONENT (${clashSecondsLeft}s)`
                : oppReady
                  ? `OPPONENT READY • START (${clashSecondsLeft}s)`
                  : `START (${clashSecondsLeft}s)`}
            </button>
            <p className="text-center text-[10px] font-medium text-[#8e8e93]">
              Match locked — both players enter Arena together when ready.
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
