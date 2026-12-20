import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Lightbulb, ShieldAlert, XCircle } from 'lucide-react';
import { CATEGORY_LABELS, Q_DIFFICULTY_LABELS, UI_TEXT } from '../data/i18n';
import { shuffleOptions } from '../services/quizEngine';
import { soundService } from '../services/sound';
import { CharacterId, Language, QuizMode, QuizOption, QuizQuestion, SkinId } from '../types';
import { CharacterSprite } from './PixelSprite';

interface Props {
  question: QuizQuestion;
  mode: QuizMode;
  language: Language;
  characterId: CharacterId;
  skinId: SkinId;
  timerEnabled: boolean;
  hintCount: number;
  timeExtendCount: number;
  bossName?: string;
  onUseHint: () => boolean;
  onUseTimeExtend: () => boolean;
  onChangeLanguage: (lang: Language) => void;
  onAnswerSubmit: (payload: {
    selectedOptionId: string | null;
    isCorrect: boolean;
    isTimeout: boolean;
    responseTimeSec: number;
  }) => void;
  onContinue: (isCorrect: boolean) => void;
  onGiveUp?: () => void;
}

const OPTION_CIRCLES = ['①', '②', '③', '④'];

export function QuizModal({
  question,
  mode,
  language,
  characterId,
  skinId,
  timerEnabled,
  hintCount,
  timeExtendCount,
  bossName,
  onUseHint,
  onUseTimeExtend,
  onChangeLanguage,
  onAnswerSubmit,
  onContinue,
  onGiveUp,
}: Props) {
  const t = UI_TEXT[language];
  const shuffledOptions = useMemo<QuizOption[]>(() => shuffleOptions(question.options), [question.questionId]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isTimeout, setIsTimeout] = useState(false);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(20);
  const [hintUsed, setHintUsed] = useState(false);
  const [timeExtUsed, setTimeExtUsed] = useState(false);
  const startRef = useRef<number>(Date.now());
  const submittedRef = useRef(false);

  useEffect(() => {
    setSelectedId(null);
    setSubmitted(false);
    setIsTimeout(false);
    setEliminatedIds([]);
    setTimeLeft(mode === 'boss' ? 25 : 20);
    setHintUsed(false);
    setTimeExtUsed(false);
    startRef.current = Date.now();
    submittedRef.current = false;
  }, [question.questionId, mode]);

  useEffect(() => {
    if (!timerEnabled || submitted) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (!submittedRef.current) {
            submittedRef.current = true;
            setIsTimeout(true);
            setSubmitted(true);
            soundService.playWrong();
            const elapsed = Math.round((Date.now() - startRef.current) / 100) / 10;
            onAnswerSubmit({
              selectedOptionId: null,
              isCorrect: false,
              isTimeout: true,
              responseTimeSec: elapsed,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerEnabled, submitted, onAnswerSubmit]);

  const isCorrect = submitted && !isTimeout && selectedId === question.correctOptionId;

  const handleSubmit = () => {
    if (!selectedId || submittedRef.current) return;
    submittedRef.current = true;
    const correct = selectedId === question.correctOptionId;
    const elapsed = Math.round((Date.now() - startRef.current) / 100) / 10;
    setSubmitted(true);
    if (correct) soundService.playCorrect();
    else soundService.playWrong();
    onAnswerSubmit({
      selectedOptionId: selectedId,
      isCorrect: correct,
      isTimeout: false,
      responseTimeSec: elapsed,
    });
  };

  const handleHint = () => {
    if (submitted || hintUsed || hintCount <= 0) return;
    if (!onUseHint()) return;
    const wrongOpts = shuffledOptions.filter((o) => o.id !== question.correctOptionId);
    const toRemove = wrongOpts.slice(0, 2).map((o) => o.id);
    setEliminatedIds(toRemove);
    if (selectedId && toRemove.includes(selectedId)) setSelectedId(null);
    setHintUsed(true);
    soundService.playClick();
  };

  const handleExtendTime = () => {
    if (submitted || !timerEnabled || timeExtUsed || timeExtendCount <= 0) return;
    if (!onUseTimeExtend()) return;
    setTimeLeft((p) => p + 10);
    setTimeExtUsed(true);
    soundService.playClick();
  };

  const titleLabel =
    mode === 'revival'
      ? t.revivalQuiz
      : mode === 'boss'
      ? `${t.bossQuiz}${bossName ? ` · ${bossName}` : ''}`
      : mode === 'review' || mode === 'dungeon'
      ? t.reviewQuiz
      : t.practiceQuiz;

  const headerBg =
    mode === 'revival'
      ? 'bg-[#FFB5B5]'
      : mode === 'boss'
      ? 'bg-[#FFE58A]'
      : mode === 'dungeon'
      ? 'bg-[#C8B6FF]'
      : 'bg-[#A8D8FF]';

  const correctOption = shuffledOptions.find((o) => o.id === question.correctOptionId);
  const selectedOption = shuffledOptions.find((o) => o.id === selectedId);
  const wrongReason =
    !isCorrect && !isTimeout && selectedId ? question.wrongExplanations[selectedId]?.[language] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#30304A]/70 backdrop-blur-[2px] p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`pixel-box w-full max-w-2xl max-h-[92vh] overflow-y-auto kq-scroll animate-kq-pop ${
          submitted && !isCorrect ? 'animate-kq-shake' : ''
        }`}
      >
        {/* Top bar */}
        <div className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b-[3px] border-[#30304A] ${headerBg}`}>
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-5 h-5 shrink-0 text-[#30304A]" />
            <h2 className="font-game text-lg sm:text-xl text-[#30304A] truncate">{titleLabel}</h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Explanation language toggle */}
            <div className="flex items-center bg-[#FFF8E7] border-2 border-[#30304A] rounded-lg overflow-hidden text-xs font-bold">
              {(['ko', 'en', 'vi'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onChangeLanguage(lang)}
                  className={`px-2 py-1 transition-colors cursor-pointer ${
                    language === lang ? 'bg-[#30304A] text-[#FFF8E7]' : 'text-[#30304A] hover:bg-[#FFE58A]/50'
                  }`}
                >
                  {lang === 'ko' ? '한' : lang === 'en' ? 'EN' : 'VI'}
                </button>
              ))}
            </div>

            {timerEnabled && !submitted && (
              <div
                className={`flex items-center gap-1 px-2.5 py-1 border-2 border-[#30304A] rounded-lg text-sm font-bold tabular-nums ${
                  timeLeft <= 5 ? 'bg-[#FF7F7F] text-white' : 'bg-[#FFF8E7] text-[#30304A]'
                }`}
              >
                <Clock className="w-4 h-4" />
                {timeLeft}s
              </div>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Unboxed clean metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#5C5C7A] font-medium">
            <div className="flex items-center gap-2">
              <span>{Q_DIFFICULTY_LABELS[question.difficulty][language]}</span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[question.category][language]}</span>
              <span aria-hidden="true">·</span>
              <span>{question.tags[0]}</span>
            </div>
            {!submitted && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleHint}
                  disabled={hintUsed || hintCount <= 0}
                  className="pixel-btn pixel-btn-sm bg-[#A8E6CF] px-2.5 py-1 text-xs text-[#30304A]"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  {t.hint} ({hintCount})
                </button>
                {timerEnabled && (
                  <button
                    type="button"
                    onClick={handleExtendTime}
                    disabled={timeExtUsed || timeExtendCount <= 0}
                    className="pixel-btn pixel-btn-sm bg-[#FFE58A] px-2.5 py-1 text-xs text-[#30304A]"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {t.timeExtend} ({timeExtendCount})
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Question text (always Korean per PRD 5.2) */}
          <div className="pixel-box-soft p-4 sm:p-5 bg-white">
            <p className="text-lg sm:text-xl font-bold text-[#30304A] leading-relaxed whitespace-pre-line">
              {question.question}
            </p>
          </div>

          {/* 2x2 Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {shuffledOptions.map((opt, idx) => {
              const eliminated = eliminatedIds.includes(opt.id);
              const isSelected = selectedId === opt.id;
              const isRight = opt.id === question.correctOptionId;

              let btnStyle = 'bg-white text-[#30304A] hover:bg-[#FFF3C4]';
              if (submitted) {
                if (isRight) btnStyle = 'bg-[#A8E6CF] text-[#174A36]';
                else if (isSelected && !isRight) btnStyle = 'bg-[#FFB5B5] text-[#6B1D1D]';
                else btnStyle = 'bg-[#F3EFE4] text-[#808096] opacity-75';
              } else if (isSelected) {
                btnStyle = 'bg-[#A8D8FF] text-[#183153]';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={submitted || eliminated}
                  onClick={() => {
                    soundService.playClick();
                    setSelectedId(opt.id);
                  }}
                  className={`pixel-btn justify-start text-left px-4 py-3.5 text-sm sm:text-base font-bold whitespace-normal leading-snug ${btnStyle} ${
                    eliminated ? 'opacity-30 line-through' : ''
                  }`}
                >
                  <span className="shrink-0 font-game text-lg">{OPTION_CIRCLES[idx]}</span>
                  <span className="flex-1">{opt.text}</span>
                  {submitted && isRight && <CheckCircle2 className="w-5 h-5 shrink-0 text-[#1F7A56]" />}
                  {submitted && isSelected && !isRight && <XCircle className="w-5 h-5 shrink-0 text-[#B83232]" />}
                </button>
              );
            })}
          </div>

          {/* Feedback / Explanation after submit */}
          {submitted && (
            <div className="space-y-4 pt-2">
              <div
                className={`flex items-center gap-3 p-4 rounded-xl border-[3px] border-[#30304A] ${
                  isCorrect ? 'bg-[#A8E6CF]' : 'bg-[#FFB5B5]'
                }`}
              >
                <CharacterSprite
                  characterId={characterId}
                  skinId={skinId}
                  frame={isCorrect ? 'victory' : 'hit'}
                  size={52}
                />
                <div className="min-w-0">
                  <div className="font-game text-lg sm:text-xl text-[#30304A] flex items-center gap-1.5">
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-[#174A36]" />
                        <span>
                          {mode === 'revival'
                            ? t.reviveSuccess
                            : mode === 'boss'
                            ? t.bossDefeated
                            : language === 'en'
                            ? 'Correct!'
                            : language === 'vi'
                            ? 'Chính xác!'
                            : '정답입니다!'}
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-[#7A1C1C]" />
                        <span>
                          {isTimeout
                            ? t.timeoutLabel
                            : language === 'en'
                            ? 'Incorrect — saved to Error Notes'
                            : language === 'vi'
                            ? 'Chưa đúng — đã lưu vào Sổ lỗi sai'
                            : '오답이에요 — 오답노트에 저장되었어요'}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-[#30304A]/85 mt-1">
                    {!isCorrect && selectedOption && (
                      <span className="mr-3">
                        {t.selectedAnswer}: <strong>{selectedOption.text}</strong>
                      </span>
                    )}
                    <span>
                      {t.correctAnswer}: <strong>{correctOption?.text}</strong>
                    </span>
                  </p>
                </div>
              </div>

              {/* Explanation & Why Wrong */}
              <div className="pixel-box-soft p-4 bg-white space-y-3 text-sm text-[#30304A]">
                <div>
                  <h3 className="font-bold text-[#30304A] mb-1">
                    {!isCorrect ? t.whyWrong : language === 'en' ? 'Explanation' : language === 'vi' ? 'Giải thích' : '해설'}
                  </h3>
                  {wrongReason && <p className="text-[#8C2D2D] mb-1.5 leading-relaxed">{wrongReason}</p>}
                  <p className="leading-relaxed">{question.explanation[language]}</p>
                </div>

                <div className="pt-2 border-t border-[#30304A]/15">
                  <h3 className="font-bold text-[#30304A] mb-1">{t.learningTip}</h3>
                  <p className="text-[#3D5A80] font-medium leading-relaxed">{question.learningTip[language]}</p>
                </div>

                {question.comparison && question.comparison.length > 0 && (
                  <div className="pt-2 border-t border-[#30304A]/15">
                    <h3 className="font-bold text-[#30304A] mb-2">{t.comparisonTitle}</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm border-collapse">
                        <tbody>
                          {question.comparison.map((row) => (
                            <tr key={row.form} className="border-b border-[#30304A]/10 last:border-b-0">
                              <td className="py-1.5 pr-3 font-bold whitespace-nowrap">{row.form}</td>
                              <td className="py-1.5 pr-3 text-[#5C5C7A]">{row.meaning[language]}</td>
                              <td className="py-1.5 text-[#30304A]">{row.example}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {question.examples.length > 0 && (
                  <div className="pt-2 border-t border-[#30304A]/15">
                    <h3 className="font-bold text-[#30304A] mb-1">{t.extraExamples}</h3>
                    <ul className="space-y-1 text-xs sm:text-sm">
                      {question.examples.map((ex, i) => (
                        <li key={i} className="leading-relaxed">
                          <span className="font-medium">{ex.ko}</span>
                          {language !== 'ko' && <span className="text-[#5C5C7A] ml-2">— {ex[language]}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {!submitted ? (
              <>
                {onGiveUp ? (
                  <button
                    type="button"
                    onClick={onGiveUp}
                    className="pixel-btn pixel-btn-sm bg-[#F3EFE4] px-4 py-2 text-sm text-[#5C5C7A]"
                  >
                    {t.giveUp}
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  disabled={!selectedId}
                  onClick={handleSubmit}
                  className="pixel-btn bg-[#FFE58A] px-6 py-2.5 text-base text-[#30304A] ml-auto"
                >
                  {t.submit}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onContinue(isCorrect)}
                className={`pixel-btn px-7 py-2.5 text-base text-[#30304A] ml-auto ${
                  isCorrect ? 'bg-[#A8E6CF]' : 'bg-[#FFE58A]'
                }`}
              >
                {t.next}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
