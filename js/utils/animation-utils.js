/**
 * animation-utils.js v10.0 — High-Performance
 * ⚡ transform + opacity فقط — لا layout properties
 * ⚡ will-change أثناء الحركة، يُزال بعدها
 * ⚡ 60fps ثابت بـ requestAnimationFrame
 */

/**
 * animateNumber — يحرك رقم من from إلى to بسلاسة
 */
export function animateNumber(elem, from, to, durationMs = 400) {
  if (!elem || from === to) {
    if (elem) elem.textContent = to;
    return;
  }

  const start = performance.now();
  const diff  = to - from;

  function step(now) {
    const elapsed  = now - start;
    const progress = Math.min(elapsed / durationMs, 1);
    const eased    = 1 - Math.pow(1 - progress, 3);
    elem.textContent = Math.round(from + diff * eased);
    if (progress < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

/**
 * fadeIn — يظهر عنصر بـ opacity + transform فقط (لا reflow)
 * ⚡ will-change يُضاف أثناء الحركة ويُزال بعدها
 */
export function fadeIn(elem, durationMs = 300) {
  if (!elem) return;
  elem.style.willChange = 'opacity, transform';
  elem.style.opacity    = '0';
  elem.style.transform  = 'translateY(8px)';
  elem.style.transition = `opacity ${durationMs}ms ease, transform ${durationMs}ms ease`;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      elem.style.opacity   = '1';
      elem.style.transform = 'translateY(0)';
      setTimeout(() => {
        elem.style.willChange  = 'auto';
        elem.style.transition  = '';
      }, durationMs + 50);
    });
  });
}

/**
 * fadeOut — يخفي عنصر بـ opacity + transform فقط
 */
export function fadeOut(elem, durationMs = 300) {
  if (!elem) return Promise.resolve();
  return new Promise(resolve => {
    elem.style.willChange = 'opacity, transform';
    elem.style.transition = `opacity ${durationMs}ms ease, transform ${durationMs}ms ease`;

    requestAnimationFrame(() => {
      elem.style.opacity   = '0';
      elem.style.transform = 'translateY(8px)';
    });

    setTimeout(() => {
      elem.style.willChange = 'auto';
      elem.style.transition = '';
      resolve();
    }, durationMs + 50);
  });
}

/**
 * pulse — تأثير نبض خفيف بـ transform فقط
 */
export function pulse(elem) {
  if (!elem) return;
  elem.style.willChange = 'transform';
  elem.style.transition = 'transform 0.15s ease';
  elem.style.transform  = 'scale(1.05)';
  setTimeout(() => {
    elem.style.transform = 'scale(1)';
    setTimeout(() => {
      elem.style.willChange = 'auto';
      elem.style.transition = '';
    }, 200);
  }, 150);
}

/**
 * إظهار رقم النقاط يطير للأعلى
 * @param {number} points - عدد النقاط
 * @param {Element|null} anchor - العنصر المرجعي (اختياري)
 */
export function floatPoints(points, anchor = null) {
  const el = document.createElement('div');
  el.className = 'points-float';
  el.textContent = `+${points} ✨`;

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (anchor) {
    const rect = anchor.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top;
  }

  el.style.cssText = `left:${x}px; top:${y}px; transform:translateX(-50%);`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}
