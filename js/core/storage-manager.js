/**
 * storage-manager.js — إدارة التخزين المشفّر (IndexedDB) v9.1
 * ✅ جميع البيانات مشفّرة بـ AES-GCM قبل الحفظ في IndexedDB
 * ✅ فك التشفير تلقائياً عند القراءة
 * ✅ يستخدم getActiveKey() من auth-service — المفتاح في RAM فقط
 * ✅ Fallback آمن: إذا لا يوجد مفتاح (لا كلمة مرور)، يُخزَّن JSON عادي
 */
import { CONFIG, KEYS } from './config.js';
import { encryptObject, decryptObject } from './crypto-service.js';

let _db = null;

/** جلب المفتاح النشط من auth-service (lazy import لتجنب circular deps) */
async function _getKey() {
  const { getActiveKey } = await import('./auth-service.js');
  return getActiveKey(); // null إذا لا توجد كلمة مرور
}

/** فتح قاعدة البيانات */
async function openDB() {
  if (_db) return _db;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CONFIG.DB_NAME, CONFIG.DB_VERSION);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      const { STORES } = CONFIG;
      if (!db.objectStoreNames.contains(STORES.STATE))  db.createObjectStore(STORES.STATE);
      if (!db.objectStoreNames.contains(STORES.PHOTOS)) db.createObjectStore(STORES.PHOTOS);
    };
    req.onsuccess = e => { _db = e.target.result; resolve(_db); };
    req.onerror   = e => reject(e.target.error);
  });
}

/** عملية IDB مع retry تلقائي */
async function idbOp(storeName, mode, fn, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx  = db.transaction(storeName, mode);
        const req = fn(tx.objectStore(storeName));
        req.onsuccess = e => resolve(e.target.result);
        req.onerror   = e => reject(e.target.error);
      });
    } catch (e) {
      if (i === retries - 1) throw e;
      await new Promise(r => setTimeout(r, 200 * (i + 1)));
      _db = null;
    }
  }
}

/**
 * تشفير بيانات قبل الحفظ.
 * إذا لا يوجد مفتاح (لا كلمة مرور) يُعاد wrapper عادي.
 * @param {object} obj
 * @returns {Promise<{_encrypted:boolean, ciphertext?:string, iv?:string, data?:object}>}
 */
async function _encrypt(obj) {
  const key = await _getKey();
  if (!key) return { _encrypted: false, data: obj };
  const { ciphertext, iv } = await encryptObject(obj, key);
  return { _encrypted: true, ciphertext, iv };
}

/**
 * فك تشفير بيانات مخزونة.
 * ✅ FIX: إرسال event عند عدم توفر المفتاح بدلاً من إعادة null صامتة
 * @param {*} stored
 * @returns {Promise<object|null>}
 */
async function _decrypt(stored) {
  if (!stored || typeof stored !== 'object') return null;

  // بيانات غير مشفّرة
  if (!stored._encrypted) return stored.data ?? stored;

  // بيانات مشفّرة
  const key = await _getKey();
  if (!key) {
    console.warn('[StorageManager] مفتاح التشفير غير متاح — البيانات محمية');
    // ✅ FIX: أعلم واجهة القفل بدلاً من الفشل الصامت
    window.dispatchEvent(new CustomEvent('masar:locked', {
      detail: { reason: 'key_missing' }
    }));
    return null;
  }
  try {
    return await decryptObject(stored.ciphertext, stored.iv, key);
  } catch (e) {
    console.error('[StorageManager] فشل فك التشفير:', e);
    return null;
  }
}

