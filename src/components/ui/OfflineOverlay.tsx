import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { ASSETS } from '../../data/assets';

interface OfflineOverlayProps {
  language: 'ar' | 'en';
  checking: boolean;
  onRetry: () => void;
}

export function OfflineOverlay({ language, checking, onRetry }: OfflineOverlayProps) {
  const isAr = language === 'ar';
  return (
    <div className="fixed inset-0 z-[100] bg-[#030917]/95 flex items-center justify-center p-6 animate-fade-in">
      <div className="w-full max-w-sm bg-[#08193a] border border-orange-400/35 rounded-3xl p-7 text-center shadow-2xl">
        <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-orange-500/15 border border-orange-400/30 flex items-center justify-center relative">
          <WifiOff className="w-10 h-10 text-orange-400" />
          <img
            src={ASSETS.iconWarning}
            alt=""
            className="w-7 h-7 object-contain absolute -top-2 -left-2"
            referrerPolicy="no-referrer"
          />
        </div>
        <h2 className="text-xl font-black text-white mb-2 leading-snug">
          {isAr ? 'لا يوجد اتصال بالإنترنت، اتصل بالإنترنت للعب' : 'No Internet Connection. Connect to Play'}
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed mb-6">
          {isAr
            ? 'تتطلب اللعبة اتصالاً نشطاً بالإنترنت للعمل. تم حفظ تقدمك في المهمة بأمان ولن يضيع.'
            : 'An active internet connection is required to play. Your mission progress is safely paused.'}
        </p>
        <button
          onClick={onRetry}
          disabled={checking}
          className="w-full py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition-all"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
          {checking
            ? isAr ? 'جاري التحقق من الاتصال...' : 'Checking connection...'
            : isAr ? 'إعادة المحاولة' : 'Retry Connection'}
        </button>
      </div>
    </div>
  );
}
