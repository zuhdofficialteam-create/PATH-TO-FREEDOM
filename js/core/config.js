/**
 * config.js — الثوابت والإعدادات العامة v8.0
 */
export const CONFIG = {
  DB_NAME:    'masar-v8-db',
  DB_VERSION: 3,
  STORES: {
    STATE:  'state',
    PHOTOS: 'photos',
  },
  AUTOSAVE_INTERVAL: 15_000,
  SAVE_DEBOUNCE:     600,
  THUMB_SIZE:        300,
  THUMB_QUALITY:     0.75,
  MAX_PAGES:         9,
};

export const KEYS = {
  MAIN_STATE:    'main',
  PROFILE_PHOTO: 'profile',
};

export const EVENTS = {
  STATE_CHANGED:  'state:changed',
  PAGE_CHANGED:   'page:changed',
  LANG_CHANGED:   'lang:changed',
  THEME_CHANGED:  'theme:changed',
  XP_ADDED:       'xp:added',
  BADGE_UNLOCKED: 'badge:unlocked',
  TOAST:          'ui:toast',
  ACHIEVEMENT:    'ui:achievement',
  GATES_UPDATED:  'gates:updated',
  PHOTO_UPDATED:  'photo:updated',
};

export const DEFAULT_STATE = {
  currentPage:    1,
  completedPages: [],
  startDate:      null,
  thirtyDays:     {},
  trackerData:    {},
  weeklyScore:    0,
  totalPoints:    0,
  level:          1,
  xp:             0,
  userName:       '',
  userHandle:     '',          // ← اسم المستخدم الجديد
  userReason:     '',
  keyword:        '',
  timeTriggers:   [],
  placeTriggers:  [],
  warnSign:       '',
  intensity:      5,
  spiritualCost:  '',
  mentalCost:     '',
  socialCost:     '',
  theme:          'dark',
  lang:           'ar',
  unlockedBadges: [],
  achievementShown: [],
  checklistState: {},
  mapZoom:        1,
  mapPanX:        0,
  mapPanY:        0,
  // أبواب التطوير الشخصي
  gates: {
    body:     { note: '', log: [] },
    mind:     { note: '', log: [] },
    soul:     { note: '', log: [] },
    spirit:   { note: '', log: [] },
    custom:   [],                // أبواب مخصصة
  },
  // المدونة الشخصية
  blogEntries: [],
  // المتابعة اليومية
  dailyFollowUp: {},
};
