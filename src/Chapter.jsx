/* global React */
const { useState: useStateCP, useEffect: useEffectCP } = React;

function ChapterView({ chapter, seed, progress, currentStep, currentPracticeIdx, onStepChange, onPracticeIdxChange, onStatusChange, onBack }) {
  const full = window.CHAPTERS_FULL[chapter.id];
  if (chapter.status !== "full" || !full) {
    return <StubChapter chapter={chapter} onBack={onBack} />;
  }
  const step = currentStep;

  const stepOrder = ["A", "B", "C", "D"];
  const stepLabels = { A: "Concept", B: "Guided", C: "Practice", D: "Mini-Boss" };
  const stepLocks = {
    A: false,
    B: !progress.stepA,
    C: !progress.stepB,
    D: (full.practice || []).every(p => (progress.practice || {})[p.id]) ? false : true
  };

  const renderStep = () => {
    if (step === "A") {
      return <window.ConceptCard chapter={full} onDone={() => { onStatusChange({ stepA: true }); onStepChange("B"); }} />;
    }
    if (step === "B") {
      return <window.GuidedExample
        chapter={full}
        seed={seed}
        onPass={(via) => { onStatusChange({ stepB: true }); onStepChange("C"); }}
        onBack={() => onStepChange("A")}
      />;
    }
    if (step === "C") {
      return <window.Practice
        chapter={full}
        seed={seed}
        practiceIdx={currentPracticeIdx}
        setPracticeIdx={onPracticeIdxChange}
        onStatusChange={(pid, via) => {
          onStatusChange({ practice: { ...(progress.practice||{}), [pid]: via } });
        }}
        initialStatuses={progress.practice || {}}
        onAllDone={() => onStepChange("D")}
      />;
    }
    if (step === "D") {
      return <window.Boss
        chapter={full}
        seed={seed}
        onPass={(via) => { onStatusChange({ boss: via }); onBack(); }}
        onBack={onBack}
      />;
    }
    return null;
  };

  return (
    <div className="page">
      <div className="step-nav">
        {stepOrder.map(s => {
          const marks = {
            A: progress.stepA ? "✓" : "A",
            B: progress.stepB ? "✓" : "B",
            C: Object.keys(progress.practice || {}).length >= 3 ? "✓" : `${Object.keys(progress.practice || {}).length}/3`,
            D: progress.boss ? "✓" : "D"
          };
          const isDone = (s === "A" && progress.stepA) || (s === "B" && progress.stepB) ||
                         (s === "C" && Object.keys(progress.practice || {}).length >= 3) ||
                         (s === "D" && progress.boss);
          return (
            <button
              key={s}
              className={`step-nav__item ${step === s ? "step-nav__item--active" : ""} ${isDone ? "step-nav__item--done" : ""}`}
              disabled={stepLocks[s] && step !== s && !isDone}
              onClick={() => { if (!stepLocks[s] || isDone) onStepChange(s); }}
            >
              <span className="step-nav__mark">{marks[s]}</span>
              {stepLabels[s]}
            </button>
          );
        })}
      </div>
      {renderStep()}
    </div>
  );
}

function StubChapter({ chapter, onBack }) {
  return (
    <div className="page">
      <div className="kicker">Chapter {chapter.id}</div>
      <h1 style={{ marginTop: 4 }}>{chapter.title}</h1>
      <div className="lead" style={{ marginBottom: 32, fontSize: 17 }}>{chapter.subtitle}</div>

      <div className="card">
        <div style={{ display: "flex", gap: 18, alignItems: "flex-start", marginBottom: 22 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--amber-wash)", color: "var(--amber)", display: "grid", placeItems: "center", fontWeight: 600, flexShrink: 0 }}>◇</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>Coming in the next build</div>
            <div className="lead">This chapter follows the exact same structure as Chapter 1 — Concept Card, Guided Example, three step-by-step Practice problems, and a cold-write Mini-Boss. Chapter 1 is the proof of concept; once that pattern is signed off, I'll roll the same depth through 2–6.</div>
          </div>
        </div>
        <div className="section-title" style={{ marginTop: 0 }}>What this chapter will cover</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {(chapter.concepts || []).map((k, i) => (
            <span key={i} className="chip" style={{ fontFamily: "var(--font-mono)", textTransform: "none", letterSpacing: 0 }}>{k}</span>
          ))}
        </div>

        <div className="section-title">Structure (identical to Chapter 1)</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 }}>
          {[
            { t: "Step A — Concept Card", d: "Real business framing, minimum-viable syntax, gotchas." },
            { t: "Step B — Guided Example", d: "Line-by-line walkthrough, then type-along with paste disabled." },
            { t: "Step C — 3 Practice problems", d: "Each broken into 3–5 tutor-guided sub-steps." },
            { t: "Step D — Mini-Boss", d: "Cold write. Clear it to unlock the next chapter." }
          ].map((x, i) => (
            <div key={i} style={{ background: "var(--bg-sunk)", padding: "14px 18px", borderRadius: 10 }}>
              <div style={{ fontWeight: 500, marginBottom: 4 }}>{x.t}</div>
              <div style={{ fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.5 }}>{x.d}</div>
            </div>
          ))}
        </div>

        <div className="step-foot">
          <button className="btn btn--ghost" onClick={onBack}>← Back to home</button>
          <div className="lead" style={{ fontSize: 13 }}>Complete Chapter 1 to unlock this one.</div>
        </div>
      </div>
    </div>
  );
}

window.ChapterView = ChapterView;
