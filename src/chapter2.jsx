/* global window */
// Chapter 2 — WHERE & Filtering (AND / OR / NOT · IN · LIKE · BETWEEN · NULL)
// Scenarios: Shopee orders + TikTok user signups (mix of ecommerce + growth)

(function () {
  const walkLines = window.walkLines;

  window.CHAPTERS_FULL[2] = {
    id: 2,
    title: "WHERE & Filtering",
    subtitle: "AND / OR / NOT · IN · LIKE · BETWEEN · NULL",
    concept: {
      dek: "Filtering is the job, 80% of the time. \"All rows where X\" is what the business keeps asking for. WHERE is how you answer.",
      body: [
        { kind: "p", text: "Every analyst request eventually translates into a <code>WHERE</code> clause. \"Orders from Malaysia last week.\" \"Users who signed up but never placed a first order.\" \"Transactions above 5,000 SGD flagged as high-risk.\" These are all just WHERE with different conditions." },
        { kind: "h2", text: "Combining conditions — AND / OR / NOT" },
        { kind: "p", text: "Conditions chain with <code>AND</code> (both must be true) and <code>OR</code> (either is enough). <code>NOT</code> flips a condition. Watch operator precedence: <code>AND</code> binds tighter than <code>OR</code>, so use parentheses to be safe." },
        { kind: "code", text: "SELECT *\nFROM orders\nWHERE country = 'SG'\n  AND amount > 100\n  AND (status = 'paid' OR status = 'shipped');" },
        { kind: "h2", text: "Shortcuts: IN, BETWEEN, LIKE" },
        { kind: "ul", items: [
          "<code>IN ('SG','MY','ID')</code> — any of these. Cleaner than three ORs.",
          "<code>BETWEEN 100 AND 500</code> — inclusive on both ends. Works for numbers and dates.",
          "<code>LIKE 'jane%'</code> — pattern match. <code>%</code> matches any string, <code>_</code> matches one char."
        ]},
        { kind: "h2", text: "NULL: the silent killer" },
        { kind: "p", text: "NULL means \"unknown.\" <code>NULL = NULL</code> is not true, it's <strong>unknown</strong>. Use <code>IS NULL</code> / <code>IS NOT NULL</code>. Forgetting this is the #1 reason junior analysts ship wrong numbers." },
        { kind: "code", text: "-- Wrong: this excludes NULL rows silently!\nSELECT * FROM users WHERE last_login != '2024-01-01';\n\n-- Right:\nSELECT * FROM users\nWHERE last_login != '2024-01-01' OR last_login IS NULL;" },
        { kind: "gotcha", title: "Traps that bite real analysts", items: [
          "<code>WHERE country = 'sg'</code> — SQLite's default collation is case-sensitive for data. Use <code>LOWER()</code> or match the real casing.",
          "<code>WHERE amount != 0 OR amount IS NULL</code> — NULL-aware inequality. <code>!=</code> alone skips NULL rows.",
          "<code>WHERE signup_date > '2024-1-5'</code> — SQLite compares dates as strings. Stick to ISO format <code>YYYY-MM-DD</code> with zero-padded month/day."
        ]}
      ]
    },
    guided: {
      scenario: "Shopee Singapore · Fraud Ops, week 1",
      story: "<strong>You're a Risk Analyst at Shopee Singapore</strong>. The fraud team wants a first-pass filter: pull every order where the amount is suspiciously high (over <code>S$500</code>) <strong>and</strong> the country is either Malaysia or Indonesia (their fraud rate is 3× the SG baseline). This feeds tomorrow's manual review queue.",
      tables: [{ name: "orders", schema: "(order_id, user_id, order_date, amount, country, status)" }],
      sample: {
        cols: ["order_id", "user_id", "order_date", "amount", "country", "status"],
        rows: [
          [2001, 301, "2024-02-03", 45.00, "SG", "paid"],
          [2002, 302, "2024-02-04", 812.50, "MY", "paid"],
          [2003, 303, "2024-02-04", 120.00, "ID", "pending"],
          [2004, 304, "2024-02-05", 67.80, "MY", "paid"],
          [2005, 305, "2024-02-05", 640.00, "ID", "paid"],
        ]
      },
      question: "Pull <code>order_id</code>, <code>amount</code>, <code>country</code> for orders where <code>amount &gt; 500</code> <strong>and</strong> <code>country</code> is either <code>MY</code> or <code>ID</code>.",
      lines: [
        { code: "SELECT order_id, amount, country", teach: "Three columns — what the fraud team needs for the review queue." },
        { code: "FROM orders", teach: "From the same <code>orders</code> table." },
        { code: "WHERE amount > 500", teach: "First condition: high-value. Note no quotes around <code>500</code> — it's numeric." },
        { code: "  AND country IN ('MY', 'ID');", teach: "<code>IN</code> is the shortcut for \"one of these values.\" Equivalent to <code>country = 'MY' OR country = 'ID'</code>, but cleaner and faster to read. Strings in single quotes." }
      ],
      solution: "SELECT order_id, amount, country\nFROM orders\nWHERE amount > 500\n  AND country IN ('MY', 'ID');",
      expected: { cols: ["order_id", "amount", "country"], rows: [] /* checked by shape + content */ }
    },
    practice: [
      {
        id: "p2-1",
        title: "DBS high-risk transaction sweep",
        scenario: "DBS · AML Analyst",
        question: "<strong>You're a new hire on DBS's Anti-Money-Laundering team.</strong> Compliance wants a daily sweep: pull every transaction <strong>over S$10,000</strong> that happened on <strong>2024-03-15</strong>. Return <code>txn_id</code>, <code>user_id</code>, <code>amount</code>, <code>txn_date</code>.",
        tables: [{ name: "transactions", schema: "(txn_id, user_id, amount, txn_date, country, status)" }],
        steps: [
          {
            label: "Filter by amount",
            teach: "Start with just the amount filter. Pull all four columns from <code>transactions</code> where <code>amount &gt; 10000</code>.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 4 && r.cols.includes("amount") && r.rows.every(row => row[r.cols.indexOf("amount")] > 10000),
            hint: "<code>SELECT txn_id, user_id, amount, txn_date FROM transactions WHERE amount > 10000;</code>",
            lines: walkLines([
              ["SELECT txn_id, user_id, amount, txn_date", "Four columns."],
              ["FROM transactions", "Source table."],
              ["WHERE amount > 10000;", "Numeric comparison, no quotes around 10000."],
            ])
          },
          {
            label: "Add the date filter",
            teach: "Now combine with a date filter using <code>AND</code>. Only rows where <code>txn_date = '2024-03-15'</code>.",
            starter: "SELECT txn_id, user_id, amount, txn_date\nFROM transactions\nWHERE amount > 10000;",
            checkResult: (r) => r && r.rows.length > 0 && r.rows.every(row => row[r.cols.indexOf("amount")] > 10000 && row[r.cols.indexOf("txn_date")] === "2024-03-15"),
            hint: "Add <code>AND txn_date = '2024-03-15'</code>",
            lines: walkLines([
              ["SELECT txn_id, user_id, amount, txn_date", "Same columns."],
              ["FROM transactions", "Same table."],
              ["WHERE amount > 10000", "First condition."],
              ["  AND txn_date = '2024-03-15';", "AND chains conditions — both must be true. Dates as ISO strings in single quotes."],
            ])
          }
        ],
        solution: "SELECT txn_id, user_id, amount, txn_date\nFROM transactions\nWHERE amount > 10000\n  AND txn_date = '2024-03-15';"
      },
      {
        id: "p2-2",
        title: "TikTok signup email audit",
        scenario: "TikTok · Growth Analytics",
        question: "<strong>You're on TikTok's Growth Analytics team.</strong> The marketing team wants to see all signups using <strong>Gmail</strong> addresses (emails ending in <code>@gmail.com</code>) so they can estimate how many of our users are on Google. Pull <code>user_id</code>, <code>email</code>, <code>signup_date</code>.",
        tables: [{ name: "users", schema: "(user_id, email, signup_date, country)" }],
        steps: [
          {
            label: "Match emails with LIKE",
            teach: "Use <code>LIKE</code> with a wildcard to match a pattern. <code>%</code> means \"any string.\" So <code>email LIKE '%@gmail.com'</code> matches anything ending in <code>@gmail.com</code>.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 3 && r.cols.includes("email") && r.rows.length > 0 && r.rows.every(row => String(row[r.cols.indexOf("email")]).toLowerCase().endsWith("@gmail.com")),
            hint: "<code>SELECT user_id, email, signup_date FROM users WHERE email LIKE '%@gmail.com';</code>",
            lines: walkLines([
              ["SELECT user_id, email, signup_date", "Three columns."],
              ["FROM users", "Source table."],
              ["WHERE email LIKE '%@gmail.com';", "<code>%</code> is a wildcard — matches any number of characters (including zero). So <code>'%@gmail.com'</code> matches anything ending in <code>@gmail.com</code>. Use <code>_</code> (underscore) for exactly one character."],
            ])
          }
        ],
        solution: "SELECT user_id, email, signup_date\nFROM users\nWHERE email LIKE '%@gmail.com';"
      },
      {
        id: "p2-3",
        title: "Tencent Pay — incomplete KYC",
        scenario: "Tencent Pay · Compliance",
        question: "<strong>You're a Compliance Analyst at Tencent Pay.</strong> Regulators need a list of users who signed up but never completed KYC — which shows up as a <strong>NULL</strong> value in the <code>kyc_completed_at</code> column. Return <code>user_id</code>, <code>email</code>, <code>signup_date</code>.",
        tables: [{ name: "users", schema: "(user_id, email, signup_date, country, kyc_completed_at)" }],
        steps: [
          {
            label: "Filter for NULL KYC",
            teach: "To find NULL values you must use <code>IS NULL</code> — never <code>= NULL</code>. Remember: NULL is \"unknown,\" so <code>NULL = NULL</code> evaluates to <em>unknown</em>, not true.",
            starter: "",
            checkResult: (r) => r && r.cols.length === 3 && r.rows.length > 0,
            expectMatches: [/is\s+null/i, /kyc_completed_at/i],
            hint: "<code>WHERE kyc_completed_at IS NULL</code>",
            lines: walkLines([
              ["SELECT user_id, email, signup_date", "Three columns."],
              ["FROM users", "Source table."],
              ["WHERE kyc_completed_at IS NULL;", "<code>IS NULL</code> is the only correct way to test for NULL. Common mistake: <code>= NULL</code> returns nothing because NULL comparisons always evaluate to UNKNOWN, which WHERE treats as false."],
            ])
          },
          {
            label: "Also exclude test accounts",
            teach: "Real-world twist — Compliance wants to exclude test accounts (emails ending in <code>@tencent.com</code>). Combine with <code>AND NOT LIKE</code>.",
            starter: "SELECT user_id, email, signup_date\nFROM users\nWHERE kyc_completed_at IS NULL;",
            checkResult: (r) => r && r.rows.every(row => !String(row[r.cols.indexOf("email")]).toLowerCase().endsWith("@tencent.com")),
            expectMatches: [/not\s+like/i],
            hint: "Add <code>AND email NOT LIKE '%@tencent.com'</code>",
            lines: walkLines([
              ["SELECT user_id, email, signup_date", "Same columns."],
              ["FROM users", "Same table."],
              ["WHERE kyc_completed_at IS NULL", "First condition."],
              ["  AND email NOT LIKE '%@tencent.com';", "<code>NOT LIKE</code> inverts the match. Tencent employees have <code>@tencent.com</code> emails — excluding them keeps the report clean."],
            ])
          }
        ],
        solution: "SELECT user_id, email, signup_date\nFROM users\nWHERE kyc_completed_at IS NULL\n  AND email NOT LIKE '%@tencent.com';"
      }
    ],
    boss: {
      id: "p2-boss",
      scenario: "OCBC · Suspicious transaction scan",
      question: "<strong>You're a Fraud Analyst at OCBC.</strong> For tomorrow's 8am risk call, pull every transaction from <strong>February 2024</strong> where the amount is <strong>between S$5,000 and S$50,000</strong>, the status is <strong>not</strong> <code>'declined'</code>, and the country is <strong>SG</strong>, <strong>MY</strong>, or <strong>HK</strong>. Return <code>txn_id</code>, <code>user_id</code>, <code>amount</code>, <code>country</code>, <code>status</code>.",
      tables: [{ name: "transactions", schema: "(txn_id, user_id, amount, txn_date, country, status)" }],
      solution: "SELECT txn_id, user_id, amount, country, status\nFROM transactions\nWHERE txn_date BETWEEN '2024-02-01' AND '2024-02-29'\n  AND amount BETWEEN 5000 AND 50000\n  AND status != 'declined'\n  AND country IN ('SG', 'MY', 'HK');",
      expected: { cols: ["txn_id", "user_id", "amount", "country", "status"] },
      checkResult: (r) => {
        if (!r || r.cols.length !== 5) return false;
        const want = ["txn_id", "user_id", "amount", "country", "status"];
        if (!want.every(c => r.cols.includes(c))) return false;
        if (r.rows.length < 1) return false;
        const ai = r.cols.indexOf("amount"), ci = r.cols.indexOf("country"), si = r.cols.indexOf("status");
        return r.rows.every(row => row[ai] >= 5000 && row[ai] <= 50000 && ["SG","MY","HK"].includes(row[ci]) && row[si] !== "declined");
      },
      hint: "Four conditions joined by <code>AND</code>. Use <code>BETWEEN</code> for the amount and date ranges, <code>IN</code> for the country list, <code>!=</code> for the status.",
      lines: walkLines([
        ["SELECT txn_id, user_id, amount, country, status", "Five columns the risk team asked for."],
        ["FROM transactions", "Source table."],
        ["WHERE txn_date BETWEEN '2024-02-01' AND '2024-02-29'", "February 2024 window. BETWEEN is inclusive. 2024 is a leap year so Feb has 29 days."],
        ["  AND amount BETWEEN 5000 AND 50000", "Amount range, numeric. BETWEEN is inclusive on both ends."],
        ["  AND status != 'declined'", "Exclude declined. Be aware: if status has NULLs, this would skip them — check with your team if that's intended."],
        ["  AND country IN ('SG', 'MY', 'HK');", "Any of three countries. Cleaner than <code>country = 'SG' OR country = 'MY' OR country = 'HK'</code>."],
      ])
    }
  };

  // ===== Seed data for Ch 2: transactions (big), users (growth), reuse orders =====
  window.SEEDS[2] = (() => {
    const rand = window.makeRng(211);
    const countries = ["SG", "MY", "ID", "HK", "TH", "PH"];
    const statuses = ["paid", "pending", "declined", "refunded"];
    const domains = ["gmail.com", "outlook.com", "hotmail.com", "yahoo.com", "tencent.com", "bytedance.com", "shopee.com"];

    // orders (shared w/ ch1 scope)
    const orderRows = [];
    for (let i = 0; i < 260; i++) {
      const id = 2000 + i;
      const uid = 300 + Math.floor(rand() * 80);
      const d = new Date("2024-02-01").getTime() + Math.floor(rand() * 28) * 86400000;
      const date = new Date(d).toISOString().slice(0, 10);
      const amount = Math.round((rand() * 900 + 10) * 100) / 100;
      const country = countries[Math.floor(rand() * countries.length)];
      const status = statuses[Math.floor(rand() * statuses.length)];
      orderRows.push({ id, uid, date, amount, country, status });
    }
    // ensure a few rows match guided example target
    for (let i = 0; i < 6; i++) {
      orderRows.push({ id: 9200 + i, uid: 400 + i, date: "2024-02-10", amount: 600 + i * 80, country: i % 2 === 0 ? "MY" : "ID", status: "paid" });
    }

    // transactions for AML / fraud use cases
    const txnRows = [];
    for (let i = 0; i < 300; i++) {
      const id = 30000 + i;
      const uid = 500 + Math.floor(rand() * 120);
      const d = new Date("2024-02-01").getTime() + Math.floor(rand() * 60) * 86400000;
      const date = new Date(d).toISOString().slice(0, 10);
      // log-distributed amount
      const exp = Math.pow(10, 1 + rand() * 4.5);
      const amount = Math.round(exp * 100) / 100;
      const country = countries[Math.floor(rand() * countries.length)];
      const status = statuses[Math.floor(rand() * statuses.length)];
      txnRows.push({ id, uid, amount, date, country, status });
    }
    // guarantee some big-amount rows on 2024-03-15
    for (let i = 0; i < 5; i++) {
      txnRows.push({ id: 40000 + i, uid: 600 + i, amount: 12000 + i * 4500, date: "2024-03-15", country: i % 2 ? "SG" : "HK", status: "paid" });
    }

    // users
    const userRows = [];
    for (let i = 0; i < 180; i++) {
      const uid = 500 + i;
      const dom = domains[Math.floor(rand() * domains.length)];
      const email = `user${uid}@${dom}`;
      const signup = new Date(new Date("2023-11-01").getTime() + Math.floor(rand() * 180) * 86400000).toISOString().slice(0, 10);
      const country = countries[Math.floor(rand() * countries.length)];
      // 25% never completed KYC
      const kyc = rand() < 0.25 ? null : new Date(new Date(signup).getTime() + Math.floor(rand() * 30) * 86400000).toISOString().slice(0, 10);
      userRows.push({ uid, email, signup, country, kyc });
    }
    // guarantee some Gmail users
    for (let i = 0; i < 8; i++) {
      userRows.push({ uid: 700 + i, email: `growth${i}@gmail.com`, signup: "2024-01-10", country: "SG", kyc: "2024-01-12" });
    }
    // guarantee some NULL KYC non-tencent users
    for (let i = 0; i < 6; i++) {
      userRows.push({ uid: 800 + i, email: `pending${i}@outlook.com`, signup: "2024-02-20", country: "SG", kyc: null });
    }

    const ordersSQL = orderRows.map(r => `(${r.id}, ${r.uid}, '${r.date}', ${r.amount}, '${r.country}', '${r.status}')`).join(",\n");
    const txnSQL = txnRows.map(r => `(${r.id}, ${r.uid}, ${r.amount}, '${r.date}', '${r.country}', '${r.status}')`).join(",\n");
    const userSQL = userRows.map(r => `(${r.uid}, '${r.email}', '${r.signup}', '${r.country}', ${r.kyc ? `'${r.kyc}'` : "NULL"})`).join(",\n");

    return `DROP TABLE IF EXISTS orders;
CREATE TABLE orders (order_id INTEGER PRIMARY KEY, user_id INTEGER, order_date TEXT, amount REAL, country TEXT, status TEXT);
INSERT INTO orders VALUES
${ordersSQL};

DROP TABLE IF EXISTS transactions;
CREATE TABLE transactions (txn_id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL, txn_date TEXT, country TEXT, status TEXT);
INSERT INTO transactions VALUES
${txnSQL};

DROP TABLE IF EXISTS users;
CREATE TABLE users (user_id INTEGER PRIMARY KEY, email TEXT, signup_date TEXT, country TEXT, kyc_completed_at TEXT);
INSERT INTO users VALUES
${userSQL};`;
  })();
})();
