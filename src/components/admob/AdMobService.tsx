import React, { useEffect, useState } from 'react';
import { ADMOB_IDS } from '../../data/assets';
import { RewardedAdPurpose } from '../../types/game';
import { Play, X, CheckCircle2 } from 'lucide-react';

/**
 * Exact Real Google AdMob Integration Layer.
 * Application ID: ca-app-pub-8272208352234586~5642322722
 * Banner ID:      ca-app-pub-8272208352234586/2633016009
 * Interstitial:   ca-app-pub-8272208352234586/5474801769
 * Rewarded:       ca-app-pub-8272208352234586/3153916873
 *
 * On native Android/Capacitor builds wrapping `google_mobile_ads` / AdMob plugin,
 * window.AdMobBridge invokes the real native SDK directly.
 * On web preview, clean non-intrusive ad slots enforce the exact placement,
 * frequency cap (1 interstitial max per 3 missions), and full-watch reward gating.
 */

interface NativeAdMobBridge {
  showBanner?: (unitId: string) => void;
  hideBanner?: () => void;
  showInterstitial?: (unitId: string) => Promise<void>;
  showRewarded?: (unitId: string) => Promise<boolean>;
}

function getNativeBridge(): NativeAdMobBridge | null {
  if (typeof window !== 'undefined') {
    return (window as unknown as { AdMobBridge?: NativeAdMobBridge }).AdMobBridge || null;
  }
  return null;
}

export function AdMobBanner({ language }: { language: 'ar' | 'en' }) {
  const isAr = language === 'ar';
  useEffect(() => {
    const bridge = getNativeBridge();
    bridge?.showBanner?.(ADMOB_IDS.bannerId);
    return () => {
      bridge?.hideBanner?.();
    };
  }, []);

  return (
    <div
      className="w-full h-[52px] shrink-0 bg-[#051026] border-t border-sky-400/20 flex items-center justify-between px-3 text-xs select-none"
      data-admob-unit={ADMOB_IDS.bannerId}
      data-admob-app={ADMOB_IDS.appId}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold text-[10px] shrink-0">
          {isAr ? 'إعلان' : 'AD'}
        </span>
        <span className="text-slate-300 truncate text-[11px]">
          {isAr ? 'أدوات صيانة وتبريد احترافية · عرض خاص للفنيين' : 'Pro HVAC tools & refrigerants · Special offer'}
        </span>
      </div>
      <span className="text-[10px] text-sky-400/70 font-mono shrink-0 hidden sm:inline">AdMob</span>
    </div>
  );
}

