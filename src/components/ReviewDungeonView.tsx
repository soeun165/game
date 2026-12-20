import { useMemo, useState } from 'react';
import { Swords, Trophy } from 'lucide-react';
import { DUNGEON_MONSTERS } from '../data/catalog';
import { QUESTION_BY_ID } from '../data/questions';
import { UI_TEXT } from '../data/i18n';
import { getDueReviewItems, selectQuizQuestion } from '../services/quizEngine';
import {
  AnswerHistoryEntry,
  DungeonMonsterDef,
  Language,
  QuizMode,
  QuizQuestion,
  ReviewProgress,
  UserProfile,
} from '../types';
import { CharacterSprite, EnemySprite } from './PixelSprite';
import { QuizModal } from './QuizModal';

interface Props {
  user: UserProfile;
  language: Language;
  reviewProgress: Record<string, ReviewProgress>;
  answerHistory: AnswerHistoryEntry[];
  onChangeLanguage: (lang: Language) => void;
  onUseItem: (itemId: 'hint' | 'timeExtend') => boolean;
  onQuizAnswer: (payload: {
    question: QuizQuestion;
    mode: QuizMode;
    stageId: string;
    selectedOptionId: string | null;
    isCorrect: boolean;
    isTimeout: boolean;
    responseTimeSec: number;
  }) => void;
  onMonsterDefeated: (monsterId: string) => void;
  onBackHome: () => void;
}

