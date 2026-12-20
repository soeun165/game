import { useState } from 'react';
import { Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { CHARACTERS } from '../data/catalog';
import { DIFFICULTY_LABELS, UI_TEXT } from '../data/i18n';
import { CharacterId, Difficulty, Language, UserProfile } from '../types';
import { CharacterSprite } from './PixelSprite';

interface OnboardingProps {
  initialUser: UserProfile;
  onComplete: (data: {
    nickname: string;
    characterId: CharacterId;
    language: Language;
    difficulty: Difficulty;
  }) => void;
}

export function OnboardingModal({ initialUser, onComplete }: OnboardingProps) {
  const [nickname, setNickname] = useState(initialUser.nickname);
  const [characterId, setCharacterId] = useState<CharacterId>(initialUser.characterId);
  const [language, setLanguage] = useState<Language>(initialUser.language);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialUser.difficulty);
  const t = UI_TEXT[language];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#30304A]/65 backdrop-blur-[2px] p-4 overflow-y-auto">
      <div className="pixel-box w-full max-w-xl p-6 space-y-5 animate-kq-pop bg-[#FFF8E7]">
        <div className="text-center space-y-1">
          <h2 className="font-game text-2xl sm:text-3xl text-[#30304A]">{t.appTitle}</h2>
          <p className="text-sm text-[#5C5C7A]">{t.slogan}</p>
        </div>

        <div className="space-y-4">
          {/* Language */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#30304A]">
              {language === 'en' ? 'Explanation Language' : language === 'vi' ? 'Ngôn ngữ giải thích' : '해설 언어'}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'ko', label: '한국어' },
                { id: 'en', label: 'English' },
                { id: 'vi', label: 'Tiếng Việt' },
              ] as { id: Language; label: string }[]).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLanguage(l.id)}
                  className={`py-2 text-sm font-bold rounded-lg border-2 cursor-pointer ${
                    language === l.id ? 'bg-[#A8D8FF] border-[#30304A]' : 'bg-white border-[#30304A]/25'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Nickname */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#30304A]">
              {language === 'en' ? 'Nickname' : language === 'vi' ? 'Biệt danh' : '닉네임'}
            </label>
            <input
              type="text"
              maxLength={16}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-bold bg-white border-2 border-[#30304A] rounded-lg"
            />
          </div>

          {/* Character picker */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#30304A]">
              {language === 'en' ? 'Partner Character' : language === 'vi' ? 'Nhân vật đồng hành' : '캐릭터 선택'}
            </label>
            <div className="grid grid-cols-4 gap-2">
              {CHARACTERS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setCharacterId(ch.id)}
                  className={`p-2 rounded-xl border-2 cursor-pointer flex flex-col items-center gap-1 ${
                    characterId === ch.id ? 'bg-[#FFE58A] border-[#30304A]' : 'bg-white border-[#30304A]/25'
                  }`}
                >
                  <CharacterSprite characterId={ch.id} animate={characterId === ch.id} size={48} />
                  <span className="font-game text-sm">{ch.name[language]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#30304A]">
              {language === 'en' ? 'Korean Level' : language === 'vi' ? 'Trình độ tiếng Hàn' : '한국어 학습 난이도'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['beginner', 'intermediate', 'advanced', 'adaptive'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`py-2 px-2 text-xs sm:text-sm font-bold rounded-lg border-2 cursor-pointer ${
                    difficulty === d ? 'bg-[#A8E6CF] border-[#30304A]' : 'bg-white border-[#30304A]/25'
                  }`}
                >
                  {DIFFICULTY_LABELS[d][language]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onComplete({
              nickname: nickname.trim() || '여행자 나비',
              characterId,
              language,
              difficulty,
            })
          }
          className="pixel-btn w-full bg-[#FFE58A] py-3 text-lg text-[#30304A]"
        >
          {language === 'en'
            ? 'Start as Guest'
            : language === 'vi'
            ? 'Bắt đầu chế độ khách'
            : '게스트로 모험 시작하기'}
        </button>
      </div>
    </div>
  );
}

interface SettingsProps {
  user: UserProfile;
  onUpdate: (updates: Partial<UserProfile>) => void;
  onResetAll: () => void;
  onClose: () => void;
}

export function SettingsModal({ user, onUpdate, onResetAll, onClose }: SettingsProps) {
  const language = user.language;
  const t = UI_TEXT[language];
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#30304A]/65 backdrop-blur-[2px] p-4">
      <div className="pixel-box w-full max-w-md p-6 space-y-5 animate-kq-pop bg-[#FFF8E7]">
        <div className="flex items-center justify-between border-b-2 border-[#30304A]/15 pb-3">
          <h2 className="font-game text-2xl text-[#30304A]">{t.settings}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="pixel-btn pixel-btn-sm bg-white p-1.5 text-[#30304A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Language */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#30304A]">
            {language === 'en' ? 'Language' : language === 'vi' ? 'Ngôn ngữ' : '언어'}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'ko', label: '한국어' },
              { id: 'en', label: 'English' },
              { id: 'vi', label: 'Tiếng Việt' },
            ] as { id: Language; label: string }[]).map((l) => (
              <button
                key={l.id}
                onClick={() => onUpdate({ language: l.id })}
                className={`py-2 text-xs font-bold rounded-lg border-2 cursor-pointer ${
                  user.language === l.id ? 'bg-[#A8D8FF] border-[#30304A]' : 'bg-white border-[#30304A]/25'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#30304A]">
            {language === 'en' ? 'Difficulty' : language === 'vi' ? 'Độ khó' : '학습 난이도'}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['beginner', 'intermediate', 'advanced', 'adaptive'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => onUpdate({ difficulty: d })}
                className={`py-2 text-xs font-bold rounded-lg border-2 cursor-pointer ${
                  user.difficulty === d ? 'bg-[#A8E6CF] border-[#30304A]' : 'bg-white border-[#30304A]/25'
                }`}
              >
                {DIFFICULTY_LABELS[d][language]}
              </button>
            ))}
          </div>
        </div>

        {/* Quiz timer toggle */}
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm font-bold text-[#30304A]">
            {language === 'en' ? 'Quiz Timer (20s)' : language === 'vi' ? 'Đếm giờ câu đố (20s)' : '퀴즈 제한 시간 사용 (20초)'}
          </span>
          <input
            type="checkbox"
            checked={user.settings.quizTimerEnabled}
            onChange={(e) =>
              onUpdate({ settings: { ...user.settings, quizTimerEnabled: e.target.checked } })
            }
            className="w-5 h-5 accent-[#38A178]"
          />
        </label>

        {/* Audio controls */}
        <div className="space-y-3 pt-2 border-t border-[#30304A]/15">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#30304A]">
              {language === 'en' ? 'Sound' : language === 'vi' ? 'Âm thanh' : '음향'}
            </span>
            <button
              onClick={() => onUpdate({ settings: { ...user.settings, muted: !user.settings.muted } })}
              className={`pixel-btn pixel-btn-sm px-3 py-1 text-xs ${
                user.settings.muted ? 'bg-[#FFB5B5]' : 'bg-[#A8E6CF]'
              }`}
            >
              {user.settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {user.settings.muted ? 'OFF' : 'ON'}
            </button>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#5C5C7A]">BGM</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={user.settings.bgmVolume}
              onChange={(e) =>
                onUpdate({ settings: { ...user.settings, bgmVolume: parseFloat(e.target.value) } })
              }
              className="w-full accent-[#30304A]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#5C5C7A]">SFX</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={user.settings.sfxVolume}
              onChange={(e) =>
                onUpdate({ settings: { ...user.settings, sfxVolume: parseFloat(e.target.value) } })
              }
              className="w-full accent-[#30304A]"
            />
          </label>
        </div>

        {/* Reset Data with in-app confirmation */}
        <div className="pt-3 border-t border-[#30304A]/15">
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="pixel-btn pixel-btn-sm w-full bg-[#FFB5B5] py-2 text-xs text-[#6B1D1D]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.resetData}
            </button>
          ) : (
            <div className="space-y-2 text-center">
              <p className="text-xs font-bold text-[#8C2D2D]">
                {language === 'en'
                  ? 'Clear all local progress?'
                  : language === 'vi'
                  ? 'Xóa toàn bộ tiến trình lưu trên máy?'
                  : '모든 학습 기록과 코인을 초기화할까요?'}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="pixel-btn pixel-btn-sm flex-1 bg-white py-1.5 text-xs"
                >
                  {t.cancel}
                </button>
                <button
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="pixel-btn pixel-btn-sm flex-1 bg-[#FF7F7F] py-1.5 text-xs text-white"
                >
                  {t.resetData}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
