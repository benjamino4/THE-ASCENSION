import React, { useState } from 'react';
import {
  getCardDisplayHp,
  getCardEffectText,
  getCardRole,
  type PlayerState,
  type ShadowCard,
} from '../gameState';
import {
  CardRarityGem,
  CloseRuneIcon,
  LaurelWreathSvg,
  SpecialIcon,
} from '../icons';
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
  const slotIdx = player.deckSlots.findIndex((id) => id === card.id);
  const isEquipped = slotIdx >= 0 || card.equipped;
  const role = getCardRole(card.special);
  const roleLabel = role === 'STRIKE' ? 'Warrior' : role === 'GUARD' ? 'Sentinel' : 'Mage';
  const currentHp = getCardDisplayHp(card);
  const maxHp = card.maxHp ?? currentHp;
  const isShadow = card.rarity === 'SHADOW' || card.frozen;
  const hasLivingPass = Boolean(player.livingCardArt);
  const supplyText =
    typeof card.existingCount === 'number'
      ? `${card.existingCount} / ${card.maxSupply && card.maxSupply > 0 ? card.maxSupply : '∞'}`
      : 'Collectible Edition';
  const starsCount = Math.max(0, Math.min(5, Math.round(card.starTier ?? 0)));
  const upgradeLv = Math.max(0, Math.min(card.maxUpgradeCap ?? 5, card.upgradeLevel ?? 0));

  return (
    <div
      data-testid="card-detail-modal"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#141117]/94 p-3 pt-4 pb-5 overflow-hidden"
    >
      {/* Top Bar */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#FFD479]">
            Collector Card Detail
          </p>
          <h2 className="rpg-display-font text-[20px] font-black text-[#FFF6E9] leading-tight truncate">
            {card.name}
          </h2>
        </div>
        <button
          type="button"
          data-testid="card-detail-close-btn"
          onClick={onClose}
          aria-label="Close card details"
          className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-[#231C2A] border border-[#FFF6E9]/20 text-[#FFF6E9] active:scale-95 transition-transform"
          style={{ boxShadow: '0 3px 0 #0D0A10' }}
        >
          <CloseRuneIcon className="w-6 h-6" />
        </button>
      </div>

      {/* Scrollable Inner Dossier (keeps outer 100dvh locked) */}
      <div className="flex-1 min-h-0 overflow-y-auto py-2 px-0.5 space-y-2.5">
        {/* Hero Pedestal Stage with Tilted Card */}
        <div
          className="relative rounded-[24px] p-4 flex flex-col items-center justify-center overflow-hidden border border-[#FFF6E9]/14"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(245,185,74,0.2) 0%, rgba(242,107,122,0.12) 48%, rgba(26,20,32,0.98) 100%)',
            boxShadow: 'inset 1px 1.5px 0 rgba(255,246,233,0.18), 0 6px 0 #0D0A10',
          }}
        >
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-50">
            <LaurelWreathSvg className="w-64 h-44" />
          </div>

          <div className="relative z-10 -rotate-2 transition-transform duration-200">
            <RpgCard
              cardId={card.id}
              name={card.name}
              rarity={card.rarity}
              atk={card.atk}
              def={card.def}
              hp={currentHp}
              maxHp={maxHp}
              special={card.special}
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
            />
          </div>

          <div className="relative z-10 mt-3 flex flex-wrap items-center justify-center gap-1.5">
            <span className="df-capsule px-2.5 py-1 text-[10px] font-black text-[#FFD479] uppercase tracking-wider flex items-center gap-1">
              <CardRarityGem rarity={card.rarity} className="w-3 h-3" />
              {card.rarity}
            </span>
            <span className="df-capsule px-2.5 py-1 text-[10px] font-black text-[#FFF6E9] uppercase tracking-wider">
              {roleLabel}
            </span>
            {starsCount > 0 && (
              <span className="df-capsule px-2.5 py-1 text-[10px] font-black text-[#FFD479]">
                {starsCount}★ Tier
              </span>
            )}
            <span className="df-capsule px-2.5 py-1 text-[10px] font-black text-[#B8A9C9]">
              Supply {supplyText}
            </span>
          </div>
        </div>

        {/* Card Setup Panel */}
        <div className="df-liquid-panel rounded-[22px] p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black uppercase tracking-[0.14em] text-[#FFD479]">
              Card Setup
            </span>
            <span className="text-[10px] font-bold text-[#B8A9C9]">
              {isEquipped ? `Deck Slot ${slotIdx >= 0 ? slotIdx + 1 : 'Active'}` : 'In Vault Collection'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="df-mini-well rounded-[14px] p-2 text-center">
              <p className="text-[9px] font-bold uppercase tracking-wider text-[#B8A9C9]">ATK</p>
              <p className="text-[18px] font-black text-[#FF8FA3] tabular-nums leading-tight">{card.atk}</p>
            </div>
            <div className="df-mini-well rounded-[14px] p-2 text-center">
              <p className="text-[9px] font-bold uppercase tracking-wider text-[#B8A9C9]">DEF</p>
              <p className="text-[18px] font-black text-[#6BCBEF] tabular-nums leading-tight">{card.def}</p>
            </div>
            <div className="df-mini-well rounded-[14px] p-2 text-center">
              <p className="text-[9px] font-bold uppercase tracking-wider text-[#B8A9C9]">HP</p>
              <p className="text-[18px] font-black text-[#3DDC97] tabular-nums leading-tight">
                {currentHp}/{maxHp}
              </p>
            </div>
          </div>
        </div>

        {/* Effects Panel */}
        <div className="df-liquid-panel rounded-[22px] p-3">
          <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#3DDC97] mb-2">
            Effects
          </p>
          <div className="df-mini-well rounded-[16px] p-2.5 flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-[#141117] border border-[#FFF6E9]/16 flex items-center justify-center shrink-0">
              <SpecialIcon special={card.special} className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-black text-[#FFF6E9] leading-tight">{card.special}</p>
              <p className="text-[11px] font-semibold text-[#B8A9C9] leading-snug mt-0.5">
                {getCardEffectText(card.special, card.rarity, card.mythicPenalty)}
              </p>
              {isShadow && (
                <p className="text-[10px] font-black text-[#FF8FA3] mt-1">
                  Shadow Vessel · Frozen -20% Stats (Permanent Lock)
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Living Art + Boost / Affinity Panels */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="df-liquid-panel rounded-[20px] p-3 flex flex-col justify-between gap-2">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#FFD479]">
                Living Art
              </p>
              <p className="text-[11px] font-bold text-[#FFF6E9] mt-1">
                {hasLivingPass ? '30-Day Pass Active' : 'Pass Inactive'}
              </p>
              <p className="text-[10px] text-[#B8A9C9] leading-snug mt-0.5">
                {hasLivingPass ? 'Breathing pose & subtle glow active.' : 'Unlock in Store to animate art.'}
              </p>
            </div>
            <button
              type="button"
              data-testid="card-detail-living-toggle"
              onClick={() => setPreviewLive((prev) => !prev)}
              className="w-full py-1.5 px-2.5 rounded-full bg-[#141117] border border-[#FFF6E9]/18 text-[10px] font-black text-[#FFF6E9] active:scale-95 transition-transform"
            >
              {previewLive ? 'Pause Motion' : 'Play Motion'}
            </button>
          </div>

          <div className="df-liquid-panel rounded-[20px] p-3 flex flex-col justify-between gap-2">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#6BCBEF]">
                Boost / Affinity
              </p>
              <p className="text-[11px] font-bold text-[#FFF6E9] mt-1">
                {isShadow ? 'Shadow Sealed' : `Forge Lv ${upgradeLv}/5`}
              </p>
              <p className="text-[10px] text-[#B8A9C9] leading-snug mt-0.5">
                {isShadow
                  ? 'Frozen vessels keep static stats.'
                  : 'Burn spare cards in Deck to boost HP.'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3, 4].map((idx) => (
                <span
                  key={idx}
                  className={`h-2 flex-1 rounded-full border border-[#141117] ${
                    idx < upgradeLv ? 'bg-[#3DDC97]' : 'bg-[#141117]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="shrink-0 pt-2 flex items-center gap-2.5">
        {onToggleDeck ? (
          <button
            type="button"
            disabled={busy || card.destroyed}
            data-testid="card-detail-toggle-deck-btn"
            onClick={() => onToggleDeck(card.id)}
            className={`flex-1 py-3 px-4 rounded-full font-black text-[13px] tracking-wide active:translate-y-0.5 transition-transform disabled:opacity-50 ${
              isEquipped ? 'btn-cancel-crimson text-[#FFF6E9]' : 'df-scenario-slab text-[#24160A]'
            }`}
          >
            {card.destroyed
              ? 'Card Shattered'
              : isEquipped
                ? `Remove from Slot ${slotIdx >= 0 ? slotIdx + 1 : ''}`.trim()
                : 'Add to Current Deck'}
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-full df-scenario-slab font-black text-[13px] text-[#24160A] active:translate-y-0.5 transition-transform"
          >
            Done Inspecting
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="w-12 h-12 rounded-full flex items-center justify-center bg-[#2B2233] border border-[#FFF6E9]/22 text-[#FFF6E9] active:scale-95 transition-transform"
          style={{ boxShadow: '0 4px 0 #0D0A10' }}
        >
          <CloseRuneIcon className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};
