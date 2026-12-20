import { Clock, Coins, Heart, Lightbulb, Shield, Sparkles } from 'lucide-react';
import { SHOP_ITEMS } from '../data/catalog';
import { UI_TEXT } from '../data/i18n';
import { ItemId, Language, SkinId, UserProfile } from '../types';
import { CharacterSprite } from './PixelSprite';

interface Props {
  user: UserProfile;
  language: Language;
  onBuyConsumable: (itemId: ItemId, price: number) => void;
  onBuyOrEquipSkin: (skinId: SkinId, price: number) => void;
  onBackHome: () => void;
}

export function ShopView({ user, language, onBuyConsumable, onBuyOrEquipSkin, onBackHome }: Props) {
  const t = UI_TEXT[language];
  const consumables = SHOP_ITEMS.filter((i) => i.kind === 'consumable');
  const skins = SHOP_ITEMS.filter((i) => i.kind === 'skin');

  const renderIcon = (itemId?: ItemId) => {
    switch (itemId) {
      case 'potion':
        return <Heart className="w-7 h-7 fill-[#FF6B6B] text-[#30304A]" />;
      case 'shield':
        return <Shield className="w-7 h-7 fill-[#A8D8FF] text-[#30304A]" />;
      case 'timeExtend':
        return <Clock className="w-7 h-7 text-[#30304A]" />;
      case 'hint':
        return <Lightbulb className="w-7 h-7 fill-[#FFE58A] text-[#30304A]" />;
      default:
        return <Sparkles className="w-7 h-7 text-[#30304A]" />;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-game text-2xl sm:text-3xl text-[#30304A]">{t.shop}</h1>
          <p className="text-sm text-[#5C5C7A]">
            {language === 'en'
              ? 'Spend game coins earned from stages and quizzes. No real-money payments.'
              : language === 'vi'
              ? 'Dùng xu kiếm được từ game & câu đố. Hoàn toàn không có nạp tiền.'
              : '게임과 퀴즈로 모은 코인으로 구매해요. 실제 결제는 없어요.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="pixel-box-soft bg-[#FFE58A] px-4 py-2 font-game text-lg flex items-center gap-1.5 tabular-nums">
            <Coins className="w-5 h-5 text-[#9C6500]" />
            {user.coins}
          </div>
          <button onClick={onBackHome} className="pixel-btn pixel-btn-sm bg-[#FFF8E7] px-4 py-2 text-sm text-[#30304A]">
            {t.home}
          </button>
        </div>
      </div>

      {/* Consumables */}
      <section className="space-y-3">
        <h2 className="font-game text-xl text-[#30304A]">
          {language === 'en' ? 'Adventure Items' : language === 'vi' ? 'Vật phẩm hỗ trợ' : '모험 아이템'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {consumables.map((item) => {
            const owned = item.itemId ? user.inventory[item.itemId] : 0;
            const canAfford = user.coins >= item.price;
            return (
              <div key={item.id} className="pixel-box p-4 bg-[#FFF8E7] flex flex-col justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className="w-16 h-16 rounded-xl border-2 border-[#30304A] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: item.color }}
                  >
                    {renderIcon(item.itemId)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-game text-lg text-[#30304A]">{item.name[language]}</h3>
                    <p className="text-xs text-[#5C5C7A]">{item.effect[language]}</p>
                    <p className="text-xs font-bold text-[#30304A] mt-1 tabular-nums">
                      {t.owned}: {owned}
                    </p>
                  </div>
                </div>
                <button
                  disabled={!canAfford}
                  onClick={() => item.itemId && onBuyConsumable(item.itemId, item.price)}
                  className="pixel-btn w-full bg-[#FFE58A] py-2 text-sm text-[#30304A] tabular-nums"
                >
                  <Coins className="w-4 h-4" />
                  {item.price} · {t.buy}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Character Skins */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-game text-xl text-[#30304A]">
            {language === 'en' ? 'Character Skins' : language === 'vi' ? 'Trang phục nhân vật' : '캐릭터 스킨'}
          </h2>
          {user.activeSkin !== 'default' && (
            <button
              onClick={() => onBuyOrEquipSkin('default', 0)}
              className="pixel-btn pixel-btn-sm bg-white px-3 py-1.5 text-xs text-[#30304A]"
            >
              {language === 'en' ? 'Use Default Outfit' : language === 'vi' ? 'Dùng đồ mặc định' : '기본 의상 장착'}
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {skins.map((item) => {
            const skinId = item.skinId!;
            const isOwned = user.ownedSkins.includes(skinId);
            const isEquipped = user.activeSkin === skinId;
            const canAfford = user.coins >= item.price;

            return (
              <div key={item.id} className="pixel-box p-4 bg-[#FFF8E7] flex flex-col justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className="w-20 h-20 rounded-xl border-2 border-[#30304A] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: item.color }}
                  >
                    <CharacterSprite characterId={user.characterId} skinId={skinId} animate size={64} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-game text-lg text-[#30304A]">{item.name[language]}</h3>
                    <p className="text-xs text-[#5C5C7A]">{item.effect[language]}</p>
                  </div>
                </div>
                <button
                  disabled={!isOwned && !canAfford}
                  onClick={() => onBuyOrEquipSkin(skinId, item.price)}
                  className={`pixel-btn w-full py-2 text-sm text-[#30304A] tabular-nums ${
                    isEquipped ? 'bg-[#A8E6CF]' : isOwned ? 'bg-[#A8D8FF]' : 'bg-[#FFE58A]'
                  }`}
                >
                  {isEquipped ? t.equipped : isOwned ? t.equip : `${item.price} · ${t.buy}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
