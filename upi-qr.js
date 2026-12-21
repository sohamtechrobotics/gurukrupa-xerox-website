/* Gurukrupa Xerox & Soham Multiservices — Dynamic UPI Payment QR Builder & State Guard */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./vendor/qrcode-generator.js"));
  } else {
    root.GKXUpiQr = factory(root.qrcode);
  }
})(typeof window !== "undefined" ? window : globalThis, function (qrFactory) {
  "use strict";

  const VPA_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,64}$/;
  const MAX_UPI_AMOUNT = 100000;

  function getMerchantConfig(overrideConfig) {
    const src =
      overrideConfig ||
      (typeof window !== "undefined" && window.GURUKRUPA_CONFIG && window.GURUKRUPA_CONFIG.upi) ||
      null;
    const pa = src && typeof src.pa === "string" ? src.pa.trim() : "";
    const pn = src && typeof src.pn === "string" ? src.pn.trim() : "";
    const cu = src && typeof src.cu === "string" ? src.cu.trim().toUpperCase() : "INR";

    if (!pa || !VPA_REGEX.test(pa)) {
      return {
        configured: false,
        error: "Verified merchant UPI ID is not configured.",
        pa: "",
        pn: pn || "",
        cu: cu || "INR",
      };
    }
    if (!pn) {
      return {
        configured: false,
        error: "Merchant name is not configured.",
        pa,
        pn: "",
        cu: cu || "INR",
      };
    }
    return { configured: true, pa, pn, cu: cu || "INR" };
  }

  function formatUpiAmount(rawAmount) {
    if (rawAmount === null || rawAmount === undefined || rawAmount === "" || typeof rawAmount === "boolean") {
      throw new Error("A valid positive payment amount is required.");
    }
    const num = Number(rawAmount);
    if (!Number.isFinite(num) || num <= 0 || num > MAX_UPI_AMOUNT) {
      throw new Error("Payment amount must be greater than ₹0 and within UPI limits.");
    }
    const rounded = Math.round(num * 100) / 100;
    if (rounded <= 0) {
      throw new Error("Payment amount must be at least ₹0.01.");
    }
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  }

  function sanitizeOrderReference(rawRef) {
    const cleaned = String(rawRef || "")
      .replace(/[^A-Za-z0-9._ -]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 50);
    if (!cleaned || cleaned.length < 4) {
      throw new Error("A valid unique order reference is required for UPI payment.");
    }
    return cleaned;
  }

  function generateOrderPaymentReference(prefix = "GKX") {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    let rand = "";
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(4);
      crypto.getRandomValues(bytes);
      rand = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase().slice(0, 6);
    } else {
      rand = Math.random().toString(36).slice(2, 8).toUpperCase();
    }
    return `${prefix}-${y}${m}${d}-${rand}`;
  }

  function buildUpiPaymentUri(params) {
    const merchant = getMerchantConfig(params && params.merchant);
    if (!merchant.configured) {
      throw new Error(merchant.error);
    }
    const am = formatUpiAmount(params ? params.amount : null);
    const tn = sanitizeOrderReference(params ? params.reference : "");
    const parts = [
      ["pa", merchant.pa],
      ["pn", merchant.pn],
      ["am", am],
      ["cu", merchant.cu],
      ["tn", tn],
    ];
    const query = parts
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");
    return `upi://pay?${query}`;
  }

  function buildQrMatrix(uri, errorCorrection = "M") {
    const factory = qrFactory || (typeof window !== "undefined" ? window.qrcode : null);
    if (typeof factory !== "function") {
      throw new Error("QR generation library is not loaded.");
    }
    const qr = factory(0, errorCorrection);
    qr.addData(String(uri), "Byte");
    qr.make();
    return qr;
  }

  function renderQrToCanvas(canvas, uri, options = {}) {
    if (!canvas || typeof canvas.getContext !== "function") return null;
    const qr = buildQrMatrix(uri, options.errorCorrection || "M");
    const count = qr.getModuleCount();
    const quiet = Number.isInteger(options.quietZone) ? options.quietZone : 4;
    const totalModules = count + quiet * 2;
    const cssSize = Number(options.size) || 240;
    const dpr = typeof window !== "undefined" ? Math.min(3, Math.max(1, window.devicePixelRatio || 1)) : 2;
    const pxPerModule = Math.max(4, Math.floor((cssSize * dpr) / totalModules));
    const pixelSize = pxPerModule * totalModules;

    canvas.width = pixelSize;
    canvas.height = pixelSize;
    canvas.style.width = `${cssSize}px`;
    canvas.style.height = `${cssSize}px`;

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pixelSize, pixelSize);

    ctx.fillStyle = "#071A33";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect((c + quiet) * pxPerModule, (r + quiet) * pxPerModule, pxPerModule, pxPerModule);
        }
      }
    }
    return { moduleCount: count, pixelSize, uri };
  }

  function createQrDataUrl(uri, options = {}) {
    const qr = buildQrMatrix(uri, options.errorCorrection || "M");
    const cellSize = Number(options.cellSize) || 8;
    const margin = Number.isInteger(options.margin) ? options.margin : 16;
    if (typeof qr.createDataURL === "function") {
      return qr.createDataURL(cellSize, margin);
    }
    return "";
  }

  function createPaymentSessionManager(initialMerchant) {
    let current = {
      status: "IDLE",
      reference: "",
      amount: 0,
      formattedAmount: "",
      specKey: "",
      uri: "",
      supersededCount: 0,
      createdAt: null,
    };
    const history = [];

    function syncOrderSpec({ amount, specKey, isEligible, forceNewReference = false }) {
      const merchant = getMerchantConfig(initialMerchant);
      if (!merchant.configured) {
        current = {
          status: "UNCONFIGURED",
          reference: "",
          amount: 0,
          formattedAmount: "",
          specKey: String(specKey || ""),
          uri: "",
          error: merchant.error,
          supersededCount: current.supersededCount,
          createdAt: null,
        };
        return { ...current };
      }

      if (!isEligible || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
        if (current.status === "ACTIVE") {
          history.push({ ...current, status: "SUPERSEDED", endedAt: new Date().toISOString() });
        }
        current = {
          status: "IDLE",
          reference: "",
          amount: 0,
          formattedAmount: "",
          specKey: String(specKey || ""),
          uri: "",
          supersededCount: history.length,
          createdAt: null,
        };
        return { ...current };
      }

      const normalizedAmount = Math.round(Number(amount) * 100) / 100;
      const normalizedSpec = String(specKey || normalizedAmount);

      if (
        !forceNewReference &&
        current.status === "ACTIVE" &&
        current.amount === normalizedAmount &&
        current.specKey === normalizedSpec &&
        current.uri
      ) {
        return { ...current };
      }

      if (current.status === "ACTIVE") {
        history.push({ ...current, status: "SUPERSEDED", endedAt: new Date().toISOString() });
      }

      const reference = generateOrderPaymentReference("GKX");
      const formattedAmount = formatUpiAmount(normalizedAmount);
      const uri = buildUpiPaymentUri({
        merchant,
        amount: normalizedAmount,
        reference,
      });

      current = {
        status: "ACTIVE",
        reference,
        amount: normalizedAmount,
        formattedAmount,
        specKey: normalizedSpec,
        uri,
        merchant,
        supersededCount: history.length,
        createdAt: new Date().toISOString(),
      };
      return { ...current };
    }

    function cancel() {
      if (current.status === "ACTIVE") {
        history.push({ ...current, status: "CANCELLED", endedAt: new Date().toISOString() });
      }
      current = {
        ...current,
        status: "CANCELLED",
        uri: "",
        supersededCount: history.length,
      };
      return { ...current };
    }

    function markSubmitted(serverRef, serverAmount) {
      if (current.status !== "ACTIVE") {
        throw new Error("Cannot submit without an active payment QR for the current order amount.");
      }
      const next = {
        ...current,
        status: "SUBMITTED_PENDING_VERIFICATION",
        serverReference: String(serverRef || current.reference),
        serverAmount: serverAmount !== undefined ? Number(serverAmount) : current.amount,
        submittedAt: new Date().toISOString(),
      };
      history.push(next);
      current = {
        status: "IDLE",
        reference: "",
        amount: 0,
        formattedAmount: "",
        specKey: "",
        uri: "",
        supersededCount: history.length,
        createdAt: null,
      };
      return next;
    }

    function getState() {
      return { ...current };
    }

    function getHistory() {
      return history.map((h) => ({ ...h }));
    }

    return {
      syncOrderSpec,
      cancel,
      markSubmitted,
      getState,
      getHistory,
    };
  }

  return {
    getMerchantConfig,
    formatUpiAmount,
    sanitizeOrderReference,
    generateOrderPaymentReference,
    buildUpiPaymentUri,
    buildQrMatrix,
    renderQrToCanvas,
    createQrDataUrl,
    createPaymentSessionManager,
  };
});
