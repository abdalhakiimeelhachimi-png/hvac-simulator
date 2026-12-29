import React from 'react';
import { ASSETS } from '../../data/assets';
import { PlayerProgress, RewardedAdPurpose, ScreenId } from '../../types/game';
import { xpForNextLevel } from '../../data/gameData';
import { getTodayKey } from '../../utils/storage';
import { GameIcon } from '../ui/GameIcon';
import { AdMobBanner } from '../admob/AdMobService';
import { Gift, Play, Wrench, ShoppingBag, Settings } from 'lucide-react';

interface MainMenuScreenProps {
  progress: PlayerProgress;
  onNavigate: (screen: ScreenId) => void;
  onOpenCalculator: () => void;
  onClaimDaily: () => void;
  onWatchRewardedAd: (purpose: RewardedAdPurpose) => void;
}

export function MainMenuScreen({
  progress,
  onNavigate,
  onOpenCalculator,
  onClaimDaily,
  onWatchRewardedAd,
}: MainMenuScreenProps) {
  const isAr = progress.settings.language === 'ar';
  const nextXp = xpForNextLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / Math.max(1, nextXp)) * 100));
  const dailyAvailable = progress.lastDailyClaimDate !== getTodayKey();

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden bg-[#040c1f]">
      {/* Hero Background */}
      <img
        src={ASSETS.bgHero}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#040c1f]/85 via-[#040c1f]/50 to-[#040c1f]/95" />

      {/* Top HUD Bar */}
      <header className="relative z-10 px-4 pt-safe py-3 flex items-center justify-between gap-2 max-w-5xl w-full mx-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl overflow-hidden border border-sky-400/50 shrink-0 shadow-lg">
            <img src={ASSETS.appIcon} alt="App Icon" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <img src={ASSETS.iconXpStar} alt="XP" className="w-5 h-5 object-contain shrink-0" referrerPolicy="no-referrer" />
              <span className="text-xs font-extrabold text-white whitespace-nowrap">
                {isAr ? `المستوى ${progress.level}` : `Level ${progress.level}`}
              </span>
            </div>
            <div className="w-24 sm:w-32 h-1.5 bg-white/15 rounded-full overflow-hidden mt-1">
              <div className="h-full bg-sky-400 transition-all" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 bg-[#061533]/90 border border-amber-400/35 rounded-xl px-2.5 py-1.5">
            <GameIcon src={ASSETS.iconCoins} alt="Coins" className="w-5 h-5" rounded="rounded-md" />
            <span className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">{progress.coins}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#061533]/90 border border-sky-400/30 rounded-xl px-2.5 py-1.5">
            <GameIcon src={ASSETS.iconStars} alt="Stars" className="w-5 h-5" rounded="rounded-md" />
            <span className="font-mono text-sm font-extrabold text-white tabular-nums">{progress.totalStars}</span>
          </div>
          <button
            onClick={() => onNavigate('settings')}
            className="w-10 h-10 rounded-xl bg-[#061533]/90 border border-white/15 hover:border-sky-400/50 flex items-center justify-center text-white shrink-0"
            aria-label={isAr ? 'الإعدادات' : 'Settings'}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-2 flex flex-col justify-between max-w-5xl w-full mx-auto">
        <div className="my-auto py-4 text-center">
          <h1 className="text-3xl sm:text-5xl font-black text-white drop-shadow-lg leading-tight mb-2">
            {isAr ? 'محاكي فني التبريد والتكييف' : 'HVAC Technician Simulator'}
          </h1>
          <p className="text-sm sm:text-base text-sky-100/90 max-w-md mx-auto mb-7">
            {isAr
              ? 'مكيفات منزلية · ثلاجات · غرف تبريد · تكييف سيارات'
              : 'Home AC · Refrigerators · Cold Rooms · Car AC'}
          </p>

          {/* Primary Play CTA */}
          <button
            onClick={() => onNavigate('services')}
            className="w-full max-w-sm mx-auto h-16 rounded-2xl bg-gradient-to-l from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 active:scale-[0.98] text-slate-950 font-black text-xl flex items-center justify-center gap-3 shadow-xl shadow-sky-500/30 border border-sky-200/60 transition-all mb-4"
          >
            <GameIcon src={ASSETS.iconPlay} alt="Play" className="w-10 h-10 border border-white/30" />
            <span>{isAr ? 'ابدأ العمل الآن' : 'Start Working'}</span>
          </button>

          {/* Daily Reward & Rewarded Ad Row */}
          <div className="grid grid-cols-2 gap-2.5 max-w-sm mx-auto mb-5">
            <button
              onClick={onClaimDaily}
              disabled={!dailyAvailable}
              className={`h-12 rounded-xl px-3 flex items-center justify-center gap-2 text-xs font-extrabold border transition-all ${
                dailyAvailable
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-[#071633]/70 border-white/10 text-slate-400 cursor-default'
              }`}
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {dailyAvailable
                  ? isAr ? 'المكافأة اليومية' : 'Daily Reward'
                  : isAr ? 'تم الاستلام اليوم' : 'Claimed Today'}
              </span>
            </button>
            <button
              onClick={() => onWatchRewardedAd('coins')}
              className="h-12 rounded-xl px-3 bg-emerald-500/20 border border-emerald-400/50 hover:bg-emerald-500/30 text-emerald-200 flex items-center justify-center gap-1.5 text-xs font-extrabold transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-emerald-300 shrink-0" />
              <span className="truncate">{isAr ? 'إعلان = +120 عملة' : 'Ad = +120 Coins'}</span>
            </button>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
            <button
              onClick={() => onNavigate('workshop')}
              className="bg-[#061533]/90 hover:bg-[#0a214d] border border-sky-400/25 rounded-2xl p-3.5 flex flex-col items-center gap-2 transition-all active:scale-[0.98]"
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-sky-400/30 bg-[#051636] flex items-center justify-center">
                <Wrench className="w-6 h-6 text-sky-300" />
              </div>
              <span className="text-sm font-bold text-white">{isAr ? 'الورشة والمخزون' : 'Workshop'}</span>
            </button>

            <button
              onClick={() => onNavigate('shop')}
              className="bg-[#061533]/90 hover:bg-[#0a214d] border border-sky-400/25 rounded-2xl p-3.5 flex flex-col items-center gap-2 transition-all active:scale-[0.98]"
            >
              <GameIcon src={ASSETS.iconGasCylinder} alt="Shop" className="w-12 h-12 border border-sky-400/30" />
              <span className="text-sm font-bold text-white flex items-center gap-1">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
                {isAr ? 'المتجر' : 'Shop'}
              </span>
            </button>

            <button
              onClick={onOpenCalculator}
              className="bg-[#061533]/90 hover:bg-[#0a214d] border border-sky-400/25 rounded-2xl p-3.5 flex flex-col items-center gap-2 transition-all active:scale-[0.98]"
            >
              <GameIcon src={ASSETS.iconCalculator} alt="Calculator" className="w-12 h-12 border border-sky-400/30" />
              <span className="text-sm font-bold text-white">{isAr ? 'حاسبة التبريد' : 'PT Calculator'}</span>
            </button>

            <button
              onClick={() => onNavigate('achievements')}
              className="bg-[#061533]/90 hover:bg-[#0a214d] border border-sky-400/25 rounded-2xl p-3.5 flex flex-col items-center gap-2 transition-all active:scale-[0.98]"
            >
              <GameIcon src={ASSETS.iconTrophy} alt="Achievements" className="w-12 h-12 border border-amber-400/30" />
              <span className="text-sm font-bold text-white">{isAr ? 'الإنجازات' : 'Achievements'}</span>
            </button>
          </div>
        </div>
      </main>

      {/* Banner Ad ONLY on Main Menu & Services */}
      <div className="relative z-10">
        <AdMobBanner language={progress.settings.language} />
      </div>
    </div>
  );
}
