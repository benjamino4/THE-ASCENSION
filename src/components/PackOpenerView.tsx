import React, { useEffect, useId, useRef, useState } from 'react';
import {
  getCardDisplayHp,
  type CardRarity,
  type CardSpecial,
  type CardStarTier,
  type OpenedPackResult,
  type PackDropResult,
  type PlayerState,
  type ShadowCard,
} from '../gameState';
import { openServerPack } from '../apiClient';
import {
  CardBackFoilSvg,
  CardRarityGem,
  CloseRuneIcon,
  CoreCoinIcon,
  RarityBurstSvg,
} from '../icons';
import { LiquidGlassOverlay, useEdgeSwipeBack } from './LiquidGlassSurface';
import { RpgCard } from './RpgCard';

type PackStage = 'idle' | 'requesting' | 'tearing' | 'deal' | 'flipping' | 'revealed' | 'summary';
type TearPhase = 'shake' | 'split';

const PACK_COST = 40;
const REQUEST_SAFETY_TIMEOUT_MS = 6000;

const VALID_RARITIES: Set<CardRarity> = new Set([
  'COMMON',
  'RARE',
  'MYTHIC',
  'EPIC',
  'SHADOW',
  'LEGENDARY',
]);
const VALID_SPECIALS: Set<CardSpecial> = new Set([
  'Double Attack',
  'Pierce',
  'Shield',
  'Drain',
  'Heal',
  'Steal',
]);

function normalizeDropCard(drop: PackDropResult, idx: number): PackDropResult {
  const raw = (drop?.card ?? {}) as Partial<ShadowCard>;
  const rarity: CardRarity = raw.rarity && VALID_RARITIES.has(raw.rarity) ? raw.rarity : 'COMMON';
  const special: CardSpecial =
    raw.special && VALID_SPECIALS.has(raw.special) ? raw.special : 'Pierce';
  const atk = typeof raw.atk === 'number' && Number.isFinite(raw.atk) ? Math.max(1, raw.atk) : 3;
  const def = typeof raw.def === 'number' && Number.isFinite(raw.def) ? Math.max(1, raw.def) : 3;
  const hp =
    typeof raw.hp === 'number' && Number.isFinite(raw.hp)
      ? Math.max(1, raw.hp)
      : getCardDisplayHp({ atk, def });
  const rawStar =
    typeof raw.starTier === 'number' && Number.isFinite(raw.starTier)
      ? Math.min(5, Math.max(0, Math.round(raw.starTier)))
      : rarity === 'LEGENDARY'
        ? 5
        : rarity === 'SHADOW'
          ? 4
          : rarity === 'MYTHIC' || rarity === 'EPIC'
            ? 3
            : rarity === 'RARE'
              ? 2
              : 1;
  const isShadow = rarity === 'SHADOW';
  const frozen = Boolean(raw.frozen || isShadow || raw.penaltyTag?.includes('FROZEN'));

  const card: ShadowCard = {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `pack-drop-${Date.now()}-${idx}`,
    sourceCardId: raw.sourceCardId ?? raw.id,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : `Ascended Vessel #${idx + 1}`,
    rarity,
    cost: typeof raw.cost === 'number' ? raw.cost : Math.max(1, Math.min(5, Math.ceil((atk + def) / 3))),
    power: typeof raw.power === 'string' && raw.power ? raw.power : `ATK ${atk}`,
    atk,
    def,
    hp,
    baseAtk: raw.baseAtk ?? atk,
    baseDef: raw.baseDef ?? def,
    baseHp: raw.baseHp ?? hp,
    special,
    penaltyTag: frozen ? (raw.penaltyTag ?? 'FROZEN -20%') : raw.penaltyTag,
    mythicPenalty: raw.mythicPenalty,
    upgradeLevel: typeof raw.upgradeLevel === 'number' ? raw.upgradeLevel : 0,
    starTier: rawStar as CardStarTier,
    artSourceName: raw.artSourceName,
    artMotifKey: raw.artMotifKey,
    visualColor: raw.visualColor,
    effectId: raw.effectId,
    effectParams: raw.effectParams,
    serialNumber: raw.serialNumber,
    existingCount: raw.existingCount,
    maxSupply: raw.maxSupply ?? null,
    frozen,
    equipped: Boolean(raw.equipped),
  };

  return {
    card,
    isDuplicate: Boolean(drop?.isDuplicate),
    duplicateCores:
      typeof drop?.duplicateCores === 'number' && Number.isFinite(drop.duplicateCores)
        ? drop.duplicateCores
        : 0,
  };
}

function normalizeOpenedResult(opened: OpenedPackResult): OpenedPackResult {
  const c0 = normalizeDropCard(opened.cards[0], 0);
  const c1 = normalizeDropCard(opened.cards[1] ?? opened.cards[0], 1);
  return {
    cards: [c0, c1],
    totalDuplicateCores:
      typeof opened.totalDuplicateCores === 'number'
        ? opened.totalDuplicateCores
        : c0.duplicateCores + c1.duplicateCores,
    unlockedFoil: opened.unlockedFoil ?? null,
    packCost: typeof opened.packCost === 'number' ? opened.packCost : PACK_COST,
  };
}

