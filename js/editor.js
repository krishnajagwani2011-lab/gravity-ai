(function () {
  window.Gravity = window.Gravity || {};

  const TOKEN_RE = /("[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*'|`[^`\\]*(?:\\.[^`\\]*)*`|\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|<\/?[a-zA-Z][\w-]*|\b(?:const|let|var|function|return|if|else|for|while|class|import|export|default|async|await|try|catch|throw|new|from|switch|case|break|continue|true|false|null|undefined|fun|val|def|public|private|void|int|string|boolean)\b|\b\d+(?:\.\d+)?\b)/g;
  const KW_SET = new Set([
    "const", "let", "var", "function", "return", "if", "else", "for", "while", "class",
    "import", "export", "default", "async", "await", "try", "catch", "throw", "new",
    "from", "switch", "case", "break", "continue", "true", "false", "null", "undefined",
    "fun", "val", "def", "public", "private", "void", "int", "string", "boolean"
  ]);

  function highlightInto(codeEl, text) {
    codeEl.replaceChildren();
    let last = 0;
    TOKEN_RE.lastIndex = 0;
    let m;
    while ((m = TOKEN_RE.exec(text)) !== null) {
      if (m.index > last) {
        codeEl.appendChild(document.createTextNode(text.slice(last, m.index)));
      }
      const tok = m[0];
      const span = document.createElement("span");
      if (tok.startsWith("//") || tok.startsWith("/*") || tok.startsWith("<!--")) {
        span.className = "tok-com";
      } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith("`")) {
        span.className = "tok-str";
      } else if (tok.startsWith("<")) {
        span.className = "tok-tag";
      } else if (KW_SET.has(tok)) {
        span.className = "tok-kw";
      } else if (/^\d/.test(tok)) {
        span.className = "tok-num";
      }
      span.textContent = tok;
      codeEl.appendChild(span);
      last = TOKEN_RE.lastIndex;
    }
    if (last < text.length) {
      codeEl.appendChild(document.createTextNode(text.slice(last)));
    }
    // Keep trailing newline height synced
    if (text.endsWith("\n")) codeEl.appendChild(document.createTextNode(" "));
  }

  let dirty = false;

  function renderTabs() {
    const state = window.Gravity.state.get();
    const tabsEl = document.getElementById("editorTabs");
    if (!tabsEl) return;
    tabsEl.replaceChildren();

    state.openTabs = state.openTabs.filter((f) => state.files[f] !== undefined);
    if (!state.activeFile || state.files[state.activeFile] === undefined) {
      state.activeFile = state.openTabs[0] || Object.keys(state.files)[0] || null;
    }

    state.openTabs.forEach((name) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "ed-tab" + (name === state.activeFile ? " active" : "");
      const label = document.createElement("span");
      label.textContent = name + (dirty && name === state.activeFile ? " •" : "");
      const close = document.createElement("span");
      close.className = "ed-tab-close";
      close.textContent = "×";
      close.setAttribute("aria-label", `Close ${name}`);
      close.addEventListener("click", (e) => {
        e.stopPropagation();
        closeFile(name);
      });
      tab.append(label, close);
      tab.addEventListener("click", () => openFile(name));
      tabsEl.appendChild(tab);
    });
  }

  function updateVisuals() {
    const input = document.getElementById("editorInput");
    const linesEl = document.getElementById("editorLineNumbers");
    const codeEl = document.getElementById("editorHighlightCode");
    const metaEl = document.getElementById("editorMeta");
    if (!input || !linesEl || !codeEl) return;
    const text = input.value;
    highlightInto(codeEl, text);
    const count = text.split("\n").length;
    linesEl.textContent = Array.from({ length: count }, (_, i) => i + 1).join("\n");
    const pos = input.selectionStart || 0;
    const before = text.slice(0, pos).split("\n");
    if (metaEl) metaEl.textContent = `Ln ${before.length}, Col ${before[before.length - 1].length + 1} · UTF-8`;
  }

  function openFile(name) {
    const state = window.Gravity.state.get();
    if (state.files[name] === undefined) return;
    if (!state.openTabs.includes(name)) state.openTabs.push(name);
    state.activeFile = name;
    dirty = false;
    window.Gravity.state.save();

    const input = document.getElementById("editorInput");
    const pathEl = document.getElementById("editorFilePath");
    if (input) input.value = state.files[name];
    if (pathEl) pathEl.textContent = name;
    renderTabs();
    updateVisuals();
  }

  function closeFile(name) {
    const state = window.Gravity.state.get();
    state.openTabs = state.openTabs.filter((f) => f !== name);
    if (state.activeFile === name) {
      state.activeFile = state.openTabs[0] || Object.keys(state.files)[0] || null;
    }
    if (state.activeFile) openFile(state.activeFile);
    else {
      const input = document.getElementById("editorInput");
      if (input) input.value = "";
      renderTabs();
      updateVisuals();
    }
  }

  function saveCurrent() {
    const state = window.Gravity.state.get();
    const input = document.getElementById("editorInput");
    if (!state.activeFile || !input) return;
    state.files[state.activeFile] = input.value;
    dirty = false;
    window.Gravity.state.save();
    renderTabs();
    window.Gravity.preview.refresh();
    window.Gravity.ui?.renderChanges();
    window.Gravity.ui?.toast(`Saved ${state.activeFile}`);
  }

  function init() {
    const input = document.getElementById("editorInput");
    const pre = document.getElementById("editorHighlight");
    const linesEl = document.getElementById("editorLineNumbers");
    if (!input) return;

    input.addEventListener("input", () => {
      dirty = true;
      updateVisuals();
      renderTabs();
    });

    input.addEventListener("scroll", () => {
      if (pre) {
        pre.scrollTop = input.scrollTop;
        pre.scrollLeft = input.scrollLeft;
      }
      if (linesEl) linesEl.scrollTop = input.scrollTop;
    });

    input.addEventListener("click", updateVisuals);
    input.addEventListener("keyup", updateVisuals);

    input.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveCurrent();
      } else if (e.key === "Tab") {
        e.preventDefault();
        const start = input.selectionStart;
        const end = input.selectionEnd;
        input.value = input.value.slice(0, start) + "  " + input.value.slice(end);
        input.selectionStart = input.selectionEnd = start + 2;
        dirty = true;
        updateVisuals();
      }
    });

    document.getElementById("btnSaveFile")?.addEventListener("click", saveCurrent);
    document.getElementById("btnCopyCode")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(input.value);
        window.Gravity.ui?.toast("Copied to clipboard");
      } catch {
        window.Gravity.ui?.toast("Copy failed — select manually");
      }
    });
    document.getElementById("btnDownloadCurrentFile")?.addEventListener("click", () => {
      const name = window.Gravity.state.get().activeFile;
      if (!name) return;
      const blob = new Blob([input.value], { type: "text/plain" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    });

    const active = window.Gravity.state.get().activeFile;
    if (active) openFile(active);
  }

  window.Gravity.editor = { init, openFile, saveCurrent, renderTabs };
})();
