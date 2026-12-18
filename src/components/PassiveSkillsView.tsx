import React, { useEffect, useState } from 'react';
import {
  MAX_MAIN_SKILL_SLOTS,
  PASSIVE_SKILLS_CATALOG,
  formatSkillCooldownDuration,
  formatSkillCooldownRemaining,
  getAllDynamicSkillsForPlayer,
  getRankSkillChoicesForTier,
  getSkillEffectSummary,
  getSkillUpgradeCost,
  type DynamicSkillDef,
  type PassiveSkillDef,
  type PlayerState,
  type SkillCategory,
} from '../gameState';
import { equipOrUpgradeServerSkill, pickServerRankSkill } from '../apiClient';
import {
  CheckRuneIcon,
  CloseRuneIcon,
  CoreCoinIcon,
  SkillEffectIconSvg,
  SkillMedallionSvg,
} from '../icons';

const CATEGORY_STYLE: Record<
  SkillCategory,
  {
    label: string;
    rimHex: string;
    trackBg: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  shadow: {
    label: 'SHADOW',
    rimHex: '#C084FC',
    trackBg: 'linear-gradient(135deg, rgba(59, 19, 112, 0.78) 0%, rgba(18, 8, 42, 0.96) 100%)',
    badgeBg: '#3B0764',
    badgeText: '#E9D5FF',
  },
  oracle: {
    label: 'ORACLE',
    rimHex: '#67E8F9',
    trackBg: 'linear-gradient(135deg, rgba(8, 74, 131, 0.72) 0%, rgba(12, 16, 44, 0.96) 100%)',
    badgeBg: '#082F49',
    badgeText: '#A5F3FC',
  },
  combat: {
    label: 'COMBAT',
    rimHex: '#F87171',
    trackBg: 'linear-gradient(135deg, rgba(127, 29, 29, 0.72) 0%, rgba(24, 9, 34, 0.96) 100%)',
    badgeBg: '#450A0A',
    badgeText: '#FECACA',
  },
  utility: {
    label: 'UTILITY',
    rimHex: '#FBBF24',
    trackBg: 'linear-gradient(135deg, rgba(120, 53, 15, 0.72) 0%, rgba(22, 11, 36, 0.96) 100%)',
    badgeBg: '#451A03',
    badgeText: '#FDE68A',
  },
};

