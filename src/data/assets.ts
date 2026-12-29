/**
 * Centralized registry of all 32 processed visual assets extracted from the
 * user's 41 attached files (31 unique images + 10 exact duplicates removed,
 * sound dual-sheet split cleanly into sound_on and sound_off, white margins cropped).
 */
export const ASSETS = {
  // App icon & main backgrounds
  appIcon: '/assets/images/app_icon.png',
  bgHero: '/assets/images/bg_hero.jpg',
  bgWorkshop: '/assets/images/bg_workshop.jpg',

  // Mode cards & 3D reference
  unitOutdoorOpen: '/assets/images/unit_outdoor_open.jpg',
  modeFridge: '/assets/images/mode_fridge.jpg',
  modeColdRoom: '/assets/images/mode_coldroom.jpg',
  modeCarAc: '/assets/images/mode_car_ac.jpg',

  // Mission artwork
  missionInstall: '/assets/images/mission_install.jpg',
  missionNotCooling: '/assets/images/mission_not_cooling.jpg',
  missionFilters: '/assets/images/mission_filters.jpg',
  missionBrazing: '/assets/images/mission_brazing.jpg',
  missionCharging: '/assets/images/mission_charging.jpg',
  missionVacuum: '/assets/images/mission_vacuum.jpg',

  // Cropped blue-framed UI icons & standalone cutouts
  iconCoins: '/assets/images/icon_coins.jpg',
  iconTrophy: '/assets/images/icon_trophy.jpg',
  iconGasCylinder: '/assets/images/icon_gas_cylinder.jpg',
  iconStars: '/assets/images/icon_stars.jpg',
  iconLock: '/assets/images/icon_lock.jpg',
  iconShare: '/assets/images/icon_share.jpg',
  iconVibration: '/assets/images/icon_vibration.jpg',
  iconHint: '/assets/images/icon_hint.jpg',
  iconSupport: '/assets/images/icon_support.jpg',
  iconSuccess: '/assets/images/icon_success.jpg',
  iconCalculator: '/assets/images/icon_calculator.jpg',
  iconLanguage: '/assets/images/icon_language.jpg',
  iconPrivacy: '/assets/images/icon_privacy.jpg',
  iconPlay: '/assets/images/icon_play.jpg',
  iconTimer: '/assets/images/icon_timer.jpg',
  iconSoundOn: '/assets/images/icon_sound_on.jpg',
  iconSoundOff: '/assets/images/icon_sound_off.jpg',
  iconXpStar: '/assets/images/icon_xp_star.png',
  iconWarning: '/assets/images/icon_warning.png',
} as const;

export const ADMOB_IDS = {
  appId: 'ca-app-pub-8272208352234586~5642322722',
  bannerId: 'ca-app-pub-8272208352234586/2633016009',
  interstitialId: 'ca-app-pub-8272208352234586/5474801769',
  rewardedId: 'ca-app-pub-8272208352234586/3153916873',
} as const;
