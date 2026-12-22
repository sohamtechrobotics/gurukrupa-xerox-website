/* Gurukrupa Xerox & Soham Multiservices — AI-Powered Print Studio UI & Execution Controller */
(() => {
  "use strict";

  const WORKSPACE_ROOT_ID = "printStudioWorkspace";
  const MAX_UNDO = 12;
  const PREVIEW_SCALE = 1.35;
  const THUMB_BATCH_SIZE = 12;

  const state = {
    originals: [],
    edited: [],
    activeIndex: 0,
    activePage: 1,
    activePageCount: 1,
    thumbLimit: THUMB_BATCH_SIZE,
    compareMode: "edited", // "edited" | "split"
    activeTab: "ai", // "ai" | "pdf" | "image" | "scan"
    undoStack: [],
    redoStack: [],
    blankPages: [],
    perspectiveMode: false,
    perspectivePoints: [],
    lastDisplayedDrawMeta: null,
    aiHistory: [],
    busy: false,
    watermarkImageBytes: null,
    watermarkImageMime: "",
    activePdfDoc: null,
    activePdfFileRef: null,
  };

  function $id(id) {
    return document.getElementById(id);
  }

  function extOf(name) {
    return String(name || "").split(".").pop().toLowerCase();
  }

  function isPdf(file) {
    return extOf(file?.name) === "pdf" || file?.type === "application/pdf";
  }

  function isImage(file) {
    return ["jpg", "jpeg", "png"].includes(extOf(file?.name)) || /^image\/(jpeg|png)$/i.test(file?.type || "");
  }

  function formatBytes(b) {
    const n = Number(b || 0);
    return n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`;
  }

  function setBusy(busy, label = "", pct = 0) {
    state.busy = Boolean(busy);
    const barWrap = $id("studioProgressWrap");
    const barFill = $id("studioProgressFill");
    const barText = $id("studioProgressText");
    if (barWrap) barWrap.classList.toggle("hidden", !busy);
    if (barFill) barFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    if (barText && label) barText.textContent = label;
    document.querySelectorAll("#printStudioWorkspace [data-studio-op]").forEach((btn) => {
      btn.disabled = state.busy;
    });
  }

  function showStudioNotice(msg, kind = "info") {
    const el = $id("studioNotice");
    if (!el) return;
    el.textContent = msg;
    el.className = `studio-notice ${kind}`;
  }

  async function destroyCachedPdfDoc() {
    if (state.activePdfDoc && typeof state.activePdfDoc.destroy === "function") {
      await state.activePdfDoc.destroy().catch(() => {});
    }
    state.activePdfDoc = null;
    state.activePdfFileRef = null;
  }

  async function getPdfJsDoc(file) {
    if (!window.pdfjsLib) throw new Error("PDF.js preview engine is not loaded.");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    if (state.activePdfFileRef === file && state.activePdfDoc) {
      return state.activePdfDoc;
    }
    await destroyCachedPdfDoc();
    const data = new Uint8Array(await file.arrayBuffer());
    const task = window.pdfjsLib.getDocument({ data });
    const pdf = await task.promise;
    state.activePdfDoc = pdf;
    state.activePdfFileRef = file;
    return pdf;
  }

  async function getTempPdfJsDoc(bytes) {
    if (!window.pdfjsLib) throw new Error("PDF.js preview engine is not loaded.");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    return await window.pdfjsLib.getDocument({ data: new Uint8Array(bytes) }).promise;
  }

  function loadHtmlImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(`Could not decode image ${file.name}.`));
      };
      img.src = url;
    });
  }

  async function fileToCanvas(file, pageNum = 1, scale = PREVIEW_SCALE) {
    if (isPdf(file)) {
      const pdf = await getPdfJsDoc(file);
      const pNum = Math.max(1, Math.min(pdf.numPages, pageNum));
      const page = await pdf.getPage(pNum);
      const vp = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(vp.width));
      canvas.height = Math.max(1, Math.round(vp.height));
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      page.cleanup?.();
      const baseVp = page.getViewport({ scale: 1 });
      return { canvas, pageCount: pdf.numPages, widthPt: baseVp.width, heightPt: baseVp.height };
    }
    const img = await loadHtmlImage(file);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    return { canvas, pageCount: 1, widthPt: canvas.width * 0.75, heightPt: canvas.height * 0.75 };
  }

  function canvasToBlob(canvas, mime = "image/jpeg", quality = 0.9) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas export failed."));
      }, mime, quality);
    });
  }

  async function canvasToBytes(canvas, mime = "image/jpeg", quality = 0.88) {
    const blob = await canvasToBlob(canvas, mime, quality);
    return new Uint8Array(await blob.arrayBuffer());
  }

  function makeEditedFile(bytes, name, mime = "application/pdf") {
    return new File([bytes], name, { type: mime, lastModified: Date.now() });
  }

  function buildEditedName(baseName, suffix, newExt = null) {
    const dot = baseName.lastIndexOf(".");
    const stem = (dot > 0 ? baseName.slice(0, dot) : baseName).replace(/-studio.*$/i, "");
    const ext = newExt || (dot > 0 ? baseName.slice(dot + 1) : "pdf");
    return `${stem}-${suffix}.${ext}`;
  }

  function pushUndoSnapshot(label) {
    state.undoStack.push({
      label,
      files: state.edited.slice(),
      activeIndex: state.activeIndex,
      activePage: state.activePage,
    });
    if (state.undoStack.length > MAX_UNDO) state.undoStack.shift();
    state.redoStack = [];
  }

  function syncEditedToPrintOrder(messageNote = null) {
    if (typeof window.setSelectedPrintFiles === "function") {
      // If all edited files satisfy the backend <= 10 files & <= 15MB limit, sync directly into Stage 1/2/3!
      const validForOrder = state.edited.length <= 10 && state.edited.every((f) => f.size > 0 && f.size <= 15 * 1024 * 1024);
      if (validForOrder) {
        window.setSelectedPrintFiles(state.edited.slice(), messageNote);
      } else if (messageNote) {
        showStudioNotice(
          `${messageNote} Note: ${state.edited.length} source files are loaded in Studio — merge or arrange them into ≤10 PDFs (max 15 MB each) before sending to Print Checkout.`,
          "info",
        );
      }
    }
    updateUndoRedoButtons();
  }

  function updateUndoRedoButtons() {
    const undoBtn = $id("studioUndoBtn");
    const redoBtn = $id("studioRedoBtn");
    const resetBtn = $id("studioResetBtn");
    if (undoBtn) undoBtn.disabled = state.busy || state.undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = state.busy || state.redoStack.length === 0;
    if (resetBtn) resetBtn.disabled = state.busy || state.originals.length === 0;
  }

  function replaceActiveFile(newFile, actionLabel) {
    pushUndoSnapshot(actionLabel);
    state.edited = state.edited.map((f, idx) => (idx === state.activeIndex ? newFile : f));
    state.activePage = 1;
    state.blankPages = [];
    state.perspectiveMode = false;
    state.perspectivePoints = [];
    syncEditedToPrintOrder(`Applied: ${actionLabel}`);
    refreshStudioView();
  }

  function replaceAllEditedFiles(newFiles, actionLabel) {
    pushUndoSnapshot(actionLabel);
    state.edited = newFiles.slice();
    state.activeIndex = 0;
    state.activePage = 1;
    state.blankPages = [];
    syncEditedToPrintOrder(`Applied: ${actionLabel}`);
    refreshStudioView();
  }

  // ---- Core Execution Operations ----

  async function runPdfRasterTransform(mode, opts = {}) {
    const file = state.edited[state.activeIndex];
    if (!file || !isPdf(file)) throw new Error("Select a PDF document first.");

    const pdfApi = window.GKXStudioPdf;
    const { PDFDocument } = window.PDFLib;
    const srcBytes = new Uint8Array(await file.arrayBuffer());
    const pdfJs = await getTempPdfJsDoc(srcBytes);
    const total = pdfJs.numPages;

    const scale = mode === "compress" ? Number(opts.dpi || 115) / 72 : Number(opts.scale || 1.75);
    const quality = mode === "compress" ? Number(opts.quality || 0.62) : 0.86;
    const outDoc = await PDFDocument.create();

    let smartDarkCount = 0;

    try {
      for (let p = 1; p <= total; p++) {
        setBusy(true, `Processing page ${p} of ${total} (${mode})…`, Math.round((p / total) * 90));
        const page = await pdfJs.getPage(p);
        const origVp = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        page.cleanup?.();

        if (mode !== "compress") {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          if (mode === "invert_full") {
            pdfApi.invertFullRgbPixels(imgData.data);
          } else if (mode === "invert_smart") {
            const res = pdfApi.invertSmartBackgroundAwarePixels(imgData.data, { contrast: opts.contrast || 1.15 });
            if (res.detectedDarkBackground) smartDarkCount++;
          } else if (mode === "grayscale") {
            pdfApi.grayscalePixels(imgData.data);
          } else if (mode === "bw_threshold") {
            pdfApi.blackAndWhiteThresholdPixels(imgData.data, opts.threshold || 165);
          } else if (mode === "eco_ink") {
            pdfApi.printerFriendlyEcoPixels(imgData.data, opts.threshold || 195);
          } else if (mode === "scan_enhance") {
            window.GKXStudioImage.enhanceScanPixels(imgData.data, canvas.width, canvas.height, opts);
          }
          ctx.putImageData(imgData, 0, 0);
        }

        const jpgBytes = await canvasToBytes(canvas, "image/jpeg", quality);
        const emb = await outDoc.embedJpg(jpgBytes);
        const pdfPage = outDoc.addPage([origVp.width, origVp.height]);
        pdfPage.drawImage(emb, { x: 0, y: 0, width: origVp.width, height: origVp.height });
        canvas.width = 0;
        canvas.height = 0;
      }

      setBusy(true, "Finalizing edited PDF…", 95);
      const outBytes = await outDoc.save({ useObjectStreams: true });
      const newFile = makeEditedFile(outBytes, buildEditedName(file.name, mode, "pdf"), "application/pdf");

      const sizeNote =
        mode === "compress"
          ? ` (${formatBytes(file.size)} → ${formatBytes(newFile.size)})`
          : mode === "invert_smart"
          ? ` (${smartDarkCount}/${total} dark-background page(s) whitened cleanly; check preview)`
          : "";
      replaceActiveFile(newFile, `${mode}${sizeNote}`);
      showStudioNotice(`Completed ${mode}${sizeNote}. Original file preserved safely.`, "success");
    } finally {
      await pdfJs.destroy().catch(() => {});
      setBusy(false);
    }
  }

  async function runImageCanvasTransform(label, transformFn, targetMime = null) {
    const file = state.edited[state.activeIndex];
    if (!file || !isImage(file)) throw new Error("Select an image (JPG/PNG) first.");
    setBusy(true, `Applying ${label}…`, 35);
    try {
      const { canvas } = await fileToCanvas(file, 1, 1);
      const outCanvas = (await transformFn(canvas)) || canvas;
      const mime = targetMime || (extOf(file.name) === "png" ? "image/png" : "image/jpeg");
      const outExt = mime === "image/png" ? "png" : "jpg";
      const quality = Number($id("imgCompressQuality")?.value || 0.9);
      const bytes = await canvasToBytes(outCanvas, mime, quality);
      const newFile = makeEditedFile(bytes, buildEditedName(file.name, label.replace(/[^a-z0-9]+/gi, "-").toLowerCase(), outExt), mime);
      replaceActiveFile(newFile, `${label} (${formatBytes(file.size)} → ${formatBytes(newFile.size)})`);
      showStudioNotice(`Applied ${label} (${formatBytes(newFile.size)}).`, "success");
    } finally {
      setBusy(false);
    }
  }

  async function executeStructuredOperation(step) {
    const pdfApi = window.GKXStudioPdf;
    const imgApi = window.GKXStudioImage;
    const file = state.edited[state.activeIndex];
    const op = String(step?.op || "").toLowerCase();

    if (op === "merge") {
      const pdfs = state.edited.filter(isPdf);
      if (pdfs.length < 2) throw new Error("Need at least 2 PDFs uploaded to merge.");
      setBusy(true, `Merging ${pdfs.length} PDFs cleanly…`, 45);
      const buffers = await Promise.all(pdfs.map(async (f) => new Uint8Array(await f.arrayBuffer())));
      const merged = await pdfApi.mergePdfs(buffers);
      replaceAllEditedFiles([makeEditedFile(merged, "merged-documents.pdf")], "Merge PDFs");
      return;
    }

    if (op === "images_to_pdf") {
      const imgs = state.edited.filter(isImage);
      if (!imgs.length) throw new Error("Upload JPG/PNG images to convert to PDF.");
      setBusy(true, `Converting ${imgs.length} image(s) to A4 PDF…`, 45);
      const items = await Promise.all(
        imgs.map(async (f) => ({ bytes: new Uint8Array(await f.arrayBuffer()), mime: f.type || extOf(f.name) })),
      );
      const out = await pdfApi.imagesToPdf(items, { pageSize: step.pageSize || "A4", marginMm: step.marginMm ?? 8 });
      replaceAllEditedFiles([makeEditedFile(out, "images-combined.pdf")], "Images to PDF");
      return;
    }

    if (op === "photo_sheet_a4") {
      const imgs = state.edited.filter(isImage);
      if (!imgs.length) throw new Error("Upload photos (JPG/PNG) to build A4 photo sheets.");
      setBusy(true, `Arranging ${imgs.length} photo(s) onto A4 sheets…`, 40);
      const prepared = await Promise.all(
        imgs.map(async (f) => {
          // Ensure clean JPG/PNG bytes via canvas if dimensions/orientation normalization needed
          const bytes = new Uint8Array(await f.arrayBuffer());
          return {
            name: f.name,
            copies: Number(step.copiesPerPhoto || $id("photoCopiesInput")?.value || 1),
            bytes,
            mime: f.type || (extOf(f.name) === "png" ? "image/png" : "image/jpeg"),
          };
        }),
      );
      const layout = imgApi.computePhotoSheetLayout(prepared, {
        preset: step.preset || $id("photoPresetSelect")?.value || "passport_in",
        widthMm: step.widthMm || Number($id("photoCustomW")?.value || 35),
        heightMm: step.heightMm || Number($id("photoCustomH")?.value || 45),
        copiesPerPhoto: Number(step.copiesPerPhoto || $id("photoCopiesInput")?.value || 1),
        spacingMm: Number(step.spacingMm ?? $id("photoSpacingInput")?.value ?? 3),
        marginMm: Number(step.marginMm ?? $id("photoMarginInput")?.value ?? 8),
        cuttingGuides: step.cuttingGuides !== undefined ? Boolean(step.cuttingGuides) : Boolean($id("photoCuttingGuides")?.checked),
      });
      setBusy(true, `Rendering ${layout.totalTiles} tiles across ${layout.totalPages} A4 sheet(s)…`, 75);
      const sheetPdf = await imgApi.buildPhotoSheetPdf(prepared, layout);
      const outFile = makeEditedFile(sheetPdf, `photo-sheet-${layout.preset}-${layout.totalPages}p.pdf`);
      replaceAllEditedFiles([outFile], `A4 Photo Sheet (${layout.totalTiles} photos on ${layout.totalPages} sheet(s))`);
      showStudioNotice(`Created ${layout.totalPages} A4 sheet(s) containing ${layout.totalTiles} photo print(s) (${layout.perRow}×${layout.perCol} per page).`, "success");
      return;
    }

    if (op === "image_adjust") {
      await runImageCanvasTransform("Image Adjust", (c) => {
        const ctx = c.getContext("2d", { willReadFrequently: true });
        const d = ctx.getImageData(0, 0, c.width, c.height);
        imgApi.adjustImagePixels(d.data, c.width, c.height, {
          brightness: Number(step.brightness || 0),
          contrast: Number(step.contrast || 0),
          whitenBackground: Boolean(step.whitenBackground),
          grayscale: Boolean(step.grayscale),
        });
        ctx.putImageData(d, 0, 0);
        const angle = Number(step.straightenDeg || 0);
        if (Math.abs(angle) > 0.2) {
          const rad = (angle * Math.PI) / 180;
          const rc = document.createElement("canvas");
          rc.width = c.width;
          rc.height = c.height;
          const rctx = rc.getContext("2d");
          rctx.fillStyle = "#ffffff";
          rctx.fillRect(0, 0, rc.width, rc.height);
          rctx.translate(rc.width / 2, rc.height / 2);
          rctx.rotate(rad);
          rctx.drawImage(c, -c.width / 2, -c.height / 2);
          return rc;
        }
        return c;
      });
      return;
    }

    if (op === "image_crop") {
      await runImageCanvasTransform("Trim Crop", (c) => {
        const pct = Math.max(1, Math.min(35, Number(step.trimPercent || 5))) / 100;
        const x = Math.round(c.width * pct);
        const y = Math.round(c.height * pct);
        const w = Math.max(20, c.width - x * 2);
        const h = Math.max(20, c.height - y * 2);
        const out = document.createElement("canvas");
        out.width = w;
        out.height = h;
        out.getContext("2d").drawImage(c, x, y, w, h, 0, 0, w, h);
        return out;
      });
      return;
    }

    if (op === "image_resize") {
      await runImageCanvasTransform("Resize Image", (c) => {
        const targetW = Math.max(100, Math.min(4000, Number(step.widthPx || c.width)));
        const targetH = Math.max(20, Math.round((c.height / c.width) * targetW));
        const out = document.createElement("canvas");
        out.width = targetW;
        out.height = targetH;
        out.getContext("2d").drawImage(c, 0, 0, targetW, targetH);
        return out;
      });
      return;
    }

    if (op === "image_convert") {
      const mime = step.format === "image/png" ? "image/png" : "image/jpeg";
      await runImageCanvasTransform("Format Convert", (c) => c, mime);
      return;
    }

    if (op === "pdf_to_images") {
      if (!file || !isPdf(file)) throw new Error("Select a PDF file to export pages as PNG images.");
      setBusy(true, "Exporting PDF pages to PNG images…", 15);
      const pdfJs = await getTempPdfJsDoc(new Uint8Array(await file.arrayBuffer()));
      const exported = [];
      try {
        for (let p = 1; p <= pdfJs.numPages; p++) {
          setBusy(true, `Rendering PNG page ${p} of ${pdfJs.numPages}…`, Math.round((p / pdfJs.numPages) * 90));
          const page = await pdfJs.getPage(p);
          const vp = page.getViewport({ scale: 2 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          page.cleanup?.();
          const pngBytes = await canvasToBytes(canvas, "image/png");
          exported.push(makeEditedFile(pngBytes, buildEditedName(file.name, `page-${p}`, "png"), "image/png"));
          canvas.width = 0;
          canvas.height = 0;
        }
        exported.slice(0, 5).forEach((f) => triggerFileDownload(f));
        showStudioNotice(`Exported ${exported.length} PNG page image(s). Download started for first ${Math.min(5, exported.length)} page(s); you can also switch them in Studio.`, "success");
        if (exported.length <= 10) {
          replaceAllEditedFiles(exported, "PDF to Images");
        }
      } finally {
        await pdfJs.destroy().catch(() => {});
        setBusy(false);
      }
      return;
    }

    // All PDF-specific operations below ensure active file is PDF (or auto-convert image to PDF when invoked via AI on an image!)
    let targetFile = file;
    if (targetFile && isImage(targetFile) && ["invert_full", "invert_smart", "grayscale", "bw_threshold", "eco_ink", "scan_enhance"].includes(op)) {
      if (op === "scan_enhance") {
        await runImageCanvasTransform("Scan Enhance", (c) => {
          const ctx = c.getContext("2d", { willReadFrequently: true });
          const imgData = ctx.getImageData(0, 0, c.width, c.height);
          imgApi.enhanceScanPixels(imgData.data, c.width, c.height, step);
          ctx.putImageData(imgData, 0, 0);
          if (step.autoCrop) {
            const bounds = imgApi.detectDocumentBounds(imgData.data, c.width, c.height, 8);
            if (bounds.found && bounds.width > 30 && bounds.height > 30) {
              const crop = document.createElement("canvas");
              crop.width = bounds.width;
              crop.height = bounds.height;
              crop.getContext("2d").drawImage(c, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height);
              return crop;
            }
          }
          return c;
        });
        return;
      }
      await runImageCanvasTransform(op, (c) => {
        const ctx = c.getContext("2d", { willReadFrequently: true });
        const imgData = ctx.getImageData(0, 0, c.width, c.height);
        if (op === "invert_full") pdfApi.invertFullRgbPixels(imgData.data);
        else if (op === "invert_smart") pdfApi.invertSmartBackgroundAwarePixels(imgData.data);
        else if (op === "grayscale") pdfApi.grayscalePixels(imgData.data);
        else if (op === "bw_threshold") pdfApi.blackAndWhiteThresholdPixels(imgData.data, step.threshold || 165);
        else if (op === "eco_ink") pdfApi.printerFriendlyEcoPixels(imgData.data, step.threshold || 195);
        ctx.putImageData(imgData, 0, 0);
        return c;
      });
      return;
    }

    if (!targetFile || !isPdf(targetFile)) {
      if (targetFile && isImage(targetFile)) {
        const bytes = new Uint8Array(await targetFile.arrayBuffer());
        const pdfBytes = await pdfApi.imagesToPdf([{ bytes, mime: targetFile.type || extOf(targetFile.name) }], { pageSize: "A4" });
        targetFile = makeEditedFile(pdfBytes, buildEditedName(targetFile.name, "pdf", "pdf"), "application/pdf");
        replaceActiveFile(targetFile, "Convert image to PDF");
      } else {
        throw new Error("Select a PDF or image document first.");
      }
    }

    const bytes = new Uint8Array(await targetFile.arrayBuffer());

    if (["invert_full", "invert_smart", "grayscale", "bw_threshold", "eco_ink", "compress", "scan_enhance"].includes(op)) {
      await runPdfRasterTransform(op, step);
      return;
    }

    if (op === "rotate") {
      setBusy(true, "Rotating PDF pages…", 45);
      const deg = Number(step.degrees || 90);
      const target = step.pages && step.pages !== "all" ? step.pages : null;
      const out = await pdfApi.rotatePages(bytes, deg, target);
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, "rotated")), `Rotate ${deg}°`);
      return;
    }

    if (op === "auto_orient") {
      setBusy(true, "Detecting and aligning page orientations…", 40);
      const info = await pdfApi.inspectPdf(bytes);
      const portraitCount = info.pages.filter((p) => p.orientation === "portrait").length;
      const targetOrient = portraitCount >= info.pageCount / 2 ? "portrait" : "landscape";
      const mismatched = info.pages.filter((p) => p.orientation !== targetOrient).map((p) => p.pageNumber);
      if (!mismatched.length) {
        showStudioNotice("All pages already share consistent orientation.", "info");
        return;
      }
      const out = await pdfApi.rotatePages(bytes, 90, mismatched);
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, "oriented")), `Auto-orient pages ${mismatched.join(",")}`);
      showStudioNotice(`Rotated ${mismatched.length} mismatched page(s) cleanly to ${targetOrient}.`, "success");
      return;
    }

    if (op === "extract") {
      setBusy(true, "Extracting selected pages…", 45);
      const out = await pdfApi.extractPages(bytes, step.pages);
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, "extracted")), `Extract pages (${step.pages})`);
      return;
    }

    if (op === "delete_pages") {
      setBusy(true, "Deleting selected pages…", 45);
      const out = await pdfApi.deletePages(bytes, step.pages);
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, "trimmed")), `Delete pages (${step.pages})`);
      return;
    }

    if (op === "reorder") {
      setBusy(true, "Reordering pages…", 45);
      const out = await pdfApi.reorderPages(bytes, step.order);
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, "reordered")), "Reorder pages");
      return;
    }

    if (op === "split") {
      setBusy(true, "Splitting PDF by ranges…", 50);
      const parts = await pdfApi.splitPdfByRanges(bytes, step.ranges);
      const splitFiles = parts.map((p, idx) => makeEditedFile(p.bytes, buildEditedName(targetFile.name, `part-${idx + 1}`)));
      splitFiles.forEach((f) => triggerFileDownload(f));
      if (splitFiles.length <= 10) {
        replaceAllEditedFiles(splitFiles, `Split PDF (${parts.length} parts)`);
      }
      showStudioNotice(`Split into ${parts.length} PDF part(s) and started download.`, "success");
      return;
    }

    if (op === "page_numbers") {
      setBusy(true, "Adding page numbers…", 45);
      const out = await pdfApi.addPageNumbers(bytes, step);
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, "numbered")), "Add page numbers");
      return;
    }

    if (op === "watermark_text") {
      setBusy(true, "Applying text watermark…", 45);
      const out = await pdfApi.addTextWatermark(bytes, step);
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, "watermarked")), `Watermark "${step.text}"`);
      return;
    }

    if (op === "watermark_image") {
      if (!state.watermarkImageBytes) throw new Error("Choose a PNG or JPG watermark logo first.");
      setBusy(true, "Applying image watermark…", 45);
      const out = await pdfApi.addImageWatermark(bytes, state.watermarkImageBytes, state.watermarkImageMime, step);
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, "logo-watermark")), "Image watermark");
      return;
    }

    if (op === "nup") {
      const n = Number(step.nUp || 4);
      setBusy(true, `Arranging ${n} pages per A4 sheet…`, 50);
      const out = await pdfApi.imposeNUp(bytes, n, { marginMm: step.marginMm ?? 8, borders: step.borders !== false });
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, `${n}up`)), `${n}-up N-up A4 layout`);
      return;
    }

    if (op === "page_size") {
      setBusy(true, `Converting page size to ${step.size || "A4"}…`, 50);
      const out = await pdfApi.convertPageSizeAndMargins(bytes, step.size || "A4", step.marginMm ?? 10, step.customDimsMm);
      replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, String(step.size || "a4").toLowerCase())), `Page size ${step.size || "A4"}`);
      return;
    }

    if (op === "remove_blank_pages") {
      setBusy(true, "Scanning document for blank pages…", 15);
      const threshold = Number(step.thresholdPercent ?? $id("blankThresholdRange")?.value ?? 0.35);
      const pdfJs = await getTempPdfJsDoc(bytes);
      try {
        const detection = await pdfApi.detectBlankPages(
          pdfJs.numPages,
          async (p) => {
            setBusy(true, `Checking blankness on page ${p}/${pdfJs.numPages}…`, 15 + Math.round((p / pdfJs.numPages) * 65));
            const pg = await pdfJs.getPage(p);
            const vp = pg.getViewport({ scale: 0.45 });
            const c = document.createElement("canvas");
            c.width = Math.max(1, Math.round(vp.width));
            c.height = Math.max(1, Math.round(vp.height));
            const ctx = c.getContext("2d", { willReadFrequently: true });
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, c.width, c.height);
            await pg.render({ canvasContext: ctx, viewport: vp }).promise;
            pg.cleanup?.();
            const d = ctx.getImageData(0, 0, c.width, c.height).data;
            c.width = 0;
            c.height = 0;
            return d;
          },
          threshold,
        );
        state.blankPages = detection.blankPages;
        if (!detection.blankPages.length) {
          showStudioNotice(`Scanned ${pdfJs.numPages} page(s) at ${threshold}% threshold — no blank pages found.`, "info");
          refreshStudioView();
          return;
        }
        if (detection.blankPages.length >= pdfJs.numPages) {
          showStudioNotice("All pages appeared below threshold; raise sensitivity or adjust threshold before deleting.", "warning");
          refreshStudioView();
          return;
        }
        const out = await pdfApi.deletePages(bytes, detection.blankPages);
        replaceActiveFile(makeEditedFile(out, buildEditedName(targetFile.name, "no-blanks")), `Removed blank pages (${detection.blankPages.join(", ")})`);
        showStudioNotice(`Removed ${detection.blankPages.length} blank page(s): ${detection.blankPages.join(", ")}.`, "success");
      } finally {
        await pdfJs.destroy().catch(() => {});
        setBusy(false);
      }
      return;
    }

    if (op === "ocr_searchable_pdf") {
      const ocrApi = window.GKXStudioOcr;
      if (!ocrApi) throw new Error("OCR module is not loaded.");
      const pdfJs = await getTempPdfJsDoc(bytes);
      const pageEntries = [];
      try {
        for (let p = 1; p <= Math.min(pdfJs.numPages, 25); p++) {
          setBusy(true, `Preparing page ${p} for OCR…`, Math.round((p / pdfJs.numPages) * 20));
          const pg = await pdfJs.getPage(p);
          const origVp = pg.getViewport({ scale: 1 });
          const vp = pg.getViewport({ scale: 1.75 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await pg.render({ canvasContext: ctx, viewport: vp }).promise;
          pg.cleanup?.();
          pageEntries.push({ canvas, widthPt: origVp.width, heightPt: origVp.height });
        }
        const res = await ocrApi.runOcrAndBuildSearchablePdf(pageEntries, {
          language: step.language || $id("ocrLanguageSelect")?.value || "eng",
          studioPdf: pdfApi,
          onProgress: (msg, pct) => setBusy(true, msg, pct),
        });
        pageEntries.forEach((e) => { e.canvas.width = 0; e.canvas.height = 0; });
        const ocrOutBox = $id("ocrExtractedText");
        if (ocrOutBox) ocrOutBox.value = res.extractedText || "(No text detected)";
        replaceActiveFile(makeEditedFile(res.pdfBytes, buildEditedName(targetFile.name, "searchable")), `OCR Searchable PDF (${res.wordCount} words)`);
        showStudioNotice(`OCR complete (${res.wordCount} word(s) indexed across ${res.pageCount} page(s)). Searchable PDF saved.`, "success");
      } finally {
        await pdfJs.destroy().catch(() => {});
        setBusy(false);
      }
    }
  }

  function triggerFileDownload(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // ---- Rendering Thumbnails & Preview Canvas ----

  async function refreshStudioView() {
    const root = $id(WORKSPACE_ROOT_ID);
    if (!root) return;

    const files = state.edited;
    const emptyNotice = $id("studioEmptyBanner");
    const editorBody = $id("studioEditorGrid");

    if (!files.length) {
      if (emptyNotice) emptyNotice.classList.remove("hidden");
      if (editorBody) editorBody.classList.add("hidden");
      updateUndoRedoButtons();
      return;
    }

    if (emptyNotice) emptyNotice.classList.add("hidden");
    if (editorBody) editorBody.classList.remove("hidden");

    if (state.activeIndex >= files.length) state.activeIndex = 0;
    const activeFile = files[state.activeIndex];
    const origFile = state.originals[state.activeIndex] || state.originals[0] || null;

    // File chips & Original vs Edited info
    const fileTabs = $id("studioFileTabs");
    if (fileTabs) {
      fileTabs.innerHTML = "";
      files.forEach((f, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `studio-file-chip${idx === state.activeIndex ? " is-active" : ""}`;
        btn.textContent = `${isPdf(f) ? "PDF" : "IMG"} · ${f.name} (${formatBytes(f.size)})`;
        btn.addEventListener("click", () => {
          state.activeIndex = idx;
          state.activePage = 1;
          state.thumbLimit = THUMB_BATCH_SIZE;
          refreshStudioView();
        });
        fileTabs.appendChild(btn);
      });
    }

    const origMetaEl = $id("studioOriginalBadge");
    const editMetaEl = $id("studioEditedBadge");
    if (origMetaEl) {
      origMetaEl.textContent = origFile ? `Original: ${origFile.name} (${formatBytes(origFile.size)})` : "Originals preserved";
    }
    if (editMetaEl) {
      editMetaEl.textContent = `Edited: ${activeFile.name} (${formatBytes(activeFile.size)})`;
    }

    // Draw main edited canvas
    const editCanvas = $id("studioPreviewCanvas");
    const origCanvas = $id("studioOriginalCanvas");
    const origPane = $id("studioOriginalPane");
    if (origPane) origPane.classList.toggle("hidden", state.compareMode !== "split");

    try {
      const rendered = await fileToCanvas(activeFile, state.activePage, PREVIEW_SCALE);
      state.activePageCount = rendered.pageCount;
      if (state.activePage > rendered.pageCount) state.activePage = rendered.pageCount;

      if (editCanvas) {
        editCanvas.width = rendered.canvas.width;
        editCanvas.height = rendered.canvas.height;
        const ctx = editCanvas.getContext("2d");
        ctx.drawImage(rendered.canvas, 0, 0);
        // Draw perspective overlay markers if picking 4 corners
        if (state.perspectiveMode && state.perspectivePoints.length) {
          ctx.strokeStyle = "#D4AF37";
          ctx.lineWidth = 3;
          ctx.beginPath();
          state.perspectivePoints.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          if (state.perspectivePoints.length === 4) ctx.closePath();
          ctx.stroke();
          state.perspectivePoints.forEach((pt, idx) => {
            ctx.fillStyle = "#D4AF37";
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#071A33";
            ctx.font = "bold 11px sans-serif";
            ctx.fillText(String(idx + 1), pt.x - 3, pt.y + 4);
          });
        }
      }
      rendered.canvas.width = 0;
      rendered.canvas.height = 0;

      if (state.compareMode === "split" && origFile && origCanvas) {
        try {
          const origR = await fileToCanvas(origFile, Math.min(state.activePage, 10000), PREVIEW_SCALE * 0.85);
          origCanvas.width = origR.canvas.width;
          origCanvas.height = origR.canvas.height;
          origCanvas.getContext("2d").drawImage(origR.canvas, 0, 0);
          origR.canvas.width = 0;
          origR.canvas.height = 0;
        } catch (_) {}
      }

      const pageInfo = $id("studioPageIndicator");
      if (pageInfo) pageInfo.textContent = `Page ${state.activePage} of ${state.activePageCount}`;
      const dimInfo = $id("studioDimInfo");
      if (dimInfo) {
        const wMm = Math.round((rendered.widthPt * 25.4) / 72);
        const hMm = Math.round((rendered.heightPt * 25.4) / 72);
        dimInfo.textContent = `${state.activePageCount} page(s) · ~${wMm}×${hMm} mm`;
      }
    } catch (err) {
      showStudioNotice(err?.message || "Could not preview document.", "error");
    }

    await renderThumbnails(activeFile);
    updateUndoRedoButtons();
  }

  async function renderThumbnails(activeFile) {
    const strip = $id("studioThumbList");
    if (!strip) return;
    strip.innerHTML = "";

    const total = isPdf(activeFile) ? state.activePageCount : 1;
    const limit = Math.min(total, state.thumbLimit);

    for (let p = 1; p <= limit; p++) {
      const card = document.createElement("div");
      card.className = `studio-thumb-card${p === state.activePage ? " is-active" : ""}${state.blankPages.includes(p) ? " is-blank" : ""}`;
      card.innerHTML = `
        <button type="button" class="studio-thumb-select" data-page="${p}" title="View page ${p}">
          <canvas width="90" height="120"></canvas>
          <span>Page ${p}${state.blankPages.includes(p) ? " · Blank" : ""}</span>
        </button>
        ${
          isPdf(activeFile)
            ? `<div class="studio-thumb-actions">
                <button type="button" title="Rotate +90°" data-pg-rot="${p}">↻</button>
                <button type="button" title="Move Up" data-pg-up="${p}" ${p === 1 ? "disabled" : ""}>↑</button>
                <button type="button" title="Move Down" data-pg-down="${p}" ${p === total ? "disabled" : ""}>↓</button>
                <button type="button" title="Delete Page" data-pg-del="${p}" ${total === 1 ? "disabled" : ""}>✕</button>
              </div>`
            : ""
        }
      `;
      strip.appendChild(card);

      try {
        const thumbRes = await fileToCanvas(activeFile, p, 0.28);
        const target = card.querySelector("canvas");
        if (target) {
          target.width = thumbRes.canvas.width;
          target.height = thumbRes.canvas.height;
          target.getContext("2d").drawImage(thumbRes.canvas, 0, 0);
        }
        thumbRes.canvas.width = 0;
        thumbRes.canvas.height = 0;
      } catch (_) {}
    }

    if (total > limit) {
      const more = document.createElement("button");
      more.type = "button";
      more.className = "studio-btn-outline studio-load-more";
      more.textContent = `Load more pages (${limit}/${total})`;
      more.addEventListener("click", () => {
        state.thumbLimit += THUMB_BATCH_SIZE;
        renderThumbnails(activeFile);
      });
      strip.appendChild(more);
    }

    strip.querySelectorAll("[data-page]").forEach((b) => {
      b.addEventListener("click", () => {
        state.activePage = Number(b.getAttribute("data-page"));
        refreshStudioView();
      });
    });
    strip.querySelectorAll("[data-pg-rot]").forEach((b) => {
      b.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "rotate", degrees: 90, pages: [Number(b.getAttribute("data-pg-rot"))] })));
    });
    strip.querySelectorAll("[data-pg-del]").forEach((b) => {
      b.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "delete_pages", pages: [Number(b.getAttribute("data-pg-del"))] })));
    });
    strip.querySelectorAll("[data-pg-up]").forEach((b) => {
      b.addEventListener("click", () => {
        const p = Number(b.getAttribute("data-pg-up"));
        if (p <= 1) return;
        const order = Array.from({ length: total }, (_, i) => i + 1);
        [order[p - 2], order[p - 1]] = [order[p - 1], order[p - 2]];
        runSafely(() => executeStructuredOperation({ op: "reorder", order }));
      });
    });
    strip.querySelectorAll("[data-pg-down]").forEach((b) => {
      b.addEventListener("click", () => {
        const p = Number(b.getAttribute("data-pg-down"));
        if (p >= total) return;
        const order = Array.from({ length: total }, (_, i) => i + 1);
        [order[p - 1], order[p]] = [order[p], order[p - 1]];
        runSafely(() => executeStructuredOperation({ op: "reorder", order }));
      });
    });
  }

  async function runSafely(fn) {
    if (state.busy) return;
    try {
      await fn();
    } catch (err) {
      showStudioNotice(err?.message || "Document operation could not complete.", "error");
    } finally {
      setBusy(false);
    }
  }

  function applyRecommendedStage2(rec) {
    if (!rec || typeof rec !== "object") return;
    const map = [
      ["printMode", rec.printMode],
      ["duplexMode", rec.duplexMode],
      ["pagesPerSheet", rec.pagesPerSheet],
    ];
    map.forEach(([id, val]) => {
      const el = $id(id);
      if (el && val !== undefined && val !== null) {
        el.value = String(val);
        el.dispatchEvent(new Event("change"));
      }
    });
  }

  // ---- AI Assistant Interaction ----

  function describeOperationStep(step) {
    const op = String(step?.op || "");
    const map = {
      invert_full: "Full RGB colour invert",
      invert_smart: "Smart dark-to-white background inversion",
      grayscale: "Grayscale conversion",
      bw_threshold: `Crisp Black & White (threshold ${step.threshold || 165})`,
      eco_ink: "White background & dark text (Eco-Ink)",
      merge: "Merge uploaded PDFs",
      split: `Split PDF (${(step.ranges || []).join(", ")})`,
      extract: `Extract pages (${step.pages || ""})`,
      delete_pages: `Delete pages (${Array.isArray(step.pages) ? step.pages.join(",") : step.pages || ""})`,
      reorder: `Reorder pages (${(step.order || []).join(",")})`,
      rotate: `Rotate ${step.degrees || 90}°`,
      compress: `Compress PDF (${step.dpi || 120} DPI)`,
      page_numbers: `Add page numbers (${step.position || "bottom-center"})`,
      watermark_text: `Add text watermark "${step.text || ""}"`,
      watermark_image: "Apply logo watermark",
      nup: `Impose ${step.nUp || 4} pages per A4 sheet`,
      page_size: `Format to ${step.size || "A4"} (${step.marginMm ?? 8} mm margin)`,
      remove_blank_pages: `Remove blank pages (≤${step.thresholdPercent ?? 0.35}% ink)`,
      auto_orient: "Align mismatched page orientations",
      scan_enhance: "Enhance scan shadows & text sharpness",
      images_to_pdf: "Convert images to A4 PDF",
      pdf_to_images: "Export PDF pages to PNG",
      photo_sheet_a4: `Arrange A4 photo sheet (${step.preset || "passport_in"}, ${step.copiesPerPhoto || 1}× each)`,
      ocr_searchable_pdf: `Run OCR & build searchable PDF (${step.language || "eng"})`,
      image_adjust: "Adjust image brightness/contrast/whiten",
      image_crop: `Trim image margin (${step.trimPercent || 5}%)`,
      image_resize: `Resize image width to ${step.widthPx || 1200} px`,
      image_convert: `Convert image format (${step.format === "image/png" ? "PNG" : "JPG"})`,
    };
    return map[op] || op;
  }

  function appendAiMessage(role, text, options = null) {
    const stream = $id("studioAiStream");
    if (!stream) return;
    const bubble = document.createElement("div");
    bubble.className = `studio-ai-msg studio-ai-${role}`;
    const p = document.createElement("p");
    p.style.whiteSpace = "pre-line";
    p.textContent = text;
    bubble.appendChild(p);

    if (Array.isArray(options) && options.length) {
      const pills = document.createElement("div");
      pills.className = "studio-ai-pills";
      options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "studio-ai-pill";
        btn.textContent = opt.label;
        btn.addEventListener("click", () => {
          if (typeof opt.onClick === "function") opt.onClick();
          else if (opt.prompt) handleAiInstruction(opt.prompt);
        });
        pills.appendChild(btn);
      });
      bubble.appendChild(pills);
    }
    stream.appendChild(bubble);
    stream.scrollTop = stream.scrollHeight;
  }

  function setAiModeBadge(kind, label) {
    const modeEl = $id("studioAiModeBadge");
    if (!modeEl) return;
    modeEl.textContent = label;
    modeEl.classList.toggle("is-cloud", kind === "cloud");
    modeEl.classList.toggle("is-fallback", kind === "fallback");
  }

  async function executeValidatedPlan(plan, { engineLabel, isCloud }) {
    if (plan.needs_clarification && (!plan.operations || !plan.operations.length)) {
      appendAiMessage(
        "assistant",
        `${plan.explanation}\n\n${plan.clarification_question || ""}`.trim(),
        plan.clarification_options,
      );
      state.aiHistory.push({ role: "assistant", content: plan.explanation });
      return;
    }

    const stepsList = (plan.operations || []).map((s, idx) => `${idx + 1}. ${describeOperationStep(s)}`).join("\n");
    appendAiMessage(
      "assistant",
      `${plan.explanation}\n\n${engineLabel} planned:\n${stepsList}\n\nExecuting in Studio…`,
    );

    for (const opStep of plan.operations) {
      await executeStructuredOperation(opStep);
    }

    if (plan.recommended_print_settings) {
      applyRecommendedStage2(plan.recommended_print_settings);
    }

    const activeFile = state.edited[state.activeIndex];
    const doneMsg = isCloud
      ? `Done via Gemini Cloud plan! Updated preview: ${activeFile?.name || "document"} (${state.activePageCount} page(s)). Please inspect the preview above — click "✓ Use Edited Output for Print ↓" to confirm or "↩ Undo" to revert.`
      : `Done via Local Operation Planner! Updated preview: ${activeFile?.name || "document"} (${state.activePageCount} page(s)). Inspect above and click "✓ Use Edited Output for Print ↓" or "↩ Undo".`;
    appendAiMessage("assistant", doneMsg);
    state.aiHistory.push({ role: "assistant", content: doneMsg });
  }

  async function handleAiInstruction(rawPrompt) {
    const text = String(rawPrompt || "").trim();
    if (!text) return;
    if (!state.edited.length) {
      appendAiMessage("assistant", "Please upload at least one PDF, JPG, or PNG file first so I can inspect and edit it.");
      return;
    }

    appendAiMessage("user", text);
    state.aiHistory.push({ role: "user", content: text });
    const aiBtn = $id("studioAiSendBtn");
    if (aiBtn) aiBtn.disabled = true;
    setAiModeBadge("cloud", "✦ Asking Gemini Cloud…");

    try {
      const filesMeta = state.edited.map((f, idx) => ({
        name: f.name,
        kind: isPdf(f) ? "pdf" : "image",
        sizeBytes: f.size,
        pages: idx === state.activeIndex && isPdf(f) ? state.activePageCount : isImage(f) ? 1 : undefined,
      }));

      const cfg = window.GURUKRUPA_CONFIG || {};
      const plan = await window.GKXStudioAi.requestStudioPlan({
        message: text,
        filesMeta,
        history: state.aiHistory.slice(-4),
        language: document.documentElement.lang || "en",
        supabaseUrl: cfg.supabaseUrl,
        anonKey: cfg.supabasePublishableKey,
        getAuthToken: async () => {
          const active = await window.GKXAuth?.getActiveSession?.().catch(() => null);
          return active?.session?.access_token || null;
        },
      });

      if (plan.sourceEngine === "gemini_cloud") {
        setAiModeBadge("cloud", `✦ Gemini Cloud AI · ${plan.model || "Active"}`);
        await executeValidatedPlan(plan, { engineLabel: `Gemini Cloud AI (${plan.model || "Active"})`, isCloud: true });
      } else {
        setAiModeBadge("fallback", "⚠ Gemini Unavailable · Fallback Ready");
        const fallbackPlan = plan.fallbackPlan || window.GKXStudioAi.buildDeterministicStudioPlan(text, filesMeta, document.documentElement.lang || "en");
        appendAiMessage(
          "assistant",
          `Gemini Cloud AI unavailable (${plan.errorMessage || "temporary error"}). Never silently substituting — you can run the offline Local Operation Planner below:`,
          [
            {
              label: "⚙ Run Local Operation Planner Instead",
              onClick: async () => {
                setAiModeBadge("fallback", "⚙ Local Operation Planner (Fallback)");
                await executeValidatedPlan(fallbackPlan, { engineLabel: "Local Operation Planner (Fallback)", isCloud: false });
              },
            },
          ],
        );
      }
    } catch (err) {
      setAiModeBadge("fallback", "⚠ Edit Error");
      appendAiMessage("assistant", `Could not complete edit: ${err?.message || "Please check your instruction."}`);
    } finally {
      if (aiBtn) aiBtn.disabled = false;
      setBusy(false);
    }
  }

  // ---- Mount & Wire Studio Controls ----

  function bindUi() {
    const root = $id(WORKSPACE_ROOT_ID);
    if (!root || root._gkxStudioBound) return;
    root._gkxStudioBound = true;

    // Tabs inside right tool sidebar
    root.querySelectorAll("[data-studio-tab]").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        const next = tabBtn.getAttribute("data-studio-tab");
        state.activeTab = next;
        root.querySelectorAll("[data-studio-tab]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-studio-tab") === next));
        root.querySelectorAll("[data-studio-panel]").forEach((p) => p.classList.toggle("hidden", p.getAttribute("data-studio-panel") !== next));
      });
    });

    // Studio multi-file drop/upload support (up to 40 photos/PDFs for arranging/merging in Studio)
    $id("studioExtraInput")?.addEventListener("change", (e) => {
      const incoming = Array.from(e.target.files || []).filter((f) => (isPdf(f) || isImage(f)) && f.size > 0 && f.size <= 15 * 1024 * 1024);
      if (!incoming.length) return;
      const combined = [...state.originals, ...incoming].slice(0, 40);
      loadOriginals(combined);
      e.target.value = "";
    });

    // Toolbar: Undo, Redo, Reset, View Mode, Download, Apply to Print
    $id("studioUndoBtn")?.addEventListener("click", () => {
      const prev = state.undoStack.pop();
      if (!prev) return;
      state.redoStack.push({ files: state.edited.slice(), activeIndex: state.activeIndex, activePage: state.activePage, label: prev.label });
      state.edited = prev.files;
      state.activeIndex = prev.activeIndex;
      state.activePage = prev.activePage;
      syncEditedToPrintOrder(`Undid: ${prev.label}`);
      refreshStudioView();
    });

    $id("studioRedoBtn")?.addEventListener("click", () => {
      const next = state.redoStack.pop();
      if (!next) return;
      state.undoStack.push({ files: state.edited.slice(), activeIndex: state.activeIndex, activePage: state.activePage, label: next.label });
      state.edited = next.files;
      state.activeIndex = next.activeIndex;
      state.activePage = next.activePage;
      syncEditedToPrintOrder(`Redid: ${next.label}`);
      refreshStudioView();
    });

    $id("studioResetBtn")?.addEventListener("click", () => {
      if (!state.originals.length) return;
      pushUndoSnapshot("Reset to original");
      state.edited = state.originals.slice();
      state.activeIndex = 0;
      state.activePage = 1;
      state.blankPages = [];
      state.perspectiveMode = false;
      state.perspectivePoints = [];
      syncEditedToPrintOrder("Restored untouched original files.");
      refreshStudioView();
      showStudioNotice("Restored untouched original documents.", "info");
    });

    root.querySelectorAll("[data-compare-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.compareMode = btn.getAttribute("data-compare-mode");
        root.querySelectorAll("[data-compare-mode]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-compare-mode") === state.compareMode));
        refreshStudioView();
      });
    });

    $id("studioDownloadBtn")?.addEventListener("click", () => {
      const f = state.edited[state.activeIndex];
      if (!f) return;
      triggerFileDownload(f);
      showStudioNotice(`Downloaded ${f.name}.`, "success");
    });

    $id("studioApproveOrderBtn")?.addEventListener("click", () => {
      syncEditedToPrintOrder("Approved edited file(s) for print order.");
      $id("print-settings")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    $id("studioPrevPage")?.addEventListener("click", () => {
      if (state.activePage > 1) {
        state.activePage--;
        refreshStudioView();
      }
    });
    $id("studioNextPage")?.addEventListener("click", () => {
      if (state.activePage < state.activePageCount) {
        state.activePage++;
        refreshStudioView();
      }
    });

    // AI chat form & chips
    $id("studioAiForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = $id("studioAiInput");
      const val = inp?.value || "";
      if (inp) inp.value = "";
      handleAiInstruction(val);
    });
    root.querySelectorAll("[data-ai-chip]").forEach((chip) => {
      chip.addEventListener("click", () => handleAiInstruction(chip.getAttribute("data-ai-chip")));
    });

    // PDF Operations
    $id("opInvertFullBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "invert_full" })));
    $id("opInvertSmartBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "invert_smart", contrast: Number($id("invertContrastRange")?.value || 1.15) })));
    $id("opGrayscaleBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "grayscale" })));
    $id("opBwBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "bw_threshold", threshold: Number($id("bwThresholdRange")?.value || 165) })));
    $id("opEcoInkBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "eco_ink", threshold: 195 })));
    $id("opCompressBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "compress", dpi: Number($id("compressPreset")?.value || 115), quality: 0.62 })));
    $id("opMergeBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "merge" })));
    $id("opExtractBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "extract", pages: $id("pdfRangeInput")?.value || "1" })));
    $id("opDeletePagesBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "delete_pages", pages: $id("pdfRangeInput")?.value || "" })));
    $id("opSplitBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "split", ranges: $id("pdfSplitInput")?.value || "" })));
    $id("opRotateAllBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "rotate", degrees: Number($id("rotateDegreesSelect")?.value || 90), pages: "all" })));
    $id("opRotatePageBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "rotate", degrees: Number($id("rotateDegreesSelect")?.value || 90), pages: [state.activePage] })));
    $id("opPageNumbersBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "page_numbers", position: $id("pageNumPosition")?.value || "bottom-center", format: $id("pageNumFormat")?.value || "Page {n} of {total}" })));
    $id("opTextWatermarkBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "watermark_text", text: $id("watermarkTextInput")?.value || "GURUKRUPA XEROX", opacity: Number($id("watermarkOpacityRange")?.value || 0.2), tiled: Boolean($id("watermarkTiledChk")?.checked) })));
    $id("watermarkImgInput")?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      state.watermarkImageBytes = new Uint8Array(await f.arrayBuffer());
      state.watermarkImageMime = f.type || extOf(f.name);
      showStudioNotice(`Loaded watermark logo: ${f.name}. Click "Apply Image Watermark".`, "info");
    });
    $id("opImgWatermarkBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "watermark_image", opacity: Number($id("watermarkOpacityRange")?.value || 0.22) })));
    $id("opNupBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "nup", nUp: Number($id("studioNupSelect")?.value || 4), borders: Boolean($id("studioNupBorderChk")?.checked) })));
    $id("opPageSizeBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "page_size", size: $id("studioPageSizeSelect")?.value || "A4", marginMm: Number($id("studioPageMarginMm")?.value || 10) })));
    $id("opRemoveBlanksBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "remove_blank_pages", thresholdPercent: Number($id("blankThresholdRange")?.value || 0.35) })));
    $id("opPdfToImgBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "pdf_to_images" })));
    $id("opImgToPdfBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "images_to_pdf" })));

    // Image & Photo Sheet Controls
    $id("opApplyImgAdjustBtn")?.addEventListener("click", () =>
      runSafely(() =>
        runImageCanvasTransform("Adjust Image", (c) => {
          const ctx = c.getContext("2d", { willReadFrequently: true });
          const d = ctx.getImageData(0, 0, c.width, c.height);
          window.GKXStudioImage.adjustImagePixels(d.data, c.width, c.height, {
            brightness: Number($id("imgBrightRange")?.value || 0),
            contrast: Number($id("imgContrastRange")?.value || 0),
            whitenBackground: Boolean($id("imgWhitenChk")?.checked),
            grayscale: Boolean($id("imgGrayChk")?.checked),
          });
          ctx.putImageData(d, 0, 0);
          const angle = Number($id("imgAngleRange")?.value || 0);
          if (Math.abs(angle) > 0.2) {
            const rad = (angle * Math.PI) / 180;
            const rc = document.createElement("canvas");
            rc.width = c.width;
            rc.height = c.height;
            const rctx = rc.getContext("2d");
            rctx.fillStyle = "#ffffff";
            rctx.fillRect(0, 0, rc.width, rc.height);
            rctx.translate(rc.width / 2, rc.height / 2);
            rctx.rotate(rad);
            rctx.drawImage(c, -c.width / 2, -c.height / 2);
            return rc;
          }
          return c;
        }),
      ),
    );
    $id("opCropMarginsBtn")?.addEventListener("click", () =>
      runSafely(() =>
        runImageCanvasTransform("Trim Crop", (c) => {
          const pct = Math.max(0, Math.min(35, Number($id("imgCropPctInput")?.value || 5))) / 100;
          const x = Math.round(c.width * pct);
          const y = Math.round(c.height * pct);
          const w = Math.max(20, c.width - x * 2);
          const h = Math.max(20, c.height - y * 2);
          const out = document.createElement("canvas");
          out.width = w;
          out.height = h;
          out.getContext("2d").drawImage(c, x, y, w, h, 0, 0, w, h);
          return out;
        }),
      ),
    );
    $id("opResizeImgBtn")?.addEventListener("click", () =>
      runSafely(() =>
        runImageCanvasTransform("Resize Image", (c) => {
          const targetW = Math.max(100, Math.min(4000, Number($id("imgResizeWidth")?.value || c.width)));
          const targetH = Math.round((c.height / c.width) * targetW);
          const out = document.createElement("canvas");
          out.width = targetW;
          out.height = targetH;
          out.getContext("2d").drawImage(c, 0, 0, targetW, targetH);
          return out;
        }),
      ),
    );
    $id("opConvertImgFormatBtn")?.addEventListener("click", () => {
      const mime = $id("imgTargetFormatSelect")?.value || "image/jpeg";
      return runSafely(() => runImageCanvasTransform("Format Convert", (c) => c, mime));
    });

    $id("photoPresetSelect")?.addEventListener("change", (e) => {
      const customWrap = $id("photoCustomDimsWrap");
      if (customWrap) customWrap.classList.toggle("hidden", e.target.value !== "custom");
    });
    $id("opBuildPhotoSheetBtn")?.addEventListener("click", () =>
      runSafely(() => executeStructuredOperation({ op: "photo_sheet_a4" })),
    );

    // Scan & OCR Controls
    $id("opScanEnhanceBtn")?.addEventListener("click", () =>
      runSafely(() =>
        executeStructuredOperation({
          op: "scan_enhance",
          autoCrop: Boolean($id("scanAutoCropChk")?.checked),
          whiten: true,
          sharpen: 0.45,
          contrast: 1.25,
        }),
      ),
    );
    $id("opTogglePerspectiveBtn")?.addEventListener("click", () => {
      const f = state.edited[state.activeIndex];
      if (!f || !isImage(f)) {
        showStudioNotice("Perspective corner warp works on uploaded image scans (JPG/PNG). Use PDF → Images first if needed.", "warning");
        return;
      }
      state.perspectiveMode = !state.perspectiveMode;
      state.perspectivePoints = [];
      showStudioNotice(
        state.perspectiveMode
          ? "Click 4 corners on the preview image in order: Top-Left → Top-Right → Bottom-Right → Bottom-Left."
          : "Perspective corner mode closed.",
        "info",
      );
      refreshStudioView();
    });
    $id("studioPreviewCanvas")?.addEventListener("click", (e) => {
      if (!state.perspectiveMode) return;
      const canvas = e.currentTarget;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
      state.perspectivePoints.push({ x, y });
      if (state.perspectivePoints.length === 4) {
        const pts = state.perspectivePoints.slice();
        state.perspectiveMode = false;
        state.perspectivePoints = [];
        runSafely(() =>
          runImageCanvasTransform("Perspective Deskew", (c) => {
            const ctx = c.getContext("2d", { willReadFrequently: true });
            const src = ctx.getImageData(0, 0, c.width, c.height);
            const dstW = Math.max(120, Math.round(Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)));
            const dstH = Math.max(120, Math.round(Math.hypot(pts[3].x - pts[0].x, pts[3].y - pts[0].y)));
            const warped = window.GKXStudioImage.warpPerspectiveRgba(src.data, c.width, c.height, pts, dstW, dstH);
            const out = document.createElement("canvas");
            out.width = dstW;
            out.height = dstH;
            const octx = out.getContext("2d");
            const imgData = octx.createImageData(dstW, dstH);
            imgData.data.set(warped);
            octx.putImageData(imgData, 0, 0);
            return out;
          }),
        );
      } else {
        refreshStudioView();
      }
    });
    $id("opRunOcrBtn")?.addEventListener("click", () => runSafely(() => executeStructuredOperation({ op: "ocr_searchable_pdf" })));
  }

  function loadOriginals(files) {
    state.originals = Array.isArray(files) ? files.slice() : [];
    state.edited = state.originals.slice();
    state.activeIndex = 0;
    state.activePage = 1;
    state.thumbLimit = THUMB_BATCH_SIZE;
    state.undoStack = [];
    state.redoStack = [];
    state.blankPages = [];
    state.perspectiveMode = false;
    state.perspectivePoints = [];
    refreshStudioView();
  }

  window.GKXPrintStudio = {
    loadOriginals,
    refreshStudioView,
    executeStructuredOperation,
    handleAiInstruction,
    getState: () => ({ originals: state.originals, edited: state.edited, activePageCount: state.activePageCount }),
  };

  document.addEventListener("DOMContentLoaded", () => {
    bindUi();
    // Auto-sync initial uploaded files from Stage 1
    if (typeof window.getSelectedPrintFiles === "function") {
      const existing = window.getSelectedPrintFiles();
      if (existing?.length) loadOriginals(existing);
    }
  });

  window.addEventListener("printfileschanged", (ev) => {
    if (ev?.detail?.fromStudio) return;
    if (typeof window.getSelectedPrintFiles === "function") {
      const files = window.getSelectedPrintFiles() || [];
      if (!files.length) {
        loadOriginals([]);
      } else {
        // Check if incoming files differ from current Studio edited list
        const same = files.length === state.edited.length && files.every((f, i) => f === state.edited[i]);
        if (!same) loadOriginals(files);
      }
    }
  });
})();