export const PassiveSkillsView: React.FC<{
  player: PlayerState;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerState>>;
  onClose: () => void;
  onNotice: (msg: string) => void;
}> = ({ player, setPlayer, onClose, onNotice }) => {
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [swapPickerForId, setSwapPickerForId] = useState<string | null>(null);
  const [pulsedSlot, setPulsedSlot] = useState<{ idx: number; tick: number } | null>(null);
  const [pendingAction, setPendingAction] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedSkillId) {
          setSelectedSkillId(null);
          setSwapPickerForId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, selectedSkillId]);

  const equippedIds = (player.equippedSkillIds ?? []).slice(0, MAX_MAIN_SKILL_SLOTS);
  const skillLevels = player.skillLevels ?? {};
  const ownedSkillSet = new Set(player.ownedSkillIds ?? []);
  const dynamicSkills = getAllDynamicSkillsForPlayer(player);
  const rankChoices = getRankSkillChoicesForTier(dynamicSkills, player.rank);
  const showRankPicker =
    rankChoices.length >= 2 && !player.rankSkillChoices?.[player.rank];
  const nowMs = Date.now();

  const getSkillLevel = (id: string) => skillLevels[id] ?? 1;
  const getDynamicSkillDef = (id: string): DynamicSkillDef | undefined =>
    dynamicSkills.find((s) => s.skill_id === id);
  const getSkillDef = (id: string): PassiveSkillDef | undefined => {
    const legacy = PASSIVE_SKILLS_CATALOG.find((s) => s.id === id);
    if (legacy) return legacy;
    const dyn = getDynamicSkillDef(id);
    if (!dyn) return undefined;
    return {
      id: dyn.skill_id,
      name: dyn.name,
      category: dyn.category,
      shortDesc: dyn.shortDesc || getSkillEffectSummary(dyn),
      effectValue: (lv: number) => `${getSkillEffectSummary(dyn)} (Lv.${lv})`,
      maxLevel: dyn.maxLevel ?? 5,
      baseCost: dyn.baseCost ?? 10,
      rarity: dyn.type === 'SPECIAL' ? 'LEGENDARY' : 'RARE',
    };
  };

  const handlePickRankSkill = async (skill: DynamicSkillDef) => {
    if (pendingAction) return;
    setPendingAction(true);
    try {
      const res = await pickServerRankSkill(player.rank, skill.skill_id, player);
      setPlayer(res.player);
      onNotice(`Rank ${player.rank} Skill Unlocked: ${skill.name}`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to select rank skill.');
    } finally {
      setPendingAction(false);
    }
  };

  const selectedDef = selectedSkillId ? getSkillDef(selectedSkillId) : undefined;
  const selectedDyn = selectedSkillId ? getDynamicSkillDef(selectedSkillId) : undefined;
  const selectedLevel = selectedDef ? getSkillLevel(selectedDef.id) : 1;
  const selectedSlotIdx = selectedDef ? equippedIds.indexOf(selectedDef.id) : -1;
  const selectedEquipped = selectedSlotIdx >= 0;
  const selectedUpgradeCost = selectedDef ? getSkillUpgradeCost(selectedDef.id, selectedLevel) : 30;
  const selectedIsMax = selectedDef ? selectedLevel >= selectedDef.maxLevel : false;

  const handleEquipOrSwap = async (skillId: string, replaceSlotIdx?: number) => {
    if (pendingAction) return;
    setPendingAction(true);
    try {
      const res = await equipOrUpgradeServerSkill({
        action: 'equip',
        skillId,
        replaceSlotIdx,
        currentPlayer: player,
      });
      if (res.action === 'slots_full') {
        setSelectedSkillId(skillId);
        setSwapPickerForId(skillId);
        onNotice(res.message);
        return;
      }
      setPlayer(res.player);
      if ((res.action === 'equipped' || res.action === 'swapped') && typeof res.slotIndex === 'number') {
        setPulsedSlot({ idx: res.slotIndex, tick: Date.now() });
        setSwapPickerForId(null);
      }
      onNotice(res.message);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to equip skill.');
    } finally {
      setPendingAction(false);
    }
  };

  const handleUnequip = async (skillId: string) => {
    if (pendingAction) return;
    setPendingAction(true);
    try {
      const res = await equipOrUpgradeServerSkill({
        action: 'unequip',
        skillId,
        currentPlayer: player,
      });
      setPlayer(res.player);
      setSwapPickerForId(null);
      onNotice(res.message);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to unequip skill.');
    } finally {
      setPendingAction(false);
    }
  };

  const handleUpgrade = async (skillId: string) => {
    if (pendingAction) return;
    setPendingAction(true);
    try {
      const res = await equipOrUpgradeServerSkill({
        action: 'upgrade',
        skillId,
        currentPlayer: player,
      });
      setPlayer(res.player);
      const slotIdx = equippedIds.indexOf(skillId);
      if (slotIdx >= 0) {
        setPulsedSlot({ idx: slotIdx, tick: Date.now() });
      }
      const def = getSkillDef(skillId);
      onNotice(`${def?.name ?? 'Skill'} upgraded to Tier ${res.newLevel ?? ''}! (-${res.cost ?? 0} Cores)`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Cannot upgrade skill.');
    } finally {
      setPendingAction(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Passive Skills Hub"
      data-testid="passive-skills-screen"
      className="rpg-contain absolute inset-0 bottom-[58px] z-40 flex flex-col overflow-hidden animate-window-enter select-none"
      style={{
        background:
          'radial-gradient(ellipse 90% 42% at 24% 12%, rgba(6, 182, 212, 0.16), transparent 66%), radial-gradient(ellipse 90% 46% at 80% 86%, rgba(139, 92, 246, 0.26), transparent 70%), #10061F',
      }}
    >
      {/* Top Header */}
      <header className="shrink-0 px-3.5 pt-2.5 pb-2 flex items-center justify-between gap-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rotate-45 bg-[#67E8F9] border border-[#FFFFFF]"
          />
          <h1 className="rpg-engraved-title text-[16px] font-black tracking-[0.14em] text-[#F8FAFC] uppercase">
            PASSIVE SKILLS
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-7 px-2.5 rounded-full bg-[#1C0E3D] border border-[#F59E0B]/45 flex items-center gap-1.5">
            <CoreCoinIcon className="w-4 h-4 shrink-0" />
            <span data-testid="skills-cores-balance" className="text-xs font-black text-white tabular-nums">
              {player.cores}
            </span>
          </div>

          <button
            type="button"
            aria-label="Close Passive Skills"
            onClick={() => {
              if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(10);
              }
              onClose();
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 active:scale-90 transition-transform"
          >
            <CloseRuneIcon className="w-6.5 h-6.5" />
          </button>
        </div>
      </header>

      {/* TOP HORIZONTAL LOADOUT RAIL: Strictly 2 Large Carved Liquid-Glass Main Sockets */}
      <section
        aria-label="Main Skill Loadout"
        className="rpg-liquid-glass shrink-0 mx-3.5 mt-2.5 rounded-2xl p-2.5 flex flex-col gap-2"
      >
        <div className="grid grid-cols-2 gap-2.5">
          {[0, 1].map((slotIdx) => {
            const skillId = equippedIds[slotIdx];
            const def = skillId ? getSkillDef(skillId) : undefined;
            const lv = def ? getSkillLevel(def.id) : 1;
            const catStyle = def ? CATEGORY_STYLE[def.category] : null;
            const isPulsing = pulsedSlot?.idx === slotIdx;

            return (
              <button
                key={slotIdx}
                type="button"
                data-testid={`main-skill-slot-${slotIdx}`}
                aria-label={
                  def ? `Main Slot ${slotIdx + 1}: ${def.name} Tier ${lv}` : `Main Slot ${slotIdx + 1}: Empty`
                }
                onClick={() => {
                  if (def) {
                    setSelectedSkillId(def.id);
                    setSwapPickerForId(null);
                  } else {
                    onNotice('Select any skill below to equip into empty Main Slot.');
                  }
                }}
                className="rpg-liquid-glass relative h-[76px] rounded-2xl flex items-center gap-2.5 px-2.5 cursor-pointer transition-transform active:scale-95 overflow-hidden text-left"
                style={{
                  borderTop: def ? `1px solid ${catStyle!.rimHex}` : undefined,
                }}
              >
                {isPulsing && (
                  <span
                    key={pulsedSlot?.tick}
                    aria-hidden="true"
                    className="animate-slot-flash pointer-events-none absolute inset-0 rounded-2xl border-2 border-[#FFFFFF] bg-[#67E8F9]/30"
                  />
                )}

                {def ? (
                  <>
                    <div className="relative shrink-0 flex items-center justify-center">
                      {(() => {
                        const dynSlot = getDynamicSkillDef(def.id);
                        return dynSlot ? (
                          <SkillEffectIconSvg
                            effectType={dynSlot.effect_type}
                            iconKey={dynSlot.icon_key}
                            originType={dynSlot.type}
                            level={lv}
                            className="w-11 h-11"
                          />
                        ) : (
                          <SkillMedallionSvg
                            skillId={def.id}
                            category={def.category}
                            level={lv}
                            className="w-11 h-11"
                          />
                        );
                      })()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[8px] font-black tracking-[0.14em] text-[#67E8F9] uppercase leading-none">
                        MAIN SLOT {slotIdx + 1}
                      </span>
                      <span className="mt-1 block text-[10px] font-black text-white truncate leading-tight">
                        {def.name}
                      </span>
                      <span className="mt-0.5 inline-block text-[8.5px] font-black text-[#FDE68A] tabular-nums leading-none">
                        Tier {lv}{def.rarity === 'LEGENDARY' ? ' · LEGENDARY' : ''}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="w-full flex flex-col items-center justify-center gap-1">
                    <div className="w-8 h-8 rounded-full bg-[#080314]/80 border border-white/20 flex items-center justify-center text-base font-black text-white/45">
                      +
                    </div>
                    <span className="text-[8.5px] font-extrabold tracking-wider text-white/55 uppercase">
                      MAIN SLOT {slotIdx + 1}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <p
          data-testid="main-skill-slots-label"
          className="text-center text-[10px] font-black tracking-[0.18em] text-[#67E8F9] uppercase"
        >
          {equippedIds.length} / {MAX_MAIN_SKILL_SLOTS} MAIN SKILL SLOTS ACTIVE
        </p>
      </section>

      {/* SCROLLABLE HORIZONTAL SKILL TRACKS LIST (Active Effect Skills + Legacy Passives) */}
      <div
        data-scrollable="true"
        data-testid="skills-track-list"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3.5 py-2.5 flex flex-col gap-2"
      >
        {showRankPicker && (
          <div
            data-testid="rank-skill-picker"
            className="rpg-liquid-glass shrink-0 rounded-2xl p-2.5 border border-[#FDE68A]/65 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black tracking-[0.14em] text-[#FDE68A] uppercase">
                Rank {player.rank} Skill Choice (Pick 1 Permanently)
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {rankChoices.slice(0, 3).map((sk) => (
                <button
                  key={sk.skill_id}
                  type="button"
                  data-testid={`pick-rank-skill-${sk.skill_id}`}
                  disabled={pendingAction}
                  onClick={() => handlePickRankSkill(sk)}
                  className="rounded-xl p-1.5 bg-[#12082A] border border-white/25 flex flex-col items-center gap-1 cursor-pointer active:scale-95"
                >
                  <SkillEffectIconSvg
                    effectType={sk.effect_type}
                    iconKey={sk.icon_key}
                    originType={sk.type}
                    className="w-9 h-9"
                  />
                  <span className="text-[8.5px] font-black text-white leading-tight text-center line-clamp-1">
                    {sk.name}
                  </span>
                  <span className="text-[7px] font-bold text-[#67E8F9] leading-tight text-center line-clamp-2">
                    {getSkillEffectSummary(sk)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {dynamicSkills.map((sk) => {
          const lv = getSkillLevel(sk.skill_id);
          const slotIdx = equippedIds.indexOf(sk.skill_id);
          const isEquipped = slotIdx >= 0;
          const isOwned =
            ownedSkillSet.size === 0 ||
            ownedSkillSet.has(sk.skill_id) ||
            isEquipped ||
            (sk.type === 'NORMAL' && sk.unlock_source?.rank === player.rank);
          const cat = CATEGORY_STYLE[sk.category];
          const cd = formatSkillCooldownRemaining(player.skillCooldowns?.[sk.skill_id], nowMs);
          const slotsFull = equippedIds.length >= MAX_MAIN_SKILL_SLOTS;
          const effectBadge =
            sk.effect_type === 'HEALING'
              ? { label: 'HEALING', bg: '#064E3B', text: '#6EE7B7', rim: '#34D399' }
              : sk.effect_type === 'BOOSTER'
                ? { label: 'BOOSTER', bg: '#451A03', text: '#FDE68A', rim: '#FBBF24' }
                : sk.effect_type === 'STANCE_SWAP'
                  ? { label: 'SWAP', bg: '#3B0764', text: '#F5D0FE', rim: '#E879F9' }
                  : { label: 'NERF', bg: '#450A0A', text: '#FECACA', rim: '#F87171' };

          return (
            <div
              key={sk.skill_id}
              data-testid={`skill-track-${sk.skill_id}`}
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedSkillId(sk.skill_id);
                setSwapPickerForId(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedSkillId(sk.skill_id);
                  setSwapPickerForId(null);
                }
              }}
              className="rpg-liquid-glass shrink-0 min-h-[68px] rounded-2xl px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-transform active:scale-[0.99]"
              style={{
                borderTop: `1px solid ${isEquipped ? effectBadge.rim : 'rgba(103,232,249,0.42)'}`,
                borderLeft: `1px solid ${isEquipped ? effectBadge.rim : 'rgba(103,232,249,0.28)'}`,
                opacity: isOwned ? 1 : 0.72,
              }}
            >
              <div className="shrink-0">
                <SkillEffectIconSvg
                  effectType={sk.effect_type}
                  iconKey={sk.icon_key}
                  originType={sk.type}
                  level={lv}
                  className="w-11 h-11"
                />
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[12px] font-black text-white truncate leading-tight">
                    {sk.name}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1">
                  <span
                    className="shrink-0 rounded px-1 py-[0.5px] text-[7px] font-black uppercase tracking-wider leading-none"
                    style={{ backgroundColor: effectBadge.bg, color: effectBadge.text, border: `1px solid ${effectBadge.rim}` }}
                  >
                    {effectBadge.label}
                  </span>
                  <span
                    className="shrink-0 rounded px-1 py-[0.5px] text-[7px] font-black uppercase leading-none"
                    style={{ backgroundColor: cat.badgeBg, color: cat.badgeText }}
                  >
                    {sk.type === 'SPECIAL' ? 'SPECIAL' : `RANK ${sk.unlock_source?.rank ?? 'E'}`}
                  </span>
                  {sk.cooldown_seconds > 0 && (
                    <span className="shrink-0 rounded px-1 py-[0.5px] bg-[#1E1B4B] border border-[#FDE68A]/55 text-[7px] font-black text-[#FDE68A] tabular-nums leading-none">
                      {cd.onCooldown ? `CD ${cd.label}` : `CD ${formatSkillCooldownDuration(sk.cooldown_seconds)}`}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[9.5px] font-semibold text-white/85 truncate leading-tight">
                  {getSkillEffectSummary(sk)}
                </p>
              </div>
              <div className="shrink-0 w-[90px] flex flex-col gap-1">
                <button
                  type="button"
                  data-testid={`skill-equip-btn-${sk.skill_id}`}
                  disabled={!isOwned && !isEquipped}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isEquipped) {
                      setSelectedSkillId(sk.skill_id);
                      setSwapPickerForId(null);
                    } else {
                      handleEquipOrSwap(sk.skill_id);
                    }
                  }}
                  className="h-[25px] w-full px-1.5 rounded-lg text-[8px] font-black tracking-wider uppercase cursor-pointer disabled:opacity-45 active:scale-95 whitespace-nowrap flex items-center justify-center gap-1"
                  style={
                    isEquipped
                      ? {
                          background: 'linear-gradient(135deg, rgba(6,182,212,0.34), rgba(16,185,129,0.22))',
                          border: `1px solid ${effectBadge.rim}`,
                          color: '#ECFEFF',
                        }
                      : slotsFull
                        ? {
                            background: '#221145',
                            border: '1px solid rgba(192,132,252,0.55)',
                            color: '#E9D5FF',
                          }
                        : {
                            background: 'linear-gradient(135deg, #6D28D9, #4C1D95)',
                            border: '1px solid #DDD6FE',
                            color: '#FFFFFF',
                          }
                  }
                >
                  {isEquipped && <CheckRuneIcon className="w-2.5 h-2.5 text-[#67E8F9]" />}
                  <span>{!isOwned && !isEquipped ? 'LOCKED' : isEquipped ? 'EQUIPPED' : slotsFull ? 'SWAP MAIN' : 'EQUIP'}</span>
                </button>
                <span className="text-center text-[7px] font-bold text-[#94A3B8] uppercase leading-none">
                  {sk.frequency === 'ONCE_PER_DUEL' ? '1× / DUEL' : '1× / PHASE'}
                </span>
              </div>
            </div>
          );
        })}

        {PASSIVE_SKILLS_CATALOG.map((skill) => {
          const lv = getSkillLevel(skill.id);
          const slotIdx = equippedIds.indexOf(skill.id);
          const isEquipped = slotIdx >= 0;
          const cat = CATEGORY_STYLE[skill.category];
          const upgradeCost = getSkillUpgradeCost(skill.id, lv);
          const isMax = lv >= skill.maxLevel;
          const isSelected = selectedSkillId === skill.id;
          const slotsFull = equippedIds.length >= MAX_MAIN_SKILL_SLOTS;

          return (
            <div
              key={skill.id}
              data-testid={`skill-track-${skill.id}`}
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedSkillId(skill.id);
                setSwapPickerForId(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedSkillId(skill.id);
                  setSwapPickerForId(null);
                }
              }}
              className="rpg-liquid-glass shrink-0 min-h-[64px] rounded-2xl px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-transform active:scale-[0.99]"
              style={{
                borderTop: `1px solid ${isSelected || isEquipped ? cat.rimHex : 'rgba(103,232,249,0.48)'}`,
                borderLeft: `1px solid ${isSelected || isEquipped ? cat.rimHex : 'rgba(103,232,249,0.34)'}`,
              }}
            >
              {/* Left: Circular Arcane Rune Medallion */}
              <div className="shrink-0">
                <SkillMedallionSvg
                  skillId={skill.id}
                  category={skill.category}
                  level={lv}
                  className="w-11 h-11"
                />
              </div>

              {/* Center-Left: Full Name + Rarity/Tier Chips + Crisp 1-line Summary */}
              <div className="min-w-0 flex-1 text-left">
                <span className="block text-[12px] font-black text-white truncate leading-tight">
                  {skill.name}
                </span>
                <div className="mt-0.5 flex items-center gap-1">
                  {skill.rarity && (
                    <span
                      className={`shrink-0 rounded px-1 py-[0.5px] text-[7px] font-black uppercase tracking-wider border leading-none ${
                        skill.rarity === 'LEGENDARY'
                          ? 'bg-[#451A03] border-[#FDE68A]/85 text-[#FEF3C7]'
                          : skill.rarity === 'MYTHIC'
                            ? 'bg-[#3B0764] border-[#C084FC]/75 text-[#F3E8FF]'
                            : skill.rarity === 'RARE'
                              ? 'bg-[#082F49] border-[#67E8F9]/65 text-[#A5F3FC]'
                              : 'bg-[#1E293B] border-white/25 text-[#E2E8F0]'
                      }`}
                    >
                      {skill.rarity}
                    </span>
                  )}
                  <span
                    className="shrink-0 rounded px-1 py-[0.5px] text-[7.5px] font-black tabular-nums leading-none"
                    style={{ backgroundColor: cat.badgeBg, color: cat.badgeText }}
                  >
                    Tier {lv}
                  </span>
                </div>
                <p className="mt-0.5 text-[9.5px] font-semibold text-white/82 truncate leading-tight">
                  {skill.shortDesc}
                </p>
              </div>

              {/* Right: Stacked Compact Equip / Swap + Upgrade 30 Actions */}
              <div className="shrink-0 w-[90px] flex flex-col gap-1">
                <button
                  type="button"
                  data-testid={`skill-equip-btn-${skill.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isEquipped) {
                      setSelectedSkillId(skill.id);
                      setSwapPickerForId(null);
                    } else {
                      handleEquipOrSwap(skill.id);
                    }
                  }}
                  className="h-[25px] w-full px-1.5 rounded-lg text-[8px] font-black tracking-wider uppercase cursor-pointer active:scale-95 whitespace-nowrap flex items-center justify-center gap-1"
                  style={
                    isEquipped
                      ? {
                          background: 'linear-gradient(135deg, rgba(6,182,212,0.34), rgba(16,185,129,0.22))',
                          border: '1px solid #67E8F9',
                          color: '#ECFEFF',
                        }
                      : slotsFull
                        ? {
                            background: '#221145',
                            border: '1px solid rgba(192,132,252,0.55)',
                            color: '#E9D5FF',
                          }
                        : {
                            background: 'linear-gradient(135deg, #6D28D9, #4C1D95)',
                            border: '1px solid #DDD6FE',
                            color: '#FFFFFF',
                          }
                  }
                >
                  {isEquipped && <CheckRuneIcon className="w-2.5 h-2.5 text-[#67E8F9]" />}
                  <span>{isEquipped ? 'EQUIPPED' : slotsFull ? 'SWAP MAIN' : 'EQUIP'}</span>
                </button>

                <button
                  type="button"
                  data-testid={`skill-upgrade-btn-${skill.id}`}
                  disabled={isMax || player.cores < upgradeCost}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleUpgrade(skill.id);
                  }}
                  className="h-[25px] w-full px-1.5 rounded-lg bg-[#1A0E33] border border-[#F59E0B]/55 text-[8px] font-black text-[#FDE68A] uppercase cursor-pointer disabled:opacity-40 active:scale-95 whitespace-nowrap flex items-center justify-center gap-1 tabular-nums"
                >
                  {isMax ? (
                    <span>MAX</span>
                  ) : (
                    <>
                      <span>UPGRADE</span>
                      <CoreCoinIcon className="w-3 h-3 shrink-0" />
                      <span>{upgradeCost}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* HORIZONTAL DETAIL / EQUIP OVERLAY BANNER (NO Card Box, NO backdrop-filter) */}
      {selectedDef && (
        <div
          role="region"
          aria-label={`${selectedDef.name} Details`}
          data-testid="skill-detail-overlay"
          className="rpg-liquid-glass shrink-0 mx-3 mb-2.5 rounded-2xl p-3 animate-window-enter flex flex-col gap-2"
          style={{
            borderTop: `1.5px solid ${CATEGORY_STYLE[selectedDef.category].rimHex}`,
          }}
        >
          <div className="flex items-center justify-between gap-2.5">
            {/* Left: Large Glowing 2D SVG Skill Medallion */}
            {selectedDyn ? (
              <SkillEffectIconSvg
                effectType={selectedDyn.effect_type}
                iconKey={selectedDyn.icon_key}
                originType={selectedDyn.type}
                level={selectedLevel}
                className="w-13 h-13 shrink-0"
              />
            ) : (
              <SkillMedallionSvg
                skillId={selectedDef.id}
                category={selectedDef.category}
                level={selectedLevel}
                className="w-13 h-13 shrink-0"
              />
            )}

            {/* Center: Skill Name + Lv.X + Current -> Next Bonus + Upgrade Cost */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs font-black text-white uppercase tracking-wide truncate">
                  {selectedDef.name} • TIER {selectedLevel}
                </h2>
                {selectedDef.rarity === 'LEGENDARY' && (
                  <span className="shrink-0 rounded px-1.5 py-[1px] bg-[#451A03] border border-[#FDE68A] text-[8px] font-black text-[#FEF3C7] uppercase">
                    LEGENDARY
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[10px] font-bold text-[#67E8F9] truncate">
                {selectedIsMax
                  ? `${selectedDef.effectValue(selectedLevel)} (MAX)`
                  : `${selectedDef.effectValue(selectedLevel)} -> ${selectedDef.effectValue(
                      selectedLevel + 1,
                    )}`}
              </p>
              <div className="mt-1 flex items-center gap-1 text-[10px] font-extrabold text-[#FDE68A]">
                <CoreCoinIcon className="w-3.5 h-3.5" />
                <span>{selectedIsMax ? 'Max Rank Achieved' : `Upgrade Cost: ${selectedUpgradeCost} Cores`}</span>
              </div>
            </div>

            {/* Close Overlay Button */}
            <button
              type="button"
              aria-label="Close Skill Detail"
              onClick={() => {
                if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                  navigator.vibrate(10);
                }
                setSelectedSkillId(null);
                setSwapPickerForId(null);
              }}
              className="self-start w-7 h-7 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <CloseRuneIcon className="w-5.5 h-5.5" />
            </button>
          </div>

          {/* Right / Bottom Horizontal Action Row */}
          {swapPickerForId === selectedDef.id ? (
            <div
              data-testid="swap-slot-picker"
              className="grid grid-cols-2 gap-2 pt-0.5"
            >
              {[0, 1].map((slotIdx) => {
                const occupyingId = equippedIds[slotIdx];
                const occupyingDef = occupyingId ? getSkillDef(occupyingId) : undefined;
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    data-testid={`swap-into-slot-${slotIdx}`}
                    onClick={() => handleEquipOrSwap(selectedDef.id, slotIdx)}
                    className="h-9 px-2.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#3B0764] border border-[#E9D5FF]/60 text-[9.5px] font-black text-white uppercase truncate cursor-pointer active:scale-95"
                  >
                    Replace S{slotIdx + 1}: {occupyingDef?.name ?? 'Slot'}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-end gap-2 pt-0.5">
              {selectedEquipped ? (
                <>
                  <span className="h-9 px-3 rounded-xl bg-[#082F49] border border-[#67E8F9]/60 flex items-center gap-1.5 text-[10px] font-black text-[#ECFEFF] uppercase">
                    <CheckRuneIcon className="w-3.5 h-3.5 text-[#67E8F9]" />
                    EQUIPPED (S{selectedSlotIdx + 1})
                  </span>
                  <button
                    type="button"
                    data-testid="overlay-unequip-btn"
                    onClick={() => handleUnequip(selectedDef.id)}
                    className="h-9 px-2.5 rounded-xl bg-[#270A18] border border-[#FB7185]/45 text-[9.5px] font-black text-[#FECDD3] uppercase cursor-pointer active:scale-95"
                  >
                    UNEQUIP
                  </button>
                </>
              ) : equippedIds.length >= MAX_MAIN_SKILL_SLOTS ? (
                <button
                  type="button"
                  data-testid="overlay-swap-btn"
                  onClick={() => setSwapPickerForId(selectedDef.id)}
                  className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#4C1D95] border border-[#E9D5FF]/70 text-[10px] font-black text-white uppercase cursor-pointer active:scale-95"
                >
                  SWAP MAIN SKILL
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="overlay-equip-btn"
                  onClick={() => handleEquipOrSwap(selectedDef.id)}
                  className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#6D28D9] border border-[#67E8F9] text-[10px] font-black text-white uppercase cursor-pointer active:scale-95"
                >
                  EQUIP MAIN
                </button>
              )}

              <button
                type="button"
                data-testid="overlay-upgrade-btn"
                disabled={selectedIsMax || player.cores < selectedUpgradeCost}
                onClick={() => handleUpgrade(selectedDef.id)}
                className="h-9 px-3 rounded-xl bg-gradient-to-b from-[#FEF3C7] via-[#F59E0B] to-[#B45309] border border-[#FEF3C7] text-[10px] font-black text-[#1A0D02] uppercase cursor-pointer disabled:opacity-40 active:scale-95 flex items-center gap-1 tabular-nums"
              >
                {selectedIsMax ? (
                  <span>MAX</span>
                ) : (
                  <>
                    <span>UPGRADE</span>
                    <CoreCoinIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{selectedUpgradeCost}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