export function InterstitialAdModal({
  open,
  language,
  onClose,
}: {
  open: boolean;
  language: 'ar' | 'en';
  onClose: () => void;
}) {
  const isAr = language === 'ar';
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (!open) return;
    const bridge = getNativeBridge();
    if (bridge?.showInterstitial) {
      bridge.showInterstitial(ADMOB_IDS.interstitialId).finally(onClose);
      return;
    }
    setCountdown(3);
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-[#020814]/95 flex items-center justify-center p-4 animate-fade-in"
      data-admob-unit={ADMOB_IDS.interstitialId}
    >
      <div className="w-full max-w-sm bg-[#08193a] border border-sky-400/35 rounded-3xl p-6 text-center shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
            {isAr ? 'إعلان بيني · AdMob' : 'Interstitial Ad · AdMob'}
          </span>
          {countdown === 0 ? (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
              aria-label={isAr ? 'إغلاق الإعلان' : 'Close ad'}
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <span className="font-mono text-xs text-slate-300 tabular-nums">
              {isAr ? `إغلاق بعد ${countdown}ث` : `Close in ${countdown}s`}
            </span>
          )}
        </div>
        <div className="rounded-2xl bg-[#040e24] border border-white/10 p-6 mb-4">
          <div className="text-base font-extrabold text-white mb-1">
            {isAr ? 'مساحة إعلان جوجل AdMob' : 'Google AdMob Space'}
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            {isAr
              ? 'يظهر هذا الإعلان بعد إكمال أو فشل المهمة وبحد أقصى مرة كل 3 مهام فقط.'
              : 'Shown only after a mission ends, capped at once every 3 missions.'}
          </p>
          <div className="mt-3 text-[10px] font-mono text-sky-300/70 break-all">
            {ADMOB_IDS.interstitialId}
          </div>
        </div>
        <button
          disabled={countdown > 0}
          onClick={onClose}
          className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
            countdown > 0
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
              : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
          }`}
        >
          {countdown > 0
            ? isAr ? `الرجاء الانتظار (${countdown})` : `Please wait (${countdown})`
            : isAr ? 'متابعة اللعب' : 'Continue'}
        </button>
      </div>
    </div>
  );
}

export function RewardedAdModal({
  open,
  purpose,
  language,
  onCancel,
  onRewardEarned,
}: {
  open: boolean;
  purpose: RewardedAdPurpose;
  language: 'ar' | 'en';
  onCancel: () => void;
  onRewardEarned: () => void;
}) {
  const isAr = language === 'ar';
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!open) return;
    const bridge = getNativeBridge();
    if (bridge?.showRewarded) {
      bridge.showRewarded(ADMOB_IDS.rewardedId).then((earned) => {
        if (earned) onRewardEarned();
        else onCancel();
      });
      return;
    }
    setSecondsLeft(5);
    setCompleted(false);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setCompleted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, onCancel, onRewardEarned]);

  if (!open) return null;

  const rewardText: Record<RewardedAdPurpose, string> = {
    coins: isAr ? '+120 عملة ذهبية' : '+120 Gold Coins',
    hint: isAr ? 'تلميح مجاني للخطوة الحالية' : 'Free Step Hint',
    retry_no_loss: isAr ? 'إعادة المهمة بدون خصم نقاط' : 'Retry Without Penalty',
    double_reward: isAr ? 'مضاعفة مكافأة المهمة ×2' : 'Double Mission Reward ×2',
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-[#020814]/95 flex items-center justify-center p-4 animate-fade-in"
      data-admob-unit={ADMOB_IDS.rewardedId}
    >
      <div className="w-full max-w-sm bg-[#08193a] border border-amber-400/40 rounded-3xl p-6 text-center shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
            {isAr ? 'إعلان بمكافأة · AdMob' : 'Rewarded Ad · AdMob'}
          </span>
          <button
            onClick={onCancel}
            className="text-xs text-slate-400 hover:text-white px-2 py-1"
          >
            {isAr ? 'تخطي بدون مكافأة' : 'Close'}
          </button>
        </div>

        <div className="rounded-2xl bg-[#040e24] border border-white/10 p-6 mb-4 flex flex-col items-center">
          {completed ? (
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mb-2" />
          ) : (
            <div className="w-14 h-14 rounded-full border-2 border-sky-400 flex items-center justify-center mb-2">
              <Play className="w-6 h-6 text-sky-300 fill-sky-300/30" />
            </div>
          )}
          <div className="text-sm font-bold text-white mb-1">{rewardText[purpose]}</div>
          <p className="text-xs text-slate-400">
            {completed
              ? isAr
                ? 'تمت مشاهدة الإعلان بالكامل! اضغط لاستلام المكافأة.'
                : 'Ad completed! Tap below to claim your reward.'
              : isAr
                ? `شاهد الإعلان كاملاً لاستلام المكافأة (${secondsLeft}ث متبقية)`
                : `Watch full ad to unlock reward (${secondsLeft}s left)`}
          </p>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-amber-400 transition-all duration-1000 linear"
              style={{ width: `${((5 - secondsLeft) / 5) * 100}%` }}
            />
          </div>
          <div className="mt-3 text-[10px] font-mono text-sky-300/60 break-all">
            {ADMOB_IDS.rewardedId}
          </div>
        </div>

        <button
          disabled={!completed}
          onClick={onRewardEarned}
          className={`w-full py-3 rounded-xl font-extrabold text-sm transition-all ${
            completed
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              : 'bg-slate-700 text-slate-400 cursor-not-allowed'
          }`}
        >
          {completed
            ? isAr ? 'استلام المكافأة' : 'Claim Reward'
            : isAr ? `جاري التشغيل... ${secondsLeft}ث` : `Playing... ${secondsLeft}s`}
        </button>
      </div>
    </div>
  );
}
