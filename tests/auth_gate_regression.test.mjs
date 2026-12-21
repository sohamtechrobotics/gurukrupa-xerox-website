import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

function createStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(i) {
      return Array.from(map.keys())[i] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
  };
}

function loadAuthModule({
  onLine = true,
  navType = "navigate",
  localStorageInitial = {},
  sessionStorageInitial = {},
  sessionRes,
  refreshRes,
  userRes,
  custRes = { data: { user_id: "u1", status: "ACTIVE", full_name: "Customer" }, error: null },
  adminRes = { data: null, error: null },
} = {}) {
  let getUserCalls = 0;
  let refreshCalls = 0;
  let custSelectCalls = 0;
  let signOutCalls = 0;

  const localStorage = createStorage(localStorageInitial);
  const sessionStorage = createStorage(sessionStorageInitial);

  const ctx = {
    navigator: { onLine },
    performance: { getEntriesByType: () => [{ type: navType }] },
    localStorage,
    sessionStorage,
    document: { addEventListener: () => {}, querySelectorAll: () => [] },
    window: {
      GURUKRUPA_CONFIG: { supabaseUrl: "https://fnsueklwnlndbismlwda.supabase.co", supabasePublishableKey: "pub" },
      supabase: {
        createClient: () => ({
          auth: {
            getSession: async () => sessionRes,
            refreshSession: async () => {
              refreshCalls++;
              return refreshRes || { data: { session: null }, error: { message: "Refresh token expired" } };
            },
            getUser: async () => {
              getUserCalls++;
              return userRes;
            },
            signOut: async () => {
              signOutCalls++;
              return { error: null };
            },
          },
          from: (table) => ({
            select: () => ({
              eq: () => ({
                maybeSingle: async () => {
                  if (table === "customer_profiles") {
                    custSelectCalls++;
                    return custRes;
                  }
                  return adminRes;
                },
              }),
            }),
          }),
        }),
      },
    },
  };

  ctx.globalThis = ctx;
  ctx.window.window = ctx.window;
  const authCode = fs.readFileSync(path.join(ROOT, "auth.js"), "utf8");
  vm.runInNewContext(authCode, ctx);

  return {
    auth: ctx.window.GKXAuth,
    localStorage,
    sessionStorage,
    counts: () => ({ getUserCalls, refreshCalls, custSelectCalls, signOutCalls }),
  };
}

test("HTML protected pages guard against guest flash only when no valid unexpired session hint exists", () => {
  const protectedPages = [
    "index.html",
    "services.html",
    "about.html",
    "gallery.html",
    "contact.html",
    "track-order.html",
    "print-online.html",
    "dashboard.html",
  ];
  for (const file of protectedPages) {
    const html = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.match(html, /auth\.js\?v=6\.1\.1/, `${file} must load updated auth.js`);
    assert.match(html, /script\.js\?v=6\.1\.1/, `${file} must load updated script.js`);
    assert.match(html, /expires_at\*1000>Date\.now\(\)/, `${file} head guard must check unexpired session hint`);
  }

  const publicOrAdminPages = ["login.html", "register.html", "forgot-password.html", "policies.html", "download-app.html", "admin.html"];
  for (const file of publicOrAdminPages) {
    const html = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.doesNotMatch(html, /gkx-gate-pending/, `${file} must never lock behind customer gate pending class`);
  }
});

test("Coalesces concurrent same-page verification calls and reuses profile without duplicate DB queries", async () => {
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  const session = { access_token: "jwt-token-active-1234567890", refresh_token: "ref-1", expires_at: futureExp, user: { id: "u1", email: "c@test.com" } };

  const { auth, counts } = loadAuthModule({
    sessionRes: { data: { session }, error: null },
    userRes: { data: { user: session.user }, error: null },
  });

  const [r1, r2, r3] = await Promise.all([
    auth.verifyAuthorizedSession(),
    auth.verifyAuthorizedSession(),
    auth.getActiveSession(),
  ]);

  assert.equal(r1.status, "authenticated");
  assert.equal(r2.status, "authenticated");
  assert.equal(r3?.user?.id, "u1");
  assert.equal(counts().getUserCalls, 1, "parallel callers on same page must trigger only one getUser() call");
  assert.equal(counts().custSelectCalls, 1);

  const prof = await auth.ensureCustomerProfile(session.user);
  assert.equal(prof.full_name, "Customer");
  assert.equal(counts().custSelectCalls, 1, "ensureCustomerProfile must reuse already-verified profile");
});

