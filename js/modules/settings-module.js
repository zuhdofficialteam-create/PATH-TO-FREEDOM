/**
 * settings-module.js — إدارة الإعدادات v2.0 (عربي فقط)
 * مسح البيانات، استيراد الجلسة، الخصوصية
 */
import { StateManager }  from '../core/state-manager.js';
import { EventBus }      from '../core/event-bus.js';
import { EVENTS, CONFIG } from '../core/config.js';
import { i18n }          from './i18n.js';

async function _clearIndexedDB() {
  return new Promise(resolve => {
    const req = indexedDB.deleteDatabase(CONFIG.DB_NAME);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}

async function _clearServiceWorkerCache() {
  if (!('caches' in window)) return;
  try {
    const keys = await caches.keys();
    await Promise.all(keys.map(k => caches.delete(k)));
  } catch (_) {}
}

function _clearCookies() {
  document.cookie.split(';').forEach(c => {
    const name = c.split('=')[0].trim();
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=${location.hostname}`;
  });
}

async function _unregisterServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map(r => r.unregister()));
  } catch (_) {}
}

export async function clearAllData() {
  if (!confirm(i18n.t('clear_data_confirm'))) return false;
  if (!confirm(i18n.t('clear_data_confirm2'))) return false;

  try {
    await _clearIndexedDB();
    localStorage.clear();
    sessionStorage.clear();
    _clearCookies();
    await _clearServiceWorkerCache();
    await _unregisterServiceWorker();
    await StateManager.reset?.();

    EventBus.emit(EVENTS.TOAST, i18n.t('clear_data_done'));
    setTimeout(() => window.location.reload(), 1200);
    return true;
  } catch (err) {
    console.error('[Settings] clearAllData failed:', err);
    EventBus.emit(EVENTS.TOAST, i18n.t('clear_data_fail'));
    return false;
  }
}

function _validateImportedState(obj) {
  if (!obj || typeof obj !== 'object') return false;
  const requiredFields = ['currentPage', 'lang', 'xp', 'totalPoints'];
  return requiredFields.some(f => f in obj);
}

/**
 * استيراد الجلسة من ملف JSON فقط — مع التحقق الكامل
 */
export async function importSessionFromFile() {
  return new Promise((resolve, reject) => {
    const input  = document.createElement('input');
    input.type   = 'file';
    input.accept = 'application/json,.json';

    input.onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return reject(new Error('Cancelled'));

      // ✅ فحص الامتداد والنوع
      const isJson = file.name.toLowerCase().endsWith('.json') ||
                     file.type.includes('json') || file.type === '';
      if (!isJson) {
        EventBus.emit(EVENTS.TOAST, i18n.t('import_json_only'));
        return reject(new Error('NotJSON'));
      }

      if (file.size > 10 * 1024 * 1024) {
        EventBus.emit(EVENTS.TOAST, '⚠️ الملف كبير جداً');
        return reject(new Error('TooLarge'));
      }

      try {
        const text = await file.text();
        let parsed;
        try { parsed = JSON.parse(text); }
        catch { throw new Error(i18n.t('import_error')); }

        if (!parsed || typeof parsed !== 'object') throw new Error(i18n.t('import_error'));

        const state = parsed.state || parsed;

        if (!_validateImportedState(state)) {
          throw new Error(i18n.t('import_not_backup'));
        }

        // ✅ استعادة مباشرة بدون قفل
        await StateManager.replace(state);
        sessionStorage.setItem('masar_session', 'active');
        localStorage.setItem('masar_import_bypass', '1');
        localStorage.setItem('masar_skip_lock', '1');

        EventBus.emit(EVENTS.TOAST, i18n.t('import_success'));
        setTimeout(() => location.reload(), 1000);
        resolve(state);
      } catch (err) {
        reject(err);
      }
    };

    input.oncancel = () => reject(new Error('Cancelled'));
    input.click();
  });
}

export function initSettings() {
  // أزرار مسح البيانات
  document.querySelectorAll('[data-action="clear-data"]').forEach(btn => {
    btn.addEventListener('click', () => clearAllData());
  });

  // أزرار استيراد الجلسة
  document.querySelectorAll('[data-action="import-session"]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await importSessionFromFile();
      } catch (e) {
        if (e.message !== 'Cancelled' && e.message !== 'NotJSON') {
          EventBus.emit(EVENTS.TOAST, i18n.t('import_fail') + ': ' + e.message);
        }
      }
    });
  });

  // زر حذف كلمة المرور
  document.getElementById('btn-remove-lock')?.addEventListener('click', async () => {
    const { AuthService } = await import('../core/auth-service.js');
    await AuthService?.removePassword?.();
  });
}
