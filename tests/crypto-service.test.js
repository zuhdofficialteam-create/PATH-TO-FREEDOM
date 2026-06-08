/**
 * crypto-service.test.js — اختبارات طبقة التشفير
 */
import { describe, it, expect } from 'vitest';
import {
  secureRandomSalt,
  generateKeyFromPassword,
  encryptData,
  decryptData,
  encryptObject,
  decryptObject,
  sha256,
} from '../js/core/crypto-service.js';

describe('secureRandomSalt', () => {
  it('يُنتج 16 بايت عشوائي', () => {
    const salt = secureRandomSalt();
    expect(salt).toBeInstanceOf(Uint8Array);
    expect(salt.byteLength).toBe(16);
  });

  it('ينتج قيماً مختلفة في كل مرة', () => {
    const a = secureRandomSalt();
    const b = secureRandomSalt();
    expect(Array.from(a)).not.toEqual(Array.from(b));
  });
});

describe('generateKeyFromPassword', () => {
  it('يُنتج CryptoKey من كلمة مرور وsalt', async () => {
    const salt = secureRandomSalt();
    const key  = await generateKeyFromPassword('testPassword123', salt);
    expect(key).toBeDefined();
    expect(key.type).toBe('secret');
    expect(key.algorithm.name).toBe('AES-GCM');
  });

  it('نفس الكلمة ونفس الـsalt → نفس المفتاح (قابل للتشفير/فك التشفير)', async () => {
    const salt = secureRandomSalt();
    const key1 = await generateKeyFromPassword('password', salt);
    const key2 = await generateKeyFromPassword('password', salt);
    // التحقق غير المباشر: نشفر بـkey1 ونفك بـkey2
    const { ciphertext, iv } = await encryptData('test', key1);
    const plaintext = await decryptData(ciphertext, iv, key2);
    expect(plaintext).toBe('test');
  });
});

describe('encryptData / decryptData', () => {
  it('يُشفر ثم يفك تشفير نص عادي', async () => {
    const salt = secureRandomSalt();
    const key  = await generateKeyFromPassword('secret', salt);
    const original = 'مسار التحرر — بيانات سرية';

    const { ciphertext, iv } = await encryptData(original, key);
    expect(ciphertext).toBeTruthy();
    expect(iv).toBeTruthy();
    expect(ciphertext).not.toBe(original);

    const decrypted = await decryptData(ciphertext, iv, key);
    expect(decrypted).toBe(original);
  });

  it('كلمة مرور خاطئة → رمي خطأ عند فك التشفير', async () => {
    const salt = secureRandomSalt();
    const key1 = await generateKeyFromPassword('correct', salt);
    const key2 = await generateKeyFromPassword('wrong',   salt);

    const { ciphertext, iv } = await encryptData('secret data', key1);
    await expect(decryptData(ciphertext, iv, key2)).rejects.toThrow();
  });

  it('لا يُنتج نفس النص المشفر مرتين (IV عشوائي)', async () => {
    const salt = secureRandomSalt();
    const key  = await generateKeyFromPassword('pass', salt);
    const r1 = await encryptData('same text', key);
    const r2 = await encryptData('same text', key);
    expect(r1.ciphertext).not.toBe(r2.ciphertext);
    expect(r1.iv).not.toBe(r2.iv);
  });
});

describe('encryptObject / decryptObject', () => {
  it('يُشفر ويفك تشفير كائن JSON', async () => {
    const salt = secureRandomSalt();
    const key  = await generateKeyFromPassword('objPass', salt);
    const obj  = { name: 'مسار', pages: [1, 2, 3], nested: { a: true } };

    const { ciphertext, iv } = await encryptObject(obj, key);
    const result = await decryptObject(ciphertext, iv, key);

    expect(result).toEqual(obj);
  });
});

describe('sha256', () => {
  it('يُنتج hash ثابت لنفس النص', async () => {
    const h1 = await sha256('hello');
    const h2 = await sha256('hello');
    expect(h1).toBe(h2);
    expect(h1.length).toBe(64); // hex string
  });

  it('hash مختلف لنصوص مختلفة', async () => {
    const h1 = await sha256('hello');
    const h2 = await sha256('world');
    expect(h1).not.toBe(h2);
  });
});
