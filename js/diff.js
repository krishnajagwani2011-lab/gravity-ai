(function () {
  window.Gravity = window.Gravity || {};

  function computeDiff(oldText, newText) {
    const a = oldText == null ? [] : String(oldText).split("\n");
    const b = newText == null ? [] : String(newText).split("\n");

    // Guard very large files with simple prefix/suffix diff to keep UI fast
    if (a.length * b.length > 90000) {
      let added = 0;
      let removed = 0;
      const lines = [];
      let start = 0;
      while (start < a.length && start < b.length && a[start] === b[start]) start++;
      let endA = a.length - 1;
      let endB = b.length - 1;
      while (endA >= start && endB >= start && a[endA] === b[endB]) {
        endA--;
        endB--;
      }
      for (let i = Math.max(0, start - 2); i < start; i++) {
        lines.push({ type: "ctx", text: a[i] });
      }
      for (let i = start; i <= endA; i++) {
        lines.push({ type: "del", text: a[i] });
        removed++;
      }
      for (let i = start; i <= endB; i++) {
        lines.push({ type: "add", text: b[i] });
        added++;
      }
      for (let i = endA + 1; i < Math.min(a.length, endA + 3); i++) {
        lines.push({ type: "ctx", text: a[i] });
      }
      return { added, removed, lines };
    }

    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
        else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }

    const lines = [];
    let i = 0;
    let j = 0;
    let added = 0;
    let removed = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        lines.push({ type: "ctx", text: a[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        lines.push({ type: "del", text: a[i] });
        removed++;
        i++;
      } else {
        lines.push({ type: "add", text: b[j] });
        added++;
        j++;
      }
    }
    while (i < m) {
      lines.push({ type: "del", text: a[i++] });
      removed++;
    }
    while (j < n) {
      lines.push({ type: "add", text: b[j++] });
      added++;
    }
    return { added, removed, lines };
  }

  function getChangedFiles(baseFiles, currentFiles) {
    const names = new Set([...Object.keys(baseFiles || {}), ...Object.keys(currentFiles || {})]);
    const changes = [];
    for (const name of [...names].sort()) {
      const oldVal = baseFiles?.[name];
      const newVal = currentFiles?.[name];
      if (oldVal === newVal) continue;
      const status = oldVal === undefined ? "added" : newVal === undefined ? "deleted" : "modified";
      const diff = computeDiff(oldVal, newVal);
      changes.push({ name, status, ...diff });
    }
    return changes;
  }

  window.Gravity.diff = { computeDiff, getChangedFiles };
})();
