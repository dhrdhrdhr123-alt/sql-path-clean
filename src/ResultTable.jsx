/* global React */
function ResultTable({ result, limit = 50 }) {
  if (!result) return null;
  if (!result.ok) {
    return (
      <div className="error-box">
        <div className="error-box__title">◆ Almost — something didn't run</div>
        <div className="error-box__msg">{result.error}</div>
        <div className="error-box__hint">Tip: check for typos in column names, missing commas between columns, or unmatched quotes.</div>
      </div>
    );
  }
  if (result.empty) {
    return <div className="lead" style={{ fontSize: 13 }}>Query ran, but returned no rows.</div>;
  }
  const rows = result.rows.slice(0, limit);
  return (
    <div className="result-table-wrap">
      <table className="sample-table" style={{ marginBottom: 0, border: "none", borderRadius: 0 }}>
        <thead>
          <tr>{result.cols.map((c, i) => <th key={i}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((v, j) => <td key={j}>{v === null ? <span style={{ color: "#999", fontStyle: "italic" }}>NULL</span> : String(v)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {result.rows.length > limit && (
        <div style={{ padding: "8px 12px", fontSize: 12, color: "var(--ink-muted)", borderTop: "1px solid var(--line)", background: "var(--bg-sunk)" }}>
          Showing {limit} of {result.rows.length} rows
        </div>
      )}
    </div>
  );
}

window.ResultTable = ResultTable;
