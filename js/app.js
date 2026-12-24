(function () {
  function boot() {
    const s = window.Gravity.state.get().settings;
    window.Gravity.state.applyTheme(s.theme);

    window.Gravity.editor.init();
    window.Gravity.terminal.init();
    window.Gravity.ui.init();
    window.Gravity.preview.refresh();

    // Handle PWA shortcuts
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "preview") {
      window.Gravity.ui.switchWorkbench("preview");
    }

    // Register service worker for offline PWA support
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.warn("SW registration skipped:", err);
      });
    }

    window.addEventListener("storage", (e) => {
      if (e.key === "gravity-color-scheme") {
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.content = e.newValue === "light" || e.newValue === "dark" ? e.newValue : "light dark";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
