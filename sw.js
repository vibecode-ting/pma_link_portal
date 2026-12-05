self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  var clearCaches = (typeof caches !== 'undefined')
    ? caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (key) { return caches.delete(key); }));
      })
    : Promise.resolve();
  event.waitUntil(
    clearCaches.then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function () {
  // Pass-through: keeps GitLab Pages updates always fresh while enabling PWA installability
});
