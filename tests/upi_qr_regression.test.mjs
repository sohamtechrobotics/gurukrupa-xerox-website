import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, "..");
const upi = require(path.join(ROOT, "upi-qr.js"));

function loadSiteConfig() {
  const ctx = { window: {} };
  ctx.globalThis = ctx;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "config.js"), "utf8"), ctx);
  return ctx.window.GURUKRUPA_CONFIG;
}

test("config.js provides verified business UPI configuration matching PhonePe QR", () => {
  const cfg = loadSiteConfig();
  assert.equal(cfg.upi.pa, "Q40882243@ybl");
  assert.equal(cfg.upi.pn, "Gurukrupa Xerox");
  assert.equal(cfg.upi.cu, "INR");

  const resolved = upi.getMerchantConfig(cfg.upi);
  assert.equal(resolved.configured, true);
  assert.equal(resolved.pa, "Q40882243@ybl");
});

test("formatUpiAmount handles small, whole, and decimal INR amounts strictly", () => {
  assert.equal(upi.formatUpiAmount(1), "1");
  assert.equal(upi.formatUpiAmount(50), "50");
  assert.equal(upi.formatUpiAmount(125), "125");
  assert.equal(upi.formatUpiAmount(347.5), "347.50");
  assert.equal(upi.formatUpiAmount(1000), "1000");

  for (const invalid of [0, -5, NaN, Infinity, "", null, undefined, false, 100001]) {
    assert.throws(() => upi.formatUpiAmount(invalid));
  }
});

test("buildUpiPaymentUri builds exact properly URL-encoded NPCI UPI URI", () => {
  const cfg = loadSiteConfig();
  const uri = upi.buildUpiPaymentUri({
    merchant: cfg.upi,
    amount: 347.5,
    reference: "GKX-20261221-A1B2C3",
  });

  assert.equal(
    uri,
    "upi://pay?pa=Q40882243%40ybl&pn=Gurukrupa%20Xerox&am=347.50&cu=INR&tn=GKX-20261221-A1B2C3",
  );
  assert.ok(!uri.includes("Gurukrupa+Xerox"), "spaces must encode as %20 for Android UPI compatibility");

  const decoded = new URL(uri);
  assert.equal(decoded.protocol, "upi:");
  assert.equal(decoded.searchParams.get("pa"), "Q40882243@ybl");
  assert.equal(decoded.searchParams.get("pn"), "Gurukrupa Xerox");
  assert.equal(decoded.searchParams.get("am"), "347.50");
  assert.equal(decoded.searchParams.get("cu"), "INR");
  assert.equal(decoded.searchParams.get("tn"), "GKX-20261221-A1B2C3");
});

test("Missing or invalid merchant UPI ID fails cleanly without inventing a fallback ID", () => {
  const missing = upi.getMerchantConfig({ pa: "", pn: "Gurukrupa Xerox", cu: "INR" });
  assert.equal(missing.configured, false);
  assert.throws(() =>
    upi.buildUpiPaymentUri({ merchant: { pa: "", pn: "Gurukrupa Xerox" }, amount: 50, reference: "GKX-TEST-01" }),
  );
});

test("QR matrix and data URL generation succeed for multiple order amounts", () => {
  const cfg = loadSiteConfig();
  for (const amt of [1, 50, 125, 347.5, 1000]) {
    const uri = upi.buildUpiPaymentUri({
      merchant: cfg.upi,
      amount: amt,
      reference: `GKX-20261221-${String(amt).replace(".", "")}`,
    });
    const matrix = upi.buildQrMatrix(uri, "M");
    assert.ok(matrix.getModuleCount() >= 21);
    const dataUrl = upi.createQrDataUrl(uri, { cellSize: 4, margin: 8 });
    assert.ok(dataUrl.startsWith("data:image/"));
  }
});

