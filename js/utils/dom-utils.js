/**
 * dom-utils.js — أدوات DOM الآمنة
 * لا innerHTML مع بيانات المستخدم → نستخدم createElement
 */

/** إنشاء عنصر مع attributes وأطفال اختيارية */
export function el(tag, attrs = {}, ...children) {
  const elem = document.createElement(tag);

  for (const [key, val] of Object.entries(attrs)) {
    if (key === 'className')    elem.className = val;
    else if (key === 'dataset') Object.assign(elem.dataset, val);
    else if (key.startsWith('on')) {
      // لا نستخدم innerHTML مطلقاً — نستخدم addEventListener
      elem.addEventListener(key.slice(2).toLowerCase(), val);
    }
    else elem.setAttribute(key, val);
  }

  for (const child of children) {
    if (child == null) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      elem.appendChild(document.createTextNode(String(child)));
    } else if (child instanceof Node) {
      elem.appendChild(child);
    }
  }
  return elem;
}

/** إفراغ عنصر بأمان */
export function empty(parent) {
  while (parent.firstChild) parent.removeChild(parent.firstChild);
}

/** التحقق من النص قبل عرضه (XSS prevention) */
export function safeText(str) {
  return String(str ?? '').trim();
}

/** عرض نص مستخدم بأمان عبر textContent */
export function setText(elemOrId, text) {
  const elem = typeof elemOrId === 'string'
    ? document.getElementById(elemOrId)
    : elemOrId;
  if (elem) elem.textContent = safeText(text);
}

/** $() shorthand */
export const $ = id => document.getElementById(id);

/** $$() shorthand */
export const $$ = sel => document.querySelectorAll(sel);
