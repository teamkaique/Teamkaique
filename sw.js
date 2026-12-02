const C = "tk-v7", IMG = "tk-img", PRE = ["./", "index.html", "manifest.json", "icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => Promise.all(PRE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())) });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.hostname.endsWith("supabase.co")) return;
  if (u.origin !== location.origin) {
    if (["script", "style", "font"].includes(r.destination)) e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res })));
    // imagens dos exercícios: guarda para funcionar sem internet
    else if (r.destination === "image") e.respondWith(caches.open(IMG).then(c => c.match(r.url).then(h => h || fetch(r).then(res => { c.put(r.url, res.clone()); return res }).catch(() => h))));
    return;
  }
  e.respondWith(fetch(r, { cache: "no-cache" }).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res }).catch(() => caches.match(r).then(h => h || (r.mode === "navigate" ? caches.match("index.html") || caches.match("./") : undefined))));
});
// ---- notificações push
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {} } catch (_) { d = { title: "Pulso", body: e.data ? e.data.text() : "" } }
  e.waitUntil(self.registration.showNotification(d.title || "Pulso", { body: d.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || "./" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const alvo = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => { for (const w of ws) { if (w.url.startsWith(self.registration.scope)) { w.focus(); w.postMessage({ tipo: "abrir", url: alvo }); return } } return clients.openWindow(alvo) }));
});
