/* global React */
const { useState: useStateGE, useEffect: useEffectGE, useRef: useRefGE } = React;

// Compute a simple, line-level diff that's forgiving about whitespace
function tokenizeLine(s) {
  return s.trim().replace(/\s+/g, " ").toLowerCase();
}

function normalize(sql) {
  return sql
    .replace(/--[^\n]*/g, "")
    .split(/\n+/)
    .map(l => l.trim())
    .filter(Boolean);
}

function diffLines(expected, actual) {
  const exp = normalize(expected);
  const act = normalize(actual);
  const notes = [];

  // Compare line-by-line up to min length
  const maxLen = Math.max(exp.length, act.length);
  for (let i = 0; i < maxLen; i++) {
    const e = exp[i] || null;
    const a = act[i] || null;
    if (e === null) {
      notes.push({ kind: "extra", line: i + 1, text: a, note: `Line ${i + 1}: you have an extra line that's not in the solution.` });
    } else if (a === null) {
      notes.push({ kind: "missing", line: i + 1, text: e, note: `Line ${i + 1}: missing this line.` });
    } else if (tokenizeLine(e) !== tokenizeLine(a)) {
      // Find char-level issue
      const t1 = tokenizeLine(e), t2 = tokenizeLine(a);
      let issue = "";
      if (t1.replace(/,/g, "") === t2.replace(/,/g, "")) issue = "comma issue on this line.";
      else if (t1.replace(/;/g, "") === t2.replace(/;/g, "")) issue = "semicolon issue on this line.";
      else if (t1.replace(/\s+/g, "") === t2.replace(/\s+/g, "")) issue = "spacing issue on this line.";
      else {
        // Token-level
        const ew = t1.split(" "), aw = t2.split(" ");
        const missing = ew.filter(w => !aw.includes(w));
        const extra = aw.filter(w => !ew.includes(w));
        if (missing.length) issue = `missing: ${missing.join(", ")}`;
        if (extra.length) issue += (issue ? " · " : "") + `extra: ${extra.join(", ")}`;
      }
      notes.push({ kind: "missing", line: i + 1, text: e, note: `Line ${i + 1}: ${issue || "doesn't match the solution."}` });
    }
  }
  return notes;
}

