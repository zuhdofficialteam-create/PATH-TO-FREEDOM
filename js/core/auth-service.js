/**
 * @file auth-service.js
 * @description نظام المصادقة وقفل التطبيق – أداء مُحسَّن + إدارة كلمة المرور
 * @module AuthService
 * @version 9.2
 *
 * الميزات:
 *  - تعيين/إزالة كلمة المرور (PBKDF2 + SHA-256)
 *  - قفل/فتح مع session persistence (sessionStorage)
 *  - قفل تلقائي بعد IDLE_TIMEOUT_MS من عدم التفاعل
 *  - المفتاح المشتق (CryptoKey) يعيش في RAM فقط — لا يُخزَّن أبداً
 *  - أزرار مدمجة لحذف كلمة المرور (مع تأكيد)
 *  - واجهة متكيّفة: مستخدم جديد / مستخدم حالي
 *
 * تحسينات الأداء:
 *  - idleTimer يُنشأ مرة واحدة ويُعاد ضبطه فقط
 *  - فحص ربط المستمعات (listeners) لمنع الازدواجية
 */
import { secureRandomSalt, generateKeyFromPassword, sha256 } from './crypto-service.js';
import { EventBus } from './event-bus.js';

// ===== الثوابت =====
const AUTH_STORE_KEY   = 'masar_auth_meta';
const IDLE_TIMEOUT_MS  = 10 * 60 * 1000;    // 10 دقائق
const SESSION_KEY      = 'masar_session';

export const AUTH_EVENTS = {
  LOCKED:   'auth:locked',
  UNLOCKED: 'auth:unlocked',
  SET:      'auth:set',
};

// ===== الحالة الداخلية =====
let _isLocked      = true;
let _hasPassword   = false;
let _activeKey     = null;
let _idleTimer     = null;
let _authMeta      = null;
let _uiInitialized = false;   // ← منع ازدواج ربط المستمعات

// ===== التهيئة =====
export async function initAuth() {
  _authMeta    = _loadAuthMeta();
  _hasPassword = !!_authMeta;

  // ✅ تجاوز القفل مرة واحدة بعد استيراد الجلسة
  const importBypass = localStorage.getItem('masar_import_bypass') === '1';
  const skipLock     = localStorage.getItem('masar_skip_lock') === '1';
  if (importBypass || skipLock) {
    localStorage.removeItem('masar_import_bypass');
    localStorage.removeItem('masar_skip_lock');
    sessionStorage.setItem(SESSION_KEY, 'active');
  }

  if (!_hasPassword) {
    _isLocked = false;
  } else {
    const sessionActive = sessionStorage.getItem(SESSION_KEY) === 'active';
    _isLocked = !sessionActive;
  }

  if (!_isLocked) _startIdleTimer();

  return { hasPassword: _hasPassword, isLocked: _isLocked };
}

// ===== إدارة كلمة المرور =====
export async function setPassword(password) {
  if (!password || password.length < 4) throw new Error('Password too short');

  const salt    = secureRandomSalt();
  const saltB64 = _bufferToBase64(salt);
  const hashB64 = await sha256(password + saltB64);

  _authMeta = { saltB64, hashB64 };
  _saveAuthMeta(_authMeta);

  _activeKey   = await generateKeyFromPassword(password, salt);
  _hasPassword = true;
  _isLocked    = false;

  sessionStorage.setItem(SESSION_KEY, 'active');
  _startIdleTimer();

  EventBus.emit(AUTH_EVENTS.SET);
  return _activeKey;
}

export async function verifyPassword(password) {
  if (!_authMeta) return false;

  const { saltB64, hashB64 } = _authMeta;
  const inputHash = await sha256(password + saltB64);
  if (inputHash !== hashB64) return false;

  const salt   = _base64ToBuffer(saltB64);
  _activeKey   = await generateKeyFromPassword(password, salt);
  _isLocked    = false;

  sessionStorage.setItem(SESSION_KEY, 'active');
  _startIdleTimer();

  EventBus.emit(AUTH_EVENTS.UNLOCKED);
  return true;
}

