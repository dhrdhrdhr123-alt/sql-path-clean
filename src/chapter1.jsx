/* global window */
// Chapter 1 — SELECT & FROM

(function () {
  const walkLines = window.walkLines;

  window.CHAPTERS_FULL[1] = {
    id: 1,
    title: "SELECT & FROM",
    subtitle: "Pull exactly what you need out of a table",
    concept: {
      dek: "SQL's first job is to say \"give me these columns from this table.\" Before filtering, sorting, or joining, you have to know how to ask.",
      body: [
        { kind: "p", text: "Think of going to the Shopee warehouse. You don't haul every pallet — you pick the SKUs you need. <code>SELECT</code> is your pick list. <code>FROM</code> names the warehouse shelf." },
        { kind: "h2", text: "The minimum viable query" },
        { kind: "p", text: "Every query starts with two clauses: what columns, from where." },
        { kind: "code", text: "SELECT column1, column2\nFROM table_name;" },
        { kind: "h2", text: "Why this matters on the job" },
        { kind: "p", text: "Production order tables at Shopee or Lazada can hold billions of rows. You rarely want every column. A BI analyst's first instinct is to pick only what the question needs — <code>order_id</code>, <code>amount</code>, <code>country</code> — not the whole row." },
        { kind: "code", text: "SELECT order_id, amount\nFROM orders;" },
        { kind: "h2", text: "Three tools you'll use daily" },
        { kind: "ul", items: [
          "<code>SELECT *</code> — all columns. Fine when exploring a new table in a notebook; avoid in production (slow, brittle).",
          "<code>SELECT DISTINCT col</code> — remove duplicates. Perfect for \"which countries are we live in?\"",
          "<code>SELECT col AS nice_name</code> — rename a column in the output. Makes dashboards readable."
        ]},
        { kind: "gotcha", title: "Common beginner trips", items: [
          "Forgetting the semicolon at the end (some engines enforce it).",
          "Misspelling a column name — SQLite is case-insensitive for identifiers, but the column name still has to match.",
          "Running <code>SELECT *</code> on a billion-row table in production. Your on-call DE will not love you."
        ]}
      ]
    },
    guided: {
      scenario: "Day 1 · Shopee Singapore BI team",
      story: "<strong>You're a BI Analyst at Shopee Singapore</strong>, fresh off onboarding. Your manager drops a Slack message: \"Quick one — pull the distinct country codes from our orders table. I want to confirm which markets we're live in before the regional review tomorrow.\"",
      tables: [{ name: "orders", schema: "(order_id, user_id, order_date, amount, country)" }],
      sample: {
        cols: ["order_id", "user_id", "order_date", "amount", "country"],
        rows: [
          [1001, 101, "2024-01-05", 45.20, "SG"],
          [1002, 102, "2024-01-05", 128.00, "SG"],
          [1003, 103, "2024-01-06", 67.80, "MY"],
          [1004, 104, "2024-01-06", 23.10, "ID"],
          [1005, 105, "2024-01-07", 199.00, "SG"],
        ]
      },
      question: "Return every <strong>distinct country</strong> that appears in the <code>orders</code> table.",
      lines: [
        { code: "SELECT DISTINCT country", teach: "We want <strong>unique</strong> countries. <code>DISTINCT</code> sits right after <code>SELECT</code> and de-duplicates. Without it, <code>SG</code> would repeat for every order placed there — and Shopee Singapore has <em>millions</em> of those." },
        { code: "FROM orders;", teach: "<code>FROM</code> names the table. The semicolon closes the statement. Some engines (like Presto/Trino that Shopee uses in prod) don't require it, but it's a safe habit." }
      ],
      solution: "SELECT DISTINCT country\nFROM orders;",
      expected: { cols: ["country"], rows: [["SG"], ["MY"], ["ID"]] }
    },
    practice: [
      {
        id: "p1-1",
        title: "High-value orders at Lazada",
        scenario: "Lazada SG · Marketing Analyst",
        question: "<strong>You're a Marketing Analyst at Lazada Singapore.</strong> The CRM team wants to profile \"big basket\" shoppers for a loyalty campaign — anyone whose order crossed <code>S$100</code>. Pull <strong>order_id</strong> and <strong>amount</strong> for every order where <code>amount &gt; 100</code>.",
        tables: [{ name: "orders", schema: "(order_id, user_id, order_date, amount, country)" }],
        steps: [
          {
            label: "Select the columns",
            teach: "First, just pull the two columns you'll need — <code>order_id</code> and <code>amount</code> — from the <code>orders</code> table. Don't worry about the filter yet. Get this to run cleanly, then we'll add <code>WHERE</code>.",
            starter: "",
            expectMatches: [/select\s+order_id\s*,\s*amount\s+from\s+orders/i],
            checkResult: (r) => r && r.cols.length === 2 && r.cols.includes("order_id") && r.cols.includes("amount") && r.rows.length > 20,
            hint: "Try: <code>SELECT order_id, amount FROM orders;</code>",
            lines: walkLines([
              ["SELECT order_id, amount", "List the columns you want, comma-separated."],
              ["FROM orders;", "Name the source table. Semicolon ends the statement."],
            ])
          },
          {
            label: "Add the WHERE filter",
            teach: "Good — columns are right. Now keep only rows where <code>amount &gt; 100</code>. <code>WHERE</code> goes <strong>after</strong> <code>FROM</code>.",
            starter: "SELECT order_id, amount\nFROM orders;",
            checkResult: (r) => r && r.cols.includes("order_id") && r.rows.length > 0 && r.rows.every(row => row[r.cols.indexOf("amount")] > 100),
            hint: "Add <code>WHERE amount &gt; 100</code> between <code>FROM orders</code> and the semicolon.",
            lines: walkLines([
              ["SELECT order_id, amount", "Same columns as before."],
              ["FROM orders", "Same table — note no semicolon yet, WHERE is still coming."],
              ["WHERE amount > 100;", "Keep only rows where the amount column is strictly greater than 100. Common mistake: writing <code>amount &gt; '100'</code> in quotes — that's a string comparison, not a number comparison."],
            ])
          }
        ],
        solution: "SELECT order_id, amount\nFROM orders\nWHERE amount > 100;"
      },
      {
        id: "p1-2",
        title: "Which markets is Shopee live in?",
        scenario: "Shopee · Regional Ops",
        question: "<strong>You're a Regional Ops Analyst at Shopee.</strong> The country GMs want a slide titled \"Markets We Serve.\" Pull the distinct country codes, but rename the column to <code>market</code> so it reads cleanly on the deck.",
        tables: [{ name: "orders", schema: "(order_id, user_id, order_date, amount, country)" }],
        steps: [
          {
            label: "Get distinct countries",
            teach: "Start with the distinct countries only — you've done this in the guided example. Don't worry about renaming yet.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 1 && r.rows.length >= 3,
            hint: "<code>SELECT DISTINCT country FROM orders;</code>",
            lines: walkLines([
              ["SELECT DISTINCT country", "DISTINCT removes duplicates in the output."],
              ["FROM orders;", "From the orders table."],
            ])
          },
          {
            label: "Rename with AS",
            teach: "Now rename the output column using <code>AS</code>. The syntax is <code>column_name AS alias</code>. The alias is what shows up in the result header — but it doesn't change the actual column in the table.",
            starter: "SELECT DISTINCT country\nFROM orders;",
            checkResult: (r) => r && r.cols.length === 1 && r.cols[0].toLowerCase() === "market" && r.rows.length >= 3,
            hint: "<code>SELECT DISTINCT country AS market FROM orders;</code>",
            lines: walkLines([
              ["SELECT DISTINCT country AS market", "<code>AS market</code> renames the output column header to <code>market</code>. Common mistake: writing <code>AS 'market'</code> with quotes — aliases don't take quotes in most dialects."],
              ["FROM orders;", "Same source."],
            ])
          }
        ],
        solution: "SELECT DISTINCT country AS market\nFROM orders;"
      },
      {
        id: "p1-3",
        title: "One user's order history at DBS",
        scenario: "DBS Bank · Customer Support Analytics",
        question: "<strong>You just joined DBS as a Data Analyst.</strong> A support ticket came in for user <code>103</code> — they claim a refund was never processed. Pull every order tied to that user so the support team can reconcile. Return <strong>order_id</strong>, <strong>order_date</strong>, and <strong>amount</strong> where <code>user_id = 103</code>.",
        tables: [{ name: "orders", schema: "(order_id, user_id, order_date, amount, country)" }],
        steps: [
          {
            label: "Select the three columns",
            teach: "First pull the three columns the support team asked for. Don't filter yet.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 3 && r.cols.includes("order_id") && r.cols.includes("order_date") && r.cols.includes("amount"),
            hint: "<code>SELECT order_id, order_date, amount FROM orders;</code>",
            lines: walkLines([
              ["SELECT order_id, order_date, amount", "Three columns, comma-separated."],
              ["FROM orders;", "From the orders table."],
            ])
          },
          {
            label: "Filter to user 103",
            teach: "Good. Now filter to just user 103. Watch out — <code>user_id</code> is a number, so you don't need quotes around <code>103</code>.",
            starter: "SELECT order_id, order_date, amount\nFROM orders;",
            checkResult: (r) => r && r.rows.length >= 1 && r.rows.length <= 20,
            expectMatches: [/where\s+user_id\s*=\s*103/i],
            hint: "Add <code>WHERE user_id = 103</code>",
            lines: walkLines([
              ["SELECT order_id, order_date, amount", "Same columns."],
              ["FROM orders", "Same table."],
              ["WHERE user_id = 103;", "Filter by a numeric equality. No quotes around 103 — it's a number. <code>user_id = '103'</code> would work in SQLite but fails on stricter engines like Postgres."],
            ])
          }
        ],
        solution: "SELECT order_id, order_date, amount\nFROM orders\nWHERE user_id = 103;"
      }
    ],
    boss: {
      id: "p1-boss",
      scenario: "OCBC · End-of-quarter reconciliation",
      question: "<strong>You're a Data Analyst at OCBC</strong>, and it's the last day of the quarter. Finance needs every order placed in <strong>Singapore</strong> (<code>country = 'SG'</code>) during <strong>March 2024</strong>, sorted oldest-first. Return <code>order_id</code>, <code>user_id</code>, <code>order_date</code>, and <code>amount</code>, sorted by <code>order_date</code> ascending.",
      tables: [{ name: "orders", schema: "(order_id, user_id, order_date, amount, country)" }],
      solution: "SELECT order_id, user_id, order_date, amount\nFROM orders\nWHERE country = 'SG'\n  AND order_date BETWEEN '2024-03-01' AND '2024-03-31'\nORDER BY order_date ASC;",
      expected: { cols: ["order_id", "user_id", "order_date", "amount"] },
      checkResult: (r) => {
        if (!r) return false;
        const want = ["order_id", "user_id", "order_date", "amount"];
        if (r.cols.length !== 4) return false;
        if (!want.every(c => r.cols.includes(c))) return false;
        if (r.rows.length < 2) return false;
        const dateIdx = r.cols.indexOf("order_date");
        for (let i = 1; i < r.rows.length; i++) {
          if (String(r.rows[i-1][dateIdx]) > String(r.rows[i][dateIdx])) return false;
        }
        return true;
      },
      hint: "You'll need <code>WHERE</code> with two conditions joined by <code>AND</code>, plus <code>ORDER BY</code> at the end.",
      lines: walkLines([
        ["SELECT order_id, user_id, order_date, amount", "The four columns Finance asked for, in their requested order."],
        ["FROM orders", "Source table."],
        ["WHERE country = 'SG'", "First filter: only SG rows. String literal needs single quotes."],
        ["  AND order_date BETWEEN '2024-03-01' AND '2024-03-31'", "Second filter, joined with AND. BETWEEN is inclusive on both ends. Dates as ISO strings — SQLite compares them lexicographically, which works because ISO dates sort naturally."],
        ["ORDER BY order_date ASC;", "Sort oldest-first. <code>ASC</code> is the default but being explicit is a good habit — some teams require it in style guides."],
      ])
    }
  };

  // ===== Seed: 232 orders across SG/MY/ID, Jan–Apr 2024 =====
  window.SEEDS[1] = (() => {
    const rows = [];
    const countries = ["SG", "MY", "ID"];
    const start = new Date("2024-01-01").getTime();
    const rand = window.makeRng(42);

    for (let i = 0; i < 220; i++) {
      const order_id = 1000 + i;
      const user_id = 100 + Math.floor(rand() * 50);
      const dayOffset = Math.floor(rand() * 120);
      const d = new Date(start + dayOffset * 86400000);
      const order_date = d.toISOString().slice(0, 10);
      const amount = Math.round((rand() * 280 + 8) * 100) / 100;
      const country = countries[Math.floor(rand() * countries.length)];
      rows.push({ order_id, user_id, order_date, amount, country });
    }
    for (let i = 0; i < 8; i++) {
      rows.push({ order_id: 9000 + i, user_id: 200 + i, order_date: `2024-03-${String(5 + i * 3).padStart(2, "0")}`, amount: Math.round((50 + i * 17) * 100) / 100, country: "SG" });
    }
    for (let i = 0; i < 4; i++) {
      rows.push({ order_id: 8500 + i, user_id: 103, order_date: `2024-0${(i % 4) + 1}-1${i}`, amount: Math.round((30 + i * 25) * 100) / 100, country: "SG" });
    }

    const valueRows = rows.map(r => `(${r.order_id}, ${r.user_id}, '${r.order_date}', ${r.amount}, '${r.country}')`).join(",\n");
    return `DROP TABLE IF EXISTS orders;
CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  user_id INTEGER,
  order_date TEXT,
  amount REAL,
  country TEXT
);
INSERT INTO orders (order_id, user_id, order_date, amount, country) VALUES
${valueRows};`;
  })();
})();
