/**
 * ui-controller.js — التحكم في UI v11.0 (عربي فقط)
 * لا onclick في HTML — كل شيء عبر addEventListener
 */
import { StateManager }   from '../core/state-manager.js';
import { EventBus }       from '../core/event-bus.js';
import { EVENTS, CONFIG } from '../core/config.js';
import { i18n }           from './i18n.js';
import { $, $$, setText } from '../utils/dom-utils.js';
import { updateProgress } from './ui-progress.js';
import { checkPageAchievements, updatePointsDisplay, checkBadges } from './gamification.js';
import { getStreak }      from './grid30-module.js';

const PAGE_GROUP = { 1:'navgroup-1', 2:'navgroup-1', 3:'navgroup-1', 4:'navgroup-2', 5:'navgroup-2', 6:'navgroup-2', 7:'navgroup-3', 8:'navgroup-3', 9:'navgroup-3' };

export function initUI() {
  _bindNav();
  _bindTheme();
  _bindSidebar();
  _bindStorageButtons();
  _bindEventBus();
  _bindDoorCards();
  // تأكد من RTL دائماً
  document.documentElement.lang = 'ar';
  document.documentElement.dir  = 'rtl';
}

function _bindDoorCards() {
  document.querySelectorAll('.door-card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.tagName === 'TEXTAREA') return;
      const isExpanded = card.classList.contains('expanded');
      document.querySelectorAll('.door-card.expanded').forEach(c => {
        if (c !== card) c.classList.remove('expanded');
      });
      card.classList.toggle('expanded', !isExpanded);
      if (!isExpanded) {
        setTimeout(() => card.querySelector('textarea')?.focus(), 420);
      }
    });
  });
}

function _bindNav() {
  $$('[data-page]').forEach(link => {
    link.addEventListener('click', () => showPage(Number(link.dataset.page)));
  });
  $$('[data-navgroup]').forEach(header => {
    header.addEventListener('click', () => toggleNavGroup(header.dataset.navgroup));
  });
  $$('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => showPage(Number(btn.dataset.goto)));
  });
}

function _bindTheme() {
  $$('[data-theme-btn]').forEach(btn => {
    btn.addEventListener('click', () => setTheme(btn.dataset.themeBtn));
  });
}

function _bindSidebar() {
  $('menu-toggle')?.addEventListener('click', toggleSidebar);
  $('overlay')?.addEventListener('click', toggleSidebar);
}

function _bindStorageButtons() {
  $('btn-export')?.addEventListener('click', () => {
    StateManager.exportSession?.();
    EventBus.emit(EVENTS.TOAST, i18n.t('storage_saved'));
  });
}

function _bindEventBus() {
  EventBus.on(EVENTS.TOAST, ({ msg, dur }) => showToast(msg, dur));
  EventBus.on(EVENTS.ACHIEVEMENT, ({ title, desc }) => showAchievementPopup(title, desc));
  EventBus.on(EVENTS.XP_ADDED, amount => {
    import('./gamification.js').then(m => {
      m.addXP(amount);
      m.checkBadges(getStreak());
    });
  });
}

export function showPage(num) {
  if (num < 1 || num > CONFIG.MAX_PAGES) return;

  $$('.page-section').forEach(s => s.classList.remove('active'));
  $(`page-${num}`)?.classList.add('active');

  $$('[data-page]').forEach(link => {
    link.classList.toggle('active', Number(link.dataset.page) === num);
  });

  _autoOpenNavGroup(num);

  const s = StateManager.get();
  if (!s.completedPages.includes(num)) {
    s.completedPages.push(num);
    StateManager.touch();
    import('./gamification.js').then(m => { m.addXP(10); m.checkBadges(getStreak()); });
  }

  _markNavCheck(num);
  StateManager.set({ currentPage: num });
  checkPageAchievements(num);
  updateProgress();
  _updatePageProgressBar(num);  // مؤشر التقدم الأفقي

  $('sidebar')?.classList.remove('open');
  $('overlay')?.classList.remove('visible');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  StateManager.flush();
  EventBus.emit(EVENTS.PAGE_CHANGED, num);
}

