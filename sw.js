/* Laboratorio Casorati — service worker leggero.
   Strategia: network-first per la shell statica (mai versioni vecchie bloccate),
   cache solo come fallback offline. API/dati Supabase mai intercettati.
   Eccezione: le FOTO pubbliche dello Storage (bucket media) vanno in
   cache-first in una cache separata con tetto: i nomi file sono unici
   e immutabili, quindi niente versioni vecchie; la seconda visita è
   istantanea anche per le foto vecchie senza anteprima leggera.
   Video e file grandi NON vengono mai cachati. */
const CACHE = "laboratorio-casorati-shell-v50";
const MEDIA_CACHE = "laboratorio-casorati-media-v1";
const MEDIA_MAX_ENTRIES = 150;
const MEDIA_MAX_BYTES = 8 * 1024 * 1024;
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg?v=20261227b",
  "./logo-casorati.svg?v=20261227b"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE && k !== MEDIA_CACHE)
          .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trimMediaCache(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MEDIA_MAX_ENTRIES; i++) {
    await cache.delete(keys[i]); /* via le più vecchie (FIFO) */
  }
}
function isMediaImage(url, request) {
  return url.hostname.endsWith(".supabase.co") &&
    url.pathname.includes("/storage/v1/object/public/media/") &&
    (request.destination === "image" ||
     /\.(jpe?g|png|webp|gif|avif)$/i.test(url.pathname));
}
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;
  /* Foto Storage: cache-first (nomi immutabili). Solo immagini piccole/
     medie: niente video, niente originali enormi in cache. */
  if (isMediaImage(url, event.request)) {
    event.respondWith((async () => {
      const cache = await caches.open(MEDIA_CACHE);
      const hit = await cache.match(event.request);
      if (hit) return hit;
      const response = await fetch(event.request);
      const len = Number(response.headers.get("content-length") || 0);
      if (response.ok && response.type === "cors" &&
          (!len || len <= MEDIA_MAX_BYTES)) {
        const saving = cache.put(event.request, response.clone())
          .then(() => trimMediaCache(cache)).catch(() => {});
        try { event.waitUntil(saving); } catch (_) { /* già in corso */ }
      }
      return response;
    })());
    return;
  }
  /* Solo GET dello stesso dominio: Supabase/API/esterni passano diretti. */
  if (url.origin !== self.location.origin) return;
  const isShell = SHELL.some((path) =>
    url.pathname.endsWith(path.replace("./", "/")) ||
    (path === "./" && url.pathname.endsWith("/")));
  if (!isShell && event.request.mode !== "navigate") return;
  event.respondWith(
    /* no-store: GitHub Pages manda cache HTTP; senza, l'app dalla
       Home puo' riaprire la shell vecchia. Rete prima, cache solo
       offline (sotto). */
    fetch(event.request, { cache: "no-store" })
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request)
        .then((cached) => cached || caches.match("./index.html")))
  );
});
