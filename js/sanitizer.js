(function () {
  window.Gravity = window.Gravity || {};

  function appendInlineMarkdown(parent, text) {
    const tokenRe = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g;
    let lastIndex = 0;
    let match;

    while ((match = tokenRe.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const raw = match[0];
      if (raw.startsWith("`")) {
        const code = document.createElement("code");
        code.textContent = raw.slice(1, -1);
        parent.appendChild(code);
      } else if (raw.startsWith("**")) {
        const strong = document.createElement("strong");
        strong.textContent = raw.slice(2, -2);
        parent.appendChild(strong);
      } else if (raw.startsWith("*")) {
        const em = document.createElement("em");
        em.textContent = raw.slice(1, -1);
        parent.appendChild(em);
      } else if (raw.startsWith("[")) {
        const linkMatch = raw.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
        if (linkMatch) {
          const a = document.createElement("a");
          a.textContent = linkMatch[1];
          a.href = linkMatch[2];
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.style.color = "var(--accent-cyan)";
          parent.appendChild(a);
        } else {
          parent.appendChild(document.createTextNode(raw));
        }
      }
      lastIndex = tokenRe.lastIndex;
    }

    if (lastIndex < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  /**
   * Renders safe DOM nodes from Markdown without using innerHTML on untrusted text.
   * Uses only createElement + textContent (100% XSS-safe & Trusted Types clean).
   */
  function renderMarkdownToElement(container, markdown) {
    container.replaceChildren();
    const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code block
      if (line.trim().startsWith("```")) {
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        const buf = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          buf.push(lines[i]);
          i += 1;
        }
        code.textContent = buf.join("\n");
        pre.appendChild(code);
        container.appendChild(pre);
        i += 1;
        continue;
      }

      // Headings
      const heading = line.match(/^(#{1,4})\s+(.*)$/);
      if (heading) {
        const h = document.createElement("h3");
        appendInlineMarkdown(h, heading[2]);
        container.appendChild(h);
        i += 1;
        continue;
      }

      // Unordered list
      if (/^\s*[-*]\s+/.test(line)) {
        const ul = document.createElement("ul");
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          const li = document.createElement("li");
          appendInlineMarkdown(li, lines[i].replace(/^\s*[-*]\s+/, ""));
          ul.appendChild(li);
          i += 1;
        }
        container.appendChild(ul);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const ol = document.createElement("ol");
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          const li = document.createElement("li");
          appendInlineMarkdown(li, lines[i].replace(/^\s*\d+\.\s+/, ""));
          ol.appendChild(li);
          i += 1;
        }
        container.appendChild(ol);
        continue;
      }

      // Empty line
      if (!line.trim()) {
        i += 1;
        continue;
      }

      // Paragraph
      const p = document.createElement("p");
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith("```") &&
        !/^(#{1,4})\s+/.test(lines[i]) &&
        !/^\s*[-*]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i])
      ) {
        paraLines.push(lines[i]);
        i += 1;
      }
      paraLines.forEach((pl, idx) => {
        if (idx > 0) p.appendChild(document.createElement("br"));
        appendInlineMarkdown(p, pl);
      });
      container.appendChild(p);
    }
  }

  /**
   * Uses native Element.prototype.setHTML() when available for any HTML fragment preview.
   */
  function safeClear(el) {
    el.replaceChildren();
  }

  window.Gravity.md = {
    render: renderMarkdownToElement,
    clear: safeClear
  };
})();
