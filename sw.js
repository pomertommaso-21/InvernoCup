/* Tiene una copia dell'app sul telefono, cosi' si apre anche senza rete.
   App: prima la rete, se non risponde in 3 secondi la copia. Stemmi: prima la copia. Risultati: sempre dalla rete. */
var C = "inverno-v7";
var BASE = ["./", "app.css", "app.js", "data.json", "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "sofia.woff2", "sofia-stretto.woff2"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(BASE.map(function (u) { return new Request(u, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf("inverno-") === 0 && x !== C; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.hostname === "ulmilano.it") {
    if (u.pathname.indexOf("/wp-content/") !== 0) return;
    e.respondWith(caches.open(C).then(function (c) { return c.match(r).then(function (h) { return h || fetch(r).then(function (x) { if (x.ok || x.type === "opaque") c.put(r, x.clone()); return x; }); }); }));
    return;
  }
  if (u.origin !== location.origin) return;
  var k = r.mode === "navigate" ? "./" : r;
  e.respondWith(caches.open(C).then(function (c) {
    return c.match(k).then(function (h) {
      var rete = fetch(r, r.mode === "navigate" ? {} : { cache: "no-cache" }).then(function (x) { if (x.ok) c.put(k, x.clone()); return x; });
      if (!h) return rete;
      return Promise.race([rete.catch(function () { return h; }), new Promise(function (ok) { setTimeout(function () { ok(h); }, 3000); })]);
    });
  }));
});
