import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Coins,
  Map,
  Play,
  RotateCcw,
  Settings,
  ShoppingBag,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AchievementsView } from './components/AchievementsView';
import { GameView } from './components/GameView';
import { OnboardingModal, SettingsModal } from './components/Modals';
import { MyPageView } from './components/MyPageView';
import { CharacterSprite } from './components/PixelSprite';
import { QuizModal } from './components/QuizModal';
import { ReportView } from './components/ReportView';
import { ReviewDungeonView } from './components/ReviewDungeonView';
import { ShopView } from './components/ShopView';
import { WrongNoteView } from './components/WrongNoteView';
import { WorldMapView } from './components/WorldMapView';
import { STAGES } from './data/catalog';
import { DIFFICULTY_LABELS, UI_TEXT } from './data/i18n';
import { ALL_QUESTIONS } from './data/questions';
import { MainSceneCanvas } from './game/mainSceneCanvas';
import {
  getDueReviewItems,
  getLevelFromExp,
  getMasteryStatus,
  getNextReviewIntervalMs,
  selectQuizQuestion,
  updateStudyStreak,
} from './services/quizEngine';
import { soundService } from './services/sound';
import { getTodayKey, storageService } from './services/storage';
import {
  AnswerHistoryEntry,
  AppDataBundle,
  AppView,
  ItemId,
  Language,
  QuizMode,
  QuizQuestion,
  SkinId,
  UserProfile,
} from './types';

