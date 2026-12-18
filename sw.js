const prefix = "hkust-fyp-";
const version = prefix + "v2.1.1";
const files = [
  "./",
  "index.html",
  "assets/thunderdora.svg",
  "LICENSE",
  "manifest.webmanifest",
  "assets/css/base.css",
  "assets/css/calculator.css",
  "assets/js/config.js",
  "assets/js/core.js",
  "assets/js/parser.js",
  "assets/js/icons.js",
  "assets/js/app.js",
  "assets/js/dialogs.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(version).then((cache) => cache.addAll(files))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    !files.some((path) => new URL(path, self.registration.scope).href === e.request.url)
  )
    return;
  e.respondWith(fetch(e.request).catch(async () => (await caches.open(version)).match(e.request)));
});
