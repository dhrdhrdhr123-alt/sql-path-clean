/* global React */
const { useState: useStateCC } = React;

// Simple inline-syntax highlighter for code blocks in concept cards
function highlightSQL(code) {
  const kws = /\b(SELECT|FROM|WHERE|AS|DISTINCT|ORDER BY|GROUP BY|HAVING|LIMIT|OFFSET|INNER|LEFT|RIGHT|JOIN|ON|AND|OR|NOT|IN|LIKE|BETWEEN|NULL|IS|CASE|WHEN|THEN|ELSE|END|WITH|UNION|ALL|ASC|DESC)\b/gi;
  const strs = /'([^']*)'/g;
  const nums = /\b(\d+(?:\.\d+)?)\b/g;
  const cmts = /(--[^\n]*)/g;
  let out = code
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(cmts, '<span class="cmt">$1</span>')
    .replace(strs, '<span class="str">\'$1\'</span>')
    .replace(kws, '<span class="kw">$&</span>')
    .replace(nums, '<span class="num">$1</span>');
  return out;
}

function ConceptCard({ chapter, onDone }) {
  const c = chapter.concept;
  return (
    <div className="concept">
      <div className="kicker">Chapter {chapter.id} · Concept</div>
      <h1>{chapter.title}</h1>
      <div className="dek">{c.dek}</div>

      {c.body.map((b, i) => {
        if (b.kind === "h2") return <h2 key={i}>{b.text}</h2>;
        if (b.kind === "p") return <p key={i} dangerouslySetInnerHTML={{ __html: b.text }} />;
        if (b.kind === "code") return (
          <pre key={i} className="codeblock" dangerouslySetInnerHTML={{ __html: highlightSQL(b.text) }} />
        );
        if (b.kind === "ul") return (
          <ul key={i}>{b.items.map((it, j) => <li key={j} dangerouslySetInnerHTML={{ __html: it }} />)}</ul>
        );
        if (b.kind === "gotcha") return (
          <div className="gotcha" key={i}>
            <div className="gotcha__label">◆ {b.title}</div>
            <ul>{b.items.map((it, j) => <li key={j} dangerouslySetInnerHTML={{ __html: it }} />)}</ul>
          </div>
        );
        return null;
      })}

      <div className="step-foot">
        <div className="lead" style={{ fontSize: 13 }}>~ 4 min read</div>
        <button className="btn btn--primary btn--lg" onClick={onDone}>
          I've read it — let's see an example →
        </button>
      </div>
    </div>
  );
}

window.ConceptCard = ConceptCard;
window.highlightSQL = highlightSQL;
