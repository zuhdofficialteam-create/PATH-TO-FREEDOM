/**
 * checklists.js — قوائم التحصين (مع حفظ الحالة)
 */
import { StateManager } from '../core/state-manager.js';
import { EventBus }     from '../core/event-bus.js';
import { EVENTS }       from '../core/config.js';
import { el, empty, $ } from '../utils/dom-utils.js';
import { i18n }         from './i18n.js';

const ITEMS = {
  phone: {
    ar: [
      'حذف تطبيقات المحفزات من الشاشة الرئيسية',
      'تفعيل وضع الرمادي (Grayscale) على الشاشة',
      'ضبط حدود الاستخدام على التطبيقات الإشكالية',
      'وضع الهاتف في غرفة أخرى بعد العشاء',
      'تعطيل الإشعارات غير الضرورية',
      'تفعيل وضع عدم الإزعاج ليلاً',
      'استخدام ساعة منبه عادية بدل الهاتف',
    ],
    en: [
      'Delete trigger apps from home screen',
      'Enable Grayscale mode on screen',
      'Set app usage limits for problematic apps',
      'Leave phone in another room after dinner',
      'Disable unnecessary notifications',
      'Enable Do Not Disturb at night',
      'Use a regular alarm clock instead of phone',
    ],
  },
  space: {
    ar: [
      'تحديد "منطقة خالية من الشاشات" في المنزل',
      'إبقاء باب الغرفة مفتوحاً وقت الخطر',
      'وضع مذكّر بصري (آية أو هدف) في مكان واضح',
      'ترتيب مكان الجلوس لأنشطة إيجابية فقط',
      'إزالة مثيرات السلوك من محيطك المباشر',
    ],
    en: [
      'Designate a "screen-free zone" at home',
      'Keep room door open during danger times',
      'Place a visual reminder (verse or goal) in a visible spot',
      'Arrange seating for positive activities only',
      'Remove behavior triggers from your direct environment',
    ],
  },
};

function buildChecklist(containerId, category) {
  const container = $(containerId);
  if (!container) return;

  const s     = StateManager.get();
  const items = ITEMS[category][i18n.lang] || ITEMS[category].ar;
  const frag  = document.createDocumentFragment();

  items.forEach((text, idx) => {
    const stateKey = `${category}-${idx}`;
    const checked  = !!s.checklistState[stateKey];

    const item = el('div', { className: `check-item${checked ? ' done' : ''}` });
    const box  = el('div', { className: `check-box${checked ? ' checked' : ''}` });
    const txt  = el('div', { className: 'check-text' }, text); // textContent آمن

    item.appendChild(box);
    item.appendChild(txt);

    item.addEventListener('click', () => {
      const wasChecked = box.classList.contains('checked');
      box.classList.toggle('checked', !wasChecked);
      item.classList.toggle('done', !wasChecked);

      s.checklistState[stateKey] = !wasChecked;
      StateManager.touch();

      if (!wasChecked) {
        EventBus.emit(EVENTS.XP_ADDED, 5);
        EventBus.emit(EVENTS.TOAST, true ? '✓ تم — +٥ نقاط' : '✓ Done — +5 pts');
      }
      StateManager.flush();
    });

    frag.appendChild(item);
  });

  empty(container);
  container.appendChild(frag);
}

export function buildChecklists() {
  buildChecklist('phone-checks', 'phone');
  buildChecklist('space-checks', 'space');
}
