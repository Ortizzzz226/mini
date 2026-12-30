/* MINI · la página se pide primero a internet para que las actualizaciones lleguen solas; sin conexión se usa la copia guardada.
   Solo toca sus propias cachés, porque comparte dominio con Galera. */
const V = "mini-samuel-2026.12.30-1311", FONTS = "mini-samuel-fonts";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/favicon-32.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("mini-samuel-") && k !== V && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const timeout = ms => new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms));
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(V);
      try {
        const res = await Promise.race([fetch(req.url, {cache: "no-cache"}), timeout(4000)]);
        if (!res.ok) throw new Error(res.status);
        await c.put("index.html", res.clone());
        return res;
      } catch (err) { return (await c.match("index.html")) || (await c.match("./")) || Response.error(); }
    })());
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(FONTS), hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req); if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res;
    })());
  } else if (url.origin === location.origin) {
    e.respondWith(caches.open(V).then(async c => (await c.match(req)) || fetch(req)));
  }
});
