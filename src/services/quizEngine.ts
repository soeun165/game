import { ALL_QUESTIONS, QUESTION_BY_ID } from '../data/questions';
import { CATEGORY_LABELS } from '../data/i18n';
import {
  AnswerHistoryEntry,
  Difficulty,
  GameHistoryEntry,
  Language,
  MasteryStatus,
  QuestionCategory,
  QuizOption,
  QuizQuestion,
  ReviewProgress,
  UserProfile,
} from '../types';
import { getTodayKey } from './storage';

export const EXP_PER_LEVEL = 120;

export function getLevelFromExp(exp: number): { level: number; currentExp: number; nextLevelExp: number; progressPct: number } {
  const level = Math.floor(exp / EXP_PER_LEVEL) + 1;
  const currentExp = exp % EXP_PER_LEVEL;
  return {
    level,
    currentExp,
    nextLevelExp: EXP_PER_LEVEL,
    progressPct: Math.min(100, Math.round((currentExp / EXP_PER_LEVEL) * 100)),
  };
}

export function getNextReviewIntervalMs(correctStreak: number): number {
  if (correctStreak <= 0) return 10 * 60 * 1000; // 10 min
  if (correctStreak === 1) return 1 * 24 * 60 * 60 * 1000; // 1 day
  if (correctStreak === 2) return 3 * 24 * 60 * 60 * 1000; // 3 days
  if (correctStreak === 3) return 7 * 24 * 60 * 60 * 1000; // 7 days
  if (correctStreak === 4) return 14 * 24 * 60 * 60 * 1000; // 14 days
  return 30 * 24 * 60 * 60 * 1000; // 30 days
}

export function getMasteryStatus(correctStreak: number): MasteryStatus {
  if (correctStreak <= 0) return 'critical';
  if (correctStreak <= 2) return 'reviewing';
  if (correctStreak <= 4) return 'almost';
  return 'mastered';
}

export function shuffleOptions(options: QuizOption[]): QuizOption[] {
  const arr = [...options];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getDueReviewItems(reviewProgress: Record<string, ReviewProgress>): ReviewProgress[] {
  const now = Date.now();
  return Object.values(reviewProgress)
    .filter((rp) => rp.masteryStatus !== 'mastered' && new Date(rp.nextReviewAt).getTime() <= now)
    .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());
}

