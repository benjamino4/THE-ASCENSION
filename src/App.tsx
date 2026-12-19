import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  INITIAL_PLAYER_STATE,
  dismissRankTransition,
  getActiveDockTab,
  getNextRankThreshold,
  getRankTierInfo,
  getTelegramPhotoUrl,
  initTelegramMiniApp,
  installTelegramWebViewGuard,
  isPlayerAscensionEligible,
  sanitizeTelegramPhotoUrl,
  type ActiveWindow,
  type MailboxNotification,
  type PlayerState,
  type TelegramWebApp,
} from './gameState';
import {
  applyPerfModeAttributes,
  installTabVisibilityPause,
  loadStoredPerformanceMode,
} from './perfMode';
import {
  MISSING_API_BASE_ERROR,
  authenticateSession,
  fetchPlayerMailbox,
  fetchPlayerProfile,
  hasTelegramInitData,
  isAwsBackendConfigured,
  markMailboxRead,
  runServerAscensionAction,
} from './apiClient';
import {
  ArenaDuelEmblem,
  ArenaShieldSwordsIcon,
  BaseCitadelIcon,
  CloseRuneIcon,
  CoreCoinIcon,
  GearIcon,
  MailboxEnvelopeIcon,
  PlayerMascotPortraitSvg,
  ProfileMonarchMaskIcon,
  QuestsBurningScrollEmblem,
  RankCrestShield,
  SeasonRuneMedallionIcon,
  ShadowDeckEmblem,
  SkillsConstellationEmblem,
  StoreEmblemIcon,
  SummonPackEmblem,
  TrophySolidIcon,
} from './icons';
import { ActiveSystemWindowHost, RankUpEvolutionOverlay } from './components/SubViews';
import { DuelGateHero } from './components/BlackHoleHero';
import { MailboxOverlay } from './components/MailboxOverlay';
import {
  StackedToastHost,
  inferToastPayload,
  type NoticeInput,
  type StackedToastEntry,
} from './components/StackedToastHost';

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

const LOCAL_DECK_STORAGE_KEY = 'ascended_local_deck_v1';

function loadInitialPlayerState(): PlayerState {
  if (typeof window === 'undefined') return INITIAL_PLAYER_STATE;
  const storedPerfMode = loadStoredPerformanceMode();
  try {
    const raw = window.localStorage.getItem(LOCAL_DECK_STORAGE_KEY);
    if (!raw) return { ...INITIAL_PLAYER_STATE, performanceMode: storedPerfMode };
    const parsed = JSON.parse(raw) as { deck?: PlayerState['deck']; deckSlots?: PlayerState['deckSlots'] };
    if (!Array.isArray(parsed.deck) || parsed.deck.length === 0) {
      return { ...INITIAL_PLAYER_STATE, performanceMode: storedPerfMode };
    }
    const mergedDeck = parsed.deck;
    const validIds = new Set(mergedDeck.map((c) => c.id));
    const seen = new Set<string>();
    const safeSlots = Array.from({ length: 5 }, (_, i) => {
      const id = Array.isArray(parsed.deckSlots) ? (parsed.deckSlots[i] ?? null) : null;
      if (!id || !validIds.has(id) || seen.has(id)) return null;
      seen.add(id);
      return id;
    });
    return {
      ...INITIAL_PLAYER_STATE,
      performanceMode: storedPerfMode,
      deck: mergedDeck,
      deckSlots: safeSlots,
    };
  } catch {
    return { ...INITIAL_PLAYER_STATE, performanceMode: storedPerfMode };
  }
}

