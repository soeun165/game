import { AppDataBundle, UserProfile } from '../types';

const STORAGE_KEY = 'korean_quest_data_v1';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultUser(): UserProfile {
  const nowIso = new Date().toISOString();
  const today = getTodayKey();
  return {
    userId: `guest_${Math.random().toString(36).slice(2, 10)}`,
    isGuest: true,
    nickname: '여행자 나비',
    language: 'ko',
    difficulty: 'beginner',
    characterId: 'nabi',
    activeSkin: 'default',
    ownedSkins: ['default'],
    level: 1,
    exp: 0,
    coins: 150,
    unlockedStages: ['stage-01'],
    inventory: {
      potion: 1,
      shield: 1,
      timeExtend: 2,
      hint: 2,
      doubleCoin: 1,
    },
    settings: {
      quizTimerEnabled: true,
      bgmVolume: 0.22,
      sfxVolume: 0.5,
      muted: false,
    },
    onboardingComplete: false,
    streakDays: 0,
    lastStudyDate: '',
    grammarStreak: 0,
    revivalSuccessCount: 0,
    gameOverRetryCount: 0,
    totalPlayTimeSec: 0,
    defeatedDungeonMonsters: [],
    dailyRewards: {
      date: today,
      rewardedQuestionIds: [],
      dailyReviewBonusClaimed: false,
    },
    createdAt: nowIso,
    lastLogin: nowIso,
  };
}

export function createDefaultBundle(): AppDataBundle {
  return {
    user: createDefaultUser(),
    answerHistory: [],
    reviewProgress: {},
    gameHistory: [],
  };
}

/**
 * Storage abstraction layer designed so Phase 2 Firebase Firestore
 * can drop in by implementing this exact interface.
 */
export interface StorageService {
  load(): AppDataBundle;
  save(bundle: AppDataBundle): void;
  reset(): AppDataBundle;
}

class LocalStorageAdapter implements StorageService {
  load(): AppDataBundle {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultBundle();
      const parsed = JSON.parse(raw) as Partial<AppDataBundle>;
      const defaults = createDefaultBundle();
      const today = getTodayKey();

      const mergedUser: UserProfile = {
        ...defaults.user,
        ...(parsed.user || {}),
        inventory: {
          ...defaults.user.inventory,
          ...(parsed.user?.inventory || {}),
        },
        settings: {
          ...defaults.user.settings,
          ...(parsed.user?.settings || {}),
        },
        dailyRewards:
          parsed.user?.dailyRewards?.date === today
            ? parsed.user.dailyRewards
            : { date: today, rewardedQuestionIds: [], dailyReviewBonusClaimed: false },
        lastLogin: new Date().toISOString(),
      };

      return {
        user: mergedUser,
        answerHistory: Array.isArray(parsed.answerHistory) ? parsed.answerHistory : [],
        reviewProgress: parsed.reviewProgress && typeof parsed.reviewProgress === 'object' ? parsed.reviewProgress : {},
        gameHistory: Array.isArray(parsed.gameHistory) ? parsed.gameHistory : [],
      };
    } catch {
      return createDefaultBundle();
    }
  }

  save(bundle: AppDataBundle): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
    } catch {
      // Ignore quota errors in restricted browsing modes
    }
  }

  reset(): AppDataBundle {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    const fresh = createDefaultBundle();
    this.save(fresh);
    return fresh;
  }
}

export const storageService: StorageService = new LocalStorageAdapter();
