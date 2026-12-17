/* Gurukrupa Website 6.0 — Control Centre Operations: Overview, Orders, Enquiries, Customers CRM, Employees & Tasks */
(() => {
  const C = () => window.GKXAdminCore;

  function renderOverview() {
    const core = C();
    const el = core.$("view-overview");
    if (!el) return;

    const orders = core.store.orders.filter((o) => !o.archived_at);
    const nonCancelled = orders.filter((o) => o.status !== "CANCELLED");
    const todayIso = core.istDay();
    const monthPrefix = todayIso.slice(0, 7);
    const weekAgoIso = core.istDay(new Date(Date.now() - 6 * 86400000).toISOString());

    const isPaid = (o) => o.payment_status === "PAID";
    const paidAmt = (o) => Number(o.amount_paid ?? o.estimated_total ?? 0);

    const todayRev = nonCancelled.filter((o) => core.istDay(o.created_at) === todayIso && isPaid(o)).reduce((s, o) => s + paidAmt(o), 0);
    const weekRev = nonCancelled.filter((o) => core.istDay(o.created_at) >= weekAgoIso && isPaid(o)).reduce((s, o) => s + paidAmt(o), 0);
    const monthRev = nonCancelled.filter((o) => core.istDay(o.created_at).startsWith(monthPrefix) && isPaid(o)).reduce((s, o) => s + paidAmt(o), 0);

    const activeOrders = nonCancelled.filter((o) => !["COMPLETED"].includes(o.status));
    const completedOrders = nonCancelled.filter((o) => o.status === "COMPLETED");
    const nowMs = Date.now();
    const delayedOrders = nonCancelled.filter((o) =>
      !["COMPLETED", "READY_FOR_COLLECTION"].includes(o.status) &&
      ((o.due_at && Date.parse(o.due_at) < nowMs) || (nowMs - Date.parse(o.created_at) > 24 * 3600000))
    );
    const pendingReqs = core.store.paymentRequests.filter((r) => String(r.request_status || "").toUpperCase() === "PENDING_VERIFICATION");
    const pendingReqAmt = pendingReqs.reduce((s, r) => s + Number(r.estimated_total || 0), 0);
    const outstandingOrders = nonCancelled.filter((o) => o.payment_status !== "PAID");
    const outstandingAmt = outstandingOrders.reduce((s, o) => s + Math.max(0, Number(o.estimated_total || 0) - Number(o.amount_paid || 0)), 0);

    const newEnquiries = core.store.enquiries.filter((e) => ["New", "Pending"].includes(e.status));
    const customersMonth = core.store.customers.filter((c) => core.istDay(c.created_at).startsWith(monthPrefix)).length;

    const finSummary = core.store.finance?.summary;
    const invSummary = core.store.inventory?.summary;
    const lowStockList = core.store.inventory?.low_stock || [];
    const openTasks = core.store.tasks.filter((t) => ["TODO", "IN_PROGRESS", "BLOCKED"].includes(t.status));
    const overdueTasks = openTasks.filter((t) => t.due_at && Date.parse(t.due_at) < nowMs);
    const overduePickups = nonCancelled.filter((o) => o.status === "READY_FOR_COLLECTION" && (nowMs - Date.parse(o.created_at) > 48 * 3600000));

    const canSeeFinance = core.canAccessTab("finance");
    const expTotalText = finSummary ? core.money(finSummary.recorded_expenses_inr) : (canSeeFinance ? "Loading…" : "Restricted");
    const profitText = finSummary
      ? (finSummary.profit_available ? core.money(finSummary.net_operating_surplus_inr) : "Unavailable")
      : (canSeeFinance ? "Loading…" : "Restricted");
    const profitSub = finSummary
      ? (finSummary.profit_available ? `${finSummary.recorded_expenses_count} expense(s) deducted (see P&L caveat)` : "Record expenses to compute net P&L")
      : "Owner/Manager finance metric";

    const alerts = [];
    if (pendingReqs.length) alerts.push({ level: "warn", text: `${pendingReqs.length} UPI payment request(s) (${core.money(pendingReqAmt)}) awaiting manual PhonePe check.`, tab: "orders" });
    if (delayedOrders.length) alerts.push({ level: "danger", text: `${delayedOrders.length} active print order(s) delayed >24h or past due time.`, tab: "orders" });
    if (overduePickups.length) alerts.push({ level: "warn", text: `${overduePickups.length} order(s) ready >48h for customer collection.`, tab: "orders" });
    if (lowStockList.length) alerts.push({ level: "warn", text: `${lowStockList.length} inventory item(s) at or below reorder threshold.`, tab: "inventory" });
    if (overdueTasks.length) alerts.push({ level: "danger", text: `${overdueTasks.length} staff task(s) overdue.`, tab: "tasks" });
    if (newEnquiries.length) alerts.push({ level: "info", text: `${newEnquiries.length} unanswered customer enquir(ies) waiting.`, tab: "enquiries" });

    // 7-day trend
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const iso = core.istDay(new Date(Date.now() - i * 86400000).toISOString());
      const d = new Date(iso + "T12:00:00+05:30");
      const dayPaid = nonCancelled.filter((o) => core.istDay(o.created_at) === iso && isPaid(o));
      const amt = dayPaid.reduce((s, o) => s + paidAmt(o), 0);
      trend.push({
        label: d.toLocaleDateString("en-IN", { weekday: "short" }),
        value: amt,
        display: amt > 0 ? `₹${amt}` : "₹0",
        tooltip: `${iso}: ${dayPaid.length} paid order(s), ₹${amt}`,
      });
    }

    const statusRows = ["ORDER_RECEIVED", "PROCESSING", "PRINTING", "FINISHING", "READY_FOR_COLLECTION", "COMPLETED"]
      .map((st) => ({
        label: core.STATUS_LABELS[st] || st,
        value: nonCancelled.filter((o) => o.status === st).length,
      }))
      .filter((r) => r.value > 0);

    const bwCount = nonCancelled.filter((o) => o.print_mode === "bw").length;
    const colCount = nonCancelled.filter((o) => o.print_mode === "colour").length;

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">EXECUTIVE BUSINESS COCKPIT · IST TIMEZONE</div>
          <h2>Overview</h2>
          <p>Live verified figures from PostgreSQL. Pending verifications are kept strictly separate from collected revenue.</p>
        </div>
        <div class="toolbar-actions">
          ${core.canAccessTab("ai") ? '<button type="button" class="btn small" id="ovAiBriefBtn">✦ Generate AI Daily Summary</button>' : ""}
          <button type="button" class="btn secondary small" id="ovRefreshBtn">↻ Refresh Data</button>
        </div>
      </div>

      <div class="stats">
        <div class="stat"><div class="stat-icon">₹</div><span>Today's Verified Revenue</span><strong>${core.money(todayRev)}</strong><small>Weekly: ${core.money(weekRev)} · Month: ${core.money(monthRev)}</small></div>
        <div class="stat"><div class="stat-icon">▤</div><span>Orders (Active / Total)</span><strong>${activeOrders.length} <small style="display:inline;font-size:15px">/ ${orders.length}</small></strong><small>${completedOrders.length} completed · ${delayedOrders.length} delayed</small></div>
        <div class="stat"><div class="stat-icon">⏳</div><span>Pending Payment Review</span><strong>${pendingReqs.length} (${core.money(pendingReqAmt)})</strong><small>Unpaid accepted orders: ${core.money(outstandingAmt)}</small></div>
        <div class="stat"><div class="stat-icon">⚖</div><span>Expenses &amp; Net Surplus</span><strong>${canSeeFinance ? expTotalText : "Restricted"}</strong><small>Net Surplus: ${profitText} · ${profitSub}</small></div>
      </div>

      <div class="stats" style="margin-bottom:18px">
        <div class="stat"><div class="stat-icon">✉</div><span>New Enquiries</span><strong>${newEnquiries.length}</strong><small>${core.store.enquiries.length} total recorded</small></div>
        <div class="stat"><div class="stat-icon">☺</div><span>Customer Directory</span><strong>${core.store.customers.length}</strong><small>+${customersMonth} joined this month</small></div>
        <div class="stat"><div class="stat-icon">☑</div><span>Open Team Tasks</span><strong>${openTasks.length}</strong><small>${overdueTasks.length} overdue</small></div>
        <div class="stat"><div class="stat-icon">📦</div><span>Low Stock Alerts</span><strong>${invSummary ? invSummary.low_stock_count : "0"}</strong><small>${invSummary ? `${invSummary.total_items} active SKU(s) tracked` : "Inventory ready"}</small></div>
      </div>

      <div class="overview-grid">
        <div class="overview-card">
          <div class="section-heading">
            <div><h3>7-Day Verified Revenue Trend (IST)</h3><p>Only confirmed PAID accepted print orders</p></div>
            <span class="tag">${core.money(weekRev)} (7d)</span>
          </div>
          <div class="chart" id="ovRevenueChart"></div>
        </div>
        <div class="overview-card">
          <div class="section-heading">
            <div><h3>Critical Alerts &amp; Today's Priorities</h3><p>Live operational items requiring action</p></div>
          </div>
          <div class="alert-stack">
            ${alerts.length ? alerts.map((a) => `
              <button type="button" class="alert-row alert-${core.safe(a.level)}" data-jump-tab="${core.safe(a.tab)}">
                <span>${core.safe(a.text)}</span>
                <strong>Open →</strong>
              </button>
            `).join("") : '<div class="quick-note">No urgent operational bottlenecks right now.</div>'}
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="overview-card">
          <div class="section-heading"><div><h3>Order Status Distribution</h3><p>Active non-cancelled workflow stages</p></div></div>
          <div id="ovStatusDist"></div>
        </div>
        <div class="overview-card">
          <div class="section-heading"><div><h3>Print Service Split</h3><p>Black &amp; White vs Colour print orders</p></div></div>
          <div id="ovServiceSplit"></div>
          <div class="quick-note">Recent activity: ${orders[0] ? `Latest order ${orders[0].order_number} (${core.STATUS_LABELS[orders[0].status] || orders[0].status})` : "No print orders yet."}</div>
        </div>
      </div>
    `;

    core.renderBarChart("ovRevenueChart", trend);
    core.renderProgressList("ovStatusDist", statusRows, (v) => `${v} orders`);
    core.renderProgressList("ovServiceSplit", [
      { label: "Black & White Print Orders", value: bwCount },
      { label: "Colour Print Orders", value: colCount },
    ].filter((r) => r.value > 0), (v) => `${v} orders`);

    el.querySelectorAll("[data-jump-tab]").forEach((b) => b.addEventListener("click", () => window.GKXAdminApp?.switchTab(b.dataset.jumpTab)));
    core.$("ovRefreshBtn")?.addEventListener("click", () => window.GKXAdminApp?.refreshAll(true));
    core.$("ovAiBriefBtn")?.addEventListener("click", () => {
      if (window.GKXAiAssistant?.askQuick) {
        window.GKXAiAssistant.askQuick("Summarize today's verified revenue, pending payments, delayed orders, low stock, and today's top priorities.");
      }
    });
  }

  // ---------------- ORDERS ----------------
  function renderOrders() {
    const core = C();
    const el = core.$("view-orders");
    if (!el) return;

    const searchVal = (core.$("ordSearch")?.value || "").trim().toLowerCase();
    const statusVal = core.$("ordStatusFilter")?.value || "ALL";
    const empVal = core.$("ordEmpFilter")?.value || "ALL";

    if (!el.querySelector("#ordListWrap")) {
      el.innerHTML = `
        <div class="toolbar">
          <div>
            <div class="eyebrow">PRINT OPERATIONS &amp; PAYMENT QUEUE</div>
            <h2>Order Management</h2>
            <p>Review PhonePe UTR requests, inspect specs &amp; signed documents, assign employees, and track full status history.</p>
          </div>
          <div class="toolbar-actions">
            <button type="button" class="btn secondary small" id="ordRefreshBtn">↻ Sync Orders</button>
          </div>
        </div>

        ${core.role() !== "EMPLOYEE" ? `
          <div class="overview-card" style="margin-bottom:18px">
            <div class="section-heading">
              <div><h3>Payment Verification Queue</h3><p>Confirm UPI UTR against PhonePe Business before creating an accepted print order.</p></div>
              <span class="tag" id="ordPayCountTag">0 pending</span>
            </div>
            <div id="ordPaymentQueue" class="orders"></div>
          </div>
        ` : '<div class="quick-note" style="margin-bottom:16px">Employee view: displaying print orders assigned to your account.</div>'}

        <div class="overview-card">
          <div class="section-heading">
            <div><h3>Accepted Print Orders</h3><p>Manage printing, finishing, collection readiness, employee assignment, and internal notes.</p></div>
          </div>
          <div class="filters">
            <input id="ordSearch" type="search" placeholder="Search GKX reference, customer name, mobile…">
            <select id="ordStatusFilter">
              <option value="ALL">All statuses</option>
              ${Object.entries(core.STATUS_LABELS).map(([k, v]) => `<option value="${k}">${core.safe(v)}</option>`).join("")}
            </select>
            <select id="ordEmpFilter">
              <option value="ALL">All assignees</option>
              <option value="UNASSIGNED">Unassigned only</option>
              ${core.store.employees.filter((e) => e.is_active).map((e) => `<option value="${core.safe(e.user_id)}">${core.safe(e.display_name)} (${core.safe(e.role)})</option>`).join("")}
            </select>
          </div>
          <div id="ordListWrap" class="orders"></div>
        </div>
      `;

      core.$("ordSearch")?.addEventListener("input", renderOrders);
      core.$("ordStatusFilter")?.addEventListener("change", renderOrders);
      core.$("ordEmpFilter")?.addEventListener("change", renderOrders);
      core.$("ordRefreshBtn")?.addEventListener("click", () => window.GKXAdminApp?.refreshAll(true));
    }

    // Render payment queue
    const qBox = core.$("ordPaymentQueue");
    if (qBox) {
      const pending = core.store.paymentRequests.filter((r) => String(r.request_status || "").toUpperCase() === "PENDING_VERIFICATION");
      const allReqs = core.store.paymentRequests;
      const utrCounts = {};
      allReqs.forEach((r) => { if (r.utr_reference) utrCounts[r.utr_reference] = (utrCounts[r.utr_reference] || 0) + 1; });
      if (core.$("ordPayCountTag")) core.$("ordPayCountTag").textContent = `${pending.length} pending verification`;
      const canReviewPay = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR"]);

      if (!pending.length) {
        qBox.innerHTML = '<p class="empty">No UPI payment requests waiting for verification.</p>';
      } else {
        qBox.innerHTML = pending.map((req) => {
          const isDupUtr = utrCounts[req.utr_reference] > 1;
          return `
            <div class="order">
              <div class="order-top">
                <div>
                  <div class="order-id">${core.safe(req.request_number)} ${isDupUtr ? '<span class="tag tag-danger">Duplicate UTR Warning</span>' : ""}</div>
                  <div class="muted">${core.safe(req.customer_name)} · ${core.safe(req.customer_phone)} · Submitted ${core.safe(core.dateText(req.created_at))}</div>
                </div>
                <span class="tag tag-warn">Pending PhonePe Check · ${core.money(req.estimated_total)}</span>
              </div>
              <div class="details">
                <div class="detail"><span>UTR Reference</span><strong>${core.safe(req.utr_reference)}</strong></div>
                <div class="detail"><span>Specs</span><strong>${req.print_mode === "bw" ? "B&W" : "Colour"} · ${core.safe(req.duplex_mode)} · ${req.total_sheets} sheets</strong></div>
                <div class="detail"><span>Finishing</span><strong>${core.safe(req.finishing_option || "none")}</strong></div>
                <div class="detail"><span>Files</span><strong>${Array.isArray(req.file_manifest) ? req.file_manifest.length : 0} file(s)</strong></div>
              </div>
              <div class="order-bottom">
                <input type="text" class="pay-note-inp" data-pay-note="${core.safe(req.id)}" placeholder="Verification note (required when rejecting)" style="max-width:340px">
                <div class="status-actions">
                  <button type="button" class="btn small" data-approve-pay="${core.safe(req.id)}" ${canReviewPay ? "" : "disabled title='Only Owner or Administrator can approve payments'"}>Approve &amp; Create Order</button>
                  <button type="button" class="btn danger small" data-reject-pay="${core.safe(req.id)}" ${canReviewPay ? "" : "disabled"}>Reject</button>
                </div>
              </div>
            </div>
          `;
        }).join("");

        qBox.querySelectorAll("[data-approve-pay]").forEach((b) => b.addEventListener("click", async () => {
          const reqId = b.dataset.approvePay;
          const note = qBox.querySelector(`[data-pay-note="${CSS.escape(reqId)}"]`)?.value?.trim() || "";
          b.disabled = true;
          try {
            const out = await core.callFn("review-payment-request", { request_id: reqId, action: "approve", admin_note: note });
            core.notify(`Payment approved -> created order ${out.order_number}`);
            await window.GKXAdminApp?.refreshAll(true);
          } catch (err) {
            core.notify(err.message, true);
            b.disabled = false;
          }
        }));

        qBox.querySelectorAll("[data-reject-pay]").forEach((b) => b.addEventListener("click", async () => {
          const reqId = b.dataset.rejectPay;
          const note = qBox.querySelector(`[data-pay-note="${CSS.escape(reqId)}"]`)?.value?.trim() || "";
          if (note.length < 3) return core.notify("Please enter a short reason before rejecting.", true);
          b.disabled = true;
          try {
            await core.callFn("review-payment-request", { request_id: reqId, action: "reject", admin_note: note });
            core.notify("Payment request rejected.");
            await window.GKXAdminApp?.refreshAll(true);
          } catch (err) {
            core.notify(err.message, true);
            b.disabled = false;
          }
        }));
      }
    }

    // Filter orders
    const filtered = core.store.orders.filter((o) => {
      if (o.archived_at) return false;
      if (core.role() === "EMPLOYEE" && o.assigned_to !== core.session?.user?.id) return false;
      if (statusVal !== "ALL" && o.status !== statusVal) return false;
      if (empVal === "UNASSIGNED" && o.assigned_to) return false;
      if (empVal !== "ALL" && empVal !== "UNASSIGNED" && o.assigned_to !== empVal) return false;
      if (searchVal) {
        const hay = `${o.order_number} ${o.customer_name} ${o.customer_phone} ${o.status}`.toLowerCase();
        if (!hay.includes(searchVal)) return false;
      }
      return true;
    });

    const listWrap = core.$("ordListWrap");
    if (!filtered.length) {
      listWrap.innerHTML = '<p class="empty">No matching print orders found.</p>';
      return;
    }

    const canUpdateStatus = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "EMPLOYEE"]);
    const canDeleteCancelled = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR"]);
    const nowMs = Date.now();

    listWrap.innerHTML = filtered.map((o) => {
      const isDelayed = !["COMPLETED", "CANCELLED", "READY_FOR_COLLECTION"].includes(o.status) &&
        ((o.due_at && Date.parse(o.due_at) < nowMs) || (nowMs - Date.parse(o.created_at) > 24 * 3600000));
      return `
        <div class="order">
          <div class="order-top">
            <div>
              <div class="order-id">${core.safe(o.order_number)} ${core.formatStatusBadge(o.status)} ${isDelayed ? '<span class="tag tag-danger">Delayed</span>' : ""}</div>
              <div class="muted">${core.safe(o.customer_name)} · ${core.safe(o.customer_phone)} · ${core.safe(core.dateText(o.created_at))}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              ${core.formatStatusBadge(o.payment_status)}
              <span class="tag">${core.money(o.estimated_total)}</span>
            </div>
          </div>
          <div class="details">
            <div class="detail"><span>Print Specs</span><strong>${o.print_mode === "bw" ? "B&W" : "Colour"} · ${core.safe(o.duplex_mode)} · ${o.total_sheets} sheets × ${o.copies} copies</strong></div>
            <div class="detail"><span>Finishing</span><strong>${core.safe(o.finishing_option || "none")}</strong></div>
            <div class="detail"><span>Assigned To</span><strong>${core.safe(core.staffNameById(o.assigned_to))}</strong></div>
            <div class="detail"><span>Due / Priority</span><strong>${o.due_at ? core.safe(core.dateText(o.due_at)) : "Not set"} · ${core.safe(o.priority || "NORMAL")}</strong></div>
          </div>
          <div class="order-bottom">
            <div class="status-actions">
              <select class="status" data-ord-status="${core.safe(o.id)}" ${canUpdateStatus ? "" : "disabled"}>
                ${Object.entries(core.STATUS_LABELS).map(([k, v]) => `<option value="${k}" ${o.status === k ? "selected" : ""}>${core.safe(v)}</option>`).join("")}
              </select>
              <button type="button" class="btn small" data-save-ord-status="${core.safe(o.id)}" ${canUpdateStatus ? "" : "disabled"}>Update</button>
            </div>
            <div class="status-actions">
              <button type="button" class="btn secondary small" data-inspect-ord="${core.safe(o.id)}">Manage / Details ↗</button>
              ${o.status === "CANCELLED" && canDeleteCancelled ? `<button type="button" class="btn danger small" data-del-cancelled="${core.safe(o.id)}">Delete Cancelled</button>` : ""}
            </div>
          </div>
        </div>
      `;
    }).join("");

    listWrap.querySelectorAll("[data-save-ord-status]").forEach((b) => b.addEventListener("click", async () => {
      const id = b.dataset.saveOrdStatus;
      const sel = listWrap.querySelector(`[data-ord-status="${CSS.escape(id)}"]`);
      if (!sel) return;
      b.disabled = true;
      try {
        await core.callFn("update-order-status", { order_id: id, status: sel.value });
        core.notify("Order status updated and logged.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) {
        core.notify(err.message, true);
        b.disabled = false;
      }
    }));

    listWrap.querySelectorAll("[data-inspect-ord]").forEach((b) => b.addEventListener("click", () => openOrderDetailModal(b.dataset.inspectOrd)));
    listWrap.querySelectorAll("[data-del-cancelled]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Permanently remove this cancelled order record and files?")) return;
      b.disabled = true;
      try {
        await core.callFn("delete-cancelled-order", { order_id: b.dataset.delCancelled });
        core.notify("Cancelled order deleted.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) {
        core.notify(err.message, true);
        b.disabled = false;
      }
    }));
  }

  async function openOrderDetailModal(orderId) {
    const core = C();
    core.openModal({
      title: "Loading Order Details…",
      subtitle: orderId,
      renderBody: (box) => { box.innerHTML = '<p class="empty">Loading order timeline, documents &amp; notes…</p>'; },
    });
    try {
      const [detail, docsRes] = await Promise.all([
        core.callFn("admin-ops", { action: "get_order_detail", order_id: orderId }),
        core.callFn("get-order-documents", { order_id: orderId }).catch(() => ({ documents: [] })),
      ]);
      const o = detail.order;
      const docs = docsRes.documents || [];
      const canAssign = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER"]);
      const canNote = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "EMPLOYEE"]);

      core.openModal({
        title: `${o.order_number} · ${o.customer_name}`,
        subtitle: `Created ${core.dateText(o.created_at)} · Status: ${o.status} · Payment: ${o.payment_status}`,
        renderBody: (box) => {
          box.innerHTML = `
            <div class="grid-2" style="margin-bottom:16px">
              <div class="overview-card">
                <h4 style="margin:0 0 10px">Order &amp; Print Specifications</h4>
                <div class="quick-list">
                  <div class="quick-row"><span>Customer</span><strong>${core.safe(o.customer_name)} (${core.safe(o.customer_phone)})</strong></div>
                  <div class="quick-row"><span>Mode / Sides</span><strong>${o.print_mode === "bw" ? "Black & White" : "Colour"} · ${core.safe(o.duplex_mode)}</strong></div>
                  <div class="quick-row"><span>Pages × Copies</span><strong>${o.selected_page_count || o.pages_per_copy} pages × ${o.copies} copies (${o.total_sheets} sheets)</strong></div>
                  <div class="quick-row"><span>Finishing</span><strong>${core.safe(o.finishing_option || "none")}</strong></div>
                  <div class="quick-row"><span>Pricing</span><strong>Order ${core.money(o.estimated_total)} · Paid ${core.money(o.amount_paid ?? (o.payment_status === "PAID" ? o.estimated_total : 0))}</strong></div>
                  ${detail.payment_request ? `<div class="quick-row"><span>Verified Request</span><strong>${core.safe(detail.payment_request.request_number)} (UTR ${core.safe(detail.payment_request.utr_reference)})</strong></div>` : ""}
                </div>
                <div style="margin-top:12px">
                  <strong style="font-size:12px;color:var(--muted)">Uploaded Documents (${docs.length})</strong>
                  <div class="file-list">
                    ${docs.length ? docs.map((d) => `<a class="file-link" href="${core.safe(core.safeUrl(d.signed_url, "#"))}" target="_blank" rel="noopener noreferrer">📄 ${core.safe(d.name || "Document")} ↗</a>`).join("") : `<span class="muted">${o.documents_deleted_at ? "Cleaned up after 7-day retention" : "No accessible files"}</span>`}
                  </div>
                </div>
              </div>

              <div class="overview-card">
                <h4 style="margin:0 0 10px">Assignment, Due Date &amp; Priority</h4>
                <form id="modalAssignForm">
                  <label>Assigned Employee</label>
                  <select id="mAssignEmp" ${canAssign ? "" : "disabled"}>
                    <option value="">Unassigned</option>
                    ${core.store.employees.filter((e) => e.is_active).map((e) => `<option value="${core.safe(e.user_id)}" ${o.assigned_to === e.user_id ? "selected" : ""}>${core.safe(e.display_name)} (${core.safe(e.role)})</option>`).join("")}
                  </select>
                  <div class="grid-2">
                    <div><label>Due Date &amp; Time</label><input id="mDueAt" type="datetime-local" value="${o.due_at ? new Date(Date.parse(o.due_at) + 5.5 * 3600000).toISOString().slice(0, 16) : ""}" ${canAssign ? "" : "disabled"}></div>
                    <div><label>Priority</label><select id="mPriority" ${canAssign ? "" : "disabled"}>${["LOW", "NORMAL", "HIGH", "URGENT"].map((p) => `<option value="${p}" ${(o.priority || "NORMAL") === p ? "selected" : ""}>${p}</option>`).join("")}</select></div>
                  </div>
                  <label>Finishing Option</label>
                  <select id="mFinishing" ${canAssign ? "" : "disabled"}>
                    ${["none", "spiral_binding", "lamination", "both"].map((f) => `<option value="${f}" ${(o.finishing_option || "none") === f ? "selected" : ""}>${f}</option>`).join("")}
                  </select>
                  <button type="submit" class="btn small" style="margin-top:12px" ${canAssign ? "" : "disabled"}>Save Assignment</button>
                </form>
              </div>
            </div>

            <div class="grid-2">
              <div class="overview-card">
                <h4 style="margin:0 0 10px">Internal Staff Notes (${detail.internal_notes.length})</h4>
                <form id="modalNoteForm" style="margin-bottom:12px">
                  <textarea id="mOrdNote" rows="2" placeholder="Add internal shop instruction or paper note (hidden from customers)…" ${canNote ? "" : "disabled"}></textarea>
                  <button type="submit" class="btn secondary small" style="margin-top:8px" ${canNote ? "" : "disabled"}>Add Internal Note</button>
                </form>
                <div class="quick-list">
                  ${detail.internal_notes.length ? detail.internal_notes.map((n) => `<div class="quick-row"><span>${core.safe(n.note)}<br><small class="muted">${core.safe(core.staffNameById(n.author_id))} · ${core.safe(core.dateText(n.created_at))}</small></span></div>`).join("") : '<p class="muted">No internal notes yet.</p>'}
                </div>
              </div>
              <div class="overview-card">
                <h4 style="margin:0 0 10px">Status Timeline &amp; Audit History</h4>
                <div class="quick-list">
                  ${detail.status_history.length ? detail.status_history.map((h) => `<div class="quick-row"><span><strong>${core.safe(h.old_status || "START")} → ${core.safe(h.new_status)}</strong><br><small class="muted">${core.safe(h.note || "")} · ${core.safe(core.dateText(h.created_at))}</small></span></div>`).join("") : '<p class="muted">No status changes recorded.</p>'}
                </div>
              </div>
            </div>
          `;

          box.querySelector("#modalAssignForm")?.addEventListener("submit", async (e) => {
            e.preventDefault();
            try {
              const dueRaw = box.querySelector("#mDueAt").value;
              await core.callFn("admin-ops", {
                action: "assign_order",
                order_id: orderId,
                assigned_to: box.querySelector("#mAssignEmp").value || null,
                due_at: dueRaw ? new Date(dueRaw + ":00+05:30").toISOString() : null,
                priority: box.querySelector("#mPriority").value,
                finishing_option: box.querySelector("#mFinishing").value,
              });
              core.notify("Order assignment saved.");
              await window.GKXAdminApp?.refreshAll(true);
              await openOrderDetailModal(orderId);
            } catch (err) { core.notify(err.message, true); }
          });

          box.querySelector("#modalNoteForm")?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const txt = box.querySelector("#mOrdNote").value.trim();
            if (!txt) return;
            try {
              await core.callFn("admin-ops", { action: "add_order_note", order_id: orderId, note: txt });
              core.notify("Internal note saved.");
              await openOrderDetailModal(orderId);
            } catch (err) { core.notify(err.message, true); }
          });
        },
      });
    } catch (err) {
      core.notify(err.message, true);
      core.closeModal();
    }
  }

  // ---------------- ENQUIRIES ----------------
  function renderEnquiries() {
    const core = C();
    const el = core.$("view-enquiries");
    if (!el) return;
    const search = (core.$("enqSearch")?.value || "").trim().toLowerCase();
    const stFilter = core.$("enqStatusFilter")?.value || "ALL";

    if (!el.querySelector("#enqListWrap")) {
      el.innerHTML = `
        <div class="toolbar">
          <div>
            <div class="eyebrow">LEAD &amp; ENQUIRY WORKSPACE</div>
            <h2>Customer Enquiries</h2>
            <p>Respond to incoming service requests, log internal notes, and convert enquiries into scheduled CRM follow-ups.</p>
          </div>
        </div>
        <div class="overview-card">
          <div class="filters">
            <input id="enqSearch" type="search" placeholder="Search customer, phone, service type…">
            <select id="enqStatusFilter">
              <option value="ALL">All statuses</option>
              ${["New", "Contacted", "Pending", "Resolved", "Closed"].map((s) => `<option value="${s}">${s}</option>`).join("")}
            </select>
          </div>
          <div id="enqListWrap" class="orders"></div>
        </div>
      `;
      core.$("enqSearch")?.addEventListener("input", renderEnquiries);
      core.$("enqStatusFilter")?.addEventListener("change", renderEnquiries);
    }

    const filtered = core.store.enquiries.filter((e) => {
      if (stFilter !== "ALL" && e.status !== stFilter) return false;
      if (search) {
        const hay = `${e.customer_name} ${e.customer_phone} ${e.service_type} ${e.message}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const canEdit = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN"]);
    const wrap = core.$("enqListWrap");
    if (!filtered.length) {
      wrap.innerHTML = '<p class="empty">No matching enquiries found.</p>';
      return;
    }

    wrap.innerHTML = filtered.map((enq) => {
      const notes = core.store.enquiryNotes.filter((n) => n.enquiry_id === enq.id);
      return `
        <div class="order">
          <div class="order-top">
            <div>
              <div class="order-id">${core.safe(enq.customer_name)} · ${core.safe(enq.service_type)}</div>
              <div class="muted">${core.safe(enq.customer_phone)} · Received ${core.safe(core.dateText(enq.created_at))} ${enq.preferred_date ? `· Preferred: ${core.safe(enq.preferred_date)}` : ""}</div>
            </div>
            ${core.formatStatusBadge(enq.status)}
          </div>
          <p style="margin:10px 0">${core.safe(enq.message || "No message details.")}</p>
          ${notes.length ? `<div class="quick-note" style="margin:0 0 10px"><strong>Notes:</strong> ${notes.map((n) => core.safe(n.note)).join(" · ")}</div>` : ""}
          <div class="order-bottom">
            <div class="status-actions" style="flex:1">
              <select data-enq-st="${core.safe(enq.id)}" style="max-width:155px" ${canEdit ? "" : "disabled"}>
                ${["New", "Contacted", "Pending", "Resolved", "Closed"].map((s) => `<option value="${s}" ${enq.status === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
              <input type="text" data-enq-note="${core.safe(enq.id)}" placeholder="Follow-up note…" style="max-width:260px" ${canEdit ? "" : "disabled"}>
              <button type="button" class="btn small" data-save-enq="${core.safe(enq.id)}" ${canEdit ? "" : "disabled"}>Save</button>
            </div>
            <button type="button" class="btn secondary small" data-fup-enq="${core.safe(enq.id)}" data-fup-title="Follow up: ${core.safe(enq.customer_name)} (${core.safe(enq.service_type)})" ${canEdit ? "" : "disabled"}>+ Schedule Follow-up</button>
          </div>
        </div>
      `;
    }).join("");

    wrap.querySelectorAll("[data-save-enq]").forEach((b) => b.addEventListener("click", async () => {
      const id = b.dataset.saveEnq;
      const st = wrap.querySelector(`[data-enq-st="${CSS.escape(id)}"]`)?.value;
      const note = wrap.querySelector(`[data-enq-note="${CSS.escape(id)}"]`)?.value?.trim() || "";
      b.disabled = true;
      try {
        await core.callFn("admin-ops", { action: "update_enquiry", enquiry_id: id, status: st, note });
        core.notify("Enquiry updated.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) {
        core.notify(err.message, true);
        b.disabled = false;
      }
    }));

    wrap.querySelectorAll("[data-fup-enq]").forEach((b) => b.addEventListener("click", () => {
      openFollowUpModal({ enquiryId: b.dataset.fupEnq, defaultTitle: b.dataset.fupTitle });
    }));
  }

  function openFollowUpModal({ customerUserId = null, enquiryId = null, defaultTitle = "" }) {
    const core = C();
    const defaultDue = new Date(Date.now() + 24 * 3600000 + 5.5 * 3600000).toISOString().slice(0, 16);
    core.openModal({
      title: "Schedule Customer Follow-Up Reminder",
      subtitle: "Creates a tracked CRM follow-up reminder.",
      renderBody: (box) => {
        box.innerHTML = `
          <form id="mFollowUpForm">
            <label>Reminder Title *</label>
            <input id="mFupTitle" type="text" value="${core.safe(defaultTitle)}" required>
            <div class="grid-2">
              <div><label>Due Date &amp; Time (IST) *</label><input id="mFupDue" type="datetime-local" value="${defaultDue}" required></div>
              <div><label>Channel</label><select id="mFupChan"><option value="PHONE">Phone Call</option><option value="WHATSAPP">WhatsApp</option><option value="EMAIL">Email</option><option value="IN_PERSON">In Person</option></select></div>
            </div>
            <button type="submit" class="btn small" style="margin-top:14px">Save Follow-Up Reminder</button>
          </form>
        `;
        box.querySelector("#mFollowUpForm")?.addEventListener("submit", async (e) => {
          e.preventDefault();
          try {
            await core.callFn("admin-ops", {
              action: "save_followup",
              customer_user_id: customerUserId,
              enquiry_id: enquiryId,
              title: box.querySelector("#mFupTitle").value.trim(),
              due_at: new Date(box.querySelector("#mFupDue").value + ":00+05:30").toISOString(),
              channel: box.querySelector("#mFupChan").value,
            });
            core.notify("Follow-up reminder scheduled.");
            core.closeModal();
            await window.GKXAdminApp?.refreshAll(true);
          } catch (err) { core.notify(err.message, true); }
        });
      },
    });
  }

  // ---------------- CUSTOMERS CRM ----------------
  function renderCustomers() {
    const core = C();
    const el = core.$("view-customers");
    if (!el) return;
    const q = (core.$("crmSearch")?.value || "").trim().toLowerCase();
    const seg = core.$("crmSegmentFilter")?.value || "ALL";
    const st = core.$("crmStatusFilter")?.value || "ALL";

    if (!el.querySelector("#crmBody")) {
      el.innerHTML = `
        <div class="toolbar">
          <div>
            <div class="eyebrow">CUSTOMER RELATIONSHIP MANAGEMENT</div>
            <h2>Customers &amp; Follow-Ups</h2>
            <p>Manage registered profiles, customer segments, communication preferences, internal CRM notes, and follow-ups.</p>
          </div>
        </div>
        <div class="grid-2" style="margin-bottom:18px">
          <div class="overview-card" style="grid-column:span 2">
            <div class="filters">
              <input id="crmSearch" type="search" placeholder="Search customer name, email, 10-digit mobile…">
              <select id="crmSegmentFilter"><option value="ALL">All segments</option><option value="NEW">New</option><option value="REGULAR">Regular</option><option value="VIP">VIP</option><option value="BUSINESS">Business</option><option value="INACTIVE">Inactive</option></select>
              <select id="crmStatusFilter"><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="VERIFIED">Verified Mobile</option></select>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Customer</th><th>Mobile</th><th>Segment</th><th>Orders</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody id="crmBody"></tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="overview-card">
          <div class="section-heading"><div><h3>Pending CRM Follow-Up Reminders (${core.store.followups.filter((f) => f.status === "PENDING").length})</h3></div></div>
          <div id="crmFollowupList" class="quick-list"></div>
        </div>
      `;
      core.$("crmSearch")?.addEventListener("input", renderCustomers);
      core.$("crmSegmentFilter")?.addEventListener("change", renderCustomers);
      core.$("crmStatusFilter")?.addEventListener("change", renderCustomers);
    }

    const filtered = core.store.customers.filter((c) => {
      if (seg !== "ALL" && (c.segment || "REGULAR") !== seg) return false;
      if (st === "ACTIVE" && c.status !== "ACTIVE") return false;
      if (st === "SUSPENDED" && c.status !== "SUSPENDED") return false;
      if (st === "VERIFIED" && !c.phone_verified_at) return false;
      if (q && !`${c.full_name} ${c.email} ${c.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const canManage = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER"]);
    const tbody = core.$("crmBody");
    tbody.innerHTML = filtered.length ? filtered.map((c) => {
      const ordCount = core.store.orders.filter((o) => o.customer_id === c.user_id || o.customer_phone === c.phone).length;
      return `
        <tr>
          <td><strong>${core.safe(c.full_name)}</strong><br><span class="muted">${core.safe(c.email)}</span></td>
          <td>${core.safe(c.phone || "—")}<br><span class="muted">${c.phone_verified_at ? "✓ Verified" : "Unverified"} · ${c.whatsapp_opt_in ? "WA Opt-in" : "No WA opt-in"}</span></td>
          <td><span class="tag">${core.safe(c.segment || "REGULAR")}</span></td>
          <td>${ordCount}</td>
          <td>${core.formatStatusBadge(c.status)}</td>
          <td class="status-actions">
            <button type="button" class="btn secondary small" data-crm-view="${core.safe(c.user_id)}">CRM 360 ↗</button>
            <button type="button" class="btn small" data-crm-verify="${core.safe(c.user_id)}" data-cur="${c.phone_verified_at ? "1" : ""}" ${canManage ? "" : "disabled"}>${c.phone_verified_at ? "Clear Phone" : "Verify Phone"}</button>
            <button type="button" class="btn ${c.status === "SUSPENDED" ? "secondary" : "danger"} small" data-crm-susp="${core.safe(c.user_id)}" data-cur="${core.safe(c.status)}" ${canManage ? "" : "disabled"}>${c.status === "SUSPENDED" ? "Activate" : "Suspend"}</button>
          </td>
        </tr>
      `;
    }).join("") : '<tr><td colspan="6" class="empty">No customers match these filters.</td></tr>';

    tbody.querySelectorAll("[data-crm-view]").forEach((b) => b.addEventListener("click", () => openCustomerCrmModal(b.dataset.crmView)));
    tbody.querySelectorAll("[data-crm-verify]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await core.callFn("admin-ops", {
          action: "update_customer_crm",
          customer_user_id: b.dataset.crmVerify,
          ...(b.dataset.cur ? { unverify_phone: true } : { verify_phone: true }),
        });
        core.notify("Customer verification updated.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));
    tbody.querySelectorAll("[data-crm-susp]").forEach((b) => b.addEventListener("click", async () => {
      const next = b.dataset.cur === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
      b.disabled = true;
      try {
        await core.callFn("admin-ops", { action: "update_customer_crm", customer_user_id: b.dataset.crmSusp, status: next });
        core.notify(`Customer status updated to ${next}.`);
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));

    const fBox = core.$("crmFollowupList");
    const openFups = core.store.followups.filter((f) => f.status === "PENDING");
    const canFup = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN"]);
    fBox.innerHTML = openFups.length ? openFups.map((f) => `
      <div class="quick-row">
        <span><strong>${core.safe(f.title)}</strong><br><small class="muted">Due: ${core.safe(core.dateText(f.due_at))} · Channel: ${core.safe(f.channel)}</small></span>
        <div class="status-actions">
          <button type="button" class="btn small" data-done-fup="${core.safe(f.id)}" ${canFup ? "" : "disabled"}>Mark Done</button>
        </div>
      </div>
    `).join("") : '<p class="muted">No pending CRM follow-up reminders.</p>';

    fBox.querySelectorAll("[data-done-fup]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await core.callFn("admin-ops", { action: "save_followup", id: b.dataset.doneFup, status: "COMPLETED" });
        core.notify("Follow-up completed.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));
  }

  async function openCustomerCrmModal(customerUserId) {
    const core = C();
    core.openModal({
      title: "Loading Customer Profile…",
      renderBody: (box) => { box.innerHTML = '<p class="empty">Loading CRM 360 profile…</p>'; },
    });
    try {
      const data = await core.callFn("admin-ops", { action: "get_customer_crm", customer_user_id: customerUserId });
      const c = data.customer;
      const canEdit = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER"]);
      const canNote = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN"]);
      core.openModal({
        title: `${c.full_name} · CRM 360`,
        subtitle: `${c.email} · ${c.phone || "No mobile"} · ${c.status}`,
        renderBody: (box) => {
          box.innerHTML = `
            <div class="grid-2" style="margin-bottom:16px">
              <div class="overview-card">
                <h4 style="margin:0 0 10px">Segment &amp; Preferences</h4>
                <form id="mCrmForm">
                  <label>Customer Segment</label>
                  <select id="mCrmSeg" ${canEdit ? "" : "disabled"}>
                    ${["NEW", "REGULAR", "VIP", "BUSINESS", "INACTIVE"].map((s) => `<option value="${s}" ${(c.segment || "REGULAR") === s ? "selected" : ""}>${s}</option>`).join("")}
                  </select>
                  <label>Preferred Channel</label>
                  <select id="mCrmChan" ${canEdit ? "" : "disabled"}>
                    ${["IN_APP", "WHATSAPP", "EMAIL", "PHONE"].map((ch) => `<option value="${ch}" ${(c.preferred_channel || "IN_APP") === ch ? "selected" : ""}>${ch}</option>`).join("")}
                  </select>
                  <label>Tags (comma separated)</label>
                  <input id="mCrmTags" type="text" value="${core.safe((c.tags || []).join(", "))}" ${canEdit ? "" : "disabled"}>
                  <div style="display:flex;gap:8px;margin-top:12px">
                    <button type="submit" class="btn small" ${canEdit ? "" : "disabled"}>Save Segment</button>
                    <button type="button" class="btn secondary small" id="mCrmAddFup" ${canNote ? "" : "disabled"}>+ Follow-Up Reminder</button>
                  </div>
                </form>
              </div>
              <div class="overview-card">
                <h4 style="margin:0 0 10px">CRM Notes (${data.notes.length})</h4>
                <form id="mCrmNoteForm" style="margin-bottom:10px">
                  <textarea id="mCrmNoteTxt" rows="2" placeholder="Record call outcome, customer preferences…" ${canNote ? "" : "disabled"}></textarea>
                  <button type="submit" class="btn secondary small" style="margin-top:8px" ${canNote ? "" : "disabled"}>Add CRM Note</button>
                </form>
                <div class="quick-list">${data.notes.length ? data.notes.map((n) => `<div class="quick-row"><span>${core.safe(n.note)}<br><small class="muted">${core.safe(core.dateText(n.created_at))}</small></span></div>`).join("") : '<p class="muted">No CRM notes yet.</p>'}</div>
              </div>
            </div>
            <div class="overview-card">
              <h4 style="margin:0 0 10px">Order History (${data.orders.length})</h4>
              <div class="quick-list">${data.orders.length ? data.orders.map((o) => `<div class="quick-row"><span><strong>${core.safe(o.order_number)}</strong> · ${core.safe(o.status)} (${core.safe(o.payment_status)})<br><small class="muted">${core.safe(core.dateText(o.created_at))}</small></span><strong>${core.money(o.estimated_total)}</strong></div>`).join("") : '<p class="muted">No orders linked yet.</p>'}</div>
            </div>
          `;
          box.querySelector("#mCrmForm")?.addEventListener("submit", async (e) => {
            e.preventDefault();
            try {
              const tags = box.querySelector("#mCrmTags").value.split(",").map((x) => x.trim()).filter(Boolean);
              await core.callFn("admin-ops", {
                action: "update_customer_crm",
                customer_user_id: customerUserId,
                segment: box.querySelector("#mCrmSeg").value,
                preferred_channel: box.querySelector("#mCrmChan").value,
                tags,
              });
              core.notify("Customer CRM updated.");
              await window.GKXAdminApp?.refreshAll(true);
            } catch (err) { core.notify(err.message, true); }
          });
          box.querySelector("#mCrmNoteForm")?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const txt = box.querySelector("#mCrmNoteTxt").value.trim();
            if (!txt) return;
            try {
              await core.callFn("admin-ops", { action: "add_customer_note", customer_user_id: customerUserId, note: txt });
              core.notify("CRM note saved.");
              await openCustomerCrmModal(customerUserId);
            } catch (err) { core.notify(err.message, true); }
          });
          box.querySelector("#mCrmAddFup")?.addEventListener("click", () => {
            openFollowUpModal({ customerUserId, defaultTitle: `Follow up with ${c.full_name}` });
          });
        },
      });
    } catch (err) { core.notify(err.message, true); core.closeModal(); }
  }

  // ---------------- EMPLOYEES ----------------
  function renderEmployees() {
    const core = C();
    const el = core.$("view-employees");
    if (!el) return;
    const isOwner = core.role() === "OWNER";

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">TEAM &amp; ACCESS CONTROL</div>
          <h2>Employees &amp; Roles</h2>
          <p>Enforce Owner, Administrator, Manager, and Employee boundaries. Staff can never self-assign elevated roles.</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="overview-card">
          <h3>Active Staff Roster (${core.store.employees.length})</h3>
          <div class="table-wrap" style="margin-top:12px">
            <table class="data-table">
              <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Added</th></tr></thead>
              <tbody>
                ${core.store.employees.map((e) => `
                  <tr>
                    <td><strong>${core.safe(e.display_name)}</strong><br><small class="muted">${core.safe(e.designation || "")}</small></td>
                    <td><span class="tag">${core.safe(e.role)}</span></td>
                    <td>${core.formatStatusBadge(e.is_active ? "ACTIVE" : "SUSPENDED")}</td>
                    <td>${core.safe(core.dateText(e.created_at))}</td>
                  </tr>
                `).join("") || '<tr><td colspan="4" class="empty">No staff profiles found.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="overview-card">
          <h3>Assign / Update Staff Role (Owner Only)</h3>
          <p class="muted">User must register an account first before receiving an authorised staff role.</p>
          <form id="empRoleForm" style="margin-top:12px">
            <label>Registered Account Email *</label>
            <input id="empEmail" type="email" required placeholder="staff@example.com" ${isOwner ? "" : "disabled"}>
            <label>Display Name *</label>
            <input id="empName" type="text" required placeholder="Shop Staff Name" ${isOwner ? "" : "disabled"}>
            <div class="grid-2">
              <div><label>Role *</label>
                <select id="empRole" ${isOwner ? "" : "disabled"}>
                  ${core.ALLOWED_ADMIN_ROLES.map((r) => `<option value="${r}">${r}</option>`).join("")}
                </select>
              </div>
              <div><label>Account Active</label><select id="empActive" ${isOwner ? "" : "disabled"}><option value="true">Active</option><option value="false">Disabled</option></select></div>
            </div>
            <button type="submit" class="btn small" style="margin-top:14px" ${isOwner ? "" : "disabled"}>Save Staff Permission</button>
          </form>
        </div>
      </div>
    `;

    core.$("empRoleForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!isOwner) return core.notify("Only OWNER can manage staff roles.", true);
      try {
        await core.callFn("cms-admin", {
          action: "manage_admin_role",
          email: core.$("empEmail").value.trim(),
          display_name: core.$("empName").value.trim(),
          role: core.$("empRole").value,
          is_active: core.$("empActive").value === "true",
        });
        core.notify("Staff role updated and audited.");
        e.target.reset();
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });
  }

  // ---------------- TASKS ----------------
  function renderTasks() {
    const core = C();
    const el = core.$("view-tasks");
    if (!el) return;
    const canCreate = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER"]);
    const canUpdate = !core.isReadOnly();
    const stFilter = core.$("taskStatusFilter")?.value || "OPEN";

    const filtered = core.store.tasks.filter((t) => {
      if (stFilter === "OPEN") return ["TODO", "IN_PROGRESS", "BLOCKED"].includes(t.status);
      if (stFilter !== "ALL") return t.status === stFilter;
      return true;
    });

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">WORKFLOW COORDINATION</div>
          <h2>Staff Tasks &amp; Comments</h2>
          <p>${core.role() === "EMPLOYEE" ? "Showing tasks assigned to your account." : "Assign shop work, link print orders, set due times, and track completion."}</p>
        </div>
        <select id="taskStatusFilter" style="max-width:200px">
          <option value="OPEN" ${stFilter === "OPEN" ? "selected" : ""}>Open Tasks</option>
          <option value="ALL" ${stFilter === "ALL" ? "selected" : ""}>All Tasks</option>
          ${["TODO", "IN_PROGRESS", "BLOCKED", "DONE", "CANCELLED"].map((s) => `<option value="${s}" ${stFilter === s ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </div>

      <div class="grid-2">
        ${canCreate ? `
          <div class="overview-card">
            <h3>Assign New Task</h3>
            <form id="taskCreateForm">
              <label>Task Title *</label><input id="tTitle" type="text" required placeholder="e.g. Spiral bind order GKX-...">
              <label>Description</label><textarea id="tDesc" rows="2"></textarea>
              <div class="grid-2">
                <div><label>Assign To</label><select id="tAssignee"><option value="">Unassigned</option>${core.store.employees.filter((e) => e.is_active).map((e) => `<option value="${core.safe(e.user_id)}">${core.safe(e.display_name)} (${core.safe(e.role)})</option>`).join("")}</select></div>
                <div><label>Priority</label><select id="tPriority"><option value="NORMAL">Normal</option><option value="HIGH">High</option><option value="URGENT">Urgent</option><option value="LOW">Low</option></select></div>
              </div>
              <div class="grid-2">
                <div><label>Due Date/Time (IST)</label><input id="tDue" type="datetime-local"></div>
                <div><label>Link Order (optional)</label><select id="tOrder"><option value="">None</option>${core.store.orders.filter((o) => !["COMPLETED", "CANCELLED"].includes(o.status)).slice(0, 40).map((o) => `<option value="${core.safe(o.id)}">${core.safe(o.order_number)} (${core.safe(o.customer_name)})</option>`).join("")}</select></div>
              </div>
              <button type="submit" class="btn small" style="margin-top:14px">Create Task</button>
            </form>
          </div>
        ` : ""}

        <div class="overview-card" style="${canCreate ? "" : "grid-column:span 2"}">
          <h3>Task List (${filtered.length})</h3>
          <div class="orders" style="margin-top:12px">
            ${filtered.length ? filtered.map((t) => {
              const comments = core.store.taskComments.filter((c) => c.task_id === t.id);
              const isOverdue = t.due_at && !["DONE", "CANCELLED"].includes(t.status) && Date.parse(t.due_at) < Date.now();
              return `
                <div class="order">
                  <div class="order-top">
                    <div>
                      <div class="order-id">${core.safe(t.title)} ${isOverdue ? '<span class="tag tag-danger">Overdue</span>' : ""}</div>
                      <div class="muted">Assignee: ${core.safe(core.staffNameById(t.assigned_to))} · Priority: ${core.safe(t.priority)} · Due: ${t.due_at ? core.safe(core.dateText(t.due_at)) : "None"}</div>
                    </div>
                    ${core.formatStatusBadge(t.status)}
                  </div>
                  ${t.description ? `<p style="margin:8px 0">${core.safe(t.description)}</p>` : ""}
                  ${comments.length ? `<div class="quick-note" style="margin:8px 0">${comments.map((cm) => `<div><strong>${core.safe(core.staffNameById(cm.author_id))}:</strong> ${core.safe(cm.comment)}</div>`).join("")}</div>` : ""}
                  <div class="order-bottom">
                    <div class="status-actions">
                      <select data-task-st="${core.safe(t.id)}" style="max-width:155px" ${canUpdate ? "" : "disabled"}>
                        ${["TODO", "IN_PROGRESS", "BLOCKED", "DONE", "CANCELLED"].map((s) => `<option value="${s}" ${t.status === s ? "selected" : ""}>${s}</option>`).join("")}
                      </select>
                      <button type="button" class="btn small" data-save-task="${core.safe(t.id)}" ${canUpdate ? "" : "disabled"}>Update</button>
                    </div>
                    <div class="status-actions">
                      <input type="text" data-task-cm="${core.safe(t.id)}" placeholder="Add comment…" style="max-width:200px" ${canUpdate ? "" : "disabled"}>
                      <button type="button" class="btn secondary small" data-add-task-cm="${core.safe(t.id)}" ${canUpdate ? "" : "disabled"}>Comment</button>
                    </div>
                  </div>
                </div>
              `;
            }).join("") : '<p class="empty">No tasks matching this view.</p>'}
          </div>
        </div>
      </div>
    `;

    core.$("taskStatusFilter")?.addEventListener("change", renderTasks);
    core.$("taskCreateForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const dueRaw = core.$("tDue").value;
        await core.callFn("admin-ops", {
          action: "save_task",
          title: core.$("tTitle").value.trim(),
          description: core.$("tDesc").value.trim(),
          assigned_to: core.$("tAssignee").value || null,
          priority: core.$("tPriority").value,
          due_at: dueRaw ? new Date(dueRaw + ":00+05:30").toISOString() : null,
          related_order_id: core.$("tOrder").value || null,
        });
        core.notify("Task assigned.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });

    el.querySelectorAll("[data-save-task]").forEach((b) => b.addEventListener("click", async () => {
      const id = b.dataset.saveTask;
      const st = el.querySelector(`[data-task-st="${CSS.escape(id)}"]`)?.value;
      b.disabled = true;
      try {
        await core.callFn("admin-ops", { action: "update_task_status", task_id: id, status: st });
        core.notify("Task status updated.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));

    el.querySelectorAll("[data-add-task-cm]").forEach((b) => b.addEventListener("click", async () => {
      const id = b.dataset.addTaskCm;
      const inp = el.querySelector(`[data-task-cm="${CSS.escape(id)}"]`);
      const txt = inp?.value?.trim() || "";
      if (!txt) return;
      b.disabled = true;
      try {
        await core.callFn("admin-ops", { action: "add_task_comment", task_id: id, comment: txt });
        core.notify("Comment added.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));
  }

  window.GKXAdminOps = {
    renderOverview,
    renderOrders,
    renderEnquiries,
    renderCustomers,
    renderEmployees,
    renderTasks,
    openOrderDetailModal,
    openCustomerCrmModal,
  };
})();
