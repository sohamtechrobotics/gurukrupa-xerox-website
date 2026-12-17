/* Gurukrupa AI 4.1 — Floating Customer AI Assistant (EN / MR / HI, Voice, Privacy Isolation, Checkout Handoff) */
(() => {
  if (window.__gkxCustomerAiMounted) return;
  window.__gkxCustomerAiMounted = true;

  const cfg = window.GURUKRUPA_CONFIG || {};
  const SUPABASE_URL = cfg.supabaseUrl || "https://fnsueklwnlndbismlwda.supabase.co";
  const SUPABASE_KEY = cfg.supabasePublishableKey || "sb_publishable_YeQac-5UJ8yjNb1xzyU7BA_luVBWfZ7";
  const GUEST_HISTORY_KEY = "gkx_customer_ai_guest_v1";
  const VOICE_LOCALES = { en: "en-IN", mr: "mr-IN", hi: "hi-IN" };

  const COPY = {
    en: {
      title: "Gurukrupa AI",
      launcher: "Gurukrupa AI",
      subtitleSignedIn: "Signed in · Private account & order help",
      subtitleGuest: "Customer Assistant · Public shop & print help",
      welcome: "Namaste! Welcome to Gurukrupa Xerox & Soham Multiservices. I'm your AI assistant. How can I help you today?",
      privacy: "Privacy: Never share passwords or OTPs here. Sign in to view your own orders privately.",
      placeholder: "Ask about services, print price, orders, or type in EN / MR / HI...",
      send: "Send",
      thinking: "Gurukrupa AI is checking...",
      voiceSpeak: "Speak",
      voiceStop: "Listening...",
      voiceReplyOn: "Voice On",
      voiceReplyOff: "Voice Off",
      clearHistory: "Clear",
      enquiryBtn: "Enquiry Form",
      closeLabel: "Close Gurukrupa AI",
      micUnsupported: "Voice input isn't supported in this browser. Please type your question below.",
      micDenied: "Microphone permission was declined. You can type your question below.",
      modeLive: "AI Live",
      modeGuided: "Guided Help",
      suggestions: [
        { label: "Print Online pricing", cmd: "What are your Print Online prices and supported file formats?" },
        { label: "25 pages B&W double", cmd: "I want to print 25 pages in black and white, double-sided." },
        { label: "Shop hours & contact", cmd: "What are your shop timings, address, and contact details?" },
        { label: "My orders", cmd: "Show my print orders and payment status" },
        { label: "Available services", cmd: "What services do you offer?" },
        { label: "Payment verification help", cmd: "How does PhonePe payment verification work?" },
      ],
    },
    mr: {
      title: "गुरुकृपा AI",
      launcher: "गुरुकृपा AI",
      subtitleSignedIn: "साइन इन · खाजगी ऑर्डर आणि मदत",
      subtitleGuest: "ग्राहक सहाय्यक · सेवा व प्रिंट माहिती",
      welcome: "नमस्ते! गुरुकृपा झेरॉक्स अँड सोहम मल्टीसर्व्हिसेसमध्ये स्वागत आहे. मी तुमचा AI सहाय्यक आहे. आज मी तुम्हाला कशी मदत करू शकतो?",
      privacy: "गोपनीयता: येथे पासवर्ड किंवा OTP कधीही शेअर करू नका. तुमचे ऑर्डर पाहण्यासाठी साइन इन करा.",
      placeholder: "सेवा, प्रिंट दर, किंवा ऑर्डरबद्दल मराठीत विचारा...",
      send: "पाठवा",
      thinking: "गुरुकृपा AI तपासत आहे...",
      voiceSpeak: "बोला",
      voiceStop: "ऐकत आहे...",
      voiceReplyOn: "आवाज चालू",
      voiceReplyOff: "आवाज बंद",
      clearHistory: "साफ करा",
      enquiryBtn: "चौकशी करा",
      closeLabel: "गुरुकृपा AI बंद करा",
      micUnsupported: "या ब्राउझरमध्ये व्हॉइस इनपुट उपलब्ध नाही. कृपया खाली टाईप करा.",
      micDenied: "मायक्रोफोनची परवानगी नाकारली आहे. कृपया खाली टाईप करा.",
      modeLive: "AI सक्रिय",
      modeGuided: "मार्गदर्शन",
      suggestions: [
        { label: "प्रिंट ऑनलाइन दर", cmd: "प्रिंट ऑनलाइनचे दर आणि फाइल फॉरमॅट सांगा" },
        { label: "२५ पाने B&W दुहेरी", cmd: "मला २५ पाने काळ्या-पांढऱ्या दुहेरी बाजूने प्रिंट करायची आहेत" },
        { label: "दुकानाची वेळ व पत्ता", cmd: "दुकानाची वेळ, पत्ता आणि संपर्क क्रमांक सांगा" },
        { label: "माझे ऑर्डर्स", cmd: "माझे प्रिंट ऑर्डर्स आणि पेमेंट स्थिती दाखवा" },
        { label: "उपलब्ध सेवा", cmd: "तुमच्याकडे कोणत्या सेवा उपलब्ध आहेत?" },
        { label: "पेमेंट पडताळणी मदत", cmd: "PhonePe पेमेंट पडताळणी कशी होते?" },
      ],
    },
    hi: {
      title: "गुरुकृपा AI",
      launcher: "गुरुकृपा AI",
      subtitleSignedIn: "साइन इन · निजी ऑर्डर सहायता",
      subtitleGuest: "ग्राहक सहायक · सेवा और प्रिंट मदद",
      welcome: "नमस्ते! गुरुकृपा ज़ेरॉक्स एंड सोहम मल्टीसर्विसेस में आपका स्वागत है। मैं आपका AI सहायक हूँ। आज मैं आपकी क्या मदद कर सकता हूँ?",
      privacy: "गोपनीयता: कृपया यहाँ पासवर्ड या OTP न लिखें। अपने ऑर्डर देखने के लिए साइन इन करें।",
      placeholder: "सेवाओं, प्रिंट दर या ऑर्डर के बारे में हिंदी में पूछें...",
      send: "भेजें",
      thinking: "गुरुकृपा AI जाँच रहा है...",
      voiceSpeak: "बोलें",
      voiceStop: "सुन रहा हूँ...",
      voiceReplyOn: "आवाज़ चालू",
      voiceReplyOff: "आवाज़ बंद",
      clearHistory: "साफ़ करें",
      enquiryBtn: "पूछताछ भेजें",
      closeLabel: "गुरुकृपा AI बंद करें",
      micUnsupported: "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। कृपया नीचे टाइप करें।",
      micDenied: "माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया नीचे टाइप करें।",
      modeLive: "AI सक्रिय",
      modeGuided: "सहायता मोड",
      suggestions: [
        { label: "प्रिंट ऑनलाइन कीमतें", cmd: "Print Online की दरें और फाइल प्रारूप बताएं" },
        { label: "25 पेज B&W दोनों तरफ", cmd: "मुझे 25 पेज ब्लैक एंड व्हाइट दोनों तरफ प्रिंट करवाने हैं" },
        { label: "दुकान का समय व पता", cmd: "दुकान का समय, पता और संपर्क नंबर बताएं" },
        { label: "मेरे ऑर्डर", cmd: "मेरे प्रिंट ऑर्डर और भुगतान की स्थिति दिखाएं" },
        { label: "उपलब्ध सेवाएँ", cmd: "आपके यहाँ कौन-कौन सी सेवाएँ उपलब्ध हैं?" },
        { label: "भुगतान सत्यापन मदद", cmd: "PhonePe भुगतान सत्यापन कैसे काम करता है?" },
      ],
    },
  };

  function getSavedLang() {
    try {
      const saved = localStorage.getItem("gurukrupa-language");
      if (saved === "mr" || saved === "hi" || saved === "en") return saved;
    } catch (_) {}
    return "en";
  }

  function safeHref(raw, fallback = "contact.html") {
    const s = String(raw || "").trim();
    if (/^[a-z0-9-]+\.html(\?[a-z0-9_.=&-]+)?(#[a-z0-9_-]+)?$/i.test(s)) return s;
    return fallback;
  }

  function getStoredAuthToken() {
    try {
      for (const k of Object.keys(localStorage)) {
        if (k.startsWith("sb-") && k.endsWith("-auth-token")) {
          const parsed = JSON.parse(localStorage.getItem(k) || "null");
          if (parsed && parsed.access_token) {
            return {
              storageKey: k,
              raw: parsed,
              token: parsed.access_token,
              refreshToken: parsed.refresh_token || null,
              expiresAt: Number(parsed.expires_at || 0),
              user: parsed.user || null,
            };
          }
        }
      }
    } catch (_) {}
    return null;
  }

  async function resolveAuthToken() {
    if (window.GKXAuth && typeof window.GKXAuth.getClient === "function") {
      try {
        const client = window.GKXAuth.getClient();
        const { data } = await client.auth.getSession();
        if (data?.session?.access_token) {
          return { token: data.session.access_token, authenticated: true };
        }
      } catch (_) {}
    }
    const stored = getStoredAuthToken();
    if (!stored || !stored.token) return { token: null, authenticated: false };
    const nowSec = Math.floor(Date.now() / 1000);
    if (stored.expiresAt && stored.expiresAt - nowSec < 45 && stored.refreshToken) {
      try {
        const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
          body: JSON.stringify({ refresh_token: stored.refreshToken }),
        });
        if (r.ok) {
          const refreshed = await r.json().catch(() => null);
          if (refreshed?.access_token) {
            try {
              const updatedSession = {
                ...(stored.raw || {}),
                access_token: refreshed.access_token,
                refresh_token: refreshed.refresh_token || stored.refreshToken,
                expires_in: refreshed.expires_in || 3600,
                expires_at: Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || 3600),
                user: refreshed.user || stored.user || null,
              };
              localStorage.setItem(stored.storageKey, JSON.stringify(updatedSession));
            } catch (_) {}
            return { token: refreshed.access_token, authenticated: true };
          }
        }
      } catch (_) {}
      return { token: null, authenticated: false };
    }
    return { token: stored.token, authenticated: true };
  }

  const state = {
    open: false,
    loading: false,
    language: getSavedLang(),
    authenticated: false,
    conversationId: null,
    messages: [],
    voiceReplies: false,
    listening: false,
    recognition: null,
    modeLabel: null,
    showEnquiryComposer: false,
    historyLoadedForAuth: null,
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function loadGuestMessages() {
    try {
      const raw = sessionStorage.getItem(GUEST_HISTORY_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length) return parsed.slice(-20);
    } catch (_) {}
    return [];
  }

  function saveGuestMessages() {
    if (state.authenticated) return;
    try {
      const toStore = state.messages.filter((m) => !m.isGreeting).slice(-20);
      sessionStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(toStore));
    } catch (_) {}
  }

  async function callCustomerAi(payload) {
    const auth = await resolveAuthToken();
    state.authenticated = auth.authenticated;
    const headers = {
      "Content-Type": "application/json",
      apikey: SUPABASE_KEY,
    };
    if (auth.token) headers.Authorization = `Bearer ${auth.token}`;

    const res = await fetch(`${SUPABASE_URL}/functions/v1/customer-ai`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload || {}),
    });
    const out = await res.json().catch(() => ({}));
    if (res.status === 401 && auth.token) {
      // Token stale — retry cleanly as anonymous visitor if user is no longer signed in
      state.authenticated = false;
      delete headers.Authorization;
      const retry = await fetch(`${SUPABASE_URL}/functions/v1/customer-ai`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload || {}),
      });
      const retryOut = await retry.json().catch(() => ({}));
      if (!retry.ok || !retryOut.success) {
        throw new Error(retryOut.error || "Could not reach Gurukrupa AI right now.");
      }
      return retryOut;
    }
    if (!res.ok || !out.success) {
      throw new Error(out.error || "Could not complete request right now.");
    }
    return out;
  }

  function speakText(text, lang) {
    if (!state.voiceReplies || !("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(String(text).slice(0, 500));
      utt.lang = VOICE_LOCALES[lang] || "en-IN";
      window.speechSynthesis.speak(utt);
    } catch (_) {}
  }

  function buildRichCard(card, msgIndex) {
    if (!card || typeof card !== "object") return null;
    const t = card.type;

    if (t === "pricing_draft") {
      if (card.cancelled) {
        const cancelledBox = el("div", "gkx-ai-card");
        cancelledBox.appendChild(el("div", "gkx-ai-card-title", "Draft Cancelled"));
        cancelledBox.appendChild(el("p", "gkx-ai-card-note", "This print draft was discarded. Ask whenever you want to prepare a new estimate."));
        return cancelledBox;
      }

      const box = el("div", "gkx-ai-card gkx-ai-card-draft");
      const head = el("div", "gkx-ai-card-head");
      head.appendChild(el("div", "gkx-ai-card-title", card.service_name || "Smart Order Summary"));
      head.appendChild(el("span", "gkx-ai-card-badge", "DRAFT ESTIMATE"));
      box.appendChild(head);

      const grid = el("div", "gkx-ai-kv-list");
      const rows = [
        ...(card.file_name ? [["Document", card.file_name]] : []),
        ["Paper Size", card.paper_size || "A4"],
        ["Print Mode", card.print_mode_label || "Black & White"],
        ["Sides", card.duplex_label || "Single-sided"],
        ["Pages", `${card.selected_pages || card.total_pages || 0} pages${card.page_ranges ? ` (${card.page_ranges})` : ""}`],
        ["Copies", String(card.copies || 1)],
        ["Finishing", card.finishing_label || "Standard Print"],
        ["Sheets & Rate", `${card.total_sheets || 0} × ₹${card.rate_per_sheet || 0}/sheet`],
        ["Estimated Total", `₹${Number(card.estimated_total_inr || 0).toLocaleString("en-IN")}`],
      ];
      rows.forEach(([k, v]) => {
        const row = el("div", "gkx-ai-kv-row");
        row.appendChild(el("span", "", k));
        row.appendChild(el("strong", "", v));
        grid.appendChild(row);
      });
      box.appendChild(grid);

      if (card.file_warning) {
        box.appendChild(el("p", "gkx-ai-card-warn", card.file_warning));
      }
      if (card.finishing_note) {
        box.appendChild(el("p", "gkx-ai-card-note", card.finishing_note));
      }
      if (Array.isArray(card.missing_details) && card.missing_details.length) {
        box.appendChild(el("p", "gkx-ai-card-note", `Next required: ${card.missing_details.join(" · ")}`));
      }
      box.appendChild(el("p", "gkx-ai-card-note", "Estimate only — no order has been created yet. Complete file upload and PhonePe/UPI payment on Print Online."));

      if (card.editing) {
        const editForm = el("form", "gkx-ai-draft-edit");
        const modeSel = el("select", "gkx-ai-mini-input");
        [["bw", "Black & White (₹3 single / ₹5 double)"], ["colour", "Colour (₹10 single / ₹20 double)"]].forEach(([val, lbl]) => {
          const opt = el("option", "", lbl);
          opt.value = val;
          if ((card.print_mode || "bw") === val) opt.selected = true;
          modeSel.appendChild(opt);
        });
        const sideSel = el("select", "gkx-ai-mini-input");
        [["single", "Single-sided"], ["long_edge", "Double-sided (Long-edge)"], ["short_edge", "Double-sided (Short-edge)"]].forEach(([val, lbl]) => {
          const opt = el("option", "", lbl);
          opt.value = val;
          if ((card.duplex_mode || "single") === val) opt.selected = true;
          sideSel.appendChild(opt);
        });
        const finSel = el("select", "gkx-ai-mini-input");
        [["none", "Standard Print"], ["spiral_binding", "Spiral Binding (Shop quote)"], ["lamination", "Lamination (Shop quote)"], ["staple", "Corner Staple"]].forEach(([val, lbl]) => {
          const opt = el("option", "", lbl);
          opt.value = val;
          if ((card.finishing || "none") === val) opt.selected = true;
          finSel.appendChild(opt);
        });
        const pagesIn = el("input", "gkx-ai-mini-input");
        pagesIn.type = "number";
        pagesIn.min = "1";
        pagesIn.max = "10000";
        pagesIn.value = String(card.total_pages || card.selected_pages || 1);
        pagesIn.placeholder = "Total pages";
        const copiesIn = el("input", "gkx-ai-mini-input");
        copiesIn.type = "number";
        copiesIn.min = "1";
        copiesIn.max = "500";
        copiesIn.value = String(card.copies || 1);
        copiesIn.placeholder = "Copies";

        const filePick = el("input", "gkx-ai-mini-input");
        filePick.type = "file";
        filePick.accept = ".pdf,.jpg,.jpeg,.png,.doc,.docx";
        filePick.title = "Optional: check local PDF/image format & page count";
        filePick.addEventListener("change", async () => {
          const f = filePick.files?.[0];
          if (!f) return;
          const ext = f.name.split(".").pop()?.toLowerCase() || "";
          card.file_name = f.name;
          if (f.size > 15 * 1024 * 1024) {
            card.file_warning = `${f.name} exceeds the 15 MB per-file limit.`;
            render();
            return;
          }
          if (ext === "doc" || ext === "docx") {
            card.file_warning = "Word documents (.doc/.docx) must be exported as PDF before Print Online upload.";
            render();
            return;
          }
          if (ext === "jpg" || ext === "jpeg" || ext === "png") {
            pagesIn.value = "1";
            card.file_warning = null;
          } else if (ext === "pdf") {
            card.file_warning = null;
            if (window.pdfjsLib) {
              try {
                const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
                pagesIn.value = String(pdf.numPages);
              } catch (_) {}
            }
          } else {
            card.file_warning = `Format '.${ext}' is unsupported. Use PDF, JPG, or PNG.`;
          }
        });

        const applyBtn = el("button", "gkx-ai-card-btn", "Recalculate Estimate");
        applyBtn.type = "submit";
        editForm.append(modeSel, sideSel, pagesIn, copiesIn, finSel, filePick, applyBtn);
        editForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          applyBtn.disabled = true;
          applyBtn.textContent = "Calculating...";
          try {
            const out = await callCustomerAi({
              action: "calculate_draft",
              language: state.language,
              draft: {
                pages: Number(pagesIn.value || 1),
                copies: Number(copiesIn.value || 1),
                print_mode: modeSel.value,
                duplex_mode: sideSel.value,
                finishing: finSel.value,
                file_name: card.file_name || undefined,
              },
            });
            const updatedCard = out.cards?.[0];
            if (updatedCard && state.messages[msgIndex]?.cards) {
              const cardIdx = state.messages[msgIndex].cards.indexOf(card);
              if (cardIdx >= 0) {
                state.messages[msgIndex].cards[cardIdx] = { ...updatedCard, editing: false };
              }
            }
            saveGuestMessages();
            render();
          } catch (err) {
            applyBtn.disabled = false;
            applyBtn.textContent = "Recalculate Estimate";
            const w = editForm.querySelector(".gkx-ai-card-warn") || el("p", "gkx-ai-card-warn");
            w.textContent = err.message || "Could not recalculate.";
            if (!w.parentNode) editForm.appendChild(w);
          }
        });
        box.appendChild(editForm);
      }

      const actionsRow = el("div", "gkx-ai-card-actions");
      const editBtn = el("button", "gkx-ai-lang-btn", card.editing ? "Hide Editor" : "Edit / Recalculate");
      editBtn.type = "button";
      editBtn.addEventListener("click", () => {
        card.editing = !card.editing;
        render();
      });
      const cancelBtn = el("button", "gkx-ai-lang-btn", "Cancel Draft");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", () => {
        card.cancelled = true;
        saveGuestMessages();
        render();
      });
      actionsRow.append(editBtn, cancelBtn);
      box.appendChild(actionsRow);

      const cta = el("button", "gkx-ai-card-btn", card.requires_login_at_checkout ? "Sign In & Open Print Online ↗" : "Continue to Print Online ↗");
      cta.type = "button";
      cta.addEventListener("click", () => {
        try {
          if (card.prefill) sessionStorage.setItem("gkx-reorder-prefs", JSON.stringify(card.prefill));
          sessionStorage.setItem("gkx-ai-print-draft", JSON.stringify(card));
        } catch (_) {}
        location.href = safeHref(card.checkout_url, "print-online.html");
      });
      box.appendChild(cta);
      return box;
    }

    if (t === "services" && Array.isArray(card.items)) {
      const wrap = el("div", "gkx-ai-card-stack");
      card.items.slice(0, 4).forEach((s) => {
        const item = el("div", "gkx-ai-card");
        if (s.category) item.appendChild(el("span", "gkx-ai-card-badge", s.category));
        item.appendChild(el("div", "gkx-ai-card-title", s.name || "Service"));
        if (s.description) item.appendChild(el("p", "gkx-ai-card-desc", s.description));
        const a = el("a", "gkx-ai-card-link", `${s.cta || "Open"} ↗`);
        a.href = safeHref(s.href, "services.html");
        item.appendChild(a);
        wrap.appendChild(item);
      });
      return wrap;
    }

    if (t === "orders" && Array.isArray(card.items)) {
      const wrap = el("div", "gkx-ai-card-stack");
      card.items.slice(0, 5).forEach((o) => {
        const item = el("div", "gkx-ai-card");
        const head = el("div", "gkx-ai-card-head");
        head.appendChild(el("strong", "", o.reference || "Order"));
        head.appendChild(el("span", "gkx-ai-card-badge", o.status_label || o.status || ""));
        item.appendChild(head);
        if (o.print_summary) item.appendChild(el("p", "gkx-ai-card-desc", o.print_summary));
        item.appendChild(el("p", "gkx-ai-card-note", `Total: ₹${Number(o.estimated_total || 0).toLocaleString("en-IN")} · Payment: ${o.payment_status || "PENDING"}`));
        if (o.explanation) item.appendChild(el("p", "gkx-ai-card-note", o.explanation));
        const link = el("a", "gkx-ai-card-link", "Open Customer Dashboard ↗");
        link.href = "dashboard.html";
        item.appendChild(link);
        wrap.appendChild(item);
      });
      return wrap;
    }

    if (t === "payment_status" && Array.isArray(card.items)) {
      const wrap = el("div", "gkx-ai-card-stack");
      card.items.slice(0, 4).forEach((p) => {
        const item = el("div", "gkx-ai-card");
        const head = el("div", "gkx-ai-card-head");
        head.appendChild(el("strong", "", p.reference || "Payment"));
        head.appendChild(el("span", "gkx-ai-card-badge", p.status_label || p.request_status || ""));
        item.appendChild(head);
        item.appendChild(el("p", "gkx-ai-card-note", `Amount: ₹${Number(p.estimated_total || 0).toLocaleString("en-IN")} · UTR: ${p.utr_masked || "—"}`));
        if (p.explanation) item.appendChild(el("p", "gkx-ai-card-desc", p.explanation));
        if (p.review_note) item.appendChild(el("p", "gkx-ai-card-warn", `Review note: ${p.review_note}`));
        wrap.appendChild(item);
      });
      return wrap;
    }

    if (t === "enquiry_preview") {
      const box = el("div", "gkx-ai-card gkx-ai-card-draft");
      box.appendChild(el("div", "gkx-ai-card-title", "Confirm Enquiry Submission"));
      const list = el("div", "gkx-ai-kv-list");
      [
        ["Name", card.customer_name],
        ["Mobile", card.customer_phone],
        ["Service", card.service_type],
        ["Message", card.message],
      ].forEach(([k, v]) => {
        const r = el("div", "gkx-ai-kv-row");
        r.appendChild(el("span", "", k));
        r.appendChild(el("strong", "", v || "—"));
        list.appendChild(r);
      });
      box.appendChild(list);
      const rowBtns = el("div", "gkx-ai-card-actions");
      const submitBtn = el("button", "gkx-ai-card-btn", card.submitted ? "Submitted ✓" : "Send Enquiry to Shop ↗");
      submitBtn.type = "button";
      submitBtn.disabled = Boolean(card.submitted);
      submitBtn.addEventListener("click", async () => {
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
        try {
          const out = await callCustomerAi({
            action: "submit_enquiry",
            conversation_id: state.conversationId,
            language: state.language,
            enquiry: {
              customer_name: card.customer_name,
              customer_phone: card.customer_phone,
              service_type: card.service_type,
              message: card.message,
              preferred_date: card.preferred_date || null,
            },
          });
          if (state.messages[msgIndex]?.cards) {
            card.submitted = true;
          }
          state.messages.push({
            role: "assistant",
            content: out.data?.message || "Your enquiry has been saved to the shop inbox.",
            cards: out.cards || [],
          });
          saveGuestMessages();
          render();
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Send Enquiry to Shop ↗";
          state.messages.push({
            role: "assistant",
            content: err.message || "Could not submit enquiry. Please try contact.html or call +91 77450 62299.",
          });
          render();
        }
      });
      rowBtns.appendChild(submitBtn);
      box.appendChild(rowBtns);
      return box;
    }

    if (t === "enquiry_submitted") {
      const box = el("div", "gkx-ai-card");
      box.appendChild(el("div", "gkx-ai-card-title", "Enquiry Confirmed & Saved"));
      box.appendChild(el("p", "gkx-ai-card-desc", `Reference: ${String(card.enquiry_id || "").slice(0, 8).toUpperCase()} · Service: ${card.service_type || "General"}`));
      box.appendChild(el("p", "gkx-ai-card-note", `Saved directly in Gurukrupa Xerox shop inbox. For urgent help call ${card.shop_phone || "+91 77450 62299"}.`));
      return box;
    }

    if (t === "support") {
      const box = el("div", "gkx-ai-card");
      if (card.title) box.appendChild(el("div", "gkx-ai-card-title", card.title));
      if (Array.isArray(card.lines)) {
        card.lines.slice(0, 4).forEach((ln) => {
          box.appendChild(el("p", "gkx-ai-card-note", ln));
        });
      }
      if (Array.isArray(card.links)) {
        const linksWrap = el("div", "gkx-ai-card-links");
        card.links.slice(0, 3).forEach((lk) => {
          const a = el("a", "gkx-ai-card-link", lk.label || "Open");
          a.href = safeHref(lk.href, "contact.html");
          linksWrap.appendChild(a);
        });
        box.appendChild(linksWrap);
      }
      return box;
    }

    return null;
  }

  async function ensureInitialState() {
    const auth = await resolveAuthToken();
    state.authenticated = auth.authenticated;

    if (auth.authenticated && state.historyLoadedForAuth !== "auth") {
      state.historyLoadedForAuth = "auth";
      try {
        const out = await callCustomerAi({ action: "history", language: state.language });
        if (out.conversation_id) state.conversationId = out.conversation_id;
        if (Array.isArray(out.messages) && out.messages.length) {
          state.messages = out.messages;
          return;
        }
      } catch (_) {}
    } else if (!auth.authenticated && state.historyLoadedForAuth !== "guest") {
      state.historyLoadedForAuth = "guest";
      const guestMsgs = loadGuestMessages();
      if (guestMsgs.length) {
        state.messages = guestMsgs;
        return;
      }
    }

    if (!state.messages.length) {
      const c = COPY[state.language] || COPY.en;
      state.messages = [{ role: "assistant", content: c.welcome, isGreeting: true }];
    }
  }

  async function sendPrompt(rawText) {
    const text = String(rawText || "").trim();
    if (!text || state.loading) return;
    state.showEnquiryComposer = false;
    state.messages = state.messages.filter((m) => !m.isTransient);
    state.messages.push({ role: "user", content: text });
    state.loading = true;
    saveGuestMessages();
    render();

    try {
      const historyPayload = state.authenticated
        ? undefined
        : state.messages.filter((m) => !m.isGreeting).slice(-6).map((m) => ({ role: m.role, content: m.content }));

      const out = await callCustomerAi({
        action: "chat",
        conversation_id: state.conversationId,
        language: state.language,
        message: text,
        history: historyPayload,
      });

      if (out.conversation_id) state.conversationId = out.conversation_id;
      if (out.language && COPY[out.language]) state.language = out.language;
      const c = COPY[state.language] || COPY.en;
      state.modeLabel = out.mode === "live" ? c.modeLive : c.modeGuided;

      state.messages.push({
        role: "assistant",
        content: out.reply || "Here is what I found.",
        cards: Array.isArray(out.cards) ? out.cards : [],
      });
      saveGuestMessages();
      speakText(out.reply, state.language);
    } catch (err) {
      state.messages.push({
        role: "assistant",
        content: err.message || "Unable to respond right now. Please try contact.html or call +91 77450 62299.",
      });
    } finally {
      state.loading = false;
      render();
    }
  }

  function toggleVoiceInput() {
    const c = COPY[state.language] || COPY.en;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      state.messages.push({ role: "assistant", content: c.micUnsupported, isTransient: true });
      render();
      return;
    }
    if (state.listening && state.recognition) {
      try { state.recognition.stop(); } catch (_) {}
      state.listening = false;
      render();
      return;
    }
    try {
      const rec = new SR();
      rec.lang = VOICE_LOCALES[state.language] || "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      state.recognition = rec;
      state.listening = true;
      render();
      rec.onresult = (event) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || "";
        state.listening = false;
        const input = document.getElementById("gkxCustAiInput");
        if (input && transcript) {
          input.value = transcript;
          input.focus();
        }
        render();
        if (transcript) {
          const restoredInput = document.getElementById("gkxCustAiInput");
          if (restoredInput) restoredInput.value = transcript;
        }
      };
      rec.onerror = () => {
        state.listening = false;
        state.messages.push({ role: "assistant", content: c.micDenied, isTransient: true });
        render();
      };
      rec.onend = () => {
        if (state.listening) {
          state.listening = false;
          render();
        }
      };
      rec.start();
    } catch (_) {
      state.listening = false;
      state.messages.push({ role: "assistant", content: c.micDenied, isTransient: true });
      render();
    }
  }

  function mountContainer() {
    let root = document.getElementById("gkxCustomerAiRoot");
    if (!root) {
      root = document.createElement("div");
      root.id = "gkxCustomerAiRoot";
      root.className = "gkx-ai-widget-root";
      document.body.appendChild(root);
    }
    return root;
  }

  function render() {
    const root = mountContainer();
    const c = COPY[state.language] || COPY.en;
    root.classList.toggle("gkx-ai-has-whatsapp", Boolean(document.querySelector(".floating-whatsapp")));
    root.classList.toggle("is-open", state.open);
    root.textContent = "";

    if (!state.open) {
      const btn = el("button", "gkx-ai-launcher");
      btn.id = "gkxCustAiLauncher";
      btn.type = "button";
      btn.setAttribute("aria-label", c.launcher);
      btn.setAttribute("aria-expanded", "false");
      const dot = el("span", "gkx-ai-launcher-icon", "✦");
      dot.setAttribute("aria-hidden", "true");
      btn.appendChild(dot);
      btn.appendChild(el("span", "gkx-ai-launcher-label", c.launcher));
      btn.addEventListener("click", async () => {
        state.open = true;
        render();
        await ensureInitialState();
        render();
        document.getElementById("gkxCustAiInput")?.focus();
      });
      root.appendChild(btn);
      return;
    }

    const panel = el("section", "gkx-ai-panel");
    panel.id = "gkxCustAiPanel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", c.title);

    // Header
    const header = el("div", "gkx-ai-header");
    const headLeft = el("div", "gkx-ai-head-info");
    const titleRow = el("div", "gkx-ai-title-row");
    titleRow.appendChild(el("strong", "", `✦ ${c.title}`));
    if (state.modeLabel) titleRow.appendChild(el("span", "gkx-ai-mode-pill", state.modeLabel));
    headLeft.appendChild(titleRow);
    headLeft.appendChild(el("small", "", state.authenticated ? c.subtitleSignedIn : c.subtitleGuest));
    header.appendChild(headLeft);

    const headControls = el("div", "gkx-ai-head-actions");
    if ("speechSynthesis" in window) {
      const ttsBtn = el("button", "gkx-ai-icon-btn", state.voiceReplies ? "🔊" : "🔇");
      ttsBtn.type = "button";
      ttsBtn.title = state.voiceReplies ? c.voiceReplyOn : c.voiceReplyOff;
      ttsBtn.setAttribute("aria-label", state.voiceReplies ? c.voiceReplyOn : c.voiceReplyOff);
      ttsBtn.addEventListener("click", () => {
        state.voiceReplies = !state.voiceReplies;
        if (!state.voiceReplies) window.speechSynthesis.cancel();
        render();
      });
      headControls.appendChild(ttsBtn);
    }
    const clearBtn = el("button", "gkx-ai-text-btn", c.clearHistory);
    clearBtn.type = "button";
    clearBtn.addEventListener("click", async () => {
      if (state.authenticated) {
        try { await callCustomerAi({ action: "clear_history" }); } catch (_) {}
      } else {
        try { sessionStorage.removeItem(GUEST_HISTORY_KEY); } catch (_) {}
      }
      state.conversationId = null;
      state.messages = [{ role: "assistant", content: c.welcome, isGreeting: true }];
      render();
    });
    headControls.appendChild(clearBtn);

    const closeBtn = el("button", "gkx-ai-close-btn", "×");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", c.closeLabel);
    closeBtn.addEventListener("click", () => {
      state.open = false;
      render();
      document.getElementById("gkxCustAiLauncher")?.focus();
    });
    headControls.appendChild(closeBtn);
    header.appendChild(headControls);
    panel.appendChild(header);

    // Language & quick tools bar
    const langBar = el("div", "gkx-ai-lang-bar");
    [["en", "EN"], ["mr", "मराठी"], ["hi", "हिन्दी"]].forEach(([code, label]) => {
      const lb = el("button", `gkx-ai-lang-btn${state.language === code ? " active" : ""}`, label);
      lb.type = "button";
      lb.addEventListener("click", () => {
        state.language = code;
        if (state.messages.length === 1 && state.messages[0].isGreeting) {
          state.messages[0].content = (COPY[code] || COPY.en).welcome;
        }
        render();
      });
      langBar.appendChild(lb);
    });
    const enqToggle = el("button", "gkx-ai-lang-btn gkx-ai-enq-trigger", c.enquiryBtn);
    enqToggle.type = "button";
    enqToggle.addEventListener("click", () => {
      state.showEnquiryComposer = !state.showEnquiryComposer;
      render();
    });
    langBar.appendChild(enqToggle);
    panel.appendChild(langBar);

    // Privacy banner
    panel.appendChild(el("div", "gkx-ai-privacy-bar", c.privacy));

    // Messages stream
    const stream = el("div", "gkx-ai-messages");
    stream.id = "gkxCustAiMessages";
    state.messages.forEach((m, idx) => {
      const row = el("div", `gkx-ai-msg ${m.role === "user" ? "user" : "assistant"}`);
      const bubble = el("div", "gkx-ai-bubble");
      const rawLines = String(m.content || "").split(/\r?\n/);
      rawLines.forEach((rawLine, lineIdx) => {
        if (lineIdx > 0) bubble.appendChild(document.createElement("br"));
        const line = rawLine.replace(/^#{1,4}\s+/, "").replace(/^\*\s+/, "• ");
        const parts = line.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
        parts.forEach((seg) => {
          if (!seg) return;
          if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
            bubble.appendChild(el("strong", "", seg.slice(2, -2)));
          } else {
            const linkMatch = seg.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
            if (linkMatch) {
              const targetHref = safeHref(linkMatch[2], "");
              if (targetHref) {
                const linkEl = el("a", "gkx-ai-inline-link", linkMatch[1]);
                linkEl.href = targetHref;
                bubble.appendChild(linkEl);
              } else {
                bubble.appendChild(document.createTextNode(linkMatch[1]));
              }
            } else {
              bubble.appendChild(document.createTextNode(seg.replace(/\*([^*\n]{2,120})\*/g, "$1")));
            }
          }
        });
      });
      row.appendChild(bubble);
      if (Array.isArray(m.cards) && m.cards.length) {
        const cardsWrap = el("div", "gkx-ai-cards-wrap");
        m.cards.forEach((card) => {
          const built = buildRichCard(card, idx);
          if (built) cardsWrap.appendChild(built);
        });
        if (cardsWrap.children.length) row.appendChild(cardsWrap);
      }
      stream.appendChild(row);
    });

    if (state.showEnquiryComposer) {
      const formCard = el("form", "gkx-ai-card gkx-ai-enq-form");
      formCard.appendChild(el("div", "gkx-ai-card-title", "Send an Enquiry to Shop"));
      const nameIn = el("input", "gkx-ai-mini-input");
      nameIn.placeholder = "Your Name";
      nameIn.required = true;
      const phoneIn = el("input", "gkx-ai-mini-input");
      phoneIn.placeholder = "10-digit Mobile Number";
      phoneIn.required = true;
      phoneIn.maxLength = 10;
      const svcIn = el("input", "gkx-ai-mini-input");
      svcIn.placeholder = "Service needed (e.g. Colour Printing, Form Filling)";
      svcIn.required = true;
      const msgIn = el("textarea", "gkx-ai-mini-input");
      msgIn.placeholder = "How can Gurukrupa Xerox help you?";
      msgIn.rows = 2;
      msgIn.required = true;
      const submitBtn = el("button", "gkx-ai-card-btn", "Submit Enquiry to Shop ↗");
      submitBtn.type = "submit";
      formCard.append(nameIn, phoneIn, svcIn, msgIn, submitBtn);
      formCard.addEventListener("submit", async (e) => {
        e.preventDefault();
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
        try {
          const out = await callCustomerAi({
            action: "submit_enquiry",
            conversation_id: state.conversationId,
            language: state.language,
            enquiry: {
              customer_name: nameIn.value.trim(),
              customer_phone: phoneIn.value.replace(/\D/g, "").slice(-10),
              service_type: svcIn.value.trim() || "General Support",
              message: msgIn.value.trim(),
            },
          });
          state.showEnquiryComposer = false;
          state.messages.push({
            role: "assistant",
            content: out.data?.message || "Your enquiry has been saved to the shop inbox.",
            cards: out.cards || [],
          });
          saveGuestMessages();
          render();
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit Enquiry to Shop ↗";
          const errEl = formCard.querySelector(".gkx-ai-card-warn") || el("p", "gkx-ai-card-warn");
          errEl.textContent = err.message || "Please check your details and try again.";
          if (!errEl.parentNode) formCard.appendChild(errEl);
        }
      });
      stream.appendChild(formCard);
    }

    if (state.loading) {
      const typing = el("div", "gkx-ai-msg assistant");
      typing.appendChild(el("div", "gkx-ai-bubble gkx-ai-typing", c.thinking));
      stream.appendChild(typing);
    }
    panel.appendChild(stream);

    // Suggested questions
    const suggWrap = el("div", "gkx-ai-suggestions");
    (c.suggestions || []).forEach((s) => {
      const chip = el("button", "gkx-ai-chip", s.label);
      chip.type = "button";
      chip.addEventListener("click", () => sendPrompt(s.cmd));
      suggWrap.appendChild(chip);
    });
    panel.appendChild(suggWrap);

    // Input composer
    const composer = el("form", "gkx-ai-composer");
    const input = el("input", "gkx-ai-input");
    input.id = "gkxCustAiInput";
    input.type = "text";
    input.maxLength = 1500;
    input.placeholder = c.placeholder;
    input.setAttribute("aria-label", c.placeholder);

    const micBtn = el("button", `gkx-ai-mic-btn${state.listening ? " listening" : ""}`, state.listening ? "●" : "🎤");
    micBtn.type = "button";
    micBtn.title = state.listening ? c.voiceStop : c.voiceSpeak;
    micBtn.setAttribute("aria-label", state.listening ? c.voiceStop : c.voiceSpeak);
    micBtn.addEventListener("click", toggleVoiceInput);

    const sendBtn = el("button", "gkx-ai-send-btn", c.send);
    sendBtn.type = "submit";
    sendBtn.disabled = state.loading;

    composer.append(input, micBtn, sendBtn);
    composer.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = "";
      sendPrompt(val);
    });
    panel.appendChild(composer);

    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        state.open = false;
        render();
        document.getElementById("gkxCustAiLauncher")?.focus();
      }
    });

    root.appendChild(panel);
    stream.scrollTop = stream.scrollHeight;
  }

  document.addEventListener("gkx-language-changed", (e) => {
    const nextLang = e?.detail?.language;
    if (nextLang === "en" || nextLang === "mr" || nextLang === "hi") {
      state.language = nextLang;
      if (state.messages.length === 1 && state.messages[0].isGreeting) {
        state.messages[0].content = (COPY[nextLang] || COPY.en).welcome;
      }
      render();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
