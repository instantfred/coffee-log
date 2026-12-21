// Coffee Log service worker — minimal offline support + installability.
// Bump CACHE when the precache list or caching policy changes to purge older caches.
const CACHE = "coffee-log-v3";
const PRECACHE = [
  "/offline.html",
  "/icons/icon-192.png?v=2",
  "/icons/icon-512.png?v=2",
  "/icons/maskable-512.png?v=2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin GET; Supabase/auth and POST requests pass through.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Page navigations: never store authenticated HTML in Cache Storage so private
  // brews/notes cannot persist after sign-out on shared devices. Fall back only
  // to the static offline page when the network is unreachable.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match("/offline.html").then((offline) => offline || Response.error()),
      ),
    );
    return;
  }

  // Public static assets only: cache-first, then network.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
});
