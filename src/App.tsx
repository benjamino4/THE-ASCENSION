import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  INITIAL_PLAYER_STATE,
  dismissRankTransition,
  getActiveDockTab,
  getNextRankThreshold,
  getRankTierInfo,
  initTelegramMiniApp,
  installTelegramWebViewGuard,
  isPlayerAscensionEligible,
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
  ProfileMonarchMaskIcon,
  QuestsBurningScrollEmblem,
  RankCrestShield,
  SeasonRuneMedallionIcon,
  ShadowDeckEmblem,
  SkillsConstellationEmblem,
  StoreEmblemIcon,
  SummonPackEmblem,
} from './icons';
import { ActiveSystemWindowHost, RankUpEvolutionOverlay } from './components/SubViews';
import { BlackHoleHero } from './components/BlackHoleHero';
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
          opts?.forceDeckRefresh ? fetchPlayerProfile() : Promise.resolve(null),
          fetchPlayerMailbox(),
        ]);
        if (profileRes?.player && localMutationSeqRef.current === startSeq) {
          setPlayer(profileRes.player);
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

    // Background polling syncs ONLY mailbox unread notifications — never mutates deckSlots or inventory
    const syncIntervalId = window.setInterval(() => {
      if (!cancelled) {
        void syncMailboxOnly({ notifyNew: true });
      }
    }, 12000);

    const handleFocusOrVis = () => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void syncMailboxOnly({ notifyNew: true });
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
            {/* 1) SOFT WARM PROFILE CAPSULE + CURRENCY + SEASON MEDALLION + MAILBOX + SETTINGS */}
            <header
              data-fall-panel="true"
              className={`rpg-contain shrink-0 px-3 pt-2.5 pb-1 flex flex-col gap-1.5 z-20 relative ${
                fallingDash ? 'animate-dash-fall-1 pointer-events-none' : ''
              }`}
            >
              <div className="df-capsule rounded-[22px] px-2.5 py-2 flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => navigateToWindow({ type: 'status' })}
                  aria-label="Open Status Window"
                  className="flex flex-1 items-center gap-2 min-w-0 text-left cursor-pointer group"
                >
                  {player.avatarUrl ? (
                    <div className="relative w-9 h-9 shrink-0">
                      <img
                        src={player.avatarUrl}
                        alt={player.username}
                        className="w-9 h-9 rounded-full object-cover border-2 border-[#FFD479]"
                      />
                      <div className="absolute -bottom-1 -right-1">
                        <RankCrestShield rank={player.rank} className="w-4 h-4" />
                      </div>
                    </div>
                  ) : (
                    <RankCrestShield rank={player.rank} className="w-9 h-10 -ml-0.5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                    <span className="text-[13px] font-extrabold tracking-tight text-[#FFF6E9] truncate leading-tight">
                      {player.username}
                    </span>
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="df-mini-well rounded-full px-1.5 py-[1px] text-[9px] font-bold text-[#FFD479] whitespace-nowrap truncate">
                        {rankInfo.title}
                      </span>
                      <span className="df-mini-well rounded-full px-1.5 py-[1px] text-[9px] font-bold text-[#3DDC97] whitespace-nowrap shrink-0 tabular-nums">
                        {player.wins}W • {player.losses}L
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <div className="df-mini-well rounded-full px-2 py-1 flex items-center gap-1">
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
                      className="flex items-center gap-1 cursor-pointer active:scale-90"
                    >
                      <span
                        key={coinTapKey}
                        className={coinTapKey > 0 ? 'animate-coin-tap inline-flex' : 'inline-flex'}
                      >
                        <CoreCoinIcon className="w-4 h-4 shrink-0" />
                      </span>
                      <span className="text-[11px] font-extrabold text-[#FFF6E9] tabular-nums leading-none">
                        {player.cores}
                      </span>
                    </button>
                  </div>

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

            {/* 2) HERO SCENARIO CARD + ARENA DUEL BANNER + 5 ENAMEL QUICK-ACTION TILES */}
            <main className="flex-1 min-h-0 overflow-hidden px-3 pb-1.5 flex flex-col justify-between z-10 relative">
              <div
                data-fall-panel="true"
                className={`flex-1 min-h-0 flex flex-col ${
                  fallingDash ? 'animate-dash-fall-2 pointer-events-none' : ''
                }`}
              >
                <BlackHoleHero
                  player={player}
                  onEnterScenario={() => navigateToWindow({ type: 'scenario' })}
                />
              </div>

              {/* 3) ARENA DUEL BANNER (with subtle ember drift) + 5 QUICK-ACTION TILES */}
              <section
                data-fall-panel="true"
                aria-label="Tactical Actions"
                className={`rpg-contain shrink-0 flex flex-col gap-2 pt-1.5 ${
                  fallingDash ? 'animate-dash-fall-3 pointer-events-none' : ''
                }`}
              >
                <button
                  type="button"
                  aria-label={`Arena Duel Streak x${player.streak} Engage`}
                  onClick={() => navigateToWindow({ type: 'arena' })}
                  className="df-arena-banner relative overflow-hidden h-[50px] rounded-[20px] px-3.5 flex items-center justify-between active:scale-[0.985] transition-transform cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className="animate-ember-mote pointer-events-none absolute left-[28%] bottom-1.5 w-1.5 h-1.5 rounded-full bg-[#FFD479]"
                  />
                  <span
                    aria-hidden="true"
                    className="animate-ember-mote pointer-events-none absolute right-[30%] bottom-2 w-1 h-1 rounded-full bg-[#FF8FA3]"
                    style={{ animationDelay: '-1.2s' }}
                  />

                  <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <ArenaDuelEmblem className="w-8 h-8 shrink-0" />
                    <span
                      className="rpg-display-font text-[15px] font-black tracking-[0.02em] text-[#FFF6E9] truncate"
                      style={{ textShadow: '0 2px 0 #141117' }}
                    >
                      Arena Duel
                    </span>
                    <span className="rounded-full bg-[#24161D] border border-[#FFD479]/55 px-2 py-0.5 text-[10px] font-extrabold text-[#FFD479] shrink-0 tabular-nums">
                      Streak x{player.streak}
                    </span>
                  </div>
                  <span
                    className="relative z-10 rounded-full px-3.5 py-1 text-[11px] font-black text-[#FFF6E9] shrink-0 border-t border-[#FFF6E9]/45 border-b border-[#681229]"
                    style={{
                      background: 'linear-gradient(165deg, #FF8FA3 0%, #F26B7A 56%, #B83349 100%)',
                      boxShadow: '2px 3px 0 rgba(14, 10, 18, 0.78)',
                    }}
                  >
                    Engage
                  </span>
                </button>

                {/* 5 Rounded Warm Collectible Enamel Quick-Action Tiles */}
                <div className="grid grid-cols-5 gap-1.5 px-0.5" data-testid="dashboard-quick-actions">
                  {(
                    [
                      {
                        aria: 'Shadow Deck',
                        label: 'Deck',
                        win: { type: 'deck' } as ActiveWindow,
                        wellBg:
                          'radial-gradient(circle at 36% 28%, rgba(168, 85, 247, 0.28), #1C1524 78%)',
                        Icon: ShadowDeckEmblem,
                      },
                      {
                        aria: 'Stars Store',
                        label: 'Store',
                        win: { type: 'store' } as ActiveWindow,
                        wellBg:
                          'radial-gradient(circle at 36% 28%, rgba(242, 107, 122, 0.28), #1F1522 78%)',
                        Icon: StoreEmblemIcon,
                      },
                      {
                        aria: 'Summon Packs',
                        label: 'Packs',
                        win: { type: 'packs' } as ActiveWindow,
                        wellBg:
                          'radial-gradient(circle at 36% 28%, rgba(245, 185, 74, 0.3), #211820 78%)',
                        Icon: SummonPackEmblem,
                      },
                      {
                        aria: 'Skills',
                        label: 'Skills',
                        win: { type: 'skills' } as ActiveWindow,
                        wellBg:
                          'radial-gradient(circle at 36% 28%, rgba(61, 220, 151, 0.26), #152124 78%)',
                        Icon: SkillsConstellationEmblem,
                      },
                      {
                        aria: 'Quests',
                        label: 'Quests',
                        win: { type: 'quests' } as ActiveWindow,
                        wellBg:
                          'radial-gradient(circle at 36% 28%, rgba(107, 203, 239, 0.26), #161D28 78%)',
                        Icon: QuestsBurningScrollEmblem,
                      },
                    ] as const
                  ).map(({ aria, label, win, wellBg, Icon }) => (
                    <button
                      key={label}
                      type="button"
                      data-testid={`quick-action-${label.toLowerCase()}`}
                      aria-label={aria}
                      disabled={fallingDash}
                      onClick={() => navigateToWindow(win, { fallOff: true })}
                      className="df-dock-tile rounded-[18px] p-1 flex flex-col items-center gap-1 group cursor-pointer active:scale-95 transition-transform disabled:pointer-events-none"
                    >
                      <span
                        className="df-dock-well w-full h-[38px] rounded-[13px] flex items-center justify-center"
                        style={{ background: wellBg }}
                      >
                        <Icon className="w-6 h-6" />
                      </span>
                      <span className="text-[10px] font-bold text-[#D9CCE6] group-hover:text-[#FFF6E9] leading-none pb-0.5">
                        {label}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Compact Non-Blocking API Preview Notice */}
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
                    className="self-center rounded-full px-2.5 py-[1px] bg-[#231C2A]/95 border border-[#FFD479]/30 text-[8.5px] font-bold text-[#B8A9C9] cursor-pointer active:scale-95"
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
