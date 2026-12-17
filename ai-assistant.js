/* Gurukrupa AI 4.0 — Owner Business Manager, Voice Interface (EN/MR/HI), Automation Centre & AI Activity History */
(() => {
  const safe = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const GREETINGS = {
    en: "Namaskar! Welcome to Gurukrupa AI. What would you like me to do for your business today?",
    mr: "नमस्कार! गुरुकृपा AI मध्ये आपले स्वागत आहे. आज तुमच्या व्यवसायासाठी मी काय मदत करू?",
    hi: "नमस्कार! गुरुकृपा AI में आपका स्वागत है। आज आपके व्यवसाय के लिए मैं क्या मदद करूँ?",
  };

  const VOICE_LOCALES = { en: "en-IN", mr: "mr-IN", hi: "hi-IN" };

  const SUGGESTIONS = [
    { label: "Show today's orders", cmd: "Show today's orders" },
    { label: "मला आजचे ऑर्डर दाखवा", cmd: "मला आजचे ऑर्डर दाखवा" },
    { label: "Pending payment requests", cmd: "Show pending payment requests" },
    { label: "आज की बिक्री रिपोर्ट बनाओ", cmd: "आज की बिक्री रिपोर्ट बनाओ" },
    { label: "Unanswered enquiries", cmd: "Show unanswered enquiries" },
    { label: "Open sales report", cmd: "Open my sales report" },
    { label: "Show website CMS status", cmd: "Show website CMS status" },
  ];

  const state = {
    client: null,
    session: null,
    profile: null,
    onNavigateTab: null,
    onDataChanged: null,
    subTab: "chat",
    language: "en",
    voiceReadout: false,
    listening: false,
    recognition: null,
    conversationId: null,
    conversations: [],
    messages: [],
    pendingConfirmations: [],
    automations: [],
    automationRuns: [],
    actionLogs: [],
    modeBanner: null,
    toolErrorBanner: null,
    liveStatusPill: "Checking AI…",
    liveAiActive: false,
    taskStatus: "Ready",
    lastCsv: null,
  };

  function getAuthToken() {
    return state.session?.access_token || "";
  }

  async function callFn(slug, payload) {
    const { data: sData } = await state.client.auth.getSession();
    const token = sData?.session?.access_token || getAuthToken();
    const cfg = window.GURUKRUPA_CONFIG || {};
    const url = `${cfg.supabaseUrl || "https://fnsueklwnlndbismlwda.supabase.co"}/functions/v1/${slug}`;
    const key = cfg.supabasePublishableKey || "sb_publishable_YeQac-5UJ8yjNb1xzyU7BA_luVBWfZ7";
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload || {}),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || !out.success) {
      throw new Error(out.error || "Could not complete request right now.");
    }
    return out;
  }

  function speakText(text, lang) {
    if (!("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/\[.*?\]/g, "").slice(0, 600);
      const utt = new SpeechSynthesisUtterance(cleaned);
      utt.lang = VOICE_LOCALES[lang] || "en-IN";
      window.speechSynthesis.speak(utt);
    } catch (_) {}
  }

  function downloadCsv(filename, csvText) {
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename || "gurukrupa-report.csv";
    a.click();
  }

  async function loadHistoryAndBrief() {
    const [convRes, confRes, logsRes, autoOut] = await Promise.all([
      state.client.from("ai_conversations").select("*").is("archived_at", null).order("last_message_at", { ascending: false }).limit(12),
      state.client.from("ai_pending_confirmations").select("*").eq("status", "PENDING").order("created_at", { ascending: false }).limit(10),
      state.client.from("ai_action_logs").select("*").order("created_at", { ascending: false }).limit(40),
      callFn("ai-automation-runner", { action: "list" }).catch(() => ({ rules: [], runs: [] })),
    ]);
    state.conversations = convRes.data || [];
    state.pendingConfirmations = confRes.data || [];
    state.actionLogs = logsRes.data || [];
    state.automations = autoOut.rules || [];
    state.automationRuns = autoOut.runs || [];

    if (state.conversationId) {
      const { data: msgs } = await state.client
        .from("ai_messages")
        .select("*")
        .eq("conversation_id", state.conversationId)
        .order("created_at", { ascending: true })
        .limit(40);
      state.messages = msgs || [];
    }
    if (!state.messages.length) {
      state.messages = [{ role: "assistant", content: GREETINGS[state.language], language: state.language, is_greeting: true }];
    }
    if (state.liveAiActive) state.modeBanner = null;
  }

  function render() {
    const root = document.getElementById("aiAssistantRoot");
    if (!root) return;

    const speechSupported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    const ttsSupported = Boolean("speechSynthesis" in window);

    root.innerHTML = `
      <div class="ai-header-bar">
        <div>
          <span class="eyebrow">GURUKRUPA AI 4.0 · BUSINESS MANAGER</span>
          <h3 style="margin:0;font-size:21px">Your Intelligent Shop Assistant</h3>
        </div>
        <div class="ai-subnav">
          <button type="button" class="cms-subbtn ${state.subTab === "chat" ? "active" : ""}" data-ai-sub="chat">AI Chat &amp; Voice</button>
          <button type="button" class="cms-subbtn ${state.subTab === "automations" ? "active" : ""}" data-ai-sub="automations">Smart Automations (${state.automations.length})</button>
          <button type="button" class="cms-subbtn ${state.subTab === "history" ? "active" : ""}" data-ai-sub="history">AI Activity History (${state.actionLogs.length})</button>
          <span class="pill ${state.liveAiActive ? "live" : ""}" id="aiLiveProviderPill">${safe(state.liveStatusPill)}</span>
          <span class="pill" id="aiTaskStatusPill">${safe(state.taskStatus)}</span>
        </div>
      </div>

      ${state.modeBanner ? `<div class="ai-mode-banner">${safe(state.modeBanner)}</div>` : ""}
      ${state.toolErrorBanner ? `<div class="error" style="margin-bottom:10px;padding:10px 14px;border-radius:10px;background:#7f303833;border:1px solid #f18484">${safe(state.toolErrorBanner)}</div>` : ""}

      <div id="aiSubContent"></div>
    `;

    root.querySelectorAll("[data-ai-sub]").forEach((b) => {
      b.addEventListener("click", () => {
        state.subTab = b.dataset.aiSub;
        render();
      });
    });

    const container = document.getElementById("aiSubContent");
    if (state.subTab === "automations") return renderAutomations(container);
    if (state.subTab === "history") return renderHistory(container);
    return renderChat(container, speechSupported, ttsSupported);
  }

  function renderChat(el, speechSupported, ttsSupported) {
    el.innerHTML = `
      <div class="ai-layout">
        <aside class="panel ai-sidebar">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">
            <strong>Past Chats</strong>
            <button type="button" class="btn small" id="aiNewChatBtn">+ New Chat</button>
          </div>
          <label for="aiLangSelect" style="margin-top:0">Assistant Language</label>
          <select id="aiLangSelect">
            <option value="en" ${state.language === "en" ? "selected" : ""}>English</option>
            <option value="mr" ${state.language === "mr" ? "selected" : ""}>मराठी (Marathi)</option>
            <option value="hi" ${state.language === "hi" ? "selected" : ""}>हिन्दी (Hindi)</option>
          </select>
          <div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:8px">
            <span class="muted">${ttsSupported ? "Voice Replies" : "Voice audio unavailable"}</span>
            <button type="button" class="btn secondary small" id="aiToggleVoiceOut" ${ttsSupported ? "" : "disabled"}>
              ${state.voiceReadout ? "🔊 Voice On" : "🔇 Voice Off"}
            </button>
          </div>
          <div class="ai-conv-list">
            ${state.conversations.map((c) => `
              <button type="button" class="ai-conv-item ${c.id === state.conversationId ? "active" : ""}" data-conv-id="${safe(c.id)}">
                <strong>${safe(c.title)}</strong>
                <small>${new Date(c.last_message_at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</small>
              </button>
            `).join("") || '<p class="muted" style="margin-top:14px">Previous chats will appear here.</p>'}
          </div>
        </aside>

        <section class="panel ai-main-chat">
          <div class="ai-suggestions">
            ${SUGGESTIONS.map((s) => `<button type="button" class="ai-chip" data-suggest="${safe(s.cmd)}">${safe(s.label)}</button>`).join("")}
          </div>

          <div class="ai-messages" id="aiMessagesBox" aria-live="polite">
            ${state.messages.map((m, idx) => `
              <div class="ai-msg ${m.role === "user" ? "user" : "bot"}">
                <div class="ai-msg-meta">
                  <strong>${m.role === "user" ? safe(state.profile?.display_name || "You") : "Gurukrupa AI"}</strong>
                  ${m.mode === "mock_fallback" ? '<span class="tag">Guided Test Mode</span>' : ""}
                  ${m.role === "assistant" && ttsSupported ? `<button type="button" class="ai-listen-btn" data-speak-idx="${idx}" title="Listen">🔊 Listen</button>` : ""}
                </div>
                <div class="ai-msg-text">${safe(m.content).replace(/\n/g, "<br>")}</div>
              </div>
            `).join("")}
          </div>

          ${state.pendingConfirmations.length ? `
            <div class="ai-confirm-stack">
              ${state.pendingConfirmations.map((c) => `
                <div class="ai-confirm-card" role="alert">
                  <div>
                    <span class="eyebrow">WAITING FOR YOUR CONFIRMATION</span>
                    <strong>${safe(c.action_summary)}</strong>
                    <div class="muted" style="margin-top:4px">Tool: ${safe(c.tool_name)} · Expires ${new Date(c.expires_at).toLocaleTimeString("en-IN", { timeStyle: "short" })}</div>
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
                    <button type="button" class="btn small" data-conf-yes="${safe(c.id)}">Confirm &amp; Execute ✓</button>
                    <button type="button" class="btn danger small" data-conf-no="${safe(c.id)}">Cancel ✕</button>
                  </div>
                </div>
              `).join("")}
            </div>
          ` : ""}

          ${state.lastCsv ? `
            <div style="margin:10px 0">
              <button type="button" class="btn secondary small" id="aiDownloadCsvBtn">Download Report CSV (${safe(state.lastCsv.filename)}) ↓</button>
            </div>
          ` : ""}

          <form id="aiPromptForm" class="ai-composer">
            <button type="button" class="ai-mic-btn ${state.listening ? "listening" : ""}" id="aiMicBtn" title="${speechSupported ? "Speak in Marathi, Hindi or English" : "Voice input unavailable in this browser"}">
              ${state.listening ? "⏹ Listening…" : "🎤 Speak"}
            </button>
            <textarea id="aiPromptInput" rows="2" placeholder="Ask Gurukrupa AI in Marathi, Hindi or English… (e.g. 'मला आजचे ऑर्डर दाखवा' or 'Show pending payments')"></textarea>
            <button type="submit" class="btn ai-send-btn" id="aiSendBtn">Send ↗</button>
          </form>
          <div id="aiVoiceStatus" class="muted" style="margin-top:6px">${speechSupported ? "Tip: Press 🎤 Speak to dictate and review words before sending." : "Voice dictation is not supported in this browser — type or tap any suggested command above."}</div>
        </section>
      </div>
    `;

    const msgBox = document.getElementById("aiMessagesBox");
    if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;

    document.getElementById("aiLangSelect")?.addEventListener("change", (e) => {
      state.language = e.target.value;
      if (state.messages.length === 1 && state.messages[0].is_greeting) {
        state.messages[0].content = GREETINGS[state.language];
      }
      render();
    });

    document.getElementById("aiToggleVoiceOut")?.addEventListener("click", () => {
      state.voiceReadout = !state.voiceReadout;
      if (!state.voiceReadout && "speechSynthesis" in window) window.speechSynthesis.cancel();
      render();
    });

    document.getElementById("aiNewChatBtn")?.addEventListener("click", () => {
      state.conversationId = null;
      state.lastCsv = null;
      state.messages = [{ role: "assistant", content: GREETINGS[state.language], language: state.language, is_greeting: true }];
      render();
    });

    el.querySelectorAll("[data-conv-id]").forEach((b) => {
      b.addEventListener("click", async () => {
        state.conversationId = b.dataset.convId;
        await loadHistoryAndBrief();
        render();
      });
    });

    el.querySelectorAll("[data-suggest]").forEach((b) => {
      b.addEventListener("click", () => sendPrompt(b.dataset.suggest));
    });

    el.querySelectorAll("[data-speak-idx]").forEach((b) => {
      b.addEventListener("click", () => {
        const m = state.messages[Number(b.dataset.speakIdx)];
        if (m) speakText(m.content, m.language || state.language);
      });
    });

    el.querySelectorAll("[data-conf-yes]").forEach((b) => {
      b.addEventListener("click", () => handleConfirmation(b.dataset.confYes, "confirm"));
    });
    el.querySelectorAll("[data-conf-no]").forEach((b) => {
      b.addEventListener("click", () => handleConfirmation(b.dataset.confNo, "cancel"));
    });

    document.getElementById("aiDownloadCsvBtn")?.addEventListener("click", () => {
      if (state.lastCsv) downloadCsv(state.lastCsv.filename, state.lastCsv.content);
    });

    document.getElementById("aiMicBtn")?.addEventListener("click", () => toggleVoiceInput());

    const inputEl = document.getElementById("aiPromptInput");
    inputEl?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        document.getElementById("aiPromptForm")?.requestSubmit();
      }
    });

    document.getElementById("aiPromptForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("aiPromptInput")?.value.trim();
      if (val) sendPrompt(val);
    });
  }

  function renderAutomations(el) {
    el.innerHTML = `
      <div class="panel" style="margin-bottom:16px">
        <div class="orders-heading">
          <div><h3>Smart Business Automations</h3><p>Check pending orders, delayed jobs, unanswered enquiries, and payment reviews in one click.</p></div>
        </div>
        <div class="orders">
          ${state.automations.map((r) => `
            <div class="order">
              <div class="order-top">
                <div>
                  <strong>${safe(r.name?.[state.language] || r.name?.en || r.rule_key)}</strong>
                  <div class="muted">${safe(r.description?.[state.language] || r.description?.en || "")}</div>
                  <div class="muted" style="margin-top:4px">
                    Trigger: ${safe(r.trigger_type)} · Status: <strong>${r.is_enabled ? "Enabled" : "Paused"}</strong>
                    ${r.last_run_at ? ` · Last run: ${new Date(r.last_run_at).toLocaleString("en-IN")} (${safe(r.last_status || "")})` : ""}
                  </div>
                  ${r.last_summary ? `<div style="margin-top:6px;color:var(--gold2)">${safe(r.last_summary)}</div>` : ""}
                </div>
                <div class="status-actions">
                  <button type="button" class="btn secondary small" data-dry-auto="${safe(r.rule_key)}" ${r.is_enabled ? "" : "disabled"}>Dry-Run Preview</button>
                  <button type="button" class="btn small" data-run-auto="${safe(r.rule_key)}" ${r.is_enabled ? "" : "disabled"}>Run Check Now</button>
                  <button type="button" class="btn secondary small" data-tog-auto="${safe(r.rule_key)}" data-en="${r.is_enabled}">${r.is_enabled ? "Pause" : "Enable"}</button>
                </div>
              </div>
            </div>
          `).join("") || '<p class="empty">No automation rules found.</p>'}
        </div>
      </div>

      <div class="panel">
        <h3>Automation Execution History</h3>
        <div class="table-wrap" style="margin-top:10px">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Automation</th><th>Status</th><th>Result Summary</th></tr></thead>
            <tbody>
              ${state.automationRuns.map((run) => `
                <tr>
                  <td>${new Date(run.created_at).toLocaleString("en-IN")}</td>
                  <td><strong>${safe(run.rule_key)}</strong></td>
                  <td>${safe(run.status)}</td>
                  <td>${safe(run.summary)}</td>
                </tr>
              `).join("") || '<tr><td colspan="4" class="empty">No automation checks run yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-dry-auto]").forEach((b) => {
      b.addEventListener("click", async () => {
        b.disabled = true;
        state.taskStatus = "Dry run…";
        try {
          const out = await callFn("ai-automation-runner", { action: "run", rule_key: b.dataset.dryAuto, dry_run: true });
          state.taskStatus = "Dry run ready";
          await loadHistoryAndBrief();
          render();
          if (out.summary) alert(out.summary);
        } catch (err) {
          state.taskStatus = "Failed";
          alert(err.message);
          b.disabled = false;
        }
      });
    });

    el.querySelectorAll("[data-run-auto]").forEach((b) => {
      b.addEventListener("click", async () => {
        b.disabled = true;
        state.taskStatus = "Working…";
        try {
          const out = await callFn("ai-automation-runner", { action: "run", rule_key: b.dataset.runAuto });
          state.taskStatus = out.status === "NEEDS_ATTENTION" ? "Needs attention" : (out.deduplicated ? "Cooldown skipped" : "Completed");
          await loadHistoryAndBrief();
          render();
        } catch (err) {
          state.taskStatus = "Failed";
          alert(err.message);
          b.disabled = false;
        }
      });
    });

    el.querySelectorAll("[data-tog-auto]").forEach((b) => {
      b.addEventListener("click", async () => {
        try {
          await callFn("ai-automation-runner", {
            action: "toggle",
            rule_key: b.dataset.togAuto,
            is_enabled: b.dataset.en !== "true",
          });
          await loadHistoryAndBrief();
          render();
        } catch (err) { alert(err.message); }
      });
    });
  }

  function renderHistory(el) {
    el.innerHTML = `
      <div class="panel">
        <div class="orders-heading">
          <div><h3>AI Activity &amp; Security Log</h3><p>Complete history of tasks requested, tools used, confirmation state, and outcomes.</p></div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Owner Request</th><th>Action Taken</th><th>Status</th><th>Confirmation</th></tr></thead>
            <tbody>
              ${state.actionLogs.map((l) => `
                <tr>
                  <td>${new Date(l.created_at).toLocaleString("en-IN")}</td>
                  <td>${safe(l.requested_task)}</td>
                  <td><strong>${safe(l.action_description)}</strong><div class="muted">${safe(l.tool_name)}</div></td>
                  <td>${safe(l.execution_status)}${l.error_message ? `<div class="error" style="margin-top:2px">${safe(l.error_message)}</div>` : ""}</td>
                  <td>${safe(l.confirmation_status)}</td>
                </tr>
              `).join("") || '<tr><td colspan="5" class="empty">No AI activity recorded yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function toggleVoiceInput() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const statusEl = document.getElementById("aiVoiceStatus");
    if (!SR) {
      if (statusEl) statusEl.textContent = "Speech recognition is unavailable in this browser. Please type your command instead.";
      return;
    }
    if (state.listening && state.recognition) {
      state.recognition.stop();
      state.listening = false;
      render();
      return;
    }
    try {
      const rec = new SR();
      rec.lang = VOICE_LOCALES[state.language] || "mr-IN";
      rec.interimResults = true;
      rec.continuous = false;
      state.recognition = rec;
      state.listening = true;
      render();
      if (document.getElementById("aiVoiceStatus")) {
        document.getElementById("aiVoiceStatus").textContent = "Listening… Speak clearly in Marathi, Hindi, or English.";
      }
      rec.onresult = (event) => {
        const transcript = [...event.results].map((r) => r[0].transcript).join(" ").trim();
        const inp = document.getElementById("aiPromptInput");
        if (inp) inp.value = transcript;
      };
      rec.onerror = (event) => {
        state.listening = false;
        render();
        const msg = event.error === "not-allowed"
          ? "Microphone permission was blocked. Please allow mic access or type your message."
          : `Voice input issue (${event.error}). You can type your message directly.`;
        const st = document.getElementById("aiVoiceStatus");
        if (st) st.textContent = msg;
      };
      rec.onend = () => {
        const draft = document.getElementById("aiPromptInput")?.value || "";
        state.listening = false;
        render();
        const inp = document.getElementById("aiPromptInput");
        if (inp && draft) {
          inp.value = draft;
          inp.focus();
        }
      };
      rec.start();
    } catch (_) {
      state.listening = false;
      if (statusEl) statusEl.textContent = "Could not start microphone. Please type your command instead.";
    }
  }

  async function sendPrompt(text) {
    state.subTab = "chat";
    state.taskStatus = "Working…";
    state.messages.push({ role: "user", content: text, language: state.language });
    render();
    const inp = document.getElementById("aiPromptInput");
    if (inp) inp.value = "";

    try {
      const out = await callFn("ai-assistant", {
        message: text,
        conversation_id: state.conversationId,
        language: state.language,
      });
      state.conversationId = out.conversation_id;
      state.lastCsv = out.csv_report || null;
      state.toolErrorBanner = Array.isArray(out.tool_errors) && out.tool_errors.length
        ? `Tool check note: ${out.tool_errors.map((e) => `${e.tool}: ${e.error}`).join(" | ")}`
        : null;
      if (out.mode === "live") {
        state.liveAiActive = true;
        const usedTools = Array.isArray(out.tool_calls) && out.tool_calls.length > 0;
        state.liveStatusPill = usedTools ? `✦ Live AI + Tools (${out.model || "Gemini"})` : `✦ Live AI (${out.model || "Gemini"})`;
        state.modeBanner = null;
      } else {
        state.liveAiActive = false;
        state.liveStatusPill = "Guided Mode";
        state.modeBanner = out.provider_error || (out.provider_configured
          ? "AI provider temporarily unavailable. Switched to Safe Guided Mode for this turn."
          : "Safe Test / Guided Mode Active — Add GEMINI_API_KEY or OPENAI_API_KEY in Supabase Edge Function Secrets to enable full LLM reasoning.");
      }
      state.taskStatus = (out.pending_confirmations && out.pending_confirmations.length) ? "Waiting for confirmation" : "Completed";

      await loadHistoryAndBrief();
      if (state.voiceReadout) speakText(out.reply, out.language || state.language);
      render();

      if (out.navigation?.tab && typeof state.onNavigateTab === "function") {
        setTimeout(() => state.onNavigateTab(out.navigation.tab, out.navigation.search_query || ""), 600);
      }
      if (typeof state.onDataChanged === "function" && Array.isArray(out.tool_calls) && out.tool_calls.some((t) => t.ok)) {
        state.onDataChanged();
      }
    } catch (err) {
      state.taskStatus = "Failed";
      state.messages.push({ role: "assistant", content: err.message || "Could not complete request.", language: state.language });
      render();
    }
  }

  async function handleConfirmation(confirmationId, decision) {
    state.taskStatus = "Working…";
    render();
    try {
      const out = await callFn("ai-confirm-action", { confirmation_id: confirmationId, decision });
      state.taskStatus = decision === "cancel" ? "Cancelled" : "Completed";
      state.messages.push({ role: "assistant", content: out.message || "Done.", language: state.language });
      await loadHistoryAndBrief();
      if (typeof state.onDataChanged === "function") state.onDataChanged();
      render();
    } catch (err) {
      state.taskStatus = "Failed";
      state.messages.push({ role: "assistant", content: err.message || "Action failed.", language: state.language });
      await loadHistoryAndBrief();
      if (["OWNER", "SUPER_ADMIN", "ADMINISTRATOR"].includes(String(profile?.role || "").toUpperCase())) {
        try {
          const health = await callFn("ai-assistant", { health_check: true });
          if (health.live_ok && health.tools_ok) {
            state.liveAiActive = true;
            state.liveStatusPill = `✦ Live AI + Tools (${health.resolved_model})`;
            state.modeBanner = null;
          } else if (health.live_ok) {
            state.liveAiActive = true;
            state.liveStatusPill = `✦ Live AI (${health.resolved_model})`;
            state.modeBanner = health.diagnostic_message || null;
          } else {
            state.liveAiActive = false;
            state.liveStatusPill = "Guided Mode";
            state.modeBanner = health.diagnostic_message || null;
          }
        } catch (_) {}
      }
      render();
    }
  }

  window.GKXAiAssistant = {
    async init({ client, session, profile, onNavigateTab, onDataChanged }) {
      state.client = client;
      state.session = session;
      state.profile = profile;
      state.onNavigateTab = onNavigateTab;
      state.onDataChanged = onDataChanged;
      await loadHistoryAndBrief();
      if (["OWNER", "SUPER_ADMIN", "ADMINISTRATOR"].includes(String(profile?.role || "").toUpperCase())) {
        try {
          const health = await callFn("ai-assistant", { health_check: true });
          if (health.live_ok && health.tools_ok) {
            state.liveAiActive = true;
            state.liveStatusPill = `✦ Live AI + Tools (${health.resolved_model})`;
            state.modeBanner = null;
          } else if (health.live_ok) {
            state.liveAiActive = true;
            state.liveStatusPill = `✦ Live AI (${health.resolved_model})`;
            state.modeBanner = health.diagnostic_message || null;
          } else {
            state.liveAiActive = false;
            state.liveStatusPill = "Guided Mode";
            state.modeBanner = health.diagnostic_message || null;
          }
        } catch (_) {}
      }
      render();
    },
    async refresh() {
      if (!state.client) return;
      await loadHistoryAndBrief();
      if (["OWNER", "SUPER_ADMIN", "ADMINISTRATOR"].includes(String(profile?.role || "").toUpperCase())) {
        try {
          const health = await callFn("ai-assistant", { health_check: true });
          if (health.live_ok && health.tools_ok) {
            state.liveAiActive = true;
            state.liveStatusPill = `✦ Live AI + Tools (${health.resolved_model})`;
            state.modeBanner = null;
          } else if (health.live_ok) {
            state.liveAiActive = true;
            state.liveStatusPill = `✦ Live AI (${health.resolved_model})`;
            state.modeBanner = health.diagnostic_message || null;
          } else {
            state.liveAiActive = false;
            state.liveStatusPill = "Guided Mode";
            state.modeBanner = health.diagnostic_message || null;
          }
        } catch (_) {}
      }
      render();
    },
    async askQuick(text) {
      if (!text) return;
      if (typeof state.onNavigateTab === "function") state.onNavigateTab("ai", "");
      await sendPrompt(text);
    },
  };
})();
