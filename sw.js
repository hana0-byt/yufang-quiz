/* 旧预防医学站根级 Service Worker 的退场脚本。
   新访问者不会注册它；旧访问者的浏览器在检查旧 sw.js 更新时会拿到这份脚本，
   激活后清掉旧缓存并注销自己，避免旧 SW 继续接管总站和病理解剖学子路径。 */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (key) {
          return key.indexOf('yufang-quiz-') === 0;
        }).map(function (key) {
          return caches.delete(key);
        }));
      })
      .then(function () {
        return self.registration.unregister();
      })
  );
});
