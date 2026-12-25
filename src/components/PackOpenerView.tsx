import React, { useEffect, useRef, useState } from 'react';
import {
  getCardDisplayHp,
  triggerHaptic,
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

const OBSIDIAN_PACK_IMG_SRC = '/assets/aistudio/pack_obsidian_rune__1__a3ea754e.png';

const ObsidianRunePackTexture: React.FC<{
  part?: 'full' | 'top' | 'bottom';
  glowBoost?: number;
  pulseGlow?: boolean;
}> = ({ part = 'full', glowBoost = 0, pulseGlow = false }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const clipPath =
    part === 'top'
      ? 'polygon(0% 0%, 100% 0%, 100% 41%, 82% 45%, 64% 38%, 48% 46%, 30% 39%, 14% 44%, 0% 40%)'
      : part === 'bottom'
        ? 'polygon(0% 40%, 14% 44%, 30% 39%, 48% 46%, 64% 38%, 82% 45%, 100% 41%, 100% 100%, 0% 100%)'
        : undefined;

  const clampedBoost = Math.max(0, Math.min(1, glowBoost));

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none pointer-events-none">
      {/* Faint gold radial glow strictly BEHIND the pack image (z-0, never over the texture) */}
      {part === 'full' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-5 z-0 rounded-full ${
            pulseGlow ? 'animate-pack-glow-pulse' : 'transition-transform duration-150'
          }`}
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(245, 185, 74, 0.28) 0%, rgba(217, 119, 6, 0.12) 42%, transparent 72%)',
            transform: pulseGlow ? undefined : `scale(${1 + clampedBoost * 0.18})`,
            opacity: pulseGlow ? undefined : 0.72 + clampedBoost * 0.28,
          }}
        />
      )}

      {imgFailed ? (
        <div className="relative z-10 w-[92%] h-[96%] rounded-xl bg-[#0D0B0F] border border-[#F5B94A]/70 flex flex-col items-center justify-center gap-2 shadow-[0_24px_48px_rgba(0,0,0,0.85)]">
          <span className="w-6 h-6 rotate-45 border-2 border-[#F5B94A] bg-[#F5B94A]/20" />
          <span className="text-[11px] font-extrabold tracking-widest text-[#F5B94A] uppercase">
            Obsidian Pack
          </span>
        </div>
      ) : (
        <img
          src={OBSIDIAN_PACK_IMG_SRC}
          alt="Obsidian Rune Pack"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgFailed(true)}
          className="relative z-10 w-full h-full object-contain select-none pointer-events-none"
          style={{
            mixBlendMode: 'normal',
            opacity: 1,
            filter: 'drop-shadow(0 24px 48px rgba(0, 0, 0, 0.85))',
            clipPath,
          }}
        />
      )}
    </div>
  );
};

export const PackOpenerView: React.FC<{
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  onOpenDeck: () => void;
  onClose: () => void;
  onNotice: (msg: string) => void;
}> = ({ player, setPlayer, onOpenDeck, onClose, onNotice }) => {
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
              triggerHaptic('soft');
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

      {/* Center Sculpted Pedestal & Realistic Obsidian Rune Pack / 2-Card Reveal Stage */}
      <div
        className={`relative flex-1 min-h-0 flex flex-col items-center justify-center px-3 overflow-hidden ${
          !showRevealStage ? 'pb-12' : ''
        }`}
      >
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
            className="relative z-10 h-[clamp(300px,42vh,340px)] aspect-[2/3] cursor-grab active:cursor-grabbing flex items-center justify-center"
          >
            <div
              className={`w-full h-full ${
                stage === 'requesting'
                  ? 'animate-pack-unseal-pulse'
                  : swipeProgress === 0
                    ? 'transition-transform duration-150'
                    : ''
              }`}
              style={{
                animation: stage === 'idle' && swipeProgress === 0 ? 'packBobFloat 3.6s ease-in-out infinite' : undefined,
                opacity: 1,
                transform:
                  stage === 'idle' && swipeProgress > 0
                    ? `rotate(${(swipeProgress * 4.5).toFixed(2)}deg) scale(${(1 + swipeProgress * 0.06).toFixed(3)})`
                    : undefined,
              }}
            >
              <ObsidianRunePackTexture
                part="full"
                glowBoost={stage === 'requesting' ? 1 : swipeProgress}
                pulseGlow={stage === 'requesting'}
              />
            </div>
          </div>
        )}

        {/* STAGE 2: Shake → Tear-Apart Animation */}
        {stage === 'tearing' && (
          <div
            data-testid="pack-stage-tearing"
            className="relative z-10 h-[clamp(300px,42vh,340px)] aspect-[2/3] flex items-center justify-center"
          >
            {tearPhase === 'shake' ? (
              <div className="w-full h-full animate-pack-shake">
                <ObsidianRunePackTexture part="full" glowBoost={1} pulseGlow />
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
                  <ObsidianRunePackTexture part="top" />
                </div>
                <div className="absolute inset-0 animate-pack-bot-fly">
                  <ObsidianRunePackTexture part="bottom" />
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
