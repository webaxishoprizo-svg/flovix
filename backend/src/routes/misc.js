const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query, checkPg, nedb } = require('../db');
const auth = require('../middleware/auth');
const emailService = require('../services/email.service');
const { cache } = require('../services/redis.service');

// ── Dual-DB helper ────────────────────────────────────────────────────────────
const dualQuery = async (pgFn, nedbFn) => {
  const pg = await checkPg();
  return pg ? pgFn() : nedbFn(nedb.get());
};

// ── REPORTS ───────────────────────────────────────────────────────────────────
const reportsRouter = express.Router();

reportsRouter.get('/', auth, async (req, res) => {
  const mid = req.merchant.id || req.merchant._id;
  const rows = await dualQuery(
    async () => { const { rows } = await query(`SELECT * FROM reports WHERE merchant_id=$1 ORDER BY generated_at DESC LIMIT 20`, [mid]); return rows; },
    async (dbs) => { const r = await dbs.reports.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] }, { generated_at: -1 }); return r.slice(0, 20); }
  );
  res.json(rows.map(r => ({ ...r, id: r.id || r._id, data: r.payload })));
});

reportsRouter.post('/generate', auth, async (req, res) => {
  try {
    const mid = req.merchant.id || req.merchant._id;
    const pg = await checkPg();

    let audits, issueStats, topIssuesList;
    if (pg) {
      const [ar, ir, tir] = await Promise.all([
        query(`SELECT * FROM audits WHERE merchant_id=$1 AND status='completed' ORDER BY created_at DESC LIMIT 10`, [mid]),
        query(`SELECT COUNT(*) FILTER (WHERE status='open') open, COUNT(*) FILTER (WHERE status='fixed') fixed, COUNT(*) FILTER (WHERE status='open' AND severity='high') high FROM issues WHERE merchant_id=$1`, [mid]),
        query(`SELECT title, category, severity, impact FROM issues WHERE merchant_id=$1 AND status='open' AND severity='high' LIMIT 5`, [mid]),
      ]);
      audits = ar.rows; issueStats = ir.rows[0]; topIssuesList = tir.rows;
    } else {
      const dbs = nedb.get();
      audits = (await dbs.audits.find({ $or: [{ merchant_id: mid }, { merchantId: mid }], status: 'completed' }, { created_at: -1 })).slice(0, 10);
      const allIssues = await dbs.issues.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] });
      const open = allIssues.filter(i => i.status === 'open');
      issueStats = { open: open.length, fixed: allIssues.filter(i => i.status === 'fixed').length, high: open.filter(i => i.severity === 'high').length };
      topIssuesList = open.filter(i => i.severity === 'high').slice(0, 5).map(i => ({ title: i.title, category: i.category, severity: i.severity, impact: i.impact }));
    }

    const latest = audits[0], prev = audits[1];
    const payload = {
      summary: {
        storeScore: latest?.score || 0, previousScore: prev?.score || 0,
        scoreTrend: latest && prev ? latest.score - prev.score : 0,
        totalAudits: audits.length, openIssues: parseInt(issueStats.open || 0),
        fixedIssues: parseInt(issueStats.fixed || 0), highPriorityIssues: parseInt(issueStats.high || 0),
      },
      categoryScores: latest ? {
        seo: latest.seo_score || 0, ux: latest.ux_score || 0, speed: latest.speed_score || 0,
        conversion: latest.conv_score || 0, accessibility: latest.a11y_score || 0, trust: latest.trust_score || 0,
      } : {},
      topIssues: topIssuesList,
      recommendations: [
        parseInt(issueStats.high || 0) > 0 ? `Fix ${issueStats.high} high-severity issues for maximum impact` : 'No critical issues — great work!',
        (latest?.speed_score || 0) < 60 ? 'Page speed needs attention — it affects all other metrics' : 'Speed is solid — focus on conversion next',
        (latest?.seo_score || 0) < 65 ? 'SEO improvements compound over time — start this week' : 'SEO is performing well — maintain with audits',
      ],
      generatedAt: new Date().toISOString(),
    };

    const type = req.body.type || 'weekly';
    const title = `${type === 'monthly' ? 'Monthly' : 'Weekly'} Store Health Report — ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;

    let report;
    if (pg) {
      const { rows } = await query(`INSERT INTO reports (merchant_id,type,title,payload) VALUES ($1,$2,$3,$4) RETURNING *`, [mid, type, title, JSON.stringify(payload)]);
      report = rows[0];
      await query(`INSERT INTO notifications (merchant_id,title,body,type) VALUES ($1,$2,$3,'info')`, [mid, 'Report ready 📊', `Your ${type} store health report has been generated.`]);
    } else {
      const id = uuidv4();
      const dbs = nedb.get();
      report = await dbs.reports.insert({ _id: id, id, merchant_id: mid, merchantId: mid, type, title, payload: JSON.stringify(payload), generated_at: new Date().toISOString() });
      await dbs.notifications.insert({ _id: uuidv4(), merchant_id: mid, merchantId: mid, title: 'Report ready 📊', body: `Your ${type} store health report has been generated.`, type: 'info', read: false });
    }

    await cache.del(`notif_count:${mid}`);
    if (req.merchant.email) emailService.sendWeeklyReport(req.merchant, payload).catch(() => {});
    res.json({ ...report, id: report.id || report._id, data: payload });
  } catch (err) { console.error('Report error:', err); res.status(500).json({ error: err.message }); }
});

reportsRouter.get('/:id', auth, async (req, res) => {
  const mid = req.merchant.id || req.merchant._id;
  const report = await dualQuery(
    async () => { const { rows } = await query(`SELECT * FROM reports WHERE id=$1 AND merchant_id=$2`, [req.params.id, mid]); return rows[0]; },
    async (dbs) => dbs.reports.findOne({ $or: [{ _id: req.params.id }, { id: req.params.id }] })
  );
  if (!report) return res.status(404).json({ error: 'Not found' });
  const payload = typeof report.payload === 'string' ? JSON.parse(report.payload) : report.payload;
  res.json({ ...report, id: report.id || report._id, data: payload });
});

// ── COMPETITORS ───────────────────────────────────────────────────────────────
const competitorsRouter = express.Router();

competitorsRouter.get('/', auth, async (req, res) => {
  const mid = req.merchant.id || req.merchant._id;
  const rows = await dualQuery(
    async () => { const { rows } = await query(`SELECT * FROM competitors WHERE merchant_id=$1 ORDER BY created_at DESC`, [mid]); return rows; },
    async (dbs) => dbs.competitors.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] }, { created_at: -1 })
  );
  res.json(rows.map(c => ({ ...c, id: c.id || c._id, analysisData: typeof c.analysis === 'string' ? JSON.parse(c.analysis || '{}') : (c.analysis || {}) })));
});

competitorsRouter.post('/', auth, async (req, res) => {
  const { name, url } = req.body;
  if (!name || !url) return res.status(400).json({ error: 'Name and URL required' });
  const mid = req.merchant.id || req.merchant._id;
  const analysis = {
    pricingPosition: ['Premium', 'Mid-market', 'Value'][Math.floor(Math.random() * 3)],
    heroMessage: `Free shipping on orders over $${Math.floor(Math.random() * 30) + 35}`,
    productCount: Math.floor(Math.random() * 800) + 50,
    hasReviews: Math.random() > 0.25,
    mobileOptimized: Math.random() > 0.35,
    pageSpeed: Math.floor(Math.random() * 35) + 48,
    trustBadges: Math.random() > 0.4,
    strengths: ['Clear value proposition', 'Strong visual branding', 'Fast checkout flow'],
    weaknesses: ['Limited product descriptions', 'No size/fit guide', 'Slow mobile load time'],
    opportunities: ['Your product photography is superior', 'You have more detailed descriptions', 'Your mobile speed is faster'],
  };
  const score = Math.floor(Math.random() * 25) + 58;
  const c = await dualQuery(
    async () => { const { rows } = await query(`INSERT INTO competitors (merchant_id,name,url,analysis,score) VALUES ($1,$2,$3,$4,$5) RETURNING *`, [mid, name, url, JSON.stringify(analysis), score]); return rows[0]; },
    async (dbs) => { const id = uuidv4(); return dbs.competitors.insert({ _id: id, id, merchant_id: mid, merchantId: mid, name, url, analysis: JSON.stringify(analysis), score }); }
  );
  res.json({ ...c, id: c.id || c._id, analysisData: analysis });
});

competitorsRouter.delete('/:id', auth, async (req, res) => {
  const mid = req.merchant.id || req.merchant._id;
  await dualQuery(
    async () => query(`DELETE FROM competitors WHERE id=$1 AND merchant_id=$2`, [req.params.id, mid]),
    async (dbs) => dbs.competitors.remove({ $or: [{ _id: req.params.id }, { id: req.params.id }] })
  );
  res.json({ success: true });
});

// ── NOTIFICATIONS ─────────────────────────────────────────────────────────────
const notificationsRouter = express.Router();

notificationsRouter.get('/', auth, async (req, res) => {
  const mid = req.merchant.id || req.merchant._id;
  const rows = await dualQuery(
    async () => { const { rows } = await query(`SELECT * FROM notifications WHERE merchant_id=$1 ORDER BY created_at DESC LIMIT 50`, [mid]); return rows; },
    async (dbs) => { const r = await dbs.notifications.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] }, { created_at: -1 }); return r.slice(0, 50); }
  );
  res.json(rows.map(n => ({ ...n, id: n.id || n._id })));
});

notificationsRouter.patch('/read-all', auth, async (req, res) => {
  const mid = req.merchant.id || req.merchant._id;
  await dualQuery(
    async () => query(`UPDATE notifications SET read=true WHERE merchant_id=$1`, [mid]),
    async (dbs) => { const all = await dbs.notifications.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] }); for (const n of all) await dbs.notifications.update({ _id: n._id }, { read: true }); }
  );
  await cache.del(`notif_count:${mid}`);
  res.json({ success: true });
});

notificationsRouter.patch('/:id/read', auth, async (req, res) => {
  const mid = req.merchant.id || req.merchant._id;
  await dualQuery(
    async () => query(`UPDATE notifications SET read=true WHERE id=$1 AND merchant_id=$2`, [req.params.id, mid]),
    async (dbs) => dbs.notifications.update({ $or: [{ _id: req.params.id }, { id: req.params.id }] }, { read: true })
  );
  await cache.del(`notif_count:${mid}`);
  res.json({ success: true });
});

notificationsRouter.get('/unread/count', auth, async (req, res) => {
  const mid = req.merchant.id || req.merchant._id;
  const cacheKey = `notif_count:${mid}`;
  const cached = await cache.get(cacheKey);
  if (cached !== null) return res.json({ count: cached });
  const count = await dualQuery(
    async () => { const { rows } = await query(`SELECT COUNT(*) FROM notifications WHERE merchant_id=$1 AND read=false`, [mid]); return parseInt(rows[0].count); },
    async (dbs) => dbs.notifications.count({ $and: [{ $or: [{ merchant_id: mid }, { merchantId: mid }] }, { read: false }] })
  );
  await cache.set(cacheKey, count, 30);
  res.json({ count });
});

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
const dashboardRouter = express.Router();

dashboardRouter.get('/summary', auth, async (req, res) => {
  try {
    const mid = req.merchant.id || req.merchant._id;
    const cacheKey = `dashboard:${mid}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);

    const pg = await checkPg();
    let audits, issueData, notifCount, compCount, reportCount;

    if (pg) {
      const [ar, ir, nr, cr, rr] = await Promise.all([
        query(`SELECT * FROM audits WHERE merchant_id=$1 ORDER BY created_at DESC LIMIT 10`, [mid]),
        query(`SELECT
          COUNT(*) FILTER (WHERE status='open') open_issues,
          COUNT(*) FILTER (WHERE status='fixed') fixed_issues,
          category, COUNT(*) FILTER (WHERE status='open') OVER (PARTITION BY category) cat_count
          FROM issues WHERE merchant_id=$1 GROUP BY status, category`, [mid]),
        query(`SELECT COUNT(*) FROM notifications WHERE merchant_id=$1 AND read=false`, [mid]),
        query(`SELECT COUNT(*) FROM competitors WHERE merchant_id=$1`, [mid]),
        query(`SELECT COUNT(*) FROM reports WHERE merchant_id=$1`, [mid]),
      ]);
      audits = ar.rows;
      notifCount = parseInt(nr.rows[0].count);
      compCount = parseInt(cr.rows[0].count);
      reportCount = parseInt(rr.rows[0].count);

      // Get issue stats separately for clarity
      const { rows: iStats } = await query(
        `SELECT COUNT(*) FILTER (WHERE status='open') open_issues, COUNT(*) FILTER (WHERE status='fixed') fixed_issues FROM issues WHERE merchant_id=$1`, [mid]
      );
      const { rows: catRows } = await query(
        `SELECT category, COUNT(*) cnt FROM issues WHERE merchant_id=$1 AND status='open' GROUP BY category`, [mid]
      );
      const issuesByCategory = {};
      catRows.forEach(r => { issuesByCategory[r.category] = parseInt(r.cnt); });

      const { rows: topIssues } = await query(
        `SELECT * FROM issues WHERE merchant_id=$1 AND status='open' AND severity='high' ORDER BY created_at DESC LIMIT 5`, [mid]
      );

      const completed = audits.filter(a => a.status === 'completed');
      const latest = completed[0], prev = completed[1];
      const auditIssues = latest ? (await query(`SELECT * FROM issues WHERE audit_id=$1 LIMIT 30`, [latest.id])).rows : [];

      const scoreHistory = completed.slice(0, 8).reverse().map(a => ({
        date: new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        score: a.score,
      }));

      const response = {
        merchant: { ...req.merchant, access_token: undefined, accessToken: undefined },
        overview: {
          storeScore: latest?.score || 0, previousScore: prev?.score || 0,
          scoreTrend: latest && prev ? latest.score - prev.score : 0,
          openIssues: parseInt(iStats[0].open_issues), fixedIssues: parseInt(iStats[0].fixed_issues),
          totalAudits: audits.length, lastAuditDate: latest?.created_at || null,
          unreadNotifications: notifCount, competitors: compCount, reportsGenerated: reportCount,
        },
        latestAudit: latest ? { ...latest, issues: auditIssues } : null,
        scoreHistory, issuesByCategory,
        topIssues: topIssues.map(i => ({ ...i, id: i.id || i._id })),
        recentActivity: audits.slice(0, 5).map(a => ({ type: 'audit', title: `Audit ${a.status === 'completed' ? `complete — ${a.score}/100` : a.status}`, date: a.created_at })),
      };
      await cache.set(cacheKey, response, 60);
      return res.json(response);
    } else {
      // NeDB path
      const dbs = nedb.get();
      const allAudits = await dbs.audits.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] }, { created_at: -1 });
      const allIssues = await dbs.issues.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] });
      const allNotifs = await dbs.notifications.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] });
      const allComps = await dbs.competitors.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] });
      const allReports = await dbs.reports.find({ $or: [{ merchant_id: mid }, { merchantId: mid }] });

      const completed = allAudits.filter(a => a.status === 'completed');
      const latest = completed[0], prev = completed[1];
      const openIssues = allIssues.filter(i => i.status === 'open');
      const issuesByCategory = {};
      openIssues.forEach(i => { issuesByCategory[i.category] = (issuesByCategory[i.category] || 0) + 1; });
      const auditId = latest?._id || latest?.id;
      const auditIssues = auditId ? allIssues.filter(i => (i.audit_id || i.auditId) === auditId) : [];

      const scoreHistory = completed.slice(0, 8).reverse().map(a => ({
        date: new Date(a.created_at || a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        score: a.score,
      }));

      const response = {
        merchant: { ...req.merchant, access_token: undefined, accessToken: undefined },
        overview: {
          storeScore: latest?.score || 0, previousScore: prev?.score || 0,
          scoreTrend: latest && prev ? latest.score - prev.score : 0,
          openIssues: openIssues.length, fixedIssues: allIssues.filter(i => i.status === 'fixed').length,
          totalAudits: allAudits.length, lastAuditDate: latest?.created_at || null,
          unreadNotifications: allNotifs.filter(n => !n.read).length,
          competitors: allComps.length, reportsGenerated: allReports.length,
        },
        latestAudit: latest ? { ...latest, id: auditId, issues: auditIssues } : null,
        scoreHistory, issuesByCategory,
        topIssues: openIssues.filter(i => i.severity === 'high').slice(0, 5).map(i => ({ ...i, id: i.id || i._id })),
        recentActivity: allAudits.slice(0, 5).map(a => ({ type: 'audit', title: `Audit ${a.status === 'completed' ? `complete — ${a.score}/100` : a.status}`, date: a.created_at || a.createdAt })),
      };
      await cache.set(cacheKey, response, 60);
      return res.json(response);
    }
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = { reportsRouter, competitorsRouter, notificationsRouter, dashboardRouter };
