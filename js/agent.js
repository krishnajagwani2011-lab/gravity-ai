(function () {
  window.Gravity = window.Gravity || {};

  const SYSTEM_PROMPT = `You are Gravity AI, an agentic AI coding assistant running inside a browser IDE workspace.
You have tools to inspect, create, update, and delete project files, run virtual terminal commands, update a live step checklist, and save markdown artifacts.
Reply concisely in the user's language (match Hinglish, Hindi, or English naturally).
When building web apps or sites, always create clean, responsive, modern index.html, style.css, and app.js files using relative paths so the live sandbox preview renders immediately without external build steps.
Never hardcode API keys or secrets.`;

  const TOOL_DEFS = [
    {
      name: "list_files",
      description: "List all files in the current workspace.",
      parameters: { type: "OBJECT", properties: {} }
    },
    {
      name: "read_file",
      description: "Read the content of a workspace file.",
      parameters: {
        type: "OBJECT",
        properties: { path: { type: "STRING", description: "Relative filename, e.g. index.html" } },
        required: ["path"]
      }
    },
    {
      name: "write_file",
      description: "Create or overwrite a file in the workspace.",
      parameters: {
        type: "OBJECT",
        properties: {
          path: { type: "STRING", description: "Relative filename" },
          content: { type: "STRING", description: "Full file content" }
        },
        required: ["path", "content"]
      }
    },
    {
      name: "delete_file",
      description: "Delete a file from the workspace.",
      parameters: {
        type: "OBJECT",
        properties: { path: { type: "STRING", description: "Relative filename" } },
        required: ["path"]
      }
    },
    {
      name: "update_steps",
      description: "Update the live checklist shown to the user.",
      parameters: {
        type: "OBJECT",
        properties: {
          steps: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING" },
                status: { type: "STRING", enum: ["pending", "in_progress", "done"] }
              },
              required: ["title", "status"]
            }
          }
        },
        required: ["steps"]
      }
    },
    {
      name: "create_artifact",
      description: "Create a markdown artifact document (plan, summary, or guide).",
      parameters: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          content: { type: "STRING" }
        },
        required: ["title", "content"]
      }
    }
  ];

  function delay(ms, signal) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(resolve, ms);
      signal?.addEventListener("abort", () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      }, { once: true });
    });
  }

  function executeTool(name, args, hooks) {
    const state = window.Gravity.state.get();
    switch (name) {
      case "list_files": {
        const files = Object.keys(state.files).sort();
        hooks.onTool({ name, target: "workspace", status: "done", detail: files.join("\n") || "(empty)" });
        return { files };
      }
      case "read_file": {
        const p = String(args.path || "").replace(/^\.\//, "");
        const content = state.files[p];
        if (content === undefined) {
          hooks.onTool({ name, target: p, status: "error", detail: "File not found" });
          return { error: `File not found: ${p}` };
        }
        hooks.onTool({ name, target: p, status: "done", detail: `${content.split("\n").length} lines read` });
        return { path: p, content };
      }
      case "write_file": {
        const p = String(args.path || "").replace(/^\.\//, "").trim();
        if (!p || p.includes("..")) {
          hooks.onTool({ name, target: p, status: "error", detail: "Invalid filename" });
          return { error: "Invalid filename" };
        }
        const prev = state.files[p];
        const next = String(args.content ?? "");
        const d = window.Gravity.diff.computeDiff(prev ?? "", next);
        state.files[p] = next;
        if (!state.openTabs.includes(p)) state.openTabs.push(p);
        state.activeFile = p;
        window.Gravity.state.save();
        hooks.onFileChanged(p);
        hooks.onTool({
          name,
          target: p,
          status: "done",
          added: d.added,
          removed: d.removed,
          detail: prev === undefined ? `Created ${p} (${next.split("\n").length} lines)` : `Updated ${p} (+${d.added} -${d.removed})`
        });
        return { ok: true, path: p, added: d.added, removed: d.removed };
      }
      case "delete_file": {
        const p = String(args.path || "").replace(/^\.\//, "");
        if (state.files[p] === undefined) {
          return { error: `File not found: ${p}` };
        }
        delete state.files[p];
        window.Gravity.state.save();
        hooks.onFileChanged(null);
        hooks.onTool({ name, target: p, status: "done", detail: `Deleted ${p}` });
        return { ok: true };
      }
      case "update_steps": {
        if (Array.isArray(args.steps)) hooks.onSteps(args.steps);
        return { ok: true };
      }
      case "create_artifact": {
        const art = {
          id: window.Gravity.state.uid("art"),
          title: String(args.title || "Plan"),
          content: String(args.content || ""),
          createdAt: Date.now()
        };
        state.artifacts.unshift(art);
        window.Gravity.state.save();
        hooks.onArtifact(art);
        hooks.onTool({ name, target: art.title, status: "done", detail: "Saved to Artifacts tab" });
        return { ok: true, id: art.id };
      }
      default:
        return { error: `Unknown tool: ${name}` };
    }
  }

  async function runGemini(userText, history, hooks, signal) {
    const s = window.Gravity.state.get().settings;
    const model = (s.geminiModel || "gemini-3.6-flash").trim();
    const apiKey = (s.geminiKey || "").trim();
    if (!apiKey) {
      throw new Error("Gemini API key missing. Open Settings to add your key, or switch to Built-in Agent Mode.");
    }

    const contents = [];
    for (const msg of history.slice(-10)) {
      if (msg.role === "user") contents.push({ role: "user", parts: [{ text: msg.text }] });
      else if (msg.role === "assistant" && msg.text) contents.push({ role: "model", parts: [{ text: msg.text }] });
    }
    contents.push({ role: "user", parts: [{ text: userText }] });

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    let finalText = "";
    const thoughts = [];

    for (let turn = 0; turn < 6; turn++) {
      hooks.onFocus(`Calling ${model}... (step ${turn + 1})`);
      const res = await fetch(endpoint, {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          tools: [{ functionDeclarations: TOOL_DEFS }]
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || `Gemini API error (${res.status})`);
      }

      const candidate = data?.candidates?.[0];
      const parts = candidate?.content?.parts || [];
      contents.push({ role: "model", parts });

      const fnCalls = parts.filter((p) => p.functionCall);
      const texts = parts.filter((p) => typeof p.text === "string").map((p) => p.text).join("\n").trim();

      if (fnCalls.length === 0) {
        finalText = texts || finalText || "Done! Check the Workbench tabs to inspect changes.";
        break;
      }

      if (texts) thoughts.push(texts);
      const fnResponses = [];
      for (const p of fnCalls) {
        const fc = p.functionCall;
        hooks.onFocus(`Running tool: ${fc.name}`);
        const result = executeTool(fc.name, fc.args || {}, hooks);
        fnResponses.push({
          functionResponse: {
            name: fc.name,
            response: result
          }
        });
      }
      contents.push({ role: "user", parts: fnResponses });
    }

    return {
      text: finalText || "Workspace updated! Open Preview or Editor to view the generated files.",
      thinking: thoughts.join("\n\n") || `Executed multi-step agent loop using ${model}.`
    };
  }

  function toOpenAITools() {
    return TOOL_DEFS.map((t) => ({
      type: "function",
      function: {
        name: t.name,
        description: t.description,
        parameters: JSON.parse(JSON.stringify(t.parameters).replace(/"OBJECT"/g, '"object"').replace(/"STRING"/g, '"string"').replace(/"ARRAY"/g, '"array"'))
      }
    }));
  }

  async function runOpenAI(userText, history, hooks, signal) {
    const s = window.Gravity.state.get().settings;
    const base = (s.openaiBase || "https://openrouter.ai/api/v1").replace(/\/+$/, "");
    const key = (s.openaiKey || "").trim();
    const model = (s.openaiModel || "openai/gpt-4.1-mini").trim();
    if (!key && !base.includes("localhost") && !base.includes("127.0.0.1")) {
      throw new Error("API key missing. Open Settings to configure your OpenAI-compatible API key.");
    }

    const messages = [{ role: "system", content: SYSTEM_PROMPT }];
    for (const m of history.slice(-10)) {
      if (m.role === "user" || (m.role === "assistant" && m.text)) {
        messages.push({ role: m.role, content: m.text });
      }
    }
    messages.push({ role: "user", content: userText });

    const headers = { "Content-Type": "application/json" };
    if (key) headers.Authorization = `Bearer ${key}`;

    let finalText = "";
    const thoughts = [];

    for (let turn = 0; turn < 6; turn++) {
      hooks.onFocus(`Calling ${model}... (step ${turn + 1})`);
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        signal,
        headers,
        body: JSON.stringify({ model, messages, tools: toOpenAITools() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || `API error (${res.status})`);
      const msg = data?.choices?.[0]?.message;
      if (!msg) break;
      messages.push(msg);

      if (!Array.isArray(msg.tool_calls) || msg.tool_calls.length === 0) {
        finalText = msg.content || "Completed!";
        break;
      }

      if (msg.content) thoughts.push(msg.content);
      for (const tc of msg.tool_calls) {
        let parsed = {};
        try { parsed = JSON.parse(tc.function.arguments || "{}"); } catch { parsed = {}; }
        hooks.onFocus(`Running tool: ${tc.function.name}`);
        const result = executeTool(tc.function.name, parsed, hooks);
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(result)
        });
      }
    }

    return {
      text: finalText || "Workspace updated!",
      thinking: thoughts.join("\n\n") || `Executed tool loop using ${model}.`
    };
  }

  async function runDemoAgent(userText, hooks, signal) {
    const state = window.Gravity.state.get();
    const isHinglish = /\b(bano|banao|karo|kar|hai|nahi|mera|apna|kya|kaise|aur|ek|ye|yeh|mein|me|de|do|dikhao|bhai)\b/i.test(userText);
    const tpl = window.Gravity.templates.matchTemplate(userText);

    if (/^\/plan\b/i.test(userText)) {
      const topic = userText.replace(/^\/plan\s*/i, "") || "Next Web App";
      const planSteps = [
        { title: "Clarify scope & UI layout", status: "done" },
        { title: "Scaffold HTML/CSS/JS files", status: "pending" },
        { title: "Verify live preview & mobile view", status: "pending" },
        { title: "Export ZIP or deploy to GitHub Pages", status: "pending" }
      ];
      hooks.onSteps(planSteps);
      hooks.onFocus("Drafting implementation plan...");
      await delay(350, signal);
      executeTool("create_artifact", {
        title: `Plan: ${topic}`,
        content: `# Implementation Plan — ${topic}\n\n1. **Structure**: Create semantic \`index.html\`, responsive \`style.css\`, and modular \`app.js\`.\n2. **Design**: Dark obsidian UI with clean spacing and mobile breakpoints.\n3. **Verify**: Check Live Preview across Desktop (100%), Tablet (768px), and Mobile (390px).\n4. **Ship**: Export project as \`.zip\` or connect Gemini API key in Settings for custom features.`
      }, hooks);
      return {
        thinking: "Generated a structured step-by-step plan and saved it as an Artifact.",
        text: isHinglish
          ? `Maine **${topic}** ke liye plan Artifact tab me save kar diya hai. Ab bas bolo "banao" ya koi API key connect karo!`
          : `I saved an implementation plan for **${topic}** in the **Artifacts** tab.`
      };
    }

    if (tpl) {
      const steps = tpl.plan.map((t, i) => ({ title: t, status: i === 0 ? "in_progress" : "pending" }));
      hooks.onSteps(steps);
      hooks.onFocus(`Inspecting workspace for ${tpl.label}...`);
      await delay(300, signal);
      executeTool("list_files", {}, hooks);

      state.workspaceName = tpl.name;
      const entries = Object.entries(tpl.files);
      for (let i = 0; i < entries.length; i++) {
        const [fname, content] = entries[i];
        hooks.onSteps(steps.map((s, idx) => ({
          ...s,
          status: idx < Math.min(i + 1, steps.length - 1) ? "done" : idx === Math.min(i + 1, steps.length - 1) ? "in_progress" : "pending"
        })));
        hooks.onFocus(`Writing ${fname}...`);
        await delay(280, signal);
        executeTool("write_file", { path: fname, content }, hooks);
      }

      executeTool("create_artifact", {
        title: `Built: ${tpl.label}`,
        content: `### Summary\nCreated **${tpl.label}** inside \`${tpl.name}\`:\n${entries.map(([f]) => `- \`${f}\``).join("\n")}\n\nOpen the **Preview** tab to interact with it live, or **Editor** to customize.`
      }, hooks);

      hooks.onSteps(steps.map((s) => ({ ...s, status: "done" })));
      window.Gravity.state.save();

      return {
        thinking: `Matched prompt to ${tpl.label}. Planned ${steps.length} steps, generated ${entries.length} responsive files, updated workspace diffs, and refreshed live preview.`,
        text: isHinglish
          ? `Done! Maine **${tpl.label}** bana diya hai aur **Live Preview** me khol diya hai.\n\n- Files created: ${entries.map(([f]) => `\`${f}\``).join(", ")}\n- Aap **Editor** me code edit kar sakte ho, **Terminal** me commands chala sakte ho, ya **Export (.zip)** karke GitHub par daal sakte ho.\n- **Custom AI coding** ke liye upar **Agent Demo** badge par click karke apni free **Gemini API key** add kar do!`
          : `Built **${tpl.label}** and loaded it in **Live Preview**.\n\n- Files created: ${entries.map(([f]) => `\`${f}\``).join(", ")}\n- Edit any file in **Editor**, inspect changes in **Diffs**, or download the project as a \`.zip\`.\n- Tip: Click the **Agent Demo** badge in the top bar to connect your own **Gemini** or **OpenAI-compatible** API key for custom multi-file generation.`
      };
    }

    // Small patch demo: change accent/heading/greeting
    if (/color|theme|blue|green|purple|red|pink|cyan|rang/i.test(userText) && state.files["style.css"]) {
      const color = /green|hara/i.test(userText) ? "#10b981" : /pink|gulabi/i.test(userText) ? "#ec4899" : /red|laal/i.test(userText) ? "#ef4444" : /purple|baingni/i.test(userText) ? "#8b5cf6" : "#22d3ee";
      hooks.onFocus("Patching style.css accent color...");
      await delay(300, signal);
      const updated = state.files["style.css"].replace(/--accent:\s*[^;]+;/i, `--accent: ${color};`);
      executeTool("write_file", { path: "style.css", content: updated }, hooks);
      return {
        thinking: `Patched CSS custom property --accent to ${color} in style.css.`,
        text: isHinglish
          ? `Ho gaya! Maine \`style.css\` ka accent color \`${color}\` kar diya hai. Preview refresh ho gaya!`
          : `Updated \`--accent\` in \`style.css\` to \`${color}\` and refreshed Live Preview.`
      };
    }

    // Default helpful response
    hooks.onFocus("Reading workspace context...");
    await delay(260, signal);
    const fileList = Object.keys(state.files);
    executeTool("list_files", {}, hooks);
    return {
      thinking: `Inspected ${fileList.length} files in workspace. Currently running in Built-in Demo Mode (no API key configured).`,
      text: isHinglish
        ? `Main **Gravity AI** hoon — bilkul Antigravity jaisa agentic coding workspace!\n\nAbhi main **Built-in Demo Mode** (offline) me chal raha hoon. Aap yeh turant try kar sakte ho:\n- **"Portfolio website bano"**\n- **"Glassmorphism calculator bano"**\n- **"Todo app bano"**\n- **"Neon Snake game bano"**\n- **"/plan chat app"**\n- **"Change color to green"**\n\nKisi bhi custom app, backend code, ya bug-fix ke liye top bar ke **Agent Demo** button par click karke apni **Gemini API key** add karo — phir main real multi-step tool calling ke saath kuch bhi build kar dunga!`
        : `I'm **Gravity AI**, an agentic coding IDE running right in your browser and Android app.\n\nRight now you're in **Built-in Demo Mode** (works offline with zero API key). Try:\n- **"Build a portfolio website"**\n- **"Build a glassmorphism calculator"**\n- **"Build a todo app"**\n- **"Create a neon snake game"**\n- **"/plan music player"**\n\nFor unlimited custom coding, edits, and debugging on any topic, click **Agent Demo** in the top bar and plug in your **Gemini** or **OpenAI-compatible** API key (stored locally in your browser only).`
    };
  }

  async function runAgentTurn(userText, history, hooks, signal) {
    const s = window.Gravity.state.get().settings;
    if (s.provider === "gemini" && s.geminiKey) {
      return await runGemini(userText, history, hooks, signal);
    }
    if (s.provider === "openai" && (s.openaiKey || (s.openaiBase || "").includes("localhost"))) {
      return await runOpenAI(userText, history, hooks, signal);
    }
    return await runDemoAgent(userText, hooks, signal);
  }

  window.Gravity.agent = { runAgentTurn, executeTool };
})();
