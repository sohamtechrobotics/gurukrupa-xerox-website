/* Gurukrupa Xerox & Soham Multiservices — PWA Service Worker (Gurukrupa 5.1)
 * Security-strict: NEVER intercepts non-GET requests, cross-origin APIs, Supabase auth/REST/functions/storage,
 * Owner Control Centre (admin.html), Customer Dashboard (dashboard.html), or auth flows. */

const CACHE_VERSION = "v6.0.0";
const STATIC_CACHE = `gkx-static-${CACHE_VERSION}`;
const PAGES_CACHE = `gkx-pages-${CACHE_VERSION}`;
const IMAGES_CACHE = `gkx-images-${CACHE_VERSION}`;
const ACTIVE_CACHES = new Set([STATIC_CACHE, PAGES_CACHE, IMAGES_CACHE]);

const MAX_PAGES_ENTRIES = 20;
const MAX_IMAGES_ENTRIES = 40;

const PUBLIC_HTML_PATHS = new Set([
  "",
  "index.html",
  "services.html",
  "print-online.html",
  "track-order.html",
  "about.html",
  "gallery.html",
  "contact.html",
  "policies.html",
  "offline.html",
]);

const SENSITIVE_HTML_PATHS = new Set([
  "admin.html",
  "dashboard.html",
  "login.html",
  "register.html",
  "forgot-password.html",
]);

const PRECACHE_REL = [
  "./",
  "index.html",
  "services.html",
  "print-online.html",
  "track-order.html",
  "about.html",
  "gallery.html",
  "contact.html",
  "policies.html",
  "offline.html",
  "config.js",
  "shared-utils.js?v=6.0.0",
  "style.css?v=6.0.0",
  "script.js?v=6.0.0",
  "cms-renderer.js?v=6.0.0",
  "customer-ai.js?v=6.0.0",
  "pwa.js?v=6.0.0",
  "manifest.webmanifest",
  "assets/gurukrupa-favicon.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
];

function scopeUrl(rel) {
  return new URL(rel, self.registration.scope).href;
}

function relativePath(urlObj) {
  const scopePath = new URL(self.registration.scope).pathname;
  let p = urlObj.pathname;
  if (p.startsWith(scopePath)) p = p.slice(scopePath.length);
  return p.replace(/^\/+/, "");
}

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      const toDelete = keys.slice(0, keys.length - maxEntries);
      await Promise.all(toDelete.map((k) => cache.delete(k)));
    }
  } catch (_) {}
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const staticCache = await caches.open(STATIC_CACHE);
    const pagesCache = await caches.open(PAGES_CACHE);
    await Promise.allSettled(
      PRECACHE_REL.map(async (rel) => {
        const fullUrl = scopeUrl(rel);
        try {
          const res = await fetch(fullUrl, { cache: "no-cache" });
          if (res && res.ok && res.status === 200) {
            const isPage = rel === "./" || rel.endsWith(".html");
            await (isPage ? pagesCache : staticCache).put(fullUrl, res);
          }
        } catch (_) {}
      }),
    );
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names.filter((n) => !ACTIVE_CACHES.has(n)).map((n) => caches.delete(n)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event?.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (req.headers.has("authorization")) return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache URLs containing auth tokens, drafts, or non-public parameters
  const qs = url.search.toLowerCase();
  if (
    qs.includes("access_token") ||
    qs.includes("refresh_token") ||
    qs.includes("code=") ||
    qs.includes("token=") ||
    qs.includes("preview=draft")
  ) {
    return;
  }

  const rel = relativePath(url);

  // Sensitive authenticated/admin pages: network-only (offline fallback to offline.html if navigating offline)
  if (SENSITIVE_HTML_PATHS.has(rel)) {
    if (req.mode === "navigate") {
      event.respondWith(
        fetch(req).catch(async () => {
          const cachedOffline = await caches.match(scopeUrl("offline.html"));
          return cachedOffline || Response.error();
        }),
      );
    }
    return;
  }

  // Never cache admin, ERP, AI-admin, or auth scripts; keep network-only
  if (
    rel === "cms-admin.js" ||
    rel === "ai-assistant.js" ||
    rel === "auth.js" ||
    rel === "admin-core.js" ||
    rel === "admin-ops.js" ||
    rel === "admin-erp.js"
  ) {
    return;
  }

  // Approved public HTML pages: Network-First with safe cached fallback -> offline.html
  if (req.mode === "navigate" || PUBLIC_HTML_PATHS.has(rel)) {
    if (!PUBLIC_HTML_PATHS.has(rel)) return;
    event.respondWith((async () => {
      const cache = await caches.open(PAGES_CACHE);
      try {
        const netRes = await fetch(req);
        if (netRes && netRes.ok && netRes.status === 200 && netRes.type === "basic" && !url.search) {
          cache.put(req, netRes.clone()).then(() => trimCache(PAGES_CACHE, MAX_PAGES_ENTRIES));
        }
        return netRes;
      } catch (_) {
        const cached = await cache.match(req) || await cache.match(scopeUrl(rel || "index.html"));
        if (cached) return cached;
        const offline = await cache.match(scopeUrl("offline.html"));
        return offline || Response.error();
      }
    })());
    return;
  }

  // Hashed/versioned static CSS & JS & Manifest: Cache-First
  const isVersionedStatic = /\.(css|js|webmanifest)$/i.test(rel) && url.search.includes("v=");
  if (isVersionedStatic || rel === "manifest.webmanifest" || rel === "config.js") {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match(req);
      if (cached) return cached;
      const netRes = await fetch(req);
      if (netRes && netRes.ok && netRes.status === 200 && netRes.type === "basic") {
        cache.put(req, netRes.clone());
      }
      return netRes;
    })());
    return;
  }

  // Non-sensitive static brand & gallery images: Stale-While-Revalidate (never private uploads)
  if ((rel.startsWith("assets/") || rel === "favicon.ico") && /\.(png|jpg|jpeg|webp|ico|svg)$/i.test(rel)) {
    event.respondWith((async () => {
      const cache = await caches.open(IMAGES_CACHE);
      const cached = await cache.match(req);
      const fetchPromise = fetch(req)
        .then((netRes) => {
          if (netRes && netRes.ok && netRes.status === 200 && netRes.type === "basic") {
            cache.put(req, netRes.clone()).then(() => trimCache(IMAGES_CACHE, MAX_IMAGES_ENTRIES));
          }
          return netRes;
        })
        .catch(() => cached || Response.error());
      return cached || fetchPromise;
    })());
  }
});

// Optional Web Push listener (only shows public-safe reference notifications when push is configured)
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { title: "Gurukrupa Xerox Update", body: event.data ? event.data.text() : "You have a new update." };
  }
  const title = String(payload.title || "Gurukrupa Xerox Update").slice(0, 80);
  const body = String(payload.body || "Check your Customer Dashboard for your latest order status.").slice(0, 200);
  const targetUrl = String(payload.url || "dashboard.html");
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: scopeUrl("assets/icons/icon-192.png"),
      badge: scopeUrl("assets/icons/icon-192.png"),
      data: { url: targetUrl },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const relTarget = String(event.notification?.data?.url || "dashboard.html").replace(/^\/+/, "");
  const fullTarget = scopeUrl(relTarget.startsWith("gurukrupa-xerox-website/") ? relTarget.replace(/^gurukrupa-xerox-website\//, "") : relTarget);
  event.waitUntil((async () => {
    const windowClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of windowClients) {
      if (c.url === fullTarget && "focus" in c) return c.focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow(fullTarget);
  })());
});
