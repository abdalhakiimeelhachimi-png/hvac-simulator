import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, Play } from 'lucide-react';
import { SHOP_ITEMS } from '../../data/gameData';
import { PlayerProgress, RewardedAdPurpose, ShopItem } from '../../types/game';
import { ASSETS } from '../../data/assets';
import { GameIcon } from '../ui/GameIcon';

interface ShopScreenProps {
  progress: PlayerProgress;
  onBack: () => void;
  onBuyItem: (item: ShopItem) => boolean;
  onWatchRewardedAd: (purpose: RewardedAdPurpose) => void;
}

export function ShopScreen({ progress, onBack, onBuyItem, onWatchRewardedAd }: ShopScreenProps) {
  const isAr = progress.settings.language === 'ar';
  const [toast, setToast] = useState<string | null>(null);

  const handleBuy = (item: ShopItem) => {
    const ok = onBuyItem(item);
    setToast(
      ok
        ? isAr ? `تم شراء ${item.nameAr} بنجاح!` : `Purchased ${item.nameEn}!`
        : isAr ? 'العملات غير كافية! أكمل مهمة أو شاهد إعلان.' : 'Not enough coins!'
    );
    window.setTimeout(() => setToast(null), 2200);
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#040c1f] overflow-hidden">
      <header className="shrink-0 px-4 pt-safe py-3 border-b border-white/10 bg-[#05122b] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button onClick={onBack} className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
            {isAr ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-white">{isAr ? 'متجر الأدوات والقطع' : 'Parts & Tools Shop'}</h1>
            <p className="text-xs text-sky-300/80">{isAr ? 'طوّر أدواتك واشترِ الغاز وقطع الغيار' : 'Upgrade tools & stock up'}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-[#040c1f] border border-amber-400/35 rounded-xl px-3 py-1.5">
          <GameIcon src={ASSETS.iconCoins} alt="" className="w-5 h-5" rounded="rounded-md" />
          <span className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">{progress.coins}</span>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 max-w-5xl w-full mx-auto pb-8">
        {toast && (
          <div className="mb-3 px-4 py-2.5 rounded-2xl bg-sky-950 border border-sky-400/50 text-sky-100 text-xs font-extrabold text-center animate-fade-in">
            {toast}
          </div>
        )}

        {/* Free Coins Rewarded Ad Banner */}
        <button
          onClick={() => onWatchRewardedAd('coins')}
          className="w-full mb-4 p-4 rounded-2xl bg-gradient-to-l from-emerald-600/30 to-sky-600/20 border border-emerald-400/45 flex items-center justify-between gap-3 text-start hover:border-emerald-300 transition-all"
        >
          <div className="flex items-center gap-3">
            <GameIcon src={ASSETS.iconCoins} alt="" className="w-12 h-12" />
            <div>
              <div className="text-sm font-black text-white">
                {isAr ? 'احصل على +120 عملة مجاناً' : 'Get +120 Free Coins'}
              </div>
              <div className="text-xs text-emerald-200/90">
                {isAr ? 'شاهد إعلان فيديو قصير اختياري بالكامل' : 'Watch a short optional video ad'}
              </div>
            </div>
          </div>
          <span className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-1 shrink-0">
            <Play className="w-3.5 h-3.5 fill-slate-950" />
            {isAr ? 'مشاهدة' : 'Watch'}
          </span>
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SHOP_ITEMS.map((item) => {
            const isUpgrade = item.type === 'tool_upgrade' && item.targetToolId;
            const currentLvl = isUpgrade ? progress.toolLevels[item.targetToolId!] || 1 : 0;
            const maxLvl = isUpgrade && currentLvl >= 3;
            const ownedCount = item.partKey ? progress.inventory[item.partKey] || 0 : 0;

            return (
              <div key={item.id} className="bg-[#071633] border border-sky-400/20 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <GameIcon src={item.image} alt="" className="w-14 h-14 border border-white/10" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-extrabold text-white leading-snug">
                      {isAr ? item.nameAr : item.nameEn}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                      {isAr ? item.descAr : item.descEn}
                    </p>
                    <div className="text-[11px] font-mono text-sky-300 mt-1">
                      {isUpgrade
                        ? isAr ? `المستوى الحالي: ${currentLvl}/3` : `Level: ${currentLvl}/3`
                        : isAr ? `لديك: ×${ownedCount}` : `Owned: ×${ownedCount}`}
                    </div>
                  </div>
                </div>
                <button
                  disabled={Boolean(maxLvl)}
                  onClick={() => handleBuy(item)}
                  className={`mt-auto w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all ${
                    maxLvl
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 cursor-default'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950 active:scale-[0.98]'
                  }`}
                >
                  {maxLvl ? (
                    isAr ? 'تمت الترقية للحد الأقصى' : 'MAX LEVEL'
                  ) : (
                    <>
                      <span>{isAr ? 'شراء بـ' : 'Buy for'}</span>
                      <span className="font-mono font-black">{item.price}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
