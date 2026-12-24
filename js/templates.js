(function () {
  window.Gravity = window.Gravity || {};

  const TEMPLATES = {
    portfolio: {
      name: "portfolio-site",
      label: "Modern Developer Portfolio",
      match: /portfolio|profile|resume|cv|bio|landing|agency/i,
      plan: [
        "Design responsive dark portfolio layout",
        "Write semantic index.html & theme styles",
        "Add interactive project filters & contact form",
        "Verify live preview"
      ],
      files: {
        "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Developer Portfolio</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <header class="nav">
    <div class="logo">DEV<span>.IO</span></div>
    <nav>
      <a href="#work">Projects</a>
      <a href="#skills">Skills</a>
      <a href="#contact">Contact</a>
    </nav>
  </header>
  <main>
    <section class="hero">
      <div class="pill">Available for Freelance &amp; Full-Time</div>
      <h1>Building fast web &amp; mobile <span>AI products.</span></h1>
      <p>Full-stack developer crafting clean interfaces, Android apps, and intelligent automation tools.</p>
      <div class="cta-row">
        <a href="#work" class="btn primary">View Work</a>
        <a href="#contact" class="btn ghost">Get in Touch</a>
      </div>
    </section>
    <section id="work" class="section">
      <div class="sec-head">
        <h2>Featured Projects</h2>
        <div class="filters">
          <button class="filter active" data-cat="all">All</button>
          <button class="filter" data-cat="web">Web</button>
          <button class="filter" data-cat="app">App</button>
          <button class="filter" data-cat="ai">AI</button>
        </div>
      </div>
      <div id="projectGrid" class="grid"></div>
    </section>
    <section id="skills" class="section">
      <h2>Core Stack</h2>
      <div class="chips">
        <span>JavaScript</span><span>TypeScript</span><span>React</span><span>Android / Kotlin</span><span>Node.js</span><span>Python</span><span>Gemini API</span><span>Tailwind CSS</span>
      </div>
    </section>
    <section id="contact" class="section">
      <div class="contact-card">
        <h2>Let's build something great</h2>
        <form id="contactForm">
          <input type="text" placeholder="Your name" required />
          <input type="email" placeholder="Email address" required />
          <textarea rows="3" placeholder="Tell me about your project..." required></textarea>
          <button class="btn primary" type="submit">Send Message</button>
        </form>
        <p id="formMsg" class="msg"></p>
      </div>
    </section>
  </main>
  <script src="app.js"></script>
</body>
</html>`,
        "style.css": `:root {
  color-scheme: dark;
  --bg: #080b12;
  --card: #111726;
  --border: #1f2a40;
  --accent: #6366f1;
  --cyan: #22d3ee;
  --text: #eef2f9;
  --muted: #94a3b8;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); }
.nav { position: sticky; top: 0; z-index: 5; display: flex; justify-content: space-between; align-items: center; padding: 14px 6vw; background: rgba(8,11,18,0.85); backdrop-filter: blur(10px); border-bottom: 1px solid var(--border); }
.logo { font-weight: 800; letter-spacing: 0.04em; }
.logo span { color: var(--cyan); }
.nav nav { display: flex; gap: 18px; }
.nav a { color: var(--muted); text-decoration: none; font-size: 14px; }
.nav a:hover { color: var(--text); }
main { padding: 0 6vw 60px; max-width: 1080px; margin: 0 auto; }
.hero { padding: 72px 0 48px; text-align: center; }
.pill { display: inline-block; padding: 5px 12px; border-radius: 999px; font-size: 12px; background: rgba(34,211,238,0.12); color: var(--cyan); border: 1px solid rgba(34,211,238,0.3); margin-bottom: 18px; }
h1 { font-size: clamp(32px, 5vw, 54px); margin: 0 0 14px; line-height: 1.08; letter-spacing: -0.03em; }
h1 span { background: linear-gradient(120deg, #818cf8, #22d3ee); -webkit-background-clip: text; color: transparent; }
.hero p { max-width: 560px; margin: 0 auto 26px; color: var(--muted); font-size: 16px; }
.cta-row { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; }
.btn { padding: 11px 20px; border-radius: 10px; font-weight: 600; font-size: 14px; text-decoration: none; border: none; cursor: pointer; }
.btn.primary { background: linear-gradient(135deg, #4f46e5, #06b6d4); color: #fff; }
.btn.ghost { background: var(--card); color: var(--text); border: 1px solid var(--border); }
.section { margin-top: 52px; }
.sec-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
.filters { display: flex; gap: 6px; }
.filter { padding: 6px 12px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--muted); cursor: pointer; font-size: 12.5px; }
.filter.active { border-color: var(--accent); color: #fff; background: rgba(99,102,241,0.2); }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; }
.proj { padding: 18px; background: var(--card); border: 1px solid var(--border); border-radius: 14px; }
.proj .tag { display: inline-block; font-size: 11px; color: var(--cyan); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 8px; }
.proj h3 { margin: 0 0 6px; font-size: 17px; }
.proj p { margin: 0; color: var(--muted); font-size: 13.5px; line-height: 1.5; }
.chips { display: flex; flex-wrap: wrap; gap: 10px; }
.chips span { padding: 8px 14px; background: var(--card); border: 1px solid var(--border); border-radius: 10px; font-size: 13px; }
.contact-card { padding: 28px; background: var(--card); border: 1px solid var(--border); border-radius: 16px; max-width: 560px; margin: 0 auto; }
form { display: flex; flex-direction: column; gap: 12px; }
input, textarea { padding: 11px 12px; border-radius: 10px; border: 1px solid var(--border); background: #0a0f1a; color: var(--text); font: inherit; }
.msg { color: #34d399; font-size: 13px; margin: 12px 0 0; min-height: 18px; }`,
        "app.js": `const projects = [
  { title: "Gravity AI IDE", cat: "ai", desc: "Agentic coding workspace with live preview, shell, and Android APK." },
  { title: "InvoiceMint Pro", cat: "web", desc: "Fast GST invoice & UPI QR generator for freelancers." },
  { title: "Voice Assistant", cat: "app", desc: "Hands-free Kotlin Android assistant powered by Gemini." },
  { title: "OrbitRush Arcade", cat: "web", desc: "High-FPS neon reflex game built with HTML5 Canvas." }
];
const grid = document.getElementById("projectGrid");
function render(cat) {
  grid.innerHTML = "";
  projects.filter((p) => cat === "all" || p.cat === cat).forEach((p) => {
    const el = document.createElement("article");
    el.className = "proj";
    el.innerHTML = \`<span class="tag">\${p.cat}</span><h3>\${p.title}</h3><p>\${p.desc}</p>\`;
    grid.appendChild(el);
  });
}
render("all");
document.querySelectorAll(".filter").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    render(btn.dataset.cat);
  });
});
document.getElementById("contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  document.getElementById("formMsg").textContent = "Message received! (Demo form)";
  e.target.reset();
});`
      }
    },

    calculator: {
      name: "glass-calculator",
      label: "Glassmorphism Calculator",
      match: /calc|calculator|math|hisab/i,
      plan: [
        "Build responsive calculator grid UI",
        "Add keyboard + touch input handler",
        "Implement safe arithmetic evaluator with history",
        "Verify layout in Live Preview"
      ],
      files: {
        "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Gravity Calculator</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="calc">
    <div class="display">
      <div id="expr" class="expr">0</div>
      <div id="result" class="result">0</div>
    </div>
    <div class="keys">
      <button class="fn" data-val="C">AC</button>
      <button class="fn" data-val="BS">⌫</button>
      <button class="fn" data-val="%">%</button>
      <button class="op" data-val="/">÷</button>
      <button data-val="7">7</button>
      <button data-val="8">8</button>
      <button data-val="9">9</button>
      <button class="op" data-val="*">×</button>
      <button data-val="4">4</button>
      <button data-val="5">5</button>
      <button data-val="6">6</button>
      <button class="op" data-val="-">−</button>
      <button data-val="1">1</button>
      <button data-val="2">2</button>
      <button data-val="3">3</button>
      <button class="op" data-val="+">+</button>
      <button class="wide" data-val="0">0</button>
      <button data-val=".">.</button>
      <button class="eq" data-val="=">=</button>
    </div>
    <div class="hist-wrap">
      <div class="hist-head">History</div>
      <div id="history" class="history"></div>
    </div>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
        "style.css": `:root { color-scheme: dark; }
* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 16px;
  font-family: system-ui, -apple-system, sans-serif;
  background: radial-gradient(circle at top left, rgba(99,102,241,0.3), transparent 45%),
              radial-gradient(circle at bottom right, rgba(34,211,238,0.22), transparent 45%),
              #090c14;
  color: #f1f5f9;
}
.calc {
  width: min(350px, 100%);
  padding: 18px;
  border-radius: 24px;
  background: rgba(17, 24, 39, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.2);
  backdrop-filter: blur(18px);
  box-shadow: 0 24px 64px rgba(0,0,0,0.55);
}
.display { padding: 14px 12px 18px; text-align: right; }
.expr { min-height: 22px; font-size: 15px; color: #94a3b8; word-break: break-all; }
.result { font-size: 40px; font-weight: 700; letter-spacing: -0.02em; word-break: break-all; }
.keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
button {
  height: 58px;
  border-radius: 16px;
  border: 1px solid rgba(255,255,255,0.06);
  background: rgba(30, 41, 59, 0.85);
  color: #f8fafc;
  font-size: 20px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.08s, background 0.14s;
}
button:active { transform: scale(0.95); }
button:hover { background: rgba(51, 65, 85, 0.9); }
.fn { color: #94a3b8; background: rgba(15, 23, 42, 0.85); }
.op { color: #22d3ee; background: rgba(34, 211, 238, 0.12); }
.eq { background: linear-gradient(135deg, #4f46e5, #06b6d4); border: none; }
.wide { grid-column: span 2; }
.hist-wrap { margin-top: 14px; border-top: 1px solid rgba(148,163,184,0.16); padding-top: 10px; }
.hist-head { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin-bottom: 6px; }
.history { max-height: 92px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; color: #cbd5e1; }`,
        "app.js": `let expr = "";
const exprEl = document.getElementById("expr");
const resEl = document.getElementById("result");
const histEl = document.getElementById("history");

function safeEval(input) {
  const cleaned = input.replace(/%/g, "/100");
  if (!/^[0-9+\\-*/().\\s]+$/.test(cleaned)) throw new Error("Invalid");
  const out = Function("return (" + cleaned + ")")();
  if (!Number.isFinite(out)) throw new Error("Math error");
  return Math.round(out * 1e10) / 1e10;
}

function press(val) {
  if (val === "C") {
    expr = "";
    exprEl.textContent = "0";
    resEl.textContent = "0";
    return;
  }
  if (val === "BS") {
    expr = expr.slice(0, -1);
    exprEl.textContent = expr || "0";
    return;
  }
  if (val === "=") {
    if (!expr) return;
    try {
      const out = safeEval(expr);
      const row = document.createElement("div");
      row.textContent = \`\${expr} = \${out}\`;
      histEl.prepend(row);
      resEl.textContent = out;
      expr = String(out);
    } catch {
      resEl.textContent = "Error";
    }
    return;
  }
  expr += val;
  exprEl.textContent = expr;
}

document.querySelectorAll("button[data-val]").forEach((btn) => {
  btn.addEventListener("click", () => press(btn.dataset.val));
});
window.addEventListener("keydown", (e) => {
  if (/^[0-9+\\-*/.%()]$/.test(e.key)) press(e.key);
  else if (e.key === "Enter") press("=");
  else if (e.key === "Backspace") press("BS");
  else if (e.key === "Escape") press("C");
});`
      }
    },

    todo: {
      name: "task-flow",
      label: "Task Manager & Todo App",
      match: /todo|task|checklist|notes|planner|list/i,
      plan: [
        "Design clean task manager interface",
        "Add filters (All, Active, Completed) & progress bar",
        "Persist tasks in localStorage",
        "Test interactive controls in Preview"
      ],
      files: {
        "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TaskFlow</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <main class="shell">
    <header>
      <h1>Task<span>Flow</span></h1>
      <div id="stats" class="stats">0/0 done</div>
    </header>
    <div class="progress"><div id="bar"></div></div>
    <form id="addForm" class="add-row">
      <input id="taskInput" type="text" placeholder="Add a new task..." required />
      <select id="priority">
        <option value="high">High</option>
        <option value="med" selected>Med</option>
        <option value="low">Low</option>
      </select>
      <button type="submit">Add</button>
    </form>
    <div class="filters">
      <button data-f="all" class="active">All</button>
      <button data-f="active">Active</button>
      <button data-f="done">Done</button>
      <button id="clearDone" class="right">Clear done</button>
    </div>
    <ul id="list" class="list"></ul>
  </main>
  <script src="app.js"></script>
</body>
</html>`,
        "style.css": `:root { color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; padding: 24px 14px; font-family: system-ui, -apple-system, sans-serif; background: #0a0d14; color: #eef2f9; display: flex; justify-content: center; }
.shell { width: min(520px, 100%); background: #111622; border: 1px solid #202a3d; border-radius: 18px; padding: 22px; height: fit-content; box-shadow: 0 24px 60px rgba(0,0,0,0.4); }
header { display: flex; justify-content: space-between; align-items: center; }
h1 { margin: 0; font-size: 24px; }
h1 span { color: #22d3ee; }
.stats { font-size: 13px; color: #94a3b8; }
.progress { height: 6px; background: #1d2536; border-radius: 999px; overflow: hidden; margin: 12px 0 18px; }
#bar { height: 100%; width: 0%; background: linear-gradient(90deg, #6366f1, #22d3ee); transition: width 0.25s; }
.add-row { display: flex; gap: 8px; }
.add-row input { flex: 1; padding: 10px 12px; border-radius: 10px; border: 1px solid #273249; background: #0a0e17; color: #fff; }
.add-row select { padding: 0 8px; border-radius: 10px; border: 1px solid #273249; background: #0a0e17; color: #cbd5e1; }
.add-row button { padding: 0 16px; border: none; border-radius: 10px; background: #6366f1; color: #fff; font-weight: 600; cursor: pointer; }
.filters { display: flex; gap: 6px; margin: 14px 0; flex-wrap: wrap; }
.filters button { padding: 5px 11px; border-radius: 999px; border: 1px solid #263147; background: #0e131e; color: #94a3b8; font-size: 12px; cursor: pointer; }
.filters button.active { background: rgba(99,102,241,0.2); border-color: #6366f1; color: #fff; }
.filters .right { margin-left: auto; }
.list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
.item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: #0d121d; border: 1px solid #1e273a; }
.item.done span.text { text-decoration: line-through; color: #64748b; }
.text { flex: 1; font-size: 14px; }
.prio { font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 2px 7px; border-radius: 999px; }
.prio.high { background: rgba(248,113,113,0.16); color: #f87171; }
.prio.med { background: rgba(251,191,36,0.16); color: #fbbf24; }
.prio.low { background: rgba(52,211,153,0.16); color: #34d399; }
.del { border: none; background: none; color: #64748b; cursor: pointer; font-size: 16px; }
.del:hover { color: #f87171; }`,
        "app.js": `const KEY = "taskflow_demo_v1";
let filter = "all";
let tasks = JSON.parse(localStorage.getItem(KEY) || "null") || [
  { id: 1, text: "Test Gravity AI live preview", prio: "high", done: true },
  { id: 2, text: "Customize theme colors", prio: "med", done: false },
  { id: 3, text: "Deploy website to GitHub Pages", prio: "high", done: false }
];
const list = document.getElementById("list");
const bar = document.getElementById("bar");
const stats = document.getElementById("stats");
function save() { localStorage.setItem(KEY, JSON.stringify(tasks)); }
function render() {
  const doneCount = tasks.filter((t) => t.done).length;
  stats.textContent = \`\${doneCount}/\${tasks.length} done\`;
  bar.style.width = tasks.length ? \`\${(doneCount / tasks.length) * 100}%\` : "0%";
  list.innerHTML = "";
  tasks
    .filter((t) => filter === "all" || (filter === "done" ? t.done : !t.done))
    .forEach((t) => {
      const li = document.createElement("li");
      li.className = "item" + (t.done ? " done" : "");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = t.done;
      cb.onchange = () => { t.done = cb.checked; save(); render(); };
      const text = document.createElement("span");
      text.className = "text";
      text.textContent = t.text;
      const prio = document.createElement("span");
      prio.className = "prio " + t.prio;
      prio.textContent = t.prio;
      const del = document.createElement("button");
      del.className = "del";
      del.textContent = "×";
      del.onclick = () => { tasks = tasks.filter((x) => x.id !== t.id); save(); render(); };
      li.append(cb, text, prio, del);
      list.appendChild(li);
    });
}
document.getElementById("addForm").onsubmit = (e) => {
  e.preventDefault();
  const inp = document.getElementById("taskInput");
  const text = inp.value.trim();
  if (!text) return;
  tasks.unshift({ id: Date.now(), text, prio: document.getElementById("priority").value, done: false });
  inp.value = "";
  save();
  render();
};
document.querySelectorAll(".filters button[data-f]").forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll(".filters button[data-f]").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    filter = b.dataset.f;
    render();
  };
});
document.getElementById("clearDone").onclick = () => {
  tasks = tasks.filter((t) => !t.done);
  save();
  render();
};
render();`
      }
    },

    snake: {
      name: "neon-snake",
      label: "Neon Snake Arcade Game",
      match: /snake|game|arcade|khel/i,
      plan: [
        "Set up responsive HTML5 Canvas stage",
        "Write game loop with collision & score logic",
        "Add keyboard + mobile touch swipe/D-pad controls",
        "Run live gameplay preview"
      ],
      files: {
        "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Neon Snake</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="wrap">
    <div class="hud">
      <div>Score: <strong id="score">0</strong></div>
      <div>Best: <strong id="best">0</strong></div>
      <button id="restart">Restart</button>
    </div>
    <canvas id="game" width="360" height="360"></canvas>
    <div class="dpad">
      <button data-dir="up">▲</button>
      <div class="mid">
        <button data-dir="left">◀</button>
        <button data-dir="down">▼</button>
        <button data-dir="right">▶</button>
      </div>
    </div>
    <p id="hint">Use Arrow keys or D-pad to play</p>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
        "style.css": `:root { color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #070a11; color: #eef2f9; font-family: system-ui, sans-serif; padding: 14px; }
.wrap { display: flex; flex-direction: column; align-items: center; gap: 12px; width: min(390px, 100%); }
.hud { width: 100%; display: flex; justify-content: space-between; align-items: center; background: #101624; border: 1px solid #1e2a40; border-radius: 12px; padding: 10px 14px; }
.hud button { border: none; background: #6366f1; color: #fff; padding: 6px 12px; border-radius: 8px; font-weight: 600; cursor: pointer; }
canvas { width: 100%; max-width: 360px; aspect-ratio: 1; background: #0b101b; border: 1px solid #22d3ee55; border-radius: 14px; box-shadow: 0 0 36px rgba(34,211,238,0.12); }
.dpad { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.dpad .mid { display: flex; gap: 6px; }
.dpad button { width: 52px; height: 42px; border-radius: 10px; border: 1px solid #233049; background: #111827; color: #cbd5e1; font-size: 16px; cursor: pointer; }
.dpad button:active { background: #1e293b; }
p { margin: 0; font-size: 12.5px; color: #64748b; }`,
        "app.js": `const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const grid = 18;
const size = canvas.width / grid;
let snake, dir, food, score, loop, over = false;
let best = Number(localStorage.getItem("gravity_snake_best") || 0);
document.getElementById("best").textContent = best;

function spawnFood() {
  food = { x: Math.floor(Math.random() * grid), y: Math.floor(Math.random() * grid) };
}
function reset() {
  snake = [{ x: 9, y: 9 }, { x: 8, y: 9 }, { x: 7, y: 9 }];
  dir = { x: 1, y: 0 };
  score = 0;
  over = false;
  document.getElementById("score").textContent = 0;
  document.getElementById("hint").textContent = "Use Arrow keys or D-pad to play";
  spawnFood();
  clearInterval(loop);
  loop = setInterval(tick, 120);
}
function setDir(name) {
  if (name === "up" && dir.y === 0) dir = { x: 0, y: -1 };
  if (name === "down" && dir.y === 0) dir = { x: 0, y: 1 };
  if (name === "left" && dir.x === 0) dir = { x: -1, y: 0 };
  if (name === "right" && dir.x === 0) dir = { x: 1, y: 0 };
}
function tick() {
  if (over) return;
  const head = { x: (snake[0].x + dir.x + grid) % grid, y: (snake[0].y + dir.y + grid) % grid };
  if (snake.some((s) => s.x === head.x && s.y === head.y)) {
    over = true;
    document.getElementById("hint").textContent = "Game Over! Tap Restart to play again.";
    clearInterval(loop);
    return;
  }
  snake.unshift(head);
  if (head.x === food.x && head.y === food.y) {
    score += 10;
    document.getElementById("score").textContent = score;
    if (score > best) { best = score; localStorage.setItem("gravity_snake_best", best); document.getElementById("best").textContent = best; }
    spawnFood();
  } else snake.pop();
  draw();
}
function draw() {
  ctx.fillStyle = "#0b101b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#22d3ee";
  ctx.beginPath();
  ctx.arc(food.x * size + size / 2, food.y * size + size / 2, size * 0.36, 0, Math.PI * 2);
  ctx.fill();
  snake.forEach((s, i) => {
    ctx.fillStyle = i === 0 ? "#a5b4fc" : "#6366f1";
    ctx.fillRect(s.x * size + 2, s.y * size + 2, size - 4, size - 4);
  });
}
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" || e.key === "w") setDir("up");
  if (e.key === "ArrowDown" || e.key === "s") setDir("down");
  if (e.key === "ArrowLeft" || e.key === "a") setDir("left");
  if (e.key === "ArrowRight" || e.key === "d") setDir("right");
});
document.querySelectorAll(".dpad button").forEach((b) => b.onclick = () => setDir(b.dataset.dir));
document.getElementById("restart").onclick = reset;
reset();`
      }
    }
  };

  function matchTemplate(prompt) {
    for (const tpl of Object.values(TEMPLATES)) {
      if (tpl.match.test(prompt)) return tpl;
    }
    return null;
  }

  window.Gravity.templates = { TEMPLATES, matchTemplate };
})();
