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

test("print-online.html embeds dynamic UPI QR scripts and preserves manual UTR verification", () => {
  const html = fs.readFileSync(path.join(ROOT, "print-online.html"), "utf8");
  assert.match(html, /vendor\/qrcode-generator\.js/);
  assert.match(html, /upi-qr\.js/);
  assert.match(html, /id="upiQrCanvas"/);
  assert.match(html, /id="copyUpiIdBtn"/);
  assert.match(html, /id="openUpiAppBtn"/);
  assert.match(html, /id="utrReference"/);
  assert.match(html, /submit-payment-request/);
});
