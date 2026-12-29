import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, Trash2, WifiOff, X } from 'lucide-react';
import { PlayerProgress } from '../../types/game';
import { ASSETS } from '../../data/assets';
import { GameIcon } from '../ui/GameIcon';

interface SettingsScreenProps {
  progress: PlayerProgress;
  onBack: () => void;
  onUpdateSettings: (patch: Partial<PlayerProgress['settings']>) => void;
  onResetProgress: () => void;
  onSimulateOffline: () => void;
}

export function SettingsScreen({
  progress,
  onBack,
  onUpdateSettings,
  onResetProgress,
  onSimulateOffline,
}: SettingsScreenProps) {
  const isAr = progress.settings.language === 'ar';
  const [modal, setModal] = useState<'privacy' | 'support' | 'reset' | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const handleShare = () => {
    const text = isAr
      ? 'جرب لعبة محاكي فني التبريد والتكييف ثلاثية الأبعاد!'
      : 'Check out HVAC Technician Simulator 3D!';
    if (navigator.share) {
      navigator.share({ title: text, text }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
      setShareNote(isAr ? 'تم نسخ نص المشاركة' : 'Share text copied');
      window.setTimeout(() => setShareNote(null), 2000);
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#040c1f] overflow-hidden">
      <header className="shrink-0 px-4 pt-safe py-3 border-b border-white/10 bg-[#05122b] flex items-center gap-2.5">
        <button onClick={onBack} className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white">
          {isAr ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
        </button>
        <div>
          <h1 className="text-lg font-extrabold text-white">{isAr ? 'الإعدادات' : 'Settings'}</h1>
          <p className="text-xs text-sky-300/80">{isAr ? 'الصوت، الاهتزاز، اللغة والخصوصية' : 'Sound, vibration, language & privacy'}</p>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4 max-w-2xl w-full mx-auto space-y-3 pb-8">
        {shareNote && (
          <div className="px-4 py-2 rounded-xl bg-sky-950 border border-sky-400/40 text-sky-200 text-xs font-bold text-center">
            {shareNote}
          </div>
        )}

        {/* Sound */}
        <button
          onClick={() => onUpdateSettings({ sound: !progress.settings.sound })}
          className="w-full bg-[#071633] border border-white/10 hover:border-sky-400/35 rounded-2xl p-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <GameIcon
              src={progress.settings.sound ? ASSETS.iconSoundOn : ASSETS.iconSoundOff}
              alt=""
              className="w-11 h-11"
            />
            <div className="text-start">
              <div className="text-sm font-extrabold text-white">{isAr ? 'المؤثرات الصوتية' : 'Sound Effects'}</div>
              <div className="text-xs text-slate-400">{progress.settings.sound ? (isAr ? 'مفعّلة' : 'ON') : (isAr ? 'مكتومة' : 'OFF')}</div>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-xl text-xs font-extrabold ${progress.settings.sound ? 'bg-sky-500 text-slate-950' : 'bg-slate-700 text-slate-300'}`}>
            {progress.settings.sound ? (isAr ? 'تشغيل' : 'ON') : (isAr ? 'إيقاف' : 'OFF')}
          </span>
        </button>

        {/* Vibration */}
        <button
          onClick={() => onUpdateSettings({ vibration: !progress.settings.vibration })}
          className="w-full bg-[#071633] border border-white/10 hover:border-sky-400/35 rounded-2xl p-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <GameIcon src={ASSETS.iconVibration} alt="" className="w-11 h-11" />
            <div className="text-start">
              <div className="text-sm font-extrabold text-white">{isAr ? 'الاهتزاز' : 'Vibration'}</div>
              <div className="text-xs text-slate-400">{progress.settings.vibration ? (isAr ? 'مفعّل' : 'ON') : (isAr ? 'موقوف' : 'OFF')}</div>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-xl text-xs font-extrabold ${progress.settings.vibration ? 'bg-sky-500 text-slate-950' : 'bg-slate-700 text-slate-300'}`}>
            {progress.settings.vibration ? (isAr ? 'تشغيل' : 'ON') : (isAr ? 'إيقاف' : 'OFF')}
          </span>
        </button>

        {/* Language */}
        <button
          onClick={() => onUpdateSettings({ language: isAr ? 'en' : 'ar' })}
          className="w-full bg-[#071633] border border-white/10 hover:border-sky-400/35 rounded-2xl p-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <GameIcon src={ASSETS.iconLanguage} alt="" className="w-11 h-11" />
            <div className="text-start">
              <div className="text-sm font-extrabold text-white">{isAr ? 'اللغة' : 'Language'}</div>
              <div className="text-xs text-slate-400">{isAr ? 'العربية (RTL)' : 'English (LTR)'}</div>
            </div>
          </div>
          <span className="px-3 py-1 rounded-xl text-xs font-extrabold bg-sky-500/20 border border-sky-400/40 text-sky-300">
            {isAr ? 'English' : 'العربية'}
          </span>
        </button>

        {/* Share */}
        <button
          onClick={handleShare}
          className="w-full bg-[#071633] border border-white/10 hover:border-sky-400/35 rounded-2xl p-3.5 flex items-center gap-3"
        >
          <GameIcon src={ASSETS.iconShare} alt="" className="w-11 h-11" />
          <div className="text-start">
            <div className="text-sm font-extrabold text-white">{isAr ? 'مشاركة اللعبة' : 'Share Game'}</div>
            <div className="text-xs text-slate-400">{isAr ? 'ادعُ زملاءك الفنيين للتحدي' : 'Invite fellow technicians'}</div>
          </div>
        </button>

        {/* Support */}
        <button
          onClick={() => setModal('support')}
          className="w-full bg-[#071633] border border-white/10 hover:border-sky-400/35 rounded-2xl p-3.5 flex items-center gap-3"
        >
          <GameIcon src={ASSETS.iconSupport} alt="" className="w-11 h-11" />
          <div className="text-start">
            <div className="text-sm font-extrabold text-white">{isAr ? 'الدعم الفني والتواصل' : 'Support'}</div>
            <div className="text-xs text-slate-400">{isAr ? 'مساعدة أو إرسال اقتراحات' : 'Help & feedback'}</div>
          </div>
        </button>

        {/* Privacy */}
        <button
          onClick={() => setModal('privacy')}
          className="w-full bg-[#071633] border border-white/10 hover:border-sky-400/35 rounded-2xl p-3.5 flex items-center gap-3"
        >
          <GameIcon src={ASSETS.iconPrivacy} alt="" className="w-11 h-11" />
          <div className="text-start">
            <div className="text-sm font-extrabold text-white">{isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}</div>
            <div className="text-xs text-slate-400">{isAr ? 'حفظ محلي + إعلانات جوجل AdMob' : 'Local save + Google AdMob'}</div>
          </div>
        </button>

        {/* Test offline overlay */}
        <button
          onClick={onSimulateOffline}
          className="w-full bg-[#071633] border border-orange-400/25 hover:border-orange-400/55 rounded-2xl p-3.5 flex items-center gap-3 text-orange-200"
        >
          <div className="w-11 h-11 rounded-xl bg-orange-500/15 flex items-center justify-center shrink-0">
            <WifiOff className="w-5 h-5 text-orange-400" />
          </div>
          <div className="text-start">
            <div className="text-sm font-extrabold">{isAr ? 'اختبار شاشة انقطاع الإنترنت' : 'Preview Offline Gate'}</div>
            <div className="text-xs text-orange-200/75">{isAr ? 'يعرض شاشة إيقاف اللعبة بدون نت' : 'Preview mandatory internet screen'}</div>
          </div>
        </button>

        {/* Reset */}
        <button
          onClick={() => setModal('reset')}
          className="w-full bg-red-950/35 border border-red-400/30 hover:border-red-400/60 rounded-2xl p-3.5 flex items-center gap-3 text-red-200"
        >
          <div className="w-11 h-11 rounded-xl bg-red-500/20 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5 text-red-400" />
          </div>
          <div className="text-start">
            <div className="text-sm font-extrabold">{isAr ? 'إعادة ضبط التقدم' : 'Reset Progress'}</div>
            <div className="text-xs text-red-200/70">{isAr ? 'مسح النجوم والمستوى والعملات المحفوظة' : 'Clear saved stars, level & coins'}</div>
          </div>
        </button>
      </main>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-[#08193a] border border-sky-400/35 rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-extrabold text-white">
                {modal === 'privacy'
                  ? isAr ? 'سياسة الخصوصية' : 'Privacy Policy'
                  : modal === 'support'
                    ? isAr ? 'الدعم الفني' : 'Support'
                    : isAr ? 'تأكيد إعادة الضبط' : 'Confirm Reset'}
              </h2>
              <button onClick={() => setModal(null)} className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>
            {modal === 'privacy' && (
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                {isAr
                  ? 'يتم حفظ تقدم اللاعب محلياً على جهازك فقط. تعتمد اللعبة على اتصال إنترنت نشط لعرض إعلانات Google AdMob الرسمية. لا يتم جمع بيانات شخصية حساسة.'
                  : 'Player progress is stored locally on your device. An active internet connection is required to serve Google AdMob ads. No sensitive personal data is collected.'}
              </p>
            )}
            {modal === 'support' && (
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                {isAr
                  ? 'للمساعدة أو الإبلاغ عن أي مشكلة في محاكاة الأعطال، يمكنك التواصل مع فريق التطوير عبر البريد الإلكتروني الخاص بالمتجر.'
                  : 'For help or bug reports regarding HVAC simulations, please contact the developer email on the store listing.'}
              </p>
            )}
            {modal === 'reset' && (
              <p className="text-xs text-red-200 leading-relaxed mb-4">
                {isAr
                  ? 'هل أنت متأكد من مسح جميع المهام المكتملة والعملات والأدوات المطورة؟ لا يمكن التراجع.'
                  : 'Are you sure you want to reset all saved progress? This cannot be undone.'}
              </p>
            )}
            <div className="flex gap-2">
              {modal === 'reset' ? (
                <>
                  <button
                    onClick={() => {
                      onResetProgress();
                      setModal(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-extrabold text-xs"
                  >
                    {isAr ? 'نعم، امسح التقدم' : 'Yes, Reset'}
                  </button>
                  <button onClick={() => setModal(null)} className="flex-1 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs">
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </>
              ) : (
                <button onClick={() => setModal(null)} className="w-full py-2.5 rounded-xl bg-sky-500 text-slate-950 font-extrabold text-xs">
                  {isAr ? 'حسناً' : 'OK'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
