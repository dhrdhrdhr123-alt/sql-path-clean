/* global React */
// Chapter registry + shared helpers. Each chapter's content lives in src/chapterN.jsx
// and registers itself into window.CHAPTERS_FULL[id] and window.SEEDS[id].

window.CHAPTERS = [
  { id: 1, title: "SELECT & FROM",          subtitle: "Pull exactly what you need out of a table",        concepts: ["SELECT", "FROM", "DISTINCT", "AS"],                    status: "full" },
  { id: 2, title: "WHERE & Filtering",      subtitle: "AND / OR / NOT · IN · LIKE · BETWEEN · NULL",      concepts: ["WHERE", "AND", "OR", "IN", "LIKE", "BETWEEN", "NULL"], status: "full" },
  { id: 3, title: "ORDER BY & LIMIT",       subtitle: "Sort results and take the top N",                  concepts: ["ORDER BY", "LIMIT", "OFFSET", "ASC/DESC"],             status: "full" },
  { id: 4, title: "GROUP BY & Aggregates",  subtitle: "COUNT, SUM, AVG, MIN, MAX · HAVING",               concepts: ["GROUP BY", "HAVING", "COUNT", "SUM", "AVG"],           status: "full" },
  { id: 5, title: "JOINs",                  subtitle: "INNER · LEFT · multi-table · anti-joins",          concepts: ["INNER JOIN", "LEFT JOIN", "ON", "multi-join"],        status: "full" },
  { id: 6, title: "Subqueries & CTEs",      subtitle: "Nest queries · WITH clauses · readable multi-step",concepts: ["Subquery", "WITH", "CTE", "correlated"],              status: "full" },
  { id: 7, title: "Window Functions",       subtitle: "ROW_NUMBER, RANK, LAG/LEAD, OVER/PARTITION BY",    concepts: ["OVER", "PARTITION BY", "ROW_NUMBER"],                  status: "locked" },
  { id: 8, title: "CASE Expressions",       subtitle: "Conditional logic inside SELECT",                  concepts: ["CASE", "WHEN", "THEN"],                                status: "locked" },
  { id: 9, title: "UNION & Set Operators",  subtitle: "UNION, INTERSECT, EXCEPT",                         concepts: ["UNION", "INTERSECT", "EXCEPT"],                        status: "locked" },
  { id: 10, title: "Date & Time",           subtitle: "Parsing, formatting, time-series bucketing",       concepts: ["DATE", "STRFTIME", "intervals"],                       status: "locked" },
  { id: 11, title: "Performance & Indexes", subtitle: "How the engine runs your query",                   concepts: ["EXPLAIN", "INDEX", "query plan"],                      status: "locked" },
  { id: 12, title: "Interview Gauntlet",    subtitle: "Timed mixed-topic problems · real interview bar",  concepts: ["Mixed problems", "Time pressure", "Edge cases"],       status: "locked" },
];

// Containers populated by chapter files
window.CHAPTERS_FULL = window.CHAPTERS_FULL || {};
window.SEEDS = window.SEEDS || {};

// Helper for walkthrough lines (used by every chapter's guided/boss)
window.walkLines = (pairs) => pairs.map(([code, teach]) => ({ code, teach }));

// Deterministic PRNG factory — same seed → same data every time
window.makeRng = (seed = 42) => {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
};

// SQL syntax highlighter for static code blocks + editor overlay
window.highlightSQL = (code) => {
  const KW = /\b(SELECT|DISTINCT|FROM|WHERE|AND|OR|NOT|IN|LIKE|BETWEEN|IS|NULL|ORDER\s+BY|GROUP\s+BY|HAVING|LIMIT|OFFSET|AS|ON|INNER|LEFT|RIGHT|OUTER|FULL|JOIN|ASC|DESC|CASE|WHEN|THEN|ELSE|END|WITH|UNION|ALL|INSERT|UPDATE|DELETE|INTO|VALUES|SET|CREATE|TABLE|DROP|PRIMARY|KEY|INTEGER|TEXT|REAL|TRUE|FALSE)\b/gi;
  const FN = /\b(COUNT|SUM|AVG|MIN|MAX|COALESCE|IFNULL|ROUND|DATE|STRFTIME|CAST|LENGTH|SUBSTR|UPPER|LOWER|TRIM|REPLACE|ROW_NUMBER|RANK|DENSE_RANK|LAG|LEAD|OVER|PARTITION\s+BY|JULIANDAY)\b/gi;
  return code
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/--[^\n]*/g, m => `<span class="cmt">${m}</span>`)
    .replace(/'[^']*'/g, m => `<span class="str">${m}</span>`)
    .replace(/\b\d+(?:\.\d+)?\b/g, m => `<span class="num">${m}</span>`)
    .replace(FN, m => `<span class="fn">${m}</span>`)
    .replace(KW, m => `<span class="kw">${m}</span>`);
};
