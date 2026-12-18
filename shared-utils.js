/* Gurukrupa Xerox & Soham Multiservices — Shared Frontend Utilities (v6.0.0) */
(() => {
  if (window.GKXUtils) return;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function safeUrl(raw, fallback = "index.html") {
    const s = String(raw || "").trim();
    if (!s) return fallback;
    if (/^(javascript|vbscript|data\s*:\s*text\/html):/i.test(s)) return fallback;
    if (/^(https?:\/\/|tel:|mailto:|#|\/|[a-z0-9._-]+\.html([?#].*)?$|assets\/)/i.test(s)) {
      return s;
    }
    return fallback;
  }

  function formatMoney(value) {
    const num = Number(value || 0);
    return "₹" + (Number.isFinite(num) ? num : 0).toLocaleString("en-IN");
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  }

  function istTodayIso() {
    return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }

  function bindMobileDigits(el) {
    if (!el) return;
    el.addEventListener("input", () => {
      const cleaned = el.value.replace(/\D/g, "").slice(0, 10);
      if (el.value !== cleaned) el.value = cleaned;
    });
  }

  function getSupabaseConfig() {
    const cfg = window.GURUKRUPA_CONFIG || {};
    return {
      supabaseUrl: cfg.supabaseUrl || "https://fnsueklwnlndbismlwda.supabase.co",
      supabasePublishableKey: cfg.supabasePublishableKey || "sb_publishable_YeQac-5UJ8yjNb1xzyU7BA_luVBWfZ7",
    };
  }

  // Safe migration cleanup for users with previously installed Gurukrupa Website 5.1/6.0 PWA workers/caches.
  // Leaves Supabase auth sessions, user theme/language preferences, and app storage strictly untouched.
  function cleanupLegacyWebsitePwa() {
    try {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((reg) => {
            if (!reg.scope || reg.scope.startsWith(location.origin)) {
              reg.unregister().catch(() => {});
            }
          });
        }).catch(() => {});
      }
      if ("caches" in window) {
        caches.keys().then((keys) => {
          keys
            .filter((k) => /^gkx-(static|pages|images)-/i.test(k))
            .forEach((k) => { caches.delete(k).catch(() => {}); });
        }).catch(() => {});
      }
      localStorage.removeItem("gkx_pwa_install_dismissed_at");
    } catch (_) {}
  }

  cleanupLegacyWebsitePwa();

  window.GKXUtils = {
    escapeHtml,
    safeUrl,
    formatMoney,
    formatDate,
    istTodayIso,
    bindMobileDigits,
    getSupabaseConfig,
  };
})();
