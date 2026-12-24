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
  setHapticPolicy,
  triggerHaptic,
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
  Coins,
  Flame,
  Gem,
  Home,
  Layers,
  Mail,
  Package,
  ScrollText,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Swords,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { PlayerMascotPortraitSvg } from './icons';
import { TappingHandLoader } from './components/TappingHandLoader';
import {
  CrimsonGateIllustration,
  LivingCardFanIllustration,
  MonarchSilhouetteArtwork,
  SculptedRankCrestSvg,
} from './components/DashboardArtwork';
import { ActiveSystemWindowHost, RankUpEvolutionOverlay } from './components/SubViews';
import { MailboxOverlay } from './components/MailboxOverlay';
import {
  StackedToastHost,
  inferToastPayload,
  type NoticeInput,
  type StackedToastEntry,
} from './components/StackedToastHost';
import type { LiveFeedItem } from './components/LiveFeedPanel';
import { useWsStatus, wsClient } from './wsClient';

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
  const [liveFeedOpen, setLiveFeedOpen] = useState(false);
  const [clashRevealActive, setClashRevealActive] = useState(false);
  const [profileScrolled, setProfileScrolled] = useState(false);
  const wsStatus = useWsStatus();

  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const fallTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef(0);
  const seenUnreadMailIdsRef = useRef<Set<string>>(new Set());
  const localMutationSeqRef = useRef(0);
  const livingTiltRef = useRef<HTMLDivElement | null>(null);
  const apiConfigured = isAwsBackendConfigured();

  const handleLivingTiltMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const el = livingTiltRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const rx = Math.max(-8, Math.min(8, -ny * 8));
    const ry = Math.max(-8, Math.min(8, nx * 8));
    el.style.transition = 'transform 60ms ease-out';
    el.style.transform = `perspective(500px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  }, []);

  const handleLivingTiltReset = useCallback(() => {
    const el = livingTiltRef.current;
    if (!el) return;
    el.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = 'perspective(500px) rotateX(0deg) rotateY(0deg)';
  }, []);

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
      if (nextType !== 'status') {
        setProfileScrolled(false);
      }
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
    const isLiteMode = applyPerfModeAttributes(player.performanceMode ?? 'auto');
    setHapticPolicy({ isLiteMode });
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
  const rpRatio = nextThreshold ? Math.max(0.02, Math.min(1, nextThreshold.progressRatio)) : 1;
  const scenarioRatio = Math.max(
    0.04,
    Math.min(1, player.scenarioDay / Math.max(1, player.scenarioTotalDays)),
  );
  const ascensionEligible = isPlayerAscensionEligible(player);
  const activeDock = getActiveDockTab(activeWindow);
  const isWindowOpen = activeWindow !== null;
  const hideBottomNav =
    activeWindow?.type === 'coliseum' ||
    activeWindow?.type === 'trial' ||
    (activeWindow?.type === 'arena' && clashRevealActive);
  const totalGames = Math.max(0, player.wins + player.losses);
  const winRatePct = totalGames > 0 ? Math.round((player.wins / totalGames) * 100) : 0;
  const seasonDaysLeft = Math.max(0, player.seasonTotalDays - player.seasonDay);
  const hasClaimableQuest = player.scenarioDay <= player.scenarioTotalDays;
  const hasAvailablePack = player.cores >= 40;
  const livingExpiry = formatLivingArtExpiry(player.livingCardArtExpiresAt);
  const hudAvatar = sanitizeTelegramPhotoUrl(player.avatarUrl) ?? getTelegramPhotoUrl();
  const wsDotColor =
    wsStatus.pollingFallbackActive && wsStatus.fallbackHealthy
      ? '#f5c451'
      : wsStatus.status === 'connected'
        ? wsStatus.rttMs !== null && wsStatus.rttMs >= 150
          ? '#f5c451'
          : '#30d158'
        : wsStatus.status === 'reconnecting' ||
            wsStatus.status === 'connecting' ||
            wsStatus.status === 'high_latency'
          ? '#f5c451'
          : '#ef4444';
  const wsStatusLabel =
    wsStatus.pollingFallbackActive && wsStatus.fallbackHealthy
      ? 'Fallback'
      : wsStatus.status === 'connected'
        ? wsStatus.rttMs !== null
          ? `Live · ${wsStatus.rttMs}ms`
          : 'Live'
        : wsStatus.status === 'reconnecting' ||
            wsStatus.status === 'connecting' ||
            wsStatus.status === 'high_latency'
          ? 'Connecting'
          : 'Offline';

  return (
    <div
      className="fixed inset-0 h-[100dvh] w-screen flex flex-col overflow-hidden bg-[#000000] text-[#ffffff]"
      data-testid="locked-shell"
    >
      <div className="w-full max-w-[430px] h-full mx-auto flex flex-col overflow-hidden relative bg-[#000000] md:border-x md:border-white/[0.08]">
        {authBootReady && !isWindowOpen && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden z-0"
          >
            {/* Rich champagne-gold orb behind the Ranked Arena Hero card */}
            <div
              className="absolute -top-[24px] -right-[72px] w-[320px] h-[320px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(245, 196, 81, 0.34) 0%, rgba(245, 196, 81, 0.11) 40%, transparent 72%)',
              }}
            />
            {/* Subtle electric-emerald orb refracting behind lower-right Hero edge */}
            <div
              className="absolute top-[128px] -right-[48px] w-[240px] h-[240px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(16, 185, 129, 0.24) 0%, rgba(16, 185, 129, 0.08) 44%, transparent 72%)',
              }}
            />
            {/* Deeper ruby-crimson orb behind the Scenario & Quests card */}
            <div
              className="absolute bottom-[132px] -left-[58px] w-[270px] h-[270px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(244, 63, 94, 0.3) 0%, rgba(244, 63, 94, 0.1) 42%, transparent 72%)',
              }}
            />
            {/* Arcane violet-and-cyan backlight orb behind Living Card Art & floating nav capsule */}
            <div
              className="absolute bottom-[98px] -right-[52px] w-[280px] h-[280px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle at 42% 45%, rgba(139, 92, 246, 0.3) 0%, rgba(56, 189, 248, 0.16) 38%, transparent 72%)',
              }}
            />
          </div>
        )}
        {!authBootReady ? (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4 px-6 text-center bg-[#000000]">
            <TappingHandLoader scale={0.9} label="Synchronizing Arsenal" />
            <p className="text-[12px] font-semibold tracking-[0.12em] uppercase text-[#f5c451]">
              Synchronizing Arsenal
            </p>
          </div>
        ) : !isWindowOpen ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative z-10 bg-transparent">
            {/* 1) COMPACT TOP HEADER (OLED black + liquid glass pills + subtle connection dot) */}
            <header
              data-fall-panel="true"
              className={`shrink-0 px-4 pt-3 pb-2 flex items-center justify-between gap-2 z-20 relative ${
                fallingDash ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  data-testid="hud-profile-btn"
                  onClick={() => navigateToWindow({ type: 'status' })}
                  aria-label={`Open Profile (${player.username})`}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer active:opacity-80 transition-opacity"
                >
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-[#1c1c1f] border border-white/[0.14] shrink-0 flex items-center justify-center">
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
                        className="w-8 h-8"
                      />
                    </div>
                  </div>
                  <div className="min-w-0 flex flex-col">
                    <span
                      title={player.username}
                      className="text-[15px] font-semibold tracking-[-0.01em] text-white truncate leading-tight"
                    >
                      {player.username}
                    </span>
                    <span className="text-[12px] font-medium text-[#8e8e93] truncate leading-tight">
                      {rankInfo.title}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="ws-latency-pill"
                  data-ws-status={wsStatus.status}
                  data-polling-fallback={
                    wsStatus.pollingFallbackActive && wsStatus.fallbackHealthy ? 'true' : 'false'
                  }
                  aria-label={`Connection: ${wsStatusLabel}. Tap for live feed.`}
                  aria-expanded={liveFeedOpen}
                  onClick={() => setLiveFeedOpen((v) => !v)}
                  className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 cursor-pointer active:opacity-70"
                >
                  <span
                    className="w-[7px] h-[7px] rounded-full"
                    style={{ backgroundColor: wsDotColor }}
                  />
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="currency-core-btn"
                  aria-label={`${player.cores} Coins`}
                  onClick={() => {
                    setCoinTapKey((k) => k + 1);
                    flashNotice({
                      title: `${player.cores} Cores`,
                      subtitle: 'Treasury Balance · Packs & Upgrades',
                      kind: 'coin',
                    });
                  }}
                  className="liquid-glass-pill rounded-full h-8 px-2.5 inline-flex items-center gap-1.5 cursor-pointer transition-transform duration-100 active:scale-95"
                >
                  <Coins className="w-3.5 h-3.5 text-[#f5c451] shrink-0" strokeWidth={1.75} />
                  <span className="text-[12px] font-semibold text-white tabular-nums leading-none">
                    {player.cores}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="currency-gem-btn"
                  aria-label={`${player.watchers} Gems`}
                  onClick={() => navigateToWindow({ type: 'store' })}
                  className="liquid-glass-pill rounded-full h-8 px-2.5 inline-flex items-center gap-1.5 cursor-pointer transition-transform duration-100 active:scale-95"
                >
                  <Gem className="w-3.5 h-3.5 text-[#e5e5ea] shrink-0" strokeWidth={1.75} />
                  <span className="text-[12px] font-semibold text-white tabular-nums leading-none">
                    {player.watchers}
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
                  className="liquid-glass-pill rounded-full relative w-8 h-8 inline-flex items-center justify-center text-[#e5e5ea] cursor-pointer transition-transform duration-100 active:scale-95"
                >
                  <Mail className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {mailboxUnreadCount > 0 && (
                    <span
                      data-testid="mailbox-unread-badge"
                      className="absolute top-[5px] right-[5px] w-2 h-2 rounded-full bg-[#ef4444]"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigateToWindow({ type: 'settings' })}
                  aria-label="Settings"
                  className="liquid-glass-pill rounded-full w-8 h-8 inline-flex items-center justify-center text-[#8e8e93] cursor-pointer transition-transform duration-100 active:scale-95"
                >
                  <Settings className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>

              {liveFeedOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close Live Feed"
                    onClick={() => setLiveFeedOpen(false)}
                    className="fixed inset-0 z-20 cursor-default"
                  />
                  <div
                    role="region"
                    aria-label="Realm Live Feed"
                    data-testid="live-feed-panel"
                    data-scrollable="true"
                    className="liquid-glass rounded-[20px] absolute left-4 right-4 top-[56px] z-30 max-h-[220px] overflow-y-auto p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: wsDotColor }}
                        />
                        <span className="text-[12px] font-semibold text-white tabular-nums truncate">
                          {wsStatusLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLiveFeedOpen(false)}
                        aria-label="Close"
                        className="w-6 h-6 rounded-full bg-[#242428] flex items-center justify-center text-[#8e8e93] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                    {liveFeedItems.length === 0 ? (
                      <p className="text-[12px] text-[#8e8e93] py-1">No recent realm activity.</p>
                    ) : (
                      liveFeedItems.slice(0, 8).map((item) => (
                        <div
                          key={item.id}
                          className="py-1.5 border-b border-white/[0.06] last:border-b-0 flex flex-col gap-0.5"
                        >
                          <span className="text-[12px] font-medium text-white leading-snug">
                            {item.message}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </header>

            {/* 2) DASHBOARD CONTENT (True OLED, tight balanced rhythm, 0 blur, 0 idle animations) */}
            <main className="flex-1 min-h-0 overflow-hidden px-4 pb-3 pt-1 flex flex-col justify-end gap-2.5 z-10 relative">
              {/* FLAGSHIP HERO CARD (border-radius: 22px, layered monarch knight SVG + sculpted crest) */}
              <section
                data-fall-panel="true"
                aria-label="Ranked Arena"
                className="liquid-glass rounded-[22px] relative overflow-hidden p-5 flex flex-col justify-between gap-3 flex-[1.2] min-h-[232px] max-h-[350px]"
              >
                {/* Dramatic layered armored monarch warrior silhouette holding champagne-gold blade */}
                <MonarchSilhouetteArtwork className="absolute right-0 top-0 bottom-0 h-full w-[70%]" />

                {/* Sleek Season Countdown glass pill */}
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSeasonOpen((v) => !v);
                  }}
                  aria-label={`Season ${player.seasonNumber}, ${seasonDaysLeft} days remaining`}
                  className="liquid-glass-pill rounded-full absolute top-4 right-4 z-20 px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.04em] text-[#e5e5ea] tabular-nums inline-flex items-center gap-1 cursor-pointer transition-transform duration-100 active:scale-95"
                >
                  <span>S{player.seasonNumber}</span>
                  <span className="text-[#8e8e93]" aria-hidden="true">•</span>
                  <span className="text-[#f5c451]">{seasonDaysLeft}D</span>
                </button>

                <div className="relative z-10 flex flex-col gap-1.5 max-w-[74%]">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#f5c451] leading-none">
                    1v1 Ranked Coliseum
                  </span>
                  <h1 className="text-[28px] font-bold tracking-[-0.025em] text-white leading-tight">
                    Ranked Arena
                  </h1>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-medium text-[#a1a1aa] tabular-nums whitespace-nowrap">
                      {player.wins}W · {player.losses}L · {winRatePct}%
                    </span>
                    {player.streak > 0 && (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold tabular-nums whitespace-nowrap border border-[#10b981]/35 text-[#fde68a]"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(16, 185, 129, 0.22) 0%, rgba(245, 196, 81, 0.18) 100%)',
                        }}
                      >
                        <Flame className="w-3 h-3 text-[#f5c451] shrink-0" strokeWidth={2.2} />
                        <span>{player.streak} Streak</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="relative z-10 flex flex-col gap-3">
                  <button
                    type="button"
                    data-testid="season-pill-btn"
                    aria-expanded={seasonOpen}
                    onClick={() => setSeasonOpen((v) => !v)}
                    className="flex items-center gap-3.5 text-left cursor-pointer active:opacity-80 transition-opacity"
                  >
                    {/* Multi-layered sculpted metallic bevel shield rank crest */}
                    <SculptedRankCrestSvg rank={player.rank} className="w-12 h-[54px] shrink-0" />

                    <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 text-[15px] font-semibold text-white leading-tight truncate">
                        <span
                          aria-hidden="true"
                          className="animate-dash-dot-pulse w-2 h-2 rounded-full bg-[#10b981] shrink-0"
                        />
                        <span data-testid="hud-rank-pill" className="truncate">
                          {rankInfo.title}
                        </span>
                        <span className="text-[#8e8e93]" aria-hidden="true">•</span>
                        <span
                          data-testid="hud-rp-pill"
                          className="text-[#f5c451] tabular-nums shrink-0"
                        >
                          {nextThreshold
                            ? `${player.rp} / ${nextThreshold.nextFloor} RP`
                            : `${player.rp} RP`}
                        </span>
                      </div>
                      <span className="text-[12px] font-medium text-[#a1a1aa] tabular-nums truncate leading-tight">
                        {ascensionEligible
                          ? 'Pantheon Ascension Ready'
                          : nextThreshold
                            ? `Next: ${nextThreshold.nextTitle} · S${player.seasonNumber} D${player.seasonDay}`
                            : `Pantheon Eternal · Streak ${player.streak}`}
                      </span>
                    </div>
                  </button>

                  {/* Gold-to-emerald RP progress bar with crisp bright leading tip (transform: scaleX only) */}
                  <div className="relative h-[6px] w-full rounded-full bg-[#242428] overflow-visible">
                    <div className="h-full w-full rounded-full overflow-hidden">
                      <div
                        className="h-full w-full rounded-full"
                        style={{
                          background: 'linear-gradient(90deg, #f5c451 0%, #eab308 55%, #10b981 100%)',
                          transformOrigin: 'left center',
                          transform: `scaleX(${rpRatio})`,
                          transition: 'transform 220ms ease-out',
                        }}
                      />
                    </div>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 w-2.5 h-2.5 rounded-full bg-[#ecfdf5] border border-[#10b981]"
                      style={{
                        left: `${Math.max(2, Math.min(100, rpRatio * 100))}%`,
                        transform: 'translate(-60%, -50%)',
                      }}
                    />
                  </div>
                </div>

                <div className="relative z-10 flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    data-testid="home-play-arena-btn"
                    onClick={() => {
                      triggerHaptic('medium');
                      navigateToWindow({ type: 'arena', mode: '1v1' });
                    }}
                    className="btn-apple-primary btn-play-shimmer flex-1 h-[48px] px-5 text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-transform duration-100 active:scale-95"
                  >
                    <Swords className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span>Play Ranked</span>
                  </button>
                  <button
                    type="button"
                    data-testid="home-practice-arena-btn"
                    onClick={() => {
                      triggerHaptic('light');
                      navigateToWindow({
                        type: 'coliseum',
                        mode: '1v1',
                        isPractice: true,
                        practiceDifficulty: 'PASSIVE',
                      });
                    }}
                    className="liquid-glass-pill-gold rounded-full h-[48px] px-5 text-[14px] font-semibold inline-flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0 transition-transform duration-100 active:scale-95"
                  >
                    Practice
                  </button>
                </div>
              </section>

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
                    className="liquid-glass rounded-[20px] relative z-30 p-3.5 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#f5c451] tabular-nums">
                        Season {player.seasonNumber} · Day {player.seasonDay}/{player.seasonTotalDays}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSeasonOpen(false)}
                        aria-label="Dismiss Season Details"
                        className="w-6 h-6 rounded-full bg-[#242428] flex items-center justify-center text-[#8e8e93] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[12px] text-[#8e8e93] tabular-nums">
                      <span>{player.ladderRank}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSeasonOpen(false);
                          navigateToWindow({ type: 'ladder' });
                        }}
                        className="text-[12px] font-semibold text-white cursor-pointer"
                      >
                        View Ladder
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* 2-COLUMN FEATURE ROW (border-radius: 20px, pure layered SVG artwork) */}
              <div
                data-fall-panel="true"
                className="grid grid-cols-2 gap-2.5 flex-1 min-h-[176px] max-h-[236px]"
              >
                <button
                  type="button"
                  data-testid="home-scenario-card"
                  onClick={() => navigateToWindow({ type: 'scenario' }, { fallOff: true })}
                  className="liquid-glass rounded-[20px] relative px-3 pt-2.5 pb-3.5 flex flex-col justify-between items-center text-center cursor-pointer overflow-hidden transition-transform duration-100 active:scale-95"
                >
                  <span className="absolute top-2.5 right-3 z-10 text-[11px] font-medium text-[#fecdd3] tabular-nums">
                    D{player.scenarioDay}/{player.scenarioTotalDays}
                  </span>

                  {/* Towering obsidian fortress gate with glowing ruby-crimson runes & embers */}
                  <div className="w-full flex-1 min-h-0 flex items-center justify-center pt-1 pb-1">
                    <CrimsonGateIllustration className="w-full h-full max-h-[112px]" />
                  </div>

                  <div className="relative z-10 w-full flex flex-col gap-1.5 min-w-0">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-white truncate leading-tight">
                        Scenario &amp; Quests
                      </p>
                      <p className="text-[12px] font-medium text-[#a1a1aa] truncate mt-0.5 leading-tight">
                        {player.scenarioTitle}
                      </p>
                    </div>
                    <div className="h-[4px] w-full rounded-full bg-[#242428] overflow-hidden">
                      <div
                        className="h-full w-full rounded-full"
                        style={{
                          background: 'linear-gradient(90deg, #be123c 0%, #f43f5e 68%, #fda4af 100%)',
                          transformOrigin: 'left center',
                          transform: `scaleX(${scenarioRatio})`,
                        }}
                      />
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="home-living-art-card"
                  onPointerMove={handleLivingTiltMove}
                  onPointerLeave={handleLivingTiltReset}
                  onPointerUp={handleLivingTiltReset}
                  onPointerCancel={handleLivingTiltReset}
                  onClick={() => {
                    triggerHaptic('light');
                    navigateToWindow({ type: 'store' }, { fallOff: true });
                  }}
                  className="liquid-glass rounded-[20px] relative px-3 pt-2.5 pb-3.5 flex flex-col justify-between items-center text-center cursor-pointer overflow-hidden transition-transform duration-100 active:scale-95"
                >
                  <span className="absolute top-2.5 right-2.5 z-10 rounded-full px-2 py-0.5 bg-[#242428] border border-[#f5c451]/30 text-[10px] font-semibold text-[#f5c451] inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#f5c451] shrink-0"
                      aria-hidden="true"
                    />
                    {livingExpiry.active ? 'Active' : 'Pass'}
                  </span>

                  {/* Interactive 3D-tilting 3-card fanned showcase */}
                  <div
                    ref={livingTiltRef}
                    className="w-full flex-1 min-h-0 flex items-center justify-center pt-1 pb-1"
                    style={{
                      willChange: 'transform',
                      transform: 'perspective(500px) rotateX(0deg) rotateY(0deg)',
                    }}
                  >
                    <LivingCardFanIllustration
                      living={Boolean(player.livingCardArt)}
                      className="w-full h-full max-h-[112px]"
                    />
                  </div>

                  <div className="relative z-10 w-full min-w-0">
                    <p className="text-[14px] font-semibold text-white truncate leading-tight">
                      Living Card Art
                    </p>
                    <p className="text-[12px] font-medium text-[#8e8e93] truncate mt-0.5 tabular-nums leading-tight">
                      {livingExpiry.active
                        ? `${livingExpiry.daysLeft}d remaining`
                        : 'Unlock in Store'}
                    </p>
                  </div>
                </button>
              </div>

              {/* 5-TILE ACTION ROW (border-radius: 16px, 22px crisp silver-white icons + top highlight) */}
              <section
                data-fall-panel="true"
                aria-label="Quick Actions"
                className="shrink-0 flex flex-col gap-2"
              >
                <div className="grid grid-cols-5 gap-2" data-testid="dashboard-quick-actions">
                  {(
                    [
                      {
                        aria: 'Shadow Deck',
                        label: 'Deck',
                        win: { type: 'deck' } as ActiveWindow,
                        Icon: Layers,
                        iconColor: '#f5c451',
                        glow: 'radial-gradient(circle at 50% 34%, rgba(245, 196, 81, 0.24) 0%, transparent 66%)',
                      },
                      {
                        aria: 'Quests',
                        label: 'Quests',
                        win: { type: 'quests' } as ActiveWindow,
                        Icon: ScrollText,
                        iconColor: '#fb7185',
                        glow: 'radial-gradient(circle at 50% 34%, rgba(244, 63, 94, 0.24) 0%, transparent 66%)',
                        pip: hasClaimableQuest ? 'emerald' : null,
                      },
                      {
                        aria: 'Skills & Slots',
                        label: 'Slots',
                        win: { type: 'skills' } as ActiveWindow,
                        Icon: SlidersHorizontal,
                        iconColor: '#38bdf8',
                        glow: 'radial-gradient(circle at 50% 34%, rgba(56, 189, 248, 0.24) 0%, transparent 66%)',
                        pip: null,
                      },
                      {
                        aria: 'Summon Packs',
                        label: 'Packs',
                        win: { type: 'packs' } as ActiveWindow,
                        Icon: Package,
                        iconColor: '#c084fc',
                        glow: 'radial-gradient(circle at 50% 34%, rgba(139, 92, 246, 0.26) 0%, transparent 66%)',
                        pip: hasAvailablePack ? 'gold' : null,
                      },
                      {
                        aria: 'Rivals & Leaderboard',
                        label: 'Rivals',
                        win: { type: 'ladder' } as ActiveWindow,
                        Icon: Trophy,
                        iconColor: '#34d399',
                        glow: 'radial-gradient(circle at 50% 34%, rgba(16, 185, 129, 0.24) 0%, transparent 66%)',
                        pip: null,
                      },
                    ] as const
                  ).map(({ aria, label, win, Icon, iconColor, glow, ...rest }) => {
                    const pip = 'pip' in rest ? rest.pip : null;
                    return (
                      <button
                        key={label}
                        type="button"
                        data-testid={`quick-action-${label.toLowerCase()}`}
                        aria-label={pip ? `${aria} (reward available)` : aria}
                        disabled={fallingDash}
                        onClick={() => {
                          triggerHaptic('light');
                          navigateToWindow(win, { fallOff: true });
                        }}
                        className="liquid-glass-pill rounded-[16px] relative overflow-hidden h-[72px] flex flex-col items-center justify-center gap-1.5 cursor-pointer disabled:pointer-events-none transition-transform duration-100 active:scale-95"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{ background: glow }}
                        />
                        {pip && (
                          <span
                            aria-hidden="true"
                            data-testid={`${label.toLowerCase()}-pip`}
                            className={`absolute top-2 right-2 z-20 w-2.5 h-2.5 rounded-full flex items-center justify-center animate-dash-dot-pulse ${
                              pip === 'emerald' ? 'bg-[#10b981]/35' : 'bg-[#f5c451]/35'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                pip === 'emerald' ? 'bg-[#34d399]' : 'bg-[#fde68a]'
                              }`}
                            />
                          </span>
                        )}
                        <Icon
                          className="relative z-10 w-[22px] h-[22px]"
                          style={{ color: iconColor }}
                          strokeWidth={1.7}
                        />
                        <span className="relative z-10 text-[11px] font-medium text-[#e2e8f0] leading-none">
                          {label}
                        </span>
                      </button>
                    );
                  })}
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
                    className="self-center text-[11px] font-medium text-[#8e8e93] cursor-pointer"
                  >
                    Local Preview · Tap for details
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
              onClashRevealChange={setClashRevealActive}
              onProfileScrollChange={setProfileScrolled}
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

        {/* FLOATING APPLE LIQUID GLASS 4-TAB DOCK: Home | Arena | Store | Profile (zero backdrop-blur) */}
        {!hideBottomNav && (() => {
          const dockTabs = [
            { id: 'base', label: 'Home', Icon: Home, win: null },
            {
              id: 'arena',
              label: 'Arena',
              Icon: Swords,
              win: { type: 'arena' } as ActiveWindow,
            },
            {
              id: 'store',
              label: 'Store',
              Icon: ShoppingBag,
              win: { type: 'store' } as ActiveWindow,
            },
            {
              id: 'profile',
              label: 'Profile',
              Icon: User,
              win: { type: 'status' } as ActiveWindow,
            },
          ] as const;
          const activeDockIdx = Math.max(
            0,
            dockTabs.findIndex((t) => t.id === activeDock),
          );
          return (
            <div className="shrink-0 relative z-45 px-3 pt-1 pb-[max(10px,env(safe-area-inset-bottom))] bg-transparent">
              <nav
                aria-label="Main navigation"
                data-scrolled={profileScrolled ? 'true' : 'false'}
                className="relative overflow-hidden h-[60px] grid grid-cols-4 items-center px-1.5"
                style={{
                  backgroundColor: 'rgba(18, 18, 24, 0.88)',
                  backgroundImage:
                    'linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 44%, rgba(0,0,0,0.28) 100%)',
                  border: '1px solid rgba(255, 255, 255, 0.09)',
                  borderTopColor: 'rgba(255, 255, 255, 0.24)',
                  borderLeftColor: 'rgba(255, 255, 255, 0.14)',
                  borderBottomColor: 'rgba(0, 0, 0, 0.55)',
                  borderRadius: '999px',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.18), 0 10px 24px rgba(0,0,0,0.58)',
                }}
              >
                {/* Scroll-Reactive Optical Border Brightness (opacity-only 150ms, ZERO blur) */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[999px] border border-white/30"
                  style={{
                    opacity: profileScrolled ? 0.52 : 0.14,
                    transition: 'opacity 150ms ease-out',
                  }}
                />

                {/* 1px Prismatic Top Rim (scroll-reactive opacity) */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-5 right-5 h-[1px]"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.55) 26%, rgba(245,208,97,0.52) 50%, rgba(107,203,239,0.42) 74%, transparent 100%)',
                    opacity: profileScrolled ? 0.88 : 0.45,
                    transition: 'opacity 150ms ease-out',
                  }}
                />

                {/* Sliding Fluid Liquid-Droplet Meniscus Indicator (translateX only, 320ms spring) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[6px] left-1.5 right-1.5 flex items-center"
                >
                  <div
                    className="w-1/4 h-full px-0.5 will-change-transform"
                    style={{
                      transform: `translateX(${activeDockIdx * 100}%)`,
                      transition: 'transform 320ms cubic-bezier(0.32, 0.72, 0, 1)',
                    }}
                  >
                    <div
                      className="relative w-full h-full rounded-full overflow-hidden"
                      style={{
                        background:
                          'radial-gradient(ellipse 85% 70% at 50% 35%, rgba(245,208,97,0.20) 0%, rgba(255,255,255,0.08) 65%, rgba(255,255,255,0.03) 100%)',
                        border: '1px solid rgba(255,255,255,0.16)',
                        borderTopColor: 'rgba(255,255,255,0.34)',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.24)',
                      }}
                    >
                      <span
                        className="absolute bottom-[2px] left-1/2 -translate-x-1/2 w-7 h-[1.5px] rounded-full"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, #F5D061 50%, transparent 100%)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {dockTabs.map(({ id, label, Icon, win }) => {
                  const active = activeDock === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-testid={`dock-${id}`}
                      aria-label={label}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        triggerHaptic('soft');
                        navigateToWindow(win);
                      }}
                      className="apple-glass-press relative z-10 h-11 mx-0.5 flex flex-col items-center justify-center gap-0.5 rounded-full outline-none focus-visible:ring-1 focus-visible:ring-white/50 cursor-pointer"
                      style={{
                        color: active ? '#F5D061' : 'rgba(229, 229, 234, 0.56)',
                      }}
                    >
                      <span
                        key={active ? `active-icon-${id}` : `idle-icon-${id}`}
                        className={active ? 'animate-dock-icon-bounce inline-flex' : 'inline-flex'}
                      >
                        <Icon
                          className="w-[19px] h-[19px]"
                          style={{ color: active ? '#F5D061' : 'rgba(229, 229, 234, 0.56)' }}
                          strokeWidth={active ? 2.1 : 1.6}
                        />
                      </span>
                      <span
                        className="text-[10.5px] font-semibold leading-none tracking-[-0.01em]"
                        style={{ color: active ? '#F5D061' : 'rgba(229, 229, 234, 0.56)' }}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
