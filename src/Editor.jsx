/* global React */
const { useEffect, useRef, useState: useStateE } = React;

// Hand-rolled SQL editor: textarea with overlaid highlight layer + gutter.
// Supports paste-disable, Cmd+Enter to run, tab-to-indent.
function Editor({ value, onChange, onRun, disablePaste = false, placeholder = "-- write your SQL here", minHeight = 140 }) {
  const taRef = useRef(null);
  const hlRef = useRef(null);
  const gutterRef = useRef(null);
  const onRunRef = useRef(onRun);
  useEffect(() => { onRunRef.current = onRun; }, [onRun]);

  const highlighted = window.highlightSQL ? window.highlightSQL(value || "") : (value || "");
  const lines = (value || "").split("\n").length;

  const syncScroll = () => {
    if (!taRef.current) return;
    if (hlRef.current) {
      hlRef.current.scrollTop = taRef.current.scrollTop;
      hlRef.current.scrollLeft = taRef.current.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = taRef.current.scrollTop;
    }
  };

  const handleKey = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (onRunRef.current) onRunRef.current();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = e.target;
      const s = ta.selectionStart;
      const en = ta.selectionEnd;
      const v = ta.value;
      const next = v.slice(0, s) + "  " + v.slice(en);
      onChange(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = s + 2;
      });
    }
  };

  const handlePaste = (e) => {
    if (disablePaste) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("paste-blocked"));
    }
  };

  return (
    <div className="editor-cm" style={{ minHeight, display: "flex", position: "relative", background: "#fff" }}>
      <div
        ref={gutterRef}
        className="editor-gutter"
        style={{
          width: 44,
          padding: "14px 8px",
          fontFamily: "var(--font-mono)",
          fontSize: "13.5px",
          lineHeight: 1.55,
          color: "var(--ink-muted)",
          background: "var(--bg-sunk)",
          borderRight: "1px solid var(--line)",
          textAlign: "right",
          overflow: "hidden",
          userSelect: "none",
          whiteSpace: "pre"
        }}
      >
        {Array.from({ length: Math.max(lines, 1) }, (_, i) => i + 1).join("\n")}
      </div>
      <div style={{ flex: 1, position: "relative", minHeight }}>
        <pre
          ref={hlRef}
          aria-hidden
          className="editor-hl"
          style={{
            position: "absolute", inset: 0,
            margin: 0, padding: "14px 16px",
            fontFamily: "var(--font-mono)", fontSize: "13.5px", lineHeight: 1.55,
            whiteSpace: "pre-wrap", wordBreak: "break-word",
            color: "var(--ink)",
            pointerEvents: "none",
            overflow: "hidden",
            background: "transparent"
          }}
          dangerouslySetInnerHTML={{ __html: highlighted + "\n" }}
        />
        <textarea
          ref={taRef}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKey}
          onPaste={handlePaste}
          onDrop={(e) => { if (disablePaste) e.preventDefault(); }}
          onScroll={syncScroll}
          placeholder={placeholder}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          style={{
            position: "relative",
            width: "100%",
            minHeight,
            padding: "14px 16px",
            fontFamily: "var(--font-mono)",
            fontSize: "13.5px",
            lineHeight: 1.55,
            border: "none",
            outline: "none",
            resize: "vertical",
            background: "transparent",
            color: "transparent",
            caretColor: "var(--primary)",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            zIndex: 2,
            overflow: "auto"
          }}
        />
      </div>
      <style>{`
        .editor-hl .kw { color: #0f6b54; font-weight: 600; }
        .editor-hl .fn { color: #8a5a00; }
        .editor-hl .str { color: #a94c8a; }
        .editor-hl .num { color: #2f5bbf; }
        .editor-hl .cmt { color: #8a8f87; font-style: italic; }
      `}</style>
    </div>
  );
}

function EditorShell({ children, title = "query.sql", paste = "paste disabled", footer }) {
  return (
    <div className="editor-shell">
      <div className="editor-header">
        <div className="editor-header__dots"><i/><i/><i/></div>
        <div className="editor-header__title">{title}</div>
        {paste && <div className="editor-header__badge">{paste}</div>}
      </div>
      {children}
      {footer}
    </div>
  );
}

window.Editor = Editor;
window.EditorShell = EditorShell;

// Notify boot that "CM" is ready (we don't actually need it anymore, but App waits for cm-ready)
window.__CM = { ready: true };
window.dispatchEvent(new Event('cm-ready'));