export function removePassword() {
  localStorage.removeItem(AUTH_STORE_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  _authMeta    = null;
  _hasPassword = false;
  _isLocked    = false;
  _activeKey   = null;
  _clearIdleTimer();
}

// ===== قفل/فتح =====
export function lockApp() {
  _isLocked  = true;
  _activeKey = null;
  _clearIdleTimer();
  sessionStorage.removeItem(SESSION_KEY);
  EventBus.emit(AUTH_EVENTS.LOCKED);
  _showLockScreen();
}

export function unlockApp() {
  _isLocked = false;
  sessionStorage.setItem(SESSION_KEY, 'active');
  localStorage.setItem('masar_has_logged_in', '1'); // رفع علامة الزيارة الأولى
  _startIdleTimer();
  EventBus.emit(AUTH_EVENTS.UNLOCKED);
  _hideLockScreen();
}

// ===== Getters =====
export const getActiveKey  = () => _activeKey;
export const isLocked      = () => _isLocked;
export const hasPassword   = () => _hasPassword;

// ===== Idle Auto-Lock (مُحسَّن) =====
function _startIdleTimer() {
  _clearIdleTimer();

  const reset = () => {
    clearTimeout(_idleTimer);
    if (!_isLocked && _hasPassword) {
      _idleTimer = setTimeout(() => lockApp(), IDLE_TIMEOUT_MS);
    }
  };

  const events = ['mousemove', 'mousedown', 'keypress', 'touchstart', 'scroll', 'click'];
  events.forEach(evt => window.addEventListener(evt, reset, { passive: true }));

  reset();
}

function _clearIdleTimer() {
  clearTimeout(_idleTimer);
  _idleTimer = null;
}

// ===== Lock Screen DOM =====
function _showLockScreen() {
  const screen = document.getElementById('lock-screen');
  if (!screen) return;
  screen.removeAttribute('hidden');
  screen.setAttribute('aria-hidden', 'false');

  // تقليل الازدحام: إخفاء الأقسام الثانوية للزائر الأول
  const hasLoggedIn = localStorage.getItem('masar_has_logged_in');
  if (!hasLoggedIn) {
    screen.classList.add('first-visit');
  } else {
    screen.classList.remove('first-visit');
  }

  const input = document.getElementById('lock-password-input');
  if (input) {
    input.value = '';
    setTimeout(() => input.focus(), 100);
  }
}

function _hideLockScreen() {
  const screen = document.getElementById('lock-screen');
  if (!screen) return;
  screen.setAttribute('hidden', '');
  screen.setAttribute('aria-hidden', 'true');
}

// ===== Persistence =====
function _loadAuthMeta() {
  try {
    const raw = localStorage.getItem(AUTH_STORE_KEY);
    if (!raw) return null;
    const meta = JSON.parse(raw);
    if (!meta?.saltB64 || !meta?.hashB64) return null;
    return meta;
  } catch { return null; }
}

function _saveAuthMeta(meta) {
  localStorage.setItem(AUTH_STORE_KEY, JSON.stringify(meta));
}

// ===== Buffer helpers =====
function _bufferToBase64(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary  = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function _base64ToBuffer(b64) {
  const binary = atob(b64);
  const bytes  = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

// ======================================================================
//  اقتباسات يومية — تتغير كل يوم تلقائياً
// ======================================================================
const DAILY_QUOTES = [
  '﴿إِنَّ الَّذِينَ قَالُوا رَبُّنَا اللَّهُ ثُمَّ اسْتَقَامُوا تَتَنَزَّلُ عَلَيْهِمُ الْمَلَائِكَةُ﴾ — فصلت: ٣٠',
  '﴿وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا﴾ — الطلاق: ٢',
  '﴿وَاصْبِرْ فَإِنَّ اللَّهَ لَا يُضِيعُ أَجْرَ الْمُحْسِنِينَ﴾ — هود: ١١٥',
  '«الصَّبرُ نِصفُ الإيمانِ» — رواه البيهقي',
  '﴿إِنَّ مَعَ الْعُسْرِ يُسْرًا﴾ — الشرح: ٦',
  '«مَن تَرَكَ شيئاً للهِ عَوَّضَهُ اللهُ خيراً منهُ» — رواه أحمد',
  '﴿وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا﴾ — العنكبوت: ٦٩',
  '«إنَّ اللهَ لا يُضيِّعُ أجرَ مَن أحسَنَ عملاً» — سورة الكهف: ٣٠',
  '﴿وَلَنَبْلُوَنَّكُم بِشَيْءٍ مِّنَ الْخَوْفِ وَالْجُوعِ … وَبَشِّرِ الصَّابِرِينَ﴾ — البقرة: ١٥٥',
  '«كُلُّ نَفسٍ بما كَسَبَت رَهِينَةٌ» — المدثر: ٣٨',
];

function _getDailyQuote() {
  const dayIndex = Math.floor(Date.now() / 86400000) % DAILY_QUOTES.length;
  return DAILY_QUOTES[dayIndex];
}

// ======================================================================
//  مستويات اللاعب — يُحدَّد من عدد الأيام النظيفة
// ======================================================================
function _getLevel(cleanDays) {
  if (cleanDays >= 90) return '🌟 حر';
  if (cleanDays >= 60) return '⚔️ مجاهد';
  if (cleanDays >= 30) return '🛡️ مقاوم';
  if (cleanDays >= 14) return '🚀 صاعد';
  if (cleanDays >= 7)  return '🌱 مبتدئ';
  return '🔰 طالب';
}

// ======================================================================
//  تحديث إحصاء شاشة القفل من localStorage (آمن بدون كلمة مرور)
// ======================================================================
function _updateLockStats() {
  try {
    // نقرأ البيانات العامة فقط (الـ streak والأيام) من localStorage كـ cache
    const raw = localStorage.getItem('masar-stats-cache');
    const stats = raw ? JSON.parse(raw) : {};

    const streak    = stats.streak    ?? 0;
    const cleanDays = stats.cleanDays ?? 0;
    const level     = _getLevel(cleanDays);

    const streakEl = document.getElementById('lock-stat-streak');
    const cleanEl  = document.getElementById('lock-stat-clean');
    const levelEl  = document.getElementById('lock-stat-level');

    if (streakEl) streakEl.textContent = streak;
    if (cleanEl)  cleanEl.textContent  = cleanDays;
    if (levelEl)  levelEl.textContent  = level;

    // رسالة تحفيزية
    const motivEl = document.getElementById('lock-motivational');
    if (motivEl && cleanDays > 0) {
      const nextMilestone = cleanDays < 7 ? 7 : cleanDays < 14 ? 14 : cleanDays < 30 ? 30 : cleanDays < 60 ? 60 : 90;
      const remaining = nextMilestone - cleanDays;
      if (remaining > 0) {
        motivEl.innerHTML = `أنت على بُعد <strong>${remaining} يوم</strong> من إتمام مرحلة ${nextMilestone > 30 ? 'الستين' : nextMilestone > 14 ? 'الشهر الأول' : nextMilestone > 7 ? '14 يوماً' : 'الأسبوع'} 🎯`;
      }
    }
  } catch (_) {}

  // الاقتباس اليومي
  const quoteEl = document.getElementById('lock-daily-quote');
  if (quoteEl) quoteEl.textContent = _getDailyQuote();
}

// ======================================================================
//  تهيئة UI شاشة القفل – كاملة مع PIN pad + stats + اقتباس
// ======================================================================
export function initLockScreenUI() {
  if (_uiInitialized) return;        // ← منع الربط المزدوج
  _uiInitialized = true;

  const unlockBtn     = document.getElementById('lock-unlock-btn');
  const pwdInput      = document.getElementById('lock-password-input');
  const errorMsg      = document.getElementById('lock-error-msg');
  const subtitleEl    = document.getElementById('lock-card-subtitle');
  const removeLockBtn = document.getElementById('btn-remove-lock');
  const pinDotsEl     = document.getElementById('lock-pin-dots');
  const numpadEl      = document.getElementById('lock-numpad');
  const dividerEl     = document.getElementById('lock-divider');
  const textWrapEl    = document.getElementById('lock-text-input-wrap');

  if (!unlockBtn || !pwdInput) return;

  // ── تحديث الإحصاء والاقتباس اليومي ──
  _updateLockStats();

  // ===== 1. ضبط UI حسب الحالة =====
  const isNewUser = !hasPassword();

  if (isNewUser) {
    const titleEl = document.querySelector('.lock-card-title');
    if (titleEl) titleEl.textContent = '🆕 أنشئ كلمة مرور جديدة';
    if (subtitleEl) subtitleEl.textContent = 'لحماية بياناتك في هذا الجهاز';
    unlockBtn.textContent = '🔐 إنشاء كلمة المرور';
    if (removeLockBtn) removeLockBtn.classList.add('hidden');
    // المستخدم الجديد — فقط حقل نص (لا PIN بعد)
  } else {
    const titleEl = document.querySelector('.lock-card-title');
    if (titleEl) titleEl.textContent = '🔒 أدخل كلمة المرور';
    if (subtitleEl) subtitleEl.textContent = 'أهلاً بعودتك إلى مسار التحرر';
    unlockBtn.textContent = '🔓 فتح';
    if (removeLockBtn) removeLockBtn.classList.remove('hidden');

    // ── تفعيل PIN pad إذا كانت كلمة المرور 4 أرقام فقط ──
    const authMeta = _authMeta;
    if (authMeta && authMeta.isNumericPin) {
      _initPinPad({ pwdInput, errorMsg, pinDotsEl, numpadEl, dividerEl, textWrapEl, unlockBtn });
    } else {
      // كلمة مرور نصية — أظهر divider والـ PIN كـ optional hint
      if (pinDotsEl) pinDotsEl.style.display = 'none';
      if (numpadEl)  numpadEl.style.display  = 'none';
      if (dividerEl) dividerEl.style.display = 'none';
    }
  }

  // ===== 2. معالج الزر الرئيسي (النص) =====
  unlockBtn.addEventListener('click', async () => {
    const password = pwdInput.value.trim();
    if (!password) {
      _showError(errorMsg, '⚠️ الرجاء إدخال كلمة المرور');
      return;
    }

    try {
      if (isNewUser) {
        if (password.length < 4) { _showError(errorMsg, '⚠️ كلمة المرور قصيرة جداً (4 أحرف على الأقل)'); return; }
        // تحقق إذا كانت 4 أرقام → PIN mode
        const isPin = /^\d{4}$/.test(password);
        await setPassword(password);
        if (isPin && _authMeta) {
          _authMeta.isNumericPin = true;
          _saveAuthMeta(_authMeta);
        }
        unlockApp();
        if (errorMsg) errorMsg.textContent = '';
      } else {
        const ok = await verifyPassword(password);
        if (ok) {
          unlockApp();
          if (errorMsg) errorMsg.textContent = '';
        } else {
          _showError(errorMsg, '⚠️ كلمة المرور غير صحيحة');
          pwdInput.value = '';
          pwdInput.focus();
        }
      }
    } catch (err) {
      console.error('[AuthService] خطأ:', err);
      _showError(errorMsg, '⚠️ حدث خطأ غير متوقع');
    }
  });

  // Enter = فتح
  pwdInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') unlockBtn.click();
  });

  // ===== 3. زر حذف كلمة المرور =====
  removeLockBtn?.addEventListener('click', async () => {
    const password = prompt('أدخل كلمة المرور الحالية لتأكيد الحذف:');
    if (!password) return;
    const ok = await verifyPassword(password);
    if (!ok) { alert('⚠️ كلمة المرور غير صحيحة'); return; }
    if (!confirm('هل أنت متأكد من حذف كلمة المرور؟ ستبقى بياناتك ولكن بدون حماية.')) return;
    removePassword();
    alert('✅ تم حذف كلمة المرور بنجاح');
    const titleEl = document.querySelector('.lock-card-title');
    if (titleEl) titleEl.textContent = '🆕 أنشئ كلمة مرور جديدة';
    if (subtitleEl) subtitleEl.textContent = 'لحماية بياناتك في هذا الجهاز';
    unlockBtn.textContent = '🔐 إنشاء كلمة المرور';
    if (removeLockBtn) removeLockBtn.classList.add('hidden');
    if (!_isLocked) _showLockScreen();
  });
}

// ======================================================================
//  _initPinPad — منطق لوحة الأرقام الـ PIN الكاملة
// ======================================================================
function _initPinPad({ pwdInput, errorMsg, pinDotsEl, numpadEl, dividerEl, textWrapEl, unlockBtn }) {
  let pinValue = '';
  const PIN_LENGTH = 4;

  // أظهر PIN pad وأخفِ النص
  if (pinDotsEl) pinDotsEl.style.display = 'flex';
  if (numpadEl)  numpadEl.style.display  = 'grid';
  if (dividerEl) dividerEl.style.display = 'flex';
  if (textWrapEl) textWrapEl.style.display = 'none';
  if (unlockBtn)  unlockBtn.style.display  = 'none';

  const dots = pinDotsEl ? pinDotsEl.querySelectorAll('.lock-pin-dot') : [];

  function _updateDots() {
    dots.forEach((dot, i) => {
      dot.classList.toggle('filled', i < pinValue.length);
      dot.classList.remove('error');
    });
  }

  async function _submitPin() {
    if (pinValue.length < PIN_LENGTH) return;
    const ok = await verifyPassword(pinValue);
    if (ok) {
      unlockApp();
    } else {
      // اهتزاز وخطأ
      dots.forEach(d => d.classList.add('error'));
      if (errorMsg) {
        errorMsg.textContent = '⚠️ رمز PIN غير صحيح';
        setTimeout(() => { errorMsg.textContent = ''; }, 2500);
      }
      pinValue = '';
      setTimeout(() => _updateDots(), 400);
    }
  }

  // ربط أزرار الـ numpad
  numpadEl?.querySelectorAll('.lock-numpad-key').forEach(key => {
    key.addEventListener('click', () => {
      const k = key.dataset.key;
      if (k === 'del') {
        pinValue = pinValue.slice(0, -1);
        _updateDots();
      } else if (pinValue.length < PIN_LENGTH) {
        pinValue += k;
        _updateDots();
        if (pinValue.length === PIN_LENGTH) {
          setTimeout(_submitPin, 150); // تأخير بسيط بعد آخر رقم
        }
      }
    });
  });

  // fallback: كتابة PIN بلوحة المفاتيح
  document.addEventListener('keydown', (e) => {
    if (!/^\d$/.test(e.key) && e.key !== 'Backspace') return;
    if (e.key === 'Backspace') {
      pinValue = pinValue.slice(0, -1);
    } else if (pinValue.length < PIN_LENGTH) {
      pinValue += e.key;
      if (pinValue.length === PIN_LENGTH) setTimeout(_submitPin, 150);
    }
    _updateDots();
  }, { passive: true });

  _updateDots();
}

// ======================================================================
//  _showError — عرض خطأ مع إخفاء تلقائي
// ======================================================================
function _showError(el, msg, ms = 3000) {
  if (!el) return;
  el.textContent = msg;
  setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, ms);
}
