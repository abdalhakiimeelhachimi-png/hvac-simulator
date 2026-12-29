import React from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { ACHIEVEMENTS } from '../../data/gameData';
import { PlayerProgress } from '../../types/game';
import { ASSETS } from '../../data/assets';
import { GameIcon } from '../ui/GameIcon';

interface AchievementsScreenProps {
  progress: PlayerProgress;
  onBack: () => void;
  onClaimAchievement: (id: string, coins: number) => void;
}

export function AchievementsScreen({ progress, onBack, onClaimAchievement }: AchievementsScreenProps) {
  const isAr = progress.settings.language === 'ar';

  return (
    <div className="h-full w-full flex flex-col bg-[#040c1f] overflow-hidden">
      <header className="shrink-0 px-4 pt-safe py-3 border-b border-white/10 bg-[#05122b] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button onClick={onBack} className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
            {isAr ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2.5">
            <GameIcon src={ASSETS.iconTrophy} alt="" className="w-10 h-10" />
            <div>
              <h1 className="text-lg font-extrabold text-white">{isAr ? 'الإنجازات والأوسمة' : 'Achievements'}</h1>
              <p className="text-xs text-amber-300 font-mono">
                {progress.claimedAchievements.length}/{ACHIEVEMENTS.length} {isAr ? 'مكتملة' : 'claimed'}
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 max-w-4xl w-full mx-auto pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = ach.requirement(progress);
            const claimed = progress.claimedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-2xl p-4 border flex items-center gap-3.5 ${
                  claimed
                    ? 'bg-emerald-950/35 border-emerald-400/35'
                    : unlocked
                      ? 'bg-[#0b2350] border-amber-400/55 shadow-lg'
                      : 'bg-[#07142e] border-white/10 opacity-75'
                }`}
              >
                <GameIcon
                  src={claimed ? ASSETS.iconSuccess : unlocked ? ASSETS.iconTrophy : ASSETS.iconLock}
                  alt=""
                  className="w-13 h-13 border border-white/10"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-white">{isAr ? ach.titleAr : ach.titleEn}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{isAr ? ach.descAr : ach.descEn}</div>
                  <div className="text-xs font-mono font-bold text-amber-300 mt-1">+{ach.rewardCoins}</div>
                </div>
                {unlocked && !claimed && (
                  <button
                    onClick={() => onClaimAchievement(ach.id, ach.rewardCoins)}
                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shrink-0"
                  >
                    {isAr ? 'استلام' : 'Claim'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
