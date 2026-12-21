/* Gurukrupa Xerox & Soham Multiservices — Image Editing, Scan Enhancement & Multi-Photo A4 Sheet Arranger */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./vendor/pdf-lib.min.js"));
  } else {
    root.GKXStudioImage = factory(root.PDFLib);
  }
})(typeof window !== "undefined" ? window : globalThis, function (PDFLib) {
  "use strict";

  const A4_MM = { width: 210, height: 297 };

  const PHOTO_PRESETS = {
    passport_in: { id: "passport_in", label: "Indian Passport (35 × 45 mm)", widthMm: 35, heightMm: 45 },
    stamp_in: { id: "stamp_in", label: "Stamp Size (20 × 25 mm)", widthMm: 20, heightMm: 25 },
    photo_2x2: { id: "photo_2x2", label: "2×2 Inch Visa/OCI (50.8 × 50.8 mm)", widthMm: 50.8, heightMm: 50.8 },
    a4_2up: { id: "a4_2up", label: "2-per-A4 (190 × 132 mm)", widthMm: 190, heightMm: 132 },
    a4_4up: { id: "a4_4up", label: "4-per-A4 (92 × 132 mm)", widthMm: 92, heightMm: 132 },
    a4_6up: { id: "a4_6up", label: "6-per-A4 (92 × 86 mm)", widthMm: 92, heightMm: 86 },
  };

  function mmToPt(mm) {
    return (Number(mm) * 72) / 25.4;
  }

  function computePhotoSheetLayout(items, options = {}) {
    if (!Array.isArray(items) || !items.length) {
      throw new Error("Add at least one photo to arrange onto A4 sheets.");
    }
    const presetKey = String(options.preset || "passport_in");
    const preset = PHOTO_PRESETS[presetKey];
    let tileW = preset ? preset.widthMm : Number(options.widthMm || 35);
    let tileH = preset ? preset.heightMm : Number(options.heightMm || 45);
    if (presetKey === "custom") {
      tileW = Number(options.widthMm);
      tileH = Number(options.heightMm);
    }

    if (!Number.isFinite(tileW) || !Number.isFinite(tileH) || tileW < 10 || tileH < 10 || tileW > 195 || tileH > 282) {
      throw new Error("Photo dimensions must be between 10 mm and 195×282 mm to fit cleanly on A4.");
    }

    const marginMm = Math.max(3, Math.min(25, Number(options.marginMm ?? 8)));
    const spacingMm = Math.max(0, Math.min(20, Number(options.spacingMm ?? 3)));
    const printableW = A4_MM.width - marginMm * 2;
    const printableH = A4_MM.height - marginMm * 2;

    const perRow = Math.max(1, Math.floor((printableW + spacingMm) / (tileW + spacingMm)));
    const perCol = Math.max(1, Math.floor((printableH + spacingMm) / (tileH + spacingMm)));
    const perPage = perRow * perCol;

    const defaultCopies = Math.max(1, Math.min(100, Math.round(Number(options.copiesPerPhoto || 1))));
    const queue = [];
    items.forEach((item, photoIndex) => {
      const copies = Math.max(1, Math.min(100, Math.round(Number(item?.copies ?? defaultCopies))));
      for (let c = 0; c < copies; c++) {
        queue.push({ photoIndex, name: item?.name || `Photo ${photoIndex + 1}`, copyNumber: c + 1 });
      }
    });

    const totalGridW = perRow * tileW + (perRow - 1) * spacingMm;
    const startX = (A4_MM.width - totalGridW) / 2;

    const sheets = [];
    for (let start = 0; start < queue.length; start += perPage) {
      const tiles = [];
      for (let slot = 0; slot < perPage && start + slot < queue.length; slot++) {
        const col = slot % perRow;
        const row = Math.floor(slot / perRow);
        tiles.push({
          ...queue[start + slot],
          xMm: Number((startX + col * (tileW + spacingMm)).toFixed(2)),
          yMm: Number((marginMm + row * (tileH + spacingMm)).toFixed(2)),
          wMm: Number(tileW.toFixed(2)),
          hMm: Number(tileH.toFixed(2)),
        });
      }
      sheets.push({ pageNumber: sheets.length + 1, tiles });
    }

    return {
      preset: presetKey,
      tileWidthMm: tileW,
      tileHeightMm: tileH,
      marginMm,
      spacingMm,
      cuttingGuides: options.cuttingGuides !== false,
      perRow,
      perCol,
      perPage,
      totalTiles: queue.length,
      totalPages: sheets.length,
      sheets,
    };
  }

  async function buildPhotoSheetPdf(photoImages, layout) {
    const lib = PDFLib || (typeof window !== "undefined" ? window.PDFLib : null);
    if (!lib || !lib.PDFDocument) throw new Error("PDF library (pdf-lib) is required to build photo sheets.");
    const { PDFDocument, rgb } = lib;

    const doc = await PDFDocument.create();
    const a4W = mmToPt(A4_MM.width);
    const a4H = mmToPt(A4_MM.height);

    const embeddedList = [];
    for (const img of photoImages) {
      const bytes = img.bytes instanceof Uint8Array ? img.bytes : new Uint8Array(img.bytes);
      const isPng = /png/i.test(img.mime || "");
      embeddedList.push(isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes));
    }

    for (const sheet of layout.sheets) {
      const page = doc.addPage([a4W, a4H]);
      for (const tile of sheet.tiles) {
        const emb = embeddedList[tile.photoIndex];
        if (!emb) continue;
        const boxX = mmToPt(tile.xMm);
        const boxW = mmToPt(tile.wMm);
        const boxH = mmToPt(tile.hMm);
        const boxY = a4H - mmToPt(tile.yMm) - boxH;

        const scale = Math.min(boxW / emb.width, boxH / emb.height);
        const drawW = emb.width * scale;
        const drawH = emb.height * scale;
        page.drawImage(emb, {
          x: boxX + (boxW - drawW) / 2,
          y: boxY + (boxH - drawH) / 2,
          width: drawW,
          height: drawH,
        });

        if (layout.cuttingGuides) {
          page.drawRectangle({
            x: boxX,
            y: boxY,
            width: boxW,
            height: boxH,
            borderColor: rgb(0.55, 0.6, 0.68),
            borderWidth: 0.45,
          });
        }
      }
    }
    return await doc.save({ useObjectStreams: true });
  }

  // ---- Pure RGBA Image Processing & Scan Enhancement ----

  function computeLocalIllumination(lums, width, height, radius) {
    const r = Math.max(4, Math.min(40, Math.round(radius)));
    const temp = new Float32Array(lums.length);
    const out = new Float32Array(lums.length);

    // Horizontal running max-mean estimate (suppresses thin dark text while tracking shadow illumination)
    for (let y = 0; y < height; y++) {
      const rowOffset = y * width;
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let cnt = 0;
        let localMax = 0;
        const x0 = Math.max(0, x - r);
        const x1 = Math.min(width - 1, x + r);
        const step = Math.max(1, Math.floor((x1 - x0) / 8));
        for (let k = x0; k <= x1; k += step) {
          const v = lums[rowOffset + k];
          sum += v;
          cnt++;
          if (v > localMax) localMax = v;
        }
        temp[rowOffset + x] = 0.68 * localMax + 0.32 * (sum / Math.max(1, cnt));
      }
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let cnt = 0;
        let localMax = 0;
        const y0 = Math.max(0, y - r);
        const y1 = Math.min(height - 1, y + r);
        const step = Math.max(1, Math.floor((y1 - y0) / 8));
        for (let k = y0; k <= y1; k += step) {
          const v = temp[k * width + x];
          sum += v;
          cnt++;
          if (v > localMax) localMax = v;
        }
        out[y * width + x] = 0.65 * localMax + 0.35 * (sum / Math.max(1, cnt));
      }
    }
    return out;
  }

  function enhanceScanPixels(data, width, height, opts = {}) {
    const whiten = opts.whiten !== false;
    const contrast = Number(opts.contrast ?? 1.25);
    const sharpenAmount = Number(opts.sharpen ?? 0.35);
    const n = width * height;
    const lums = new Float32Array(n);

    for (let p = 0; p < n; p++) {
      const i = p * 4;
      lums[p] = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    }

    const env = whiten ? computeLocalIllumination(lums, width, height, Math.min(width, height) * 0.04) : null;
    const srcCopy = sharpenAmount > 0 ? new Uint8ClampedArray(data) : null;

    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const gain = env ? 255 / Math.max(60, env[p]) : 1;
      for (let c = 0; c < 3; c++) {
        let v = data[i + c] * gain;
        v = (v - 128) * contrast + 128;
        if (whiten && v > 224) v = 255;
        data[i + c] = Math.max(0, Math.min(255, Math.round(v)));
      }
    }

    if (sharpenAmount > 0 && srcCopy && width > 2 && height > 2) {
      const curr = new Uint8ClampedArray(data);
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const i = (y * width + x) * 4;
          for (let c = 0; c < 3; c++) {
            const center = curr[i + c];
            const neighbors =
              (curr[((y - 1) * width + x) * 4 + c] +
                curr[((y + 1) * width + x) * 4 + c] +
                curr[(y * width + x - 1) * 4 + c] +
                curr[(y * width + x + 1) * 4 + c]) *
              0.25;
            const sharp = center + (center - neighbors) * sharpenAmount;
            data[i + c] = Math.max(0, Math.min(255, Math.round(sharp)));
          }
        }
      }
    }
    return data;
  }

  function adjustImagePixels(data, width, height, opts = {}) {
    const brightness = Number(opts.brightness || 0); // -100 to +100
    const contrastVal = Number(opts.contrast || 0); // -100 to +100
    const factor = (259 * (contrastVal + 255)) / (255 * (259 - contrastVal));
    const grayscale = Boolean(opts.grayscale);
    const invert = Boolean(opts.invert);
    const whiten = Boolean(opts.whitenBackground);

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i] + brightness;
      let g = data[i + 1] + brightness;
      let b = data[i + 2] + brightness;

      r = factor * (r - 128) + 128;
      g = factor * (g - 128) + 128;
      b = factor * (b - 128) + 128;

      if (grayscale) {
        const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = y;
        g = y;
        b = y;
      }
      if (whiten) {
        const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        if (y > 218) {
          r = 255;
          g = 255;
          b = 255;
        }
      }
      if (invert) {
        r = 255 - r;
        g = 255 - g;
        b = 255 - b;
      }
      data[i] = Math.max(0, Math.min(255, Math.round(r)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
    }
    return data;
  }

  function detectDocumentBounds(data, width, height, padding = 4) {
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    // Detect content vs margin pixels (< 242 luminance)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (data[i + 3] < 20) continue;
        const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        if (lum < 242) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) {
      return { x: 0, y: 0, width, height, found: false };
    }
    const x = Math.max(0, minX - padding);
    const y = Math.max(0, minY - padding);
    const right = Math.min(width - 1, maxX + padding);
    const bottom = Math.min(height - 1, maxY + padding);
    return { x, y, width: right - x + 1, height: bottom - y + 1, found: true };
  }

  function solveLinearSystem8(A, b) {
    const n = 8;
    const M = A.map((row, idx) => [...row, b[idx]]);
    for (let col = 0; col < n; col++) {
      let maxRow = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) maxRow = r;
      }
      const tmp = M[col];
      M[col] = M[maxRow];
      M[maxRow] = tmp;
      const pivot = M[col][col];
      if (Math.abs(pivot) < 1e-10) throw new Error("Degenerate corner points for perspective warp.");
      for (let r = col + 1; r < n; r++) {
        const f = M[r][col] / pivot;
        for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
      }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let sum = M[i][n];
      for (let j = i + 1; j < n; j++) sum -= M[i][j] * x[j];
      x[i] = sum / M[i][i];
    }
    return x;
  }

  // Maps destination rectangle [0..dstW, 0..dstH] back to 4 source corners [{x,y} TL, TR, BR, BL]
  function warpPerspectiveRgba(srcData, srcW, srcH, srcCorners, dstW, dstH) {
    if (!Array.isArray(srcCorners) || srcCorners.length !== 4) {
      throw new Error("Four corner points [TL, TR, BR, BL] are required.");
    }
    const dstCorners = [
      { x: 0, y: 0 },
      { x: dstW - 1, y: 0 },
      { x: dstW - 1, y: dstH - 1 },
      { x: 0, y: dstH - 1 },
    ];
    const A = [];
    const b = [];
    for (let i = 0; i < 4; i++) {
      const { x: u, y: v } = dstCorners[i];
      const { x, y } = srcCorners[i];
      A.push([u, v, 1, 0, 0, 0, -x * u, -x * v]);
      b.push(x);
      A.push([0, 0, 0, u, v, 1, -y * u, -y * v]);
      b.push(y);
    }
    const h = solveLinearSystem8(A, b);
    const out = new Uint8ClampedArray(dstW * dstH * 4);

    for (let v = 0; v < dstH; v++) {
      for (let u = 0; u < dstW; u++) {
        const denom = h[6] * u + h[7] * v + 1;
        const sx = (h[0] * u + h[1] * v + h[2]) / denom;
        const sy = (h[3] * u + h[4] * v + h[5]) / denom;
        const x0 = Math.floor(sx);
        const y0 = Math.floor(sy);
        const x1 = Math.min(srcW - 1, Math.max(0, x0 + 1));
        const y1 = Math.min(srcH - 1, Math.max(0, y0 + 1));
        const cx0 = Math.min(srcW - 1, Math.max(0, x0));
        const cy0 = Math.min(srcH - 1, Math.max(0, y0));
        const fx = Math.max(0, Math.min(1, sx - x0));
        const fy = Math.max(0, Math.min(1, sy - y0));

        const di = (v * dstW + u) * 4;
        const i00 = (cy0 * srcW + cx0) * 4;
        const i10 = (cy0 * srcW + x1) * 4;
        const i01 = (y1 * srcW + cx0) * 4;
        const i11 = (y1 * srcW + x1) * 4;
        for (let c = 0; c < 4; c++) {
          const val =
            (1 - fx) * (1 - fy) * srcData[i00 + c] +
            fx * (1 - fy) * srcData[i10 + c] +
            (1 - fx) * fy * srcData[i01 + c] +
            fx * fy * srcData[i11 + c];
          out[di + c] = Math.round(val);
        }
      }
    }
    return out;
  }

  return {
    A4_MM,
    PHOTO_PRESETS,
    mmToPt,
    computePhotoSheetLayout,
    buildPhotoSheetPdf,
    enhanceScanPixels,
    adjustImagePixels,
    detectDocumentBounds,
    warpPerspectiveRgba,
  };
});
