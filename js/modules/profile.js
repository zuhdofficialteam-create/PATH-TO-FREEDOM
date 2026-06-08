/**
 * profile.js — وحدة الملف الشخصي v8.0
 * تعرض: الحالة، الخريطة، المعلومات الشخصية، الشارات، الإحصاء
 * + شبكة الـ30 يوم المصغّرة + handle + المدونة
 */
import { StateManager } from '../core/state-manager.js';
import { EventBus }     from '../core/event-bus.js';
import { EVENTS }       from '../core/config.js';
import { i18n }         from './i18n.js';
import { getStreak }    from './grid30-module.js';
import { $ }            from '../utils/dom-utils.js';

/* ======= ثوابت المستويات ======= */
const LEVELS = [
  { min: 0,   name: 'مبتدئ',   icon: '🌱' },
  { min: 50,  name: 'مدرك',    icon: '👁' },
  { min: 150, name: 'مجاهد',   icon: '⚔️' },
  { min: 300, name: 'ثابت',    icon: '🏔' },
  { min: 500, name: 'محرر',    icon: '🦅' },
  { min: 800, name: 'قائد',    icon: '🌟' },
];

const BADGES_META = [
  { id: 'first_step',   icon: '🚀', name: 'الخطوة الأولى' },
  { id: 'explorer',     icon: '🗺', name: 'المستكشف'      },
  { id: 'week_warrior', icon: '🔥', name: 'محارب الأسبوع' },
  { id: 'half_way',     icon: '⭐', name: 'منتصف الطريق'  },
  { id: 'champion',     icon: '🏆', name: 'البطل'         },
  { id: 'habit_master', icon: '💎', name: 'سيد العادة'    },
];

/* ======= مساعدات ======= */
function _getCurrentLevelIdx(xp) {
  let idx = 0;
  LEVELS.forEach((l, i) => { if (xp >= l.min) idx = i; });
  return idx;
}
function _getNextLevelXP(idx) { return LEVELS[idx + 1]?.min ?? null; }
function _setText(id, val)    { const el = $(id); if (el) el.textContent = val; }

function _setTags(id, arr) {
  const el = $(id);
  if (!el) return;
  if (!arr?.length) { el.textContent = '—'; return; }
  const frag = document.createDocumentFragment();
  arr.forEach(tag => {
    const span = document.createElement('span');
    span.className   = 'profile-tag';
    span.textContent = tag;
    frag.appendChild(span);
  });
  while(el.firstChild) el.removeChild(el.firstChild);
  el.appendChild(frag);
}

/* ======= شبكة الـ30 يوم المصغّرة ======= */
function _renderMiniGrid() {
  const container = $('profile-mini-grid');
  if (!container) return;

  const s   = StateManager.get();
  const now = new Date();

  while(container.firstChild) container.removeChild(container.firstChild);
  const frag = document.createDocumentFragment();

  for (let i = 0; i < 30; i++) {
    const d    = new Date(now);
    d.setDate(now.getDate() - 29 + i);
    const key  = d.toISOString().split('T')[0];
    const done = !!(s.thirtyDays?.[key]);

    const cell       = document.createElement('div');
    cell.className   = `mini-day-cell${done ? ' done' : ''}`;
    cell.textContent = done ? '✓' : (i + 1);
    cell.title       = key;
    frag.appendChild(cell);
  }
  container.appendChild(frag);
}

