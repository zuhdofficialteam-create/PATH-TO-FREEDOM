/**
 * auth-service.test.js — اختبارات نظام المصادقة
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// محاكاة localStorage و sessionStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem:    (k) => store[k] ?? null,
    setItem:    (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear:      () => { store = {}; },
  };
})();

const sessionStorageMock = (() => {
  let store = {};
  return {
    getItem:    (k) => store[k] ?? null,
    setItem:    (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear:      () => { store = {}; },
  };
})();

Object.defineProperty(globalThis, 'localStorage',  { value: localStorageMock });
Object.defineProperty(globalThis, 'sessionStorage', { value: sessionStorageMock });

// محاكاة DOM
document.body.innerHTML = `
  <div id="lock-screen" hidden></div>
  <input id="lock-password-input" type="password">
  <div id="lock-error-msg"></div>
  <button id="lock-unlock-btn"></button>
`;

import {
  initAuth, setPassword, verifyPassword, removePassword,
  lockApp, isLocked, hasPassword,
} from '../js/core/auth-service.js';

beforeEach(() => {
  localStorageMock.clear();
  sessionStorageMock.clear();
});

describe('initAuth', () => {
  it('بدون كلمة مرور — التطبيق مفتوح', async () => {
    const state = await initAuth();
    expect(state.hasPassword).toBe(false);
    expect(state.isLocked).toBe(false);
  });
});

describe('setPassword / verifyPassword', () => {
  it('تعيين كلمة مرور وفتح التطبيق', async () => {
    await setPassword('testPass123');
    expect(hasPassword()).toBe(true);
    expect(isLocked()).toBe(false);
  });

  it('كلمة مرور صحيحة → فتح', async () => {
    await setPassword('mySecret');
    lockApp();
    expect(isLocked()).toBe(true);

    const ok = await verifyPassword('mySecret');
    expect(ok).toBe(true);
    expect(isLocked()).toBe(false);
  });

  it('كلمة مرور خاطئة → بقاء القفل', async () => {
    await setPassword('rightPass');
    lockApp();

    const ok = await verifyPassword('wrongPass');
    expect(ok).toBe(false);
    expect(isLocked()).toBe(true);
  });

  it('كلمة مرور قصيرة جداً → رمي خطأ', async () => {
    await expect(setPassword('abc')).rejects.toThrow();
  });
});

describe('removePassword', () => {
  it('إزالة كلمة المرور → التطبيق بدون قفل', async () => {
    await setPassword('toRemove');
    removePassword();
    expect(hasPassword()).toBe(false);
    expect(isLocked()).toBe(false);
  });
});

describe('lockApp', () => {
  it('قفل التطبيق يمسح المفتاح النشط', async () => {
    await setPassword('lockTest');
    expect(isLocked()).toBe(false);
    lockApp();
    expect(isLocked()).toBe(true);
  });
});
