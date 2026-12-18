/* Gurukrupa Xerox & Soham Multiservices — Legacy PWA Cleanup Service Worker (v6.0.2-cleanup)
 * Automatically unregisters previously installed website service workers and removes only
 * legacy `gkx-*` PWA caches so returning visitors receive the normal live website. */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    try {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) => /^gkx-(static|pages|images)-/i.test(n))
          .map((n) => caches.delete(n)),
      );
    } catch (_) {}
    try {
      await self.registration.unregister();
    } catch (_) {}
    try {
      const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clientList) {
        client.navigate(client.url).catch(() => {});
      }
    } catch (_) {}
  })());
});
