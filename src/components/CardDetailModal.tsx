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
import {
  CardRarityGem,
  CloseRuneIcon,
  LaurelWreathSvg,
  SpecialIcon,
} from '../icons';
import { LiquidGlassOverlay, useEdgeSwipeBack } from './LiquidGlassSurface';
import { RpgCard } from './RpgCard';

interface CardDetailModalProps {
  card: ShadowCard;
  player: PlayerState;
  onClose: () => void;
  onToggleDeck?: (cardId: string) => void;
  busy?: boolean;
}

export const CardDetailModal: React.FC<CardDetailModalProps> = ({
  card,
  player,
  onClose,
  onToggleDeck,
  busy = false,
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
      ? `${card.existingCount} / ${card.maxSupply && card.maxSupply > 0 ? card.maxSupply : '∞'}`
      : 'Collectible Edition';
  const starsCount = Math.max(0, Math.min(5, Math.round(card.starTier ?? 0)));
  const upgradeLv = Math.max(0, Math.min(card.maxUpgradeCap ?? 5, card.upgradeLevel ?? 0));
  const effectInfo = resolveCardEffectInfo(card, player.dynamicEffects);
  const cardElement = getCardElement(card);
  const elementMeta = cardElement ? ELEMENT_META[cardElement] : null;
  const beatsMeta = cardElement ? ELEMENT_META[ELEMENT_ADVANTAGE_MAP[cardElement]] : null;

  return (
    <div
      data-testid="card-detail-modal"
      {...swipeHandlers}
      className="realm-collectors-vault fixed inset-0 z-50 h-[100dvh] flex flex-col justify-between overflow-hidden animate-window-enter"
    >
      {/* Top Bar */}
      <div className="shrink-0 px-4 pt-4 pb-2 flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="df-capsule apple-btn-press shrink-0 min-h-[44px] min-w-[44px] rounded-full px-3.5 flex items-center justify-center gap-1.5 text-[12px] font-bold text-[#FFF6E9] cursor-pointer"
        >
          <span aria-hidden="true">←</span>
          <span>Back</span>
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-white/55 leading-none">
            Collector Card Detail
          </p>
          <h2 className="text-[20px] font-extrabold tracking-tight text-[#FFF6E9] leading-tight truncate mt-0.5">
            {card.name}
          </h2>
        </div>

        <button
          type="button"
          data-testid="card-detail-close-btn"
          onClick={onClose}
          aria-label="Close card details"
          className="df-capsule apple-btn-press shrink-0 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[#FFF6E9] cursor-pointer"
        >
          <CloseRuneIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Inner Dossier */}
      <div
        data-scrollable="true"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-4 pt-2 pb-4 space-y-3"
      >
        {/* Hero Pedestal Stage (Matte Graphite + Subtle Radial Spotlight) */}
        <div
          className="relative overflow-hidden rounded-[28px] bg-[#121318] border border-white/[0.08] px-4 pt-5 pb-4 flex flex-col items-center justify-center"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.07), transparent 70%)',
            boxShadow:
              'inset 0 1px 0 rgba(255, 255, 255, 0.10), 0 12px 28px rgba(0, 0, 0, 0.55)',
          }}
        >
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-15">
            <LaurelWreathSvg className="w-64 h-44" />
          </div>

          <div className="relative z-10 -rotate-1 transition-transform duration-200">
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
              size="hero"
              livingCardArt={hasLivingPass && previewLive}
              showLivingBadge={!hasLivingPass}
              animationsPaused={!previewLive}
              serialNumber={card.serialNumber}
              existingCount={card.existingCount}
              maxSupply={card.maxSupply}
              effectSummary={effectInfo.isRegistryEffect ? effectInfo.effectSummary : undefined}
            />
          </div>

          {/* Sleek Compact Inline Metadata Row + Muted Edition Caption */}
          <div className="relative z-10 mt-5 w-full flex flex-col items-center gap-1.5 text-center">
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10.5px] font-extrabold uppercase tracking-[0.09em] leading-none">
              <span className="inline-flex items-center gap-1 text-[#FFD479]">
                <CardRarityGem rarity={card.rarity} className="w-3 h-3 shrink-0" />
                <span>{card.rarity}</span>
              </span>
              <span aria-hidden="true" className="text-white/25">•</span>
              <span className="text-[#FFF6E9]/90">{roleLabel}</span>
              <span aria-hidden="true" className="text-white/25">•</span>
              <span
                data-testid="card-detail-element-pill"
                style={{ color: elementMeta ? elementMeta.color : '#A1A1AA' }}
              >
                {elementMeta && beatsMeta
                  ? `${elementMeta.label} (+1 vs ${beatsMeta.label})`
                  : 'Neutral (No Element)'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] font-medium text-white/45 tabular-nums leading-tight">
              <span>Supply {supplyText}</span>
              {starsCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-white/25">•</span>
                  <span className="font-semibold text-[#F5B94A]/90">{starsCount}★ Tier</span>
                </>
              )}
              {currentHp < maxHp && (
                <>
                  <span aria-hidden="true" className="text-white/25">•</span>
                  <span className="font-semibold text-[#FF8FA3]">Wounded {hpPct}% HP</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Card Stats Panel */}
        <div className="apple-card rounded-[26px] p-4">
          <LiquidGlassOverlay tone="warm" roundedClass="rounded-[26px]" />
          <div className="relative z-10 flex items-center justify-between mb-3">
            <span className="text-[16px] font-extrabold text-[#FFF6E9]">
              Card Stats
            </span>
            <span className="text-[12px] font-semibold text-white/60">
              {isEquipped ? `Deck Slot ${slotIdx >= 0 ? slotIdx + 1 : 'Active'}` : 'In Vault Collection'}
            </span>
          </div>
          <div className="relative z-10 grid grid-cols-3 gap-2.5">
            <div className="lg-well rounded-2xl p-2.5 text-center">
              <p className="text-[11px] font-bold uppercase text-white/55">ATK</p>
              <p className="text-[22px] font-extrabold text-[#FF5C7A] tabular-nums leading-tight">{card.atk}</p>
            </div>
            <div className="lg-well rounded-2xl p-2.5 text-center">
              <p className="text-[11px] font-bold uppercase text-white/55">DEF</p>
              <p className="text-[22px] font-extrabold text-[#2BE0C8] tabular-nums leading-tight">{card.def}</p>
            </div>
            <div className="lg-well rounded-2xl p-2.5 text-center">
              <p className="text-[11px] font-bold uppercase text-white/55">Card HP</p>
              <p className="text-[22px] font-extrabold text-[#2BE07A] tabular-nums leading-tight">
                {currentHp}/{maxHp}
              </p>
            </div>
          </div>
        </div>

        {/* Effects Panel */}
        <div className="apple-card rounded-[26px] p-4">
          <LiquidGlassOverlay tone="violet" roundedClass="rounded-[26px]" />
          <div className="relative z-10 flex items-center justify-between gap-2 mb-2.5">
            <p className="text-[16px] font-extrabold text-[#FFF6E9]">
              Card Ability
            </p>
            {effectInfo.triggerLabel && effectInfo.hasEffect && (
              <span className="df-mini-well apple-pill min-h-[24px] rounded-full px-2.5 border border-[#F5B94A]/45 text-[9.5px] font-extrabold uppercase tracking-wider text-[#F5B94A]">
                {effectInfo.triggerLabel}
              </span>
            )}
          </div>
          <div
            data-testid="card-detail-ability"
            className="relative z-10 lg-well rounded-2xl p-3 flex items-center gap-3"
          >
            <div className="df-mini-well w-11 h-11 rounded-full flex items-center justify-center shrink-0">
              <SpecialIcon special={card.special} className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-extrabold text-[#FFF6E9] leading-tight">
                {effectInfo.effectName}
              </p>
              <p className="text-[12px] font-medium text-white/70 leading-snug mt-0.5">
                {effectInfo.effectSummary}
              </p>
              {isShadow && (
                <p className="text-[11px] font-bold text-[#FF5C7A] mt-1">
                  Shadow Vessel · Frozen -20% Stats (Permanent Lock)
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Living Art + Forge Affinity Panels */}
        <div className="grid grid-cols-2 gap-3">
          <div className="apple-card rounded-[24px] p-3.5 flex flex-col justify-between gap-2.5">
            <LiquidGlassOverlay tone="cyan" compact roundedClass="rounded-[24px]" />
            <div className="relative z-10">
              <p className="text-[11px] font-bold uppercase text-[#F5B94A]">
                Living Art
              </p>
              <p className="text-[13px] font-extrabold text-[#FFF6E9] mt-1">
                {hasLivingPass ? '30-Day Pass Active' : 'Pass Inactive'}
              </p>
              <p className="text-[11px] font-medium text-white/60 leading-snug mt-0.5">
                {hasLivingPass ? 'Breathing pose & glow active.' : 'Unlock in Store to animate art.'}
              </p>
            </div>
            <button
              type="button"
              data-testid="card-detail-living-toggle"
              onClick={() => setPreviewLive((prev) => !prev)}
              className="relative z-10 df-mini-well apple-btn-press w-full min-h-[36px] py-2 px-3 rounded-full text-[11px] font-bold text-[#FFF6E9] cursor-pointer"
            >
              {previewLive ? 'Pause Motion' : 'Play Motion'}
            </button>
          </div>

          <div className="apple-card rounded-[24px] p-3.5 flex flex-col justify-between gap-2.5">
            <LiquidGlassOverlay tone="emerald" compact roundedClass="rounded-[24px]" />
            <div className="relative z-10">
              <p className="text-[11px] font-bold uppercase text-[#2BE0C8]">
                Forge Affinity
              </p>
              <p className="text-[13px] font-extrabold text-[#FFF6E9] mt-1">
                {isShadow ? 'Shadow Sealed' : `Forge Lv ${upgradeLv}/5`}
              </p>
              <p className="text-[11px] font-medium text-white/60 leading-snug mt-0.5">
                {isShadow
                  ? 'Frozen vessels keep static stats.'
                  : 'Burn spare cards in Deck to boost Card HP.'}
              </p>
            </div>
            <div className="relative z-10 flex items-center gap-1.5">
              {[0, 1, 2, 3, 4].map((idx) => (
                <span
                  key={idx}
                  className={`h-2 flex-1 rounded-full ${
                    idx < upgradeLv ? 'bg-[#2BE07A]' : 'bg-[#120E17] border border-white/10'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Liquid Glass Bottom Action Bar */}
      <div className="shrink-0 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="df-capsule rounded-[24px] p-2 flex items-center gap-2">
          <LiquidGlassOverlay tone="warm" compact showCaustic={false} roundedClass="rounded-[24px]" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="relative z-10 df-mini-well apple-btn-press min-w-[48px] min-h-[44px] h-12 px-4 rounded-full flex items-center justify-center gap-1 text-[13px] font-bold text-[#FFF6E9] cursor-pointer shrink-0"
          >
            <span aria-hidden="true">←</span>
            <span>Back</span>
          </button>

          {onToggleDeck ? (
            <button
              type="button"
              disabled={busy || card.destroyed}
              data-testid="card-detail-toggle-deck-btn"
              onClick={() => onToggleDeck(card.id)}
              className={`relative z-10 flex-1 min-h-[44px] h-12 px-4 rounded-full font-extrabold text-[14px] disabled:opacity-50 cursor-pointer ${
                isEquipped ? 'apple-cta-coral' : 'apple-cta-green apple-cta-sheen'
              }`}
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
              className="relative z-10 apple-cta-green apple-cta-sheen flex-1 min-h-[44px] h-12 px-4 rounded-full font-extrabold text-[14px] cursor-pointer"
            >
              Done Inspecting
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
