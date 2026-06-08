/**
 * main.js — نقطة الدخول الخفيفة v10.0
 * ⚡ يحمّل فقط: Auth + Lock Screen UI
 * ⚡ كل شيء آخر يُحمَّل بـ dynamic import() بعد فتح القفل
 * ⚡ حجم هذا الملف + Auth = أقل من 50KB
 */

import {
  initAuth, initLockScreenUI, isLocked,
  AUTH_EVENTS,
} from './core/auth-service.js';
import { EventBus } from './core/event-bus.js';
import { applyPerformanceOptimizations } from './utils/performance.js';

async function bootstrap() {
  // ٠. تطبيق تحسينات الأداء فورًا — قبل أي شيء آخر
  applyPerformanceOptimizations();

  // ١. Auth أولاً — سريع جداً (قراءة localStorage فقط)
  const authState = await initAuth();

  // ٢. إظهار Lock Screen UI
  initLockScreenUI();

  // ٣. إذا مقفول: انتظر فتح القفل، ثم حمّل app-core بـ dynamic import
  if (authState.isLocked) {
    await _waitForUnlock();
  }

  // ٤. ✅ Code Splitting الحقيقي — app-core يُحمَّل فقط هنا
  const { initApp } = await import('./app-core.js');
  await initApp();
}

function _waitForUnlock() {
  return new Promise(resolve => {
    if (!isLocked()) { resolve(); return; }
    const unsub = EventBus.on(AUTH_EVENTS.UNLOCKED, () => { unsub(); resolve(); });
  });
}

document.addEventListener('DOMContentLoaded', bootstrap);
