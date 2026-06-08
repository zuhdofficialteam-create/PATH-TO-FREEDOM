/**
 * event-bus.test.js — اختبارات نظام الأحداث
 */
import { describe, it, expect, vi } from 'vitest';
import { EventBus } from '../js/core/event-bus.js';

describe('EventBus.on / emit', () => {
  it('يُطلق الـ callback عند emit', () => {
    const cb = vi.fn();
    EventBus.on('test:event', cb);
    EventBus.emit('test:event', { value: 42 });
    expect(cb).toHaveBeenCalledWith({ value: 42 });
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('يدعم متعدد المشتركين في نفس الحدث', () => {
    const cb1 = vi.fn();
    const cb2 = vi.fn();
    EventBus.on('multi:event', cb1);
    EventBus.on('multi:event', cb2);
    EventBus.emit('multi:event', 'data');
    expect(cb1).toHaveBeenCalledWith('data');
    expect(cb2).toHaveBeenCalledWith('data');
  });

  it('إلغاء الاشتراك يمنع الاستدعاء', () => {
    const cb   = vi.fn();
    const unsub = EventBus.on('unsub:event', cb);
    unsub();
    EventBus.emit('unsub:event', 'x');
    expect(cb).not.toHaveBeenCalled();
  });

  it('emit لحدث بدون مشتركين لا يرمي خطأ', () => {
    expect(() => EventBus.emit('no:listeners', 'data')).not.toThrow();
  });

  it('خطأ في callback لا يمنع باقي المشتركين', () => {
    const badCb  = vi.fn(() => { throw new Error('oops'); });
    const goodCb = vi.fn();
    EventBus.on('error:test', badCb);
    EventBus.on('error:test', goodCb);
    expect(() => EventBus.emit('error:test', null)).not.toThrow();
    expect(goodCb).toHaveBeenCalled();
  });
});

describe('EventBus.once', () => {
  it('يُطلق مرة واحدة فقط', () => {
    const cb = vi.fn();
    EventBus.once('once:event', cb);
    EventBus.emit('once:event', 1);
    EventBus.emit('once:event', 2);
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb).toHaveBeenCalledWith(1);
  });
});
