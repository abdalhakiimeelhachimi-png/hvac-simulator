import React from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { TOOLS } from '../../data/gameData';
import { PlayerProgress } from '../../types/game';
import { ASSETS } from '../../data/assets';
import { GameIcon } from '../ui/GameIcon';

interface WorkshopScreenProps {
  progress: PlayerProgress;
  onBack: () => void;
  onOpenCalculator: () => void;
  onGoShop: () => void;
}

export function WorkshopScreen({ progress, onBack, onOpenCalculator, onGoShop }: WorkshopScreenProps) {
  const isAr = progress.settings.language === 'ar';

  const inventoryItems = [
    { key: 'R410A', labelAr: 'أسطوانة غاز R410A', labelEn: 'R410A Cylinder', img: ASSETS.iconGasCylinder },
    { key: 'R32', labelAr: 'أسطوانة غاز R32', labelEn: 'R32 Cylinder', img: ASSETS.iconGasCylinder },
    { key: 'R134a', labelAr: 'أسطوانة غاز R134a', labelEn: 'R134a Cylinder', img: ASSETS.iconGasCylinder },
    { key: 'capacitor', labelAr: 'مكثف تشغيل 45μF', labelEn: 'Run Capacitor', img: ASSETS.unitOutdoorOpen },
    { key: 'pcb', labelAr: 'لوحة إلكترونية PCB', labelEn: 'PCB Control Board', img: ASSETS.unitOutdoorOpen },
    { key: 'compressor', labelAr: 'ضاغط روتاري', labelEn: 'Rotary Compressor', img: ASSETS.unitOutdoorOpen },
  ];

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden bg-[#040c1f]">
      <img
        src={ASSETS.bgWorkshop}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#040c1f]/90 via-[#040c1f]/75 to-[#040c1f]/95" />

      <header className="relative z-10 shrink-0 px-4 pt-safe py-3 border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          >
            {isAr ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-white">{isAr ? 'الورشة والمخزون' : 'Workshop & Inventory'}</h1>
            <p className="text-xs text-sky-300/80">{isAr ? 'أدواتك الفنية وقطع الغيار المتوفرة' : 'Your tools and spare parts'}</p>
          </div>
        </div>
        <button
          onClick={onOpenCalculator}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#071633] border border-sky-400/35 text-xs font-bold text-sky-200"
        >
          <GameIcon src={ASSETS.iconCalculator} alt="" className="w-6 h-6" rounded="rounded-md" />
          <span className="hidden sm:inline">{isAr ? 'حاسبة التبريد' : 'PT Calc'}</span>
        </button>
      </header>

      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-4 max-w-5xl w-full mx-auto space-y-6 pb-8">
        {/* Owned Parts & Gas */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-white">{isAr ? 'مخزون الغاز وقطع الغيار' : 'Gas & Spare Parts'}</h2>
            <button onClick={onGoShop} className="text-xs font-bold text-sky-300 hover:underline">
              {isAr ? 'شراء المزيد من المتجر ←' : 'Buy more →'}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {inventoryItems.map((item) => (
              <div key={item.key} className="bg-[#071633]/90 border border-sky-400/20 rounded-2xl p-3 flex items-center gap-3">
                <GameIcon src={item.img} alt="" className="w-12 h-12 border border-white/10" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{isAr ? item.labelAr : item.labelEn}</div>
                  <div className="font-mono text-sm font-extrabold text-sky-300 tabular-nums">
                    ×{progress.inventory[item.key] || 0}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Tools list */}
        <section>
          <h2 className="text-base font-extrabold text-white mb-3">{isAr ? 'أدوات الصيانة ومستوياتها' : 'Tools & Levels'}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TOOLS.map((tool) => {
              const lvl = progress.toolLevels[tool.id] || 1;
              return (
                <div key={tool.id} className="bg-[#071633]/90 border border-white/10 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-white">{isAr ? tool.nameAr : tool.nameEn}</div>
                    <div className="text-xs text-slate-300 mt-0.5">{isAr ? tool.shortDescAr : tool.shortDescEn}</div>
                  </div>
                  <div className="px-2.5 py-1 rounded-xl bg-sky-500/20 border border-sky-400/40 font-mono text-xs font-extrabold text-sky-300 shrink-0">
                    Lv.{lvl}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
