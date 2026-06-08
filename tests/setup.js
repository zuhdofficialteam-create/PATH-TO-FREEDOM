// tests/setup.js — إعداد بيئة الاختبار

// محاكاة Web Crypto API في jsdom
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', {
  value: webcrypto,
  writable: false,
});

// محاكاة IndexedDB (stub بسيط)
globalThis.indexedDB = {
  open: () => ({
    onsuccess: null,
    onerror: null,
    onupgradeneeded: null,
  }),
};

// منع console.warn في الاختبارات (اختياري)
// vi.spyOn(console, 'warn').mockImplementation(() => {});
