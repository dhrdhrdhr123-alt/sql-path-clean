/* global React */
const { useState: useStateMB } = React;

function MistakeBook({ mistakes, onMaster, onBack }) {
  const active = mistakes.filter(m => !m.mastered);
  const mastered = mistakes.filter(m => m.mastered);
  const [tab, setTab] = useStateMB("active");
  const list = tab === "active" ? active : mastered;

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 24 }}>
        <div>
          <div className="kicker">Review</div>
          <h1 style={{ marginTop: 4 }}>Mistake book</h1>
          <div className="lead" style={{ marginTop: 4 }}>Every wrong attempt lands here. Revisit and mark as mastered when it clicks.</div>
        </div>
        <div style={{ display: "flex", gap: 6, background: "var(--bg-elev)", border: "1px solid var(--line)", padding: 4, borderRadius: 10 }}>
          <button className={`step-nav__item ${tab === "active" ? "step-nav__item--active" : ""}`} onClick={() => setTab("active")}>
            Active <span className="step-nav__mark">{active.length}</span>
          </button>
          <button className={`step-nav__item ${tab === "mastered" ? "step-nav__item--active" : ""}`} onClick={() => setTab("mastered")}>
            Mastered <span className="step-nav__mark">{mastered.length}</span>
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">◇</div>
          <div className="empty-state__title">{tab === "active" ? "Nothing to review right now" : "No mastered items yet"}</div>
          <div className="empty-state__sub">{tab === "active" ? "Mistakes will appear here as you practice." : "Mark active mistakes as mastered once you've got them down."}</div>
        </div>
      ) : (
        <div className="mistake-list">
          {list.map((m) => (
            <div key={m.id} className="mistake-card">
              <div className="mistake-card__head">
                <div>
                  <div className="mistake-card__tag">Chapter {m.chapter} · {m.problemId}</div>
                  <div className="mistake-card__title">{m.error || "Result didn't match"}</div>
                </div>
                <div className="mistake-card__count">×{m.count}</div>
              </div>
              <div className="mistake-card__code">{m.code}</div>
              <div className="mistake-card__foot">
                {!m.mastered && <button className="btn btn--ghost btn--sm" onClick={() => onMaster(m.id)}>Mark mastered</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

window.MistakeBook = MistakeBook;
