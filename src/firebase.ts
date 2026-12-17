import { initializeApp } from 'firebase/app';
import {
  User,
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  collection,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { LeaderboardEntry, PlayerProgress } from './game/types';
import { countTotalStars, getSeasonTier } from './game/rules';
import { sanitizeProgress } from './game/storage';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  GET = 'get',
  LIST = 'list',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      providerInfo:
        user?.providerData.map((p) => ({
          providerId: p.providerId,
          displayName: p.displayName,
          email: p.email,
          photoUrl: p.photoURL,
        })) ?? [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutCloud(): Promise<void> {
  await signOut(auth);
}

export async function saveProgressToCloud(uid: string, rawProgress: PlayerProgress): Promise<void> {
  const progress = sanitizeProgress(rawProgress);
  const path = `cloudSaves/${uid}`;
  const docRef = doc(db, 'cloudSaves', uid);
  try {
    const existingSnap = await getDoc(docRef);
    const existingCreatedAt = existingSnap.exists() ? existingSnap.data().createdAt : null;

    const payload = {
      ownerId: uid,
      coins: Math.min(10000000, Math.max(0, Math.floor(progress.coins))),
      credits: Math.min(1000000, Math.max(0, Math.floor(progress.credits))),
      vipPass: progress.vipPass,
      seasonXp: Math.min(100000, Math.max(0, Math.floor(progress.seasonXp))),
      seasonPremiumUnlocked: Boolean(progress.seasonPremiumUnlocked),
      highestUnlockedLevel: Math.min(500, Math.max(1, Math.floor(progress.highestUnlockedLevel))),
      freePlayAllLevels: Boolean(progress.freePlayAllLevels),
      selectedDifficulty: progress.selectedDifficulty,
      language: progress.language,
      muted: Boolean(progress.muted),
      equippedTheme: progress.equippedTheme,
      equippedArrowStyle: progress.equippedArrowStyle,
      equippedTrail: progress.equippedTrail,
      ownedPremiumFeatures: progress.ownedPremiumFeatures.slice(0, 10),
      ownedGear: progress.ownedGear.slice(0, 10),
      equippedGear: progress.equippedGear.slice(0, 10),
      ownedThemes: progress.ownedThemes.slice(0, 10),
      ownedArrowStyles: progress.ownedArrowStyles.slice(0, 10),
      ownedTrails: progress.ownedTrails.slice(0, 10),
      seenTips: progress.seenTips.slice(0, 10),
      claimedAchievements: progress.claimedAchievements.slice(0, 30),
      claimedSeasonFree: progress.claimedSeasonFree.slice(0, 20),
      claimedSeasonPremium: progress.claimedSeasonPremium.slice(0, 20),
      consumables: progress.consumables,
      completed: progress.completed,
      stats: {
        totalArrowsFreed: progress.stats.totalArrowsFreed,
        totalMistakes: progress.stats.totalMistakes,
        totalPlayTimeSec: progress.stats.totalPlayTimeSec,
        levelsCompletedCount: progress.stats.levelsCompletedCount,
        flawlessLevelsCount: progress.stats.flawlessLevelsCount,
        bestCombo: progress.stats.bestCombo,
        bestBlitzScore: progress.stats.bestBlitzScore,
        bestEndlessWave: progress.stats.bestEndlessWave,
        customLevelsTested: progress.stats.customLevelsTested,
        dailyCompletedDates: progress.stats.dailyCompletedDates,
        dailyStreak: progress.stats.dailyStreak,
        weeklyCompletedWeeks: progress.stats.weeklyCompletedWeeks,
        weeklyBestTimes: progress.stats.weeklyBestTimes,
        zenLevelsCleared: progress.stats.zenLevelsCleared,
      },
      createdAt: existingCreatedAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(docRef, payload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadProgressFromCloud(uid: string): Promise<PlayerProgress | null> {
  const path = `cloudSaves/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'cloudSaves', uid));
    if (!snap.exists()) return null;
    return sanitizeProgress(snap.data() as Partial<PlayerProgress>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function publishLeaderboardEntry(
  uid: string,
  displayName: string,
  progress: PlayerProgress
): Promise<void> {
  const path = `leaderboardEntries/${uid}`;
  const cleanName = (displayName.trim() || 'Stratège').slice(0, 40);
  const totalStars = Math.min(4500, Math.max(0, countTotalStars(progress)));
  const bestBlitzScore = Math.min(500, Math.max(0, Math.floor(progress.stats.bestBlitzScore ?? 0)));
  const bestEndlessWave = Math.min(500, Math.max(0, Math.floor(progress.stats.bestEndlessWave ?? 0)));
  const highestLevel = Math.min(500, Math.max(1, Math.floor(progress.highestUnlockedLevel ?? 1)));
  const seasonTier = Math.min(12, Math.max(0, getSeasonTier(progress.seasonXp ?? 0)));

  try {
    await setDoc(
      doc(db, 'leaderboardEntries', uid),
      {
        ownerId: uid,
        displayName: cleanName,
        vipPass: progress.vipPass,
        totalStars,
        bestBlitzScore,
        bestEndlessWave,
        highestLevel,
        seasonTier,
        updatedAt: serverTimestamp(),
      },
      { merge: false }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export type LeaderboardSortField = 'totalStars' | 'bestBlitzScore' | 'bestEndlessWave';

export async function fetchLeaderboard(sortBy: LeaderboardSortField): Promise<LeaderboardEntry[]> {
  const path = 'leaderboardEntries';
  try {
    const q = query(collection(db, 'leaderboardEntries'), orderBy(sortBy, 'desc'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ownerId: String(data.ownerId ?? d.id),
        displayName: String(data.displayName ?? 'Stratège'),
        vipPass: data.vipPass === 'pro' || data.vipPass === 'titan' ? data.vipPass : 'none',
        totalStars: Number(data.totalStars ?? 0),
        bestBlitzScore: Number(data.bestBlitzScore ?? 0),
        bestEndlessWave: Number(data.bestEndlessWave ?? 0),
        highestLevel: Number(data.highestLevel ?? 1),
        seasonTier: Number(data.seasonTier ?? 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
