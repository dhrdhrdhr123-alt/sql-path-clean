/* global window */
// Chapter 3 — ORDER BY & LIMIT (sort, paginate, top-N)
// Scenarios: TikTok top creators + Shopee bestsellers + DBS big spenders

(function () {
  const walkLines = window.walkLines;

  window.CHAPTERS_FULL[3] = {
    id: 3,
    title: "ORDER BY & LIMIT",
    subtitle: "Sort results and take the top N",
    concept: {
      dek: "\"Top 10 anything\" is the most-requested report in analytics. ORDER BY + LIMIT is how you deliver it.",
      body: [
        { kind: "p", text: "By default, databases return rows in <em>whatever order is convenient</em> — usually insertion order, but not guaranteed. If you want a consistent ranking, you must <code>ORDER BY</code>." },
        { kind: "h2", text: "Sort one column, or many" },
        { kind: "code", text: "SELECT user_id, amount\nFROM orders\nORDER BY amount DESC;" },
        { kind: "p", text: "<code>ASC</code> (ascending) is the default. <code>DESC</code> (descending) flips it. Sort by multiple columns by listing them, comma-separated — each can have its own direction." },
        { kind: "code", text: "-- primary sort: country (A-Z), tiebreaker: amount (high to low)\nORDER BY country ASC, amount DESC;" },
        { kind: "h2", text: "Top N with LIMIT" },
        { kind: "p", text: "<code>LIMIT N</code> caps the row count. Almost always paired with <code>ORDER BY</code> — otherwise the \"top 10\" is random." },
        { kind: "code", text: "SELECT user_id, SUM(amount) AS total\nFROM orders\nGROUP BY user_id\nORDER BY total DESC\nLIMIT 10;" },
        { kind: "h2", text: "Pagination with OFFSET" },
        { kind: "p", text: "<code>LIMIT 20 OFFSET 40</code> skips the first 40 rows and returns the next 20 — page 3 if pages are 20 each." },
        { kind: "gotcha", title: "Things that burn people", items: [
          "Forgetting <code>ORDER BY</code> before <code>LIMIT</code>. \"Top 10\" without a sort is meaningless.",
          "Using <code>ORDER BY 1</code> — positional sort by the 1st selected column. Works but brittle; if someone adds a column, your sort silently changes.",
          "Mixing <code>NULL</code>s in sorts: SQLite places NULLs first by default. Different engines differ. Use <code>NULLS FIRST/LAST</code> or filter NULLs out explicitly."
        ]}
      ]
    },
    guided: {
      scenario: "TikTok Growth · Monday morning dashboard",
      story: "<strong>You're a Product Analyst at TikTok / ByteDance</strong>. The head of Creator Partnerships opens her Monday review with one question: \"Who are our top 5 creators by watch time this week?\" Your queue is full, so you need this in 30 seconds.",
      tables: [{ name: "creators", schema: "(creator_id, handle, watch_hours, region)" }],
      sample: {
        cols: ["creator_id", "handle", "watch_hours", "region"],
        rows: [
          [501, "@foodie_sg", 12400, "SEA"],
          [502, "@dance_tokyo", 89500, "JP"],
          [503, "@cooking_malay", 34100, "SEA"],
          [504, "@gadget_tw", 22800, "TW"],
          [505, "@makeup_bkk", 56200, "SEA"],
        ]
      },
      question: "Return the <strong>top 5 creators</strong> by <code>watch_hours</code>, highest first. Include <code>handle</code>, <code>watch_hours</code>, <code>region</code>.",
      lines: [
        { code: "SELECT handle, watch_hours, region", teach: "Three columns Creator Partnerships cares about. No need for <code>creator_id</code> in this view." },
        { code: "FROM creators", teach: "Source table." },
        { code: "ORDER BY watch_hours DESC", teach: "<code>DESC</code> sorts highest-first. Without DESC, you'd get the <em>bottom</em> 5 — a classic \"I meant top, not bottom\" Slack embarrassment." },
        { code: "LIMIT 5;", teach: "Cap at 5 rows. Combined with <code>ORDER BY ... DESC</code>, this is the canonical top-N pattern." }
      ],
      solution: "SELECT handle, watch_hours, region\nFROM creators\nORDER BY watch_hours DESC\nLIMIT 5;",
      expected: { cols: ["handle", "watch_hours", "region"], rows: [] }
    },
    practice: [
      {
        id: "p3-1",
        title: "Shopee — slowest-moving SKUs",
        scenario: "Shopee · Category Manager",
        question: "<strong>You're a Category Manager at Shopee SG.</strong> Merchandising wants the <strong>10 slowest-selling SKUs</strong> (fewest units sold) so we can flag them for markdown. Return <code>sku</code>, <code>units_sold</code> — sorted ascending, limited to 10.",
        tables: [{ name: "products", schema: "(sku, name, category, units_sold, price)" }],
        steps: [
          {
            label: "Sort ascending",
            teach: "Pull <code>sku</code> and <code>units_sold</code>, sorted from lowest to highest — that puts the slowest movers at the top.",
            starter: "",
            checkResult: (r) => {
              if (!r || r.cols.length !== 2 || !r.cols.includes("units_sold")) return false;
              const idx = r.cols.indexOf("units_sold");
              for (let i = 1; i < r.rows.length; i++) {
                if (Number(r.rows[i-1][idx]) > Number(r.rows[i][idx])) return false;
              }
              return r.rows.length > 10;
            },
            hint: "<code>SELECT sku, units_sold FROM products ORDER BY units_sold ASC;</code>",
            lines: walkLines([
              ["SELECT sku, units_sold", "Two columns."],
              ["FROM products", "Source table."],
              ["ORDER BY units_sold ASC;", "Ascending — smallest first. <code>ASC</code> is the default so you can drop it, but being explicit is a good habit."],
            ])
          },
          {
            label: "Cap at 10",
            teach: "Now cap at 10 rows with <code>LIMIT</code>. This is the standard \"bottom N\" pattern.",
            starter: "SELECT sku, units_sold\nFROM products\nORDER BY units_sold ASC;",
            checkResult: (r) => r && r.rows.length === 10 && r.cols.length === 2,
            hint: "Add <code>LIMIT 10</code> at the end, before the semicolon.",
            lines: walkLines([
              ["SELECT sku, units_sold", "Same columns."],
              ["FROM products", "Same table."],
              ["ORDER BY units_sold ASC", "Sort ascending."],
              ["LIMIT 10;", "Cap at 10 rows. LIMIT comes last in the clause order."],
            ])
          }
        ],
        solution: "SELECT sku, units_sold\nFROM products\nORDER BY units_sold ASC\nLIMIT 10;"
      },
      {
        id: "p3-2",
        title: "DBS — biggest transfers this week",
        scenario: "DBS · Wealth Management",
        question: "<strong>You're a Data Analyst on DBS Wealth Management.</strong> Your relationship managers want the top <strong>20</strong> biggest transfers this month. Sort by <code>amount</code> descending. Return <code>txn_id</code>, <code>user_id</code>, <code>amount</code>, <code>txn_date</code>.",
        tables: [{ name: "transactions", schema: "(txn_id, user_id, amount, txn_date, country, status)" }],
        steps: [
          {
            label: "Select and sort",
            teach: "Start by pulling the four columns sorted by <code>amount DESC</code>. We'll add the limit next.",
            starter: "",
            checkResult: (r) => {
              if (!r || r.cols.length !== 4) return false;
              const idx = r.cols.indexOf("amount");
              for (let i = 1; i < r.rows.length; i++) {
                if (Number(r.rows[i-1][idx]) < Number(r.rows[i][idx])) return false;
              }
              return r.rows.length > 20;
            },
            hint: "<code>SELECT txn_id, user_id, amount, txn_date FROM transactions ORDER BY amount DESC;</code>",
            lines: walkLines([
              ["SELECT txn_id, user_id, amount, txn_date", "Four columns."],
              ["FROM transactions", "Source."],
              ["ORDER BY amount DESC;", "Biggest first."],
            ])
          },
          {
            label: "Top 20",
            teach: "Cap it at 20.",
            starter: "SELECT txn_id, user_id, amount, txn_date\nFROM transactions\nORDER BY amount DESC;",
            checkResult: (r) => r && r.rows.length === 20,
            hint: "Add <code>LIMIT 20</code>",
            lines: walkLines([
              ["SELECT txn_id, user_id, amount, txn_date", "Same."],
              ["FROM transactions", "Same."],
              ["ORDER BY amount DESC", "Same."],
              ["LIMIT 20;", "20 rows only."],
            ])
          }
        ],
        solution: "SELECT txn_id, user_id, amount, txn_date\nFROM transactions\nORDER BY amount DESC\nLIMIT 20;"
      },
      {
        id: "p3-3",
        title: "Shopee — page 3 of bestsellers",
        scenario: "Shopee · Website Team",
        question: "<strong>You're a Data Engineer on Shopee's website team.</strong> The bestsellers page shows 20 products per page. The frontend calls the API for <strong>page 3</strong> — which means rows 41–60 when sorted by <code>units_sold</code> descending. Return <code>sku</code>, <code>name</code>, <code>units_sold</code>.",
        tables: [{ name: "products", schema: "(sku, name, category, units_sold, price)" }],
        steps: [
          {
            label: "Full sort first",
            teach: "Start with the full sorted result — we'll slice to page 3 in the next step.",
            starter: "",
            checkResult: (r) => {
              if (!r || r.cols.length !== 3) return false;
              const idx = r.cols.indexOf("units_sold");
              for (let i = 1; i < r.rows.length; i++) {
                if (Number(r.rows[i-1][idx]) < Number(r.rows[i][idx])) return false;
              }
              return r.rows.length > 60;
            },
            hint: "<code>SELECT sku, name, units_sold FROM products ORDER BY units_sold DESC;</code>",
            lines: walkLines([
              ["SELECT sku, name, units_sold", "Three columns."],
              ["FROM products", "Source."],
              ["ORDER BY units_sold DESC;", "Bestsellers = highest units_sold first."],
            ])
          },
          {
            label: "Paginate to page 3",
            teach: "Page 3 means skip pages 1 and 2 (40 rows) and take the next 20. Use <code>LIMIT 20 OFFSET 40</code>.",
            starter: "SELECT sku, name, units_sold\nFROM products\nORDER BY units_sold DESC;",
            checkResult: (r) => r && r.rows.length === 20 && r.cols.length === 3,
            expectMatches: [/limit\s+20/i, /offset\s+40/i],
            hint: "<code>LIMIT 20 OFFSET 40</code>",
            lines: walkLines([
              ["SELECT sku, name, units_sold", "Same."],
              ["FROM products", "Same."],
              ["ORDER BY units_sold DESC", "Same sort."],
              ["LIMIT 20 OFFSET 40;", "<code>OFFSET</code> skips rows. Formula: <code>OFFSET = (page_number - 1) * page_size</code>. So page 3 with page size 20 → offset 40. Common mistake: using offset 60 because \"page 3 starts at 60\" — no, the first row of page 3 is the 41st, so you skip 40."],
            ])
          }
        ],
        solution: "SELECT sku, name, units_sold\nFROM products\nORDER BY units_sold DESC\nLIMIT 20 OFFSET 40;"
      }
    ],
    boss: {
      id: "p3-boss",
      scenario: "Tencent Pay · Weekly exec summary",
      question: "<strong>You're a Senior Data Analyst at Tencent Pay.</strong> The CEO wants a weekly \"whales\" report — the <strong>top 15 users</strong> by total transaction amount during <strong>March 2024</strong>. Return <code>user_id</code> and each user's total (aliased as <code>total_amount</code>), sorted by total descending. Tiebreak by <code>user_id</code> ascending (deterministic ordering).",
      tables: [{ name: "transactions", schema: "(txn_id, user_id, amount, txn_date, country, status)" }],
      solution: "SELECT user_id, SUM(amount) AS total_amount\nFROM transactions\nWHERE txn_date BETWEEN '2024-03-01' AND '2024-03-31'\nGROUP BY user_id\nORDER BY total_amount DESC, user_id ASC\nLIMIT 15;",
      expected: { cols: ["user_id", "total_amount"] },
      checkResult: (r) => {
        if (!r) return false;
        if (r.cols.length !== 2) return false;
        if (!r.cols.includes("user_id") || !r.cols.includes("total_amount")) return false;
        if (r.rows.length !== 15) return false;
        const idx = r.cols.indexOf("total_amount");
        for (let i = 1; i < r.rows.length; i++) {
          if (Number(r.rows[i-1][idx]) < Number(r.rows[i][idx])) return false;
        }
        return true;
      },
      hint: "You'll need <code>GROUP BY user_id</code> to aggregate, <code>SUM(amount) AS total_amount</code>, then <code>ORDER BY total_amount DESC, user_id ASC</code>, then <code>LIMIT 15</code>. Don't forget the <code>WHERE</code> for the March window.",
      lines: walkLines([
        ["SELECT user_id, SUM(amount) AS total_amount", "We need one row per user, so we aggregate the amounts using <code>SUM</code>. <code>AS total_amount</code> names the output column."],
        ["FROM transactions", "Source table."],
        ["WHERE txn_date BETWEEN '2024-03-01' AND '2024-03-31'", "March 2024 window. BETWEEN is inclusive."],
        ["GROUP BY user_id", "Collapse to one row per user. You'll learn this formally in Chapter 4 — here we're just using it."],
        ["ORDER BY total_amount DESC, user_id ASC", "Primary sort: highest total first. Tiebreaker: lowest user_id first — so two users with identical totals always appear in the same order."],
        ["LIMIT 15;", "Top 15 whales."],
      ])
    }
  };

  // ===== Seed =====
  window.SEEDS[3] = (() => {
    const rand = window.makeRng(307);
    const regions = ["SEA", "JP", "TW", "KR", "HK", "US"];
    const categories = ["Electronics", "Fashion", "Home", "Beauty", "Sports"];
    const statuses = ["paid", "pending", "declined", "refunded"];

    // creators for guided example
    const creatorRows = [];
    for (let i = 0; i < 50; i++) {
      const id = 500 + i;
      const handle = `@creator_${id}`;
      const watch = Math.floor(rand() * 100000 + 1000);
      const region = regions[Math.floor(rand() * regions.length)];
      creatorRows.push({ id, handle, watch, region });
    }
    // ensure some clear top-5 values
    [89500, 82300, 76100, 68500, 62900].forEach((w, i) => {
      creatorRows.push({ id: 600 + i, handle: `@top${i + 1}_creator`, watch: w, region: i % 2 ? "SEA" : "JP" });
    });

    // products (for P1 and P3)
    const productRows = [];
    for (let i = 0; i < 120; i++) {
      const sku = `SKU-${String(10000 + i)}`;
      const name = `Product ${i + 1}`;
      const cat = categories[Math.floor(rand() * categories.length)];
      const units = Math.floor(rand() * 5000);
      const price = Math.round((rand() * 400 + 10) * 100) / 100;
      productRows.push({ sku, name, cat, units, price });
    }

    // transactions (for P2 and Boss) — ensure March 2024 has plenty of data
    const txnRows = [];
    for (let i = 0; i < 500; i++) {
      const id = 50000 + i;
      const uid = 700 + Math.floor(rand() * 80);
      const d = new Date("2024-01-15").getTime() + Math.floor(rand() * 90) * 86400000;
      const date = new Date(d).toISOString().slice(0, 10);
      const amount = Math.round(Math.pow(10, 1 + rand() * 4) * 100) / 100;
      const country = ["SG", "MY", "HK", "TH", "ID"][Math.floor(rand() * 5)];
      const status = statuses[Math.floor(rand() * statuses.length)];
      txnRows.push({ id, uid, amount, date, country, status });
    }

    const creatorSQL = creatorRows.map(r => `(${r.id}, '${r.handle}', ${r.watch}, '${r.region}')`).join(",\n");
    const productSQL = productRows.map(r => `('${r.sku}', '${r.name}', '${r.cat}', ${r.units}, ${r.price})`).join(",\n");
    const txnSQL = txnRows.map(r => `(${r.id}, ${r.uid}, ${r.amount}, '${r.date}', '${r.country}', '${r.status}')`).join(",\n");

    return `DROP TABLE IF EXISTS creators;
CREATE TABLE creators (creator_id INTEGER PRIMARY KEY, handle TEXT, watch_hours INTEGER, region TEXT);
INSERT INTO creators VALUES
${creatorSQL};

DROP TABLE IF EXISTS products;
CREATE TABLE products (sku TEXT PRIMARY KEY, name TEXT, category TEXT, units_sold INTEGER, price REAL);
INSERT INTO products VALUES
${productSQL};

DROP TABLE IF EXISTS transactions;
CREATE TABLE transactions (txn_id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL, txn_date TEXT, country TEXT, status TEXT);
INSERT INTO transactions VALUES
${txnSQL};`;
  })();
})();
