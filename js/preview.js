(function () {
  window.Gravity = window.Gravity || {};

  let consoleCount = 0;

  function appendConsoleLine(level, args) {
    const bar = document.getElementById("previewConsoleBar");
    const log = document.getElementById("previewConsoleLog");
    const countEl = document.getElementById("consoleCount");
    if (!bar || !log) return;
    bar.hidden = false;
    consoleCount += 1;
    countEl.textContent = String(consoleCount);
    const line = document.createElement("div");
    line.className = `console-line ${level}`;
    const text = args.map((a) => {
      if (typeof a === "object") {
        try { return JSON.stringify(a); } catch { return String(a); }
      }
      return String(a);
    }).join(" ");
    line.textContent = `[${level}] ${text}`;
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  }

  function clearConsole() {
    consoleCount = 0;
    const log = document.getElementById("previewConsoleLog");
    const countEl = document.getElementById("consoleCount");
    const bar = document.getElementById("previewConsoleBar");
    if (log) log.replaceChildren();
    if (countEl) countEl.textContent = "0";
    if (bar) bar.hidden = true;
  }

  function buildBundledHtml(files) {
    const entry = files["index.html"] ? "index.html" : Object.keys(files).find((k) => k.endsWith(".html"));
    if (!entry) {
      return `<!DOCTYPE html><html><body style="font-family:system-ui;background:#0b0e14;color:#94a3b8;display:grid;place-items:center;height:100vh;margin:0"><p>No HTML file found in workspace.</p></body></html>`;
    }

    let html = files[entry];

    // Inline local CSS links
    html = html.replace(/<link[^>]+href=["'](?:\.\/)?([^"':]+)["'][^>]*>/gi, (full, href) => {
      if (!/stylesheet/i.test(full)) return full;
      const clean = href.replace(/^\.\//, "");
      if (files[clean] !== undefined) {
        return `<style>\n/* ${clean} */\n${files[clean]}\n</style>`;
      }
      return full;
    });

    // Inline local JS scripts
    html = html.replace(/<script([^>]+)src=["'](?:\.\/)?([^"':]+)["']([^>]*)>\s*<\/script>/gi, (full, a1, src) => {
      const clean = src.replace(/^\.\//, "");
      if (files[clean] !== undefined) {
        const safeJs = files[clean].replace(/<\/script>/gi, "<\\/script>");
        return `<script>\n/* ${clean} */\n${safeJs}\n</script>`;
      }
      return full;
    });

    // Inject lightweight console bridge for live preview debugging
    const bridge = `<script>
(function(){
  const send = (level, args) => {
    try { parent.postMessage({ source: "gravity-preview", level, args: args.map(x => typeof x === "object" ? JSON.stringify(x) : String(x)) }, "*"); } catch {}
  };
  ["log","warn","error"].forEach(m => {
    const orig = console[m];
    console[m] = function(...a){ send(m, a); return orig.apply(console, a); };
  });
  window.addEventListener("error", e => send("error", [e.message]));
})();
</script>`;

    if (/<\/head>/i.test(html)) {
      html = html.replace(/<\/head>/i, `${bridge}\n</head>`);
    } else {
      html = bridge + html;
    }

    return html;
  }

  function refresh() {
    const frame = document.getElementById("previewFrame");
    const label = document.getElementById("previewEntryLabel");
    if (!frame) return;
    const files = window.Gravity.state.get().files;
    const entry = files["index.html"] ? "index.html" : Object.keys(files).find((k) => k.endsWith(".html")) || "none";
    if (label) label.textContent = entry;
    clearConsole();
    frame.srcdoc = buildBundledHtml(files);
  }

  function openInNewTab() {
    const files = window.Gravity.state.get().files;
    const blob = new Blob([buildBundledHtml(files)], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  window.addEventListener("message", (event) => {
    if (event.data && event.data.source === "gravity-preview") {
      appendConsoleLine(event.data.level || "log", event.data.args || []);
    }
  });

  window.Gravity.preview = { refresh, openInNewTab, clearConsole, buildBundledHtml };
})();
