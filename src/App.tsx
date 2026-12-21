import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  INITIAL_PLAYER_STATE,
  MAX_MAIN_SKILL_SLOTS,
  dismissRankTransition,
  formatLivingArtExpiry,
  getActiveDockTab,
  getAllDynamicSkillsForPlayer,
  getNextRankThreshold,
  getRankOrderIndex,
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
  HeroRankCrestSvg,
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
import { MailboxOverlay } from './components/MailboxOverlay';
import {
  StackedToastHost,
  inferToastPayload,
  type NoticeInput,
  type StackedToastEntry,
} from './components/StackedToastHost';
import { LiveFeedPanel, type LiveFeedItem } from './components/LiveFeedPanel';
import { LiquidGlassOverlay, LiquidMeniscusTip } from './components/LiquidGlassSurface';
import { wsClient } from './wsClient';

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

const LOCAL_DECK_STORAGE_KEY = 'ascended_local_deck_v1';

interface PersistedLocalProfileSlice {
  deck?: PlayerState['deck'];
  deckSlots?: PlayerState['deckSlots'];
  equippedSkillIds?: PlayerState['equippedSkillIds'];
  ownedSkillIds?: PlayerState['ownedSkillIds'];
  skillLevels?: PlayerState['skillLevels'];
  skillCooldowns?: PlayerState['skillCooldowns'];
  rankSkillChoices?: PlayerState['rankSkillChoices'];
  dynamicSkills?: PlayerState['dynamicSkills'];
  dynamicEffects?: PlayerState['dynamicEffects'];
}

function readLocalProfileSlice(): PersistedLocalProfileSlice | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_DECK_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedLocalProfileSlice;
  } catch {
    return null;
  }
}

function sanitizeSkillFields(
  base: PlayerState,
  slice?: PersistedLocalProfileSlice | null,
): Pick<
  PlayerState,
  | 'equippedSkillIds'
  | 'ownedSkillIds'
  | 'skillLevels'
  | 'skillCooldowns'
  | 'rankSkillChoices'
  | 'dynamicSkills'
  | 'dynamicEffects'
> {
  const dynamicSkills =
    Array.isArray(slice?.dynamicSkills) && slice.dynamicSkills.length > 0
      ? slice.dynamicSkills
      : (base.dynamicSkills ?? []);
  const dynamicEffects =
    slice?.dynamicEffects && typeof slice.dynamicEffects === 'object'
      ? slice.dynamicEffects
      : base.dynamicEffects;
  const catalog = getAllDynamicSkillsForPlayer({ ...base, dynamicSkills });
  const validSkillIds = new Set(catalog.map((s) => s.skill_id));

  const ownedSkillIds = Array.isArray(slice?.ownedSkillIds)
    ? Array.from(new Set(slice.ownedSkillIds.filter((id) => validSkillIds.has(id))))
    : (base.ownedSkillIds ?? []);

  const ownedOrAuto = new Set([
    ...ownedSkillIds,
    ...catalog
      .filter(
        (s) =>
          s.unlock_source?.kind === 'RANK' &&
          getRankOrderIndex(base.rank) >= getRankOrderIndex(s.unlock_source.rank ?? 'E'),
      )
      .map((s) => s.skill_id),
  ]);

  const equippedSkillIds = Array.isArray(slice?.equippedSkillIds)
    ? Array.from(
        new Set(slice.equippedSkillIds.filter((id) => validSkillIds.has(id) && ownedOrAuto.has(id))),
      ).slice(0, MAX_MAIN_SKILL_SLOTS)
    : (base.equippedSkillIds ?? []);

  const skillLevels =
    slice?.skillLevels && typeof slice.skillLevels === 'object'
      ? { ...(base.skillLevels ?? {}), ...slice.skillLevels }
      : (base.skillLevels ?? {});

  const skillCooldowns =
    slice?.skillCooldowns && typeof slice.skillCooldowns === 'object'
      ? { ...(base.skillCooldowns ?? {}), ...slice.skillCooldowns }
      : (base.skillCooldowns ?? {});

  const rankSkillChoices =
    slice?.rankSkillChoices && typeof slice.rankSkillChoices === 'object'
      ? { ...(base.rankSkillChoices ?? {}), ...slice.rankSkillChoices }
      : (base.rankSkillChoices ?? {});

  return {
    equippedSkillIds,
    ownedSkillIds,
    skillLevels,
    skillCooldowns,
    rankSkillChoices,
    dynamicSkills,
    dynamicEffects,
  };
}

