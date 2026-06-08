/**
 * gamification.js — نقاط، مستويات، شارات، إنجازات
 */
import { StateManager }  from '../core/state-manager.js';
import { EventBus }      from '../core/event-bus.js';
import { EVENTS }        from '../core/config.js';
import { el, empty, $ }  from '../utils/dom-utils.js';
import { animateNumber } from '../utils/animation-utils.js';
import { i18n }          from './i18n.js';

const LEVELS = [
  { min: 0,   name: 'مبتدئ',   icon: '🌱' },
  { min: 50,  name: 'مدرك',    icon: '👁' },
  { min: 150, name: 'مجاهد',   icon: '⚔️' },
  { min: 300, name: 'ثابت',    icon: '🏔' },
  { min: 500, name: 'محرر',    icon: '🦅' },
  { min: 800, name: 'قائد',    icon: '🌟' },
];

const BADGES = [
  { id: 'first_step',   icon: '🚀', name: 'الخطوة الأولى', desc: 'بدأت رحلتك',      condition: s => s.completedPages.length >= 1 },
  { id: 'explorer',     icon: '🗺', name: 'المستكشف',      desc: 'زرت ٥ صفحات',     condition: s => new Set(s.completedPages).size >= 5 },
  { id: 'week_warrior', icon: '🔥', name: 'محارب الأسبوع', desc: '٧ أيام متتالية',  condition: (_, streak) => streak >= 7 },
  { id: 'half_way',     icon: '⭐', name: 'منتصف الطريق',  desc: '١٥ يوم مكتمل',   condition: s => Object.values(s.thirtyDays).filter(Boolean).length >= 15 },
  { id: 'champion',     icon: '🏆', name: 'البطل',         desc: '٣٠ يوم مكتمل!',  condition: s => Object.values(s.thirtyDays).filter(Boolean).length >= 30 },
  { id: 'habit_master', icon: '💎', name: 'سيد العادة',    desc: '٤٠+ تظليلة',     condition: s => Object.values(s.trackerData).filter(Boolean).length >= 40 },
];

const ACHIEVEMENTS = [
  { id: 'welcome',   trigger: 'page_1', title: '🌙 أهلاً بك!',        desc: 'رحلتك بدأت الآن'       },
  { id: 'diagnosis', trigger: 'page_2', title: '🔍 الشجاعة الأولى',   desc: 'واجهت نفسك بصدق'       },
  { id: 'science',   trigger: 'page_3', title: '🧠 العقل العارف',     desc: 'فهمت الآلية'            },
  { id: 'plan',      trigger: 'page_4', title: '🗝 عندك مفتاح',       desc: 'وضعت خطة الاستبدال'    },
  { id: 'tracker',   trigger: 'page_5', title: '📊 المتتبع',          desc: 'بدأت القياس'            },
  { id: 'fortress',  trigger: 'page_6', title: '🛡 المحصّن',          desc: 'حصّنت بيئتك'           },
  { id: 'rescue',    trigger: 'page_7', title: '⚓ المنقذ',           desc: 'عندك بروتوكول إنقاذ'   },
  { id: 'grid',      trigger: 'page_8', title: '🗓 حارس الأيام',      desc: 'بدأت شبكة الـ٣٠ يوم'  },
  { id: 'map',       trigger: 'page_9', title: '🗺 عندك خريطة!',      desc: 'اكتملت رحلتك الأولى'  },
];

function getLevelName(lvl) {
  return lvl.name;
}

function getCurrentLevel(xp) {
  let idx = 0;
  LEVELS.forEach((l, i) => { if (xp >= l.min) idx = i; });
  return idx;
}

