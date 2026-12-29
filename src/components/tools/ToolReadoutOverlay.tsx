import React from 'react';
import { RefrigerantType, ToolId } from '../../types/game';

interface ToolReadoutProps {
  selectedTool: ToolId;
  powerOn: boolean;
  lowPsi: number;
  highPsi: number;
  microns: number;
  chargedGrams: number;
  targetGrams: number;
  leakIntensity: number; // 0..1
  refrigerant: RefrigerantType;
  language: 'ar' | 'en';
  faultHint?: string;
}

export function ToolReadoutOverlay({
  selectedTool,
  powerOn,
  lowPsi,
  highPsi,
  microns,
  chargedGrams,
  targetGrams,
  leakIntensity,
  refrigerant,
  language,
  faultHint,
}: ToolReadoutProps) {
  const isAr = language === 'ar';

  if (selectedTool === 'manifold') {
    const lowAngle = -125 + Math.min(250, (lowPsi / 250) * 250);
    const highAngle = -125 + Math.min(250, (highPsi / 500) * 250);
    return (
      <div className="bg-[#05122b]/95 border border-sky-400/35 rounded-2xl p-2.5 shadow-xl flex items-center gap-3">
        {/* Low side dial */}
        <div className="flex flex-col items-center">
          <div className="relative w-14 h-14 rounded-full bg-slate-950 border-2 border-sky-400 flex items-center justify-center">
            <div
              className="absolute bottom-1/2 left-1/2 w-0.5 h-5 bg-sky-300 origin-bottom rounded-full transition-transform duration-300"
              style={{ transform: `translateX(-50%) rotate(${lowAngle}deg)` }}
            />
            <div className="w-2 h-2 rounded-full bg-white z-10" />
            <span className="absolute bottom-1.5 text-[9px] font-mono text-sky-300 font-bold tabular-nums">
              {Math.round(lowPsi)}
            </span>
          </div>
          <span className="text-[10px] text-sky-300 mt-0.5">{isAr ? 'سحب PSI' : 'LOW PSI'}</span>
        </div>
        {/* High side dial */}
        <div className="flex flex-col items-center">
          <div className="relative w-14 h-14 rounded-full bg-slate-950 border-2 border-red-400 flex items-center justify-center">
            <div
              className="absolute bottom-1/2 left-1/2 w-0.5 h-5 bg-red-400 origin-bottom rounded-full transition-transform duration-300"
              style={{ transform: `translateX(-50%) rotate(${highAngle}deg)` }}
            />
            <div className="w-2 h-2 rounded-full bg-white z-10" />
            <span className="absolute bottom-1.5 text-[9px] font-mono text-red-300 font-bold tabular-nums">
              {Math.round(highPsi)}
            </span>
          </div>
          <span className="text-[10px] text-red-300 mt-0.5">{isAr ? 'طرد PSI' : 'HIGH PSI'}</span>
        </div>
        <div className="text-[10px] font-mono text-slate-300 leading-tight">
          <div className="text-sky-300 font-bold">{refrigerant}</div>
          <div>{powerOn ? (isAr ? 'يعمل' : 'RUN') : (isAr ? 'ساكن' : 'OFF')}</div>
        </div>
      </div>
    );
  }

  if (selectedTool === 'vacuum') {
    const clean = microns <= 500;
    return (
      <div className="bg-[#05122b]/95 border border-sky-400/35 rounded-2xl px-3.5 py-2.5 shadow-xl">
        <div className="text-[10px] text-slate-300">{isAr ? 'عداد الفاكيوم الرقمي' : 'Digital Micron Gauge'}</div>
        <div className={`font-mono text-xl font-extrabold tabular-nums ${clean ? 'text-emerald-400' : 'text-amber-300'}`}>
          {Math.round(microns).toLocaleString()} <span className="text-xs">μm</span>
        </div>
        <div className="text-[10px] text-slate-400">
          {clean ? (isAr ? 'تفريغ ممتاز (< 500)' : 'Vacuum OK (< 500)') : (isAr ? 'الهدف أقل من 500 μm' : 'Target < 500 μm')}
        </div>
      </div>
    );
  }

  if (selectedTool === 'multimeter') {
    const voltage = powerOn ? 228.4 : 0.0;
    return (
      <div className="bg-[#05122b]/95 border border-amber-400/40 rounded-2xl px-3.5 py-2.5 shadow-xl">
        <div className="text-[10px] text-amber-300">{isAr ? 'ملتي ميتر رقمي' : 'Digital Multimeter'}</div>
        <div className={`font-mono text-xl font-extrabold tabular-nums ${powerOn ? 'text-red-400' : 'text-emerald-400'}`}>
          {voltage.toFixed(1)} <span className="text-xs">V AC</span>
        </div>
        <div className="text-[10px] text-slate-300">
          {faultHint || (powerOn ? (isAr ? 'تحذير: جهد كهربائي حي!' : 'Live voltage!') : (isAr ? 'آمن · 0V' : 'Safe · 0V'))}
        </div>
      </div>
    );
  }

  if (selectedTool === 'scale') {
    const pct = Math.min(100, Math.round((chargedGrams / Math.max(1, targetGrams)) * 100));
    return (
      <div className="bg-[#05122b]/95 border border-emerald-400/40 rounded-2xl px-3.5 py-2.5 shadow-xl min-w-[160px]">
        <div className="flex justify-between text-[10px] text-slate-300">
          <span>{isAr ? `ميزان شحن ${refrigerant}` : `Scale ${refrigerant}`}</span>
          <span className="font-mono">{pct}%</span>
        </div>
        <div className="font-mono text-xl font-extrabold text-emerald-300 tabular-nums">
          {Math.round(chargedGrams)} / {targetGrams} <span className="text-xs">g</span>
        </div>
        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mt-1">
          <div className="h-full bg-emerald-400 transition-all duration-200" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }

  if (selectedTool === 'leak_detector') {
    const pct = Math.round(leakIntensity * 100);
    return (
      <div className="bg-[#05122b]/95 border border-orange-400/40 rounded-2xl px-3.5 py-2.5 shadow-xl min-w-[155px]">
        <div className="text-[10px] text-orange-300">{isAr ? 'كاشف تسريب الغاز' : 'Leak Detector'}</div>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${pct > 60 ? 'bg-red-500' : 'bg-amber-400'}`}
              style={{ width: `${Math.max(10, pct)}%` }}
            />
          </div>
          <span className="font-mono text-xs font-bold text-white tabular-nums">{pct}%</span>
        </div>
      </div>
    );
  }

  return null;
}
