(function () {
  window.Gravity = window.Gravity || {};

  const STORAGE_KEY = "gravity_ai_state_v1";

  const DEFAULT_SETTINGS = {
    theme: "dark",
    provider: "demo", // demo | gemini | openai
    geminiKey: "",
    geminiModel: "gemini-3.6-flash",
    openaiBase: "https://openrouter.ai/api/v1",
    openaiKey: "",
    openaiModel: "openai/gpt-4.1-mini",
    voiceLang: "en-IN",
    autoPreview: true,
    speakReplies: false
  };

  function uid(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function createDefaultFiles() {
    return {
      "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Gravity Starter App</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <main class="card">
    <div class="badge">LIVE SANDBOX</div>
    <h1>Welcome to <span>Gravity AI</span></h1>
    <p>Ask the agent to build a Portfolio, Calculator, Todo App, Snake Game — or connect your Gemini API key for unlimited multi-file coding.</p>
    <div class="actions">
      <button id="counterBtn" class="btn">Clicks: 0</button>
      <button id="pulseBtn" class="btn ghost">Toggle Glow</button>
    </div>
    <p id="status" class="status">Ready to ship.</p>
  </main>
  <script src="app.js"></script>
</body>
</html>`,
      "style.css": `:root {
  color-scheme: dark;
  --bg: #0b0e14;
  --surface: #121826;
  --accent: #6366f1;
  --cyan: #22d3ee;
  --text: #eef2f9;
  --muted: #94a3b8;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 20px;
  font-family: system-ui, -apple-system, sans-serif;
  background: radial-gradient(circle at 20% 20%, rgba(99,102,241,0.18), transparent 40%),
              radial-gradient(circle at 80% 80%, rgba(34,211,238,0.14), transparent 42%),
              var(--bg);
  color: var(--text);
}
.card {
  max-width: 460px;
  width: 100%;
  padding: 32px;
  background: rgba(18, 24, 38, 0.9);
  border: 1px solid #243047;
  border-radius: 18px;
  text-align: center;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  transition: box-shadow 0.25s ease, border-color 0.25s ease;
}
.card.glow {
  border-color: var(--cyan);
  box-shadow: 0 0 42px rgba(34, 211, 238, 0.28);
}
.badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  letter-spacing: 0.08em;
  font-weight: 700;
  color: var(--cyan);
  background: rgba(34, 211, 238, 0.12);
  margin-bottom: 14px;
}
h1 { margin: 0 0 10px; font-size: 28px; }
h1 span { color: #818cf8; }
p { color: var(--muted); line-height: 1.55; margin: 0 0 20px; }
.actions { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
.btn {
  padding: 10px 18px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #4f46e5, #06b6d4);
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
.btn.ghost {
  background: #1b2436;
  border: 1px solid #2e3b55;
}
.status { margin: 16px 0 0; font-size: 13px; color: #34d399; }`,
      "app.js": `let count = 0;
const counterBtn = document.getElementById("counterBtn");
const pulseBtn = document.getElementById("pulseBtn");
const card = document.querySelector(".card");
const status = document.getElementById("status");

counterBtn.addEventListener("click", () => {
  count += 1;
  counterBtn.textContent = \`Clicks: \${count}\`;
  status.textContent = \`Live state updated (\${count})\`;
  console.log("Counter clicked:", count);
});

pulseBtn.addEventListener("click", () => {
  card.classList.toggle("glow");
  const active = card.classList.contains("glow");
  status.textContent = active ? "Orbital glow enabled" : "Orbital glow paused";
});`,
      "README.md": `# Gravity Starter App\n\nEdit files in the **Editor** tab, run commands in **Terminal**, or ask **Gravity AI** in Chat to build a completely new app.\n`
    };
  }

  function createInitialState() {
    const files = createDefaultFiles();
    const chatId = uid("chat");
    return {
      workspaceName: "starter-app",
      files,
      baseFiles: { ...files },
      commits: [
        {
          id: uid("c"),
          message: "Initial starter workspace",
          timestamp: Date.now()
        }
      ],
      openTabs: ["index.html", "style.css", "app.js"],
      activeFile: "index.html",
      chats: [
        {
          id: chatId,
          title: "Welcome Workspace",
          messages: [],
          updatedAt: Date.now()
        }
      ],
      activeChatId: chatId,
      artifacts: [],
      settings: { ...DEFAULT_SETTINGS }
    };
  }

  let state;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !parsed.files) {
        return createInitialState();
      }
      parsed.settings = { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) };
      if (!Array.isArray(parsed.chats) || parsed.chats.length === 0) {
        const fresh = createInitialState();
        parsed.chats = fresh.chats;
        parsed.activeChatId = fresh.activeChatId;
      }
      if (!parsed.baseFiles) parsed.baseFiles = { ...parsed.files };
      if (!Array.isArray(parsed.openTabs)) parsed.openTabs = Object.keys(parsed.files).slice(0, 3);
      if (!Array.isArray(parsed.artifacts)) parsed.artifacts = [];
      if (!Array.isArray(parsed.commits)) parsed.commits = [];
      return parsed;
    } catch {
      return createInitialState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn("Could not persist state:", err);
    }
  }

  state = loadState();

  function getActiveChat() {
    let chat = state.chats.find((c) => c.id === state.activeChatId);
    if (!chat) {
      chat = state.chats[0];
      state.activeChatId = chat.id;
    }
    return chat;
  }

  function applyTheme(theme) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (!meta) return;
    if (theme === "light" || theme === "dark") {
      meta.content = theme;
      try {
        localStorage.setItem("gravity-color-scheme", theme);
      } catch { /* ignore */ }
    } else {
      meta.content = "light dark";
      try {
        localStorage.removeItem("gravity-color-scheme");
      } catch { /* ignore */ }
    }
  }

  window.Gravity.state = {
    get: () => state,
    save: saveState,
    uid,
    getActiveChat,
    applyTheme,
    resetWorkspace() {
      const preservedSettings = { ...state.settings };
      const fresh = createInitialState();
      fresh.settings = preservedSettings;
      state = fresh;
      saveState();
      return state;
    }
  };
})();
