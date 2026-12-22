import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, "..");

// Load vendored pdf-lib and UMD studio modules into Node globals
globalThis.PDFLib = require(path.join(ROOT, "vendor/pdf-lib.min.js"));
const GKXStudioPdf = require(path.join(ROOT, "studio-pdf.js"));
const GKXStudioImage = require(path.join(ROOT, "studio-image.js"));
const GKXStudioOcr = require(path.join(ROOT, "studio-ocr.js"));
const GKXStudioAi = require(path.join(ROOT, "studio-ai.js"));

function makeSolidPng(width = 40, height = 50, rgba = [20, 60, 140, 255]) {
  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, "ascii");
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowStride = width * 4 + 1;
  const raw = Buffer.alloc(rowStride * height);
  for (let y = 0; y < height; y++) {
    raw[y * rowStride] = 0;
    for (let x = 0; x < width; x++) {
      const off = y * rowStride + 1 + x * 4;
      raw[off] = rgba[0];
      raw[off + 1] = rgba[1];
      raw[off + 2] = rgba[2];
      raw[off + 3] = rgba[3];
    }
  }
  const idat = zlib.deflateSync(raw);
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", ihdr),
      chunk("IDAT", idat),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}

async function makeSamplePdf(pageCount = 4, label = "Doc") {
  const { PDFDocument, StandardFonts, rgb } = globalThis.PDFLib;
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  for (let i = 1; i <= pageCount; i++) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawText(`${label} Page ${i}`, {
      x: 50,
      y: 780,
      size: 20,
      font,
      color: rgb(0.05, 0.15, 0.35),
    });
  }
  return await doc.save();
}

