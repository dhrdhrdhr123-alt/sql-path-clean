// Real sql.js engine. One DB per seed — switching chapters resets.
let _dbCache = {};
let _SQL = null;

async function ensureSQL() {
  if (_SQL) return _SQL;
  _SQL = await window.initSqlJs({
    locateFile: (f) => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${f}`
  });
  return _SQL;
}

async function getDb(seedSql) {
  // Hash seed to key the cache so per-chapter DBs don't collide
  let key = seedSql.length + "_" + seedSql.slice(0, 120);
  if (_dbCache[key]) return _dbCache[key];
  const SQL = await ensureSQL();
  const db = new SQL.Database();
  db.run(seedSql);
  _dbCache[key] = db;
  return db;
}

async function runQuery(sql, seedSql) {
  const db = await getDb(seedSql);
  try {
    const res = db.exec(sql);
    if (!res || res.length === 0) {
      return { ok: true, cols: [], rows: [], empty: true };
    }
    const first = res[0];
    return { ok: true, cols: first.columns, rows: first.values, empty: false };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

window.SqlEngine = { runQuery };
