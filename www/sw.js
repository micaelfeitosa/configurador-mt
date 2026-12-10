/* Service worker do Configurador MT (PWA/web).
   Só é registrado quando NÃO está dentro do Capacitor (ver ponte do app
   em index.html). No app Android, o WebView já serve os arquivos locais. */
const CACHE = 'configurador-mt-v1';
const PRECACHE = [
  './',
  'index.html',
  'catalogo.json',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'vendor/three.min.js',
  'vendor/pdf.min.js',
  'vendor/pdf.worker.min.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || e.request.method !== 'GET') return;
  // catalogo.json: tenta a rede primeiro (catálogo pode mudar), com fallback ao cache.
  if (url.pathname.endsWith('catalogo.json')) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }
  // resto: cache primeiro, rede como fallback.
  e.respondWith(
    caches.match(e.request).then(
      (hit) => hit || fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
    )
  );
});
