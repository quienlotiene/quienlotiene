// Service worker mínimo: guarda la "cáscara" de la app para que abra rápido y sin conexión.
// Los datos y las fotos siempre vienen de Supabase (no se guardan acá).
const CACHE = "ltv-v2";
const SHELL = ["./", "index.html", "css/styles.css", "js/app.js", "js/data.js", "js/demo.js", "js/art.js", "js/config.js", "js/vendor/supabase.js",
  "fonts/bricolage-grotesque-latin-wght-normal.woff2", "fonts/figtree-latin-wght-normal.woff2", "icons/icon.svg", "manifest.webmanifest"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  // Primero la red (así siempre ves la última versión); si no hay conexión, lo guardado.
  e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; }).catch(() => caches.match(req).then((r) => r || caches.match("index.html"))));
});
