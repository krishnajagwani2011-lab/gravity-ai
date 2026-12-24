(function () {
  window.Gravity = window.Gravity || {};

  const history = [];
  let histIdx = -1;

  function println(text, cls = "") {
    const out = document.getElementById("terminalOutput");
    if (!out) return;
    const div = document.createElement("div");
    div.className = "term-line" + (cls ? ` ${cls}` : "");
    div.textContent = text;
    out.appendChild(div);
    out.scrollTop = out.scrollHeight;
  }

  function runCommand(raw) {
    const cmdLine = String(raw || "").trim();
    if (!cmdLine) return;
    history.push(cmdLine);
    histIdx = history.length;
    println(`gravity@workspace:~$ ${cmdLine}`, "cmd");

    const state = window.Gravity.state.get();
    const parts = cmdLine.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const cmd = parts[0];
    const args = parts.slice(1).map((a) => a.replace(/^["']|["']$/g, ""));

    switch (cmd) {
      case "help":
        println([
          "Gravity AI Virtual Shell Commands:",
          "  ls                   List workspace files",
          "  pwd                  Print workspace path",
          "  cat <file>           Display file content",
          "  touch <file>         Create an empty file",
          "  rm <file>            Delete a file",
          "  mv <old> <new>       Rename a file",
          "  cp <src> <dst>       Copy a file",
          "  grep <text>          Search text across files",
          "  echo <text>          Print text",
          "  node <expr>          Evaluate JavaScript expression",
          "  git status           Show modified/added files",
          "  git log              Show commit snapshots",
          "  preview              Refresh & open Live Preview",
          "  theme <dark|light>   Switch color scheme",
          "  ai <prompt>          Send prompt to Gravity AI Agent",
          "  clear                Clear terminal"
        ].join("\n"), "dim");
        break;
      case "ls":
        println(Object.keys(state.files).sort().join("   ") || "(empty)");
        break;
      case "pwd":
        println(`/workspace/${state.workspaceName}`);
        break;
      case "cat":
        if (!args[0]) return println("Usage: cat <file>", "err");
        if (state.files[args[0]] === undefined) return println(`cat: ${args[0]}: No such file`, "err");
        println(state.files[args[0]]);
        break;
      case "touch":
        if (!args[0]) return println("Usage: touch <file>", "err");
        state.files[args[0]] = state.files[args[0]] ?? "";
        window.Gravity.state.save();
        window.Gravity.ui?.renderFiles();
        window.Gravity.ui?.renderChanges();
        println(`Created ${args[0]}`, "ok");
        break;
      case "rm":
        if (!args[0] || state.files[args[0]] === undefined) return println(`rm: cannot remove '${args[0] || ""}'`, "err");
        delete state.files[args[0]];
        window.Gravity.state.save();
        window.Gravity.ui?.renderFiles();
        window.Gravity.ui?.renderChanges();
        window.Gravity.editor.renderTabs();
        println(`Removed ${args[0]}`, "ok");
        break;
      case "mv":
        if (!args[0] || !args[1] || state.files[args[0]] === undefined) return println("Usage: mv <old> <new>", "err");
        state.files[args[1]] = state.files[args[0]];
        delete state.files[args[0]];
        window.Gravity.state.save();
        window.Gravity.ui?.renderFiles();
        window.Gravity.ui?.renderChanges();
        println(`Moved ${args[0]} -> ${args[1]}`, "ok");
        break;
      case "cp":
        if (!args[0] || !args[1] || state.files[args[0]] === undefined) return println("Usage: cp <src> <dst>", "err");
        state.files[args[1]] = state.files[args[0]];
        window.Gravity.state.save();
        window.Gravity.ui?.renderFiles();
        window.Gravity.ui?.renderChanges();
        println(`Copied ${args[0]} -> ${args[1]}`, "ok");
        break;
      case "grep": {
        const q = args.join(" ").toLowerCase();
        if (!q) return println("Usage: grep <pattern>", "err");
        let hits = 0;
        Object.entries(state.files).forEach(([file, content]) => {
          content.split("\n").forEach((line, idx) => {
            if (line.toLowerCase().includes(q)) {
              println(`${file}:${idx + 1}: ${line.trim()}`);
              hits++;
            }
          });
        });
        if (!hits) println("(no matches)", "dim");
        break;
      }
      case "echo":
        println(args.join(" "));
        break;
      case "node":
      case "js": {
        const expr = cmdLine.replace(/^(node|js)\s*/, "");
        if (!expr) return println("Usage: node <js expression>", "err");
        try {
          const result = Function(`"use strict"; return (${expr});`)();
          println(String(result), "ok");
        } catch (err) {
          println(String(err), "err");
        }
        break;
      }
      case "git":
        if (args[0] === "status") {
          const ch = window.Gravity.diff.getChangedFiles(state.baseFiles, state.files);
          if (!ch.length) println("nothing to commit, working tree clean", "ok");
          else ch.forEach((c) => println(`  ${c.status.padEnd(9)} ${c.name} (+${c.added} -${c.removed})`));
        } else if (args[0] === "log") {
          state.commits.slice().reverse().forEach((c) => {
            println(`${c.id.slice(-7)}  ${new Date(c.timestamp).toLocaleString()}  ${c.message}`);
          });
        } else {
          println("Supported git subcommands: status, log", "dim");
        }
        break;
      case "preview":
        window.Gravity.preview.refresh();
        window.Gravity.ui?.switchWorkbench("preview");
        println("Live preview refreshed.", "ok");
        break;
      case "theme":
        if (args[0] === "light" || args[0] === "dark" || args[0] === "system") {
          state.settings.theme = args[0];
          window.Gravity.state.applyTheme(args[0]);
          window.Gravity.state.save();
          println(`Theme switched to ${args[0]}`, "ok");
        } else {
          println("Usage: theme <dark|light|system>", "err");
        }
        break;
      case "ai": {
        const prompt = cmdLine.replace(/^ai\s*/, "");
        if (!prompt) return println("Usage: ai <prompt>", "err");
        println(`Dispatching to Gravity AI: "${prompt}"`, "ok");
        window.Gravity.ui?.sendPrompt(prompt);
        break;
      }
      case "clear":
        document.getElementById("terminalOutput")?.replaceChildren();
        break;
      default:
        println(`Command not found: ${cmd}. Type 'help' for available commands.`, "err");
    }
  }

  function init() {
    const form = document.getElementById("terminalForm");
    const input = document.getElementById("terminalInput");
    if (!form || !input) return;

    println("Gravity AI Shell v1.0.0 — type 'help' to list commands.", "dim");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = "";
      runCommand(val);
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (histIdx > 0) {
          histIdx -= 1;
          input.value = history[histIdx];
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (histIdx < history.length - 1) {
          histIdx += 1;
          input.value = history[histIdx];
        } else {
          histIdx = history.length;
          input.value = "";
        }
      }
    });
  }

  window.Gravity.terminal = { init, println, runCommand };
})();
