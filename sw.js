/* 预防医学刷题 Service Worker
 * 目标：只要用户刷新，就拿线上最新版本；同时断网时还能用缓存继续刷题。
 * 做法：同源资源一律网络优先，并给请求加一个随机查询参数，绕开 CDN / 浏览器缓存；
 *       成功后再写回缓存（用原 URL 做 key），断网时回退到缓存。
 */
const CACHE = 'yufang-quiz-1.0.1-20261215235051';
const SCOPE_INDEX = new URL('./index.html', self.location.href).href;
const CORE = [
  './',
  './index.html',
  './app.css',
  './app.js',
  './data.js',
  './manifest.webmanifest',
  './icon.svg',
  './version.json'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.indexOf('yufang-quiz-') === 0 && key !== CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function freshUrl(url) {
  const u = new URL(url);
  u.searchParams.set('_', Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
  return u.href;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 版本检查文件不经过 SW 缓存，页面自己会用带时间戳的 URL 去要
  if (url.pathname.endsWith('/version.json')) return;

  event.respondWith(
    fetch(freshUrl(req.url), { cache: 'no-store', credentials: 'same-origin' })
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          const cacheKey = req.mode === 'navigate' ? SCOPE_INDEX : req;
          caches.open(CACHE).then((cache) => cache.put(cacheKey, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => {
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return caches.match(SCOPE_INDEX).then((fallback) => fallback || new Response(
            '现在离线了，联网后再刷新试试。',
            { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
          ));
        }
        return new Response('现在离线了，联网后再试。', {
          status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }))
  );
});
