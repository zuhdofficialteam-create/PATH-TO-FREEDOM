/**
 * @file state-manager.js v11.0 — Fixed + High-Performance
 * ✅ FIX: pagehide async على iOS/Safari — localStorage كـ buffer طارئ
 * ✅ FIX: safety interval كل 3 ثوانٍ عند وجود تغييرات
 * ✅ FIX: استعادة البيانات المعلّقة عند التهيئة
 * ⚡ Object.assign فقط — لا نسخ كاملة للحالة
 * ⚡ Debounced autosave — لا JSON.stringify إلا عند الحفظ الفعلي
 * ⚡ _dirty flag — لا حفظ بدون تغيير حقيقي
 * ⚡ Batched events — تجميع التحديثات في requestAnimationFrame
 */
import { DEFAULT_STATE, EVENTS, CONFIG } from './config.js';
import { StorageManager } from './storage-manager.js';
import { EventBus } from './event-bus.js';

let _state     = { ...DEFAULT_STATE };
let _dirty     = false;
let _saveTimer = null;
let _photoUrl  = null;

// ✅ Batching: تجميع أحداث STATE_CHANGED في RAF واحد
let _pendingUpdates = null;
let _batchPending   = false;

function _flushBatch() {
  _batchPending = false;
  if (_pendingUpdates) {
    EventBus.emit(EVENTS.STATE_CHANGED, _pendingUpdates);
    _pendingUpdates = null;
  }
}

function _markDirty() {
  _dirty = true;
}

async function flush() {
  if (!_dirty) return false;
  _dirty = false;
  try {
    await StorageManager.saveState(_state);
    return true;
  } catch (e) {
    console.error('[StateManager] flush failed:', e);
    _dirty = true;
    return false;
  }
}

const PENDING_KEY = 'masar-pending-save';

function _startAutoSave() {
  clearInterval(_saveTimer);
  // الحفظ الدوري الرئيسي كل 15 ثانية
  _saveTimer = setInterval(() => flush(), CONFIG.AUTOSAVE_INTERVAL);

  // ✅ FIX: safety net — حفظ كل 3 ثوانٍ إذا وُجد تغيير (مهم للموبايل)
  setInterval(() => { if (_dirty) flush(); }, 3000);

  // ✅ FIX: pagehide على iOS/Safari لا ينتظر async
  // نستخدم localStorage كـ buffer طارئ يُستعاد عند التهيئة التالية
  window.addEventListener('pagehide', (e) => {
    if (e.persisted) return; // bfcache — لا حاجة للحفظ
    if (_dirty) {
      try {
        const lean = { ..._state };
        delete lean._photoUrl;
        localStorage.setItem(PENDING_KEY, JSON.stringify(lean));
      } catch (_) {}
    }
    flush(); // محاولة async — قد تنجح على غير iOS
  }, { passive: true });

  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  }, { passive: true });

  // ✅ FIX: beforeunload كـ fallback إضافي للـ desktop
  window.addEventListener('beforeunload', () => {
    if (_dirty) {
      try {
        const lean = { ..._state };
        delete lean._photoUrl;
        localStorage.setItem(PENDING_KEY, JSON.stringify(lean));
      } catch (_) {}
    }
  });
}

export const StateManager = {
  async init() {
    // ✅ FIX: استعادة البيانات المعلّقة من buffer الطارئ (pagehide على iOS)
    let pendingOverride = null;
    try {
      const raw = localStorage.getItem(PENDING_KEY);
      if (raw) {
        pendingOverride = JSON.parse(raw);
        localStorage.removeItem(PENDING_KEY);
      }
    } catch (_) {}

    _state = await StorageManager.loadState(DEFAULT_STATE);

    // إذا وُجد override أحدث من IndexedDB — ادمجه
    if (pendingOverride && typeof pendingOverride === 'object') {
      Object.assign(_state, pendingOverride);
      _dirty = true; // احفظ الدمج في IndexedDB في أقرب فرصة
    }

    const photoBlob = await StorageManager.loadPhoto();
    if (photoBlob) {
      _photoUrl = URL.createObjectURL(photoBlob);
    }
    _startAutoSave();
    return _state;
  },

  get() { return _state; },

  /**
   * ⚡ تحديث جزئي فقط — لا نسخ الحالة كاملة
   * ⚡ Batch events في RAF واحد
   */
  set(updates) {
    Object.assign(_state, updates);
    _markDirty();

    // ✅ Batch: تجميع التحديثات
    if (_pendingUpdates) {
      Object.assign(_pendingUpdates, updates);
    } else {
      _pendingUpdates = { ...updates };
    }

    if (!_batchPending) {
      _batchPending = true;
      requestAnimationFrame(_flushBatch);
    }
  },

  touch() {
    _markDirty();
  },

  async replace(newState) {
    if (_photoUrl) URL.revokeObjectURL(_photoUrl);
    _photoUrl = null;
    _state = { ...DEFAULT_STATE, ...newState };
    _dirty = true;
    await flush();
    EventBus.emit(EVENTS.STATE_CHANGED, _state);
  },

  flush,

  getPhotoUrl() { return _photoUrl; },

  setPhotoUrl(url) {
    if (_photoUrl) URL.revokeObjectURL(_photoUrl);
    _photoUrl = url;
  },
};