export default function App() {
  const [player, setPlayer] = useState<PlayerState>(loadInitialPlayerState);
  const [authBootReady, setAuthBootReady] = useState(false);
  const [activeWindow, setActiveWindow] = useState<ActiveWindow>(null);
  const [toasts, setToasts] = useState<StackedToastEntry[]>([]);
  const [seasonOpen, setSeasonOpen] = useState(false);
  const [coinTapKey, setCoinTapKey] = useState(0);
  const [fallingDash, setFallingDash] = useState(false);
  const [quickBounceKey, setQuickBounceKey] = useState(0);
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [mailboxItems, setMailboxItems] = useState<MailboxNotification[]>([]);
  const [mailboxUnreadCount, setMailboxUnreadCount] = useState(0);
  const [mailboxLoading, setMailboxLoading] = useState(false);

  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const fallTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef(0);
  const seenUnreadMailIdsRef = useRef<Set<string>>(new Set());
  const localMutationSeqRef = useRef(0);
  const apiConfigured = isAwsBackendConfigured();

  const updatePlayer = useCallback<React.Dispatch<React.SetStateAction<PlayerState>>>((updater) => {
    localMutationSeqRef.current += 1;
    setPlayer(updater);
  }, []);

  const dismissToast = useCallback((id: string) => {
    const existingTimer = toastTimersRef.current.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)),
    );
    const removeTimer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 200);
    toastTimersRef.current.set(`${id}-exit`, removeTimer);
  }, []);

  const flashNotice = useCallback(
    (input: NoticeInput) => {
      const payload = inferToastPayload(input);
      toastSeqRef.current += 1;
      const id = `toast-${Date.now()}-${toastSeqRef.current}`;
      const entry: StackedToastEntry = {
        id,
        title: payload.title,
        subtitle: payload.subtitle,
        kind: payload.kind ?? 'shield',
      };

      setToasts((prev) => [entry, ...prev].slice(0, 4));
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, 2800);
      toastTimersRef.current.set(id, timer);
    },
    [dismissToast],
  );

  const navigateToWindow = useCallback(
    (nextWin: ActiveWindow, opts?: { fallOff?: boolean }) => {
      const prevType = activeWindow?.type ?? 'base';
      const nextType = nextWin?.type ?? 'base';

      setSeasonOpen(false);
      if (fallTimerRef.current !== null) {
        window.clearTimeout(fallTimerRef.current);
        fallTimerRef.current = null;
      }
      setFallingDash(false);

      if (prevType === nextType) {
        setQuickBounceKey(0);
        setActiveWindow(nextWin);
        return;
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (opts?.fallOff && prevType === 'base' && nextWin !== null) {
        if (prefersReducedMotion) {
          setQuickBounceKey(Date.now());
          setActiveWindow(nextWin);
          return;
        }
        setFallingDash(true);
        fallTimerRef.current = window.setTimeout(() => {
          setFallingDash(false);
          setQuickBounceKey(Date.now());
          setActiveWindow(nextWin);
          fallTimerRef.current = null;
        }, 290);
        return;
      }

      // Main bottom dock & non-quick-action transitions stay clean and smooth (no tumbling)
      setQuickBounceKey(0);
      setActiveWindow(nextWin);
    },
    [activeWindow],
  );

  const handleCloseWindow = useCallback(() => {
    navigateToWindow(null);
  }, [navigateToWindow]);

  const syncMailboxOnly = useCallback(
    async (opts?: { notifyNew?: boolean }) => {
      try {
        const mailboxRes = await fetchPlayerMailbox();
        if (mailboxRes) {
          setMailboxItems(mailboxRes.notifications);
          setMailboxUnreadCount(mailboxRes.unreadCount);
          const unreadList = mailboxRes.notifications.filter((n) => !n.read);
          if (opts?.notifyNew) {
            const fresh = unreadList.filter((n) => !seenUnreadMailIdsRef.current.has(n.id));
            if (fresh.length > 0) {
              const latest = fresh[0];
              flashNotice({
                title: latest.title,
                subtitle: latest.message,
                kind: latest.category === 'STORE' ? 'gem' : 'coin',
              });
            }
          }
          unreadList.forEach((n) => seenUnreadMailIdsRef.current.add(n.id));
        }
      } catch {
        // Ignore transient sync errors in static preview
      }
    },
    [flashNotice],
  );

  const syncLiveProfileAndMailbox = useCallback(
    async (opts?: { notifyNew?: boolean; forceDeckRefresh?: boolean }) => {
      const startSeq = localMutationSeqRef.current;
      try {
        const [profileRes, mailboxRes] = await Promise.all([
          fetchPlayerProfile(),
          fetchPlayerMailbox(),
        ]);
        if (profileRes?.player && localMutationSeqRef.current === startSeq) {
          const srv = profileRes.player;
          if (opts?.forceDeckRefresh) {
            setPlayer(srv);
          } else {
            // Authoritatively keep rank, RP, W/L, currency, season & skills fresh without clobbering unsaved deck edits
            setPlayer((prev) => ({
              ...prev,
              rank: srv.rank,
              rp: srv.rp,
              peakRank: srv.peakRank,
              ladderRank: srv.ladderRank,
              wins: srv.wins,
              losses: srv.losses,
              streak: srv.streak,
              cores: srv.cores,
              watchers: srv.watchers,
              seasonNumber: srv.seasonNumber,
              seasonDay: srv.seasonDay,
              seasonTotalDays: srv.seasonTotalDays,
              seasonNewGodsAscended: srv.seasonNewGodsAscended,
              godTier: srv.godTier,
              eliteAuraUnlocked: srv.eliteAuraUnlocked,
              livingCardArt: srv.livingCardArt,
              livingCardArtExpiresAt: srv.livingCardArtExpiresAt,
              equippedSkillIds: srv.equippedSkillIds,
              ownedSkillIds: srv.ownedSkillIds,
              skillLevels: srv.skillLevels,
              skillCooldowns: srv.skillCooldowns,
              rankSkillChoices: srv.rankSkillChoices,
              dynamicSkills: srv.dynamicSkills,
              recentRivals: srv.recentRivals,
              lastRankTransition: srv.lastRankTransition,
            }));
          }
          if (typeof profileRes.mailboxUnreadCount === 'number' && !mailboxRes) {
            setMailboxUnreadCount(profileRes.mailboxUnreadCount);
          }
        }
        if (mailboxRes) {
          setMailboxItems(mailboxRes.notifications);
          setMailboxUnreadCount(mailboxRes.unreadCount);
          const unreadList = mailboxRes.notifications.filter((n) => !n.read);
          if (opts?.notifyNew) {
            const fresh = unreadList.filter((n) => !seenUnreadMailIdsRef.current.has(n.id));
            if (fresh.length > 0) {
              const latest = fresh[0];
              flashNotice({
                title: latest.title,
                subtitle: latest.message,
                kind: latest.category === 'STORE' ? 'gem' : 'coin',
              });
            }
          }
          unreadList.forEach((n) => seenUnreadMailIdsRef.current.add(n.id));
        }
      } catch {
        // Ignore transient sync errors in static preview
      }
    },
    [flashNotice],
  );

  const handleRefreshMailbox = useCallback(async () => {
    setMailboxLoading(true);
    try {
      // Refresh mailbox notifications only — never overwrite deckSlots or inventory
      await syncMailboxOnly({ notifyNew: false });
    } finally {
      setMailboxLoading(false);
    }
  }, [syncMailboxOnly]);

  const handleMarkMailboxRead = useCallback(async (ids?: string[]) => {
    const idSet = ids ? new Set(ids) : null;
    setMailboxItems((prev) =>
      prev.map((item) => (!idSet || idSet.has(item.id) ? { ...item, read: true } : item)),
    );
    setMailboxUnreadCount((prev) =>
      idSet ? Math.max(0, prev - idSet.size) : 0,
    );
    try {
      const res = await markMailboxRead(ids);
      if (res) {
        setMailboxItems(res.notifications);
        setMailboxUnreadCount(res.unreadCount);
      }
    } catch {
      // Optimistic state already updated
    }
  }, []);

  useEffect(() => {
    applyPerfModeAttributes(player.performanceMode ?? 'auto');
  }, [player.performanceMode]);

  useEffect(() => {
    return installTabVisibilityPause();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const removeWebViewGuard = installTelegramWebViewGuard();
    const tgName = initTelegramMiniApp(window.Telegram?.WebApp);
    if (tgName) setPlayer((prev) => ({ ...prev, username: tgName }));

    if (apiConfigured && !hasTelegramInitData()) {
      flashNotice({
        title: 'Browser Preview Mode',
        subtitle: 'Open in Telegram for live AWS battles & Stars',
        kind: 'shield',
      });
    }

    const bootSeq = localMutationSeqRef.current;
    void authenticateSession()
      .then((authRes) => {
        if (cancelled) return;
        if (authRes.fromServer && localMutationSeqRef.current === bootSeq) {
          setPlayer(authRes.player);
          setAuthBootReady(true);
          return syncMailboxOnly({ notifyNew: false });
        }
        if (localMutationSeqRef.current === bootSeq && hasTelegramInitData()) {
          return syncLiveProfileAndMailbox({ notifyNew: false, forceDeckRefresh: true }).finally(() => {
            if (!cancelled) setAuthBootReady(true);
          });
        }
        setAuthBootReady(true);
        return syncMailboxOnly({ notifyNew: false });
      })
      .catch(() => {
        // Keep persisted local state if server is unreachable
        if (!cancelled) setAuthBootReady(true);
      });

    // Background polling syncs rank/RP progression scalars & mailbox unread notifications without mutating deckSlots
    const syncIntervalId = window.setInterval(() => {
      if (!cancelled) {
        void syncLiveProfileAndMailbox({ notifyNew: true, forceDeckRefresh: false });
      }
    }, 12000);

    const handleFocusOrVis = () => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void syncLiveProfileAndMailbox({ notifyNew: true, forceDeckRefresh: false });
    };

    window.addEventListener('focus', handleFocusOrVis);
    document.addEventListener('visibilitychange', handleFocusOrVis);

    const preventTouchMove = (e: TouchEvent) => {
      if (!(e.target as HTMLElement | null)?.closest('[data-scrollable="true"]')) {
        e.preventDefault();
      }
    };
    document.body.addEventListener('touchmove', preventTouchMove, { passive: false });
    return () => {
      cancelled = true;
      window.clearInterval(syncIntervalId);
      window.removeEventListener('focus', handleFocusOrVis);
      document.removeEventListener('visibilitychange', handleFocusOrVis);
      removeWebViewGuard();
      document.body.removeEventListener('touchmove', preventTouchMove);
      toastTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      toastTimersRef.current.clear();
      if (fallTimerRef.current !== null) {
        window.clearTimeout(fallTimerRef.current);
      }
    };
  }, [apiConfigured, flashNotice, syncLiveProfileAndMailbox, syncMailboxOnly]);

  useEffect(() => {
    // Never overwrite cached deck/inventory with seed defaults before authoritative hydration completes
    if (!authBootReady) return;
    try {
      window.localStorage.setItem(
        LOCAL_DECK_STORAGE_KEY,
        JSON.stringify({ deck: player.deck, deckSlots: player.deckSlots }),
      );
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }, [authBootReady, player.deck, player.deckSlots]);

  const rankInfo = getRankTierInfo(player.rank);
  const nextThreshold =
    player.rank === 'ASCENDED' ? null : getNextRankThreshold(player.rank, player.rp);
  const rpRatio = nextThreshold ? nextThreshold.progressRatio : 1;
  const ascensionEligible = isPlayerAscensionEligible(player);
  const activeDock = getActiveDockTab(activeWindow);
  const isWindowOpen = activeWindow !== null;
  const rpFillTipLeftPct = Math.min(97, Math.max(3, Math.round(rpRatio * 100)));

  return (
    <div
      className="fixed inset-0 h-[100dvh] w-screen flex flex-col overflow-hidden bg-[#141117] text-[#FFF6E9]"
      data-testid="locked-shell"
    >
      <div
        className="realm-abyssal-rift w-full max-w-[430px] h-full mx-auto flex flex-col overflow-hidden relative md:border-x md:border-[#FFF6E9]/10"
      >
        {!authBootReady ? (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <RankCrestShield rank={player.rank} className="w-12 h-14" />
            <p className="text-xs font-black tracking-[0.18em] uppercase text-[#FFD479]">
              Synchronizing Arsenal...
            </p>
          </div>
        ) : !isWindowOpen ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
            {/* 1) APPLE-PREMIUM TOP HUD CAPSULE: 40px AVATAR + RANK/RP PILL + COINS + SEASON + MAILBOX + SETTINGS */}
            <header
              data-fall-panel="true"
              className={`rpg-contain shrink-0 px-3.5 pt-2.5 pb-1 flex flex-col gap-2 z-20 relative ${
                fallingDash ? 'animate-dash-fall-1 pointer-events-none' : ''
              }`}
            >
              <div className="df-capsule rounded-[26px] px-3 py-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid="hud-profile-btn"
                  onClick={() => navigateToWindow({ type: 'status' })}
                  aria-label="Open Status Window"
                  className="flex flex-1 items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                >
                  {(() => {
                    const hudAvatar = sanitizeTelegramPhotoUrl(player.avatarUrl) ?? getTelegramPhotoUrl();
                    return (
                      <div className="relative w-10 h-10 shrink-0">
                        <div className="w-10 h-10 rounded-full p-[2px] bg-[#2BE0C8] overflow-hidden">
                          <div className="w-full h-full rounded-full overflow-hidden bg-[#1D1624] flex items-center justify-center">
                            {hudAvatar ? (
                              <img
                                src={hudAvatar}
                                alt={player.username}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  const fb = e.currentTarget.nextElementSibling as HTMLElement | null;
                                  if (fb) fb.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div
                              className="w-full h-full items-center justify-center"
                              style={{ display: hudAvatar ? 'none' : 'flex' }}
                            >
                              <PlayerMascotPortraitSvg
                                rank={player.rank}
                                living={Boolean(player.livingCardArt)}
                                className="w-9 h-9"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="absolute -bottom-1 -right-1">
                          <RankCrestShield rank={player.rank} className="w-4.5 h-5" />
                        </div>
                      </div>
                    );
                  })()}
                  <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                    <span className="text-[14px] font-bold tracking-tight text-[#FFF6E9] truncate leading-tight">
                      {player.username}
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        data-testid="hud-rank-pill"
                        className="rounded-full px-2 py-[2px] bg-[#16121A]/90 border border-white/10 text-[10px] font-bold text-[#F5B94A] whitespace-nowrap truncate"
                      >
                        {rankInfo.title}
                      </span>
                      <span
                        data-testid="hud-rp-pill"
                        className="rounded-full px-2 py-[2px] bg-[#16121A]/90 border border-[#2BE0C8]/35 text-[10px] font-extrabold text-[#2BE0C8] whitespace-nowrap shrink-0 tabular-nums"
                      >
                        {player.rp} RP
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="currency-core-btn"
                    aria-label={`${player.cores} Cores`}
                    onClick={() => {
                      setCoinTapKey((k) => k + 1);
                      flashNotice({
                        title: `${player.cores} Cores`,
                        subtitle: 'Treasury Balance · Packs & Upgrades',
                        kind: 'coin',
                      });
                    }}
                    className="rounded-full h-8 px-2.5 bg-[#16121A]/90 border border-[#F5B94A]/35 flex items-center gap-1 cursor-pointer active:scale-90 transition-transform"
                  >
                    <span
                      key={coinTapKey}
                      className={coinTapKey > 0 ? 'animate-coin-tap inline-flex' : 'inline-flex'}
                    >
                      <CoreCoinIcon className="w-4 h-4 shrink-0" />
                    </span>
                    <span className="text-[11px] font-extrabold text-[#F5B94A] tabular-nums leading-none">
                      {player.cores}
                    </span>
                  </button>

                  {/* Season Rune Medallion Button */}
                  <button
                    type="button"
                    data-testid="season-pill-btn"
                    aria-expanded={seasonOpen}
                    aria-label={`Season ${player.seasonNumber} Day ${player.seasonDay}`}
                    onClick={() => setSeasonOpen((v) => !v)}
                    className="df-mini-well h-7 rounded-full px-1.5 flex items-center gap-0.5 text-[9px] font-black text-[#FFD479] cursor-pointer active:scale-95 transition-transform"
                  >
                    <SeasonRuneMedallionIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="tabular-nums">
                      S{player.seasonNumber}·D{player.seasonDay}
                    </span>
                  </button>

                  {/* Mailbox Medallion Button with Unread Badge */}
                  <button
                    type="button"
                    data-testid="mailbox-btn"
                    aria-label={
                      mailboxUnreadCount > 0
                        ? `Mailbox (${mailboxUnreadCount} unread)`
                        : 'Mailbox'
                    }
                    onClick={() => {
                      setMailboxOpen(true);
                      void handleRefreshMailbox();
                    }}
                    className="df-mini-well relative w-7 h-7 rounded-full flex items-center justify-center text-[#FFD479] cursor-pointer active:scale-95 transition-transform"
                  >
                    <MailboxEnvelopeIcon unread={mailboxUnreadCount > 0} className="w-4 h-4" />
                    {mailboxUnreadCount > 0 && (
                      <span
                        data-testid="mailbox-unread-badge"
                        className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#F26B7A] border border-[#FFF6E9] text-[8px] font-black text-[#141117] flex items-center justify-center tabular-nums leading-none"
                      >
                        {mailboxUnreadCount > 9 ? '9+' : mailboxUnreadCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateToWindow({ type: 'settings' })}
                    aria-label="Settings"
                    className="df-mini-well w-7 h-7 rounded-full flex items-center justify-center text-[#D9CCE6] hover:text-[#FFF6E9] cursor-pointer active:scale-95 transition-transform"
                  >
                    <GearIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* FLOATING SEASON PILL POPOVER */}
              {seasonOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close Season Details"
                    onClick={() => setSeasonOpen(false)}
                    className="fixed inset-0 z-20 cursor-default"
                  />
                  <div
                    role="dialog"
                    aria-label="Season Progress Details"
                    data-testid="floating-season-pill"
                    className="df-progress-pill animate-season-pill relative z-30 rounded-[20px] px-3.5 py-2.5 flex flex-col gap-1.5"
                    style={{
                      boxShadow: '0 8px 0 rgba(14, 10, 18, 0.9)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 leading-none">
                      <span className="text-[10.5px] font-black text-[#FFD479] tabular-nums truncate">
                        Season {player.seasonNumber} • Day {player.seasonDay}/{player.seasonTotalDays}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10.5px] font-extrabold text-[#FFF6E9] tabular-nums">
                          {nextThreshold
                            ? `${player.rp} / ${nextThreshold.nextFloor} RP`
                            : `${player.rp} RP`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSeasonOpen(false)}
                          aria-label="Dismiss Season Pill"
                          className="cursor-pointer active:scale-90"
                        >
                          <CloseRuneIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="df-liquid-channel relative h-[10px] w-full rounded-full p-[1.5px] overflow-hidden">
                      <div
                        className="rpg-bar-fill h-full w-full rounded-full bg-gradient-to-r from-[#F5B94A] via-[#FFD479] to-[#F26B7A]"
                        style={{ transform: `scaleX(${rpRatio})` }}
                      />
                      {rpRatio > 0.03 && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-[1.5px] bottom-[1.5px] w-2.5 -translate-x-1/2 rounded-full bg-[#FFF6E9]"
                          style={{ left: `${rpFillTipLeftPct}%` }}
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[9.5px] font-bold">
                      <span className="text-[#B8A9C9] truncate">
                        {ascensionEligible
                          ? 'Ascension Eligible'
                          : nextThreshold
                            ? `Next: ${nextThreshold.nextTitle}`
                            : 'Pantheon Eternal'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSeasonOpen(false);
                          navigateToWindow({ type: 'ladder' });
                        }}
                        className="rounded-full px-2.5 py-0.5 bg-[#362542] border border-[#FFD479]/35 text-[#FFD479] font-black uppercase tracking-wider cursor-pointer active:scale-95"
                      >
                        Ladder &amp; Pantheon
                      </button>
                    </div>
                  </div>
                </>
              )}
            </header>

            {/* 2) DUEL GATE HERO + COMPACT 2V2 TWIN VESSEL + 5 COLORED SQUARE ACTION TILES */}
            <main className="flex-1 min-h-0 overflow-hidden px-3.5 pb-2 pt-1 flex flex-col gap-3 z-10 relative">
              <div
                data-fall-panel="true"
                className={`flex-1 min-h-0 flex flex-col ${
                  fallingDash ? 'animate-dash-fall-2 pointer-events-none' : ''
                }`}
              >
                <DuelGateHero
                  player={player}
                  onEnterArena={() => navigateToWindow({ type: 'arena', mode: '1v1' })}
                />
              </div>

              {/* 3) COMPACT 2V2 TWIN VESSEL CARD + 5 COLORED SQUARE ACTION TILES */}
              <section
                data-fall-panel="true"
                aria-label="Arena & Quick Actions"
                className={`rpg-contain shrink-0 flex flex-col gap-3 ${
                  fallingDash ? 'animate-dash-fall-3 pointer-events-none' : ''
                }`}
              >
                <button
                  type="button"
                  data-testid="twin-vessel-2v2-btn"
                  aria-label="Enter 2v2 Twin Vessel Co-op Arena"
                  onClick={() => navigateToWindow({ type: 'arena', mode: '2v2' })}
                  className="apple-card w-full rounded-[24px] px-4 py-3 flex items-center justify-between gap-3 active:scale-[0.985] transition-transform cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-[14px] bg-[#2BE07A]/15 border border-[#2BE07A]/35 flex items-center justify-center shrink-0">
                      <ArenaDuelEmblem className="w-7 h-7" />
                    </span>
                    <div className="min-w-0 text-left">
                      <div className="text-[15px] font-bold text-[#FFF6E9] truncate leading-tight">
                        2v2 Twin Vessel
                      </div>
                      <div className="text-[11px] font-medium text-white/55 truncate mt-0.5">
                        Co-op Twin Vessel • Allied HP Pool
                      </div>
                    </div>
                  </div>
                  <span className="apple-cta-green rounded-full px-3.5 py-2 text-[12px] font-extrabold shrink-0 whitespace-nowrap">
                    2v2 Clash
                  </span>
                </button>

                {/* 5 Colored Square Action Tiles */}
                <div className="grid grid-cols-5 gap-2" data-testid="dashboard-quick-actions">
                  {(
                    [
                      {
                        aria: 'Shadow Deck',
                        label: 'Deck',
                        win: { type: 'deck' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #7B4AE2 0%, #522CA8 100%)',
                        Icon: ShadowDeckEmblem,
                      },
                      {
                        aria: 'Quests',
                        label: 'Quests',
                        win: { type: 'quests' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #27B6E8 0%, #146E9E 100%)',
                        Icon: QuestsBurningScrollEmblem,
                      },
                      {
                        aria: 'Skills',
                        label: 'Skills',
                        win: { type: 'skills' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #2BE07A 0%, #148A4D 100%)',
                        Icon: SkillsConstellationEmblem,
                      },
                      {
                        aria: 'Summon Packs',
                        label: 'Packs',
                        win: { type: 'packs' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #F5B94A 0%, #B86F16 100%)',
                        Icon: SummonPackEmblem,
                      },
                      {
                        aria: 'Rivals & Leaderboard',
                        label: 'Rivals',
                        win: { type: 'ladder' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #FF5C7A 0%, #A82844 100%)',
                        Icon: TrophySolidIcon,
                      },
                    ] as const
                  ).map(({ aria, label, win, tileBg, Icon }) => (
                    <button
                      key={label}
                      type="button"
                      data-testid={`quick-action-${label.toLowerCase()}`}
                      aria-label={aria}
                      disabled={fallingDash}
                      onClick={() => navigateToWindow(win, { fallOff: true })}
                      className="flex flex-col items-center gap-1.5 group cursor-pointer active:scale-95 transition-transform disabled:pointer-events-none"
                    >
                      <span
                        className="w-full aspect-square max-h-[54px] rounded-[18px] border border-white/18 flex items-center justify-center"
                        style={{
                          background: tileBg,
                          boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.28), 2px 4px 0 rgba(10,8,14,0.68)',
                        }}
                      >
                        <Icon className="w-7 h-7 text-[#FFF6E9]" />
                      </span>
                      <span className="text-[11px] font-bold text-white/80 group-hover:text-white leading-none">
                        {label}
                      </span>
                    </button>
                  ))}
                </div>

                {!apiConfigured && (
                  <button
                    type="button"
                    data-testid="api-config-error"
                    onClick={() =>
                      flashNotice({
                        title: 'Local Preview Mode',
                        subtitle: MISSING_API_BASE_ERROR,
                        kind: 'shield',
                      })
                    }
                    className="self-center text-[10px] font-semibold text-white/45 cursor-pointer"
                  >
                    Offline Preview Mode · Tap for details
                  </button>
                )}
              </section>
            </main>
          </div>
        ) : (
          <div className="flex-1 min-h-0 relative" aria-hidden="true" />
        )}

        {/* iPhone-Style Stacked Floating Toasts */}
        <StackedToastHost toasts={toasts} onDismiss={dismissToast} />

        {/* FLOATING SYSTEM WINDOW / SCREEN HOST */}
        {activeWindow && (
          <div
            key={quickBounceKey > 0 ? `bounce-${quickBounceKey}` : 'dock-smooth'}
            className={quickBounceKey > 0 ? 'absolute inset-0 z-40 animate-quick-bounce-in' : 'contents'}
          >
            <ActiveSystemWindowHost
              activeWindow={activeWindow}
              player={player}
              setPlayer={updatePlayer}
              onOpenWindow={navigateToWindow}
              onClose={handleCloseWindow}
              onNotice={flashNotice}
            />
          </div>
        )}

        {/* RANK-UP / DEMOTION CREST EVOLUTION FLASH */}
        {player.lastRankTransition &&
          activeWindow?.type !== 'coliseum' &&
          activeWindow?.type !== 'trial' && (
            <RankUpEvolutionOverlay
              transition={player.lastRankTransition}
              rp={player.rp}
              onDismiss={() => {
                const dismissSeq = localMutationSeqRef.current + 1;
                updatePlayer((prev) => dismissRankTransition(prev));
                void runServerAscensionAction('dismiss-transition', player)
                  .then((res) => {
                    if (localMutationSeqRef.current === dismissSeq) {
                      setPlayer(res.player);
                    }
                  })
                  .catch(() => {});
              }}
            />
          )}

        {/* FLOATING SYSTEM MAILBOX OVERLAY */}
        <MailboxOverlay
          open={mailboxOpen}
          notifications={mailboxItems}
          unreadCount={mailboxUnreadCount}
          loading={mailboxLoading}
          onRefresh={() => {
            void handleRefreshMailbox();
          }}
          onMarkRead={(ids) => {
            void handleMarkMailboxRead(ids);
          }}
          onClose={() => setMailboxOpen(false)}
        />

        {/* 4) FLOATING SOFT-PLASTIC CAPSULE BOTTOM DOCK: Base | Arena | Store | Profile */}
        {activeWindow?.type !== 'coliseum' && activeWindow?.type !== 'trial' && (
          <nav
            aria-label="Main navigation"
            className={`${
              activeDock === 'arena' ? 'arena-nav-deep' : 'df-nav-dock'
            } rpg-contain h-[54px] shrink-0 mx-2.5 mb-2 rounded-[24px] grid grid-cols-4 items-center px-2 z-45`}
          >
            {(
              [
                { id: 'base', label: 'Base', Icon: BaseCitadelIcon, win: null },
                { id: 'arena', label: 'Arena', Icon: ArenaShieldSwordsIcon, win: { type: 'arena' } as ActiveWindow },
                { id: 'store', label: 'Store', Icon: StoreEmblemIcon, win: { type: 'store' } as ActiveWindow },
                { id: 'profile', label: 'Profile', Icon: ProfileMonarchMaskIcon, win: { type: 'status' } as ActiveWindow },
              ] as const
            ).map(({ id, label, Icon, win }) => {
              const active = activeDock === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`dock-${id}`}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigateToWindow(win)}
                  className={`relative h-11 rounded-[18px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                    active ? 'text-[#FFF6E9] bg-[#FFF6E9]/[0.07]' : 'text-[#B8A9C9] hover:text-[#FFF6E9]'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-[2px] w-10 h-[3.5px] rounded-full bg-gradient-to-r from-[#F5B94A] via-[#FFD479] to-[#F26B7A]"
                    />
                  )}
                  <Icon className={active ? 'w-5 h-5' : 'w-[20px] h-[20px]'} />
                  <span className={`text-[9.5px] font-bold leading-none ${active ? 'text-[#FFD479]' : ''}`}>
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Warm Espresso-Plum Ambient Bloom */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-50 pointer-events-none"
        style={{
          backgroundImage: [
            'radial-gradient(circle at 50% 46%, transparent 56%, rgba(16, 12, 20, 0.56) 100%)',
            'linear-gradient(135deg, rgba(245, 185, 74, 0.06) 0%, transparent 30%)',
            'radial-gradient(ellipse 64% 52% at 92% 92%, rgba(242, 107, 122, 0.06), rgba(61, 220, 151, 0.03) 44%, transparent 72%)',
          ].join(', '),
        }}
      />
    </div>
  );
}
