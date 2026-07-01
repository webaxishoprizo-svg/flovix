const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const { query, checkPg, nedb } = require('../db');
const aiService = require('../services/ai.service');
const emailService = require('../services/email.service');
const { cache } = require('../services/redis.service');

const PLAN_LIMITS = { free: 1, growth: 30, pro: 999, agency: 9999 };

// ── DB helpers ────────────────────────────────────────────────────────────────
const db = {
  async createAudit(merchantId) {
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(
        `INSERT INTO audits (merchant_id, score, status, summary) VALUES ($1,0,'running','Analysing your store with AI...') RETURNING *`,
        [merchantId]
      );
      return rows[0];
    } else {
      const id = uuidv4();
      const dbs = nedb.get();
      return dbs.audits.insert({ _id: id, id, merchant_id: merchantId, merchantId, score: 0, status: 'running', summary: 'Analysing your store with AI...' });
    }
  },

  async updateAudit(id, data) {
    const pg = await checkPg();
    if (pg) {
      await query(
        `UPDATE audits SET score=$1,status=$2,summary=$3,seo_score=$4,ux_score=$5,speed_score=$6,conv_score=$7,a11y_score=$8,trust_score=$9,updated_at=NOW() WHERE id=$10`,
        [data.score, data.status, data.summary, data.seoScore, data.uxScore, data.speedScore, data.convScore, data.a11yScore, data.trustScore, id]
      );
    } else {
      const dbs = nedb.get();
      await dbs.audits.update({ _id: id }, { score: data.score, status: data.status, summary: data.summary, seo_score: data.seoScore, ux_score: data.uxScore, speed_score: data.speedScore, conv_score: data.convScore, a11y_score: data.a11yScore, trust_score: data.trustScore });
    }
  },

  async insertIssues(auditId, merchantId, issues) {
    const pg = await checkPg();
    if (pg) {
      for (const i of issues) {
        await query(
          `INSERT INTO issues (audit_id,merchant_id,category,severity,title,description,fix_suggestion,code_snippet,status,impact) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'open',$9)`,
          [auditId, merchantId, i.category, i.severity, i.title, i.description, i.fixSuggestion || '', i.codeSnippet || '', i.impact || 'medium']
        );
      }
    } else {
      const dbs = nedb.get();
      for (const i of issues) {
        const id = uuidv4();
        await dbs.issues.insert({ _id: id, id, audit_id: auditId, auditId, merchant_id: merchantId, merchantId, category: i.category, severity: i.severity, title: i.title, description: i.description, fix_suggestion: i.fixSuggestion || '', fixSuggestion: i.fixSuggestion || '', code_snippet: i.codeSnippet || '', codeSnippet: i.codeSnippet || '', status: 'open', impact: i.impact || 'medium' });
      }
    }
  },

  async addNotification(merchantId, title, body, type) {
    const pg = await checkPg();
    if (pg) {
      await query(`INSERT INTO notifications (merchant_id,title,body,type) VALUES ($1,$2,$3,$4)`, [merchantId, title, body, type]);
    } else {
      const dbs = nedb.get();
      await dbs.notifications.insert({ _id: uuidv4(), id: uuidv4(), merchant_id: merchantId, merchantId, title, body, type, read: false });
    }
  },

  async getAudits(merchantId) {
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(`SELECT * FROM audits WHERE merchant_id=$1 ORDER BY created_at DESC LIMIT 50`, [merchantId]);
      return rows;
    } else {
      const dbs = nedb.get();
      return dbs.audits.find({ $or: [{ merchant_id: merchantId }, { merchantId }] }, { created_at: -1 });
    }
  },

  async getAuditById(id, merchantId) {
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(`SELECT * FROM audits WHERE id=$1 AND merchant_id=$2`, [id, merchantId]);
      return rows[0];
    } else {
      const dbs = nedb.get();
      const a = await dbs.audits.findOne({ $or: [{ _id: id }, { id }] });
      return a;
    }
  },

  async getIssuesByAudit(auditId) {
    const pg = await checkPg();
    if (pg) {
      const { rows } = await query(`SELECT * FROM issues WHERE audit_id=$1 ORDER BY CASE severity WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END`, [auditId]);
      return rows;
    } else {
      const dbs = nedb.get();
      const issues = await dbs.issues.find({ $or: [{ audit_id: auditId }, { auditId }] });
      const order = { high: 1, medium: 2, low: 3 };
      return issues.sort((a, b) => (order[a.severity] || 3) - (order[b.severity] || 3));
    }
  },
};

