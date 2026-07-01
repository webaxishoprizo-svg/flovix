/**
 * In-memory cache — production: Redis connects separately on Cloud Run
 * Dev/sandbox: pure in-memory Map
 */
const mem = new Map();
const ttls = new Map();

const alive = (k) => {
  if (!ttls.has(k)) return true;
  if (Date.now() > ttls.get(k)) { mem.delete(k); ttls.delete(k); return false; }
  return true;
};

const cache = {
  get: async (key) => {
    if (!alive(key)) return null;
    const v = mem.get(key);
    if (v === undefined) return null;
    try { return JSON.parse(v); } catch { return v; }
  },
  set: async (key, value, ttl = 300) => {
    mem.set(key, JSON.stringify(value));
    ttls.set(key, Date.now() + ttl * 1000);
  },
  del: async (key) => { mem.delete(key); ttls.delete(key); },
  invalidatePattern: async (pattern) => {
    const pfx = pattern.replace(/\*/g, '');
    for (const k of mem.keys()) if (k.startsWith(pfx)) { mem.delete(k); ttls.delete(k); }
  },
};

module.exports = { cache, getRedis: () => null };
