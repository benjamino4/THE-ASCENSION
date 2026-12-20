import React, { useEffect, useState } from 'react';
import {
  MAX_MAIN_SKILL_SLOTS,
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
} from '../icons';
import { LiquidGlassOverlay, useEdgeSwipeBack } from './LiquidGlassSurface';

const CATEGORY_STYLE: Record<
  SkillCategory,
  {
    label: string;
    rimHex: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  shadow: {
    label: 'SHADOW',
    rimHex: '#C084FC',
    badgeBg: '#2C1D3B',
    badgeText: '#E9D5FF',
  },
  oracle: {
    label: 'ORACLE',
    rimHex: '#6BCBEF',
    badgeBg: '#192A38',
    badgeText: '#CFEFFF',
  },
  combat: {
    label: 'COMBAT',
    rimHex: '#F26B7A',
    badgeBg: '#3A1822',
    badgeText: '#FFD3DA',
  },
  utility: {
    label: 'UTILITY',
    rimHex: '#F5B94A',
    badgeBg: '#352514',
    badgeText: '#FFD479',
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
  const [tappedIconId, setTappedIconId] = useState<{ id: string; tick: number } | null>(null);
  const [pendingAction, setPendingAction] = useState(false);

  const swipeHandlers = useEdgeSwipeBack(() => {
    if (selectedSkillId) {
      setSelectedSkillId(null);
      setSwapPickerForId(null);
    } else {
      onClose();
    }
  });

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

  const dynamicSkills = getAllDynamicSkillsForPlayer(player);
  const validSkillIds = new Set(dynamicSkills.map((s) => s.skill_id));
  // Safely ignore any orphaned/removed default skill IDs
  const equippedIds = (player.equippedSkillIds ?? [])
    .filter((id) => validSkillIds.has(id))
    .slice(0, MAX_MAIN_SKILL_SLOTS);
  const skillLevels = player.skillLevels ?? {};
  const ownedSkillSet = new Set((player.ownedSkillIds ?? []).filter((id) => validSkillIds.has(id)));
  const rankChoices = getRankSkillChoicesForTier(dynamicSkills, player.rank);
  const showRankPicker =
    rankChoices.length >= 2 && !player.rankSkillChoices?.[player.rank];
  const nowMs = Date.now();

  const getSkillLevel = (id: string) => skillLevels[id] ?? 1;
  const getDynamicSkillDef = (id: string): DynamicSkillDef | undefined =>
    dynamicSkills.find((s) => s.skill_id === id);
  const getSkillDef = (id: string): PassiveSkillDef | undefined => {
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

  const triggerIconTap = (id: string) => {
    setTappedIconId({ id, tick: Date.now() });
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
    triggerIconTap(skillId);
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
    triggerIconTap(skillId);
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
      {...swipeHandlers}
      className="rpg-contain absolute inset-0 bottom-[58px] z-40 flex flex-col overflow-hidden animate-window-enter select-none"
      style={{
        background:
          'radial-gradient(ellipse 90% 42% at 20% 10%, rgba(245, 185, 74, 0.16), transparent 66%), radial-gradient(ellipse 90% 46% at 84% 86%, rgba(242, 107, 122, 0.16), transparent 70%), linear-gradient(180deg, #141117 0%, #1C1422 100%)',
      }}
    >
      {/* Top Warm Collectible Header */}
      <header className="shrink-0 mx-3 mt-2.5 df-capsule relative overflow-hidden rounded-[22px] px-3.5 py-1.5 flex items-center justify-between gap-2">
        <LiquidGlassOverlay tone="gold" compact roundedClass="rounded-[22px]" />
        <div className="relative z-10 flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rotate-45 bg-[#FFD479] border border-[#FFF6E9]"
          />
          <h1 className="rpg-engraved-title text-[15px] font-black tracking-[0.14em] text-[#FFF6E9] uppercase">
            PASSIVE SKILLS
          </h1>
        </div>

        <div className="relative z-10 flex items-center gap-2">
          <div className="df-mini-well h-8 px-2.5 rounded-full flex items-center gap-1.5">
            <CoreCoinIcon className="w-4 h-4 shrink-0" />
            <span data-testid="skills-cores-balance" className="text-xs font-black text-[#FFF6E9] tabular-nums">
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
            className="apple-btn-press df-mini-well w-11 h-11 min-w-[44px] min-h-[44px] -my-1 -mr-1.5 rounded-full flex items-center justify-center cursor-pointer"
          >
            <CloseRuneIcon className="w-5.5 h-5.5" />
          </button>
        </div>
      </header>

      {/* 2 Sculpted Main Skill Slot Sockets */}
      <section
        aria-label="Main Skill Loadout"
        className="rpg-liquid-glass relative overflow-hidden shrink-0 mx-3 mt-2.5 rounded-2xl p-2.5 flex flex-col gap-2"
      >
        <LiquidGlassOverlay tone="warm" compact roundedClass="rounded-2xl" />
        <div className="relative z-10 grid grid-cols-2 gap-2.5">
          {[0, 1].map((slotIdx) => {
            const skillId = equippedIds[slotIdx];
            const def = skillId ? getSkillDef(skillId) : undefined;
            const dynSlot = def ? getDynamicSkillDef(def.id) : undefined;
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
                    triggerIconTap(def.id);
                    setSelectedSkillId(def.id);
                    setSwapPickerForId(null);
                  } else {
                    onNotice(
                      dynamicSkills.length > 0
                        ? 'Select a skill below to equip into this Main Slot.'
                        : 'No passive skills unlocked yet. Admin-created skills appear here.',
                    );
                  }
                }}
                className="rpg-liquid-glass apple-btn-press relative h-[78px] rounded-2xl flex items-center gap-2.5 px-2.5 cursor-pointer overflow-hidden text-left"
                style={{
                  borderTop: def ? `1.5px solid ${catStyle!.rimHex}` : undefined,
                }}
              >
                <LiquidGlassOverlay
                  tone={def ? 'emerald' : 'warm'}
                  compact
                  showCaustic={false}
                  roundedClass="rounded-2xl"
                />
                {isPulsing && (
                  <span
                    key={pulsedSlot?.tick}
                    aria-hidden="true"
                    className="animate-slot-flash pointer-events-none absolute inset-0 rounded-2xl border-2 border-[#FFF6E9] bg-[#FFD479]/25"
                  />
                )}

                {def && dynSlot ? (
                  <>
                    <div className="relative shrink-0 flex items-center justify-center">
                      <SkillEffectIconSvg
                        effectType={dynSlot.effect_type}
                        iconKey={dynSlot.icon_key}
                        originType={dynSlot.type}
                        level={lv}
                        className="w-11 h-11"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[8px] font-black tracking-[0.14em] text-[#FFD479] uppercase leading-none">
                        MAIN SLOT {slotIdx + 1}
                      </span>
                      <span className="mt-1 block text-[10.5px] font-black text-[#FFF6E9] truncate leading-tight">
                        {def.name}
                      </span>
                      <span className="mt-0.5 inline-block text-[8.5px] font-black text-[#3DDC97] tabular-nums leading-none">
                        Tier {lv}{def.rarity === 'LEGENDARY' ? ' · SPECIAL' : ''}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="w-full flex flex-col items-center justify-center gap-1">
                    <div className="w-8 h-8 rounded-full bg-[#17111D] border border-[#FFF6E9]/22 flex items-center justify-center text-base font-black text-[#B8A9C9]">
                      +
                    </div>
                    <span className="text-[8.5px] font-extrabold tracking-wider text-[#B8A9C9] uppercase">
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
          className="text-center text-[10px] font-black tracking-[0.18em] text-[#FFD479] uppercase"
        >
          {equippedIds.length}/{MAX_MAIN_SKILL_SLOTS} MAIN SKILL SLOTS ACTIVE
        </p>
      </section>

      {/* Scrollable Admin-Created Skills List */}
      <div
        data-scrollable="true"
        data-testid="skills-track-list"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3 py-2.5 flex flex-col gap-2"
      >
        {showRankPicker && (
          <div
            data-testid="rank-skill-picker"
            className="rpg-liquid-glass relative overflow-hidden shrink-0 rounded-[22px] p-2.5 border border-[#F5B94A]/65 flex flex-col gap-2"
          >
            <LiquidGlassOverlay tone="gold" compact roundedClass="rounded-[22px]" />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black tracking-[0.14em] text-[#FFD479] uppercase">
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
                  className="rounded-xl p-1.5 bg-[#231C2A] border border-[#FFF6E9]/25 flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                >
                  <SkillEffectIconSvg
                    effectType={sk.effect_type}
                    iconKey={sk.icon_key}
                    originType={sk.type}
                    className="w-10 h-10"
                  />
                  <span className="text-[8.5px] font-black text-[#FFF6E9] leading-tight text-center line-clamp-1">
                    {sk.name}
                  </span>
                  <span className="text-[7px] font-bold text-[#6BCBEF] leading-tight text-center line-clamp-2">
                    {getSkillEffectSummary(sk)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {dynamicSkills.length === 0 ? (
          <div
            data-testid="skills-empty-state"
            className="df-sculpted-tablet rounded-[22px] px-5 py-8 flex flex-col items-center text-center gap-2.5 mt-2"
          >
            <div className="w-14 h-14 rounded-full bg-[#1C1422] border border-[#F5B94A]/40 flex items-center justify-center">
              <SkillEffectIconSvg effectType="BOOSTER" iconKey="boost-chevron" className="w-10 h-10 opacity-55" />
            </div>
            <h2 className="rpg-engraved-title text-[13px] font-black tracking-[0.12em] text-[#FFD479] uppercase">
              No Passive Skills Forged Yet
            </h2>
            <p className="text-[10.5px] font-semibold text-[#B8A9C9] leading-relaxed max-w-[260px]">
              Default presets have been removed. Only skills crafted by the Admin through the Skill, Quest, and Scenario builder appear here to equip.
            </p>
          </div>
        ) : (
          dynamicSkills.map((sk) => {
            const lv = getSkillLevel(sk.skill_id);
            const slotIdx = equippedIds.indexOf(sk.skill_id);
            const isEquipped = slotIdx >= 0;
            const isOwned =
              ownedSkillSet.has(sk.skill_id) ||
              isEquipped ||
              (sk.type === 'NORMAL' && sk.unlock_source?.rank === player.rank) ||
              ownedSkillSet.size === 0;
            const cat = CATEGORY_STYLE[sk.category];
            const cd = formatSkillCooldownRemaining(player.skillCooldowns?.[sk.skill_id], nowMs);
            const slotsFull = equippedIds.length >= MAX_MAIN_SKILL_SLOTS;
            const isTapped = tappedIconId?.id === sk.skill_id;
            const effectBadge =
              sk.effect_type === 'HEALING'
                ? { label: 'HEALING', bg: '#153328', text: '#B7F7DC', rim: '#3DDC97' }
                : sk.effect_type === 'BOOSTER'
                  ? { label: 'BOOSTER', bg: '#352514', text: '#FFD479', rim: '#F5B94A' }
                  : sk.effect_type === 'STANCE_SWAP'
                    ? { label: 'SWAP', bg: '#2C1D3B', text: '#E9D5FF', rim: '#C084FC' }
                    : { label: 'NERF', bg: '#3A1822', text: '#FFD3DA', rim: '#F26B7A' };

            return (
              <div
                key={sk.skill_id}
                data-testid={`skill-track-${sk.skill_id}`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  triggerIconTap(sk.skill_id);
                  setSelectedSkillId(sk.skill_id);
                  setSwapPickerForId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerIconTap(sk.skill_id);
                    setSelectedSkillId(sk.skill_id);
                    setSwapPickerForId(null);
                  }
                }}
                className="rpg-liquid-glass apple-btn-press relative overflow-hidden shrink-0 min-h-[70px] rounded-[20px] px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer"
                style={{
                  borderTop: `1.5px solid ${isEquipped ? effectBadge.rim : 'rgba(255,246,233,0.34)'}`,
                  borderLeft: `1px solid ${isEquipped ? effectBadge.rim : 'rgba(255,246,233,0.22)'}`,
                  opacity: isOwned ? 1 : 0.72,
                }}
              >
                <LiquidGlassOverlay
                  tone={
                    sk.effect_type === 'HEALING'
                      ? 'emerald'
                      : sk.effect_type === 'BOOSTER'
                        ? 'gold'
                        : sk.effect_type === 'STANCE_SWAP'
                          ? 'cyan'
                          : 'crimson'
                  }
                  compact
                  showCaustic={isEquipped}
                  roundedClass="rounded-[20px]"
                />
                <div className="relative shrink-0">
                  {isTapped && (
                    <span
                      key={tappedIconId.tick}
                      aria-hidden="true"
                      className="animate-slot-flash pointer-events-none absolute -inset-1 rounded-full border border-[#FFF6E9]"
                    />
                  )}
                  <SkillEffectIconSvg
                    effectType={sk.effect_type}
                    iconKey={sk.icon_key}
                    originType={sk.type}
                    level={lv}
                    className={`w-11 h-11 transition-transform ${isTapped ? 'scale-105' : ''}`}
                  />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-[12px] font-black text-[#FFF6E9] truncate leading-tight">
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
                      <span className="shrink-0 rounded px-1 py-[0.5px] bg-[#231C2A] border border-[#F5B94A]/55 text-[7px] font-black text-[#FFD479] tabular-nums leading-none">
                        {cd.onCooldown ? `CD ${cd.label}` : `CD ${formatSkillCooldownDuration(sk.cooldown_seconds)}`}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[9.5px] font-semibold text-[#B8A9C9] truncate leading-tight">
                    {getSkillEffectSummary(sk)}
                  </p>
                </div>
                <div className="shrink-0 w-[94px] flex flex-col gap-1">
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
                        void handleEquipOrSwap(sk.skill_id);
                      }
                    }}
                    className="h-[26px] w-full px-1.5 rounded-xl text-[7.8px] font-black tracking-wider uppercase cursor-pointer disabled:opacity-45 active:scale-95 whitespace-nowrap flex items-center justify-center gap-1"
                    style={
                      isEquipped
                        ? {
                            background: 'linear-gradient(135deg, rgba(61,220,151,0.28), rgba(245,185,74,0.2))',
                            border: `1px solid ${effectBadge.rim}`,
                            color: '#FFF6E9',
                          }
                        : slotsFull
                          ? {
                              background: '#2C1F38',
                              border: '1px solid rgba(255,212,121,0.55)',
                              color: '#FFD479',
                            }
                          : {
                              background: 'linear-gradient(135deg, #FFD479, #F5B94A)',
                              border: '1px solid #FFF6E9',
                              color: '#231407',
                            }
                    }
                  >
                    {isEquipped && <CheckRuneIcon className="w-2.5 h-2.5 text-[#3DDC97]" />}
                    <span>{!isOwned && !isEquipped ? 'LOCKED' : isEquipped ? 'EQUIPPED' : slotsFull ? 'SWAP MAIN' : 'EQUIP'}</span>
                  </button>
                  <span className="text-center text-[7px] font-bold text-[#B8A9C9]/80 uppercase leading-none">
                    {sk.frequency === 'ONCE_PER_DUEL' ? '1× / DUEL' : '1× / PHASE'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Horizontal Detail / Equip Overlay */}
      {selectedDef && selectedDyn && (
        <div
          role="region"
          aria-label={`${selectedDef.name} Details`}
          data-testid="skill-detail-overlay"
          className="rpg-liquid-glass relative overflow-hidden shrink-0 mx-3 mb-2.5 rounded-[22px] p-3 animate-window-enter flex flex-col gap-2"
          style={{
            borderTop: `1.5px solid ${CATEGORY_STYLE[selectedDef.category].rimHex}`,
          }}
        >
          <LiquidGlassOverlay tone="gold" compact roundedClass="rounded-[22px]" />
          <div className="relative z-10 flex items-center justify-between gap-2.5">
            <SkillEffectIconSvg
              effectType={selectedDyn.effect_type}
              iconKey={selectedDyn.icon_key}
              originType={selectedDyn.type}
              level={selectedLevel}
              className="w-13 h-13 shrink-0"
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs font-black text-[#FFF6E9] uppercase tracking-wide truncate">
                  {selectedDef.name} • TIER {selectedLevel}
                </h2>
                {selectedDef.rarity === 'LEGENDARY' && (
                  <span className="shrink-0 rounded-full px-1.5 py-[1px] bg-[#352514] border border-[#F5B94A] text-[8px] font-black text-[#FFD479] uppercase">
                    SPECIAL
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[10px] font-bold text-[#6BCBEF] truncate">
                {selectedIsMax
                  ? `${selectedDef.effectValue(selectedLevel)} (MAX)`
                  : `${selectedDef.effectValue(selectedLevel)} -> ${selectedDef.effectValue(selectedLevel + 1)}`}
              </p>
              <div className="mt-1 flex items-center gap-1 text-[10px] font-extrabold text-[#FFD479]">
                <CoreCoinIcon className="w-3.5 h-3.5" />
                <span>{selectedIsMax ? 'Max Rank Achieved' : `Upgrade Cost: ${selectedUpgradeCost} Cores`}</span>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close Skill Detail"
              onClick={() => {
                setSelectedSkillId(null);
                setSwapPickerForId(null);
              }}
              className="apple-btn-press df-mini-well self-start w-10 h-10 min-w-[40px] min-h-[40px] -mt-1 -mr-1 rounded-full flex items-center justify-center cursor-pointer"
            >
              <CloseRuneIcon className="w-5 h-5" />
            </button>
          </div>

          {swapPickerForId === selectedDef.id ? (
            <div data-testid="swap-slot-picker" className="relative z-10 grid grid-cols-2 gap-2 pt-0.5">
              {[0, 1].map((slotIdx) => {
                const occupyingId = equippedIds[slotIdx];
                const occupyingDef = occupyingId ? getSkillDef(occupyingId) : undefined;
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    data-testid={`swap-into-slot-${slotIdx}`}
                    onClick={() => void handleEquipOrSwap(selectedDef.id, slotIdx)}
                    className="apple-btn-press h-10 px-2.5 rounded-xl bg-gradient-to-r from-[#30223A] to-[#231C2A] border border-[#FFD479]/65 text-[9.5px] font-black text-[#FFF6E9] uppercase truncate cursor-pointer"
                  >
                    Replace S{slotIdx + 1}: {occupyingDef?.name ?? 'Slot'}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="relative z-10 flex items-center justify-end gap-2 pt-0.5">
              {selectedEquipped ? (
                <>
                  <span className="h-10 px-3 rounded-xl bg-[#153328] border border-[#3DDC97]/70 flex items-center gap-1.5 text-[10px] font-black text-[#B7F7DC] uppercase">
                    <CheckRuneIcon className="w-3.5 h-3.5 text-[#3DDC97]" />
                    EQUIPPED (S{selectedSlotIdx + 1})
                  </span>
                  <button
                    type="button"
                    data-testid="overlay-unequip-btn"
                    onClick={() => void handleUnequip(selectedDef.id)}
                    className="apple-btn-press h-10 px-2.5 rounded-xl bg-[#3A1822] border border-[#F26B7A]/60 text-[9.5px] font-black text-[#FFD3DA] uppercase cursor-pointer"
                  >
                    UNEQUIP
                  </button>
                </>
              ) : equippedIds.length >= MAX_MAIN_SKILL_SLOTS ? (
                <button
                  type="button"
                  data-testid="overlay-swap-btn"
                  onClick={() => setSwapPickerForId(selectedDef.id)}
                  className="apple-btn-press h-10 px-3 rounded-xl bg-gradient-to-r from-[#30223A] to-[#231C2A] border border-[#FFD479]/70 text-[10px] font-black text-[#FFF6E9] uppercase cursor-pointer"
                >
                  SWAP MAIN SKILL
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="overlay-equip-btn"
                  onClick={() => void handleEquipOrSwap(selectedDef.id)}
                  className="apple-cta-sheen apple-btn-press h-10 px-3 rounded-xl bg-gradient-to-r from-[#3DDC97] to-[#2ABF84] border border-[#FFF6E9] text-[10px] font-black text-[#11241B] uppercase cursor-pointer"
                >
                  EQUIP MAIN
                </button>
              )}

              <button
                type="button"
                data-testid="overlay-upgrade-btn"
                disabled={selectedIsMax || player.cores < selectedUpgradeCost}
                onClick={() => void handleUpgrade(selectedDef.id)}
                className="apple-cta-sheen apple-btn-press h-10 px-3 rounded-xl bg-gradient-to-b from-[#FFD479] via-[#F5B94A] to-[#D98E26] border border-[#FFF6E9] text-[10px] font-black text-[#231407] uppercase cursor-pointer disabled:opacity-40 flex items-center gap-1 tabular-nums"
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
