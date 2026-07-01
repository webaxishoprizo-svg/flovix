const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { query, checkPg, nedb } = require('../db');
const { cache } = require('../services/redis.service');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const JWT_SECRET = process.env.JWT_SECRET || 'flovix_dev_secret_2024';
const genToken = (id) => jwt.sign({ merchantId: id }, JWT_SECRET, { expiresIn: '30d' });

// Generic upsert — works with either DB
const upsertMerchant = async (data) => {
  const pg = await checkPg();
  if (pg) {
    const { rows } = await query(
      `INSERT INTO merchants (id, shop_domain, email, name, access_token, plan, status)
       VALUES ($1,$2,$3,$4,$5,$6,'active')
       ON CONFLICT (shop_domain) DO UPDATE SET access_token=EXCLUDED.access_token,
         email=COALESCE(EXCLUDED.email, merchants.email),
         name=COALESCE(EXCLUDED.name, merchants.name),
         status='active', updated_at=NOW()
       RETURNING *`,
      [uuidv4(), data.shopDomain, data.email, data.name, data.accessToken, data.plan || 'free']
    );
    return rows[0];
  } else {
    const dbs = nedb.get();
    let merchant = await dbs.merchants.findOne({ shop_domain: data.shopDomain });
    if (!merchant) {
      merchant = await dbs.merchants.insert({
        _id: uuidv4(), id: uuidv4(),
        shop_domain: data.shopDomain, email: data.email, name: data.name,
        access_token: data.accessToken, plan: data.plan || 'free', status: 'active',
      });
      merchant.id = merchant._id;
    }
    return merchant;
  }
};

const addNotification = async (merchantId, title, body, type = 'info') => {
  try {
    const pg = await checkPg();
    if (pg) {
      await query(`INSERT INTO notifications (merchant_id, title, body, type) VALUES ($1,$2,$3,$4)`,
        [merchantId, title, body, type]);
    } else {
      const dbs = nedb.get();
      await dbs.notifications.insert({ _id: uuidv4(), id: uuidv4(), merchant_id: merchantId, merchantId, title, body, type, read: false });
    }
  } catch {}
};

router.get('/shopify/install', (req, res) => {
  const { shop } = req.query;
  if (!shop?.includes('.myshopify.com')) return res.status(400).json({ error: 'Valid Shopify domain required' });
  const state = crypto.randomBytes(16).toString('hex');
  const redirectUri = `${process.env.APP_URL}/api/auth/shopify/callback`;
  const url = `https://${shop}/admin/oauth/authorize?client_id=${process.env.SHOPIFY_API_KEY}&scope=${process.env.SHOPIFY_SCOPES}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}`;
  res.json({ installUrl: url, state });
});

router.get('/shopify/callback', async (req, res) => {
  const { code, shop } = req.query;
  if (!code || !shop) return res.status(400).send('Missing parameters');
  try {
    const tokenRes = await axios.post(`https://${shop}/admin/oauth/access_token`, {
      client_id: process.env.SHOPIFY_API_KEY,
      client_secret: process.env.SHOPIFY_API_SECRET,
      code,
    });
    const accessToken = tokenRes.data.access_token;
    let shopName = shop, shopEmail = null;
    try {
      const shopRes = await axios.get(`https://${shop}/admin/api/${process.env.SHOPIFY_API_VERSION||'2024-10'}/shop.json`, {
        headers: { 'X-Shopify-Access-Token': accessToken },
      });
      shopName = shopRes.data.shop.name;
      shopEmail = shopRes.data.shop.email;
    } catch {}

    const merchant = await upsertMerchant({ shopDomain: shop, email: shopEmail, name: shopName, accessToken, plan: 'free' });
    const id = merchant.id || merchant._id;
    await addNotification(id, 'Welcome to Flovix! 🎉', 'Your store is connected. Run your first AI audit!', 'success');
    const token = genToken(id);
    res.redirect(`${process.env.FRONTEND_URL}/dashboard?token=${token}&shop=${shop}`);
  } catch (err) {
    console.error('Shopify callback:', err.message);
    res.status(500).send('OAuth error: ' + err.message);
  }
});

router.post('/demo-login', async (req, res) => {
  const { shopDomain } = req.body;
  const domain = shopDomain || `demo-${Math.random().toString(36).substr(2, 6)}.myshopify.com`;
  try {
    const merchant = await upsertMerchant({
      shopDomain: domain,
      email: `owner@${domain}`,
      name: domain.replace('.myshopify.com', '').replace(/-/g, ' '),
      accessToken: 'demo_token',
      plan: 'growth',
    });
    const id = merchant.id || merchant._id;

    // Welcome notification if new
    await addNotification(id, 'Welcome to Flovix! 🎉', 'Your demo store is ready. Run your first audit!', 'success');

    const token = genToken(id);
    const { access_token, accessToken, ...safe } = merchant;
    res.json({ token, merchant: { ...safe, id } });
  } catch (err) {
    console.error('Demo login error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', require('../middleware/auth'), (req, res) => {
  const { access_token, accessToken, ...safe } = req.merchant;
  res.json(safe);
});

router.post('/plan', require('../middleware/auth'), async (req, res) => {
  const { plan } = req.body;
  if (!['free','growth','pro','agency'].includes(plan)) return res.status(400).json({ error: 'Invalid plan' });
  const id = req.merchant.id || req.merchant._id;
  try {
    const pg = await checkPg();
    if (pg) {
      await query(`UPDATE merchants SET plan=$1, updated_at=NOW() WHERE id=$2`, [plan, id]);
    } else {
      const dbs = nedb.get();
      await dbs.merchants.update({ $or: [{ _id: id }, { id: id }] }, { plan }, { multi: true });
    }
    await addNotification(id, `Plan updated to ${plan.charAt(0).toUpperCase()+plan.slice(1)} ✨`, 'Your new features are active!', 'success');
    // Invalidate all cache variants for this merchant
    await cache.del('merchant:' + id);
    if (req.merchant._id && req.merchant._id !== id) await cache.del('merchant:' + req.merchant._id);
    res.json({ success: true, plan });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