test("Reuses verified active JWT across rapid page navigation without triggering extra getUser() calls", async () => {
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  const session = { access_token: "jwt-nav-reuse-987654321", refresh_token: "ref-nav", expires_at: futureExp, user: { id: "u2", email: "nav@test.com" } };

  const firstPage = loadAuthModule({
    navType: "navigate",
    sessionRes: { data: { session }, error: null },
    userRes: { data: { user: session.user }, error: null },
    custRes: { data: { user_id: "u2", status: "ACTIVE", full_name: "Nav Cust" }, error: null },
  });
  const firstRes = await firstPage.auth.verifyAuthorizedSession();
  assert.equal(firstRes.status, "authenticated");
  assert.equal(firstPage.counts().getUserCalls, 1);

  const savedCache = firstPage.sessionStorage.getItem("gkx_verified_auth_v1");
  assert.ok(savedCache, "verified token fingerprint should be saved in sessionStorage");

  const nextPage = loadAuthModule({
    navType: "navigate",
    sessionStorageInitial: { gkx_verified_auth_v1: savedCache },
    sessionRes: { data: { session }, error: null },
    userRes: { data: { user: session.user }, error: null },
  });
  const nextRes = await nextPage.auth.verifyAuthorizedSession();
  assert.equal(nextRes.status, "authenticated");
  assert.equal(nextRes.customerProfile?.full_name, "Nav Cust");
  assert.equal(nextPage.counts().getUserCalls, 0, "valid cached JWT must avoid redundant getUser() across tab/page navigation");
});

test("Page reload silently re-validates session and blocks newly suspended customers", async () => {
  const futureExp = Math.floor(Date.now() / 1000) + 3600;
  const session = { access_token: "jwt-reload-1234567890", refresh_token: "ref-r", expires_at: futureExp, user: { id: "u3" } };

  const firstPage = loadAuthModule({
    navType: "navigate",
    sessionRes: { data: { session }, error: null },
    userRes: { data: { user: session.user }, error: null },
  });
  await firstPage.auth.verifyAuthorizedSession();
  const savedCache = firstPage.sessionStorage.getItem("gkx_verified_auth_v1");

  const reloaded = loadAuthModule({
    navType: "reload",
    sessionStorageInitial: { gkx_verified_auth_v1: savedCache },
    sessionRes: { data: { session }, error: null },
    userRes: { data: { user: session.user }, error: null },
    custRes: { data: { user_id: "u3", status: "SUSPENDED" }, error: null },
  });
  const res = await reloaded.auth.verifyAuthorizedSession();
  assert.equal(res.status, "suspended");
  assert.equal(reloaded.counts().getUserCalls, 1);
  assert.equal(reloaded.counts().signOutCalls, 1);
  assert.equal(reloaded.sessionStorage.getItem("gkx_verified_auth_v1"), null);
});

test("Expired token attempts silent refresh and falls back to unauthenticated if refresh fails", async () => {
  const expiredExp = Math.floor(Date.now() / 1000) - 60;
  const freshExp = Math.floor(Date.now() / 1000) + 3600;
  const oldSession = { access_token: "old-jwt-token", refresh_token: "ref-old", expires_at: expiredExp, user: { id: "u4" } };
  const refreshedSession = { access_token: "new-jwt-token-refreshed", refresh_token: "ref-new", expires_at: freshExp, user: { id: "u4" } };

  const okRefresh = loadAuthModule({
    sessionRes: { data: { session: oldSession }, error: null },
    refreshRes: { data: { session: refreshedSession }, error: null },
    userRes: { data: { user: refreshedSession.user }, error: null },
  });
  const okRes = await okRefresh.auth.verifyAuthorizedSession();
  assert.equal(okRes.status, "authenticated");
  assert.equal(okRefresh.counts().refreshCalls, 1);
  assert.equal(okRefresh.counts().getUserCalls, 1);

  const failedRefresh = loadAuthModule({
    sessionRes: { data: { session: oldSession }, error: null },
    refreshRes: { data: { session: null }, error: { message: "Invalid Refresh Token" } },
    userRes: { data: { user: null }, error: null },
  });
  const failRes = await failedRefresh.auth.verifyAuthorizedSession();
  assert.equal(failRes.status, "unauthenticated");
  assert.equal(failedRefresh.counts().refreshCalls, 1);
  assert.equal(failedRefresh.counts().signOutCalls, 1);
});

test("Never trusts localStorage hint alone without valid Supabase session and preserves redirect safety", async () => {
  const spoofedStorage = {
    "sb-fnsueklwnlndbismlwda-auth-token": JSON.stringify({
      access_token: "fake-jwt",
      refresh_token: "fake-refresh",
      expires_at: Math.floor(Date.now() / 1000) + 7200,
      user: { id: "spoofed" },
    }),
  };

  const { auth } = loadAuthModule({
    localStorageInitial: spoofedStorage,
    sessionRes: { data: { session: null }, error: null },
    userRes: { data: { user: null }, error: null },
  });

  assert.equal(auth.hasValidLocalSessionHint(), true);
  const res = await auth.verifyAuthorizedSession();
  assert.equal(res.status, "unauthenticated");

  assert.equal(auth.safeRedirectTarget("login.html"), "dashboard.html");
  assert.equal(auth.safeRedirectTarget("register.html"), "dashboard.html");
  assert.equal(auth.safeRedirectTarget("forgot-password.html"), "dashboard.html");
  assert.equal(auth.safeRedirectTarget("admin.html"), "dashboard.html");
  assert.equal(auth.safeRedirectTarget("print-online.html"), "print-online.html");
});
