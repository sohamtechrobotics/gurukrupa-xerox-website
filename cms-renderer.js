/* Website 3.0 Live CMS Renderer (Published Content + Authorised Draft Preview)
   Strictly uses DOM textContent and URL validation — never executes CMS HTML/JS or alters server-side Print Online pricing. */
(() => {
  const cfg = window.GURUKRUPA_CONFIG || {};
  const SUPABASE_URL = cfg.supabaseUrl || "https://fnsueklwnlndbismlwda.supabase.co";
  const SUPABASE_KEY = cfg.supabasePublishableKey || "sb_publishable_YeQac-5UJ8yjNb1xzyU7BA_luVBWfZ7";
  const CACHE_KEY = "gkx_cms_published_v3";
  const CACHE_TTL_MS = 90 * 1000;

  function getLang() {
    try {
      const saved = localStorage.getItem("gurukrupa-language");
      if (["en", "mr", "hi"].includes(saved)) return saved;
    } catch (_) {}
    const docLang = document.documentElement.lang;
    return ["en", "mr", "hi"].includes(docLang) ? docLang : "en";
  }

  function pick(obj, lang, fallback = "") {
    if (obj == null) return fallback;
    if (typeof obj === "string") return obj;
    if (typeof obj === "object") {
      return obj[lang] || obj.en || obj.mr || obj.hi || fallback;
    }
    return String(obj);
  }

  function safeUrl(raw, fallback = "#") {
    const s = String(raw || "").trim();
    if (!s) return fallback;
    if (/^(https?:\/\/|tel:|mailto:|#|\/|[a-z0-9._-]+\.html([?#].*)?$|assets\/)/i.test(s)) {
      return s;
    }
    return fallback;
  }

  function getStoredAuthToken() {
    try {
      for (const k of Object.keys(localStorage)) {
        if (k.startsWith("sb-") && k.endsWith("-auth-token")) {
          const raw = localStorage.getItem(k);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          if (parsed && parsed.access_token) return parsed.access_token;
        }
      }
    } catch (_) {}
    return null;
  }

  function getPageSlug() {
    const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (!file || file === "index.html") return "home";
    return file.replace(/\.html$/, "");
  }

  async function fetchRest(path, authToken = null) {
    const headers = { apikey: SUPABASE_KEY };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers });
    if (!res.ok) return null;
    return res.json();
  }

  async function loadCmsBundle() {
    const params = new URLSearchParams(location.search);
    const isDraftPreview = params.get("preview") === "draft";
    const bust = params.has("cms_v") || isDraftPreview;

    if (!bust) {
      try {
        const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
        if (cached && Date.now() - cached.ts < CACHE_TTL_MS && cached.data) {
          return cached.data;
        }
      } catch (_) {}
    }

    const token = isDraftPreview ? getStoredAuthToken() : null;
    const [settingsRows, pagesRows, servicesRows, galleryRows, announcementsRows, draftsRows] = await Promise.all([
      fetchRest("site_settings?select=setting_key,setting_value"),
      fetchRest("site_pages?select=slug,title,content,is_published,status&deleted_at=is.null"),
      fetchRest("services?select=*&is_active=eq.true&deleted_at=is.null&order=sort_order.asc"),
      fetchRest("gallery_items?select=*&is_active=eq.true&deleted_at=is.null&order=sort_order.asc"),
      fetchRest("announcements?select=*&is_active=eq.true&deleted_at=is.null&order=priority.desc,created_at.desc"),
      isDraftPreview && token ? fetchRest("cms_drafts?select=draft_key,entity_type,entity_slug,draft_title,draft_payload", token) : Promise.resolve(null),
    ]);

    const settings = {};
    for (const row of settingsRows || []) {
      settings[row.setting_key] = row.setting_value;
    }
    const pages = {};
    for (const row of pagesRows || []) {
      pages[row.slug] = row;
    }

    let draftApplied = false;
    if (isDraftPreview && Array.isArray(draftsRows)) {
      for (const d of draftsRows) {
        if (d.entity_type === "page") {
          pages[d.entity_slug] = { slug: d.entity_slug, title: d.draft_title, content: d.draft_payload, is_published: true };
          draftApplied = true;
        } else if (d.entity_type === "setting") {
          settings[d.entity_slug] = d.draft_payload;
          draftApplied = true;
        }
      }
    }

    const bundle = {
      settings,
      pages,
      services: Array.isArray(servicesRows) ? servicesRows : [],
      gallery: Array.isArray(galleryRows) ? galleryRows : [],
      announcements: Array.isArray(announcementsRows) ? announcementsRows : [],
      isDraftPreview: isDraftPreview && draftApplied,
    };

    if (!isDraftPreview && (settingsRows || pagesRows)) {
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: bundle }));
      } catch (_) {}
    }

    return bundle;
  }

  function applyDesignTokens(tokens) {
    if (!tokens || typeof tokens !== "object") return;
    const root = document.documentElement;
    if (tokens.navy && /^#[0-9a-f]{3,8}$/i.test(tokens.navy)) root.style.setProperty("--navy", tokens.navy);
    if (tokens.blue && /^#[0-9a-f]{3,8}$/i.test(tokens.blue)) root.style.setProperty("--blue", tokens.blue);
    if (tokens.gold && /^#[0-9a-f]{3,8}$/i.test(tokens.gold)) root.style.setProperty("--gold", tokens.gold);
    if (tokens.gold_dark && /^#[0-9a-f]{3,8}$/i.test(tokens.gold_dark)) root.style.setProperty("--gold-dark", tokens.gold_dark);
    if (tokens.button_radius && /^\d{1,2}px$/.test(tokens.button_radius)) root.style.setProperty("--cms-btn-radius", tokens.button_radius);
    try {
      if (!localStorage.getItem("gurukrupa-theme") && (tokens.default_theme === "dark" || tokens.default_theme === "light")) {
        root.setAttribute("data-theme", tokens.default_theme);
      }
    } catch (_) {}
  }

  function applySeo(pageRow, settings, lang) {
    const seo = pageRow?.content?.seo || {};
    const defaults = settings?.seo_defaults || {};
    const title = pick(seo.title, lang) || pick(pageRow?.title, lang);
    if (title) document.title = title;
    const desc = pick(seo.description, lang) || defaults.default_description;
    if (desc) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "description";
        document.head.appendChild(meta);
      }
      meta.content = desc;
    }
    const ogTitle = pick(seo.og_title, lang) || title;
    if (ogTitle) {
      const ogT = document.querySelector('meta[property="og:title"]');
      if (ogT) ogT.content = ogTitle;
    }
    const ogDesc = pick(seo.og_description, lang) || desc;
    if (ogDesc) {
      const ogD = document.querySelector('meta[property="og:description"]');
      if (ogD) ogD.content = ogDesc;
    }
  }

  function applyAnnouncements(announcements, lang) {
    const existing = document.querySelector(".cms-announcement-bar");
    if (existing) existing.remove();
    if (!Array.isArray(announcements) || !announcements.length) return;
    const now = Date.now();
    const valid = announcements.filter(a => {
      if (!a.is_active || a.deleted_at) return false;
      if (a.status && !["PUBLISHED"].includes(String(a.status).toUpperCase())) return false;
      if (a.starts_at && new Date(a.starts_at).getTime() > now) return false;
      if (a.ends_at && new Date(a.ends_at).getTime() < now) return false;
      if (a.language && a.language !== "all" && a.language !== lang) return false;
      return true;
    });
    if (!valid.length) return;

    const item = valid[0];
    const title = pick(item.title, lang);
    const msg = pick(item.message, lang);
    if (!title && !msg) return;

    const bar = document.createElement("div");
    bar.className = "cms-announcement-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Shop announcement");
    if (title) {
      const strong = document.createElement("strong");
      strong.textContent = title;
      bar.appendChild(strong);
    }
    if (msg) {
      const span = document.createElement("span");
      span.textContent = msg;
      bar.appendChild(span);
    }
    const actionLabel = pick(item.action_label, lang);
    if (actionLabel && item.action_url) {
      const a = document.createElement("a");
      a.href = safeUrl(item.action_url);
      a.textContent = actionLabel;
      a.className = "cms-announcement-cta";
      bar.appendChild(a);
    }
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function applyNavigationAndFooter(settings, lang) {
    const nav = settings.navigation;
    if (nav && typeof nav === "object") {
      const brandStrong = document.querySelector("header.navbar .brand-text strong");
      const brandSub = document.querySelector("header.navbar .brand-text span");
      if (brandStrong && nav.logo_text) brandStrong.textContent = nav.logo_text;
      if (brandSub && nav.logo_subtext) brandSub.textContent = nav.logo_subtext;

      const navPrint = document.querySelector("header.navbar .nav-print");
      if (navPrint && nav.cta_label) {
        navPrint.href = safeUrl(nav.cta_href, "print-online.html");
        navPrint.replaceChildren(document.createTextNode(pick(nav.cta_label, lang, "Print Online") + " "));
        const arrow = document.createElement("span");
        arrow.textContent = "↗";
        navPrint.appendChild(arrow);
      }

      if (Array.isArray(nav.items)) {
        const navContainer = document.getElementById("navLinks");
        if (navContainer) {
          for (const item of nav.items) {
            const link = item.is_account
              ? navContainer.querySelector("[data-nav-account]")
              : navContainer.querySelector(`a[href="${CSS.escape(item.href)}"]`);
            if (!link) continue;
            if (!item.protected && item.visible === false) {
              link.style.display = "none";
            } else {
              link.style.display = "";
            }
            if (item.is_account) {
              const isAuth = link.classList.contains("is-authenticated");
              const lbl = isAuth ? pick(item.logged_in_label, lang, "My Account") : pick(item.label, lang, "Account");
              const span = link.querySelector(".nav-account-label");
              if (span) span.textContent = lbl;
            } else if (item.label) {
              link.textContent = pick(item.label, lang, link.textContent);
            }
          }
        }
      }
    }

    const biz = settings.business_info;
    if (biz && typeof biz === "object") {
      const phoneDisplay = biz.phone_display || "+91 77450 62299";
      const phoneTel = biz.phone_tel || "+919890715138";
      const waNum = String(biz.whatsapp_number || "919890715138").replace(/\D/g, "");
      const email = biz.email || "narayan.katore9@gmail.com";
      const addrShort = pick(biz.address_short, lang);
      const addrFull = pick(biz.address_full, lang) || addrShort;

      document.querySelectorAll('footer.footer .footer-contact a[href^="tel:"]').forEach(a => {
        a.href = `tel:${phoneTel}`;
        a.textContent = phoneDisplay;
      });
      document.querySelectorAll('footer.footer .footer-contact a[href^="mailto:"]').forEach(a => {
        a.href = `mailto:${email}`;
        a.textContent = email;
      });
      document.querySelectorAll('footer.footer .footer-contact a[href*="wa.me/"]').forEach(a => {
        a.href = `https://wa.me/${waNum}`;
      });
      const footerAddr = document.querySelector("footer.footer .footer-contact p");
      if (footerAddr && addrShort) footerAddr.textContent = addrShort;
      const mapAddr = document.querySelector(".map-heading p");
      if (mapAddr && addrShort) mapAddr.textContent = addrShort;
      const mapIframe = document.querySelector(".map-frame iframe");
      if (mapIframe && biz.map_embed_url && /^https:\/\/(www\.google\.com|maps\.google\.com)\/maps/i.test(biz.map_embed_url)) {
        mapIframe.src = biz.map_embed_url;
      }
      const mapDir = document.querySelector(".map-directions");
      if (mapDir && biz.map_directions_url) mapDir.href = safeUrl(biz.map_directions_url, mapDir.href);

      if (getPageSlug() === "contact") {
        const contactCards = document.querySelectorAll(".contact-card");
        if (contactCards[0] && addrFull) {
          const p = contactCards[0].querySelector("p");
          if (p) p.textContent = addrFull;
          const dir = contactCards[0].querySelector("a");
          if (dir && biz.map_directions_url) dir.href = safeUrl(biz.map_directions_url, dir.href);
        }
        if (contactCards[1]) {
          const links = contactCards[1].querySelectorAll("a");
          if (links[0]) links[0].href = `tel:${phoneTel}`;
          if (links[1]) links[1].href = `https://wa.me/${waNum}`;
        }
        if (contactCards[2]) {
          const mail = contactCards[2].querySelector("a");
          if (mail) mail.href = `mailto:${email}`;
        }
      }
    }

    const footer = settings.footer;
    if (footer && typeof footer === "object") {
      const descEl = document.querySelector("footer.footer .footer-brand > p");
      if (descEl && footer.description) descEl.textContent = pick(footer.description, lang, descEl.textContent);
      const bottomSpans = document.querySelectorAll("footer.footer .footer-bottom > span");
      if (bottomSpans[0] && footer.copyright) {
        bottomSpans[0].textContent = `© ${new Date().getFullYear()} ${pick(footer.copyright, lang)}`;
      }
      if (bottomSpans[1] && footer.bottom_tagline) {
        bottomSpans[1].textContent = pick(footer.bottom_tagline, lang);
      }
    }
  }

  function applyServicesGrid(services, lang) {
    const grid = document.querySelector(".services-section .services-grid");
    if (!grid || !Array.isArray(services) || !services.length) return;
    grid.replaceChildren();
    services.forEach((srv, idx) => {
      const card = document.createElement("article");
      card.className = "service-card";
      const num = document.createElement("span");
      num.className = "service-num";
      num.textContent = String(srv.icon || String(idx + 1).padStart(2, "0"));
      const h3 = document.createElement("h3");
      h3.textContent = pick(srv.name, lang, srv.slug);
      const p = document.createElement("p");
      p.textContent = pick(srv.description, lang);
      const link = document.createElement("a");
      link.href = safeUrl(srv.action_url, "contact.html");
      link.textContent = pick(srv.action_label, lang, lang === "mr" ? "चौकशी करा ↗" : lang === "hi" ? "पूछताछ करें ↗" : "Enquire now ↗");
      card.append(num, h3, p, link);
      grid.appendChild(card);
    });
  }

  function applyGalleryGrid(gallery, lang) {
    const grid = document.querySelector(".gallery-real-grid");
    if (!grid || !Array.isArray(gallery) || !gallery.length) return;
    grid.replaceChildren();
    gallery.forEach((item, idx) => {
      const fig = document.createElement("figure");
      fig.className = item.layout_size === "large" ? "gallery-item gallery-large" : "gallery-item";
      const img = document.createElement("img");
      img.src = safeUrl(item.image_path, "assets/shop-gallery/shop-01.jpg");
      img.alt = pick(item.alt_text, lang) || pick(item.title, lang) || "Gurukrupa Xerox";
      img.loading = idx < 2 ? "eager" : "lazy";
      const cap = document.createElement("figcaption");
      const num = document.createElement("span");
      num.textContent = String(idx + 1).padStart(2, "0");
      const strong = document.createElement("strong");
      strong.textContent = pick(item.title, lang, "Gurukrupa Xerox");
      const small = document.createElement("small");
      small.textContent = pick(item.caption, lang);
      cap.append(num, strong, small);
      fig.append(img, cap);
      grid.appendChild(fig);
    });
  }

  function applyPoliciesAndFaqs(settings, lang) {
    if (getPageSlug() !== "policies") return;
    const faqList = document.getElementById("faqList");
    const faqs = settings?.faqs?.items;
    if (faqList && Array.isArray(faqs) && faqs.length) {
      faqList.replaceChildren();
      faqs.forEach((item, idx) => {
        const det = document.createElement("details");
        det.className = "cms-faq-item";
        if (idx === 0) det.open = true;
        const sum = document.createElement("summary");
        sum.textContent = pick(item.question, lang);
        const p = document.createElement("p");
        p.textContent = pick(item.answer, lang);
        det.append(sum, p);
        faqList.appendChild(det);
      });
    }
    const polGrid = document.getElementById("policyGrid");
    const policies = settings?.policies;
    if (polGrid && policies && typeof policies === "object") {
      const keys = ["privacy", "terms", "cancellation", "document_handling"].filter(k => policies[k]);
      if (keys.length) {
        polGrid.replaceChildren();
        keys.forEach((k, idx) => {
          const card = document.createElement("article");
          card.className = "why-card";
          const num = document.createElement("span");
          num.textContent = String(idx + 1).padStart(2, "0");
          const h3 = document.createElement("h3");
          h3.textContent = pick(policies[k].title, lang, k);
          const p = document.createElement("p");
          p.textContent = pick(policies[k].body, lang);
          card.append(num, h3, p);
          polGrid.appendChild(card);
        });
      }
    }
  }

  function applyPageSections(pageRow, lang) {
    const sections = pageRow?.content?.sections;
    if (!Array.isArray(sections) || !sections.length) return;
    const main = document.querySelector("main");
    if (!main) return;

    const slug = getPageSlug();
    // Apply built-in section text overrides and visibility
    const mapById = {
      "home-hero": ".hero",
      "home-quick": ".quick-info",
      "home-print-cta": ".print-section",
      "home-why": ".why-section",
      "home-enquiry": ".enquiry-section",
      "home-location": ".map-section",
      "services-grid": ".services-section",
      "services-print-cta": ".print-section",
      "about-main": ".about-section",
      "about-approach": ".why-section",
      "gallery-grid": "main > .section",
      "contact-cards": ".contact-section",
      "policies-faq": ".policies-section",
    };

    const sorted = [...sections].sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
    sorted.forEach((sec) => {
      const selector = mapById[sec.id];
      const el = selector ? document.querySelector(selector) : null;
      if (el) {
        el.style.display = sec.visible === false ? "none" : "";
        if (sec.data) {
          if (sec.id === "home-hero") {
            const eb = el.querySelector(".eyebrow");
            if (eb && sec.data.eyebrow) {
              const dot = eb.querySelector(".status-dot");
              eb.replaceChildren();
              if (dot) eb.appendChild(dot);
              eb.appendChild(document.createTextNode(" " + pick(sec.data.eyebrow, lang)));
            }
            const h1 = el.querySelector("h1");
            if (h1 && sec.data.heading) {
              const headingText = pick(sec.data.heading, lang, h1.textContent);
              const splitIdx = headingText.indexOf(". ") > 0
                ? headingText.indexOf(". ")
                : headingText.indexOf("। ");
              const splitLen = splitIdx > 0 && headingText[splitIdx] === "।" ? 2 : 1;
              if (splitIdx > 0 && splitIdx < headingText.length - splitLen - 1) {
                const firstPart = headingText.slice(0, splitIdx + 1);
                const secondPart = headingText.slice(splitIdx + splitLen + 1).trim();
                h1.replaceChildren(document.createTextNode(firstPart));
                h1.appendChild(document.createElement("br"));
                const span = document.createElement("span");
                span.textContent = secondPart;
                h1.appendChild(span);
              } else {
                h1.textContent = headingText;
              }
            }
            const desc = el.querySelector(".hero-description");
            if (desc && sec.data.description) desc.textContent = pick(sec.data.description, lang, desc.textContent);
            const pBtn = el.querySelector(".hero-buttons .btn-primary");
            if (pBtn && sec.data.primary_cta) {
              pBtn.textContent = pick(sec.data.primary_cta.label, lang, pBtn.textContent);
              pBtn.href = safeUrl(sec.data.primary_cta.href, pBtn.href);
            }
            const sBtn = el.querySelector(".hero-buttons .btn-secondary");
            if (sBtn && sec.data.secondary_cta) {
              sBtn.textContent = pick(sec.data.secondary_cta.label, lang, sBtn.textContent);
              sBtn.href = safeUrl(sec.data.secondary_cta.href, sBtn.href);
            }
          } else if (sec.data.heading) {
            const h = el.querySelector("h1, h2");
            if (h) h.textContent = pick(sec.data.heading, lang, h.textContent);
            const eb = el.querySelector(".section-label");
            if (eb && sec.data.eyebrow) eb.textContent = pick(sec.data.eyebrow, lang, eb.textContent);
            const p = el.querySelector(".section-heading > p, .print-content > p:not(.print-note), .about-content > p");
            if (p && sec.data.description) p.textContent = pick(sec.data.description, lang, p.textContent);
          }
        }
        return;
      }

      // Render newly added custom CMS sections dynamically (except on operational checkout form internals)
      if (sec.visible === false || slug === "print-online" || slug === "track-order") return;
      if (document.querySelector(`[data-cms-section-id="${CSS.escape(sec.id)}"]`)) return;
      const customSec = document.createElement("section");
      customSec.className = "section cms-custom-section";
      customSec.dataset.cmsSectionId = sec.id;
      const box = document.createElement("div");
      box.className = "cms-custom-card";
      if (sec.data?.eyebrow) {
        const lbl = document.createElement("span");
        lbl.className = "section-label";
        lbl.textContent = pick(sec.data.eyebrow, lang);
        box.appendChild(lbl);
      }
      if (sec.data?.heading) {
        const h2 = document.createElement("h2");
        h2.textContent = pick(sec.data.heading, lang);
        box.appendChild(h2);
      }
      if (sec.data?.body || sec.data?.description) {
        const p = document.createElement("p");
        p.textContent = pick(sec.data.body || sec.data.description, lang);
        box.appendChild(p);
      }
      if (sec.data?.image_url) {
        const img = document.createElement("img");
        img.src = safeUrl(sec.data.image_url);
        img.alt = pick(sec.data.alt_text || sec.data.heading, lang);
        img.className = "cms-custom-image";
        img.loading = "lazy";
        box.appendChild(img);
      }
      if (sec.data?.button_label && sec.data?.button_href) {
        const a = document.createElement("a");
        a.className = "btn-primary";
        a.href = safeUrl(sec.data.button_href);
        a.textContent = pick(sec.data.button_label, lang);
        box.appendChild(a);
      }
      customSec.appendChild(box);
      main.appendChild(customSec);
    });
  }

  let cachedBundle = null;

  async function renderCms(langOverride) {
    try {
      if (!cachedBundle) cachedBundle = await loadCmsBundle();
      if (!cachedBundle) return;
      const lang = langOverride || getLang();
      applyDesignTokens(cachedBundle.settings?.design_tokens);
      applyAnnouncements(cachedBundle.announcements, lang);
      applyNavigationAndFooter(cachedBundle.settings, lang);

      const slug = getPageSlug();
      const pageRow = cachedBundle.pages?.[slug];
      if (pageRow) {
        applySeo(pageRow, cachedBundle.settings, lang);
        applyPageSections(pageRow, lang);
      }
      if (slug === "services") applyServicesGrid(cachedBundle.services, lang);
      if (slug === "gallery") applyGalleryGrid(cachedBundle.gallery, lang);
      applyPoliciesAndFaqs(cachedBundle.settings, lang);

      if (cachedBundle.isDraftPreview && !document.getElementById("cmsDraftBanner")) {
        const banner = document.createElement("div");
        banner.id = "cmsDraftBanner";
        banner.className = "cms-draft-preview-banner";
        banner.textContent = "PREVIEWING UNPUBLISHED CMS DRAFT — Only visible to signed-in CMS administrators";
        document.body.insertBefore(banner, document.body.firstChild);
      }
      document.documentElement.dataset.gkxCmsHydrated = "1";
    } catch (_) {}
  }

  window.GKXCmsRenderer = {
    refresh: renderCms,
    clearCache: () => {
      try { sessionStorage.removeItem(CACHE_KEY); } catch (_) {}
      cachedBundle = null;
    },
  };

  function boot() {
    renderCms(getLang());
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  document.addEventListener("gkx-language-changed", (e) => {
    renderCms(e.detail?.language || getLang());
  });
})();
