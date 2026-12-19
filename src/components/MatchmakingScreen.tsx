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
import {
  CloseRuneIcon,
  PlayerMascotPortraitSvg,
  RankCrestShield,
  VexBossCrestSvg,
} from '../icons';
import { CardVectorIllustration } from './CardIllustrations';
import { RpgCard } from './RpgCard';
import { ShockwaveBurst } from './ShockwaveFx';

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
  return `No real opponents nearby — matching equal-rank Gate Bot (${botName}).`;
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
 * Pure 2D carved dark temple floor rings (thick solid beveled arcs with cast shadow, zero thin wireframes).
 */
const CarvedTempleFloorRings: React.FC<{ tone: 'gate' | 'clash'; className?: string }> = React.memo(
  ({ tone, className = '' }) => {
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const leftStop = tone === 'clash' ? '#3DDC97' : '#3DDC97';
    const rightStop = tone === 'clash' ? '#F26B7A' : '#F26B7A';
    return (
      <svg
        viewBox="0 0 380 280"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none ${className}`}
      >
        <defs>
          <linearGradient id={`tf-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={leftStop} stopOpacity="0.4" />
            <stop offset="50%" stopColor="#F5B94A" stopOpacity="0.48" />
            <stop offset="100%" stopColor={rightStop} stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id={`tf-bevel-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFD479" stopOpacity="0.34" />
            <stop offset="50%" stopColor="#6E5238" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#141117" stopOpacity="0.72" />
          </linearGradient>
          <radialGradient id={`tf-well-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5B94A" stopOpacity="0.18" />
            <stop offset="48%" stopColor="#F26B7A" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#141117" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="190" cy="144" rx="176" ry="118" fill={`url(#tf-well-${uid})`} />
        {/* Cast shadow under outer temple ring */}
        <ellipse cx="190" cy="149" rx="164" ry="100" stroke="#100C14" strokeOpacity="0.78" strokeWidth="10" />
        {/* Outer thick solid beveled ring */}
        <ellipse cx="190" cy="144" rx="164" ry="100" stroke={`url(#tf-bevel-${uid})`} strokeWidth="8" />
        <path
          d="M 48 112 A 164 100 0 0 1 332 112"
          stroke={`url(#tf-rim-${uid})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Mid thick beveled ring */}
        <ellipse cx="190" cy="147" rx="124" ry="74" stroke="#100C14" strokeOpacity="0.68" strokeWidth="8" />
        <ellipse cx="190" cy="144" rx="124" ry="74" stroke="#B8A9C9" strokeOpacity="0.22" strokeWidth="6" />
        {/* Inner basin ring */}
        <ellipse cx="190" cy="146" rx="82" ry="48" stroke="#100C14" strokeOpacity="0.75" strokeWidth="7" />
        <ellipse cx="190" cy="144" rx="82" ry="48" stroke="#F5B94A" strokeOpacity="0.32" strokeWidth="4.5" />
        {/* Carved compass wedges */}
        <polygon points="186,40 194,40 192,54 188,54" fill="#FFD479" fillOpacity="0.36" />
        <polygon points="186,248 194,248 192,234 188,234" fill="#FFD479" fillOpacity="0.3" />
        <polygon points="22,140 40,141 40,147 22,148" fill="#3DDC97" fillOpacity="0.42" />
        <polygon points="358,140 340,141 340,147 358,148" fill="#F26B7A" fillOpacity="0.42" />
      </svg>
    );
  },
);

/**
 * Heavy sculpted avatar circle with real HTTPS Telegram photo_url + fallback mascot portrait.
 * Keeps RankCrestShield separate beside the name!
 */
const AvatarFrame: React.FC<{
  side: 'player' | 'opponent';
  isBot?: boolean;
  photoUrl?: string | null;
  sizeClass: string;
  accent: string;
}> = ({ side, isBot = false, photoUrl, sizeClass, accent }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safePhoto = side === 'player' && !imgFailed ? photoUrl : null;

  return (
    <div
      className={`shrink-0 relative ${sizeClass} rounded-full overflow-hidden flex items-center justify-center`}
      style={{
        background:
          side === 'player'
            ? 'radial-gradient(circle at 32% 28%, #229265 0%, #1C2728 76%)'
            : 'radial-gradient(circle at 32% 28%, #B83A4E 0%, #2A1924 76%)',
        border: `2px solid ${accent}`,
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
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1 right-1 h-[34%] rounded-full"
        style={{
          background: 'linear-gradient(180deg, rgba(255,246,233,0.34) 0%, transparent 100%)',
        }}
      />
    </div>
  );
};

/**
 * Pure 2D sculpted curved crescent profile slab (two sharp tips, wet specular rim, real avatar + separate Rank Crest).
 */
const CrescentProfileBadge: React.FC<{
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
  avatarUrl,
  isBot = false,
  difficulty,
  advantaged = false,
  disadvantaged = false,
  compact = false,
  showReflection = false,
  className = '',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const isPlayer = side === 'player';
  const rankTitle = getRankTierInfo(rank).title;
  const accent = isPlayer ? '#3DDC97' : '#F26B7A';
  const accentSoft = isPlayer ? '#6BCBEF' : '#FFD479';

  const badgeInner = (
    <div
      className={`relative flex items-center ${compact ? 'w-[162px] h-[50px]' : 'w-[206px] h-[66px]'} ${
        disadvantaged ? 'opacity-82 scale-[0.94]' : 'opacity-100'
      }`}
    >
      {/* Solid cast shadow polygon behind slab */}
      <svg
        viewBox="0 0 226 76"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={`cb-bg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isPlayer ? '#1E3436' : '#3C202D'} stopOpacity="0.98" />
            <stop offset="52%" stopColor={isPlayer ? '#231C2A' : '#261924'} stopOpacity="0.98" />
            <stop offset="100%" stopColor="#1A1420" stopOpacity="1" />
          </linearGradient>
          <linearGradient id={`cb-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accent} stopOpacity="1" />
            <stop offset="50%" stopColor="#FFD479" stopOpacity="0.88" />
            <stop offset="100%" stopColor={isPlayer ? '#2ABF84' : '#F26B7A'} stopOpacity="0.58" />
          </linearGradient>
        </defs>
        {isPlayer ? (
          <>
            <path
              d="M5,42 Q19,9 131,9 L220,17 Q192,29 192,42 Q192,55 220,67 L131,74 Q19,74 5,42 Z"
              fill="#100C14"
              fillOpacity="0.92"
            />
            <path
              d="M2,37 Q16,4 128,4 L218,12 Q190,24 190,37 Q190,50 218,62 L128,70 Q16,70 2,37 Z"
              fill={`url(#cb-bg-${uid})`}
              stroke={`url(#cb-rim-${uid})`}
              strokeWidth="2.1"
            />
            <path
              d="M14,27 Q44,8 128,8 L196,14"
              fill="none"
              stroke="#FFF6E9"
              strokeOpacity="0.48"
              strokeWidth="1.4"
            />
          </>
        ) : (
          <>
            <path
              d="M221,42 Q207,9 95,9 L6,17 Q34,29 34,42 Q34,55 6,67 L95,74 Q207,74 221,42 Z"
              fill="#100C14"
              fillOpacity="0.92"
            />
            <path
              d="M224,37 Q210,4 98,4 L8,12 Q36,24 36,37 Q36,50 8,62 L98,70 Q210,70 224,37 Z"
              fill={`url(#cb-bg-${uid})`}
              stroke={`url(#cb-rim-${uid})`}
              strokeWidth="2.1"
            />
            <path
              d="M212,27 Q182,8 98,8 L30,14"
              fill="none"
              stroke="#FFF6E9"
              strokeOpacity="0.48"
              strokeWidth="1.4"
            />
          </>
        )}
      </svg>

      {/* Tiny advantage crown */}
      {advantaged && !compact && (
        <svg
          viewBox="0 0 24 16"
          aria-hidden="true"
          className={`pointer-events-none absolute -top-3 ${isPlayer ? 'left-4' : 'right-4'} w-5.5 h-3.5 z-20`}
        >
          <polygon points="2,14 4,4 9,9 12,2 15,9 20,4 22,14" fill="#FFD479" stroke="#8B511D" strokeWidth="1.4" />
          <circle cx="12" cy="4" r="1.4" fill="#FFF6E9" />
        </svg>
      )}

      {/* Content */}
      <div
        className={`relative z-10 flex items-center gap-1.5 w-full ${
          isPlayer ? 'pl-2.5 pr-6' : 'pl-6 pr-2.5 flex-row-reverse text-right'
        }`}
      >
        <AvatarFrame
          side={side}
          isBot={isBot}
          photoUrl={avatarUrl}
          sizeClass={compact ? 'w-8 h-8' : 'w-10.5 h-10.5'}
          accent={accent}
        />

        <div className="min-w-0 flex-1">
          <div className={`flex items-center gap-1 ${isPlayer ? '' : 'justify-end'}`}>
            <span
              className={`${compact ? 'text-[9.5px]' : 'text-[11.5px]'} font-black text-[#FFF6E9] truncate leading-none`}
            >
              {name}
            </span>
            <RankCrestShield rank={rank} className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
            {isBot && (
              <span className="shrink-0 rounded px-1 py-[1px] bg-[#5A3A12] border border-[#F5B94A]/85 text-[6px] font-black text-[#FFD479] uppercase">
                BOT
              </span>
            )}
          </div>
          <p
            className={`${compact ? 'text-[7px]' : 'text-[8px]'} font-bold text-[#B8A9C9] truncate mt-0.5 tabular-nums leading-tight`}
          >
            {compact ? `${rank}-Rank • ${rp} RP` : `${rankTitle} • ${rp} RP`}
          </p>
          <p
            className={`${compact ? 'text-[6.8px]' : 'text-[7.5px]'} font-extrabold truncate leading-tight tabular-nums`}
            style={{ color: accentSoft }}
          >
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
          className="pointer-events-none select-none opacity-20 -mt-1"
          style={{ transform: 'scaleY(-0.38)' }}
        >
          {badgeInner}
        </div>
      )}
    </div>
  );
};

/**
 * Warm collectible specular highlight overlay (cream rim, upper-third gloss polygon,
 * warm bloom, and 2 crisp specular droplets). ZERO blur/backdrop-filter.
 */