function _markNavCheck(pageNum) {
  $(`nc-${pageNum}`)?.classList.add('done');
}

function _autoOpenNavGroup(pageNum) {
  const groupId = PAGE_GROUP[pageNum];
  if (!groupId) return;
  $$('.nav-group').forEach(g => g.classList.remove('open'));
  $(groupId)?.classList.add('open');
}

export function toggleNavGroup(groupId) {
  const group = $(groupId);
  if (!group) return;
  const isOpen = group.classList.contains('open');
  $$('.nav-group').forEach(g => g.classList.remove('open'));
  if (!isOpen) group.classList.add('open');
}

export function toggleSidebar() {
  $('sidebar')?.classList.toggle('open');
  $('overlay')?.classList.toggle('visible');
}

export function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  StateManager.set({ theme });
  $$('[data-theme-btn]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.themeBtn === theme);
  });
  StateManager.flush();
  EventBus.emit(EVENTS.THEME_CHANGED, theme);
}

// لغة عربية فقط — نُبقي الدالة لعدم كسر الاستيرادات
export function setLang() {
  i18n.applyAll();
  document.documentElement.lang = 'ar';
  document.documentElement.dir  = 'rtl';
}

export function initTheme() { setTheme(StateManager.get().theme || 'dark'); }
export function initLang()  {
  document.documentElement.lang = 'ar';
  document.documentElement.dir  = 'rtl';
  i18n.applyAll();
}

export function showToast(msg, duration = 2500) {
  const container = $('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className   = 'toast';
  toast.textContent = String(msg);
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity    = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 320);
  }, duration);
}

export function showAchievementPopup(title, desc) {
  const popup = $('achievement-popup');
  if (!popup) return;
  setText('achievement-title', title);
  setText('achievement-desc',  desc);
  popup.classList.add('show');
  setTimeout(() => popup.classList.remove('show'), 4000);
}

const MOTIVATIONAL = [
  'كل خطوة صغيرة هي انتصار. 🌱',
  'الاستمرار هو السر — لا الكمال. 💪',
  'دماغك يتغير كل يوم — اجعله يتغير نحو الأفضل. 🧠',
  'من جاهد، وجد. 🤲',
  'أنت أقوى مما تعتقد. ⭐',
  'اليوم فرصة جديدة للانتصار. 🌟',
];

export function startMotivationalMessages() {
  setInterval(() => {
    showToast(MOTIVATIONAL[Math.floor(Math.random() * MOTIVATIONAL.length)], 3500);
  }, 180_000);
}

// ======= مؤشر التقدم الأفقي بين الصفحات =======
const ARABIC_NUMS = ['','١','٢','٣','٤','٥','٦','٧','٨','٩'];

function _updatePageProgressBar(currentNum) {
  const bar   = $('page-progress-bar');
  const label = $('ppb-current');
  if (!bar) return;

  const total = CONFIG.MAX_PAGES || 9;
  const s     = StateManager.get();
  const completed = s.completedPages || [];

  bar.innerHTML = '';
  for (let i = 1; i <= total; i++) {
    if (i > 1) {
      const conn = document.createElement('div');
      conn.className = `ppb-connector${i - 1 <= currentNum && (completed.includes(i-1)) ? ' done' : ''}`;
      bar.appendChild(conn);
    }
    const dot = document.createElement('div');
    const isDone    = completed.includes(i) && i !== currentNum;
    const isCurrent = i === currentNum;
    dot.className = `ppb-dot${isDone ? ' done' : ''}${isCurrent ? ' current' : ''}`;
    dot.title     = `الصفحة ${ARABIC_NUMS[i] || i}`;
    dot.setAttribute('role', 'button');
    dot.setAttribute('tabindex', '0');
    dot.addEventListener('click', () => { import('./ui-controller.js').then(m => m.showPage(i)); });
    bar.appendChild(dot);
  }
  if (label) label.textContent = ARABIC_NUMS[currentNum] || currentNum;
}
