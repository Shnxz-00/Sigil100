/* SIGIL/100 service worker: network-first page (offline fallback), cache-first covers. */
const VERSION = "v1";
const PAGES = `sigil100-pages-${VERSION}`;
const COVERS = `sigil100-covers-${VERSION}`;
const MAX_COVERS = 300;
const COVER_HOST = "i.scdn.co";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.add("./"))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith("sigil100-") && k !== PAGES && k !== COVERS).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate" && url.origin === self.location.origin) event.respondWith(page(request));
  else if (url.hostname === COVER_HOST) event.respondWith(cover(request));
  // everything else (lyrics included) goes straight to the network
});

async function page(request) {
  const cache = await caches.open(PAGES);
  const url = new URL(request.url);
  const key = url.origin + url.pathname; // ignore ?query so copies don't pile up
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(key, response.clone()); // never cache 404s or errors
    return response;
  } catch {
    return (await cache.match(key)) || (await cache.match("./")) || Response.error();
  }
}

async function cover(request) {
  const cache = await caches.open(COVERS);
  const hit = await cache.match(request.url, { ignoreVary: true });
  if (hit) return hit;
  const response = await fetch(request);
  // CORS responses only: opaque ones bloat storage quota and can hide failures
  if (response.ok && response.type === "cors") {
    cache.put(request.url, response.clone()).then(() => trim(cache));
  }
  return response;
}

async function trim(cache) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_COVERS)).map((key) => cache.delete(key)));
}
