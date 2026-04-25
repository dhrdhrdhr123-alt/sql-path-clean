/* global React */
const { useMemo: useMemoHM } = React;

function Home({ state, onContinue, onJump, onOpenMistakes }) {
  const chapters = window.CHAPTERS;
  const chapterStatus = (id) => {
    const p = state.progress[id] || {};
    const practiceDone = Object.values(p.practice || {}).filter(Boolean).length;
    const total = id === 1 ? 3 : 3;
    const done = p.boss;
    return { p, done, practiceDone, total };
  };

  const unlockedUpTo = useMemoHM(() => {
    let u = 1;
    for (const c of chapters) {
      if ((state.progress[c.id] || {}).boss) u = Math.max(u, c.id + 1);
    }
    return u;
  }, [state.progress, chapters]);

  const activeMistakes = (state.mistakes || []).filter(m => !m.mastered);
  const ch1 = state.progress[1] || {};
  const currentChapter = state.currentChapter || 1;
  const currentStep = state.currentStep || "A";

  const stepLabel = { A: "Concept Card", B: "Guided Example", C: `Practice ${((state.currentPracticeIdx||0)+1)}/3`, D: "Mini-Boss" };

  return (
    <div className="page">
      <div className="home-hero">
        <div>
          <div className="home-hero__kicker">Your path · from zero to interview</div>
          <div className="home-hero__title">Pick up where you left off.</div>
          <div className="home-hero__sub">
            You're on <strong>Chapter {currentChapter}</strong>, {stepLabel[currentStep]}. Short, focused reps. No blank-editor dread — every problem has a tutor path if you get stuck.
          </div>
          <button className="btn btn--primary btn--lg" onClick={onContinue}>
            Continue learning →
          </button>
          <div className="home-hero__meta">
            <div>
              <div className="home-hero__stat-label">Streak</div>
              <div className="home-hero__stat-value">{state.streak.days} <span style={{ fontSize: 13, color: "var(--ink-muted)", fontFamily: "var(--font-ui)", fontWeight: 400 }}>day{state.streak.days === 1 ? "" : "s"}</span></div>
            </div>
            <div>
              <div className="home-hero__stat-label">Solo solves</div>
              <div className="home-hero__stat-value">{state.totalSolo || 0}</div>
            </div>
            <div>
              <div className="home-hero__stat-label">To review</div>
              <div className="home-hero__stat-value" style={{ color: activeMistakes.length ? "var(--amber-soft)" : "var(--ink)" }}>{activeMistakes.length}</div>
            </div>
          </div>
        </div>
        <div className="minimap">
          <div className="minimap__label">12-chapter map</div>
          <div className="minimap__grid">
            {chapters.map(c => {
              const { done, p } = chapterStatus(c.id);
              const isCurrent = c.id === currentChapter && !done;
              const cls =
                done === "solo" ? "minimap__cell--done" :
                done === "learn" ? "minimap__cell--soft-done" :
                isCurrent ? "minimap__cell--current" : "";
              return <div key={c.id} className={`minimap__cell ${cls}`}>{c.id}</div>;
            })}
          </div>
          <div className="minimap__legend">
            <span><i style={{background:"var(--primary)"}}/>Solo</span>
            <span><i style={{background:"var(--sage)"}}/>Learn-mode</span>
            <span><i style={{background:"var(--line-strong)"}}/>Locked</span>
          </div>
        </div>
      </div>

      {activeMistakes.length > 0 && (
        <>
          <div className="section-title">Today's review</div>
          <div className="card" style={{ display: "flex", gap: 18, alignItems: "center", padding: "20px 24px" }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12, background: "var(--amber-wash)",
              display: "grid", placeItems: "center", color: "var(--amber)", fontSize: 18, fontWeight: 600
            }}>{activeMistakes.length}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 2 }}>You have {activeMistakes.length} open {activeMistakes.length === 1 ? "mistake" : "mistakes"} to revisit</div>
              <div className="lead" style={{ fontSize: 13 }}>Spaced review keeps patterns sticky — a 5-minute scan is worth a lot.</div>
            </div>
            <button className="btn btn--ghost" onClick={onOpenMistakes}>Open mistake book →</button>
          </div>
        </>
      )}

      <div className="section-title">Your path</div>
      <div className="ch-list">
        {chapters.map(c => {
          const { done, practiceDone, total, p } = chapterStatus(c.id);
          const isLocked = c.id > unlockedUpTo;
          const isCurrent = c.id === currentChapter && !done;
          const cls = [
            "ch-row",
            isLocked ? "ch-row--locked" : "",
            isCurrent ? "ch-row--current" : "",
            done ? "ch-row--done" : ""
          ].filter(Boolean).join(" ");

          // Step pips: A, B, P1, P2, P3, Boss
          const pips = [
            { done: !!p.stepA, current: isCurrent && currentStep === "A" },
            { done: !!p.stepB, current: isCurrent && currentStep === "B" },
            { done: !!(p.practice||{})[c.practiceIds?.[0] || "p1-1"], current: isCurrent && currentStep === "C" && (state.currentPracticeIdx||0) === 0, soft: (p.practice||{})[c.practiceIds?.[0] || "p1-1"] === "learn" },
            { done: !!(p.practice||{})[c.practiceIds?.[1] || "p1-2"], current: isCurrent && currentStep === "C" && (state.currentPracticeIdx||0) === 1, soft: (p.practice||{})[c.practiceIds?.[1] || "p1-2"] === "learn" },
            { done: !!(p.practice||{})[c.practiceIds?.[2] || "p1-3"], current: isCurrent && currentStep === "C" && (state.currentPracticeIdx||0) === 2, soft: (p.practice||{})[c.practiceIds?.[2] || "p1-3"] === "learn" },
            { done: !!p.boss, current: isCurrent && currentStep === "D", soft: p.boss === "learn" }
          ];

          return (
            <div key={c.id} className={cls} onClick={() => { if (!isLocked) onJump(c.id); }}>
              <div className="ch-num">{c.id}</div>
              <div className="ch-body">
                <h3>{c.title}</h3>
                <div className="ch-desc">{c.subtitle}</div>
                <div className="ch-steps">
                  {pips.map((pip, i) => (
                    <div key={i} className={`ch-step-pip ${pip.done ? (pip.soft ? "ch-step-pip--soft" : "ch-step-pip--done") : ""} ${pip.current ? "ch-step-pip--current" : ""}`} />
                  ))}
                </div>
              </div>
              <div className="ch-meta">
                {done === "solo" && <span className="chip chip--ok">✓ Solo</span>}
                {done === "learn" && <span className="chip chip--soft">Learn-mode</span>}
                {isCurrent && <span className="chip chip--ok">In progress</span>}
                {isLocked && <span className="ch-lock">◆ Locked</span>}
                {!isLocked && !done && !isCurrent && c.status === "stub" && <span className="chip">Preview</span>}
                {!isLocked && !done && !isCurrent && c.status === "later" && <span className="chip">Phase 2</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

window.Home = Home;
