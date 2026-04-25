/* global window */
// Chapter 6 — Subqueries & CTEs (scalar, IN, correlated, WITH, readability)
// Scenarios: Shopee above-avg, DBS top-10% spenders, TikTok repeat-posters

(function () {
  const walkLines = window.walkLines;

  window.CHAPTERS_FULL[6] = {
    id: 6,
    title: "Subqueries & CTEs",
    subtitle: "Nest queries · WITH clauses · readable multi-step logic",
    concept: {
      dek: "When a single query gets too dense to read — or when you need to reference a calculated value inside a larger query — you break it into parts. Subqueries and CTEs are how.",
      body: [
        { kind: "h2", text: "Subquery — a query inside a query" },
        { kind: "p", text: "Anywhere a value or table is expected, you can use a subquery — a parenthesized SELECT that returns it." },
        { kind: "code", text: "-- Scalar subquery: returns one value\nSELECT name\nFROM users\nWHERE signup_date = (SELECT MIN(signup_date) FROM users);" },
        { kind: "code", text: "-- IN subquery: returns a list\nSELECT *\nFROM orders\nWHERE user_id IN (SELECT user_id FROM users WHERE country = 'SG');" },
        { kind: "h2", text: "CTE — WITH clause" },
        { kind: "p", text: "A CTE (Common Table Expression) is a named subquery defined at the top. It reads top-to-bottom, like a script — massively more readable than deeply nested subqueries." },
        { kind: "code", text: "WITH user_totals AS (\n  SELECT user_id, SUM(amount) AS total\n  FROM orders\n  GROUP BY user_id\n)\nSELECT * FROM user_totals\nWHERE total > 1000;" },
        { kind: "p", text: "You can chain multiple CTEs, each referencing earlier ones. This is how production analytics queries are written." },
        { kind: "code", text: "WITH\nhigh_value AS (\n  SELECT user_id, SUM(amount) AS total\n  FROM orders GROUP BY user_id\n  HAVING SUM(amount) > 1000\n),\nwith_country AS (\n  SELECT h.*, u.country\n  FROM high_value h\n  INNER JOIN users u ON h.user_id = u.user_id\n)\nSELECT country, COUNT(*) AS vip_count\nFROM with_country\nGROUP BY country;" },
        { kind: "h2", text: "When to use which" },
        { kind: "ul", items: [
          "<strong>Scalar subquery</strong>: when you need a single computed value inline (avg, max, count).",
          "<strong>IN subquery</strong>: when you need a list of matching keys — often interchangeable with a JOIN.",
          "<strong>CTE</strong>: when logic is multi-step or you reuse the same intermediate result. Default to CTEs for any query with 3+ logical steps.",
        ]},
        { kind: "gotcha", title: "Anti-patterns", items: [
          "Deeply nested subqueries (3+ levels). Unreadable 6 months later. Refactor to CTEs.",
          "Correlated subquery running per-row when a JOIN would work — can be 100× slower on big tables.",
          "<code>WHERE amount &gt; (SELECT AVG(amount) FROM orders)</code> — fine. <code>WHERE amount &gt; AVG(amount)</code> — wrong, AVG isn't allowed in WHERE."
        ]}
      ]
    },
    guided: {
      scenario: "Shopee · Finance ad-hoc at 5pm Friday",
      story: "<strong>You're a Finance Analyst at Shopee.</strong> The CFO just Slacked you: \"Which orders were above our average basket this month? I want to see who's driving the mix-up.\" She needs the answer before she boards a flight at 7pm.",
      tables: [{ name: "orders", schema: "(order_id, user_id, amount, order_date)" }],
      sample: {
        cols: ["orders", ""],
        rows: [[ "340 rows, amounts range $12–$2,400", "Average is around $180" ]]
      },
      question: "Return <code>order_id</code>, <code>user_id</code>, <code>amount</code> for orders with <code>amount</code> above the overall average amount (use a scalar subquery).",
      lines: [
        { code: "SELECT order_id, user_id, amount", teach: "Three columns the CFO cares about." },
        { code: "FROM orders", teach: "Source." },
        { code: "WHERE amount > (", teach: "A scalar subquery is parenthesized and returns exactly one value. Here, a single number: the overall average." },
        { code: "  SELECT AVG(amount)", teach: "<code>AVG</code> produces one number when there's no <code>GROUP BY</code>. Perfect for use as a scalar." },
        { code: "  FROM orders", teach: "Same source. The subquery can reference the same table (this one isn't correlated — it doesn't reference the outer row)." },
        { code: ");", teach: "Close the subquery parenthesis, semicolon to end. SQLite runs the inner query once and plugs in the result." }
      ],
      solution: "SELECT order_id, user_id, amount\nFROM orders\nWHERE amount > (\n  SELECT AVG(amount)\n  FROM orders\n);",
      expected: { cols: ["order_id", "user_id", "amount"], rows: [] }
    },
    practice: [
      {
        id: "p6-1",
        title: "DBS — users who transacted in both Jan and Feb",
        scenario: "DBS · Retention",
        question: "<strong>You're on DBS Retention.</strong> Find users who made at least one transaction in <strong>January 2024</strong> <strong>and</strong> at least one in <strong>February 2024</strong>. Return just <code>user_id</code>. Use <code>IN</code> subqueries.",
        tables: [{ name: "transactions", schema: "(txn_id, user_id, amount, txn_date)" }],
        steps: [
          {
            label: "Two IN subqueries",
            teach: "Two separate filters — <code>user_id IN (...)</code> for January users, <code>AND user_id IN (...)</code> for February users. The intersection is users active in both.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 1 && r.cols.includes("user_id") && r.rows.length > 3,
            expectMatches: [/in\s*\(/i],
            hint: "<code>SELECT DISTINCT user_id FROM transactions WHERE user_id IN (SELECT user_id FROM transactions WHERE txn_date LIKE '2024-01%') AND user_id IN (SELECT user_id FROM transactions WHERE txn_date LIKE '2024-02%');</code>",
            lines: walkLines([
              ["SELECT DISTINCT user_id", "DISTINCT prevents duplicates — a user might appear many times in <code>transactions</code>."],
              ["FROM transactions", "Outer source."],
              ["WHERE user_id IN (", "First IN filter — \"only keep users whose user_id shows up in this list.\""],
              ["  SELECT user_id FROM transactions WHERE txn_date LIKE '2024-01%'", "Inner query 1 — users active in January. Returns a list of user_ids."],
              [")", "Close filter 1."],
              ["  AND user_id IN (", "Second IN filter — must also appear in this list."],
              ["    SELECT user_id FROM transactions WHERE txn_date LIKE '2024-02%'", "Users active in February."],
              ["  );", "Close filter 2 and the statement. Both conditions must hold → users active in both months."],
            ])
          }
        ],
        solution: "SELECT DISTINCT user_id\nFROM transactions\nWHERE user_id IN (\n  SELECT user_id FROM transactions WHERE txn_date LIKE '2024-01%'\n)\n  AND user_id IN (\n    SELECT user_id FROM transactions WHERE txn_date LIKE '2024-02%'\n  );"
      },
      {
        id: "p6-2",
        title: "Shopee — top-10% customers by spend",
        scenario: "Shopee · VIP Program",
        question: "<strong>You're on Shopee's VIP Program team.</strong> Identify the <strong>top 10% of customers by total spend</strong> and return their <code>user_id</code> and <code>total_spend</code>. Use a CTE so the logic is readable. Hint: compute each user's total, then filter to the top decile using <code>ORDER BY</code> + <code>LIMIT</code> at the customer count / 10.",
        tables: [{ name: "orders", schema: "(order_id, user_id, amount, order_date)" }],
        steps: [
          {
            label: "CTE: user_totals",
            teach: "Start with a CTE that aggregates each user's total. Then SELECT from it with ORDER BY + LIMIT to keep the top decile.",
            starter: "",
            checkResult: (r) => {
              if (!r || r.cols.length !== 2) return false;
              if (!r.cols.includes("user_id") || !r.cols.includes("total_spend")) return false;
              const idx = r.cols.indexOf("total_spend");
              for (let i = 1; i < r.rows.length; i++) if (Number(r.rows[i-1][idx]) < Number(r.rows[i][idx])) return false;
              // there are ~80 users; top 10% = 8 rows
              return r.rows.length >= 6 && r.rows.length <= 12;
            },
            expectMatches: [/with\s+/i, /limit/i],
            hint: "<code>WITH user_totals AS (SELECT user_id, SUM(amount) AS total_spend FROM orders GROUP BY user_id) SELECT * FROM user_totals ORDER BY total_spend DESC LIMIT 8;</code>",
            lines: walkLines([
              ["WITH user_totals AS (", "Declare the CTE. <code>user_totals</code> will hold the per-user spend rollup."],
              ["  SELECT user_id, SUM(amount) AS total_spend", "Aggregate."],
              ["  FROM orders", "Source."],
              ["  GROUP BY user_id", "One row per user."],
              [")", "CTE body ends. You can now <em>SELECT from user_totals</em> as if it were a real table."],
              ["SELECT user_id, total_spend", "Pull what we need."],
              ["FROM user_totals", "From the CTE."],
              ["ORDER BY total_spend DESC", "Highest first."],
              ["LIMIT 8;", "Top ~10% of ~80 users. For a generic solution you'd use window functions (NTILE / PERCENT_RANK) but those are out of scope here."],
            ])
          }
        ],
        solution: "WITH user_totals AS (\n  SELECT user_id, SUM(amount) AS total_spend\n  FROM orders\n  GROUP BY user_id\n)\nSELECT user_id, total_spend\nFROM user_totals\nORDER BY total_spend DESC\nLIMIT 8;"
      },
      {
        id: "p6-3",
        title: "TikTok — creators outperforming their region average",
        scenario: "TikTok · Trust & Safety",
        question: "<strong>You're on TikTok's Trust & Safety team.</strong> For anti-fraud: find creators whose <code>watch_hours</code> are <strong>above the average for their own region</strong>. Return <code>handle</code>, <code>region</code>, <code>watch_hours</code>. Use a correlated subquery.",
        tables: [{ name: "creators", schema: "(creator_id, handle, region, watch_hours)" }],
        steps: [
          {
            label: "Correlated subquery",
            teach: "A <em>correlated</em> subquery references the outer query's row. For each creator, compare their watch_hours to the average of their own region. The inner query runs once per outer row.",
            starter: "",
            checkResult: (r) => {
              if (!r || r.cols.length !== 3) return false;
              if (!["handle", "region", "watch_hours"].every(c => r.cols.includes(c))) return false;
              return r.rows.length > 5;
            },
            hint: "<code>SELECT handle, region, watch_hours FROM creators c WHERE watch_hours > (SELECT AVG(watch_hours) FROM creators WHERE region = c.region);</code>",
            lines: walkLines([
              ["SELECT handle, region, watch_hours", "Three columns."],
              ["FROM creators c", "Alias <code>c</code> for the outer table — we'll reference it from the inner query."],
              ["WHERE watch_hours > (", "Scalar compare."],
              ["  SELECT AVG(watch_hours)", "Region-specific average."],
              ["  FROM creators", "Same table, but not aliased here."],
              ["  WHERE region = c.region", "The <strong>correlation</strong>: <code>c.region</code> refers to the outer row's region. So the inner query's answer changes per outer row."],
              [");", "Close. Performance warning: on huge tables, this runs the inner query once per outer row. A JOIN to a pre-computed regional-average CTE is often faster."],
            ])
          }
        ],
        solution: "SELECT handle, region, watch_hours\nFROM creators c\nWHERE watch_hours > (\n  SELECT AVG(watch_hours)\n  FROM creators\n  WHERE region = c.region\n);"
      }
    ],
    boss: {
      id: "p6-boss",
      scenario: "OCBC · Cohort revenue for the board deck",
      question: "<strong>You're a Senior Analyst at OCBC preparing the board deck.</strong> For each signup month in Q1 2024, report: the <code>signup_month</code> (as <code>'YYYY-MM'</code>), the number of users who signed up that month (<code>cohort_size</code>), and the total transaction revenue from that cohort <em>within their first 30 days</em> (<code>first_month_revenue</code>). Use CTEs. Sort by <code>signup_month</code>.",
      tables: [
        { name: "users", schema: "(user_id, name, signup_date)" },
        { name: "transactions", schema: "(txn_id, user_id, amount, txn_date)" }
      ],
      solution: "WITH q1_users AS (\n  SELECT user_id, signup_date, substr(signup_date, 1, 7) AS signup_month\n  FROM users\n  WHERE signup_date BETWEEN '2024-01-01' AND '2024-03-31'\n),\nfirst_month_txn AS (\n  SELECT u.signup_month, u.user_id, t.amount\n  FROM q1_users u\n  LEFT JOIN transactions t\n    ON t.user_id = u.user_id\n   AND t.txn_date BETWEEN u.signup_date AND date(u.signup_date, '+30 days')\n)\nSELECT signup_month,\n       COUNT(DISTINCT user_id) AS cohort_size,\n       COALESCE(SUM(amount), 0) AS first_month_revenue\nFROM first_month_txn\nGROUP BY signup_month\nORDER BY signup_month;",
      expected: { cols: ["signup_month", "cohort_size", "first_month_revenue"] },
      checkResult: (r) => {
        if (!r || r.cols.length !== 3) return false;
        const want = ["signup_month", "cohort_size", "first_month_revenue"];
        if (!want.every(c => r.cols.includes(c))) return false;
        if (r.rows.length !== 3) return false;
        const mIdx = r.cols.indexOf("signup_month");
        const months = r.rows.map(row => row[mIdx]);
        const want_months = ["2024-01", "2024-02", "2024-03"];
        return want_months.every(m => months.includes(m));
      },
      hint: "Two CTEs: (1) <code>q1_users</code> — users who signed up in Q1, with a <code>signup_month</code> derived by <code>substr(signup_date, 1, 7)</code>. (2) <code>first_month_txn</code> — LEFT JOIN transactions where <code>txn_date BETWEEN u.signup_date AND date(u.signup_date, '+30 days')</code>. Final SELECT does <code>GROUP BY signup_month</code> with <code>COUNT(DISTINCT user_id)</code> and <code>COALESCE(SUM(amount), 0)</code>.",
      lines: walkLines([
        ["WITH q1_users AS (", "First CTE: Q1 signups with a derived month column."],
        ["  SELECT user_id, signup_date, substr(signup_date, 1, 7) AS signup_month", "<code>substr(signup_date, 1, 7)</code> grabs <code>'YYYY-MM'</code> from an ISO date string. SQLite's string functions are 1-indexed."],
        ["  FROM users", "Source."],
        ["  WHERE signup_date BETWEEN '2024-01-01' AND '2024-03-31'", "Q1 filter."],
        ["),", "Close first CTE. Chain next with comma."],
        ["first_month_txn AS (", "Second CTE: attach each user's first-30-days transactions."],
        ["  SELECT u.signup_month, u.user_id, t.amount", "Keep signup_month for later grouping, keep user_id for COUNT DISTINCT, keep amount for SUM."],
        ["  FROM q1_users u", "From the first CTE."],
        ["  LEFT JOIN transactions t", "LEFT JOIN so users with no transactions still contribute to <code>cohort_size</code>."],
        ["    ON t.user_id = u.user_id", "Standard join key."],
        ["   AND t.txn_date BETWEEN u.signup_date AND date(u.signup_date, '+30 days')", "Date-range condition <em>in the ON clause</em>, not WHERE — so non-matching rows become NULL instead of being dropped. <code>date(x, '+30 days')</code> is SQLite's date arithmetic."],
        ["),", "Close second CTE."],
        ["SELECT signup_month,", "Group-by column."],
        ["       COUNT(DISTINCT user_id) AS cohort_size,", "Users in the cohort. DISTINCT because each user has multiple joined rows (one per transaction)."],
        ["       COALESCE(SUM(amount), 0) AS first_month_revenue", "<code>COALESCE(x, 0)</code> replaces NULL with 0 — relevant for cohorts where no one transacted yet."],
        ["FROM first_month_txn", "From CTE 2."],
        ["GROUP BY signup_month", "One row per cohort month."],
        ["ORDER BY signup_month;", "Chronological order."],
      ])
    }
  };

  // ===== Seed =====
  window.SEEDS[6] = (() => {
    const rand = window.makeRng(613);
    const regions = ["SEA", "JP", "TW", "KR", "HK"];
    const names = ["Wei Ming", "Aisha", "Ravi", "Ming Hui", "Sarah", "David", "Priya", "Kenji", "Emma", "Jun Ho"];

    // orders for guided + p2
    const orderRows = [];
    for (let i = 0; i < 340; i++) {
      const id = 5000 + i;
      const uid = 1100 + Math.floor(rand() * 80);
      const d = new Date("2024-02-01").getTime() + Math.floor(rand() * 28) * 86400000;
      const amount = Math.round((rand() * 400 + 12) * 100) / 100;
      orderRows.push({ id, uid, amount, date: new Date(d).toISOString().slice(0,10) });
    }
    // guarantee some big spenders (top decile)
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 8; j++) {
        orderRows.push({ id: 90000 + i*10 + j, uid: 1180 + i, amount: 500 + j * 50, date: "2024-02-15" });
      }
    }

    // transactions for p1 — users active in Jan only, Feb only, or both
    const txnRows = [];
    for (let u = 2000; u < 2080; u++) {
      // assign behavior
      const r = rand();
      const pattern = r < 0.3 ? "both" : r < 0.55 ? "jan_only" : r < 0.8 ? "feb_only" : "other_month";
      const nTxn = 1 + Math.floor(rand() * 4);
      for (let k = 0; k < nTxn; k++) {
        let month;
        if (pattern === "both") month = k % 2 === 0 ? "2024-01" : "2024-02";
        else if (pattern === "jan_only") month = "2024-01";
        else if (pattern === "feb_only") month = "2024-02";
        else month = "2024-03";
        const day = String(1 + Math.floor(rand() * 27)).padStart(2, '0');
        const amount = Math.round(Math.pow(10, 1 + rand() * 3) * 100) / 100;
        txnRows.push({ id: 60000 + txnRows.length, uid: u, amount, date: `${month}-${day}` });
      }
    }

    // creators for p3 — watch hours with regional distribution
    const creatorRows = [];
    for (let i = 0; i < 60; i++) {
      const id = 8000 + i;
      const region = regions[Math.floor(rand() * regions.length)];
      // different baseline per region to make "above regional avg" meaningful
      const baseline = { SEA: 15000, JP: 40000, TW: 20000, KR: 30000, HK: 12000 }[region];
      const watch = Math.floor(baseline * (0.3 + rand() * 2.0));
      creatorRows.push({ id, handle: `@creator_${id}`, region, watch });
    }

    // Boss seeds — users + transactions w/ signup + ongoing txns
    const bossUserRows = [];
    for (let i = 0; i < 90; i++) {
      const uid = 3000 + i;
      const name = names[i % names.length] + " " + String.fromCharCode(65 + (i % 26));
      // signups spread across Q1 2024
      const d = new Date("2024-01-05").getTime() + Math.floor(rand() * 85) * 86400000;
      bossUserRows.push({ uid, name, signup: new Date(d).toISOString().slice(0,10) });
    }
    const bossTxnRows = [];
    for (let i = 0; i < 400; i++) {
      const uid = bossUserRows[Math.floor(rand() * bossUserRows.length)].uid;
      const u = bossUserRows.find(r => r.uid === uid);
      // transactions within 60 days of signup (so some are within 30 days, some after)
      const d = new Date(u.signup).getTime() + Math.floor(rand() * 60) * 86400000;
      const amount = Math.round(Math.pow(10, 1 + rand() * 3) * 100) / 100;
      bossTxnRows.push({ id: 70000 + i, uid, amount, date: new Date(d).toISOString().slice(0,10) });
    }

    return `DROP TABLE IF EXISTS orders;
CREATE TABLE orders (order_id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL, order_date TEXT);
INSERT INTO orders VALUES
${orderRows.map(r => `(${r.id}, ${r.uid}, ${r.amount}, '${r.date}')`).join(",\n")};

DROP TABLE IF EXISTS transactions;
CREATE TABLE transactions (txn_id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL, txn_date TEXT);
INSERT INTO transactions VALUES
${txnRows.map(r => `(${r.id}, ${r.uid}, ${r.amount}, '${r.date}')`).join(",\n")},
${bossTxnRows.map(r => `(${r.id}, ${r.uid}, ${r.amount}, '${r.date}')`).join(",\n")};

DROP TABLE IF EXISTS creators;
CREATE TABLE creators (creator_id INTEGER PRIMARY KEY, handle TEXT, region TEXT, watch_hours INTEGER);
INSERT INTO creators VALUES
${creatorRows.map(r => `(${r.id}, '${r.handle}', '${r.region}', ${r.watch})`).join(",\n")};

DROP TABLE IF EXISTS users;
CREATE TABLE users (user_id INTEGER PRIMARY KEY, name TEXT, signup_date TEXT);
INSERT INTO users VALUES
${bossUserRows.map(r => `(${r.uid}, '${r.name.replace(/'/g, "''")}', '${r.signup}')`).join(",\n")};`;
  })();
})();
