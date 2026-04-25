/* global React */
const { useState: useStatePR, useEffect: useEffectPR, useRef: useRefPR } = React;

function Practice({ chapter, seed, onAllDone, practiceIdx, setPracticeIdx, initialStatuses = {}, onStatusChange }) {
  const problems = chapter.practice;
  const p = problems[practiceIdx];
  const [subStep, setSubStep] = useStatePR(0);
  const [code, setCode] = useStatePR(p.steps[0].starter || "");
  const [result, setResult] = useStatePR(null);
  const [passed, setPassed] = useStatePR(false);
  const [errorStreak, setErrorStreak] = useStatePR(0);
  const [showStuck, setShowStuck] = useStatePR(false);
  const [showLearn, setShowLearn] = useStatePR(false);
  const [lastCheck, setLastCheck] = useStatePR(null); // 'ok' | 'fail' | null
  const keystrokeRef = useRefPR(Date.now());

  useEffectPR(() => {
    setSubStep(0);
    setCode(p.steps[0].starter || "");
    setResult(null);
    setPassed(false);
    setErrorStreak(0);
    setShowStuck(false);
    setShowLearn(false);
    setLastCheck(null);
    keystrokeRef.current = Date.now();
  }, [practiceIdx]);

  const step = p.steps[subStep];

  const run = async () => {
    const r = await window.SqlEngine.runQuery(code, seed);
    setResult(r);
    if (!r.ok) {
      setErrorStreak(s => s + 1);
      setLastCheck(null);
      // Log mistake
      window.dispatchEvent(new CustomEvent("log-mistake", { detail: {
        chapter: chapter.id, problemId: p.id, code, error: r.error
      }}));
      return;
    }
    let ok = true;
    if (step.checkResult) ok = !!step.checkResult(r);
    if (step.expectMatches) ok = ok && step.expectMatches.every(re => re.test(code));
    if (ok) {
      setLastCheck("ok");
      if (subStep < p.steps.length - 1) {
        setSubStep(s => s + 1);
        setCode(p.steps[subStep + 1].starter || code);
        setResult(null);
        setErrorStreak(0);
        keystrokeRef.current = Date.now();
      } else {
        setPassed(true);
        if (onStatusChange) onStatusChange(p.id, "solo");
      }
    } else {
      setLastCheck("fail");
      setErrorStreak(s => s + 1);
      window.dispatchEvent(new CustomEvent("log-mistake", { detail: {
        chapter: chapter.id, problemId: p.id, code, error: "Result doesn't match expectations"
      }}));
    }
  };

  const nextProblem = () => {
    if (practiceIdx < problems.length - 1) {
      setPracticeIdx(practiceIdx + 1);
    } else {
      onAllDone();
    }
  };

  return (
    <div>
      <div className="kicker">Chapter {chapter.id} · Practice {practiceIdx + 1} of {problems.length}</div>
      <h1 style={{ marginTop: 4, marginBottom: 20 }}>{p.title}</h1>

      <div className="problem-card">
        <div className="problem-card__scenario">{p.scenario}</div>
        <div className="problem-card__body">
          <p dangerouslySetInnerHTML={{ __html: p.question }} />
        </div>
        <div className="table-spec">
          <strong>{p.tables[0].name}</strong> {p.tables[0].schema}
        </div>
      </div>

      <div className="substep-rail">
        <span className="substep-rail__label">Step</span>
        <div className="substep-rail__dots">
          {p.steps.map((_, i) => (
            <div key={i} className={`substep-dot ${i < subStep ? "substep-dot--done" : ""} ${i === subStep ? "substep-dot--current" : ""}`} />
          ))}
        </div>
        <span style={{ fontSize: 12, color: "var(--ink-muted)", fontFamily: "var(--font-mono)" }}>
          {subStep + 1} / {p.steps.length}
        </span>
      </div>

      {!passed && (
        <>
          <div className="tutor-bubble">
            <div className="tutor-bubble__avatar">T</div>
            <div className="tutor-bubble__body">
              <div className="tutor-bubble__step">Tutor · Step {subStep + 1}</div>
              <span dangerouslySetInnerHTML={{ __html: step.teach }} />
            </div>
          </div>

          <window.EditorShell title={`practice_${practiceIdx + 1}_step_${subStep + 1}.sql`} paste="" footer={
            <div className="editor-footer">
              <div className="editor-footer__hint">
                Press <span className="kbd">Cmd ⏎</span> to run · paste allowed here
              </div>
              <button className="btn btn--ghost btn--sm" onClick={() => { setShowLearn(true); }}>Show answer</button>
              <button className="btn btn--primary" onClick={run}>Run query</button>
            </div>
          }>
            <window.Editor
              value={code}
              onChange={(v) => { setCode(v); keystrokeRef.current = Date.now(); }}
              onRun={run}
              disablePaste={false}
              placeholder="-- write your SQL here"
              minHeight={140}
            />
          </window.EditorShell>

          {result && (
            <div style={{ marginTop: 14 }}>
              {result.ok ? (
                <>
                  {lastCheck === "fail" && (
                    <div className="code-diff">
                      <div className="code-diff__head">
                        <span className="code-diff__pill">Doesn't match yet</span>
                        <span className="code-diff__msg" dangerouslySetInnerHTML={{ __html: step.hint || "Check the tutor note above and compare columns/rows." }} />
                      </div>
                    </div>
                  )}
                  <div className={`result-block__head ${lastCheck === "ok" ? "result-block__head--ok" : ""}`}>Your result</div>
                  <window.ResultTable result={result} limit={8} />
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
              solution={p.solution}
              onRedo={() => { setShowLearn(false); setSubStep(0); setCode(p.steps[0].starter || ""); setResult(null); setErrorStreak(0); keystrokeRef.current = Date.now(); }}
              onMarkLearned={() => { setShowLearn(false); setPassed(true); if (onStatusChange) onStatusChange(p.id, "learn"); }}
              onClose={() => setShowLearn(false)}
              title={`Practice ${practiceIdx + 1} · full solution`}
            />
          )}
        </>
      )}

      {passed && (
        <>
          <div className="success-box">
            <div className="success-box__icon">✓</div>
            <div>
              <div className="success-box__title">{practiceIdx < problems.length - 1 ? "Nice — that's one done." : "You cleared all three practice problems."}</div>
              <div className="success-box__sub">{practiceIdx < problems.length - 1 ? "Ready for the next one?" : "One boss problem between you and Chapter 2."}</div>
            </div>
          </div>
          <div className="step-foot">
            <div className="lead" style={{ fontSize: 13 }}>Practice {practiceIdx + 1} of {problems.length} cleared</div>
            <button className="btn btn--primary btn--lg" onClick={nextProblem}>
              {practiceIdx < problems.length - 1 ? "Next practice →" : "Face the Mini-Boss →"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

window.Practice = Practice;
