import React, { useState } from 'react';
import { X, Thermometer, Gauge } from 'lucide-react';
import { REFRIGERANTS, barToPsi, pressurePsiToTemp, psiToBar, tempToPressurePsi } from '../../data/refrigerants';
import { RefrigerantType } from '../../types/game';
import { ASSETS } from '../../data/assets';
import { GameIcon } from '../ui/GameIcon';

interface RefrigerationCalculatorProps {
  language: 'ar' | 'en';
  initialGas?: RefrigerantType;
  onClose: () => void;
}

const GAS_LIST: RefrigerantType[] = ['R22', 'R410A', 'R32', 'R134a'];

export function RefrigerationCalculator({ language, initialGas = 'R410A', onClose }: RefrigerationCalculatorProps) {
  const isAr = language === 'ar';
  const [gas, setGas] = useState<RefrigerantType>(initialGas);
  const [mode, setMode] = useState<'t2p' | 'p2t'>('t2p');
  const [tempC, setTempC] = useState<number>(5);
  const [pressureUnit, setPressureUnit] = useState<'PSI' | 'BAR'>('PSI');
  const [pressureVal, setPressureVal] = useState<number>(117);

  const spec = REFRIGERANTS[gas];
  const computedPsi = mode === 't2p' ? tempToPressurePsi(gas, tempC) : pressureUnit === 'PSI' ? pressureVal : barToPsi(pressureVal);
  const computedBar = psiToBar(computedPsi);
  const computedTemp = mode === 'p2t' ? pressurePsiToTemp(gas, computedPsi) : tempC;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-md bg-[#071633] border border-sky-400/25 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <GameIcon src={ASSETS.iconCalculator} alt="Calculator" className="w-11 h-11" />
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {isAr ? 'حاسبة التبريد (ضغط / حرارة)' : 'Refrigeration P-T Calculator'}
              </h2>
              <p className="text-xs text-sky-300/80">
                {isAr ? 'حسابات دقيقة لغازات R22 · R410A · R32 · R134a' : 'Accurate saturation curves for R22 · R410A · R32 · R134a'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Gas Selector */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          {GAS_LIST.map((g) => (
            <button
              key={g}
              onClick={() => setGas(g)}
              className={`py-2.5 rounded-xl font-mono text-sm font-bold transition-all border ${
                gas === g
                  ? 'bg-sky-500 text-slate-950 border-sky-300 shadow-lg shadow-sky-500/25'
                  : 'bg-[#0b2149] text-slate-200 border-white/10 hover:border-sky-400/40'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Conversion Mode Switch */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#040c1f] rounded-xl mb-4">
          <button
            onClick={() => setMode('t2p')}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mode === 't2p' ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40' : 'text-slate-400'
            }`}
          >
            <Thermometer className="w-4 h-4" />
            {isAr ? 'حرارة ← ضغط' : 'Temp → Pressure'}
          </button>
          <button
            onClick={() => setMode('p2t')}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mode === 'p2t' ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40' : 'text-slate-400'
            }`}
          >
            <Gauge className="w-4 h-4" />
            {isAr ? 'ضغط ← حرارة' : 'Pressure → Temp'}
          </button>
        </div>

        {/* Input slider */}
        {mode === 't2p' ? (
          <div className="bg-[#0b2149] rounded-2xl p-4 mb-4 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300">{isAr ? 'درجة حرارة التبخر/التكثيف (°C)' : 'Saturation Temp (°C)'}</span>
              <span className="font-mono text-xl font-bold text-sky-300 tabular-nums">{tempC}°C</span>
            </div>
            <input
              type="range"
              min={-30}
              max={55}
              step={1}
              value={tempC}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="w-full accent-sky-400 h-2 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
              <span>-30°C</span>
              <span>0°C</span>
              <span>25°C</span>
              <span>55°C</span>
            </div>
          </div>
        ) : (
          <div className="bg-[#0b2149] rounded-2xl p-4 mb-4 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300">{isAr ? 'الضغط المقاس' : 'Measured Pressure'}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (pressureUnit === 'BAR') {
                      setPressureVal(Math.round(barToPsi(pressureVal)));
                      setPressureUnit('PSI');
                    }
                  }}
                  className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${pressureUnit === 'PSI' ? 'bg-sky-500 text-slate-950' : 'bg-white/10 text-slate-300'}`}
                >
                  PSI
                </button>
                <button
                  onClick={() => {
                    if (pressureUnit === 'PSI') {
                      setPressureVal(Number(psiToBar(pressureVal).toFixed(1)));
                      setPressureUnit('BAR');
                    }
                  }}
                  className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${pressureUnit === 'BAR' ? 'bg-sky-500 text-slate-950' : 'bg-white/10 text-slate-300'}`}
                >
                  BAR
                </button>
              </div>
            </div>
            <div className="text-center font-mono text-2xl font-bold text-amber-300 tabular-nums mb-2">
              {pressureVal} {pressureUnit}
            </div>
            <input
              type="range"
              min={0}
              max={pressureUnit === 'PSI' ? 480 : 33}
              step={pressureUnit === 'PSI' ? 1 : 0.2}
              value={pressureVal}
              onChange={(e) => setPressureVal(Number(e.target.value))}
              className="w-full accent-amber-400 h-2 rounded-lg cursor-pointer"
            />
          </div>
        )}

        {/* Result Readout */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-[#040c1f] border border-sky-400/25 rounded-2xl p-3 text-center">
            <div className="text-[11px] text-slate-400">{isAr ? 'الضغط PSI' : 'PSI'}</div>
            <div className="font-mono text-lg font-extrabold text-sky-300 tabular-nums mt-0.5">
              {computedPsi.toFixed(1)}
            </div>
          </div>
          <div className="bg-[#040c1f] border border-sky-400/25 rounded-2xl p-3 text-center">
            <div className="text-[11px] text-slate-400">{isAr ? 'الضغط BAR' : 'BAR'}</div>
            <div className="font-mono text-lg font-extrabold text-emerald-300 tabular-nums mt-0.5">
              {computedBar.toFixed(2)}
            </div>
          </div>
          <div className="bg-[#040c1f] border border-amber-400/25 rounded-2xl p-3 text-center">
            <div className="text-[11px] text-slate-400">{isAr ? 'الحرارة °C' : 'Temp °C'}</div>
            <div className="font-mono text-lg font-extrabold text-amber-300 tabular-nums mt-0.5">
              {computedTemp.toFixed(1)}°
            </div>
          </div>
        </div>

        {/* Operating Range Summary */}
        <div className="bg-[#0b2149]/80 rounded-2xl p-3.5 border border-white/10 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-300">{isAr ? 'ضغط السحب الطبيعي:' : 'Normal Suction:'}</span>
            <span className="font-mono font-bold text-sky-300 tabular-nums">
              {spec.normalSuctionPsi[0]} - {spec.normalSuctionPsi[1]} PSI
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-300">{isAr ? 'ضغط الطرد الطبيعي:' : 'Normal Discharge:'}</span>
            <span className="font-mono font-bold text-orange-300 tabular-nums">
              {spec.normalDischargePsi[0]} - {spec.normalDischargePsi[1]} PSI
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-300">{isAr ? 'تصنيف الأمان:' : 'Safety Class:'}</span>
            <span className="font-mono font-bold text-emerald-300">{spec.safetyClass}</span>
          </div>
          <p className="text-slate-400 pt-1 border-t border-white/10 leading-relaxed">
            {isAr ? spec.descriptionAr : spec.descriptionEn}
          </p>
        </div>
      </div>
    </div>
  );
}