const LiquidGlassSheen: React.FC<{ accent?: 'cyan' | 'gold' | 'crimson' }> = React.memo(
  ({ accent = 'cyan' }) => {
    const rimTint =
      accent === 'gold'
        ? 'rgba(245, 185, 74, 0.36)'
        : accent === 'crimson'
          ? 'rgba(242, 107, 122, 0.36)'
          : 'rgba(61, 220, 151, 0.36)';
    const causticColor =
      accent === 'gold' ? '#F5B94A' : accent === 'crimson' ? '#F26B7A' : '#3DDC97';
    return (
      <>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-2 right-10 h-[3px] rounded-full"
          style={{
            background: `linear-gradient(90deg, rgba(255,246,233,0.72) 0%, ${rimTint} 68%, transparent 100%)`,
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[2px] left-1.5 right-1.5 h-[30%] rounded-t-[inherit] opacity-30"
          style={{
            background: 'linear-gradient(180deg, rgba(255,246,233,0.24) 0%, transparent 100%)',
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 right-4 w-20 h-6 rounded-full opacity-22"
          style={{
            background: `radial-gradient(ellipse, ${causticColor} 0%, transparent 72%)`,
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[5px] left-3 w-1.5 h-[3px] rounded-full bg-[#FFF6E9]/80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[7px] left-5.5 w-[3px] h-[3px] rounded-full bg-[#FFD479]/85"
        />
      </>
    );
  },
);

/**
 * Heavy carved stone arena floor rings (2 thick beveled stone bands with cast shadows, NO thin wireframes)
 * plus 2 thick carved floor energy channels connecting player & opponent totems toward the center Gate Core.
 */
const ArenaTotemFloorRings: React.FC<{ isMatched: boolean; isBot: boolean; className?: string }> =
  React.memo(({ isMatched, isBot, className = '' }) => {
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const rightAccent = isMatched ? (isBot ? '#F5B94A' : '#F26B7A') : '#B8A9C9';
    return (
      <svg
        viewBox="0 0 380 260"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none ${className}`}
      >
        <defs>
          <linearGradient id={`atf-stone-a-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6BCBEF" stopOpacity="0.4" />
            <stop offset="45%" stopColor="#4A3B58" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#141117" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id={`atf-stone-b-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3DDC97" stopOpacity="0.42" />
            <stop offset="50%" stopColor="#F5B94A" stopOpacity="0.48" />
            <stop offset="100%" stopColor={rightAccent} stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id={`atf-ch-l-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6BCBEF" stopOpacity="0.92" />
            <stop offset="65%" stopColor="#3DDC97" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#F5B94A" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id={`atf-ch-r-${uid}`} x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={rightAccent} stopOpacity={isMatched ? '0.92' : '0.42'} />
            <stop offset="65%" stopColor={isMatched ? '#F26B7A' : '#4A3B58'} stopOpacity="0.58" />
            <stop offset="100%" stopColor="#F5B94A" stopOpacity="0.86" />
          </linearGradient>
        </defs>

        {/* Cast shadow under outer carved floor band */}
        <ellipse cx="190" cy="176" rx="170" ry="62" stroke="#100C14" strokeOpacity="0.92" strokeWidth="14" />
        {/* Outer thick beveled warm stone floor band */}
        <ellipse cx="190" cy="170" rx="170" ry="62" stroke={`url(#atf-stone-a-${uid})`} strokeWidth="11" />
        <path
          d="M 38 148 A 170 62 0 0 1 342 148"
          stroke="#FFF6E9"
          strokeOpacity="0.34"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Inner thick beveled arena ring */}
        <ellipse cx="190" cy="175" rx="118" ry="42" stroke="#100C14" strokeOpacity="0.88" strokeWidth="12" />
        <ellipse cx="190" cy="170" rx="118" ry="42" stroke={`url(#atf-stone-b-${uid})`} strokeWidth="9" />

        {/* Left thick energy channel connecting Player Totem base -> Center Core */}
        <polygon points="56,164 160,136 164,148 58,178" fill="#100C14" />
        <polygon
          points="59,167 159,139 161,145 60,174"
          fill={`url(#atf-ch-l-${uid})`}
          fillOpacity="0.86"
        />
        <polygon points="94,158 124,150 126,154 95,162" fill="#FFF6E9" fillOpacity="0.65" />

        {/* Right thick energy channel connecting Opponent Totem base -> Center Core */}
        <polygon points="324,164 220,136 216,148 322,178" fill="#100C14" />
        <polygon
          points="321,167 221,139 219,145 320,174"
          fill={`url(#atf-ch-r-${uid})`}
          fillOpacity={isMatched ? '0.9' : '0.45'}
        />
        <polygon points="286,158 256,150 254,154 285,162" fill="#FFD479" fillOpacity={isMatched ? '0.72' : '0.28'} />

        {/* Pedestal base sockets under Left & Right totems */}
        <ellipse cx="64" cy="174" rx="46" ry="16" fill="#141117" stroke="#3DDC97" strokeOpacity="0.52" strokeWidth="3.5" />
        <ellipse cx="316" cy="174" rx="46" ry="16" fill="#141117" stroke={rightAccent} strokeOpacity={isMatched ? '0.72' : '0.36'} strokeWidth="3.5" />
      </svg>
    );
  });

/**
 * 2 staggered thick tapered filled-gradient elliptical ripple waves (scaleX 1.2, scaleY 0.8),
 * expanding across the arena floor from the active player totem base (<=500ms fade then unmount).
 */
const TotemFloorRippleGroup: React.FC<{
  burstKey: number;
}> = React.memo(({ burstKey }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute left-[17%] bottom-[16px] -translate-x-1/2 flex items-center justify-center z-5"
    >
      <div
        className="relative w-[176px] h-[112px] flex items-center justify-center"
        style={{ transform: 'scaleX(1.2) scaleY(0.8)' }}
      >
        {[1, 2].map((ringIdx) => (
          <svg
            key={ringIdx}
            viewBox="0 0 180 116"
            className={`absolute inset-0 w-full h-full overflow-visible animate-totem-ripple-${ringIdx}`}
          >
            <defs>
              <radialGradient id={`tfr-band-${uid}-${ringIdx}`} cx="50%" cy="50%" r="50%">
                <stop offset="52%" stopColor="#FFF6E9" stopOpacity="0.94" />
                <stop offset="70%" stopColor="#6BCBEF" stopOpacity="0.8" />
                <stop offset="86%" stopColor="#3DDC97" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#1A5C43" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Dark bottom-right shadow lip */}
            <path
              d="M90,18 A72,40 0 1,0 89.9,18 Z M90,30 A58,29 0 1,1 90.1,30 Z"
              fillRule="evenodd"
              fill="#100C14"
              fillOpacity="0.68"
              transform="translate(2,3)"
            />
            {/* Thick tapered filled-gradient elliptical annulus */}
            <path
              d="M90,16 A74,42 0 1,0 89.9,16 Z M90,29 A58,29 0 1,1 90.1,29 Z"
              fillRule="evenodd"
              fill={`url(#tfr-band-${uid}-${ringIdx})`}
            />
            {/* Top-left bright specular arc */}
            <path
              d="M28,54 A64,34 0 0,1 94,22"
              fill="none"
              stroke="#FFF6E9"
              strokeOpacity="0.82"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* 4 small solid fleck shapes */}
            <polygon points="34,30 39,28 37,34" fill="#FFF6E9" />
            <polygon points="146,36 151,34 148,40" fill="#6BCBEF" />
            <polygon points="28,84 33,81 31,87" fill="#3DDC97" />
            <polygon points="142,88 147,85 145,91" fill="#FFD479" />
          </svg>
        ))}
      </div>
    </div>
  );
});

/**
 * Center Arena Molten-Gold / Warm Cocoa Gate Core Medallion + Thick Clockwise 10s Conduit Ring.
 * Uses static tick runes + 1/s GPU half-clip clockwise fill + ONE core pulse wrapper + ONE rotating shard ring.
 */
const GateCoreConduit: React.FC<{
  secondsLeft: number;
  totalSeconds: number;
  is2v2: boolean;
  isMatched: boolean;
}> = React.memo(({ secondsLeft, totalSeconds, is2v2, isMatched }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const progress = Math.max(
    0,
    Math.min(1, 1 - secondsLeft / Math.max(1, totalSeconds)),
  );
  const deg = isMatched ? 360 : progress * 360;
  const rightDeg = Math.min(180, deg);
  const leftDeg = Math.max(0, deg - 180);

  return (
    <div className="relative w-[96px] h-[112px] flex flex-col items-center justify-center shrink-0">
      {/* 5 Faceted Gem/Rune Shards with Glow Trails on ONE Rotating Group */}
      <div
        aria-hidden="true"
        className={`${isMatched ? '' : 'animate-totem-shard-spin'} pointer-events-none absolute top-[2px] w-[104px] h-[104px] z-10`}
      >
        <svg viewBox="0 0 110 110" className="w-full h-full overflow-visible">
          <polygon points="48,9 55,4 55,9" fill="#F5B94A" fillOpacity="0.45" />
          <polygon points="55,1 59,7 55,13 51,7" fill="#F5B94A" stroke="#5A3A12" strokeWidth="1" />

          <polygon points="94,30 100,37 94,36" fill="#6BCBEF" fillOpacity="0.45" />
          <polygon points="103,38 97,44 92,39 98,33" fill="#6BCBEF" stroke="#1D4D68" strokeWidth="1" />

          <polygon points="92,86 86,93 84,88" fill="#F26B7A" fillOpacity="0.45" />
          <polygon points="88,95 82,89 77,94 83,100" fill="#F26B7A" stroke="#6E2233" strokeWidth="1" />

          <polygon points="22,88 16,82 22,82" fill="#FFD479" fillOpacity="0.45" />
          <polygon points="15,84 21,78 26,83 20,89" fill="#FFD479" stroke="#5A3A12" strokeWidth="1" />

          <polygon points="14,34 20,27 22,32" fill="#3DDC97" fillOpacity="0.45" />
          <polygon points="13,34 19,40 24,35 18,29" fill="#3DDC97" stroke="#1A5C43" strokeWidth="1" />
        </svg>
      </div>

      {/* Warm Cocoa 10s Conduit Ring */}
      <div
        className="relative w-[88px] h-[88px] rounded-full flex items-center justify-center"
        style={{
          background: 'radial-gradient(circle at 35% 30%, #342840 0%, #231C2A 74%, #141117 100%)',
          border: '2px solid rgba(255, 212, 121, 0.58)',
          boxShadow: 'inset 0 2px 0 rgba(255,246,233,0.28), 0 6px 0 #100C14',
        }}
      >
        {/* Recessed dark conduit trough */}
        <div className="pointer-events-none absolute inset-[5px] rounded-full border-[7px] border-[#141117]/92" />

        {/* Clockwise molten-gold fill: right half (GPU rotate only, updated 1/s) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[5px] overflow-hidden"
          style={{ clipPath: 'inset(0 0 0 50%)' }}
        >
          <div
            className="w-full h-full rounded-full border-[7px]"
            style={{
              borderColor: '#F5B94A #FFD479 transparent transparent',
              transform: `rotate(${rightDeg - 135}deg)`,
              transition: 'transform 0.35s linear',
            }}
          />
        </div>

        {/* Clockwise molten-gold fill: left half */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[5px] overflow-hidden"
          style={{ clipPath: 'inset(0 50% 0 0)' }}
        >
          <div
            className="w-full h-full rounded-full border-[7px]"
            style={{
              borderColor: 'transparent transparent #F5B94A #FFD479',
              transform: `rotate(${leftDeg - 135}deg)`,
              transition: 'transform 0.35s linear',
            }}
          />
        </div>

        {/* Meniscus tip + inner bubbles + rune tick ring */}
        <svg viewBox="0 0 88 88" aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full">
          {/* 4 rune tick marks around conduit */}
          <rect x="42.5" y="4" width="3" height="6" rx="1" fill="#141117" />
          <rect x="42.5" y="78" width="3" height="6" rx="1" fill="#141117" />
          <rect x="4" y="42.5" width="6" height="3" rx="1" fill="#141117" />
          <rect x="78" y="42.5" width="6" height="3" rx="1" fill="#141117" />
          {/* Inner specular arc + droplet glints */}
          <path d="M22 24 A34 34 0 0 1 64 20" stroke="#FFF6E9" strokeOpacity="0.62" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <circle cx="58" cy="14" r="1.5" fill="#FFF6E9" />
          <circle cx="72" cy="30" r="1.2" fill="#FFD479" />
          {/* Meniscus tip marker rotating with progress */}
          <g transform={`rotate(${deg} 44 44)`}>
            <circle cx="44" cy="9" r="4" fill="#FFF6E9" stroke="#F5B94A" strokeWidth="1.6" />
          </g>
        </svg>

        {/* Sculpted Warm Gold Octagonal Gate Core Medallion (ONE pulsing wrapper while searching) */}
        <div
          className={`${isMatched ? '' : 'animate-gate-core-pulse'} relative z-10 w-[52px] h-[52px] flex items-center justify-center`}
        >
          <svg viewBox="0 0 60 60" aria-hidden="true" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`gc-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF6E9" />
                <stop offset="32%" stopColor="#F5B94A" />
                <stop offset="68%" stopColor="#F26B7A" />
                <stop offset="100%" stopColor="#5A3A12" />
              </linearGradient>
              <radialGradient id={`gc-well-${uid}`} cx="38%" cy="32%" r="68%">
                <stop offset="0%" stopColor={is2v2 ? '#6BCBEF' : '#FFD479'} />
                <stop offset="42%" stopColor={is2v2 ? '#229265' : '#D88B28'} />
                <stop offset="100%" stopColor="#231C2A" />
              </radialGradient>
            </defs>
            <polygon points="20,6 40,6 54,20 54,40 40,54 20,54 6,40 6,20" fill="#100C14" transform="translate(1,3)" />
            <polygon
              points="20,5 40,5 55,20 55,40 40,55 20,55 5,40 5,20"
              fill={`url(#gc-well-${uid})`}
              stroke={`url(#gc-rim-${uid})`}
              strokeWidth="3.2"
            />
            {/* Carved rune notches on octagon */}
            <polygon points="28,5 32,5 31,11 29,11" fill="#3B230D" />
            <polygon points="28,55 32,55 31,49 29,49" fill="#3B230D" />
            <polygon points="5,28 5,32 11,31 11,29" fill="#3B230D" />
            <polygon points="55,28 55,32 49,31 49,29" fill="#3B230D" />
            {/* Inner faceted gem + top-left crescent specular */}
            <polygon points="30,17 41,30 30,43 19,30" fill="#FFF6E9" fillOpacity="0.32" stroke="#FFD479" strokeWidth="1.6" />
            <circle cx="30" cy="30" r="4.5" fill="#FFF6E9" />
            <path d="M14 23 L22 12 L34 12" stroke="#FFF6E9" strokeOpacity="0.68" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </svg>
        </div>
      </div>

      {/* Tabular numeric fallback countdown pill */}
      <div
        data-testid="gate-fallback-timer-pill"
        className="relative z-20 -mt-2 rounded-full px-2.5 py-[2px] text-[9.5px] font-black tabular-nums text-[#FFD479]"
        style={{
          background: 'linear-gradient(180deg, #33273D 0%, #1A1420 100%)',
          border: '1.5px solid #F5B94A',
          boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.38), 0 3px 0 #100C14',
        }}
      >
        {isMatched ? 'LOCKED' : `${secondsLeft}s`}
      </div>
    </div>
  );
});

/**
 * Left Player Carved Emerald-Gold Totem Pillar (~60% viewport height).
 * Static details grouped in single <g> layers; outer wrapper animates gently or leans on match.
 */
const PlayerTotemPillar: React.FC<{
  name: string;
  rank: PlayerRank;
  rp: number;
  wins: number;
  losses: number;
  avatarUrl?: string | null;
  leaning: boolean;
}> = React.memo(({ name, rank, rp, wins, losses, avatarUrl, leaning }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rankTitle = getRankTierInfo(rank).title;

  return (
    <div
      data-testid="player-totem"
      className={`relative w-[134px] h-[314px] flex flex-col items-center justify-end shrink-0 ${
        leaning ? 'animate-totem-player-lean' : 'animate-totem-player-breathe'
      }`}
    >
      {/* Solid motion trail during clash lean-in */}
      {leaning && (
        <svg viewBox="0 0 134 314" aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full -z-10">
          <polygon points="10,48 48,48 26,286 2,286" fill="#6BCBEF" fillOpacity="0.22" />
          <polygon points="18,90 54,90 36,280 12,280" fill="#3DDC97" fillOpacity="0.18" />
        </svg>
      )}

      <svg viewBox="0 0 138 320" aria-hidden="true" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`pt-stone-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#265446" />
            <stop offset="45%" stopColor="#1D3634" />
            <stop offset="100%" stopColor="#161D22" />
          </linearGradient>
          <linearGradient id={`pt-bevel-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="42%" stopColor="#3DDC97" />
            <stop offset="100%" stopColor="#1A4D39" />
          </linearGradient>
          <linearGradient id={`pt-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="45%" stopColor="#F5B94A" />
            <stop offset="100%" stopColor="#8B511D" />
          </linearGradient>
          <radialGradient id={`pt-gem-${uid}`} cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="32%" stopColor="#6BCBEF" />
            <stop offset="78%" stopColor="#3DDC97" />
            <stop offset="100%" stopColor="#1A4D39" />
          </radialGradient>
        </defs>

        {/* Solid down-right cast floor shadow */}
        <polygon points="48,292 126,286 134,306 34,312" fill="#100C14" fillOpacity="0.90" />

        {/* Static Grouped Totem Body + Crown + Runes */}
        <g>
          {/* 3 rising ember shards near crown (static inside totem breathe wrapper) */}
          <polygon points="42,10 46,18 42,24 38,18" fill="#6BCBEF" stroke="#1D4D68" strokeWidth="1" />
          <polygon points="94,14 98,21 94,26 90,21" fill="#F5B94A" stroke="#5A3A12" strokeWidth="1" />
          <polygon points="69,2 73,9 69,14 65,9" fill="#FFD479" />

          {/* Floating gold ring crown */}
          <ellipse cx="69" cy="27" rx="30" ry="9" fill="none" stroke="#100C14" strokeWidth="7" transform="translate(1,3)" />
          <ellipse cx="69" cy="25" rx="30" ry="9" fill="none" stroke={`url(#pt-gold-${uid})`} strokeWidth="5.5" />
          <path d="M44 21 A30 9 0 0 1 88 18" stroke="#FFF6E9" strokeWidth="1.8" strokeLinecap="round" fill="none" />

          {/* Upper Stepped Totem Crown Cap */}
          <polygon points="28,44 110,44 102,64 36,64" fill={`url(#pt-stone-${uid})`} stroke={`url(#pt-bevel-${uid})`} strokeWidth="2.4" />
          <polygon points="28,44 110,44 106,49 32,49" fill="#FFF6E9" fillOpacity="0.45" />

          {/* Main Stepped Pillar Torso */}
          <polygon
            points="22,64 116,64 112,188 104,228 34,228 26,188"
            fill={`url(#pt-stone-${uid})`}
            stroke={`url(#pt-bevel-${uid})`}
            strokeWidth="2.6"
          />
          {/* Right-side dark cel-shade bounce */}
          <polygon points="92,66 114,66 110,188 102,226 86,226" fill="#100C14" fillOpacity="0.52" />
          {/* Crisp top-left 1.8px cream-mint specular rim */}
          <polyline points="24,186 24,66 108,66" fill="none" stroke="#FFF6E9" strokeOpacity="0.68" strokeWidth="1.8" />

          {/* Thick Carved Inlaid Gold Rune Channels */}
          <polygon points="32,76 41,76 41,116 32,126" fill="#141117" />
          <polygon points="34,78 39,78 39,114 34,122" fill={`url(#pt-gold-${uid})`} />
          <polygon points="97,76 106,76 106,126 97,116" fill="#141117" />
          <polygon points="99,78 104,78 104,122 99,114" fill={`url(#pt-gold-${uid})`} />

          <polygon points="34,154 44,162 44,210 35,204" fill="#141117" />
          <polygon points="36,158 42,164 42,206 37,201" fill="#6BCBEF" fillOpacity="0.88" />
          <polygon points="104,154 94,162 94,210 103,204" fill="#141117" />
          <polygon points="102,158 96,164 96,206 101,201" fill="#3DDC97" fillOpacity="0.88" />

          {/* Glowing Mint Core Crystal in Chest */}
          <polygon points="69,144 87,168 69,192 51,168" fill="#141117" stroke={`url(#pt-gold-${uid})`} strokeWidth="3" />
          <polygon points="69,149 82,168 69,187 56,168" fill={`url(#pt-gem-${uid})`} />
          <polygon points="69,153 75,166 69,173 61,166" fill="#FFF6E9" fillOpacity="0.72" />

          {/* Carved Stepped Pedestal Base */}
          <polygon points="16,228 122,228 128,254 10,254" fill="#1F2E2C" stroke={`url(#pt-bevel-${uid})`} strokeWidth="2.4" />
          <polygon points="8,254 130,254 124,302 14,302" fill="#1A1420" stroke={`url(#pt-gold-${uid})`} strokeWidth="2.2" />
          <line x1="12" y1="256" x2="124" y2="256" stroke="#3DDC97" strokeOpacity="0.6" strokeWidth="1.5" />
        </g>
      </svg>

      {/* Inlaid Upper Sculpted Avatar Medallion (Real Telegram Photo + Fallback Mascot) */}
      <div
        className="absolute top-[52px] left-1/2 -translate-x-1/2 rounded-full p-[3px]"
        style={{
          background: 'linear-gradient(145deg, #FFF6E9 0%, #F5B94A 45%, #8B511D 100%)',
          boxShadow: '0 5px 0 #100C14',
        }}
      >
        <AvatarFrame
          side="player"
          photoUrl={avatarUrl}
          sizeClass="w-[54px] h-[54px]"
          accent="#3DDC97"
        />
      </div>

      {/* Carved Pillar Base Nameplate + Separate Rank Crest Medallion + 2 Clean Stat Lines */}
      <div className="absolute bottom-[19px] inset-x-2 flex flex-col items-center text-center pointer-events-none">
        <div className="flex items-center justify-center gap-1 w-full px-1">
          <span
            className="shrink-0 w-[18px] h-[18px] rounded-full flex items-center justify-center"
            style={{
              background: 'radial-gradient(circle at 35% 30%, #5A3A12 0%, #231C2A 100%)',
              border: '1.4px solid #F5B94A',
              boxShadow: '0 2px 0 #100C14',
            }}
          >
            <RankCrestShield rank={rank} className="w-[13px] h-[13px]" />
          </span>
          <span
            className="text-[11px] font-black text-[#FFF6E9] truncate leading-none"
            style={{ textShadow: '0 2px 0 #100C14' }}
          >
            {name}
          </span>
        </div>
        <p className="text-[7.2px] font-extrabold text-[#FFF6E9]/85 truncate w-full mt-1 tabular-nums leading-tight">
          {rankTitle} • {rp} RP
        </p>
        <p className="text-[7.2px] font-black text-[#3DDC97] truncate w-full tabular-nums leading-tight">
          {wins}W • {losses}L
        </p>
      </div>
    </div>
  );
});

/**
 * Right Opponent Totem Pillar:
 * - dormant searching: warm plum-cocoa stone silhouette, muted lavender rim, unlit socket, swaying ±0.8deg.
 * - erupt_player: erupts upward with coral crystal flare, floating crown, avatar overshoot bounce.
 * - erupt_bot (10s fallback): reshapes into bronze-gold Gate Construct totem with stamped BOT seal medallion + equal-rank crest.
 */
const OpponentTotemPillar: React.FC<{
  erupted: boolean;
  isBot: boolean;
  name: string;
  rank: PlayerRank;
  rp: number;
  wins: number;
  losses: number;
}> = React.memo(({ erupted, isBot, name, rank, rp, wins, losses }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rankTitle = getRankTierInfo(rank).title;
  const botConstruct = erupted && isBot;

  const rimColor = !erupted ? '#B8A9C9' : botConstruct ? '#F5B94A' : '#F26B7A';
  const rimHighlight = !erupted ? '#FFF6E9' : botConstruct ? '#FFF6E9' : '#FF8FA3';
  const stoneTop = !erupted ? '#2C2336' : botConstruct ? '#5E3D1C' : '#5B2433';
  const stoneMid = !erupted ? '#231C2A' : botConstruct ? '#3B2514' : '#3A1A25';
  const stoneBot = !erupted ? '#1A1420' : botConstruct ? '#231710' : '#211319';

  return (
    <div
      data-testid="opponent-totem"
      className={`relative w-[134px] h-[314px] flex flex-col items-center justify-end shrink-0 ${
        erupted ? 'animate-totem-opp-erupt' : 'animate-totem-opp-sway'
      }`}
    >
      {/* Solid motion trail on eruption lean-in */}
      {erupted && (
        <svg viewBox="0 0 134 314" aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full -z-10">
          <polygon points="86,48 124,48 132,286 108,286" fill={botConstruct ? '#F5B94A' : '#F26B7A'} fillOpacity="0.24" />
          <polygon points="80,90 116,90 122,280 98,280" fill={botConstruct ? '#FFD479' : '#FF8FA3'} fillOpacity="0.18" />
        </svg>
      )}

      <svg viewBox="0 0 138 320" aria-hidden="true" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`ot-stone-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stoneTop} />
            <stop offset="48%" stopColor={stoneMid} />
            <stop offset="100%" stopColor={stoneBot} />
          </linearGradient>
          <linearGradient id={`ot-bevel-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={rimHighlight} stopOpacity={erupted ? '0.96' : '0.45'} />
            <stop offset="46%" stopColor={rimColor} stopOpacity={erupted ? '0.92' : '0.38'} />
            <stop offset="100%" stopColor="#141117" />
          </linearGradient>
          <radialGradient id={`ot-core-${uid}`} cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#FFF6E9" />
            <stop offset="30%" stopColor={botConstruct ? '#FFD479' : '#FF8FA3'} />
            <stop offset="76%" stopColor={botConstruct ? '#D88B28' : '#F26B7A'} />
            <stop offset="100%" stopColor="#2A141C" />
          </radialGradient>
        </defs>

        {/* Heavy down-right floor cast shadow */}
        <polygon points="44,292 128,284 138,308 32,314" fill="#100C14" fillOpacity="0.94" />

        <g>
          {/* Floating ring crown */}
          {erupted ? (
            <>
              <polygon points="42,10 46,18 42,24 38,18" fill={botConstruct ? '#FFD479' : '#F26B7A'} />
              <polygon points="94,14 98,21 94,26 90,21" fill="#FFF6E9" />
              <ellipse cx="69" cy="27" rx="30" ry="9" fill="none" stroke="#100C14" strokeWidth="7" transform="translate(1,3)" />
              <ellipse cx="69" cy="25" rx="30" ry="9" fill="none" stroke={botConstruct ? '#F5B94A' : '#F26B7A'} strokeWidth="5.5" />
            </>
          ) : (
            <>
              <polygon points="44,20 48,24 44,28 40,24" fill="#B8A9C9" fillOpacity="0.52" />
              <polygon points="96,24 100,27 96,31 92,27" fill="#FFD479" fillOpacity="0.48" />
              <path d="M44 30 A28 8 0 0 1 65 23" stroke="#B8A9C9" strokeOpacity="0.42" strokeWidth="4.5" strokeLinecap="round" fill="none" />
              <path d="M74 23 A28 8 0 0 1 94 30" stroke="#786A87" strokeOpacity="0.38" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            </>
          )}

          {/* Crown Stone Cap */}
          <polygon points="28,44 110,44 102,64 36,64" fill={`url(#ot-stone-${uid})`} stroke={`url(#ot-bevel-${uid})`} strokeWidth="2.4" />

          {/* Main Cracked Pillar Body */}
          <polygon
            points="22,64 116,64 112,188 104,228 34,228 26,188"
            fill={`url(#ot-stone-${uid})`}
            stroke={`url(#ot-bevel-${uid})`}
            strokeWidth="2.6"
          />
          {/* Deep bottom-right cel shadow */}
          <polygon points="92,66 114,66 110,188 102,226 84,226" fill="#100C14" fillOpacity="0.56" />
          {/* Top-left warm specular rim */}
          <polyline
            points="24,186 24,66 108,66"
            fill="none"
            stroke={rimHighlight}
            strokeOpacity={erupted ? '0.68' : '0.32'}
            strokeWidth="1.6"
          />

          {/* Carved Rune Grooves / Cracks */}
          <polygon points="32,76 41,76 41,116 32,126" fill="#141117" />
          <polygon points="97,76 106,76 106,126 97,116" fill="#141117" />
          <polygon points="34,154 44,162 44,210 35,204" fill="#141117" />
          <polygon points="104,154 94,162 94,210 103,204" fill="#141117" />
          {erupted && (
            <>
              <polygon points="34,78 39,78 39,114 34,122" fill={botConstruct ? '#F5B94A' : '#F26B7A'} />
              <polygon points="99,78 104,78 104,122 99,114" fill={botConstruct ? '#F5B94A' : '#F26B7A'} />
              <polygon points="36,158 42,164 42,206 37,201" fill={botConstruct ? '#FFD479' : '#FF8FA3'} />
              <polygon points="102,158 96,164 96,206 101,201" fill={botConstruct ? '#D88B28' : '#F26B7A'} />
            </>
          )}

          {/* Jagged diagonal stone fractures */}
          <polygon
            points="44,128 56,136 50,144 60,152 54,154 44,145 50,137"
            fill={erupted ? (botConstruct ? '#FFD479' : '#F26B7A') : '#141117'}
            fillOpacity={erupted ? '0.9' : '0.95'}
          />
          <polygon
            points="94,132 82,140 88,148 78,156 84,158 94,149 88,141"
            fill={erupted ? (botConstruct ? '#F5B94A' : '#FF8FA3') : '#141117'}
            fillOpacity={erupted ? '0.9' : '0.95'}
          />

          {/* Chest Socket */}
          <polygon
            points="69,144 87,168 69,192 51,168"
            fill="#141117"
            stroke={erupted ? (botConstruct ? '#F5B94A' : '#F26B7A') : '#5A4A6B'}
            strokeWidth="3"
          />
          {erupted ? (
            <>
              <polygon points="69,149 82,168 69,187 56,168" fill={`url(#ot-core-${uid})`} />
              <polygon points="69,153 75,166 69,173 61,166" fill="#FFF6E9" fillOpacity="0.72" />
            </>
          ) : (
            <polygon points="69,154 78,168 69,182 60,168" fill="#1C1622" stroke="#6E5D7E" strokeWidth="1.2" />
          )}

          {/* Stepped Pedestal Base */}
          <polygon points="16,228 122,228 128,254 10,254" fill={stoneMid} stroke={`url(#ot-bevel-${uid})`} strokeWidth="2.4" />
          <polygon points="8,254 130,254 124,302 14,302" fill={stoneBot} stroke={`url(#ot-bevel-${uid})`} strokeWidth="2.2" />
        </g>
      </svg>

      {/* Upper Medallion */}
      {erupted ? (
        <div
          className="animate-totem-avatar-pop absolute top-[52px] left-1/2 -translate-x-1/2 rounded-full p-[3px]"
          style={{
            background: botConstruct
              ? 'linear-gradient(145deg, #FFF6E9 0%, #F5B94A 48%, #8B511D 100%)'
              : 'linear-gradient(145deg, #FFF6E9 0%, #F26B7A 48%, #6E2233 100%)',
            boxShadow: '0 5px 0 #100C14',
          }}
        >
          <AvatarFrame
            side="opponent"
            isBot={isBot}
            sizeClass="w-[54px] h-[54px]"
            accent={botConstruct ? '#F5B94A' : '#F26B7A'}
          />
          {botConstruct && (
            <span className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded px-1.5 py-[1px] bg-[#5A3A12] border border-[#F5B94A] text-[6.5px] font-black text-[#FFD479] uppercase tracking-wider">
              BOT
            </span>
          )}
        </div>
      ) : (
        <div
          className="absolute top-[55px] left-1/2 -translate-x-1/2 w-[54px] h-[54px] rounded-full flex items-center justify-center"
          style={{
            background: 'radial-gradient(circle at 38% 34%, #31263D 0%, #1A1420 78%)',
            border: '2px solid rgba(184, 169, 201, 0.52)',
            boxShadow: 'inset 0 3px 0 rgba(16,12,20,0.88), 0 4px 0 #100C14',
          }}
        >
          <span className="text-[19px] font-black text-[#B8A9C9]/75 leading-none">?</span>
        </div>
      )}

      {/* Pillar Base Nameplate */}
      <div className="absolute bottom-[19px] inset-x-2 flex flex-col items-center text-center pointer-events-none">
        {erupted ? (
          <>
            <div className="flex items-center justify-center gap-1 w-full px-1">
              <span
                className="shrink-0 w-[18px] h-[18px] rounded-full flex items-center justify-center"
                style={{
                  background: 'radial-gradient(circle at 35% 30%, #5A3A12 0%, #231C2A 100%)',
                  border: `1.4px solid ${botConstruct ? '#F5B94A' : '#F26B7A'}`,
                  boxShadow: '0 2px 0 #100C14',
                }}
              >
                <RankCrestShield rank={rank} className="w-[13px] h-[13px]" />
              </span>
              <span
                className="text-[11px] font-black text-[#FFF6E9] truncate leading-none"
                style={{ textShadow: '0 2px 0 #100C14' }}
              >
                {name}
              </span>
            </div>
            <p className="text-[7.2px] font-extrabold text-[#FFF6E9]/85 truncate w-full mt-1 tabular-nums leading-tight">
              {botConstruct ? 'BOT • Same Rank' : `${rankTitle} • ${rp} RP`}
            </p>
            <p
              className="text-[7.2px] font-black truncate w-full tabular-nums leading-tight"
              style={{ color: botConstruct ? '#FFD479' : '#FF8FA3' }}
            >
              {wins}W • {losses}L
            </p>
          </>
        ) : (
          <>
            <span className="text-[9.5px] font-black uppercase tracking-[0.12em] text-[#FFD479]/85 leading-none">
              DORMANT
            </span>
            <p className="text-[7px] font-bold text-[#B8A9C9]/85 truncate w-full mt-1 leading-tight">
              Awaiting Challenger
            </p>
            <p className="text-[6.8px] font-extrabold text-[#8B7B9C] truncate w-full leading-tight">
              Gate Sealed
            </p>
          </>
        )}
      </div>
    </div>
  );
});

/**
 * Upgraded Clash VS Emblem: Two sculpted serrated greatswords crossing over a
 * warm gold/plum octagonal medallion with thick bevels + impact star flash.
 */
const ClashVsEmblem: React.FC<{ className?: string }> = ({ className = 'w-[92px] h-[78px]' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 108 92" aria-hidden="true" className="w-full h-full overflow-visible">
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

        {/* Ground cast shadow */}
        <ellipse cx="54" cy="84" rx="34" ry="6" fill="#100C14" fillOpacity="0.88" />

        {/* Warm gold/plum octagonal medallion */}
        <polygon
          points="38,14 70,14 86,32 86,60 70,78 38,78 22,60 22,32"
          fill="#100C14"
          transform="translate(1,3)"
        />
        <polygon
          points="38,14 70,14 86,32 86,60 70,78 38,78 22,60 22,32"
          fill={`url(#vs-core-${uid})`}
          stroke={`url(#vs-med-${uid})`}
          strokeWidth="3.2"
        />
        <polygon
          points="41,20 67,20 80,34 80,58 67,72 41,72 28,58 28,34"
          fill="none"
          stroke="#FFD479"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Left sculpted serrated greatsword */}
        <g className="animate-clash-sword-l" style={{ transformOrigin: '54px 46px' }}>
          <polygon
            points="10,12 20,8 28,22 33,20 39,30 44,28 66,58 60,64 28,34 26,38 19,29 14,32"
            fill={`url(#sw-steel-l-${uid})`}
            stroke="#141117"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="15,15 58,56 54,58 14,19" fill="#FFF6E9" fillOpacity="0.65" />
          {/* Crossguard + hilt */}
          <polygon points="56,66 74,48 79,53 61,71" fill="#F5B94A" stroke="#5A3A12" strokeWidth="1.4" />
          <polygon points="69,62 84,77 79,82 64,67" fill="#5A3A12" stroke="#FFD479" strokeWidth="1" />
          <circle cx="84" cy="81" r="3.8" fill="#3DDC97" stroke="#1A5C43" strokeWidth="1.2" />
        </g>

        {/* Right sculpted serrated greatsword */}
        <g className="animate-clash-sword-r" style={{ transformOrigin: '54px 46px' }}>
          <polygon
            points="98,12 88,8 80,22 75,20 69,30 64,28 42,58 48,64 80,34 82,38 89,29 94,32"
            fill={`url(#sw-steel-r-${uid})`}
            stroke="#141117"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="93,15 50,56 54,58 94,19" fill="#FFF6E9" fillOpacity="0.62" />
          {/* Crossguard + hilt */}
          <polygon points="52,66 34,48 29,53 47,71" fill="#F5B94A" stroke="#5A3A12" strokeWidth="1.4" />
          <polygon points="39,62 24,77 29,82 44,67" fill="#5A3A12" stroke="#FFD479" strokeWidth="1" />
          <circle cx="24" cy="81" r="3.8" fill="#F26B7A" stroke="#6E2233" strokeWidth="1.2" />
        </g>

        {/* Impact star flash right where blades cross */}
        <polygon
          points="54,28 57,41 70,46 57,51 54,64 51,51 38,46 51,41"
          fill="#FFF6E9"
          fillOpacity="0.96"
        />
        <polygon points="54,36 56,44 64,46 56,48 54,56 52,48 44,46 52,44" fill="#F5B94A" />
        <circle cx="54" cy="46" r="4.2" fill="#FFF6E9" />
      </svg>
    </div>
  );
};

/**
 * Pure GPU transform draining countdown medallion (NO stroke-dashoffset animation!).
 */
const SculptedCountdownMedallion: React.FC<{
  secondsLeft: number;
  totalSeconds: number;
}> = ({ secondsLeft, totalSeconds }) => {
  const frac = Math.max(0, Math.min(1, secondsLeft / Math.max(1, totalSeconds)));
  const deg = frac * 360;
  const rightDeg = Math.min(180, deg);
  const leftDeg = Math.max(0, deg - 180);
  const color = secondsLeft <= 5 ? '#F26B7A' : secondsLeft <= 10 ? '#FFD479' : '#3DDC97';

  return (
    <div
      className="relative w-[72px] h-[72px] rounded-full flex items-center justify-center shrink-0"
      style={{
        background: 'radial-gradient(circle at 34% 28%, #342840 0%, #231C2A 70%, #141117 100%)',
        border: '2px solid rgba(255, 212, 121, 0.48)',
        boxShadow: 'inset 0 2px 0 rgba(255,246,233,0.22), 0 5px 0 #100C14',
      }}
    >
      {/* Static muted ring track */}
      <div className="pointer-events-none absolute inset-[5px] rounded-full border-[5px] border-[#FFF6E9]/12" />

      {/* GPU transform-only draining right half */}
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

      {/* GPU transform-only draining left half */}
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

      {/* Top specular rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[6px] left-[12px] right-[12px] h-[18px] rounded-full"
        style={{
          background: 'linear-gradient(180deg, rgba(255,246,233,0.34) 0%, transparent 100%)',
        }}
      />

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
  initialMode = '1v1',
  fromScenario,
  botFallbackTimeoutMs = AUTO_BOT_FALLBACK_DEFAULT_MS,
  countdownSeconds = CLASH_COUNTDOWN_DEFAULT,
  onOpenWindow,
  onClose,
}) => {
  const [draftMode, setDraftMode] = useState<ArenaMode>(initialMode);
  const [stage, setStage] = useState<MatchmakingStage>('searching');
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
  const [targetSlotIdx, setTargetSlotIdx] = useState<number>(0);
  const [carouselIdx, setCarouselIdx] = useState<number>(0);
  const [pendingReplaceCard, setPendingReplaceCard] = useState<ShadowCard | null>(null);
  const [deckNotice, setDeckNotice] = useState<string | null>(null);
  const [dotStep, setDotStep] = useState<number>(3);
  const [shockwaveKey, setShockwaveKey] = useState<number>(0);
  const [gateRippleBurstKey, setGateRippleBurstKey] = useState<number>(1);
  const [gateRippleActive, setGateRippleActive] = useState<boolean>(true);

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
  const swipeStartXRef = useRef<number | null>(null);

  const is2v2 = draftMode === '2v2';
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
  const safeCarouselIdx =
    player.deck.length > 0 ? Math.max(0, Math.min(player.deck.length - 1, carouselIdx)) : 0;
  const featuredCard = player.deck[safeCarouselIdx];
  const featuredIsEquipped = featuredCard ? equippedIdsSet.has(featuredCard.id) : false;

  const clearTransitionTimers = () => {
    transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    transitionTimersRef.current = [];
  };

  const launchColiseumWithMatch = (payload: ResolvedMatchPayload) => {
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
    }, 640);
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

    const fallbackTimer = window.setTimeout(() => {
      if (!active || stageRef.current !== 'searching') return;
      if (!autoFallbackTriggeredRef.current) {
        void performAutoBotFallback();
      }
    }, botFallbackTimeoutMs);

    const tickInterval = window.setInterval(() => {
      if (!active || stageRef.current !== 'searching') return;
      const now = Date.now();
      const waited = now - startedAt;
      setElapsedMs(waited);
      setDotStep((d) => (d >= 3 ? 1 : d + 1));
      if (now - searchWindowStartRef.current >= botFallbackTimeoutMs && !autoFallbackTriggeredRef.current) {
        void performAutoBotFallback();
      }
    }, 1000);

    const pollInterval = window.setInterval(() => {
      if (!active || stageRef.current !== 'searching') return;
      void pollMatchmaking().then(handleQueueResponse).catch(() => {});
    }, 1200);

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
      window.clearInterval(tickInterval);
      window.clearInterval(pollInterval);
      clearTransitionTimers();
      if (stageRef.current === 'searching') {
        void cancelMatchmaking();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftMode, fromScenario, botFallbackTimeoutMs]);

  // Trigger short finite 2-ring elliptical floor ripple every ~1.4s (<=500ms fade, then unmount)
  useEffect(() => {
    if (stage !== 'searching') {
      setGateRippleActive(false);
      return;
    }
    let unmountTimer: number | null = null;
    const fireWave = () => {
      setGateRippleBurstKey((k) => k + 1);
      setGateRippleActive(true);
      if (unmountTimer !== null) window.clearTimeout(unmountTimer);
      unmountTimer = window.setTimeout(() => {
        setGateRippleActive(false);
      }, 900);
    };
    fireWave();
    const pulseTimer = window.setInterval(fireWave, 1400);
    return () => {
      window.clearInterval(pulseTimer);
      if (unmountTimer !== null) window.clearTimeout(unmountTimer);
    };
  }, [stage, draftMode]);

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

  const openQuickDeckEditor = () => {
    const firstEmpty = normalizedDeckSlots.findIndex((id) => !id);
    setTargetSlotIdx(firstEmpty >= 0 ? firstEmpty : 0);
    setPendingReplaceCard(null);
    setDeckNotice(null);
    setDeckEditorOpen(true);
  };

  const handleQuickDeckToggle = async (card: ShadowCard, preferredSlotIdx?: number) => {
    if (!setPlayer || deckBusyId) return;
    const currentlyEquipped = equippedIdsSet.has(card.id);
    const equippedCount = equippedIdsSet.size;

    if (!currentlyEquipped && equippedCount >= 5 && preferredSlotIdx === undefined) {
      setPendingReplaceCard(card);
      setDeckNotice(`Deck full (5/5) — tap S1–S5 to replace slot`);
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
  const fallbackRemainingSec = Math.max(0, Math.ceil((botFallbackTimeoutMs - elapsedMs) / 1000));
  const timerColor =
    clashSecondsLeft <= 5 ? '#F26B7A' : clashSecondsLeft <= 10 ? '#FFD479' : '#3DDC97';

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
      className={`rpg-contain absolute inset-0 bottom-[58px] z-40 h-[calc(100dvh-58px)] flex flex-col justify-between overflow-hidden select-none px-3 pt-2.5 pb-2.5 ${
        matchPhaseAttr === 'found' ? 'clash-split-stage-bg' : 'astral-gate-realm-bg'
      }`}
    >
      {/* Static Volumetric Light Wedges behind Clash Reveal (NO thin vertical line!) */}
      {matchPhaseAttr === 'found' && (
        <svg
          viewBox="0 0 390 600"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-0"
        >
          <polygon points="0,40 195,280 0,510" fill="#3DDC97" fillOpacity="0.09" />
          <polygon points="390,40 195,280 390,510" fill="#F26B7A" fillOpacity="0.09" />
          <polygon points="150,0 240,0 206,300 184,300" fill="#F5B94A" fillOpacity="0.09" />
          <polygon points="168,600 222,600 204,280 186,280" fill="#6BCBEF" fillOpacity="0.08" />
        </svg>
      )}

      {/* TOP SCULPTED HEADER PLATE + SCULPTED OCTAGONAL CLOSE MEDALLION */}
      <div className="relative z-20 flex items-center justify-between gap-2 sculpted-glass-panel rounded-2xl px-3 py-2 overflow-hidden">
        <LiquidGlassSheen accent="gold" />
        <div className="flex flex-col min-w-0">
          <span className="rpg-engraved-title text-[16px] font-black tracking-[0.15em] uppercase text-[#FFF6E9] leading-none">
            {matchPhaseAttr === 'found' ? 'CLASH REVEAL' : 'ASTRAL GATE'}
          </span>
          <span className="text-[9.5px] font-bold text-[#B8A9C9] tracking-wide mt-0.5 tabular-nums truncate">
            {matchPhaseAttr === 'found'
              ? `${is2v2 ? '2v2 Twin Vessel' : '1v1 Arena'} • Season ${seasonNumber} • Day ${seasonDay}/${seasonTotalDays}`
              : `Searching ${formatSearchClock(elapsedMs)} • Season ${seasonNumber} • Day ${seasonDay}/${seasonTotalDays}`}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCancelAll}
          aria-label="Close Matchmaking"
          className="relative w-9 h-9 flex items-center justify-center cursor-pointer btn-close-rune shrink-0"
          style={{
            clipPath: 'polygon(29% 3%, 71% 3%, 97% 29%, 97% 71%, 71% 97%, 29% 97%, 3% 71%, 3% 29%)',
            background:
              'linear-gradient(180deg, rgba(255,246,233,0.2) 0%, transparent 28%), linear-gradient(145deg, #33273D 0%, #1A1420 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255, 212, 121, 0.5)',
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[1.5px]"
            style={{
              clipPath: 'polygon(29% 3%, 71% 3%, 97% 29%, 97% 71%, 71% 97%, 29% 97%, 3% 71%, 3% 29%)',
              border: '1.5px solid rgba(245, 185, 74, 0.72)',
            }}
          />
          <CloseRuneIcon className="relative z-10 w-5 h-5" />
        </button>
      </div>

      {/* EQUAL-RANK AUTO-BOT NOTIFICATION PLAQUE */}
      {autoBotNotice && (
        <div
          data-testid="auto-bot-notice"
          className="relative z-20 mt-1.5 rounded-xl px-2.5 py-1.5 flex items-center justify-center gap-2 text-[9.5px] font-extrabold text-[#FFF6E9] leading-snug text-center sculpted-glass-panel"
          style={{ borderColor: 'rgba(245, 185, 74, 0.72)' }}
        >
          <VexBossCrestSvg className="w-4 h-4 shrink-0" />
          <span>{autoBotNotice}</span>
        </div>
      )}

      {/* CENTER STAGE: DUELING TOTEMS RISE (SEARCHING / OPPONENT ERUPTION) */}
      {(stage === 'searching' || stage === 'ripple_burst') && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-between py-1 min-h-0">
          {/* Dueling Totems Arena Floor & Two Facing Pillars */}
          <div className="relative flex-1 w-full max-w-[366px] flex items-end justify-between px-0.5 pb-1 min-h-0">
            {/* Heavy Carved Stone Arena Floor Rings + Connecting Energy Channels */}
            <ArenaTotemFloorRings
              isMatched={stage === 'ripple_burst'}
              isBot={activeOpp.type === 'BOT'}
              className="absolute left-1/2 -translate-x-1/2 bottom-[-6px] w-[374px] h-[252px] z-0"
            />

            {/* Realistic Floor Ripple Pulses from Player Totem Base (max 2 rings, unmounts cleanly) */}
            {stage === 'searching' && gateRippleActive && (
              <TotemFloorRippleGroup burstKey={gateRippleBurstKey} />
            )}

            {/* LEFT: Active Carved Emerald-Gold Player Totem */}
            <div className="relative z-15 flex items-end justify-center">
              <PlayerTotemPillar
                name={player.username}
                rank={player.rank}
                rp={player.rp}
                wins={player.wins}
                losses={player.losses}
                avatarUrl={playerPhotoUrl}
                leaning={stage === 'ripple_burst'}
              />
            </div>

            {/* CENTER: Sculpted Warm Gold Gate Core + 10s Conduit Fill Ring */}
            <div className="relative z-20 self-center -mx-3 mb-4 flex items-center justify-center">
              <GateCoreConduit
                secondsLeft={fallbackRemainingSec}
                totalSeconds={Math.max(1, Math.ceil(botFallbackTimeoutMs / 1000))}
                is2v2={is2v2}
                isMatched={stage === 'ripple_burst'}
              />
            </div>

            {/* RIGHT: Dormant Plum Opponent Totem → Erupts on Real Player or 10s Bot Construct */}
            <div className="relative z-15 flex items-end justify-center">
              <OpponentTotemPillar
                erupted={stage === 'ripple_burst'}
                isBot={activeOpp.type === 'BOT'}
                name={activeOpp.name}
                rank={activeOpp.rank}
                rp={activeOpp.rp}
                wins={activeOpp.wins}
                losses={activeOpp.losses}
              />
            </div>

            {/* Match Found: Single Grouped Shockwave Eruption spanning Opponent Base & Center Core */}
            {stage === 'ripple_burst' && (
              <div className="pointer-events-none absolute right-[2%] bottom-[14px] z-30 flex items-center justify-center">
                <ShockwaveBurst
                  variant={activeOpp.type === 'BOT' ? 'victory' : 'clash'}
                  triggerKey={`opp-erupt-${shockwaveKey}`}
                  className="w-[260px] h-[184px]"
                />
              </div>
            )}
          </div>

          {/* Warm Cocoa Status Capsule */}
          <div className="relative mt-1 sculpted-glass-panel rounded-2xl px-4 py-2 flex flex-col items-center text-center gap-0.5 max-w-[358px] w-full overflow-hidden shrink-0">
            <LiquidGlassSheen accent={stage === 'ripple_burst' ? 'gold' : 'cyan'} />
            <p className="relative z-10 text-[12px] font-black text-[#FFF6E9] tracking-wide">
              {stage === 'ripple_burst'
                ? activeOpp.type === 'BOT'
                  ? `Gate Construct Awakened — ${activeOpp.name}!`
                  : `Challenger Erupted — ${activeOpp.name}!`
                : `Searching the Gate for an opponent${'.'.repeat(dotStep)}`}
            </p>
            <p className="relative z-10 text-[9.5px] font-bold text-[#B8A9C9] tabular-nums">
              {stage === 'ripple_burst'
                ? 'Totems locking in — entering Clash Reveal...'
                : fallbackRemainingSec > 0
                  ? `Real players preferred • Equal-rank Gate Bot fallback in ${fallbackRemainingSec}s`
                  : `Awakening equal-rank Gate Bot (${suggestedBot.name})...`}
            </p>
          </div>
        </div>
      )}

      {/* CENTER STAGE: CLASH REVEAL (vs_reveal / entering) */}
      {(stage === 'vs_reveal' || stage === 'entering') && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-2.5 min-h-0">
          {/* Carved Temple Rings Behind Center Clash Vortex */}
          <CarvedTempleFloorRings
            tone="clash"
            className="absolute w-[372px] h-[268px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          />

          {/* Sculpted GPU-Transform Countdown Medallion (ZERO stroke-dashoffset!) */}
          <div className="relative z-10 flex items-center justify-center">
            <SculptedCountdownMedallion
              secondsLeft={clashSecondsLeft}
              totalSeconds={countdownSeconds}
            />
          </div>

          {/* THICK SCULPTED BEVELED 65/35 ADVANTAGE BAR */}
          <div className="relative z-10 w-full max-w-[354px] flex flex-col gap-1">
            <div className="flex items-center justify-between text-[8px] font-black uppercase tracking-wider px-0.5">
              <span className="text-[#3DDC97] tabular-nums truncate max-w-[110px]">
                {player.username} {advantage.playerPct}%
              </span>
              <span
                data-testid="clash-advantage-badge"
                className={`rounded-full px-2 py-[2px] border text-[7px] font-black tracking-[0.11em] ${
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

            {/* Deeply recessed warm cocoa trench */}
            <div
              className="relative w-full h-5 rounded-full overflow-hidden flex p-[2px]"
              style={{
                background: 'linear-gradient(180deg, #141117 0%, #231C2A 100%)',
                border: '1.8px solid rgba(255, 212, 121, 0.56)',
                boxShadow: 'inset 0 2px 0 rgba(16,12,20,0.92), 0 3px 0 #100C14',
              }}
            >
              <div className="relative w-full h-full rounded-full overflow-hidden flex">
                {/* Player Mint-Sky fill */}
                <div
                  data-testid="advantage-bar-player"
                  className="relative h-full overflow-hidden"
                  style={{
                    width: `${advantage.playerPct}%`,
                    background:
                      'linear-gradient(180deg, #A9F5D6 0%, #3DDC97 32%, #229265 78%, #16543D 100%)',
                  }}
                >
                  <span className="pointer-events-none absolute top-[3px] left-[18%] w-1.5 h-1.5 rounded-full bg-[#FFF6E9]/55" />
                  <span className="pointer-events-none absolute bottom-[3px] left-[52%] w-1 h-1 rounded-full bg-[#FFF6E9]/45" />
                  <span className="pointer-events-none absolute top-[2px] right-[12%] w-1.5 h-1.5 rounded-full bg-[#FFD479]/75" />
                </div>
                {/* Opponent Gold-Coral fill */}
                <div
                  data-testid="advantage-bar-opponent"
                  className="relative h-full overflow-hidden"
                  style={{
                    width: `${advantage.opponentPct}%`,
                    background:
                      'linear-gradient(180deg, #FFD479 0%, #F5B94A 26%, #F26B7A 64%, #9E2E42 100%)',
                  }}
                >
                  <span className="pointer-events-none absolute top-[3px] right-[26%] w-1.5 h-1.5 rounded-full bg-[#FFF6E9]/50" />
                </div>

                {/* 12 static calibration tick notches */}
                <div className="pointer-events-none absolute inset-0 flex justify-evenly">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <span key={`tick-${i}`} className="w-[1px] h-full bg-[#141117]/45" />
                  ))}
                </div>

                {/* Center meniscus spark flare at exact division */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 w-[4px] -ml-[2px]"
                  style={{
                    left: `${advantage.playerPct}%`,
                    background: 'linear-gradient(180deg, #FFF6E9 0%, #F5B94A 50%, #FFF6E9 100%)',
                  }}
                />
              </div>

              {/* Upper glossy highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[2px] left-2 right-2 h-[4px] rounded-full bg-[#FFF6E9]/32"
              />
            </div>
          </div>

          {/* Both Sculpted Crescent Slabs Lunging Toward Serrated Greatswords VS Medallion */}
          <div className="relative z-10 w-full max-w-[366px] flex flex-col items-center gap-0.5 py-0.5">
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-0">
              <ShockwaveBurst
                variant="clash"
                triggerKey={`vs-seam-${shockwaveKey}`}
                className="w-[260px] h-[170px]"
              />
            </div>

            <div className="relative z-10 w-full flex items-center justify-between animate-clash-arc-left">
              <CrescentProfileBadge
                side="player"
                name={player.username}
                rank={player.rank}
                rp={player.rp}
                wins={player.wins}
                losses={player.losses}
                avatarUrl={playerPhotoUrl}
                advantaged={advantage.side === 'player'}
                disadvantaged={advantage.side === 'opponent'}
              />
              {setPlayer && (
                <button
                  type="button"
                  data-testid="quick-edit-deck-btn"
                  onClick={openQuickDeckEditor}
                  className="rounded-xl px-2.5 h-8 sculpted-glass-panel text-[9px] font-black uppercase tracking-[0.11em] text-[#FFD479] cursor-pointer btn-equip-confirm whitespace-nowrap"
                  style={{ borderColor: 'rgba(245, 185, 74, 0.72)' }}
                >
                  EDIT DECK ({equippedIdsSet.size}/5)
                </button>
              )}
            </div>

            <div className="relative z-20 -my-2">
              <ClashVsEmblem className="w-[92px] h-[78px]" />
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
                advantaged={advantage.side === 'opponent'}
                disadvantaged={advantage.side === 'player'}
              />
            </div>
          </div>

          {/* Stakes Capsule */}
          <div className="relative z-10 sculpted-glass-panel rounded-full px-4 py-1.5 text-[10px] font-extrabold text-[#FFF6E9] tabular-nums">
            {is2v2 ? '2v2 Twin Vessel' : '1v1 Arena'} •{' '}
            <span className="text-[#3DDC97]">Win +{winPreview} RP</span> •{' '}
            <span className="text-[#FF8FA3]">Loss {lossPreview} RP</span>
          </div>

          {deckEditedDuringCountdown && (
            <p className="relative z-10 text-[9px] font-extrabold text-[#6BCBEF]">
              Deck updated — new loadout will deploy when Clash begins.
            </p>
          )}
        </div>
      )}

      {/* BOTTOM SCULPTED CONTROLS */}
      <div className="relative z-20 flex flex-col gap-2">
        {matchPhaseAttr === 'searching' ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="mode-1v1-btn"
                onClick={() => setDraftMode('1v1')}
                className="relative overflow-hidden rounded-2xl h-[52px] px-2.5 flex flex-col items-center justify-center cursor-pointer btn-orb-tap"
                style={
                  draftMode === '1v1'
                    ? {
                        background:
                          'linear-gradient(180deg, rgba(255,246,233,0.2) 0%, rgba(255,246,233,0.02) 28%, transparent 60%), linear-gradient(180deg, #5A3A12 0%, #3E2712 58%, #26180B 100%)',
                        border: '2px solid #F5B94A',
                        color: '#FFF6E9',
                        boxShadow:
                          'inset 0 1px 0 rgba(255,246,233,0.5), inset 0 -2px 0 rgba(20,17,23,0.75), 0 4px 0 #100C14',
                      }
                    : {
                        background:
                          'linear-gradient(180deg, rgba(255,246,233,0.08) 0%, transparent 28%), linear-gradient(180deg, #272030 0%, #1A1420 100%)',
                        border: '1.5px solid rgba(255,246,233,0.16)',
                        color: '#B8A9C9',
                        boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.12), 0 4px 0 #100C14',
                      }
                }
              >
                <LiquidGlassSheen accent="gold" />
                <span className="relative z-10 text-[11px] font-black tracking-[0.11em] uppercase leading-none">
                  1V1 ARENA
                </span>
                <span className="relative z-10 text-[8.5px] font-extrabold opacity-92 mt-1 tabular-nums leading-none">
                  Solo • Win +{base1v1WinRp} RP
                </span>
              </button>

              <button
                type="button"
                data-testid="mode-2v2-btn"
                onClick={() => setDraftMode('2v2')}
                className="relative overflow-hidden rounded-2xl h-[52px] px-2.5 flex flex-col items-center justify-center cursor-pointer btn-orb-tap"
                style={
                  draftMode === '2v2'
                    ? {
                        background:
                          'linear-gradient(180deg, rgba(255,246,233,0.2) 0%, rgba(255,246,233,0.02) 28%, transparent 60%), linear-gradient(180deg, #229265 0%, #1A5C43 58%, #133B2C 100%)',
                        border: '2px solid #3DDC97',
                        color: '#FFF6E9',
                        boxShadow:
                          'inset 0 1px 0 rgba(255,246,233,0.5), inset 0 -2px 0 rgba(16,12,20,0.75), 0 4px 0 #100C14',
                      }
                    : {
                        background:
                          'linear-gradient(180deg, rgba(255,246,233,0.08) 0%, transparent 28%), linear-gradient(180deg, #272030 0%, #1A1420 100%)',
                        border: '1.5px solid rgba(255,246,233,0.16)',
                        color: '#B8A9C9',
                        boxShadow: 'inset 0 1px 0 rgba(255,246,233,0.12), 0 4px 0 #100C14',
                      }
                }
              >
                <LiquidGlassSheen accent="cyan" />
                <span className="relative z-10 text-[11px] font-black tracking-[0.11em] uppercase leading-none">
                  2V2 TWIN VESSEL
                </span>
                <span className="relative z-10 text-[8.5px] font-extrabold opacity-92 mt-1 tabular-nums leading-none">
                  Duo • Win +{base2v2WinRp} RP
                </span>
              </button>
            </div>

            <button
              type="button"
              data-testid="cancel-matchmaking-btn"
              onClick={handleCancelAll}
              className="btn-cancel-crimson h-11 rounded-full text-[11.5px] font-black uppercase tracking-[0.18em] text-[#FFF6E9] cursor-pointer"
            >
              <LiquidGlassSheen accent="crimson" />
              <span className="relative z-10">CANCEL</span>
            </button>
          </>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleCancelAll}
              className="h-11 rounded-2xl text-[10.5px] font-black uppercase tracking-wider text-[#FFF6E9] cursor-pointer btn-orb-tap"
              style={{
                background: 'linear-gradient(180deg, #B83A4E 0%, #6E2233 100%)',
                border: '1.5px solid rgba(255, 143, 163, 0.7)',
                boxShadow: '0 4px 0 #100C14',
              }}
            >
              LEAVE
            </button>
            <button
              type="button"
              data-testid="enter-clash-btn"
              onClick={handleEnterClashNow}
              className="col-span-2 h-11 sculpted-gold-ingot rounded-2xl text-[12px] font-black uppercase tracking-[0.15em] cursor-pointer btn-engage-sweep"
            >
              ENTER CLASH ({clashSecondsLeft}s)
            </button>
          </div>
        )}
      </div>

      {/* QUICK EDIT DECK OVERLAY — SCULPTED S1-S5 SOCKETS + REAL VIRTUALIZED DECK CAROUSEL */}
      {deckEditorOpen && stage === 'vs_reveal' && setPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Edit Deck"
          data-testid="quick-deck-editor"
          className="absolute inset-0 z-50 obsidian-multi-realm-bg flex flex-col justify-between p-2.5 gap-1.5 overflow-hidden"
        >
          {/* Header */}
          <div className="sculpted-glass-panel rounded-2xl px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="rpg-engraved-title text-[13.5px] font-black uppercase tracking-[0.12em] text-[#FFF6E9] truncate">
                Quick Edit Deck
              </span>
              <span
                className="rounded-full px-2 py-0.5 border text-[9px] font-black tabular-nums shrink-0"
                style={{
                  borderColor: timerColor,
                  color: timerColor,
                  background: '#1A1420',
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
              className="rounded-xl px-3 h-7 bg-[#2E2438] border border-[#FFD479]/55 text-[9.5px] font-black uppercase text-[#FFF6E9] cursor-pointer btn-close-rune shrink-0"
            >
              Done
            </button>
          </div>

          {deckNotice && (
            <div className="rounded-xl px-2.5 py-1 sculpted-glass-panel border-[#F5B94A]/70 text-[9.5px] font-bold text-[#FFF6E9] text-center shrink-0">
              {deckNotice}
            </div>
          )}

          {/* EXACT SCULPTED S1–S5 SOCKET TRAY */}
          <div className="grid grid-cols-5 gap-1.5 shrink-0">
            {normalizedDeckSlots.map((slotCardId, idx) => {
              const card = slotCardId ? cardById.get(slotCardId) : undefined;
              const isTarget = targetSlotIdx === idx;
              const isPendingReplace = Boolean(pendingReplaceCard);
              return (
                <button
                  key={`qslot-${idx}`}
                  type="button"
                  data-testid={`quick-slot-${idx}`}
                  onClick={() => {
                    setTargetSlotIdx(idx);
                    if (pendingReplaceCard) {
                      void handleQuickDeckToggle(pendingReplaceCard, idx);
                    } else if (card) {
                      void handleQuickDeckToggle(card);
                    }
                  }}
                  className={`rounded-xl p-1 min-h-[70px] flex flex-col items-center justify-between cursor-pointer btn-equip-confirm ${
                    isPendingReplace
                      ? 'sculpted-glass-panel text-[#FFD479]'
                      : card
                        ? 'sculpted-glass-panel text-[#FFF6E9]'
                        : 'sculpted-socket-well text-[#B8A9C9]'
                  }`}
                  style={{
                    borderColor: isPendingReplace
                      ? '#F5B94A'
                      : isTarget
                        ? '#3DDC97'
                        : card
                          ? 'rgba(61, 220, 151, 0.72)'
                          : 'rgba(255, 212, 121, 0.28)',
                  }}
                >
                  <span
                    className="text-[7px] font-black uppercase tracking-wider leading-none"
                    style={{ color: isTarget ? '#3DDC97' : '#FFD479' }}
                  >
                    S{idx + 1}
                  </span>
                  {card ? (
                    <>
                      <div className="w-8.5 h-7.5 rounded-md overflow-hidden border border-[#FFD479]/50 bg-[#141117]">
                        <CardVectorIllustration
                          name={card.artSourceName ?? card.name}
                          special={card.special}
                          rarity={card.rarity}
                          artMotifKey={card.artMotifKey}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-[6.8px] font-extrabold truncate w-full text-center leading-tight">
                        {isPendingReplace ? 'REPLACE' : card.name}
                      </span>
                      <span className="text-[6.5px] font-bold text-[#6BCBEF] tabular-nums leading-none">
                        {getCardCurrentHp(card)}/{getCardMaxHp(card)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[18px] font-black text-[#FFD479]/65 leading-none">+</span>
                      <span className="text-[6.5px] font-bold uppercase tracking-wide text-[#B8A9C9]">
                        Empty
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* VIRTUALIZED REAL HORIZONTAL SWIPEABLE CAROUSEL */}
          <div
            className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden"
            onPointerDown={(e) => {
              swipeStartXRef.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (swipeStartXRef.current === null) return;
              const dx = e.clientX - swipeStartXRef.current;
              swipeStartXRef.current = null;
              if (dx < -38 && safeCarouselIdx < player.deck.length - 1) {
                setCarouselIdx((i) => Math.min(player.deck.length - 1, i + 1));
              } else if (dx > 38 && safeCarouselIdx > 0) {
                setCarouselIdx((i) => Math.max(0, i - 1));
              }
            }}
          >
            {player.deck.map((card, idx) => {
              const offset = idx - safeCarouselIdx;
              if (Math.abs(offset) > 2) return null; // Virtualized window for 2GB RAM!
              const isCenter = offset === 0;
              const isEquipped = equippedIdsSet.has(card.id);
              const tx = offset * 124;
              const scale = isCenter ? 1 : Math.abs(offset) === 1 ? 0.78 : 0.62;
              const rot = offset * 7;
              const op = isCenter ? 1 : Math.abs(offset) === 1 ? 0.78 : 0.42;

              return (
                <button
                  key={card.id}
                  type="button"
                  data-testid={`quick-card-${card.id}`}
                  disabled={deckBusyId === card.id}
                  onClick={() => {
                    if (isCenter) {
                      void handleQuickDeckToggle(
                        card,
                        isEquipped ? undefined : equippedIdsSet.size >= 5 ? targetSlotIdx : undefined,
                      );
                    } else {
                      setCarouselIdx(idx);
                    }
                  }}
                  className="absolute cursor-pointer disabled:opacity-60"
                  style={{
                    zIndex: 20 - Math.abs(offset) * 5,
                    opacity: op,
                    transform: `translate3d(${tx}px, ${isCenter ? -2 : 10}px, 0) scale(${scale}) rotate(${rot}deg)`,
                    transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
                  }}
                >
                  <div className="relative">
                    <RpgCard
                      cardId={card.id}
                      name={card.name}
                      rarity={card.rarity}
                      atk={card.atk}
                      def={card.def}
                      hp={getCardCurrentHp(card)}
                      maxHp={getCardMaxHp(card)}
                      special={card.special}
                      starTier={card.starTier}
                      upgradeLevel={card.upgradeLevel}
                      artSourceName={card.artSourceName}
                      artMotifKey={card.artMotifKey}
                      size="carousel"
                      selected={isEquipped}
                      livingCardArt={false}
                      animationsPaused
                    />
                    {isEquipped && (
                      <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded-full px-2 py-[2px] bg-[#1A4D39] border border-[#3DDC97] text-[7px] font-black uppercase tracking-wider text-[#FFF6E9]">
                        EQUIPPED
                      </span>
                    )}
                  </div>
                </button>
              );
            })}

            {/* Subtle left/right arrows */}
            <button
              type="button"
              aria-label="Previous card"
              disabled={safeCarouselIdx <= 0}
              onClick={() => setCarouselIdx((i) => Math.max(0, i - 1))}
              className="absolute left-1 z-30 w-8 h-8 rounded-full sculpted-glass-panel text-[#FFF6E9] text-[14px] font-black disabled:opacity-30 cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next card"
              disabled={safeCarouselIdx >= player.deck.length - 1}
              onClick={() => setCarouselIdx((i) => Math.min(player.deck.length - 1, i + 1))}
              className="absolute right-1 z-30 w-8 h-8 rounded-full sculpted-glass-panel text-[#FFF6E9] text-[14px] font-black disabled:opacity-30 cursor-pointer"
            >
              ›
            </button>
          </div>

          {/* Target Slot Selector + Equip/Unequip Toggle */}
          {featuredCard && (
            <div className="flex flex-col gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={deckBusyId === featuredCard.id}
                  onClick={() => {
                    void handleQuickDeckToggle(
                      featuredCard,
                      featuredIsEquipped
                        ? undefined
                        : equippedIdsSet.size >= 5
                          ? targetSlotIdx
                          : undefined,
                    );
                  }}
                  className="flex-1 h-9 rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer btn-equip-confirm disabled:opacity-60"
                  style={
                    featuredIsEquipped
                      ? {
                          background: 'linear-gradient(180deg, #229265 0%, #16543D 100%)',
                          border: '1.5px solid #3DDC97',
                          color: '#FFF6E9',
                        }
                      : {
                          background: 'linear-gradient(180deg, #5A3A12 0%, #3E2712 100%)',
                          border: '1.5px solid #F5B94A',
                          color: '#FFF6E9',
                        }
                  }
                >
                  {featuredIsEquipped
                    ? `EQUIPPED • TAP TO UNEQUIP`
                    : equippedIdsSet.size >= 5
                      ? `REPLACE SLOT S${targetSlotIdx + 1}`
                      : `EQUIP CARD • SLOT S${targetSlotIdx + 1}`}
                </button>
                <div className="flex items-center gap-1">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <button
                      key={`sel-s-${idx}`}
                      type="button"
                      onClick={() => setTargetSlotIdx(idx)}
                      className={`w-7 h-9 rounded-lg text-[8.5px] font-black cursor-pointer ${
                        targetSlotIdx === idx
                          ? 'bg-[#229265] border border-[#3DDC97] text-[#FFF6E9]'
                          : 'sculpted-socket-well text-[#B8A9C9]'
                      }`}
                    >
                      S{idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact jump-to-card strip */}
              <div
                data-scrollable="true"
                className="flex flex-row gap-1.5 overflow-x-auto pb-0.5"
              >
                {player.deck.map((card, idx) => {
                  const isFocused = idx === safeCarouselIdx;
                  const isEquipped = equippedIdsSet.has(card.id);
                  return (
                    <button
                      key={`mini-${card.id}`}
                      type="button"
                      onClick={() => setCarouselIdx(idx)}
                      className="shrink-0 w-10 h-10 rounded-lg overflow-hidden relative cursor-pointer"
                      style={{
                        border: isFocused
                          ? '2px solid #F5B94A'
                          : isEquipped
                            ? '1.5px solid #3DDC97'
                            : '1px solid rgba(255,246,233,0.2)',
                      }}
                    >
                      <CardVectorIllustration
                        name={card.artSourceName ?? card.name}
                        special={card.special}
                        rarity={card.rarity}
                        artMotifKey={card.artMotifKey}
                        className="w-full h-full object-cover"
                      />
                      {isEquipped && (
                        <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#3DDC97] border border-[#141117]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setDeckEditorOpen(false);
              setPendingReplaceCard(null);
            }}
            className="h-10 sculpted-gold-ingot rounded-2xl text-[11px] font-black uppercase tracking-[0.15em] cursor-pointer btn-engage-sweep shrink-0"
          >
            Save & Return to Clash ({clashSecondsLeft}s)
          </button>
        </div>
      )}

      {/* SOLID 2D LIQUID WIPE COLLAPSE INTO ARENA */}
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
