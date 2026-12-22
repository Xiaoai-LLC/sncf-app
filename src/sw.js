// Service worker of the app. Its scope is the app's own base, so the site is never affected.
//
// It stores only the app's code: the page, scripts and styles. Data always comes from the server,
// which authorizes every request, and is never stored: a revoked permission takes effect at once
// and nothing private is left on the device.
//
// build/config.ts fills in the placeholders.
const PREFIX = "sncf-app-";
const CACHE = PREFIX + "__VERSION__";
const PAGE = "__BASE__";
const ASSETS = PAGE + "assets/";
const SHELL = ["__SHELL__"];
const PAGE_TIMEOUT_MS = 4000;

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL.map((path) => new Request(path, { cache: "reload" })))),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key)),
        ),
      ),
  );
});

/** The newest page while the network answers in time, otherwise the stored one. */
async function page(request) {
  const network = fetch(request);
  const timeout = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT_MS));
  const response = await Promise.race([network, timeout]).catch(() => undefined);
  if (response && response.status < 500) return response;
  return (await (await caches.open(CACHE)).match(PAGE)) || network;
}

/** File names contain a content hash, so a stored file never goes stale. */
async function asset(request) {
  const cache = await caches.open(CACHE);
  const stored = await cache.match(request);
  if (stored) return stored;
  const response = await fetch(request);
  // The server answers unknown addresses with the site's page; that is not the file.
  if (response.ok && !(response.headers.get("content-type") || "").includes("text/html"))
    await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname.startsWith(PAGE)) event.respondWith(page(request));
  else if (url.pathname.startsWith(ASSETS)) event.respondWith(asset(request));
});
