// Substitui o app antigo instalado neste endereço: apaga o cache e passa a buscar tudo da rede,
// para que a página de redirecionamento abra mesmo em quem já tinha o app instalado.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.clients.claim();
    for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url);
  })());
});
self.addEventListener("fetch", () => {});
