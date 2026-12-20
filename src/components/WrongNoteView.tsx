import { useMemo, useState } from 'react';
import { BookOpen, Heart, RotateCcw, Search, Sparkles } from 'lucide-react';
import { QUESTION_BY_ID } from '../data/questions';
import { CATEGORY_LABELS, MASTERY_LABELS, Q_DIFFICULTY_LABELS, UI_TEXT } from '../data/i18n';
import { findSimilarQuestion, formatRelativeReview } from '../services/quizEngine';
import {
  Language,
  QuestionCategory,
  QuestionDifficulty,
  QuizQuestion,
  ReviewProgress,
} from '../types';

type NoteFilter = 'all' | 'recent' | 'frequent' | 'due' | 'mastered' | 'favorite';

interface Props {
  reviewProgress: Record<string, ReviewProgress>;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onToggleFavorite: (questionId: string) => void;
  onStartQuiz: (question: QuizQuestion, mode: 'review' | 'practice') => void;
  onBackHome: () => void;
}

const OPTION_CIRCLES = ['①', '②', '③', '④'];

export function WrongNoteView({
  reviewProgress,
  language,
  onChangeLanguage,
  onToggleFavorite,
  onStartQuiz,
  onBackHome,
}: Props) {
  const t = UI_TEXT[language];
  const [filter, setFilter] = useState<NoteFilter>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | QuestionDifficulty>('all');
  const [catFilter, setCatFilter] = useState<'all' | QuestionCategory>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const items = useMemo(() => {
    const now = Date.now();
    let list = Object.values(reviewProgress)
      .filter((rp) => rp.wrongCount > 0 && QUESTION_BY_ID[rp.questionId]);

    if (filter === 'due') {
      list = list.filter((r) => r.masteryStatus !== 'mastered' && new Date(r.nextReviewAt).getTime() <= now);
    } else if (filter === 'mastered') {
      list = list.filter((r) => r.masteryStatus === 'mastered');
    } else if (filter === 'favorite') {
      list = list.filter((r) => r.isFavorite);
    }

    if (diffFilter !== 'all') {
      list = list.filter((r) => QUESTION_BY_ID[r.questionId].difficulty === diffFilter);
    }
    if (catFilter !== 'all') {
      list = list.filter((r) => QUESTION_BY_ID[r.questionId].category === catFilter);
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((r) => {
        const item = QUESTION_BY_ID[r.questionId];
        return (
          item.question.toLowerCase().includes(q) ||
          item.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          item.explanation[language].toLowerCase().includes(q)
        );
      });
    }

    if (filter === 'frequent') {
      list.sort((a, b) => b.wrongCount - a.wrongCount);
    } else {
      list.sort((a, b) => new Date(b.lastWrongAt).getTime() - new Date(a.lastWrongAt).getTime());
    }
    return list;
  }, [reviewProgress, filter, diffFilter, catFilter, query, language]);

  const selectedRp = selectedId ? reviewProgress[selectedId] : null;
  const selectedQuestion = selectedRp ? QUESTION_BY_ID[selectedRp.questionId] : null;

  const filterTabs: { id: NoteFilter; label: string }[] = [
    { id: 'all', label: language === 'en' ? 'All' : language === 'vi' ? 'Tất cả' : '전체' },
    { id: 'recent', label: language === 'en' ? 'Recent' : language === 'vi' ? 'Gần đây' : '최근 틀린' },
    { id: 'frequent', label: language === 'en' ? 'Frequent' : language === 'vi' ? 'Hay sai' : '자주 틀린' },
    { id: 'due', label: t.dueReview },
    { id: 'mastered', label: language === 'en' ? 'Mastered' : language === 'vi' ? 'Đã thuộc' : '학습 완료' },
    { id: 'favorite', label: t.favorite },
  ];

  // Detail View (PRD §6.3)
  if (selectedRp && selectedQuestion) {
    const mastery = MASTERY_LABELS[selectedRp.masteryStatus][language];
    const wrongOpt = selectedQuestion.options.find((o) => o.id === selectedRp.lastSelectedOptionId);
    const correctOpt = selectedQuestion.options.find((o) => o.id === selectedQuestion.correctOptionId);
    const wrongReason = selectedRp.lastSelectedOptionId
      ? selectedQuestion.wrongExplanations[selectedRp.lastSelectedOptionId]?.[language]
      : null;

    return (
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => setSelectedId(null)}
            className="pixel-btn pixel-btn-sm bg-[#FFF8E7] px-4 py-2 text-sm text-[#30304A]"
          >
            ← {t.back}
          </button>
          <div className="flex items-center bg-[#FFF8E7] border-2 border-[#30304A] rounded-lg overflow-hidden text-xs font-bold">
            {(['ko', 'en', 'vi'] as Language[]).map((lang) => (
              <button
                key={lang}
                onClick={() => onChangeLanguage(lang)}
                className={`px-2.5 py-1 cursor-pointer ${
                  language === lang ? 'bg-[#30304A] text-[#FFF8E7]' : 'text-[#30304A]'
                }`}
              >
                {lang === 'ko' ? '한국어' : lang === 'en' ? 'EN' : 'VI'}
              </button>
            ))}
          </div>
        </div>

        <article className="pixel-box p-5 sm:p-7 space-y-5 bg-[#FFF8E7]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#30304A]/15 pb-3">
            <div>
              <h1 className="font-game text-xl sm:text-2xl text-[#30304A] flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                {t.wrongNote} #{selectedQuestion.questionId.toUpperCase()}
              </h1>
              <p className="text-xs sm:text-sm text-[#5C5C7A] mt-1">
                {Q_DIFFICULTY_LABELS[selectedQuestion.difficulty][language]} ·{' '}
                {CATEGORY_LABELS[selectedQuestion.category][language]} · {selectedQuestion.tags.join(', ')}
              </p>
            </div>
            <span className="text-sm font-bold" style={{ color: mastery.color }}>
              {mastery.symbol} {mastery.text}
            </span>
          </div>

          <div className="pixel-box-soft p-4 bg-white space-y-3">
            <p className="text-lg font-bold text-[#30304A] whitespace-pre-line">{selectedQuestion.question}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-sm">
              {selectedQuestion.options.map((opt, idx) => {
                const isRight = opt.id === selectedQuestion.correctOptionId;
                const isMine = opt.id === selectedRp.lastSelectedOptionId;
                return (
                  <div
                    key={opt.id}
                    className={`px-3 py-2 rounded-lg border-2 ${
                      isRight
                        ? 'bg-[#A8E6CF]/60 border-[#38A178] font-bold'
                        : isMine
                        ? 'bg-[#FFB5B5]/60 border-[#B83232]'
                        : 'bg-[#FAF7F0] border-[#30304A]/15'
                    }`}
                  >
                    {OPTION_CIRCLES[idx]} {opt.text}
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm pt-2">
              <span className="text-[#8C2D2D] font-bold">
                ✕ {t.selectedAnswer}: {wrongOpt ? wrongOpt.text : t.timeoutLabel}
              </span>
              <span className="text-[#1F7A56] font-bold">
                ✓ {t.correctAnswer}: {correctOpt?.text}
              </span>
            </div>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <h2 className="font-bold text-[#30304A] mb-1">{t.whyWrong}</h2>
              {wrongReason && <p className="text-[#8C2D2D] mb-1 leading-relaxed">{wrongReason}</p>}
              <p className="text-[#30304A] leading-relaxed">{selectedQuestion.explanation[language]}</p>
            </div>

            <div className="pt-3 border-t border-[#30304A]/15">
              <h2 className="font-bold text-[#30304A] mb-1">{t.learningTip}</h2>
              <p className="text-[#3D5A80] font-medium leading-relaxed">{selectedQuestion.learningTip[language]}</p>
            </div>

            {selectedQuestion.comparison && (
              <div className="pt-3 border-t border-[#30304A]/15">
                <h2 className="font-bold text-[#30304A] mb-2">{t.comparisonTitle}</h2>
                <div className="overflow-x-auto bg-white rounded-lg border-2 border-[#30304A]/15 p-3">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <tbody>
                      {selectedQuestion.comparison.map((row) => (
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

            <div className="pt-3 border-t border-[#30304A]/15">
              <h2 className="font-bold text-[#30304A] mb-1">{t.extraExamples}</h2>
              <ul className="space-y-1">
                {selectedQuestion.examples.map((ex, i) => (
                  <li key={i}>
                    <span className="font-medium">{ex.ko}</span>
                    {language !== 'ko' && <span className="text-[#5C5C7A] ml-2">— {ex[language]}</span>}
                  </li>
                ))}
              </ul>
            </div>

            {/* Study stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-[#30304A]/15 tabular-nums text-center">
              <div className="pixel-box-soft bg-white p-2.5">
                <p className="text-xs text-[#5C5C7A]">{language === 'en' ? 'Wrong Count' : language === 'vi' ? 'Số lần sai' : '누적 오답'}</p>
                <p className="font-bold text-base">{selectedRp.wrongCount}</p>
              </div>
              <div className="pixel-box-soft bg-white p-2.5">
                <p className="text-xs text-[#5C5C7A]">{language === 'en' ? 'Reviews' : language === 'vi' ? 'Lần ôn' : '복습 횟수'}</p>
                <p className="font-bold text-base">{selectedRp.reviewCount}</p>
              </div>
              <div className="pixel-box-soft bg-white p-2.5">
                <p className="text-xs text-[#5C5C7A]">{language === 'en' ? 'Streak' : language === 'vi' ? 'Chuỗi đúng' : '연속 정답'}</p>
                <p className="font-bold text-base">{selectedRp.correctStreak}</p>
              </div>
              <div className="pixel-box-soft bg-white p-2.5">
                <p className="text-xs text-[#5C5C7A]">{language === 'en' ? 'Next Review' : language === 'vi' ? 'Ôn tiếp' : '다음 복습'}</p>
                <p className="font-bold text-xs mt-1">{formatRelativeReview(selectedRp.nextReviewAt, language)}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              onClick={() => onStartQuiz(selectedQuestion, 'review')}
              className="pixel-btn bg-[#A8E6CF] px-4 py-2 text-sm text-[#30304A]"
            >
              <RotateCcw className="w-4 h-4" />
              {t.retry}
            </button>
            <button
              onClick={() => onStartQuiz(findSimilarQuestion(selectedQuestion, selectedQuestion.questionId), 'practice')}
              className="pixel-btn bg-[#A8D8FF] px-4 py-2 text-sm text-[#30304A]"
            >
              <Sparkles className="w-4 h-4" />
              {t.similarQuestion}
            </button>
            <button
              onClick={() => onToggleFavorite(selectedQuestion.questionId)}
              className={`pixel-btn px-4 py-2 text-sm text-[#30304A] ${
                selectedRp.isFavorite ? 'bg-[#FFB5B5]' : 'bg-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${selectedRp.isFavorite ? 'fill-[#FF6B6B]' : ''}`} />
              {t.favorite}
            </button>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-game text-2xl sm:text-3xl text-[#30304A]">{t.wrongNote}</h1>
          <p className="text-sm text-[#5C5C7A]">
            {language === 'en'
              ? 'Mistakes from gameplay are saved here automatically with spaced repetition.'
              : language === 'vi'
              ? 'Các câu sai khi chơi được lưu tự động để ôn lặp lại ngắt quãng.'
              : '게임·퀴즈에서 틀린 문제가 자동으로 저장되고 복습 주기를 관리해요.'}
          </p>
        </div>
        <button onClick={onBackHome} className="pixel-btn pixel-btn-sm bg-[#FFF8E7] px-4 py-2 text-sm text-[#30304A]">
          {t.home}
        </button>
      </div>

      {/* Filters & Search */}
      <div className="pixel-box p-4 space-y-3 bg-[#FFF8E7]">
        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs sm:text-sm font-bold rounded-lg border-2 cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-[#30304A] text-[#FFF8E7] border-[#30304A]'
                  : 'bg-white text-[#30304A] border-[#30304A]/25 hover:border-[#30304A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#5C5C7A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border-2 border-[#30304A] rounded-lg focus:outline-none"
            />
          </div>
          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value as 'all' | QuestionDifficulty)}
            className="px-3 py-2 text-sm font-bold bg-white border-2 border-[#30304A] rounded-lg"
          >
            <option value="all">{language === 'en' ? 'All levels' : language === 'vi' ? 'Mọi cấp độ' : '전체 난이도'}</option>
            <option value="beginner">{Q_DIFFICULTY_LABELS.beginner[language]}</option>
            <option value="intermediate">{Q_DIFFICULTY_LABELS.intermediate[language]}</option>
            <option value="advanced">{Q_DIFFICULTY_LABELS.advanced[language]}</option>
          </select>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'all' | QuestionCategory)}
            className="px-3 py-2 text-sm font-bold bg-white border-2 border-[#30304A] rounded-lg"
          >
            <option value="all">{language === 'en' ? 'All types' : language === 'vi' ? 'Mọi dạng' : '전체 영역'}</option>
            {(Object.keys(CATEGORY_LABELS) as QuestionCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat][language]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="pixel-box p-10 text-center space-y-3 bg-[#FFF8E7]">
          <BookOpen className="w-10 h-10 text-[#5C5C7A] mx-auto" />
          <h2 className="font-game text-xl text-[#30304A]">
            {Object.keys(reviewProgress).length === 0
              ? language === 'en'
                ? 'No wrong answers yet!'
                : language === 'vi'
                ? 'Chưa có câu sai nào!'
                : '아직 저장된 오답이 없어요!'
              : language === 'en'
              ? 'No items match this filter'
              : language === 'vi'
              ? 'Không có mục nào khớp bộ lọc'
              : '조건에 맞는 오답이 없어요'}
          </h2>
          <p className="text-sm text-[#5C5C7A]">
            {language === 'en'
              ? 'Play a stage or try a quiz — wrong answers appear here automatically.'
              : language === 'vi'
              ? 'Chơi một màn hoặc làm câu đố để lưu tự động.'
              : '게임을 플레이하거나 퀴즈를 풀면 틀린 문제가 여기에 자동으로 정리됩니다.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((rp) => {
            const q = QUESTION_BY_ID[rp.questionId];
            const mastery = MASTERY_LABELS[rp.masteryStatus][language];
            return (
              <div
                key={rp.questionId}
                onClick={() => setSelectedId(rp.questionId)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setSelectedId(rp.questionId);
                }}
                className="pixel-box p-4 bg-[#FFF8E7] hover:bg-white transition-colors cursor-pointer space-y-3 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-medium text-[#5C5C7A]">
                    {Q_DIFFICULTY_LABELS[q.difficulty][language]} · {CATEGORY_LABELS[q.category][language]} ·{' '}
                    {q.tags[0]}
                  </div>
                  <span className="text-xs font-bold shrink-0" style={{ color: mastery.color }}>
                    {mastery.symbol} {mastery.text}
                  </span>
                </div>
                <p className="font-bold text-[#30304A] line-clamp-2 leading-snug">{q.question}</p>
                <div className="flex items-center justify-between text-xs text-[#5C5C7A] pt-2 border-t border-[#30304A]/12 tabular-nums">
                  <span>
                    {language === 'en' ? 'Wrong' : language === 'vi' ? 'Sai' : '오답'} {rp.wrongCount} ·{' '}
                    {formatRelativeReview(rp.nextReviewAt, language)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(rp.questionId);
                    }}
                    className="p-1 cursor-pointer"
                    aria-label={t.favorite}
                  >
                    <Heart className={`w-4 h-4 ${rp.isFavorite ? 'fill-[#FF6B6B] text-[#30304A]' : 'text-[#5C5C7A]'}`} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