function loadInitialPlayerState(): PlayerState {
  if (typeof window === 'undefined') return INITIAL_PLAYER_STATE;
  const storedPerfMode = loadStoredPerformanceMode();
  const parsed = readLocalProfileSlice();
  if (!parsed) return { ...INITIAL_PLAYER_STATE, performanceMode: storedPerfMode };

  const skillFields = sanitizeSkillFields(INITIAL_PLAYER_STATE, parsed);
  if (!Array.isArray(parsed.deck) || parsed.deck.length === 0) {
    return {
      ...INITIAL_PLAYER_STATE,
      performanceMode: storedPerfMode,
      ...skillFields,
    };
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
    ...skillFields,
  };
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
  const [liveFeedItems, setLiveFeedItems] = useState<LiveFeedItem[]>([]);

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
          const isAuthoritativeSession = hasTelegramInitData();
          if (opts?.forceDeckRefresh) {
            setPlayer((prev) => {
              if (!isAuthoritativeSession && prev.equippedSkillIds.length > 0 && srv.equippedSkillIds.length === 0) {
                return {
                  ...srv,
                  equippedSkillIds: prev.equippedSkillIds,
                  ownedSkillIds: Array.from(
                    new Set([...(srv.ownedSkillIds ?? []), ...(prev.ownedSkillIds ?? [])]),
                  ),
                  skillLevels: { ...srv.skillLevels, ...prev.skillLevels },
                  skillCooldowns: { ...srv.skillCooldowns, ...prev.skillCooldowns },
                  rankSkillChoices: { ...srv.rankSkillChoices, ...prev.rankSkillChoices },
                  dynamicSkills: prev.dynamicSkills?.length ? prev.dynamicSkills : srv.dynamicSkills,
                  dynamicEffects: srv.dynamicEffects ?? prev.dynamicEffects,
                };
              }
              return srv;
            });
          } else {
            // Keep rank/RP/W-L/currency/season/skills fresh without clobbering unsaved edits or offline skill equip slots
            setPlayer((prev) => {
              const srvHasEquipped = (srv.equippedSkillIds?.length ?? 0) > 0;
              const keepLocalSkills = !isAuthoritativeSession && !srvHasEquipped && (prev.equippedSkillIds?.length ?? 0) > 0;
              return {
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
                equippedSkillIds: keepLocalSkills ? prev.equippedSkillIds : srv.equippedSkillIds,
                ownedSkillIds: keepLocalSkills
                  ? Array.from(new Set([...(srv.ownedSkillIds ?? []), ...(prev.ownedSkillIds ?? [])]))
                  : srv.ownedSkillIds,
                skillLevels: keepLocalSkills
                  ? { ...(srv.skillLevels ?? {}), ...(prev.skillLevels ?? {}) }
                  : srv.skillLevels,
                skillCooldowns: keepLocalSkills
                  ? { ...(srv.skillCooldowns ?? {}), ...(prev.skillCooldowns ?? {}) }
                  : srv.skillCooldowns,
                rankSkillChoices: keepLocalSkills
                  ? { ...(srv.rankSkillChoices ?? {}), ...(prev.rankSkillChoices ?? {}) }
                  : srv.rankSkillChoices,
                dynamicSkills:
                  (srv.dynamicSkills?.length ?? 0) > 0 ? srv.dynamicSkills : prev.dynamicSkills,
                dynamicEffects: srv.dynamicEffects ?? prev.dynamicEffects,
                recentRivals: srv.recentRivals,
                lastRankTransition: srv.lastRankTransition,
              };
            });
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
    if (wsClient.getStatusSnapshot().authenticated) {
      wsClient.send({ type: 'mark_mail_read', ...(ids ? { ids } : {}) });
    }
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

    const pushFeedEntry = (ev: Record<string, unknown>, isBroadcast: boolean) => {
      const message = typeof ev.message === 'string' ? ev.message.trim() : '';
      if (!message) return;
      const feedType = isBroadcast
        ? 'admin_broadcast'
        : typeof ev.feedType === 'string'
          ? ev.feedType
          : 'live_feed';
      const id =
        typeof ev.eventId === 'string' && ev.eventId
          ? ev.eventId
          : `feed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const timestamp =
        typeof ev.timestamp === 'string' ? ev.timestamp : new Date().toISOString();
      setLiveFeedItems((prev) => {
        if (prev.some((x) => x.id === id)) return prev;
        return [{ id, feedType, message, timestamp, isBroadcast }, ...prev].slice(0, 20);
      });
      if (isBroadcast) {
        flashNotice({ title: 'Realm Alert', subtitle: message, kind: 'gem' });
      }
    };

    const applyPlayerPush = (srv: Partial<PlayerState>) => {
      setPlayer((prev) => ({
        ...prev,
        ...(srv.rank ? { rank: srv.rank } : {}),
        ...(typeof srv.rp === 'number' ? { rp: srv.rp } : {}),
        ...(typeof srv.cores === 'number' ? { cores: srv.cores } : {}),
        ...(typeof srv.wins === 'number' ? { wins: srv.wins } : {}),
        ...(typeof srv.losses === 'number' ? { losses: srv.losses } : {}),
        ...(typeof srv.streak === 'number' ? { streak: srv.streak } : {}),
      }));
    };

    const unsubFeed = wsClient.on('live_feed', (ev) => pushFeedEntry(ev, false));
    const unsubBroadcast = wsClient.on('admin_broadcast', (ev) => pushFeedEntry(ev, true));
    const unsubMailPush = wsClient.on('mailbox_push', (ev) => {
      if (typeof ev.unreadCount === 'number') {
        setMailboxUnreadCount(ev.unreadCount);
      }
      const latest = ev.latestSummary as { id?: string; title?: string; message?: string; category?: string } | null | undefined;
      if (latest?.id && latest.title && !seenUnreadMailIdsRef.current.has(latest.id)) {
        seenUnreadMailIdsRef.current.add(latest.id);
        flashNotice({
          title: latest.title,
          subtitle: latest.message ?? 'New realm message',
          kind: latest.category === 'STORE' ? 'gem' : 'coin',
        });
      }
    });
    const unsubPlayerUpdated = wsClient.on('player_updated', (ev) => {
      applyPlayerPush(ev as Partial<PlayerState>);
    });
    const unsubSupplyUpdated = wsClient.on('supply_updated', (ev) => {
      const updates = Array.isArray(ev.updates)
        ? (ev.updates as Array<{ cardId: string; existingCount: number; maxSupply: number | null }>)
        : [];
      if (updates.length === 0) return;
      const byId = new Map(updates.map((u) => [u.cardId, u]));
      setPlayer((prev) => ({
        ...prev,
        deck: prev.deck.map((c) => {
          const hit = byId.get(c.sourceCardId ?? c.id);
          return hit ? { ...c, existingCount: hit.existingCount, maxSupply: hit.maxSupply } : c;
        }),
      }));
    });
    const unsubResync = wsClient.on('resync_snapshot', (ev) => {
      if (typeof ev.unreadMailboxCount === 'number') {
        setMailboxUnreadCount(ev.unreadMailboxCount);
      }
      applyPlayerPush(ev as Partial<PlayerState>);
      if (Array.isArray(ev.pendingEvents)) {
        for (const pe of ev.pendingEvents as Array<Record<string, unknown>>) {
          if (pe?.type === 'live_feed') pushFeedEntry(pe, false);
          else if (pe?.type === 'admin_broadcast') pushFeedEntry(pe, true);
          else if (pe?.type === 'player_updated') applyPlayerPush(pe as Partial<PlayerState>);
          else if (pe?.type === 'mailbox_push' && typeof pe.unreadCount === 'number') {
            setMailboxUnreadCount(pe.unreadCount);
          }
        }
      }
    });

    wsClient.ensureConnected();

    const bootSeq = localMutationSeqRef.current;
    void authenticateSession()
      .then((authRes) => {
        if (cancelled) return;
        wsClient.refreshAuth();
        if (authRes.fromServer && localMutationSeqRef.current === bootSeq) {
          setPlayer((prev) => {
            if (
              !hasTelegramInitData() &&
              prev.equippedSkillIds.length > 0 &&
              authRes.player.equippedSkillIds.length === 0
            ) {
              return {
                ...authRes.player,
                equippedSkillIds: prev.equippedSkillIds,
                ownedSkillIds: Array.from(
                  new Set([
                    ...(authRes.player.ownedSkillIds ?? []),
                    ...(prev.ownedSkillIds ?? []),
                  ]),
                ),
                skillLevels: { ...authRes.player.skillLevels, ...prev.skillLevels },
                skillCooldowns: { ...authRes.player.skillCooldowns, ...prev.skillCooldowns },
                rankSkillChoices: { ...authRes.player.rankSkillChoices, ...prev.rankSkillChoices },
                dynamicSkills: prev.dynamicSkills?.length
                  ? prev.dynamicSkills
                  : authRes.player.dynamicSkills,
                dynamicEffects: authRes.player.dynamicEffects ?? prev.dynamicEffects,
              };
            }
            return authRes.player;
          });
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
        if (!cancelled) setAuthBootReady(true);
      });

    // Only run occasional safety REST sync if global WS is not currently healthy/authenticated
    const syncIntervalId = window.setInterval(() => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (wsClient.getStatusSnapshot().authenticated) return;
      void syncLiveProfileAndMailbox({ notifyNew: true, forceDeckRefresh: false });
    }, 12000);

    const handleFocusOrVis = () => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (!wsClient.getStatusSnapshot().authenticated) {
        void syncLiveProfileAndMailbox({ notifyNew: true, forceDeckRefresh: false });
      }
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
      unsubFeed();
      unsubBroadcast();
      unsubMailPush();
      unsubPlayerUpdated();
      unsubSupplyUpdated();
      unsubResync();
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
    if (!authBootReady) return;
    try {
      const payload: PersistedLocalProfileSlice = {
        deck: player.deck,
        deckSlots: player.deckSlots,
        equippedSkillIds: player.equippedSkillIds,
        ownedSkillIds: player.ownedSkillIds,
        skillLevels: player.skillLevels,
        skillCooldowns: player.skillCooldowns,
        rankSkillChoices: player.rankSkillChoices,
        dynamicSkills: player.dynamicSkills,
        dynamicEffects: player.dynamicEffects,
      };
      window.localStorage.setItem(LOCAL_DECK_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }, [
    authBootReady,
    player.deck,
    player.deckSlots,
    player.equippedSkillIds,
    player.ownedSkillIds,
    player.skillLevels,
    player.skillCooldowns,
    player.rankSkillChoices,
    player.dynamicSkills,
    player.dynamicEffects,
  ]);

  const rankInfo = getRankTierInfo(player.rank);
  const nextThreshold =
    player.rank === 'ASCENDED' ? null : getNextRankThreshold(player.rank, player.rp);
  const rpRatio = nextThreshold ? Math.max(0.04, Math.min(1, nextThreshold.progressRatio)) : 1;
  const ascensionEligible = isPlayerAscensionEligible(player);
  const activeDock = getActiveDockTab(activeWindow);
  const isWindowOpen = activeWindow !== null;
  const rpFillTipLeftPct = Math.min(97, Math.max(4, Math.round(rpRatio * 100)));
  const totalGames = Math.max(0, player.wins + player.losses);
  const winRatePct = totalGames > 0 ? Math.round((player.wins / totalGames) * 100) : 0;
  const livingExpiry = formatLivingArtExpiry(player.livingCardArtExpiresAt);

  return (
    <div
      className="fixed inset-0 h-[100dvh] w-screen flex flex-col overflow-hidden bg-[#141117] text-[#FFF6E9]"
      data-testid="locked-shell"
    >
      <div className="realm-abyssal-rift w-full max-w-[430px] h-full mx-auto flex flex-col overflow-hidden relative md:border-x md:border-[#FFF6E9]/10">
        {!authBootReady ? (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <RankCrestShield rank={player.rank} className="w-12 h-14" />
            <p className="text-xs font-black tracking-[0.18em] uppercase text-[#FFD479]">
              Synchronizing Arsenal...
            </p>
          </div>
        ) : !isWindowOpen ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
            {/* 1) TOP HUD CAPSULE (8-Layer Liquid Glass, Two-Zone Clean Layout) */}
            <header
              data-fall-panel="true"
              className={`rpg-contain shrink-0 px-3.5 pt-2.5 pb-1 flex flex-col gap-1.5 z-20 relative ${
                fallingDash ? 'animate-dash-fall-1 pointer-events-none' : ''
              }`}
            >
              <div className="df-capsule rounded-[24px] p-3 flex flex-col gap-2">
                <LiquidGlassOverlay tone="warm" showSecondaryCaustic roundedClass="rounded-[24px]" />

                {/* Top row: Avatar + username left | Coins, Mailbox, Gear right */}
                <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
                  <button
                    type="button"
                    data-testid="hud-profile-btn"
                    onClick={() => navigateToWindow({ type: 'status' })}
                    aria-label={`Open Profile (${player.username})`}
                    title={player.username}
                    className="apple-btn-press flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group rounded-2xl"
                  >
                    {(() => {
                      const hudAvatar = sanitizeTelegramPhotoUrl(player.avatarUrl) ?? getTelegramPhotoUrl();
                      return (
                        <div className="relative w-10 h-10 shrink-0">
                          <div className="w-10 h-10 rounded-full p-[2px] bg-gradient-to-br from-[#6BCBEF] via-[#2BD37F] to-[#F5B94A] overflow-hidden">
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
                          <div className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full bg-[#1C1524] border border-white/25 flex items-center justify-center">
                            <RankCrestShield rank={player.rank} className="w-3 h-3" />
                          </div>
                        </div>
                      );
                    })()}
                    <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                      <span
                        title={player.username}
                        className="text-[15px] font-bold tracking-tight text-[#FFF6E9] truncate leading-tight"
                      >
                        {player.username}
                      </span>
                      <span className="text-[11px] font-medium text-white/60 truncate leading-none tabular-nums">
                        {player.ladderRank} · S{player.seasonNumber}
                      </span>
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
                      className="df-mini-well apple-btn-press h-8 min-h-[32px] rounded-full px-2.5 border border-[#F5B94A]/45 inline-flex items-center justify-center gap-1.5 cursor-pointer leading-none"
                    >
                      <span
                        key={coinTapKey}
                        className={coinTapKey > 0 ? 'animate-coin-tap inline-flex' : 'inline-flex'}
                      >
                        <CoreCoinIcon className="w-4 h-4 shrink-0" />
                      </span>
                      <span className="text-[12px] font-extrabold text-[#F5B94A] tabular-nums leading-none">
                        {player.cores}
                      </span>
                    </button>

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
                      className="df-mini-well apple-btn-press relative w-8 h-8 rounded-full flex items-center justify-center text-[#FFD479] cursor-pointer"
                    >
                      <MailboxEnvelopeIcon unread={mailboxUnreadCount > 0} className="w-4 h-4" />
                      {mailboxUnreadCount > 0 && (
                        <span
                          data-testid="mailbox-unread-badge"
                          className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F26B7A] border border-[#FFF6E9] text-[9px] font-black text-[#141117] flex items-center justify-center tabular-nums leading-none"
                        >
                          {mailboxUnreadCount > 9 ? '9+' : mailboxUnreadCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateToWindow({ type: 'settings' })}
                      aria-label="Settings"
                      className="df-mini-well apple-btn-press w-8 h-8 rounded-full flex items-center justify-center text-[#E3D8EE] hover:text-[#FFF6E9] cursor-pointer"
                    >
                      <GearIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Bottom row: Unclipped rank pill + RP pill left | Short season chip right */}
                <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <span
                      data-testid="hud-rank-pill"
                      title={rankInfo.title}
                      className="df-mini-well apple-pill h-[28px] min-h-[28px] rounded-full border border-[#F5B94A]/35 text-[11px] font-bold text-[#FFD479] truncate"
                    >
                      {rankInfo.title}
                    </span>
                    <span
                      data-testid="hud-rp-pill"
                      className="df-mini-well apple-pill h-[28px] min-h-[28px] rounded-full border border-[#2BE0C8]/38 text-[11px] font-extrabold text-[#2BE0C8] shrink-0 tabular-nums"
                    >
                      {player.rp} RP
                    </span>
                  </div>

                  <button
                    type="button"
                    data-testid="season-pill-btn"
                    aria-expanded={seasonOpen}
                    aria-label={`Season ${player.seasonNumber} Day ${player.seasonDay}`}
                    onClick={() => setSeasonOpen((v) => !v)}
                    className="df-mini-well apple-btn-press h-[28px] min-h-[28px] rounded-full px-2.5 inline-flex items-center justify-center gap-1 text-[11px] font-bold text-[#FFD479] cursor-pointer leading-none shrink-0"
                  >
                    <SeasonRuneMedallionIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="tabular-nums">
                      S{player.seasonNumber}·D{player.seasonDay}
                    </span>
                  </button>
                </div>
              </div>

              {/* Single consolidated status capsule */}
              <div className="flex items-center min-w-0 px-0.5">
                <LiveFeedPanel items={liveFeedItems} className="min-w-0" />
              </div>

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
                    <LiquidGlassOverlay tone="gold" compact roundedClass="rounded-[20px]" />
                    <div className="relative z-10 flex items-center justify-between gap-2 leading-none">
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

                    <div className="relative z-10 df-liquid-channel h-[11px] w-full rounded-full p-[1.5px] overflow-hidden">
                      <div
                        className="rpg-bar-fill h-full w-full rounded-full bg-gradient-to-r from-[#2BD37F] via-[#F5B94A] to-[#F26B7A]"
                        style={{ transform: `scaleX(${rpRatio})` }}
                      />
                      <LiquidMeniscusTip pct={rpFillTipLeftPct} tone="gold" />
                    </div>

                    <div className="relative z-10 flex items-center justify-between gap-2 text-[9.5px] font-bold">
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
                        className="df-mini-well apple-btn-press rounded-full px-2.5 py-1 border border-[#FFD479]/35 text-[#FFD479] font-black uppercase tracking-wider cursor-pointer"
                      >
                        Ladder &amp; Pantheon
                      </button>
                    </div>
                  </div>
                </>
              )}
            </header>

            {/* 2) LIQUID GLASS DASHBOARD HOME (LOCKED 100dvh, ZERO SCROLL AT 390x844, <=8 ANIMS) */}
            <main className="flex-1 min-h-0 overflow-hidden px-3.5 pb-3 pt-1 flex flex-col justify-between gap-2 z-10 relative">
              {/* HERO RANKED ARENA CARD */}
              <section
                data-fall-panel="true"
                aria-label="Ranked Arena"
                className={`apple-card relative flex-1 min-h-0 max-h-[278px] rounded-[28px] p-3.5 flex flex-col justify-between gap-2.5 overflow-hidden ${
                  fallingDash ? 'animate-dash-fall-2 pointer-events-none' : ''
                }`}
                style={{
                  background:
                    'radial-gradient(ellipse 84% 60% at 22% 14%, rgba(245, 185, 74, 0.22), transparent 68%), radial-gradient(ellipse 72% 58% at 92% 88%, rgba(139, 124, 246, 0.16), transparent 72%), linear-gradient(165deg, rgba(46, 35, 56, 0.94) 0%, rgba(24, 18, 31, 0.94) 58%, rgba(15, 11, 20, 0.97) 100%)',
                }}
              >
                <LiquidGlassOverlay tone="gold" showSecondaryCaustic roundedClass="rounded-[28px]" />

                {/* Title row with rank crest neatly aligned beside title */}
                <div className="relative z-10 flex items-center gap-3 min-w-0">
                  <div className="df-mini-well w-11 h-11 rounded-[15px] border border-[#F5B94A]/45 flex items-center justify-center shrink-0">
                    <HeroRankCrestSvg rank={player.rank} className="w-8 h-8" />
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#FFD479]/90 leading-none">
                      1v1 Ranked Coliseum
                    </span>
                    <h1 className="text-[24px] font-extrabold tracking-tight text-[#FFF6E9] leading-tight">
                      Ranked Arena
                    </h1>
                    <p className="text-[11.5px] font-medium text-white/65 leading-snug line-clamp-2">
                      Real-time 1v1 matchmaking · Equal-rank fallback
                    </p>
                  </div>
                </div>

                {/* Live Rank Progress Bar with 4-segment gradient, tick notches & glowing meniscus tip */}
                <div className="relative z-10 lg-well rounded-[18px] p-2.5 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-[12px] font-bold leading-none">
                    <span className="text-[#FFF6E9] truncate">
                      {rankInfo.title} · <span className="text-[#2BE0C8] tabular-nums">{player.rp} RP</span>
                    </span>
                    <span className="text-white/60 tabular-nums shrink-0 text-[11px] font-semibold">
                      {player.wins}W · {player.losses}L ({winRatePct}%)
                    </span>
                  </div>
                  <div className="df-liquid-channel relative h-3 w-full rounded-full p-[2px] overflow-hidden">
                    <div
                      className="rpg-bar-fill h-full w-full rounded-full bg-gradient-to-r from-[#2BD37F] via-[#6BCBEF] via-55% to-[#F5B94A]"
                      style={{ transform: `scaleX(${rpRatio})` }}
                    />
                    <span aria-hidden="true" className="pointer-events-none absolute top-[2px] bottom-[2px] left-1/4 w-[1.5px] bg-[#14101A]/75" />
                    <span aria-hidden="true" className="pointer-events-none absolute top-[2px] bottom-[2px] left-1/2 w-[1.5px] bg-[#14101A]/75" />
                    <span aria-hidden="true" className="pointer-events-none absolute top-[2px] bottom-[2px] left-3/4 w-[1.5px] bg-[#14101A]/75" />
                    <LiquidMeniscusTip pct={rpFillTipLeftPct} tone="gold" />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-white/60 tabular-nums leading-none">
                    <span className="truncate">
                      {ascensionEligible
                        ? 'Pantheon Ascension Ready'
                        : nextThreshold
                          ? `Next: ${nextThreshold.nextTitle}`
                          : 'Pantheon Eternal'}
                    </span>
                    <span className="text-[#F5B94A] font-bold shrink-0">
                      {nextThreshold ? `${player.rp} / ${nextThreshold.nextFloor} RP` : `Streak x${player.streak}`}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 shrink-0 flex items-center gap-2 w-full">
                  <button
                    type="button"
                    data-testid="home-play-arena-btn"
                    onClick={() => navigateToWindow({ type: 'arena', mode: '1v1' })}
                    className="apple-cta-green apple-cta-sheen flex-1 min-h-[44px] h-11 rounded-full flex items-center justify-center gap-2 text-[14.5px] font-extrabold tracking-wide cursor-pointer"
                  >
                    <ArenaDuelEmblem className="w-5 h-5 shrink-0" />
                    <span>Play Ranked Arena</span>
                  </button>
                  <button
                    type="button"
                    data-testid="home-practice-arena-btn"
                    onClick={() =>
                      navigateToWindow({
                        type: 'coliseum',
                        mode: '1v1',
                        isPractice: true,
                        practiceDifficulty: 'PASSIVE',
                      })
                    }
                    className="apple-card apple-btn-press relative overflow-hidden shrink-0 min-h-[44px] h-11 px-3.5 rounded-full flex items-center justify-center text-[12px] font-extrabold text-[#FFD479] cursor-pointer"
                  >
                    <LiquidGlassOverlay tone="gold" compact showCaustic={false} roundedClass="rounded-full" />
                    <span className="relative z-10">Practice</span>
                  </button>
                </div>
              </section>

              {/* SCENARIO + LIVING ART 2-COL EQUAL FEATURE ROW (8-Layer Liquid Glass) */}
              <div
                data-fall-panel="true"
                className={`grid grid-cols-2 gap-2.5 shrink-0 ${
                  fallingDash ? 'animate-dash-fall-2 pointer-events-none' : ''
                }`}
              >
                <button
                  type="button"
                  data-testid="home-scenario-card"
                  onClick={() => navigateToWindow({ type: 'scenario' }, { fallOff: true })}
                  className="apple-card apple-tile-tap rounded-[22px] p-3 text-left flex flex-col justify-between gap-2 cursor-pointer h-[104px]"
                  style={{
                    background:
                      'radial-gradient(circle at 20% 22%, rgba(242, 107, 122, 0.28), transparent 60%), linear-gradient(155deg, rgba(56, 32, 44, 0.94) 0%, rgba(22, 16, 28, 0.97) 100%)',
                  }}
                >
                  <LiquidGlassOverlay tone="crimson" compact roundedClass="rounded-[22px]" />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span
                      className="df-mini-well w-9 h-9 rounded-[12px] border border-[#F26B7A]/55 flex items-center justify-center shrink-0"
                    >
                      <QuestsBurningScrollEmblem className="w-5.5 h-5.5" />
                    </span>
                    <span className="df-mini-well apple-pill min-h-[24px] rounded-full px-2.5 text-[10px] font-bold text-[#FFD479] tabular-nums">
                      D{player.scenarioDay}/{player.scenarioTotalDays}
                    </span>
                  </div>
                  <div className="relative z-10 min-w-0">
                    <p className="text-[13.5px] font-semibold text-[#FFF6E9] truncate leading-tight">
                      Scenario &amp; Quests
                    </p>
                    <p className="text-[11px] font-medium text-white/60 truncate mt-0.5 leading-snug">
                      {player.scenarioTitle}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="home-living-art-card"
                  onClick={() => navigateToWindow({ type: 'store' }, { fallOff: true })}
                  className="apple-card apple-tile-tap rounded-[22px] p-3 text-left flex flex-col justify-between gap-2 cursor-pointer h-[104px]"
                  style={{
                    background:
                      'radial-gradient(circle at 20% 22%, rgba(43, 224, 200, 0.26), transparent 60%), linear-gradient(155deg, rgba(28, 48, 52, 0.94) 0%, rgba(20, 17, 29, 0.97) 100%)',
                  }}
                >
                  <LiquidGlassOverlay
                    tone={livingExpiry.active ? 'emerald' : 'cyan'}
                    compact
                    roundedClass="rounded-[22px]"
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span
                      className="df-mini-well w-9 h-9 rounded-[12px] border border-[#2BE0C8]/55 flex items-center justify-center overflow-hidden shrink-0"
                    >
                      <PlayerMascotPortraitSvg
                        rank={player.rank}
                        living={Boolean(player.livingCardArt)}
                        className="w-7.5 h-7.5"
                      />
                    </span>
                    <span
                      className={`apple-pill min-h-[24px] rounded-full px-2.5 text-[10px] font-bold tabular-nums border ${
                        livingExpiry.active
                          ? 'bg-[#143728] border-[#2BD37F]/55 text-[#5BF0A4]'
                          : 'bg-[#3C2914] border-[#F5B94A]/55 text-[#FFD479]'
                      }`}
                    >
                      {livingExpiry.active ? `${livingExpiry.daysLeft}d Active` : '30d Pass'}
                    </span>
                  </div>
                  <div className="relative z-10 min-w-0">
                    <p className="text-[13.5px] font-semibold text-[#FFF6E9] truncate leading-tight">
                      Living Card Art
                    </p>
                    <p className="text-[11px] font-medium text-white/60 truncate mt-0.5 leading-snug">
                      {livingExpiry.active ? 'Motion Active' : 'Unlock in Store'}
                    </p>
                  </div>
                </button>
              </div>

              {/* 5 IDENTICAL QUICK ACTION TILES (Equal Medallion Size + Tap Sheen Sweep) */}
              <section
                data-fall-panel="true"
                aria-label="Quick Actions"
                className={`rpg-contain shrink-0 flex flex-col gap-1.5 pt-0.5 ${
                  fallingDash ? 'animate-dash-fall-3 pointer-events-none' : ''
                }`}
              >
                <div className="grid grid-cols-5 gap-2.5" data-testid="dashboard-quick-actions">
                  {(
                    [
                      {
                        aria: 'Shadow Deck',
                        label: 'Deck',
                        win: { type: 'deck' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #8A5AF0 0%, #5830B2 100%)',
                        tone: 'violet' as const,
                        Icon: ShadowDeckEmblem,
                      },
                      {
                        aria: 'Quests',
                        label: 'Quests',
                        win: { type: 'quests' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #32C0EE 0%, #1672A4 100%)',
                        tone: 'cyan' as const,
                        Icon: QuestsBurningScrollEmblem,
                      },
                      {
                        aria: 'Skills',
                        label: 'Skills',
                        win: { type: 'skills' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #2BD37F 0%, #168E51 100%)',
                        tone: 'emerald' as const,
                        Icon: SkillsConstellationEmblem,
                      },
                      {
                        aria: 'Summon Packs',
                        label: 'Packs',
                        win: { type: 'packs' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #F5B94A 0%, #BD7016 100%)',
                        tone: 'gold' as const,
                        Icon: SummonPackEmblem,
                      },
                      {
                        aria: 'Rivals & Leaderboard',
                        label: 'Rivals',
                        win: { type: 'ladder' } as ActiveWindow,
                        tileBg: 'linear-gradient(160deg, #FF6684 0%, #AE2A46 100%)',
                        tone: 'crimson' as const,
                        Icon: TrophySolidIcon,
                      },
                    ] as const
                  ).map(({ aria, label, win, tileBg, tone, Icon }) => (
                    <button
                      key={label}
                      type="button"
                      data-testid={`quick-action-${label.toLowerCase()}`}
                      aria-label={aria}
                      disabled={fallingDash}
                      onClick={() => navigateToWindow(win, { fallOff: true })}
                      className="apple-tile-tap flex flex-col items-center gap-1.5 group cursor-pointer disabled:pointer-events-none"
                    >
                      <span
                        className="relative overflow-hidden w-full aspect-square max-w-[56px] max-h-[56px] rounded-[18px] border-t border-white/40 border-l border-white/25 border-r border-[#6BCBEF]/25 border-b-2 border-[#0A060E]/85 flex items-center justify-center"
                        style={{
                          background: tileBg,
                          boxShadow:
                            'inset 1px 1.5px 0 rgba(255,246,233,0.34), 2px 4px 0 rgba(10,8,14,0.72)',
                        }}
                      >
                        <LiquidGlassOverlay tone={tone} compact showCaustic={false} roundedClass="rounded-[18px]" />
                        <Icon className="relative z-10 w-7 h-7 text-[#FFF6E9]" />
                      </span>
                      <span className="text-[12px] font-bold text-white/85 group-hover:text-white leading-none">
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

        {/* Stacked Floating Toasts */}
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

        {/* FLOATING LIQUID GLASS CAPSULE BOTTOM DOCK: Base | Arena | Store | Profile */}
        {activeWindow?.type !== 'coliseum' && activeWindow?.type !== 'trial' && (
          <nav
            aria-label="Main navigation"
            className={`${
              activeDock === 'arena' ? 'arena-nav-deep' : 'df-nav-dock'
            } rpg-contain relative h-[60px] shrink-0 mx-3 mb-2.5 rounded-[24px] grid grid-cols-4 items-center px-2 z-45`}
          >
            <LiquidGlassOverlay tone="warm" compact showCaustic={false} roundedClass="rounded-[24px]" />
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
                  className={`apple-btn-press relative z-10 h-12 rounded-[18px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                    active
                      ? 'text-[#FFD479] bg-gradient-to-b from-[#F5B94A]/22 to-[#F5B94A]/8 border-t border-[#FFF6E9]/40 border-x border-[#F5B94A]/28 border-b border-[#6BCBEF]/20'
                      : 'text-[#C4B7D6] hover:text-[#FFF6E9] border border-transparent'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-[2px] w-9 h-[3px] rounded-full bg-gradient-to-r from-[#FFF6E9] via-[#FFD479] to-[#F26B7A]"
                    />
                  )}
                  <span className={active ? 'animate-dock-bounce inline-flex' : 'inline-flex'}>
                    <Icon className="w-[22px] h-[22px]" />
                  </span>
                  <span className={`text-[10.5px] font-bold leading-none ${active ? 'text-[#FFD479]' : ''}`}>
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
