const CACHE = "elgontv-v3";
const FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png",
    "./mtn.png",
    "./airtel.png"
];

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE).then(function (cache) {
            // add one by one so a missing file (like a logo) does not break install
            return Promise.all(FILES.map(function (f) {
                return cache.add(f).catch(function () {});
            }));
        })
    );
    self.skipWaiting();
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.filter(function (k) { return k !== CACHE; })
                .map(function (k) { return caches.delete(k); }));
        })
    );
    self.clients.claim();
});

// Network first, fall back to the saved copy when offline.
// Only our own files are handled; Firebase requests go straight to the network.
self.addEventListener("fetch", function (event) {
    const req = event.request;
    if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

    event.respondWith(
        fetch(req).then(function (res) {
            const copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
            return res;
        }).catch(function () {
            return caches.match(req).then(function (hit) {
                return hit || caches.match("./index.html");
            });
        })
    );
});