describe("Print Document Studio — HTML Integration & Module Contract", () => {
  it("print-online.html contains Studio scripts, workspace UI, and Stage 1 handoff hook", () => {
    const html = fs.readFileSync(path.join(ROOT, "print-online.html"), "utf8");
    for (const s of ["vendor/pdf-lib.min.js", "studio-pdf.js", "studio-image.js", "studio-ocr.js", "studio-ai.js", "studio-ui.js"]) {
      assert.ok(html.includes(s), `Missing script reference ${s} in print-online.html`);
    }
    const studioJs = fs.readFileSync(path.join(ROOT, "studio-ui.js"), "utf8");
    const refs = [...studioJs.matchAll(/\$id\("([^"]+)"\)/g)].map((m) => m[1]);
    for (const id of new Set(refs)) {
      assert.ok(html.includes(`id="${id}"`), `Missing DOM element #${id} in print-online.html`);
    }
    assert.ok(html.includes("window.setSelectedPrintFiles"), "Stage 1 must expose window.setSelectedPrintFiles");
    assert.ok(html.includes('id="printStudioWorkspace"'), "Missing #printStudioWorkspace root container");
  });

  it("exposes all expected functions on GKXStudioPdf, GKXStudioImage, GKXStudioOcr, and GKXStudioAi", () => {
    assert.equal(typeof GKXStudioPdf.mergePdfs, "function");
    assert.equal(typeof GKXStudioPdf.imposeNUp, "function");
    assert.equal(typeof GKXStudioPdf.invertSmartBackgroundAwarePixels, "function");
    assert.equal(typeof GKXStudioPdf.buildSearchablePdfFromPages, "function");
    assert.equal(typeof GKXStudioImage.computePhotoSheetLayout, "function");
    assert.equal(typeof GKXStudioImage.buildPhotoSheetPdf, "function");
    assert.equal(typeof GKXStudioImage.enhanceScanPixels, "function");
    assert.equal(typeof GKXStudioImage.warpPerspectiveRgba, "function");
    assert.equal(typeof GKXStudioOcr.runOcrAndBuildSearchablePdf, "function");
    assert.equal(typeof GKXStudioAi.requestStudioPlan, "function");
    assert.equal(typeof GKXStudioAi.buildDeterministicStudioPlan, "function");
  });
});

describe("Print Document Studio — Binary PDF Operations", () => {
  it("parses page selections accurately (ranges, singles, deduplication)", () => {
    assert.deepEqual(GKXStudioPdf.parsePageSelection("1-3, 5, 2", 6, true), [1, 2, 3, 5]);
    assert.throws(() => GKXStudioPdf.parsePageSelection("4-2", 6, true), /outside/);
    assert.throws(() => GKXStudioPdf.parsePageSelection("9-12", 5), /outside/);
    assert.throws(() => GKXStudioPdf.parsePageSelection("abc", 5), /Invalid page range/);
    assert.deepEqual(GKXStudioPdf.parsePageSelection("", 5), [1, 2, 3, 4, 5]);
    assert.throws(() => GKXStudioPdf.parsePageSelection(",,,", 5), /Select at least one valid page/);
  });

  it("merges multiple PDFs and preserves exact total page count", async () => {
    const a = await makeSamplePdf(3, "Alpha");
    const b = await makeSamplePdf(2, "Beta");
    const merged = await GKXStudioPdf.mergePdfs([a, b]);
    const info = await GKXStudioPdf.inspectPdf(merged);
    assert.equal(info.pageCount, 5);
  });

  it("extracts, deletes, splits, and reorders pages correctly", async () => {
    const pdf5 = await makeSamplePdf(5, "Sample");
    const extracted = await GKXStudioPdf.extractPages(pdf5, [2, 4, 5]);
    assert.equal((await GKXStudioPdf.inspectPdf(extracted)).pageCount, 3);

    const deleted = await GKXStudioPdf.deletePages(pdf5, [1, 3]);
    assert.equal((await GKXStudioPdf.inspectPdf(deleted)).pageCount, 3);

    const reordered = await GKXStudioPdf.reorderPages(pdf5, [5, 4, 3, 2, 1]);
    assert.equal((await GKXStudioPdf.inspectPdf(reordered)).pageCount, 5);

    const parts = await GKXStudioPdf.splitPdfByRanges(pdf5, ["1-2", "3-5"]);
    assert.equal(parts.length, 2);
    assert.equal((await GKXStudioPdf.inspectPdf(parts[0].bytes)).pageCount, 2);
    assert.equal((await GKXStudioPdf.inspectPdf(parts[1].bytes)).pageCount, 3);
  });

  it("rotates specific pages vs all pages without altering page count", async () => {
    const pdf3 = await makeSamplePdf(3, "Rotate");
    const rotOne = await GKXStudioPdf.rotatePages(pdf3, 90, [2]);
    const doc = await globalThis.PDFLib.PDFDocument.load(rotOne);
    assert.equal(doc.getPageCount(), 3);
    assert.equal(doc.getPage(0).getRotation().angle, 0);
    assert.equal(doc.getPage(1).getRotation().angle, 90);
    assert.equal(doc.getPage(2).getRotation().angle, 0);
  });

  it("imposes 4 pages per A4 sheet and reduces 9 pages to 3 sheets", async () => {
    const pdf9 = await makeSamplePdf(9, "NUp");
    const imposed = await GKXStudioPdf.imposeNUp(pdf9, 4, { borders: true });
    const info = await GKXStudioPdf.inspectPdf(imposed);
    assert.equal(info.pageCount, 3);
    assert.ok(Math.abs(info.pages[0].widthPt - 595.28) < 1);
    assert.ok(Math.abs(info.pages[0].heightPt - 841.89) < 1);
  });

  it("adds sequential page numbers, text watermark, image watermark, and converts page size", async () => {
    const pdf2 = await makeSamplePdf(2, "Stamped");
    const png = makeSolidPng(24, 24, [212, 175, 55, 255]);
    const numbered = await GKXStudioPdf.addPageNumbers(pdf2, { position: "bottom-center" });
    const wmText = await GKXStudioPdf.addTextWatermark(numbered, { text: "GURUKRUPA", tiled: true });
    const wmImg = await GKXStudioPdf.addImageWatermark(wmText, png, "image/png", { opacity: 0.25 });
    const letter = await GKXStudioPdf.convertPageSizeAndMargins(wmImg, "Letter", 12);
    const info = await GKXStudioPdf.inspectPdf(letter);
    assert.equal(info.pageCount, 2);
    assert.ok(Math.abs(info.pages[0].widthPt - 612) < 1);
    assert.ok(Math.abs(info.pages[0].heightPt - 792) < 1);
  });

  it("builds images-to-pdf and searchable OCR PDF cleanly", async () => {
    const png = makeSolidPng(60, 80, [245, 245, 245, 255]);
    const imgPdf = await GKXStudioPdf.imagesToPdf([{ bytes: png, mime: "image/png" }, { bytes: png, mime: "image/png" }]);
    assert.equal((await GKXStudioPdf.inspectPdf(imgPdf)).pageCount, 2);

    const ocrPdf = await GKXStudioPdf.buildSearchablePdfFromPages([
      { imageBytes: png, mime: "image/png", widthPt: 300, heightPt: 400, text: "Gurukrupa Xerox Bill 42", words: [{ text: "Gurukrupa", bbox: { x0: 5, y0: 5, x1: 50, y1: 20 } }] },
    ]);
    assert.equal((await GKXStudioPdf.inspectPdf(ocrPdf)).pageCount, 1);
  });

  it("fails gracefully on corrupted PDF bytes", async () => {
    await assert.rejects(
      () => GKXStudioPdf.inspectPdf(new Uint8Array([1, 2, 3, 4, 5])),
      /corrupted or unreadable/,
    );
  });
});

describe("Print Document Studio — Pixel Filters, Blank Detection, Scan & Photo Sheet Engine", () => {
  it("inverts full RGB and background-aware dark slides accurately", () => {
    const full = new Uint8ClampedArray([10, 20, 30, 255]);
    GKXStudioPdf.invertFullRgbPixels(full);
    assert.deepEqual([...full], [245, 235, 225, 255]);

    // Simulated dark-mode slide: 80% dark bg (15,18,22), 20% light text (240,240,240)
    const n = 100;
    const slide = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) {
      const dark = i < 80;
      slide[i * 4] = dark ? 15 : 240;
      slide[i * 4 + 1] = dark ? 18 : 240;
      slide[i * 4 + 2] = dark ? 22 : 240;
      slide[i * 4 + 3] = 255;
    }
    const res = GKXStudioPdf.invertSmartBackgroundAwarePixels(slide);
    assert.equal(res.detectedDarkBackground, true);
    assert.ok(slide[0] > 210 && slide[1] > 210 && slide[2] > 210, "Dark background became white");
    assert.ok(slide[85 * 4] < 40, "Light text became dark");
  });

  it("detects blank vs ink-bearing pages using configurable threshold", async () => {
    const whitePage = new Uint8ClampedArray(100 * 4).fill(255);
    const printedPage = new Uint8ClampedArray(100 * 4).fill(255);
    for (let i = 0; i < 15; i++) {
      printedPage[i * 4] = 20;
      printedPage[i * 4 + 1] = 20;
      printedPage[i * 4 + 2] = 20;
    }
    const blankRes = await GKXStudioPdf.detectBlankPages(2, async (p) => (p === 1 ? printedPage : whitePage), 0.35);
    assert.deepEqual(blankRes.blankPages, [2]);
  });

  it("enhances uneven shadowy scans toward clean paper & sharp text", () => {
    const w = 32;
    const h = 32;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const bg = x < w / 2 ? 150 : 230; // uneven shadow on left half
        const isText = x >= 6 && x <= 10 && y >= 10 && y <= 20;
        const v = isText ? 40 : bg;
        const off = (y * w + x) * 4;
        data[off] = v;
        data[off + 1] = v;
        data[off + 2] = v;
        data[off + 3] = 255;
      }
    }
    GKXStudioImage.enhanceScanPixels(data, w, h, { whiten: true, sharpen: 0.4 });
    const leftPaper = data[(2 * w + 2) * 4];
    const textInk = data[(15 * w + 8) * 4];
    assert.ok(leftPaper >= 220, `Shadowed paper should whiten (>=220), got ${leftPaper}`);
    assert.ok(textInk < 95, `Text stroke should remain dark (<95), got ${textInk}`);
  });

  it("warps perspective quad cleanly into rectangular output buffer", () => {
    const src = new Uint8ClampedArray(40 * 40 * 4).fill(210);
    const warped = GKXStudioImage.warpPerspectiveRgba(
      src,
      40,
      40,
      [{ x: 4, y: 5 }, { x: 35, y: 4 }, { x: 36, y: 36 }, { x: 3, y: 35 }],
      20,
      25,
    );
    assert.equal(warped.length, 20 * 25 * 4);
    assert.equal(warped[0], 210);
    assert.equal(warped[3], 210);
  });

  it("arranges 20 photos x 8 copies each (160 passport prints) onto exact A4 sheets with PDF verification", async () => {
    const png = makeSolidPng(35, 45, [30, 80, 150, 255]);
    const photos = Array.from({ length: 20 }, (_, i) => ({
      name: `photo_${i + 1}.png`,
      copies: 8,
      bytes: png,
      mime: "image/png",
    }));
    const layout = GKXStudioImage.computePhotoSheetLayout(photos, {
      preset: "passport_in",
      spacingMm: 3,
      marginMm: 8,
      cuttingGuides: true,
    });
    assert.equal(layout.perRow, 5);
    assert.equal(layout.perCol, 5);
    assert.equal(layout.perPage, 25);
    assert.equal(layout.totalTiles, 160);
    assert.equal(layout.totalPages, 7);

    const sheetBytes = await GKXStudioImage.buildPhotoSheetPdf(photos, layout);
    const info = await GKXStudioPdf.inspectPdf(sheetBytes);
    assert.equal(info.pageCount, 7);
    assert.ok(Math.abs(info.pages[0].widthPt - 595.28) < 1);
  });
});