export function selectQuizQuestion(params: {
  difficulty: Difficulty;
  stageId?: string;
  excludeIds: string[];
  reviewProgress: Record<string, ReviewProgress>;
  answerHistory: AnswerHistoryEntry[];
  preferredCategories?: QuestionCategory[];
}): QuizQuestion {
  const { difficulty, stageId, excludeIds, reviewProgress, answerHistory, preferredCategories } = params;
  const excludeSet = new Set(excludeIds);

  let pool: QuizQuestion[] = ALL_QUESTIONS;

  if (preferredCategories && preferredCategories.length > 0) {
    const catPool = ALL_QUESTIONS.filter((q) => preferredCategories.includes(q.category));
    if (catPool.length > 0) pool = catPool;
  } else if (difficulty === 'adaptive') {
    // Bias toward weak questions / weak categories
    const weakIds = Object.values(reviewProgress)
      .filter((r) => r.masteryStatus !== 'mastered')
      .map((r) => r.questionId);
    const weakPool = ALL_QUESTIONS.filter((q) => weakIds.includes(q.questionId) && !excludeSet.has(q.questionId));
    if (weakPool.length > 0 && Math.random() < 0.7) {
      pool = weakPool;
    } else {
      // Find lowest accuracy category
      const stats = computeCategoryAccuracy(answerHistory);
      const sortedWeakCats = stats
        .filter((s) => s.total > 0)
        .sort((a, b) => a.accuracy - b.accuracy)
        .slice(0, 2)
        .map((s) => s.category);
      const catPool = ALL_QUESTIONS.filter((q) => sortedWeakCats.includes(q.category));
      if (catPool.length > 0) pool = catPool;
    }
  } else {
    pool = ALL_QUESTIONS.filter((q) => q.difficulty === difficulty);
  }

  // Prefer stage-relevant questions when available
  if (stageId) {
    const stagePool = pool.filter((q) => q.stageIds.includes(stageId) && !excludeSet.has(q.questionId));
    if (stagePool.length > 0) {
      return stagePool[Math.floor(Math.random() * stagePool.length)];
    }
  }

  const freshPool = pool.filter((q) => !excludeSet.has(q.questionId));
  const finalPool = freshPool.length > 0 ? freshPool : pool.length > 0 ? pool : ALL_QUESTIONS;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export function findSimilarQuestion(base: QuizQuestion, excludeId: string): QuizQuestion {
  const sameCat = ALL_QUESTIONS.filter(
    (q) => q.questionId !== excludeId && q.category === base.category && q.difficulty === base.difficulty
  );
  if (sameCat.length > 0) return sameCat[Math.floor(Math.random() * sameCat.length)];
  const anySameCat = ALL_QUESTIONS.filter((q) => q.questionId !== excludeId && q.category === base.category);
  if (anySameCat.length > 0) return anySameCat[Math.floor(Math.random() * anySameCat.length)];
  const fallback = ALL_QUESTIONS.filter((q) => q.questionId !== excludeId);
  return fallback[Math.floor(Math.random() * fallback.length)] || base;
}

export function updateStudyStreak(user: UserProfile): UserProfile {
  const today = getTodayKey();
  if (user.lastStudyDate === today) return user;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
    yesterday.getDate()
  ).padStart(2, '0')}`;

  const nextStreak = user.lastStudyDate === yKey ? user.streakDays + 1 : 1;
  return {
    ...user,
    streakDays: nextStreak,
    lastStudyDate: today,
  };
}

export interface CategoryStat {
  category: QuestionCategory;
  total: number;
  correct: number;
  wrong: number;
  accuracy: number;
}

export function computeCategoryAccuracy(history: AnswerHistoryEntry[]): CategoryStat[] {
  const cats: QuestionCategory[] = [
    'vocab',
    'grammar',
    'particle',
    'spelling',
    'synonym',
    'conversation',
    'idiom',
    'honorific',
  ];
  return cats.map((category) => {
    let total = 0;
    let correct = 0;
    for (const h of history) {
      const q = QUESTION_BY_ID[h.questionId];
      if (q && q.category === category) {
        total++;
        if (h.isCorrect) correct++;
      }
    }
    return {
      category,
      total,
      correct,
      wrong: total - correct,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
    };
  });
}

export function computeDailyTrend(history: AnswerHistoryEntry[], days = 7): { date: string; label: string; accuracy: number; count: number }[] {
  const result: { date: string; label: string; accuracy: number; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    const matching = history.filter((h) => h.answeredAt.slice(0, 10) === key);
    const correct = matching.filter((h) => h.isCorrect).length;
    result.push({
      date: key,
      label,
      count: matching.length,
      accuracy: matching.length > 0 ? Math.round((correct / matching.length) * 100) : 0,
    });
  }
  return result;
}

export function computeActivityHeatmap(history: AnswerHistoryEntry[], days = 28): { date: string; count: number }[] {
  const result: { date: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const count = history.filter((h) => h.answeredAt.slice(0, 10) === key).length;
    result.push({ date: key, count });
  }
  return result;
}

export function generatePersonalizedFeedback(params: {
  nickname: string;
  history: AnswerHistoryEntry[];
  reviewProgress: Record<string, ReviewProgress>;
  language: Language;
}): string {
  const { nickname, history, reviewProgress, language } = params;
  if (history.length === 0) return '';

  const catStats = computeCategoryAccuracy(history).filter((s) => s.total > 0);
  const strongest = [...catStats].sort((a, b) => b.accuracy - a.accuracy)[0];
  const weakest = [...catStats].sort((a, b) => a.accuracy - b.accuracy)[0];

  const topWrongItem = Object.values(reviewProgress)
    .filter((r) => r.wrongCount > 0 && r.masteryStatus !== 'mastered')
    .sort((a, b) => b.wrongCount - a.wrongCount)[0];
  const topTag = topWrongItem ? QUESTION_BY_ID[topWrongItem.questionId]?.tags[0] : undefined;

  if (language === 'en') {
    return `${nickname} has solved ${history.length} questions! Your strongest area is ${CATEGORY_LABELS[strongest.category].en} (${strongest.accuracy}%). ${
      weakest && weakest.category !== strongest.category
        ? `${CATEGORY_LABELS[weakest.category].en} is at ${weakest.accuracy}% and could use a quick review.`
        : 'Keep practicing to broaden every skill!'
    }${topTag ? ` You missed "${topTag}" most often—let's review it together!` : ''}`;
  }

  if (language === 'vi') {
    return `${nickname} đã giải tổng cộng ${history.length} câu hỏi! Mảng mạnh nhất là ${CATEGORY_LABELS[strongest.category].vi} (${strongest.accuracy}%). ${
      weakest && weakest.category !== strongest.category
        ? `Mảng ${CATEGORY_LABELS[weakest.category].vi} hiện đạt ${weakest.accuracy}% — nên ôn thêm nhé.`
        : 'Hãy tiếp tục luyện đều các kỹ năng!'
    }${topTag ? ` Bạn hay nhầm phần "${topTag}" — cùng ôn lại nhé!` : ''}`;
  }

  return `${nickname}님은 지금까지 총 ${history.length}문제를 풀었어요! ${CATEGORY_LABELS[strongest.category].ko} 영역의 정답률은 ${strongest.accuracy}%로 아주 우수해요. ${
    weakest && weakest.category !== strongest.category
      ? `하지만 ${CATEGORY_LABELS[weakest.category].ko} 영역은 ${weakest.accuracy}%로 조금 더 연습이 필요해요.`
      : '골고루 꾸준히 연습하고 있어요!'
  }${topTag ? ` 특히 '${topTag}' 유형을 자주 놓치고 있어요. 오늘 함께 복습해 볼까요?` : ''}`;
}

export function getAchievementProgress(
  achievementId: string,
  user: UserProfile,
  answerHistory: AnswerHistoryEntry[],
  reviewProgress: Record<string, ReviewProgress>,
  gameHistory: GameHistoryEntry[]
): number {
  switch (achievementId) {
    case 'first_step':
      return answerHistory.filter((a) => a.isCorrect).length;
    case 'revival_master':
      return user.revivalSuccessCount;
    case 'grammar_genius':
      return user.grammarStreak;
    case 'note_conqueror':
      return Object.values(reviewProgress).filter((r) => r.masteryStatus === 'mastered').length;
    case 'consistency':
      return user.streakDays;
    case 'korean_master': {
      const cleared = new Set(gameHistory.filter((g) => g.isCleared).map((g) => g.stageId));
      return ['stage-01', 'stage-02', 'stage-03'].filter((id) => cleared.has(id)).length;
    }
    case 'never_give_up':
      return user.gameOverRetryCount;
    default:
      return 0;
  }
}

export function formatRelativeReview(isoDate: string, language: Language): string {
  const diffMs = new Date(isoDate).getTime() - Date.now();
  if (diffMs <= 0) {
    return language === 'en' ? 'Due now' : language === 'vi' ? 'Cần ôn ngay' : '지금 복습';
  }
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) {
    return language === 'en' ? `In ${mins}m` : language === 'vi' ? `Sau ${mins} phút` : `${mins}분 후`;
  }
  const hours = Math.round(mins / 60);
  if (hours < 24) {
    return language === 'en' ? `In ${hours}h` : language === 'vi' ? `Sau ${hours} giờ` : `${hours}시간 후`;
  }
  const days = Math.round(hours / 24);
  return language === 'en' ? `In ${days}d` : language === 'vi' ? `Sau ${days} ngày` : `${days}일 후`;
}
