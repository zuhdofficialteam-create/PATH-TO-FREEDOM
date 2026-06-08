/**
 * event-bus.js — نظام pub/sub للتواصل بين الموديولات
 * بديل نظيف عن global functions
 */

const _listeners = new Map();

export const EventBus = {
  /** الاشتراك في حدث */
  on(event, callback) {
    if (!_listeners.has(event)) _listeners.set(event, new Set());
    _listeners.get(event).add(callback);
    // إرجاع دالة إلغاء الاشتراك
    return () => _listeners.get(event)?.delete(callback);
  },

  /** نشر حدث */
  emit(event, data) {
    _listeners.get(event)?.forEach(cb => {
      try { cb(data); }
      catch (e) { console.error(`[EventBus] Error in "${event}" handler:`, e); }
    });
  },

  /** اشتراك لمرة واحدة */
  once(event, callback) {
    const unsub = this.on(event, data => {
      callback(data);
      unsub();
    });
  },
};