describe("Print Document Studio — Conversational AI Planner & End-to-End Plan Verification", () => {
  const samplePdfMeta = [{ name: "notes.pdf", kind: "pdf", pages: 12, sizeBytes: 120000 }];

  it("handles all standard document instructions into valid executable operations", () => {
    const p1 = GKXStudioAi.buildDeterministicStudioPlan("Invert this PDF.", samplePdfMeta);
    assert.equal(p1.operations[0].op, "invert_smart");

    const p1Full = GKXStudioAi.buildDeterministicStudioPlan("Invert this PDF full RGB", samplePdfMeta);
    assert.equal(p1Full.operations[0].op, "invert_full");

    const p2 = GKXStudioAi.buildDeterministicStudioPlan("Make all backgrounds white and text black.", samplePdfMeta);
    assert.equal(p2.operations[0].op, "eco_ink");
    assert.equal(p2.recommended_print_settings.printMode, "bw");

    const p4 = GKXStudioAi.buildDeterministicStudioPlan("Make this document use less printer ink.", samplePdfMeta);
    assert.ok(p4.operations.some((o) => o.op === "eco_ink"));
    assert.ok(p4.operations.some((o) => o.op === "nup"));

    const p5 = GKXStudioAi.buildDeterministicStudioPlan("Put four pages on one A4 sheet.", samplePdfMeta);
    assert.deepEqual(p5.operations.map((o) => o.op), ["nup"]);
    assert.equal(p5.operations[0].nUp, 4);

    const p6 = GKXStudioAi.buildDeterministicStudioPlan("Remove blank pages and rotate incorrectly oriented pages.", samplePdfMeta);
    assert.ok(p6.operations.some((o) => o.op === "remove_blank_pages"));
    assert.ok(p6.operations.some((o) => o.op === "auto_orient"));

    const p7 = GKXStudioAi.buildDeterministicStudioPlan("Prepare this file for black-and-white printing.", samplePdfMeta);
    assert.equal(p7.operations[0].op, "bw_threshold");
    assert.equal(p7.recommended_print_settings.printMode, "bw");

    const p8 = GKXStudioAi.buildDeterministicStudioPlan("Make the text larger while keeping the page count as low as possible.", samplePdfMeta);
    assert.ok(p8.operations.some((o) => o.op === "scan_enhance"));
    assert.ok(p8.operations.some((o) => o.op === "page_size" && o.marginMm === 4));

    const p9 = GKXStudioAi.buildDeterministicStudioPlan("Arrange these scanned documents neatly for printing.", samplePdfMeta);
    assert.ok(p9.operations.some((o) => o.op === "scan_enhance"));
    assert.ok(p9.operations.some((o) => o.op === "page_size"));
  });

  it("asks structured clarification when photo size is omitted, then executes passport A4 packing once chosen", () => {
    const imgsMeta = Array.from({ length: 20 }, (_, i) => ({ name: `p${i}.jpg`, kind: "image", pages: 1, sizeBytes: 50000 }));
    const initial = GKXStudioAi.buildDeterministicStudioPlan("Arrange these 20 photos on A4 sheets, 8 copies of each.", imgsMeta);
    assert.equal(initial.needs_clarification, true);
    assert.ok(initial.clarification_options.length >= 2);

    const followUp = GKXStudioAi.buildDeterministicStudioPlan(initial.clarification_options[0].prompt, imgsMeta);
    assert.equal(followUp.needs_clarification, false);
    assert.equal(followUp.operations[0].op, "photo_sheet_a4");
    assert.equal(followUp.operations[0].preset, "passport_in");
    assert.equal(followUp.operations[0].copiesPerPhoto, 8);
  });

  it("handles Marathi, Roman Marathi, Hinglish, Hindi, English, and image instructions accurately", () => {
    const pdfMeta = [{ name: "notes.pdf", kind: "pdf", pages: 6, sizeBytes: 100000 }];
    const imgsMeta = [{ name: "p1.jpg", kind: "image", pages: 1, sizeBytes: 50000 }];

    const mrRoman = GKXStudioAi.buildDeterministicStudioPlan("Ya PDF cha background pandhra kar ani akshar kale thev.", pdfMeta, "mr");
    assert.equal(mrRoman.operations[0].op, "eco_ink");
    assert.equal(mrRoman.recommended_print_settings.printMode, "bw");

    const mrDevanagari = GKXStudioAi.buildDeterministicStudioPlan("चार फोटो एका पानावर लावा.", [imgsMeta[0], imgsMeta[0], imgsMeta[0], imgsMeta[0]], "mr");
    assert.equal(mrDevanagari.operations[0].op, "photo_sheet_a4");
    assert.equal(mrDevanagari.operations[0].preset, "a4_4up");

    const hinglish = GKXStudioAi.buildDeterministicStudioPlan("Iska background white kar do.", pdfMeta, "hi");
    assert.equal(hinglish.operations[0].op, "eco_ink");

    const mr2up = GKXStudioAi.buildDeterministicStudioPlan("Ya document che 2 page eka A4 var print kar.", pdfMeta, "mr");
    assert.equal(mr2up.operations[0].op, "nup");
    assert.equal(mr2up.operations[0].nUp, 2);

    const clarCopies = GKXStudioAi.buildDeterministicStudioPlan("Photo che 8 copies banav.", imgsMeta, "mr");
    assert.equal(clarCopies.needs_clarification, true);
    assert.ok(clarCopies.clarification_options[0].prompt.includes("8 copies"));

    const enMulti = GKXStudioAi.buildDeterministicStudioPlan("Remove the third page and make the rest black and white.", pdfMeta, "en");
    assert.equal(enMulti.operations[0].op, "delete_pages");
    assert.equal(enMulti.operations[0].pages, "3");
    assert.equal(enMulti.operations[1].op, "bw_threshold");

    const imgResize = GKXStudioAi.buildDeterministicStudioPlan("Resize image width 900px and crop 5% then convert to png", imgsMeta, "en");
    assert.deepEqual(imgResize.operations.map((o) => o.op), ["image_resize", "image_crop", "image_convert"]);
  });

  it("distinguishes Cloud Gemini AI vs Unavailable Fallback cleanly and prevents arbitrary ops or double N-up scaling", async () => {
    const origFetch = globalThis.fetch;
    try {
      // 1. No auth token -> gemini_unavailable with fallbackPlan
      const noAuth = await GKXStudioAi.requestStudioPlan({
        message: "Invert PDF",
        filesMeta: [{ name: "a.pdf", kind: "pdf", pages: 2 }],
        supabaseUrl: "https://example.supabase.co",
        anonKey: "anon",
        getAuthToken: async () => null,
      });
      assert.equal(noAuth.sourceEngine, "gemini_unavailable");
      assert.equal(noAuth.errorCategory, "auth_required");
      assert.ok(noAuth.fallbackPlan.operations.length > 0);

      // 2. Cloud Gemini active -> strips unknown/unsafe ops & forces pagesPerSheet: 1 after nup
      globalThis.fetch = async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          live_ai: true,
          provider: "gemini_cloud",
          provider_configured: true,
          model: "gemini-3.5-flash-lite",
          language: "mr",
          plan: {
            explanation: "2 pages on A4",
            needs_clarification: false,
            operations: [
              { op: "eval_arbitrary_js", code: "alert(1)" },
              { op: "nup", nUp: 2 },
            ],
            recommended_print_settings: { printMode: "bw", pagesPerSheet: 2 },
          },
        }),
      });
      const cloudRes = await GKXStudioAi.requestStudioPlan({
        message: "Ya document che 2 page eka A4 var print kar.",
        filesMeta: [{ name: "a.pdf", kind: "pdf", pages: 2 }],
        supabaseUrl: "https://example.supabase.co",
        anonKey: "anon",
        getAuthToken: async () => "jwt-token",
      });
      assert.equal(cloudRes.sourceEngine, "gemini_cloud");
      assert.equal(cloudRes.model, "gemini-3.5-flash-lite");
      assert.deepEqual(cloudRes.operations, [{ op: "nup", nUp: 2 }]);
      assert.equal(cloudRes.recommended_print_settings.pagesPerSheet, 1);

      // 3. Quota 429 / network failure never pretends Cloud Gemini ran
      globalThis.fetch = async () => ({
        ok: false,
        status: 429,
        json: async () => ({ success: false, error: "Rate limited" }),
      });
      const rateRes = await GKXStudioAi.requestStudioPlan({
        message: "Invert PDF",
        filesMeta: [{ name: "a.pdf", kind: "pdf", pages: 1 }],
        supabaseUrl: "https://example.supabase.co",
        anonKey: "anon",
        getAuthToken: async () => "jwt-token",
      });
      assert.equal(rateRes.sourceEngine, "gemini_unavailable");
      assert.equal(rateRes.errorCategory, "quota_exceeded");
      assert.equal(rateRes.fallbackPlan.sourceEngine, "local_fallback");
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