// ── Run Audit ─────────────────────────────────────────────────────────────────
router.post('/run', auth, async (req, res) => {
  const merchant = req.merchant;
  const merchantId = merchant.id || merchant._id;
  const limit = PLAN_LIMITS[merchant.plan] || 1;

  if (merchant.plan === 'free') {
    const audits = await db.getAudits(merchantId);
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const thisMonth = audits.filter(a => new Date(a.created_at || a.createdAt) >= monthStart);
    if (thisMonth.length >= limit) {
      return res.status(403).json({ error: 'Monthly audit limit reached', message: 'Upgrade to Growth for 30 audits/month', upgradeRequired: true });
    }
  }

  try {
    const audit = await db.createAudit(merchantId);
    const auditId = audit.id || audit._id;
    res.json({ audit: { ...audit, id: auditId }, message: 'Audit started — results in ~30 seconds' });

    // Process async
    setTimeout(() => processAudit(auditId, merchant, merchantId).catch(console.error), 200);
  } catch (err) {
    console.error('Run audit error:', err);
    res.status(500).json({ error: err.message });
  }
});

async function processAudit(auditId, merchant, merchantId) {
  try {
    const shopDomain = merchant.shop_domain || merchant.shopDomain;
    const result = await aiService.analyzeStore({ shopDomain });

    await db.updateAudit(auditId, {
      score: result.overall, status: 'completed', summary: result.summary,
      seoScore: result.scores.seo, uxScore: result.scores.ux, speedScore: result.scores.speed,
      convScore: result.scores.conversion, a11yScore: result.scores.accessibility, trustScore: result.scores.trust,
    });

    await db.insertIssues(auditId, merchantId, result.issues);

    const highCount = result.issues.filter(i => i.severity === 'high').length;
    await db.addNotification(
      merchantId,
      `Audit complete — Score: ${result.overall}/100`,
      `Found ${highCount} high-priority issue${highCount !== 1 ? 's' : ''}. Check your action plan.`,
      result.overall >= 75 ? 'success' : result.overall >= 60 ? 'warning' : 'error'
    );

    await cache.del(`dashboard:${merchantId}`);
    await cache.del(`latest_audit:${merchantId}`);
    await cache.del(`notif_count:${merchantId}`);

    const email = merchant.email;
    if (email) emailService.sendAuditComplete(merchant, { score: result.overall, summary: result.summary });

    console.log(`✅ Audit ${auditId} done — score: ${result.overall}`);
  } catch (err) {
    console.error(`Audit ${auditId} failed:`, err.message);
    await db.updateAudit(auditId, { score: 0, status: 'failed', summary: 'Audit failed. Please try again.', seoScore: 0, uxScore: 0, speedScore: 0, convScore: 0, a11yScore: 0, trustScore: 0 }).catch(() => {});
  }
}

router.get('/', auth, async (req, res) => {
  try {
    const merchantId = req.merchant.id || req.merchant._id;
    const audits = await db.getAudits(merchantId);
    res.json(audits.map(a => ({ ...a, id: a.id || a._id })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/latest/summary', auth, async (req, res) => {
  try {
    const merchantId = req.merchant.id || req.merchant._id;
    const cacheKey = `latest_audit:${merchantId}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);

    const audits = await db.getAudits(merchantId);
    const latest = audits.find(a => a.status === 'completed');
    if (!latest) return res.json(null);

    const auditId = latest.id || latest._id;
    const issues = await db.getIssuesByAudit(auditId);
    const result = { ...latest, id: auditId, issues: issues.filter(i => i.status === 'open').slice(0, 20) };
    await cache.set(cacheKey, result, 120);
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const merchantId = req.merchant.id || req.merchant._id;
    const audit = await db.getAuditById(req.params.id, merchantId);
    if (!audit) return res.status(404).json({ error: 'Not found' });
    const auditId = audit.id || audit._id;
    const issues = await db.getIssuesByAudit(auditId);
    res.json({ ...audit, id: auditId, issues });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
