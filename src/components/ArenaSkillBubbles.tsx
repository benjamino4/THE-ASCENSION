import React, { useMemo, useState } from 'react';
import {
  formatSkillCooldownRemaining,
  type DynamicSkillDef,
  type SkillBoostStat,
} from '../gameState';
import {
  ROLE_SLOTS,
  type ArenaCard,
  type ColiseumDuelState,
  type DuelSkillActivationRecord,
  type RoleSlot,
} from '../arenaEngine';
import { SkillEffectIconSvg } from '../icons';

interface ArenaSkillBubblesProps {
  skills: DynamicSkillDef[];
  skillLevels: Record<string, number>;
  skillCooldowns: Record<string, number>;
  duel: ColiseumDuelState;
  canActivate: boolean;
  nowMs: number;
  activatingSkillId: string | null;
  onActivateSkill: (payload: {
    skill: DynamicSkillDef;
    friendlyCardIds?: string[];
    playerSlotRole?: RoleSlot;
    enemySlotRole?: RoleSlot;
    enemyCardId?: string;
    nerfStat?: SkillBoostStat;
  }) => void;
  onNotice: (msg: string) => void;
}

const EFFECT_RIM: Record<DynamicSkillDef['effect_type'], string> = {
  HEALING: '#34D399',
  BOOSTER: '#FBBF24',
  STANCE_SWAP: '#E879F9',
  STANCE_NERF: '#F87171',
};

