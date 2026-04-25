/* global React */
// Token-level SQL code diff with whitespace + case normalization.
// Returns: { match: bool, firstMismatch: {line, col, expected, got, kind}, tokens: [...] }

(function () {
  // Tokenize into: keywords, identifiers, numbers, strings, punctuation.
  // Preserve position info.
  function tokenize(src) {
    const toks = [];
    let i = 0, line = 1, col = 1;
    const n = src.length;

    const push = (type, raw, normalized, sL, sC) => {
      toks.push({ type, raw, norm: normalized, line: sL, col: sC });
    };

    while (i < n) {
      const ch = src[i];

      // whitespace (including newlines)
      if (/\s/.test(ch)) {
        if (ch === "\n") { line++; col = 1; } else { col++; }
        i++;
        continue;
      }

      // line comment
      if (ch === "-" && src[i + 1] === "-") {
        const sL = line, sC = col;
        let buf = "";
        while (i < n && src[i] !== "\n") { buf += src[i]; i++; col++; }
        push("comment", buf, "", sL, sC);
        continue;
      }

      // string literal
      if (ch === "'" || ch === '"') {
        const sL = line, sC = col, quote = ch;
        let buf = ch; i++; col++;
        while (i < n && src[i] !== quote) {
          if (src[i] === "\n") { line++; col = 1; } else { col++; }
          buf += src[i]; i++;
        }
        if (i < n) { buf += src[i]; i++; col++; }
        push("string", buf, buf, sL, sC);
        continue;
      }

      // number
      if (/[0-9]/.test(ch)) {
        const sL = line, sC = col;
        let buf = "";
        while (i < n && /[0-9.]/.test(src[i])) { buf += src[i]; i++; col++; }
        push("number", buf, buf, sL, sC);
        continue;
      }

      // word (keyword or identifier)
      if (/[A-Za-z_]/.test(ch)) {
        const sL = line, sC = col;
        let buf = "";
        while (i < n && /[A-Za-z0-9_]/.test(src[i])) { buf += src[i]; i++; col++; }
        push("word", buf, buf.toUpperCase(), sL, sC);
        continue;
      }

      // punctuation / operator
      const sL = line, sC = col;
      // 2-char operators
      const two = src.substr(i, 2);
      if (["<=", ">=", "<>", "!=", "||"].includes(two)) {
        push("op", two, two, sL, sC);
        i += 2; col += 2;
        continue;
      }
      push("op", ch, ch, sL, sC);
      i++; col++;
    }

    return toks;
  }

  // Diff two token streams (ignoring comments & whitespace, case-insensitive keywords).
  // Returns the first mismatch with line/col, or null if they match.
  function diffCode(userCode, solutionCode) {
    const uToks = tokenize(userCode).filter(t => t.type !== "comment");
    const sToks = tokenize(solutionCode).filter(t => t.type !== "comment");

    const n = Math.max(uToks.length, sToks.length);
    for (let i = 0; i < n; i++) {
      const u = uToks[i];
      const s = sToks[i];
      if (!u && s) {
        const last = uToks[uToks.length - 1];
        return {
          match: false,
          kind: "missing",
          line: last ? last.line : 1,
          col: last ? last.col + (last.raw?.length || 0) : 1,
          expected: s.raw,
          got: "(end of query)"
        };
      }
      if (u && !s) {
        return {
          match: false,
          kind: "extra",
          line: u.line,
          col: u.col,
          expected: "(nothing — query should have ended)",
          got: u.raw
        };
      }
      if (u.type !== s.type) {
        return {
          match: false,
          kind: "wrong-type",
          line: u.line,
          col: u.col,
          expected: `${s.raw} (${s.type})`,
          got: `${u.raw} (${u.type})`
        };
      }
      // For strings: match exactly (case-sensitive content)
      if (u.type === "string") {
        if (u.raw !== s.raw) {
          return { match: false, kind: "wrong-value", line: u.line, col: u.col, expected: s.raw, got: u.raw };
        }
        continue;
      }
      // For words: uppercase match (case-insensitive)
      // For numbers and ops: exact match
      if (u.norm !== s.norm) {
        return { match: false, kind: "wrong-token", line: u.line, col: u.col, expected: s.raw, got: u.raw };
      }
    }
    return { match: true };
  }

  // Produce a human sentence for a mismatch
  function explainMismatch(m) {
    if (!m || m.match) return null;
    const loc = `Line ${m.line}, col ${m.col}`;
    if (m.kind === "missing") return `${loc}: expected <code>${escapeHtml(m.expected)}</code>, but query ended early.`;
    if (m.kind === "extra") return `${loc}: didn't expect <code>${escapeHtml(m.got)}</code> here — the solution has already ended.`;
    if (m.kind === "wrong-type") return `${loc}: expected ${escapeHtml(m.expected)}, got ${escapeHtml(m.got)}.`;
    if (m.kind === "wrong-value") return `${loc}: expected string <code>${escapeHtml(m.expected)}</code>, got <code>${escapeHtml(m.got)}</code>.`;
    if (m.kind === "wrong-token") return `${loc}: expected <code>${escapeHtml(m.expected)}</code>, got <code>${escapeHtml(m.got)}</code>.`;
    return `${loc}: mismatch.`;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  window.SqlDiff = { tokenize, diffCode, explainMismatch };
})();
