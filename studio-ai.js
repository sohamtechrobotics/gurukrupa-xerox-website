/* Gurukrupa Xerox & Soham Multiservices — Conversational AI Document Studio Planner & Validator */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.GKXStudioAi = factory();
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const ALLOWED_OPS = new Set([
    "invert_full",
    "invert_smart",
    "grayscale",
    "bw_threshold",
    "eco_ink",
    "merge",
    "split",
    "extract",
    "delete_pages",
    "reorder",
    "rotate",
    "compress",
    "page_numbers",
    "watermark_text",
    "watermark_image",
    "nup",
    "page_size",
    "remove_blank_pages",
    "auto_orient",
    "scan_enhance",
    "images_to_pdf",
    "pdf_to_images",
    "photo_sheet_a4",
    "ocr_searchable_pdf",
    "image_adjust",
    "image_crop",
    "image_resize",
    "image_convert",
  ]);

  function sanitizePlanOperations(rawOps) {
    if (!Array.isArray(rawOps)) return [];
    const clean = [];
    for (const item of rawOps.slice(0, 8)) {
      if (!item || typeof item !== "object") continue;
      const op = String(item.op || "").trim().toLowerCase();
      if (!ALLOWED_OPS.has(op)) continue;
      clean.push({ ...item, op });
    }
    return clean;
  }

  function extractNumber(text, regex, fallback = null) {
    const m = String(text || "").match(regex);
    if (!m) return fallback;
    const val = Number(m[1]);
    return Number.isFinite(val) ? val : fallback;
  }

  function buildDeterministicStudioPlan(instruction, filesMeta = [], lang = "en") {
    const text = String(instruction || "").trim();
    const low = text.toLowerCase();
    const pdfCount = filesMeta.filter((f) => f.kind === "pdf").length;
    const imageCount = filesMeta.filter((f) => f.kind === "image").length;
    const ops = [];
    const printSettings = {};
    const notes = [];

    // 1. Multi-photo A4 sheet arrangement
    if (
      /(arrange|sheet|grid|passport|stamp|photo|copies|प्रती|फोटो|पासपोर्ट|लावा|एका\s*पानावर|बनव)/.test(low) &&
      (imageCount > 0 || /(passport|stamp|photo|फोटो|पासपोर्ट)/.test(low))
    ) {
      const copies =
        extractNumber(low, /(\d+)\s*(?:copies|copy|प्रत|प्रती|कॉपी|each)/i) ||
        extractNumber(low, /(\d+)\s*x\s*/i);
      const hasPassport = /passport|पासपोर्ट/.test(low);
      const hasStamp = /stamp|स्टॅम्प|स्टैंप/.test(low);
      const has2x2 = /2\s*x\s*2|2x2|inch/.test(low);
      const hasCustom = /(\d{2,3})\s*(?:x|×|by)\s*(\d{2,3})\s*(?:mm|cm)?/i.exec(low);
      const wordNumMap = { two: "2", four: "4", six: "6", दोन: "2", चार: "4", सहा: "6", दो: "2", छह: "6" };
      const nUpMatch = /(\d+|two|four|six|दोन|चार|सहा|दो|छह)\s*(?:per\s*a4|up|on\s*(?:one\s*)?a4|photos?\s*(?:per|on)\s*(?:one\s*|a\s*|a4\s*)?(?:sheet|page)|फोटो\s*एका\s*(?:पानावर|पेज)|photo\s*ek\s*page)/i.exec(low);
      const nUpKey = nUpMatch ? (wordNumMap[nUpMatch[1].toLowerCase()] || nUpMatch[1]) : null;

      let preset = null;
      let widthMm = 35;
      let heightMm = 45;
      if (hasPassport) {
        preset = "passport_in";
      } else if (hasStamp) {
        preset = "stamp_in";
      } else if (has2x2) {
        preset = "photo_2x2";
      } else if (hasCustom) {
        preset = "custom";
        widthMm = Number(hasCustom[1]);
        heightMm = Number(hasCustom[2]);
      } else if (nUpKey && ["2", "4", "6"].includes(nUpKey)) {
        preset = `a4_${nUpKey}up`;
      }

      if (!preset) {
        const copiesVal = copies || 1;
        return {
          mode: "local_rule_planner",
          explanation:
            imageCount > 0
              ? `Found ${imageCount} photo(s)${copies ? ` (${copies} copies each = ${imageCount * copies} prints)` : ""}. Choose the photo tile size so I can lay them onto A4 sheets cleanly:`
              : "Please select your photo size and upload your image files so I can arrange them onto A4 sheets:",
          needs_clarification: true,
          clarification_question: "Which photo layout size should I use on A4?",
          clarification_options: [
            {
              label: `Indian Passport (35×45 mm) · ${copiesVal}× each`,
              prompt: `Arrange uploaded photos in passport size 35x45mm on A4, ${copiesVal} copies of each`,
            },
            {
              label: `Stamp Size (20×25 mm) · ${copiesVal}× each`,
              prompt: `Arrange uploaded photos in stamp size 20x25mm on A4, ${copiesVal} copies of each`,
            },
            {
              label: `4 per A4 Sheet · ${copiesVal}× each`,
              prompt: `Arrange uploaded photos 4 per A4 on A4 sheets, ${copiesVal} copies of each`,
            },
          ],
          operations: [],
          recommended_print_settings: { printMode: "colour", pagesPerSheet: 1 },
        };
      }

      ops.push({
        op: "photo_sheet_a4",
        preset,
        widthMm,
        heightMm,
        copiesPerPhoto: copies || 1,
        spacingMm: 3,
        cuttingGuides: true,
      });
      printSettings.printMode = "colour";
      printSettings.pagesPerSheet = 1;
      return {
        mode: "local_rule_planner",
        explanation: `Arranging ${imageCount || "your"} photo(s) at ${copies || 1} cop(ies) each onto A4 sheets (${preset}) with cutting guides.`,
        needs_clarification: false,
        operations: ops,
        recommended_print_settings: printSettings,
      };
    }

    // 1B. Structural page operations (Merge / Delete / Extract / Split) execute BEFORE raster color filters
    if (/(merge|combine|join|एकत्र|जोड़ें)/.test(low) && (pdfCount >= 2 || imageCount >= 1)) {
      ops.push({ op: pdfCount === 0 && imageCount > 0 ? "images_to_pdf" : "merge" });
      notes.push("Combining uploaded documents into one unified PDF.");
    }

    const ordinalWords = { first: "1", second: "2", third: "3", fourth: "4", fifth: "5", "1st": "1", "2nd": "2", "3rd": "3", "4th": "4", "5th": "5" };
    const ordinalDel = low.match(/(?:remove|delete)\s+(?:the\s+)?(first|second|third|fourth|fifth|1st|2nd|3rd|4th|5th)\s+page/i);
    if (ordinalDel) {
      ops.push({ op: "delete_pages", pages: ordinalWords[ordinalDel[1].toLowerCase()] });
    } else if (/(remove|delete)\s+pages?\s+([0-9,\s-]+)/i.test(low)) {
      const m = low.match(/(?:remove|delete)\s+pages?\s+([0-9,\s-]+)/i);
      ops.push({ op: "delete_pages", pages: m[1].trim() });
    } else if (/(extract|keep\s*only)\s+pages?\s+([0-9,\s-]+)/i.test(low)) {
      const m = low.match(/(?:extract|keep\s*only)\s+pages?\s+([0-9,\s-]+)/i);
      ops.push({ op: "extract", pages: m[2] ? m[2].trim() : m[1].trim() });
    } else if (/split/i.test(low)) {
      const m = low.match(/([0-9,\s-]+(?:\s*;\s*[0-9,\s-]+)*)/);
      if (!m || !/\d/.test(m[1])) {
        return {
          mode: "local_rule_planner",
          explanation: "Which page ranges would you like to split into separate PDFs?",
          needs_clarification: true,
          clarification_question: "Enter page ranges separated by semicolons (for example: 1-3; 4-6).",
          clarification_options: [
            { label: "First 2 pages (1-2)", prompt: "Extract pages 1-2" },
            { label: "Split 1-2; 3-4", prompt: "Split pages 1-2; 3-4" },
          ],
          operations: [],
        };
      }
      ops.push({ op: "split", ranges: m[1].split(";").map((s) => s.trim()).filter(Boolean) });
    }

    // 2. Color inversion & ink saving
    if (/(invert|negative|dark\s*mode|उलट|रंग\s*उलट)/.test(low)) {
      if (/full\s*rgb|exact\s*rgb|raw\s*invert/.test(low)) {
        ops.push({ op: "invert_full" });
        notes.push("Applied full RGB inversion (colors & luminance inverted cleanly).");
      } else {
        ops.push({ op: "invert_smart", contrast: 1.15 });
        notes.push("Applied background/text-aware smart inversion (dark backgrounds whitened for printing; check preview for mixed graphics).");
      }
    }

    if (/(white\s*backgrounds?|backgrounds?\s*(?:to\s*|ka\s*)?white|background\s*(?:pandhra|safed|सफेद|पांढरा)|(?:black|dark|kale|kala|काळे)\s*(?:text|akshar|अक्षर)|text\s*(?:to\s*)?(?:black|dark)|less\s*(printer\s*)?ink|save\s*ink|eco|toner|कमी\s*शाई|स्याही\s*बचा)/.test(low)) {
      ops.push({ op: "eco_ink", threshold: 195 });
      printSettings.printMode = "bw";
      if (/less\s*(printer\s*)?ink|save\s*ink|eco|कमी\s*शाई|स्याही/.test(low) && !/1\s*page|no\s*nup/.test(low) && !/(four|4|two|2|six|6|nine|9)\s*page/.test(low)) {
        ops.push({ op: "nup", nUp: 2 });
        printSettings.duplexMode = "long_edge";
      }
      notes.push("Converted to white-background / crisp black-text eco-ink mode.");
    }

    if (/(black[- ]*(and|&)[- ]*white|b\s*&\s*w|grayscale|greyscale|कृष्णधवल|ब्लैक\s*एंड\s*व्हाइट)/.test(low) && !ops.some((o) => o.op === "eco_ink")) {
      if (/grayscale|greyscale/.test(low)) {
        ops.push({ op: "grayscale" });
      } else {
        ops.push({ op: "bw_threshold", threshold: 165 });
      }
      printSettings.printMode = "bw";
      notes.push("Prepared file for black-and-white printing.");
    }

    // 3. Scan enhancement & neatness / enlarge text while keeping pages low
    if (/(make.*text.*larger|enlarge\s*text|bigger\s*text|crop\s*margin)/.test(low)) {
      ops.push({ op: "scan_enhance", autoCrop: true, whiten: true, sharpen: true });
      ops.push({ op: "page_size", size: "A4", marginMm: 4 });
      notes.push("Trimmed outer margins, enhanced faded text contrast, and refitted to A4 with minimal 4 mm margins to maximize text size without increasing page count.");
    } else if (/(scan|neat|shadow|deskew|faded|perspective|clean\s*up|स्वच्छ|साफ)/.test(low)) {
      ops.push({ op: "scan_enhance", autoCrop: true, whiten: true, sharpen: true });
      ops.push({ op: "page_size", size: "A4", marginMm: 8 });
      notes.push("Cleaned shadows, whitened background, sharpened text, and aligned onto A4.");
    }

    // 4. Blank pages & orientation
    if (/(blank\s*page|empty\s*page|रिकामे\s*पान|खाली\s*पेज)/.test(low)) {
      ops.push({ op: "remove_blank_pages", thresholdPercent: 0.35 });
      notes.push("Scanning pages for blank sheets below ink threshold and removing them.");
    }

    if (/(auto[- ]*orient|incorrectly\s*oriented|wrong\s*orientation|rotate|वळवा|घुमाएँ)/.test(low)) {
      if (/(90|180|270|left|right|clockwise)/.test(low)) {
        const deg = /180/.test(low) ? 180 : /(left|-90|anticlock|counter)/.test(low) ? -90 : 90;
        ops.push({ op: "rotate", degrees: deg, pages: "all" });
        notes.push(`Rotated document by ${deg}°.`);
      } else {
        ops.push({ op: "auto_orient" });
        notes.push("Standardizing mismatched page orientations cleanly.");
      }
    }

    // 5. Compress / Watermark / Page numbers / OCR

    if (/(compress|smaller\s*size|reduce\s*size|कॉम्प्रेस)/.test(low)) {
      ops.push({ op: "compress", dpi: 120, quality: 0.65 });
      notes.push("Compressing PDF raster streams cleanly for faster printing & smaller upload.");
    }

    if (/page\s*number|numbering|पान\s*क्रमांक/.test(low)) {
      ops.push({ op: "page_numbers", position: "bottom-center", format: "Page {n} of {total}" });
      notes.push("Adding sequential page numbers.");
    }

    if (/watermark/.test(low)) {
      const wmMatch = instruction.match(/watermark\s*(?:with|text|:)?\s*["']?([^"']+)["']?/i);
      const wmText = wmMatch && wmMatch[1] ? wmMatch[1].trim().slice(0, 40) : "";
      if (!wmText || wmText.toLowerCase() === "watermark") {
        return {
          mode: "local_rule_planner",
          explanation: "What watermark text would you like placed on the pages?",
          needs_clarification: true,
          clarification_question: "Specify watermark text (e.g., DRAFT or CONFIDENTIAL).",
          clarification_options: [
            { label: "Watermark: DRAFT", prompt: 'Add watermark "DRAFT"' },
            { label: "Watermark: CONFIDENTIAL", prompt: 'Add watermark "CONFIDENTIAL"' },
          ],
          operations: [],
        };
      }
      ops.push({ op: "watermark_text", text: wmText, opacity: 0.2 });
    }

    if (/(ocr|searchable|extract\s*text)/.test(low)) {
      ops.push({ op: "ocr_searchable_pdf", language: "eng" });
      notes.push("Running local OCR and embedding selectable searchable text.");
    }

    // 6. N-up pages per sheet (handles English, Roman Marathi e.g. "2 page eka A4 var", Hinglish)
    const nupWordMap = { two: 2, four: 4, six: 6, nine: 9, sixteen: 16, दोन: 2, चार: 4, सहा: 6, दो: 2, "2": 2, "4": 4, "6": 6, "9": 9, "16": 16 };
    const nupMatch = low.match(/\b(two|four|six|nine|sixteen|दोन|चार|सहा|दो|2|4|6|9|16)\s*(?:pages?\s*(?:per|on|eka|ek)\s*(?:one|a|1)?\s*(?:a4\s*)?(?:sheet|var|par|pe|पानावर)|per\s*page|up)\b/i);
    if (nupMatch) {
      const n = nupWordMap[nupMatch[1].toLowerCase()] || 4;
      ops.push({ op: "nup", nUp: n });
      printSettings.pagesPerSheet = 1; // Already imposed cleanly onto A4 sheets!
      notes.push(`Imposing ${n} pages per A4 sheet cleanly.`);
    }

    // 7. Image resize / trim crop / format convert when an image is uploaded
    const resizeMatch = low.match(/(?:resize|width).*?\b(\d{3,4})\s*px/i);
    if (resizeMatch) {
      ops.push({ op: "image_resize", widthPx: Number(resizeMatch[1]) });
      notes.push(`Resizing image width to ${resizeMatch[1]} px.`);
    }
    const cropMatch = low.match(/crop\s*(?:margin)?\s*(\d{1,2})\s*%?/i);
    if (cropMatch) {
      ops.push({ op: "image_crop", trimPercent: Number(cropMatch[1]) });
      notes.push(`Trimming ${cropMatch[1]}% outer image margin.`);
    }
    if (/convert.*\b(png|jpg|jpeg)\b/i.test(low) && imageCount > 0 && pdfCount === 0) {
      const fmt = /png/i.test(low) ? "image/png" : "image/jpeg";
      ops.push({ op: "image_convert", format: fmt });
      notes.push(`Converting image format to ${fmt === "image/png" ? "PNG" : "JPG"}.`);
    }

    if (!ops.length) {
      return {
        mode: "local_rule_planner",
        explanation:
          lang === "mr"
            ? "मी तुमचे डॉक्युमेंट थेट संपादित करू शकतो. कृपया स्पष्ट सांगा — उदा. 'Invert this PDF', 'White background black text', '4 pages on one A4 sheet', किंवा 'Arrange photos in passport size, 8 copies each'."
            : lang === "hi"
            ? "मैं आपका दस्तावेज़ सीधे संपादित कर सकता हूँ। कृपया स्पष्ट निर्देश दें — जैसे 'Invert this PDF', 'Make backgrounds white and text black', '4 pages on 1 A4 sheet', या 'Arrange photos passport size, 8 copies'।"
            : "Tell me what edit you'd like — for example: 'Invert this PDF', 'Make backgrounds white and text black', 'Put 4 pages on one A4 sheet', 'Remove blank pages', or 'Arrange photos in passport size, 8 copies each'.",
        needs_clarification: true,
        clarification_question: "Choose a ready action or refine your instruction:",
        clarification_options: [
          { label: "Smart Invert Dark PDF", prompt: "Invert this PDF background-aware" },
          { label: "White BG + Black Text (Eco)", prompt: "Make all backgrounds white and text black" },
          { label: "4 Pages per A4 Sheet", prompt: "Put four pages on one A4 sheet" },
          { label: "Clean Scan + Remove Blanks", prompt: "Remove blank pages and clean scanned pages cleanly for printing" },
        ],
        operations: [],
      };
    }

    return {
      mode: "local_rule_planner",
      explanation: notes.join(" ") || "Prepared editing plan ready to execute on your document.",
      needs_clarification: false,
      operations: sanitizePlanOperations(ops),
      recommended_print_settings: Object.keys(printSettings).length ? printSettings : undefined,
    };
  }

  async function requestStudioPlan({ message, filesMeta = [], history = [], language = "en", getAuthToken, supabaseUrl, anonKey, timeoutMs = 18000 }) {
    const localFallback = () => {
      const plan = buildDeterministicStudioPlan(message, filesMeta, language);
      return { ...plan, sourceEngine: "local_fallback" };
    };

    try {
      const token = typeof getAuthToken === "function" ? await getAuthToken() : null;
      if (!token || !supabaseUrl || !anonKey) {
        return {
          sourceEngine: "gemini_unavailable",
          mode: "gemini_unavailable",
          providerConfigured: true,
          errorCategory: "auth_required",
          errorMessage: "Please sign in with your customer account to use live Gemini Cloud AI planning.",
          fallbackPlan: localFallback(),
        };
      }
      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      let res;
      try {
        res = await fetch(`${supabaseUrl}/functions/v1/customer-ai`, {
          method: "POST",
          signal: controller ? controller.signal : undefined,
          headers: {
            "Content-Type": "application/json",
            apikey: anonKey,
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: "studio_plan",
            message,
            files_meta: filesMeta,
            history,
            language,
          }),
        });
      } finally {
        if (timer) clearTimeout(timer);
      }

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.live_ai && data.plan) {
        const cleanOps = sanitizePlanOperations(data.plan.operations);
        const needsClarify = Boolean(data.plan.needs_clarification) && !cleanOps.length;
        if (cleanOps.length || needsClarify) {
          const recSettings = data.plan.recommended_print_settings ? { ...data.plan.recommended_print_settings } : undefined;
          if (recSettings && cleanOps.some((o) => o.op === "nup" || o.op === "photo_sheet_a4")) {
            recSettings.pagesPerSheet = 1;
          }
          return {
            sourceEngine: "gemini_cloud",
            mode: `gemini_cloud (${data.model || "gemini"})`,
            provider: data.provider || "gemini_cloud",
            model: data.model || "gemini",
            providerConfigured: Boolean(data.provider_configured),
            language: data.language || language,
            usage: data.usage || null,
            explanation: data.plan.explanation,
            needs_clarification: needsClarify,
            clarification_question: data.plan.clarification_question || "",
            clarification_options: Array.isArray(data.plan.clarification_options) ? data.plan.clarification_options : [],
            operations: cleanOps,
            recommended_print_settings: recSettings,
          };
        }
      }

      const errCat = res.status === 401
        ? "auth_required"
        : res.status === 403
        ? "forbidden"
        : res.status === 429
        ? "quota_exceeded"
        : data?.error_category || "provider_error";
      const errMsg = data?.error || (res.status === 429
        ? "Too many quick AI requests. Please wait briefly or run Local Operation Planner."
        : "Gemini Cloud AI could not plan this instruction right now.");

      return {
        sourceEngine: "gemini_unavailable",
        mode: "gemini_unavailable",
        providerConfigured: Boolean(data?.provider_configured),
        model: data?.model || null,
        errorCategory: errCat,
        errorMessage: errMsg,
        fallbackPlan: localFallback(),
      };
    } catch (err) {
      const isTimeout = err?.name === "AbortError" || /abort|timeout/i.test(String(err?.message || ""));
      return {
        sourceEngine: "gemini_unavailable",
        mode: "gemini_unavailable",
        providerConfigured: true,
        errorCategory: isTimeout ? "timeout" : "network_error",
        errorMessage: isTimeout
          ? "Gemini Cloud AI timed out while planning. You can retry or run the Local Operation Planner."
          : "Network error reaching Gemini Cloud AI. You can run the Local Operation Planner offline.",
        fallbackPlan: localFallback(),
      };
    }
  }

  return {
    ALLOWED_OPS,
    sanitizePlanOperations,
    buildDeterministicStudioPlan,
    requestStudioPlan,
  };
});
