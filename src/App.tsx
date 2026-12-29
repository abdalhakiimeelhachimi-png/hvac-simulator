/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  GameModeId,
  Mission,
  PlayerProgress,
  RewardedAdPurpose,
  ScreenId,
  ShopItem,
} from './types/game';
import { applyXp, getTodayKey, loadProgress, resetProgress, saveProgress } from './utils/storage';
import { audioEngine } from './utils/audio';
import { SplashScreen } from './components/screens/SplashScreen';
import { MainMenuScreen } from './components/screens/MainMenuScreen';
import { ServicesScreen } from './components/screens/ServicesScreen';
import { MissionsScreen } from './components/screens/MissionsScreen';
import { MissionPlayScreen } from './components/screens/MissionPlayScreen';
import { WorkshopScreen } from './components/screens/WorkshopScreen';
import { ShopScreen } from './components/screens/ShopScreen';
import { AchievementsScreen } from './components/screens/AchievementsScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { RefrigerationCalculator } from './components/tools/RefrigerationCalculator';
import { OfflineOverlay } from './components/ui/OfflineOverlay';
import { InterstitialAdModal, RewardedAdModal } from './components/admob/AdMobService';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [selectedMode, setSelectedMode] = useState<GameModeId>('home_ac');
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [showCalculator, setShowCalculator] = useState(false);

  // Mandatory Internet Check state
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [checkingNet, setCheckingNet] = useState(false);
  const [forcedOfflinePreview, setForcedOfflinePreview] = useState(false);

  // AdMob modal state
  const [showInterstitial, setShowInterstitial] = useState(false);
  const [rewardedState, setRewardedState] = useState<{
    open: boolean;
    purpose: RewardedAdPurpose;
    onEarned?: () => void;
  }>({ open: false, purpose: 'coins' });

  const [globalToast, setGlobalToast] = useState<string | null>(null);

  const isAr = progress.settings.language === 'ar';

  // Auto-save progress to localStorage
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Sync audio, vibration & RTL/LTR document attributes
  useEffect(() => {
    audioEngine.setSettings(progress.settings.sound, progress.settings.vibration);
    document.documentElement.lang = progress.settings.language;
    document.documentElement.dir = progress.settings.language === 'ar' ? 'rtl' : 'ltr';
  }, [progress.settings]);

  // Listen to browser online/offline events continuously
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const flashToast = useCallback((msg: string) => {
    setGlobalToast(msg);
    window.setTimeout(() => setGlobalToast(null), 2600);
  }, []);

  const retryConnection = useCallback(() => {
    setCheckingNet(true);
    window.setTimeout(() => {
      setForcedOfflinePreview(false);
      setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
      setCheckingNet(false);
    }, 650);
  }, []);

  const handleNavigate = useCallback((next: ScreenId) => {
    audioEngine.playClick();
    setScreen(next);
  }, []);

  const handleSelectMode = useCallback((modeId: GameModeId) => {
    audioEngine.playClick();
    setSelectedMode(modeId);
    setScreen('missions');
  }, []);

  const handleSelectMission = useCallback((mission: Mission) => {
    audioEngine.playClick();
    setActiveMission(mission);
    setScreen('play');
  }, []);

  const handleClaimDaily = useCallback(() => {
    const today = getTodayKey();
    if (progress.lastDailyClaimDate === today) return;
    const bonus = 150 + Math.min(progress.dailyStreak, 6) * 25;
    audioEngine.playSuccess();
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + bonus,
      dailyStreak: prev.dailyStreak + 1,
      lastDailyClaimDate: today,
    }));
    flashToast(isAr ? `تم استلام المكافأة اليومية: +${bonus} عملة!` : `Daily reward claimed: +${bonus} coins!`);
  }, [progress.lastDailyClaimDate, progress.dailyStreak, isAr, flashToast]);

  const handleBuyItem = useCallback((item: ShopItem): boolean => {
    if (progress.coins < item.price) {
      audioEngine.playWarning();
      return false;
    }
    audioEngine.playSuccess();
    setProgress((prev) => {
      const next: PlayerProgress = { ...prev, coins: prev.coins - item.price };
      if (item.type === 'tool_upgrade' && item.targetToolId) {
        const cur = prev.toolLevels[item.targetToolId] || 1;
        next.toolLevels = { ...prev.toolLevels, [item.targetToolId]: Math.min(3, cur + 1) };
      } else if (item.partKey) {
        const curQty = prev.inventory[item.partKey] || 0;
        next.inventory = { ...prev.inventory, [item.partKey]: curQty + (item.quantity || 1) };
      }
      return next;
    });
    return true;
  }, [progress.coins]);

  const handleClaimAchievement = useCallback((id: string, coins: number) => {
    audioEngine.playSuccess();
    setProgress((prev) => {
      if (prev.claimedAchievements.includes(id)) return prev;
      return {
        ...prev,
        coins: prev.coins + coins,
        claimedAchievements: [...prev.claimedAchievements, id],
      };
    });
    flashToast(isAr ? `مبروك! حصلت على +${coins} عملة` : `Achievement claimed: +${coins} coins!`);
  }, [isAr, flashToast]);

  const handleMissionFinish = useCallback(
    (result: {
      missionId: string;
      stars: number;
      timeSec: number;
      mistakes: number;
      coinsEarned: number;
      xpEarned: number;
      doubleBonus?: boolean;
    }) => {
      setProgress((prev) => {
        if (result.doubleBonus) {
          return { ...prev, coins: prev.coins + result.coinsEarned };
        }
        const existing = prev.completedMissions[result.missionId];
        const bestStars = Math.max(existing?.stars || 0, result.stars);
        const completedMissions = {
          ...prev.completedMissions,
          [result.missionId]: {
            stars: bestStars,
            bestTimeSec: existing ? Math.min(existing.bestTimeSec, result.timeSec) : result.timeSec,
            completions: (existing?.completions || 0) + 1,
            bestMistakes: existing ? Math.min(existing.bestMistakes, result.mistakes) : result.mistakes,
          },
        };
        const totalStars = Object.values(completedMissions).reduce((s, m) => s + m.stars, 0);
        const updated = applyXp(
          {
            ...prev,
            coins: prev.coins + result.coinsEarned,
            totalMistakes: prev.totalMistakes + result.mistakes,
            completedMissions,
            totalStars,
            missionsPlayedSinceAd: prev.missionsPlayedSinceAd + 1,
          },
          result.xpEarned
        );
        return updated;
      });
    },
    []
  );

  // When leaving a mission, trigger Interstitial Ad max once every 3 missions (never during gameplay!)
  const handleExitMission = useCallback(() => {
    audioEngine.playClick();
    setActiveMission(null);
    setScreen('missions');
    setProgress((prev) => {
      if (prev.missionsPlayedSinceAd >= 3) {
        window.setTimeout(() => setShowInterstitial(true), 220);
        return { ...prev, missionsPlayedSinceAd: 0 };
      }
      return prev;
    });
  }, []);

  const openRewardedAd = useCallback(
    (purpose: RewardedAdPurpose, onEarned?: () => void) => {
      audioEngine.playClick();
      setRewardedState({ open: true, purpose, onEarned });
    },
    []
  );

  const handleRewardedComplete = useCallback(() => {
    const { purpose, onEarned } = rewardedState;
    setRewardedState({ open: false, purpose: 'coins' });
    audioEngine.playSuccess();
    if (purpose === 'coins') {
      setProgress((prev) => ({ ...prev, coins: prev.coins + 120 }));
      flashToast(isAr ? 'تمت إضافة +120 عملة ذهبية!' : '+120 gold coins added!');
    }
    onEarned?.();
  }, [rewardedState, isAr, flashToast]);

  const showOfflineGate = !isOnline || forcedOfflinePreview;

  return (
    <div className="h-full w-full relative overflow-hidden bg-[#040c1f] text-slate-50">
      {screen === 'splash' && (
        <SplashScreen
          language={progress.settings.language}
          onFinish={() => setScreen('menu')}
        />
      )}

      {screen === 'menu' && (
        <MainMenuScreen
          progress={progress}
          onNavigate={handleNavigate}
          onOpenCalculator={() => {
            audioEngine.playClick();
            setShowCalculator(true);
          }}
          onClaimDaily={handleClaimDaily}
          onWatchRewardedAd={(purpose) => openRewardedAd(purpose)}
        />
      )}

      {screen === 'services' && (
        <ServicesScreen
          progress={progress}
          onBack={() => handleNavigate('menu')}
          onSelectMode={handleSelectMode}
        />
      )}

      {screen === 'missions' && (
        <MissionsScreen
          modeId={selectedMode}
          progress={progress}
          onBack={() => handleNavigate('services')}
          onSelectMission={handleSelectMission}
        />
      )}

      {screen === 'play' && activeMission && (
        <MissionPlayScreen
          mission={activeMission}
          progress={progress}
          paused={showOfflineGate || showCalculator || rewardedState.open}
          onExit={handleExitMission}
          onToggleSound={() =>
            setProgress((prev) => ({
              ...prev,
              settings: { ...prev.settings, sound: !prev.settings.sound },
            }))
          }
          onOpenCalculator={() => {
            audioEngine.playClick();
            setShowCalculator(true);
          }}
          onUseFreeHint={() =>
            setProgress((prev) => ({
              ...prev,
              freeHints: Math.max(0, prev.freeHints - 1),
            }))
          }
          onRequestRewardedAd={(purpose, onEarned) => openRewardedAd(purpose, onEarned)}
          onMissionFinish={handleMissionFinish}
        />
      )}

      {screen === 'workshop' && (
        <WorkshopScreen
          progress={progress}
          onBack={() => handleNavigate('menu')}
          onOpenCalculator={() => setShowCalculator(true)}
          onGoShop={() => handleNavigate('shop')}
        />
      )}

      {screen === 'shop' && (
        <ShopScreen
          progress={progress}
          onBack={() => handleNavigate('menu')}
          onBuyItem={handleBuyItem}
          onWatchRewardedAd={(purpose) => openRewardedAd(purpose)}
        />
      )}

      {screen === 'achievements' && (
        <AchievementsScreen
          progress={progress}
          onBack={() => handleNavigate('menu')}
          onClaimAchievement={handleClaimAchievement}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          progress={progress}
          onBack={() => handleNavigate('menu')}
          onUpdateSettings={(patch) => {
            audioEngine.playClick();
            setProgress((prev) => ({
              ...prev,
              settings: { ...prev.settings, ...patch },
            }));
          }}
          onResetProgress={() => {
            audioEngine.playWarning();
            setProgress(resetProgress());
            flashToast(isAr ? 'تم إعادة ضبط جميع البيانات' : 'Progress reset');
          }}
          onSimulateOffline={() => setForcedOfflinePreview(true)}
        />
      )}

      {/* Refrigeration P-T Calculator Modal */}
      {showCalculator && (
        <RefrigerationCalculator
          language={progress.settings.language}
          initialGas={activeMission?.refrigerant || 'R410A'}
          onClose={() => setShowCalculator(false)}
        />
      )}

      {/* Global Toast */}
      {globalToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[85] px-4 py-2.5 rounded-2xl bg-emerald-950/95 border border-emerald-400/60 text-emerald-100 text-xs font-extrabold shadow-2xl animate-fade-in">
          {globalToast}
        </div>
      )}

      {/* AdMob Interstitial (after mission ends, max once every 3 missions) */}
      <InterstitialAdModal
        open={showInterstitial}
        language={progress.settings.language}
        onClose={() => setShowInterstitial(false)}
      />

      {/* AdMob Optional Rewarded Video */}
      <RewardedAdModal
        open={rewardedState.open}
        purpose={rewardedState.purpose}
        language={progress.settings.language}
        onCancel={() => setRewardedState({ open: false, purpose: 'coins' })}
        onRewardEarned={handleRewardedComplete}
      />

      {/* Mandatory Internet Gate Overlay (blocks launch & pauses active mission safely!) */}
      {showOfflineGate && (
        <OfflineOverlay
          language={progress.settings.language}
          checking={checkingNet}
          onRetry={retryConnection}
        />
      )}
    </div>
  );
}
