/**
 * @file crypto-service.js
 * @description طبقة التشفير الآمنة — Web Crypto API فقط، بلا مكتبات خارجية
 * @module CryptoService
 * @version 9.1
 *
 * الخوارزميات المستخدمة:
 *  - PBKDF2 (SHA-256, 310,000 iteration) لاشتقاق مفتاح AES من كلمة المرور
 *  - AES-GCM (256-bit) للتشفير/فك التشفير المصادَق
 *  - SHA-256 لحسابات الـ checksum
 *
 * دورة حياة البيانات:
 *  password + salt → PBKDF2 → CryptoKey (RAM فقط)
 *  CryptoKey + IV  → AES-GCM → ciphertext (base64, قابل للحفظ)
 */

const PBKDF2_ITERATIONS = 310_000; // NIST recommendation 2023
const SALT_LENGTH       = 16;      // bytes
const IV_LENGTH         = 12;      // bytes — AES-GCM standard
const KEY_LENGTH        = 256;     // bits

/**
 * توليد salt عشوائي آمن
 * @returns {Uint8Array}
 */
export function secureRandomSalt() {
  return crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
}

/**
 * اشتقاق مفتاح AES-GCM من كلمة مرور باستخدام PBKDF2
 * @param {string} password
 * @param {Uint8Array} salt
 * @returns {Promise<CryptoKey>}
 */
export async function generateKeyFromPassword(password, salt) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name:       'PBKDF2',
      salt:       salt,
      iterations: PBKDF2_ITERATIONS,
      hash:       'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * تشفير بيانات نصية باستخدام AES-GCM
 * @param {string} plaintext
 * @param {CryptoKey} key
 * @returns {Promise<{ciphertext: string, iv: string}>} base64 encoded
 */
export async function encryptData(plaintext, key) {
  const encoder  = new TextEncoder();
  const iv       = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const encoded  = encoder.encode(plaintext);

  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  return {
    ciphertext: _bufferToBase64(cipherBuffer),
    iv:         _bufferToBase64(iv),
  };
}

/**
 * فك تشفير بيانات باستخدام AES-GCM
 * @param {string} ciphertextB64 — base64
 * @param {string} ivB64 — base64
 * @param {CryptoKey} key
 * @returns {Promise<string>}
 */
export async function decryptData(ciphertextB64, ivB64, key) {
  const cipherBuffer = _base64ToBuffer(ciphertextB64);
  const iv           = _base64ToBuffer(ivB64);

  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    cipherBuffer
  );

  return new TextDecoder().decode(plainBuffer);
}

/**
 * تشفير كائن JSON كاملاً (helper)
 * @param {object} obj
 * @param {CryptoKey} key
 * @returns {Promise<{ciphertext: string, iv: string}>}
 */
export async function encryptObject(obj, key) {
  return encryptData(JSON.stringify(obj), key);
}

/**
 * فك تشفير كائن JSON (helper)
 * @param {string} ciphertextB64
 * @param {string} ivB64
 * @param {CryptoKey} key
 * @returns {Promise<object>}
 */
export async function decryptObject(ciphertextB64, ivB64, key) {
  const text = await decryptData(ciphertextB64, ivB64, key);
  return JSON.parse(text);
}

/**
 * حساب SHA-256 checksum لـ string
 * @param {string} text
 * @returns {Promise<string>} hex string
 */
export async function sha256(text) {
  const encoded = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// ======= helpers داخلية =======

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
