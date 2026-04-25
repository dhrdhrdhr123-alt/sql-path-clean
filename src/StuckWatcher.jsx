/* global React */
const { useEffect, useRef, useState: useStateSW } = React;

// Watches for stuckness: 30s of idle keystrokes OR 2 consecutive error runs.
function StuckWatcher({ active, lastKeystrokeAt, errorStreak, onTrigger, idleMs = 30000 }) {
  const firedRef = useRef(false);
  useEffect(() => { firedRef.current = false; }, [active]);

  useEffect(() => {
    if (!active) return;
    if (firedRef.current) return;
    if (errorStreak >= 2) {
      firedRef.current = true;
      onTrigger("errors");
      return;
    }
    const t = setInterval(() => {
      if (firedRef.current) return;
      const delta = Date.now() - (lastKeystrokeAt || Date.now());
      if (delta >= idleMs) {
        firedRef.current = true;
        onTrigger("idle");
      }
    }, 2000);
    return () => clearInterval(t);
  }, [active, lastKeystrokeAt, errorStreak, onTrigger, idleMs]);

  return null;
}

function StuckPopover({ onDismiss, onLearn, reason }) {
  return (
    <div className="stuck-pop" role="dialog">
      <button className="stuck-pop__close" onClick={onDismiss} aria-label="Dismiss">×</button>
      <div className="stuck-pop__title">
        {reason === "errors" ? "A few tries not landing?" : "Stuck on where to start?"}
      </div>
      <div className="stuck-pop__sub">
        {reason === "errors"
          ? "Two runs in a row didn't land. Want to see the answer and a walkthrough?"
          : "Want to switch to learning mode? We'll show you the full answer line-by-line, then you can redo it."}
      </div>
      <div className="stuck-pop__actions">
        <button className="btn btn--primary btn--sm" onClick={onLearn}>Show the answer</button>
        <button className="btn btn--ghost btn--sm" onClick={onDismiss}>Give me one more minute</button>
      </div>
    </div>
  );
}

function LearningMode({ solution, lines, onRedo, onMarkLearned, onClose, title = "Solution walkthrough" }) {
  return (
    <div className="learn-mode" onClick={(e) => { if (e.target === e.currentTarget) onClose && onClose(); }}>
      <div className="learn-mode__panel">
        <div className="learn-mode__label">Learning Mode</div>
        <h2>{title}</h2>
        {lines && lines.length > 0 ? (
          <div>
            {lines.map((ln, i) => (
              <div className="guided-row guided-row--visible" key={i}>
                <div className="guided-row__code">{ln.code}</div>
                <div className="guided-row__bubble" dangerouslySetInnerHTML={{ __html: ln.teach }} />
              </div>
            ))}
          </div>
        ) : (
          <div>
            <div className="expected-label">Full solution</div>
            <pre className="codeblock" style={{ whiteSpace: "pre-wrap" }}>{solution}</pre>
          </div>
        )}
        <div className="learn-mode__actions">
          <button className="btn btn--primary" onClick={onRedo}>I've got it — let me redo it</button>
          <button className="btn btn--ghost" onClick={onMarkLearned}>Mark as learning-mode pass &amp; move on</button>
        </div>
      </div>
    </div>
  );
}

window.StuckWatcher = StuckWatcher;
window.StuckPopover = StuckPopover;
window.LearningMode = LearningMode;
