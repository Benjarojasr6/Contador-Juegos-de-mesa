/* Service worker: primero la red (siempre la última versión), y si no hay internet usa lo guardado. */
var CACHE = 'cuaderno-mesa-v1';
var SHELL = ['./', 'index.html', 'style.css', 'app.js', 'art.js', 'logic.js', 'cover.png', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'dragons/1.jpg', 'dragons/2.jpg', 'dragons/3.jpg', 'dragons/4.jpg', 'dragons/5.jpg', 'dragons/6.jpg', 'dragons/7.jpg', 'dragons/8.jpg', 'dragons/9.jpg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r && r.status === 200 && (r.type === 'basic' || r.type === 'cors')) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
    return r;
  }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); }); }));
});