export default function App() {
  const [data, setData] = useState<AppDataBundle>(() => storageService.load());
  const [view, setView] = useState<AppView>('home');
  const [activeStageId, setActiveStageId] = useState<string>('stage-01');
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Standalone Quiz Modal queue (for WrongNote retry / Similar question / Recommended 5)
  const [standaloneQueue, setStandaloneQueue] = useState<{
    questions: QuizQuestion[];
    index: number;
    mode: 'review' | 'practice';
  } | null>(null);

  const user = data.user;
  const language = user.language;
  const t = UI_TEXT[language];
  const dueReviewItems = useMemo(() => getDueReviewItems(data.reviewProgress), [data.reviewProgress]);
  const levelInfo = useMemo(() => getLevelFromExp(user.exp), [user.exp]);

  // Persist every bundle mutation cleanly
  useEffect(() => {
    storageService.save(data);
  }, [data]);

  // Sync Web Audio configuration
  useEffect(() => {
    soundService.configure(user.settings);
  }, [user.settings]);

  // Play gentle home BGM when not in stage
  useEffect(() => {
    if (view !== 'game') {
      soundService.setBgm('home');
    }
  }, [view]);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const updateUser = useCallback((updates: Partial<UserProfile>) => {
    setData((prev) => ({
      ...prev,
      user: { ...prev.user, ...updates },
    }));
  }, []);

  const userRef = useRef(user);
  userRef.current = user;

  const handleUseItem = useCallback((itemId: ItemId): boolean => {
    if (userRef.current.inventory[itemId] <= 0) return false;
    setData((prev) => {
      if (prev.user.inventory[itemId] <= 0) return prev;
      return {
        ...prev,
        user: {
          ...prev.user,
          inventory: {
            ...prev.user.inventory,
            [itemId]: prev.user.inventory[itemId] - 1,
          },
        },
      };
    });
    return true;
  }, []);

  const handleQuizAnswer = useCallback(
    (payload: {
      question: QuizQuestion;
      mode: QuizMode;
      stageId: string;
      selectedOptionId: string | null;
      isCorrect: boolean;
      isTimeout: boolean;
      responseTimeSec: number;
    }) => {
      const { question, mode, stageId, selectedOptionId, isCorrect, isTimeout, responseTimeSec } = payload;
      const nowIso = new Date().toISOString();
      const today = getTodayKey();

      setData((prev) => {
        const entry: AnswerHistoryEntry = {
          historyId: `ans_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          userId: prev.user.userId,
          questionId: question.questionId,
          selectedOptionId,
          isCorrect,
          isTimeout,
          responseTime: responseTimeSec,
          stageId,
          mode,
          answeredAt: nowIso,
        };

        // Update review progress (spaced repetition)
        const nextReviews = { ...prev.reviewProgress };
        const existing = nextReviews[question.questionId];
        const isScheduledDue =
          existing && new Date(existing.nextReviewAt).getTime() <= Date.now();

        if (!isCorrect) {
          nextReviews[question.questionId] = {
            userId: prev.user.userId,
            questionId: question.questionId,
            wrongCount: (existing?.wrongCount || 0) + 1,
            reviewCount: (existing?.reviewCount || 0) + (mode === 'review' || mode === 'dungeon' ? 1 : 0),
            correctStreak: 0, // PRD: reset streak to 0 on wrong
            lastSelectedOptionId: selectedOptionId,
            lastStageId: stageId,
            lastWrongAt: nowIso,
            lastReviewedAt: existing ? nowIso : null,
            nextReviewAt: new Date(Date.now() + getNextReviewIntervalMs(0)).toISOString(),
            masteryStatus: 'critical',
            isFavorite: existing?.isFavorite || false,
          };
        } else if (existing) {
          // Advance SRS stage only on scheduled review / dungeon, keep practice logged gently
          const shouldAdvance = (mode === 'review' || mode === 'dungeon') && isScheduledDue;
          const nextStreak = shouldAdvance ? existing.correctStreak + 1 : existing.correctStreak;
          nextReviews[question.questionId] = {
            ...existing,
            reviewCount: existing.reviewCount + 1,
            correctStreak: nextStreak,
            lastReviewedAt: nowIso,
            nextReviewAt: shouldAdvance
              ? new Date(Date.now() + getNextReviewIntervalMs(nextStreak)).toISOString()
              : existing.nextReviewAt,
            masteryStatus: getMasteryStatus(nextStreak),
          };
        }

        // Daily reward cap per question
        const daily =
          prev.user.dailyRewards.date === today
            ? prev.user.dailyRewards
            : { date: today, rewardedQuestionIds: [], dailyReviewBonusClaimed: false };

        let expGain = 0;
        let coinGain = 0;
        let nextRewardedIds = daily.rewardedQuestionIds;

        if (isCorrect && !daily.rewardedQuestionIds.includes(question.questionId)) {
          if (mode === 'revival') {
            expGain = 10;
            coinGain = 10;
          } else if (mode === 'boss') {
            expGain = 30;
            coinGain = 30;
          } else {
            expGain = 15;
            coinGain = 15;
          }
          nextRewardedIds = [...daily.rewardedQuestionIds, question.questionId];
        }

        let updatedUser = updateStudyStreak(prev.user);
        const prevLevel = getLevelFromExp(updatedUser.exp).level;
        const nextExp = updatedUser.exp + expGain;
        const nextLevel = getLevelFromExp(nextExp).level;

        updatedUser = {
          ...updatedUser,
          exp: nextExp,
          level: nextLevel,
          coins: updatedUser.coins + coinGain,
          grammarStreak:
            question.category === 'grammar' ? (isCorrect ? updatedUser.grammarStreak + 1 : 0) : updatedUser.grammarStreak,
          revivalSuccessCount:
            mode === 'revival' && isCorrect ? updatedUser.revivalSuccessCount + 1 : updatedUser.revivalSuccessCount,
          dailyRewards: {
            ...daily,
            rewardedQuestionIds: nextRewardedIds,
          },
        };

        if (expGain > 0) {
          showToast(
            nextLevel > prevLevel
              ? `LEVEL UP! Lv.${nextLevel} · +${expGain} EXP · +${coinGain} 코인`
              : `+${expGain} EXP · +${coinGain} 코인`
          );
        }

        return {
          ...prev,
          user: updatedUser,
          answerHistory: [...prev.answerHistory, entry],
          reviewProgress: nextReviews,
        };
      });
    },
    [showToast]
  );

  const handleStageFinished = useCallback(
    (summary: {
      stageId: string;
      score: number;
      collectedCoins: number;
      totalCoins: number;
      revivalCount: number;
      quizTotal: number;
      quizCorrect: number;
      playTimeSec: number;
      isCleared: boolean;
      stars: number;
    }) => {
      setData((prev) => {
        const alreadyCleared = prev.gameHistory.some((g) => g.stageId === summary.stageId && g.isCleared);
        const firstClearBonus = summary.isCleared && !alreadyCleared ? 100 : 0;

        // Unlock next playable stage
        const unlocked = new Set(prev.user.unlockedStages);
        if (summary.isCleared) {
          const idx = STAGES.findIndex((s) => s.id === summary.stageId);
          const nextStage = STAGES[idx + 1];
          if (nextStage && nextStage.playable) {
            unlocked.add(nextStage.id);
          }
        }

        const nextExp = prev.user.exp + firstClearBonus;
        const nextCoins = prev.user.coins + summary.collectedCoins + firstClearBonus;

        if (firstClearBonus > 0) {
          showToast(`최초 클리어 보너스! +${firstClearBonus} EXP · +${firstClearBonus} 코인`);
        }

        return {
          ...prev,
          user: {
            ...prev.user,
            exp: nextExp,
            level: getLevelFromExp(nextExp).level,
            coins: nextCoins,
            unlockedStages: Array.from(unlocked),
            totalPlayTimeSec: prev.user.totalPlayTimeSec + summary.playTimeSec,
          },
          gameHistory: [
            ...prev.gameHistory,
            {
              gameId: `game_${Date.now()}`,
              userId: prev.user.userId,
              stageId: summary.stageId,
              score: summary.score,
              collectedCoins: summary.collectedCoins,
              totalCoins: summary.totalCoins,
              revivalCount: summary.revivalCount,
              quizTotal: summary.quizTotal,
              quizCorrect: summary.quizCorrect,
              playTime: summary.playTimeSec,
              isCleared: summary.isCleared,
              stars: summary.stars,
              playedAt: new Date().toISOString(),
            },
          ],
        };
      });
    },
    [showToast]
  );

  const pickStageQuestion = useCallback(
    (_mode: QuizMode, stageId: string, excludeIds: string[]) =>
      selectQuizQuestion({
        difficulty: user.difficulty,
        stageId,
        excludeIds,
        reviewProgress: data.reviewProgress,
        answerHistory: data.answerHistory,
      }),
    [user.difficulty, data.reviewProgress, data.answerHistory]
  );

  const handleToggleFavorite = useCallback((questionId: string) => {
    setData((prev) => {
      const rp = prev.reviewProgress[questionId];
      if (!rp) return prev;
      return {
        ...prev,
        reviewProgress: {
          ...prev.reviewProgress,
          [questionId]: { ...rp, isFavorite: !rp.isFavorite },
        },
      };
    });
  }, []);

  const handleBuyConsumable = useCallback(
    (itemId: ItemId, price: number) => {
      soundService.playCoin();
      setData((prev) => {
        if (prev.user.coins < price) return prev;
        return {
          ...prev,
          user: {
            ...prev.user,
            coins: prev.user.coins - price,
            inventory: {
              ...prev.user.inventory,
              [itemId]: prev.user.inventory[itemId] + 1,
            },
          },
        };
      });
      showToast(language === 'en' ? 'Purchased!' : language === 'vi' ? 'Đã mua!' : '아이템을 구매했어요!');
    },
    [language, showToast]
  );

  const handleBuyOrEquipSkin = useCallback(
    (skinId: SkinId, price: number) => {
      soundService.playCheckpoint();
      setData((prev) => {
        if (prev.user.ownedSkins.includes(skinId)) {
          return { ...prev, user: { ...prev.user, activeSkin: skinId } };
        }
        if (prev.user.coins < price) return prev;
        return {
          ...prev,
          user: {
            ...prev.user,
            coins: prev.user.coins - price,
            ownedSkins: [...prev.user.ownedSkins, skinId],
            activeSkin: skinId,
          },
        };
      });
    },
    []
  );

  const handleStartRecommended = useCallback(() => {
    const picks: QuizQuestion[] = [];
    const used: string[] = [];
    for (let i = 0; i < 5; i++) {
      const q = selectQuizQuestion({
        difficulty: user.difficulty === 'adaptive' ? 'adaptive' : user.difficulty,
        excludeIds: used,
        reviewProgress: data.reviewProgress,
        answerHistory: data.answerHistory,
      });
      picks.push(q);
      used.push(q.questionId);
    }
    setStandaloneQueue({
      questions: picks.length > 0 ? picks : ALL_QUESTIONS.slice(0, 5),
      index: 0,
      mode: 'practice',
    });
  }, [user.difficulty, data.reviewProgress, data.answerHistory]);

  const handleStartStage = useCallback((stageId: string) => {
    soundService.playClick();
    setActiveStageId(stageId);
    setView('game');
  }, []);

  const handleContinueGame = useCallback(() => {
    const playableUnlocked = STAGES.filter((s) => s.playable && user.unlockedStages.includes(s.id));
    const latest = playableUnlocked[playableUnlocked.length - 1] || STAGES[0];
    handleStartStage(latest.id);
  }, [user.unlockedStages, handleStartStage]);

  const handleMonsterDefeated = useCallback(
    (monsterId: string) => {
      soundService.playVictory();
      setData((prev) => {
        const list = prev.user.defeatedDungeonMonsters.includes(monsterId)
          ? prev.user.defeatedDungeonMonsters
          : [...prev.user.defeatedDungeonMonsters, monsterId];
        const nextExp = prev.user.exp + 45;
        return {
          ...prev,
          user: {
            ...prev.user,
            exp: nextExp,
            level: getLevelFromExp(nextExp).level,
            coins: prev.user.coins + 45,
            defeatedDungeonMonsters: list,
          },
        };
      });
    },
    []
  );

  const handleResetAll = useCallback(() => {
    const fresh = storageService.reset();
    setData(fresh);
    setView('home');
    showToast(language === 'en' ? 'Data reset' : language === 'vi' ? 'Đã đặt lại dữ liệu' : '데이터가 초기화되었어요');
  }, [language, showToast]);

  // Active Game Canvas takes entire viewport cleanly
  if (view === 'game') {
    return (
      <>
        <GameView
          stageId={activeStageId}
          user={user}
          language={language}
          pickQuestion={pickStageQuestion}
          onUseItem={handleUseItem}
          onChangeLanguage={(lang) => updateUser({ language: lang })}
          onQuizAnswer={handleQuizAnswer}
          onStageFinished={handleStageFinished}
          onRetryAfterGameOver={() => updateUser({ gameOverRetryCount: user.gameOverRetryCount + 1 })}
          onExitToMap={() => setView('worldmap')}
        />
        {toast && <ToastBanner message={toast} />}
      </>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      {/* Living Seoul pixel-art background on Home, soft sky gradient on subpages */}
      {view === 'home' ? (
        <MainSceneCanvas characterId={user.characterId} skinId={user.activeSkin} />
      ) : (
        <div
          className="fixed inset-0 -z-10"
          style={{ background: 'linear-gradient(180deg, #A8D8FF 0%, #D9F0FF 55%, #FFF8E7 100%)' }}
        />
      )}

      {/* Top HUD Bar */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 max-w-6xl mx-auto">
        <button
          type="button"
          onClick={() => {
            soundService.playClick();
            setView('mypage');
          }}
          className="pixel-box-soft bg-[#FFF8E7]/95 px-2.5 py-1.5 flex items-center gap-2.5 cursor-pointer hover:bg-white transition-colors"
        >
          <CharacterSprite characterId={user.characterId} skinId={user.activeSkin} size={34} />
          <div className="text-left min-w-0">
            <p className="font-game text-sm text-[#30304A] leading-tight truncate max-w-[110px] sm:max-w-[150px]">
              {user.nickname}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] font-bold text-[#30304A] tabular-nums">Lv.{levelInfo.level}</span>
              <div className="w-16 sm:w-20 h-2 bg-[#E9E2D0] border border-[#30304A] rounded-full overflow-hidden">
                <div className="h-full bg-[#A8E6CF]" style={{ width: `${levelInfo.progressPct}%` }} />
              </div>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setView('shop');
            }}
            className="pixel-box-soft bg-[#FFE58A] px-3 py-1.5 flex items-center gap-1.5 text-sm font-bold text-[#30304A] tabular-nums cursor-pointer"
          >
            <Coins className="w-4 h-4 text-[#9C6500]" />
            {user.coins}
          </button>
          <button
            type="button"
            onClick={() => updateUser({ settings: { ...user.settings, muted: !user.settings.muted } })}
            aria-label="Toggle sound"
            className="pixel-btn pixel-btn-sm bg-[#FFF8E7] p-2 text-[#30304A]"
          >
            {user.settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setShowSettings(true);
            }}
            aria-label={t.settings}
            className="pixel-btn pixel-btn-sm bg-[#FFF8E7] p-2 text-[#30304A]"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 pb-24">
        {view === 'home' && (
          <section className="min-h-[calc(100vh-180px)] flex flex-col items-center justify-center px-4 pt-2 pb-6 text-center">
            {/* Title Emblem */}
            <div className="space-y-2 mb-6">
              <p className="font-pixel-en text-xs sm:text-sm font-bold text-[#30304A] tracking-widest">
                {t.appSubtitle.toUpperCase()} · {DIFFICULTY_LABELS[user.difficulty][language]}
              </p>
              <h1 className="font-game text-4xl sm:text-6xl text-[#FFF8E7] pixel-title-shadow leading-tight">
                {t.appTitle}
              </h1>
              <p className="text-sm sm:text-base font-bold text-[#30304A] bg-[#FFF8E7]/85 inline-block px-4 py-1 rounded-lg border-2 border-[#30304A]">
                {t.slogan}
              </p>
            </div>

            {/* Hero Character Spotlight */}
            <div className="animate-kq-bob mb-6">
              <CharacterSprite characterId={user.characterId} skinId={user.activeSkin} animate size={108} />
            </div>

            {/* Primary CTA Stack */}
            <div className="flex flex-wrap items-center justify-center gap-3 max-w-lg">
              <button
                type="button"
                onClick={() => handleStartStage('stage-01')}
                className="pixel-btn bg-[#FFE58A] px-8 py-3.5 text-lg sm:text-xl text-[#30304A]"
              >
                <Play className="w-5 h-5 fill-[#30304A]" />
                {t.startGame}
              </button>
              <button
                type="button"
                onClick={handleContinueGame}
                className="pixel-btn bg-[#A8E6CF] px-6 py-3.5 text-base text-[#30304A]"
              >
                <RotateCcw className="w-4 h-4" />
                {t.continueGame}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setView('worldmap');
                }}
                className="pixel-btn bg-[#FFF8E7] px-6 py-3.5 text-base text-[#30304A]"
              >
                <Map className="w-4 h-4" />
                {t.worldMap}
              </button>
            </div>
          </section>
        )}

        {view === 'worldmap' && (
          <WorldMapView
            user={user}
            language={language}
            gameHistory={data.gameHistory}
            onSelectStage={handleStartStage}
            onBackHome={() => setView('home')}
          />
        )}

        {view === 'wrongnote' && (
          <WrongNoteView
            reviewProgress={data.reviewProgress}
            language={language}
            onChangeLanguage={(lang: Language) => updateUser({ language: lang })}
            onToggleFavorite={handleToggleFavorite}
            onStartQuiz={(question, mode) => setStandaloneQueue({ questions: [question], index: 0, mode })}
            onBackHome={() => setView('home')}
          />
        )}

        {view === 'dungeon' && (
          <ReviewDungeonView
            user={user}
            language={language}
            reviewProgress={data.reviewProgress}
            answerHistory={data.answerHistory}
            onChangeLanguage={(lang) => updateUser({ language: lang })}
            onUseItem={handleUseItem}
            onQuizAnswer={handleQuizAnswer}
            onMonsterDefeated={handleMonsterDefeated}
            onBackHome={() => setView('home')}
          />
        )}

        {view === 'report' && (
          <ReportView
            user={user}
            language={language}
            answerHistory={data.answerHistory}
            reviewProgress={data.reviewProgress}
            gameHistory={data.gameHistory}
            onStartRecommended={handleStartRecommended}
            onBackHome={() => setView('home')}
          />
        )}

        {view === 'shop' && (
          <ShopView
            user={user}
            language={language}
            onBuyConsumable={handleBuyConsumable}
            onBuyOrEquipSkin={handleBuyOrEquipSkin}
            onBackHome={() => setView('home')}
          />
        )}

        {view === 'achievements' && (
          <AchievementsView
            user={user}
            language={language}
            answerHistory={data.answerHistory}
            reviewProgress={data.reviewProgress}
            gameHistory={data.gameHistory}
            onBackHome={() => setView('home')}
          />
        )}

        {view === 'mypage' && (
          <MyPageView
            user={user}
            language={language}
            gameHistory={data.gameHistory}
            onUpdateProfile={updateUser}
            onBackHome={() => setView('home')}
          />
        )}
      </main>

      {/* Bottom Navigation Dock */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-[#FFF8E7]/96 border-t-[3px] border-[#30304A] px-2 py-2">
        <div className="max-w-4xl mx-auto grid grid-cols-5 gap-1.5 sm:gap-2.5">
          {[
            { id: 'wrongnote' as AppView, label: t.wrongNote, icon: BookOpen, badge: dueReviewItems.length, bg: '#FFB5B5' },
            { id: 'dungeon' as AppView, label: t.reviewDungeon, icon: Swords, badge: dueReviewItems.length, bg: '#C8B6FF' },
            { id: 'report' as AppView, label: t.report, icon: BarChart3, badge: 0, bg: '#A8D8FF' },
            { id: 'shop' as AppView, label: t.shop, icon: ShoppingBag, badge: 0, bg: '#FFE58A' },
            { id: 'achievements' as AppView, label: t.achievements, icon: Award, badge: 0, bg: '#A8E6CF' },
          ].map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setView(item.id);
                }}
                style={{ backgroundColor: active ? item.bg : '#FFFFFF' }}
                className="relative flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-1 sm:px-2 rounded-lg border-2 border-[#30304A] font-bold text-[11px] sm:text-xs text-[#30304A] cursor-pointer transition-transform active:translate-y-[1px] whitespace-nowrap"
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-1 bg-[#FF6B6B] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full border-2 border-[#30304A] tabular-nums leading-tight">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Onboarding Modal for first-time visitors (guest-first, no login required) */}
      {!user.onboardingComplete && (
        <OnboardingModal
          initialUser={user}
          onComplete={(info) => {
            updateUser({
              ...info,
              onboardingComplete: true,
            });
            soundService.playCheckpoint();
          }}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          user={user}
          onUpdate={updateUser}
          onResetAll={handleResetAll}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Standalone Quiz Modal (WrongNote Retry / Recommended 5) */}
      {standaloneQueue && standaloneQueue.questions[standaloneQueue.index] && (
        <QuizModal
          question={standaloneQueue.questions[standaloneQueue.index]}
          mode={standaloneQueue.mode}
          language={language}
          characterId={user.characterId}
          skinId={user.activeSkin}
          timerEnabled={false}
          hintCount={user.inventory.hint}
          timeExtendCount={user.inventory.timeExtend}
          onUseHint={() => handleUseItem('hint')}
          onUseTimeExtend={() => handleUseItem('timeExtend')}
          onChangeLanguage={(lang) => updateUser({ language: lang })}
          onAnswerSubmit={(payload) =>
            handleQuizAnswer({
              question: standaloneQueue.questions[standaloneQueue.index],
              mode: standaloneQueue.mode,
              stageId: standaloneQueue.mode,
              ...payload,
            })
          }
          onContinue={() => {
            if (standaloneQueue.index + 1 < standaloneQueue.questions.length) {
              setStandaloneQueue({ ...standaloneQueue, index: standaloneQueue.index + 1 });
            } else {
              setStandaloneQueue(null);
            }
          }}
          onGiveUp={() => setStandaloneQueue(null)}
        />
      )}

      {toast && <ToastBanner message={toast} />}
    </div>
  );
}

function ToastBanner({ message }: { message: string }) {
  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] pointer-events-none">
      <div className="pixel-box bg-[#FFE58A] px-5 py-2 font-game text-sm sm:text-base text-[#30304A] animate-kq-pop whitespace-nowrap">
        {message}
      </div>
    </div>
  );
}
