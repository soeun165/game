import { Lock, Play, Star } from 'lucide-react';
import { STAGES } from '../data/catalog';
import { UI_TEXT } from '../data/i18n';
import { GameHistoryEntry, Language, UserProfile } from '../types';
import { EnemySprite } from './PixelSprite';

interface Props {
  user: UserProfile;
  language: Language;
  gameHistory: GameHistoryEntry[];
  onSelectStage: (stageId: string) => void;
  onBackHome: () => void;
}

export function WorldMapView({ user, language, gameHistory, onSelectStage, onBackHome }: Props) {
  const t = UI_TEXT[language];

  const getBestStars = (stageId: string) => {
    const runs = gameHistory.filter((g) => g.stageId === stageId && g.isCleared);
    if (runs.length === 0) return 0;
    return Math.max(...runs.map((r) => r.stars));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-game text-2xl sm:text-3xl text-[#30304A]">{t.worldMap}</h1>
          <p className="text-sm text-[#5C5C7A] mt-0.5">
            {language === 'en'
              ? 'Play through Seoul landmarks — Stages 01–03 playable now'
              : language === 'vi'
              ? 'Khám phá Hàn Quốc — Màn 01–03 đã sẵn sàng chơi ngay'
              : '한국의 대표 공간을 탐험하세요 · 현재 Stage 01~03 플레이 가능'}
          </p>
        </div>
        <button onClick={onBackHome} className="pixel-btn pixel-btn-sm bg-[#FFF8E7] px-4 py-2 text-sm text-[#30304A]">
          {t.home}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {STAGES.map((stage) => {
          const isUnlocked = stage.playable && user.unlockedStages.includes(stage.id);
          const stars = getBestStars(stage.id);

          return (
            <div
              key={stage.id}
              className={`pixel-box p-4 flex flex-col justify-between gap-4 ${
                !stage.playable ? 'opacity-72 bg-[#ECE8DC]' : isUnlocked ? 'bg-[#FFF8E7]' : 'opacity-85 bg-[#F5F1E6]'
              }`}
            >
              <div className="space-y-3">
                {/* Preview banner */}
                <div
                  className="h-24 rounded-lg border-2 border-[#30304A] flex items-center justify-between px-4 relative overflow-hidden"
                  style={{ background: `linear-gradient(180deg, ${stage.skyTop}, ${stage.skyBottom})` }}
                >
                  <div>
                    <p className="font-pixel-en text-xs font-bold text-[#30304A]/80">STAGE {stage.number}</p>
                    <h2 className="font-game text-xl text-[#30304A]">{stage.name[language]}</h2>
                  </div>
                  {stage.playable ? (
                    <EnemySprite spriteKey={stage.bossSprite} size={56} />
                  ) : (
                    <Lock className="w-7 h-7 text-[#30304A]/60" />
                  )}
                </div>

                {/* Unboxed metadata */}
                <div className="space-y-1 text-xs sm:text-sm">
                  <p className="font-bold text-[#30304A]">{stage.topic[language]}</p>
                  <p className="text-[#5C5C7A]">{stage.obstacles[language]}</p>
                  <p className="text-[#5C5C7A] tabular-nums">
                    {stage.expectedTime} · {t.coins} {stage.totalCoinsTarget}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#30304A]/15">
                {stage.playable ? (
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        className={`w-5 h-5 ${n <= stars ? 'fill-[#FFE58A] text-[#30304A]' : 'fill-[#E2DDD0] text-[#9A9AA8]'}`}
                      />
                    ))}
                  </div>
                ) : (
                  <span className="text-xs font-bold text-[#5C5C7A]">{t.comingSoon}</span>
                )}

                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectStage(stage.id)}
                    className="pixel-btn pixel-btn-sm bg-[#A8E6CF] px-4 py-1.5 text-sm text-[#30304A]"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {stars > 0 ? t.retry : t.startGame}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="pixel-btn pixel-btn-sm bg-[#E2DDD0] px-3.5 py-1.5 text-xs text-[#5C5C7A]"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {stage.playable ? t.locked : t.comingSoon}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
