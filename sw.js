/* Service Worker für Messmanns Wetter:
   - App-Dateien (Seite, Frosch-Bilder, Symbole) werden zwischengespeichert,
     damit die App sofort und auch ohne Netz startet.
   - Die Seite selbst wird immer zuerst frisch aus dem Netz geholt,
     damit Änderungen automatisch ankommen.
   - Wetterdaten und Karten kommen immer live aus dem Netz. */
const CACHE = "wetter-v3";
const FILES = [
  "./", "./index.html", "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png", "./icons/favicon-64.png",
  ...["standard","sonne","regen","gewitter","schnee","nebel","nacht","wind","frost","hitze","wolken"]
    .map(n => `./frosch/${n}.png`)
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  // Seite: erst Netz (für Updates), bei fehlendem Netz aus dem Zwischenspeicher
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put("./index.html", copy));
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Bilder und Symbole: aus dem Zwischenspeicher, sonst aus dem Netz
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
