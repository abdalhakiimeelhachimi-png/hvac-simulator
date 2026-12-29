import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Power,
  DoorOpen,
  DoorClosed,
  RefreshCcw,
  Star,
  ChevronDown,
  ChevronUp,
  Hand,
  Wrench,
  Gauge,
  Flame,
  Wind,
  Scissors,
  Zap,
  Scale,
  Search,
  CheckCircle2,
  Play,
} from 'lucide-react';
import { Mission, PlayerProgress, RewardedAdPurpose, ToolId, UnitPartId } from '../../types/game';
import { TOOLS } from '../../data/gameData';
import { ASSETS } from '../../data/assets';
import { HvacScene3D } from '../three/HvacScene3D';
import { ToolReadoutOverlay } from '../tools/ToolReadoutOverlay';
import { GameIcon } from '../ui/GameIcon';
import { audioEngine } from '../../utils/audio';

interface MissionPlayScreenProps {
  mission: Mission;
  progress: PlayerProgress;
  paused: boolean;
  onExit: () => void;
  onToggleSound: () => void;
  onOpenCalculator: () => void;
  onUseFreeHint: () => void;
  onRequestRewardedAd: (purpose: RewardedAdPurpose, onEarned: () => void) => void;
  onMissionFinish: (result: {
    missionId: string;
    stars: number;
    timeSec: number;
    mistakes: number;
    coinsEarned: number;
    xpEarned: number;
    doubleBonus?: boolean;
  }) => void;
}

const TOOL_ICONS: Record<ToolId, React.ComponentType<{ className?: string }>> = {
  hand: Hand,
  screwdriver: Wrench,
  multimeter: Zap,
  leak_detector: Search,
  pipe_cutter: Scissors,
  torch: Flame,
  vacuum: Wind,
  manifold: Gauge,
  scale: Scale,
};

