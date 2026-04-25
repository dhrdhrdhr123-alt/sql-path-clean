/* global React */
const { useState: useStateBO, useEffect: useEffectBO, useRef: useRefBO } = React;

function Boss({ chapter, seed, onPass, onBack }) {
  const b = chapter.boss;
  const [code, setCode] = useStateBO("");
  const [result, setResult] = useStateBO(null);
  const [passed, setPassed] = useStateBO(false);
  const [errorStreak, setErrorStreak] = useStateBO(0);
  const [showStuck, setShowStuck] = useStateBO(false);
  const [showLearn, setShowLearn] = useStateBO(false);
  const [codeMismatch, setCodeMismatch] = useStateBO(null);
  const keystrokeRef = useRefBO(Date.now());

  const run = async () => {
    const r = await window.SqlEngine.runQuery(code, seed);
    setResult(r);
    if (!r.ok) {
      setErrorStreak(s => s + 1);
      setCodeMismatch(null);
      window.dispatchEvent(new CustomEvent("log-mistake", { detail: {
        chapter: chapter.id, problemId: b.id, code, error: r.error
      }}));
      return;
    }
    const ok = b.checkResult ? !!b.checkResult(r) : false;
    // Token-level code diff (for nudge when result-wrong)
    const cm = (!ok && b.solution && window.SqlDiff) ? window.SqlDiff.diffCode(code, b.solution) : { match: true };
    setCodeMismatch(cm.match ? null : cm);
    if (ok) {
      setPassed(true);
    } else {
      setErrorStreak(s => s + 1);
      window.dispatchEvent(new CustomEvent("log-mistake", { detail: {
        chapter: chapter.id, problemId: b.id, code, error: "Result doesn't match"
      }}));
    }
  };

  return (
    <div>
      <div className="kicker">Chapter {chapter.id} · Mini-Boss</div>
      <h1 style={{ marginTop: 4, marginBottom: 6 }}>Cold write: no scaffolding</h1>
      <div className="lead" style={{ marginBottom: 22 }}>Clear this one independently to unlock Chapter 2. Unlimited retries.</div>

      <div className="problem-card">
        <div className="problem-card__scenario">{b.scenario}</div>
        <div className="problem-card__body">
          <p dangerouslySetInnerHTML={{ __html: b.question }} />
        </div>
        <div className="table-spec">
          <strong>{b.tables[0].name}</strong> {b.tables[0].schema}
        </div>
      </div>

      {!passed && (
        <>
          <window.EditorShell title="boss.sql" paste="" footer={
            <div className="editor-footer">
              <div className="editor-footer__hint">Press <span className="kbd">Cmd ⏎</span> to run</div>
              <button className="btn btn--ghost btn--sm" onClick={() => setShowLearn(true)}>Show answer</button>
              <button className="btn btn--primary" onClick={run}>Submit</button>
            </div>
          }>
            <window.Editor
              value={code}
              onChange={(v) => { setCode(v); keystrokeRef.current = Date.now(); }}
              onRun={run}
              disablePaste={false}
              placeholder="-- cold write. you've got this."
              minHeight={180}
            />
          </window.EditorShell>

          {result && (
            <div style={{ marginTop: 14 }}>
              {result.ok ? (
                <>
                  {codeMismatch && !passed && (
                    <div className="code-diff">
                      <div className="code-diff__head">
                        <span className="code-diff__pill">Code mismatch</span>
                        <span className="code-diff__msg" dangerouslySetInnerHTML={{ __html: window.SqlDiff.explainMismatch(codeMismatch) }} />
                      </div>
                      <div className="code-diff__hint">Your query ran — but it's not the expected solution. Fix the spot above, or click <strong>Show answer</strong>.</div>
                    </div>
                  )}
                  <div className="result-block__head">Your result</div>
                  <window.ResultTable result={result} limit={10} />
                  {!passed && <window.ResultDiff
                    actual={result}
                    expected={b.expected}
                    hint="Check: columns in the right order? Both filters combined with <code>AND</code>? Sorted by <code>order_date</code> ascending?"
                  />}
                </>
              ) : (
                <window.ResultTable result={result} />
              )}
            </div>
          )}

          <window.StuckWatcher
            active={true}
            lastKeystrokeAt={keystrokeRef.current}
            errorStreak={errorStreak}
            onTrigger={() => setShowStuck(true)}
          />
          {showStuck && (
            <window.StuckPopover
              reason={errorStreak >= 3 ? "errors" : "idle"}
              onDismiss={() => { setShowStuck(false); setErrorStreak(0); keystrokeRef.current = Date.now(); }}
              onLearn={() => { setShowStuck(false); setShowLearn(true); }}
            />
          )}
          {showLearn && (
            <window.LearningMode
              solution={b.solution}
              onRedo={() => { setShowLearn(false); setCode(""); setResult(null); setErrorStreak(0); keystrokeRef.current = Date.now(); }}
              onMarkLearned={() => { setShowLearn(false); setPassed(true); onPass("learn"); }}
              onClose={() => setShowLearn(false)}
              title="Mini-Boss · solution"
            />
          )}
        </>
      )}

      {passed && (
        <>
          <div className="success-box">
            <div className="success-box__icon">✓</div>
            <div>
              <div className="success-box__title">Chapter 1 cleared.</div>
              <div className="success-box__sub">You just wrote a multi-condition, sorted query from scratch. Chapter 2 (WHERE & Filtering) is unlocked.</div>
            </div>
          </div>
          <div className="step-foot">
            <button className="btn btn--ghost" onClick={onBack}>Back to home</button>
            <button className="btn btn--primary btn--lg" onClick={() => onPass("solo")}>Continue to Chapter 2 →</button>
          </div>
        </>
      )}
    </div>
  );
}

window.Boss = Boss;