export function ReviewDungeonView({
  user,
  language,
  reviewProgress,
  answerHistory,
  onChangeLanguage,
  onUseItem,
  onQuizAnswer,
  onMonsterDefeated,
  onBackHome,
}: Props) {
  const t = UI_TEXT[language];
  const dueItems = useMemo(() => getDueReviewItems(reviewProgress), [reviewProgress]);

  const [activeMonster, setActiveMonster] = useState<DungeonMonsterDef | null>(null);
  const [monsterHp, setMonsterHp] = useState(3);
  const [activeQuestion, setActiveQuestion] = useState<QuizQuestion | null>(null);
  const [usedIds, setUsedIds] = useState<string[]>([]);
  const [justDefeated, setJustDefeated] = useState<DungeonMonsterDef | null>(null);

  const countDueForMonster = (m: DungeonMonsterDef) =>
    dueItems.filter((d) => {
      const q = QUESTION_BY_ID[d.questionId];
      return q && m.categories.includes(q.category);
    }).length;

  const startBattle = (monster: DungeonMonsterDef) => {
    setJustDefeated(null);
    setActiveMonster(monster);
    setMonsterHp(3);
    setUsedIds([]);
    const q = pickDungeonQuestion(monster, []);
    setActiveQuestion(q);
    setUsedIds([q.questionId]);
  };

  const pickDungeonQuestion = (monster: DungeonMonsterDef, excludes: string[]): QuizQuestion => {
    // Prefer due review items matching this monster's categories
    const matchingDue = dueItems
      .map((d) => QUESTION_BY_ID[d.questionId])
      .filter((q): q is QuizQuestion => Boolean(q) && monster.categories.includes(q.category) && !excludes.includes(q.questionId));
    if (matchingDue.length > 0) {
      return matchingDue[Math.floor(Math.random() * matchingDue.length)];
    }
    return selectQuizQuestion({
      difficulty: user.difficulty,
      excludeIds: excludes,
      reviewProgress,
      answerHistory,
      preferredCategories: monster.categories,
    });
  };

  const handleContinue = (isCorrect: boolean) => {
    if (!activeMonster) return;
    if (isCorrect) {
      const nextHp = monsterHp - 1;
      setMonsterHp(nextHp);
      if (nextHp <= 0) {
        onMonsterDefeated(activeMonster.id);
        setJustDefeated(activeMonster);
        setActiveMonster(null);
        setActiveQuestion(null);
        return;
      }
    }
    const nextQ = pickDungeonQuestion(activeMonster, usedIds);
    setUsedIds((p) => [...p, nextQ.questionId]);
    setActiveQuestion(nextQ);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-game text-2xl sm:text-3xl text-[#30304A]">{t.reviewDungeon}</h1>
          <p className="text-sm text-[#5C5C7A]">
            {language === 'en'
              ? `Defeat weakness monsters by solving quizzes · ${dueItems.length} due reviews`
              : language === 'vi'
              ? `Đánh bại quái vật điểm yếu bằng câu đố · ${dueItems.length} câu cần ôn`
              : `취약점 몬스터를 퀴즈로 처치하세요 · 오늘 복습 예정 ${dueItems.length}문제`}
          </p>
        </div>
        <button onClick={onBackHome} className="pixel-btn pixel-btn-sm bg-[#FFF8E7] px-4 py-2 text-sm text-[#30304A]">
          {t.home}
        </button>
      </div>

      {justDefeated && (
        <div className="pixel-box p-4 bg-[#A8E6CF] flex items-center justify-between gap-4 animate-kq-pop">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-[#174A36]" />
            <div>
              <p className="font-game text-lg text-[#30304A]">
                {justDefeated.name[language]}{' '}
                {language === 'en' ? 'defeated & added to Bestiary!' : language === 'vi' ? 'đã bị hạ & lưu vào sổ tay!' : '처치 완료! 도감에 등록되었어요!'}
              </p>
              <p className="text-xs text-[#174A36] font-medium">+45 EXP · +45 {t.coins}</p>
            </div>
          </div>
          <EnemySprite spriteKey={justDefeated.spriteKey} size={48} className="opacity-65" />
        </div>
      )}

      {/* Battle Arena Preview Strip when fighting */}
      {activeMonster && (
        <div className="pixel-box p-5 bg-[#E6DFFF] flex flex-wrap items-center justify-around gap-4">
          <div className="flex flex-col items-center">
            <CharacterSprite characterId={user.characterId} skinId={user.activeSkin} animate size={76} />
            <span className="font-game text-sm mt-1">{user.nickname}</span>
          </div>
          <Swords className="w-8 h-8 text-[#30304A]" />
          <div className="flex flex-col items-center">
            <EnemySprite spriteKey={activeMonster.spriteKey} size={76} />
            <span className="font-game text-sm mt-1">{activeMonster.name[language]}</span>
            <div className="w-32 h-3 bg-white border-2 border-[#30304A] rounded-full overflow-hidden mt-1">
              <div className="h-full bg-[#FF7F7F]" style={{ width: `${(monsterHp / 3) * 100}%` }} />
            </div>
            <span className="text-xs font-bold tabular-nums mt-0.5">HP {monsterHp}/3</span>
          </div>
        </div>
      )}

      {/* Monster Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {DUNGEON_MONSTERS.map((m) => {
          const dueCount = countDueForMonster(m);
          const registered = user.defeatedDungeonMonsters.includes(m.id);
          return (
            <div key={m.id} className="pixel-box p-4 bg-[#FFF8E7] flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-20 h-20 rounded-xl border-2 border-[#30304A] flex items-center justify-center shrink-0"
                  style={{ backgroundColor: m.accentColor }}
                >
                  <EnemySprite spriteKey={m.spriteKey} size={62} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-game text-lg text-[#30304A]">{m.name[language]}</h2>
                  <p className="text-xs text-[#5C5C7A]">{m.topicLabel[language]}</p>
                  <p className="text-xs font-bold mt-1.5 tabular-nums text-[#30304A]">
                    {dueCount > 0
                      ? `${t.dueReview} ${dueCount}`
                      : language === 'en'
                      ? 'Practice Mode'
                      : language === 'vi'
                      ? 'Chế độ luyện tập'
                      : '일반 연습'}
                    {registered ? (language === 'en' ? ' · Recorded' : language === 'vi' ? ' · Đã ghi' : ' · 도감 등록') : ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => startBattle(m)}
                className="pixel-btn w-full bg-[#C8B6FF] py-2 text-sm text-[#30304A]"
              >
                <Swords className="w-4 h-4" />
                {dueCount > 0
                  ? language === 'en'
                    ? 'Start Review Battle'
                    : language === 'vi'
                    ? 'Vào trận ôn tập'
                    : '복습 도전'
                  : language === 'en'
                  ? 'Practice Battle'
                  : language === 'vi'
                  ? 'Luyện tập'
                  : '연습 도전'}
              </button>
            </div>
          );
        })}
      </div>

      {activeMonster && activeQuestion && (
        <QuizModal
          question={activeQuestion}
          mode="dungeon"
          language={language}
          characterId={user.characterId}
          skinId={user.activeSkin}
          timerEnabled={false}
          hintCount={user.inventory.hint}
          timeExtendCount={user.inventory.timeExtend}
          bossName={`${activeMonster.name[language]} (HP ${monsterHp}/3)`}
          onUseHint={() => onUseItem('hint')}
          onUseTimeExtend={() => onUseItem('timeExtend')}
          onChangeLanguage={onChangeLanguage}
          onAnswerSubmit={(payload) =>
            onQuizAnswer({
              question: activeQuestion,
              mode: 'dungeon',
              stageId: activeMonster.id,
              ...payload,
            })
          }
          onContinue={handleContinue}
          onGiveUp={() => {
            setActiveMonster(null);
            setActiveQuestion(null);
          }}
        />
      )}
    </div>
  );
}