/** إضافة XP وتحديث المستوى */
export function addXP(amount) {
  const s      = StateManager.get();
  const newXP  = (s.xp || 0) + amount;
  const newPts = (s.totalPoints || 0) + amount;
  const oldLvl = getCurrentLevel(s.xp || 0);
  const newLvl = getCurrentLevel(newXP);

  StateManager.set({ xp: newXP, totalPoints: newPts, level: newLvl + 1 });

  if (newLvl > oldLvl) {
    const lvl = LEVELS[newLvl];
    EventBus.emit(EVENTS.ACHIEVEMENT, {
      title: `${lvl.icon} ${i18n.t('level_up')}`,
      desc: `${i18n.t('new_level_msg')} ${getLevelName(lvl)}!`,
    });
  }

  updatePointsDisplay();
}

/** تحديث عرض النقاط والمستوى */
export function updatePointsDisplay() {
  const s   = StateManager.get();
  const lvl = LEVELS[Math.min((s.level || 1) - 1, LEVELS.length - 1)];

  const ptsEl = $('sidebar-points-val');
  if (ptsEl) animateNumber(ptsEl, parseInt(ptsEl.textContent) || 0, s.totalPoints || 0);

  const lvlEl = $('sidebar-level');
  if (lvlEl) lvlEl.textContent = `${lvl.icon} ${getLevelName(lvl)}`;

  const nextLvl   = LEVELS[s.level] || LEVELS[LEVELS.length - 1];
  const curLvl    = LEVELS[(s.level || 1) - 1];
  const xpInLevel = (s.xp || 0) - curLvl.min;
  const xpNeeded  = nextLvl.min - curLvl.min;
  const pct       = Math.min(100, Math.round((xpInLevel / (xpNeeded || 1)) * 100));

  const xpFill  = $('xp-fill');
  const xpLabel = $('xp-label');
  if (xpFill)  xpFill.style.width  = pct + '%';
  if (xpLabel) xpLabel.textContent = `${s.xp || 0} / ${nextLvl.min}`;
}

/** فحص الشارات */
export function checkBadges(streak = 0) {
  const s = StateManager.get();
  let newUnlock = false;

  BADGES.forEach(badge => {
    if (s.unlockedBadges.includes(badge.id)) return;
    if (!badge.condition(s, streak)) return;

    s.unlockedBadges.push(badge.id);
    StateManager.touch();

    const desc = badge.desc;
    EventBus.emit(EVENTS.ACHIEVEMENT, {
      title: `${badge.icon} ${i18n.t('badge_new')}`,
      desc,
    });
    addXP(25);
    newUnlock = true;
  });

  if (newUnlock) renderBadges();
}

/** فحص إنجازات الصفحات */
export function checkPageAchievements(pageNum) {
  const s       = StateManager.get();
  const trigger = `page_${pageNum}`;

  ACHIEVEMENTS.forEach(ach => {
    if (ach.trigger !== trigger || s.achievementShown.includes(ach.id)) return;
    s.achievementShown.push(ach.id);
    StateManager.touch();
    setTimeout(() => EventBus.emit(EVENTS.ACHIEVEMENT, { title: ach.title, desc: ach.desc }), 800);
  });
}

/** رسم الشارات */
export function renderBadges() {
  const container = $('badges-grid');
  if (!container) return;

  const s    = StateManager.get();
  const frag = document.createDocumentFragment();

  BADGES.forEach((badge, index) => {
    const unlocked = s.unlockedBadges.includes(badge.id);
    const div = el('div', {
      className: `earned-badge ${unlocked ? 'unlocked' : 'locked'}`,
      title: badge.desc,
    });

    // ✅ الشارة رقم 4 (half_way) تعرض شعار ZUHD كصورة
    if (index === 3) {
      const logoImg = document.createElement('img');
      logoImg.src    = 'assets/icons/zuhd-logo.png';
      logoImg.alt    = 'ZUHD';
      logoImg.width  = 40;
      logoImg.height = 40;
      logoImg.className = 'earned-badge-logo';
      div.appendChild(logoImg);
    } else {
      const iconEl = el('span', { className: 'earned-badge-icon' }, badge.icon);
      div.appendChild(iconEl);
    }

    const nameEl = el('span', { className: 'earned-badge-name' }, badge.name);
    div.appendChild(nameEl);
    frag.appendChild(div);
  });

  empty(container);
  container.appendChild(frag);
}
