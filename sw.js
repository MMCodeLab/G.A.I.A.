var C = 'gaia-beta3';
var SHELL = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/app.js', 'js/city.js', 'js/plan.js', 'js/share.js', 'data/cities.json', 'data/madrid.json', 'data/paris.json', 'data/vienna.json', 'data/london.json', 'data/rome.json', 'data/tokyo.json', 'data/newyork.json', 'data/cairo.json', 'data/rio.json', 'versions.json', 'manifest.webmanifest', 'icons/icon-192.png'];
var CDN = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(C).then(function (c) { return c.addAll(SHELL); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin === location.origin) {
    // file del sito: prima la rete (gli aggiornamenti arrivano subito), se sei offline la cache
    e.respondWith(fetch(r).then(function (res) {
      var cp = res.clone(); caches.open(C).then(function (c) { c.put(r, cp); }); return res;
    }).catch(function () { return caches.match(r); }));
  } else if (CDN.indexOf(u.hostname) > -1) {
    // librerie e texture del globo: prima la cache
    e.respondWith(caches.match(r).then(function (hit) {
      return hit || fetch(r).then(function (res) {
        var cp = res.clone(); caches.open(C).then(function (c) { c.put(r, cp); }); return res;
      });
    }));
  }
});
