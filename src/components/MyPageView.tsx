import { useState } from 'react';
import { Check, Star } from 'lucide-react';
import { CHARACTERS, STAGES } from '../data/catalog';
import { DIFFICULTY_LABELS, UI_TEXT } from '../data/i18n';
import { getLevelFromExp } from '../services/quizEngine';
import { CharacterId, GameHistoryEntry, Language, UserProfile } from '../types';
import { CharacterSprite } from './PixelSprite';

interface Props {
  user: UserProfile;
  language: Language;
  gameHistory: GameHistoryEntry[];
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onBackHome: () => void;
}

export function MyPageView({ user, language, gameHistory, onUpdateProfile, onBackHome }: Props) {
  const t = UI_TEXT[language];
  const [nickname, setNickname] = useState(user.nickname);
  const [savedNotice, setSavedNotice] = useState(false);
  const lvl = getLevelFromExp(user.exp);

  const handleSaveNickname = () => {
    const clean = nickname.trim();
    if (!clean) return;
    onUpdateProfile({ nickname: clean });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-game text-2xl sm:text-3xl text-[#30304A]">{t.myPage}</h1>
        <button onClick={onBackHome} className="pixel-btn pixel-btn-sm bg-[#FFF8E7] px-4 py-2 text-sm text-[#30304A]">
          {t.home}
        </button>
      </div>

      {/* Profile Header */}
      <div className="pixel-box p-5 bg-[#FFF8E7] flex flex-col sm:flex-row items-center gap-5">
        <div className="w-24 h-24 rounded-2xl bg-[#FFE58A] border-[3px] border-[#30304A] flex items-center justify-center shrink-0">
          <CharacterSprite characterId={user.characterId} skinId={user.activeSkin} animate size={80} />
        </div>
        <div className="flex-1 w-full space-y-2.5 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <input
              type="text"
              value={nickname}
              maxLength={16}
              onChange={(e) => setNickname(e.target.value)}
              className="px-3 py-1.5 font-game text-lg bg-white border-2 border-[#30304A] rounded-lg max-w-[200px]"
            />
            <button onClick={handleSaveNickname} className="pixel-btn pixel-btn-sm bg-[#A8E6CF] px-3 py-1.5 text-xs text-[#30304A]">
              {savedNotice ? <Check className="w-3.5 h-3.5" /> : null}
              {t.save}
            </button>
          </div>
          <p className="text-xs text-[#5C5C7A] font-medium">
            {t.guestMode} · {DIFFICULTY_LABELS[user.difficulty][language]} · {t.coins} {user.coins}
          </p>
          <div className="space-y-1 max-w-sm mx-auto sm:mx-0">
            <div className="flex justify-between text-xs font-bold tabular-nums">
              <span>
                {t.level} {lvl.level}
              </span>
              <span>
                EXP {lvl.currentExp}/{lvl.nextLevelExp}
              </span>
            </div>
            <div className="h-3.5 bg-[#E9E2D0] border-2 border-[#30304A] rounded-full overflow-hidden">
              <div className="h-full bg-[#A8E6CF]" style={{ width: `${lvl.progressPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Character Switcher */}
      <div className="pixel-box p-5 bg-[#FFF8E7] space-y-3">
        <h2 className="font-game text-lg text-[#30304A]">
          {language === 'en' ? 'Choose Character' : language === 'vi' ? 'Chọn nhân vật' : '캐릭터 선택'}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CHARACTERS.map((ch) => {
            const active = user.characterId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onUpdateProfile({ characterId: ch.id as CharacterId })}
                className={`p-3 rounded-xl border-[3px] cursor-pointer flex flex-col items-center gap-1.5 transition-colors ${
                  active ? 'bg-[#FFE58A] border-[#30304A]' : 'bg-white border-[#30304A]/30 hover:border-[#30304A]'
                }`}
              >
                <CharacterSprite characterId={ch.id} skinId={user.activeSkin} animate={active} size={60} />
                <span className="font-game text-base text-[#30304A]">{ch.name[language]}</span>
                <span className="text-xs text-[#5C5C7A]">{ch.species[language]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Game Runs */}
      <div className="pixel-box p-5 bg-[#FFF8E7] space-y-3">
        <h2 className="font-game text-lg text-[#30304A]">
          {language === 'en' ? 'Recent Adventures' : language === 'vi' ? 'Lịch sử chơi gần đây' : '최근 게임 기록'}
        </h2>
        {gameHistory.length === 0 ? (
          <p className="text-sm text-[#5C5C7A]">{t.noDataYet}</p>
        ) : (
          <div className="divide-y divide-[#30304A]/12 text-sm tabular-nums">
            {gameHistory
              .slice(-8)
              .reverse()
              .map((g) => {
                const st = STAGES.find((s) => s.id === g.stageId);
                return (
                  <div key={g.gameId} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#30304A]">
                        {st ? `Stage ${st.number} · ${st.name[language]}` : g.stageId}
                      </p>
                      <p className="text-xs text-[#5C5C7A]">
                        {g.isCleared ? '클리어' : '종료'} · Score {g.score} · {t.coins} {g.collectedCoins}/{g.totalCoins}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${n <= g.stars ? 'fill-[#FFE58A] text-[#30304A]' : 'fill-[#E9E2D0] text-[#9A9AA8]'}`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