test("PaymentSessionManager supersedes stale QRs on amount change, clears cancelled QRs, and prevents double submit", () => {
  const cfg = loadSiteConfig();
  const mgr = upi.createPaymentSessionManager(cfg.upi);

  assert.equal(mgr.getState().status, "IDLE");

  const s1 = mgr.syncOrderSpec({ amount: 50, specKey: "bw-single-17", isEligible: true });
  assert.equal(s1.status, "ACTIVE");
  assert.equal(s1.formattedAmount, "50");
  assert.ok(s1.uri.includes("am=50"));

  // Identical spec reuses current QR without unnecessary churn
  const s1Same = mgr.syncOrderSpec({ amount: 50, specKey: "bw-single-17", isEligible: true });
  assert.equal(s1Same.reference, s1.reference);

  // Amount / option change supersedes old QR and generates new unique reference & amount
  const s2 = mgr.syncOrderSpec({ amount: 347.5, specKey: "colour-single-35", isEligible: true });
  assert.equal(s2.status, "ACTIVE");
  assert.notEqual(s2.reference, s1.reference);
  assert.ok(s2.uri.includes("am=347.50"));
  assert.ok(s2.uri.includes(`tn=${s2.reference}`));
  assert.equal(mgr.getHistory()[0].status, "SUPERSEDED");

  // Cancelling invalidates URI and blocks premature submit
  const cancelled = mgr.cancel();
  assert.equal(cancelled.status, "CANCELLED");
  assert.equal(cancelled.uri, "");
  assert.throws(() => mgr.markSubmitted("PAY-TEST-001", 347.5));

  // Regenerating after cancel produces a fresh reference and allows clean pending submission
  const s3 = mgr.syncOrderSpec({ amount: 347.5, specKey: "colour-single-35", isEligible: true, forceNewReference: true });
  assert.equal(s3.status, "ACTIVE");
  assert.notEqual(s3.reference, s2.reference);

  const submitted = mgr.markSubmitted("PAY-20261221-0001", 347.5);
  assert.equal(submitted.status, "SUBMITTED_PENDING_VERIFICATION");
  assert.equal(mgr.getState().status, "IDLE");
  assert.throws(() => mgr.markSubmitted("PAY-DUP", 347.5), "must prevent duplicate submit on consumed QR");
});

