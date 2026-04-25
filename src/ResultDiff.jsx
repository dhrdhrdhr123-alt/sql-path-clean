/* global React */
// Produces human-readable feedback comparing actual SQL result to expectations.
// Used when the query ran successfully but didn't pass the step's check.

function ResultDiff({ actual, expected, hint }) {
  if (!actual || !actual.ok) return null;

  const issues = [];

  if (expected && expected.cols) {
    const want = expected.cols.map(c => c.toLowerCase());
    const got = actual.cols.map(c => c.toLowerCase());

    const missing = want.filter(c => !got.includes(c));
    const extra = got.filter(c => !want.includes(c));

    if (missing.length > 0) {
      issues.push(
        <>Your result is missing {missing.length === 1 ? "the column " : "these columns: "}
          {missing.map((c, i) => <span key={i}><code>{c}</code>{i < missing.length - 1 ? ", " : ""}</span>)}.
        </>
      );
    }
    if (extra.length > 0) {
      issues.push(
        <>Your result has {extra.length === 1 ? "an extra column " : "extra columns: "}
          {extra.map((c, i) => <span key={i}><code>{c}</code>{i < extra.length - 1 ? ", " : ""}</span>)} — the task doesn't ask for {extra.length === 1 ? "it" : "them"}.
        </>
      );
    }
    if (missing.length === 0 && extra.length === 0 && want.length !== got.length) {
      issues.push(<>Column count is off — you have {actual.cols.length}, expected {expected.cols.length}.</>);
    }

    // Column order (only if same set)
    if (missing.length === 0 && extra.length === 0 && want.length === got.length) {
      const orderWrong = want.some((c, i) => got[i] !== c);
      if (orderWrong) {
        issues.push(
          <>Columns are the right ones, but in the wrong order. Expected: {expected.cols.map((c, i) => <span key={i}><code>{c}</code>{i < expected.cols.length - 1 ? ", " : ""}</span>)}.</>
        );
      }
    }

    // Row count
    if (expected.rows) {
      if (actual.rows.length === 0) {
        issues.push(<>Your query returned <strong>0 rows</strong>. Check your <code>WHERE</code> clause — the filter may be too strict.</>);
      } else if (actual.rows.length !== expected.rows.length && missing.length === 0 && extra.length === 0) {
        const diff = actual.rows.length - expected.rows.length;
        if (diff > 0) {
          issues.push(<>Your query returned <strong>{actual.rows.length} rows</strong>, but only <strong>{expected.rows.length}</strong> were expected — are you filtering enough? ({diff} extra)</>);
        } else {
          issues.push(<>Your query returned <strong>{actual.rows.length} rows</strong>, but <strong>{expected.rows.length}</strong> were expected — your filter may be too strict. ({-diff} short)</>);
        }
      }
    }
  }

  // If no specific issues detected, surface the hint
  if (issues.length === 0 && hint) {
    return (
      <div className="diff-box">
        <div className="diff-box__title">◆ Query ran, but result doesn't match yet</div>
        <div className="diff-box__hint" dangerouslySetInnerHTML={{ __html: "<strong>Hint:</strong> " + hint }} />
      </div>
    );
  }

  if (issues.length === 0) return null;

  return (
    <div className="diff-box">
      <div className="diff-box__title">◆ Query ran, but result doesn't match yet</div>
      <ul className="diff-box__list">
        {issues.map((iss, i) => <li key={i}>{iss}</li>)}
      </ul>
      {hint && <div className="diff-box__hint" dangerouslySetInnerHTML={{ __html: "<strong>Hint:</strong> " + hint }} />}
    </div>
  );
}

window.ResultDiff = ResultDiff;
