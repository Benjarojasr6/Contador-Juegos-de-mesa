/* Service worker: guarda la app para usarla sin internet y avisa cuando hay una versión nueva.
   Para publicar una actualización cambia APP_VERSION en version.js y sube los archivos. */
importScripts('version.js');
var VERSION = APP_VERSION;
var CACHE = 'cuaderno-' + VERSION, FONTS = 'cuaderno-fuentes';
var SHELL = ['./', 'index.html', 'style.css', 'app.js', 'art.js', 'logic.js', 'version.js', 'cover.png', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'dragons/1.jpg', 'dragons/2.jpg', 'dragons/3.jpg', 'dragons/4.jpg', 'dragons/5.jpg', 'dragons/6.jpg', 'dragons/7.jpg', 'dragons/8.jpg', 'dragons/9.jpg'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })); }));
});
self.addEventListener('message', function (e) { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== FONTS; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (hit) { return hit || fetch(r).catch(function () { return caches.match('index.html'); }); }));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONTS).then(function (c) { return c.match(r).then(function (hit) { var net = fetch(r).then(function (res) { if (res && res.status === 200) c.put(r, res.clone()); return res; }).catch(function () { return hit; }); return hit || net; }); }));
  }
});
