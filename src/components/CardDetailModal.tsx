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
      ? `${card.existingCount}/${card.maxSupply && card.maxSupply > 0 ? card.maxSupply : '∞'}`
      : '∞';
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
      className="fixed inset-0 z-50 h-[100dvh] flex flex-col justify-between overflow-hidden animate-window-enter"
      style={{
        background: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Ambient Emerald & Amber subtle backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-0"
      >
        <div
          className="absolute -top-12 -left-12 w-[260px] h-[260px] rounded-full"
          style={{ background: '#0F5132', opacity: 0.2, filter: 'blur(80px)' }}
        />
        <div
          className="absolute bottom-[16%] -right-12 w-[260px] h-[260px] rounded-full"
          style={{ background: '#B45309', opacity: 0.2, filter: 'blur(80px)' }}
        />
      </div>

      {/* Liquid Glass Container Shell */}
      <div className="relative z-10 w-full max-w-[430px] h-full mx-auto flex flex-col justify-between px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))]">
        {/* Top Bar: Single Top-Right Frosted X + Gold Badge */}
        <div className="shrink-0 pb-2 flex items-center justify-between gap-2.5">
          <span className="liquid-glass-pill-gold rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em]">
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
            className="liquid-glass-pill apple-btn-press shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[#FFFFFF] cursor-pointer"
          >
            <CloseRuneIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Liquid Glass Inner Dossier */}
        <div
          data-scrollable="true"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none py-2 space-y-3"
        >
          {/* Floating Solid Card Art with Subtle Rarity Glow (no competing grey box) */}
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

            {/* Clean Glass Metadata Chips below card (no Card HP duplicate text) */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span className="liquid-glass-pill rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#FFFFFF]">
                {card.rarity}
              </span>
              <span className="liquid-glass-pill rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#F2B84B]">
                {card.special}
              </span>
              <span className="liquid-glass-pill rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#9A9AA8] tabular-nums">
                SUPPLY {supplyText}
              </span>
              <span
                data-testid="card-detail-element-pill"
                className="liquid-glass-pill rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em]"
                style={{ color: elementMeta ? elementMeta.color : '#9A9AA8' }}
              >
                {elementMeta && beatsMeta
                  ? `${elementMeta.label} (+1 vs ${beatsMeta.label})`
                  : roleLabel}
              </span>
              {starsCount > 0 && (
                <span className="liquid-glass-pill-gold rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] tabular-nums">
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
          <div className="asc-liquid-glass rounded-[24px] p-4 flex flex-col gap-3">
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

          {/* Card Ability Glass Panel */}
          <div className="asc-liquid-glass rounded-[24px] p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9A9AA8]">
                CARD ABILITY
              </p>
              {effectInfo.triggerLabel && effectInfo.hasEffect && (
                <span className="liquid-glass-pill-gold rounded-full px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.08em]">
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

          {/* Living Art + Forge Affinity Glass Panels */}
          <div className="grid grid-cols-2 gap-3">
            <div className="asc-liquid-glass rounded-[24px] p-3.5 flex flex-col justify-between gap-2.5">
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
                className="liquid-glass-pill apple-btn-press w-full h-[34px] px-3 rounded-full text-[11px] font-bold text-[#FFFFFF] cursor-pointer"
              >
                {previewLive ? 'Pause Motion' : 'Play Motion'}
              </button>
            </div>

            <div className="asc-liquid-glass rounded-[24px] p-3.5 flex flex-col justify-between gap-2.5">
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

        {/* Bottom Glass Capsule CTA (no duplicate Back button) */}
        <div className="shrink-0 pt-2">
          {onToggleDeck ? (
            <button
              type="button"
              disabled={busy || card.destroyed}
              data-testid="card-detail-toggle-deck-btn"
              onClick={() => onToggleDeck(card.id)}
              className={`w-full min-h-[46px] h-12 px-5 rounded-full font-extrabold text-[13.5px] disabled:opacity-50 cursor-pointer transition-transform active:scale-[0.98] ${
                isEquipped
                  ? 'text-[#F85149]'
                  : 'bg-[#F2B84B] text-[#0A0A0F]'
              }`}
              style={
                isEquipped
                  ? {
                      background: 'rgba(248, 81, 73, 0.14)',
                      backdropFilter: 'blur(20px) saturate(160%)',
                      WebkitBackdropFilter: 'blur(20px) saturate(160%)',
                      border: '1px solid rgba(248, 81, 73, 0.35)',
                    }
                  : {
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), 0 8px 20px rgba(0,0,0,0.45)',
                    }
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
              className="liquid-glass-pill apple-btn-press w-full min-h-[46px] h-12 px-5 rounded-full font-bold text-[13.5px] text-[#FFFFFF] cursor-pointer"
            >
              Close Preview
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