function GuidedExample({ chapter, seed, onPass, onBack }) {
  const g = chapter.guided;
  const [phase, setPhase] = useStateGE("walk"); // walk | type
  const [visibleLines, setVisibleLines] = useStateGE(0);
  const [userCode, setUserCode] = useStateGE("");
  const [result, setResult] = useStateGE(null);
  const [diffs, setDiffs] = useStateGE([]);
  const [codeMismatch, setCodeMismatch] = useStateGE(null);
  const [passed, setPassed] = useStateGE(false);
  const [pasteFlash, setPasteFlash] = useStateGE(false);
  const keystrokeRef = useRefGE(Date.now());
  const [errorStreak, setErrorStreak] = useStateGE(0);
  const [showStuck, setShowStuck] = useStateGE(false);
  const [showLearn, setShowLearn] = useStateGE(false);
  const [resolvedExpected, setResolvedExpected] = useStateGE(g.expected);

  // If the chapter ships expected.rows empty, resolve it by running the canonical solution.
  useEffectGE(() => {
    if (g.expected.rows && g.expected.rows.length > 0) {
      setResolvedExpected(g.expected);
      return;
    }
    let cancelled = false;
    (async () => {
      const r = await window.SqlEngine.runQuery(g.solution, seed);
      if (!cancelled && r.ok) {
        setResolvedExpected({ cols: r.cols, rows: r.rows });
      }
    })();
    return () => { cancelled = true; };
  }, [g, seed]);

  useEffectGE(() => {
    if (phase !== "walk") return;
    if (visibleLines >= g.lines.length) return;
    const t = setTimeout(() => setVisibleLines(v => v + 1), visibleLines === 0 ? 300 : 1100);
    return () => clearTimeout(t);
  }, [phase, visibleLines, g.lines.length]);

  useEffectGE(() => {
    const on = () => { setPasteFlash(true); setTimeout(() => setPasteFlash(false), 1800); };
    window.addEventListener("paste-blocked", on);
    return () => window.removeEventListener("paste-blocked", on);
  }, []);

  const handleChange = (v) => {
    setUserCode(v);
    keystrokeRef.current = Date.now();
  };

  const run = async () => {
    const r = await window.SqlEngine.runQuery(userCode, seed);
    setResult(r);
    if (!r.ok) {
      setErrorStreak(s => s + 1);
      setDiffs([]);
      setCodeMismatch(null);
      return;
    }
    // Token-level code diff vs solution
    const cm = window.SqlDiff ? window.SqlDiff.diffCode(userCode, g.solution) : { match: true };
    setCodeMismatch(cm.match ? null : cm);

    const expectedNorm = JSON.stringify((resolvedExpected.rows || []).map(r => r.map(String)).sort());
    const actualNorm = JSON.stringify(r.rows.map(row => row.map(String)).sort());
    if (expectedNorm === actualNorm && r.cols.length === resolvedExpected.cols.length) {
      setPassed(true);
      setDiffs([]);
      setCodeMismatch(null);
      setErrorStreak(0);
    } else {
      // Still offer line diffs
      setDiffs(diffLines(g.solution, userCode));
      setErrorStreak(s => s + 1);
    }
  };

  return (
    <div>
      <div className="kicker">Chapter {chapter.id} · Guided Example</div>
      <h1 style={{ marginTop: 4, marginBottom: 20 }}>Watch me solve one</h1>

      <div className="problem-card">
        <div className="problem-card__scenario">{g.scenario}</div>
        <div className="problem-card__body">
          <p dangerouslySetInnerHTML={{ __html: g.story }} />
          <p><strong>The ask:</strong> <span dangerouslySetInnerHTML={{ __html: g.question }} /></p>
        </div>
        <div className="table-spec">
          <strong>{g.tables[0].name}</strong> {g.tables[0].schema}
        </div>
        <div className="expected-label">Sample rows</div>
        <table className="sample-table">
          <thead><tr>{g.sample.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
          <tbody>{g.sample.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{String(v)}</td>)}</tr>)}</tbody>
        </table>
      </div>

      {phase === "walk" && (
        <>
          <div className="section-title" style={{ margin: "24px 0 12px" }}>Line-by-line</div>
          <div>
            {g.lines.slice(0, visibleLines).map((ln, i) => (
              <div className={`guided-row guided-row--visible`} key={i}>
                <div className="guided-row__code" dangerouslySetInnerHTML={{ __html: window.highlightSQL(ln.code) }} />
                <div className="guided-row__bubble" dangerouslySetInnerHTML={{ __html: ln.teach }} />
              </div>
            ))}
          </div>
          {visibleLines >= g.lines.length && (
            <div style={{ marginTop: 20 }}>
              <div className="expected-label">Expected output{resolvedExpected.rows.length > 8 ? ` · first 8 of ${resolvedExpected.rows.length}` : ""}</div>
              <table className="sample-table">
                <thead><tr>{resolvedExpected.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
                <tbody>{resolvedExpected.rows.slice(0, 8).map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{String(v)}</td>)}</tr>)}</tbody>
              </table>
              <div className="step-foot">
                <button className="btn btn--ghost" onClick={onBack}>← Back to concept</button>
                <button className="btn btn--primary btn--lg" onClick={() => setPhase("type")}>
                  Now type it out yourself (no paste) →
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {phase === "type" && (
        <>
          <div className="tutor-bubble">
            <div className="tutor-bubble__avatar">T</div>
            <div className="tutor-bubble__body">
              <div className="tutor-bubble__step">Type-along · paste disabled</div>
              Type the whole query out by hand. Muscle memory from this step is what gets you through interviews. Run with <span className="kbd">Cmd ⏎</span> when you're ready.
            </div>
          </div>

          <window.EditorShell title="guided.sql" paste="paste off" footer={
            <div className="editor-footer">
              <div className="editor-footer__hint">
                {result && result.ok && !passed && "Query ran — but the result doesn't match yet."}
                {!result && "Press Cmd/Ctrl ⏎ to run."}
              </div>
              <button className="btn btn--ghost btn--sm" onClick={() => setShowLearn(true)}>Show answer</button>
              <button className="btn btn--primary" onClick={run}>Run query</button>
            </div>
          }>
            <window.Editor
              value={userCode}
              onChange={handleChange}
              onRun={run}
              disablePaste={true}
              placeholder="-- type the solution here, line by line"
              minHeight={120}
            />
          </window.EditorShell>

          {result && !result.ok && <div style={{ marginTop: 14 }}><window.ResultTable result={result} /></div>}
          {result && result.ok && !passed && (
            <div style={{ marginTop: 14 }}>
              {codeMismatch && (
                <div className="code-diff">
                  <div className="code-diff__head">
                    <span className="code-diff__pill">Code mismatch</span>
                    <span
                      className="code-diff__msg"
                      dangerouslySetInnerHTML={{ __html: window.SqlDiff.explainMismatch(codeMismatch) }}
                    />
                  </div>
                  <div className="code-diff__hint">Your query ran — but it's not quite the solution. Fix the line above, or click <strong>Show answer</strong>.</div>
                </div>
              )}
              <div className="result-block__head">Your result</div>
              <window.ResultTable result={result} limit={6} />
              <window.ResultDiff
                actual={result}
                expected={resolvedExpected}
                hint="Compare your output to the <em>Expected output</em> table above — same columns, same values, same row count."
              />
            </div>
          )}

          {passed && (
            <div style={{ marginTop: 16 }}>
              <div className="success-box">
                <div className="success-box__icon">✓</div>
                <div>
                  <div className="success-box__title">Nice — you typed it out cleanly.</div>
                  <div className="success-box__sub">The muscle-memory rep is where this sticks. On to practice.</div>
                </div>
              </div>
              <div className="step-foot">
                <button className="btn btn--ghost" onClick={() => { setPhase("walk"); setVisibleLines(g.lines.length); setUserCode(""); setResult(null); setPassed(false); }}>Re-watch walkthrough</button>
                <button className="btn btn--primary btn--lg" onClick={onPass}>Start practice problems →</button>
              </div>
            </div>
          )}

          {!passed && (
            <window.StuckWatcher
              active={phase === "type"}
              lastKeystrokeAt={keystrokeRef.current}
              errorStreak={errorStreak}
              onTrigger={() => setShowStuck(true)}
            />
          )}
          {showStuck && !passed && (
            <window.StuckPopover
              reason={errorStreak >= 3 ? "errors" : "idle"}
              onDismiss={() => { setShowStuck(false); setErrorStreak(0); keystrokeRef.current = Date.now(); }}
              onLearn={() => { setShowStuck(false); setShowLearn(true); }}
            />
          )}
          {showLearn && (
            <window.LearningMode
              solution={g.solution}
              lines={g.lines}
              onRedo={() => { setShowLearn(false); setUserCode(""); setResult(null); setErrorStreak(0); keystrokeRef.current = Date.now(); }}
              onMarkLearned={() => { setShowLearn(false); onPass("learn"); }}
              onClose={() => setShowLearn(false)}
              title="Guided example — full solution"
            />
          )}

          {pasteFlash && <div className="paste-warn">◆ Paste is disabled here — type it out for the reps</div>}
        </>
      )}
    </div>
  );
}

window.GuidedExample = GuidedExample;
window.diffLines = diffLines;
