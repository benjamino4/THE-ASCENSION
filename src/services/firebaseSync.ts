import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { PlayerRank, PlayerState } from '../gameState';

// Validation constants synchronized with firebase-blueprint.json & firestore.rules
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const FOIL_PATTERN = /^[a-zA-Z0-9_-]+$/;
const MAX_ID_LEN = 128;
const MAX_USERNAME_LEN = 64;
const MAX_FOIL_LEN = 32;
const MAX_EMAIL_LEN = 254;
const MAX_DISPLAY_NAME_LEN = 100;
const VALID_RANKS: readonly PlayerRank[] = ['E', 'D', 'C', 'B', 'A', 'S', 'ASCENDED'];

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, MAX_ID_LEN);
  return cleaned && ID_PATTERN.test(cleaned) ? cleaned : 'invalid-id';
}

function sanitizeUsername(raw: string): string {
  const trimmed = raw.trim().slice(0, MAX_USERNAME_LEN);
  return trimmed.length >= 1 ? trimmed : '@Hunter';
}

function sanitizeRank(rank: PlayerRank): PlayerRank {
  return VALID_RANKS.includes(rank) ? rank : 'E';
}

function sanitizeFoil(foil: string): string {
  const trimmed = foil.trim().slice(0, MAX_FOIL_LEN);
  return trimmed.length >= 1 && FOIL_PATTERN.test(trimmed) ? trimmed : 'obsidian-glare';
}

function clampNonNeg(val: number, maxVal: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(maxVal, Math.floor(val));
}

export interface CloudLeaderboardRecord {
  uid: string;
  username: string;
  rank: PlayerRank;
  rp: number;
  wins: number;
  losses: number;
  streak: number;
  seasonNumber: number;
}

export async function syncPlayerProfileToFirestore(
  user: User,
  player: PlayerState,
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== user.uid || !user.emailVerified) {
    return;
  }

  const uid = sanitizeId(user.uid);
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  const mutableFields = {
    username: sanitizeUsername(player.username),
    rank: sanitizeRank(player.rank),
    rp: clampNonNeg(player.rp, 1_000_000),
    peakRank: sanitizeRank(player.peakRank),
    peakRp: clampNonNeg(player.peakRp, 1_000_000),
    wins: clampNonNeg(player.wins, 1_000_000),
    losses: clampNonNeg(player.losses, 1_000_000),
    streak: clampNonNeg(player.streak, 100_000),
    cores: clampNonNeg(player.cores, 100_000_000),
    insight: clampNonNeg(player.insight, 100),
    maxInsight: clampNonNeg(player.maxInsight, 100),
    seasonNumber: clampNonNeg(player.seasonNumber, 10_000),
    seasonDay: clampNonNeg(player.seasonDay, 3_650),
    equippedFoil: sanitizeFoil(player.equippedFoil),
    scanlinesEnabled: Boolean(player.scanlinesEnabled),
    particlesEnabled: Boolean(player.particlesEnabled),
  };

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(userRef, {
        uid,
        ...mutableFields,
        role: 'player',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  } else {
    try {
      await updateDoc(userRef, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  // Strictly isolated PII subcollection (/users/{uid}/private/info)
  if (user.email && user.email.length >= 3) {
    const privatePath = `users/${uid}/private/info`;
    const privateRef = doc(db, 'users', uid, 'private', 'info');
    const safeEmail = user.email.trim().slice(0, MAX_EMAIL_LEN);
    const safeDisplayName = (user.displayName || mutableFields.username).trim().slice(0, MAX_DISPLAY_NAME_LEN) || 'Hunter';

    try {
      const privSnap = await getDoc(privateRef);
      if (!privSnap.exists()) {
        await setDoc(privateRef, {
          uid,
          email: safeEmail,
          displayName: safeDisplayName,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(privateRef, {
          email: safeEmail,
          displayName: safeDisplayName,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }

  // Public S-Rank / Seasonal Leaderboard snapshot (zero PII)
  const leaderboardPath = `leaderboard/${uid}`;
  const leaderboardRef = doc(db, 'leaderboard', uid);
  const leaderboardPayload = {
    uid,
    username: mutableFields.username,
    rank: mutableFields.rank,
    rp: mutableFields.rp,
    wins: mutableFields.wins,
    losses: mutableFields.losses,
    streak: mutableFields.streak,
    seasonNumber: mutableFields.seasonNumber,
    updatedAt: serverTimestamp(),
  };

  try {
    const lbSnap = await getDoc(leaderboardRef);
    if (!lbSnap.exists()) {
      await setDoc(leaderboardRef, leaderboardPayload);
    } else {
      await updateDoc(leaderboardRef, {
        username: leaderboardPayload.username,
        rank: leaderboardPayload.rank,
        rp: leaderboardPayload.rp,
        wins: leaderboardPayload.wins,
        losses: leaderboardPayload.losses,
        streak: leaderboardPayload.streak,
        seasonNumber: leaderboardPayload.seasonNumber,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, leaderboardPath);
  }
}

export async function fetchCloudLeaderboard(maxEntries = 25): Promise<CloudLeaderboardRecord[]> {
  if (!auth.currentUser) return [];
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      orderBy('rp', 'desc'),
      limit(Math.min(50, Math.max(1, maxEntries))),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        username: String(data.username ?? '@Hunter'),
        rank: sanitizeRank((data.rank as PlayerRank) ?? 'E'),
        rp: Number(data.rp ?? 0),
        wins: Number(data.wins ?? 0),
        losses: Number(data.losses ?? 0),
        streak: Number(data.streak ?? 0),
        seasonNumber: Number(data.seasonNumber ?? 1),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
