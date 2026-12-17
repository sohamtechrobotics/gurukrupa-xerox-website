/* Gurukrupa Website 6.0 — Owner Control Centre Core State, RBAC Matrix, Charts & Safe API Helpers */
(() => {
  const cfg = window.GURUKRUPA_CONFIG || {};
  const SUPABASE_URL = cfg.supabaseUrl || "https://fnsueklwnlndbismlwda.supabase.co";
  const SUPABASE_KEY = cfg.supabasePublishableKey || "sb_publishable_YeQac-5UJ8yjNb1xzyU7BA_luVBWfZ7";

  const STATUS_LABELS = {
    UPLOAD_PENDING: "Upload pending",
    ORDER_RECEIVED: "Order received",
    PROCESSING: "Processing",
    PRINTING: "Printing",
    FINISHING: "Finishing & binding",
    READY_FOR_COLLECTION: "Ready for collection",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
  };

  const ALLOWED_ADMIN_ROLES = [
    "OWNER",
    "SUPER_ADMIN",
    "ADMINISTRATOR",
    "MANAGER",
    "EMPLOYEE",
    "ORDER_MANAGER",
    "CONTENT_EDITOR",
    "MEDIA_MANAGER",
    "SERVICE_MANAGER",
    "SUPPORT_ADMIN",
    "READ_ONLY_ADMIN",
    "STAFF",
  ];

  const ALL_18_MODULES = [
    { id: "overview", group: "Operations", icon: "◈", label: "Overview", sub: "Verified KPIs, alerts & priorities" },
    { id: "orders", group: "Operations", icon: "▤", label: "Orders", sub: "Print queue, details, notes & payments" },
    { id: "enquiries", group: "Operations", icon: "✉", label: "Enquiries", sub: "Customer enquiries & follow-up notes" },
    { id: "customers", group: "Operations", icon: "☺", label: "Customers", sub: "CRM directory, history & reminders" },
    { id: "finance", group: "Finance & Stock", icon: "₹", label: "Finance", sub: "Verified collections, reconciliation & P&L" },
    { id: "expenses", group: "Finance & Stock", icon: "🧾", label: "Expenses", sub: "Operational expenses & void trail" },
    { id: "inventory", group: "Finance & Stock", icon: "📦", label: "Inventory", sub: "Paper, toner, stock adjustments & rules" },
    { id: "suppliers", group: "Finance & Stock", icon: "🏭", label: "Suppliers", sub: "Vendors, contacts & purchases" },
    { id: "employees", group: "Team", icon: "👥", label: "Employees", sub: "Staff roster & role permissions" },
    { id: "tasks", group: "Team", icon: "☑", label: "Tasks", sub: "Assigned tasks, due dates & comments" },
    { id: "analytics", group: "Insights", icon: "📊", label: "Analytics", sub: "Revenue, order & service performance" },
    { id: "reports", group: "Insights", icon: "📄", label: "Reports", sub: "Date-filtered P&L & CSV exports" },
    { id: "ai", group: "Intelligence", icon: "✦", label: "AI Assistant", sub: "Gurukrupa AI Business Manager" },
    { id: "automations", group: "Intelligence", icon: "⚡", label: "Automations", sub: "Rules, conditions & dry-run previews" },
    { id: "notifications", group: "Platform", icon: "🔔", label: "Notifications", sub: "Delivery logs & provider readiness" },
    { id: "cms", group: "Platform", icon: "🎨", label: "Website CMS", sub: "Visual editor, services, gallery & SEO" },
    { id: "security", group: "Platform", icon: "🛡", label: "Security & Audit", sub: "Audit trail, RBAC & security events" },
    { id: "settings", group: "Platform", icon: "⚙", label: "Settings", sub: "Branches, retention & integrations" },
  ];

  const TAB_ACCESS_BY_ROLE = {
    overview: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN", "READ_ONLY_ADMIN", "EMPLOYEE", "STAFF"],
    orders: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN", "READ_ONLY_ADMIN", "EMPLOYEE", "STAFF"],
    enquiries: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN", "READ_ONLY_ADMIN"],
    customers: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN", "READ_ONLY_ADMIN"],
    finance: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "READ_ONLY_ADMIN"],
    expenses: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "READ_ONLY_ADMIN"],
    inventory: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "READ_ONLY_ADMIN", "EMPLOYEE", "STAFF"],
    suppliers: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "READ_ONLY_ADMIN"],
    employees: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "READ_ONLY_ADMIN"],
    tasks: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "READ_ONLY_ADMIN", "EMPLOYEE", "STAFF"],
    analytics: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "READ_ONLY_ADMIN"],
    reports: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "READ_ONLY_ADMIN"],
    ai: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "CONTENT_EDITOR", "MEDIA_MANAGER", "SERVICE_MANAGER", "SUPPORT_ADMIN", "READ_ONLY_ADMIN"],
    automations: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN", "READ_ONLY_ADMIN"],
    notifications: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN", "READ_ONLY_ADMIN"],
    cms: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "CONTENT_EDITOR", "MEDIA_MANAGER", "SERVICE_MANAGER", "READ_ONLY_ADMIN"],
    security: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "READ_ONLY_ADMIN"],
    settings: ["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "READ_ONLY_ADMIN"],
  };

  const store = {
    client: null,
    session: null,
    profile: null,
    activeTab: "overview",
    orders: [],
    paymentRequests: [],
    customers: [],
    enquiries: [],
    enquiryNotes: [],
    employees: [],
    tasks: [],
    taskComments: [],
    followups: [],
    auditLogs: [],
    retentionLogs: [],
    notificationLogs: [],
    securityEvents: [],
    branches: [],
    finance: null,
    inventory: null,
    automations: { rules: [], runs: [] },
    reportFilter: { from: "", to: "" },
    loaded: {},
    realtimeChannel: null,
    knownOrderIds: new Set(),
  };

  const $ = (id) => document.getElementById(id);
  const safe = (v) => (window.GKXUtils ? window.GKXUtils.escapeHtml(v) : String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const safeUrl = (u, fb = "index.html") => (window.GKXUtils ? window.GKXUtils.safeUrl(u, fb) : String(u || fb));
  const money = (v) => "₹" + Number(v || 0).toLocaleString("en-IN");
  const dateText = (v) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "—");
  const istDay = (iso) => {
    const d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) return "";
    return new Date(d.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  };

  function role() {
    return String(store.profile?.role || "").toUpperCase();
  }
  function isReadOnly() {
    return role() === "READ_ONLY_ADMIN";
  }
  function canAccessTab(tabId) {
    const allowed = TAB_ACCESS_BY_ROLE[tabId] || [];
    return allowed.includes(role());
  }
  function hasAnyRole(list) {
    return list.includes(role());
  }

  function csvCell(v) {
    const s = String(v ?? "").replace(/"/g, '""');
    return /^[=+\-@\t\r]/.test(s) ? `"'${s}"` : `"${s}"`;
  }

  function downloadCsv(filename, csvText) {
    const text = csvText.startsWith("\uFEFF") ? csvText : "\uFEFF" + csvText;
    const blob = new Blob([text], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename || "gurukrupa-export.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function notify(message, isError = false) {
    let stack = document.getElementById("adminToastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "adminToastStack";
      stack.className = "admin-toast-stack";
      document.body.appendChild(stack);
    }
    const toast = document.createElement("div");
    toast.className = `admin-toast ${isError ? "is-error" : "is-ok"}`;
    toast.setAttribute("role", "status");
    toast.textContent = String(message || "");
    stack.appendChild(toast);
    setTimeout(() => toast.remove(), 4200);
  }

  async function callFn(slug, payload) {
    const { data: sData } = await store.client.auth.getSession();
    const token = sData?.session?.access_token || store.session?.access_token || "";
    const res = await fetch(`${SUPABASE_URL}/functions/v1/${slug}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload || {}),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.success) {
      throw new Error(out.error || `Request failed (HTTP ${res.status}).`);
    }
    return out;
  }

  function openModal({ title, subtitle = "", renderBody }) {
    const backdrop = $("adminModalBackdrop");
    const box = $("adminModalContent");
    if (!backdrop || !box) return;
    $("adminModalTitle").textContent = title || "Details";
    $("adminModalSubtitle").textContent = subtitle || "";
    box.replaceChildren();
    if (typeof renderBody === "function") renderBody(box);
    backdrop.classList.remove("hidden");
    $("adminModalClose")?.focus();
  }

  function closeModal() {
    $("adminModalBackdrop")?.classList.add("hidden");
  }

  function openPrintableDocument(title, subtitle, sectionsHtml) {
    const win = window.open("", "_blank", "width=820,height=740");
    if (!win) {
      window.print();
      return;
    }
    const doc = win.document;
    doc.open();
    doc.write("<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>");
    doc.close();
    doc.title = title;
    const style = doc.createElement("style");
    style.textContent = `
      body{font-family:Inter,system-ui,sans-serif;padding:28px;color:#0f172a;line-height:1.5}
      h1{margin:0 0 4px;font-size:20px;color:#071a33}
      .sub{color:#475569;font-size:13px;margin:0 0 18px;padding-bottom:12px;border-bottom:2px solid #071a33}
      .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0 20px}
      .kpi{border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc}
      .kpi span{display:block;font-size:11px;color:#64748b;text-transform:uppercase}
      .kpi strong{font-size:17px;color:#071a33}
      table{width:100%;border-collapse:collapse;margin-top:12px;font-size:12px}
      th,td{border:1px solid #cbd5e1;padding:7px 9px;text-align:left}
      th{background:#f1f5f9}
      .note{margin-top:14px;padding:10px;background:#fef3c7;border:1px solid #d97706;border-radius:6px;font-size:12px}
    `;
    doc.head.appendChild(style);
    const h1 = doc.createElement("h1");
    h1.textContent = "Gurukrupa Xerox & Soham Multiservices";
    const sub = doc.createElement("p");
    sub.className = "sub";
    sub.textContent = `${title} · ${subtitle} · Generated ${dateText(new Date().toISOString())} (IST)`;
    const wrap = doc.createElement("div");
    wrap.innerHTML = sectionsHtml;
    doc.body.append(h1, sub, wrap);
    win.focus();
    setTimeout(() => win.print(), 180);
  }

  function renderBarChart(containerId, items) {
    const el = $(containerId);
    if (!el) return;
    if (!items.length) {
      el.innerHTML = '<p class="empty" style="width:100%">No verified records in selected window.</p>';
      return;
    }
    const maxVal = Math.max(...items.map((x) => Number(x.value || 0)), 1);
    el.innerHTML = items
      .map((x) => {
        const pct = Math.max(4, Math.round((Number(x.value || 0) / maxVal) * 100));
        return `<div class="chart-col" title="${safe(x.tooltip || `${x.label}: ${x.display || x.value}`)}">
          <div class="bar-value">${safe(x.display ?? x.value)}</div>
          <div class="bar-wrap"><div class="bar" style="height:${pct}%"></div></div>
          <div class="bar-label">${safe(x.label)}</div>
        </div>`;
      })
      .join("");
  }

  function renderProgressList(containerId, rows, formatter = (v) => String(v)) {
    const el = $(containerId);
    if (!el) return;
    if (!rows.length) {
      el.innerHTML = '<p class="empty">No data recorded yet.</p>';
      return;
    }
    const max = Math.max(...rows.map((r) => Number(r.value || 0)), 1);
    el.innerHTML = rows
      .map((r) => {
        const pct = Math.max(2, Math.round((Number(r.value || 0) / max) * 100));
        return `<div class="prog-row">
          <div class="prog-head"><span>${safe(r.label)}</span><strong>${safe(formatter(r.value))}</strong></div>
          <div class="prog-track"><div class="prog-fill" style="width:${pct}%"></div></div>
        </div>`;
      })
      .join("");
  }

  function formatStatusBadge(status) {
    const s = String(status || "").toUpperCase();
    let cls = "tag";
    if (["COMPLETED", "PAID", "APPROVED", "DONE", "RESOLVED", "ACTIVE", "SENT"].includes(s)) cls += " tag-ok";
    else if (["READY_FOR_COLLECTION", "VERIFIED", "IN_PROGRESS", "PRINTING", "FINISHING"].includes(s)) cls += " tag-info";
    else if (["PENDING_VERIFICATION", "PENDING", "TODO", "NEW", "WAIT", "WARNING"].includes(s)) cls += " tag-warn";
    else if (["CANCELLED", "REJECTED", "FAILED", "SUSPENDED", "BLOCKED", "VOIDED"].includes(s)) cls += " tag-danger";
    return `<span class="${cls}">${safe(STATUS_LABELS[s] || s)}</span>`;
  }

  function staffNameById(userId) {
    if (!userId) return "Unassigned";
    const found = store.employees.find((e) => e.user_id === userId);
    return found ? `${found.display_name} (${found.role})` : String(userId).slice(0, 8);
  }

  window.GKXAdminCore = {
    SUPABASE_URL,
    SUPABASE_KEY,
    STATUS_LABELS,
    ALLOWED_ADMIN_ROLES,
    ALL_18_MODULES,
    TAB_ACCESS_BY_ROLE,
    store,
    $,
    safe,
    safeUrl,
    money,
    dateText,
    istDay,
    role,
    isReadOnly,
    canAccessTab,
    hasAnyRole,
    csvCell,
    downloadCsv,
    notify,
    callFn,
    openModal,
    closeModal,
    openPrintableDocument,
    renderBarChart,
    renderProgressList,
    formatStatusBadge,
    staffNameById,
  };
})();
