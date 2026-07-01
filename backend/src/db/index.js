const Datastore = require('nedb');
const path = require('path');
const fs = require('fs');

let pgAvailable = null;
let pgCheckDone = false;
let nedbCols = null;

// ── NeDB (always available) ───────────────────────────────────────────────────
const getNedb = () => {
  if (nedbCols) return nedbCols;
  const dir = path.join(__dirname, '../../../data');
  fs.mkdirSync(dir, { recursive: true });
  const mk = (n) => new Datastore({ filename: path.join(dir, n + '.db'), autoload: true });
  nedbCols = {
    merchants: mk('merchants'), audits: mk('audits'), issues: mk('issues'),
    chat_sessions: mk('sessions'), messages: mk('messages'), reports: mk('reports'),
    competitors: mk('competitors'), notifications: mk('notifications'),
  };
  return nedbCols;
};

const pNedb = (db) => ({
  find: (q, sort) => new Promise((res, rej) => { let c = db.find(q); if (sort) c = c.sort(sort); c.exec((e, d) => e ? rej(e) : res(d)); }),
  findOne: (q) => new Promise((res, rej) => db.findOne(q, (e, d) => e ? rej(e) : res(d))),
  insert: (doc) => new Promise((res, rej) => db.insert({ ...doc, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, (e, d) => e ? rej(e) : res(d))),
  update: (q, upd, opts = {}) => new Promise((res, rej) => db.update(q, { $set: { ...upd, updated_at: new Date().toISOString() } }, opts, (e, n) => e ? rej(e) : res(n))),
  remove: (q, opts = {}) => new Promise((res, rej) => db.remove(q, opts, (e, n) => e ? rej(e) : res(n))),
  count: (q) => new Promise((res, rej) => db.count(q, (e, n) => e ? rej(e) : res(n))),
});

// ── PostgreSQL (lazy, only on first request) ─────────────────────────────────
const checkPg = () => {
  if (pgCheckDone) return Promise.resolve(pgAvailable);
  pgCheckDone = true;

  return new Promise((resolve) => {
    if (!process.env.DATABASE_URL) { pgAvailable = false; return resolve(false); }

    let resolved = false;
    const finish = (val) => {
      if (resolved) return;
      resolved = true;
      pgAvailable = val;
      if (!val) console.log('📁 PostgreSQL unavailable — using NeDB local storage');
      else console.log('✅ PostgreSQL (Supabase) connected');
      resolve(val);
    };

    // Hard timeout — if PG doesn't respond in 3s, use NeDB
    const timer = setTimeout(() => finish(false), 3000);

    try {
      const { Pool } = require('pg');
      const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
        max: 5,
        connectionTimeoutMillis: 2500,
        idleTimeoutMillis: 5000,
      });

      // Must attach error handler immediately to prevent crash
      pool.on('error', (e) => {
        clearTimeout(timer);
        finish(false);
      });

      pool.query('SELECT 1')
        .then(() => {
          clearTimeout(timer);
          // Store pool for reuse
          module.exports._pool = pool;
          finish(true);
        })
        .catch(() => {
          clearTimeout(timer);
          pool.end().catch(() => {});
          finish(false);
        });
    } catch (e) {
      clearTimeout(timer);
      finish(false);
    }
  });
};

const query = async (sql, params = []) => {
  const ok = await checkPg();
  if (!ok) throw new Error('PG not available — use nedb');
  const pool = module.exports._pool;
  if (!pool) throw new Error('No pool');
  return pool.query(sql, params);
};

const nedb = {
  _cols: null,
  get() {
    if (!this._cols) {
      const dbs = getNedb();
      this._cols = {};
      for (const [k, db] of Object.entries(dbs)) this._cols[k] = pNedb(db);
    }
    return this._cols;
  },
};

module.exports = { query, checkPg, nedb, _pool: null };
