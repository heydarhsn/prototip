importScripts("lib.js", "db.js");
const CACHE = "pleyer-v6";   // app/ dəyişəndə artır
const SHELL = ["./", "app.css", "app.js", "lib.js", "db.js", "overlay.js", "mac.js", "live.js", "manifest.webmanifest", "icon-180.png", "icon-512.png"];
const SCOPE = new URL("./", self.location).pathname;

self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })));
  await self.skipWaiting();
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("pleyer-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

async function prototype(id) {
  const html = await PleyerDB.get(id);
  if (html === undefined) return Response.redirect(SCOPE, 302);
  const js = (f, data = "") => `<script src="${SCOPE}${f}"${data}></script>`, { v } = await PleyerDB.meta(id) || {};
  const live = v ? js("db.js") + js("mac.js") + js("live.js", ` data-id="${id}" data-v="${v}"`) : "";
  return new Response(PleyerLib.withPlayer(html, js("lib.js") + js("overlay.js") + live),
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  const id = PleyerLib.idFromPath(url.pathname, SCOPE);
  if (id && e.request.mode === "navigate") return e.respondWith(prototype(id));
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
