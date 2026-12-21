/* Gurukrupa Xerox & Soham Multiservices — Lazy Local Browser OCR + Searchable PDF Builder */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.GKXStudioOcr = factory();
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const TESSERACT_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
  let loadPromise = null;

  function loadTesseract() {
    if (typeof window === "undefined") {
      return Promise.reject(new Error("Browser DOM environment required to load Tesseract.js."));
    }
    if (window.Tesseract && typeof window.Tesseract.createWorker === "function") {
      return Promise.resolve(window.Tesseract);
    }
    if (loadPromise) return loadPromise;

    loadPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = TESSERACT_CDN;
      s.async = true;
      s.onload = () => {
        if (window.Tesseract && typeof window.Tesseract.createWorker === "function") {
          resolve(window.Tesseract);
        } else {
          reject(new Error("OCR library loaded without Tesseract worker support."));
        }
      };
      s.onerror = () => {
        loadPromise = null;
        reject(new Error("Could not load local OCR engine (check internet access or CDN availability)."));
      };
      document.head.appendChild(s);
    });
    return loadPromise;
  }

  async function runOcrAndBuildSearchablePdf(pageCanvases, options = {}) {
    if (!Array.isArray(pageCanvases) || !pageCanvases.length) {
      throw new Error("No pages available for OCR.");
    }
    const studioPdf = options.studioPdf || (typeof window !== "undefined" ? window.GKXStudioPdf : null);
    if (!studioPdf || typeof studioPdf.buildSearchablePdfFromPages !== "function") {
      throw new Error("PDF builder module is not loaded.");
    }

    const lang = ["eng", "mar", "hin"].includes(options.language) ? options.language : "eng";
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
    onProgress("Loading local Tesseract.js OCR engine…", 5);

    const Tesseract = await loadTesseract();
    const worker = await Tesseract.createWorker(lang);

    const entries = [];
    const textPages = [];

    try {
      for (let i = 0; i < pageCanvases.length; i++) {
        const page = pageCanvases[i];
        const pctBase = 10 + Math.round((i / pageCanvases.length) * 80);
        onProgress(`Recognizing text on page ${i + 1} of ${pageCanvases.length}…`, pctBase);

        const rec = await worker.recognize(page.canvas);
        const words = (rec?.data?.words || []).map((w) => ({
          text: w.text,
          bbox: w.bbox,
        }));
        textPages.push(String(rec?.data?.text || "").trim());

        const dataUrl = page.canvas.toDataURL("image/jpeg", 0.88);
        const b64 = dataUrl.split(",")[1];
        const bin = atob(b64);
        const imageBytes = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) imageBytes[k] = bin.charCodeAt(k);

        entries.push({
          imageBytes,
          mime: "image/jpeg",
          widthPt: page.widthPt || 595.28,
          heightPt: page.heightPt || 841.89,
          imgW: page.canvas.width,
          imgH: page.canvas.height,
          ocrWords: words,
        });
      }

      onProgress("Embedding searchable text layer into PDF…", 94);
      const pdfBytes = await studioPdf.buildSearchablePdfFromPages(entries);
      onProgress("Searchable PDF ready.", 100);

      return {
        pdfBytes,
        extractedText: textPages.join("\n\n--- Page Break ---\n\n").trim(),
        pageCount: entries.length,
        wordCount: entries.reduce((s, e) => s + e.ocrWords.length, 0),
      };
    } finally {
      await worker.terminate().catch(() => {});
    }
  }

  return {
    TESSERACT_CDN,
    loadTesseract,
    runOcrAndBuildSearchablePdf,
  };
});
