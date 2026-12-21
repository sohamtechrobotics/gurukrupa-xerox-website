/* Gurukrupa Xerox & Soham Multiservices — Client-Side PDF Editing Engine (powered by pdf-lib + PDF.js) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./vendor/pdf-lib.min.js"));
  } else {
    root.GKXStudioPdf = factory(root.PDFLib);
  }
})(typeof window !== "undefined" ? window : globalThis, function (PDFLib) {
  "use strict";

  const PAGE_SIZES_PT = {
    A4: { width: 595.28, height: 841.89 },
    A5: { width: 419.53, height: 595.28 },
    LETTER: { width: 612, height: 792 },
    LEGAL: { width: 612, height: 1008 },
  };

  function mmToPt(mm) {
    return (Number(mm) * 72) / 25.4;
  }

  function ptToMm(pt) {
    return (Number(pt) * 25.4) / 72;
  }

  function ensurePdfLib() {
    const lib = PDFLib || (typeof window !== "undefined" ? window.PDFLib : null);
    if (!lib || !lib.PDFDocument) {
      throw new Error("PDF editing library (pdf-lib) is not loaded.");
    }
    return lib;
  }

  function toUint8Array(input) {
    if (input instanceof Uint8Array) return input;
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    throw new Error("Invalid PDF binary buffer.");
  }

  async function loadPdfSafe(bytes) {
    const { PDFDocument } = ensurePdfLib();
    const u8 = toUint8Array(bytes);
    if (!u8.length) throw new Error("PDF file is empty.");
    try {
      return await PDFDocument.load(u8, { ignoreEncryption: false });
    } catch (err) {
      const msg = String(err?.message || err || "");
      if (/encrypt/i.test(msg)) {
        throw new Error("This PDF is password-protected or encrypted. Remove its password before editing.");
      }
      throw new Error("This PDF appears corrupted or unreadable (" + msg.slice(0, 80) + ").");
    }
  }

  async function inspectPdf(bytes) {
    const doc = await loadPdfSafe(bytes);
    const pages = doc.getPages().map((p, idx) => {
      const { width, height } = p.getSize();
      const rot = ((p.getRotation()?.angle || 0) % 360 + 360) % 360;
      const effectiveW = rot === 90 || rot === 270 ? height : width;
      const effectiveH = rot === 90 || rot === 270 ? width : height;
      return {
        pageNumber: idx + 1,
        widthPt: Number(effectiveW.toFixed(2)),
        heightPt: Number(effectiveH.toFixed(2)),
        widthMm: Number(ptToMm(effectiveW).toFixed(1)),
        heightMm: Number(ptToMm(effectiveH).toFixed(1)),
        rotation: rot,
        orientation: effectiveW > effectiveH ? "landscape" : "portrait",
      };
    });
    return { pageCount: pages.length, pages };
  }

  function parsePageSelection(rawRange, totalPages, preserveOrder = true) {
    const total = Number(totalPages) || 0;
    if (total < 1) throw new Error("Document has no pages.");
    const text = String(rawRange || "").trim();
    if (!text) return Array.from({ length: total }, (_, i) => i + 1);
    const out = [];
    const seen = new Set();
    for (const partRaw of text.split(",")) {
      const part = partRaw.trim();
      if (!part) continue;
      const m = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!m) throw new Error(`Invalid page range "${part}". Use formats like 1-3, 5, 7-9.`);
      const a = Number(m[1]);
      const b = Number(m[2] || m[1]);
      if (a < 1 || b < a || b > total) {
        throw new Error(`Page range "${part}" is outside 1-${total}.`);
      }
      for (let p = a; p <= b; p++) {
        if (!preserveOrder || !seen.has(p)) {
          seen.add(p);
          out.push(p);
        }
      }
    }
    if (!out.length) throw new Error("Select at least one valid page.");
    return out;
  }

  async function mergePdfs(pdfBytesList) {
    if (!Array.isArray(pdfBytesList) || !pdfBytesList.length) {
      throw new Error("Select at least one PDF to merge.");
    }
    const { PDFDocument } = ensurePdfLib();
    const outDoc = await PDFDocument.create();
    for (const bytes of pdfBytesList) {
      const src = await loadPdfSafe(bytes);
      const copied = await outDoc.copyPages(src, src.getPageIndices());
      copied.forEach((p) => outDoc.addPage(p));
    }
    return await outDoc.save({ useObjectStreams: true });
  }

  async function extractPages(pdfBytes, pageNumbers1Based) {
    const { PDFDocument } = ensurePdfLib();
    const src = await loadPdfSafe(pdfBytes);
    const total = src.getPageCount();
    const list = Array.isArray(pageNumbers1Based)
      ? pageNumbers1Based
      : parsePageSelection(pageNumbers1Based, total);
    const indices = list.map((n) => Number(n) - 1);
    if (!indices.length || indices.some((i) => !Number.isInteger(i) || i < 0 || i >= total)) {
      throw new Error(`Selected pages must be between 1 and ${total}.`);
    }
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(src, indices);
    copied.forEach((p) => outDoc.addPage(p));
    return await outDoc.save({ useObjectStreams: true });
  }

  async function splitPdfByRanges(pdfBytes, rangeStrings) {
    const src = await loadPdfSafe(pdfBytes);
    const total = src.getPageCount();
    const ranges = Array.isArray(rangeStrings)
      ? rangeStrings
      : String(rangeStrings || "").split(";").map((s) => s.trim()).filter(Boolean);
    if (!ranges.length) throw new Error("Enter at least one range (e.g. 1-3; 4-6).");
    const results = [];
    for (let i = 0; i < ranges.length; i++) {
      const pages = parsePageSelection(ranges[i], total);
      const bytes = await extractPages(pdfBytes, pages);
      results.push({ label: `part-${i + 1} (${ranges[i]})`, pages, bytes });
    }
    return results;
  }

  async function deletePages(pdfBytes, deleteList1Based) {
    const src = await loadPdfSafe(pdfBytes);
    const total = src.getPageCount();
    const toDelete = new Set(
      (Array.isArray(deleteList1Based) ? deleteList1Based : parsePageSelection(deleteList1Based, total)).map(Number),
    );
    const keep = [];
    for (let p = 1; p <= total; p++) {
      if (!toDelete.has(p)) keep.push(p);
    }
    if (!keep.length) throw new Error("Cannot delete every page of the document.");
    return await extractPages(pdfBytes, keep);
  }

  async function reorderPages(pdfBytes, newOrder1Based) {
    return await extractPages(pdfBytes, newOrder1Based);
  }

  async function rotatePages(pdfBytes, degreesDelta = 90, targetPages1Based = null) {
    const { degrees } = ensurePdfLib();
    const doc = await loadPdfSafe(pdfBytes);
    const total = doc.getPageCount();
    const targets = targetPages1Based && targetPages1Based !== "all"
      ? new Set((Array.isArray(targetPages1Based) ? targetPages1Based : parsePageSelection(targetPages1Based, total)).map(Number))
      : null;

    doc.getPages().forEach((page, idx) => {
      if (targets && !targets.has(idx + 1)) return;
      const cur = page.getRotation()?.angle || 0;
      const next = (((cur + Number(degreesDelta)) % 360) + 360) % 360;
      page.setRotation(degrees(next));
    });
    return await doc.save({ useObjectStreams: true });
  }

  async function addPageNumbers(pdfBytes, opts = {}) {
    const { StandardFonts, rgb } = ensurePdfLib();
    const doc = await loadPdfSafe(pdfBytes);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontSize = Math.max(7, Math.min(20, Number(opts.fontSize || 10)));
    const position = opts.position || "bottom-center";
    const startNumber = Math.max(1, Number(opts.startNumber || 1));
    const format = String(opts.format || "Page {n} of {total}");
    const pages = doc.getPages();
    const total = pages.length;

    pages.forEach((page, idx) => {
      const { width, height } = page.getSize();
      const label = format
        .replace(/\{n\}/g, String(idx + startNumber))
        .replace(/\{total\}/g, String(total + startNumber - 1));
      const textWidth = font.widthOfTextAtSize(label, fontSize);
      const margin = 22;
      let x = (width - textWidth) / 2;
      let y = margin;
      if (position.includes("right")) x = Math.max(margin, width - textWidth - margin);
      else if (position.includes("left")) x = margin;
      if (position.startsWith("top")) y = height - margin - fontSize;

      page.drawText(label, { x, y, size: fontSize, font, color: rgb(0.15, 0.18, 0.25) });
    });
    return await doc.save({ useObjectStreams: true });
  }

  async function addTextWatermark(pdfBytes, opts = {}) {
    const { StandardFonts, rgb, degrees } = ensurePdfLib();
    const doc = await loadPdfSafe(pdfBytes);
    const text = String(opts.text || "GURUKRUPA XEROX").trim().slice(0, 60);
    if (!text) throw new Error("Enter watermark text.");
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontSize = Math.max(14, Math.min(96, Number(opts.fontSize || 38)));
    const opacity = Math.max(0.05, Math.min(0.85, Number(opts.opacity ?? 0.2)));
    const angle = Number(opts.angle ?? 35);
    const tiled = Boolean(opts.tiled);

    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      const textW = font.widthOfTextAtSize(text, fontSize);
      const color = rgb(0.12, 0.2, 0.35);
      if (tiled) {
        const stepX = Math.max(textW + 60, 180);
        const stepY = 160;
        for (let y = 40; y < height; y += stepY) {
          for (let x = 20; x < width; x += stepX) {
            page.drawText(text, { x, y, size: fontSize * 0.65, font, color, opacity, rotate: degrees(angle) });
          }
        }
      } else {
        page.drawText(text, {
          x: Math.max(24, (width - textW * Math.cos((angle * Math.PI) / 180)) / 2),
          y: height * 0.45,
          size: fontSize,
          font,
          color,
          opacity,
          rotate: degrees(angle),
        });
      }
    }
    return await doc.save({ useObjectStreams: true });
  }

  async function addImageWatermark(pdfBytes, imgBytes, mime, opts = {}) {
    const doc = await loadPdfSafe(pdfBytes);
    const u8 = toUint8Array(imgBytes);
    const embedded = /png/i.test(mime) ? await doc.embedPng(u8) : await doc.embedJpg(u8);
    const scale = Math.max(0.08, Math.min(0.8, Number(opts.scale ?? 0.25)));
    const opacity = Math.max(0.05, Math.min(0.85, Number(opts.opacity ?? 0.22)));

    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      const drawW = width * scale;
      const drawH = (embedded.height / embedded.width) * drawW;
      page.drawImage(embedded, {
        x: (width - drawW) / 2,
        y: (height - drawH) / 2,
        width: drawW,
        height: drawH,
        opacity,
      });
    }
    return await doc.save({ useObjectStreams: true });
  }

  async function imposeNUp(pdfBytes, nUp = 4, opts = {}) {
    const allowed = [2, 4, 6, 9, 16];
    const n = allowed.includes(Number(nUp)) ? Number(nUp) : 4;
    const { PDFDocument, rgb } = ensurePdfLib();
    const src = await loadPdfSafe(pdfBytes);
    const total = src.getPageCount();
    if (!total) throw new Error("PDF has no pages.");

    const gridMap = {
      2: { cols: 1, rows: 2, sheet: { width: PAGE_SIZES_PT.A4.width, height: PAGE_SIZES_PT.A4.height } },
      4: { cols: 2, rows: 2, sheet: { width: PAGE_SIZES_PT.A4.width, height: PAGE_SIZES_PT.A4.height } },
      6: { cols: 2, rows: 3, sheet: { width: PAGE_SIZES_PT.A4.width, height: PAGE_SIZES_PT.A4.height } },
      9: { cols: 3, rows: 3, sheet: { width: PAGE_SIZES_PT.A4.width, height: PAGE_SIZES_PT.A4.height } },
      16: { cols: 4, rows: 4, sheet: { width: PAGE_SIZES_PT.A4.width, height: PAGE_SIZES_PT.A4.height } },
    };
    const { cols, rows, sheet } = gridMap[n];
    const outerMargin = mmToPt(opts.marginMm ?? 8);
    const gutter = mmToPt(opts.gutterMm ?? 4);
    const drawBorders = opts.borders !== false;

    const outDoc = await PDFDocument.create();
    const embeddedPages = await outDoc.embedPdf(src, src.getPageIndices());

    const cellW = (sheet.width - outerMargin * 2 - gutter * (cols - 1)) / cols;
    const cellH = (sheet.height - outerMargin * 2 - gutter * (rows - 1)) / rows;

    for (let start = 0; start < embeddedPages.length; start += n) {
      const sheetPage = outDoc.addPage([sheet.width, sheet.height]);
      for (let slot = 0; slot < n && start + slot < embeddedPages.length; slot++) {
        const ep = embeddedPages[start + slot];
        const col = slot % cols;
        const row = Math.floor(slot / cols);
        const cellX = outerMargin + col * (cellW + gutter);
        const cellY = sheet.height - outerMargin - (row + 1) * cellH - row * gutter;

        const scale = Math.min(cellW / ep.width, cellH / ep.height);
        const drawW = ep.width * scale;
        const drawH = ep.height * scale;
        const x = cellX + (cellW - drawW) / 2;
        const y = cellY + (cellH - drawH) / 2;

        sheetPage.drawPage(ep, { x, y, width: drawW, height: drawH });
        if (drawBorders) {
          sheetPage.drawRectangle({
            x: cellX,
            y: cellY,
            width: cellW,
            height: cellH,
            borderColor: rgb(0.78, 0.82, 0.88),
            borderWidth: 0.5,
          });
        }
      }
    }
    return await outDoc.save({ useObjectStreams: true });
  }

  async function convertPageSizeAndMargins(pdfBytes, targetSize = "A4", marginMm = 10, customDimsMm = null) {
    const { PDFDocument } = ensurePdfLib();
    const src = await loadPdfSafe(pdfBytes);
    let target;
    if (String(targetSize).toUpperCase() === "CUSTOM" && customDimsMm?.widthMm > 20 && customDimsMm?.heightMm > 20) {
      target = { width: mmToPt(customDimsMm.widthMm), height: mmToPt(customDimsMm.heightMm) };
    } else {
      target = PAGE_SIZES_PT[String(targetSize).toUpperCase()] || PAGE_SIZES_PT.A4;
    }

    const marginPt = mmToPt(Math.max(0, Math.min(40, Number(marginMm ?? 10))));
    const outDoc = await PDFDocument.create();
    const embedded = await outDoc.embedPdf(src, src.getPageIndices());

    for (const ep of embedded) {
      const landscape = ep.width > ep.height;
      const pageW = landscape ? target.height : target.width;
      const pageH = landscape ? target.width : target.height;
      const page = outDoc.addPage([pageW, pageH]);
      const availW = Math.max(20, pageW - marginPt * 2);
      const availH = Math.max(20, pageH - marginPt * 2);
      const scale = Math.min(availW / ep.width, availH / ep.height);
      const drawW = ep.width * scale;
      const drawH = ep.height * scale;
      page.drawPage(ep, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
    return await outDoc.save({ useObjectStreams: true });
  }

  async function imagesToPdf(imageItems, opts = {}) {
    if (!Array.isArray(imageItems) || !imageItems.length) {
      throw new Error("Select at least one image to convert to PDF.");
    }
    const { PDFDocument } = ensurePdfLib();
    const outDoc = await PDFDocument.create();
    const targetSize = String(opts.pageSize || "A4").toUpperCase();
    const marginPt = mmToPt(Math.max(0, Number(opts.marginMm ?? 8)));

    for (const item of imageItems) {
      const u8 = toUint8Array(item.bytes);
      const img = /png/i.test(item.mime || "") ? await outDoc.embedPng(u8) : await outDoc.embedJpg(u8);
      let pageW = img.width;
      let pageH = img.height;
      if (targetSize !== "ORIGINAL") {
        const base = PAGE_SIZES_PT[targetSize] || PAGE_SIZES_PT.A4;
        const isLandscape = img.width > img.height && opts.autoOrient !== false;
        pageW = isLandscape ? base.height : base.width;
        pageH = isLandscape ? base.width : base.height;
      }
      const page = outDoc.addPage([pageW, pageH]);
      const availW = Math.max(10, pageW - marginPt * 2);
      const availH = Math.max(10, pageH - marginPt * 2);
      const scale = Math.min(availW / img.width, availH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      page.drawImage(img, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
    return await outDoc.save({ useObjectStreams: true });
  }

  // ---- Pixel-Level PDF Transformation Kernels (Deterministic RGBA) ----

  function invertFullRgbPixels(data) {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 255 - data[i];
      data[i + 1] = 255 - data[i + 1];
      data[i + 2] = 255 - data[i + 2];
    }
    return data;
  }

  function invertSmartBackgroundAwarePixels(data, opts = {}) {
    const contrast = Number(opts.contrast ?? 1.12);
    const preserveColorBias = Number(opts.preserveColorBias ?? 28);
    // Estimate page luminance background by sampling
    let darkCount = 0;
    let lightCount = 0;
    const step = Math.max(4, Math.floor(data.length / 4 / 8000) * 4);
    for (let i = 0; i < data.length; i += step) {
      const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      if (lum < 95) darkCount++;
      else if (lum > 180) lightCount++;
    }
    const isDarkPage = darkCount >= lightCount;

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      if (isDarkPage) {
        if (chroma < preserveColorBias) {
          // Neutral dark background / light text -> clean white paper + dark text
          const inv = 255 - lum;
          const pushed = inv > 205 ? 255 : inv < 55 ? Math.max(0, inv * 0.65) : ((inv - 128) * contrast + 128);
          const v = Math.max(0, Math.min(255, Math.round(pushed)));
          r = v;
          g = v;
          b = v;
        } else {
          // Saturated highlights/diagrams: keep recognizable hue while improving paper readability
          const factor = lum < 80 ? 1.25 : 0.85;
          r = Math.max(0, Math.min(255, Math.round(r * factor)));
          g = Math.max(0, Math.min(255, Math.round(g * factor)));
          b = Math.max(0, Math.min(255, Math.round(b * factor)));
        }
      } else if (lum > 215 && chroma < 25) {
        r = 255;
        g = 255;
        b = 255;
      }
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
    return { data, detectedDarkBackground: isDarkPage };
  }

  function grayscalePixels(data) {
    for (let i = 0; i < data.length; i += 4) {
      const y = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
      data[i] = y;
      data[i + 1] = y;
      data[i + 2] = y;
    }
    return data;
  }

  function blackAndWhiteThresholdPixels(data, threshold = 165) {
    const t = Math.max(40, Math.min(240, Number(threshold || 165)));
    for (let i = 0; i < data.length; i += 4) {
      const y = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      const bw = y >= t ? 255 : 0;
      data[i] = bw;
      data[i + 1] = bw;
      data[i + 2] = bw;
    }
    return data;
  }

  function printerFriendlyEcoPixels(data, whiteCut = 192) {
    const cut = Math.max(130, Math.min(245, Number(whiteCut || 192)));
    for (let i = 0; i < data.length; i += 4) {
      const y = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      let v;
      if (y >= cut) {
        v = 255;
      } else if (y <= 95) {
        v = Math.max(0, Math.round(y * 0.55));
      } else {
        v = Math.min(255, Math.round(((y - 95) / (cut - 95)) * 185 + 52));
      }
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
    }
    return data;
  }

  function computeNonWhiteInkRatio(rgbaData) {
    if (!rgbaData || !rgbaData.length) return 0;
    let total = 0;
    let ink = 0;
    const stride = 4 * 4;
    for (let i = 0; i < rgbaData.length; i += stride) {
      const a = rgbaData[i + 3];
      if (a < 15) continue;
      total++;
      const lum = 0.2126 * rgbaData[i] + 0.7152 * rgbaData[i + 1] + 0.0722 * rgbaData[i + 2];
      if (lum < 238) ink++;
    }
    return total ? (ink / total) * 100 : 0;
  }

  async function detectBlankPages(pageCount, renderRgbaFn, thresholdPercent = 0.35) {
    const threshold = Math.max(0.05, Math.min(10, Number(thresholdPercent ?? 0.35)));
    const blankPages = [];
    const pageMetrics = [];
    for (let p = 1; p <= pageCount; p++) {
      const rgba = await renderRgbaFn(p);
      const inkPercent = Number(computeNonWhiteInkRatio(rgba).toFixed(3));
      const isBlank = inkPercent < threshold;
      pageMetrics.push({ pageNumber: p, inkPercent, isBlank });
      if (isBlank) blankPages.push(p);
    }
    return { blankPages, pageMetrics, thresholdPercent: threshold };
  }

  async function buildSearchablePdfFromPages(pageEntries) {
    const { PDFDocument, StandardFonts, rgb } = ensurePdfLib();
    const outDoc = await PDFDocument.create();
    const font = await outDoc.embedFont(StandardFonts.Helvetica);

    for (const entry of pageEntries) {
      const u8 = toUint8Array(entry.imageBytes);
      const embedded = /png/i.test(entry.mime || "") ? await outDoc.embedPng(u8) : await outDoc.embedJpg(u8);
      const pageW = Number(entry.widthPt) || embedded.width;
      const pageH = Number(entry.heightPt) || embedded.height;
      const page = outDoc.addPage([pageW, pageH]);

      page.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });

      const words = Array.isArray(entry.ocrWords) ? entry.ocrWords : [];
      const imgW = Number(entry.imgW) || pageW;
      const imgH = Number(entry.imgH) || pageH;
      const sx = pageW / imgW;
      const sy = pageH / imgH;

      for (const w of words) {
        const clean = String(w?.text || "").replace(/[^\x20-\x7E]/g, " ").trim();
        if (!clean || !w?.bbox) continue;
        const { x0, y0, x1, y1 } = w.bbox;
        const boxH = Math.max(4, (y1 - y0) * sy);
        const fontSize = Math.max(4, Math.min(48, boxH * 0.85));
        const pdfX = Math.max(0, x0 * sx);
        const pdfY = Math.max(0, pageH - y1 * sy);
        try {
          page.drawText(clean, {
            x: pdfX,
            y: pdfY,
            size: fontSize,
            font,
            color: rgb(0, 0, 0),
            opacity: 0,
          });
        } catch {
          // Skip unencodable glyphs cleanly while preserving visible raster
        }
      }
    }
    return await outDoc.save({ useObjectStreams: true });
  }

  return {
    PAGE_SIZES_PT,
    mmToPt,
    ptToMm,
    inspectPdf,
    parsePageSelection,
    mergePdfs,
    extractPages,
    splitPdfByRanges,
    deletePages,
    reorderPages,
    rotatePages,
    addPageNumbers,
    addTextWatermark,
    addImageWatermark,
    imposeNUp,
    convertPageSizeAndMargins,
    imagesToPdf,
    invertFullRgbPixels,
    invertSmartBackgroundAwarePixels,
    grayscalePixels,
    blackAndWhiteThresholdPixels,
    printerFriendlyEcoPixels,
    computeNonWhiteInkRatio,
    detectBlankPages,
    buildSearchablePdfFromPages,
  };
});
