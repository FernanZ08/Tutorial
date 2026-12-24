/* Laboratorio Casorati — service worker leggero.
   Strategia: network-first per la shell statica (mai versioni vecchie bloccate),
   cache solo come fallback offline. Le richieste a Supabase e a domini esterni
   NON vengono mai intercettate né salvate in cache. */
const CACHE = "laboratorio-casorati-shell-v40";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg?v=20261224an",
  "./logo-casorati.svg?v=20261224an"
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
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  /* Solo GET dello stesso dominio: Supabase/API/esterni passano diretti. */
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  const isShell = SHELL.some((path) =>
    url.pathname.endsWith(path.replace("./", "/")) ||
    (path === "./" && url.pathname.endsWith("/")));
  if (!isShell && event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request)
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