const ObsidianRunePackGraphic: React.FC<{
  part: 'full' | 'top' | 'bottom';
  seamGlow?: boolean;
  uid: string;
}> = ({ part, seamGlow = false, uid }) => {
  const clipId = part === 'top' ? `packTopClip-${uid}` : part === 'bottom' ? `packBotClip-${uid}` : undefined;

  const topTeeth = Array.from({ length: 18 }, (_, i) => {
    const x1 = 22 + i * 11;
    const xMid = x1 + 5.5;
    const x2 = x1 + 11;
    return `L${xMid},6 L${x2},14`;
  }).join(' ');
  const bottomTeeth = Array.from({ length: 18 }, (_, i) => {
    const x1 = 220 - i * 11;
    const xMid = x1 - 5.5;
    const x2 = x1 - 11;
    return `L${xMid},306 L${x2},298`;
  }).join(' ');
  const bodyPath = `M22,14 ${topTeeth} L222,14 L222,298 ${bottomTeeth} L22,298 Z`;

  return (
    <svg
      viewBox="0 0 244 314"
      fill="none"
      className="w-full h-full select-none pointer-events-none"
      shapeRendering="geometricPrecision"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`obsFoil-${uid}`} x1="24" y1="16" x2="220" y2="296" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B2B45" />
          <stop offset="0.34" stopColor="#261B2E" />
          <stop offset="0.68" stopColor="#1B1322" />
          <stop offset="100%" stopColor="#120C17" />
        </linearGradient>
        <linearGradient id={`goldFrame-${uid}`} x1="22" y1="14" x2="222" y2="298" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" />
          <stop offset="0.24" stopColor="#FFD479" />
          <stop offset="0.54" stopColor="#F5B94A" />
          <stop offset="0.8" stopColor="#FFD479" />
          <stop offset="100%" stopColor="#9C6419" />
        </linearGradient>
        <linearGradient id={`crimpMetal-${uid}`} x1="22" y1="6" x2="222" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D4415" />
          <stop offset="0.28" stopColor="#F5B94A" />
          <stop offset="0.5" stopColor="#FFF6E9" />
          <stop offset="0.72" stopColor="#C98223" />
          <stop offset="100%" stopColor="#4F300D" />
        </linearGradient>
        <linearGradient id={`innerWell-${uid}`} x1="48" y1="54" x2="196" y2="258" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#281D32" />
          <stop offset="0.5" stopColor="#1A1322" />
          <stop offset="100%" stopColor="#110B16" />
        </linearGradient>
        <linearGradient id={`sigilGold-${uid}`} x1="86" y1="98" x2="158" y2="212" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6E9" />
          <stop offset="0.4" stopColor="#FFD479" />
          <stop offset="0.78" stopColor="#F5B94A" />
          <stop offset="100%" stopColor="#8C5B14" />
        </linearGradient>
        <pattern id={`foilHatch-${uid}`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="10" stroke="#F26B7A" strokeOpacity="0.13" strokeWidth="1" />
          <line x1="5" y1="0" x2="5" y2="10" stroke="#FFD479" strokeOpacity="0.09" strokeWidth="0.75" />
        </pattern>
        <pattern id={`microDiamond-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M8 1L15 8L8 15L1 8Z" stroke="#FFD479" strokeOpacity="0.18" strokeWidth="0.7" fill="none" />
          <circle cx="8" cy="8" r="0.9" fill="#FFF6E9" fillOpacity="0.26" />
        </pattern>
        {part === 'top' && (
          <clipPath id={`packTopClip-${uid}`}>
            <polygon points="0,0 244,0 244,108 214,116 184,102 156,118 122,98 88,116 58,104 28,114 0,108" />
          </clipPath>
        )}
        {part === 'bottom' && (
          <clipPath id={`packBotClip-${uid}`}>
            <polygon points="0,108 28,114 58,104 88,116 122,98 156,118 184,102 214,116 244,108 244,314 0,314" />
          </clipPath>
        )}
      </defs>

      <g clipPath={clipId ? `url(#${clipId})` : undefined}>
        {part === 'full' && (
          <rect x="30" y="22" width="200" height="284" rx="4" fill="#0E0A12" fillOpacity="0.88" />
        )}

        <path d={bodyPath} fill={`url(#obsFoil-${uid})`} stroke="#0E0A12" strokeWidth="3.5" strokeLinejoin="round" />

        <rect x="24" y="34" width="196" height="244" fill={`url(#microDiamond-${uid})`} />
        <rect x="24" y="34" width="196" height="244" fill={`url(#foilHatch-${uid})`} />

        <path
          d={`M22,14 ${topTeeth} L222,14 L222,36 L22,36 Z`}
          fill={`url(#crimpMetal-${uid})`}
          stroke="#1E0E04"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {Array.from({ length: 24 }, (_, idx) => (
          <line
            key={`tc-${idx}`}
            x1={28 + idx * 8}
            y1="14"
            x2={28 + idx * 8}
            y2="35"
            stroke={idx % 2 === 0 ? '#FFFBEB' : '#451A03'}
            strokeOpacity={idx % 2 === 0 ? 0.34 : 0.65}
            strokeWidth="1"
          />
        ))}
        <path
          d={`M22,276 L222,276 L222,298 ${bottomTeeth} L22,298 Z`}
          fill={`url(#crimpMetal-${uid})`}
          stroke="#1E0E04"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {Array.from({ length: 24 }, (_, idx) => (
          <line
            key={`bc-${idx}`}
            x1={28 + idx * 8}
            y1="277"
            x2={28 + idx * 8}
            y2="298"
            stroke={idx % 2 === 0 ? '#FFFBEB' : '#451A03'}
            strokeOpacity={idx % 2 === 0 ? 0.3 : 0.65}
            strokeWidth="1"
          />
        ))}

        <rect
          x="26"
          y="39"
          width="192"
          height="234"
          rx="6"
          fill="none"
          stroke={`url(#goldFrame-${uid})`}
          strokeWidth="4.2"
        />
        <rect
          x="31"
          y="44"
          width="182"
          height="224"
          rx="4"
          fill="none"
          stroke="#05020C"
          strokeWidth="1.6"
        />

        {[58, 84, 110, 136, 162, 188, 214, 240].map((ry, idx) => (
          <g key={`rune-${idx}`} opacity="0.88">
            <path
              d={
                idx % 2 === 0
                  ? `M36,${ry} L41,${ry - 6} L46,${ry} L41,${ry + 6} Z`
                  : `M37,${ry - 4} L45,${ry + 4} M45,${ry - 4} L37,${ry + 4}`
              }
              fill={idx % 2 === 0 ? '#A855F7' : 'none'}
              fillOpacity="0.45"
              stroke="#FDE68A"
              strokeWidth="1"
            />
            <path
              d={
                idx % 2 === 0
                  ? `M198,${ry} L203,${ry - 6} L208,${ry} L203,${ry + 6} Z`
                  : `M199,${ry - 4} L207,${ry + 4} M207,${ry - 4} L199,${ry + 4}`
              }
              fill={idx % 2 === 0 ? '#A855F7' : 'none'}
              fillOpacity="0.45"
              stroke="#FDE68A"
              strokeWidth="1"
            />
          </g>
        ))}

        <rect
          x="50"
          y="50"
          width="144"
          height="212"
          rx="5"
          fill={`url(#innerWell-${uid})`}
          stroke={`url(#goldFrame-${uid})`}
          strokeWidth="2.2"
        />
        <rect
          x="54"
          y="54"
          width="136"
          height="204"
          rx="3"
          fill="none"
          stroke="#C084FC"
          strokeOpacity="0.35"
          strokeWidth="0.9"
        />

        {[
          [58, 58],
          [186, 58],
          [58, 254],
          [186, 254],
        ].map(([cx, cy], idx) => (
          <g key={`rv-${idx}`}>
            <circle cx={cx} cy={cy} r="4.2" fill="#451A03" stroke="#FEF3C7" strokeWidth="1" />
            <circle cx={cx - 0.8} cy={cy - 0.8} r="1.4" fill="#FFFBEB" />
          </g>
        ))}

        <g transform="translate(122, 158)">
          <circle cx="0" cy="0" r="54" fill="#2A1C34" stroke="#F5B94A" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="47" fill="none" stroke="#FFD479" strokeWidth="1.4" strokeDasharray="6 3" />
          <polygon points="0,-46 39,23 -39,23" fill="none" stroke="#F26B7A" strokeOpacity="0.7" strokeWidth="1.4" />
          <polygon points="0,46 39,-23 -39,-23" fill="none" stroke="#FFD479" strokeOpacity="0.6" strokeWidth="1.2" />
          <polygon points="0,-40 28,-8 18,34 0,44 -18,34 -28,-8" fill="#181120" stroke="#0E0A12" strokeWidth="3" />
          <polygon points="0,-38 25,-8 15,31 0,40 -15,31 -25,-8" fill={`url(#sigilGold-${uid})`} stroke="#FFF6E9" strokeWidth="1.2" />
          <polygon points="0,-24 14,0 0,24 -14,0" fill="#22172C" stroke="#FFD479" strokeWidth="1.3" />
          <polygon points="0,-17 8,0 0,17 -8,0" fill="#F26B7A" />
          <polygon points="0,-13 3.5,0 0,13 -3.5,0" fill="#FFF6E9" />
          <polygon points="-16,-33 -8,-48 0,-36 8,-48 16,-33 10,-28 -10,-28" fill={`url(#sigilGold-${uid})`} stroke="#4F300D" strokeWidth="1.2" />
        </g>

        <polygon points="64,66 180,66 174,84 70,84" fill="#1C1422" stroke="#F5B94A" strokeWidth="1.2" />
        <text
          x="122"
          y="78.5"
          textAnchor="middle"
          fill="#FFF6E9"
          fontSize="9.5"
          fontWeight="900"
          letterSpacing="2.4"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          THE ASCENDED
        </text>

        <polygon points="72,226 172,226 178,244 66,244" fill="#1C1422" stroke="#F26B7A" strokeWidth="1.2" />
        <text
          x="122"
          y="238.5"
          textAnchor="middle"
          fill="#FFD479"
          fontSize="8.5"
          fontWeight="900"
          letterSpacing="2"
        >
          2 VESSELS • RUNE SEAL
        </text>

        <path
          d="M24,108 L58,104 L88,116 L122,98 L156,118 L184,102 L220,108"
          stroke="#0E0A12"
          strokeWidth={seamGlow ? 5 : 2.8}
          strokeLinejoin="round"
        />
        <path
          d="M24,108 L58,104 L88,116 L122,98 L156,118 L184,102 L220,108"
          stroke={seamGlow ? '#FFF6E9' : '#FFD479'}
          strokeOpacity={seamGlow ? 1 : 0.85}
          strokeWidth={seamGlow ? 2.6 : 1.5}
          strokeLinejoin="round"
        />
        {part === 'full' && (
          <path
            d="M24,108 L58,104 L88,116 L122,98 L156,118 L184,102 L220,108"
            stroke="#F26B7A"
            strokeOpacity="0.48"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        )}

        <polygon points="27,39 138,39 68,272 27,272" fill="#FFF6E9" fillOpacity="0.09" />
        <polygon points="56,39 94,39 42,190 27,190" fill="#FFD479" fillOpacity="0.11" />
        <polygon points="168,39 217,39 217,272 118,272" fill="#0E0A12" fillOpacity="0.24" />

        <path
          d="M28,270 L28,41 L216,41"
          stroke="#FFF6E9"
          strokeOpacity="0.65"
          strokeWidth="1"
          strokeLinecap="round"
        />

        <circle cx="68" cy="116" r="1.8" fill="#FFF6E9" />
        <circle cx="176" cy="134" r="2.1" fill="#F26B7A" />
        <circle cx="74" cy="198" r="1.6" fill="#6BCBEF" />
        <circle cx="174" cy="204" r="1.9" fill="#FFD479" />
      </g>
    </svg>
  );
};

const SculptedProgressRingSvg: React.FC = () => (
  <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12 animate-pack-ring-spin" aria-hidden="true">
    <circle cx="32" cy="32" r="25" stroke="#261C31" strokeWidth="5" />
    <circle
      cx="32"
      cy="32"
      r="25"
      stroke="#FFD479"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeDasharray="68 92"
    />
    <circle
      cx="32"
      cy="32"
      r="19"
      stroke="#6BCBEF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeDasharray="34 86"
    />
  </svg>
);

export const PackOpenerView: React.FC<{
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  onOpenDeck: () => void;
  onClose: () => void;
  onNotice: (msg: string) => void;
}> = ({ player, setPlayer, onOpenDeck, onClose, onNotice }) => {
  const uid = useId().replace(/:/g, '');
  const [stage, setStage] = useState<PackStage>('idle');
  const [tearPhase, setTearPhase] = useState<TearPhase>('shake');
  const [opened, setOpened] = useState<OpenedPackResult | null>(null);
  const [flipped, setFlipped] = useState<[boolean, boolean]>([false, false]);
  const [burstReady, setBurstReady] = useState<[boolean, boolean]>([false, false]);
  const [collecting, setCollecting] = useState(false);
  const [swipeProgress, setSwipeProgress] = useState(0);

  const timersRef = useRef<number[]>([]);
  const safetyTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const swipeStartXRef = useRef<number | null>(null);
  const unsealingRef = useRef(false);
  const playerRef = useRef(player);
  const onNoticeRef = useRef(onNotice);
  const setPlayerRef = useRef(setPlayer);
  const onCloseRef = useRef(onClose);

  playerRef.current = player;
  onNoticeRef.current = onNotice;
  setPlayerRef.current = setPlayer;
  onCloseRef.current = onClose;

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      if (!mountedRef.current) return;
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    mountedRef.current = true;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearTimers();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      mountedRef.current = false;
      window.removeEventListener('keydown', handleKey);
      clearTimers();
    };
  }, []);

  const handleUnsealPack = async () => {
    if (
      stage === 'requesting' ||
      stage === 'tearing' ||
      stage === 'deal' ||
      collecting ||
      unsealingRef.current
    ) {
      return;
    }
    const current = playerRef.current;
    const packPrice = opened?.packCost ?? PACK_COST;
    if (current.cores < packPrice) {
      onNoticeRef.current(`Not enough Cores — need ${packPrice}`);
      return;
    }

    clearTimers();
    unsealingRef.current = true;
    setSwipeProgress(0);
    swipeStartXRef.current = null;
    setStage('requesting');

    let timedOut = false;
    safetyTimerRef.current = window.setTimeout(() => {
      if (!mountedRef.current) return;
      timedOut = true;
      unsealingRef.current = false;
      clearTimers();
      setStage('idle');
      onNoticeRef.current('Unseal timed out — check connection and try again.');
    }, REQUEST_SAFETY_TIMEOUT_MS);

    try {
      const res = await openServerPack('obsidian-rune-pack', {
        timeoutMs: REQUEST_SAFETY_TIMEOUT_MS,
      });
      if (!mountedRef.current || timedOut) return;

      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }

      if (!res?.opened || !Array.isArray(res.opened.cards) || res.opened.cards.length < 2) {
        throw new Error('Malformed pack response — no vessels returned.');
      }

      const safeOpened = normalizeOpenedResult(res.opened);

      // Immediately update authoritative Cores & inventory from server
      setPlayerRef.current(() => res.player);
      setOpened(safeOpened);
      setFlipped([false, false]);
      setBurstReady([false, false]);
      setCollecting(false);
      setTearPhase('shake');
      setStage('tearing');

      scheduleTimer(() => {
        setTearPhase('split');
      }, 240);

      scheduleTimer(() => {
        setStage('deal');
      }, 760);

      scheduleTimer(() => {
        setStage('flipping');
      }, 980);
    } catch (err) {
      if (!mountedRef.current || timedOut) return;
      clearTimers();
      const msg = err instanceof Error ? err.message : 'Unable to unseal pack.';
      onNoticeRef.current(msg);
      setStage('idle');
    } finally {
      unsealingRef.current = false;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'idle') return;
    swipeStartXRef.current = e.clientX;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture error
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'idle' || swipeStartXRef.current === null) return;
    const dx = Math.abs(e.clientX - swipeStartXRef.current);
    const pct = Math.min(1, dx / 76);
    setSwipeProgress(pct);
    if (pct >= 1) {
      swipeStartXRef.current = null;
      void handleUnsealPack();
    }
  };

  const handlePointerUp = () => {
    if (swipeStartXRef.current !== null) {
      swipeStartXRef.current = null;
      setSwipeProgress(0);
    }
  };

  const handleFlipCard = (idx: 0 | 1) => {
    if ((stage !== 'deal' && stage !== 'flipping') || flipped[idx] || !opened) return;
    const nextFlipped: [boolean, boolean] = [...flipped] as [boolean, boolean];
    nextFlipped[idx] = true;
    setFlipped(nextFlipped);
    if (stage === 'deal') setStage('flipping');

    scheduleTimer(() => {
      setBurstReady((prev) => {
        const copy: [boolean, boolean] = [...prev] as [boolean, boolean];
        copy[idx] = true;
        return copy;
      });
    }, 260);

    if (nextFlipped[0] && nextFlipped[1]) {
      scheduleTimer(() => {
        setStage('revealed');
      }, 360);
      scheduleTimer(() => {
        setStage('summary');
      }, 620);
    }
  };

  const handleCollectAll = () => {
    if (collecting) return;
    setCollecting(true);
    scheduleTimer(() => {
      setCollecting(false);
      setOpened(null);
      setFlipped([false, false]);
      setBurstReady([false, false]);
      setStage('idle');
      onNoticeRef.current('Cards stored in Shadow Arsenal!');
    }, 320);
  };

  const handleClose = () => {
    clearTimers();
    onCloseRef.current();
  };

  const showRevealStage =
    (stage === 'deal' || stage === 'flipping' || stage === 'revealed' || stage === 'summary') &&
    Boolean(opened);
  const displayPackPrice = opened?.packCost ?? PACK_COST;
  const swipeHandlers = useEdgeSwipeBack(handleClose, stage === 'idle' || stage === 'summary');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Obsidian Rune Pack Opener"
      data-testid="pack-opener-screen"
      data-engine="pure-svg-2d"
      data-pack-stage={stage}
      {...swipeHandlers}
      className="realm-abyssal-rift rpg-contain absolute inset-0 bottom-[64px] z-40 flex flex-col justify-between overflow-hidden animate-window-enter select-none"
    >
      {/* Top Collectible Liquid Glass Header */}
      <header className="relative overflow-hidden shrink-0 mx-3.5 mt-3 apple-card rounded-[26px] px-4 py-2 flex items-center justify-between gap-2">
        <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-[26px]" />
        <div className="relative z-10 flex items-center gap-2 min-w-0">
          <span
            className="w-2.5 h-2.5 rotate-45 bg-[#F5B94A] border border-[#FFF6E9] shrink-0"
            aria-hidden="true"
          />
          <span className="text-[13px] font-extrabold tracking-tight text-[#F5B94A] truncate">
            Summon Sanctuary
          </span>
        </div>

        <div className="relative z-10 flex items-center gap-2 shrink-0">
          <div className="df-mini-well h-8 px-3 rounded-full border border-white/14 flex items-center gap-1.5">
            <CoreCoinIcon className="w-4 h-4 shrink-0" />
            <span data-testid="pack-cores-balance" className="text-[12px] font-extrabold text-[#FFF6E9] tabular-nums">
              {player.cores}
            </span>
          </div>

          <button
            type="button"
            aria-label="Close Pack Opener"
            onClick={() => {
              if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(10);
              }
              handleClose();
            }}
            className="apple-btn-press df-mini-well w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 rounded-full border border-white/16 flex items-center justify-center cursor-pointer"
          >
            <CloseRuneIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Stage Title & Subtitle */}
      <div className="shrink-0 px-4 pt-2 text-center flex flex-col items-center gap-1">
        <h1 className="text-[24px] leading-none font-extrabold tracking-tight text-[#FFF6E9]">
          {stage === 'idle'
            ? 'Obsidian Rune Pack'
            : stage === 'requesting'
              ? 'Verifying Vault...'
              : stage === 'tearing'
                ? 'Unsealing Rune...'
                : stage === 'deal' || stage === 'flipping'
                  ? 'Tap Cards to Unseal'
                  : 'Pack Unsealed'}
        </h1>
        <p className="text-[12px] font-medium text-white/60">
          {stage === 'idle'
            ? 'Swipe across seal or tap Unseal · 2 Vessels inside'
            : stage === 'requesting'
              ? 'Deducting Cores & rolling sanctuary odds'
              : stage === 'tearing'
                ? 'Breaking obsidian foil seal...'
                : stage === 'deal' || stage === 'flipping'
                  ? 'Reveal both vessels to collect into your Arsenal'
                  : 'Both vessels ready for Arsenal transfer'}
        </p>
      </div>

      {/* Center Sculpted Pedestal & Pure 2D SVG Pack / 2-Card Reveal Stage */}
      <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center px-3 overflow-hidden">
        <svg
          viewBox="0 0 340 72"
          fill="none"
          className="pointer-events-none absolute bottom-1 w-[320px] h-[64px]"
          aria-hidden="true"
        >
          <ellipse cx="170" cy="46" rx="146" ry="18" fill="#0E0A12" fillOpacity="0.96" />
          <ellipse cx="170" cy="36" rx="132" ry="14" fill="#261C31" stroke="#F26B7A" strokeOpacity="0.55" strokeWidth="1.5" />
          <ellipse cx="170" cy="34" rx="108" ry="9" fill="#18121E" stroke="#F5B94A" strokeOpacity="0.5" strokeWidth="1.1" />
        </svg>

        {/* STAGE 0 & 1: Idle / Requesting Pack */}
        {(stage === 'idle' || stage === 'requesting') && (
          <div
            data-testid={stage === 'idle' ? 'pack-stage-presentation' : 'pack-stage-requesting'}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: 'none' }}
            className="relative z-10 w-[224px] h-[288px] cursor-grab active:cursor-grabbing flex items-center justify-center"
          >
            <div
              className="w-full h-full transition-opacity duration-200"
              style={{
                animation: stage === 'idle' ? 'packBobFloat 3.6s ease-in-out infinite' : undefined,
                opacity: stage === 'requesting' ? 0.68 : 1,
                transform: swipeProgress > 0 ? `scale(${1 + swipeProgress * 0.04})` : undefined,
              }}
            >
              <ObsidianRunePackGraphic
                part="full"
                seamGlow={stage === 'requesting' || swipeProgress > 0.15}
                uid={uid}
              />
            </div>

            {stage === 'requesting' && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
                <div className="apple-card relative overflow-hidden rounded-[22px] border border-[#FFD479]/65 px-4 py-3 flex flex-col items-center gap-1.5">
                  <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-[22px]" />
                  <SculptedProgressRingSvg />
                  <span className="relative z-10 text-[10px] font-black tracking-[0.16em] text-[#FFF6E9] uppercase">
                    Unsealing...
                  </span>
                </div>
              </div>
            )}

            {swipeProgress > 0 && stage === 'idle' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-4 right-4 top-[34%] h-[3px] rounded-full bg-[#FFFBEB]"
                style={{
                  transform: `scaleX(${swipeProgress})`,
                  transformOrigin: 'left center',
                  opacity: 0.9,
                }}
              />
            )}
          </div>
        )}

        {/* STAGE 2: Shake → Tear-Apart Animation */}
        {stage === 'tearing' && (
          <div
            data-testid="pack-stage-tearing"
            className="relative z-10 w-[224px] h-[288px] flex items-center justify-center"
          >
            {tearPhase === 'shake' ? (
              <div className="w-full h-full animate-pack-shake">
                <ObsidianRunePackGraphic part="full" seamGlow={true} uid={`${uid}-shake`} />
              </div>
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className="animate-pack-plasma pointer-events-none absolute inset-x-0 top-[24%] h-[110px] rounded-full"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(255,251,235,0.95) 0%, rgba(250,204,21,0.72) 38%, rgba(168,85,247,0.38) 68%, transparent 100%)',
                  }}
                />
                <div className="absolute inset-0 animate-pack-top-fly">
                  <ObsidianRunePackGraphic part="top" seamGlow={true} uid={`${uid}-t`} />
                </div>
                <div className="absolute inset-0 animate-pack-bot-fly">
                  <ObsidianRunePackGraphic part="bottom" seamGlow={true} uid={`${uid}-b`} />
                </div>
              </>
            )}
          </div>
        )}

        {/* STAGE 3–6: 2-Card Deal, 3D Flip, Reveal Burst, Summary */}
        {showRevealStage && opened && (
          <div
            data-testid={stage === 'summary' ? 'pack-stage-collect' : 'pack-stage-reveal'}
            className={`relative z-10 w-full flex items-center justify-center gap-3.5 -mt-2 ${
              stage === 'deal' ? 'animate-pack-cards-rise' : ''
            }`}
          >
            {opened.cards.map((drop, idx) => {
              const cardIdx = idx as 0 | 1;
              const isFlipped = flipped[cardIdx];
              const showBurst = burstReady[cardIdx];
              const fanClass = idx === 0 ? '-rotate-2' : 'rotate-2';
              const collectFlyClass = collecting
                ? idx === 0
                  ? 'animate-collect-left'
                  : 'animate-collect-right'
                : '';

              return (
                <div
                  key={`${drop.card.id}-${idx}`}
                  className={`relative flex flex-col items-center ${fanClass} ${collectFlyClass}`}
                >
                  {showBurst && (
                    <div
                      data-testid={`rarity-burst-${drop.card.rarity}`}
                      className="animate-rarity-burst pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-0"
                    >
                      <RarityBurstSvg rarity={drop.card.rarity} className="w-[228px] h-[278px]" />
                    </div>
                  )}

                  <button
                    type="button"
                    data-testid={`pack-card-${idx}`}
                    data-flipped={isFlipped ? 'true' : 'false'}
                    data-rarity={drop.card.rarity}
                    aria-label={
                      isFlipped
                        ? `${drop.card.name} (${drop.card.rarity})`
                        : `Reveal Pack Card ${idx + 1}`
                    }
                    onClick={() => handleFlipCard(cardIdx)}
                    className="pack-card-3d relative z-10 w-[152px] h-[214px] cursor-pointer focus:outline-none"
                  >
                    <div className={`pack-card-3d-inner ${isFlipped ? 'is-flipped' : ''}`}>
                      <div className="pack-card-face">
                        <CardBackFoilSvg className="w-full h-full" />
                      </div>

                      <div className="pack-card-face pack-card-face-front">
                        <RpgCard
                          cardId={drop.card.id}
                          name={drop.card.name}
                          rarity={drop.card.rarity}
                          atk={drop.card.atk}
                          def={drop.card.def}
                          hp={drop.card.hp}
                          special={drop.card.special}
                          penaltyTag={drop.card.penaltyTag}
                          mythicPenalty={drop.card.mythicPenalty}
                          upgradeLevel={drop.card.upgradeLevel}
                          starTier={drop.card.starTier}
                          artSourceName={drop.card.artSourceName}
                          artMotifKey={drop.card.artMotifKey}
                          serialNumber={drop.card.serialNumber}
                          existingCount={drop.card.existingCount}
                          maxSupply={drop.card.maxSupply}
                          livingCardArt={isFlipped && Boolean(player.livingCardArt) && (cardIdx === 1 || !flipped[1])}
                          showLivingBadge={isFlipped && !player.livingCardArt && idx === 0}
                          size="pack"
                        />
                      </div>
                    </div>
                  </button>

                  <div className="relative z-10 mt-2 min-h-[38px] flex flex-col items-center gap-1">
                    {!isFlipped ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#231C2A] border border-[#FFD479]/55 text-[9px] font-black tracking-[0.14em] text-[#FFD479] uppercase">
                        Tap to Reveal
                      </span>
                    ) : (
                      <>
                        <div className="flex items-center gap-1">
                          <CardRarityGem rarity={drop.card.rarity} className="w-3.5 h-3.5" />
                          <span className="text-[10px] font-black tracking-[0.12em] text-[#FFF6E9] uppercase">
                            {drop.card.rarity === 'SHADOW' ? 'SPECIAL • SHADOW' : drop.card.rarity}
                          </span>
                        </div>
                        {drop.isDuplicate ? (
                          <span
                            data-testid={`duplicate-pill-${idx}`}
                            className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#8C5B14] to-[#D98E26] border border-[#FFF6E9] flex items-center gap-1 text-[9px] font-black text-[#FFF6E9] whitespace-nowrap"
                          >
                            <CoreCoinIcon className="w-3 h-3" />+{drop.duplicateCores} Cores (Duplicate)
                          </span>
                        ) : (
                          <div className="flex items-center gap-1">
                            <span className="px-2 py-0.5 rounded-full bg-[#192A38] border border-[#6BCBEF]/70 text-[8.5px] font-black tracking-wider text-[#CFEFFF] uppercase">
                              New Vessel
                            </span>
                            {(drop.card.frozen || drop.card.rarity === 'SHADOW') && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#3A1822] border border-[#F26B7A]/65 text-[8px] font-black text-[#FFD3DA] uppercase">
                                Frozen
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Controls / Summary Bar */}
      <footer className="shrink-0 px-4 pb-3 pt-1 flex flex-col gap-2">
        {(stage === 'idle' || stage === 'requesting') && (
          <>
            <div className="flex items-center justify-center gap-2 text-[13px] font-extrabold text-[#F5B94A]">
              <CoreCoinIcon className="w-5 h-5" />
              <span>{displayPackPrice} Cores</span>
              <span className="text-white/40 font-bold">·</span>
              <span className="text-[#FFF6E9] font-bold">2 Vessels</span>
            </div>

            <button
              type="button"
              data-testid="unseal-pack-btn"
              disabled={stage === 'requesting'}
              onClick={() => {
                void handleUnsealPack();
              }}
              className={`df-scenario-slab apple-cta-sheen apple-btn-press relative overflow-hidden w-full min-h-[46px] h-12 rounded-full flex items-center justify-center gap-2 text-[14px] font-extrabold cursor-pointer disabled:opacity-65 ${
                player.cores < displayPackPrice ? 'opacity-60' : ''
              }`}
            >
              <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-full" />
              <span className="relative z-10">
                {stage === 'requesting'
                  ? 'Contacting Vault...'
                  : `Unseal Pack (${displayPackPrice} Cores)`}
              </span>
            </button>

            <button
              type="button"
              data-testid="pack-view-deck-btn"
              onClick={onOpenDeck}
              className="apple-card apple-btn-press relative overflow-hidden rounded-full min-h-[42px] h-10.5 px-4 flex items-center justify-between text-[12px] font-bold text-[#FFF6E9] cursor-pointer"
            >
              <LiquidGlassOverlay tone="warm" compact showCaustic={false} roundedClass="rounded-full" />
              <span className="relative z-10">Go to Deck</span>
              <span className="relative z-10 text-white/60 tabular-nums">{player.deck.length} Cards</span>
            </button>
          </>
        )}

        {stage === 'tearing' && (
          <div className="h-[92px] flex items-center justify-center">
            <span className="text-[12px] font-extrabold tracking-wide text-[#F5B94A] uppercase">
              {tearPhase === 'shake' ? 'Shattering Seal Ward...' : 'Splitting Obsidian Foil...'}
            </span>
          </div>
        )}

        {(stage === 'deal' || stage === 'flipping' || stage === 'revealed') && (
          <div className="h-[92px] flex items-center justify-center">
            <div className="apple-card relative overflow-hidden rounded-full w-full py-3 px-4 text-center">
              <LiquidGlassOverlay tone="violet" compact showCaustic={false} roundedClass="rounded-full" />
              <p className="relative z-10 text-[12px] font-bold text-[#FFF6E9]">
                {flipped[0] && flipped[1]
                  ? 'Both vessels unsealed — finalizing transfer...'
                  : `Tap each face-down vessel to break its ward (${Number(flipped[0]) + Number(flipped[1])}/2)`}
              </p>
            </div>
          </div>
        )}

        {stage === 'summary' && opened && (
          <div data-testid="pack-stage-summary" className="flex flex-col gap-2">
            <div className="apple-card relative overflow-hidden rounded-2xl px-4 py-2.5 flex items-center justify-between text-[12px] font-bold">
              <LiquidGlassOverlay tone="emerald" compact showCaustic={false} roundedClass="rounded-2xl" />
              <span className="relative z-10 text-[#FFF6E9]">
                {opened.totalDuplicateCores > 0
                  ? `2 Cards Added · Duplicates: +${opened.totalDuplicateCores} Cores`
                  : '2 New Cards Added to Arsenal'}
              </span>
              <span className="relative z-10 text-[#F5B94A] tabular-nums">{player.deck.length} Total</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="open-another-pack-btn"
                disabled={collecting}
                onClick={() => {
                  void handleUnsealPack();
                }}
                className={`df-scenario-slab apple-cta-sheen apple-btn-press relative overflow-hidden min-h-[42px] h-10.5 rounded-full px-3 flex items-center justify-center gap-1.5 text-[11.5px] font-extrabold cursor-pointer ${
                  player.cores < displayPackPrice ? 'opacity-60' : ''
                }`}
              >
                <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-full" />
                <CoreCoinIcon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                <span className="relative z-10">Open Another ({displayPackPrice})</span>
              </button>

              <button
                type="button"
                data-testid="collect-all-btn"
                disabled={collecting}
                onClick={handleCollectAll}
                className="apple-cta-green apple-cta-sheen apple-btn-press min-h-[42px] h-10.5 rounded-full px-3 flex items-center justify-center text-[11.5px] font-extrabold cursor-pointer"
              >
                <span>{collecting ? 'Storing...' : 'Collect All'}</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="pack-summary-view-deck-btn"
              disabled={collecting}
              onClick={onOpenDeck}
              className="apple-card apple-btn-press relative overflow-hidden min-h-[40px] h-10 rounded-full px-4 flex items-center justify-between text-[11.5px] font-bold text-[#FFF6E9] cursor-pointer"
            >
              <LiquidGlassOverlay tone="warm" compact showCaustic={false} roundedClass="rounded-full" />
              <span className="relative z-10">Go to Deck</span>
              <span className="relative z-10 text-[#2BE0C8] tabular-nums">{player.deck.length} Cards →</span>
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};
