/**
 * tracker-module.js — جدول تتبع العادات الأسبوعي v8.0
 * Modern UI — تحديث جزئي فقط — واضح + متجاوب
 */
import { StateManager }  from '../core/state-manager.js';
import { EventBus }      from '../core/event-bus.js';
import { EVENTS }        from '../core/config.js';
import { el, empty, $ }  from '../utils/dom-utils.js';
import { animateNumber } from '../utils/animation-utils.js';
import { i18n }          from './i18n.js';

const HABITS = {
  ar: [
    { name: '🤲 صلاة الفجر',      pts: 5, color: 'gold'   },
    { name: '📖 ورد قرآني',        pts: 5, color: 'teal'   },
    { name: '🏃 رياضة / مشي',      pts: 4, color: 'blue'   },
    { name: ' ذكر ',       pts: 3, color: 'purple' },
    { name: '📵 بدون محفزات',      pts: 6, color: 'orange' },
    { name: '😴 نوم قبل ١١',       pts: 3, color: 'green'  },
    { name: '✍️ يوميات ',    pts: 2, color: 'red'    },
  ],
  en: [
    { name: '🤲 Fajr Prayer',        pts: 5, color: 'gold'   },
    { name: '📖 Quran Reading',      pts: 5, color: 'teal'   },
    { name: '🏃 Exercise / Walk',    pts: 4, color: 'blue'   },
    { name: '🧘 Dhikr ', pts: 3, color: 'purple' },
    { name: '📵 Trigger-free',       pts: 6, color: 'orange' },
    { name: '😴 Sleep before 11',    pts: 3, color: 'green'  },
    { name: '✍️ Journal ',  pts: 2, color: 'red'    },
  ],
};

const DAYS = {
  ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

/** بناء الجدول كاملاً */
export function buildTracker() {
  const grid = $('habit-tracker');
  if (!grid) return;

  const habits   = HABITS[i18n.lang] || HABITS.ar;
  const dayNames = DAYS[i18n.lang]   || DAYS.ar;
  const s        = StateManager.get();

  /* تحديث رؤوس الأيام */
  document.querySelectorAll('.day-label').forEach((lbl, i) => {
    if (dayNames[i]) lbl.textContent = dayNames[i];
  });

  const frag = document.createDocumentFragment();

  habits.forEach((habit, hi) => {
    /* اسم العادة */
    const nameCell = document.createElement('div');
    nameCell.className   = 'tracker-habit-name';
    nameCell.textContent = habit.name;
    frag.appendChild(nameCell);

    /* خلايا الأيام */
    for (let d = 0; d < 7; d++) {
      const key    = `${hi}-${d}`;
      const filled = !!s.trackerData[key];

      const cell = document.createElement('div');
      cell.className = `tracker-cell ${habit.color}${filled ? ' filled' : ''}`;
      cell.setAttribute('role',       'checkbox');
      cell.setAttribute('aria-checked', filled.toString());
      cell.setAttribute('aria-label', `${habit.name} — ${dayNames[d]}`);
      cell.setAttribute('tabindex',   '0');
      cell.dataset.key  = key;
      cell.dataset.hi   = hi;
      cell.dataset.d    = d;
      cell.dataset.pts  = habit.pts;
      cell.dataset.name = habit.name;

      frag.appendChild(cell);
    }
  });

  empty(grid);
  grid.appendChild(frag);

  /* Event delegation — أكفأ من listener لكل خلية */
  grid.removeEventListener('click',   _onGridClick);
  grid.removeEventListener('keydown', _onGridKeyDown);
  grid.addEventListener('click',   _onGridClick);
  grid.addEventListener('keydown', _onGridKeyDown);

  updateWeeklyScore();
}

function _onGridClick(e) {
  const cell = e.target.closest('.tracker-cell');
  if (cell) _toggleCell(cell);
}

function _onGridKeyDown(e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const cell = e.target.closest('.tracker-cell');
  if (cell) { e.preventDefault(); _toggleCell(cell); }
}

function _toggleCell(cell) {
  const key      = cell.dataset.key;
  const pts      = parseInt(cell.dataset.pts, 10) || 3;
  const name     = cell.dataset.name || '';
  const s        = StateManager.get();
  const wasFilled = !!s.trackerData[key];

  /* تحديث DOM فوري */
  cell.classList.toggle('filled', !wasFilled);
  cell.setAttribute('aria-checked', (!wasFilled).toString());

  /* micro-animation */
  cell.animate([
    { transform: 'scale(0.9)', opacity: 0.8 },
    { transform: 'scale(1.12)' },
    { transform: 'scale(1)',   opacity: 1   },
  ], { duration: 220, easing: 'ease-out' });

  /* تحديث الحالة */
  s.trackerData[key] = !wasFilled;
  StateManager.touch();

  if (!wasFilled) {
    EventBus.emit(EVENTS.XP_ADDED, pts);
    EventBus.emit(EVENTS.TOAST, `✓ ${name} — +${pts}`);
  } else {
    EventBus.emit(EVENTS.TOAST, i18n.t('undo'));
  }

  updateWeeklyScore();
  StateManager.flush();
}

/** تحديث نقاط الأسبوع */
export function updateWeeklyScore() {
  const s     = StateManager.get();
  const total = Object.values(s.trackerData).filter(Boolean).length;
  StateManager.set({ weeklyScore: total });

  const scoreEl = $('weekly-score');
  if (scoreEl) animateNumber(scoreEl, parseInt(scoreEl.textContent) || 0, total);
}