export const ArenaSkillBubbles: React.FC<ArenaSkillBubblesProps> = ({
  skills,
  skillLevels,
  skillCooldowns,
  duel,
  canActivate,
  nowMs,
  activatingSkillId,
  onActivateSkill,
  onNotice,
}) => {
  const [pickerSkill, setPickerSkill] = useState<DynamicSkillDef | null>(null);
  const [selectedFriendlyIds, setSelectedFriendlyIds] = useState<string[]>([]);
  const [swapPlayerRole, setSwapPlayerRole] = useState<RoleSlot>('WARRIOR');
  const [swapEnemyRole, setSwapEnemyRole] = useState<RoleSlot>('WARRIOR');
  const [nerfEnemyId, setNerfEnemyId] = useState<string | null>(null);
  const [nerfStat, setNerfStat] = useState<SkillBoostStat>('DEF');
  const [poppedSlot, setPoppedSlot] = useState<{ id: string; tick: number } | null>(null);

  const visibleSkills = skills.slice(0, 2);

  const friendlyCandidates = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ card: ArenaCard; loc: string }> = [];
    for (const r of ROLE_SLOTS) {
      const c = duel.playerSlots[r];
      if (c && !seen.has(c.id)) {
        seen.add(c.id);
        list.push({ card: c, loc: r });
      }
    }
    for (const c of duel.playerHand) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        list.push({ card: c, loc: 'HAND' });
      }
    }
    return list;
  }, [duel.playerSlots, duel.playerHand]);

  const enemyBoardCards = useMemo(
    () =>
      ROLE_SLOTS.map((r) => ({ role: r, card: duel.opponentSlots[r] })).filter(
        (x): x is { role: RoleSlot; card: ArenaCard } => x.card !== null,
      ),
    [duel.opponentSlots],
  );

  if (visibleSkills.length === 0) return null;

  const openPickerFor = (skill: DynamicSkillDef) => {
    const cd = formatSkillCooldownRemaining(skillCooldowns[skill.skill_id], nowMs);
    if (cd.onCooldown) {
      const mins = Math.max(1, Math.ceil(cd.remainingSec / 60));
      onNotice(`On cooldown — ready in ${mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`}`);
      return;
    }
    if (!canActivate) {
      onNotice('Wait for your planning phase to activate skills.');
      return;
    }
    const usedDuel = duel.usedSkillIdsDuel ?? [];
    const usedPhase = duel.usedSkillIdsPhase ?? [];
    if (skill.frequency === 'ONCE_PER_DUEL' && usedDuel.includes(skill.skill_id)) {
      onNotice(`${skill.name} already used this duel.`);
      return;
    }
    if (skill.frequency === 'ONCE_PER_PHASE' && usedPhase.includes(skill.skill_id)) {
      onNotice(`${skill.name} already used this phase.`);
      return;
    }

    setPoppedSlot({ id: skill.skill_id, tick: Date.now() });
    setSelectedFriendlyIds(friendlyCandidates.slice(0, skill.target_count).map((x) => x.card.id));
    const firstPlayerSlot = ROLE_SLOTS.find((r) => duel.playerSlots[r] !== null) ?? 'WARRIOR';
    const firstEnemySlot = ROLE_SLOTS.find((r) => duel.opponentSlots[r] !== null) ?? 'WARRIOR';
    setSwapPlayerRole(firstPlayerSlot);
    setSwapEnemyRole(firstEnemySlot);
    setNerfEnemyId(enemyBoardCards[0]?.card.id ?? null);
    setNerfStat(skill.stat_type ?? 'DEF');
    setPickerSkill(skill);
  };

  const confirmPicker = () => {
    if (!pickerSkill) return;
    if (pickerSkill.effect_type === 'HEALING' || pickerSkill.effect_type === 'BOOSTER') {
      onActivateSkill({
        skill: pickerSkill,
        friendlyCardIds: selectedFriendlyIds,
      });
    } else if (pickerSkill.effect_type === 'STANCE_SWAP') {
      onActivateSkill({
        skill: pickerSkill,
        playerSlotRole: swapPlayerRole,
        enemySlotRole: swapEnemyRole,
      });
    } else {
      onActivateSkill({
        skill: pickerSkill,
        enemyCardId: nerfEnemyId ?? undefined,
        nerfStat,
      });
    }
    setPickerSkill(null);
  };

  return (
    <>
      {/* Two equipped skill bubbles docked cleanly at far bottom-left & far bottom-right edges */}
      <div
        data-testid="duel-skill-bubbles"
        className="pointer-events-none absolute inset-x-0 z-30 flex items-end justify-between px-2"
        style={{ bottom: 18 }}
      >
        {visibleSkills.map((skill, idx) => {
          const cd = formatSkillCooldownRemaining(skillCooldowns[skill.skill_id], nowMs);
          const usedDuel = duel.usedSkillIdsDuel ?? [];
          const usedPhase = duel.usedSkillIdsPhase ?? [];
          const exhausted =
            (skill.frequency === 'ONCE_PER_DUEL' && usedDuel.includes(skill.skill_id)) ||
            (skill.frequency === 'ONCE_PER_PHASE' && usedPhase.includes(skill.skill_id));
          const dimmed = cd.onCooldown || exhausted || !canActivate;
          const rim = EFFECT_RIM[skill.effect_type];
          const lv = skillLevels[skill.skill_id] ?? 1;
          const isPopping = poppedSlot?.id === skill.skill_id;
          const totalCd = Math.max(1, skill.cooldown_seconds || 1);
          const cdRatio = cd.onCooldown ? Math.min(1, cd.remainingSec / totalCd) : 0;
          const ringCirc = 2 * Math.PI * 19;

          return (
            <div key={skill.skill_id} className="pointer-events-auto relative flex flex-col items-center gap-1">
              <button
                type="button"
                data-testid={`skill-bubble-${skill.skill_id}`}
                aria-label={`${skill.name} (${skill.effect_type})${cd.onCooldown ? ` cooldown ${cd.label}` : ''}`}
                disabled={activatingSkillId === skill.skill_id}
                onClick={() => openPickerFor(skill)}
                className="btn-orb-tap relative w-[44px] h-[44px] rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  background: `radial-gradient(circle at 30% 24%, rgba(255,255,255,0.28), #140B29 58%, #06030D 100%)`,
                  boxShadow: dimmed
                    ? 'inset 0 2px 4px rgba(0,0,0,0.92), 0 3px 0 rgba(2,1,8,0.9)'
                    : `inset 0 2px 3px rgba(255,255,255,0.34), inset 0 -3px 6px rgba(0,0,0,0.72), 0 0 0 2px ${rim}, 0 4px 0 rgba(2,1,8,0.92)`,
                  opacity: dimmed ? 0.6 : 1,
                }}
              >
                {isPopping && (
                  <span
                    key={poppedSlot?.tick}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full border-2 animate-skill-shockwave"
                    style={{ borderColor: rim }}
                  />
                )}

                <SkillEffectIconSvg
                  effectType={skill.effect_type}
                  iconKey={skill.icon_key}
                  originType={skill.type}
                  level={lv}
                  className="w-7 h-7"
                />

                {/* Thick tapered gradient cooldown ring overlay */}
                {cd.onCooldown && (
                  <svg
                    viewBox="0 0 44 44"
                    className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle cx="22" cy="22" r="19" stroke="rgba(2,6,23,0.78)" strokeWidth="4.5" fill="none" />
                    <circle
                      cx="22"
                      cy="22"
                      r="19"
                      stroke="#FDE68A"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringCirc * (1 - cdRatio)}
                    />
                  </svg>
                )}

                {/* Slot badge */}
                <span
                  className="pointer-events-none absolute -top-1 -right-1 rounded-full bg-[#090516] px-1 py-[1px] text-[6.5px] font-black text-[#FDE68A] leading-none"
                  style={{ boxShadow: '0 0 0 1px rgba(255,255,255,0.45)' }}
                >
                  S{idx + 1}
                </span>
              </button>

              {/* Tiny label strictly BELOW bubble */}
              {cd.onCooldown ? (
                <span
                  data-testid={`skill-cd-${skill.skill_id}`}
                  className="rounded-md bg-[#090516]/95 px-1.5 py-[1.5px] text-[7.5px] font-black text-[#FDE68A] tabular-nums leading-none whitespace-nowrap"
                  style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18), 0 1.5px 0 rgba(0,0,0,0.85)' }}
                >
                  {cd.label}
                </span>
              ) : exhausted ? (
                <span className="rounded-md bg-[#090516]/95 px-1.5 py-[1.5px] text-[7px] font-black text-[#94A3B8] uppercase leading-none">
                  USED
                </span>
              ) : (
                <span
                  className="rounded-md bg-[#090516]/95 px-1.5 py-[1.5px] text-[7px] font-black uppercase leading-none whitespace-nowrap"
                  style={{ color: rim, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18), 0 1.5px 0 rgba(0,0,0,0.85)' }}
                >
                  {skill.effect_type === 'HEALING'
                    ? 'HEAL'
                    : skill.effect_type === 'BOOSTER'
                      ? 'BUFF'
                      : skill.effect_type === 'STANCE_SWAP'
                        ? 'SWAP'
                        : 'NERF'}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Compact inline target picker */}
      {pickerSkill && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Activate ${pickerSkill.name}`}
          data-testid="skill-target-picker"
          className="absolute inset-x-3 z-[65] rounded-2xl bg-[#0D0620] p-2.5 flex flex-col gap-2 animate-window-enter"
          style={{
            bottom: 244,
            border: `1.5px solid ${EFFECT_RIM[pickerSkill.effect_type]}`,
            boxShadow: '0 8px 0 rgba(2,1,8,0.92), inset 0 1px 0 rgba(255,255,255,0.2)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <SkillEffectIconSvg
                effectType={pickerSkill.effect_type}
                iconKey={pickerSkill.icon_key}
                originType={pickerSkill.type}
                className="w-7 h-7 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-black text-white truncate">{pickerSkill.name}</p>
                <p className="text-[8.5px] font-bold text-[#CBD5E1] truncate">{pickerSkill.shortDesc}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPickerSkill(null)}
              className="h-6 px-2 rounded-full bg-white/10 text-[9px] font-black text-white uppercase cursor-pointer"
            >
              ✕
            </button>
          </div>

          {(pickerSkill.effect_type === 'HEALING' || pickerSkill.effect_type === 'BOOSTER') && (
            <div className="flex flex-wrap gap-1.5">
              {friendlyCandidates.map(({ card, loc }) => {
                const picked = selectedFriendlyIds.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setSelectedFriendlyIds((prev) => {
                        if (prev.includes(card.id)) return prev.filter((id) => id !== card.id);
                        if (prev.length >= pickerSkill.target_count) {
                          return [...prev.slice(1), card.id];
                        }
                        return [...prev, card.id];
                      });
                    }}
                    className="rounded-lg px-2 py-1 text-[8.5px] font-black cursor-pointer"
                    style={{
                      background: picked ? '#1E103A' : '#090315',
                      border: `1.5px solid ${picked ? EFFECT_RIM[pickerSkill.effect_type] : 'rgba(255,255,255,0.2)'}`,
                      color: picked ? '#FFFFFF' : '#94A3B8',
                    }}
                  >
                    {card.name.split(' ')[0]} · {loc} ({card.currentHp}/{card.maxHp})
                  </button>
                );
              })}
            </div>
          )}

          {pickerSkill.effect_type === 'STANCE_SWAP' && (
            <div className="grid grid-cols-2 gap-1.5 text-[8.5px]">
              <div className="flex flex-col gap-1">
                <span className="font-black text-[#C4B5FD] uppercase">Your Slot</span>
                {ROLE_SLOTS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={!duel.playerSlots[r]}
                    onClick={() => setSwapPlayerRole(r)}
                    className="rounded-lg px-2 py-1 font-black text-left truncate cursor-pointer disabled:opacity-35"
                    style={{
                      background: swapPlayerRole === r ? '#4C1D95' : '#090315',
                      border: `1px solid ${swapPlayerRole === r ? '#E879F9' : 'rgba(255,255,255,0.18)'}`,
                      color: '#FFFFFF',
                    }}
                  >
                    {r.slice(0, 3)}: {duel.playerSlots[r]?.name ?? 'Empty'}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-black text-[#FDA4AF] uppercase">Enemy Slot</span>
                {ROLE_SLOTS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={!duel.opponentSlots[r]}
                    onClick={() => setSwapEnemyRole(r)}
                    className="rounded-lg px-2 py-1 font-black text-left truncate cursor-pointer disabled:opacity-35"
                    style={{
                      background: swapEnemyRole === r ? '#881337' : '#090315',
                      border: `1px solid ${swapEnemyRole === r ? '#FB7185' : 'rgba(255,255,255,0.18)'}`,
                      color: '#FFFFFF',
                    }}
                  >
                    {r.slice(0, 3)}: {duel.opponentSlots[r]?.name ?? 'Empty'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {pickerSkill.effect_type === 'STANCE_NERF' && (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap gap-1">
                {enemyBoardCards.map(({ role, card }) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setNerfEnemyId(card.id)}
                    className="rounded-lg px-2 py-1 text-[8.5px] font-black cursor-pointer"
                    style={{
                      background: nerfEnemyId === card.id ? '#7F1D1D' : '#090315',
                      border: `1px solid ${nerfEnemyId === card.id ? '#F87171' : 'rgba(255,255,255,0.2)'}`,
                      color: '#FFFFFF',
                    }}
                  >
                    {role.slice(0, 3)}: {card.name.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {(['ATK', 'DEF', 'HP'] as SkillBoostStat[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setNerfStat(st)}
                    className="flex-1 rounded-lg py-1 text-[8.5px] font-black uppercase cursor-pointer"
                    style={{
                      background: nerfStat === st ? '#991B1B' : '#090315',
                      border: `1px solid ${nerfStat === st ? '#FCA5A5' : 'rgba(255,255,255,0.18)'}`,
                      color: '#FFFFFF',
                    }}
                  >
                    -{pickerSkill.reduction_amount ?? 2} {st}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setPickerSkill(null)}
              className="h-8 rounded-xl bg-white/10 border border-white/20 text-[9.5px] font-black text-white uppercase cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="confirm-skill-activate-btn"
              onClick={confirmPicker}
              className="col-span-2 h-8 rounded-xl text-[9.5px] font-black tracking-wider text-white uppercase cursor-pointer active:scale-[0.98]"
              style={{
                background:
                  pickerSkill.effect_type === 'HEALING'
                    ? 'linear-gradient(135deg, #059669, #10B981)'
                    : pickerSkill.effect_type === 'BOOSTER'
                      ? 'linear-gradient(135deg, #B45309, #EF4444)'
                      : pickerSkill.effect_type === 'STANCE_SWAP'
                        ? 'linear-gradient(135deg, #7C3AED, #E11D48)'
                        : 'linear-gradient(135deg, #991B1B, #DC2626)',
                border: '1px solid rgba(255,255,255,0.55)',
              }}
            >
              Activate {pickerSkill.name}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* DRAMATIC PURE-2D SKILL ACTIVATION FX OVERLAY (<= 8 ANIM ELEMENTS)  */
/* ------------------------------------------------------------------ */

export const SkillActivationFxOverlay: React.FC<{
  activation: DuelSkillActivationRecord | null;
}> = ({ activation }) => {
  if (!activation) return null;

  const tonePalette = {
    emerald: { edge: 'rgba(16,185,129,0.34)', beam: '#34D399', beamB: '#FDE68A', bg: '#064E3B', border: '#6EE7B7' },
    amber: { edge: 'rgba(245,158,11,0.32)', beam: '#FBBF24', beamB: '#EF4444', bg: '#78350F', border: '#FDE047' },
    violet: { edge: 'rgba(168,85,247,0.34)', beam: '#E879F9', beamB: '#F43F5E', bg: '#4C1D95', border: '#F5D0FE' },
    crimson: { edge: 'rgba(220,38,38,0.34)', beam: '#EF4444', beamB: '#FCA5A5', bg: '#7F1D1D', border: '#FECACA' },
  }[activation.tone];

  return (
    <div
      key={activation.id}
      data-testid="skill-activation-fx"
      className="pointer-events-none absolute inset-0 z-[58] overflow-hidden"
      aria-hidden="true"
    >
      {/* Screen-edge vignette flash (pure radial gradient opacity, zero blur) */}
      <div
        className="absolute inset-0 animate-skill-vignette"
        style={{
          background: `radial-gradient(ellipse at center, transparent 52%, ${tonePalette.edge} 100%)`,
        }}
      />

      {/* Solid energy ribbon / twin swap arc traveling from skill bubble to targets */}
      <svg
        viewBox="0 0 390 844"
        fill="none"
        className="absolute inset-0 w-full h-full animate-skill-arc"
      >
        {activation.effectType === 'STANCE_SWAP' ? (
          <>
            <path d="M56 640 C 120 430, 260 390, 200 220" stroke={tonePalette.beam} strokeWidth="7" strokeLinecap="round" />
            <path d="M200 220 C 120 350, 280 480, 195 540" stroke={tonePalette.beamB} strokeWidth="5" strokeLinecap="round" strokeDasharray="16 10" />
          </>
        ) : (
          <>
            <path d="M48 640 Q 130 500 195 430" stroke={tonePalette.beam} strokeWidth="8" strokeLinecap="round" />
            <path d="M48 640 Q 150 470 250 380" stroke={tonePalette.beamB} strokeWidth="4" strokeLinecap="round" />
          </>
        )}
      </svg>

      {/* Floating cel-shaded impact plaque */}
      <div
        className="absolute left-1/2 animate-skill-plaque rounded-2xl px-4 py-1.5 flex items-center gap-2 whitespace-nowrap"
        style={{
          top: '44%',
          backgroundColor: tonePalette.bg,
          border: `2px solid ${tonePalette.border}`,
          boxShadow: '0 4px 0 rgba(0,0,0,0.9)',
        }}
      >
        <SkillEffectIconSvg
          effectType={activation.effectType}
          iconKey={activation.iconKey}
          className="w-6 h-6 shrink-0"
        />
        <span className="text-[14px] font-black tracking-[0.08em] text-white uppercase">
          {activation.plaque}
        </span>
      </div>
    </div>
  );
};
