/**
 * grid30-module.js — شبكة الـ30 يوم (مرتبطة بتواريخ حقيقية)
 * كل خلية = تاريخ حقيقي، streak دقيق، دعم 31 يوم
 */
import { StateManager } from '../core/state-manager.js';
import { EventBus }     from '../core/event-bus.js';
import { EVENTS }       from '../core/config.js';
import { el, empty, $ } from '../utils/dom-utils.js';
import { animateNumber } from '../utils/animation-utils.js';
import { i18n }          from './i18n.js';

const GRID_DAYS = 30;

/** تنسيق التاريخ كـ "YYYY-MM-DD" */
function toKey(date) {
  return date.toISOString().split('T')[0];
}

/** إرجاع تاريخ بداية الرحلة (أو اليوم إذا لم يُحدد) */
function getStartDate() {
  const s = StateManager.get();
  if (s.startDate) return new Date(s.startDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

/** إرجاع مصفوفة بتواريخ الـ30 يوم */
function getDates() {
  const start = getStartDate();
  return Array.from({ length: GRID_DAYS }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return d;
  });
}

/** حساب streak من التواريخ الحقيقية */
export function getStreak() {
  const s     = StateManager.get();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let cursor = new Date(today);

  while (true) {
    const key = toKey(cursor);
    if (s.thirtyDays[key]) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

/** حساب streak لكل خلية بناءً على التسلسل من التاريخ المحدد */
function _getStreakAtDate(thirtyDays, dates, index) {
  if (!thirtyDays[toKey(dates[index])]) return 0;
  let streak = 0;
  for (let i = index; i >= 0; i--) {
    if (thirtyDays[toKey(dates[i])]) streak++;
    else break;
  }
  return streak;
}

/** بناء الشبكة في DOM */
export function buildGrid() {
  const grid = $('thirty-grid');
  if (!grid) return;

  const s     = StateManager.get();
  const dates = getDates();
  const today = toKey(new Date());
  const frag  = document.createDocumentFragment();

  dates.forEach((date, i) => {
    const key     = toKey(date);
    const isFilled = !!s.thirtyDays[key];
    const isToday  = key === today;

    const streakLen = _getStreakAtDate(s.thirtyDays, dates, i);
    let streakClass = '';
    if (streakLen >= 7) streakClass = ' streak-7';
    else if (streakLen >= 3) streakClass = ' streak-3';

    const cell = el('div', {
      className: `day-cell${isFilled ? ' filled' + streakClass : ''}${isToday ? ' today' : ''}`,
      'aria-label': `${i18n.t('step')} ${i + 1} — ${date.toLocaleDateString('ar-SA')}`,
      role: 'button',
      tabindex: '0',
    });

    // رقم اليوم
    const numSpan = document.createElement('span');
    numSpan.className   = 'day-num';
    numSpan.textContent = i + 1;
    cell.appendChild(numSpan);

    // تاريخ صغير
    const dateSpan = document.createElement('span');
    dateSpan.className   = 'day-date';
    dateSpan.textContent = date.toLocaleDateString(
      'ar-SA',
      { month: 'short', day: 'numeric' }
    );
    cell.appendChild(dateSpan);

    // التفاعل — تحديث خلية واحدة فقط (لا إعادة بناء كاملة)
    const toggle = () => {
      const wasFilled = !!StateManager.get().thirtyDays[key];
      StateManager.get().thirtyDays[key] = !wasFilled;
      StateManager.touch();

      cell.classList.toggle('filled', !wasFilled);
      // إعادة حساب streak classes بعد التبديل
      cell.classList.remove('streak-3', 'streak-7');
      if (!wasFilled) {
        const newStreak = _getStreakAtDate(StateManager.get().thirtyDays, dates, i);
        if (newStreak >= 7) cell.classList.add('streak-7');
        else if (newStreak >= 3) cell.classList.add('streak-3');
        EventBus.emit(EVENTS.XP_ADDED, 20);
        EventBus.emit(EVENTS.TOAST, `✓ ${i18n.t('step')} ${i + 1} — +20`);
      } else {
        EventBus.emit(EVENTS.TOAST, i18n.t('undo'));
      }

      updateStats();
      StateManager.flush();
      EventBus.emit('grid:changed');
    };

    cell.addEventListener('click', toggle);
    cell.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') toggle(); });

    frag.appendChild(cell);
  });

  empty(grid);
  grid.appendChild(frag);
  updateStats();
}

/** تحديث إحصائيات الشبكة */
export function updateStats() {
  const s    = StateManager.get();
  const done = Object.values(s.thirtyDays).filter(Boolean).length;
  const left = Math.max(0, GRID_DAYS - done);
  const streak = getStreak();
  const pct  = Math.round((done / GRID_DAYS) * 100);

  const statEls = {
    'days-done':    done,
    'days-left':    left,
    'streak-count': streak,
  };

  for (const [id, val] of Object.entries(statEls)) {
    const elem = $(id);
    if (elem) animateNumber(elem, parseInt(elem.textContent) || 0, val);
  }

  const pctEl = $('completion-pct');
  if (pctEl) pctEl.textContent = pct + '٪';

  const ringNum = $('ring-days');
  if (ringNum) ringNum.textContent = done;

  const ringFill = document.querySelector('#page-8 .score-ring-fill');
  if (ringFill) ringFill.style.strokeDashoffset = 377 - (377 * pct / 100);
}

/** تظليل اليوم الحالي */
export function markToday() {
  const key  = toKey(new Date());
  const s    = StateManager.get();

  if (s.thirtyDays[key]) {
    EventBus.emit(EVENTS.TOAST, i18n.t('grid_already_marked'));
    return;
  }

  s.thirtyDays[key] = true;
  StateManager.touch();

  // تحديث الخلية الموجودة فقط — لا إعادة بناء
  const dates = getDates();
  const idx   = dates.findIndex(d => toKey(d) === key);
  if (idx >= 0) {
    const cells = document.querySelectorAll('.day-cell');
    cells[idx]?.classList.add('filled');
  }

  EventBus.emit(EVENTS.XP_ADDED, 20);
  EventBus.emit(EVENTS.TOAST, `✓ ${i18n.t('mark_today')} +20 🎉`);
  updateStats();
  StateManager.flush();
  EventBus.emit('grid:changed');
}

/** إعادة تعيين الشبكة */
export function resetGrid() {
  if (!confirm(i18n.t('grid_reset_confirm'))) return;
  StateManager.set({ thirtyDays: {} });
  buildGrid();
  StateManager.flush();
  EventBus.emit(EVENTS.TOAST, i18n.t('grid_reset_done'));
}

/** تعيين تاريخ البداية */
export function setStartDate(dateStr) {
  StateManager.set({ startDate: dateStr });
  buildGrid(); // إعادة بناء بالتواريخ الجديدة
}

// تصدير إضافي لتحديث خريطة الصفحة 9
EventBus.on('grid:changed', () => {
  const s      = StateManager.get();
  const done   = Object.values(s.thirtyDays).filter(Boolean).length;
  const streak = getStreak();
  const ms_days   = document.getElementById('ms-days');
  const ms_streak = document.getElementById('ms-streak');
  if (ms_days)   ms_days.textContent   = done;
  if (ms_streak) ms_streak.textContent = streak;
});
