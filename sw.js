/* MultiNote – Offline: erst Netz, sonst Kopie aus dem Speicher. Daten (/api) nie zwischenspeichern. */
importScripts('version.js');
const CACHE = 'multinote-' + self.MULTINOTE_VERSION;
const DATEIEN = ['./', 'index.html', 'styles.css', 'version.js', 'zip.js', 'daten.js', 'rechner.js', 'vorlagen.js', 'tabelle.js', 'listen3.js', 'beispiele.js', 'app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => { const k = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
