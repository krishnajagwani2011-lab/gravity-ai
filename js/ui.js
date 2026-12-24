(function () {
  window.Gravity = window.Gravity || {};

  let activeAbort = null;
  let attachments = [];
  let deferredInstallPrompt = null;
  let recognition = null;
  let isRecording = false;

  const SLASH_COMMANDS = [
    { cmd: "/plan ", desc: "Create step-by-step plan artifact" },
    { cmd: "/new", desc: "Start a fresh conversation" },
    { cmd: "/preview", desc: "Open and reload live preview" },
    { cmd: "/export", desc: "Download workspace as .zip" },
    { cmd: "/clear", desc: "Clear current chat messages" }
  ];

  function toast(msg) {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function updateModeBadge() {
    const s = window.Gravity.state.get().settings;
    const label = document.getElementById("modeLabel");
    const dot = document.getElementById("modeDot");
    const sel = document.getElementById("quickModelSelect");
    if (!label || !dot) return;

    if (s.provider === "gemini" && s.geminiKey) {
      label.textContent = s.geminiModel || "Gemini Live";
      dot.classList.add("live");
      if (sel) sel.value = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-pro-preview"].includes(s.geminiModel) ? s.geminiModel : "gemini-3.6-flash";
    } else if (s.provider === "openai" && s.openaiKey) {
      label.textContent = (s.openaiModel || "Custom API").split("/").pop();
      dot.classList.add("live");
      if (sel) sel.value = "openai-compatible";
    } else {
      label.textContent = "Agent Demo";
      dot.classList.remove("live");
      if (sel) sel.value = "demo";
    }
    const pill = document.getElementById("workspacePill");
    if (pill) pill.textContent = window.Gravity.state.get().workspaceName;
  }

  function fileExtClass(name) {
    if (name.endsWith(".html")) return "ext-html";
    if (name.endsWith(".css")) return "ext-css";
    if (name.endsWith(".js") || name.endsWith(".ts")) return "ext-js";
    if (name.endsWith(".json")) return "ext-json";
    if (name.endsWith(".md")) return "ext-md";
    return "";
  }

  function renderChats() {
    const state = window.Gravity.state.get();
    const list = document.getElementById("chatList");
    if (!list) return;
    list.replaceChildren();

    state.chats.forEach((chat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "side-item" + (chat.id === state.activeChatId ? " active" : "");

      const main = document.createElement("span");
      main.className = "side-item-main";
      main.textContent = chat.title || "Untitled chat";

      const sub = document.createElement("span");
      sub.className = "side-item-sub";
      sub.textContent = `${chat.messages.length} messages`;
      main.appendChild(sub);

      const del = document.createElement("span");
      del.className = "side-item-del";
      del.textContent = "×";
      del.title = "Delete chat";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.chats.length === 1) {
          chat.messages = [];
          chat.title = "New Conversation";
        } else {
          state.chats = state.chats.filter((c) => c.id !== chat.id);
          if (state.activeChatId === chat.id) state.activeChatId = state.chats[0].id;
        }
        window.Gravity.state.save();
        renderChats();
        renderMessages();
      });

      btn.append(main, del);
      btn.addEventListener("click", () => {
        state.activeChatId = chat.id;
        window.Gravity.state.save();
        renderChats();
        renderMessages();
        closeMobileDrawer();
      });
      list.appendChild(btn);
    });
  }

  function renderFiles() {
    const state = window.Gravity.state.get();
    const tree = document.getElementById("fileTree");
    if (!tree) return;
    tree.replaceChildren();

    Object.keys(state.files).sort().forEach((name) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "side-item" + (state.activeFile === name ? " active" : "");

      const dot = document.createElement("span");
      dot.className = `file-ext-dot ${fileExtClass(name)}`;

      const label = document.createElement("span");
      label.className = "side-item-main";
      label.textContent = name;

      const del = document.createElement("span");
      del.className = "side-item-del";
      del.textContent = "×";
      del.title = `Delete ${name}`;
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!confirm(`Delete ${name}?`)) return;
        delete state.files[name];
        window.Gravity.state.save();
        renderFiles();
        renderChanges();
        window.Gravity.editor.renderTabs();
        window.Gravity.preview.refresh();
      });

      row.append(dot, label, del);
      row.addEventListener("click", () => {
        window.Gravity.editor.openFile(name);
        switchWorkbench("editor");
        setMobileView("editor");
      });
      tree.appendChild(row);
    });
  }

  function renderChanges() {
    const state = window.Gravity.state.get();
    const changes = window.Gravity.diff.getChangedFiles(state.baseFiles, state.files);
    const badge = document.getElementById("changesBadge");
    if (badge) {
      badge.hidden = changes.length === 0;
      badge.textContent = String(changes.length);
    }

    const sideList = document.getElementById("changesList");
    if (sideList) {
      sideList.replaceChildren();
      if (!changes.length) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "Working tree clean.";
        sideList.appendChild(empty);
      } else {
        changes.forEach((c) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "side-item";
          const main = document.createElement("span");
          main.className = "side-item-main";
          main.textContent = c.name;
          const pill = document.createElement("span");
          pill.className = "diff-pill";
          const a = document.createElement("span");
          a.className = "diff-add";
          a.textContent = `+${c.added}`;
          const d = document.createElement("span");
          d.className = "diff-del";
          d.textContent = `-${c.removed}`;
          pill.append(a, d);
          btn.append(main, pill);
          btn.addEventListener("click", () => {
            switchWorkbench("diffs");
            closeMobileDrawer();
          });
          sideList.appendChild(btn);
        });
      }
    }

    const diffsBox = document.getElementById("diffsContainer");
    if (diffsBox) {
      diffsBox.replaceChildren();
      if (!changes.length) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No modified files since the last commit snapshot.";
        diffsBox.appendChild(empty);
      } else {
        changes.forEach((c) => {
          const card = document.createElement("div");
          card.className = "diff-card";
          const head = document.createElement("div");
          head.className = "diff-card-head";
          const title = document.createElement("span");
          title.textContent = `${c.name} (${c.status})`;
          const pill = document.createElement("span");
          pill.className = "diff-pill";
          const pa = document.createElement("span");
          pa.className = "diff-add";
          pa.textContent = `+${c.added}`;
          const pd = document.createElement("span");
          pd.className = "diff-del";
          pd.textContent = `-${c.removed}`;
          pill.append(pa, pd);
          head.append(title, pill);

          const body = document.createElement("div");
          body.className = "diff-body";
          c.lines.slice(0, 120).forEach((ln) => {
            const div = document.createElement("div");
            div.className = `diff-line ${ln.type}`;
            div.textContent = `${ln.type === "add" ? "+" : ln.type === "del" ? "-" : " "} ${ln.text}`;
            body.appendChild(div);
          });
          card.append(head, body);
          diffsBox.appendChild(card);
        });
      }
    }
  }

  function renderArtifacts() {
    const state = window.Gravity.state.get();
    const box = document.getElementById("artifactsContainer");
    if (!box) return;
    box.replaceChildren();
    if (!state.artifacts.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "Plans and build summaries generated by the agent appear here.";
      box.appendChild(empty);
      return;
    }
    state.artifacts.forEach((art) => {
      const card = document.createElement("article");
      card.className = "artifact-card";
      const head = document.createElement("div");
      head.className = "artifact-card-head";
      const t = document.createElement("strong");
      t.textContent = art.title;
      const dt = document.createElement("span");
      dt.className = "msg-time";
      dt.textContent = new Date(art.createdAt).toLocaleTimeString();
      head.append(t, dt);
      const body = document.createElement("div");
      body.className = "artifact-card-body msg-body";
      window.Gravity.md.render(body, art.content);
      card.append(head, body);
      box.appendChild(card);
    });
  }

  function createToolCardEl(tool) {
    const det = document.createElement("details");
    det.className = "tool-card";
    const sum = document.createElement("summary");
    const name = document.createElement("span");
    name.className = "tool-name";
    name.textContent = tool.name;
    const tgt = document.createElement("span");
    tgt.className = "tool-target";
    tgt.textContent = tool.target || "";
    sum.append(name, tgt);

    if (tool.added !== undefined || tool.removed !== undefined) {
      const pill = document.createElement("span");
      pill.className = "diff-pill";
      const a = document.createElement("span");
      a.className = "diff-add";
      a.textContent = `+${tool.added || 0}`;
      const d = document.createElement("span");
      d.className = "diff-del";
      d.textContent = `-${tool.removed || 0}`;
      pill.append(a, d);
      sum.appendChild(pill);
    }

    const status = document.createElement("span");
    status.className = "tool-status";
    status.textContent = tool.status === "error" ? "error" : "done";
    sum.appendChild(status);

    const detail = document.createElement("div");
    detail.className = "tool-detail";
    detail.textContent = tool.detail || "";
    det.append(sum, detail);
    return det;
  }

  function renderWelcome(container) {
    const hero = document.createElement("div");
    hero.className = "welcome-hero";
    const img = document.createElement("img");
    img.src = "./icons/icon-192.png";
    img.alt = "Gravity AI logo";
    img.className = "welcome-logo";
    const h1 = document.createElement("h1");
    h1.textContent = "Gravity AI Workspace";
    const p = document.createElement("p");
    p.textContent = "Agentic coding assistant, live code editor, preview sandbox, and shell — available as Website, PWA, and Android App.";

    const grid = document.createElement("div");
    grid.className = "welcome-grid";
    const cards = [
      { title: "Portfolio Website", sub: "Ek modern dark portfolio site bano", prompt: "Ek modern Portfolio website bano dark theme me" },
      { title: "Calculator App", sub: "Glassmorphism UI with history", prompt: "Build a sleek glassmorphism calculator app" },
      { title: "Todo Task Manager", sub: "Filters, priorities & localStorage", prompt: "Ek task manager todo app bano filters ke saath" },
      { title: "Neon Snake Game", sub: "Playable Canvas arcade + D-pad", prompt: "Create a neon Snake arcade game with score" }
    ];
    cards.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "welcome-card";
      const s = document.createElement("strong");
      s.textContent = c.title;
      const d = document.createElement("span");
      d.textContent = c.sub;
      btn.append(s, d);
      btn.addEventListener("click", () => sendPrompt(c.prompt));
      grid.appendChild(btn);
    });
    hero.append(img, h1, p, grid);
    container.appendChild(hero);
  }

  function renderMessageEl(msg) {
    const wrap = document.createElement("div");
    wrap.className = `msg msg-${msg.role}`;

    if (msg.role === "user") {
      const bubble = document.createElement("div");
      bubble.className = "msg-bubble";
      bubble.textContent = msg.text;
      wrap.appendChild(bubble);
      return wrap;
    }

    const head = document.createElement("div");
    head.className = "msg-assistant-head";
    const icon = document.createElement("img");
    icon.src = "./icons/favicon.svg";
    icon.alt = "";
    const name = document.createElement("span");
    name.textContent = "Gravity AI";
    const time = document.createElement("span");
    time.className = "msg-time";
    time.textContent = new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    head.append(icon, name, time);
    wrap.appendChild(head);

    if (msg.thinking) {
      const det = document.createElement("details");
      det.className = "thinking-box";
      const sum = document.createElement("summary");
      sum.textContent = "Reasoning trace";
      const tc = document.createElement("div");
      tc.className = "thinking-content";
      tc.textContent = msg.thinking;
      det.append(sum, tc);
      wrap.appendChild(det);
    }

    if (Array.isArray(msg.tools) && msg.tools.length) {
      const tc = document.createElement("div");
      tc.className = "tool-cards";
      msg.tools.forEach((t) => tc.appendChild(createToolCardEl(t)));
      wrap.appendChild(tc);
    }

    const body = document.createElement("div");
    body.className = "msg-body";
    window.Gravity.md.render(body, msg.text || "");
    wrap.appendChild(body);

    if (Array.isArray(msg.touchedFiles) && msg.touchedFiles.length) {
      const row = document.createElement("div");
      row.className = "file-chip-row";
      [...new Set(msg.touchedFiles)].forEach((f) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "file-chip";
        chip.textContent = f;
        chip.addEventListener("click", () => {
          window.Gravity.editor.openFile(f);
          switchWorkbench("editor");
          setMobileView("editor");
        });
        row.appendChild(chip);
      });
      wrap.appendChild(row);
    }

    return wrap;
  }

  function renderMessages() {
    const container = document.getElementById("chatMessages");
    if (!container) return;
    container.replaceChildren();
    const chat = window.Gravity.state.getActiveChat();
    if (!chat.messages.length) {
      renderWelcome(container);
      return;
    }
    chat.messages.forEach((m) => container.appendChild(renderMessageEl(m)));
    container.scrollTop = container.scrollHeight;
  }

  function renderSteps(steps) {
    const panel = document.getElementById("agentStepsPanel");
    if (!panel) return;
    if (!steps || !steps.length) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    panel.replaceChildren();
    const title = document.createElement("div");
    title.className = "steps-title";
    const done = steps.filter((s) => s.status === "done").length;
    const t1 = document.createElement("span");
    t1.textContent = "Agent Steps";
    const t2 = document.createElement("span");
    t2.textContent = `${done}/${steps.length}`;
    title.append(t1, t2);
    panel.appendChild(title);

    steps.forEach((s) => {
      const row = document.createElement("div");
      row.className = `step-row ${s.status}`;
      const ic = document.createElement("span");
      ic.className = "step-icon";
      ic.textContent = s.status === "done" ? "✓" : "";
      const txt = document.createElement("span");
      txt.textContent = s.title;
      row.append(ic, txt);
      panel.appendChild(row);
    });
  }

  function speakText(text) {
    const s = window.Gravity.state.get().settings;
    if (!s.speakReplies || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const clean = text.replace(/[`*_#>-]/g, "").slice(0, 260);
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = s.voiceLang || "en-IN";
      window.speechSynthesis.speak(u);
    } catch { /* ignore */ }
  }

  async function sendPrompt(rawText) {
    const input = document.getElementById("chatInput");
    let text = String(rawText ?? input?.value ?? "").trim();
    if (!text) return;

    // Built-in instant slash commands
    if (text === "/new") { createNewChat(); if (input) input.value = ""; return; }
    if (text === "/clear") {
      window.Gravity.state.getActiveChat().messages = [];
      window.Gravity.state.save();
      renderMessages();
      if (input) input.value = "";
      return;
    }
    if (text === "/preview") {
      window.Gravity.preview.refresh();
      switchWorkbench("preview");
      setMobileView("preview");
      if (input) input.value = "";
      return;
    }
    if (text === "/export") {
      exportZip();
      if (input) input.value = "";
      return;
    }

    if (attachments.length) {
      const attContext = attachments.map((a) => `\n[Attached ${a.name}]:\n${a.content.slice(0, 4000)}`).join("\n");
      text += attContext;
      attachments = [];
      renderAttachments();
    }

    if (input) {
      input.value = "";
      input.style.height = "auto";
    }
    document.getElementById("slashMenu").hidden = true;

    const state = window.Gravity.state.get();
    const chat = window.Gravity.state.getActiveChat();
    if (chat.messages.length === 0) {
      chat.title = text.replace(/\n/g, " ").slice(0, 32);
    }

    const userMsg = { role: "user", text, timestamp: Date.now() };
    chat.messages.push(userMsg);
    chat.updatedAt = Date.now();
    window.Gravity.state.save();
    renderChats();
    renderMessages();

    const focusBar = document.getElementById("agentFocusBar");
    const focusText = document.getElementById("agentFocusText");
    const sendBtn = document.getElementById("btnSend");
    focusBar.hidden = false;
    focusText.textContent = "Thinking...";
    sendBtn.disabled = true;

    if (activeAbort) activeAbort.abort();
    activeAbort = new AbortController();

    const liveTools = [];
    const touchedFiles = [];

    const container = document.getElementById("chatMessages");
    const liveCard = document.createElement("div");
    liveCard.className = "msg msg-assistant";
    const liveToolWrap = document.createElement("div");
    liveToolWrap.className = "tool-cards";
    liveCard.appendChild(liveToolWrap);
    container.appendChild(liveCard);
    container.scrollTop = container.scrollHeight;

    try {
      const res = await window.Gravity.agent.runAgentTurn(
        text,
        chat.messages.slice(0, -1),
        {
          onFocus: (t) => { focusText.textContent = t; },
          onSteps: (steps) => renderSteps(steps),
          onTool: (tool) => {
            liveTools.push(tool);
            liveToolWrap.appendChild(createToolCardEl(tool));
            container.scrollTop = container.scrollHeight;
          },
          onFileChanged: (f) => {
            if (f) touchedFiles.push(f);
            renderFiles();
            renderChanges();
            updateModeBadge();
            window.Gravity.editor.renderTabs();
            if (f && state.activeFile === f) window.Gravity.editor.openFile(f);
          },
          onArtifact: () => renderArtifacts()
        },
        activeAbort.signal
      );

      const assistantMsg = {
        role: "assistant",
        text: res.text,
        thinking: res.thinking,
        tools: liveTools,
        touchedFiles,
        timestamp: Date.now()
      };
      chat.messages.push(assistantMsg);
      window.Gravity.state.save();
      renderMessages();
      speakText(res.text);

      if (touchedFiles.length && state.settings.autoPreview) {
        window.Gravity.preview.refresh();
        switchWorkbench("preview");
        if (window.innerWidth <= 960) {
          toast("Preview ready! Tap Preview tab below.");
        }
      }
    } catch (err) {
      if (err.name === "AbortError") {
        toast("Agent stopped.");
      } else {
        chat.messages.push({
          role: "assistant",
          text: `**Error:** ${err.message}`,
          tools: liveTools,
          timestamp: Date.now()
        });
        window.Gravity.state.save();
        renderMessages();
      }
    } finally {
      focusBar.hidden = true;
      sendBtn.disabled = false;
      activeAbort = null;
      setTimeout(() => {
        const sp = document.getElementById("agentStepsPanel");
        if (sp && !activeAbort) sp.hidden = true;
      }, 4500);
    }
  }

  function createNewChat() {
    const state = window.Gravity.state.get();
    const id = window.Gravity.state.uid("chat");
    state.chats.unshift({ id, title: "New Conversation", messages: [], updatedAt: Date.now() });
    state.activeChatId = id;
    window.Gravity.state.save();
    renderChats();
    renderMessages();
    setMobileView("chat");
  }

  function switchSideTab(name) {
    document.querySelectorAll(".rail-btn[data-side-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.sideTab === name);
    });
    document.querySelectorAll(".side-view").forEach((v) => v.classList.remove("active"));
    const target = document.getElementById(`sideView${name[0].toUpperCase()}${name.slice(1)}`);
    if (target) target.classList.add("active");
  }

  function switchWorkbench(name) {
    document.querySelectorAll(".wb-tab").forEach((t) => {
      const act = t.dataset.wbTab === name;
      t.classList.toggle("active", act);
      t.setAttribute("aria-selected", act ? "true" : "false");
    });
    document.querySelectorAll(".wb-view").forEach((v) => v.classList.remove("active"));
    const target = document.getElementById(`wbView${name[0].toUpperCase()}${name.slice(1)}`);
    if (target) target.classList.add("active");
    if (name === "preview") window.Gravity.preview.refresh();
    if (name === "diffs") renderChanges();
    if (name === "artifacts") renderArtifacts();
  }

  function closeMobileDrawer() {
    document.getElementById("sidebar")?.classList.remove("open-mobile");
    const bd = document.getElementById("sidebarBackdrop");
    if (bd) bd.hidden = true;
  }

  function setMobileView(view) {
    document.querySelectorAll(".mnav-btn").forEach((b) => b.classList.toggle("active", b.dataset.mobileView === view));
    const sidebar = document.getElementById("sidebar");
    const wb = document.getElementById("workbenchPane");
    const bd = document.getElementById("sidebarBackdrop");

    if (view === "chat") {
      sidebar?.classList.remove("open-mobile");
      wb?.classList.remove("open-mobile");
      if (bd) bd.hidden = true;
    } else if (view === "files") {
      wb?.classList.remove("open-mobile");
      switchSideTab("files");
      sidebar?.classList.add("open-mobile");
      if (bd) bd.hidden = false;
    } else {
      sidebar?.classList.remove("open-mobile");
      if (bd) bd.hidden = true;
      switchWorkbench(view);
      wb?.classList.add("open-mobile");
    }
  }

  function renderAttachments() {
    const bar = document.getElementById("attachmentBar");
    if (!bar) return;
    bar.replaceChildren();
    bar.hidden = attachments.length === 0;
    attachments.forEach((a, idx) => {
      const chip = document.createElement("span");
      chip.className = "attach-chip";
      chip.textContent = a.name;
      const x = document.createElement("button");
      x.type = "button";
      x.textContent = "×";
      x.onclick = () => { attachments.splice(idx, 1); renderAttachments(); };
      chip.appendChild(x);
      bar.appendChild(chip);
    });
  }

  // Pure JS zero-dependency ZIP exporter (Store method + CRC32)
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function exportZip() {
    const state = window.Gravity.state.get();
    const enc = new TextEncoder();
    const locals = [];
    const centrals = [];
    let offset = 0;

    Object.entries(state.files).forEach(([name, content]) => {
      const nameBytes = enc.encode(name);
      const dataBytes = enc.encode(content);
      const crc = crc32(dataBytes);

      const lh = new ArrayBuffer(30 + nameBytes.length);
      const lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(8, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, dataBytes.length, true);
      lv.setUint32(22, dataBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      new Uint8Array(lh, 30).set(nameBytes);
      locals.push(new Uint8Array(lh), dataBytes);

      const ch = new ArrayBuffer(46 + nameBytes.length);
      const cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      new Uint8Array(ch, 46).set(nameBytes);
      centrals.push(new Uint8Array(ch));

      offset += lh.byteLength + dataBytes.byteLength;
    });

    const cdSize = centrals.reduce((s, b) => s + b.byteLength, 0);
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, centrals.length, true);
    ev.setUint16(10, centrals.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);

    const blob = new Blob([...locals, ...centrals, new Uint8Array(eocd)], { type: "application/zip" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${state.workspaceName || "gravity-project"}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(`Exported ${a.download}`);
  }

  function setupDialogFallback(dialog) {
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }

  function openSettingsDialog() {
    const s = window.Gravity.state.get().settings;
    document.getElementById("settingTheme").value = s.theme;
    document.getElementById("settingProvider").value = s.provider;
    document.getElementById("settingGeminiKey").value = s.geminiKey;
    document.getElementById("settingGeminiModel").value = s.geminiModel;
    document.getElementById("settingOpenAIBase").value = s.openaiBase;
    document.getElementById("settingOpenAIKey").value = s.openaiKey;
    document.getElementById("settingOpenAIModel").value = s.openaiModel;
    document.getElementById("settingVoiceLang").value = s.voiceLang;
    document.getElementById("settingAutoPreview").checked = Boolean(s.autoPreview);
    document.getElementById("settingSpeakReplies").checked = Boolean(s.speakReplies);
    toggleProviderFields(s.provider);
    document.getElementById("settingsDialog").showModal();
  }

  function toggleProviderFields(provider) {
    document.getElementById("geminiFields").hidden = provider !== "gemini";
    document.getElementById("openaiFields").hidden = provider !== "openai";
  }

  function openCommandPalette() {
    const dlg = document.getElementById("commandDialog");
    const inp = document.getElementById("cmdInput");
    inp.value = "";
    renderCmdList("");
    dlg.showModal();
    inp.focus();
  }

  function renderCmdList(query) {
    const list = document.getElementById("cmdList");
    list.replaceChildren();
    const q = query.toLowerCase();
    const state = window.Gravity.state.get();
    const items = [
      ...Object.keys(state.files).sort().map((f) => ({ label: `Open ${f}`, hint: "file", run: () => { window.Gravity.editor.openFile(f); switchWorkbench("editor"); } })),
      { label: "New Conversation", hint: "chat", run: createNewChat },
      { label: "Open Live Preview", hint: "view", run: () => switchWorkbench("preview") },
      { label: "Open Terminal", hint: "view", run: () => switchWorkbench("terminal") },
      { label: "Open Settings & API Keys", hint: "config", run: openSettingsDialog },
      { label: "Export Project (.zip)", hint: "action", run: exportZip },
      { label: "Toggle Dark / Light Theme", hint: "theme", run: () => {
        const next = state.settings.theme === "dark" ? "light" : "dark";
        state.settings.theme = next;
        window.Gravity.state.applyTheme(next);
        window.Gravity.state.save();
      }}
    ];
    items.filter((i) => !q || i.label.toLowerCase().includes(q)).forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmd-row";
      const l = document.createElement("span");
      l.textContent = item.label;
      const h = document.createElement("span");
      h.textContent = item.hint;
      btn.append(l, h);
      btn.addEventListener("click", () => {
        document.getElementById("commandDialog").close();
        item.run();
      });
      list.appendChild(btn);
    });
  }

  function toggleVoice() {
    const btn = document.getElementById("btnVoice");
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast("Voice input is not supported in this browser.");
      return;
    }
    if (isRecording && recognition) {
      recognition.stop();
      return;
    }
    recognition = new SR();
    recognition.lang = window.Gravity.state.get().settings.voiceLang || "en-IN";
    recognition.interimResults = false;
    recognition.onstart = () => {
      isRecording = true;
      btn?.classList.add("recording");
      toast("Listening...");
    };
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      const inp = document.getElementById("chatInput");
      if (inp) {
        inp.value = (inp.value ? inp.value + " " : "") + transcript;
        inp.dispatchEvent(new Event("input"));
      }
    };
    recognition.onerror = () => toast("Voice input stopped.");
    recognition.onend = () => {
      isRecording = false;
      btn?.classList.remove("recording");
    };
    recognition.start();
  }

  function initResizer() {
    const resizer = document.getElementById("paneResizer");
    const wb = document.getElementById("workbenchPane");
    if (!resizer || !wb) return;
    let dragging = false;

    resizer.addEventListener("pointerdown", (e) => {
      dragging = true;
      resizer.classList.add("dragging");
      resizer.setPointerCapture(e.pointerId);
    });
    resizer.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const width = Math.max(280, Math.min(window.innerWidth * 0.72, window.innerWidth - e.clientX));
      wb.style.width = `${width}px`;
    });
    resizer.addEventListener("pointerup", () => {
      dragging = false;
      resizer.classList.remove("dragging");
    });
  }

  function init() {
    updateModeBadge();
    renderChats();
    renderFiles();
    renderChanges();
    renderArtifacts();
    renderMessages();
    initResizer();

    ["settingsDialog", "appDialog", "commandDialog"].forEach((id) => setupDialogFallback(document.getElementById(id)));

    document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
      btn.addEventListener("click", () => document.getElementById(btn.dataset.closeDialog)?.close());
    });

    // Rail tabs
    document.querySelectorAll(".rail-btn[data-side-tab]").forEach((b) => {
      b.addEventListener("click", () => switchSideTab(b.dataset.sideTab));
    });

    // Workbench tabs
    document.querySelectorAll(".wb-tab").forEach((b) => {
      b.addEventListener("click", () => switchWorkbench(b.dataset.wbTab));
    });

    // Mobile bottom nav
    document.querySelectorAll(".mnav-btn").forEach((b) => {
      b.addEventListener("click", () => setMobileView(b.dataset.mobileView));
    });

    // Toggle sidebar & workbench
    document.getElementById("btnToggleSidebar")?.addEventListener("click", () => {
      if (window.innerWidth <= 960) {
        const sb = document.getElementById("sidebar");
        const open = sb.classList.toggle("open-mobile");
        document.getElementById("sidebarBackdrop").hidden = !open;
      } else {
        document.getElementById("sidebar").classList.toggle("collapsed");
      }
    });
    document.getElementById("sidebarBackdrop")?.addEventListener("click", closeMobileDrawer);
    document.getElementById("btnToggleWorkbench")?.addEventListener("click", () => {
      document.getElementById("workbenchPane").classList.toggle("collapsed");
    });

    // Topbar actions
    document.getElementById("btnCommandPalette")?.addEventListener("click", openCommandPalette);
    document.getElementById("cmdInput")?.addEventListener("input", (e) => renderCmdList(e.target.value));
    document.getElementById("btnOpenSettings")?.addEventListener("click", openSettingsDialog);
    document.getElementById("btnModeBadge")?.addEventListener("click", openSettingsDialog);
    document.getElementById("btnInstallApp")?.addEventListener("click", () => document.getElementById("appDialog").showModal());
    document.getElementById("btnExportZip")?.addEventListener("click", exportZip);
    document.getElementById("btnExportWorkspaceModal")?.addEventListener("click", exportZip);
    document.getElementById("btnNewChat")?.addEventListener("click", createNewChat);
    document.getElementById("btnStopAgent")?.addEventListener("click", () => activeAbort?.abort());

    // Preset chips
    document.querySelectorAll(".preset-chip").forEach((c) => {
      c.addEventListener("click", () => {
        sendPrompt(c.dataset.prompt);
        closeMobileDrawer();
      });
    });

    // Quick model select
    document.getElementById("quickModelSelect")?.addEventListener("change", (e) => {
      const val = e.target.value;
      const s = window.Gravity.state.get().settings;
      if (val === "demo") {
        s.provider = "demo";
      } else if (val === "openai-compatible") {
        s.provider = "openai";
        if (!s.openaiKey) openSettingsDialog();
      } else {
        s.provider = "gemini";
        s.geminiModel = val;
        if (!s.geminiKey) openSettingsDialog();
      }
      window.Gravity.state.save();
      updateModeBadge();
    });

    // Settings dialog
    document.getElementById("settingProvider")?.addEventListener("change", (e) => toggleProviderFields(e.target.value));
    document.getElementById("btnSaveSettings")?.addEventListener("click", () => {
      const s = window.Gravity.state.get().settings;
      s.theme = document.getElementById("settingTheme").value;
      s.provider = document.getElementById("settingProvider").value;
      s.geminiKey = document.getElementById("settingGeminiKey").value.trim();
      s.geminiModel = document.getElementById("settingGeminiModel").value.trim() || "gemini-3.6-flash";
      s.openaiBase = document.getElementById("settingOpenAIBase").value.trim() || "https://openrouter.ai/api/v1";
      s.openaiKey = document.getElementById("settingOpenAIKey").value.trim();
      s.openaiModel = document.getElementById("settingOpenAIModel").value.trim() || "openai/gpt-4.1-mini";
      s.voiceLang = document.getElementById("settingVoiceLang").value;
      s.autoPreview = document.getElementById("settingAutoPreview").checked;
      s.speakReplies = document.getElementById("settingSpeakReplies").checked;
      window.Gravity.state.applyTheme(s.theme);
      window.Gravity.state.save();
      updateModeBadge();
      document.getElementById("settingsDialog").close();
      toast("Settings saved.");
    });

    document.getElementById("btnResetWorkspace")?.addEventListener("click", () => {
      if (!confirm("Reset workspace files and chats to starter template?")) return;
      window.Gravity.state.resetWorkspace();
      updateModeBadge();
      renderChats();
      renderFiles();
      renderChanges();
      renderArtifacts();
      renderMessages();
      window.Gravity.editor.openFile("index.html");
      window.Gravity.preview.refresh();
      document.getElementById("settingsDialog").close();
      toast("Starter workspace restored.");
    });

    // File Explorer actions
    document.getElementById("btnNewFile")?.addEventListener("click", () => {
      const name = prompt("New file name (e.g. script.js or notes.md):");
      if (!name) return;
      const clean = name.trim().replace(/^\/+/, "");
      if (!clean || clean.includes("..")) return toast("Invalid filename");
      const state = window.Gravity.state.get();
      if (state.files[clean] === undefined) state.files[clean] = "";
      window.Gravity.state.save();
      renderFiles();
      renderChanges();
      window.Gravity.editor.openFile(clean);
      switchWorkbench("editor");
      setMobileView("editor");
    });

    document.getElementById("btnUploadFile")?.addEventListener("click", () => document.getElementById("fileUploadInput").click());
    document.getElementById("fileUploadInput")?.addEventListener("change", async (e) => {
      const state = window.Gravity.state.get();
      for (const file of e.target.files || []) {
        const text = await file.text();
        state.files[file.name] = text;
      }
      window.Gravity.state.save();
      renderFiles();
      renderChanges();
      window.Gravity.preview.refresh();
      e.target.value = "";
      toast("Files uploaded to workspace.");
    });

    // Workspace Search
    document.getElementById("workspaceSearchInput")?.addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      const box = document.getElementById("searchResults");
      box.replaceChildren();
      if (!q) return;
      const files = window.Gravity.state.get().files;
      Object.entries(files).forEach(([file, content]) => {
        content.split("\n").forEach((line, idx) => {
          if (line.toLowerCase().includes(q)) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "side-item";
            const m = document.createElement("span");
            m.className = "side-item-main";
            m.textContent = `${file}:${idx + 1}`;
            const sub = document.createElement("span");
            sub.className = "side-item-sub";
            sub.textContent = line.trim();
            m.appendChild(sub);
            btn.appendChild(m);
            btn.addEventListener("click", () => {
              window.Gravity.editor.openFile(file);
              switchWorkbench("editor");
            });
            box.appendChild(btn);
          }
        });
      });
    });

    // Commit Snapshot
    document.getElementById("btnCommitAll")?.addEventListener("click", () => {
      const state = window.Gravity.state.get();
      const msg = prompt("Snapshot commit message:", "Save workspace checkpoint");
      if (!msg) return;
      state.baseFiles = { ...state.files };
      state.commits.push({ id: window.Gravity.state.uid("c"), message: msg, timestamp: Date.now() });
      window.Gravity.state.save();
      renderChanges();
      toast("Committed snapshot.");
    });

    // Preview toolbar
    document.querySelectorAll(".vp-btn").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll(".vp-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        document.getElementById("previewFrame").style.width = b.dataset.vp;
      });
    });
    document.getElementById("btnRefreshPreview")?.addEventListener("click", () => window.Gravity.preview.refresh());
    document.getElementById("btnOpenPreviewNewTab")?.addEventListener("click", () => window.Gravity.preview.openInNewTab());
    document.getElementById("btnClearConsole")?.addEventListener("click", () => window.Gravity.preview.clearConsole());

    // Composer events
    const chatInput = document.getElementById("chatInput");
    const slashMenu = document.getElementById("slashMenu");
    chatInput?.addEventListener("input", () => {
      chatInput.style.height = "auto";
      chatInput.style.height = `${Math.min(chatInput.scrollHeight, 180)}px`;
      chatInput.style.overflowY = chatInput.scrollHeight > 180 ? "auto" : "hidden";
      const val = chatInput.value;
      if (val.startsWith("/") && !val.includes(" ")) {
        slashMenu.hidden = false;
        slashMenu.replaceChildren();
        SLASH_COMMANDS.filter((s) => s.cmd.startsWith(val)).forEach((sc) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "slash-item";
          const code = document.createElement("code");
          code.textContent = sc.cmd.trim();
          const d = document.createElement("span");
          d.textContent = sc.desc;
          btn.append(code, d);
          btn.onclick = () => {
            chatInput.value = sc.cmd;
            slashMenu.hidden = true;
            chatInput.focus();
          };
          slashMenu.appendChild(btn);
        });
      } else {
        slashMenu.hidden = true;
      }
    });

    chatInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendPrompt();
      }
    });

    document.getElementById("btnSend")?.addEventListener("click", () => sendPrompt());
    document.getElementById("btnVoice")?.addEventListener("click", toggleVoice);
    document.getElementById("btnAttach")?.addEventListener("click", () => document.getElementById("chatAttachInput").click());
    document.getElementById("chatAttachInput")?.addEventListener("change", async (e) => {
      for (const file of e.target.files || []) {
        const text = file.type.startsWith("image/") ? `[Image attached: ${file.name}, ${file.size} bytes]` : await file.text();
        attachments.push({ name: file.name, content: text });
      }
      renderAttachments();
      e.target.value = "";
    });

    // Global keyboard shortcuts
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openCommandPalette();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        document.getElementById("sidebar").classList.toggle("collapsed");
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        document.getElementById("workbenchPane").classList.toggle("collapsed");
      }
    });

    // PWA install prompt
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
    });
    document.getElementById("btnTriggerPwaInstall")?.addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
      } else {
        toast("Use your browser menu → Add to Home Screen / Install App.");
      }
    });
  }

  window.Gravity.ui = {
    init,
    toast,
    renderFiles,
    renderChanges,
    renderArtifacts,
    renderChats,
    switchWorkbench,
    sendPrompt
  };
})();
