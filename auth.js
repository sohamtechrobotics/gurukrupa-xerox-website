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

  const DISALLOWED_REDIRECT_PAGES = new Set([
    "login.html",
    "register.html",
    "forgot-password.html",
    "admin.html",
  ]);

  function safeRedirectTarget(raw, fallback = "dashboard.html") {
    if (!raw || typeof raw !== "string") return fallback;
    const clean = raw.trim();
    // Only allow relative single-level .html files on this site (prevent open redirects & auth loops)
    if (!/^[a-z0-9-]+\.html(\?[a-z0-9_=&%+-]+)?$/i.test(clean)) return fallback;
    const basePage = clean.split("?")[0].toLowerCase();
    if (DISALLOWED_REDIRECT_PAGES.has(basePage)) return fallback;
    return clean;
  }

  function isConnectivityError(err) {
    const msg = String(err?.message || err || "").toLowerCase();
    const status = Number(err?.status || err?.code || 0);
    return (
      status >= 500 ||
      msg.includes("failed to fetch") ||
      msg.includes("networkerror") ||
      msg.includes("network request failed") ||
      msg.includes("load failed") ||
      msg.includes("fetch") ||
      msg.includes("timeout")
    );
  }

  const VERIFIED_TOKEN_KEY = "gkx_verified_auth_v1";
  let _inFlightVerifyPromise = null;
  let _inFlightTokenKey = null;
  let _resolvedAuthState = null;

  function buildTokenSignature(session) {
    const token = String(session?.access_token || "");
    if (!token) return "";
    return `${token.slice(-24)}:${token.length}:${session?.expires_at || ""}:${session?.user?.id || ""}`;
  }

  function readVerifiedTokenCache(session) {
    try {
      const expected = buildTokenSignature(session);
      if (!expected) return null;
      const raw = sessionStorage.getItem(VERIFIED_TOKEN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.sig !== expected || parsed.userId !== session?.user?.id) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function writeVerifiedTokenCache(session, state) {
    try {
      const sig = buildTokenSignature(session);
      if (!sig || !state?.user?.id) return;
      sessionStorage.setItem(VERIFIED_TOKEN_KEY, JSON.stringify({
        sig,
        userId: state.user.id,
        role: state.role,
        customerProfile: state.customerProfile || null,
        adminProfile: state.adminProfile || null,
      }));
    } catch (_) {}
  }

  function clearVerifiedCache() {
    _inFlightVerifyPromise = null;
    _inFlightTokenKey = null;
    _resolvedAuthState = null;
    try {
      sessionStorage.removeItem(VERIFIED_TOKEN_KEY);
    } catch (_) {}
  }

  function isPageReload() {
    try {
      const nav = performance?.getEntriesByType?.("navigation")?.[0];
      return nav?.type === "reload";
    } catch (_) {
      return false;
    }
  }

  function hasValidLocalSessionHint() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith("sb-") || !key.endsWith("-auth-token")) continue;
        const parsed = JSON.parse(localStorage.getItem(key) || "null");
        const sess = (parsed && parsed.currentSession) || parsed;
        if (
          sess &&
          sess.access_token &&
          sess.refresh_token &&
          sess.user &&
          sess.user.id &&
          (!sess.expires_at || Number(sess.expires_at) * 1000 > Date.now())
        ) {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  async function verifyAuthorizedSession(options = {}) {
    const force = Boolean(options && options.force);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return {
        status: "unavailable",
        reason: "You appear to be offline. Reconnect to verify your account and continue.",
      };
    }

    let client;
    try {
      client = getClient();
    } catch (err) {
      return {
        status: "unavailable",
        reason: err?.message || "Authentication service could not load. Please refresh and retry.",
      };
    }

    try {
      const { data, error } = await client.auth.getSession();
      if (error) {
        if (isConnectivityError(error)) {
          return { status: "unavailable", reason: "Unable to reach authentication service. Please retry." };
        }
        clearVerifiedCache();
        return { status: "unauthenticated" };
      }

      let activeSession = data?.session || null;
      if (!activeSession) {
        clearVerifiedCache();
        return { status: "unauthenticated" };
      }

      // Silently refresh tokens that are expired or expiring within 30 seconds
      if (activeSession.expires_at && Number(activeSession.expires_at) * 1000 <= Date.now() + 30_000) {
        const { data: refData, error: refErr } = await client.auth.refreshSession();
        if (refErr) {
          if (isConnectivityError(refErr)) {
            return { status: "unavailable", reason: "Unable to refresh your session right now. Please retry." };
          }
          clearVerifiedCache();
          await client.auth.signOut().catch(() => {});
          return { status: "unauthenticated" };
        }
        activeSession = refData?.session || null;
        if (!activeSession) {
          clearVerifiedCache();
          return { status: "unauthenticated" };
        }
      }

      const tokenSig = buildTokenSignature(activeSession);

      // Deduplicate in-page resolved session state for the exact active token
      if (!force && _resolvedAuthState && _resolvedAuthState.status === "authenticated" && _resolvedAuthState._tokenSig === tokenSig) {
        return _resolvedAuthState;
      }

      // Reuse already-verified active JWT across rapid page switches (unless page reload or forced verification)
      if (!force && !isPageReload()) {
        const cached = readVerifiedTokenCache(activeSession);
        if (cached && activeSession.user) {
          const fastState = {
            status: "authenticated",
            session: activeSession,
            user: activeSession.user,
            customerProfile: cached.customerProfile,
            adminProfile: cached.adminProfile,
            role: cached.role || "CUSTOMER",
            _tokenSig: tokenSig,
          };
          _resolvedAuthState = fastState;
          return fastState;
        }
      }

      // Single-flight coalescing so parallel scripts on the same page share one getUser() + DB check
      if (!force && _inFlightVerifyPromise && _inFlightTokenKey === tokenSig) {
        return await _inFlightVerifyPromise;
      }

      _inFlightTokenKey = tokenSig;
      _inFlightVerifyPromise = (async () => {
        const { data: userData, error: userErr } = await client.auth.getUser();
        if (userErr) {
          if (isConnectivityError(userErr)) {
            return { status: "unavailable", reason: "Could not verify your session with Supabase. Please retry." };
          }
          clearVerifiedCache();
          await client.auth.signOut().catch(() => {});
          return { status: "unauthenticated" };
        }

        const user = userData?.user;
        if (!user) {
          clearVerifiedCache();
          return { status: "unauthenticated" };
        }

        const [custRes, adminRes] = await Promise.all([
          client
            .from("customer_profiles")
            .select("id, user_id, full_name, email, phone, phone_verified_at, whatsapp_opt_in, status")
            .eq("user_id", user.id)
            .maybeSingle(),
          client
            .from("admin_profiles")
            .select("role, is_active, display_name")
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);

        if (custRes.error && isConnectivityError(custRes.error)) {
          return { status: "unavailable", reason: "Unable to verify account status right now. Please retry." };
        }

        const customerProfile = custRes.data || null;
        const adminProfile = adminRes.data || null;
        const isActiveStaff = Boolean(adminProfile && adminProfile.is_active);

        if (customerProfile?.status === "SUSPENDED" && !isActiveStaff) {
          clearVerifiedCache();
          await client.auth.signOut().catch(() => {});
          return {
            status: "suspended",
            reason: "Your account has been suspended or disabled. Please contact Gurukrupa Xerox on +91 77450 62299.",
          };
        }

        const nextState = {
          status: "authenticated",
          session: activeSession,
          user,
          customerProfile,
          adminProfile: isActiveStaff ? adminProfile : null,
          role: isActiveStaff ? adminProfile.role : "CUSTOMER",
          _tokenSig: tokenSig,
        };
        _resolvedAuthState = nextState;
        writeVerifiedTokenCache(activeSession, nextState);
        return nextState;
      })();

      try {
        return await _inFlightVerifyPromise;
      } finally {
        _inFlightVerifyPromise = null;
        _inFlightTokenKey = null;
      }
    } catch (err) {
      if (isConnectivityError(err)) {
        return { status: "unavailable", reason: "Authentication service is temporarily unreachable. Please retry." };
      }
      clearVerifiedCache();
      return { status: "unauthenticated" };
    }
  }

  async function getActiveSession(options = {}) {
    const authState = await verifyAuthorizedSession(options);
    if (authState.status !== "authenticated") return null;
    return {
      session: authState.session,
      user: authState.user,
      customerProfile: authState.customerProfile,
      adminProfile: authState.adminProfile,
      role: authState.role,
    };
  }

  async function ensureCustomerProfile(user, extra = {}) {
    if (!user) return null;
    const hasExtra = Boolean(extra && (extra.fullName || extra.phone || extra.whatsappOptIn !== undefined));
    if (!hasExtra && _resolvedAuthState?.status === "authenticated" && _resolvedAuthState.user?.id === user.id && _resolvedAuthState.customerProfile) {
      return _resolvedAuthState.customerProfile;
    }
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

  function bindPasswordToggles(root = document) {
    root.querySelectorAll('input[type="password"][data-pw-toggle]').forEach((input) => {
      if (input.parentElement?.classList.contains("pw-toggle-wrap")) return;
      const wrap = document.createElement("div");
      wrap.className = "pw-toggle-wrap";
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pw-toggle-btn";
      btn.textContent = "Show";
      btn.setAttribute("aria-label", "Show password");
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.textContent = show ? "Hide" : "Show";
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
        btn.setAttribute("aria-pressed", String(show));
      });
      wrap.appendChild(btn);
    });
  }

  function bindPasswordStrength(inputId, meterId) {
    const input = document.getElementById(inputId);
    const meter = document.getElementById(meterId);
    if (!input || !meter) return;
    meter.innerHTML = `<div class="pw-strength-track"><div class="pw-strength-bar"></div></div><span class="pw-strength-label">Enter at least 8 characters</span>`;
    const bar = meter.querySelector(".pw-strength-bar");
    const label = meter.querySelector(".pw-strength-label");
    input.addEventListener("input", () => {
      const val = input.value || "";
      if (!val) {
        bar.style.width = "0%";
        label.textContent = "Enter at least 8 characters";
        return;
      }
      let score = 0;
      if (val.length >= 8) score++;
      if (/[a-z]/.test(val) && /[A-Z]/.test(val)) score++;
      if (/\d/.test(val)) score++;
      if (/[^A-Za-z0-9]/.test(val)) score++;
      const levels = [
        { w: "25%", c: "#dc2626", t: "Weak — use 8+ chars with numbers & symbols" },
        { w: "50%", c: "#ea580c", t: "Fair — add uppercase letters or symbols" },
        { w: "75%", c: "#ca8a04", t: "Good password" },
        { w: "100%", c: "#16a34a", t: "Strong password" },
      ];
      const lv = levels[Math.max(0, Math.min(3, score - 1))];
      bar.style.width = lv.w;
      bar.style.backgroundColor = lv.c;
      label.textContent = lv.t;
    });
  }

  const AUTH_I18N = {
    en: {
      eyebrow: "CUSTOMER PORTAL",
      title: "Welcome back.",
      subtitle: "Sign in to place Print Online orders, view your order history, and download receipts.",
      emailLabel: "Email address",
      passwordLabel: "Password",
      forgotLink: "Forgot password?",
      submitBtn: "Sign in securely ↗",
      resendBtn: "Resend verification email",
      noAccount: "New to Gurukrupa Xerox?",
      createAccount: "Create customer account →",
      regEyebrow: "NEW CUSTOMER ACCOUNT",
      regTitle: "Create your account.",
      regSubtitle: "Register once to submit Print Online orders, link past GKX/PAY orders, and track everything in one place.",
      regSubmit: "Create account ↗",
      alreadyAccount: "Already have an account?",
      signInHere: "Sign in here →",
      forgotEyebrow: "ACCOUNT RECOVERY",
      forgotTitle: "Reset your password.",
      forgotSubtitle: "Enter your registered email address and we'll send you a secure password reset link.",
      sendResetBtn: "Send reset link ↗",
      backToLogin: "Back to login →",
      tabOverview: "Overview",
      tabOrders: "My Orders",
      tabLink: "Link Past Orders",
      tabProfile: "My Profile",
      tabAlerts: "Notifications",
      signOutBtn: "Sign Out",
    },
    mr: {
      eyebrow: "ग्राहक पोर्टल",
      title: "पुन्हा स्वागत आहे.",
      subtitle: "ऑनलाइन प्रिंट ऑर्डर देण्यासाठी, ऑर्डर इतिहास पाहण्यासाठी आणि पावती डाउनलोड करण्यासाठी साइन इन करा.",
      emailLabel: "ईमेल पत्ता",
      passwordLabel: "पासवर्ड",
      forgotLink: "पासवर्ड विसरलात?",
      submitBtn: "सुरक्षित साइन इन करा ↗",
      resendBtn: "पडताळणी ईमेल पुन्हा पाठवा",
      noAccount: "गुरुकृपा झेरॉक्सवर नवीन आहात?",
      createAccount: "नवीन ग्राहक खाते तयार करा →",
      regEyebrow: "नवीन ग्राहक खाते",
      regTitle: "तुमचे खाते तयार करा.",
      regSubtitle: "ऑनलाइन प्रिंट ऑर्डर्स देण्यासाठी आणि मागील GKX/PAY ऑर्डर्स जोडण्यासाठी एकदाच नोंदणी करा.",
      regSubmit: "खाते तयार करा ↗",
      alreadyAccount: "आधीच खाते आहे?",
      signInHere: "येथे साइन इन करा →",
      forgotEyebrow: "खाते पुनर्प्राप्ती",
      forgotTitle: "तुमचा पासवर्ड रीसेट करा.",
      forgotSubtitle: "तुमचा नोंदणीकृत ईमेल पत्ता प्रविष्ट करा, आम्ही सुरक्षित पासवर्ड रीसेट लिंक पाठवू.",
      sendResetBtn: "रीसेट लिंक पाठवा ↗",
      backToLogin: "लॉगिनवर परत जा →",
      tabOverview: "सारांश",
      tabOrders: "माझ्या ऑर्डर्स",
      tabLink: "मागील ऑर्डर जोडा",
      tabProfile: "माझी प्रोफाइल",
      tabAlerts: "सूचना",
      signOutBtn: "साइन आउट",
    },
    hi: {
      eyebrow: "ग्राहक पोर्टल",
      title: "वापसी पर स्वागत है।",
      subtitle: "ऑनलाइन प्रिंट ऑर्डर देने, ऑर्डर इतिहास देखने और रसीद डाउनलोड करने के लिए साइन इन करें।",
      emailLabel: "ईमेल पता",
      passwordLabel: "पासवर्ड",
      forgotLink: "पासवर्ड भूल गए?",
      submitBtn: "सुरक्षित साइन इन करें ↗",
      resendBtn: "सत्यापन ईमेल पुनः भेजें",
      noAccount: "गुरुकृपा ज़ेरॉक्स पर नए हैं?",
      createAccount: "नया ग्राहक खाता बनाएँ →",
      regEyebrow: "नया ग्राहक खाता",
      regTitle: "अपना खाता बनाएँ।",
      regSubtitle: "ऑनलाइन प्रिंट ऑर्डर देने और पुराने GKX/PAY ऑर्डर लिंक करने के लिए एक बार पंजीकरण करें।",
      regSubmit: "खाता बनाएँ ↗",
      alreadyAccount: "क्या पहले से खाता है?",
      signInHere: "यहाँ साइन इन करें →",
      forgotEyebrow: "खाता पुनर्प्राप्ति",
      forgotTitle: "अपना पासवर्ड रीसेट करें।",
      forgotSubtitle: "अपना पंजीकृत ईमेल दर्ज करें और हम आपको सुरक्षित पासवर्ड रीसेट लिंक भेजेंगे।",
      sendResetBtn: "रीसेट लिंक भेजें ↗",
      backToLogin: "लॉगिन पर वापस जाएँ →",
      tabOverview: "अवलोकन",
      tabOrders: "मेरे ऑर्डर",
      tabLink: "पुराने ऑर्डर जोड़ें",
      tabProfile: "मेरी प्रोफाइल",
      tabAlerts: "सूचनाएँ",
      signOutBtn: "साइन आउट",
    },
  };

  function applyAuthI18n(lang) {
    const dict = AUTH_I18N[lang] || AUTH_I18N.en;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && dict[key]) el.textContent = dict[key];
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindPasswordToggles(document);
    try {
      const saved = localStorage.getItem("gurukrupa-language") || "en";
      applyAuthI18n(saved);
    } catch (_) {}
  });
  document.addEventListener("gkx-language-changed", (e) => {
    applyAuthI18n(e?.detail?.language || "en");
  });

  window.GKXAuth = {
    SUPABASE_URL,
    SUPABASE_KEY,
    getClient,
    safeRedirectTarget,
    hasValidLocalSessionHint,
    clearVerifiedCache,
    verifyAuthorizedSession,
    getActiveSession,
    ensureCustomerProfile,
    escapeHtml,
    formatMoney,
    formatDate,
    bindPasswordToggles,
    bindPasswordStrength,
    applyAuthI18n,
  };
})();
