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
 * Pure 2D carved circular temple floor rings (static inline SVG, zero blur, zero dashed strokes).
 */
const CarvedTempleFloorRings: React.FC<{ tone: 'gate' | 'clash'; className?: string }> = React.memo(
  ({ tone, className = '' }) => {
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const leftStop = tone === 'clash' ? '#10B981' : '#8B5CF6';
    const rightStop = tone === 'clash' ? '#E11D48' : '#00F0FF';
    return (
      <svg
        viewBox="0 0 380 280"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none ${className}`}
      >
        <defs>
          <linearGradient id={`tf-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={leftStop} stopOpacity="0.42" />
            <stop offset="50%" stopColor="#FFB703" stopOpacity="0.56" />
            <stop offset="100%" stopColor={rightStop} stopOpacity="0.42" />
          </linearGradient>
          <radialGradient id={`tf-well-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFB703" stopOpacity="0.14" />
            <stop offset="52%" stopColor="#8B5CF6" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#08080D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="190" cy="144" rx="176" ry="118" fill={`url(#tf-well-${uid})`} />
        <ellipse cx="190" cy="144" rx="166" ry="104" stroke={`url(#tf-rim-${uid})`} strokeWidth="2.2" />
        <ellipse cx="190" cy="144" rx="134" ry="82" stroke="#FDE68A" strokeOpacity="0.24" strokeWidth="1.5" />
        <ellipse cx="190" cy="144" rx="98" ry="58" stroke="#8B5CF6" strokeOpacity="0.28" strokeWidth="1.8" />
        <ellipse cx="190" cy="144" rx="64" ry="38" stroke="#FFB703" strokeOpacity="0.32" strokeWidth="1.4" />
        {/* Solid carved compass ticks (zero dasharray) */}
        <line x1="190" y1="36" x2="190" y2="54" stroke="#FDE68A" strokeOpacity="0.45" strokeWidth="2" />
        <line x1="190" y1="234" x2="190" y2="252" stroke="#FDE68A" strokeOpacity="0.45" strokeWidth="2" />
        <line x1="20" y1="144" x2="40" y2="144" stroke={leftStop} strokeOpacity="0.55" strokeWidth="2" />
        <line x1="340" y1="144" x2="360" y2="144" stroke={rightStop} strokeOpacity="0.55" strokeWidth="2" />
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
            ? 'radial-gradient(circle at 32% 28%, #0F766E 0%, #09131F 76%)'
            : 'radial-gradient(circle at 32% 28%, #9F1239 0%, #190710 76%)',
        border: `2px solid ${accent}`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), 0 3px 0 rgba(3,3,8,0.88)',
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
          background: 'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, transparent 100%)',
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
  const accent = isPlayer ? '#00F0FF' : '#FF2A5F';
  const accentSoft = isPlayer ? '#67E8F9' : '#FFB703';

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
            <stop offset="0%" stopColor={isPlayer ? '#093138' : '#3C0C1D'} stopOpacity="0.98" />
            <stop offset="52%" stopColor={isPlayer ? '#0A1424' : '#1A0A1A'} stopOpacity="0.98" />
            <stop offset="100%" stopColor="#05050A" stopOpacity="1" />
          </linearGradient>
          <linearGradient id={`cb-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accent} stopOpacity="1" />
            <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.86" />
            <stop offset="100%" stopColor={isPlayer ? '#10B981' : '#E11D48'} stopOpacity="0.52" />
          </linearGradient>
        </defs>
        {isPlayer ? (
          <>
            <path
              d="M5,42 Q19,9 131,9 L220,17 Q192,29 192,42 Q192,55 220,67 L131,74 Q19,74 5,42 Z"
              fill="#020206"
              fillOpacity="0.88"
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
              stroke="#FFFFFF"
              strokeOpacity="0.44"
              strokeWidth="1.4"
            />
          </>
        ) : (
          <>
            <path
              d="M221,42 Q207,9 95,9 L6,17 Q34,29 34,42 Q34,55 6,67 L95,74 Q207,74 221,42 Z"
              fill="#020206"
              fillOpacity="0.88"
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
              stroke="#FFFFFF"
              strokeOpacity="0.44"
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
          <polygon points="2,14 4,4 9,9 12,2 15,9 20,4 22,14" fill="#FDE047" stroke="#78350F" strokeWidth="1.4" />
          <circle cx="12" cy="4" r="1.4" fill="#FFFFFF" />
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
              className={`${compact ? 'text-[9.5px]' : 'text-[11.5px]'} font-black text-white truncate leading-none`}
            >
              {name}
            </span>
            <RankCrestShield rank={rank} className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
            {isBot && (
              <span className="shrink-0 rounded px-1 py-[1px] bg-[#451A03] border border-[#FFB703]/80 text-[6px] font-black text-[#FDE68A] uppercase">
                BOT
              </span>
            )}
          </div>
          <p
            className={`${compact ? 'text-[7px]' : 'text-[8px]'} font-bold text-[#CBD5E1] truncate mt-0.5 tabular-nums leading-tight`}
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
 * Pure 2D Sculpted Dark-Liquid Obsidian Scrying Globe with SOLID beveled bronze-gold astrolabe arcs.
 * ZERO strokeDasharray, ZERO blur, ZERO backdrop-filter.
 */
const LiquidLobbyGlobe: React.FC<{
  mode: ArenaMode;
  className?: string;
}> = React.memo(({ mode, className = 'w-[144px] h-[144px]' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const is2v2 = mode === '2v2';

  return (
    <svg viewBox="0 0 168 168" aria-hidden="true" className={`overflow-visible ${className}`}>
      <defs>
        <radialGradient id={`gl-body-${uid}`} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor={is2v2 ? '#00F0FF' : '#C026D3'} stopOpacity="0.88" />
          <stop offset="28%" stopColor={is2v2 ? '#0F766E' : '#4C1D95'} />
          <stop offset="66%" stopColor="#0E0B1E" />
          <stop offset="100%" stopColor="#040408" />
        </radialGradient>
        <linearGradient id={`gl-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="28%" stopColor="#FFB703" />
          <stop offset="72%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
        <linearGradient id={`gl-band-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor={is2v2 ? '#67E8F9' : '#FDE68A'} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`gl-clip-${uid}`}>
          <circle cx="84" cy="84" r="56" />
        </clipPath>
      </defs>

      {/* Solid grounded contact shadow */}
      <ellipse cx="84" cy="150" rx="50" ry="9" fill="#020206" fillOpacity="0.9" />

      {/* Solid sculpted bronze-gold astrolabe arcs (NO strokeDasharray!) */}
      <path
        d="M16,96 A70,70 0 0 1 70,15"
        fill="none"
        stroke={`url(#gl-gold-${uid})`}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M152,72 A70,70 0 0 1 98,153"
        fill="none"
        stroke={`url(#gl-gold-${uid})`}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M26,46 A68,26 -18 0 1 142,122"
        fill="none"
        stroke={is2v2 ? '#00F0FF' : '#8B5CF6'}
        strokeOpacity="0.58"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Astrolabe compass nodes */}
      <circle cx="70" cy="15" r="3.4" fill="#FEF08A" stroke="#78350F" strokeWidth="1" />
      <circle cx="98" cy="153" r="3.4" fill="#FEF08A" stroke="#78350F" strokeWidth="1" />
      <circle cx="16" cy="96" r="2.6" fill={is2v2 ? '#00F0FF' : '#C084FC'} />
      <circle cx="152" cy="72" r="2.6" fill={is2v2 ? '#00F0FF' : '#C084FC'} />

      {/* Thick beveled obsidian-gold ring collar */}
      <circle cx="84" cy="84" r="61" fill="#090713" stroke={`url(#gl-gold-${uid})`} strokeWidth="2.4" />

      {/* Core liquid sphere */}
      <circle cx="84" cy="84" r="56" fill={`url(#gl-body-${uid})`} stroke="#1E1B4B" strokeWidth="1.5" />

      {/* Internal caustic liquid bands */}
      <g clipPath={`url(#gl-clip-${uid})`}>
        <ellipse cx="84" cy="112" rx="70" ry="20" fill={`url(#gl-band-${uid})`} />
        <ellipse cx="78" cy="60" rx="60" ry="15" fill={is2v2 ? '#67E8F9' : '#FFB703'} fillOpacity="0.18" transform="rotate(-12 78 60)" />
        <path d="M28 84 Q84 108 140 84" fill="none" stroke="#FDE68A" strokeOpacity="0.34" strokeWidth="1.4" />
        <path d="M32 66 Q84 86 136 66" fill="none" stroke={is2v2 ? '#00F0FF' : '#C084FC'} strokeOpacity="0.34" strokeWidth="1.2" />
        {/* Lower-right dark terminator */}
        <path d="M128 40 A56 56 0 0 1 40 128 A52 52 0 0 0 128 40 Z" fill="#030208" fillOpacity="0.76" />
        {/* Wet glass specular meniscus highlight */}
        <path d="M40 66 A46 46 0 0 1 88 32 Q64 42 46 70 Z" fill="#FFFFFF" fillOpacity="0.48" />
        <ellipse cx="60" cy="44" rx="10" ry="4.5" fill="#FFFFFF" fillOpacity="0.62" transform="rotate(-28 60 44)" />
        <circle cx="48" cy="56" r="2.2" fill="#FFFFFF" fillOpacity="0.82" />
      </g>

      {/* Inner core sculpted diamond sigil */}
      <polygon
        points="84,65 96,84 84,103 72,84"
        fill={is2v2 ? '#00F0FF' : '#FFB703'}
        fillOpacity="0.24"
        stroke={is2v2 ? '#99F6E4' : '#FEF08A'}
        strokeWidth="1.6"
      />
      <polygon points="84,72 90,84 84,96 78,84" fill="#FFFFFF" fillOpacity="0.28" />
      <circle cx="84" cy="84" r="3.8" fill="#FFFFFF" fillOpacity="0.92" />
    </svg>
  );
});

/**
 * Upgraded Clash VS Emblem: Two sculpted serrated greatswords crossing over a
 * molten-gold/violet octagonal medallion with thick bevels + impact star flash.
 */
const ClashVsEmblem: React.FC<{ className?: string }> = ({ className = 'w-[92px] h-[78px]' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 108 92" aria-hidden="true" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={`vs-med-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="28%" stopColor="#FFB703" />
            <stop offset="68%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
          <radialGradient id={`vs-core-${uid}`} cx="42%" cy="36%" r="64%">
            <stop offset="0%" stopColor="#4C1D95" />
            <stop offset="56%" stopColor="#1B0A2B" />
            <stop offset="100%" stopColor="#08060E" />
          </radialGradient>
          <linearGradient id={`sw-steel-l-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="42%" stopColor="#67E8F9" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
          <linearGradient id={`sw-steel-r-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="42%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#BE123C" />
          </linearGradient>
        </defs>

        {/* Ground cast shadow */}
        <ellipse cx="54" cy="84" rx="34" ry="6" fill="#020206" fillOpacity="0.88" />

        {/* Molten-gold/violet octagonal medallion */}
        <polygon
          points="38,14 70,14 86,32 86,60 70,78 38,78 22,60 22,32"
          fill="#06040C"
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
          stroke="#FDE68A"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* Left sculpted serrated greatsword */}
        <g className="animate-clash-sword-l" style={{ transformOrigin: '54px 46px' }}>
          <polygon
            points="10,12 20,8 28,22 33,20 39,30 44,28 66,58 60,64 28,34 26,38 19,29 14,32"
            fill={`url(#sw-steel-l-${uid})`}
            stroke="#060812"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="15,15 58,56 54,58 14,19" fill="#FFFFFF" fillOpacity="0.65" />
          {/* Crossguard + hilt */}
          <polygon points="56,66 74,48 79,53 61,71" fill="#FFB703" stroke="#451A03" strokeWidth="1.4" />
          <polygon points="69,62 84,77 79,82 64,67" fill="#3B1A06" stroke="#FDE68A" strokeWidth="1" />
          <circle cx="84" cy="81" r="3.8" fill="#00F0FF" stroke="#083344" strokeWidth="1.2" />
        </g>

        {/* Right sculpted serrated greatsword */}
        <g className="animate-clash-sword-r" style={{ transformOrigin: '54px 46px' }}>
          <polygon
            points="98,12 88,8 80,22 75,20 69,30 64,28 42,58 48,64 80,34 82,38 89,29 94,32"
            fill={`url(#sw-steel-r-${uid})`}
            stroke="#160508"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="93,15 50,56 54,58 94,19" fill="#FFFFFF" fillOpacity="0.62" />
          {/* Crossguard + hilt */}
          <polygon points="52,66 34,48 29,53 47,71" fill="#FFB703" stroke="#451A03" strokeWidth="1.4" />
          <polygon points="39,62 24,77 29,82 44,67" fill="#3B1A06" stroke="#FDE68A" strokeWidth="1" />
          <circle cx="24" cy="81" r="3.8" fill="#FF2A5F" stroke="#4C0519" strokeWidth="1.2" />
        </g>

        {/* Impact star flash right where blades cross */}
        <polygon
          points="54,28 57,41 70,46 57,51 54,64 51,51 38,46 51,41"
          fill="#FFFBEB"
          fillOpacity="0.96"
        />
        <polygon points="54,36 56,44 64,46 56,48 54,56 52,48 44,46 52,44" fill="#FFB703" />
        <circle cx="54" cy="46" r="4.2" fill="#FFFFFF" />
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
  const color = secondsLeft <= 5 ? '#FF2A5F' : secondsLeft <= 10 ? '#FFB703' : '#00F0FF';

  return (
    <div
      className="relative w-[72px] h-[72px] rounded-full flex items-center justify-center shrink-0"
      style={{
        background: 'radial-gradient(circle at 34% 28%, #21183C 0%, #090714 70%, #040408 100%)',
        border: '2px solid rgba(253, 230, 138, 0.42)',
        boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.22), 0 5px 0 rgba(2,2,6,0.92)',
      }}
    >
      {/* Static muted ring track */}
      <div className="pointer-events-none absolute inset-[5px] rounded-full border-[5px] border-white/10" />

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

      {/* Glass crescent specular rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[6px] left-[12px] right-[12px] h-[18px] rounded-full"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, transparent 100%)',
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
        <span className="text-[6.5px] font-black uppercase tracking-[0.14em] text-[#FEF3C7]/75 mt-0.5">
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
  const [targetSlotIdx, setTargetSlotIdx] = useState<number>(0);
  const [carouselIdx, setCarouselIdx] = useState<number>(0);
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
  const ellipsis = dotStep === 1 ? '.' : dotStep === 2 ? '..' : '...';
  const fallbackRemainingSec = Math.max(0, Math.ceil((botFallbackTimeoutMs - elapsedMs) / 1000));
  const timerColor =
    clashSecondsLeft <= 5 ? '#FF2A5F' : clashSecondsLeft <= 10 ? '#FFB703' : '#00F0FF';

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
        matchPhaseAttr === 'found' ? 'clash-split-stage-bg' : 'obsidian-multi-realm-bg'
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
          <polygon points="0,40 195,280 0,510" fill="#10B981" fillOpacity="0.09" />
          <polygon points="390,40 195,280 390,510" fill="#E11D48" fillOpacity="0.09" />
          <polygon points="150,0 240,0 206,300 184,300" fill="#FFB703" fillOpacity="0.08" />
          <polygon points="168,600 222,600 204,280 186,280" fill="#8B5CF6" fillOpacity="0.11" />
        </svg>
      )}

      {/* TOP SCULPTED HEADER PLATE */}
      <div className="relative z-20 flex items-center justify-between gap-2 sculpted-glass-panel rounded-2xl px-3 py-2">
        <div className="flex flex-col min-w-0">
          <span className="rpg-engraved-title text-[15.5px] font-black tracking-[0.14em] uppercase text-[#FEF3C7] leading-none">
            {matchPhaseAttr === 'found' ? 'CLASH REVEAL' : 'ASTRAL GATE'}
          </span>
          <span className="text-[9px] font-bold text-[#CBD5E1] tracking-wide mt-0.5 tabular-nums truncate">
            {matchPhaseAttr === 'found'
              ? `${is2v2 ? '2v2 Twin Vessel' : '1v1 Arena'} • Season ${seasonNumber} • Day ${seasonDay}/${seasonTotalDays}`
              : `Searching ${formatSearchClock(elapsedMs)} • Season ${seasonNumber} • Day ${seasonDay}/${seasonTotalDays}`}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCancelAll}
          aria-label="Close Matchmaking"
          className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer btn-close-rune shrink-0 bg-[#1B132C] border border-[#FDE68A]/35"
        >
          <CloseRuneIcon className="w-5.5 h-5.5" />
        </button>
      </div>

      {/* EQUAL-RANK AUTO-BOT NOTIFICATION PLAQUE */}
      {autoBotNotice && (
        <div
          data-testid="auto-bot-notice"
          className="relative z-20 mt-1.5 rounded-xl px-2.5 py-1.5 flex items-center justify-center gap-2 text-[9.5px] font-extrabold text-[#FEF3C7] leading-snug text-center sculpted-glass-panel"
          style={{ borderColor: 'rgba(255, 183, 3, 0.72)' }}
        >
          <VexBossCrestSvg className="w-4 h-4 shrink-0" />
          <span>{autoBotNotice}</span>
        </div>
      )}

      {/* CENTER STAGE: ASTRAL GATE (SEARCHING / RIPPLE BURST) */}
      {(stage === 'searching' || stage === 'ripple_burst') && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center min-h-0">
          {/* Temple floor rings anchored cleanly underneath */}
          <CarvedTempleFloorRings
            tone="gate"
            className="absolute w-[364px] h-[260px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          />

          {/* Interactive Globe + Max 2 Staggered Tapered Ripples + Safe Non-Clipping Orbit Badge */}
          <div
            className={`relative w-[348px] h-[288px] flex items-center justify-center ${
              stage === 'ripple_burst' ? 'animate-lobby-dissolve' : ''
            }`}
          >
            {/* Staggered thick tapered elliptical ripples */}
            <div
              aria-hidden="true"
              className="animate-gate-ripple-1 pointer-events-none absolute w-[240px] h-[126px] rounded-full"
              style={{
                border: `4px solid ${is2v2 ? '#00F0FF' : '#8B5CF6'}`,
                boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45)',
              }}
            />
            <div
              aria-hidden="true"
              className="animate-gate-ripple-2 pointer-events-none absolute w-[240px] h-[126px] rounded-full"
              style={{
                border: `3.5px solid #FFB703`,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35)',
              }}
            />

            {/* 6 Floating Rune Shards on ONE slow rotating wrapper */}
            <div
              aria-hidden="true"
              className="animate-gate-shard-spin pointer-events-none absolute w-[216px] h-[216px]"
            >
              <svg viewBox="0 0 216 216" className="w-full h-full overflow-visible">
                <polygon points="108,4 114,16 108,24 102,16" fill="#FFB703" stroke="#451A03" strokeWidth="1" />
                <polygon points="198,58 190,68 182,62 190,52" fill="#00F0FF" stroke="#083344" strokeWidth="1" />
                <polygon points="198,158 190,148 182,154 190,164" fill="#FF2A5F" stroke="#4C0519" strokeWidth="1" />
                <polygon points="108,212 102,200 108,192 114,200" fill="#C026D3" stroke="#2E1065" strokeWidth="1" />
                <polygon points="18,158 26,148 34,154 26,164" fill="#10B981" stroke="#064E3B" strokeWidth="1" />
                <polygon points="18,58 26,68 34,62 26,52" fill="#FDE68A" stroke="#78350F" strokeWidth="1" />
              </svg>
            </div>

            {/* Central Dark-Liquid Obsidian Globe (ONE breathing wrapper) */}
            <div className="animate-globe-breathe relative z-10">
              <LiquidLobbyGlobe mode={draftMode} className="w-[144px] h-[144px]" />
            </div>

            {/* Revolving Player Crescent Badge — strictly clamped inside 390px viewport! */}
            <div className="animate-badge-safe-orbit pointer-events-none absolute z-20 flex items-center justify-center">
              <CrescentProfileBadge
                side="player"
                name={player.username}
                rank={player.rank}
                rp={player.rp}
                wins={player.wins}
                losses={player.losses}
                avatarUrl={playerPhotoUrl}
                compact
                showReflection
              />
            </div>

            {/* Match-found shockwave burst */}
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

          {/* Sculpted Liquid-Glass Status Capsule */}
          <div className="mt-2 sculpted-glass-panel rounded-2xl px-4 py-2 flex flex-col items-center text-center gap-1 max-w-[348px] w-full">
            <p className="text-[12.5px] font-black text-[#FEF3C7] tracking-wide">
              {stage === 'ripple_burst'
                ? 'Gate Synchronized — Opponent Locked!'
                : `Searching the Gate for an opponent${ellipsis}`}
            </p>
            <p className="text-[9.5px] font-bold text-[#94A3B8] tabular-nums">
              {stage === 'ripple_burst'
                ? 'Opening Clash Arena...'
                : fallbackRemainingSec > 0
                  ? `Real players preferred • Equal-rank Gate Bot in ${fallbackRemainingSec}s`
                  : `Matching equal-rank Gate Bot (${suggestedBot.name})...`}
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

          {/* THICK SCULPTED BEVELED LIQUID-GLASS 65/35 ADVANTAGE BAR */}
          <div className="relative z-10 w-full max-w-[354px] flex flex-col gap-1">
            <div className="flex items-center justify-between text-[8px] font-black uppercase tracking-wider px-0.5">
              <span className="text-[#67E8F9] tabular-nums truncate max-w-[110px]">
                {player.username} {advantage.playerPct}%
              </span>
              <span
                data-testid="clash-advantage-badge"
                className={`rounded-full px-2 py-[2px] border text-[7px] font-black tracking-[0.11em] ${
                  advantage.side === 'player'
                    ? 'bg-[#042F2E] border-[#00F0FF] text-[#99F6E4]'
                    : advantage.side === 'opponent'
                      ? 'bg-[#4C0519] border-[#FF2A5F] text-[#FECDD3]'
                      : 'bg-[#1E1B4B] border-[#8B5CF6] text-[#E9D5FF]'
                }`}
              >
                {advantage.side === 'player'
                  ? `← ADVANTAGE (${advantage.reason})`
                  : advantage.side === 'opponent'
                    ? `ADVANTAGE → (${advantage.reason})`
                    : 'EVEN MATCHUP'}
              </span>
              <span className="text-[#FDA4AF] tabular-nums">{advantage.opponentPct}%</span>
            </div>

            {/* Deeply recessed beveled bronze/obsidian trench */}
            <div
              className="relative w-full h-5 rounded-full overflow-hidden flex p-[2px]"
              style={{
                background: 'linear-gradient(180deg, #05050A 0%, #141022 100%)',
                border: '1.8px solid rgba(253, 230, 138, 0.52)',
                boxShadow: 'inset 0 2px 0 rgba(0,0,0,0.92), 0 3px 0 rgba(2,2,6,0.9)',
              }}
            >
              <div className="relative w-full h-full rounded-full overflow-hidden flex">
                {/* Player Emerald-Cyan liquid fill */}
                <div
                  data-testid="advantage-bar-player"
                  className="relative h-full overflow-hidden"
                  style={{
                    width: `${advantage.playerPct}%`,
                    background:
                      'linear-gradient(180deg, #99F6E4 0%, #00F0FF 28%, #10B981 74%, #064E3B 100%)',
                  }}
                >
                  {/* Internal static liquid bubbles */}
                  <span className="pointer-events-none absolute top-[3px] left-[18%] w-1.5 h-1.5 rounded-full bg-white/55" />
                  <span className="pointer-events-none absolute bottom-[3px] left-[52%] w-1 h-1 rounded-full bg-white/45" />
                  <span className="pointer-events-none absolute top-[2px] right-[12%] w-1.5 h-1.5 rounded-full bg-[#FEF08A]/75" />
                </div>
                {/* Opponent Crimson-Amber liquid fill */}
                <div
                  data-testid="advantage-bar-opponent"
                  className="relative h-full overflow-hidden"
                  style={{
                    width: `${advantage.opponentPct}%`,
                    background:
                      'linear-gradient(180deg, #FEF08A 0%, #FFB703 22%, #FF2A5F 62%, #881337 100%)',
                  }}
                >
                  <span className="pointer-events-none absolute top-[3px] right-[26%] w-1.5 h-1.5 rounded-full bg-white/50" />
                </div>

                {/* 12 static calibration tick notches */}
                <div className="pointer-events-none absolute inset-0 flex justify-evenly">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <span key={`tick-${i}`} className="w-[1px] h-full bg-[#05050A]/50" />
                  ))}
                </div>

                {/* Center meniscus spark flare at exact division */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 w-[4px] -ml-[2px]"
                  style={{
                    left: `${advantage.playerPct}%`,
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FFB703 50%, #FFFFFF 100%)',
                  }}
                />
              </div>

              {/* Upper glossy wet meniscus highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[2px] left-2 right-2 h-[4px] rounded-full bg-white/35"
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
                  className="rounded-xl px-2.5 h-8 sculpted-glass-panel text-[9px] font-black uppercase tracking-[0.11em] text-[#FEF08A] cursor-pointer btn-equip-confirm whitespace-nowrap"
                  style={{ borderColor: 'rgba(255, 183, 3, 0.72)' }}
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
          <div className="relative z-10 sculpted-glass-panel rounded-full px-4 py-1.5 text-[10px] font-extrabold text-[#F8FAFC] tabular-nums">
            {is2v2 ? '2v2 Twin Vessel' : '1v1 Arena'} •{' '}
            <span className="text-[#34D399]">Win +{winPreview} RP</span> •{' '}
            <span className="text-[#FCA5A5]">Loss {lossPreview} RP</span>
          </div>

          {deckEditedDuringCountdown && (
            <p className="relative z-10 text-[9px] font-extrabold text-[#67E8F9]">
              Deck updated — new loadout will deploy when Clash begins.
            </p>
          )}
        </div>
      )}

      {/* BOTTOM SCULPTED CONTROLS */}
      <div className="relative z-20 flex flex-col gap-2">
        {matchPhaseAttr === 'searching' ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="mode-1v1-btn"
                onClick={() => setDraftMode('1v1')}
                className={`rounded-2xl h-12 px-2 flex flex-col items-center justify-center cursor-pointer btn-orb-tap ${
                  draftMode === '1v1'
                    ? 'sculpted-glass-panel text-[#FEF3C7]'
                    : 'bg-[#0C0916] border border-white/15 text-[#94A3B8]'
                }`}
                style={
                  draftMode === '1v1'
                    ? {
                        background:
                          'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, transparent 26%), linear-gradient(180deg, #5B21B6 0%, #240D4A 100%)',
                        borderColor: '#FFB703',
                      }
                    : undefined
                }
              >
                <span className="text-[11px] font-black tracking-wider uppercase leading-none">
                  1V1 ARENA
                </span>
                <span className="text-[8px] font-bold opacity-90 mt-0.5 tabular-nums leading-none">
                  Solo • Win +{base1v1WinRp} RP
                </span>
              </button>

              <button
                type="button"
                data-testid="mode-2v2-btn"
                onClick={() => setDraftMode('2v2')}
                className={`rounded-2xl h-12 px-2 flex flex-col items-center justify-center cursor-pointer btn-orb-tap ${
                  draftMode === '2v2'
                    ? 'sculpted-glass-panel text-[#CCFBF1]'
                    : 'bg-[#0C0916] border border-white/15 text-[#94A3B8]'
                }`}
                style={
                  draftMode === '2v2'
                    ? {
                        background:
                          'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, transparent 26%), linear-gradient(180deg, #0F766E 0%, #062E2B 100%)',
                        borderColor: '#00F0FF',
                      }
                    : undefined
                }
              >
                <span className="text-[11px] font-black tracking-wider uppercase leading-none">
                  2V2 TWIN VESSEL
                </span>
                <span className="text-[8px] font-bold opacity-90 mt-0.5 tabular-nums leading-none">
                  Duo • Win +{base2v2WinRp} RP
                </span>
              </button>
            </div>

            <button
              type="button"
              data-testid="cancel-matchmaking-btn"
              onClick={handleCancelAll}
              className="h-10.5 rounded-full text-[11px] font-black uppercase tracking-[0.18em] text-[#FECDD3] cursor-pointer btn-primary-sculpted"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.18) 0%, transparent 28%), linear-gradient(180deg, #881337 0%, #300712 100%)',
                border: '1.5px solid rgba(255, 42, 95, 0.72)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 4px 0 #140206',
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
              className="h-11 rounded-2xl text-[10.5px] font-black uppercase tracking-wider text-[#FECDD3] cursor-pointer btn-orb-tap"
              style={{
                background: 'linear-gradient(180deg, #4C0519 0%, #1C050C 100%)',
                border: '1.5px solid rgba(255, 42, 95, 0.65)',
                boxShadow: '0 4px 0 #0A0205',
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
              <span className="rpg-engraved-title text-[13.5px] font-black uppercase tracking-[0.12em] text-[#FEF3C7] truncate">
                Quick Edit Deck
              </span>
              <span
                className="rounded-full px-2 py-0.5 border text-[9px] font-black tabular-nums shrink-0"
                style={{
                  borderColor: timerColor,
                  color: timerColor,
                  background: 'rgba(8, 8, 16, 0.96)',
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
              className="rounded-xl px-3 h-7 bg-[#22193B] border border-[#FDE68A]/50 text-[9.5px] font-black uppercase text-[#FEF3C7] cursor-pointer btn-close-rune shrink-0"
            >
              Done
            </button>
          </div>

          {deckNotice && (
            <div className="rounded-xl px-2.5 py-1 sculpted-glass-panel border-[#FFB703]/70 text-[9.5px] font-bold text-[#FEF3C7] text-center shrink-0">
              {deckNotice}
            </div>
          )}

          {/* EXACT SCULPTED S1–S5 SOCKET TRAY (ZERO border-dashed!) */}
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
                      ? 'sculpted-glass-panel text-[#FEF3C7]'
                      : card
                        ? 'sculpted-glass-panel text-white'
                        : 'sculpted-socket-well text-white/55'
                  }`}
                  style={{
                    borderColor: isPendingReplace
                      ? '#FFB703'
                      : isTarget
                        ? '#00F0FF'
                        : card
                          ? 'rgba(16, 185, 129, 0.72)'
                          : 'rgba(253, 230, 138, 0.28)',
                  }}
                >
                  <span
                    className="text-[7px] font-black uppercase tracking-wider leading-none"
                    style={{ color: isTarget ? '#00F0FF' : '#FDE68A' }}
                  >
                    S{idx + 1}
                  </span>
                  {card ? (
                    <>
                      <div className="w-8.5 h-7.5 rounded-md overflow-hidden border border-[#FDE68A]/50 bg-[#07060E]">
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
                      <span className="text-[6.5px] font-bold text-[#67E8F9] tabular-nums leading-none">
                        {getCardCurrentHp(card)}/{getCardMaxHp(card)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[18px] font-black text-[#FDE68A]/60 leading-none">+</span>
                      <span className="text-[6.5px] font-bold uppercase tracking-wide text-[#94A3B8]">
                        Empty
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* VIRTUALIZED REAL HORIZONTAL SWIPEABLE CAROUSEL (renders only index ±2!) */}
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
                      <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded-full px-2 py-[2px] bg-[#042F2E] border border-[#00F0FF] text-[7px] font-black uppercase tracking-wider text-[#99F6E4]">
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
              className="absolute left-1 z-30 w-8 h-8 rounded-full sculpted-glass-panel text-[#FEF3C7] text-[14px] font-black disabled:opacity-30 cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next card"
              disabled={safeCarouselIdx >= player.deck.length - 1}
              onClick={() => setCarouselIdx((i) => Math.min(player.deck.length - 1, i + 1))}
              className="absolute right-1 z-30 w-8 h-8 rounded-full sculpted-glass-panel text-[#FEF3C7] text-[14px] font-black disabled:opacity-30 cursor-pointer"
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
                          background: 'linear-gradient(180deg, #065F46 0%, #022C22 100%)',
                          border: '1.5px solid #00F0FF',
                          color: '#CCFBF1',
                        }
                      : {
                          background: 'linear-gradient(180deg, #6D28D9 0%, #2E1065 100%)',
                          border: '1.5px solid #FDE68A',
                          color: '#FEF3C7',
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
                          ? 'bg-[#0F766E] border border-[#00F0FF] text-white'
                          : 'sculpted-socket-well text-[#94A3B8]'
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
                          ? '2px solid #FFB703'
                          : isEquipped
                            ? '1.5px solid #00F0FF'
                            : '1px solid rgba(255,255,255,0.2)',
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
                        <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#00F0FF] border border-[#042F2E]" />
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
            className="w-[320px] h-[320px] rounded-full border-4 border-[#FFB703]"
            style={{
              background:
                'radial-gradient(circle, #030306 0%, #090612 68%, #1E0B3B 92%, #00F0FF 100%)',
            }}
          />
        </div>
      )}
    </div>
  );
};
