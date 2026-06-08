/**
 * throttle.js — throttle و debounce
 */

/** throttle: يُنفذ مرة كل delay مللي ثانية على الأقل */
export function throttle(fn, delay) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= delay) {
      last = now;
      fn.apply(this, args);
    }
  };
}

/** debounce: ينتظر صمت delay ثم ينفذ */
export function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/** requestIdleCallback مع fallback */
export function whenIdle(fn, timeout = 2000) {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(fn, { timeout });
  } else {
    setTimeout(fn, 0);
  }
}
