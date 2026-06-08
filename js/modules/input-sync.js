/**
 * input-sync.js v11.0 — Fixed + High-Performance
 * ✅ FIX: حفظ startDate عبر StateManager أولاً دائماً قبل استدعاء grid30
 * ✅ FIX: لا race condition بين window._grid30 والـ StateManager
 * ⚡ passive: true على event listeners
 * ⚡ Debounce 400ms — لا حفظ عند كل حرف
 * ⚡ استجابة < 16ms لكل input
 */
import { StateManager } from '../core/state-manager.js';
import { debounce }     from '../utils/throttle.js';
import { $ }            from '../utils/dom-utils.js';

const FIELD_MAP = {
  'user-name':      'userName',
  'user-handle':    'userHandle',
  'user-reason':    'userReason',
  'keyword':        'keyword',
  'warning-sign':   'warnSign',
  'spiritual-cost': 'spiritualCost',
  'mental-cost':    'mentalCost',
  'social-cost':    'socialCost',
};

const _syncToState = debounce(() => {
  const updates = {};
  for (const [id, key] of Object.entries(FIELD_MAP)) {
    const el = $(id);
    if (el) updates[key] = el.value;
  }
  const slider = $('intensity-slider');
  if (slider) updates.intensity = parseInt(slider.value, 10);
  StateManager.set(updates);
}, 400);

export function restoreInputs() {
  const s = StateManager.get();

  for (const [id, key] of Object.entries(FIELD_MAP)) {
    const el = $(id);
    if (el && s[key]) el.value = s[key];
  }

  const slider  = $('intensity-slider');
  const sliderV = $('slider-val');
  if (slider) {
    slider.value = s.intensity ?? 5;
    if (sliderV) sliderV.textContent = slider.value;
  }

  const startEl = $('start-date-input');
  if (startEl) {
    // ✅ FIX: عرض التاريخ المحفوظ — إذا لم يوجد لا تضع تاريخ افتراضي
    // (التاريخ الافتراضي يُربك المستخدم ويبدو كأن التاريخ محفوظ)
    if (s.startDate) {
      startEl.value = s.startDate;
    }
    // تحديث عرض التاريخ في الملف الشخصي مباشرة
    const profileDate = document.getElementById('profile-join-date');
    const pinfoDate   = document.getElementById('pinfo-start-date');
    if (s.startDate) {
      const formatted = new Date(s.startDate).toLocaleDateString('ar-SA');
      if (profileDate) profileDate.textContent = '📅 بدأت: ' + formatted;
      if (pinfoDate)   pinfoDate.textContent   = formatted;
    }
  }

  if (s.timeTriggers?.length) {
    document.querySelectorAll('#time-triggers .radio-opt').forEach(opt => {
      const sel = s.timeTriggers.includes(opt.dataset.val);
      opt.classList.toggle('selected', sel);
      opt.setAttribute('aria-checked', sel ? 'true' : 'false');
    });
  }
  if (s.placeTriggers?.length) {
    document.querySelectorAll('#place-triggers .radio-opt').forEach(opt => {
      const sel = s.placeTriggers.includes(opt.dataset.val);
      opt.classList.toggle('selected', sel);
      opt.setAttribute('aria-checked', sel ? 'true' : 'false');
    });
  }
}

export function initInputSync() {
  // ✅ passive: true — لا يحجب العرض
  document.addEventListener('input', _syncToState, { passive: true });

  document.querySelectorAll('.radio-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      const isSelected = opt.classList.toggle('selected');
      opt.setAttribute('aria-checked', isSelected.toString());
      _syncTriggers();
    });
    opt.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        opt.click();
      }
    });
  });

  $('intensity-slider')?.addEventListener('input', e => {
    const val = $('slider-val');
    if (val) val.textContent = e.target.value;
    StateManager.set({ intensity: parseInt(e.target.value, 10) });
  }, { passive: true });

  $('start-date-input')?.addEventListener('change', e => {
    const dateStr = e.target.value;
    // ✅ FIX: احفظ دائماً في StateManager أولاً — بغض النظر عن حالة grid30
    StateManager.set({ startDate: dateStr });
    // ثم حدّث شبكة الـ30 يوم إن كانت جاهزة (بدون race condition)
    const { setStartDate } = window._grid30 || {};
    if (typeof setStartDate === 'function') {
      setStartDate(dateStr);
    } else {
      // grid30 لم يُهيّأ بعد — استورده ديناميكياً
      import('./grid30-module.js').then(({ setStartDate: fn }) => {
        fn?.(dateStr);
      }).catch(() => {}); // لا تكسر التطبيق إذا فشل الاستيراد
    }
  });

  document.querySelectorAll('.door-input').forEach(el => {
    el.addEventListener('click',     e => e.stopPropagation());
    el.addEventListener('mousedown', e => e.stopPropagation());
  });
}

function _syncTriggers() {
  const time  = [...document.querySelectorAll('#time-triggers .radio-opt.selected')].map(o => o.dataset.val);
  const place = [...document.querySelectorAll('#place-triggers .radio-opt.selected')].map(o => o.dataset.val);
  StateManager.set({ timeTriggers: time, placeTriggers: place });
}
