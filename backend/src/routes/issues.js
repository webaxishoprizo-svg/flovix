const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const { query, checkPg, nedb } = require('../db');
const aiService = require('../services/ai.service');
const { cache } = require('../services/redis.service');

const getIssues = async (merchantId, filters = {}) => {
  const pg = await checkPg();
  if (pg) {
    let sql = `SELECT * FROM issues WHERE merchant_id=$1`;
    const params = [merchantId];
    if (filters.category) { params.push(filters.category); sql += ` AND category=$${params.length}`; }
    if (filters.severity) { params.push(filters.severity); sql += ` AND severity=$${params.length}`; }
    if (filters.status) { params.push(filters.status); sql += ` AND status=$${params.length}`; }
    sql += ` ORDER BY CASE severity WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, created_at DESC`;
    const { rows } = await query(sql, params);
    return rows;
  } else {
    const dbs = nedb.get();
    const q = { $or: [{ merchant_id: merchantId }, { merchantId }] };
    if (filters.category) q.category = filters.category;
    if (filters.severity) q.severity = filters.severity;
    if (filters.status) q.status = filters.status;
    const issues = await dbs.issues.find(q);
    const order = { high: 1, medium: 2, low: 3 };
    return issues.sort((a, b) => (order[a.severity] || 3) - (order[b.severity] || 3));
  }
};

router.get('/', auth, async (req, res) => {
  try {
    const merchantId = req.merchant.id || req.merchant._id;
    const issues = await getIssues(merchantId, req.query);
    res.json(issues.map(i => ({ ...i, id: i.id || i._id })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.patch('/:id/status', auth, async (req, res) => {
  const { status } = req.body;
  if (!['open', 'in_progress', 'fixed', 'ignored'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const merchantId = req.merchant.id || req.merchant._id;
  try {
    const pg = await checkPg();
    if (pg) {
      await query(`UPDATE issues SET status=$1, updated_at=NOW() WHERE id=$2 AND merchant_id=$3`, [status, req.params.id, merchantId]);
    } else {
      const dbs = nedb.get();
      await dbs.issues.update({ $or: [{ _id: req.params.id }, { id: req.params.id }] }, { status });
    }
    await cache.del(`dashboard:${merchantId}`);
    await cache.del(`issue_stats:${merchantId}`);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/:id/generate-code', auth, async (req, res) => {
  try {
    const merchantId = req.merchant.id || req.merchant._id;
    let issue;
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(`SELECT * FROM issues WHERE id=$1 AND merchant_id=$2`, [req.params.id, merchantId]);
      issue = rows[0];
    } else {
      const dbs = nedb.get();
      issue = await dbs.issues.findOne({ $or: [{ _id: req.params.id }, { id: req.params.id }] });
    }
    if (!issue) return res.status(404).json({ error: 'Issue not found' });
    const code = await aiService.generateCode(issue);
    res.json(code);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/stats/summary', auth, async (req, res) => {
  try {
    const merchantId = req.merchant.id || req.merchant._id;
    const cacheKey = `issue_stats:${merchantId}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);

    const pg = await checkPg();
    let stats;
    if (pg) {
      const { rows } = await query(
        `SELECT COUNT(*) total, COUNT(*) FILTER (WHERE status='open') open, COUNT(*) FILTER (WHERE status='fixed') fixed,
         COUNT(*) FILTER (WHERE status='open' AND severity='high') high,
         COUNT(*) FILTER (WHERE status='open' AND severity='medium') medium,
         COUNT(*) FILTER (WHERE status='open' AND severity='low') low
         FROM issues WHERE merchant_id=$1`, [merchantId]
      );
      const { rows: catRows } = await query(
        `SELECT category, COUNT(*) cnt FROM issues WHERE merchant_id=$1 AND status='open' GROUP BY category`, [merchantId]
      );
      const byCategory = {};
      catRows.forEach(r => { byCategory[r.category] = parseInt(r.cnt); });
      stats = { total: parseInt(rows[0].total), open: parseInt(rows[0].open), fixed: parseInt(rows[0].fixed), high: parseInt(rows[0].high), medium: parseInt(rows[0].medium), low: parseInt(rows[0].low), byCategory };
    } else {
      const dbs = nedb.get();
      const all = await dbs.issues.find({ $or: [{ merchant_id: merchantId }, { merchantId }] });
      const open = all.filter(i => i.status === 'open');
      const byCategory = {};
      open.forEach(i => { byCategory[i.category] = (byCategory[i.category] || 0) + 1; });
      stats = {
        total: all.length, open: open.length, fixed: all.filter(i => i.status === 'fixed').length,
        high: open.filter(i => i.severity === 'high').length, medium: open.filter(i => i.severity === 'medium').length,
        low: open.filter(i => i.severity === 'low').length, byCategory,
      };
    }
    await cache.set(cacheKey, stats, 60);
    res.json(stats);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
