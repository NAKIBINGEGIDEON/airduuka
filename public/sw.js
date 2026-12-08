/* Airduuka service worker.
 * - Shop pages: network first, so prices and stock are always fresh; the last copy is shown when offline.
 * - Build files (/_next/static) and the site's own images: served from cache (they never change once built).
 * - Never cached: admin, API calls, cart, checkout, payment, order and tracking pages (private or money related).
 *   With no internet those show public/offline.html instead.
 * Bump VERSION to drop every old cache.
 */
const VERSION = "v1";
const PAGES = `airduuka-pages-${VERSION}`;
const ASSETS = `airduuka-assets-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png", "/icon.svg"];

// Pages that are safe to keep a copy of (public catalogue only).
const CACHEABLE_PAGES = [/^\/$/, /^\/products(\/.*)?$/, /^\/deals$/, /^\/community$/, /^\/get-app$/];
// Never touched by the service worker at all.
const BYPASS = [/^\/admin/, /^\/api\//, /^\/checkout/, /^\/pay/, /^\/order/, /^\/track/, /^\/cart/, /^\/\.well-known\//];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGES).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("airduuka-") && k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function networkFirstPage(request, url) {
  const cacheable = CACHEABLE_PAGES.some((r) => r.test(url.pathname));
  try {
    const res = await fetch(request);
    if (cacheable && res.ok && res.type === "basic") {
      const copy = res.clone();
      caches.open(PAGES).then((c) => c.put(request, copy)).then(() => trim(PAGES, 60));
    }
    return res;
  } catch (err) {
    if (cacheable) {
      const hit = await caches.match(request, { ignoreVary: true });
      if (hit) return hit;
    }
    return (await caches.match(OFFLINE_URL, { ignoreSearch: true })) || Response.error();
  }
}

async function cacheFirst(request, max) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && res.type === "basic") {
    const copy = res.clone();
    caches.open(ASSETS).then((c) => c.put(request, copy)).then(() => trim(ASSETS, max));
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // payment pages, WhatsApp, photos on other sites: browser handles them
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    // Every page goes to the network first; only public shop pages are ever saved (see CACHEABLE_PAGES).
    // Private pages (checkout, orders, admin…) get the "No internet" page instead of a saved copy.
    event.respondWith(networkFirstPage(request, url));
    return;
  }
  if (BYPASS.some((r) => r.test(url.pathname))) return;
  if (url.searchParams.has("_rsc") || request.headers.get("RSC")) return; // Next.js page data, always live

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request, 300));
    return;
  }
  if (request.destination === "image" || request.destination === "font") {
    event.respondWith(cacheFirst(request, 300));
  }
});
