/* Website Control Centre 3.0 — Owner Visual CMS & Platform Manager */
(() => {
  const DEFAULT_DESIGN_TOKENS = {
    navy: "#071a33",
    blue: "#2864a5",
    gold: "#c99a43",
    gold_dark: "#a3782c",
    bg_light: "#ffffff",
    surface_light: "#f7f8fb",
    text_light: "#16253b",
    bg_dark: "#081321",
    surface_dark: "#102238",
    text_dark: "#edf3fb",
    font_heading: "Manrope",
    font_body: "DM Sans",
    heading_scale: "1",
    spacing_preset: "balanced",
    default_theme: "light",
    button_radius: "11px",
  };

  const SECTION_TEMPLATES = [
    { type: "hero", label: "Hero Banner", data: { eyebrow: { en: "HIGHLIGHT", mr: "", hi: "" }, heading: { en: "Your New Section Headline", mr: "", hi: "" }, description: { en: "Add clear customer-facing copy.", mr: "", hi: "" }, button_label: { en: "Learn More ↗", mr: "", hi: "" }, button_href: "services.html" } },
    { type: "banner", label: "Image & Text Banner", data: { eyebrow: { en: "FEATURED", mr: "", hi: "" }, heading: { en: "Quality Local Support", mr: "", hi: "" }, body: { en: "Describe this highlight clearly.", mr: "", hi: "" }, image_url: "assets/shop-gallery/shop-01.jpg", alt_text: { en: "Gurukrupa Xerox centre", mr: "", hi: "" }, button_label: { en: "Visit Services", mr: "", hi: "" }, button_href: "services.html" } },
    { type: "cta", label: "Call To Action", data: { eyebrow: { en: "PRINT ONLINE", mr: "", hi: "" }, heading: { en: "Upload PDFs & Collect Locally", mr: "", hi: "" }, description: { en: "Order prints from home and collect at New Bhokardan.", mr: "", hi: "" }, button_label: { en: "Start Printing ↗", mr: "", hi: "" }, button_href: "print-online.html" } },
    { type: "announcement", label: "Notice Block", data: { eyebrow: { en: "NOTICE", mr: "", hi: "" }, heading: { en: "Shop Update", mr: "", hi: "" }, body: { en: "Share opening times or holiday notices.", mr: "", hi: "" } } },
    { type: "business", label: "Business Info Block", data: { eyebrow: { en: "VISIT US", mr: "", hi: "" }, heading: { en: "New Bhokardan Centre", mr: "", hi: "" }, body: { en: "Plot No. 48, Balaji Nagar, New Bhokardan, Maharashtra – 431114.", mr: "", hi: "" }, button_label: { en: "Contact Us", mr: "", hi: "" }, button_href: "contact.html" } },
    { type: "faq", label: "FAQ Highlight", data: { eyebrow: { en: "FAQ", mr: "", hi: "" }, heading: { en: "Common Customer Questions", mr: "", hi: "" }, body: { en: "Find answers about Print Online formats, PhonePe UPI verification, and 7-day document retention.", mr: "", hi: "" }, button_label: { en: "Read FAQs ↗", mr: "", hi: "" }, button_href: "policies.html" } },
    { type: "custom", label: "Custom Structured Section", data: { eyebrow: { en: "INFO", mr: "", hi: "" }, heading: { en: "Custom Section", mr: "", hi: "" }, body: { en: "Write structured text content for this section.", mr: "", hi: "" } } },
  ];

  const PROTECTED_NAV_IDS = new Set(["home", "print-online", "account", "track-order"]);
  const FULL_ROLES = new Set(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER"]);
  const DRAFT_ROLES = new Set(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "CONTENT_EDITOR"]);
  const SERVICE_ROLES = new Set(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "SERVICE_MANAGER", "CONTENT_EDITOR"]);
  const MEDIA_ROLES = new Set(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "MEDIA_MANAGER", "CONTENT_EDITOR"]);
  const STAFF_ROLES_LIST = [
    "OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "EMPLOYEE", "ORDER_MANAGER",
    "CONTENT_EDITOR", "MEDIA_MANAGER", "SERVICE_MANAGER", "SUPPORT_ADMIN", "READ_ONLY_ADMIN", "STAFF",
  ];

  const safe = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeImgUrl = (u) => {
    const s = String(u || "").trim();
    if (!s || /^(javascript|vbscript|data\s*:\s*text\/html):/i.test(s)) return "assets/shop-gallery/shop-01.jpg";
    return s;
  };
  const clone = (v) => JSON.parse(JSON.stringify(v ?? {}));

  const state = {
    client: null,
    session: null,
    profile: null,
    onAuditChange: null,
    subTab: "home",
    pages: [],
    drafts: [],
    revisions: [],
    services: [],
    gallery: [],
    announcements: [],
    media: [],
    settings: {},
    staff: [],
    selectedSlug: "home",
    selectedSectionIndex: 0,
    editorLang: "en",
    editorMode: "edit",
    previewViewport: "desktop",
    draftPageData: null,
    dirtyPage: false,
    mediaPickerTarget: null,
    dragIndex: null,
    statusMsg: "",
    statusErr: false,
  };

  function role() {
    return String(state.profile?.role || "").toUpperCase();
  }
  function canDraft() { return DRAFT_ROLES.has(role()); }
  function canFull() { return FULL_ROLES.has(role()); }
  function canServices() { return SERVICE_ROLES.has(role()); }
  function canMedia() { return MEDIA_ROLES.has(role()); }

  function setStatus(msg, isErr = false) {
    state.statusMsg = msg;
    state.statusErr = isErr;
    const el = document.getElementById("cmsGlobalStatus");
    if (el) {
      el.textContent = msg;
      el.className = isErr ? "error" : "ok-msg";
    }
  }

  async function callCmsFn(payload) {
    const { data: sessionData } = await state.client.auth.getSession();
    const token = sessionData?.session?.access_token || state.session?.access_token;
    const cfg = window.GURUKRUPA_CONFIG || {};
    const url = `${cfg.supabaseUrl || "https://fnsueklwnlndbismlwda.supabase.co"}/functions/v1/cms-admin`;
    const key = cfg.supabasePublishableKey || "sb_publishable_YeQac-5UJ8yjNb1xzyU7BA_luVBWfZ7";
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.success) {
      throw new Error(out.error || `CMS action failed (${res.status}).`);
    }
    if (typeof state.onAuditChange === "function") state.onAuditChange().catch(() => {});
    return out;
  }

  function pageSlugToHtml(slug) {
    return slug === "home" ? "index.html" : `${slug}.html`;
  }

  function getMissingTranslations(obj, out = [], prefix = "") {
    if (!obj || typeof obj !== "object") return out;
    if (Array.isArray(obj)) {
      obj.forEach((v, i) => getMissingTranslations(v, out, `${prefix}[${i}]`));
      return out;
    }
    if ("en" in obj || "mr" in obj || "hi" in obj) {
      const en = String(obj.en || "").trim();
      if (en) {
        if (!String(obj.mr || "").trim()) out.push(`${prefix || "text"} (MR)`);
        if (!String(obj.hi || "").trim()) out.push(`${prefix || "text"} (HI)`);
      }
      return out;
    }
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === "object") getMissingTranslations(v, out, prefix ? `${prefix}.${k}` : k);
    }
    return out;
  }

  function mediaUsageCount(item) {
    const needles = [item.public_url, item.storage_path].filter(Boolean);
    const hay = JSON.stringify({
      pages: state.pages.map((p) => p.content),
      drafts: state.drafts.map((d) => d.draft_payload),
      services: state.services.map((s) => s.image_path),
      gallery: state.gallery.map((g) => g.image_path),
      announcements: state.announcements.map((a) => a.image_url),
      settings: state.settings,
    });
    return needles.reduce((count, n) => count + (hay.split(n).length - 1), 0);
  }

  async function loadAllCmsData() {
    const [pRes, dRes, rRes, sRes, gRes, aRes, mRes, stRes, staffRes] = await Promise.all([
      state.client.from("site_pages").select("*").is("deleted_at", null).order("slug"),
      state.client.from("cms_drafts").select("*").order("updated_at", { ascending: false }),
      state.client.from("cms_revisions").select("*").order("created_at", { ascending: false }).limit(80),
      state.client.from("services").select("*").is("deleted_at", null).order("sort_order", { ascending: true }),
      state.client.from("gallery_items").select("*").is("deleted_at", null).order("sort_order", { ascending: true }),
      state.client.from("announcements").select("*").is("deleted_at", null).order("priority", { ascending: false }),
      state.client.from("cms_media").select("*").is("deleted_at", null).order("created_at", { ascending: false }),
      state.client.from("site_settings").select("*"),
      state.client.from("admin_profiles").select("*").order("created_at", { ascending: true }),
    ]);

    const firstErr = [pRes, dRes, rRes, sRes, gRes, aRes, mRes, stRes].find((r) => r.error)?.error;
    if (firstErr) {
      setStatus(`Partial CMS read warning: ${firstErr.message}`, true);
    }

    state.pages = pRes.data || [];
    state.drafts = dRes.data || [];
    state.revisions = rRes.data || [];
    state.services = sRes.data || [];
    state.gallery = gRes.data || [];
    state.announcements = aRes.data || [];
    state.media = mRes.data || [];
    state.staff = staffRes.data || [];
    state.settings = {};
    (stRes.data || []).forEach((row) => {
      state.settings[row.setting_key] = row.setting_value;
    });

    if (!state.dirtyPage) loadSelectedPageIntoEditor();
  }

  function loadSelectedPageIntoEditor() {
    const page = state.pages.find((p) => p.slug === state.selectedSlug) || state.pages[0];
    if (!page) {
      state.draftPageData = null;
      return;
    }
    state.selectedSlug = page.slug;
    const draft = state.drafts.find((d) => d.draft_key === `page:${page.slug}`);
    const content = clone(draft?.draft_payload || page.content || { seo: {}, sections: [] });
    if (!Array.isArray(content.sections)) content.sections = [];
    if (!content.seo || typeof content.seo !== "object") content.seo = {};
    state.draftPageData = {
      slug: page.slug,
      title: clone(draft?.draft_title || page.title || { en: page.slug, mr: "", hi: "" }),
      content,
      hasDraft: Boolean(draft),
      draftStatus: draft?.status || page.status || "PUBLISHED",
      scheduledAt: draft?.scheduled_at || "",
      version: page.current_version || 1,
    };
    state.selectedSectionIndex = Math.min(state.selectedSectionIndex, Math.max(0, content.sections.length - 1));
    state.dirtyPage = false;
  }

  function ensureLangObj(parent, key) {
    if (!parent[key] || typeof parent[key] !== "object") parent[key] = { en: String(parent[key] || ""), mr: "", hi: "" };
    return parent[key];
  }

  function render() {
    const root = document.getElementById("cmsControlRoot");
    if (!root) return;

    const tabs = [
      { id: "home", label: "Control Centre" },
      { id: "pages", label: "Visual Page Editor" },
      { id: "services", label: "Services" },
      { id: "gallery", label: "Gallery" },
      { id: "announcements", label: "Announcements" },
      { id: "nav", label: "Navigation & Footer" },
      { id: "media", label: "Media Library" },
      { id: "design", label: "Design Studio" },
      { id: "business", label: "Business & Policies" },
      { id: "seo", label: "SEO Manager" },
      { id: "history", label: "Versions & Rollback" },
    ];
    if (role() === "OWNER") tabs.push({ id: "staff", label: "Staff Roles" });

    root.innerHTML = `
      <div class="cms-subnav" role="tablist" aria-label="Website Control Centre sections">
        ${tabs.map((t) => `<button type="button" class="cms-subbtn ${state.subTab === t.id ? "active" : ""}" data-cms-subtab="${t.id}">${safe(t.label)}</button>`).join("")}
      </div>
      <div id="cmsGlobalStatus" class="${state.statusErr ? "error" : "ok-msg"}" style="margin:0 0 12px">${safe(state.statusMsg)}</div>
      <div id="cmsSubBody"></div>
    `;

    root.querySelectorAll("[data-cms-subtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.subTab = btn.dataset.cmsSubtab;
        render();
      });
    });

    const body = document.getElementById("cmsSubBody");
    const handlers = {
      home: renderHome,
      pages: renderVisualEditor,
      services: renderServicesManager,
      gallery: renderGalleryManager,
      announcements: renderAnnouncementsManager,
      nav: renderNavFooterManager,
      media: renderMediaLibrary,
      design: renderDesignStudio,
      business: renderBusinessAndPolicies,
      seo: renderSeoManager,
      history: renderVersionHistory,
      staff: renderStaffRoles,
    };
    (handlers[state.subTab] || renderHome)(body);
  }

  function renderHome(el) {
    const totalPages = state.pages.length;
    const publishedPages = state.pages.filter((p) => p.is_published).length;
    const draftCount = state.drafts.length;
    const scheduledCount = state.drafts.filter((d) => d.status === "SCHEDULED").length + state.announcements.filter((a) => a.status === "SCHEDULED").length;
    const missingTotal = state.pages.reduce((sum, p) => sum + getMissingTranslations(p.content).length, 0);

    el.innerHTML = `
      <div class="stats">
        <div class="stat"><span>Total Public Pages</span><strong>${totalPages}</strong><small>${publishedPages} published live</small></div>
        <div class="stat"><span>Unpublished Drafts</span><strong>${draftCount}</strong><small>${scheduledCount} scheduled change(s)</small></div>
        <div class="stat"><span>Missing MR/HI Strings</span><strong>${missingTotal}</strong><small>Across all page sections</small></div>
        <div class="stat"><span>Media Assets</span><strong>${state.media.length}</strong><small>${state.services.length} services · ${state.gallery.length} gallery</small></div>
      </div>

      <div class="panel" style="margin-bottom:16px">
        <div class="orders-heading">
          <div><h3>Quick Website Actions</h3><p>Launch visual editing, publish scheduled updates, or preview the public storefront.</p></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn small" id="cmsRunScheduledBtn">Publish Due Scheduled Items</button>
            <a href="index.html" target="_blank" rel="noopener noreferrer" class="btn secondary small" style="text-decoration:none">Open Live Website ↗</a>
          </div>
        </div>
        <div class="cms-quick-grid">
          <button type="button" class="btn secondary" data-jump="pages:home">Edit Homepage</button>
          <button type="button" class="btn secondary" data-jump="services">Manage Services</button>
          <button type="button" class="btn secondary" data-jump="nav">Navigation &amp; Footer</button>
          <button type="button" class="btn secondary" data-jump="gallery">Manage Gallery</button>
          <button type="button" class="btn secondary" data-jump="announcements">Announcements</button>
          <button type="button" class="btn secondary" data-jump="seo">SEO &amp; Open Graph</button>
          <button type="button" class="btn secondary" data-jump="design">Design Studio</button>
          <button type="button" class="btn secondary" data-jump="business">Business Info &amp; Policies</button>
        </div>
      </div>

      <div class="grid-2">
        <div class="panel">
          <h3>Active Drafts &amp; Scheduled Queue</h3>
          ${state.drafts.length ? state.drafts.map((d) => `
            <div class="order" style="margin-top:10px">
              <div class="order-top">
                <div><strong>${safe(d.entity_type)}:${safe(d.entity_slug)}</strong><div class="muted">${safe(d.status)}${d.scheduled_at ? " · " + new Date(d.scheduled_at).toLocaleString("en-IN") : ""}</div></div>
                ${d.entity_type === "page" ? `<button type="button" class="btn secondary small" data-open-draft="${safe(d.entity_slug)}">Edit</button>` : ""}
              </div>
            </div>
          `).join("") : '<p class="empty">All pages and settings match live published versions.</p>'}
        </div>
        <div class="panel">
          <h3>Recent Publications</h3>
          ${state.revisions.slice(0, 6).map((r) => `
            <div class="order" style="margin-top:10px">
              <div class="order-top">
                <div><strong>${safe(r.entity_type)}:${safe(r.entity_slug)} (v${r.version_number})</strong><div class="muted">${safe(r.change_summary || "Published")} · ${new Date(r.created_at).toLocaleString("en-IN")}</div></div>
              </div>
            </div>
          `).join("") || '<p class="empty">No published revisions recorded yet.</p>'}
        </div>
      </div>
    `;

    el.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [tab, slug] = btn.dataset.jump.split(":");
        state.subTab = tab;
        if (slug) {
          state.selectedSlug = slug;
          state.dirtyPage = false;
          loadSelectedPageIntoEditor();
        }
        render();
      });
    });
    el.querySelectorAll("[data-open-draft]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.subTab = "pages";
        state.selectedSlug = btn.dataset.openDraft;
        state.dirtyPage = false;
        loadSelectedPageIntoEditor();
        render();
      });
    });
    document.getElementById("cmsRunScheduledBtn")?.addEventListener("click", async () => {
      try {
        const res = await callCmsFn({ action: "publish_scheduled" });
        setStatus(`Scheduled check complete: ${res.published_count} item(s) published.`);
        await loadAllCmsData();
        render();
      } catch (e) { setStatus(e.message, true); }
    });
  }

  function renderVisualEditor(el) {
    const dp = state.draftPageData;
    const sections = dp?.content?.sections || [];
    const activeSec = sections[state.selectedSectionIndex] || sections[0] || null;
    const missing = dp ? getMissingTranslations(dp.content) : [];
    const previewWidths = { desktop: "100%", tablet: "768px", mobile: "390px" };
    const previewFile = dp ? `${pageSlugToHtml(dp.slug)}?preview=draft` : "index.html";

    el.innerHTML = `
      <div class="panel" style="margin-bottom:16px">
        <div class="cms-editor-topbar">
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
            <label for="cmsPageSelect" style="margin:0;white-space:nowrap">Editing Page:</label>
            <select id="cmsPageSelect" style="width:auto;min-width:190px">
              ${state.pages.map((p) => `<option value="${safe(p.slug)}" ${p.slug === state.selectedSlug ? "selected" : ""}>${safe(p.slug)} (${p.is_published ? "Live v" + p.current_version : "Draft"})</option>`).join("")}
            </select>
            <button type="button" class="btn secondary small" id="cmsNewPageBtn" ${canDraft() ? "" : "disabled"}>+ New Page</button>
            <div class="cms-mode-switch">
              <button type="button" class="btn small ${state.editorMode === "edit" ? "" : "secondary"}" data-ed-mode="edit">Edit Mode</button>
              <button type="button" class="btn small ${state.editorMode === "preview" ? "" : "secondary"}" data-ed-mode="preview">Visual Preview Mode</button>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <span class="tag">${dp?.hasDraft ? "Draft Pending" : "Synced with Live"}${state.dirtyPage ? " · Unsaved*" : ""}</span>
            ${missing.length ? `<span class="tag" style="border-color:#d99a38;color:#f5c56c">${missing.length} missing translation(s)</span>` : '<span class="tag" style="border-color:#2d6a4f;color:#80ed99">EN/MR/HI Complete</span>'}
            <button type="button" class="btn secondary small" id="cmsSaveDraftBtn" ${canDraft() ? "" : "disabled"}>Save Draft</button>
            <button type="button" class="btn small" id="cmsPublishPageBtn" ${canDraft() ? "" : "disabled"}>Publish Live</button>
            <button type="button" class="btn secondary small" id="cmsSchedulePageBtn" ${canDraft() ? "" : "disabled"}>Schedule</button>
            ${dp?.hasDraft ? `<button type="button" class="btn danger small" id="cmsDiscardDraftBtn" ${canDraft() ? "" : "disabled"}>Discard Draft</button>` : ""}
            <a href="${safe(previewFile)}" target="_blank" rel="noopener noreferrer" class="btn secondary small" style="text-decoration:none">Draft Tab ↗</a>
          </div>
        </div>
      </div>

      ${state.editorMode === "preview" ? `
        <div class="panel">
          <div class="orders-heading">
            <div><h3>Visual Preview Canvas (${safe(previewFile)})</h3><p>Save Draft first to preview unpublished section edits inside the live iframe.</p></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn small ${state.previewViewport === "desktop" ? "" : "secondary"}" data-vp="desktop">Desktop</button>
              <button type="button" class="btn small ${state.previewViewport === "tablet" ? "" : "secondary"}" data-vp="tablet">Tablet (768px)</button>
              <button type="button" class="btn small ${state.previewViewport === "mobile" ? "" : "secondary"}" data-vp="mobile">Mobile (390px)</button>
            </div>
          </div>
          <div class="cms-preview-stage">
            <iframe id="cmsPreviewFrame" src="${safe(previewFile)}" title="Visual page preview" style="width:${previewWidths[state.previewViewport]};height:660px;border:1px solid #354a67;border-radius:14px;background:#fff"></iframe>
          </div>
        </div>
      ` : `
        <div class="cms-editor-grid">
          <div class="panel">
            <div class="orders-heading">
              <div><h3>Page Sections</h3><p>Drag &amp; drop or use arrows to reorder sections.</p></div>
            </div>
            <div style="display:flex;gap:8px;margin-bottom:12px">
              <select id="cmsAddSectionType">${SECTION_TEMPLATES.map((t) => `<option value="${t.type}">${safe(t.label)}</option>`).join("")}</select>
              <button type="button" class="btn secondary small" id="cmsAddSectionBtn" ${canDraft() ? "" : "disabled"}>+ Add</button>
            </div>
            <div class="cms-section-list" id="cmsSectionList">
              ${sections.map((s, idx) => `
                <div class="cms-section-item ${idx === state.selectedSectionIndex ? "selected" : ""}" draggable="true" data-sec-idx="${idx}">
                  <div style="min-width:0">
                    <strong>${idx + 1}. ${safe(s.data?.heading?.[state.editorLang] || s.data?.heading?.en || s.id)}</strong>
                    <div class="muted">${safe(s.type)} · ${s.visible === false ? "Hidden" : "Visible"}</div>
                  </div>
                  <div class="cms-sec-actions">
                    <button type="button" class="btn secondary small" data-sec-up="${idx}" ${idx === 0 ? "disabled" : ""} title="Move up">↑</button>
                    <button type="button" class="btn secondary small" data-sec-down="${idx}" ${idx === sections.length - 1 ? "disabled" : ""} title="Move down">↓</button>
                    <button type="button" class="btn secondary small" data-sec-vis="${idx}">${s.visible === false ? "Show" : "Hide"}</button>
                    <button type="button" class="btn secondary small" data-sec-dup="${idx}" title="Duplicate">⧉</button>
                    <button type="button" class="btn danger small" data-sec-del="${idx}" title="Delete">✕</button>
                  </div>
                </div>
              `).join("") || '<p class="empty">No sections yet. Add one above.</p>'}
            </div>
          </div>

          <div class="panel">
            <div class="orders-heading">
              <div><h3>Section &amp; Language Inspector</h3><p>Edit English, Marathi, and Hindi independently. Editing one language never overwrites another.</p></div>
              <div class="cms-lang-tabs">
                ${["en", "mr", "hi"].map((lg) => `<button type="button" class="btn small ${state.editorLang === lg ? "" : "secondary"}" data-ed-lang="${lg}">${lg === "en" ? "English" : lg === "mr" ? "मराठी (MR)" : "हिन्दी (HI)"}</button>`).join("")}
              </div>
            </div>

            <div class="cms-subbox">
              <label for="cmsPageTitleInput">Page Title (${state.editorLang.toUpperCase()})</label>
              <input id="cmsPageTitleInput" type="text" value="${safe(dp?.title?.[state.editorLang] || "")}">
            </div>

            ${activeSec ? renderSectionFieldsHtml(activeSec, state.editorLang) : '<p class="empty">Select a section on the left to edit its content.</p>'}
          </div>
        </div>
      `}
    `;

    document.getElementById("cmsPageSelect")?.addEventListener("change", (e) => {
      if (state.dirtyPage && !confirm("You have unsaved local edits on this page. Switch pages anyway?")) {
        e.target.value = state.selectedSlug;
        return;
      }
      state.selectedSlug = e.target.value;
      state.selectedSectionIndex = 0;
      state.dirtyPage = false;
      loadSelectedPageIntoEditor();
      render();
    });

    el.querySelectorAll("[data-ed-mode]").forEach((b) => {
      b.addEventListener("click", () => { state.editorMode = b.dataset.edMode; render(); });
    });
    el.querySelectorAll("[data-vp]").forEach((b) => {
      b.addEventListener("click", () => { state.previewViewport = b.dataset.vp; render(); });
    });
    el.querySelectorAll("[data-ed-lang]").forEach((b) => {
      b.addEventListener("click", () => { state.editorLang = b.dataset.edLang; render(); });
    });

    document.getElementById("cmsNewPageBtn")?.addEventListener("click", async () => {
      const slug = prompt("Enter URL slug for the new public page (lowercase letters, digits, hyphens, e.g. offers):")?.trim().toLowerCase();
      if (!slug) return;
      const titleEn = prompt("Page title (English):", slug.replace(/-/g, " ")) || slug;
      try {
        await callCmsFn({ action: "create_page", slug, title: { en: titleEn, mr: "", hi: "" }, content: { seo: { title: { en: titleEn } }, sections: [clone(SECTION_TEMPLATES[1])] } });
        state.selectedSlug = slug;
        await loadAllCmsData();
        setStatus(`Created page '${slug}' as private draft.`);
        render();
      } catch (e) { setStatus(e.message, true); }
    });

    document.getElementById("cmsPageTitleInput")?.addEventListener("input", (e) => {
      dp.title[state.editorLang] = e.target.value;
      state.dirtyPage = true;
    });

    document.getElementById("cmsAddSectionBtn")?.addEventListener("click", () => {
      const type = document.getElementById("cmsAddSectionType").value;
      const tpl = SECTION_TEMPLATES.find((t) => t.type === type) || SECTION_TEMPLATES[6];
      const next = { id: `${type}-${Date.now().toString(36)}`, type, visible: true, order: sections.length + 1, data: clone(tpl.data) };
      sections.push(next);
      sections.forEach((s, i) => { s.order = i + 1; });
      state.selectedSectionIndex = sections.length - 1;
      state.dirtyPage = true;
      render();
    });

    el.querySelectorAll("[data-sec-idx]").forEach((item) => {
      const idx = Number(item.dataset.secIdx);
      item.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        state.selectedSectionIndex = idx;
        render();
      });
      item.addEventListener("dragstart", () => { state.dragIndex = idx; item.style.opacity = "0.5"; });
      item.addEventListener("dragend", () => { item.style.opacity = "1"; });
      item.addEventListener("dragover", (e) => { e.preventDefault(); });
      item.addEventListener("drop", (e) => {
        e.preventDefault();
        if (state.dragIndex === null || state.dragIndex === idx) return;
        const [moved] = sections.splice(state.dragIndex, 1);
        sections.splice(idx, 0, moved);
        sections.forEach((s, i) => { s.order = i + 1; });
        state.selectedSectionIndex = idx;
        state.dragIndex = null;
        state.dirtyPage = true;
        render();
      });
    });

    el.querySelectorAll("[data-sec-up]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.secUp);
      if (i > 0) {
        [sections[i - 1], sections[i]] = [sections[i], sections[i - 1]];
        sections.forEach((s, k) => { s.order = k + 1; });
        state.selectedSectionIndex = i - 1;
        state.dirtyPage = true;
        render();
      }
    }));
    el.querySelectorAll("[data-sec-down]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.secDown);
      if (i < sections.length - 1) {
        [sections[i + 1], sections[i]] = [sections[i], sections[i + 1]];
        sections.forEach((s, k) => { s.order = k + 1; });
        state.selectedSectionIndex = i + 1;
        state.dirtyPage = true;
        render();
      }
    }));
    el.querySelectorAll("[data-sec-vis]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.secVis);
      sections[i].visible = sections[i].visible === false;
      state.dirtyPage = true;
      render();
    }));
    el.querySelectorAll("[data-sec-dup]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.secDup);
      const copy = clone(sections[i]);
      copy.id = `${copy.type || "sec"}-${Date.now().toString(36)}`;
      sections.splice(i + 1, 0, copy);
      sections.forEach((s, k) => { s.order = k + 1; });
      state.selectedSectionIndex = i + 1;
      state.dirtyPage = true;
      render();
    }));
    el.querySelectorAll("[data-sec-del]").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.secDel);
      if (!confirm(`Delete section "${sections[i]?.id}" from draft? You can restore previous published versions anytime.`)) return;
      sections.splice(i, 1);
      sections.forEach((s, k) => { s.order = k + 1; });
      state.selectedSectionIndex = Math.max(0, Math.min(state.selectedSectionIndex, sections.length - 1));
      state.dirtyPage = true;
      render();
    }));

    el.querySelectorAll("[data-sec-field]").forEach((input) => {
      input.addEventListener("input", () => {
        if (!activeSec) return;
        const field = input.dataset.secField;
        const lg = state.editorLang;
        activeSec.data = activeSec.data || {};
        if (field === "button_href" || field === "image_url") {
          activeSec.data[field] = input.value;
        } else if (field === "primary_label") {
          activeSec.data.primary_cta = activeSec.data.primary_cta || { label: {}, href: "print-online.html" };
          ensureLangObj(activeSec.data.primary_cta, "label")[lg] = input.value;
        } else if (field === "primary_href") {
          activeSec.data.primary_cta = activeSec.data.primary_cta || { label: {}, href: "" };
          activeSec.data.primary_cta.href = input.value;
        } else {
          ensureLangObj(activeSec.data, field)[lg] = input.value;
        }
        state.dirtyPage = true;
      });
    });

    document.getElementById("cmsPickMediaForSec")?.addEventListener("click", () => {
      state.mediaPickerTarget = (url) => {
        if (activeSec) {
          activeSec.data = activeSec.data || {};
          activeSec.data.image_url = url;
          state.dirtyPage = true;
          state.subTab = "pages";
          render();
        }
      };
      state.subTab = "media";
      render();
    });

    document.getElementById("cmsSaveDraftBtn")?.addEventListener("click", async () => {
      try {
        await callCmsFn({ action: "save_draft", entity_type: "page", entity_slug: dp.slug, title: dp.title, payload: dp.content });
        state.dirtyPage = false;
        await loadAllCmsData();
        setStatus(`Saved private draft for '${dp.slug}'. Live site is unchanged.`);
        render();
      } catch (e) { setStatus(e.message, true); }
    });

    document.getElementById("cmsSchedulePageBtn")?.addEventListener("click", async () => {
      const when = prompt("Enter scheduled publish date/time (ISO or YYYY-MM-DD HH:MM local):", new Date(Date.now() + 3600000).toISOString().slice(0, 16));
      if (!when) return;
      const iso = new Date(when).toISOString();
      try {
        await callCmsFn({ action: "save_draft", entity_type: "page", entity_slug: dp.slug, title: dp.title, payload: dp.content, status: "SCHEDULED", scheduled_at: iso });
        state.dirtyPage = false;
        await loadAllCmsData();
        setStatus(`Scheduled '${dp.slug}' for ${new Date(iso).toLocaleString("en-IN")}.`);
        render();
      } catch (e) { setStatus(e.message, true); }
    });

    document.getElementById("cmsPublishPageBtn")?.addEventListener("click", async () => {
      const summary = prompt("Optional version summary for audit & rollback history:", `Updated ${dp.slug} content`) || `Published ${dp.slug}`;
      try {
        const res = await callCmsFn({ action: "publish_page", slug: dp.slug, title: dp.title, content: dp.content, summary });
        state.dirtyPage = false;
        await loadAllCmsData();
        setStatus(`Published '${dp.slug}' v${res.version} live! Changes appear immediately without GitHub deploy.`);
        render();
      } catch (e) { setStatus(e.message, true); }
    });

    document.getElementById("cmsDiscardDraftBtn")?.addEventListener("click", async () => {
      if (!confirm(`Discard unpublished draft for '${dp.slug}' and revert editor to live version?`)) return;
      try {
        await callCmsFn({ action: "discard_draft", draft_key: `page:${dp.slug}` });
        state.dirtyPage = false;
        await loadAllCmsData();
        loadSelectedPageIntoEditor();
        setStatus(`Discarded draft for '${dp.slug}'.`);
        render();
      } catch (e) { setStatus(e.message, true); }
    });
  }

  function renderSectionFieldsHtml(sec, lang) {
    const d = sec.data || {};
    const val = (k) => safe((d[k] && typeof d[k] === "object" ? d[k][lang] : d[k]) || "");
    const missBadge = (k) => (d[k]?.en && !String(d[k]?.[lang] || "").trim() && lang !== "en")
      ? '<span class="cms-missing-badge">Missing ' + lang.toUpperCase() + "</span>" : "";
    return `
      <div class="cms-inspector-fields">
        <div class="muted">Section ID: <code>${safe(sec.id)}</code> · Type: <strong>${safe(sec.type)}</strong></div>
        <label>Eyebrow / Small Label (${lang.toUpperCase()}) ${missBadge("eyebrow")}</label>
        <input type="text" data-sec-field="eyebrow" value="${val("eyebrow")}">
        <label>Heading (${lang.toUpperCase()}) ${missBadge("heading")}</label>
        <input type="text" data-sec-field="heading" value="${val("heading")}">
        <label>Description / Body (${lang.toUpperCase()}) ${missBadge(d.body ? "body" : "description")}</label>
        <textarea rows="4" data-sec-field="${d.body !== undefined ? "body" : "description"}">${d.body !== undefined ? val("body") : val("description")}</textarea>
        ${d.primary_cta ? `
          <div class="grid-2">
            <div><label>Primary Button Label (${lang.toUpperCase()})</label><input type="text" data-sec-field="primary_label" value="${safe(d.primary_cta?.label?.[lang] || "")}"></div>
            <div><label>Primary Button Link</label><input type="text" data-sec-field="primary_href" value="${safe(d.primary_cta?.href || "")}"></div>
          </div>
        ` : `
          <div class="grid-2">
            <div><label>Button Label (${lang.toUpperCase()}) ${missBadge("button_label")}</label><input type="text" data-sec-field="button_label" value="${val("button_label")}"></div>
            <div><label>Button Destination Link</label><input type="text" data-sec-field="button_href" value="${safe(d.button_href || "")}"></div>
          </div>
        `}
        <div class="grid-2">
          <div>
            <label>Section Image URL</label>
            <div style="display:flex;gap:8px">
              <input type="text" data-sec-field="image_url" value="${safe(d.image_url || "")}" placeholder="assets/shop-gallery/shop-01.jpg">
              <button type="button" class="btn secondary small" id="cmsPickMediaForSec">Media</button>
            </div>
          </div>
          <div><label>Image Alt Text (${lang.toUpperCase()}) ${missBadge("alt_text")}</label><input type="text" data-sec-field="alt_text" value="${val("alt_text")}"></div>
        </div>
      </div>
    `;
  }

  function renderServicesManager(el) {
    el.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <div class="orders-heading"><div><h3>Add or Update Business Service</h3><p>Manage real services displayed on Home and Services pages. Print Online pricing stays server-enforced.</p></div></div>
          <form id="cmsSrvEditForm">
            <input type="hidden" id="srvEditId">
            <label>Title (English) *</label><input id="srvNameEn" type="text" required>
            <div class="grid-2">
              <div><label>Title (मराठी)</label><input id="srvNameMr" type="text"></div>
              <div><label>Title (हिन्दी)</label><input id="srvNameHi" type="text"></div>
            </div>
            <label>Description (English) *</label><textarea id="srvDescEn" rows="2" required></textarea>
            <div class="grid-2">
              <div><label>Description (मराठी)</label><textarea id="srvDescMr" rows="2"></textarea></div>
              <div><label>Description (हिन्दी)</label><textarea id="srvDescHi" rows="2"></textarea></div>
            </div>
            <div class="grid-2">
              <div><label>Category</label><input id="srvCategory" type="text" value="Services"></div>
              <div><label>Action Link</label><input id="srvActionUrl" type="text" value="contact.html"></div>
            </div>
            <div class="grid-2">
              <div><label>Button Label (EN)</label><input id="srvActionEn" type="text" value="Enquire now ↗"></div>
              <div><label>Display Order</label><input id="srvSortOrder" type="number" min="1" value="${state.services.length + 1}"></div>
            </div>
            <div style="display:flex;gap:8px;margin-top:14px">
              <button type="submit" class="btn small" ${canServices() ? "" : "disabled"}>Save Service</button>
              <button type="button" class="btn secondary small" id="srvResetBtn">Clear Form</button>
            </div>
          </form>
        </div>
        <div class="panel">
          <h3>Published &amp; Hidden Services (${state.services.length})</h3>
          <div class="orders" style="margin-top:12px">
            ${state.services.map((s) => `
              <div class="order">
                <div class="order-top">
                  <div>
                    <strong>${safe(s.sort_order)}. ${safe(s.name?.en || s.slug)}</strong>
                    <div class="muted">${safe(s.category)} · ${s.is_active ? "Visible" : "Hidden"} · ${safe(s.action_url || "contact.html")}</div>
                    <div class="muted">${safe(s.description?.en || "")}</div>
                  </div>
                  <div class="status-actions">
                    <button type="button" class="btn secondary small" data-edit-srv="${safe(s.id)}">Edit</button>
                    <button type="button" class="btn secondary small" data-toggle-srv="${safe(s.id)}" data-active="${s.is_active}">${s.is_active ? "Hide" : "Show"}</button>
                    <button type="button" class="btn danger small" data-del-srv="${safe(s.id)}">Delete</button>
                  </div>
                </div>
              </div>
            `).join("") || '<p class="empty">No services yet.</p>'}
          </div>
        </div>
      </div>
    `;

    document.getElementById("srvResetBtn")?.addEventListener("click", () => {
      document.getElementById("cmsSrvEditForm").reset();
      document.getElementById("srvEditId").value = "";
    });

    document.getElementById("cmsSrvEditForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!canServices()) return setStatus("Service manager role required.", true);
      const id = document.getElementById("srvEditId").value;
      const nameEn = document.getElementById("srvNameEn").value.trim();
      const payload = {
        name: { en: nameEn, mr: document.getElementById("srvNameMr").value.trim(), hi: document.getElementById("srvNameHi").value.trim() },
        description: { en: document.getElementById("srvDescEn").value.trim(), mr: document.getElementById("srvDescMr").value.trim(), hi: document.getElementById("srvDescHi").value.trim() },
        category: document.getElementById("srvCategory").value.trim() || "Services",
        action_url: document.getElementById("srvActionUrl").value.trim() || "contact.html",
        action_label: { en: document.getElementById("srvActionEn").value.trim() || "Enquire now ↗" },
        sort_order: Number(document.getElementById("srvSortOrder").value || 1),
      };
      try {
        const cur = id ? state.services.find((x) => x.id === id) : null;
        payload.id = id || undefined;
        payload.slug = cur?.slug || (nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36).slice(-4));
        payload.icon = cur?.icon || String(payload.sort_order).padStart(2, "0");
        payload.is_active = cur ? cur.is_active !== false : true;
        await callCmsFn({ action: "save_service", service: payload });
        setStatus(id ? "Service updated live (audited)." : "Service added live (audited).");
        await loadAllCmsData();
        render();
      } catch (err) { setStatus(err.message, true); }
    });

    el.querySelectorAll("[data-edit-srv]").forEach((b) => b.addEventListener("click", () => {
      const s = state.services.find((x) => x.id === b.dataset.editSrv);
      if (!s) return;
      document.getElementById("srvEditId").value = s.id;
      document.getElementById("srvNameEn").value = s.name?.en || "";
      document.getElementById("srvNameMr").value = s.name?.mr || "";
      document.getElementById("srvNameHi").value = s.name?.hi || "";
      document.getElementById("srvDescEn").value = s.description?.en || "";
      document.getElementById("srvDescMr").value = s.description?.mr || "";
      document.getElementById("srvDescHi").value = s.description?.hi || "";
      document.getElementById("srvCategory").value = s.category || "Services";
      document.getElementById("srvActionUrl").value = s.action_url || "contact.html";
      document.getElementById("srvActionEn").value = s.action_label?.en || "Enquire now ↗";
      document.getElementById("srvSortOrder").value = s.sort_order || 1;
    }));
    el.querySelectorAll("[data-toggle-srv]").forEach((b) => b.addEventListener("click", async () => {
      if (!canServices()) return setStatus("Read-only or service role required.", true);
      const cur = state.services.find((x) => x.id === b.dataset.toggleSrv);
      if (!cur) return;
      try {
        await callCmsFn({ action: "save_service", service: { ...cur, is_active: b.dataset.active !== "true" } });
        await loadAllCmsData();
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
    el.querySelectorAll("[data-del-srv]").forEach((b) => b.addEventListener("click", async () => {
      if (!canServices()) return setStatus("Service manager role required.", true);
      if (!confirm("Remove this service from the public website?")) return;
      try {
        await callCmsFn({ action: "delete_service", id: b.dataset.delSrv });
        await loadAllCmsData();
        setStatus("Service archived (audited).");
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
  }

  function renderGalleryManager(el) {
    el.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <h3>Add / Edit Gallery Photo</h3>
          <form id="cmsGalForm">
            <input type="hidden" id="galEditId">
            <label>Image Path or Uploaded Media URL *</label>
            <div style="display:flex;gap:8px">
              <input id="galImgPath" type="text" placeholder="assets/shop-gallery/shop-01.jpg" required>
              <button type="button" class="btn secondary small" id="galPickMediaBtn">Media</button>
            </div>
            <label>Title (English) *</label><input id="galTitleEn" type="text" required>
            <div class="grid-2">
              <div><label>Title (मराठी)</label><input id="galTitleMr" type="text"></div>
              <div><label>Title (हिन्दी)</label><input id="galTitleHi" type="text"></div>
            </div>
            <label>Caption (English)</label><input id="galCapEn" type="text">
            <div class="grid-2">
              <div><label>Category</label><input id="galCategory" type="text" value="Shop"></div>
              <div><label>Order</label><input id="galOrder" type="number" min="1" value="${state.gallery.length + 1}"></div>
            </div>
            <label>Alt Text (EN)</label><input id="galAltEn" type="text" required>
            <div style="display:flex;gap:8px;margin-top:14px">
              <button type="submit" class="btn small" ${canMedia() ? "" : "disabled"}>Save Gallery Item</button>
              <button type="button" class="btn secondary small" id="galResetBtn">Clear</button>
            </div>
          </form>
        </div>
        <div class="panel">
          <h3>Gallery Photos (${state.gallery.length})</h3>
          <div class="orders" style="margin-top:12px">
            ${state.gallery.map((g) => `
              <div class="order">
                <div class="order-top">
                  <div style="display:flex;gap:12px;align-items:center">
                    <img src="${safe(safeImgUrl(g.image_path))}" alt="" style="width:58px;height:58px;object-fit:cover;border-radius:8px;border:1px solid #30415a">
                    <div><strong>${safe(g.title?.en || "Photo")}</strong><div class="muted">${safe(g.caption?.en || "")} · #${g.sort_order} · ${g.is_active ? "Visible" : "Hidden"}</div></div>
                  </div>
                  <div class="status-actions">
                    <button type="button" class="btn secondary small" data-edit-gal="${safe(g.id)}" ${canMedia() ? "" : "disabled"}>Edit</button>
                    <button type="button" class="btn secondary small" data-tog-gal="${safe(g.id)}" data-active="${g.is_active}" ${canMedia() ? "" : "disabled"}>${g.is_active ? "Hide" : "Show"}</button>
                    <button type="button" class="btn danger small" data-del-gal="${safe(g.id)}" ${canMedia() ? "" : "disabled"}>Delete</button>
                  </div>
                </div>
              </div>
            `).join("") || '<p class="empty">No gallery items found.</p>'}
          </div>
        </div>
      </div>
    `;

    document.getElementById("galPickMediaBtn")?.addEventListener("click", () => {
      state.mediaPickerTarget = (url) => {
        state.subTab = "gallery";
        render();
        setTimeout(() => { const inp = document.getElementById("galImgPath"); if (inp) inp.value = url; }, 30);
      };
      state.subTab = "media";
      render();
    });
    document.getElementById("galResetBtn")?.addEventListener("click", () => {
      document.getElementById("cmsGalForm").reset();
      document.getElementById("galEditId").value = "";
    });
    document.getElementById("cmsGalForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!canMedia()) return setStatus("Media manager role required.", true);
      const id = document.getElementById("galEditId").value;
      const cur = id ? state.gallery.find((x) => x.id === id) : null;
      const payload = {
        id: id || undefined,
        image_path: safeImgUrl(document.getElementById("galImgPath").value.trim()),
        title: { en: document.getElementById("galTitleEn").value.trim(), mr: document.getElementById("galTitleMr").value.trim(), hi: document.getElementById("galTitleHi").value.trim() },
        caption: { en: document.getElementById("galCapEn").value.trim() },
        alt_text: { en: document.getElementById("galAltEn").value.trim() },
        category: document.getElementById("galCategory").value.trim() || "Shop",
        sort_order: Number(document.getElementById("galOrder").value || 1),
        is_active: cur ? cur.is_active !== false : true,
      };
      try {
        await callCmsFn({ action: "save_gallery_item", item: payload });
        await loadAllCmsData();
        setStatus("Gallery updated live (audited).");
        render();
      } catch (err) { setStatus(err.message, true); }
    });
    el.querySelectorAll("[data-edit-gal]").forEach((b) => b.addEventListener("click", () => {
      const g = state.gallery.find((x) => x.id === b.dataset.editGal);
      if (!g) return;
      document.getElementById("galEditId").value = g.id;
      document.getElementById("galImgPath").value = g.image_path || "";
      document.getElementById("galTitleEn").value = g.title?.en || "";
      document.getElementById("galTitleMr").value = g.title?.mr || "";
      document.getElementById("galTitleHi").value = g.title?.hi || "";
      document.getElementById("galCapEn").value = g.caption?.en || "";
      document.getElementById("galCategory").value = g.category || "Shop";
      document.getElementById("galOrder").value = g.sort_order || 1;
      document.getElementById("galAltEn").value = g.alt_text?.en || "";
    }));
    el.querySelectorAll("[data-tog-gal]").forEach((b) => b.addEventListener("click", async () => {
      if (!canMedia()) return setStatus("Media manager role required.", true);
      const cur = state.gallery.find((x) => x.id === b.dataset.togGal);
      if (!cur) return;
      try {
        await callCmsFn({ action: "save_gallery_item", item: { ...cur, is_active: b.dataset.active !== "true" } });
        await loadAllCmsData();
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
    el.querySelectorAll("[data-del-gal]").forEach((b) => b.addEventListener("click", async () => {
      if (!canMedia()) return setStatus("Media manager role required.", true);
      if (!confirm("Delete this gallery item from the public website?")) return;
      try {
        await callCmsFn({ action: "delete_gallery_item", id: b.dataset.delGal });
        await loadAllCmsData();
        setStatus("Gallery item deleted (audited).");
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
  }

  function renderAnnouncementsManager(el) {
    el.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <h3>Create / Schedule Announcement Banner</h3>
          <form id="cmsAnn3Form">
            <label>Title (EN) *</label><input id="annTitleEn" type="text" required>
            <div class="grid-2">
              <div><label>Title (मराठी)</label><input id="annTitleMr" type="text"></div>
              <div><label>Title (हिन्दी)</label><input id="annTitleHi" type="text"></div>
            </div>
            <label>Message (EN) *</label><textarea id="annMsgEn" rows="2" required></textarea>
            <div class="grid-2">
              <div><label>Message (मराठी)</label><textarea id="annMsgMr" rows="2"></textarea></div>
              <div><label>Message (हिन्दी)</label><textarea id="annMsgHi" rows="2"></textarea></div>
            </div>
            <div class="grid-2">
              <div><label>Button Label (EN optional)</label><input id="annBtnLabel" type="text" placeholder="Print Online ↗"></div>
              <div><label>Button URL (optional)</label><input id="annBtnUrl" type="text" placeholder="print-online.html"></div>
            </div>
            <div class="grid-2">
              <div><label>Start Time (optional)</label><input id="annStartAt" type="datetime-local"></div>
              <div><label>End Time (auto-expires)</label><input id="annEndAt" type="datetime-local"></div>
            </div>
            <div class="grid-2">
              <div><label>Language Scope</label><select id="annLang"><option value="all">All Languages</option><option value="en">English Only</option><option value="mr">Marathi Only</option><option value="hi">Hindi Only</option></select></div>
              <div><label>Priority</label><input id="annPriority" type="number" value="1"></div>
            </div>
            <button type="submit" class="btn small" style="margin-top:14px" ${canDraft() ? "" : "disabled"}>Publish Announcement</button>
          </form>
        </div>
        <div class="panel">
          <h3>Announcements (${state.announcements.length})</h3>
          <div class="orders" style="margin-top:12px">
            ${state.announcements.map((a) => `
              <div class="order">
                <div class="order-top">
                  <div>
                    <strong>${safe(a.title?.en || a.title?.mr || "Notice")}</strong>
                    <div class="muted">${safe(a.message?.en || "")}</div>
                    <div class="muted">Lang: ${safe(a.language || "all")} · ${a.is_active ? "Active" : "Paused"}${a.ends_at ? " · Ends " + new Date(a.ends_at).toLocaleString("en-IN") : ""}</div>
                  </div>
                  <div class="status-actions">
                    <button type="button" class="btn secondary small" data-tog-ann="${safe(a.id)}" data-active="${a.is_active}" ${canDraft() ? "" : "disabled"}>${a.is_active ? "Pause" : "Activate"}</button>
                    <button type="button" class="btn danger small" data-del-ann="${safe(a.id)}" ${canDraft() ? "" : "disabled"}>Delete</button>
                  </div>
                </div>
              </div>
            `).join("") || '<p class="empty">No announcements yet.</p>'}
          </div>
        </div>
      </div>
    `;

    document.getElementById("cmsAnn3Form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!canDraft()) return setStatus("Content editor role required.", true);
      const sVal = document.getElementById("annStartAt").value;
      const eVal = document.getElementById("annEndAt").value;
      const lblEn = document.getElementById("annBtnLabel").value.trim();
      try {
        await callCmsFn({
          action: "save_announcement",
          announcement: {
            title: { en: document.getElementById("annTitleEn").value.trim(), mr: document.getElementById("annTitleMr").value.trim(), hi: document.getElementById("annTitleHi").value.trim() },
            message: { en: document.getElementById("annMsgEn").value.trim(), mr: document.getElementById("annMsgMr").value.trim(), hi: document.getElementById("annMsgHi").value.trim() },
            action_label: lblEn ? { en: lblEn } : {},
            action_url: document.getElementById("annBtnUrl").value.trim() || null,
            starts_at: sVal ? new Date(sVal).toISOString() : null,
            ends_at: eVal ? new Date(eVal).toISOString() : null,
            language: document.getElementById("annLang").value,
            priority: Number(document.getElementById("annPriority").value || 0),
            status: "PUBLISHED",
            is_active: true,
          },
        });
        e.target.reset();
        await loadAllCmsData();
        setStatus("Announcement published (audited).");
        render();
      } catch (err) { setStatus(err.message, true); }
    });
    el.querySelectorAll("[data-tog-ann]").forEach((b) => b.addEventListener("click", async () => {
      if (!canDraft()) return setStatus("Content editor role required.", true);
      const cur = state.announcements.find((x) => x.id === b.dataset.togAnn);
      if (!cur) return;
      try {
        await callCmsFn({ action: "save_announcement", announcement: { ...cur, is_active: b.dataset.active !== "true" } });
        await loadAllCmsData();
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
    el.querySelectorAll("[data-del-ann]").forEach((b) => b.addEventListener("click", async () => {
      if (!canDraft()) return setStatus("Content editor role required.", true);
      if (!confirm("Delete this announcement?")) return;
      try {
        await callCmsFn({ action: "delete_announcement", id: b.dataset.delAnn });
        await loadAllCmsData();
        setStatus("Announcement deleted (audited).");
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
  }

  function renderNavFooterManager(el) {
    const nav = clone(state.settings.navigation || { logo_text: "GURUKRUPA XEROX", logo_subtext: "& SOHAM MULTISERVICES", cta_label: { en: "Print Online", mr: "", hi: "" }, cta_href: "print-online.html", items: [] });
    const footer = clone(state.settings.footer || { description: { en: "" }, copyright: { en: "" }, bottom_tagline: { en: "" } });

    el.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <h3>Header &amp; Navigation Labels</h3>
          <p class="muted">Core links (Home, Print Online, Account, Track Order) are protected and cannot be removed.</p>
          <form id="cmsNavForm">
            <div class="grid-2">
              <div><label>Brand Name</label><input id="navLogoText" type="text" value="${safe(nav.logo_text || "")}"></div>
              <div><label>Brand Subtext</label><input id="navLogoSub" type="text" value="${safe(nav.logo_subtext || "")}"></div>
            </div>
            <div class="grid-2">
              <div><label>Header CTA (EN)</label><input id="navCtaEn" type="text" value="${safe(nav.cta_label?.en || "Print Online")}"></div>
              <div><label>Header CTA Link</label><input id="navCtaHref" type="text" value="${safe(nav.cta_href || "print-online.html")}"></div>
            </div>
            <div style="margin-top:12px">
              ${(nav.items || []).map((it, i) => `
                <div class="order" style="margin-top:8px;padding:12px">
                  <div class="order-top">
                    <strong>${safe(it.id)} (${safe(it.href)})${PROTECTED_NAV_IDS.has(it.id) ? " · Protected" : ""}</strong>
                    <label style="margin:0;display:flex;align-items:center;gap:6px"><input type="checkbox" data-nav-vis="${i}" ${it.visible !== false ? "checked" : ""} ${PROTECTED_NAV_IDS.has(it.id) ? "disabled" : ""} style="width:auto"> Visible</label>
                  </div>
                  <div class="grid-2" style="margin-top:6px">
                    <input type="text" data-nav-en="${i}" value="${safe(it.label?.en || "")}" placeholder="English">
                    <input type="text" data-nav-mr="${i}" value="${safe(it.label?.mr || "")}" placeholder="मराठी">
                  </div>
                </div>
              `).join("")}
            </div>
            <button type="submit" class="btn small" style="margin-top:14px" ${canFull() ? "" : "disabled"}>Publish Navigation</button>
          </form>
        </div>

        <div class="panel">
          <h3>Footer Content &amp; Copyright</h3>
          <form id="cmsFooterForm">
            <label>Footer Description (EN)</label><textarea id="ftDescEn" rows="2">${safe(footer.description?.en || "")}</textarea>
            <label>Footer Description (मराठी)</label><textarea id="ftDescMr" rows="2">${safe(footer.description?.mr || "")}</textarea>
            <label>Footer Description (हिन्दी)</label><textarea id="ftDescHi" rows="2">${safe(footer.description?.hi || "")}</textarea>
            <label>Copyright Text (EN)</label><input id="ftCopyEn" type="text" value="${safe(footer.copyright?.en || "")}">
            <label>Bottom Tagline (EN)</label><input id="ftTagEn" type="text" value="${safe(footer.bottom_tagline?.en || "")}">
            <button type="submit" class="btn small" style="margin-top:14px" ${canFull() ? "" : "disabled"}>Publish Footer</button>
          </form>
        </div>
      </div>
    `;

    document.getElementById("cmsNavForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      nav.logo_text = document.getElementById("navLogoText").value.trim();
      nav.logo_subtext = document.getElementById("navLogoSub").value.trim();
      nav.cta_label = { ...(nav.cta_label || {}), en: document.getElementById("navCtaEn").value.trim() };
      nav.cta_href = document.getElementById("navCtaHref").value.trim();
      el.querySelectorAll("[data-nav-en]").forEach((inp) => {
        const i = Number(inp.dataset.navEn);
        nav.items[i].label = nav.items[i].label || {};
        nav.items[i].label.en = inp.value.trim();
      });
      el.querySelectorAll("[data-nav-mr]").forEach((inp) => {
        const i = Number(inp.dataset.navMr);
        nav.items[i].label.mr = inp.value.trim();
      });
      el.querySelectorAll("[data-nav-vis]").forEach((chk) => {
        const i = Number(chk.dataset.navVis);
        if (!PROTECTED_NAV_IDS.has(nav.items[i].id)) nav.items[i].visible = chk.checked;
      });
      try {
        await callCmsFn({ action: "publish_setting", setting_key: "navigation", payload: nav, summary: "Updated site navigation" });
        await loadAllCmsData();
        setStatus("Navigation published live.");
        render();
      } catch (err) { setStatus(err.message, true); }
    });

    document.getElementById("cmsFooterForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      footer.description = { ...(footer.description || {}), en: document.getElementById("ftDescEn").value.trim(), mr: document.getElementById("ftDescMr").value.trim(), hi: document.getElementById("ftDescHi").value.trim() };
      footer.copyright = { ...(footer.copyright || {}), en: document.getElementById("ftCopyEn").value.trim() };
      footer.bottom_tagline = { ...(footer.bottom_tagline || {}), en: document.getElementById("ftTagEn").value.trim() };
      try {
        await callCmsFn({ action: "publish_setting", setting_key: "footer", payload: footer, summary: "Updated site footer" });
        await loadAllCmsData();
        setStatus("Footer published live.");
        render();
      } catch (err) { setStatus(err.message, true); }
    });
  }

  function renderMediaLibrary(el) {
    el.innerHTML = `
      <div class="panel" style="margin-bottom:16px">
        <div class="orders-heading">
          <div><h3>Upload to Media Library</h3><p>${state.mediaPickerTarget ? "Select any image below to insert it into your editor." : "Upload JPG, PNG or WebP images (max 5 MB). Used assets are protected from accidental deletion."}</p></div>
          ${state.mediaPickerTarget ? '<button type="button" class="btn secondary small" id="cancelMediaPickBtn">Cancel Picker</button>' : ""}
        </div>
        <form id="cmsMediaUploadForm" class="filters">
          <input id="cmsMediaFile" type="file" accept="image/png,image/jpeg,image/webp" required>
          <input id="cmsMediaFolder" type="text" value="general" placeholder="Folder (e.g. gallery, banners)">
          <input id="cmsMediaAlt" type="text" placeholder="Alt text description (EN)">
          <button type="submit" class="btn small" ${canMedia() ? "" : "disabled"}>Upload Image</button>
        </form>
      </div>
      <div class="cms-media-grid">
        ${state.media.map((m) => {
          const uses = mediaUsageCount(m);
          return `
            <div class="panel" style="padding:14px">
              <img src="${safe(m.public_url)}" alt="${safe(m.alt_text?.en || m.file_name)}" style="width:100%;height:140px;object-fit:cover;border-radius:10px;border:1px solid #30415a">
              <div style="margin-top:8px"><strong style="font-size:13px">${safe(m.file_name)}</strong></div>
              <div class="muted">${Math.round((m.file_size || 0) / 1024)} KB · ${m.width && m.height ? `${m.width}×${m.height}` : safe(m.folder)} · Used ${uses}×</div>
              <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">
                ${state.mediaPickerTarget ? `<button type="button" class="btn small" data-pick-url="${safe(m.public_url)}">Use Image</button>` : ""}
                <button type="button" class="btn secondary small" data-copy-url="${safe(m.public_url)}">Copy URL</button>
                <button type="button" class="btn danger small" data-del-media="${safe(m.id)}" ${uses > 0 ? 'title="Referenced in content"' : ""}>Delete</button>
              </div>
            </div>
          `;
        }).join("") || '<p class="empty">No media assets registered yet.</p>'}
      </div>
    `;

    document.getElementById("cancelMediaPickBtn")?.addEventListener("click", () => {
      state.mediaPickerTarget = null;
      state.subTab = "pages";
      render();
    });

    document.getElementById("cmsMediaUploadForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const file = document.getElementById("cmsMediaFile").files?.[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) return setStatus("Image must be 5 MB or smaller.", true);
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${(document.getElementById("cmsMediaFolder").value || "general").replace(/[^a-z0-9_-]/gi, "")}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      try {
        const dims = await new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
          img.onerror = () => resolve({ w: null, h: null });
          img.src = URL.createObjectURL(file);
        });
        const { error: upErr } = await state.client.storage.from("cms-media").upload(path, file, { contentType: file.type, upsert: false });
        if (upErr) throw upErr;
        const { data: pub } = state.client.storage.from("cms-media").getPublicUrl(path);
        const { error: insErr } = await state.client.from("cms_media").insert({
          storage_path: path,
          public_url: pub.publicUrl,
          file_name: file.name,
          mime_type: file.type,
          file_size: file.size,
          width: dims.w,
          height: dims.h,
          folder: document.getElementById("cmsMediaFolder").value.trim() || "general",
          alt_text: { en: document.getElementById("cmsMediaAlt").value.trim() || file.name },
          uploaded_by: state.session.user.id,
        });
        if (insErr) throw insErr;
        await loadAllCmsData();
        setStatus(`Uploaded '${file.name}' to Media Library.`);
        render();
      } catch (err) { setStatus(err.message, true); }
    });

    el.querySelectorAll("[data-pick-url]").forEach((b) => b.addEventListener("click", () => {
      const fn = state.mediaPickerTarget;
      state.mediaPickerTarget = null;
      if (fn) fn(b.dataset.pickUrl);
    }));
    el.querySelectorAll("[data-copy-url]").forEach((b) => b.addEventListener("click", () => {
      navigator.clipboard?.writeText(b.dataset.copyUrl).then(() => setStatus("Image URL copied to clipboard.")).catch(() => {});
    }));
    el.querySelectorAll("[data-del-media]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Delete this media file permanently?")) return;
      try {
        await callCmsFn({ action: "delete_media", media_id: b.dataset.delMedia });
        await loadAllCmsData();
        setStatus("Media file deleted.");
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
  }

  function renderDesignStudio(el) {
    const dt = { ...DEFAULT_DESIGN_TOKENS, ...(state.settings.design_tokens || {}) };
    el.innerHTML = `
      <div class="panel">
        <div class="orders-heading">
          <div><h3>Design Studio &amp; Brand Tokens</h3><p>Adjust public brand colours, typography, and spacing tokens with instant rollback safety.</p></div>
          <button type="button" class="btn secondary small" id="cmsResetDesignBtn" ${canFull() ? "" : "disabled"}>Reset Navy &amp; Gold Defaults</button>
        </div>
        <form id="cmsDesignForm" class="grid-2">
          <div>
            <label>Primary Brand Navy</label><input type="color" id="dtNavy" value="${safe(dt.navy)}">
            <label>Accent Gold</label><input type="color" id="dtGold" value="${safe(dt.gold)}">
            <label>Secondary Blue</label><input type="color" id="dtBlue" value="${safe(dt.blue)}">
            <label>Light Background</label><input type="color" id="dtBgLight" value="${safe(dt.bg_light)}">
          </div>
          <div>
            <label>Heading Font</label>
            <select id="dtFontHead"><option value="Manrope" ${dt.font_heading === "Manrope" ? "selected" : ""}>Manrope (Default)</option><option value="DM Sans" ${dt.font_heading === "DM Sans" ? "selected" : ""}>DM Sans</option></select>
            <label>Body Font</label>
            <select id="dtFontBody"><option value="DM Sans" ${dt.font_body === "DM Sans" ? "selected" : ""}>DM Sans (Default)</option><option value="Manrope" ${dt.font_body === "Manrope" ? "selected" : ""}>Manrope</option></select>
            <label>Spacing Preset</label>
            <select id="dtSpacing"><option value="compact" ${dt.spacing_preset === "compact" ? "selected" : ""}>Compact</option><option value="balanced" ${dt.spacing_preset === "balanced" ? "selected" : ""}>Balanced (Default)</option><option value="spacious" ${dt.spacing_preset === "spacious" ? "selected" : ""}>Spacious</option></select>
            <label>Button Corner Radius</label>
            <select id="dtRadius"><option value="8px" ${dt.button_radius === "8px" ? "selected" : ""}>Crisp (8px)</option><option value="11px" ${dt.button_radius === "11px" ? "selected" : ""}>Standard (11px)</option><option value="999px" ${dt.button_radius === "999px" ? "selected" : ""}>Pill (999px)</option></select>
          </div>
          <div style="grid-column:1/-1;margin-top:8px">
            <button type="submit" class="btn small" ${canFull() ? "" : "disabled"}>Publish Design Tokens</button>
          </div>
        </form>
      </div>
    `;

    document.getElementById("cmsDesignForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        ...dt,
        navy: document.getElementById("dtNavy").value,
        gold: document.getElementById("dtGold").value,
        blue: document.getElementById("dtBlue").value,
        bg_light: document.getElementById("dtBgLight").value,
        font_heading: document.getElementById("dtFontHead").value,
        font_body: document.getElementById("dtFontBody").value,
        spacing_preset: document.getElementById("dtSpacing").value,
        button_radius: document.getElementById("dtRadius").value,
      };
      try {
        await callCmsFn({ action: "publish_setting", setting_key: "design_tokens", payload, summary: "Updated design tokens" });
        await loadAllCmsData();
        setStatus("Design tokens published live.");
        render();
      } catch (err) { setStatus(err.message, true); }
    });
    document.getElementById("cmsResetDesignBtn")?.addEventListener("click", async () => {
      if (!confirm("Reset public website theme back to Navy & Gold defaults?")) return;
      try {
        await callCmsFn({ action: "publish_setting", setting_key: "design_tokens", payload: DEFAULT_DESIGN_TOKENS, summary: "Reset design tokens to Navy & Gold defaults" });
        await loadAllCmsData();
        setStatus("Design tokens restored to default Navy & Gold.");
        render();
      } catch (err) { setStatus(err.message, true); }
    });
  }

  function renderBusinessAndPolicies(el) {
    const biz = clone(state.settings.business_info || {});
    const faqs = clone(state.settings.faqs || { items: [] });
    const pol = clone(state.settings.policies || {});

    el.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <h3>Business Information &amp; Hours</h3>
          <p class="muted">Changing verified shop phone numbers triggers an explicit confirmation check.</p>
          <form id="cmsBizForm">
            <label>Tagline (EN)</label><input id="bizTagEn" type="text" value="${safe(biz.tagline?.en || "Every Service. One Place.")}">
            <label>Opening Hours (EN)</label><input id="bizHoursEn" type="text" value="${safe(biz.hours?.en || "Mon–Sat: 9:00 AM – 8:30 PM")}">
            <label>Opening Hours (मराठी)</label><input id="bizHoursMr" type="text" value="${safe(biz.hours?.mr || "")}">
            <label>Address (EN)</label><textarea id="bizAddrEn" rows="2">${safe(biz.address_full?.en || "")}</textarea>
            <div class="grid-2">
              <div><label>Display Phone</label><input id="bizPhoneDisp" type="text" value="${safe(biz.phone_display || "+91 77450 62299")}"></div>
              <div><label>Call / WhatsApp Number</label><input id="bizPhoneTel" type="text" value="${safe(biz.phone_tel || "+919890715138")}"></div>
            </div>
            <label>Shop Email</label><input id="bizEmail" type="email" value="${safe(biz.email || "narayan.katore9@gmail.com")}">
            <button type="submit" class="btn small" style="margin-top:14px" ${canFull() ? "" : "disabled"}>Publish Business Info</button>
          </form>
        </div>

        <div class="panel">
          <h3>FAQs &amp; Legal Policies</h3>
          <p class="muted">Displayed on <a href="policies.html" target="_blank" style="color:var(--gold2)">policies.html</a>. Policy changes require confirmation.</p>
          <form id="cmsPoliciesForm">
            <label>Privacy Policy (EN)</label><textarea id="polPrivacyEn" rows="2">${safe(pol.privacy?.body?.en || "")}</textarea>
            <label>Terms of Service (EN)</label><textarea id="polTermsEn" rows="2">${safe(pol.terms?.body?.en || "")}</textarea>
            <label>Cancellation &amp; Refund Policy (EN)</label><textarea id="polCancelEn" rows="2">${safe(pol.cancellation?.body?.en || "")}</textarea>
            <label>Document Retention Policy (EN)</label><textarea id="polRetentionEn" rows="2">${safe(pol.document_handling?.body?.en || "")}</textarea>
            <button type="submit" class="btn small" style="margin-top:12px" ${canFull() ? "" : "disabled"}>Publish Policies</button>
          </form>
          <div style="margin-top:18px;border-top:1px solid #2b3f5b;padding-top:14px">
            <strong>FAQs (${(faqs.items || []).length})</strong>
            <button type="button" class="btn secondary small" id="cmsAddFaqBtn" style="margin-left:8px" ${canFull() ? "" : "disabled"}>+ Add FAQ</button>
            <div id="cmsFaqItemsList" style="margin-top:10px">
              ${(faqs.items || []).map((f, i) => `
                <div class="order" style="padding:10px;margin-top:8px">
                  <div class="order-top">
                    <div><strong>${safe(f.question?.en || "")}</strong><div class="muted">${safe(f.answer?.en || "")}</div></div>
                    <button type="button" class="btn danger small" data-del-faq="${i}">✕</button>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("cmsBizForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!confirm("Confirm publishing updated business contact details / hours to the live public website?")) return;
      biz.tagline = { ...(biz.tagline || {}), en: document.getElementById("bizTagEn").value.trim() };
      biz.hours = { ...(biz.hours || {}), en: document.getElementById("bizHoursEn").value.trim(), mr: document.getElementById("bizHoursMr").value.trim() };
      biz.address_full = { ...(biz.address_full || {}), en: document.getElementById("bizAddrEn").value.trim() };
      biz.phone_display = document.getElementById("bizPhoneDisp").value.trim();
      biz.phone_tel = document.getElementById("bizPhoneTel").value.trim();
      biz.email = document.getElementById("bizEmail").value.trim();
      try {
        await callCmsFn({ action: "publish_setting", setting_key: "business_info", payload: biz, confirm_critical: true, summary: "Updated business contact details & hours" });
        await loadAllCmsData();
        setStatus("Business information published live.");
        render();
      } catch (err) { setStatus(err.message, true); }
    });

    document.getElementById("cmsPoliciesForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!confirm("Publishing legal policies updates customer terms on policies.html. Confirm publication?")) return;
      pol.privacy = pol.privacy || { title: { en: "Privacy Policy" }, body: {} };
      pol.terms = pol.terms || { title: { en: "Terms of Service" }, body: {} };
      pol.cancellation = pol.cancellation || { title: { en: "Cancellation & Refund Policy" }, body: {} };
      pol.document_handling = pol.document_handling || { title: { en: "Document Handling & 7-Day Retention Policy" }, body: {} };
      pol.privacy.body.en = document.getElementById("polPrivacyEn").value.trim();
      pol.terms.body.en = document.getElementById("polTermsEn").value.trim();
      pol.cancellation.body.en = document.getElementById("polCancelEn").value.trim();
      pol.document_handling.body.en = document.getElementById("polRetentionEn").value.trim();
      try {
        await callCmsFn({ action: "publish_setting", setting_key: "policies", payload: pol, confirm_critical: true, summary: "Updated customer policies" });
        await loadAllCmsData();
        setStatus("Customer policies published live.");
        render();
      } catch (err) { setStatus(err.message, true); }
    });

    document.getElementById("cmsAddFaqBtn")?.addEventListener("click", async () => {
      const q = prompt("FAQ Question (English):")?.trim();
      const a = prompt("FAQ Answer (English):")?.trim();
      if (!q || !a) return;
      faqs.items = faqs.items || [];
      faqs.items.push({ id: `faq-${Date.now().toString(36)}`, question: { en: q }, answer: { en: a } });
      try {
        await callCmsFn({ action: "publish_setting", setting_key: "faqs", payload: faqs, summary: "Added FAQ item" });
        await loadAllCmsData();
        setStatus("FAQ added live.");
        render();
      } catch (err) { setStatus(err.message, true); }
    });

    el.querySelectorAll("[data-del-faq]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Delete this FAQ item?")) return;
      faqs.items.splice(Number(b.dataset.delFaq), 1);
      try {
        await callCmsFn({ action: "publish_setting", setting_key: "faqs", payload: faqs, summary: "Removed FAQ item" });
        await loadAllCmsData();
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
  }

  function renderSeoManager(el) {
    const page = state.pages.find((p) => p.slug === state.selectedSlug) || state.pages[0];
    const seo = clone(page?.content?.seo || {});
    el.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <h3>Per-Page SEO &amp; Open Graph</h3>
          <form id="cmsSeoForm">
            <label>Target Page</label>
            <select id="seoPageSelect">${state.pages.map((p) => `<option value="${safe(p.slug)}" ${p.slug === page?.slug ? "selected" : ""}>${safe(p.slug)} (${safe(pageSlugToHtml(p.slug))})</option>`).join("")}</select>
            <label>Meta Title (EN)</label><input id="seoTitleEn" type="text" maxlength="80" value="${safe(seo.title?.en || "")}">
            <label>Meta Description (EN)</label><textarea id="seoDescEn" rows="3" maxlength="180">${safe(seo.description?.en || "")}</textarea>
            <label>Open Graph Image URL</label><input id="seoOgImg" type="text" value="${safe(seo.og_image || "assets/shop-gallery/shop-01.jpg")}">
            <button type="submit" class="btn small" style="margin-top:14px" ${canDraft() ? "" : "disabled"}>Publish SEO Metadata</button>
          </form>
        </div>
        <div class="panel">
          <h3>Google Search Preview</h3>
          <div class="cms-seo-preview">
            <div style="color:#8ab4f8;font-size:18px;font-weight:600" id="seoPrevTitle">${safe(seo.title?.en || "Gurukrupa Xerox")}</div>
            <div style="color:#81c995;font-size:12px;margin:2px 0 6px">https://sohamtechrobotics.github.io/gurukrupa-xerox-website/${safe(pageSlugToHtml(page?.slug || "home"))}</div>
            <div style="color:#bdc1c6;font-size:13px" id="seoPrevDesc">${safe(seo.description?.en || "")}</div>
          </div>
        </div>
      </div>
    `;
    document.getElementById("seoPageSelect")?.addEventListener("change", (e) => {
      state.selectedSlug = e.target.value;
      render();
    });
    document.getElementById("seoTitleEn")?.addEventListener("input", (e) => { document.getElementById("seoPrevTitle").textContent = e.target.value; });
    document.getElementById("seoDescEn")?.addEventListener("input", (e) => { document.getElementById("seoPrevDesc").textContent = e.target.value; });
    document.getElementById("cmsSeoForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!page) return;
      const content = clone(page.content || { sections: [] });
      content.seo = {
        ...seo,
        title: { ...(seo.title || {}), en: document.getElementById("seoTitleEn").value.trim() },
        description: { ...(seo.description || {}), en: document.getElementById("seoDescEn").value.trim() },
        og_image: document.getElementById("seoOgImg").value.trim(),
      };
      try {
        await callCmsFn({ action: "publish_page", slug: page.slug, title: page.title, content, summary: `Updated SEO metadata for ${page.slug}` });
        await loadAllCmsData();
        setStatus(`SEO metadata published for ${page.slug}.`);
        render();
      } catch (err) { setStatus(err.message, true); }
    });
  }

  function renderVersionHistory(el) {
    el.innerHTML = `
      <div class="panel">
        <div class="orders-heading"><div><h3>Version History &amp; Rollback</h3><p>Every published page or setting creates an immutable snapshot. Restoring never erases audit history.</p></div></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Entity</th><th>Version</th><th>Summary</th><th>Published</th><th>Actions</th></tr></thead>
            <tbody>
              ${state.revisions.map((r) => `
                <tr>
                  <td><strong>${safe(r.entity_type)}:${safe(r.entity_slug)}</strong></td>
                  <td>v${r.version_number}</td>
                  <td>${safe(r.change_summary || "—")}</td>
                  <td>${new Date(r.created_at).toLocaleString("en-IN")}</td>
                  <td>
                    <button type="button" class="btn secondary small" data-rev-draft="${safe(r.id)}" ${canFull() ? "" : "disabled"}>Load to Draft</button>
                    <button type="button" class="btn small" data-rev-pub="${safe(r.id)}" ${canFull() ? "" : "disabled"}>Restore Live</button>
                  </td>
                </tr>
              `).join("") || '<tr><td colspan="5" class="empty">No revisions recorded yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    el.querySelectorAll("[data-rev-draft]").forEach((b) => b.addEventListener("click", async () => {
      try {
        const res = await callCmsFn({ action: "restore_version", revision_id: b.dataset.revDraft, mode: "draft" });
        await loadAllCmsData();
        setStatus(`Loaded revision v${res.restored_from_version} into private draft.`);
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
    el.querySelectorAll("[data-rev-pub]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Restore this historical version directly to the live public website?")) return;
      try {
        const res = await callCmsFn({ action: "restore_version", revision_id: b.dataset.revPub, mode: "publish" });
        await loadAllCmsData();
        setStatus(`Restored live site from v${res.restored_from_version} as new version v${res.version}.`);
        render();
      } catch (err) { setStatus(err.message, true); }
    }));
  }

  function renderStaffRoles(el) {
    el.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <h3>Assign Staff Role (Owner Only)</h3>
          <p class="muted">Staff must already have a registered auth account. Owner cannot deactivate their own OWNER access.</p>
          <form id="cmsStaffForm">
            <label>Staff Email *</label><input id="staffEmail" type="email" required placeholder="staff@example.com">
            <label>Display Name</label><input id="staffName" type="text" placeholder="Staff Member">
            <label>Role</label>
            <select id="staffRole">${STAFF_ROLES_LIST.map((r) => `<option value="${r}">${r}</option>`).join("")}</select>
            <label style="display:flex;align-items:center;gap:8px;margin-top:12px"><input id="staffActive" type="checkbox" checked style="width:auto"> Active Access</label>
            <button type="submit" class="btn small" style="margin-top:12px">Save Role Assignment</button>
          </form>
        </div>
        <div class="panel">
          <h3>Authorised Staff Accounts (${state.staff.length})</h3>
          <div class="orders" style="margin-top:12px">
            ${state.staff.map((st) => `
              <div class="order">
                <div class="order-top">
                  <div><strong>${safe(st.display_name || "Admin")}</strong><div class="muted">${safe(st.role)} · ${st.is_active ? "Active" : "Disabled"}</div></div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
    document.getElementById("cmsStaffForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await callCmsFn({
          action: "manage_admin_role",
          email: document.getElementById("staffEmail").value.trim(),
          display_name: document.getElementById("staffName").value.trim() || "Staff Member",
          role: document.getElementById("staffRole").value,
          is_active: document.getElementById("staffActive").checked,
        });
        await loadAllCmsData();
        setStatus("Staff permissions updated.");
        render();
      } catch (err) { setStatus(err.message, true); }
    });
  }

  window.GKXCmsAdmin = {
    async init({ client, session, profile, onAuditChange }) {
      state.client = client;
      state.session = session;
      state.profile = profile;
      state.onAuditChange = onAuditChange;
      await loadAllCmsData();
      render();
    },
    async refresh() {
      if (!state.client) return;
      await loadAllCmsData();
      render();
    },
  };
})();