test("print-online.html embeds non-deferred dynamic UPI QR scripts before inline lifecycle and preserves manual UTR verification", () => {
  const html = fs.readFileSync(path.join(ROOT, "print-online.html"), "utf8");
  assert.match(html, /<script src="vendor\/qrcode-generator\.js\?v=6\.2\.1"><\/script>/);
  assert.match(html, /<script src="upi-qr\.js\?v=6\.2\.1"><\/script>/);
  assert.doesNotMatch(html, /upi-qr\.js[^"]*defer/);
  assert.match(html, /id="upiQrCanvas"/);
  assert.match(html, /id="copyUpiIdBtn"/);
  assert.match(html, /id="openUpiAppBtn"/);
  assert.match(html, /id="utrReference"/);
  assert.match(html, /submit-payment-request/);
});

test("Simulated Print Online ₹75, ₹125, and ₹347.50 lifecycle replaces placeholder with drawn QR canvas", () => {
  const cfg = loadSiteConfig();
  let drawRects = 0;
  const mockCanvas = {
    width: 0,
    height: 0,
    style: {},
    getContext: () => ({
      imageSmoothingEnabled: true,
      fillStyle: "#fff",
      fillRect: () => { drawRects++; },
    }),
  };

  const mgr = upi.createPaymentSessionManager(cfg.upi);

  // Stage 1 uploaded 25 pages B&W single-sided -> ₹75
  const s75 = mgr.syncOrderSpec({ amount: 75, specKey: "bw-single-25p", isEligible: true });
  assert.equal(s75.status, "ACTIVE");
  assert.equal(s75.formattedAmount, "75");
  assert.ok(s75.uri.startsWith("upi://pay?pa=Q40882243%40ybl&pn=Gurukrupa%20Xerox&am=75&cu=INR&tn=GKX-"));

  const rendered75 = upi.renderQrToCanvas(mockCanvas, s75.uri, { size: 240, errorCorrection: "M" });
  assert.ok(rendered75.moduleCount >= 21);
  assert.ok(mockCanvas.width >= 240);
  assert.ok(drawRects > 50, "QR canvas must render black matrix modules");

  // Stage 2 updated -> ₹125 and ₹347.50 regenerate distinct QR URIs
  const s125 = mgr.syncOrderSpec({ amount: 125, specKey: "bw-double-25s", isEligible: true });
  assert.notEqual(s125.reference, s75.reference);
  assert.ok(s125.uri.includes("am=125"));

  const s347 = mgr.syncOrderSpec({ amount: 347.5, specKey: "decimal-test", isEligible: true });
  assert.notEqual(s347.reference, s125.reference);
  assert.ok(s347.uri.includes("am=347.50"));
});

test("Actual print-online.html inline scripts render visible UPI QR canvas when 25-page ₹75 document is uploaded", () => {
  const html = fs.readFileSync(path.join(ROOT, "print-online.html"), "utf8");
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length >= 4, "expected inline print-online scripts");

  const listeners = new Map();
  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (c) => set.add(c),
      remove: (c) => set.delete(c),
      contains: (c) => set.has(c),
      toggle: (c, f) => (f === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : f ? set.add(c) : set.delete(c)),
    };
  }
  function makeEl(id, extra = {}) {
    const elListeners = new Map();
    return {
      id,
      value: extra.value ?? "",
      textContent: "",
      innerHTML: "",
      href: "",
      checked: false,
      disabled: false,
      dataset: {},
      style: {},
      children: [],
      classList: makeClassList(extra.hidden ? ["hidden"] : []),
      setCustomValidity() {},
      reportValidity: () => true,
      replaceChildren() { this.children = []; },
      append(...items) { this.children.push(...items); },
      scrollIntoView() {},
      addEventListener(ev, fn) {
        if (!elListeners.has(ev)) elListeners.set(ev, []);
        elListeners.get(ev).push(fn);
      },
      trigger(ev) {
        (elListeners.get(ev) || []).forEach((fn) => fn({ preventDefault() {}, target: this }));
      },
    };
  }

  let canvasDraws = 0;
  const elements = {
    printMode: makeEl("printMode", { value: "bw" }),
    pagesPerSheet: makeEl("pagesPerSheet", { value: "1" }),
    duplexMode: makeEl("duplexMode", { value: "single" }),
    pageRanges: makeEl("pageRanges", { value: "" }),
    orientation: makeEl("orientation", { value: "auto" }),
    pageCount: makeEl("pageCount", { value: "0" }),
    copyCount: makeEl("copyCount", { value: "1" }),
    finishingOption: makeEl("finishingOption", { value: "none" }),
    pageRangeHelp: makeEl("pageRangeHelp"),
    estimatedPrice: makeEl("estimatedPrice"),
    phonepePayAmount: makeEl("phonepePayAmount"),
    selectedPageCount: makeEl("selectedPageCount"),
    pagesPerSheetSummary: makeEl("pagesPerSheetSummary"),
    duplexSummary: makeEl("duplexSummary"),
    rateLabel: makeEl("rateLabel"),
    sheetCount: makeEl("sheetCount"),
    copySummary: makeEl("copySummary"),
    totalSheets: makeEl("totalSheets"),
    orderReviewForm: makeEl("orderReviewForm"),
    orderFormMessage: makeEl("orderFormMessage"),
    sendOrderButton: makeEl("sendOrderButton"),
    reviewDocumentList: makeEl("reviewDocumentList"),
    reviewDocumentCount: makeEl("reviewDocumentCount"),
    reviewMode: makeEl("reviewMode"),
    reviewSides: makeEl("reviewSides"),
    reviewPagesPerSheet: makeEl("reviewPagesPerSheet"),
    reviewRange: makeEl("reviewRange"),
    reviewOrientation: makeEl("reviewOrientation"),
    reviewPages: makeEl("reviewPages"),
    reviewCopies: makeEl("reviewCopies"),
    reviewSheets: makeEl("reviewSheets"),
    reviewTotal: makeEl("reviewTotal"),
    upiMerchantNameDisplay: makeEl("upiMerchantNameDisplay"),
    upiMerchantIdDisplay: makeEl("upiMerchantIdDisplay"),
    upiMerchantSummary: makeEl("upiMerchantSummary"),
    upiQrStatusBadge: makeEl("upiQrStatusBadge"),
    upiQrActiveBox: makeEl("upiQrActiveBox", { hidden: true }),
    upiQrPlaceholderBox: makeEl("upiQrPlaceholderBox"),
    upiQrPlaceholderTitle: makeEl("upiQrPlaceholderTitle"),
    upiQrPlaceholderText: makeEl("upiQrPlaceholderText"),
    regenerateUpiQrBtnPlaceholder: makeEl("regenerateUpiQrBtnPlaceholder", { hidden: true }),
    openUpiAppBtn: makeEl("openUpiAppBtn", { hidden: true }),
    downloadUpiQrBtn: makeEl("downloadUpiQrBtn", { hidden: true }),
    regenerateUpiQrBtn: makeEl("regenerateUpiQrBtn", { hidden: true }),
    cancelUpiQrBtn: makeEl("cancelUpiQrBtn", { hidden: true }),
    upiOrderRefDisplay: makeEl("upiOrderRefDisplay"),
    upiQrAmountCaption: makeEl("upiQrAmountCaption"),
    upiCopyFeedback: makeEl("upiCopyFeedback"),
    paymentConfirmation: makeEl("paymentConfirmation"),
    phonepePaymentCard: makeEl("phonepePaymentCard"),
    upiQrCanvas: {
      ...makeEl("upiQrCanvas"),
      width: 0,
      height: 0,
      getContext: () => ({
        imageSmoothingEnabled: true,
        fillStyle: "#fff",
        fillRect: () => { canvasDraws++; },
      }),
    },
  };

  const docListeners = [];
  const ctx = {
    console,
    Event: class { constructor(type) { this.type = type; } },
    sessionStorage: { getItem: () => null, removeItem() {} },
    navigator: {},
    crypto: globalThis.crypto,
    document: {
      getElementById: (id) => elements[id] || null,
      createElement: (tag) => makeEl(tag),
      addEventListener: (ev, fn) => { if (ev === "DOMContentLoaded") docListeners.push(fn); },
    },
    window: {
      devicePixelRatio: 2,
      addEventListener(ev, fn) {
        if (!listeners.has(ev)) listeners.set(ev, []);
        listeners.get(ev).push(fn);
      },
      dispatchEvent(ev) {
        (listeners.get(ev.type) || []).forEach((fn) => fn(ev));
      },
    },
  };
  ctx.globalThis = ctx;
  ctx.window.window = ctx.window;
  ctx.window.document = ctx.document;
  ctx.window.sessionStorage = ctx.sessionStorage;

  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "config.js"), "utf8"), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "vendor/qrcode-generator.js"), "utf8"), ctx);
  ctx.window.qrcode = ctx.qrcode;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "upi-qr.js"), "utf8"), ctx);

  // Execute Stage 2 + Stage 3 inline scripts identically to browser parsing order
  vm.runInNewContext(scripts[2], ctx);
  vm.runInNewContext(scripts[3], ctx);
  docListeners.forEach((fn) => fn());

  // Initial state: no uploaded document -> placeholder shown, active QR hidden
  assert.equal(elements.upiQrActiveBox.classList.contains("hidden"), true);
  assert.equal(elements.upiQrPlaceholderBox.classList.contains("hidden"), false);

  // Simulate customer uploading a 25-page PDF at ₹3/page = ₹75
  const mockFiles = [{ name: "assignment.pdf", size: 204800, lastModified: 100 }];
  ctx.window.getSelectedPrintFiles = () => mockFiles;
  elements.pageCount.value = "25";
  ctx.window.dispatchEvent(new ctx.Event("printfileschanged"));

  assert.equal(elements.phonepePayAmount.textContent, "₹75");
  assert.equal(elements.upiQrActiveBox.classList.contains("hidden"), false, "QR container must become visible");
  assert.equal(elements.upiQrPlaceholderBox.classList.contains("hidden"), true, "Placeholder must hide when QR is active");
  assert.equal(elements.openUpiAppBtn.classList.contains("hidden"), false);
  assert.ok(canvasDraws > 50, "QR canvas must actually draw modules");
  assert.match(elements.openUpiAppBtn.href, /^upi:\/\/pay\?pa=Q40882243%40ybl&pn=Gurukrupa%20Xerox&am=75&cu=INR&tn=GKX-/);
  const firstRef = elements.upiOrderRefDisplay.textContent;

  // Change print mode to Colour (₹10/page -> ₹250) -> QR must regenerate automatically
  elements.printMode.value = "colour";
  elements.printMode.trigger("change");
  assert.equal(elements.phonepePayAmount.textContent, "₹250");
  assert.match(elements.openUpiAppBtn.href, /&am=250&cu=INR&tn=GKX-/);
  assert.notEqual(elements.upiOrderRefDisplay.textContent, firstRef);

  // Cancel QR -> hides QR, invalidates link, shows placeholder & regenerate button
  elements.cancelUpiQrBtn.trigger("click");
  assert.equal(elements.upiQrActiveBox.classList.contains("hidden"), true);
  assert.equal(elements.upiQrPlaceholderBox.classList.contains("hidden"), false);
  assert.equal(elements.upiQrStatusBadge.dataset.upiStatus, "CANCELLED");
});
