import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Sword,
  Map,
} from 'lucide-react';
import { STAGES } from '../data/catalog';
import { UI_TEXT } from '../data/i18n';
import { HudSnapshot, KoreanQuestEngine } from '../game/engine';
import { soundService } from '../services/sound';
import { ItemId, Language, QuizMode, QuizQuestion, UserProfile } from '../types';
import { CharacterSprite } from './PixelSprite';
import { QuizModal } from './QuizModal';

interface Props {
  stageId: string;
  user: UserProfile;
  language: Language;
  pickQuestion: (mode: QuizMode, stageId: string, excludeIds: string[]) => QuizQuestion;
  onUseItem: (itemId: ItemId) => boolean;
  onChangeLanguage: (lang: Language) => void;
  onQuizAnswer: (payload: {
    question: QuizQuestion;
    mode: QuizMode;
    stageId: string;
    selectedOptionId: string | null;
    isCorrect: boolean;
    isTimeout: boolean;
    responseTimeSec: number;
  }) => void;
  onStageFinished: (summary: {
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
  }) => void;
  onRetryAfterGameOver: () => void;
  onExitToMap: () => void;
}

export function GameView({
  stageId,
  user,
  language,
  pickQuestion,
  onUseItem,
  onChangeLanguage,
  onQuizAnswer,
  onStageFinished,
  onRetryAfterGameOver,
  onExitToMap,
}: Props) {
  const t = UI_TEXT[language];
  const stage = STAGES.find((s) => s.id === stageId) || STAGES[0];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<KoreanQuestEngine | null>(null);
  const usedQIdsRef = useRef<string[]>([]);
  const quizStatsRef = useRef({ total: 0, correct: 0 });
  const revivalsRef = useRef(0);

  const [hud, setHud] = useState<HudSnapshot>({
    hp: 3,
    maxHp: 3,
    score: 0,
    coins: 0,
    totalCoins: stage.totalCoinsTarget,
    progressPct: 0,
    shieldActive: false,
    doubleCoinTimer: 0,
    playTimeSec: 0,
    revivalsUsed: 0,
    maxRevivals: 3,
    bossReached: false,
  });

  const [paused, setPaused] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{ mode: QuizMode; question: QuizQuestion } | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [clearResult, setClearResult] = useState<{
    score: number;
    coins: number;
    totalCoins: number;
    stars: number;
    quizCorrect: number;
    quizTotal: number;
  } | null>(null);

  const openQuiz = useCallback(
    (mode: QuizMode) => {
      const q = pickQuestion(mode, stage.id, usedQIdsRef.current);
      usedQIdsRef.current = [...usedQIdsRef.current.slice(-12), q.questionId];
      setActiveQuiz({ mode, question: q });
    },
    [pickQuestion, stage.id]
  );

  // Boot game engine cleanly
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      canvas.width = Math.max(640, Math.floor(rect.width));
      canvas.height = Math.max(360, Math.floor(rect.height));
    };
    resize();
    window.addEventListener('resize', resize);

    soundService.setBgm('stage');

    const engine = new KoreanQuestEngine(canvas, stage.id, user.characterId, user.activeSkin, {
      onHudUpdate: (snap) => {
        revivalsRef.current = snap.revivalsUsed;
        setHud(snap);
      },
      onTriggerRevivalQuiz: () => {
        if (revivalsRef.current >= 3) {
          setGameOver(true);
          return;
        }
        openQuiz('revival');
      },
      onTriggerBossQuiz: () => {
        openQuiz('boss');
      },
      onStageClear: (summary) => {
        const coinRatio = summary.totalCoins > 0 ? summary.coins / summary.totalCoins : 1;
        const allQuizRight = quizStatsRef.current.total > 0 && quizStatsRef.current.correct === quizStatsRef.current.total;
        const stars = allQuizRight && coinRatio >= 0.7 ? 3 : coinRatio >= 0.7 ? 2 : 1;

        setClearResult({
          score: summary.score,
          coins: summary.coins,
          totalCoins: summary.totalCoins,
          stars,
          quizCorrect: quizStatsRef.current.correct,
          quizTotal: quizStatsRef.current.total,
        });

        onStageFinished({
          stageId: stage.id,
          score: summary.score,
          collectedCoins: summary.coins,
          totalCoins: summary.totalCoins,
          revivalCount: summary.revivalsUsed,
          quizTotal: quizStatsRef.current.total,
          quizCorrect: quizStatsRef.current.correct,
          playTimeSec: summary.playTimeSec,
          isCleared: true,
          stars,
        });
      },
      onPauseRequest: () => {
        setPaused((prev) => {
          const next = !prev;
          engineRef.current?.setFrozen(next);
          return next;
        });
      },
    });

    engineRef.current = engine;
    engine.start();

    return () => {
      window.removeEventListener('resize', resize);
      engine.destroy();
      engineRef.current = null;
      soundService.setBgm('home');
    };
    // Intentionally recreate engine only when stage changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.id]);

  // Item hotkey K = use potion if damaged else shield
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeQuiz || paused || gameOver || clearResult) return;
      if (e.key.toLowerCase() === 'k') {
        handleUsePotion();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleUsePotion = () => {
    if (user.inventory.potion <= 0 || !engineRef.current) return;
    if (engineRef.current.usePotion()) {
      onUseItem('potion');
    }
  };

  const handleUseShield = () => {
    if (user.inventory.shield <= 0 || !engineRef.current) return;
    if (engineRef.current.activateShield()) {
      onUseItem('shield');
    }
  };

  const handleUseDoubleCoin = () => {
    if (user.inventory.doubleCoin <= 0 || !engineRef.current) return;
    if (engineRef.current.activateDoubleCoin()) {
      onUseItem('doubleCoin');
    }
  };

  const handleTogglePause = () => {
    if (activeQuiz || gameOver || clearResult) return;
    soundService.playClick();
    setPaused((prev) => {
      const next = !prev;
      engineRef.current?.setFrozen(next);
      return next;
    });
  };

  const handleQuizAnswerSubmit = useCallback(
    (payload: { selectedOptionId: string | null; isCorrect: boolean; isTimeout: boolean; responseTimeSec: number }) => {
      if (!activeQuiz) return;
      quizStatsRef.current.total++;
      if (payload.isCorrect) quizStatsRef.current.correct++;
      onQuizAnswer({
        question: activeQuiz.question,
        mode: activeQuiz.mode,
        stageId: stage.id,
        ...payload,
      });
    },
    [activeQuiz, onQuizAnswer, stage.id]
  );

  const handleQuizContinue = (isCorrect: boolean) => {
    const mode = activeQuiz?.mode;
    setActiveQuiz(null);
    if (!engineRef.current) return;

    if (mode === 'revival') {
      if (isCorrect) {
        engineRef.current.revivePlayer();
      } else {
        setGameOver(true);
        onStageFinished({
          stageId: stage.id,
          score: hud.score,
          collectedCoins: hud.coins,
          totalCoins: hud.totalCoins,
          revivalCount: hud.revivalsUsed,
          quizTotal: quizStatsRef.current.total,
          quizCorrect: quizStatsRef.current.correct,
          playTimeSec: hud.playTimeSec,
          isCleared: false,
          stars: 0,
        });
      }
    } else if (mode === 'boss') {
      if (isCorrect) {
        engineRef.current.completeBossClear();
      } else {
        // On wrong boss quiz, allow one retry question if player still has revival attempts, else end game
        if (hud.revivalsUsed < hud.maxRevivals) {
          openQuiz('boss');
        } else {
          setGameOver(true);
        }
      }
    }
  };

  const handleRestart = (isFromGameOver = false) => {
    if (isFromGameOver) onRetryAfterGameOver();
    soundService.playClick();
    quizStatsRef.current = { total: 0, correct: 0 };
    usedQIdsRef.current = [];
    setPaused(false);
    setActiveQuiz(null);
    setGameOver(false);
    setClearResult(null);
    engineRef.current?.restart();
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-[#30304A] select-none overflow-hidden">
      {/* Top Game HUD */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2 bg-[#FFF8E7] border-b-[3px] border-[#30304A]">
        {/* Left: Character + Hearts + Shield */}
        <div className="flex items-center gap-2.5">
          <div className="bg-[#FFE58A] border-2 border-[#30304A] rounded-lg p-0.5">
            <CharacterSprite characterId={user.characterId} skinId={user.activeSkin} size={34} />
          </div>
          <div>
            <div className="flex items-center gap-1">
              {Array.from({ length: hud.maxHp }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-5 h-5 ${i < hud.hp ? 'fill-[#FF6B6B] text-[#30304A]' : 'fill-[#E2DDD0] text-[#8B8B9E]'}`}
                />
              ))}
              {hud.shieldActive && (
                <Shield className="w-4 h-4 fill-[#A8D8FF] text-[#30304A] ml-1" aria-label="Shield active" />
              )}
            </div>
            <p className="text-[11px] font-bold text-[#5C5C7A] tabular-nums">
              {t.revivalQuiz} {hud.maxRevivals - hud.revivalsUsed}/{hud.maxRevivals}
            </p>
          </div>
        </div>

        {/* Center: Stage name + Progress */}
        <div className="hidden md:flex flex-col items-center min-w-[200px]">
          <span className="font-game text-sm text-[#30304A]">
            STAGE {stage.number} · {stage.name[language]}
          </span>
          <div className="w-52 h-3 bg-[#E9E2D0] border-2 border-[#30304A] rounded-full overflow-hidden mt-0.5">
            <div
              className="h-full bg-[#A8E6CF] transition-[width] duration-150"
              style={{ width: `${hud.progressPct}%` }}
            />
          </div>
        </div>

        {/* Right: Coins, Score, Pause */}
        <div className="flex items-center gap-2.5">
          {hud.doubleCoinTimer > 0 && (
            <span className="text-xs font-bold text-[#8B5E00] bg-[#FFE58A] px-2 py-0.5 rounded border-2 border-[#30304A] tabular-nums">
              2x {hud.doubleCoinTimer}s
            </span>
          )}
          <div className="flex items-center gap-1 text-sm font-bold text-[#30304A] tabular-nums">
            <Coins className="w-4 h-4 text-[#D99B16]" />
            {hud.coins}/{hud.totalCoins}
          </div>
          <div className="hidden sm:flex items-center gap-1 text-sm font-bold text-[#30304A] tabular-nums">
            <Star className="w-4 h-4 text-[#E09F3E]" />
            {hud.score}
          </div>
          <button
            type="button"
            onClick={handleTogglePause}
            aria-label={t.paused}
            className="pixel-btn pixel-btn-sm bg-[#FFE58A] px-2.5 py-1.5 text-[#30304A]"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Playable Canvas */}
      <div className="relative flex-1 w-full min-h-0 overflow-hidden bg-[#A8D8FF]">
        <canvas ref={canvasRef} className="w-full h-full block pixelated" />

        {/* Subtle PC key legend (desktop only, bottom center top of safe edge) */}
        <div className="hidden lg:flex pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 items-center gap-3 px-3.5 py-1.5 bg-[#FFF8E7]/85 border-2 border-[#30304A] rounded-lg text-xs font-bold text-[#30304A]">
          <span>←/→ A/D 이동</span>
          <span aria-hidden="true">·</span>
          <span>Space/W 점프</span>
          <span aria-hidden="true">·</span>
          <span>J 공격</span>
          <span aria-hidden="true">·</span>
          <span>K 물약</span>
          <span aria-hidden="true">·</span>
          <span>ESC 일시정지</span>
        </div>

        {/* Item Bar (left bottom on desktop, top-left floating on mobile) */}
        <div className="absolute left-3 top-3 sm:top-auto sm:bottom-3 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={handleUsePotion}
            disabled={user.inventory.potion <= 0 || hud.hp >= hud.maxHp}
            className="pixel-btn pixel-btn-sm bg-[#FFB5B5] px-2.5 py-1.5 text-xs text-[#30304A] tabular-nums"
            title="생명 물약 (K)"
          >
            <Heart className="w-3.5 h-3.5 fill-[#FF6B6B]" />
            {user.inventory.potion}
          </button>
          <button
            type="button"
            onClick={handleUseShield}
            disabled={user.inventory.shield <= 0 || hud.shieldActive}
            className="pixel-btn pixel-btn-sm bg-[#A8D8FF] px-2.5 py-1.5 text-xs text-[#30304A] tabular-nums"
            title="보호막"
          >
            <Shield className="w-3.5 h-3.5" />
            {user.inventory.shield}
          </button>
          <button
            type="button"
            onClick={handleUseDoubleCoin}
            disabled={user.inventory.doubleCoin <= 0}
            className="pixel-btn pixel-btn-sm bg-[#FFE58A] px-2.5 py-1.5 text-xs text-[#30304A] tabular-nums"
            title="더블 코인"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {user.inventory.doubleCoin}
          </button>
        </div>

        {/* Multi-touch Mobile Controls */}
        <div className="lg:hidden absolute inset-x-0 bottom-3 z-10 flex items-end justify-between px-4 pointer-events-none">
          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setInput('left', true)}
              onPointerUp={() => engineRef.current?.setInput('left', false)}
              onPointerCancel={() => engineRef.current?.setInput('left', false)}
              onPointerLeave={() => engineRef.current?.setInput('left', false)}
              className="w-14 h-14 flex items-center justify-center rounded-xl bg-[#FFF8E7]/85 border-[3px] border-[#30304A] active:bg-[#FFE58A] touch-action-none"
              aria-label="Move Left"
            >
              <ArrowLeft className="w-6 h-6 text-[#30304A]" />
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setInput('right', true)}
              onPointerUp={() => engineRef.current?.setInput('right', false)}
              onPointerCancel={() => engineRef.current?.setInput('right', false)}
              onPointerLeave={() => engineRef.current?.setInput('right', false)}
              className="w-14 h-14 flex items-center justify-center rounded-xl bg-[#FFF8E7]/85 border-[3px] border-[#30304A] active:bg-[#FFE58A] touch-action-none"
              aria-label="Move Right"
            >
              <ArrowRight className="w-6 h-6 text-[#30304A]" />
            </button>
          </div>
          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              type="button"
              onPointerDown={() => engineRef.current?.triggerAttack()}
              className="w-14 h-14 flex items-center justify-center rounded-xl bg-[#FFB5B5]/90 border-[3px] border-[#30304A] active:brightness-95 touch-action-none"
              aria-label="Attack"
            >
              <Sword className="w-6 h-6 text-[#30304A]" />
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setInput('jump', true)}
              onPointerUp={() => engineRef.current?.setInput('jump', false)}
              onPointerCancel={() => engineRef.current?.setInput('jump', false)}
              onPointerLeave={() => engineRef.current?.setInput('jump', false)}
              className="w-14 h-14 flex items-center justify-center rounded-xl bg-[#A8E6CF]/90 border-[3px] border-[#30304A] active:brightness-95 touch-action-none"
              aria-label="Jump"
            >
              <ArrowUp className="w-6 h-6 text-[#30304A]" />
            </button>
          </div>
        </div>
      </div>

      {/* Active Quiz Overlay (Revival or Boss) */}
      {activeQuiz && (
        <QuizModal
          question={activeQuiz.question}
          mode={activeQuiz.mode}
          language={language}
          characterId={user.characterId}
          skinId={user.activeSkin}
          timerEnabled={user.settings.quizTimerEnabled}
          hintCount={user.inventory.hint}
          timeExtendCount={user.inventory.timeExtend}
          bossName={activeQuiz.mode === 'boss' ? stage.bossName[language] : undefined}
          onUseHint={() => onUseItem('hint')}
          onUseTimeExtend={() => onUseItem('timeExtend')}
          onChangeLanguage={onChangeLanguage}
          onAnswerSubmit={handleQuizAnswerSubmit}
          onContinue={handleQuizContinue}
          onGiveUp={
            activeQuiz.mode === 'revival'
              ? () => {
                  setActiveQuiz(null);
                  setGameOver(true);
                }
              : undefined
          }
        />
      )}

      {/* Pause Modal */}
      {paused && !activeQuiz && !gameOver && !clearResult && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#30304A]/65 p-4">
          <div className="pixel-box w-full max-w-sm p-6 text-center space-y-4 animate-kq-pop">
            <h2 className="font-game text-2xl text-[#30304A]">{t.paused}</h2>
            <p className="text-sm text-[#5C5C7A]">
              STAGE {stage.number} · {stage.name[language]}
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button onClick={handleTogglePause} className="pixel-btn bg-[#A8E6CF] py-2.5 text-[#30304A]">
                <Play className="w-4 h-4" />
                {t.resume}
              </button>
              <button onClick={() => handleRestart(false)} className="pixel-btn bg-[#FFE58A] py-2.5 text-[#30304A]">
                <RotateCcw className="w-4 h-4" />
                {t.restart}
              </button>
              <button onClick={onExitToMap} className="pixel-btn bg-[#F3EFE4] py-2.5 text-[#30304A]">
                <Map className="w-4 h-4" />
                {t.exitToMap}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage Clear Modal */}
      {clearResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#30304A]/70 p-4">
          <div className="pixel-box w-full max-w-md p-6 text-center space-y-4 animate-kq-pop">
            <div className="flex justify-center">
              <CharacterSprite characterId={user.characterId} skinId={user.activeSkin} frame="victory" size={84} />
            </div>
            <h2 className="font-game text-3xl text-[#30304A]">{t.stageClear}</h2>
            <div className="flex justify-center gap-2">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-10 h-10 ${
                    n <= clearResult.stars ? 'fill-[#FFE58A] text-[#30304A]' : 'fill-[#E9E2D0] text-[#9A9AA8]'
                  }`}
                />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 text-sm tabular-nums pt-1">
              <div className="pixel-box-soft p-2.5 bg-white">
                <p className="text-xs text-[#5C5C7A]">Score</p>
                <p className="font-bold text-lg">{clearResult.score}</p>
              </div>
              <div className="pixel-box-soft p-2.5 bg-white">
                <p className="text-xs text-[#5C5C7A]">{t.coins}</p>
                <p className="font-bold text-lg">
                  {clearResult.coins}/{clearResult.totalCoins}
                </p>
              </div>
              <div className="pixel-box-soft p-2.5 bg-white">
                <p className="text-xs text-[#5C5C7A]">Quiz</p>
                <p className="font-bold text-lg">
                  {clearResult.quizCorrect}/{clearResult.quizTotal}
                </p>
              </div>
            </div>
            <p className="text-xs text-[#5C5C7A]">
              ★ 클리어 · ★★ 코인 70%↑ · ★★★ 코인 70%↑ & 퀴즈 전부 정답
            </p>
            <div className="flex gap-2.5 pt-2">
              <button onClick={() => handleRestart(false)} className="pixel-btn flex-1 bg-[#FFE58A] py-2.5 text-[#30304A]">
                <RotateCcw className="w-4 h-4" />
                {t.restart}
              </button>
              <button onClick={onExitToMap} className="pixel-btn flex-1 bg-[#A8E6CF] py-2.5 text-[#30304A]">
                <Map className="w-4 h-4" />
                {t.worldMap}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#30304A]/75 p-4">
          <div className="pixel-box w-full max-w-sm p-6 text-center space-y-4 animate-kq-pop">
            <div className="flex justify-center">
              <CharacterSprite characterId={user.characterId} skinId={user.activeSkin} frame="hit" size={76} />
            </div>
            <h2 className="font-game text-3xl text-[#B83232]">{t.gameOver}</h2>
            <p className="text-sm text-[#5C5C7A]">
              {language === 'en'
                ? 'Wrong answers were saved to your Error Notes for review!'
                : language === 'vi'
                ? 'Câu sai đã được lưu vào Sổ lỗi sai để bạn ôn lại!'
                : '틀린 문제는 오답노트에 저장되었어요. 복습하고 다시 도전해 보세요!'}
            </p>
            <div className="flex gap-2.5 pt-2">
              <button onClick={() => handleRestart(true)} className="pixel-btn flex-1 bg-[#FFE58A] py-2.5 text-[#30304A]">
                <RotateCcw className="w-4 h-4" />
                {t.restart}
              </button>
              <button onClick={onExitToMap} className="pixel-btn flex-1 bg-[#F3EFE4] py-2.5 text-[#30304A]">
                <Map className="w-4 h-4" />
                {t.worldMap}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
