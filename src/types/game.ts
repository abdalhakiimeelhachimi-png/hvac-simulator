export type ScreenId =
  | 'splash'
  | 'menu'
  | 'services'
  | 'missions'
  | 'play'
  | 'workshop'
  | 'shop'
  | 'achievements'
  | 'settings';

export type GameModeId = 'home_ac' | 'fridge' | 'cold_room' | 'car_ac';

export type RefrigerantType = 'R22' | 'R410A' | 'R32' | 'R134a';

export type ToolId =
  | 'hand'
  | 'screwdriver'
  | 'multimeter'
  | 'leak_detector'
  | 'pipe_cutter'
  | 'torch'
  | 'vacuum'
  | 'manifold'
  | 'scale';

export type UnitPartId =
  | 'breaker'
  | 'cover'
  | 'fan_grille'
  | 'compressor'
  | 'capacitor'
  | 'pcb'
  | 'condenser'
  | 'pipe_joint'
  | 'service_valve'
  | 'indoor_panel'
  | 'indoor_filter'
  | 'indoor_evap'
  | 'fridge_compressor'
  | 'fridge_condenser'
  | 'coldroom_evap'
  | 'coldroom_panel'
  | 'car_compressor'
  | 'car_port';

export type StepActionKind =
  | 'power_off'
  | 'power_on'
  | 'open_cover'
  | 'close_cover'
  | 'inspect'
  | 'diagnose'
  | 'repair'
  | 'braze'
  | 'cut_pipe'
  | 'vacuum'
  | 'charge'
  | 'clean_filter'
  | 'replace_part'
  | 'test_cooling'
  | 'handover';

export interface MissionStep {
  id: string;
  titleAr: string;
  titleEn: string;
  instructionAr: string;
  instructionEn: string;
  hintAr: string;
  hintEn: string;
  requiredTool: ToolId | 'none';
  targetPart: UnitPartId;
  actionKind: StepActionKind;
  requiresPowerOff?: boolean;
  requiresPowerOn?: boolean;
  requiresCoverOpen?: boolean;
  cameraFocus?: 'outdoor_front' | 'outdoor_open' | 'outdoor_side' | 'indoor_front' | 'indoor_open' | 'fridge_rear' | 'coldroom' | 'car_bay';
  durationSec?: number; // interactive hold/process time
  targetValue?: number; // target psi, grams, microns, etc.
  unitLabel?: string;
}

export interface Mission {
  id: string;
  modeId: GameModeId;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  image: string;
  difficulty: 1 | 2 | 3 | 4;
  unlockLevel: number;
  refrigerant: RefrigerantType;
  targetChargeGrams: number;
  targetLowPsi: number;
  targetHighPsi: number;
  targetTimeSec: number;
  rewardCoins: number;
  rewardXp: number;
  isTutorial?: boolean;
  initialPowerOn: boolean;
  initialView: 'outdoor' | 'indoor' | 'fridge' | 'coldroom' | 'car';
  faultType: 'clean' | 'leak' | 'capacitor' | 'compressor' | 'pcb' | 'install' | 'vacuum' | 'charge' | 'brazing';
  steps: MissionStep[];
}

export interface GameMode {
  id: GameModeId;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  image: string;
  accentColor: string;
  refrigerants: RefrigerantType[];
}

export interface ToolInfo {
  id: ToolId;
  nameAr: string;
  nameEn: string;
  shortDescAr: string;
  shortDescEn: string;
  category: 'diagnose' | 'repair' | 'refrigerant' | 'basic';
  defaultOwned: boolean;
  upgradeCost: number;
}

export interface ShopItem {
  id: string;
  type: 'tool_upgrade' | 'part' | 'gas';
  targetToolId?: ToolId;
  partKey?: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  price: number;
  image: string;
  quantity?: number;
}

export interface Achievement {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  rewardCoins: number;
  requirement: (p: PlayerProgress) => boolean;
}

export interface MissionResultRecord {
  stars: number;
  bestTimeSec: number;
  completions: number;
  bestMistakes: number;
}

export interface GameSettings {
  sound: boolean;
  vibration: boolean;
  language: 'ar' | 'en';
}

export interface PlayerProgress {
  coins: number;
  xp: number;
  level: number;
  totalStars: number;
  totalMistakes: number;
  completedMissions: Record<string, MissionResultRecord>;
  toolLevels: Record<ToolId, number>;
  inventory: Record<string, number>;
  claimedAchievements: string[];
  lastDailyClaimDate: string | null;
  dailyStreak: number;
  missionsPlayedSinceAd: number;
  freeHints: number;
  settings: GameSettings;
}

export interface AdMobConfig {
  appId: string;
  bannerId: string;
  interstitialId: string;
  rewardedId: string;
}

export type RewardedAdPurpose = 'coins' | 'hint' | 'retry_no_loss' | 'double_reward';
