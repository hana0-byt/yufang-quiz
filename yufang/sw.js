/* 预防医学刷题 Service Worker
 * 策略：缓存优先 + 后台更新（stale-while-revalidate）。
 * 打开页面先用缓存秒开，不再等网络（避免慢网白屏/卡顿），
 * 同时后台拉最新版写回缓存，下次打开就是新版。
 * 点「刷新」更新时页面会先清缓存再重载，保证一次到位。
 * version.json 不经过 SW，页面自己带时间戳检查版本。
 */
const CACHE = 'studyhub-yufang-2.0.0-20261224011500';
const SCOPE_INDEX = new URL('./index.html', self.location.href).href;
const CORE = [
  './',
  './index.html',
  '../focus.js?v=2.0.0',
  '../room.css?v=2.0.0',
  './app.css?v=2.0.0',
  './app.js?v=2.0.0',
  './data.js?v=2.0.0',
  './data-knowledge.js?v=2.0.0',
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
        keys.filter((key) => key.indexOf('studyhub-yufang-') === 0 && key !== CACHE)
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
  if (url.pathname.endsWith('/version.json') || url.pathname.startsWith('/api/')) return;

  const cacheKey = req.mode === 'navigate' ? SCOPE_INDEX : req;
  const network = fetch(freshUrl(req.url), { cache: 'no-store', credentials: 'same-origin' })
    .then((res) => {
      if (res && res.ok) {
        const clone = res.clone();
        caches.open(CACHE).then((cache) => cache.put(cacheKey, clone)).catch(() => {});
      }
      return res;
    });

  event.respondWith(
    caches.match(cacheKey).then((cached) => {
      if (cached) {
        // 有缓存：立刻返回，后台更新（失败也不影响当前页面）
        network.catch(() => {});
        return cached;
      }
      // 没缓存：等网络；断网给离线提示
      return network.catch(() => {
        if (req.mode === 'navigate') {
          return caches.match(SCOPE_INDEX).then((fallback) => fallback || new Response(
            '现在离线了，联网后再刷新试试。',
            { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
          ));
        }
        return new Response('现在离线了，联网后再试。', {
          status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      });
    })
  );
});
