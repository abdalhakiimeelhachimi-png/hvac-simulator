import React, { useEffect } from 'react';
import { ASSETS } from '../../data/assets';

interface SplashScreenProps {
  language: 'ar' | 'en';
  onFinish: () => void;
}

export function SplashScreen({ language, onFinish }: SplashScreenProps) {
  const isAr = language === 'ar';

  useEffect(() => {
    const t = window.setTimeout(onFinish, 2000);
    return () => window.clearTimeout(t);
  }, [onFinish]);

  return (
    <div className="relative h-full w-full overflow-hidden flex flex-col items-center justify-center bg-[#040c1f]">
      <img
        src={ASSETS.bgHero}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#040c1f]/75 via-[#040c1f]/45 to-[#040c1f]/95" />

      <div className="relative z-10 flex flex-col items-center text-center px-6 animate-fade-in">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-[28px] overflow-hidden shadow-2xl shadow-sky-500/30 border-2 border-sky-400/50 mb-6 animate-float">
          <img
            src={ASSETS.appIcon}
            alt="محاكي فني التبريد والتكييف"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight drop-shadow-lg mb-2">
          {isAr ? 'محاكي فني التبريد والتكييف' : 'HVAC Technician Simulator'}
        </h1>
        <p className="text-sm text-sky-200/90 max-w-xs mb-8">
          {isAr
            ? 'تجربة صيانة ثلاثية الأبعاد واقعية بأدوات وقياسات حقيقية'
            : 'Realistic 3D AC, Fridge, Cold Room & Car AC Simulation'}
        </p>

        <div className="w-56 h-2 rounded-full bg-white/15 overflow-hidden border border-white/10">
          <div className="h-full bg-gradient-to-l from-sky-300 via-sky-500 to-cyan-300 rounded-full animate-splash-bar" />
        </div>
        <span className="mt-3 text-xs text-sky-200/80 font-semibold">
          {isAr ? 'جاري التحقق من الاتصال وتحميل الورشة...' : 'Checking connection & loading workshop...'}
        </span>
      </div>
    </div>
  );
}
