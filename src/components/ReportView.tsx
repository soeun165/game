import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Sparkles } from 'lucide-react';
import { STAGES } from '../data/catalog';
import { CATEGORY_LABELS, UI_TEXT } from '../data/i18n';
import {
  computeActivityHeatmap,
  computeCategoryAccuracy,
  computeDailyTrend,
  generatePersonalizedFeedback,
  getDueReviewItems,
} from '../services/quizEngine';
import {
  AnswerHistoryEntry,
  GameHistoryEntry,
  Language,
  ReviewProgress,
  UserProfile,
} from '../types';
import { CharacterSprite } from './PixelSprite';

interface Props {
  user: UserProfile;
  language: Language;
  answerHistory: AnswerHistoryEntry[];
  reviewProgress: Record<string, ReviewProgress>;
  gameHistory: GameHistoryEntry[];
  onStartRecommended: () => void;
  onBackHome: () => void;
}

type ModeFilter = 'all' | 'game' | 'review';

export function ReportView({
  user,
  language,
  answerHistory,
  reviewProgress,
  gameHistory,
  onStartRecommended,
  onBackHome,
}: Props) {
  const t = UI_TEXT[language];
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');

  const filteredHistory = useMemo(() => {
    if (modeFilter === 'game') {
      return answerHistory.filter((h) => h.mode === 'revival' || h.mode === 'boss');
    }
    if (modeFilter === 'review') {
      return answerHistory.filter((h) => h.mode === 'review' || h.mode === 'dungeon' || h.mode === 'practice');
    }
    return answerHistory;
  }, [answerHistory, modeFilter]);

  const totalCount = filteredHistory.length;
  const correctCount = filteredHistory.filter((h) => h.isCorrect).length;
  const wrongCount = totalCount - correctCount;
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const dueCount = getDueReviewItems(reviewProgress).length;
  const masteredCount = Object.values(reviewProgress).filter((r) => r.masteryStatus === 'mastered').length;
  const totalMistakes = Object.values(reviewProgress).reduce((acc, r) => acc + r.wrongCount, 0);
  const bestScore = gameHistory.length > 0 ? Math.max(...gameHistory.map((g) => g.score)) : 0;
  const clearedPlayable = new Set(gameHistory.filter((g) => g.isCleared).map((g) => g.stageId));
  const stagePct = Math.round((['stage-01', 'stage-02', 'stage-03'].filter((id) => clearedPlayable.has(id)).length / 3) * 100);

  const catStats = useMemo(() => computeCategoryAccuracy(filteredHistory), [filteredHistory]);
  const radarData = catStats.map((s) => ({
    subject: CATEGORY_LABELS[s.category][language],
    accuracy: s.accuracy,
  }));
  const barData = catStats
    .filter((s) => s.wrong > 0 || s.total > 0)
    .map((s) => ({
      name: CATEGORY_LABELS[s.category][language],
      wrong: s.wrong,
    }));

  const dailyTrend = useMemo(() => computeDailyTrend(filteredHistory, 7), [filteredHistory]);
  const heatmap = useMemo(() => computeActivityHeatmap(answerHistory, 28), [answerHistory]);

  const feedback = generatePersonalizedFeedback({
    nickname: user.nickname,
    history: answerHistory,
    reviewProgress,
    language,
  });

  const donutData = [
    { name: language === 'en' ? 'Correct' : language === 'vi' ? 'Đúng' : '정답', value: correctCount, color: '#38A178' },
    { name: language === 'en' ? 'Wrong' : language === 'vi' ? 'Sai' : '오답', value: wrongCount, color: '#FF7F7F' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-game text-2xl sm:text-3xl text-[#30304A]">{t.report}</h1>
          <p className="text-sm text-[#5C5C7A]">
            {language === 'en'
              ? 'Real analytics computed exclusively from your study history.'
              : language === 'vi'
              ? 'Thống kê thật tính trực tiếp từ lịch sử học của bạn.'
              : '실제 풀이 기록만을 바탕으로 계산된 학습 통계입니다.'}
          </p>
        </div>
        <button onClick={onBackHome} className="pixel-btn pixel-btn-sm bg-[#FFF8E7] px-4 py-2 text-sm text-[#30304A]">
          {t.home}
        </button>
      </div>

      {/* Mode segmented filter */}
      <div className="flex items-center gap-1.5 bg-[#FFF8E7] border-2 border-[#30304A] rounded-xl p-1 w-fit">
        {(['all', 'game', 'review'] as ModeFilter[]).map((m) => (
          <button
            key={m}
            onClick={() => setModeFilter(m)}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
              modeFilter === m ? 'bg-[#30304A] text-[#FFF8E7]' : 'text-[#30304A] hover:bg-[#FFE58A]/40'
            }`}
          >
            {m === 'all'
              ? language === 'en'
                ? 'All'
                : language === 'vi'
                ? 'Tất cả'
                : '전체'
              : m === 'game'
              ? language === 'en'
                ? 'Stage Quiz'
                : language === 'vi'
                ? 'Trong màn'
                : '일반 게임'
              : language === 'en'
              ? 'Review Mode'
              : language === 'vi'
              ? 'Ôn tập'
              : '복습 모드'}
          </button>
        ))}
      </div>

      {answerHistory.length === 0 ? (
        <div className="pixel-box p-10 text-center space-y-3 bg-[#FFF8E7]">
          <BarChart3 className="w-10 h-10 text-[#5C5C7A] mx-auto" />
          <h2 className="font-game text-xl text-[#30304A]">{t.noDataYet}</h2>
          <p className="text-sm text-[#5C5C7A]">{t.playToCollect}</p>
          <button onClick={onStartRecommended} className="pixel-btn bg-[#FFE58A] px-5 py-2.5 text-sm text-[#30304A] mt-2">
            <Sparkles className="w-4 h-4" />
            {t.recommended5}
          </button>
        </div>
      ) : (
        <>
          {/* Personalized Feedback Card (PRD §8.2) */}
          <div className="pixel-box p-5 bg-[#FFF8E7] flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <CharacterSprite characterId={user.characterId} skinId={user.activeSkin} animate size={64} />
            <div className="flex-1 space-y-2">
              <h2 className="font-game text-lg text-[#30304A]">
                {user.nickname} · {t.report}
              </h2>
              <p className="text-sm text-[#30304A] leading-relaxed">{feedback}</p>
            </div>
            <button
              onClick={onStartRecommended}
              className="pixel-btn bg-[#A8E6CF] px-4 py-2 text-sm text-[#30304A] shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              {t.recommended5}
            </button>
          </div>

          {/* Core KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 tabular-nums">
            <KpiCard label={language === 'en' ? 'Solved' : language === 'vi' ? 'Đã giải' : '총 문제'} value={`${totalCount}`} />
            <KpiCard label={language === 'en' ? 'Accuracy' : language === 'vi' ? 'Chính xác' : '정답률'} value={`${accuracy}%`} />
            <KpiCard label={language === 'en' ? 'Total Wrong' : language === 'vi' ? 'Tổng sai' : '누적 오답'} value={`${totalMistakes}`} />
            <KpiCard label={language === 'en' ? 'Mastered' : language === 'vi' ? 'Đã thuộc' : '학습 완료'} value={`${masteredCount}`} />
            <KpiCard label={language === 'en' ? 'Due Today' : language === 'vi' ? 'Cần ôn' : '오늘 복습'} value={`${dueCount}`} />
            <KpiCard label={language === 'en' ? 'Streak' : language === 'vi' ? 'Chuỗi ngày' : '연속 학습'} value={`${user.streakDays}d`} />
            <KpiCard label={language === 'en' ? 'Play Time' : language === 'vi' ? 'Thời gian' : '학습 시간'} value={`${Math.round(user.totalPlayTimeSec / 60)}m`} />
            <KpiCard label={language === 'en' ? 'Revivals' : language === 'vi' ? 'Hồi sinh' : '부활 성공'} value={`${user.revivalSuccessCount}`} />
            <KpiCard label={language === 'en' ? 'Best Score' : language === 'vi' ? 'Điểm cao' : '최고 점수'} value={`${bestScore}`} />
            <KpiCard label={language === 'en' ? 'MVP Stages' : language === 'vi' ? 'Tiến độ' : '스테이지'} value={`${stagePct}%`} />
          </div>

          {/* Charts 2x2 Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Donut Chart */}
            <div className="pixel-box p-4 bg-[#FFF8E7]">
              <h3 className="font-game text-base text-[#30304A] mb-2">
                {language === 'en' ? 'Correct vs Wrong Ratio' : language === 'vi' ? 'Tỉ lệ đúng / sai' : '전체 정답·오답 비율'}
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donutData} dataKey="value" innerRadius={52} outerRadius={80} stroke="#30304A" strokeWidth={2}>
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-6 text-xs font-bold tabular-nums">
                <span className="text-[#1F7A56]">✓ 정답 {correctCount}</span>
                <span className="text-[#B83232]">✕ 오답 {wrongCount}</span>
              </div>
            </div>

            {/* Radar Chart */}
            <div className="pixel-box p-4 bg-[#FFF8E7]">
              <h3 className="font-game text-base text-[#30304A] mb-2">
                {language === 'en' ? 'Skill Radar by Category' : language === 'vi' ? 'Biểu đồ kỹ năng' : '영역별 한국어 실력'}
              </h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#30304A30" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#30304A', fontSize: 11 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar dataKey="accuracy" stroke="#7A5FD6" fill="#C8B6FF" fillOpacity={0.7} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Bar Chart */}
            <div className="pixel-box p-4 bg-[#FFF8E7]">
              <h3 className="font-game text-base text-[#30304A] mb-2">
                {language === 'en' ? 'Mistakes by Category' : language === 'vi' ? 'Số câu sai theo dạng' : '유형별 오답 횟수'}
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <XAxis dataKey="name" tick={{ fill: '#30304A', fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="wrong" fill="#FFB5B5" stroke="#30304A" strokeWidth={1.5} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Line Chart */}
            <div className="pixel-box p-4 bg-[#FFF8E7]">
              <h3 className="font-game text-base text-[#30304A] mb-2">
                {language === 'en' ? '7-Day Accuracy Trend' : language === 'vi' ? 'Xu hướng chính xác 7 ngày' : '최근 7일 정답률 변화'}
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyTrend}>
                    <XAxis dataKey="label" tick={{ fill: '#30304A', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="accuracy" stroke="#38A178" strokeWidth={3} dot={{ r: 4, fill: '#A8E6CF', stroke: '#30304A' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 28-Day Heatmap & Stage Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="pixel-box p-4 bg-[#FFF8E7] space-y-3">
              <h3 className="font-game text-base text-[#30304A]">
                {language === 'en' ? '28-Day Study Activity' : language === 'vi' ? 'Hoạt động 28 ngày qua' : '최근 28일 학습 활동'}
              </h3>
              <div className="grid grid-cols-7 gap-2">
                {heatmap.map((day) => {
                  const bg =
                    day.count === 0
                      ? '#ECE7D9'
                      : day.count < 3
                      ? '#D8F5EA'
                      : day.count < 6
                      ? '#A8E6CF'
                      : '#38A178';
                  return (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.count}`}
                      className="h-8 rounded border border-[#30304A]/25 flex items-center justify-center text-[10px] font-bold tabular-nums text-[#30304A]"
                      style={{ backgroundColor: bg }}
                    >
                      {day.count > 0 ? day.count : ''}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pixel-box p-4 bg-[#FFF8E7] space-y-3">
              <h3 className="font-game text-base text-[#30304A]">
                {language === 'en' ? 'Stage Progress' : language === 'vi' ? 'Tiến độ các màn' : '스테이지 진행률'}
              </h3>
              <div className="space-y-2.5">
                {STAGES.slice(0, 3).map((st) => {
                  const cleared = clearedPlayable.has(st.id);
                  const bestStars = Math.max(0, ...gameHistory.filter((g) => g.stageId === st.id && g.isCleared).map((g) => g.stars));
                  return (
                    <div key={st.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold tabular-nums">
                        <span>
                          Stage {st.number} · {st.name[language]}
                        </span>
                        <span>{cleared ? `★ ${bestStars}/3` : '0/3'}</span>
                      </div>
                      <div className="h-3 bg-[#E9E2D0] border-2 border-[#30304A] rounded-full overflow-hidden">
                        <div className="h-full bg-[#FFE58A]" style={{ width: `${(bestStars / 3) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="pixel-box-soft bg-white p-3 text-center">
      <p className="text-xs text-[#5C5C7A] font-medium">{label}</p>
      <p className="font-game text-xl text-[#30304A] mt-0.5 tabular-nums">{value}</p>
    </div>
  );
}
