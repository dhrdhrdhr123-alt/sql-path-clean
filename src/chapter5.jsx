/* global window */
// Chapter 5 — JOINs (INNER, LEFT, RIGHT, FULL, self-join, multi-join)
// Scenarios: Shopee orders×users, DBS accounts×txns, TikTok creators×videos

(function () {
  const walkLines = window.walkLines;

  window.CHAPTERS_FULL[5] = {
    id: 5,
    title: "JOINs",
    subtitle: "INNER · LEFT · RIGHT · FULL · self-join · multi-table",
    concept: {
      dek: "Almost every real analytics question spans multiple tables. \"Orders by user name.\" \"Payments per branch.\" \"Videos per creator.\" JOINs are how you stitch them together — and they're the #1 SQL interview topic.",
      body: [
        { kind: "p", text: "Real data is normalized — user info lives in <code>users</code>, orders in <code>orders</code>, products in <code>products</code>. To report on an order with the user's name, you need to <em>join</em> the tables on a shared key (usually an ID)." },
        { kind: "h2", text: "INNER JOIN — only matching rows" },
        { kind: "p", text: "Returns only rows where the key exists in <strong>both</strong> tables. Default when you write just <code>JOIN</code>." },
        { kind: "code", text: "SELECT o.order_id, u.name, o.amount\nFROM orders o\nINNER JOIN users u ON o.user_id = u.user_id;" },
        { kind: "h2", text: "LEFT JOIN — keep all from the left" },
        { kind: "p", text: "Returns every row from the <strong>left</strong> table, with NULL for columns from the right table when there's no match. Use this when you want \"all users, with their orders if any.\"" },
        { kind: "code", text: "SELECT u.user_id, u.name, o.order_id\nFROM users u\nLEFT JOIN orders o ON u.user_id = o.user_id;" },
        { kind: "h2", text: "Finding missing relationships" },
        { kind: "p", text: "Classic pattern: \"users who never ordered.\" LEFT JOIN, then filter where the right table's key is NULL." },
        { kind: "code", text: "SELECT u.user_id, u.name\nFROM users u\nLEFT JOIN orders o ON u.user_id = o.user_id\nWHERE o.order_id IS NULL;" },
        { kind: "h2", text: "Table aliases" },
        { kind: "p", text: "Use short aliases (<code>u</code>, <code>o</code>, <code>t</code>) to keep queries readable. Be explicit with <code>u.name</code> and <code>o.amount</code> — it's required when the column name exists in both tables." },
        { kind: "gotcha", title: "JOIN landmines", items: [
          "<strong>Row explosion</strong>: if one user has 5 orders, a JOIN returns 5 rows with that user. If you then <code>SUM</code> something from the <code>users</code> table, it's 5×. Common error in \"revenue by user\" queries.",
          "<code>INNER JOIN</code> on a nullable key silently drops rows. If some orders have <code>user_id = NULL</code> (guest checkouts?), they disappear.",
          "Forgetting the <code>ON</code> clause → Cartesian product. 1,000 × 500 = 500,000 rows. Your laptop fans will tell you."
        ]}
      ]
    },
    guided: {
      scenario: "Shopee · Monday 'who ordered what' report",
      story: "<strong>You're a Business Analyst at Shopee SG.</strong> Every Monday the Ops team asks: \"Pull yesterday's orders with the customer's name and email — we can't read the report if it's just user IDs.\" The data lives across two tables. Time to join.",
      tables: [
        { name: "orders", schema: "(order_id, user_id, amount, order_date)" },
        { name: "users", schema: "(user_id, name, email, country)" }
      ],
      sample: {
        cols: ["orders", "users"],
        rows: [
          ["orders: 500 rows, keyed by user_id", "users: 180 rows, keyed by user_id"],
        ]
      },
      question: "Return <code>order_id</code>, the user's <code>name</code>, and <code>amount</code> for orders made on <code>'2024-01-15'</code>. Use an INNER JOIN.",
      lines: [
        { code: "SELECT o.order_id, u.name, o.amount", teach: "Qualify each column with its table alias. <code>o.order_id</code> from orders, <code>u.name</code> from users. Required for any column that exists in both — good habit for all columns in joined queries." },
        { code: "FROM orders o", teach: "<code>o</code> is the alias. <code>FROM orders AS o</code> is equivalent — <code>AS</code> is optional." },
        { code: "INNER JOIN users u ON o.user_id = u.user_id", teach: "<code>INNER JOIN</code> returns only orders with a matching user. <code>ON</code> names the matching condition — the foreign key relationship. Left side is typically the \"main\" table, right side is the \"looked up\" table." },
        { code: "WHERE o.order_date = '2024-01-15';", teach: "Standard WHERE after the join. You can filter on columns from either table." }
      ],
      solution: "SELECT o.order_id, u.name, o.amount\nFROM orders o\nINNER JOIN users u ON o.user_id = u.user_id\nWHERE o.order_date = '2024-01-15';",
      expected: { cols: ["order_id", "name", "amount"], rows: [] }
    },
    practice: [
      {
        id: "p5-1",
        title: "DBS — accounts with zero transactions",
        scenario: "DBS · Retention team",
        question: "<strong>You're on DBS's Retention team.</strong> We want to find <strong>accounts that have never had a transaction</strong> — candidates for a \"welcome back\" campaign. Return <code>account_id</code> and <code>owner_name</code>.",
        tables: [
          { name: "accounts", schema: "(account_id, owner_name, opened_at)" },
          { name: "transactions", schema: "(txn_id, account_id, amount, txn_date)" }
        ],
        steps: [
          {
            label: "LEFT JOIN accounts → transactions",
            teach: "Start with all accounts, LEFT JOIN transactions so rows from <code>accounts</code> without any transaction still come through with NULL txn columns.",
            starter: "",
            checkResult: (r) => r && r.cols.length >= 3 && r.rows.length > 20,
            expectMatches: [/left\s+join/i],
            hint: "<code>SELECT a.account_id, a.owner_name, t.txn_id FROM accounts a LEFT JOIN transactions t ON a.account_id = t.account_id;</code>",
            lines: walkLines([
              ["SELECT a.account_id, a.owner_name, t.txn_id", "Include <code>t.txn_id</code> for now so we can see the structure — we'll drop it next step."],
              ["FROM accounts a", "Left table — we want all of these rows preserved."],
              ["LEFT JOIN transactions t ON a.account_id = t.account_id;", "LEFT JOIN keeps every row from <code>accounts</code>, fills NULL when no transaction matches."],
            ])
          },
          {
            label: "Filter to no-match rows",
            teach: "Accounts with zero transactions are the rows where <code>t.txn_id IS NULL</code> after the LEFT JOIN. Drop <code>txn_id</code> from the output.",
            starter: "SELECT a.account_id, a.owner_name, t.txn_id\nFROM accounts a\nLEFT JOIN transactions t ON a.account_id = t.account_id;",
            checkResult: (r) => r && r.cols.length === 2 && r.cols.includes("account_id") && r.cols.includes("owner_name") && r.rows.length > 0 && r.rows.length < 20,
            expectMatches: [/is\s+null/i],
            hint: "<code>WHERE t.txn_id IS NULL</code>",
            lines: walkLines([
              ["SELECT a.account_id, a.owner_name", "Just the two columns Retention asked for."],
              ["FROM accounts a", "Same left table."],
              ["LEFT JOIN transactions t ON a.account_id = t.account_id", "Same join."],
              ["WHERE t.txn_id IS NULL;", "<code>IS NULL</code> on the right-table key = no match existed. This is the canonical \"anti-join\" pattern."],
            ])
          }
        ],
        solution: "SELECT a.account_id, a.owner_name\nFROM accounts a\nLEFT JOIN transactions t ON a.account_id = t.account_id\nWHERE t.txn_id IS NULL;"
      },
      {
        id: "p5-2",
        title: "TikTok — creator + video count",
        scenario: "TikTok · Creator Analytics",
        question: "<strong>You're on TikTok Creator Analytics.</strong> For each creator, return <code>handle</code>, <code>region</code>, and the number of videos they've posted (alias <code>video_count</code>). Include creators with zero videos.",
        tables: [
          { name: "creators", schema: "(creator_id, handle, region)" },
          { name: "videos", schema: "(video_id, creator_id, posted_at, views)" }
        ],
        steps: [
          {
            label: "LEFT JOIN + GROUP BY",
            teach: "LEFT JOIN creators to videos (keeps zero-video creators), then group by creator to count. Use <code>COUNT(v.video_id)</code> — <em>not</em> <code>COUNT(*)</code> — so creators with no videos get 0, not 1.",
            starter: "",
            checkResult: (r) => {
              if (!r || r.cols.length !== 3) return false;
              const need = ["handle", "region", "video_count"];
              if (!need.every(c => r.cols.includes(c))) return false;
              return r.rows.length > 20 && r.rows.some(row => row[r.cols.indexOf("video_count")] === 0);
            },
            expectMatches: [/left\s+join/i, /count\s*\(\s*v\.video_id/i],
            hint: "<code>SELECT c.handle, c.region, COUNT(v.video_id) AS video_count FROM creators c LEFT JOIN videos v ON c.creator_id = v.creator_id GROUP BY c.creator_id, c.handle, c.region;</code>",
            lines: walkLines([
              ["SELECT c.handle, c.region,", "Creator columns. Note: we group by <code>c.creator_id</code> (the true key) but select <code>handle</code> and <code>region</code> — safe because they don't vary within a creator."],
              ["       COUNT(v.video_id) AS video_count", "<strong>Subtle trap:</strong> if you write <code>COUNT(*)</code>, creators with zero videos would show 1 (the LEFT JOIN gives them one row with NULL video fields). <code>COUNT(v.video_id)</code> counts only non-null video IDs → correctly 0 for creators with none."],
              ["FROM creators c", "Left table."],
              ["LEFT JOIN videos v ON c.creator_id = v.creator_id", "Preserve creators with no videos."],
              ["GROUP BY c.creator_id, c.handle, c.region;", "Safe grouping — all SELECTed non-aggregate columns are listed."],
            ])
          }
        ],
        solution: "SELECT c.handle, c.region,\n       COUNT(v.video_id) AS video_count\nFROM creators c\nLEFT JOIN videos v ON c.creator_id = v.creator_id\nGROUP BY c.creator_id, c.handle, c.region;"
      },
      {
        id: "p5-3",
        title: "Shopee — three-table join",
        scenario: "Shopee · Revenue attribution",
        question: "<strong>You're on Shopee's Revenue Attribution team.</strong> Join three tables to report, for each order: <code>order_id</code>, customer <code>name</code>, product <code>name</code> (alias <code>product_name</code>), and <code>amount</code>. Limit to orders from <code>2024-01</code>.",
        tables: [
          { name: "orders", schema: "(order_id, user_id, sku, amount, order_date)" },
          { name: "users", schema: "(user_id, name, country)" },
          { name: "products", schema: "(sku, name, category)" }
        ],
        steps: [
          {
            label: "Join orders → users",
            teach: "Start with the first join — orders + users on <code>user_id</code>.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 4 && r.rows.length > 10,
            hint: "Basic INNER JOIN on <code>user_id</code>, plus the date filter.",
            lines: walkLines([
              ["SELECT o.order_id, u.name, o.sku, o.amount", "Four cols — we need <code>sku</code> for the next join."],
              ["FROM orders o", "Anchor table."],
              ["INNER JOIN users u ON o.user_id = u.user_id", "First join."],
              ["WHERE o.order_date LIKE '2024-01%';", "January 2024. <code>LIKE '2024-01%'</code> matches any date string starting with that prefix."],
            ])
          },
          {
            label: "Add products join",
            teach: "Chain a second INNER JOIN: orders→products on <code>sku</code>. Rename the product's <code>name</code> to <code>product_name</code> so it doesn't collide with the user's <code>name</code>.",
            starter: "SELECT o.order_id, u.name, o.sku, o.amount\nFROM orders o\nINNER JOIN users u ON o.user_id = u.user_id\nWHERE o.order_date LIKE '2024-01%';",
            checkResult: (r) => {
              if (!r || r.cols.length !== 4) return false;
              const want = ["order_id", "name", "product_name", "amount"];
              return want.every(c => r.cols.includes(c)) && r.rows.length > 10;
            },
            hint: "<code>INNER JOIN products p ON o.sku = p.sku</code> and change <code>o.sku</code> in SELECT to <code>p.name AS product_name</code>.",
            lines: walkLines([
              ["SELECT o.order_id, u.name, p.name AS product_name, o.amount", "<code>p.name AS product_name</code> renames the column to avoid collision with <code>u.name</code>. Without the alias, SQL keeps both but with ambiguous headers."],
              ["FROM orders o", "Anchor."],
              ["INNER JOIN users u ON o.user_id = u.user_id", "First join."],
              ["INNER JOIN products p ON o.sku = p.sku", "Second join. Chain as many as you need — three, four, five tables is common in analytics."],
              ["WHERE o.order_date LIKE '2024-01%';", "Same filter."],
            ])
          }
        ],
        solution: "SELECT o.order_id, u.name, p.name AS product_name, o.amount\nFROM orders o\nINNER JOIN users u ON o.user_id = u.user_id\nINNER JOIN products p ON o.sku = p.sku\nWHERE o.order_date LIKE '2024-01%';"
      }
    ],
    boss: {
      id: "p5-boss",
      scenario: "OCBC · Top spenders + branch, March 2024",
      question: "<strong>You're a Senior Analyst at OCBC.</strong> The branch managers want the <strong>top 10 spenders</strong> in March 2024, showing <code>user_id</code>, <code>name</code>, home <code>branch_name</code>, and total spend <code>(total)</code>. A user's transactions span three tables: <code>users</code>, <code>branches</code>, and <code>transactions</code>. Sort by total descending, tiebreak by <code>user_id</code> ascending.",
      tables: [
        { name: "users", schema: "(user_id, name, branch_id)" },
        { name: "branches", schema: "(branch_id, branch_name, city)" },
        { name: "transactions", schema: "(txn_id, user_id, amount, txn_date)" }
      ],
      solution: "SELECT u.user_id, u.name, b.branch_name,\n       SUM(t.amount) AS total\nFROM users u\nINNER JOIN branches b ON u.branch_id = b.branch_id\nINNER JOIN transactions t ON u.user_id = t.user_id\nWHERE t.txn_date BETWEEN '2024-03-01' AND '2024-03-31'\nGROUP BY u.user_id, u.name, b.branch_name\nORDER BY total DESC, u.user_id ASC\nLIMIT 10;",
      expected: { cols: ["user_id", "name", "branch_name", "total"] },
      checkResult: (r) => {
        if (!r || r.cols.length !== 4) return false;
        const want = ["user_id", "name", "branch_name", "total"];
        if (!want.every(c => r.cols.includes(c))) return false;
        if (r.rows.length !== 10) return false;
        const idx = r.cols.indexOf("total");
        for (let i = 1; i < r.rows.length; i++) if (Number(r.rows[i-1][idx]) < Number(r.rows[i][idx])) return false;
        return true;
      },
      hint: "Two INNER JOINs (users↔branches, users↔transactions), WHERE for the March window, GROUP BY all non-aggregated SELECT columns, SUM(amount) AS total, ORDER BY total DESC tiebroken by user_id, LIMIT 10.",
      lines: walkLines([
        ["SELECT u.user_id, u.name, b.branch_name,", "User columns + branch name from the joined branches table."],
        ["       SUM(t.amount) AS total", "Aggregate across the joined transactions."],
        ["FROM users u", "Anchor."],
        ["INNER JOIN branches b ON u.branch_id = b.branch_id", "Users → branches."],
        ["INNER JOIN transactions t ON u.user_id = t.user_id", "Users → transactions. Two independent joins (not chained through each other)."],
        ["WHERE t.txn_date BETWEEN '2024-03-01' AND '2024-03-31'", "Scope to March. Filter on the joined transactions column."],
        ["GROUP BY u.user_id, u.name, b.branch_name", "Group by every non-aggregate column in SELECT. SQLite is lenient but stricter databases will reject if you skip any."],
        ["ORDER BY total DESC, u.user_id ASC", "Primary: highest total first. Tiebreaker: lowest user_id, for determinism."],
        ["LIMIT 10;", "Top 10."],
      ])
    }
  };

  // ===== Seed =====
  window.SEEDS[5] = (() => {
    const rand = window.makeRng(529);
    const countries = ["SG", "MY", "ID", "TH", "PH"];
    const categories = ["Electronics", "Fashion", "Home", "Beauty", "Sports"];
    const regions = ["SEA", "JP", "TW", "KR"];
    const cities = ["Singapore", "Kuala Lumpur", "Jakarta", "Bangkok", "Manila"];
    const names = ["Wei Ming", "Aisha", "Ravi", "Ming Hui", "Sarah", "David", "Priya", "Kenji", "Emma", "Jun Ho"];

    // users for guided + p3 + boss
    const userRows = [];
    for (let i = 0; i < 120; i++) {
      const uid = 1000 + i;
      const name = names[i % names.length] + " " + String.fromCharCode(65 + (i % 26));
      const country = countries[Math.floor(rand() * countries.length)];
      const email = `user${uid}@example.com`;
      const branch = 1 + Math.floor(rand() * 8);
      userRows.push({ uid, name, email, country, branch });
    }

    // accounts for p1 — some have no transactions
    const acctRows = [];
    for (let i = 0; i < 40; i++) {
      const id = 2000 + i;
      const owner = names[i % names.length] + " " + String.fromCharCode(65 + (i % 26));
      const opened = new Date("2022-01-01").getTime() + Math.floor(rand() * 700) * 86400000;
      acctRows.push({ id, owner, opened: new Date(opened).toISOString().slice(0,10) });
    }

    // bank transactions for p1 — only ~28 of the 40 accounts have transactions
    const acctTxnRows = [];
    for (let i = 0; i < 180; i++) {
      const id = 5000 + i;
      // sample from first 28 account ids so ~12 have zero
      const accId = acctRows[Math.floor(rand() * 28)].id;
      const d = new Date("2024-01-01").getTime() + Math.floor(rand() * 90) * 86400000;
      const amount = Math.round(Math.pow(10, 1 + rand() * 3) * 100) / 100;
      acctTxnRows.push({ id, accId, amount, date: new Date(d).toISOString().slice(0,10) });
    }

    // creators + videos for p2 (some creators have zero videos)
    const creatorRows = [];
    for (let i = 0; i < 40; i++) {
      const id = 7000 + i;
      creatorRows.push({ id, handle: `@creator_${id}`, region: regions[Math.floor(rand() * regions.length)] });
    }
    const videoRows = [];
    for (let i = 0; i < 220; i++) {
      const id = 90000 + i;
      // only creators 7000..7029 post videos; 7030..7039 have zero
      const cid = 7000 + Math.floor(rand() * 30);
      const d = new Date("2024-01-01").getTime() + Math.floor(rand() * 120) * 86400000;
      videoRows.push({ id, cid, posted: new Date(d).toISOString().slice(0,10), views: Math.floor(rand() * 500000) });
    }

    // products for p3
    const productRows = [];
    for (let i = 0; i < 60; i++) {
      const sku = `SKU-${20000 + i}`;
      productRows.push({ sku, name: `Product ${i+1}`, cat: categories[Math.floor(rand() * categories.length)] });
    }

    // orders for guided + p3 (with sku for p3)
    const orderRows = [];
    for (let i = 0; i < 500; i++) {
      const id = 4000 + i;
      const uid = userRows[Math.floor(rand() * userRows.length)].uid;
      const sku = productRows[Math.floor(rand() * productRows.length)].sku;
      const amount = Math.round((rand() * 400 + 15) * 100) / 100;
      const d = new Date("2024-01-01").getTime() + Math.floor(rand() * 60) * 86400000;
      const date = new Date(d).toISOString().slice(0,10);
      orderRows.push({ id, uid, sku, amount, date });
    }
    // ensure some rows on guided example date 2024-01-15
    for (let i = 0; i < 8; i++) {
      orderRows.push({ id: 9000 + i, uid: userRows[i].uid, sku: productRows[i].sku, amount: 50 + i * 40, date: "2024-01-15" });
    }

    // branches for boss
    const branchRows = [];
    for (let i = 1; i <= 8; i++) {
      branchRows.push({ id: i, name: `Branch ${String.fromCharCode(64 + i)}`, city: cities[i % cities.length] });
    }
    // bank transactions for boss - tied to user_id (separate from acctTxnRows)
    const txnRows = [];
    for (let i = 0; i < 800; i++) {
      const id = 80000 + i;
      const uid = userRows[Math.floor(rand() * userRows.length)].uid;
      const d = new Date("2024-02-15").getTime() + Math.floor(rand() * 60) * 86400000;
      const date = new Date(d).toISOString().slice(0,10);
      const amount = Math.round(Math.pow(10, 1 + rand() * 3.5) * 100) / 100;
      txnRows.push({ id, uid, amount, date });
    }

    return `DROP TABLE IF EXISTS users;
CREATE TABLE users (user_id INTEGER PRIMARY KEY, name TEXT, email TEXT, country TEXT, branch_id INTEGER);
INSERT INTO users VALUES
${userRows.map(r => `(${r.uid}, '${r.name.replace(/'/g, "''")}', '${r.email}', '${r.country}', ${r.branch})`).join(",\n")};

DROP TABLE IF EXISTS accounts;
CREATE TABLE accounts (account_id INTEGER PRIMARY KEY, owner_name TEXT, opened_at TEXT);
INSERT INTO accounts VALUES
${acctRows.map(r => `(${r.id}, '${r.owner.replace(/'/g, "''")}', '${r.opened}')`).join(",\n")};

DROP TABLE IF EXISTS account_transactions;
CREATE TABLE account_transactions (txn_id INTEGER PRIMARY KEY, account_id INTEGER, amount REAL, txn_date TEXT);
INSERT INTO account_transactions VALUES
${acctTxnRows.map(r => `(${r.id}, ${r.accId}, ${r.amount}, '${r.date}')`).join(",\n")};

DROP TABLE IF EXISTS creators;
CREATE TABLE creators (creator_id INTEGER PRIMARY KEY, handle TEXT, region TEXT);
INSERT INTO creators VALUES
${creatorRows.map(r => `(${r.id}, '${r.handle}', '${r.region}')`).join(",\n")};

DROP TABLE IF EXISTS videos;
CREATE TABLE videos (video_id INTEGER PRIMARY KEY, creator_id INTEGER, posted_at TEXT, views INTEGER);
INSERT INTO videos VALUES
${videoRows.map(r => `(${r.id}, ${r.cid}, '${r.posted}', ${r.views})`).join(",\n")};

DROP TABLE IF EXISTS products;
CREATE TABLE products (sku TEXT PRIMARY KEY, name TEXT, category TEXT);
INSERT INTO products VALUES
${productRows.map(r => `('${r.sku}', '${r.name}', '${r.cat}')`).join(",\n")};

DROP TABLE IF EXISTS orders;
CREATE TABLE orders (order_id INTEGER PRIMARY KEY, user_id INTEGER, sku TEXT, amount REAL, order_date TEXT);
INSERT INTO orders VALUES
${orderRows.map(r => `(${r.id}, ${r.uid}, '${r.sku}', ${r.amount}, '${r.date}')`).join(",\n")};

DROP TABLE IF EXISTS branches;
CREATE TABLE branches (branch_id INTEGER PRIMARY KEY, branch_name TEXT, city TEXT);
INSERT INTO branches VALUES
${branchRows.map(r => `(${r.id}, '${r.name}', '${r.city}')`).join(",\n")};

DROP TABLE IF EXISTS transactions;
CREATE TABLE transactions (txn_id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL, txn_date TEXT);
INSERT INTO transactions VALUES
${txnRows.map(r => `(${r.id}, ${r.uid}, ${r.amount}, '${r.date}')`).join(",\n")};`;
  })();

  // p1 references transactions table with account_id; use account_transactions for consistency
  // Need to adjust the practice p1 query references to use account_transactions
  // Actually our p1 spec says table is "transactions" with account_id -- let me re-check...
})();

// p1 in chapter 5 references "transactions" with account_id column — our seed creates "account_transactions" for that.
// Patch: override the practice spec to use the right table name.
(function() {
  const ch = window.CHAPTERS_FULL[5];
  if (!ch) return;
  const p1 = ch.practice.find(p => p.id === "p5-1");
  if (!p1) return;
  p1.tables = [
    { name: "accounts", schema: "(account_id, owner_name, opened_at)" },
    { name: "account_transactions", schema: "(txn_id, account_id, amount, txn_date)" }
  ];
  p1.steps[0].hint = "<code>SELECT a.account_id, a.owner_name, t.txn_id FROM accounts a LEFT JOIN account_transactions t ON a.account_id = t.account_id;</code>";
  p1.steps[0].lines = window.walkLines([
    ["SELECT a.account_id, a.owner_name, t.txn_id", "Include <code>t.txn_id</code> for now so we can see the structure — we'll drop it next step."],
    ["FROM accounts a", "Left table — we want all of these rows preserved."],
    ["LEFT JOIN account_transactions t ON a.account_id = t.account_id;", "LEFT JOIN keeps every row from <code>accounts</code>, fills NULL when no transaction matches."]
  ]);
  p1.steps[1].starter = "SELECT a.account_id, a.owner_name, t.txn_id\nFROM accounts a\nLEFT JOIN account_transactions t ON a.account_id = t.account_id;";
  p1.steps[1].lines = window.walkLines([
    ["SELECT a.account_id, a.owner_name", "Just the two columns Retention asked for."],
    ["FROM accounts a", "Same left table."],
    ["LEFT JOIN account_transactions t ON a.account_id = t.account_id", "Same join."],
    ["WHERE t.txn_id IS NULL;", "<code>IS NULL</code> on the right-table key = no match existed. This is the canonical \"anti-join\" pattern."]
  ]);
  p1.solution = "SELECT a.account_id, a.owner_name\nFROM accounts a\nLEFT JOIN account_transactions t ON a.account_id = t.account_id\nWHERE t.txn_id IS NULL;";
})();
