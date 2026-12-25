import React, { useState } from 'react';
import {
  ELEMENT_ADVANTAGE_MAP,
  ELEMENT_META,
  getCardCurrentHp,
  getCardElement,
  getCardMaxHp,
  getCardRole,
  resolveCardEffectInfo,
  type PlayerState,
  type ShadowCard,
} from '../gameState';
import { CloseRuneIcon, SpecialIcon } from '../icons';
import { useEdgeSwipeBack } from './LiquidGlassSurface';
import { RpgCard } from './RpgCard';
import { StatOrb } from './StatOrb';

interface CardDetailModalProps {
  card: ShadowCard;
  player: PlayerState;
  onClose: () => void;
  onToggleDeck?: (cardId: string) => void;
  busy?: boolean;
  variant?: 'fullscreen' | 'bottom-sheet';
}

export const CardDetailModal: React.FC<CardDetailModalProps> = ({
  card,
  player,
  onClose,
  onToggleDeck,
  busy = false,
  variant = 'fullscreen',
}) => {
  const [previewLive, setPreviewLive] = useState(true);
  const swipeHandlers = useEdgeSwipeBack(onClose);
  const slotIdx = player.deckSlots.findIndex((id) => id === card.id);
  const isEquipped = slotIdx >= 0 || card.equipped;
  const role = getCardRole(card.special);
  const roleLabel = role === 'STRIKE' ? 'Warrior' : role === 'GUARD' ? 'Sentinel' : 'Mage';
  const maxHp = getCardMaxHp(card);
  const currentHp = getCardCurrentHp(card);
  const hpPct = Math.round((currentHp / Math.max(1, maxHp)) * 100);
  const isShadow = card.rarity === 'SHADOW' || card.frozen;
  const hasLivingPass = Boolean(player.livingCardArt);
  const supplyText =
    typeof card.existingCount === 'number'
      ? `${card.existingCount}/${card.maxSupply && card.maxSupply > 0 ? card.maxSupply : '∞'}`
      : '∞';
  const starsCount = Math.max(0, Math.min(5, Math.round(card.starTier ?? 0)));
  const upgradeLv = Math.max(0, Math.min(card.maxUpgradeCap ?? 5, card.upgradeLevel ?? 0));
  const effectInfo = resolveCardEffectInfo(card, player.dynamicEffects);
  const cardElement = getCardElement(card);
  const elementMeta = cardElement ? ELEMENT_META[cardElement] : null;
  const beatsMeta = cardElement ? ELEMENT_META[ELEMENT_ADVANTAGE_MAP[cardElement]] : null;

  if (variant === 'bottom-sheet') {
    return (
      <div
        data-testid="card-detail-modal"
        {...swipeHandlers}
        className="fixed inset-0 z-[70] h-[100dvh] flex items-end justify-center overflow-hidden"
        style={{ background: 'rgba(0, 0, 0, 0.72)' }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="arena-smoked-glass animate-sheet-up relative w-full max-w-[430px] max-h-[86dvh] rounded-t-[28px] border-b-0 flex flex-col overflow-hidden pb-[max(16px,env(safe-area-inset-bottom))]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Sheet Grabber */}
          <div className="shrink-0 pt-2.5 pb-1 flex justify-center">
            <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
          </div>

          {/* Header */}
          <div className="shrink-0 px-5 py-2 flex items-center justify-between gap-2.5 border-b border-white/[0.08]">
            <span className="rounded-full px-2.5 py-0.5 bg-amber-400/12 border border-amber-400/35 text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-[#F2B84B]">
              INSPECT
            </span>
            <h2 className="min-w-0 flex-1 text-center text-[15px] font-bold tracking-tight text-white truncate">
              {card.name}
            </h2>
            <button
              type="button"
              data-testid="card-detail-close-btn"
              onClick={onClose}
              aria-label="Close card details"
              className="shrink-0 w-9 h-9 rounded-full bg-white/[0.08] border border-white/12 flex items-center justify-center text-white cursor-pointer active:scale-95 transition-transform"
            >
              <CloseRuneIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Card Inspect Dossier (Zero backdrop-filter) */}
          <div
            data-scrollable="true"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-5 py-3 space-y-3"
          >
            <div className="flex flex-col items-center justify-center gap-2.5">
              <RpgCard
                cardId={card.id}
                name={card.name}
                rarity={card.rarity}
                atk={card.atk}
                def={card.def}
                hp={currentHp}
                maxHp={maxHp}
                special={card.special}
                element={cardElement}
                penaltyTag={card.penaltyTag}
                mythicPenalty={card.mythicPenalty}
                upgradeLevel={card.upgradeLevel}
                starTier={card.starTier}
                artSourceName={card.artSourceName}
                artMotifKey={card.artMotifKey}
                artUrl={card.artUrl}
                size="carousel"
                livingCardArt={hasLivingPass && previewLive}
                showLivingBadge={false}
                animationsPaused={!previewLive}
                serialNumber={card.serialNumber}
                existingCount={card.existingCount}
                maxSupply={card.maxSupply}
                effectSummary={effectInfo.isRegistryEffect ? effectInfo.effectSummary : undefined}
              />

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span className="rounded-full px-2.5 py-1 bg-white/[0.06] border border-white/12 text-[10px] font-bold uppercase tracking-[0.06em] text-white">
                  {card.rarity}
                </span>
                <span className="rounded-full px-2.5 py-1 bg-white/[0.06] border border-white/12 text-[10px] font-bold uppercase tracking-[0.06em] text-[#F2B84B]">
                  {card.special}
                </span>
                <span
                  data-testid="card-detail-element-pill"
                  className="rounded-full px-2.5 py-1 bg-white/[0.06] border border-white/12 text-[10px] font-bold uppercase tracking-[0.06em]"
                  style={{ color: elementMeta ? elementMeta.color : '#9A9AA8' }}
                >
                  {elementMeta && beatsMeta
                    ? `${elementMeta.label} (+1 vs ${beatsMeta.label})`
                    : roleLabel}
                </span>
                {currentHp < maxHp && (
                  <span className="rounded-full px-2.5 py-1 bg-rose-500/15 border border-rose-400/35 text-[10px] font-bold uppercase tracking-[0.06em] text-rose-300 tabular-nums">
                    {hpPct}% HP
                  </span>
                )}
              </div>
            </div>

            {/* Attributes Row */}
            <div className="rounded-[20px] bg-white/[0.04] border border-white/[0.09] p-3 flex items-center justify-around">
              <div className="flex flex-col items-center gap-1">
                <StatOrb size="sm" tone="atk" label="ATK" value={card.atk} />
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#9A9AA8]">
                  Attack
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <StatOrb size="sm" tone="def" label="DEF" value={card.def} />
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#9A9AA8]">
                  Armor
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <StatOrb
                  size="sm"
                  tone={currentHp < maxHp * 0.3 ? 'hp-low' : 'hp'}
                  label="HP"
                  value={currentHp}
                />
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#9A9AA8] tabular-nums">
                  Max {maxHp}
                </span>
              </div>
            </div>

            {/* Ability Panel */}
            <div className="rounded-[20px] bg-white/[0.04] border border-white/[0.09] p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#9A9AA8]">
                  CARD ABILITY
                </p>
                {effectInfo.triggerLabel && effectInfo.hasEffect && (
                  <span className="rounded-full px-2 py-0.5 bg-amber-400/12 border border-amber-400/35 text-[9px] font-extrabold uppercase tracking-[0.06em] text-[#F2B84B]">
                    {effectInfo.triggerLabel}
                  </span>
                )}
              </div>
              <div data-testid="card-detail-ability" className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/12 flex items-center justify-center shrink-0">
                  <SpecialIcon special={card.special} className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-white leading-tight">
                    {effectInfo.effectName}
                  </p>
                  <p className="text-[11.5px] font-medium text-[#9A9AA8] leading-snug mt-0.5">
                    {effectInfo.effectSummary}
                  </p>
                  {isShadow && (
                    <p className="text-[10.5px] font-bold text-rose-400 mt-1">
                      Shadow Vessel · Frozen -20% Stats
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Solid White Pill Close */}
          <div className="shrink-0 px-5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[46px] rounded-full bg-white text-[#0d0c0e] font-extrabold text-[13.5px] cursor-pointer active:scale-95 transition-transform"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="card-detail-modal"
      {...swipeHandlers}
      className="fixed inset-0 z-50 h-[100dvh] flex flex-col justify-between overflow-hidden animate-window-enter"
      style={{
        background: 'rgba(0, 0, 0, 0.72)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Ambient Emerald & Amber subtle radial glow (no CSS blur filter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 10%, rgba(15, 81, 50, 0.28), transparent 45%), radial-gradient(circle at 88% 82%, rgba(180, 83, 9, 0.26), transparent 45%)',
        }}
      />

      {/* Smoked Glass Container Shell */}
      <div className="relative z-10 w-full max-w-[430px] h-full mx-auto flex flex-col justify-between px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]">
        {/* Top Bar: Single Top-Right Smoked X + Gold Badge */}
        <div className="shrink-0 pb-2 flex items-center justify-between gap-2.5">
          <span className="arena-smoked-glass rounded-full px-3 py-1 border-amber-400/35 text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#F2B84B]">
            CARD PREVIEW
          </span>

          <h2 className="min-w-0 flex-1 text-center text-[15px] font-bold tracking-tight text-[#FFFFFF] truncate">
            {card.name}
          </h2>

          <button
            type="button"
            data-testid="card-detail-close-btn"
            onClick={onClose}
            aria-label="Close card details"
            className="arena-smoked-glass apple-btn-press shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[#FFFFFF] cursor-pointer"
          >
            <CloseRuneIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Smoked Glass Inner Dossier */}
        <div
          data-scrollable="true"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none py-2 space-y-3"
        >
          {/* Floating Solid Card Art with Subtle Rarity Glow */}
          <div className="flex flex-col items-center justify-center gap-3 pt-1">
            <RpgCard
              cardId={card.id}
              name={card.name}
              rarity={card.rarity}
              atk={card.atk}
              def={card.def}
              hp={currentHp}
              maxHp={maxHp}
              special={card.special}
              element={cardElement}
              penaltyTag={card.penaltyTag}
              mythicPenalty={card.mythicPenalty}
              upgradeLevel={card.upgradeLevel}
              starTier={card.starTier}
              artSourceName={card.artSourceName}
              artMotifKey={card.artMotifKey}
              artUrl={card.artUrl}
              size="hero"
              livingCardArt={hasLivingPass && previewLive}
              showLivingBadge={!hasLivingPass}
              animationsPaused={!previewLive}
              serialNumber={card.serialNumber}
              existingCount={card.existingCount}
              maxSupply={card.maxSupply}
              effectSummary={effectInfo.isRegistryEffect ? effectInfo.effectSummary : undefined}
              outerGlowColor="rgba(249, 115, 22, 0.35)"
            />

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span className="arena-smoked-glass rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#FFFFFF]">
                {card.rarity}
              </span>
              <span className="arena-smoked-glass rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#F2B84B]">
                {card.special}
              </span>
              <span className="arena-smoked-glass rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#9A9AA8] tabular-nums">
                SUPPLY {supplyText}
              </span>
              <span
                data-testid="card-detail-element-pill"
                className="arena-smoked-glass rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em]"
                style={{ color: elementMeta ? elementMeta.color : '#9A9AA8' }}
              >
                {elementMeta && beatsMeta
                  ? `${elementMeta.label} (+1 vs ${beatsMeta.label})`
                  : roleLabel}
              </span>
              {starsCount > 0 && (
                <span className="arena-smoked-glass rounded-full px-2.5 py-1 border-amber-400/35 text-[10px] font-bold uppercase tracking-[0.08em] text-[#F2B84B] tabular-nums">
                  {starsCount}★ TIER
                </span>
              )}
              {currentHp < maxHp && (
                <span className="rounded-full px-2.5 py-1 bg-[#F85149]/16 border border-[#F85149]/35 text-[10px] font-bold uppercase tracking-[0.08em] text-[#F85149] tabular-nums">
                  {hpPct}% HP
                </span>
              )}
            </div>
          </div>

          {/* Solid Circular Stat Orbs Panel (ATK / DEF / HP) */}
          <div className="arena-smoked-glass rounded-[24px] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9A9AA8]">
                COMBAT ATTRIBUTES
              </span>
              <span className="text-[11px] font-semibold text-[#F2B84B]">
                {isEquipped ? `Deck Slot ${slotIdx >= 0 ? slotIdx + 1 : 'Active'}` : 'In Vault'}
              </span>
            </div>

            <div className="flex items-center justify-around py-1">
              <div className="flex flex-col items-center gap-1">
                <StatOrb size="md" tone="atk" label="ATK" value={card.atk} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9A9AA8]">
                  Attack
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <StatOrb size="md" tone="def" label="DEF" value={card.def} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9A9AA8]">
                  Defense
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <StatOrb
                  size="md"
                  tone={currentHp < maxHp * 0.3 ? 'hp-low' : 'hp'}
                  label="HP"
                  value={currentHp}
                />
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9A9AA8] tabular-nums">
                  Max {maxHp}
                </span>
              </div>
            </div>
          </div>

          {/* Card Ability Panel */}
          <div className="arena-smoked-glass rounded-[24px] p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9A9AA8]">
                CARD ABILITY
              </p>
              {effectInfo.triggerLabel && effectInfo.hasEffect && (
                <span className="rounded-full px-2.5 py-0.5 bg-amber-400/12 border border-amber-400/35 text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-[#F2B84B]">
                  {effectInfo.triggerLabel}
                </span>
              )}
            </div>
            <div
              data-testid="card-detail-ability"
              className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3 flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-full bg-white/[0.06] border border-white/12 flex items-center justify-center shrink-0">
                <SpecialIcon special={card.special} className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold text-[#FFFFFF] leading-tight">
                  {effectInfo.effectName}
                </p>
                <p className="text-[12px] font-medium text-[#9A9AA8] leading-snug mt-0.5">
                  {effectInfo.effectSummary}
                </p>
                {isShadow && (
                  <p className="text-[11px] font-bold text-[#F85149] mt-1">
                    Shadow Vessel · Frozen -20% Stats
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Living Art + Forge Affinity Panels */}
          <div className="grid grid-cols-2 gap-3">
            <div className="arena-smoked-glass rounded-[24px] p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#F2B84B]">
                  LIVING ART
                </p>
                <p className="text-[13px] font-bold text-[#FFFFFF] mt-1">
                  {hasLivingPass ? 'Pass Active' : 'Pass Inactive'}
                </p>
                <p className="text-[11px] font-medium text-[#9A9AA8] leading-snug mt-0.5">
                  {hasLivingPass ? 'Motion & glow active.' : 'Unlock in Store.'}
                </p>
              </div>
              <button
                type="button"
                data-testid="card-detail-living-toggle"
                onClick={() => setPreviewLive((prev) => !prev)}
                className="arena-smoked-glass apple-btn-press w-full h-[34px] px-3 rounded-full text-[11px] font-bold text-[#FFFFFF] cursor-pointer"
              >
                {previewLive ? 'Pause Motion' : 'Play Motion'}
              </button>
            </div>

            <div className="arena-smoked-glass rounded-[24px] p-3.5 flex flex-col justify-between gap-2.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#3B82F6]">
                  FORGE AFFINITY
                </p>
                <p className="text-[13px] font-bold text-[#FFFFFF] mt-1">
                  {isShadow ? 'Shadow Sealed' : `Forge Lv ${upgradeLv}/5`}
                </p>
                <p className="text-[11px] font-medium text-[#9A9AA8] leading-snug mt-0.5">
                  {isShadow ? 'Static stats locked.' : 'Burn spare cards in Vault.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <span
                    key={idx}
                    className={`h-2 flex-1 rounded-full ${
                      idx < upgradeLv ? 'bg-[#22C55E]' : 'bg-white/[0.08] border border-white/10'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Capsule CTA */}
        <div className="shrink-0 pt-2">
          {onToggleDeck ? (
            <button
              type="button"
              disabled={busy || card.destroyed}
              data-testid="card-detail-toggle-deck-btn"
              onClick={() => onToggleDeck(card.id)}
              className={`w-full min-h-[46px] h-12 px-5 rounded-full font-extrabold text-[13.5px] disabled:opacity-50 cursor-pointer transition-transform active:scale-[0.98] ${
                isEquipped
                  ? 'arena-smoked-glass border-rose-400/40 text-[#F85149]'
                  : 'bg-[#F2B84B] text-[#0A0A0F]'
              }`}
              style={
                !isEquipped
                  ? {
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), 0 8px 20px rgba(0,0,0,0.45)',
                    }
                  : undefined
              }
            >
              {card.destroyed
                ? 'Card Shattered'
                : isEquipped
                  ? `Unequip Slot ${slotIdx >= 0 ? slotIdx + 1 : ''}`.trim()
                  : 'Add to Current Deck'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[46px] h-12 px-5 rounded-full bg-white text-[#0d0c0e] font-extrabold text-[13.5px] cursor-pointer active:scale-95 transition-transform"
            >
              Close Preview
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
