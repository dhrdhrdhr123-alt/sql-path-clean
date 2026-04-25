/* global React, ReactDOM */
const { useState: useStateApp, useEffect: useEffectApp, useMemo: useMemoApp, useCallback: useCallbackApp } = React;

function App() {
  const [state, setState] = useStateApp(() => window.Storage.load());
  const [route, setRoute] = useStateApp("home"); // home | chapter | mistakes
  const [activeChapterId, setActiveChapterId] = useStateApp(null);

  const persist = useCallbackApp((updater) => {
    setState(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      window.Storage.save(next);
      return next;
    });
  }, []);

  // Streak bump on first mount
  useEffectApp(() => {
    persist(s => window.Storage.bumpStreak(s));
  }, []); // eslint-disable-line

  // Log mistakes from events
  useEffectApp(() => {
    const onLog = (e) => {
      const { chapter, problemId, code, error } = e.detail;
      persist(s => {
        const existing = (s.mistakes || []).find(m => m.problemId === problemId && m.code === code);
        if (existing) {
          return {
            ...s,
            mistakes: s.mistakes.map(m => m === existing ? { ...m, count: m.count + 1, at: Date.now() } : m)
          };
        }
        return {
          ...s,
          mistakes: [...(s.mistakes || []), {
            id: `${problemId}-${Date.now()}`,
            chapter, problemId, code, error,
            count: 1, at: Date.now(), mastered: false
          }]
        };
      });
    };
    window.addEventListener("log-mistake", onLog);
    return () => window.removeEventListener("log-mistake", onLog);
  }, [persist]);

  const seed = window.SEEDS[activeChapterId] || window.SEEDS[1];

  const openChapter = (id) => {
    setActiveChapterId(id);
    persist(s => ({ ...s, currentChapter: id }));
    setRoute("chapter");
  };

  const continueLearning = () => {
    openChapter(state.currentChapter || 1);
  };

  const chapter = useMemoApp(
    () => window.CHAPTERS.find(c => c.id === activeChapterId) || window.CHAPTERS[0],
    [activeChapterId]
  );

  const progress = (state.progress[activeChapterId] || {});

  const updateProgress = (patch) => {
    persist(s => {
      const prevProg = s.progress[activeChapterId] || {};
      const nextProg = { ...prevProg, ...patch };
      const patchIsSoloSolve =
        (patch.stepB === true && !prevProg.stepB) ||
        (patch.boss === "solo" && prevProg.boss !== "solo") ||
        (patch.practice && Object.entries(patch.practice).some(([pid, v]) => v === "solo" && (prevProg.practice || {})[pid] !== "solo"));
      return {
        ...s,
        progress: { ...s.progress, [activeChapterId]: nextProg },
        totalSolo: (s.totalSolo || 0) + (patchIsSoloSolve ? 1 : 0)
      };
    });
  };

  const setStep = (step) => persist(s => ({ ...s, currentStep: step }));
  const setPracticeIdx = (idx) => persist(s => ({ ...s, currentPracticeIdx: idx, currentStep: "C" }));

  return (
    <div className="app">
      <div className="topbar">
        <div className="topbar__brand" onClick={() => setRoute("home")}>
          <div className="topbar__brand-mark">{`</>`}</div>
          SQL Path
        </div>
        {route === "chapter" && activeChapterId && (
          <div className="topbar__crumb">
            <span onClick={() => setRoute("home")} style={{ cursor: "pointer", color: "var(--ink-muted)" }}>Path</span>
            › <span>Chapter {activeChapterId}: {chapter.title}</span>
          </div>
        )}
        <div className="topbar__spacer" />
        <button className={`topbar__link ${route === "home" ? "topbar__link--active" : ""}`} onClick={() => setRoute("home")}>Path</button>
        <button className={`topbar__link ${route === "mistakes" ? "topbar__link--active" : ""}`} onClick={() => setRoute("mistakes")}>
          Mistakes {((state.mistakes||[]).filter(m=>!m.mastered).length > 0) && <span style={{ marginLeft: 4, fontSize: 10, background: "var(--amber-soft)", color: "#fff", padding: "1px 6px", borderRadius: 999 }}>{(state.mistakes||[]).filter(m=>!m.mastered).length}</span>}
        </button>
        <div className="topbar__streak">
          <span>🔥</span> {state.streak.days} day{state.streak.days === 1 ? "" : "s"}
        </div>
      </div>

      {route === "home" && (
        <window.Home
          state={state}
          onContinue={continueLearning}
          onJump={openChapter}
          onOpenMistakes={() => setRoute("mistakes")}
        />
      )}

      {route === "chapter" && activeChapterId && (
        <window.ChapterView
          chapter={chapter}
          seed={seed}
          progress={progress}
          currentStep={state.currentStep || "A"}
          currentPracticeIdx={state.currentPracticeIdx || 0}
          onStepChange={setStep}
          onPracticeIdxChange={setPracticeIdx}
          onStatusChange={updateProgress}
          onBack={() => setRoute("home")}
        />
      )}

      {route === "mistakes" && (
        <window.MistakeBook
          mistakes={state.mistakes || []}
          onMaster={(id) => persist(s => ({
            ...s, mistakes: s.mistakes.map(m => m.id === id ? { ...m, mastered: true } : m)
          }))}
          onBack={() => setRoute("home")}
        />
      )}
    </div>
  );
}

// Wait for CM + sql.js + babel'd sibling scripts all ready
function boot() {
  if (!window.__CM) {
    window.addEventListener("cm-ready", boot, { once: true });
    return;
  }
  if (!window.Home || !window.ChapterView || !window.MistakeBook) {
    setTimeout(boot, 50);
    return;
  }
  const root = ReactDOM.createRoot(document.getElementById("root"));
  root.render(<App />);
}
boot();
