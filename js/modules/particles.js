/**
 * particles.js v10.0 — High-Performance
 * ⚡ IntersectionObserver: إيقاف الأنيميشن عند الاختفاء
 * ⚡ إيقاف عند document hidden (توفير البطارية)
 * ⚡ إيقاف على الأجهزة الضعيفة
 */
import { getParticleCount } from '../utils/performance.js';
import { $ } from '../utils/dom-utils.js';

export function initParticles() {
  const canvas = $('particles-canvas');
  if (!canvas) return;

  const count = getParticleCount();
  if (count === 0) {
    canvas.style.display = 'none';
    return;
  }

  const ctx = canvas.getContext('2d');
  let animId  = null;
  let running = false;

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();

  const particles = Array.from({ length: count }, () => ({
    x:     Math.random() * canvas.width,
    y:     Math.random() * canvas.height,
    r:     Math.random() * 1.2 + 0.3,
    dx:    (Math.random() - 0.5) * 0.25,
    dy:    -Math.random() * 0.3 - 0.07,
    alpha: Math.random() * 0.3 + 0.05,
    color: Math.random() > 0.5 ? '#C9A84C' : '#2ABFA3',
  }));

  function animate() {
    if (!running) return;
    animId = requestAnimationFrame(animate);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle   = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.fill();

      p.x += p.dx;
      p.y += p.dy;
      if (p.y < -5)                p.y = canvas.height + 5, p.x = Math.random() * canvas.width;
      if (p.x < -5)                p.x = canvas.width + 5;
      if (p.x > canvas.width + 5) p.x = -5;
    });
    ctx.globalAlpha = 1;
  }

  function start() {
    if (running) return;
    running = true;
    animate();
  }

  function stop() {
    running = false;
    cancelAnimationFrame(animId);
  }

  // ✅ IntersectionObserver: إيقاف الرسم عند خروج الـ canvas من الشاشة
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) { start(); }
    else { stop(); }
  }, { threshold: 0 });
  observer.observe(canvas);

  // ✅ إيقاف عند document hidden (توفير البطارية)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
    else start();
  }, { passive: true });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 250);
  }, { passive: true });

  start();
}
