import React from 'react';
import { ArrowRight, ArrowLeft, Star } from 'lucide-react';
import { GAME_MODES, MISSIONS } from '../../data/gameData';
import { GameModeId, Mission, PlayerProgress } from '../../types/game';
import { ASSETS } from '../../data/assets';
import { GameIcon } from '../ui/GameIcon';

interface MissionsScreenProps {
  modeId: GameModeId;
  progress: PlayerProgress;
  onBack: () => void;
  onSelectMission: (mission: Mission) => void;
}

export function MissionsScreen({ modeId, progress, onBack, onSelectMission }: MissionsScreenProps) {
  const isAr = progress.settings.language === 'ar';
  const mode = GAME_MODES.find((m) => m.id === modeId) || GAME_MODES[0];
  const list = MISSIONS.filter((m) => m.modeId === modeId);

  return (
    <div className="h-full w-full flex flex-col bg-[#040c1f] overflow-hidden">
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
              {isAr ? mode.titleAr : mode.titleEn}
            </h1>
            <p className="text-xs text-sky-300/80 truncate">
              {isAr ? `مستواك الحالي: ${progress.level} · ${list.length} مهام متاحة` : `Level ${progress.level} · ${list.length} missions`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-[#040c1f] border border-sky-400/30 rounded-xl px-2.5 py-1.5 shrink-0">
          <GameIcon src={ASSETS.iconStars} alt="Stars" className="w-5 h-5" rounded="rounded-md" />
          <span className="font-mono text-xs font-extrabold text-white tabular-nums">{progress.totalStars}</span>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 max-w-6xl mx-auto pb-6">
          {list.map((mission) => {
            const unlocked = progress.level >= mission.unlockLevel;
            const rec = progress.completedMissions[mission.id];
            const starsEarned = rec?.stars || 0;

            return (
              <button
                key={mission.id}
                disabled={!unlocked}
                onClick={() => onSelectMission(mission)}
                className={`group rounded-2xl overflow-hidden border text-start flex flex-col transition-all ${
                  unlocked
                    ? 'bg-[#071838] border-sky-400/25 hover:border-sky-300 active:scale-[0.98] shadow-lg'
                    : 'bg-[#061126] border-white/10 opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="relative h-40 w-full overflow-hidden bg-[#040c1f]">
                  <img
                    src={mission.image}
                    alt={isAr ? mission.titleAr : mission.titleEn}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${unlocked ? 'group-hover:scale-105 transition-transform duration-500' : 'grayscale brightness-50'}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071838] via-transparent to-black/30" />

                  <div className="absolute top-2.5 start-2.5 text-[11px] font-mono font-bold text-white bg-black/55 px-2 py-0.5 rounded-lg">
                    {mission.refrigerant}
                  </div>

                  {mission.isTutorial && (
                    <div className="absolute top-2.5 end-2.5 text-[11px] font-extrabold text-slate-950 bg-sky-400 px-2.5 py-0.5 rounded-lg">
                      {isAr ? 'مهمة تعليمية' : 'Tutorial'}
                    </div>
                  )}

                  {!unlocked && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45">
                      <GameIcon src={ASSETS.iconLock} alt="Locked" className="w-12 h-12 mb-1 border border-white/20" />
                      <span className="text-xs font-extrabold text-white">
                        {isAr ? `يُفتح عند المستوى ${mission.unlockLevel}` : `Unlocks Lv.${mission.unlockLevel}`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h2 className="text-base font-extrabold text-white leading-snug">
                      {isAr ? mission.titleAr : mission.titleEn}
                    </h2>
                    <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${s <= starsEarned ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-2 mb-3">
                    {isAr ? mission.subtitleAr : mission.subtitleEn}
                  </p>

                  <div className="mt-auto pt-2.5 border-t border-white/10 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-mono font-bold tabular-nums">
                      <span className="text-amber-300 flex items-center gap-1">
                        <GameIcon src={ASSETS.iconCoins} alt="" className="w-4 h-4" rounded="rounded" />
                        {mission.rewardCoins}
                      </span>
                      <span className="text-sky-300">+{mission.rewardXp} XP</span>
                    </div>
                    <span className="text-slate-400 font-mono text-[11px] tabular-nums">
                      {mission.steps.length} {isAr ? 'خطوات' : 'steps'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
