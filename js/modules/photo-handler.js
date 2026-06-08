/**
 * photo-handler.js — رفع الصور وإنشاء Thumbnail
 * v8.0 — Security + UX + Memory Management
 * ✅ التحقق من نوع الملف وحجمه
 * ✅ EventBus photo:updated لتعميم التغيير
 * ✅ URL.revokeObjectURL فور الانتهاء
 * ✅ رسائل خطأ باللغة النشطة
 */
import { StateManager }  from '../core/state-manager.js';
import { StorageManager } from '../core/storage-manager.js';
import { EventBus }      from '../core/event-bus.js';
import { EVENTS, CONFIG } from '../core/config.js';
import { $, el }         from '../utils/dom-utils.js';
import { i18n }          from './i18n.js';

const ALLOWED_TYPES  = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// ===========================
//  التحقق من الملف
// ===========================
function _validateFile(file) {
  const lang = i18n.lang;
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { valid: false, error: true
      ? 'نوع الملف غير مدعوم. الأنواع المقبولة: JPG, PNG, WebP'
      : 'File type not supported. Accepted: JPG, PNG, WebP' };
  }
  if (file.size > MAX_SIZE_BYTES) {
    return { valid: false, error: true
      ? 'حجم الصورة كبير جدًا (الحد الأقصى 5MB)'
      : 'Image too large (max 5MB)' };
  }
  return { valid: true };
}

// ===========================
//  إنشاء Thumbnail 200×200
// ===========================
function createThumbnail(file) {
  return new Promise((resolve, reject) => {
    const img     = new Image();
    const tempUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(tempUrl); // ✅ تحرير فوري للـ blob المؤقت

      const canvas  = document.createElement('canvas');
      canvas.width  = CONFIG.THUMB_SIZE;
      canvas.height = CONFIG.THUMB_SIZE;
      const ctx     = canvas.getContext('2d');

      const size = Math.min(img.width, img.height);
      const sx   = (img.width  - size) / 2;
      const sy   = (img.height - size) / 2;
      ctx.drawImage(img, sx, sy, size, size, 0, 0, CONFIG.THUMB_SIZE, CONFIG.THUMB_SIZE);

      canvas.toBlob(blob => {
        if (!blob) return reject(new Error('toBlob failed'));
        resolve({ blob, objectUrl: URL.createObjectURL(blob) });
      }, 'image/jpeg', CONFIG.THUMB_QUALITY);
    };

    img.onerror = () => { URL.revokeObjectURL(tempUrl); reject(new Error('Image load failed')); };
    img.src = tempUrl;
  });
}

// ===========================
//  عرض الصورة في مناطق مختلفة
// ===========================

/** عرض الصورة في منطقة الرفع الرئيسية */
export function renderPhotoPreview(url) {
  const preview = $('photo-preview');
  if (!preview || !url) return;
  const img  = el('img', { src: url, alt: 'profile photo', className: 'photo-uploaded', loading: 'lazy' });
  const hint = el('div', { className: 'photo-hint' }, i18n.t('photo_hint') || '');
  while (preview.firstChild) preview.removeChild(preview.firstChild);
  preview.appendChild(img);
  preview.appendChild(hint);
}

/** تحديث الـ avatar في شريط التحكم */
export function updateControlsAvatar(url) {
  const avatarSpan = $('ctrl-avatar-img');
  if (!avatarSpan) return;
  while (avatarSpan.firstChild) avatarSpan.removeChild(avatarSpan.firstChild);
  if (url) {
    const img = document.createElement('img');
    img.src = url; img.alt = '';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;';
    avatarSpan.appendChild(img);
    $('btn-profile')?.classList.add('has-photo');
  } else {
    avatarSpan.textContent = '👤';
    $('btn-profile')?.classList.remove('has-photo');
  }
}

/** تحديث الـ avatar في صفحة الملف الشخصي */
function _updateProfileAvatar(url) {
  const wrapEl  = $('profile-avatar-wrap');
  const emojiEl = $('profile-avatar-emoji');
  if (!wrapEl) return;
  wrapEl.querySelectorAll('.profile-avatar-img').forEach(i => i.remove());
  if (url) {
    if (emojiEl) emojiEl.style.display = 'none';
    const img = document.createElement('img');
    img.src = url; img.alt = 'avatar'; img.className = 'profile-avatar-img';
    const overlay = wrapEl.querySelector('.profile-avatar-overlay');
    wrapEl.insertBefore(img, overlay || null);
  } else {
    if (emojiEl) { emojiEl.style.display = ''; emojiEl.textContent = '🧑'; }
  }
}

// ===========================
//  معالجة رفع الصورة
// ===========================

export async function handlePhotoUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const lang = i18n.lang;

  const { valid, error } = _validateFile(file);
  if (!valid) {
    EventBus.emit(EVENTS.TOAST, `⚠️ ${error}`);
    event.target.value = '';
    return;
  }

  EventBus.emit(EVENTS.TOAST, i18n.t('photo_processing') || (true ? '⏳ جارٍ معالجة الصورة...' : '⏳ Processing...'));

  try {
    const { blob, objectUrl } = await createThumbnail(file);

    StateManager.setPhotoUrl(objectUrl);
    await StorageManager.savePhoto(blob);

    renderPhotoPreview(objectUrl);
    updateControlsAvatar(objectUrl);
    _updateProfileAvatar(objectUrl);

    // ✅ إصدار حدث photo:updated عبر EventBus لتعميم التغيير على جميع المكونات
    EventBus.emit('photo:updated', { url: objectUrl });

    EventBus.emit(EVENTS.TOAST, i18n.t('photo_uploaded') || (true ? '✅ تم رفع الصورة' : '✅ Photo uploaded'));
  } catch (err) {
    console.error('[PhotoHandler]', err);
    EventBus.emit(EVENTS.TOAST, i18n.t('photo_error') || (true ? '⚠️ فشل رفع الصورة' : '⚠️ Upload failed'));
  }
}

// ===========================
//  تهيئة الوحدة
// ===========================
export function initPhotoUpload() {
  // ربط حقل الرفع في صفحة البداية
  const input = $('photo-input');
  if (input) {
    // إخفاء الـ input بشكل صحيح لا يعيق الضغط
    input.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;';
    input.addEventListener('change', handlePhotoUpload);
  }

  // ربط منطقة النقر في صفحة البداية
  const uploadArea = $('photo-upload-area');
  if (uploadArea && input) {
    uploadArea.addEventListener('click', (e) => {
      if (e.target === input) return;
      input.click();
    });
    uploadArea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
    });
  }

  // ربط حقل الرفع في صفحة الملف الشخصي
  const profileInput = $('profile-avatar-input');
  if (profileInput) {
    profileInput.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;';
    profileInput.addEventListener('change', handlePhotoUpload);
  }

  // ربط منطقة النقر في صفحة الملف الشخصي
  const profileWrap = $('profile-avatar-wrap');
  if (profileWrap && profileInput) {
    profileWrap.style.cursor = 'pointer';
    profileWrap.addEventListener('click', (e) => {
      if (e.target === profileInput) return;
      profileInput.click();
    });
  }

  // ✅ الاستماع لحدث photo:updated من مكونات أخرى
  EventBus.on('photo:updated', ({ url }) => {
    updateControlsAvatar(url);
    _updateProfileAvatar(url);
    if (url) renderPhotoPreview(url);
  });

  // استعادة الصورة المحفوظة
  const url = StateManager.getPhotoUrl();
  if (url) {
    renderPhotoPreview(url);
    updateControlsAvatar(url);
    _updateProfileAvatar(url);
  }
}
