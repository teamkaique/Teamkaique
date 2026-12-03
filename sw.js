const C = "tk-v8", IMG = "tk-img", VID = "tk-vid", PRE = ["./", "index.html", "manifest.json", "icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => Promise.all(PRE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())) });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== IMG && k !== VID).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.hostname.endsWith("supabase.co")) {
    // vídeos e logos públicos: baixa uma vez e guarda no celular (cada arquivo tem nome único)
    if (/\/storage\/v1\/object\/public\/(videos|marca)\//.test(u.pathname)) e.respondWith(guardado(r, u));
    return;
  }
  if (u.origin !== location.origin) {
    if (["script", "style", "font"].includes(r.destination)) e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res })));
    // imagens dos exercícios: guarda para funcionar sem internet
    else if (r.destination === "image") e.respondWith(caches.open(IMG).then(c => c.match(r.url).then(h => h || fetch(r).then(res => { c.put(r.url, res.clone()); return res }).catch(() => h))));
    return;
  }
  e.respondWith(fetch(r, { cache: "no-cache" }).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res }).catch(() => caches.match(r).then(h => h || (r.mode === "navigate" ? caches.match("index.html") || caches.match("./") : undefined))));
});
async function guardado(r, u) {
  const url = u.origin + u.pathname, c = await caches.open(VID);
  let res = await c.match(url);
  if (!res) {
    try {
      const net = await fetch(url, { mode: "cors", credentials: "omit" });
      if (!net.ok || net.status !== 200) return net;
      await c.put(url, net.clone()); res = net; aparar(c);
    } catch (e) { return fetch(r) }
  }
  const rg = r.headers.get("range");
  if (!rg) return res;
  // o player de vídeo pede pedaços (Range): responde com o trecho do arquivo guardado
  const b = await res.clone().blob(), m = /bytes=(\d*)-(\d*)/.exec(rg) || [], ini = m[1] ? +m[1] : 0, fim = m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1;
  if (ini >= b.size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${b.size}` } });
  return new Response(b.slice(ini, fim + 1), { status: 206, headers: { "Content-Type": res.headers.get("Content-Type") || "video/mp4", "Content-Range": `bytes ${ini}-${fim}/${b.size}`, "Content-Length": String(fim - ini + 1), "Accept-Ranges": "bytes" } });
}
async function aparar(c) { try { const ks = await c.keys(); if (ks.length > 80) for (const k of ks.slice(0, ks.length - 80)) await c.delete(k) } catch (e) { } }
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
