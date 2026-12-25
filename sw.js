/* MotoPit service worker: menyimpan file aplikasi agar bisa dibuka tanpa internet.
   Data pengguna tidak lewat sini; data ada di localStorage perangkat. */
const CACHE = 'motopit-v17';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './app.css',
  './i18n.js', './data.js', './logic.js', './sync-config.js', './sync.js', './knalpot.js', './suasana.js', './menu.js', './laju.js', './pengendara.js', './motor3d.js', './landing.js', './app.js',
  './archivo-italic.woff2', './jakarta.woff2',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './logo.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Jaringan dulu (agar pembaruan cepat terlihat), cadangan dari cache saat offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});

// Ketuk notifikasi → buka MotoPit.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((list) => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow('./index.html#/');
  }));
});
