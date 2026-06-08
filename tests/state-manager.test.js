/**
 * state-manager.test.js — اختبارات إدارة الحالة
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// محاكاة StorageManager
vi.mock('../js/core/storage-manager.js', () => ({
  StorageManager: {
    saveState: vi.fn().mockResolvedValue(undefined),
    loadState: vi.fn().mockResolvedValue(null),
    loadPhoto:  vi.fn().mockResolvedValue(null),
  },
}));

// محاكاة EventBus
vi.mock('../js/core/event-bus.js', () => ({
  EventBus: {
    emit: vi.fn(),
    on:   vi.fn(),
  },
}));

import { StateManager } from '../js/core/state-manager.js';
import { DEFAULT_STATE } from '../js/core/config.js';

beforeEach(async () => {
  // إعادة تهيئة StateManager
  await StateManager.init();
});

describe('StateManager.get', () => {
  it('يُرجع حالة تحتوي على المفاتيح الافتراضية', () => {
    const s = StateManager.get();
    expect(s).toBeDefined();
    expect(typeof s.currentPage).toBe('number');
    expect(Array.isArray(s.completedPages)).toBe(true);
  });
});

describe('StateManager.set', () => {
  it('يُحدث الحالة بالقيم الجديدة', () => {
    StateManager.set({ userName: 'أحمد' });
    expect(StateManager.get().userName).toBe('أحمد');
  });

  it('لا يمسح الحقول الأخرى عند التحديث', () => {
    const before = StateManager.get().currentPage;
    StateManager.set({ userName: 'test' });
    expect(StateManager.get().currentPage).toBe(before);
  });
});

describe('StateManager.touch / flush', () => {
  it('flush يحفظ إذا كان dirty', async () => {
    const { StorageManager } = await import('../js/core/storage-manager.js');
    StateManager.set({ level: 99 }); // هذا يضع dirty=true
    const result = await StateManager.flush();
    expect(result).toBe(true);
    expect(StorageManager.saveState).toHaveBeenCalled();
  });
});

describe('StateManager.replace', () => {
  it('يستبدل الحالة كاملاً', async () => {
    const newState = { ...DEFAULT_STATE, userName: 'مستخدم جديد', level: 5 };
    await StateManager.replace(newState);
    expect(StateManager.get().userName).toBe('مستخدم جديد');
    expect(StateManager.get().level).toBe(5);
  });
});
