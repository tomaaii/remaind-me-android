/* Service worker INGATKAN AKU — cache kerangka aplikasi agar terbuka instan & tetap tampil saat offline.
   Panggilan ke Google Apps Script (lintas domain) TIDAK di-cache. Naikkan VERSI saat ada pembaruan besar. */
const VERSI = 'remaindme-v24';
const ASET = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/api.js', 'js/libur.js', 'js/sholat.js', 'js/app.js', 'js/quran.js', 'js/hijri.js', 'fonts/amiri-quran.woff2', 'fonts/uthmanic-hafs.woff2',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // GAS & Google Fonts: langsung ke jaringan

  // stale-while-revalidate: tampil dari cache dulu, perbarui di latar belakang
  e.respondWith(
    caches.open(VERSI).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((hit) => {
        const jaringan = fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => hit || (req.mode === 'navigate' ? cache.match('index.html') : undefined));
        return hit || jaringan;
      })
    )
  );
});
