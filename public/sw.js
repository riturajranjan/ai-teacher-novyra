/**
 * Hand-written service worker (no Workbox/Serwist — this project builds on
 * Turbopack, and Serwist currently requires webpack). Batch 1 scope only:
 * cache-first for static assets, network-first-with-offline-fallback for
 * navigations, and a strict allowlist everywhere else.
 *
 * SECURITY: this fetch handler only ever calls respondWith() for the two
 * allowlisted cases below (static assets, navigations). Every other request
 * — /api/*, Server Action POSTs, /admin/*, auth routes — is left completely
 * untouched, so the browser handles it exactly as if this worker didn't
 * exist. Never widen this to a blanket catch-all.
 */

const CACHE_VERSION = "v1";
const STATIC_CACHE = `novyra-static-${CACHE_VERSION}`;
const SHELL_CACHE = `novyra-shell-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline";

const STATIC_EXTENSIONS = /\.(?:js|css|woff2?|png|jpg|jpeg|svg|ico)$/;

function isStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/_next/static/") ||
      url.pathname.startsWith("/icons/") ||
      STATIC_EXTENSIONS.test(url.pathname))
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== STATIC_CACHE && key !== SHELL_CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(STATIC_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstNavigation(request) {
  try {
    return await fetch(request);
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    return caches.match(OFFLINE_URL);
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
  }
});