/* ======= رسم الخريطة المصغّرة ======= */
function _drawMiniMap() {
  const canvas = document.getElementById('profile-map-canvas');
  if (!canvas) return;

  const s  = StateManager.get();
  const W  = canvas.offsetWidth  || 600;
  const H  = canvas.offsetHeight || 250;
  canvas.width  = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const style   = getComputedStyle(document.documentElement);
  const gold    = style.getPropertyValue('--gold').trim()           || '#C9A84C';
  const teal    = style.getPropertyValue('--teal').trim()           || '#2ABFA3';
  const bgCard  = style.getPropertyValue('--bg-card').trim()        || '#0D1118';
  const border  = style.getPropertyValue('--border').trim()         || 'rgba(201,168,76,0.18)';
  const textSec = style.getPropertyValue('--text-secondary').trim() || '#9A9285';

  ctx.fillStyle = bgCard;
  ctx.fillRect(0, 0, W, H);

  /* شبكة خفيفة */
  ctx.strokeStyle = border;
  ctx.lineWidth   = 0.5;
  for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  const timeTags  = s.timeTriggers  || [];
  const placeTags = s.placeTriggers || [];
  const allTags   = [...timeTags, ...placeTags];
  const nodeR     = 22;
  const cx        = W / 2;
  const cy        = H / 2;
  const radius    = Math.min(W, H) * 0.34;

  if (allTags.length > 1) {
    const positions = allTags.map((_, i) => {
      const angle = (2 * Math.PI * i) / allTags.length - Math.PI / 2;
      return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
    });

    /* خطوط للمركز */
    ctx.strokeStyle = `${teal}44`;
    ctx.lineWidth   = 1;
    positions.forEach(pos => {
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(pos.x, pos.y); ctx.stroke();
    });

    /* خطوط بين العقد */
    positions.forEach((pos, i) => {
      const next = positions[(i + 1) % positions.length];
      ctx.beginPath(); ctx.moveTo(pos.x, pos.y); ctx.lineTo(next.x, next.y); ctx.stroke();
    });
  }

  /* عقدة المستخدم المركزية */
  ctx.beginPath(); ctx.arc(cx, cy, nodeR + 4, 0, Math.PI * 2);
  ctx.strokeStyle = gold; ctx.lineWidth = 2; ctx.stroke();

  const avatarUrl = StateManager.getPhotoUrl();
  if (avatarUrl) {
    const img = new Image();
    img.onload = () => {
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, nodeR, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(img, cx - nodeR, cy - nodeR, nodeR * 2, nodeR * 2);
      ctx.restore();
    };
    img.src = avatarUrl;
  } else {
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.arc(cx, cy, nodeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.font = `${nodeR}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🧑', cx, cy + 2);
  }

  ctx.fillStyle    = gold; ctx.font = '700 11px Cairo,sans-serif';
  ctx.textAlign    = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(s.userName || 'أنت', cx, cy + nodeR + 8);

  /* عقد المحفزات */
  allTags.forEach((tag, i) => {
    const angle = (2 * Math.PI * i) / allTags.length - Math.PI / 2;
    const nx    = cx + radius * Math.cos(angle);
    const ny    = cy + radius * Math.sin(angle);
    const color = i < timeTags.length ? gold : teal;

    ctx.save();
    ctx.beginPath(); ctx.arc(nx, ny, 16, 0, Math.PI * 2);
    ctx.fillStyle   = `${color}22`; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle    = textSec; ctx.font = '500 9px Cairo,sans-serif';
    ctx.textAlign    = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tag.length > 7 ? tag.substring(0, 6) + '…' : tag, nx, ny);
    ctx.restore();
  });

  if (allTags.length === 0) {
    ctx.fillStyle    = textSec; ctx.font = '400 13px Cairo,sans-serif';
    ctx.textAlign    = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('أضف محفزاتك في صفحة ٢', W / 2, H / 2);
  }
}

/* ======= الشارات ======= */
function _renderProfileBadges(s) {
  const grid = $('profile-badges-grid');
  if (!grid) return;

  const unlocked = s.unlockedBadges || [];
  if (unlocked.length === 0) {
    const emptyP = document.createElement('p');
    emptyP.className = 'profile-empty-msg';
    emptyP.textContent = i18n.t('profile_no_badges');
    while(grid.firstChild) grid.removeChild(grid.firstChild);
    grid.appendChild(emptyP);
    return;
  }

  const frag = document.createDocumentFragment();
  BADGES_META.forEach(meta => {
    const earned = unlocked.includes(meta.id);
    const div    = document.createElement('div');
    div.className = `profile-badge-item${earned ? '' : ' profile-badge-locked'}`;
    div.title     = meta.name[i18n.lang] || meta.name.ar;
    const iconSpan = document.createElement('span');
    iconSpan.className = 'profile-badge-icon';
    iconSpan.textContent = meta.icon;
    const nameSpan = document.createElement('span');
    nameSpan.className = 'profile-badge-name';
    nameSpan.textContent = meta.name[i18n.lang] || meta.name.ar;
    div.append(iconSpan, nameSpan);
    frag.appendChild(div);
  });
  while(grid.firstChild) grid.removeChild(grid.firstChild);
  grid.appendChild(frag);
}

/* ======= تحديث عرض الصورة ======= */
function _updateAvatarDisplay() {
  const wrapEl   = $('profile-avatar-wrap');
  const emojiEl  = $('profile-avatar-emoji');
  const ctrlEl   = $('ctrl-avatar-img');
  const photoUrl = StateManager.getPhotoUrl();

  if (photoUrl) {
    if (wrapEl && !wrapEl.querySelector('.profile-avatar-img')) {
      if (emojiEl) emojiEl.style.display = 'none';
      const img     = document.createElement('img');
      img.src       = photoUrl;
      img.alt       = 'avatar';
      img.className = 'profile-avatar-img';
      const overlay = wrapEl.querySelector('.profile-avatar-overlay');
      wrapEl.insertBefore(img, overlay);
    }
    if (ctrlEl) {
      while(ctrlEl.firstChild) ctrlEl.removeChild(ctrlEl.firstChild);
      const imgSmall    = document.createElement('img');
      imgSmall.src      = photoUrl;
      imgSmall.alt      = '';
      imgSmall.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;';
      ctrlEl.appendChild(imgSmall);
    }
  } else {
    if (emojiEl) { emojiEl.style.display = ''; emojiEl.textContent = '🧑'; }
    if (ctrlEl)  ctrlEl.textContent = '👤';
  }
}

/* ======= renderProfile الرئيسي ======= */
export function renderProfile() {
  const s      = StateManager.get();
  const xp     = s.xp || 0;
  const lvlIdx = _getCurrentLevelIdx(xp);
  const lvl    = LEVELS[lvlIdx];
  const nextXP = _getNextLevelXP(lvlIdx);
  const pct    = nextXP ? Math.min((xp / nextXP) * 100, 100) : 100;
  const streak = getStreak();
  /* الاسم + handle */
  _setText('profile-name-display', s.userName || '— مسافر —');

  const handleEl = $('profile-handle-display');
  if (handleEl) {
    if (s.userHandle) {
      handleEl.textContent  = s.userHandle.startsWith('@') ? s.userHandle : `@${s.userHandle}`;
      handleEl.style.display = '';
    } else {
      handleEl.style.display = 'none';
    }
  }

  /* المستوى */
  _setText('profile-level-badge', `${lvl.icon} ${lvl.name}`);

  /* تاريخ البداية */
  const joinTxt = s.startDate
    ? new Date(s.startDate).toLocaleDateString('ar-SA')
    : 'لم تحدد بعد';
  _setText('profile-join-date', '📅 بدأت: ' + joinTxt);
  _setText('pinfo-start-date',    joinTxt);

  /* إحصاء */
  _setText('pstat-points', s.totalPoints || 0);
  _setText('pstat-streak', streak);
  _setText('pstat-pages',  `${new Set(s.completedPages).size}/9`);
  _setText('pstat-days',   Object.values(s.thirtyDays || {}).filter(Boolean).length);

  /* XP bar */
  _setText('pstat-xp-label', `${xp} XP`);
  _setText('pstat-xp-next',
    nextXP
      ? `المستوى التالي: ${nextXP}`
      : 'أعلى مستوى! 🎉'
  );
  const xpFill = $('pstat-xp-fill');
  if (xpFill) setTimeout(() => { xpFill.style.width = `${pct}%`; }, 100);

  /* معلومات شخصية */
  _setText('pinfo-reason',  s.userReason || '—');
  _setText('pinfo-keyword', s.keyword    || '—');
  _setText('pinfo-warn',    s.warnSign   || '—');

  /* محفزات */
  _setTags('ptriggers-time',  s.timeTriggers  || []);
  _setTags('ptriggers-place', s.placeTriggers || []);

  /* صورة */
  _updateAvatarDisplay();

  /* شارات */
  _renderProfileBadges(s);

  /* شبكة الـ30 يوم */
  _renderMiniGrid();

  /* خريطة المحفزات */
  setTimeout(_drawMiniMap, 60);
}

/* ======= تهيئة الوحدة ======= */
export function initProfile() {
  $('btn-profile')?.addEventListener('click', openProfile);
  $('btn-profile-back')?.addEventListener('click', closeProfile);

  // ✅ FIX: اقرأ الحالة الكاملة من StateManager.get() — لا من payload الـ event
  EventBus.on(EVENTS.STATE_CHANGED, () => {
    _updateAvatarDisplay();
    const pn = $('profile-name-display');
    // تحديث الاسم من الحالة الكاملة
    const currentState = StateManager.get();
    if (pn) _setText('profile-name-display', currentState.userName || '— مسافر —');
    // تحديث التاريخ فوراً عند تغييره
    const profileDate = $('profile-join-date');
    const pinfoDate   = $('pinfo-start-date');
    if (currentState.startDate) {
      const formatted = new Date(currentState.startDate).toLocaleDateString('ar-SA');
      if (profileDate) profileDate.textContent = '📅 بدأت: ' + formatted;
      if (pinfoDate)   pinfoDate.textContent   = formatted;
    }
  });

  // ✅ مزامنة الصورة عبر EventBus — بدون ربط مباشر بين الموديولات
  EventBus.on('photo:updated', ({ url }) => {
    if (_isProfileOpen()) {
      _updateAvatarDisplay();
      setTimeout(_drawMiniMap, 80); // إعادة رسم الخريطة بالصورة الجديدة
    }
  });
  EventBus.on(EVENTS.LANG_CHANGED,  () => { if (_isProfileOpen()) renderProfile(); });
  EventBus.on(EVENTS.THEME_CHANGED, () => { if (_isProfileOpen()) setTimeout(_drawMiniMap, 80); });

  _updateAvatarDisplay();
}

function _isProfileOpen() {
  return $('page-profile')?.classList.contains('active');
}

export function openProfile() {
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  $('page-profile')?.classList.add('active');
  document.querySelectorAll('[data-page]').forEach(l => l.classList.remove('active'));
  $('sidebar')?.classList.remove('open');
  $('overlay')?.classList.remove('visible');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  renderProfile();

  /* تحميل المدونة والمتابعة */
  import('./blog-module.js').then(({ renderBlog, renderDailyFollowUp }) => {
    renderBlog('profile-blog-entries');
    renderDailyFollowUp('profile-daily-entries');
  });
}

export function closeProfile() {
  const currentPage = StateManager.get().currentPage || 1;
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.getElementById(`page-${currentPage}`)?.classList.add('active');
  document.querySelectorAll('[data-page]').forEach(l => {
    l.classList.toggle('active', Number(l.dataset.page) === currentPage);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ======= إضافات v9.0 — استيراد/تصدير المدونة واليوميات والمحفزات ======= */

/**
 * تصدير المدونة الشخصية كـ JSON
 */
export function exportBlog() {
  const s       = StateManager.get();
  const entries = s.blogEntries || [];
  if (!entries.length) {
    import('../core/event-bus.js').then(({ EventBus }) => {
      import('../core/config.js').then(({ EVENTS }) => {
        EventBus.emit(EVENTS.TOAST, 'لا توجد تدوينات للتصدير');
      });
    });
    return;
  }
  _downloadJSON({ blogEntries: entries, exportedAt: new Date().toISOString() }, 'masar-blog');
}

/**
 * استيراد المدونة الشخصية من JSON
 */
export async function importBlog() {
  return new Promise((resolve, reject) => {
    const input  = document.createElement('input');
    input.type   = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return reject(new Error('Cancelled'));
      if (!file.name.endsWith('.json') && !file.type.includes('json')) {
        return reject(new Error('NotJSON'));
      }
      try {
        const text   = await file.text();
        const parsed = JSON.parse(text);
        const entries = parsed.blogEntries || (Array.isArray(parsed) ? parsed : null);
        if (!entries) throw new Error('invalid');
        const s = StateManager.get();
        s.blogEntries = [...entries, ...(s.blogEntries || [])].slice(0, 100);
        StateManager.touch();
        StateManager.flush();
        resolve(entries.length);
      } catch { reject(new Error('invalid')); }
    };
    input.click();
  });
}

/**
 * تصدير اليوميات كـ JSON
 */
export function exportDailyFollowUp() {
  const s     = StateManager.get();
  const daily = s.dailyFollowUp || {};
  if (!Object.keys(daily).length) {
    import('../core/event-bus.js').then(({ EventBus }) => {
      import('../core/config.js').then(({ EVENTS }) => {
        EventBus.emit(EVENTS.TOAST, 'لا توجد يوميات للتصدير');
      });
    });
    return;
  }
  _downloadJSON({ dailyFollowUp: daily, exportedAt: new Date().toISOString() }, 'masar-daily');
}

/**
 * استيراد اليوميات من JSON
 */
export async function importDailyFollowUp() {
  return new Promise((resolve, reject) => {
    const input  = document.createElement('input');
    input.type   = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return reject(new Error('Cancelled'));
      if (!file.name.endsWith('.json') && !file.type.includes('json')) {
        return reject(new Error('NotJSON'));
      }
      try {
        const text   = await file.text();
        const parsed = JSON.parse(text);
        const daily  = parsed.dailyFollowUp || (typeof parsed === 'object' ? parsed : null);
        if (!daily) throw new Error('invalid');
        const s = StateManager.get();
        s.dailyFollowUp = { ...(s.dailyFollowUp || {}), ...daily };
        StateManager.touch();
        StateManager.flush();
        resolve(Object.keys(daily).length);
      } catch { reject(new Error('invalid')); }
    };
    input.click();
  });
}

/**
 * تصدير خريطة المحفزات كـ JSON
 */
export function exportTriggers() {
  const s = StateManager.get();
  const triggers = {
    timeTriggers:  s.timeTriggers  || [],
    placeTriggers: s.placeTriggers || [],
    exportedAt: new Date().toISOString(),
  };
  _downloadJSON(triggers, 'masar-triggers');
}

/**
 * استيراد خريطة المحفزات من JSON
 */
export async function importTriggers() {
  return new Promise((resolve, reject) => {
    const input  = document.createElement('input');
    input.type   = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return reject(new Error('Cancelled'));
      if (!file.name.endsWith('.json') && !file.type.includes('json')) {
        return reject(new Error('NotJSON'));
      }
      try {
        const text    = await file.text();
        const parsed  = JSON.parse(text);
        const time    = parsed.timeTriggers;
        const place   = parsed.placeTriggers;
        if (!Array.isArray(time) && !Array.isArray(place)) throw new Error('invalid');
        const s = StateManager.get();
        if (Array.isArray(time))  s.timeTriggers  = time;
        if (Array.isArray(place)) s.placeTriggers = place;
        StateManager.touch();
        StateManager.flush();
        resolve({ time: time?.length || 0, place: place?.length || 0 });
      } catch { reject(new Error('invalid')); }
    };
    input.click();
  });
}

/**
 * تحميل خريطة المحفزات بجودة عالية (حتى 4x)
 */
export function downloadMapHD(scale = 3) {
  const canvas = document.getElementById('profile-map-canvas');
  if (!canvas) return;

  const W = canvas.width  * scale;
  const H = canvas.height * scale;

  const hdCanvas = document.createElement('canvas');
  hdCanvas.width  = W;
  hdCanvas.height = H;

  const ctx = hdCanvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.drawImage(canvas, 0, 0);

  hdCanvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a   = document.createElement('a');
    a.href     = url;
    a.download = `masar-triggers-map-${new Date().toISOString().split('T')[0]}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }, 'image/png', 1.0);
}

function _downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `${filename}-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
