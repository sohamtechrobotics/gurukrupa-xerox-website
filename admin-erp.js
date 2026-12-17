/* Gurukrupa Website 6.0 — Control Centre ERP: Finance, Expenses, Inventory, Suppliers, Analytics, Reports, Automations, Notifications, Security & Settings */
(() => {
  const C = () => window.GKXAdminCore;

  // ---------------- FINANCE ----------------
  function renderFinance() {
    const core = C();
    const el = core.$("view-finance");
    if (!el) return;
    const fin = core.store.finance;
    if (!fin) {
      el.innerHTML = '<div class="overview-card"><p class="empty">Loading verified financial summary…</p></div>';
      return;
    }
    const s = fin.summary;
    const canWrite = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER"]);
    const methodRows = Object.entries(s.inflow_by_method || {})
      .filter(([, v]) => Number(v) > 0)
      .map(([k, v]) => ({ label: k, value: Number(v) }));

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">ACCOUNTING &amp; RECONCILIATION</div>
          <h2>Finance &amp; Profit / Loss</h2>
          <p>Strict accounting separation between gross order value, verified collected payments, unpaid balances, and pending checks.</p>
        </div>
        <div class="toolbar-actions">
          <button type="button" class="btn secondary small" id="finPrintBtn">🖨 Print Statement</button>
          <button type="button" class="btn small" id="finCsvBtn">⬇ Export Ledger CSV</button>
        </div>
      </div>

      <div class="stats">
        <div class="stat"><div class="stat-icon">₹</div><span>Verified Collected Revenue</span><strong>${core.money(s.verified_collected_revenue_inr)}</strong><small>Total Accepted Order Value: ${core.money(s.order_value_total_inr)}</small></div>
        <div class="stat"><div class="stat-icon">⏳</div><span>Pending Payment Verification</span><strong>${s.pending_verification_count} (${core.money(s.pending_verification_amount_inr)})</strong><small>Excluded from collected revenue until verified</small></div>
        <div class="stat"><div class="stat-icon">!</div><span>Outstanding Unpaid Orders</span><strong>${core.money(s.outstanding_unpaid_balance_inr)}</strong><small>Refunds recorded: ${core.money(s.refunded_amount_inr)}</small></div>
        <div class="stat"><div class="stat-icon">⚖</div><span>Net Surplus (P&amp;L)</span><strong>${s.profit_available ? core.money(s.net_operating_surplus_inr) : "Incomplete Data"}</strong><small>Expenses recorded: ${core.money(s.recorded_expenses_inr)}</small></div>
      </div>

      <div class="quick-note" style="margin-bottom:18px"><strong>Accounting Notice:</strong> ${core.safe(s.coverage_note)}</div>

      <div class="grid-2" style="margin-bottom:18px">
        <div class="overview-card">
          <h3>Verified Collections by Payment Method</h3>
          <p class="muted">UPI vs Cash vs Bank Transfer vs Card</p>
          <div id="finMethodChart" style="margin-top:12px"></div>
        </div>

        <div class="overview-card">
          <h3>Reconcile Unpaid Accepted Order</h3>
          <p class="muted">Record cash or verified digital payment received at shop counter.</p>
          ${fin.unpaid_orders?.length ? `
            <form id="finPayForm" style="margin-top:10px">
              <label>Select Unpaid Order *</label>
              <select id="finPayOrd" ${canWrite ? "" : "disabled"}>
                ${fin.unpaid_orders.map((o) => `<option value="${core.safe(o.id)}" data-amt="${Math.max(0, Number(o.estimated_total) - Number(o.amount_paid || 0))}">${core.safe(o.order_number)} · ${core.safe(o.customer_name)} (Due ₹${Math.max(0, Number(o.estimated_total) - Number(o.amount_paid || 0))})</option>`).join("")}
              </select>
              <div class="grid-2">
                <div><label>Amount Received (INR) *</label><input id="finPayAmt" type="number" step="0.01" min="1" required ${canWrite ? "" : "disabled"}></div>
                <div><label>Method</label><select id="finPayMethod" ${canWrite ? "" : "disabled"}><option value="CASH">Cash</option><option value="UPI">UPI</option><option value="BANK_TRANSFER">Bank Transfer</option><option value="CARD">Card</option></select></div>
              </div>
              <label>Reference / UTR (optional)</label><input id="finPayRef" type="text" placeholder="UTR or receipt ref" ${canWrite ? "" : "disabled"}>
              <button type="submit" class="btn small" style="margin-top:12px" ${canWrite ? "" : "disabled"}>Record Verified Payment</button>
            </form>
          ` : '<div class="quick-note" style="margin-top:12px">All active accepted orders are currently marked PAID.</div>'}
        </div>
      </div>

      <div class="overview-card">
        <h3>Financial Ledger (${fin.transactions?.length || 0} recent entries)</h3>
        <div class="table-wrap" style="margin-top:12px">
          <table class="data-table">
            <thead><tr><th>When (IST)</th><th>Type</th><th>Direction</th><th>Method</th><th>Status</th><th>Amount</th><th>Notes</th></tr></thead>
            <tbody>
              ${(fin.transactions || []).map((tx) => `
                <tr>
                  <td>${core.safe(core.dateText(tx.occurred_at))}</td>
                  <td>${core.safe(tx.tx_type)}</td>
                  <td>${core.safe(tx.direction)}</td>
                  <td>${core.safe(tx.payment_method)}</td>
                  <td>${core.formatStatusBadge(tx.payment_status)}</td>
                  <td><strong>${tx.direction === "OUTFLOW" ? "-" : ""}${core.money(tx.gross_amount)}</strong></td>
                  <td>${core.safe(tx.notes || tx.utr_reference || "—")}</td>
                </tr>
              `).join("") || '<tr><td colspan="7" class="empty">No ledger transactions recorded yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    core.renderProgressList("finMethodChart", methodRows, (v) => core.money(v));

    const payOrd = core.$("finPayOrd");
    const payAmt = core.$("finPayAmt");
    if (payOrd && payAmt && payOrd.selectedOptions[0]) {
      payAmt.value = payOrd.selectedOptions[0].dataset.amt || "";
      payOrd.addEventListener("change", () => {
        if (payOrd.selectedOptions[0]) payAmt.value = payOrd.selectedOptions[0].dataset.amt || "";
      });
    }

    core.$("finPayForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await core.callFn("finance-ops", {
          action: "record_order_payment",
          order_id: payOrd.value,
          amount: Number(payAmt.value),
          payment_method: core.$("finPayMethod").value,
          utr_reference: core.$("finPayRef").value.trim(),
        });
        core.notify("Payment recorded in verified ledger.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });

    core.$("finCsvBtn")?.addEventListener("click", async () => {
      try {
        const out = await core.callFn("finance-ops", { action: "export_csv" });
        core.downloadCsv(out.csv_filename, out.csv_content);
      } catch (err) { core.notify(err.message, true); }
    });

    core.$("finPrintBtn")?.addEventListener("click", () => {
      core.openPrintableDocument("Financial & P&L Statement", "Verified Ledger Summary", `
        <div class="grid">
          <div class="kpi"><span>Order Value (Non-Cancelled)</span><strong>${core.safe(core.money(s.order_value_total_inr))}</strong></div>
          <div class="kpi"><span>Verified Collected</span><strong>${core.safe(core.money(s.verified_collected_revenue_inr))}</strong></div>
          <div class="kpi"><span>Pending Verification</span><strong>${core.safe(core.money(s.pending_verification_amount_inr))}</strong></div>
          <div class="kpi"><span>Outstanding Unpaid</span><strong>${core.safe(core.money(s.outstanding_unpaid_balance_inr))}</strong></div>
          <div class="kpi"><span>Recorded Expenses</span><strong>${core.safe(core.money(s.recorded_expenses_inr))}</strong></div>
          <div class="kpi"><span>Net Operating Surplus</span><strong>${s.profit_available ? core.safe(core.money(s.net_operating_surplus_inr)) : "Incomplete Data"}</strong></div>
        </div>
        <div class="note">${core.safe(s.coverage_note)}</div>
      `);
    });
  }

  // ---------------- EXPENSES ----------------
  function renderExpenses() {
    const core = C();
    const el = core.$("view-expenses");
    if (!el) return;
    const fin = core.store.finance;
    if (!fin) {
      el.innerHTML = '<div class="overview-card"><p class="empty">Loading expenses…</p></div>';
      return;
    }
    const canWrite = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER"]);
    const cats = fin.expense_categories || [];
    const expenses = fin.expenses || [];
    const catRows = Object.entries(fin.summary?.expense_by_category || {}).map(([k, v]) => ({ label: k, value: Number(v) }));

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">OPERATIONAL COST TRACKING</div>
          <h2>Shop Expenses</h2>
          <p>Log paper, toner, repairs, utilities, and rent. Voided expenses keep an immutable audit reason.</p>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px">
        <div class="overview-card">
          <h3>Record New Expense</h3>
          <form id="expForm">
            <div class="grid-2">
              <div><label>Category *</label><select id="expCat" ${canWrite ? "" : "disabled"}>${cats.map((c) => `<option value="${core.safe(c.id)}">${core.safe(c.name)}</option>`).join("")}</select></div>
              <div><label>Expense Date *</label><input id="expDate" type="date" value="${core.istDay()}" required ${canWrite ? "" : "disabled"}></div>
            </div>
            <label>Title / Description *</label><input id="expTitle" type="text" required placeholder="e.g. JK Copier A4 75 GSM (5 reams)" ${canWrite ? "" : "disabled"}>
            <div class="grid-2">
              <div><label>Amount (INR) *</label><input id="expAmt" type="number" step="0.01" min="1" required ${canWrite ? "" : "disabled"}></div>
              <div><label>Payment Mode</label><select id="expMode" ${canWrite ? "" : "disabled"}><option value="CASH">Cash</option><option value="UPI">UPI</option><option value="BANK_TRANSFER">Bank Transfer</option><option value="CARD">Card</option><option value="OTHER">Other</option></select></div>
            </div>
            <div class="grid-2">
              <div><label>Vendor Name (optional)</label><input id="expVendor" type="text" placeholder="Supplier or shop name" ${canWrite ? "" : "disabled"}></div>
              <div><label>Bill / Reference No (optional)</label><input id="expRef" type="text" ${canWrite ? "" : "disabled"}></div>
            </div>
            <button type="submit" class="btn small" style="margin-top:12px" ${canWrite ? "" : "disabled"}>Record Expense</button>
          </form>
        </div>

        <div class="overview-card">
          <h3>Expense Mix by Category</h3>
          <p class="muted">Active recorded expenses only (voided excluded)</p>
          <div id="expCatChart" style="margin-top:12px"></div>
        </div>
      </div>

      <div class="overview-card">
        <h3>Expense History (${expenses.length})</h3>
        <div class="table-wrap" style="margin-top:12px">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Title &amp; Vendor</th><th>Category</th><th>Mode</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${expenses.map((ex) => `
                <tr>
                  <td>${core.safe(ex.expense_date)}</td>
                  <td><strong>${core.safe(ex.title)}</strong><br><small class="muted">${core.safe(ex.vendor_name || ex.reference_no || "")}</small></td>
                  <td>${core.safe(ex.category?.name || "—")}</td>
                  <td>${core.safe(ex.payment_mode)}</td>
                  <td><strong>${core.money(ex.amount)}</strong></td>
                  <td>${core.formatStatusBadge(ex.status)}${ex.void_reason ? `<br><small class="muted">${core.safe(ex.void_reason)}</small>` : ""}</td>
                  <td>${ex.status === "RECORDED" && canWrite ? `<button type="button" class="btn danger small" data-void-exp="${core.safe(ex.id)}">Void</button>` : "—"}</td>
                </tr>
              `).join("") || '<tr><td colspan="7" class="empty">No expenses recorded yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    core.renderProgressList("expCatChart", catRows, (v) => core.money(v));

    core.$("expForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await core.callFn("finance-ops", {
          action: "record_expense",
          category_id: core.$("expCat").value,
          expense_date: core.$("expDate").value,
          title: core.$("expTitle").value.trim(),
          amount: Number(core.$("expAmt").value),
          payment_mode: core.$("expMode").value,
          vendor_name: core.$("expVendor").value.trim(),
          reference_no: core.$("expRef").value.trim(),
        });
        core.notify("Expense recorded and added to ledger.");
        e.target.reset();
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });

    el.querySelectorAll("[data-void-exp]").forEach((b) => b.addEventListener("click", async () => {
      const reason = prompt("Enter audit reason to void this expense (e.g. duplicate bill entry):");
      if (!reason || reason.trim().length < 3) return;
      b.disabled = true;
      try {
        await core.callFn("finance-ops", { action: "void_expense", expense_id: b.dataset.voidExp, void_reason: reason.trim() });
        core.notify("Expense voided cleanly.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));
  }

  // ---------------- INVENTORY ----------------
  function renderInventory() {
    const core = C();
    const el = core.$("view-inventory");
    if (!el) return;
    const inv = core.store.inventory;
    if (!inv) {
      el.innerHTML = '<div class="overview-card"><p class="empty">Loading inventory catalogue…</p></div>';
      return;
    }
    const canWrite = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER"]);
    const s = inv.summary;
    const items = inv.items || [];
    const suppliers = inv.suppliers || [];
    const txs = inv.transactions || [];
    const rules = inv.consumption_rules || [];

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">STOCK &amp; CONSUMABLES</div>
          <h2>Inventory Management</h2>
          <p>Track paper sheets, toner/ink, spiral coils, and lamination pouches with full transaction trails and low-stock thresholds.</p>
        </div>
      </div>

      <div class="stats">
        <div class="stat"><div class="stat-icon">📦</div><span>Active Tracked Items</span><strong>${s.total_items}</strong><small>Valued items: ${s.valued_items_count} · Unvalued: ${s.unvalued_items_count}</small></div>
        <div class="stat"><div class="stat-icon">⚠</div><span>Low Stock Alerts</span><strong>${s.low_stock_count}</strong><small>At or below reorder threshold</small></div>
        <div class="stat"><div class="stat-icon">₹</div><span>Stock Valuation</span><strong>${s.estimated_stock_valuation_inr != null ? core.money(s.estimated_stock_valuation_inr) : "Not Calculated"}</strong><small>${core.safe(s.valuation_note)}</small></div>
        <div class="stat"><div class="stat-icon">⚙</div><span>Auto Consumption Rules</span><strong>${rules.filter((r) => r.is_active).length}</strong><small>Never deducts historical orders</small></div>
      </div>

      <div class="grid-2" style="margin-bottom:18px">
        <div class="overview-card">
          <h3>Add / Update Stock Item</h3>
          <form id="invItemForm">
            <input id="invEditId" type="hidden">
            <div class="grid-2">
              <div><label>SKU *</label><input id="invSku" type="text" required placeholder="PAPER-A4-75GSM" ${canWrite ? "" : "disabled"}></div>
              <div><label>Category *</label>
                <select id="invCat" ${canWrite ? "" : "disabled"}>
                  ${["PAPER_A4", "PAPER_A3", "PAPER_OTHER", "TONER_BW", "TONER_COLOUR", "INK", "BINDING", "LAMINATION", "STATIONERY", "OTHER"].map((c) => `<option value="${c}">${c}</option>`).join("")}
                </select>
              </div>
            </div>
            <label>Item Name *</label><input id="invName" type="text" required placeholder="JK Copier A4 75 GSM Paper" ${canWrite ? "" : "disabled"}>
            <div class="grid-2">
              <div><label>Unit *</label><input id="invUnit" type="text" value="sheets" required placeholder="sheets / cartridges / coils" ${canWrite ? "" : "disabled"}></div>
              <div><label>GSM / Size (optional)</label><input id="invGsm" type="text" placeholder="75 GSM / A4" ${canWrite ? "" : "disabled"}></div>
            </div>
            <div class="grid-2">
              <div><label>Reorder Alert At</label><input id="invThresh" type="number" step="0.01" min="0" value="500" ${canWrite ? "" : "disabled"}></div>
              <div><label>Unit Cost INR (optional)</label><input id="invCost" type="number" step="0.01" min="0" placeholder="Leave blank if unknown" ${canWrite ? "" : "disabled"}></div>
            </div>
            <button type="submit" class="btn small" style="margin-top:12px" ${canWrite ? "" : "disabled"}>Save Stock Item</button>
          </form>
        </div>

        <div class="overview-card">
          <h3>Record Stock Purchase or Manual Adjustment</h3>
          <div class="cms-subnav" style="margin-top:10px">
            <button type="button" class="cms-subbtn active" id="invModePurBtn">Record Purchase (+)</button>
            <button type="button" class="cms-subbtn" id="invModeAdjBtn">Manual Adjustment (±)</button>
          </div>
          ${items.length ? `
            <form id="invPurForm">
              <label>Item *</label><select id="purItem" ${canWrite ? "" : "disabled"}>${items.map((i) => `<option value="${core.safe(i.id)}">${core.safe(i.name)} (${i.current_stock} ${core.safe(i.unit)})</option>`).join("")}</select>
              <div class="grid-2">
                <div><label>Supplier (optional)</label><select id="purSup" ${canWrite ? "" : "disabled"}><option value="">No supplier</option>${suppliers.map((sp) => `<option value="${core.safe(sp.id)}">${core.safe(sp.name)}</option>`).join("")}</select></div>
                <div><label>Invoice No (optional)</label><input id="purInv" type="text" ${canWrite ? "" : "disabled"}></div>
              </div>
              <div class="grid-2">
                <div><label>Quantity Added *</label><input id="purQty" type="number" step="0.01" min="0.01" required ${canWrite ? "" : "disabled"}></div>
                <div><label>Unit Cost INR *</label><input id="purCost" type="number" step="0.01" min="0" required ${canWrite ? "" : "disabled"}></div>
              </div>
              <button type="submit" class="btn small" style="margin-top:12px" ${canWrite ? "" : "disabled"}>Add Stock Purchase</button>
            </form>
            <form id="invAdjForm" class="hidden">
              <label>Item *</label><select id="adjItem" ${canWrite ? "" : "disabled"}>${items.map((i) => `<option value="${core.safe(i.id)}">${core.safe(i.name)} (Current: ${i.current_stock} ${core.safe(i.unit)})</option>`).join("")}</select>
              <div class="grid-2">
                <div><label>Quantity Delta (+ or -) *</label><input id="adjDelta" type="number" step="0.01" required placeholder="-50 or +100" ${canWrite ? "" : "disabled"}></div>
                <div><label>Type</label><select id="adjType" ${canWrite ? "" : "disabled"}><option value="MANUAL_ADJUSTMENT">Manual Adjustment</option><option value="WASTAGE">Wastage / Spoilage</option><option value="CONSUMPTION">Counter Usage</option><option value="RETURN">Return</option></select></div>
              </div>
              <label>Mandatory Reason *</label><input id="adjReason" type="text" required minlength="3" placeholder="e.g. Physical count verification or paper jam spoilage" ${canWrite ? "" : "disabled"}>
              <button type="submit" class="btn small" style="margin-top:12px" ${canWrite ? "" : "disabled"}>Apply Stock Adjustment</button>
            </form>
          ` : '<div class="quick-note">Create an inventory item on the left first to record purchases or adjustments.</div>'}
        </div>
      </div>

      <div class="overview-card" style="margin-bottom:18px">
        <h3>Stock Catalogue (${items.length})</h3>
        <div class="table-wrap" style="margin-top:12px">
          <table class="data-table">
            <thead><tr><th>SKU</th><th>Item</th><th>Category</th><th>Stock</th><th>Threshold</th><th>Unit Cost</th><th>Action</th></tr></thead>
            <tbody>
              ${items.map((it) => {
                const isLow = it.is_active && Number(it.current_stock) <= Number(it.reorder_threshold);
                return `
                  <tr>
                    <td><strong>${core.safe(it.sku)}</strong></td>
                    <td>${core.safe(it.name)} ${isLow ? '<span class="tag tag-danger">LOW STOCK</span>' : ""}</td>
                    <td>${core.safe(it.category)}</td>
                    <td><strong>${it.current_stock}</strong> ${core.safe(it.unit)}</td>
                    <td>${it.reorder_threshold} ${core.safe(it.unit)}</td>
                    <td>${it.unit_cost != null ? core.money(it.unit_cost) : "Not set"}</td>
                    <td><button type="button" class="btn secondary small" data-edit-inv="${core.safe(it.id)}" ${canWrite ? "" : "disabled"}>Edit</button></td>
                  </tr>
                `;
              }).join("") || '<tr><td colspan="7" class="empty">No inventory items configured yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-2">
        <div class="overview-card">
          <h3>Stock Transaction Ledger (${txs.length})</h3>
          <div class="quick-list" style="margin-top:10px">
            ${txs.slice(0, 12).map((t) => `<div class="quick-row"><span><strong>${core.safe(t.item?.name || "Item")}</strong> (${core.safe(t.tx_type)})<br><small class="muted">${core.safe(t.reason)} · ${core.safe(core.dateText(t.created_at))}</small></span><strong>${Number(t.quantity_delta) > 0 ? "+" : ""}${t.quantity_delta} (→ ${t.stock_after})</strong></div>`).join("") || '<p class="muted">No inventory movements yet.</p>'}
          </div>
        </div>
        <div class="overview-card">
          <h3>Print Consumption Rules (${rules.length})</h3>
          <p class="muted">Opt-in automatic sheet deduction when orders reach PRINTING/COMPLETED. Never touches past orders.</p>
          ${items.length && canWrite ? `
            <form id="invRuleForm" style="margin-top:10px">
              <div class="grid-2">
                <div><label>Rule Key</label><input id="ruleKey" type="text" value="a4-sheet-default" required></div>
                <div><label>Stock Item</label><select id="ruleItem">${items.map((i) => `<option value="${core.safe(i.id)}">${core.safe(i.name)}</option>`).join("")}</select></div>
              </div>
              <div class="grid-2">
                <div><label>Mode</label><select id="ruleMode"><option value="any">Any</option><option value="bw">B&amp;W</option><option value="colour">Colour</option></select></div>
                <div><label>Units / Physical Sheet</label><input id="ruleUnits" type="number" step="0.01" min="0.01" value="1" required></div>
              </div>
              <button type="submit" class="btn secondary small" style="margin-top:10px">Save Consumption Rule</button>
            </form>
          ` : ""}
          <div class="quick-list" style="margin-top:10px">${rules.map((r) => `<div class="quick-row"><span>${core.safe(r.rule_key)} (${core.safe(r.print_mode)})</span><strong>${r.units_per_sheet} × ${core.safe(r.item?.unit || "unit")}</strong></div>`).join("") || '<p class="muted">No consumption rules active.</p>'}</div>
        </div>
      </div>
    `;

    core.$("invModePurBtn")?.addEventListener("click", () => {
      core.$("invModePurBtn").classList.add("active");
      core.$("invModeAdjBtn").classList.remove("active");
      core.$("invPurForm")?.classList.remove("hidden");
      core.$("invAdjForm")?.classList.add("hidden");
    });
    core.$("invModeAdjBtn")?.addEventListener("click", () => {
      core.$("invModeAdjBtn").classList.add("active");
      core.$("invModePurBtn").classList.remove("active");
      core.$("invAdjForm")?.classList.remove("hidden");
      core.$("invPurForm")?.classList.add("hidden");
    });

    el.querySelectorAll("[data-edit-inv]").forEach((b) => b.addEventListener("click", () => {
      const it = items.find((x) => x.id === b.dataset.editInv);
      if (!it) return;
      core.$("invEditId").value = it.id;
      core.$("invSku").value = it.sku;
      core.$("invCat").value = it.category;
      core.$("invName").value = it.name;
      core.$("invUnit").value = it.unit;
      core.$("invGsm").value = it.gsm || "";
      core.$("invThresh").value = it.reorder_threshold;
      core.$("invCost").value = it.unit_cost != null ? it.unit_cost : "";
    }));

    core.$("invItemForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await core.callFn("inventory-ops", {
          action: "save_item",
          id: core.$("invEditId").value || undefined,
          sku: core.$("invSku").value.trim(),
          category: core.$("invCat").value,
          name: core.$("invName").value.trim(),
          unit: core.$("invUnit").value.trim(),
          gsm: core.$("invGsm").value.trim(),
          reorder_threshold: Number(core.$("invThresh").value || 0),
          unit_cost: core.$("invCost").value === "" ? null : Number(core.$("invCost").value),
        });
        core.notify("Inventory item saved.");
        e.target.reset();
        core.$("invEditId").value = "";
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });

    core.$("invPurForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await core.callFn("inventory-ops", {
          action: "record_purchase",
          item_id: core.$("purItem").value,
          supplier_id: core.$("purSup").value || null,
          invoice_no: core.$("purInv").value.trim(),
          quantity: Number(core.$("purQty").value),
          unit_cost: Number(core.$("purCost").value),
        });
        core.notify("Stock purchase recorded.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });

    core.$("invAdjForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await core.callFn("inventory-ops", {
          action: "adjust_stock",
          item_id: core.$("adjItem").value,
          quantity_delta: Number(core.$("adjDelta").value),
          tx_type: core.$("adjType").value,
          reason: core.$("adjReason").value.trim(),
        });
        core.notify("Stock adjusted and audited.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });

    core.$("invRuleForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await core.callFn("inventory-ops", {
          action: "save_consumption_rule",
          rule_key: core.$("ruleKey").value.trim(),
          item_id: core.$("ruleItem").value,
          print_mode: core.$("ruleMode").value,
          print_sides: "any",
          units_per_sheet: Number(core.$("ruleUnits").value),
        });
        core.notify("Consumption rule saved.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });
  }

  // ---------------- SUPPLIERS ----------------
  function renderSuppliers() {
    const core = C();
    const el = core.$("view-suppliers");
    if (!el) return;
    const inv = core.store.inventory || { suppliers: [], purchases: [] };
    const suppliers = inv.suppliers || [];
    const purchases = inv.purchases || [];
    const canWrite = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER"]);

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">PROCUREMENT VENDORS</div>
          <h2>Suppliers Directory</h2>
          <p>Manage paper mills, toner distributors, and maintenance vendors for purchase tracking.</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="overview-card">
          <h3>Add / Edit Supplier</h3>
          <form id="supForm">
            <input id="supEditId" type="hidden">
            <label>Supplier Name *</label><input id="supName" type="text" required ${canWrite ? "" : "disabled"}>
            <div class="grid-2">
              <div><label>Contact Person</label><input id="supContact" type="text" ${canWrite ? "" : "disabled"}></div>
              <div><label>Phone</label><input id="supPhone" type="tel" ${canWrite ? "" : "disabled"}></div>
            </div>
            <div class="grid-2">
              <div><label>Email</label><input id="supEmail" type="email" ${canWrite ? "" : "disabled"}></div>
              <div><label>GSTIN (optional)</label><input id="supGst" type="text" ${canWrite ? "" : "disabled"}></div>
            </div>
            <label>Address</label><input id="supAddr" type="text" ${canWrite ? "" : "disabled"}>
            <button type="submit" class="btn small" style="margin-top:12px" ${canWrite ? "" : "disabled"}>Save Supplier</button>
          </form>
        </div>

        <div class="overview-card">
          <h3>Suppliers (${suppliers.length})</h3>
          <div class="orders" style="margin-top:12px">
            ${suppliers.length ? suppliers.map((s) => {
              const pList = purchases.filter((p) => p.supplier_id === s.id);
              const total = pList.reduce((acc, p) => acc + Number(p.total_cost || 0), 0);
              return `
                <div class="order">
                  <div class="order-top">
                    <div>
                      <div class="order-id">${core.safe(s.name)}</div>
                      <div class="muted">${core.safe(s.contact_person || "—")} · ${core.safe(s.phone || "No phone")} ${s.gst_number ? `· GSTIN ${core.safe(s.gst_number)}` : ""}</div>
                    </div>
                    <button type="button" class="btn secondary small" data-edit-sup="${core.safe(s.id)}" ${canWrite ? "" : "disabled"}>Edit</button>
                  </div>
                  <div class="muted" style="margin-top:6px">${pList.length} purchase(s) recorded (${core.money(total)})</div>
                </div>
              `;
            }).join("") : '<p class="empty">No suppliers added yet.</p>'}
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-edit-sup]").forEach((b) => b.addEventListener("click", () => {
      const s = suppliers.find((x) => x.id === b.dataset.editSup);
      if (!s) return;
      core.$("supEditId").value = s.id;
      core.$("supName").value = s.name;
      core.$("supContact").value = s.contact_person || "";
      core.$("supPhone").value = s.phone || "";
      core.$("supEmail").value = s.email || "";
      core.$("supGst").value = s.gst_number || "";
      core.$("supAddr").value = s.address || "";
    }));

    core.$("supForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await core.callFn("inventory-ops", {
          action: "save_supplier",
          id: core.$("supEditId").value || undefined,
          name: core.$("supName").value.trim(),
          contact_person: core.$("supContact").value.trim(),
          phone: core.$("supPhone").value.trim(),
          email: core.$("supEmail").value.trim(),
          gst_number: core.$("supGst").value.trim(),
          address: core.$("supAddr").value.trim(),
        });
        core.notify("Supplier saved.");
        e.target.reset();
        core.$("supEditId").value = "";
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });
  }

  // ---------------- ANALYTICS ----------------
  function renderAnalytics() {
    const core = C();
    const el = core.$("view-analytics");
    if (!el) return;
    const nonCancelled = core.store.orders.filter((o) => o.status !== "CANCELLED" && !o.archived_at);
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const iso = core.istDay(new Date(Date.now() - i * 86400000).toISOString());
      const dOrders = nonCancelled.filter((o) => core.istDay(o.created_at) === iso);
      const rev = dOrders.filter((o) => o.payment_status === "PAID").reduce((s, o) => s + Number(o.amount_paid ?? o.estimated_total ?? 0), 0);
      days.push({ label: iso.slice(5), value: rev, display: rev ? `₹${rev}` : "₹0", tooltip: `${iso}: ${dOrders.length} orders, ₹${rev}` });
    }

    const enqCats = {};
    core.store.enquiries.forEach((e) => { const k = e.service_type || "General"; enqCats[k] = (enqCats[k] || 0) + 1; });
    const segCounts = {};
    core.store.customers.forEach((c) => { const k = c.segment || "REGULAR"; segCounts[k] = (segCounts[k] || 0) + 1; });
    const empCounts = {};
    nonCancelled.forEach((o) => { if (o.assigned_to) { const n = core.staffNameById(o.assigned_to); empCounts[n] = (empCounts[n] || 0) + 1; } });

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">BUSINESS INTELLIGENCE</div>
          <h2>Analytics &amp; Trends</h2>
          <p>Live charts generated exclusively from PostgreSQL orders, customers, enquiries, and expenses.</p>
        </div>
      </div>

      <div class="overview-card" style="margin-bottom:18px">
        <div class="section-heading"><div><h3>14-Day Verified Revenue Trend (IST)</h3><p>Verified PAID print orders over last 14 days</p></div></div>
        <div class="chart" id="ana14Chart"></div>
      </div>

      <div class="grid-2">
        <div class="overview-card">
          <h3>Enquiry Demand by Service Category</h3>
          <div id="anaEnqDist" style="margin-top:12px"></div>
        </div>
        <div class="overview-card">
          <h3>Customer Segments &amp; Verification</h3>
          <div id="anaSegDist" style="margin-top:12px"></div>
          <div class="quick-note">${core.store.customers.filter((c) => c.phone_verified_at).length} of ${core.store.customers.length} customers have verified mobile numbers.</div>
        </div>
      </div>

      <div class="overview-card" style="margin-top:18px">
        <h3>Employee Order Workload</h3>
        <div id="anaEmpDist" style="margin-top:12px"></div>
      </div>
    `;

    core.renderBarChart("ana14Chart", days);
    core.renderProgressList("anaEnqDist", Object.entries(enqCats).map(([label, value]) => ({ label, value })), (v) => `${v} enquiries`);
    core.renderProgressList("anaSegDist", Object.entries(segCounts).map(([label, value]) => ({ label, value })), (v) => `${v} customers`);
    core.renderProgressList("anaEmpDist", Object.entries(empCounts).map(([label, value]) => ({ label, value })), (v) => `${v} assigned orders`);
  }

  // ---------------- REPORTS ----------------
  function renderReports() {
    const core = C();
    const el = core.$("view-reports");
    if (!el) return;
    if (!el.querySelector("#repApplyBtn")) {
      el.innerHTML = `
        <div class="toolbar">
          <div>
            <div class="eyebrow">DATE-FILTERED EXPORTS</div>
            <h2>Business Reports</h2>
            <p>Filtered IST reports with Excel-compatible CSV download and printable statements.</p>
          </div>
        </div>
        <div class="overview-card" style="margin-bottom:18px">
          <div class="filters">
            <div><label style="margin-top:0">From (IST)</label><input id="repFrom" type="date" value="${core.safe(core.store.reportFilter.from)}"></div>
            <div><label style="margin-top:0">To (IST)</label><input id="repTo" type="date" value="${core.safe(core.store.reportFilter.to)}"></div>
            <button type="button" class="btn small" id="repApplyBtn">Apply Range</button>
            <button type="button" class="btn secondary small" id="repTodayBtn">Today</button>
            <button type="button" class="btn secondary small" id="repWeekBtn">7 Days</button>
            <button type="button" class="btn secondary small" id="repResetBtn">All Time</button>
            <button type="button" class="btn small" id="repExportCsvBtn">⬇ Export Filtered CSV</button>
            <button type="button" class="btn secondary small" id="repPrintBtn">🖨 Print Report</button>
          </div>
        </div>
        <div class="stats" id="repStats"></div>
        <div class="overview-card">
          <h3>Daily IST Rollup</h3>
          <div class="table-wrap" style="margin-top:12px">
            <table class="data-table"><thead><tr><th>IST Date</th><th>Orders</th><th>Verified Paid</th><th>Total Sheets</th></tr></thead><tbody id="repDailyBody"></tbody></table>
          </div>
        </div>
      `;
      core.$("repApplyBtn").addEventListener("click", () => {
        core.store.reportFilter.from = core.$("repFrom").value;
        core.store.reportFilter.to = core.$("repTo").value;
        renderReports();
      });
      core.$("repTodayBtn").addEventListener("click", () => {
        const t = core.istDay();
        core.store.reportFilter = { from: t, to: t };
        core.$("repFrom").value = t; core.$("repTo").value = t;
        renderReports();
      });
      core.$("repWeekBtn").addEventListener("click", () => {
        const w = core.istDay(new Date(Date.now() - 6 * 86400000).toISOString());
        const t = core.istDay();
        core.store.reportFilter = { from: w, to: t };
        core.$("repFrom").value = w; core.$("repTo").value = t;
        renderReports();
      });
      core.$("repResetBtn").addEventListener("click", () => {
        core.store.reportFilter = { from: "", to: "" };
        core.$("repFrom").value = ""; core.$("repTo").value = "";
        renderReports();
      });
      core.$("repExportCsvBtn").addEventListener("click", () => exportFilteredReportCsv());
      core.$("repPrintBtn").addEventListener("click", () => printFilteredReport());
    }

    const rows = getFilteredReportOrders();
    const paid = rows.filter((o) => o.payment_status === "PAID").reduce((s, o) => s + Number(o.amount_paid ?? o.estimated_total ?? 0), 0);
    const bw = rows.filter((o) => o.print_mode === "bw").length;
    const col = rows.filter((o) => o.print_mode === "colour").length;

    core.$("repStats").innerHTML = `
      <div class="stat"><div class="stat-icon">▤</div><span>Filtered Orders</span><strong>${rows.length}</strong><small>Non-cancelled, non-archived</small></div>
      <div class="stat"><div class="stat-icon">₹</div><span>Verified Collected</span><strong>${core.money(paid)}</strong><small>PAID orders in range</small></div>
      <div class="stat"><div class="stat-icon">◐</div><span>B&amp;W Orders</span><strong>${bw}</strong><small>${rows.reduce((s, o) => s + (o.print_mode === "bw" ? Number(o.total_sheets || 0) : 0), 0)} sheets</small></div>
      <div class="stat"><div class="stat-icon">◈</div><span>Colour Orders</span><strong>${col}</strong><small>${rows.reduce((s, o) => s + (o.print_mode === "colour" ? Number(o.total_sheets || 0) : 0), 0)} sheets</small></div>
    `;

    const byDay = {};
    rows.forEach((o) => {
      const k = core.istDay(o.created_at);
      if (!byDay[k]) byDay[k] = { count: 0, paid: 0, sheets: 0 };
      byDay[k].count++;
      if (o.payment_status === "PAID") byDay[k].paid += Number(o.amount_paid ?? o.estimated_total ?? 0);
      byDay[k].sheets += Number(o.total_sheets || 0);
    });
    const keys = Object.keys(byDay).sort().reverse();
    core.$("repDailyBody").innerHTML = keys.length ? keys.map((k) => `
      <tr><td>${core.safe(k)}</td><td>${byDay[k].count}</td><td>${core.money(byDay[k].paid)}</td><td>${byDay[k].sheets}</td></tr>
    `).join("") : '<tr><td colspan="4" class="empty">No orders in selected date range.</td></tr>';
  }

  function getFilteredReportOrders() {
    const core = C();
    const { from, to } = core.store.reportFilter;
    return core.store.orders.filter((o) => {
      if (o.archived_at || o.status === "CANCELLED") return false;
      const day = core.istDay(o.created_at);
      if (from && day < from) return false;
      if (to && day > to) return false;
      return true;
    });
  }

  function exportFilteredReportCsv() {
    const core = C();
    const rows = getFilteredReportOrders();
    const headers = ["OrderNumber", "IST_Date", "Customer", "Phone", "Mode", "Sides", "Sheets", "Amount_INR", "PaymentStatus", "OrderStatus"];
    const lines = [headers.join(",")];
    rows.forEach((o) => {
      lines.push([
        o.order_number,
        core.istDay(o.created_at),
        o.customer_name,
        o.customer_phone,
        o.print_mode,
        o.print_sides,
        o.total_sheets,
        o.amount_paid ?? o.estimated_total,
        o.payment_status,
        o.status,
      ].map(core.csvCell).join(","));
    });
    const { from, to } = core.store.reportFilter;
    core.downloadCsv(`gurukrupa-report-${from || "all"}-to-${to || "today"}.csv`, lines.join("\n"));
  }

  function printFilteredReport() {
    const core = C();
    const rows = getFilteredReportOrders();
    const paid = rows.filter((o) => o.payment_status === "PAID").reduce((s, o) => s + Number(o.amount_paid ?? o.estimated_total ?? 0), 0);
    const { from, to } = core.store.reportFilter;
    const tableRows = rows.slice(0, 120).map((o) => `<tr><td>${core.safe(o.order_number)}</td><td>${core.safe(core.istDay(o.created_at))}</td><td>${core.safe(o.customer_name)}</td><td>${core.safe(o.status)}</td><td>${core.safe(o.payment_status)}</td><td>${core.safe(core.money(o.amount_paid ?? o.estimated_total))}</td></tr>`).join("");
    core.openPrintableDocument("Business Orders Report", `Range: ${from || "All"} to ${to || "Today"}`, `
      <div class="grid">
        <div class="kpi"><span>Matching Orders</span><strong>${rows.length}</strong></div>
        <div class="kpi"><span>Verified Collected</span><strong>${core.safe(core.money(paid))}</strong></div>
        <div class="kpi"><span>Total Sheets</span><strong>${rows.reduce((s, o) => s + Number(o.total_sheets || 0), 0)}</strong></div>
      </div>
      <table><thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Status</th><th>Payment</th><th>Amount</th></tr></thead><tbody>${tableRows}</tbody></table>
    `);
  }

  // ---------------- AUTOMATIONS ----------------
  function renderAutomations() {
    const core = C();
    const el = core.$("view-automations");
    if (!el) return;
    const { rules = [], runs = [] } = core.store.automations || {};
    const canToggle = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER"]);
    const canRun = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER", "SUPPORT_ADMIN"]);

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">INTELLIGENT MONITORING RULES</div>
          <h2>Automation Engine</h2>
          <p>Run dry-run previews, configure schedule/conditions, pause/enable rules, and inspect deduplicated execution history.</p>
        </div>
        <button type="button" class="btn secondary small" id="autoReloadBtn">↻ Reload Rules</button>
      </div>

      <div class="orders" style="margin-bottom:18px">
        ${rules.length ? rules.map((r) => `
          <div class="order">
            <div class="order-top">
              <div>
                <div class="order-id">${core.safe(r.name?.en || r.rule_key)} <span class="tag">${core.safe(r.trigger_type)}</span></div>
                <div class="muted">${core.safe(r.description?.en || "")}</div>
                <div class="muted" style="margin-top:4px">Last run: ${r.last_run_at ? core.safe(core.dateText(r.last_run_at)) : "Never"} · ${core.safe(r.last_summary || "Not run yet")}</div>
              </div>
              ${core.formatStatusBadge(r.is_enabled ? "ACTIVE" : "SUSPENDED")}
            </div>
            <div class="order-bottom">
              <div class="status-actions">
                <span class="tag">Conditions: ${core.safe(JSON.stringify(r.conditions || {}))}</span>
              </div>
              <div class="status-actions">
                <button type="button" class="btn secondary small" data-auto-dry="${core.safe(r.rule_key)}" ${canRun ? "" : "disabled"}>Dry Run Preview</button>
                <button type="button" class="btn small" data-auto-run="${core.safe(r.rule_key)}" ${canRun && r.is_enabled ? "" : "disabled"}>Run Live Check</button>
                <button type="button" class="btn ${r.is_enabled ? "danger" : "secondary"} small" data-auto-tog="${core.safe(r.rule_key)}" data-cur="${r.is_enabled ? "1" : ""}" ${canToggle ? "" : "disabled"}>${r.is_enabled ? "Pause" : "Enable"}</button>
              </div>
            </div>
          </div>
        `).join("") : '<p class="empty">No automation rules found.</p>'}
      </div>

      <div class="overview-card">
        <h3>Recent Automation Runs (${runs.length})</h3>
        <div class="table-wrap" style="margin-top:12px">
          <table class="data-table">
            <thead><tr><th>Time (IST)</th><th>Rule</th><th>Status</th><th>Summary</th></tr></thead>
            <tbody>
              ${runs.map((run) => `
                <tr><td>${core.safe(core.dateText(run.created_at))}</td><td><strong>${core.safe(run.rule_key)}</strong></td><td>${core.formatStatusBadge(run.status)}</td><td>${core.safe(run.summary)}</td></tr>
              `).join("") || '<tr><td colspan="4" class="empty">No runs logged yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    core.$("autoReloadBtn")?.addEventListener("click", () => window.GKXAdminApp?.refreshAll(true));
    el.querySelectorAll("[data-auto-dry]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        const res = await core.callFn("ai-automation-runner", { action: "run", rule_key: b.dataset.autoDry, dry_run: true });
        core.notify(res.summary || "Dry run completed.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));
    el.querySelectorAll("[data-auto-run]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        const res = await core.callFn("ai-automation-runner", { action: "run", rule_key: b.dataset.autoRun, dry_run: false });
        core.notify(res.summary || "Automation run completed.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));
    el.querySelectorAll("[data-auto-tog]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await core.callFn("ai-automation-runner", { action: "toggle", rule_key: b.dataset.autoTog, is_enabled: !b.dataset.cur });
        core.notify("Automation rule updated.");
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));
  }

  // ---------------- NOTIFICATIONS ----------------
  function renderNotifications() {
    const core = C();
    const el = core.$("view-notifications");
    if (!el) return;
    const chFilter = core.$("notifChFilter")?.value || "ALL";
    const rows = core.store.notificationLogs.filter((n) => chFilter === "ALL" || n.channel === chFilter);
    const canRetry = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR", "MANAGER", "ORDER_MANAGER"]);

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">COMMUNICATION HUB</div>
          <h2>Notifications &amp; Delivery Status</h2>
          <p>In-app notifications are active. External WhatsApp, Email, and Web Push channels report honest provider status without false delivery claims.</p>
        </div>
        <select id="notifChFilter" style="max-width:190px">
          <option value="ALL" ${chFilter === "ALL" ? "selected" : ""}>All channels</option>
          <option value="in_app" ${chFilter === "in_app" ? "selected" : ""}>In-App</option>
          <option value="whatsapp" ${chFilter === "whatsapp" ? "selected" : ""}>WhatsApp</option>
          <option value="email" ${chFilter === "email" ? "selected" : ""}>Email</option>
          <option value="web_push" ${chFilter === "web_push" ? "selected" : ""}>Web Push</option>
        </select>
      </div>

      <div class="quick-note" style="margin-bottom:16px">
        <strong>Channel Configuration Status:</strong> In-App Dashboard Alerts: <strong>Active</strong> · WhatsApp Cloud API: requires <code>WHATSAPP_CLOUD_TOKEN</code> + <code>WHATSAPP_PHONE_NUMBER_ID</code> · Email: requires <code>RESEND_API_KEY</code> · Web Push: requires <code>VAPID_PUBLIC_KEY</code> + <code>VAPID_PRIVATE_KEY</code> in Supabase Secrets.
      </div>

      <div class="overview-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>When</th><th>Event</th><th>Channel</th><th>Recipient</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${rows.map((n) => `
                <tr>
                  <td>${core.safe(core.dateText(n.created_at))}</td>
                  <td><strong>${core.safe(n.event_type)}</strong></td>
                  <td>${core.safe(n.channel)}</td>
                  <td>${core.safe(n.recipient || "—")}</td>
                  <td>${core.formatStatusBadge(n.status)}${n.error_message ? `<br><small class="muted">${core.safe(n.error_message)}</small>` : ""}</td>
                  <td>${n.status === "FAILED" && n.retry_count < 3 && canRetry ? `<button type="button" class="btn secondary small" data-retry-notif="${core.safe(n.id)}">Retry</button>` : "—"}</td>
                </tr>
              `).join("") || '<tr><td colspan="6" class="empty">No notifications logged yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    core.$("notifChFilter")?.addEventListener("change", renderNotifications);
    el.querySelectorAll("[data-retry-notif]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        const res = await core.callFn("send-notification", { retry_log_id: b.dataset.retryNotif });
        core.notify(`Retry result: ${res.status}`);
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); b.disabled = false; }
    }));
  }

  // ---------------- SECURITY & AUDIT ----------------
  function renderSecurity() {
    const core = C();
    const el = core.$("view-security");
    if (!el) return;

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">RLS, RBAC &amp; AUDIT TRAIL</div>
          <h2>Security &amp; Audit Centre</h2>
          <p>Server-side authorization boundaries, security event log, admin actions, and AI tool audits.</p>
        </div>
      </div>

      <div class="overview-card" style="margin-bottom:18px">
        <h3>Security Events (${core.store.securityEvents.length})</h3>
        <div class="table-wrap" style="margin-top:10px">
          <table class="data-table">
            <thead><tr><th>When</th><th>Event Type</th><th>Severity</th><th>Resource</th><th>Details</th></tr></thead>
            <tbody>
              ${core.store.securityEvents.map((e) => `
                <tr><td>${core.safe(core.dateText(e.created_at))}</td><td><strong>${core.safe(e.event_type)}</strong></td><td>${core.formatStatusBadge(e.severity)}</td><td>${core.safe(e.target_resource || "—")}</td><td><small class="muted">${core.safe(JSON.stringify(e.details || {}))}</small></td></tr>
              `).join("") || '<tr><td colspan="5" class="empty">No security alerts logged.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <div class="overview-card">
        <h3>Admin Activity Audit Trail (${core.store.auditLogs.length})</h3>
        <div class="table-wrap" style="margin-top:10px">
          <table class="data-table">
            <thead><tr><th>When</th><th>Staff</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
            <tbody>
              ${core.store.auditLogs.map((l) => `
                <tr><td>${core.safe(core.dateText(l.created_at))}</td><td>${core.safe(core.staffNameById(l.user_id))}</td><td><strong>${core.safe(l.action)}</strong></td><td>${core.safe(l.entity_type)}:${core.safe(String(l.entity_id || "").slice(0, 14))}</td><td><small class="muted">${core.safe(JSON.stringify(l.details || {}))}</small></td></tr>
              `).join("") || '<tr><td colspan="5" class="empty">No audit logs found.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ---------------- SETTINGS & BRANCHES & RETENTION ----------------
  function renderSettings() {
    const core = C();
    const el = core.$("view-settings");
    if (!el) return;
    const isOwner = core.hasAnyRole(["OWNER", "SUPER_ADMIN"]);
    const canRet = core.hasAnyRole(["OWNER", "SUPER_ADMIN", "ADMINISTRATOR"]);

    el.innerHTML = `
      <div class="toolbar">
        <div>
          <div class="eyebrow">PLATFORM CONFIGURATION &amp; MULTI-BRANCH READINESS</div>
          <h2>Settings &amp; Document Retention</h2>
          <p>Manage store branches, verify external integration dependencies, and preview 7-day document retention cleanup.</p>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px">
        <div class="overview-card">
          <h3>Store Branches (${core.store.branches.length})</h3>
          <p class="muted">Architecture supports multi-branch expansion without mixing branch records.</p>
          <div class="orders" style="margin:12px 0">
            ${core.store.branches.map((b) => `
              <div class="order">
                <div class="order-top">
                  <div><div class="order-id">${core.safe(b.name)}</div><div class="muted">Code: ${core.safe(b.code)} · ${core.safe(b.address || "")} · TZ: ${core.safe(b.timezone)}</div></div>
                  <span class="tag">${b.is_default ? "Primary Store" : (b.is_active ? "Active" : "Inactive")}</span>
                </div>
              </div>
            `).join("")}
          </div>
          ${isOwner ? `
            <form id="branchForm">
              <div class="grid-2">
                <div><label>Branch Code</label><input id="brCode" type="text" placeholder="JALNA-B2" required></div>
                <div><label>Phone</label><input id="brPhone" type="tel" placeholder="10-digit phone"></div>
              </div>
              <label>Branch Name</label><input id="brName" type="text" required placeholder="Branch display name">
              <label>Address</label><input id="brAddr" type="text">
              <button type="submit" class="btn secondary small" style="margin-top:10px">Add Branch</button>
            </form>
          ` : '<div class="quick-note">Only Shop Owner can add additional store branches.</div>'}
        </div>

        <div class="overview-card">
          <h3>7-Day Completed Document Retention</h3>
          <p class="muted">Checks completed print orders older than 7 days whose files have no active order references. Always run Dry Run first.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0">
            <button type="button" class="btn secondary small" id="setRetDryBtn" ${canRet ? "" : "disabled"}>Run Dry-Run Preview</button>
            <button type="button" class="btn danger small" id="setRetRunBtn" ${canRet ? "" : "disabled"}>Run Live Cleanup Now</button>
          </div>
          <div id="setRetMsg" class="muted" style="margin-bottom:10px"></div>
          <div class="quick-list">
            ${core.store.retentionLogs.slice(0, 8).map((r) => `<div class="quick-row"><span>${core.safe(core.dateText(r.run_at))} · ${r.dry_run ? "DRY RUN" : "LIVE"}</span><strong>${r.files_deleted} deleted (${r.orders_checked} checked)</strong></div>`).join("") || '<p class="muted">No retention runs recorded.</p>'}
          </div>
        </div>
      </div>

      <div class="overview-card">
        <h3>Integration &amp; External Service Status</h3>
        <div class="quick-list" style="margin-top:10px">
          <div class="quick-row"><span>Supabase PostgreSQL + RLS + Edge Functions</span><strong style="color:var(--green)">✓ Active (fnsueklwnlndbismlwda)</strong></div>
          <div class="quick-row"><span>Gurukrupa 5.1/6.0 PWA (Manifest + Safe Network-Only Admin Guard)</span><strong style="color:var(--green)">✓ Active</strong></div>
          <div class="quick-row"><span>Google Gemini AI (Owner &amp; Customer Assistants)</span><strong style="color:var(--green)">Configured via Server Secret (verify in AI tab)</strong></div>
          <div class="quick-row"><span>WhatsApp Cloud API OTP &amp; Alerts</span><strong style="color:var(--gold)">Requires WHATSAPP_CLOUD_TOKEN &amp; WHATSAPP_PHONE_NUMBER_ID</strong></div>
          <div class="quick-row"><span>Automated Email Alerts</span><strong style="color:var(--gold)">Requires RESEND_API_KEY</strong></div>
          <div class="quick-row"><span>Web Push Notifications</span><strong style="color:var(--gold)">Schema &amp; Opt-In Ready · Requires VAPID Keys</strong></div>
          <div class="quick-row"><span>Auth Leaked Password Protection</span><strong class="muted">Unavailable on Supabase Free Plan</strong></div>
        </div>
      </div>
    `;

    core.$("branchForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await core.callFn("admin-ops", {
          action: "save_branch",
          code: core.$("brCode").value.trim(),
          name: core.$("brName").value.trim(),
          phone: core.$("brPhone").value.trim(),
          address: core.$("brAddr").value.trim(),
        });
        core.notify("Branch added cleanly.");
        e.target.reset();
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { core.notify(err.message, true); }
    });

    const execRetention = async (dryRun) => {
      if (!dryRun && !confirm("Delete source print files for completed orders older than 7 days? Payment receipts & metadata remain untouched.")) return;
      const msg = core.$("setRetMsg");
      if (msg) msg.textContent = dryRun ? "Running dry-run preview…" : "Executing cleanup…";
      try {
        const res = await core.callFn("cleanup-completed-documents", { dry_run: dryRun });
        if (msg) msg.textContent = `${dryRun ? "[Dry Run]" : "[Live]"} Checked ${res.orders_checked ?? 0} order(s); ${res.files_deleted ?? 0} file(s) deleted; ${res.files_skipped_active_ref ?? 0} skipped.`;
        await window.GKXAdminApp?.refreshAll(true);
      } catch (err) { if (msg) msg.textContent = err.message; }
    };
    core.$("setRetDryBtn")?.addEventListener("click", () => execRetention(true));
    core.$("setRetRunBtn")?.addEventListener("click", () => execRetention(false));
  }

  window.GKXAdminErp = {
    renderFinance,
    renderExpenses,
    renderInventory,
    renderSuppliers,
    renderAnalytics,
    renderReports,
    renderAutomations,
    renderNotifications,
    renderSecurity,
    renderSettings,
  };
})();
