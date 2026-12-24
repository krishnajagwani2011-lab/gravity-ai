# Gravity AI — Agentic Coding Assistant & IDE

An Antigravity-inspired **agentic AI coding assistant, live code editor, preview sandbox, virtual terminal, PWA, and native Android app** — live on GitHub Pages with a downloadable Android APK.

## Live Links

- **Live Website (Desktop + Mobile PWA):** https://krishnajagwani2011-lab.github.io/gravity-ai/
- **Android App APK Download:** https://github.com/krishnajagwani2011-lab/gravity-ai/releases/latest/download/GravityAI-v1.0.0.apk
- **Releases Page:** https://github.com/krishnajagwani2011-lab/gravity-ai/releases/latest

## Features

- **3-Pane Agentic IDE Layout:**
  - **Left Rail & Sidebar:** Conversation history, Project File Explorer (create/upload/delete/download), Workspace Search, Source Control & Diffs badge, Capabilities view, and one-click `.zip` export.
  - **Center Agent Chat:** Live step checklist, collapsible reasoning traces, expandable tool call cards (`list_files`, `read_file`, `write_file`, `delete_file`, `create_artifact`) with `+added / -removed` diff pills, clickable file chips, slash commands (`/plan`, `/new`, `/preview`, `/export`, `/clear`), voice input (`en-IN`, `hi-IN`, `en-US`), optional TTS replies, and file attachments.
  - **Right Workbench:**
    - **Live Preview:** Sandboxed multi-file HTML/CSS/JS bundler with Desktop / Tablet (`768px`) / Mobile (`390px`) viewport switcher and console error capture.
    - **Code Editor:** Synchronized line numbers, syntax highlighting, multi-tabs, `Ctrl+S` save, Tab indentation, copy, and download.
    - **Virtual Terminal:** Supports `help`, `ls`, `pwd`, `cat`, `touch`, `rm`, `mv`, `cp`, `grep`, `echo`, `node <expr>`, `git status`, `git log`, `preview`, `theme`, `ai <prompt>`, and `clear`.
    - **Diffs & Artifacts:** Line-by-line unified diff cards and saved markdown plans/summaries.
- **Mobile App Experience:** Responsive bottom navigation bar (`Chat`, `Files`, `Code`, `Preview`, `Shell`).
- **Website + App (Dual Mode):**
  - Installable **PWA** (`manifest.json` + offline-first `sw.js`) for Android, iOS, Windows, macOS, and Linux.
  - Native **Android APK** (`android/`) bundling the full workspace offline with file picker, microphone permission for voice input, and dark obsidian system bars.
- **AI Modes (Zero Hardcoded Keys):**
  - **Built-in Agent Demo Mode (Offline / Free):** Works immediately out of the box in English and Hinglish — builds interactive multi-file Portfolio, Calculator, Todo App, and Snake Game demos, patches CSS themes, and creates plan artifacts.
  - **Google Gemini API (BYOK):** Enter your own Gemini API key in **Settings** (stored only in your browser's `localStorage`, sent directly via `x-goog-api-key` to `generativelanguage.googleapis.com`). Supports `gemini-3.6-flash`, `gemini-3.5-flash-lite`, and `gemini-3.1-pro-preview` with real multi-turn function calling.
  - **OpenAI-Compatible API (BYOK):** Connect OpenRouter, Groq, OpenAI, or local Ollama endpoints.

## Build the Android APK Locally

Requires Android SDK (`platforms/android-35`, `build-tools/35.0.0`) and JDK 11+:

```bash
chmod +x android/build_apk.sh
./android/build_apk.sh
```

Output: `android/build/GravityAI-v1.0.0.apk`.

## Hinglish Summary

**Gravity AI** bilkul Antigravity jaisa agentic AI coding assistant aur IDE hai jo **website**, **installable PWA**, aur **native Android APK** teeno roop me kaam karta hai. Bina API key ke bhi Built-in Demo Mode me Portfolio, Calculator, Todo App, aur Snake Game turant bana kar Live Preview me chala sakte ho, ya **Settings** me apni **Gemini API key** add karke unlimited multi-file coding kar sakte ho.

## License

MIT — see [LICENSE](LICENSE).
