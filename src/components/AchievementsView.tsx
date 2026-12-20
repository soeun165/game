import { Award, CheckCircle2 } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { UI_TEXT } from '../data/i18n';
import { getAchievementProgress } from '../services/quizEngine';
import { AnswerHistoryEntry, GameHistoryEntry, Language, ReviewProgress, UserProfile } from '../types';

interface Props {
  user: UserProfile;
  language: Language;
  answerHistory: AnswerHistoryEntry[];
  reviewProgress: Record<string, ReviewProgress>;
  gameHistory: GameHistoryEntry[];
  onBackHome: () => void;
}

export function AchievementsView({ user, language, answerHistory, reviewProgress, gameHistory, onBackHome }: Props) {
  const t = UI_TEXT[language];

  const enriched = ACHIEVEMENTS.map((a) => {
    const current = getAchievementProgress(a.id, user, answerHistory, reviewProgress, gameHistory);
    const unlocked = current >= a.target;
    const pct = Math.min(100, Math.round((current / a.target) * 100));
    return { ...a, current: Math.min(current, a.target), unlocked, pct };
  });

  const unlockedCount = enriched.filter((e) => e.unlocked).length;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-game text-2xl sm:text-3xl text-[#30304A]">{t.achievements}</h1>
          <p className="text-sm text-[#5C5C7A] tabular-nums">
            {unlockedCount} / {enriched.length}{' '}
            {language === 'en' ? 'badges earned' : language === 'vi' ? 'huy hiệu đạt được' : '배지 달성'}
          </p>
        </div>
        <button onClick={onBackHome} className="pixel-btn pixel-btn-sm bg-[#FFF8E7] px-4 py-2 text-sm text-[#30304A]">
          {t.home}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {enriched.map((ach) => (
          <div
            key={ach.id}
            className={`pixel-box p-4 space-y-3 ${ach.unlocked ? 'bg-[#FFF8E7]' : 'bg-[#F0ECE0] opacity-85'}`}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl border-2 border-[#30304A] flex items-center justify-center shrink-0"
                style={{ backgroundColor: ach.unlocked ? ach.badgeColor : '#D9D5C9' }}
              >
                {ach.unlocked ? (
                  <CheckCircle2 className="w-6 h-6 text-[#30304A]" />
                ) : (
                  <Award className="w-6 h-6 text-[#5C5C7A]" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="font-game text-lg text-[#30304A]">{ach.name[language]}</h2>
                <p className="text-xs text-[#5C5C7A]">{ach.condition[language]}</p>
              </div>
            </div>
            <div className="space-y-1 tabular-nums">
              <div className="h-3 bg-white border-2 border-[#30304A] rounded-full overflow-hidden">
                <div
                  className="h-full transition-[width] duration-200"
                  style={{ width: `${ach.pct}%`, backgroundColor: ach.unlocked ? '#38A178' : ach.badgeColor }}
                />
              </div>
              <div className="flex justify-between text-xs font-bold text-[#5C5C7A]">
                <span>{ach.unlocked ? (language === 'en' ? 'Completed' : language === 'vi' ? 'Hoàn thành' : '달성 완료') : (language === 'en' ? 'In progress' : language === 'vi' ? 'Đang thực hiện' : '진행 중')}</span>
                <span>
                  {ach.current}/{ach.target}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
