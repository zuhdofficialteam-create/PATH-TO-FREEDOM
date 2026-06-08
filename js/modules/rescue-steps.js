/**
 * rescue-steps.js — بروتوكول الإنقاذ الطارئ
 */
import { el, empty, $ } from '../utils/dom-utils.js';
import { i18n }          from './i18n.js';

const STEPS = {
  ar: [
    { num: '١', title: 'توقف',           desc: 'لا تستمر — القطيعة الآن أهم من أي شيء' },
    { num: '٢', title: 'استغفر',         desc: 'قل "رب اغفر لي" — الآن. لا تنتظر أن تشعر بالاستحقاق' },
    { num: '٣', title: 'لا تحاكم نفسك', desc: 'لا "أنا فاشل" — بل "هذا اختبار وسأعود"' },
    { num: '٤', title: 'حلّل',           desc: 'ما الذي أوصلك هنا؟ ستسد الثغرة الآن' },
    { num: '٥', title: 'ابدأ اليوم',     desc: 'لا تنتظر يوم الاثنين — ابدأ من الصلاة القادمة' },
  ],
  en: [
    { num: '1', title: 'Stop',             desc: "Don't continue — breaking off now is more important than anything" },
    { num: '2', title: 'Seek Forgiveness', desc: "Say 'Lord forgive me' — right now. Don't wait to feel worthy" },
    { num: '3', title: "Don't Self-Judge", desc: "Not 'I'm a failure' — but 'This is a test and I will return'" },
    { num: '4', title: 'Analyze',          desc: 'What brought you here? You will close that gap now' },
    { num: '5', title: 'Start Today',      desc: "Don't wait for Monday — start from the next prayer" },
  ],
};

export function buildRescueSteps() {
  const container = $('rescue-steps');
  if (!container) return;

  const steps = STEPS[i18n.lang] || STEPS.ar;
  const frag  = document.createDocumentFragment();

  steps.forEach((step, i) => {
    const item    = el('div', { className: 'step-item' });
    item.style.animationDelay = `${i * 0.1}s`;

    const numEl   = el('div', { className: 'step-num' },   step.num);
    const content = el('div', { className: 'step-content' });
    const title   = el('div', { className: 'step-title' }, step.title);
    const desc    = el('div', { className: 'step-desc'  }, step.desc);

    content.appendChild(title);
    content.appendChild(desc);

    // عداد تنفس للخطوة الأولى فقط
    if (i === 0) {
      const breathBtn = el('div', { className: 'rescue-breath-timer', role: 'button', tabindex: '0' });
      breathBtn.innerHTML = '<span>🫁</span> تنفس ببطء — <span class="breath-count" id="breath-count">4</span> ثانية';

      let timer = null;
      let count = 0;
      const phases = [
        { label: 'استنشق', seconds: 4 },
        { label: 'أمسك', seconds: 4 },
        { label: 'أخرج', seconds: 4 },
      ];
      let phaseIdx = 0;

      const startBreath = () => {
        if (timer) { clearInterval(timer); timer = null; breathBtn.classList.remove('active'); breathBtn.innerHTML = '<span>🫁</span> تنفس ببطء — <span class="breath-count" id="breath-count">4</span> ثانية'; return; }
        breathBtn.classList.add('active');
        let ph = phases[phaseIdx % phases.length];
        count = ph.seconds;
        breathBtn.innerHTML = `<span>🌬️</span> ${ph.label}… <span class="breath-count">${count}</span>`;
        timer = setInterval(() => {
          count--;
          if (count <= 0) {
            phaseIdx++;
            ph = phases[phaseIdx % phases.length];
            count = ph.seconds;
          }
          breathBtn.innerHTML = `<span>🌬️</span> ${ph.label}… <span class="breath-count">${count}</span>`;
        }, 1000);
      };
      breathBtn.addEventListener('click', startBreath);
      breathBtn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') startBreath(); });
      content.appendChild(breathBtn);
    }

    item.appendChild(numEl);
    item.appendChild(content);
    frag.appendChild(item);
  });

  empty(container);
  container.appendChild(frag);
}
