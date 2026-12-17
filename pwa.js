/* Gurukrupa Xerox & Soham Multiservices — Gurukrupa 5.1 PWA Runtime
 * Handles Service Worker registration + updates, offline safety guards, platform-specific Install App UI,
 * safe-area standalone polish, and optional Web Push readiness checks. */
(() => {
  if (window.__gkxPwaInitialized) return;
  window.__gkxPwaInitialized = true;

  const DISMISS_KEY = "gkx_pwa_install_dismissed_at";
  const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  let deferredPrompt = null;
  let swRegistration = null;

  function isStandalone() {
    return (
      window.matchMedia?.("(display-mode: standalone)").matches === true ||
      window.navigator.standalone === true
    );
  }

  function detectPlatform() {
    const ua = navigator.userAgent || "";
    const isIpadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    const isIos = /iPhone|iPad|iPod/i.test(ua) || isIpadOs;
    const isIosSafari = isIos && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
    const isMacSafari = !isIos && /Macintosh/i.test(ua) && /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    return { isIos, isIosSafari, isMacSafari, isAndroid };
  }

  function wasDismissedRecently() {
    try {
      const ts = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return ts > 0 && Date.now() - ts < DISMISS_TTL_MS;
    } catch (_) {
      return false;
    }
  }

  function markDismissed() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch (_) {}
  }

  function el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  // 1. Offline Banner & Online-Only Action Guard (never submits orders/payments/AI/auth while offline)
  const ONLINE_ONLY_SELECTORS = [
    "#orderReviewForm button[type='submit']",
    "#sendOrderButton",
    "#trackingForm button[type='submit']",
    "#trackingButton",
    "#loginForm button[type='submit']",
    "#registerForm button[type='submit']",
    "#forgotForm button[type='submit']",
    "#enquiryForm button[type='submit']",
    "#refreshAllBtn",
    "#retentionDryRunBtn",
    "#gkxCustAiPanel .gkx-ai-send-btn",
    "#gkxCustAiPanel .gkx-ai-card-btn",
    "#aiAssistantRoot button[type='submit']",
  ];

  function applyOfflineGuard() {
    const offline = navigator.onLine === false;
    document.documentElement.classList.toggle("gkx-is-offline", offline);

    let bar = document.getElementById("gkxOfflineBanner");
    if (offline) {
      if (!bar) {
        bar = el("div", "gkx-offline-banner");
        bar.id = "gkxOfflineBanner";
        bar.setAttribute("role", "status");
        bar.setAttribute("aria-live", "polite");
        bar.appendChild(
          el("span", "", "You are offline — showing cached public pages. Order submissions, payments, login, and AI chat are paused until your connection returns."),
        );
        const retryBtn = el("button", "gkx-offline-banner-btn", "Retry ↻");
        retryBtn.type = "button";
        retryBtn.addEventListener("click", () => location.reload());
        bar.appendChild(retryBtn);
        document.body.prepend(bar);
      }
    } else if (bar) {
      bar.remove();
    }

    ONLINE_ONLY_SELECTORS.forEach((sel) => {
      document.querySelectorAll(sel).forEach((btn) => {
        if (!(btn instanceof HTMLButtonElement)) return;
        if (offline) {
          if (!btn.dataset.gkxOfflineLocked) {
            btn.dataset.gkxOfflineWasDisabled = String(btn.disabled);
            btn.dataset.gkxOfflineOrigTitle = btn.title || "";
            btn.dataset.gkxOfflineLocked = "1";
          }
          btn.disabled = true;
          btn.title = "Reconnect to the internet to perform this action.";
        } else if (btn.dataset.gkxOfflineLocked === "1") {
          btn.disabled = btn.dataset.gkxOfflineWasDisabled === "true";
          btn.title = btn.dataset.gkxOfflineOrigTitle || "";
          delete btn.dataset.gkxOfflineLocked;
          delete btn.dataset.gkxOfflineWasDisabled;
          delete btn.dataset.gkxOfflineOrigTitle;
        }
      });
    });
  }

  window.addEventListener("online", applyOfflineGuard);
  window.addEventListener("offline", applyOfflineGuard);

  // Re-apply offline guard if dynamic AI panels mount while offline
  const observer = new MutationObserver(() => {
    if (navigator.onLine === false) applyOfflineGuard();
  });

  // 2. Service Worker Registration & Controlled Update Toast
  function showUpdateToast(worker) {
    if (document.getElementById("gkxSwUpdateToast")) return;
    const toast = el("div", "gkx-sw-update-toast");
    toast.id = "gkxSwUpdateToast";
    toast.setAttribute("role", "status");
    toast.appendChild(el("span", "", "A newer version of Gurukrupa is ready."));
    const updBtn = el("button", "gkx-sw-update-btn", "Refresh App ↻");
    updBtn.type = "button";
    updBtn.addEventListener("click", () => {
      updBtn.disabled = true;
      updBtn.textContent = "Updating…";
      worker.postMessage({ type: "SKIP_WAITING" });
    });
    const dismissBtn = el("button", "gkx-sw-dismiss-btn", "×");
    dismissBtn.type = "button";
    dismissBtn.setAttribute("aria-label", "Dismiss update notice");
    dismissBtn.addEventListener("click", () => toast.remove());
    toast.append(updBtn, dismissBtn);
    document.body.appendChild(toast);
  }

  async function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (!/^https?:$/i.test(location.protocol)) return;
    try {
      const scope = location.pathname.startsWith("/gurukrupa-xerox-website/")
        ? "/gurukrupa-xerox-website/"
        : "./";
      swRegistration = await navigator.serviceWorker.register("sw.js", { scope, updateViaCache: "none" });
      if (swRegistration.waiting) {
        showUpdateToast(swRegistration.waiting);
      }
      swRegistration.addEventListener("updatefound", () => {
        const nw = swRegistration.installing;
        if (!nw) return;
        nw.addEventListener("statechange", () => {
          if (nw.state === "installed" && navigator.serviceWorker.controller) {
            showUpdateToast(nw);
          }
        });
      });
      let refreshing = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (refreshing) return;
        refreshing = true;
        location.reload();
      });
    } catch (_) {}
  }

  // 3. Install Experience (Android/Desktop Chrome/Edge native prompt + iOS Safari Share guide + macOS instructions)
  function openInstallHelpModal() {
    if (document.getElementById("gkxInstallModal")) return;
    const p = detectPlatform();
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const backdrop = el("div", "gkx-welcome-backdrop is-visible");
    backdrop.id = "gkxInstallModal";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "gkxInstallModalTitle");

    const card = el("div", "gkx-welcome-card");
    const closeBtn = el("button", "gkx-welcome-close", "×");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close install instructions");

    const badge = el("div", "gkx-welcome-badge");
    badge.appendChild(el("span", "gkx-welcome-dot"));
    badge.appendChild(el("span", "", "INSTALL GURUKRUPA APP"));

    const title = el("h2", "", "Install Gurukrupa on Your Device");
    title.id = "gkxInstallModalTitle";

    let stepsList = [];
    let descText = "Add Gurukrupa Xerox & Soham Multiservices for fast one-tap access, offline public info, and app-like convenience.";
    if (p.isIosSafari) {
      descText = "Install on iPhone or iPad directly from Safari — no App Store download required:";
      stepsList = [
        "1. Tap the Share button (square with upward arrow) in Safari's toolbar.",
        "2. Scroll down and tap 'Add to Home Screen'.",
        "3. Tap 'Add' in the top-right corner to place Gurukrupa on your Home Screen.",
      ];
    } else if (p.isMacSafari) {
      descText = "Add Gurukrupa as a Mac app directly from Safari:";
      stepsList = [
        "1. In Safari's top menu bar, click File → Add to Dock…",
        "2. Confirm the name 'Gurukrupa' and click Add.",
      ];
    } else {
      stepsList = [
        "1. Look for the Install App icon in your browser's address bar or browser menu (⋮).",
        "2. Click 'Install' / 'Install Gurukrupa Xerox & Soham Multiservices' when prompted.",
      ];
    }

    const desc = el("p", "", descText);
    const listEl = el("ul", "gkx-pwa-install-steps");
    stepsList.forEach((txt) => listEl.appendChild(el("li", "", txt)));

    const okBtn = el("button", "gkx-welcome-btn-primary", "Got it");
    okBtn.type = "button";
    okBtn.style.width = "100%";

    const closeModal = () => {
      backdrop.remove();
      document.removeEventListener("keydown", onKey);
      if (prevFocus && typeof prevFocus.focus === "function") prevFocus.focus();
    };
    const onKey = (e) => {
      if (e.key === "Escape") closeModal();
    };
    closeBtn.addEventListener("click", closeModal);
    okBtn.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
    document.addEventListener("keydown", onKey);

    card.append(closeBtn, badge, title, desc, listEl, okBtn);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    okBtn.focus();
  }

  async function triggerInstall() {
    if (isStandalone()) return { status: "already_installed" };
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === "accepted") {
          deferredPrompt = null;
          removeInstallUi();
          return { status: "accepted" };
        }
        return { status: "dismissed" };
      } catch (_) {}
    }
    openInstallHelpModal();
    return { status: "instructions_shown" };
  }

  function removeInstallUi() {
    document.getElementById("gkxInstallPill")?.remove();
    document.querySelectorAll("[data-gkx-footer-install]").forEach((n) => n.remove());
  }

  function renderInstallUi() {
    if (isStandalone()) {
      removeInstallUi();
      return;
    }
    const p = detectPlatform();
    const canOfferFloating = (Boolean(deferredPrompt) || p.isIosSafari) && !wasDismissedRecently();

    // Always place subtle Install link in public footer links (well clear of bottom-right floating widgets)
    const isAdminPage = location.pathname.endsWith("/admin.html") || location.pathname === "admin.html";
    if (!isAdminPage && !document.querySelector("[data-gkx-footer-install]")) {
      const footerLinks = document.querySelector(".footer-links");
      const footerBottom = document.querySelector(".footer-bottom");
      const host = footerLinks || footerBottom;
      if (host) {
        const footerBtn = el("button", "gkx-pwa-footer-btn", "Install App 📲");
        footerBtn.type = "button";
        footerBtn.setAttribute("data-gkx-footer-install", "1");
        footerBtn.addEventListener("click", triggerInstall);
        if (footerLinks) {
          footerLinks.appendChild(footerBtn);
        } else if (footerBottom.firstElementChild) {
          footerBottom.insertBefore(footerBtn, footerBottom.firstElementChild.nextSibling);
        } else {
          footerBottom.appendChild(footerBtn);
        }
      }
    }

    if (!canOfferFloating || isAdminPage || document.getElementById("gkxInstallPill")) return;

    const pill = el("div", "gkx-install-pill");
    pill.id = "gkxInstallPill";
    pill.setAttribute("role", "region");
    pill.setAttribute("aria-label", "Install Gurukrupa app");

    const actBtn = el(
      "button",
      "gkx-install-pill-btn",
      deferredPrompt ? "Install App ⬇" : "Add to Home Screen ＋",
    );
    actBtn.type = "button";
    actBtn.addEventListener("click", triggerInstall);

    const hideBtn = el("button", "gkx-install-pill-close", "×");
    hideBtn.type = "button";
    hideBtn.setAttribute("aria-label", "Dismiss install prompt");
    hideBtn.addEventListener("click", () => {
      markDismissed();
      pill.remove();
    });

    pill.append(actBtn, hideBtn);
    document.body.appendChild(pill);
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    renderInstallUi();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    removeInstallUi();
  });

  // 4. Safe Web Push Capability API (explicit consent + server verification; never fakes active push)
  async function getWebPushCapability() {
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    if (!supported) {
      return { supported: false, configured: false, subscribed: false, permission: "unsupported" };
    }
    let subscribed = false;
    try {
      const reg = swRegistration || (await navigator.serviceWorker.getRegistration());
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      subscribed = Boolean(sub);
    } catch (_) {}
    return {
      supported: true,
      configured: false, // Becomes true only when server-side VAPID public key is provisioned
      subscribed,
      permission: Notification.permission,
    };
  }

  async function requestPushOptIn(supabaseUrl, anonKey, accessToken) {
    const cap = await getWebPushCapability();
    if (!cap.supported) {
      throw new Error("Push notifications are not supported in this browser. In-app dashboard notifications remain active.");
    }
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      throw new Error("Browser notification permission was not granted.");
    }
    const res = await fetch(`${supabaseUrl}/functions/v1/manage-push-subscription`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ action: "vapid_status" }),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.vapid_configured || !out.vapid_public_key) {
      throw new Error(out.message || "Web Push server keys (VAPID) are not configured yet. In-app notifications remain active.");
    }
    const reg = swRegistration || (await navigator.serviceWorker.ready);
    const pad = "=".repeat((4 - (out.vapid_public_key.length % 4)) % 4);
    const raw = atob((out.vapid_public_key + pad).replace(/-/g, "+").replace(/_/g, "/"));
    const appServerKey = new Uint8Array([...raw].map((c) => c.charCodeAt(0)));
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
    const saveRes = await fetch(`${supabaseUrl}/functions/v1/manage-push-subscription`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ action: "subscribe", subscription: sub.toJSON(), user_agent: (navigator.userAgent || "").slice(0, 140) }),
    });
    const saveOut = await saveRes.json().catch(() => ({}));
    if (!saveRes.ok || !saveOut.success) {
      await sub.unsubscribe().catch(() => {});
      throw new Error(saveOut.error || "Could not save push subscription.");
    }
    return saveOut;
  }

  async function disablePushSubscription(supabaseUrl, anonKey, accessToken) {
    const reg = swRegistration || (await navigator.serviceWorker.getRegistration());
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    const endpoint = sub?.endpoint || "";
    if (sub) await sub.unsubscribe().catch(() => {});
    if (endpoint && accessToken) {
      await fetch(`${supabaseUrl}/functions/v1/manage-push-subscription`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ action: "unsubscribe", endpoint }),
      }).catch(() => {});
    }
    return { unsubscribed: true };
  }

  window.GKXPwa = {
    isStandalone,
    triggerInstall,
    getWebPushCapability,
    requestPushOptIn,
    disablePushSubscription,
  };

  function boot() {
    if (isStandalone()) {
      document.documentElement.classList.add("gkx-standalone");
    }
    registerServiceWorker();
    applyOfflineGuard();
    renderInstallUi();
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
