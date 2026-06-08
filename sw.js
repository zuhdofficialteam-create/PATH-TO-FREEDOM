/**
 * sw.js — Service Worker v10.0 (High-Performance)
 * ⚡ Precache الأصول الأساسية فقط في install
 * ⚡ استراتيجيات مُحسَّنة لكل نوع أصل
 * ⚡ دعم كامل للـ Offline Experience
 */

const CACHE_VERSION  = 'v11.0';
const STATIC_CACHE   = `masar-static-${CACHE_VERSION}`;
const MODULES_CACHE  = `masar-modules-${CACHE_VERSION}`;

const FALLBACK_CACHE = `masar-fallback-${CACHE_VERSION}`;
const ALL_CACHES = [STATIC_CACHE, MODULES_CACHE, FALLBACK_CACHE];

// ✅ Precache: فقط الملفات الحيوية في install (أسرع install)
const CRITICAL_ASSETS = [
  './index.html',
  './manifest.json',
  './css/fonts.css',
  './css/themes.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/pages.css',
  './css/responsive.css',
  './css/inline-fixes.css',
  './assets/fonts/cairo-arabic-400-normal.woff2',
  './assets/fonts/cairo-arabic-700-normal.woff2',
  './assets/fonts/cairo-latin-400-normal.woff2',
  './assets/fonts/cairo-latin-500-normal.woff2',
  './assets/fonts/cairo-latin-600-normal.woff2',
  './assets/fonts/amiri-arabic-400-normal.woff2',
  './assets/fonts/amiri-arabic-700-normal.woff2',
];

// موديولات JS — تُكاش بـ Stale-While-Revalidate عند أول طلب
const JS_MODULES = [
  './js/main.js',
  './js/app-core.js',
  './js/core/config.js',
  './js/core/event-bus.js',
  './js/core/auth-service.js',
  './js/core/crypto-service.js',
  './js/core/state-manager.js',
  './js/core/storage-manager.js',
  './js/modules/i18n.js',
  './js/modules/ui-controller.js',
  './js/modules/ui-progress.js',
  './js/modules/tracker-module.js',
  './js/modules/grid30-module.js',
  './js/modules/gamification.js',
  './js/modules/checklists.js',
  './js/modules/rescue-steps.js',
  './js/modules/photo-handler.js',
  './js/modules/input-sync.js',
  './js/modules/profile.js',
  './js/modules/gates-module.js',
  './js/modules/blog-module.js',
  './js/modules/export-import.js',
  './js/modules/map-renderer.js',
  './js/modules/particles.js',
  './js/utils/dom-utils.js',
  './js/utils/throttle.js',
  './js/utils/animation-utils.js',
  './js/utils/performance.js',
];

const LOCALE_ASSETS = ['./locales/ar.json', './locales/en.json'];

// ===== Install: Precache الأصول الحيوية فقط =====
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const [staticCache, modulesCache, localesCache, fallbackCache] = await Promise.all([
      caches.open(STATIC_CACHE),
      caches.open(MODULES_CACHE),
      caches.open(LOCALES_CACHE),
      caches.open(FALLBACK_CACHE),
    ]);

    // نُحاول Precache الكل — لكن لا نفشل إذا واحد تعذّر
    await Promise.allSettled([
      staticCache.addAll(CRITICAL_ASSETS),
      modulesCache.addAll(JS_MODULES),
      localesCache.addAll(LOCALE_ASSETS),
      fallbackCache.add('./index.html'),
    ]);

    await self.skipWaiting();
  })());
});

// ===== Activate: تنظيف الكاشات القديمة =====
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(k => !ALL_CACHES.includes(k)).map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

// ===== Fetch: استراتيجيات ذكية =====
self.addEventListener('fetch', event => {
  const { request } = event;
  if (!request.url.startsWith('http')) return;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const path = url.pathname;

  // صفحات HTML — Network First + HTML fallback
  if (request.destination === 'document' || path.endsWith('.html') || path === '/') {
    event.respondWith(documentStrategy(request));
    return;
  }

  // الخطوط والصور والـ CSS — Cache First (لا تتغير)
  if (isStaticAsset(path)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // الترجمات — Network First (تتغير عند التحديثات)
  if (path.includes('/locales/')) {
    event.respondWith(networkFirst(request, LOCALES_CACHE, '{}'));
    return;
  }

  // موديولات JS — Stale While Revalidate (سريع + محدّث)
  if (path.includes('/js/')) {
    event.respondWith(staleWhileRevalidate(request, MODULES_CACHE));
    return;
  }

  // كل شيء آخر — Stale While Revalidate
  event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
});

// ===== استراتيجيات التخزين =====

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return new Response('Offline', { status: 503 });
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  // تحديث في الخلفية دائماً
  const fetchPromise = fetch(request).then(response => {
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => null);
  return cached || await fetchPromise || new Response('Offline', { status: 503 });
}

async function networkFirst(request, cacheName, fallbackBody = 'Offline') {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request);
    return cached || new Response(fallbackBody, {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function documentStrategy(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const fallback = await caches.open(FALLBACK_CACHE);
      fallback.put('./index.html', response.clone());
    }
    return response;
  } catch {
    const fallback = await caches.open(FALLBACK_CACHE);
    return await fallback.match('./index.html') ||
           new Response('<h1>Offline</h1>', { status: 503, headers: { 'Content-Type': 'text/html' } });
  }
}

function isStaticAsset(path) {
  return path.includes('/assets/') ||
         path.includes('/css/') ||
         /\.(woff2?|ttf|eot|png|jpg|jpeg|webp|svg|gif|ico)$/.test(path);
}
