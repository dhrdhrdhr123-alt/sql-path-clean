/* global window */
// Chapter 4 — GROUP BY & Aggregates (COUNT, SUM, AVG, MIN, MAX + HAVING)
// Scenarios: Shopee revenue by country + DBS per-user + TikTok by region

(function () {
  const walkLines = window.walkLines;

  window.CHAPTERS_FULL[4] = {
    id: 4,
    title: "GROUP BY & Aggregates",
    subtitle: "COUNT, SUM, AVG, MIN, MAX · HAVING",
    concept: {
      dek: "Aggregation is how you turn row-level data into business answers. \"How many orders?\" \"What's the average basket size?\" \"Which country generates the most revenue?\" All GROUP BY questions.",
      body: [
        { kind: "p", text: "Aggregate functions collapse many rows into a single summary value: <code>COUNT</code>, <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code>." },
        { kind: "code", text: "SELECT COUNT(*) AS order_count,\n       SUM(amount) AS revenue,\n       AVG(amount) AS avg_basket\nFROM orders;" },
        { kind: "h2", text: "GROUP BY — one row per group" },
        { kind: "p", text: "To get aggregates <em>per country</em> or <em>per user</em>, add <code>GROUP BY</code>. The rule: every non-aggregated column in <code>SELECT</code> must appear in <code>GROUP BY</code>." },
        { kind: "code", text: "SELECT country, COUNT(*) AS orders, SUM(amount) AS revenue\nFROM orders\nGROUP BY country;" },
        { kind: "h2", text: "HAVING — filter groups" },
        { kind: "p", text: "<code>WHERE</code> filters rows <em>before</em> grouping. <code>HAVING</code> filters groups <em>after</em>. Use HAVING when the filter depends on an aggregate." },
        { kind: "code", text: "SELECT country, SUM(amount) AS revenue\nFROM orders\nGROUP BY country\nHAVING SUM(amount) > 10000;" },
        { kind: "h2", text: "COUNT quirks" },
        { kind: "ul", items: [
          "<code>COUNT(*)</code> — counts all rows, including NULLs.",
          "<code>COUNT(col)</code> — counts rows where <code>col IS NOT NULL</code>. This trips people up constantly.",
          "<code>COUNT(DISTINCT col)</code> — unique non-null values."
        ]},
        { kind: "gotcha", title: "Mistakes that ship wrong numbers", items: [
          "<code>SELECT country, amount FROM orders GROUP BY country</code> — <code>amount</code> isn't aggregated and isn't in GROUP BY. SQLite silently picks an arbitrary value. Postgres throws an error (the correct behavior).",
          "Using <code>WHERE SUM(amount) &gt; 100</code> — can't filter on an aggregate in WHERE. Use HAVING.",
          "<code>AVG</code> ignores NULL rows. If a column has nulls, your average is only of the non-null values — which might not be what you want."
        ]}
      ]
    },
    guided: {
      scenario: "Shopee · Revenue summary for the regional review",
      story: "<strong>You're a BI Analyst at Shopee Regional HQ.</strong> Tomorrow's leadership review needs a one-line-per-country revenue summary. The VP asks: \"How many orders and how much GMV did each country do this quarter?\" — and she means in one clean table, not a pivot.",
      tables: [{ name: "orders", schema: "(order_id, user_id, order_date, amount, country, status)" }],
      sample: {
        cols: ["order_id", "user_id", "order_date", "amount", "country", "status"],
        rows: [
          [3001, 701, "2024-01-10", 45.00, "SG", "paid"],
          [3002, 702, "2024-01-12", 128.50, "SG", "paid"],
          [3003, 703, "2024-01-14", 67.00, "MY", "paid"],
          [3004, 704, "2024-01-15", 410.00, "ID", "paid"],
          [3005, 705, "2024-01-20", 88.00, "MY", "refunded"],
        ]
      },
      question: "Return one row per <code>country</code> with: number of orders (<code>order_count</code>) and total revenue (<code>revenue</code>).",
      lines: [
        { code: "SELECT country,", teach: "The column we're grouping on. This must appear both in SELECT and in GROUP BY." },
        { code: "       COUNT(*) AS order_count,", teach: "<code>COUNT(*)</code> counts every row in the group, including rows with NULL columns. Aliased to <code>order_count</code> for a clean header." },
        { code: "       SUM(amount) AS revenue", teach: "<code>SUM</code> adds up the <code>amount</code> within each group. Ignores NULLs (they contribute 0)." },
        { code: "FROM orders", teach: "Source table." },
        { code: "GROUP BY country;", teach: "This is what makes the query \"per country\" — without it, you'd get a single row summing all countries together." }
      ],
      solution: "SELECT country,\n       COUNT(*) AS order_count,\n       SUM(amount) AS revenue\nFROM orders\nGROUP BY country;",
      expected: { cols: ["country", "order_count", "revenue"], rows: [] }
    },
    practice: [
      {
        id: "p4-1",
        title: "DBS — per-user transaction totals",
        scenario: "DBS · Private Banking",
        question: "<strong>You're a Data Analyst on DBS Private Banking.</strong> The relationship managers want each user's total spend. Return <code>user_id</code> and <code>total</code> (sum of amount), one row per user.",
        tables: [{ name: "transactions", schema: "(txn_id, user_id, amount, txn_date, country, status)" }],
        steps: [
          {
            label: "Aggregate per user",
            teach: "Group by <code>user_id</code> and sum the amount. Rename the sum column to <code>total</code>.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 2 && r.cols.includes("user_id") && r.cols.includes("total") && r.rows.length > 10,
            hint: "<code>SELECT user_id, SUM(amount) AS total FROM transactions GROUP BY user_id;</code>",
            lines: walkLines([
              ["SELECT user_id, SUM(amount) AS total", "Group-by column + aggregate."],
              ["FROM transactions", "Source."],
              ["GROUP BY user_id;", "One row per unique <code>user_id</code>."],
            ])
          }
        ],
        solution: "SELECT user_id, SUM(amount) AS total\nFROM transactions\nGROUP BY user_id;"
      },
      {
        id: "p4-2",
        title: "Shopee — categories worth keeping",
        scenario: "Shopee · Category Strategy",
        question: "<strong>You're on Shopee's Category Strategy team.</strong> Which categories have done <strong>more than S$50,000 in GMV</strong>? Return <code>category</code> and <code>gmv</code>, filtered to only categories above the threshold, sorted by GMV descending.",
        tables: [{ name: "orders_with_category", schema: "(order_id, category, amount, country)" }],
        steps: [
          {
            label: "GMV per category",
            teach: "First get total GMV per category, no filter yet.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 2 && r.cols.includes("category") && r.cols.includes("gmv") && r.rows.length >= 4,
            hint: "<code>SELECT category, SUM(amount) AS gmv FROM orders_with_category GROUP BY category;</code>",
            lines: walkLines([
              ["SELECT category, SUM(amount) AS gmv", "Group-by + aggregate."],
              ["FROM orders_with_category", "Source."],
              ["GROUP BY category;", "One row per category."],
            ])
          },
          {
            label: "Filter groups with HAVING",
            teach: "Now keep only categories with GMV > 50,000. Since the filter is on an aggregate, use <code>HAVING</code> — not <code>WHERE</code>.",
            starter: "SELECT category, SUM(amount) AS gmv\nFROM orders_with_category\nGROUP BY category;",
            checkResult: (r) => r && r.rows.length > 0 && r.rows.every(row => row[r.cols.indexOf("gmv")] > 50000),
            expectMatches: [/having/i],
            hint: "Add <code>HAVING SUM(amount) &gt; 50000</code> after <code>GROUP BY</code>.",
            lines: walkLines([
              ["SELECT category, SUM(amount) AS gmv", "Same columns."],
              ["FROM orders_with_category", "Same source."],
              ["GROUP BY category", "Same grouping."],
              ["HAVING SUM(amount) > 50000;", "<code>HAVING</code> filters <em>groups</em>, not rows. You can also use the alias: <code>HAVING gmv > 50000</code> works in SQLite. In stricter engines you must repeat the aggregate expression."],
            ])
          },
          {
            label: "Sort descending",
            teach: "Finally, sort by <code>gmv</code> descending so the biggest categories show first.",
            starter: "SELECT category, SUM(amount) AS gmv\nFROM orders_with_category\nGROUP BY category\nHAVING SUM(amount) > 50000;",
            checkResult: (r) => {
              if (!r || r.rows.length < 1) return false;
              const idx = r.cols.indexOf("gmv");
              for (let i = 1; i < r.rows.length; i++) {
                if (Number(r.rows[i-1][idx]) < Number(r.rows[i][idx])) return false;
              }
              return true;
            },
            hint: "Add <code>ORDER BY gmv DESC</code>",
            lines: walkLines([
              ["SELECT category, SUM(amount) AS gmv", "Same."],
              ["FROM orders_with_category", "Same."],
              ["GROUP BY category", "Same."],
              ["HAVING SUM(amount) > 50000", "Same filter."],
              ["ORDER BY gmv DESC;", "Clause order matters: SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT."],
            ])
          }
        ],
        solution: "SELECT category, SUM(amount) AS gmv\nFROM orders_with_category\nGROUP BY category\nHAVING SUM(amount) > 50000\nORDER BY gmv DESC;"
      },
      {
        id: "p4-3",
        title: "TikTok — distinct users per region",
        scenario: "TikTok · Growth Weekly",
        question: "<strong>You're an Analyst on TikTok Growth.</strong> For the weekly dashboard, count the number of <strong>distinct users</strong> who were active in each <code>region</code>. Return <code>region</code> and <code>active_users</code>.",
        tables: [{ name: "sessions", schema: "(session_id, user_id, region, started_at)" }],
        steps: [
          {
            label: "COUNT DISTINCT",
            teach: "The key move: <code>COUNT(DISTINCT user_id)</code>. A user can have many sessions — we want each user counted once per region.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 2 && r.cols.includes("region") && r.cols.includes("active_users") && r.rows.length >= 3,
            expectMatches: [/count\s*\(\s*distinct/i],
            hint: "<code>SELECT region, COUNT(DISTINCT user_id) AS active_users FROM sessions GROUP BY region;</code>",
            lines: walkLines([
              ["SELECT region, COUNT(DISTINCT user_id) AS active_users", "Distinct users = unique users. If Alice has 10 sessions in SEA, she counts once."],
              ["FROM sessions", "Each row is one session."],
              ["GROUP BY region;", "One row per region."],
            ])
          }
        ],
        solution: "SELECT region, COUNT(DISTINCT user_id) AS active_users\nFROM sessions\nGROUP BY region;"
      }
    ],
    boss: {
      id: "p4-boss",
      scenario: "OCBC · Q1 branch performance",
      question: "<strong>You're a Data Analyst at OCBC.</strong> The VP of Retail Banking needs the <strong>top 5 branches</strong> by Q1 2024 revenue — but only counting branches that processed <strong>at least 50 transactions</strong>. Return <code>branch_id</code>, <code>txn_count</code>, <code>revenue</code>, sorted by revenue descending. Use the <code>transactions</code> table with <code>txn_date</code> between <code>'2024-01-01'</code> and <code>'2024-03-31'</code>.",
      tables: [{ name: "transactions", schema: "(txn_id, user_id, branch_id, amount, txn_date, status)" }],
      solution: "SELECT branch_id,\n       COUNT(*) AS txn_count,\n       SUM(amount) AS revenue\nFROM transactions\nWHERE txn_date BETWEEN '2024-01-01' AND '2024-03-31'\nGROUP BY branch_id\nHAVING COUNT(*) >= 50\nORDER BY revenue DESC\nLIMIT 5;",
      expected: { cols: ["branch_id", "txn_count", "revenue"] },
      checkResult: (r) => {
        if (!r || r.cols.length !== 3) return false;
        const want = ["branch_id", "txn_count", "revenue"];
        if (!want.every(c => r.cols.includes(c))) return false;
        if (r.rows.length < 1 || r.rows.length > 5) return false;
        const cnt = r.cols.indexOf("txn_count"), rev = r.cols.indexOf("revenue");
        for (const row of r.rows) if (row[cnt] < 50) return false;
        for (let i = 1; i < r.rows.length; i++) if (Number(r.rows[i-1][rev]) < Number(r.rows[i][rev])) return false;
        return true;
      },
      hint: "Six clauses in the right order: SELECT, FROM, WHERE (Q1 date range), GROUP BY branch_id, HAVING (min 50 txns), ORDER BY revenue DESC, LIMIT 5.",
      lines: walkLines([
        ["SELECT branch_id,", "Group-by column."],
        ["       COUNT(*) AS txn_count,", "Count of transactions per branch."],
        ["       SUM(amount) AS revenue", "Total revenue per branch."],
        ["FROM transactions", "Source."],
        ["WHERE txn_date BETWEEN '2024-01-01' AND '2024-03-31'", "Row-level filter happens first — scope to Q1."],
        ["GROUP BY branch_id", "One row per branch."],
        ["HAVING COUNT(*) >= 50", "Group-level filter — minimum transaction count. HAVING filters after aggregation."],
        ["ORDER BY revenue DESC", "Highest revenue first."],
        ["LIMIT 5;", "Top 5 branches."],
      ])
    }
  };

  // ===== Seed =====
  window.SEEDS[4] = (() => {
    const rand = window.makeRng(415);
    const countries = ["SG", "MY", "ID", "TH", "PH"];
    const categories = ["Electronics", "Fashion", "Home", "Beauty", "Sports", "Grocery"];
    const regions = ["SEA", "JP", "TW", "KR", "HK", "US"];
    const statuses = ["paid", "pending", "declined", "refunded"];

    // orders for guided
    const orderRows = [];
    for (let i = 0; i < 340; i++) {
      const id = 3000 + i;
      const uid = 700 + Math.floor(rand() * 100);
      const d = new Date("2024-01-01").getTime() + Math.floor(rand() * 90) * 86400000;
      const date = new Date(d).toISOString().slice(0, 10);
      const amount = Math.round((rand() * 400 + 15) * 100) / 100;
      const country = countries[Math.floor(rand() * countries.length)];
      const status = statuses[Math.floor(rand() * statuses.length)];
      orderRows.push({ id, uid, date, amount, country, status });
    }

    // orders_with_category for P2 — designed so ~3-4 categories clear 50k
    const catOrderRows = [];
    for (let i = 0; i < 600; i++) {
      const id = 6000 + i;
      const cat = categories[Math.floor(rand() * categories.length)];
      // skew: Electronics + Fashion big, Sports small
      const multiplier = cat === "Electronics" ? 3 : cat === "Fashion" ? 2.2 : cat === "Home" ? 1.5 : cat === "Beauty" ? 1.1 : cat === "Grocery" ? 0.9 : 0.5;
      const amount = Math.round((rand() * 300 + 20) * multiplier * 100) / 100;
      const country = countries[Math.floor(rand() * countries.length)];
      catOrderRows.push({ id, cat, amount, country });
    }

    // sessions for P3 — TikTok growth
    const sessionRows = [];
    for (let i = 0; i < 900; i++) {
      const id = 100000 + i;
      const uid = 900 + Math.floor(rand() * 150);
      const region = regions[Math.floor(rand() * regions.length)];
      const d = new Date("2024-03-01").getTime() + Math.floor(rand() * 30) * 86400000;
      const started = new Date(d).toISOString().slice(0, 19);
      sessionRows.push({ id, uid, region, started });
    }

    // transactions w/ branch_id for Boss
    const txnRows = [];
    for (let i = 0; i < 900; i++) {
      const id = 70000 + i;
      const uid = 1000 + Math.floor(rand() * 200);
      const branch = 1 + Math.floor(rand() * 12);
      const d = new Date("2023-12-01").getTime() + Math.floor(rand() * 150) * 86400000;
      const date = new Date(d).toISOString().slice(0, 10);
      const amount = Math.round(Math.pow(10, 1 + rand() * 3.5) * 100) / 100;
      const status = statuses[Math.floor(rand() * statuses.length)];
      txnRows.push({ id, uid, branch, amount, date, status });
    }

    return `DROP TABLE IF EXISTS orders;
CREATE TABLE orders (order_id INTEGER PRIMARY KEY, user_id INTEGER, order_date TEXT, amount REAL, country TEXT, status TEXT);
INSERT INTO orders VALUES
${orderRows.map(r => `(${r.id}, ${r.uid}, '${r.date}', ${r.amount}, '${r.country}', '${r.status}')`).join(",\n")};

DROP TABLE IF EXISTS orders_with_category;
CREATE TABLE orders_with_category (order_id INTEGER PRIMARY KEY, category TEXT, amount REAL, country TEXT);
INSERT INTO orders_with_category VALUES
${catOrderRows.map(r => `(${r.id}, '${r.cat}', ${r.amount}, '${r.country}')`).join(",\n")};

DROP TABLE IF EXISTS sessions;
CREATE TABLE sessions (session_id INTEGER PRIMARY KEY, user_id INTEGER, region TEXT, started_at TEXT);
INSERT INTO sessions VALUES
${sessionRows.map(r => `(${r.id}, ${r.uid}, '${r.region}', '${r.started}')`).join(",\n")};

DROP TABLE IF EXISTS transactions;
CREATE TABLE transactions (txn_id INTEGER PRIMARY KEY, user_id INTEGER, branch_id INTEGER, amount REAL, txn_date TEXT, status TEXT);
INSERT INTO transactions VALUES
${txnRows.map(r => `(${r.id}, ${r.uid}, ${r.branch}, ${r.amount}, '${r.date}', '${r.status}')`).join(",\n")};`;
  })();
})();
