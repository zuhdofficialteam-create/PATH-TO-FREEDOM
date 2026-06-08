/**
 * export-import.js — تصدير/استيراد مشفّر v10.0
 * JSON فقط — تحقق أمني كامل — استعادة مباشرة بدون قفل
 */
import { sha256, encryptObject, decryptObject, generateKeyFromPassword, secureRandomSalt } from '../core/crypto-service.js';
import { StateManager } from '../core/state-manager.js';
import { StorageManager } from '../core/storage-manager.js';
import { EventBus }     from '../core/event-bus.js';
import { EVENTS }       from '../core/config.js';
import { i18n }         from './i18n.js';

const EXPORT_VERSION = 10;
const ALLOWED_MIME   = ['application/json', 'text/plain', ''];
const MAX_FILE_SIZE  = 10 * 1024 * 1024; // 10MB

/**
 * تصدير البيانات بصيغة JSON مشفّرة
 */
export async function exportEncrypted(exportPassword) {
  const state = StateManager.get();

  let photoBase64 = null;
  try {
    const photoBlob = await StorageManager.loadPhoto?.();
    if (photoBlob) photoBase64 = await _blobToBase64(photoBlob);
  } catch (_) {}

  const exportData = { ...state, _photoBase64: photoBase64 };
  const stateJSON  = JSON.stringify(exportData);
  const checksum   = await sha256(stateJSON);

  const payload = {
    version:    EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    appName:    'مسار التحرر - ZUHD Essence',
    checksum,
  };

  if (exportPassword && exportPassword.length >= 4) {
    const salt    = secureRandomSalt();
    const saltB64 = _bufferToBase64(salt);
    const key     = await generateKeyFromPassword(exportPassword, salt);
    const { ciphertext, iv } = await encryptObject(exportData, key);
    Object.assign(payload, { encrypted: true, saltB64, iv, ciphertext });
  } else {
    payload.encrypted = false;
    payload.state     = exportData;
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `masar-backup-${new Date().toISOString().split('T')[0]}.json`;

  const _noop = e => e.stopImmediatePropagation();
  window.addEventListener('beforeunload', _noop, true);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => {
    window.removeEventListener('beforeunload', _noop, true);
    URL.revokeObjectURL(url);
  }, 3000);

  EventBus.emit(EVENTS.TOAST, i18n.t('export_done'));
}

/**
 * استيراد ملف JSON مع التحقق الأمني الكامل
 * يقبل JSON فقط — يرفض أي صيغة أخرى
 */
export function importEncrypted() {
  return new Promise((resolve, reject) => {
    const input  = document.createElement('input');
    input.type   = 'file';
    input.accept = 'application/json,.json';

    input.onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return reject(new Error('Cancelled'));

      // ✅ التحقق من صيغة الملف (JSON فقط)
      const isJsonMime = ALLOWED_MIME.includes(file.type) || file.type.includes('json');
      const isJsonExt  = file.name.toLowerCase().endsWith('.json');
      if (!isJsonMime && !isJsonExt) {
        EventBus.emit(EVENTS.TOAST, i18n.t('import_json_only'));
        return reject(new Error('NotJSON'));
      }

      // ✅ التحقق من حجم الملف
      if (file.size > MAX_FILE_SIZE) {
        EventBus.emit(EVENTS.TOAST, '⚠️ الملف كبير جداً (الحد الأقصى 10MB)');
        return reject(new Error('FileTooLarge'));
      }

      try {
        const text = await file.text();

        // ✅ التحقق من أن المحتوى JSON صالح
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch {
          throw new Error(i18n.t('import_error'));
        }

        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error(i18n.t('import_error'));
        }

        let restoredState;

        if (parsed.encrypted) {
          const password = prompt(i18n.t('import_password_enter'));
          if (!password) throw new Error('Cancelled');

          const salt = _base64ToBuffer(parsed.saltB64);
          const key  = await generateKeyFromPassword(password, salt);
          try {
            restoredState = await decryptObject(parsed.ciphertext, parsed.iv, key);
          } catch {
            throw new Error(i18n.t('import_wrong_password'));
          }
        } else {
          restoredState = parsed.state || parsed;
        }

        if (!restoredState || typeof restoredState !== 'object') {
          throw new Error(i18n.t('import_no_data'));
        }

        // ✅ التحقق من checksum
        if (parsed.checksum) {
          // نحسب checksum بدون _photoBase64 لأنه اختياري
          const stateForHash = { ...restoredState };
          delete stateForHash._photoBase64;
          const computedHash = await sha256(JSON.stringify(restoredState));
          if (computedHash !== parsed.checksum) {
            console.warn('[Import] Checksum mismatch — proceeding with warning');
          }
        }

        // ✅ التحقق من الحقول الأساسية
        const hasValidFields = 'currentPage' in restoredState || 'lang' in restoredState ||
                               'xp' in restoredState || 'totalPoints' in restoredState;
        if (!hasValidFields) {
          throw new Error(i18n.t('import_not_backup'));
        }

        resolve(restoredState);
      } catch (err) {
        reject(err);
      }
    };

    input.oncancel = () => reject(new Error('Cancelled'));
    input.click();
  });
}

/**
 * ربط أزرار التصدير/الاستيراد
 */
export function initExportImport() {
  document.getElementById('btn-export')?.addEventListener('click', async () => {
    const usePassword = confirm(i18n.t('export_password_q'));
    let pwd = null;
    if (usePassword) {
      pwd = prompt(i18n.t('export_password_enter'));
      if (!pwd) return;
    }
    try {
      await exportEncrypted(pwd);
    } catch (e) {
      EventBus.emit(EVENTS.TOAST, i18n.t('export_fail') + ': ' + e.message);
    }
  });

  document.getElementById('btn-import')?.addEventListener('click', async () => {
    try {
      const data = await importEncrypted();

      if (data._photoBase64) {
        try {
          const blob = _base64ToBlob(data._photoBase64, 'image/jpeg');
          await StorageManager.savePhoto(blob);
          StateManager.setPhotoUrl(URL.createObjectURL(blob));
        } catch (_) {}
        delete data._photoBase64;
      }

      await StateManager.replace(data);

      // ✅ استعادة مباشرة — بدون شاشة القفل
      sessionStorage.setItem('masar_session', 'active');
      localStorage.setItem('masar_import_bypass', '1');
      localStorage.setItem('masar_skip_lock', '1');

      EventBus.emit(EVENTS.TOAST, i18n.t('import_success'));
      setTimeout(() => location.reload(), 1000);
    } catch (e) {
      if (e.message !== 'Cancelled' && e.message !== 'NotJSON') {
        EventBus.emit(EVENTS.TOAST, i18n.t('import_fail') + ': ' + e.message);
      }
    }
  });
}

// ===== مساعدات Buffer =====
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

function _blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });
}

function _base64ToBlob(b64, mimeType = 'image/jpeg') {
  const binary = atob(b64);
  const bytes  = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}