export const StorageManager = {
  /**
   * حفظ الحالة مشفّرة إلى IndexedDB
   * @param {object} stateObj
   */
  async saveState(stateObj) {
    const lean = { ...stateObj };
    delete lean._photoUrl;
    const payload = await _encrypt(lean);
    await idbOp(CONFIG.STORES.STATE, 'readwrite', store => store.put(payload, KEYS.MAIN_STATE));
  },

  /**
   * تحميل الحالة مع فك التشفير
   * @param {object} defaultState
   * @returns {Promise<object>}
   */
  async loadState(defaultState) {
    try {
      const stored = await idbOp(CONFIG.STORES.STATE, 'readonly', store => store.get(KEYS.MAIN_STATE));
      const saved  = await _decrypt(stored);

      if (saved && typeof saved === 'object') {
        const merged = { ...defaultState, ...saved };
        if (defaultState.gates && saved.gates) {
          merged.gates = { ...defaultState.gates, ...saved.gates, custom: saved.gates.custom || [] };
        }
        if (!merged.blogEntries)   merged.blogEntries   = [];
        if (!merged.dailyFollowUp) merged.dailyFollowUp = {};
        if (!merged.gates)         merged.gates         = defaultState.gates;
        if (!merged.gates.custom)  merged.gates.custom  = [];
        return merged;
      }
    } catch (e) {
      console.warn('[StorageManager] loadState failed:', e);
    }

    // Fallback: localStorage القديم (ترحيل تلقائي)
    try {
      const legacy = localStorage.getItem('masar-v4-state') || localStorage.getItem('masar-v5-state');
      if (legacy) {
        const parsed = JSON.parse(legacy);
        delete parsed.userPhoto;
        return { ...defaultState, ...parsed };
      }
    } catch (_) {}

    return { ...defaultState };
  },

  /**
   * حفظ صورة الملف الشخصي مشفّرة
   * @param {Blob} blob
   */
  async savePhoto(blob) {
    const key = await _getKey();
    if (key) {
      const arrayBuffer = await blob.arrayBuffer();
      const base64 = _bufferToBase64(arrayBuffer);
      const { ciphertext, iv } = await encryptObject({ _photoB64: base64, _type: blob.type }, key);
      await idbOp(CONFIG.STORES.PHOTOS, 'readwrite', store =>
        store.put({ _encrypted: true, ciphertext, iv }, KEYS.PROFILE_PHOTO)
      );
    } else {
      await idbOp(CONFIG.STORES.PHOTOS, 'readwrite', store => store.put(blob, KEYS.PROFILE_PHOTO));
    }
  },

  /**
   * تحميل صورة الملف الشخصي مع فك التشفير
   * @returns {Promise<Blob|null>}
   */
  async loadPhoto() {
    try {
      const stored = await idbOp(CONFIG.STORES.PHOTOS, 'readonly', store => store.get(KEYS.PROFILE_PHOTO));
      if (!stored) return null;

      if (stored && typeof stored === 'object' && stored._encrypted) {
        const decrypted = await _decrypt(stored);
        if (!decrypted?._photoB64) return null;
        const buffer = _base64ToBuffer(decrypted._photoB64);
        return new Blob([buffer], { type: decrypted._type || 'image/jpeg' });
      }

      return stored instanceof Blob ? stored : null;
    } catch {
      return null;
    }
  },

  /**
   * إعادة تشفير جميع البيانات عند تغيير كلمة المرور
   * @param {CryptoKey} newKey
   * @param {CryptoKey|null} oldKey
   */
  async reEncrypt(newKey, oldKey) {
    try {
      const stored = await idbOp(CONFIG.STORES.STATE, 'readonly', store => store.get(KEYS.MAIN_STATE));
      if (!stored) return;

      let stateObj = null;
      if (stored._encrypted && oldKey) {
        stateObj = await decryptObject(stored.ciphertext, stored.iv, oldKey);
      } else if (!stored._encrypted) {
        stateObj = stored.data ?? stored;
      }

      if (stateObj) {
        const { ciphertext, iv } = await encryptObject(stateObj, newKey);
        await idbOp(CONFIG.STORES.STATE, 'readwrite', store =>
          store.put({ _encrypted: true, ciphertext, iv }, KEYS.MAIN_STATE)
        );
      }
    } catch (e) {
      console.warn('[StorageManager] reEncrypt failed:', e);
    }
  },

  /** تصدير الجلسة كملف JSON */
  exportSession(stateObj) {
    const payload = JSON.stringify({
      version:    8,
      exportedAt: new Date().toISOString(),
      appName:    'مسار التحرر',
      state:      stateObj,
    }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `masar-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },

  /** استيراد جلسة من ملف JSON مع validation */
  importSession() {
    return new Promise((resolve, reject) => {
      const input  = document.createElement('input');
      input.type   = 'file';
      input.accept = '.json,application/json';

      input.onchange = async e => {
        const file = e.target.files[0];
        if (!file) return reject(new Error('No file selected'));
        try {
          const text   = await file.text();
          const parsed = JSON.parse(text);
          if (!parsed || typeof parsed !== 'object') throw new Error('Invalid format');
          const data = parsed.state || parsed;
          if (!data || typeof data !== 'object') throw new Error('Missing state object');
          if (!('currentPage' in data) && !('lang' in data)) {
            throw new Error('File does not appear to be a valid masar backup');
          }
          resolve(data);
        } catch (err) {
          reject(err);
        }
      };

      input.oncancel = () => reject(new Error('Cancelled'));
      input.click();
    });
  },
};

// ===== Buffer helpers =====
function _bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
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
