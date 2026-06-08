/**
 * performance.js v10.0 — High-Performance Device Detection
 * ⚡ يكشف الأجهزة الضعيفة ويضبط الأداء مسبقاً
 * ⚡ Long Task detection
 * ⚡ Loading indicator عند العمليات > 100ms
 */

/** هل الجهاز ضعيف؟ */
export function isLowEndDevice() {
  const cpuCores = navigator.hardwareConcurrency || 2;
  const memory   = navigator.deviceMemory || 4;
  const slowNet  = navigator.connection?.saveData ||
                   ['slow-2g','2g'].includes(navigator.connection?.effectiveType);
  return cpuCores <= 2 || memory <= 1 || slowNet;
}

/** هل يُفضّل المستخدم تقليل الحركة؟ */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** عدد الجسيمات بناءً على الجهاز */
export function getParticleCount() {
  if (isLowEndDevice() || prefersReducedMotion()) return 0;
  return 25;
}

/**
 * ✅ تشغيل عملية مع إظهار loading إذا تجاوزت 100ms
 * @param {Function} task — العملية المراد تشغيلها
 * @param {string} [label] — نص loading (اختياري)
 */
export async function runWithLoader(task, label = '...') {
  let loaderEl = null;
  const timer = setTimeout(() => {
    loaderEl = document.createElement('div');
    loaderEl.style.cssText = `
      position:fixed;bottom:1rem;left:50%;transform:translateX(-50%);
      background:rgba(13,17,24,.9);color:#E8C87A;
      padding:.5rem 1.2rem;border-radius:8px;font-size:.85rem;
      z-index:99999;pointer-events:none;
    `;
    loaderEl.textContent = label;
    document.body.appendChild(loaderEl);
  }, 100);

  try {
    return await task();
  } finally {
    clearTimeout(timer);
    loaderEl?.remove();
  }
}

/**
 * ✅ مراقبة Long Tasks (> 50ms) في الـ development
 */
export function observeLongTasks() {
  if (!('PerformanceObserver' in window)) return;
  try {
    const obs = new PerformanceObserver(list => {
      list.getEntries().forEach(entry => {
        if (entry.duration > 50) {
          console.warn(`[Perf] Long Task: ${entry.duration.toFixed(1)}ms`);
        }
      });
    });
    obs.observe({ entryTypes: ['longtask'] });
  } catch {
    // longtask not supported in all browsers
  }
}

/**
 * ✅ تطبيق إعدادات الأداء تلقائيًا عند بدء التطبيق
 * يوقف الجسيمات والتأثيرات الثقيلة على الأجهزة الضعيفة
 */
export function applyPerformanceOptimizations() {
  const low     = isLowEndDevice();
  const reduced = prefersReducedMotion();

  if (low || reduced) {
    // إيقاف CSS animations الثقيلة
    document.documentElement.classList.add('reduced-motion');

    // إيقاف الـ particles canvas
    const canvas = document.getElementById('particles-canvas');
    if (canvas) canvas.style.display = 'none';

    // إضافة CSS rule لتعطيل الانتقالات غير الضرورية
    const style = document.createElement('style');
    style.textContent = `
      .reduced-motion .orb,
      .reduced-motion .orb-1,
      .reduced-motion .orb-2,
      .reduced-motion .orb-3 { animation: none !important; opacity: 0.3 !important; }
      .reduced-motion * { animation-duration: 0.01ms !important; }
    `;
    document.head.appendChild(style);
  }
}