export function MissionPlayScreen({
  mission,
  progress,
  paused,
  onExit,
  onToggleSound,
  onOpenCalculator,
  onUseFreeHint,
  onRequestRewardedAd,
  onMissionFinish,
}: MissionPlayScreenProps) {
  const isAr = progress.settings.language === 'ar';

  const [stepIdx, setStepIdx] = useState(0);
  const [selectedTool, setSelectedTool] = useState<ToolId>('hand');
  const [powerOn, setPowerOn] = useState(mission.initialPowerOn);
  const [coverOpen, setCoverOpen] = useState(false);
  const [filtersClean, setFiltersClean] = useState(mission.faultType !== 'clean' && mission.faultType !== 'charge');
  const [viewMode, setViewMode] = useState<'outdoor' | 'indoor' | 'fridge' | 'coldroom' | 'car'>(mission.initialView);
  const [cameraPresetKey, setCameraPresetKey] = useState<string | undefined>(mission.steps[0]?.cameraFocus);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);

  // Live tool physics state
  const [lowPsi, setLowPsi] = useState(
    mission.faultType === 'charge' || mission.faultType === 'brazing' || mission.faultType === 'vacuum'
      ? Math.round(mission.targetLowPsi * 0.58)
      : mission.targetLowPsi
  );
  const [highPsi, setHighPsi] = useState(Math.round(mission.targetHighPsi * 0.72));
  const [microns, setMicrons] = useState(760000);
  const [chargedGrams, setChargedGrams] = useState(
    mission.faultType === 'vacuum' || mission.faultType === 'brazing' || mission.faultType === 'compressor' ? 0 : Math.round(mission.targetChargeGrams * 0.45)
  );
  const [leakIntensity, setLeakIntensity] = useState(0.2);
  const [isWorking, setIsWorking] = useState(false);
  const [workProgress, setWorkProgress] = useState(0);
  const [showFlame, setShowFlame] = useState(false);
  const [showHoses, setShowHoses] = useState(false);
  const [showLeakSpark, setShowLeakSpark] = useState(mission.faultType === 'brazing');
  const [displayTempC, setDisplayTempC] = useState(mission.faultType === 'clean' || mission.faultType === 'charge' ? 29 : 23);

  const [finished, setFinished] = useState<{
    stars: number;
    coins: number;
    xp: number;
    doubled: boolean;
  } | null>(null);

  const timerRef = useRef<number | null>(null);
  const workTimerRef = useRef<number | null>(null);

  const activeStep = finished ? null : mission.steps[stepIdx] || null;

  // Mission stopwatch (pauses automatically when offline or finished!)
  useEffect(() => {
    if (paused || finished) return;
    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [paused, finished]);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (workTimerRef.current) window.clearInterval(workTimerRef.current);
    };
  }, []);

  // Automatically sync camera view when step changes for indoor/outdoor transitions
  useEffect(() => {
    if (!activeStep) return;
    if (activeStep.cameraFocus) {
      setCameraPresetKey(activeStep.cameraFocus);
      if (mission.modeId === 'home_ac') {
        if (activeStep.cameraFocus.startsWith('indoor')) setViewMode('indoor');
        else setViewMode('outdoor');
      }
    }
    setShowHint(false);
    // Visually show manifold hoses when relevant tool active
    setShowHoses(['manifold', 'vacuum', 'scale'].includes(activeStep.requiredTool));
  }, [activeStep, mission.modeId]);

  // Live audio beep when leak detector is selected near a leak
  useEffect(() => {
    if (selectedTool === 'leak_detector' && showLeakSpark && !paused && !finished) {
      setLeakIntensity(0.88);
      const id = window.setInterval(() => {
        audioEngine.playLeakBeep(0.9);
      }, 650);
      return () => window.clearInterval(id);
    }
    setLeakIntensity(0.15);
  }, [selectedTool, showLeakSpark, paused, finished]);

  const showWarning = useCallback((msg: string, deduct = true) => {
    audioEngine.playWarning();
    setWarningMsg(msg);
    if (deduct) setMistakes((m) => m + 1);
    window.setTimeout(() => setWarningMsg(null), 2800);
  }, []);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(null), 2200);
  }, []);

  const advanceStep = useCallback(() => {
    audioEngine.playStepDone();
    setIsWorking(false);
    setWorkProgress(0);
    setShowFlame(false);

    if (stepIdx + 1 >= mission.steps.length) {
      const timeBonus = elapsedSec <= mission.targetTimeSec ? 1 : 0;
      const computedStars = Math.max(1, Math.min(5, 5 - Math.floor(mistakes / 1) + (mistakes === 0 && timeBonus ? 0 : 0) - (elapsedSec > mission.targetTimeSec * 1.4 ? 1 : 0)));
      const coinsEarned = Math.max(60, mission.rewardCoins - mistakes * 20);
      const xpEarned = Math.max(40, mission.rewardXp - mistakes * 10);
      audioEngine.playSuccess();
      setFinished({ stars: computedStars, coins: coinsEarned, xp: xpEarned, doubled: false });
      onMissionFinish({
        missionId: mission.id,
        stars: computedStars,
        timeSec: elapsedSec,
        mistakes,
        coinsEarned,
        xpEarned,
      });
      return;
    }

    setStepIdx((prev) => prev + 1);
  }, [stepIdx, mission, elapsedSec, mistakes, onMissionFinish]);

  const executeStepAction = useCallback(
    (part: UnitPartId) => {
      if (!activeStep || isWorking || finished || paused) return;

      // Allow toggling power breaker freely at any time
      if (part === 'breaker' && selectedTool === 'hand') {
        const nextPower = !powerOn;
        setPowerOn(nextPower);
        audioEngine.playClick();
        if (activeStep.actionKind === 'power_off' && !nextPower) {
          showFeedback(isAr ? 'تم فصل الكهرباء بأمان!' : 'Power disconnected safely!');
          advanceStep();
        } else if (activeStep.requiresPowerOn && nextPower) {
          showFeedback(isAr ? 'تم تشغيل الكهرباء!' : 'Power restored!');
        }
        return;
      }

      // Safety Check: Trying to open cover, braze, replace, clean, or probe PCB/capacitor with power ON!
      if (
        powerOn &&
        (activeStep.requiresPowerOff || selectedTool === 'torch' || selectedTool === 'screwdriver' || selectedTool === 'pipe_cutter')
      ) {
        showWarning(
          isAr
            ? '⚠️ خطر صعق كهربائي! يجب فصل الكهرباء أولاً من القاطع! (-20 نقطة)'
            : '⚠️ Electric shock hazard! Disconnect power first! (-20 pts)'
        );
        return;
      }

      // Safety Check: Need cover open first?
      if (activeStep.requiresCoverOpen && !coverOpen && part === 'cover' && selectedTool === 'screwdriver') {
        setCoverOpen(true);
        audioEngine.playClick();
        showFeedback(isAr ? 'تم فتح الغطاء الخارجي' : 'Cover opened');
        return;
      }

      // Wrong tool check
      if (activeStep.requiredTool !== 'none' && selectedTool !== activeStep.requiredTool) {
        const reqTool = TOOLS.find((t) => t.id === activeStep.requiredTool);
        showWarning(
          isAr
            ? `أداة خاطئة! استخدم أداة (${reqTool?.nameAr || ''}) لهذه الخطوة (-20 نقطة)`
            : `Wrong tool! Use (${reqTool?.nameEn || ''}) for this step (-20 pts)`
        );
        return;
      }

      // Requires power ON check (for cooling pressure check)
      if (activeStep.requiresPowerOn && !powerOn) {
        showWarning(
          isAr ? 'شغّل الكهرباء من القاطع أولاً لاختبار التبريد!' : 'Turn power ON at the breaker first!',
          false
        );
        return;
      }

      // Requires cover open check
      if (activeStep.requiresCoverOpen && !coverOpen) {
        setCoverOpen(true);
        showFeedback(isAr ? 'تم فتح الغطاء وكشف المكونات الداخلية' : 'Cover opened to expose internals');
        if (activeStep.actionKind === 'open_cover') {
          advanceStep();
        }
        return;
      }

      // Special instant actions
      if (activeStep.actionKind === 'open_cover') {
        setCoverOpen(true);
        showFeedback(isAr ? 'تم فتح الغطاء بنجاح' : 'Cover opened');
        advanceStep();
        return;
      }
      if (activeStep.actionKind === 'close_cover') {
        setCoverOpen(false);
        showFeedback(isAr ? 'تم إغلاق الغطاء بإحكام' : 'Cover closed securely');
        advanceStep();
        return;
      }
      if (activeStep.actionKind === 'clean_filter') {
        setFiltersClean(true);
        setDisplayTempC(20);
        audioEngine.playHiss(0.4);
        showFeedback(isAr ? 'تم تنظيف الفلاتر! تدفق الهواء ممتاز' : 'Filters cleaned! Airflow restored');
        advanceStep();
        return;
      }
      if (activeStep.actionKind === 'power_off') {
        setPowerOn(false);
        showFeedback(isAr ? 'تم فصل الكهرباء بأمان' : 'Power disconnected safely');
        advanceStep();
        return;
      }
      if (activeStep.actionKind === 'power_on') {
        setPowerOn(true);
        showFeedback(isAr ? 'تم تشغيل الوحدة' : 'Unit powered ON');
        advanceStep();
        return;
      }
      if (activeStep.actionKind === 'test_cooling') {
        setLowPsi(mission.targetLowPsi);
        setHighPsi(mission.targetHighPsi);
        setDisplayTempC(17);
        setShowHoses(true);
        showFeedback(
          isAr
            ? `ضغط ممتاز: ${mission.targetLowPsi} PSI · التبريد يعمل بكفاءة!`
            : `Pressure OK: ${mission.targetLowPsi} PSI · Cooling normal!`
        );
        advanceStep();
        return;
      }
      if (activeStep.actionKind === 'handover') {
        showFeedback(isAr ? 'تم التسليم للعميل بنجاح!' : 'Handed over to customer!');
        advanceStep();
        return;
      }

      // Timed / Animated realistic tool actions (brazing, vacuum, charging)
      if (['braze', 'vacuum', 'charge'].includes(activeStep.actionKind)) {
        const speedBoost = 1 + ((progress.toolLevels[selectedTool] || 1) - 1) * 0.25;
        const durationMs = Math.max(1800, ((activeStep.durationSec || 3.5) * 1000) / speedBoost);
        setIsWorking(true);
        setWorkProgress(0);
        if (activeStep.actionKind === 'braze') {
          setShowFlame(true);
          audioEngine.playHiss(1.2);
        } else if (activeStep.actionKind === 'vacuum') {
          setShowHoses(true);
          audioEngine.playVacuumHum(1.2);
        } else if (activeStep.actionKind === 'charge') {
          setShowHoses(true);
          audioEngine.playHiss(1.1);
        }

        const startAt = Date.now();
        workTimerRef.current = window.setInterval(() => {
          const pct = Math.min(1, (Date.now() - startAt) / durationMs);
          setWorkProgress(Math.round(pct * 100));

          if (activeStep.actionKind === 'vacuum') {
            const val = 760000 * Math.pow(300 / 760000, pct);
            setMicrons(val);
          } else if (activeStep.actionKind === 'charge') {
            const startG = mission.faultType === 'charge' ? mission.targetChargeGrams * 0.45 : 0;
            const g = startG + (mission.targetChargeGrams - startG) * pct;
            setChargedGrams(g);
            setLowPsi(mission.targetLowPsi * (0.55 + 0.45 * pct));
            setHighPsi(mission.targetHighPsi * (0.7 + 0.3 * pct));
            setDisplayTempC(29 - 12 * pct);
          }

          if (pct >= 1) {
            if (workTimerRef.current) window.clearInterval(workTimerRef.current);
            if (activeStep.actionKind === 'braze') {
              setShowLeakSpark(false);
              setShowFlame(false);
              showFeedback(isAr ? 'تم لحام أنبوب النحاس بإحكام!' : 'Copper joint brazed cleanly!');
            } else if (activeStep.actionKind === 'vacuum') {
              setMicrons(320);
              showFeedback(isAr ? 'اكتمل التفريغ! أقل من 500 ميكرون' : 'Vacuum complete! < 500 μm');
            } else if (activeStep.actionKind === 'charge') {
              setChargedGrams(mission.targetChargeGrams);
              setLowPsi(mission.targetLowPsi);
              setHighPsi(mission.targetHighPsi);
              showFeedback(
                isAr
                  ? `تم شحن ${mission.targetChargeGrams}g من ${mission.refrigerant}!`
                  : `Charged ${mission.targetChargeGrams}g ${mission.refrigerant}!`
              );
            }
            advanceStep();
          }
        }, 60);
        return;
      }

      // Diagnose / cut pipe / replace / repair
      if (activeStep.actionKind === 'replace_part') {
        showFeedback(isAr ? 'تم استبدال القطعة التالفة بأخرى جديدة!' : 'Faulty part replaced!');
      } else if (activeStep.actionKind === 'cut_pipe') {
        showFeedback(isAr ? 'تم قص وتجهيز أنبوب النحاس!' : 'Copper pipe cut cleanly!');
      } else if (activeStep.actionKind === 'diagnose') {
        showFeedback(isAr ? 'تم التشخيص وتحديد العطل بدقة!' : 'Fault diagnosed!');
      } else {
        showFeedback(isAr ? 'تم تنفيذ الخطوة بنجاح!' : 'Step completed!');
      }
      advanceStep();
    },
    [
      activeStep,
      isWorking,
      finished,
      paused,
      selectedTool,
      powerOn,
      coverOpen,
      mission,
      progress.toolLevels,
      isAr,
      showWarning,
      showFeedback,
      advanceStep,
    ]
  );

  const handleHintClick = () => {
    audioEngine.playClick();
    if (showHint) return;
    if (progress.freeHints > 0) {
      onUseFreeHint();
      setShowHint(true);
    } else {
      onRequestRewardedAd('hint', () => {
        setShowHint(true);
      });
    }
  };

  const formatTime = (s: number) => {
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };

  const selectedToolObj = TOOLS.find((t) => t.id === selectedTool) || TOOLS[0];

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#051129] select-none flex flex-col">
      {/* FULL-SCREEN 3D INTERACTIVE VIEWPORT */}
      <div className={`absolute inset-0 ${warningMsg ? 'animate-shake' : ''}`}>
        <HvacScene3D
          viewMode={viewMode}
          powerOn={powerOn}
          coverOpen={coverOpen}
          filtersClean={filtersClean}
          isCooling={powerOn && lowPsi >= mission.targetLowPsi * 0.8}
          showFlame={showFlame}
          showHoses={showHoses}
          showLeakSpark={showLeakSpark}
          displayTempC={displayTempC}
          refrigerant={mission.refrigerant}
          selectedTool={selectedTool}
          activeStep={activeStep}
          cameraPresetKey={cameraPresetKey}
          onPartClick={executeStepAction}
        />
      </div>

      {/* TOP COMPACT HUD */}
      <header className="relative z-20 px-3 pt-safe py-2 flex items-center justify-between gap-2 bg-gradient-to-b from-[#030917]/95 via-[#030917]/70 to-transparent pointer-events-auto">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onExit}
            className="w-10 h-10 rounded-xl bg-[#071633]/95 border border-white/15 hover:border-sky-400/50 text-white flex items-center justify-center shrink-0"
            aria-label={isAr ? 'خروج' : 'Exit'}
          >
            {isAr ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
          </button>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white truncate max-w-[140px] sm:max-w-[260px]">
              {isAr ? mission.titleAr : mission.titleEn}
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-sky-300 tabular-nums">
              <span>{stepIdx + 1}/{mission.steps.length}</span>
              <span>·</span>
              <span>{mission.refrigerant}</span>
              <span>·</span>
              <span className={mistakes > 0 ? 'text-orange-400' : 'text-emerald-400'}>
                {isAr ? `أخطاء ${mistakes}` : `Err ${mistakes}`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Timer */}
          <div className="flex items-center gap-1 bg-[#071633]/95 border border-white/15 rounded-xl px-2 py-1.5">
            <GameIcon src={ASSETS.iconTimer} alt="" className="w-5 h-5" rounded="rounded-md" />
            <span className="font-mono text-xs font-bold text-white tabular-nums">{formatTime(elapsedSec)}</span>
          </div>

          {/* Hint */}
          <button
            onClick={handleHintClick}
            className="relative w-10 h-10 rounded-xl bg-[#071633]/95 border border-amber-400/40 hover:border-amber-300 flex items-center justify-center shrink-0"
            aria-label={isAr ? 'تلميح' : 'Hint'}
          >
            <GameIcon src={ASSETS.iconHint} alt="Hint" className="w-8 h-8" rounded="rounded-lg" />
            {progress.freeHints > 0 && (
              <span className="absolute -top-1 -start-1 w-4 h-4 rounded-full bg-amber-400 text-slate-950 font-mono text-[10px] font-black flex items-center justify-center">
                {progress.freeHints}
              </span>
            )}
          </button>

          {/* Calculator */}
          <button
            onClick={onOpenCalculator}
            className="w-10 h-10 rounded-xl bg-[#071633]/95 border border-sky-400/30 hover:border-sky-300 flex items-center justify-center shrink-0"
            aria-label={isAr ? 'حاسبة التبريد' : 'Calculator'}
          >
            <GameIcon src={ASSETS.iconCalculator} alt="Calculator" className="w-8 h-8" rounded="rounded-lg" />
          </button>

          {/* Sound Toggle */}
          <button
            onClick={onToggleSound}
            className="w-10 h-10 rounded-xl bg-[#071633]/95 border border-white/15 flex items-center justify-center shrink-0 hidden sm:flex"
            aria-label={isAr ? 'الصوت' : 'Sound'}
          >
            <GameIcon
              src={progress.settings.sound ? ASSETS.iconSoundOn : ASSETS.iconSoundOff}
              alt="Sound"
              className="w-8 h-8"
              rounded="rounded-lg"
            />
          </button>
        </div>
      </header>

      {/* Quick 3D Scene Controls Strip (Power Breaker, Cover, Indoor/Outdoor) */}
      <div className="relative z-20 px-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            onClick={() => {
              const next = !powerOn;
              setPowerOn(next);
              audioEngine.playClick();
              if (activeStep?.actionKind === 'power_off' && !next) advanceStep();
            }}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border flex items-center gap-1.5 transition-all ${
              powerOn
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-red-500/25 border-red-400 text-red-200'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{powerOn ? (isAr ? 'الكهرباء: تعمل' : 'Power: ON') : (isAr ? 'الكهرباء: مفصولة' : 'Power: OFF')}</span>
          </button>

          {mission.modeId === 'home_ac' && (
            <>
              <button
                onClick={() => {
                  if (powerOn && !coverOpen) {
                    showWarning(isAr ? 'افصل الكهرباء قبل فتح الغطاء!' : 'Cut power before opening cover!');
                    return;
                  }
                  const next = !coverOpen;
                  setCoverOpen(next);
                  audioEngine.playClick();
                  if (activeStep?.actionKind === 'open_cover' && next) advanceStep();
                  if (activeStep?.actionKind === 'close_cover' && !next) advanceStep();
                }}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#071633]/95 border border-white/15 text-slate-100 flex items-center gap-1"
              >
                {coverOpen ? <DoorClosed className="w-3.5 h-3.5 text-sky-300" /> : <DoorOpen className="w-3.5 h-3.5 text-sky-300" />}
                <span>{coverOpen ? (isAr ? 'إغلاق الغطاء' : 'Close') : (isAr ? 'فتح الغطاء' : 'Open')}</span>
              </button>

              <button
                onClick={() => {
                  const next = viewMode === 'outdoor' ? 'indoor' : 'outdoor';
                  setViewMode(next);
                  setCameraPresetKey(next === 'indoor' ? 'indoor_front' : coverOpen ? 'outdoor_open' : 'outdoor_front');
                  audioEngine.playClick();
                }}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#071633]/95 border border-sky-400/30 text-sky-200 flex items-center gap-1"
              >
                <RefreshCcw className="w-3.5 h-3.5" />
                <span>{viewMode === 'outdoor' ? (isAr ? 'الداخلية' : 'Indoor') : (isAr ? 'الخارجية' : 'Outdoor')}</span>
              </button>
            </>
          )}
        </div>

        {/* Live Tool Readout (Right/Left floating corner) */}
        <div className="pointer-events-auto">
          <ToolReadoutOverlay
            selectedTool={selectedTool}
            powerOn={powerOn}
            lowPsi={lowPsi}
            highPsi={highPsi}
            microns={microns}
            chargedGrams={chargedGrams}
            targetGrams={mission.targetChargeGrams}
            leakIntensity={leakIntensity}
            refrigerant={mission.refrigerant}
            language={progress.settings.language}
          />
        </div>
      </div>

      {/* Warning Toast */}
      {warningMsg && (
        <div className="relative z-30 mx-auto mt-3 px-4 py-2.5 rounded-2xl bg-red-950/95 border border-red-400/80 shadow-2xl flex items-center gap-2.5 max-w-md animate-fade-in">
          <img src={ASSETS.iconWarning} alt="" className="w-8 h-8 object-contain shrink-0" referrerPolicy="no-referrer" />
          <span className="text-xs sm:text-sm font-extrabold text-red-100 leading-snug">{warningMsg}</span>
        </div>
      )}

      {/* Success / Feedback Toast */}
      {feedbackMsg && !warningMsg && (
        <div className="relative z-30 mx-auto mt-3 px-4 py-2 rounded-2xl bg-emerald-950/95 border border-emerald-400/70 shadow-xl flex items-center gap-2 max-w-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-extrabold text-emerald-100">{feedbackMsg}</span>
        </div>
      )}

      {/* Bottom Dock: Step Card + Collapsible Toolbar */}
      <div className="mt-auto relative z-20 px-3 pb-safe max-w-4xl w-full mx-auto flex flex-col gap-2">
        {/* Step Instruction & Action Strip */}
        {activeStep && (
          <div className="bg-[#061533]/95 border border-sky-400/30 rounded-2xl p-3 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-sky-300 mb-0.5">
                  {isAr ? activeStep.titleAr : activeStep.titleEn}
                </div>
                <p className="text-xs text-slate-100 leading-relaxed">
                  {isAr ? activeStep.instructionAr : activeStep.instructionEn}
                </p>
                {showHint && (
                  <p className="text-[11px] text-amber-300 font-semibold mt-1 pt-1 border-t border-white/10">
                    {isAr ? `تلميح: ${activeStep.hintAr}` : `Hint: ${activeStep.hintEn}`}
                  </p>
                )}
              </div>
              <button
                disabled={isWorking}
                onClick={() => executeStepAction(activeStep.targetPart)}
                className={`shrink-0 px-3.5 py-2.5 rounded-xl font-extrabold text-xs transition-all flex items-center gap-1.5 ${
                  isWorking
                    ? 'bg-amber-500/30 text-amber-200 border border-amber-400/40'
                    : 'bg-sky-500 hover:bg-sky-400 active:scale-[0.97] text-slate-950 shadow-lg'
                }`}
              >
                {isWorking
                  ? `${workProgress}%`
                  : isAr ? 'تنفيذ الخطوة' : 'Execute'}
              </button>
            </div>
            {isWorking && (
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
                <div className="h-full bg-gradient-to-l from-amber-400 to-sky-400 transition-all duration-75" style={{ width: `${workProgress}%` }} />
              </div>
            )}
          </div>
        )}

        {/* Collapsible Toolbar Toggle + Tools Bar */}
        <div className="bg-[#051026]/95 border border-white/15 rounded-2xl overflow-hidden shadow-2xl">
          <button
            onClick={() => setToolbarCollapsed((c) => !c)}
            className="w-full py-1 px-3 flex items-center justify-between text-[11px] font-bold text-slate-300 hover:text-white border-b border-white/10"
          >
            <span>
              {isAr ? `الأداة المختارة: ${selectedToolObj.nameAr}` : `Tool: ${selectedToolObj.nameEn}`}
            </span>
            <span className="flex items-center gap-1 text-sky-300">
              {toolbarCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  {isAr ? 'إظهار الأدوات' : 'Show Tools'}
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  {isAr ? 'إخفاء' : 'Hide'}
                </>
              )}
            </span>
          </button>

          {!toolbarCollapsed && (
            <div className="flex items-center gap-1.5 p-2 overflow-x-auto no-scrollbar">
              {TOOLS.map((tool) => {
                const Icon = TOOL_ICONS[tool.id];
                const isSelected = selectedTool === tool.id;
                const isRecommended = activeStep?.requiredTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    onClick={() => {
                      setSelectedTool(tool.id);
                      audioEngine.playClick();
                    }}
                    className={`shrink-0 min-w-[66px] py-2 px-2 rounded-xl flex flex-col items-center gap-1 border transition-all ${
                      isSelected
                        ? 'bg-sky-500 text-slate-950 border-sky-200 shadow-lg shadow-sky-500/20'
                        : isRecommended && showHint
                          ? 'bg-amber-500/20 text-amber-200 border-amber-400'
                          : 'bg-[#091d42] text-slate-200 border-white/10 hover:border-sky-400/40'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px] font-bold whitespace-nowrap">
                      {isAr ? tool.nameAr : tool.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* MISSION COMPLETION MODAL */}
      {finished && (
        <div className="fixed inset-0 z-50 bg-[#020814]/90 flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-[#08193a] border border-emerald-400/45 rounded-3xl p-6 text-center shadow-2xl">
            <GameIcon src={ASSETS.iconSuccess} alt="Success" className="w-16 h-16 mx-auto mb-3 border border-emerald-400/40" />
            <h2 className="text-2xl font-black text-white mb-1">
              {isAr ? 'تم إنجاز المهمة بنجاح!' : 'Mission Completed!'}
            </h2>
            <p className="text-xs text-sky-200/80 mb-4">{isAr ? mission.titleAr : mission.titleEn}</p>

            {/* 5-Star Rating */}
            <div className="flex items-center justify-center gap-1.5 mb-5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-8 h-8 ${s <= finished.stars ? 'text-amber-400 fill-amber-400 drop-shadow' : 'text-slate-700'}`}
                />
              ))}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="bg-[#040c1f] rounded-2xl p-2.5 border border-white/10">
                <div className="text-[10px] text-slate-400">{isAr ? 'الوقت' : 'Time'}</div>
                <div className="font-mono text-sm font-extrabold text-white tabular-nums">{formatTime(elapsedSec)}</div>
              </div>
              <div className="bg-[#040c1f] rounded-2xl p-2.5 border border-amber-400/30">
                <div className="text-[10px] text-amber-300">{isAr ? 'العملات' : 'Coins'}</div>
                <div className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">
                  +{finished.doubled ? finished.coins * 2 : finished.coins}
                </div>
              </div>
              <div className="bg-[#040c1f] rounded-2xl p-2.5 border border-sky-400/30">
                <div className="text-[10px] text-sky-300">XP</div>
                <div className="font-mono text-sm font-extrabold text-sky-300 tabular-nums">+{finished.xp}</div>
              </div>
            </div>

            {/* Optional Rewarded Ad: Double Coins */}
            {!finished.doubled && (
              <button
                onClick={() =>
                  onRequestRewardedAd('double_reward', () => {
                    setFinished((prev) => (prev ? { ...prev, doubled: true } : prev));
                    onMissionFinish({
                      missionId: mission.id,
                      stars: finished.stars,
                      timeSec: elapsedSec,
                      mistakes,
                      coinsEarned: finished.coins,
                      xpEarned: 0,
                      doubleBonus: true,
                    });
                  })
                }
                className="w-full mb-3 py-3 rounded-xl bg-amber-500/20 border border-amber-400/60 hover:bg-amber-500/30 text-amber-200 font-extrabold text-xs flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-amber-300" />
                {isAr ? `شاهد إعلان ومضاعفة العملات (+${finished.coins})` : `Watch Ad to Double Coins (+${finished.coins})`}
              </button>
            )}

            <button
              onClick={onExit}
              className="w-full py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm"
            >
              {isAr ? 'العودة لقائمة المهام' : 'Back to Missions'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
