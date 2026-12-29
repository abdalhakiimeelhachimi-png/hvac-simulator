import { PlayerProgress } from '../types/game';
import { xpForNextLevel } from '../data/gameData';

const STORAGE_KEY = 'hvac_tech_sim_progress_v1';

export const DEFAULT_PROGRESS: PlayerProgress = {
  coins: 350,
  xp: 0,
  level: 1,
  totalStars: 0,
  totalMistakes: 0,
  completedMissions: {},
  toolLevels: {
    hand: 1,
    screwdriver: 1,
    multimeter: 1,
    leak_detector: 1,
    pipe_cutter: 1,
    torch: 1,
    vacuum: 1,
    manifold: 1,
    scale: 1,
  },
  inventory: {
    R410A: 2,
    R32: 1,
    R134a: 2,
    capacitor: 1,
    pcb: 1,
    compressor: 1,
  },
  claimedAchievements: [],
  lastDailyClaimDate: null,
  dailyStreak: 0,
  missionsPlayedSinceAd: 0,
  freeHints: 2,
  settings: {
    sound: true,
    vibration: true,
    language: 'ar',
  },
};

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      toolLevels: { ...DEFAULT_PROGRESS.toolLevels, ...(parsed.toolLevels || {}) },
      inventory: { ...DEFAULT_PROGRESS.inventory, ...(parsed.inventory || {}) },
      settings: { ...DEFAULT_PROGRESS.settings, ...(parsed.settings || {}) },
      completedMissions: parsed.completedMissions || {},
      claimedAchievements: parsed.claimedAchievements || [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota issues
  }
}

export function applyXp(progress: PlayerProgress, gainXp: number): PlayerProgress {
  let xp = progress.xp + gainXp;
  let level = progress.level;
  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
  }
  return { ...progress, xp, level };
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function resetProgress(): PlayerProgress {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return DEFAULT_PROGRESS;
}
