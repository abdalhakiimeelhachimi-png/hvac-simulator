import React from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { GAME_MODES, MISSIONS } from '../../data/gameData';
import { GameModeId, PlayerProgress } from '../../types/game';
import { AdMobBanner } from '../admob/AdMobService';
import { GameIcon } from '../ui/GameIcon';
import { ASSETS } from '../../data/assets';

interface ServicesScreenProps {
  progress: PlayerProgress;
  onBack: () => void;
  onSelectMode: (modeId: GameModeId) => void;
}

export function ServicesScreen({ progress, onBack, onSelectMode }: ServicesScreenProps) {
  const isAr = progress.settings.language === 'ar';

  return (
    <div className="h-full w-full flex flex-col bg-[#040c1f] overflow-hidden">
      {/* Top bar */}
      <header className="shrink-0 px-4 pt-safe py-3 border-b border-white/10 bg-[#05122b] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
            aria-label={isAr ? 'رجوع' : 'Back'}
          >
            {isAr ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold text-white truncate">
              {isAr ? 'أقسام الصيانة والخدمات' : 'Service Modes'}
            </h1>
            <p className="text-xs text-sky-300/80 truncate">
              {isAr ? 'اختر نوع الجهاز لبدء المهام الواقعية' : 'Select equipment type to start'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-[#040c1f] border border-amber-400/30 rounded-xl px-2.5 py-1.5 shrink-0">
          <GameIcon src={ASSETS.iconCoins} alt="Coins" className="w-5 h-5" rounded="rounded-md" />
          <span className="font-mono text-xs font-extrabold text-amber-300 tabular-nums">{progress.coins}</span>
        </div>
      </header>

      {/* Four Mode Cards */}
      <main className="flex-1 overflow-y-auto px-4 py-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
          {GAME_MODES.map((mode) => {
            const modeMissions = MISSIONS.filter((m) => m.modeId === mode.id);
            const doneCount = modeMissions.filter((m) => Boolean(progress.completedMissions[m.id])).length;
            const totalModeStars = modeMissions.reduce(
              (acc, m) => acc + (progress.completedMissions[m.id]?.stars || 0),
              0
            );
            const maxStars = modeMissions.length * 5;

            return (
              <button
                key={mode.id}
                onClick={() => onSelectMode(mode.id)}
                className="group relative h-64 sm:h-80 rounded-3xl overflow-hidden border border-sky-400/25 hover:border-sky-300 text-start flex flex-col justify-end shadow-xl transition-all active:scale-[0.98]"
              >
                <img
                  src={mode.image}
                  alt={isAr ? mode.titleAr : mode.titleEn}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#030a1c] via-[#04102b]/65 to-transparent" />

                <div className="relative z-10 p-4">
                  <div className="flex items-center justify-between text-[11px] font-mono text-sky-200 mb-1">
                    <span>{mode.refrigerants.join(' · ')}</span>
                    <span className="tabular-nums">
                      {doneCount}/{modeMissions.length} {isAr ? 'مهمة' : 'jobs'}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white leading-snug mb-1">
                    {isAr ? mode.titleAr : mode.titleEn}
                  </h2>
                  <p className="text-xs text-slate-200/90 leading-relaxed line-clamp-2 mb-2.5">
                    {isAr ? mode.descriptionAr : mode.descriptionEn}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-white/15 text-xs">
                    <span className="text-amber-300 font-bold tabular-nums">
                      {totalModeStars}/{maxStars} ★
                    </span>
                    <span className="text-sky-300 font-extrabold">
                      {isAr ? 'دخول المهام ←' : 'Enter →'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Banner Ad ONLY on Main Menu & Services */}
      <AdMobBanner language={progress.settings.language} />
    </div>
  );
}
