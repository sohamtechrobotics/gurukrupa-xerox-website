/* Shared Supabase Auth & Customer Profile helper for Website 2.0 */
(() => {
  const cfg = window.GURUKRUPA_CONFIG || {};
  const SUPABASE_URL = cfg.supabaseUrl || "https://fnsueklwnlndbismlwda.supabase.co";
  const SUPABASE_KEY = cfg.supabasePublishableKey || "sb_publishable_YeQac-5UJ8yjNb1xzyU7BA_luVBWfZ7";

  function getClient() {
    if (!window.supabase || !window.supabase.createClient) {
      throw new Error("Authentication library failed to load. Please refresh the page.");
    }
    if (!window._gkxSupabaseClient) {
      window._gkxSupabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return window._gkxSupabaseClient;
  }

  function safeRedirectTarget(raw, fallback = "dashboard.html") {
    if (!raw || typeof raw !== "string") return fallback;
    const clean = raw.trim();
    // Only allow relative single-level .html files on this site (prevent open redirects)
    if (/^[a-z0-9-]+\.html(\?[a-z0-9_=&-]+)?$/i.test(clean)) return clean;
    return fallback;
  }

  async function getActiveSession() {
    const client = getClient();
    const { data, error } = await client.auth.getSession();
    if (error || !data?.session) return null;
    const { data: userData, error: userErr } = await client.auth.getUser();
    if (userErr || !userData?.user) return null;
    return { session: data.session, user: userData.user };
  }

  async function ensureCustomerProfile(user, extra = {}) {
    if (!user) return null;
    const client = getClient();
    const { data: existing, error: selErr } = await client
      .from("customer_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (selErr) throw selErr;
    if (existing) return existing;

    const meta = user.user_metadata || {};
    const fullName = String(extra.fullName || meta.full_name || user.email?.split("@")[0] || "Customer").trim().slice(0, 100);
    const phone = String(extra.phone || meta.phone || "").replace(/\D/g, "").slice(-10);
    const whatsappOptIn = Boolean(extra.whatsappOptIn ?? meta.whatsapp_opt_in ?? false);

    if (!/^[6-9]\d{9}$/.test(phone)) return null;

    const { data: inserted, error: insErr } = await client
      .from("customer_profiles")
      .insert({
        user_id: user.id,
        full_name: fullName.length >= 2 ? fullName : "Customer",
        email: user.email || "",
        phone,
        whatsapp_opt_in: whatsappOptIn,
      })
      .select("*")
      .single();

    if (insErr) throw insErr;
    return inserted;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function formatMoney(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN");
  }

  function formatDate(value) {
    if (!value) return "—";
    return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  }

  window.GKXAuth = {
    SUPABASE_URL,
    SUPABASE_KEY,
    getClient,
    safeRedirectTarget,
    getActiveSession,
    ensureCustomerProfile,
    escapeHtml,
    formatMoney,
    formatDate,
  };
})();
